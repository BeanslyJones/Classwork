# Amann Assault: game design rundown

How the whole game works, in plain English, for someone who has never seen the project. Concepts only. Where documents disagree, the newest owner decision wins; anything undecided is listed in section 12 instead of guessed.

Labels:
- **Decided:** the owner has ruled on it.
- **Proposal:** written in a design doc, not yet confirmed by the owner.
- **Idea, not designed:** the owner's idea, with no design written yet.

"Station" means two things. An **orbital station** is a place in orbit (market, garage, repairs). A **crew station** is a seat inside a ship (pilot, gunner and so on). This document always says which.

---

## 1. What the game is, and the core loop

Amann Assault is a browser game of fleet combat over a living planet, growing into an MMO for thousands of players. Each player owns a small fleet of ships built from parts. The core skill is the **juggle**: you steer one ship at a time while the rest follow standing orders, so the skill is choosing which ship gets your attention. The planet's surface is covered in shifting **radiation zones** driven by emergent weather. Players drop from orbit to fight, mine crystals, salvage wrecks and do paid jobs for each other, then climb back to sell, repair and refit. On the MMO side, players hire each other through **contracts**, build **reputation**, and form nested **fractal fleets**.

**Core loop**
1. **Orbit:** buy parts, build or refit ships in the garage, read the planetary weather radar, pick a drop point, take or post contracts.
2. **Drop:** launch through the orbital gateway. From then on the ship's parts are frozen.
3. **Planet:** fight across the combat planes, mine crystals, complete objectives, survive radiation and storms, manage energy.
4. **Climb back** to orbit with cargo before energy or the mission window runs out.
5. **Orbital station:** sell, repair, recharge, get paid, gain level and reputation. Repeat.

---

## 2. The first full game loop

Money exists because contracts pay (decided). The first complete loop to build and test:

1. **Post:** a player in a battle posts a contract asking for help, with a payment.
2. **Accept:** another player sees it and accepts. Part of the payment may be held up front (escrow).
3. **Drop in and complete:** that player joins the battle (the roster is open, section 10) and completes the mission.
4. **Pay out:** the rest of the money transfers to them.

A **contracts service** and the **money service** record each step as saved value events (section 9). Nothing about contracts runs on the simulation workers or the conductor.

Longer term (older concept, to refine): contracts are bundles of terms (deposit, completion pay, salvage share, bonuses, duration, role, notice period, penalties, evacuation and repair cover), negotiated term by term and enforced by the game. Salvage-only contracts may come later (idea).

---

## 3. The world

### The planet
- One planet, **1,000 miles in diameter** (decided). One game unit is one metre; a ground battle area is about 1 km across.
- **Orbit** is the quiet place: orbital stations with market, garage, repair and recharge. No fighting.
- **Orbital gateway and landing ring:** the gateway is fixed and the planet turns beneath it. The ring shows how far a ship can land and still return on one tank, with a mark for "your range with this cargo". A mission target drifts across the ring: the drop window is open, then closing, then closed; players still on the ground must then call in supplies.
- **Descent and ascent:** dropships descend through the air against wind, land softly, deploy small craft, load them back, lift off and climb through the planes to orbit. The owner believes this flow is already built; it must be checked in code first.

### Combat planes
The battlefield is **2.5D**: flat 2D planes stacked by altitude, not true 3D. A ship is on one plane at a time.

| Plane | What lives there | Weather |
| :--- | :--- | :--- |
| **Air** | Atmosphere-rated fighters; dropships on descent and ascent | Wind; **no radiation** |
| **Transition** | Dive bombers and strike craft on attack runs (they lose energy faster, fight a few minutes, then leave to recharge); big ground ships that reach permanently into it | Unclear (section 12) |
| **Ground** | Crystals, mining craft, landed dropships, ground ships | Radiation zones and storms |

- Plane rules are **data**: which planes a ship may move to, detect, target or collide with can each differ. New planes, such as **subsurface**, are added by configuration (future).
- Ships above a set size are always visible from other planes.

