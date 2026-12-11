# Settings inventory: hard-coded numbers in the game code (2026-12-11)

Master settings list draft. Read-only pass: nothing was run, edited, committed or deleted.

Game root: `mini_mmo/Amann_Mini_MMO_V1/prototypes/`. File paths in the tables are relative to that root (for example `02-combat/server.js:31`).

## Method and legend

- Starting points: `docs/CODE_REUSE_MAP_2026-12-11.md` section 5, and `docs/code_review/part_K.md` to `part_O.md` (their hard-coded tables).
- Verification tag in the Notes column:
  - `[V]` = line and value re-checked by grep or read in this pass.
  - `[R K]` ... `[R O]` = taken from that review part's table; line not re-read here.
- Excluded: `node_modules/`, `third-party/`, `*.min.js`, `*.test.js`, `docs/`, `egm-notes/`, JSON data packs, trivial math (0, 1, -1, halving/doubling, 0.5 in averages, index 0, Math constants, styling hex colours, pixel sizes in pure CSS layout).
- Setting names are dot.case. `WX_*`, `AMANN_*` and `PLAY_*` env names are noted where a value is already env-driven.
- "Duplicated" means the same number, or the same env var, appears in more than one file.

## Headline findings

1. **The weather clocks disagree.** Planetary band weather: server `planet-weather.js` sends one map per 11.5 s with a lead of 1, while the browser preview `bands-worker.js` uses a lead of 2. `WX_PER_TICK = 3` appears in three files. See the weather section.
2. **`PLAY_TICK_MS` has two clamps.** `play-shard-conductor.js:16` clamps 50 to 400 ms. `circular/recorder-config.js:15` reads the same env var with a clamp of 10 to 1000. The recorder restore cadence is derived from it.
3. **The sim tunables are duplicated across prototypes with different defaults.** `02-combat/sim.js`, `05-extraction/sim.js` and `01-juggle/sim.js` each carry their own copy, e.g. `momentumDrain` 0.0275 / 0.055 / 0.065 and `arenaRadius` 560 / 560 / 480. The list is in the duplicates section.
4. **Duplicated defaults with no shared source:** `fleetDeploySec` 20 (`sim.js:100` and `combat.html:303`), `WX_PER_TICK` 3 (`server.js:60`, `combat.html:578`, `play-shard-conductor.js:207`, `geographic-weather.js:47`), and planet seed 42 (`server.js:319`) against sim seed 4242 (`play-shard-conductor.js:48`).
5. **The sim loop is paced by the snapshot rate.** `server.js:252` sets the loop interval to `1000 / SNAP_HZ`, so changing the delivery rate also changes the simulation pace. Probably should be a separate `sim.tickRate` read.
6. **Seat and team counts are baked in.** `new Array(8)`, `[false,false]`, `seat & 1` and "exactly 2 workers" checks appear in at least 6 files.

<!--TOTALS-->

---

## Area 1: Server core, conductor, coordinator

