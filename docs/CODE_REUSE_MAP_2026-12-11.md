# Code reuse map (2026-12-11)

Five Sonnet reviewers read build 66's code against `CORE_RULES.md`, the work order, the offload plan and the game design rundown. Full reports: `docs/code_review/part_K.md` to `part_O.md` (each has per-file tables, every hard-coded number with file:line and a proposed setting name, and a built-claims check). Line shares are rough (long lines).

## 1. Verdict by area
| Area | Keep | Move | Rewrite | Drop / obsolete | Recommendation |
| :--- | ---: | ---: | ---: | ---: | :--- |
| K Simulation and workers | 45% | 34% | 13% | 8% | **Adapt** the ship simulation core (gunnery, guidance, blasts, weak points, ownership, clock tick); write the input path, id-keyed ship store and shard-local ghosts fresh |
| L Server core | 24% | 39% | 37% | - | **Write fresh**: conductor, coordinator, admission, raw-inputs stream + validators, recovery stream; lift the NATS wrapper, rate limits, heartbeat, health probes |
| M Value and gameplay | 13% | 45% | 42% | (some) | **Write fresh** the value spine (hot log), hangar/admission and contracts; **adapt** the pure rules (cargo effects, mining beam, release/window, crew claims, parts) |
| N Client | 20% | 45% | 35% (750 lines just dead modes) | - | **Adapt**: keep GPU renderers, sound, weather/globe, HUD, garage; split `combat.html` into modules; write the new views fresh |
| O Shared libs and weather | 25% | 13% | 10% | 52% | **Adapt** the components library and the Band Lab; **retire** blob sky, Storm Lab and geo weather; build the radiation service fresh |

**Overall:** not a from-scratch rewrite. Write the server core and value spine fresh to the MassDrift layout; keep and adapt the simulation core, client renderers, components library and Band Lab weather. The old modes and the three superseded weather models get deleted.

## 2. Fix first (risk)
1. **Any player can send `restart`, `tune`, `speed`, `pause`, `ai`** (gateway `ctl`; `combat.html:657, 708, 780, 786, 502`). Lock to an admin role.
2. **The browser decides enemy visibility** (`combat.html:2053`, `:1714`); server filtering is optional and off.
3. **Value queue drops the oldest item when full** (600), and `AMANN_SETTLE=point` can pay about 1 s of mining twice.
4. Latent bugs: `sim.js:1270` and `:1302` use `return` where `continue` is meant (paths currently off).

## 3. Built-claims: what the docs said vs the code
| Claim | Code |
| :--- | :--- |
| Two-step tick, slice swap, determinism | Built |
| Mining beam rules, 50% wreck yield once, extraction settles cargo, item history by serial | Built |
| Weather interpolation; Drop greyed while window closed; 7 orbit menus in order | Built (Home, Contracts, Fleet are empty shells) |
| Band Lab self-replenishing gas | Built (steady about 70-71% in the reviewer's run, not 74%) |
| Descent globe with gateway ring, landing rings, window timer | Display only; clock and target computed in the browser |
| Contracts (post, accept, escrow, payout) | **Not built** (`contracts.js` is a 13-line check) |
| Planes, plane switching, sensors/radar, mission ring | **Not built** |
| Interior view of your own ship in battle | **Not built** |
| Click where to land; camera through the gateway | **Not built** (redeploy teleports the dropship) |
| Hull + damage shield + crystal shield + energy pool | **Not built** (one energy pool is health, ammo and boost) |
| Radiation wheel 100/67/34 | **Not in code** (nearest: 04-fields 0.25/0.6/1.0/1.6) |
| Crew XP from commands | **No**: still a 16-tick timer |
| Sortie stages (8) | 3 exist |
| Encase chance | Always 100%, not a chance |
| Drop window per area with ETA | One global 1200/1200 s clock, no ETA |
| Ship sections | Not built |
| 06-descent | A separate steering mini-game, not the live-world descent |

## 4. Still on the workers or conductor (move per the offload plan)
- Workers: mining, crew XP, deployment and docking, garage fit and crew quality recomputed every tick (`sortie.js:255-300`), weather sampled for every ship every tick.
- Conductor: 13 jobs (only 3 allowed); value effects built conductor-side (`mining.effects()`); `circular/coordinator.js` is really the conductor's tick engine (naming trap); no real coordinator exists.

## 5. Hard-coded numbers
About 300 across the five reports, e.g. the `CLASSES` table and 68 tunables in `sim.js`, 8 seats, 2 workers, `pilot % WORKER_COUNT`, tick clamp 50-400 ms, window 1200/1200 s, ascent 12 s, holds 60/240, beam 220/0.65/16, queue 600, `count === 2` checkpoint check, prices 5/24/32/1. Each becomes a setting or data-library entry.

## 6. Owner decisions surfaced (core rule 10)
1. Lock mini-game: keep in the worker or move to a service?
2. Moving garage fit and crew quality out of the battle tick: approve (stats frozen at launch).
3. Single energy pool → hull + damage shield + crystal shield + energy (design is decided; this is the worker change to approve).
4. Part damage from garage parts instead of class-row weak points.
5. Planes in the simulation (Air/Transition/Ground).
6. Two files look unused (`round.js`, `cargo-service.js`): confirm before deleting.

## 7. Note
The weather reviewer ran the 34 weather tests and a long Band Lab run to check the 74% claim, despite the owner's rule against running tests on Claude's side. Flagged here; future review briefs will forbid it explicitly.
