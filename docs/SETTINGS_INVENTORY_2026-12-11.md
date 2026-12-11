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

1. **The weather clocks disagree.** Planetary band weather: server `planet-weather.js` sends one map per 11.5 s with a lead of 1, while the browser preview `bands-worker.js` uses a lead of 2. `WX_PER_TICK = 3` appears in four files. See the weather section.
2. **`PLAY_TICK_MS` has two clamps.** `play-shard-conductor.js:16` clamps 50 to 400 ms. `circular/recorder-config.js:15` reads the same env var with a clamp of 10 to 1000. The recorder restore cadence is derived from it.
3. **The sim tunables are duplicated across prototypes with different defaults.** `02-combat/sim.js`, `05-extraction/sim.js` and `01-juggle/sim.js` each carry their own copy, e.g. `momentumDrain` 0.0275 / 0.055 / 0.065 and `arenaRadius` 560 / 560 / 480. The list is in the duplicates section.
4. **Duplicated defaults with no shared source:** `fleetDeploySec` 20 (`sim.js:100` and `combat.html:303`), `WX_PER_TICK` 3 (`server.js:60`, `combat.html:578`, `play-shard-conductor.js:207`, `geographic-weather.js:47`), and planet seed 42 (`server.js:319`) against sim seed 4242 (`play-shard-conductor.js:48`).
5. **The sim loop is paced by the snapshot rate.** `server.js:252` sets the loop interval to `1000 / SNAP_HZ`, so changing the delivery rate also changes the simulation pace. Probably should be a separate `sim.tickRate` read.
6. **Seat and team counts are baked in.** `new Array(8)`, `[false,false]`, `seat & 1` and "exactly 2 workers" checks appear in at least 6 files.

## Totals per area

Counts are table rows. A row can bundle several numbers (for example the 68 sim tunables sit in 68 rows, but the CLASSES row covers about 200 numbers), so the number count is higher than the row count.

| area | rows | verified in this pass [V] | from review parts [R] |
| :--- | ---: | ---: | ---: |
| Area 1: Server core, conductor, coordinator | 68 | 43 | 25 |
| Area 2: Workers and simulation (sim.js, circular workers, bench workers) | 130 | 93 | 36 |
| Area 3: Gateway and network | 51 | 34 | 17 |
| Area 4: Value, cargo, mining, journal, sortie | 48 | 9 | 39 |
| Area 5: Weather (planet bands, geo regional and local, battle sky, client) | 124 | 106 | 17 |
| Area 6: Client and renderer (browser, 02-combat) | 58 | 23 | 33 |
| Area 7: Shared libraries (shared/, excluding wx) | 33 | 1 | 30 |
| Area 8: Standalone prototypes (01, 03, 04, 05, 06, 09, 10) | 10 | 5 | 5 |
| **Total** | **522** | **314** | **202** |

Not counted above: the 33 rows in "Duplicated numbers and conflicts" (cross-references) and the coverage-gap list.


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
| 02-combat/play-shard-conductor.js:194, 196 | `sleep(100)` pause and mode poll | idle loop poll | `tick.idlePollMs` | 100 | [V] |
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

Area 1 subtotal: 68 rows (43 verified, 25 from review parts).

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
| 02-combat/sim.js:1346 | `if (this.benchmarkNoAutonomy \|\| u.tier === 2 \|\| (u.tier === 1 && (this.tick & 1) === 1)) return` | tier 2 (dormant) never acts on its own; tier 1 (reduced) acts every 2nd tick | `gating.reducedEvery`, `gating.dormantActs` | 2; false | [V] **conflict**: tooltip at `sim.js:104` says the dormant tier acts "every 4th tick" |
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

Area 2 subtotal: 130 rows (93 verified, 36 from review parts).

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
| 02-combat/server.js:458, 461 | `now - geoStatusAt < 3000` (geo status age); `now - x.t < 4000` (recent system procs) | monitor windows | `monitor.geoStatusMs`, `monitor.recentWindowMs` | 3000; 4000 | [V] |
| 02-combat/server.js:553-558 | cargo sender `'G'`, `authorityEpoch:0` | provenance request | n/a | n/a | [V] |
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
| 02-combat/server.js:318-320 | `AMANN_PLANET_WEATHER === '0'` turns planet weather off | weather on/off switch | `weather.planet.enabled` | 1 | [V] env exists |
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

Area 3 subtotal: 51 rows (34 verified, 17 from review parts).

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
| shared/inventory/store.js:8 | crystal 24; salvage 32 | market prices | data `market.prices` | 24; 32 | [R M] |
| shared/inventory/store.js:9, 81-82, 100 | id up to 128 chars; name up to 80; capacity default 100000, max 1e9; quantity and unit mass up to 1e6 | store limits | `cargo.limits.*` | as listed | [R M] |
| shared/inventory/store.js:17, 22 | busy timeout 5000 ms | SQLite busy wait | `storage.busyTimeoutMs` | 5000 | [R M] |
| shared/inventory/service.js:10 | token at least 32 chars | token minimum | `auth.minTokenLength` | 32 | [R M] duplicated with protocol.js:142 |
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
| (not in tree) round.js:5 | Cited by part M: unload 60 s, ascent 12 s, window 1200 s, dock 110, mine range 220, rate 16, drain 0.5. The file is not under `prototypes/` on 2026-12-11 | dead (per part M) | confirm and delete the reference | n/a | [R M] |
| (not in tree) round.js:22, 85 | 5 crystals per player; stock 100; distance 130 + 38 per crystal; wreck 400/100 | dead file | delete | n/a | [R M] |
| (not in tree) cargo-service.js:11 | start account 3 rooks, capacity 1000 | starting account | `account.start.*` | 3; 1000 | [R M] dead harness |
| (not in tree) cargo-service.js:19-22 | sell 100 per sale at 1 credit; build cost 40, max 6 bays; buy cost 10 for 10 units; storage upgrade 50 for +500 | market and hangar prices | `market.*`, `hangar.buildCost`, `hangar.maxBays` | as listed | [R M] dead harness |
| (not in tree) cargo-service.js:28-29 | hold capacity 240 dropship / 60 rook | hold sizes | `ship.holdCapacity` | 240; 60 | [R M] |
| (not in tree) cargo-service.js:47 | wreck pool 50% | salvage pool share | `salvage.materialPoolFraction` | 0.5 | [R M] |
| (not in tree) cargo-service.js:64 | bus request timeout 2000 | RPC timeout | `rpc.timeoutMs` | 2000 | [R M] |
| 02-combat/circular/journal-service.js:10, journal-worker.js:25 | id `journal-1`; heartbeat 1000 | instance id and beat | `service.instanceId`, `monitor.beat.ms` | `journal-1`; 1000 | [R M] |
| 02-combat/circular/cargo-worker.js:18-19 | id `cargo-1`; heartbeat 1000 | instance id and beat | `service.instanceId`, `monitor.beat.ms` | `cargo-1`; 1000 | [V] |
| 02-combat/circular/harness-service.js:5 | default partition `cargo-1` | partition default | `cargo.partition` | `cargo-1` | [R L] duplicated |
| 02-combat/server.js:558 | `'circular.v1.cargo.provenance.cargo-1'`, sender `'G'`, 2000 ms | provenance query | `cargo.partition`, `rpc.timeoutMs` | `cargo-1`; 2000 | [V] |
| 02-combat/circular/checkpoint.js:43 | max raw slice 64 MiB | checkpoint size | `recovery.slice.maxBytes` | 64 MiB | [R M] (also Area 2) |

Area 4 subtotal: 48 rows (9 verified, 39 from review parts).

---

## Area 5: Weather (all rates and timers in one place)

A full rate list, layer by layer, is in the section "Weather tick and refresh rates" below. This table gives every number with its file.

### 5a. Planetary band weather (one planet, server thread, browser preview)

