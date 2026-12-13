## Fix M4 — Add binary location records

The versioned little-endian codec uses 17 bytes per ship or 25 with velocity, plus a five-byte packet header. Sender tables map string IDs to numbers.

## Fix M3 — Switch readers to per-shard subjects

Shard mode is the default. The worker switch preserves the old layout. Positions and salvos drive hit processing. Gateways join position and state for watched shards.

## Fix M2 — Publish shard messages alongside worker slices

The default both mode allows an incremental transition. Each active shard publishes loc, state and salvo. Projectile slots come from the source section even when a shooter leaves. Recovery publishing is unchanged.

## Fix M1 — Shard subjects and slice round trips

Added loc, state and salvo helpers without switching the runtime. The state header preserves empty slots and audit counters. The current harness has no source for absent ship fields.

## 2026-12-13 — Fix A8 — JetStream storage by purpose (ARC-098)

**Existing data stays in place.** On a fresh prefix, services and `ensureAll` now create the input and shard map buckets with the same settings in either startup order. Existing streams and buckets retain their storage. Plan migration separately before switching a live world.

- Raw inputs, one-offs, recovery slices, changes and the validated input bucket now default to memory. A full NATS restart loses those records. The value log and shard map default to file storage.
- Each purpose has a restart setting under `streams.storage.<purpose>`. The old key remains for missing settings and other consumers. Tick duration, retention limits and replica counts are unchanged.
- Test 83.9 checks all seven backends through JetStream and covers overrides, partitions and legacy fallback.

## 2026-12-12 — Build 82 (step 4C) — Defender hits and the virtual-player ladder

**No fresh data folder needed.** Harness only. The game and spine are unchanged. The combat test file changes only its expected defaults.

- **Defender hits (PRC-017).** The shooter publishes its projectiles through the landing tick. Each defender reads the prior slices and applies its own damage. A new owner uses recovery sections, the fence and shot/ship keys to resume. Check 8 independently verifies worker, tick, application count and damage, including same-tick removal.
- **Virtual players (PRC-015, PLY-105).** Real gateways with memory transports, admission and two independent validator threads by default. Static, seeded scripted and bot pilots send controls and one-offs. Each joins with three ships by default. [OURS - gap-fill] Each pilot steers its flagship. The stub supplies fleet fire. Bots track contacts from gateway frames.
- **Gateway and validator growth [OURS - gap-fill].** Two of each start by default. The harness requests more from coordinator placement over NATS for full gateways, connected pilot demand or sustained frame, queue or input pressure. Late validators get a roster over NATS. Clients switch after welcome without rejoining ships. See `metrics.scaling` for triggers and `metrics.ingest` for per-copy traffic. Provisional rates are 750 and 450 inputs/s per copy before headroom, with an eight-input pull batch. No scale-down in a run.
- **Timing and accounting [OURS - gap-fill].** Check 7 measures worker ticks, hand-offs, sampled input latency and missing decisions. The ladder reports stream writes, lag, per-copy ingest and per-player totals. The battle clock defaults to 75 ms for player runs. Existing scenarios keep their harness clock.
- **Worker placement [OURS - gap-fill].** Each ladder combat worker uses its own Node thread and NATS connection. On Linux with `taskset`, the harness pins each combat thread to a distinct allowed logical CPU and checks its mask before and after the run. Validators use the next available CPUs. See `metrics.workerMs.placement` and `metrics.ingest`. Other platforms use scheduler placement, reported as unpinned. Thread affinity does not reserve exclusive use of hardware. The 18 legacy scenarios retain their original execution model.
- **Run from `prototypes/`** with a private JetStream server. `node harness/runner.js ladder --steps 5,25,50,100 > results.jsonl` runs twelve worlds and moves an occupied slot in each. The estimate and summary go to stderr. `node harness/runner.js verify results.jsonl` checks saved rows offline. The seven-step default exceeds the owner time limit.
- **Files.** New `harness/players.js`, `metrics.js` and `players.test.js` (82.1–82.14). Updated harness worker, stub, auditor, world, runner, breaks, faults and scenario tests, shared defaults and the expected list. The builder report records thresholds, renamed hit settings, checks and limitations.

## 2026-11-23 — R10 GPU world overlays, first migration

- Move Fit/Snap tactical overlays to one batched WebGL2 draw: health/battery rings, cones, targeting lines/reticles, selection/build indicators, crystal and wreck shapes, badges and floating text. Existing GPU hulls, projectiles and weather remain separate passes.
- Enable GPU world overlays on capable browsers, with a visible Graphics menu/panel toggle and active renderer labels. Canvas remains available; Bubble and Fleet still use Canvas. The GPU-only diagnostic continues to hide overlays.
- Rasterize a glyph atlas once at initialization; draw text as GPU quads thereafter. Keep simulation, ownership, weather timing, disabled flashes, AI defaults and optional services unchanged.
- Add averaged GPU overlay CPU preparation/submission time to Performance History and captures, plus batch/instance counts in captures. These are not GPU completion timings.
- Chromium checks passed for 1,000 stationary ships (1,257 overlay instances, one overlay draw, no Canvas strokes), unchanged simulation snapshot, tactical shapes, Canvas/Bubble fallback, transformed ring/line/concave polygon/text pixels, menu controls, graph synchronization and weather projection. No Windows FPS result yet.
- Preserve R9; package R10 into a separate installation directory.


## 2026-11-23 — R9 visible graphics controls

- Add a Graphics section to the main/pause menu with weather display, GPU weather, GPU ships, GPU projectiles/impacts, foreground tint, tint strength, GPU-only diagnostic mode, interpolation and prediction.
- Mirror these controls in the in-game panel with explicit ON/OFF states. Keyboard shortcuts and both menus use the same runtime state. Show required/unavailable controls and the active renderers, including Canvas fallback in bubble view.
- Keep rendering defaults, disabled gold/amber pulses, bundled NATS, AI defaults and simulation unchanged. Separate R9 installation for rollback.
- Validate menu/panel/keyboard synchronization and existing graphics controls in Chromium. Windows execution remains unverified.

## 2026-11-23 — R8 bundled broker and remaining amber ring

- Include the official Windows amd64 NATS Server 2.11.8 binary in both source ZIP and installer payload. Verified its distribution archive against the release SHA256SUMS; retain license, upstream README, checksums and provenance in third-party/nats-server.
- Operations selects the bundled executable on Windows. Start/Stop and Stop managed services control only owned processes; a healthy external broker remains external. Start 2 workers already starts NATS first. Linux/macOS retain the native PATH fallback.
- Remove the separate Canvas low-momentum amber pulse ring after the owner reported gold/amber circles still flashing. MINE and automatic opening pulses remain disabled. Keep steady health rings and numbered badges.
- Show R8 in the game menu, graphics panel, Operations and installer console to identify stale running builds. Install separately from R7.
- Windows binary execution remains unverified on this Linux host. Validate platform selection, owned broker start/stop/restart and external-broker protection with a native NATS test broker; validate the remaining game changes in Chromium.

## 2026-11-23 — R7 focused performance diagnostics

- Add an opt-in GPU-only diagnostic world view: skip Canvas world passes, force GPU hulls/projectiles/weather, switch from bubble to Fit camera, retain HTML controls and menus. Canvas-only tactical/hazard visuals are hidden; Fleet Battle restores Canvas. Default remains normal rendering. Export the diagnostic flag in performance captures.
- Disable MINE/H and remove the Canvas gold pulse rings, including the automatic opening flash. Keep numbered ship badges. The removed effect issued one Canvas arc/stroke per controllable alive ship per drawWorld pass; bubble mode can run two passes. No claim of measured Windows FPS improvement yet.
- Add 1000 stationary stress fixture: no movement, shooting, damage or wreck generation. Simulation ticks, snapshots, weather interests and rendering continue. Normal stress starts restore combat. Label and export the fixture state so it is not mistaken for a combat benchmark.
- Shared selected time across every history graph, nearest-sample values with timestamps and a two-second gap limit, raw client/server sample inspection, and Follow latest.
- Add conductor phase averages (APPLY send/wait, CALCULATE send/wait, merge/publish), worker-process CPU, application NATS payload byte/message counts and connection flush RTT. Rates exclude NATS framing; telemetry itself is included. These are application connection metrics, not broker CPU or TCP packet captures.
- Defer the packet recorder, interactive topology viewer, and full game replay per the owner's scope correction. No trace payload recording or replay endpoints are shipped. Existing performance JSON recording remains available.
- Validation: stationary unit fixture, real NATS two-worker stationary/restart and metrics checks, geographic tests and live NATS integration, Chromium linked graph cursor and controls. Linux checks do not establish Windows performance. Original aggregate lock-spread failure remains.

## 2026-11-23 — R6 dashboard access and monitoring overhead

- Added Game, Operations, Server Load, and Performance History links to the game menu, combat settings, and all three dashboards. Preserve the URL host for same-origin client telemetry.
- Performance History now skips graph rendering in hidden tabs and collapsed groups; a separate Pause graphs control leaves recording running. Server Load also skips hidden-tab chart drawing.
- Show graph-refresh CPU time separately from game draw time and include it in JSON as optional monitor samples. This does not measure total monitoring overhead or GPU completion.
- Preserve R5 and use a separate R6 installation directory. AI and optional service defaults unchanged.
## 2026-11-23 — R5 faster local weather controls

- Local interval range is now 16–4000 ms. Presets apply 33 ms (30.3 Hz) or 16 ms (62.5 Hz).
- Startup default remains 350 ms. The selected rate takes effect immediately.
- Regional status exports completed local passes per second and busy skips. Overlapping batches are skipped while the previous batch completes.
- Added a completed-local-rate graph. Quantized unchanged tiles still suppress deltas.
- Linux geographic and real NATS integration passed. Windows performance at fast rates remains unverified.

## 2026-11-23 — R4 performance dashboard and audio

- Added nested performance charts grouped under Local PC, Simulation, Weather, Audio, and Host resources, with twenty graphs and capture import.
- Added frame interval p95/max, slow-frame counts, Canvas time, GPU submission time, snapshot timing, and audio scheduling/source counters. Active renderer and camera mode are recorded.
- Added live sliders for local tiles (200–4000 ms) and regional weather (350–4000 ms).
- Forwarded owned combat events from both ship workers. Shared events use shard zero.
- Added combat mute and Shift+M. M selects missile aim mode during combat.
- Existing geographic, UI, and live NATS tests passed. Windows runtime remains unverified.

## 2026-11-23 — Geographic Weather R3

- Lowered the default foreground gas tint to 6% and made the tint slider scale the seam opacity.
- Corrected GPU weather projection so the gas field stays anchored to world coordinates during normal camera zoom and pan. Geographic GPU textures reuse samples until the weather frame or camera coverage changes.
- Added **Local weather timing** in the combat side panel. The local coordinator now dispatches every 350 ms by default. The game host can apply an interval from 200 to 4000 ms while playing.

## 2026-11-23 — Shader polish / immersed gas (experimental)

- Added `projectile-gpu.js`: one-instanced-draw WebGL2 tracers, missiles, torpedoes, muzzle flashes and impact shock rings. Canvas fallback retained; physics and damage unchanged.
- Added vertex-alpha exhaust glow to existing LEGO-style ship modules (same instanced ship draw calls).
- Added a half-resolution translucent gas foreground ABOVE ships, with colored zone blending and crisp border seams. Reuses the weather GPU background's cached sampled field, so no additional local gas sampling on overlay draw.
- Gas visibility defaults ON in normal gameplay when WebGL2 works; added graphics toggles/strength control and `J`/`K` shortcuts.
- Improved settings discoverability and GPU FX performance telemetry; served new JS route through existing gateway.
- Kept NATS two-worker conductor, default AI OFF and alternate single-worker start scripts unchanged.
- New `npm run test:visual` API smoke test; no GPU benchmark or live NATS perf test claimed. Full notes: `docs/GRAPHICS_PASS_GAS_AND_GPU_FX.md`.


## 2026-11-22 — CPU diagnostics and cached weather renderer
Added per-core and NATS-process telemetry in the performance history, and GPU weather camera reprojection cache to reduce CPU sampling during pan and zoom. See `docs/PERFORMANCE_CORE_AND_WEATHER.md`.

## 2026-11-22 — Experimental shared-world two-worker combat
- Added `Sim.enableShard`, `shardOwns`, `shardOwnedState`, `shardApplyFrame` to isolate single-writer ship ownership and exchange ghost frames.
- Only owned units run THINK, launchers, and post-tick angular-velocity writes; stress respawn disabled during experimental sharding to avoid ID conflicts.
- Projectile detonations against ghost ships emit remote damage claims instead of modifying ghost health. Battery energy transfers across owners become remote charge claims.
- Added two-node NATS worker/conductor test, unique ID verification, deterministic cross-worker projectile hit probe, merged final snapshot and JSON report.
- Added offline smoke test and `test-live-shards.bat`.
- Left playable single-worker server unchanged; this is not complete multiplayer sharding. See `docs/LIVE_SHARDS_EXPERIMENT.md` for unresolved interactions.

## 2026-11-22 — MassDrift-inspired staged tick-ladder experiment
- Added `massdrift-worker.js`: explicit APPLY phase (commit previous-tick cross-owner events and update read-only remote ghosts) and CALCULATE phase (advance only owned ships, emit authoritative state and deferred claims). Each phase has separate NATS acknowledgments.
- Added `massdrift-conductor.js`: enforce global APPLY completion before issuing CALCULATE, check unique ID ownership, deduplicate remote claims, verify next-tick cross-worker damage with a deterministic projectile probe, pace the simulation to a configurable `TICK_MS`, and collect phase, wall, idle and over-budget timings.
- Added `massdrift-ladder.js` and `test-massdrift-ladder.bat`: benchmark increasing tick frequency from 400 ms through 33.333 ms; stop if p95 exceeds the configured duration or an integrity test fails; export each step plus a combined report.
- Existing game/server and earlier benchmark remain unchanged. This is an experimental architecture test; it is **not** a full copy of MassDrift or a drop-in live multiplayer server.
- Rationale: previous shared-world benchmark spent ~22 ms/tick outside worker computation. Validate MassDrift's tick-control and two-phase ownership behavior before attempting higher tick rates. Current full-frame JSON ghosts and conductor aggregation remain an acknowledged performance bottleneck, not solved by pacing.
- Checks: JavaScript syntax for 3 new modules; 15-tick offline existing shared-world smoke test passed. NATS live ladder not run in this environment; requires local NATS server.

## 2026-11-22 — No-autonomy shard-ladder workload
- Benchmark-only `Sim.benchmarkNoAutonomy` disables autonomous ship drift, hazard avoidance, arena-edge steering, target acquisition, and automatic gunnery while retaining physics, projectile collision/damage and the scripted cross-shard correctness probe.
- Enabled only in MassDrift benchmark workers, not the playable client/game.
- Added explicit `workloadMode` and `commandRoutingImplemented` flags to benchmark report.
- Documented APPLY previous damage → barrier → CALCULATE queued commands/physics → commit ordering and the absence of real command routing.

## 2026-11-22 — AI toggle + experimental in-game 2-worker conductor
- Ship autonomy now **OFF by default** across local play, the conventional server and experimental dual-shard mode. Gear panel checkbox toggles it. Player steering/physics and explicit weapons are retained.
- Added experimental `start-two-workers-experimental.bat` and `play-shard-conductor.js` + `play-shard-worker.js`: two real NATS simulation processes; APPLY previous hits and queued commands, CALCULATE, merge ship snapshots, deliver to the game gateway. Separate from normal one-worker launcher.
- Added `play-shard-smoke.js` and docs/TWO_WORKER_GAME_AND_AI_TOGGLE.md with important architectural limitations. No end-to-end NATS benchmark has been run in this environment.

## Orbital mission + modular service/hud integration (experimental)
- Redesigned descent entry as orbit/destination/window → atmosphere/corridor → surface heist → evacuation/rescue-draft local mission.
- Added multi-cell rotating ship/cargo bay, overweight/overlap checks, harvest loading into the same hold.
- Added an isolated graphical mission page with rotating planet, orbital targeting, corridor, low-airspace staging.
- Added independent NATS operations dashboard, launch presets, service logs and explicit error states.
- Grouped settings, tooltips, JSON preset export/import, ship information HUD and class dock.
- Preserved AI-off default and separate experimental two-worker mode. See `docs/ORBITAL_DROP_REDESIGN_AND_MODULAR_SERVICES.md` for feature boundaries.

## Mobile offline + modular fleet salvage (2026-11-22)
- Added 18-piece reusable LEGO-style block gallery, validated structural sockets and multi-level render cap of three geometry planes; five ship classes including four-slot dropship, copy-on-detach structure behavior.
- Added continuous-motion cutter/hauler/drone salvage lab with energy, cargo, drift-free orbital path, no-stopping crystallization, and evacuation.
- Added server-menu route to browser fleet lab, self-contained offline combat/orbit/fleet HTML editions, and static PWA bundle for later HTTPS installation on iPhone.
- See `docs/CONTINUOUS_SALVAGE_FLEET_BUILDER_AND_PHONE.md` for strict scope and limitations.

## 2026-11-23 — Geographic weather preview

- Built from the source embedded in Amann_Assault_Test_Setup.exe, including the performance-overlay hotfix.
- Added opt-in planetary weather, a regional coordinator, and two independent local weather processes. The regional tier continues tracking fronts across empty areas. Local computation follows owned ship interests and retires idle tiles.
- Added per-worker tile reference counts, movement prewarm, leases, quantized revisioned deltas, snapshot recovery and a regional disturbance ledger.
- Connected the existing two-worker combat path to cached weather for drive, targeting, ordnance and energy effects. Retained compatibility keyframes for fallback and routed a coarse regional view through the existing client renderer.
- Added operations switches, traffic and resource telemetry, a repeatable 1,000-ship NATS smoke test and a separate preview package. See [Geographic weather](docs/GEOGRAPHIC_WEATHER.md).

## 2026-11-23 — Geographic weather preview revision 2

- Balance whole active regions across available local workers. Report assigned regions and failed tiles in Operations.
- Require a revision at or beyond the detected gap before a ship can resume using cached weather.
- Keep unattended skirmishes on coarse weather. Local tiles still serve seated battles, live Fleet Lab sessions, and explicit stress workloads.
- Add opt-in live Fleet Lab sessions owned by a ship worker. Scanners use the cached zone for range, quality and power. Cutters use it for work rate and energy, and completed harvests can disturb the weather.
- Add independent render-only interpolation and prediction controls. Add a repeatable real-NATS benchmark with per-tick APPLY, CALCULATE and processing timings.


## 2026-11-23 — R11 local persistence preview
Added separately launched SQLite inventory and orbital-prototype persistence. Fixed command/tick revision conflict, wreck packing checks and Operations port conflict. 14 focused tests pass. Browser/Windows validation and shared-world/economy integration remain pending. See docs/PERSISTENCE_R11.md.

## 2026-11-23 — R12 persistent mission radiation and test commodity market
- Added deterministic geographic radiation forecast to the isolated persistence mission using the existing weather field model; surface/evac energy drain and harvest energy cost now reflect Cinder/Bloom/Brine/Halo.
- Added selectable support battery and mining equipment on new *local preview* profiles, with backend-calculated mitigation and colored orbital radiation fronts.
- Added station-only commodity sales, transactional saved test-credit balances, version-4 SQLite additive upgrade, and five new tests. No public/economic contract claims.
- Updated legacy combat test fixtures for AI-off and manual torpedo controls without changing gameplay. Standalone combat, mission, geo-weather, ops, and 19 inventory tests pass. The same three older spectator tests still fail in both R11 and R12.
- No Windows executable or verified browser performance measurement in this package. See docs/WEATHER_AND_MARKET_R12.md.

## R13 orbital navigation recovery (2026-11-24)
- Extracted shared orbit navigation service and browser-only controls. Added bounded 10-second and auto-align commands to the persistent mission adapter.
- Restored destination-window guidance and disabled premature drop; server continues enforcing original 0.26-rad window.
- Added deterministic orbital, persisted command, and loopback HTTP tests; independent R13 DB and Windows launcher.
- Explicitly no new shared MMO combat integration; R12 rollback preserved.

- R13 follow-up: added atomic `orbit.launch` to avoid missing the moving drop window between auto-alignment and pressing Drop.

### R14: Direct map deployment preview (2026-11-24)
- Direct single-click deployment map; server transaction commits owned loadout and enters actual deterministic descent.
- 100x→1x top-down map camera animation driven by descent progress; ship and target visible; no orbital-align UI.
- Modular standalone geometry/rendering modules, three new test files, isolated R14 launcher and database.
- Kept older orbital sim code and backend entry commands for compatibility. No change to shared combat or economic DB schema.

### R15 — Integrated local sortie and optional module controls (2026-11-24)
- Joined one-click deployment, deterministic descent, existing combat simulator with checkpoint restore, moving salvage, R12 geographic weather modifiers, extraction and station inventory.
- Added independent module registry, mission pinning and runtime kill switches; market and spatial wreck recovery gates, local rescue draft and visual overlays optional.
- Independently start/stop R15 preview via ops supervisor; source remains separate from distributed NATS shared-world modes.
- Created R15 Windows launcher, regression runner, release notes and separate DB. No production MMO capacity claim.

Circular Drop playtest 01 adds an opt-in LAN lobby, team selection, ready gate, reserved reconnect seats and simultaneous ring placement.


## Circular Drop — post-EGM disconnect decision

Recorded the owner-approved disconnect/reconnect and readiness-retirement policy, with settlement preservation and proposed acceptance cases. Preserved the exact reviewed handoff snapshot. Documentation only; no runtime changes or tests.


## Circular Drop — radiation scope and cargo-bus decisions

Recorded CD-RADIATION-01 and CD-CARGO-BUS-01 from explicit owner approvals. Preserved the unapproved status of orbital overflow handling. Documentation only; no game source changes or runtime tests.


## Circular Drop — approved orbital overflow handling

Recorded CD-OVERFLOW-01 and replaced the pending policy entry. Added proposed capacity, concurrent-unload, sale and crash/retry acceptance cases. Documentation only; no code changes or tests run.

## Circular Drop bus documentation checkpoint — November 26, 2026

Added durable bus/cargo/recovery specification, baseline procedure and six focused independent review passes. Preserved failed readiness verdict pending verification of final bounded contract corrections. No game-source changes or runtime acceptance in this pass. See docs/egm-notes/bus-review/REPORT.md.

## Isolated Circular Drop bus/cargo harness

Added authenticated protocol/fragment handling, durable cargo and journal modules, default test-grant validation, bus test adapters and28 tests. Covers retries, pending receipts, epoch replacement, conservation, event cursors, allocation abort, write failure and database-identity protection. Original source/launchers unchanged; existing lobby/server checks passed. Node24.22.3 tested; live NATS/Windows/Node22 and physical mode integration remain pending. Details: docs/egm-notes/harness-review/REPORT.md.

## Existing-conductor Circular Drop integration — November 26, 2026

Added opt-in durable phases/checkpoints to the existing two-worker conductor, independent cargo process, epoch-coordinated recovery and gateway presence resynchronization.48 tests passed including real NATS; original server checks and deterministic1/3/4/8-pilot lobby checks passed. Uniform-radiation fixture only; physical mining/extraction and production performance remain open. See docs/egm-notes/conductor-integration/REPORT.md.

## Circular Drop adapter audit repairs

Independent code audit identified invalid worker-result commit, cargo startup recovery deadlock and shared service credentials. Added precommit checkpoint/frame validation, phase receipt checks, pre-world cargo recovery and a reduced combat trust file.60 tests passed, including real NATS. Compromised-worker containment remains an explicit production gate. See docs/egm-notes/conductor-integration/adapter-audit.md.

## Circular Drop physical deployment

