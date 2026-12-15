> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Sweep part A

## MASSDRIFT_ALIGNMENT_DESIGN_2026-12-07.md

| Item | Status | Where in TODO/work order | Note |
| :--- | :--- | :--- | :--- |
| Conductor as clock: tick and ack messages, apply then calculate | DONE | TODO 4; WO 1 | M1 built, opt-in AMANN_TICK=clock (build 64) |
| Two-phase tick with halfway barrier (apply, then calculate) | DONE | WO 1 | Built in M1 clock mode; barrier is a second conductor message |
| Workers swap slices; gateway merges frames for clients | DONE | WO 1 | M1 clock mode; slice-merge.js split out of coordinator |
| Coordinator as its own service: start-up, placement, configuration | PLANNED | TODO 2 "Coordinator service"; WO 3 | Also TODO 4 for spawning and service table |
| Shards grouped by player: whole fleet in one shard | PLANNED | TODO 3 "Ships grouped into small shards" | Shard = player number mod AMANN_SHARDS |
| AMANN_SHARDS setting, default 72 | PLANNED | TODO 2 settings; WO 13 | Owner 12-10: copy MassDrift (dozens) for now, as a setting |
| Shard-to-worker map that works for any worker count | PLANNED | TODO 3 "Any number of workers" | Ownership fixed per round today (enableShard) |
| Move shards live with no visible jump | PLANNED | TODO 3 "shards movable between workers" | M3 |
| Remove the exactly-2-workers restore limit | PLANNED | TODO 2 | Checkpoints need exactly 2 workers today |
| Gateways: several copies, a few hundred players each | PLANNED | TODO 5 | |
| Gateway publishes inputs to durable raw-inputs stream | PLANNED | TODO 4 | M2 |
| Stateless validators check ownership and legality | PLANNED | TODO 4 "Validators"; WO 2 | M2 |
| One-off commands routed from validator to owning service | PLANNED | WO 2 | Dock, buy, take a station; never straight to a worker |
| Rejected inputs go to the anti-cheat stream | PLANNED | WO 2; WO 5 | |
| Intents store: latest input per ship, overwritten | PLANNED | TODO 2 "Inputs store" | Owner 12-08: try JetStream key-value first |
| Intents store behind one put/get/scan interface | MISSING | none | Owner 12-08 requirement; not in TODO or WO |
| Valkey backend later for a Linux server | MISSING | none | Owner 12-08 note only; no TODO or WO row |
| One-off commands kept in durable stream, never overwritten | PLANNED | WO 2 | Split from intents |
| Hand-off: new owner reads its shard's intents at once | PLANNED | TODO 2 hand-off brief | |
| Recovery stream: last 8 slices per worker, every tick | PLANNED | TODO 2 "Recovery stream"; WO 3 | Owner 4a #1 chose MassDrift way; replaces recorder |
| Recovery slice includes hidden state (RNG, pool, timers) | PLANNED | TODO 2; TODO 3 "Measure slice bytes" | Bigger than a swap slice; size not yet measured |
| Restore point 1 per second, keep 5 (earlier choice) | SUPERSEDED | TODO 2 "Recovery stream" | Owner 4a #1 replaced it with every tick, last 8 |
| Any failure restores every worker (today) | SUPERSEDED | TODO 2 hand-off brief; WO 13 | Owner 4a #2: only the dead worker's shards move |
| Only the dead worker's shards move to a live worker | PLANNED | TODO 2 hand-off brief; TODO 7 | Owner yes 4a #2; slowdown and one-tick flash |
| Conductor reassigns a dead worker's shards on ack timeout | PLANNED | TODO 0 (owner box); WO 13 | Owner answered 12-10 yes; TODO 0 still unticked |
| Shards move back after restarted worker is up 150 ticks | PLANNED | TODO 2 hand-off brief | Minimum stay also stops bouncing |
| Crash takeover: new worker loads recovery stream and intents | PLANNED | TODO 7 | M4; gap at most one tick with per-tick slices |
| Warm spares, off by default | SUPERSEDED | TODO 7 "off by default" | WO 13 owner answer: 1 warm spare, to be tested |
| Warm spare holds no shards and takes over in one tick | PLANNED | TODO 7; WO 3 | Owner 12-10: test warm-up, shutdown, moving shards to it |
| Early-warning drain: move shards off a sick worker before it fails | MISSING | none | Owner 12-09 request; not in TODO or WO |
| Early-warning signs and levels (green, yellow, orange, red) | MISSING | none | Design section 12 only; baselines and signs not in TODO or WO |
| Growth rule: add a worker when tick budget is used for a set time | PLANNED | TODO 3 "add and remove with load" | Thresholds to be settings |
| Shrink: move shards back and stop extra worker when quiet | PLANNED | TODO 3 "add and remove with load" | |
| Core pinning: one worker process per core, set by affinity | MISSING | none | Design 10.1 and 10.4; owner asked 12-09; no TODO or WO row |
| Coordinator decides shard moves; conductor only reports missed acks | SUPERSEDED | TODO 4 | WO 13 owner: conductor reassigns a dead worker's shards |
| Conductor diet: recorder reads slices itself | PLANNED | TODO 2 (recovery stream replaces recorder); TODO 4 | |
| Economy published by the value service, not the conductor | PLANNED | TODO 4 "Economy publishing ... leave the conductor" | |
| Service-table collection and process spawning move to coordinator | PLANNED | TODO 4 "Spawning and Services table" | |
| Ledger: journal, cargo, value queue and tally become one service | PLANNED | TODO 6; WO 5 | M5 |
| Value effects go from workers to ledger with unique keys | PLANNED | TODO 6 "unique event id" | Ack only after ledger accepts |
| Epoch fencing: refuse messages from older authority epochs | MISSING | none | Design 3.3 "kept from R1-R3"; not in TODO or WO |
| Hot-log design: JetStream, duplicate window, keep last X | NEEDS INFO | TODO 0 "Approve hot-log design"; WO 13 | Owner 12-10: step back and look at options first |
| Archiver copies old events to permanent storage | PLANNED | TODO 6; WO 5 | |
| Anti-cheat checker reads hot log and anti-cheat stream | PLANNED | WO 5 | Not in TODO 6 |
| Value items pending (unusable) until hot log confirms | PLANNED | TODO 6 | |
| Money and cargo services split by account, several copies | SUPERSEDED | TODO 6; WO 13 | WO 13: no money during play; trading off-map at stations |
| Value holds in tiers (small, medium, high escrow) | SUPERSEDED | TODO 0; TODO 10 "Value-hold tiers"; WO 13 | WO 13: 1 second for every tier, as a setting |
| Two-party trades: one atomic commit, unseen until saved | NEEDS INFO | none; WO 13 trading off-map | Design section 14 lane 3 awaits owner answer |
| Buffered logs flushed about once a second (input, anti-cheat, stats) | NEEDS INFO | none | Design section 14 lane 1 awaits owner answer |
| Single-owner value lane: pending until saved | PLANNED | TODO 6 "Items are pending" | Section 14 lane 2 |
| Mining settled once per restore point (AMANN_SETTLE=point) | DONE | TODO 1 (frozen stopgap) | Build 65; duplication edge noted in design 8.1 |
| Mining tally dropped on recovery and counted as miningDropped | DONE | TODO 1 | Build 65 rule (c) |
| Value queue: serial, settlement off the tick | DONE | TODO 1 | Build 66 |
| Value-tick counters (txPerSec, mineTally, effectsSeen) | NEEDS INFO | none | Build 65/66 status line does not list them |
| Gateway builds mining presentation itself; no 250 ms economy wait | NEEDS INFO | none | Build 65 8.3; status line silent |
| Journal in its own process (AMANN_JOURNAL=process) | DONE | TODO 1 "AMANN_JOURNAL" frozen | Build 66 |
| Service heartbeats per role; services table in sim.perf | DONE | TODO 4 (partly) | Build 66 status line |
| Per-service timing metrics (clockApplyWaitMs, worker ApplyMs) | DONE | WO 2 (report load) | M1 built per status line |
| Clock first-tick timeout (AMANN_ACK_FIRST_TIMEOUT_MS) | NEEDS INFO | none | Likely fix for 16-pilot clock failure; not in status line |
| Performance screens all link up (one nav, run id, export) | PLANNED | WO 2 (load reporting); TODO silent | Owner rule 12-07; link-up rule not written in TODO |
| Short load table: what each service owns and its load metric | PLANNED | TODO 1 | |
| Every service reports load: time, queue depth, messages per second | PLANNED | WO header | |
| Settings for shard count, shard size and move-back delay; nothing hard-coded | PLANNED | TODO 2 | Owner rule |
| Tick length 75 ms (MassDrift 400 ms) | PLANNED | TODO 0 "Confirm 75 ms"; WO 13 | Owner chose 75 ms; TODO 0 box still open |
| JetStream turned on in nats-server | PLANNED | TODO 2 "Turn on JetStream" | Owner yes 12-08 |
| Visibility pods: pair-parity split, per-player bitmaps | PLANNED | TODO 5 "Visibility services (M7)" | Owner yes 12-08 |
| Visibility: server never sends ships a player cannot see | PLANNED | TODO 5 | |
| Packed frames, 21-bit relative coordinates (fan-out) | SHELVED | TODO 5 "Packed frames later" | Owner shelved; TODO 5 still lists it as later |
| Collision pods | SHELVED | TODO 5; WO 13 "on hold" | Owner 12-08 no; code must still allow it |
| Rail guns: closest hit claim wins (defender authority) | PLANNED | TODO 3 "hit claims" | |
| Torpedo salvo owned by launching worker | PLANNED | TODO 3 "Shots in flight" | Point defence and salvo rule not named in TODO |
| Cross-worker claims buffered and applied next tick | PLANNED | TODO 3 "claims carry the map version" | |
| Ownership map version on slices, claims and inputs; stale ones rejected | PLANNED | TODO 3 | Design section 15 safe pattern |
| Shots in flight move with their shard at tick boundary | PLANNED | TODO 3 | |
| Planned move: old owner publishes state at N, new owner owns from N+1 | PLANNED | TODO 3 "shards movable" | M3 |
| Hand-over size about 400 bytes per ship (estimate) | PLANNED | TODO 3 "Measure slice bytes and parse time" | TODO measures slices, not hand-overs |
| Compact binary encoding for the worker-to-worker slice swap | MISSING | none | Design 13 says it may pay; not in TODO or WO |
| Shards by player, not zone sharding | DROPPED | none | Zone sharding rejected (design 11.4, 13) |
| Proximity gravity placement (AMANN_PLACEMENT=gravity) | MISSING | none | Owner kept it 12-09 with limits; meaning answered later; not in TODO or WO |
| Placement plug-in: balance (MassDrift) first | PLANNED | TODO 3 | Build before gravity |
| Hysteresis: minimum stay, rate-limited moves | PLANNED | TODO 2 hand-off brief | About 150 ticks |
| Geo workers: group by interaction; send slices only to nearby workers | NEEDS INFO | none | Owner planning talk 12-09; interest filtering undecided; not in TODO |
| Hand-off network simulation (virtual workers, latency, worker kills) | MISSING | none | Owner open to it; not in TODO or WO |
| Pre-copy a shard ahead of a move and sync the last tick | NEEDS INFO | none | Option only; not decided |
| Many small shards (1000+) or a battle shard for two fleets | NEEDS INFO | none | To test in hand-off simulation |
| Shards per worker not fixed; rebalanced by tick cost | PLANNED | TODO 3 | Warm spare holds 0 shards |
| Shard holds pilots, fleets, projectiles, deployment, crew, intents | PLANNED | TODO 3 | Design 13 |
| Measure shot and projectile cost at 8 and 32 pilots first | MISSING | none | Design 16 next step; not in TODO or WO |
| Rapid-fire burst as one segmented object | PLANNED | TODO 10 "Projectile bursts"; WO 13 | WO 13: a ship-systems service, owner decision first |
| Weather: workers sample weather for their own ships | SUPERSEDED | TODO 9, TODO 10 | WO 4 and 13: change-driven, never polled |
| Weather: pick one model | PLANNED | TODO 9, TODO 10 | WO 13 chose latest Band Lab model; TODO still open |
| Deterministic input log and replay (raw-inputs stream) | PLANNED | TODO 10 "Deterministic input log and replay" | Backlog, unscheduled |
| Recorder replaced by the recovery stream | PLANNED | TODO 2 "replacing the recorder" | |
| Remove old paths (AMANN_TICK=conductor, recorder, 2-worker code) | PLANNED | TODO 8 | After owner sign-off |
| Fresh data folder after each step from M1 | PLANNED | TODO 3 heading | |
| Worker audit: mining, crew, deployment, fingerprint, garage fit off workers | PLANNED | TODO 3b; WO 13 | |
| Conductor does one job: start ticks, collect acks, report misses | PLANNED | TODO 4 "Conductor back to one job" | WO 10 |

