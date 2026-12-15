> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Performance telemetry and weather cache — 2026-11-22

## Rationale
The user-recorded wide-zoom slowdown correlates with large GPU-weather CPU sampling time. GPU weather previously called `sampleLocal()` on camera movement, often recomputing hundreds of grid points per frame. This is a first targeted optimization, not a verified performance result.

## Code changes
- `prototypes/shared/wx/gpu.js`: sample the gas field into a world-coordinate texture padded by 30%; map the visible camera over that cached texture in the fragment shader; refresh at most about 5 times/s unless the camera moves beyond the cache. Use coarser sampling when zoomed out. Record resample/cache metrics.
- `prototypes/02-combat/system-metrics.js`: read host logical-core CPU percentages and role-specific Node process CPU and RSS at one-second intervals; publish on namespaced NATS subjects.
- `gateway.js`, `sim-worker.js`, `weather-service.js`: publish process samples.
- `server.js`: attach recent process/core metrics to `/perf-events` in distributed mode.
- `perf-history.html`: show and export historical core/process CPU usage alongside existing FPS and frame times.

## Limitations and tradeoffs
- The weather visual is refreshed roughly every 200 ms while cached, but authoritative weather and gameplay are unchanged. Sudden zoom/pan can force a resample.
- CPU process load is measured as percent of one logical core; multi-threaded processes can exceed 100%.
- Host logical cores measure the NATS host machine, not other players' computers.
- Browser GPU utilization is not available to the page through standard web APIs; native NATS process CPU isn't measured.
- No benchmark improvement is claimed until user A/B testing.
