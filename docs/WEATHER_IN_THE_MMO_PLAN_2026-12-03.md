> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Weather in the MMO, and crystal rain: plan

> **SUPERSEDED IN PART (2026-12-11, build order step 1):** step 1, "workers step the sky", is replaced. Weather never runs inside the battle workers; it is its own scalable service (one planetary simulation, Band Lab), and workers only receive change packets such as "radiation type changed" (`CORE_RULES.md` rule 3, `WORK_ORDER_TARGET_ARCHITECTURE.md` 13i, 13p; to-do section 13 for smoothing and adjustable weather rates).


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

## Decisions (owner, 2026-12-03)

- **Four crystal types, one per radiation.**
- **Victor's crystal:** each neighbour seam rains the winner's colour: cinder + bloom gives cinder, bloom + brine gives bloom, brine + halo gives brine, halo + cinder gives halo. Opposite seams (cinder + brine, bloom + halo) make nothing for now; rare mixed crystals there are a later idea.
- Natural and wreck crystals stay untyped for now (owner earlier: leave the crystals as they are); only rain crystals carry a colour.

## High-strength events only (owner, 2026-12-03)

Crystals form only during a high-strength event, not whenever a seam exists. Measured on the existing sky (one seed, about 10 minutes of sky time): seams are almost always present, but the **push** between two gases along a seam (closing speed, weighted by distance) sits near zero most of the time and spikes now and then.

| Neighbour seam | Seam length typical | Push typical / top 10% / top 1% |
|---|---|---|
| cinder + bloom | 1250 | 5 / 20 / 43 |
| bloom + brine | 925 | 0.4 / 11 / 21 |
| brine + halo | 625 | 0 / 3 / 11 |
| halo + cinder | 400 | 0 / 0.5 / 5 |

Proposed rule (charge and break): each neighbour seam builds charge while its push is high and loses it slowly otherwise; when charge passes a threshold the storm breaks, rains the winner's crystals along the seam (more for more charge), resets and cools down. Deterministic from the seed. Options also on the table: simple threshold, sustained push for N seconds, and requiring both gases to be big enough at the seam.

Open: should each colour rain equally often (each seam judged against its own normal level), or should rarity follow the sky (cinder common, halo rare)?

## Drops decision (owner, 2026-12-03)

**Both gases drop, and opposite seams storm too.** When any seam's storm breaks (all six pairs: four neighbours and two opposites), both gases drop crystals of their own colour. This replaces "Victor's crystal". Every colour then has three sources. Counts per storm and thresholds must be tuned so the economy does not flood; the owner wants handles for all of it, and the sky stirred up (rotation) so storms keep happening.

## Built (build 22): Storm Lab and storms

- `prototypes/08-weather/storm-lab.html`: live sky and storms with 36 handles; copy settings out and paste them back. Screenshot: `docs/fleet-mockups/storm_lab.png`.
- `shared/wx/storms.js`: charge, break, drops for all six seams; deterministic; about 0.1 ms per sky step.
- `shared/wx/global.js`: stir handles (spin, vortices, gusts), off by default.
- Headless 20-minute runs (seed 42): no stir, shared scale: 24 storms, two seams never stormed. Spin 0.6 with 4 vortices: 42 storms, all six seams. Stirred plus gusts, relative mode: 99 storms, colours 168/234/186/171 (cinder/bloom/brine/halo).
- Next: tune in the lab, paste the chosen settings back, then step 1 of the plan (sky and storms inside the durable MMO) and storm crystals as real minable crystals.

## Shelved: absorbed pockets drop crystals (owner, 2026-12-03)

Idea: when a pocket of one gas is enveloped and absorbed by another, it drops crystals too. Finding: the sky forms pockets often (hundreds in 20 minutes) but never absorbs them; a gas's parcels always re-merge with their main body, so there is nothing to detect. It needs a consumption rule first (an enveloped pocket weakens and shrinks; when used up it is absorbed and its gas re-emerges in its main body so the four gases stay balanced). Detection code is in `storms.js`, switched off (`pockets: 0`). Shelved by the owner.

## Planetary rotation (owner, 2026-12-03)

The earlier `spin` only bent motion sideways. New handles in `global.js`: `rotation` (the whole sky streams east-west), `differential` (speed changes with latitude; above 1 neighbouring bands flow opposite ways, like jet streams), `bands`, `rotationGrip`. All off by default. The lab gets a globe view that turns with the planet.

## The weather turns with the planet (build 24)

Owner: "I wanted to see the weather spinning like it's rotating like Jupiter... not scripted... the planet's rotation applied to the weather; it spun right to left; storms still crossed the bands; there were weather patterns" (the R12 geographic model did this). Now: the sky streams right to left under rotation, storms are carried round by it while drifting across bands, the lab opens rotating, and the globe camera is separate and still by default. Screenshot pair 20 seconds apart: `docs/fleet-mockups/weather_turning.png`.

## Coriolis (build 25)

Owner asked for the Coriolis effect from the planetary rotation. `coriolis` turns moving gas sideways by strength x rotation x sin(latitude): poles strongest, equator none, opposite ways in the two hemispheres; storms spin with their hemisphere and fade near the equator. Measured: with Coriolis the north and south curl opposite ways (+1014 / -1161); without it both curl the same way. The Storm Lab is published as a web page: https://claude.ai/artifact/BcUxRYgehFXuw5bBpnh7mf (private to the owner). Screenshot: `docs/fleet-mockups/weather_coriolis.png`.
