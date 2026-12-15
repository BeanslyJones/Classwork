> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Code reuse review, part M: value, persistence and gameplay logic

Reviewer pass 2026-12-11. Read-only. Game root: `mini_mmo/Amann_Mini_MMO_V1/prototypes` (paths below are relative to it).
Checked against: `CORE_RULES.md`, `WORKER_OFFLOAD_PLAN_2026-12-10.md`, `MASSDRIFT_SERVICE_MAP_2026-12-10.md` (incl. hot-log proposal), `WORK_ORDER_TARGET_ARCHITECTURE.md` sections 1-8, 13d-13j, and the sortie, contracts, mining, cargo and economy parts of `GAME_DESIGN_RUNDOWN.md`.

Scope note: `circular/*.test.js`, `shared/inventory/*.test.js`, `shared/integration/r15-integration.test.js` and `02-combat/modules/*.test.js` were not reviewed line by line (about 545 lines). They only tell us what the old design promised. Many source files are written in very long lines (200 to 1000+ characters), so physical line counts understate the amount of code.

## 0. The five findings that matter most

1. **Contracts do not exist.** `circular/contracts.js` (13 lines) is a custody grant validator (`default-extractor-v1`), not a contract system. No post, accept, escrow, refund or payout exists anywhere in this scope. Section 4 lists the few reusable patterns.
2. **The whole value path is conductor-driven and SQLite-based.** `journal.js` + `cargo-store.js` run a two-phase commit (prepare, decide, ack) per tick, with one global `economicSeq` that must be gapless (`SEQ_GAP`, `SEQ_REUSE`). That is a single serial stream: it cannot be split by account, and it ties value to the tick and the conductor. It breaks core rules 4, 8, 12, 13 and 15 and the hot-log design. It is a REWRITE of the shell; its effect rules are worth lifting.
3. **Mining, crew XP, deployment/docking and garage service still run inside the workers** (`worker-runtime.js` lines 57-58, 127-129, 147 call `deployment`, `sortie`, `mining`). All of this is exactly the list in the offload plan, so it is MOVE work, not new design.
4. **The conductor derives value effects from worker frames** (`mining.effects()`, `mining.js:108-160`, called by the coordinator). Value should be written by value services reading slices or events, never assembled by the conductor. That function is a REWRITE.
5. **Several "built" claims are only half true** (section 5): encase chance is 100% not a setting, the window is one global clock not per area, there is no inbound/air-combat stage, no 1-second hold, no wallet escrow.

## 1. Unit table by file

Verdicts: KEEP (use as is, small edits), MOVE (logic is right, wrong place: name the target service), REWRITE (breaks a named core rule). Effort: adapt S/M/L (work to adapt existing code) vs fresh S/M/L (work to write it new). "CR" = CORE_RULES.md rule number.

### 1.1 `02-combat/circular/` value and persistence

