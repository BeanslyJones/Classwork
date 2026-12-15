> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Sweep part E

## INTERIOR_DAMAGE_REPAIR_AND_VISIBILITY_2026-11-30.md

| Item | Status | Where in TODO/work order | Note |
|---|---|---|---|
| Interior sleeps until a hit, crew, repair or heat wakes it | SUPERSEDED | Work order s4, s9: interior as its own service | Earlier plan kept interior in the combat worker |
| Outside state always tracked: shield, hull sectors, heat per sector | MISSING | Not in TODO or work order | Only the interior is covered by the work order |
| Damage traced as a line through the tile grid | MISSING | Not in TODO or work order | Interior hit model absent from both |
| Outcome must not depend on who is watching | PLANNED | TODO s10 "Server-side hiding"; work order s9a | Principle stated only here; views covered by visibility |
| Start in combat worker with clean hit-event interface | SUPERSEDED | Work order s13: workers keep only MassDrift job | Owner moved interiors off workers |
| Everything is a percentage with per-part rules | MISSING | Not in TODO or work order | Condition percentages not in any plan |
| Intake part pulling radiation into a vault | MISSING | Not in TODO or work order | Recorded as later, large ships only |
| Canisters holding a colour and amount as cargo items | MISSING | Not in TODO or work order | Related to TODO s10 colour on crystal cores only |
| Pumps moving radiation between vault and canister | MISSING | Not in TODO or work order | Board idea, not scheduled |
| Field drain of radiation regrows slowly (open question) | NEEDS INFO | Not in TODO or work order | Open in source doc only |
| Per-part switch-off thresholds in data | DONE | Section 11 of source (condition rules pack) | Data built and tested; sim does not read it yet |
| Overheat modes: auto restart, manual restart, or damage | DONE | Section 11 of source (condition rules pack) | Data only |
| Auto-rebooter part restarts a neighbour after a delay | DONE | Section 11 of source | Part built with art |
| Neighbour rule giving a target auto-reboot | DONE | Section 11 of source | Rule is in the pack |
| Reactor chain risk with neighbours | MISSING | Not in TODO or work order | Not planned |
| Flight computer shutdown disables dependent parts | MISSING | Not in TODO or work order | Not planned |
| Cloning station only on medium hulls and up (minSize 0.5) | DONE | Section 11 of source | Tested |
| Radiation core breakable, dock-only repair | MISSING | Not in TODO or work order | Repair rules not planned |
| Plasma capacitor loses condition when overheated | MISSING | Not in TODO or work order | Not planned |
| Field repair up to 90 percent, dock repair to 100 percent | MISSING | Not in TODO or work order | Repair tiers have no plan item |
| Repair costs materials from hold per percent | MISSING | Not in TODO or work order | Economy repair not in plan |
| Crystal repair needs matching crystal type | PLANNED | TODO s10 "surface repair from crystals" | Same idea, under ships and economy |
| Parts carry composition (metal and crystal shares) | MISSING | Not in TODO or work order | Related TODO s10 crystal cores only |
| Fully crystalline hull class | MISSING | Not in TODO or work order | Not planned |
| Sleeping interior: stored numbers, no per-tick cost | SUPERSEDED | Work order s4 (change-driven services) | Sleep model replaced by change-driven services |
| Wake and sleep rules for the interior | SUPERSEDED | Work order s4, s6 | Replaced by interior service at its own rate |
| Interior state kept out of per-tick checkpoint | PLANNED | Work order s9a (boarding recovery helper) | Helper saves every N sub-steps; checkpoint split not stated |
| No spreading fires | DROPPED | Work order s9a: no fires modelled | Owner decision |
| Damage applied where dealt, plus explosion radius | PLANNED | Work order s9a (explosion through interior) | Explosion rules partly covered |
| Impact point and direction in ship frame | MISSING | Not in TODO or work order | Hit geometry not planned |
| Shield damage classes with pierce matrix | MISSING | Not in TODO or work order | Shield model not planned |
| Sector armour absorbs most hits | MISSING | Not in TODO or work order | Armour sectors not planned |
| Penetration rule for when hits go inside | MISSING | Not in TODO or work order | Depends on undecided hit model |
| Interior grid-line trace with soak per part | MISSING | Not in TODO or work order | Trace model not planned |
| Zone table for low-energy hits | MISSING | Not in TODO or work order | Cheapest hit model, not planned |
| Trace choice by hit energy and ship size, never by observer | NEEDS INFO | Source s9 item 2 open | Recommended, not decided |
| Heading versus real shot direction | MISSING | Not in TODO or work order | Hit direction not planned |
| Seeded deterministic roll from tick and shot id | MISSING | Not in TODO or work order | Replay rule not in plan |
| Repair droids as small actors with battery | MISSING | Not in TODO or work order | Droids not in plan |
| Droid state machine (dock, charge, travel, repair, return) | MISSING | Not in TODO or work order | Not planned |
| Repair orders from click on droid and part | MISSING | Not in TODO or work order | Not planned |
| Droid repair policy for autonomy | MISSING | Not in TODO or work order | Not planned |
| Droid pathing by breadth-first search on grid | MISSING | Not in TODO or work order | Not planned |
| Scuttle ways only droids can use | MISSING | Not in TODO or work order | Optional, not planned |
| Micromanagement levels 0 to 2 by hull size | NEEDS INFO | Source s9 item 5 open | Owner decision pending |
| Droids damaged and destroyed inside; boarders shoot them | MISSING | Not in TODO or work order | Not planned |
| Droid bay part built with art | DONE | Section 11 of source | Part exists; no droid logic |
| Who pays for droids; refund on destruction | NEEDS INFO | Source s10 open | Open question |
| Crew repair as well as droids | NEEDS INFO | Source s10 open | Suggested, not decided |
| Captured ship keeps its droids | NEEDS INFO | Source s10 open | Open question |
| Aboard crew open inside view and toggle it | SHELVED | TODO s10 "Interior view in battle" (build 67) | Shelved |
| Boarders see interior around them only | SUPERSEDED | Work order s9a: boarders docked see inside | Extended to players on boarded ship |
| Others never see any interior | SUPERSEDED | Work order s9a: who sees inside | Scanner and boarded-ship players added |
| Scanner: one target, range, depth, server computed | PLANNED | Work order s9a (scanner service, depth formula) | Scanner service planned in main world |
| Scanner grades: thermal, structural, life, full layout | NEEDS INFO | Source s9 item 6 open | Owner decision pending |
| Scanner returns schematics, not live view | NEEDS INFO | Source s6 and s9 item 6 | Tied to scanner grades decision |
| Sightline cone: view angle, range, turn speed per actor | MISSING | Not in TODO or work order | Facing and turn rules not planned |
| Boarders start with no map; remembered tiles per seat | MISSING | Not in TODO or work order | Fog-of-map not planned |
| Defenders use internal sensors; sabotage of sensors | MISSING | Not in TODO or work order | Sensor network not planned |
| Per-seat line walk sent at about 2 to 4 Hz | PLANNED | Work order s9a (line profile helper) | Helper planned; rate not stated |
| Private channel extended by recipient set | MISSING | Not in TODO or work order | Delivery change not planned |
| Interior in combat worker, phase 1 | SUPERSEDED | Work order s13: workers keep only MassDrift job | Replaced by owner answer |
| Event interface: hit, orders, crew in; capability summary out | SUPERSEDED | Work order s9 (interior world, report-back) | Event rules now in work order |
| Capability summary: thrust, weapons, power, shield % | PLANNED | TODO s10 "Heat, power and manoeuvre abilities" | Data only today per TODO |
| Persistence: rolling frames plus durable value effects | PLANNED | TODO s2 recovery stream; TODO s6 hot log | Covered by two-persistence model |
| Phase 2 interior workers only if measured | SUPERSEDED | Work order s4, s13 | Interior service planned instead |
| Views kept out of the tick | PLANNED | TODO s5 visibility services (M7) | Visibility covers the view side |
| Worst case test: boarding fight with several droids | MISSING | Not in TODO or work order | No load test planned for this |
| Barrel roll and similar, unchanged from earlier doc | NEEDS INFO | Earlier doc, not in TODO | Depends on previous document |
| Penetration: zone table below energy threshold (decision) | NEEDS INFO | Source s9 item 2 | Owner decision pending |
| Shield pierce matrix vs simple shield-down rule | NEEDS INFO | Source s9 item 3 | Owner decision pending |
| Repair tiers: field 90 percent, dock 100 percent | NEEDS INFO | Source s9 item 4 | Owner decision pending |
| Sector count for hull skin: 8 or 16 | NEEDS INFO | Source s10 open | Open question |
| Thermal scan reach compared with structural | NEEDS INFO | Source s10 open | Open question |
| Sightline cone width and turn speed per role; sound | NEEDS INFO | Source s10 open | Open question |
| Defenders' sensors: one network part or several | NEEDS INFO | Source s10 open | Open question |
| Simulation reads the condition rules | MISSING | Not in TODO or work order | Section 11 says sim does not read them yet |

