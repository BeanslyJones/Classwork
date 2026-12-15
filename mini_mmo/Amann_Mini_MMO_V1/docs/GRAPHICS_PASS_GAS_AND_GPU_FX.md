> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Amann Assault — GPU FX and atmospheric gas pass (experimental)

## Scope and compatibility
This patch extends **Amann_Assault_Two_Workers_Perf_Monitor_Fix**. It is a **visual-only** pass. It does not alter authoritative combat timing, NATS subjects, AI defaults, ship damage, projectile physics, sharding, the game's two-worker launcher, or server-side weather. The LEGO-style modular ship silhouettes are retained.

The mine-layer ship, attachment-rule dataset, orbital/descent minigame and orbital HUD concepts are **not implemented** in this graphics pass. No crystal assets are added.

## Implemented

1. **GPU projectile/impact renderer** (`prototypes/02-combat/projectile-gpu.js`): WebGL2 instanced camera-facing quads, a single draw call for bullets, missiles, rockets, torpedoes, muzzle flashes and detonation shock rings when there are visible instances. GLSL soft alpha glows, shaded tracer tails, variable projectile colors. Simulation owns trajectory, collisions and damage. Dormant enemy torpedoes remain hidden; tactical torpedo search cones remain Canvas elements. Canvas bullet and ring renderer is still available as fallback.
2. **Engine shader wash** (`ship-gpu.js`): one tapered vertex-alpha triangle at each existing engine module, included in the ship mesh and **not** an extra ship draw call. Varying brightness at vertex shader frequency with no particle emitters or textures. No geometry complexity increase at runtime beyond three vertices per engine.
3. **Atmospheric foreground gas veil** (`shared/wx/gpu.js`): translucent gas field **above ships and bullets**, rendered with one full-screen WebGL2 triangle at **half-resolution**. Shader color mixes four weather gases and emphasizes contact seams between fields with narrow borders. Gas opacity defaults to **16%** (adjustable 0–40%). The foreground reuses the **exact same sampled RGBA gas field** as the background; the second view gets a texture upload only when the existing cache is refreshed (roughly 5 Hz or on major camera changes). No extra weather field sampling per frame or gas physics. The background shader still sits below ships. Makes ships appear immersed/under a tinted layer without implementing actual 3D height or wakes.
4. **Graphics control panel** (`combat.html`): GPU bullet toggle, gas foreground toggle, gas-strength slider and keyboard shortcuts. These controls are at the top of the side panel and the large game instructions are collapsed into a details drawer. Gas automatically starts visible in ordinary gameplay **when WebGL2 is available**. On devices without WebGL2, the existing CPU/Canvas behavior is preserved; weather visibility remains stress-mode automatic unless enabled by Z.
5. **Diagnostics and static route**: the gateway serves the new GPU script. On-screen `G` performance overlay includes GPU projectile instance/draw-call count and gas status; performance-history samples include projectile renderer and gas strength.

## Controls
- **Settings panel → Graphics · Performance**: toggles/slider (AI toggle unaffected).
- `J` — GPU or Canvas projectile rendering.
- `K` — hide/show foreground gas tint.
- `Z` — hide/show all weather.
- `V` — GPU or CPU background weather (foreground veil requires GPU weather).
- `B` — GPU or Canvas ship rendering.
- `G` — performance overlay.

Performance note: GPU instancing reduces browser-side draw-call submission compared with thousands of individual 2D draw operations, but the added WebGL2 context and fullscreen gas overlay also have costs. **No measured FPS speedup is claimed** until testing on the actual player PC with the same zoom/ship count. Use the above controls to compare.

## Installation
1. Extract the entire ZIP into a NEW folder. Do not merge old and new files; ensure `projectile-gpu.js` and `shared/wx/gpu.js` are present.
2. Leave the existing NATS broker running at localhost:4222. Close the old gateway/simulation/weather windows (Ctrl+C is preferred).
3. In the new `Classwork` directory run `npm install` if dependencies are not installed.
4. Run `start-two-workers-experimental.bat`, then visit `http://localhost:8080` on your PC. The ordinary `start-distributed.bat` remains available.
5. For comparative profiling, open `http://localhost:8080/perf-history.html` in a second tab and export samples with `G` on.

## Verification and limitations
- `node --check` passed for changed JavaScript and inline game script.
- `node prototypes/02-combat/visual-pass-smoke.js` passed with mocked WebGL API calls; this covers buffer use and texture-cache sharing but **is not real GPU shader compilation**.
- `play-shard-smoke.js`, `no-autonomy-smoke.js`, `live-shard-smoke.js` passed.
- Headless Chromium in the current testing environment disables WebGL2, so Canvas fallback was rendered and exercised, with no page exceptions. The real GLSL rendering path **still needs validation** on Windows.
- `server.test.js` has three previously known spectator/seat assignment failures, unchanged by this visual-only patch.
- Three-to-four WebGL contexts may coexist (weather background, ship batch, projectile batch, gas veil). This can be relatively expensive on low-end GPUs. Disabling the foreground `K` hides the pass but does not release the context. The next optimization can consolidate the ship/projectile renderers into one WebGL context if profiling shows a cost.
- The front gas tint is a fixed screen-space compositor using a sampled weather field. It does **not** simulate physical depth layers, gas wakes, refraction, or per-ship altitude/occlusion. It is a lightweight visual approximation of immersion.
