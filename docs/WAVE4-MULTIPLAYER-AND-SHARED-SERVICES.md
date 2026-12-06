# Wave 4 Architecture, Multiplayer & Shared-Service Integration

This document describes the Wave 4 CityLife client architecture, shared-service contracts, authentication and WebSocket boundaries, and local/production proxy operations as implemented in the repository.

---

## 1. Entrypoints, Build Stamp & Engine Boundary

### 1.1 Multi-page Entrypoints (`vite.config.ts`)

`vite.config.ts` compiles five Rollup HTML entrypoints:

| Entrypoint | Dev Route | Production Nginx Route | Purpose |
| --- | --- | --- | --- |
| `index.html` | `/` | `/` (SPA fallback) | Main React Three Fiber world (`src/colony/main.tsx`) |
| `builder.html` | `/builder.html` | `/builder.html` | House and blueprint builder (`src/colony/builder/main.tsx`) |
| `kookerbook.html` | `/kookerbook.html` | `/kookerbook.html` | In-world social feed (`src/colony/social/kookerbookMain.tsx`) |
| `ask-kooker.html` | `/ask-kooker.html` | `/ask`, `/ask/`, `/ask-kooker`, `/ask-kooker/` | Public and authenticated Q&A board (`src/colony/social/askKookerMain.tsx`) |
| `town.html` | `/town.html` | `/town.html` | Legacy town build retained for reference |

The root application mounts in `src/colony/main.tsx`:

```tsx
<AuthGate>
  <StarterWorldGate>
    {(inventory) => <ColonyApp initialInventory={inventory} />}
  </StarterWorldGate>
</AuthGate>
```

### 1.2 Build Stamp & Diagnostic Readout (`src/colony/ui/BuildStamp.tsx`)

`resolveBuildStamp` in `vite.config.ts` injects three compile-time constants:
- `__BUILD_VERSION__`: `VITE_APP_VERSION || package.json.version`
- `__BUILD_SHA__`: `VITE_BUILD_SHA || git rev-parse --short=7 HEAD` (empty if `.git` is absent inside Docker builds unless supplied via build args)
- `__BUILD_TIME__`: `VITE_BUILD_TIME || new Date().toISOString()`

`BuildStamp` (`variant`: `"hud" | "fp" | "login"`) renders the build identity inside `.hud-corner-rail-left` (or inline on login) and, when `runtime` is attached outside the login view, displays live diagnostic coordinates (`X`, `Elev`, `Z`, `Hdg`, `Seed`) via `deriveDiagnosticReadout`.

### 1.3 `src/engine/` vs `src/colony/`

| Layer | Directory | Responsibility & Constraints |
| --- | --- | --- |
| Legacy deterministic town engine | `src/engine/*` (`agents.ts`, `api.ts`, `config.ts`, `economy.ts`, `index.ts`, `logistics.ts`, `rng.ts`, `simulation.ts`, `types.ts`, `world.ts`) | Framework-agnostic (zero React, Three.js, or DOM imports), deterministic seeded simulation covered by Node Vitest tests. |
| Active Colony world & Wave 4 client | `src/colony/*` (`render/`, `multiplayer/`, `home/`, `showroom/`, `car/`, `wallet/`, `bot/`, `ui/`, `runtime.ts`) | React 19, React Three Fiber (`@react-three/fiber`, `@react-three/drei`), Zustand, Rapier physics, shared-service HTTP/WS clients, and UI overlays. |

---

## 2. Authentication, Role Boundaries & HttpOnly Cookie Session

### 2.1 `AuthClient` (`src/colony/authClient.ts`) & `AuthGate` (`src/colony/ui/AuthGate.tsx`)

`AuthClient` persists session state in `sessionStorage` under `STORAGE_KEY = "citylife.session.v5"` (including optional `deviceId` for browser device binding, backed by stable `localStorage["citylife.deviceId"]` with an in-memory fallback when `localStorage` is unavailable) with an 8-hour fallback lifetime (`SESSION_MS`) and a 60-second pre-expiry refresh window (`REFRESH_SKEW_MS = 60_000`) for `APP_NAME = "citylife"`.