## STATIONS_IN_BATTLE_DESIGN_2026-12-07.md

| Item | Status | Where in TODO/work order | Note |
|---|---|---|---|
| Work out ship operations once; fold into battle multipliers | DONE | TODO s3b (crew stations move off workers) | Built builds 50-53 per doc; workers should not do it |
| Size tiers small, medium, large from hull size | DONE | Section 7 of source (core-scales tiers) | Tiers now from data |
| Carrier counts as large; dropship and hauler stay medium | DONE | Source s7 (build 53) | Owner answer |
| Small ships: every role counts as 1, no bonuses | DONE | Source s1 | Stated rule, built per doc |
| Medium ships: modules always work; station bonus scaled by quality | DONE | Source s1 | Built per doc |
| Large ships: pilot speed and turning scaled by quality | DONE | Source s1 table | Built per doc |
| Large ships: gunner fire rate and turret turning by quality | DONE | Source s1 table | Built per doc |
| Large ships: command lock-on rate by quality | DONE | Source s1 table | Built per doc |
| Large ships: engineer battery recharge and damage taken | DONE | Source s1 table | Built per doc |
| Large ships: hangar build speed and launch spacing | DONE | Source s1 table | Built per doc |
| Large ships: security role has no battle effect yet | PLANNED | TODO s10 "Boarding on its own sub-bus" | Waits for boarding |
| Unmanned large gunner never fires | NEEDS INFO | Source s6 item 2 | Tests say never fires; owner answer not recorded |
| Nobody at large-ship stations: pilot moves like knocked-out engine | DONE | Source s1 table | Built per doc |
| Ops data fields in sim.sortie (ops, opsKeys, crew, fit) | DONE | Source s2 | In checkpoint per doc |
| Ops recompute staggered, 1 ship in 16 per tick | DONE | Source s3 | Per doc |
| Recompute key includes crew, radiation and damage level | DONE | Source s3 | Per doc |
| Radiation level as a number in recompute key | NEEDS INFO | Source s6 item 3 | Setting is a mode name; counts as 0 |
| Damage level 0 to 4 from ship energy | DONE | Source s3 | Per doc |
| Automation only for medium and large ships with stations | DONE | Source s3 | Per doc |
| At most 4 automation runs per tick, in id order | DONE | Source s3 | Deterministic, per doc |
| Ops cost under 0.5 ms per tick at 1,000 ships | PLANNED | TODO s8 "Re-measure at 8, 16, 32+ pilots" | Budget test not named in TODO |
| Titan layouts may exceed 0.1 ms per automation run | NEEDS INFO | Source s6 item 5 | Open risk |
| Operations functions in layout.js (operations, battleFit) | DONE | Source s4 | Per doc |
| refreshFit extended; tierOf; launch refused at hangar 0 | DONE | Source s4 | Per doc |
| Release spacing divided by hangar multiplier, with floor | DONE | TODO s3b (deployment.js off workers) | Per doc; deployment should leave workers |
| Ops unit tests (ops.test.js) | NEEDS INFO | Source s5 | Test list given; repo state not confirmed here |
| Crew claims: crew[ship][station], holds, crewGrants | DONE | Source s7 (build 53) | Per doc |
| Crew commands: crewTake, crewLeave, crewPolicy, crewGrant | DONE | Source s7 (build 53) | Per doc |
| Damaged station cannot be taken | DONE | Source s7 (build 53) | Per doc |
| Taking a new station releases the old one | DONE | Source s7 (build 53) | Per doc |
| Crew policy: grant, team or invite access | DONE | Source s7 (build 53) | Per doc |
| Disconnect sends crewRelease; station falls back to sub-AI | DONE | Source s7 (build 53) | Per doc |
| Ship death clears that ship's crew claims | DONE | Source s7 (build 53) | Per doc |
| Skill levels from core-types6 defaults (0.7 to 1.0) | DONE | Source s7 (build 53) | Per doc |
| Station uses better of crew and AI quality | DONE | Source s7 (build 53) | Per doc |
| Skills earned by holding a station over time (timer XP) | SUPERSEDED | Source s7a; TODO s10 "crewStep still gives timer XP" | Replaced by command-based skills rule |
| Crew station command crewStation (owner, docked only) | SUPERSEDED | Source s7 crewTake and crewLeave | Replaced by claim commands |
| Server leases for crew; crew absent until they exist | SUPERSEDED | Source s7 claims; work order s13 (crew = players) | Claims replaced leases |
| Skills last one battle until identity refactor (C2) | PLANNED | TODO s10 "Crew skills earned from commands" | Identity refactor C2 is not in TODO |
| Player-identity refactor (C2) so skills last one mission | MISSING | Not in TODO or work order | Named only in this doc |
| Hacking enemy stations by boarding crew | PLANNED | TODO s10 "Boarding on its own sub-bus" | Hacking not named in TODO; no code until boarding |
| Hacked station runs for hacker's side | PLANNED | TODO s10 boarding | Team field in claim data; waits on boarding |
| Security crew or AI removes a hacker | PLANNED | TODO s10 boarding | Counter-hack; waits on boarding |
| One station per player across the whole battle | DONE | Source s7 holds[seat] | Per doc; cross-server-section case not stated |
| Damaged station keeps its crew; can be repaired with them | MISSING | Not in TODO or work order | Station repair not planned |
| Crew leaves when they die | PLANNED | TODO s10 "crew death" | Needs crew health from boarding |
| Crew leaves when station is destroyed (hp reached) | MISSING | Not in TODO (TODO s9 "Stations in battle" is vague) | Not explicit in plan |
| Boarding: Phase 1 inside the ship's battle worker | SUPERSEDED | Work order s13 (workers keep only MassDrift job) | Owner moved interiors off workers |
| Boarding: Phase 2 own boarding world when measured | PLANNED | Work order s11 (boarding service) | Phase 2 is the planned service |
| HARD RULE: no hardcoded worker count or placement | PLANNED | TODO s2 "Remove exactly-2-workers restore limit" | Settings rule, core rules |
| Boarding at main tick rate for everyone | DROPPED | Source s10.2 alternatives | Rejected for long term |
| Formula-only boarding with no walkers | DROPPED | Source s10.2 alternatives | Owner wants walkabout |
| Separate bus for boarding | DROPPED | Source s10.3 | Sub-bus subject on existing bus instead |
| Boarding sub-bus subjects boarding.id.* on existing bus | PLANNED | TODO s10 "Boarding on its own sub-bus" | Only attached players subscribed |
| Boarding world: own state and simulation for each action | PLANNED | Work order s9 (interior world) | Interior world not yet written |
| Journal: existing SQLite journal for boarding keys | PLANNED | TODO s6 JetStream hot log | Existing journal; hot log design open |
| Main tick 75 ms; sub-steps per tick (example 4) | PLANNED | TODO s0 "Confirm the 75 ms tick"; work order s9a | Sub-step count is a setting |
| Attached player: seat handed to boarding world | PLANNED | TODO s10 boarding | Hand-over model |
| Capability changes sent only when they change | PLANNED | Work order s9 (report-back event-only) | Event-only rule in work order |
| Ship-level events: pilot control, captured, ended, destroyed | PLANNED | Work order s9 (report-back rules) | Event list in work order |
| Boarding values replace main world's computed values | PLANNED | Work order s9 (results enter main world) | Keyed input per tick |
| Same-tick conflicts: destroyed, captured, pilot, other | MISSING | Not in TODO or work order | Precedence not in any plan |
| Main-to-boarding events: destroyed, hull damage, undocked | PLANNED | Work order s9 (ship destroyed mid-boarding) | Effects at next tick boundary |
| Slow summary about every 5 s (casualties, counts) | PLANNED | Work order s9a heartbeat (10 s example) | Work order says 10 s; this says 5 s |
| Full capability snapshot at boarding start and restore | MISSING | Not in TODO or work order | Not planned |
| Journal key (boarding id, tick, sequence); conflicting repeat refused | PLANNED | Work order s9 (never applied twice) | Refusal rule not in work order |
| Start and end of boarding as explicit hand-overs | PLANNED | Work order s9 (explicit hand-overs) | Same model |
| Attached seats refuse crewTake and crewLeave | MISSING | Not in TODO or work order | One-owner rule for seats |
| Checkpoints on main-tick boundaries; both sides roll back together | PLANNED | Work order s9 (checkpoints on tick boundaries) | Same rule |
| Interior inputs recorded with main tick and sub-step | PLANNED | Work order s9 (raw-inputs stream for replay) | Replay logging |
| Warm-up when troop ship comes within distance X | MISSING | Not in TODO or work order | Pre-warm of boarding worlds not planned |
| Prep at board command: copy interior state, subscriptions | MISSING | Not in TODO or work order | Not planned |
| Warm release rules (moved back, timeout, refused) | MISSING | Not in TODO or work order | Not planned |
| Maximum warm or prepared boarding worlds at once | MISSING | Not in TODO or work order | Not planned |
| Warm or cold start gives the same result | MISSING | Not in TODO or work order | Determinism rule not planned |
| Late or dead boarding world: force end after missed ticks | MISSING | Work order s9 "interior world crashing" not covered | Crash behaviour named but not designed |
| Capability values hold per-role quality only | PLANNED | Work order s9 (values per role) | Roles from section 1 |
| Start per role; list individual stations later | NEEDS INFO | Source s10.7 | Owner decision later |
| Shields and sensors become roles later | NEEDS INFO | Source s10.7 | Not roles yet |
| Small and medium ships: boarders affect station bonus only | NEEDS INFO | Source s10.7 | Unless a later design changes it |
| One interior renderer fed by two sources (normal, boarded) | SHELVED | TODO s10 "Interior view in battle" (build 67) | Shelved with interior view |
| Walker state keyed by seat for the battle | SHELVED | TODO s10 "Interior view in battle" | Part of shelved view |
| Not boarded: only take and leave station go to server | SHELVED | TODO s10 "Interior view in battle" | Part of shelved view |
| Boarded: data from boarding world, attached players only | SHELVED | TODO s10 "Interior view in battle" | Part of shelved view |
| Subscribe and snap walker position at boarding switch | SHELVED | TODO s10 "Interior view in battle" | Part of shelved view |
| Everyone else sees "being boarded" marker and capability changes | MISSING | Not in TODO or work order | Outside view not planned |
| Distant skirmishes as their own worlds | SHELVED | Source s10.9 "Not now" | No design until a second world exists |
| Rounding and hysteresis of capability values | SHELVED | Source s10.9 "Not now" | Until a real boarding shows flapping |
| Resend protocol for boarding events | SHELVED | Source s10.9 "Not now" | None for now |
| Reserved per-turret field in capability data | SHELVED | Source s10.9 "Not now" | None for now |
| Boarding started before restore point | PLANNED | TODO s2 recovery stream (rolling window) | Belongs with rolling-window restore |
| Skills earned from accepted commands, not holding time | PLANNED | TODO s10 "Crew skills earned from commands"; work order s11 (crew service) | Owner rule 2026-12-07 |
| Boarding world counts commands, returns XP at end | PLANNED | TODO s10 boarding | Waits on boarding |
| Spam guard: XP for accepted commands, per-role cap per minute | MISSING | Not in TODO or work order | Cap value not set |
| Current +16 XP every 16 ticks to be replaced | PLANNED | TODO s3b and s10 (crewStep timer XP) | Not yet changed in code |

