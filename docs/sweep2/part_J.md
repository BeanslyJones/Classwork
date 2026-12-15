> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Sweep 2, part J: game-concept check against the design rundown

Checked against `docs/GAME_DESIGN_RUNDOWN.md` (reflects owner decisions to 2026-12-10) and the owner answers in `docs/WORK_ORDER_TARGET_ARCHITECTURE.md` sections 13e to 13h, which win over the rundown where they differ.

Source folder: `mini_mmo/Amann_Mini_MMO_V1/docs/` (and `egm-notes/` for the EGM review).

Status key: IN RUNDOWN, CONFLICT, MISSING, SUPERSEDED. Pure server and networking detail and build history are skipped unless they state an owner rule.

## 1. ORBITAL_DROP_REDESIGN_AND_MODULAR_SERVICES.md

| Item | Status | Source file and section | Note |
| :--- | :--- | :--- | :--- |
| Orbital drop heist mission, named "ORBITAL DROP / CRYSTAL HEIST", launched from the title screen or from a DROP action in battle | MISSING | ORBITAL_DROP, "Real, implemented local workflow" (intro) | Rundown has a drop from orbit but no heist mission type. Built as a local, single-player mission state machine, not yet shared with other players. |
| Cargo bay packing: a 10 x 7 grid of multi-cell pieces (fighter, miner, support, supply). R rotates; Remove mode removes a whole item. A hold is valid only if its shape fits the bay and it is within the tonnage limit. A full hold stops further collection. | MISSING | ORBITAL_DROP, item 2 and item 5 | Rundown has a tile-grid puzzle for ship parts (section 4), not a cargo hold. The bay size (10 x 7) and tonnage rule are not in the rundown. |
| Starting loadout: one fighter, one miner, one energy pack | MISSING | ORBITAL_DROP, item 2 | Build-start detail for the heist. Low priority. |
| Orbital navigation: a rotating globe shows the target and the orbiting dropship. The player clicks the planet to pick a destination. Orbit and planet turn independently. | MISSING | ORBITAL_DROP, item 3 | Rundown section 3 describes the gateway and landing ring, but not the click-to-pick-destination step. |
| Drop window: launch is blocked unless the target is inside a window of plus or minus 0.26 rad of the gateway's line | MISSING | ORBITAL_DROP, item 3 | The window idea (open, closing, closed) is in rundown section 3 (IN RUNDOWN). The 0.26 rad gate value and the launch block are not. |
| Time-warp to the window, for quick testing | MISSING | ORBITAL_DROP, item 3 | Testing aid only. Low priority; may be left out of the design. |
| Atmospheric entry: the player steers left and right (A/D, arrow keys or a slider) against turbulence. Fuel burns each tick. Heavier hulls have less steering authority. The descent passes upper atmosphere, then cloud turbulence, then low airspace. | MISSING | ORBITAL_DROP, item 4 | Rundown section 3 says dropships "descend against wind, land softly", but has no steering rule, no per-tick fuel burn, no hull-weight effect and no altitude bands. Owner said this descent flow is believed built and must be checked against the code (WO 13c). |
| Surface heist: crystal deposits to mine, carry mass and space, fuel, growing attacker pressure over time, and dropship hull | MISSING | ORBITAL_DROP, item 5 | Rundown covers crystal, but not an attacker pressure that grows during the mission. |
| Ascent: costs energy and leaves the dropship vulnerable. Ships and cargo come back only if the carrier survives. | MISSING | ORBITAL_DROP, item 6 | Rundown section 3 has "climb back with cargo before energy runs out" but not the rule that a lost carrier loses its ships and cargo. |
| If the dropship is lost, a local rescue contract is drafted | MISSING | ORBITAL_DROP, item 6 | Rundown section 9 lists "rescue alerts" as an idea not designed. The drafting rule is not in the rundown. |
| Rescue board: sealed (blind) bidding by rescuers | MISSING | ORBITAL_DROP, "Explicit feature boundaries", bullet 4 | Rundown has no bidding rule. Rescue payments and REP are not yet connected in the prototype. |
| Surface collision and crystallisation: anything touching the surface turns to crystal | IN RUNDOWN | ORBITAL_DROP, "Explicit feature boundaries", bullet 5 | Matches rundown section 3 ("Everything without energy crystallises"). |
| Mission begins in orbit, not mid-drop | IN RUNDOWN | ORBITAL_DROP, intro | Matches rundown section 1 core loop (Orbit, Drop, Planet, Climb back). |
| Combat HUD: selected ship's stats and weapon details, plus a small class-selection dock (hidden in Fleet, Carrier, stress and narrow screens) | MISSING | ORBITAL_DROP, "Other integration changes" | UI detail. Rundown has no HUD design. Low priority. |

Counts for this section: IN RUNDOWN 2, CONFLICT 0, MISSING 12, SUPERSEDED 0.

## 2. CONTINUOUS_SALVAGE_FLEET_BUILDER_AND_PHONE.md

| Item | Status | Source file and section | Note |
| :--- | :--- | :--- | :--- |
| Modular ship builder: ships are assembled by attaching blocks to sockets (18 block types, five presets, socket categories). An attach is rejected when the socket category does not match. | CONFLICT | CONTINUOUS_SALVAGE, "Implemented", bullet 1 | Rundown section 4 (decided text) says parts have real shapes on a square tile grid, and neighbour rules give pros and cons. A socket-and-attachment tree is a different build model. The source is undated; the rundown is the owner's latest word, so the tile grid stands until the owner rules otherwise. |
| Each socket has a subtree mass limit. Detaching a block also detaches everything hanging below it. | MISSING | CONTINUOUS_SALVAGE, "Implemented", bullet 1 | Rundown has "the hull is a budget" (section 4) but no per-branch mass limit and no detach cascade. |
| A capital dropship carries up to 4 smaller craft in its hold | MISSING | CONTINUOUS_SALVAGE, "Implemented", bullet 1 | Rundown section 12, item 10 leaves carry capacity per class open. 4 is a candidate number from this prototype, for the owner to choose. |
| Salvage craft: cutter (flying passes that shave fragments), hauler (grabs larger chunks), deployable mining drone (returns cargo after a moving pass) | MISSING | CONTINUOUS_SALVAGE, "Implemented", bullet 3 | Rundown section 9 covers wreck loot and Rooks cutting crystal, but not moving-pass salvage or these craft roles. |
| Salvage craft have a battery and a load limit. Cargo is extracted or, if the craft cannot get out, the craft is stranded. | MISSING | CONTINUOUS_SALVAGE, "Implemented", bullet 3 | Rundown has energy (section 4) and cargo drop on death (section 9), but no load limit for salvage and no "stranded" result. |
| No-stop rule: a salvage craft that stops on the surface turns to crystal | CONFLICT | CONTINUOUS_SALVAGE, "Implemented", bullet 3 | Rundown section 3 says a ship with energy does not crystallise, because its shield covers the underside. This rule, as worded, would crystallise a stopped craft that still has energy. The owner must confirm which applies. |
| Four-craft bay: craft embark and disembark. Ship-to-ship hangar fitting. | MISSING | CONTINUOUS_SALVAGE, "Proposed, NOT yet connected" | Rundown section 4 has a hangar zone idea (ship zones, not designed) but no embark or disembark rules. |
| Scale-specific load ratings and collision volumes for ships. Initial mass rules are a structural model, not final physics. | MISSING | CONTINUOUS_SALVAGE, "Proposed, NOT yet connected", bullet 2 | Rundown section 12, items 10 and 14 leave class sizes and tile size open. It has no load ratings or mass rules. |

Counts for this section: IN RUNDOWN 0, CONFLICT 2, MISSING 6, SUPERSEDED 0.

## 3. MINI_MMO_V1_2026-11-29.md

| Item | Status | Source file and section | Note |
| :--- | :--- | :--- | :--- |
| Seven-page orbital launcher: Home, Hangar, Market, Manifest, Contracts, Fleet, Descent. The game server becomes a small persistent MMO environment. | MISSING | MINI_MMO_V1, "Owner-approved direction" | Rundown covers market, garage (named Hangar here), contracts, fleet and drop, but not a Manifest page or this set of pages. The source is dated 2026-11-29, older than the rundown. |
| Fleet-owned ships require a configured minimum fleet rank | MISSING | MINI_MMO_V1, "Owner-approved direction" | Rundown has no rank rule for fleet-owned ships. See the next row for the related REP and rank conflict. |
| Command gate: fleet rank (this source) vs REP (rundown) | CONFLICT | MINI_MMO_V1, "Owner-approved direction"; rundown section 9 | Rundown section 9 says commanding needs enough REP. WO 13h (2026-12-10, newer than this source) sets mission quotas by Command Rank from leadership. The rundown's REP sentence should be reworded to use rank. |
| Taxes on player or fleet income, as a future service | MISSING | MINI_MMO_V1, "Owner-approved direction" | Named as a future service requirement only. No tax rule in the rundown. Owner has not ruled on rates or what is taxed. |
| Faction technology, as a future service | MISSING | MINI_MMO_V1, "Owner-approved direction" | Named as a future requirement only. Not in the rundown. |
| Honor bids, as a future service | MISSING | MINI_MMO_V1, "Owner-approved direction" | Named as a future requirement only. Not in the rundown. |
| Ancient crystal missions, as a future service | MISSING | MINI_MMO_V1, "Owner-approved direction" | Named as a future requirement only. Not in the rundown. |
| Player and fleet storage, as a future service | MISSING | MINI_MMO_V1, "Owner-approved direction" | Rundown has item history (section 9) but no storage rule for players or fleets. |
| Carrier bay: the owner can open and close the bay. Authorised inbound Rooks of that carrier dock at the rear bay on approach, with a relative-velocity check and protection for outgoing ships. An enemy ship cannot dock. | MISSING | MINI_MMO_V1, "Implemented in this build", sortie.js bullet | Rundown has Rooks unloading only at a mining bay (section 9), but no carrier bay, bay open or close, or rear-bay docking. |
| Cross-pilot docking, fleet contracts and dynamic docking grants | MISSING | MINI_MMO_V1, "Implemented in this build", sortie.js bullet | Named as not implemented. The rundown has no rule for one pilot docking another pilot's ship. Owner has not ruled. |
| Re-drop: an extracted carrier can descend again through an open window. Same world and IDs. Energy is not refilled. Destroyed ships are not respawned. Surviving craft and cargo are kept. Market listings in a hold block the re-drop until cancelled or sold. | MISSING | MINI_MMO_V1, "Implemented in this build", bullet 10 | Rundown section 1 loop goes back through the station, and section 4 says carriers and recharge bays can refill energy. The rule that re-drop does not refill energy is not in the rundown. Owner should confirm whether it applies to re-drop from orbit without a station visit. |
| Deployment HUD: a compact bottom strip for the selected ship, showing carrier bay state, aboard count, energy, cargo, ascent and window, self-destruct and ship selection. No large market or manifest panel over combat. | MISSING | MINI_MMO_V1, "Implemented in this build", bullet 8 | Rundown has no HUD design. Low priority. |
| Self-destruct command for a ship | MISSING | MINI_MMO_V1, "Implemented in this build", bullet 8; deployment-hud.js | Not in the rundown. Owner has not ruled on when or how it works. |
| A selected Rook has its own cargo and mining state | IN RUNDOWN | MINI_MMO_V1, "Implemented in this build", bullet 8 | Matches rundown section 4 (Rook is a Fighter that can mine) and section 3 (Rooks cut crystals into the hold). |
| A test economy stays at fixed prices | MISSING | MINI_MMO_V1, "Compatibility and rollout" | Test setting only. Rundown section 12, item 30 leaves price rules for repair, recharge and a station shop open. |
| A fleet that is fully killed has no ships left until acquisition or repair services exist | MISSING | MINI_MMO_V1, "Compatibility and rollout" | Rundown has repair (section 6) and a station market (section 9), but no rule for a wiped-out fleet. Related to rundown section 12, item 32 (replacement ships, unknown status). |
| Fixed roster: after the first all-ready gate, no new players can join. A player recovers their seat with the same browser profile. | CONFLICT | MINI_MMO_V1, "Implemented in this build", bullet 11 | Rundown section 10 and WO 13 (open roster is the plan) say players join and leave at any time with no fixed seats. The fixed roster is a limit of this test build. The rundown and WO 13 win. |

Counts for this section: IN RUNDOWN 1, CONFLICT 2, MISSING 14, SUPERSEDED 0.

## 4. GEOGRAPHIC_WEATHER.md

| Item | Status | Source file and section | Note |
| :--- | :--- | :--- | :--- |
| Weather runs in three tiers: one planetary process (circulation, season, pressure, storm fronts), one regional coordinator for a coarse grid, and local tile workers for fine tiles near ships | CONFLICT | GEOGRAPHIC_WEATHER, "Weather ownership and recovery"; "R5 layer mapping" | Rundown section 3 says the server runs one weather simulation per planet, as its own service, on a slow clock. The three-tier split is a different design. The source is undated. The rundown is the owner's latest word; the owner must confirm the three-tier design. |
| Update cadences: planetary circulation every 5000 ms; regional weather default 750 ms (range 350 to 4000 ms); local tiles default 350 ms (range 16 to 4000 ms, adjustable live by the host) | MISSING | GEOGRAPHIC_WEATHER, "R5 layer mapping" and "Settings" | Rundown says only "a slow clock" and "a spot holds its radiation for about ten minutes". The combat tick of 75 ms is in the rundown. |
| Season: the planetary tier advances a season as well as circulation and pressure | MISSING | GEOGRAPHIC_WEATHER, "Weather ownership and recovery", bullet 2 | Rundown has no seasons. The owner has not ruled on whether seasons exist in the game or are only a driver. |
| Coarse grid: 48 by 24 longitude-by-latitude tiles, split into 2 by 2 geographic regions. Local tiles use a shared 3 by 3 lattice per tile. | MISSING | GEOGRAPHIC_WEATHER, "Settings and diagnostics" and "R5" | Rundown section 12, item 1 gives the rad-map cell as about 1.2 km. No tile counts or lattice are in the rundown. |
| Regions stay whole. The regional coordinator gives the largest active regions first to the least-loaded worker, and a region moves as a whole when its worker changes. | MISSING | GEOGRAPHIC_WEATHER, "Run locally" | Rundown section 11 says shards are grouped by player and move at tick boundaries. Weather regions are not in the rundown. |
| Weather keeps running while combat is paused. An unattended skirmish uses coarse weather only. | MISSING | GEOGRAPHIC_WEATHER, "Weather ownership and recovery", bullet 2 | Rundown section 3 has weather on a slow clock, with no rule about pause or unattended play. |
| Weather influences ship speed, combat targeting range, lock quality, energy use, and the launch and impact of weapons. Only the strongest applicable directional crossing applies, and it is used once. | MISSING | GEOGRAPHIC_WEATHER, "Weather ownership and recovery", bullet 6 | Rundown section 3 gives radiation effects as energy drain, weapon damage and shield efficiency only. Speed, targeting range, lock quality and launch or impact modifiers are not in the rundown. |
| Significant combat detonations push the weather. A detonation gives a bounded environmental impulse. Large accumulated effects change regional pressure and can feed back to the planetary tier. Effects decay. | MISSING | GEOGRAPHIC_WEATHER, "Weather ownership and recovery", bullet 5 | Rundown section 3 says weather is emergent and checked when it changes. It does not say combat changes the weather. Owner has not ruled. |
| A successful salvage cut can disturb the local weather | MISSING | GEOGRAPHIC_WEATHER, "Weather ownership and recovery", bullet 7 | Not in the rundown. Owner has not ruled. |
| Scanner range and resolution depend on the radiation crossed | IN RUNDOWN | GEOGRAPHIC_WEATHER, "Weather ownership and recovery", bullet 7 | Matches rundown section 8 (detail depends on sensor, distance and radiation crossed). |
| Cutter battery cost depends on the weather at the cut site. With no weather sample, the lab uses the selected zone. | MISSING | GEOGRAPHIC_WEATHER, "Weather ownership and recovery", bullet 7 | Rundown has no battery cost for salvage cutting. |
| Interest tiles: a buffer of 0 to 2 tiles (default 1) around each ship and its predicted position, predicted up to 750 ms ahead | MISSING | GEOGRAPHIC_WEATHER, "Settings" and "Weather ownership", bullet 3 | Rundown has weather "checked only when it changes under a ship" (IN RUNDOWN, section 3). The buffer and prediction are build detail, but the owner may want to set them. |
| The flat battle arena maps onto a longitude and latitude domain: longitude wraps, latitude reflects over the poles, and the global width is twice the weather-world height. Combat has no interactive globe view or zoom into geographic sectors. | MISSING | GEOGRAPHIC_WEATHER, "The globe is a mathematical..." (last section) | Rundown section 3 describes a 1,000 mile planet and the orbital globe. It has no rule for how a battle arena maps onto the planet. |

Counts for this section: IN RUNDOWN 1, CONFLICT 1, MISSING 11, SUPERSEDED 0.

## 5. ARCHITECTURE_DECISIONS.md

Most of this file is NATS and rendering build history, which is skipped. Only the tick cadence and the MassDrift reference carry game rules.

