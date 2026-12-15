# Amann Assault: game design rundown

How the whole game works, in plain English, for someone new to the project. It reflects the owner's decisions up to 2026-12-11, including the settled first contract loop. Older owner rulings (Nov 22-29) are included as decided unless a newer decision replaces them. Anything undecided is in section 16; the deepest systems have extra detail in the appendices.

Labels used below:
- **Decided:** the owner has ruled on it. Text with no label is decided.
- **Proposal:** written in a design document, not yet confirmed by the owner.
- **Idea, not designed:** the owner's idea, with no design written yet.
- **Older alternative:** a different answer from an older document, kept for reference where the owner has not settled a conflict.

Words kept apart: an **orbital station** is a service in orbit (market, hangar, repairs); a **crew station** is a seat inside a ship; the orbital gateway is neither. An **orbital gateway** is the crystal ring ships pass through; a **network gateway** is a server process. **Zone** is used only for radiation: a contract's area is its **COP**, and the parts of a hull are **ship sections**. A contract has a **poster** and a **taker**; a mission has a **leader** and hired players. Every ship has one **energy pool**: reactors **refill** it, and **recharge** means energy given from outside.

---

## Glossary

### Game terms

| Term | Meaning |
| :--- | :--- |
| **Amann** | The game's money. Everything that pays is in Amann. |
| **Orbital gateway (crystal gateway)** | A miles-wide ring built of crystal structures in orbit. It is the only way through the outer shell. Ships drop through it and climb back to it. It cannot be attacked or touched. More players means more gateways. |
| **Orbital window** | The period when a surface area lies under a drop gate (the gates stay fixed in station orbit and the planet rotates beneath them). It is open for 20 minutes, then closed for 20 minutes (settings: `orbital.window.openMinutes`, `orbital.window.closedMinutes`). The owner keeps this for the push-your-luck feeling (SRT-102). There is no 20-second drop timer (SRT-101); if one is ever wanted it is the setting `drop.timerSeconds`, off by default. |
| **ETA** | Shown before a drop: the time you have before the window closes and you would be stuck on the planet for the next 20 minutes. |
| **Landing ring / target rings** | The descent guide only. The rings drawn around your chosen landing point; you steer to stay inside them as you descend. They also show how far you can land and still return on one full energy pool. |
| **Sortie** | One player's trip from orbit to the planet and back (or not back). Each of the player's ships moves through named stages (section 2). |
| **Sortie stages** | Staged in orbit, inbound, air combat, main layer, extracting, ascending, orbit safe, settled. |
| **Extraction** | Successfully crossing through a gateway into orbit. The only way ships and cargo leave the live world, and the point where **cargo** is settled. Contract pay does not wait for it. |
| **Upper atmosphere** | The top of the Air plane, just under the outer shell. Descending and climbing ships pass through it, supply ships travel sideways in it, and all ships high in the climb share it. Older documents call it the "high plane" or "upper air". |
| **Plane** | One of the stacked flat battle layers: Air, Transition, Ground. A ship is on one plane at a time. |
| **Area of operations** | Where you are fighting. |
| **COP** | Contract operations area: the area a contract applies to. |
| **Delivery area / drop area** | An area set inside a contract where cargo must be delivered or dropped. It is fixed ground, not a moving ship. |
| **Contract** | A paid job with strangers. It never gives the poster command over the taker. |
| **Poster** | The player who posts a contract and pays for it. |
| **Taker** | The player who accepts a contract and does the job. |
| **Hostile (in a contract)** | Anyone the poster marks hostile in the COP, plus the simple test bots. These are a contract's "enemies". |
| **Accept by / hold for** | A contract's two times: the latest moment it can be taken, and how long the job runs once started. |
| **Service pay** | The pay a taker earns for doing the job's time, such as holding a post, as opposed to bonuses for kills or other events. |
| **Mission** | Play with strangers where you are under someone's control, or control others. Only missions give command authority. |
| **Fleet action** | Play with your clan. |
| **Clan** | A player's own standing group. Older documents call this a "fleet". |
| **Squad** | The players flying together in the same mission or on the same contract. Used by the recharge tiers (Appendix C). |
| **Personal ship roster** | The ships one player owns. |
| **Fractal fleet** | A nested command chain: a leader's big ships carry captains' wings, which carry pilots' small craft. |
| **Mission ring** | The area you are responsible for in a mission. Visible only to the players assigned to it. |
| **Tether / leash** | The same thing: the rule that keeps a ship inside its mission ring by turning it back at the edge. |
| **Wing** | A group of smaller ships carried by, and working around, a parent ship. A **captain's wing** is the wing a captain leads. |
| **Small craft** | Fighters and Corvettes. Each has one pilot and no other crew. |
| **Dropship** | A Frigate that carries ships and players down to the surface and back up. Every player starts with one. |
| **Rook** | A Fighter that can mine. |
| **Hive** | A carrier ship type. |
| **Roster names** | Existing ship designs kept from earlier work: THE JACK, GRAYZER, NEEDLE, ANVIL, MANTA, BULWARK, HARPOON, HIVE, QUIVER. Their classes still need checking against the catalogue. |
| **Ascent technology** | Whatever lets a ship climb from the planet through a gateway to orbit by itself. Ships without it must be carried. Which parts give it is open. |
| **Energy pool** | One store of energy per ship, held in batteries and refilled by reactors. Shields recharge from it. An empty pool means the ship crashes. |
| **Energy pack** | A carried store of energy that can be used to top up a ship's pool. Part of the starting kit. |
| **Damage shield** | The shield that absorbs weapon hits. It has its own capacity and recharges from the energy pool. |
| **Crystal shield** | The shield under a ship that stops it crystallising on the surface. It also draws on the energy pool. |
| **Crystal core** | The part that sets how a ship copes with each radiation type. It has a colour (radiation type). |
| **Radiation types** | Cinder, bloom, brine, halo, arranged on a colour wheel. Each has two neighbours and one opposite (cinder and brine, bloom and halo). |
| **Native radiation** | The natural radiation at a spot, from the weather. |
| **Radiation match** | How well a ship's core type suits the radiation at a spot: 100%, 67% or 34% (section 4). Shown before a drop. |
| **Artificial field** | A radiation field projected by a ship's emitter module, usually a dropship's. It can help or harm everyone inside it. |
| **Emitter** | The module that projects an artificial field. Hull-mounted or gimballed. |
| **Rad map** | The server's published map of which radiation leads (is strongest) where, drawn as crisp outlines. |
| **Seam** | An edge between two radiation types. It carries a mildly damaging discharge. |
| **Front** | A strip where no radiation clearly leads. Fronts are the widest, worst parts of the danger margin. |
| **Pair event** | A named weather reaction when two particular radiation types meet in a storm. |
| **Danger margin / danger meter** | A band along every radiation zone edge and front. A meter builds while a ship is in it and does damage when full. |
| **Band Lab** | The chosen weather model: Jupiter-like bands of the four gases flowing, rubbing and mixing. |
| **Gas share and pressure** | Weather terms. Pressure is how much gas sits at a spot; gas share is how much of the atmosphere is still gas rather than turned to crystal. |
| **Outer shell** | The merged radiation layer at the top of the atmosphere. Impassable except through a gateway. |
| **Material value** | How much crystal a part is worth, set per part in the ship library. |
| **Material pool** | The minable crystal a wreck leaves: half the destroyed parts' material value, plus any cargo. Older documents call it "minerals". |
| **Claim** | Marking a crystal or wreck as yours to mine or salvage. A claim does not make anything safe. |
| **Encased part** | A component that survived inside a wreck's crystal and can be cut out intact. Each part has a chance (a setting) of being encased. |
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
| **Level and worth** | Used when hiring for missions. Level is a player's overall progress; worth is what they bring (ships, record). How both are worked out is open. |
| **Readiness** | The last pre-drop check in the Descent menu: ships loaded, energy full, and crew stations filled by crew or AI modules. |
| **Command Rank** | Earned leadership standing. Sets how many missions you can create and how many players you can hire. |
| **Experience Rank** | Earned standing that sets which official station market items and licences you can buy. |
| **Fleet Mass** | A measure of the material worth of a player's or clan's ships. What it counts is open. |
| **REP** | Reputation: several hidden tracks; others see badges and plain history. |
| **Bounty / warrant** | An in-world price on a player, with a tracked legal case. A target is worth more captured alive. |
| **Levy** | A fine in Amann for a verified in-world offence, open to appeal. |
| **Tribunal** | An anonymous player jury that reviews cheating complaints and, later, contract disputes (idea). |
| **Life support** | What crew need to stay alive aboard. AI modules do not need it. |