| Unit | What it does | Verdict | Target | Effort | Note |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **journal.js** (121) `openJournal` | SQLite (WAL, synchronous=FULL) "coordinator journal": tables for commands, allocations, ticks, outbox; JSON record per tick; 8 json_extract indexes | REWRITE | Value services + JetStream hot log | adapt L / fresh L | Breaks CR 15 and the hot-log design: value is a per-tick transaction owned by the conductor; one DB file, one writer. Idea to keep: fingerprint check, `ID_REUSE`, idempotent replay. |
| journal.js `acceptIntent` / `getResult` (l.61-71) | Gateway intent path: validates mine/extract/unload intents, dedupe by (actor, request) | MOVE | Cargo service / validators | adapt M / fresh M | Nothing calls it yet (journal-service.js l.11 says so). Right idea (request id dedupe), wrong store. |
| journal.js `allocateAttempt` / `prepareTick` / `attachOutcome` / `decideTick` / `ackDelivery` / `acknowledgeWorkers` | Per-tick two-phase commit: allocate attempt and economic seq, freeze inputs, attach worker effects, COMMIT or ABORT, ack | REWRITE | Replaced by publish-with-unique-id to the hot log | fresh L | Conductor does 6 jobs per value tick (CR 1). Gapless `economicSeq` = single serial bottleneck (CR 12). `workersAck` ties value to worker rollback. |
| journal.js `recover` / `latestCommitted` | Crash recovery of unsettled ticks | REWRITE | Value services read the hot log after a crash (target section 5) | fresh M | Same idea, different mechanism. |
| **journal-service.js** (57) `createEpochFence`, `attachJournal`, `createJournalClient` | Serves journal methods on the bus, conductor-only role, epoch fence kept in a file, async client | KEEP (pattern) | Any value service | adapt S | Epoch fence, `P.serve`, request client and `onCall` timing are reusable skeletons. Method list is journal-specific (REWRITE). Subject id `journal-1` hard-coded. |
| **journal-worker.js** (30) | Process host: loads trust file, opens SQLite, serves, heartbeat 1 s, SIGTERM stop | KEEP (pattern) | Value service host | adapt S | Good service-host shape (reports load via `startHeartbeat`). Requires `CIRCULAR_DURABLE`/`CIRCULAR_DROP` env flags; started by the conductor via runtime-host (CR 2: coordinator should start it). |
| **journal-config.js** (15) | `AMANN_JOURNAL=process|inline` switch | REWRITE | n/a | fresh S | Inline fallback goes away with the journal. Env-with-default style is right (CR 14). |
| **cargo-store.js** (164) `openCargoStore` shell | SQLite ledger on `InventoryStore`: assets (hold, station, wallet, crystal), lots, grants, transactions, reservations, events, consumer cursors; prepare/decide with sequence checks | REWRITE | Cargo, Money, Mining services on the hot log | adapt L / fresh L | Same conductor-owned 2PC as the journal. One partition `cargo-1`, `circular-test-v1` hard-coded, one global seq. No JetStream. |
| cargo-store.js `staged()` effect rules (l.93-136): `deploy`, `redeploy`, `dock`, `mine`, `extract`, `loss`, `unload`, `sell`, `service`, `serviceAck` | The actual game rules for holds, crystals, wreck conversion, station storage, sale, garage pay-and-mark | MOVE | `deploy/redeploy/dock/extract`: Hangar + Cargo; `mine`: Mining; `loss`: Cargo/Salvage; `unload/sell`: Cargo + Money/Market; `service`: Money + Garage | adapt M / fresh L | Best reusable logic in the folder: pure functions on (assets, lots, effect) with revision checks. The `service` effect (pay and mark owed in one step, never applies twice, never fails the tx) is the model for escrow-style pay. |
| cargo-store.js `provenance` (l.27-34), `cd_component_history` | Part history by serial: every move recorded with sequence, time, tick | MOVE | Cargo service item history (archiver reads it) | adapt S | Confirms "item history tracking exists". Capped `LIMIT 100`. |
| cargo-store.js `bootstrap`, `validateFixture`, `catalogueRoll` | Seeds assets, grants, crystals from a fixture; rolls part loot from catalogue | REWRITE | Admission/hangar + Cargo (real accounts) | fresh M | Fixture-driven, whole-world seeding; `itemType==='mineral'` hard-coded (l.78). |
| cargo-store.js `eventsAfter` / `ackEvents` / `cursor` (l.157-160) | Consumer cursor over `cd_events` (paged, acked) | MOVE | Archiver / anti-cheat as JetStream consumers | adapt S | JetStream durable consumers do this natively. Keep the semantics, drop the code. |
| cargo-store.js `snapshot` / `read` / `resolveDefaultGrant` | Reads for conductor and gateway | MOVE | Cargo service read subjects | adapt S | |
| **cargo-service.js** (66) | Older harness: one JSON blob "world" row, accounts with `credits` and `rooks`, market ops, begin/commit | REWRITE (delete) | n/a | n/a | No importers found (only its own file and README). Hard-coded prices and caps (section 2). |
| **cargo-worker.js** (23) | Process host for the cargo store | KEEP (pattern) | Cargo service host | adapt S | Same shape as journal-worker. Depends on `harness-service`. |
| **components.js** (85) `parts`, `move`, `physical`, `trade` | Part state machine: crystal, miner, aboard dropship, orbit, market, storage, installed; list/buy/install/place; wallet debit and credit on buy | MOVE | Market service (list/buy), Cargo (state), Garage (install) | adapt M / fresh M | Buy moves credits buyer to seller inside the same tx: good atomic pattern, but no hot log id, `PRICE = 1` fallback. `physical` on loss moves every part (even installed) into the wreck crystal: 100% encase. |
| **contracts.js** (13) `validateGrant` | Validates a "grant" (which holds may be extracted by a default extractor); `TEST_PRICES_V1` | REWRITE | Contracts service (new) | fresh L | Misnamed. Custody grant only. See section 4. |
| **fixtures.js** (17) | Test fixture and txn builders | KEEP | tests | adapt S | Test-only. Hard-coded ids and quantities are fine in tests. |
| **recorder.js** (157) `checkSlice`, `tryPoint` | Verifies a restore point: slice hash, cursor, roster, deployment, projectile ownership | MOVE | Verifier service (target section 3) | adapt S | Logic matches "Verifier checks saved slices away from the tick". |
| recorder.js store: `openRecorder`, `acceptTick`, `acceptSlice`, `flush`, `prune`, `readRestorePoint` | SQLite store of tick records and restore points; epoch truncation; keeps newest 5 points | REWRITE | JetStream recovery stream (last 8 slices per worker) | fresh M | Service map: "replace with the stream (8 per worker)". Uses `WORKER_COUNT`/`SHARDS` fixed arrays (CR 14). |
| **recorder-worker.js** (31) | Process host: receives conductor tick records and worker slices, flush timer, stats | REWRITE | Goes with recorder | fresh S | Slices arrive on an unauthenticated subject (trusted only by hash). Conductor still sends a per-tick record (CR 1). |
| **recorder-config.js** (23) | Env settings for mode, restore-point interval, keep, flush; `isPoint` | KEEP (pattern) | Recovery stream / verifier settings | adapt S | `envInt(name, default, min, max)` is a good settings idiom; `off/shadow/r2/on` mode ladder is obsolete. |
| **checkpoint.js** (107) `saveCheckpoint` / `restoreCheckpoint` | Packs sim state (v8 serialise + gzip, untouched projectile slots dropped), hash, restore | KEEP | Worker slice codec for the recovery stream | adapt S | Worker's own job (CR 3). Edits: `count === 2` (l.101) must be a setting; BUILD hash reads mining/deployment files, couples checkpoint to features that must leave the worker. |
| **settle-config.js** (24) | `AMANN_SETTLE point|tick`, value queue max 600, abandon 3000 ms | REWRITE | n/a | fresh S | A conductor-side value queue disappears when value services own the log. |