| file:line | current value | what it controls | suggested setting | suggested default | notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 02-combat/server.js:31 | `PORT` 8080 (env `PORT`) | HTTP port of the battle game server | `server.port` | 8080 | [V] env exists |
| 02-combat/server.js:76 | `count = 150` | stress test ships per side | `stress.shipsPerSide` | 150 (range 10 to 1000) | [V] duplicated in `play-shard-conductor.js:48` and `server.js:173` |
| 02-combat/server.js:79 | `speed = 0.5` | sim speed multiplier at start | `sim.speed.default` | 0.5 (range 0.1 to 2) | [R L] range at `server.js:158`, `play-shard-conductor.js:132` |
| 02-combat/server.js:80 | `new Array(8)` seated | seat table size, ignores `SEAT_LIMIT` | `seats.max` | from registry (8) | [V] should come from the seat registry |
| 02-combat/server.js:81 | `humans = [false,false]` | one flag per team | `teams.count` | 2 | [V] team count baked in |
| 02-combat/server.js:136, 243 | `seat & 1` = team | team rule by seat parity | `teams.assignment` | parity | [R L] rule, not a number, but tied to team count |
| 02-combat/server.js:173 | `count >= 10 && count <= 1000` | stress count clamp | `stress.shipsPerSide.min/max` | 10 / 1000 | [V] |
| 02-combat/server.js:191 | `setInterval(..., 500)` | perf report to the monitor | `monitor.perf.reportMs` | 500 | [V] also `play-shard-conductor.js:212, 269` |
| 02-combat/server.js:211-214 | `dt = Math.min(0.25, ...)` | cap on one sim step's real time | `sim.loop.dtCapSec` | 0.25 | [V] legacy catch-up; see Area 2 |
| 02-combat/server.js:252 | `setInterval(..., 1000 / SNAP_HZ)` | sim loop period, tied to snapshot rate | `sim.loop.periodMs` | 33.3 | [V] should be `sim.tickRate` (30 Hz), not the delivery rate |
| 02-combat/server.js:278-282 | `setInterval(..., 500)` | second periodic job (not read in this pass) | check | 500 | [V] line only; purpose not confirmed |
| 02-combat/server.js:319 | `AMANN_PLANET_SEED \|\| 42` | planet weather seed | `weather.planet.seed` | 42 | [V] env exists; sim seed is 4242 elsewhere |
| 02-combat/server.js:336-338 | `setInterval(..., 1000)` | settings discovery poll | `settings.discovery.periodMs` | 1000 | [V] |
| 02-combat/server.js:558 | `'circular.v1.cargo.provenance.cargo-1'`, sender `'G'` | cargo partition and sender id | `cargo.partition` | `cargo-1` | [V] duplicated in `circular/harness-service.js:5` and `journal.js:9` |
| 02-combat/play-shard-conductor.js:16 | `Math.max(50, Math.min(400, PLAY_TICK_MS \|\| 75))` | battle tick period | `tick.ms` | 75 (range 50 to 400) | [V] **conflict**: `recorder-config.js:15` clamps the same env var to 10 to 1000 |
| 02-combat/play-shard-conductor.js:18 | `readInt(PLAY_MAX_COUNT, 1000, 10, 1000)` | max ships in a run | `world.ships.max` | 1000 (min 10) | [V] |
| 02-combat/play-shard-conductor.js:24 | pace max behind 3, range 0 to 20 | how far behind the clock may run before pacing | `tick.pace.maxBehind` | 3 | [R L] |
| 02-combat/play-shard-conductor.js:48 | `seed=4242`, `mode='skirmish'`, `song='assault'`, `count=min(150,maxCount)` | default run seed and mode | `sim.seed.default` | 4242 | [V] mode and song are legacy |
| 02-combat/play-shard-conductor.js:54 | `setInterval(..., 2000)` | weather world announce to the bus | `weather.announce.periodMs` | 2000 | [V] |
| 02-combat/play-shard-conductor.js:105 | `bus.request('circular.seats.get', {}, 500)` | seat lookup timeout | `rpc.seats.timeoutMs` | 500 | [V] |
| 02-combat/play-shard-conductor.js:146 | `sleep(5000)` in phase wait | phase wait before failing | `tick.phase.waitMs` | 5000 | [V] differs from `tick-config` ack timeout 2000 |
| 02-combat/play-shard-conductor.js:160 | `i < 50`, `sleep(100)` | worker-ready wait (5 s) | `start.workerReady.attempts` x `intervalMs` | 50 x 100 | [V] **duplicated** with line 166 |
| 02-combat/play-shard-conductor.js:166 | `j < 70`, `sleep(100)` | second worker-ready wait (7 s) | same as above | 70 x 100 | [V] two different waits in one file |
| 02-combat/play-shard-conductor.js:146-196 | `sleep(100)` pause and mode poll | idle loop poll | `tick.idlePollMs` | 100 | [V] |
| 02-combat/play-shard-conductor.js:191 | recovery retry message | recovery retry delay | `recovery.retryMs` | 500 | [R L] |
| 02-combat/play-shard-conductor.js:207, 230 | `Date.now()-legacyClockAt < 1800`; `/3` | legacy weather clock freshness, weather ticks per battle tick | `weather.legacy.staleMs`, `weather.battle.ticksPerWeatherTick` | 1800; 3 | [V] see weather section |
| 02-combat/play-shard-conductor.js:225, 277 | `pace(interval/speed)` | sleep between battle ticks | derived from `tick.ms` | n/a | [V] |
| 02-combat/play-shard-conductor.js:45 | `storage reserve 2147483648` | disk reserve before pausing | `storage.reserveBytes` | 2 GiB | [R L] env exists |
| 02-combat/massdrift-conductor.js:9 | `shards=2`; `SHARD_SHIPS` 1000; `SHARD_TICKS` 120 | bench shard count, ships, ticks | `bench.shards`, `bench.ships.default`, `bench.ticks` | 2, 1000, 120 | [V] bench only |
| 02-combat/massdrift-conductor.js:10 | `TICK_MS` 400 | bench tick period | `bench.tickMs` | 400 (range 16 to 2000) | [V] |
| 02-combat/massdrift-conductor.js:16 | bounds 20..2000 ships, even; 12..3600 ticks; 16..2000 ms | bench input limits | `bench.ships.min/max`, `bench.ticks.min/max` | as listed | [V] |
| 02-combat/massdrift-conductor.js:33 | `12000` ms ready wait | shard ready wait | `bench.readyTimeoutMs` | 12000 | [V] |
| 02-combat/massdrift-conductor.js:38, 47, 52 | `sleep(12000)` ack timeouts | APPLY and CALCULATE timeouts | `bench.ackTimeoutMs` | 12000 | [V] |
| 02-combat/live-shard-conductor.js:8 | `SHARDS` 2 (must be 2); ships 1000; ticks 180 | bench | `bench.shards`, `bench.ships.default`, `bench.ticks` | 2; 1000; 180 | [V] hard rule `!==2` at line 14 |
| 02-combat/live-shard-conductor.js:14 | `ticks<2 \|\| ticks>3600`, `total<20 \|\| total>2000` | bench limits | `bench.ticks.min/max`, `bench.ships.min/max` | 2/3600; 20/2000 | [V] |
| 02-combat/live-shard-conductor.js:29, 43 | `deadline=Date.now()+12000`; `pause(12000)` | ready and tick timeouts | `bench.readyTimeoutMs`, `bench.ackTimeoutMs` | 12000 | [V] |
| 02-combat/circular/tick-config.js:14 | `AMANN_ACK_TIMEOUT_MS` default 2000, valid 50 to 600000 | ack timeout for each tick | `tick.ack.timeoutMs` | 2000 (50 to 600000) | [V] env exists |
| 02-combat/circular/tick-config.js:18 | `AMANN_ACK_FIRST_TIMEOUT_MS` default 30000 | first-tick timeout (world build) | `tick.ack.firstTimeoutMs` | 30000 | [V] env exists |
| 02-combat/circular/scale.js:14 | seats default 8, range 2 to 256 | seat limit | `seats.max` | 8 (2 to 256) | [R K] env `SEAT_LIMIT` |
| 02-combat/circular/scale.js:15 | workers default 2, range 1 to 16 | worker count, frozen at process start | `workers.count` | 2 (1 to 16) | [R K] should be coordinator-driven |
| 02-combat/circular/runtime-host.js:62 | `timeout=5000` in `request` | request timeout to a child | `host.requestTimeoutMs` | 5000 | [V] |
| 02-combat/circular/runtime-host.js:63, 76 | admin and health timeout 500 | child admin timeouts | `host.adminTimeoutMs` | 500 | [R K] |
| 02-combat/circular/runtime-host.js:73, 108 | health wait 30000 | child start wait | `host.healthWaitMs` | 30000 | [R K] |
| 02-combat/circular/runtime-host.js:87 | recorder respawn throttle 5000 | respawn throttle | `recorder.respawnThrottleMs` | 5000 | [R K] |
| 02-combat/circular/runtime-host.js:98 | recorder send timeout 2000 | send timeout | removed with recorder | n/a | [R K] |
| 02-combat/circular/runtime-host.js:111 | poll sleep 100 | poll interval | `host.pollMs` | 100 | [R K] |
| 02-combat/circular/runtime-host.js:134-135 | `Date.now()-heartbeatAt < 3500` | cargo and journal stale threshold | `services.heartbeatStaleMs` | 3500 | [V] |
| 02-combat/circular/clock-conductor.js:41 | `CLOCK_ACK_TIMEOUT` | ack wait in clock mode | `tick.ack.timeoutMs` | from tick-config (2000) | [R K] reads the tick-config value |
| 02-combat/circular/coordinator.js:40 | `AMANN_MAX_PENDING_COMMANDS \|\| 4096` | pending command queue | `inputs.pending.max` | 4096 | [V] env exists |
| 02-combat/circular/coordinator.js:21-22 | frame check every 100 ticks | verify frame hash cadence | `verify.frame.everyTicks` | 100 | [R L] |
| 02-combat/circular/coordinator.js:55 | WAL autocheckpoint 4000; journal 67108864 | SQLite WAL tuning | goes away with SQLite | 4000; 64 MiB | [R L] |
| 02-combat/circular/coordinator.js:82 | proposal ring minimum 2 | slices kept for recovery | `recovery.slices.keep` | 8 per worker (design) | [R L] |
| 02-combat/circular/coordinator.js:102-119 | cursor count and `i % WORKER_COUNT` | shard and projectile owner | `shards.placement` | n/a | [R L] |
| 02-combat/circular/coordinator.js:375 | `SETTLE.VALUE_ABANDON_MS` 3000 | value settle abandon wait | `value.abandonMs` | 3000 | [V] env `AMANN_VALUE_ABANDON_MS` in settle-config |
| 02-combat/circular/service-beat.js:9 | `STALE_MS = 3000` | service is stale after this | `monitor.stale.ms` | 3000 | [R L] |
| 02-combat/circular/service-beat.js:9 | fixed `ROLE_ORDER` list | role registry | open registry | n/a | [R L] not a number |
| 02-combat/circular/service-beat.js:14 | `everyMs = 1000` | heartbeat period | `monitor.beat.ms` | 1000 | [V] |
| 02-combat/circular/journal-worker.js:26, cargo-worker.js:19 | `setInterval(heartbeat, 1000)` | heartbeat period | `monitor.beat.ms` | 1000 | [V] duplicated with service-beat default |
| 02-combat/circular/journal-service.js:10, journal-worker.js:25 | id `journal-1` | service instance id | `service.instance_id` | `journal-1` | [R M] |
| 02-combat/circular/storage-guard.js:11 | poll 1000 ms, hysteresis 128 MiB | disk watch | `storage.pollMs`, `storage.hysteresisBytes` | 1000; 128 MiB | [R L] |
| 02-combat/circular/lobby-store.js:5 | file version 1, sha256 64 hex | schema constants | keep | n/a | [R L] not a setting |
| ops/supervisor.js:7, 16, 30, 41, 115 | probe timeouts 650/850/750 ms; log 150 lines; NATS start 20 x 150 ms | ops launcher | `ops.probe.timeoutMs`, `ops.log.lines`, `ops.nats.startAttempts` | 650/850/750; 150; 20 | [R L] ops/server.js not re-read |
| ops/supervisor.js:60 | `AMANN_BIND=127.0.0.1`, `WEATHER=external` forced | launch environment | `launch.env` | as listed | [R L] |
| 02-combat/persistent-server.js:74 | `setInterval(..., 8000/30)`; advance 8 | sortie timer | `sortie.step.ms` | 267 ms; 8 | [V] |
| 02-combat/persistent-server.js:79 | `PERSISTENT_PORT \|\| 8092` | persistent server port | `persistent.port` | 8092 | [V] |
| 02-combat/persistent-server.js:24 | cookie `Max-Age=31536000` | 1-year cookie | `persistent.cookie.maxAgeSec` | 31536000 | [V] |
| 02-combat/persistent-server.js:46 | body `65536` | request body limit | `http.body.maxBytes` | 65536 | [V] |
| 02-combat/persistent-server.js:19 | hold capacity 72 | hangar hold | `hangar.hold.capacity` | 72 | [R L] |

