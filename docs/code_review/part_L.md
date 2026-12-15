> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Code review part L: server core

Reviewer: read-only pass, 2026-12-11. Game root `mini_mmo/Amann_Mini_MMO_V1/prototypes` (paths below are relative to `02-combat/` unless shown). Judged against `CORE_RULES.md`, the service map, reference architecture section 0 and work order sections 1-8.

Path notes: `protocol.js`, `intake.js`, `service-beat.js`, `harness-service.js`, `lobby-store.js`, `storage-guard.js` live in `02-combat/circular/`, as do `coordinator.js`, `clock-conductor.js`, `tick-config.js`, `scale.js` and `settle-config.js` (read as direct dependencies). `bus-nats.js` is `prototypes/shared/bus-nats.js`. The gateway file is `02-combat/gateway.js` (28 lines) plus `startGateway()` inside `server.js`. Line counts are of long, dense lines, so they understate the real weight.

**Naming trap:** `circular/coordinator.js` is NOT the MassDrift coordinator. It is the conductor's durable tick engine (SQLite world, command queue, value path, recovery). The real coordinator role (start service copies, place shards) does not exist in code. `ops/supervisor.js` is the nearest thing.

---

## 1. The conductor today: its jobs and where each goes

The "conductor" is `play-shard-conductor.js` (the loop) plus `circular/coordinator.js` (the engine) plus `circular/runtime-host.js` (child processes), plus `circular/clock-conductor.js` (bus side in clock mode). Core rule 1 allows three jobs. Count found: 13.

| # | Current job | Where (file:line) | Target service |
|---|---|---|---|
| 1 | Start each tick, collect every worker's apply/calculate ack | clock-conductor.js:46-60, coordinator.js:561-610, play-shard-conductor.js:233-246 | STAYS in conductor (job 1 of 3) |
| 2 | Time out a silent worker | clock-conductor.js:41 (throws CLOCK_ACK_TIMEOUT) | STAYS, but must hand shards to another worker, not fail the tick (see 4) |
| 3 | Give a dead worker's shards to another worker | NOT BUILT. Any failure sets `durableNeedsRecovery` (play-shard-conductor.js:155,226) and restores the whole world | STAYS in conductor (job 3 of 3), to be written |
| 4 | Pace the tick against an absolute timeline | play-shard-conductor.js:20-31, 225, 277 | STAYS (it is "start each tick") |
| 5 | Merge worker frames and publish `state.full` (non-clock mode) | play-shard-conductor.js:250-261, 208 | Gateways (they already do this in clock mode, server.js:382-438) |
| 6 | Spawn and respawn worker processes, cargo, journal, recorder | play-shard-conductor.js:148-162; runtime-host.js:56-80 | Coordinator service |
| 7 | Place shards on workers (`id%WORKER_COUNT`, `pilot%WORKER_COUNT`) | deployment.js:15,21,28; play-shard-conductor.js:231,238 | Coordinator service |
| 8 | Take player commands (`cmd.*`), rate-limit, queue in SQLite, bind to a tick, put on the tick message | play-shard-conductor.js:113-126; coordinator.js:399-408, 575-585; intake.js | Gateway (rate limit), raw-inputs stream, validators, inputs store |
| 9 | Hold seats, release crew when a seat leaves | play-shard-conductor.js:101,113-117 | Admission service (hangar/admission, work order section 4) |
| 10 | Restore-point recovery: restore every worker from the recorder | coordinator.js:165-209; play-shard-conductor.js:182-192 | Recovery stream (8 slices per worker) read by the worker that takes over; trigger stays with conductor |
| 11 | Value path: journal, cargo, mining tally, value queue | coordinator.js:234-398 (about 160 lines) | Value services (mining, cargo, money) on the hot log |
| 12 | World settings, restart, tune, speed, pause (`ctl`) | play-shard-conductor.js:73-100, 127-137 | Admission/session service plus settings service |
| 13 | Weather world setup and `wx.clock` | play-shard-conductor.js:50-65, 207, 230 | Weather service (reads tick number from the tick subject) |
| 14 | Storage guard pause | play-shard-conductor.js:45, 193 | Own monitor service; pause is requested from conductor by message |
| 15 | Perf report plus service table (`sim.perf`) | play-shard-conductor.js:170-221; runtime-host.js:81 | Monitor service (consumes heartbeats) |
| 16 | Checkpoint and frame validation | coordinator.js:101-136 | Verifier service (work order section 3, "ours") |