## SESSION_SUMMARY_2026-12-09.md

| Item | Status | Where in TODO/work order | Note |
| :--- | :--- | :--- | :--- |
| Recovery: save every tick, keep last 8 per worker | PLANNED | TODO 2 "Recovery stream" | Decision 12-08 |
| Worker dies: move only its shards to a live worker | PLANNED | TODO 2 hand-off brief; TODO 7 | |
| Shard count: a setting, default 72, split across workers | PLANNED | TODO 2; TODO 3 | |
| Ship inputs: latest per ship in memory, overwritten (JetStream key-value) | PLANNED | TODO 2 "Inputs store" | |
| One-off commands (buy, take a station) stored, never overwritten | PLANNED | WO 2 | |
| JetStream on | PLANNED | TODO 2 "Turn on JetStream" | |
| Tick stays at 75 ms | PLANNED | TODO 0 "Confirm 75 ms"; WO 13 | TODO 0 box still open |
| Collision services: no | SHELVED | TODO 5; WO 13 | |
| Visibility services: yes, as step M7 | PLANNED | TODO 5 "Visibility services (M7)" | |
| Mining saves once a second, not every tick | DONE | TODO 1 (frozen stopgap) | Build 65 |
| Frames no longer wait for money updates | DONE | TODO 1 | Build 65 |
| New counters for saves | DONE | TODO 1 | Build 65 |
| Once-a-second save cost a 35 ms spike; moved off tick | DONE | TODO 1 | Build 66 background queue |
| Journal moves to its own process | DONE | TODO 1 "AMANN_JOURNAL" frozen | Build 66 |
| Services table: every process, red when missing | DONE | TODO 4 (partly) | Build 66 |
| 30-second wait on first clock tick (16-pilot clock death) | DONE | none | Build 66 per this summary; alignment status line silent |
| Build 66 logging and counters for clock failures | DONE | none | Build 66 |
| Owner test of build 66 (START_VIRTUAL_PLAYERS runs) | PLANNED | TODO 0 | Owner action still open |
| Conductor does one job: start tick and collect "done" reports | PLANNED | TODO 4 "Conductor back to one job" | |
| Reset step 1: conductor diet (recorder, money publish, coordinator) | NEEDS INFO | TODO 4 | Owner has not said "go" yet |
| Reset step 2: validators (M2), 8000 commands split | PLANNED | TODO 4 "Validators" | |
| Reset step 3: ledger (M5) from journal, cargo and money queue | PLANNED | TODO 6 | |
| Reset step 4: shards and growing coordinator (M3) | PLANNED | TODO 2; TODO 3 | |
| Workers pinned to cores | MISSING | none | Reset step 4; not in TODO or WO |
| Reset step 5: takeover and warm spares (M4) | PLANNED | TODO 7 | |
| Reset step 6: visibility (M7) | PLANNED | TODO 5 | |
| Workers grow and shrink with load | PLANNED | TODO 3 "add and remove with load" | |
| Everything modular and scalable (2 workers now) | PLANNED | TODO 2 settings; WO header | Owner hard rule |
| Performance screens link up with existing ones | PLANNED | WO header; TODO silent | Owner rule; link-up not written as TODO |
| Move ships between workers in real time, a shard at a tick boundary | PLANNED | TODO 3 "shards movable between workers" | |
| Latest inputs read from shared store on hand-over | PLANNED | TODO 2 "Inputs store" | |
| Hand-over about 400 bytes per ship, sent once per move | PLANNED | TODO 3 "Measure slice bytes" | |
| Players should see nothing during a planned move | PLANNED | TODO 3 | Measure in hand-off simulation (not in TODO) |
| Proximity gravity placement, kept with limits | MISSING | none | Owner kept it; not in TODO or WO |
| Gravity and balance as plug-ins, compared with virtual players | MISSING | none | Balance is PLANNED TODO 3; gravity plug-in is not |
| Battle workers carry fewer ships, go on fastest cores | MISSING | none | Core choice not in TODO or WO |
| Early warning: yellow watch, orange drain to warm spare, red takeover | MISSING | none | Design section 12; not in TODO or WO |
| Per-worker baseline for early warning | MISSING | none | Same request |
| If all workers slow together, add a worker instead of draining | MISSING | none | Ties to growth rule (TODO 3) but not written |
| Data size: compact encoding matters for per-tick JSON swap | MISSING | none | Not in TODO or WO |
| Geographic workers meaning: shard by location and interaction | MISSING | none | Owner answered in this summary; hybrid only, not in TODO or WO |
| Owner go for reset step 1 (conductor diet) | NEEDS INFO | TODO 4 | Waiting on owner |
| Owner: run virtual players on build 66 and send JSON | PLANNED | TODO 0 | |

