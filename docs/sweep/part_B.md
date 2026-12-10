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
| A1-A2 station rule for large ships: marking and operator checks | MISSING | — | Duplicate of rows above; ship builder and battle both needed |
| A4 size step change to 4x (data already exists) | MISSING | — | Same as size row above |
| A5 station bonuses carried into battle | MISSING | — | Bonuses show only in ship builder |
| B1 interior service outside the battle tick | PLANNED | Work order §4 (Interior service, own rate) | 8 walking crew costs nothing on tick |
| B2 station leases on the server, durable | PLANNED | TODO §3b; work order §4 | Lease survives restart |
| B3 battle view for crew: walk and work stations | PLANNED | TODO §10 "Walking during battle" | Done when a battery needs crew to fire |
| B4 ship death: crew die, seats return to lobby | PLANNED | TODO §10 "crew death"; work order §13 | |
| C2 separate player identity from seat and team | MISSING | — | Planned refactor; not in TODO |
| E1 crew count visibility by scanner type and range | PLANNED | TODO §10; work order §11 (sensors) | |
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
| Full recorder-free mode when recorder not running (crash restarts from tick 0) | MISSING | — | Play lost; no duplication |
