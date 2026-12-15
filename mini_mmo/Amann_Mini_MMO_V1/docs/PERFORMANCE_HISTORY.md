> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Performance history diagnostic (2026-11-22)

## Purpose
At 1,000 ships, the owner reported ~20 FPS at wide zoom with weather versus FPS in the 30s with weather disabled. The prior server-only `/perf.html` could not preserve browser FPS samples or export them.

## Changes
- New `/perf-history.html` served as a static page by the existing gateway (same route in monolithic or distributed mode).
- Client `combat.html` emits one diagnostic sample approximately every 500 ms over `BroadcastChannel('amann-perf-history-v1')`: FPS, JS rendering time, weather-renderer reported time, weather on/off, GPU/CPU selection, zoom, camera scale, counts, and network mode. This has **no NATS messages** and **no game-logic changes**.
- Dashboard subscribes to existing `/perf-events` SSE (no seat) for server tick durations, counts, network rates, and counters. Stores 30 minutes max of samples from each source in page memory.
- Export JSON (preferred for analysis) and CSV; annotations for weather, rendering changes, camera-scale jumps, and user notes. No telemetry uploaded automatically.

## Important qualifications
- Keep game and dashboard open on exactly the same origin and browser profile. `BroadcastChannel` does not communicate across different IP/hostnames or profiles.
- A background game tab may be throttled by the browser. Best to put the game in the foreground and dashboard in another window/tab, then export later.
- Report's `renderMs` is measured JS `render()` duration, not full GPU completion or full animation frame duration. FPS is the effective browser scheduling rate. GPU weather render time is the renderer's own timing estimate, not an actual GPU timer query.
- Server `cpu` buckets are service timings, not aggregate Windows CPU utilization.
- Changing weather and zoom simultaneously confounds comparisons; measure separate runs under equal battle loads.
- Diagnostic instrumentation samples every half-second; one `units.filter` scan is included per sample and may have a small measurement cost.
- Session memory is lost on page reload unless exported.

## Verification
- Source modifications and HTML script syntax checked with Node.js. Live GPU/NATS performance not tested on owner hardware.
