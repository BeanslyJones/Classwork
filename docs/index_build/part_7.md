### README.md
- Date: none
- Kind: readme
- Summary: Top-level README for the RADIANT WARFRONT prototype pipeline, with a build-order status table for prototypes 01-09 and a list of open forks that point to DECISIONS.md for owner answers.
- Authority for: prototype build-order status (steps 1-9) and the pointer to DECISIONS.md as the place owner answers live
- Status hint: partly superseded: the file says the nine forks are answered in DECISIONS.md and the prototypes have not yet been updated to match; the decisions themselves are not reproduced here
- Decisions:
  - L26-27: "Answered - see DECISIONS.md. All nine forks below now have owner answers (camera partly deferred to playtest)." Answer content is not in this file; line 30-33 lists the nine fork topics (descent energy-bank, battery-vs-field upgrade path, third no-drain condition, per-class dodge specials, outfit shared IFF, artillery circle grow-vs-tighten, camera quadrant-split vs light overlay, opposition cap scaling, scatter radius numbers).
  - Note: L35-37 lists four decisions "I made that deserve review" (Claude's own, not owner-approved): not counted as owner decisions.
- Open proposals: none (the "waiting on the owner" forks at L24 are answered per L26)

### docs/EGM_RUNDOWN_COMPREHENSION_2026-12-10.md
- Date: 2026-12-10 (filename)
- Kind: review/report
- Summary: A reviewer's comprehension report on GAME_DESIGN_RUNDOWN.md listing what the reviewer understood of the game and the blockers, major issues and undefined terms it found.
- Authority for: none (reviewer report, not a source of design truth)
- Status hint: historical: a point-in-time reviewer read of the rundown and work order; its questions may since be answered elsewhere
- Decisions: none (it records no owner rulings; the reviewer's open questions at L31-L135 are not decisions)

### docs/EGM_WEEK_REVIEW_2026-12-09.md
- Date: 2026-12-09
- Kind: review/report
- Summary: Stage 5 big-picture week review of Elephant Goldfish builds 64-66 that lists done work, problems, a recommended order and a section of owner decisions taken after the review.
- Authority for: owner decisions on small shard default, value "saved" durability rule, standby copies, and freezing stopgap value code (as of 2026-12-09)
- Status hint: partly superseded: the owner decisions at L46-50 are current; the "Decisions for the owner" list at L39-44 is answered by L46-50; the recommended order (L31-37) is a plan
- Decisions:
  - L8: MassDrift alignment decided: recovery every tick x8, shards by player, JetStream, key-value inputs, 75 ms, visibility yes, collision no (2026-12-09, recorded as decided in "Done this week")
  - L47: Small shards are the default; shard size is a setting; no hard-coded counts or sizes anywhere in the game (2026-12-09)
  - L48: Value "saved" rule is Claude's call, modular: durability setting with modes `disk` (batched disk commit about once a second; default) and `replicas:N` (N in-memory copies on different machines, disk behind); default `disk` (2026-12-09)
  - L49: Standby copies: NOT decided; owner unsure; default off as a setting; hand-off design should first check whether slices already swapped each tick give a free standby (2026-12-09)
  - L50: Freeze the stopgap value code (mining tally, value queue, AMANN_SETTLE, AMANN_JOURNAL interim paths); no new work; the ledger (M5) is where value goes (2026-12-09)
- Open proposals: L44 "Still open: write lanes (sec 14), value-hold tiers (sec 15), bursts (sec 16)" (open at this date, per the review)

### docs/MASSDRIFT_SERVICE_MAP_2026-12-10.md
- Date: 2026-12-10
- Kind: design
- Summary: Table comparing MassDrift's services (from its reference architecture) with our build 66 services, with the change each needs, plus the owner's 2026-12-10 idea for separate cargo, money and mining services over a shared JetStream hot log.
- Authority for: the service-by-service mapping to MassDrift and the planned change per service (as of 2026-12-10); the status of the hot-log economy proposal
- Status hint: current for the mapping table; the cargo/money/mining hot-log idea is an open proposal awaiting the owner
- Decisions:
  - L14: Inputs store decided: JetStream key-value, in memory (decided before this doc, per the 2026-12-09 review)
  - L11: Collision services: "Owner said no earlier; confirm whether that still stands" (owner decision recorded as an earlier no; not re-confirmed here)
  - L26: Owner rule: every service reports its load (Services table and monitor kept)
  - L23: Stopgap journal, cargo, money queue and mining tally are frozen and become the ledger (M5) (follows the 2026-12-09 owner freeze)
- Open proposals:
  - L28-38 (Owner idea, 2026-12-10): cargo, money and mining as separate services sharing one JetStream "hot" log, with an archiver copying older events to permanent storage; status stated as "proposal, awaiting the owner"

### docs/design/MULTIPLANE_COMBAT_2026-12-10.md
- Date: 2026-12-10
- Kind: design
- Summary: Design discussion for expandable 2.5D combat planes (Air, Transition, Ground, with room for more), with owner direction, a proposed data model, architecture fit, zoom, interiors, a prototype plan and open decisions.
- Authority for: the owner's stated direction for multi-plane combat (as a design discussion; not implementation authorization)
- Status hint: current as a design discussion; the doc itself says it is not implementation authorization and that implementation waits on owner authorization
- Decisions:
  - L6: Owner direction: preserve juggle gameplay; use discrete flat 2D planes rather than precise altitude or full 3D aiming
  - L7: Owner direction: initial small test is Air, Air/Ground Transition, Ground; expansion must not require a core rewrite
  - L8: Owner direction: ships in high, middle and lower planes can have asymmetric interaction permissions (own plane only, upper only, lower only, both, or combinations); detection, firing, movement and other interactions need not match
  - L9: Owner direction: huge ground ships may extend into transition and be detectable from above; dive bombers may enter transition during attack runs; specialized ships may break default rules
  - L10: Owner direction: each size tier carries roughly four ships of the next lower tier; this is capacity, not an established 4x scale; exact dimensions open
  - L11: Owner direction: each ship type has a maximum zoom-out, modifiable by parts; only large ships have extreme zoom
  - L12: Owner direction: onboard infantry combat is planned; preserve existing interior/boarding design
  - L13: Engine discussion: no migration approved; benchmark existing GPU renderer before considering replacement
  - L19 (restating frozen CORE_RULES.md): do not create one worker per plane; do not add jobs to conductor; do not replace player sharding with geographic/altitude ownership; any geographic placement is a separate approved policy
  - L19: plane-aware collision and projectile changes require explicit owner approval under rule 10
  - L21: Existing saves require an explicit compatibility/migration plan, not silent reset
  - L33: Do not divert agents into implementing this document until the owner authorizes the specific changes
- Open proposals: L32-33 open decisions (ship dimensions, transition permanence or energy limit, transition timing, zoom/leash coupling, interior-migration interaction, engine selection after measurement)

### docs/INTERIOR_DAMAGE_REPAIR_AND_VISIBILITY_2026-11-30.md
- Date: 2026-11-30 (filename); owner questions 2026-11-30; some owner decisions dated 2026-12-03
- Kind: design
- Summary: Design for ship interiors covering damage from outside, sleeping interiors, per-part condition rules, repair tiers, repair droids, and who can see inside, with a list of open questions.
- Authority for: owner-decided per-part shutdown behaviour (L24), no spreading fires (L76), and owner sightline/facing rule (L128) as recorded here; the rest is a design proposal
- Status hint: partly superseded: L141 and L74 carry 2026-12-03 corrections (sleeping interior must not sit in per-tick checkpoint; capabilities summary does not exist yet); section 11 says the simulation does not read condition rules yet
- Decisions:
  - L24: Decided by the owner: it depends on the part; some parts break if they get too low; some restart after cooling; parts beside them can reboot things; cloning stations are not for small craft
  - L76: No spreading fires (owner's decision): damage applied where dealt, plus what an explosion's own radius reaches; nothing advances on its own across the ship
  - L128: Sightlines and facing (owner, 2026-12-03): a person aboard sees only their view cone (facing, width, range cut by walls/doors/bulkheads); each crew member and boarder has a turn speed
  - L80: The pipeline's use of heading and attack direction is "the owner's idea" as the doc frames it (the doc calls it the right core)
- Open proposals: L162-168 open questions (sector count, droid refund, crew repair, captured-ship droids, thermal scan reach, sightline sound, defender sensor layout); section 9 decisions "to make" with recommendations (L152-158) are not yet owner-approved

### docs/GAME_DESIGN_RUNDOWN.md
- Date: 2026-12-11 (doc says it reflects owner decisions up to 2026-12-11; Nov 22-29 rulings included where not replaced)
- Kind: design
- Summary: Plain-English game design rundown for Amann Assault covering glossary, sortie flow, first contract loop, planes, radiation, ships, crew, boarding, sensors, economy, orbit menus, server layout, and appendices on supply, reputation and artificial fields, with labelled Decided / Proposal / Idea / Older alternative entries and a numbered open-question list (section 16).
- Authority for: the owner-decided game rules for the sortie, contract loop defaults, planes/radiation table, crew and repair rules, economy and server layout (where labelled decided or not labelled); section 16 is the list of open questions
- Status hint: current for decided text; "Older alternative" items (sections 16 items 1-14) are superseded by the "now" positions; the doc says text without a label is decided
- Decisions:
  - L3: Doc reflects owner decisions up to 2026-12-11; Nov 22-29 rulings count as decided unless a newer decision replaces them
  - L22-23: Orbital window is 20 minutes open, 20 minutes closed (settings)
  - L50, L372: Dropship is a Frigate; every player starts with one; starting loadout one fighter, one miner, one dropship, one energy pack (dropship decided; rest a proposal per L372)
  - L51: Rook is a Fighter that can mine
  - L55, L388: Energy is one pool per ship, held in batteries and refilled by reactors; shields recharge from it
  - L105, L615: Server copies the MassDrift layout; owner has frozen the layout as core rules
  - L109: Players are assigned to slots by hash; slot count is a setting
  - L111-112, L617: Tick-gated parts are only workers, collision and visibility; the conductor starts each tick (75 ms default)
  - L129, L624, L640: The MMO never pauses; if weather fails the last rad map stays frozen and an alarm is raised
  - L158: Descent is the real live-world flight, no separate mini-game
  - L163: Each stage change is recorded exactly once; a ship may go back
  - L190-192: No descent abort; abort an ascent by cutting throttle and landing gently; abandoning self-destructs ships; no return after personally leaving a sortie; no second active sortie at once
  - L191: Extraction is player by player
  - L195-199: Only a successful gateway crossing into orbit takes items out of the live world; contract pay does not wait for extraction
  - L212-224: First-loop defaults (decided): goal Defend; payment held in full when posted; one taker; accept by 10 min after posting; hold for 5 min; poster approval within 2 min else automatic payout; failure = full refund; nobody accepts = full refund; no rejection in first loop
  - L230: Approval button works from anywhere, including orbit; speeds payment only, poster cannot reject a completed job in first loop
  - L232: Contracts service judges completion from journal after the fact; nothing about contracts runs on workers or conductor
  - L246: Defend goal is decided
  - L272-273: Bonuses come only from records, never from client claims; service pay earned while holding a post
  - L274: Concurrent-contract terms: Strict, Approval Required (default), Open
  - L283: Orbit is menus only; no fighting in orbit
  - L282: One planet, 1,000 miles across; one game unit is one metre; area of operations about 1 km
  - L288: Battlefield is 2.5D
  - L293, L300: Transition penalty default 33% worse (a setting); ships above a set size are always visible from other planes (threshold open)
  - L296-297: Staying in Transition needs special shield or hull; Air ships take the biggest Transition penalty; dropships punch through
  - L298: Plane rules are data
  - L305-308: Weather is emergent (Band Lab); weather does not run out; one planetary weather service on a slow clock; a spot holds radiation about ten minutes; server publishes rad map; players never see the raw simulation
  - L309: Fronts and zone boundaries carry a danger margin
  - L310: Seams carry mild damaging discharge; no stacked crossing bonuses
  - L311: Radiation service checks only on change, never by polling
  - L315-321: One core type for the whole ship (weapons, shields, energy, thrusters); 100% own type, 67% neighbour (33% worse), 34% opposite (66% worse); flight time examples 100/67/34 s
  - L323: All numbers are settings; opposite types not neutral; starter mining beam uses same table
  - L325: Effects must be visible with icons and labels as well as colour
  - L326: No universal best colour; no permanent immunity; kinetic, heat, pressure and explosive damage work everywhere
  - L333: Ships inside a closed dropship are sheltered from storm effects
  - L334: Orbital feed shows only what is already visible; never predicts
  - L337-338: Crystals gathered only on the ground, four types; storm rain crystals created once with anti-farming caps
  - L339-340: Everything without energy crystallises on the surface including every wreck; out of energy a ship crashes and turns to crystal; a destroyed ship falls for a few seconds then crystallises
  - L346-348: Returning to a place restores what was left (mined-out crystal stays gone); no arbitrary resets of economy or ships
  - L355, L368: Size classes are data; each class can carry smaller ships
  - L359-366: Class table (Fighter, Corvette, Frigate, Destroyer, Cruiser, Battleship, Carrier, Dreadnought/Titan); small craft have one pilot and no other crew
  - L369-370: Hull is a budget, loadout is the role; hull is the ship's identity; existing designs and roster names kept
  - L371: Ships without ascent technology must be carried to orbit
  - L375: All content is data, never code
  - L376: Parts have real shapes on a square tile grid (decided per L642)
  - L377: Neighbour rules give pros and cons, previewed in the builder
  - L378: Every part has a condition percentage; interiors are private to the ship's own people
  - L381: Ships are built only in orbit; no on-planet ship building; parts frozen once a ship leaves orbit
  - L387: Hull damage stays for the rest of the sortie unless repaired
  - L391: An empty shield does not crash the ship; an empty energy pool does
  - L392: Energy is spent on shield recharge, manoeuvres, Transition fighting, radiation outside own type, storms, low hops and crew respawn
  - L400: Heat, power, abilities and bursts are handled by a service, not the workers
  - L404: Manoeuvre modules are data with energy cost, cooldown and heat; no free teleport or invulnerability
  - L405-406: Standing orders are the last order given; base commands are heading, retarget, dock, self-destruct, select weapon
  - L412-414: Passengers take damage when dropship is hit; if destroyed, everyone inside is lost; unloading is a setting; no passenger aboard and on the surface at once
  - L417: Docking needs request, acceptance and open doors; hangar doors can be damaged
  - L431: Damage goes inside only on a breach; hits that do not breach never touch interior systems; deterministic and never depends on who is watching
  - L432: No fires (per L644); a breach is a hole with pressure loss
  - L435: Each AoE blast is one explosion event; each victim hit once
  - L441: Friendly fire is a toggle; the real game will have it on; may be set per weapon; IFF stops guns locking onto friends
  - L445-446: Dropship counts as Cruiser size for collision (setting); fighters do not collide with frigates; first collision test: fighters can hit the dropship, nothing else collides
  - L443: Collision is on hold
  - L457: Only Frigates and larger have crew
  - L461: A player flying alone runs their dropship from the pilot station with AI modules filling other stations
  - L464: Every crew member is a player; a player holds one thing at a time (one crew station or one helm)
  - L465: Dead crew stay dead unless the ship has a respawn chamber (costs energy)
  - L466: Skills last one mission and grow from commands given at the crew station, with a cap
  - L467: Per-ship policy says who may take a crew station
  - L468: Mission command, ship ownership, assigned stations and simulation control are four separate things; clan membership and contracts never grant control of another's ships
  - L471-472: Roles Pilot, Gunner, Command, Engineering, Hangar, Security; an empty station's part does not work unless crew, AI module or backup fills it
  - L473: AI modules run as an AI service through the same validators, never inside the simulation
  - L477: Every owner can zoom into their own ship; walking and repair need crew or a droid aboard
  - L478-479: Interior sleeps until woken; default 4 steps per tick in a fight
  - L483: Intact plating shields crew
  - L489: Captured-alive custody is limited, never permanent
  - L490: After death, career and records stay; cloning not confirmed
  - L493-494: Field repair up to about 90% from hold materials; dock repair up to 100% for Amann; destroyed parts gone; cores and crystal parts cannot be field-repaired
  - L495: Repair droids run on own batteries; players order them or set a policy; droids can be shot
  - L506: Several ships may dock to one target and stay linked until undock; docked ship moves with its host and keeps own hull, energy and crew
  - L507: Blast doors close on pressure loss or command and absorb damage until they fail
  - L508: Captures move value, so go on the hot log; boarding never creates duplicate loot
  - L517: Only boarders, players aboard and scanners see inside a ship
  - L518: Sensors run in visibility and scanner services, never the workers
  - L521: Mission ring is visible only to players assigned to it, never the enemy
  - L522: Tether turns a ship back at the ring edge; strictness drop-down off to strict; tethered groups turn around on their own (default level open, section 16 item 50)
  - L524: Zooming out never changes the mission ring
  - L527: Each ship type has a maximum zoom-out; tiny fighters become icons
  - L528: Plane switching by Shift+scroll, keys or on-screen picker; other planes dimmed (toggleable)
  - L529-530: Targeting limited to planes the ship's rules allow; server sends only what the player may see; switching views is client-side
  - L537: Mining beam is a cone, on by default on Rooks
  - L538-539: Several miners on one crystal served in server order; a full hold stops mining with nothing lost; depleted crystal disappears; dead or carried ships cannot mine
  - L542: Material pool is 50% of destroyed parts' material value (setting), applied once; plus cargo carried
  - L543: A capable ship can claim a wreck at once, whatever its faction, even under fire
  - L547: Each hull has its own cargo grid with weight and volume limits
  - L548: Jettisoned cargo becomes a single world item
  - L549: Custody, beneficiary and recipient are tracked separately
  - L550: On extraction, recovered salvage goes to the contracts service first; with no salvage contract everything goes to the extracting player
  - L551: Manifest (orbital storage) is finite and can be expanded; overflow stays aboard
  - L559: Money (Amann) can be spent anywhere any time; buying, selling and trading items happen at orbital stations
  - L560: Money and items count only once saved, with unique id; duplicates rejected; pending items cannot be used; 1-second hold per value change (setting); a live ship cannot be deployed twice
  - L561: Contract pay lands at once in taker's balance on approval or approval time-out
  - L562: Item history recorded; depth of visibility depends on skill or technology
  - L569: Command Rank sets missions a player can create per day and players hireable per mission
  - L570: Experience Rank gates official market purchases and licences; never stops salvaged gear working
  - L571: Refusing a voluntary order does not lower conduct; new pilots are not treated as bad
  - L576: Leaders pay players under them as mission pay, not contracts; players may disobey or leave at a REP cost
  - L580: Clans have shared treasury and storage with tax rate shown to members
  - L588-599: Orbit menu order fixed: Home, Hangar, Market, Manifest, Contracts, Fleet, Descent
  - L604: Open roster, no closed lobby; build for the final MMO now
  - L606: Simple test bots count as hostiles in the first contract loop
  - L608: A disconnect never destroys a ship by itself; keeps last order and tether; reconnecting reclaims the ghost as it is
  - L609: Optional modules can be switched off; identity, command, mission records and settlement always stay on
  - L619: Two battle workers are the reference setup; counts are settings
  - L626: Nothing hard-coded; every number is a setting; every service reports its load; anything needing a change inside the workers' simulation goes to the owner first
  - L625: Scale steps (5 to 12,000 players) are a setting
  - L699: Settled by WO 13q (parenthetical): "hold for" starts when the taker's first ship enters the COP; of two simultaneous accepts the first recorded wins; the COP ring is seen only by poster and takers
  - L717: Supply contract ordering is decided: live orders, buy and reserve at once, name taker, pickup rights to that cargo only; first/second/third choices allowed; void if nothing acceptable bought
  - L720: Supply delivery fee for a single load is all or nothing (a genuine tracked attempt earns it even if it fails); ship-loss reimbursement separate
  - L721: Contracted energy guarantee outranks ordinary recharge settings (tentative)
  - L731: Real-world misconduct is handled by conduct moderation, never an Amann fine; wealth cannot buy immunity
  - L733: Target worth more captured alive; each warrant has one tracked case
  - L749-750: Only the first artificial field covering a spot affects units there; helpful field halves mismatch penalty; harmful field halves remaining effectiveness
  - L753-762: Recharge serves allies only; tiers set by supplier's remaining energy (under 25% squad only; 25-50% plus faction; 50-75% plus clan; 75-99% all allies)
- Open proposals: L236 (board filters), L241-276 (contract building blocks beyond first loop, marked Proposal), L504 (boarding ownership by holding command station), L702 (hot log design still a proposal), L739 (journalist players and careers, proposal)
- Open questions: section 16 (L630-707) lists 63 items; these are not decisions

### docs/code_review/part_M.md
- Date: 2026-12-11 (reviewer pass, stated in L3)
- Kind: review/report
- Summary: Code reuse review of value, persistence and gameplay logic in the prototypes folder, giving KEEP / MOVE / REWRITE verdicts per file, hard-coded numbers to become settings, and what contracts and built-claims actually have in code.
- Authority for: none (review of code against design; not a source of owner rulings)
- Status hint: current as a 2026-12-11 code snapshot; it names several design claims as refuted (100% encase, global window clock, timer-based crew XP) that the owner rules govern
- Decisions:
  - L60 (and L252, L279): Crew XP must come from accepted commands, not a 16-tick timer; the doc cites an owner rule dated 2026-12-07 (memory note) and says the current timer contradicts it
  - L4, L11 (reference only): CORE_RULES.md and the hot-log proposal are the checklist; no new owner decision is stated in this file
- Open proposals: L273 "Do first" list and L281 (AMANN_SETTLE=point conflict with "counts only once saved") are reviewer recommendations awaiting owner review; hot-log design is "waiting for the owner" (L272)

### docs/sweep/part_A.md
- Date: none in filename; entries dated 2026-12-07 to 2026-12-10 and owner dates 12-08 to 12-10 inside
- Kind: review/report
- Summary: Sweep table of MassDrift alignment and session-summary items, each tagged DONE, PLANNED, MISSING, SUPERSEDED, NEEDS INFO, DROPPED or SHELVED, with the TODO or work-order row it maps to.
- Authority for: none as a whole; it is a status tracker. The owner answers it cites (below) are the points to check against the originals.
- Status hint: historical snapshot (about 2026-12-09 to 12-10); many rows are marked SUPERSEDED by WO 13 owner answers
- Decisions:
  - L12: Owner 12-10: copy MassDrift (dozens of shards) for now; shard count is a setting (AMANN_SHARDS default 72 was only an example)
  - L21: Owner 12-08: try JetStream key-value first for the intents store
  - L22: Owner 12-08 requirement: intents store behind one put/get/scan interface (not yet in TODO or WO)
  - L23: Owner 12-08 note: Valkey backend later for a Linux server (no TODO or WO row)
  - L26: Owner 4a #1 chose the MassDrift way: recovery stream saves every tick, last 8 slices per worker; replaces recorder
  - L29-30: Owner 4a #2: only the dead worker's shards move to a live worker (owner yes)
  - L31: Owner answered 12-10 yes: conductor reassigns a dead worker's shards on ack timeout (WO 13)
  - L34: WO 13 owner answer: one warm spare, to be tested (earlier "off by default" superseded)
  - L35: Owner 12-10: test warm-up, shutdown and moving shards to the spare
  - L48: Owner 12-10: step back and look at hot-log options first
  - L52: WO 13: no money during play; trading off-map at stations (money services split superseded)
  - L53: WO 13: 1 second hold for every value tier, as a setting (value-hold tiers superseded)
  - L62: Build 66 moved the journal to its own process (AMANN_JOURNAL frozen)
  - L70: Owner chose 75 ms tick (MassDrift uses 400 ms)
  - L71: Owner yes 12-08: turn on JetStream
  - L72: Owner yes 12-08: visibility pods (M7)
  - L74: Owner shelved packed frames (fan-out compression)
  - L75: Owner 12-08 no: collision pods (code must still allow it; WO 13 "on hold")
  - L84: Shards by player, not zone sharding (zone sharding rejected, design 11.4 and 13)
  - L85, L142: Owner kept proximity gravity placement 12-09, with limits
  - L97: WO 13 chose the latest Band Lab weather model (TODO still open)
  - L96: WO 4 and 13: weather is change-driven, never polled
  - L101: Fresh data folder after each step from M1 (plan)
  - L136: Owner hard rule: everything modular and scalable (2 workers now)
  - L137: Owner rule: performance screens all link up (12-07)
  - L69: Owner rule: settings for shard count, size and move-back delay; nothing hard-coded
  - L68: WO header: every service reports load (time, queue depth, messages per second)
  - L149: Owner answered geographic workers in the 12-09 summary: hybrid only (shard by location and interaction)
  - L173: Owner 12-09: small shards are the default (superseded by WO 13 12-10: copy MassDrift dozens for now)
  - L176: Owner gave default "disk" saved-rule 12-09
  - L177: Owner unsure on standby copies (not decided)
  - L236-237: WO 13 owner answer 12-10: conductor reassigns dead worker's shards (yes)
  - L269: WO 13: 1 warm spare to be tested; standby copies superseded
  - L290: Owner shelved fan-out compression (packed frames)
  - L295: Owner said yes 12-08 to JetStream
  - L302: Roadmap order wins over milestone numbers (SUPERSEDED row)
  - L305-306: Owner said no 12-08 to collision services; owner chose 75 ms tick
  - L287 and L306: 75 ms tick (owner chose)
  - L268: Owner question 12-09 on journal lanes unanswered (not a decision)
- Open proposals: L22-23 and L40 (core pinning requested 12-09, no TODO); L36-37 (early-warning drain requested 12-09); L54-56 (two-party trades, buffered logs, single-owner value lane); L162-180 (map keeper split, versioned map, hot standby, write lanes, value-hold tiers as proposals); L186 (park pinning, early warning, gravity, value tiers, write lanes, bursts until hand-off exists; owner to decide); L217-218 and L249-250 (ledger sign-off, slice format); L300-301 (hot-log replacing journal, awaiting owner)

### docs/sweep2/part_F.md
- Date: source dated 2026-11-23; owner answers referenced dated 2026-11-22 to 2026-12-10 (13e-13h dated 2026-12-10 and win where newer)
- Kind: review/report
- Summary: Row-by-row gap check of MASTER_GAME_BIBLE_R13.md (2026-11-23) against GAME_DESIGN_RUNDOWN and WO 13e-13h, marking each item IN RUNDOWN, CONFLICT, MISSING or SUPERSEDED (283 rows), with owner rules and owner-stated directions cited from the source.
- Authority for: none as a design source; it records which owner-stated items in the R13 bible are missing from the rundown and which conflicts were resolved in favour of the newer rundown and WO 13e-13h
- Status hint: historical snapshot against the 2026-11-23 source; the file itself says 13e-13h (2026-12-10) win where newer; several CONFLICT rows are left for owner decision
- Decisions:
  - L19: AoE that can clear large visible ship groups is a "confirmed owner direction" (source header and addendum)
  - L29: Owner 13e/13g replaces size wording with naval classes; dropship is a Frigate; 13e (newest) treats it as Large in the collision table (13g said Cruiser)
  - L38: 13e (2026-12-10): friendly fire is a toggle for now, the real game has it on, may be set per weapon; the Nov 23 OFF default is superseded
  - L37: AI OFF by default; older always-on AI behaviour must not come back (source rule, Nov 23)
  - L51: Owner rule: preserve the existing R10 WebGL combat renderer
  - L56: Owner rule: avoid exploitative stacked bonuses for crossing borders between weather zones
  - L63: Money unit is the Amann; "credits" replaced (13g)
  - L65: Owner rule: the server sets prices and payouts; no client-provided prices or payouts
  - L66: 13h answers rundown open question 27 (players with high leadership create missions; rank sets quotas)
  - L69 and L70: Rundown (2026-12-10) keeps the conductor limited to tick and hand-off of dead shards; coordinator owns scaling; player-grouped shards kept unless owner reopens
  - L75: WO work-order table says warm spares are off by default; source says one when affordable (conflict left for owner check)
  - L84: Owner rule: preserve player-generated local weather changes when a tile retires
  - L87: Owner declined a tablet companion or remote display; do not add to roadmap
  - L92: Rundown 1,000-mile diameter kept over the source's open dimensions (rundown newer)
  - L93: Owner list of server-authoritative values: scans, weather bonuses, damage, loot, cargo, escrow, credits and REP
  - L96: Rundown planes (Air, Transition, Ground) kept; 13h moves ground ships to Ground
  - L105: Rundown wins (2026-12-10): aerial weather is not derived from altitude profiles; reopen only if owner says so
  - L118: Owner-stated direction: enter on the right-hand side of the window and escape near the left-hand side
  - L120: Owner rule: manual descent flies the real dropship in the live world with no separately scored minigame
  - L128-129: Owner rule: descent uses the same mission energy pool; 13g: one pool, shield draws on it
  - L141: Fleet hierarchy numbers kept open until the owner answers
  - L158-159: Rundown ("No fires", section 5) is the governing text; keep "no fires"
  - L160: Owner rule: stylised thermal detail, not CFD
  - L163: Owner's control direction for boarding interior: WASD to move, mouse to aim and fire, top-down camera
  - L168: Owner rule: no free-flying jetpack combat; movement is surface-bound or tethered
  - L172: Owner rule: boarding and damage must not create duplicate loot or a second reactor reward
  - L173: Prior owner decision (cited by source): reconnect reclaims own ghost; cannot join an already-launched ship as a new crew member
  - L177: Source: no artificial rarity by hiding items
  - L186: Owner rule against exploits: no profit from self-destroying insured ships or farming allied kills
  - L188: Owner idea: anonymised rapid tribunals for cheating complaints (needs written policy before launch)
  - L189: Owner rule: suspicion is not guilt; statistical suspicion is a review prompt only; impossible actions blocked outright
  - L191: Owner rule: no account skips authorisation, speed, hit or anti-duplication checks
  - L196: 10x7 demo cargo bay superseded by hull-specific layouts (source section 15)
  - L198: Ownership by service (rundown) kept; fencing is new
  - L199: Owner rule: GPU visuals never decide outcomes
  - L200: Owner rule: no client authority over weather, loot, damage, market or REP
  - L201: Rundown's "a new feature is a new service" kept over source's content-as-data wording (rundown newer; resolve in rundown text)
  - L206: 13e/13g (2026-12-10): opposite types are not neutral (superseded source 16.2)
  - L207: Rundown and 13e/13g win: own 100%, neighbour 33% worse, opposite 66% worse; source drain numbers are prototype defaults
  - L210: Source rule: recover the v12 pair-event spec, do not invent
  - L227-228: Owner rule: derived crystals obey the same mining, claim, value and anti-duplication rules; weather manipulation has energy budgets, cooldowns, area caps and decay
  - L238: Owner rule: no duplicate crystal spawn on seam replay or restart
  - L239: Scale rule: do not spawn a process per actor or room for infantry and EVA
  - L240: Owner direction (2026-11-23): career record with stable player ID; public, private, faction-only and moderation views kept distinct
  - L242: Commendations are symbolic and non-competitive by default
  - L243: Journalist role: no currency created from posts or commendations
  - L244: Item history and provenance tracked (rundown section 9)
  - L245: Conduct, contract reliability, faction standing and wanted status are separate tracks; do not combine into one score
  - L247: Owner rule: refusing a voluntary order or being an outlaw does not lower conduct reputation
  - L249: Owner rule: one common world, one factual event authority; no second timeline
  - L255-258: Fleet mass, command rank and experience rank kept as separate signals; Command Rank from completed command duties, not from owning capital ships; Experience Rank regulates official station purchases and licences, not whether salvaged gear works
  - L256: Owner-stated counting rule: fleet mass kept as separate fields (owned, deployed, assigned command, allied); a hull is never counted at two levels of the chain
  - L259: Levies use the Amann, not credits (13g); penalty must not apply just for being an outlaw
  - L261: Owner rule: real-world misconduct handled by conduct moderation, not a credit tax; wealth cannot buy immunity
  - L262: Owner direction: bounty target worth more captured alive; hunters need reasons to disable, board, contain and transport
  - L263: Owner rule: a warrant has one adjudicable lifecycle; no respawn to dodge a case; no repeat capture for rewards
  - L264: Owner rule: capture is not permanent imprisonment
  - L271: Owner rule: death and clone accounting outside the 75 ms tick
  - L273: Owner rule: bounty release and levy never block the tick or double-pay
  - L276-277: Mission decision (line 816): declining a mission carries no REP penalty; contract never grants tactical command to the buyer
  - L278: Mission decision (line 818): contract example 1,000 total, 500 on sign-on, up to 500 for objectives; escrow before acceptance
  - L279: Owner rule: bonus predicates use records only; payout server-authoritative, idempotent, auditable
  - L280: Owner-confirmed direction: fulfilled service still pays with no enemy; kill bonuses may go unpaid; employer may pay them anyway
  - L282: Owner-confirmed: concurrent contracts need disclosure; terms Strict, Approval Required (default), Open
  - L284: 13h (2026-12-10) confirms rank sets mission quotas and hires; numbers open (rundown Q27)
  - L286: Rundown (kept as newer) keeps the orbital gateway, landing ring and drop window over R14's click-to-map; owner to confirm which drop method is live
  - L288: Owner order: each optional module can be switched off; identity, command, mission truth and settlement stay on
  - L292: Owner decision (2026-11-29): miniature persistent MMO; repeat deployment; no arbitrary economy or ship resets
  - L294: UI owner decision: compact bottom status panel for the selected dropship, not covering the tactical view
  - L296: Owner rule: modular bus and services with explicit authority and separate feature gates
  - L297: Open roster (rundown section 10); fixed roster is implementation status only
- Open proposals: L275 (open questions: cloning as canonical recovery, Fleet Mass, Command Rank evidence, factions), L251-254 (career categories, journalist licence, commendation design, replay delay levels), L268 (cloning NOT owner-confirmed), L286 (drop method to be confirmed by owner), L141 and L75 (open for owner)

### mini_mmo/Amann_Mini_MMO_V1/assets/components/README.md
- Date: none
- Kind: readme
- Summary: README for the Component Foundry V2 vector asset library (137 placeholder assets, connection tiles and a preview), describing its files, integration helpers and the status of its connection rules.
- Authority for: none (asset library documentation; the file says the art is placeholder and connection rules are not approved game logic)
- Status hint: current for the asset library; placeholder art, not commissioned
- Decisions: none (the file states no owner decision; "proposed" connection rules are not approved)

### mini_mmo/Amann_Mini_MMO_V1/docs/CHANGELOG.md
- Date: 2026-11-22 to 2026-11-23 (entries are dated; the top entry is 2026-11-23)
- Kind: changelog
- Summary: Dated changelog of the Amann Assault mini MMO prototypes covering NATS hosting, GPU weather and ship renderers, a sharding benchmark, geographic weather preview, and validation status for each change.
- Authority for: none
- Status hint: historical (November 2026 entries); superseded in part by later build and work-order documents
- Decisions:
  - L8 (2026-11-23 entry): kept the NATS two-worker conductor and default AI OFF unchanged
  - L27 and L48: project convention (from the handoff, as stated): no simulations or screenshots run without explicit owner permission
  - L101 (2026-11-22 sharding benchmark): recorded decision "do not enable live shards until cross-shard damage, snapshots, migration and deterministic tests exist" (written by the change author; not marked as an owner ruling)
  - L23 (2026-11-22): raising gateway cadence to 60 Hz is an experiment; "measure load and bandwidth before making 60 Hz the default in production" (rationale, not a decision)
  - L31 (2026-11-22): no edits to MassDrift server made because no credentials or deployment files were supplied
  - L72 (2026-11-22): "user requested NATS now" (owner request recorded as the reason for live multi-process deployment)
- Open proposals: none

### mini_mmo/Amann_Mini_MMO_V1/docs/CIRCULAR_DEPLOYMENT_CONTRACT.md
- Date: none (version 1 contract; implementation references R15)
- Kind: design
- Summary: Contract for the Circular Drop deployment-only test: configuration flags, dropship and Rook identity and ownership, release ordering, cross-worker ghost ordering, persistence rules, acceptance evidence and remaining open gates.
- Authority for: the deployment-only test contract (release timing, stable identities, owner enforcement, checkpoint pairing) for the Circular Drop test
- Status hint: current for the test contract; the file states it is not the complete economy or extraction loop and lists open gates
- Decisions:
  - L7: The lobby defaults to three Rooks per pilot; 1-8 seats supported; two teams; admission freezes the configuration
  - L11: Rooks use the existing fighter silhouette and combat stats; mining loadout is the next stage; inherited capital recharge disabled because artificial emitters are deferred
  - L24: Sequential release waits until the previous live release clears the hull-plus-ship radius; no arbitrary minute delay; timed release adds at least 60 simulation seconds between release starts
  - L43: No cargo quantity, mineral stock, loot grant or orbital credit is created here; cargo remains the sole economic authority; do not connect the old cargo-service.js or round.js candidates
  - L49: Still open: actual mining and salvage, economic loss outcomes, docking and extraction, normal descent, live radiation, production security, warm spares and repartitioning
- Open proposals: L49 gates (listed as open, not decided)

### mini_mmo/Amann_Mini_MMO_V1/docs/R14_MAP_DROP.md
- Date: 2026-11-24
- Kind: design
- Summary: R14 one-click map drop preview: clicking the flat top-down map commits the manifest and starts descent, with a 100x to 1x zoom during descent, A/D or slider steering, a separate default database and loopback-only HTTP, plus its acceptance evidence and rollback.
- Authority for: the R14 scope for click-to-drop (superseded in part by the rundown's orbital gateway and landing ring, per part_F L286)
- Status hint: historical preview scope (2026-11-24); its owner playtest was still pending when written; later rundown keeps the orbital drop method
- Decisions:
  - L7-8: Click anywhere on the planetary map to drop; no rotating globe, advance-orbit, alignment or separate launch button (R14 scope as built)
  - L9: Camera zooms from 100x wide view to 1x at landing, using server-published descent progress
  - L10: Steering with A/D, arrow keys or the sidebar slider; authoritative descent energy, turbulence and hull rules still apply
  - L11: After descent, keep the existing local surface salvage, extraction and persistent cargo behaviour
  - L25: Orbital alignment bypassed for the new map.drop operation; legacy commands kept for compatibility but not shown in the R14 UI
  - L26: R12 and R13 databases must not be reused without a deliberate migration and backup
  - L27: No production identity or auth, no public hosting, no final market rewards; loopback-only HTTP
  - L47: Still required: owner verifies the Windows flow, tablet performance, real keyboard and slider landing, and camera framing
- Open proposals: L47 (owner verification pending)

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/bus-review/SPEC-reviewed-v2.md
- Date: 2026-11-26 (stated in L3)
- Kind: design
- Summary: Proposed engineering design (not implementation) for the Circular Drop durable bus, cargo and recovery slice: two combat workers plus a separate cargo worker, a journal with transactional outbox, command envelope and idempotency rules, bus subjects, schemas, tick commit and recovery, quantities, lifecycle, implementation phases A-F, acceptance table and an Appendix B of Phase B executable contracts.
- Authority for: none as an approved design; it is explicitly "proposed engineering design for independent review" and defers gameplay authority to the owner resolutions document (not read in this pass)
- Status hint: proposed; reviewed by goldfish review (see its block); no runtime acceptance claimed
- Decisions: none. The file states no owner ruling. It cites "owner resolutions" (CIRCULAR_DROP_OWNER_RESOLUTIONS.md) as the latest gameplay authority (L9), which was not read here.
- Open proposals:
  - L5: More cargo workers serve different planet/economy partitions; splitting one planet's economy is a later gated migration (proposal)
  - L48: Initial test accepts only a server-created default-extractor-v1 grant for isolated test assets; supply contracts, progress insurance and policy amendments are future
  - L133: Warm spare process proposed, with fencing requirement
  - L163: Ascent is a test overlay of 12 logical seconds; final visual and altitude path not designed
  - L217: Full slice not implementation-ready (descent/ascent presentation, collision mapping, orbit UI extraction, multi-host failover, arbitrary hangar geometry, same-planet partition splitting)
  - L209: Performance gate (no more than 10% deterioration in frame or input p95) is an engineering proposal, not measured

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/bus-review/codebase-v2.md
- Date: none (Stage 9 codebase re-audit; references SPEC-reviewed-v2 Phase B)
- Kind: review/report
- Summary: Stage 9 codebase re-audit stating that CB9-1 to CB9-5 are repaired but Phase B still has one Major transaction-adaptation gap (cursor mutation identity and retry contract, CB9-R1).
- Authority for: none
- Status hint: historical review snapshot against the November 2026 spec
- Decisions: none

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/bus-review/goldfish_review_report.md
- Date: none (review of SPEC-reviewed-v1 to v2)
- Kind: review/report
- Summary: Annotated review report listing 13 accepted documentation repairs (CB9-1 to CB9-5, IR-B-01 to IR-B-06, S1, S2) applied to the Circular Drop spec, with residual findings deferred to REPORT.md.
- Authority for: none
- Status hint: historical; the file says repairs are documentation only, with no game-source fixes or runtime passes
- Decisions:
  - L3: Repairs were applied to documentation "under the owner's standing authorization" (owner standing authorization for documentation repairs, as stated)
- Open proposals: none beyond the findings listed (residual Major findings recorded in REPORT.md, not read here)

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/conductor-integration/audit-distributed-tests.txt
- Date: none
- Kind: transcript/source
- Summary: Captured output of a three-test distributed conductor run (two real workers with a separate cargo process, economic commit after receipt loss, and flag-off original path), all passing.
- Authority for: none
- Status hint: source material (test output)
- Decisions: none

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/comprehension_report.md
- Date: none
- Kind: review/report
- Summary: Comprehension review of the HANDOFF target stating two Major gaps: the R15 baseline reference is not identified, and the four radiation types and the initial radiation subset are not defined or linked.
- Authority for: none
- Status hint: historical review finding against HANDOFF.md at the time; the repairs are not shown in this file
- Decisions: none (the review records gaps; the file states no owner ruling)
- Open proposals: L23-25 and L34 (define the R15 reference and the radiation type mapping and initial subset before implementing; recommended next step)

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/critic_report.md
- Date: none (reviews HANDOFF.md of the 2026-11-26 Circular Drop review cycle)
- Kind: review/report
- Summary: Single file holding three Stage 7 reviews of HANDOFF.md: a design critic report (two Major findings: missing alternatives evaluation and no disconnected-participant readiness outcome), a structural review (one Major, alternatives), and a style review (three Nits).
- Authority for: none
- Status hint: historical review of the 2026-11-26 handoff; findings are open as stated in later stage files
- Decisions:
  - L43: recommendation to continue "the already authorized interface and baseline work" (refers to an authorization given earlier; the authorization itself is not in this file)
- Open proposals:
  - D7-1 / ST7-1: add a bounded alternatives evaluation (stream with checkpointed consumers vs database/outbox; co-located vs separate cargo authority)
  - D7-2: define a disconnect/reconnect lifecycle and next-round barrier outcome (undecided policy)
  - SY7-1 to SY7-3: evidence labels and wording changes (recommendations)

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/intermediate_zoom_out_report.md
- Date: none (Stage 8, reviews HANDOFF.md of the 2026-11-26 cycle)
- Kind: review/report
- Summary: Stage 8 intermediate zoom-out review stating the root objective and architecture are coherent, with open Majors on the minimum slice boundary (Z8-1), disconnected participant outcome (Z8-2) and a Nit on reuse of the inventory transaction primitive and an existing cargo candidate (Z8-3).
- Authority for: none
- Status hint: historical review; all listed findings still marked open in the file
- Decisions:
  - L7: "Scalable ownership, durable economic outcomes and recovery are explicit owner requirements" (as stated by this review of the handoff)
  - L7: The target rejects a replacement game and keeps the preserved combat game as the base (owner requirement as stated)
  - L13: The owner interview (Master-interview-v15.md, lines 158, 191, 211-214, not read here) specifies: same-native-radiation starts; orbital arrival before window closure; manually controlled return after missing the window
- Open proposals:
  - Z8-1: compact milestone boundary and reference map for the minimum slice
  - Z8-2: bounded reconnect and round-reset contract (undecided policy; may be declared an acceptance dependency)
  - Z8-3: name the reusable transaction primitive and existing cargo candidate; select or bound a durability route

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/protocol/resources/document_standards/feature-spec-standard.md
- Date: none
- Kind: notes
- Summary: Feature specification quality standard requiring a mandatory evaluation of alternatives, explicit risks and limits, and a list of required sections (problem, goals, architecture, alternatives, risks).
- Authority for: the feature-spec quality bar used by the egm review protocol (a process standard, not a game design rule)
- Status hint: current as a process standard
- Decisions: none (no owner decision; it is a process standard)

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/stage7-style.md
- Date: none
- Kind: review/report
- Summary: Stand-alone copy of the Stage 7 style review of HANDOFF.md: three Nit findings (evidence labels, provenance caveat wording, a redundant defensive sentence).
- Authority for: none
- Status hint: historical review; same content as the style section of critic_report.md
- Decisions: none
- Open proposals: SY7-1 to SY7-3 (recommended editorial corrections)

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/supplemental-source-audits.md
- Date: none (two fresh-context audits that preceded the canonical five-stage run, referencing round.js and cargo-service.js)
- Kind: review/report
- Summary: Records two supplemental source audits (cargo/state and gameplay) of the unfinished Circular Drop candidates, listing P1-P3 findings (docked passenger survival, fatal-drain extraction, commit fencing, orbital capacity, crystal persistence, dock hardcoding, zero-stock crystals) and required checks.
- Authority for: none
- Status hint: historical audit snapshot of candidates round.js and cargo-service.js, which the file says were unwired at audit time
- Decisions:
  - L21: Policy boundary: enforce test-only unencumbered cargo admission; a failed contract lookup must not be treated as "no contract" (reviewer recommendation)
  - L38: "Resolve the lifecycle/API failures and define the fenced commit/recovery contract before wiring the candidates into R15" (recommendation)
  - L34: "Advanced contracts, insurance and AI are deliberately deferred and not defects" (stated by the gameplay reviewer)
- Open proposals: CA-1 to CA-7 and GA-1 to GA-6 required corrections (listed as required checks, not approved)

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/deployment-integration/lobby-tests.txt
- Date: none
- Kind: transcript/source
- Summary: Captured output of four passing HTTP lobby tests that run the R15 simulation with 1, 3, 4 and 8 pilots.
- Authority for: none
- Status hint: source material (test output)
- Decisions: none

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/deployment-integration/server-tests.txt
- Date: none
- Kind: transcript/source
- Summary: Captured PASS list for the LAN server, message bus and interest-filtering checks (about 40 checks, all passing), covering lobby seats, shared speed and mode, beat mode, stress test, weather keyframes and filtered snapshots.
- Authority for: none
- Status hint: source material (test output; date not stated)
- Decisions: none (the checks record shared settings such as "any player can switch the shared game to Destroy the Carrier" and "any player can start beat mode", as test results, not as owner rulings)

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/harness-review/REPORT.md
- Date: none (Circular Drop isolated harness checkpoint; test run on Node 24.22.3)
- Kind: review/report
- Summary: Checkpoint report for the isolated Circular Drop harness (cargo, journal and contract modules): 28 of 28 harness tests passing, with a list of what those tests establish and what they do not (no real NATS run, no Windows launcher test, no live worker takeover).
- Authority for: none (test evidence for the isolated harness only; no game-level verdict)
- Status hint: current as a harness checkpoint; the file says no whole-project verdict is inferred and the playable ZIP is unchanged
- Decisions: none
- Open proposals: L38-41 next integration boundary (adapter into the conductor's APPLY/CALCULATE lifecycle, then ship lifecycle, dropship unloading, mining contact proof, extraction and orbital UI); the file says physical and visual decisions remain outside the harness

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/harness-review/code-review.md
- Date: none
- Kind: review/report
- Summary: Independent read-only safety review of the isolated harness; one P1 finding (initialization could reset cargo metadata on a different partition) was repaired and regression-tested, with no other material issue found in the reviewed paths.
- Authority for: none
- Status hint: historical review; the P1 is repaired per the file; static review only
- Decisions: none

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/source_evidence.md
- Date: none (read-only inspection of the R15, Task012 and integrated source packages)
- Kind: review/report
- Summary: Focused source evidence table establishing which launch paths, durability mechanisms, ownership barriers, rescue and GPU paths exist in the original R15 source versus the Task012 candidate, with file and line anchors.
- Authority for: none (source evidence, not design authority)
- Status hint: historical snapshot of the review package (November 2026)
- Decisions: none
- Open proposals: final recommendation (specify replay, fencing, command parity and persistence compatibility gates before integration)

### prototypes/03-architecture/BASELINE.md
- Date: none
- Kind: notes
- Summary: Recorded output of the 100-unit architecture benchmark (sim.js, 50 versus 50 ships, gating OFF and ON), with the stable-tick gate definition (p99 under half the 30 Hz budget).
- Authority for: the recorded tick-time baseline for build step 3 (the number to re-check after any sim change)
- Status hint: current as a recorded measurement (machine and Node version stated); must be re-run after sim changes
- Decisions: none (the gate is a build-order gate listed in README.md; no owner ruling is stated in this file)

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/prior/Architecture-bible.md
- Date: 2026-11-25 (owner decisions "November 25"; the file cites Nov 24 and Nov 23 sources)
- Kind: design
- Summary: Architecture bible for Amann Assault, recording owner rulings of November 25 (world persistence, the seven-question review, on-planet fleet-building mode, dropship departure and trading, salvage at extraction) and the proposed runtime, state-ownership and verification plan for Circular Drop.
- Authority for: the November 25 owner rulings on Circular Drop persistence, departure, salvage, mining, fleet building and readiness (as recorded here); runtime-ownership table as proposed architecture
- Status hint: partly superseded: L18 superseded the component-per-threshold proposal for initial mode; L19 superseded the universal salvage rule; the file is under "prior/" and points to Master-interview.md (not read) for later rulings
- Decisions:
  - L7 (Nov 25): a drop at a new location encounters new crystals; returning restores crystals left there, including wreck crystals; live-world assets persist; standalone modes keep test assets isolated; only successful upper-atmosphere extraction moves units or materials into orbit; if Contracts or Inventory is offline, surface combat continues and affected payouts wait
  - L16 (ruling 1, Nov 25): after dropship departure the player may abandon remaining ships (abandonment self-destructs them and ends pickup eligibility); may self-destruct ships at any time; cannot return to that sortie after leaving the surface; market access opens at dropship departure
  - L17 (ruling 2, Nov 25): an unpowered surface ship crashes and crystallises (energy depletion), distinct from an unattended powered ship drifting
  - L18 (ruling 3, Nov 25): initial mining yields minerals; the mining cone drains crystal health most strongly at its centre; wrecks crystallise on impact; a depleted crystal despawns; the component-per-threshold proposal is superseded for the initial mode; the earlier 50% wreck-material rule is preserved pending a decision on beam-specific percentages
  - L19 (ruling 4, Nov 25): the universal salvage rule is superseded; Circular Drop features Rooks (every ship or at least every other ship); wreck eligibility is immediate and independent of faction for capable ships, including under fire
  - L20 (ruling 5, Nov 25): Radiant Warfront is an earlier name for Amann Assault; current control is one ship at a time; multi-ship selection kept as an option for later server-side enablement; requiring a command module is a proposal only
  - L21 (ruling 6, Nov 25): ships vary in size; larger ships support larger parts; each hull has its own outline; ships must physically fit their hangars (nesting candidate proposed; part tiers and multi-launch unconfirmed)
  - L22 (ruling 7, Nov 25): on disconnect the ship flies to the edge of its sphere and turns around; AI takeover and a one-per-fleet AI limit are proposals; any AI assistance runs server-side; autonomous shooting is parked
  - L24 (owner decision, Nov 25): on-planet fleet-building mode: each player starts with one miner and builds ships on the surface with a shipbuilding carrier; the miner must dock inside the carrier to unload minerals; each player has their own carrier, including in team play; destroying the enemy carrier wins a one-on-one immediately; in 2v2 both enemy carriers must be destroyed; after the first carrier loss, its owner may keep piloting surviving ships; launch position, build costs and build times are open; Circular Drop has its own orbital trading, building and synchronised redeployment rules
  - L26 (Circular Drop owner decision, Nov 25): after a player's dropship leaves, that player can buy, sell and build in orbit while others continue on the surface; the next Circular Drop launches all participating players together only when everyone is ready; departure alone does not establish readiness
  - L35 (owner decision, Nov 25): contracts run on the server; on dropship departure the player can sell materials and buy items immediately; ships left on the surface remain and run out of energy; only cargo extracted on the departing dropship enters contract settlement; server-side contract terms decide who may receive it
  - L41 (owner clarification, Nov 25): on successful extraction the salvage on the actual manifest is submitted to Contracts first; applicable salvage terms set recipients and amounts; with no applicable salvage contract the default contract awards all recovered material to the extracting player; the 50% component rule sets the quantity before distribution
  - L47: Circular Drop is built inside the original shared GPU-rendered fleet battle; the experimental two-worker NATS mode is the integration baseline (stated as the November 25 owner handoff direction)
  - L84 [O]: the 50% component recovery is recorded once per claim (attributed to the owner handoff and the proposed custody contract)
- Open proposals: L28 (per-beam-type recovery efficiency on the server; no values approved); L36-37 (salvage and trading acceptance tests); L63 (authorisation and directional sensor filtering must be verified before competitive use); L82 (timed and sequential unload contract, proposed); L88 (verification list)

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/Appendix-access.md
- Date: none
- Kind: other
- Summary: Appendix listing the source links, release-archive SHA-256 identities, document identities and changed-file verification results for the November 2026 review package.
- Authority for: none
- Status hint: historical access manifest; the links point to external library files that were not read here
- Decisions: none

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/protocol/skills/egm-review-loop/SKILL.md
- Date: none
- Kind: other
- Summary: Skill definition for the Goldfish antagonistic review loop (orchestration of isolated reviewer subagents, finding resolution, round convergence rules, turn-taking and output boundary).
- Authority for: the review-loop procedure used by the egm review protocol (process, not game design)
- Status hint: current as a process definition
- Decisions: none (process rules only; the owner is not named as deciding any game rule)

## Coverage

- README.md: read in full
- docs/EGM_RUNDOWN_COMPREHENSION_2026-12-10.md: read in full
- docs/EGM_WEEK_REVIEW_2026-12-09.md: read in full
- docs/GAME_DESIGN_RUNDOWN.md: read in full (lines 1-773, two chunks)
- docs/INTERIOR_DAMAGE_REPAIR_AND_VISIBILITY_2026-11-30.md: read in full
- docs/MASSDRIFT_SERVICE_MAP_2026-12-10.md: read in full
- docs/code_review/part_M.md: read in full
- docs/design/MULTIPLANE_COMBAT_2026-12-10.md: read in full
- docs/sweep/part_A.md: read in full
- docs/sweep2/part_F.md: read in full (lines 1-540, two chunks)
- mini_mmo/Amann_Mini_MMO_V1/assets/components/README.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/CHANGELOG.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/CIRCULAR_DEPLOYMENT_CONTRACT.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/R14_MAP_DROP.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/bus-review/SPEC-reviewed-v2.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/bus-review/codebase-v2.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/bus-review/goldfish_review_report.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/conductor-integration/audit-distributed-tests.txt: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/comprehension_report.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/critic_report.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/intermediate_zoom_out_report.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/protocol/resources/document_standards/feature-spec-standard.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/protocol/skills/egm-review-loop/SKILL.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/stage7-style.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/supplemental-source-audits.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/deployment-integration/lobby-tests.txt: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/deployment-integration/server-tests.txt: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/harness-review/REPORT.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/harness-review/code-review.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/Appendix-access.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/prior/Architecture-bible.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/source_evidence.md: read in full
- prototypes/03-architecture/BASELINE.md: read in full