### 1.2 `02-combat/circular/` gameplay logic

| Unit | What it does | Verdict | Target | Effort | Note |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **mining.js** (171) `step`, `command`, `view`, `sites`, `initialize`, `accept` | Per-tick beam geometry on the worker: nearest live crystal in cone, strength falloff, fractional remainder, emits `contacts` | MOVE | Mining service reads slices (beam on, aim) | adapt M / fresh M | Offload plan row 1. Worker should only carry beam state. Geometry and rate math are reusable as is. Reads the whole cargo snapshot from the conductor every tick. |
| mining.js `applyServices` (l.83-103) | Applies a paid garage recharge/repair to ships on the worker | MOVE | Garage service (before battle; parts frozen) | adapt M / fresh M | Idempotent design (progress lives in the ship) is good. |
| mining.js `effects` (l.108-160), `committed`, `presentation` | Conductor-side translation of worker frames into ordered value effects (redeploy, loss, dock, deploy, extract, market, garage, serviceAck, mine) with a priority sort and effect ids | REWRITE | Each value service creates its own events | fresh L | Breaks CR 1/4/15. A catch-all "mining" file that also owns market, garage, deploy. Priority table `{redeploy:-1,...,service:9}` is a hidden business rule. |
| mining.js `fixture`, `layout`, `holdId`, `crystalId` | Test layout: 3 crystals per pilot, hold ids, station and wallet assets | REWRITE | Admission + world-crystal service | fresh M | Hard-coded counts, geometry, capacities (section 2). Crystals placed per pilot seat, not per world. |
| **deployment.js** (116) `beforeStep` / `afterStep` / `losePassengers` / `command` (dropDestruct) / `view` | Releases Rooks from a dropship one at a time, carries docked ships, self-destruct, passenger loss | MOVE | Hangar / admission service (launch, dock); worker adds/removes ship on input | adapt M / fresh L | Offload plan row 3. Release spacing, clear radius and hangar rate scaling are reusable. |
| deployment.js `manifest`, `ownerFor`, `config`, `initialize`, `validate` | Fixed roster: ships numbered by pilot, `worker = pilot % WORKER_COUNT`, `rooksPerPilot` 1-8, roster validated against checkpoint | REWRITE | Admission service + coordinator shard placement | fresh L | "Ships fixed per round by pilot number" is the gap named in the service map. Breaks CR 5/14 and open roster (13g/13i). |
| **sortie.js** (445) stages: `windowOpen`, `command` (ascend, abortAscent, redeploy, launch, dockOwn, bayOpen/Close), `afterStep`, `beforeStep`, `shipView`, `validate` | Carrier phase machine `surface, ascending, arriving, orbit, lost`; global window clock; extraction by manifest | MOVE | Hangar / orbital-window service | adapt M / fresh L | Logic is clear and matches the rundown's window rules. Runs on the worker today. |
| sortie.js crew: `crewTake/Free/Drop/Grant/Recheck/Step`, skills, `XP_EVERY` | Station claims, access policy (grant/team/invite), skill XP | MOVE | Crew service | adapt M / fresh M | **Contradicts the owner rule** (memory note, 2026-12-07; offload plan row 2): XP must come from accepted commands, not a 16-tick timer. `crewStep` is the timer. Access-policy code is reusable. |
| sortie.js garage and fit: `capabilities`, `baseLayoutFor`, `layoutFor`, `refreshFit`, `garageNeed`, `service` | Ship layout from components, charge and repair rates, price = base / efficiency, fit multipliers, docked-ship energy transfer | MOVE | Garage service (builds before battle) | adapt M / fresh L | Offload plan row 5. `refreshFit` spreads work over ticks (`FIT_SPREAD 16`, `OPS_BUDGET 4`): a symptom of running this on the worker. |
| **round.js** (95) | First "Circular Drop" harness: own rules, crystals, windows, effects | REWRITE (delete) | n/a | n/a | No importers found. Superseded by deployment, sortie, mining. |

### 1.3 `shared/inventory/`