Rows 2, 3 and 4 are the only legitimate conductor work. Everything else (13 of 16 rows) must leave.

---

## 2. Per-file review

Verdicts: KEEP fits the target. MOVE logic fine, wrong place. REWRITE breaks a core rule. Effort is S/M/L to adapt, then S/M/L to write fresh (adapt / fresh).

### 2.1 `server.js` (777 lines)

| Unit | What it does | Verdict | Target | Effort | Note |
|---|---|---|---|---|---|
| `startSimService` (70-256) | Original single-process sim at 30 Hz, steps, snapshots, weather client | REWRITE | none (superseded by workers) | delete | Rule 3 and 13. Whole simulation inside the gateway file. Keep only as the offline preview path. |
| `startWeatherService` (263-285) | Weather agent plus keyframe log on the bus | MOVE | Weather service (already has `weather-service.js`) | S / S | Logic fine. Duplicates `weather-service.js`. |
| `startGateway` core: `write`/`send`/`broadcast` with gzip SSE (304-310, 625-636) | Per-client fan-out | KEEP | Gateway | S / M | Good basis for the many-copies gateway. JSON text, not bit-packed (fan-out later). |
| `hello`, `lobby`, `leave`, `takeSeat` (311-322, 470-488) | Seat table kept in the gateway process | REWRITE | Admission service plus gateway | M / M | Rules 6, 13. `seats` array (292) is local, so two gateway copies both hand out seat 0. `circular.seats.get` (294) gets one reply from whichever answers first. Roster is capped at `MAX_SEATS`. |
| Slice merge in clock mode (382-438) | Gateway collects `combat.slice.*`, merges, sends frame | KEEP/MOVE | Gateway, with the merge as a shared helper | M / M | Matches "gateways read slices". Hard-codes `WORKER_COUNT` slices per tick and drops a tick after 250 ms. Cannot cope with shards moving between workers. |
| `onFrame` plus `PrivateView.split` (361-374) | Sends full snapshot to all, private interior per seat | MOVE | Visibility service plus gateway | M / L | Every client gets the whole world: no visibility filtering (service map says shelved). Fails scale at thousands. |
| `route()` (492-547) | Validates and rewrites client commands, publishes `cmd.<seat>` or `ctl` | REWRITE | Gateway publishes raw to raw-inputs stream; validator service checks | M / M | Rule 6. Gateway is doing validator work, and the per-command whitelist is code. Any client can also publish `ctl` (restart, tune, speed) at 545. |
| `/perf-cmd`, `/events`, `/cmd`, static files (551-735) | HTTP surface | KEEP | Gateway | S | Fine, but `/perf-cmd` and `ctl` let any player restart the world. |
| `/local-weather-timing`, `/fleet-lab-live`, `/component-history` (551-563, 646-723) | Feature endpoints inside the gateway | MOVE | Weather timing, fleet-lab and cargo-read services behind a generic request route | M / M | Rule 8: features are services. Bound to slot `[0,1]` and `cargo-1` (see hard-coded list). |
| `planetWx` started in gateway (319) | Planet weather runs inside every gateway copy | REWRITE | Weather service | S / S | N gateway copies would run N weather sims. Violates rule 4 and 16 intent. |
| Perf aggregation `sim.perf` (443-468) | Adds network stats to perf and broadcasts | MOVE | Monitor service | S / M | Reasonable, wrong home. |
| `createServer` (746-754) | Wires sim, weather, gateway in one process | REWRITE | none | S | Only exists for the LAN preview. |

### 2.2 `play-shard-conductor.js` (279 lines)

