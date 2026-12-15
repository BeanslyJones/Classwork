> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Ship interiors: damage from outside, repair, who can see what, and how it scales

Status: design for review, answering the owner's questions of 2026-11-30. Nothing here is built except the data in section 11. All numbers are placeholders for playtests.
Builds on: `SHIP_COMPONENT_BIBLE_V0_2026-11-29.md` (private interiors), `FLEET_DOCTRINE_V0_2026-11-30.md` (boarding, scanner), `SMALL_CRAFT_PARTS_MANEUVERS_AND_HEAT_2026-11-30.md` (heat).

## 0. The short version

1. **The interior does not exist unless something touches it.** A ship always has a cheap *outside* (hull sectors, shield, heat by sector). The *inside* (parts' condition, droids, crew, interior heat) sleeps as a few percentages in storage and wakes only when a hit penetrates, someone is aboard, a repair is running, or a part is hot.
2. **Damage goes in by tracing a line.** A hit lands on the outside, which is cheap. Only a hit that gets through the local armour becomes a line (a ray) through the tile grid, losing energy at every part it crosses. This is how tank games show internal damage, and it costs a handful of tile steps per penetrating hit.
3. **The simulation must not depend on who is looking.** Level of detail is chosen by the ship, never by its observers. Viewing (inside view, scanner) is a read-only reveal sent to a seat, computed on the server, and never changes the outcome.
4. **Start inside the ship's own combat worker, with a clean hit-event interface**, so the interior can move to its own workers later if measurement says it should. Do not add interior workers before then.
5. **Everything is a percentage** with data rules per part type for when it switches off, restarts, breaks, and whether it can be repaired in the field.

## 1. Ideas from the board (radiation modules)

Not for small ships; recorded for later.
- **Intake.** A part that sucks in the local radiation field into a vault. The rate follows the field strength; what happens next depends on the ship's core colour against the colour taken in, using the existing wheel: attuned is efficient (charge, shield, power), neutral is slow, a clash makes heat or a reaction. This reuses the wheel rules in `prototypes/04-fields`.
- **Canisters.** A sealed container holding a chosen colour and amount: a cargo item with `{colour, amount}`. Loaded into an injector it can release a pulse, tint a shield, or feed a radiation round. A canister holds value, so filling and emptying one is an economic effect (durable, one owner), not a free tick change.
- **Pumps.** An optional part that fills a canister from the intake or moves radiation between vault and canister, at a rate that costs power and makes heat. Without a pump you swap canisters by hand at a dock.
- Open: whether a field can be drained to nothing by many intakes (suggest: it regrows slowly, so a rad boat wins by controlling an area, not by emptying it).

## 2. Parts that shut down: it depends on the part

Decided by the owner: it depends on the part; some break if they get too low; some restart after cooling; parts beside them can reboot things; and cloning stations are not for small craft.

Per part type, in data (`conditionRules`, section 11):
- **disableBelow**: condition percentage below which it stops working.
- **breakBelow**: below this it is *Broken*: no automatic recovery, needs a dock or workbench.
- **heat.onOverheat**: `offline-auto` (restarts by itself once cooled to a fraction of its limit), `offline-manual` (needs a restart order), or `damage` (loses condition instead of shutting down).
- **autoRebootable**: whether an auto-rebooter next to it can restart it.

| Part kind | Switches off | Restart | Notes |
|---|---|---|---|
| Structure, armour | never | n/a | Only loses condition; repaired with metal |
| Weapons | below 20 % | follows condition | Degrade linearly |
| Reactor, power | below 30 % | auto when cooled to 60 % | Risk of a chain with neighbours |
| Engines | below 15 % | follows condition | Thrust scales with condition |
| Sensors | below 40 %, broken below 20 % | auto | Fragile |
| Computers (flight computer) | below 35 % or too hot | auto at 70 %, or via rebooter | Shutdown also disables the parts that depend on it |
| Cloning station | below 50 %, broken below 30 % | manual, rebooter can help | Medium hulls and up only (`minSize` 0.5) |
| Radiation core | breakable below 25 % | dock only | Cannot be repaired in the field |
| Plasma capacitor | no shutdown | n/a | Loses condition when overheated: the hot build's risk |

**Auto-rebooter.** A 1 x 1 part. Beside a part that shuts down from heat, it restarts it after `rebootDelay` seconds (placeholder 5). This is data: a neighbour rule gives the target `autoReboot`.

**A sub-game inside the ship.** This is the engineering layer: heat routing, which parts to keep cold, which to run hot, who restarts what, where the droids go. It is a small-scale puzzle that a captain solves with the inside view, and it exists only while the ship is awake (section 4).

## 3. Everything as a percentage; repair

**Condition is a percentage on every part**, 0 to 100. Performance is a function of condition (default: linear down to `disableBelow`, then off), so a part degrades smoothly rather than flipping from working to broken.

**Can everything be repaired?** Proposal in three tiers:
1. *Field repair* (a droid or crew, away from a dock): any part above its `breakBelow`, up to `fieldMax` (placeholder 90 %). Costs materials from the ship's hold.
2. *Dock repair* (garage, existing credit service): up to 100 %, and parts that are Broken. Costs credits in orbit, materials on the surface (this is the existing rule).
3. *Destroyed* (0 %): not repairable; the part is gone and is replaced (market, loot).
Radiation cores and other crystal parts are not field-repairable.

**Materials.** Repair consumes `costPerPercent` of a material from the hold. Most parts take metal. Crystal parts take the matching crystal, which matches the earlier rule: a repair with crystals needs the same type. Consumed materials are value, so a repair batch is an economic effect (the same service-owed marker and acknowledgement used by the garage today), not a free tick change.

**What ships are made of.** Not pure crystal. The default is a metal lattice with crystal on the outside or woven into it (infused). A part can carry `composition` (metal share, crystal type, crystal share): that sets which repair material it takes, its radiation behaviour, and its toughness against different damage. A fully crystalline hull can be a hull class: strong against radiation, brittle, repaired only with its own crystal. Kept as data so new mixes need no code.

## 4. Sleeping interiors: what exists when

The inside is **absent from the running simulation until something wakes it**, and goes back to sleep when nothing needs it.

Always (cheap, every ship): position and heading, shield, hull integrity per *sector* (for example 8 to 16 slices by bearing around the outline), a coarse heat value per sector. Nothing else per tick.

Asleep: part conditions and installed parts are just stored numbers (the existing hold record). No per-tick cost.

Wakes on any of: a hit that penetrates the skin; a crew seat or droid inside; an active repair or boarding party; a part above its heat limit; a scanner or inside view that needs a refresh (this wakes the *view*, not the simulation).

Sleeps when: no penetrations, no occupants, no repairs, all parts below their limits and cooled. A quiet ship costs nothing; a ship being boarded costs the most.

**Correction (2026-12-03, from code review):** in the current durable pipeline a sleeping interior is *not* free if its data lives in the simulation. Every tick each worker saves its whole simulation into a checkpoint, and the conductor stores both checkpoints with a full disk sync and then restores and compares them (`circular/checkpoint.js` 33-47, `circular/coordinator.js` 64-84 and 211-216). Those are already the two largest tick stages. So interior state must be kept **outside** the per-tick checkpoint (a side record owned by the same worker, saved on a slower rolling schedule), with only a small fixed-size capability summary inside it. Value changes stay durable effects.

No spreading fires (owner's decision): damage is applied where it is dealt, plus what an explosion's own radius reaches. Nothing advances on its own across the ship.

## 5. Getting outside damage inside

**Pipeline** (the owner's idea: use the heading and the direction the attack came from, which is the right core; below extends it with shields and weapon types).

1. **Outside hit.** A shot reaches the hull outline. Compute the impact point and the incoming direction in the ship's own frame: the shot's travel direction rotated by minus the ship's heading. That gives the entry side and angle. This is cheap and happens for every hit.
2. **Shield.** Each weapon has a damage *class* (kinetic, energy, explosive, ion, radiation) and each shield a matrix of how much of each class it stops. Shield absorbs from its pool. The remainder, plus the share a class `pierces`, goes on. Example: ion pierces shields and hits components; kinetic is stopped well by shields but not by armour. This answers "do shields only defend some weapon types": yes, as data, so each type has a role. When the shield is down, everything goes on.
3. **Skin.** The sector's armour takes the damage. Most hits end here, which keeps battles cheap.
4. **Penetration.** Only if the sector's armour is gone, or the weapon's penetration beats the local armour, or the hit is a weak-point or explosive, does it go inside.
5. **Interior trace.** Walk a line from the entry tile along the incoming direction across the tile grid (a simple grid line walk). Each part crossed takes condition damage and removes energy from the shell by its `soak`; armour tiles remove a lot, empty corridor tiles little. The line stops when its energy reaches zero or it leaves the hull. Beams do this per tick with a capped energy; explosions use all tiles within a radius instead of a line.
Cost: a trace is at most the grid length (about 12 tiles on a small craft, a few dozen on a cruiser) and runs only for hits that penetrate.

**How tank games do it** (general knowledge, not checked against any one game): they work out the entry point and the angle, trace a line through armour thicknesses and internal modules, take energy from the shell at each one, and mark the modules it passes as damaged. Our version is the same idea on a tile grid, which is cheaper because the grid is coarse and fixed.

**Alternatives, cheapest first:**
- *Zone table.* Per entry sector, a weighted list of which parts can be hit. No geometry, one lookup. Cheapest and good enough for small craft hits.
- *Zone table plus line for the big hits only.* Use the table for cheap shots and the line for hits above an energy threshold.
- *Line for everything.* Most accurate, most expensive; reserved for big ships or later.
- *Pure statistics.* A random part takes the damage. Not recommended: layout stops mattering.

**Recommendation:** zone table for low-energy hits, line trace for high-energy and explosive hits, chosen by *energy of the hit and the ship's size*, never by who is watching. This matters: if the outcome changed when someone opened the inside view, two players would see different fights.

**Heading vs the real shot direction.** Using only the ship's heading would treat every hit as coming from one of a few sides. Use the actual shot direction relative to the heading: it is the same data and far more accurate (a graze across the wing versus a direct hit).

**Damage is deterministic.** The trace uses no randomness except a seeded roll from the tick and shot id, so a recorded fight replays the same.

## 6. Repair droids

Your picture: the pilot opens the top of the ship, clicks the droid, right-clicks the part, and the droid leaves its dock, recharges, takes a full battery to the part, repairs it, returns. Yes, and it needs little new machinery.

- **A droid is a small actor** (the catalogue already has an `actors` list): a tile position, a state, a target and a battery percentage. It lives in the droid bay.
- **State machine** (all cheap): idle in dock, charging, travelling, repairing, returning, low battery (go back and recharge, then resume). It advances only while awake.
- **Orders.** Click the droid, right-click a part: a *repair order*. This is a small buffered command like movement (not economic). The only economic part is the materials used, which are charged in batches as an effect (section 3).
- **Autonomy.** A droid can run a *repair policy* (data): most damaged critical parts first, never leave a part below X, keep a reserve of materials. With a policy it keeps going back to recharge and returning until nothing is left to do.
- **Pathing.** Plain breadth-first search over the interior grid (at most a few hundred tiles on small and medium ships), recomputed only when an order is issued or a door or hatch changes. Closed hatches block droids unless the droid has access.
- **Scuttle ways.** Tiles that only droids can use (narrow service ducts): droids move faster through them, crew cannot use them. Optional; they are just a tile type.
- **How much micromanagement is a dial, not a choice:** level 0, droids work from a policy with no player input; level 1, click-to-order (default); level 2, build and route scuttle ways yourself. Small craft get 0 or 1; cruisers and up can use 2.
- Droids can be damaged and destroyed inside the ship like anything else, and a boarding party can shoot them.

## 7. Who can see inside

Rules, all server-side:
- **Aboard.** Everyone physically in a ship (captain, multicrew, droids' controllers) can open the inside view and toggle it on or off. It is a view setting, not a world state.
- **Boarders.** Enemies who are physically aboard see the interior around them (line of sight and open doors), nothing else.
- **Others.** Never. In a large battle nobody is sent anyone's interior, which keeps traffic small and rendering clean.
- **Scanner.** One target at a time, within range, only as far as its depth reaches; bulkheads and closed doors shorten the cone. The reveal is computed on the server and sent only to the scanning seat.
- **Not literally the inside.** Better: scanners return *schematics*, not the live view. Three grades, cheapest first:
  1. *Thermal:* a heat map of the outside by sector (where the engines and reactor are).
  2. *Structural:* part silhouettes and rough condition, no crew, no live detail.
  3. *Life and crew:* blips for who is aboard.
  The deepest grade shows the actual layout cells, and costs the most and goes the shortest range.
- **Sightlines and facing (owner, 2026-12-03).** A person aboard sees only what is in their view cone: a facing direction, a cone width, and a range that walls, closed doors and bulkheads cut off (the same line-blocking the scanner cone needs). Each crew member and boarder has a **turn speed**, so looking one way means not seeing another, and turning to check a corridor takes time. Data per actor: `viewAngle`, `viewRange`, `turnSpeed`; armour, helmets or cybernetic parts could change them later.
- **Boarders do not know the layout.** They start with no map of the target. Tiles they have seen are remembered on their own seat's map (walls and doors as last seen, parts as silhouettes); everything else stays dark. A scanner used before boarding fills in part of that map.
- **Defenders use the ship's own sensors.** Crew of the ship see the whole interior through an internal sensor network. That network is made of parts, so it can be damaged: if the internal sensors (or the power to them) are knocked out, defenders fall back to their own sightlines too. Boarders sabotaging sensors becomes a real objective.
- **How it is computed.** All on the server, per seat, only while someone aboard is looking: a line walk from the viewer across the tile grid inside the cone, stopping at blocking tiles. On a small craft that is a few dozen tile steps per viewer, recomputed only when the viewer moves, turns or a door changes, and sent as changed tiles at the existing low view rate. The outcome of the fight never depends on it: it only decides what each seat is sent.
- Delivery uses the existing private channel (it already sends only the owner's interior to the owner). It extends by recipient set: crew seats aboard, and scanning seats for their reveal. It is event-based and low rate (about 2 to 4 Hz while a view is open), not per tick.

## 8. Workers: who manages the inside

Today each ship is owned by one combat worker (two workers, ships split by pilot), the conductor only sequences ticks, and workers never write the durable store (they emit effects that are committed first). That pattern stays.

**Phase 1 (recommended): the interior lives in the ship's own combat worker.**
- Outside state and inside state have one owner, so no cross-worker handoff and no extra latency.
- Lazy and asleep, so the cost is proportional to *awake* interiors, not to ships.
- The interface should be event-shaped: *in*: hit events (point, direction, energy, class), orders (repair, restart), crew moves; *out*: a capability summary (thrust %, weapons %, power %, shield %), plus view diffs for subscribed seats. **Correction (2026-12-03):** this summary does not exist yet. `capabilities()` in `circular/sortie.js` only derives charging and repair figures, for dropships, and only when installed parts change; connecting thrust, weapons, power and shield is new simulation work.
- Persistence follows the owner's two models: interior condition is recovered from rolling worker frames (no fsync per tick); anything that changes ownership or value (parts destroyed, materials spent, capture) is a durable effect through the cargo store.

**Phase 2 (only if measured need): interior workers.** A separate worker role owns *interior entities* (part conditions, droids, crew positions) for a set of ships; combat workers send them hit events and get capability summaries back one tick later. This stays within one-owner-per-entity because the split is by entity (outside vs inside), and shards by ship id like the combat workers. Measure first: the tick budget per awake ship, the worst case of a boarding fight, and the conductor's critical path. Do not build it before a number says it is needed.

**Views are not part of the tick.** Scanner and inside-view reveals are computed from the committed snapshot by the gateway side (like the existing snapshot reads), at a lower rate, one reveal per subscribed seat. Their cost scales with the number of *viewers*, not ships, and never touches the tick.

**What scales.** Quiet ships cost nothing; hits cost a few tile steps; boarding and repair cost the most and are local to a few ships; viewing is separate and rate-limited. The worst case to test is a boarding fight on a large ship with several droids.

## 9. Summary of decisions to make

1. Barrel roll and similar: unchanged from the previous document.
2. Penetration: zone table below an energy threshold, line trace above it (recommended).
3. Shield classes: a pierce matrix per weapon class (recommended) vs a simple "shield down means all in".
4. Repair tiers: field to 90 %, dock to 100 %, destroyed is gone.
5. Droid micromanagement: levels 0 to 2 by hull size.
6. Scanner grades: thermal, structural, life, then full layout.
7. Workers: phase 1 inside the combat worker with the event interface; phase 2 only after measurement.

## 10. Open questions

- Sector count for the hull skin (8 or 16)? More sectors means more detail and more state.
- Should a droid that is destroyed refund anything, and who pays for droids (a part, so bought like any part)?
- Do crew repair too, or only droids? (Suggest both: crew slower, no battery, and they can be shot.)
- Does a captured ship come over with its droids?
- How far does a thermal scan reach compared with a structural one?
- Sightlines: cone width and turn speed per role (crew, boarder, droid); does sound (footsteps, gunfire) reveal positions outside the cone?
- Defenders' sensors: one network part per ship, or several that each cover part of the interior?

## 11. In the repository now

- `core-types4-condition.pack.json` (from `tools/build-condition-rules.py`): condition rules, with `Catalogue.conditionFor(type)` merging general to specific. Tested.
- `minSize` on a part: the cloning station needs a hull of size 0.5 or larger; the garage and sandbox refuse it on small craft. Tested.
- New parts: auto-rebooter (rebooter rule gives a neighbouring computer auto-reboot) and droid bay, with art.
- Not built: anything in sections 4 to 8. The simulation does not read the condition rules yet.
