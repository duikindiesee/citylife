# CityLife

CityLife is a browser-based 3D world where players can drive, build, visit places, and grow a
neighbourhood over time. The current application is the React Three Fiber world on `/`; older
experiments remain available only where they are still useful as explicit legacy entry points.

The project is developed in public, with product decisions and implementation contracts kept next
to the code in [`docs/`](docs/README.md).

## What is in the current build

- a procedural island world with terrain, ocean, roads, neighbourhoods, houses, commercial sites,
  landmarks, and nested building interiors;
- third-person walking and driving, road rallies, traffic, buses, stops, and route behaviour;
- an authenticated player experience with persisted world and player state;
- builder, blueprint, GLB, placement-survey, and showroom tooling;
- a deterministic simulation core with Vitest coverage; and
- an authoritative spatial registry that gives parcels, buildings, rooms, doors, seats, roads, and
  portals stable addresses.

CityLife is no longer configured around an Ollama or Gemma mayor. Any future agent runtime is an
external, capability-scoped service and is not a browser-side model setup step.

## Local neighbourhoods

The next neighbourhood boundary is being specified, not advertised as shipped. A player will be
able to link a local Docker or Kubernetes neighbourhood through a CityLife console and a local
connector. Bots may then appear at declared work anchors inside the player's house while their
containers, data, and secrets remain on the local server.

The proposed design has three hard rules:

1. The house is a building plan. Its interior rooms and anchors must fit within its authoritative
   exterior footprint and height envelope.
2. The browser never receives a container socket, DNS token, tunnel credential, or raw vault value.
   CityLife talks to its backend; the backend talks to a narrowly scoped local connector.
3. A secret is represented by a provider-neutral vault reference and safe status metadata. Its value
   stays inside the selected local secret provider.

See [Spec 167 — Local neighbourhood console and bot households](docs/specs/167-local-neighbourhood-console-and-bot-households.md)
for the proposed contract and delivery phases.

## Run locally

Requirements: a current Node.js LTS release and npm.

```bash
npm ci
npm run dev
```