| Unit | What it does | Verdict | Target | Effort | Note |
|---|---|---|---|---|---|
| `pace()` (20-31) | Absolute-timeline tick pacing, resets after N late ticks | KEEP | Conductor | S / S | Good. Make `PACE_MAX_BEHIND` and tick ms settings with wider range. |
| `awaitPhase` / ack maps (138-147) | Collect "applied" and "calculated" acks per tick | KEEP | Conductor | M / M | Right job. Counts `shards` (fixed list) and aborts after 5000 ms. Needs: unknown worker set, timeout then reassign. |
| `spawnCombat`, `ensureDurableWorkers`, `combatChildren` (148-162) | Spawns worker child processes | MOVE | Coordinator | M / M | Rule 1 and 2. Array of 2. |
| Weather world setup (50-65, 207, 229-230) | Builds world, announces, drives `wx.clock` | MOVE | Weather service | S / S | Conductor must not know weather. |
| `applyResets`, `ctl` handler (73-100, 127-137) | Restart, tune, speed, pause, AI toggle | MOVE | Session/settings service | M / M | `pause` and `speed` are legitimate commands to the conductor (as a message), but state like `mode`, `song`, `count`, `dropSeats` is not. |
| `seat.*`, `cmd.*` handlers, intake limits (113-126) | Seats and commands into conductor | MOVE | Admission, gateway, validators, inputs store | L / L | Rules 6 and 9. |
| Recovery block (182-192, 226) | Pause, restore whole world, retry | REWRITE | Conductor reassign plus recovery stream | L / L | Rules 1 and 5. Whole world stops. Restore point is up to about 1 s old. Not shard-level. |
| Durable stepping branch (195-227) | Calls `coordinator.step`, publishes frame, perf | MOVE | Split: tick (KEEP), perf (monitor), frame (gateway) | M / M | Mixed concerns in one 30-line block. |
| Legacy merge loop (229-277) | Old non-durable apply/calculate, merge, `state.full` | REWRITE | none | delete | `frames[1]`, `h.target%shards`, `ghosts` filter by id%shards (231-259): hard-wired to 2. Conductor carries world state (`global`, `deferred`). |
| `storageGuard` use (45, 193) | Pause game when disk low | MOVE | Monitor service | S / S | |
| Heartbeat (168-172) | Conductor heartbeat | KEEP | Conductor | S | |

### 2.3 `circular/coordinator.js` (661 lines)

| Unit | What it does | Verdict | Target | Effort | Note |
|---|---|---|---|---|---|
| SQLite `world`, `authority`, `proposals`, `physics_commands` tables (44-51) | Durable world, fencing epoch, proposals, command queue | REWRITE | JetStream recovery stream plus inputs store | L / L | Rules 6, 7. Disk database inside the tick owner. `synchronous=FULL`. |
| `validateCheckpoints`, `checkCalculated`, `phase` (101-153) | Re-checks restored checkpoints and frames | MOVE | Verifier service | M / M | Work order section 3 verifier. Currently inline. |
| `recover()` (165-209) | Epoch bump, journal recovery, restore every worker | REWRITE | Conductor reassign; worker loads recovery stream | L / L | Core rule 5 mechanism not implemented. Epoch fencing idea (fresh authority number ignores old traffic) is worth keeping. |
| `start()` (210-229) | Builds world from settings | MOVE | Admission service | M / M | |
| Value path: `commitTx`, `valueTickEach`, `addToTally`, `settleTally`, `processValueItem`, `drainValue`, `enqueueValue`, `haltValue`, `valueStats` (234-398) | Journal and cargo transactions, mining tally, serial value queue | MOVE | Mining, cargo, money services plus hot log | L / L | Rules 8 and 15. Frozen stopgap per service map. Tally and queue logic is reusable for the mining service. |
| `enqueue` / buffered intake (72-78, 399-408) | Queue commands, bounded buffer, durable econ commands | REWRITE | Raw-inputs stream plus validators | M / M | Rule 6. Cap 4096 hard-coded. |
| `stepOld`, `stepR3` (414-560) | Two older tick modes | REWRITE | none | delete | Dead modes behind `AMANN_RECORDER`. |
| `stepClock` (561-640) | Publish tick, await acks, read slices, build proposal, value, recorder | MOVE | Split: tick start/collect (conductor), the rest elsewhere | L / L | The bus-side core is about 30 lines of 80. |
| `maintenance`, proposal ring, WAL flush (52-96) | Idle housekeeping of the SQLite file | REWRITE | none (goes with the database) | delete | |
| Detail timing hook (26-34) | Monkey-patches zlib/v8 to time restores | REWRITE | none | S | Patches built-ins. Remove with the checkpoint path. |

### 2.4 `circular/protocol.js` (223 lines)