| file:line | current value | what it controls | suggested setting | suggested default | notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| shared/wx/planet-weather.js:19 | `SUB = 16` | weather ticks per map (one map per sim step) | `weather.planet.subTicksPerStep` | 16 | [V] same value as `bands-worker.js:12` |
| shared/wx/planet-weather.js:19 | `LEAD = 1` | maps sent ahead of "now" (server) | `weather.planet.leadMaps` | 1 | [V] **conflicts** with `bands-worker.js:12` LEAD 2 |
| shared/wx/planet-weather.js:25 | `ms = max(50, round(1000 * dt * 23))` = 11500 ms | wall time per sim step (one map) | `weather.planet.msPerStep` (derived) | 11500 | [V] comment says "one step = 11.5 game seconds"; code uses it as wall ms. check units |
| shared/wx/planet-weather.js:38 | `setTimeout(loop, max(20, ...))` | wake-up timer for the next map | derived | n/a | [V] catches up if late (never skips a map) |
| shared/wx/planet-weather.js:44 | `warmup = 120` steps | sky warm-up before the first map | `weather.planet.warmupSteps` | 120 | [V] about 1 sky minute per the comment |
| shared/wx/planet-weather.js:44 | `seed = 42` | default planet seed | `weather.planet.seed` | 42 | [V] server passes `AMANN_PLANET_SEED \|\| 42` (`server.js:319`) |
| shared/wx/planet-weather.js:44 | `msPerStep` override (tests only) | pace override | `weather.planet.msPerStepOverride` | unset | [V] |
| 02-combat/server.js:319-320 | `startPlanetWeather({seed, onMap: broadcast('wx-rad', m)})` | server sends every map to every screen | n/a | n/a | [V] `AMANN_PLANET_WEATHER=0` turns it off (`server.js:319`) |
| shared/wx/bands-worker.js:12 | `SUB = 16`, `LEAD = 2` | browser preview: maps ahead | `weather.preview.leadMaps` | 2 | [V] **conflicts** with planet-weather LEAD 1 |
| shared/wx/bands-worker.js:27 | `setTimeout(loop, ms / 2)` | browser preview wake-up, half a step | derived | 5750 | [V] |
| shared/wx/bands-worker.js:34 | same `ms = max(50, round(1000*dt*23))` | browser preview pace | derived | 11500 | [V] duplicated formula |
| shared/wx/bands.js:239 | `GAME_SECONDS_PER_SKY_SECOND = 23` | game clock: 23 game s per sky s | `weather.clock.gameSecondsPerSkySecond` | 23 | [V] |
| shared/wx/bands.js:240 | `PLANET_CIRCUMFERENCE_M = 1609344 * PI`; `DETAIL_FLOOR_M = 25`; `DETAIL_MAX_LAYERS = 12` | planet size (1000 miles), detail floor, layers | `planet.diameterMiles` 1000, `weather.detail.floorM` 25, `weather.detail.maxLayers` 12 | as listed | [V] |
| shared/wx/bands.js:19 | `dt = 0.5` | weather seconds per sim step | `weather.step.dtSec` | 0.5 | [V] drives the step rate |
| shared/wx/bands.js:20-21 | `nx = 256`, `ny = 128` | grid size (about 20 km cells) | `weather.grid.nx`, `weather.grid.ny` | 256; 128 | [V] reset-only |
| shared/wx/bands.js:22 | `bands = 8` (2 to 20) | number of jets | `weather.bands.count` | 8 | [V] reset-only |
| shared/wx/bands.js:23-24 | `jetSpeed = 6` cells per weather s; `drift = -2` | jet and rotation speed | `weather.jet.speed`, `weather.drift` | 6; -2 | [V] |
| shared/wx/bands.js:25 | `jetWobble = 0.25` | north-south meander | `weather.jet.wobble` | 0.25 | [V] |
| shared/wx/bands.js:27-31 | `rollCells 6`, `rollStrength 0.8` (cells per weather s), `rollSpan 2`, `rollDrift 1`, `rollVariety 0.6` | overturning cells | `weather.roll.cells`, `.strength`, `.span`, `.drift`, `.variety` | 6; 0.8; 2; 1; 0.6 | [V] |
| shared/wx/bands.js:32 | `eddyWander = 3` | storm north-south drift | `weather.eddy.wander` | 3 | [V] |
| shared/wx/bands.js:33 | `eddyRate = 0.6` per weather s | eddy birth rate | `weather.eddy.rate` | 0.6 | [V] |
| shared/wx/bands.js:34-36 | `eddyStrength 25`, `eddyCore 3` cells, `eddyReach 0.5` | eddy shape | `weather.eddy.strength`, `.core`, `.reach` | 25; 3; 0.5 | [V] |
| shared/wx/bands.js:37 | `eddyLife = 60` weather s | eddy fade time | `weather.eddy.lifeSec` | 60 | [V] |
| shared/wx/bands.js:38-39 | `maxEddies 160`; `mergeDist 2.5` cells | eddy cap and merge | `weather.eddy.max`, `.mergeDist` | 160; 2.5 | [V] |
| shared/wx/bands.js:40-42 | `reactMix 0.25`, `reactRate 0.01` per weather s, `crystalYield 1` | gas reaction | `weather.react.mix`, `.rate`, `.crystalYield` | 0.25; 0.01; 1 | [V] |
| shared/wx/bands.js:43-47 | `lowPressure 0.6`, `spawnFill 0.6`, `spawnRadius 2`, `stormStrength 90`, `stormGap 8` | storm spawning | `weather.spawn.lowPressure`, `.fill`, `.radius`, `.stormStrength`, `.gap` | as listed | [V] |
| shared/wx/bands.js:48-51 | `exposure 1`, `bubbleSize 3`, `cohesion 0.3`, `sharpen 1` | gas shape | `weather.gas.exposure`, `.bubbleSize`, `.cohesion`, `.sharpen` | as listed | [V] |
| shared/wx/bands.js:54-62 | 4 gases fixed (`GASES`, `% 4`, `Float32Array` x 4); seed salt `0xB4D5` | radiation types | data (keep number frozen) | 4 | [V] a fifth type needs code |
| shared/wx/bands.js:85-91 | second roll set `n+2+(seed%3)`, span x1.6, drift x-1.7, strength x0.7, `1-0.4*variety` | shape constants | `weather.rollVariety.*` | as listed | [R O] |
| shared/wx/bands.js:132, 177, 101, 154, 252 | eddy cull `eddyStrength*0.05`; cohesion cap 0.24; reach cut `9 R^2`; MacCormack 0.5; grain blend 0.6/0.4 | numerical constants | `weather.numeric.*` | as listed | [R O] tuning, not design |
| shared/wx/rad-map.js:23 | `Q = 16` map units per cell | map resolution | `weather.radMap.q` | 16 | [V] |
| shared/wx/rad-map.js:24 | `SIMPLIFY = 0.35` cells | outline simplification | `weather.radMap.simplify` | 0.35 | [V] |
| shared/wx/rad-map.js:25 | `MIN_AREA = 1.5` cells | smallest speck kept | `weather.radMap.minArea` | 1.5 | [V] |
| shared/wx/rad-map.js:26 | `LEAD = 0.04` | gas must lead by this share to own a cell | `weather.radMap.leadShare` | 0.04 | [V] name clash with map LEAD |
| shared/wx/rad-map.js:95 | `Int8` clamp ±127 | move clamp on the wire | `weather.radMap.maxMove` | 127 | [V] |
| shared/wx/front-danger.js:20 | `MARGIN = 2` map units (1/16 cell) | danger margin at each boundary | `weather.danger.margin` | 2 | [V] |
| shared/wx/front-danger.js:21 | `FRONT_FILL = 1000` per s | meter fill inside a front, full in 1 s | `weather.danger.frontFill` | 1000 | [V] |
| shared/wx/front-danger.js:22 | `MARGIN_FILL = 450` per s | fill in a margin, full in about 2.2 s | `weather.danger.marginFill` | 450 | [V] |
| shared/wx/front-danger.js:23 | `DRAIN = 400` per s | empty from full in 2.5 s | `weather.danger.drain` | 400 | [V] |
| shared/wx/front-danger.js:24 | `SHOCK = 250` per radiation change | meter jump on a change | `weather.danger.shock` | 250 | [V] |
| shared/wx/front-danger.js:25-26 | `FULL = 1000`; `CAP = 1600` | damage threshold and meter cap | `weather.danger.full`, `.cap` | 1000; 1600 | [V] |
| shared/wx/front-danger.js:27 | `DAMAGE_PER_S = 12` hull points per s at FULL + 1000 | damage rate | `weather.danger.damagePerSec` | 12 | [V] |
| shared/wx/render.js:19 | RGB per gas | colours | data pack | n/a | [R O] |
| shared/wx/planet-globe.js | light direction `[-0.55, 0.45, 0.70]` | globe lighting | `view.globe.light` | as listed | [V] client art |

### 5b. Geo weather service (regional and local tiles, per the geo design)

