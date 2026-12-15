> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Amann Assault — engineering handoff
**December 7, 2026 | Game: Master 55 | Diagnostic tool: Monitor V3.1**

## Mission and scope
Continue from the supplied Build 55 archive, not an older GitHub checkout. Preserve gameplay, ownership and recovery semantics while making simulation bottlenecks observable and independently scalable. The owner requires modularity and scalability: placement on a core, process or machine must be configurable rather than embedded in subsystem logic. This handoff proposes changes; no game source or repository was modified in this session. Do not implement architectural changes in a single unmeasured rewrite.

## 1. Deliverables and operation
- `Amann_Game_NATS_Monitor_V3_1.zip`: standalone Windows-friendly monitor; extract separately, run `START_MONITOR.bat` (Python 3), open http://127.0.0.1:8765. Includes a reduced-field Dec 7 baseline (1,822 server samples).
- `Amann_Mini_MMO_V1_Master_55.zip`: authoritative source for this review.
- `amann-performance-2026-12-07T15-51-58-333Z.json`: original recorded performance telemetry; preserve unchanged.
- Monitor files: `index.html`, `app.js`, `style.css`, `server.py`, `trace-preload.cjs`, `ENABLE_TRACE.cmd`, `README.txt`, `baseline.json`.

### Monitor requirements and current behavior
Main view is a horizontal NATS bus/conveyor with colored listener tags, visible message tokens, routes to services, CPU utilization bars, and separate service/process and tick-stage views. Continuous replay clock supports extreme slow motion down to 0.0001×, seek, pause, resume and stepping. Clicking a token pauses and opens metadata/causal-chain inspection. Conveyor travel and spacing are visual abstractions, not measured wire transit; NATS is concurrent publish/subscribe, not a physical FIFO. A publish can fan out to multiple deliveries. Preserve this distinction in all UI modes.

Glow is a relative diagnostic cost, **not motion**. Normalize over the filtered visible set: minimum no glow, maximum brightest, equal values no relative glow; unknown dim and explicitly unavailable. Select delay, explicit wait, distinct services touched, observed cross-core hops, pending backlog, processing duration, RTT, bytes or frequency. Filter by message type, subject, listener tag, originator, destination, minimum cost, errors, backlog, measured cross-core/cross-host traffic. Retain raw record metadata, payload size, message ID, causal ID and timestamps; payload contents are not captured by default. Future additions: explicit queue age, full per-listener backlog lanes, publisher-to-listener delivery animation, separate count of unique workers vs service visits, observed scheduler migrations, causal critical-path time (not sum of overlapping spans), and precise event-by-event stepping at dense timestamps.

### Capture and compatibility
For a disposable test, close game, open CMD, `CALL "C:\path\Amann_Monitor_V3_1\ENABLE_TRACE.cmd"`, launch the normal game from the same CMD. Preload adapter targets bundled NATS JS 2.x, adds diagnostic correlation headers, captures metadata only. Default 30 seconds and max 8 MiB per process; duration can be configured up to 120 seconds. Import all trace NDJSON files from one session together with matching performance JSON. Capture begins during startup; plan test accordingly. Close CMD to clear preload environment. No automatic raw capture deletion. Read-only live broker mode uses loopback NATS HTTP monitoring port 8222 (`varz`, `connz`); never expose monitoring publicly. Broker pending bytes are connection-level, not per-listener queue age.

Dashboard dynamically discovers service names, subjects, and observed cores. Keep a versioned, backwards-compatible telemetry schema and transport-specific adapters. Changes to NATS APIs or log schemas may need adapter changes; no mandatory dashboard rewrite per game build. Add schema version, session/run ID, host/process/thread IDs, clock domain, sequence numbers, message/parent/root IDs, subject, publisher, subscriber/listener instance, tick/attempt/epoch, bytes, enqueue/dequeue/handler start/end, queue depth and oldest age, error/drop counts, and measured CPU IDs where possible. Record same-host monotonic timestamps and synchronization uncertainty for cross-host latency. Do not infer physical CPU-to-CPU bytes from messages or map PIDs to cores without scheduler evidence.

