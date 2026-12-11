# Scalability and "nothing hard-coded" review (2026-12-11)

Design critique, read-only. Nothing was run. Scope: `CORE_RULES.md` (CR), `BUILD_ORDER_2026-12-11.md` (BO), `HANDOFF_DESIGN_BRIEF.md` (HB), `WORK_ORDER_TARGET_ARCHITECTURE.md` (WO; sections 10-13l override older text), `MASSDRIFT_REFERENCE_ARCHITECTURE.md` (MD). A few weather facts were checked by search in other docs; they are marked "outside scope".

Yardstick: owner's hard rules (CR 12-14, memory notes on conductor, scale and modularity): every count, size, limit, timeout, rate, tick length and threshold is a named setting with a default; no single-copy service holds work that grows with players; every part can run as more copies, be swapped, or moved to another core or machine by configuration; target thousands of players with a 12,000+ scale proof.

Severity: **S1** = blocks the 12,000-player goal or breaks a core rule by design. **S2** = will become a bottleneck or forces a rewrite later. **S3** = hard-coded value, missing setting, or doc inconsistency that is cheap to fix now.

---

## Part A. Ranked findings (most severe first)

| # | Sev | Finding | Where |
| :--- | :--- | :--- | :--- |
| 1 | S1 | **No step in the plan proves scale.** Every test point is 8/16/32/64 pilots. No 1,000 / 4,000 / 12,000 run exists anywhere; no setting holds the player target. | BO step 0, 4, 11; HB 10.3 #7; WO none |
| 2 | S1 | **Every JetStream stream and KV bucket is a single stream** (`raw_inputs`, `inputs` KV, `inputs_oneoff`, `combat_recovery`, `shardmap`, hot log, anti-cheat). A JetStream stream has one leader on one server. Each of these carries traffic that grows with players, so each is a single-copy bottleneck hidden inside "NATS". No partition count is a setting. | HB 4.1-4.3; WO 2, 5; BO 3.1, 3.4, 3.5, 7 |
| 3 | S1 | **Shard count is frozen for the life of the world.** `shard = hash(playerId) mod shards.count`, fixed while the player is in the world, and ships never change shard. Changing `shards.count` re-maps every player, so it is a setting in name only. Max worker parallelism is capped at 72; a hot shard cannot be split. Default 72 gives ~167 players/shard at 12k (HB 8.1 says ~220 ships at 16k), which contradicts CR 14 "small shards are the default". | HB 3.1, 3.3, 9 (`shards.count`, `shards.assign`); WO 13, 13l.6 |
| 4 | S1 | **The tick waits on an undefined, growing ack set.** WO 1/6 say the conductor waits for "every done" and lists gateways and visibility as every-tick roles. Only a *worker* has a dead timeout and a recovery path. A gateway or visibility copy that stops acking stalls the whole world with no rule. With ~40-60 gateway copies at 12k (a few hundred each), tail latency of the slowest copy sets the tick. | WO 1, 6; HB 5, 7.8; MD 2.1, 6.2 |
| 5 | S1 | **Coordinator "run as copies" has no division of work.** CR 2 says copies; WO 3 gives no copy count; HB treats it as one actor ("the coordinator decides"). Several copies all CAS-writing one `shardmap` key, each running balance/drain/move-back/early-warning, will make conflicting moves. No leader lease or partition (by worker set or shard range) is stated. | CR 2; WO 3; HB 4.3, 6.1-6.3 |
| 6 | S1 | **Full-world ingest per copy, for workers, gateways and visibility.** Every worker reads every other worker's slice (MD design, frozen). Gateways subscribe to all slices plus visibility maps. Per-copy ingest grows with total players, not with the copy's share, so adding copies does not reduce it. JSON slices (HB 8 assumption) and packing only at BO step 9 make this the first wall above a few hundred pilots. | WO 1; HB 8 (JSON, 500 B/ship); BO 9; MD 0 fan-out |
| 7 | S1 | **Visibility has no split rule and line profile is unbounded.** WO says "Many" copies but not how pairs are divided (MD leaves it unstated). Line profile (WO 9a, 10, 11) walks the weather grid per A-B line for scanner, weapons and visibility: that is per-pair x grid cells, O(N^2 x cells), with no cap, cache, rate or copy rule. | WO 1, 9a, 11; MD 2.4 |
| 8 | S2 | **Hand-off numbers do not fit their own budget.** `handoff.maxShardsPerTick = 4` but HB 8.1 estimates 3-12 ms extra per shard (220 ships), i.e. 12-48 ms for 4 shards against `handoffMs = 15`. The cap should be derived from measured cost, not a fixed 4. | HB 6.1, 8.1, 8.2, 9 |
| 9 | S2 | **Crash takeover dumps all of a dead worker's shards on one worker in one tick.** `takeover[workerId]` is one ordered list, one target. With no spare (or a second failure), one live worker gets 2x load; there is no per-shard spread and no cap. | HB 3.3, 5, 7.1 |
| 10 | S2 | **Tick-relative timings are absolute ms.** `tick.ack.deadMs 225` (= 3 x 75), `tick.budget.workMs/handoffMs/marginMs 45/15/12` (= 75), PASS #7 "p99 <= 75 ms", sub-step "about 19 ms" (= 75/4) all assume `tick.ms = 75`. Changing `tick.ms` silently breaks them. | HB 8.2, 8.3, 9, 10.3; WO 9a |
| 11 | S2 | **Change-driven services that are actually per-tick per-ship.** Radiation "watches ship positions from slices" (needs every ship every tick to detect a change), damage service (every hit), missile lock service, mining (every mining ship), crew XP, contracts (reads history). None has a copy count, split key or rate setting. | WO 4, 5, 6, 13k; BO 6 |
| 12 | S2 | **Weather: one planetary simulation with no rate, size, copy or publish settings.** WO 13i replaces three tiers with one sim; no `weather.*` setting exists in these docs. Outside scope, the bible's tiers (planetary ~5 s, regional ~750 ms, local ~350 ms) and current code (`weather.ticksPerStep` = 3 battle ticks) are fixed values. If the owner wants tiers back, nothing in WO supports them. | WO 4, 13, 13h, 13i; BO 2.4, 6 |
| 13 | S2 | **No placement configuration exists.** CR 13 says any part can move to another core or machine by configuration, but no doc defines where placement lives (machine inventory, core pinning, per-service host/cores), who applies it, or the process supervisor that restarts the conductor (HB 7.2). | CR 13; WO 3; HB 7.2; MD 7 |
| 14 | S2 | **Replica defaults contradict the fault claim.** HB 7.3 says one NATS node loss is covered by replicas, but `shardmap.replicas = 1`, `inputs.replicas = 1`, `recovery.replicas = 1 (dev)`. With 1 replica, losing that node stops takeovers and inputs. No prod default for shardmap/inputs. | HB 7.3, 9 |
| 15 | S2 | **Conductor is a single point of failure with unbounded restart time.** HB 7.2: supervisor restarts it; world frozen meanwhile. No `conductor.restartMaxMs`, no standby. Rule 1 forbids a second active conductor, but a passive standby with a lease is not ruled out and is not discussed. Owner decision needed. | CR 1; HB 7.2; MD 9 |
| 16 | S2 | **Conductor gains placement logic in an edge case.** HB 7.1: "If every entry in a takeover list is dead, the conductor uses any live worker, chosen in map order". That is placement, which CR 1 forbids. | HB 7.1 vs CR 1, HB 3.3 |
| 17 | S2 | **Gateways: no client-to-gateway assignment, no per-copy capacity setting, "seats" still in the plan.** BO 3.6 "seats and heartbeat per copy" vs WO 13 "no fixed seats"; "a few hundred players each" is not a setting; who routes a new client to a gateway is not stated. | WO 1, 13, 13i; BO 3.6; MD 2.8 |
| 18 | S2 | **Admission and id issue.** Admission issues stable, never-reused ship ids and the auditor checks counts against it, but admission's copy count and id scheme (per-copy prefix, JetStream sequence) are not stated. A single admission copy is a join-rate bottleneck at 12k. | HB 3.1, 10.3 #3; BO 3.7; WO 4 |
| 19 | S2 | **Recovery stream keyed per worker; message size grows with shards per worker.** A loader or spare pre-copy must fetch a whole worker message to get one shard. At 12k with 2-4 workers, slices are MBs per tick (`nats.maxPayloadBytes` 8 MB vs NATS 1 MB default). | HB 4.1, 6.3, 9 |
| 20 | S2 | **Health watcher vs coordinator early warning duplicate the same job.** HB 6.3 has the coordinator read heartbeats and ack times with `warn.*` settings; WO 13l.8 moves that to a separate health watcher service. Which one owns `warn.*` is unstated, and the watcher's own thresholds have no names or defaults. | HB 6.3, 9; WO 13l.8; BO 3.8 |
| 21 | S2 | **Spares fixed at 1 regardless of worker count.** `spares.count = 1` (setting) but not a ratio; one spare cannot pre-copy two warning workers. | HB 6.3, 9; WO 13; BO 5 |
| 22 | S2 | **Collision has no service.** MD has collision pods; WO 1 core loop and BO list none (collision only in BO step 10). If it lands in workers, it breaks MD and CR 3. | MD 2.5; WO 10, 13; BO 10 |
| 23 | S2 | **Settings distribution not designed.** BO 2.2 "one settings module" implies a local file per process. Copies on other machines need the same values and a version; which settings may change live, at restart, or only for a new world is not stated (e.g. `shards.count`, `tick.ms`). | BO 2.2; HB 11 #2; CR 14 |
| 24 | S3 | **Many "every few seconds", "X", "N", "to decide" values with no setting name or default** (full list in Part B). | WO 3, 5, 6, 9, 9a, 10, 13, 13i |
| 25 | S3 | **Swappability gaps:** weather model deleted rather than made a `weather.model` choice; bus not behind an adapter; `shards.assign` not swappable live; `handoff.mode` the only real pluggable switch. | BO intro vs BO 2.4; CR 7 vs CR 13; HB 9 |