- **Basic Login:** `POST /kooker/api/auth/basic` with `Authorization: Basic ...` and JSON body `{ appName: "citylife", deviceId }` (establishing `deviceId = getOrCreateDeviceId()` and persisting it on `OperatorSession` across page reloads). Inactive-account `403` responses are classified by `classifyLoginFailure` (`ACCOUNT_REVOKED`, `ACCOUNT_PENDING_REVIEW`, `ACCOUNT_PENDING_CODE_ISSUED`, `ACCOUNT_DISABLED`).
- **Token Refresh:** `POST /kooker/api/auth/refresh` with `{ refreshToken, deviceId }`. Resolves `deviceId` from the refresh JWT's `deviceId` claim when it equals `"unknown"` (or when the restored `OperatorSession` lacks `deviceId` and the token carries a non-blank `deviceId` claim, preserving carried pre-upgrade sessions without forced re-login), and otherwise uses `session.deviceId || getOrCreateDeviceId()`. Preserves `deviceId` on the updated `OperatorSession`, synchronizes active `AuthClient` instances, and re-issues the BFF HttpOnly cookie via `issueCookieSession(data.accessToken)`. On `401`/`403` refresh rejection (including legacy null-`deviceId`-claim refresh tokens failing strict server binding checks), triggers fenced `logout()` + `clearCookieSession()` for observable safe recovery while keeping `localStorage["citylife.deviceId"]` intact; `AuthGate` subscribes to `AuthClient.subscribe(...)` so mounted pages transition immediately back to `LoginScreen` without requiring a manual page reload (preserving `?login=1` `forceLogin` display until explicit sign-in).
- **HttpOnly Cookie Issuance (BFF):** Immediately after login (and before authenticated WebSocket connections), `issueCookieSession()` sends `POST /api/v1/citylife/auth/cookie` (falling back to `/kooker/api/v1/citylife/auth/cookie` on `404`) with `Authorization: Bearer <token>` and `credentials: "same-origin"`. Operations serialize through `cookieOpChain` / `globalCookieOpChain` and are fenced by `sessionGeneration` + `AbortController` so rapid login/logout transitions cannot leave stale cookies active.
- **HttpOnly Cookie Clear:** `logout()` invalidates all active `AuthClient` instances and posts `POST /api/v1/citylife/auth/clear` (fallback `/kooker/api/v1/citylife/auth/clear` on `404`) with `credentials: "same-origin"` and a 5-second abort timeout.

### 2.2 Fail-Closed Roles & Dev Bypass

- **Roles:** `isCityLifeAdmin` requires `ADMIN`, `KOOKER_ADMIN`, or `CITYLIFE_ADMIN`. `isCityLifeModerator` checks `CITYLIFE_MODERATOR || isCityLifeAdmin`. `isCityLifePlayer` is `!isCityLifeAdmin` (fails closed to the restricted player view for all non-admin roles). `canEnterCityBuilder` permits `isCityLifeAdmin || operator === null`.
- **Local Dev Bypass (`src/colony/devAuthBypass.ts`):** `isLocalDevAuthBypass()` returns `true` **only** when `import.meta.env.DEV === true`, the host is loopback or LAN, and either `VITE_LOCAL_TEST` (`1`/`true`) or `?skipauth=1` is set. Production builds (`DEV === false`) always fail closed.

### 2.3 Verification Status, Environment Enablement & Known Limitations (As-Is)

- **Environment-specific enablement:** Production Nginx bundles (`DEV === false`) disable local dev auth bypass, read bot backend metadata from `/citylife-runtime.json`, and proxy `/kooker/*` to `KOOKER_GATEWAY`. Starter journey eligibility (`new-player-journey-v1`), showroom offers, and ledger settlement are server-controlled; welcome-grant/finance flows remain disabled when held server-side.
- **Executed test evidence (2026-12-05):**
  - Client candidate verification: `tests/auth-client.test.ts` (`58/58`), `tests/authGateRecovery.test.ts` (`2/2`), `tests/clientCookieTransportLifecycle.test.ts` (`8/8`), `npm run typecheck`, `npm run validate`, `npm run public-safety`, and `npm run build` passed.
  - Pinned pre-candidate DevTwo focused baseline (2026-12-05): `5/11` checks passed overall, with CityLife at `0/4` and Sportifine settlement returning `503 LEDGER_UNAVAILABLE` (summary counts only; candidate multiplayer/browser continuity awaits isolated Wave 1 rehearsal and authorized DevTwo candidate rerun).
  - Earlier November demos and Rover baseline runs in historical notes are preserved strictly as dated artifacts rather than current candidate proof.