## CREW_WALKING_AND_STATIONS_2026-12-07.md

| Item | Status | Where in TODO/work order | Note |
|---|---|---|---|
| Walk inside ships; pick up guns and suits; take over ships | DONE | Build 39 (this doc) | Core walking built while docked |
| Corridors, doors, hatches, lockers as structure tiles on builder grid | DONE | Build 39 | Under Inside view in the builder |
| Tile must be inside hull and clear of real part footprints | DONE | Build 39 | Footprints from part pictures |
| Tile shapes shown: green join, orange dead end, cyan hatch exit | DONE | Build 39 | Floor arms on the grid |
| Edge-to-edge stepping only where both tiles open on shared edge | DONE | Build 39 | Joins checked |
| Server places and removes tiles; owner only, while docked | DONE | Build 39 | placeTile and removeTile |
| Walk aboard view: board through hatch, walk by click, keys, WASD | DONE | Build 39 | Walk aboard view |
| Press E to use station, locker or hatch | DONE | Build 39 | |
| Suit sizes: fatigues, engineer rig, heavy suit, mech needs mech bay | DONE | Build 39 (core-structure-crew pack) | Room rules per suit |
| Lockers: suit locker, armory, mech bay | DONE | Build 39 (core-structure-crew pack) | |
| Station bonus table: pilot, gunner, engineering, command | SUPERSEDED | STATIONS_IN_BATTLE s1 and s7 | Battle effects replace flat bonuses |
| Each role counts once per ship | SUPERSEDED | STATIONS_IN_BATTLE s1 | Replaced by quality-scaled roles |
| Stations make parts better, never make them work | SUPERSEDED | STATIONS_IN_BATTLE s1 large ships | Unmanned large gunner never fires |
| Switch ships: walk to hatch, leave, board another, take helm | NEEDS INFO | Not in TODO; not in browser check list | Verify in game |
| One held thing per player at a time | DONE | STATIONS_IN_BATTLE s9 (one station rule) | Holds per seat |
| Owner grants a station to another player and takes it back | DONE | STATIONS_IN_BATTLE s7 crewGrant | Build 53 |
| Ships nobody holds follow standing orders | MISSING | Not in TODO or work order | Standing orders never defined; sub-AI used instead |
| Walking is own interior view, outside battle tick and checkpoint | DONE | Build 39 | Not in battle |
| Tiles changed only while docked, like installing parts | DONE | Build 39 | |
| No walking during battle in this build | SUPERSEDED | TODO s10 "Walking during battle" | Still planned |
| Walking during battle | PLANNED | TODO s10 "Walking during battle" | Needs boarding and interior service |
| Default: walking while docked first | DONE | Build 39 | |
| Default: station makes part better, never works | SUPERSEDED | STATIONS_IN_BATTLE s1 | As above |
| Default: interior state kept outside per-tick checkpoint | PLANNED | Work order s9a (boarding recovery helper) | Same as interior design |
| Default: crew interiors apply to new worlds only | NEEDS INFO | Not in TODO or work order | Unclear what it means for old saves |
| Default: owner grants stations and can take them back | DONE | STATIONS_IN_BATTLE s7 crewGrant | Build 53 |
| Build 40: 20 smart link rules in core-types7 pack | DONE | Build 40 | Every placeable part has an effect |
| Build 40: cons such as heat by fuel tank, vault by crew | DONE | Build 40 | Placement trade-offs |
| Build 40: rules act only on touching parts; test enforces | DONE | Build 40 | Test fails on unused parts |
| Build 40: every hull fills its grid; every part fits a hull | DONE | Build 40 | |
| Parts outgrow grid on big hulls | SUPERSEDED | Build 41 part growth (this doc) | Fixed by sqrt growth |
| Part stats do not reach battle (thrust, fire, heat) | SUPERSEDED | Build 41 battle fit (this doc) | Speed and fire reach battle; heat and power still open |
| Part growth: cells grow with square root of hull size (partGrowth 0.5) | DONE | Build 41 | Room on big hulls rises |
| Battle fit: speed multiplier from engine thrust after effects | DONE | Build 41 | Kept 0.5 to 1.6 |
| Battle fit: fire-rate multiplier from weapon effects | DONE | Build 41 | Kept 0.5 to 1.6 |
| Fit worked out only on install change, kept in checkpoint | DONE | Build 41 | One multiply per ship per tick |
| Ship builder shows "In battle" speed and fire rate | DONE | Build 41; build 47 | Own compact row |
| Radiation core beside engine: +8% thrust | DONE | Build 41 | Engine rule |
| Engines side by side: -5% thrust | DONE | Build 41 | Engine rule |
| Cooling beside engine: +4% thrust | DONE | Build 41 | Engine rule |
| Crew station bonuses reach battle | SUPERSEDED | STATIONS_IN_BATTLE s4 (ops in battle) | Built with battle ops, builds 50-53 |
| Heat, power from layout reach battle | PLANNED | TODO s10 "Heat, power and manoeuvre abilities simulated" | Data only today |
| Build 42: hatch only leads out from hull skin | DONE | Build 42 | Buried hatch is floor |
| Build 42: Walk aboard panel explains no way out | DONE | Build 42 | |
| Build 42: walkable starter dropship with interior | DONE | Build 42 | New players walk aboard |
| Build 42: starter recharge bay, battery, repair bay placed around interior | DONE | Build 42 | |
| Build 43: blocked exhaust -25% thrust | DONE | Build 43 | Shows in builder and battle |
| Build 43: fit check 0.3 ms per tick at 1,000 ships | DONE | Build 43 | Was 3.4 ms; 1 ship in 16 per tick |
| Build 43: holds found through one index | DONE | Build 43 | |
| Build 43: fit recomputed only when parts change | DONE | Build 43 | |
| Build 43: drag preview shows corridor shape and joins | DONE | Build 43 | |
| Build 43: drag preview shows battle speed and fire change | DONE | Build 43 | |
| Build 44: armour multiplier on damage taken (0.6 to 1.4) | DONE | Build 44 | Tougher layout takes less damage |
| Build 44: breach leaks not affected by armour | DONE | Build 44 | |
| Build 44: armour beside reactor, battery or core gives +15% HP | DONE | Build 44 | |
| Build 44: builder shows "damage taken" percentage | DONE | Build 44 | |
| Build 45: repair reach marks parts crew cannot reach | DONE | Build 45 | Red outline and list |
| Build 45: owner can rebuild starter interior tiles | DONE | Build 45 | Built-in parts cannot be removed as tiles |
| Build 46: stale server and performance-overlay tests fixed | DONE | Build 46 | 179 non-live combat tests pass |
| Build 47: hull library sandbox browser check | DONE | Build 47 | Tiles, board, walk, helm |
| Demo carrier browser check: board, rig, rifle, helm, thrust 38.73 to 42.61 | DONE | Build 39 | End to end, no page errors |
| Walking and station bonuses in battle need server-side leases | SUPERSEDED | STATIONS_IN_BATTLE s7 claims | Claims replace leases |
| Rule for holding a station while commanding a fleet | NEEDS INFO | Waiting on owner (this doc) | Not answered |
| Crew count visible in battle | PLANNED | TODO s10 "crew count visible" | Owner question open |
| Crew can have their own fleet while crewing | PLANNED | TODO s10 "crew's own fleet while crewing" | Owner question open |
| Where crew go when they die | SUPERSEDED | Work order s13 (dead stay dead unless respawn chamber) | Owner answer |
| Battle-scale weather: landing-site radiation or finer weather | PLANNED | TODO s10 "battle-scale weather" | Owner decision open |

