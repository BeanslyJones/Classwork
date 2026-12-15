> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# R15 interface map

Latest owner rulings and proposed architecture are in Master-interview.md, indexed to answers 1–72. The real game is one continuous shared planet with live drop-in battles. Circular Drop is a team-configurable, closed-lobby vertical slice. The standalone carrier test cannot export assets. In the real game, successful extraction across the upper atmosphere transfers ships and materials to orbit. Opening orbital menus and settling extracted cargo are distinct events.

## November 25 owner rulings from the seven-question review

1. After dropship departure the player may abandon remaining ships and return to orbit. Another player can pick them up before abandonment. Choosing abandonment self-destructs the remaining ships and ends pickup eligibility. The player may self-destruct their ships at any time. Once the player leaves the surface, they cannot return to that sortie. Market access still opens at dropship departure.
2. An unpowered surface ship crashes into the planet and crystallizes. This is an energy-depletion outcome, distinct from an unattended powered ship drifting.
3. Initial mining yields minerals. The weapon-style mining cone drains crystal health most strongly at its center. Wrecks crystallize on impact. A depleted crystal despawns. The original component-per-threshold proposal is superseded for the initial mode. Mineral quantities, recovery percentage by beam type and simultaneous-miner accounting remain tuning questions. Preserve the earlier 50% wreck-material rule pending a decision on how beam-specific percentages interact with it.
4. The earlier universal salvage rule is superseded. The owner intends Circular Drop to feature Rooks, either every ship or at least every other ship. Exact roster and other salvage-capable classes remain open. Wreck eligibility is immediate and independent of faction for capable ships, including under fire.
5. Radiant Warfront is understood as an earlier name for Amann Assault. Directional Front is a separate game; the historical handoff describes a land RTS. The specific territory-game comparison is a recollection. Current Amann Assault control is one ship at a time. Retain multi-ship selection as an option for later server-side enablement. Requiring a command module is a proposal.
6. Ships and parts vary in size. Larger ships support larger parts. Each hull has its own outline and ships must physically fit their hangars. Candidate nesting: small craft in small hangars installed in larger hulls, medium craft in medium bays installed in large hulls. Specific part tiers, multi-launch behavior and the interpretation of the historical 10×7 cavity are unconfirmed.
7. On disconnect the ship flies to the edge of its sphere and turns around. AI takeover, a circling module and a possible one-per-fleet AI limit are proposals. Any AI assistance runs server-side. Autonomous shooting is parked.

On-planet fleet-building mode (owner decision, November 25): Each player starts with one miner, mines minerals on the surface and spends them there to build additional ships during the same match. The entire mode takes place on the planet and includes a shipbuilding carrier. The owner identified the carrier when asked what builds the second ship. DECISIONS.md section 17 also records that the carrier manufactures ships. The miner must physically dock inside the carrier to unload its mineral cargo. Only delivered minerals are available to the carrier for ship construction. Each player has their own carrier, including in team play. Destroying the enemy carrier wins a one-on-one match immediately, even if enemy ships survive. In a 2v2 match, both enemy carriers must be destroyed. After the first carrier loss, its owner can keep piloting their surviving ships while their teammate's carrier is active. Destruction of the second enemy carrier wins immediately, even if other enemy ships survive. The exact launch position remains open. Build costs and construction times remain open. Circular Drop has its own orbital trading, building and synchronized redeployment rules.

Circular Drop owner decision, November 25: After a player's dropship leaves, that player can buy, sell and build in orbit while others continue playing on the surface. The next Circular Drop launches all participating players together only when everyone is ready. Departure alone does not establish readiness. Proposed acceptance test: let one player extract and build while another keeps mining. Verify that the first player cannot drop early and that the next simultaneous insertion can proceed once everyone is ready.

Proposed mining configuration: set recovery efficiency per beam type on the server and tune it separately from the rate of crystal-health drain across the cone. No numerical values approved.

Fleet-builder evidence: DECISIONS.md §23 and historical prototypes/02-combat/sim.js:327 describe a budgeted roster of whole ships. The standalone Amann_Assault_Offline_Phone_Preview.html instead defines 20 named reusable block types with compatible sockets and supported mass, including a four-craft hangar. REVIEW_FLAGS.md CON-19 calls a separate build an 18-block builder and describes a 10×7 multi-cell bay. These descriptions do not establish an 18-ship cap, a universal grid, or simultaneous launch.


### Verified historical command trace