| file:line | current value | what it controls | suggested setting | suggested default | notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| shared/wx/geo/model.js:11 | `LOCAL_TICK = {min 16, max 4000, default 350}` | local tile update period, ms | `weather.local.tickMs` | 350 (16 to 4000) | [V] env `WX_LOCAL_MS`; client reads these limits (`combat.html:1087-1090`) |
| shared/wx/geo/model.js:12 | `REGIONAL_TICK = {min 350, max 4000, default 750}` | regional update period, ms | `weather.regional.tickMs` | 750 (350 to 4000) | [V] env `WX_REGION_MS` |
| shared/wx/geo/model.js:14-19 | `validWeatherTiming` checks integer and range | validation | keep | n/a | [V] |
| shared/wx/geo/model.js:20-22 | `FIELDS = 5`, `GRID = 3`, tile values 45 | fields and tile grid | `weather.geo.fields`, `weather.geo.grid` | 5; 3 | [V] |
| shared/wx/geo/model.js:25 | `EFFECT_LIFETIME = 120 * 1000` ms | detonation effect lifetime | `weather.effect.lifetimeSec` | 120 | [V] |
| shared/wx/geo/model.js:26 | `ZONES = 'ABCD'` | fixed zones | obsolete (zones are a design miss) | n/a | [V] part O: retire |
| shared/wx/geo/model.js:40-43 | tiles 48 x 24 (env `WX_TILE_COLUMNS`, `WX_TILE_ROWS`, limits 4..96, 2..48); regions 2 x 2 (env `WX_REGION_COLUMNS/ROWS`, limits 1..8) | tile grid and region grid | `weather.tiles.columns`, `.rows`, `weather.regions.columns`, `.rows` | 48; 24; 2; 2 | [V] |
| shared/wx/geo/model.js:90-91 | 12 storms; season period 220 s | storms and seasons | `weather.storms.count`, `weather.season.periodSec` | 12; 220 | [R O] |
| shared/wx/geo/model.js:123-139 | ambient 0.012 and 0.12; storm proximity `0.18 + 0.82`; power 7 | climate shaping | `weather.climate.*` | as listed | [R O] |
| shared/wx/geo/model.js:171-187 | noise 27, 21, 9, 15000; amplitude 0.022; anomaly 0.24 and 0.4; quantise 32 | field noise | `weather.noise.*`, `weather.quantise` | as listed; 32 | [R O] |
| shared/wx/geo/services.js:12 | `PLANET_MS = 5000` | planet state advance period | `weather.planet.periodMs` (geo) | 5000 | [V] `setInterval(advance, period)` at line 43 |
| shared/wx/geo/services.js:13 | `REGION_MS = REGIONAL_TICK.default` (750) | regional default | `weather.regional.tickMs` | 750 | [V] |
| shared/wx/geo/services.js:14 | `COOLDOWN_MS = 2800` | tile retire cooldown | `weather.tile.cooldownMs` | 2800 | [V] |
| shared/wx/geo/services.js:15 | `LOCAL_SLOTS = 2` | local weather slots | `weather.local.slots` | 2 | [V] |
| shared/wx/geo/services.js:98 | `localTimeout = 400` | local batch timeout | `weather.local.timeoutMs` | 400 | [V] |
| shared/wx/geo/services.js:130 | `bus.request(planet.get, {}, 400)` | planet fetch timeout | `rpc.weatherPlanet.timeoutMs` | 400 | [V] |
| shared/wx/geo/services.js:196, 282, 314 | "fresh" if `now - planet.at < PLANET_MS * 3` (15 s) | planet staleness | `weather.planet.staleMult` | 3 | [V] 15 s total |
| shared/wx/geo/services.js:287 | `Math.round(value * 32) / 32` | node quantisation for visual | `weather.visual.quantum` | 32 | [V] |
| shared/wx/geo/services.js:289 | visual republish if changed or `>= 1700` ms | visual republish | `weather.visual.minPeriodMs` | 1700 | [V] |
| shared/wx/geo/services.js:293 | `validForMs = max(4000, period + 2000)` | visual validity | `weather.visual.validMinMs` | 4000 | [V] |
| shared/wx/geo/services.js:296 | influence `min(0.15, pressure * 0.002)` | pressure feedback to planet | `weather.influence.gain`, `.cap` | 0.002; 0.15 | [V] |
| shared/wx/geo/services.js:421 | `setInterval(report, 1000)` | region status report | `weather.region.reportMs` | 1000 | [V] |
| shared/wx/geo/services.js:452 | `setInterval(..., 1000)` | local status report | `weather.local.reportMs` | 1000 | [V] |
| shared/wx/geo/services.js:382, 417 | `setInterval(runLocal, localPeriod)`; `setInterval(runRegional, period)` | local and regional loop periods | derived from above | 350; 750 | [V] |
| shared/wx/geo/services.js:390-400 | live retune of `localTickMs`, `regionalTickMs` from message | runtime change | keep | n/a | [V] |
| shared/wx/geo/protocol.js:5 | `LEASE_MS = 4500` | tile lease | `weather.lease.ms` | 4500 | [V] |
| shared/wx/geo/protocol.js:6 | `BATCH = 64` | tiles per batch | `weather.batch.tiles` | 64 | [V] |
| shared/wx/geo/ship-client.js:7 | `HEARTBEAT_MS = 1000` | ship client heartbeat | `weather.client.heartbeatMs` | 1000 | [V] |
| shared/wx/geo/ship-client.js:8 | `REQUEST_MS = 350` | ship client request timeout | `weather.client.requestMs` | 350 | [V] |
| shared/wx/geo/ship-client.js:12 | `radius = 1`, `leadSeconds = 0.75` | interest radius and look-ahead | `weather.interest.radius`, `weather.client.leadSec` | 1; 0.75 | [V] |
| shared/wx/geo/ship-client.js:205 | `setInterval(pump, 110)` | ship client pump | `weather.client.pumpMs` | 110 | [V] |
| shared/wx/geo/ship-client.js:44 | midpoint sample at 0.5 of ship step | sampling | n/a | 0.5 | [V] averaging, excluded |
| 02-combat/geographic-weather-service.js:41-42 | `WX_REGION_MS` default 750 (350..4000); `WX_LOCAL_MS` default 350 (16..4000) | service start-up periods | `weather.regional.tickMs`, `weather.local.tickMs` | 750; 350 | [V] env exists |
| 02-combat/geographic-weather-service.js:61-62 | idle report `setInterval(..., 3000)`; idle if no status for 6000 ms | service status | `weather.geo.idleReportMs`, `weather.geo.idleStaleMs` | 3000; 6000 | [V] |
| 02-combat/geographic-weather.js:21 | `WX_INTEREST_RADIUS` default 1 (0 to 2); `WX_GEO` switch | interest radius and on/off | `weather.interest.radius` | 1 | [V] |
| 02-combat/geographic-weather.js:47 | `Date.now() - legacyAt < 1800`; tick divisor `/3` | legacy freshness and weather ticks per battle tick | `weather.legacy.staleMs`, `weather.battle.ticksPerWeatherTick` | 1800; 3 | [V] |
| 02-combat/geographic-weather.js:85 | clamp 0.45 to 2.1 | effect multiplier clamp | `weather.effect.clamp` | 0.45 to 2.1 | [R O] |
| 02-combat/geographic-weather.js:88 | detonation threshold 25 damage; disturbance `damage/240`; cap 0.24 | detonation effect | `weather.disturbance.threshold`, `.divisor`, `.cap` | 25; 240; 0.24 | [R O] |
| 02-combat/geographic-weather.js:10-16 | `neutral` profile; zone profile factors 0.35, 0.65 | weather profile | data | n/a | [R O] |
| 02-combat/modules/fleet-equipment.js:9-26 | zone affinities A to D 0.67 to 1.31 | equipment affinity | data pack | n/a | [R O] |

### 5c. Battle sky (agents.js and the combat sim's client, still wired)

