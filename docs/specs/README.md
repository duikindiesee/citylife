# Kookerverse self-design pipeline & Specification Registry

CityLife's **game mechanics** are designed in numbered specifications and implemented via reviewable slices. Two goal-framed routines historically drove the self-design pipeline:

1. **Design Council** — Hermes citizens (via the kooker inference choke point) propose **one
   game-mechanic specification** they want added to the world, written to `proposed/`. Each spec must
   account for what it **costs in materials and labour** (the Caesar III model: nothing is free, and
   buildings need people). Prefer a live Hermes proposal; fall back to an in-character proposal when
   the inference is unavailable.

2. **Review & Build** — reads `proposed/`, picks the most **foundational, unbuilt** spec, implements
   it as real mechanics (engine code + tests) in the worktree, verifies (`typecheck` + `test` + a
   live screenshot on :5188), opens/updates a PR, and moves the spec to `built/`. It must **never
   break the build** and must keep construction gated on labour + materials (no random pop-ups).

The AI decides _what_ to build or change; the review routine decides _how_ and verifies it.

> **Registry note on duplicate historical IDs:** Seven spec numbers (`075`, `076`, `144`, `148`, `151`, `167`, `169`) appear on two files across `docs/specs/` and `docs/specs/built/` from parallel lanes. All filenames are preserved verbatim so existing references stay intact.

---

## Visual Standard

| Document | Purpose |
| --- | --- |
| [VISUAL-STANDARD.md](VISUAL-STANDARD.md) | Binding visual component format ("every thing is a seen thing") |

---

## Active, Proposed, Building & Under-Review Specifications (50)

