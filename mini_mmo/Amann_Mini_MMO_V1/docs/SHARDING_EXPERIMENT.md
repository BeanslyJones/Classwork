> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Amann Assault: NATS worker sharding experiment (2026-11-22)

## Purpose
Test whether two physical Node.js combat processes doing half the ship workload each reduce simulation completion time on the user's eight-logical-core Windows machine. Do not change the working MMO or claim full combat sharding until correctness tests pass.

## Run
1. Start standalone `nats-server.exe` first; leave it running.
2. Install npm dependencies in this *new* Classwork folder: `npm install`.
3. Run `benchmark-shards.bat` (or `npm run benchmark-shards`). You can leave the actual game server stopped for a clean benchmark.
4. Upload the JSON created in `Classwork/bench-reports/`.

Optional: `set BENCH_SHIPS=1000`, `set BENCH_TICKS=180` in Command Prompt, or `$env:BENCH_TICKS=180` in PowerShell. Both variants use the same aggregate ship count. Benchmark workers attach to the existing NATS server using a unique isolated `shardbench.<run>` subject. They never publish or subscribe to gameplay messages.

## Actual topology
A coordinator on the calling process starts 1 shard worker (1000 ships), then 2 shard workers (500 each), using actual NATS messages for one tick request per worker and one ACK per tick. The coordinator waits for **all** workers to finish, measures elapsed wall time including NATS roundtrip, and records phase timings. First ten ticks excluded from reported steady-state percentiles. Each worker owns a **separate complete isolated battle arena**. Both teams marked human to suppress AI action selection, but tactical thinking, automatic gunnery, missiles, and projectile collisions continue.

## Critical limitations
This is NOT yet a correct authoritative multi-shard multiplayer simulation. An enemy in worker A cannot be shot by a weapon owned in worker B, because ghosts/read-only peer snapshots, border combat arbitration, deterministic cross-shard impacts, projectile transfers, player input routing, and merged spectator snapshots are not built. The one-worker and two-worker combat scenarios are not combat-equivalent because the two arenas are independent. Use this as an *initial system scaling measurement*, not evidence of multiplayer correctness or a reliable final prediction of throughput. Browser FPS, weather, gateway costs, and render path are not part of this measurement. This test runs ticks as quickly as acknowledgments permit, not on a real-time 30 Hz clock.

## Engineering decision
Keep the existing `start-distributed.bat`, sim worker, gateway, weather worker, and game unchanged. Shipping broken cross-shard hits or duplicating every combat state in separate workers would be a regression. Next milestone: shard ownership plus read-only global frames, cross-worker hit claims/damage arbitration, synchronization and no-duplicate-events tests, then optional live `SHARDS=2` mode after deterministic parity and latency verification.

## Interpretation
Under ~1x speedup suggests overhead/partition imbalance/CPU scheduling dominates; >1x merits true sharding implementation, but not proof of correctness. Because the single-shard battle is denser than each two-shard battle, reductions can also reflect nonlinear encounter density, not pure parallel speedup. Inspect `medianWorkerThinkMs`, `medianWallMs`, `p95WallMs`, and `faults` together. Network roundtrip and initialization are measured separately from step calculations. Additional monitoring should eventually include full-shard views and cross-worker combat envelopes.
