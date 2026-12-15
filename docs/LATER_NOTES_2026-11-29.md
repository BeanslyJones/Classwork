> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Notes for later (not in build 8)

Owner asked on 2026-11-29 to write these down and finish the current build first.

## 1. New in-game GUI and orbital menus
Two owner-made previews are saved in `docs/ui-previews/`:
- `Amann_Assault_Combat_GUI_Preview.html`: surface command HUD (roster, selected craft, energy meter, hold, bay, ascend, self-destruct, cargo drawer). It is a standalone mount: `AACombatHud.mount(io, {...})` with a model (`AACombatModel.project/can/command`) that reads the authoritative snapshot (`deployment.ships`, `mining.orbit`, `mining.ships`, `tick`) and sends the same commands the game already has (`bayOpen`, `bayClose`, `ascend`, `abortAscent`, `mineToggle`, `dropDestruct`). Fields already carry `data-field` names (for example `ship.energy`, `cargo.station`, `world.windowSummary`).
- `Amann_Assault_Command_UI_Preview.html`: Orbital Command (Home, Hangar, Manifest, Market, Contracts, Fleet, repair) with embedded art, about 300 KB.
Integration notes:
- Demo numbers differ from the game: preview shows Rook hold 20 and station 120; real values are Rook 60, dropship 240, station 1000 (decided 2026-11-29).
- The surface HUD's `can()` only knows `rook` and `dropship` roles; miner role, launch, and garage commands must be added with the spec's role check.
- The HUD uses its own window rule (2400 and 1200 ticks hard-coded); use `sortie.RULES`.
- Keep the existing `command-menu.js` / `command-menu-model.js` snapshot binding as the data path; wire the previews to it rather than the demo data.
- New fields need ids and a data source (spec gate G6).

## 2. Weather interpolation
Even at 60 fps the weather looks clunky. Add an interpolation pass: weather is sent at the simulation rate (13.33 Hz) and sampled in steps; the renderer should blend between the previous and the next confirmed weather sample by frame time (and ease the tint slider output). Do this in the client renderer only; it must not change the simulation weather samples or anything saved.

## 3. Servicing rules (decided, build in the garage phase)
- On the surface, repair needs only materials (matching crystals from the dropship inventory); recharge needs energy moved from the dropship batteries. No credits on the surface.
- In orbit, servicing is better, and credits can speed it up.
- Details are in `docs/NEXT_PHASE_REVIEW_TARGET_2026-11-29.md`, section 7.3.

## Update (build 10)
Both UIs are now in the game (surface HUD and Orbital Command overlay, fed from the server snapshot by `aa-orbital-bridge.js`). Still to connect on the Orbital page: repair and recharge from the Hangar, ship sale and purchase, layout editing, contracts, fleet, hiring, radiation and weather values, ship condition, reputation. The lobby still uses the earlier menu shell.
