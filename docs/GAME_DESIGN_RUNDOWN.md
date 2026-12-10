# Amann Assault: game design rundown

How the whole game works, in plain English, for someone new to the project. It reflects the owner's decisions up to 2026-12-10; anything undecided is in section 12.

Labels used below:
- **Decided:** the owner has ruled on it. Text with no label is decided.
- **Proposal:** written in a design document, not yet confirmed by the owner.
- **Idea, not designed:** the owner's idea, with no design written yet.

"Station" means two things. An **orbital station** is a place in orbit (market, garage, repairs). A **crew station** is a seat inside a ship (pilot, gunner and so on). This document always says which. "Gateway" also means two things; see the glossary.

---

## Glossary

### Game terms

| Term | Meaning |
| :--- | :--- |
| **Amann** | The game's money. Everything that pays is in Amann. |
| **Orbital gateway** | The fixed launch point in orbit. The planet turns beneath it. Ships drop through it and climb back to it. |
| **Landing ring** | The descent guide only: shows how far from the gateway a ship can land and still return on one tank. |
| **Plane** | One of the stacked flat battle layers: Air, Transition, Ground. A ship is on one plane at a time. |
| **Area of operations** | Where you are fighting. |
| **Contract** | A paid job with strangers. |
| **Mission** | Play with strangers where you are under someone's control, or control others. |
| **Fleet action** | Play with your clan. |
| **Clan** | A player's own standing group. Not designed further yet. |
| **Mission ring** | The area you are responsible for. Visible only to the players assigned to it. |
| **Tether / leash** | The same thing: the rule that keeps a ship inside its mission ring by turning it back at the edge. |
| **Wing** | A group of smaller ships carried by, and working around, a parent ship. A **captain's wing** is the wing a captain leads. |
| **Small craft** | Fighters and Corvettes. They have no crew. |
| **Dropship** | A Frigate that carries small craft down to the surface and back up. |
| **Rook** | A Fighter that can mine. |
| **Hive** | A carrier ship type. |
| **Energy** | One pool per ship, stored in batteries and refilled by reactors. The shield draws on it. An empty pool means the ship crashes. |
| **Crystal core** | The part that sets how a ship copes with each radiation type. It has a colour (radiation type). |
| **Radiation types** | Cinder, bloom, brine, halo, arranged on a colour wheel. Each has two neighbours and one opposite (cinder and brine, bloom and halo). |
| **Rad map** | The server's published map of which radiation leads (is strongest) where, drawn as crisp outlines. |
| **Seam** | An edge between two radiation types. |
| **Front** | A strip where no radiation clearly leads. Fronts are the widest, worst parts of the danger margin. |
| **Danger margin / danger meter** | A band along every zone edge and front. A meter builds while a ship is in it and does damage when full. |
| **Band Lab** | The chosen weather model: Jupiter-like bands of the four gases flowing, rubbing and mixing. |
| **Pen-test depth** | How far into a ship's interior a scanner can see from the hull. |
| **IFF** | "Identify friend or foe": a part that stops guns locking onto friends. |
| **REP** | Reputation: several hidden tracks; others see badges and plain history. |
| **Life support** | What crew need to stay alive aboard. AI modules do not need it. |

### Server terms

| Term | Meaning |
| :--- | :--- |
| **MassDrift** | An existing, proven server design for very large space battles. This game copies its layout, and the owner has frozen that layout as the project's core rules. |
| **Conductor** | The single process that starts each tick, waits for every worker to report "done", and hands a dead worker's ships to another worker. Nothing else. |
| **Coordinator** | The role (run as several copies) that starts and stops service copies and decides which worker simulates which shard. |
| **Worker** | A process that only simulates ships: movement, firing, hits and part damage. |
| **Shard** | A group of ships, grouped by player, simulated by one worker. Shards move between workers only at a tick boundary. |
| **Slice** | One worker's results for one tick (the state of its ships), shared with the other workers. |
| **Service / service copy** | A separate program doing one job (weather, money, crew...). Each runs as many copies as load needs. |
| **Change-driven** | A service that tells a worker something only when a value changes, never every tick. Workers never ask. |
| **Bus** | The message system all services talk through. |
| **Network gateway** | A server process that connects a few hundred players, takes their inputs and sends them what they may see. |
| **Validator** | A service that checks each input for ownership and legality before it reaches a worker. It keeps no state. |
| **Hot log** | The saved log where every change of value (money, items) is recorded. |
| **Archiver** | Copies older hot-log events to permanent storage. |
| **Recorded history** | The stored streams of what happened (inputs, events, value changes), readable after the fact. |
| **Warm spare** | An idle worker kept ready. When a worker shows warning signs, the spare starts copying its shards early so a switch is quick. |