| Unit | What it does | Verdict | Target | Effort | Note |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **store.js** (163) `InventoryStore.operation` | Idempotent operation log: id + request fingerprint, duplicate returns old result, reuse with different request rejected | MOVE | Cargo / Money service (dedupe by unique event id on JetStream) | adapt S | Same "unique id, duplicates rejected" rule as CR 15, but SQLite. Concept is right. |
| store.js containers, items, transfer, grant, provision, `mass`, capacity checks | Players, containers (station, hold, equipment), items with revision and condition, ownership transfer | MOVE | Cargo service | adapt M / fresh M | Includes `reserved_items` (no ship deployed twice) and wreck item locking: both match design. |
| store.js `wallet`, `sell`, `PREVIEW_PRICES` | `test_credits` wallet; sells crystal at 24, salvage at 32 with fixed prices | REWRITE | Money + Market services (Amann) | fresh M | Fixed price table in code. Wallet is a mutable column, not events with unique ids. |
| **service.js** (31) | Bus service, shared-secret token, maps actions to store/missions | KEEP (pattern) | Service skeleton | adapt S | Shared secret instead of role/epoch trust; superseded by `P.serve` in circular. |
| **mission.js** (188) `PersistentMissions` | Older orbital-prototype mission (descent, hold, wreck claim, settle) in one SQLite transaction per command; wrecks, loot, items | REWRITE | Hangar, Cargo, Salvage services | fresh L | Legacy path: in-process 1/30 s tick (`advance`), mission state as one JSON blob, no MassDrift layout. Contains useful rules (wreck claim, "whole hold must be in the manifest", station capacity check). |
| **weather-preview.js** (32) | Radiation zone table (4 types A-D with hazard/harvest numbers), drain formula | REWRITE | Weather service (Band Lab, 13f radiation wheel) | fresh M | Wrong model (4 lettered zones, own numbers); owner superseded with the radiation wheel. Numbers are code constants. |

### 1.4 `shared/integration/`

| Unit | What it does | Verdict | Target | Effort | Note |
| :--- | :--- | :--- | :--- | :--- | :--- |
| battle-weather.js (17) | Applies weather multipliers to every unit in the sim | REWRITE | Weather/radiation services (change input) | fresh S | Per-tick weather on units is the opposite of "only on change". |
| combat-checkpoint.js (49) | JSON checkpoint of a single-process sim; `start` makes a fixed fighters-vs-bombers skirmish | REWRITE | n/a (superseded by circular/checkpoint.js) | fresh S | Single process, "not the distributed protocol" (its own header). |
| combat-service.js (85) | One combat sim per mission inside the inventory process; hull loss 12 per ship, threat 0.2 per kill | REWRITE | n/a | fresh L | Combat and value in the same process (CR 3/4/8); legacy preview. |
| modules.js (31) `ModuleRegistry` | Feature flags (combat, salvage, weather, market...) stored in SQLite, boot-disable env | KEEP | Settings service | adapt S | Matches rundown section 14 (optional modules can be switched off). Flag list is code. |
| salvage-bridge.js (16) | Persists `SalvageRun` state inside a mission | REWRITE | Salvage service | fresh M | Glue to legacy mission. |
| wreck-locations.js (24) | Wreck lat/lon table, pickup radius | MOVE | Cargo/Salvage service (world persistence) | adapt S | Seed for "returning to a place restores what was left". `PICKUP_RADIANS` hard-coded. |

### 1.5 `02-combat/modules/`

| Unit | What it does | Verdict | Target | Effort | Note |
| :--- | :--- | :--- | :--- | :--- | :--- |
| fleet-blocks.js (58) | Ship parts as data plus bounded ship graph validation (sockets, mass, depth) | MOVE | Garage service + ship library (data as JSON) | adapt S (lift table) | Part table is literal in code; design says all content comes from data libraries (13 section 11). Validation logic is good. Max 4 craft per dropship. |
| fleet-equipment.js (68) | Scanners, cutters, weapons, engines as tables; `scan`, `cutting`, `weaponImpact` pure functions | MOVE | Scanner service, Mining service, data library | adapt M | Pure functions reusable. Zone affinity model (A-D) does not match the radiation wheel (own 100 / neighbour 33 / opposite 66). |
| fleet-salvage.js (69) `SalvageRun` | Local cutter / hauler / drone salvage model: flying passes, energy, cargo cap, extract | MOVE | Mining/Salvage service | adapt M / fresh L | Mode set (cutter, hauler, drone) matches rundown section 11. Phase machine includes its own `crystallized` and `extracted`. Single-craft local state. |
| fleet-vector.js (33) | Canvas renderer for ship graphs | KEEP | Client | adapt none | Client only. Out of server scope. |

## 2. Hard-coded numbers

"Setting" = proposed setting name. Items already read from an env variable are marked (env) with the default location; they still need to move into the settings service and lose their hidden clamp.

### 2.1 Value, persistence, queues