## SHIP_COMPONENT_BIBLE_V0_2026-11-29.md

| Item | Status | Where in TODO/work order | Note |
|---|---|---|---|
| Component data in packs, not code (rarity, size, stats, rules) | DONE | Source s1, s2 | Catalogue merges packs |
| Open-ended content: later packs override earlier ones | DONE | Source s1 item 3 | Pack order and index.json |
| Hard-coded ship class and weapon tables moved to data | PLANNED | TODO s10 "Move the ship class and weapon table hard-coded in sim.js" | Still in sim.js |
| Interior private to captain only; server resolves damage | SUPERSEDED | Source s14 item 1; work order s9a | Crew seats and boarders now see inside |
| Component workbench (/components.html) and 14 tests | DONE | Source s2 | Workbench live in game |
| Generators for starter data and art | DONE | Source s2 | tools/build-component-*.py |
| Rarity scale open-ended with real-number ranks and colour blend | DONE | Source s3 | scale.js |
| Pack can add ranks such as Junk, Rare+ or Mythic | DONE | Source s3 | No code change needed |
| Rarity changes stats smoothly through in-between ranks | DONE | Source s3 (defaults.rarityEffect) | |
| Ship size classes Small 0, Medium 1, Large 2 | DONE | Source s3 | |
| Each size class about 5 times the area; validator warns outside 4 to 6 | DONE | Source s3 | Warning only |
| Area stats scale with area, range stats with length, rates not | DONE | Source s3 | |
| In-between and larger size classes resolve (1.5, 3, 4) | DONE | Source s3 | |
| Rough part-size table for three ship classes | SUPERSEDED | Build 41 part growth (CREW_WALKING doc) | Sqrt growth replaced area rule |
| Hangar table: six types with cells and door width | DONE | Source s4, s7 | Miner hangars 1.5 times fighter |
| Pros and cons as data: source, target, distance, side, effect | DONE | Source s5 | Interaction rules |
| Final stat = (base + adds) x (1 + multipliers) | DONE | Source s5 | Interaction lab shows effects |
| Twelve starter interaction rules | DONE | Source s5 | Build 40 added 20 more |
| Armour beside critical parts adds HP (+15%) | DONE | CREW_WALKING build 44 | Armour reaches battle |
| Per-cell random rolls and component instances with serials | MISSING | Source s5 and s11; not in TODO or work order | Diablo-style rolls not planned |
| Corridor, bulkhead, pipe, conveyor tiles with ports, one-cell | DONE | Source s6; CREW_WALKING build 39 | 42 interior tiles in data |
| Clearance per passage scales with ship size | DONE | Source s6 | Table in data |
| Actor clearance: drone 0.3, crew 0.6, engineer 0.8, heavy suit 1.4, mech 2.5 | DONE | Source s6; CREW_WALKING build 39 | Suit sizes |
| Walking follows matching ports; closed door or tight tile stops it | DONE | Source s6; CREW_WALKING build 39 | Edge-to-edge joins |
| Part serviceable only if actor can reach an adjacent walkable tile | DONE | Source s6; CREW_WALKING build 45 | Repair reach |
| Pipes and conveyors on the same port system for later flow rules | PLANNED | TODO s10 "conveyors and pipes" | Flow rules not decided |
| Six hangar types with distinct shapes | DONE | Source s7 | |
| Miner door wider by 1.5 area; door width scales with size | DONE | Source s7 | |
| Door glow rule: amber when closed, cyan when open | DONE | Source s7 | Presentation, built in game |
| Launch needs doors open; charging needs them closed | DONE | Source s7 | Built in game |
| Only captain sees layout; others get hull and visible damage | SUPERSEDED | Source s14 item 1; work order s9a | Later: crew seats and boarders see inside |
| Hit applied inward from entry side (applyHit, pure, deterministic) | DONE | Source s8 | Function exists, not wired |
| Wire applyHit into the combat worker | MISSING | Not in TODO or work order | Work order s9 interior world is separate |
| Layouts saved per ship; gateway keeps layouts out of shared snapshot | DONE | Source s13, s14 | Build 16 and 17 |
| Save blueprints | MISSING | Not in TODO or work order | Listed as not built |
| Art pack V2 used as delivered; four layers per asset | DONE | Source s9 | |
| New graphics: six hangars, repair bay, recharge bay, crystal converter and separator | DONE | Source s9 | |
| PNG masks override SVG masks per rarity | DONE | Source s9 | Mechanism described as built |
| 147 plain-language descriptions in core-descriptions pack | DONE | Source s10 | |
| Charging component-driven from recharge bays in the layout | DONE | Source s12 (build 15) | No cap in code |
| Hangar types gallery reads the catalogue | DONE | Source s12 | |
| Part types and rarity rolled from data loot tables | DONE | Source s13 (build 16) | |
| Carrier layout = base layout plus parts installed in hold | DONE | Source s13 (build 16) | Cargo store is the record |
| Repair from repair bays; prices fall and speed rises with bay efficiency | DONE | Source s13 (build 16) | |
| Hangar page draws hull grid; install and remove parts | DONE | Source s13 (build 16) | |
| Parts sold in market at the seller's price | DONE | Source s13 (build 16) | |
| Rotate parts in the UI | MISSING | Source s13 "still open"; not in TODO | Tile rotation exists; part rotation not |
| Install parts into Rooks' own layouts | MISSING | Source s13 "still open"; not in TODO | Not planned |
| Wiring the weapon catalogue (weapons from data) | PLANNED | TODO s10 "Move the ship class and weapon table" | |
| Engine effects wired into battle | DONE | CREW_WALKING build 41 | Battle fit speed |
| Hulls as data (15 imported); placement driven by outline | DONE | Source s14 (build 17) | |
| Large inside-view editor: grid, preview, rotate, place, total | DONE | Source s14 (build 17) | |
| Per-ship layouts for every ship class | DONE | Source s14 (build 17) | |
| Private delivery of interior to owning seat only | DONE | Source s14 (build 17) | |
| Parts bought on Market page from player listings | DONE | Source s14 (build 17) | Station shop is separate |
| Crew leave post, walk, fire guns, open doors, repair in battle | PLANNED | TODO s10 "Walking during battle" | Recorded requirement, not built |
| Interior visibility extends to each crew seat aboard | SHELVED | TODO s10 "Interior view in battle" (build 67) | Recipient-set change, shelved |
| Interior scanner: flashlight cone, depth by scanner strength | PLANNED | Work order s9a (scanner service, depth formula) | Per-viewer reveal computed on server |
| Scanner needs line of sight from outside the hull | NEEDS INFO | Source s14 item 2 open | Open question |
| Target gets a warning when scanned | NEEDS INFO | Source s14 item 2 open | Open question |
| Station shop creates new parts at a price | PLANNED | TODO s10 "Station shop, price rule" | Market trades existing parts only |
| Heat and coolant networks, power routing | PLANNED | TODO s10 "Heat, power and manoeuvre abilities" | Placeholders today |
| Flow rates on pipes and conveyors | PLANNED | TODO s10 "conveyors and pipes" | Placeholders today |
| Rarity distribution for loot | NEEDS INFO | Source s11 "placeholders only" | Balance not decided |
| Component larger than its hull class allowed? | NEEDS INFO | Source s11 open | Nothing forbids it today |
| Balance: every number in the packs | MISSING | Not in TODO or work order | No balance pass planned |
| Component condition and location damage stored per ship | MISSING | Not in TODO or work order | Condition model not planned |