| Spec ID | File | Title | Status |
| --- | --- | --- | --- |
| 075 | [075-citizen-accounts-and-owned-hermes.md](075-citizen-accounts-and-owned-hermes.md) | Spec 075 — Citizen accounts and owned Hermes | proposed |
| 076 | [076-bot-login-and-first-person.md](076-bot-login-and-first-person.md) | Spec 076 — Bot login, dual-credential identity, and first-person embodiment | proposed |
| 077 | [077-bot-house-builder.md](077-bot-house-builder.md) | Spec 077 — The Bot House Builder | proposed |
| 078 | [078-joe-the-crab-resident.md](078-joe-the-crab-resident.md) | Spec 078 — Joe the Crab, Founding Resident of Landing One | proposed |
| 079 | [079-commercial-plots-and-shops.md](079-commercial-plots-and-shops.md) | Spec 079 — Commercial plots and shops | building (P0 done 2026-06-13) |
| 080 | [080-bot-workstations.md](080-bot-workstations.md) | Spec 080 — Bot workstations | proposed |
| 081 | [081-ad-boards.md](081-ad-boards.md) | Spec 081 — Ad boards | proposed |
| 082 | [082-kookerbook.md](082-kookerbook.md) | Spec 082 — Kookerbook (the bot social network) | proposed |
| 083 | [083-builder-negotiation.md](083-builder-negotiation.md) | Spec 083 — Viw the Builder and the construction negotiation | proposed |
| 084 | [084-world-v2.md](084-world-v2.md) | Spec 084 — World v2: the 10x estate | accepted (design-council synthesis, 2026-06-12) |
| 085 | [085-land-economy.md](085-land-economy.md) | Spec 085 — Land economy: priced plots + Kook wallets | building |
| 086 | [086-distributed-city.md](086-distributed-city.md) | Spec 086 — The distributed city | building (P0 done 2026-06-13) |
| 087 | [087-road-rally-minigame.md](087-road-rally-minigame.md) | Spec 087 — CityLife Road Rally Mini-Game | reviewed by Claude — approve-with-changes (see review note at the foot) |
| 088 | [088-builder-expansion.md](088-builder-expansion.md) | Spec 088 — House-builder expansion: multi-level, furniture, inventory, marketplace | building |
| 089 | [089-furniture-arrangement.md](089-furniture-arrangement.md) | Spec 089 — Furniture arrangement: rearrange your house, any time | building |
| 097 | [097-rally-point.md](097-rally-point.md) | Spec 097 — Hilltop Rally Point (race rendezvous) | R1 + R2 built; R3–R5 planned. |
| 099 | [099-street-rod-vision.md](099-street-rod-vision.md) | Spec 099 — Street Rod: the CityLife North-Star | proposed / unlabelled |
| 102 | [102-commercial-garage-hero-glb.md](102-commercial-garage-hero-glb.md) | Spec 102 — Commercial Garage Hero GLB | building |
| 108 | [108-land-tools-tile-zoning-large-plots-venues.md](108-land-tools-tile-zoning-large-plots-venues.md) | Spec 108 — Land Tools: RCT-style tile zoning, large plots, and real venues | DESIGN — direction decisions LOCKED (see Decisions) · Owner: lead (design) + Jack/World & Joe/UI (slices) · Date: 2026-06-26 |
| 109 | [109-commercial-grading-and-garage-landmark.md](109-commercial-grading-and-garage-landmark.md) | Spec 109 — Commercial pad grading + the missing garage landmark | IN PROGRESS — P0 merged in #178; P1/P2 garage landmark implemented in current Jack/World slice · Date: 2026-06-26 · Source: operator screenshot + a multi-agent root-cause audit |
| 110 | [110-corner-garage-two-street-lot.md](110-corner-garage-two-street-lot.md) | Spec 110 — Corner garage: two-street L-lot, glass showroom + drive-in bays + corner island pylon | DESIGN · Date: 2026-06-26 · Owner: lead (design) · Source: the operator brief + NFS corner-garage reference |
| 138 | [138-first-person-slate.md](138-first-person-slate.md) | Spec 138 — the Colony Slate: first-person viewmodel arms + diegetic HUD (PLANNED) | **planned, not built**. This spec is the plan of record; move to `built/` when |
| 141 | [141-citizen-characters-scale.md](141-citizen-characters-scale.md) | Spec 141 — animated citizen characters + the world scale constitution (PLANNED) | **planned, not built**. Companion to spec 138 (Colony Slate). Asset work is |
| 145 | [145-animated-tarentaal-glb-flocks.md](145-animated-tarentaal-glb-flocks.md) | Spec 145 — Animated Tarentaal GLB Flocks | proposed |
| 147 | [147-mobile-road-rally-driving-controls.md](147-mobile-road-rally-driving-controls.md) | Spec 147 — Mobile Road Rally driving controls | UPDATED · Date: 2026-06-26 · Owner: Joe / Player & UI |
| 150 | [150-canonical-sol-and-commercial-transit.md](150-canonical-sol-and-commercial-transit.md) | Spec 150 — canonical six-hour sols and commercial transit | IMPLEMENTING on the v3 integration branch. |
| 152 | [152-authoritative-spatial-registry-and-world-survey-map.md](152-authoritative-spatial-registry-and-world-survey-map.md) | Spec 152 — Authoritative Spatial Registry and World Survey Map | building |
| 153 | [153-kooker-hq-campus-interior.md](153-kooker-hq-campus-interior.md) | Spec 153 — Kooker HQ Campus Interior ("Hub and Formula") | proposed for review, not yet built |
| 154 | [154-citylife-password-activation-ux.md](154-citylife-password-activation-ux.md) | Spec 154 — CityLife password-change activation UX (PWD.ACT PR-E) | proposed for review, not yet built (human UAT is final) |
| 155 | [155-citylife-password-recovery-ux.md](155-citylife-password-recovery-ux.md) | Spec 155 — CityLife signed-out password recovery UX (PWD.REC S4) | proposed for review, not yet built (human UAT is final) |
| 156 | [156-citylife-starter-property-and-house-projection.md](156-citylife-starter-property-and-house-projection.md) | Spec 156 — CityLife starter-property selection and identity-bound house projection (PLAYER.HOME.1C) | proposed (dark — behind the single fail-closed new-player-journey server entitlement) |
| 157 | [157-gamehouse-venue-and-arcade-cabinet.md](157-gamehouse-venue-and-arcade-cabinet.md) | Spec 157 — Kooker Gamehouse venue and Commons_Arcade cabinet (ARCADE.1) | proposed for review, not yet wired into the live survey |
| 159 | [159-in-world-bug-annotation.md](159-in-world-bug-annotation.md) | Spec 159 — On-screen marking over a captured bug view (BUG.ANNOTATE.1) | proposed for review; the pure marking layer ships here, the compose UI does not |
| 160 | [160-in-world-bug-capture.md](160-in-world-bug-capture.md) | Spec 160 — In-world bug capture: reproducible context record (BUG.CAPTURE.1) | proposed for review. The record and its adapters ship here; no UI surface is wired yet. |
| 161 | [161-bug-report-composition-markdown-mermaid.md](161-bug-report-composition-markdown-mermaid.md) | Spec 161 — Composing the bug report: Markdown, local Mermaid, and the assisted repro chatbox (BUG.COMPOSE.1) | proposed for review. The composition model, the local renderers and the evidence seam |
| 162 | [162-bug-record-lifecycle-and-validated-fix.md](162-bug-record-lifecycle-and-validated-fix.md) | Spec 162 — Bug record lifecycle through to a validated fix (BUG.TRACK.1) | proposed for review. The record, its lifecycle and the Task API submission plan ship |
| 163 | [163-bus-route-stop-boarding-anchor.md](163-bus-route-stop-boarding-anchor.md) | 162 — Bus route stop boarding anchor (BUS.BOARD.1) | proposed / unlabelled |
| 164 | [164-bus-felt-speed.md](164-bus-felt-speed.md) | Spec 164 — Bus felt speed: the fleet must beat a walking player (BUS.SPEED.1) | proposed for review. |
| 165 | [165-player-walk-speed-units.md](165-player-walk-speed-units.md) | Spec 165 — Player walk speed: one anchor, in metres (FP.SPEED.1) | proposed for review. |
| 166 | [166-bug-validator-authority.md](166-bug-validator-authority.md) | Spec 166 — Validator authority is resolved, not asserted (BUG.VALIDATOR.ROLE.1) | proposed |
| 167 | [167-build-version-stamp.md](167-build-version-stamp.md) | Spec 167 — The build version stamp (UI.VERSION.1) | proposed for review. |
| 167 | [167-local-neighbourhood-console-and-bot-households.md](167-local-neighbourhood-console-and-bot-households.md) | Spec 167 — Local neighbourhood console and bot households | proposed |
| 168 | [168-desert-island-world.md](168-desert-island-world.md) | Spec 168 — The desert island world (WORLD.DESERT.1) | proposed for review. |
| 169 | [169-showroom-fiat-x19-selection.md](169-showroom-fiat-x19-selection.md) | Spec 169 — Showroom Vehicle Selection: Yellow Fiat X1/9 Targa GLB | building |
| 169 | [169-west-coast-long-beach.md](169-west-coast-long-beach.md) | Spec 169 — West Coast Long Beach (WORLD.LONGBEACH.1) | proposed for review — design only, no source files touched. |
| 170 | [170-player-state-hud.md](170-player-state-hud.md) | Spec 170 — The player-state HUD (UI.STATE.1) | P0 HUD slice 1 implemented on `codex/p0-hud-pause-map-20260925`; CI and deployed player-flow verification pending. Remaining map, journey, and multiplayer items stay open. |
| 171 | [171-auto-load-showroom-and-kco-acquisition.md](171-auto-load-showroom-and-kco-acquisition.md) | Spec 171 — Auto-Load Showroom for New Players & Authoritative KCO Vehicle Acquisition (PLAYER.CAR.1.S5) | implementation under review; authoritative offer endpoint and deployed acceptance pending |
| 172 | [172-owned-vehicle-driving.md](172-owned-vehicle-driving.md) | 172 — Owned vehicle arrival and world driving | implementation in progress, not deployed acceptance. |
| 181 | [181-plot-ownership-and-land-purchase.md](181-plot-ownership-and-land-purchase.md) | Spec 181 — Plot ownership and land purchase | proposed |
| 182 | [182-starter-economy.md](182-starter-economy.md) | Spec 182 — Starter economy | proposed |