Area 1 subtotal: see totals.

---

## Area 2: Workers and simulation

### 2a. `02-combat/sim.js` TUNABLES (lines 36 to 104, 68 entries)

Each entry already carries value, min, max and tooltip. The move is to load them as a settings input, not to change values. Names are the existing keys with the prefix `sim.`. All are [V].

| file:line | current value (min..max) | what it controls | suggested setting | suggested default | notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 02-combat/sim.js:36 | tickRate 30 (10..120) | sim tick rate, Hz | `sim.tickRate` | 30 | [V] derived budget `1000/tickRate` at `server.js:195` |
| 02-combat/sim.js:37 | arenaRadius 560 (200..2000) | arena radius, world units | `combat.arenaRadius` | 560 | [V] duplicated: `05-extraction/sim.js:17` 560, `01-juggle/sim.js:14` 480 |
| 02-combat/sim.js:38 | aiApmMatch 1.0 (0.25..3) | AI action rate scale to match a human | `bot.apmMatch` | 1.0 | [V] |
| 02-combat/sim.js:39 | aiApmDefault 30 (5..200) | AI actions per minute, default | `bot.apmDefault` | 30 | [V] |
| 02-combat/sim.js:40 | aiApmMin 10 (0..100) | AI actions per minute, floor | `bot.apmMin` | 10 | [V] |
| 02-combat/sim.js:41 | edgeSteer 2.2 (0..10) | steering pull away from the arena edge | `movement.edgeSteer` | 2.2 | [V] duplicated: `05-extraction/sim.js:18`, `01-juggle/sim.js:15` (same value) |
| 02-combat/sim.js:42 | minSpeed 50 (0..100) | slowest a ship may fly | `movement.minSpeed` | 50 | [V] `05-extraction` 18, `01-juggle` 18 |
| 02-combat/sim.js:43 | momentumDrain 0.0275 (0..0.5) | momentum loss per step | `movement.momentumDrain` | 0.0275 | [V] `05-extraction` 0.055, `01-juggle` 0.065 |
| 02-combat/sim.js:44 | driftNoise 1.4 (0..8) | random drift strength | `movement.driftNoise` | 1.4 | [V] `01-juggle` 1.6 |
| 02-combat/sim.js:45 | crystallizeSec 1.2 (0.1..5) | time to crystallize | `combat.crystallizeSec` | 1.2 | [V] same in all three |
| 02-combat/sim.js:46 | hazardCount 0 (0..30) | hazard count | `hazards.count` | 0 | [V] `05-extraction` 5, `01-juggle` 7 |
| 02-combat/sim.js:47 | wreckCrystals 0 (0..1) | crystals per wreck | `wreck.crystals` | 0 | [V] |
| 02-combat/sim.js:48 | hazardBandInner 220 (50..1000) | crystal-free inner disc radius | `hazards.bandInner` | 220 | [V] `01-juggle` 180 |
| 02-combat/sim.js:49 | hazardRadiusMin 24 (5..100) | hazard radius, low end | `hazards.radiusMin` | 24 | [V] `01-juggle` 22 |
| 02-combat/sim.js:50 | hazardRadiusMax 48 (5..160) | hazard radius, high end | `hazards.radiusMax` | 48 | [V] `01-juggle` 46 |
| 02-combat/sim.js:51 | unitRadius 10 (4..30) | ship collision radius | `ship.unitRadius` | 10 | [V] same in all three |
| 02-combat/sim.js:52 | avoidRange 90 (0..300) | ship avoidance range | `movement.avoidRange` | 90 | [V] same in three |
| 02-combat/sim.js:53 | avoidSteer 1.0 (0..1) | avoidance steer | `movement.avoidSteer` | 1.0 | [V] `01-juggle` and `05-extraction` use 3.0 |
| 02-combat/sim.js:54 | turnRadiusScale 1.0 (0.3..3) | scale on class turn radius | `ship.turnRadiusScale` | 1.0 | [V] |
| 02-combat/sim.js:55 | lockTimeFull 1.6 (0.2..6) | seconds to full lock | `lock.timeFull` | 1.6 | [V] same in `05-extraction` |
| 02-combat/sim.js:56 | lockSpreadMax 0.35 (0..1.5) | max lock spread, radians | `lock.spreadMax` | 0.35 | [V] same in `05-extraction` |
| 02-combat/sim.js:57 | lockEntryFloor 0.35 (0..1) | lock entry floor | `lock.entryFloor` | 0.35 | [V] |
| 02-combat/sim.js:58 | lockStartFrac 0.3 (0..1) | lock start fraction | `lock.startFrac` | 0.3 | [V] |
| 02-combat/sim.js:59 | turretEntryArc 1.57 (0.2..3.14) | turret entry arc, radians | `turret.entryArc` | 1.57 | [V] |
| 02-combat/sim.js:60 | leadMax 1.0 (0..1.5) | max aim lead | `weapon.leadMax` | 1.0 | [V] |
| 02-combat/sim.js:61 | fireRateBonus 0.6 (0..2) | fire rate bonus | `weapon.fireRateBonus` | 0.6 | [V] |
| 02-combat/sim.js:62 | coneGraceSec 0.5 (0..3) | grace time before a cone drops | `weapon.coneGraceSec` | 0.5 | [V] same in `05-extraction` |
| 02-combat/sim.js:63 | autoFireFloor 0.15 (0..0.9) | auto-fire energy floor | `weapon.autoFireFloor` | 0.15 | [V] |
| 02-combat/sim.js:64 | dodgeCost 18 (0..100) | energy per dodge | `dodge.cost` | 18 | [V] same in `05-extraction` |
| 02-combat/sim.js:65 | dodgeSpeedMult 2.6 (1..6) | speed multiplier while dodging | `dodge.speedMult` | 2.6 | [V] same in `05-extraction` |
| 02-combat/sim.js:66 | dodgeDurSec 0.45 (0.1..2) | dodge duration | `dodge.durationSec` | 0.45 | [V] same in `05-extraction` |
| 02-combat/sim.js:67 | dodgeLockoutSec 0.8 (0..3) | dodge cooldown | `dodge.lockoutSec` | 0.8 | [V] same in `05-extraction` |
| 02-combat/sim.js:68 | projTtlSec 2.2 (0.5..6) | projectile lifetime | `projectile.ttlSec` | 2.2 | [V] same in `05-extraction` |
| 02-combat/sim.js:69 | weakCritMult 2.5 (1..6) | weak-point crit multiplier | `damage.weakCritMult` | 2.5 | [V] |
| 02-combat/sim.js:70 | weakHp 300 (5..1000) | weak-point hit points | `damage.weakHp` | 300 | [V] |
| 02-combat/sim.js:71 | bridgeTurn 0.4 (0..1) | bridge turn penalty | `damage.bridgeTurn` | 0.4 | [V] |
| 02-combat/sim.js:72 | bridgeLockCap 0.3 (0..1) | bridge lock cap | `damage.bridgeLockCap` | 0.3 | [V] |
| 02-combat/sim.js:73 | spawnDist 330 (100..1000) | spawn distance | `spawn.distance` | 330 | [V] overwritten at `376-377` by stress formula |
| 02-combat/sim.js:74 | ventLeak 3 (0..20) | vent leak rate | `damage.ventLeak` | 3 | [V] |
| 02-combat/sim.js:75 | engineCripple 0.5 (0.1..1) | engine cripple factor | `damage.engineCripple` | 0.5 | [V] |
| 02-combat/sim.js:76 | hangarCripple 0.5 (0.1..1) | hangar cripple factor | `damage.hangarCripple` | 0.5 | [V] |
| 02-combat/sim.js:77 | batteryScale 1.0 (0..3) | battery size scale | `energy.batteryScale` | 1.0 | [V] |
| 02-combat/sim.js:78 | incomePerSec 8 (0..50) | carrier income per second | `economy.incomePerSec` | 8 | [V] belongs to the economy, not the ship sim |
| 02-combat/sim.js:79 | startMoney 250 (0..2000) | starting money | `economy.startMoney` | 250 | [V] |
| 02-combat/sim.js:80 | salvageFrac 0.4 (0..1) | share of cost returned on salvage | `economy.salvageFrac` | 0.4 | [V] |
| 02-combat/sim.js:81 | wreckSec 45 (5..300) | wreck persistence | `wreck.lifetimeSec` | 45 | [V] |
| 02-combat/sim.js:82 | maxShips 16 (4..60) | ship cap | `combat.maxShips` | 16 | [V] |
| 02-combat/sim.js:83 | beatSliceSec 0.25 (0.03..1) | beat mode slice | `mode.beat.sliceSec` | 0.25 | [V] beat mode is a DROP candidate per part K |
| 02-combat/sim.js:85 | missileSpeed 175 (60..400) | missile speed | `ordnance.missile.speed` | 175 | [V] |
| 02-combat/sim.js:86 | missileTurn 3.0 (0.2..8) | missile turn rate | `ordnance.missile.turn` | 3.0 | [V] |
| 02-combat/sim.js:87 | missileDamage 30 (5..120) | missile damage | `ordnance.missile.damage` | 30 | [V] |
| 02-combat/sim.js:88 | missileReload 3.0 (0.3..12) | missile reload, seconds | `ordnance.missile.reloadSec` | 3.0 | [V] |
| 02-combat/sim.js:89 | rocketSpeed 280 (80..600) | rocket speed | `ordnance.rocket.speed` | 280 | [V] |
| 02-combat/sim.js:90 | rocketDamage 18 (2..80) | rocket damage | `ordnance.rocket.damage` | 18 | [V] |
| 02-combat/sim.js:91 | rocketReload 1.2 (0.2..8) | rocket reload | `ordnance.rocket.reloadSec` | 1.2 | [V] |
| 02-combat/sim.js:92 | torpedoSpeed 105 (40..300) | torpedo speed | `ordnance.torpedo.speed` | 105 | [V] |
| 02-combat/sim.js:93 | torpedoArmDist 170 (0..600) | torpedo arm distance | `ordnance.torpedo.armDist` | 170 | [V] |
| 02-combat/sim.js:94 | torpedoSearch 280 (50..800) | torpedo search range | `ordnance.torpedo.search` | 280 | [V] |
| 02-combat/sim.js:95 | torpedoTurn 1.3 (0.1..5) | torpedo turn rate | `ordnance.torpedo.turn` | 1.3 | [V] |
| 02-combat/sim.js:96 | torpedoReload 4.0 (0.5..15) | torpedo reload | `ordnance.torpedo.reloadSec` | 4.0 | [V] |
| 02-combat/sim.js:97 | lockIconSpeed 150 (20..500) | lock icon speed | `lock.iconSpeed` | 150 | [V] |
| 02-combat/sim.js:98 | lockCatch 55 (10..200) | lock catch radius | `lock.catch` | 55 | [V] |
| 02-combat/sim.js:99 | fleetBudget 2000 (300..10000) | Fleet Battle budget | `fleet.budget` | 2000 | [V] mode setting; part K: move with feature |
| 02-combat/sim.js:100 | fleetDeploySec 20 (3..120) | Fleet Battle, seconds between deploys | `fleet.deploySec` | 20 | [V] duplicated: `combat.html:303` slider default 20, range 3..120 |
| 02-combat/sim.js:101 | friendlyFire 0 (0..1) | friendly fire on or off | `combat.friendlyFire` | 0 | [V] |
| 02-combat/sim.js:102 | gateReducedDist 700 (100..4000) | gating distance for reduced tier | `gating.reducedDist` | 700 | [V] |
| 02-combat/sim.js:103 | gateField 1 (0..1) | gating field on or off | `gating.field` | 1 | [V] |
| 02-combat/sim.js:104 | gateDormantDist 1400 (200..8000) | distance beyond which a ship is dormant | `gating.dormantDist` | 1400 | [V] |

