> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

## 2026-11-23 — Shader polish / immersed gas (experimental)

- Added `projectile-gpu.js`: one-instanced-draw WebGL2 tracers, missiles, torpedoes, muzzle flashes and impact shock rings. Canvas fallback retained; physics and damage unchanged.
- Added vertex-alpha exhaust glow to existing LEGO-style ship modules (same instanced ship draw calls).
- Added a half-resolution translucent gas foreground ABOVE ships, with colored zone blending and crisp border seams. Reuses the weather GPU background's cached sampled field, so no additional local gas sampling on overlay draw.
- Gas visibility defaults ON in normal gameplay when WebGL2 works; added graphics toggles/strength control and `J`/`K` shortcuts.
- Improved settings discoverability and GPU FX performance telemetry; served new JS route through existing gateway.
- Kept NATS two-worker conductor, default AI OFF and alternate single-worker start scripts unchanged.
- New `npm run test:visual` API smoke test; no GPU benchmark or live NATS perf test claimed. Full notes: `docs/GRAPHICS_PASS_GAS_AND_GPU_FX.md`.

# Amann Assault — Change Log

## 2026-11-22 — Shared NATS hosting and latency experiment

### Changed
- `prototypes/shared/bus-nats.js`: adds `NATS_PREFIX`, defaulting to `amann.assault`, to all game publications, subscriptions, and requests. The callback still receives the original unqualified subject, so existing game handlers (e.g. `cmd.*`, `state.player.*`, weather) work unchanged. An explicit `NATS_PREFIX=` disables qualification for legacy deployments. NATS reply inboxes are not prefixed. Prefix is validated against subject-token characters.
- `prototypes/02-combat/server.js`: bounds configurable `SNAP_HZ` to 10–60, reports NATS namespace and startup cadence. The core deterministic simulation remains at 30 Hz.
- `prototypes/02-combat/weather-service.js`: prints its namespace for troubleshooting.
- `start-nats.bat`: uses shared broker at localhost:4222; both processes use the `amann.assault` namespace; game launches with `SNAP_HZ=60` for an optional delivery-frequency experiment; avoids starting another broker if one already runs.
- `docs/NATS_INTEGRATION.md`: instructions, constraints and verification plan.

### Rationale
Sharing a broker does **not** imply sharing subjects or state with MassDrift. Subject isolation prevents cross-game collisions. Raising gateway cadence from 30 to 60 Hz cuts the worst-case snapshot-loop wait from 33.3 ms to 16.7 ms, but does **not** halve full input-to-action latency, change simulation timing, or guarantee increased FPS. Measure load and bandwidth before making 60 Hz the default in production.

### Validation status
- Syntax checks required; live connection to user's NATS broker and cross-device benchmarks are not available in this environment.
- The project handoff requested no sims/screenshots without explicit permission, so no combat or load simulations are included in this change.

### Not changed
- Ship mechanics, deterministic two-phase tick, weather mathematics, damage, projectiles, browser protocol, persistent-world design.
- No actual MassDrift server credentials or deployment files were supplied, only an architectural reference, so no edits to that server were made.

## 2026-11-22 — GPU weather shader experiment (requested)

### Changed
- `prototypes/shared/wx/gpu.js` (new): optional WebGL2 compositor. Samples four existing local-gas weights on a sparse screen-aligned grid (14 CSS-pixel spacing), uploads RGBA weights, and uses one full-screen triangle/fragment shader to select non-mixing gas colors and seams. It reuses the game's deterministic weather client; it does not simulate weather or affect gameplay.
- `prototypes/02-combat/combat.html`: adds a non-interactive WebGL layer behind the existing 2D game canvas; uses a transparent Canvas2D foreground when GPU weather is active; falls back automatically to the original CPU weather renderer if WebGL2 is unavailable; `V` compares CPU and GPU weather modes; performance text reports which compositor is active.
- `prototypes/02-combat/server.js`: serves the new GPU renderer module.

### Why this design
- Avoid rewriting existing game sprites/controls or introducing per-particle transparent layer overdraw.
- Reuse authoritative gas samples and existing keyframes; restrict the GPU to cosmetic shading, making browser incompatibility non-fatal and preserving deterministic simulation.
- A full-screen fragment shader still pays for visible pixels; the saving targeted is moving dense CPU weather colorization to sparse sampling plus lightweight GPU fill. This is an experiment, not a proven performance improvement on every device.
- Crystal-hull material shaders, WebGL ship instancing and permanent harvestable wreck records are **not implemented** in this change.

