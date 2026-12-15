> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# GPU ship rendering experiment

## How to use
- Press **B** in the game to switch between WebGL2 ship bodies and the original Canvas 2D bodies. (Key events are ignored while typing in inputs.)
- Press **G** to display renderer mode and instanced draw-call count.
- Press **V** to switch GPU/CPU *weather*; **Z** toggles weather visibility. These are independent from ship renderer.
- `/perf-history.html` in a second tab captures renderer selection and can export a JSON performance report. Compare identical zoom, ship count, weather setting and camera mode over >=20 seconds each.

## Technical design
- All graphics are 2D triangles, assembled once per class from repeated hull, wing, canopy, engine and weapon geometry.
- WebGL2 batches ships by class using `drawArraysInstanced`. One draw call per class with visible ships. Instance attributes: x/y, heading, scale, tint and crystallization amount.
- Same GPU mesh represents normal and crystallizing ship bodies by adjusting material colors. No new sprites or texture loads.
- Existing simulation determines every position, health, missile and hit. No collision/damage or NATS rules changed.
- Transparent GPU canvas is an independent overlay above the Canvas game world and below the interface. Canvas still renders health rings, labels, weapons, hazards, bullets, and selected indicators.
- Bubble camera and fleet mode use Canvas ship bodies so the existing magnified-camera and custom paint paths stay intact. If WebGL2 initialization fails, original Canvas remains available.

## Future stages
1. Profile 1000 ships, same zoom, weather ON/OFF, ships GPU/Canvas; collect exported JSON.
2. Move health rings and projectiles to instanced rendering (more significant main-thread reduction), with fallback.
3. Keep ship parts as damageable data components, and derive cosmetic polygon geometry from fitted upgrade parts.
4. Introduce crystal wreck geometry reuse and batched static salvage.

## Caveats
WebGL2 support does not guarantee speedups: GPU/Canvas layering creates a composite cost; client FPS, GPU usage, and CPU render time must be measured. Model shape changes are only visual in this experiment. Instanced draw calls are not per-object operations; instances still consume vertex and fragment throughput.