## SMALL_CRAFT_PARTS_MANEUVERS_AND_HEAT_2026-11-30.md

| Item | Status | Where in TODO/work order | Note |
|---|---|---|---|
| Square uniform tiles (grid.cell 0.22) for the seven small craft | DONE | Source s1 | Grids 9 x 9 to 12 x 7 |
| Change tile size by rerunning tools/square-hull-grids.cjs | DONE | Source s1 | Tool exists |
| Larger hulls moved to square tiles | MISSING | Not in TODO or work order | Listed as not built |
| Multi-tile engines: heavy, twin-nozzle, ring, side-pod, afterburner | DONE | Source s1 table | Data and art in ext folder |
| Multi-tile manoeuvre parts: bank, air brake, loop, strafe | DONE | Source s1 table | Data and art built |
| Flare dispenser, 1 x 1 | DONE | Source s1 table | Data and art built |
| Heat parts: heat pipe, heat pump, exterior radiator, coolant tank, vent valve | DONE | Source s1 table | Data and art built |
| Flight computer, cloning station, plasma capacitor parts | DONE | Source s1 table | Data and art built |
| Boost, barrel-roll and dodge modules carry real numbers | DONE | Source s1 | In pack core-types3-small-craft |
| Small-craft pack built by a script, values editable | DONE | Source s1 | tools/build-small-craft-pack.py |
| Exterior parts cool only through edge tiles | DONE | Source s1 | Tested; garage totals show it |
| Hangar shows real hull outline; hull library sandbox mode | DONE | Source s1 | Free trial, nothing saved |
| Abilities data: duration, energy cost, cooldown, heat on use | DONE | Source s2 | In pack |
| Abilities run in the combat simulation | PLANNED | TODO s10 "Heat, power and manoeuvre abilities simulated" | Data only today |
| Boost: speed x1.6 for 2 s, not while turning | PLANNED | TODO s10 manoeuvre abilities | Proposal |
| Bank: speed x1.5 for 1.2 s, only while turning | PLANNED | TODO s10 manoeuvre abilities | Proposal |
| Air brake: reverse thrust, vents 2 percent heat per use | PLANNED | TODO s10 manoeuvre abilities | Proposal |
| Loop: half-loop flip, expensive and hot | PLANNED | TODO s10 manoeuvre abilities | Proposal |
| Strafe: sideways burst, 0.5 s | PLANNED | TODO s10 manoeuvre abilities | Proposal |
| Dodge: lateral hop of 60 units | PLANNED | TODO s10 manoeuvre abilities | Existing module |
| Flare: 3 decoys for 2 s against guided missiles | PLANNED | TODO s10 manoeuvre abilities | Proposal |
| Barrel roll: deflect share of hits to armour (recommended) | NEEDS INFO | Source s6 item 2 | Owner decision open |
| Barrel roll: invulnerability variant for playtests | NEEDS INFO | Source s6 item 2 | Owner decision open |
| Triggers as data: turn lock, turn only, straight only, reversing | PLANNED | TODO s10 manoeuvre abilities | Data design; sim not run |
| Brake-boost combo: boost cheaper for 1 s after air brake | MISSING | Not in TODO or work order | Ideas list only |
| Drift mode: heading and velocity decoupled for a few seconds | MISSING | Not in TODO or work order | Ideas list only |
| Vent burst: spend stored heat for thrust | MISSING | Not in TODO or work order | Ideas list only |
| Phase hop: short blink with high energy cost | MISSING | Not in TODO or work order | Ideas list only |
| Slingshot: speed kick crossing radiation field seams | MISSING | Not in TODO or work order | Ideas list only |
| Jink: passive lateral wobble while firing | MISSING | Not in TODO or work order | Ideas list only |
| Overcharge burst: heat into shield or damage bonus | MISSING | Not in TODO or work order | Ideas list only |
| Cloak or radar mask reducing detection | MISSING | Not in TODO or work order | Ideas list only |
| Neighbour rules for manoeuvre modules (capacitor, battery, cooling, reactor, computer, heat sink) | DONE | Source s3 | In pack; scale with rarity |
| durationPerHeat and heatOnUse attributes in pack | DONE | Source s3 | Read heat at use: not run yet |
| Heat level = 10 percent steps of heat limit | NEEDS INFO | Source s6 item 1 | Open question |
| Heat as a resource: cold, hot and sensitive builds | PLANNED | TODO s10 "Heat, power and manoeuvre abilities simulated" | Heat model not built |
| Plasma capacitor overcharges weapons per heat | PLANNED | TODO s10 heat and power | Not run in sim |
| Sensitive parts with heat limits shut down; dependants stop | PLANNED | TODO s10 heat and power | Limits in design only |
| Heat source beside sensitive part lowers its limit by 10 percent | DONE | Source s4 (rule in pack) | Data only |
| Heat conduction between touching tiles; heat pipe 4 times better | PLANNED | TODO s10 heat and power | Model not built |
| Heat pump moves heat against flow using power | PLANNED | TODO s10 heat and power | Model not built |
| Coolant tank stores a heat spike and returns it slowly | PLANNED | TODO s10 heat and power | Model not built |
| Vent valve dumps stored heat for thrust | PLANNED | TODO s10 heat and power | Model not built |
| Pipes and pumps as thermal side of conveyor and pipe interior | PLANNED | TODO s10 "conveyors and pipes" | Materials pipes later |
| Heat model sketch: capacity, conduction, radiators, pumps, pure function | PLANNED | TODO s10 heat and power | Sketch, not built |
| Mockups page for the seven small craft | DONE | Source s4, s5 | fleet-mockups.cjs |
| Power net negative on every mockup design (-2 to -16) | NEEDS INFO | Source s5 finding | Owner judgement; no decision recorded |
| Heat made exceeds cooling on Anvil and Needle | NEEDS INFO | Source s5 finding | Intended hot builds? Not decided |
| Cloning station on small craft at all, or medium and up only | NEEDS INFO | Source s6 item 3 | Interior doc s11 minSize 0.5 implies medium and up |
| Sensitive part restarts by itself once cool, or manual restart | NEEDS INFO | Source s6 item 4 | Interior doc has per-part mode, not decided here |
| Tile size for larger hulls: keep 0.22 or step up per tier | NEEDS INFO | Source s6 item 5 | Default kept, owner not asked |
| Per-ship hull choice for owned ships | SHELVED | TODO s10 "hangar placement in the builder (shelved build 68)" | Hull library is a sandbox only |
| Interior scanner (not built) | PLANNED | Work order s9a (scanner service) | Same as interior doc |
| Crew inside view (not built) | SHELVED | TODO s10 "Interior view in battle" (build 67) | Shelved |