### Test status / gaps
Prior V3.1 browser checks exercised movement, slowdown, pause on selection and inspection with real aggregate baseline and synthetic traces. No live Build 55 NATS trace has been verified. Adapter can drop events under backpressure; graceful capture end reports drops, abrupt stop may lose buffered data. Actual per-listener queue depth, queue age, explicit waits and scheduler/core transitions require instrumentation. Aggregate logs cannot be converted into real packet histories. Preserve original captures and export derived results; only delete temporary raw captures after verified durable export and explicit policy, never game state, cargo, provenance, ownership or transactions.

## 2. Build 55 evidence and bottlenecks
Dec 7 recorded session, eight ships; reported medians (elapsed times, not necessarily CPU time):

| Metric | Median | p95 where available |
|---|---:|---:|
| Tick | 56.11 ms | 73.87 ms |
| Tick budget | 75 ms | — |
| Checkpoint validation | 15.48 ms | 21.57 ms |
| Worker calculate stage | 10.78 ms | 18.12 ms |
| Worker 0 step | 1.80 ms | 5.75 ms |
| Worker 1 step | 1.87 ms | 5.64 ms |
| Merge | 0.07 ms | 0.14 ms |
| Journal allocation/prepare stage | 7.04 ms | — |
| Proposal write stage | 5.78 ms | — |
| Journal outcome | 1.94 ms | — |
| Journal decision | 1.90 ms | — |
| Journal acknowledgment | 2.04 ms | — |

These are previously calculated session statistics; not a fresh run. Medians of stages cannot be added/subtracted to predict new tick latency. Allocation/prepare includes command handling, input construction and hashing; proposal write includes canonicalization and hashing, not just disk IO. Outcome and acknowledgment include additional work. Conductor median bus send/receive approx 430/502 KiB/s, RTT 1 ms; actual broker capacity and CPU utilization unknown. Proposal record ~69.8 kB per tick; at 13.33 Hz an additional equally sized publish would add ~0.93 MB/s publisher payload, before fan-out, headers and processing. Proposal size is not exact validator payload size. Benchmark rather than assume bus headroom.

### Source-confirmed implementation (Master 55 archive)
Paths below relative to `Amann_Mini_MMO_V1/`.
- `prototypes/02-combat/circular/coordinator.js:64–83`: `validateCheckpoints(p, frames)` requires two checkpoints, verifies cursor and restores a Sim per shard, checks tick/shard/roster/deployment/projectile ownership, creates snapshot and compares **eight** expected frame fields (`mining`, `deployment`, `owners`, `units`, `proj`, `projIdx`, `claims`, `head`) with canonical comparisons. Earlier discussion counted nine; the actual source has eight. Recovery calls the same validator without frames.
- `circular/checkpoint.js`: checkpoint schema v2, build and Node/V8 compatibility, hash, base64 canonical round trip, bounded synchronous gunzip (64 MiB raw max), V8 deserialize, `new Sim(...)`, assign properties, rebuild unit RNG and guns, projectile shard configuration and both spatial grids. `prototypes/02-combat/sim.js:484` creates a 1,024-slot projectile pool; restoring two checkpoints constructs 2,048 temporary projectile slots per normal tick before replacing properties. At target 13.33 Hz this is ~27,300 slots/s, not a measured CPU cost.
- `circular/runtime-host.js:77–78`: opens journal in conductor process and injects it into coordinator. `circular/journal.js:10` uses SQLite WAL and synchronous FULL. Normal tick invokes allocateAttempt, prepareTick, attachOutcome, decideTick and acknowledgeWorkers through synchronous atomic transactions; cargo delivery can add more. Coordinator also persists proposal and physics command state in separate DB. Source ordering: allocate/prepare → APPLY barrier → CALCULATE barrier → merge → full validation → canonical proposal and insert → outcome → optional cargo prepare → durable decision → delivery → worker finalize → acknowledge → command completion/ring maintenance → publish. Optional idle maintenance already exists; evaluate rather than duplicate. Current worker count and some ownership logic explicitly assume two shards. Generalization is an implementation task, not current capability.

