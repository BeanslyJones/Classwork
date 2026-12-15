> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# R7 performance investigation

Start the game normally from Operations. Use **1000 stationary** on the game menu to isolate rendering, weather and snapshot transport from combat calculation. The stationary fixture starts a new stress scenario; ships do not move, fire, take damage or leave wrecks. Choose a normal stress button to return to combat. Optional weather switches and AI defaults are unchanged.

In Performance History, click any graph or use the shared time slider. All charts use the same pinned timestamp and a +/-60-second window. Legends show the nearest sample within two seconds and its actual time; absent metrics are unavailable. Expand the exact-samples panel for the original client/server objects. Use Follow latest to return to live scrolling. Imported older captures work, with new metrics unavailable.

The Conductor and bus group separates time spent sending, awaiting worker acknowledgements, and merging/publishing results. Await time includes worker computation, scheduling, transport and deserialization, so total cycle time is not conductor CPU time. Worker-0 and worker-1 now appear in the process graphs. NATS sent/received rates count encoded application payload bytes at each process connection; received traffic includes subscription fan-out and is not unique broker ingress. Flush RTT probes the broker connection once per metrics sample; it does not measure broker CPU or prove the bus is saturated.

**GPU-only world** in Graphics / Performance skips Canvas world passes. It keeps GPU ships, projectiles and weather plus the HTML controls. It hides tactical overlays, crystal outlines, wreck markers and labels even though those gameplay objects remain. It switches to Fit camera and prevents bubble mode while enabled. Fleet Battle restores Canvas because its world rendering is not ported. This is a diagnostic switch, off by default; it does not change the simulation.

The MINE/H button and the opening gold pulse rings are disabled. R8 also removes the separate low-momentum amber pulse ring. That effect was per-ship Canvas 2D drawing, including with GPU hulls selected, and could execute twice in bubble view. No controlled Windows comparison has yet established its FPS cost.

The new bus recorder, flow viewer and playable match replay are deferred. Performance History still records metric samples, not complete message payloads or match state.

Weather remains planetary (5 seconds), regional (default 750 ms), and locally detailed near active ships (default 350 ms, configurable 16–4000 ms). Planetary weather models 12 seeded moving storm fields and a slow pressure/season signal; it is not a physical atmospheric solver. The map samples a mathematical globe. Zoom does not select simulation tiers. The browser currently renders the coarse regional field, while ship interactions can use local tiles.

Crystal-wreck obstacles default off. Carrier mode has separate salvage wrecks. Death/crystallization visuals can still appear in normal combat. The stationary fixture creates neither.

Tests: npm run test:stationary; npm run test:weather:geo; with local NATS, npm run test:diagnostics:live and npm run test:weather:live. Keep captures short and compare unchanged camera/zoom/weather settings.
