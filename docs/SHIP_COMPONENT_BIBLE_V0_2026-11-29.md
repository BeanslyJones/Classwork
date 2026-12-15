> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Ship Construction and Component Bible, version 0 (2026-11-29)

Status: first working draft of the Bible as data plus code, written after the owner's Component Vector Assets V2.1 and the component review. Every number is a placeholder to be changed by playtesting. Nothing here is wired into live combat yet; it is the shared foundation the Hangar, Market, garage, combat and damage code will read.

## 1. Principles (owner's rules)
1. Nothing is hard-coded that playtesting may change: rarity levels, size classes, grid sizes, stats, rules and limits are **data in packs**, not code.
2. **Always open-ended.** Any scale can gain levels above, below or between existing ones; any rule can be added, patched, disabled or removed by a later pack; no entry has a maximum.
3. Add-ons layer on top: later packs override earlier ones. File names under `prototypes/shared/components/data/` set the order, and `index.json` lists them for the browser.
4. Pros, cons and interactions are editable data (section 5).
5. The interior of a ship is private to its captain; the server resolves damage inside (section 8).

## 2. What exists
| Piece | Where |
|---|---|
| Scales (rarity, size), colour and name at any rank, area and length factors | `prototypes/shared/components/scale.js` |
| Catalogue: pack merging, validation, resolving a part at any rarity and size, hangars | `catalogue.js` |
| Layouts: placement, interactions, interior access, directional damage | `layout.js` |
| Art: layered rarity-tinted icons, PNG masks when present | `art.js` |
| Starter data: scales and rules, 97 part types, 42 interior tiles, 6 hangars, 147 descriptions, art settings | `data/*.pack.json` |
| Art pack V2 (137 assets) plus 10 new graphics | `assets/components/` and `assets/components/ext/` |
| Workbench to look at and edit everything live | `/components.html` in the running game |
| Tests (14) | `components.test.js`, run with `npm run test:components` |
| Generators for the starter data and the new art | `tools/build-component-*.py` |

## 3. Open-ended scales
A scale is a list of anchors, each with a real-number rank. **Rarity** starts with Common 0, Uncommon 1, Rare 2, Epic 3, Legendary 4 (the colours from the art pack). Any rank resolves: 2.5 is "Rare +0.5" with a colour blended between Rare and Epic; ranks below 0 darken and ranks above 4 lighten (the rates are scale data). A pack can add "Junk" at -1, "Rare+" at 2.5 or "Mythic" at 7 without touching code or renumbering anything. Rarity changes a part's stats smoothly through in-between ranks (`defaults.rarityEffect`).

**Ship size** starts with Small 0, Medium 1, Large 2. Each class is about **5 times the area** of the one below (owner: 4 to 6 times; the validator reports a step outside 4 to 6 as a warning, never an error). Components, hangars, corridors and hatches scale with it: area-type stats (hp, mass, capacity, thrust) scale with area, range-type stats with length (the square root), rates not at all. In-between sizes (1.5) and further sizes (3, 4...) resolve too.

## 4. Rough pass: sizes at three ship classes
Cells and hit points of some parts (a footprint is authored at the smallest class and scaled to the wanted area, keeping its shape):

| Component | Small ship (cells / hp) | Medium ship | Large ship |
|---|---|---|---|
| Keel core | 4 / 40 | 20 / 200 | 100 / 1000 |
| Reactor | 4 / 25 | 20 / 125 | 100 / 625 |
| Battery | 2 / 25 | 10 / 125 | 50 / 625 |
| Drive engine | 2 / 30 | 10 / 150 | 50 / 750 |
| Rail cannon | 3 / 25 | 14 / 125 | 75 / 625 |
| Turret mount | 4 / 25 | 20 / 125 | 100 / 625 |
| Capital beam | 8 / 25 | 40 / 125 | 200 / 625 |
| Cargo bay | 4 / 35 | 20 / 175 | 100 / 875 |
| Radiator | 2 / 20 | 10 / 100 | 50 / 500 |
| Crystal cutter | 2 / 25 | 10 / 125 | 50 / 625 |
| Pilot cockpit | 1 / 20 | 4 / 100 | 25 / 500 |
| Repair bay | 1 / 35 | 4 / 175 | 25 / 875 |
| Recharge bay | 1 / 35 | 4 / 175 | 25 / 875 |