| file:line | current value | what it controls | suggested setting | suggested default | notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 02-combat/server.js:59 | `WX_LEAD = 2` keyframes | keyframes the sky runs ahead | `weather.battle.leadKeyframes` | 2 | [V] duplicated: `agents.js:26` default 2 |
| 02-combat/server.js:60 | `WX_PER_TICK = 3` battle ticks per weather tick | battle-to-weather tick ratio (30 Hz battle, 10 Hz weather) | `weather.battle.ticksPerWeatherTick` | 3 | [V] duplicated: `combat.html:578`, `play-shard-conductor.js:207, 230`, `geographic-weather.js:47` |
| 02-combat/server.js:112 | `kfEvery: 5` weather ticks per keyframe | keyframe cadence (0.5 s at 10 Hz) | `weather.battle.keyframeEveryTicks` | 5 | [V] duplicated: `agents.js:26` default 5 |
| 02-combat/server.js:110 | `createWeatherClient(bus, {res: 16})` | sample resolution | `weather.battle.sampleRes` | 16 | [V] |
| 02-combat/server.js:324 | `Math.min(6000, validForMs \|\| 4000)` | how old a geo hello can be | `weather.geo.helloMaxAgeMs` | 6000 | [V] |
| 02-combat/server.js:663 | timing request 500 ms | regional timing RPC | `rpc.weatherTiming.timeoutMs` | 500 | [V] |
| 02-combat/server.js:615 | keyframe fetch 1000 ms; re-ask gap 1000 ms at combat.html:1172 | keyframe RPC and throttle | `rpc.weatherKeyframe.timeoutMs`, `weather.keyframe.askGapMs` | 1000; 1000 | [V] |
| 02-combat/play-shard-conductor.js:54 | `setInterval(announce, 2000)` | world announce | `weather.announce.periodMs` | 2000 | [V] |
| 02-combat/play-shard-conductor.js:207, 230 | `Date.now() - legacyClockAt < 1800`; `wx.clock` at `(tick - start)/3` | legacy clock | `weather.legacy.staleMs` | 1800 | [V] |
| shared/wx/agents.js:26 | defaults `kfEvery 5`, `lead 2` | keyframe defaults | as above | 5; 2 | [V] |
| shared/wx/agents.js:66 | `regionSize 250`, `res 32`, `D 24`, `warpScale 70`, `warpPeriod 60`, `keepBehind 2` | sky tile and warp | `weather.battle.regionSize`, `.res`, `.warp.*`, `.keepBehind` | as listed | [V] line 66 defaults |
| shared/wx/agents.js:371-372 | size clamps 1000..5000; parcels 3..40 | blob sky limits | obsolete | n/a | [R O] |
| shared/wx/agents.js:41-43 | `target = floor(worldTick) + lead*K`; guard 100000 steps | catch-up loop | `weather.battle.catchupGuard` | 100000 | [V] |
| 02-combat/combat.html:578 | `WX_PER_TICK = 3` | client copy of the battle-to-weather ratio | server sends it | 3 | [V] duplicate |
| 02-combat/combat.html:1545-1549 | weather interpolation clamps: `wxLastTick - wxTick < 3`, `wxLastTick - sim.tick < 6` | smoothing guard | `weather.interp.maxBackTicks`, `.maxLeadTicks` | 3; 6 | [V] |
| 02-combat/combat.html:1552 | `wxRenderer.view.every = interpolate ? 1 : 2` | redraw every N frames | `view.weather.everyFrames` | 1 or 2 | [V] |
| 02-combat/combat.html:560 | `Wx.render.createRenderer({dim 0.55, pixel 4, every 2})` | weather renderer | `view.weather.dim`, `.pixel`, `.everyNFrames` | 0.55; 4; 2 | [V] |
| 02-combat/combat.html:562-563 | GPU weather `dim 0.55`, `spacing 14`, `veil true` | GPU weather | `view.weather.gpu.dim`, `.spacing` | 0.55; 14 | [R N] |
| 02-combat/combat.html:378 | weather timing presets: "≈30 Hz" = 33 ms, "≈60 Hz" = 16 ms | client timing buttons | `view.weather.presets` | 33; 16 | [V] |
| 02-combat/combat.html:1089-1090 | slider bounds from `LOCAL_TICK`, `REGIONAL_TICK` | client reads the geo limits | keep (single source) | n/a | [V] good example |
| 02-combat/combat.html:1172 | `wxAsked` throttle 1000 ms | re-ask a keyframe gap | `weather.keyframe.askGapMs` | 1000 | [V] |
| 02-combat/combat.html:1166 | `wx-rad` SSE: keeps 1 previous map | map retention | `weather.map.keep` | 1 | [V] |
| 02-combat/combat.html:1553 | `setTime(wxTick / WX_PER_TICK)` | battle tick to weather tick | as above | 3 | [V] |
| 02-combat/server.js:191 | `setInterval(perf, 500)` | perf report | `monitor.perf.reportMs` | 500 | [V] |
| shared/wx/global.js, field.js, agents.js (blob sky), render.js, gpu.js | blob sky models | "three older weather models still wired" per part O | RETIRE | n/a | [R O] server.js lines 46-57 still serve them |

### 5d. Client display of weather (browser)

| file:line | current value | what it controls | suggested setting | suggested default | notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 02-combat/aa-planet.js:24 | `WINDOW = 1200`, `CYCLE = 2400` | orbital window display | server sends it | 1200; 2400 | [V] duplicated: `combat.html:1266`, `aa-orbital-bridge.js:12`, `aa-combat-model.js:3` |
| 02-combat/aa-planet.js:25 | `RANGE = 40` degrees | landing range | `descent.landingRangeDeg` | 40 | [R N] |
| 02-combat/aa-planet.js:53 | texture 512 x 256 | globe texture | `view.globe.textureW`, `.textureH` | 512; 256 | [V] |
| 02-combat/aa-planet.js:67, 71 | repaint shell if shapes moved and `>= 250` ms | globe repaint | `view.globe.repaintMs` | 250 | [V] |
| 02-combat/aa-planet.js:193 | lens refresh `>= 200` ms | lens redraw | `view.globe.lensMs` | 200 | [V] |
| 02-combat/aa-planet.js:209 | frame gap 40 ms in descent, 70 ms otherwise | globe frame cap (25 fps / 14 fps) | `view.globe.frameGapMs.descent`, `.normal` | 40; 70 | [V] |
| 02-combat/aa-planet.js:74 | `new G(400, TILT)`, `new G(300, TILT)` | globe size | `view.globe.radius` | 400; 300 | [V] |
| 02-combat/aa-planet.js:87 | local worker warmup 120 seed `amann` | local sim copy in the client | remove (client must not run the sim) | n/a | [R N] |
| 02-combat/aa-planet.js:23, 41-43 | window rules copied; target lon/lat from `hash(cycle)`; lat spread 13 | landing target | server sends the target | 13 | [R N] |
| 02-combat/aa-planet.js:144 | 7 descent rings | rings drawn | `view.globe.descentRings` | 7 | [R N] |
| 02-combat/aa-planet.js:148 | 41 samples along the arc (`i <= 40`) | arc sampling | `view.globe.arcSamples` | 40 | [V] |
| 02-combat/aa-planet.js:157 | 6 sparkles; `now/4000` spin | globe effect | `fx.sparkles` | 6 | [V] art |
| 02-combat/aa-combat-hud.js:50 | poll `setInterval` (period not read in this pass) | HUD poll | check | n/a | [V] line only |

### 5e. Standalone weather labs (not in the live server)

| file | current | notes |
| :--- | :--- | :--- |
| 08-weather/weather.html, band-lab.html, storm-lab.html | 8 value entries in `weather.html` alone; labs not re-read | [V] line count only. They are test rigs for the bands model and should read `bands.js` TUNABLES, not copy them. |
| 08-weather/test.js | excluded (test file) | n/a |

Area 5 subtotal: 124 rows (106 verified, 17 from review parts).

---

### Weather tick and refresh rates (every rate, layer by layer)

**Units:** "Hz" = ticks per second. "ms" = wall-clock milliseconds. "weather s" = bands model seconds (one step = `dt` = 0.5 weather s).