| Item | Status | Source file and section | Note |
| :--- | :--- | :--- | :--- |
| Deterministic 30 Hz simulation (about 33 ms per step) | CONFLICT | ARCHITECTURE_DECISIONS, "AD-002" | Rundown section 11 and WO 13 (2026-12-10) set the tick at 75 ms. This source keeps a 30 Hz simulation step. The owner's 75 ms ruling is the newer word; the owner should confirm whether a separate 30 Hz step is kept. |
| MassDrift's 400 ms multi-shard tick is not to be used as Amann Assault's simulation cadence | IN RUNDOWN | ARCHITECTURE_DECISIONS, "Visual shader experiment", MassDrift reference bullet | Consistent with rundown section 11 (75 ms tick, MassDrift layout copied). |
| Two-phase Apply and Calculate workers, with a NATS tick barrier | IN RUNDOWN | ARCHITECTURE_DECISIONS, "Visual shader experiment", MassDrift reference bullet | Matches rundown section 11: each tick a worker applies inputs, calculates, then swaps slices. |

Counts for this section: IN RUNDOWN 2, CONFLICT 1, MISSING 0, SUPERSEDED 0.

## 6. CIRCULAR_MINING_CONTRACT.md

| Item | Status | Source file and section | Note |
| :--- | :--- | :--- | :--- |
| Rook mining beam: on by default on Rooks, can be switched off. It checks the ship's position and heading after movement, then picks the nearest live crystal in its cone (ties broken by ID). Nonfatal fire does not stop it. Dead or aboard ships cannot mine. | MISSING | CIRCULAR_MINING, "Beam behavior and fixture values" | Rundown section 4 says a Rook is a Fighter that can mine, and section 3 says crystals are gathered only on the ground. The beam cone and targeting rule are not in the rundown. |
| Beam test values (not balance decisions): range 220 units; cone half-angle 0.65 rad; mining rate 16 minerals per second at the centre, falling in a straight line to 25% at the cone edge. Fractional work carries in the checkpoint and is cleared when the target changes. | MISSING | CIRCULAR_MINING, "Beam behavior and fixture values" | Rundown section 1 says one game unit is one metre, so 220 units is 220 m. No rate or cone values are in the rundown. Source calls these test values only. |
| Hold capacity: Rook 60 minerals; dropship test capacity 240 | MISSING | CIRCULAR_MINING, "Beam behavior and fixture values", bullet 3 | Rundown gives no hold sizes. Section 12, item 10 leaves carry capacity per class open. Source calls these test values. |
| Wreck crystal yield: wreck minerals = the ship's existing cargo + floor(hull material value / 2). Test material values: Rook 100, dropship 400. The 50% conversion applies once only. | MISSING | CIRCULAR_MINING, "Deploy and loss transactions", paragraph 2 | Rundown section 3 and section 9 say wrecks turn to crystal and cargo drops, but give no yield formula. |
| A destroyed ship's hold empties into one wreck crystal when the ship crystallises | IN RUNDOWN | CIRCULAR_MINING, "Deploy and loss transactions", paragraph 2 | Matches rundown section 3 (a destroyed ship falls for a few seconds, then crystallises; anyone can mine the result) and section 9 (ships drop their cargo). |
| Passengers still aboard a carrier when it is lost convert to crystal separately, once they finish crystallising | MISSING | CIRCULAR_MINING, "Deploy and loss transactions", paragraph 2 | Rundown section 6 says dead crew stay dead unless there is a respawn chamber. It does not say crew become crystal. |
| Cargo has two states: aboard and surface. Deploying moves a hold from aboard to surface and creates no minerals. | MISSING | CIRCULAR_MINING, "Deploy and loss transactions", paragraph 1 | Rundown says cargo is carried and climbed back with, but has no aboard or surface state. |
| Minerals are not spendable until they are extracted to orbit | MISSING | CIRCULAR_MINING, "No extraction or orbit" | Rundown section 1 has the climb back to sell, but does not say ground minerals are unusable until they reach orbit. |
| Contested stock: the cargo service serves requests in one order (ID order at equal time). Each grant is capped by available stock and remaining hold space. A full hold stops mining. | MISSING | CIRCULAR_MINING, "Beam behavior" and "Cargo serializes contested requests" | Rundown has crystal supply and anti-farming caps (section 12, item 3) but no contest or full-hold rule. |

Counts for this section: IN RUNDOWN 1, CONFLICT 0, MISSING 8, SUPERSEDED 0.

## 7. CIRCULAR_EXTRACTION_CONTRACT.md

| Item | Status | Source file and section | Note |
| :--- | :--- | :--- | :--- |
| Docking: a Rook must be alive and within 85 world units of its own alive carrier, which must still be in surface phase. The same pilot must own both. | MISSING | CIRCULAR_EXTRACTION, "Physical lifecycle", paragraph 1 | Rundown section 3 has dropships taking small craft down and back, but no docking range or ownership rule. |
| Craft that dock stay aboard the carrier and are not unloaded automatically | IN RUNDOWN | CIRCULAR_EXTRACTION, "Physical lifecycle", paragraph 1 | Rundown section 3 says dropships "deploy small craft, load them back and climb to orbit". The rule that they stay aboard until explicitly unloaded is not stated. Treat as in the rundown, with the detail still open. |
| Carrier loss destroys craft aboard as well as craft not yet released | MISSING | CIRCULAR_EXTRACTION, "Physical lifecycle", paragraph 1 | Rundown has no rule on what is lost with a carrier. |
| Ascent is a 12 simulation-second abstract test transition. The carrier stays vulnerable on surface movement during it. Abort returns to the surface. Closing the window during ascent also returns to the surface, with no orbital transfer. | MISSING | CIRCULAR_EXTRACTION, "Physical lifecycle", paragraph 2 and "The window" | Rundown section 3 has the climb back, but not the vulnerability, the abort, or the return rule. 12 s is a test value, not a balance decision. |
| Drop window: open for 1,200 simulation seconds, then closed for 1,200, starting open. Pausing the game freezes it. | MISSING | CIRCULAR_EXTRACTION, "Physical lifecycle", paragraph 3 | Rundown section 3 has the open, closing and closed phases (IN RUNDOWN), but gives no durations. Test values. |
| Arriving phase: after the window, the carrier becomes "arriving" and stays alive. Remote hits and passenger losses from the tick before are resolved first. Only a surviving carrier becomes "extracted". | MISSING | CIRCULAR_EXTRACTION, "Physical lifecycle", paragraph 3 | Rundown has no rule for fatal hits at the last tick. |
| Extraction set: only the carrier, its remaining launch queue and the craft docked to it come up. Craft left on the surface keep playing. | MISSING | CIRCULAR_EXTRACTION, "Physical lifecycle", paragraph 4 | Rundown section 3 says players left on the ground "must then call in supplies". See the conflict row below. |
| Players left on the ground: the source says they keep playing; the rundown says they must call in supplies | CONFLICT | CIRCULAR_EXTRACTION, "Physical lifecycle", paragraph 4; GAME_DESIGN_RUNDOWN section 3 | The rundown implies a left-behind player needs help to recover. The source says left-behind ships simply continue. The owner must say which applies. |
| Extracted craft cannot abort back to the surface or re-enter the round. Pilot controls cannot run them. | MISSING | CIRCULAR_EXTRACTION, "Physical lifecycle", paragraph 4 | Rundown is silent on re-entry. MINI_MMO_V1 (2026-11-29) later allows re-drop from an extracted carrier in an open window, so this no-re-entry rule is out of date. It is not a WO 13e to 13h ruling. |
| Each pilot's orbital station holds up to 120 minerals. Holds are finite. Arrival does not empty holds. Unload moves only up to the station's free capacity; the rest stays aboard. | MISSING | CIRCULAR_EXTRACTION, "Orbital economy", paragraph 1 | Rundown section 9 has selling at stations, but no station capacity or unload limit. 120 is a test value. |
| Test sale price: one credit per mineral, whether aboard or stored | MISSING | CIRCULAR_EXTRACTION, "Orbital economy" and header bullet 4 | Test value only. Rundown section 12, item 30 leaves price rules open. |
| Orbital unload and sell: at an orbital station, a player unloads cargo from the hold and sells it for Amann | IN RUNDOWN | CIRCULAR_EXTRACTION, "Orbital economy" | Matches rundown section 1 (sell at the orbital station) and section 9 (buying, selling and trading happen at stations). |

Counts for this section: IN RUNDOWN 2, CONFLICT 1, MISSING 9, SUPERSEDED 0.

## 8. CIRCULAR_DEPLOYMENT_CONTRACT.md

| Item | Status | Source file and section | Note |
| :--- | :--- | :--- | :--- |
| Each pilot's dropship carries three Rooks by default in the lobby. The engineering fixture accepts 1 to 8 Rooks per pilot. | MISSING | CIRCULAR_DEPLOYMENT, "Configuration and ownership" | Rundown section 12, item 10 leaves carry capacity per class open. Three is the test default, not a decision. |
| Sequential release: each craft leaves only after the previous live craft clears the hull-plus-ship radius. No fixed delay. | MISSING | CIRCULAR_DEPLOYMENT, "Physical lifecycle and ordering", paragraph after step 6 | Rundown section 3 says dropships "deploy small craft" but gives no release order or clearance rule. |
| Timed release: the same clearance condition, plus at least 60 simulation seconds between release starts. The first release is at tick 0 in both modes. A pause freezes the release clock. | MISSING | CIRCULAR_DEPLOYMENT, "Physical lifecycle and ordering", paragraph after step 6 | Rundown has no release timing. 60 s is a test value. |
| A released craft appears at the rear opening inside the hull, facing outward, with no spawn immunity timer | MISSING | CIRCULAR_DEPLOYMENT, "Physical lifecycle and ordering", step 3 | Rundown has no release position or spawn protection. |
| Craft aboard a carrier are not separate targets. They follow the carrier and are hidden until released. | MISSING | CIRCULAR_DEPLOYMENT, "Physical lifecycle and ordering", paragraph 1 | Rundown section 3 and 4 do not say whether craft inside a dropship can be hit. Owner has not ruled. |
| Carrier death kills every craft still aboard. Craft already released survive the carrier's loss unless damaged on their own. | MISSING | CIRCULAR_DEPLOYMENT, "Physical lifecycle and ordering", step 5 | Same concept as the carrier-loss row in CIRCULAR_EXTRACTION (section 7 above). Rundown has no rule. |
| Self-destruct: a player selects an available ship and confirms it. Craft aboard it are destroyed at the same committed boundary. | MISSING | CIRCULAR_DEPLOYMENT, "Physical lifecycle and ordering", paragraph 3 | Rundown has no self-destruct. Owner has not ruled whether it exists in the final game. |
| Normal descent: the source's remaining gates list normal descent as still open. The owner believes descent is already built (WO 13c). | CONFLICT | CIRCULAR_DEPLOYMENT, "Acceptance and remaining gates"; GAME_DESIGN_RUNDOWN section 3; WO 13c | The source (2026-11-27) says normal descent is not done. The owner's 2026-12-10 answer says it is built and must be checked in the code. The owner's answer is newer, but the check is still needed. |

Counts for this section: IN RUNDOWN 0, CONFLICT 1, MISSING 7, SUPERSEDED 0.

## 9. TWO_WORKER_GAME_AND_AI_TOGGLE.md

| Item | Status | Source file and section | Note |
| :--- | :--- | :--- | :--- |
| Ship AI toggle ("Ship AI enabled" in the Simulation settings). Off by default. Changing it changes the server simulation and reaches every connected screen. | MISSING | TWO_WORKER_GAME_AND_AI_TOGGLE, "Launch choices", bullet 1 | Rundown section 10 covers AI stand-in players for testing, and section 6 covers AI modules for crew stations. Neither gives a switch or a default. |
| With AI off, these still run: player commands, momentum and steering physics, projectiles, weapons fired by explicit player actions, damage and hazards. These are off: automated steering decisions, auto-gunnery and auto missile fire. | MISSING | TWO_WORKER_GAME_AND_AI_TOGGLE, "Launch choices", bullet 1 | Rundown section 6 and WO 13c say AI modules can man gunner stations, so auto-gunnery is an AI-module job in the design. The rundown does not say what automatic fire is outside AI. Owner to confirm. |
| Simulated time: the conductor ticks every 75 ms (13.3 Hz) but the simulation step (dt) is 30 Hz, so at speed 1 simulated time runs slower than real time | CONFLICT | TWO_WORKER_GAME_AND_AI_TOGGLE, "Correctness and architectural restrictions", bullet 1 | Rundown section 11 says the conductor starts each 75 ms tick, "one simulation step". The source separates the tick from a 30 Hz step. WO 13 (newer) keeps the tick at 75 ms. The owner must say whether a tick is one simulation step. |
| Experimental same-world path: a conductor starts two simulation workers. Each tick the workers apply the previous tick's cross-shard damage and the collected commands, wait for both to acknowledge, then calculate. The conductor merges their ship state. | IN RUNDOWN | TWO_WORKER_GAME_AND_AI_TOGGLE, "Launch choices", bullet 2 | Matches rundown section 11 (conductor, workers apply then calculate, shards grouped by player). |

Counts for this section: IN RUNDOWN 1, CONFLICT 1, MISSING 2, SUPERSEDED 0.

## 10. MASSDRIFT_NO_AUTONOMY.md

No game rules in this file. It describes a benchmark harness that turns off automatic targeting, firing, drift, obstacle avoidance and arena-edge steering for 1,000 test ships. It also records that player-command routing is not yet built for the experimental benchmark. That is build status, so it is skipped.

Counts for this section: IN RUNDOWN 0, CONFLICT 0, MISSING 0, SUPERSEDED 0.

## 11. GRAPHICS_PASS_GAS_AND_GPU_FX.md

| Item | Status | Source file and section | Note |
| :--- | :--- | :--- | :--- |
| Mine-layer ship (named as a concept, not implemented in this pass) | MISSING | GRAPHICS_PASS, "Scope and compatibility" | Rundown has mining craft (Rooks, section 4) and mining on the ground (section 3), but no mine-layer ship type. Owner has not ruled. |
| Ships drawn as LEGO-style modular silhouettes, kept from the earlier pass | MISSING | GRAPHICS_PASS, "Scope and compatibility" | Rundown section 4 says parts have real shapes on a square tile grid, which fits blocks, but the visual style is not stated. Owner to confirm if it is a rule. |
| Gas veil over ships: a translucent layer of the four weather gases above ships and bullets, at half resolution. Default opacity 16%, adjustable 0 to 40%. | MISSING | GRAPHICS_PASS, "Implemented", item 3 | Rundown has no visual gas layer. The default conflicts between sources: GEOGRAPHIC_WEATHER gives a default of 6% ("Gas tint over ships"); this file gives 16%. The owner should set one value. |
| Weather is four gases that flow, rub and mix in bands, with gas never resupplied (later: it replenishes itself) | IN RUNDOWN | GRAPHICS_PASS, "Implemented", item 3 | Matches rundown section 3 (Band Lab, four gases) and WO 13h (the Band Lab replenishes itself). |

Counts for this section: IN RUNDOWN 1, CONFLICT 0, MISSING 3, SUPERSEDED 0.

## 12. Amann_Assault_EGM_Review_2026-11-26.md (egm-notes, 1,530 lines, read in chunks)

The review cites line numbers in a "numbered review target" that is not in this folder, so those citations are not checked. Hash tables and the release manifest are skipped. Review commentary is skipped; only game rules and owner decisions are kept. The review is dated 2026-11-26, older than the rundown.

### Chunk 1: lines 1 to 300

