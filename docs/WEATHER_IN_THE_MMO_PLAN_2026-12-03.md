# Weather in the MMO, and crystal rain: plan

Status: plan, 2026-12-03. Polish item from `POLISH_AUDIT_AND_PLAN_2026-11-30.md` section 3.

## What exists (checked today)

- `prototypes/shared/wx/global.js`: the sky simulation. Four gases (cinder, bloom, brine, halo), 12 parcels each, seeded wind, cohesion and repulsion. It is **deterministic**: two copies with the same seed give the same `stateHash()` after 600 steps. One step costs about **0.04 ms** on this machine; a whole-sky keyframe is about **1.6 KB**. `fronts()` finds the seams between gas pairs, with each seam's length, centre and share of the sky.
- `field.js`, `render.js`, `gpu.js`: sampling and drawing (used by the older combat server and the `08-weather` viewer).
- The ten named pair-events (The Forge, Sinkmaw, Overbloom, Flashover, Quench Fracture, Wildfire Front, Detonation, Frost Lattice, Squall, Pollen Storm) are names only; their conditions were waiting on a "v12 spec" that was never received.
- The game bible (R13, section 16.6) already asks for "natural crystal formation at certain seams", created only by the authority, idempotent, and counted against farming. Its open question is which seam pairs make crystals.
- The durable MMO refuses any weather setting today (`UNSUPPORTED_WEATHER` in the coordinator and the worker).

## Plan, in order

1. **Sky in the durable game.** Each combat worker steps its own copy of the sky from the world seed, one sky step per battle tick (or every Nth tick), and keeps the sky's parcels in its checkpoint (about 1.6 KB). Both workers compute the same sky because it is deterministic, so there is no new worker, no bus traffic and no recorded input. Replay and crash recovery get the same sky. The coordinator's weather refusal becomes a check that both workers report the same sky hash.
2. **Show it.** The sky keyframe goes in the snapshot every few seconds (1.6 KB), and the existing renderer draws it on the surface map.
3. **Crystal rain.** At the chosen seam pair, when that seam is long enough, crystals form at deterministic points along it, once per time window (for example every 30 seconds). Each rain crystal has a fixed id from (round, window, index), so a restart can never make it twice. It is created as a durable effect in the cargo store, like any other value, and appears as a normal minable crystal with its position. Caps per window and per round stop farming.
4. **Effects on ships** come last: they need ship colours from crystal cores, which are not built. Until then the weather is visual plus crystal rain.

## Acceptance

- Two workers, same seed: identical sky hash every tick (test).
- A world restarted mid-rain creates no duplicate crystals (test, then live).
- Tick cost: sky step plus seam check measured with the per-stage timings; expected well under 1 ms.
- Owner sees zones moving on the surface map and crystals appearing along the chosen seam.

## Decision needed

Which seam pair rains crystals (and whether it takes one of the ten event names).
