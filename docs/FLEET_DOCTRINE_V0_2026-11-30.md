> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Fleet doctrine v0: tiers, roles, boarding, radiation and crystal cores

Status: design draft for review. Every number is a placeholder for playtests. Nothing here changes the running game except the two data packs listed in section 11.
Companion: `docs/fleet-mockups/fleet_mockups.html` (17 example ships on the real hull outlines, from `tools/fleet-mockups.cjs`).
Builds on: `SHIP_COMPONENT_BIBLE_V0_2026-11-29.md` (components, packs, privacy), `prototypes/04-fields/README.md` (radiation rules).

## 1. Size tiers and naval names

Five tiers, each about 5 times the area of the one below (the existing size scale; the ratio is data, 4 to 6 allowed). Names are data too (`navy` on each size anchor in `core-fleet.pack.json`) and can be changed without code.

| Tier | Rank | Naval name | Role in the fleet | Existing hulls |
|---|---|---|---|---|
| Small | 0 | Strike craft | One pilot. The skill layer: dodging, aiming, mining. Launched, recovered, replaced. | Jack, Needle, Anvil, Manta, Bulwark, Harpoon (class 0), Quiver (0.12) |
| Medium | 1 | Frigate | The carrier layer: a wing's home. Dropship, tender, escort, sniper, radiation boat. 2 to 4 seats. | Grayzer (0.98) |
| Large | 2 | Cruiser | The squadron layer: carries several frigates' worth of strike craft or one heavy weapon. 4 to 8 seats. | none yet; Hive (1.45) sits between Medium and Large |
| Huge | 3 | Battleship | The line layer: soaks and projects force. Crewed by a captain's whole wing. | new: Bastion |
| Titan | 4 | Titan | The base layer: a mobile objective with its own hangars, shield and field. | new: Leviathan |

