> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Amann Assault R15 — Integrated Modular Sortie
**Date:** 2026-11-24  
**Baseline:** R14; separate installation, no database reuse.  
**Status:** Linux/Node integration-tested and in-memory Chromium-rendered; Windows owner playtest pending.

## How to start on Windows
1. Extract **Amann_Assault_R15_Integrated_Modular_Sortie_2026-11-24.zip** into a fresh directory (not over R12, R13, or R14).
2. Install **Node.js 22.13+** if necessary; native `node:sqlite` is required.
3. Double-click `Classwork\START_R15_INTEGRATED.bat`.
4. Open **http://127.0.0.1:8094** (not 8093, which is R14).
5. At the station, load/unload ship parts as needed; click the center planetary map once to launch. The game starts descent directly without orbital alignment, camera 100x -> 1x. Steer with A/D, arrows, or the slider.
6. At the surface, click one of your blue fighters to select it and click the map to order a direction; dodge/refocus from combat controls. A moving mining cutter runs separately; pack recovered crystals after its run yields at least one. Then choose Launch extraction -> Dock & credit cargo. Optional commodity sales grant **test credits only**.
7. To try module isolation, use the checkboxes in the Mission Control column. Turning off a running module pauses it without deleting its saved state. Disabling a module before launching also prevents it being instantiated in that sortie; enabling it later only affects NEW sorties. Core settlement and ownership cannot be disabled.

**Storage:** Default Windows launcher DB = `Classwork\data\r15-integrated-preview.sqlite`, unique to R15; port 8094. Previous R12/R13/R14 saves are neither imported nor altered. Keep the command window open, Ctrl+C to shut down.

## Module switches (operator controls; ONLY loopback-local preview)
| ID | Switch off behavior | Re-enable behavior |
|---|---|---|
| `combat` | Pause authoritative combat ticks/commands, preserve saved checkpoint | Resume if mission opted in at launch |
| `salvage` | Pause cutter/drone simulation; preserve recovered count | Resume saved run if opted in |
| `weather` | Stop environmental penalties and combat weather modifiers; preview without radiation drain | Re-sample deterministic weather if opted in |
| `rescue` | Block drafting a rescue alert | Permit drafts if opted in; not a live rescue matchmaking service |
| `wreckRecovery` | Reject additional physical wreck claims; no inventory deletion | Permit local wreck pickup if opted in |
| `market` | Reject station commodity sales; preserve items/wallets | Resume test-credit sales |
| `mapVisuals` | Hide procedural terrain drawing only | Render terrain again |
| `combatVisuals` | Hide battlefield overlay only, NOT authoritative combat | Render battlefield again |

Environment boot guard: `AMANN_DISABLE_MODULES=combat,salvage` forcibly disables named modules and prevents browser re-enabling them until process restart. Invalid module IDs fail startup rather than silently being ignored. The local preview has eight switches; the separate `ops` dashboard also starts/stops NATS, weather, combat workers, and this R15 preview as independent processes. These are **different control planes**.

**Non-disableable invariants:** authenticated local session binding, ownership validation, mission/operation idempotency, credit/inventory transactions, SQLite audit events, cargo reservations, deterministic mission state, anti-dupe checks, and authoritative settlement.

## Integration accomplished in R15
- Direct map-click deployment reuses existing orbital mission, R14 map/camera and original 06 descent simulation.
- Existing 02 combat `Sim` is attached to each sortie as a server-authoritative battle with tested compressed deterministic checkpoints and owner-only player commands. Existing NPC guns operate under server logic; no external multiplayer player authority granted.
- Weather effects use R12 geographic preview sampled at mission target; surface energy drain and existing `Sim` weather speed/energy/range/quality hooks are connected to the same sample, independently disableable.
- Existing moving cutter/drone salvage run tied to a persistent sortie; `harvest` can only package actually recovered material (requires motion; server checks energy and hold capacity).
- Wreck locations are persisted in a separate integration table; retrieval requires physical proximity to the drop region, and settled cargo stays protected by ownership, manifest reservations and idempotency.
- Safe extraction returns original items with recorded ship condition and recovered commodity cargo to station; an abandoned sortie creates a wreck. Preview sale values are fixed server-side.
- Local module registry is SQLite-backed, with durable flags, mission-pinned capability choices and immediate runtime pause/resume for enabled sorties.
- R15 preview was added as an independently startable/stoppable service in the old ops supervisor (port 8095, a separate DB when launched there).

## Scope boundaries — not yet complete MMO implementation
This is **one integrated playable LOCAL SORTIE vertical slice**, not the entire Amann Assault MMO. The shared NATS two-phase simulation, mobile elastic workers, 8,000-player / 75-ms capacity, cross-player multi-host battlefield, shared-live weather tile subscriptions, three combat layers, multiplayer boarding/interiors, 3D-style descent artwork, player merc contracts, REP/reviews/tribunals, social journalism, fractional fleet hiring, full component ship builder/thermal/crew damage, and real player-driven markets are **not implemented by R15**. They are tracked in the Game Bible and roadmap. Preview combat uses a tiny seeded encounter and a 2D map overlay, not the full WebGL2 fleet-battle presentation. Rescue requests remain local drafts; preview wreck proximity is based on angular drop location, not final space-time ship-to-wreck interception.

Do not put this server on the public Internet. Loopback-only HTTP/cookie authentication is for testing and is NOT production account security, multiplayer ACLs or cheat protection.

## Verify the build
Run `Classwork\RUN_R15_TESTS.bat` to execute standard combat, weather, fleet, inventory, orbital, geographic and R15 integration suites. This sets `SEATS=2` for the original two-seat spectator test fixture rather than changing game defaults. On Mac/Linux: `cd Classwork && npm run test:all:r15`.

Tests covered: map->descent->surface->combat->moving salvage->extraction->station inventory, idempotent receipts, deterministic combat restore, unauthorized player commands, weather off/on bridge, module kill switches and boot-deny settings, market disabled on the HTTP endpoint, and distant-wreck recovery blocked. Browser screenshot verification used source-rendered in-memory Chromium controls; **an actual Windows gameplay playtest and production load benchmark are still required.**

## Rollback
Close R15 and launch unchanged R14/R13/R12 in their original folders. No migration or overwrite happened. Stop separate ops R15 preview if it occupies port 8095. The source ZIP includes the existing NATS server Windows binary for optional legacy ops; R15 does not require NATS to play its standalone sortie.