### Server terms

| Term | Meaning |
| :--- | :--- |
| **MassDrift** | An existing, proven server design for very large space battles, described in the project's MassDrift reference. This game copies its layout, and the owner has frozen that layout as the project's core rules. |
| **Conductor** | The single process that starts each tick and waits for the tick-gated parts (workers, collision, visibility) to report "done". Its tick-start message also names the map version and the last good tick. If a worker dies, it hands that worker's shards to the workers the coordinator listed in advance. Nothing else. |
| **Coordinator** | The role (run as several copies) that starts and stops service copies and, in normal running, decides which worker simulates which shard. The conductor only steps in when a worker dies. |
| **Worker** | A process that only simulates ships: movement, firing, cooldowns and ammo, shots in flight, hits on hull, shields, energy and armour layers (including spotting a breach). Damage to parts inside the ship is the damage service's job, and only after a breach. A docked ship takes its position from its host. |
| **Slot** | A small group holding a few players' ships and everything they fired. Players are assigned to slots by a hash; the slot count is a setting. |
| **Shard** | A group of slots simulated by one worker. Slots and shards move between workers only at a tick boundary. |
| **Tick-gated** | Takes part in every tick and must report "done" before the next one: only workers, collision and visibility. Everything else (validators, gateways, all other services) works outside the tick and never makes the world wait. |
| **Last good tick** | The newest tick every tick-gated part has finished. Services that create anything lasting (wrecks, cargo moves, captures, contract steps, the journal) act only on ticks up to it. |
| **Slice** | One worker's results for one tick (the state of its ships), shared with the other workers. |
| **Service / service copy** | A separate program doing one job (weather, money, crew...). Each runs as many copies as load needs. |
| **Change-driven** | A service that tells a worker something only when a value changes, never every tick. Workers never ask. |
| **Bus** | The message system all services talk through. |
| **Network gateway** | A server process that connects a few hundred players, takes their inputs and sends them what they may see. Not the orbital gateway. |
| **Stored input stream** | The saved, ordered record of every player input as it arrives, before checking. |
| **Validator** | A service that checks each input for ownership and legality before it reaches a worker. It keeps no state. |
| **Anti-cheat stream** | Where rejected inputs go, for the anti-cheat checker to study. |
| **Recovery stream** | The last 8 slices of every worker, kept so another worker can take over after a crash. |
| **Admission service** | Handles launch, dock, join and buy requests, and lets players and bots into the world. |
| **Weather service** | Runs the planet's weather and publishes the rad map. |
| **Radiation service** | Reads ship positions and the rad map, and tells a worker when a ship enters a different radiation type. |
| **Hot log** | The saved log where every change of value (money, items) is recorded. |
| **Archiver** | Copies older hot-log events to permanent storage. |
| **Journal** | The log of everything that happened (slices, service events, value changes). It lags behind the game, keeps a permanent log sortable by tick, player, ship, item, contract or area, and is what contracts, replays, anti-cheat and reports read. "Recorded history" means the journal. |
| **Warm spare** | An idle worker kept ready. When a worker shows warning signs, the spare starts copying its shards early so a switch is quick. |
| **No pause** | The MMO never pauses. If the weather service fails, the last radiation map and storms stay frozen and an alarm is raised. |

---

## 1. What the game is, and the core loop

Amann Assault is a browser game of fleet combat over a living planet, growing into an MMO for thousands of players. Each player owns a few ships built from parts. The core skill is the **juggle**: you steer one ship at a time while the rest follow standing orders, so the skill is choosing which ship gets your attention. The planet's surface is covered in shifting **radiation zones** driven by emergent weather. Players drop from orbit to fight, mine crystals, salvage wrecks and do paid jobs for each other, then climb back to sell, repair and refit. On the MMO side, players do paid jobs for each other through **contracts**, build **reputation**, and form nested **fractal fleets**.

It is a persistent world: the planet is one continuous surface, groups can meet and compete for the same crystals, and players can drop into a battle already in progress. Radiation is the main limit on travel.

**Core loop**
1. **Orbit (menus):** buy parts, build or refit ships in the hangar, check the weather, find a contract, choose a landing point.
2. **Drop:** descend through the crystal gateway. From then on the ship's parts are frozen.
3. **Planet:** fight across the planes, mine crystals, complete objectives, survive radiation and storms, manage energy.
4. **Climb back** to orbit with cargo before energy or the orbital window runs out.
5. **Settle:** sell cargo, repair, recharge, gain rank and reputation. Contract pay has usually landed already. Repeat.