## EGM_WEEK_REVIEW_2026-12-09.md

| Item | Status | Where in TODO/work order | Note |
| :--- | :--- | :--- | :--- |
| Builds 64-66 done: clock tick, mining saved once a second, journal process, Services table | DONE | TODO 1; TODO 4 (partly) | |
| Clock tick measured at 8 pilots: median 24.5 ms vs 38.3 ms | DONE | none | Measured result, not a task |
| Owner runs build 66 (both virtual player launchers) | PLANNED | TODO 0 | Everything assumes clock path works at 16 pilots |
| Freeze interim value path (tally, queue, AMANN_SETTLE, AMANN_JOURNAL) | DONE | TODO 1 (checked) | |
| Throwaway interim value code replaced by ledger (M5) | PLANNED | TODO 6 | |
| Coordinator risks becoming the next conductor | MISSING | none | Catalyst split (map keeper, placement, health, spawn) not in TODO |
| Versioned, pull-based ownership map over small cells | NEEDS INFO | TODO 2; TODO 3 | Proposed; owner has not decided |
| Planned move and crash takeover as one operation | NEEDS INFO | TODO 2; TODO 7 | Proposed; depends on hot standby decision |
| Per-worker recovery stream (hand-off reads from it) | PLANNED | TODO 2 "Recovery stream" | Missing from order per review; now in TODO 2 |
| Remove the exactly-2-workers restore limit | PLANNED | TODO 2 | Missing from order per review |
| Deferred crash tests with owner | PLANNED | TODO 6; TODO 7; TODO 8 | |
| M6 sign-off and removing old paths | PLANNED | TODO 8 | |
| One fresh-data-folder switch for shards and hand-off | PLANNED | TODO 3 heading "one fresh data folder" | |
| Hand-off design on paper before code | PLANNED | TODO 2 hand-off brief | |
| Hand-off network simulation (no game files): cell 5/10/50 pilots | MISSING | none | Not in TODO or WO |
| Measure hand-off time, double-owned or lost ships, lost inputs, bytes | MISSING | none | Part of simulation; not in TODO or WO |
| Small shards are the default (owner 12-09) | SUPERSEDED | TODO 3 "small shards = owner decision" | WO 13 (12-10): copy MassDrift dozens of shards for now |
| Shard size a setting; no hard-coded counts or sizes | PLANNED | TODO 2 "nothing hard-coded"; WO 13 | |
| Small cells of 5-10 pilots; gravity packs cells while they fit | MISSING | none | Catalyst idea; depends on gravity plug-in not in TODO |
| "Saved" value rule: modes disk (default) or replicas:N | NEEDS INFO | TODO 6; WO 13 | Owner gave default disk 12-09; WO 13 wants hot-log step back |
| Standby copies: default off as a setting; check slices as free standby | NEEDS INFO | TODO 7 "Warm spares, off by default" | Owner unsure; WO 13 says 1 warm spare to test |
| Synced hot standby per shard (one path for moves and crashes) | NEEDS INFO | none | Proposed; owner question |
| Split coordinator into map keeper plus placement, health, spawn services | NEEDS INFO | TODO 2 "Coordinator service" | Proposed catalyst idea |
| Workers pull their assignment from a versioned map | NEEDS INFO | TODO 3 | Proposed catalyst idea |
| Write lanes: buffered logs, single-owner value, two-party trades (sec 14) | NEEDS INFO | none | Owner still open per review |
| Value-hold tiers (sec 15) | SUPERSEDED | TODO 10 "Value-hold tiers"; WO 13 | WO 13: 1 second for every tier, as a setting |
| Bursts as one object; send "fires from tick A to B" | PLANNED | TODO 10 "Projectile bursts" | Missiles stay separate objects |
| Missiles stay separate objects | PLANNED | TODO 10 | |
| Doc nits: session summary geographic question; intents store listed open; M2-M5 order | MISSING | none | Doc upkeep not in TODO; TODO 1 covers only other docs |
| Pinning, early warning, gravity, value tiers, write lanes, bursts: design ahead of hand-off | NEEDS INFO | TODO 2; TODO 3; TODO 7 | Review says park these until the hand-off exists; owner to decide |