## 3. Proposed target architecture
Separate **logic**, **placement**, **transport** and **synchronization policy**. A module is independently testable and deployable but need not own a dedicated CPU. Provide a common typed service contract and configurable adapters: in-process calls, local queue, worker thread/transferable buffers or IPC, NATS across processes/hosts, durable transport only where required. Same-core placement is valid for low demand; separate cores allow concurrency but can add scheduling and serialization cost. A synchronous function or SQLite call on the same JS event loop still blocks conductor. Same core does not mean same process or zero copies. Measure and tune physical vs logical CPU affinity; leave room for OS/broker/storage. Never require dedicated core per tiny service.

```
Combat workers [single owner per entity/shard]
    | APPLY / CALCULATE results + checkpoint refs
    v
Conductor [tick/epoch/barriers, authoritative decision orchestration]
    |--> Validator [integrity, ownership, consistency, recovery tests]
    |--> Durable persistence [journal + proposal contract, ordered writer]
    |--> Cargo/economy [idempotent prepare/commit/delivery]
    |--> Gateway [committed presentation, AOI/LOD]
    +--> Diagnostic/archival consumers [bounded, may lag]
```

Critical validation, proposal durability, commit decision and economy guarantees stay on the authoritative barrier until a tested replacement proves equivalent safety. Separate archival journal/observer may lag and replay a durable ordered stream; it is not a substitute for durable commit records. Core NATS pub/sub is not a durable log. Compare independent archival copies to detect missing/divergent records; independent deterministic replay is required to test correctness. Do not confuse receipts with replayable full commands: record authoritative input order, RNG, versions, cross-shard effects and nondeterministic inputs as needed. Current journal contains hashes/metadata, not necessarily enough alone to reconstruct all input payloads.

## 4. Implementation sequence (proposed)
### P0 — baseline and instrumentation, before changing behavior
- Reproduce Build 55 eight-ship baseline on same hardware, settings, storage, AI disabled. Compare trace OFF vs ON, and measure CPU, wall time, GC, allocation, broker counters and queue age. Capture short bounded runs (<2 min); retain summaries and raw until verified.
- Split validation timing by shard and nested operation: schema/hash, base64, gunzip, V8 deserialize, constructor, assign/restore units/RNG, ownership/grid rebuild, roster/deployment, projectile scan, snapshot generation, each of eight wire/canonical comparisons. Add count/bytes/alloc metrics. Separate exclusive CPU/wall/wait where instrumentation supports it.
- Split journal/proposal timings: allocation, command DB reads/writes, input assembly/hash, prepare transaction, canonicalization, hashing, proposal insert/commit, outcome/effects, decision, cargo, worker ack, command updates, pruning/WAL maintenance. Track fsync/storage wait where measurable; do not label entire transaction CPU time as disk wait.
- Add trace correlation and per-listener queue instrumentation; validate fan-out, retry, duplicate and dropped trace handling. Windows ETW/scheduler correlation is future work. No fake core mappings.
- Run independent loopback NATS benchmark with representative sizes/rates, subscribers, encoding and request/reply patterns. Sweep to latency/error/queue limit; report sustainable throughput and broker CPU, not a guessed capacity percent. Compare trace overhead and same-host vs remote.

### P1 — reduce redundant work without weakening checks
- Implement a restoration constructor/factory that avoids constructing unused projectile objects while preserving genuine grids, prototypes, RNG, typed arrays and all state invariants. Keep normal construction unchanged. Check codec compatibility/build hash and migration implications.
- Profile manifest generation, canonicalization, clone counts and unchanged static data; cache only immutable inputs with version/invalidation rules. Validate canonical equivalence and reject malformed data. Avoid full-state conversions where semantically equivalent; do not skip ownership/hash checks merely for speed.
- Add regression and fault-injection tests before measuring again. Keep existing checkpoint-codec, coordinator, journal and coordinator-ring tests; supplement corruption, replay and deployment/mining tests.