### 2b. Other numbers in `02-combat/sim.js` (outside TUNABLES)

| file:line | current value | what it controls | suggested setting | suggested default | notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 02-combat/sim.js:119-172 | `CLASSES` table, 10 classes, about 20 fields each (speed, turnRadius, energyMax, cost, buildTime, cone, cooldown, damage, aoe, projSpeed, projTtl, vsCapital 4.0, gunTurn 3.0) | ship and weapon stats | `library.shipClasses`, `library.weapons` | data | [R K] content table, not code |
| 02-combat/sim.js:121, 146 | `coneHalf 0.65, coneRange 230, cooldown 0.167, damage 7.2`; `coneHalf 0.3, coneRange 400, cooldown 0.9, damage 16.6` (examples) | per-class cone and fire stats | `library.shipClasses[].weapon.*` | data | [V] |
| 02-combat/sim.js:147-167 | turret mounts, battery `{max 300, recharge 5, range 200, rate 15}`, weak points | hull layout | `library.hulls` | data | [R K] |
| 02-combat/sim.js:174-183 | ordnance: missile ttl 4.5, aoe 30, cost 6; rocket ttl 1.6, aoe 24; torpedo ttl 6, damage 38.8, aoe 30 | ordnance stats | `library.ordnance` | data | [R K] |
| 02-combat/sim.js:186 | `iconScale` 1.3 (bomber, heavy, torpedo), 0.8 (interceptor) | client icon size | `library.shipClasses[].iconScale` | data | [R K] client-only |
| 02-combat/sim.js:190 | lock ring offset 8.5 (comment says 7) | lock ring padding | `lock.ringPadding` | 8.5 | [R K] comment and value disagree |
| 02-combat/sim.js:191-192 | lock grade speed `[1.7,1.7,1.0,0.55]`; grade value `[0,0.5,0.8,1]` | lock grades | `lock.gradeSpeed`, `lock.gradeValue` | as listed | [R K] |
| 02-combat/sim.js:272 | grid key packing `(cx+32768)*65536+(cy+32768)` | spatial hash offset | derive from `grid.worldHalfCells` | 32768 / 65536 | [V] limits the world to ±32768 cells |
| 02-combat/sim.js:333 | `CLASSES[c].cost \|\| 600` | fallback fleet cost | `library.shipClasses[].cost` | 600 | [V] fallback copy |
| 02-combat/sim.js:349 | fleet size cap 40 (name length 40) | fleet size cap | `fleet.maxShips` | 40 | [R K] |
| 02-combat/sim.js:361 | placement tries 60, floor 80 | spawn placement retries | `spawn.placementTries` | 60 | [R K] |
| 02-combat/sim.js:372 | carrier mode arena 820, spawn 430 | carrier mode geometry | `mode.carrier.arenaRadius`, `mode.carrier.spawnDist` | 820; 430 | [R K] |
| 02-combat/sim.js:374 | stress count default 150, range 10 to 1000 | stress test | `stress.shipsPerSide` | 150 | [R K] |
| 02-combat/sim.js:376-377 | arena `Math.round(520 + 30*sqrt(2n))`; spawn `Math.round(220 + 8*sqrt(n))` | stress arena and spawn scaling | `stress.arena.base`, `stress.arena.perSqrt`, `stress.spawn.base`, `stress.spawn.perSqrt` | 520, 30, 220, 8 | [V] overwrites `arenaRadius` and `spawnDist` |
| 02-combat/sim.js:396 | `seatLimit` default 8, valid 2 to 256 | seat limit | `seats.max` | 8 | [V] duplicated with `circular/scale.js:14` |
| 02-combat/sim.js:450, 459, 474 | block gap 34; slot spread 0.35 rad; carrier offset +260 | spawn layout | `hangar.blockGap`, `hangar.slotSpread`, `hangar.carrierOffset` | 34; 0.35; 260 | [R K] |
| 02-combat/sim.js:486 | projectile pool start 1024 | pool size at start | `worker.projectilePoolStart` | 1024 | [V] also growth step at 1802, 1825 |
| 02-combat/sim.js:488 | `new Grid(256)` | spatial grid cell size | `worker.gridCell` | 256 | [V] also blast grid 64 per [R K] |
| 02-combat/sim.js:497 | `MAX_PROJECTILES = 65536` | projectile cap | `worker.projectileCap` | 65536 | [V] |
| 02-combat/sim.js:668 | APM window 30 s; prior 10 s; budget cap 2 | AI rate window | `bot.apm.windowSec`, `bot.apm.priorSec`, `bot.apm.budgetCap` | 30; 10; 2 | [R K] |
| 02-combat/sim.js:729 | build queue length 5 | build queue | `mode.buildQueueMax` | 5 | [R K] |
| 02-combat/sim.js:751 | spawn offset 1.4 hull radii; salvage pickup +14 | spawn and pickup | `spawn.offsetRadii`, `salvage.pickupBonus` | 1.4; 14 | [R K] |
| 02-combat/sim.js:794 | `beingShotTimer` 1.0 s | "being shot" warning | `combat.beingShotSec` | 1.0 | [R K] |
| 02-combat/sim.js:862-937 | query pad 300; start dir 0.85; slow factor 0.22; bounce 0.999 and 0.995; release penalty 0.72; tie 0.03 rad | lock mini-game | `lock.queryPad`, `lock.startDir`, `lock.slowFactor`, `lock.bounce`, `lock.releasePenalty`, `lock.tieRad` | as listed | [R K] |
| 02-combat/sim.js:969, 971 | AI launch energy floor 0.25; hold 0.35 to 1.65 s (`(0.35 + u.rng()*1.3) * tickRate`) | AI release timing | `bot.launch.energyFloor`, `bot.launch.holdMin`, `bot.launch.holdSpan` | 0.25; 0.35; 1.3 | [V] line 971 |
| 02-combat/sim.js:992-993 | torpedo search cone 1.0 rad | torpedo search half-angle | `ordnance.torpedo.searchHalfAngle` | 1.0 | [R K] |
| 02-combat/sim.js:1024 | weak point hit pad 6 units | weak-point hit slack | `damage.weakHitPad` | 6 | [R K] |
| 02-combat/sim.js:1113 | retarget window 3 s | retarget cue | `combat.retargetCueSec` | 3 | [R K] |
| 02-combat/sim.js:1188, 1191 | capital weight 0.5 and 0.25 | AI target weighting | `bot.target.capitalWeight` | 0.5 | [R K] |
| 02-combat/sim.js:1191 | `for (const r of [600, 1600])` | AI search radii | `bot.search.radii` | 600; 1600 | [V] |
| 02-combat/sim.js:1238 | reduced tier doubles turn per step | reduced-tier turn cost | `gating.reducedTurnMult` | 2 | [R K] |
| 02-combat/sim.js:1263-1285 | AI station 260; orbit 90; 0.7; 0.35; 0.6 pi | AI station keeping | `bot.station.radius`, `bot.orbit.radius`, `bot.orbit.*` | 260; 90 | [R K] |
| 02-combat/sim.js:1346 | `(u.tier === 1 && (this.tick & 1) === 1)` | reduced tier fires every 2nd tick | `gating.reducedEvery` | 2 | [V] tooltip at line 104 also says "every 4th": disagree |
| 02-combat/sim.js:1511 | `Math.round((c.cost \|\| 400) * T.salvageFrac)` | salvage value fallback cost | `library.shipClasses[].cost` | 400 | [V] fallback 400 here, 600 at line 333: duplicated fallbacks with different values |
| 02-combat/sim.js:1576 | `Math.max(128, span / 256)` | gate field cell size | `gating.cellMin`, `gating.maxCells` | 128; 256 | [V] |
| 02-combat/sim.js:958 | launch lock `Math.round(lock*100)/100` | rounding to 2 decimals in events | `wire.precision.lock` | 2 | [V] |
| 02-combat/sim.js:1668 | `r2` 2 decimals; `r3` 3 decimals | wire rounding | `wire.precision` (see Area 3) | 2; 3 | [V] |
| 02-combat/sim.js:1687 | `DR_POS = 2`, `DR_ANG = 0.05`, `DR_KEYFRAME = 30` | dead reckoning thresholds | `gateway.deadReckoning.*` (see Area 3) | 2; 0.05; 30 | [V] |