---

## Part B. Numbers not clearly marked as a setting with a default

"Setting with default" = has a name and a default in a settings table. A number marked only "a setting" without name or default counts as a gap (it will be hard-coded by whoever builds it).

### B.1 HANDOFF_DESIGN_BRIEF.md

| Section | Number | Controls | Suggested setting |
| :--- | :--- | :--- | :--- |
| 3.1 | `mod shards.count` (rule) | Player-to-shard mapping; fixed for player's life | `shards.assign` exists, but add `shards.virtualCount` (large, e.g. 1024-4096) mapped to placement groups, so worker parallelism and shard size are independent |
| 4.2 | History 1 on `inputs` | Latest-wins depth | `inputs.history` (default 1) |
| 4.2 | "One durable pull consumer per shard" | Consumer count = shard count | `inputs.oneoff.consumersPerShard` (default 1) or partitioned stream count |
| 4.3 | "72 shards make about 2 KB" | Map record size | `shardmap.maxBytes` with a warning; record grows with shard count |
| 5 | `tick.ack.deadMs` 225 (3 ticks) | Dead timeout | Express as `tick.ack.deadTicks` (3) or a multiple of `tick.ms` |
| 5 | "next newest of the 8" | Fallback depth | Covered by `recovery.slicesPerWorker`; add `recovery.loadMaxFallback` |
| 6.1 | `handoff.leadTicks` (2) | Lead time | In table. OK |
| 7.1 | "chosen in map order" | Last-resort takeover pick | Remove from conductor; coordinator pre-computes |
| 8 | ~500 B per ship, 3 ms P99, JSON | Budget assumptions | `slice.format` (json / packed), measured, not assumed |
| 8.2 | 3 ms tick-start fan-out | Budget line | `tick.budget.fanoutMs` missing from section 9 (table lists work/handoff/margin only) |
| 8.2 | 60% of the tick | Normal work share | `tick.budget.workPct` (60) instead of 45 ms |
| 8.3 | 300-350 ms slowdown, 3-5 ticks | Estimate | Measured output; tie to `test.takeoverMaxMs` |
| 9 | `tick.budget.*` 45/15/12 | Per-tick budget | `tick.budget.workPct/handoffPct/marginPct` (60/20/16) |
| 9 | `handoff.maxShardsPerTick` 4 | Drain rate | Keep as cap, but default "auto" = floor(`handoffMs` / measured per-shard load ms) |
| 9 | `shardmap.replicas` 1 | Map durability | Default 3 in prod (`shardmap.replicas` dev 1 / prod 3) |
| 9 | `inputs.replicas` 1 | Inputs durability | Same, dev 1 / prod 3 |
| 9 | `nats.maxPayloadBytes` 8 MB | Slice size cap | Must match the NATS server `max_payload`; one source, not two |
| 10.3 #5-#7 | `test.takeoverMaxTicks` 2, `test.takeoverMaxMs` 400, `test.handoffMaxBytes` 2 MB, `test.handoffOverrunMs` 0 | PASS limits | Named here but missing from section 9 table; add them |
| 10.3 #7 | "p99 worker tick <= 75 ms" | PASS limit | `<= tick.ms` |
| 10.3 #7 | 8, 16, 32, 64 pilots | Test scale points | `test.pilotSteps` (list), extended to 12,000+ |
| 10.1 | "at least half of all fire crossing shard lines" | Battle profile | `test.crossShardFirePct` (50) |
| 10.3 | "Runs over 5 minutes" | Owner-approval gate | `test.ownerApprovalOverMin` (5); process rule, fine as is |
| 6.3 | "one warm spare" | Spare count | `spares.count` exists; add `spares.perWorkers` ratio |
| 6.3 | Spare self-check "a recent recovery slice" | Health check depth | `spares.selfCheckSlices` |
| 7.6 | Boarding lock wait 400 ticks | In table. OK | |