- **Known limitations:** Pre-`c5cc1488` (`1.15.0` / `79571259`) refresh tokens carrying `deviceId: null` fail closed (`403 Device ID mismatch`) under strict `kooker-service-auth` validation and trigger fenced `logout()` + `clearCookieSession()` so the user re-authenticates once with a bound `deviceId`. Showroom purchase remains blocked whenever `kooker-service-ledger` returns `503 LEDGER_UNAVAILABLE`.
- **Planned work (not shipped):** Local neighbourhood console / bot-household linkage (`Spec 167`) and unshipped roadmap phases remain planned work and are not active in the current Wave 4 / Wave 1 candidate build.

---

## 3. Starter World Gate (`seed-4242`) & Parcel Manifest

Before `ColonyApp` or `ColonyRuntime` is constructed, `StarterWorldGate` (`src/colony/ui/StarterWorldGate.tsx`) blocks mount unless dev bypass is active and fetches the authoritative published world catalogue via `fetchPublishedStarterWorld("seed-4242", signal)` (`src/colony/home/starterWorldCatalogue.ts`):

- **Endpoint:** `GET /kooker/api/v1/citylife/worlds/${encodeURIComponent(worldId)}/starter-catalogue` (`STARTER_CATALOGUE_TIMEOUT_MS = 10_000`, `cache: "no-store"`).
- **World Config (`src/colony/config.ts`):** `COLONY.render.seed = 4242` (`seed-4242`) and `COLONY.world.size = 608`.
- **Validation (`parsePublishedStarterWorld`):**
  1. `response.published === true`
  2. `manifest.schemaVersion === "citylife.starter-parcel-manifest/v1"` and `manifest.worldId === worldId`
  3. `WorldLayoutDocument` parses cleanly with `layout.worldId === worldId`, `layout.revision.contentHash === manifest.layoutRevision`, and `layout.revision.parentHash === manifest.sourceLayoutRevision`
  4. Every entry in `manifest.plots` has a valid unique `plotId`, unique `frameId`, consistent geometry revision metadata, and a matching `region` frame on layer `"surface"` in `layout.frames`.

---

## 4. New-Player Journey, Wallet, Showroom 250 KCO & Starter Home

### 4.1 Fail-Closed Entitlement & Player Wallet

- **Journey Feature Flag (`src/colony/entitlement/newPlayerJourney.ts`):** `GET /kooker/api/v1/citylife/players/me/feature-flags/new-player-journey-v1` (8-second timeout, sends `Authorization: Bearer <token>` and token-derived `X-Kooker-User-Id`). Fails closed unless `enabled === true` and neither `killed === true` nor `state === "KILLED"`.
- **Player Wallet (`src/colony/wallet/playerWallet.ts`):** `GET /kooker/api/ledger/me/wallet` validates `ownerId === expectedAccountKey`, `appName === "citylife"`, `walletType === "DEFAULT"`, `instrument === "KCO"`, and a finite non-negative `balance`. An explicit `404` matching `/no DEFAULT wallet exists yet for this account/i` resolves to `"missing"`; any other error resolves to `"unavailable"` (never fabricated as zero).

### 4.2 Showroom Catalog & Authoritative Vehicle Purchase (`src/colony/showroom/showroomCatalog.ts`, `src/colony/car/carAcquisition.ts`)

`SHOWROOM_VEHICLES` defines three Karoo Motors vehicles with planned display baselines:

| Vehicle Key (`spec.id`) | Public Name | Class | Planned Baseline | GLB Asset |
| --- | --- | --- | --- | --- |
| `showroom:karoo-vonk-11` | Karoo Vonk 1.1 | Compact starter hatch | `250 KCO` | `/assets/citylife/cars/karoo_vonk.glb` |
| `showroom:karoo-x19-targa` | Karoo X19 Targa | Heritage sports targa | `950 KCO` | `/assets/citylife/cars/fiat_x19.glb` |
| `showroom:karoo-kaap-gt-v8` | Karoo Kaap GT-V8 | Heritage V8 coupe | `2400 KCO` | `/assets/citylife/cars/karoo_kaap_gt.glb` |

`ShowroomOverlay.tsx` auto-opens for an eligible authenticated player whose server ownership truth is empty (`shouldAutoOpenShowroom` in `carAcquisition.ts`) and relies exclusively on server-quoted pricing and ownership:

- **Ownership Truth:** `GET /kooker/api/v1/citylife/players/me/vehicle` (404 fallback `/kooker/api/v1/citylife/car-ownership`). `localStorage` (`citylife.car.ownership.v1.<scope>`) is a read-behind display cache only and never overrides server truth.
- **Server Quotes:** `GET /kooker/api/v1/citylife/players/me/vehicle/offers` (`parseVehicleOfferPrices`). If offers are unavailable or malformed, acquisition stays disabled rather than falling back to `plannedPriceK`.
- **Purchase:** `POST /kooker/api/v1/citylife/players/me/vehicle/purchase` (404 fallback `/kooker/api/v1/citylife/car-acquisitions`) sends `{ vehicleKey: serverVehicleKeyOf(key) }` (e.g. `"karoo-vonk-11"`) with header `Idempotency-Key: citylife:car-acquire:<userId>:<serverKey>`.
- **Outcome Mapping (`classifyAcquireStatus`):** `200`/`201` -> `owned`, `402`/`422` -> `insufficient_funds`, `202`/`409` -> `pending`, `401`/`403` -> `disabled`, `400` -> `unsupported`.

### 4.3 Starter Home Endpoints (`src/colony/home/starterProperty.ts`)

Starter property selection and house projection remain server-authoritative across:
- `GET /kooker/api/v1/citylife/players/me/home/eligible-neighbourhoods`
- `GET /kooker/api/v1/citylife/players/me/home`
- `GET /kooker/api/v1/citylife/players/me/home/available-plots` (in `starterCatalogueClient.ts`)
- `POST /kooker/api/v1/citylife/players/me/home/purchase`
- `POST /kooker/api/v1/citylife/players/me/home/build`
- `POST /kooker/api/v1/citylife/players/me/home/arrival`

---

## 5. Double-Entry Ledger & `LedgerSync`

- **In-Game Ledger (`src/colony/ledger.ts`):** Maintains balanced `LedgerEntry[]` double-entry transactions (sum of entries must net to `0`) in `CURRENCY = "₭"`, capping in-memory history at 200 `LedgerTxn` records.
- **Persistent Mirror (`src/colony/bot/ledgerSync.ts`):** `LedgerSync` mirrors in-game economic events onto `kooker-service-ledger` (`APP_NAME = "citylife"`, `CURRENCY = "KCO"`) without blocking the game loop:
  - Storage keys: `LS_QUEUE = "citylife.ledgersync.queue.v1"` (`QUEUE_CAP = 500`) and `LS_SYNCED = "citylife.ledgersync.synced.v1"` (`SYNCED_CAP = 2000`).
  - Content-addressed deterministic references (`moveRef`):
    - `deposit` -> `POST /kooker/api/ledger/wallets` (`citylife:deposit:<citizenId>`)
    - `purchase` (`LAND_PURCHASE`) -> `POST /kooker/api/ledger/transactions` (`citylife:purchase:<citizenId>:<lotId>`)
    - `commission` (`BUILD_FEE`) -> `POST /kooker/api/ledger/transactions` (`citylife:build:<fromCitizenId>:<lotId>`)
    - `furniture_purchase` (`FURNITURE_PURCHASE`) -> `POST /kooker/api/ledger/transactions` (`citylife:furniture:<citizenId>:<itemId>:<seq>`)
  - Sends `Authorization: Bearer <token>` and `X-Kooker-User-Id: <userId>`.
  - Transient errors (`5xx`, `429`, network failures) schedule a 15-second retry (`runtime.ts`); `4xx` contract errors halt FIFO draining with the queue preserved until the next `notice()`.

---

## 6. Queryless Multiplayer WebSocket, Locomotion Modes & Party Race HUD

### 6.1 Endpoint Security & Session Admission (`src/colony/multiplayer/multiplayerClient.ts`)

- **Approved Paths (`APPROVED_WS_PATHS`):** `"/api/v1/citylife/ws"` and `"/kooker/api/v1/citylife/ws"`.
- **`resolveAndValidateEndpoint`:**
  - Rejects `ws:` on `https:` pages, rejects credential-bearing userinfo URLs, rejects unapproved paths, and enforces same-origin (or loopback in dev/Node tests).
  - When `queryless: true` (`useCookieAuth === true` in `runtime.ts`), strips any `jwt` or `token` query parameters and relies solely on the HttpOnly cookie.