## EGM_DESIGN_CRITIC_2026-12-09.md

| Item | Status | Where in TODO/work order | Note |
| :--- | :--- | :--- | :--- |
| Per-service scaling table: cost, ceiling, scale-out, load metric | PLANNED | TODO 1 "Short load table" | TODO 1 covers owns and metric only; critic wants more columns |
| Slice all-to-all swap: interest filtering before step 3 | MISSING | none | Traffic grows with worker count squared; not in TODO or WO |
| Per-shard slice subscriptions instead of every slice to every worker | MISSING | none | Critic fix; not in TODO or WO |
| Binary slice format as a setting | MISSING | none | Critic fix; WO silent |
| Measure slice bytes and parse time | PLANNED | TODO 3 "Measure slice bytes and parse time" | |
| Gateway: N copies, each with a player partition | PLANNED | TODO 5 "several gateway copies" | |
| Per-player visibility filtering before 1k players, not M7 | NEEDS INFO | TODO 5 (M7 ordering) | Owner must decide whether to move it earlier |
| Ledger partitioned by account, value handled idempotently per partition | PLANNED | TODO 6 "split by account" | Critic also proposes shard partition |
| Only two-party trades cross partitions | NEEDS INFO | none | Two-party value lane still open |
| Report queue depth for each value service | PLANNED | WO header (every service reports load) | |
| Acks per worker; optional per-machine ack aggregators | MISSING | none | Acks per worker already in M1; aggregators not in TODO |
| Shard map in replicated key-value bucket; publish diffs | MISSING | none | Not in TODO or WO |
| Map keeper, placement, health and spawn kept as separate services | MISSING | none | Not in TODO 2 (single coordinator) |
| Message-rate budget per subject class; report broker lag | MISSING | none | Not in TODO or WO |
| NATS clustering plan before M3 | MISSING | none | Not in TODO or WO |
| Hand-off as two-phase: prepare, then one compare-and-set commit | MISSING | none | TODO 2 hand-off brief lacks commit protocol |
| Hand-off timeouts and rollback | MISSING | none | |
| Stale hit claims retried against current map; idempotent by tick, shooter, shot id | MISSING | TODO 3 "claims carry the map version" | Retry and idempotency not written |
| Level inputs kept apart from sequenced, acknowledged event inputs | PLANNED | WO 2; TODO 2 "Inputs store" | |
| Recovery stream keyed by shard, not worker | MISSING | TODO 2 says per worker | Conflicts with TODO 2 wording |
| Ledger "world rewound to tick T" operation voids pending events | MISSING | none | Not in TODO 6 |
| State the maximum value lost per crash | MISSING | none | Owner decision wording unclear |
| Value events carry (tick, worker, seq, map version) | PLANNED | TODO 6 "unique event id" | Map version not in TODO 6 |
| Value holds: escrow state machine; held ship as shard lock | SUPERSEDED | TODO 10 "Value-hold tiers"; WO 13 | WO 13: 1 second for all tiers |
| Drain-rate cap as a setting | MISSING | TODO 7 | Early-warning drain not in TODO |
| Spare must prove healthy before taking shards | MISSING | TODO 7 | |
| Shelving compact slices: justify the deviation | NEEDS INFO | none | Owner to decide |
| Gravity placement off until balance proven, with pass/fail | MISSING | none | Balance is PLANNED TODO 3; gravity not in TODO |
| Alternatives sections for early warning, bursts and value tiers | MISSING | none | Not in TODO or WO |
| Small cells (about 1000 shards at 10k) cost the map and streams | SUPERSEDED | TODO 3; WO 13 | WO 13: copy MassDrift dozens of shards for now |
| Mark the single ledger as our deviation from MassDrift | MISSING | none | Doc marking; TODO silent |
| Hand-off brief with failure protocol | PLANNED | TODO 2 hand-off brief | Failure protocol part not written |
| Pass/fail numbers at 1k and 10k: bytes per tick, p99 hand-off, hand-offs per second | PLANNED | TODO 2 "pass/fail numbers" | Settings with defaults |
| Measure whether JSON slices carry full state (standby question) | MISSING | none | Not in TODO 3 |
| Intents store key schema and level/event split | PLANNED | TODO 2 "Inputs store"; WO 2 | Key is shard.ship per design 4b |
| Cost-per-cell metric for placement | MISSING | none | Cells not in TODO or WO |
| Map keeper design | MISSING | none | |
| Step 4 simulation covers every field added to the save fingerprint | MISSING | none | Avoids a second data-folder wipe |
| Every threshold ("for example", "to tune") becomes a setting with a default | PLANNED | TODO 2 "nothing hard-coded" | |