Hangars (area follows the size scale; each type has its own shape; a hangar's class is the class of ship it docks; miner hangars are 1.5 times the fighter hangar of the same class):

| Hangar | Cells | Door width |
|---|---|---|
| Small hangar | 2 | 1.00 |
| Medium hangar | 11 | 2.24 |
| Large hangar | 48 | 5.00 |
| Small miner hangar | 3 | 1.22 |
| Medium miner hangar | 16 | 2.74 |
| Large miner hangar | 72 | 6.12 |

The "cells" column is the drawn shape; the exact area is `catalogue.hangar(id).area` (2, 10, 50 for fighter hangars and 3, 15, 75 for miner hangars).

## 5. Interactions: pros and cons as data
A rule says who gives what to whom.
- `when`: a **source** and a **target** (by id, category or tag), an optional distance (adjacent by default, or within n cells) and an optional **side relative to the part's facing** (front, right, back, left, measured on the source or the target).
- `effect`: a stat, an operation (`mul` as a fraction, or `add`), a value, optional `rankScale` (better rarity gives a bigger effect), `sizeScale`, who receives it (`to`: target, source or both), `perContact`, and `stack` (`sum` every neighbour, `max` the best one, `once`).

Final stat = (base + sum of adds) x (1 + sum of muls). The workbench's Interaction lab shows which pros and cons applied to each part.

Twelve starter rules: capacitor boosts weapon fire rate (and burst damage when directly behind it); radiator and heat sink cool neighbours; reactor heats and powers neighbours; armour beside critical parts adds soak; a solid block in front of a weapon narrows its arc; cooling beside an engine; scanner beside a cutter; radiation core beside engines; life support beside crew stations.

To change one without touching code, add a pack: `{"id":"tweak","interactions":[{"id":"capacitor-feeds-weapon","$merge":true,"effect":{"value":0.3}},{"id":"radiator-cools","$remove":true}]}`. To add one, add a new entry. Per-cell randomised attributes (the Diablo-style rolls from DECISIONS.md) fit as per-item `overrides`, to be built when component instances exist.

## 6. Corridors, hatches and bulkheads (rough pass)
Interior tiles come from the art pack's connection kit (corridors, bulkheads, pipes, conveyors, each with ports on its edges). They are one-cell items. **Clearance** is data and scales with the ship: a passage that is too tight for a person with tools on a small ship is wider on a medium one.

| Passage | Clearance on small | medium | large |
|---|---|---|---|
| Corridor straight | 1.00 | 2.24 | 5.00 |
| Corridor reinforced straight | 2.00 | 4.47 | 10.00 |
| Corridor service access | 0.50 | 1.12 | 2.50 |
| Maintenance crawlspace | 0.45 | 1.01 | 2.25 |
| EVA hatch | 0.80 | 1.79 | 4.00 |
| Cargo hatch | 1.60 | 3.58 | 8.00 |

Actors that may need to reach a part: Repair drone needs 0.3; Crew member needs 0.6; Engineer with tools needs 0.8; Heavy suit needs 1.4; Large mech needs 2.5.

Access rules: walking follows matching ports between neighbouring tiles; a closed door or a tile too tight for the actor stops the walk; a part is serviceable only if the actor can reach a walkable tile next to it (`serviceAccess`). So a reactor buried behind equipment with no corridor to it cannot be repaired by hand, which is the design's intent. Pipes and conveyors use the same port system for later flow rules (rates and routing are not decided).

## 7. Hangars, miners and doors
Six hangar types with distinct shapes: small, medium, large, small miner, medium miner, large miner. Door width scales with the size scale; a miner door is wider by the same 1.5 area. The door glow rule from the game (amber and small when closed, cyan and large when open, holding its shape) is presentation of the carrier's door state. Rules already built in the game: launching needs the doors open, charging needs them closed, opening them stops charging.

## 8. Hidden interiors and internal damage
Rule: only the captain sees a ship's interior layout. Other players receive hull, position and visible damage only. The owning worker resolves a hit: it takes the angle relative to the hull's front, enters from that side and travels inward cell by cell (`applyHit`), each part on the path soaking some energy and taking damage; empty cells cost nothing by default. Larger ships have more cells, so location matters more. The function is pure and deterministic (same layout, same hit, same result), which suits replay. Not built: wiring it into the combat worker, saving layouts, filtering the snapshot by captain.

## 9. Art
The V2 art pack is used as delivered: four 128-square layers per asset (base, rarity-alpha mask, detail, composite icon), tinted by compositing base, then the mask coloured by rarity, then the detail. **New graphics** in the same style: six hangars, repair bay, recharge bay, crystal converter, crystal separator (`assets/components/ext/`). **PNG masks**: put your alpha PNGs in `assets/components/rarity-alpha-png/<id>.png` and either list the ids in the art pack's `pngIds` or set `pngAll` to true; they are then used instead of the SVG masks, with the same tint at any rank. The art is square and independent of the logical footprint.

## 10. Descriptions
`data/core-descriptions.pack.json` has one plain-language line for each of the 147 assets (parts, tiles and hangars). Edit any line, or replace it from a later pack.

## 11. Not built, and decisions still open
- Exact adjacency formulas, rarity distribution, power routing, heat and coolant networks, flow rates on pipes and conveyors: placeholders only.
- Per-cell random rolls and component instances with serials; component condition and location damage stored per ship.
- Wiring: component-driven stats in combat (charge slots, charge rate, engine effects), hidden-layout snapshot filtering, saving blueprints, the Hangar page reading this catalogue (its hangar-type gallery still has its own copy of the shapes).
- Balance: every number in the packs.
- Whether a component bigger than its hull class is allowed (nothing forbids it today; the footprint just has to fit the grid).

## 12. Update: first wiring (build 15)
Charging is now component-driven: a carrier's layout (`loadouts` in packs, or `settings.loadouts` per world) decides charge slots and rate through its recharge bays and their neighbours; no bay means no charging; nothing caps the numbers. The Hangar types gallery reads the catalogue. Both stay editable data: change a pack, restart the world, and the numbers change with no code edit.

## 13. Update: install, loot and the repair bay (build 16)
Parts carry a type and any-real-number rank rolled from data loot tables. A carrier's layout is its base layout plus the parts installed in its hold (the cargo store is the record; the worker re-derives capabilities when it changes). Charging and repair come from the bays in that layout; prices fall with bay efficiency, speed rises with bay rate; nothing is capped in code. The Hangar page draws the hull's own grid and installs and removes parts. Interiors are now private: the gateway keeps layouts and part positions out of the shared snapshot and sends each captain only its own. Parts can be sold in the market at the seller's price. Still open: rotating parts in the UI, installing into Rooks' own layouts, and the wider catalogue wiring (engine effects, weapons).

## 14. Update: inside view on real hull outlines (build 17) and recorded requirements

Built: hulls as data (15 imported from the old garage), placement and totals driven by the outline, the large inside-view editor (square grid, preview, rotate, place, remove, total output), per-ship layouts for every ship class, private delivery to the owning seat only. Parts are bought on the Market page from player listings (priced, name and rarity shown).

Recorded, not built (owner requirements, 2026-11-30):

1. **Crew inside view and movement.** The captain and multicrew players can toggle the inside view. Crew can leave their post and walk around the ship, fire guns, open and close doors and hatches, and repair broken parts. Interior visibility then extends from the captain's seat to each crew seat aboard (the private channel is per seat, so this is a recipient-set change, not a new channel).
2. **Interior scanner.** A scanner part that sees inside a ship like a flashlight cone, but only so far. A weak scanner reveals only the outermost square of cells; a stronger one reaches deeper. Range is data on the part (a rank-scaled stat, no fixed ceiling) and is cut short by bulkheads, doors and hatches, using the same wall and contact data the layout already has. The result is a per-viewer reveal set of cells, computed server-side and sent only to the scanning seat, so the privacy rule (interiors are not shared) holds. Open questions: whether a scanner needs line of sight from outside the hull, and whether the target gets a warning.
3. Station shop that creates new parts at a price (market currently trades only parts already in the world).
