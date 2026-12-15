> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Small strike craft: square tiles, bigger parts, manoeuvre modules and heat

Status: first build plus brainstorm. Every number is a placeholder for playtests. Scope is the seven existing small craft only (Jack, Needle, Anvil, Manta, Bulwark, Harpoon, Quiver).
Companion page: `docs/fleet-mockups/small_craft_mockups.html` (from `node tools/fleet-mockups.cjs --small`). Builds on `FLEET_DOCTRINE_V0_2026-11-30.md` and the Bible.

## 1. What is built

**Square, uniform tiles.** Every hull can now carry `grid.cell`: hull units per tile. The tile is a square, the same size on every hull, and the grid is centred on the outline, so a bigger ship is simply more tiles. The seven small craft use `cell = 0.22` (grids from 9 x 9 to 12 x 7). Larger hulls keep their old stretched grids until they are converted. Change the number in `tools/square-hull-grids.cjs` and rerun it; nothing else needs editing.

**Bigger, awkward parts.** The uploaded top-down art is all single-tile icons. The new parts have multi-tile shapes so placement becomes a puzzle, and each has new art in the same style (`assets/components/ext`):

| Part | Shape | Job |
|---|---|---|
| Heavy drive | 2 x 3 | Main engine, twice the thrust of a drive engine, hot |
| Twin-nozzle drive | 3 x 2 | Wide engine, needs a broad tail |
| Ring drive | plus, 5 tiles | Best thrust per tile, leaves four awkward corners |
| Side-pod thruster | L, 3 tiles | Sideways thrust, hugs a wing root |
| Afterburner stack | 1 x 3 | Short hot push |
| Bank module | 1 x 2 | Boost that works only while turning |
| Air brake | 2 x 1 | Reverse thrust |
| Loop module | 2 x 2 | Half-loop flip |
| Strafe jets | 1 x 3 | Sideways burst |
| Flare dispenser | 1 x 1 | Decoys against guided missiles |
| Heat pipe | 1 x 1 | Passive heat conductor |
| Heat pump | 2 x 1 | Moves heat against the flow, uses power |
| Exterior radiator | 1 x 3 | Sheds heat to space, only tiles on the hull edge work |
| Coolant tank | 2 x 1 | Buffers a heat spike |
| Vent valve | 1 x 1 | Dumps heat on command for a puff of thrust, must touch the edge |
| Flight computer | 1 x 1 | Shortens cooldowns; overheats and shuts parts down |
| Cloning station | 2 x 2 | Respawn on the ship; very heat-sensitive |
| Plasma capacitor | 1 x 2 | Stronger the hotter the ship runs |

The existing boost, barrel-roll and dodge modules now carry real numbers too. All of it is data (`core-types3-small-craft.pack.json`, built by `tools/build-small-craft-pack.py`), so any value can be changed without code.

**Exterior parts are enforced.** A part tagged `exterior` cools only through tiles that touch open space (the hull edge). A radiator buried in the middle of a hull does nothing; the garage totals show it. Tested.

**Hangar.** Every ship in the directory now shows its real hull outline as its picture. A new "Hull library and sandbox" mode lists the seven hulls with their outlines and lets you try any part on any hull: free, nothing is bought or saved, with the live preview, rotate, placement checks and total output. Your own ships' inside view uses the same square grid.

## 2. Manoeuvre skills: what they do, and more ideas

All of these are modules: a part on the hull that grants a short ability. The stats on each (`duration`, `energyCost`, `cooldown`, plus `heatOnUse`, `durationPerHeat`) are in the pack. The combat simulation does not run these abilities yet; the garage and neighbour rules do.

| Skill | Rule (proposed) | Trigger |
|---|---|---|
| **Boost** | Speed x1.6 for 2 s. Cannot be used while turning. | Straight flight |
| **Bank** (new) | Speed x1.5 for 1.2 s, only while turning. Carries speed through a curve. | Turning |
| **Air brake** (new) | Reverse thrust: sheds speed fast to cut inside a pursuer. Vents 2 % heat per use. | Any |
| **Loop** (new) | Half-loop: the ship ends facing the way it came from, keeping a share of its speed. Expensive and hot. | Any |
| **Strafe** (new) | Sideways burst without turning, 0.5 s. | Any |
| **Dodge** | A short lateral hop (60 units). | Any |
| **Flare** (new) | 3 decoys for 2 s. Guided missiles chase the nearest decoy. The counter to missile boats. | Any |
| **Barrel roll** | See below. | Any |

**Barrel roll: two options, both in data.**
- *Deflect (recommended).* For 0.6 s, a share of incoming hits (the `rollDeflect` stat, 0.5 now) land on the nearest armour or hull tile instead of a component. It reuses the location-based interior damage model, so armour placement on the roll axis matters, and a naked-component ship gets less from it.
- *Invulnerability.* A percentage damage reduction for the same window. Simpler to read, but it ignores the layout, so it adds less to the garage.
High energy (25), short duration, long cooldown (8 s) either way. Make deflect the default and keep invulnerability as a `rollInvuln` variant for playtests.