### 2c. Circular worker files

| file:line | current value | what it controls | suggested setting | suggested default | notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 02-combat/circular/worker-runtime.js:20 | attempt history 8 | in-memory attempt history | `worker.attemptHistory` | 8 | [R K] tie to recovery keep count |
| 02-combat/circular/worker-runtime.js:51-54 | seat range via `SEAT_LIMIT`; seed 0..0xffffffff | seat and seed input | settings | as listed | [R K] |
| 02-combat/circular/worker-runtime.js:60 | `human=[true,true]`, `benchmarkNoAutonomy = true`, `profile = true` forced | team and bench flags | settings or removed | as listed | [R K] |
| 02-combat/circular/worker-runtime.js:57-58, 127-129, 147 | deployment, sortie, mining calls | economy steps in the worker | MOVE out of the worker | n/a | [R M] not a number, but a rule breach |
| 02-combat/circular/clock-worker.js:35 | keep slices for `tick - 4` | slice retention | `worker.sliceRetainTicks` | 4 | [V] |
| 02-combat/circular/clock-worker.js:45 | `setTimeout(..., ms)` slice timeout, message `CLOCK_SLICE_TIMEOUT` | wait for other workers' slices | `tick.slice.timeoutMs` | from caller | [V] |
| 02-combat/circular/clock-worker.js:131 | error detail cut to 300 chars | error message length | `worker.errorDetailMax` | 300 | [R K] |
| 02-combat/circular/slice-merge.js:32 | `pilot % WORKER_COUNT` | shard rule | `shards.placement` | n/a | [R K] |
| 02-combat/circular/deployment.js:11 | rooks per pilot 1 to 8 | carrier capacity per pilot | `hangar.maxShipsPerCarrier` | 8 (min 1) | [R M] |
| 02-combat/circular/deployment.js:15, 21, 28 | `id % WORKER_COUNT`, `pilot % WORKER_COUNT` | placement | `shards.placement` | n/a | [R L] |
| 02-combat/circular/deployment.js:91 | exit offset 0.65 | ship exit offset | `hangar.exitOffset` | 0.65 | [R M] |
| 02-combat/circular/deployment.js:95 | timed release gap 60 s; hangar factor floor 0.25 | release pacing | `hangar.releaseGapSec`, `hangar.minRate` | 60; 0.25 | [R M] |
| 02-combat/circular/recorder.js:29 | keep 5; slice wait 5000 ms | recovery slices kept and wait | `recovery.keepSlices`, `recovery.sliceWaitMs` | 5 (design 8); 5000 | [R M] |
| 02-combat/circular/recorder-config.js:15 | `envInt('PLAY_TICK_MS', 75, 10, 1000)` | tick period, used for the recorder | `tick.ms` | 75 | [V] **conflicts** with `play-shard-conductor.js:16` (clamp 50 to 400) |
| 02-combat/circular/recorder-config.js:16 | `EVERY = max(1, round(1000 / TICK_MS))` | restore point every 1 s of ticks | `recovery.everyMs` | 1000 | [V] derived |
| 02-combat/circular/recorder-config.js:17 | keep 5 (1 to 1000) | slices kept | `recovery.keepSlices` | 5 (design 8) | [V] env `AMANN_RECORDER_KEEP` |
| 02-combat/circular/recorder-config.js:18 | flush 500 ms (50 to 60000) | flush interval | `recovery.flushMs` | 500 | [V] |
| 02-combat/circular/checkpoint.js:43 | max raw slice 64 MiB | checkpoint size cap | `recovery.slice.maxBytes` | 64 MiB | [R M] |
| 02-combat/circular/checkpoint.js:73 | gzip level 1 | checkpoint compression | `recovery.slice.gzipLevel` | 1 | [R M] |
| 02-combat/circular/checkpoint.js:101 | `shardConfig.count === 2` | two-shard check | `workers.count` | n/a | [R M] |

