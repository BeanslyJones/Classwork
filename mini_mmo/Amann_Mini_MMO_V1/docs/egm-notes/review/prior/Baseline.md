> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Amann Assault combat performance baseline

**Decision on November 25, 2026.** The archived Windows telemetry establishes comparison points for rendering and the broker/worker experiments. The four-player, four-fleet combat acceptance run is open. No new owner-hardware measurement or command-to-visible-state trace was produced in this review.

## What the historical experiments measured

| November 23 workload | Measurements in milliseconds | Boundary |
|---|---|---|
| 1,000 simulated ships in isolated arenas, 180 ticks per case, 10 warm-up | One worker median/p95 wall 21.695/38.214, two workers 15.706/30.501. Median speedup 1.381×. Worker-step p95 36.015 and 25.948. | NATS round-trip to ACK. Two independent 500-ship arenas omit cross-worker interactions and player input. Source `amann-shard-bench-1795398913419.json`. |
| 1,000 simulated ships on one shared field, 500 per worker, 180 ticks per capture | Run A median/p95/max 40.386/54.173/71.655. Run B 42.204/60.092/86.260. Each reported 4,744 cross-owner claims, unique ownership, zero duplicates and zero worker faults, and a defender energy change from 110 to 103.5. | Historical conductor with a seeded hit probe. The receipt explicitly excludes playable gateway routing. Sources `amann-live-shards-1795399848317.json` and `amann-live-shards-1795399871974.json`. |
| Historical architecture microbenchmark, 100 units and 20 crystals, seed 9001, Linux Xeon, Node 22.23.5 | 500 warm-up plus 10,000 ticks. Gating on/off p99 1.304/2.084. | CPU simulation only. Source `prototypes/03-architecture/BASELINE.md` from earlier GitHub main. |

### Two-phase ladder

Each row covers 110 measured ticks from a 120-tick two-worker, 1,000-ship run. The final column measures achieved cadence. The reported wall times measure the APPLY/CALCULATE work. Every stage recorded 1,677 cross-damage claims, one successful defender probe, unique ownership, zero duplicates and zero worker faults. Source `amann-massdrift-ladder-1795400499504.json` and its stage reports.

| Target ms | Median wall ms | p95 wall ms | Max wall ms | Over budget / 110 | Achieved Hz |
|---:|---:|---:|---:|---:|---:|
| 400 | 37.731 | 52.435 | 70.167 | 0 | 2.47 |
| 300 | 38.541 | 49.944 | 66.253 | 0 | 3.22 |
| 200 | 38.092 | 56.176 | 64.936 | 0 | 4.93 |
| 150 | 38.298 | 52.348 | 64.179 | 0 | 6.45 |
| 100 | 39.026 | 60.099 | 165.809 | 3 | 9.17 |
| 75 | 39.729 | 59.913 | 130.366 | 3 | 12.80 |
| 50 | 38.852 | 52.713 | 68.797 | 14 | 16.54 |

At 75 ms, median APPLY and CALCULATE barriers took 12.640 and 26.731 ms respectively. The receipt's p95 pass coexists with 3/110 missed deadlines. A 75 ms tick is a provisional whole-tick budget. A 1,000-ship fixture measures a different workload from 8,000 connected players.

## Browser and worker telemetry

Each row identifies a Windows browser export named `amann-performance-2026-11-23T<timestamp>Z.json`. Client rows below the all-sample count are filtered to stress mode, exactly 1,000 configured ships, GPU-instanced ships and GPU weather. Statistics are nearest-rank percentiles across client samples. The alive count, viewport, camera, build and settings can vary within this filter. The rightmost column counts server samples carrying `shards: 2`. Browser and server clocks differ.

| Timestamp | All client/server samples | Matching client samples | Median FPS | p95 JS render ms | Two-shard server samples |
|---|---:|---:|---:|---:|---:|
| 01-31-31-016 | 228/342 | 135 | 44 | 97.88 | 0 |
| 01-44-54-256 | 220/399 | 63 | 49.9 | 59.44 | 0 |
| 06-02-49-492 | 120/590 | 1 | 0 | 6.93 | 296 |
| 06-24-48-945 | 357/625 | 1 | 59.9 | 4.76 | 625 |
| 14-12-26-400 | 249/599 | 125 | 59.9 | 17.03 | 599 |
| 14-41-18-981 | 689/1090 | 56 | 57.9 | 6.82 | 1090 |
| 15-17-00-841 | 367/395 | 171 | 59.9 | 62.05 | 395 |
| 15-41-05-110 | 258/326 | 156 | 59.9 | 2.55 | 326 |

8 complete browser histories were parsed. The two one-sample rows have no tail-distribution significance. A zero FPS is retained as recorded. Archived telemetry is observational, with no controlled before/after comparison.

In the 15:41 export, the last server sample reported one screen, two NATS shards, AI enabled and 130 alive of 1,000; the latest worker steps were 2.88 and 3.88 ms. The last client sample reported eight ship draws, one projectile draw, frame p95 16.8 ms, world renderer OFF and no world GPU time. Fleet-frame median FPS and the GPU-only toggle alone cannot certify that every world layer used the GPU. No receipt ties four distinct pilots to four fleets or correlates a pilot command to an authoritative tick and visible frame.

