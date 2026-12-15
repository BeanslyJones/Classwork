> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Amann Assault — game AI toggle + experimental second simulation worker

## Launch choices (Windows)
- **Regular game (one worker):** run `start-distributed.bat` (NATS already running). AI defaults to OFF and can be switched via the **Simulation → Ship AI enabled** checkbox in the game's gear panel. The toggle changes the server Sim, not just appearance, and propagates to connected screens. Local browser play uses the same toggle; restarting preserves its value within the page. No AI mode leaves player-issued commands, momentum/steering physics, projectiles, weapons fired by explicit player actions, damage and hazards operational; automated steering decisions, auto-gunnery and auto missile firing are disabled.
- **Experimental same-world game (two workers):** **close ALL old Amann server windows, but keep NATS running**; then run `start-two-workers-experimental.bat`. It starts one conductor (which spawns two separate Node.js simulation workers), HTTP gateway and weather worker. The conductor runs APPLY previous cross-shard damage + tick-collected commands, waits for two ACKs, sends CALCULATE, merges owned ships + projectile snapshots, and forwards a single `state.full` stream to the playable browser at `http://localhost:8080`. AI defaults to OFF; the in-game toggle is sent to both workers.

## Correctness & architectural restrictions
This is an EXPERIMENTAL in-game dual-shard path, not a production replacement or MassDrift parity:
- 75 ms conductor cadence by default (13.3 Hz) with 30 Hz simulation `dt`, i.e. **simulated time advances slower than real time at speed 1**. Use `PLAY_TICK_MS` for further experiments; do not claim 30 Hz smoothness.
- Full JSON ghost copies are exchanged each tick; not optimized selective binary deltas. No JetStream durable recovery, failover, virtual shard migration or deterministic parity guarantee.
- Commands are batched by conductor into the following APPLY phase and routed by ship ID when available. Multi-seat/ownership sync is experimental. No full command ownership/authentication or complete Fleet Battle support.
- Player-driven projectile effects and next-tick cross-worker damage claims are routed; full missile migration and all cross-shard edge cases are **not complete**. Other mode-specific shared side effects/economy/hazards may diverge across workers. Do not deploy to public servers.
- The experimental conductor does not yet implement production weather clock/reset integration (background weather service may remain waiting or not reflect the battle), interest filtering, delta snapshots, efficient snapshot serialization or complete performance metrics.
- Do **not** run regular `start-distributed.bat` and experimental launch simultaneously: they publish overlapping `state.full` and `sim.settings` messages. Only one gateway can bind port 8080.

## Automated checks run in build environment
- `node play-shard-smoke.js` — 15 offline sharded ticks, unique ownership, combined state arrays, command enqueue, AI toggle.
- `node no-autonomy-smoke.js` — 15 shared-world ticks and one cross-worker projectile-damage probe.
- `node --check` on modified service scripts.
- Existing `node server.test.js` has three seat/spectator assertions failing in the supplied baseline configuration (`MAX_SEATS` defaults to 8; tests expect third player spectating). These have not been fixed and are not claimed green.

The NATS end-to-end game requires a broker and needs runtime testing on Windows. The offline smoke tests do not establish full gameplay correctness.


## Two-worker performance monitor repair
- Worker responses carry per-step computation and THINK measurements.
- Conductor emits `sim.perf` with per-worker step averages, tick budget, AI status, and tick count.
- `perf.html` displays the NATS stream status and W0/W1 timing. `perf-history.html` labels two-worker mode.
- The legacy CPU-component chart is **not** a trustworthy per-worker CPU breakdown in two-worker mode. It remains for single-worker comparisons.
- Endpoints: `http://localhost:8080/perf.html`, `/perf-history.html`, `/perf-events`.
- If the SSE stream is connected but there is no tick telemetry, check the conductor window and verify no other gateway is using port 8080.