Added versioned dropship/Rook manifests, family ownership, checkpointed sequential/timed physical unloading, carrier/passenger loss and a deployment-only lobby/UI/launcher. Shared release state before projectile calculation; fixed stale initial client roster and peer held-ship display.72 tests with real NATS plus original simulation/server/lobby tests passed. Mining/extraction/orbit and Windows/visual/performance qualification remain open. See docs/egm-notes/deployment-integration/REPORT.md.

## Circular Drop Rook mining — November 27, 2026

Connected real cone-based mining to the separate cargo worker with test holds/grants, deploy custody effects, confirmed cache updates, beam controls/visuals, full-hold stopping and crash crystals. Fixed speculative auto-stop after losing contested stock.80 tests passed with real NATS, plus original server/lobby checks. Extraction/orbit and Windows/browser/performance qualification remain open. See docs/egm-notes/mining-integration/REPORT.md.


## Circular Drop extraction test — November 27, 2026

Added own-carrier proximity docking, durable cargo docking custody, checkpointed ascent/abort/window logic, remote-hit-safe orbital arrival, finite orbital storage and replay-safe unload/sell controls. Added START_CIRCULAR_EXTRACTION_TEST.bat. This remains a local test economy with abstract ascent; cross-player contracts, purchases/building, repeat-round lobby and final flight presentation remain open.

See docs/CIRCULAR_EXTRACTION_CONTRACT.md and docs/egm-notes/extraction-integration/REPORT.md.

Added an in-game Cargo database panel and a simultaneous two-pilot docking and settlement test.

## Empty surface playtest
Circular extraction no longer displays the skirmish restart message when a side has zero active ships. The manifest scrolls on short screens. The two-pilot settlement test now requires every ship to have extracted before unloading and selling.

## Numbered component playtest
Added component custody to cargo settlement, one-credit player listings and purchases, orbital installation, and a timestamped history viewer accessible from the manifest. Added a two-pilot SQLite recovery test covering the full chain.

## 2026-11-28 — Command menus / Circular Drop integration preview
- Added seven-tab command shell and rust-planet visual preview, retained classic lobby path.
- Embedded existing lobby under Descent; added post-extraction menu overlay using the existing snapshot/command path for cargo settlement and component trade/install.
- Added menu model and tests, documented unconnected MMO services and future UI decisions in `docs/COMMAND_MENU_DESIGN_2026-11-28.md`.
- No changes to conductor, workers, renderer, NATS protocol or database schema. Linux regression/model and offline browser fixture passed; Windows live browser and performance validation remain outstanding.

## 2026-11-29 — Mini MMO v1 / bottom deployment HUD (experimental)
- Direct combat entry, legacy offline launcher links, compact selected-ship status bar, server-owned rear-bay docking, same-world redeployment and cancel-listing custody operations.
- Fixed-roster persistence launcher and low-storage pause. Fresh save directory required; no old checkpoint migration. See docs/MINI_MMO_V1_2026-11-29.md.
- Automated regression 69/69 on Node 22.16.0 Linux. Windows/browser/NATS manual playtest outstanding.

## 2026-11-29 — Mini MMO v1 performance/UI hotfix
- Replaced full-history journal reads on the tick hot path with indexed lookups. Original journal records and FULL durability remain unchanged.
- Indexed queued/bound physics commands; skipped empty command transactions, removed repeated full world cloning for existence/tick queries, and serialized proposals once before hashing and writing.
- Added per-stage durable tick timings to performance export, including proposal bytes.
- Removed obsolete Mine and orbital-lab Drop buttons from modern play view; added closable settings drawer. Legacy standalone modes are unchanged.
- Added Descent readiness reasons, checked HTTP transport, pending feedback and confirmation-based return to battle. No changes to worker checkpoint format or cargo transaction rules.
- Full proposal retention remains uncompressed in this hotfix. Do not delete the live database or use an older save with different worker build hashes.


## 2026-11-29 — Mini MMO v1 hotfix 2: bounded proposal ring, launcher and dashboard links
- Optional bounded proposal ring in `circular/coordinator.js` (`AMANN_PROPOSAL_RING`, minimum 2, off unless set; the Mini MMO launcher sets 5). After each acknowledged tick the proposal table keeps only the newest rows. Recovery reads only the latest committed tick's proposal, which is always the newest row. Journal rows, receipts and economic sequence are untouched, and FULL durability is unchanged. New `ringPruneMs` stage timing. Measured on the real coordinator with real in-process workers: 1,200 ticks produced a 478 MB coordinator database without the ring and 2.4 MB with it, at about +0.4 ms per tick.
- Dashboard links: the Operations page now reports the real game port (`GAME_PORT`, set to 8083 by the Mini MMO launcher) through `/api/config`; the Operations page's Game, Server Load and Performance History links use it. The supervisor gateway health check uses `GAME_PORT`.
- `START_MINI_MMO.bat` now starts the operations server on 8091 so the Operations link works.
- Tools: `tools/coord-bench.cjs` (real coordinator + workers, per-stage timings, disk growth) and `tools/fsync-bench.cjs` (disk commit cost).
- Not changed: weather. The Mini MMO launcher sets `WEATHER=` empty and does not start a weather service, and durable mode rejects weather settings by design.
- Tests: 97 pass, 0 fail, 5 skipped (need the NATS broker) on Node 22 Linux. Windows live test outstanding.

## 2026-11-29 — Mini MMO v1 master build
- One complete build: original Mini MMO v1 plus performance hotfix 1 plus hotfix 2, with the `nats` dependency bundled (no `npm install`).
- `SET_DATA_FOLDER.bat` stores the world-data folder in `data-folder.txt`; `START_MINI_MMO.bat` reads it. Put the data on an SSD. Delete `data-folder.txt` to return to the default.

## 2026-11-29 — Mini MMO v1 master build 2: Server Load page, batched ring prune
- Server Load (`perf.html`) no longer shows NaN in the sharded durable mode: it now lists the durable tick stages (journal allocate/prepare, proposal write, outcome, decision, ack, ring prune, validate, workers, publish) as ms per tick and % of the 75 ms budget. Missing fields (alive ships, memory) are hidden instead of printed as undefined.
- Conductor durable branch (`play-shard-conductor.js`): `sim.perf` keeps `stepMs` and `durableStages` as the last single tick and adds window statistics: `stepMean`, `stepMax`, measured `ticksPerSec`, `behind` (ticks over budget), `windowSec`, `projectiles` and `durableStagesMean`.
- Proposal ring now prunes once per ring length (table holds at most 2x ring minus 1 rows) so the delete cost is amortized.
- Measured from the owner's SSD run before this change (299 samples, 4 ships, hotfix 1 + 2): median tick 68.8 ms, p95 107.7 ms, 11.6 ticks/s, 117 of 299 ticks over 75 ms; the last quarter slowed because every commit stage doubled together (disk contention), not code growth.

## 2026-11-29 — Mini MMO v1 master build 3: less duplicated work per tick
- Worker apply (`circular/worker-runtime.js`): the rollback snapshot is now the checkpoint the worker just calculated for the previous tick (finalize only advances a counter, so it is the same state) instead of serializing, base64-encoding and hashing the full state a second time. Cleared on restore, rollback and failure. `AMANN_VERIFY_BEFORE=1` compares the reused snapshot with a fresh save on every tick and fails with `BEFORE_SNAPSHOT_MISMATCH` plus the differing field names.
- Canonical encoder (`circular/protocol.js`): the quoted form of large strings (base64 checkpoints, which are encoded several times per tick) is remembered for the last 8 strings. Output is byte-identical to before.
- Coordinator (`circular/coordinator.js`): the world view and the published frame use the native clone instead of re-encoding the whole proposal. Frames now keep insertion key order instead of sorted order; content is identical.
- Measured (Linux, real coordinator + two real in-process workers, 1,000 ticks, ring 5): worker apply 3.7-4.0 ms -> 0.2 ms; validate checkpoints 4.6-5.0 -> 3.3-4.3 ms; proposal write 4.2-4.5 -> 3.6-3.8 ms; publish preparation 2.3-2.4 -> 0.4 ms; whole tick 23-25 ms -> 15.5-17 ms. Worker calculate is unchanged (4.0-4.5 ms): it is dominated by saving the full checkpoint.
- Verified: 1,200 scripted ticks produce identical frames to the previous build in every run; reused snapshot equals a fresh save (decoded) on every tick; replay test (from start and from a keyframe) identical; 97 tests pass.
- Tools: `tools/countsave.cjs` (full checkpoint saves per tick), `tools/digests.cjs` (frame and state comparison between two builds).

## 2026-11-29 — Mini MMO v1 master build 4: idle maintenance, NATS port in the ops page
- Idle maintenance (`AMANN_IDLE_MAINTENANCE=1`, set by the launcher; off by default in code): the proposal ring prune and the SQLite WAL flush no longer run inside the tick. `coordinator.maintenance()` runs after the frame is published, in the conductor's idle gap, and each call does at most ONE task (flush every `AMANN_WAL_EVERY`=4 ticks, otherwise the ring prune), so the two never coincide with each other or with a measured stage. SQLite's own automatic flush becomes a 4,000-page safety net and the WAL file is capped at 64 MB.
- Measured on the real coordinator + two real in-process workers on a fast disk, 1,500 ticks: p95 proposal write 11.6 -> 6.0 ms, ring prune spike removed, whole-tick p95 25.5 -> 20.1 ms. Maintenance cost in the gap: flush median 4.4 ms, prune median 1.4 ms. Absolute numbers on a slow disk will differ; the next Performance History export is the real test.
- `sim.perf` adds `maintenance` {runs, meanMs, maxMs}; the Server Load page shows it.
- Ops page: the NATS broker check read port 4222 only, so with the Mini MMO broker on 4423 it reported "Cannot connect to NATS" when starting the weather service. It now reads the port from `BUS`. Note: durable mode still rejects weather settings, so a started weather service does not change the Mini MMO simulation.

## 2026-11-29 — Mini MMO v1 master build 5: smoother gas tint slider
- "Gas tint over ships" (and the Graphics menu's "Tint strength") now moves along a curve: slider travel 0-100 maps to tint strength 0-40% by a square curve, so the first half of the travel only reaches 10% and the strong tint is reserved for the top. 101 steps instead of 41. The default position (39) is 6.1%, the same as before. Readout shows one decimal below 10%.
- Saved graphics profiles still store the real strength (0-0.40) and restore to the matching slider position.
- Measured by the owner on build 4 (about 12 minutes, 1,315 samples, geographic weather running): proposal write spikes (over 3x median) fell from 17.8% to 0.2% of samples, p95 proposal write 35.6 -> 12.6 ms, whole-tick p95 71.2 -> 56.4 ms, ticks over 75 ms 2.8% -> 0.5%. Idle maintenance cost a mean of 10.3 ms per run (worst 38.4 ms) inside the idle gap. 24 ticks with real cargo work: cargo prepare max 8.0 ms, delivery max 14.9 ms.

## 2026-11-29 — Mini MMO v1 master build 6: compressed checkpoints (proposal 417 KB -> 19 KB)
- Checkpoint schema v2 (`circular/checkpoint.js`): `data` is base64(gzip level 1 of the same v8 bytes). Lossless: restore decodes the exact bytes it saved. Measured: 153 KB of each 155 KB checkpoint is one pool of 1,024 mostly empty projectile slots; gzip level 1 turns 155 KB into 6 KB in 0.2 ms (0.24 ms to unpack). Decompression is bounded to 64 MiB so a corrupt or hostile blob cannot exhaust memory (`INVALID_CHECKPOINT`). The old v1 schema is refused, as before for any other build: this build never reads old saves. Start a FRESH data folder.
- Measured on the real coordinator + two real in-process workers, 1,500 ticks, ring 5, idle maintenance on: proposal 417,050 -> 19,377 bytes; worker calculate 3.7 -> 1.9 ms; validate checkpoints 3.3 -> 2.1 ms; proposal write 3.6 -> 0.7 ms; whole tick 14.8 -> 7.1 ms; whole-tick p95 21.7 -> 11.1 ms; maintenance flush median 4.4 -> 0.6 ms; with the ring off, database growth about 20x smaller.
- Verified: frames identical to the previous build over 1,200 scripted ticks, replay test identical from the start and from a keyframe, 4 new codec tests (exact restore, tamper, corrupt gzip, gzip bomb, old schema refused), 103 tests pass.
- New exported helper `checkpointBytes(checkpoint)` returns the raw v8 bytes for tools and tests. Tools: `tools/ckbreak.cjs` (what is inside a checkpoint and how it compresses).

## 2026-11-29 — Mini MMO v1 master build 7: command buffering and limits, weather world in durable mode, history page fields
- Command buffering (`AMANN_BUFFERED_INTAKE=1`, set by the launcher; off by default in code). Movement and combat commands wait in a bounded memory buffer (`AMANN_MAX_PENDING_COMMANDS`, default 4,096; oldest dropped and counted on overflow) and are written to disk inside the tick's own bind transaction: one disk commit per tick however many commands arrive. Economic commands (market, hangar, docking, orbital sales; list in `circular/intake.js`) are still written durably, with a full fsync, the moment they are accepted. One counter hands out ids, so arrival order is kept. If the server dies, buffered movement and combat commands from the last tick (under 75 ms) are lost; economic ones are not. Measured on the real coordinator with real workers: 200 commands per tick cost 34 ms to accept before and 1.7 ms now; 1,000 cost 168 ms before and 8 ms now (the disk write cost here is about 0.2 ms per commit; on the owner's D: drive it was about 28 ms). Frames are identical with buffering on and off over 1,200 scripted ticks.
- Rate limits (`AMANN_INTAKE_LIMITS=1`, set by the launcher): per seat, applied at the gateway and again at the conductor. Movement and combat 60 per second (burst 120, `AMANN_CMD_RATE`/`AMANN_CMD_BURST`); economic 3 per second (burst 6, `AMANN_ECON_RATE`/`AMANN_ECON_BURST`). Over-limit commands are dropped; the pilot gets a `RATE_LIMITED` notice at most once a second. Counts appear in `sim.perf` (`intake`) and on the Server Load page. Note that the tick itself still costs about 0.17 ms per command (measured), so limits matter even with buffering.
- Weather: the durable conductor never called `resetWeather()`, so the weather services never received a world and stayed idle (0 tiles, 0 updates). It now announces the weather world once when the durable world starts. Ships are still not affected by weather in durable mode.
- History page fields: the durable `sim.perf` event now carries `alive`, per-worker `workerPerf` (step and think ms), and conductor phase times (`stages`: apply wait, calculate wait, merge/validate/publish) so those panels fill in. Panels that need the game page (client FPS, draw time, snapshots, audio) fill only while the combat view is open in battle in the same browser profile and on the same URL host; they stay empty in the lobby, station and menu screens.
- Tools: `tools/sim-players.cjs` (simulated pilots, optional slow-network proxy), `tools/cmd-bench.cjs` (cost of a command flood).
- Tests: 102 pass, 0 fail, 5 skipped (need the NATS broker).

## 2026-11-29 — Mini MMO v1 master build 8: username and password login
- The lobby now asks for a username and a password (at least 4 characters) when the Mini MMO launcher starts the game (`AMANN_MINI_MMO=1` turns it on; off in other modes, where joining works as before). The old message "This world has a fixed admitted roster. Use the original browser profile." is gone: after the roster is closed, type your username and password and press Log in from any browser. Logging in gives that browser a new session and ends the old browser's session.
- Passwords are stored as a salted scrypt hash in `lobby-roster.json`, never as text. Five wrong passwords lock that username for 30 seconds. Usernames are unique (case-insensitive). This is for local testing: no reset, no email, no TLS. Existing rosters saved by builds 1-7 have no passwords; start a fresh data folder.
- The roster is still fixed once everyone is ready (open roster is a later phase). Seats are still limited to 8.
- Tests: `circular-lobby-login.test.js` (5 new): password required, unique names, no plain text on disk, login after the roster closes and after a restart, lockout. 117 pass, 0 fail, 5 skipped (need the NATS broker).

