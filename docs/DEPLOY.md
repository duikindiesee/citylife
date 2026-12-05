# CityLife — Deploy & In-Cluster Nginx Proxy

CityLife runs inside the kooker kind-cluster as a static nginx SPA, served behind a public ingress host rule (e.g. `citylife.example.invalid`) in `kooker-infra` (`manifests/base/ingress/ingress.yaml`, synced by the `kooker-ingress` Argo app). The site is **login-gated**: the bundle is a production build (`import.meta.env.DEV` is `false`), so the local dev auth-skip (`isLocalDevAuthBypass`) can never fire on the cluster, and access requires a kooker login plus membership of the CityLife app-users allowlist. The auth-skip is confined to the developer's own local dev server (`localhost` / LAN, `?skipauth=1` or `VITE_LOCAL_TEST=1`).

## What ships

- `Dockerfile` — two stages: build the Vite bundle, serve `dist/` with nginx.
- `docker/default.conf.template` — the nginx config (rendered by `envsubst` at container start): SPA history fallback, ES module MIME types and asset caching, `/kooker` reverse proxy to `KOOKER_GATEWAY`, player-JWT inference pass-through, Wave 4 BFF cookie/WebSocket proxies, `/ask` rewrite, and sanitized access logging.
- `docker/entrypoint.sh` — sets up `/var/log/nginx/error.log` as a named FIFO drained by a pre-emission `sed -E` companion filter that redacts sensitive query tokens (`token=`, `jwt=`, `auth=`) and query strings on sensitive `/api/v1/citylife/*` paths; fails closed (terminates Nginx) if the companion dies.
- `.github/workflows/docker.yml` — builds and publishes the image (see "Automated publish").
- The k8s manifests live in **kooker-infra** at `manifests/base/citylife/` and the Argo app at `argo/applications/citylife.yaml` (ClusterIP Service, namespace `kooker`).

## No secret in the bundle

The image is built with **no `VITE_CITYLIFE_PAT`**, so no inference token is compiled into the artifact. `.env.example` documents that `VITE_CITYLIFE_PAT` is retired and bots call inference using the signed-in player's own session JWT.

## Runtime inference auth (player JWT pass-through)

Per `docker/default.conf.template`, the served SPA authenticates inference calls with the logged-in player's own session JWT — there is **no** cluster-injected `CITYLIFE_PAT`:

- Nginx proxies `/kooker/*` to `KOOKER_GATEWAY`, mirroring the Vite dev proxy.
- On `location = /kooker/api/v1/ai/route/chat`, the browser sends `Authorization: Bearer <session token>` (the logged-in player's JWT), and nginx passes that header upstream **unchanged** (no `proxy_set_header Authorization` override) while stamping `X-Kooker-Tier: external`. Inference is attributed directly to the authenticated user with no shared PAT secret in the cluster.
- The SPA fetches `/citylife-runtime.json` (rendered from `CITYLIFE_BOT_BACKEND` and `CITYLIFE_MODEL`, **no secret**) on boot to determine whether the proxy is wired for `"kooker"` or mock fallback.

## Wave 4 BFF cookie, WebSocket & `/ask` routes (`docker/default.conf.template`)

- **Device-bound login & refresh (`src/colony/authClient.ts`):** `AuthClient` binds sessions to `localStorage["citylife.deviceId"]` (with in-memory fallback when `localStorage` is unavailable), posts `{ appName: "citylife", deviceId }` to `/kooker/api/auth/basic`, and posts `{ refreshToken, deviceId }` to `/kooker/api/auth/refresh` (preserving carried `c5cc1488+` `"unknown"`-claim sessions without forced re-login, re-issuing `/api/v1/citylife/auth/cookie`, and failing closed via `logout()` + `/api/v1/citylife/auth/clear` on `401`/`403` such as legacy `1.15.0` null-claim rejections).
- **HttpOnly cookie BFF routes:** `location = /api/v1/citylife/auth/cookie`, `/kooker/api/v1/citylife/auth/cookie`, `/api/v1/citylife/auth/clear`, and `/kooker/api/v1/citylife/auth/clear` proxy to `${KOOKER_GATEWAY}/api/v1/citylife/auth/{cookie,clear}` with `Host: citylife-ws.internal`, `X-Forwarded-Proto: $citylife_public_scheme`, and `proxy_pass_header Set-Cookie`.
- **Queryless WebSocket proxy:** `location = /api/v1/citylife/ws` and `/kooker/api/v1/citylife/ws` upgrade to `${KOOKER_GATEWAY}/api/v1/citylife/browser-ws` with `Host: citylife-ws.internal`, `proxy_set_header Authorization ""` (stripped), `proxy_pass_header Cookie` (preserved), 3600s timeouts, and `sanitized_wss` logging.
- **Hardened denials:** Direct requests to `/{kooker/}api/v1/citylife/browser-ws` and trailing-slash or query-bearing variants (`?` / `%3F`) on sensitive `/ws` and `/auth/{cookie,clear}` endpoints return `404`.
- **Access log sanitization:** Server-default `safe_combined` strips query strings on sensitive socket/cookie paths and strips query-bearing `Referer` headers.
- **Ask-Kooker friendly routes:** `location = /ask`, `/ask/`, `/ask-kooker`, and `/ask-kooker/` serve `/ask-kooker.html` directly via `try_files` with `Cache-Control: no-store, no-cache, must-revalidate`.

## Automated publish (versioned, like kooker-web)

The image publishes to **`ghcr.io/duikindiesee/citylife`**. `.github/workflows/docker.yml` reuses the shared workflows:

1. **node-version-bump** — every merge to `main` opens an auto-merging `chore/bump-X.Y.Z` PR (SemVer from Conventional Commits: `feat` -> minor, `fix`/other -> patch).
2. **build-and-push** — builds `ghcr.io/duikindiesee/citylife:<semver>` (+ `sha`, `latest`) with `APP_VERSION` baked in.
3. **gitops-sync** — pins that semver into `manifests/overlays/develop/citylife` in `kooker-infra`, so Argo rolls the Deployment to the exact version each release.

`.github/workflows/single-release-bump.yml` supersedes older open bump PRs whenever a newer bump PR opens so colliding duplicate bump PRs cannot accumulate.

## Build and deploy (manual path)

```sh
docker build -t ghcr.io/duikindiesee/citylife:dev .
# local kind (no registry needed): load the image straight onto the node
kind load docker-image ghcr.io/duikindiesee/citylife:dev --name kooker-cluster
# or push to GHCR (requires a token with write:packages):
docker push ghcr.io/duikindiesee/citylife:dev
```

Then let Argo sync the `kooker-infra` manifests, or apply directly:

```sh
kubectl apply -k manifests/overlays/develop/citylife
kubectl -n kooker rollout status deploy/citylife
kubectl -n kooker port-forward svc/citylife 8080:80   # local check; open http://localhost:8080 (and ?tv=1)
```

## Confirm the cluster service and ingress rule

```sh
kubectl -n kooker get svc citylife          # type ClusterIP (ingress fronts it)
grep -R citylife manifests/base/ingress     # verifies the public ingress host rule
curl -sI https://citylife.example.invalid   # replace with configured ingress host; serves login-gated SPA
```