### Radiation zones and weather bands
- **Four radiation types** on a colour wheel: **cinder, bloom, brine, halo**. Each has two neighbours and one opposite (cinder–brine, bloom–halo).
- A ship's **crystal core** sets how it copes: best in its own colour, worse in neighbours, worst in the opposite (numbers open, section 12).
- **Weather is emergent** (core rule) and performance comes first. The chosen model is the **Band Lab**: Jupiter-like bands of the four gases in jets, rubbing, forming eddies and bubbles, with planetary rotation and Coriolis. Gas is never re-supplied; mixing gas is used up and becomes crystal.
- The server runs one weather simulation per planet on a slow clock (about 23 game seconds per sky second), aiming for a spot to hold its radiation for about ten minutes, so players can judge it by eye. It publishes a **rad map**: crisp outlines of where each radiation leads. Everyone is judged against the same map. Players never get the raw simulation, so nobody can forecast it.
- **Fronts** (no radiation leads) and every zone boundary carry a **danger margin**, so players cannot ride the edges. A danger meter builds there and causes damage when full.

### Storms
- Storms form where pressure gets very low as gases use each other up.
- Planned effects, as data: **blank radar, damage over time, fast energy drain.** Ships hunkered inside a closed dropship are sheltered.
- An **orbital feed** shows players the radiation layout and incoming storms within their view range, whatever their mission area.

### Crystals
- Crystals are the planet's resource; resources are gathered **only on the ground**.
- **Four types**, one per radiation. When a storm breaks along a seam, **both gases drop crystals of their own colour**. Rain crystals are minable, created once only, with caps to stop farming. Natural and wreck crystals stay untyped for now.
- Crystals feed cores, many parts, and repairs of crystal parts (same type needed).
- **Ships become crystal:** out of energy, a ship crashes and turns into crystal; a destroyed ship falls for a few seconds, then crystallises. Anyone can mine the wreck.

---

## 4. Ships

### Sizes and classes
- **Size tiers**, each several times the area of the one below (about 5x; the ratio is data). The fleet doctrine names five: **Small** (strike craft, one pilot), **Medium** (frigate: dropships, escorts), **Large** (cruiser), **Huge** (battleship), **Titan** (mobile base).
- Each tier carries roughly **four ships of the tier below** (capacity, not an exact scale), which makes fractal fleets possible.
- **The hull is a budget; the loadout is the role.** Roles include skirmisher, interceptor, brawler, sniper, artillery, bomber, torpedo bomber, missile boat, point defence, carrier, miner, radiation boat and assault (boarding) ship. Rock-paper-scissors with a cost curve, not a ladder.

### Parts and hulls from data libraries
- **All content is data, never code** (decided): ships, hulls, parts, weapons, sensors, scanners, plane rules and the collision table live in the ship library / garage data.
- Scales are **open-ended**: rarity (Common to Legendary, plus any rank between or beyond) and size resolve at any value. Later data packs can add, change or remove anything.
- Parts have real shapes on a square tile grid, so fitting them is a puzzle.
- **Neighbour rules** give pros and cons: a capacitor beside a gun raises fire rate; a radiator cools what it touches; heat beside a fuel tank makes it fragile; a part behind an engine blocks its exhaust.
- Every part has a **condition percentage**; data rules say when each type switches off, restarts or breaks.
- **Interiors are private** to the ship's own people.

### Garage builds, frozen at launch
Ships are designed in the orbital **garage**, which works out the ship's fixed numbers. **Once a ship leaves orbit its parts are frozen**; in battle only damage changes them.

### Ship zones (idea, not designed)
Hulls divided into zones (Engineering, Propulsion, Weapons, Command, Hangar, Cargo, Crew/Life support). A part in its matching zone gets a bonus; a hit to a zone hits its systems. Zones would come from hull data, computed by the garage.

