# Amann Assault: game design rundown

How the whole game works, in plain English, for someone new to the project. It reflects the owner's decisions up to 2026-12-11. Older owner rulings (Nov 22-29) are included as decided unless a newer decision replaces them. Anything undecided is in section 16; the deepest systems have extra detail in the appendices.

Labels used below:
- **Decided:** the owner has ruled on it. Text with no label is decided.
- **Proposal:** written in a design document, not yet confirmed by the owner.
- **Idea, not designed:** the owner's idea, with no design written yet.
- **Older alternative:** a different answer from an older document, kept for reference where the owner has not settled a conflict.

"Station" means two things. An **orbital station** is a service in orbit (market, hangar, repairs). A **crew station** is a seat inside a ship (pilot, gunner and so on). This document always says which. "Gateway" also means two things; see the glossary. "Zone" is used only for radiation; a contract's area is its **COP**.

---

## Glossary

### Game terms

| Term | Meaning |
| :--- | :--- |
| **Amann** | The game's money. Everything that pays is in Amann. |
| **Orbital gateway (crystal gateway)** | A miles-wide ring of crystal-built stations in orbit. It is the only way through the outer atmosphere. Ships drop through it and climb back to it. It cannot be attacked or touched. More players means more gateways. |
| **Orbital window** | The period when a surface area lies under a gateway. It is open for 20 minutes, then closed for 20 minutes (settings). |
| **ETA** | Shown before a drop: the time you have before the window closes and you would be stuck on the planet for the next 20 minutes. |
| **Landing ring / target rings** | The descent guide only. The rings drawn around your chosen landing point; you steer to stay inside them as you descend. They also show how far you can land and still return on one tank. |
| **Sortie** | One trip from orbit to the planet and back (or not back). It moves through named stages (section 2). |
| **Sortie stages** | Staged in orbit, inbound, air combat, main layer, extracting, ascending, orbit safe, settled. |
| **Extraction** | Successfully crossing from the upper atmosphere into orbit. The only way ships and cargo leave the live world, and the point where pay is settled. |
| **Plane** | One of the stacked flat battle layers: Air, Transition, Ground. A ship is on one plane at a time. |
| **Area of operations** | Where you are fighting. |
| **COP** | Contract operations area: the area a contract applies to. |
| **Contract** | A paid job with strangers. It never gives the buyer command over the hire. |
| **Mission** | Play with strangers where you are under someone's control, or control others. Only missions give command authority. |
| **Fleet action** | Play with your clan. |
| **Clan** | A player's own standing group. Older documents call this a "fleet". |
| **Personal ship roster** | The ships one player owns. |
| **Fractal fleet** | A nested command chain: a leader's big ships carry captains' wings, which carry pilots' small craft. |
| **Mission ring** | The area you are responsible for. Visible only to the players assigned to it. |
| **Tether / leash** | The same thing: the rule that keeps a ship inside its mission ring by turning it back at the edge. |
| **Wing** | A group of smaller ships carried by, and working around, a parent ship. A **captain's wing** is the wing a captain leads. |
| **Small craft** | Fighters and Corvettes. They have no crew. |
| **Dropship** | A Frigate that carries ships and players down to the surface and back up. |
| **Rook** | A Fighter that can mine. |
| **Hive** | A carrier ship type. |
| **Energy** | One pool per ship, stored in batteries and refilled by reactors. The shields draw on it. An empty pool means the ship crashes. |
| **Damage shield** | The shield that absorbs weapon hits, powered by energy. |
| **Crystal shield** | The shield that stops a live ship from crystallising on the surface. |
| **Crystal core** | The part that sets how a ship copes with each radiation type. It has a colour (radiation type). |
| **Radiation types** | Cinder, bloom, brine, halo, arranged on a colour wheel. Each has two neighbours and one opposite (cinder and brine, bloom and halo). |
| **Native radiation** | The natural radiation at a spot, from the weather. |
| **Artificial field** | A radiation field projected by a ship's emitter module, usually a dropship's. It can help or harm everyone inside it. |
| **Emitter** | The module that projects an artificial field. Hull-mounted or gimballed. |
| **Rad map** | The server's published map of which radiation leads (is strongest) where, drawn as crisp outlines. |
| **Seam** | An edge between two radiation types. It carries a mildly damaging discharge. |
| **Front** | A strip where no radiation clearly leads. Fronts are the widest, worst parts of the danger margin. |
| **Pair event** | A named weather reaction when two particular radiation types meet in a storm. |
| **Danger margin / danger meter** | A band along every zone edge and front. A meter builds while a ship is in it and does damage when full. |
| **Band Lab** | The chosen weather model: Jupiter-like bands of the four gases flowing, rubbing and mixing. |
| **Outer shell** | The merged radiation layer at the top of the atmosphere. Impassable except through a gateway. |
| **Material pool** | The minable crystal a wreck leaves: half the destroyed parts' material value, plus any cargo. Older documents call it "minerals". |
| **Pen-test depth** | How far into a ship's interior a scanner can see from the hull. |
| **IFF** | "Identify friend or foe": a part that stops guns locking onto friends. |
| **AoE** | Area of effect: a weapon whose blast hits everything within a radius. |
| **EVA** | Going outside the hull: walking or tethered along a ship's outside to reach radiators, breaches or outside systems. |
| **Infantry / mech** | Players on foot inside ships (boarders, medics, engineers), and slower armoured suits. |
| **Rad-diver** | A future ship type that submerges into a radiation layer: slow, stealthy, with risks tied to its type. |
| **Ghost** | Your ship and body while you are disconnected. Reconnecting reclaims your ghost. |
| **Custody** | Who physically holds an item right now (which ship's hold). |
| **Beneficiary** | Who an item is owed to under a contract. |
| **Recipient (extractor)** | Who actually took the item into orbit. Custody, beneficiary and recipient are tracked separately. |
| **Manifest** | Your orbital cargo store: raw crystals, encased parts and materials. Finite, can be upgraded. |
| **Delivery lot** | One planned load in a supply contract, with its own cargo list, method, destination and share of the fee. |
| **Sign-on pay** | The part of a contract's pay earned for committing to the job, separate from objective pay. |
| **Command Rank** | Earned leadership standing. Sets how many missions you can create and how many players you can hire. |
| **Experience Rank** | Earned standing that sets which official station market items and licences you can buy. |
| **Fleet Mass** | A measure of the material worth of a player's or clan's ships. What it counts is open. |
| **REP** | Reputation: several hidden tracks; others see badges and plain history. |
| **Bounty / warrant** | An in-world price on a player, with a tracked legal case. A target is worth more captured alive. |
| **Levy** | A fine in Amann for a verified in-world offence, open to appeal. |
| **Tribunal** | An anonymous player jury that reviews cheating complaints (idea). |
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
| **Network gateway** | A server process that connects a few hundred players, takes their inputs and sends them what they may see. Not the orbital gateway. |
| **Validator** | A service that checks each input for ownership and legality before it reaches a worker. It keeps no state. |
| **Hot log** | The saved log where every change of value (money, items) is recorded. |
| **Archiver** | Copies older hot-log events to permanent storage. |
| **Recorded history** | The stored streams of what happened (inputs, events, value changes), readable after the fact. |
| **Warm spare** | An idle worker kept ready. When a worker shows warning signs, the spare starts copying its shards early so a switch is quick. |
| **Planet-wide pause** | Everything on the planet stops together when the weather service fails, then resumes after a short shared countdown. |

---

## 1. What the game is, and the core loop

Amann Assault is a browser game of fleet combat over a living planet, growing into an MMO for thousands of players. Each player owns a small fleet of ships built from parts. The core skill is the **juggle**: you steer one ship at a time while the rest follow standing orders, so the skill is choosing which ship gets your attention. The planet's surface is covered in shifting **radiation zones** driven by emergent weather. Players drop from orbit to fight, mine crystals, salvage wrecks and do paid jobs for each other, then climb back to sell, repair and refit. On the MMO side, players hire each other through **contracts**, build **reputation**, and form nested **fractal fleets**.

It is a persistent world: the planet is one continuous surface, groups can meet and compete for the same crystals, and players can drop into a battle already in progress. Radiation is the main limit on travel.

**Core loop**
1. **Orbit (menus):** buy parts, build or refit ships in the hangar, check the weather, find a contract, choose a landing point.
2. **Drop:** descend through the crystal gateway. From then on the ship's parts are frozen.
3. **Planet:** fight across the planes, mine crystals, complete objectives, survive radiation and storms, manage energy.
4. **Climb back** to orbit with cargo before energy or the orbital window runs out.
5. **Settle:** sell, repair, recharge, get paid, gain rank and reputation. Repeat.

Players play in three ways: alone or on loose teams through **contracts** (jobs with strangers), in **missions** (with strangers, under someone's command or commanding others), and in **fleet actions** (with their clan).

---

## 2. A sortie, step by step

### How you drop
1. **Find a contract** on the board (or pick a destination yourself).
2. **The globe focuses:** it spins to centre on the contract's area.
3. **Window and ETA:** it shows the orbital window for that area and the ETA, the time you have before you would be stuck on the planet for 20 minutes.
4. **Click your landing point.** Landing sites must be physically reachable.
5. **Click Drop.**
6. **Descend:** the camera finds your ship descending through the crystal gateway. You fly the real descent in the live world (no separate mini-game), steering to stay inside the target rings, avoiding enemies, braking with thrust and turning weapons toward threats.

Descending ships are present in the live world and can fight and be fought. They use downward sensors, weapons and links to allies. Players may land during storms, and they see the live weather on the way down.

### Sortie stages
Every sortie passes through the same stages. Damage and energy carry across stages, and each change of stage happens exactly once.

| Stage | What is happening |
| :--- | :--- |
| Staged in orbit | Ships loaded, contract chosen, waiting to drop |
| Inbound | Descending through the gateway and upper atmosphere |
| Air combat | Fighting in the Air plane on the way down (or staying there by choice) |
| Main layer | On the Ground or Transition plane: fighting, mining, doing the job |
| Extracting | Heading for the gateway with cargo, inside the window |
| Ascending | Climbing to orbit |
| Orbit safe | Crossed into orbit; ships and cargo have left the live world |
| Settled | Pay, cargo and rewards recorded |

Some players may spend their whole career in one layer, for example as upper-air escorts.

### Windows and timing
- The planet turns under the gateways. A surface area has its orbital window for **20 minutes**, then waits **20 minutes** for the next (settings).
- Landing on the far side of the window gives more time, because rotation carries the landing area toward the departure side. Waiting longer is a push-your-luck choice: more time to work, less time to call for help.
- Enter on one side of the window and leave near the other, before rotation carries the area out.
- A ship must **reach orbit** before its window closes. Starting the climb in time is not enough.
- Missing the window leaves you on the planet. You keep manual control and return to the surface, then wait for the next window. Repeated supply deliveries can keep you alive meanwhile.
- **Ascent guidance** shows a reachable corridor and an estimated arrival time.
- More players means more gateways (a setting). Extra windows are open to everyone, announced in advance, and keep their announced closing times when population falls.

### Abort, abandon and leaving
- **No descent abort** for now. Once you drop, you land.
- **Abort an ascent** by cutting throttle and landing gently.
- Extraction is **player by player**. A departing dropship can leave ships on the surface; they stay in the world until their energy runs out, and another player can pick them up.
- **Abandoning** your remaining ships self-destructs them. You may instead stay until death or extraction.
- **No return** after you personally leave a sortie, and no second active sortie at the same time.
- A dropship can extract a full load while its pilot stays on the planet, fills another ship and asks for a contracted pickup.

### Extraction is the settlement point
- Only a successful crossing from the upper atmosphere into orbit takes ships and materials out of the live world. Modes without evacuation take out nothing.
- Starting the climb, opening the orbital menus or making a mining claim does not make cargo safe or spendable. Cargo stays at risk in the carrying ship until extraction.
- Once your dropship leaves, the orbital menus and market open to you while the sortie continues for others.
- Pending payouts do not stop you playing; you can use money that has already settled.

---

## 3. The first full game loop

Money exists because contracts pay. The first complete loop to build and test:

1. **Post:** a player posts a contract asking for help, with a payment and a deadline. Posting works from anywhere, in battle or in orbit.
2. **Accept:** another player sees it on the board and accepts.
3. **Drop in and complete:** that player drops in like any other player (open roster) and does the job.
4. **Pay out:** the money transfers to them.

**First-loop defaults (decided, all settings):** goal type **Defend**; payment held **in full up front**; **one taker**; a **real-time deadline**; **automatic payout** if the poster does not approve within a set time.

A **contracts service** and the **money service** record each step on the hot log. The contracts service judges completion by reading kills, damage and ring presence from the recorded history after the fact; it does not need to be instant. Nothing about contracts runs on the workers or the conductor.

### The contract board
- Everyone sees every contract on one main board, in battle or in orbit. Nearby players get priority.
- **Filters (proposal):** type, area, pay, distance from the orbital window, priority, whether your current hangar meets the requirements, faction or nation of the poster, and time (now, within 4 hours, next day, next week).
- Teams are loose; a player can work alone.
- A contract can allow several players to take part or deliver, if set that way; pay is split by the contract's terms.
- A delivery point is an area set in the contract, not a moving ship.

### Contract building blocks (proposal)
Contracts are a deep, data-driven system; every number is a setting on the contract. A contract = a **goal type** + **COP** + **deadline** + **payment terms** + any number of **milestones and modifiers**.

| Goal type | Done when |
| :--- | :--- |
| Defend | The protected ship or point survives until the timer ends |
| Hold zone | The contractor stays inside the mission ring for X seconds |
| Destroy | X enemy ships (or a named target) destroyed in the COP |
| Escort | The protected ship reaches a point or orbit |
| Mine / haul | X crystal of a colour delivered to the contract's delivery area |
| Salvage | Parts or crystal recovered from wrecks in the COP |
| Scout | X targets or an area scanned with a scanner |
| Supply | Cargo or energy delivered to a drop area (Appendix A) |
| Pickup / rescue | A stranded player or their cargo carried to orbit |

| Milestone or modifier | Example |
| :--- | :--- |
| Sign-on | Part of the pay earned for committing, e.g. 1,000 total = 500 sign-on + up to 500 for objectives |
| Time in COP | Paid per minute held, up to a cap |
| Per kill | Y Amann per enemy destroyed in the COP, by size class |
| Damage-based | A bonus pool that loses Z Amann per hull point the protected ship loses |
| Arrival | Bonus for arriving within X seconds of acceptance |
| Staged | Part of the pay at each milestone instead of all at the end |
| Salvage rights | The contractor keeps wreck salvage in the COP |
| Penalty | Leaving the ring early, or friendly fire, costs Amann |

**Payment terms:** full escrow up front, partial, or on completion only; refund rules on failure; poster approval or automatic payout. Older alternative: supply contracts reserve only the delivery fee rather than the full payment; it may differ per contract type (section 16).

**Rules that apply to every contract:**
- **Offer, counteroffer, accept.** Both sides accept the same version; later changes need both sides' agreement and apply only going forward. A plain-language preview shows what pays and each side's risk before acceptance.
- **Sign-on vesting and cancellation** are written into the contract, so a hire cannot take the sign-on pay and walk away.
- **Bonuses come only from records** (combat, position, cargo and event history), never from what a player's client claims.
- A hired defender who holds their post while no enemy comes still earns the service pay; kill bonuses may go unearned (the poster may pay them anyway).
- **Concurrent contracts** are allowed only when your other commitments are disclosed. The server flags opposing interests, time clashes and hostile targets. Standard terms: Strict (no overlap), Approval Required (default), Open.
- **Secret contracts** (espionage) may come later.
- **Reviews:** hires review employers and employers review hires, tied to verified contracts.

---

## 4. The world

### The planet
- One planet, **1,000 miles in diameter**. One game unit is one metre; an area of operations is about 1 km across.
- **Orbit is menus only, for now.** The orbital stations (market, hangar, repairs) are menu screens (section 13), not a place to fly. No fighting in orbit.
- **The outer shell** cannot be crossed except through a gateway; supply ships travel sideways under it.
- **Orbital gateways** cannot be attacked or touched, but ships can fight during ascent and descent, and all ships high in the climb share one plane.

### Planes
The battlefield is **2.5D**: flat 2D planes stacked by altitude, not true 3D.

| Plane | What lives there | Weather |
| :--- | :--- | :--- |
| **Air** | Atmosphere-rated fighters; supply ships; escorts and ambushers; dropships on descent and ascent | Wind; **no radiation** |
| **Transition** | Dive bombers and strike craft on attack runs | **The worst radiation effect** (default 33% worse, a setting): a mix of everything near the surface |
| **Ground** | Crystals, mining craft, landed dropships, **ground ships** | Radiation zones and storms |

- Entering and leaving a plane takes time.
- Staying in Transition needs a special shield or hull. Strike craft there lose energy fast, fight a few minutes, then leave to recharge.
- **Air ships take the biggest penalty in Transition**, so they cannot camp ground ships from above.
- **Dropships punch straight through** Transition and must save energy to do it. Low hops near the surface also burn a lot of energy in the high gravity; replacement energy must be delivered.
- The surface radiation sits in its own layer. Ships can climb above it, at a high energy cost.
- Plane rules are **data**: which planes a ship may move to, detect, target or collide with can each differ. New planes are added by configuration; a **radiation-submerged plane** for rad-divers is a future idea.
- Ships above a set size are always visible from other planes.
- Older alternative: layers named Surface, Low Air, High Air and Orbit, with no Transition plane (section 16).

### Radiation zones and weather
- **Weather is emergent** and performance comes first. The model is the **Band Lab**: Jupiter-like bands of the four gases flowing, rubbing and forming eddies.
- **Weather does not run out.** Mixing gas is used up and becomes crystal, but very low pressure spawns new gas and a storm; the measured steady state is near 74% gas over an hour.
- There is **one planetary weather simulation**, run as its own service on a slow clock. A spot should hold its radiation for about ten minutes, so players can judge it by eye.
- It publishes the **rad map**. Everyone is judged against the same map. Players see the live map (and can zoom into it before dropping) but never the raw simulation, so nobody can forecast it. Older alternative: forecasts may come later, possibly from third parties (section 16).
- Weather keeps running where nobody is. Storms persist across empty regions.
- **Fronts** and every zone boundary carry a **danger margin**, so players cannot ride the edges. A danger meter builds there and causes damage when full.
- **Seams:** a ship's native radiation changes when a boundary passes its centre. Every seam has a mildly damaging discharge, so lingering on it or crossing it again and again is dangerous. Quick crossings hurt less than travelling along a seam. There are no stacked bonuses for crossing borders.
- Weather and radiation are checked only when they change under a ship, never polled.
- **Weather manipulation ships (idea):** pushers, tugs and sprayers that move radiation to open safe paths or create hazards, limited by energy, cooldowns and area caps. Combat explosions and salvage cuts may also disturb local weather (not ruled).

### What radiation does to a ship
A ship's **crystal core** decides how it copes. One core type applies to the whole ship for now: weapons, shields, energy and thrusters. In its own type it works at 100%. Outside it, the ship suffers **more energy drain, less weapon damage and lower shield efficiency**:

| Zone the ship is in | Effectiveness | Flight time on one battery |
| :--- | :--- | :--- |
| Core's own type | 100% | 100 s (example) |
| A neighbouring type | 67% (33% worse) | 67 s |
| The opposite type | 34% (66% worse) | 34 s |

- All numbers are settings. Opposite types are not neutral.
- The starter mining beam takes the same 100 / 67 / 34 table, with an otherwise flat response.
- Core mismatch numbers stay fixed; **storm severity** changes how much a storm interferes and how many effects it triggers.
- Effects must be **visible** to players: show native radiation, core type, any active artificial field and the current percentages, with icons and labels as well as colour (for colourblind players).
- There is **no universal best colour** and no permanent immunity. Kinetic, heat, pressure and explosive damage still work everywhere.
- **Proposal:** weapons, shields and plating can carry their own type later; special weapons grow or weaken with time spent in a radiation type; crossing bonuses are rare.
- Players choose their core type in the hangar. Whether changing it is free is open (section 16; older alternative: free in orbit).
- **Artificial fields** from dropship emitters can protect or harm ships inside them; the rules are in Appendix C.

### Storms
- Storms form where pressure gets very low as gases use each other up.
- Storm reactions usually happen along a front touching a different radiation type. When two particular types meet, a named **pair event** can occur. Ten names exist from an older spec (The Forge, Sinkmaw, Overbloom, Flashover, Quench Fracture, Wildfire Front, Detonation, Frost Lattice, Squall, Pollen Storm); their rules must be recovered, not invented.
- Planned effects, as data: **blank radar, damage over time, fast energy drain.** Ships hunkered inside a closed dropship are sheltered.
- An **orbital feed** shows players the radiation layout and incoming storms within their view range, whatever their mission ring.

### Crystals
- Crystals are the planet's resource and are gathered **only on the ground**. Four types, one per radiation.
- **Crystal rain:** when a storm breaks along a seam, both gases drop crystals of their own colour. Rain crystals are minable, created once only, with caps to stop farming.
- **Everything without energy crystallises:** anything touching the surface turns to crystal, including every wreck. A live ship is protected by its **crystal shield**, which covers its underside. What happens when the crystal shield module is destroyed is open.
- **Out of energy** a ship crashes and turns to crystal. A destroyed ship falls for a few seconds, then crystallises. Anyone can mine the result (older alternative: only salvage-capable ships may, section 16).
- Components inside a wreck have a chance to be **encased** in the crystal and recovered. **Idea:** encased components gain traits as they age.
- **Ancient crystals (idea):** crystals that grow in value over time and become prizes for factions and clans, with big multi-role contracts and battles.
- Crystals feed cores, many parts, and repairs of crystal parts (same type needed).
- Older alternative: older documents call the mined output "minerals" (section 16).

### The world persists
- Consequences continue while a place is empty: energy runs down, ships crash and crystallise.
- Dropping at a new place finds new crystals. Returning to a place restores what was left there, including wreck crystal; mined-out crystal stays gone.
- No arbitrary resets of the economy or ships.

---

## 5. Ships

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

- Each class is larger than the one below and can carry smaller ships, which makes fractal fleets possible. Exact sizes and carrying capacity per class are open.
- **The hull is a budget; the loadout is the role.** Roles include interceptor, brawler, sniper, artillery, bomber, point defence, anti-air, carrier, miner, salvager, supply, radiation boat and assault (boarding) ship: rock-paper-scissors with a cost curve, not a ladder.
- **The hull is the ship's identity.** Its blueprint sets its look, outline, fit, hits, power and salvage. Each hull has its own silhouette and its own interior cell shape. Replacing the core keeps the ship's identity.
- **Existing ship designs and silhouettes are kept.** Roster names in use: THE JACK, GRAYZER, NEEDLE, ANVIL, MANTA, BULWARK, HARPOON, HIVE, QUIVER (their classes need a catalogue check).
- **Operating regions:** ships are designed for particular regions. Energy and thrust alone do not make a ship orbit-capable; ships without ascent technology must be carried.
- **Starting loadout (proposal):** one fighter, one miner, one energy pack.

### Parts and hulls are data
- **All content is data, never code:** ships, hulls, parts, weapons, sensors, scanners, plane rules and the collision table live in the ship library.
- Scales are **open-ended** (rarity, size); later data packs can add, change or remove anything.
- Parts have real shapes on a square tile grid, so fitting them is a puzzle. Larger ships take larger parts. Older alternative: earlier builders used sockets, an 18-block set or a 10x7 bay (section 16).
- **Neighbour rules** give pros and cons: a capacitor beside a gun raises fire rate; heat beside a fuel tank makes it fragile. The builder previews neighbour effects; no hidden bonuses.
- Every part has a **condition percentage** that scales its performance; data rules say when each type switches off, restarts or breaks.
- Some parts **bind on installation**, to protect custom builds.
- **Interiors are private** to the ship's own people.

### Hangar builds, frozen at launch
Ships are built **only in orbit**, in the hangar, which works out the ship's fixed numbers. There is no on-planet ship building. **Once a ship leaves orbit its parts are frozen**; in battle only damage changes them.

### Ship zones (idea, not designed)
Hulls divided into zones (Engineering, Propulsion, Weapons, Command, Hangar, Cargo, Crew/Life support). A part in its matching zone gets a bonus; a hit to a zone hits its systems.

### Health: hull, shields and energy
- The **hull** is the ship's health. Hull damage stays for the rest of the sortie unless it is repaired.
- **Energy** is one pool, stored in batteries and refilled by reactors. Carriers, dropships and recharge bays can also refill it, and a parent ship tops up its wing, which keeps wings close.
- Ships have **two shields**: the **damage shield** absorbs hits, and the **crystal shield** stops the ship crystallising. Both draw on energy, so energy is the shields' health.
- Shield types differ: some weapons pass straight through shields, some do partial hull damage through them.
- An **empty shield alone does not crash the ship. An empty energy pool does:** the ship crashes and turns into crystal on the surface, with no slow drift first.
- Energy is spent on the shields, manoeuvres, Transition-plane fighting, radiation outside the core's own type, storms, low hops and crew respawn.
- How much energy and shield a ship has depends on its build. Exact balance is not set.

**Example of a hit:** a shot reaches a ship with its damage shield up. Depending on the weapon and shield type, the shield absorbs it (draining energy), or part or all of it passes through to the hull. Hull damage then travels inward through the tile grid. If the hits drain the energy pool to zero, the ship crashes.

### Heat and power
- Power is the binding limit on most designs; a real build trades weapons or engines for reactors.
- Heat is a resource as well as a penalty: **cold builds** (many radiators), **hot builds** (some parts grow stronger when hot; vent at the right moment), and **sensitive parts** that shut down when hot. Heat leaves only through radiators on the hull edge.
- Overheating weakens or disables systems, forces cooldowns and can damage corridors; exposed radiators are targets.
- Heat, power, abilities and bursts are ship attributes switched on or off by what is inside the ship, handled by a **service**, not by the workers.

### Movement and manoeuvre modules
- Normal flight keeps a fixed speed per class and a limited turn rate, so movement is predictable.
- **Manoeuvre modules** grant a short ability with energy cost, cooldown and heat, all as data: boost, air brake, strafe, dodge, flare, barrel roll, drift, jink, phase hop, seam slingshot, overcharge, cloak and others. A module can require a state (only while turning, say); neighbours change its numbers.
- **Proposal:** scripted manoeuvres such as a banked hard turn, S-turn and break turn, later loops; no free teleport, hidden speed boost or invulnerability.

### Steering and commands
- You give your own ship a direction; if the ship has a pilot, the pilot steers.
- **Standing orders** are the last order given. When you switch ships (instantly, for example with number keys), the previous ship keeps its last heading.
- **Base commands:** set heading, retarget, dock, self-destruct, select weapon. More are welcome.

---

## 6. Dropships, carriers and hangars

- **Dropships carry ships and players.** Passengers can take damage when the dropship is hit, and a dropship destroyed with passengers aboard kills or loses everyone and everything still inside.
- **Touchdown is dangerous:** a landed dropship can be shot at once. Ships already released stay in the fight.
- **Unloading** is a setting: one after another with no delay, or timed (the first ship at once, then one every 60 seconds). No passenger can be aboard and on the surface at the same moment.
- **Dropship types** are data: some carry only fighters, others mixed small craft, medics, infantry and vehicles; some reach only high altitude. A capital dropship carrying four smaller craft is a candidate number.
- **Hangars count loaded mass**, and ships must physically fit their hangar. **Nested carriers** can carry ships that themselves carry ships.
- **Carriers** may hold hundreds of fighters. Bay types trade launch and recovery rate, repair slots, cargo, shielding, crew and energy.
- **Docking** needs a request, acceptance and open doors. Authorised ships dock by flying into an opened bay. Clan-owned ships need a minimum clan rank (a setting).
- Inside a moving friendly carrier you can recover, repair, switch into a carried ship and relaunch, subject to permission, a free slot, speed, door state and life support.
- **Hangar doors can be damaged.** An emergency evacuation of carried ships has costs and risks.
- Dropships carry **anti-air guns** (section 7).
- **Dropship modules** can protect or recharge the ships around them (Appendix C).
- A compact **status panel** at the bottom of the screen shows the selected ship's bays, passengers, energy, cargo and window, without covering the battle.

---

## 7. Combat

### Weapons
- Each weapon is data: damage, fire rate, range, arc, heat, and where needed **intercept** (shoots projectiles, for point defence) or **guided**.
- A weapon build is its type plus modules, orientation, heat and energy budget, firing arcs and sensors; combinations and quality give thousands of builds.
- **Hardpoints, turret arcs and weapon groups:** each mount has its own turn limit and speed. Weapons can be grouped. Whether weapons can be mounted anywhere or only on hardpoints is open.
- **Turrets:** some mounts aim on their own. Larger ships may have **player-operated turrets** and missiles. A very slow small turret ship that fires independently of its heading is planned.
- Aiming uses an **arc-entry lock**: a lock that builds while the target stays inside the gun's firing arc. Build rates are data.
- **Missiles, rockets and torpedoes** use a **hold-and-release lock**: hold to build the lock, release to fire. Long-range guided missiles have a limited lifetime.
- **Huge beams** on capital ships can wipe out hundreds of small craft along their path.
- **Proposal:** damage classes (kinetic, energy, explosive, ion, radiation), with shields stopping some classes better than others.
- **Damage goes inside:** a hit lands on the hull from its real direction; most stop at the armour; a penetrating hit travels inward through the tile grid, damaging parts and injuring crew on its path. It is deterministic and never depends on who is watching.
- **No fires.** A **breach** is a hole in the hull (pressure loss). Older alternative: overheating causes fire risk (section 16).
- A core outside its own radiation type does less weapon damage (section 4).

### Area-of-effect weapons
Deliberately powerful **AoE** weapons can clear large groups of ships. Each blast is **one explosion event**, not thousands of fragments; each victim is hit once, and shields and friendly-fire rules still apply.

### Artillery
A big feature. A shell flies a **ballistic arc** (launch point, direction, speed, gravity and wind). Each artillery part defines its own landing circle (the area where its shells may fall).

### Bombing and anti-air
- **Bombing runs:** an air unit drops a bomb on a ground footprint; anti-air may intercept it on the way.
- **Anti-air guns** target chosen planes, with their own arc, ammunition or energy and line of sight, on dropships, larger ships and fixed batteries. AA coverage is drawn as circles, sectors or cones.
- Upper-air craft are mostly paid mercenaries (escorts, interdiction, bombing, AA suppression), since many cannot descend.

### Friendly fire
Friendly fire is a **toggle** for now, and the game must work both ways. The real game will have it **on**. It may be set per weapon, and is kept as data. An **IFF** part stops guns locking onto friends; locking and damage eligibility are separate rules.

### Collision by size (on hold)
- Collision is on hold, but the server must be able to switch it on.
- **Same-size ships do not collide, except at large sizes** (threshold to set). Only allowed pairs are checked, from a data table.
- **Fighters do not collide with Frigates.** For the collision table, the dropship (a Frigate) is treated as **Cruiser** size for now; this is a setting.
- **First test:** fighters can hit the dropship; nothing else collides.
- **Riding on big ships (idea, not designed):** small ships fly on top of bigger ones to knock out turrets; needs a collision-table rule.

### Line profile through radiation zones
A shared helper reports, for a line from ship A to ship B, how much lies in each radiation type, how often the type changes, storms crossed and ships in the way. The Air plane has no radiation. It is used by **weapons, scanners and visibility**, and must be cheap.

---

## 8. Crew, crew stations, interiors, repair, droids

### Who has crew
- **Only Frigates and larger have crew.** Fighters and Corvettes do not.
- **Every ship can have AI modules.** Older alternative: optional AI is off by default (section 16).
- Crew need life support (bought with build resources); AI modules do not.
- A Fighter's crew stations are run by its pilot and its AI modules.

### Crew
- **Every crew member is a player.** Crew count is dynamic, and modules can replace crew.
- A player is **one person holding one thing at a time**: one crew station or one helm. To change ships you walk to a hatch, leave, board another ship and take its helm.
- **Dead crew stay dead** unless the ship has a **respawn chamber**; respawning costs energy from the ship's pool. Lost crew reduce the ship's crew until replaced or rescued.
- **Skills last one mission** and grow from **commands actually given** at the crew station, not from time held, with a cap against spam.
- A per-ship policy says who may take a crew station: granted by the owner, any teammate, or invited players.
- **Four separate things:** mission command, ship ownership, assigned stations and who the server lets simulate the ship. Control of another player's ships is a mission or fleet-operation permission; clan membership and contracts never grant it.

### Crew stations
- Roles: **Pilot, Gunner, Command (sensors), Engineering, Hangar, Security.** Mounts and stations are assigned separately.
- A manned station gives a bonus (for example Gunner: faster fire, longer range). Multicrew can manage power, shields and guns.
- **An empty station's part does not work** unless crew, an AI module or a backup fills the station.

### AI modules
AI modules can man crew stations. They run as an **AI service** that sends inputs like a player, through the same validators, never inside the simulation.

### Interiors
- Real interiors on the builder grid: corridors, doors, hatches on the hull skin, lockers, mech bays. Crawlspaces and maintenance conduits are narrow, slow routes that mechs cannot use.
- **Every owner can zoom into their own ship** and see modules and damage, even a Fighter. **Walking and repair need crew or a droid aboard.**
- An interior "sleeps" at no cost until a penetrating hit, someone aboard, a repair or a boarding wakes it.
- In a fight each ship's interior runs as its own **interior world** (an interior service) at a faster rate, by default 4 steps per tick. It reports only events that change the ship. No change, nothing sent. Infantry and EVA run inside these worlds, never as a process per person.

### EVA and exposure
- Crew can leave by a hatch and **walk or tether along the outside** of a moving ship to reach radiators, breaches and outside systems.
- Outside, or in a breached room, crew are exposed to radiation, vacuum, heat, fire from weapons, explosions and the ship's own manoeuvres. Intact hull plating shields crew; a breach lets radiation in.
- No free-flying jetpack combat: movement is on a surface or tethered, with brief controlled jumps.
- An EVA display shows exposure, time left, charge, health and the safe route back.

### Death, injury and capture (proposal)
- A player's identity is separate from their body, seat and inventory.
- **Critical injury:** below a health threshold a player is down for a limited time, and a medic, ally or enemy can reach them. Some hits kill at once.
- **Captured alive:** a limited custody with rule-based escape or settlement, never permanent imprisonment.
- **After death:** career, records and item histories stay; wreck, cargo and gear stay where they fell; a replacement loadout comes only from real inventory.
- **Cloning** (not confirmed) may be how players return, at lawful orbital stations or outlaw bases, with costs and delay.

### Repair
- **Field repair** (crew or droid): up to about 90%, paid with materials from the hold. Exterior repair (EVA) is a risk for a reward.
- **Dock repair** at an orbital station: up to 100%, including broken parts; costs Amann.
- Destroyed parts are gone. Cores and crystal parts cannot be field-repaired. A part is repairable by hand only if a corridor reaches it.

### Droids
Repair droids run on batteries, walk to a damaged part, repair it and return to recharge. Players order them or set a repair policy. Droids can be shot.

---

## 9. Boarding

- An **assault ship** docks and sends boarders in. A **boarding craft** can instead breach the hull, seal itself and open its front to land **infantry** and slower, armoured **mechs**.
- **Infantry kit:** gun, laser, grenade, rocket launcher, cutting torch, medkit. Mechs resist frontal fire and can carry launchers against small ships. Medics and engineers support crews.
- Boarders start with **no map**; a scan beforehand fills in part of it. Each person sees only a view cone cut off by walls and closed doors.
- Boarding and repair can happen while the ships move and are under attack.
- **Proposal:** holding the command station for a set time transfers ownership; a captured ship keeps its parts, damaged; a defender may scuttle by overloading the ship's crystal core.
- **Hacking (design only):** a boarder at an empty, undamaged enemy crew station can take it for their side; security crew or AI can remove them.
- **Multi-ship boarding:** several ships can dock to one target at once, for example two enemy boarders and one friendly ship retaking it. Docked ships stay linked to the target until they undock.
- **Blast doors** close automatically on pressure loss, or by command; they absorb damage until they fail.
- **Ship destroyed mid-boarding:** the explosion travels through the interior into every docked ship, blast doors absorbing it until they fail. The wreck falls a few seconds before crystallising, so docked ships must undock in time.
- A boarding recovery helper saves every player's position and the interior state regularly, so a crashed boarding world can reload.
- A capture moves value, so it is saved on the hot log. Boarding and damage never create duplicate loot.

---

## 10. Sensors, view and control

### Sensors and scanners
- **Radar contacts:** radar or a radar uplink shows far ships outside visual range. Direct visual detection also works.
- **Clusters and the radar front:** a distant group shows as one vague cloud, like a wall; you see its front edge only.
- Detail depends on **sensor, distance, altitude and radiation crossed** (line profile). Storms can blank radar. Detecting the surface from above needs range, altitude and sensors pointed the right way, or shared contacts.
- **Uplinks and relays** share sensor data across allies, shown in their own colours or icons.
- **Interior scanner:** sees part-way into a ship from the hull (pen-test depth). Scanners also identify crystals and resources.
- Only boarders docked to a ship, players aboard it and scanners (to their depth) see inside it.
- Sensors run in the visibility and scanner services, never the workers.

### Mission ring and tether
- The **mission ring** is the area you are responsible for. It is visible only to the players assigned to it, never the enemy. An arrow at its centre shows where it is, or will be, moving.
- The **tether** (leash) turns a ship back at the ring's edge, for now. Tether strictness is a drop-down from off to strict. Tethered groups turn around at the edge on their own.
- Later, mission creators may allow off-tether roles (interdiction, flank guards). In fractal fleets the rings nest. Following a formation is voluntary within a mission.
- **Zooming out never changes your mission ring.**

### View and plane switching
- Default view is wider than StarCraft's; players can zoom in. Camera modes: fit-all, snap-to-unit, magnifier bubble. Each ship type has a maximum zoom-out that parts can change; tiny fighters become icons.
- **Plane switching:** Shift + scroll jumps between planes; keys and an on-screen picker too.
- Your plane shows in full; other planes you may see show dimmed (toggleable); Transition shows both neighbours dimmed.
- **Targeting** is limited to planes your ship's rules allow; targets on other planes are marked.
- The server sends **only what you may see**; switching views is client-side. The client draws only the visible half of the globe; the server runs the whole planet.

---

## 11. Mining, salvage and cargo

### Mining
- A **mining beam** is a cone. On Rooks it is on by default and can be switched off. It picks the nearest live crystal in its cone and drains that crystal's health, most strongly at the cone's centre.
- Natural and wreck crystals use the same beam. Each miner earns its own share per second; when several mine one crystal, requests are granted in server order against what is left.
- **A full hold stops mining**, with no material lost. A depleted crystal disappears.
- Dead ships and ships carried aboard another cannot mine.
- Beam types can trade efficiency against speed (proposal).

### Wrecks and salvage
- A destroyed part leaves a **material pool** of **50% of its material value** (a setting), plus any cargo the ship carried. The 50% applies once; mining the pool does not halve it again, and an intact recovered part is never also counted as crystal.
- A capable ship can claim a wreck at once, whatever its faction, even under fire.
- **Salvage craft:** a **cutter** shaves fragments off in flying passes (its battery cost depends on the weather at the cut), a **hauler** grabs larger chunks, and a deployable **drone** returns cargo after a pass. Each has a battery and a load limit; a craft that cannot get out is stranded.
- A player may leave a valuable wreck to save a damaged ship, or abandon fighters to make room for loot.
- Salvage-only contracts may come later.

### Cargo and custody
- Each hull has its own **cargo grid** with weight and volume limits: packing irregular cargo is a puzzle, and under fire you choose what to leave behind.
- **Jettison** cargo to survive, as bait, or for allies to collect. Jettisoned cargo becomes a single world item that anyone eligible can pick up; it is never also in the old hold.
- **Field transfers** work by docking, by a transfer module, or by jettison and pickup.
- **Custody, beneficiary and recipient** are separate. A contracted pickup by B for A keeps the cargo owed to A. Without a contract, B owns cargo once handed over and may give it back later.
- On extraction, recovered salvage goes to the contracts service first, so salvage terms decide who gets what. With no salvage contract, everything goes to the extracting player.
- **Orbital storage** (the Manifest) is finite and can be expanded. Overflow stays aboard the ship.
- **Direct trades** between players are future work.

---

## 12. Economy, reputation and the MMO side

### Money and items
- **Money is the Amann**, tracked from the start. It can be spent **anywhere, any time** (contracts, payouts). **Buying, selling and trading items happen at orbital stations** (menus), not mid-battle. Repair and recharge may cost Amann.
- **Value safety:** money and items count only once saved, each with a unique id; duplicates are rejected; pending items cannot be used. Every value change has a **1-second hold** (a setting). A live ship cannot be deployed twice.
- **Item history:** items record where they came from and who held them. Players are not shown internal serial numbers.
- **Market:** players list parts at their own price at orbital stations. Players can sell crystals or keep them in storage. A station shop making new parts is an idea.
- **Contracts:** section 3, with supply contracts in Appendix A. Ideas not yet designed: escort bids, rescue alerts with sealed bids, after-action ratings.
- **Insurance (proposal):** ship-loss cover as a contract benefit, with a capped payout for verified losses only and no profit from self-destruction or farming allied kills.

### Reputation and ranks
- **REP** is several **hidden** tracks; others see only badges and plain history (contracts kept or broken). It moves slowly; votes are weighted.
- Separate signals: **Command Rank**, **Experience Rank**, **Fleet Mass**, conduct, reliability, faction standing, and wanted or bounty status.
- **Command Rank** comes from completed command duties and their outcomes, not from owning big ships. Missions are created by players with high Command Rank; their rank sets how many missions they can create per day and how many players they can hire per mission (numbers open).
- **Experience Rank** gates official station market purchases and licences; it never stops salvaged gear from working.
- Refusing a mission or a voluntary order, or being an outlaw, does not lower conduct. Kept contracts and punctual rescues raise reliability. New pilots with little history are not treated as bad; employers with a poor record may need to offer more pay or escrow.
- Fines, bounties, tribunals and careers are in Appendix B.

### Missions and fractal fleets
- A **mission** is a voluntary group operation with a chain of command. Only missions give a leader command over participants' accepted duties. Players can join missions for reputation.
- **Fractal fleets:** a leader flies a few big ships (Cruiser and up), each carrying a captain's wing of Frigates, each carrying pilots' small craft. Leaders pay the players under them; players may disobey or leave, at a REP cost.
- **Hiring:** recruit and hire players and clans by fee, judged by level, worth and reputation.

### Clans and factions
- **Clans** (called "fleets" in older documents) have a **shared treasury and storage**. Leaders set a tax rate, shown to members. Clans earn collective resources and pay for capital ships and recruits.
- **Factions and nations (idea):** stations in the world, their own ships and parts, technology unlocked by reputation, possible crystal specialisations. Public stations stay protected.
- **Lore seed (idea):** hints of future bio-engineered ships; no mechanics.

---

## 13. Orbit menus

Orbit is menus only, for now. The menus sit in front of one shared rust-coloured planet showing the live four-type radiation from the weather service (with reduced motion honoured). The order is fixed:

| Menu | What it holds |
| :--- | :--- |
| **Home** | News, updates, recruiting adverts, clan or player of the week, achievements |
| **Hangar** | Your ships: build, refit, repair, choose the core type |
| **Market** | Buy and sell parts and crystals at your own price |
| **Manifest** | Your orbital storage: raw crystals, encased parts, materials; finite, upgradable |
| **Contracts** | The contract board, filters, posting, and mission creation |
| **Fleet** | Clan and mission: recruit and hire, roster, ship directory, pending missions, treasury and tax |
| **Descent** | Pre-drop checks (equipment, destination, window, radiation match, readiness), then the drop |

---

## 14. Players, bots and disconnects

- **Open roster:** players join and leave at any time; no fixed seats; caps are settings. There is no closed lobby. Build for the final MMO now.
- **AI stand-in players** fill in for testing, joining through the admission service like real players.
- **Simple test bots:** turn toward the nearest target, shoot, keep scanning. They connect through a network gateway like players.
- **AI modules** man crew stations as a service (section 8).
- **Disconnects:** a ship is never destroyed by a disconnect itself. It keeps its last standing order and its tether, and the normal energy rules still apply. Reconnecting **reclaims your ghost** with its current surviving state; destroyed cargo is not restored. How long a ghost is kept is open. Older alternative: an unattended powered ship slows to cruise and drifts, and on disconnect flies to the edge of its area and turns (section 16).
- **Optional modules:** each optional system (salvage, weather, wreck recovery, market, map terrain, tactical overlay and so on) can be switched off; identity, command, mission records and settlement always stay on.

---

## 15. How the server runs it

The server copies the layout of **MassDrift**. The layout is frozen; our own features are built on top of it as separate services.

- **One conductor:** starts each 75 ms tick (one simulation step), waits for every "done", hands a dead worker's shards to another worker. Nothing else.
- **One coordinator role** (run as copies): starts service copies, places shards on workers, adds workers under load and removes them when quiet. Two battle workers are the reference setup; any kind of worker can be added as load grows.
- **Workers only simulate ships:** movement, firing, hits and part damage. Each tick they apply inputs, calculate, then swap slices. Shards are grouped by player; shard size copies MassDrift (dozens of shards) and is a setting.
- **Inputs flow one way:** player, network gateway, stored input stream, validator, then the owning worker on the next tick. One-off commands (dock, buy, take a crew station) go to the owning service, never straight to a worker. Rejected inputs go to the anti-cheat stream. A stale button press is never fired as a new shot.
- **Visibility services** decide who sees whom; **network gateways** serve a few hundred players each and send each player only what they may see.
- **Everything else is its own service**, as many copies as needed: weather, radiation, orbital window, crew, admission, hangar, boarding, interior, scanner, mining, cargo, money, market, contracts, reputation, AI, archiver, anti-cheat. Most are **change-driven**.
- **Recovery:** the recovery stream keeps the last 8 slices per worker so another worker can take over a crash. One warm spare starts copying a struggling worker's shards early.
- **Value** goes through the hot log with an archiver behind it. After a crash, value services check the hot log so nothing applies twice.
- **Outages:**
  - **Weather service failure:** the whole planet pauses together (movement, combat, mining, energy drain, rotation and the window countdown), then resumes after a short synchronised countdown. One planet clock drives rotation and windows.
  - **Other authoritative failures:** pause the affected play, restore, replay accepted commands oldest first, then resume.
  - **Money-only outage:** combat carries on; payouts wait for recovery.
- **Scale target:** 8,000 players at once (not yet validated), beside MassDrift's 12,000. Load tests must prove it.
- **Nothing is hard-coded:** every count, size, limit, rate and threshold is a setting; every service reports its load; no service may become a bottleneck. A new feature is a new service. Anything needing a change inside the workers' simulation goes to the owner first.

---

## 16. Open questions

Things the owner has not decided yet. Items 1-14 are conflicts between documents; the current position is the one used above.

### Conflicts to settle
1. **Forecasts:** now, nobody can forecast the weather. Older: in-game forecasts later, maybe third-party.
2. **Wreck salvage:** now, anyone can mine a crystallised wreck. Older: only salvage-capable ships can.
3. **AI default:** now, every ship can have AI modules manning stations. Older: optional AI is off by default.
4. **Fleet vs clan wording:** now, "fleet action" means play with your clan and "fractal fleet" means a command chain. Older: "fleet" means clan, with "personal ship roster" for your own ships; command gated by fleet rank rather than REP.
5. **Payment per contract type:** now, held in full up front (first-loop Defend). Older: supply contracts reserve only the delivery fee.
6. **Deadlines during a planet-wide pause:** now, real-time deadlines. Older: deadlines use planet time and pause.
7. **Artificial field overlap:** now, only the first field covering a spot counts. Older: crowded fields share load, charge latecomers and drain the field.
8. **Builder grid:** now, a square tile grid. Older: sockets, an 18-block set, or a 10x7 bay.
9. **Altitude layers:** now, Air, Transition, Ground. Older: Surface, Low Air, High Air, Orbit, plus a radiation-submerged layer.
10. **Fires:** now, none. Older: overheating can cause fires.
11. **Minerals vs crystals:** now, crystals (and a crystal material pool). Older: mining yields minerals.
12. **Unattended ships:** now, the ship keeps its last order and crashes if energy runs out. Older: an unattended powered ship drifts at cruise; on disconnect it flies to its area's edge and turns.
13. **Core type change:** now, open. Older: changing it in orbit is free.
14. **Air vs outer shell:** now, the Air plane has no radiation. Older: the outer shell above it is radiation. Possibly both are true.

### World and weather
15. **Battle-scale weather:** a rad-map cell (about 1.2 km) is bigger than an area of operations. Use the landing site's radiation, or finer battle weather? Is a ten-minute calm spell right?
16. **Danger margin and seams:** what the full meter does, how wide the margin is, and how seam discharge adds to it.
17. **Crystal supply:** how weather mixing, storm rain and crystallisation add up; anti-farming caps; whether natural and wreck crystals have a type; ancient crystals and encased-part ageing.
18. **Storms in the Air plane**, and the rules of each pair event.
19. **Descent:** check the existing descent flow; which classes may land; atmosphere and space ratings; whether target rings and the landing ring are one guide.
20. **Gateway details:** passage size, gateways per population step, and the outer shell's damage if any.
21. **Radiation feel:** how long a starter ship survives its worst field; which trips it can make; whether an opening through a band must always exist; whether a pilot may drop into a field they cannot survive.

### Planes and view
22. **Transition details:** how long ships stay, exact energy cost, the special shield or hull needed, and plane-change time.
23. **"Always visible above a set size"** versus sensor rules; the threshold.
24. **Plane-aware hits and collision** would change the worker simulation and need owner approval.
25. **View details:** default zoom per plane, dimming level, radar-front cluster size.

### Ships and combat
26. **Class sizes:** exact size per class and what each can carry.
27. **Abilities** run as a service, yet some change movement inside the simulation; what barrel roll does.
28. **Frozen at launch** versus field repair, droids and hacked stations. Can field repair restore hull?
29. **Crystal shield:** what happens when its module is destroyed.
30. **Ship zones** have no design; tile size on big hulls; hardpoints or free mounting.
31. **Friendly fire:** who sets the toggle; IFF and shield rules in each mode.
32. **Collision table** beyond the first test; the large-size threshold.
33. **Damage model:** shield types and pass-through, penetration, balance values, missile and AoE numbers, artillery beyond the landing circle.

### Crew, boarding, players
34. **Empty stations:** what a "backup" is; which parts need which station; final role list.
35. **Juggle versus crewing:** how holding a crew station fits with commanding your own fleet.
36. **Death:** respawn chamber versus cloning; what a dead player does next; injury and capture rules.
37. **Interiors:** interior world numbers, sightlines, sound; EVA and infantry balance.
38. **Controls and skills:** the full control list and which commands count toward skills.
39. **Droids:** who pays, refunds, captured ships' droids.
40. **Boarding:** board only when shields are down; hold time; scuttle; recapture; flying a captured ship at once.
41. **Tether levels:** the default strictness and what each level does.
42. **Disconnects:** how long a ghost is kept; crew-station fallback on disconnect.
43. **Bot rules:** admission tokens so bots cannot take human seats; abuse limits.

### Economy and MMO
44. **Contract set:** confirm goal types and default numbers beyond the first loop; the arrival bonus ignores descent time.
45. **Missions:** how many run at once, how players are assigned to a mission ring, how a COP relates to a mission ring; Command Rank numbers and evidence.
46. **Hot log and item history:** the hot-log design is still a proposal; item history has no written design.
47. **Progress and prices:** what a new player starts with; how XP, Level and ranks are computed; prices for repair, recharge and a station shop.
48. **Supply contracts:** see Appendix A for the open points.
49. **Clans and factions:** what Fleet Mass counts; how taxes apply; which factions exist.
50. **Older ideas with unknown status:** beat mode, turn mode, and "a destroyed ship's replacement is a new generation".

---

## Appendix A. Supply contracts

Supply contracts carry cargo or energy to players on the planet.

**Who flies them.** Supply ships are flown by players. Atmospheric supply ships travel sideways inside the upper atmosphere, under the outer shell, then land or drop cargo; the trip is longer. Expensive supply ships can also reach orbit on their own; cheaper ones are released from carriers and rely on being carried back. Players may stay on the high plane to **escort or ambush** supply traffic.

**What can be delivered.** Replacement ships, ammunition, repair parts and energy, mixed within cargo limits.

**Ordering (decided).** Orders are live and show what is in stock. The requester buys and reserves the supplies at once, names the pilot, and gives them pickup rights limited to that cargo. Orders can list primary, secondary and third-choice items; lower-grade power cells may stand in at enough quantity to match the energy. If nothing acceptable can be bought, that order is void.

**Delivery methods.**
- **Airdrop:** limited in quantity and item type. It is complete when the cargo is released correctly inside the agreed drop area. A missing or dead recipient, a missed catch, drift or later crystallisation does not undo it.
- **Parachute pod:** the cheapest pod; a ship can catch it; if it hits the ground it crystallises.
- **Landed delivery:** heavy items must be landed and unloaded, or they are damaged or destroyed.
- **Energy supply:** counts energy actually transferred.
- The requester may propose a new drop area; the pilot must accept the change.

**Pay (decided).** For a single-load contract the **delivery fee is all or nothing**: a genuine, tracked delivery attempt earns the full fee even if it fails. Simply travelling or retreating does not count; the pilot must really get into position to deliver. **Ship-loss reimbursement** is separate, with a maximum set by the requester and accepted by the pilot. Earning the fee does not on its own earn reimbursement.

**Guaranteed energy (decided).** A contracted energy guarantee outranks ordinary recharge settings for the promised amount. Pay is proportional to energy delivered, with the unearned rest refunded after an unrecoverable interruption (tentative).

**Proposals.** Each planned load is a **delivery lot** with its own cargo list, method, destination and fee share. Self-destruct and deliberate loss are excluded from ship cover. Lost cargo bought from the requester's money is the requester's loss.

**Open.** What counts as a genuine attempt (distance is one input); whether an ambush before arrival still earns the fee; multi-load pay schedules; cancellation; payout timing.

---

## Appendix B. Reputation, justice and careers

**Tracks.** Command Rank, Experience Rank, Fleet Mass, conduct, reliability, faction standing, and wanted or bounty status are separate. Real-world misconduct (harassment, cheating, abuse) is handled by conduct moderation, never by an Amann fine, and wealth cannot buy immunity.

**Bounties and warrants.** Warrants and bounties are in-world events, not proof of bad conduct; the outlaw career is legitimate play. A target is **worth more captured alive** than killed, so hunters have reasons to disable, board, hold and transport. Each warrant has one tracked case: no respawning to dodge it, no repeat captures for reward, no self-capture or friendly farming.

**Levies.** Fines in Amann for verified in-world offences: contraband, unpaid docking fees, contract breach, destroying protected assets. The process is charge, then judgement or appeal, then payment or a lien. Liens and docking limits are preferred over seizing balances. No debt spiral, and always a way back.

**Tribunals (idea).** Cheating complaints go to an anonymous rapid jury: evidence, defence, vote, one reply, final vote. A written policy (privacy, juror rules, appeal, moderator oversight) is needed before launch, and a vote is one input, not final punishment. Watchdog services review suspicious players without slowing combat; impossible actions are blocked outright, but statistical suspicion only prompts a review.

**Careers (proposal).** Every player has a career record kept separate from opinions, faction status and private moderation records. It credits roles such as escort saves, AA cover, medics, extraction, spotting and reporting. Players can review it and challenge false claims.

**Replays, commendations, journalists (proposal).** Participants can annotate verified battle replays and commend teammates (verified, limited repeats, mostly symbolic). **Journalist players** can bookmark battles, view eligible replays after a delay, and publish articles marked verified, statement, speculation or opinion.

---

## Appendix C. Artificial radiation fields

Dropship (and other) **emitter** modules project a radiation field around them.

- **Who is affected:** everyone inside the field, enemies included.
- **Overlap:** native radiation always applies. Only the **first** artificial field already covering a spot affects units there; later fields add nothing and cannot push it out. When it stops covering the spot, the next-oldest field takes over at once.
- **Helpful field:** keeps the underlying type and **halves the mismatch penalty**. Example under one protective field: 100%, 83.5%, 67%.
- **Harmful field** (emitter colour contradicts the ship): halves the remaining effectiveness, for example **34% to 17%**, shown on screen as "34% → 17%".
- **Shape:** projection is horizontal only, can cover 360 degrees or a narrower, longer arc, and is **blocked by terrain**.
- **Aiming:** hull rotation is fast; fixed emitters follow the hull; gimballed emitters turn more slowly. Rates are settings.
- **Recharge** is a separate effect and serves **allies only**. Which allies depends on the supplying ship's remaining energy, and the tiers add up: below 25% squad; below 50% also faction; below 75% also clan; up to 99% all allies (adjustable). Modules share the energy equally, nearest first or farthest first; large multicrew ships can set priority by hand. Contracts can add recipients for a time.
- Generation cannot keep up with planetary shield drain: stored energy still runs down.

**Open.** The full table of native, core and emitter combinations; emitter turn rates; whether terrain blocking applies to every emitter.

---

## Sources
- Work order: target architecture, owner answers to 2026-12-11; core rules.
- Fleet doctrine; weather plans; multiplane combat, crew station, interior and small-craft designs; hangar requirements.
- Game folder docs: master game bible, owner interview and rulings (Nov 22-29), owner review, decision registry, command menu design, orbital drop, salvage and mining designs.
- Backlog sweeps (first and second), decisions log, rundown comprehension reports.