The 75 ms stage raw samples, after the first ten ticks, yield whole-work p99 **93.612 ms**, APPLY p99 52.692 ms, CALCULATE p99 53.869 ms and per-worker compute p99 30.083/32.976 ms. Stage percentiles need not occur on the same tick. The whole-work p99 exceeds 75 ms.

Environment check on November 25: Node v22.14.0 loaded native SQLite. The readable launcher/manifest files alone omit the R15 runner and game source tree required to execute the original; the earlier GitHub benchmark is a separate revision.

## Reproduction on the Windows game host

1. Extract original R15 into a new directory, record archive and source SHA-256, launcher, lockfile, Node/browser versions, CPU cores, physical GPU/driver, power mode, display refresh, resolution, DPR, and loopback/LAN topology. Use the same host, build, map/seed, team composition, graphics settings and camera path for both sides of each comparison. Keep previous databases and saves intact. Use a disposable fixture for persistence.
2. From the full `Classwork` source root, confirm Node 22.13+ and `node:sqlite`, then install locked dependencies with `npm ci`. Run `npm run test:all:r15` and retain stdout and exit status. The wrapper uses two seats for a spectator regression fixture. Set the **play session** to admit four distinct authenticated pilots. Record actual clients and ownership after join.
3. Start only an isolated NATS broker listening on loopback 4222 before the two-worker launcher. Do not combine the standalone server or single simulation worker with the two-worker conductor on the same subjects. `start-two-workers-experimental.bat` uses `BUS=nats://localhost:4222`, `NATS_PREFIX=amann.assault` and defaults `PLAY_TICK_MS=75`; it launches conductor/workers, gateway and weather. Open the live combat game on 8080. The R15 integrated sortie on 8094 exercises the map drop, persistence and settlement independently. Record the URL, worker PIDs and epochs actually observed. The standard preview does not establish shared combat.
4. Establish one-worker and two-worker control runs with the same supported workload. Start with `benchmark-shards.bat`, `test-live-shards.bat`, and `test-massdrift-ladder.bat` separately in an isolated namespace or while the playable stack is stopped. Follow with the playable two-worker run. Record where the comparison changes topology or game behavior. Use actual joins, drafts and command routing for the four-fleet play gate. Assign two fleets per worker, record authoritative unit IDs and distinct pilot identities, and force opposing fleets into cross-worker range. Log whether each client is human-operated or scripted.
5. In the live scenario, hold both quiet and dense combat windows, then cross a worker boundary, fire across it, change zoom and weather visibility and reconnect one pilot. For rendering comparisons hold ship count, locally visible units, DPR, camera and load constant. Capture per-client graphics diagnostics and frame timings with Chrome/Edge hardware acceleration and a visible foreground viewport. Record the WebGL renderer, WebGL2 context, ships/projectiles/weather backend, draw calls, instance counts, frame-time p50/p95/p99, FPS p5/median, context loss, fallback and dropped frames. Reject software-renderer runs for the hardware GPU gate. GPU timer queries, where supported, should discard disjoint samples. JS draw time alone excludes compositor and GPU waits.
6. Give every input a sequence ID and include the accepted ID, authoritative tick, worker/epoch and resulting state in diagnostics. Timestamp client input, gateway receipt, owner apply, published snapshot, client receipt and first visible matching frame. Compute end-to-end on the same client monotonic clock. Report intermediate one-way latencies only when clocks are synchronized with recorded uncertainty. For both workers report tick wall p50/p95/p99/max, APPLY/CALCULATE, CPU, queue depth, missed deadlines, stale or duplicate messages, bytes per snapshot, bytes/s per screen, gateway/broker RTT, ownership count and denied writes. Report missing samples and per-client tails separately.
7. Proposed measurement window for comparability: one minute warm-up, five minutes sampled per scene, three repetitions, identical seeds/order per A/B pair. Archive raw time series and test output under an immutable run ID with UTC start/end, scenario, revisions, launch configuration and graphics settings. Compute nearest-rank percentiles on the declared measurement window. Retain full-run spikes alongside warm-window results.

### Acceptance and remaining decisions

A qualifying result needs four independently controlled fleets participating simultaneously in the same battle, two distinct authoritative workers, correct owner-only commands and a reproducible cross-worker hit exactly once. Require zero ownership violations, double applications, unexplained lost accepted commands and unexpected GPU fallback. Show state continuity on reconnect. Publish input-to-state and input-to-visible distributions alongside FPS and worker timing. Mark a row unmeasured whenever instrumentation cannot establish it.

For a 75 ms target, compare p99 whole-tick to 75 ms and publish the actual deadline-miss count, duration and achieved cadence. For a 60 Hz display the nominal frame budget is 16.67 ms. Agree acceptable latency tails, frame loss and regression tolerances with the owner before treating these as release thresholds. The historical architecture gate separately requires p99 under 16.67 ms at 100 units and max under 33.33 ms. Passing a functional regression suite or synthetic load gate leaves the human and physical GPU gates open.

Primary launcher and scope references: `Classwork/package.json`, `RUN_R15_TESTS.bat`, `start-two-workers-experimental.bat`, `benchmark-shards.bat`, `test-live-shards.bat`, `test-massdrift-ladder.bat`, `R15_README_FIRST.md`, and `Amann_Assault_8000_Player_Fast_Tick_AoE_Deviation_Addendum_2026-11-23.md`.