## SHIP_COMPONENTS_AND_GARAGE_REQUIREMENTS_2026-11-29.md

| Item | Status | Where in TODO/work order | Note |
|---|---|---|---|
| Launch needs cargo doors open; warning message if not | DONE | Source s1 (B12) | |
| Charging needs doors closed; opening stops charging, no auto restart | DONE | Source s1 (B12) | |
| Charge slots and charge rate fields (defaults 2 and 1) | DONE | Source s1 (B12) | |
| Launching works while another ship charges | DONE | Source s1 (B12) | Redraw bug fixed |
| Orbital Hangar shows hull and energy red, yellow, green | DONE | Source s1 (B12) | |
| Cannot descend with components listed for sale; reason shown | DONE | Source s1 (B12) | Server rule redeployReason |
| Old menu shell removed from lobby | DONE | Source s1 (B12) | |
| Recharge all and repair all in orbital Hangar | DONE | Source s6 (B13) | Flat $5, only when needed |
| Dynamic repair and recharge costs and the price rule | PLANNED | TODO s10 "Miners... station shop, price rule" | Price rule deferred |
| Charging rate and ships charged at once from components | DONE | Interior bible s12 (build 15) | Conflicts with B13 "not built"; later build wins |
| Ascent and descent effects by engine type and components | MISSING | Not in TODO or work order | Engine effects not built (B13) |
| Location-based component damage, more on larger ships | MISSING | Not in TODO or work order | Same idea as interior trace doc |
| Internal structure private; only captain sees internals | SUPERSEDED | Interior bible s14 item 1; work order s9a | Crew and boarders now see inside |
| Damage applied internally from hit direction relative to front | MISSING | Not in TODO or work order | Interior hit model not planned |
| Adjacency boons and nerfs on parts | DONE | Interior bible s5 | Twelve starter rules; build 40 adds 20 |
| Pipes and conveyors inside ships (Mindustry-like) | PLANNED | TODO s10 "conveyors and pipes" | |
| Hidden internals filtered at gateway (hull and visible damage only) | DONE | Interior bible s13 (build 16) | |
| Component-driven speed and charge from owning worker | DONE | CREW_WALKING build 41; interior bible s12 | Speed and charge built |
| Component-driven energy, cargo and effects | PLANNED | TODO s10 "Heat, power and manoeuvre abilities" | Energy and cargo not built |
| Per-cell rolled attributes and item or power flow on pipes | PLANNED | TODO s10 "conveyors and pipes" | Needs catalogue decided first |
| Effects by engine type: renderer picks effect from snapshot data | MISSING | Not in TODO or work order | Presentation only; engine type not in snapshot |
| Garage services use cargo store, service marker and receipts | DONE | Source s3 item 5; s6 (B13) | Recharge and repair protocol |
| "All ships" order expands to one service per ship | DONE | Source s3 item 5; s6 (B13) | |
| Catalogue of categories (structural to crew) | NEEDS INFO | Source s4; not in TODO | Scope of parts to build not decided |
| Three construction systems: external LEGO-style blocks | MISSING | Not in TODO or work order | Not scheduled |
| Three construction systems: internal Tetris-style grids | DONE | Interior bible s6 and s14 | Built as tile grid |
| Three construction systems: hull-specific hardpoints | MISSING | Not in TODO or work order | Not scheduled |
| Radiation core efficiency by alignment (100, 67, 34 percent) | MISSING | Not in TODO or work order | Adjacency rule not built |
| Exact adjacency formulas | PLANNED | Interior bible s11 (placeholders) | Open in review |
| Footprint catalogue of parts | NEEDS INFO | Source s4 open list | Part shapes built; catalogue status unclear |
| Power routing, heat and coolant networks | PLANNED | TODO s10 "Heat, power and manoeuvre abilities" | Open in review |
| Rarity distribution for loot | NEEDS INFO | Source s4 open list | Not decided |
| In-field repair (surface repair from crystals) | PLANNED | TODO s10 "surface repair from crystals" | |
| Ship Construction and Component Bible written first | DONE | Source s5 item 1 | SHIP_COMPONENT_BIBLE doc |
| Garage id-table refactor | MISSING | Not in TODO or work order | Named in proposed order only |
| Component-driven battery, charger and engine type | PLANNED | TODO s10 "Heat, power and manoeuvre abilities" | Charger built; battery and engine type open |
| Repair of Rook parts (Rooks have none) | MISSING | Not in TODO or work order | Not planned |
| Miner ships in the roster | PLANNED | TODO s10 "Miners and miner docks" | |
| Three miner hull outlines in renderer | DONE | Source s6 (B13) | |
| Hangar door glow in battle view and Hangar page | DONE | Source s6 (B13) | |
| Six hangar type shapes with miner door widths | DONE | Source s6 (B13) | |
| Garage buy and replace of parts | MISSING | Not in TODO or work order | Market buy built (interior bible s14); garage buy not planned |
