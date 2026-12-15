> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Code reuse review, part K: simulation and workers (2026-12-11)

Scope: `prototypes/02-combat/sim.js` (1896 lines, read fully), `circular/worker-runtime.js`, `clock-worker.js`, `slice-merge.js`, `runtime-host.js`, `worker-host.js`, `clock-conductor.js`, `tick-config.js`, `scale.js`, and `play-shard-worker.js`. Read-only review. All paths below are under `/home/user/Classwork/mini_mmo/Amann_Mini_MMO_V1/prototypes/02-combat/`.
Judged against `CORE_RULES.md` (rules 3, 4, 8, 10, 12, 14), `WORKER_OFFLOAD_PLAN_2026-12-10.md`, `MASSDRIFT_SERVICE_MAP_2026-12-10.md` and sections 1-8 of `WORK_ORDER_TARGET_ARCHITECTURE.md`.

Verdict key: KEEP = fits as is. MOVE = logic fine, wrong place (target named). REWRITE = breaks a core rule (rule named). DROP = not in the design at all (counted separately). Effort is "adapt / write fresh", each S, M or L.

## 1. One-paragraph finding

`sim.js` is really three things in one file: (a) a good deterministic ship simulator (movement, cones, locks, projectiles, blasts, weak points, two-phase THINK/RESOLVE, per-ship RNG, spatial grid, shard ownership with ghosts and claims), about 45% of the file; (b) a whole game prototype wrapped around it (carrier economy, fleet drafting, beat mode, AI with APM matching, stress rosters, rosters, lobby seats), and (c) the network layer (snapshot, delta, dead reckoning, interest filter) plus all the content tables. Part (a) is worth keeping. Parts (b) and (c) belong in other services. The circular files mostly implement the MassDrift two-step tick and slice swap correctly, but the worker is polluted with deployment, mining, crew (`sortie`) and economy jobs, and the conductor host process does about nine jobs.

## 2. sim.js, block by block

Line counts are approximate (block span). "Data" means the numbers move to a data library or settings.