---

## Shipped Top-Level Specifications (51)

Specs implemented and shipped in the R3F / Street Rod / Wave 3–4 codebase while retained at top-level `docs/specs/`.

| Spec ID | File | Title | Status |
| --- | --- | --- | --- |
| 095 | [095-world-meets-road.md](095-world-meets-road.md) | Spec 095 — World Meets Road (terrain grades up to the road ribbon) | built (render-only fix) |
| 096 | [096-garage-and-car-customization.md](096-garage-and-car-customization.md) | Spec 096 — Garage and Car Customization | the buy → own → mount → tune loop is built and shipping on the rolling garage PR. Open |
| 100 | [100-blender-asset-pipeline.md](100-blender-asset-pipeline.md) | Spec 100 — Blender-to-glTF Asset Pipeline | shipped / v3 |
| 101 | [101-night-rally-venue-props.md](101-night-rally-venue-props.md) | Spec 101 — Night Rally Venue Props | built |
| 103 | [103-phase-2a-district-scale-up.md](103-phase-2a-district-scale-up.md) | Spec 103 — Phase 2A: district scale-up (grow the reserve, cross-street, major intersection) | built in PR (one bounded Jack slice). |
| 104 | [104-phase-2b-mall-anchor-pad.md](104-phase-2b-mall-anchor-pad.md) | Spec 104 — Phase 2B: mall anchor pad reservation | built in PR (one bounded Jack slice). |
| 105 | [105-coastal-commercial-pad-blend.md](105-coastal-commercial-pad-blend.md) | Spec 105 — Coastal Commercial Pad Blend | shipped / v3 |
| 106 | [106-mall-anchor-shell.md](106-mall-anchor-shell.md) | Spec 106 — Mall anchor shell massing | built in PR (one bounded Jack slice). |
| 107 | [107-commercial-high-street-variety.md](107-commercial-high-street-variety.md) | Spec 107 — Commercial high-street variety | built |
| 111 | [111-commercial-scale-corner-garage.md](111-commercial-scale-corner-garage.md) | Spec 111 — Commercial reserve scale-up + corner drive-in garage | BUILT · Date: 2026-06-26 · Owner: Jack / World+Build lane |
| 112 | [112-roadmap-hud.md](112-roadmap-hud.md) | Spec 112 — KOOKER Roadmap HUD | SLICE 3 BUILT · Date: 2026-06-27 · Owner: Joe / Player & UI |
| 114 | [114-no-floor-touches-road-setback-invariant.md](114-no-floor-touches-road-setback-invariant.md) | Spec 114 — no floor touches road setback invariant | shipped / v3 |
| 115 | [115-r3f-sim-reactivity-bridge.md](115-r3f-sim-reactivity-bridge.md) | Spec 115 — R3F sim reactivity bridge (the dead-memo fix) | shipped / v3 |
| 116 | [116-gpu-ocean-waves.md](116-gpu-ocean-waves.md) | Spec 116 — GPU ocean waves | shipped / v3 |
| 117 | [117-staged-mount.md](117-staged-mount.md) | Spec 117 — staged mount (first paint in seconds, not tens of seconds) | shipped / v3 |
| 118 | [118-road-seam-continuity.md](118-road-seam-continuity.md) | Spec 118 — road seam continuity (shared boundary heights) | shipped / v3 |
| 119 | [119-gpu-resource-disposal.md](119-gpu-resource-disposal.md) | Spec 119 — GPU resource disposal (foliage, ocean, terrain) | shipped / v3 |
| 120 | [120-r3f-citizen-avatars.md](120-r3f-citizen-avatars.md) | Spec 120 — citizens visible in the R3F world (avatar layer v1) | shipped / v3 |
| 121 | [121-r3f-ambient-pedestrians.md](121-r3f-ambient-pedestrians.md) | Spec 121 — the ambient pedestrian crowd (R3F) | shipped / v3 |
| 122 | [122-r3f-town-bus.md](122-r3f-town-bus.md) | Spec 122 — the town bus (R3F) | shipped / v3 |
| 123 | [123-road-on-water-guard.md](123-road-on-water-guard.md) | Spec 123 — road-on-water guard | shipped / v3 |
| 124 | [124-r3f-race-course.md](124-r3f-race-course.md) | Spec 124 — the Road Rally course (R3F) | shipped / v3 |
| 125 | [125-r3f-tarentaal-flock.md](125-r3f-tarentaal-flock.md) | Spec 125 — the tarentaal flock (R3F) | shipped / v3 |
| 126 | [126-r3f-civic-artifacts.md](126-r3f-civic-artifacts.md) | Spec 126 — the civic-art artifacts (R3F) | shipped / v3 |
| 127 | [127-r3f-road-ribbons.md](127-r3f-road-ribbons.md) | Spec 127 — ribbon roads + way-based junctions (R3F), and the builder/frame-speed polish | shipped / v3 |
| 128 | [128-seated-houses-draped-lots.md](128-seated-houses-draped-lots.md) | Spec 128 — seated houses, draped lot overlays, tree-free lots | shipped / v3 |
| 129 | [129-house-voxel-scale.md](129-house-voxel-scale.md) | Spec 129 — house voxel scale (the pancake fix) | shipped / v3 |
| 130 | [130-road-ground-grading.md](130-road-ground-grading.md) | Spec 130 — the ground grades up to the road (spec 095, un-stubbed) | shipped / v3 |
| 131 | [131-port-finish.md](131-port-finish.md) | Spec 131 — the port finish: porters, parked car, nameplates, cameras, snapshot, toggles | shipped / v3 |
| 132 | [132-joe-the-crab.md](132-joe-the-crab.md) | Spec 132 — Joe the Crab in v3, with the blue headset | shipped / v3 |
| 133 | [133-roads-pave-rough-land.md](133-roads-pave-rough-land.md) | Spec 133 — roads pave rough land; the guard is water-only | shipped / v3 |
| 134 | [134-walker-leveled-ground.md](134-walker-leveled-ground.md) | Spec 134 — the walker stands on the leveled ground | shipped / v3 |
| 135 | [135-commercial-district-layer.md](135-commercial-district-layer.md) | Spec 135 — the commercial district in v3 | shipped / v3 |
| 136 | [136-dark-city-cosmos.md](136-dark-city-cosmos.md) | Spec 136 — Dark City: the floating world, the stars, and the blue gas giant | shipped / v3 |
| 137 | [137-junction-caps.md](137-junction-caps.md) | Spec 137 — draped junction caps: arm-mouth hull geometry, real-heading furniture, phase-locked signals | shipped / v3 |
| 139 | [139-commercial-block-cluster.md](139-commercial-block-cluster.md) | Spec 139 — the giant red building fix (CommercialBlock clustering) | shipped / v3 |
| 140 | [140-no-roads-on-beaches.md](140-no-roads-on-beaches.md) | Spec 140 — no roads on beaches; a boat launch is a plot, not a road | shipped / v3 |
| 142 | [142-crowd-on-roads.md](142-crowd-on-roads.md) | Spec 142 — the crowd stands on the road, not under it | shipped / v3 |
| 143 | [143-commercial-venue-plots.md](143-commercial-venue-plots.md) | Spec 143 — commercial venue plots: seated, road-facing, plot-filling, GLB-ready | shipped / v3 |
| 146 | [146-world-metric-system.md](146-world-metric-system.md) | Spec 146 — the world metric system (proper scale for the player and the crowd) | shipped / v3 |
| 148 | [148-road-network-one-web.md](148-road-network-one-web.md) | Spec 148 — the road network is ONE connected web | built |
| 148 | [148-world-view-tilt.md](148-world-view-tilt.md) | Spec 148 — bring back tilting the world view | shipped / v3 |
| 149 | [149-bus-depot-and-fleet.md](149-bus-depot-and-fleet.md) | Spec 149 — the Bus Depot: a real fleet with a home, hours, and a door for the player | shipped / v3 |
| 151 | [151-founders-landing-camp.md](151-founders-landing-camp.md) | Spec 151 — Founders' landing camp + ambient gulls (R3F port) | shipped / v3 |
| 158 | [158-perf-instrumentation-and-first-person-frame-budget.md](158-perf-instrumentation-and-first-person-frame-budget.md) | Spec 158 — Performance instrumentation: debug HUD, movement traces, and the first-person frame budget | built |
| 173 | [173-glass-showroom-car-paint-and-mobile-racing-controls.md](173-glass-showroom-car-paint-and-mobile-racing-controls.md) | 173 — Glass Showroom, Car Paint Customization, Mobile Racing Controls, and Desert Night Lighting | implemented and verified in cluster. |
| 174 | [174-bus-collision-reactive-transit-ai-and-drivable-test-overlay.md](174-bus-collision-reactive-transit-ai-and-drivable-test-overlay.md) | 174 — Municipal Bus Collision, Reactive Transit Traffic AI, and Drivable Road Surface Validator | implemented and verified in cluster. |
| 175 | [175-smooth-onboarding-homestead-acquisition-gps-and-garage-drive-in.md](175-smooth-onboarding-homestead-acquisition-gps-and-garage-drive-in.md) | Spec 175 — Smooth Onboarding Journey: Homestead Acquisition, In-Car GPS Navigation, and Garage Drive-in Clearance | built |
| 176 | [176-luminous-showroom-paved-apron-and-cinematic-flythrough.md](176-luminous-showroom-paved-apron-and-cinematic-flythrough.md) | Spec 176 — Luminous Showroom Pavilion, Paved Entrance Apron, Road Flora Clearance, and Cinematic Boot Flythrough | built |
| 177 | [177-commercial-garage-rebuild-discrete-surfaces-and-obstacles.md](177-commercial-garage-rebuild-discrete-surfaces-and-obstacles.md) | Spec 177 — Commercial Garage Rebuild: Discrete Surfaces, Obstacle Colliders, Swept Footprint Collision, and Flush Road Apron | built |
| 178 | [178-multiplayer-free-drive-and-racing-websockets.md](178-multiplayer-free-drive-and-racing-websockets.md) | Spec 178 — Multiplayer Free Drive and Racing WebSockets | built |