## EGM_STAGE8_MASSDRIFT_CONFORMANCE_2026-12-09.md

| Item | Status | Where in TODO/work order | Note |
| :--- | :--- | :--- | :--- |
| Conductor tick, acks, ack timeout and shard reassignment (MassDrift job) | PLANNED | TODO 4; TODO 0 "Confirm the conductor also hands a dead worker's shards" | WO 13 owner answer 12-10: yes |
| Source conflict: does conductor reassign shards? | PLANNED | TODO 0 | Review adopts MassDrift reading; owner answered yes in WO 13 |
| Move-back delay after restart | PLANNED | TODO 2 hand-off brief | Setting, not hard-coded |
| Workers and two-phase tick (M1) | DONE | WO 1 | Built in build 64 clock mode |
| Recovery stream: last 8 slices per worker | PLANNED | TODO 2 "Recovery stream" | |
| Full all-to-all slice swap | DONE | WO 1 | Clock mode swaps slices directly |
| Validators and raw inputs stream | PLANNED | TODO 4 | M2 |
| Intents store | PLANNED | TODO 2 "Inputs store" | |
| N gateways | PLANNED | TODO 5 | |
| Visibility pods | PLANNED | TODO 5 "Visibility services (M7)" | |
| Collision pods: MassDrift has them; our workers do no collision | SHELVED | TODO 5; WO 13 "on hold" | Owner 12-08 no |
| Warm spares (planned by MassDrift, not built by them) | PLANNED | TODO 7 | Owner 12-10: 1 spare to test |
| NATS and JetStream | PLANNED | TODO 2 "Turn on JetStream" | |
| Ledger: one service on the journal pattern; add copies only on queue depth | NEEDS INFO | TODO 6 "several copies each"; WO 5 | Conflicts with TODO 6 split into cargo, money and mining services |
| Ledger design sign-off by owner | NEEDS INFO | TODO 0 "Approve the hot-log design" | |
| Persistence beyond 8 slices (recorder, restore points) | SUPERSEDED | TODO 2 "replacing the recorder" | None for now; 8 slices plus intents store |
| Coordinator: one coordinator run as copies, split only if measured | PLANNED | TODO 2 "Coordinator service" | |
| Coordinator split into separate services | NEEDS INFO | TODO 2 | Review says drift; reviewer and critic propose it |
| Map storage: one versioned map held in the coordinator | PLANNED | TODO 2; TODO 3 | |
| Replicated key-value shard map with diffs | DROPPED | none | Stage 8 drift list |
| Live move uses takeover path; prepare/commit only if a test shows double ownership | NEEDS INFO | TODO 3 "shards movable" | Critic asks for prepare/commit now |
| Planned move (live) at tick boundary | PLANNED | TODO 3 "shards movable between workers" | |
| Binary slice format: only if measurement fails a threshold | PLANNED | TODO 3 "Measure slice bytes and parse time" | Stage 8 says measure first |
| Interest-filtered per-shard slices as prerequisite | DROPPED | none | Stage 8 drift list; measure first |
| Shard-keyed recovery stream | DROPPED | none | Stage 8 drift list; critic asked for it |
| Separate health service | DROPPED | none | Stage 8 drift list |
| Per-machine ack aggregators | DROPPED | none | Stage 8 drift list |
| Gravity placement | NEEDS INFO | TODO 3 (balance only) | Owner kept it 12-09; review calls it drift until balance proven |
| Balance placement rule (MassDrift-like) | PLANNED | TODO 3 | |
| Partitioned ledger with escrow and rewind before a problem is measured | NEEDS INFO | TODO 6 | Stage 8 says defer until measured |
| Value tiers | SUPERSEDED | TODO 10 "Value-hold tiers"; WO 13 | WO 13: 1 second for every tier |
| Bursts, early warning, weather service: after server is proven | PLANNED | TODO 9 (weather); TODO 10 (bursts) | Early warning not in TODO (see design file rows) |
| Journal lanes (buffered writes) deferred | NEEDS INFO | none | Owner question 12-09 unanswered |
| Standby copies: no standby; spares as a setting | SUPERSEDED | TODO 7; WO 13 | WO 13: 1 warm spare, to be tested |
| Spare must prove healthy before it takes shards | MISSING | TODO 7 | Not in TODO |
| Conductor or NATS death: restart under supervisor, no election | MISSING | none | Not in TODO or WO |
| Everything through the durable raw inputs stream | NEEDS INFO | TODO 4; WO 2 | Conflicts with owner 12-08 overwrite of intents |
| Keep AMANN_TICK=conductor and 2-worker paths past M6 | PLANNED | TODO 8 | Remove after sign-off |
| Small shards by default, size a setting (72 only an example) | SUPERSEDED | TODO 3; WO 13 | WO 13: copy MassDrift dozens of shards for now |
| Services table and load metrics for each service | PLANNED | TODO 1 "Short load table" | Table exists in build 66 |
| Weather as a service | PLANNED | TODO 9; TODO 10 | Only after server proven |

