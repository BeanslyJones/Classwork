> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Ship components and garage: owner requirements and design notes (2026-11-29)

Status: requirements recorded from the owner's messages after build 11 and from the "Master Ship Component Review" the owner pasted. Nothing here is built except where marked. Source of the catalogue below: the owner's pasted review (it cites `MASTER_GAME_BIBLE_R13.md`, `DECISIONS.md` sections 3, 4 and 10, `fleet-blocks.js`, `fleet-equipment.js`, `06-descent/sim.js`, `circular/components.js`); I did not re-verify those files here.

## 1. Rulings from the owner (after build 11)
Built in build 12 (marked B12): launching needs the cargo doors open and a "Cargo doors not open" message otherwise (B12); charging needs the doors closed, opening them stops charging and it is not restarted (B12); how many ships charge at once and how fast are carrier properties that components will set (B12 has the fields `chargeSlots`, `chargeRate` with defaults 2 and 1); launching while another ship charges works (B12, was a screen redraw bug); Orbital Hangar shows hull and energy red, yellow, green (B12); cannot descend with components listed for sale (already enforced by the server rule `redeployReason`; B12 now shows the reason on the Descent page); the old menu shell is removed from the lobby (B12).
Not built, for the garage phase:
- Recharge and repair all, with costs, in the orbital Hangar; costs are dynamic from $5 (price rule deferred).
- Charging rate and number of ships charged at once depend on installed components.
- Ascending and descending effects (flame, plasma, smoke colour and type) depend on the engine type and installed components.
- Ships take location-based component damage, more noticeable on larger ships.
- Internal structure is private: no one but the captain can see another ship's internals. Damage is applied internally, from a direction relative to the front of the ship.
- Adjacency boons and nerfs, and pipes and conveyors inside the ship (Mindustry-like, only inside ships).

## 2. What the current game does (code read, build 11)
- The simulation has one energy pool per ship (health, ammo and boost together); weak points exist only on the capital hull (`bridge`, `engine`, `vent`, `vent`). Rooks have no repairable parts.
- Components exist as numbered economy items (list, buy, install are custody only); installed parts do not change ship performance.
- The dropship battery (300) is the only recharge source in a drop; it does not regenerate.

## 3. Design consequences
1. **Hidden internals and internal damage.** Keep each ship's interior layout as server-owned state that is sent only to the owning pilot (the snapshot for other players carries hull, position and visible damage only). A hit is resolved in the owning worker: take the hit angle relative to the ship's heading, pick the exterior segment, then walk inward through the interior grid (armour, structure, components) and apply damage to components along that path, scaled by hull size so larger ships show it more. The owning worker already holds each ship's state, so no cross-worker data is needed; the privacy rule is a snapshot-filtering rule at the gateway and conductor.
2. **Component-driven stats.** Derive speed, energy, charge slots, charge rate, cargo and effects from installed components in the owning worker; the Hangar only shows server-derived values. Until then fixed defaults apply (charge slots 2, rate factor 1).
3. **Adjacency and conveyors.** Per-cell rolled attributes, directional neighbour effects and item or power flow along pipes and conveyors are a separate simulation (cell grid per ship) with its own saved state; it needs the Ship Construction and Component Bible first (owner's recommendation, agreed here) so the catalogue, shapes and formulas are decided once.
4. **Effects by engine type.** Ascent and descent visuals (flame, plasma, smoke) are presentation only; the simulation reports the engine type and thrust level per ship in the snapshot, and the renderer chooses the effect.
5. **Garage services.** Repair and recharge in orbit use the cargo store for credits and materials, with the service-owed marker and acknowledgement described in the next-phase spec (section 7.3); the "all ships" option is one order that expands to one service per ship, each with its own receipt.

## 4. Catalogue summary (from the owner's pasted review)
Categories: structural (keel core, hull sections, beams, armour, wings, struts, bulkheads); energy (reactor, radiation core, battery, capacitor, conduit, fuel tank, field projector, recharge emitter, allocation module); propulsion (main drive, vector thruster, cruise, sealed, sprint, boost, dodge, descent thruster); weapons (mass driver, ion scattergun, cross-seam lance, turrets, missiles, rockets, torpedoes, mines, artillery, capital beam); cooling (radiator, heat sink, coolant, thermal protection); mining and salvage (cutters, scanners, drone bay, clamps, scoop, winch, cargo transfer); sensors (survey scanner, tomograph, interferometer, radar, IFF, relay); storage and carrier (cargo pod and bay, radiation vault, hangars, docking collar, hangar doors, cargo hatch, repair facilities); crew and interior (cockpit, stations, life support, medical bay, corridors, crawlspaces, EVA hatches).
Three construction systems share one catalogue: external LEGO-style blocks (max 3 geometry layers, depth 2, one keel core, per-socket weight limits), internal Tetris-style grids (hull-specific, 8 x 5 cells in the Orbital UI preview), and hull-specific hardpoints. Attributes are rolled per occupied cell with positive and negative neighbour effects. Radiation core efficiency: matching 100%, adjacent 67%, opposite 34% in the owner's review (the spec's earlier 100/-33/-66 numbers describe the same rule). Open items per the review: exact adjacency formulas, footprint catalogue, power routing, heat and coolant, rarity distribution, in-field repair.

## 5. Proposed order
1. Ship Construction and Component Bible (documents only): catalogue, shapes, adjacency formulas, damage model, privacy rule.
2. Garage services on the current roster (repair and recharge with costs, recharge all, repair all), then the id-table refactor.
3. Component-driven stats for a first small set (battery, charger, engine type) so charge slots, rate and effects come from components.
4. Internal grid, hidden layout, directional internal damage.
5. Adjacency, then conveyors and pipes.

## 6. Update: build 13
Built: orbital recharge and repair for credits (flat $5, only when needed) with the order, effect, marker, worker, acknowledgement protocol; recharge all, repair all, both; hull and energy colours; hangar door glow (battle view and Hangar page); six hangar type shapes (small, medium, large, small miner, medium miner, large miner) with door widths (miner = 1.5 x fighter hangar); three miner hull outlines in the renderer.
Not built: surface repair from crystals, component-driven rates and slots, price rule, repair of Rook parts (Rooks have none), internal grid and hidden interiors, adjacency, conveyors, engine effects, miner ships in the roster, garage buy/replace.