| Unit | What it does | Verdict | Target | Effort | Note |
|---|---|---|---|---|---|
| `assert`, `id`, `integer`, `exact`, `canonical`, `hash`, `digest`, `ok`, `fail` | Strict schema checks and canonical hashing | KEEP | Shared library | S / M | Good, reusable for validators. `hid` prefix list fixed (56): make registrable. |
| `authenticate`, `serve`, `send`, `validateTrust` (136-171) | Token-authenticated request/reply over the bus | KEEP/MOVE | Shared library | M / M | Roles hard-coded: gateway, conductor, supervisor, cargo, consumer (141). Request/reply, not JetStream. Per-sender static token file. |
| `validateTxn`, `effectKeys`, `priority`, `validateDecision` (67-135) | Value transaction schema (mine, sell, dock, extract...) | MOVE | Value services | M / L | Game verbs baked into the protocol. Each service should own its own schema. |
| `fragmentTxn`, `createAssembler` (172-221) | Chunk and reassemble large transactions | MOVE | Value services | S / M | Single global `buffer` (183): one transaction in flight. |

### 2.5 `circular/intake.js` (45 lines)

| Unit | What it does | Verdict | Target | Effort | Note |
|---|---|---|---|---|---|
| `ECONOMIC` set, `isEconomic` | Hard-coded list of 25 command types | MOVE | Validator service data table | S / S | Rule 14: list is code. |
| `createBucketSet`, `createIntakeLimits` | Token bucket per seat, notify once a second | KEEP | Gateway (first line) and validators | S / S | Clean, tested, settings already env. State is in memory per process, so with N gateways each keeps its own bucket (acceptable). |

### 2.6 `circular/service-beat.js` (51 lines)

| Unit | What it does | Verdict | Target | Effort | Note |
|---|---|---|---|---|---|
| `startHeartbeat` | 1/s heartbeat: pid, cpu, rss, last tick, ms per tick | KEEP | Every service | S / S | Missing queue depth and messages per second (rule 12). |
| `createServiceTable` | Collects heartbeats, flags stale | MOVE | Monitor service | S / S | Currently owned by the conductor (runtime-host.js:81). `ROLE_ORDER` fixed list (9). Key is `role.n`; the gateway always uses `n:0` (gateway.js:14), so copies collide. |

### 2.7 `circular/harness-service.js` (34 lines), `lobby-store.js` (7), `storage-guard.js` (9), `contracts.js` (13)

| Unit | What it does | Verdict | Target | Effort | Note |
|---|---|---|---|---|---|
| `attachHarnessCargo`, `attachHarnessJournal` | Bind cargo/journal handlers to authenticated bus subjects | MOVE | Cargo and money services | S / S | Subjects name partition `cargo-1`, sender role `conductor` (the conductor is wired in as the cargo client: rule 1). |
| `createLobbyStore` | Persist a closed lobby (members, roster, ready) in a file | REWRITE | Admission service | M / M | Requires every member `ready` and a fixed roster (line 5). Owner chose an open roster (work order 13i). |
| `createStorageGuard` | Pause below free-disk reserve, with hysteresis | KEEP | Monitor service | S / S | Fine. Reserve and poll already parameters. |
| `validateGrant` (contracts.js) | Schema for a mining grant | MOVE | Mining service | S / S | Out of scope, noted. |

### 2.8 `massdrift-conductor.js` (95), `live-shard-conductor.js` (79)

| Unit | What it does | Verdict | Target | Effort | Note |
|---|---|---|---|---|---|
| Whole files | Benchmark harnesses: two child workers, apply/calculate barriers, timing report | KEEP as bench tools; REWRITE as product | Bench tooling | S / M | Honest about their limits in the report (no JetStream, no recovery). `live-shard-conductor.js:14` refuses any `SHARDS` other than 2, `massdrift-conductor.js:9` fixes `shards=2`. Do not extend; the ack-barrier pattern is the only thing to carry over. |

### 2.9 `persistent-server.js` (84 lines)

| Unit | What it does | Verdict | Target | Effort | Note |
|---|---|---|---|---|---|
| Whole file | Loopback HTTP host over SQLite inventory, missions, combat module, 8 s sortie timer | REWRITE | Garage, cargo, hangar services | L / L | Not on the bus. Cookie profile, loopback only, own database, own timer (74). Separate integration preview, not part of MassDrift flow. |

### 2.10 `gateway.js` (28 lines)

| Unit | What it does | Verdict | Target | Effort | Note |
|---|---|---|---|---|---|
| Whole file | Standalone gateway process: connect NATS, run `startGateway`, port 8080 | KEEP | Gateway | S / S | Right shape for many copies, but seat state, planetWx and heartbeat `n:0` block running more than one. The only gateway file found (grep also hits `circular/journal.js`, `shared/bus.js`, inventory service, tests; none is a second gateway). |