## EGM_NOW_VS_TARGET_2026-12-10.md

| Item | Status | Where in TODO/work order | Note |
| :--- | :--- | :--- | :--- |
| Client to gateway: several gateways instead of one | PLANNED | TODO 5 "Several gateway copies" | Build 66 has one gateway |
| Gateway publishes inputs to the raw-inputs stream | PLANNED | TODO 4 "Gateway publishes inputs" | Needs JetStream on (TODO 2) |
| Validators check inputs (stateless, many copies) | PLANNED | TODO 4 "Validators" | Conductor checks today |
| Inputs store read by workers | PLANNED | TODO 2 "Inputs store" | Missing in build 66 |
| Conductor tick and acks, cut from about nine jobs to one | PLANNED | TODO 4 "Conductor back to one job" | Tick and acks already built (M1) |
| Workers' two-step tick and slice swap | DONE | WO 1 | Built in M1 clock mode |
| Ship ownership fixed per round (move to shards) | PLANNED | TODO 3; TODO 2 "Remove the exactly-2-workers restore limit" | |
| Visibility services | PLANNED | TODO 5 "Visibility services (M7)" | |
| Packed frames out through many gateways | SHELVED | TODO 5 "Packed frames later" | Owner shelved fan-out compression; TODO still lists it as later |
| Cargo, money and mining services write to the JetStream hot log | PLANNED | TODO 6 | Hot-log design needs owner review |
| Archiver copies to permanent storage | PLANNED | TODO 6 "Archiver service" | |
| Crash takeover from recovery stream and inputs store | PLANNED | TODO 7 | Recorder exists; restore needs exactly 2 workers |
| Shards and hand-off (M3), plus the coordinator | PLANNED | TODO 2; TODO 3 | Top gap 1 |
| JetStream turned on | PLANNED | TODO 2 "Turn on JetStream" | Top gap 3; owner said yes 12-08 |
| Recovery stream | PLANNED | TODO 2 "Recovery stream" | Top gap 4 |
| Value path: separate cargo, money and mining services, hot log, archiver | PLANNED | TODO 6 | Top gap 5; money service conflicts with WO 13 |
| Money service during play | SUPERSEDED | TODO 6; WO 13 | WO 13: no money during play; trading off-map |
| Stopgap value code frozen (mining tally, value queue, switches) | DONE | TODO 1 (checked) | |
| Journal write lanes absorbed by the hot log | NEEDS INFO | none | Owner review of hot-log options (WO 13) |
| "One ledger" replaced by the hot-log proposal | NEEDS INFO | TODO 0 "Approve the hot-log design" | Owner decision open |
| Milestone numbers do not match roadmap order; roadmap order wins | SUPERSEDED | WO 8 "Follow TODO_MASSDRIFT_COMPLIANCE.md" | Milestone numbers are labels only |
| Coordinator and JetStream go into step 4 of the roadmap | PLANNED | TODO 2 | |
| Intents store and inputs store are one thing; JetStream KV choice needs a reason | PLANNED | TODO 2 "Inputs store" | Reason is in design 4b (no extra program) |
| Collision services: owner confirmation | NEEDS INFO | TODO 0 "Collision services: still no?" | Owner said no 12-08; TODO still asks |
| 75 ms tick: owner confirmation and justification | PLANNED | TODO 0 "Confirm the 75 ms tick"; WO 13 | Owner chose 75 ms |
