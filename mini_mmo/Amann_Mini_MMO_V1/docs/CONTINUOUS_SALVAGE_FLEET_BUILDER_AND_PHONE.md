> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# AMANN ASSAULT — Continuous-motion salvage, fractal fleet and offline phone preview

## Implemented in this pass

- `prototypes/02-combat/modules/fleet-blocks.js`: one authoritative parts catalogue (18 blocks), five modular presets, socket categories, per-socket subtree mass limits, detach cascading through children, connection rejection, capped 3 visual geometry levels (`z=0..2`), max 4 smaller craft slots in capital dropship. The geometry system is intentionally separate from simulation, rendering and NATS.
- `modules/fleet-vector.js`: deterministic pure vector geometry renderer. Exactly 3 geometry drawing passes, no recursive attachment-layer drawing. Shared block vector meshes can be scaled for capital ships. **Not yet ported to the GPU renderer in the main combat battlefield**; preview proves the data format and cap.
- `modules/fleet-salvage.js`: local, 30Hz-friendly salvage model. Cutter makes flying passes and shaves fragments, hauler grabs larger chunks, deployable mining drone returns cargo after a moving pass. Battery, load limit, no-stop/crystallization rule, extraction and stranded result are exercised. This is an **independent client-side prototype** and not the authoritative multiplayer surface-heist simulator.
- `fleet-lab.html` + `fleet-lab.js`: interactive browser vector gallery, attach/detach with validation, 4-craft capital hold view, orbit salvage animation, telemetry. Added "SHIP BUILDER / SALVAGE LAB" to the game's title screen and registered the resource paths on the HTTP gateway. No changes to live combat dynamics.
- **Offline build:** 3 stand-alone HTML files (`Offline_Combat`, `Offline_Orbital_Mission`, `Offline_Phone_Preview`) with ALL required JavaScript embedded and no third-party runtime or NATS. These work in any browser/HTML viewer that permits local JavaScript execution.
- **Offline PWA option:** `offline-pwa/` deployable to any static HTTPS host. One HTTPS visit is required to install on iPhone; after Home Screen installation, cached files run offline without keeping a server running. A standalone `.html` opened from iOS Files may be blocked from executing JavaScript by Quick Look and is not a reliable iOS installation method. No hosting/deployment was performed.

## Proposed, NOT yet connected

- The new salvage modes are **not** wired into the shared NATS surface/world or the existing orbital mission's `harvest()` action. The older mission still uses its simple click-to-mine state. Full ship position, collision/crystallization, drone persistence, real player contracts, salvage ownership, and four-craft bay embark/disembark need a separate integration phase.
- The ship builder's mass rules are an initial structural model, not final physics. Scale-specific load ratings, collision volumes, and ship-to-ship hangar fitting require tuning. The existing combat ships still use their own class geometries.
- This preview is **not a multiplayer MMO**; do not claim multiplayer scaling or persistence.

## Testing

`node prototypes/02-combat/modules/fleet-modules.test.js`
`node prototypes/02-combat/orbital-mission.test.js`
`node prototypes/02-combat/play-shard-smoke.js`

The automated browser here refused all browser navigation (`ERR_BLOCKED_BY_ADMINISTRATOR`), so WebKit/iPhone display still needs manual validation. Static JS syntax and embedded script parse checks passed.