Players play in three ways: alone or on loose teams through **contracts** (jobs with strangers), in **missions** (with strangers, under someone's command or commanding others), and in **fleet actions** (with their clan).

---

## 2. A sortie, step by step

### How you drop
1. **Accept a contract** on the Contracts menu (or pick a destination yourself).
2. **The globe focuses:** it spins to centre on the contract's COP.
3. **Window and ETA:** it shows the orbital window for that area and the ETA, the time you have before you would be stuck on the planet for 20 minutes.
4. **Click your landing point,** inside or near the COP. Landing sites must be physically reachable.
5. **Click Drop.** The button is greyed out while the window is closed.
6. **Descend:** the camera finds your ship descending through the crystal gateway. You fly the real descent in the live world (no separate mini-game), steering to stay inside the target rings, avoiding enemies, braking with thrust and turning weapons toward threats.

Descending ships are present in the live world and can fight and be fought. They use downward sensors, weapons and links to allies. Players may land during storms, and they see the live weather on the way down.

### Sortie stages
A sortie belongs to one player; each of that player's ships has its own stage. Damage and energy carry across stages. Every change of stage is recorded exactly once, never twice, but a ship can go back: aborting an ascent or missing the window returns it to Main layer, and its next climb is recorded as a new change.

| Stage | What is happening |
| :--- | :--- |
| Staged in orbit | Ships loaded, contract chosen, waiting to drop |
| Inbound | Passing through the gateway and the upper atmosphere, before the ship can act in the Air plane |
| Air combat | In the Air plane: fighting on the way down, or staying there by choice |
| Main layer | On the Ground or Transition plane: fighting, mining, doing the job |
| Extracting | On the planet, inside the window, heading for the climb with cargo |
| Ascending | Climbing through the Air plane and upper atmosphere toward the gateway |
| Orbit safe | Crossed into orbit; the ship and its cargo have left the live world |
| Settled | Cargo and rewards recorded |

A ship's sortie can also end without extraction: it is destroyed, it runs out of energy, its owner abandons it, or its owner leaves the sortie. Nothing it carries reaches orbit. This does not change contract pay already earned.

Some players may spend their whole career in one layer, for example as upper-air escorts.

### Windows and timing
- The drop gate sits in one spot in station orbit (not geostationary: it does not hover over one patch of ground). The planet rotates under it, so from the station you see the planet spinning beneath the gate; that view is the focus of the screen. The aim is one gate as the focus (X-15, SRT-104). Under heavy load extra gates may open (WO 13r.2, unchanged). A surface area has its orbital window for **20 minutes**, then waits **20 minutes** for the next (settings; the owner is fine with 20/20 for now).
- **The window size is for a standard dropship (SRT-104).** An atmospheric ship has a much bigger radius and more time; an atmospheric carryall transport, which costs a lot, has a much bigger radius and time again. Radius and time per ship are data.
- **The landing point changes the ETA (SRT-103).** Landing on the far side of the window gives more time, because rotation carries the landing area toward the departure side. Waiting longer is a push-your-luck choice: more time to work, less time to call for help. The exact geometry, and how the ETA is worked out for a given landing point, is still open (section 16).
- Enter on one side of the window and leave near the other, before rotation carries the area out.
- A ship must **reach orbit** before its window closes. Starting the climb in time is not enough.
- Missing the window leaves you on the planet. You keep manual control and return to the surface, then wait for the next window. Repeated supply deliveries can keep you alive meanwhile.
- **Ascent guidance** shows a reachable corridor and an estimated arrival time.
- More players means more gateways (a setting). Extra windows are open to everyone, announced in advance, and keep their announced closing times when population falls.

### Abort, abandon and leaving
- **No descent abort** for now: once you drop, you stay on the planet (you may stop in the Air plane). **Abort an ascent** by cutting throttle and landing gently.
- Extraction is **player by player**. Ships left on the surface stay until their energy runs out, and another player can pick them up. A dropship can extract a full load while its pilot stays below and asks for a contracted pickup.
- **Abandoning** your remaining ships self-destructs them. **No return** after you personally leave a sortie, and no second active sortie at once.

### Extraction is the settlement point for cargo
- Only a successful crossing through a gateway into orbit takes ships and materials out of the live world. Modes without evacuation take out nothing.
- Starting the climb, opening the orbital menus or making a claim does not make cargo safe or spendable. Cargo stays at risk in the carrying ship until extraction.
- **Contract pay does not wait for extraction.** It lands in the taker's balance when the job is approved or the approval time runs out (section 3), even if the taker is still on the planet, dies or never extracts.
- Once your dropship leaves, the orbital menus and market open to you while the sortie continues for others.
- Pending payouts do not stop you playing; you can use money that has already settled.

---

## 3. The first full game loop

Money exists because contracts pay. The first complete loop to build and test is settled.

1. **Post:** a poster posts a Defend contract with a payment, an "accept by" time and a "hold for" time, from anywhere, in battle or in orbit. The full payment is held at once.
2. **Accept and drop:** a taker accepts on the Contracts menu, picks a landing point inside or near the COP and drops like any other player (open roster).
3. **Do the job:** defend the target for the hold time. The contracts service judges completion.
4. **Paid:** the poster has a set time to approve; otherwise it pays automatically. The money lands in the taker's balance at once. The taker need not extract, and a taker who dies after completing is still paid.

**First-loop defaults (decided, all settings):**

| Setting | Default |
| :--- | :--- |
| Goal type | Defend |
| Payment | Held in full when posted |
| Takers | One |
| Accept by | Within 10 minutes of posting |
| Hold for | 5 minutes |
| Poster approval | Within 2 minutes, otherwise automatic payout |
| Failure | Full refund to the poster |
| Nobody accepts | Full refund to the poster |
| Rejection | None in the first loop. Later, a dispute goes to the tribunal. |

**Defend, concretely.** The target is a named ship or a crystal claim inside the COP. The enemies are anyone the poster marks hostile in the COP, plus the simple test bots. A target with health must survive for the hold time. A point with no health is defended by keeping enemies out of the ring around it.

**Timing.** Both times run in real time. The board warns when a job would run past the drop window. A contract can be accepted while its window is closed; the taker just cannot drop until it opens.

**Approval** is a button on the Contracts menu, which works from anywhere, so a poster in orbit can approve. It only speeds up payment: in the first loop a poster cannot reject a completed job.

A **contracts service** and the **money service** record each step on the hot log. The contracts service judges completion by reading kills, damage, positions and ring presence from the journal after the fact; it does not need to be instant. Nothing about contracts runs on the workers or the conductor.

### The contract board
- Everyone sees every contract on one main board, in battle or in orbit. Nearby players get priority.
- **Filters (proposal):** type, area, pay, distance from the orbital window, priority, whether your current hangar meets the contract's requirements, faction or nation of the poster (once factions exist), and time (now, within 4 hours, next day, next week).
- Teams are loose; a player can work alone.
- After the first loop, a contract can allow several takers to take part or deliver, if set that way; pay is split by the contract's terms.
- A delivery area is an area set in the contract, not a moving ship.

### Contract building blocks (proposal)
Beyond the first loop, contracts are a deep, data-driven system; every number is a setting on the contract. A contract = a **goal type** + **COP** + **accept by and hold for times** + **payment terms** + any number of **milestones and modifiers**.

| Goal type | Done when |
| :--- | :--- |
| Defend (decided) | The target survives, or enemies are kept out of its ring, for the hold time |
| Hold the COP | The taker stays inside the COP for X seconds |
| Destroy | X hostile ships (or a named target) destroyed in the COP |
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
| Per kill | Y Amann per hostile destroyed in the COP, by size class |
| Damage-based | A bonus pool that loses Z Amann per hull point the protected ship loses |
| Arrival | Bonus for arriving within X seconds of acceptance |
| Staged | Part of the pay at each milestone instead of all at the end |
| Salvage rights | The taker keeps wreck salvage in the COP |
| Penalty | Leaving the ring early, or friendly fire, costs Amann |

**Payment terms:** full escrow when posted (the first-loop rule), partial, or on completion only; refund rules on failure; poster approval or automatic payout. Older alternative: supply contracts reserve only the delivery fee rather than the full payment; it may differ per contract type (section 16).

**Rules for contracts after the first loop:**
- **Offer, counteroffer, accept.** In the first loop, posting is the offer and accepting takes it unchanged. Later, a taker may counteroffer; both sides accept the same version, and later changes need both sides' agreement and apply only going forward. A plain-language preview shows what pays and each side's risk before acceptance.
- **Sign-on vesting and cancellation** are written into the contract, so a taker cannot take the sign-on pay and walk away.
- **Bonuses come only from records** (combat, position, cargo and event history), never from what a player's client claims.
- A taker who holds their post while no enemy comes still earns the service pay; kill bonuses may go unearned (the poster may pay them anyway).
- **Concurrent contracts** need your other commitments disclosed; the server flags clashes. Terms: Strict, Approval Required (default), Open. **Secret contracts** may come later.
- **Reviews:** takers review posters and posters review takers, tied to verified contracts.

---

## 4. The world

### The planet
- One planet, **1,000 miles in diameter**. One game unit is one metre; an area of operations is about 1 km across.
- **Orbit is menus only, for now.** The orbital stations (market, hangar, repairs) are menu screens (section 13), not a place to fly. No fighting in orbit.
- **The outer shell** cannot be crossed except through a gateway; supply ships travel sideways under it, in the upper atmosphere.
- **Orbital gateways** cannot be attacked or touched, but ships can fight during ascent and descent, and all ships high in the climb share the upper atmosphere. Crossing into orbit means passing through a gateway.

### Planes
The battlefield is **2.5D**: flat 2D planes stacked by altitude, not true 3D.

| Plane | What lives there | Weather |
| :--- | :--- | :--- |
| **Air** | Atmosphere-rated fighters; supply ships; escorts and ambushers; dropships on descent and ascent. Its top is the upper atmosphere | Wind; **no radiation** |
| **Transition** | Dive bombers and strike craft on attack runs | **The worst radiation effect** (default 33% worse, a setting): a mix of everything near the surface |
| **Ground** | Crystals, mining craft, landed dropships, **ground ships** | Radiation zones and storms |

- Entering and leaving a plane takes time. Staying in Transition needs a special shield or hull; strike craft there lose energy fast, fight a few minutes, then leave to recharge.
- **Air ships take the biggest penalty in Transition**, so they cannot camp ground ships from above. **Dropships punch straight through** and must save energy for it. Low hops near the surface also burn a lot of energy.
- Plane rules are **data**: which planes a ship may move to, detect, target or collide with can each differ. A **radiation-submerged plane** for rad-divers is a future idea.
- "Dive bomber", "strike craft", "ground ship" and "air ship" are roles, not size classes. Which classes may enter which plane by default has not been set (section 16).
- Ships above a set size are always visible from other planes.
- How the Transition penalty combines with a ship's radiation match is open (section 16).
- Older alternative: layers named Surface, Low Air, High Air and Orbit, with no Transition plane (section 16).

### Radiation zones and weather
- **Weather is emergent** and performance comes first. The **Band Lab** model has Jupiter-like bands of the four gases flowing, rubbing and forming eddies.
- **Weather does not run out.** Mixing gas becomes crystal, but very low pressure spawns new gas and a storm; in tests the gas share settles near 74% over an hour.
- **One planetary weather simulation** runs as its own service on a slow clock. A spot should hold its radiation for about ten minutes, so players can judge it by eye. It keeps running where nobody is.
- It publishes the **rad map**, and everyone is judged against it. Players see the live map (and can zoom in before dropping) but never the raw simulation, so nobody can forecast it. Older alternative: forecasts later (section 16).
- **Fronts** and every zone boundary carry a **danger margin**, so players cannot ride the edges.
- **Seams:** a ship's native radiation changes when a boundary passes its centre. Every seam has a mildly damaging discharge; quick crossings hurt less than travelling along one. No stacked crossing bonuses.
- The radiation service checks radiation only when it changes under a ship, never by polling.
- **Weather manipulation ships (idea):** pushers, tugs and sprayers that move radiation, limited by energy, cooldowns and area caps.

### What radiation does to a ship
A ship's **crystal core** decides how it copes. One core type applies to the whole ship for now: weapons, shields, energy and thrusters. In its own type it works at 100%. Outside it, the ship suffers **more energy drain, less weapon damage and lower shield efficiency**:

| Zone the ship is in | Effectiveness | Flight time on a full energy pool |
| :--- | :--- | :--- |
| Core's own type | 100% | 100 s (example) |
| A neighbouring type | 67% (33% worse) | 67 s |
| The opposite type | 34% (66% worse) | 34 s |

- All numbers are settings. Opposite types are not neutral. The starter mining beam uses the same table.
- Mismatch numbers stay fixed; **storm severity** changes how much a storm interferes.
- Effects must be **visible**: native radiation, core type, any artificial field and the current percentages, with icons and labels as well as colour.
- **No universal best colour** and no permanent immunity. Kinetic, heat, pressure and explosive damage work everywhere.
- **Proposal:** weapons, shields and plating may carry their own type later.
- Players choose their core type in the hangar; whether changing it is free is open (section 16).
- **Artificial fields** from emitters can protect or harm ships inside them (Appendix C).

### Storms
- Storms form where pressure gets very low, usually along a front. When two particular types meet, a named **pair event** can occur; ten names exist from an older spec (The Forge, Sinkmaw, Overbloom, Flashover, Quench Fracture, Wildfire Front, Detonation, Frost Lattice, Squall, Pollen Storm), and their rules must be recovered, not invented.
- Planned effects, as data: **blank radar, damage over time, fast energy drain.** Ships inside a closed dropship are sheltered.
- An **orbital feed** shows players the radiation layout and the storms already visible within their view range, whatever their mission ring. It shows what is happening now; it never predicts.

### Crystals
- Crystals are gathered **only on the ground**: four types, one per radiation. They feed cores, many parts and crystal-part repairs.
- **Crystal rain:** when a storm breaks along a seam, both gases drop crystals of their colour, created once only, with anti-farming caps.
- **Everything without energy crystallises** on the surface, including every wreck. A live ship's **crystal shield** covers its underside.
- **Out of energy** a ship crashes and turns to crystal; a destroyed ship falls for a few seconds, then crystallises. Anyone can mine the result (older alternative, section 16).
- Each wreck component has a chance (a setting) to be **encased** and recovered intact. **Ideas:** encased parts gain traits with age; **ancient crystals** grow in value and become prizes.
- The unit crystal is counted in is not set (section 16). Older documents say "minerals".

### The world persists
- Consequences continue while a place is empty: energy runs down, ships crash and crystallise.
- Dropping at a new place finds new crystals. Returning to a place restores what was left there, including wreck crystal; mined-out crystal stays gone.
- What counts as one "place", and who simulates ships left behind on the planet, are open (section 16).
- No arbitrary resets of the economy or ships.

---

## 5. Ships

### Size classes
Ships come in naval size classes, smallest to largest. The classes are data, so more can be added.

| Class | Crew | Notes |
| :--- | :--- | :--- |
| **Fighter** | One pilot, no other crew | Small craft. Rooks are Fighters that can mine. |
| **Corvette** | One pilot, no other crew | Small craft. |
| **Frigate** | Crewed | Dropships and escorts. The dropship is a Frigate. |
| **Destroyer** | Crewed | |
| **Cruiser** | Crewed | |
| **Battleship** | Crewed | |
| **Carrier** | Crewed | The Hive is a carrier type. |
| **Dreadnought (Titan)** | Crewed | Mobile base. |

- Each class can carry smaller ships, which makes fractal fleets possible. Exact sizes and capacity are open.
- **The hull is a budget; the loadout is the role:** interceptor, brawler, sniper, artillery, bomber, point defence, anti-air, carrier, miner, salvager, supply, radiation boat, assault ship. Rock-paper-scissors with a cost curve, not a ladder.
- **The hull is the ship's identity:** its blueprint sets look, outline, fit, power and salvage, with its own silhouette and interior shape. Replacing the core keeps the identity. Existing designs and roster names are kept.
- Ships are designed for particular regions. Ships without ascent technology must be carried to orbit.
- **Atmospheric ships are fast, fragile, expensive glass cannons, and the bigger they are the more so (SHP-104).**
- **Starting loadout:** one fighter, one miner, one dropship and one energy pack. The dropship is decided; the rest is a proposal.

### Parts and hulls are data
- **All content is data, never code:** ships, hulls, parts, weapons, sensors, plane rules and the collision table live in the ship library, with open-ended scales; data packs can add, change or remove anything.
- Parts have real shapes on a square tile grid, so fitting them is a puzzle (older alternative: sockets, an 18-block set or a 10x7 bay, section 16).
- **Neighbour rules** give pros and cons (a capacitor beside a gun raises fire rate; heat beside a fuel store makes it fragile), previewed in the builder.
- Every part has a **condition percentage** that scales its performance. Some parts **bind on installation**. **Interiors are private** to the ship's own people.

### Hangar builds, frozen at launch
Ships are built **only in orbit**, in the hangar, which works out the ship's fixed numbers. There is no on-planet ship building. **Once a ship leaves orbit its parts are frozen**; in battle only damage changes them.

### Ship sections (idea, not designed)
Hulls divided into sections (Engineering, Propulsion, Weapons, Command, Hangar, Cargo, Crew/Life support). A part in its matching section gets a bonus; a hit to a section hits its systems.

### Health: hull, shields and energy
- The **hull** is the ship's health. Hull damage stays for the rest of the sortie unless it is repaired.
- **Energy** is one pool, stored in batteries and refilled by reactors. Carriers, dropships and recharge bays can also recharge it, and a parent ship recharges its wing, which keeps wings close.
- Ships have **two shields**: the **damage shield** absorbs hits, and the **crystal shield** stops the ship crystallising. Each shield has its **own capacity** and recharges from the energy pool.
- Shield types differ: some weapons pass straight through shields, some do partial hull damage through them.
- **An empty shield does not crash the ship. An empty energy pool does:** the ship crashes and turns into crystal on the surface, with no slow drift first. A shield is down when its capacity is empty; it comes back as the pool recharges it.
- Energy is spent on recharging the shields, manoeuvres, Transition-plane fighting, radiation outside the core's own type, storms, low hops and crew respawn.
- How much energy and shield capacity a ship has depends on its build. Exact balance is not set.

**Example of a hit:** a shot reaches a ship with its damage shield up. Depending on the weapon and shield type, the shield absorbs it (losing shield capacity), or part or all of it passes through to the hull. The shield then draws on the energy pool to recharge. Hull damage travels inward through the tile grid. If repeated recharging drains the energy pool to zero, the ship crashes.

### Heat and power
- Power is the binding limit on most designs; a real build trades weapons or engines for reactors.
- Heat is a resource as well as a penalty: **cold builds** (many radiators), **hot builds** (parts that grow stronger when hot) and **sensitive parts** that shut down. Heat leaves only through radiators on the hull edge; exposed radiators are targets.
- Heat, power, abilities and bursts are handled by a **service**, not the workers.

### Movement and commands
- Normal flight keeps a fixed speed per class and a limited turn rate.
- **Manoeuvre modules** grant short abilities with energy cost, cooldown and heat, as data: boost, air brake, strafe, dodge, flare, barrel roll, drift, jink, phase hop, seam slingshot, overcharge, cloak and others. No free teleport or invulnerability.
- You give your ship a direction; if it has a pilot, the pilot steers. **Standing orders** are the last order given: when you switch ships (instantly, with number keys), the previous ship keeps its last heading.
- **Base commands:** set heading, retarget, dock, self-destruct, select weapon.

---

## 6. Dropships, carriers and hangars

- **Dropships carry ships and players.** Passengers can take damage when it is hit; if it is destroyed, everyone and everything still inside is lost.
- **Touchdown is dangerous:** a landed dropship can be shot at once. Released ships stay in the fight.
- **Unloading** is a setting: back to back, or timed (first ship at once, then one every 60 seconds). No passenger is aboard and on the surface at the same moment.
- **Dropship types** are data: fighters only, or mixed small craft, medics, infantry and vehicles; some reach only high altitude.
- **Hangars count loaded mass** and ships must fit. **Nested carriers** carry ships that carry ships. **Carriers** may hold hundreds of fighters; bay types trade launch rate, repair slots, cargo, shielding, crew and energy.
- **Docking** needs a request, acceptance and open doors. Clan-owned ships need a minimum clan rank (a setting). Inside a friendly carrier you can recover, repair, switch ships and relaunch. **Hangar doors can be damaged.**
- Dropships carry **anti-air guns** and **modules** that protect or recharge nearby ships (Appendix C).
- A compact **status panel** shows the selected ship's bays, passengers, energy, cargo and window.

---

## 7. Combat

### Weapons
- Each weapon is data: damage, fire rate, range, arc, heat, and where needed **intercept** (point defence) or **guided**. Type, modules, orientation, budgets, arcs and sensors give thousands of builds.
- **Mounts:** each has its own turn limit and speed; weapons can be grouped. Hardpoints versus free mounting is open. Some turrets aim on their own; larger ships may have **player-operated turrets**. A very slow small turret ship is planned.
- **Locks:** guns use an **arc-entry lock** that builds while the target stays in the firing arc. Missiles, rockets and torpedoes use **hold-and-release**: hold to build, release to fire. Long-range missiles have a limited lifetime.
- **Huge beams** on capital ships can wipe out hundreds of small craft along their path.
- **Proposal:** damage classes (kinetic, energy, explosive, ion, radiation), with shields stopping some better than others.
- **Damage goes inside only on a breach:** a hit lands from its real direction; most stop at the armour. Armour can have several layers; losing an outer layer with an inner one intact is not a breach. Hits that do not breach never touch interior systems. A breach (or boarders) lets damage travel inward through the tile grid, damaging parts and injuring crew. It is deterministic and never depends on who is watching.
- **No fires.** A **breach** is a hole in the hull (pressure loss). Older alternative: overheating causes fire risk (section 16).

### AoE, artillery and bombing
- **AoE** weapons can clear large groups. Each blast is **one explosion event**; each victim is hit once, and shields and friendly-fire rules still apply.
- **Artillery** is a big feature: a shell flies a **ballistic arc** (launch point, direction, speed, gravity, wind) into the part's own landing circle.
- **Bombing runs** drop a bomb on a ground footprint; anti-air may intercept it.
- **Anti-air guns** target chosen planes with their own arc, ammunition or energy and line of sight; coverage is drawn as circles, sectors or cones. Upper-air craft are mostly paid mercenaries (escorts, interdiction, bombing, AA suppression).

### Friendly fire
A **toggle** for now; the game must work both ways, and the real game will have it **on**. It may be set per weapon. An **IFF** part stops guns locking onto friends; locking and damage eligibility are separate rules.

### Collision by size (on hold)
- The server must be able to switch collision on. Only allowed pairs are checked, from a data table.
- **Same-size ships do not collide, except at large sizes** (threshold to set). **Fighters do not collide with Frigates.** The dropship counts as **Cruiser** size for collision (a setting).
- **First test:** fighters can hit the dropship; nothing else collides.
- **Riding on big ships (idea):** small ships fly on top of bigger ones to knock out turrets.

### Line profile through radiation zones
A shared, cheap helper reports, for a line from ship A to ship B, how much lies in each radiation type, how often the type changes, storms crossed and ships in the way. Weapons, scanners and visibility use it.

---

## 8. Crew, crew stations, interiors, repair, droids

### Who has crew
- **Only Frigates and larger have crew.** Fighters and Corvettes have one pilot and no other crew.
- **Every ship can have AI modules.** Older alternative: optional AI is off by default (section 16).
- Crew need life support (bought with build resources); AI modules do not.
- Small craft still have crew stations; their pilot and AI modules run them.
- A player flying alone runs their dropship from the pilot's station, with AI modules filling the other stations.

### Crew
- **Every crew member is a player**; modules can replace crew. A player holds **one thing at a time**: one crew station or one helm. To change ships in person you leave by a hatch, board another ship and take its helm.
- **Dead crew stay dead** unless the ship has a **respawn chamber** (costs energy from the pool).
- **Skills last one mission** and grow from **commands actually given** at the crew station, with a cap against spam.
- A per-ship policy says who may take a crew station: the owner's picks, any teammate, or invited players.
- **Four separate things:** mission command, ship ownership, assigned stations and who the server lets simulate the ship. Clan membership and contracts never grant control of another player's ships.

### Crew stations and AI modules
- Roles: **Pilot, Gunner, Command (sensors), Engineering, Hangar, Security.** A manned station gives a bonus (Gunner: faster fire, longer range).
- **An empty station's part does not work** unless crew, an AI module or a backup fills it.
- **AI modules** run as an AI service that sends inputs like a player, through the same validators, never inside the simulation.

### Interiors
- Real interiors on the builder grid: corridors, doors, hull hatches, lockers, mech bays; crawlspaces are narrow, slow routes mechs cannot use.
- **Every owner can zoom into their own ship**, even a Fighter, and see modules and damage. **Walking and repair need crew or a droid aboard.**
- An interior "sleeps" at no cost until a penetrating hit, someone aboard, a repair or a boarding wakes it.
- In a fight each interior runs as its own **interior world** (an interior service), by default 4 steps per tick, reporting only events that change the ship. Infantry and EVA run inside these worlds.

### EVA and exposure
- Crew can **walk or tether along the outside** of a moving ship to reach radiators, breaches and outside systems, with brief controlled jumps but no jetpack combat.
- Outside, or in a breached room, crew are exposed to radiation, vacuum, heat, weapons and the ship's manoeuvres. Intact plating shields crew.
- An EVA display shows exposure, time left, charge, health and the safe route back.

### Death, injury and capture (proposal)
- A player's identity is separate from their body, seat and inventory.
- **Critical injury:** below a threshold a player is down for a limited time and can be reached by a medic, ally or enemy. Some hits kill at once.
- **Captured alive:** limited custody with rule-based escape or settlement, never permanent.
- **After death:** career and records stay; wreck, cargo and gear stay where they fell; a replacement comes only from real inventory. **Cloning** (not confirmed) may be how players return, with costs and delay.

### Repair and droids
- **Field repair** (crew or droid): up to about 90%, paid with materials from the hold. **Dock repair** at an orbital station: up to 100%, for Amann.
- Destroyed parts are gone. Cores and crystal parts cannot be field-repaired. A part is repairable by hand only if a corridor reaches it.
- **Repair droids** run on their own batteries, walk to a damaged part, repair it and return. Players order them or set a policy. Droids can be shot.

---

## 9. Boarding

- An **assault ship** docks and sends boarders in, or a **boarding craft** breaches the hull, seals itself and lands **infantry** and armoured **mechs**.
- **Infantry kit:** gun, laser, grenade, rocket launcher, cutting torch, medkit. Mechs resist frontal fire. Medics and engineers support crews.
- Boarders start with **no map** (a scan fills in part of it) and see only a view cone cut off by walls and closed doors. Boarding happens while ships move and fight.
- **Proposal:** holding the command station for a set time transfers ownership; a captured ship keeps its damaged parts; a defender may scuttle by overloading the crystal core.
- **Hacking (design only):** a boarder at an empty, undamaged enemy crew station can take it; security crew or AI can remove them.
- **Multi-ship boarding:** several ships can dock to one target at once and stay linked until they undock. A docked ship moves with its host (its position comes from the host each tick) and keeps its own hull, energy and crew.
- **Blast doors** close on pressure loss or by command and absorb damage until they fail. If the target is destroyed mid-boarding, the explosion travels into every docked ship; the wreck falls a few seconds before crystallising, so docked ships must undock in time.
- A recovery helper regularly saves positions and interior state so a crashed boarding world can reload. A capture moves value, so it goes on the hot log; boarding never creates duplicate loot.

---

## 10. Sensors, view and control

### Sensors and scanners
- **Radar** (or a radar uplink) shows far ships outside visual range; direct visual detection also works. A distant group shows as one vague cloud, and you see only its front edge.
- Detail depends on **sensor, distance, altitude and radiation crossed** (line profile). Storms can blank radar. **Uplinks and relays** share contacts across allies.
- **Interior scanners** see part-way into a ship (pen-test depth) and identify crystals. Only boarders, players aboard and scanners see inside a ship.
- Sensors run in the visibility and scanner services, never the workers.

### Mission ring and tether
- The **mission ring** is the area you are responsible for in a mission. It is visible only to the players assigned to it, never the enemy. An arrow at its centre shows where it is, or will be, moving.
- The **tether** (leash) turns a ship back at the ring's edge, for now. Tether strictness is a drop-down from off to strict. Tethered groups turn around at the edge on their own.
- Later, mission creators may allow off-tether roles (interdiction, flank guards). In fractal fleets the rings nest. Following a formation is voluntary within a mission.
- **Zooming out never changes your mission ring.**

### View and plane switching
- Default view is wider than StarCraft's, with zoom. Camera modes: fit-all, snap-to-unit, magnifier bubble. Each ship type has a maximum zoom-out; tiny fighters become icons.
- **Plane switching:** Shift + scroll, keys or an on-screen picker. Your plane shows in full; other visible planes show dimmed (toggleable).
- **Targeting** is limited to planes your ship's rules allow.
- The server sends **only what you may see**; switching views is client-side.

---

## 11. Mining, salvage and cargo

### Mining
- A **mining beam** is a cone (on by default on Rooks). It drains the nearest live crystal in the cone, most strongly at its centre. Natural and wreck crystals use the same beam.
- Each miner earns its own share per second; several miners on one crystal are served in server order against what is left.
- **A full hold stops mining**, with nothing lost. A depleted crystal disappears. Dead or carried ships cannot mine.

### Wrecks and salvage
- A destroyed part leaves a **material pool** of **50% of its material value** (a setting), plus any cargo the ship carried. The 50% applies once; mining the pool does not halve it again, and an intact recovered part is never also counted as crystal.
- A capable ship can claim a wreck at once, whatever its faction, even under fire.
- **Salvage craft:** a **cutter** shaves fragments off in flying passes (its energy cost depends on the weather at the cut), a **hauler** grabs larger chunks, and a deployable **drone** returns cargo after a pass. Each has its own energy pool and a load limit; a craft that cannot get out is stranded.

### Cargo and custody
- Each hull has its own **cargo grid** with weight and volume limits; under fire you choose what to leave behind.
- **Jettisoned** cargo becomes a single world item anyone eligible can pick up; it is never also in the old hold. Field transfers work by docking, a transfer module, or jettison and pickup.
- **Custody, beneficiary and recipient** are separate. A contracted pickup by B for A keeps the cargo owed to A. Without a contract, B owns cargo once handed over and may give it back later.
- On extraction, recovered salvage goes to the contracts service first, so salvage terms decide who gets what. With no salvage contract, everything goes to the extracting player.
- **Orbital storage** (the Manifest) is finite and can be expanded. Overflow stays aboard the ship.
- **Direct trades** between players are future work.

---

## 12. Economy, reputation and the MMO side

### Money and items
- **Money is the Amann**, tracked from the start. It can be spent **anywhere, any time** (contracts, payouts). **Buying, selling and trading items happen at orbital stations** (menus), not mid-battle. Repair and recharge may cost Amann.
- **Value safety:** money and items count only once saved, each with a unique id; duplicates are rejected; pending items cannot be used. Every value change has a **1-second hold** (a setting): newly arrived money, such as contract pay, can be spent one second after it lands. A live ship cannot be deployed twice.
- **Contract pay lands at once** in the taker's balance when a job is approved or its approval time runs out. It does not wait for extraction. Extraction settles cargo only.
- **Item history:** items record who made, bought, sold, looted or stole them; each item carries a short summary and the full chain lives in the journal. **How far back you can see depends on your skill or technology;** players can specialise in it and sell appraisals. The same applies to seeing a player's associations.
- **Market:** players list parts and crystals at their own price at orbital stations. A station shop making new parts is an idea.
- **Ideas not yet designed:** escort bids, rescue alerts with sealed bids, after-action ratings. **Insurance (proposal):** capped ship-loss cover for verified losses, with no profit from self-destruction.

### Reputation and ranks
- **REP** is several **hidden** tracks; others see only badges and plain history (contracts kept or broken). It moves slowly; votes are weighted.
- Separate signals: **Command Rank**, **Experience Rank**, **Fleet Mass**, conduct, reliability, faction standing, wanted status. Which are hidden is open (section 16).
- **Command Rank** comes from command duties and their outcomes, not big ships. It sets how many missions a player can create per day and how many players they can hire per mission.
- **Experience Rank** gates official market purchases and licences; it never stops salvaged gear working.
- Refusing a voluntary order, or being an outlaw, does not lower conduct. Kept contracts and punctual rescues raise reliability. New pilots are not treated as bad.
- Fines, bounties, tribunals and careers are in Appendix B.

### Missions and fractal fleets
- A **mission** is a voluntary group operation with a chain of command. Only missions give a leader command over participants' accepted duties. Players can join missions for reputation.
- **Fractal fleets:** a leader flies a few big ships (Cruiser and up), each carrying a captain's wing of Frigates, each carrying pilots' small craft. Leaders pay the players under them as mission pay, not as contracts; players may disobey or leave, at a REP cost.
- **Mission hiring:** leaders recruit and hire players and clans by fee, judged by level, worth and reputation.

### Clans and factions
- **Clans** have a **shared treasury and storage**, with a tax rate shown to members, and pay for capital ships and recruits.
- **Factions and nations (idea):** stations, their own ships and parts, technology unlocked by reputation. Rules that mention factions apply once factions exist.
- **Lore seed (idea):** hints of future bio-engineered ships.

---

## 13. Orbit menus

Orbit is menus only, for now. The menus sit in front of one shared rust-coloured planet showing the live four-type radiation from the weather service (with reduced motion honoured). The order is fixed:

| Menu | What it holds |
| :--- | :--- |
| **Home** | News, updates, recruiting adverts, clan or player of the week, achievements |
| **Hangar** | Your ships: build, refit, repair, choose the core type |
| **Market** | Buy and sell parts and crystals at your own price |
| **Manifest** | Your orbital storage: raw crystals, encased parts, materials; finite, upgradable |
| **Contracts** | The contract board, filters, posting, accepting, approving, and mission creation. Accepting a contract focuses the globe on its COP. |
| **Fleet** | Clan and mission: recruit and hire, roster, ship directory, pending missions, treasury and tax |
| **Descent** | Pre-drop checks (equipment, landing point, window, radiation match, readiness), then the drop |

---

## 14. Players, bots and disconnects

- **Open roster:** players join and leave at any time; no fixed seats; caps are settings. There is no closed lobby. Build for the final MMO now.
- **AI stand-in players** fill in for testing, joining through the admission service like real players.
- **Simple test bots:** turn toward the nearest target, shoot, keep scanning. They connect through a network gateway like players. In the first contract loop they count as hostiles.
- **AI modules** man crew stations as a service (section 8).
- **Disconnects:** a disconnect never destroys a ship by itself. It keeps its last order and tether, and energy rules still apply. Reconnecting **reclaims your ghost** as it now is (older alternative, section 16).
- **Optional modules** (salvage, weather, wreck recovery, market, overlays) can be switched off; identity, command, mission records and settlement always stay on.

---

## 15. How the server runs it

The server copies the layout of **MassDrift**. The layout is frozen; our own features are built on top of it as separate services.

- **One conductor:** starts each tick (75 ms by default; one simulation step) and waits for "done" from the tick-gated parts only (workers, collision, visibility). The tick-start message carries the map version and the last good tick. When a worker dies, it hands that worker's shards to the workers the coordinator listed. Nothing else.
- **One coordinator role** (run as copies): starts service copies, places shards on workers in normal running, adds workers under load and removes them when quiet. Two battle workers are the reference setup; any kind of worker can be added as load grows.
- **Workers only simulate ships:** movement, firing, cooldowns, ammo, shots in flight, hits on hull, shields, energy and armour (spotting a breach), plus docked ships following their host. Each tick they apply inputs and change packets from services, calculate, then swap slices. Players are hashed into many small slots (each holds its players' ships and shots), grouped into shards; a slot is what moves between workers. Counts are settings.
- **Inputs flow one way:** player, network gateway, stored input stream, validator, then the owning worker next tick. One-off commands (dock, buy, take a crew station) go to the owning service. Rejected inputs go to the anti-cheat stream.
- **Visibility services** decide who sees whom; **network gateways** serve a few hundred players each.
- **Everything else is its own service**, as many copies as needed: weather, radiation, orbital window, crew, admission, hangar, boarding, interior, scanner, mining, cargo, money, market, contracts, reputation, AI, archiver, anti-cheat. Most are **change-driven**.
- **Recovery:** the recovery stream lets another worker take over a crash; a warm spare copies a struggling worker's shards early. Value goes through the hot log, checked after a crash so nothing applies twice.
- **Outages:** there is **no pause** in the MMO. If the weather service fails, the last radiation map and storms stay frozen and an alarm is raised. A crashed worker's ships freeze briefly and snap back when another worker takes over. In a money-only outage combat carries on and payouts wait.
- **Scale target:** proven step by step (5, 25, 50, 100, 250, 500, 1,000, 4,000, 12,000 players; the steps are a setting), with static, scripted and simple-bot players at each step.
- **Nothing is hard-coded:** every number is a setting; every service reports its load; no service may become a bottleneck. Anything needing a change inside the workers' simulation goes to the owner first.

---

## 16. Open questions

Things the owner has not decided yet. Items 1-14 are conflicts between documents; the current position is the one used above.

### Conflicts to settle
1. **Forecasts:** now, nobody can forecast the weather; the orbital feed shows only storms already visible. Older: in-game forecasts later, maybe third-party.
2. **Wreck salvage:** now, anyone can mine a crystallised wreck. Older: only salvage-capable ships can.
3. **AI default:** now, every ship can have AI modules manning stations. Older: optional AI is off by default.
4. **Fleet vs clan wording:** now, "fleet action" means play with your clan and "fractal fleet" means a command chain. Older: "fleet" means clan, with "personal ship roster" for your own ships; command gated by fleet rank rather than REP.
5. **Payment per contract type:** now, held in full when posted (first-loop Defend). Older: supply contracts reserve only the delivery fee.
6. **Contract times during a planet-wide pause:** settled: there is no pause (WO 13o), so "accept by" and "hold for" run in real time.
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
19. **Descent:** check the existing descent flow; which classes may land; atmosphere and space ratings and what counts as ascent technology; whether target rings and the landing ring are one guide.
20. **Gateway details:** passage size, gateways per population step, and the outer shell's damage if any.
21. **Radiation feel:** how long a starter ship survives its worst field; which trips it can make; whether an opening through a band must always exist; whether a pilot may drop into a field they cannot survive.
22. **Window geometry:** the shape and size of a window on the globe, what "far side" and "departure side" mean exactly, and the formula that gives the ETA for a landing point at a given minute of the window.
23. **Persistence "place":** what counts as one place for restoring what was left (an area of operations, a rad-map cell, a COP, or something else).
24. **Ships left on the planet:** who simulates ships whose owner has extracted or left while their energy runs down, given that shards are grouped by player.
25. **Crystal units:** the unit crystal is counted in, for mining, contracts and material value.

### Planes and view
26. **Transition details:** how long ships stay, exact energy cost, the special shield or hull needed, and plane-change time.
27. **Transition radiation arithmetic:** how the 33% Transition penalty combines with the 100 / 67 / 34 table, and which core type, if any, counts as native in a plane that mixes everything.
28. **Plane entry per class:** default plane rules for each size class (for example, whether the starting Fighter and Rook may enter Transition or Ground), and how the roles named in the plane table map onto classes.
29. **Upper atmosphere:** whether it stays part of the Air plane or becomes its own plane.
30. **"Always visible above a set size"** versus sensor rules; the threshold.
31. **Plane-aware hits and collision** would change the worker simulation and need owner approval.
32. **View details:** default zoom per plane, dimming level, radar-front cluster size.

### Ships and combat
33. **Class sizes:** exact size per class and what each can carry.
34. **Abilities** run as a service, yet some change movement inside the simulation; what barrel roll does.
35. **Frozen at launch** versus field repair, droids and hacked stations. Can field repair restore hull?
36. **Crystal shield:** what happens when its module is destroyed.
37. **Ship sections** have no design; tile size on big hulls; hardpoints or free mounting.
38. **Shield numbers:** default shield capacity per build and how fast a shield recharges from the pool.
39. **Friendly fire:** who sets the toggle; IFF and shield rules in each mode.
40. **Collision table** beyond the first test; the large-size threshold.
41. **Damage model:** shield types and pass-through, penetration, balance values, missile and AoE numbers, artillery beyond the landing circle.
42. **Harmful field:** what "contradicts the ship" means (opposite type only, or neighbours too), when the halving applies, and what a harmful field does to a ship sitting in its own native type.

### Crew, boarding, players
43. **Empty stations:** what a "backup" is; which parts need which station; final role list.
44. **Juggle versus crewing:** how holding a crew station fits with commanding your own fleet.
45. **Death:** respawn chamber versus cloning; what a dead player does next; injury and capture rules.
46. **Interiors:** interior world numbers, sightlines, sound; EVA and infantry balance.
47. **Controls and skills:** the full control list and which commands count toward skills.
48. **Droids:** who pays, refunds, captured ships' droids.
49. **Boarding:** board only when shields are down; hold time; scuttle; recapture; flying a captured ship at once.
50. **Tether levels:** the default strictness and what each level does.
51. **Disconnects:** how long a ghost is kept; crew-station fallback on disconnect.
52. **Bot rules:** admission tokens so bots cannot take human seats; abuse limits.
53. **Extraction without the owner:** who counts as the recipient when a ship reaches orbit while its owner stays on the planet.

### Economy and MMO
54. **Contract set:** confirm goal types and default numbers beyond the first loop; the arrival bonus ignores descent time.
55. **First-loop edges:** what "nearby" means for board priority when a player is in orbit; how the poster marks hostiles. (Settled by WO 13q: "hold for" starts when the taker's first ship enters the COP; of two simultaneous accepts the first one recorded wins; the COP ring is seen only by poster and takers.)
56. **Contract requirements:** a requirements field for the hangar filter is not designed.
57. **Missions:** how many run at once, how players are assigned to a mission ring, how a COP relates to a mission ring; Command Rank numbers and evidence.
58. **Hot log and item history:** the hot-log design is still a proposal. Item history is designed (MASTER_GAME_BIBLE_R13 section 17, carried into the journal; visibility by skill, WO 13p); depth levels and prices are open.
59. **Progress and prices:** what a new player starts with beyond the starting loadout; how XP, Level, worth and ranks are computed; prices for repair, recharge and a station shop.
60. **Reputation visibility:** which signals are hidden tracks inside REP and which are shown openly, given that Command Rank and Experience Rank gate visible things.
61. **Supply contracts:** see Appendix A for the open points.
62. **Clans and factions:** what Fleet Mass counts; how taxes apply; which factions exist; how a squad is formed outside missions and contracts.
63. **Older ideas with unknown status:** beat mode, turn mode, and "a destroyed ship's replacement is a new generation".

---

## Appendix A. Supply contracts

Supply contracts carry cargo or energy to players on the planet. The poster is the player who needs the supplies; the taker is the supply pilot.

**Who flies them.** Players. Atmospheric supply ships travel sideways in the upper atmosphere, under the outer shell, then land or drop cargo. Expensive ones can reach orbit alone; cheaper ones are released from carriers and carried back. Others may **escort or ambush** supply traffic. Cargo can be replacement ships, ammunition, repair parts and energy.

**Ordering (decided).** Orders are live and show stock. The poster buys and reserves the supplies at once, names the taker and gives them pickup rights to that cargo only. Orders can list first, second and third choices; lower-grade power cells may stand in. If nothing acceptable can be bought, the order is void.

**Delivery methods.** An **airdrop** (limited) is complete when released correctly inside the drop area; a missing recipient, missed catch, drift or crystallisation does not undo it. A **parachute pod** can be caught and crystallises if it lands. Heavy items need **landed delivery**. **Energy supply** counts energy actually transferred. The poster may propose a new drop area; the taker must accept it.

**Pay (decided).** For a single load the **delivery fee is all or nothing**: a genuine, tracked attempt earns it even if it fails; simply travelling does not count. **Ship-loss reimbursement** is separate, capped by the poster and accepted by the taker. A contracted **energy guarantee** outranks ordinary recharge settings; pay follows energy delivered, with the rest refunded after an unrecoverable interruption (tentative).

**Proposals.** Each planned load is a **delivery lot** with its own cargo, method, destination and fee share. Deliberate loss is excluded from ship cover.

**Open.** What counts as a genuine attempt (distance is one input); whether an ambush before arrival still earns the fee; multi-load pay schedules; cancellation; whether supply pay follows the first loop's approve-or-time-out rule.

---

## Appendix B. Reputation, justice and careers

**Signals.** Command Rank, Experience Rank, Fleet Mass, conduct, reliability, faction standing, and wanted or bounty status are separate. Which are hidden inside REP is open. Real-world misconduct (harassment, cheating, abuse) is handled by conduct moderation, never by an Amann fine, and wealth cannot buy immunity.

**Bounties and warrants** are in-world events, not proof of bad conduct; the outlaw career is legitimate play. A target is **worth more captured alive**, so hunters disable, board and transport. Each warrant has one tracked case: no dodging by respawn, no repeat or self-capture.

**Levies.** Fines for verified in-world offences (contraband, unpaid docking fees, contract breach, destroying protected assets): charge, judgement or appeal, then payment or a lien. Liens and docking limits are preferred over seizing balances; there is always a way back.

**Tribunals (idea).** Cheating complaints, and later contract disputes, go to an anonymous rapid jury: evidence, defence, vote, one reply, final vote. A written policy is needed before launch, and a vote is one input, not final punishment. Impossible actions are blocked outright; statistical suspicion only prompts a review.

**Careers, replays and journalists (proposal).** A career record, separate from opinions and moderation records, credits roles such as escort saves, AA cover, medics, extraction and spotting; players can challenge false claims. Participants can annotate verified replays and commend teammates. **Journalist players** can view eligible replays after a delay and publish articles marked verified, statement, speculation or opinion.

---

## Appendix C. Artificial radiation fields

Dropship (and other) **emitter** modules project a radiation field around them.

- **Who is affected:** everyone inside the field, enemies included.
- **Overlap:** native radiation always applies. Only the **first** artificial field already covering a spot affects units there; later fields add nothing and cannot push it out. When it stops covering the spot, the next-oldest field takes over at once.
- **Helpful field:** keeps the underlying type and **halves the mismatch penalty**. Example under one protective field: 100%, 83.5%, 67%.
- **Harmful field** (emitter colour contradicts the ship): halves the remaining effectiveness, for example **34% to 17%**, shown on screen as "34% → 17%". What "contradicts" means exactly is open (section 16).
- **Shape:** projection is horizontal only, can cover 360 degrees or a narrower, longer arc, and is **blocked by terrain**.
- **Aiming:** hull rotation is fast; fixed emitters follow the hull; gimballed emitters turn more slowly. Rates are settings.
- **Recharge** is a separate effect and serves **allies only**. The tiers are set by the **supplying** ship's own remaining energy: the more it has left, the wider the circle it serves. Each tier adds to the one before.

| Supplier's remaining energy | Who it recharges |
| :--- | :--- |
| Under 25% | Its squad only |
| 25% to 50% | Squad and faction (once factions exist) |
| 50% to 75% | Squad, faction and clan |
| 75% to 99% | All allies |

- The thresholds are adjustable. Modules share the energy equally, nearest first or farthest first; large multicrew ships can set priority by hand. Contracts can add recipients for a time.
- Generation cannot keep up with planetary shield drain: stored energy still runs down.

**Open.** The full table of native, core and emitter combinations; emitter turn rates; whether terrain blocking applies to every emitter.

---

## Sources
- Work order: target architecture, owner answers to 2026-12-11, including the settled first contract loop; core rules (docs/CORE_RULES.md); MassDrift reference architecture.
- Fleet doctrine; weather plans; multiplane combat, crew station, interior and small-craft designs; hangar requirements.
- Game folder docs: master game bible, owner interview and rulings (Nov 22-29), owner review, decision registry, command menu design, orbital drop, salvage and mining designs.
- Backlog sweeps (first and second), decisions log, rundown comprehension reports (including the third, 2026-12-11).