| Item | Status | Source file and section | Note |
| :--- | :--- | :--- | :--- |
| Owner requirement: a planet-wide pause on a relevant weather failure. The pause covers the simulation and window clocks together and resumes from a consistent boundary. | MISSING | EGM review, "Proposed architecture" (weather/world clock row) and R5 | Rundown has no global pause rule. It is a standing owner requirement in this review. |
| Warm spare is passive until ownership transfers. It is not a third active simulation owner. | IN RUNDOWN | EGM review, "Proposed architecture" (conductor row) | Matches rundown section 11 (warm spare starts copying a struggling worker's shards) and WO 13c. |
| Contracts never move a ship or credit a wallet directly. Payouts go through the value services. | IN RUNDOWN | EGM review, "Proposed architecture" (contracts row) | Matches rundown section 2 and WO 13d (contracts service writes payouts through the value services). |
| Contracts run outside the combat loop. They are not a synchronous dependency of the combat tick. | IN RUNDOWN | EGM review, R6 and "Proposed architecture" | Matches WO 13 (contract events read after the fact, "need not be immediate"). |
| Extraction is the settlement point. A successful extraction authorises settlement. Returning to the menu or starting ascent does not. The physical extraction and the pending transfer are saved together. A contract chooses entitlement but does not make unextracted cargo safe. | MISSING | EGM review, "Proposed architecture", paragraph after the table | Rundown section 1 has "climb back with cargo" but does not say settlement happens only at successful extraction. |
| Supply procurement: the requester buys or reserves the supply; the pilot receives scoped pickup authority | MISSING | EGM review, R4 and "Decisions", item 1 | Rundown section 2 covers mine, haul and salvage contracts but no supply procurement or pickup authority. |
| Single-load fee is all-or-nothing for a genuine, tracked attempt. What counts as a qualifying attempt (retreat, cancellation, deliberate loss, retries) and when the full fee is released are open. | MISSING | EGM review, R4 and "Decisions", item 1 | Rundown section 2 leaves refund rules on failure open (payment terms). The all-or-nothing rule is confirmed by the owner in this review. |
| Mineral accounting: the 50% wreck-material conversion versus crystal stock and beam yield. Whether intact-component recovery is in the first slice is open. Each factor applies once. | MISSING | EGM review, R3 and "Decisions", item 2 | Rundown section 12, item 28 leaves wreck contents open. The circular mining contract already records the 50% formula (see section 6 above). |
| Artificial fields: the full positive and negative effect table and rounding are open. The owner chose 16%; the question is 16% versus a literal half of 34%. The oldest-field and native-type rules stand. | MISSING | EGM review, R7 and "Decisions", item 3 | Rundown has no artificial fields. |
| "Fleet" now means clan. Clan, personal ship roster, pilot principal and mission permissions need separate names. | CONFLICT | EGM review, R9 | Rundown section 1 and section 9 use "clan" for the player's group (IN RUNDOWN), but section 9 also uses "fractal fleets" for nested ship groups. The owner should fix the vocabulary. |
| Circular Drop slice: all pilots insert at the same time, and each pilot is extracted individually. Team lobby, vulnerability and current mining are also required. | MISSING | EGM review, "Ranked integration sequence", order 5 | Rundown section 3 has dropship insertion and mining but not simultaneous insertion or individual extraction. The pause and window closure are in the row above. |
| Lifecycle states are separate: dropship departure, personal extraction or abandonment, market access, and next-drop readiness | MISSING | EGM review, "Decisions", final paragraph | Rundown section 1 has the core loop but not these separate states. The review asks for explicit examples before the owner is asked again. |

Counts for this section: IN RUNDOWN 3, CONFLICT 1, MISSING 8, SUPERSEDED 0.

### Chunk 2: lines 301 to 599

Lines 301 to 383 are the hash manifest and are skipped. Appendix B (source evidence) is code inspection and is skipped. Appendices C and D (zoom-out and comprehension reports) are the parts with game rules. Appendices E and F are review commentary and are only used where they state an owner decision.

| Item | Status | Source file and section | Note |
| :--- | :--- | :--- | :--- |
| Persistent shared planet with continuous consequences and live encounters | IN RUNDOWN | EGM review, Appendix D "Reconstructed current model" | Matches rundown section 1 (one planet, living planet, MMO growth). |
| Circular Drop lobby is closed and team-configurable | CONFLICT | EGM review, Appendix D, first paragraph; Target lines 13 to 17 | Rundown section 10 and WO 13 (2026-12-10, newer) say the open roster is the plan: players join and leave at any time, with no fixed seats. The closed lobby applies to the Circular Drop milestone only. The owner should confirm the milestone rule. |
| Synchronised departure: the next drop starts once every pilot is ready | MISSING | EGM review, Appendix D, first paragraph; Appendix D C6 | Rundown has no synchronised departure or readiness rule. |
| Surface fleet-building mode, using personal manufacturing carriers, where a side wins by destroying the enemy carrier | MISSING | EGM review, Appendix D, first paragraph | Rundown has fleet actions (clan play, section 1) but no fleet-building mode or carrier-destruction win condition. |
| Native-type penalty: a ship has one selected radiation type. A mismatch gives 100%, 67% or 34% weapon effectiveness and endurance. | IN RUNDOWN | EGM review, Appendix D, paragraph 2 | Same numbers as rundown section 3 (own type 100%, neighbour 33% worse, opposite 66% worse). The source's "endurance" is the rundown's energy drain. |
| The starter mining beam takes the same native-type penalty | MISSING | EGM review, Appendix D, paragraph 2 | Rundown has no mining rule for radiation. Owner to confirm the beam's penalty. |
| Artificial fields: the oldest field covering a location applies to everyone. Terrain blocks it. A successor field takes over at once. | MISSING | EGM review, Appendix D, paragraph 2; Appendix C | Rundown has no artificial fields (see the chunk 1 row). |
| Recharge access: separate adjustable, cumulative supplier-energy tiers. Guaranteed contracts can override ordinary controls. | MISSING | EGM review, Appendix D, paragraph 2 | Rundown section 4 says carriers, dropships and recharge bays refill energy. It has no tiers and no contract guarantee. |
| Orbital passage needs the gateway and the right ship technology. The shell is otherwise impassable. A missed window requires a manually controlled return. | MISSING | EGM review, Appendix D, paragraph 3 | Rundown section 3 gives the fixed gateway, but no technology requirement and no manual return rule. |
| Window schedule starts at 20 minutes open, then 20 minutes closed | MISSING | EGM review, Appendix D, paragraph 3 | Consistent with the 1,200 simulation seconds open and closed in CIRCULAR_EXTRACTION (section 7). Rundown has no durations. |
| An airdrop contract completes at release. One genuine single-load attempt earns the whole delivery fee, whether or not ship-loss cover applies. | MISSING | EGM review, Appendix D, paragraph 3; Appendix C, Z5 | Rundown section 2 covers payment terms in general, with no airdrop goal and no single-load fee. |
| Contract outages: combat keeps running during a settlement-only outage. The policy for a contracts-only outage (energy guarantees, pickup grants, amendments) is still undefined. | MISSING | EGM review, Appendix C, Z4; Appendix D, C5 | Rundown section 2 and WO 13 say contracts are judged after the fact, need not be immediate and run outside the worker loop (IN RUNDOWN). Outage behaviour is not in the rundown. |
| Forced retreat from a contract, and a human dispute staffing model, are not approved | MISSING | EGM review, Appendix C, Z5 | Rundown has no retreat or dispute rule. Owner has not ruled. |
| Once a pilot personally departs, they cannot return to the drop. Market access comes at dropship departure. | MISSING | EGM review, Appendix D, C6 | Rundown section 1 has the core loop but no personal-departure rule or return ban. The lifecycle states are in the chunk 1 table. |
| Circular Drop insertion starts all ships on a common native radiation | MISSING | EGM review, Appendix C, Z1 (citing target lines 195 and 433) | Rundown has no rule for the starting radiation of an insertion. |
| Server simulation certifies physical events; contracts evaluate obligations; inventory and wallet commit receipts. One writer for each. | IN RUNDOWN | EGM review, Appendix D, paragraph 4 | Matches rundown section 2 and section 11 (contracts and money services write to the hot log; nothing on workers or conductor). |
| AI default: the original default is solo play with AI on. TWO_WORKER_GAME_AND_AI_TOGGLE says AI defaults to OFF. | CONFLICT | EGM review, Appendix C, Z6 (citing target line 46); TWO_WORKER_GAME_AND_AI_TOGGLE, "Launch choices" | The rundown does not give an AI default. The owner must say which default applies to the game. |

Counts for this section: IN RUNDOWN 3, CONFLICT 2, MISSING 12, SUPERSEDED 0.

### Chunk 3: lines 600 to 899

Lines 600 to 668 are review assembly and commentary (Appendices E to H), which are skipped apart from the owner statements they quote. Appendix I (lines 666 onward) is the owner's numbered Master interview of 2026-11-25, which is older than the rundown. Its answers are owner decisions, so they are kept. Each row cites the answer numbers (answers 1 to 72) or the line label (L-number) in Appendix I.

| Item | Status | Source file and section | Note |
| :--- | :--- | :--- | :--- |
| One shared, continuous planet: groups can meet, compete for the same crystals, and drop into a battle already in progress | IN RUNDOWN | EGM review, Appendix I, L13 (answers 1 to 3) | Matches rundown section 1 and section 3 (one planet; anyone can mine a wreck's crystal). |
| Drop into a battle already in progress | MISSING | EGM review, Appendix I, L13 (answers 1 to 3) | Rundown has a drop from orbit, but not joining a battle already under way. |
| Radiation is the main limit on travel | MISSING | EGM review, Appendix I, L13 (answers 1 to 3) | Rundown limits descent by the landing ring and fuel, not by radiation. |
| Circular Drop is the controlled vertical slice. Teams are set in the lobby. The participating players land together, and outside entrants are excluded. The live drop-in rule applies outside the slice. | MISSING | EGM review, Appendix I, L14 (answers 4 and 5) | Rundown has no slice or lobby rule. The open-roster rule (section 10) applies to the live world. |
| Consequences continue while a location is empty, including energy depletion, crashes and crystallisation. Some weather interactions create crystals or game events. | IN RUNDOWN | EGM review, Appendix I, L15 (answers 6 to 8) | Matches rundown section 3 (crystallising, crystal rain, storms). |
| Orbit is a menu-based abstraction for now. Look at the earlier orbital interface before designing another. | CONFLICT | EGM review, Appendix I, L15 (answers 6 to 8) | Rundown section 3 describes orbit as a place, with a fixed gateway, a landing ring and orbital stations. The owner must say whether the menu abstraction still stands. |
| Service boundaries, the conductor role, worker ownership and cross-worker arbitration are delegated to engineering. Use MassDrift as the reference and preserve R15. | IN RUNDOWN | EGM review, Appendix I, L16 (answers 9 to 13) | Matches rundown section 11 (MassDrift layout frozen; conductor and workers as described). |
| Contested outcomes: the owner's first-come-first-served suggestion, and a reproducible server order proposed by the reviewers | CONFLICT | EGM review, Appendix I, L16 and L26 (answers 9 to 13 and 25 to 29); CIRCULAR_MINING_CONTRACT | The Nov 25 answer was first come first served. The mining contract orders equal-time requests by ID. The reviewers asked for a reproducible server order. The owner should choose the rule. |
| Warm replacement worker kept ready, and workers report impending instability | IN RUNDOWN | EGM review, Appendix I, L17 (answers 14 to 16) | Matches rundown section 11 and WO 13c (warm spare, early warning). |
| On broker failure, pause with an error until recovery | MISSING | EGM review, Appendix I, L17 (answers 14 to 16) | Owner's stated preference. Rundown section 11 has recovery but no pause rule for broker failure. |
| Real-game ships arrive by descent | IN RUNDOWN | EGM review, Appendix I, L23 (answers 17 to 19) | Matches rundown section 3 (dropships descend to the surface). |
| Planetary manufacturing, if allowed later: a ship gets a UID and its ownership is recorded at its surface location. Moving it to orbit needs physical extraction. | MISSING | EGM review, Appendix I, L23 (answers 17 to 19) | Rundown has no planetary manufacturing. The owner said this is "if later allowed". |
| Destruction puts hull, parts and cargo at risk. Each component has a salvage chance, with the remaining material crystallised. Odds and exact treatment are open. | IN RUNDOWN | EGM review, Appendix I, L24 (answers 20 and 21) | Matches rundown section 9 (wreckage, components encased with a chance, cargo dropped). The odds are open in the rundown too. |
| Finite, expandable orbital storage: players may sell minerals for credits or keep them in storage | MISSING | EGM review, Appendix I, L24 (answers 20 and 21) | Rundown has item history and station sales, but no finite or expandable storage. |
| Direct player-to-player trades are future work | MISSING | EGM review, Appendix I, L25 (answers 22 to 24) | Rundown section 9 has trading at stations only. Owner has not ruled on direct trades. |
| Some parts bind on installation, to protect custom builds | MISSING | EGM review, Appendix I, L25 (answers 22 to 24) | Not in the rundown. |
| A dropship can extract a full load while its pilot stays planetside. The pilot can fill another ship and request a contracted pickup. | MISSING | EGM review, Appendix I, L25 (answers 22 to 24) | Rundown has no partial extraction, and no contracted pickup of extracted cargo. |
| Choosing abandonment self-destructs the remaining ships. A player may instead stay until death or extraction. | MISSING | EGM review, Appendix I, L25 (answers 22 to 24) | Not in the rundown. The owner has not said whether self-destruct is a player choice in the final game. |
| Crossing from upper atmosphere into orbit is the only live-world export boundary for ships and materials. Modes without evacuation export nothing. | MISSING | EGM review, Appendix I, L25 (answers 22 to 24) | Rundown section 1 has climb back with cargo, but not that this crossing is the only export point. |
| Natural and wreck crystals use the same beam | MISSING | EGM review, Appendix I, L26 (answers 25 to 29) | Rundown does not say which beam takes which crystal. |
| Wreck accounting counts construction value, surviving parts and cargo. An intact recovered item is not counted a second time as crystal. | MISSING | EGM review, Appendix I, L26 (answers 25 to 29) | Rundown section 12, item 28 leaves wreck contents open. The 50% rule is in CIRCULAR_MINING (section 6). |
| A miner earns its own contribution per second, and a full hold stops mining | MISSING | EGM review, Appendix I, L26 (answers 25 to 29) | Rundown has no mining rate. The hold-full rule is in the rundown's orbital heist text, not for beams. |
| Field transfers: docking, a transfer module, physical jettison and pickup | MISSING | EGM review, Appendix I, L27 (answers 30 to 32) | Rundown section 7 covers boarding and docking, but not cargo transfer or jettison. |
| A contracted pickup by B for A binds the covered cargo. Otherwise B acquires cargo on handoff, and may give it back to A in orbit once trading is available. | MISSING | EGM review, Appendix I, L27 (answers 30 to 32) | Rundown has no cargo handoff rule. |
| The hull is the ship's identity. The blueprint governs visuals, spatial fit, hits, power and salvage. | MISSING | EGM review, Appendix I, L33 (answers 33 to 37) | Rundown has hulls as data (section 4) but does not name the hull as identity. |
| Component condition affects performance by a percentage | IN RUNDOWN | EGM review, Appendix I, L33 (answers 33 to 37) | Matches rundown section 4 (every part has a condition percentage). |
| Hangars count loaded mass. Nested carriers may carry ships inside them. | MISSING | EGM review, Appendix I, L33 (answers 33 to 37) | Rundown has nested fleets (section 9) and class carrying (section 4), but no loaded-mass rule. |
| Ship switching is instant | MISSING | EGM review, Appendix I, L34 (answers 38 to 40) | Not in the rundown. |
| The previous ship keeps its last heading or order | IN RUNDOWN | EGM review, Appendix I, L34 (answers 38 to 40) | Matches rundown section 13h (standing orders = the last order given). |
| Base ship commands: set heading, retarget, dock, self-destruct, select weapon. More commands are invited. | MISSING | EGM review, Appendix I, L34 (answers 38 to 40) | Rundown section 12, item 22 leaves the full control list open. |
| Landing sites must be physically reachable | MISSING | EGM review, Appendix I, L35 (answers 41 to 44) | Rundown section 3 has the landing ring (range), not terrain reachability. |
| Descending ships exist in the live world and are seen by downward sensors, weapons and allied links | MISSING | EGM review, Appendix I, L35 (answers 41 to 44) | Rundown section 8 has radar and uplinks, but not downward sensing. |
| Surface detection needs range, altitude and suitably oriented sensors, or shared contacts. Contacts last only while coverage is valid. | MISSING | EGM review, Appendix I, L35 (answers 41 to 44) | Rundown section 8 covers radar and uplinks, but not altitude, orientation or contact expiry. |
| Multicrew can manage power, shields and guns | IN RUNDOWN | EGM review, Appendix I, L36 (answers 45 to 48) | Matches rundown section 6 (crew stations: pilot, gunner, engineering and so on). |
| No descent abort for now. During ascent, reduce throttle and land gently to abort. | MISSING | EGM review, Appendix I, L36 (answers 45 to 48) | The extraction test has an abort button (CIRCULAR_EXTRACTION, section 7). The owner's rule of landing gently is not in the rundown. |
| Low-altitude dropship hops burn heavy energy in high gravity. Replacement energy must be delivered. | MISSING | EGM review, Appendix I, L36 (answers 45 to 48) | Not in the rundown. |
| Rescue needs a dock request, acceptance and open doors | MISSING | EGM review, Appendix I, L36 (answers 45 to 48) | Rundown section 7 covers boarding. Rescue docking is not in the rundown. |
| Four radiation types create geographic separation. They affect energy drain and weapon effectiveness. | IN RUNDOWN | EGM review, Appendix I, L37 (answers 49 to 52) | Matches rundown section 3. |
| All ships experience the same local field, with equipment-specific consequences | IN RUNDOWN | EGM review, Appendix I, L37 (answers 49 to 52) | Matches rundown section 3 (the crystal core decides how each ship copes). |
| Player-made permanent environmental changes are deferred, with possible future construction | MISSING | EGM review, Appendix I, L37 (answers 49 to 52) | Rundown has no environmental construction. Owner deferred it. |
| Weather service loss freezes its last state | MISSING | EGM review, Appendix I, L37 (answers 49 to 52) | Not in the rundown. Related open question on exposure during an outage is in the rows below. |
| Direct visual detection, IFF, and relays that extend allied sensor sharing. Submerged units are deferred. | IN RUNDOWN | EGM review, Appendix I, L38 (answers 53 to 56) | Matches rundown section 4 (IFF), section 8 (uplinks) and section 3 (subsurface plane is future). |
| Separate altitude layers, with lower data rates between layers | MISSING | EGM review, Appendix I, L38 (answers 53 to 56) | Rundown has planes, but not the layer-by-layer data rate rule. The owner's final interface is delegated. |
| Pending payouts allow other play and use of settled funds, subject to one active session and confirmed departure | MISSING | EGM review, Appendix I, L44 (answers 57 to 61) | Not in the rundown. |
| After an authoritative server failure, pause the affected play, restore a fallback, and process outstanding accepted commands oldest first before play resumes | MISSING | EGM review, Appendix I, L44 (answers 57 to 61) | The planet-wide pause is in the first chunk table. This row covers command replay order, which the rundown does not state. |
| Operator dashboard priorities: bus congestion, command path, service failures, and ownership lookup | MISSING | EGM review, Appendix I, L45 (answers 62 to 64) | Rundown section 11 says every service reports its load, but not these priorities. |
| Rollback preserves all committed player transactions | MISSING | EGM review, Appendix I, L45 (answers 62 to 64) | Not in the rundown. |
| Circular Drop must show landing, mining, fighting, mining again, and launching ships | MISSING | EGM review, Appendix I, L46 (answers 65 to 68) | Rundown has no Circular Drop acceptance demo. |
| Preserve existing ship designs and silhouettes | MISSING | EGM review, Appendix I, L46 (answers 65 to 68) | Rundown is silent on silhouettes. See the LEGO row in the graphics table (section 11 above). |
| Radiation questions, open: how long a fresh starter ship survives its worst field, and how fast a pilot can reach safety after the first warning | MISSING | EGM review, Appendix I, L75 (question 1) | Rundown section 12, item 2 covers the danger margin, but not survival time. Open owner question. |
| Radiation questions, open: which trip a fresh starter ship must make (one-way, round trip, or one needing a delivered battery or escort) | MISSING | EGM review, Appendix I, L76 (question 2) | Not in the rundown. Open owner question. |
| Radiation questions, open: must an opening through a dangerous band always exist, or may a storm isolate a battle until it moves | MISSING | EGM review, Appendix I, L77 (question 3) | Rundown section 12, item 1 covers battle-scale weather, not isolation. Open owner question. |
| Radiation questions, open: may a pilot descend into a field its ship cannot survive, and what does the orbital menu show first | MISSING | EGM review, Appendix I, L78 (question 4) | Not in the rundown. Open owner question. |
| Radiation questions, open: in an overlap, does the pilot feel both fields, the stronger one, or a seam hazard? What happens at equal strength? | MISSING | EGM review, Appendix I, L79 (question 5) | Rundown section 3 covers seams and fronts with a danger margin, not overlaps. Open owner question. |
| Radiation questions, open: can a ship shelter others in its own field, and whose battery pays | MISSING | EGM review, Appendix I, L80 (question 6) | Rundown section 4 covers a parent ship topping up its wing, not field shelter. Open owner question. |
| Radiation questions, open: is protection fixed by installed gear for a sortie, and can mixed gear cover two types | MISSING | EGM review, Appendix I, L81 (question 7) | Rundown section 12, item 13 leaves swappable cores open. Open owner question. |
| Radiation questions, open: when radiation weakens a shot, which field counts (gun, path, target, or a combination), and does it also affect the mining beam | MISSING | EGM review, Appendix I, L82 (question 8) | Rundown section 3 gives the weapon-damage penalty, but not which field counts. Open owner question. |
| Radiation questions, open: which weapons stay reliable in a hostile field, and what carries the disadvantage (ammunition, energy, range, accuracy or damage) | MISSING | EGM review, Appendix I, L83 (question 9) | Not in the rundown. Open owner question. |
| Radiation questions, open: can a dropship fly above a dangerous band, and what altitude, energy cost or exposure makes the detour a real choice | MISSING | EGM review, Appendix I, L84 (question 10) | Rundown section 3 says the Air plane has no radiation, but gives no altitude cost. Open owner question. |
| Radiation questions, open: which storm pairs make crystals, which trigger other events, and what players see before each | MISSING | EGM review, Appendix I, L85 (question 11) | Rundown section 3 has crystal rain on a seam, but not the warning players see. Open owner question. |
| Radiation questions, open: can a long-lived seam make new crystals after a miner clears it, and does it need new weather movement | MISSING | EGM review, Appendix I, L86 (question 12) | Rundown says rain crystals are created once only (section 3), which bears on this. Open owner question. |
| Radiation questions, open: how much a pilot learns by sight, from their own sensors, or from an ally, and which warnings reach a new player without a sensor module | MISSING | EGM review, Appendix I, L87 (question 13) | Rundown section 8 covers sensors, not warnings for new players. Open owner question. |
| Radiation questions, open: does exposure build across repeated crossings or stop on exit, and which effects recover | MISSING | EGM review, Appendix I, L88 (question 14) | Rundown section 3 has the danger meter building in the margin, not exposure across crossings. Open owner question. |
| Radiation questions, open: if weather freezes during an outage, should exposure keep counting from the last field, or should exposure and rewards pause together | MISSING | EGM review, Appendix I, L89 (question 15) | Open owner question. Related to the outage row above. |
| Ruling: players can change their ship's core radiation type in orbit. The core type is a setting; its permanent identity and physical form are open. | MISSING | EGM review, Appendix I, L104 (ruling of Nov 25) | Rundown section 12, item 13 leaves core swaps open. This ruling answers part of that question (in orbit only). |
| Ruling: players may land during storms and see live weather during descent | MISSING | EGM review, Appendix I, L106 (ruling of Nov 25) | Not in the rundown. |
| Ruling: storm reactions usually occur along the front where a different radiation type touches. Crystal rain forms along a seam. | IN RUNDOWN | EGM review, Appendix I, L106 (ruling of Nov 25) | Matches rundown section 3 (when a storm breaks along a seam, both gases drop crystals). |
| Ruling: dropship modules protect or recharge their units. A closed dropship shelters units from storms. | IN RUNDOWN | EGM review, Appendix I, L106 (ruling of Nov 25) | Matches rundown section 3 (ships in a closed dropship are sheltered) and section 4 (dropships can recharge). |
| Ruling: coverage can be 360 degrees, or can trade arc width for longer directional support | MISSING | EGM review, Appendix I, L106 (ruling of Nov 25) | Not in the rundown. |
| Ruling: weapons can weaken or strengthen in flight in the local radiation, and may give a bonus for changing radiation type | MISSING | EGM review, Appendix I, L108 (ruling of Nov 25) | Rundown section 5 gives weapon data without a radiation effect in flight. |
| Ruling: some mining beams interact with radiation | MISSING | EGM review, Appendix I, L108 (ruling of Nov 25) | Rundown has no mining-beam radiation rule. |
| Seam-crossing bonus: qualification, stacking and energy accounting are open | MISSING | EGM review, Appendix I, L108 (ruling of Nov 25) | Rundown section 4 has the seam slingshot manoeuvre, not a seam-crossing bonus. Owner has not ruled. |
| Endurance at identical throttle and load: a battery sustains 100 s in matched colour, 67 s in an adjacent colour, and 34 s in the opposite colour | MISSING | EGM review, Appendix I, L114 (owner clarification) | Rundown says "33% worse" and "66% worse" without saying whether that means endurance or drain. The owner's clarification makes it endurance. Confirm the wording in the rundown. |
| Artificial dropship protection keeps the underlying radiation type and halves the mismatch penalty. Under one protective field, the results are 100%, 83.5% and 67%. | MISSING | EGM review, Appendix I, L114 (owner clarification) | Artificial fields are not in the rundown. Recharge is a separate module effect and is left out of these figures. |

Counts for this section: IN RUNDOWN 14, CONFLICT 2, MISSING 58, SUPERSEDED 0.

### Chunk 4: lines 900 to 1199

Lines 900 to 1199 hold the owner's radiation rulings, answers 1 to 64 and the window and supply rules. Review checks and bus trace proposals (L171 to L177, L232, L243, L258) are engineering proposals and are skipped. Appendix I is the owner's own wording, so these rows cite it by line label.

| Item | Status | Source file and section | Note |
| :--- | :--- | :--- | :--- |
| Mining-beam damage modifier applies to crystal health. No mineral yield per point of health was specified. | MISSING | EGM review, Appendix I, L116 (owner clarification) | Rundown has no beam rule. The owner says these rulings supersede the open beam entries. |
| Overlapping fields: at a location, native radiation stays in effect. Only the first artificial field already covering that location affects a unit there. Later fields add no protection, and two overlapping protective cones in opposite radiation still give 67%. | MISSING | EGM review, Appendix I, L120 (owner clarification) | Rundown has no artificial fields. |
| Field handoff: when the active artificial field stops covering a location, the next-oldest field still covering it takes effect at once. With no artificial cover left, only native radiation applies. | MISSING | EGM review, Appendix I, L124 (owner ruling) | Rundown has no artificial fields. |
| Artificial fields affect everyone inside them, including enemies, and the first covering field applies regardless of allegiance | MISSING | EGM review, Appendix I, L130 and L131 (answers 1 and 2) | Rundown has no artificial fields. The owner says recharge eligibility is a separate open detail. |
| Emitter colour can contradict the ship, giving a negative or positive effect. The earlier table that treats every artificial field as beneficial is conditional. | MISSING | EGM review, Appendix I, L132 (answer 3) | Rundown has no artificial fields. |
| Emitter rotation: fast hull rotation is the latest direction. Fixed emitters follow the hull. Gimballed emitters move more slowly relative to the hull. Rates are set per module and tested in play. | MISSING | EGM review, Appendix I, L133, L158 and L189 (answers 4, 20 and 31) | Rundown has no emitter rules. The earlier "very slow" emitter line in L120 is replaced by these answers. |
| Artificial projection is horizontal only, and terrain blocks it. Support cannot reach behind a ridge. | MISSING | EGM review, Appendix I, L134 and L157 (answers 5 and 19) | Rundown has no artificial fields or terrain rule for them. |
| Recharge allocation depends on the module. Equal sharing, nearest-first and farthest-first are proposed. Manual priority suits large multicrew vessels. Dropships use their installed allocation. | MISSING | EGM review, Appendix I, L135 (answer 6) | Rundown section 4 says carriers, dropships and recharge bays refill energy, with no allocation rule. |
| Native radiation changes when a boundary passes the ship's centre. Each boundary between two types gives a mildly damaging discharge zone. Lingering or crossing it repeatedly is dangerous. | MISSING | EGM review, Appendix I, L136 (answer 7) | Rundown section 3 has the danger margin along every seam (IN RUNDOWN), but not the centre rule or the discharge zone. |
| Core mismatch percentages stay fixed. Storm severity changes how much a storm interferes with nearby types and how many effects it triggers. | MISSING | EGM review, Appendix I, L137 (answer 8) | Rundown section 3 gives storm effects (blank radar, damage, drain) but not severity scaling. |
| A missed extraction window leaves the players planetside until the next window, after an unspecified interval | MISSING | EGM review, Appendix I, L138 (answer 9) | Rundown section 1 says climb back before the window closes. It does not say what happens if the window is missed. |
| Players left planetside can call in supplies. Repeated purchased deliveries can sustain survival. | IN RUNDOWN | EGM review, Appendix I, L138 (answer 9); GAME_DESIGN_RUNDOWN section 3 | Matches rundown section 3 ("players still on the ground must then call in supplies"). |
| Radiation discourages long-distance travel and the concentration of differently outfitted fleets in one area | MISSING | EGM review, Appendix I, L138 (answer 9) | Rundown has a travel limit through the landing ring, but no concentration rule. |
| The surface radiation occupies its own altitude layer. Ships may climb above it at high energy cost. | MISSING | EGM review, Appendix I, L139 (answer 10) | Rundown section 3 has the Air plane with no radiation, but not the climb cost or the altitude transition. |
| Weather reactions can create small crystals | IN RUNDOWN | EGM review, Appendix I, L140 (answer 11) | Matches rundown section 3 (storms and seams make crystal rain). |
| Players can zoom into live weather on the orbital map before committing. In-game forecasts are deferred. Third-party forecasting is a possible future. | CONFLICT | EGM review, Appendix I, L141 (answer 12) | Rundown section 3 says players never get the raw simulation, "so nobody can forecast it". The owner defers in-game forecasts and allows third-party forecasts. The owner must confirm which applies. |
| One selected reactor or core radiation type applies across the whole ship (weapons, shields, energy and thrusters). Mixed independent equipment is future scope. | IN RUNDOWN | EGM review, Appendix I, L142 (answer 13) | Matches rundown section 3 (the core sets how the whole ship copes). |
| Detailed mining-beam path behaviour is deferred | MISSING | EGM review, Appendix I, L143 (answer 14) | Rundown has no mining-beam rules. Owner deferred. |
| Special weapons grow or weaken with time spent in a radiation type. Crossing bonuses are rare. A weapon-specific maximum applies, and exposure duration and crossing records are kept on worker handoff (proposed). | MISSING | EGM review, Appendix I, L144 (answer 15) | Rundown section 5 gives weapons as data, without radiation effects. |
| The starter beam has a flat, predictable response. Its interaction with the ship-level weapon penalty still needs clarifying. | MISSING | EGM review, Appendix I, L145 and L160 (answers 16 and 22) | Rundown has no mining beam. Answer 22 says the starter beam takes the 100%, 67% and 34% table. |
| Choosing the generator or core radiation type in orbit is free. Equipment may respond differently to the chosen type. | MISSING | EGM review, Appendix I, L146 (answer 17) | Rundown section 12, item 13 leaves core swaps open. The owner's answer says the swap is free in orbit. |
| Harmful artificial-field case: remaining effectiveness is halved (17% from the agreed 34%). The owner called this 16%. The owner marked it as a provisional playtest value, with a full composition table still open. | MISSING | EGM review, Appendix I, L156, L188 and L203 (answers 18 and 30) | Rundown has no artificial fields. The literal additive alternative (1% at 34% less 33 points) was rejected in favour of this value. |
| Recharge serves allies only. Artificial radiation effects apply to everyone within the active field, regardless of allegiance. | MISSING | EGM review, Appendix I, L159 (answer 21) | Rundown section 4 says recharge bays refill energy, without saying who receives it. |
| The planet rotates under the orbital window. Landing on the far side gives more time, because the landing area is carried toward the departure side. Delaying extraction is a push-your-luck choice. | MISSING | EGM review, Appendix I, L161 (answer 23) | Rundown section 3 has the planet turning under the gateway, but not the far-side time gain or the push-your-luck choice. |
| A ship must reach orbit before its window closes. Starting an ascent before closure is not enough. | MISSING | EGM review, Appendix I, L162 (answer 24) | Rundown section 1 says to climb back before the window runs out, but not that starting the ascent is insufficient. |
| Supply ships may descend outside the window, take heavy damage and wait for the next window. Damage source, delivery ownership and control are open. | MISSING | EGM review, Appendix I, L163 (answer 25) | Not in the rundown. |
| Window timing: 20 minutes of availability at a location, then 20 minutes unavailable, repeating every 40 minutes. More windows may open according to population. | MISSING | EGM review, Appendix I, L164 and L190 (answers 26 and 32) | Consistent with the 1,200 simulation seconds in CIRCULAR_EXTRACTION (section 7). The rundown has no durations or population rule. |
| Circular Drop includes an orbital window | MISSING | EGM review, Appendix I, L165 (answer 27) | Rundown section 3 has the drop window for the game in general. It does not say the slice uses it. |
| Pause the whole planet on a weather service failure. The pause covers movement, combat, mining, energy drain and the extraction countdown together, from one planet clock. | MISSING | EGM review, Appendix I, L166 and L193 (answers 28 and 35) | Same owner rule as the pause row in chunk 1. Rundown has no pause rule. |
| A ship that misses its window must return to the surface. The control behaviour on the return is open. | MISSING | EGM review, Appendix I, L191 (answer 33) | Rundown has no manual return rule. |
| Supply ships are flown by other players | MISSING | EGM review, Appendix I, L192 (answer 34) | Rundown section 9 has no supply-flying role. |
| The outer atmosphere is a merged radiation shell, impassable outside the gateway passage. It causes damage outside the window. Its damage rate is unspecified. | MISSING | EGM review, Appendix I, L192 and L212 and L218 (answers 34, 38 and 43) | Rundown section 3 has the Air plane with no radiation, and no shell. Answer 43 bans traversing the shell outside the passage. |
| The orbital gateway is a ring of several crystal-built stations. Passage geometry is open. | MISSING | EGM review, Appendix I, L213 (owner revision) | Rundown section 3 has a fixed gateway in orbit, but not its form. |
| The station ring creates a very large opening, miles wide. Exact dimensions are unspecified. | MISSING | EGM review, Appendix I, L241 (answer 54) | Not in the rundown. |
| Additional windows are open to everyone. Advance announcements are accepted, and announced closing times are honoured when the population falls. | MISSING | EGM review, Appendix I, L194 (answer 36) | Not in the rundown. |
| Orbital gateway (physical part of the fiction) versus client connection service (software). Use "orbital gateway" for the physical thing. | IN RUNDOWN | EGM review, Appendix I, L199 | Matches the rundown's glossary, which says "gateway" has two meanings. |
| Open gateway questions: physical aperture versus regional corridor; which ships may reach orbit; whether gateways can be attacked or blocked; damage to descent outside the window; manual versus automatic return when the deadline is missed | MISSING | EGM review, Appendix I, L205 | Rundown section 12, items 5 and 12 touch some of these, but not the gateway questions. |
| Supply crews travel sideways inside the upper atmosphere in smaller atmospheric supply ships, then land or drop cargo at the destination. The trip is longer. Entry and recovery of these ships need clarifying. | MISSING | EGM review, Appendix I, L212 (answer 38) | Not in the rundown. |
| An ascent guidance display shows a reachable corridor and estimated arrival time | MISSING | EGM review, Appendix I, L214 (answer 39) | Not in the rundown. |
| Ships without dropship-capable ascent technology must be carried. Ships are designed for particular operating regions. Energy and thrust alone do not give orbital capability. | MISSING | EGM review, Appendix I, L215 (answer 40) | Rundown section 12, item 5 leaves atmosphere and space ratings open. |
| Combat is allowed during ascent and descent. The gateway cannot be touched. All ships in the high-altitude transition share one plane. Station collision and weapon behaviour are unspecified. | MISSING | EGM review, Appendix I, L217 (answer 42) | Rundown section 3 has planes, but not shared-plane combat during ascent. |
| Mixed deliveries of replacement ships, ammunition, repair parts and energy, within cargo limits (tentatively accepted) | MISSING | EGM review, Appendix I, L219 (answer 44) | Not in the rundown. |
| Recharge access is a policy the pilot selects in the field, with example thresholds: under 25 for squad, under 50 for faction, under 75 for fleet and under 99 for allies. Thresholds use the supplier's remaining stored energy (owner's answer 48). Tiers are cumulative (answer 60). The 99% figure is not a charge ceiling (answer 49). Group accumulation and cutoff behaviour are open. | MISSING | EGM review, Appendix I, L220, L226, L228, L236, L237 and L252 (answers 45, 48, 49 and 60) | Not in the rundown. The relationship between squad, faction and fleet is open. |
| Generation cannot keep up with the planetary shield drain. Generation continues, but stored energy is depleted. Net rates are balance parameters. | MISSING | EGM review, Appendix I, L221 (answer 46) | Rundown section 4 says energy is refilled by reactors, with no shield drain against planetary generation. |
| A short synchronised countdown runs before the planet resumes after recovery | MISSING | EGM review, Appendix I, L222 (answer 47) | Rundown has no resume countdown. |
| Supply designs: expensive ships can do both atmospheric supply and orbital transit. Cheaper atmospheric craft are released from carriers and rely on carriage to return. | MISSING | EGM review, Appendix I, L238 (answers 50 and 51) | Not in the rundown. |
| Supply cargo is dropped in a predesignated area and may be intercepted or collected. Existing contracts govern covered cargo. Completion criteria are open. | MISSING | EGM review, Appendix I, L239 (answer 52) | Not in the rundown. |
| Players may stay on the shared high-altitude plane to escort or ambush supply traffic while sustaining their energy | MISSING | EGM review, Appendix I, L240 (answer 53) | Not in the rundown. |
| Delivery completion and method are set per contract. Airdrops have quantity and item-type limits. Heavy items need landing and physical unloading, or they are damaged or destroyed. | MISSING | EGM review, Appendix I, L247 (answer 55) | Rundown section 2 has contract goal types, with no delivery methods. |
| Partial acceptance is set in the contract. A universal proportional-payment default is not confirmed. | MISSING | EGM review, Appendix I, L248 (answer 56) | Rundown section 2 says payment terms may be partial, but gives no default. |
| Supply jobs: the requester makes a deposit, and the delivering player buys supplies with it. Deposit custody, spending limits, unused funds and loss allocation are open. | MISSING | EGM review, Appendix I, L249 (answer 57) | Rundown section 2 has escrow, but not a supply deposit. |
| The requester may propose a new drop area, and the delivering pilot must accept the change | MISSING | EGM review, Appendix I, L250 (answer 58) | Not in the rundown. |
| A parachute cargo pod can be caught by a ship | MISSING | EGM review, Appendix I, L251 (answer 59) | Not in the rundown. |
| Cargo that hits the ground crystallises | IN RUNDOWN | EGM review, Appendix I, L251 (answer 59) | Matches rundown section 3 (anything touching the surface turns to crystal). |
| Support contracts may temporarily authorise recipients outside the supplier's normal groups. Whether that overrides the energy reserve cutoff is unspecified. | MISSING | EGM review, Appendix I, L253 (answer 61) | Not in the rundown. |
| Fleet means a clan. "Personal ships" means one player's own collection. Clan membership alone gives no permission to control another player's ships. | MISSING | EGM review, Appendix I, L254 (answer 62) | Rundown section 9 gives leaders command of fractal fleets, but does not say clan membership alone gives no control. See the vocabulary CONFLICT in chunk 1. |
| Server-held purchase funding, restricted to the agreed supplies | MISSING | EGM review, Appendix I, L264 (answer 63) | Not in the rundown. |
| Partial delivery is acceptable only if it fits in one load. The owner raised reimbursement when a supplier is shot down. | MISSING | EGM review, Appendix I, L265 (answer 64) | Not in the rundown. The meaning of "one load" is open. |

Counts for this section: IN RUNDOWN 5, CONFLICT 1, MISSING 52, SUPERSEDED 0.

### Chunk 5: lines 1200 to 1530 (end of file)

Lines 1200 to 1530 hold the owner's answers 65 to 76, the November 25 seven-question rulings, the Circular Drop salvage and dropship decisions, and the disposition of the reviewers' findings. Contract service architecture, bus diagnostics, test plans and the implementation rank table (L401 to L409) are engineering proposals and are skipped, except where they restate an owner rule.

| Item | Status | Source file and section | Note |
| :--- | :--- | :--- | :--- |
| Loss and reimbursement rules are contract-dependent (answer 65) | MISSING | EGM review, Appendix I, L266 (answer 65) | Rundown section 2 leaves refund rules on failure open. |
| Delivery-fee reservation and release: delegated for recommendation (answer 66) | MISSING | EGM review, Appendix I, L267 (answer 66) | Rundown section 2 has payment terms in general, with this detail open. |
| An agreed airdrop fulfils the delivery when correctly dropped in the designated area. Recipient absence, death, a missed catch, or later ground crystallisation do not reverse it. This replaces the earlier idea that crystallisation fails an airdrop. | MISSING | EGM review, Appendix I, L268 and L317 (answers 67 and 75) | Rundown section 2 has no airdrop goal. The owner's ruling is newer than the earlier review text. |
| Orders may list primary, secondary and tertiary acceptable items. Lower-grade replacements may supply the equivalent energy. If no acceptable item can be bought, the order is void. Unlisted substitutions need an amendment. | MISSING | EGM review, Appendix I, L269 (answer 68) | Not in the rundown. Whether one unavailable line voids a multi-line contract is open. |
| Contractually guaranteed energy takes priority over ordinary supply controls. A contract may override access and reserve settings within the accepted obligation. Allocation between conflicting contracts is open. | MISSING | EGM review, Appendix I, L270 (answer 69) | Not in the rundown. |
| Control of another player's ships is a separate fleet or mission permission, outside contracts. Clan membership does not grant it. | MISSING | EGM review, Appendix I, L271 (answer 70) | Rundown section 9 leaves fleet and clan control unclear. See the vocabulary CONFLICT in chunk 1. |
| Ship-loss reimbursement: the requester sets a maximum amount, the pilot accepts it, and it is funded separately from cargo and delivery fees | MISSING | EGM review, Appendix I, L314 (answer 72) | Not in the rundown. |
| Live supply orders: the requester buys and reserves supplies at once, names the pilot, and authorises pickup of the identified items only, with no general account access. This replaces the earlier deposit-funded purchasing. | MISSING | EGM review, Appendix I, L315 (answer 73) | Not in the rundown. Supersedes the deposit model in answer 57. |
| Ship-loss exclusions: self-destruct and deliberate destruction by the covered pilot are excluded. Combat loss is evidenced by the server. Jettison and release are judged against the chosen clause. Authorised airdrops are valid. | MISSING | EGM review, Appendix I, L316 (answer 74) | Not in the rundown. Coverage edge cases are open. |
| Earning a delivery fee does not give entitlement to ship reimbursement, and does not refund purchased cargo | MISSING | EGM review, Appendix I, L346 (owner correction) | Not in the rundown. |
| For a single-load contract, a genuine tracked attempt earns the full fee even if it fails. A successful delivery is evidence of an attempt. Failed attempts are verified from recorded delivery activity. | MISSING | EGM review, Appendix I, L344 (owner correction, Nov 26) | Rundown section 2 has no single-load rule. The exact qualifying criteria and timing are open. |
| One delivery-fee entitlement per load, settled once. Repeated evidence pays only once. | MISSING | EGM review, Appendix I, L348 and L350 | Proposed architecture. The owner's "pays once" rule is the part recorded here. |
| Guaranteed energy: proportional payment for the energy actually delivered, and a refund of the unearned reserved remainder after an unrecoverable interruption (tentatively accepted as a default) | MISSING | EGM review, Appendix I, L318 (answer 76) | Not in the rundown. Subject to contract terms. |
| A failed attempt can close a contract, leave replacement delivery due, or allow a retry, as the contract's terms say | MISSING | EGM review, Appendix I, L293 | Rundown section 2 leaves refund rules on failure open. |
| Opening orbital menus and settling extracted cargo are distinct events | MISSING | EGM review, Appendix I, L357 (Circular Drop integration) | Rundown section 1 has orbit and climb back, not the split between menu access and settlement. |
| A drop at a new location meets new crystals. Returning to the same location restores the crystals left there, including wreck crystals. Live-world assets persist. | MISSING | EGM review, Appendix I, L361 (owner decisions, Nov 25) | Rundown section 3 has crystals and wrecks, but no per-location persistence. |
| If Contracts or Inventory goes offline, surface combat continues and affected extraction payouts wait until the service recovers | MISSING | EGM review, Appendix I, L361 (owner decisions, Nov 25) | The rundown has no outage rule. See the contract outage row in chunk 2. |
| After dropship departure, a player may abandon the remaining ships and return to orbit. Other players can pick them up until abandonment. Abandonment self-destructs the ships and ends pickup eligibility. Once the player leaves the surface, they cannot return to that sortie. | MISSING | EGM review, Appendix I, L370 (ruling 1, Nov 25) | Rundown has no abandonment or pickup-by-others rule. |
| A player may self-destruct their ships at any time | MISSING | EGM review, Appendix I, L370 (ruling 1, Nov 25) | Rundown has no self-destruct. |
| An unpowered surface ship crashes into the planet and crystallises | IN RUNDOWN | EGM review, Appendix I, L371 (ruling 2, Nov 25) | Matches rundown section 3 and section 4 (out of energy means a crash, and the ship turns to crystal). |
| An unattended, powered ship drifts. This is distinct from an energy-depleted crash. | MISSING | EGM review, Appendix I, L371 (ruling 2, Nov 25) | Rundown section 4 covers crashes, but not unattended drift. |
| The mining cone drains crystal health most strongly at its centre | MISSING | EGM review, Appendix I, L372 (ruling 3, Nov 25) | Rundown has no mining cone. See the mining beam rows in CIRCULAR_MINING (section 6). |
| Wrecks crystallise on impact | IN RUNDOWN | EGM review, Appendix I, L372 (ruling 3, Nov 25) | Matches rundown section 3 (anything touching the surface turns to crystal, including every wreck). |
| A depleted crystal despawns | MISSING | EGM review, Appendix I, L372 (ruling 3, Nov 25) | Rundown has no rule for depleted crystals. |
| The component-per-threshold salvage proposal is superseded for the initial mode. Components in a wreck have a chance to be encased (rundown). | CONFLICT | EGM review, Appendix I, L372 (ruling 3, Nov 25); GAME_DESIGN_RUNDOWN section 3 | The ruling says the component-per-threshold proposal is superseded for the initial mode. The rundown keeps a chance of encasing each component. The owner must say which applies to the first mode. |
| Circular Drop features Rooks: either every ship, or at least every other ship. Exact roster and other salvage-capable classes are open. | MISSING | EGM review, Appendix I, L373 (ruling 4, Nov 25) | Rundown section 4 says Rooks are Fighters that can mine, but not that Circular Drop uses them. |
| Wreck eligibility is immediate and does not depend on faction for capable ships, including under fire | MISSING | EGM review, Appendix I, L373 (ruling 4, Nov 25) | Rundown section 9 has "anyone can mine the result" (section 3). It does not say the eligibility is immediate or applies under fire. |
| Current control is one ship at a time. Multi-ship selection may be enabled later on the server. | IN RUNDOWN | EGM review, Appendix I, L374 (ruling 5, Nov 25) | Matches rundown section 1 (the juggle: one ship at a time). |
| A command module may be required to command ships | MISSING | EGM review, Appendix I, L374 (ruling 5, Nov 25) | Marked as a proposal in the source. Not in the rundown. |
| Each hull has its own outline. Ships must physically fit their hangars. | MISSING | EGM review, Appendix I, L375 (ruling 6, Nov 25) | Rundown section 4 has size classes and carrying, but not physical fit in a hangar. |
| Nesting: small craft in small hangars installed in larger hulls, and medium craft in medium bays installed in large hulls. Part tiers, multi-launch and the "10 x 7 cavity" are unconfirmed. | MISSING | EGM review, Appendix I, L375 (ruling 6, Nov 25) | Rundown section 4 says each class carries smaller ships, without the hangar-by-hangar nesting. |
| On disconnect, a ship flies to the edge of its sphere and turns around | MISSING | EGM review, Appendix I, L376 (ruling 7, Nov 25) | Rundown section 8 has the tether turning a ship at the ring edge. It does not say what happens on disconnect. |
| AI assistance runs on the server. Autonomous shooting is parked. | CONFLICT | EGM review, Appendix I, L376 (ruling 7, Nov 25); GAME_DESIGN_RUNDOWN section 6 and WO 13c | The rundown and WO 13c say AI modules can man gunner stations. This ruling parks autonomous shooting. The owner must say which applies. |
| AI takeover on disconnect, a circling module, and a possible one-per-fleet AI limit | MISSING | EGM review, Appendix I, L376 (ruling 7, Nov 25) | Marked as proposals in the source. Not in the rundown. |
| On-planet fleet-building mode: each player starts with one miner, mines minerals on the surface, and spends them there to build ships during the match | CONFLICT | EGM review, Appendix I, L378 (owner decision, Nov 25); GAME_DESIGN_RUNDOWN section 4 and WO 13b | The rundown says ships are designed in the orbital garage and frozen at launch, and that buying and trading happen at orbital stations, not mid-battle (WO 13b, 2026-12-10). The Nov 25 decision is older. The owner must confirm whether an on-planet build mode still exists. |
| The miner must dock inside its carrier to unload minerals. Only delivered minerals fund construction. | MISSING | EGM review, Appendix I, L378 (owner decision, Nov 25) | Not in the rundown. |
| Each player has their own carrier, including in team play. Destroying the enemy carrier wins a one-on-one match at once, even if enemy ships survive. | MISSING | EGM review, Appendix I, L378 (owner decision, Nov 25) | Rundown section 1 has fleet actions, but no carrier-destruction win. |
| In 2v2, both enemy carriers must be destroyed. After the first carrier falls, its owner may keep piloting surviving ships while the teammate's carrier stands. The second loss wins at once, even if other enemy ships survive. | MISSING | EGM review, Appendix I, L378 (owner decision, Nov 25) | Not in the rundown. |
| The fleet-building mode's launch position, build costs and build times are open | MISSING | EGM review, Appendix I, L378 (owner decision, Nov 25) | Open in the source. |
| After its dropship leaves, a player can buy, sell and build in orbit while others keep playing on the surface | IN RUNDOWN | EGM review, Appendix I, L380 (owner decision, Nov 25) | Matches rundown section 1 (orbit: buy parts, build in the garage, sell at stations) and section 9. |
| Ships left on the surface stay in the match and run out of energy, after which they crash | IN RUNDOWN | EGM review, Appendix I, L389 (owner decision, Nov 25) | Matches rundown section 4 (out of energy means a crash and crystal). |
| Trading opens as soon as the dropship departs | IN RUNDOWN | EGM review, Appendix I, L389 (owner decision, Nov 25) | Matches rundown section 9 (trading at orbital stations, not mid-battle), since departure takes the player into orbit. |
| Only cargo actually extracted on the departing dropship enters contract settlement. Server-side contract terms decide who may receive the material. | MISSING | EGM review, Appendix I, L389 (owner decision, Nov 25) | Rundown section 2 says payouts follow the contract's terms, but gives no extraction-only rule. |
| On a successful extraction, the salvage on the actual manifest is sent to Contracts first. Salvage terms decide the recipients and amounts. | MISSING | EGM review, Appendix I, L395 (owner clarification, Nov 25) | Rundown section 12, item 28 leaves who owns recovered wreck contents open. |
| With no salvage contract, the default contract gives all recovered material to the extracting player. The original salvager can differ from the extractor. | MISSING | EGM review, Appendix I, L395 (owner clarification, Nov 25) | Same open question as above (section 12, item 28). The owner has answered it here; the rundown has not recorded the answer. |
| No passenger may be aboard a carrier and on the surface in the same tick | MISSING | EGM review, Appendix I, L413 (open contract decisions) | Rundown has no rule for passengers in transition. |
| Simultaneous insertion does not require every ship to unload at once | MISSING | EGM review, Appendix I, L413 (open contract decisions) | Rundown has no unload-timing rule. |
| Normal descent needs its own owner-reviewed sequence: the configured ship, an approaching live destination, camera scale, horizon, transition to surface combat, and input continuity. Approval of Circular Drop does not approve it. | MISSING | EGM review, Appendix I, L429 (GAME-07 disposition) | Rundown section 3 says descent is believed built and must be checked (WO 13c). This source says it needs its own design sequence. |
| Custody of recovered material: an accepted claim consumes the wreck component once and creates carried material aboard the claimant. Station balance changes only on successful extraction. After carrier loss there is no station credit. Example: a 20-value part gives 10 carried, 0 at the station before extraction, and 10 at the station after a successful extraction. | MISSING | EGM review, Appendix I, L424 (GAME-02 and GS-03 disposition) | Rundown section 9 covers wreck salvage and cargo drops, but not this custody sequence. |
| Recoverability and material value come from the mounted instances. Absent parts are rejected. Each recovered component is reconciled with its own build record. | MISSING | EGM review, Appendix I, L426 (GAME-04 disposition) | Rundown section 3 has components encased with a chance, but not per-build recovery. |
| Fleet builder: DECISIONS section 23 and the historical prototype describe a budgeted roster of whole ships. The offline phone preview has 20 named block types with sockets and a four-craft hangar. REVIEW_FLAGS CON-19 describes an 18-block builder with a 10 x 7 bay. None of these establishes an 18-ship cap, a universal grid, or simultaneous launch. | CONFLICT | EGM review, Appendix I, L384 (fleet-builder evidence); GAME_DESIGN_RUNDOWN section 4 | The rundown says parts sit on a square tile grid, which the source calls "a universal grid" that is not established. The three source descriptions disagree with each other, so the owner must choose one model. |

Counts for this section: IN RUNDOWN 6, CONFLICT 4, MISSING 41, SUPERSEDED 0.

## 13. Totals and every MISSING and CONFLICT item

Totals across all tables (status counts): IN RUNDOWN 42, CONFLICT 19, MISSING 243, SUPERSEDED 0. The counts exclude the skipped sections (10, and the hash and commentary parts of section 12).

Each bullet gives the status, the item, and its source file and section. Items under section 12 are in the chunk they came from.

### 1. ORBITAL_DROP_REDESIGN_AND_MODULAR_SERVICES.md

- MISSING: Orbital drop heist mission, named "ORBITAL DROP / CRYSTAL HEIST", launched from the title screen or from a DROP action in battle (ORBITAL_DROP, "Real, implemented local workflow" (intro))
- MISSING: Cargo bay packing: a 10 x 7 grid of multi-cell pieces (fighter, miner, support, supply). R rotates; Remove mode removes a whole item. A hold is valid only if its shape fits the bay and it is within the tonnage limit. A full hold stops further collection. (ORBITAL_DROP, item 2 and item 5)
- MISSING: Starting loadout: one fighter, one miner, one energy pack (ORBITAL_DROP, item 2)
- MISSING: Orbital navigation: a rotating globe shows the target and the orbiting dropship. The player clicks the planet to pick a destination. Orbit and planet turn independently. (ORBITAL_DROP, item 3)
- MISSING: Drop window: launch is blocked unless the target is inside a window of plus or minus 0.26 rad of the gateway's line (ORBITAL_DROP, item 3)
- MISSING: Time-warp to the window, for quick testing (ORBITAL_DROP, item 3)
- MISSING: Atmospheric entry: the player steers left and right (A/D, arrow keys or a slider) against turbulence. Fuel burns each tick. Heavier hulls have less steering authority. The descent passes upper atmosphere, then cloud turbulence, then low airspace. (ORBITAL_DROP, item 4)
- MISSING: Surface heist: crystal deposits to mine, carry mass and space, fuel, growing attacker pressure over time, and dropship hull (ORBITAL_DROP, item 5)
- MISSING: Ascent: costs energy and leaves the dropship vulnerable. Ships and cargo come back only if the carrier survives. (ORBITAL_DROP, item 6)
- MISSING: If the dropship is lost, a local rescue contract is drafted (ORBITAL_DROP, item 6)
- MISSING: Rescue board: sealed (blind) bidding by rescuers (ORBITAL_DROP, "Explicit feature boundaries", bullet 4)
- MISSING: Combat HUD: selected ship's stats and weapon details, plus a small class-selection dock (hidden in Fleet, Carrier, stress and narrow screens) (ORBITAL_DROP, "Other integration changes")

### 2. CONTINUOUS_SALVAGE_FLEET_BUILDER_AND_PHONE.md

- CONFLICT: Modular ship builder: ships are assembled by attaching blocks to sockets (18 block types, five presets, socket categories). An attach is rejected when the socket category does not match. (CONTINUOUS_SALVAGE, "Implemented", bullet 1)
- MISSING: Each socket has a subtree mass limit. Detaching a block also detaches everything hanging below it. (CONTINUOUS_SALVAGE, "Implemented", bullet 1)
- MISSING: A capital dropship carries up to 4 smaller craft in its hold (CONTINUOUS_SALVAGE, "Implemented", bullet 1)
- MISSING: Salvage craft: cutter (flying passes that shave fragments), hauler (grabs larger chunks), deployable mining drone (returns cargo after a moving pass) (CONTINUOUS_SALVAGE, "Implemented", bullet 3)
- MISSING: Salvage craft have a battery and a load limit. Cargo is extracted or, if the craft cannot get out, the craft is stranded. (CONTINUOUS_SALVAGE, "Implemented", bullet 3)
- CONFLICT: No-stop rule: a salvage craft that stops on the surface turns to crystal (CONTINUOUS_SALVAGE, "Implemented", bullet 3)
- MISSING: Four-craft bay: craft embark and disembark. Ship-to-ship hangar fitting. (CONTINUOUS_SALVAGE, "Proposed, NOT yet connected")
- MISSING: Scale-specific load ratings and collision volumes for ships. Initial mass rules are a structural model, not final physics. (CONTINUOUS_SALVAGE, "Proposed, NOT yet connected", bullet 2)

### 3. MINI_MMO_V1_2026-11-29.md

- MISSING: Seven-page orbital launcher: Home, Hangar, Market, Manifest, Contracts, Fleet, Descent. The game server becomes a small persistent MMO environment. (MINI_MMO_V1, "Owner-approved direction")
- MISSING: Fleet-owned ships require a configured minimum fleet rank (MINI_MMO_V1, "Owner-approved direction")
- CONFLICT: Command gate: fleet rank (this source) vs REP (rundown) (MINI_MMO_V1, "Owner-approved direction"; rundown section 9)
- MISSING: Taxes on player or fleet income, as a future service (MINI_MMO_V1, "Owner-approved direction")
- MISSING: Faction technology, as a future service (MINI_MMO_V1, "Owner-approved direction")
- MISSING: Honor bids, as a future service (MINI_MMO_V1, "Owner-approved direction")
- MISSING: Ancient crystal missions, as a future service (MINI_MMO_V1, "Owner-approved direction")
- MISSING: Player and fleet storage, as a future service (MINI_MMO_V1, "Owner-approved direction")
- MISSING: Carrier bay: the owner can open and close the bay. Authorised inbound Rooks of that carrier dock at the rear bay on approach, with a relative-velocity check and protection for outgoing ships. An enemy ship cannot dock. (MINI_MMO_V1, "Implemented in this build", sortie.js bullet)
- MISSING: Cross-pilot docking, fleet contracts and dynamic docking grants (MINI_MMO_V1, "Implemented in this build", sortie.js bullet)
- MISSING: Re-drop: an extracted carrier can descend again through an open window. Same world and IDs. Energy is not refilled. Destroyed ships are not respawned. Surviving craft and cargo are kept. Market listings in a hold block the re-drop until cancelled or sold. (MINI_MMO_V1, "Implemented in this build", bullet 10)
- MISSING: Deployment HUD: a compact bottom strip for the selected ship, showing carrier bay state, aboard count, energy, cargo, ascent and window, self-destruct and ship selection. No large market or manifest panel over combat. (MINI_MMO_V1, "Implemented in this build", bullet 8)
- MISSING: Self-destruct command for a ship (MINI_MMO_V1, "Implemented in this build", bullet 8; deployment-hud.js)
- MISSING: A test economy stays at fixed prices (MINI_MMO_V1, "Compatibility and rollout")
- MISSING: A fleet that is fully killed has no ships left until acquisition or repair services exist (MINI_MMO_V1, "Compatibility and rollout")
- CONFLICT: Fixed roster: after the first all-ready gate, no new players can join. A player recovers their seat with the same browser profile. (MINI_MMO_V1, "Implemented in this build", bullet 11)

### 4. GEOGRAPHIC_WEATHER.md

- CONFLICT: Weather runs in three tiers: one planetary process (circulation, season, pressure, storm fronts), one regional coordinator for a coarse grid, and local tile workers for fine tiles near ships (GEOGRAPHIC_WEATHER, "Weather ownership and recovery"; "R5 layer mapping")
- MISSING: Update cadences: planetary circulation every 5000 ms; regional weather default 750 ms (range 350 to 4000 ms); local tiles default 350 ms (range 16 to 4000 ms, adjustable live by the host) (GEOGRAPHIC_WEATHER, "R5 layer mapping" and "Settings")
- MISSING: Season: the planetary tier advances a season as well as circulation and pressure (GEOGRAPHIC_WEATHER, "Weather ownership and recovery", bullet 2)
- MISSING: Coarse grid: 48 by 24 longitude-by-latitude tiles, split into 2 by 2 geographic regions. Local tiles use a shared 3 by 3 lattice per tile. (GEOGRAPHIC_WEATHER, "Settings and diagnostics" and "R5")
- MISSING: Regions stay whole. The regional coordinator gives the largest active regions first to the least-loaded worker, and a region moves as a whole when its worker changes. (GEOGRAPHIC_WEATHER, "Run locally")
- MISSING: Weather keeps running while combat is paused. An unattended skirmish uses coarse weather only. (GEOGRAPHIC_WEATHER, "Weather ownership and recovery", bullet 2)
- MISSING: Weather influences ship speed, combat targeting range, lock quality, energy use, and the launch and impact of weapons. Only the strongest applicable directional crossing applies, and it is used once. (GEOGRAPHIC_WEATHER, "Weather ownership and recovery", bullet 6)
- MISSING: Significant combat detonations push the weather. A detonation gives a bounded environmental impulse. Large accumulated effects change regional pressure and can feed back to the planetary tier. Effects decay. (GEOGRAPHIC_WEATHER, "Weather ownership and recovery", bullet 5)
- MISSING: A successful salvage cut can disturb the local weather (GEOGRAPHIC_WEATHER, "Weather ownership and recovery", bullet 7)
- MISSING: Cutter battery cost depends on the weather at the cut site. With no weather sample, the lab uses the selected zone. (GEOGRAPHIC_WEATHER, "Weather ownership and recovery", bullet 7)
- MISSING: Interest tiles: a buffer of 0 to 2 tiles (default 1) around each ship and its predicted position, predicted up to 750 ms ahead (GEOGRAPHIC_WEATHER, "Settings" and "Weather ownership", bullet 3)
- MISSING: The flat battle arena maps onto a longitude and latitude domain: longitude wraps, latitude reflects over the poles, and the global width is twice the weather-world height. Combat has no interactive globe view or zoom into geographic sectors. (GEOGRAPHIC_WEATHER, "The globe is a mathematical..." (last section))

### 5. ARCHITECTURE_DECISIONS.md

- CONFLICT: Deterministic 30 Hz simulation (about 33 ms per step) (ARCHITECTURE_DECISIONS, "AD-002")

### 6. CIRCULAR_MINING_CONTRACT.md

- MISSING: Rook mining beam: on by default on Rooks, can be switched off. It checks the ship's position and heading after movement, then picks the nearest live crystal in its cone (ties broken by ID). Nonfatal fire does not stop it. Dead or aboard ships cannot mine. (CIRCULAR_MINING, "Beam behavior and fixture values")
- MISSING: Beam test values (not balance decisions): range 220 units; cone half-angle 0.65 rad; mining rate 16 minerals per second at the centre, falling in a straight line to 25% at the cone edge. Fractional work carries in the checkpoint and is cleared when the target changes. (CIRCULAR_MINING, "Beam behavior and fixture values")
- MISSING: Hold capacity: Rook 60 minerals; dropship test capacity 240 (CIRCULAR_MINING, "Beam behavior and fixture values", bullet 3)
- MISSING: Wreck crystal yield: wreck minerals = the ship's existing cargo + floor(hull material value / 2). Test material values: Rook 100, dropship 400. The 50% conversion applies once only. (CIRCULAR_MINING, "Deploy and loss transactions", paragraph 2)
- MISSING: Passengers still aboard a carrier when it is lost convert to crystal separately, once they finish crystallising (CIRCULAR_MINING, "Deploy and loss transactions", paragraph 2)
- MISSING: Cargo has two states: aboard and surface. Deploying moves a hold from aboard to surface and creates no minerals. (CIRCULAR_MINING, "Deploy and loss transactions", paragraph 1)
- MISSING: Minerals are not spendable until they are extracted to orbit (CIRCULAR_MINING, "No extraction or orbit")
- MISSING: Contested stock: the cargo service serves requests in one order (ID order at equal time). Each grant is capped by available stock and remaining hold space. A full hold stops mining. (CIRCULAR_MINING, "Beam behavior" and "Cargo serializes contested requests")

### 7. CIRCULAR_EXTRACTION_CONTRACT.md

- MISSING: Docking: a Rook must be alive and within 85 world units of its own alive carrier, which must still be in surface phase. The same pilot must own both. (CIRCULAR_EXTRACTION, "Physical lifecycle", paragraph 1)
- MISSING: Carrier loss destroys craft aboard as well as craft not yet released (CIRCULAR_EXTRACTION, "Physical lifecycle", paragraph 1)
- MISSING: Ascent is a 12 simulation-second abstract test transition. The carrier stays vulnerable on surface movement during it. Abort returns to the surface. Closing the window during ascent also returns to the surface, with no orbital transfer. (CIRCULAR_EXTRACTION, "Physical lifecycle", paragraph 2 and "The window")
- MISSING: Drop window: open for 1,200 simulation seconds, then closed for 1,200, starting open. Pausing the game freezes it. (CIRCULAR_EXTRACTION, "Physical lifecycle", paragraph 3)
- MISSING: Arriving phase: after the window, the carrier becomes "arriving" and stays alive. Remote hits and passenger losses from the tick before are resolved first. Only a surviving carrier becomes "extracted". (CIRCULAR_EXTRACTION, "Physical lifecycle", paragraph 3)
- MISSING: Extraction set: only the carrier, its remaining launch queue and the craft docked to it come up. Craft left on the surface keep playing. (CIRCULAR_EXTRACTION, "Physical lifecycle", paragraph 4)
- CONFLICT: Players left on the ground: the source says they keep playing; the rundown says they must call in supplies (CIRCULAR_EXTRACTION, "Physical lifecycle", paragraph 4; GAME_DESIGN_RUNDOWN section 3)
- MISSING: Extracted craft cannot abort back to the surface or re-enter the round. Pilot controls cannot run them. (CIRCULAR_EXTRACTION, "Physical lifecycle", paragraph 4)
- MISSING: Each pilot's orbital station holds up to 120 minerals. Holds are finite. Arrival does not empty holds. Unload moves only up to the station's free capacity; the rest stays aboard. (CIRCULAR_EXTRACTION, "Orbital economy", paragraph 1)
- MISSING: Test sale price: one credit per mineral, whether aboard or stored (CIRCULAR_EXTRACTION, "Orbital economy" and header bullet 4)

### 8. CIRCULAR_DEPLOYMENT_CONTRACT.md

- MISSING: Each pilot's dropship carries three Rooks by default in the lobby. The engineering fixture accepts 1 to 8 Rooks per pilot. (CIRCULAR_DEPLOYMENT, "Configuration and ownership")
- MISSING: Sequential release: each craft leaves only after the previous live craft clears the hull-plus-ship radius. No fixed delay. (CIRCULAR_DEPLOYMENT, "Physical lifecycle and ordering", paragraph after step 6)
- MISSING: Timed release: the same clearance condition, plus at least 60 simulation seconds between release starts. The first release is at tick 0 in both modes. A pause freezes the release clock. (CIRCULAR_DEPLOYMENT, "Physical lifecycle and ordering", paragraph after step 6)
- MISSING: A released craft appears at the rear opening inside the hull, facing outward, with no spawn immunity timer (CIRCULAR_DEPLOYMENT, "Physical lifecycle and ordering", step 3)
- MISSING: Craft aboard a carrier are not separate targets. They follow the carrier and are hidden until released. (CIRCULAR_DEPLOYMENT, "Physical lifecycle and ordering", paragraph 1)
- MISSING: Carrier death kills every craft still aboard. Craft already released survive the carrier's loss unless damaged on their own. (CIRCULAR_DEPLOYMENT, "Physical lifecycle and ordering", step 5)
- MISSING: Self-destruct: a player selects an available ship and confirms it. Craft aboard it are destroyed at the same committed boundary. (CIRCULAR_DEPLOYMENT, "Physical lifecycle and ordering", paragraph 3)
- CONFLICT: Normal descent: the source's remaining gates list normal descent as still open. The owner believes descent is already built (WO 13c). (CIRCULAR_DEPLOYMENT, "Acceptance and remaining gates"; GAME_DESIGN_RUNDOWN section 3; WO 13c)

### 9. TWO_WORKER_GAME_AND_AI_TOGGLE.md

- MISSING: Ship AI toggle ("Ship AI enabled" in the Simulation settings). Off by default. Changing it changes the server simulation and reaches every connected screen. (TWO_WORKER_GAME_AND_AI_TOGGLE, "Launch choices", bullet 1)
- MISSING: With AI off, these still run: player commands, momentum and steering physics, projectiles, weapons fired by explicit player actions, damage and hazards. These are off: automated steering decisions, auto-gunnery and auto missile fire. (TWO_WORKER_GAME_AND_AI_TOGGLE, "Launch choices", bullet 1)
- CONFLICT: Simulated time: the conductor ticks every 75 ms (13.3 Hz) but the simulation step (dt) is 30 Hz, so at speed 1 simulated time runs slower than real time (TWO_WORKER_GAME_AND_AI_TOGGLE, "Correctness and architectural restrictions", bullet 1)

### 11. GRAPHICS_PASS_GAS_AND_GPU_FX.md

- MISSING: Mine-layer ship (named as a concept, not implemented in this pass) (GRAPHICS_PASS, "Scope and compatibility")
- MISSING: Ships drawn as LEGO-style modular silhouettes, kept from the earlier pass (GRAPHICS_PASS, "Scope and compatibility")
- MISSING: Gas veil over ships: a translucent layer of the four weather gases above ships and bullets, at half resolution. Default opacity 16%, adjustable 0 to 40%. (GRAPHICS_PASS, "Implemented", item 3)

### Chunk 1: lines 1 to 300

- MISSING: Owner requirement: a planet-wide pause on a relevant weather failure. The pause covers the simulation and window clocks together and resumes from a consistent boundary. (EGM review, "Proposed architecture" (weather/world clock row) and R5)
- MISSING: Extraction is the settlement point. A successful extraction authorises settlement. Returning to the menu or starting ascent does not. The physical extraction and the pending transfer are saved together. A contract chooses entitlement but does not make unextracted cargo safe. (EGM review, "Proposed architecture", paragraph after the table)
- MISSING: Supply procurement: the requester buys or reserves the supply; the pilot receives scoped pickup authority (EGM review, R4 and "Decisions", item 1)
- MISSING: Single-load fee is all-or-nothing for a genuine, tracked attempt. What counts as a qualifying attempt (retreat, cancellation, deliberate loss, retries) and when the full fee is released are open. (EGM review, R4 and "Decisions", item 1)
- MISSING: Mineral accounting: the 50% wreck-material conversion versus crystal stock and beam yield. Whether intact-component recovery is in the first slice is open. Each factor applies once. (EGM review, R3 and "Decisions", item 2)
- MISSING: Artificial fields: the full positive and negative effect table and rounding are open. The owner chose 16%; the question is 16% versus a literal half of 34%. The oldest-field and native-type rules stand. (EGM review, R7 and "Decisions", item 3)
- CONFLICT: "Fleet" now means clan. Clan, personal ship roster, pilot principal and mission permissions need separate names. (EGM review, R9)
- MISSING: Circular Drop slice: all pilots insert at the same time, and each pilot is extracted individually. Team lobby, vulnerability and current mining are also required. (EGM review, "Ranked integration sequence", order 5)
- MISSING: Lifecycle states are separate: dropship departure, personal extraction or abandonment, market access, and next-drop readiness (EGM review, "Decisions", final paragraph)

### Chunk 2: lines 301 to 599

- CONFLICT: Circular Drop lobby is closed and team-configurable (EGM review, Appendix D, first paragraph; Target lines 13 to 17)
- MISSING: Synchronised departure: the next drop starts once every pilot is ready (EGM review, Appendix D, first paragraph; Appendix D C6)
- MISSING: Surface fleet-building mode, using personal manufacturing carriers, where a side wins by destroying the enemy carrier (EGM review, Appendix D, first paragraph)
- MISSING: The starter mining beam takes the same native-type penalty (EGM review, Appendix D, paragraph 2)
- MISSING: Artificial fields: the oldest field covering a location applies to everyone. Terrain blocks it. A successor field takes over at once. (EGM review, Appendix D, paragraph 2; Appendix C)
- MISSING: Recharge access: separate adjustable, cumulative supplier-energy tiers. Guaranteed contracts can override ordinary controls. (EGM review, Appendix D, paragraph 2)
- MISSING: Orbital passage needs the gateway and the right ship technology. The shell is otherwise impassable. A missed window requires a manually controlled return. (EGM review, Appendix D, paragraph 3)
- MISSING: Window schedule starts at 20 minutes open, then 20 minutes closed (EGM review, Appendix D, paragraph 3)
- MISSING: An airdrop contract completes at release. One genuine single-load attempt earns the whole delivery fee, whether or not ship-loss cover applies. (EGM review, Appendix D, paragraph 3; Appendix C, Z5)
- MISSING: Contract outages: combat keeps running during a settlement-only outage. The policy for a contracts-only outage (energy guarantees, pickup grants, amendments) is still undefined. (EGM review, Appendix C, Z4; Appendix D, C5)
- MISSING: Forced retreat from a contract, and a human dispute staffing model, are not approved (EGM review, Appendix C, Z5)
- MISSING: Once a pilot personally departs, they cannot return to the drop. Market access comes at dropship departure. (EGM review, Appendix D, C6)
- MISSING: Circular Drop insertion starts all ships on a common native radiation (EGM review, Appendix C, Z1 (citing target lines 195 and 433))
- CONFLICT: AI default: the original default is solo play with AI on. TWO_WORKER_GAME_AND_AI_TOGGLE says AI defaults to OFF. (EGM review, Appendix C, Z6 (citing target line 46); TWO_WORKER_GAME_AND_AI_TOGGLE, "Launch choices")

### Chunk 3: lines 600 to 899

- MISSING: Drop into a battle already in progress (EGM review, Appendix I, L13 (answers 1 to 3))
- MISSING: Radiation is the main limit on travel (EGM review, Appendix I, L13 (answers 1 to 3))
- MISSING: Circular Drop is the controlled vertical slice. Teams are set in the lobby. The participating players land together, and outside entrants are excluded. The live drop-in rule applies outside the slice. (EGM review, Appendix I, L14 (answers 4 and 5))
- CONFLICT: Orbit is a menu-based abstraction for now. Look at the earlier orbital interface before designing another. (EGM review, Appendix I, L15 (answers 6 to 8))
- CONFLICT: Contested outcomes: the owner's first-come-first-served suggestion, and a reproducible server order proposed by the reviewers (EGM review, Appendix I, L16 and L26 (answers 9 to 13 and 25 to 29); CIRCULAR_MINING_CONTRACT)
- MISSING: On broker failure, pause with an error until recovery (EGM review, Appendix I, L17 (answers 14 to 16))
- MISSING: Planetary manufacturing, if allowed later: a ship gets a UID and its ownership is recorded at its surface location. Moving it to orbit needs physical extraction. (EGM review, Appendix I, L23 (answers 17 to 19))
- MISSING: Finite, expandable orbital storage: players may sell minerals for credits or keep them in storage (EGM review, Appendix I, L24 (answers 20 and 21))
- MISSING: Direct player-to-player trades are future work (EGM review, Appendix I, L25 (answers 22 to 24))
- MISSING: Some parts bind on installation, to protect custom builds (EGM review, Appendix I, L25 (answers 22 to 24))
- MISSING: A dropship can extract a full load while its pilot stays planetside. The pilot can fill another ship and request a contracted pickup. (EGM review, Appendix I, L25 (answers 22 to 24))
- MISSING: Choosing abandonment self-destructs the remaining ships. A player may instead stay until death or extraction. (EGM review, Appendix I, L25 (answers 22 to 24))
- MISSING: Crossing from upper atmosphere into orbit is the only live-world export boundary for ships and materials. Modes without evacuation export nothing. (EGM review, Appendix I, L25 (answers 22 to 24))
- MISSING: Natural and wreck crystals use the same beam (EGM review, Appendix I, L26 (answers 25 to 29))
- MISSING: Wreck accounting counts construction value, surviving parts and cargo. An intact recovered item is not counted a second time as crystal. (EGM review, Appendix I, L26 (answers 25 to 29))
- MISSING: A miner earns its own contribution per second, and a full hold stops mining (EGM review, Appendix I, L26 (answers 25 to 29))
- MISSING: Field transfers: docking, a transfer module, physical jettison and pickup (EGM review, Appendix I, L27 (answers 30 to 32))
- MISSING: A contracted pickup by B for A binds the covered cargo. Otherwise B acquires cargo on handoff, and may give it back to A in orbit once trading is available. (EGM review, Appendix I, L27 (answers 30 to 32))
- MISSING: The hull is the ship's identity. The blueprint governs visuals, spatial fit, hits, power and salvage. (EGM review, Appendix I, L33 (answers 33 to 37))
- MISSING: Hangars count loaded mass. Nested carriers may carry ships inside them. (EGM review, Appendix I, L33 (answers 33 to 37))
- MISSING: Ship switching is instant (EGM review, Appendix I, L34 (answers 38 to 40))
- MISSING: Base ship commands: set heading, retarget, dock, self-destruct, select weapon. More commands are invited. (EGM review, Appendix I, L34 (answers 38 to 40))
- MISSING: Landing sites must be physically reachable (EGM review, Appendix I, L35 (answers 41 to 44))
- MISSING: Descending ships exist in the live world and are seen by downward sensors, weapons and allied links (EGM review, Appendix I, L35 (answers 41 to 44))
- MISSING: Surface detection needs range, altitude and suitably oriented sensors, or shared contacts. Contacts last only while coverage is valid. (EGM review, Appendix I, L35 (answers 41 to 44))
- MISSING: No descent abort for now. During ascent, reduce throttle and land gently to abort. (EGM review, Appendix I, L36 (answers 45 to 48))
- MISSING: Low-altitude dropship hops burn heavy energy in high gravity. Replacement energy must be delivered. (EGM review, Appendix I, L36 (answers 45 to 48))
- MISSING: Rescue needs a dock request, acceptance and open doors (EGM review, Appendix I, L36 (answers 45 to 48))
- MISSING: Player-made permanent environmental changes are deferred, with possible future construction (EGM review, Appendix I, L37 (answers 49 to 52))
- MISSING: Weather service loss freezes its last state (EGM review, Appendix I, L37 (answers 49 to 52))
- MISSING: Separate altitude layers, with lower data rates between layers (EGM review, Appendix I, L38 (answers 53 to 56))
- MISSING: Pending payouts allow other play and use of settled funds, subject to one active session and confirmed departure (EGM review, Appendix I, L44 (answers 57 to 61))
- MISSING: After an authoritative server failure, pause the affected play, restore a fallback, and process outstanding accepted commands oldest first before play resumes (EGM review, Appendix I, L44 (answers 57 to 61))
- MISSING: Operator dashboard priorities: bus congestion, command path, service failures, and ownership lookup (EGM review, Appendix I, L45 (answers 62 to 64))
- MISSING: Rollback preserves all committed player transactions (EGM review, Appendix I, L45 (answers 62 to 64))
- MISSING: Circular Drop must show landing, mining, fighting, mining again, and launching ships (EGM review, Appendix I, L46 (answers 65 to 68))
- MISSING: Preserve existing ship designs and silhouettes (EGM review, Appendix I, L46 (answers 65 to 68))
- MISSING: Radiation questions, open: how long a fresh starter ship survives its worst field, and how fast a pilot can reach safety after the first warning (EGM review, Appendix I, L75 (question 1))
- MISSING: Radiation questions, open: which trip a fresh starter ship must make (one-way, round trip, or one needing a delivered battery or escort) (EGM review, Appendix I, L76 (question 2))
- MISSING: Radiation questions, open: must an opening through a dangerous band always exist, or may a storm isolate a battle until it moves (EGM review, Appendix I, L77 (question 3))
- MISSING: Radiation questions, open: may a pilot descend into a field its ship cannot survive, and what does the orbital menu show first (EGM review, Appendix I, L78 (question 4))
- MISSING: Radiation questions, open: in an overlap, does the pilot feel both fields, the stronger one, or a seam hazard? What happens at equal strength? (EGM review, Appendix I, L79 (question 5))
- MISSING: Radiation questions, open: can a ship shelter others in its own field, and whose battery pays (EGM review, Appendix I, L80 (question 6))
- MISSING: Radiation questions, open: is protection fixed by installed gear for a sortie, and can mixed gear cover two types (EGM review, Appendix I, L81 (question 7))
- MISSING: Radiation questions, open: when radiation weakens a shot, which field counts (gun, path, target, or a combination), and does it also affect the mining beam (EGM review, Appendix I, L82 (question 8))
- MISSING: Radiation questions, open: which weapons stay reliable in a hostile field, and what carries the disadvantage (ammunition, energy, range, accuracy or damage) (EGM review, Appendix I, L83 (question 9))
- MISSING: Radiation questions, open: can a dropship fly above a dangerous band, and what altitude, energy cost or exposure makes the detour a real choice (EGM review, Appendix I, L84 (question 10))
- MISSING: Radiation questions, open: which storm pairs make crystals, which trigger other events, and what players see before each (EGM review, Appendix I, L85 (question 11))
- MISSING: Radiation questions, open: can a long-lived seam make new crystals after a miner clears it, and does it need new weather movement (EGM review, Appendix I, L86 (question 12))
- MISSING: Radiation questions, open: how much a pilot learns by sight, from their own sensors, or from an ally, and which warnings reach a new player without a sensor module (EGM review, Appendix I, L87 (question 13))
- MISSING: Radiation questions, open: does exposure build across repeated crossings or stop on exit, and which effects recover (EGM review, Appendix I, L88 (question 14))
- MISSING: Radiation questions, open: if weather freezes during an outage, should exposure keep counting from the last field, or should exposure and rewards pause together (EGM review, Appendix I, L89 (question 15))
- MISSING: Ruling: players can change their ship's core radiation type in orbit. The core type is a setting; its permanent identity and physical form are open. (EGM review, Appendix I, L104 (ruling of Nov 25))
- MISSING: Ruling: players may land during storms and see live weather during descent (EGM review, Appendix I, L106 (ruling of Nov 25))
- MISSING: Ruling: coverage can be 360 degrees, or can trade arc width for longer directional support (EGM review, Appendix I, L106 (ruling of Nov 25))
- MISSING: Ruling: weapons can weaken or strengthen in flight in the local radiation, and may give a bonus for changing radiation type (EGM review, Appendix I, L108 (ruling of Nov 25))
- MISSING: Ruling: some mining beams interact with radiation (EGM review, Appendix I, L108 (ruling of Nov 25))
- MISSING: Seam-crossing bonus: qualification, stacking and energy accounting are open (EGM review, Appendix I, L108 (ruling of Nov 25))
- MISSING: Endurance at identical throttle and load: a battery sustains 100 s in matched colour, 67 s in an adjacent colour, and 34 s in the opposite colour (EGM review, Appendix I, L114 (owner clarification))
- MISSING: Artificial dropship protection keeps the underlying radiation type and halves the mismatch penalty. Under one protective field, the results are 100%, 83.5% and 67%. (EGM review, Appendix I, L114 (owner clarification))

### Chunk 4: lines 900 to 1199

- MISSING: Mining-beam damage modifier applies to crystal health. No mineral yield per point of health was specified. (EGM review, Appendix I, L116 (owner clarification))
- MISSING: Overlapping fields: at a location, native radiation stays in effect. Only the first artificial field already covering that location affects a unit there. Later fields add no protection, and two overlapping protective cones in opposite radiation still give 67%. (EGM review, Appendix I, L120 (owner clarification))
- MISSING: Field handoff: when the active artificial field stops covering a location, the next-oldest field still covering it takes effect at once. With no artificial cover left, only native radiation applies. (EGM review, Appendix I, L124 (owner ruling))
- MISSING: Artificial fields affect everyone inside them, including enemies, and the first covering field applies regardless of allegiance (EGM review, Appendix I, L130 and L131 (answers 1 and 2))
- MISSING: Emitter colour can contradict the ship, giving a negative or positive effect. The earlier table that treats every artificial field as beneficial is conditional. (EGM review, Appendix I, L132 (answer 3))
- MISSING: Emitter rotation: fast hull rotation is the latest direction. Fixed emitters follow the hull. Gimballed emitters move more slowly relative to the hull. Rates are set per module and tested in play. (EGM review, Appendix I, L133, L158 and L189 (answers 4, 20 and 31))
- MISSING: Artificial projection is horizontal only, and terrain blocks it. Support cannot reach behind a ridge. (EGM review, Appendix I, L134 and L157 (answers 5 and 19))
- MISSING: Recharge allocation depends on the module. Equal sharing, nearest-first and farthest-first are proposed. Manual priority suits large multicrew vessels. Dropships use their installed allocation. (EGM review, Appendix I, L135 (answer 6))
- MISSING: Native radiation changes when a boundary passes the ship's centre. Each boundary between two types gives a mildly damaging discharge zone. Lingering or crossing it repeatedly is dangerous. (EGM review, Appendix I, L136 (answer 7))
- MISSING: Core mismatch percentages stay fixed. Storm severity changes how much a storm interferes with nearby types and how many effects it triggers. (EGM review, Appendix I, L137 (answer 8))
- MISSING: A missed extraction window leaves the players planetside until the next window, after an unspecified interval (EGM review, Appendix I, L138 (answer 9))
- MISSING: Radiation discourages long-distance travel and the concentration of differently outfitted fleets in one area (EGM review, Appendix I, L138 (answer 9))
- MISSING: The surface radiation occupies its own altitude layer. Ships may climb above it at high energy cost. (EGM review, Appendix I, L139 (answer 10))
- CONFLICT: Players can zoom into live weather on the orbital map before committing. In-game forecasts are deferred. Third-party forecasting is a possible future. (EGM review, Appendix I, L141 (answer 12))
- MISSING: Detailed mining-beam path behaviour is deferred (EGM review, Appendix I, L143 (answer 14))
- MISSING: Special weapons grow or weaken with time spent in a radiation type. Crossing bonuses are rare. A weapon-specific maximum applies, and exposure duration and crossing records are kept on worker handoff (proposed). (EGM review, Appendix I, L144 (answer 15))
- MISSING: The starter beam has a flat, predictable response. Its interaction with the ship-level weapon penalty still needs clarifying. (EGM review, Appendix I, L145 and L160 (answers 16 and 22))
- MISSING: Choosing the generator or core radiation type in orbit is free. Equipment may respond differently to the chosen type. (EGM review, Appendix I, L146 (answer 17))
- MISSING: Harmful artificial-field case: remaining effectiveness is halved (17% from the agreed 34%). The owner called this 16%. The owner marked it as a provisional playtest value, with a full composition table still open. (EGM review, Appendix I, L156, L188 and L203 (answers 18 and 30))
- MISSING: Recharge serves allies only. Artificial radiation effects apply to everyone within the active field, regardless of allegiance. (EGM review, Appendix I, L159 (answer 21))
- MISSING: The planet rotates under the orbital window. Landing on the far side gives more time, because the landing area is carried toward the departure side. Delaying extraction is a push-your-luck choice. (EGM review, Appendix I, L161 (answer 23))
- MISSING: A ship must reach orbit before its window closes. Starting an ascent before closure is not enough. (EGM review, Appendix I, L162 (answer 24))
- MISSING: Supply ships may descend outside the window, take heavy damage and wait for the next window. Damage source, delivery ownership and control are open. (EGM review, Appendix I, L163 (answer 25))
- MISSING: Window timing: 20 minutes of availability at a location, then 20 minutes unavailable, repeating every 40 minutes. More windows may open according to population. (EGM review, Appendix I, L164 and L190 (answers 26 and 32))
- MISSING: Circular Drop includes an orbital window (EGM review, Appendix I, L165 (answer 27))
- MISSING: Pause the whole planet on a weather service failure. The pause covers movement, combat, mining, energy drain and the extraction countdown together, from one planet clock. (EGM review, Appendix I, L166 and L193 (answers 28 and 35))
- MISSING: A ship that misses its window must return to the surface. The control behaviour on the return is open. (EGM review, Appendix I, L191 (answer 33))
- MISSING: Supply ships are flown by other players (EGM review, Appendix I, L192 (answer 34))
- MISSING: The outer atmosphere is a merged radiation shell, impassable outside the gateway passage. It causes damage outside the window. Its damage rate is unspecified. (EGM review, Appendix I, L192 and L212 and L218 (answers 34, 38 and 43))
- MISSING: The orbital gateway is a ring of several crystal-built stations. Passage geometry is open. (EGM review, Appendix I, L213 (owner revision))
- MISSING: The station ring creates a very large opening, miles wide. Exact dimensions are unspecified. (EGM review, Appendix I, L241 (answer 54))
- MISSING: Additional windows are open to everyone. Advance announcements are accepted, and announced closing times are honoured when the population falls. (EGM review, Appendix I, L194 (answer 36))
- MISSING: Open gateway questions: physical aperture versus regional corridor; which ships may reach orbit; whether gateways can be attacked or blocked; damage to descent outside the window; manual versus automatic return when the deadline is missed (EGM review, Appendix I, L205)
- MISSING: Supply crews travel sideways inside the upper atmosphere in smaller atmospheric supply ships, then land or drop cargo at the destination. The trip is longer. Entry and recovery of these ships need clarifying. (EGM review, Appendix I, L212 (answer 38))
- MISSING: An ascent guidance display shows a reachable corridor and estimated arrival time (EGM review, Appendix I, L214 (answer 39))
- MISSING: Ships without dropship-capable ascent technology must be carried. Ships are designed for particular operating regions. Energy and thrust alone do not give orbital capability. (EGM review, Appendix I, L215 (answer 40))
- MISSING: Combat is allowed during ascent and descent. The gateway cannot be touched. All ships in the high-altitude transition share one plane. Station collision and weapon behaviour are unspecified. (EGM review, Appendix I, L217 (answer 42))
- MISSING: Mixed deliveries of replacement ships, ammunition, repair parts and energy, within cargo limits (tentatively accepted) (EGM review, Appendix I, L219 (answer 44))
- MISSING: Recharge access is a policy the pilot selects in the field, with example thresholds: under 25 for squad, under 50 for faction, under 75 for fleet and under 99 for allies. Thresholds use the supplier's remaining stored energy (owner's answer 48). Tiers are cumulative (answer 60). The 99% figure is not a charge ceiling (answer 49). Group accumulation and cutoff behaviour are open. (EGM review, Appendix I, L220, L226, L228, L236, L237 and L252 (answers 45, 48, 49 and 60))
- MISSING: Generation cannot keep up with the planetary shield drain. Generation continues, but stored energy is depleted. Net rates are balance parameters. (EGM review, Appendix I, L221 (answer 46))
- MISSING: A short synchronised countdown runs before the planet resumes after recovery (EGM review, Appendix I, L222 (answer 47))
- MISSING: Supply designs: expensive ships can do both atmospheric supply and orbital transit. Cheaper atmospheric craft are released from carriers and rely on carriage to return. (EGM review, Appendix I, L238 (answers 50 and 51))
- MISSING: Supply cargo is dropped in a predesignated area and may be intercepted or collected. Existing contracts govern covered cargo. Completion criteria are open. (EGM review, Appendix I, L239 (answer 52))
- MISSING: Players may stay on the shared high-altitude plane to escort or ambush supply traffic while sustaining their energy (EGM review, Appendix I, L240 (answer 53))
- MISSING: Delivery completion and method are set per contract. Airdrops have quantity and item-type limits. Heavy items need landing and physical unloading, or they are damaged or destroyed. (EGM review, Appendix I, L247 (answer 55))
- MISSING: Partial acceptance is set in the contract. A universal proportional-payment default is not confirmed. (EGM review, Appendix I, L248 (answer 56))
- MISSING: Supply jobs: the requester makes a deposit, and the delivering player buys supplies with it. Deposit custody, spending limits, unused funds and loss allocation are open. (EGM review, Appendix I, L249 (answer 57))
- MISSING: The requester may propose a new drop area, and the delivering pilot must accept the change (EGM review, Appendix I, L250 (answer 58))
- MISSING: A parachute cargo pod can be caught by a ship (EGM review, Appendix I, L251 (answer 59))
- MISSING: Support contracts may temporarily authorise recipients outside the supplier's normal groups. Whether that overrides the energy reserve cutoff is unspecified. (EGM review, Appendix I, L253 (answer 61))
- MISSING: Fleet means a clan. "Personal ships" means one player's own collection. Clan membership alone gives no permission to control another player's ships. (EGM review, Appendix I, L254 (answer 62))
- MISSING: Server-held purchase funding, restricted to the agreed supplies (EGM review, Appendix I, L264 (answer 63))
- MISSING: Partial delivery is acceptable only if it fits in one load. The owner raised reimbursement when a supplier is shot down. (EGM review, Appendix I, L265 (answer 64))