**Further ideas to try, in rough order of how much they add:**
1. **Brake-boost combo.** After an air brake, a 1 s window where boost costs half. Turns two modules into a drift turn.
2. **Drift mode.** For a few seconds the heading and the velocity are decoupled: aim freely while momentum carries. High heat.
3. **Vent burst.** Spend stored heat (vent valve) for thrust; the more heat, the bigger the push. This is the link between heat and movement.
4. **Phase hop.** A short blink (about 60 units). Very high energy, one use per sortie or a long cooldown, vulnerable on arrival.
5. **Slingshot.** Cross a radiation field seam for a speed kick (ties manoeuvre to the fields).
6. **Jink.** A passive: small random lateral wobble while firing off. Cheap, no cooldown, weak.
7. **Overcharge burst.** Convert heat into a shield bubble or damage bonus for a few seconds, then a heat penalty.
8. **Cloak / radar mask.** Reduce how far others detect you for a few seconds. Counters sensors and the interior scanner.

**Triggers as data.** A module can require a state: `turnLock` (not while turning), `turnOnly` (only while turning), straight-only, reversing, or any. A new skill is a new row, not new code.

## 3. Neighbours change how a module performs

Existing mechanism (neighbour rules, data): a part beside another changes its stats. For manoeuvre modules the rules now in the pack:
- A capacitor or plasma capacitor beside a module lengthens its duration (+10 %).
- A battery beside a module makes it cheaper (-8 % energy).
- Cooling beside a module lowers its heat (-10 %).
- A reactor beside a boost raises its speed (+6 %).
- A flight computer beside a module shortens its cooldown (-8 %), so the ability can be used more often.
- A heat sink beside an afterburner stack lowers its heat (-15 %).
Each rule scales with rarity rank. Position is the lever: the computer that gives -8 % cooldown to four modules must touch all four, and the best spot for it is not the best spot for the radiator.

**Module-specific attributes**, the owner's examples: `durationPerHeat` (+5 % duration per heat level on the boost; +3 % on the afterburner) and `heatOnUse` (the air brake removes 2 % heat each use). A module can have any number of these; they read the ship's heat level at the moment of use. Proposal: one *heat level* = 10 % of the ship's heat limit, so the effect is easy to read.

## 4. Heat as a build, not just a penalty

Today heat is a number that makes things worse. Proposal: make it a resource with three kinds of build.

- **Cold build.** Many radiators and tanks, flight computer and cloning station kept cool. Safe, consistent, wastes weight on cooling.
- **Hot build.** Run hot on purpose: boost duration grows with heat (`durationPerHeat`), the plasma capacitor overcharges weapons (`overchargePerHeat`), heat-sources feed each other. Risk: overheating shuts parts down, so you vent (vent valve, air brake) at the right moment. Skill expression: when to dump it.
- **Sensitive parts.** Parts with a `heatLimit` (flight computer 60, cloning station 30). Above the limit they shut down, and the parts that depend on them stop working (no cooldown bonus; no respawn). Any heat-source beside them lowers the limit by 10 % (rule in the pack), so they want a quiet corner, a tank and an exterior radiator.

**Moving heat.** Fans do not work in space, so heat moves through hardware:
- *Conduction.* Heat flows between touching tiles; a heat pipe conducts about 4 times better, so a line of pipes is a heat road.
- *Heat pump.* Moves heat against the flow (cold to hot) using power; a pump is how a sensitive part is cooled by an engine bay's radiator.
- *Exterior radiator.* The only way heat leaves the ship. Edge tiles only, which makes the hull outline matter: a thin hull has more edge per tile than a fat one.
- *Coolant tank.* Stores a spike and returns it slowly.
- *Vent valve.* Dumps stored heat on command, for thrust. Also an edge part.
Pipes and pumps are the thermal side of the Mindustry-style interior (pipes, conveyors) from the earlier requirements; materials pipes come later and use the same graph.

**Model sketch (not built).** Each part holds heat and has a capacity from its mass; sources emit each tick; adjacent tiles exchange heat by conduction (pipes multiply it); radiators remove heat in proportion to exposed tiles; pumps move a fixed amount per tick for power; the ship's heat level (for abilities) is the average. Sensitive parts read their own tile. This is a deterministic pure function of the layout and the inputs, so it fits the worker model, costs little on a small craft (under 100 tiles), and its result is private to the owner and crew like the rest of the interior; the shared snapshot would show only a heat glow.

## 5. What the mockups show

Seven small craft, auto-placed on the real outlines (engines at the tail, guns toward the nose). Reading the page:
- All seven fit their parts on 9 x 9 to 12 x 7 grids, but only just. The 1 x 3 and plus-shaped parts are the ones that decide whether a design fits, which is the puzzle we wanted.
- Power net is negative on every design (-2 to -16). One reactor is not enough; a real design trades weapons or engines for generation. This is a good pressure.
- Heat made (17 to 30) against cooling (5 to 16): the Anvil and the Needle run hot. They are the natural hot builds.
- The torpedo bomber's ring drive and the missile boat's cloning station are the hardest to place well.

## 6. Open questions

1. Heat level: 10 % steps of the ship's heat limit, or a smooth value?
2. Barrel roll: deflect (recommended), invulnerability, or both as variants?
3. Does the cloning station belong on a small craft at all, or only from medium hulls up (it is 4 tiles of a 60-tile hull)?
4. When a sensitive part shuts down, should it restart by itself once cool, or need a manual restart (the owner's earlier rule for charging)?
5. Which tile size for the larger hulls: keep `cell = 0.22`, which makes a titan thousands of tiles, or step the cell up per tier? Uniform size was the request, so the default is to keep it and let bigger ships have more tiles.

## 7. Not built

Running any of these abilities in the combat simulation, the heat model itself, per-ship hull choice for owned ships (the hull library is a sandbox), larger hulls on square tiles, the interior scanner, and crew inside view.