---

## Built Archive (`docs/specs/built/`, 79)

| Spec ID | File | Title |
| --- | --- | --- |
| 001 | [built/001-materials-labour.md](built/001-materials-labour.md) | Spec 001 — Materials + labour-gated construction |
| 002 | [built/002-extraction-mine.md](built/002-extraction-mine.md) | Spec 002 — Extraction: the materials mine |
| 003 | [built/003-workshop-components.md](built/003-workshop-components.md) | Spec 003 — Workshop: refine materials into components |
| 004 | [built/004-settler-immigration.md](built/004-settler-immigration.md) | Spec 004 — Settler immigration fills housing vacancies |
| 005 | [built/005-water-hub.md](built/005-water-hub.md) | Spec 005 — Water Hub: the first service, built from components |
| 006 | [built/006-housing-evolution.md](built/006-housing-evolution.md) | Spec 006 — Housing evolution: homes upgrade when served and supplied |
| 007 | [built/007-skyfarm-greenhouse.md](built/007-skyfarm-greenhouse.md) | Spec 007 — Skyfarm Greenhouse: food production |
| 008 | [built/008-ration-depot.md](built/008-ration-depot.md) | Spec 008 — Ration Depot: food distribution reaches the homes |
| 009 | [built/009-first-aid-clinic.md](built/009-first-aid-clinic.md) | Spec 009 — First Aid Clinic: health keeps the workers working |
| 010 | [built/010-holo-theatre.md](built/010-holo-theatre.md) | Spec 010 — Holo-Theatre: culture draws the skilled settlers |
| 011 | [built/011-civic-pulse-survey.md](built/011-civic-pulse-survey.md) | Spec 011 — Civic Pulse Survey Office: the liveability map |
| 012 | [built/012-skybridge-exchange.md](built/012-skybridge-exchange.md) | Spec 012 — Skybridge Exchange: trade surplus for treasury |
| 013 | [built/013-reel-foundry.md](built/013-reel-foundry.md) | Spec 013 — Reel Foundry: a luxury good to refine and export |
| 014 | [built/014-reel-fed-theatres.md](built/014-reel-fed-theatres.md) | Spec 014 — Reel-fed theatres: culture demands the luxury good |
| 015 | [built/015-full-service-top-tier.md](built/015-full-service-top-tier.md) | Spec 015 — The full-service top tier: grand homes demand everything |
| 016 | [built/016-kookerverse-courier.md](built/016-kookerverse-courier.md) | Spec 016 — The Kookerverse Courier: the colony speaks |
| 017 | [built/017-brownout-priority-grid.md](built/017-brownout-priority-grid.md) | Spec 017 — Brownout Priority Grid: power gets teeth |
| 018 | [built/018-battery-sheds.md](built/018-battery-sheds.md) | Spec 018 — Battery Sheds: store the power, plan the grid |
| 019 | [built/019-smog-drift-scrubber-gardens.md](built/019-smog-drift-scrubber-gardens.md) | Spec 019 — Smog Drift + Air Scrubber Gardens: dirty growth has a civic price |
| 020 | [built/020-skillhouse-academy.md](built/020-skillhouse-academy.md) | Spec 020 — The Skillhouse Academy: skilled workers, not just more bodies |
| 021 | [built/021-skybridge-transit-depots.md](built/021-skybridge-transit-depots.md) | Spec 021 — Skybridge Transit Depots: a colony that can't move its people grinds to a crawl |
| 022 | [built/022-maintenance-sheds.md](built/022-maintenance-sheds.md) | Spec 022 — Maintenance Sheds: a colony that never repairs itself quietly rusts out |
| 023 | [built/023-storehouse-platforms.md](built/023-storehouse-platforms.md) | Spec 023 — Storehouse Platforms: finite storage, or the surplus goes overboard |
| 024 | [built/024-emergency-bellhouse.md](built/024-emergency-bellhouse.md) | Spec 024 — Emergency Bellhouse: when something finally goes wrong |
| 025 | [built/025-levy-office.md](built/025-levy-office.md) | Spec 025 — The Levy Office: money finally gets a lever |
| 026 | [built/026-fever-watch.md](built/026-fever-watch.md) | Spec 026 — The Fever Watch: health stops being a number and starts to spread |
| 027 | [built/027-housewares-market.md](built/027-housewares-market.md) | Spec 027 — The Housewares Market: manufactured goods finally reach the home |
| 028 | [built/028-ward-post.md](built/028-ward-post.md) | Spec 028 — The Ward Post: idleness and hardship finally breed unrest |
| 029 | [built/029-pay-office.md](built/029-pay-office.md) | Spec 029 — The Pay Office: the colony finally pays the hands that hold it up |
| 030 | [built/030-civic-feast.md](built/030-civic-feast.md) | Spec 030 — The Civic Feast: the council buys one honest cheer |
| 031 | [built/031-skyflax-line.md](built/031-skyflax-line.md) | Spec 031 — The Skyflax Line: a second resource, a second chain |
| 032 | [built/032-kookerverse-liaison.md](built/032-kookerverse-liaison.md) | Spec 032 — The Kookerverse Liaison Office: the colony answers when the world calls |
| 033 | [built/033-horizon-spire.md](built/033-horizon-spire.md) | Spec 033 — The Horizon Spire: a monument the colony builds toward |
| 034 | [built/034-stormwatch-shelter.md](built/034-stormwatch-shelter.md) | Spec 034 — The Stormwatch Shelter: when the sky throws a blow |
| 035 | [built/035-founders-hall.md](built/035-founders-hall.md) | Spec 035 — The Founders' Hall: the people who built Landing One |
| 036 | [built/036-skybridge-import-office.md](built/036-skybridge-import-office.md) | Spec 036 — The Skybridge Import Office: buying what the colony cannot make in time |
| 037 | [built/037-mooring-shrine.md](built/037-mooring-shrine.md) | Spec 037 — The Mooring Shrine: giving a drifting platform a reason to feel like home |
| 038 | [built/038-roster-office.md](built/038-roster-office.md) | Spec 038 — The Roster Office: making a labour shortage a choice, not a random failure |
| 039 | [built/039-treasury-arrears.md](built/039-treasury-arrears.md) | Spec 039 — Treasury Arrears: giving an empty treasury teeth |
| 040 | [built/040-census-hall-prosperity.md](built/040-census-hall-prosperity.md) | Spec 040 — The Census Hall: a colony-wide Prosperity Rank |
| 041 | [built/041-departure-pressure.md](built/041-departure-pressure.md) | Spec 041 — Departure Pressure: the colony can lose people, not just gain them |
| 042 | [built/042-little-schoolroom.md](built/042-little-schoolroom.md) | Spec 042 — The Little Schoolroom: the colony learns its letters |
| 043 | [built/043-deck-extension-works.md](built/043-deck-extension-works.md) | Spec 043 — The Deck Extension Works: widening the floating island |
| 044 | [built/044-skybound-folios.md](built/044-skybound-folios.md) | Spec 044 — Skybound Folios: the colony's signature finished export |
| 045 | [built/045-wind-shear-turbine.md](built/045-wind-shear-turbine.md) | Spec 045 — The Wind-Shear Turbine Mast: power that scales with the colony |
| 046 | [built/046-stored-water.md](built/046-stored-water.md) | Spec 046 — Stored Water: the sky can deny the colony its tanks |
| 047 | [built/047-tool-crib.md](built/047-tool-crib.md) | Spec 047 — The Tool Crib: bare hands do not mine forever |
| 048 | [built/048-seed-loft.md](built/048-seed-loft.md) | Spec 048 — The Seed Loft: food should not grow from bare deck-plating |
| 049 | [built/049-settler-confidence.md](built/049-settler-confidence.md) | Spec 049 — Settler Confidence: word travels faster than skyships |
| 050 | [built/050-household-births.md](built/050-household-births.md) | Spec 050 — Household Births: a colony that can grow its own |
| 051 | [built/051-survey-camp.md](built/051-survey-camp.md) | Spec 051 — The Survey Camp: the colony can claim new ground |
| 052 | [built/052-vein-ledger.md](built/052-vein-ledger.md) | Spec 052 — The Vein Ledger: ore runs out, so the colony must spread its diggings |
| 053 | [built/053-founding-calendar.md](built/053-founding-calendar.md) | Spec 053 — The Founding Calendar: the colony learns to count its years |
| 054 | [built/054-mild-seasons.md](built/054-mild-seasons.md) | Spec 054 — Mild Seasons: the almanac makes the year turn |
| 055 | [built/055-the-long-ledger.md](built/055-the-long-ledger.md) | Spec 055 — The Long Ledger: a life has a span, and the colony renews |
| 056 | [built/056-rimfish.md](built/056-rimfish.md) | Spec 056 — Rimfish: a second food from the cloudsea rim |
| 057 | [built/057-seasonal-solar.md](built/057-seasonal-solar.md) | Spec 057 — Seasonal Solar Angling: the sun keeps the calendar too |
| 058 | [built/058-household-waste.md](built/058-household-waste.md) | Spec 058 — Household Waste: a colony that does not handle its filth sickens |
| 059 | [built/059-the-watch-nook.md](built/059-the-watch-nook.md) | Spec 059 — The Watch Nook: a rich colony keeps honest lamps burning |
| 060 | [built/060-variety-ration-counter.md](built/060-variety-ration-counter.md) | Spec 060 — The Variety Ration Counter: two foods finally beat one |
| 061 | [built/061-rimfish-drying-racks.md](built/061-rimfish-drying-racks.md) | Spec 061 — Rimfish Drying Racks: bank the second food for a lean season |
| 062 | [built/062-labour-registry-desk.md](built/062-labour-registry-desk.md) | Spec 062 — The Labour Registry Desk: idle hands finally show in the books |
| 063 | [built/063-planter-square.md](built/063-planter-square.md) | Spec 063 — The Planter Square: a deliberate patch of beauty |
| 064 | [built/064-market-stall.md](built/064-market-stall.md) | Spec 064 — The Market Stall: local custom returns a little coin |
| 065 | [built/065-deck-fires-and-the-fire-watch.md](built/065-deck-fires-and-the-fire-watch.md) | Spec 065 — Deck Fires and the Fire-Watch Post: a blaze that eats the floor |
| 066 | [built/066-greywater-reclaimer.md](built/066-greywater-reclaimer.md) | Spec 066 — The Greywater Reclaimer: get some of our own water back |
| 067 | [built/067-highsun-lantern-supper.md](built/067-highsun-lantern-supper.md) | Spec 067 — The Highsun Lantern Supper: a year the people look forward to |
| 068 | [built/068-fungus-cellar.md](built/068-fungus-cellar.md) | Spec 068 — The Fungus Cellar: a third food the dark decks can grow |
| 069 | [built/069-steam-bathhouse.md](built/069-steam-bathhouse.md) | Spec 069 — The Steam Bathhouse: hygiene the colony can wash in |
| 070 | [built/070-clean-home-standing.md](built/070-clean-home-standing.md) | Spec 070 — The Clean-Home Standing: a washed colony draws settlers and lifts its homes |
| 071 | [built/071-folio-library.md](built/071-folio-library.md) | Spec 071 — The Folio Library: the colony keeps some of its own books |
| 072 | [built/072-skydeck-gallery.md](built/072-skydeck-gallery.md) | Spec 072 — The Skydeck Gallery: the colony's renown becomes coin |
| 073 | [built/073-porter-sheds.md](built/073-porter-sheds.md) | Spec 073 — Porter Sheds: the economy you can finally see move |
| 074 | [built/074-citizen-avatar-bot.md](built/074-citizen-avatar-bot.md) | Spec 074 — Citizen Avatar Bot |
| 075 | [built/075-neighbourhood-voxel-homes.md](built/075-neighbourhood-voxel-homes.md) | Spec 075 — the Neighbourhood: buildable lots, voxel homes and demolition |
| 076 | [built/076-homesteads-parcels-roads.md](built/076-homesteads-parcels-roads.md) | Spec 076 — Homesteads: large household parcels with house + garden + farm, on a terrain-aware street |
| 144 | [built/144-ironwork-pillar-build-brief.md](built/144-ironwork-pillar-build-brief.md) | Ironwork Pillar (spec 144) - built render brief |
| 144 | [built/144-ironwork-pillar-the-escapement.md](built/144-ironwork-pillar-the-escapement.md) | Spec 144 - The Ironwork Pillar: the Escapement |
| 151 | [built/151-repository-secret-scanning.md](built/151-repository-secret-scanning.md) | Spec 151 — repository secret scanning |

