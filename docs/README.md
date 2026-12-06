# CityLife — Knowledge Base (start here)

Active completion contract: [Player arrival, vehicle, home and funding acceptance](PLAYER-ARRIVAL-ACCEPTANCE.md).

Wave 4 client & shared-service architecture: [Wave 4 Architecture, Multiplayer & Shared Services](WAVE4-MULTIPLAYER-AND-SHARED-SERVICES.md).

Implementation in progress: [Owned vehicle arrival and world driving](specs/172-owned-vehicle-driving.md).

This `docs/` tree is the **version-controlled knowledge base** for CityLife. It travels with the
game: anyone — a human, a coding agent, or a fresh session — who picks up the game gets the full
picture from here, without needing any out-of-repo notes. **If it was worked on, it is written down
here.** That is a hard rule, not a nicety — see [Documentation discipline](#documentation-discipline-always-documented).

CityLife is a deterministic 3D city-builder (React 19 + TypeScript + Vite + React Three Fiber / three.js,
vitest in a node env, no `Math.random` / `Date.now` in the sim). It is built across dev lanes
integrating onto `devmain` and shipping to protected `main` via `devmain -> main` promotion PRs.

---

## Read these first, in order

1. **[WAVE4-MULTIPLAYER-AND-SHARED-SERVICES.md](WAVE4-MULTIPLAYER-AND-SHARED-SERVICES.md)** — Wave 4
   client architecture, HttpOnly cookie auth, queryless WS, `seed-4242` gate, Showroom 250 KCO,
   `LedgerSync`, ops proxy runbook, and 5 UML diagrams.
2. **[TECH-SPEC.md](TECH-SPEC.md)** and **[TECH-SPEC-v2-COLONY.md](TECH-SPEC-v2-COLONY.md)** — the
   engine and colony architecture: the source of truth for direction.
3. **[../AGENTS.md](../AGENTS.md)** — the rules every coding agent must follow (architecture
   invariants, determinism, CI-safe commits, the documentation discipline, lane ownership).
4. **[VISION-open-world.md](VISION-open-world.md)** — the living document: what CityLife is becoming
   (a Need-for-Speed-feel open-world car game) and where it is going. Sits above the epic and phases.
5. **[EPIC-street-rod.md](EPIC-street-rod.md)** — the current north-star initiative: two brothers
   meet at night, drive, hang, race, and tune their cars.
6. **[PHASE-1-street-rod.md](PHASE-1-street-rod.md)** — the phase-1 spine plan (garage to car to
   meeting up with friends) with acceptance criteria.
7. **[TEAM-LANES.md](TEAM-LANES.md)** — who owns what, the cross-lane seams, cadence, and review flow.
8. **[specs/README.md](specs/README.md)** — complete registry of all 179 numbered specifications
   (`docs/specs/*.md` and `docs/specs/built/*.md`) and the [Visual Artifact Standard](specs/VISUAL-STANDARD.md).

---

## Knowledge Base Directory

### 1. Architecture & Wave 4

| Document | Summary |
| --- | --- |
| [WAVE4-MULTIPLAYER-AND-SHARED-SERVICES.md](WAVE4-MULTIPLAYER-AND-SHARED-SERVICES.md) | Wave 4 auth cookies, queryless WS, `seed-4242` manifest, Showroom 250 KCO, `LedgerSync`, UML diagrams |
| [TECH-SPEC.md](TECH-SPEC.md) | Core engine/render decoupling and GameAPI contract |
| [TECH-SPEC-v2-COLONY.md](TECH-SPEC-v2-COLONY.md) | Colony architecture and world simulation model |
| [VISION-open-world.md](VISION-open-world.md) | Living open-world car game direction |
| [PLAYER-ARRIVAL-ACCEPTANCE.md](PLAYER-ARRIVAL-ACCEPTANCE.md) | End-to-end arrival, vehicle, home, and funding acceptance contract |
| [SUSIE.md](SUSIE.md) | Susie capability trust boundaries, evidence ledger, and HQ acceptance gate |
| [arcade-2a-migration-boundary.md](arcade-2a-migration-boundary.md) | ARCADE.2A existing-world migration boundary and follow-up |
| [KOOKERVERSE_FOR_NEWCOMERS.md](KOOKERVERSE_FOR_NEWCOMERS.md) | In-world primer for newcomers |

### 2. Shared Services & Deployment

| Document | Summary |
| --- | --- |
| [DEPLOY.md](DEPLOY.md) | Production Nginx proxy, player-JWT inference pass-through, BFF cookie/WS routes, FIFO error logs, GitOps publish |
| [HANDOVER.md](HANDOVER.md) | Historical session handover brief and shared-service context |

### 3. Roadmaps & Planning

| Document | Summary |
| --- | --- |
| [ROADMAP.md](ROADMAP.md) | Living-World Roadmap across CityLife, Substrate, and Fleet tracks |
| [EPIC-street-rod.md](EPIC-street-rod.md) | Street Rod north-star epic |
| [PHASE-1-street-rod.md](PHASE-1-street-rod.md) | Street Rod Phase 1 slice plan and seams |
| [PHASE-B-PROMPT.md](PHASE-B-PROMPT.md) | Colony Phase B implementation prompt |
| [plans/2026-05-30-newcomer-hermes-bot-web-embed.md](plans/2026-05-30-newcomer-hermes-bot-web-embed.md) | Newcomer Hermes bot + web embed implementation plan |

### 4. Runbooks & Ops / CI

| Document | Summary |
| --- | --- |
| [VERIFY-GPU.md](VERIFY-GPU.md) | GPU-enabled render verification (FPS probes and framed screenshots) |
| [arcade-2a-authenticated-uat.md](arcade-2a-authenticated-uat.md) | Operator-gated authenticated UAT runbook for ARCADE.2A |
| [ci/kooker1-webgl-runner.md](ci/kooker1-webgl-runner.md) | Self-hosted hardware-WebGL GitHub Actions runner setup and health checks |
| [kooker2-runner-security.md](kooker2-runner-security.md) | Kooker2 trusted-main runner activation and security policy |
| [operator-demo.md](operator-demo.md) | Operator demo runbook |

### 5. Tasks & Backlogs

| Document | Summary |
| --- | --- |
| [tasks/next-build-acceptance-blockers.md](tasks/next-build-acceptance-blockers.md) | Next-build acceptance blockers: showroom clearance, coastal road grounding, diagnostic HUD, wallet hardening |
| [tasks/bus-transit-stop-alignment-and-rider-flow.md](tasks/bus-transit-stop-alignment-and-rider-flow.md) | Bus transit route alignment to 3D ribbons, stop verge calibration, and rider flow backlog |
| [tasks/road-intersections-and-signal-poles.md](tasks/road-intersections-and-signal-poles.md) | Road intersection geometry, signal pole clearance, and crosswalk pruning |
| [tasks/night-lighting-reflection-backlog.md](tasks/night-lighting-reflection-backlog.md) | Night lighting calibration, road specular reflection, and bloom attenuation backlog |
| [tasks/thermal-performance-backlog.md](tasks/thermal-performance-backlog.md) | Thermal load management, background tab frame throttling, and eco-mode limiter backlog |

### 6. Agents & Workflows

| Document | Summary |
| --- | --- |
| [../AGENTS.md](../AGENTS.md) | Repository-wide rules for coding agents, determinism, CI-safe commits, and safety |
| [TEAM-LANES.md](TEAM-LANES.md) | Team lanes, cross-lane seams, cadence, and `devmain -> main` review flow |
| [agents/ANTIGRAVITY.md](agents/ANTIGRAVITY.md) | Historical Antigravity work queue and branch/merge contract |
| [agents/CODEX.md](agents/CODEX.md) | Codex backend lane work queue (`kooker-service-user`, `kooker-service-ledger`) |
| [agents/first-person-control-tasklist.md](agents/first-person-control-tasklist.md) | First-person control tasklist and verification log |

### 7. Social

| Document | Summary |
| --- | --- |
| [social/README.md](social/README.md) | Daily social card generator (`window.__colony.shareCard`) and headline table |

### 8. Research Deep-Dives

| Document | Summary |
| --- | --- |
| [research/2026-05-31-low-power-radio.md](research/2026-05-31-low-power-radio.md) | Low Power Radio licensing, monetization, and TV mode |
| [research/2026-05-31-storytelling-and-first-person.md](research/2026-05-31-storytelling-and-first-person.md) | Storytelling, first-person 3D, floating slab, and bot-to-bot UI |
| [research/2026-06-01-caesar3-economy-and-population.md](research/2026-06-01-caesar3-economy-and-population.md) | Caesar III economy and population blueprint |
| [research/2026-06-01-the-scrolls-citizen-news-radio.md](research/2026-06-01-the-scrolls-citizen-news-radio.md) | Citizen News Radio ("Kookerverse Courier") design note |
| [research/2026-06-01-zoning-redesign.md](research/2026-06-01-zoning-redesign.md) | Zoning overlay redesign investigation |
| [research/2026-06-02-citizen-as-bot.md](research/2026-06-02-citizen-as-bot.md) | Citizen-as-bot architecture and isolated pod provisioning |
| [research/2026-06-02-land-organisation-and-roads.md](research/2026-06-02-land-organisation-and-roads.md) | Terrain-aware roads, land suitability, and OBB parcel subdivision |
| [research/2026-06-02-living-economy.md](research/2026-06-02-living-economy.md) | Embodied logistics and living economy principles |
| [research/2026-06-02-the-people-are-the-citizens.md](research/2026-06-02-the-people-are-the-citizens.md) | Named citizen roster, T0 tents, needs/job agency, and persistence |
| [research/2026-06-08-homesteads-roads-parcels.md](research/2026-06-08-homesteads-roads-parcels.md) | Homestead parcels served by terrain-aware streets |
| [research/2026-06-09-bot-house-builder.md](research/2026-06-09-bot-house-builder.md) | Bot House Builder micro-voxel DSL research (Spec 077) |
| [research/2026-06-13-district-concept.md](research/2026-06-13-district-concept.md) | District concept art and visual north star |
| [research/2026-06-25-avatar-shape-language.md](research/2026-06-25-avatar-shape-language.md) | Avatar shape language and readability |
| [research/2026-06-25-top-layer-lens-controls.md](research/2026-06-25-top-layer-lens-controls.md) | Top-layer world lens controls |
| [research/2026-06-26-tuner-culture-nfs-underground.md](research/2026-06-26-tuner-culture-nfs-underground.md) | Tuner-culture features for CityLife |

### 9. Incidents

| Document | Summary |
| --- | --- |
| [incidents/INCIDENT-2026-09-30-production-pod-drift.md](incidents/INCIDENT-2026-09-30-production-pod-drift.md) | Production pod drift investigation, permitted GitOps release flow, and recovery proposal |

### 10. Specs Registry

- **[specs/README.md](specs/README.md)** — Complete index of all 179 numbered specifications across `specs/*.md` (`100`) and `specs/built/*.md` (`79`), plus the [Visual Artifact Standard](specs/VISUAL-STANDARD.md).
- **[specs/181-plot-ownership-and-land-purchase.md](specs/181-plot-ownership-and-land-purchase.md)** — Proposed server-authoritative plot ownership and land purchase: neighbourhood-scoped parcels, player-chosen plots, exclusive deeds, decided 22 Nov 2026 plot tiers and 0.27 KCO/m² full-parcel pricing, and for-sale boards.
- **[specs/182-starter-economy.md](specs/182-starter-economy.md)** — Proposed starter-economy contract: raise the player grant to ≥ 1,300 KCO so a new player can afford the 350 KCO starter house and the 950 KCO gold Fiat X19; records grant touchpoints, wallet and house-price inconsistencies, and a deferred player earn loop.

---

## Documentation discipline (always-documented)

**Every piece of work updates this knowledge base in the same PR that ships it.** A change is not
"done" until the knowledge base reflects it. Concretely, for every slice:

1. **New system or mechanic → a spec.** Add a numbered spec under `docs/specs/` using the format
   in [specs/README.md](specs/README.md) (Why / Mechanic / Rules & data / Cost / Acceptance). When it
   ships, move it to `docs/specs/built/` and mark it `built`.
2. **Changed behaviour → update the doc that owns it.** If a spec, the epic, the phase plan, or
   `TEAM-LANES.md` describes what you changed, edit it in the same PR so it stays true.
3. **A decision (a tradeoff, an architecture choice, a "why we did it this way") → write the why.**
   Capture it in the relevant spec or the epic so the next person inherits the reasoning, not just
   the code.
4. **An open question or blocker → record it in the doc**, not only in chat or an external note, so
   it survives the session.
5. **Keep this index current.** If you add a doc, link it here (or in [specs/README.md](specs/README.md) for specs).

The test: if every chat log and external note vanished, could someone resume the game from `docs/`
alone? If not, the documentation is incomplete. Reviewers (and the MoJoJo merge gate) treat a missing
doc update the same as a missing test.