### Energy
- Batteries store energy; carriers, dropships and recharge bays refill it. A parent ship tops up its wing (the **tether**), which keeps wings close.
- **Out of energy = the ship crashes and turns into crystal on the surface** (decided; no slow drift first).
- Energy is spent on manoeuvres, transition-plane fighting, radiation outside friendly zones, storms and crew respawn.

### Heat and power
- Power is the binding limit on most designs; a real build trades weapons or engines for reactors.
- Heat is a resource as well as a penalty: **cold builds** (many radiators), **hot builds** (some parts grow stronger when hot; vent at the right moment), and **sensitive parts** that shut down when hot. Heat leaves only through radiators on the hull edge.
- **Decided:** heat, power, abilities and bursts are ship attributes switched on or off by what is inside the ship, handled by a **service**, not by the workers.

### Manoeuvre modules
Parts granting a short ability with energy cost, cooldown and heat (decided "yes", all data): boost, bank, air brake, loop, strafe, dodge, flare, barrel roll, plus drift, jink, phase hop, vent burst, brake-boost, seam slingshot, overcharge, cloak or radar mask. A module can require a state (only while turning, and so on). Neighbours change duration, cost and cooldown.

---

## 5. Combat

### Weapons
- Each weapon is data: damage, fire rate, range, arc, heat, and where needed **intercept** (shoots projectiles, for point defence) or **guided**.
- Aiming uses an **arc-entry lock** that builds while the target is in the gun's arc.
- **Proposal:** damage classes (kinetic, energy, explosive, ion, radiation), with shields stopping some classes better than others.
- **Damage goes inside:** a hit lands on the hull from its real direction; most stop at the armour; a penetrating hit travels inward through the tile grid, damaging parts on its path. It is deterministic and never depends on who is watching.
- **No fires.** A **breach** is a hole in the hull (pressure loss).

### Artillery
A big feature (decided). Each artillery part defines its own landing-circle behaviour. No fuller design yet.

### Friendly-fire toggle
Friendly fire is a **setting**; the game must work both ways (decided). An **IFF** part stops guns locking onto friends.

### Collision by size (on hold)
- On hold, but the server must be able to switch it on.
- **Same-size ships do not collide, except at large sizes** (threshold to set). Only allowed pairs are checked, from a data table.
- **First test:** fighters can hit the dropship (medium); nothing else collides.
- **Riding on big ships (idea, not designed):** small ships fly on top of bigger ones to knock out turrets; needs a collision-table rule.

### Line profile through radiation zones
A shared helper: for a line from ship A to ship B it reports how much lies in each radiation type, how often the type changes, storms crossed and ships in the way. The Air plane has no radiation. Used by **weapons, scanners and visibility**; must be cheap.

---

## 6. Crew, stations, interiors, AI modules, repair, droids

### Crew
- **Every crew member is a player**; crew count is dynamic; modules can replace crew.
- A player is **one person holding one thing at a time**: one crew station or one helm. To change ships you walk to a hatch, leave, board another ship and take its helm.
- **Dead crew stay dead** unless the ship has a **respawn chamber**; respawning costs energy.
- **Skills last one mission** and grow from **commands actually given** at the crew station, not from time held, with a cap against spam.
- A per-ship policy says who may take a crew station: granted by the owner, any teammate, or invited players.

### Crew stations
Roles: **Pilot, Gunner, Command (sensors), Engineering, Hangar, Security.** A manned station gives a bonus (for example Gunner: faster fire, longer range). What an empty station means is unsettled (section 12).

### AI modules manning stations
AI modules can man crew stations (decided). They run as an **AI service** sending inputs like a player, through the same checks, never inside the simulation.

### Interiors
- Real interiors on the builder grid: corridors, doors, hatches (on the hull skin), lockers for suits and weapons, mech bays. A heavy suit needs wide corridors.
- **Every owner can zoom into their own ship** and see modules and damage, even a fighter. **Walking and repair need crew or a droid aboard.**
- An interior "sleeps" at no cost until a penetrating hit, someone aboard, a repair or a boarding wakes it.
- In a fight each ship's interior runs as its own **interior world** at a faster rate, reporting only events that matter to the ship (station or equipment off or on, speed or fire-rate change, breach, boarding start, end or capture). No change, nothing sent. Crew death is not reported out.