### Chunk 5: lines 1200 to 1530 (end of file)

- MISSING: Loss and reimbursement rules are contract-dependent (answer 65) (EGM review, Appendix I, L266 (answer 65))
- MISSING: Delivery-fee reservation and release: delegated for recommendation (answer 66) (EGM review, Appendix I, L267 (answer 66))
- MISSING: An agreed airdrop fulfils the delivery when correctly dropped in the designated area. Recipient absence, death, a missed catch, or later ground crystallisation do not reverse it. This replaces the earlier idea that crystallisation fails an airdrop. (EGM review, Appendix I, L268 and L317 (answers 67 and 75))
- MISSING: Orders may list primary, secondary and tertiary acceptable items. Lower-grade replacements may supply the equivalent energy. If no acceptable item can be bought, the order is void. Unlisted substitutions need an amendment. (EGM review, Appendix I, L269 (answer 68))
- MISSING: Contractually guaranteed energy takes priority over ordinary supply controls. A contract may override access and reserve settings within the accepted obligation. Allocation between conflicting contracts is open. (EGM review, Appendix I, L270 (answer 69))
- MISSING: Control of another player's ships is a separate fleet or mission permission, outside contracts. Clan membership does not grant it. (EGM review, Appendix I, L271 (answer 70))
- MISSING: Ship-loss reimbursement: the requester sets a maximum amount, the pilot accepts it, and it is funded separately from cargo and delivery fees (EGM review, Appendix I, L314 (answer 72))
- MISSING: Live supply orders: the requester buys and reserves supplies at once, names the pilot, and authorises pickup of the identified items only, with no general account access. This replaces the earlier deposit-funded purchasing. (EGM review, Appendix I, L315 (answer 73))
- MISSING: Ship-loss exclusions: self-destruct and deliberate destruction by the covered pilot are excluded. Combat loss is evidenced by the server. Jettison and release are judged against the chosen clause. Authorised airdrops are valid. (EGM review, Appendix I, L316 (answer 74))
- MISSING: Earning a delivery fee does not give entitlement to ship reimbursement, and does not refund purchased cargo (EGM review, Appendix I, L346 (owner correction))
- MISSING: For a single-load contract, a genuine tracked attempt earns the full fee even if it fails. A successful delivery is evidence of an attempt. Failed attempts are verified from recorded delivery activity. (EGM review, Appendix I, L344 (owner correction, Nov 26))
- MISSING: One delivery-fee entitlement per load, settled once. Repeated evidence pays only once. (EGM review, Appendix I, L348 and L350)
- MISSING: Guaranteed energy: proportional payment for the energy actually delivered, and a refund of the unearned reserved remainder after an unrecoverable interruption (tentatively accepted as a default) (EGM review, Appendix I, L318 (answer 76))
- MISSING: A failed attempt can close a contract, leave replacement delivery due, or allow a retry, as the contract's terms say (EGM review, Appendix I, L293)
- MISSING: Opening orbital menus and settling extracted cargo are distinct events (EGM review, Appendix I, L357 (Circular Drop integration))
- MISSING: A drop at a new location meets new crystals. Returning to the same location restores the crystals left there, including wreck crystals. Live-world assets persist. (EGM review, Appendix I, L361 (owner decisions, Nov 25))
- MISSING: If Contracts or Inventory goes offline, surface combat continues and affected extraction payouts wait until the service recovers (EGM review, Appendix I, L361 (owner decisions, Nov 25))
- MISSING: After dropship departure, a player may abandon the remaining ships and return to orbit. Other players can pick them up until abandonment. Abandonment self-destructs the ships and ends pickup eligibility. Once the player leaves the surface, they cannot return to that sortie. (EGM review, Appendix I, L370 (ruling 1, Nov 25))
- MISSING: A player may self-destruct their ships at any time (EGM review, Appendix I, L370 (ruling 1, Nov 25))
- MISSING: An unattended, powered ship drifts. This is distinct from an energy-depleted crash. (EGM review, Appendix I, L371 (ruling 2, Nov 25))
- MISSING: The mining cone drains crystal health most strongly at its centre (EGM review, Appendix I, L372 (ruling 3, Nov 25))
- MISSING: A depleted crystal despawns (EGM review, Appendix I, L372 (ruling 3, Nov 25))
- CONFLICT: The component-per-threshold salvage proposal is superseded for the initial mode. Components in a wreck have a chance to be encased (rundown). (EGM review, Appendix I, L372 (ruling 3, Nov 25); GAME_DESIGN_RUNDOWN section 3)
- MISSING: Circular Drop features Rooks: either every ship, or at least every other ship. Exact roster and other salvage-capable classes are open. (EGM review, Appendix I, L373 (ruling 4, Nov 25))
- MISSING: Wreck eligibility is immediate and does not depend on faction for capable ships, including under fire (EGM review, Appendix I, L373 (ruling 4, Nov 25))
- MISSING: A command module may be required to command ships (EGM review, Appendix I, L374 (ruling 5, Nov 25))
- MISSING: Each hull has its own outline. Ships must physically fit their hangars. (EGM review, Appendix I, L375 (ruling 6, Nov 25))
- MISSING: Nesting: small craft in small hangars installed in larger hulls, and medium craft in medium bays installed in large hulls. Part tiers, multi-launch and the "10 x 7 cavity" are unconfirmed. (EGM review, Appendix I, L375 (ruling 6, Nov 25))
- MISSING: On disconnect, a ship flies to the edge of its sphere and turns around (EGM review, Appendix I, L376 (ruling 7, Nov 25))
- CONFLICT: AI assistance runs on the server. Autonomous shooting is parked. (EGM review, Appendix I, L376 (ruling 7, Nov 25); GAME_DESIGN_RUNDOWN section 6 and WO 13c)
- MISSING: AI takeover on disconnect, a circling module, and a possible one-per-fleet AI limit (EGM review, Appendix I, L376 (ruling 7, Nov 25))
- CONFLICT: On-planet fleet-building mode: each player starts with one miner, mines minerals on the surface, and spends them there to build ships during the match (EGM review, Appendix I, L378 (owner decision, Nov 25); GAME_DESIGN_RUNDOWN section 4 and WO 13b)
- MISSING: The miner must dock inside its carrier to unload minerals. Only delivered minerals fund construction. (EGM review, Appendix I, L378 (owner decision, Nov 25))
- MISSING: Each player has their own carrier, including in team play. Destroying the enemy carrier wins a one-on-one match at once, even if enemy ships survive. (EGM review, Appendix I, L378 (owner decision, Nov 25))
- MISSING: In 2v2, both enemy carriers must be destroyed. After the first carrier falls, its owner may keep piloting surviving ships while the teammate's carrier stands. The second loss wins at once, even if other enemy ships survive. (EGM review, Appendix I, L378 (owner decision, Nov 25))
- MISSING: The fleet-building mode's launch position, build costs and build times are open (EGM review, Appendix I, L378 (owner decision, Nov 25))
- MISSING: Only cargo actually extracted on the departing dropship enters contract settlement. Server-side contract terms decide who may receive the material. (EGM review, Appendix I, L389 (owner decision, Nov 25))
- MISSING: On a successful extraction, the salvage on the actual manifest is sent to Contracts first. Salvage terms decide the recipients and amounts. (EGM review, Appendix I, L395 (owner clarification, Nov 25))
- MISSING: With no salvage contract, the default contract gives all recovered material to the extracting player. The original salvager can differ from the extractor. (EGM review, Appendix I, L395 (owner clarification, Nov 25))
- MISSING: No passenger may be aboard a carrier and on the surface in the same tick (EGM review, Appendix I, L413 (open contract decisions))
- MISSING: Simultaneous insertion does not require every ship to unload at once (EGM review, Appendix I, L413 (open contract decisions))
- MISSING: Normal descent needs its own owner-reviewed sequence: the configured ship, an approaching live destination, camera scale, horizon, transition to surface combat, and input continuity. Approval of Circular Drop does not approve it. (EGM review, Appendix I, L429 (GAME-07 disposition))
- MISSING: Custody of recovered material: an accepted claim consumes the wreck component once and creates carried material aboard the claimant. Station balance changes only on successful extraction. After carrier loss there is no station credit. Example: a 20-value part gives 10 carried, 0 at the station before extraction, and 10 at the station after a successful extraction. (EGM review, Appendix I, L424 (GAME-02 and GS-03 disposition))
- MISSING: Recoverability and material value come from the mounted instances. Absent parts are rejected. Each recovered component is reconciled with its own build record. (EGM review, Appendix I, L426 (GAME-04 disposition))
- CONFLICT: Fleet builder: DECISIONS section 23 and the historical prototype describe a budgeted roster of whole ships. The offline phone preview has 20 named block types with sockets and a four-craft hangar. REVIEW_FLAGS CON-19 describes an 18-block builder with a 10 x 7 bay. None of these establishes an 18-ship cap, a universal grid, or simultaneous launch. (EGM review, Appendix I, L384 (fleet-builder evidence); GAME_DESIGN_RUNDOWN section 4)