- **Connection & Handshake (`doConnect`):**
  1. Calls `ensureCookieAuth()` (`authClient.issueCookieSession()`). Failure emits `UNAUTHORIZED` and enters `"error"`.
  2. Opens WebSocket and sends `join_session` with `inviteCode`, `autoCreate`, `userId`, `username`, `protocolVersion: 2`, `vehicleKey` (stripped of `showroom:`), `worldId`, `layoutRevision`, `neighbourhoodKey`, and initial pose.
  3. Starts a 15-second `{ type: "ping" }` heartbeat.
  4. On `ws.onclose` (non-explicit), runs bounded exponential reconnect up to `maxReconnectAttempts = 5` (`min(5000, 500 * 2^(n-1))` ms).
  5. On `NEIGHBOURHOOD_MISMATCH`, performs at most one bounded negotiation (`hasNegotiatedNeighbourhood`) if the advertised neighbourhood key is present in `getValidNeighbourhoods(worldId, layoutRevision)`.

### 6.2 Locomotion Mode Epoch & Party Race HUD (`MultiplayerStatusHUD.tsx`, `TopbarMenu.tsx`)

- **Locomotion Modes:** `"driving" | "walking" | "riding_bus"` guarded by monotonic `modeEpoch`:
  - `exit_vehicle` -> `vehicle_exited`
  - `board_vehicle` -> `vehicle_boarded`
  - `request_board_bus` -> `bus_boarded`
  - `request_alight_bus` -> `bus_alighted`
- **Party Race Lifecycle (`PartyRaceState`):** `"lobby" | "countdown" | "active" | "racing" | "finished" | "cancelled"`, driven via `party_race_invite`, `party_race_join`, `party_race_ready`, `party_race_start`, `party_race_cancel`, and `party_race_leave`, surfaced in `MultiplayerStatusHUD` (`data-testid="party-race-panel"`) and the `Friends` tab in `TopbarMenu`.

---

## 7. AI Inference, Ask-Kooker & Social Routes

- **Bot Inference (`src/colony/bots.ts`):** `POST /kooker/api/v1/ai/route/chat` sends the player's own `Authorization: Bearer <token>` JWT.
- **Ask-Kooker (`src/colony/social/askKookerMain.tsx`):** Calls `/kooker/api/public/qa`, `/kooker/api/public/qa/ask`, `/kooker/api/v1/ai/qa/mine`, and `/kooker/api/v1/ai/qa/ask`.
- **Social Profiles (`src/colony/bot/kookerbookStore.ts`) & User Registration (`src/colony/kooker.ts`):** Calls `/kooker/api/v1/social/profiles` and `POST /kooker/api/users`.

---

## 8. Local Dev & Production Nginx Ops Runbook

### 8.1 Local Development (`vite.config.ts`)

- Dev server binds `127.0.0.1:5188` (or `0.0.0.0:5188` when `VITE_LAN=1` / `true`).
- Proxies `^/ws` and `^/api/v1/citylife/` (`ws: true`) to `http://127.0.0.1:9010` (`citylife-server`).
- Proxies `^/kooker/` (stripping the `/kooker` prefix) to `KOOKER_GATEWAY` (default `http://localhost:8081`).

### 8.2 Production Nginx & Entrypoint (`docker/default.conf.template`, `docker/entrypoint.sh`)

- **Probes & Config:** `/healthz` returns `200 ok`; `/citylife-runtime.json` returns `{"botBackend":"${CITYLIFE_BOT_BACKEND}","model":"${CITYLIFE_MODEL}"}` (no secrets).
- **Inference Pass-Through:** `location = /kooker/api/v1/ai/route/chat` forwards the browser's `Authorization: Bearer <token>` untouched with `X-Kooker-Tier: external` (no `CITYLIFE_PAT` injection).
- **BFF Cookie & WebSocket Proxy:**
  - `/{kooker/}api/v1/citylife/auth/{cookie,clear}` -> `${KOOKER_GATEWAY}/api/v1/citylife/auth/{cookie,clear}` with `Host: citylife-ws.internal`, `X-Forwarded-Proto: $citylife_public_scheme`, `proxy_pass_header Set-Cookie`.
  - `/{kooker/}api/v1/citylife/ws` -> `${KOOKER_GATEWAY}/api/v1/citylife/browser-ws` with `Host: citylife-ws.internal`, `Authorization ""` stripped, `Cookie` preserved, 3600s read/send timeouts, and `sanitized_wss` access logging.
  - Direct `/browser-ws` requests and trailing-slash or query-bearing variants (`?` / `%3F`) on sensitive BFF/WS paths return `404`.