### Verification
- `node --check` on the new renderer and changed server: passed.
- Actual Android/tablet GPU output, shader compatibility and frame-rate comparisons: **not tested**. Per the project's owner convention, simulations/screenshots were not run.
- Verify on an actual browser using `Z` to show weather, `V` to compare renderers, and `G` for performance readout. If appearance is incorrect, press `V` to use the original CPU path.

## 2026-11-22 — GPU weather visibility hotfix
- `prototypes/shared/wx/gpu.js`: Corrected full-screen triangle UV from `p` (0–2) to `p * 0.5` (0–1). Reason: texture reads outside normalized UV range were clamped, yielding nearly constant gas coloration and defeating the GPU/CPU comparison. No change to simulation or NATS.
- `prototypes/02-combat/combat.html`: Performance overlay now shows `weather OFF`, and indicates when WebGL2 is unavailable, instead of hiding the weather mode when disabled. Reason: make Z/V behavior diagnosable.
- Validation: `node --check` on gpu.js; HTML inline JS parsed via Node where possible. Actual GPU behavior must still be tested on the user's machine.

## 2026-11-22 — Weather NATS readiness repair

### Reported symptom
- Both weather render modes show only a faint/static tint; live performance overlay shows weather keyframes 0 / log 0.

### Changes
- `prototypes/02-combat/server.js`: Weather service announces `wx.hello` every 500 ms until it receives a reset. Prevents losing the one-time startup handshake due to NATS subscriber timing. Duplicate reset requests with the same seed/configuration are ignored so retries do not repeatedly restart weather. Publishes `wx.stats` even while idle. Performance overlay now reports service active/waiting, sim ready/waiting, and number of keyframes received by the simulation.
- `prototypes/shared/bus-nats.js`: Publish replies to absolute NATS `_INBOX.*` subjects without applying `NATS_PREFIX`. Previously this adapter incorrectly qualified reply addresses, so missing-keyframe requests could time out.
- `prototypes/02-combat/combat.html`: Show additional weather service readiness information in the performance overlay.

### Reasoning
Both CPU and GPU render paths depend on authoritative weather keyframes. If `wxKf=0` and `wxLog=0`, first debug weather generation and NATS delivery, not shader transparency. Core NATS is at-most-once: a one-shot startup message may be lost to a service that subscribes later. Idempotent retries avoid state thrashing. Keyframe recovery requires correct request/reply inbox handling.

### Validation
Node syntax checks for modified `.js` files passed. No live NATS / browser verification performed on user's machine. Existing gameplay remains otherwise unchanged.

## 2026-11-22 — Live NATS multi-process deployment (user requested NATS now)
- `prototypes/02-combat/server.js`: export `startGateway` and `startSimService` separately. Add `sim.settings.get` discovery/republication for late gateway joins. Clear the discovery timer on HTTP server close. **Reason:** allow separate processes without duplicating the authoritative Sim and handle Core NATS non-durable startup messages.
- `prototypes/02-combat/gateway.js` (new): HTTP/SSE gateway-only process, connects to shared NATS, no `Sim` instance. **Reason:** isolate fan-out/compression from battle tick CPU.
- `prototypes/02-combat/sim-worker.js` (new): standalone authoritative combat worker, 30 Hz deterministic battle, publishes snapshots/commands on NATS. **Reason:** retain current gameplay while moving simulation to its own CPU core.
- `package.json`: `npm run gateway` and `npm run sim-worker`. **Reason:** repeatable launch commands.
- `start-distributed.bat` (new): launches gateway, sim, weather against an already-running shared broker. **Reason:** user's existing NATS binary is in a different folder and should not be managed by game launcher.
- `docs/DISTRIBUTED_NATS.md`: deployment steps, limitations, future two-simulation-worker path, and test results.
- **Explicit scope:** no production multi-shard ship ownership yet. Experimental two-worker conductor in `10-sharding` is still separate. No changes to missiles or weather rendering in this patch.
- **Checks:** JS syntax checks succeeded. Existing test suite reports one torpedo bomber timing failure and three seat/spectator failures, unresolved. Live NATS cross-process verification pending user deployment.