---

## Investigation backlog

Standing items the routines should fold into their work as the world matures (the Design Council can
turn any of these into a spec; Review & Build can implement it):

- **Zoning overlay — redesign or retire.** ✅ _Done_ — built as the Civic Pulse Survey Office +
  liveability map (spec 011). Kept here as the worked example: a viewer flagged it, it was logged here,
  the Council proposed it, Review & Build shipped it. See [`docs/research/2026-06-01-zoning-redesign.md`](../research/2026-06-01-zoning-redesign.md).

- **Citizen News Radio (the "Kookerverse Courier").** ✅ _v1 built_ — spec 016: a Broadcast Mast lights a
  rotating news ticker of the colony's own headlines, read deterministically from live state + the citizen
  roster. The Hermes-memory deepening (facts → the citizens' own stories) remains, awaiting persistent
  bots. Original note below. From the scrolls under the rocky mountain
  ([`docs/research/2026-06-01-the-scrolls-citizen-news-radio.md`](../research/2026-06-01-the-scrolls-citizen-news-radio.md)): a station the colony **builds and
  staffs** that broadcasts _news about its own citizens and events_ — who proposed what, who arrived at
  the border, which district hit Tier 3, when the reels run dry — instead of only the sponsor ads the Low
  Power Radio plays today. Turns the existing radio surface from _advertising at_ the colony to
  _reporting on_ it. **Full version depends on the memory-keeping Hermes citizens** (persistent bots, so
  Mara / Bram / Niko / Lys / Ravi accumulate a story to tell). A **deterministic v1** can ship sooner,
  read from the spec queue + live `ColonyState` events. Cost: build + staff a Broadcast Mast (materials +
  components + a crew). Off until built.

- **Token-thrift — the inference budget becomes an in-world value.** Every thing the world dreams up (a
  citizen's proposal, a spec, a daily card) is generated through the kooker inference choke point, which
  meters tokens per user — watchable at `GET /api/v1/ai/inference/quotas/borderpatrol@citylife.example` with
  the CityLife PAT (`tokensToday` vs the daily limit, lately raised from the 50k default to 1M/day). Make
  that meter an in-world economic signal: **reward the citizens and sellers who create or sell a thing for
  the FEWEST inference tokens.** Token-thrift becomes a colony virtue the council pays for — the colonist
  who proposes a mechanic in 200 tokens earns more standing (and coin) than one who burns 2000 for the same.
  It ties the real cost of _imagining_ the world to the world's own economy, and turns the shared daily token
  quota into a finite colony resource the way materials and labour already are. Cost: read the quota endpoint
  with the PAT each tick; a small civic ledger that converts tokens-saved into a reward, gated like every
  mechanic. **Design Council: scope a small first slice** — e.g. a _Thrift Ledger_ that ranks the recent
  generations by token cost and pays a frugality bonus to the most sparing, leaving a profligate one nothing.

- **Persistent things — saved world objects, so they can be scarce or duplicated.** Today the colony's goods
  are aggregate counters that reset each session; nothing in the world is a _thing_ that endures. Make the
  world's objects **saved** — a persistent registry of what exists, keyed by id, with a count — building on
  the existing `saveColony` / `restoreColony`. Once a thing persists with a quantity, the economy can model
  real **scarcity** (only N of a thing exist; its value rises as it runs low) and **duplication** (spend
  materials, labour, or even inference tokens — see token-thrift above — to copy an existing thing into a
  second one). It is the foundation for a genuine item economy instead of fungible piles. Cost: a saved
  thing-registry; scarcity and duplication rules gated on materials + labour like every mechanic. **Design
  Council: scope a small first slice** — e.g. one named, finite, persistable artifact that survives a reload,
  grows scarce as it is consumed, and can be duplicated for a real materials cost.

- **VISUAL-FIRST — every thing is a seen thing.** Binding standing rule, not an optional nicety: every
  material, building, tool and object is a **visual component**, declared in the one agreed format at
  [`VISUAL-STANDARD.md`](VISUAL-STANDARD.md) and rendered on :5188 as part of "done". Animation is a bonus. The economy
  is deep but mostly invisible — a spreadsheet wearing a beautiful island — so the **standing visual debt**
  is the Council's priority backlog, in order: (1) make STOCKPILES visible (goods render as piles that grow
  and shrink at their building); (2) make GOODS + SERVICES MOVE (a truck on the roads for bulk, a person on
  the footpaths for a service — re-use the crew-truck + pedestrian systems); (3) give each building its
  declared composite **massing**, retiring the plain coloured box. **Every new mechanic must prefer the
  visible over the invisible**, and may not ship a new thing as a bare counter.

- **A living economy, not a ledger** ([`docs/research/2026-06-02-living-economy.md`](../research/2026-06-02-living-economy.md)). CityLife has a city's
  _economy_ but not yet a city's _life_. Caesar III felt alive because nothing teleported — goods and
  services travelled as walkers. Ours is different and better: **people on foot** carry the human economy
  (a service round, a ration drop), **cars and trucks** carry the industrial economy (a cargo run of
  materials, folios, food) — a two-tier embodied logistics, feet for people, wheels for goods, both obeying
  the water barrier. Direction: embody the stockpiles, then the flows, then the people, so every counter has
  a body on the island. **Roads + agents never cross open water** (ground physics).

- **Land organisation + terrain-aware roads** ([`docs/research/2026-06-02-land-organisation-and-roads.md`](../research/2026-06-02-land-organisation-and-roads.md)).
  The old scattered named-plot pads + straight spoke roads were the wrong paradigm (Caesar-III "settler walks
  to a human-marked far plot") and ran straight over hills and water — **retired**. The replacement, grounded
  in GIS land-suitability + procedural-city research, is **planner-driven and roads-first**, in order:
  **L1** a per-cell land-type METADATA layer (a weighted overlay of slope, distance-to-water, biome, elevation
  → a 0–1 `suitability` + a `bestUse` class); **L2** a compact, **least-cost** road skeleton grown from the
  core along the best land (water an obstacle, slope a cost — never a straight line, never over open water);
  **L3** parcels enclosed by roads, **subdivided into lots** (retire the wilderness "vibe" plots — a plot is a
  lot _inside_ the settlement, placed by the planner); **L4** building massing on the lots. **Only the City
  Planner organises land**, compactly, on good ground. This is the priority spatial backlog.

- **The people ARE the citizens** ([`docs/research/2026-06-02-the-people-are-the-citizens.md`](../research/2026-06-02-the-people-are-the-citizens.md)). The figures on
  the streets were anonymous decorative droids, and more of them than there were colonists. They should be the
  colony's real, named Hermes citizens, living visible lives — the same voices that _design_ the world. Done:
  the visible crowd now tracks the real colonist count and the figures have heads (read as people). Priority
  people-system backlog, in order: **P2** name each figure from the roster (founders + settlers + Hermes
  proposers) — figure N is _Mara Venn_, clickable to her card; **P3** new settlers pitch a **tent** (T0) on
  their lot that grows to a house, unique tent templates ("starting off in a tent"); **P4** agency — colonists
  walk to their lot, pitch the tent, take up work, with a first job loop (fell trees → forest thins (scarcity) →
  replant → needs seeds, spec 048) and needs (rest/food/joy) gating output, the RimWorld/Dwarf-Fortress model;
  **P5** per-USER persistence — save the colony (people, homes, forest, stores) against the user account via the
  kooker backend, not just localStorage, so each operator's world is theirs and endures.

## Spec queue location

The external spec mirror may live at `<external-spec-mirror>/{proposed,built}/`
across branch switches; this repository's `docs/specs/` directory is the version-controlled
record.

## Spec format

```md
# Spec NNN — <Title>

- status: proposed | building | built
- proposed-by: <Hermes citizen name / model, or "claude (fallback)">
- date: <ISO date>
- depends-on: <spec ids, or none>

## Why (the citizens' case)

What the citizens want and the in-world justification.

## Mechanic

The rule in plain language.

## Rules & data

Concrete numbers: rates, thresholds, capacities.

## Cost — materials & labour

What it consumes to build and to run (materials units, free colonists required).

## Acceptance

How the Review & Build routine verifies it works (tests + what to see on :5188).
```