- **Access & Error Log Sanitization:** `safe_combined` strips query strings on sensitive socket/cookie paths and query-bearing `Referer` headers. `docker/entrypoint.sh` creates `/var/log/nginx/error.log` as a named FIFO (`mkfifo`) drained by a pre-emission `sed -E` companion process that redacts query tokens (`token=`, `jwt=`, `auth=`) and `?`/`%3F` fragments on sensitive paths; if the companion dies while Nginx is running, the entrypoint fails closed and terminates Nginx.

---

## 9. UML Architecture & Behaviour Diagrams

### 9.1 Component & Gateway Architecture (`flowchart TB`)

```mermaid
flowchart TB
    subgraph Browser["Browser SPA (Vite :5188 / Nginx :80)"]
        Entry["index.html / builder.html / kookerbook.html / ask-kooker.html / town.html"]
        Auth["AuthClient (sessionStorage citylife.session.v5)"]
        Gate["StarterWorldGate (seed-4242 manifest)"]
        Runtime["ColonyRuntime + ColonySim"]
        MP["MultiplayerClient (protocolVersion 2, queryless WS)"]
        LedgerSync["LedgerSync (citylife.ledgersync.queue.v1)"]
        Entry --> Auth --> Gate --> Runtime
        Runtime --> MP
        Runtime --> LedgerSync
    end

    subgraph Proxy["Local Gateway Proxy (vite.config.ts / docker/default.conf.template)"]
        NginxBFF["BFF Cookie & WS Routes (/api/v1/citylife/{auth/cookie,auth/clear,ws})"]
        KookerProxy["Gateway Proxy (/kooker/* -> KOOKER_GATEWAY)"]
    end

    subgraph Upstream["Kooker Shared Services & Game Server"]
        CityLifeSrv["citylife-server (/api/v1/citylife/browser-ws)"]
        AuthSvc["kooker-service-auth (/api/auth/basic, /api/auth/refresh)"]
        UserSvc["kooker-service-user (/api/users, /api/v1/citylife/players/me/*, starter-catalogue)"]
        LedgerSvc["kooker-service-ledger (/api/ledger/me/wallet, /wallets, /transactions)"]
        AISvc["kooker-service-ai (/api/v1/ai/route/chat, /api/v1/ai/qa/*)"]
        SocialSvc["kooker-service-social (/api/v1/social/profiles)"]
    end

    Auth -->|"POST /kooker/api/auth/basic & refresh"| KookerProxy
    Auth -->|"POST /api/v1/citylife/auth/{cookie,clear}"| NginxBFF
    MP -->|"WSS /api/v1/citylife/ws (Cookie, no query JWT)"| NginxBFF
    Gate -->|"GET /kooker/api/v1/citylife/worlds/seed-4242/starter-catalogue"| KookerProxy
    Runtime -->|"GET/POST /kooker/api/v1/citylife/players/me/{vehicle,home}"| KookerProxy
    Runtime -->|"GET /kooker/api/ledger/me/wallet"| KookerProxy
    LedgerSync -->|"POST /kooker/api/ledger/{wallets,transactions}"| KookerProxy
    Runtime -->|"POST /kooker/api/v1/ai/route/chat"| KookerProxy
    Runtime -->|"GET/PUT /kooker/api/v1/social/profiles"| KookerProxy

    NginxBFF -->|"Rewrite /browser-ws + Host citylife-ws.internal (strip Authorization)"| CityLifeSrv
    KookerProxy -->|"Proxy to KOOKER_GATEWAY"| AuthSvc
    KookerProxy -->|"Proxy to KOOKER_GATEWAY"| UserSvc
    KookerProxy -->|"Proxy to KOOKER_GATEWAY"| LedgerSvc
    KookerProxy -->|"Proxy to KOOKER_GATEWAY"| AISvc
    KookerProxy -->|"Proxy to KOOKER_GATEWAY"| SocialSvc
```