### 2.11 `ops/supervisor.js` (127 lines)

| Unit | What it does | Verdict | Target | Effort | Note |
|---|---|---|---|---|---|
| `Supervisor.start/stop`, `launchPreset` | Spawns named processes from a catalog, health checks NATS/port | MOVE | Coordinator service (spawn part) | M / M | Local `child_process` on one machine, started by hand from a UI. Target coordinator must start copies on any machine, from settings, on request. Presets `sharded`, `single` (107) are code. `exclusive` flag stops two combat modes. |
| `checkNats`, `checkPort`, `checkGateway` | Health probes | KEEP | Coordinator / monitor | S / S | |
| Log ring (41) | Last 150 lines | KEEP | Monitor | S | |

### 2.12 `shared/bus-nats.js` (74 lines)

| Unit | What it does | Verdict | Target | Effort | Note |
|---|---|---|---|---|---|
| `connectBus` publish/subscribe/request, metrics, prefix | NATS core wrapper, JSON, byte and message counters | KEEP | Every service | S / S | Good base and already counts messages/sec. Missing: JetStream (streams, durable pull consumers, key-value, message-id dedupe), queue groups for competing consumers (validators, gateways), request timeout default 2000 hard-coded. Needed for rules 7 and 15. |

### 2.13 Related files read (outside the list)

| File | Verdict | Note |
|---|---|---|
| `circular/clock-conductor.js` (67) | KEEP | Closest thing to the target conductor: publishes tick, collects acks and slices. Needs: worker set from a registry, dead-worker reassign, no auth payload on the tick path. |
| `circular/tick-config.js` (34) | KEEP subjects and timeouts; REWRITE mode switch | `AMANN_TICK=conductor|clock` should disappear; clock is the target. |
| `circular/scale.js` (17) | KEEP | Right idea (settings). Defaults and ceilings are the problem (see below). |
| `circular/settle-config.js` (25) | MOVE | Mining settle. Belongs to mining service. |
| `circular/deployment.js:15,21,28` | REWRITE | Ship-to-worker assignment by `pilot % WORKER_COUNT`, fixed per round: the opposite of movable shards. |

---

## 3. Hard-coded numbers

Format: file:line | value | proposed setting name. "env" means an environment variable exists already but range or default is baked in.

**Worker, shard, seat, player counts**
- circular/scale.js:14 | seats default 8, min 2, max 256 | `seats.max` (no ceiling in code; default from registry)
- circular/scale.js:15 | workers default 2, range 1-16 | `workers.min`, `workers.max`; worker count must be live (coordinator-driven), not read once at start
- server.js:80 | `new Array(8)` seated (ignores `SEAT_LIMIT`) | remove; use registry
- server.js:81, 136, 243 | two teams `[false,false]`, `seat & 1` = team, teams `[0,1]` | `teams.count`
- server.js:67, play-shard-conductor.js:101 | `Math.max(2, ...)` minimum seats | `seats.min`
- play-shard-conductor.js:15 | warn unless exactly 2 workers | delete
- play-shard-conductor.js:148 | `combatChildren=Array(2)` | delete (coordinator owns it)
- play-shard-conductor.js:259 | `frames[1]` events (assumes worker 1 exists) | merge across all workers
- play-shard-conductor.js:231, 238 | `target % shards`, `id % shards` | shard map from coordinator
- circular/deployment.js:15,21,28 | `id % WORKER_COUNT`, `pilot % WORKER_COUNT` | `shards.placement` table
- circular/coordinator.js:102, 108, 113, 119 | checkpoints length, cursor count, projectile owner `i % WORKER_COUNT` all equal worker count | shard id, not worker count
- circular/recorder.js:20,22,26 | same cursor count rule | same
- live-shard-conductor.js:8,14 | `SHARDS` default 2 and enforced `!==2`; ships 20-2000, even only; ticks 2-3600 | `bench.shards`, `bench.ships.max`
- massdrift-conductor.js:9,16 | `shards=2`; ships 20-2000, ticks 12-3600, tick ms 16-2000 | same
- server.js:712-713 | salvage slot `randomInt(2)`, `[0,1]` | `fleetlab.slots`
- server.js:76, 173; play-shard-conductor.js:18, 48 | ships per side 150 default, 10-1000 | `world.ships.default`, `world.ships.max`
- circular/deployment.js (rooksPerPilot:3, play-shard-conductor.js:86) | 3 rooks per pilot | `deploy.rooksPerPilot`
- supervisor.js:107 | presets `sharded` = nats, gateway, shards | `launch.presets` file
- supervisor.js:60 | `AMANN_BIND=127.0.0.1`, `WEATHER=external` forced | `launch.env`

