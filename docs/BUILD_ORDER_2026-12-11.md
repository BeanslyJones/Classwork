# Build order (2026-12-11, revised for WO 13m-13q)

How we get from build 66 to the target. Each step is one or more builds, each behind a setting where it changes behaviour, with **the old path kept behind a setting until the owner signs off** (step 12). Nothing is deleted before sign-off, including the old weather models. Sources: `CODE_REUSE_MAP_2026-12-11.md`, `HANDOFF_DESIGN_BRIEF.md` (HB), `CORE_RULES.md`, `GAME_DESIGN_RUNDOWN.md`, `SETTINGS_INVENTORY_2026-12-11.md`, work order (WO) 13a-13q, `EGM_SCALABILITY_REVIEW_2026-12-11.md` (SR #n), `EGM_SCENARIO_WALKTHROUGH_2026-12-11.md` (D n.n).

Rules for every step:
- No work added to the conductor, coordinator or workers beyond their jobs. Conductor = start ticks, collect tick-gated acks, reassign a dead worker's shards, and carry map version + last good tick in the tick-start message. Coordinator = start/stop services and place slots. Workers = MassDrift's combat job plus the owner-approved attach rule and breach detection (WO 13o, 13p).
- Every new feature is its own service, built on the shared service skeleton of step 3.8 (queue, health reports, hand-off after 2 missed ticks, restart, scale-up, cascade limits; WO 13n.2).
- Every number is a default setting; content comes from data; anything not from MassDrift is labelled [OURS — gap-fill].
- Every timing is in ticks (`tick.ms` default 75); milliseconds are shown only as "at 75 ms ticks".
- The owner runs anything over 5 minutes (`test.ownerApprovalOverMin`, default 5); Claude does not run long tests.

## Step 0. Owner run (optional, not blocking; decided 2026-12-11)
Optional. Step 3 rewrites the conductor and process wiring that a build 66 run would test, and build 65 already gave an 8-pilot baseline for both tick modes. Worth running only if the owner wants a 16-pilot "before" number.
- Run build 66 (both virtual players launchers) and send the two JSON files.

## Step 1. Fix first (small, safe; 1 build)
1. Lock `restart`, `tune`, `speed`, `pause`, `ai` to an admin role (gateway `ctl` and `combat.html`).
2. Value queue never drops items when full; it pushes back instead.
3. Fix `sim.js:1270` and `:1302` (`return` → `continue`).
4. Mark superseded docs (including `STATIONS_IN_BATTLE_DESIGN_2026-12-07.md` section 10 Phase 1 and its SQLite journal, and `WEATHER_IN_THE_MMO_PLAN_2026-12-03.md` step 1 "workers step the sky"; walkthrough finding 10); freeze the stopgap value code (already frozen).

## Step 2. Data and settings foundation (1-2 builds)
1. Move `CLASSES` and the 68 sim tunables out of `sim.js` into data libraries (ship library, weapon library).
2. **Distributed settings registry** (JetStream key-value, versioned), each setting with a default and a scope: live / restart / new world (SR #23). **Input: `SETTINGS_INVENTORY_2026-12-11.md`** (522 rows), its "Duplicated numbers and conflicts" section fixed first (one value, one source), then Areas 1-8. Seats and fixed team counts become open-roster caps (WO 13).
3. **All weather rates as settings, adjustable at runtime** (TODO section 13; inventory Area 5): planet step (`PLANET_MS`, today hard-coded), middle (`WX_REGION_MS`), local (`WX_LOCAL_MS`), `COOLDOWN_MS`, view frame expiry, blend window, publish rate and size (`weather.publish.maxHz`, `weather.publish.deltaOnly`), `weather.stepMs` independent of `tick.ms` (SR #12).
4. **Check that fails on new hard-coded numbers** in server and sim code: a test that scans changed files under the server and sim folders for numeric literals outside the settings registry and data packs, using the inventory's exclusion rules (trivial math, CSS). It runs with the normal test suite and fails the build. [OURS — gap-fill]
5. Id-keyed ship store (add, remove, move-slot) replacing array indices.
6. **Weather models behind a choice:** `weather.model` (default `bandlab`; blob sky, Storm Lab and geo weather kept as choices). Dead client modes are switched off by setting. **Nothing is deleted here** (was step 2.4; SR Part G 10). Deletion moves to step 12.

## Step 3. Server spine, MassDrift layout (2-4 builds, written fresh)
1. NATS JetStream on. **One stream per purpose with per-slot or per-shard subjects** (raw inputs, inputs store, one-offs, recovery, changes, maps, hot log); `streams.partitions` default 1 = MassDrift (WO 13n.1). A bus interface in code with NATS as the only implementation (SR Part E).
2. Conductor (fresh): start tick with `mapVersion` and `lastGoodTick`; collect acks only from tick-gated roles (`tick.gatedRoles` default workers, collision, visibility; WO 13o); reassign a dead worker's shards by copying per-shard takeover lists; never picks a worker (an all-dead list marks the shard orphaned for the coordinator). Nothing else.
3. Coordinator (fresh), run as copies with one active placer by lease (SR #5): start/stop service copies; place slots and shards; per-shard takeover lists; move-back; drains; live upgrades; placement config `placement.<service>.{hosts, cores, copies}` (SR #13).
4. Raw-inputs stream + validators (configurable pre-check list, reading the latest slice; the worker re-checks; WO 13p); inputs store (latest input per ship, key `<slotId>.<shipId>`) + one-off stream (per-slot subjects, one consumer per shard); **change-packet stream** `change.<slotId>` with `applyAtTick` and unique ids (WO 13p).
5. Recovery stream (one stream, per-shard subjects, 8 kept per subject [MD]); shard map + slot map in JetStream key-value (HB 3.3).
6. Gateways that run as many copies: `gateway.maxPlayersPerCopy` (no seats), client-to-gateway routing, missing-slice hold, weather out of the gateway (SR #17).
7. Admission service as copies with a ship-id scheme (per-copy prefix or JetStream sequence) and `admission.maxJoinsPerSec` (SR #18). AI stand-ins and test bots join like players.
8. **Service skeleton for every service type (WO 13n.2):** JetStream durable queue in front of the type; health reports (time per item, queue depth, errors) to the health watcher; missed 1 tick = work stays queued; missed a 2nd = handed to other copies of the type; silent past a set time = flagged, coordinator restarts or replaces; near a load limit = request another copy; cascade limits (new copies per minute, share restarting at once, cool-down, global cap, back-off when all slow together). Gated types (visibility, collision) hold fixed partitions by lease instead (HB 5.4).
9. **Worker health watcher** service: per-worker rolling baseline, green/yellow/orange/red, owns every `health.*` threshold (WO 13l.8; HB 6.4); Services table shows every service's load. If all slow together and ingest-bound, coordinator stops at `workers.max` and turns on degrade steps (D7.3).

## Step 4. Hand-off simulation and the lower scale ladder (before game code moves)
- Build the harness from HB section 10: virtual workers on real NATS, slots, change packets, delay and loss, worker kills, gated-copy kills, orphaned shard, big battle. Eleven PASS/FAIL checks.
- Ladder steps **5, 25, 50, 100, 250, 500, 1,000** (`test.playerSteps`), each in three modes: static, scripted, simple bots (WO 13n.3). Load profile: `test.shipsPerPlayer`, `test.shotsPerSecond`, `test.pctInOneArea` (D7.5). Measures per-stream leader load and per-copy ingest. Owner runs anything over 5 minutes.

## Step 5. Slots in the game (1-2 builds, one fresh data folder)
- Workers simulate slot-local ships and their projectiles (a slot holds everything its ships fired; WO 13m.1); slice swap; hit claims addressed to slots; crash takeover by shard and planned moves by slot; the new owner applies claims from `lastGoodTick` onward (D3.4); 1 warm spare (`spares.count` default 1).
- Change packets applied at the apply step in MassDrift order (hit claims, damage, kills, service changes), exactly once (WO 13p).
- Worker combat job made explicit (WO 13p): movement, firing, cooldowns, **ammo counts and weapon heat level**, projectiles in flight, hit claims, hull / shields / energy / **armour layers with breach detection** (WO 13o).
- **Attach rule** (owner-approved, CR 10): docked and boarding ships derive position from the host's pose each tick and stay on their own worker (WO 13o).
- Collision service as an empty gated pod (off by default) so collision never lands in workers (SR #22).
- New health model in the simulation: hull + damage shield + crystal shield + energy pool (WO 13k.2).

## Step 6. Helper services (jobs off the workers; all send change packets)
- **Hangar / admission:** launch (validator → hangar → "add ship" packet; never a worker one-off), dock, undock; **owns the dock link** and sends attach/detach to both workers with the same `applyAtTick`, committed at or before last good tick (D3.6).
- **Garage:** stats frozen at launch, delivered as a packet and kept in the slot state.
- **Crew:** station holders (boarding world owns attached seats during a boarding, D5.6); skills from commands for one mission.
- **Damage service:** parts only, **only after a breach** (WO 13o); walks the whole penetration path once and tells the interior world "crew hit at cell" (D2.3); own recovery stream per slot group (D2.5); part condition is not value during play (D2.7).
- **Missile lock:** a per-tick slice reader partitioned by shooter slot; sends lock level only on a threshold crossing (D2.6).
- **Heat, power and abilities** service (WO 13).
- **Environment / hazard service** (replaces the radiation-only service, D4.2): radiation type, storm drain and damage rates, radar blank, danger meter, seam discharge, artificial fields; sends multipliers and rates only when they change; hysteresis and check rate as settings. Owner confirms the one-stat worker change (CR 10).
- **Relations service** (friend/foe; D2.1): clans, missions, contract hostiles, squads, uplink groups; sends each ship a side tag on change. The worker compares tags with per-weapon friendly-fire data.
- **Weather service** with the `weather.*` block, model choice and state save/restart (SR #12; walkthrough 4b-8); one planetary simulation (WO 13i). No planet-wide pause: on outage keep the last maps and alarm (WO 13o, D4.5).
- **Weather smoothing on every layer** (TODO section 13): client interpolates previous + current frame by server timestamps for local, middle and the globe; optional adaptive rates within owner limits; live planetary weather on the globe.
- **Interior service** with its own recovery and an `interior.events` stream (short retention), never `raw_inputs` (D5.7).
- Verifier.

## Step 7. Records and value spine (written fresh)
- **Journal** (WO 13o): the log of everything. Lags behind the game; reads slices, service events and the hot log in order; acts only on ticks at or before last good tick; writes a permanent log indexed and sortable by tick, player, ship, item, contract and area; old entries to the archiver. Contracts, replays, anti-cheat and reports read it.
- Hot log on JetStream with **ids from the item's lifecycle**, not the tick (WO 13o, D3.2); 1-second hold (`value.holdMs` default 1,000); pending items; archiver; anti-cheat checker.
- Money (Amann) with an escrow account per contract (D1.4) and balance snapshots beyond hot-log retention; cargo and item custody.
- **World-object service** (D4.1): crystals, rain crystals, wrecks and their pools, jettisoned items, claims; partitioned by map area; single writer per object; mining follows the object, not the account; rain crystals created from weather's deterministic ids (D4.3).
- **Appraisal / provenance service** (WO 13p): item history from the journal; how far back a player can see depends on skill or technology (data/settings); appraisal sold as a paid service; same for a player's associations.

## Step 8. First full game loop
- **Accounts / roster** (D1.7): identity, sessions, who owns which ship (validator ownership checks; capture moves ownership here, D5.2).
- **Per-player non-frame data channel** (D1.2) [OURS — gap-fill]: per-player subjects on the same bus for board, balances, approvals, notifications, part conditions, boarding subscriptions; reads by request/reply to each service's read model; writes still go through raw inputs and validators.
- **Sortie service** (D1.7): stages recorded exactly once, one active sortie, deployment events on the hot log.
- **Orbital-window service** (D1.7): window clock, ETA, Drop gating, extra windows.
- Contracts service: Defend contract with the 13j defaults; single writer per contract by compare-and-set (D1.6); hold-for starts when the taker's first ship enters the COP (D1.3); COP ring visible to poster and takers only (D1.5); durable timers; judges from the journal.
- Drop flow: contract → globe focuses → window and ETA → click landing point → Drop → descend through the crystal gateway inside the target rings.
- Simple test bots (turn to nearest, shoot, rescan). Owner play test: post, take, complete, get paid.

## Step 9. Players at scale
- Visibility as gated partitions, **partitioned by sensor group** (uplink group, D6.3), per-player maps in key-value read by gateways and validators; other planes at a lower rate on request (D6.4); crowd thinning by distance and projectile rules (D7.4); packed frames (`slice.format`, `frame.*`); planes with view toggling; sensors and radar; radar-contact targeting rules (D6.2).
- **Missions service** (D6.6): rings, arrows, assignments, hires. **Tether service** (D6.5): sends steering inputs through the validators at the ring edge; no worker change.
- Area population cap `area.maxPlayers` (D7.1; off in tests).

## Step 10. Upper scale ladder
- Ladder steps **4,000 and 12,000** (`scale.targetPlayers` default 12,000), three modes each, stub ships. Measure stream leaders, per-copy ingest and tick p99; raise any `*.partitions` above 1 only where a measured leader is the limit (WO 13n.1). Owner runs these.

## Step 11. Then the wider game
- Interior view of your own ship; crew stations in battle; boarding (multi-ship, commits on last good tick, explosion into docked hulls as hit claims; D5.3, D5.4); scanner and line profile (with a cap and cache, SR #7); artillery, AoE, bombers, anti-air; supply contracts; salvage; reputation; clans and factions; ship sections; collision on (fighters vs dropship first).

## Step 12. Sign-off
- Re-run the whole ladder (5 to 12,000, three modes); crash tests with the owner; then, and only then, remove old code paths and the unused weather models.

## Effort (rough)
Steps 1-2: about 3-4 sessions. Step 3: 4-5. Step 4: 2. Step 5: 2-3. Step 6: 5-7. Step 7: 3-4. Step 8: 3-4. Steps 9-12: many sessions. These are rough estimates, not settings; the reuse map's per-file sizes are the basis.