| Unit (lines) | What it does | Verdict | Target | Effort | Note |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Header comment (1-28) | Describes THINK/RESOLVE, per-ship RNG, grid, owner. | KEEP | n/a | S/S | The design principle is exactly the MassDrift two-step tick. Reuse as the worker spec. |
| `TUNABLES` (35-105, 70 settings) | Default, min, max, tooltip for every sim setting, compiled in. | MOVE | Settings library (served to workers as a settings input) | S/M | Good shape (value/min/max/tooltip) and already rule 14 in spirit. Keep the schema, move the file out of code and load at start. Mixed in: carrier, fleet, beat and AI settings that must leave with their features. |
| `CLASSES` (119-172, 10 classes) | Hull, engine, energy, gun, cone, projectile, turret, battery and weak-point numbers in one row per ship class. | MOVE | Ship-class library plus weapon library plus hull-part library (garage and content service) | M/L | The core content table. Rule: "content comes from data libraries". Split each row into hull (speed, turnRadius, size, energyMax, weakPoints, battery), weapon (cone, cooldown, shotCost, damage, aoe, projSpeed, projTtl, vsCapital) and economy (cost, buildTime, belongs to Hangar). The glossary calls for garage-built ships with parts; a class row is not that. |
| Launcher and ordnance (173-183) | `CLASSES.heavy.launcher`, `ordnance()` for missile, rocket, torpedo. | MOVE | Weapon library (ordnance) | S/M | Literals inside the function (ttl, aoe, cost, vsCapital). |
| `iconRadius`, `lockZoneRadius`, grade tables (184-195) | Lock ring sizes, grade to speed and lock value, `BUILDABLE`, `isCapitalHull`. | MOVE | Lock settings and class-tag data (`capital` as a tag on the class, not inferred from `turret or noGuns`) | S/S | `isCapitalHull` is inferred from fields; make it an explicit class tag. |
| Beat mode `LANES`, `SONGS` (197-253) | Rhythm-game time slices. | DROP | none | n/a | Not in the design. Also threaded through `_think`, `step`, `_launchers`, `_unitArr` (about 25 more lines). |
| `mulberry32` (255-267) | Seeded RNG with save and restore of state. | KEEP | Worker | S/S | Checkpoint-friendly. Good for deterministic replay. |
| `Grid` (269-287) | Spatial hash. | KEEP | Worker | S/S | Cell key packs into +/-32768 cells (hidden limit), cell sizes are literals (256, 64). |
| `wrapAngle`, `turnToward`, `perfNow` (289-298) | Math helpers. | KEEP | Worker | S/S | |
| Rosters `defaultRoster`, `carrierRoster`, `stressRoster` (300-329) | Test and mode rosters. | MOVE | Hangar/admission service (real) and test fixtures (stress) | S/S | Roster is "who is in the fight" and must arrive as add-ship inputs. |
| Fleet Battle helpers (331-363) | Fleet look, names, colours, budget draft, AI fleet. | MOVE | Hangar/admission service; cosmetic lists to a cosmetics library | S/M | Not worker work. |
| `Sim` constructor (365-495) | Builds settings, mode switches, seats, per-team control, hazards, rosters, spawn geometry, pools, grids, shard fields. | REWRITE | Split: worker state init (keep ~40 lines), rest to admission and settings | M/M | Rule 3 and 14: nine game modes and spawn layout in the constructor. The worker should be built empty and receive "add ship" inputs. `this.held`, `this.aim`, `this.actions`, `this.money`, `this.queue`, `this.wrecks`, `this.winner`, `this.fleets` are game-mode state, not ship sim state. |
| `_growPool` (497-506) | Free-list projectile pool, grows in chunks to 65536. | KEEP | Worker | S/S | Literals 1024 and 65536. |
| `newGun`, `_spawn` (508-556) | Creates a ship with guns, weak points, battery, per-ship RNG. | KEEP (adapt) | Worker | M/M | Needed as "add ship to shard". Ship ids are array indices that are never reused, so ships cannot be removed or moved between shards cleanly (see section 6). Beat, ml, launch fields live on every ship. |
| `heldUnit`/`aimAngle` aliases, `setHuman`, `command` (558-575) | Single-player back-compat; hand a side to a person; queue a command. | REWRITE | Worker input apply from inputs store | S/S | Rule 6: inputs come from the inputs store, not a `pending` queue pushed by the conductor. |
| `_dropLock` (577-580) | Clears a gun's lock. | KEEP | Worker | S/S | |
| `_applyCommands` (582-666) | Applies grab, aim, release, order, dodge, refocus, launch, lane, build, nextShip. | KEEP (core) / MOVE (rest) | Worker for grab/aim/release/order/dodge/refocus/launch; `build`, `nextShip`, `lane` to Hangar/mode services | M/M | Team-based filters (`human[team]`, `ctl & 1`) are a prototype scheme: team is seat parity. Owner and team need to come from the ship record. |
| APM matching `apm`, `aiApm` (668-684) | AI actions per minute follow the player's. | MOVE | Bot service | S/M | AI behaviour is not worker work. |
| `_actor`, `_mayFly`, `setControllers` (686-712) | Who may fly which ship; deals ships to seats. | MOVE | Validator (ownership check) plus admission | S/M | Ownership checks are the validator's job (rule 6, section 2). |
| Carrier economy `carrierOf`, `teamShips`, `_queueBuild`, `_economy` (714-780) | Money income, ship build queue, salvage wrecks, win condition. | MOVE | Mode/mission service, Money service, Hangar | M/L | Worker rule 3 and value rule 15: money in a sim loop is not allowed. |
| `_kill`, `_damage` (782-796) | Fatal blow starts crystallising; energy minus damage; `fit.armor` multiplier. | KEEP | Worker | S/S | This is the "single energy pool = health" model. `fit` is externally injected (see section 5). |
| `gunPos`, `_inCone`, `_canAcquire` (798-826) | Turret offsets, cone and acquire tests with weather range. | KEEP | Worker | S/S | |
| `_fireProjectile` (828-843) | Spawns a projectile from the pool. | KEEP | Worker | S/S | Hook `weatherHooks.launch` is a coupling to a weather object living in the worker. |
| Lock mini-game `_mlTarget`, `_mlStart`, `_mlMove`, `_mlRelease` (845-959) | Held-launch lock icon, sweeps, grading, ordnance launch. | KEEP (adapt) | Worker | M/M | It is firing logic with per-tick ship state, so it stays in the worker. Heavy on literals. If the owner drops the mini-game, this is 115 lines that go. |
| `_launchers` (960-978) | Reload, move held icons, AI launches. | KEEP (without AI) | Worker | S/S | AI branch (`!benchmarkNoAutonomy`) to Bot service. |
| `_guide` (980-1006) | Missile and torpedo guidance. | KEEP | Worker | S/S | Literals (1.0 rad search cone, capital weight 0.5). |
| `_weakFlag`, `_weakHit` (1008-1027) | Weak point lookup by hull-local position. | KEEP | Worker | S/S | This is the only part damage in the sim (section 5). |
| `_detonate` (1029-1069) | Blast, falloff, weak point crit, cross-shard damage as claims. | KEEP | Worker | M/S | Good: claims for non-owned targets are the MassDrift "hit applied by the defending worker next tick". Note the one-tick delay for cross-worker hits. |
| `_gunnery` (1071-1157) | Cone entry tracking, first-in priority, lock, lead, turret slew, fire intent. | KEEP | Worker | M/M | Best-quality block in the file. Fit and bridge multipliers are inline. |
| `_battery` (1159-1178) | Capital battery pours energy into friendly ships. | KEEP (adapt) | Worker | S/S | Becomes a reactor/battery part effect once the garage exists. |
| `_aiTarget` (1180-1194) | Nearest enemy for AI, falls back to scanning all ships. | MOVE | Bot service | S/M | Unused by `_think` (it has its own inline loop). Dead code; O(N) fallback. |
| `_think` (1196-1350) | Per ship: crystallise timer, weak point effects, steering, momentum, AI, crystal evasion, movement, gunnery. | KEEP (core ~95 lines) / MOVE (AI ~45 lines) / DROP (beat ~10) | Worker; Bot service | M/M | Contains two latent bugs: `return` instead of `continue` at 1270 and 1302 exits the whole function (section 6). Both paths are off in workers (`benchmarkNoAutonomy`). |
| `enableShard`, `shardOwns`, `shardOwnedState`, `shardApplyFrame` (1352-1404) | One writer per ship, ghosts for peers, claims, apply hits. | KEEP (adapt) | Worker | M/M | Right idea; the ownership default is `id % count`, not by player (rule 5). Ghosts copy a subset of fields only. Needs "shard moves at tick boundary". |
| `step` (1405-1559) | Commands, beat, AI budget, frame, grid, gating, THINK, RESOLVE, charges, deaths, projectiles, economy, fleet, upkeep. | KEEP (core ~100) / MOVE (rest) | Worker | M/M | Order of operations is correct for the two-step tick. Phase profiling via `mark` is good (rule 12 load reporting). Carrier, fleet, stress, beat and AI calls inside `step` must leave. |
| `_gateByField` (1561-1611) | Distance field to the nearest enemy per grid square, to set Active, Reduced, Dormant update tiers. | KEEP | Worker | M/S | Optimisation inside a worker. Marked "TESTING, needs revisit" in the code. Builds a global field over all ships each tick: scales with the world, not the shard. |
| `_deploy`, `_fleetTick` (1613-1629) | Fleet battle ship drops. | MOVE | Hangar/admission | S/S | |
| `_reinforce` (1631-1651) | Stress test respawns dead ships in the same slot. | MOVE | Test tool | S/S | Mutates `units[id]` in place. |
| `aliveCount`, `teamEnergy` (1653-1663) | Counters. | KEEP | Worker (load report) or tool | S/S | |
| Snapshot, `_unitArr`, `_projArr`, `snapshot`, `snapshotDelta`, `_drKey`, `drPredict`, `applySnapshot`, `_applyUnit`, `_applyHead` (1665-1872) | Wire format, dead reckoning and interest filter, plus the client-side apply. | MOVE | Gateway (packing, delta, dead reckoning) and Visibility service (interest filter); client apply to client code | M/L | About 11% of the file. The comment at 1722 itself says "the visibility-worker job in a sharded build". `_unitArr` has 28 positional fields (a fragile index contract used by `a[25]`, `a[26]`). The worker should publish a slice (structured), and the gateway should pack. |
| `stateHash` (1874-1890) | FNV hash of the world. | KEEP | Worker or Verifier | S/S | Useful for the Verifier service and determinism tests. |
| Exports (1892-1896) | Public surface. | MOVE | n/a | S/S | The one module exports class tables, fleet cosmetics, songs and the sim; split by owner. |