### 2d. Standalone sim tuning in `massdrift-worker.js` and `live-shard-worker.js`

| file:line | current value | what it controls | suggested setting | suggested default | notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 02-combat/massdrift-worker.js:7 | `SHARD_SHIPS` 1000 | bench ships | `bench.ships.default` | 1000 | [V] |
| 02-combat/massdrift-worker.js:11 | `new Sim(4242, {hazardCount:0}, null, {mode:'stress', count: total/count})` | bench sim seed, hazards off | `bench.seed` | 4242 | [V] |
| 02-combat/live-shard-worker.js:8, 13 | `SHARD_SHIPS` 1000; `total/2` | bench ships and split | `bench.ships.default`, `bench.shards` | 1000; 2 | [V] |
| 02-combat/shard-bench-worker.js | not re-read in this pass | bench | check | n/a | gap |

Area 2 subtotal: see totals.

---

## Area 3: Gateway and network

| file:line | current value | what it controls | suggested setting | suggested default | notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 02-combat/server.js:34 | `SNAP_HZ` 30 (clamp 10..60, env `SNAP_HZ`) | battle snapshots per second to each screen | `gateway.snapshot.hz` | 30 (10 to 60) | [V] comment says 60 Hz halves wait; drives the sim loop too (Area 1) |
| 02-combat/server.js:213 | `Math.min(0.25, dt)` | cap on real time per loop | `sim.loop.dtCapSec` | 0.25 | [V] legacy |
| 02-combat/server.js:385 | `WAIT_SLICES_MS = 250` | wait for all worker slices before flush | `gateway.slice.waitMs` | 250 | [V] |
| 02-combat/server.js:385 | `HOLD_FIRST_ECONOMY_MS = 2000` | hold first economy frame | `gateway.economy.holdMs` | 2000 | [V] |
| 02-combat/server.js:404-409 | drop entries older than `WAIT_SLICES_MS`, `HOLD_FIRST_ECONOMY_MS` | expiry of partial ticks | same as above | as listed | [V] |
| 02-combat/server.js:506 | `tile.slice(0,64)`; rotation list `[0,90,180,270]` | placement command validation | validator schema | 64 | [V] data-driven rule |
| 02-combat/server.js:498-531 | name 64, uid 32, mode 8, seat 16 chars | command validation | `ids.maxLength` per field | as listed | [R L] |
| 02-combat/server.js:553-555 | `serial` safe integer >= 1; `after >= -1` | provenance query validation | n/a | n/a | [V] rule, not a tunable |
| 02-combat/server.js:592-607 | SSE event stream; POST body `> 512` bytes destroyed | request body cap, weather timing route | `gateway.body.maxBytes` | 512 | [V] line 600 and 677 |
| 02-combat/server.js:615 | `bus.request('wx.kf.get', ..., 1000)` | keyframe fetch timeout | `rpc.weatherKeyframe.timeoutMs` | 1000 | [V] |
| 02-combat/server.js:631 | gzip level 4 | snapshot compression | `gateway.gzip.level` | 4 | [R L] |
| 02-combat/server.js:663 | `bus.request(GEO_ROOT + '.timing', message, 500)` | regional timing request | `rpc.weatherTiming.timeoutMs` | 500 | [V] |
| 02-combat/server.js:684 | error text "16 to 4000 ms for local tiles, 350 to 4000 ms regional" | validation message duplicated from `geo/model.js` | derive from `LOCAL_TICK` and `REGIONAL_TICK` | n/a | [V] text copy of limits |
| 02-combat/server.js:700-716 | `bus.request('fleet.lab.'+slot, m, 500)` | fleet lab request timeout | `rpc.fleetLab.timeoutMs` | 500 | [V] |
| 02-combat/server.js:707 | body `> 8192` bytes | fleet lab body cap | `gateway.body.maxBytes` | 8192 | [V] |
| 02-combat/server.js:727 | body `> 4096` bytes | body cap | `gateway.body.maxBytes` | 4096 | [V] |
| 02-combat/server.js:336 | `setInterval(..., 1000)` | settings discovery poll | `settings.discovery.periodMs` | 1000 | [V] |
| 02-combat/server.js:738 | `setInterval(..., 15000)` ping | SSE keep-alive | `gateway.ping.ms` | 15000 | [V] |
| 02-combat/server.js:324 | `Math.min(6000, validForMs \|\| 4000)` | how old a geo weather hello may be | `weather.geo.helloMaxAgeMs` | 6000 (fallback 4000) | [V] |
| 02-combat/server.js:448, 461 | `4000` ms window for recent system procs; `3000` ms geo status age | monitor windows | `monitor.recentWindowMs`, `monitor.geoStatusMs` | 4000; 3000 | [V] |
| 02-combat/server.js:553-558 | cargo sender `'G'`, `authorityEpoch:0` | provenance request | n/a | n/a | [V] |
| 02-combat/server.js:57 | static asset map | served file list | n/a | n/a | [V] not a number |
| 02-combat/circular/intake.js:26-29 | command bucket: move 60/s, burst 120; economy 3/s, burst 6 (env `AMANN_CMD_RATE`, `AMANN_CMD_BURST`, `AMANN_ECON_RATE`, `AMANN_ECON_BURST`) | rate limits per client | `intake.move.rate`, `intake.move.burst`, `intake.econ.rate`, `intake.econ.burst` | 60; 120; 3; 6 | [V] env exists |
| 02-combat/circular/intake.js:34 | notify 1000 ms | intake notify period | `intake.notifyMs` | 1000 | [R L] |
| 02-combat/circular/intake.js:82-84 | 25 "economic" command names | command classification | data table | n/a | [R L] |
| 02-combat/circular/protocol.js:12 | id regex, 1 to 128 chars | id length | `ids.maxLength` | 128 | [R L] |
| 02-combat/circular/protocol.js:31, 37 | memo of 8 strings over 4096 chars | internal memo | internal | 8; 4096 | [R L] |
| 02-combat/circular/protocol.js:95, 115 | effects 128 per tx; manifest 16 | value message limits | `value.tx.maxEffects`, `value.tx.maxManifest` | 128; 16 | [R L] |
| 02-combat/circular/protocol.js:142 | token at least 32 bytes | auth token minimum | `auth.token.minBytes` | 32 | [R L] |
| 02-combat/circular/protocol.js:169 | request timeout 2000 | bus request timeout | `rpc.timeoutMs` | 2000 | [R L] |
| 02-combat/circular/protocol.js:172-177 | chunk 32768; 256 chunks; 8 MiB total; base64 43692 | large message chunking | `value.tx.chunkBytes`, `value.tx.maxChunks`, `value.tx.maxBytes` | 32768; 256; 8 MiB | [R L] |
| 02-combat/circular/protocol.js:190, 195 | assembler expiry 30000 ms | partial message expiry | `value.assemble.expiryMs` | 30000 | [R L] |
| 02-combat/circular/lobby-store.js, circular-lobby.js:17, 22, 29, 33, 39 | rooks per pilot 3; name 24 chars; 5 tries per 30 s; prune after 45 s | admission and lobby | `admission.rooksPerPilot`, `admission.nameMaxLength`, `admission.failures.max`, `admission.failures.windowSec`, `admission.pruneSec` | 3; 24; 5; 30; 45 | [R N] `circular-lobby.js` is in `02-combat/` |
| prototypes/shared/bus-nats.js:67 | request timeout 2000 | NATS request timeout | `bus.request.timeoutMs` | 2000 | [R L] |
| 02-combat/play-shard-conductor.js:41, massdrift-conductor.js:17, live-shard-conductor.js:12, play-shard-worker.js:14 | NATS URL `nats://localhost:4222` (env `BUS`) | bus address | `bus.url` | `nats://localhost:4222` | [V] duplicated in 4+ files |
| 02-combat/play-shard-worker.js:10 | subject base `play.shard` | bus subject prefix | `bus.subjectBase` | `play.shard` | [R K] |
| 02-combat/geographic-weather-service.js:31-33 | bus URL `nats://localhost:4222`, prefix `amann.assault` | weather service bus | `bus.url`, `bus.prefix` | as listed | [R O] duplicates above |
| 02-combat/geographic-weather-service.js:61-62 | idle report every 3000; stale after 6000 ms | status idle report | `weather.geo.idleStatusMs`, `weather.geo.idleStaleMs` | 3000; 6000 | [V] see weather |
| 02-combat/persistent-server.js:37-46 | body cap 65536 | HTTP body cap | `http.body.maxBytes` | 65536 | [V] |
| 02-combat/persistent-server.js:74 | sortie timer `8000/30` ms; advance 8 steps | step cadence | `sortie.step.ms` | 267; 8 | [V] |
| 02-combat/storage-guard (circular) and play-shard-conductor.js:45 | disk poll 1000; hysteresis 128 MiB; reserve 2 GiB | disk guard | `storage.pollMs`, `storage.hysteresisBytes`, `storage.reserveBytes` | 1000; 128 MiB; 2 GiB | [R L] |
| 02-combat/server.js:84-86 | `WEATHER=external` mode and planet weather switch `AMANN_PLANET_WEATHER` | weather wiring switch | `weather.planet.enabled` | 1 | [V] env exists |
| shared/wx/geo/protocol.js:5 | `LEASE_MS` 4500 | lease for a tile batch | `weather.lease.ms` | 4500 | [V] weather, see weather section |
| shared/wx/geo/protocol.js:6 | `BATCH` 64 | tiles per request batch | `weather.batch.tiles` | 64 | [V] |
| shared/wx/geo/ship-client.js:7, 8, 12, 207 | heartbeat 1000; request 350; lead 0.75 s; pump 110 ms; radius 1 tile | ship weather client | `weather.client.heartbeatMs`, `weather.client.requestMs`, `weather.client.leadSec`, `weather.client.pumpMs`, `weather.interest.radius` | 1000; 350; 0.75; 110; 1 | [V] see weather section |
| 02-combat/geographic-weather.js:21 | `WX_INTEREST_RADIUS` default 1 (0 to 2) | interest radius in tiles | `weather.interest.radius` | 1 | [V] env exists |
| sim.js:1687 | `DR_POS = 2`, `DR_ANG = 0.05`, `DR_KEYFRAME = 30` | dead-reckoning send thresholds and keyframe period | `gateway.deadReckoning.posUnits`, `.angRad`, `.keyframeTicks` | 2; 0.05; 30 | [V] |
| sim.js:1668 | `r2` 2 decimals, `r3` 3 decimals | wire rounding | `wire.precision.position`, `wire.precision.angle` | 2; 3 | [V] |
| sim.js:1713-1718 | delta quantisation steps 0.1, 2, 0.05, 0.5, 5 | delta encoding | `gateway.delta.quantum.*` | as listed | [R K] not re-read |
| combat.html:2282-2289 (client) | `exp(-dt*8)` smoothing; snap distance 200 units | client interpolation | `net.interp.smoothing`, `net.interp.snapDistance` | 8; 200 | [V] see Area 6 |
| combat.html:611 (client) | slow frame over `1000/30 + 1` ms | frame budget threshold | `diag.slowFrameMs` | 34.3 | [V] |
| combat.html:1034 (client) | comment: aim sent "~20x/s over the network" | aim send rate | `net.aim.sendHz` | 20 | [V] comment only; check the code path |