## 2026-11-29 — Mini MMO v1 master build 9: new surface command HUD, docked-ship recharge from the dropship
- New surface HUD (your `Amann_Assault_Combat_GUI_Preview`) now runs in the game in place of the old deployment bar: `aa-combat.css`, `aa-combat-model.js`, `aa-combat-hud.js`. Every field is data-bound to the server snapshot (`data-field` names such as `ship.energy`, `cargo.station`, `world.windowSummary`); the picture is only presentation. Add `?oldhud` to the combat URL to get the old bar back.
- Dock recharge (new rule, `circular/sortie.js`): a pilot can switch recharge on for each docked Rook (`serviceSet` command, durable like other dock commands, per-seat economic limit). Energy is MOVED from the dropship battery into the docked ship: the battery goes down by what was taken; the ship gains the taken amount times efficiency; the remainder is counted in `serviceLoss`, so energy is never created. It takes time (surface 12 per second at 85% efficiency, orbit 36 per second at 100%), stops when the ship is full or the battery is empty, and applies only to the pilot's own docked ships. In a drop the dropship battery does not regenerate (existing rule), so the dropship's 300 energy is the whole supply for a sortie. The state is saved in the checkpoint and appears in the frame (`sortie.service`, `sortie.battery`). HUD: select the dropship, press "Dock recharge", toggle each docked ship.
- Not in this build (still in the spec): repair with crystals, buying ships, orbit credit speed-up, miner ships, open roster, bots, weather on ships. Repair needs a cargo-store effect with a receipt and a service-owed marker; Rooks have no repairable parts yet (health is the energy pool).
- Tests: `circular/sortie-service.test.js` (8): conservation, takes time, ownership and input checks, empty battery, orbit faster and lossless, checkpoint restore identical, real coordinator with worker and recovery, server serves the new files. Checked in a real browser (Chromium): drawer lists docked ships with energy, the button sends `{type:'serviceSet',unit,enabled}`.
- Live NATS broker run (Linux, nats-server 2.11.8, the launcher's environment, 8 simulated pilots, 40 to 50 seconds each, fast disk): all 5 tests that need a broker pass (`distributed.test.js`, `deployment-live.test.js`). One of them (`real combat workers and separate cargo commit an economic outcome once after receipt loss`) had never passed: the test did not create `gateway-read.json`, which the cargo worker needs. That was a stale test fixture (it fails the same way on builds 3 and 7); the test now writes the file. Game code was not involved.
- Live results, 8 pilots: normal play 13.4 frames per second per pilot, 0 failed commands, 0 reconnects; flood at 60 commands per second per pilot (about 480 per second total): median tick 35.4 ms, p95 43.6 ms, max 48.5 ms, 0 of 58 samples over 75 ms, 21,483 commands buffered, 0 dropped, idle maintenance mean 1.9 ms (max 3.0 ms); flood at 250 per second per pilot: median 33.0 ms, p95 46.0 ms, 0 of 39 over 75 ms; the per-seat limit drops the excess at the gateway (the conductor saw only 7 over-limit commands); the proposal is about 190 KB with 32 ships. Lobby login after the roster closed works live (wrong password refused, right password returns the pilot's seat).
- `tools/sim-players.cjs` now sends a password (`--password`, default `simpass1`), because the lobby requires one since build 8.

## 2026-11-29 — Mini MMO v1 master build 10: new Orbital Command menu in the game, station storage 1000
- The new Orbital Command UI (your `Amann_Assault_Command_UI_Preview`) now runs in the game: `orbital-command.html` (the page, unchanged except two script tags at the end), `aa-orbital-bridge.js` (turns the server snapshot into the page's data format and turns its actions into game commands). It opens in an overlay from the HUD's "Command menu" button or the menu button, and opens by itself when your dropship arrives in orbit. Esc or "Return to battle view" closes it. `?oldmenu` or `?classic` keeps the previous menu. The lobby still uses the previous menu shell.
- Every number and name on the page comes from the server snapshot: credits, ship count, window open or closed and time left, station storage, each ship's hold, crystals in station storage and in each hold, listed components. The footer says "External data provider"; the demo fixture is only used when the page is opened by itself outside the game.
- Connected actions (translated to the existing commands and checked by the same server rules): move a ship's hold to station storage (`orbitUnload`), sell cargo (`orbitSell`, `orbitSellStation`), list, cancel and buy components (`listPart`, `unlistPart`, `buyPart`), launch a drop (`redeploy`). Everything else on the page (repair, sell ship, layout editing, contracts, fleet, hiring, installs) is shown but disabled ("Unavailable from current data provider") until its service exists. Radiation and weather show "Not connected"; reputation, ship condition and other values with no server source show neutral placeholders (0 or 100), not invented data.
- Station storage capacity is now 1000 (was 120), so a full 240 dropship hold unloads in one go.
- Checked live with a real broker and a real browser (Chromium, Linux): log in, ready, combat view with the new HUD (dropship and three Rooks), open the new menu: ships count 4, three Rooks with 14 crystals each, station 0 / 120 (before the capacity change), no console errors. `tools/e2e-hud-orbital.cjs` repeats that check against a running game.
- Tests: 130 pass, 0 fail, 0 skipped (the live-broker tests ran).

## 2026-11-29 — Mini MMO v1 master build 11: launch docked ships, orbit launch fixed, stale lock fixed
Reported on build 10: (1) the conductor stops with `EEXIST ... conductor.lock`; (2) docked ships cannot be relaunched; (3) after reaching orbit you cannot launch down again.
- Stale lock (`circular/runtime-host.js`): closing the console window or a crash leaves `conductor.lock` behind, and the next start failed with that raw error. The lock holds the process id. On start, if that process is no longer running, the lock is removed with the message "Removing stale conductor.lock left by process N (no longer running)". If that process is still running, start is refused with "Another conductor is already running (process N)". If the file cannot be read, the message says which file to delete. Nothing else changed in the single-owner rule.
- Launch docked ships (`circular/sortie.js`, new `launch` command, economic like dock and bay): a docked ship is moved from the docked list into the release queue, and the existing release step puts it out of the rear opening and its hold goes ABOARD to SURFACE through the existing deploy effect. Only the owner's docked ships, only while the dropship is alive and on the surface (not while ascending). A launched ship can dock and launch again any number of times. HUD: select the dropship, "Dock recharge" panel now has a Launch button per docked ship (ships still waiting in the first-drop release queue show "In release queue", disabled).
- Orbit launch (`aa-orbital-bridge.js`): the Orbital Command page only enables LAUNCH / DESCEND when every pilot is marked ready, and its "Set ready" button is not connected to the game, so the launch button stayed disabled. Readiness now comes from the game's own redeploy rule (the same check the server applies): the carrier in orbit, arrival complete, window open, cargo settled, no outstanding listings. The server still checks everything again.
- Checked live (real broker, one pilot): dock Rook 1, launch it, hold back to SURFACE, dock again, ascend, reach orbit, redeploy to the surface (`tools/e2e-dock-launch-orbit.cjs`); and in a real browser: ascend, the Orbital Command menu opens by itself, the launch button is enabled, confirming sends the drop, the battle view returns with 4 of 4 craft active (`tools/e2e-orbital-launch.cjs`). Note for testing: economic commands are limited to 3 per second per seat; the scripts retry gently.
- Tests: 134 pass, 0 fail, 0 skipped (includes the live-broker tests): launch rules and validation, repeated dock/launch cycles and checkpoint restore, the stale-lock handling.

## 2026-11-29 — Mini MMO v1 master build 12: cargo doors, charge slots, hangar colours, no old menu in the lobby
Owner report on build 11 (a 15-minute run on the owner's machine: median tick 29.6 ms, p95 40.1 ms, max 193 ms, 4 of 1,202 samples over 75 ms, proposal 40 KB): launches into the old menus sometimes; launch must need the cargo doors open with a popup; cannot launch others while one ship charges; charging should depend on components; doors closed to charge; stopping on door open without auto restart; hangar colours; descent blocked with components listed.
- Launch needs the cargo doors open. The server refuses a launch with the doors closed, and the HUD shows "Cargo doors not open. Open the bay first." (toast) instead of sending it.
- Charging needs the doors closed: switching it on with the doors open is refused (HUD: "Close the cargo doors to charge."); opening the doors stops all charging; closing the doors does not restart it, the pilot switches it on again.
- Charge slots and rate are carrier properties: `chargeSlots` (how many ships charge at once, default 2) and `chargeRate` (rate multiplier, default 1) on the carrier's sortie state, shown in the frame and in the HUD ("1 on / 2 at a time"). Components will set them later; until then the defaults apply.
- "Cannot launch others while one is charging": the HUD's dock panel rebuilt itself every time a charging ship's energy changed, which swallowed clicks. The panel now updates numbers in place and only rebuilds when the set of ships, the doors or the slots change. Checked in a real browser with energy changing every 60 ms: five launch clicks, five launch commands.
- Orbital Hangar: hull condition and energy meters are red at 25% or less, yellow below 60%, green otherwise (new `lvl` helper in the page; energy meter added to the ship overview).
- Descent page shows why launching is held (for example outstanding component listings); the server already refuses to descend while components are listed for sale.
- The old menu shell is removed from the lobby (plain lobby form). The in-game menu button no longer falls back to the old title menu in a drop. If you still see an old menu somewhere, tell me where.
- Tests: 136 pass, 0 fail, 0 skipped (live broker included); `tools/e2e-dock-launch-orbit.cjs` now also checks that launch is refused with the doors closed.

## 2026-11-29 — Mini MMO v1 master build 13: orbital garage (recharge and repair for credits), hangar door glow, hangar types
- Orbital garage (first slice of the garage). In orbit a pilot can recharge and repair ships for credits: recharge restores energy to full (a dropship's battery too), repair restores a ship's weak points (only the dropship has any today; Rooks have nothing to repair yet). Price is a flat $5 per service per ship, only charged when the ship needs it ("both" = $10 when both are needed); the price rule comes later. Commands: `garageService` {unit, kind: recharge|repair|both, all: true for the dropship and its ships}, economic like the other orbital orders.
- How it stays safe (spec 7.3): the worker only records an order; the conductor turns it into a `service` effect; the cargo store takes the credits and marks "service owed" on the ship's hold in ONE commit (it never fails the tick: no credits or a marker already present means it simply does not apply); the owning worker applies the service from the committed marker (sets energy and weak points to full, so repeating changes nothing) and reports an acknowledgement; a `serviceAck` effect then clears the marker. Crash anywhere: the marker is either not there (nothing owed) or there (applied once, then cleared); credits are never taken twice, and a service is never given unpaid. New effect kinds are in `circular/protocol.js`, `cargo-store.js`, `mining.js` (worker side `applyServices`, effects), `sortie.js` (orders, `garageNeed`, `RULES.garage`).
- Frames carry `energy` and `hull` (percent from weak points) per ship. The Orbital Command Hangar page shows real hull and energy (colours red/yellow/green), "Repair estimate" and "Recharge estimate", buttons Repair, Recharge, and Recharge all, Repair all, Both (with the total), connected to the new commands. Credits are checked by the server; the page only shows estimates.
- Hangar door glow: in the battle view a solid glowing rectangle sits at the dropship's rear opening, at the place where the docking rule applies. Closed: small amber. Open: it grows to a large cyan rectangle and holds its shape. In the Hangar page's layout grid the same door glow shows the carrier's door state (`doorOpen` from the server).
- Hangar types: six distinct shapes (small, medium, large, small miner, medium miner, large miner), each with its own footprint and door width; miner hangars are 1.5 times the matching fighter hangar. Shown in Hangar > "Hangar types" with door closed and open. Three miner hull outlines (small, medium, large) are added to the ship renderer and are used when a ship's manifest role is `miner` with a size; no such ship is in the roster yet, so you will not see them in a game until miners exist.
- Checked: 142 tests pass, 0 fail, 0 skipped (live broker included): new `circular/garage.test.js` covers orders and pricing, paid recharge with the real cargo store and workers (wallet 12 to 7, energy restored, marker cleared, no second charge), lost receipt then recovery (charged once, service still applied), not enough credits (nothing charged or applied, tick not rejected), and the worker-side repair. Live (real broker, `tools/e2e-garage.cjs`): the refusal path with no credits, and the game continues. The live PAID path needs credits, and a new world has none until you sell crystals, so please try it by hand: sell some crystals in orbit, then press Recharge in the Hangar. Browser checks: door glow open and closed, Hangar page door overlay, the six-type dialog.

## 2026-11-29 — Mini MMO v1 master build 14: Component Bible v0 (data-driven component framework, art pack V2, workbench)
Owner brief: use the supplied component art pack (rarity as alpha masks, PNGs to follow); make everything modular and scalable with levels in between, no hard-coded limits until playtests; use the component design bible with open-ended decisions (add-ons above, below and between, pros, cons and interactions editable); create missing graphics and descriptions; remember that medium ships are 4 to 6 times bigger than small ones, so do a rough pass on larger bays and components, corridors, hatches and bulkheads.
- New shared framework `prototypes/shared/components/` (plain data plus small code; no game behaviour changed): `scale.js` (open-ended rarity and size scales: any rank resolves, colour blended between levels, darker below and lighter above the ends), `catalogue.js` (layered packs merged in order, entries replaced, merged with `$merge` or removed with `$remove`, validation that reports and never limits), `layout.js` (placement, adjacency pros and cons by side relative to a part's facing, interior access with clearance, directional internal damage), `art.js` (rarity-tinted layered icons, alpha-PNG masks when present), `data/*.pack.json` (starter packs: scales and 12 interaction rules, 97 part types, 42 interior tiles, 6 hangars, 147 descriptions, art settings).
- Rarity: Common to Legendary at ranks 0 to 4 (colours from the art pack); any rank in between (2.5 gives "Rare +0.5") and beyond works; a pack can add levels anywhere. Size: Small, Medium, Large, each about 5 times the area of the one below (the 4 to 6 range is a validator warning, not a limit); in-between and further sizes work. Stats scale by area (hp, mass, capacity, thrust), length (range) or not at all.
- Rough sizing pass: footprints for the whole catalogue at the smallest class (scaled keeping their shape), six hangar shapes whose area follows the size scale (small 2, medium 10, large 50 cells; miners 3, 15, 75 = 1.5 times the fighter hangar), corridor, service passage, crawlspace, EVA and cargo hatch clearances that grow with ship size, five actor sizes (drone to large mech), bulkhead doors open and closed. Tables in `docs/SHIP_COMPONENT_BIBLE_V0_2026-11-29.md`.
- Art: the V2 pack (137 assets, four layers each) is in `assets/components/`, plus 10 new graphics in the same style in `assets/components/ext/`: six hangars, repair bay, recharge bay, crystal converter, crystal separator. Your alpha PNG rarity masks: drop them in `assets/components/rarity-alpha-png/<id>.png` and list the ids in the art pack's `pngIds` (or set `pngAll`); they are used instead of the SVG masks.
- Workbench: open `/components.html` in the running game: Catalogue (every part with its tinted art, description, cells and stats at any rarity and size rank), Scales, Hangars, Interaction lab (edit a layout in JSON, see each part's pros and cons, and a directional damage test), Packs (paste an add-on pack and see it applied, with validation).
- Server: read-only routes `/assets/components/*` and `/shared/components/*` (known file types only; path escapes and test files refused); `/components.html`.
- Not built (listed in the Bible): wiring into combat (charge slots and rate from components, engine effects), saving layouts, hidden-layout filtering, the Hangar page reading the catalogue, balance numbers, power, heat and flow rules.
- Tests: 14 new in `components.test.js` (`npm run test:components`), 1 new server test; generators in `tools/build-component-packs.py`, `build-component-art-ext.py`, `build-component-descriptions.py`.

## 2026-11-29 — Mini MMO v1 master build 15: component-driven charging, hangar gallery reads the catalogue
Owner: yes to wiring component-driven stats (charge slots and rate) and to the Hangar page reading the catalogue; keep it editable, dynamic, with no hard limits and scalable.
- Charging now comes from components. A carrier's layout (a list of installed components on a grid) decides how many ships can charge at once (every recharge bay gives its `chargeSlots`) and how fast (each bay's `chargeRate`, after neighbour pros and cons such as a capacitor or radiator beside it, and the part's rarity). No bay means no charging. The default carrier has the data starter layout (`dropship-starter`: one recharge bay and a battery), which gives 2 slots at rate 1, the same as before. Nothing caps the numbers: twelve bays give 24 slots.
- Where it is edited: the starter layout and all bay stats are in the component packs (`prototypes/shared/components/data/core-loadouts.pack.json`, `core-types.pack.json`, `core-scales.pack.json`); a later pack can replace any of it; a world can give a carrier its own layout with `settings.loadouts` ({default: layout} or {<ship id>: layout}). Computed once at world start and saved in the checkpoint; the frame and the HUD still show `chargeSlots` and `chargeRate` ("1 on / 2 at a time").
- Two new interaction rules: a capacitor beside a recharge bay raises its charge rate (15%, more with rarity), a radiator beside it a little (5%).
- The Orbital Command "Hangar types" gallery now reads the hangars from the component catalogue (sizes follow the size scale; editable packs), with the old built-in copy only as a fallback when the catalogue cannot be reached.
- `catalogue.loadout(id)` and a `loadouts` list in packs; `sortie.capabilities(layout, catalogue)`.
- Tests: 5 new in `sortie-service.test.js` (starter, own layouts, no ceiling, rarity and neighbours, checkpoint, pack edit, real coordinator with `settings.loadouts`), 1 in `components.test.js`.

## 2026-12-12 — Build 81: fault injection and HB 10.4 checks 5, 8, 9, 10, 11 (step 4B)
**No fresh data folder needed.** No game, spine, conductor, worker or coordinator file changed; the harness only starts what step 3 already has. Test tool, never shipped. New in `prototypes/harness/`: `fault-injector.js`, `fence.js`, `services.js`, `faults.test.js`, `scenarios.test.js`; changed: `virtual-worker.js`, `stub-sim.js`, `auditor.js`, `world.js`, `scenarios.js`, `runner.js`, `traffic.js`, `harness.test.js`; plus `shared/setting-defaults.js` and `02-combat/setting-defaults.test.js`.
- **`fault-injector.js` [OURS - gap-fill: HB 10.1 lists the faults, nothing more]:** per-subject delay, jitter and loss from `test.fault.rules` (`prefix=delayMs/jitterMs/loss`), seeded by `test.seed`, so a run repeats. Delay holds a publish back (JetStream publishes too); loss is decided at a worker's receiver (a core message that never got there), so the auditor still sees what was published. Slow workers (`slowHooks`) and worker kills at the four points of HB 10.1: before apply, mid-calculate, after the slice publish before the ack, after the ack (`killHooks`). Whole-world faults are in `world.js`: kill the real conductor or coordinator (`stop()`, the standby takes the lease), pause and resume a worker (a zombie), kill a copy of a gated service (`service-skeleton.js` `freeze()`), restart a worker as a new incarnation. **NATS restart is not built** (it would be a separate scenario refused without `--owner-approved`; owner decision).
- **Hit claims and fencing (virtual worker, stub sim):** claims carry a unique id, a tick and the slot they came from. About half cross slots (`test.crossShardFireShare`). A claim is applied once, by the owner, at the next tick; a new owner applies the claims from its loaded section's tick up to n-1 (HB 5.2 "Resume"), skipping ids already applied. Slices are stored raw and judged when used: a slice, recovery message or claim of a worker the newest map lists as `fenced`, above its `lastGoodTick`, is ignored (`fence.js`). A missing slice's claims are read from the recovery stream. A worker that dies at a kill point stops everything like a crash and tells the bus.
- **New checks (auditor reads the bus, not what a worker says):** **#5** crash takeover: the moved slots are in a valid slice of the new owner within `test.takeoverResumeTicks` of detection, and the world loses at most `test.takeoverSlowTicks` ticks of wall time (`test.timingToleranceTicks` slack). **#8** hit claims: per ship, the damage the slices carry must lie between what the valid claims on the bus owe by their deadline and what is due at the last tick: a lost claim, a claim applied twice, or a claim of a fenced slice FAILs and names the ship. **#9** zombie: frames of a stub egress consumer and the workers' used-slice reports are read from the bus; any use of a slice above a fenced worker's `lastGoodTick` after the fence took effect FAILs. **#10** nothing lasting from an unconfirmed tick: a stub lasting-effects log (wrecks, custody moves, journal entries; `value.<kind>`) holds each effect until the conductor's `lastGoodTick` reaches its tick; the auditor reads `value.>` and FAILs an entry above `lastGoodTick`. **#11** gated copy loss: one of `test.pods` stub copies built on the real gated `createServiceCopy` is killed; the longest stretch of a tick must be at most `service.missTicksHandOut` (+ tolerance), the partitions must go to the other copy, and the next ticks must be normal. Checks 1 to 4 and 6 still run in every scenario and treat a crash takeover correctly (a dead worker's ships are frozen, not lost, until its slots resume; a planned move whose old or new owner died is judged as a crash). An empty run FAILs for lack of evidence; a check is `n/a` only when the scenario plans nothing it is about.
- **Review item H3 (build 80):** check 4 cross-checks the one-off and resupply counters the slices carry against what was accepted; check 6 reads the section size from the recovery message the bus carried and FAILs a worker that reports another size. `traffic.js` no longer has a hard-coded 2: `test.keepMinShips`.
- **Scenarios (18, `runner.js --list`):** steady, balance, drain, moveback ([OURS - gap-fill] planned move away and back, kept as a hand-off test) and the new kill-before-apply, kill-mid-calculate, kill-after-publish, kill-after-ack, slow-worker, zombie, conductor-kill (row F1), coordinator-kill (row F2), gated-copy-kill, delay-jitter-loss (row F5), orphan (row F3: a worker and the only target of one of its shards die, the coordinator places the shard), move-old-owner-dies, move-new-owner-dies, moveback-crash (row F4: after a crash takeover the dead worker returns warming then live and the REAL `coordinator.moveBack(shard)` gives a shard back). Rows F1 to F5 are **[OURS - gap-fill]**, not HB checks. Each plans about 13 s; `all` stays under `test.ownerApprovalOverMin`.
- **New settings (38):** `test.fault.*` (rules, delay, jitter, loss share, first tick, pause ticks), `test.crashDeadTicks` 3, `test.sliceWaitMs`, `test.claimKeepTicks`, evidence minimums (`test.minClaims`, `test.minClaimsAcross`, `test.minLasting`, `test.minZombieSlices`), the fight profile (`test.fight.shotsPerSecond` 20, `ammo`, `hull`), `test.check5/8/9/10/11.maxViolations`, `test.timingToleranceTicks`, `test.check11.*`, `test.pods`, `test.gatedType`, failover limits, `test.warmTicks`, `test.restartAfterTicks`, `test.moveBackMinTicks`, `test.orphanResumeMaxTicks`, `test.slowMs`, `test.slowTicks`, `test.keepMinShips`. All defaults other than those the brief names are [OURS - gap-fill].
- **Findings for the owner:** (1) step 3 builds no gated roster for the conductor and a service copy sends no ack of its own; the harness supplies both ([OURS]) and the world then stretches by about `deadTicks - 1` ticks, which at `test.crashDeadTicks` 3 is equal to `service.missTicksHandOut` 2, so check 11 passes only narrowly (it would FAIL at the harness default of 6 dead ticks). **At `test.crashDeadTicks` 6 check 11 FAILs by design until step 3 gives gated copies their own ack and roster; `test.timingToleranceTicks` was not widened.** (2) The virtual worker needs one consumer per slot: fine at 24 slots, not at 4,096. (3) The orphan placement time has no limit in HB 5.1; `test.orphanResumeMaxTicks` is ours.
- **Rules-review fixes (BUILD_81 findings):** I1 check 10 now computes good ticks from the acks on the bus (a tick is good only when every expected gated ack was carried) and FAILs an entry made by a fenced worker above its `lastGoodTick` in a tick that was never good (kill-after-publish with the lasting log ignoring the fence now FAILs, naming the entry, tick and worker; kill scenarios send lasting effects due in the kill tick); the arrival-order race is gone (comparison by the tick the commit carries). I2 check 9 has a worker-side break in kill-after-publish (workers ignore the fence) next to the egress break. I4 break tests assert exactly which checks fail (check 5 also names check 3 and check 9 also check 8, with the reason in a comment). The HB 3.3 / 7.7 point 1 fix: a worker that does not get the tick's map version no longer falls back to an older map; it runs no part of the tick and does not ack (the conductor's dead rule applies), with a test. `move-new-owner-dies` under 2 busy loops was run 20 times after the fix with no failure (before: 2 failures in about 20 runs). The runner prints the planned minutes; `all` is still refused over `test.ownerApprovalOverMin` without `--owner-approved`.
- **Tests:** `faults.test.js` (19: for each of #5, #8, #9, #10, #11 a passing run on the real spine and a break run, plus a worker-side fence break for #9, a second break for #10, the HB 3.3 map-version test, the fault injector and H3), `scenarios.test.js` (14: every other scenario passes), `harness.test.js` (13, test g updated) and `breaks.test.js` (10). Run each from `prototypes/harness` with NATS `-js` on 127.0.0.1:4222.

## 2026-12-12 — Build 80: hand-off test harness core (step 4A)
**No fresh data folder needed.** No game, spine, conductor, worker or coordinator file changed. New folder `prototypes/harness/`: `virtual-worker.js`, `stub-sim.js`, `map-view.js`, `auditor.js` (test only, never shipped), `traffic.js`, `world.js`, `scenarios.js`, `runner.js`, `harness.test.js`, `breaks.test.js`; new names in `shared/setting-defaults.js` (and the expected list in `02-combat/setting-defaults.test.js`). It is a test tool: it uses the step 3 spine unchanged (bus, streams, maps, conductor, coordinator, change packets, inputs store) on its own throw-away NATS prefix.
- **`virtual-worker.js`:** a stub worker on the spine bus that runs MassDrift's two-step tick. APPLY in the order hit claims, damage, kills, service change packets (each once by id at its `applyAtTick`), one-offs, inputs; CALCULATE (stub ships move by their latest input, stub projectiles at `test.shotsPerSecond`, a share `test.crossShardFireShare` of claims addressed to other slots); SWAP (slice to `combat.slice.<worker>`, recovery section per shard, ack only after the store when `recovery.ackAfterStore` is 1). It owns only the shards the map gives it; a moved slot is picked up at the tick boundary from the previous owner's recovery section plus the inputs store, and a slot it no longer owns is given up. Test-only break hooks (never set by the scenarios): keepSlot, holdSlot, dropShipAtLoad, dropInput, dropChange, applyChangeTwice, dropOneoff, padBytes.
- **`auditor.js`:** reads every slice and map and checks, per tick: #1 a planned move is in the old owner's slice at T-1 and the new owner's at T (longest gap), #2 no slot in two workers' slices and none simulated against the tick's map version, #3 ships in the slices equal admissions told minus removals, #4 every accepted change packet and one-off applied exactly once and every latest input applied, #6 bytes the new owner pulled per slot. A check with nothing to audit FAILS: no ships, packets, one-offs or inputs; a planned move that did not happen; no hand-off bytes for a planned move; fewer than `test.minAcrossMoves` (1) packets, one-offs or inputs due at a hand-off tick in a scenario that plans moves. Only checks 1 and 6 of a scenario that plans no move and saw none (`steady`) print `n/a` (not a pass, not a failure, left out of the verdict).
- **`runner.js`:** `node prototypes/harness/runner.js [steady|balance|drain|moveback|all] [--set name=value] [--owner-approved] [--list]` starts the workers, the real conductor and coordinator and the auditor, runs the scenario and prints a PASS/FAIL table for checks 1, 2, 3, 4 and 6 of HB 10.4 with each threshold read from a setting. Exit 0 all PASS, 1 any FAIL or error, 2 no NATS. A run expected to exceed `test.ownerApprovalOverMin` (5) minutes is refused unless `--owner-approved`.
- **Scenarios:** steady (no moves); balance (the real coordinator `balance()` by reported slot time); drain (the real `drain()` to the warm spare); move-back **[OURS - gap-fill]** (a planned move away and back with `moveSlot`; the coordinator's own `moveBack` only exists after a crash takeover, build 81). Joins, leaves, packets, one-offs and inputs also arrive at the hand-off tick itself.
- **New settings (59):** `recovery.ackAfterStore` (ARC-078) and `test.*` (workers, slots, shards, tick and dead ticks, traffic rates, ship stats, thresholds `test.check1.maxGapTicks`, `test.check2/3/4.maxViolations`, `test.handoffMaxBytesPerSlot` 65536, `test.takeoverResumeTicks` 2 and `test.takeoverSlowTicks` 5 for build 81, `test.tickPctTail`, `test.minAcrossMoves`). A run with `test.settleTicks` below `test.auditDeadlineTicks` + `test.admitLeadTicks` is refused (the last packets could not be audited). `node tools/check-new-numbers.js` still passes (4151).
- **[OURS - gap-fill]:** the stub sim, one change/one-off/inputs consumer per slot (fine at 24 slots, not 4,096), one-offs acked on receipt and de-duplicated by applied ids, the synthetic balance load, the 30 ms test tick, the scenarios, all thresholds' default values except those the brief names.
- **Tests:** `harness.test.js` (13: one passing test per check plus n/a and no-evidence rules, settle refusal, report, command line, ackAfterStore, spine untouched) and `breaks.test.js` (10: a worker that holds a slot, keeps a slot it gave away, drops a ship, drops an input, applies a packet twice, drops a packet, drops one-offs, ignores the loaded applied state across a hand-off, writes an oversize section: each must be reported FAIL on the check it breaks, naming the worker). NATS tests skip with a message when no server answers.
- **How to run** (from `prototypes/harness`, NATS with `-js` on 127.0.0.1:4222): `node harness.test.js`, `node breaks.test.js`.

## 2026-12-12 — Build 79: service skeleton and worker health watcher (step 3F)
**No fresh data folder needed.** No fingerprinted file changed. New files in `prototypes/spine/`: `service-skeleton.js`, `health-watcher.js`, `fake-bus.js` (tests only), `service-skeleton.test.js`, `health-watcher.test.js`; new names in `shared/setting-defaults.js` (and the expected list in `02-combat/setting-defaults.test.js`). No worker, conductor, coordinator, gateway or admission code changed. The old code and all game code are untouched and still the default; nothing starts the new code yet.
- **`service-skeleton.js`:** the shared skeleton for every service type (WO 13n.2, HB 5.4 and 5.5, ARC-048). `createServiceCopy({ bus, type, copyId, queue: { stream, filter, handler } })`: a QUEUE type pulls from ONE durable consumer shared by all copies of the type (the durable's ack wait is `service.missTicksHandOut` x `tick.ms`, so JetStream itself gives a silent copy's held items to another copy at 2 missed ticks); each copy sends a health report `service.health.<type>.<copy>` after every conductor tick it hears (time per item, queue depth, share of the tick spent working, errors) and the coordinator heartbeat `coord.service.<type>.<copy>`. A GATED type (visibility, collision; from `tick.gatedRoles`) has no queue: it holds FIXED partitions by lease in key-value bucket `service_leases` (`visibility.partitions` 16, `collision.partitions` 8), renewed each tick, taken over by another copy with a higher epoch after `service.missTicksHandOut` missed ticks, shared evenly when a copy is added, handed back at once on a clean stop; the partition count and the key-to-partition rule never change with load.
- **`createServiceMonitor`:** judges every copy: 1 missed tick = hold (the copy keeps its work), 2 = hand-out, `service.silentRestartTicks` (40) = flag on `coord.flag.service.<copy>` (build 77's coordinator already stops that copy and starts a replacement); a type near a load limit (`service.loadLimit.queueDepth/tickShare/cpuShare`, held `service.loadSustainTicks` ticks) gets a REQUEST for another copy on `coord.request.service.<type>`; the Services-table row goes out on `health.service.<type>`. Cascade limits: `cascade.maxNewCopiesPerWindow` per type per `cascade.windowMs`, `cascade.coolDownTicks` between requests, `cascade.maxRestartShare` of a type flagged at once (one is always allowed), `copies.globalCap`, `placement.maxCopies` per type (a gated type: one copy per partition), and a back-off when all of a type's copies are late together (no flag, ask for a copy instead; holds flags back for one cool-down at most).
- **MISSED TICK [OURS - gap-fill, owner to confirm]:** services never ack ticks, so each copy sends one heartbeat (health report) per tick, stamped with the conductor's `combat.sync.tick` it heard. When tick N is heard a copy is owed reports up to N-1; a copy whose last report was for tick N-1-k has missed k ticks (`missedTicks()`; `service.reportEveryTicks` above 1 allows the ticks between reports).
- **`health-watcher.js`:** its own service; it only listens to `combat.sync.tick` and `combat.sync.ack.worker.>` and never publishes on the conductor's subjects or moves a shard. Per worker it keeps a rolling baseline (`health.baselineWindowTicks` 800 samples of ack time, the newest `health.windowTicks` 40 are the recent window; samples taken while the worker was already yellow or worse, or in the window before it turned yellow, are kept out of the baseline) and sets green / yellow / orange / red from median and slow tail against that baseline (`health.yellowRatio/orangeRatio/redRatio` 1.5 / 2 / 3), at least orange after `health.lateAckTicks` late acks in the window, red when `health.missedBeats` acks are missing. It publishes `health.worker.<id>`. On orange it sends ONE `coord.warnings` `{ workers: [...] }` (the coordinator's existing pre-copy subject: it raises the warm-spare count), and withdraws it after `health.clearTicks` of green. If ALL workers are slow together nobody is warned (that is load). If all are slow AND the validators' queue is deep (`health.ingestQueueDepth`) for `health.confirmTicks` ticks, it publishes `coord.hold.workers` (stop at `workers.max`) and `health.degrade` (step 1, rising every `health.degradeStepTicks` up to `health.degradeMaxStep`) as flags only; both end after `health.clearTicks`.
- **New settings (54):** `service.*` (missTicksHold, missTicksHandOut, silentRestartTicks, reportEveryTicks, beatMs, itemWindow, depthEveryTicks, concurrency, workingShare, itemTimeoutMs, pullWaitMs, maxDeliver, nakDelayMs, loadLimit.queueDepth/tickShare/cpuShare, loadSustainTicks, forgetTicks, summaryEveryTicks, leaseBucket, lease.maxMovesPerTick), `visibility.partitions`, `collision.partitions`, `cascade.*` (maxNewCopiesPerWindow, windowMs, maxRestartShare, coolDownTicks, backoffShare, backoffMinCopies), `copies.globalCap`, `workers.max`, `health.*` (baselineWindowTicks, windowTicks, minSamples, minBaselineMs, tailShare, tailFactor, yellowRatio, orangeRatio, redRatio, lateAckShare, lateAckTicks, missedBeats, clearTicks, publishEveryTicks, forgetTicks, allSlowShare, allSlowMinWorkers, ingestService, ingestQueueDepth, confirmTicks, degradeStepTicks, degradeMaxStep). Every number is a setting; `node tools/check-new-numbers.js` still passes (4151).
- **Rules-review fixes (same build):** S1 a copy now pulls ONE item per free slot (`service.concurrency` 1; the old `service.fetchBatch` prefetch is gone) and sends an in-progress ack (`working`, every `service.workingShare` of the ack wait, at most `service.itemTimeoutMs`) while it handles an item, so a slow healthy copy keeps its item and a silent or hung copy still loses it after 2 ticks; the one build-74 touch is `bus.js`: the consumer message wrapper gained `working()` (backward compatible, all bus tests re-run). S2 the lease cache ignores older revisions. S3 a stopping copy keeps sending `stopping` reports and the monitor does not flag it. S4 presence records of dead gated copies are pruned after `service.forgetTicks`. S5 the watcher marks the first slow samples bad afterwards, ignores duplicate acks and keeps every yellow-or-worse sample out of the baseline (new `health.minRecentShare` replaces the hidden 0.5). N3 `start()` waits for a pending `stop()`; N4 a failed `start()` cleans up. The header says the 2-tick hand-out is the ack-wait clock and the health report is a separate clock. New tests (n)-(q) and (h0)-(h1).
- **[OURS - gap-fill]:** everything above that MassDrift and the design docs do not give: the missed-tick definition, hand-out by ack wait, the partition lease records and presence keys, the request, hold and degrade subjects, the colour ratios, the ack-time signal measured on the watcher's own clock, the definition of ingest-bound, the back-off. Marked in the file headers.
- **Not built (needs an owner decision, see the build 79 report):** the coordinator does not read `coord.request.service.<type>`, `coord.hold.workers` or `health.degrade` yet; memory, GC, CPU, backlog and error signals of HB 6.4 (workers may not change, CR-10); the drain after `health.drainAfterTicks`.
- **How to run** (from `prototypes/spine`, NATS with `-js` on 127.0.0.1:4222; the NATS tests skip with a message otherwise): `node service-skeleton.test.js` (23 tests: 12 need no server), `node health-watcher.test.js` (14 tests: 11 need no server).

## 2026-12-12 — Build 78: connection gateways and admission (step 3E)
**No fresh data folder needed.** No fingerprinted file changed. New files in `prototypes/spine/`: `gateway.js`, `admission.js`, `memory-transport.js` (tests only), `gateway.test.js`, `admission.test.js`; new names in `shared/setting-defaults.js` (and the expected list in `02-combat/setting-defaults.test.js`). No worker, conductor, coordinator or validator code changed. The old gateway (`02-combat/gateway.js`) and all game code are untouched and still the default; nothing starts the new code yet. This is the CONNECTION gateway (SRT-003), not a drop gate.
- **`gateway.js`:** `createGateway({ bus, registry, transport, accounts, id, visibleTo?, nearby?, onPlayerChannel? })` runs as many copies; each serves at most `gateway.maxPlayersPerCopy` (300) clients, no seats. A full copy refuses the next connect with reason `full` (before authentication) and publishes `gateway.load.<copy>`; it also sends the coordinator's `coord.service.gateway.<copy>` heartbeat. Per client: login through `accounts.verify(token)`; INGRESS passes client messages to `publishRawInput` with a rising per-player `clientSeq` (starts from the clock, so a reconnect never repeats) and never validates; EGRESS subscribes to `combat.slice.<worker>` for the owners of the shards that hold its clients (shard map and slot map watched in KV; subscriptions follow `mapVersion`, the previous owner stays until `fromTick`), merges by ship id, filters per player (`visibleTo`; default = own slot plus an optional `nearby` hook) and sends whole-state frames at `gateway.frameHz`. Missing slice: the shard's last ships are repeated for up to `gateway.missingSliceHoldTicks` (3) ticks, then a `stale` marker; when slices resume after a gap or from a new owner, one `snap` flag per client (the one-tick flash, HB 8.3). A slice from a worker that is not the shard's owner (or previous owner before `fromTick`) is dropped. Weather is not in the gateway (SR #17); a test checks the require lines and the code. Per-player board, balance and notice messages are NOT in this build: `onPlayerChannel` is the documented hook (`player.<player>.>`).
- **Transport:** abstract (`transport.onConnect(handler)`, per-client `send`, `onMessage`, `onClose`, `close`). A real WebSocket transport is a later build; no websocket dependency was added. `memory-transport.js` is the in-memory stand-in for tests.
- **`admission.js`:** `createAdmission({ bus, registry, copyId, roster })`, run as copies sharing ONE durable consumer (`admission.durable`) on `svc.admission.join` (stream `svc_actions`, build 76). `validator.serviceRoutes` now includes `join:admission`, so a join from a player, an AI stand-in or a test bot is the same raw input `kind: join`. Per join: token bucket `admission.maxJoinsPerSec` (over the limit the request is nak-delayed, never dropped); a join record in KV `admission_joins` keyed by the request id (a replay reuses the first ship); `publishChange` `add ship` with id `add.<request id>` and `applyAtTick` = last tick heard + `admission.applyLeadTicks`; `roster.register(player, ship)` (injected stub); announcement `svc.admission.joined { player, ship, slot, shardOwner, ... }`. Ship ids by `admission.idScheme`: `prefix` (default; `<copy>-<start nonce>-<counter>`, no shared state) or `sequence` (JetStream KV counter, `admission.idBlock` at a time, compare-and-set with back-off).
- **New settings:** `gateway.maxPlayersPerCopy/frameHz/frameWindowMs/missingSliceHoldTicks/loadReportMs/authTimeoutMs`, `admission.maxJoinsPerSec/burst/rateWindowMs/idScheme/shipPrefix/idBlock/casAttempts/casBackoffMs/seqBucket/joinsBucket/joinsTtlMs/durable/fetchBatch/ackWaitMs/maxDeliver/nakDelayMs/applyLeadTicks/beatMs`. Every number is a setting; `node tools/check-new-numbers.js` still passes (4151).
- **[OURS - gap-fill]:** everything above that MassDrift and the design docs do not give: the slice body, frame format, hold counting by tick numbers, snap rule, subjects `gateway.load.*`, `admission.load.*`, `svc.admission.joined`, the join record, both id schemes, the clientSeq base. Marked in the file headers.
- **Compliance fixes:** the gateway clock also follows the conductor's tick start `combat.sync.tick` (read-only, [OURS - gap-fill]), so a total slice outage turns stale after the hold; a slice from a worker that owns none of the watched shards is dropped first and moves neither the clock nor a map read; `stop()` during `start()` abandons the start (no timers, watchers or subscriptions left); a replayed join resends the SAME change id with `applyAtTick` = max(stored, tick + `admission.applyLeadTicks`); admission `stop()` waits for every join in flight.
- **How to run** (from `prototypes/spine`, NATS with `-js` on 127.0.0.1:4222; the NATS tests skip with a message otherwise; 10 ms ticks, small settings): `node gateway.test.js` (11 tests, about 4 s), `node admission.test.js` (9 tests, about 25 s).

## 2026-12-12 — Build 77: new coordinator (step 3D)
**No fresh data folder needed.** No fingerprinted file changed. New files `spine/coordinator.js`, `spine/coordinator.test.js`; `spine/fake-worker.js` (tests only) gained an optional roster heartbeat and load report; `spine/maps.js` gained an optional `epoch` write option (backward compatible, build 74 and 75 tests unchanged); new names in `shared/setting-defaults.js`. The old coordinator (`02-combat/circular/coordinator.js`) and the old conductors are untouched and still the default; `conductor.js` is unchanged; nothing starts the new code yet.
- **One job (CR-2, frozen):** place shards and slots, start and stop service copies. It does not tick, validate, simulate, judge health or hold money, and imports only `maps.js` and the settings defaults (a test checks this). It is the only writer of placement; the conductor still only copies a takeover list and marks `orphaned`.
- **Copies and fencing:** any number of copies, one active placer holding a lease in key-value bucket `coordinator`, key `lease`, record `{ holder, epoch, renewedAt }`. A passive copy takes the lease by compare-and-set when it has not changed for `coordinator.leaseMs`; the epoch rises by one on every promotion. Every shard-map and slot-map write carries the epoch (`coordEpoch` on the record); maps.js refuses a write with a lower epoch (`STALE_EPOCH`). A new active copy first writes a "fence" version that stamps its epoch. The active copy stops writing by itself after `leaseMs / 2` without a renewal.
- **Placement:** first map from the live roster (`coord.worker.<id>` `{ id, host, cores, state }`; live, warming, draining, dead): spares set aside, the rest round-robin (or by measured shard load when known). Per-shard takeover lists (`placement.takeoverListLength`): live spares first, then least loaded, never the owner, one owner's shards spread over the survivors; rewritten whenever the roster or ownership changes. Orphaned shards go to a live worker (spare first, then least loaded) with `mapVersion` +1, or are reported `unplaceable` and retried.
- **Planned moves:** `moveSlot`, `drain`, `moveBack`, balance by `coord.load.<worker>` reports; each map write carries `fromTick` at least `placement.leadTicks` ahead and one version per move (a drain is cut into batches of `placement.maxSlotsPerMove` slots, one tick apart). Move-back only after both `moveBack.minTicks` (150) and `moveBack.minMs` (60,000) and when the first worker is live again; a promoted spare keeps what it took. Live single ships never move.
- **Service copies:** `placement.<service>.{hosts, cores, copies}` drive an injected launcher `{ start(service, copyId, host), stop(copyId) }`; copies are kept at `copies`, a stopped copy is restarted (limit `placement.restartMaxPerMin` per `placement.restartWindowMs`), never above `placement.maxCopies`; `upgrade(service)` starts one new copy, waits until it reports live (`coord.service.<service>.<copy>`), stops the old one, then the next. Warm spares: `spares.count` 1, `spares.max`, `spares.perWarning`, and `desiredSpares(warnings)`.
- **Review fixes (compliance):** the coordinator does not judge health (the health watcher of build 79 does). A stale worker heartbeat only means "not a placement target"; a service copy is stopped and replaced only when it reports itself `stopped` or `draining` on `coord.service.<svc>.<copy>` or a flag arrives on `coord.flag.service.<copy>` [OURS - gap-fill]; silence stops nothing (`placement.copyStartGraceMs` removed, `copyStaleMs` is only the promotion wait). `stop()` during a promotion abandons it (no stopped copy stays active and renewing). The two `/ 2` thresholds are settings `coordinator.writeStopShare` and `balance.moveMaxGapShare` (0.5, same behaviour).
- **New settings** (also in `02-combat/setting-defaults.test.js`): `coordinator.leaseMs/writeStopShare/leaseBucket/leaseKey/renewMs/reconcileMs/debounceMs/casAttempts`, `placement.takeoverListLength/takeoverBy/leadTicks/minWorkers/workerStaleMs/loadStaleMs/maxSlotsPerMove`, `spares.count/max/perWarning/promote`, `moveBack.minTicks/minMs/auto`, `balance.enabled/highShare/windowTicks/minGapShare/moveMaxGapShare`, `placement.services`, `placement.<validator|gateway|admission|visibility|collision>.hosts/cores/copies`, `placement.maxCopies/restartMaxPerMin/restartWindowMs/copyStaleMs/upgradeTimeoutMs`.
- **[OURS - gap-fill]:** lease record and epoch fence, roster rules, spare choice, takeover spreading and the `coord.*` subjects, orphan placement, balance rule, move-back rules, the service copy rules. Marked in the file header.
- **How to run** (from `prototypes/spine`, NATS with `-js` on 127.0.0.1:4222; NATS tests skip with a message otherwise): `node coordinator.test.js` (21 tests, about 14 s). New-numbers check unchanged (4151).

## 2026-12-12 — Build 76: inputs, validators and change packets (step 3C)
**No fresh data folder needed.** No fingerprinted file changed. New files in `prototypes/spine/`: `inputs.js`, `changes.js`, `route.js`, `inputs.test.js`, `changes.test.js`; `bus.js` gained optional consumer settings (below); new names in `shared/setting-defaults.js`. The old game is untouched and still the default; nothing starts the new code yet (no worker, conductor, coordinator or gateway code here).
- **`inputs.js`, ingress path:** `publishRawInput(bus, { player, ship?, kind, payload, clientSeq })` publishes to `raw_inputs` with msgId `in.<player>.<clientSeq>` (a resend dedups). `createValidator({ bus, registry, checks, owns, readSlice, now })` runs a stateless pull consumer: copies share ONE durable consumer (`validator.durable`), each input goes to one copy. Ordered pre-checks from `validator.checks` (default `schema, size, rate, ownership`; also `range`; extra checks and a `readSlice(slot)` hook can be injected). Accepted: continuous controls -> inputs store key `<slotId>.<shipId>` (latest clientSeq wins, compare-and-set); one-offs -> `inputs.oneoff.<slot>` (id `oo.<player>.<clientSeq>`); service actions -> `svc.<service>.<action>`; rejected -> `anticheat.rejected` with the reason. Every outcome is acked only after its downstream write; a crash before the ack replays the input and the repeat is harmless (msgId dedup, or the clientSeq compare). `readInput(kv, slot, ship)` returns `{ value, rev }`.
- **`changes.js`, change packets:** `publishChange(bus, { slot, ship, applyAtTick, change, id })` to `change.<slot>`, refuses without an id, msgId = id. `createChangeCore` (pure) and `createChangeReader({ bus, slots, owner, start?, appliedState? })`: a durable consumer per owner filtered to only its slots; `takeDue(tick)` returns packets with `applyAtTick <= tick` ordered by applyAtTick, source, seq, id; late packets are applied on arrival and counted (`lateness()`); an applied-id set bounded by `changes.appliedMemoryTicks` stops repeats; `appliedState()` goes in the recovery slice and is passed to the next owner. Guarantee for the step 4 harness: exactly once within a reader, and across a takeover only if the loaded applied state is passed (a fresh state re-applies what the old owner had applied); see the header of `changes.js`.
- **`bus.js`** (build 74 file, backward compatible): `consumer()` accepts `filters`, `ackWaitMs`, `startSeq`, `startTimeMs`; `consume(handler, { maxMessages })`.
- **New settings** (also in `02-combat/setting-defaults.test.js`): `validator.checks`, `.durable`, `.maxInputsPerSec` 40, `.burst` 20, `.rateWindowMs`, `.rateMaxPlayers`, `.maxPayloadBytes` 2048, `.controlMax`, `.fetchBatch` 64, `.ackWaitMs` 5000, `.maxDeliver`, `.nakDelayMs`, `.casAttempts`, `.kinds.continuous`, `.kinds.oneoff`, `.serviceRoutes`; `svcActions.maxAgeTicks`; `anticheat.maxAgeMs`, `anticheat.maxMsgs`; `changes.appliedMemoryTicks` 64, `changes.fetchBatch`, `changes.ackWaitMs`. All scope `restart`.
- **[OURS - gap-fill]:** the raw-input envelope, the per-copy rate buckets, the service-action stream and `svc.<service>.<action>` names, the anti-cheat stream, the kind lists and service routes, the applied-set rule and the packet order (source, seq, id). Marked in the file headers.
- **How to run** (from `prototypes/spine`, NATS with `-js` on 127.0.0.1:4222; NATS tests skip with a message otherwise): `node inputs.test.js` (7 tests) and `node changes.test.js` (7 tests, 3 need no server). New-numbers check unchanged (4151).

## 2026-12-12 — Build 75: new conductor (step 3B)
**No fresh data folder needed.** No fingerprinted file changed. New files `spine/conductor.js`, `spine/fake-worker.js` (tests only), `spine/conductor.test.js`, and new names in `shared/setting-defaults.js`. The old conductors (`play-shard-conductor.js`, `massdrift-conductor.js`, `live-shard-conductor.js`, `circular/coordinator.js`) are untouched and still the default; nothing starts the new one yet.
- **The conductor does ONE job, nothing else (CR-1, frozen):** start each tick, collect the tick-gated acks, copy a dead worker's shards from the takeover list. Plus a passive standby (X-01). It places nothing, starts nothing, computes no takeover list, judges no health, knows no game code (it imports only `spine/maps.js`; a test checks this).
- **Tick start** on `combat.sync.tick`: envelope `{ id: 'tick-<n>', source, tick: n, body: { tick, mapVersion, lastGoodTick } }` every `tick.ms`, planned from the planned start time (no drift); a late tick moves the plan to "now" (no catch-up, MD). `mapVersion` is the newest shard-map version whose `fromTick` is at or before the tick, taken from a key-value watch, not a read inside the tick.
- **Acks** on `combat.sync.ack.<role>.<member>` (one wildcard `combat.sync.ack.>`), only for `tick.gatedRoles`. Workers are expected from the shard map (live, warming, draining, or owning shards, and not fenced); other roles from a roster passed in. Empty roles are not waited for. The next tick starts when every ack is in, or when the dead rule fires; ticks are never skipped.
- **lastGoodTick:** the latest tick for which every expected member acked. A tick closed by the dead rule is not good; the next fully acked tick becomes good and `lastGoodTick` jumps over it (HB 5.2).
- **Dead worker:** still silent `tick.ack.deadTicks` tick lengths after a tick start. Its shards are copied from `takeover[shard]` (first live entry) by one compare-and-set write with `expectRevision` (mapVersion +1, worker `fenced` with `lastGoodTick`, `prevOwner`/`handedAt`, `fromTick` = next tick). A stale revision: re-read and work out the move again from the new map (up to `conductor.casAttempts`), never overwrite. Every target dead: the shard gets `orphaned: true` and nothing else; the coordinator places it. The missed tick is not re-run.
- **Standby / lease:** the active conductor renews `{ holder, tick, lastGoodTick, renewedAt }` in key-value bucket `conductor` at every tick start (a rejected renewal means it lost the lease and stops). A `role: 'standby'` conductor only listens to the tick start and the lease; after `conductor.leaseMs` without either it takes the lease by compare-and-set and carries on at last-seen tick + 1. `stop()` leaves the lease as it is (like a crash).
- **New settings:** `tick.ack.deadTicks` 3, `tick.gatedRoles` 'workers, collision, visibility', `tick.maxStretchTicks` 4 (alarm event only), `conductor.leaseMs` 375, `conductor.leaseBucket`, `conductor.leaseKey`, `conductor.casAttempts` 3. Also in `02-combat/setting-defaults.test.js`.
- **[OURS - gap-fill]:** ack subjects for roles other than workers and the `workers` -> `worker` token; the lease record and bucket; the worker roster rule; the rule that a dead-closed tick is skipped over by `lastGoodTick`; the dead rule measured in tick lengths of waiting.
- **How to run** (from `prototypes/spine`, NATS with `-js` on 127.0.0.1:4222; without one the NATS tests skip with a message): `node conductor.test.js` (7 tests: 50 clean ticks, dead worker takeover, all-dead orphaned, stale revision, late-but-alive worker, standby promotion, no game imports). Tick length in the tests is 10 ms, the setting's minimum. New-numbers check unchanged (4151).

## 2026-12-12 — Build 74: spine bus interface and streams (step 3A)
**No fresh data folder needed.** Nothing in the save fingerprint changed (`sim.js`, `data/combat-data.js`, `ship-store.js`, `circular/checkpoint.js`, `worker-runtime.js`, `deployment.js`, `mining.js`, `sortie.js` are untouched). Only new files plus new names in `shared/setting-defaults.js`. The old game, conductor and workers are unchanged and still the default; the spine is not started by anything yet.
- **New folder `prototypes/spine/`** (fresh code, [OURS - gap-fill] unless marked MD): `bus.js` (the bus interface, NATS the only implementation; it is the only file that imports `nats`), `streams.js`, `maps.js`, `hash.js` (FNV-1a), `testkit.js` (test set-up) and the tests.
- **`bus.js`**: `createSpineBus({ nc|bus, prefix, registry, source })` with `publish`, `subscribe(subject, handler, { queue })`, `request`, `ensureStream` (create or update, a no-op when nothing differs), `deleteStream`, `streamInfo`, `publishDurable(subject, msg, { msgId })` (JetStream publish with `Nats-Msg-Id`, a repeat comes back `duplicate: true`), `consumer(stream, { durable, filter, ack })` (pull consumer: `next`, `fetch`, `consume`; one durable name shared by copies = queue group), `kv(bucket, opts)` (`get/put/create/update(key, value, revision)/delete/keys/watch/destroy`, a stale revision raises `STALE_REVISION`). Subjects use the shared/bus-nats.js prefix rule with the new prefix `spine.prefix` (default `amann.spine`); stream and bucket names get the prefix with dots as underscores. Every message is the ARC-079 envelope `{ id, source, schema, tick, applyAtTick?, slot?, ship?, body }` (`envelope()`, `validateEnvelope()` rejects a missing id, source or schema).
- **Streams (`streams.js`, `ensureAll(bus)`, `deleteAll(bus)`)**, one per purpose: `raw_inputs` (`raw_inputs`), `inputs_oneoff` (`inputs.oneoff.<slotId>`), `combat_recovery` (`combat.recovery.<shardId>`, `max_msgs_per_subject` = `recovery.keepSlices` = 8), `changes` (`change.<slotId>`, max age `changes.maxAgeTicks` x `tick.ms`), `hot_log` (`value.<kind>`, dedup by id); key-value buckets `inputs` (key `<slotId>.<shipId>`) and `shardmap` (keys `shards`, `slots`). `streams.partitions` default 1; above 1 each stream becomes N streams `<name>_p<k>` with a `p<k>` subject token.
- **`maps.js`**: `slotOf(playerId)` = FNV-1a(playerId) mod `slots.count`; `shardOf(slotId)` = the slot map's moved entry, else `floor(slot / ceil(slots.count / shards.count))`; `getShardMap/setShardMap/getSlotMap/setSlotMap` by compare-and-set (`expectRevision` = the KV revision read; stale = `STALE_REVISION`, no write); `mapVersion` is the shards record's `version`, stored value plus 1 on every successful write; `initMaps(workerIds)` writes both records once, shards round-robin over the workers.
- **New settings** (`shared/setting-defaults.js`, also in `02-combat/setting-defaults.test.js`): `spine.prefix`, `streams.partitions`, `streams.storage`, `streams.retention`, `streams.replicas`, `streams.dedupWindowMs`, `rawInputs.maxAgeTicks`, `inputs.oneoff.maxAgeTicks`, `inputs.bucket`, `inputs.history`, `inputs.replicas`, `recovery.keepSlices`, `recovery.replicas`, `changes.maxAgeTicks`, `hotlog.maxAgeMs`, `hotlog.replicas`, `shardmap.bucket`, `shardmap.history`, `shardmap.replicas`, `slots.count`, `slots.hashOffset`, `slots.hashPrime`, `shards.count`. `slots.count` and the two hash settings are `newWorld` (changing them re-maps every player).
- **How to run the spine tests** (from `prototypes/spine`, with a NATS server started with `-js` on 127.0.0.1:4222; without one they skip with a message): `node bus.test.js && node streams.test.js && node maps.test.js` (or `node --test *.test.js`). Each run uses its own prefix and deletes every stream and bucket it made. New-numbers check unchanged (4151).

## 2026-12-11 — Build 73: id-keyed ship store, open-roster caps
**FRESH DATA FOLDER REQUIRED.** `sim.js`, `circular/checkpoint.js`, `worker-runtime.js`, `deployment.js`, `mining.js`, `sortie.js` and the new `ship-store.js` are in the save fingerprint, and a save now carries the sim's `teams`: a world saved by build 72 or older will not load (INCOMPATIBLE_CHECKPOINT). Run SET_DATA_FOLDER.bat and pick a NEW folder. Owner approval: step 2 plan, 2026-12-11 (CR-10 change inside the worker simulation).
- **New `02-combat/ship-store.js`** [OURS - gap-fill] (`AmannShipStore`; Node, browser, Web Worker; served at `/ship-store.js`, loaded by `combat.html` before `sim.js`). `ShipStore`: `add(ship[, slot])` (keeps a free whole-number id or hands out the next), `remove(id)`, `replace(id, ship)` (same id, same place), `get`, `has`, `size`, `nextId`, `ids()`, `values()`, `toArray()` (copy), `view()` (live), `dense()`, `reset(list)`, `truncate(n)` (screens only), `moveSlot(id, fromSlot, toSlot)`, `slotOf(id)`, `idsInSlot(slot)`. Iteration is insertion order, so a world that only adds ships walks them exactly as before. Ids never shift and are never reused. Also `shipOf(sim, id)` and `teamOfSeat(seat, teams)` / `seatsOfTeam`.
- **`sim.js`**: ships live in `sim.ships` (not saved: not enumerable); `sim.units` is now a getter for the store's live view and a setter that re-keys the store, so every reader and the checkpoint codec work unchanged. Every id lookup inside the sim goes through the store (`sim.ship(id)`), not `units[id]`. New `removeShip(id)` (lets go of seats, gun locks, cone entries, AI pick, steering shots; forces a full screen update) and `moveSlot`. Stress reinforcements and screen rebuilds replace a ship in place by id. Full snapshots carry `ids` plus `roster: true` only once ids stop being positions (after a removal); otherwise the wire format is unchanged.
- **Open-roster caps:** team = seat mod `roster.teams` (default 2 = the old `seat & 1`) in `sim.js` (seat checks, dealing, Fleet Battle slots, the distance-map gating now takes the nearest of every other team's map), `server.js`, `play-shard-conductor.js` / `-worker.js`, `circular/worker-runtime.js`, `deployment.js`, `sortie.js`. `server.js` sizes its `seated` table by the seat cap (it used `seats.max` even when `AMANN_MAX_SEATS` differed). Worker count: `circular/scale.js` defaults `AMANN_WORKERS` to `workers.count`; the checkpoint restore no longer demands exactly 2 workers; the coordinator's tick journal records every worker's input hash (it named `worker-0` and `worker-1` only, so 1 worker failed and a third worker's hash was not recorded); the play conductor merges events from every worker (was worker 1 only); the MassDrift and live-shard experiments read `workers.count` instead of a fixed 2. No new conductor or coordinator duties: they only read the setting.
- **New settings** (`shared/setting-defaults.js`, scope restart, read at start-up): `roster.teams` (2, min 2, max 64), `workers.count` (2, min 1, max 16).
- **Restore by id:** checkpoints already saved each ship with its id; restore re-keys the store from those ids. The coordinator and recorder roster checks compare ids with the manifest (were "id equals array position").
- **Still index-based on purpose:** `circular/slice-merge.js` and the play conductor's non-durable merge build the client frame by id position and assert ids are 0..n-1 (a removal would fail loudly, not silently; nothing removes ships in worker worlds yet, and step 3's slot move replaces this merge); `deployment.manifest` / `ownerFor` and `shardOwns` give ships and owners by id arithmetic (`id % workers`, `id / family size`) until slots arrive (step 3); the per-side combat state (`human`, money, build queue, AI budget, APM) stays two-sided, because the rules for a third side are not designed (design open); `shared/integration/combat-checkpoint.js` (local preview) rebuilds ships in order; the experiments' "ids are 0..n-1" checks; projectile pool slots (not ships).
- Tests: new `02-combat/ship-store.test.js` (8) and `02-combat/roster-caps.test.js` (6, plus 2 that need `CIRCULAR_NATS_SERVER`): teams 2 equals `seat & 1`, teams 3 deals seats round-robin, 12 seats, and 1, 2 and 3 workers each start a world, lose a worker, restore every worker at the last committed tick in a few ms and continue exactly like an uninterrupted run (fighters, and dropships with rooks); with a broker, `circular/distributed.test.js`'s real-process kill-and-replace test (now following `AMANN_WORKERS`) passes with 3 and 1 workers. `crew-leases.test.js`'s source check now looks for `team:teamOfSeat(seat,TEAMS)` instead of `team:seat&1`. Lookups accept an id as decimal text (`'7'`, as object keys are), like `units[id]` did. Checked against the build 72 `sim.js`: fixed-seed 300-tick runs (skirmish, carrier, stress, fleet, 4-seat skirmish, circular; seeds 7 and 4242; AI on and off; with and without commands) give identical state hashes, snapshots and deltas, and a 1,500-tick stress run with reinforcements matches.

## 2026-12-11 — Build 72: combat numbers move into data libraries
**FRESH DATA FOLDER REQUIRED.** `sim.js` is part of the save fingerprint, so a world saved by build 71 or older will not load: run SET_DATA_FOLDER.bat and pick a NEW folder.
- **New `02-combat/data/combat-data.js`** [OURS - gap-fill] (`AmannCombatData`, loads in Node and the browser, deep-frozen, no logic): the 68 tunables (value, min, max, tooltip, same order), the ship class table (every number of the 9 classes), the missile / rocket / torpedo ordnance numbers, the lock-grade tables and the icon sizes. One file rather than separate weapon and ship files: a ship row carries its own gun columns and the tunables mix weapon and non-weapon keys in one display order. Each class row can later get a `components` list (ships will react from the parts inside them); none is invented now.
- **`sim.js`** reads the library like it reads `AMC` / `AMS` (require in Node, global in the browser) and works on its own mutable copies (`TUNABLES`, `CLASSES`, `GRADE_*`), so `tune` commands and every test that mutates them behave as before. Exports, TUNABLES shape and the simulation are unchanged: same work, same results.
- **No values changed, nothing locked or trimmed** (owner 2026-12-11: still beta testing). 05-extraction and 01-juggle keep their own tunable values (for example `momentumDrain` 0.0275 / 0.055 / 0.065); there is no canonical set. Only 02-combat was touched.
- `server.js` serves `/data/combat-data.js`; `combat.html` loads it before `sim.js`. Workers, conductor, coordinator and gateway require `sim.js` and need nothing else.
- **New-numbers check:** `tools/check-new-numbers.js` now skips `.js` files inside a `data/` folder (data packs, like the JSON packs). Total 4443 down to 4151 (`sim.js` 529 down to 237). Baseline rewritten.
- Tests: new `02-combat/combat-data.test.js` (5). Checked against the build 71 `sim.js`: TUNABLES, CLASSES, SONGS and the class lists deep-equal; fixed-seed 300-tick runs (skirmish, carrier, stress, fleet; seeds 7 and 4242) give identical unit-state hashes.

## 2026-12-11 — Build 71: client weather smoothing
**No fresh data folder needed.** `sim.js`, `circular/checkpoint.js`, `worker-runtime.js`, `deployment.js`, `mining.js` and `sortie.js` (the save fingerprint) are untouched. Client only: no server, worker, conductor or coordinator change, and the server publishes exactly what it did before.
- **New `shared/wx/smooth-frames.js`** [OURS - gap-fill] (`WxSmooth`, loads in Node and the browser, pure maths): keeps the last two frames of a layer, each with a server timestamp, and draws at server time `now - delay` (delay = one step of the layer), so it blends previous to current and never extrapolates. Blend factor is clamped 0..1; values lerp, angle fields lerp the short way, discrete fields switch at 0.5; one frame is held; a gap above `weather.viewFrameExpiryMs` drops the older frame and holds the newer. Served at `/shared/wx/smooth-frames.js` and loaded by `combat.html` before `geo/view.js`.
- **`shared/wx/geo/view.js`** (the regional/middle frames the browser shades for local and middle weather) now feeds each arriving frame into the two-frame track and blends in `setTime()`. The server time offset is the frame's own `now` minus the client clock on arrival, the same estimate the `wx-rad` maps use (`serverNow - Date.now()`); no second clock.
- **New settings** (`live`): `weather.smooth.enabled` 1 (0 = old behaviour, each frame shown as it arrives), `weather.smoothDelayMs` 0 (0 = one step: middle `weather.regionStepMs` 750; a local layer would use `weather.localStepMs` 350). The browser reads the defaults.
- Not done: live planet weather on the globe stays in BO step 6. The client has no separate local-tile frame, so local and middle share the regional frame and its 750 ms step. Nothing deleted; `wxClient` interpolation and the old path stay.
- Tests: new `02-combat/weather-frame-smooth.test.js` (7); `setting-defaults.test.js` lists the two settings. New-numbers baseline unchanged (4443).
- **How to check by eye:** start the game, open `http://localhost:<port>/combat.html` in a battle with geo weather on (`weather.model` geo, a cloud/gas patch in view). Watch a storm edge for a few seconds: it should drift smoothly. Then set `weather.smooth.enabled` to 0 (it is read on page load in the browser, so reload) and the weather should step visibly every 0.75 s. Set it back to 1 to compare.

## 2026-12-11 — Build 70: weather rates are settings
**No fresh data folder needed.** `sim.js`, `circular/checkpoint.js`, `worker-runtime.js`, `deployment.js`, `mining.js` and `sortie.js` (the save fingerprint) are untouched.
- **New settings** in `shared/setting-defaults.js`, every default equal to the old value (no behaviour change): `weather.planetStepMs` 5000 (was `PLANET_MS`), `weather.regionStepMs` 750 (was the regional default; env `WX_REGION_MS` still overrides), `weather.localStepMs` 350 (env `WX_LOCAL_MS`), `weather.cooldownMs` 2800 (`COOLDOWN_MS`), `weather.blendWindowMs` 5000 (planet state blend span), `weather.viewFrameExpiryMs` 4000 and `weather.viewFrameExpiryMaxMs` 6000 (view frame expiry), `weather.publishMinMs` 1700 (visual republish floor), `weather.publishMaxTiles` 64 (was `BATCH`), `weather.stepMs` 11500 (planet-band step, independent of `tick.ms`). All are `live` except `weather.stepMs` and `weather.model` (`restart`).
- **Live clocks:** the geo planet, regional and local clocks in `shared/wx/geo/services.js` are now `setTimeout` chains that read their setting each time they re-arm, so a change applies on the next cycle. An env var or a `.timing` message still fixes a period. `geographic-weather-service.js` now starts its own registry and binds it, so the weather service sees admin changes. The old `PLANET_MS`, `REGION_MS`, `COOLDOWN_MS`, `BATCH` exports remain (as readers).
- **`weather.model`** is a real choice (`bandlab` default, `blobSky`, `stormLab`, `geo`; the registry rejects other values). `server.js` starts the Band Lab planet maps only for `bandlab`; `geographic-weather.js` turns the geo effect on for `geo`. Nothing is deleted (BO 2.6).
- Registry: an entry may carry `choices`. New `02-combat/weather-rates.test.js`. New-numbers baseline ratcheted down (4453 to 4443).
- Not done: `weather.stepMs` is read when the planet thread starts (restart); no `publish.maxHz` or byte limit exists in the code, so the publish settings are the republish floor and the tile batch size.

## 2026-12-11 — Build 69: settings registry on JetStream KV, new-numbers check
**THIS BUILD NEEDS A FRESH DATA FOLDER.** `sim.js` and `circular/sortie.js` changed (both are part of the save fingerprint in `circular/checkpoint.js`): the seat default and the sortie window now read settings. Behaviour at defaults is identical. Run SET_DATA_FOLDER.bat and pick a new folder.
- **New `prototypes/shared/settings-registry.js`** [OURS - gap-fill] (Node only): `createRegistry({ bus|nc, bucket='amann_settings', prefix, history=5, admin })` with `load()`, sync `get(name)` (plain Map lookup, falls back to the default, throws on an unknown name), admin-only `set(name, value, { admin:true })`, `reset`, `version`, `scope`, `onChange`, `list`, `close`, `destroy`. Value type and min/max are checked from `setting-defaults.js`. Backend A is a JetStream key-value bucket (history 5, a watch keeps every instance's cache live); backend B is an in-memory Map, used when no BUS is set. Records are `{ value, version, at, by }`.
- **`shared/setting-defaults.js`:** every entry now has `scope` (`live`, `restart`, `newWorld`) and optional `min`/`max`. New settings: `orbital.window.openMinutes` 20, `orbital.window.closedMinutes` 20, `drop.timerSeconds` 0 (defined only; nothing reads it yet, owner SRT-101/SRT-102), `tick.ms` 75 (defined; the loops still read their own env var), `seats.max` 8, `weather.model` `bandlab` (defined; selection comes in build 70). `AmannSettings.bind(registry)` makes `get()` ask the registry first; the browser never binds and keeps defaults.
- **Callers converted (no change at defaults):** `seats.max` in `circular/scale.js` (read at start-up), `sim.js` (seat default) and `server.js`; `orbital.window.openMinutes/closedMinutes` in `circular/sortie.js` (`RULES.windowSeconds/closedSeconds` are read as value x 60 when `windowOpen()` runs).
- **`server.js`:** admin command `{type:'settings', op:'get'|'set'|'reset'|'list', name, value}` (same admin lock as `tune`, answered by the gateway with a `settings` event; a `set` reports `applies: 'live'|'restart'|'newWorld'`), and read-only `GET /settings` (name, value, default, scope, version). With BUS set the registry is the JetStream bucket; otherwise in memory. `shared/bus-nats.js` exposes its connection as `bus.nc`. Nothing added to the conductor, coordinator or workers; other processes see a change only if they run their own registry on the same bucket.
- **New-numbers check:** `tools/check-new-numbers.js` + `tools/new-numbers-baseline.json` (4,453 literals in 119 files today). Fails only when a file has more numeric literals than its baseline count, or a new file has any; `--write-baseline` ratchets down, `--changed`, `--list FILE`. Test: `02-combat/new-numbers.test.js`.
- **Tests:** `02-combat/settings-registry.test.js` (memory backend, admin-only, unknown name, min/max, onChange, versions, JetStream two-instance watch and reload when NATS answers at 127.0.0.1:4222, server `settings` command and `GET /settings`); `setting-defaults.test.js` lists the six new names.

## 2026-12-11 — Build 68 part 2: differing numbers become named settings; weather lead 2; Dormant tier off; lock ring comment fixed
**THIS BUILD NEEDS A FRESH DATA FOLDER.** `sim.js` changed, and it is part of the save fingerprint. Run SET_DATA_FOLDER.bat and pick a new folder.
- **New `prototypes/shared/setting-defaults.js`** (Node, browser global `AmannSettings`, and Web Worker via `importScripts`; served at `/shared/setting-defaults.js`, loaded by `combat.html` before `sim.js`). `get(name)` returns the default and throws on an unknown name. Build 69 will put a live registry behind `get()`.
- **Every differing number is its own setting, default = the old value (no behaviour change):** `tick.ms.min/max.conductor` 50/400, `tick.ms.min/max.recorder` 10/1000, `heartbeat.staleMs.table` 3000, `heartbeat.staleMs.health` 3500, `worker.readyWait.recovery.ms` 5000, `.firstStart.ms` 7000, `.massdrift.ms` 12000, `.live.ms` 12000, `.pollMs` 100, `tick.phaseTimeoutMs.tickConfig` 2000, `.tickConfigFirst` 30000, `.playShard` 5000, `.massdrift` 12000, `.live` 12000, `ship.costFallback.fleetDraft` 600, `.salvage` 400, `lock.ringOffset` 8.5. `planet.seed` 42 and `sim.seed` 4242 are documented only (different jobs).
- **Owner-approved changes:** `weather.leadSteps` is 2 for planet weather too (WX-102; it was 1). `gate.dormantEnabled` is 0: far ships are Reduced instead of Dormant (CMB-103; code kept, marked LEGACY). Lock ring stays 8.5; the stale "7" comment is fixed and a note says the ring should later come from each ship's hull radius (CMB-104). The `gateDormantDist` tooltip no longer says "every 4th tick".
- New test `02-combat/setting-defaults.test.js`. Case list updated in `docs/BUILD_68_OWNER_CASES_2026-12-11.md`.

## 2026-12-11 — Build 68: one value, one source
**THIS BUILD NEEDS A FRESH DATA FOLDER.** `sim.js` changed (it reads `shared/constants.js`), and it is part of the save fingerprint. Run SET_DATA_FOLDER.bat and pick a new folder.
- **No behaviour change.** Every value is the same as before; only where it lives changed.
- **New `prototypes/shared/constants.js`** (works in Node and as the browser global `AmannConst`; served at `/shared/constants.js`, loaded by `combat.html` before `sim.js`). It holds: `WX_PER_TICK` 3, `HEARTBEAT_MS` 1000, `BUS_URL` `nats://localhost:4222`, `CARGO_PARTITION` `cargo-1`, `TOKEN_MIN_BYTES` 32, `RPC_TIMEOUT_MS` 2000, `FLEET_DEPLOY_SEC` 20, `SEAT_LIMIT_DEFAULT` 8.
- Every copy of those values in `server.js`, `sim.js`, `combat.html`, the conductors, workers and services, `circular/*`, `bus-nats.js` and the inventory service now reads the shared file. `AMANN_MAX_SEATS` and `BUS` still override.
- **Test fix:** the admin test in `server.test.js` used 0.5, which is already the game speed default, so it proved nothing. It now uses 1.5. `weather-smooth.test.js` matches the new wording of the weather clock line.
- **Cases with different values were left alone** and are listed for the owner in `docs/BUILD_68_OWNER_CASES_2026-12-11.md`.

## 2026-12-11 — Build 67: fix first (build order step 1)
**THIS BUILD NEEDS A FRESH DATA FOLDER.** `sim.js` changed, and it is part of the save fingerprint, so a world saved by build 66 or older will not load (`INCOMPATIBLE_CHECKPOINT`). Run SET_DATA_FOLDER.bat and pick a new folder.
- **Server controls are admin-only.** Restart, tune, speed, pause and AI on/off are accepted only from an admin. Setting `AMANN_ADMIN`: `local` (default: only a browser on the game host itself), `token` (`AMANN_ADMIN_TOKEN`, sent as `?admin=` on `/events` or the `X-Amann-Admin` header) or `open` (anyone, the old behaviour). The load page's `/perf-cmd` needs admin too. Unknown commands are no longer forwarded to the control channel. The battle screen is told whether it is admin and does not send those commands otherwise.
- **The value queue never drops value.** When it is full (`AMANN_VALUE_QUEUE_MAX`, default 600 ticks) the tick waits for room instead of dropping the oldest item. Waits are counted (`valueWaits`, `valueWaitMs`).
- **AI fixes in `sim.js`:** a ship choosing a target no longer stops thinking when it meets a teammate or a dead ship, and crystal avoidance no longer stops at the first crystal behind it (`return` changed to `continue` in two loops).
- **Docs:** boarding Phase 1 in `STATIONS_IN_BATTLE_DESIGN_2026-12-07.md` and weather step 1 in `WEATHER_IN_THE_MMO_PLAN_2026-12-03.md` are marked superseded.
- New test in `server.test.js` (admin controls). Tests were not run in the cloud session, per the owner's instruction.

## 2026-12-08 — Build 66: the journal gets its own process; saving leaves the tick; service table; clock start-up fix

- **Journal process:** the journal now runs in its own process (`circular/journal-worker.js`), started and restarted by the conductor like the cargo store.
  - It owns `journal.sqlite` and answers only the conductor, epoch-fenced.
  - `AMANN_JOURNAL=inline` puts it back inside the conductor.
  - Player commands still go through the conductor. Step M2 moves command checking to validator processes.
- **Saving leaves the tick (`AMANN_SETTLE=point`):** each tick puts its money and mining work on a serial queue and carries on. A background loop computes and saves the queued items one at a time against the newest economy, so repeated events such as `deploy` apply once.
  - On a crash or shutdown, the queue and the waiting mining are dropped, never paid out (at most about a second).
  - New metrics: `valueQueue`, `valueQueueMaxAgeMs`, `value.effectsSeen` and `valueDropped`.
- **Service table:** every process sends a heartbeat on `circular.v1.service.<role>.<n>`: conductor, each worker, cargo, journal, recorder, gateway and weather.
  - `sim.perf` carries `services`, with a red MISSING row on the in-game panel when a heartbeat is more than 3 s old.
  - The export and the virtual players report carry the table and any missing roles.
- **Clock start-up fix:** the first clock tick after a start or recovery waits up to 30 s (`AMANN_ACK_FIRST_TIMEOUT_MS`). The likely cause of the 16-pilot clock failure was a first tick that took longer than 2 s, which restarted forever.
  - Clock timeouts and errors are now printed in the console and counted as `clockFailures`.
- **Checks:** builds 64 and 65's checks still pass. The new 11-second check covers:
  - the journal in its own process, with the same results as inline;
  - value conserved, and the economy equal to settle-every-tick;
  - repeated deploys applied once;
  - recovery dropping the queue;
  - a killed journal restarting;
  - the services table showing a stopped journal as missing;
  - a slow first clock tick passing.
- **Not yet run** with the real message system and separate processes. This is the first build with the journal as its own process, so your next run tests that.
- **Save files:** no save fingerprint file changed, so a build 63–65 data folder still loads.


## 2026-12-08 — Build 65: mining settles once a second; settling counted; gateway frames no longer wait

- **New setting `AMANN_SETTLE`:**
  - `point`, the default: mining amounts are added up in memory per hold and crystal, and saved to the cargo store once a second, on the restore-point tick.
  - `tick`: build 64's settle-every-tick.
  - Applies to both tick modes, conductor and clock.
- **Discrete events still settle on their own tick:** deploy, dock, loss, extract, unload, sell, parts and garage services. The mining tally is saved first when needed, so a rook that docks keeps its last ore.
- **Crashes and restarts:** the waiting tally is dropped, never paid out. Recovery rewinds ships to the newest restore point, so paying it would let the same ore be mined twice. At most about a second of mining is lost (owner decision 2026-12-08).
- **Settling is now counted:** `sim.perf` has `value: {settle, txPerSec, msPerTx, ticksWithValuePct, mineTallyMax, miningDropped}`. Virtual players reports carry it, and so do the in-game panel and its export.
- **Clock mode:**
  - The gateway builds the mining display itself as soon as a tick's slices are in. It no longer waits for the conductor's economy message, which should restore the client frame rate.
  - The conductor sends the economy to workers and gateways only when it changes.
- **Checks:**
  - Build 64's 40-tick check still passes with `AMANN_SETTLE=tick`.
  - New 60-tick check, both tick modes, in point mode:
    - value is conserved;
    - the economy at every restore point equals the settle-every-tick result;
    - a dock mid-second keeps its ore;
    - cargo saves fall from 35 to 13;
    - the gateway's frames match;
    - a crash drops the waiting tally and keeps value at 600.
- **Save files:** no save fingerprint file changed, so a build 63 or 64 data folder still loads.


## 2026-12-08 — Build 64 (M1): the conductor becomes a clock (MassDrift way, opt-in)

- New setting `AMANN_TICK`:
  - `conductor` is the default and is exactly the build 63 tick.
  - `clock` is the MassDrift way (docs/MASSDRIFT_ALIGNMENT_DESIGN_2026-12-07.md, section 7). It needs `AMANN_RECORDER=on`.
- **Clock mode, conductor:** it publishes `combat.sync.tick` (apply, then calculate) and waits for every worker's ack on `combat.sync.ack.worker.<w>`. It no longer builds or hashes worker inputs, merges frames, clones the frame, or publishes `state.full`.
- **Clock mode, workers:** each worker builds its own input from the other workers' slices of the previous tick (`combat.slice.<w>`). Workers swap applied owners directly (`combat.applied.<w>`), then publish their slice.
- **Clock mode, gateway:** it merges the slices itself (`circular/slice-merge.js`, the one copy of the merge) and attaches the economy from `combat.economy`.
- **Still in the conductor until later steps:**
  - command intake, until M2;
  - the value path, journal and cargo on value ticks, until M5;
  - recovery, which restores every worker from the recorder, until M4.
  - A missing or failed ack (`AMANN_ACK_TIMEOUT_MS`, default 2000) fails the tick and runs that recovery.
- **New performance keys** go in the existing `sim.perf`:
  - `clockApplyWaitMs`, `clockCalculateWaitMs`, `valueMs`, `recorderMs`;
  - `worker<w>ApplyMs`, `worker<w>CalculateMs`, `worker<w>SliceWaitMs`;
  - `tickMode`;
  - `gatewayMergeMs`, on the gateway's panel numbers.
- **New launchers:** `START_MINI_MMO_CLOCK.bat` and `START_VIRTUAL_PLAYERS_CLOCK.bat`.
  - The load ladder drives the tick in-process, so it always measures the conductor tick. Use virtual players to measure clock mode.
- **Checks:** in a 40-tick in-process run, the build 63 code, the new code in conductor mode and the new code in clock mode give identical frames and economy.
  - The recorder verified every restore point.
  - A silent worker was recovered with value conserved (600 = 600).
  - The real gateway's frames from slices equal its frames from `state.full`.
  - The same checks pass at 3 and 4 workers.
  - Not yet run on a real NATS server or with real gunfire.
- **Save files:** no save fingerprint file changed, so a build 63 data folder still loads.
- **Known limit:** `checkpoint.js` restore points still require exactly 2 workers. This is pre-existing and is a modular-rule item for later.


## 2026-12-07 — Build 63 (R3): the journal leaves the normal tick; crash restore from the recorder

- NEEDS A FRESH DATA FOLDER (the worker code is part of the save fingerprint).
- AMANN_RECORDER=on now means R3 (the default in START_MINI_MMO.bat and the test tools). AMANN_RECORDER=r2 gives build 62, shadow build 61, off no recorder.
- Workers save a checkpoint only on restore-point ticks (once a second, for the recorder), and no longer keep a per-tick copy for rollback.
- The conductor writes nothing to disk on a tick that moves no value: no journal records, no proposal, and no movement or combat commands (these are lost on a crash, as agreed). Durable (economic) commands are still saved when accepted and completed on their tick.
- Ticks that move value (mining, docking, deploying, losses, sales, parts, services) still run the full journal and cargo two-phase path, under the journal's own attempt numbers. With fighting Rooks this is still most ticks, because every tick of mining is a value transfer. Batching that into the ledger is R4.
- Crash restore: from the recorder's newest checked restore point (at most about a second old). Money and items are not rolled back: they are read from the cargo store, and every effect carries asset revisions. The recorder drops anything it recorded after the restore point when the new conductor starts (new authority epoch), so the input log never mixes two timelines. With no restore point yet, the round restarts from tick 0.
- The full checkpoint check, frame comparison included, runs on restore points about every 100 ticks (AMANN_FRAME_CHECK_EVERY), and always on recovery.
- Checked here, in-process: a mining round of 32 ticks (14 of them moving value), a simulated crash, a restore to restore point 30, and 25 more ticks. Mined value was kept, crystals plus holds stayed at exactly 600 throughout (no duplication), and the recorder kept checking with 0 failures. The r2 and off modes passed the same check. A 5-second load ladder at 72 ships on the Linux test machine: median tick 15.2 ms in R2, 7.0 ms in R3.
- Not checked here: the multi-process run (NATS) and the crash tests (step R5, to run with the owner).

## 2026-12-07 — Build 62 (R2): the conductor stops its per-tick checkpoint check

- AMANN_RECORDER=on (the new default in START_MINI_MMO.bat, tools\virtual-lan.cjs and tools\load-ladder.cjs). The recorder checks a restore point every second, so the conductor no longer restores and checks both workers' checkpoints every tick (about 25 ms at 72 ships). The full check, including the worker frame comparison, still runs every 100 ticks (AMANN_FRAME_CHECK_EVERY; 0 = never), and always on recovery before a checkpoint is used.
- Slim save: the per-tick proposal keeps only what recovery reads (world state, checkpoints, command ids, input hashes). The frame and the worker inputs are no longer written. In a small test it was 42% smaller.
- All modes: a tick's commands are marked done in one transaction (one disk sync) instead of one each. Build 61 runs showed this at 118 ms per tick, feeding on itself as ticks slowed.
- AMANN_RECORDER=shadow gives the build 61 behaviour, and off turns the recorder off.
- Save format unchanged: build 60 and 61 data folders work.
- Checked here, in-process: 30 ticks with orders; all commands marked done; a fresh coordinator recovered from the slim save to the same state (canonical compare) and kept stepping; the same in off mode.

## 2026-12-07 — Build 61 (R1): the recorder, in shadow mode

- New recorder service (`circular/recorder-worker.js`, store in `circular/recorder.js`, settings in `circular/recorder-config.js`). The conductor starts it like the cargo store. It is the first step of moving durability off the conductor (repo doc `docs/RECORDER_LEDGER_DESIGN_2026-12-07.md`).
- Restore points: once per second (AMANN_RECORDER_EVERY_TICKS, default 13 ticks at 75 ms), the newest 5 kept (AMANN_RECORDER_KEEP). Each worker sends its own checkpoint slice straight to the recorder; the conductor sends a small committed-tick record with the slice hashes. The recorder trusts a slice only if its hash matches, then runs the roster, deployment and projectile checks in its own process.
- Input log: every committed tick's player commands and input hashes are kept back to the oldest restore point (for replay later).
- Fencing: a tick record from an older authority epoch is refused.
- Shadow mode (START_MINI_MMO.bat sets AMANN_RECORDER=shadow): the old journal path still does everything, so this build is not faster yet. Nothing waits for the recorder, and the game keeps running if it stops; the conductor restarts it. Its numbers are in the performance export under `recorder`, and tools\virtual-lan.cjs prints them per step.
- Save format unchanged: a build 60 data folder still works.
- Checked here: an in-process run made, checked and pruned restore points, refused a forged slice and an old epoch. The multi-process path (NATS) was not run here (no Linux broker); the virtual-LAN run on Windows is its first real test.

## 2026-12-07 — Build 60: seats and workers are settings; virtual LAN players; load ladder
**THIS BUILD NEEDS A FRESH DATA FOLDER.** `sim.js`, `deployment.js` and `worker-runtime.js` changed, and they are part of the save fingerprint, so a world saved by build 59 or older will not load (`INCOMPATIBLE_CHECKPOINT`). Run SET_DATA_FOLDER.bat and pick a new folder.
- **Seats and workers are settings now (owner's HARD RULE: modular and scalable).** One file, `circular/scale.js`, reads both limits:
  - `AMANN_MAX_SEATS`: 2–256, default 8.
  - `AMANN_WORKERS`: 1–16, default 2. Only 2 has been run; any other value prints a warning and is an experiment.
- **Code that used the limits:**
  - the coordinator: seat checks, the per-worker loops, the checkpoint set, projectile slot ownership and the event merge;
  - the workers;
  - deployment: which worker owns a pilot's ships;
  - the sim: the per-seat `held` and `aim` arrays;
  - the conductor: the seat list, worker start-up and recovery, and the performance numbers;
  - the older non-durable worker;
  - the gateway: seat count and seat checks.

  The game's behaviour with the defaults is unchanged.
- **Virtual LAN players (`START_VIRTUAL_PLAYERS.bat`, `tools/virtual-lan.cjs`).**
  - **Steps:** 8 → 16 → 32 → 64 pilots by default.
  - **Each step:** starts its own throwaway game (port 8093, NATS 4433, a temporary folder), joins the pilots through the real lobby, plays for 60 s, then shuts it down and deletes it.
  - **Per-step report:** frames per second, KB/s and command times per pilot, plus the server's tick time and biggest stages for the same window (the first quarter, at most 10 s, is warm-up and not counted).
  - **Fail rule:** a step fails below 10 frames/s per pilot, or when the server's p95 tick goes over budget.
  - **Slow-network options:** `--lag`, `--jitter`, `--kbps` and `--reset-every` pass through.
- **`tools/sim-players.cjs`:**
  - up to 256 pilots;
  - a new default behaviour, `fight`: each command steers one of the pilot's own ships towards the nearest enemy, or aims at it, using the live frames (parsed only when a command is due, so 100+ pilots stay cheap);
  - `--behaviour random` keeps the old random commands.
- **Load ladder (`START_LOAD_TEST.bat`, `tools/load-ladder.cjs`).**
  - **What it runs:** the real coordinator, journal and workers in one process, with no network.
  - **Steps:** 8 → 16 → 32 → 64 → 112 pilots × 9 ships, up to 1,008 ships.
  - **Behaviours:** stationary, cruise or mixed. It stops at the first step whose p95 goes over budget (`--keep-going` runs the rest).
  - **Limits:** the workers run one after another in this tool, so their time adds up instead of overlapping as in the real game. The ships don't fight, because durable mode has no AI.
- **Checked here:**
  - syntax;
  - one 3-second ladder run with 2 and 12 pilots (12 was refused before this build);
  - one 6-second virtual LAN run with 2 and 10 pilots through the real lobby, on Linux.

  Test suites were not run (owner's choice).
- **Not done yet:** the browser screens still assume up to 8 players in places (the lobby and HUD lists). More than 8 real people at once is not supported by the screens yet; the virtual players don't use them.

## 2026-12-07 — Build 59: steady 13.3 ticks per second (tick pacing fix)
**No new data folder needed.** The build 58 world folder still loads; the save format did not change.
- **Problem (build 58 run):** a tick used only about 37 ms of its 75 ms, but the server still ran 12.4 ticks per second instead of 13.3. After each tick the conductor slept "75 ms minus the work". Windows timers wake late, and that lateness was never made up, so every tick took about 80 ms.
- **Fix (`play-shard-conductor.js` only):** ticks are now paced against a fixed timeline, one every 75 ms (divided by the speed setting). A tick that starts late is followed by a shorter sleep, so the average comes back to 75 ms. If the server falls more than 3 ticks behind (a pause, a recovery or a long stall), the timeline restarts instead of running a burst of back-to-back ticks. `PLAY_PACE_MAX_BEHIND` (0–20, default 3) changes that limit; 0 gives the old behaviour.
- Both the durable loop and the older non-durable loop use it. The database maintenance time is now covered automatically.
- **Checked here:** syntax, plus a few-second check of the pacing with simulated late timers: old 12.8 ticks/s, new 13.2 (13.33 over a long run). Test suites were not run (owner's choice).
- **What to look at in the next export:** `ticksPerSec` should be about 13.3, and `behind` should stay near 0.

## 2026-12-07 — Build 58: smaller checkpoints (only used projectile slots are saved); old launchers moved to `legacy\`
**THIS BUILD NEEDS A FRESH DATA FOLDER.** The checkpoint format changed (schema v3), so a world saved by build 57 or earlier will not load (`INCOMPATIBLE_CHECKPOINT`). Run SET_DATA_FOLDER.bat and pick a new folder.
- **Why:** build 57's timing showed that the projectile pool was about 95% of each checkpoint (1,024 slots, almost all empty) and about 85% of the restore time. Restoring two checkpoints every tick (`validateCheckpointsMs`, about 17 ms on the owner's machine) was the biggest single cost.
- **What changed (`circular/checkpoint.js` only):** a checkpoint now stores the pool size plus only the slots that differ from a fresh, never-used slot. On restore, the pool is rebuilt at full size and the saved slots are put back at their own index. The free list is saved as before. Nothing in the game logic changed.
- **Measured here (Linux, one 2-ship check):** raw checkpoint 162 KB → 11 KB; v8 deserialize about 0.03 ms. The owner's next performance export will show the real effect in `vDeserializeMs` and `validateCheckpointsMs`.
- **Checked here:** one short save → restore check (seconds, not the test suites): the restored pool, the free list and the whole saved content match, and still match after 50 more ticks on both copies. The codec test expects schema v3. Test suites were not run (owner's choice).
- **Known, not new:** saving again right after a restore gives the same content but not byte-identical data. Build 57 behaves the same; the game compares content, not bytes.
- **Tidy-up:** 16 old launchers and 7 old readmes/results moved from the game folder into `legacy\` (see `legacy\README.txt`). Each moved launcher now changes to the game folder first, so it still works from there. The game folder keeps START_MINI_MMO.bat, SET_DATA_FOLDER.bat, the readmes, the changelog and the decisions file. READ_FIRST_MASTER.txt is rewritten for build 58.

## 2026-12-07 — Build 57: detail timing of the server tick (measurement only)
This is the first step (P0) of the engineering handoff. No gameplay or logic changes. Every new number shows up in the performance export under `durableStages` (the last tick) and `durableStagesMean` (averages).
- **Checkpoint check, summed over both shards:**
  - `vCursorMs`, `vRestoreMs`, `vRosterMs`, `vDeploymentMs`, `vProjectileOwnerMs`, `vSnapshotMs`;
  - one `vCompare_<field>Ms` for each of the 8 compared fields;
  - per shard, `vShard0Ms` and `vShard1Ms`.
- **Inside the restore:** `vGunzipMs`, `vDeserializeMs`, `vProjectilePoolMs` (building the 1,024-slot pool), and `vRestoreOtherMs` (hash check, base64, Sim constructor, grids). `vCheckpointChars` is the checkpoint size.
- **Journal and proposal:** `jAllocateMs`, `jCommandBindMs`, `jInputBuildMs`, `jInputHashMs`, `jPrepareTickMs`, `pCanonicalMs`, `pHashMs`, `pInsertMs`, `jAckMs`, `jCommandCompleteMs`. The existing stage totals are unchanged.
- **How:** only `circular/coordinator.js` changed. `checkpoint.js` is part of the save fingerprint, so editing it would stop existing saved worlds loading; instead, the restore's gunzip, v8 deserialize and pool growth are timed from outside, only while a restore is running.
- **Switch it off** with `AMANN_DETAIL_TIMING=0`.
- **Not tested on this side (owner's choice):** only a syntax check was run.
- **Update:** `START_MINI_MMO.bat` now starts NATS with its monitoring page on port 8222. It listens on 127.0.0.1 only, the same address as the broker. The NATS monitor V3.1's live broker view reads that page; before this it timed out.

## 2026-12-07 — Build 56: smooth battle weather
The owner reported that battle weather was jumpy and had no option to interpolate it.
- **New "Interpolate weather" option**, on by default, in Network display and the Graphics menu. It is saved with the settings.
- **Every frame:** `weather-time.js` spreads each server tick step across the gap between frames, so the weather moves every frame instead of stepping 13 times a second. It never runs backwards. Time still comes only from server ticks, so every player sees the same weather.
- **GPU weather:** re-samples when the weather time changes (the client's new `fieldRevision`), capped at 30 Hz (`minResampleMs` 33). A re-sample costs about 4–5 ms of CPU, so every frame was too slow. Before, it re-sampled about 5 times a second. With the option on, the CPU renderer shades every frame.
- **Durable Mini MMO:** the durable loop now publishes `wx.clock`, and the weather base stays 0. Before, the weather service could stall after its first keyframes.
- **Server:** serves `/weather-time.js`.
- **Tests:** `02-combat/weather-smooth.test.js`, 9 tests. Browser check: weather time changes every frame and never goes backwards, with no page errors.
- **Not checked yet:** a Windows run on the real Mini MMO server with NATS, and the other-folder test suite.

## 2026-12-07 — Build 55: one person, one station; destroyed stations free their crew
Owner rules (2026-12-07): a player is one person in the world, so they hold one station at a time. A damaged station keeps its crew, can be repaired with them in it, and they can leave any time. The crew member leaves only when they die (enemy fire or a boarder, once crew health exists) or the station is destroyed.
- **One station across the whole battle:** `server.js` sends `crewRelease {except: ship}` ahead of every `crewTake`. Sections that do not run that ship drop the player's old station; the section that does skips it, because its `crewTake` swaps stations itself. (If the take is then refused, the player has still left the old station.)
- **Destroyed station:** when a held station's damage reaches its hp, the holder is freed at the next 16-tick batch. Parts do not take damage in battle yet, so this applies once part hits exist.
- **Skills in the combined snapshot:** the coordinator merges `deployment.skills` from both sections (higher level per role), so live servers send them too.
- **Tests:** `crew-leases.test.js` now 23.

## 2026-12-07 — Build 54: crew data reaches the browser; Stations menu in battle
- **Snapshot:** each ship's `layout.crew` now carries the access policy and who holds each station (`held`), and, for ships whose stations count, the station list with damage. `deployment.skills` gives skill levels per seat (levels, not XP).
- **Ship builder (Walk aboard):** the bridge passes `ship.crew` to the panel, so the access picker, the owner check and your skill levels are real. A station held by someone else shows "Taken by pilot N".
- **Battle HUD:** a new **Stations** button opens the Crew stations drawer. It lists your team's ships with stations, each station's role, your skill level, and whether it is free, damaged or held. Take sends `crewTake`; Leave station sends `crewLeave`. Taking another station switches (the server releases the old one).
- **Tests:** `crew-leases.test.js` now 20 (snapshot fields, station list, battle HUD model).

## 2026-12-07 — Build 53: crew claim stations in battle, skills and access policy
- **Size tiers from data:** `core-scales` defaults `tiers {medium:0.5, large:1.4}`. The carrier (1.445) is now large; the dropship and hauler stay medium.
- **Crew claims on the server** (plain data in `sim.sortie`, checkpointed and validated):
  - `crew[ship][station]={seat,q}`, `holds[seat]` (one station per seat), `crewPolicy[ship]` ('grant' default, 'team', 'invite'), `crewGrants[ship]`.
  - Commands `crewTake`, `crewLeave`, `crewPolicy`, `crewGrant` (owner only for the last two). A damaged station cannot be taken; taking another station releases the first.
  - Disconnect: the conductor sends `crewRelease {seat}`; the station falls back to its wired sub-AI or stays free. Ship death clears its claims.
  - A crew change recomputes that ship on the next tick (dirty flag), still within the automation budget.
- **Skills earned by use:** XP per role in `sim.sortie.skills`, +16 every 16 ticks while holding a station. Levels and quality from `core-types6` defaults `skills` (0.7, 0.8, 0.9, 0.95, 1.0). A station uses the better of crew and AI quality. Skills last one battle until the identity refactor.
- **Wiring:** `intake.js` ECONOMIC, `server.js` route, bridge `crew.*`, menu `allowed()`. The Walk aboard panel shows the access policy picker and each station's skill level, and taking or leaving a station on a live ship sends `crew.take` / `crew.leave`.
- **Tests:** new `circular/crew-leases.test.js` (17). `ops.test.js` tier and crewStation tests updated.
- **Known limits:** one hold per seat holds only within a shard; a station damaged while held keeps its holder; the server does not yet send `ctx.crew`, so the panel shows defaults; no in-battle station menu yet; hacking is design only.

## 2026-12-07 — Build 52: crew stations and AI automation reach battle

Design: `docs/STATIONS_IN_BATTLE_DESIGN_2026-12-07.md` in the Classwork repo (architecture by an Opus agent; built by a Sonnet agent; reviewed and tested in the main session).
- Tier = hull size class rounded: small 0, medium 1 (hauler, dropship, carrier), large 2+ (battleship, titan).
- Each station role gets a quality: crew 1, AI automation its quality, nobody 0 (`Layout.operations`). `Layout.battleFit` folds it into the existing battle fit.
- Small ships, and any ship without stations, are exactly as before. Medium ships: modules always work; a station adds its bonus scaled by quality. Large ships: an unmanned station's role is crippled (pilot as engine knocked out; guns never fire and launchers refused; sensor lock never improves; battery stops and +25% damage; hangar as knocked out and launch refused). Security has no battle effect yet.
- New battle fields read by the sim: lock ceiling, turret traverse, lock rate, battery, hangar. The hangar also sets carrier release spacing.
- Recomputed inside the staggered fit refresh (1 ship in 16 per tick), at most 4 automation runs per tick in id order; key = layout, crew, radiation level, damage level (0-4 from energy). Measured 0.17-0.25 ms per tick at 1,000 ships (limit 0.5).
- New sortie command `crewStation {unit, uid, on}` (owner only, docked or extracted) fills `sim.sortie.crew`; not yet wired to the gateway, and crew is empty until server leases exist.
- Battle radiation level comes from `settings.radiationLevel` (0 when absent).
- Tests: new `circular/ops.test.js` (12). 159 battle tests pass (3 broker tests skipped as before), 33 catalogue and crew, 7 ship builder, and 114 in the other folders.

## 2026-12-07 — Build 51: automation in the ship builder; one station per sub-AI

- Ship builder: a new line under "In battle" shows "Automation: N of M stations run", each automated station's role and quality (green at 50% or more), "no master AI core" when there is none, and up to 3 warnings (not wired, too degraded and why, touches two stations, not plugged in). It appears only when the ship has AI parts.
- A sub-AI module runs only one station: the first it touches (by uid). Touching more gives a warning.
- The data cable's placeholder rule (an internal "Ai Linked" stat that showed in the totals) is replaced by a real one: a cable run beside an AI part gives it +5% hp.
- `status.js` is loaded by `orbital-command.html` and `components.html`.
- Checked in the browser sandbox: master core + cable + sub-AI + gunner station shows "gunner 60%"; an engine beside the sub-AI drops it to 48%. No page errors.
- Tests: 40 catalogue, crew and ship builder tests (new: one station per sub-AI; the editor's automation line) and 147 battle tests pass.

## 2026-12-07 — Build 50: status levels; AI loses efficiency per level

- Owner: "loses efficiency per status level (heat or other) ... scalable and modular". New module `shared/components/status.js` (pure, browser and server):
  - a status is data in `defaults.statuses`: its level comes from touching parts (`sources`, with relief such as cooling as a negative level), from the part's own damage (`damageStep`), and from live inputs (`extra.ship` for the whole ship, such as weather radiation; `extra.parts` for one part); clamped to `max`;
  - a part type's `sensitivity: {status: lossPerLevel}` sets what it loses per level; efficiency = 1 - the sum, kept between 0 and 1.
- Statuses shipped: heat (heat sources +1, cooling -1), radiation (radiation core +1, radiation vault +2), damage (1 level per quarter of hp lost). A pack can add a new status (for example EMP) and the sensitivities to it with no code change; a test does exactly that.
- AI sensitivities: master core heat 0.15, radiation 0.12, damage 0.2 per level; sub-AI module 0.2, 0.15, 0.25; data cable damage 0.25.
- `Layout.automation(layout, cat, extra)` now uses the weakest link: a station's quality is 0.6 x the lowest efficiency on the best path from its sub-AI to a master core. It also returns each AI part's levels and losses, and names the worst status when a sub-AI is too degraded.
- Replaces build 49's fixed heat rules (the aiQuality stat and its two neighbour rules).
- Cost: computed when the layout or live levels change, not per battle tick.
- Tests: 23 catalogue tests (new status test) and 162 crew, ship builder and battle tests pass.

## 2026-12-07 — Build 49: AI automation parts (master core, sub-AI modules, data cables)

- Owner design: instead of crew, a sub-AI module plugs into each station and is wired back to a master AI core. New pack `core-types8-ai.pack.json`: `master-ai-core` (2 x 2 on a small hull), `sub-ai-module` (1 x 1) and `data-cable` (1 x 1), category Automation.
- `Layout.automation(layout, cat)`: a sub-AI that touches a station runs it only if a path of data cables and sub-AI modules, edge to edge, reaches a master core. It returns each station's role, whether it is automated, and its quality, plus warnings: not wired, too hot, not plugged into a station.
- Quality: automation runs a station at 60% of crew (`defaults.automation.quality`). Heat beside any AI part costs 0.35 of its quality per hot neighbour; cooling beside it adds 0.1. Below 0.2 (`minQuality`) the station is not run.
- Not yet: the ship builder does not show automation, and battle does not read it. A sub-AI touching two stations runs both.
- Tests: new automation test; 37 catalogue, crew and ship builder tests and 147 battle tests pass.

## 2026-12-07 — Build 48: security and hangar station parts

- Owner decision: security and hangars get their own station parts. New catalogue parts `security-station` (role `security`) and `hangar-control-station` (role `hangar`), one cell on a small hull, in `core-types6-stations.pack.json`.
- Neighbour effects: hangar control beside a hangar gives +8% capacity; a security station beside internal security or an interior turret gives +10% hp; internal security now also hardens the two new stations.
- Station roles are now pilot, gunner, engineer, command, security and hangar. Sensors use the command station, weapons the gunner station.
- The rule "a station makes a part better, never makes it work" still runs in code; stations become required on medium ships in a later build.
- Tests: new station-roles test; catalogue, crew and ship builder suites pass (36).

## 2026-12-07 — Build 47: tidy battle line; sandbox checked; every test folder green

- Ship builder: "In battle: speed · fire · damage" sits on its own compact line under the totals heading.
- Checked in the browser: the hull library sandbox takes corridor, hatch and station tiles, and you can board, walk and take the helm there.
- All test folders: 179 combat (non-live) and 111 others (weather, components, crew, inventory, missions, maps, geo) pass.

## 2026-12-07 — Build 46: the whole non-live test set is green

- `server.test.js`: its 3 spectator checks (failing since before build 38) were written for a two-seat match; the server now defaults to 8 seats, so the third player got seat 2. The test now runs as a two-seat match. All server checks pass.
- `perf-overlay.test.js`: failing since before build 38 because its sandbox lacked the newer graphics settings (`gpuOnlyWorld` and others). Added them; all 5 checks pass.
- Full non-live combat set (33 files): 179 pass, 0 fail.

## 2026-12-07 — Build 45: crew repair reach; the starter interior can be rebuilt

- Walk aboard view: parts crew cannot reach for repairs (no corridor beside them that joins a hatch) get a red dashed outline, and the panel counts and names them; otherwise it says crew can reach every part.
- The owner can take up any corridor, door, hatch or locker tile, the starter's built-in ones too, to redesign the interior. Built-in parts still cannot be removed as tiles.
- Tests: editor +1 (reach), tiles +1 (starter tiles come up, parts stay); the tile test now checks a real part. 52 related tests pass.

## 2026-12-07 — Build 44: armour reaches battle

- Fit gains `armor`: damage a ship takes from shots = its parts' hit points before neighbour effects / after them (0.6 to 1.4). Tougher layouts take less damage; fragile ones (heat beside fuel) take more. Breach leaks are not affected. One multiplication per hit.
- New rule: armour plate or reinforced hull beside a critical part (reactor, battery, core) +15% hit points.
- The ship builder shows "damage taken ±%" with speed and fire rate, and the drag preview shows the change.
- Tests: fit +1 (armour). 73 server and battle tests pass.

## 2026-12-07 — Build 43: blocked exhausts; fit costs almost nothing per tick; smarter drag preview

- New rule: a part right behind an engine blocks its exhaust (-25% thrust), so engines want open space behind them. It shows in the ship builder and in battle speed.
- Performance: build 41's fit check rebuilt a parts key for every ship every tick (3.4 ms per tick at 1,000 ships). Now each tick checks only 1 ship in 16 (by ship id and tick, the same on every machine), finds holds through one index, and recomputes only when parts changed: 0.3 ms per tick at 1,000 ships and 3,000 holds. A ship with no fit yet gets it at once.
- Drag preview: a corridor tile shows its turned shape and says how many neighbours it joins edge to edge and how many open ends it leaves; any part shows how it changes battle speed and fire rate.
- Tests: fit +1 (exhaust). 77 server-side tests pass.

## 2026-12-07 — Build 42: hatches on the hull skin; the dropship starts with a walkable interior

- A hatch or airlock leads outside only from the hull skin (a cell that touches open space). Buried inside the hull it is just floor; the Walk aboard panel says so.
- The dropship starter now has an interior: an EVA hatch on the skin, a corridor to the pilot seat, an engineering station, a suit locker and an armory. Its recharge bay, battery and repair bay still place themselves around it.
- Tests: crew +1 (skin rule), editor test hatch moved to the skin. Sortie, install, deployment and fit suites pass with the new starter (51).

## 2026-12-07 — Build 41: bigger ships hold more parts; the ship builder reaches battle

- Parts grow more slowly than hulls: a part's cells and per-area stats grow with the square root of the hull's size factor (data: `defaults.partGrowth`, 0.5; 1 = the old rule). Room for reactor-sized parts: fighter about 17, capital 15, carrier 16, battleship 53, titan 71 (before: 17, 8, 7, 9, 5). Output per cell stays about the same, so a ship's total output is similar, just from more, finer parts. Every part still fits a hull of its size; the dropship starter still places.
- Battle fit: `Layout.fit(layout)` turns the neighbour pros and cons into two multipliers. Speed = engine thrust after effects / before; fire = weapon fire rate after / before; between 0.5 and 1.6. Worked out only when installed parts change, kept in `sim.sortie.fit` (checkpointed) and copied onto each ship, so the battle tick does one multiplication per moving ship and per firing gun. Nothing is added to snapshots.
- New engine rules: a radiation core beside an engine +8% thrust; engines packed side by side -5%; cooling beside an engine +4%.
- The ship builder shows "In battle: speed ±%, fire rate ±%" under the totals.
- Tests: new `circular/fit.test.js` (5), editor +1, scaling and install tests updated for the new growth. 67 server-side, 47 distributed/page, 33 component tests pass; `server.test.js` keeps its 3 known spectator failures (from before build 38).

## 2026-12-07 — Build 40: every part has smart neighbour effects

- New pack `core-types7-smart-links.pack.json`: 20 neighbour rules, so every part you can place now has at least one (before, 17 had none). Pros and cons, touching parts only:
  - conduits carry power; fuel beside an engine burns cleaner, but heat beside fuel makes it fragile;
  - a flux stabilizer adds power to a reactor or core; recharge emitters speed chargers and shields; energy allocation trims waste;
  - cargo extensions and side-by-side bays make bigger holds; armour lets a radiation vault hold more, but a vault beside crew or sensors hurts them;
  - a docking collar serves more craft from a hangar; manufacturing and a repair facility speed a repair bay; cargo keeps manufacturing stocked;
  - a medical bay keeps more crew fit, engines beside quarters ruin rest; internal security hardens stations and cues interior turrets.
- Checked: every hull outline fills its grid; every rule matches real parts on both sides.
- Found, not changed yet (owner decision): on the biggest hulls parts grow faster than the grid (a reactor is 26 × 26 cells on a 96 × 52 titan), and in battle only recharge and repair use the layout so far.
- Tests: 2 new in `components.test.js` (no lonely parts, no dead rules; extension, vault and fuel effects).

## 2026-12-07 — Build 39: crew walk the ship builder's corridors; suits, guns, stations; leave one ship and take over another

- Corridors, doors, hatches and lockers are free tiles laid on the ship builder's own grid (Inside view → "Corridors, doors and lockers", drag onto the hull, R rotates). Each tile is one cell; it must sit inside the hull outline and off every part's real footprint (an L-shaped part keeps its empty corner free). On a real ship the server places them (`placeTile` / `removeTile`, owner only, docked in orbit); in the sandbox they are draft items.
- Shapes on the grid: every corridor, door and hatch shows a floor arm to each edge it opens on. Green = it meets a matching arm on the next tile (edge to edge, crew can step across); orange = opens onto nothing (a dead end); cyan = a hatch's way out. The palette shows each tile's shape.
- New view "Walk aboard": board through a hatch, walk by clicking a corridor or with arrows/WASD, E uses what you touch. Crew walk only where tiles join edge to edge and only where the corridor is wide enough for their suit (a heavy suit needs a wide corridor or a big hull).
- Suit and armory lockers: change into ship fatigues, an engineer rig or a heavy suit; take a sidearm, rifle or breach cutter. A mech bay holds mech suits.
- Stations make parts better, never make them work: pilot +10% thrust, gunner +15% fire rate and +5% range, engineering +15% cooling and repair and +10% power throughput, command +15% sensor range and +10% recharge. One role counts once.
- Control leases: one thing per player at a time. Taking a ship's pilot seat means you fly that ship; leave by a hatch, board another of your ships and take its helm. Ships you are not holding follow standing orders. The owner can grant a station to another player and take it back.
- Performance: walking is the player's own interior view, outside the battle tick and the per-tick checkpoint; tiles are ordinary layout data. Walking during battle is not in this build.
- New: `shared/components/crew.js`, `data/core-structure-crew.pack.json`, `data/core-types6-stations.pack.json`, `circular/tiles.test.js`. Tests: crew 8, tiles 4, editor 4 (new: shapes and walk view); components, command menu, install and sortie still pass (56 in all).

## 2026-12-05 — Build 38: the server runs the planet's weather; front danger

- The game server now runs the band weather from start-up (`shared/wx/planet-weather.js`, on a background thread). It warms up for 120 steps, about 3 seconds, and is already moving when the first player joins. Every screen gets the same rad maps (`wx-rad` events, about 6 KB every 11.5 seconds, one step ahead). Orbital Command uses them in place of its own simulation; opened on its own, it falls back to the local preview and says so. `AMANN_PLANET_WEATHER=0` turns it off and `AMANN_PLANET_SEED` picks the sky (default 42).
- Front danger (`shared/wx/front-danger.js`), the same rule on server and screens, whole numbers only. Front = no radiation leads; edge = a different radiation or a front within 2 map units (about 2.5 km) in any of 8 directions, so clean boundaries are dangerous too. A meter fills 1.0 per second in a front and 0.45 per second on an edge, drains 0.4 per second in clear air, and gets +0.25 each time the radiation changes. Over 1.0 it does hull damage. A straight run through a narrow front stays under; riding an edge (about 2 seconds) or weaving between radiations does not. All numbers are data for tuning. Measured on seed 42: front 3.1% of the planet, edge 1.7%.
- Descent page: "Rad at target" adds clear / on an edge / FRONT, and the descent path is dotted red where it crosses a front and amber along an edge. The map caption says whether the rad map is from the server or a local preview.
- Not yet: the battle itself still uses uniform radiation; the meter does not act on ships in play yet (see the weather plan, section 20).
- Tests: new `08-weather/front-danger.test.js` (7 pass). Also passed: rad-map, bands, circular-drop, orbital-mission. `server.test.js` has 3 spectator failures that also fail on the build 37 server (not caused by this build).

## 2026-12-05 — Build 37: part shapes come from their pictures; placed parts drawn at the hull's size

- Footprints now follow each part's drawing (graphics first). `tools/footprints-from-art.cjs` reads each icon's outline: the overall size comes from the original cell count (nearest of 1, 2, 3 or 4 tiles a side), and the shape from the drawing, so wide drawings are 2x1, tall ones 1x2, and the side pod is an L (3 tiles in 2x2). Examples: structural beam 2x1, rail cannon 1x2, afterburner and strafe jets 1x2, heavy drive 1x2, twin nozzle 2x1, capital beam 2x3, repair bay 2x1. Output: `core-types5-art-footprints.pack.json` (a $merge pack; delete it and rerun `tools/write-pack-index.cjs` to undo). Replaces build 35's square pack. Stats unchanged.
- Bigger hulls scale every shape evenly (each side times the square root of the area step), so a 1x2 part becomes 2x4 and an L stays an L.
- Fixed: the inside view drew parts placed on the hull at the smallest size, while their stats and the storage list used the hull's real size. The carrier (capital dropship hull, size 0.98, 18 x 11 grid) now shows its parts at their true size (a reactor is 4x4 there).
- Tests updated for the new shapes. Passed: components, garage-editor, circular garage, install, sortie-service, sortie, orbital-mission, 02-combat test.js.

## 2026-12-05 — Build 36: parts stay square on bigger ships

Owner: "looks like some are 1x2, 2x1 etc, some are 90 angles."
- Cause: on bigger hulls a part's area is scaled up (about 5 times per size step) and the scaler kept the area by allowing uneven rectangles, so on the Grayzer carrier a reactor became 4x5 and a capital beam 6x7, and in between sizes a 1x1 could become 1x2. A full square now always scales to a square (side = old side times the square root of the area factor, rounded). Checked every part at ten ship sizes: no non-square results. Examples on the carrier: drive engine 2x2, rail cannon 4x4, capital beam 7x7.
- The build 35 change that turned a part's picture with its rotation is undone: art is drawn pointing up while parts face the ship's nose, so turned pictures looked sideways.
- Tests: components 18 pass (a medium rail cannon is 4x4 = 16 cells, large 10x10), garage editor 3, server garage 6, install 8, sortie 19, orbital mission pass.
- Not changed: the six hangar types keep their own deliberate shapes.

## 2026-12-05 — Build 35: square part footprints that match the art

Owner: "they need to be a uniform size to fit, the small ones were 1 square, and 4x4 etc."
- Every part picture is a square drawn as one tile, but 50 parts had long or odd footprints (engines 2 by 1, rail cannon 3 by 1, hangars 4 by 3, plus, L), so the picture sat small in the middle. Every footprint is now a square: 1x1, 2x2 or 3x3 (4x4 is available for anything over 12 cells; nothing reaches it yet), whichever area is nearest the old cell count. Stats are unchanged. Examples: drive engine 2x1 to 1x1, rail cannon 3x1 to 2x2, capital beam 4x2 to 3x3, large hangar 4x3 to 3x3, ring drive (plus) to 2x2.
- Done as one data pack, `core-types5-square-footprints.pack.json`, built by `tools/square-footprints.cjs`. Delete the pack and run `node tools/write-pack-index.cjs` to undo. The server reads the same packs, so placement rules match.
- Garage: a part's picture now turns with the part when rotated.
- Tests updated for the new shapes (rail cannon 4 cells; neighbours moved so they still touch; exterior radiator test uses a 2x2 block): components 18 pass, garage editor 3 pass, server garage 6, install 8, sortie 19, combat suite and orbital mission pass.
- Risk: parts already installed in a saved live game keep their positions; a part that grew (3 cells to 2x2) may now overlap a neighbour. Not checked against a live save.

## 2026-12-05 — Build 34: garage fixes and Band Lab no longer crawls

Owner: when you click a placed item it selects something else; the main image of the selected ship never changes; the standalone weather slows to a crawl after about 10 minutes.
- **Garage, clicking a placed part:** clicking a placed part cleared the storage pick, and the page then fell back to the first part in storage, which showed as selected with Place enabled. The inside view now gets no storage pick while a placed part is selected. Checked with three placed parts: before, every click left the first storage part selected; after, only the clicked part is.
- **Garage, selected-ship picture:** the Overview picture and the External add-ons picture were one fixed drawing for every ship. They now draw the selected ship's own hull outline from the catalogue (the generic drawing stays only when no hull is known). Checked: three ships, three different pictures.
- **Band Lab slowdown:** at faster speeds a weather step can cost more than a frame; the old loop then ran up to 12 steps a frame and never caught up. Steps now get a slice of each frame, a step only starts after the page has had 1.5 times its cost for drawing, a backlog is dropped instead of piling up, and the HUD says when the computer can't keep up. Measured with the CPU slowed 4 times at 92x: 21 fps (was 4). Normal CPU: 60 fps at game speed, 46 fps at 92x.
- Found, not changed yet: every part picture is drawn square (128 by 128), while most footprints are long (engines 2 by 1, rail cannon 3 by 1, hangars 4 by 3), and engines and guns are drawn pointing up while their footprints run sideways. Waiting on the owner's choice of graphics-first shapes.

## 2026-12-05 — Build 33: the weather runs at the game clock

Owner: "we need to slow the sim down, it's moving too fast."
- One shared setting, `GAME_SECONDS_PER_SKY_SECOND = 23` in `shared/wx/bands.js`: one sky second per 23 game seconds, so one weather step is 11.5 game seconds. Before this, Orbital Command ran 23 times faster than that and Band Lab 92 times faster.
- Orbital Command: the weather worker takes its pace from that setting (about 0.72 s per weather tick, was 0.03 s); measured 8 ticks in 6 s.
- Band Lab: speed buttons are now multiples of the game clock (game 1x, 4x, 23x, 92x), defaulting to game 1x; the HUD shows sky time and game time.
- Warm-up: a new sky has no bands, and at the real pace they would take hours to form. Band Lab fast-forwards 120 steps (1 sky minute) with a "warming up" readout, and the Orbital Command worker warms up 120 steps before its first map (was 40), as the server will before players join.
- Tests: rad-map 9 pass, bands 9 pass. Browser: no errors on either page.

## 2026-12-04 — Build 32: moving rad shapes, the gate lens and the shell observation

Owner: weather updates must be fast; can several clients interpolate at the same speed and accuracy? Fast storms may move quickly and cause panic. The grid stays on the server for now (all-vector simulation is the recorded fallback). The globe stays a pre-rendered "shell observation"; looking through the gateway shows the live shapes.
- **Moving shapes (RAD2):** every outline point carries a move sampled from the wind (`Bands.prototype.windAt`: jets, eddies, rolls) over the map's span `[tick0, swapTick)`. Position at tick t = `p + floor(d * k / span)`, whole numbers only, so it is a pure function of (map, tick): every client and the server agree at every tick, whatever their frame rate. Ticks outside the span clamp (a late map freezes rather than guessing).
- **Measured (seed 42):** rebuilding the outlines adds no wobble (0%). Without motion 4.35% of points jump at each map swap (about 8.6 km); with moving shapes 2.27% (about 4.5 km), 48% less. A look-ahead aim was tried and dropped (37%). The jump shrinks with map frequency; that is the tuning dial.
- **Wire:** RAD2 = 6 bytes a point, under 12 KB a map; build 31 RAD1 maps still read as still shapes; anything else is refused. Build about 33 ms; lookup about 0.3 microseconds.
- **Maps sent ahead:** the worker (standing in for the server) keeps a server-style clock (16 ticks per sim step) and sends each map 2 steps ahead with its epoch, so a client never waits.
- **Orbital Command:** the globe is labelled SHELL OBSERVATION and painted from the map with a haze, at most 4 times a second when the tick changes. Inside the gateway ring a lens draws the live shapes at the current tick (cached, at most every 200 ms). "Rad at target" uses the same tick.
- **Band Lab:** Rad map view, hover readout and zoom all use the moving map at the lab's tick; zoom draws the shapes directly and the grain is decoration only.
- New `tools/rad-map-motion.cjs` (wobble, swap jump, clamps).
- Tests: `rad-map.test.js` 9 pass (two clients at different frame rates agree with the server every tick; drawn equals judged; swap jump; clamps; RAD2/RAD1/junk), `bands.test.js` 9 pass. Browser: no errors; Home 61 fps, Descent 50 to 55 fps headless; within one map 73 to 135 of 20,000 sampled points change per tick (smooth glide).

## 2026-12-04 — Build 31: the rad map (vectors, the same for everyone)

Owner: a big part of the game is what rad you're in; the map must be the same for everyone; the rad must draw fast and consistently. (Build 30 drew the planet from a picture of the grid; that is replaced.)
- **Rad map** (`shared/wx/rad-map.js`): once per weather tick the band grid is turned into shapes, the outlines of where each radiation is the strongest gas. The shapes are the truth for gameplay: drawn and judged from the same outlines, same even-odd rule, same priority. Where no radiation clearly leads the answer is "mixed" (-1).
- **Same answer everywhere:** positions are whole numbers in 1/16 of a cell (about 1.2 km) and the inside test uses only whole-number maths, so the server and every client give the identical answer for the same map. Maps carry their weather tick.
- **Measured (seed 42, 10 min of weather):** 44 to 47 shapes, about 940 points, 3.9 to 4.1 KB a map (3 KB compressed); 33 ms to build on the server; about 0.3 microseconds a lookup (edges bucketed by row); 0.8 ms for a browser to repaint the planet from a new map. Agrees with the simulation on 98.4% of cells where one gas clearly leads.
- **Band Lab:** new Rad map view (the shapes players get) and a hover readout, "here: brine" or "mixed".
- **Orbital Command:** the background planet and the Descent globe are painted from the rad map; "Rad at target" uses the same lookup. Still a local preview until the server publishes the map: the worker now stands in for the server and sends the map in the wire format.
- Tests: new `rad-map.test.js`, 4 pass (same bytes for the same weather, decoded copy answers identically, whole-number positions and date-line wrap, matches the weather, size and speed). Browser: no errors; Home 59 fps, Descent 45 fps in the headless test browser.

## 2026-12-04 — Build 30: the live planet, the orbital gateway and the zoom slider

Owner: add the zoom slider, add it to the game (video storyboard of the orbital gateway and descent), and play the weather on the planet live in the background of every menu, since the planet is what the game is built around.
- **Zoom detail** (`bands.js`: `sampleDetail`, `detailLayers`, `cellMeters`): one simulation plus a fixed formula. Each halving of the view scale adds a layer that warps where the coarse field is read and sharpens edges, so blended zones break into patches and bubbles while the local amount of each gas stays the same (tested within 6%). Stops at 25 m. Measured on the 1,000-mile planet (19.75 km a cell): 3 layers at 1.6 km per pixel, 5 at 400 m, 9 at 20 m, 10 at 1-2 m; about 1.7 microseconds a sample.
- **Band Lab zoom slider:** a zoom view from 16 km to 1 m per pixel with Planet, Region, Drop point and Ground stops; click the map to choose where to look; a box on the map shows the area. Band Lab republished.
- **Live planet behind every menu** (`aa-planet.js`, `shared/wx/bands-worker.js`, `shared/wx/planet-globe.js`): the band model runs in a worker (one step every 0.5 s, about 5% of one core, paused when the tab is hidden) and the background planet is drawn from it, turning slowly. Panels are slightly see-through so the planet shows behind Home, Hangar, Market and the rest. Falls back to the old painted planet if workers are unavailable.
- **Descent globe** (Destination & insertion panel), from the storyboard: the orbital gateway stays fixed, held open by crystals; the dotted ring is the landing range (land and get back on one tank); the + mission marker drifts left as the planet turns; sequential descent rings shrink from the gateway down to the target, with a dropship moving along them; window stages 20, 15, 10, 5, 0, -5 minutes; after close: "anyone still down there must call in supplies". Shows the weather at the target (gas, bubble or front, purity) and storm swirls.
- **Honest labels:** the window timing comes from the server (the bridge now also sends `clock`); the weather picture is a local preview of the same model, labelled "WEATHER PREVIEW (LOCAL SIM)", because the server does not run the band model yet. The planet turns 80 degrees per 20-minute window so the mission crosses the landing range in exactly one window.
- Tests: `bands.test.js` 9 pass (new: zoom detail is deterministic, one layer per halving to the 25 m floor, keeps the gas). `npm test`: only the 3 old spectator tests fail, as since R11. Browser check of Orbital Command: no errors, 55-60 frames a second with the planet running. Not checked: the full NATS stack (the broker in the package is Windows-only). Pictures: `docs/fleet-mockups/orbital_descent_globe.png`, `orbital_window_stages.png`, `orbital_planet_background.png`, `band_zoom_levels.png`.

## 2026-12-04 — Build 29: vertical mixing across the bands

Owner: add cells that move vertically too, to mix the bands more.
- **Overturning cells** (`rollCells`, `rollStrength`, `rollSpan`, `rollDrift`, `rollVariety`): Hadley-like rolls that lift gas north on one side and push it south on the other, drifting east-west. Built from a stream function so they never pile up or empty gas; a second set of a different size, span and drift (`rollVariety`) breaks up the even spacing.
- **Wandering storms** (`eddyWander`): eddies also drift north or south, crossing bands and carrying their gas into the next band.
- **Exact conservation:** carrying gas on a grid gained up to 8% under strong rolls; each gas's planet total is now rescaled back after every carrying step (tested: 1.0000).
- Measured (10 min, seed 42): without vertical mixing bands 90% intact, spray 1.7%; new defaults (6 rolls at 0.8, variety 0.6, wander 3) bands 83% intact, spray 1.0%, 30 bubbles averaging 82 cells (about 180 km across), about 11 storms a minute; 27 ms per weather step. Too strong (rolls 3) churns bands to 28%.
- Tests: `bands.test.js` 8 pass (new: vertical mixing conserves gas, mixes more, bands persist). Band Lab republished. Picture: `docs/fleet-mockups/band_vertical_mixing.png`.

## 2026-12-04 — Build 28: exposed surface eats sprays; gas condenses into bubbles

Owner: the more surface exposed, the more reaction; for gameplay, discourage vapour and sprays; sprays and fluff should condense into bubbles that drift together, so play can happen inside them.
- **Exposed surface** (`exposure`): reaction in a cell scales with how much of its edge touches other gas, so thin sprays and wisps are used up fast and round bubbles survive. Tested: a thin line of gas loses more than 1.5 times as much as a round bubble of the same amount.
- **Condensation** (`cohesion`, `bubbleSize`): neighbouring cells swap gas so each gas gathers toward where its smoothed share is higher (over about 3 cells). The swap is exactly balanced: with reactions and spawns off the planet stays at 1.0000. Two earlier versions were rejected after measuring: a per-gas drift made gaps that read as low pressure (storms 73/min, bands 18%), and a one-cell swap made speckle (spray up to 15%).
- **Bug fixed during this:** a rounding-level negative amount turned the swap limiter negative and reversed flows; the limiter now treats it as empty.
- Measured (10 min, seed 42), before then after: spray 1.9% to 1.5%; bands holding their own gas 80% to 90%; crystals 498 to 102 a minute (less exposed surface); storms 26 to 16 a minute; 13 to 20 ms per weather step. Side by side, the haze becomes crisp bands whose edges roll into swirls and bubbles (`docs/fleet-mockups/band_rules_before_after.png`).
- Tests: `bands.test.js` 7 pass (3 new: exact conservation and no negatives; spray versus bubble; less spray and crisper bands). Tool: `tools/weather-bubble-metrics.cjs`. Band Lab republished.

## 2026-12-04 — Build 27: Jupiter-style bands (Band Lab)

Owner: bands mixing, joining up, pulled away by the friction of other bands, not one front crossing the map; nothing re-supplied (gas is used up into crystal); very low pressure spawns the lowest radiation and makes a storm.
- `shared/wx/bands.js`: a longitude/latitude grid (256 x 128, about 20 km cells on a 1,000-mile planet) carrying the four gases as amounts. Wind = alternating jets + planet drift + eddies born where jets rub (spinning with the shear, limited reach, merging when two of the same spin meet, fading). Gas churned together is used up and becomes crystal; the total left in a cell is its pressure; below a threshold the planet's rarest gas spawns there and a storm eddy is born. Edges kept crisp by a back-and-forward tracing correction (as crisp as a 512 x 256 grid for a third of the cost).
- Measured over an hour (seed 42): gas level steady at 73-74% of full; bands still holding their own gas 79% at 10 min easing to about 61% at an hour; the four gases stay 21-30% each; about 4 storms and 100 crystals a minute (to be scaled); 12 ms per weather step (on the slow weather clock about 1 ms per game second).
- Fixed during tuning: eddy winds had no limit on reach and shredded the bands into soup (25%); each eddy now reaches about half a band.
- `08-weather/band-lab.html`: map and globe, blended colours where gases mix, low-pressure shading, storms and crystals, 24 handles. Published as a web page.
- Tests: `08-weather/bands.test.js` (4): deterministic; no resupply (calm planet makes and loses nothing); crystals, spawns with storms, balanced shares, bands persist, eddies merge; handles.

## 2026-12-04 — Build 26: three-level weather audit, Coriolis stability fix, planetary layers plan

- **Audit tools:** `tools/weather-levels-audit.cjs` (sky: global vs regional vs local, region borders, flicker between keyframes, local nudge, cost) and `tools/weather-geo-audit.cjs` (planet model: tile vs regional, tile edges, poles, flicker, cost). Both levels agree on calm and stirred skies; the planet model is consistent at the poles and tile edges.
- **Bug fixed:** fast rotation with strong Coriolis made the sky blow up (921 units per half-second, parcels outside the world). Coriolis and the extra curl are now an exact turn of the velocity, which cannot overshoot; positions wrap correctly for any speed. New test: extremes stay bounded and inside the world.
- **Finding (scale):** a spot changes radiation every 20 to 50 seconds; the owner wants about 10 minutes of readable weather. Plan: a separate weather clock (about 1 sky second per 23 game seconds), and local detail re-scaled from 24 sky units (about 120 km on a 1,000-mile planet) to metres.
- Plan: `docs/PLANETARY_WEATHER_LAYERS_PLAN_2026-12-04.md` (three weather levels, four altitude layers, performance budget, the owner's "red drop" scenario, backlog).
- Tests: weather 9 + storms 9 + planet model 7 pass. Storm Lab republished with the fix.

## 2026-12-03 — Build 25: Coriolis from the planet's rotation

Owner: "looking for the Coriolis, spinning with effect from the planetary rotation".
- `coriolis` handle (`shared/wx/global.js`): moving gas is turned sideways by strength x rotation x sin(latitude): strongest at the poles, nothing at the equator, opposite ways north and south. Off by default.
- Storms spin the way their hemisphere turns them and weaken toward the equator (only with Coriolis on; otherwise as before).
- Measured (seed 42): with rotation and no Coriolis both halves curl the same way (-507 / -2522); with Coriolis 0.05 the north curls one way and the south the other (+1014 / -1161).
- Storm Lab opens with Coriolis on; each storm shows an arrow for its spin; top-left says "Build 25 ... Coriolis". Published as a web page (artifact link) so the newest version always opens.
- Test: Coriolis off by default, opposite signs by hemisphere, zero at the equator, storms spin with their hemisphere.

## 2026-12-03 — Build 24: the weather turns with the planet

Owner: see the weather spinning, like Jupiter; not scripted; in an earlier build (R12, `shared/wx/geo/model.js`) the planet's rotation was applied to the weather, it turned right to left, storms crossed the bands, and patterns formed.

- Storms (vortices) are now carried round by the planet's rotation while their own drift takes them across the bands (`vortexAt` in `global.js`).
- The Storm Lab opens with the planet rotating right to left (rotation -25, differential 0.6, 2 bands, 3 storms, relative mode). These are only starting slider values; Defaults returns to them.
- Globe view: the camera turn is separate, view only, and starts at 0, so what turns on screen is the weather itself. Crystals stay on the ground while the weather passes over them.
- Measured: the sky travels about 600 units right to left in 2 minutes of sky time (about 0.6 of a turn of the 1000-wide world); a storm went from x 92 round to 859 while moving from y 331 to 112.

## 2026-12-03 — Build 23: planetary rotation and globe view; absorption shelved

- **Planetary rotation** (`shared/wx/global.js`): `rotation` streams the whole sky east-west; `differential` changes the speed with latitude (above 1 neighbouring bands flow opposite ways, like jet streams); `bands`, `rotationGrip`. Off by default. The earlier `spin` stays as the Coriolis curl.
- **Globe view** in the Storm Lab: the planet turns (view speed and tilt are view-only sliders), with seams, vortices, storms and crystals drawn on it. Seams now glow inside the map image, so both views show them.
- **Absorbed pockets** (owner idea): shelved. Detection code is in `storms.js`, off (`pockets: 0`); the sky never absorbs a pocket yet (pockets re-merge), so it would need a consumption rule first.
- Measured (seed 42, 8 min): rotation 30, differential 1.6, 3 vortices, relative mode: 46 storms, colours 20/29/25/26 %. Probably too many; tune in the lab.
- Single-file lab: `Amann_Weather_Storm_Lab.html` (all code inside, opens anywhere).
- Tests: storms 7 pass (rotation off by default, deterministic, direction follows the sign; absorption off).

## 2026-12-03 — Build 22: crystal storms and the Storm Lab (handles for the weather)

Owner: four crystal types, both gases drop, opposite seams storm too, crystals only on high-strength events; build handles because it needs a lot of tweaking; stir up the sky, rotation helps.

- **Storm Lab** (`prototypes/08-weather/storm-lab.html`, open it straight from the folder): live sky, seams glowing with their storm charge, vortices, storms breaking, crystals landing in their colour, counts per colour and per minute, speed 1x to 64x, and **36 handles** (storms, stir, sky) with a description on each. Copy settings out as text and paste them back in.
- **Stir** (`shared/wx/global.js`): planet rotation (`spin`), travelling vortices (`vortexCount`, strength, radius, drift) and gusts. All off by default, so the existing sky and its tests are unchanged. Without stirring, two of the six seams never stormed in 20 minutes; with rotation and 4 vortices all six do.
- **Storms** (`shared/wx/storms.js`): push between two gases (closing speed near the seam) builds charge; at a threshold the storm breaks and drops crystals of both gases along the seam; then a cooldown. Six seams (four neighbours, two opposites). `relative` mode judges each seam against its own normal level so every colour storms about as often. Deterministic, with unique drop ids. About 0.1 ms per sky step.
- Tests: `08-weather/storms.test.js` (5): same seed same storms and crystals; stirring off leaves the sky unchanged; all four colours drop when stirred; handles (opposites off, floor and threshold, drop cap, winner share).
- Not yet: weather and storms inside the durable MMO (plan in `docs/WEATHER_IN_THE_MMO_PLAN_2026-12-03.md`); crystals from storms becoming real minable crystals in the world.

## 2026-11-30 — Build 21: garage drag and drop, proximity views; polish audit

- **Drag and drop** in the garage (sandbox and your ships): drag a part from the list onto the hull, `R` rotates while dragging, a ghost shows fit, the change to the totals and the neighbour effects before you drop; drag an installed part to move it (a real ship does remove then place with retries); drop it off the hull to take it out.
- **Views:** Parts, Heat, Energy, Armour, Supply, Links. Hover a part to see what affects it and what it affects; the Links view draws arrows from cause to target with the percentage (green boon, red nerf).
- Test: `garage-editor.test.js` (3). Browser checks: drag to place, rotate, move, every view, hover; the drop on a real ship sent `installPart` with the cell and rotation.
- Audit: `docs/POLISH_AUDIT_AND_PLAN_2026-11-30.md` (marketplace, crash to crystal, weather and crystal rain, garage, unfinished items, what is data only). Weather in the MMO and crystal rain do not exist yet; the plan is in the audit.
- Tests: 233 pass; 5 fail and none is new (3 server spectator tests and `perf-overlay` also fail on build 16; `diagnostics-live` and `geographic-weather-live` need a broker).

## 2026-11-30 — Build 20: condition rules, minimum hull size, rebooter and droid bay

- `conditionRules` list in the catalogue and `core-types4-condition.pack.json`: per part type, performance as condition falls, disable and break thresholds (percent), overheat behaviour (offline-auto, offline-manual, damage), auto-rebootable, and repair rules (field or dock only, material, cost). `Catalogue.conditionFor(type)` merges all, category, tag, id. Data only: the simulation does not read it yet.
- `minSize` on a part type: cloning station needs a hull of size 0.5 or larger; refused on small craft by the garage and the sandbox.
- New parts: auto-rebooter (a neighbour rule gives a computer `autoReboot`) and droid bay, with art. Small-craft mockup updated.
- Design: `docs/INTERIOR_DAMAGE_REPAIR_AND_VISIBILITY_2026-11-30.md` (hit tracing, shields by weapon class, sleeping interiors, droids, scanner grades, worker plan).
- Tests: components 18 pass (new: condition rules and minimum hull size).

## 2026-11-30 — Build 19: square tiles, small-craft parts, hull library; zip fixed

- **Zip fixed.** Builds 17 and 18 were packed with a command that skipped every folder named `data`, so the component packs and `node_modules` were missing. Build 19 contains everything, including `node_modules` and `nats-server.exe`; no `npm install` is needed. Checked by extracting to a clean folder and running the component tests and a game start from it.
- **Square, uniform tiles.** `grid.cell` (hull units per tile) on a hull makes every tile square and the same size; the grid is centred on the outline. The seven small craft use 0.22. Larger hulls keep their stretched grids. `Layout.gridMap`, `Layout.exposed`; tool `tools/square-hull-grids.cjs`; pack `core-hulls2-square.pack.json`.
- **Small-craft parts** (`core-types3-small-craft.pack.json`, `tools/build-small-craft-pack.py`): five multi-tile engines (2x3, 3x2, plus, L, 1x3), manoeuvre modules with numbers (boost, bank, air brake, loop, strafe, flare, barrel roll, dodge), heat parts (pipe, pump, exterior radiator, tank, vent), heat-sensitive parts (flight computer, cloning station) and a plasma capacitor; 11 neighbour rules. New art for all 18 in `assets/components/ext`.
- **Exterior parts.** Parts tagged `exterior` cool only through tiles touching open space.
- **Browser pack list.** `data/index.json` did not list the packs added since build 16, so the browser would not have seen them. It is now generated (`tools/write-pack-index.cjs`) and a test fails if it disagrees with the folder; the art ext list is written by the art tool as a pack.
- **Hangar.** Ship pictures are the real hull outlines; "Hull library and sandbox" lets you try any part on any small hull (free, local, nothing saved).
- Docs: `docs/SMALL_CRAFT_PARTS_MANEUVERS_AND_HEAT_2026-11-30.md`; mockups `docs/fleet-mockups/small_craft_mockups.html`.
- Tests: components 17 pass (3 new: pack index, square tiles and exterior rule); circular suite unchanged.

## 2026-11-30 — Build 18: fleet doctrine data (tiers, weapon roles, mockups)

Owner: five size tiers with naval names, typical ship roles, what components can make each hull into, boarding, atmosphere ships, radiation reactions, crystal cores, GPU effects.

- `core-fleet.pack.json`: Huge and Titan size anchors, naval names on every tier, hulls Bastion (battleship) and Leviathan (titan).
- `core-types2-roles.pack.json`: every weapon now has its own damage, fire rate, range, arc and heat (they all shared one placeholder before); `intercept`, `guided`, shield, field projection, radiation storage and scanner depth stats. Heavy guns scale damage with area, light guns with length.
- `tools/fleet-mockups.cjs` builds `docs/fleet-mockups/fleet_mockups.html`: 17 example ships on real hull outlines with summed output.
- Design: `docs/FLEET_DOCTRINE_V0_2026-11-30.md`.
- Tests: `components.test.js` size-scaling test updated for per-type damage scaling. No game logic changed; the new hulls and stats are catalogue data only.

## 2026-11-30 — Build 17 fix: slow first start of the cargo store

- `runtime-host.js` `health()` waited only 1.5 s for the cargo store process, so a cold start on a slow machine ended in `NatsError: 503` (no responders). It now waits up to 30 s (`CIRCULAR_HEALTH_WAIT_MS`) and, if the process exited, fails at once with a clear message.
- The zip does not include `node_modules`: run `npm install` in the game folder first (the launcher says so).

## 2026-11-30 — Mini MMO v1 master build 17: garage inside view on the real hull outline

Owner: bigger inside view with a square grid over the detailed top-down outline of each ship type; all ships imported from the old garage; place components using the outline; buy components at the market; rotate parts; see the total output.

- **Hulls are data.** `shared/components/data/core-hulls.pack.json` holds 15 hulls imported from the old garage (outline polygon, grid, front, size class, role). Packs can add, replace or remove hulls. Every ship, Rooks and miners included, gets a layout from its hull (`layoutFor`), not only the dropship.
- **Placement uses the outline.** `Layout.cellInside`, `findPlacement` (auto-place starter parts on cells inside the hull) and `totals` (summed output after neighbour pros and cons). Parts that do not fit are reported, never silently dropped.
- **Inside view** (`aa-garage-editor.js`, Hangar page): large editor, square grid over the hull outline, hull front marked, hover preview, `R` rotates in quarter turns, click a cell then Place, click an installed part then Remove, live totals panel, parts in storage listed by catalogue name, rank and stats. Built-in parts are shown but cannot be removed.
- **Privacy kept.** The ship-level `layout` and installed part positions are still stripped from the shared snapshot and sent only to the owning seat (`private-view.js`).
- **Bridge.** Supplies the catalogue, per-ship `hullId`, `grid`, `layoutItems`, part `typeId`/`rank`, and sends `installPart` with the chosen rotation.
- Tests: `components.test.js` loadout test now places the starter parts on the hull (15 pass). Full suite 227 pass. Remaining failures are not from this build: 3 server spectator tests and `perf-overlay` (`gpuOnlyWorld`) also fail on build 16, and the two `*-live` tests need a running broker. Browser check of the inside view: outline, grid, pick, rotate, place produced `installPart` unit 0 serial 7 x 5 y 0 rotation 90.
- Not built yet: station shop that mints new parts (market sells player-listed parts); multicrew inside view and movement; interior scanner. All three are recorded in the Bible, section 14.
## 2026-11-30 — Mini MMO v1 master build 16: install parts in the carrier, repair bay drives the garage, typed and ranked parts
Owner: do both (repair bay into the garage, installing components from the Hangar page); keep it scalable, modular and growable.
- Parts now have a type and a rank. Every part recovered from a crystal is rolled from the data loot table `surface-find` (`core-loot.pack.json`): a part type picked by weight among everything matching the entries (any id, category or tag), and a rank that is any real number between the table's min and max (so in-between rarities occur). The roll is deterministic for the economy and serial. A later pack can add or change tables and entries.
- Install, remove and move parts in the carrier's layout. The layout is the carrier's base layout (the data starter, a pack, or `settings.loadouts`) plus the parts a pilot installed in its hold. New commands: `installPart` with x, y and rotation (the old custody-only install still works without a position) and `uninstallPart`. The owning worker checks the placement against the real layout and the real part (inside the hull, no overlap, a part you own, carrier in orbit); the cargo store commits it (new effect kinds `placePart` and `uninstallPart`, one receipt each, safe across a lost receipt and recovery). The cargo store is the single record of what is installed and where; the worker re-derives the carrier's capabilities whenever the installed set changes.
- Capabilities from components, now for charging AND repair: every recharge bay gives charge slots and charge rate; every repair bay gives repair rate and an efficiency; neighbours add pros and cons (capacitor, radiator beside a recharge bay; battery beside a repair bay). No hull size, bay count or slot count is capped in code (six installed bays on a 40 by 40 hull give 12 slots in the tests).
- Garage uses the bays: a service is offered only if the carrier has the matching bay; price = base / efficiency (base $5, minimum $1, so better bays are cheaper); it takes time: recharge and repair progress each tick at the bays' speed and the service finishes (and is acknowledged) when done; progress is kept in the ship itself so a restore from a checkpoint carries on. Default starter layout now has a recharge bay, a repair bay and a battery.
- Hangar page: the layout grid is the hull's own size (the carrier's 16 by 14, any size works), built-in parts and your parts show names, sizes, rarity (including in-between ranks such as "Rare +0.5") and stats from the component catalogue; Place installs the selected part at the selected cell, Remove takes an installed part out; Market lists parts by name. The grid and placement code no longer assume 8 by 5.
- Tests: 173 pass, 0 fail, 0 skipped (build 16 total; 11 new in `circular/install.test.js`: typed and ranked parts, install order rules, capabilities from installed parts with no ceiling, repair offer and price from bays, and a real coordinator run of install, lost receipt, recovery and removal); live checks with a real broker: `tools/e2e-install.cjs` (layout in the frame, every part typed and ranked, a foreign part cannot be installed, game continues) and a browser check of the Hangar grid and Place command. A full live install of an owned part needs a Rook to dock with a recovered part, which is awkward to script; the coordinator test covers it.
- Interiors are private to the captain (same build, owner: other ships should not receive or draw your interior, to save speed). The shared snapshot every screen receives no longer contains any ship's layout or where installed parts sit; the gateway splits those off (`prototypes/02-combat/private-view.js`) and sends each seat a small `priv` event with only its own, and only when it changes; the owner's screen merges it back in for the Hangar. Other players' parts still show type, rank and state (so the market works) but not positions. Checked live (the shared snapshot has no interior, the private copy arrives, the Hangar shows the 16 by 14 grid) and in tests (`private-view.test.js`, including a gateway test with two screens).
- Components for sale in the market at the seller's price: listing a part takes a price (any whole number of credits, 1 or more, no ceiling); the buyer pays that price to the seller through the cargo store (new effect `listPartPriced`; the old unpriced listing still costs 1); unlisting or buying clears the price; the Market page lists parts by name, rarity and stats with their price, and the list dialog's price is sent. Tests in `circular/install.test.js` (price rules, payment, can't afford, the effect passes the transaction rules).