| File:line | Value | Proposed setting |
| :--- | :--- | :--- |
| settle-config.js:17 | value queue max 600 (clamp 8..100000) (env) | `value.queue.max` |
| settle-config.js:18 | abandon wait 3000 ms (env) | `value.recovery.abandon_ms` |
| recorder-config.js:15-18 | tick 75 ms; restore every 1 s of ticks; keep 5; flush 500 ms (env) | `tick.ms`, `recovery.every_ticks`, `recovery.keep_slices` (design says 8), `recovery.flush_ms` |
| recorder.js:29 | keep 5; slice wait 5000 ms | `recovery.keep_slices`, `recovery.slice_wait_ms` |
| recorder.js (WORKER_COUNT, SHARDS) | fixed worker and shard arrays from `scale.js` | `workers.count`, `shards.per_worker` |
| checkpoint.js:101 | `shardConfig.count === 2` | `workers.count` |
| checkpoint.js:43 | max raw slice 64 MiB | `recovery.slice.max_bytes` |
| checkpoint.js:73 | gzip level 1 | `recovery.slice.gzip_level` |
| journal.js:11, 9 | economy `circular-test-v1`, planet `planet-1`, partition `cargo-1` | `economy.id`, `planet.id`, `value.partition` |
| journal.js:66 | extract manifest 1-16 holds | `cargo.extract.max_holds` |
| journal.js:72, 88, 113 | 128 commands / effects per tick | `value.batch.max_effects` |
| journal-service.js:10, journal-worker.js:25 | id `journal-1`; heartbeat 1000 ms (journal-worker.js:26) | `service.instance_id`, `service.heartbeat_ms` |
| cargo-worker.js:18-19 | `cargo-1`; heartbeat 1000 ms | same |
| cargo-store.js:11 | economy id fixed | `economy.id` |
| cargo-store.js:32 | provenance page limit 100 | `cargo.history.page_size` |
| cargo-store.js:68 | fixture lists max 128 | test only |
| cargo-store.js:71 | asset metadata max 4096 bytes; kinds `hold, station, wallet, crystal`; statuses fixed | `cargo.asset.max_metadata_bytes` |
| cargo-store.js:78 | item type `mineral` only | `items.types` (data library) |
| cargo-store.js:106 | arithmetic cap 1e9 | `value.max_amount` |
| cargo-store.js:154-155 | read up to 128 assets; resolve up to 16 holds | `cargo.read.max_assets`, `cargo.grant.max_holds` |
| cargo-store.js:158 | event page 1-256 | `cargo.events.page_max` |
| contracts.js:7 | grant 1-16 holds | `cargo.grant.max_holds` |
| contracts.js:13 | `TEST_PRICES_V1 = {mineral: 1}` | market price data |
| components.js:4 | `PRICE = 1` fallback for listed parts | `market.default_price` |
| store.js:8 | crystal 24, salvage 32 | market price data |
| store.js:17, :22 | busy timeout 5000 ms; schema versions | storage settings |
| store.js:9, :81-82, :100 | id up to 128 chars; name up to 80; capacity default 100000, max 1e9; quantity and unit mass up to 1e6 | `cargo.limits.*` |
| service.js:10 | token at least 32 chars | `auth.min_token_length` |

### 2.2 Cargo harness (dead code, listed for completeness)

| File:line | Value | Proposed setting |
| :--- | :--- | :--- |
| cargo-service.js:11 | start account: 3 rooks, capacity 1000 | `account.start.*` |
| cargo-service.js:19 | sell at most 100 per sale at 1 credit each | `market.*` |
| cargo-service.js:20 | build cost 40, max 6 bays | `hangar.build_cost`, `hangar.max_bays` |
| cargo-service.js:21 | buy cost 10 for 10 units | `market.*` |
| cargo-service.js:22 | storage upgrade 50 for +500 | `orbit.storage.upgrade_*` |
| cargo-service.js:28-29 | hold capacity 240 dropship / 60 rook | `ship.hold_capacity` (data) |
| cargo-service.js:47 | wreck pool 50% | `salvage.material_pool_fraction` |
| cargo-service.js:64 | bus request timeout 2000 ms | `bus.request_timeout_ms` |

### 2.3 Mining, wrecks

| File:line | Value | Proposed setting |
| :--- | :--- | :--- |
| mining.js:6 | beam range 220, half angle 0.65 rad, rate 16 per s, hold capacity 60, crystal stock 100 | `mining.beam.range`, `.half_angle`, `.rate`, `ship.hold_capacity`, `world.crystal.stock` |
| mining.js:14 | 3 crystals per pilot; spread 0.2 rad; distance 120 + 60 per crystal | `world.crystal.per_seat`, `.spread`, `.distance` (world service) |
| mining.js:26 | station capacity 1000; wallet capacity 1e9 | `orbit.storage.capacity`, `money.max_balance` |
| mining.js:27 | dropship hold capacity 240 | `ship.hold_capacity` (ship data) |
| mining.js:72 | edge-of-cone strength falloff 0.75 | `mining.beam.edge_falloff` |
| mining.js:115 | wreck material value: rook 100, dropship 400 (per ship, not per part) | per-part `material_value` in parts library |
| mining.js:29 | crystal capacity 1e9 | `world.crystal.max` |
| round.js:5 | unload 60 s, exit 2 s, ascent 12 s, window 1200 s, dock 110, mine range 220, half angle pi/4, rate 16, drain 0.5 | dead file; same settings as sortie/mining |
| round.js:22, :85 | 5 crystals per player, stock 100, distance 130 + 38 per crystal, wreck 400/100 | dead file |

### 2.4 Sortie, window, garage, crew