### Repair
- **Field repair** (crew or droid): up to about 90%, paid with materials from the hold.
- **Dock repair** at an orbital station: up to 100%, including broken parts; costs credits.
- Destroyed parts are gone. Cores and crystal parts cannot be field-repaired. A part is repairable by hand only if a corridor reaches it.

### Droids
Repair droids have a battery; they leave the droid bay, path to a part, repair it and return to recharge. Players click to order them or set a repair policy. Droids can be shot. Narrow ducts can be droid-only.

---

## 7. Boarding

- An **assault ship** docks and sends boarders in. Boarders start with **no map**; a scan beforehand fills in part of it. Each person sees only a view cone cut off by walls and closed doors.
- **Proposal:** holding the command station for a set time transfers ownership; a captured ship keeps its parts, damaged; a defender may scuttle by overloading the core.
- **Hacking (design only):** a boarder at an empty, undamaged enemy station can take it for their side; security crew or AI can remove them.
- **Multi-ship boarding (decided):** several ships can dock to one target at once, for example two enemy boarders and one friendly ship retaking it. Docked ships stay linked to the target until they undock.
- **Blast doors:** close automatically on pressure loss, or by command; they absorb damage until they fail.
- **Ship destroyed mid-boarding:** the explosion travels through the interior into every docked ship, blast doors absorbing it until they fail. The wreck falls a few seconds before crystallising, so docked ships must undock in time.
- A capture moves value, so it is saved on the value log.

---

## 8. Sensors, view and control

### Sensors and scanners
- **Radar contacts:** radar or a radar uplink shows far ships outside visual range.
- **Clusters and the radar front:** a distant group shows as one vague cloud, like a wall; you see its front edge only.
- Detail depends on **sensor, distance and radiation crossed** (line profile). Storms can blank radar.
- **Uplinks:** sensor data on ground, transition and air can be shared as a fleet network, with its own colours or icons.
- **Interior scanner:** sees part-way into a ship from the hull ("pen test" depth), from a saved formula of scanner type, target hull material, distance and line profile.
- Only boarders docked to a ship, players aboard it and scanners (to their depth) see inside it.

### Mission ring and leash
- **Mission ring:** visible only to the players assigned to that mission, never the enemy. An arrow at its centre shows where it is moving.
- **Leash:** on by default; ships past the edge are turned back. Later, mission creators may allow off-leash roles (interdiction, flank guards). In fractal fleets the areas nest.
- **Zooming out never changes your assigned area.**

### View and plane switching
- Default view wider than StarCraft's; players can zoom in. Each ship type has a maximum zoom-out that parts can change; tiny fighters become icons.
- **Camera modes** (decided yes): fit-all, snap-to-unit, magnifier bubble.
- **Plane switching:** Shift + scroll jumps between planes at each plane's default zoom; keys and an on-screen picker too; optionally zooming past a plane's limit steps to the next.
- Your plane shows in full; other planes you may see show dimmed; transition shows both neighbours dimmed.
- **Targeting** is limited to planes your ship's rules allow; cross-plane targets are marked.
- The server sends **only what you may see**; switching views is client-side.

---

## 9. Economy and the MMO side

- **Money (credits)** is tracked from the start. **Buying, selling and trading happen off-map at orbital stations**, not mid-battle. Repair and recharge may cost credits.
- **Value safety:** money and items count only once saved, each with a unique id; duplicates are rejected; pending items cannot be used. Every value change has a **1-second hold** (a setting).
- **Contracts:** section 2. Ideas not yet designed: escort contracts with bids sorted by price and reputation, drop-group chat, payout approval, "call in supplies" contracts, rescue alerts with blind bids, insurance, after-action reports and ratings.
- **Market:** players list parts at their own price at orbital stations; filters by level and colour proposed. A station shop making new parts is an idea.
- **Salvage: yes** (decided). Destroyed ships leave wreckage with a chance of loot and **drop their cargo**. Mining craft (Rooks) cut crystals into their hold and unload only at a mining bay.
- **Item history:** items carry where they came from and who held them, used for dropped cargo and anti-cheat checks.
- **Reputation (REP):** several **hidden** tracks; others see only badges and plain history (contracts kept or broken). It moves slowly; commanding needs enough REP; votes are weighted. **Level** comes from mission XP.
- **Fractal fleets:** a leader flies a few large ships, each carrying a captain's wing of medium ships, each carrying pilots' small ships. Leaders pay the players under them; players may disobey or leave, at a REP cost.