**Tick, pace, timeouts**
- play-shard-conductor.js:16 | tick 75 ms default, clamp 50-400 | `tick.ms`, `tick.ms.min`, `tick.ms.max`
- play-shard-conductor.js:24 | pace max behind 3, range 0-20 | `tick.pace.maxBehind`
- play-shard-conductor.js:132, server.js:158 | speed 0.1-2 (default 0.5 in server.js:79) | `tick.speed.min/max/default`
- play-shard-conductor.js:146 | phase wait 5000 ms (differs from `tick-config` 2000) | `tick.ack.timeoutMs`
- circular/tick-config.js:14 | ack timeout 2000, range 50-600000 | `tick.ack.timeoutMs`
- circular/tick-config.js:18 | first tick timeout 30000 | `tick.ack.firstTimeoutMs`
- play-shard-conductor.js:160, 166 | 50 x 100 ms and 70 x 100 ms worker-ready wait | `start.workerReadyMs`
- play-shard-conductor.js:191 | recovery retry 500 ms | `recovery.retryMs`
- play-shard-conductor.js:207, 230 | weather clock stale 1800 ms | `weather.clock.staleMs`
- play-shard-conductor.js:54 | weather announce 2000 ms | `weather.announce.ms`
- play-shard-conductor.js:212, 269 | perf report 500 ms | `monitor.perf.reportMs`
- server.js:34 | snapshot Hz default 30, clamp 10-60 | `gateway.snapshot.hz` + min/max
- server.js:60-61 | weather lead 2, 3 battle ticks per weather tick | `weather.lead`, `weather.ticksPerStep`
- server.js:207, 252 | perf 500 ms | as above
- server.js:213, 219, 227 | dt cap 0.25 s, max 8 catch-up steps | `sim.catchup.maxSteps` (legacy)
- server.js:385 | wait for slices 250 ms; first economy 2000 ms | `gateway.slice.waitMs`, `gateway.economy.holdMs`
- server.js:336, 615, 663 | 1000 ms settings poll, 1000 ms and 500 ms request timeouts | `gateway.rpc.timeoutMs`
- server.js:738 | SSE ping 15000 ms | `gateway.ping.ms`
- server.js:631 | gzip level 4 | `gateway.gzip.level`
- circular/settle-config.js:17-18 | value queue max 600, abandon 3000 ms | `value.queue.max`, `value.abandonMs`
- circular/service-beat.js:10, 14 | stale 3000 ms, beat 1000 ms | `monitor.beat.ms`, `monitor.stale.ms`
- circular/protocol.js:169, 195 | request timeout 2000, assembler expiry 30000 ms | `rpc.timeoutMs`, `value.assemble.expiryMs`
- bus-nats.js:67 | request timeout 2000 | `bus.request.timeoutMs`
- massdrift-conductor.js:10,35 / live-shard-conductor.js:43 | 400 ms, 12000 ms | bench settings
- supervisor.js:7,16,30,41,115 | probe timeouts 650/850/750 ms, log 150, NATS start 20 x 150 ms | `ops.probe.timeoutMs`, `ops.log.lines`
- persistent-server.js:74 | sortie timer 8000/30 ms, advance 8 | `sortie.step.ms`