Open [http://localhost:5188](http://localhost:5188).

Before submitting a change, run:

```bash
npm run typecheck
npm run validate
npm run public-safety
npm test
npm run build
```

## Entry points

| Route              | Purpose                                  |
| ------------------ | ---------------------------------------- |
| `/`                | Current CityLife world                   |
| `/builder.html`    | World and asset builder tools            |
| `/kookerbook.html` | In-world reference experience            |
| `/ask-kooker.html` | Ask-Kooker Q&A board (`/ask` in nginx)   |
| `/town.html`       | Legacy town build retained for reference |

## Wave 4 Multiplayer & Shared Services

Wave 4 integrates the browser client (`src/colony/`) with `citylife-server` and the Kooker shared services behind same-origin Vite (`:5188`) and production Nginx (`:80`) proxies:

- **Starter World Gate (`seed-4242`)**: `StarterWorldGate` validates the published `citylife.starter-parcel-manifest/v1` catalogue from `GET /kooker/api/v1/citylife/worlds/seed-4242/starter-catalogue` before mounting `ColonyRuntime`.
- **Auth & HttpOnly Cookie WS**: `AuthClient` (`citylife.session.v5`, backed by `localStorage["citylife.deviceId"]` with an in-memory fallback when `localStorage` is unavailable) exchanges credentials via `/kooker/api/auth/basic` with `{ appName: "citylife", deviceId }`, renews expired sessions via `/kooker/api/auth/refresh` with `{ refreshToken, deviceId }` (preserving carried `c5cc1488+` `"unknown"`-claim sessions without forced re-login, re-issuing the host-only HttpOnly session cookie via `/api/v1/citylife/auth/cookie`, and failing closed via fenced `logout()` + `/api/v1/citylife/auth/clear` on `401`/`403` with reactive `AuthGate` transition back to `LoginScreen` without a manual page reload), and connects `MultiplayerClient` (`protocolVersion: 2`) over queryless WebSockets (`/api/v1/citylife/ws`, proxied upstream to `/api/v1/citylife/browser-ws`).
- **Showroom 250 KCO & Wallet**: `ShowroomOverlay` renders the Karoo Motors lineup (`karoo-vonk-11` 250 KCO planned baseline, `karoo-x19-targa`, `karoo-kaap-gt-v8`) using server-quoted prices from `kooker-service-user`, `Idempotency-Key` purchases, and `GET /kooker/api/ledger/me/wallet`.
- **LedgerSync, Friends & Party Race HUD**: `LedgerSync` (`citylife.ledgersync.queue.v1`) mirrors in-game double-entry ledger moves to `kooker-service-ledger`; `TopbarMenu` (`Friends` tab) and `MultiplayerStatusHUD` manage room invites and `PartyRaceState`; `BuildStamp` surfaces build metadata and diagnostic pose coordinates.

See [`docs/WAVE4-MULTIPLAYER-AND-SHARED-SERVICES.md`](docs/WAVE4-MULTIPLAYER-AND-SHARED-SERVICES.md) for the full contracts, ops runbook, and all 5 UML diagrams.

```mermaid
flowchart TB
    SPA["CityLife SPA (AuthGate -> StarterWorldGate seed-4242 -> ColonyApp)"]
    Vite["Vite Dev :5188 (/api/v1/citylife/*, /ws -> 127.0.0.1:9010)"]
    Nginx["Nginx Prod :80 BFF (/api/v1/citylife/{auth/cookie,auth/clear,ws})"]
    GW["Gateway Proxy (/kooker/* -> KOOKER_GATEWAY)"]
    Srv["citylife-server (local :9010 or upstream /browser-ws)"]
    Shared["Kooker Services (auth, user, ledger, ai, social)"]

    SPA -->|"Dev: cookie + WS"| Vite
    SPA -->|"Prod: cookie + queryless WS"| Nginx
    SPA -->|"Bearer JWT API calls"| GW
    Vite -->|"Direct proxy to 127.0.0.1:9010"| Srv
    Nginx -->|"KOOKER_GATEWAY + /browser-ws + Host citylife-ws.internal"| Srv
    GW --> Shared
```

## Architecture at a glance

- `src/colony/` owns the current world, simulation, persistence, gameplay, and product systems.
- `src/render/` owns shared rendering primitives.
- `src/engine/` contains the legacy deterministic town engine still covered by tests.
- `docs/specs/` contains numbered mechanics and system contracts.
- `docs/TECH-SPEC-v2-COLONY.md` and `docs/VISION-open-world.md` describe the technical and product
  direction; the numbered specs govern individual slices.

Start with the [documentation index](docs/README.md), then read [`AGENTS.md`](AGENTS.md) before making
changes. `main` is protected: changes ship through a reviewed pull request with tests and the matching
documentation update.

## Security and privacy

Do not commit credentials, personal data, private hostnames, runtime state, or player content. Public
examples use reserved identifiers and `.invalid` domains. Local neighbourhood integrations must fail
closed, use least-privilege capabilities, keep secrets server-side, and expose only the minimum safe
status required by the console.

## Verification, Environment Enablement & Known Limitations (As-Is)

- **Environment-specific enablement**: `isLocalDevAuthBypass()` (`?skipauth=1` or `VITE_LOCAL_TEST=1`) is strictly confined to local `DEV` builds on loopback/LAN hosts; production and cluster bundles fail closed. Runtime inference mode is configured via `/citylife-runtime.json` (`CITYLIFE_BOT_BACKEND`, `CITYLIFE_MODEL`), and `/kooker/*` proxies to `KOOKER_GATEWAY`. Welcome grants and starter-finance flows depend on server-side configuration and remain disabled when held.
- **Executed verification evidence (2026-12-05)**:
  - Client candidate verification (`fix/wave1-citylife-refresh-deviceid`): `tests/auth-client.test.ts` (58/58 passed), `tests/authGateRecovery.test.ts` (2/2 passed), `tests/clientCookieTransportLifecycle.test.ts` (8/8 passed), `npm run typecheck`, `npm run validate`, `npm run public-safety`, and `npm run build` passed.
  - Pinned pre-candidate DevTwo focused baseline (2026-12-05): `5/11` checks passed overall, with CityLife at `0/4` and Sportifine settlement blocked on `503 LEDGER_UNAVAILABLE` (recorded as summary baseline status; candidate browser/multiplayer acceptance requires the isolated Wave 1 rehearsal and authorized DevTwo rerun).
  - Earlier November demos and Rover journey runs referenced in historical notes remain dated artifacts and do not substitute for current candidate acceptance.
- **Known limitations**: Legacy `1.15.0` (`79571259`) refresh tokens whose JWT `deviceId` claim is `null` fail closed (`403 Device ID mismatch`) against strict `kooker-service-auth` validation and recover via fenced sign-out and re-login; showroom purchase requires live `kooker-service-user` quotes and `kooker-service-ledger` availability.
- **Planned work (not shipped)**: Local neighbourhood console / bot-household linkage ([Spec 167](docs/specs/167-local-neighbourhood-console-and-bot-households.md)) and unshipped phases in [`docs/ROADMAP.md`](docs/ROADMAP.md) are planned work, separate from shipped Wave 4 / Wave 1 candidate behavior.

## Project status

The repository version is recorded in [`package.json`](package.json). Shipped work, active phases,
and proposals are tracked in [`docs/ROADMAP.md`](docs/ROADMAP.md) and [`docs/specs/`](docs/specs/).