---

## 10. Players and bots

- **Open roster (decided):** players join and leave at any time; no fixed seats; caps are settings.
- **AI stand-in players** fill in for testing, joining through the admission service like real players.
- **Simple test bots:** turn toward the nearest target, shoot, keep scanning. They connect through a gateway like players.
- **AI modules** man crew stations as a service (section 6).

---

## 11. How the server runs it

The server copies the layout of **MassDrift**, a proven design for very large battles. The layout is frozen.

- **One conductor:** starts each 75 ms tick, waits for every "done", hands a dead worker's ships to another worker. Nothing else.
- **One coordinator role** (run as copies): starts service copies and places groups of ships on workers.
- **Workers only simulate ships:** movement, firing, hits and part damage in a two-step tick, then swap results. Ships are grouped into **shards by player**; shards move only at a tick boundary.
- **Inputs flow one way:** player, gateway, stored input stream, validators (ownership and legality), worker. One-off commands (dock, buy, take a crew station) go to the owning service. Rejected inputs go to an anti-cheat stream. State flows back through gateways.
- **Visibility services** decide who sees whom; **gateways** serve a few hundred players each.
- **Everything else is its own service**, as many copies as needed: weather, radiation, crew, admission, garage, boarding, interior, scanner, mining, cargo, money, market, contracts, reputation, AI, archiver, anti-cheat. Most are **change-driven**: they tell a worker only when something changes.
- **Recovery:** the last 8 results per worker are kept so another worker can take over a crash. A warm spare starts copying a struggling worker's ships early.
- **Value** goes through a saved log (the JetStream hot log) with an archiver behind it.
- **Nothing is hard-coded:** every count, size, limit, rate and threshold is a setting; every service reports its load; no service may become a bottleneck. A new feature is a new service. Anything needing a change inside the workers' simulation goes to the owner first.

---

## 12. Open questions

Docs in brackets: CR = CORE_RULES, WO = WORK_ORDER_TARGET_ARCHITECTURE, TODO = TODO_MASSDRIFT_COMPLIANCE, SW = BACKLOG_SWEEP_MERGED, MAP = MASSDRIFT_SERVICE_MAP, HO = HANDOFF_2026-12-09, DEC = DECISIONS.md, FD = FLEET_DOCTRINE_V0, MP = design/MULTIPLANE_COMBAT, ST = STATIONS_IN_BATTLE_DESIGN, CW = CREW_WALKING_AND_STATIONS, ID = INTERIOR_DAMAGE_REPAIR_AND_VISIBILITY, SC = SMALL_CRAFT_PARTS_MANEUVERS_AND_HEAT, GR = SHIP_COMPONENTS_AND_GARAGE_REQUIREMENTS, PW = PLANETARY_WEATHER_LAYERS_PLAN, WX = WEATHER_IN_THE_MMO_PLAN. Numbers are sections.