## 2026-11-22 — Historical performance monitor
- Added standalone `/perf-history.html` monitoring page to the existing gateway static routes.
- Added opt-in browser client sampling over same-origin BroadcastChannel; no changes to authoritative game simulation.
- Added 2-minute scrolling plots, event markers, up to 30 minutes of session samples, and downloadable JSON/CSV.
- Reason: zoom-out FPS reported around 20 with gas and 30s without gas; need synchronized server and browser histories to isolate render-versus-simulation bottlenecks.
- Limits: no hardware GPU timing; browser tab throttling and origin requirements; not measured on target laptop. See `docs/PERFORMANCE_HISTORY.md`.

## 2026-11-22 — Modular, GPU-instanced ship renderer (experimental)
- `prototypes/02-combat/ship-gpu.js` (new): WebGL2 ship renderer. Reuses primitive polygon components (central hull, wing plates, cockpit, engine outlets and weapon hardpoints) to assemble each class mesh once, then draws every ship of the same class with `drawArraysInstanced`. Same mesh accepts team tint and crystal transition. No bitmap assets.
- `prototypes/02-combat/combat.html`: extra transparent, noninteractive GPU overlay; `B` toggles original Canvas ships vs WebGL2; original ship rendering remains the fallback if WebGL2 unavailable, in bubble camera mode, or in Fleet Battle (fleet paint patterns remain Canvas only). Performance readout includes renderer/matching instanced draw-call count. CPU draws of rings, selected indicators, weak spots, turrets, missiles and other effects intentionally remain for incremental comparison.
- `prototypes/02-combat/server.js`: serves the extra script through the existing gateway, including distributed gateway. NATS and authoritative game simulation unchanged.
- `prototypes/02-combat/perf-history.html`: records ship renderer changes and exports renderer mode + GPU instanced draw-call counts.
- **Why:** wide-zoom stress test reported ~20 FPS with weather and ~30+ without; test moving ship hull rendering off Canvas first with a reversible A/B switch. The new silhouettes are cosmetic, not yet mechanically modular upgrades or destructible components.
- **Limits:** CPU still renders a per-ship energy ring and many HUD overlays, so 2D work remains; additional WebGL compositing may cost performance on certain GPUs. These are *measurements to make*, not assumed speedups. Browser GPU and Android device testing pending.

## 2026-11-22 — Experimental NATS combat sharding benchmark
- Added `shard-bench-worker.js` with authoritative isolated full `Sim` instance per process; no AI human decision side, while movement/gunnery/collision remain active.
- Added `shard-bench.js` conductor spawning and synchronizing 1 and then 2 NATS workers; records aggregate ship count, per-worker think/step time, coordination roundtrip, p95, peak and fault reports. Generates JSON report for sharing.
- Added `benchmark-shards.bat` and `npm run benchmark-shards`; kept live services and modular WebGL ships unchanged.
- Recorded isolation and correctness limitations in `docs/SHARDING_EXPERIMENT.md`. Decision: do not enable live shards until cross-shard damage, snapshots, migration, and deterministic tests exist.

## 2026-11-23 — Two-worker telemetry overlay hotfix (rollback variant)
- Guard missing `sim.perf` fields in combat overlay and distinguish single-worker from sharded telemetry.
- Add regression test for stress-mode telemetry missing zone data.
- Preserve all server behavior and the independent rollback baseline.

## 2026-11-23 — Geographic weather preview

The playable two-worker conductor can use optional planetary, regional and local
weather processes. Ship owners subscribe by tile, apply weather from their
caches and fall back to the compatibility sampler when available. Regional
disturbances survive tile retirement and service restarts in the same battle.
See [Geographic weather](GEOGRAPHIC_WEATHER.md) for startup, diagnostics and checks.

## 2026-11-23 — Geographic weather preview revision 2

Added load-aware geographic assignment, stricter snapshot recovery and
playerless coarse weather. The optional live Fleet Lab uses the owning ship
worker for scans, cutter progress and cargo. Added independent network display
controls and a benchmark for zero, one and two local weather workers.