### B.2 WORK_ORDER_TARGET_ARCHITECTURE.md

| Section | Number | Controls | Suggested setting |
| :--- | :--- | :--- | :--- |
| 1 | Conductor copies "1" | Conductor count | Fixed by CR 1; fine. All other "Many" rows need `<service>.copies.min/max` and a scale trigger |
| 1 | "a few hundred players each" | Gateway capacity | `gateway.maxPlayersPerCopy` (e.g. 300) and `gateway.scaleUpPct` |
| 3 | "Every few seconds" (coordinator, verifier) | Loop rates | `coordinator.loadCheckMs`, `verifier.intervalMs` |
| 3 | "last 8 slices" | Recovery depth | `recovery.slicesPerWorker` (exists in HB) |
| 3 | "moves shards back after a set time" | Move-back | `handoff.moveBackTicks/MinUpMs` (exists in HB) |
| 3 | "Warm spares ... Off by default" | Spare count | Conflicts with HB `spares.count = 1` and WO 13 (see Part F) |
| 5 | "events older than X" | Archiver retention | `hotlog.archiveAfterMs`, `hotlog.maxAgeMs`, `hotlog.dupWindowMs` |
| 5 | Market/contracts/reputation "every few seconds" | Rates | `market.intervalMs`, `reputation.intervalMs` |
| 5 | "split by account" | Value partitions | `value.partitions` (count) and partition rule |
| 6 | "Every few seconds": mining, crew XP, archiver, anti-cheat, reputation, verifier, coordinator | Rates | `mining.intervalMs`, `crew.xpIntervalMs`, `archiver.intervalMs`, `anticheat.intervalMs` |
| 9 | "example 4" sub-steps | Boarding sub-steps | `boarding.subSteps` (4) |
| 9 | interior sub-steps, max report rate, summary rate, worlds per copy, players per boarding: "no numbers decided" | Interior world | `interior.subSteps`, `interior.maxReportsPerSec`, `interior.summaryEveryMs`, `interior.worldsPerCopy`, `boarding.maxPlayers` - named here, need defaults |
| 9 | "kept for a short time" | Interior event stream | `interior.events.maxAgeMs` |
| 9a | "example 10 s" heartbeat | Report heartbeat | `interior.heartbeatMs` (10,000, 0 = off) |
| 9a | "default 4 per main tick (about 19 ms)" | Sub-steps | `interior.subSteps` 4; drop "19 ms" (derived) |
| 9a | "falls for a few seconds before crystallising" | Wreck fall time | `wreck.fallMs` |
| 9a | "every N sub-steps" | Boarding recovery save | `boarding.recovery.everySubSteps` |
| 9a | Scan depth "saved formula" | Scanner | Formula constants in scanner library data |
| 10 | Collision table "?" and "large sizes (threshold to be set)" | Collision pairs | `collision.pairs` data table; `collision.sameSizeFromTier` |
| 12 | "default zoom per plane, dim level, radar-front cluster size" (open) | View | `view.plane.<p>.defaultZoom`, `view.otherPlaneDim`, `radar.clusterRadius`, `radar.clusterMinShips` |
| 13 | Tick "stays at 75 ms" | Tick length | `tick.ms` (exists in HB) |
| 13 | "Shard size: dozens of shards" | Shard count | `shards.count` (exists) |
| 13 | "1 warm spare" | Spares | `spares.count` |
| 13 | "fight for a few minutes" in Transition | Energy drain | `plane.transition.energyDrainPerSec` (data) |
| 13 | "ships above a set size are always visible" | Visibility threshold | `visibility.alwaysVisibleFromTier` |
| 13 | "Titan-size: to decide" | Tier | data |
| 13 | "Value holds: 1 second" | Hold | `value.holdMs` (1000) - "as a setting", name missing |
| 13e/13h | -33% transition, 100/33/66% radiation wheel | Radiation effect | `radiation.ownPct/neighbourPct/oppositePct`, `plane.transition.radiationPct` - "settings", names missing |
| 13h | "steady near 74% gas" | Measurement, not a setting | n/a; but Band Lab's own constants need `weather.*` names |
| 13i | "stuck for 20 minutes" | Orbit window penalty | `drop.windowLockoutMs` (1,200,000) |
| 13i | "gateway count is a setting" | Gateway copies | `gateway.copies` - should be autoscaled, see Part C |
| 13j | 10 min / 5 min / 2 min / one taker | Contract defaults | `contract.defend.acceptWithinMs`, `.holdForMs`, `.approveWithinMs`, `.maxTakers` |
| 13l.1 | ~225 ms | Dead timeout | `tick.ack.deadMs` / `deadTicks` |
| 13l.3 | 150 ticks, 1 minute | Move-back | exists in HB |
| 13l.8 | Health levels green/yellow/orange/red; "all thresholds are settings" | Health watcher | `health.baselineWindowTicks`, `health.trendWindowMs`, `health.yellow/orange/red.*` - none named |

