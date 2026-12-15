> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Amann Assault — Component Foundry V2
Orthographic overhead vector asset library. Open `preview.html` directly in a modern browser. The interactive connection bench is a visual test environment, not the game simulation.

## Contents
137 assets: all 98 V1 identifiers preserved plus 39 connection tiles (13 pipes, 10 conveyors, 7 corridors, 9 bulkheads). Each has four square SVGs with 128×128 viewBox: neutral `base`, recolorable `rarity-alpha`, fixed `detail`, and default composite `icons`. Transparent outside artwork; connector art reaches tile edges where applicable. No perspective or isometric extrusion. The artwork is an editable production-style placeholder library, not final commissioned game art.

## Use in the game
Serve this directory with the UI assets. `manifest.json` is the primary machine-readable registry; `asset-map.csv` and `asset-map.sqlite` provide equivalent metadata for integration. `v1-compat.json` retains prior identifiers and aliases. Import `createComponentArt`, `setComponentTint`, `setComponentRotation` from `component-art.mjs` and load `component-art.css`. Pass the manifest and asset ID; set the rarity or custom hex tint using the helper. The alpha layer only recolors the main material; fixed category details stay unchanged. The composite SVG is the default common-color icon, not dynamically recolored when loaded as an ordinary image. For direct SVG composition, render base, apply the alpha mask to the rarity color, then overlay details. Keep square artwork independent of logical multi-cell footprint. Equipment footprints remain unspecified until authoritative component definitions supply them.

## Connections
Tiles have proposed one-cell footprints, cardinal ports, direction, center coordinates and system identifiers. `ports.mjs` rotates ports and routes in 90-degree increments and checks neighboring compatible ports; closed gates block traversal. Conveyors distinguish inputs and outputs; isolated crossings preserve separate routes. Walls and walkable passages are documented separately. These are proposed editor-side visual connection rules, not approved resource-flow rates, collision rules, pathfinding, power networks or authoritative game logic. Use game service validation for installation and operation. No game source, databases or NATS behavior changed.

## Verification
See VALIDATION.txt, BROWSER_RESULTS.txt, test-ports.mjs, test-browser.py and validate.py. Python generation scripts are supplied for iteration (may require Pillow/CairoSVG and Playwright for previews/tests). Runtime assets and the standalone preview need no Python installation. The browser preview was tested with Chromium, not inside the live game.