| File:line | Value | Proposed setting |
| :--- | :--- | :--- |
| sortie.js:6 | ascent 12 s; window open 1200 s; closed 1200 s; dock radius 85 | `window.open_s`, `window.closed_s`, `ascent.seconds`, `dock.radius` (rundown: 20 min each, "settings") |
| sortie.js:8 | garage price recharge 5, repair 5; repair time 12 s | `garage.price.recharge`, `.repair`, `garage.repair_seconds` |
| sortie.js:12 | docked-ship recharge: surface rate 12 eff 0.85; orbit rate 36 eff 1 | `garage.charge.surface_rate/_efficiency`, `.orbit_*` |
| sortie.js:15 | default 2 charge slots, rate factor 1 | `garage.charge.default_slots/_rate` |
| sortie.js:227 | price = max(1, round(base / efficiency)) | `garage.price.min` |
| sortie.js:259 | `FIT_SPREAD` 16, `OPS_BUDGET` 4 | `fit.spread_ticks`, `fit.ops_budget` (should disappear when moved off the worker) |
| sortie.js:264 | size tiers fallback 0.5 and 1.4 | `ship.tier.medium_size`, `.large_size` (data) |
| sortie.js:265 | 4 damage levels | `fit.damage_levels` |
| sortie.js:308 | `XP_EVERY` 16 ticks | delete (XP from commands) |
| sortie.js:309 | skill xp thresholds `[0,600,1800,4200,9000]`, quality `[0,.7,.8,.9,.95,1]`, start level 1 (fallbacks) | `crew.skill.xp_thresholds`, `.quality`, `.start_level` |
| sortie.js:315 | default station hp 10 | `ship.station.default_hp` |
| sortie.js:386-388 | bay geometry 2.2, 1.8 unit radii | `hangar.bay.*` (ship data) |
| deployment.js:11 | rooks per pilot 1-8 | `hangar.max_ships_per_carrier` |
| deployment.js:91 | exit offset 0.65 | ship data |
| deployment.js:95 | timed release gap 60 s; hangar factor floor 0.25 | `hangar.release_gap_s`, `.min_rate` |

### 2.5 Shared legacy and modules

| File:line | Value | Proposed setting |
| :--- | :--- | :--- |
| mission.js:39 | mission id 1-96 chars | storage limits |
| mission.js:40 | 1-50 placements | `hangar.max_manifest` |
| mission.js:47 | hold max mass 72 | ship data |
| mission.js:110, :117 | 1-300 ticks per batch; dt 1/30 s | `tick.ms` |
| weather-preview.js:6-12, :27-29 | grid 1024; 48x24 tiles; zone hazard/harvest table; drain 0.028 + 0.065 x pressure; support x0.55, equipment x0.8, min 3 | weather service data (Band Lab) |
| battle-weather.js:11-12 | clamps and slopes 0.02, 0.05, 0.025 per pressure | weather service data |
| combat-checkpoint.js:30, 35, 37-40 | 1-12 fighters; every 3rd hostile a bomber; start positions 110, 9, 34 | test scenario data |
| combat-service.js:38, :49, :66-69 | unit up to 10000; 1-300 steps; hull loss 12 per ship; threat 0.2 per kill; log keeps 12 | test only |
| wreck-locations.js:11 | pickup radius 0.045 rad | `salvage.pickup_radius` |
| fleet-blocks.js:7 | stack levels 3, attachment depth 2, 4 craft per dropship; whole BLOCKS and PRESETS tables | ship/parts library (data) |
| fleet-equipment.js:7-26, :31, :53, :63 | scanner/cutter/weapon/engine tables; efficiency clamp 0.25-1.8; path max 32; multiplier clamp 0.45-2.1 | equipment library; `equipment.*` |
| fleet-salvage.js:8-12, :15 | per-mode mass/energy/interval/cargo/speed/radius; start energy 100, crystals 72 | `salvage.mode.*` (data) |
| fleet-salvage.js:40, :48, :53, :56 | drone costs 8 energy; still-time limit 1.4 s; evac 4 s; drone return 4.5 s | `salvage.*` |

Pattern: everything in the circular files that is clamped in `envInt()` (settle-config, recorder-config) already follows "env with default", which is close to CR 14. Everything else is a literal in code.

## 3. What each target service would take from this code

| Target service | Reusable from here | Not reusable |
| :--- | :--- | :--- |
| Value hot log + archiver | Nothing directly. Concepts: tx id as hash of (economy, planet, round, tick, attempt, seq); fingerprint check; consumer cursor | journal.js, cargo-store.js shells; SQLite WAL writers |
| Cargo service | `cargo-store.staged()` effect rules; `components.js`; `InventoryStore.operation`; reservation and wreck locking; item history | 2PC, global seq, fixtures |
| Money service | `service` and `sell` effect rules; wallet debit/credit pair from `buyPart` | `test_credits` wallets, fixed prices |
| Mining service | `mining.step` geometry and rate math; `fleet-equipment.cutting` | Conductor-derived `effects()`; per-pilot fixture |
| Hangar / admission | `deployment.beforeStep`, sortie carrier phase machine, window logic | Fixed roster by pilot number |
| Crew service | Claim and access-policy code in `sortie.js` | Timer XP |
| Garage service | `capabilities`, `layoutFor`, `garageNeed`, `applyServices`, `fleet-blocks` validation | Fit work spread over worker ticks |
| Verifier / recovery stream | `checkSlice`, `tryPoint`, `checkpoint.js` | Recorder SQLite store |
| Market | `components.trade` | `PRICE=1`, `PREVIEW_PRICES` |
| Contracts | See section 4 | Almost everything |

