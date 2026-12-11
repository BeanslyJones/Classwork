# Work order: target architecture (big picture, 2026-12-10)
How every part should behave and connect. No code detail. Follows `CORE_RULES.md`. [MD] = MassDrift, [OURS] = our gap-fill (owner approves). Every service runs as several copies, reports its load (time, queue depth, messages per second), and reads all of its limits from settings.

**Precedence (2026-12-11):** sections 13m-13q are the newest owner decisions and override everything older. Older sections below were edited in place on 2026-12-11 to match them, or carry a one-line "superseded by 13x" note. Numbers are default settings; times are in ticks (`tick.ms` default 75), with ms shown only "at 75 ms ticks".

## 1. Core loop (every tick) [MD]
| Service | Does | Reads | Sends | Copies |
| :--- | :--- | :--- | :--- | :--- |
| **Conductor** | Starts each tick; waits for the tick-gated acks only (workers, collision, visibility; 13o); on a timeout, gives a dead worker's shards to the targets the coordinator listed (never picks one itself) | Tick-gated acks | Tick start with map version and last good tick (13l.5, 13o); shard reassignment | 1 |
| **Workers** | Simulate their slots' ships (13m.1): movement, firing, cooldowns, ammo, projectiles, hit claims, hull / shields / energy / armour layers with breach detection (13o, 13p); attach rule for docked ships (13o); two-step tick; swap slices. **Part damage is not a worker job** (damage service, after a breach only; 13k.3, 13o) | Tick start, inputs store, other workers' slices, change packets (section 4, 13p) | Their slice; "done"; slice to the recovery stream | Many |
| **Visibility** | Works out who can see whom; tick-gated (13o), split into partitions held by lease | Slices | Visibility maps to gateways and validators | Many |
| **Collision** [MD] | Collision impulses, applied by workers in the next apply step (13p); tick-gated; empty and off until collision is switched on | Slices | Impulses as change packets | Many |
| **Gateways** | Connect players; packed frames out; outside the tick window [MD 3] | Slices, visibility maps | Frames to players; player inputs to the raw-inputs stream | Many (`gateway.maxPlayersPerCopy`, default setting 300) |

## 2. Inputs (as they arrive) [MD]
**Player** → **gateway** → **raw-inputs stream** (JetStream, stored) → **validator** (checks ownership and legality; keeps no state) → **inputs store** (latest input per ship) → the owning **worker** reads it next tick.
- One-off commands (launch, dock, buy, take a station) go from the validator to the service that owns them (sections 4 and 5), never straight into a worker. Their effect on a ship reaches the worker as a change packet (13p). Only fast ship one-offs (dodge, release, refocus) go to the one-off store for the owning worker.
- Rejected inputs go to the **anti-cheat stream**.

## 3. Placement and recovery
| Service | Does | Rate |
| :--- | :--- | :--- |
| **Coordinator** [MD] | Starts and stops service copies; places slots and shards on workers (13m.1); adds workers under load and removes them when quiet; moves slots back after a set time. Early warning is read from the health watcher (13l.8), not computed here | `coordinator.loadCheckTicks` (default setting 40 ticks, 3 s at 75 ms ticks) |
| **Recovery stream** [MD] | One stream with per-shard subjects (13n.1); keeps the last 8 (default setting) per subject; a worker taking over loads from it plus the inputs store | Every tick (written by workers) |
| **Warm spares** [MD, planned] | Idle workers ready to take shards; pre-copy on a health-watcher warning (13c, 13l.8) | `spares.count` default setting 1 (13; was "off by default", superseded) |
| **Verifier** [OURS] | Checks saved slices for corruption, away from the tick | `verifier.intervalTicks` (default setting 40) |