---

## 1. What the game is, and the core loop

Amann Assault is a browser game of fleet combat over a living planet, growing into an MMO for thousands of players. Each player owns a small fleet of ships built from parts. The core skill is the **juggle**: you steer one ship at a time while the rest follow standing orders, so the skill is choosing which ship gets your attention. The planet's surface is covered in shifting **radiation zones** driven by emergent weather. Players drop from orbit to fight, mine crystals, salvage wrecks and do paid jobs for each other, then climb back to sell, repair and refit. On the MMO side, players hire each other through **contracts**, build **reputation**, and form nested **fractal fleets**.

**Core loop**
1. **Orbit:** buy parts, build or refit ships in the garage, read the planetary weather radar, pick a drop point on the landing ring, take or post contracts.
2. **Drop:** launch through the orbital gateway. From then on the ship's parts are frozen.
3. **Planet:** fight across the planes, mine crystals, complete objectives, survive radiation and storms, manage energy.
4. **Climb back** to orbit with cargo before energy or the drop window runs out.
5. **Orbital station:** sell, repair, recharge, get paid, gain level and reputation. Repeat.

Players play in three ways: alone or on loose teams through **contracts** (jobs with strangers), in **missions** (with strangers, under someone's command or commanding others), and in **fleet actions** (with their clan).

---

## 2. The first full game loop

Money exists because contracts pay. The first complete loop to build and test:

1. **Post:** a player posts a contract asking for help, with a payment and a deadline. Posting works from anywhere, in battle or in orbit.
2. **Accept:** another player sees it on the board and accepts. Whether money is held up front (escrow) depends on the contract's terms.
3. **Drop in and complete:** that player drops in like any other player (the roster is open, section 10) and does the job.
4. **Pay out:** the rest of the money transfers to them.

A **contracts service** and the **money service** record each step on the hot log. The contracts service judges completion by reading kills, damage and ring presence from the recorded history after the fact; it does not need to be instant. Nothing about contracts runs on the workers or the conductor.

### The contract board
- Everyone sees every contract on one main board, in battle or in orbit. It is filterable, and nearby players get priority.
- Teams are loose; a player can work alone.
- A contract can allow several players to take part or deliver, if it is set that way; pay is split by the contract's terms.
- A delivery point is an area set in the contract, not a moving ship.

### Contract building blocks (proposal)
Contracts are a deep, data-driven system; every number is a setting on the contract. Proposed starter set: a contract = a **goal type** + **zone** + **deadline** + **payment terms** + any number of **milestones and modifiers**.

| Goal type | Done when |
| :--- | :--- |
| Defend | The protected ship or point survives until the timer ends |
| Hold zone | The contractor stays inside the mission ring for X seconds |
| Destroy | X enemy ships (or a named target) destroyed in the zone |
| Escort | The protected ship reaches a point or orbit |
| Mine / haul | X crystal of a colour delivered to the contract's delivery area |
| Salvage | Parts or crystal recovered from wrecks in the zone |
| Scout | X targets or a zone scanned with a scanner |

| Milestone or modifier | Example |
| :--- | :--- |
| Time in zone | Paid per minute held, up to a cap |
| Per kill | Y Amann per enemy destroyed in the zone, by size class |
| Damage-based | A bonus pool that loses Z Amann per hull point the protected ship loses |
| Arrival | Bonus for arriving within X seconds of acceptance |
| Staged | Part of the pay at each milestone instead of all at the end |
| Salvage rights | The contractor keeps wreck salvage in the zone |
| Penalty | Leaving the ring early, or friendly fire, costs Amann |

**Payment terms:** full escrow up front, partial, or on completion only; refund rules on failure; poster approval or automatic payout.

---

## 3. The world

### The planet
- One planet, **1,000 miles in diameter**. One game unit is one metre; an area of operations is about 1 km across.
- **Orbit** is the quiet place: orbital stations, no fighting.
- **Orbital gateway and landing ring:** the gateway is fixed and the planet turns beneath it. The landing ring shows how far a ship can land and still return on one tank, with a mark for "your range with this cargo". A target area drifts across the ring as the planet turns: the drop window is open, then closing, then closed. Players still on the ground must then call in supplies.
- **Descent and ascent:** dropships descend against wind, land softly, deploy small craft, load them back and climb to orbit. The owner believes this is already built; it must be checked first.

### Planes
The battlefield is **2.5D**: flat 2D planes stacked by altitude, not true 3D.

| Plane | What lives there | Weather |
| :--- | :--- | :--- |
| **Air** | Atmosphere-rated fighters; dropships on descent and ascent | Wind; **no radiation** |
| **Transition** | Dive bombers and strike craft on attack runs; big ground ships, which sit permanently in this plane so fighters can hit them | **No single radiation type:** a mix of everything near the surface. Bad for atmosphere ships: it drains their energy fast. |
| **Ground** | Crystals, mining craft, landed dropships, ground ships | Radiation zones and storms |

- Strike craft in Transition lose energy faster, fight a few minutes, then leave to recharge.
- Plane rules are **data**: which planes a ship may move to, detect, target or collide with can each differ. New planes, such as **subsurface**, are added by configuration (future).
- Ships above a set size are always visible from other planes.

### Radiation zones and weather
- **Weather is emergent** and performance comes first. The model is the **Band Lab**: Jupiter-like bands of the four gases flowing, rubbing and forming eddies. Gas is never re-supplied; mixing gas is used up and becomes crystal.
- The server runs **one weather simulation per planet** as its own service, on a slow clock. A spot should hold its radiation for about ten minutes, so players can judge it by eye.
- It publishes the **rad map**. Everyone is judged against the same map. Players never get the raw simulation, so nobody can forecast it.
- **Fronts** and every zone boundary carry a **danger margin**, so players cannot ride the edges. A danger meter builds there and causes damage when full.
- Weather and radiation are checked only when they change under a ship, never polled.

### What radiation does to a ship
A ship's **crystal core** decides how it copes. In its own type it works at 100%. Outside it, the ship suffers **more energy drain, less weapon damage and lower shield efficiency**:

| Zone the ship is in | Effect |
| :--- | :--- |
| Core's own type | 100% (no penalty) |
| A neighbouring type | 33% worse |
| The opposite type | 66% worse |

All three numbers are settings. Opposite types are not neutral.

### Storms
- Storms form where pressure gets very low as gases use each other up.
- Planned effects, as data: **blank radar, damage over time, fast energy drain.** Ships hunkered inside a closed dropship are sheltered.
- An **orbital feed** shows players the radiation layout and incoming storms within their view range, whatever their mission ring.

### Crystals
- Crystals are the planet's resource and are gathered **only on the ground**.
- **Four types**, one per radiation.
- **Crystal rain:** when a storm breaks along a seam, both gases drop crystals of their own colour. Rain crystals are minable, created once only, with caps to stop farming.
- **Everything without energy crystallises:** anything touching the surface turns to crystal, including every wreck. A live ship is protected because its shield also covers its underside; a ship with energy does not crystallise.
- **Out of energy** a ship crashes and turns to crystal. A destroyed ship falls for a few seconds, then crystallises. Anyone can mine the result.
- Components inside a wreck have a chance to be **encased** in the crystal and recovered.
- Crystals feed cores, many parts, and repairs of crystal parts (same type needed).

---

## 4. Ships

### Size classes
Ships come in naval size classes, smallest to largest. The classes are data, so more can be added.

| Class | Crew | Notes |
| :--- | :--- | :--- |
| **Fighter** | No crew; one pilot | Small craft. Rooks are Fighters that can mine. |
| **Corvette** | No crew | Small craft. |
| **Frigate** | Crewed | Dropships and escorts. The dropship is a Frigate. |
| **Destroyer** | Crewed | |
| **Cruiser** | Crewed | |
| **Battleship** | Crewed | |
| **Carrier** | Crewed | The Hive is a carrier type. |
| **Dreadnought (Titan)** | Crewed | Mobile base. |

- Each class is larger than the one below and can carry smaller ships, which makes fractal fleets possible. Exact sizes and carrying capacity per class are open (section 12).
- **The hull is a budget; the loadout is the role.** Roles include interceptor, brawler, sniper, artillery, bomber, point defence, carrier, miner, radiation boat and assault (boarding) ship: rock-paper-scissors with a cost curve, not a ladder.

### Parts and hulls are data
- **All content is data, never code:** ships, hulls, parts, weapons, sensors, scanners, plane rules and the collision table live in the ship library.
- Scales are **open-ended** (rarity, size); later data packs can add, change or remove anything.
- Parts have real shapes on a square tile grid, so fitting them is a puzzle.
- **Neighbour rules** give pros and cons: a capacitor beside a gun raises fire rate; heat beside a fuel tank makes it fragile.
- Every part has a **condition percentage**; data rules say when each type switches off, restarts or breaks.
- **Interiors are private** to the ship's own people.

### Garage builds, frozen at launch
Ships are designed in the orbital **garage**, which works out the ship's fixed numbers. **Once a ship leaves orbit its parts are frozen**; in battle only damage changes them.

### Ship zones (idea, not designed)
Hulls divided into zones (Engineering, Propulsion, Weapons, Command, Hangar, Cargo, Crew/Life support). A part in its matching zone gets a bonus; a hit to a zone hits its systems.

### Health: hull, shield and energy
- The **hull** is the ship's health. Hull damage stays for the rest of the sortie unless it is repaired (section 6).
- **Energy** is one pool, stored in batteries and refilled by reactors. Carriers, dropships and recharge bays can also refill it, and a parent ship tops up its wing, which keeps wings close.
- The **shield** draws on energy, so energy is the shield's health. Shield types differ: some weapons pass straight through shields, some do partial hull damage through them.
- An **empty shield alone does not crash the ship. An empty energy pool does:** the ship crashes and turns into crystal on the surface, with no slow drift first.
- Energy is spent on the shield, manoeuvres, transition-plane fighting, radiation outside the core's own type, storms and crew respawn.
- How much energy and shield a ship has depends on its build. Exact balance is not set.

**Example of a hit:** a shot reaches a ship with its shield up. Depending on the weapon and shield type, the shield absorbs it (draining energy), or part or all of it passes through to the hull. Hull damage then travels inward through the tile grid (section 5). If the hits drain the energy pool to zero, the ship crashes.

### Heat and power
- Power is the binding limit on most designs; a real build trades weapons or engines for reactors.
- Heat is a resource as well as a penalty: **cold builds** (many radiators), **hot builds** (some parts grow stronger when hot; vent at the right moment), and **sensitive parts** that shut down when hot. Heat leaves only through radiators on the hull edge.
- Heat, power, abilities and bursts are ship attributes switched on or off by what is inside the ship, handled by a **service**, not by the workers.

### Manoeuvre modules
Parts granting a short ability with energy cost, cooldown and heat, all as data: boost, air brake, strafe, dodge, flare, barrel roll, drift, jink, phase hop, seam slingshot, overcharge, cloak and others. A module can require a state (only while turning, say); neighbours change its numbers.

---

## 5. Combat

### Weapons
- Each weapon is data: damage, fire rate, range, arc, heat, and where needed **intercept** (shoots projectiles, for point defence) or **guided**.
- Aiming uses an **arc-entry lock**: a lock that builds while the target stays inside the gun's firing arc. Build rates are data.
- **Proposal:** damage classes (kinetic, energy, explosive, ion, radiation), with shields stopping some classes better than others.
- **Damage goes inside:** a hit lands on the hull from its real direction; most stop at the armour; a penetrating hit travels inward through the tile grid, damaging parts on its path. It is deterministic and never depends on who is watching.
- **No fires.** A **breach** is a hole in the hull (pressure loss).
- A core outside its own radiation type does less weapon damage (section 3).

### Artillery
A big feature. Each artillery part defines its own landing circle (the area where its shells may fall). No fuller design yet.

### Friendly fire
Friendly fire is a **toggle** for now, and the game must work both ways. The real game will have it **on**. It may be set per weapon, and is kept as data. An **IFF** part stops guns locking onto friends.

### Collision by size (on hold)
- Collision is on hold, but the server must be able to switch it on.
- **Same-size ships do not collide, except at large sizes** (threshold to set). Only allowed pairs are checked, from a data table.
- **Fighters do not collide with Frigates.** For the collision table, the dropship (a Frigate) is treated as **Cruiser** size for now; this is a setting.
- **First test:** fighters can hit the dropship; nothing else collides.
- **Riding on big ships (idea, not designed):** small ships fly on top of bigger ones to knock out turrets; needs a collision-table rule.

### Line profile through radiation zones
A shared helper reports, for a line from ship A to ship B, how much lies in each radiation type, how often the type changes, storms crossed and ships in the way. The Air plane has no radiation. It is used by **weapons, scanners and visibility**, and must be cheap.

---

## 6. Crew, crew stations, interiors, repair, droids

### Who has crew
- **Only Frigates and larger have crew.** Fighters and Corvettes do not.
- **Every ship can have AI modules.**
- Crew need life support; AI modules do not.
- A Fighter's crew stations are run by its pilot and its AI modules.

### Crew
- **Every crew member is a player.** Crew count is dynamic, and modules can replace crew.
- A player is **one person holding one thing at a time**: one crew station or one helm. To change ships you walk to a hatch, leave, board another ship and take its helm.
- **Dead crew stay dead** unless the ship has a **respawn chamber**; respawning costs energy from the ship's pool.
- **Skills last one mission** and grow from **commands actually given** at the crew station, not from time held, with a cap against spam.
- A per-ship policy says who may take a crew station: granted by the owner, any teammate, or invited players.

### Crew stations
- Roles: **Pilot, Gunner, Command (sensors), Engineering, Hangar, Security.**
- A manned station gives a bonus (for example Gunner: faster fire, longer range).
- **An empty station's part does not work** unless crew, an AI module or a backup fills the station.

### AI modules
AI modules can man crew stations. They run as an **AI service** that sends inputs like a player, through the same validators, never inside the simulation.

### Interiors
- Real interiors on the builder grid: corridors, doors, hatches on the hull skin, lockers, mech bays.
- **Every owner can zoom into their own ship** and see modules and damage, even a Fighter. **Walking and repair need crew or a droid aboard.**
- An interior "sleeps" at no cost until a penetrating hit, someone aboard, a repair or a boarding wakes it.
- In a fight each ship's interior runs as its own **interior world** (an interior service) at a faster rate, by default 4 steps per tick. It reports only events that change the ship (station or equipment off or on, speed or fire rate, breach, boarding). No change, nothing sent.

### Repair
- **Field repair** (crew or droid): up to about 90%, paid with materials from the hold.
- **Dock repair** at an orbital station: up to 100%, including broken parts; costs Amann.
- Destroyed parts are gone. Cores and crystal parts cannot be field-repaired. A part is repairable by hand only if a corridor reaches it.

### Droids
Repair droids run on batteries, walk to a damaged part, repair it and return to recharge. Players order them or set a repair policy. Droids can be shot.

---

## 7. Boarding

- An **assault ship** docks and sends boarders in. Boarders start with **no map**; a scan beforehand fills in part of it. Each person sees only a view cone cut off by walls and closed doors.
- **Proposal:** holding the command station for a set time transfers ownership; a captured ship keeps its parts, damaged; a defender may scuttle by overloading the ship's crystal core.
- **Hacking (design only):** a boarder at an empty, undamaged enemy crew station can take it for their side; security crew or AI can remove them.
- **Multi-ship boarding:** several ships can dock to one target at once, for example two enemy boarders and one friendly ship retaking it. Docked ships stay linked to the target until they undock.
- **Blast doors** close automatically on pressure loss, or by command; they absorb damage until they fail.
- **Ship destroyed mid-boarding:** the explosion travels through the interior into every docked ship, blast doors absorbing it until they fail. The wreck falls a few seconds before crystallising, so docked ships must undock in time.
- A boarding recovery helper saves every player's position and the interior state regularly, so a crashed boarding world can reload.
- A capture moves value, so it is saved on the hot log.

---

## 8. Sensors, view and control

### Sensors and scanners
- **Radar contacts:** radar or a radar uplink shows far ships outside visual range.
- **Clusters and the radar front:** a distant group shows as one vague cloud, like a wall; you see its front edge only.
- Detail depends on **sensor, distance and radiation crossed** (line profile). Storms can blank radar.
- **Uplinks** share sensor data across a fleet, shown in their own colours or icons.
- **Interior scanner:** sees part-way into a ship from the hull (pen-test depth), from a saved formula of scanner type, target hull material, distance and line profile.
- Only boarders docked to a ship, players aboard it and scanners (to their depth) see inside it.
- Sensors run in the visibility and scanner services, never the workers.

### Mission ring and tether
- The **mission ring** is the area you are responsible for. It is visible only to the players assigned to it (the team, or the one player), never the enemy. An arrow at its centre shows where it is, or will be, moving.
- The **tether** (leash) turns a ship back at the ring's edge, for now. Tether strictness is an option, a drop-down from off to strict. It is useful for fleets: a group of tethered ships turn around at the edge on their own.
- Later, mission creators may allow off-tether roles (interdiction, flank guards). In fractal fleets the rings nest.
- **Zooming out never changes your mission ring.** You can zoom out, look around and use your tools.

### View and plane switching
- Default view is wider than StarCraft's; players can zoom in. Camera modes: fit-all, snap-to-unit, magnifier bubble. Each ship type has a maximum zoom-out that parts can change; tiny fighters become icons.
- **Plane switching:** Shift + scroll jumps between planes; keys and an on-screen picker too.
- Your plane shows in full; other planes you may see show dimmed (toggleable); Transition shows both neighbours dimmed.
- **Targeting** is limited to planes your ship's rules allow; targets on other planes are marked.
- The server sends **only what you may see**; switching views is client-side.

---

## 9. Economy and the MMO side

- **Money is the Amann**, tracked from the start. It can be spent **anywhere, any time** (contracts, payouts). **Buying, selling and trading items happen at orbital stations**, not mid-battle. Repair and recharge may cost Amann.
- **Value safety:** money and items count only once saved, each with a unique id; duplicates are rejected; pending items cannot be used. Every value change has a **1-second hold** (a setting).
- **Contracts:** section 2. Ideas not yet designed: escort bids, "call in supplies" contracts, rescue alerts, insurance, after-action ratings. Salvage-only contracts may come later.
- **Market:** players list parts at their own price at orbital stations. A station shop making new parts is an idea.
- **Salvage:** destroyed ships leave wreckage with a chance of loot, components may be encased in the wreck's crystal, and ships **drop their cargo**. Rooks cut crystals into their hold and unload only at a mining bay.
- **Item history:** items record where they came from and who held them.
- **Reputation (REP):** several **hidden** tracks; others see only badges and plain history (contracts kept or broken). It moves slowly; commanding needs enough REP; votes are weighted. **Level** comes from mission XP.
- **Fractal fleets:** a leader flies a few big ships (Cruiser and up), each carrying a captain's wing of Frigates, each carrying pilots' small craft. Leaders pay the players under them; players may disobey or leave, at a REP cost.

---

## 10. Players and bots

- **Open roster:** players join and leave at any time; no fixed seats; caps are settings. Build for the final MMO now.
- **AI stand-in players** fill in for testing, joining through the admission service like real players.
- **Simple test bots:** turn toward the nearest target, shoot, keep scanning. They connect through a network gateway like players.
- **AI modules** man crew stations as a service (section 6).

---

## 11. How the server runs it

The server copies the layout of **MassDrift**. The layout is frozen; our own features are built on top of it as separate services.

- **One conductor:** starts each 75 ms tick (one simulation step), waits for every "done", hands a dead worker's shards to another worker. Nothing else.
- **One coordinator role** (run as copies): starts service copies, places shards on workers, adds workers under load and removes them when quiet.
- **Workers only simulate ships:** movement, firing, hits and part damage. Each tick they apply inputs, calculate, then swap slices. Shards are grouped by player; shard size copies MassDrift (dozens of shards) and is a setting.
- **Inputs flow one way:** player, network gateway, stored input stream, validator, then the owning worker on the next tick. One-off commands (dock, buy, take a crew station) go to the owning service, never straight to a worker. Rejected inputs go to the anti-cheat stream.
- **Visibility services** decide who sees whom; **network gateways** serve a few hundred players each and send each player only what they may see.
- **Everything else is its own service**, as many copies as needed: weather, radiation, crew, admission, garage, boarding, interior, scanner, mining, cargo, money, market, contracts, reputation, AI, archiver, anti-cheat. Most are **change-driven**.
- **Recovery:** the recovery stream keeps the last 8 slices per worker so another worker can take over a crash. One warm spare starts copying a struggling worker's shards early.
- **Value** goes through the hot log with an archiver behind it. After a crash, value services check the hot log so nothing applies twice.
- **Nothing is hard-coded:** every count, size, limit, rate and threshold is a setting; every service reports its load; no service may become a bottleneck. A new feature is a new service. Anything needing a change inside the workers' simulation goes to the owner first.

---

## 12. Open questions

Things the owner has not decided yet.

### World and weather
1. **Battle-scale weather:** a rad-map cell (about 1.2 km) is bigger than an area of operations, so a whole area sits in one radiation. Use the landing site's radiation, or finer battle weather? Is a ten-minute calm spell right?
2. **Danger margin:** what the full meter does (damage, drain, scrambled instruments), and how wide the margin is.
3. **Crystal supply:** how Band Lab mixing, storm rain and surface crystallisation add up; the anti-farming caps (and whether every wreck's crystal counts); and whether natural and wreck crystals have a type.
4. **Storms in the Air plane:** do they reach it?
5. **Descent and ratings:** check the existing descent flow; which classes may land; atmosphere and space ratings; how fast Transition drains atmosphere ships.

### Planes
6. **Transition details:** how long ships stay, energy cost, vulnerability, and whether Dreadnoughts sit there.
7. **"Always visible above a set size"** versus sensor rules; the threshold.
8. **Plane-aware hits and collision** would change the worker simulation and need owner approval; and who runs collision (workers or a separate service).
9. **View details:** default zoom per plane, dimming level, radar-front cluster size.

### Ships
10. **Class sizes:** exact size per class and what each can carry.
11. **Abilities** run as a service, yet some change movement inside the simulation; heat details; what barrel roll does.
12. **Frozen at launch** versus field repair, droids and hacked stations changing a ship mid-battle. Which changes besides damage are allowed, and can field repair restore hull?
13. **Crystal cores:** swappable between sorties, fate on death, mixed colours.
14. **Ship zones** have no design; **tile size on big hulls** (uniform tiles or larger per class).

### Combat
15. **Friendly fire:** who sets the toggle and where; IFF and shield rules in each mode.
16. **Collision table:** every pair beyond the first test, and the large-size threshold.
17. **Damage model:** shield types and pass-through, penetration method, line-profile effects on weapons, balance values; artillery beyond the landing circle; projectile bursts (deferred).

### Crew and interiors
18. **Empty stations:** what a "backup" is; which parts need which crew station; final role list and bonuses (some designs list four roles, not six).
19. **Juggle versus crewing:** who flies and fights the ships you are not steering, what "standing orders" are, and how holding a crew station fits with commanding your own fleet.
20. **Crew death:** is the respawn chamber the older "cloning station"; what a dead player does next.
21. **Walking and interiors:** how walking reaches the server; interior world numbers (report rate, worlds per copy, players per boarding); sightlines and whether sound reveals positions.
22. **Controls and skills:** the full list of flight, aiming and order controls, and which commands count toward skills.
23. **Droids:** who pays, refunds, captured ships' droids.

### Boarding
24. **Boarding rules:** board only when the shield is down and power low; hold time; scuttle; attacker pays on loss; recapture; flying a captured ship at once; fit with shard moves; crew moving between ships; scanner range per grade.

### Tether and view
25. **Tether levels:** the default strictness and what each level does (the "leave the ring early" penalty only applies when it is loose); whether a wider zoom from parts widens the tether; how view range, sensor range and what the server sends relate.

### Economy and MMO
26. **Contract starter set** (section 2) needs owner confirmation and default numbers; the arrival bonus does not yet allow for descent time.
27. **Missions:** who creates missions and areas of operations, how many run at once, how players are assigned to a mission ring, and how a contract's zone relates to a mission ring.
28. **Wreck contents:** whether loot, encased components and dropped cargo are one mechanism; who owns what is recovered; how this meets salvage rights.
29. **Hot log and item history:** the hot-log design is still a proposal awaiting review; item history has no written design.
30. **Progress and prices:** what a new player starts with; how XP and Level are computed and what Level unlocks; what REP gates besides commanding; price rules for repair, recharge and a station shop.
31. **Fleets and clans:** whether fleet pay is a contract; how clans and fractal fleets relate to loose teams.
32. **Older ideas with unknown status:** beat mode, turn mode, and "a destroyed ship's replacement is a new generation".

### Players and bots
33. **Bot rules:** admission tokens so bots cannot take human seats; abuse limits; smarter bots later?

---

## Sources
- Work order: target architecture (owner answers to 2026-12-10); core rules.
- Fleet doctrine; weather plans; multiplane combat, crew station, interior and small-craft designs; garage requirements.
- Backlog sweep, decisions log, rundown comprehension report.