This keeps the fractal-fleet rule (a leader's few large ships each carry a captain's wing of medium ships, each carrying a pilot's wing of small ships). The tiers above Medium exist so that a bigger ship is a different job, not a bigger Grayzer.

**The one design lever that makes this work: part size and hull size are independent.** A part's size rank scales its footprint (area x5 per step) and its stats (area for mass, hp, power, thrust; length for range). A hull is a budget of cells. So:
- Many small parts on a big hull (point-defence ring, many small turrets) = flexible, redundant, soft damage curve.
- One huge part on a medium hull (a spinal rail cannon) = enormous range and damage, tiny arc, one point of failure.
- A part larger than its hull's tier does not fit. A part much smaller than the tier is cheap but weak.

## 2. What each ship adds to the fleet

Rock-paper-scissors with a cost curve, not a ladder. A fleet needs each job covered; no tier is just "better".

| Job | Ship | Strong against | Weak against |
|---|---|---|---|
| Skirmish, harass | Skirmisher (fighter) | Bombers, miners, lone targets | Flak, brawlers |
| Hunt | Interceptor | Bombers, torpedo boats, skirmishers | Anything that catches it still |
| Brawl | Heavy gunship (Anvil) | Skirmishers, frigates up close | Missiles, snipers, kiting |
| Snipe | Spinal lancer (frigate), spinal battleship | Slow ships, stationary targets | Anything fast, anything that closes |
| Artillery | Artillery boat | Fixed positions, dropships on the ground | Everything mobile |
| Bomb | Bomber | Dropships, stations, parked ships | Flak, interceptors |
| Torpedo | Torpedo bomber | Large and huge targets | Point defence, interceptors |
| Missile boat | Quiver, missile cruiser | Mid-range anything | Point defence, closing |
| Point defence | Flak escort, PD frigate | Missiles, torpedoes, bombers | Anything with real guns, snipers |
| Carry | Dropship, carrier, titan | Persistence: repair, recharge, relaunch | Being found alone |
| Mine | Rook, miner tender | Income; crystal supply | Everything |
| Radiation | Rad boat | Shelter and drain swings (section 6) | Direct fire if its field fails |
| Capture | Assault ship | Disabled ships (section 5) | Interior defences, being shot while docking |

Countering is part-driven, not hull-driven: a skirmisher with an anti-air battery is a flak escort. A hull is a start, the loadout is the role.

## 3. Archetypes and what makes each unique

The mockups show each of these as a real layout. Signature parts decide the role; the hull only sets the budget and the shape.

- **Skirmisher.** Two drives plus vector thrusters, a rapid mass-driver, a capacitor beside the guns (existing rule: capacitor beside a weapon raises its fire rate). Unique: turn rate and thrust per mass.
- **Interceptor.** Sprint drive, boost and dodge modules, a short-range scattergun. Unique: top speed and burst; low structure.
- **Bomber.** Cruise drive, armour plates, bomb launchers firing down and short (30 units). Unique: must overfly the target; armour is the price of that.
- **Torpedo bomber.** One or two torpedo launchers: 150 damage per shot, 0.1 shots/s, guided. Unique: one decisive pass on a big target, then it is fragile.
- **Brawler.** Many guns on a heavy hull with armour, shield close to the front. Unique: sustained damage at short range.
- **Sniper / artillery / spinal.** One long gun: range 500 to 900 at size 0 and scaling with size; arc 0.06 to 0.5. Unique: outranges everything, needs a spotter and an escort; power and heat limit its fire rate, so reactors and radiators crowd the hull.
- **Missile boat / long-range missile cruiser.** Guided launchers: long range, slow fire, can be shot down. Unique: salvo size. The counter is the point-defence ship, which makes escorts mandatory.
- **Point defence.** Anti-air batteries: 3 damage, 12 shots/s, with an `intercept` stat so they shoot projectiles first. Unique: turns missile and torpedo damage into a tax. Radar beside it extends coverage.
- **Carrier / dropship / titan.** Hangars, recharge and repair bays. Unique: it makes everything else renewable. This is the existing garage and charging model scaled up.
- **Miner / tender.** Cutters and grab clamps, cargo, converter and separator. Unique: income and the supply of crystals that every core and many parts need. Rooks are fighters with a mining beam; miner docks are 1.5 times the matching fighter hangar.
- **Radiation boat.** Section 6.
- **Assault ship.** Section 5.

**Weapon roles are now data.** Until this draft every weapon had the same placeholder stats (damage 10, 1 shot/s, range 200, arc 1), so a rail cannon equalled a flak gun. `core-types2-roles.pack.json` gives each weapon its own damage, fire rate, range, arc (fraction of a full circle), heat and, where needed, `intercept` or `guided`. Heavy weapons scale damage with area, light ones with length.

## 4. What the mockups show, and what they do not

Observations from the first run (auto-placed, Common rank, no tuning):
- Power is the binding limit. Most designs come out near or below zero net power with one reactor; a real design adds generation and cooling, which is the point of the garage. Capacitors and radiators are not optional on a sniper.
- Spinal lancers get range 1,073 at 114 damage/s; point-defence frigates reach 232 damage/s at range 220 but carry 30 to 107 intercept; the missile cruiser reaches 1,713 range. The roles separate on range, arc and intercept before they separate on raw damage, which is what we want.
- A titan's damage/s (14,872) is two orders above a skirmisher's (70). Our scale step makes big ships far stronger per hull than the small ones. That is intended (fleet vs fleet) but it means a titan must cost and risk far more than a wing, and small craft need a counter that scales: torpedoes and bombs (damage scales with area too).
- The auto-placer packs parts at the top of the hull, so shapes are not balanced. These are not tuned designs.

## 5. Boarding, capturing, and blowing a ship up

**Why have both.** Destroying a ship crystallizes it in place (existing rule: a ship that runs out of energy crashes and crystallizes; a destroyed one leaves a wreck). That value is lost to the owner and available to anyone who mines the wreck. Capturing keeps the ship whole, so it is worth more but costs time, risk and the right ship. Two goals, two playstyles: attrition vs conquest.

Proposed rules (all data-driven, nothing coded yet):
1. **Disable first.** A ship can be boarded only when its shield is down and its engines or power are below a threshold (a "disabled" state). Healthy ships cannot be captured.
2. **Contact.** The assault ship holds a docking collar against the target hull for a boarding time. Hull armour and shield state set how long; point defence and interior turrets can break contact.
3. **Interior fight.** Boarders enter through hatches and move through the target's real interior grid (the same private layout used in the garage). Defenders use interior security turrets, an internal security system, closed doors and bulkheads (existing parts). The attacker's scanner (section 9) is how they find the way in.
4. **Outcome.** If the boarders hold the command station for a set time, ownership transfers. If they lose, the attacker pays (crew and collar damage). A defender can scuttle: set the core to overload and lose the ship to deny the capture.
5. **Value.** The captured ship comes over with installed parts intact but damaged by the fight; wreck-loot is not created. A destroyed ship's parts become wreckage with a chance of loot, as today.
6. **Durability.** Capture is an ownership transfer of a ship and everything in its hold, so it is an economic effect in the cargo store: journaled and fsynced, one owner at a time, idempotent receipt, exactly like a market sale. It must not be a buffered movement command.

Open: do crew die, how are crews paid for, can a captured ship be flown straight away (suggest: locked out for a short window), does the other side get a recapture window.

## 6. Radiation: what exists, and reactions to build

**What exists** (`prototypes/04-fields`, verified there by headless tests):
- A colour wheel: cinder beats bloom beats brine beats halo beats cinder; opposite pairs are neutral. Drain is ordered attuned < strong < neutral < weak: a lean, not a wall.
- Friendly field: no loss unless shooting, being shot, or manoeuvring hard. Recharge only there. Outside: drain = base x wheel matchup x (1 - protection x clip); protection never clips all of it.
- Same-colour fields merge, shelter every team that projects that colour into them. Different colours meet at a seam placed by battery weight and walking toward the weaker field as it drains.
- Not yet: field damage on ships other than capitals, cone projections, weather as the drift driver. The circular game currently runs a uniform "matched" radiation setting, so ships have no colour of their own yet.

**Radiation boat moves (proposed)**, each a part or part pair, so each is a build choice:
| Move | Part | Effect |
|---|---|---|
| Project | Field projector | Pushes your colour out in a cone; sets sheltering and seam position. |
| Capture | Radiation vault | Soaks field strength from the area into storage (shrinks an enemy field, charges you). |
| Release | Vault + projector | Releases stored radiation as a pulse: a short burst of drain on ships weak to that colour. |
| Drag | Siphon (new) | Pulls a field's centre toward you, moving the seam and the shelter. |
| Stabilize | Flux stabilizer | Damps drift and seam shifts at your position; protects against enemy drag. |
| Detonate | Radiation core | Core overload: big pulse, ship lost (also the scuttle option for boarding). |

**Reactions between colours** (proposed, to be tested in `04-fields` first, before the circular game):
- *Wheel win:* releasing colour X into a field of the colour it beats shrinks that field and the seam moves against it.
- *Opposite pair:* cinder with brine, or bloom with halo, cancel into a neutral zone with no sheltering and a mild drain for everyone. This is the tool to break a shelter, at a cost to your own side.
- *Same colour:* merge and add (existing).
- *Cascade:* a pulse that pushes a seam far enough forces the weaker side's batteries to drain faster, which moves the seam further. Gate on a playtest: it must be a swing, not a spiral.
These give the rad boat a job that is not shooting: it changes where everyone else may fight.

## 7. Crystal cores

The owner's rule: a ship's core, made from crystals, decides its radiation effectiveness. Proposed model:
- **Core slot.** Each ship has one keel core. It holds crystals; the crystal type and rank are data on the part, not fixed in code.
- **Colour is a position on the wheel, not a list.** A pure core sits on cinder, bloom, brine or halo. A mixed core sits in between (for example 1.5 = between bloom and brine). That keeps "levels in between" open-ended and lets rare mixed crystals matter.
- **What a core sets:** attunement (how the wheel matchup applies to this ship), drain multiplier, field strength for projectors, storage for the vault, and volatility (how it behaves when the ship dies: crystallize cleanly, or burst).
- **Environment fit.** A cinder core in a brine field drains faster; a mixed core drains less badly everywhere but is never attuned. That is the trade between a specialist (good in its own field) and a generalist.
- **Rank** scales the same properties through the existing rarity scale.
- **Adjacency.** Existing rule: a radiation core beside engines. Cores are the natural centre for conduits and stabilizers, so core placement shapes the hull layout.

Open: whether a ship can swap cores between sorties (suggest: yes, it is a part like any other, installed in orbit), and whether a core is consumed when the ship is lost (suggest: it crystallizes with the ship, so it can be mined).

## 8. How a component's properties steer a design

Every component can carry any of these as data. The designer chooses where to put it; the game does not hard-code the result.
- **Size and footprint:** budget and shape (section 1).
- **Facing and arc:** a gun's mount direction and cone; a solid block in front of a gun narrows its arc (existing rule).
- **Power and heat:** consumption, generation, cooling; adjacency to reactors, radiators and heat sinks changes both.
- **Mass and thrust:** thrust per mass sets agility; mass is what a heavy hull spends.
- **Adjacency pros and cons:** the existing rules (capacitor beside weapon, armour beside critical part, cooling beside engine, scanner beside cutter, radiation core beside engines, life support beside crew). New rules are data in packs.
- **Failure mode:** what happens when destroyed (a reactor can chain, a magazine can cook off, a drive can stall).
- **Interior needs:** crew stations, hatches, bulkheads, power conduits and (later) pipes and conveyors for materials, Mindustry style, inside the ship only.
- **Colour affinity:** a part tagged with a radiation colour, so a weapon can be strong against ships weak to that colour.
- **Damage location:** hits are applied inside the hull, relative to the ship's front (existing private-interior rule), so armour and bulkhead placement matter more on larger ships.
- **Scanner depth:** see section 9.

## 9. Interior scanner (new requirement)

A scanner part that sees inside a ship like a flashlight cone, but only so far.
- Stat `depth` (cells), rank-scaled with no ceiling. A weak scanner reveals the outermost row of cells; a stronger one reaches deeper.
- Each bulkhead, closed door or heavy armour cell cuts the cone by an amount set in data; open hatches let it through.
- The result is a per-viewer set of revealed cells, computed on the server and sent only to the scanning seat. This respects the privacy rule: interiors are not shared in the common snapshot.
- Pairs with boarding: it finds the route to the command station and the turrets.
- Added as data: `survey-scanner` depth 1, `core-tomograph` depth 3 (placeholders, in the roles pack). The cone itself is not built.
Open: does the target get a warning, and does a scan need line of sight from outside.

## 10. Atmosphere ships versus space ships

The game already has two phases: surface (weather, radiation fields, crystals on the ground, descent and ascent) and orbit (quiet, garage, market). Ships differ by where they are rated to fly.
- **Atmosphere ships** are the surface workhorses: wings and lifting hulls, sealed drives and descent thrusters, thermal protection for reentry and heat, and radiation shelter. Their engines are rated for density, so they are cheap in energy on the surface. Weapons are smaller because hull rigidity and heat limit them.
- **Space-only ships** (cruisers and up, the spinal weapons) cannot descend, or only as a one-way "landed" base: heavy weapons overheat in atmosphere and the hull cannot take reentry. They support from orbit: bombardment, shielding the dropship, recovery.
- **The dropship** is the bridge: rated for both, which is why it is the objective for both sides.
- This can be data: a `rating` tag on engines and hulls (`atmo`, `space`, `both`), and a rule that a ship cannot enter the surface phase if any critical part lacks the `atmo` or `both` rating.
Open: whether huge hulls may land at all, and what weather does to a space-rated ship that is forced down.

## 11. GPU: all in one path, or add partials

Recommendation: keep effects in the GPU, one path, with CPU work limited to the events that start them.
- **Stateless GPU particles.** Engine plumes, plasma, smoke, radiation haze and weather are drawn as instanced quads whose position, size, colour and fade are computed in the shader from a spawn time, a seed and a few parameters. No per-particle CPU update. A burst is one record (where, when, kind, seed); the shader does the rest. This is the cheapest scalable option and matches the existing GPU overlays and ship drawing.
- **Shaders for fields.** Radiation fields, seams and weather are full-screen or large-quad shaders fed by a small texture or uniform set from the snapshot, not particles.
- **Small CPU-built buffers only where geometry is irregular:** beam polylines, shield ripples at a hit point. Rebuild them only when the effect changes.
- **Canvas fallback** stays for browsers without the GPU path.
- **Why not "partials" for everything:** CPU particle lists scale with the number of live particles (ships times particles per ship, every frame); shader particles scale only with the number of emitters. This is reasoning, not a measurement: it should be checked with the performance overlay on a busy fight. Both can be driven from the same deterministic snapshot, so replays and spectators see the same effects.
Engine flame, plasma and smoke colours then come from the component data: each engine type carries a colour and style and the shader reads it, which also covers the owner's "different flame by engine type and components" request.

## 12. What is in the repository now

- `prototypes/shared/components/data/core-fleet.pack.json`: Huge and Titan size anchors with naval names; two hulls, Bastion (battleship) and Leviathan (titan).
- `prototypes/shared/components/data/core-types2-roles.pack.json`: per-weapon roles, shield, field projection, radiation vault and scanner depth stats. (File name sorts after `core-types`, so its merges apply.)
- `tools/fleet-mockups.cjs` and `docs/fleet-mockups/fleet_mockups.html`: the example fleet.
- Tests: the component tests still pass (the size-scaling test now states that heavy guns scale damage with area and light guns with length).

## 13. Not built, in suggested order

1. Review this document (the review loop can run on it). Settle: tier names, whether HIVE becomes a Large or stays between, the boarding rules.
2. Colour on cores and ships in the circular game (currently uniform), then the first two radiation moves (project, capture) in `04-fields`.
3. Interior scanner cone and reveal set (server side, per seat).
4. Crew inside view and movement (captain and multicrew toggle, leave post, fire guns, doors and hatches, repair), which boarding needs.
5. Boarding as an economic effect with the disabled-state rule.
6. Atmosphere rating on hulls and engines.
7. GPU particle path for engine effects.
8. Hand-tuned example ships replacing the auto-placed mockups, then playtest the numbers.