## 4. Change-driven services (they act only when something changes) [OURS]
These send a worker a small **change packet** (13p: on the slot's change subject, tagged with `applyAtTick` and a unique id, applied once at the apply step) only when a value changes. Workers never poll them. Each sits behind a queue and reports health (13n.2).
| Service | Watches | Sends to the worker when it changes |
| :--- | :--- | :--- |
| **Weather** | Its own emergent simulation | Band and radiation maps on the bus (no worker input) |
| **Environment / hazard** (was Radiation; D4.2 via 13q) | Ship positions from slices plus weather maps | Radiation type, hazard rates and multipliers, radar blank, "danger meter full", on change only |
| **Crew** | Who holds which station; accepted commands (from validators) | "Station quality changed" |
| **Hangar / admission** | Launch, dock, join and buy requests; bots; owns the dock link (D3.6) | "Add ship" or "remove ship" for the player's slot; "attach X to C" / "detach" to both workers with the same `applyAtTick` |
| **Garage** | Builds before battle; parts frozen once the ship leaves orbit | The ship's fixed stats when it launches |
| **Boarding** | Its own small world at its own rate | A lock on the host's slot only while boarding (D5.8); the result when it ends, committed at or before last good tick (D5.3) |
| **Interior** | Conveyors, atmosphere, droids, at its own rate; woken by a breach or boarders (13o) | Only results that affect the ship |
| **Damage** (13k.3) | Breach events from workers (only after a breach, 13o) | "Part Y offline" and changed stats |
| **Relations** (D2.1 via 13q) | Clans, missions, contract hostiles, uplink groups | A side tag per ship |

## 5. Value (money and items) [OURS, owner's design]
- **Mining service:** reads which ships are mining which crystal (from slices), works out the yield, writes it. Partitioned by the world object being mined, not by account (D4.1 via 13q).
- **Cargo service:** holds, items, parts.
- **Money service:** credits.
- **Market, contracts, reputation:** on demand, or every few seconds.
- All of them write **value events** to the **JetStream hot log**. Each event has a unique id taken from the item's life, not the tick (e.g. "ship 812, death 1"; superseded the old (tick, source, sequence) id, 13o), duplicates are dropped, and an item is pending (unusable) until it is saved. Nothing is created from a tick later than last good tick (13o).
- **Archiver:** copies events older than `hotlog.archiveAfterTicks` (default setting to be set at step 7) from the hot log, and old journal entries (13o), to permanent storage.
- **Journal** (13o): the log of everything, lagging behind the game, sortable; see 13o.
- **Anti-cheat checker:** reads the hot log and the anti-cheat stream, looking for dupes, cloning and odd trades.
- After a crash, the value services check the hot log, so nothing applies twice.

## 6. Check frequency
- **Every tick, tick-gated (workers, collision, visibility; conductor collects their acks):** movement, firing, hits, hull/shield/energy/armour, breach detection, slice swap, "done". Gateways send frames every tick but are outside the tick window (13o).
- **On change only:** radiation type and hazards, station holder and quality, launch and dock, part damage after a breach, slot moves.
- **Every few seconds (each rate a setting in ticks):** mining yield, crew XP, archiver, anti-cheat, reputation, verifier, coordinator load checks, journal.
- **On demand:** garage, market, contracts, buying ships.

## 7. What stays close to the workers
Only the inputs store, the recovery stream, other workers' slices and the change packets for its own slots (13p). Each is read once per tick. Everything else reaches a worker as a change packet over the bus.

## 8. Build order
Follow `BUILD_ORDER_2026-12-11.md` (revised for 13m-13q) and `TODO_MASSDRIFT_COMPLIANCE.md`. Section 4 services come after slots and validators. Section 5 comes after the owner approves the hot-log design.

## 9. Multi-rate worlds (ship interiors and boarding) — status and gaps
**Written already:** boarding, in `STATIONS_IN_BATTLE_DESIGN_2026-12-07.md` section 10:
- its own boarding world at its own sub-step rate;
- subjects `boarding.<id>.*` on the existing bus, with only attached players subscribed;
- a fixed number of sub-steps per main tick, set in configuration (example 4);
- one owner per thing: boarding owns the interior, the main world owns the hull;
- results enter the main world as one keyed input per main tick, so they never apply twice;
- start and end are explicit hand-overs;
- checkpoints are taken on main-tick boundaries.

**Not yet written (to do):**
- **Interior combat as its own world.** Turn the boarding design into a general "interior world" service for every ship in a fight, not only boarded ones.
- **Report-back rules,** event-driven only: station disabled or restored, equipment offline or online, fire rate or speed change, fire or breach started or ended, crew death, boarding started, ended or captured.
- **Baselines, all as settings with no numbers decided yet:**
  - interior sub-steps per main tick;
  - the maximum report rate per ship;
  - how often a summary may go out, even when nothing changes;
  - how many interior worlds one service copy hosts;
  - how many players each boarding allows.
- **Logging:** interior and boarding events go to the hot log only when they move value (capture, loot). Everything else goes to a separate `interior.events` stream kept for a short time, and the journal; never to the raw-inputs stream (superseded by D5.7 via 13q).
- **How to find the numbers:** a small interior-world simulation, like the hand-off simulation. Vary the sub-steps and the ships per service copy; measure CPU and report rate; the owner picks the defaults.

**Other things not yet covered:**
- what players see of another ship's interior (visibility rules);
- a ship destroyed mid-boarding;
- crew moving between ships;
- the interior world crashing (restore from its own recovery stream);
- client prediction for walking;
- anti-cheat for interior actions.

### 9a. Owner answers (2026-12-10)
- **No fires are modelled.** "Breach" means a hole in the hull (pressure loss), not boarding. Crew death does not report out.
- **Report-back is event-only.** Nothing changed means nothing is sent. Optional long heartbeat (example 10 s) as a setting.
- **Sub-steps:** default setting 4 per main tick (about 19 ms at 75 ms ticks).
- **Who sees inside a ship:**
  - boarders docked to it;
  - players on the ship being boarded;
  - players with a scanner, which sees only part-way in from the hull ("pen test" depth).
- **Scanner service (main world, new):** works out the scan depth from a saved formula:
  - inputs are the scanner type and its attributes, the target hull material, and the distance;
  - plus the **line profile** between the two ships.
- **Line profile (new, shared helper):** for a line from A to B, it gives:
  - how much of the line lies in each radiation type;
  - how many times the type changes;
  - any storms crossed;
  - any ships in the way.

  The plan is to sample the weather band grid along the line (a grid walk) and take blockers from visibility. It is used by the scanner, by weapons and by visibility. It must be cheap and read from the bus.
- **Ship destroyed mid-boarding:**
  - explosion damage travels through the interior and into docked ships;
  - closed blast doors and airlocks absorb damage until they fail, then the rest carries on;
  - doors close automatically on a pressure loss, or by command;
  - a destroyed ship falls for a few seconds before crystallising, so docked ships must undock in that time.
- **Interior/boarding crash recovery:** a **boarding recovery helper service** saves every player's position and the interior state to its own stream every N sub-steps (a setting); after a crash, the boarding world reloads from it.

## 10. Owner notes (2026-12-10, end of week)
- **Positioning:** MassDrift's architecture is the core. Our own features are built on top of it and are kept, not given up.
- **Line profile** means how many radiation zones a line crosses, and of which types. The Air plane has no radiation.
- **Collision by size (proposal, held as a data table and setting, not code).** Only allowed pairs are checked, which also cuts collision checks.

| | Fighter | Small | Medium | Large | XL |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Fighter | no | no | no | ? | ? |
| Small | no | no | yes | ? | ? |
| Medium | no | yes | ? | yes | maybe no |
| Large | ? | ? | yes | ? | ? |

"?" = to decide. The owner's rule: same-size ships do not collide, except at large sizes (threshold to be set).

## 11. Owner notes: view, mission zones, sensors (2026-12-10)
- **Riding on big ships (idea):** fighters and small ships can fly on top of bigger ships to disable turrets and similar parts. This needs a rule in the collision-by-size table (section 10).
- **Zooming out never changes your assigned area.** A player in a fleet action or contract can zoom out, look around and use their tools, and may leave the area if needed.
- **Mission ring:** visible only to the players assigned to that mission (the team, or the one player); the enemy never sees it. An arrow at its centre shows the direction it is, or will be, moving.
- **Orbital view:** players see the radiation layout and incoming storms within their view range (a feed from orbit), whatever their mission area.
- **Sensors (open-ended, all data-driven):**
  - radar or a radar uplink shows far-away ships outside visual range as radar contacts;
  - distant groups show as one vague cluster signal, not exact ships with sizes;
  - detail depends on the sensor, the distance and the radiation zones crossed (line profile);
  - sensor data can be shared through uplinks.
  - Runs in the visibility and scanner services, never the workers.
- **All content comes from data libraries, never code:** ships, parts, sensors, weapons, scanners, plane rules and the collision table, held in the ship library / garage module.
- **Next:**
  - run a sensors pass and a content-data pass to check nothing is hard-coded and the libraries match the design;
  - then freeze the game design as a single game design doc rundown.

## 12. Viewing and targeting across planes (owner ideas + proposal, 2026-12-10)
- **Switching planes:**
  - modifier + scroll (for example Ctrl or Shift, a setting) jumps between planes and lands at each plane's default zoom;
  - optionally, zooming out past a plane's maximum steps out to the next plane;
  - keys and an on-screen plane picker as well.
- **What each view shows:**
  - your current plane in full detail;
  - other planes your ship or fleet network is allowed to see, shown dimmed (toggleable);
  - the transition plane shows both neighbouring planes, dimmed.
- **Targeting:** only planes your ship's capabilities allow (plane rules data). Targets on another plane are clearly marked.
- **Fleet sensor network:** ground, transition and air sensors shared by uplink. Their contacts use different colours or icons on the map and minimap.
- **Radar front:** a group of distant ships shows as one cloud shape, like a wall. You see its front edge, not what is behind it.
- **Who sends what:** the server (visibility service) sends only what you are allowed to see; switching views is client-side. Subsurface is a future plane added by configuration.
- **Open:** default zoom per plane, which modifier key, how dim other planes appear, and the cluster size for the radar front.

## 13. Owner answers before building (2026-12-10)
- **Build 66 has not been run yet.**
- **Conductor:** does what MassDrift's does, including reassigning a dead worker's shards. **Tick:** stays at 75 ms.
- **Workers keep only their MassDrift job.** Mining, crew, deployment, the fingerprint and the garage fit all move off them.
- **Heat, power, abilities, bursts:** ship attributes switched on or off by what is inside the ship, handled by a service. Not a worker job.
- **Weather and radiation:** checked only when they change under a ship, never polled.
- **Money and items:** no money during play; trading happens off-map at stations. Needed now: a destroyed ship drops its cargo, using the existing item history tracking. The hot-log design needs a step back and a look at the options before it is decided.
- **Value holds:** 1 second for every tier, as a setting.
- **Shard size:** copy MassDrift for now (dozens of shards), as a setting. *Superseded by 13m.1: many small slots grouped into shards; slot is the hand-off unit.*
- **Standby:** 1 warm spare worker; test warming it up, shutting it down and moving shards to it.
- **Collision:** on hold, but the code must support it. First test: fighters can hit the dropship (medium); nothing else collides.
- **Zoom:** the default view is wider than StarCraft's, and players can zoom in. Plane modifier key: Shift.
- **Transition plane:**
  - dive bombers and strike craft drop into it, lose energy faster, fight for a few minutes, then leave to recharge;
  - big ground ships live permanently in the transition plane, so fighters can hit them (Titan-size: to decide);
  - ships above a set size are always visible from other planes.
- **Leash:** on by default. Later, the mission creator can allow off-leash roles such as interdiction or flank guards.
- **Crew:** dead crew stay dead, unless the ship has a respawn chamber (respawn costs energy). Crew count is dynamic, every crew member is a player, and modules can replace crew.
- **Weather model:** the latest one (Band Lab bands).
- **Engine:** no switch now (see the handoff). The server design does not depend on the engine.
- **Open roster is the plan (MMO).**
  - Players join and leave at any time; no fixed seats.
  - AI-controlled stand-in players fill in for testing, joining through the admission service like real players.
  - Build for the final MMO now; caps are settings.
- **Multi-ship boarding.**
  - Several ships can dock to one target at once: for example 2 enemy boarders and 1 friendly ship retaking it.
  - The boarding world must handle several sides and several docked ships.
  - Docked ships are linked to the target until they undock.
  - The blast-door and explosion rules apply to every docked ship.

### 13b. Owner update (2026-12-10): money is tracked from the start
The game will have money. Track it now in the value services and hot log, even though buying, selling and trading happen off-map at stations, not mid-battle. Orbit servicing may cost credits (resolves sweep conflict 1).

### 13c. Owner decisions on the sweep (2026-12-10)
- **Warm spare plus early warning: yes.** When a worker shows warning signs, the spare starts copying that worker's shards ahead of time, so the switch is quick. Moved back from "deferred" to planned (with shards and spares, M4).
- **Two-step hand-off:** fine as a fallback; start with MassDrift's reassign-and-load.
- **Friendly fire:** a toggle (setting); plan around both modes.
- **Artillery:** yes, a big feature.
- **Camera modes:** yes.
- **Salvage:** yes.
- **Out of energy (corrected by owner):** a ship that runs out of energy crashes and turns into crystal on the surface. (No slow drift first.)
- **Bots for testing (owner):** keep them simple: turn toward the nearest target, shoot, keep scanning for new targets. They connect through a gateway like players.
- **Descent, landing, surface and climb flow:** owner believes it is built from the owner's drawing. Check the code in the reuse review before planning any of it.
- **Maneuver modules** (drift, jink, phase hop, cloak and so on): yes.
- **Weather and crystal items from the sweep:** approved.
- **Interior view:** every owner can zoom into their own ship and see its modules and damage, even a fighter. Walking and repair need crew or a droid aboard.
- **Unmanned gunners:** AI modules can man stations. They run as an AI service that sends inputs like a player (through the validators), not inside the workers (core rule 3).

### 13d. Contracts need money; first full game loop to test (owner, 2026-12-10)
Money exists because contracts pay. A contract normally needs money (salvage-only contracts may come later). The first full loop to build and test:
1. A player in a battle posts a contract asking for help, with a payment.
2. Another player sees the contract and accepts it (part of the payment may be held up front).
3. That player drops in and completes the mission.
4. The rest of the money transfers to them.
Services: contracts service and value (money) services on the hot log; nothing on the workers or conductor.

### 13e. Owner answers to the rundown's open questions (2026-12-10)
- **Dropship size:** the fleet doctrine lists it as Medium (frigate). For now treat it as **Large** in the collision table, so the "fighters don't hit medium" rule stays and the first test is fighters hitting a large ship. Tier is data, so this is a setting.
- **Empty crew station:** the part does **not work** unless crew, an AI module or a backup fills the station.
- **Leash:** turns the ship back at the edge, for now. Leash strictness is an option (a drop-down: from off to strict). Useful for fleets: 15 leashed ships turn around at the edge on their own.
- **Money:** can be spent anywhere, any time (contracts, payouts). Buying, selling and trading items happen at stations.
- **Contract board:** everyone sees every contract on the main board; filterable; nearby players get priority, players in orbit see it too. Teams are loose; a player can be on their own.
- **Contracts are a deep system (contracts service):** milestones and bonuses, all data-driven and combinable. Claude to propose a starter set (see rundown 12). Whether the payment is held up front, and refunds, depend on the contract's terms. The helper drops in like any player.
- **Health model:** the **hull** is the ship's health. The **shield** is powered by **energy**; energy is the shield's health. Some weapons pass through shields, some do partial hull damage through a shield; shield types differ. Energy can be restored but hull damage stays. Energy and shield amounts depend on the build. **Out of energy: the ship crashes** (and turns to crystal). Exact balance to be decided.
- **Transition plane:** no single radiation type; a mix of everything near the surface. Bad for atmosphere ships: it drains their energy fast.
- **Crystal formation:** anything touching the surface turns to crystal, including every wreck. Components in a wreck have a chance to be encased inside the crystal and recovered. Storms also cause crystal rain.
- **Friendly fire:** a toggle for now; the real game has it on. May be set per weapon. Keep it adaptable (data).

### 13f. Contract starter set (Claude's proposal, 2026-12-10; all data, combinable)
A contract = a **goal type** + **zone** + **time** + **payment terms** + any number of **milestones** and **modifiers**. Every number is a setting on the contract.

| Goal types (easy) | Done when |
| :--- | :--- |
| Defend | The protected ship or point survives until the timer ends |
| Hold zone | Contractor stays inside the mission ring for X seconds |
| Destroy | X enemy ships (or a named target) destroyed in the zone |
| Escort | Protected ship reaches a point or orbit |
| Mine / haul | X crystal of a colour delivered |
| Salvage | Recover parts or crystal from wrecks in the zone (salvage-only pay possible) |
| Scout | Scan X targets or a zone with a scanner |

| Milestones and modifiers | Example |
| :--- | :--- |
| Time in zone | Paid per minute held, up to a cap |
| Per kill | $Y per enemy destroyed in the zone, by size tier |
| Damage-based | Start with a bonus pool; lose $Z per hull point the protected ship loses |
| Arrival | Bonus for arriving within X seconds of acceptance |
| Staged | Pay part at each milestone instead of all at the end |
| Salvage rights | Contractor keeps wreck salvage in the zone |
| Penalty | Leaving the ring early or friendly fire costs $ |

**Payment terms:** full escrow up front, partial, or on completion only; refund rules on failure; poster approval or automatic payout. **Board:** everyone sees it, filterable, nearby first. **Service:** contracts service reads mission events from the bus (kills, damage, ring presence) and writes payouts to the value hot log; nothing on workers or conductor.
- **Radiation wheel (owner, 2026-12-10):** use the planetary plan: own type 100%, neighbouring types 33% worse, opposite type 66% worse. Opposite types are NOT neutral (the fleet doctrine's version is superseded). All three numbers are settings.

### 13g. Owner answers to the comprehension test (2026-12-10)
- **Crew:** only Medium (frigate) ships and larger have crew. Every ship can have AI modules. Crew need life support; AI modules do not. A fighter's stations are run by its pilot and AI modules.
- **Terms (fixed):**
  - **Contract:** a job with strangers.
  - **Mission:** you are under someone's control, or control others, with strangers.
  - **Fleet action:** with your clan.
  - **Mission ring:** the area you are responsible for.
  - **Area of operations:** where you are fighting.
  - **Tether** = leash. **Landing ring:** the descent guide only.
- **Energy:** one pool, stored in batteries, refilled by reactors; the shield draws on it; an empty shield alone does not crash the ship, an empty energy pool does. The hull is separate.
- **Crystallising:** the shield also covers the underside of a ship, so live ships with energy do not crystallise; wrecks and ships with no energy do.
- **Radiation effect:** a core outside its own type gets more energy drain, less weapon damage and lower shield efficiency (neighbour 33%, opposite 66%; all settings).
- **Contract events:** the contracts service reads kills, damage and ring presence from the recorded history, after the fact; it need not be immediate. No new work on the workers.
- **Money unit:** the **Amann**.
- **Delivery point:** an area, set in the contract (not a moving unit).
- **Several players:** a contract can let several players deliver or take part, if set that way; split per the contract.
- **Posting:** from anywhere; every contract has a deadline.
- **Size names:** naval classes, smallest to largest, as data: **Fighter, Corvette, Frigate, Destroyer, Cruiser, Battleship, Carrier, Dreadnought (Titan)**. Fighter and Corvette = small craft (no crew); Frigate and up = crewed. The dropship is a Frigate, treated as Cruiser size in the collision table for now.
- **Rook:** a fighter that can mine. **Seams:** the edges between radiation types. **Hive:** a carrier ship type.

### 13h. Owner answers to the second comprehension test (2026-12-10)
- **Steering and standing orders:** you give your own ship a direction; if the ship has a pilot, the pilot steers. Standing orders = the last order given.
- **Missions:** created by players with high leadership; their rank sets how many missions they can create and how many players they can hire. Fully described in the game tree's `MASTER_GAME_BIBLE_R13.md` (Command Rank, mission quotas, hires per mission, escrow, histories and reviews).
- **COP (contract operations area):** the name for a contract's area. "Zone" is used only for radiation.
- **Ground ships** live on the **Ground plane** (the lowest), not in Transition. (Overrides 13: big ground ships in Transition.)
- **Two shields:** a **damage shield** and a **crystal shield** (stops the ship crystallising). Open: what happens when the crystal shield module is destroyed.
- **Transition plane:** has the worst radiation effect; default -33% (a setting, for testing). Staying there needs a special shield or hull. Entering and leaving a plane takes time. Dropships punch straight through and must save energy to do it.
- **Air ships** take the biggest penalty in Transition, so they cannot camp ground ships from above.
- **Weather does not run out:** the Band Lab replenishes itself (very low pressure spawns new gas and a storm; measured steady near 74% gas over an hour). The rundown's "gas runs out" reading was wrong.
- **Contract defaults (owner asked Claude to choose):** first loop uses **Defend**; payment held in full up front; one taker; real-time deadline; automatic payout if the poster does not approve within a set time; all settings.

### 13i. Owner answers to the second sweep's conflicts (2026-12-11)
- **How you drop:** find a contract; the globe spins to focus on its area; it shows the orbital window and the ETA (the time before you would be stuck for 20 minutes); you click where you want to land; when you click Drop, the camera finds you descending through the crystal gateway, trying to stay inside the target rings.
- **Gateways control population:** more players, more gateways (gateway count is a setting).
- **Orbit:** menus only, for now.
- **Building ships:** only in orbit (no on-planet fleet-building mode).
- **Roster:** open roster (no closed Circular Drop lobby).
- **Weather:** one planetary simulation (not three tiers).

### 13j. First contract loop, settled (owner: "use your suggestions", 2026-12-11)
- **Pay:** the contracts service judges completion; the poster has a set time to approve; otherwise it pays automatically. Contract money lands in the taker's balance at once. Extraction settles cargo only, not contract pay. A taker who dies after completing is still paid.
- **Enemies:** anyone the poster marks hostile in the COP, plus the simple test bots.
- **Defend target:** a named ship or crystal claim inside the COP; a point with no health is defended by keeping enemies out of the ring.
- **Two times:** "accept by" (latest time to take the contract) and "hold for" (how long the job runs once started). The board warns when the job runs past the drop window.
- **First-loop defaults (decided, settings):** Defend; accept within 10 min; hold for 5 min; poster approval within 2 min; full refund on failure or if nobody accepts; one taker.
- **Rejection:** none in the first loop (auto-payout); later, a dispute goes to the tribunal.
- **Flow:** accept on the Contracts menu → globe focuses → pick a landing point inside or near the COP → Drop (greyed out while the window is closed).
- **Smaller fixes:** Corvette has a pilot like the Fighter; the starting kit includes a dropship; "incoming storms" means storms already visible, not a forecast; a shield has its own capacity and recharges from the energy pool; contract roles are "poster" and "taker"; the 1-second hold delays when new money can be spent; recharge tiers reworded; undefined terms added to the glossary.

### 13k. Owner decisions on the code reuse map (2026-12-11)
1. **Garage fit leaves the battle tick:** stats are frozen at launch. **Crew still earn XP**, but in the crew service, not on the workers.
2. **Health model approved for the simulation:** hull + damage shield + crystal shield + energy pool, replacing the single energy pool.
3. **Part damage:** applied to the parts inside ships, with each part's state (condition) tracked, by a **damage service**, not the workers. Workers report hits (impact point and direction); the damage service decides which parts are hit and their new state, then sends changed ship stats back as a change input. *Narrowed by 13o: only a breach (or boarders) sends work to the damage service; armour layers stay on the worker.*
4. **Planes in the simulation:** approved (Air, Transition, Ground), and players can toggle their views between planes.
5. **Missile lock mini-game:** moves out of the workers into its own service.
6. **Unused files deleted:** `circular/round.js` and `circular/cargo-service.js` (no code imported them; only old hash manifests named them). Recoverable from git history.

### 13l. Owner answers to the hand-off brief (2026-12-11)
1. Crash wait 3 ticks (default setting; about 225 ms at 75 ms ticks); plus **worker health indicators** (see 8).
2. After a crash: **snap** (MassDrift's one-tick flash).
3. Move-back needs 150 ticks and 1 minute up; a spare that takes over keeps the shards: **yes**.
4. Shard map stored in **JetStream** key-value.
5. Map version in the tick-start message: **yes** (one number added to the conductor's existing message; no new job).
6. Moving single ships between shards: risks explained to owner; for now only whole shards move. *Superseded in part by 13m.1: planned moves move single slots (a player's ships together); a single live ship still never moves on its own.*
7. Planned moves always load from the recovery stream: **yes**.
8. **Worker health watcher (owner idea):** its own service (not the conductor or coordinator). Reads every worker's tick timings and heartbeats, keeps a rolling baseline per worker, and flags workers that are constantly lagging or getting worse. Signals: time to send "done" (median and slow tail) vs its own baseline and vs other workers; trend over minutes; late or missed acks; memory growth; garbage-collection pauses; CPU; message backlog; error counts. Levels green / yellow / orange / red, shown in the Services table; it tells the coordinator, which decides drains to the warm spare. If all workers slow together, that is load: add a worker, do not drain. All thresholds are settings.

## 13m. Owner answers on the scalability review (2026-12-11)
1. **Small slots.** Players are hashed into many small fixed slots (count is a setting, default a few thousand); slots are grouped into shards, and moving a slot is the hand-off unit. A slot holds a player's ships AND everything they fired (shots, missiles, bursts), so a slot's load swells when its ships fire. Balancing uses each slot's measured tick time, not ship count; a heavy slot can move alone to a lighter worker. [OURS — gap-fill on MassDrift's shards]
2. *(Superseded by 13n.1.)* **Stream partitions (Claude's call, owner deferred).** Still ONE bus (NATS + JetStream); this is not a second bus. Each stream (raw inputs, inputs store, one-off commands, recovery, shard map, hot log) can be split into partitions by slot group on the same bus. Partition count is a setting, default 1, raised only when measurements show a stream leader is the limit.
3. *(Superseded by 13o "Tick gating": only workers, collision and visibility gate the tick.)* **Tick acks: MassDrift's way.** Every service acks each tick and the conductor waits for all of them; a worker that misses its ack has its shards reassigned. Handling for other stalled services is not described by MassDrift and stays an open gap to measure first (no own rule added yet).
4. *(Steps superseded by 13n.3.)* **Scale proof, stepping up from small:** virtual-player runs at 100, 250, 500, 1,000, 4,000, then 12,000 (the steps are a setting). The owner runs the long ones.
5. **Scenario walkthrough review requested:** trace real gameplay situations backwards through every service to check they work together (`docs/EGM_SCENARIO_WALKTHROUGH_2026-12-11.md`).

## 13n. Owner answers (2026-12-11, continued)
1. **Stream partitions follow MassDrift.** MassDrift uses one "raw inputs" stream and one "combat recovery" stream, with per-shard subjects so each worker receives only its own shard's inputs (MASSDRIFT_REFERENCE_ARCHITECTURE 2.10, 6.2, NATS 6:44-6:54). It never describes splitting a stream. So: one stream each, per-slot/shard subjects. The partition-count setting stays at 1 (= MassDrift) and is raised only if a measurement shows a stream leader is the limit. Supersedes 13m item 2's framing.
2. **Every service type sits behind a queue and reports health, like the workers** (extends 13m item 3; matches MassDrift's validators, which read a durable pull consumer and "if one fails to acknowledge, the message goes to another one", NATS 11:06). For every service type:
   - Requests wait in a queue in front of the type (JetStream durable consumer); copies of the type pull from it.
   - Every copy sends health reports (time per tick, queue depth, errors) to the health watcher.
   - Misses 1 tick: its work stays queued for it.
   - Misses a 2nd tick: its queued work is handed out to other copies of the same type.
   - Still silent after a set time: flagged; the coordinator restarts it or starts a replacement.
   - Any type nearing its load limit (queue depth, time per tick, CPU) triggers a request for another copy.
   - **Cascade limits:** max new copies per minute, max share of a type restarting at once, cool-down between actions, global copy cap, and a back-off when everything slows together (that is load: add copies, don't restart).
   - All thresholds (miss counts, timeouts, load limits, cascade limits) are settings. Workers keep MassDrift's shard reassignment.
3. **Scale test ladder starts small:** 5, 25, 50, 100, 250, 500, 1,000, 4,000, 12,000 (steps are a setting). Three behaviour modes per step: **static** (no commands), **scripted** (preloaded scripts the AI plays back), and **simple bots** (turn toward nearest target, fire, rescan).

## 13o. Owner answers on the scenario walkthrough (2026-12-11)
- **Journal = the log of everything.** It lags behind the game, reads the streams in order (slices, service events, hot log) and turns the oldest entries into a permanent log, indexed so it can be sorted by tick, player, ship, item, contract or area. Anything that is not timing-critical reads the journal (contracts, replays, anti-cheat, reports). Old entries go to the archiver. Three stores: recovery stream (last 8 slices, crash takeover, MassDrift), hot log (value, unique ids), journal (everything).
- **Clock:** the conductor's tick number IS the game clock. Every record carries the tick it belongs to plus a wall-clock time for people and monitoring. No service converts timestamps to ticks. Off-tick services stamp the latest tick they have seen plus their own sequence number.
- **Last good tick:** tick N is safe once the conductor has every tick-gated ack for N (MassDrift workers write the recovery stream as they publish, so all acks = all slices saved). The conductor puts "last good tick" in the next tick-start message; it is a by-product of acks it already collects, not a new job. Services that create anything (wrecks, crystals, cargo, captures, contract steps) and the journal act only on ticks at or before last good. [OURS — gap-fill]
- **Value ids from the item's life, not the tick** (e.g. "ship 812, death 1"), so a rewound and replayed event cannot create a second copy.
- **Item provenance in game:** every item records who made, bought, sold, looted or stole it. The item carries a short summary (creator, recent owners, counts); the full chain lives in the journal and is compressed (events not snapshots, older history archived).
- **Interior damage only on breach:** hits that do not breach the armour never touch interior systems. Armour can have several layers; losing the outer layer with an inner layer intact is no breach. Only a breach (or boarders) sends work to the damage service to check interior parts. Armour layers are hull state on the worker; the damage service handles parts only after a breach.
- **Tick gating, corrected to MassDrift** (replaces 13m item 3's "every service acks"): MassDrift's tick is gated by workers (apply, calculate, swap) and the collision and visibility pods (whole tick window). "Validators and gateways are outside the tick window" (MASSDRIFT_REFERENCE 3, TICK 17:15-18:04). So a tick = each tick-gated pod doing its one per-tick job for that tick. Everything else (validators, gateways, contracts, money, journal, helpers) works from its queue outside the tick and never makes the world wait. 13n item 2 (queues, health reports, hand-off after 2 misses, restart, scale-up, cascade limits) still applies to every service type.
- **Docked and boarding ships stay on their own workers.** A docked ship stores "attached to host X at offset and orientation"; its position is derived from the host's pose each tick by every worker and client, so it moves with the host with no lag. It keeps its own hull, energy and crew on its own worker. Needs a small attach rule in the worker simulation (owner-approved, CR 10).
- **No pause** in the MMO.

## 13p. Worker job vs helper services: change packets (owner discussion, 2026-12-11)
- **Tick maths:** 1000 / 75 = 13.3 ticks per second; 5 ticks = 375 ms. Tick length stays a setting.
- **What stays on the workers (MassDrift's combat job):** movement, firing, weapon cooldowns, ammo, projectiles and missiles in flight, hit claims, applying hits to hull, shields, energy and armour layers (breach detection). MassDrift's validators also pre-check "are they off cool down?", but the worker re-checks (NATS ~7:00). Fast per-shot counters (cooldown, ammo, weapon heat level) stay on the worker because firing needs them every tick.
- **Everything slower comes from helper services as change packets**, the same pattern MassDrift already uses for collision (pods compute impulses in the whole tick window, workers apply them in the next apply step) and for buffered cross-worker damage:
  - Services (crew, damage-after-breach, heat/power effects, radiation, garage stats, hangar, missile lock) publish change packets on the slot's change subject, each tagged with the tick it applies at and a unique id.
  - At the apply step of the next tick, each worker reads the packets for its slots and applies them in a fixed order (MassDrift's ordering rules: hit claims, then damage, then kills, then service changes), each exactly once.
  - No central collector (it would be a bottleneck); each service publishes per slot, each worker reads only its slots.
  - Examples: crew leaves a station -> crew service sends "station X empty" -> the weapon at that station stops next tick. A part overheats or is disabled -> "part Y offline". Delay is one or two ticks (75-150 ms).
- **Journal is not the feed for the simulation.** Services read live slices for timing-sensitive work and the journal for history (contracts, replays, career). Purchases, inventory and contracts are off-tick; a short delay is fine.
- **Collision and visibility (MassDrift):** they use the movement the workers share at the swap, compute during the whole next tick window (they have no apply step), and send results to the workers: collision impulses applied in the next apply step; visibility bitmaps that workers merge as partials.
- **Item provenance (already designed):** MASTER_GAME_BIBLE_R13 section 17 item 5 and its "multiple views of verified history" table: an authoritative ledger of making, ownership, trade, custody and significant events (including the owner's death), linked to career records and replays by common event ids. Visibility of past custody (e.g. contraband) is an open question in that section. Carry this into the journal and value services unchanged.
- **Ammo (owner question, 2026-12-11):** the worker that owns a ship keeps that ship's ammo count, like its cooldowns, for every ship in its slots. There is no separate ammo service: checking ammo before each shot must be instant and per-tick, and a bus round trip per shot would add a tick of delay and a message per shot. Helpers only change ammo through change packets for slow events: resupply ("add 200 rounds"), switching ammo type, a magazine destroyed after a breach ("magazine offline"). The count travels with the slot in the slice and recovery stream when the slot moves to another worker, and reaches the player's screen through the slice and gateway.
- **Item history visibility (owner, 2026-12-11; answers MASTER_GAME_BIBLE_R13 s17 open question):** how much of an item's past a buyer can see depends on their skill or technology. Players (or crew) can specialise in it as a side path to see further back, and can sell that as a paid service (appraisal) to others. The same applies to seeing a player's associations. Depth levels, skill thresholds, tech items and prices are data/settings. Runs as a provenance/appraisal service reading the journal; nothing on the workers.
- **Validator fire pre-check (owner, 2026-12-11):** the validator's first-pass checks (e.g. "is the weapon off cooldown, is there ammo") are a configurable list. They read the latest slice, which can be a tick old, so they only filter obvious junk; the owning worker re-checks and has the final say, as in MassDrift.

## 13q. Owner: "use your suggestions" (2026-12-11)
All remaining suggested answers in `EGM_SCENARIO_WALKTHROUGH_2026-12-11.md` (D1.1-D7.6) and the recommended fixes in `EGM_SCALABILITY_REVIEW_2026-12-11.md` are accepted, except where sections 13m-13p already decided otherwise:
- D1.1 combat history service -> it is the journal (13o).
- D3.3 which services gate the tick -> MassDrift: workers, collision and visibility only (13o).
- D5.1 docked ships to the host's worker -> no; attached ships derive position from the host (13o).
- D4.5 planet-wide pause -> no pause (13o).
- Stream partitions -> MassDrift's single streams with per-slot subjects, partition setting default 1 (13n).
- Shards -> many small slots including fired projectiles (13m).

## 13r. Owner answers on the plan-docs update (2026-12-11)
1. **Standby conductor:** yes. A standby conductor waits; a small supervisor restarts the conductor or promotes the standby, and play resumes from the last good tick.
2. **"Gateways control population" means the in-game drop gates**, not the network gateways: the planetary orbital crystal gateway players drop through. When drop traffic needs it, an extra gate (n+1) opens to spread players out; gate count and the open/close thresholds are settings, run by the sortie/orbital-window service. To avoid confusion, docs call the network kind "connection gateways" and the in-game kind "drop gates".
3. **"Everything swappable"** means parts inside ships (data-driven, swappable) and ships within slots/shards/workers (movable). NATS stays the bus. The whole architecture stays scalable and modular, with as little hard-coding as possible.
4. **Lease-based collision and visibility work:** yes. As in MassDrift, broken things are restarted and every service is scalable.
5. **Orphaned shard:** the coordinator flags it and starts a new worker; no new conductor job.
6. **Slots are not pre-allocated.** A slot is only a label on a player; nothing is reserved. Its data grows and shrinks as its ships fire, launch and die. When a worker nears its headroom limit (tick time, memory, queue depth; all settings), it reports through the health watcher, the coordinator starts another worker and moves some slots to it (13n item 2 scale-up, with cascade limits).
   **Recovery data:** keep MassDrift's one recovery stream with the last 8 slices per worker, but label each slot's part of the slice with its own subject, so a worker taking over a shard or slot reads only that part. Same stream, finer labels; not a new store.