**Limits, sizes, caps, rates**
- circular/intake.js:26-29 | 60/s burst 120; econ 3/s burst 6 | `intake.move.rate/burst`, `intake.econ.rate/burst` (env exists; keep)
- circular/intake.js:82-84 | 25 "economic" command names | validator table `commands.economic`
- circular/intake.js:34 (notify) | 1000 ms | `intake.notifyMs`
- circular/coordinator.js:40 | max pending commands 4096 | `inputs.pending.max`
- circular/coordinator.js:21-22 | frame check every 100 ticks | `verify.frame.everyTicks`
- circular/coordinator.js:55 | WAL autocheckpoint 4000, journal 67108864 | goes away with SQLite
- circular/coordinator.js:82 | proposal ring minimum 2 | `recovery.slices.keep` (target: 8 per worker)
- circular/protocol.js:12 | id regex 1-128 chars | `ids.maxLength`
- circular/protocol.js:95, 115 | effects 128 per tx, manifest 16 | value service settings
- circular/protocol.js:172-177, 190 | chunk 32768, 256 chunks, 8 MiB, base64 43692 | `value.tx.chunkBytes/maxChunks/maxBytes`
- circular/protocol.js:31, 37 | memo of 8 strings over 4096 chars | internal tuning
- circular/protocol.js:142 | token at least 32 bytes | `auth.token.minBytes`
- server.js:600, 677 | request body 512 bytes; 707: 8192; 727: 4096 | `gateway.body.maxBytes` per route
- server.js:498-531 | name 64, uid 32, mode 8, seat 16 chars; rotations `[0,90,180,270]` | validator schemas (data)
- server.js:558 | cargo partition `cargo-1`, sender `G`, 2000 ms | service discovery
- server.js:319 | planet seed 42 | `weather.seed`
- circular/harness-service.js:5 | default partition `cargo-1` | `cargo.partition`
- circular/storage-guard.js:11 | poll 1000 ms, hysteresis 128 MiB | `storage.pollMs`, `storage.hysteresisBytes`
- play-shard-conductor.js:45 | reserve 2147483648 | `storage.reserveBytes` (env exists)
- persistent-server.js:19, 46, 79 | hold capacity 72, body 65536, port 8092, cookie 1 year | `hangar.hold.capacity`, `http.body.maxBytes`
- circular/lobby-store.js:5 | file version 1, sha256 hex 64 | schema constant (fine)
- circular/service-beat.js:9 | fixed role list | open registry

---

## 4. Built-claims to verify

| Claim in design docs | What the code shows | Result |
|---|---|---|
| Service map: conductor "does about 9 jobs" | 13 jobs found in table 1 (16 rows, 3 legitimate) | Confirmed, understated |
| Service map: coordinator "None; the conductor starts processes" | play-shard-conductor.js:148-162 and runtime-host.js:56-80 spawn children. `circular/coordinator.js` is misnamed | Confirmed |
| Service map: "exactly 2-worker restore limit" | Not a single check. Ties: `WORKER_COUNT` is baked into checkpoint cursors (coordinator.js:108,113,119; recorder.js:20-26), ship ownership (deployment.js), `frames[1]` (play-shard-conductor.js:259), slot `[0,1]` (server.js:713), live/massdrift conductors. scale.js:6 says "only 2 has been run" | Confirmed, and wider than one limit |
| "Reassign a dead worker's shards" is not built | Silence of a worker fails the tick (clock-conductor.js:41), world restored from recorder (coordinator.js:165-209) | Confirmed not built |
| Service map: "One gateway; merges slices" | `startGateway` merges only in clock mode (server.js:382). In conductor mode the conductor merges | Confirmed, with the mode caveat |
| "Run several gateway copies" is a simple change | Not so: seats are gateway-local (server.js:292), `circular.seats.get` takes the first reply, `planetWx` runs per gateway (319), heartbeat `n:0` (gateway.js:14), settings are polled from one conductor | Refuted as stated. Needs admission service first |
| "Validators: none; conductor takes and checks commands" | Also true of gateway: `route()` (server.js:492-547) validates and re-shapes. Rate limit sits in both gateway and conductor | Confirmed, plus gateway does validation (rule 6 breach) |
| "Inputs store / raw-inputs stream not built" | No JetStream anywhere in code. bus-nats.js has core NATS only. Only mentions are in "limitations" text of the two bench files | Confirmed |
| "Recovery stream: Recorder process with its own database" | `recorder.js`, `recorder-worker.js`, restore from `recorder.sqlite` (coordinator.js:183). Restore point about 1 s old | Confirmed |
| Hot log with dedupe by message id | Not present. Dedupe today is hash-derived `effectId`/`txId` in the journal (`hid`, protocol.js:55-59, 103) | Confirmed not built. The hash id scheme could feed a JetStream message id |
| "Services table and monitor: every service reports its load" | Heartbeat has cpu, rss, ms per tick; no queue depth, no messages/sec in `service-beat`. `bus-nats.js` counts messages but does not put them in the beat | Partly built |
| "Weather service: keep, one service" | `weather-service.js` exists, but the conductor sets up the weather world and clock (play-shard-conductor.js:50-65,207) and every gateway runs planet weather (server.js:319) | Partly built, with leaks |
| "Tick stays 75 ms" | Default 75, clamp 50-400 (play-shard-conductor.js:16). The legacy sim runs 30 Hz (server.js) | Confirmed for the shard path |
| "Roster open, no closed lobby" | `lobby-store.js` and `circular-lobby.js` (`seatFor`, capacity) still model a closed ready-up roster | Code is still the closed version |
| "Money tracked from start via hot log" | Value path is SQLite journal plus cargo store on request/reply, run through the conductor tick queue | Not built as designed |
| "Build 66 has not been run yet" | Not testable by reading | Unverified |
| `AMANN_TICK=clock` as the end state | Present and matches the design most closely (conductor publishes tick, workers swap slices, gateway merges). It still needs `CIRCULAR_DURABLE=1` and `AMANN_RECORDER=on` (tick-config.js:46-48) | Confirmed, with heavy prerequisites |
| One conductor | `conductor.lock` file (runtime-host.js:33-45) enforces one conductor per data directory on one machine | Confirmed, but local-file lock only (no standby) |