### World and weather
1. **Battle-scale weather:** a rad-map cell (~1.2 km) is bigger than a battle area (~1 km), so an arena sits in one radiation. Take the landing site's radiation, or finer battle weather? (PW 20; CW)
2. **Radiation wheel numbers conflict:** FD's ordered lean with opposites neutral; PW's 100% / neighbours −33% / opposite −66%; GR's 100 / 67 / 34%. Not confirmed. (FD 6; PW 6; GR 4; SW 1, conflict 6)
3. **Is "red" cinder? Is ten minutes the right calm spell?** (PW 10)
4. **What front danger does** (damage, drain, scrambled instruments) and whether it grows inward. (PW 19-20)
5. **Weather effects on ships:** TODO says this changes worker simulation and needs the owner first (core rule 10); WO sends radiation as change inputs. What a worker does with "radiation type X" is undesigned. (TODO 11; WO 4, 13)
6. **Old weather plans not marked superseded:** they had each worker step the sky; WO makes weather a service. (WX; PW 5; WO 4)
7. **How crystals form:** storm drops on six seams versus Band Lab "mixing becomes crystal" (~100 a minute); which places minable crystals, and the caps. (WX; PW 11-12; SW 2)
8. **Untyped natural and wreck crystals** versus typed repairs and cores. (WX; ID 3)
9. **Radiation and storms off the ground:** does Transition have radiation; do storms reach Air? (WO 10, 13; PW 4)
10. **Descent flow** must be checked in code; atmosphere / space ratings and whether huge hulls may land are undecided. (WO 13c; FD 10; SW 2)

### Planes
11. **Transition: brief band or real place?** PW's shared band is a 4-5 s climb; WO makes it a place to fight for minutes where big ground ships live. Timing, vulnerability, energy cost and Titans in transition are open. (PW 4; MP; WO 13)
12. **Plane-aware hits and collision** change worker simulation; need owner approval. (MP; TODO 10)
13. **"Always visible above a set size"** versus sensor and occlusion rules; threshold unset. (WO 13; MP)
14. **View details:** default zoom per plane, dimming, radar-front cluster size. (WO 12)

### Ships
15. **Size tiers do not match:** FD has five tiers at ~5x area; the collision table uses Fighter / Small / Medium / Large / XL; ST has three tiers (thresholds 0.5, 1.4); MP says "about four of the next tier". Exact sizes and Hive's tier are open. (FD 1; WO 10; ST 7; MP)
16. **Energy versus health:** early builds used one energy pool for health, ammo and boost, and ST still derives damage level from energy; newer docs add part condition and hull sectors. Is energy still health? (GR 2; ST 3; ID)
17. **Abilities as a service** (WO) versus abilities that change movement inside the worker simulation. Not designed. (WO 13; TODO 11; SC)
18. **Heat details:** stepped or smooth heat level; auto or manual restart. (SC 6; ID 2)
19. **Barrel roll:** deflect, invulnerability, or both. (SC 2, 6)
20. **Frozen at launch** versus field repair, droids and hacked stations changing capability mid-battle. Which changes besides damage are allowed? (WO 4, 13c; ID 3)
21. **Crystal cores:** swappable between sorties, fate on death, mixed colours; ship colour not built. (FD 7; TODO 10)
22. **Ship zones** have no design. (TODO 10)
23. **Tile size on big hulls:** uniform tiles (titans of thousands of tiles) or larger per tier. (SC 6)

### Combat
24. **Friendly fire:** older rule "always on, IFF only stops locks"; newest "a toggle". IFF and shield shelter with it off are unwritten. (DEC 5; WO 13c)
25. **Collision table contradicts the first test:** it marks Fighter vs Medium "no", yet the first test is fighters hitting the medium dropship. Many cells are "?"; the large threshold is unset. (WO 10, 13)
26. **Who runs collision:** workers or separate collision services. (MAP; TODO 5)
27. **How line profile affects weapons** is undefined. (WO 9a, 10)
28. **Shield classes** (pierce matrix or "shield down, all in") and **penetration** (zone table or line trace). (ID 5, 9)
29. **Artillery** has no design beyond the landing circle. (WO 13c; DEC 6)
30. **Projectile bursts** deferred. (HO; TODO 0)