At Git commit 074449a the gateway publishes a flying command to `cmd.<seat>` (server.js:333). The simulation subscribes to `cmd.*`, derives the team and controller from the subject, and passes the command to `sim.command` (106–116). The tick calls `sim.step()` (180), publishes team-filtered snapshots or a full snapshot (202–208), and gateway subscriptions consume those views (277–290). The in-process bus invokes matching handlers synchronously and implements request/reply with a private inbox and timeout (bus.js:32–52). That behavior gives no crash-durability or cross-worker timing guarantee. These exact files were opened from the historical repository. The R15 transport and worker barrier still need tracing in the release itself. [Historical server](https://github.com/BeanslyJones/Classwork/blob/074449a/prototypes/02-combat/server.js#L106) · [Historical bus](https://github.com/BeanslyJones/Classwork/blob/074449a/prototypes/shared/bus.js#L32)

Use this map to find the original owner of a behavior before extending Circular Drop. Paths below are relative to Classwork/. Entry-point names come from readable launchers and package.json. Descriptions of the backing code come from the named release or historical handoff. Full R15 source members, export signatures, SQL table layouts and current wire payloads were unavailable for inspection. Confirm them against the release selected for integration.

## Normal entry points and handoffs

| Interface or locator | Producer → consumer | Data, ownership and verification |
|---|---|---|
| prototypes/02-combat/server.js | LAN browser → combined server | Historical gateway, simulation and weather can share an in-process bus. npm start names this path directly. Existing combat controls are the starting point for player intent. [P, H §§2–4] |
| prototypes/shared/bus.js and bus-nats.js | Services → transport adapter | Historical publish/subscribe/request API supports local and real NATS transports. Historical logical subjects below require wire verification on the two-worker release. [H §§3–4] |
| prototypes/02-combat/gateway.js | Clients ↔ shared match | Network gateway accepts input and distributes simulation state. Distinguish seat/controller authorization from rendering. Public identity/ACLs remain an architecture target. [P, L, A §3] |
| prototypes/02-combat/sim-worker.js and play-shard-conductor.js | Distributed launcher → authoritative worker(s) | The distributed launcher selects sim-worker. The experimental launcher selects play-shards with two workers, one gateway, external weather and existing NATS. Inspect worker initialization, owner map, barrier and consumers in the actual archive. [P, L] |
| prototypes/02-combat/sim.js | Owner-validated commands → state/checkpoint | Historical deterministic battle core. R15 reports embedding it into each local mission with compressed deterministic restore. Route Circular Drop commands through the live owner and carry accepted outcomes into persistence. [H §§3–4, R] |
| ship-gpu.js, projectile-gpu.js, world-gpu.js under prototypes/02-combat/ | Snapshot/interpolation → rendered frame | Architecture handoff identifies GPU adapters. R10 records a separate batched overlay pass with Canvas fallback. Verify which passes are active for each camera, including Bubble/Fleet, on original hardware. [A §2, C R10] |
| prototypes/02-combat/persistent-server.js and persistent-ui.js | Local browser ↔ R15 sortie adapter | R15 launcher selects the server, loopback 8094 and its dedicated SQLite DB. Architecture handoff names UI adapter. Station loadout, drop target and owner commands are inputs. Authoritative mission state and receipts are outputs. [L, R, A §8] |
| prototypes/shared/map-drop.test.js, prototypes/06-descent/ | Selected target → descent state/visuals | R14 release names atomic /api/start-drop and map.drop for existing missions. R15 reports reusing the R14 map and original descent with 100x to 1x camera. Confirm R15 request/response shapes and operation handling in HTTP tests. [P, R14, R] |
| prototypes/shared/wx/geo/ and prototypes/02-combat/geographic-weather-service.js | Geographic model/service → consumer | R15 samples weather deterministically at target. The live service and its tests are separate package scripts. Shared field tile subscription and physical damage belong to different owners. [P, R, A §3] |
| prototypes/05-extraction/ and prototypes/shared/integration/ | Moving cutter/drone → mission recovery | R15 reports gating harvest on recovered material, energy and capacity. Wreck proximity uses angular separation at the drop location. These affordances need adaptation to live component positions, identities and contention. [H §3, R] |
| prototypes/shared/inventory/ and prototypes/02-combat/inventory-service.js | Authorized outcome → inventory transaction | npm declares the inventory service and tests. R15 reports cargo reservations, atomic item/credit settlement and audit. Inspect the exact writer, operation scope, unique constraints and revision checks before connecting any match. [P, R, D] |
| prototypes/shared/integration/modules.js and ops/server.js | Operator → registry or supervisor | R15 records eight feature switches. The architecture handoff names registry extraction. Ops manages processes independently. An operator pause must retain an admitted mission and settled rights. [A §§4,8, R, P] |
| domain/contracts.test.js, services/identity.test.js and task-001-restart.test.js | Later package scripts → compatibility checks | Task 001/S04 records and test names indicate follow-on changes. Establish package provenance before assigning their contracts or bearer/sequence behavior to the original R15 ZIP. [P, C, D] |

## Historical bus vocabulary

| Logical subject(s) | Owner / consumer | Meaning in the November 22 code map |
|---|---|---|
| cmd.<seat>, seat.<seat>, ctl | Gateway → sim | Player intent, join/leave, operator or match controls. Verify authorized callers separately for each mutation. |
| state.full, state.player.<side> | Sim → gateway | Full/dead-reckoned feed or interest-limited team snapshot. The historical radius switch changes delivery behavior. |
| sim.settings, sim.restarted, sim.perf, sim.keyframe | Sim ↔ gateway | Settings, reset notification, telemetry and keyframe coordination. |
| wx.ctl, wx.clock, wx.hello, wx.stats | Simulation ↔ weather | Reset/clock coordination, restart registration and service health. |
| wx.global.kf, wx.kf.get | Weather → observers / requesters | Keyframe distribution and gap recovery. Verify synchronization after a worker or observer restarts. |

Source H §4.2. Launchers set NATS_PREFIX=amann.assault. Record the actual qualified subject, publisher, subscriber, schema, frequency and stale-message behavior in a matched release trace. None of these historic subject names assigns a new Circular Drop writer.

## R15 operator controls

| Switch | Runtime consequence | State retained or protected |
|---|---|---|
| combat | Pause ticks and owner commands | Battle checkpoint, mission admission |
| salvage | Pause cutter/drone advance | Actual recovered amount |
| weather | Suspend environmental penalties and combat modifiers | Mission target and deterministic resampling inputs |
| rescue | Block alert drafting | Local mission and owner |
| wreckRecovery | Reject additional wreck claims | Already owned inventory |
| market | Reject station test-credit sales | Existing items and wallet |
| mapVisuals | Hide procedural terrain | Simulation state |
| combatVisuals | Hide battlefield overlay | Authoritative battle |

R15_README_FIRST.md documents admission at launch, immediate pause for admitted modules, resume where admitted and a restart-required AMANN_DISABLE_MODULES boot deny list. A later enable affects future sorties when a capability was excluded at launch. Core session binding, ownership, idempotency, reservation, audit and settlement stay active. Later Task 001 decisions describe separate pause/drain/recovery, transaction rollback and shutdown admission checks. Verify the exact revision before relying on those behaviors. [R, D, C]

## Save boundaries and integration checks

| Launch context | Port / persistence | Inspection or test |
|---|---|---|
| R12 local persistent preview | 8092. R12 notes document SQLite schema v4 and wallets. | Preserve complete stopped data directory and matching binary. Confirm actual DB path in the selected installation. [R12] |
| R13 preview | 8092, data/r13-preview.sqlite | Distinct save, but R12/R13 default ports collide if run together. [L] |
| R14 map drop | 8093, data/r14-map-drop-preview.sqlite | Check atomic launch, persisted target, energy deduction and reservation. [L, R14] |
| R15 standalone | 8094, data/r15-integrated-preview.sqlite | Check deterministic restore, failed transaction rollback, retries and exactly one receipt. [L, R, D] |
| R15 under ops | 8095, separate DB per README | Verify exact path and process identity before inspecting or comparing inventory. [R] |

For an illustrative retry, suppose the worker accepts extraction for one player and the client disconnects before receiving a reply. The proposed bridge freezes that player’s authoritative manifest at a tick and passes its stable operation identity to settlement. The transaction either commits the entire transfer and receipt or leaves the previous ownership intact. A retry reads committed disposition under the same identity. Other players continue. Test the crash before commit, after commit but before reply, and during replay, including an old worker presenting a stale epoch. Local preview tests for duplicate settlement give a reference outcome. A two-process failure trace is still required.

For physical unloading, capture one common insertion tick, the active rule, queue position, carrier identity and passenger identity. Record immediate first release and subsequent physical exits for each rule. In timed mode check the second and third eligibility points against simulation time, including a pause/restart. Correlate each release with one authoritative touchdown and immediate damage eligibility. Confirm the new mode can be disabled without changing existing launchers or creating a second combat publisher. [O, proposed acceptance]

## Evidence key

- **P, L** — package.json and the named Windows launchers. Directly read configuration. RUN_R15_TESTS.bat delegates to tools/run-r15-tests.js.
- **R, R14, R12** — R15_README_FIRST.md, Amann_Assault_R14_Release_Notes_2026-11-24.md and Amann_Assault_R12_Release_Notes.md. Release-reported behaviors. R15’s historical 12/12 Linux suite result is recorded in CODEX_START_HERE.md. No suite was rerun here.
- **A** — Amann_Assault_AI_Architecture_Handoff_2026-11-24.md. Baseline locators and proposed shared-world contracts.
- **H** — BeanslyJones/Classwork, 074449a, docs/HANDOFF.md. Historical source map.
- **C, D** — CHANGELOG.md and DECISIONS.md, dated local records. Match each entry to a source hash before implementation.
- **O** — November 25 owner handoff. Current gameplay requirements. Suggested interface fields and acceptance scenarios above are design proposals.