## 4. Does contracts.js support the first contract loop (post, accept, escrow, payout)?

**No.** `contracts.js` only exports `validateGrant` (a list of up to 16 hold ids tied to a `default-extractor-v1` policy, checked by `cargo-store.js:70, 98`) and `TEST_PRICES_V1`. `sortie.js:206` has a comment "Other pilots require an accepted contract" with nothing behind it. Nothing in this scope has: a contract record, a board, accept-by / hold-for / approval timers, a Defend judge, escrow, refund, payout, poster/taker roles, or ring-presence events.

Pieces worth reusing for 13d/13j:

| Needed step | Closest existing piece | Gap |
| :--- | :--- | :--- |
| Post with payment held in full | `service` effect: debit wallet and set a marker in one step; wallet asset (cap 1e9) | No escrow account kind (kinds fixed at hold/station/wallet/crystal, cargo-store.js:71). Needs a hold-in-escrow event on the hot log. |
| Accept (one taker, race) | `REVISION_CONFLICT` expected-revision pattern | Two takers at once is an open question (rundown 55). Needs one atomic claim. |
| Judge Defend | None. Combat events exist only on workers | Needs kills/damage/ring presence from recorded history (13g). |
| Payout / refund | `buyPart` buyer-to-seller transfer; `service` pay-and-mark | Needs unique event id, 1-second hold, timers (poster approval 2 min, accept 10 min, hold 5 min). |
| Idempotency | `InventoryStore.operation`, journal fingerprint | Move to JetStream dedupe by event id. |

Estimate: contracts are 100% new code (fresh L), with money service (fresh M plus adapt of the effect rules) as a prerequisite.

## 5. Built-claims to verify

| Claim in design docs | What the code shows | Status |
| :--- | :--- | :--- |
| Sortie stages: staged in orbit, inbound, air combat, main layer, extracting, ascending, orbit safe, settled (rundown section 2) | Carrier phases are `surface, ascending, arriving, orbit, lost` (`sortie.js:422`); unit states `alive, aboard, extracted, crystallizing, crystallized`. There is no inbound or air-combat phase and no "staged in orbit" (rounds start on the surface; the descent lives only in the legacy `06-descent` and `mission.js`). "Settled" is not a state: settlement is the cargo `extract` effect plus later `unload`/`sell`. Stage is per carrier, not per ship. | Partly built (3 of 8) |
| Stage changes recorded exactly once; ship can go back | `abortAscent` and window-close both return to `surface` (`sortie.js:214, 399`); `sortieNo` increments on `redeploy`; extraction id is `uid:arrival:sortieNo` and effect ids are hashes of (round, tick, attempt, worker, ordinal) | Confirmed for extraction and redeploy; transitions other than these are not logged as events |
| Extraction only from a successful crossing; window must be reached, not just started | `ascend` needs window open (l.213); window is re-checked every tick while ascending (l.399); `arriving` re-checks again (l.410); min 12 s | Confirmed |
| Window 20 min open / 20 min closed, per surface area | One global clock: `tick*dt % (1200+1200) < 1200` (`sortie.js:90`). No area, rotation, ETA or "landing side" bonus. `round.js` has the same | Refuted for "per area"; the 20/20 numbers are right but hard-coded |
| Extraction player by player; cargo settles only at extraction | Per carrier manifest. Cargo `extract` moves the hold to `ORBIT`; before that cargo is at risk, `loss` deletes lots and makes wreck crystal (`cargo-store.js:105-106`) | Confirmed |
| Contract pay does not wait for extraction | No contract pay exists | Not built |
| Wreck yield: 50% of material value once, plus cargo; hold cargo not halved again | `n = floor(materialValue/2) + h.quantity` (`cargo-store.js:106`); applied once at `loss` | Confirmed. But `materialValue` is a per-ship constant (rook 100, dropship 400, `mining.js:115`), not the sum over destroyed parts as the rundown says |
| Encased parts: each part has a chance (setting) of surviving | `components.physical` moves every part in the lost hold, installed parts included, into the wreck crystal (`components.js:23-25`). No chance roll. The only roll is `catalogueRoll` for natural crystals at bootstrap | Refuted: 100%, no setting |
| Same mining beam works on natural and wreck crystals | `mining.sites` adds `wreck:<id>` positions from crystallised units; same cone test | Confirmed |
| Cone, nearest live crystal, stronger at centre, full hold stops mining, depleted crystal gone, dead/carried ships cannot mine | `mining.step` l.58-77 | Confirmed |
| Several miners on one crystal served in server order | Effects sorted by (priority, shipUid); each takes `min(requested, stock, free space)` (`cargo-store.js:104`, `mining.js:157`) | Confirmed |
| Mining is not on the workers (offload plan) | `mining.step` runs in the worker every tick (`worker-runtime.js:147`) | Not yet moved |
| Custody, beneficiary, recipient tracked separately | Lots carry `beneficiaryId`; hold has `actorId`; extract names `carrierActorId`; grants name policy `default-extractor-v1`. Only the default policy exists; no contracted pickup | Stub only |
| Item history tracking (13: needed now for drops) | `cd_component_history` records every part move with serial, tick, time, from/to/owner; `provenance` reads it | Confirmed (parts only; no history for lots or money) |
| Money and items count only once saved, unique id, duplicates rejected, pending cannot be used | Effects change state only after `decide COMMIT`; tx id is a hash with seq; `ID_REUSE`/`SEQ_REUSE` reject duplicates. Saved to SQLite, not JetStream. In `AMANN_SETTLE=point` mode "a crash can lose up to about a second of mining" (settle-config.js:5-6) | Partly: dedupe exists; "saved first" is not honoured for mining in point mode; no hot log |
| 1-second hold on new money | Not in code | Not built |
| Orbit servicing costs credits (13b) | `garageService`: price 5 recharge / 5 repair, scaled by bay efficiency; pay and mark in one commit, never repaired unpaid, never paid unrepaired | Confirmed (credits, not Amann) |
| "A live ship cannot be deployed twice" | `reserved_items` and `active_hold` unique index (legacy store); `deploy` effect requires `ABOARD` status (cargo-store) | Confirmed (two separate mechanisms) |
| Crew skills grow from commands, per mission | `crewStep` adds XP every 16 ticks per held station; reset per battle (`sortie.js:308`) | Refuted (timer XP still there; memory note 2026-12-07 says replace) |
| Wrecks persist in the world and are claimable | Legacy `wrecks`, `wreck_items`, `integration_wreck_locations` (pickup radius 0.045 rad). Circular rounds have no persistence across rounds | Built in legacy only |
| Drop window / drop button / ETA / landing point | Not in these files | Not built |
| Salvage craft: cutter, hauler, drone | `fleet-salvage.js` MODES | Built as a local prototype only |