---

## 5. Summary

### Share of code by verdict (about 2,716 lines across the 19 files read, long lines)

| Verdict | Lines | Share |
|---|---|---|
| KEEP | about 650 | 24% |
| MOVE | about 1,050 | 39% |
| REWRITE | about 1,015 | 37% |

KEEP is mostly: `bus-nats.js`, `clock-conductor.js`, `pace()` and ack barrier, `protocol.js` base helpers, `intake.js` buckets, heartbeat, storage guard, `gateway.js`, `scale.js`, SSE write path. MOVE is mostly the value path (about 250 lines of coordinator.js), weather, feature endpoints, seat and admission logic, perf aggregation, the supervisor spawner. REWRITE is the SQLite world and command queue, whole-world recovery, the in-process sim in `server.js`, `route()`, the legacy merge loop, `persistent-server.js`, the closed lobby store and the fixed-shard placement.

### Recommendation: do not adapt this server core as a whole; write the conductor, coordinator, validators and input path fresh, and lift the small good parts.

Reasons:
1. **The conductor cannot be pruned into shape.** 13 of 16 jobs are tangled in one loop (`play-shard-conductor.js`) and one engine (`coordinator.js`) through shared state (`world`, `busy`, `ready`, `valueQueue`). Removing the jobs one at a time breaks `step`, `recover` and the proposal format, because all share the SQLite file.
2. **The central mechanism is missing.** Shard-level handover (conductor hands a dead worker's shards on; the new worker loads from recovery stream plus inputs store) does not exist. Recovery is whole-world and tied to the worker count baked into checkpoints and ship ownership. This is the part rules 1 and 5 depend on, and nothing exists to adapt.
3. **No JetStream at all.** The raw-inputs stream, validators, inputs store, recovery stream and hot log are all new. The inputs path (client to gateway to stream to validator) replaces what `route()`, the conductor's `cmd.*` and the SQLite queue do today.
4. **The gateway cannot run as copies yet** (local seat table, per-copy weather, `n:0`, single settings source), so it needs an admission service first, then small changes.
5. **What to carry over (adapt, about 25% of lines):** `bus-nats.js` (add JetStream and queue groups), `clock-conductor.js` (conductor tick and ack core), `pace()`, `protocol.js` helpers and auth, `intake.js` buckets, `service-beat.js` (add queue depth and messages/sec, move table to a monitor), `storage-guard.js`, the gateway SSE/gzip/merge code, the supervisor's process spawning and health probes (as the coordinator's first backend), the epoch-fencing idea, and the mining tally and value-queue logic (for the mining service).
6. **Suggested order:** (a) JetStream in `bus-nats.js`; (b) a settings registry so counts, timeouts and limits stop being constants; (c) fresh conductor (tick, collect, reassign) from `clock-conductor.js`; (d) fresh coordinator on the supervisor spawn code; (e) admission service and seat table out of the gateway; (f) raw-inputs stream plus validators; (g) recovery stream replacing the recorder; (h) value services on the hot log.

Items for the owner: the `circular/coordinator.js` name should change so it is not confused with the MassDrift coordinator; the `ctl` subject (restart, tune, speed) is open to every connected player through the gateway (server.js:545); gateway `route()` rewrites commands in code, which conflicts with rules 4, 6 and 14.