Area 3 subtotal: see totals.

---

## Area 4: Value, cargo, mining, journal, sortie

| file:line | current value | what it controls | suggested setting | suggested default | notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 02-combat/circular/settle-config.js:17 | value queue max 600 (8..100000; env `AMANN_VALUE_QUEUE_MAX`) | value queue length | `value.queue.max` | 600 | [V] |
| 02-combat/circular/settle-config.js:18 | abandon wait 3000 ms (0..120000; env `AMANN_VALUE_ABANDON_MS`) | value settle abandon wait | `value.abandonMs` | 3000 | [V] |
| 02-combat/circular/journal.js:9, 11 | partition `cargo-1`; planet `planet-1`; economy `circular-test-v1` | ids baked into the value path | `value.partition`, `planet.id`, `economy.id` | as listed | [R M] |
| 02-combat/circular/journal.js:66 | extract manifest 1 to 16 holds | manifest size | `cargo.extract.maxHolds` | 16 | [R M] |
| 02-combat/circular/journal.js:72, 88, 113 | 128 commands or effects per tick | per-tick batch | `value.batch.maxEffects` | 128 | [R M] |
| 02-combat/circular/cargo-store.js:11 | economy id fixed | economy id | `economy.id` | `circular-test-v1` | [R M] |
| 02-combat/circular/cargo-store.js:32 | provenance page limit 100 | page size | `cargo.history.pageSize` | 100 | [R M] |
| 02-combat/circular/cargo-store.js:71 | asset metadata max 4096 bytes | metadata cap | `cargo.asset.maxMetadataBytes` | 4096 | [R M] |
| 02-combat/circular/cargo-store.js:78 | item type `mineral` only | item types | data library `items.types` | `mineral` | [R M] |
| 02-combat/circular/cargo-store.js:106 | arithmetic cap 1e9 | value cap | `value.maxAmount` | 1000000000 | [R M] |
| 02-combat/circular/cargo-store.js:154-158 | read up to 128 assets; resolve up to 16 holds; event page 1 to 256 | query limits | `cargo.read.maxAssets`, `cargo.grant.maxHolds`, `cargo.events.pageMax` | 128; 16; 256 | [R M] |
| 02-combat/circular/contracts.js:7, 13 | grant 1 to 16 holds; `TEST_PRICES_V1 = {mineral: 1}` | custody grant limit and test price | `cargo.grant.maxHolds`, `market.price.mineral` | 16; 1 | [R M] contracts.js is a custody validator, not a contract system |
| 02-combat/circular/components.js:4 | `PRICE = 1` fallback for listed parts | fallback price | `market.defaultPrice` | 1 | [R M] |
| 02-combat/circular/store.js:8 | crystal 24; salvage 32 | market prices | data `market.prices` | 24; 32 | [R M] |
| 02-combat/circular/store.js:9, 81-82, 100 | id up to 128 chars; name up to 80; capacity default 100000, max 1e9; quantity and unit mass up to 1e6 | store limits | `cargo.limits.*` | as listed | [R M] |
| 02-combat/circular/store.js:17, 22 | busy timeout 5000 ms | SQLite busy wait | `storage.busyTimeoutMs` | 5000 | [R M] |
| 02-combat/circular/service.js:10 | token at least 32 chars | token minimum | `auth.minTokenLength` | 32 | [R M] duplicated with protocol.js:142 |
| 02-combat/circular/mining.js:6 | `RULES`: range 220; halfAngle 0.65 rad; rate 16 per s; holdCapacity 60; crystalStock 100 | mining beam and hold | `mining.beam.range`, `mining.beam.halfAngle`, `mining.beam.rate`, `ship.holdCapacity`, `world.crystal.stock` | 220; 0.65; 16; 60; 100 | [V] |
| 02-combat/circular/mining.js:14 | 3 crystals per pilot; spread 0.2 rad; distance 120 + 60 per crystal | crystal placement | `world.crystal.perSeat`, `world.crystal.spread`, `world.crystal.distance` | 3; 0.2; 120; 60 | [R M] |
| 02-combat/circular/mining.js:26 | station capacity 1000; wallet capacity 1e9 | storage and wallet caps | `orbit.storage.capacity`, `money.maxBalance` | 1000; 1000000000 | [R M] |
| 02-combat/circular/mining.js:27 | dropship hold 240 | hold capacity | `ship.holdCapacity` (dropship) | 240 | [R M] |
| 02-combat/circular/mining.js:29 | crystal capacity 1e9 | crystal cap | `world.crystal.max` | 1000000000 | [R M] |
| 02-combat/circular/mining.js:72 | edge-of-cone strength falloff 0.75 | beam falloff | `mining.beam.edgeFalloff` | 0.75 | [R M] |
| 02-combat/circular/mining.js:108-160 | `mining.effects()` turns worker frames into value effects | conductor derives value from frames | REWRITE, not a setting | n/a | [R M] rule breach |
| 02-combat/circular/mining.js:115 | wreck material value rook 100, dropship 400 (per ship) | salvage value | per-part `materialValue` in parts library | 100; 400 | [R M] |
| 02-combat/circular/sortie.js:6 | `RULES`: ascentSeconds 12; windowSeconds 1200; closedSeconds 1200; dockRadius 85 | orbital window and descent | `window.openSec`, `window.closedSec`, `descent.ascentSec`, `dock.radius` | 1200; 1200; 12; 85 | [V] rundown says "20 min each, settings" |
| 02-combat/circular/sortie.js:8 | garage `recharge 5`, `repair 5`, `repairSeconds 12` | garage prices and repair time | `garage.price.recharge`, `garage.price.repair`, `garage.repairSec` | 5; 5; 12 | [V] |
| 02-combat/circular/sortie.js:12 | docked recharge: surface `rate 12`, `efficiency 0.85`; orbit `rate 36`, `efficiency 1` | recharge rates | `garage.charge.surface.rate`, `.surface.efficiency`, `garage.charge.orbit.rate`, `.orbit.efficiency` | 12; 0.85; 36; 1 | [V] |
| 02-combat/circular/sortie.js:15 | default 2 charge slots; rate factor 1 | charge slots | `garage.charge.defaultSlots`, `garage.charge.rateFactor` | 2; 1 | [V] |
| 02-combat/circular/sortie.js:227 | price `max(1, round(base / efficiency))` | price floor | `garage.price.min` | 1 | [R M] |
| 02-combat/circular/sortie.js:259 | `FIT_SPREAD = 16`, `OPS_BUDGET = 4` | fit work spread per tick | `fit.spreadTicks`, `fit.opsBudget` | 16; 4 | [R M] should go off the worker |
| 02-combat/circular/sortie.js:264-265 | size tier fallbacks 0.5 and 1.4; 4 damage levels | ship size tiers | data library | 0.5; 1.4; 4 | [R M] |
| 02-combat/circular/sortie.js:308 | `XP_EVERY = 16` ticks | crew XP cadence | delete (XP from commands) | 16 | [R M] |
| 02-combat/circular/sortie.js:309 | skill XP thresholds `[0,600,1800,4200,9000]`; quality `[0,.7,.8,.9,.95,1]`; start level 1 | crew skill curve | `crew.skill.xpThresholds`, `crew.skill.quality`, `crew.skill.startLevel` | as listed | [R M] duplicated in `core-scales` pack |
| 02-combat/circular/sortie.js:315 | default station hp 10 | station hit points | `ship.station.defaultHp` | 10 | [R M] |
| 02-combat/circular/sortie.js:386-388 | bay geometry 2.2 and 1.8 unit radii | bay door geometry | `hangar.bay.*` | 2.2; 1.8 | [R M] |
| 02-combat/circular/persistent-server.js, round.js:5 | unload 60 s, exit 2 s, ascent 12 s, window 1200 s, dock 110, mine range 220, half angle pi/4, rate 16, drain 0.5 | dead file | delete | n/a | [R M] round.js looks unused |
| 02-combat/circular/round.js:22, 85 | 5 crystals per player; stock 100; distance 130 + 38 per crystal; wreck 400/100 | dead file | delete | n/a | [R M] |
| 02-combat/circular/cargo-service.js:11 | start account 3 rooks, capacity 1000 | starting account | `account.start.*` | 3; 1000 | [R M] dead harness |
| 02-combat/circular/cargo-service.js:19-22 | sell 100 per sale at 1 credit; build cost 40, max 6 bays; buy cost 10 for 10 units; storage upgrade 50 for +500 | market and hangar prices | `market.*`, `hangar.buildCost`, `hangar.maxBays` | as listed | [R M] dead harness |
| 02-combat/circular/cargo-service.js:28-29 | hold capacity 240 dropship / 60 rook | hold sizes | `ship.holdCapacity` | 240; 60 | [R M] |
| 02-combat/circular/cargo-service.js:47 | wreck pool 50% | salvage pool share | `salvage.materialPoolFraction` | 0.5 | [R M] |
| 02-combat/circular/cargo-service.js:64 | bus request timeout 2000 | RPC timeout | `rpc.timeoutMs` | 2000 | [R M] |
| 02-combat/circular/journal-service.js:10, journal-worker.js:25 | id `journal-1`; heartbeat 1000 | instance id and beat | `service.instanceId`, `monitor.beat.ms` | `journal-1`; 1000 | [R M] |
| 02-combat/circular/cargo-worker.js:18-19 | id `cargo-1`; heartbeat 1000 | instance id and beat | `service.instanceId`, `monitor.beat.ms` | `cargo-1`; 1000 | [V] |
| 02-combat/circular/harness-service.js:5 | default partition `cargo-1` | partition default | `cargo.partition` | `cargo-1` | [R L] duplicated |
| 02-combat/server.js:558 | `'circular.v1.cargo.provenance.cargo-1'`, sender `'G'`, 2000 ms | provenance query | `cargo.partition`, `rpc.timeoutMs` | `cargo-1`; 2000 | [V] |
| 02-combat/circular/checkpoint.js:43 | max raw slice 64 MiB | checkpoint size | `recovery.slice.maxBytes` | 64 MiB | [R M] (also Area 2) |

Area 4 subtotal: see totals.