### Crew and interiors
31. **Does an empty crew station stop a part working?** CW default: stations only improve parts; ST: an unmanned large-ship gunner station means guns never fire; WO: modules can replace crew. (CW; ST 1, 6; WO 13)
32. **Station role lists and bonuses differ** (four roles versus six). (CW; ST 1)
33. **Respawn chamber versus cloning station:** same part? Allowed on small craft? (WO 13; ID 2; SC 6; SW conflict 4)
34. **After crew death:** what the player does next; own fleet while crewing; crew count visible. (WO 13; CW)
35. **Juggle versus crewing:** how holding a crew station fits with steering or commanding your own fleet. (CW)
36. **Walking during battle** and how it reaches the server. (CW; WO 9)
37. **Interiors in the worker (old "phase 1")** versus interior and boarding services (WO, core rule 3); old sections not yet marked superseded. (ST 10.2; ID 8; WO 9; TODO 1)
38. **Interior world numbers unset:** report-rate cap, summary interval, worlds per copy, players per boarding. (WO 9)
39. **Sightlines:** cone widths, turn speeds, whether sound reveals positions, internal sensor network layout. (ID 10)
40. **Droids:** who pays, refunds, captured ships' droids; whether crew repair too. (ID 10)

### Boarding
41. **Boarding rules unconfirmed:** board only when shield is down and power low; command-station hold time; scuttle; attacker pays on loss; recapture window; flying a captured ship at once. (FD 5; SW 2)
42. **Boarding shard lock** versus the interior service and shard moves. (WO 4; MP)
43. **Not covered:** crew moving between ships, client prediction for walking, anti-cheat for interior actions. (WO 9)
44. **Scanner:** target warning, line of sight, range per scan grade. (FD 9; ID 10)

### View, leash and sensors
45. **Leash versus leaving:** leash on by default turns ships back, yet players "may leave the area if needed". (WO 11, 13)
46. **Leash radius and zoom:** fractal fleets tie leash radius to max zoom, which parts can change. Does an upgrade widen the leash? (DEC 26; MP)
47. **View range:** "bigger ships see more of the map" versus per-ship max zoom from parts; how view, sensor range and server sending relate. (DEC 26; WO 11-12)

### Economy and MMO
48. **Contracts in battle versus off-map money:** trading is off-map, yet the first loop posts a paid contract mid-battle and holds money. Is that the one in-battle money action? (WO 13, 13b, 13d)
49. **First-loop details:** who sees a contract; who judges "completed"; failure, timeout and abandonment; amount held up front; how the contractor enters the battle. (WO 13d; DEC 27)
50. **Hot-log design** is a proposal; the owner asked to review options while also ruling money is tracked now. (MAP; WO 13, 13b; TODO 0)
51. **Value holds:** 1 s for all tiers now versus the older value-scaled holds. (WO 13; HO)
52. **Item history** is called "existing" but no design doc describes it. (WO 13)
53. **Price rule** for repair, recharge and a station shop is deferred. (GR)
54. **REP and Level:** what REP gates besides commanding; what Level unlocks; final REP tracks. (DEC 29)
55. **Beat mode and turn mode** (older decisions) are absent from current docs; status unknown. (DEC 20-21)
56. **"Destroyed ship's replacement is a new generation"** has no design. (SW 2)

### Players, bots and server
57. **Bot rules:** admission token so bots cannot take human seats; abuse limits; smarter bots (mine, attack only when winning) versus "keep test bots simple". (SW 2; WO 13c)
58. **Shard size:** CR says small shards by default; HO defines a cell as 5-10 pilots; WO 13 says copy MassDrift's size; SW marks 5-10 superseded. Default unset. (CR 14; HO; WO 13; SW 1)
59. **75 ms tick versus MassDrift's 400 ms** still needs a written justification. (HO)
60. **Engine choice** waits for measurement; no switch now. (WO 13; MP)

## 13. Owner answers (2026-12-10)
Questions 5 (partly), 7, 9, 16, 24, 25, 31, 45, 48 and 49 are answered in `WORK_ORDER_TARGET_ARCHITECTURE.md` section 13e, which overrides the text above. Question 2 answered: planetary plan numbers (WO 13e). Contract starter set proposed in WO 13f.