**Planetary band layer (one planet for everyone, server thread)**
- Sim step: `dt = 0.5` weather s per step (`bands.js:52`). Wall time per step: `round(1000 * 0.5 * 23)` = **11,500 ms** (`planet-weather.js:25`). One map per step, so **one rad map per 11.5 s**.
- Weather tick (sub-step): `11500 / SUB(16)` = **718.75 ms** per weather tick (`msPerTick` in each map). A map is valid for 16 ticks (11.5 s).
- Map lead on the server: **1 map** ahead (`planet-weather.js:19`, LEAD = 1).
- Server wake-up timer: `setTimeout` for the next map boundary, minimum 20 ms (`planet-weather.js:38`); catches up if late, never skips a map.
- Warm-up before the first map: **120 steps**, run at worker start (not waited for in wall time). `planet-weather.js:5` says it is about 1 sky minute, which is 120 x 0.5 sky s.
- Broadcast: each map is sent to every screen as `wx-rad` (SSE) and the latest map is replayed to a new screen (`server.js:319-324`).
- Browser preview (`bands-worker.js`, local only, not the server's authority): same SUB 16, **lead 2**, wake-up every **5,750 ms** (`ms / 2`).

**Planetary geo layer (the older planet clock, to be retired per part O)**
- Planet state advance: **every 5,000 ms** (`services.js:12, 43`), so 0.2 Hz.
- Planet state is "fresh" for 3 x 5 s = **15 s** (`services.js:196, 282, 314`).
- Planet influence published each regional tick, capped at 0.15 (`services.js:296`).
- Planet state request timeout: **400 ms** (`services.js:130`).

**Regional layer (geo service, per region)**
- Regional tick: **750 ms** default (`model.js:12`), limits 350 to 4,000 ms, env `WX_REGION_MS`, live slider at `combat.html:379-380` (reads limits from `model.js`).
- Region status report: **1 Hz** (`services.js:421`).
- Region visual republish: when the nodes change, or at most every **1,700 ms** (`services.js:289`); valid for `max(4000, period + 2000)` ms.
- Tile cooldown before retire: **2,800 ms** (`services.js:14`).

**Local tile layer (geo service, per local slot)**
- Local tick: **350 ms** default (`model.js:11`), limits 16 to 4,000 ms, env `WX_LOCAL_MS`, presets "≈30 Hz" (33 ms) and "≈60 Hz" (16 ms) at `combat.html:378`.
- Local status report: **1 Hz** (`services.js:452`).
- Local slots: **2** (`services.js:15`).
- Local batch request timeout: **400 ms** (`services.js:98`).
- Tile lease: **4,500 ms** (`protocol.js:5`); batch size **64 tiles** (`protocol.js:6`).
- Effect lifetime (detonation): **120 s** (`model.js:25`).

**Ship weather client (geo, one per ship's shard)**
- Pump period: **110 ms** (about 9 Hz) (`ship-client.js:205`).
- Heartbeat: **1,000 ms** (`ship-client.js:7`).
- Request timeout: **350 ms** (`ship-client.js:8`).
- Look-ahead: **0.75 s** (`ship-client.js:12`).
- Interest radius: **1 tile** (0 to 2) (`ship-client.js:12`, env `WX_INTEREST_RADIUS`).
- Idle service report: **3,000 ms** period, idle if no status for **6,000 ms** (`geographic-weather-service.js:61-62`).

**Battle sky (battle sim, still wired through agents.js)**
- Battle tick: **30 Hz** (`sim.T.tickRate`).
- Weather tick: every **3** battle ticks = **10 Hz** (`server.js:60`), so one weather tick per **100 ms**.
- Keyframe: every **5** weather ticks = **0.5 s** (`server.js:112`).
- Keyframe lead: **2** keyframes ahead = **1.0 s** (`server.js:59`).
- Keyframe fetch: **1,000 ms** timeout (`server.js:615`), client re-ask throttle **1,000 ms** (`combat.html:1172`).
- Legacy clock freshness: **1,800 ms** (`play-shard-conductor.js:207`, `geographic-weather.js:47`).
- Wx world announce: **2,000 ms** (`play-shard-conductor.js:54`).
- Regional timing request: **500 ms** (`server.js:663`).

**Client rendering (browser)**
- Weather renderer redraw: every **2** animation frames (`combat.html:560`); every **1** frame when weather interpolation is on (`combat.html:1552`).
- GPU weather: each frame (`combat.html:562`).
- Globe repaint: at most every **250 ms** (`aa-planet.js:71`); lens refresh every **200 ms** (`aa-planet.js:193`).
- Globe frame gate: **40 ms** (25 fps) in descent, **70 ms** (about 14 fps) otherwise (`aa-planet.js:209`).
- Frame budget for "slow frame" count: `1000/30 + 1` = **34.3 ms** (`combat.html:611`).

**Known mismatches in this list**
1. Planet LEAD: **1** on the server, **2** in the browser preview.
2. The planetary step is paced at **11.5 s** of wall time per map, but the comment (`planet-weather.js:13`, `bands.js:238`) says one step is "11.5 game seconds". Check the intended unit before setting a `weather.planet.msPerStep` default.
3. Two planetary clocks run at once in the same server: band thread every 11.5 s, geo planet every 5 s. The geo one is to be retired.
4. The `1800` ms legacy freshness and the `15 s` geo planet staleness and `6000` ms geo hello age are three different "stale" rules for the same kind of signal.
5. `WX_PER_TICK = 3` is set in four places (server, client, conductor and geo fallback). One source is needed.

---

## Area 6: Client and renderer (browser, 02-combat)

Weather rates on the client are in Area 5 and the rate list. This area covers everything else.

| file:line | current value | what it controls | suggested setting | suggested default | notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 02-combat/combat.html:486 | imports `TUNABLES`, `CLASSES` etc. from `sim.js` | the client carries the whole simulator | remove (client draws what the server sends) | n/a | [V] part N: rule R-A breach |
| 02-combat/combat.html:537 | zoom clamp `Math.max(0.35, Math.min(6, ...))` | camera zoom range | `view.zoom.min`, `view.zoom.max` | 0.35; 6 | [V] per ship type `maxZoomOut` should come from the library |
| 02-combat/combat.html:538 | wheel `0.0015`, ctrl-wheel `0.01` | zoom sensitivity | `input.wheelZoomRate`, `input.pinchZoomRate` | 0.0015; 0.01 | [V] |
| 02-combat/combat.html:551 | key `0` resets zoom | key binding | `input.keys.resetZoom` | `0` | [R N] |
| 02-combat/combat.html:797-808 | `CAM_TUN`: fitMaxZoom 3 (1..6); fitPadding 140 (20..400); snapZoom 3.5 (1..8); bubbleSize 120 (50..260); bubbleZoom 3 (1.5..8); bubbleGrow 6 (1..20); camSmooth 6 (1..20); enemyConePx 160 (0..800); shipMinPx 13 (0..40); shipMaxBoost 2.5 (1..5) | camera tuning sliders | `view.camera.*` | as listed | [V] defaults live in code and in browser storage; serve from settings |
| 02-combat/combat.html:1498 | `base = Math.min(W, H) / (R * 2.15)` | whole-arena fit scale | `view.fitMargin` | 2.15 | [R N] view tied to `arenaRadius` |
| 02-combat/combat.html:1515 | fit never zooms out beyond 0.8 of whole arena | fit floor | `view.fit.minZoomFactor` | 0.8 | [R N] |
| 02-combat/combat.html:893 | pick radius 40 px | click pick | `input.pickRadiusPx` | 40 | [R N] |
| 02-combat/combat.html:942, 1776 | hotkeys 1 to 9 | hotkey count | `input.hotkeyCount` | 9 | [R N] |
| 02-combat/combat.html:1716, 1772 | "crowd" if more than 60 units | crowd label threshold | `view.crowdThreshold` | 60 | [R N] |
| 02-combat/combat.html:1529, 1531, 1534 | flash life 0.35 s; order mark 0.6 s; flash life 0.12 / 0.6 s; float text 1.4 s | effect lifetimes | `fx.flashLife.*`, `fx.floatLifeSec`, `fx.orderMarkLifeSec` | as listed | [R N] |
| 02-combat/combat.html:995 | max 360 flashes | effect cap | `fx.maxFlashes` | 360 | [R N] |
| 02-combat/combat.html:979 | audio distance falloff `1.15 - d` | sound falloff | `audio.falloff` | 1.15 | [R N] |
| 02-combat/combat.html:599 | 500 ms perf sample | perf sample period | `diag.sampleMs` | 500 | [R N] |
| 02-combat/combat.html:611 | slow frame if `> 1000/30 + 1` ms | frame budget | `diag.slowFrameMs` | 34.3 | [V] |
| 02-combat/combat.html:2657 | tick budget 33.333 ms fallback | budget display | `diag.tickBudgetMs` from server | 33.333 | [R N] |
| 02-combat/combat.html:2282 | smoothing `exp(-dt * 8)` | client interpolation | `net.interp.smoothing` | 8 | [V] |
| 02-combat/combat.html:2289 | snap if moved more than 200 units | snap threshold | `net.interp.snapDistance` | 200 | [V] |
| 02-combat/combat.html:1346 | max snapshot gap 0.10 s | snapshot span limit | `net.interp.maxSpanSec` | 0.10 | [R N] line not re-read: `1346` is `netSampleGap`; check |
| 02-combat/combat.html:1034 | aim sent "~20x/s over the network" | aim send rate | `net.aim.sendHz` | 20 | [V] comment |
| 02-combat/combat.html:297, 303 | Fleet "next ship every 20 s" default; slider min 3, max 120 | Fleet deploy interval | `fleet.deploySec` (same as sim.js) | 20 (3..120) | [V] duplicated with `sim.js:100` |
| 02-combat/combat.html:1214 | `setTimeout(closeOrbital, 1500)` | close after redeploy | `ui.redeployCloseMs` | 1500 | [V] |
| 02-combat/combat.html:2601 | `setTimeout(restart, 150)` | fleet start delay | `ui.fleetStartDelayMs` | 150 | [V] |
| 02-combat/combat.html:2541 | `setTimeout(openPlan, 40)` (the value may be cut off in the grep; check) | UI sequencing | `ui.openPlanDelayMs` | 40 | [V] |
| 02-combat/combat.html:2391-2394 | `setInterval(..., sg.stepSec*1000)` | garage preview step | from scenario | n/a | [V] |
| 02-combat/combat.html:2767 | `requestAnimationFrame(frame)` | render loop | n/a | n/a | [V] |
| 02-combat/combat.html:806 | `shipMinPx 13` | smallest drawn ship when zoomed out | `view.shipMinPx` | 13 | [V] in CAM_TUN |
| 02-combat/combat.html:1390-1391; ship-gpu.js:113 | team colours (two teams only) | team palette | `view.palette.teams[]` | as listed | [R N] |
| 02-combat/combat.html:1394-1408 | HULLS outlines | hull shapes | hull library | data | [R N] |
| 02-combat/combat.html:1264, 1266 | dock range 85; window `%2400`, `<1200` | orbital display | server sends `window` and `dockRadius` | 85; 1200; 2400 | [R N] |
| 02-combat/combat.html:1745 | bay door geometry 2.2 / 1.8, lerp 0.18 | bay door drawing | hangar data; `fx.bayDoorLerp` | 0.18 | [R N] |
| 02-combat/combat.html:1826 | draw scale 1.3 / 0.8 | icon scale | `library.shipClasses[].drawScale` | data | [R N] |
| 02-combat/combat.html:2121, 2149 | turn-to line 70; aim line 140 | guide line lengths | `view.guide.*` | 70; 140 | [R N] |
| 02-combat/combat.html:2161 | `SHIP_INFO` names, roles, blurbs | ship text | ship library | data | [R N] |
| 02-combat/combat.html:371 | veil default slider 39 | weather veil default | `view.weather.veil.default` | 39 | [R N] |
| 02-combat/combat.html:1427 | veil max 0.4 | weather veil cap | `view.weather.veil.max` | 0.4 | [R N] |
| 02-combat/combat.html:1716 | crowd threshold 60 | label threshold | `view.crowdThreshold` | 60 | [R N] |
| 02-combat/settings-ui.js:27 | `gasStrength` 0 to 0.4 | duplicated with the veil cap | derive from one setting | 0.4 | [R N] |
| 02-combat/fleet-lab.js:49 | `setInterval(..., 250)` | fleet lab state poll | `labs.pollMs` | 250 | [V] |
| 02-combat/fleet-lab-owner.js:9-11 | MAX_SESSIONS 16; lease 30 s (`SESSION_LEASE_MS = 30000`); fixed target | lab sessions | `labs.maxSessions`, `labs.leaseSec` | 16; 30 | [V] lease line verified at fleet-lab-owner.js:9-10 |
| 02-combat/aa-orbital-bridge.js:9 | `PRICE {recharge: 5, repair: 5}` | garage price display | server-sent price list | 5; 5 | [R N] duplicated with `sortie.js:8` |
| 02-combat/aa-orbital-bridge.js:12 | `WINDOW`/`%2400` literals | window display | server sends `window` | 1200; 2400 | [R N] |
| 02-combat/aa-orbital-bridge.js:18, 45-51 | `rad:'I'`, `rank:'Pilot'`, `crew:1`, `rep:0`, `weather:'Not connected'` defaults | placeholder values shown as data | show "unavailable" not a default | n/a | [R N] |
| 02-combat/aa-orbital-bridge.js:82 | `setTimeout(..., 6000)` no-answer timeout | RPC wait for the game | `ui.rpc.noAnswerMs` | 6000 | [V] |
| 02-combat/aa-combat-hud.js:25 | toast hide after 3800 ms | toast duration | `ui.toastMs` | 3800 | [V] |
| 02-combat/aa-combat-hud.js:49 | 1600 x 900 design canvas | HUD layout | `ui.hud.designSize` | 1600 x 900 | [R N] |
| 02-combat/aa-garage-editor.js:7 | cell 30 px | garage grid cell | `ui.hangar.cellPx` | 30 | [R N] |
| 02-combat/aa-garage-editor.js:252 | `setInterval(..., 115)` walk step | crew walk animation | `ui.hangar.walkStepMs` | 115 | [V] |
| 02-combat/aa-garage-editor.js:325, 329 | `setTimeout(..., 300)` for moves; `0` otherwise | drag and drop timing | `ui.hangar.moveDelayMs` | 300 | [V] |
| 02-combat/orbital-ui.js:5 | warning hide after 5500 ms | warning duration | `ui.warnMs` | 5500 | [V] |
| 02-combat/persistent-ui.js:105, 114 | `setInterval(...)` at 105 (period not read); `setInterval(refresh, 400)` at 114 | retired UI polling | retire with file | 400 | [V] |
| 02-combat/persistent-ui.js:93, 112-114 | 33 ms frame gate; 300 ms steer; 400 ms poll | retired UI | retire | n/a | [R N] |
| 02-combat/battle-view.js:6-7 | scale 1050; pick 24 px | retired view | retire | n/a | [R N] |
| 02-combat/sfx.js:1-15, 55-66, 117-132 | storage keys `rw.*`; voice budgets; gun recipes keyed by class name | audio | audio data table by weapon id | n/a | [R N] |
| 02-combat/projectile-gpu.js | impact size clamp 5 to 96 px; muzzle 7 + 7t | effect sizes | `fx.impact.*` | 5; 96; 7 | [R N] |
| 02-combat/ship-gpu.js:118 | draw scale | client art | library | data | [R N] |
| 02-combat/aa-garage-editor.js, aa-combat.css | UI styling | not numbers that matter | n/a | n/a | excluded: pixel layout |
| 02-combat/orbital-command.html, components.html, perf-history.html, fleet-lab.html | page layouts and styling | excluded (styling) | n/a | n/a | excluded |

Area 6 subtotal: 58 rows (23 verified, 33 from review parts).

---

## Area 7: Shared libraries (`prototypes/shared/`, excluding `wx/`)

| file:line | current value | what it controls | suggested setting | suggested default | notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| shared/bus-nats.js:67 | request timeout 2000 | bus RPC | `bus.request.timeoutMs` | 2000 | [R L] |
| shared/bus.js | in-process bus; no literals of note | n/a | n/a | n/a | [V] |
| shared/components/catalogue.js:98 | structure tile `hp 15`, `mass 1`; bulkhead `soak 30` | structure defaults | `defaults.structureStats.soak.Bulkheads` | 30 | [R O] (`hp` and `mass` already data) |
| shared/components/catalogue.js:104 | `partGrowth` default 0.5 | part growth | pack default | 0.5 | [R O] |
| shared/components/catalogue.js:156 | loot rank bias default 1 | loot | `lootTables.rank.bias` | 1 | [R O] |
| shared/components/scale.js:30-31 | colour extrapolation 0.12 darken, 0.1 lighten per rank | colour ramp | `scales.*.extrapolate` | 0.12; 0.1 | [R O] |
| shared/components/scale.js:45, 56 | size step default 5; expected range 4 to 6 | size scale | `scales.size.step`, `scales.size.range` | 5; 4 to 6 | [R O] |
| shared/components/layout.js:113, 115 | fit clamps 0.5 to 1.6; armour 0.6 to 1.4 | fit | `defaults.fit.min`, `.max`, `.armorMin`, `.armorMax` | as listed | [R O] |
| shared/components/layout.js:158-170 | hit step 0.25; lane 0.5; default part hp 10; soak 0.5 x hp | damage defaults | `defaults.damage.step`, `.lane`, `.defaultHp`, `.soakShare` | 0.25; 0.5; 10; 0.5 | [R O] |
| shared/components/layout.js:208 | automation 0.6 and 0.2 fallbacks | automation | `defaults.automation` | 0.6; 0.2 | [R O] |
| shared/components/layout.js:236 | role to stat map | station roles | data `station.stat` | n/a | [R O] |
| shared/components/layout.js:256 | engineCripple 0.5; hangarCripple 0.5; bridgeLockCap 0.3; bridgeTurn 0.4 | battle rules fallbacks | `defaults.stations.*` | as listed | [R O] duplicated with sim.js TUNABLES |
| shared/components/layout.js:264 | engineer armour penalty 0.25 | engineer rule | `defaults.stations.engineerArmorPenalty` | 0.25 | [R O] |
| shared/components/crew.js:26-38 | suits (crew, engineer, heavy-suit, mech); guns sidearm 6/4, rifle 14/8, breach-cutter 30/1; need widths 0.6 / 0.8 / 1.4 / 2.5 | crew and weapons | data packs `actors`, `weapons` | as listed | [R O] |
| packs (core-hulls) | grid per hull (fighter 8 x 7), `gridPerUnit 3.5` | hull grid | data | n/a | [R O] review the numbers in the pack |
| packs (core-scales) | `skills.xpPerLevel [0,600,1800,4200,9000]`; quality `[0,0.7,0.8,0.9,0.95,1]`; tiers medium 0.5, large 1.4 | crew skill and tiers | data | as listed | [R O] duplicated in `sortie.js:309, 264` |
| packs (core-types6-stations) | boost multipliers 0.05 to 0.15 | station boosts | data | n/a | [R O] |
| shared/integration/combat-checkpoint.js:30, 35, 37-40 | 1 to 12 fighters; every 3rd hostile a bomber; start positions 110, 9, 34 | test scenario | test data | n/a | [R M] |
| shared/integration/combat-service.js:38, 49, 66-69 | unit up to 10000; 1 to 300 steps; hull loss 12 per ship; threat 0.2 per kill; log keeps 12 | test harness | test only | n/a | [R M] |
| shared/integration/wreck-locations.js:11 | pickup radius 0.045 rad | salvage pickup | `salvage.pickupRadius` | 0.045 | [R M] |
| shared/integration/modules.js | not re-read | n/a | check | n/a | gap |
| shared/inventory/store.js:8, 9, 17, 22 | crystal 24; salvage 32 (prices); busy timeout 5000; id up to 128; name up to 80; capacity default 100000, max 1e9; quantity and unit mass up to 1e6 | store limits and prices | `market.prices`, `storage.busyTimeoutMs`, `cargo.limits.*` | as listed | [R M] file is `shared/inventory/store.js` (not `circular/store.js`) |
| shared/inventory/service.js:10 | token at least 32 chars | auth minimum | `auth.minTokenLength` | 32 | [R M] |
| shared/inventory/mission.js:39, 40, 47, 110, 117 | mission id 1 to 96 chars; 1 to 50 placements; hold max mass 72; 1 to 300 ticks per batch; dt 1/30 s | mission limits | `hangar.maxManifest`, `ship.holdMaxMass`, `mission.batchTicks` | as listed | [R M] |
| shared/inventory/weather-preview.js:6-12, 27-29 | grid 1024; 48 x 24 tiles; zone hazard/harvest table; drain 0.028 + 0.065 x pressure; support x0.55, equipment x0.8, min 3 | weather preview for crew | weather service data | as listed | [R M] |
| shared/inventory/battle-weather.js:11-12 | clamps; slopes 0.02, 0.05, 0.025 per pressure | battle weather effect | weather service data | as listed | [R M] |
| shared/inventory/fleet-blocks.js (modules/) | stack levels 3; attachment depth 2; 4 craft per dropship; BLOCKS and PRESETS | ship block data | ship library | data | [R M] |
| 02-combat/modules/fleet-equipment.js:7-26, 31, 53, 63 | scanner, cutter, weapon, engine tables; efficiency clamp 0.25 to 1.8; path max 32; multiplier clamp 0.45 to 2.1 | equipment | equipment library | as listed | [R M] |
| 02-combat/modules/fleet-salvage.js:8-12, 15 | per-mode mass, energy, interval, cargo, speed, radius; start energy 100; crystals 72 | salvage modes | `salvage.mode.*` | data | [R M] |
| 02-combat/modules/fleet-salvage.js:40, 48, 53, 56 | drone costs 8 energy; still-time limit 1.4 s; evac 4 s; drone return 4.5 s | salvage timing | `salvage.droneCost`, `salvage.stillSec`, `salvage.evacSec`, `salvage.returnSec` | 8; 1.4; 4; 4.5 | [R M] |
| shared/orbit-navigation.js:7-8 | 0.26 rad window; 0.15 align; batch 300; energy 8 | orbit nav | retire (server only) | as listed | [R N] |
| shared/map-drop.js:4 | 2048 x 1024; MAX_LAT 1.4; zoom 100 | flat map | retire | n/a | [R N] |
| shared/components/status.js, art.js | not re-read | n/a | check | n/a | gap |

Area 7 subtotal: 33 rows (1 verified, 30 from review parts).

---

## Area 8: Standalone prototypes (game code, not the live server)

| file:line | current value | what it controls | suggested setting | suggested default | notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 01-juggle/sim.js:13-31 | 19 TUNABLES: tickRate 30; arenaRadius 480; edgeSteer 2.2; maxSpeed 150; minSpeed 18; momentumDrain 0.065; driftNoise 1.6; stallGraceSec 2.5; crystallizeSec 1.2; hazardCount 7; hazardBandInner 180; hazardRadius 22..46; unitRadius 10; shipCount 4; spawnRadius 110; heldTurnRate 6.0; avoidRange 90; avoidSteer 3.0 | the first juggle prototype | retire or read the shared TUNABLES | as listed | [V] values differ from `02-combat/sim.js` (see duplicates) |
| 05-extraction/sim.js:16-66 | 50 TUNABLES: tickRate 30; arenaRadius 560; minSpeed 18; momentumDrain 0.055; driftNoise 1.4; stallGraceSec 2.5; hazardCount 5; hazardBandInner 220; avoidSteer 3.0; heldTurnRate 6.0; lock and dodge as 02-combat; dropBatteryMax 1000; dropClockDrain 1.6; dropRechargeRate 10; dropRechargeRadius 170; climbBaseSec 10; climbPerMass 0.9; climbDrain 14; harvestRange 46; harvestTime 3.0; harvesterCap 6; depositRange 90; batCapacityMax 300; batCapacityStart 0.2; batDrainRadius 70; batDrainRate 9; batShareRadius 130; batShareRate 7; batDischargeFrac 0.5; batDischargeRadius 120; batDetonateMult 0.8; batDetonateRadius 190; mineralValue 0.08 | extraction prototype | this is the extraction mission model; keep as a data source for the descent and extraction settings | as listed | [V] lines 16-66 |
| 05-extraction/sim.js:112 | `PLAYER = 0`, `ENEMY = 1` | team ids | n/a | n/a | [V] |
| 05-extraction/sim.js:201 | `CAP = 256` | cap | `extraction.cap` | 256 | [V] |
| 03-architecture/bench.js:11-13 | `SEED = 9001`, `TICKS = 10000`, `WARMUP = 500` | benchmark | `bench.seed`, `bench.ticks`, `bench.warmup` | 9001; 10000; 500 | [V] |
| 04-fields/sim.js:15-36 | 21 TUNABLES; field defaults `r 300`, battery `100/55` (`defaultFields`) | fields prototype | retire or extract | as listed | [R O] |
| 06-descent/sim.js:25-43 | 16 TUNABLES; 13 module masses and power in code (48-62); `GRID_W 9`, `GRID_H 7` (70); `fuelBonus tank x 20`, `hullBonus shield x 15` (150-151); hull 100; authority floor 0.15; `thrusters/4`; 6.28 (187-191) | descent mini-game | retire (contradicts rundown per part O) | as listed | [R O] |
| 09-command/sim.js | CLASSES table (5 to 8 classes); `groupCount 3`; `orderTtlSec 12` TUNABLES | command prototype | data for hired-AI concept | as listed | [R O] |
| 10-sharding/conductor.js | shard ids 0 and 1; 120 ticks; 1500 ms deadline | NATS tick-barrier demo | test data only | as listed | [R O] |
| 10-sharding/worker.js:11 | 500 entities | demo | test data | 500 | [R O] |

Area 8 subtotal: 10 rows (5 verified, 5 from review parts).

---

## Duplicated numbers and conflicts

### Same concept, different values (fix first)

| concept | places and values | note |
| :--- | :--- | :--- |
| battle tick clamp, `PLAY_TICK_MS` | `play-shard-conductor.js:16` clamps 50 to 400; `circular/recorder-config.js:15` clamps 10 to 1000 | same env var, two valid ranges. The recorder cadence is derived from it |
| weather lead on the planet | `shared/wx/planet-weather.js:19` LEAD 1 (server); `shared/wx/bands-worker.js:12` LEAD 2 (browser) | server is authority; the browser preview should read the server's value |
| "heartbeat stale" | `circular/service-beat.js:9` STALE_MS 3000; `circular/runtime-host.js:134-135` 3500 ms | same heartbeat, two thresholds |
| battle-to-weather tick ratio | `server.js:60` 3; `combat.html:578` 3; `play-shard-conductor.js:207, 230` `/3`; `geographic-weather.js:47` `/3` | four copies, one should be sent |
| worker-ready wait | `play-shard-conductor.js:160` 50 x 100 ms; `:166` 70 x 100 ms | two waits in one file |
| phase or ack timeout | `tick-config.js:14` 2000; `play-shard-conductor.js:146` 5000; `massdrift-conductor.js:38` 12000; `live-shard-conductor.js:43` 12000 | one setting should drive all |
| ship cost fallback | `sim.js:333` 600; `sim.js:1511` 400 | two fallbacks for the same class cost |
| lock ring offset | `sim.js:190` value 8.5; comment says 7 | comment and value disagree |
| reduced and dormant tier timing | `sim.js:1346` tier 1 fires every 2nd tick, tier 2 never acts; tooltip at `sim.js:104` says dormant acts "every 4th tick" | decide the behaviour, then generate the tooltip from the same value |
| tick rate ratio in the loop | `server.js:252` loop period `1000 / SNAP_HZ` | ties sim pace to delivery rate |
| seat limit | `circular/scale.js:14` 8; `sim.js:396` 8; `server.js:80` `new Array(8)` (ignores env) | three sources |
| planet seed vs sim seed | `server.js:319` 42 (planet); `play-shard-conductor.js:48` 4242 (sim); `massdrift-worker.js:11` 4242 | roles differ; document the pairing |
| worker-ready and idle polls | `play-shard-conductor.js:194, 196` 100 ms | fine, but check with the tick pace |
| heartbeat period | `service-beat.js:14` 1000; `journal-worker.js:26` 1000; `cargo-worker.js:19` 1000; `geo/ship-client.js:7` 1000 | one `monitor.beat.ms` |
| window and cycle | `sortie.js:6` 1200/1200; `aa-planet.js:24` 1200/2400; `aa-orbital-bridge.js:12`; `combat.html:1266`; `aa-combat-model.js:3`; `deployment-hud.js:23`; `command-menu-model.js:7` | seven copies. Server sends it |
| garage price 5 and repair 5 | `sortie.js:8` 5/5/12; `aa-orbital-bridge.js:9` PRICE 5/5 | client copy |
| crew skill curve | `sortie.js:309` `[0,600,1800,4200,9000]`; `core-scales` pack | same table twice |
| bay door geometry 2.2 and 1.8 | `sortie.js:386-388`; `combat.html:1745` | client copy |
| token minimum 32 | `circular/protocol.js:142`; `shared/inventory/service.js:10` | two copies |
| bus RPC default 2000 | `circular/protocol.js:169`; `shared/bus-nats.js:67`; `cargo-service.js:64` (file not in tree) | one `rpc.timeoutMs` |
| NATS URL `nats://localhost:4222` | `play-shard-conductor.js:41`; `massdrift-conductor.js:17`; `live-shard-conductor.js:12`; `play-shard-worker.js:14`; `geographic-weather-service.js:31-33` | one `bus.url` |
| cargo partition `cargo-1` | `server.js:558`; `journal.js:9`; `cargo-worker.js:18`; `harness-service.js:5` | one `cargo.partition` |
| keyframe, tile and planet clocks in the weather path | planet 5 s (`services.js:12`); band map 11.5 s (`planet-weather.js:25`); keyframe 0.5 s (`server.js:112`); local 350 ms; regional 750 ms | five different clocks; see the rate list |

### Same mechanic, tunable copies with different defaults (sim prototypes)

| tunable | 02-combat/sim.js | 05-extraction/sim.js | 01-juggle/sim.js |
| :--- | :--- | :--- | :--- |
| arenaRadius | 560 (`:37`) | 560 (`:17`) | 480 (`:14`) |
| momentumDrain | 0.0275 (`:43`) | 0.055 (`:20`) | 0.065 (`:18`) |
| minSpeed | 50 (`:42`) | 18 (`:19`) | 18 (`:17`) |
| driftNoise | 1.4 (`:44`) | 1.4 (`:21`) | 1.6 (`:19`) |
| avoidSteer | 1.0 (`:53`) | 3.0 (`:30`) | 3.0 (`:31`) |
| hazardCount | 0 (`:46`) | 5 (`:24`) | 7 (`:22`) |
| hazardBandInner | 220 (`:48`) | 220 (`:25`) | 180 (`:23`) |
| hazardRadiusMin / Max | 24 / 48 (`:49-50`) | 24 / 48 (`:26-27`) | 22 / 46 (`:24-25`) |
| heldTurnRate | not present | 6.0 (`:31`) | 6.0 (`:29`) |
| edgeSteer, crystallizeSec, unitRadius, avoidRange | same values in all three | same | same |

Decide one canonical set; the prototypes should read it or retire.

### Other repeats

- Fleet deploy interval 20 s: `sim.js:100` and `combat.html:303` (slider default; the code then overwrites it at `combat.html:2567`).
- Weather tick (`LOCAL_TICK`, `REGIONAL_TICK`) is already one source for the browser sliders (`combat.html:1087-1090`). Good example to copy.

---

## Coverage gaps (not re-read in this pass)

- `02-combat/shard-bench.js` (97 lines), `shard-bench-worker.js` (47 lines): bench literals only from the grep sweep.
- `ops/server.js`, `ops/dashboard.html`, `ops/catalog.js`: only `supervisor.js` was covered (from part L).
- `02-combat/gateway.js` (28 lines) and `startGateway()` inside `server.js`: only the server.js route literals were checked.
- `02-combat/rescue-service.js`, `shared/mission/rescue-board.js`, `shared/integration/modules.js`, `shared/components/status.js`, `shared/components/art.js`: not read.
- `02-combat/modules/*.js` other than fleet-equipment, fleet-salvage and fleet-blocks: not read (`fleet-vector.js` has 33 lines).
- `08-weather/weather.html`, `band-lab.html`, `storm-lab.html`: labs not read beyond a count of 8 value entries in `weather.html`.
- `shared/wx/bands.js` lines 62 to 230 (the step function): only the top TUNABLES block and `GAME_SECONDS` / `DETAIL` constants were read. The eddy, cohesion and reaction numbers are from part O.
- `shared/wx/storms.js`, `agents.js` internals, `field.js`, `global.js`, `render.js`, `gpu.js`: obsolete per part O; not re-read.
- `04-fields`, `06-descent`, `09-command`, `10-sharding`: from part O only.
- Standalone HTML pages (`perf.html`, `offline-preview.html`, `orbital-command.html`, `fleet-lab.html`, `components.html`, `perf-history.html`, `persistent.html` family): styling and layout not counted; inline script numbers not re-read.
- `tools/run-r15-tests.js` (a test runner; excluded as test tooling).

## Excluded from the inventory (by rule)

- Test files: `*.test.js` (all), `tools/run-r15-tests.js`.
- Trivial math: 0, 1, -1, 2 used as halving or doubling, 0.5 in averages, array index 0, `Math.PI` / `2*Math.PI`, and rounding to 2 or 3 decimals in the wire or hash code (`sim.js:958`, `1668`, `1877-1887`) when the precision is part of the wire format (listed once in Area 3).
- Styling: colour hex values, CSS pixel sizes and fonts in the HTML pages.
- Data packs (JSON): excluded by request; where code copies a pack number, the copy is listed.
- `docs/`, `egm-notes/`, `node_modules/`, `third-party/`, `*.min.js`: excluded by request.
- Pure enum and key names (for example `'cargo-1'` as a fixed partition id) are listed only where they are duplicated or hard-wired.