### 9.2 Cookie Auth, `seed-4242` Gate, Showroom 250 KCO Purchase & WS Admission (`sequenceDiagram`)

```mermaid
sequenceDiagram
    participant Player
    participant SPA as CityLife SPA (AuthClient / ColonyApp)
    participant Proxy as Nginx / Vite Proxy + APISIX Gateway
    participant AuthSvc as kooker-service-auth
    participant UserSvc as kooker-service-user
    participant LedgerSvc as kooker-service-ledger
    participant CityLifeSrv as citylife-server

    Player->>SPA: Sign in with email & password
    SPA->>Proxy: POST /kooker/api/auth/basic (Basic Auth, appName citylife, deviceId)
    Proxy->>AuthSvc: Forward Basic Auth
    AuthSvc-->>SPA: 200 OK (accessToken JWT, refreshToken, user)
    SPA->>Proxy: POST /api/v1/citylife/auth/cookie (Bearer JWT, same-origin)
    Proxy->>CityLifeSrv: Proxy to /api/v1/citylife/auth/cookie
    CityLifeSrv-->>SPA: 200 OK + Set-Cookie (HttpOnly session cookie)

    SPA->>Proxy: GET /kooker/api/v1/citylife/worlds/seed-4242/starter-catalogue
    Proxy->>UserSvc: Forward Bearer JWT
    UserSvc-->>SPA: 200 OK (starter-parcel-manifest/v1 + WorldLayoutDocument)

    SPA->>Proxy: GET /feature-flags/new-player-journey-v1, /players/me/vehicle, /ledger/me/wallet
    Proxy->>UserSvc: Check entitlement & vehicle truth
    Proxy->>LedgerSvc: Read DEFAULT/KCO wallet balance
    UserSvc-->>SPA: enabled=true, owned=[] (opens ShowroomOverlay)

    SPA->>Proxy: GET /kooker/api/v1/citylife/players/me/vehicle/offers
    Proxy->>UserSvc: Fetch server quotes
    UserSvc-->>SPA: Offer karoo-vonk-11 (250 KCO planned baseline)
    Player->>SPA: Click Acquire (karoo-vonk-11)
    SPA->>Proxy: POST /players/me/vehicle/purchase (vehicleKey + Idempotency-Key)
    Proxy->>UserSvc: Forward purchase request
    UserSvc->>LedgerSvc: Debit player KCO wallet
    LedgerSvc-->>UserSvc: Balance updated
    UserSvc-->>SPA: 200/201 Owned
    SPA->>Proxy: Refresh GET /players/me/vehicle & GET /ledger/me/wallet

    SPA->>Proxy: WS Upgrade /api/v1/citylife/ws (Cookie only, no ?jwt=)
    Proxy->>CityLifeSrv: Upgrade /api/v1/citylife/browser-ws (Cookie preserved, Auth header stripped)
    SPA->>CityLifeSrv: join_session (worldId, layoutRevision, neighbourhoodKey, protocolVersion 2)
    CityLifeSrv-->>SPA: session_created / session_joined (modeEpoch, participants, partyRace)
```

### 9.3 Multiplayer Connection, Locomotion Mode & Party Race State Machine (`stateDiagram-v2`)

```mermaid
stateDiagram-v2
    [*] --> disconnected
    disconnected --> connecting: connect(roomCode)
    connecting --> connected: session_created / session_joined / session_reconnected
    connecting --> error: ensureCookieAuth failed / UNAPPROVED_ENDPOINT / mismatch
    connected --> connecting: ws.onclose (reconnectAttempts < 5) / bounded NEIGHBOURHOOD_MISMATCH
    connected --> disconnected: disconnect() / maxReconnectAttempts reached
    connected --> error: UNAUTHORIZED / TOKEN_EXPIRED / VEHICLE_NOT_OWNED / INVALID_EPOCH
    error --> connecting: connect() retry

    state connected {
        state "Locomotion Mode (modeEpoch)" as Locomotion {
            [*] --> driving
            driving --> walking: exit_vehicle -> vehicle_exited
            walking --> driving: board_vehicle -> vehicle_boarded
            walking --> riding_bus: request_board_bus -> bus_boarded
            riding_bus --> walking: request_alight_bus -> bus_alighted
        }
        --
        state "Party Race Lifecycle" as PartyRace {
            [*] --> idle
            idle --> lobby: party_race_invite
            lobby --> countdown: party_race_start (entrants ready)
            lobby --> cancelled: party_race_cancel
            countdown --> racing: countdown elapsed
            countdown --> cancelled: party_race_cancel
            racing --> active: checkpoint / lap progression
            active --> finished: winner crosses finish
            racing --> finished: winner crosses finish
            finished --> idle: party_race_leave
            cancelled --> idle: party_race_leave
        }
    }
```