### B.3 BUILD_ORDER_2026-12-11.md

| Section | Number | Controls | Suggested setting |
| :--- | :--- | :--- | :--- |
| Step 0 | 8-pilot / 16-pilot | Baseline runs | `test.pilotSteps` |
| Step 3.5 | "last 8 slices per worker" | Recovery depth | `recovery.slicesPerWorker` |
| Step 4 | "8, 16, 32, 64 pilots" | Harness scale | `test.pilotSteps`, extended |
| Step 5 | "1 warm spare" | Spares | `spares.count` |
| Step 7 | "1-second hold" | Value hold | `value.holdMs` |
| Step 11 | "8/16/32/64 pilots" | Sign-off scale | `test.pilotSteps`, must include the 12,000 target |
| (none) | Player target 12,000+ | Scale goal | `scale.targetPlayers` (12,000) and `scale.targetPlayersInOneFight` |

(Counts such as "~300 hard-coded numbers", "68 tunables", "~750 lines" are work sizes, not config.)

### B.4 CORE_RULES.md

No numbers. Rule 2 "run as copies" and rule 12 "thousands of players" give no figure; add the 12,000 target here or in a settings default so the rule is testable.

### B.5 MASSDRIFT_REFERENCE_ARCHITECTURE.md

All numbers are quotes, which is correct for a reference. Ones we adopt must become settings: 72 shards (done), 8 slices (done), 150 ticks and ~1 minute (done), "few hundred players per gateway" (not done), 12-16 bytes per entity and 21-bit relative coordinates from the fan-out summary (section 0; if adopted, `frame.coordBits`, `frame.entityBytesMax` - 21-bit relative coordinates cap map size and precision and must not be a literal), 400 ms tick hint (not adopted; tick is 75).