### P2 — modular service boundaries and placement experiments
- Extract validator interface (no transport assumption) with shard-parallel candidate implementation. Return verdict tied to exact epoch/round/tick/attempt/checkpoint hash and frame digest; reject stale/duplicate mismatches, timeout safely. Compare in-process, same-core independent execution, separate-core worker threads, NATS/direct worker publishing; avoid duplicating full payload through conductor. If transferring buffers, prevent mutation/ownership confusion and preserve bytes for persistence.
- Extract persistence interface with single ordered writer and explicit durable acknowledgments. Consider combining transaction stages only if crash/recovery semantics remain identical or formally redefined and verified. Keep proposal durable before COMMIT, worker finalize and economic idempotency. Avoid unsafe async journal or SQLite synchronous downgrade. Compare existing idle maintenance and bounded ring policies. Never remove last recoverable proposal.
- Separate optional archival logging and shadow validation from the critical path. Shadow validation must be clearly distinct from authoritative checks. For asynchronous validation, define which events can be provisional, how failures quarantine/rollback, and when clients/economy may observe committed outcomes. Do not deploy speculative authority without owner approval and tests.

### P3 — scale battle sharding and locality after P0–P2
- Replace hardcoded two-shard assumptions with versioned shard assignments and single-writer ownership; preserve deterministic APPLY/CALCULATE barriers. Evaluate virtual shards and placement independent of logical ownership. Pin worker threads/processes only after measuring locality and OS scheduling; one core is not necessarily exclusive.
- Proposed adaptive interaction sharding: group nearby opposing frontline ships into left/center/right battle regions and rear capital ships by interaction cost, not just fleet membership. Weighted interactions include weapon/sensor reach, collision, targeting, formation and actual CPU load. Share exact information for consequential cross-shard interactions; use lower-frequency/coarser remote ghosts only where gameplay correctness permits. Long-range capital weapons still require authoritative target/impact handling. Use hysteresis and migration budgets, prewarm ghosts, transfer at tick boundary with epoch/generation fencing, no double owners, preserve projectiles/RNG/commands. Do not assume MassDrift's client fan-out compression proves inter-worker LOD. Keep network snapshot optimization separate from this baseline and benchmark independently.
- Test 8 ships first, then controlled 32/128/512/1,000+ workloads as feasible, with representative clustered battles and dispersed fleets. Report p50/p95/p99/max tick, budget misses, throughput, CPU distribution, allocations/GC, bus load, queue age, migration cost and recovery correctness. No invented performance gains.

## 5. Acceptance gates and handoff instructions
1. Preserve Master 55 archive and original recording; create a new branch/build only after owner authorizes code changes. GitHub review was read-only.
2. Run and verify actual V3.1 trace on a disposable game session; capture trace-off baseline first. Monitor must distinguish actual packet records from aggregate windows. Add packet stepping, exact send/receive event markers, queues, measured core placement and per-hop causality without fabricating data. UI glow is cost-based, not traffic-only.
3. Instrument P0 in a separate build with a CHANGELOG and DECISIONS entry. Share measured nested timing report before extracting services. Keep comparable captures and report all changed settings.
4. Test identical simulation state, checkpoint restore, replay, ownership, worker failure/restart, duplicate/reordered messages, corrupt data, crash at each journal transition, cargo/economy no double delivery, and recovery fencing. Fail closed on critical errors. Verify no persistent game data deletion. Target p95 below 75 ms and fewer missed ticks without correctness regressions; do not claim improvement before test.
5. Execute P1/P2 as independently reversible changes. Compare local and distributed modes, measure NATS overhead and tail latency. Update handoff and telemetry adapters as schemas evolve. P3 is a later proposal, not authorization to rewrite gameplay or introduce adaptive ownership now.

**Immediate next action:** hand this document and the two archives to the implementing developer/agent. Ask for P0 instrumentation plus a small trace run and nested timing report, not a speculative wholesale redesign.