### 9.4 Client Colony, Economy & Multiplayer State Models (`classDiagram`)

```mermaid
classDiagram
    class OperatorSession {
        +string token
        +string refreshToken
        +string deviceId
        +number expiresAt
        +string id
        +string userId
        +string[] scopes
        +string[] roles
    }
    class ColonyState {
        +string name
        +number colonists
        +number treasury
        +Ledger ledger
        +Map remoteRacers
        +operatorCar
    }
    class Ledger {
        +Record accounts
        +LedgerTxn[] txns
        +number nextId
    }
    class LedgerSync {
        +LedgerMove[] queue
        +Set synced
        +notice(move)
        +drain()
        +status() SyncStatus
    }
    class MultiplayerClient {
        +MultiplayerStatus status
        +string sessionId
        +string inviteCode
        +string participantId
        +string worldId
        +string layoutRevision
        +string neighbourhoodKey
        +number modeEpoch
        +connect(roomCode)
        +sendDrivingInput(input)
        +sendWalkingInput(input)
        +invitePartyRace(options)
    }
    class RemoteRacer {
        +string participantId
        +string userId
        +string username
        +string vehicleKey
        +string mode
        +number modeEpoch
        +number x
        +number z
        +number heading
        +number speed
    }
    class PartyRaceState {
        +string raceId
        +string hostParticipantId
        +PartyRaceStatus status
        +PartyRaceCheckpoint[] checkpoints
        +PartyRaceEntrant[] entrants
        +string winnerParticipantId
    }
    class HomeTruth {
        +boolean owned
        +string status
        +string neighbourhoodKey
        +string plotId
        +string frameId
        +string onboardingState
        +boolean isResident
        +string vehicleId
    }
    class PublishedPlayerInventory {
        +string worldId
        +string layoutRevision
        +string[] plotIds
        +Map plotFrames
        +Map plotGeometry
    }

    ColonyState *-- Ledger
    ColonyState "1" o-- "*" RemoteRacer
    MultiplayerClient --> PartyRaceState : tracks
    LedgerSync --> Ledger : mirrors moves
    OperatorSession --> PublishedPlayerInventory : gates load
    OperatorSession --> HomeTruth : owns
```

### 9.5 Persisted & Shared-Service Entity Relationship Model (`erDiagram`)

```mermaid
erDiagram
    USER_ACCOUNT ||--|| PLAYER_WALLET : owns_default_kco
    USER_ACCOUNT ||--o{ LEDGER_TXN : initiates
    PLAYER_WALLET ||--o{ LEDGER_TXN : settles_entries
    USER_ACCOUNT ||--o{ PLAYER_VEHICLE : acquires
    USER_ACCOUNT ||--o| PLAYER_HOME : claims_parcel
    USER_ACCOUNT ||--o{ MULTIPLAYER_SESSION : joins_as_participant
    MULTIPLAYER_SESSION ||--o| PARTY_RACE : hosts

    USER_ACCOUNT {
        string userId PK
        string email
        string displayName
        string[] roles
    }
    PLAYER_WALLET {
        string ownerId FK
        string appName
        string walletType
        string instrument
        number balanceKco
    }
    LEDGER_TXN {
        string reference PK
        string appName
        string transactionType
        string initiatorId FK
        number amount
    }
    PLAYER_VEHICLE {
        string vehicleKey PK
        string ownerId FK
        string idempotencyKey
        number quotedPriceKco
    }
    PLAYER_HOME {
        string ownerId FK
        string worldId
        string layoutRevision
        string neighbourhoodKey
        string plotId
        string frameId
        string onboardingState
    }
    MULTIPLAYER_SESSION {
        string sessionId PK
        string inviteCode
        string worldId
        string neighbourhoodKey
        int protocolVersion
        int modeEpoch
    }
    PARTY_RACE {
        string raceId PK
        string sessionId FK
        string hostParticipantId
        string status
        string winnerParticipantId
    }
```