---

## Part C. Single-copy or unsplittable services whose work grows with players

| Service | Copies stated | What grows | Where it hits a limit | How to scale |
| :--- | :--- | :--- | :--- | :--- |
| **JetStream streams/buckets** (`raw_inputs`, `inputs`, `inputs_oneoff`, `combat_recovery`, hot log, anti-cheat) | One stream each (HB 4, WO 2, 5) | Inputs/s, slice bytes/tick, value events/s - all linear in players | Each stream's leader is one NATS server: all writes and replication for that stream go through it. At 12k x ~10-20 inputs/s, `raw_inputs` + `inputs` KV each see 120k-240k writes/s; `combat_recovery` sees all world state every tick x replicas | Partition every hot stream: `rawInputs.partitions`, `inputs.buckets`, `recovery.streams`, `hotlog.partitions`, mapped by shard or player hash via subject mapping. Leaders spread across the cluster. Partition counts are settings |
| **Conductor** | 1 (CR 1) | Ack count per tick grows with gated copies (workers, gateways, visibility); tick waits on the slowest | Tail latency and the "any copy stalls the world" problem (finding 4). Restart time unbounded (HB 7.2) | `tick.gatedRoles` (default: workers, visibility); everything else consumes ticks without gating. Per-role late policy. Hierarchical ack aggregation is not allowed by CR 1 as written, so keep the gated set small instead. Owner decision on a passive standby |
| **Coordinator** | "copies" (CR 2), none in WO 3, singular in HB | Workers, shards, service copies, early-warning inputs | Conflicting CAS writes to one `shardmap`; duplicated decisions | One active placer per scope via a JetStream KV lease (`coordinator.leaseMs`), or partition by worker group; other copies standby or handle service spawning only |
| **Shard map** | One key | Record size grows with `shards.count` and workers; every change is broadcast whole to every worker, gateway and conductor | With 1,024+ shards or frequent balance moves, record size x watchers x change rate | Keep one versioned record (approved) but cap with `shardmap.maxBytes`; batch coordinator changes (`shardmap.minWriteIntervalMs`) |
| **Workers (per-copy ingest)** | Many | Each worker reads every other worker's slice (full world) | Parse/network time inside the 45 ms work budget; does not shrink as workers are added | Packed binary slice (`slice.format`), fields limited to what peers need. Rule 10: any change to what workers read needs owner decision |
| **Gateways** | Many; count a setting (13i) | Each gateway subscribes to all slices + visibility maps (WO 1) | Per-gateway ingest = whole world; N^2 fan-out bandwidth (MD 0) | Per-gateway frames built by visibility, or gateways subscribe per shard only for visible entities; `gateway.maxPlayersPerCopy` with coordinator autoscale; client-to-gateway routing service (not designed) |
| **Visibility** | "Many", split rule absent | N^2 pairs | Unbounded; no copy split, no rate | `visibility.pairPartition` (MD parity rule or spatial cells), `visibility.copies`, `visibility.maxRangeUnits`, distance-tiered update rate |
| **Line profile helper** | Unstated (a "shared helper") | Called per pair for scanner, weapons, visibility; per-line grid walk | O(N^2 x cells) | Cache per cell-pair per weather version; `lineProfile.maxCellsPerLine`, `lineProfile.cacheTicks`; run inside visibility copies by partition |
| **Radiation service** | Unstated | Reads all ship positions from slices to detect zone changes | Full-world ingest every tick in one copy | Split by shard (`radiation.copies`, shard ranges); `radiation.checkEveryTicks`; hysteresis `radiation.hysteresisUnits` |
| **Weather service** | Unstated; "one planetary simulation" (13i) | Sim cost grows with grid resolution, not players; publish fan-out grows with subscribers (radiation, visibility, line profile, clients' orbital view) | Publish volume x subscribers; any increase in resolution | `weather.copies` with region partition + halo exchange if the grid grows; publish deltas only (`weather.publish.deltaOnly`), `weather.publish.maxHz` |
| **Damage service** | Unstated | Every hit report | Large battles (everyone at one target, HB 10.1) | Split by target shard (`damage.copies`); per-copy queue depth metric |
| **Missile lock, mining, crew, hangar, garage, scanner** | Unstated | Per active ship | Join/launch bursts, large fleets | Split by shard or account; `<service>.copies` |
| **Admission** | Singular in BO 3.7 | Joins/s, id issue | Mass login after a restart (12k joins) | Copies with id scheme (`admission.idPrefixPerCopy` or JetStream sequence); join rate limit `admission.maxJoinsPerSec` |
| **Contracts** | Unstated | Contracts x events read from history | Board queries from 12k players | Split by COP region or contract id; board read model cached |
| **Archiver, anti-cheat checker** | Unstated | Hot log volume | Reads entire hot log | Consumer per hot-log partition |
| **Verifier** | Unstated | Saved slices | Reads all recovery slices | Per recovery partition |
| **Worker health watcher** | Unstated | Workers (grow with players) | Moderate; one copy is probably fine to ~100 workers but must say so | `health.copies` with worker partition, or state the bound |
| **Recorder** (HB 2.2, 7.3, 11) | Not in WO's service list | Records whole world for restore | Same as recovery stream | Add to WO; partition like recovery |
| **Services table / load aggregation** | Unstated | Load reports from every copy | Fine at hundreds of copies; must not be on the conductor | State as its own service |
| **Auditor** (harness) | 1 | All slices | Harness only; must never ship into production as one copy | Mark as test-only |
| **AI stand-ins / unmanned gunners / test bots** | Unstated (WO 13, 13c) | Bot count | A bot runner hosting thousands of bots | `bots.perCopy`, `bots.copies` |

---

## Part D. Fixed-count assumptions

| Where | Assumption | Fix |
| :--- | :--- | :--- |
| HB 3.1, 9 | Shard count fixed for the life of the world (`hash mod shards.count`, never re-mapped) | Virtual shards (many) with a placement layer; or a shard split protocol as a new owner-approved gap-fill |
| HB 3.3, 5, 7.1 | One takeover target per dead worker | `takeover[shardId]` (per shard) computed by the coordinator; conductor still only copies it (no new conductor work) |
| HB 6.3, 9; WO 13; BO 5 | Exactly one warm spare; spare follows one worker | `spares.perWorkers`; one spare per warning worker up to `spares.max` |
| HB 10.3; BO 0, 4, 11 | Pilot counts 8/16/32/64 | `test.pilotSteps` extended to 1k, 4k, 12k (use stub ships at large counts) |
| HB 8 | "one LAN NATS cluster", ~3 ms P99 | State as a deployment assumption; a multi-site or cross-region layout breaks the budget and is out of scope - say so |
| HB 11 | Today: `pilot % WORKER_COUNT`, gateway expects `WORKER_COUNT` slices, restore only with 2 workers | Correctly listed as prerequisites; BO step 3 must close each (gateway merge by ship id, open worker set) - BO 3.6 does not list "merge by ship id" explicitly |
| WO 1 | Conductor copies 1 | By rule; fine |
| WO 13i | "one planetary simulation" | Single sim is fine only if it is a service with `weather.copies` and region partitioning available by config |
| WO 9, 9a | Sub-steps 4 per tick, fixed multiplier | Setting exists; make adaptive (below) |
| BO 3.6 | "seats ... per copy" | Remove "seats"; use `gateway.maxPlayersPerCopy` |
| BO 3.7 | "Admission service" (singular) | Copies + id scheme |
| BO 2.2 | "One settings module" | One registry, distributed (JetStream KV `settings` bucket, versioned) |
| MD 1 | Demo: 3 workers, 3 nodes | Quote only; do not copy |
| Memory (owner, 2026-12-07, from memory note "modular-scalable-hard-rule") | "2 battle workers for now", `validateCheckpoints` loops `[0,1]` | Not in these five docs; BO does not have an explicit step to remove 2-worker literals beyond HB 11 #4/#9 |

---

## Part E. Components that cannot be swapped or relocated by configuration alone

| Component | Why not | Fix |
| :--- | :--- | :--- |
| Player-to-shard rule | `shards.assign` is a setting, but the assignment is fixed while players are in the world; changing it needs a world restart | Mark as "new-world-only" setting, or virtual shards |
| Shard count | Same as above | Same |
| Every service's location | No placement config defined anywhere (machine inventory, core pinning, which host runs which copy). CR 13 demands it; MD 7 promises pinning only in a later video | `placement.<service>.{hosts, cores, copies}`, applied by the coordinator; supervisor named (systemd / Kubernetes / own) |
| Conductor | Restart by "the process supervisor" which is not specified; no relocation path | Name the supervisor; conductor reads its state from JetStream (HB 7.2 already) so it can start on any host |
| Message bus | CR 7 fixes NATS; CR 13 says every part can be swapped. No adapter boundary is defined (only `bus-nats.js`) | A bus interface in code; NATS as the only implementation. Owner to decide if CR 7 overrides CR 13 here |
| Weather model | BO 2.4 deletes blob sky, Storm Lab and geo weather instead of keeping them behind a choice | `weather.model` (`bandlab` default); delete only at sign-off per BO's own intro |
| Recovery store | Keyed per worker; a loader must know the previous worker id; `prevOwner` holds one level | Section-per-shard subjects in the same stream (`combat.recovery.<workerId>.<shardId>`) - note HB 4.1 rejects per-shard *stream*; per-shard *subject* inside the per-worker message family is not the same thing; owner call |
| Slice format | JSON assumed (HB 8); packing only at BO 9 | `slice.format` setting from step 3 so the swap is configuration |
| Hand-off mode | `handoff.mode` (`reassign-load` / `prepare-commit`) | This one is correctly swappable |
| Settings | Local module (BO 2.2) | Distributed registry; per-setting scope: live / restart / new world |
| Collision | No service exists; if added later inside workers, it cannot move | Collision service now (even if empty), per MD 2.5 |

---

## Part F. Tick and update rates

| Rate | Doc | Fixed or setting | Should it be adaptive |
| :--- | :--- | :--- | :--- |
| Main tick 75 ms | HB 9 `tick.ms`; WO 13 | Setting, fixed value | The tick already stretches under load (MD slowdown). Add `tick.maxStretchMs` (or ticks) after which the conductor raises an alarm. Do not auto-change `tick.ms` |
| Dead timeout 225 ms | HB 9 | Setting, absolute ms | Express in ticks; optionally adaptive from measured ack spread (HB 7.8 already says "the harness sets it") - make that a runtime option `tick.ack.deadMode = fixed / p99xK` |
| Tick budgets 45/15/12 | HB 8.2, 9 | Settings, absolute ms | Percentages of `tick.ms` |
| Hand-off rate (4 shards/tick) | HB 9 | Setting | Yes: adaptive from measured per-shard load cost |
| Coordinator loop "every few seconds" | WO 3, 6 | No setting | `coordinator.loadCheckMs`; fixed is fine |
| Verifier, mining, crew XP, archiver, anti-cheat, reputation, market "every few seconds" | WO 3, 5, 6 | No setting | Settings; adaptive backoff when the queue depth grows |
| Gateway frames: every tick | WO 6 | Implicit | Yes: per-entity update rate by distance or importance (`frame.tiers`), adaptive to client bandwidth; MD 0 fan-out argues for it |
| Visibility: every tick | WO 6 | Implicit | Yes: far pairs at lower rate (`visibility.farEveryTicks`) |
| Radiation check | WO 4, 13 "change-driven" | No rate | `radiation.checkEveryTicks` with hysteresis; event-driven output only |
| Interior sub-steps 4/tick | WO 9, 9a | Setting | Yes: degrade sub-steps under load (`interior.subStepsMin`) |
| Interior report heartbeat 10 s | WO 9a | Example, setting | Fine |
| Boarding recovery every N sub-steps | WO 9a | Setting, no default | Needs default |
| **Weather, planetary** | WO 13i: "one planetary simulation"; no rate given anywhere in the five docs | Not a setting in these docs. Outside scope: current code ties it to the battle tick (`weather.ticksPerStep` = 3, `code_review/part_L.md`); bible says ~5 s | `weather.stepMs` independent of `tick.ms`. Adaptive: no (sim stability needs a steady step); publish rate adaptive to change size |
| **Weather, regional/middle** | Removed by WO 13i. Outside scope: bible ~750 ms; `geo/model.js` 350..4000 default 750 ms (`code_review/part_O.md`) | Not in target design | If tiers return: `weather.regional.stepMs`, computed only where ships are; adaptive (skip regions with no subscribers) |
| **Weather, local** | Removed by WO 13i. Outside scope: bible ~350 ms; code 16..4000 default 350 ms | Not in target design | If tiers return: `weather.local.stepMs`, on demand near subscribed ships; adaptive to subscriber count |
| Weather publish to bus | WO 4 "band and radiation maps on the bus" | No rate, no size | `weather.publish.maxHz`, `weather.publish.deltaOnly`, `weather.grid.cellSize` |

---

## Part G. Contradictions between the docs

| # | Topic | Doc A | Doc B | Notes |
| :--- | :--- | :--- | :--- | :--- |
| 1 | Shard size | CR 14 "Small shards are the default" | HB 3.1, 9 `shards.count = 72`; HB 8.1 "about 220 ships per shard at 16k"; WO 13 "copy MassDrift (dozens)" | 167-220 players per shard is not small. Owner must reconcile |
| 2 | Warm spares default | WO 3 "Warm spares ... Off by default"; memory note (owner 2026-12-09) "standby copies ... default off" | WO 13, 13c; HB 9 `spares.count = 1`; BO 5 "1 warm spare" | WO 13 overrides WO 3; WO 3 is stale text |
| 3 | Coordinator copies | CR 2 "run as copies" | WO 3 no count; HB uses a single coordinator throughout | No multi-copy design |
| 4 | Who moves shards back | MD 2.1, 5 (conductor, per transcript) | CR 1, HB 2.2, WO 3 (coordinator) | Resolved in HB; MD 0 bullet says conductor "only ticks and collects acks", omitting reassignment, which contradicts MD 2.1 and CR 1 |
| 5 | Conductor placement | CR 1, HB 3.3 "conductor needs no placement logic" | HB 7.1 "conductor uses any live worker, chosen in map order" | Edge-case violation |
| 6 | Early warning owner | HB 6.3 coordinator reads heartbeats, `warn.*` | WO 13l.8 separate health watcher service; BO 3.8 | Duplicate job; unclear which owns `warn.*` |
| 7 | Replicas vs fault claim | HB 7.3 "single node loss covered" | HB 9 `shardmap.replicas 1`, `inputs.replicas 1` | |
| 8 | Hand-off budget | HB 8.2 `handoffMs 15` | HB 8.1 3-12 ms per shard x `maxShardsPerTick 4` | Up to 48 ms |
| 9 | "Every number is a setting (section 9)" | HB header | HB 8.2 fan-out 3 ms; HB 10.3 `test.*` not in section 9; PASS #7 "75 ms"; pilot counts | |
| 10 | Old paths kept | BO intro "old path kept until the owner signs off"; BO 11 | BO 2.4 "Retire ... geo weather; delete dead client modes" | Step 2.4 deletes before sign-off |
| 11 | Launch command route | HB 4.2 "launch" is a worker one-off on `inputs_oneoff` | WO 4 Hangar handles "launch, dock"; WO 2 one-offs go to their service, "never straight into a worker" | Pick one route |
| 12 | Visibility output target | MD 2.4 bitmaps go to workers, workers merge partials | WO 1 visibility maps go to gateways | Unlabelled gap-fill (CR 11) |
| 13 | Seats | WO 13 "no fixed seats", open roster | BO 3.6 "seats ... per copy"; CR 14 lists "seat ... counts" | Terminology from the old lobby model |
| 14 | Weather tiers | WO 13i "one planetary simulation (not three tiers)" | Outside scope: bible and `sweep2/part_F.md` (three tiers, 5 s / 750 ms / 350 ms); `SWEEP2_MERGED` conflict 15 marked resolved by 13i | If the owner now wants tiers, WO 13i must be reopened in writing |
| 15 | Swappable vs fixed bus | CR 13 "every part can ... be swapped" | CR 7 "NATS and JetStream carry all messages" | Owner to state which wins for the bus |
| 16 | Collision location | MD 2.3, 2.5 workers do not do collision; collision pods | WO 13 "code must support it"; no collision service in WO 1 or BO until step 10 | Risk it lands in workers (CR 3, 10) |
| 17 | Ground ships plane | WO 13 big ground ships in Transition | WO 13h Ground plane | Already marked as override; game data, not scale |
| 18 | Scale target | CR 12 "thousands"; owner "12,000+" | BO and HB measure to 64 only | Finding 1 |

---

## Part H. Recommended additions (minimum set)

1. Add `scale.targetPlayers` (12,000) and a BO step between 9 and 11: a stub-ship scale harness at 1k / 4k / 12k on real NATS, measuring per-stream leader load, per-copy ingest, and tick p99. Owner runs it (over 5 minutes).
2. Partition every hot JetStream stream and KV bucket by shard or player hash; partition counts are settings. Spread leaders across nodes.
3. Decouple shard count from player assignment (virtual shards or an owner-approved split protocol). Reconcile CR 14 "small shards" with 72.
4. Define `tick.gatedRoles` and a late policy for non-worker roles; keep the gated set small.
5. Design coordinator copies: lease-based single placer per scope.
6. Express all tick-relative timings as ticks or percentages of `tick.ms`.
7. Per-shard takeover targets computed by the coordinator; remove "map order" pick from the conductor.
8. Placement config (`placement.<service>.*`) and a named supervisor; distributed settings registry with live/restart/new-world scope per setting.
9. Copy counts, split keys and rate settings for every WO 4/5 service, visibility, line profile, admission, recorder, collision.
10. A `weather.*` settings block (`stepMs` independent of `tick.ms`, grid size, publish rate, copies, model) before BO step 6; owner to confirm one tier or three.