## 3. Circular and worker files

| Unit | What it does | Verdict | Target | Effort | Note |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `circular/worker-runtime.js` (178 lines) | Wraps `Sim` in a restore, apply, calculate, finalize, rollback state machine with hashes, epoch and attempt keys, history of 8, checkpoint saving. | REWRITE (about 60% reusable) | Worker | M/L | The apply, calculate, finalize phase machine, hash checks and duplicate-request safety are the right shape and worth keeping. Breaks rule 3/4: it imports and calls `deployment`, `mining`, `sortie` (crew) and `checkpoint`/recorder (lines 5-8, 57-58, 119, 127-129, 147, 150-153); it asserts "no weather", "uniform radiation" (49-50). `sim.step();deployment.afterStep;sortie.afterStep;mining.step` in `calculate` (147) puts three other services' jobs on the worker. Rollback keeps a full serialised "before" copy (98-101). Checkpoints are saved on restore-point ticks for the Recorder (155) rather than published to a recovery stream. |
| `circular/clock-worker.js` (147) | Worker side of the clock: waits for the tick message, reads the other workers' N-1 slices from the bus, builds its own input, swaps APPLY owners ("applied" messages), publishes its slice and ack. | KEEP (adapt) | Worker | M/M | This is the MassDrift worker loop and the best match in the area: two-step tick, slice swap over the bus, ack to the conductor, authenticated tick. Needs: ghosts limited to what each shard needs (it takes every other worker's full owned list), commands from the inputs store instead of the tick message (line 75), economy input removed (62, 76), `deployment.ownerFor` replaced by a shard map from the Coordinator (29), a recovery-stream publish instead of `offerSlice` (105), and a second mid-tick sync (`applied` exchange, 94-96) that MassDrift does not have, which adds a wait per tick. |
| `circular/slice-merge.js` (42) | Merges per-worker slices into owners, deferred claims and a client frame; merges crew skills. | MOVE | Gateway (frame merge) | S/M | Comment says the gateway needs it. `mergeSkills` and `deployment` parts are crew and deployment data riding on slices: REWRITE as separate service messages. Line 32 hard-codes `pilot % WORKER_COUNT` as the shard rule. |
| `circular/runtime-host.js` (141) | The conductor's host: lock file, trust files, spawns and restarts cargo, journal and recorder child processes, epoch changes, health checks, service table, creates the coordinator and clock conductor. | REWRITE | Split into Conductor (3 jobs), Coordinator (process spawning, placement), ledger services | L/L | Directly breaks rule 1 and 2: conductor host spawns cargo (100), journal (67), recorder (86), health-checks them (105-114, 133-136) and sends recorder records (93-99). Lines worth lifting: stale-lock handling (36-45), service-table heartbeats (81). |
| `circular/worker-host.js` (44) | Starts the runtime, serves restore/apply/calculate/finalize/rollback/status requests, heartbeat, ready/hello. | KEEP (adapt) | Worker | S/S | Small and clean. Remove the recorder offer (13, 32), the durable-mode env asserts (9) and the request endpoints once the clock path is the only path. Heartbeat with ms per tick is the load report rule 12 asks for. |
| `circular/clock-conductor.js` (67) | Publishes the tick, collects apply and calculate acks and slices, with timeout. | KEEP | Conductor | S/S | Matches the conductor's three jobs. Missing: reassigning a dead worker's shards (it only fails the tick, caller recovers). Remove `publishEconomy` (63): not a conductor job. Worker count is a fixed `count` (rule 14). |
| `circular/tick-config.js` (34) | Env-read tick mode, ack timeouts and bus subject names. | KEEP (adapt) | Settings library | S/S | Subjects are fine as constants. Timeouts and mode become settings. `conductor` legacy mode should be deleted. |
| `circular/scale.js` (17) | Env-read seat limit and worker count; shard list. | REWRITE | Settings plus Coordinator (worker count is the Coordinator's decision, not a constant) | S/M | Rule 14 and 13: the worker list is frozen at process start (`SHARDS` is a const array), so adding or removing workers needs a restart. Max 16 workers and 256 seats are limits in code. `envInt` helper is fine. |
| `play-shard-worker.js` (73) | Launcher. Durable branch starts `runWorkerHost`; non-durable branch is an older experimental worker with its own `Sim`, weather hooks, fleet-lab and system metrics. | MOVE (durable branch, 3 lines) / DROP (legacy branch, about 60 lines) | Worker launcher | S/n.a. | Legacy branch duplicates worker-runtime and puts weather and fleet lab on a worker (rule 3). Line 27 `sim._free.filter(i=>i%count===shard)` is a hack to keep projectile indices apart. |

## 4. Hard-coded numbers

Grouped. "Proposed" is the setting or data-library name. Lines are in `sim.js` unless a file is named.

### 4.1 Content tables (data libraries, not code)
| Where | Value | Proposed |
| :--- | :--- | :--- |
| 119-172 `CLASSES` | 10 classes, about 20 fields each (speed 28-215, turnRadius 90-260, energyMax 58-1600, size 1-3.2, cost 80-170, buildTime 5-10, coneHalf, coneRange, cooldown, shotCost, damage, aoe, projSpeed, projTtl, vsCapital 4.0, gunTurn 3.0) | `library.shipClasses` + `library.weapons` + `library.hulls` |
| 147-157, 162-167 | Turret mounts (angle, traverse pi/4, offsets), battery `{max 300, recharge 5, range 200, rate 15}`, weak points (bridge, engine, vent, hangar with x, y, r) | `library.hulls[].turrets`, `.battery`, `.parts` (damageable parts) |
| 174, 178-183 | Ordnance: missile ttl 4.5 aoe 30 cost 6 vsCap 1.5; rocket ttl 1.6 aoe 24 cost 3; torpedo ttl 6 damage 38.8 aoe 30 cost 6 vsCap 4.0 | `library.ordnance` |
| 186 | Icon scale 1.3 (bomber, heavy, torpedo), 0.8 (interceptor) | `library.shipClasses[].iconScale` (client art, not sim) |
| 190 | Lock ring offset 8.5 (comment says 7) | `lock.ringPadding` |
| 191-192 | Lock grade speed `[1.7,1.7,1.0,0.55]`, grade value `[0,0.5,0.8,1]` | `lock.gradeSpeed`, `lock.gradeValue` |
| 194, 332 | `BUILDABLE`, `FLEET_SHIPS` lists; fallback cost 600 (333) | `library.shipClasses[].buildable`, `.cost` |
| 202-229 | Beat mode lanes, songs, bpm 124/96 | DROP |
| 334-338 | Fleet colours, patterns, name word lists | `library.cosmetics` |

### 4.2 Tunables compiled into the file
| Where | Value | Proposed |
| :--- | :--- | :--- |
| 36-104 | 68 numeric settings with min/max (tickRate 30, arenaRadius 560, momentumDrain 0.0275, crystallizeSec 1.2, lock*, dodge*, missile*, rocket*, torpedo*, gate* etc.) | `settings.combat.*` served at worker start; keep min/max schema |
| 372 | Carrier mode arena 820, spawn 430 | mode settings (Mission service) |
| 374, 376-377 | Stress count 10-1000 default 150; arena `520+30*sqrt(2n)`, spawn `220+8*sqrt(n)` | test-tool settings |
| 396 | Seat limit default 8, range 2-256 | `settings.world.seatLimit` |
| 450, 459, 474 | Block gap 34, slot spread 0.35 rad, carrier offset +260 | spawn-layout settings (Hangar) |
| 486 | Projectile pool 1024 initial | `settings.worker.projectilePoolStart` |
| 488-489 | Grid cell 256 and 64 | `settings.worker.gridCell`, `.gridCellBlast` |
| 270-272 | Grid key packing 32768 / 65536 | derive from a setting `worldHalfCells` |
| 497 | `MAX_PROJECTILES` 65536 | `settings.worker.projectileCap` |
| 668 | APM window 30 s, prior 10 s; 1444 budget cap 2 | `settings.bot.*` |

### 4.3 Magic numbers inside logic
| Where | Value | Proposed |
| :--- | :--- | :--- |
| 349 | Fleet size cap 40; 346 name length 40; 361 tries 60, floor 80 | Hangar settings |
| 729 | Build queue length 5 | `settings.mode.buildQueueMax` |
| 743 | AI build plan list | Bot data |
| 751 | Spawn offset 1.4 hull radii; 764 salvage pickup +14 | mode settings |
| 794 | `beingShotTimer` 1.0 s | `settings.combat.beingShotSec` |
| 862, 870, 881, 899, 937, 859 | Query pad 300; start dir 0.85; slow factor 0.22; bounce 0.999 and 0.995; release penalty 0.72; tie 0.03 rad | `settings.lock.*` |
| 969, 971 | AI launch energy floor 0.25; hold 0.35-1.65 s | Bot settings |
| 992-993, 1188, 1191, 1272 | Torpedo search cone 1.0 rad; capital weight 0.5 and 0.25; AI search radii 600 and 1600 | `settings.weapons.torpedoSearchHalfAngle`, `settings.bot.*` |
| 1024 | Weak point hit pad 6 units | `settings.combat.weakHitPad` |
| 1113 | Retarget window 3 s | `settings.combat.retargetCueSec` |
| 1238 | Reduced tier doubles turn per step | tied to gating setting |
| 1263-1285 | AI station 260, orbit 90, 0.7, 0.35, 0.6 pi | Bot settings |
| 1346 | Reduced tier fires every 2nd tick (`tick & 1`) | `settings.gating.reducedEvery` (also hard-codes "every 4th" in the tooltip at 104) |
| 1549, 1636 | Reinforce every 15 ticks, cap `max(12, n/6)`, slot 34 | test-tool |
| 1576 | Gate field cell `max(128, span/256)` | `settings.gating.cell`, `.maxCells` |
| 1668 | Rounding to 2 and 3 decimals | `settings.wire.precision` (gateway) |
| 1687 | `DR_POS` 2 units, `DR_ANG` 0.05, `DR_KEYFRAME` 30 | `settings.gateway.deadReckoning.*` |
| 1713-1718 | Delta quantisation steps 0.1, 2, 0.05, 0.5, 5 | gateway settings |
| 1796, 1802, 1825 | Pool grow 1024 | client |

### 4.4 Circular files
| Where | Value | Proposed |
| :--- | :--- | :--- |
| `worker-runtime.js:20` | History kept 8 entries | `settings.worker.attemptHistory` (and tie to the recovery stream's 8 slices) |
| `worker-runtime.js:51-54` | Seat range via `SEAT_LIMIT`; seed range 0..0xffffffff | settings (seed is fine) |
| `worker-runtime.js:60` | `human=[true,true]`, `benchmarkNoAutonomy = true`, `profile = true` forced | settings or removed with the team model |
| `clock-worker.js:35` | Keeps slices for `tick - 4` | `settings.worker.sliceRetainTicks` |
| `clock-worker.js:131` | Error detail cut to 300 chars | `settings.worker.errorDetailMax` |
| `tick-config.js:14` | Ack timeout default 2000 ms, range 50-600000 | `settings.tick.ackTimeoutMs` |
| `tick-config.js:18` | First-tick timeout default 30000 ms | `settings.tick.firstAckTimeoutMs` |
| `scale.js:14` | Seat limit default 8, range 2-256 | `settings.world.seatLimit` |
| `scale.js:15` | Worker count default 2, range 1-16 | Coordinator decision from load (rule 13) |
| `runtime-host.js:62` | Request timeout 5000 ms | `settings.host.requestTimeoutMs` |
| `runtime-host.js:63, 76` | Admin and health timeout 500 ms | settings |
| `runtime-host.js:73, 108` | Health wait 30000 ms | settings |
| `runtime-host.js:87` | Recorder respawn throttle 5000 ms | Coordinator setting |
| `runtime-host.js:98` | Recorder send timeout 2000 ms | removed with the Recorder |
| `runtime-host.js:134-135` | Heartbeat stale after 3500 ms | `settings.services.heartbeatStaleMs` |
| `runtime-host.js:111, 76` | Poll sleep 100 ms | settings |
| `play-shard-worker.js:10, 14` | Subject base `play.shard`, NATS URL `localhost:4222` | settings |
| `play-shard-worker.js:24` | Default mode `skirmish`, song `assault`, count 150 | removed with legacy branch |
| `slice-merge.js:32` | Shard rule `pilot % WORKER_COUNT` | Coordinator shard map |

## 5. Built-claims to verify

| Claim | Result from this code |
| :--- | :--- |
| Two-step tick (apply, then calculate) | CONFIRMED. `worker-runtime.js` apply, calculate, finalize with hashes and rollback; `clock-worker.js` drives it from the bus. Inside `sim.step` there is also a THINK/RESOLVE split. |
| Slice swap on the bus | CONFIRMED. `clock-worker.js` publishes `combat.slice.<w>` and reads the other workers' tick N-1 slices. Extra: a second mid-tick `applied` exchange for deployment ghosts that MassDrift does not have. |
| Conductor only starts ticks and collects acks | PARTLY. `clock-conductor.js` is clean, but its host (`runtime-host.js`) spawns and supervises cargo, journal and recorder, and the conductor carries commands and economy to workers. No dead-worker shard handover (a failed tick triggers a restore from the Recorder instead). |
| Workers only simulate ships | REFUTED. `worker-runtime.js` runs deployment, mining and crew (`sortie`) steps and takes an economy input every tick. |
| Ships sharded by player | PARTLY. `shardOwns` defaults to `id % count`; the circular path supplies owners from deployment by pilot (`slice-merge.js:32`). Shards cannot move between workers mid-round (ids are array indices, no remove). |
| Recovery stream, last 8 slices per worker | NOT BUILT. There is an 8-entry attempt history in memory and a checkpoint offered to the Recorder on restore-point ticks only. |
| Inputs flow client to gateway to raw stream to validator to inputs store to worker | NOT BUILT in this code. Commands arrive in the tick message from the conductor (`clock-worker.js:75`). |
| Part damage in battle | PARTIAL, prototype only. Only capital and carrier classes have "weak points" (bridge, engine, vent, hangar), 300 hp each, 2.5x crit, with effects (turret slow and lock cap, speed/turn x0.5, energy bleed 3/s, build speed x0.5). Fighters and all small craft have none. Weak points come from the class row, not from garage parts. Damage to the rest of the hull is one energy number. |
| Energy / shield / hull model | PARTIAL. One energy pool per ship serves as health, ammo and boost (header lines 2-4; `_damage` 793, `_gunnery` 1153, dodge 641). Capital battery recharges friends. NOT BUILT: separate damage shield, crystal shield, reactor/battery parts, energy pack, shield recharge from the pool. Armour only as a `fit.armor` multiplier set from outside. |
| Crystallising | DIFFERENT THING. Code has a 1.2 s "crystallizing" death state, then "crystallized" salvage, optional crystal-formation hazards (count 0, off). The glossary's crystal shield, crystal core and radiation types are NOT in the sim. Radiation is only an asserted string `uniform-matched-v1` in `worker-runtime.js:49` and the host env checks; weather is rejected (line 50), though `weatherHooks` and `u.weather` multipliers exist in `sim.js`. |
| Plane handling (Air, Transition, Ground) | NOT BUILT. The sim is a single 2D arena. Ship states `aboard` and `extracted` exist as strings only (1201, 1669). |
| Crew stations | HOOKS ONLY in this area. `u.fit` fields (`fire`, `lockCap`, `traverse`, `lockRate`, `speed`, `armor`, `battery`, `hangar`) are set from outside (comments say "ops: nobody at a large ship's guns"). The crew logic itself is in `sortie.js` (not in this review) and is called from the worker, which the offload plan wants moved to a Crew service. |
| Interior view / interior world | NOT BUILT here. No interior, conveyors, atmosphere or droids in sim or workers. |
| Deterministic sim | CONFIRMED. Seeded per-ship RNG, ordered intents, `stateHash`, RNG state save and restore. Tests can replay. |
| Update gating (Active/Reduced/Dormant) | CONFIRMED but marked TESTING in code; it is a worker-internal optimisation. |

## 6. Findings beyond the table

1. **Latent bugs.** `sim.js:1270` (`if (v.team === u.team || v.state !== ALIVE) return;` inside the AI target loop) and `sim.js:1302` (`if (Math.abs(rel) > Math.PI / 2) return; // behind us` inside the hazard loop) use `return` where `continue` is meant. They leave the whole `_think` for that ship. Both paths are off in workers today (`benchmarkNoAutonomy = true`), so nothing shows, but they will bite the moment bots or crystal hazards are turned on. Also `_aiTarget` (1180) is unused dead code.
2. **Scale (rule 12).** Each worker holds every ship (ghosts of all peers), builds a frozen frame, grid and gating field over all ships each tick, and receives all other workers' owned ship lists each tick (`clock-worker.js:70`). Work per worker grows with the whole world, not its shard. For thousands of players the ghosts must be limited to ships near the shard (visibility or neighbour service) and gating must be shard-local.
3. **Ship ids are array indices, never reused.** `_spawn` pushes; nothing removes. `shardApplyFrame` throws on id mismatch. "Add ship", "remove ship" and "move shard" from the target design need an id-keyed store (Map) and an explicit remove, or the Coordinator cannot move shards.
4. **Cross-shard hits land one tick late** (claims in tick N, applied in N+1 by the defending worker). That matches the MassDrift idea, but weak-point hits on ghosts use the ghost's last known heading, so the weak-point test can differ by a tick of rotation.
5. **Weather and fit hooks live inside the sim** (`u.weather?.speed`, `weatherHooks.launch/impact/detonation/traverse`, `u.fit?.*` at about 15 places). The offload plan wants these as small change inputs. Keep the multiplier fields, but make them plain per-ship numbers written by input, and remove the hook object from the worker.
6. **Two parallel worker paths** exist (`worker-runtime.js` durable and the legacy branch in `play-shard-worker.js`), plus a `conductor` tick mode and a `clock` tick mode. Deleting the legacy ones removes about 250 lines and a lot of confusion.
7. **Checkpoint/Recorder coupling.** The R3 flag changes worker behaviour (`worker-runtime.js:13, 98, 155`). When the recovery stream replaces the Recorder this simplifies a lot.

## 6a. Reusable pieces worth lifting as is

`mulberry32` (with state save), `Grid`, `_gunnery`, `_guide`, `_detonate` (with the claims idea), `_weakHit`, `_damage`/`_kill`, the shard ownership and ghost/claim mechanism, `_gateByField`, `stateHash`, the apply/calculate/finalize phase machine with hash checks, `clock-conductor.js`, and the heartbeat-with-ms-per-tick idea in `worker-host.js`.

## 7. Summary

Share of code by lines (approximate, by block span; sim.js 1896 + circular/play-shard files 743 = 2639 lines):

| | sim.js | circular + play-shard (743) | Total (2639) |
| :--- | :--- | :--- | :--- |
| KEEP (incl. KEEP adapt) | about 850 (45%) | about 330 (44%): clock-worker 147, clock-conductor 67, worker-host 44, tick-config 34, about 40 of worker-runtime | about 1180 (45%) |
| MOVE | about 780 (41%): content tables 190, network snapshot 210, economy/fleet/rosters/stress/APM/AI about 250, ctor and mode setup about 130 | about 120 (16%): slice-merge 42, play-shard launcher, bits of runtime-host | about 900 (34%) |
| REWRITE | about 100 (5%): ctor, command entry, `human/team` scheme | about 230 (31%): runtime-host 141, worker-runtime about 90, scale 17 | about 330 (13%) |
| DROP (not in design) | about 140 (7%): beat mode about 85, off hazards about 40, dead `_aiTarget` | about 60 (8%): legacy play-shard branch | about 200 (8%) |

Recommendation: **adapt the simulation core, write the surroundings fresh.**
- **Adapt (S to M each):** the ship simulation blocks (`_gunnery`, `_guide`, `_detonate`, weak points, `_damage`, grid, RNG, shard ownership, gating), `clock-worker.js`, `clock-conductor.js`, `worker-host.js`. Together about 1100 to 1200 lines of proven, deterministic code. Writing these fresh would cost an estimated L each and risk losing tuned behaviour (the TTK tuning in the CLASSES comment, lock feel, determinism tests).
- **Extract first (the unblocker):** pull `TUNABLES` and `CLASSES` and ordnance into data libraries and a settings file loaded at start. This is the largest single change for rule 14 and 'content from data', and the sim then runs unchanged against data. Effort M.
- **Write fresh (L):** the worker input path (inputs store read plus change inputs, not tick-message commands), id-keyed ship store with add, remove and move, shard-local ghosts, `runtime-host.js` split into Conductor, Coordinator and ledger services, the gateway packing layer (reuse the dead-reckoning maths from `snapshotDelta`), Hangar/admission, Bot service, Mode/economy service. Port the logic from `_economy`, `_aiTarget`, `apm`, fleet helpers and snapshot code as reference; do not move the code as is.
- **Delete:** beat mode, legacy branch of `play-shard-worker.js`, `conductor` tick mode, stress and fleet code from the worker. Fix the two `return` bugs if the code is kept.
- **Open design points to raise with the owner (rule 10):** (a) whether the lock mini-game stays in the worker (it does as written, 115 lines); (b) whether the sim stays single-plane or planes become a worker field (the glossary needs Air, Transition, Ground, and none of it exists); (c) the single energy pool versus the glossary's damage shield, crystal shield and reactor model, which is a sim change and so needs an owner decision; (d) part damage from garage parts instead of class-row weak points.