## 6. Summary

### 6.1 Share of code by lines (non-test source, 2,624 physical lines)

| Verdict | Lines | Share |
| :--- | ---: | ---: |
| KEEP | 352 | 13% |
| MOVE | 1,174 | 45% |
| REWRITE | 1,098 | 42% |

Breakdown by area (KEEP / MOVE / REWRITE): circular 257 / 792 / 711 (1,760); shared/inventory 31 / 163 / 220 (414); shared/integration 31 / 24 / 167 (222); 02-combat/modules 33 / 195 / 0 (228). Mixed files are split by unit (journal-service, journal-worker, cargo-worker, checkpoint, recorder-config, fixtures, service.js, modules.js, fleet-vector are the KEEP lines). Lines in `cargo-store.js` (about 40) and `recorder.js` (about 60) are counted as MOVE; the rest of each file is REWRITE. Tests are excluded.

### 6.2 Recommendation: adapt, do not rewrite everything, but build the value path fresh

- **Adapt (MOVE):** the game rules in `cargo-store.staged()`, `components.js`, `mining.step`, `deployment.beforeStep`, the carrier/window logic and crew claims in `sortie.js`, `checkSlice`, and the pure functions in `fleet-equipment.js`. They are pure and mostly deterministic, so they can be lifted into services. Cost is mainly re-wiring inputs (events and slices instead of conductor frames) and moving constants to settings. Estimated adapt M overall.
- **Build fresh:** the value spine (hot log publisher, unique event ids, JetStream dedupe, archiver, money service, contracts service) and the hangar/admission service. The journal and `cargo-store` shells, `mining.effects()`, `recorder` store, `settle-config`, `round.js`, `cargo-service.js` and the whole `shared/integration` legacy path should be dropped, not adapted. Estimated fresh L for the spine, fresh L for contracts.
- **Do first:** (1) decide the hot-log design (target section 5 is waiting for the owner), (2) lift the effect rules out of `cargo-store.js` into a pure module with a data-driven item/asset-kind list, (3) move crew XP to command-driven awards when the Crew service is built, (4) turn every number in section 2 into a setting before moving it, since each move is cheaper if the constants are already named.
- **Risk:** `checkpoint.js` hashes `mining.js`, `deployment.js` and other feature files into its BUILD id, so moving them changes the checkpoint compatibility check. Plan the move together with the recovery-stream change.

### 6.3 Items for the owner's attention

- The wreck encase rule is 100% in code but a setting in the design.
- Crew XP still uses a 16-tick timer despite the 2026-12-07 rule.
- The window is one global clock; the design is per surface area with ETA.
- `AMANN_SETTLE=point` can lose about one second of mining, which conflicts with "counts only once saved" unless mining events are written to the hot log first.
- `cargo-service.js` and `round.js` appear to be dead code (no importers found); confirm before deleting.
