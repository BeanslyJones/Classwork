> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# R10 GPU world overlays

Open Menu → Graphics. Leave GPU ship hulls and GPU projectiles on, enable **GPU world overlays**, and select **Fit** or **Snap**. The active-renderer line should say `overlays GPU`. Leave **GPU-only world · diagnostic** off to retain tactical and hazard information.

R10 moves rings, cones, targeting/selection indicators, crystal and wreck shapes, badges and floating text into a batched WebGL2 overlay pass. Weather, hulls and projectiles already have their own GPU passes. Canvas is used once to build a text atlas. CPU code still selects and prepares primitives each frame; simulation and NATS do not move to the GPU.

Bubble view and Fleet Battle remain on Canvas. Switching off GPU hulls/projectiles also selects Canvas overlays. Turning off GPU world overlays allows a direct comparison. WebGL2 initialization failure falls back to Canvas. This is the first migration, not removal of every Canvas path.

Performance History includes averaged CPU preparation/submission milliseconds for GPU overlays in the rendering passes graph; JSON/CSV also include renderer, instance count and overlay draw calls. These timings do not measure completed GPU execution. Renderer changes are recorded as events.

For a useful Windows comparison, start **1000 stationary**, use the same Fit camera and window size, and record with GPU world overlays on and then off. Repeat with a normal 1,000-ship fight. Keep monitor visibility and other graphics settings the same. R10 has passed Linux Chromium correctness checks but has no verified Windows FPS result.

A focused pixel/batching regression is in `tools/test-world-gpu.cjs`. With Playwright available and the game server running, run `node tools/test-world-gpu.cjs`. Optional environment variables: `AMANN_TEST_URL` (default http://127.0.0.1:8080), `CHROMIUM_EXECUTABLE` and `AMANN_SWIFTSHADER=1`. This uses a disposable browser page and does not change server simulation.
