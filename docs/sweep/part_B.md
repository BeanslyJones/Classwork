> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Sweep part B

## PENDING_WORK_2026-12-07.md

| Item | Status | Where in TODO/work order | Note |
| :--- | :--- | :--- | :--- |
| Crew walk ship interiors on corridor tiles, docked only | DONE | — | Builds 39-47 |
| Crew suits and guns from lockers; switch pilot seats between ships | DONE | — | Builds 39-47 |
| Every placeable part has neighbour effects; parts grow with hull size | DONE | — | Builds 39-47 |
| Ship layout sets battle speed, fire rate, damage-taken multipliers | DONE | — | Builds 39-47 |
| "A station makes a part better, never makes it work" rule | SUPERSEDED | — | Replaced by owner decision 1 (2026-12-07) |
| Small ships have no stations | MISSING | — | Owner decision 1; not in TODO or work order |
| Medium ships: stations make parts better; modules work without them | DONE | — | Build 39 rule kept; battle carry-over is A5 |
| Large and bigger ships: advanced modules need their station operated | MISSING | — | Task A2; not in TODO or work order |
| Mark each advanced module with its station role (A1) | MISSING | — | Build 48 added role parts; marking still open |
| Automation module: solo owner runs stations from menus (A3) | PLANNED | Work order §13 ("modules can replace crew") | Decision 13 detail not in TODO |
| Automation parts, wiring and heat check | DONE | — | Build 49 |
| AI efficiency loss per status level, data-driven | DONE | — | Build 50 |
| Builder shows AI-run stations, quality and warnings | DONE | — | Build 51 |
| Stations and AI reach battle | DONE | — | Build 52 |
| Crew claim stations on server; access policy; skills raise quality | DONE | — | Build 53 |
| Server sends access policy, holders, skills; battle Stations menu | DONE | — | Build 54 |
| One station per player; damaged station keeps crew; leave on death | DONE | — | Build 55 |
| Live heat in battle for AI parts | PLANNED | TODO §10 Ships and economy (heat, data only today) | Pending-work "still to do" |
| Numeric battle radiation level | MISSING | — | Pending-work "still to do"; not in TODO |
| Server crew leases feeding `sim.sortie.crew` | PLANNED | TODO §3b (crew stations off workers) | Also work order §4 Crew service |
| Wiring `crewStation` to the gateway | MISSING | — | Pending-work "still to do"; not in TODO |
| Unheld ships follow standing orders | DONE | — | Build 39 default still stands |
| Interior state lives outside the per-tick checkpoint | PLANNED | Work order §4 (Interior service) | Same as B1 |
| Crew interiors apply to new worlds only | DONE | — | Build 39 default still stands |
| Owner grants stations and can take them back | DONE | — | Build 39 default; build 53 |
| Security and Hangar get new station parts; others use existing stations | DONE | — | Build 48 |
| Medium-ship size step 4x area (was 5x); part tests with new numbers | MISSING | — | Task A4; `sizeScale` already data |
| Ships may be any shape, not only circular | MISSING | — | Decision 5; not in TODO or work order |
| Pilot steers by click, click-and-hold, or controller | MISSING | — | Decision 3; build status unverified |
| Small ships: remote steering only; their AI only shoots | MISSING | — | Decision 4 / task D1 |
| Planet disrupts advanced AI; standing orders stay simple rules | MISSING | — | Decision 4 / task D2 |
| Walking during battle must work | PLANNED | TODO §10 Crew and interiors ("Walking during battle") | Decision 6 |
| Crew goes in now, not after polish list | DONE | — | Decision 7; crew builds 39-47 |
| First crew test fits in today's 8 player seats | PLANNED | TODO §10 ("crew's own fleet while crewing"); work order §13 | Task C1 |
| Crew count visible to outsiders only through scanners | PLANNED | TODO §10 ("crew count visible") | Task E1 |
| Crew on missions: no own fleet; crew die with ship | PLANNED | TODO §10 ("crew death"); work order §13 | Tasks B4, C1 |
| Front danger: damage, fuel drain, scrambled instruments | MISSING | — | Decision 11 / task F1 |
| Battle weather: whole arena takes landing-site weather | DONE | — | G1; owner confirmed 2026-12-07 |
| Carry weather and front danger in the durable tick | PLANNED | TODO §10 Weather ("weather affects ships in durable mode") | Task G2 |
| A5 station bonuses carried into battle | MISSING | — | Bonuses show only in ship builder |
| B1 interior service outside the battle tick | PLANNED | Work order §4 (Interior service, own rate) | 8 walking crew costs nothing on tick |
| B2 station leases on the server, durable | PLANNED | TODO §3b; work order §4 | Lease survives restart |
| B3 battle view for crew: walk and work stations | PLANNED | TODO §10 "Walking during battle" | Done when a battery needs crew to fire |
| C2 separate player identity from seat and team | MISSING | — | Planned refactor; not in TODO |
| F1 front danger meter acts on ships in battle | MISSING | — | Three effects, each tested |
| H1 live two-pilot market sale test | PLANNED | TODO §10 "Live market sale and crash-to-crystal checks" | |
| H2 shot-down ship crashes to crystals; out-of-energy crash rule | PLANNED | TODO §10 "crash-to-crystal checks"; §10 Ships "crystal cores" | |
| H3 crystal rain: which weather combination rains crystals | NEEDS INFO | — | Owner decision required |
| H4 very large grids may need canvas instead of SVG | MISSING | — | Not in TODO or work order |
| H5 live runs: install owned part in a Rook; restart mid-repair | MISSING | — | Not in TODO; partial overlap with §10 live runs |
| I1 deterministic input log and separate anti-cheat log, with keyframes | PLANNED | TODO §10 Server extras | Replay and anti-cheat log |
| I2 crash and power-loss tests | PLANNED | TODO §6, §7 ("crash tests with owner"); §10 | |
| I3 station and ledger service with idle throttle | PLANNED | Work order §5 (money service); TODO §6 | Idle throttle not covered anywhere |
| L network bandwidth (fan-out) shelved as test baseline | SHELVED | TODO §5 "Packed frames later" | Owner: do not do now (2026-12-07) |
| Shelved bandwidth: measure JSON/SSE baseline before any change | SHELVED | TODO §5 ("Packed frames later") | Owner: test checkpoint, do not do now |
| Trim durable frame: layouts and mining sent only on change; deltas | MISSING | — | Shelved plan step 2; not in TODO |
| Shared binary ship frame: quantised positions, ids in order | PLANNED | TODO §5 "Packed frames later (12-16 bytes per ship)" | Shelved plan step 3 |
| J1 crew repair reach: costlier or impossible in the field | NEEDS INFO | — | Owner decision needed |
| J2 heat and power from layout do not reach battle | PLANNED | TODO §10 Ships ("heat, power... data only today") | |
| K0 server tick nearly full at 8 ships; durability costs most | PLANNED | TODO §8 (re-measure at 8, 16, 32+); §3 measure slice bytes | Fix options not in TODO |
| K1 proposal write p95 spikes (suspected WAL flush) | MISSING | — | Not in TODO or work order |
| K2 1,000-ship benchmark times out in `bench.js` | MISSING | — | Set aside, never fixed |
| K3 first `hello` has no seed or mode | MISSING | — | Harmless today |
| K4 monitoring dashboard broken | MISSING | — | Owner rated low priority |
| K5 one-time 81 ms fit spike at startup | MISSING | — | Staggering fixes after first tick |
| K6 walk-view browser run crashed once, unexplained | MISSING | — | Never reproduced |
| K7 moving a part or tile is remove then place, not atomic | MISSING | — | Can lose item if place fails |
| K8 crew state only in browser; lost on refresh | PLANNED | TODO §3b; work order §4 (Crew service); task B2 | |
| K9 buried hatch can be placed; only a warning shown | MISSING | — | |
| K10 battle radiation uniform; front danger not acting | PLANNED | TODO §10 Weather; tasks F1, G2 | |
| K11 Orbital Command falls back to local weather | MISSING | — | |
| K12 fights slow (about 1 kill per side per 30-45 s) | NEEDS INFO | — | Carrier economy numbers are guesses |
| K13 Windows end-to-end run with real NATS broker | PLANNED | TODO §10 "Live NATS runs and crash tests" | |
| K14 extraction and sale with economy on | PLANNED | TODO §10 "Live market sale" | |
| K15 crash and power-loss tests | PLANNED | TODO §7; §10 crash tests | Same as I2 |
| K16 long idle-in-station runs | MISSING | — | Never verified |
| K17 two live test files not run since build 38 | MISSING | — | Need a broker |
| Each step adds at most 0.5 ms per tick at 1,000 ships | MISSING | — | Plan gate; TODO §8 covers only re-measure |
| Full non-live test set stays under 3 minutes | MISSING | — | Plan gate |
| Build 56 smooth battle weather (interpolation, 30 Hz resample) | DONE | — | Zipped; owner Windows test still needed |
| Build 56: re-run other-folder test suite (about 3.5 min) | MISSING | — | Stopped early; needs owner approval (over 5 min rule) |
| Build 56: check durable NATS weather keeps moving (`wx.stats`) | PLANNED | TODO §10 "Live NATS runs" | |
| Build 56: owner verdict on 30 Hz smoothness | NEEDS INFO | — | Tune `minResampleMs` |
| Build 67: interior view of owned ships at zoom | SHELVED | TODO §10 Crew and interiors ("shelved build 67") | |
| Build 68: buy ships carrier first, test money, hangar placement | SHELVED | TODO §10 Ships ("shelved build 68"); work order §11 admission service | |
| Shield glow by radiation zone; keep shield colour visible | MISSING | — | No battle shield visual yet |
| Server tick cost: validate every Nth checkpoint; save per-tick changes | MISSING | — | Second report; not in TODO |
| Boarding on its own sub-bus | PLANNED | Work order §11 (Boarding, own rate); §9 | Design in STATIONS_IN_BATTLE doc |
| Build 57 finer detail timers (`AMANN_DETAIL_TIMING`) | DONE | — | Measurement only; shipped |
| Build 57 owner Windows timing run and results | DONE | — | Results drove build 58 |
| Build 58 checkpoint: stop saving empty projectile slots (schema v3) | DONE | — | Deserialize 12 ms to 1 ms |
| Build 58 legacy folder: old launchers moved to `legacy\` | DONE | — | Readme rewritten for build 58 |
| Build 58 owner run: tick 36.6 ms median at 4 ships | DONE | — | Measured; recorded |
| Journal: 5 synchronous transactions (about 15 ms) | PLANNED | TODO §0 (approve hot-log design); §6 | Merge needs owner approval and crash tests |
| Proposal canonical form (about 2 ms) | MISSING | — | P1 candidate |
| Workers' own checkpoint save and bus round trip cost | MISSING | — | About 8-11 ms per tick in workers |
| NATS monitor port fix (`-m 8222` on 127.0.0.1) | DONE | — | Build 57 zip |
| Tick pacing against an absolute deadline (build 59) | DONE | — | 13.33 ticks/s reached on owner run |
| Save format unchanged for build 59 pacing fix | DONE | — | Build 58 data folder still works |
| NATS bus trace capture procedure (`ENABLE_TRACE.cmd`, trace seconds) | DONE | — | Tooling note |
| Seats and workers as settings (`AMANN_MAX_SEATS`, `AMANN_WORKERS`) | DONE | TODO §2 (settings, nothing hard-coded) | Build 60; only 2 workers run tested |
| Remove the exactly-2-workers restore limit | PLANNED | TODO §2 ("Remove the exactly-2-workers restore limit") | |
| Virtual LAN player tool and load ladder tool | DONE | — | Build 60 |
| Browser lobby and HUD lists assume at most 8 people | PLANNED | TODO §10 Open roster ("remove 8-seat and 128-player caps") | Build 60 note |
| Per-tick full checkpoint cannot reach hundreds of ships | DONE | — | Measured at build 60; drove recorder redesign |
| Validate checkpoints every Nth tick (`AMANN_VALIDATE_EVERY`) | DONE | — | Built as `AMANN_FRAME_CHECK_EVERY` in build 62 |
| Recorder design: restore points, batched input log, cross-check | SUPERSEDED | TODO §2 "Recovery stream: last 8 slices per worker, replacing the recorder" | Builds 61-63 built it anyway |
| Recorder shadow mode (R1, build 61) | SUPERSEDED | TODO §2, §8 (remove the recorder) | Built, then superseded by recovery stream |
| Recorder restore point once per second, keep 5 | SUPERSEDED | TODO §2 (8 slices per worker) | Owner Q1 answer |
| Replay as per-tick inputs plus starting picture | NEEDS INFO | TODO §10 Server extras (deterministic input log, replay) | Owner answered Q2; tied to replay gate G5 |
| Losing commands after the restore point is acceptable | SUPERSEDED | TODO §2 recovery stream and inputs store | Owner Q3 answer |
| Ledger covers inventory, crystals, crystallized parts and planet items | SUPERSEDED | Work order §13 (no money in play; hot log needs a step back) | Owner Q4 answer |
| Ledger: single authority for value, fsync every transaction | NEEDS INFO | Work order §5, §13 (hot log needs a look at options) | Overlaps TODO §0 hot-log approval |
| Anti-dupe: one owner per item (in world or ledger, never both) | PLANNED | Work order §5 (pending until hot log confirms) | |
| Anti-dupe: unique key per command, retries safe | PLANNED | TODO §6 hot log (unique event id); work order §5 | |
| Anti-dupe: fencing by world-instance number | MISSING | — | Not in TODO or work order |
| Anti-dupe: reconcile on restore from ledger transfers | MISSING | — | Not in TODO or work order |
| Accepted loss: unbanked gains from last 5-10 s | NEEDS INFO | — | Owner answered Q3 only for commands |
| Crash tests for persistence redesign (each service, each step) | PLANNED | TODO §7 and §10 ("crash tests with owner") | Owner to decide where they run |
| Crash test checks: totals unchanged, no item two owners, no key twice | PLANNED | TODO §6 "Crash tests with the owner" | |
| Retry storms across a restart | MISSING | — | Not in TODO |
| Recorder far behind then conductor crash: reconcile balances | MISSING | — | Depends on reconcile rule |
| Build 60 virtual LAN and load ladder results | DONE | — | Measured by owner |
| Per-command COMPLETED updates in one transaction (build 62) | DONE | — | One disk sync per tick |
| Proposal slim: no frame and no worker inputs (build 62) | DONE | — | Proposal 55 KB, was 123 KB |
| Recovery reads `recorder.sqlite` (build 63 R3) | SUPERSEDED | TODO §2 recovery stream replaces recorder | |
| Journal leaves the normal tick; ticks with no value skip disk (R3) | DONE | TODO §4 (economy leaves conductor) | Build 63 |
| Checkpoint saved only on restore-point ticks | DONE | — | Build 63 |
| Build 62 ladder: 72 ships, median tick 61 ms, 13.33 ticks/s | DONE | — | Measured |
| Cargo prepare and delivery every tick in fight mode | PLANNED | TODO §3b (mining effects off workers) | Find which mining effects repeat each tick |
| Mining settled into the ledger once per restore point (R4) | MISSING | — | Not in TODO or work order |
| Warning when restore point too old (`AMANN_RECORDER_WARN_S`) | MISSING | — | Design 3.2; not built |
| REJECTED status for command that committed value before crash (R4) | MISSING | — | Result status wrong; value correct |
| No restore point when recorder not running: crash restarts from tick 0 | MISSING | — | Play lost; no duplication |
| Hard-coded 2 workers: ghosts, input hashes in `coordinator.js` and old step | PLANNED | TODO §2 ("Remove the exactly-2-workers restore limit") | Modular-rule item; `stepR3` uses shards |
| Build 63 owner run: median tick 12.9 ms, 13.33 ticks/s | DONE | — | Measured |
| Build 63 load ladder: 144 ships pass, 288 ships stop | DONE | — | Measured |
| Track services: service table in `sim.perf`, panel and reports | DONE | — | Build 66 (`service-beat.js`, Services table) |
| Value-tick counter and cost per value tick in `sim.perf` | MISSING | — | Proposed in builds 63 and 64; not confirmed built |
| Copy and hash pass: hash only commands and cursors, not ghost arrays | MISSING | — | Remaining cost is copying and hashing data |
| Stop repeated full frame copies (`JSON.parse(JSON.stringify)`, `structuredClone`, `fastClone`) | MISSING | — | Not in TODO or work order |
| MassDrift-style ghost exchange directly between workers | PLANNED | Work order §1 (workers swap slices) | |
| M1: conductor as clock; workers swap slices; gateway reads slices | DONE | Work order §1 | Build 64 opt-in `AMANN_TICK=clock`; default still old tick |
| M2: input stream and stateless validators | PLANNED | TODO §4 (raw-inputs stream, validators); work order §2 | Commands still go via conductor |
| M3: virtual shards and a coordinator | PLANNED | TODO §2, §3, §4 | |
| M4: recovery stream and per-worker takeover | PLANNED | TODO §2 (recovery stream), §7 | |
| M5: value services fed from workers, plus service tracking | PLANNED | TODO §6; work order §5 | Ledger vs hot log still open |
| M6: crash tests with the owner | PLANNED | TODO §7, §8 ("crash tests with owner") | |
| M7: visibility pods | PLANNED | TODO §5 ("Visibility services (M7)") | Owner: build later |
| Collision pods | SUPERSEDED | Work order §13 (collision on hold, code must support it) | Owner 2026-12-08 said no pods; later answer holds it |
| Recovery slices every tick, last 8 per worker | PLANNED | TODO §2 ("last 8 slices per worker") | Owner answer 2026-12-08 |
| When a worker dies, move only its shards | PLANNED | TODO §0 (conductor hands dead worker's shards); TODO §2 | |
| Shards as a setting | PLANNED | TODO §2 (settings for shard count and size) | |
| JetStream on for NATS | PLANNED | TODO §2 ("Turn on JetStream in NATS") | Owner answer 2026-12-08 |
| Keep the 75 ms tick | PLANNED | TODO §0 (confirm 75 ms); work order §13 | Owner answer 2026-12-08 |
| Shard count (72?) and shard size | PLANNED | Work order §13 (copy MassDrift, dozens of shards) | |
| Where inputs wait: per-shard NATS subjects (decision 4) | NEEDS INFO | — | Still open per design section 4b |
| Visibility and collision pods timing (decision 7) | PLANNED | TODO §5 Visibility; §5 collision "if the owner approves" | |
| Rule: new performance screens link up with existing ones | MISSING | — | Owner rule; not in TODO or work order |
| Build 64 clock mode: two round trips per tick (apply, calculate) | NEEDS INFO | — | Owner measured 9.3 ms vs 12.8 ms |
| Clock mode: gateway waits for economy message each tick | DONE | — | Fixed in build 65 |
| Clock mode: `gatewayMergeMs` missing from `sim.perf` | MISSING | — | Only on in-game panel |
| Clock mode tested with real NATS, separate processes | PLANNED | TODO §10 "Live NATS runs and crash tests" | Owner's test |
| Clock mode tested with real gunfire (not injected claims) | MISSING | — | In-process check injected hit claims |
| Checkpoint restore points require exactly 2 workers | PLANNED | TODO §2 (remove exactly-2-workers limit) | Pre-existing |
| Build 65 mining settles once a second (`AMANN_SETTLE=point`) | DONE | — | Default; `tick` mode kept |
| Build 65 review fix: recovery and shutdown drop the waiting tally | DONE | — | Prevents paying same ore twice |
| Crash between settlement and restore-point verify: up to 1 s mining twice | MISSING | — | Pre-existing edge; not in TODO |
| Clock mode 16-pilot step: no samples, clients got 0 frames | MISSING | — | Diagnosis pending; owner asked for console text |
| Clock mode recorded 0 cargo saves in 60 s (unexplained) | MISSING | — | Counter or no mining; not explained |
| Settlement save moved off the tick (background queue) | DONE | — | Build 66 |
| Build 66 journal as its own process (`AMANN_JOURNAL=process`) | DONE | TODO §4 (journal leaves conductor) | Inline mode kept as fallback |
| Journal process over real NATS and runtime-host spawn and health path | PLANNED | TODO §10 "Live NATS runs" | Owner's next run |
| Build 66 value queue full (600): oldest dropped and counted | MISSING | Conflicts with work order §5 (pending until confirmed) | Drops value; needs owner review |
| Build 66 economy announced at start of next tick | DONE | — | Build 66 deviation |
| `perf-overlay.test.js` re-run after Services table added | MISSING | — | Not re-run |
| Build 66 services table in `combat.html` and `perf-history.html` | DONE | — | Build 66 |
| R4 folded into M5 (ledger part becomes M5) | SUPERSEDED | TODO §6 (money services, hot log) | Owner 2026-12-08 |
| R5 crash tests with the owner | PLANNED | TODO §7 ("crash tests with owner") | |

## LATER_NOTES_2026-11-29.md

| Item | Status | Where in TODO/work order | Note |
| :--- | :--- | :--- | :--- |
| Surface command HUD (roster, energy, hold, bay, ascend, cargo) | DONE | — | In game since build 10 |
| Orbital Command overlay (Home, Hangar, Manifest, Market, Fleet) | DONE | — | In game since build 10 |
| Demo numbers differ from game (Rook 60, dropship 240, station 1000) | SUPERSEDED | — | Build 10 feeds the UIs from server snapshot |
| Surface HUD `can()` knows only rook and dropship roles | PLANNED | TODO §10 Ships and economy ("Miners and miner docks") | Miner role command needed |
| Launch and garage commands in the surface HUD | PLANNED | Work order §4 (Garage service) | |
| HUD window rule hard-coded (2400 and 1200 ticks), use `sortie.RULES` | MISSING | — | Not in TODO or work order |
| Keep `command-menu.js` snapshot binding as the data path | DONE | — | Build 10 bridge `aa-orbital-bridge.js` |
| New HUD fields need ids and a data source (gate G6) | MISSING | — | Spec gate; no TODO entry |
| Client weather interpolation between confirmed samples | DONE | — | Build 56 "Interpolate weather" option |
| Surface repair needs only matching crystals, no credits | PLANNED | TODO §10 ("surface repair from crystals") | |
| Surface recharge uses energy from dropship batteries | MISSING | — | Not in TODO or work order |
| Orbit servicing is better and credits can speed it up | SUPERSEDED | Work order §13 (no money during play) | Conflicts with owner's no-money-in-play answer |
| Orbital page: repair and recharge from Hangar | MISSING | — | Build 10 "still to connect" list |
| Orbital page: ship sale and purchase | PLANNED | TODO §10 ("Buy ships in game") | |
| Orbital page: layout editing | MISSING | — | Build 10 "still to connect" list |
| Orbital page: contracts, fleet, hiring, reputation | PLANNED | TODO §10 MMO identity | |
| Orbital page: radiation and weather values | PLANNED | Work order §11 (orbital view feed) | |
| Orbital page: ship condition | MISSING | — | Build 10 "still to connect" list |
| Lobby still uses the earlier menu shell | MISSING | — | Build 10 note |

## MINI_MMO_BASELINE_2026-11-29.md

| Item | Status | Where in TODO/work order | Note |
| :--- | :--- | :--- | :--- |
| Master build 3 pinned as workable baseline (zip and checksum) | DONE | — | Owner pinned 2026-11-29 |
| Journal hotfix: indexed lookups, not re-reading past ticks | DONE | — | Master build 3 |
| Proposal ring (`AMANN_PROPOSAL_RING=5`) | DONE | — | Master build 3 |
| Worker apply reuses previous checkpoint; native clone | DONE | — | Master build 3 |
| Server Load page shows durable stages; ops server by launcher | DONE | — | Master build 3 |
| `SET_DATA_FOLDER.bat` to keep data on SSD | DONE | — | Master build 3 |
| Windows end-to-end run with real NATS under this build | PLANNED | TODO §10 "Live NATS runs and crash tests" | |
| Extraction and sale with economy on | PLANNED | TODO §10 "Live market sale and crash-to-crystal checks" | |
| Crash and power-loss tests | PLANNED | TODO §7; §10 | |
| Long idle-in-station runs | MISSING | — | Not in TODO or work order |
| Proposal write p95 33 ms spikes (suspected WAL flush) | MISSING | — | Same as K1 in PENDING_WORK |
| Weather not started by launcher; durable mode rejects weather | PLANNED | TODO §10 Weather ("weather affects ships in durable mode") | |
| Deterministic input log, anti-cheat log designs | PLANNED | TODO §10 Server extras | |
| Station service design | PLANNED | Work order §9 / §11 (boarding and stations) | |
| Idle throttle design | MISSING | — | Not in TODO or work order |
| Replay feasibility test passed on 2-ship scripted game | DONE | — | `tools/replay-test.cjs` |

## LIVE_NATS_RUN_2026-11-29.md

| Item | Status | Where in TODO/work order | Note |
| :--- | :--- | :--- | :--- |
| Normal load run: 13.4 frames/s per pilot, 0 failed commands | DONE | — | Build 9, container |
| Flood 60 commands/s per pilot: 0 dropped, 21,483 buffered | DONE | — | Build 9 |
| Flood 250 commands/s per pilot: gateway limit drops excess at 60/s | DONE | — | Build 9 |
| Broker tests (5 of 5) pass | DONE | — | Build 9 |
| Lobby login after roster closed works live | DONE | — | Build 9 |
| Live NATS run on the owner's machine | PLANNED | TODO §10 "Live NATS runs and crash tests with the owner" | Container numbers not a certification |

## NEXT_PHASE_REVIEW_REPORT_2026-11-29.md

| Item | Status | Where in TODO/work order | Note |
| :--- | :--- | :--- | :--- |
| Replay log not built; replay gate G5 conditional | PLANNED | TODO §10 ("Deterministic input log and replay (gate G5)") | |
| Open roster: hidden costs, 128 cap, economy clone | PLANNED | TODO §10 Open roster; work order §13 | |
| Miner class role-capability table | PLANNED | TODO §10 "Miners and miner docks" | |
| Launch is economic; reuse release queue | MISSING | — | Not in TODO or work order |
| Transfer as pilot command spends economic limit | MISSING | — | Proposed state-derived effect |
| Stranded miner at ascent (rule proposed) | NEEDS INFO | — | Owner decision Q8 |
| Weather: ship multipliers only, pure-function sampling | PLANNED | TODO §10 Weather and graphics | |
| Gas vs radiation effects (radiation has no ship type) | NEEDS INFO | — | Owner decision Q6 |
| Slot reuse collides with loss receipts (slot generation id) | MISSING | — | Proposed fix R2; not in TODO |
| Garage "service owed" marker with ack | PLANNED | Work order §4 (Garage service) | |
| Missing spec sections (alternatives, risks, goals) | DONE | — | Spec revision 2 |
| Glossary, build numbers, lifecycle, MassDrift references | DONE | — | Spec revision 2 |
| Baseline mis-stated (40.6 ms vs 12.4 ticks/s) | DONE | — | Spec revision 2 labels owner-reported |
| Gates not measurable; crash matrix | DONE | — | Spec sections 9 and 10 |
| Checkpoint build and manifest invalidation; new worlds only | DONE | — | Schema change refuses old saves (build 58) |
| Bots: lobby, identity, state read path, seats | PLANNED | TODO §10 Open roster ("bots"); work order §13 | Default yes (Q5) |
| "Conductor as fast as possible" not honoured | SUPERSEDED | Work order §1, §13 (conductor does one job) | Owner rule replaces it |
| Lobby wording, "no auto replacement", dropship hold 240 | DONE | — | Spec revision 2 |
| Menu surface-state projection; `windowOpen` constants | MISSING | — | Proposed fix F11 |
| "Costs cheap" ambiguity (in-game price; number Q1) | NEEDS INFO | — | Owner number needed |
| Mid-world admission mechanism for the lobby (Q4) | PLANNED | Work order §11 (admission service) | Work order answers it; owner to confirm |
| Heading template per proposal | DROPPED | — | Reviewer contested; kept as is |
| Line numbers in spec | DROPPED | — | Declined; kept to find code |
| Re-pin baseline (Q11) | NEEDS INFO | — | Owner decision |
| Review Stage 8 not yet run | MISSING | — | Spec review incomplete |

## CLAUDE_MEMORY_NOTES_2026-12-09.md

| Item | Status | Where in TODO/work order | Note |
| :--- | :--- | :--- | :--- |
| Ask owner before runs over 5 minutes | DONE | — | Standing rule in force; not a deliverable |
| Subagent standing orders (model tier per task) | DONE | — | Standing rule in force |
| Conductor does one job; other services take the rest | PLANNED | TODO §4 (Conductor back to one job) | |
| Modular and scalable hard rule: no exactly-2 workers, no fixed core | PLANNED | TODO §2 (remove 2-worker restore limit) | |
| Remove shard 0/1 literals (`validateCheckpoints` loops over `[0,1]`) | PLANNED | TODO §2 | |
| Boarding or distant skirmishes as their own worlds | PLANNED | Work order §9, §11 (boarding service) | |
| Restore = rolling recovery window, not archive | SUPERSEDED | TODO §2 recovery stream (8 slices per worker) | Also supersedes 2026-12-07 rolling window |
| Recovery slice every tick, last 8 per worker (2026-12-08) | PLANNED | TODO §2 | |
| Recovery data does not commit per tick | DONE | — | Build 63 checkpoint only on restore points |
| Restore data may be 5-10 s old | SUPERSEDED | TODO §2 (every tick) | 2026-12-08 answer |
| Game-state log: start positions plus each validated action | PLANNED | TODO §10 Server extras (deterministic input log) | |
| Anti-cheat log batched off the tick | PLANNED | TODO §10 ("separate anti-cheat log"); work order §2 | |
| Full disk commit for value, receipts, custody and game-state log | PLANNED | TODO §0 (approve hot-log design); §6 | |
| Ledger covers inventory, crystals, crystallized parts, surface items | PLANNED | Work order §5 (cargo, money, mining services) | |
| Replay = every tick's inputs plus a starting picture | PLANNED | TODO §10 (replay gate G5) | |
| MassDrift alignment: 75 ms tick kept | PLANNED | TODO §0 (confirm 75 ms); work order §13 | |
| Never delete the owner's old database | MISSING | — | Data-safety rule; not in TODO |
| Mini MMO baseline master build 3 pinned | DONE | — | 2026-11-29 |
| Crew: walking during battle, crew count visible, crew fleet, death | PLANNED | TODO §10 Crew and interiors | |
| Crew skills from accepted commands, not timer XP | PLANNED | TODO §10; TODO §3b (`crewStep`) | Replace +16 XP per 16 ticks |
| Remove old paths (`AMANN_TICK=conductor`, recorder, 2-worker code) | PLANNED | TODO §8 | After owner sign-off |
