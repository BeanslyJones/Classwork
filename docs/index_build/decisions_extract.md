# Decisions extract (input for the decisions register)

## `DECISIONS.md` (none; status: partly superseded — entry 4 says it supersedes prototype 06's placeholder taxonomy; entries 24 and 25 are marked as opti)
- Decisions:
  - §1 Descent energy bank: NO; descent pays only in scatter, arrival fuel and arrival hull (line 6-8).
  - §2 Battery and field (shield) upgrades are two separate tracks (line 10-12).
  - §3 Crowding over a field's cap breaks free ride; per-shield-type trait, all four variants valid (shared load, latecomers pay, field drains, recharge stops) (lines 14-21).
  - §3 Collapsing battery is a per-field trait, not universal (lines 22-23).
  - §3 Cargo drains the hauling ship's own energy even at home and loads the field battery (lines 24-25).
  - §4 Dodge specials are chosen modules, each a loadout part with grid footprint (lines 27-30).
  - §4 Every equipment type gets a unique grid shape and adjacency effects; supersedes 06's placeholder 13-module taxonomy once the real table is written (lines 32-36).
  - §5 Outfit IFF is an optional loadout part; IFF stops outfit-mates locking but does not stop friendly-fire damage (lines 38-41, 47).
  - §5 Owner chooses shield recharge target: own units / whole team / outfit (lines 42-43).
  - §5 Shelter is universal; a shield shelters everyone inside including enemies (lines 44-45).
  - §5 IFF can be switched off in the field to go dark (lines 46-47).
  - §6 Artillery landing circle is a per-weapon trait, chosen in loadout (lines 49-52).
  - §7 Camera has three selectable modes: fit-all (with settable max zoom-out), snap-to-unit, bubble; every attribute gets a slider (lines 54-63).
  - §8 Resources gathered only on the ground; missions pay out on completion (lines 66-67).
  - §8 Game is meant to be multiplayer; opposition cap for testing starts at 1 enemy and grows (lines 68-69).
  - §8 Wrecks are loot, hauled home to be processed (line 70).
  - §8 Field salvage (labelled "idea") and both salvage routes exist (lines 71-72, 76-77).
  - §8 Scanner parts as loadout parts (lines 73-75).
  - §8 How a ship died sets wreck damage; out-of-fuel wreck less damaged than shot-down (lines 78-79).
  - §8 Anything touching the surface crystallizes; crystallized wreck equipment is less useful (lines 80-81).
  - §9 Descent happens on the live shared map, not a separate scatter-circle minigame; flying off course can land in another battle or wrong radiation field (lines 84-88).
  - §10 Part attributes rolled with weighted randomness per grid cell; each cell rolls main stat, bonus trait, neighbour bonus/penalty (lines 91-100).
  - §10 06's current grid builder usable as-is; no rebuild yet (line 91).
  - §11 A capital ship is the player's own dropship; no free-floating generic capitals (lines 103-104).
  - §11 Hired pilots orbit their leader's capital; the hirer controls that capital (lines 105-107).
  - §11 Capitals are the only ships with turrets (line 108).
  - §11 Capitals have weak points; many capital types exist (lines 109-112).
  - §12 Aiming uses arc-entry lock: first enemy into arc is target, entry quality frozen and caps lock (lines 117-119).
  - §12 Torpedo bomber class: slow shots, built to kill capitals (lines 121).
  - §13 No auto-turning; fixed guns get wide auto-fire arcs (lines 124-126).
  - §13 Time to kill about 3 s small ships, about 10 s capital; torpedo bombers kill capital in about 5 s (lines 127-128).
  - §14 Ships have turning radius; no snap turning (lines 131-133).
  - §15 AI matches player APM (lines 136-137).
  - §15 More bullets, less damage each, slower bullets (line 138).
  - §16 Game called Amann Assault; ship names GRAYZER and THE JACK; other names are placeholders (lines 141-143).
  - §16 Title screen, garage with ship specs, and game sounds added (line 144).
  - §17 Cones show green/yellow/red entry zones; all friendly cones visible, enemy cones within X px (slider) (lines 147-148).
  - §17 Retarget hotkey T (also F) with visual and audio cue (line 149).
  - §17 Grayzer: lower fire rate, battery recharging friendly energy, two 90-degree turrets, one per team (lines 151-152).
  - §17 Carrier manufactures ships; Destroy the Carrier mode (line 153).
  - §17 Money per second plus salvaging wrecks (line 154).
  - §18 Ships never stall or die from being ignored; ignored ships slow and drift (lines 157-158).
  - §19 Architecture target: massively-multiplayer ready, Massdrift-style (two-phase tick, sharding by player, separate collision/visibility workers, NATS bus); built first before modes (lines 161-168).
  - §20 Beat mode planned after architecture; music is shared clock; lanes, time slices, interpolation, planning screen, instruments, built-in songs first then MIDI import (lines 170-182).
  - §21 Turn-based mode planned: plan orders while paused, one turn runs (lines 184-186).
  - §22 Rad storms on world map are 04's radiation fields (same types, wheel, drain, protection, crystallizing rules) (lines 189-192).
  - §22 Weather effects OFF for now; zones first, then power drain and crystallizing, other effects later (lines 193-195).
  - §22 Top-down layers GLOBAL -> REGIONAL -> LOCAL; not bottom-up (lines 196-201).
  - §22 Deterministic weather: only global agent owns stateful RNG; stateless hash for regional/local; every message versioned (lines 202-205).
  - §22 Clients must never get far-future keyframes; forecasts later, blurred by gear (lines 208-210).
  - §22 Weather is logged; log is the record (lines 211-212).
  - §22 Weather affects only the lowest game layer for now (lines 213-216).
  - §23 Missiles use lock mini-game; lock 100% inside health ring, 1% at catch distance 55 beyond it; torpedoes run dumb and silent until armed; ordnance can hit allies (lines 222-226).
  - §23 Fleet Battle: budgeted draft, start with one ship, shared timer (default 20 s, adjustable in lobby), player chooses next hangar ship (lines 227-230).
  - §23 More players: up to 8 seats on LAN; in Fleet Battle each player flies own fleet; otherwise side shares ships (lines 231-232).
  - §24 Option C (owner's idea): fleet tracker per fleet; engagements merge trackers, larger tracker survives, split when apart (lines 247-261).
  - §25 Update-level distance map is TESTING, NEEDS REVISIT; owner's idea; tunable gateField default 1 (lines 269-279).
  - §26 Fractal fleets: design direction, details open; shape 4-16-64 wings (lines 281-285).
  - §26 Size matchups: large beats large; medium built for any; small beats small and medium (lines 286-288).
  - §26 View: bigger ship sees more of map (lines 289-290).
  - §26 Every ship has a battery; parent supplies energy and shielding to wing (lines 291-293).
  - §26 Leash areas: wings play in moving circle centred on cap ship or rally point; radius = player's max zoom (lines 294-300).
  - §26 Centre interpolates toward cap ship at capped speed, no snapping; continues as free rally point if cap dies (lines 301-303).
  - §26 Most cap ships have shields instead of dodge (lines 304-306).
  - §26 Hangar: docked ships can launch at any time; emergency evac; ships lost with destroyed cap if no evac (lines 309-315).
  - §26 Orders go to the wing; a player whose ship is destroyed keeps commanding wing (lines 319-320).
  - §26 Agency: players may ignore orders or leave; consequences go to REP (lines 321).
  - §26 Defecting possible but rare and costly (owner dislikes it); specific penalties listed (lines 322-326).
  - §26 Retreat: pay another player to fly dropship to evacuate (lines 327-328).
  - §26 Leader powers: reshuffle fleet and reassign players between wings (lines 329).
  - §27 Contracts: flexible bundles; most common deposit up front plus completion pay; escrow (lines 334-336).
  - §27 Negotiation offer / counter / accept term by term; game enforces contracts, not trust (lines 341-343).
  - §28 Hiring all three ways: job board, direct offers, quick-hire (lines 349-351).
  - §28 Yellow/red alerts with hidden maximum bid; blind reverse auction; over-budget rescuers shown marked (lines 352-361).
  - §28 Answering an alert never grants REP by itself (lines 362-363).
  - §29 REP has several hidden tracks, not one number; players never see raw numbers (lines 367-369).
  - §29 Command ability is separate and visible; commanding gated by hidden REP (lines 370-372).
  - §29 Material and Level visible only in rough bands (lines 374-379).
  - §29 Other players can factor REP into joining; mission results include REP change (lines 380-383). Note: stated as recovered from earlier talks, original chat not available.
  - §29 Votes: only on players seen or who killed you; habitual voters count less; mass down-votes trigger investigation (lines 386-391).
  - §29 Others see badges and plain history, not numbers (lines 392-397).
  - §30 Cap ships must carry their wing; each tier many times larger (lines 400-401).
  - §30 Roles at every size: support, offence, utility; every ship customised with loadout parts (lines 402-405).
  - §31 Network traffic plan: interest filtering, binary, plan changes not positions, full refresh every 1-2 s, shots sent once, slower far updates, hidden stays hidden (lines 412-425, 427-434). Recorded as plan.
  - §24/§31 Open proposal awaiting measurement: 10-50x less data estimate "to measure on the load page" (line 433) - not a decision.
  - §26 Defecting: owner dislikes it (line 323) - stated preference.
  - §23 Missiles and Fleet Battle entries are stated as settled rules (lines 221-232).
  - Note: §27 and §28 are headed "concept — to refine"; the entries listed above from them are the owner's stated rules as written in the file, not final.
- Open proposals: §24 scaling options A/B/C (lines 234-267) are logged as options, not decided; target of ~8,000 players talked about (line 235); §24 options A/B (lines 238-246) remain logged, not decided; §25 testing; §26 details open (lines 307-308 hangar capacity; 330-331 wages open); §29 track list and level unlocks open (lines 368, 377).

## `README.md` (none; status: partly superseded: the file says the nine forks are answered in DECISIONS.md and the prototypes have not yet been update)
- Decisions:
  - L26-27: "Answered - see DECISIONS.md. All nine forks below now have owner answers (camera partly deferred to playtest)." Answer content is not in this file; line 30-33 lists the nine fork topics (descent energy-bank, battery-vs-field upgrade path, third no-drain condition, per-class dodge specials, outfit shared IFF, artillery circle grow-vs-tighten, camera quadrant-split vs light overlay, opposition cap scaling, scatter radius numbers).
  - Note: L35-37 lists four decisions "I made that deserve review" (Claude's own, not owner-approved): not counted as owner decisions.
- Open proposals: none (the "waiting on the owner" forks at L24 are answered per L26)

## `docs/BACKLOG_SWEEP_2026-12-10.md` (2026-12-10; status: partly superseded. Line 3 says it was partly rebuilt from notes and some MISSING items were dropped as drift by the Stag)
- Decisions:
  - Line 3: Items the Stage 8 MassDrift check dropped as drift (two-phase hand-off, placement comparison, early warning before M3) are DROPPED unless the owner revives them (doc note, 2026-12-10; not itself an owner ruling).
  - Line 29/116: Hot log proposal via JetStream "needs owner approval" (listed PLANNED, not approved).
  - Line 31/161: 75 ms tick "confirm with owner" (NEEDS INFO, not decided).
  - Line 61/141: Buying ships in garage (build 68) SHELVED (status listed, source TODO_MASSDRIFT_COMPLIANCE.md).
  - Line 81/143: Interior view (build 67) SHELVED (status listed).
  - Line 98: "Weather is emergent (frozen rule)", source CORE_RULES.md.
  - Line 13: "Ships sharded by player (frozen rule)", source CORE_RULES.md.
  - Line 35: Location zones as shard unit DROPPED (source CORE_RULES.md).
  - Line 151/214: "Ask owner before runs over 5 minutes" (NEEDS INFO in table; the rule itself appears in build order doc as owner rule).
  - Line 33/34: Collision pods and Fires DROPPED (status listed, no owner quote).

## `docs/BACKLOG_SWEEP_MERGED_2026-12-10.md` (2026-12-10; status: current (dated 2026-12-10); it replaces the first-pass BACKLOG_SWEEP_2026-12-10.md. Several conflicts are marked resolve)
- Decisions:
  - Early-warning levels and drain re-approved by the owner 2026-12-10 (WO 13c): planned with spares (line 16, date 2026-12-10).
  - Money exists and is tracked from the start; trading happens off-map (WO 13b), resolving the orbit-servicing-credits conflict (line 76, resolved).
  - Every owner can zoom in and see their own ship's modules and damage; to verify in code (line 77, resolved WO 13c).
  - AI modules can man stations, run as an AI service (line 78, resolved WO 13c).
  - Conductor reassigns shards: yes; collision on hold pending fighters vs dropship test (line 82, answered questions).
  - Never delete the owner's old database (memory rule) (line 36).
  - Save changes need a migration plan, never a silent reset (line 37; listed as a missing requirement).
  - Small 5-10 pilot shards superseded by copying MassDrift's shard size (WO 13) (line 19; recorded as superseded in the doc).
  - Two-phase prepare/commit, separate map keeper, etc. dropped as drift removed by Stage 8 (line 15; doc's own classification).
  - Fleet doctrine radiation wheel superseded by planetary plan (own 100%, neighbours -33%, opposite -66%); "owner to confirm" (line 21). Not yet an approved decision.
- Open proposals: Radiation wheel numbers, doctrine vs planetary plan (line 81, owner to settle); cloning stations hull class (line 79, owner question); component-driven rates build 13 vs 15 (line 80, owner question).

## `docs/BUILD_ORDER_2026-12-11.md` (2026-12-11; status: current (dated 2026-12-11, revised for WO 13m-13q); it references other docs (CODE_REUSE_MAP, SETTINGS_INVENTORY, HANDOF)
- Decisions:
  - Line 3: Old path kept behind a setting until the owner signs off (step 12); nothing deleted before sign-off, including old weather models.
  - Line 6: No work added to conductor, coordinator or workers beyond their jobs; conductor = start ticks, collect tick-gated acks, reassign dead worker's shards, carry map version and last good tick; coordinator = start/stop services and place slots; workers = MassDrift combat job plus owner-approved attach rule and breach detection (WO 13o, 13p).
  - Line 7: Every new feature is its own service on the shared service skeleton of step 3.8 (WO 13n.2).
  - Line 8: Every number is a default setting; content comes from data; anything not from MassDrift is labelled [OURS - gap-fill].
  - Line 9: Every timing is in ticks (tick.ms default 75).
  - Line 10: The owner runs anything over 5 minutes (test.ownerApprovalOverMin default 5); Claude does not run long tests.
  - Line 13 (2026-12-11): Step 0 owner run is optional and not blocking ("decided 2026-12-11"); run build 66 with both virtual players launchers only if owner wants a 16-pilot before number.
  - Line 49: Attach rule is owner-approved (CR 10): docked and boarding ships derive position from host pose each tick and stay on their own worker.
  - Line 60: Owner confirms the one-stat worker change (CR 10) for the environment/hazard service.
  - Line 95: Step 12 sign-off: crash tests with the owner; only then remove old code paths and unused weather models.

## `docs/CODE_REUSE_MAP_2026-12-11.md` (2026-12-11; status: current (dated 2026-12-11; recommendations only, not adopted))
- Decisions:
  - none. Section 6 (lines 50-56) lists six questions awaiting owner answers; they are not rulings.
- Open proposals (awaiting owner):
  - Line 51: lock mini-game, keep in worker or move to a service?
  - Line 52: move garage fit and crew quality out of battle tick (stats frozen at launch), approve or not.
  - Line 53: single energy pool split into hull, damage shield, crystal shield and energy (design said decided; worker change needs approval).
  - Line 54: part damage from garage parts instead of class-row weak points.
  - Line 55: planes in the simulation (Air/Transition/Ground).
  - Line 56: confirm deletion of `round.js` and `cargo-service.js`.
  - Line 14: "write fresh" server core and value spine is an overall recommendation, not an owner ruling.

## `docs/CORE_RULES.md` (2026-12-10 (frozen); clarifying notes dated 2026-12-11; status: current (self-declared frozen; clarifying notes of 2026-12-11 refine rules 1, 2, 3, 5, 7, 12 without changing them))
- Decisions:
  - Line 2: rules hold at all times; a change to a rule needs the owner's explicit approval, written here with a date (owner 2026-12-10).
  - Line 6 (rule 1): one conductor; starts each tick, collects every service's "done", hands a dead worker's shards to another worker; nothing else.
  - Line 7 (rule 2): one coordinator role (run as copies); starts service copies and places shards; nothing else.
  - Line 8 (rule 3): workers do only MassDrift's worker job (two-step tick, swap slices); nothing else.
  - Line 9 (rule 4): everything else is its own service run as many copies as needed (gateways, validators, visibility, inputs store, raw-inputs stream, recovery stream, and every feature).
  - Line 10 (rule 5): ships sharded by player; shards move only at a tick boundary via recovery stream plus inputs store.
  - Line 11 (rule 6): inputs flow one way (client, gateway, raw-inputs stream, validator, inputs store or worker); state flows back (workers, gateways, players).
  - Line 12 (rule 7): NATS and JetStream carry all messages and streams.
  - Line 15 (rule 8): a new feature is a new service, never extra work for conductor, coordinator or workers.
  - Line 16 (rule 9): services are easy to add; overloading one is not allowed.
  - Line 17 (rule 10): if a feature seems to need a change inside the workers' simulation, stop and get the owner's decision first.
  - Line 18 (rule 11): anything not in MassDrift is labelled "our gap-fill" and needs the owner's approval.
  - Line 21 (rule 12): built for thousands of players; no service may become a bottleneck; every service reports its load (time per tick, queue depth, messages per second).
  - Line 22 (rule 13): everything is scalable and modular; every part can run as more copies, be swapped, or moved without a rewrite.
  - Line 23 (rule 14): nothing hard-coded; every count, size, limit, timeout, rate and threshold is a setting with a default; small shards are the default.
  - Line 26 (rule 15): money and items count only once saved to the JetStream hot log, each with a unique event id; duplicates rejected; pending items cannot be used.
  - Line 29 (rule 16): weather is emergent; performance comes first.
  - Line 32 (note, 2026-12-11): rule 1 read as tick-gated pods only (workers, collision, visibility); validators, gateways and helper services work outside the tick (WO 13o).
  - Line 33 (note, 2026-12-11): rule 2 "places shards" includes placing slots (WO 13m.1); early warning read from the worker health watcher (WO 13l.8).
  - Line 34 (note, 2026-12-11): rule 3 combat job includes movement, firing, cooldowns, ammo, projectiles, hit claims, hull/shield/energy/armour layers (WO 13p); attach rule for docked or boarding ships and breach detection approved under rule 10 (WO 13o); part damage after breach is the damage service's job.
  - Line 35 (note, 2026-12-11): rule 5 players hashed into slots grouped into shards; a crash moves whole shards; a planned move can move one slot; a live single ship never moves on its own (WO 13m.1).
  - Line 36 (note, 2026-12-11): rule 7 one stream per purpose with per-slot or per-shard subjects; partition count a setting, default 1 (WO 13n.1).
  - Line 37 (note, 2026-12-11): rule 12 scale target is `scale.targetPlayers`, default setting 12,000, proven by test ladder in WO 13n.3.
- Open proposals: none

## `docs/CREW_WALKING_AND_STATIONS_2026-12-07.md` (2026-12-07 (builds 39-47; includes a build 40 note); status: current (dated 2026-12-07; the "Still open" items are unresolved; the parked brainstorm it started is noted in the memor)
- Decisions:
  - Line 3: Owner request: walk inside ships, pick up guns and suits, leave one ship and take over another, tie into the ship builder grid, must not slow the main game (owner request, 2026-12-07).
  - Line 5: Owner said "just put it in", so the brainstorm's recommended defaults were used (2026-12-07).
  - Lines 56-61: Defaults taken, which the owner can change: walking while docked first, battle walking later; a station improves a part but never makes it work; ships nobody holds follow standing orders; interior state kept outside the per-tick checkpoint; crew interiors apply to new worlds only; owner grants stations and can take them back.
  - Line 46: Owner can grant a station on their ship to another player and take it back.
  - Line 18: Only the owner may place or remove tiles, and only while the ship is docked in orbit (design rule, build 39).
  - Line 96: Owner asked for parts with smart interactions, parts that fit the grid, and more things to do (build 40).
  - Line 121: Owner said "keep going", so both build 40 fixes (part growth, battle fit) went in (build 41).
  - Line 178: Owner can take up any corridor, door, hatch or locker tile, including starter built-ins, and redesign the interior (build 45).
- Open proposals (awaiting owner):
  - Lines 196-198: walking and station bonuses during battle (server leases); crew count visibility; crew's own fleet while crewing; where crew go on death.
  - Line 199 (item 3): battle-scale weather: whole arena takes landing-site radiation, or finer battle weather.
  - Line 107-117: part-growth on big hulls was "waiting on owner" in build 40 and then answered by the build 41 "keep going" (see above).

## `docs/EGM_DESIGN_CRITIC_2026-12-09.md` (2026-12-09; status: source material; reviewer findings and recommendations, not owner rulings (no owner approval recorded in the file).)
- Decisions:
  - none

## `docs/EGM_NOW_VS_TARGET_2026-12-10.md` (2026-12-10; status: historical (build 66 snapshot, 2026-12-10); superseded in part by BUILD_ORDER_2026-12-11.md.)
- Decisions:
  - Line 29: Owner's hot-log idea replaces the handoff's "one ledger" (described as the owner's idea; roadmap step 9 points to the hot-log proposal).
  - Line 34: Collision services and the 75 ms tick still need the owner's confirmation and justification (open, not decided).
  - Line 33: Our choice of JetStream key-value instead of MassDrift's Valkey needs a stated reason (open).

## `docs/EGM_PROJECT_REVIEW_2026-12-09.md` (2026-12-09; status: current as a dated review; it says older docs are history and that the 11-22 handoff and NEXT_PHASE are superseded in pl)
- Decisions:
  - Owner note: dated docs are expected; older docs are history, not errors; mark superseded ones rather than rewrite them (line 62).
  - Owner note: the game is fun and worth continuing to build (line 63).
  - Owner note: MassDrift design is the reference; any difference must be stated and justified; the owner asked from the start to copy MassDrift (line 64).
  - Owner rule: no component may become the next bottleneck (conductor, coordinator, ledger, etc.); design for thousands of players (line 65).
  - Owner rule: every service reports load (time per tick, queue depth, messages per second) to the Services table, watched continuously (line 66).
  - Owner rule: for each service write down what grows with player count and design around the limit before it hits (line 67).
  - Owner rule: no service holds a job that grows with players unless it can run as many copies as needed (line 68).
- Open proposals: section 4 roadmap (owner runs build 66; hand-off design on paper; conductor diet with coordinator split; M2/M4/M5/M6/M7 milestones; weather Band model as one bus service) is the reviewer's proposed order, not approved; section 3 items 4-5 flag conflicts (shard sizing, ledger vs shards order) for owner resolution.

## `docs/EGM_RUNDOWN_COMPREHENSION_2026-12-10.md` (2026-12-10 (filename); status: historical: a point-in-time reviewer read of the rundown and work order; its questions may since be answered elsewhere)
- Decisions: none (it records no owner rulings; the reviewer's open questions at L31-L135 are not decisions)

## `docs/EGM_RUNDOWN_COMPREHENSION_2_2026-12-10.md` (2026-12-10; status: source material; lists open questions against the rundown, no decisions recorded.)
- Decisions:
  - none

## `docs/EGM_RUNDOWN_COMPREHENSION_3_2026-12-11.md` (2026-12-11; status: historical (a one-off review of an older design text; no owner ruling in it))
- Decisions: none (the document is a reviewer's findings; it records no owner decision)
- Open proposals: none

## `docs/EGM_SCALABILITY_REVIEW_2026-12-11.md` (2026-12-11; status: current as a dated critique; several contradictions it lists are marked as stale in WO (e.g. WO 3 warm-spare text is sta)
- Decisions:
  - Yardstick it applies (quoting owner hard rules CR 12-14 and memory notes): every count, size, limit, timeout, rate and threshold is a named setting with a default; no single-copy service holds growing work; parts run as copies or move by configuration; target thousands of players with a 12,000+ scale proof (lines 5). Quoted from owner rules, not new here.
  - Records that the owner's 12,000+ player target is the scale goal (Part G line 252; Part B.3 line 127 proposes `scale.targetPlayers` = 12,000). Proposal only.
  - Records memory note from owner 2026-12-07: "2 battle workers for now" (Part D line 186), cited as owner statement from memory.
  - Records memory note from owner 2026-12-09: warm standby copies default off (Part G line 236), cited from memory.
- Open proposals (awaiting owner): finding 15 / line 29 - whether a passive conductor standby with a lease is allowed ("Owner decision needed"); Part C line 146 - owner decision on a passive standby; Part E line 198 - whether CR 7 (NATS fixed) overrides CR 13 (every part swappable) for the bus; Part E line 200 - per-shard recovery subject inside per-worker stream ("owner call"); Part G line 235 - owner must reconcile CR 14 "small shards" with 72 shards; Part G line 249 - owner to state which wins for the bus; Part G line 244 - BO deletes before sign-off; Part H line 258 - owner runs the 12,000 stub harness (over 5 minutes, needs owner approval).

## `docs/EGM_SCENARIO_WALKTHROUGH_2026-12-11.md` (2026-12-11; status: current, with proposals open. It is a read-only review dated 2026-12-11. It says the WX step 1 (workers step the sky) pl)
- Decisions:
  - none. The file quotes owner-stated requirements from WO 13m.5 and cites CR/GDR rules, but it does not record any new owner ruling.
- Open proposals (awaiting the owner; each is a "suggested answer" in section "Owner decisions needed", not approved):
  - D1.1 new combat history service, partitioned by slot group, with retention `history.maxAgeMs` (line 82)
  - D1.2 per-player subjects `player.<id>.>` for non-frame state (line 83)
  - D1.3 "hold for" starts when T's first ship enters the COP, with `contract.arriveWithinMs` fallback (line 84)
  - D1.4 one escrow account per contract, with each step a hot-log event (line 85)
  - D1.5 COP ring visible only to poster and takers (line 86)
  - D1.6 contracts partitioned by contract id, first compare-and-set wins (line 87)
  - D1.7 three new services: accounts and roster, sortie, orbital window (line 88)
  - D2.1 relations service for side tags and clans (line 144)
  - D2.2 `applyAtTick` on every change input; `damage.delayTicks` default 2 (line 145)
  - D2.3 damage service walks the whole penetration path (line 146)
  - D2.4 worker owns hull, shield and energy; damage service owns parts (line 147)
  - D2.5 `damage.recovery.*` and `interior.recovery.*` streams (line 148)
  - D2.6 missile lock stays a per-tick reader partitioned by shooter slot (line 149)
  - D2.7 part condition is not value during play (line 150)
  - D3.1 committed-tick watermark added to the tick-start message (line 197)
  - D3.2 value ids derived from entity lifecycle, not tick (line 198)
  - D3.3 only workers and visibility gate the tick; reword WO 13m.3 (line 199)
  - D3.4 new owner applies claims with tick >= `lastGoodTick` (line 200)
  - D3.5 map keeps shards as unit plus slot-to-shard record (line 201)
  - D3.6 hangar service holds the dock link (line 202)
  - D4.1 world-object service (line 257)
  - D4.2 radiation service extended into an environment service (line 258)
  - D4.3 rain crystals created by world objects on the hot log (line 259)
  - D4.4 energy-crash wreck crystallises whole ship (line 260)
  - D4.5 drop the planet-wide pause, or add a gated planet clock (line 261)
  - D4.6 contract timers pause with the world (line 262)
  - D5.1 co-locate docked slots on host worker (line 316)
  - D5.2 ownership in roster registry; captured ship moves at next dock/land/extract (line 317)
  - D5.3 boarding commits start and end only at or below the watermark (line 318)
  - D5.4 explosion into docked ships as hit claims (line 319)
  - D5.5 docked ships crystallise with the wreck (line 320)
  - D5.6 boarding owns station holders for attached seats (line 321)
  - D5.7 separate `interior.events` stream (line 322)
  - D5.8 lock the host slot only (line 323)
  - D6.1 uplink groups owned by relations service (line 370)
  - D6.2 radar contacts targetable only if weapon is indirect or guided (line 371)
  - D6.3 visibility partitioned by sensor group, maps in a KV store (line 372)
  - D6.4 other planes sent at lower rate, gated by player toggle (line 373)
  - D6.5 autopilot/tether service sends steering inputs (line 374)
  - D6.6 add a missions service (line 375)
  - D7.1 `area.maxPlayers` cap (line 418)
  - D7.2 `player.maxDeployedShips` cap (line 419)
  - D7.3 coordinator stops at `workers.max` and degrades (line 420)
  - D7.4 crowd frame thinning inside visual range (line 421)
  - D7.5 scale-test profile fields (line 422)
  - D7.6 state what WO 13i.2 "gateways control population" means (line 423)

## `docs/EGM_STAGE8_MASSDRIFT_CONFORMANCE_2026-12-09.md` (2026-12-09; status: current. It flags an unresolved source conflict for the owner (conductor job set, lines 5). The gap-fill options are not)
- Decisions:
  - Line 37: approved owner decision that differs from MassDrift: small shards by default, with size as a setting (MassDrift's 72 was only a "let's say" example). Date: 2026-12-09 (file date).
- Open proposals:
  - Line 5: owner to confirm the source conflict (section 0 says conductor "only ticks and collects acks"; sections 2.1 and 5 give it ack timeout and reassignment). The reviewer's reading, that detection and reassignment are MassDrift conductor jobs and a separate health service is drift, is adopted here but awaits confirmation.
  - Lines 39-48: "drift to remove" list (health service, shard-keyed recovery, gravity placement, partitioned ledger before measurement, etc.) is a recommendation.
  - Lines 51-59: simplest options table for gap-fills (ledger, persistence beyond 8 slices, live move, coordinator, inputs, spares) is a recommendation, and says each gap-fill needs owner approval (line 22).

## `docs/EGM_WEEK_REVIEW_2026-12-09.md` (2026-12-09; status: partly superseded: the owner decisions at L46-50 are current; the "Decisions for the owner" list at L39-44 is answered b)
- Decisions:
  - L8: MassDrift alignment decided: recovery every tick x8, shards by player, JetStream, key-value inputs, 75 ms, visibility yes, collision no (2026-12-09, recorded as decided in "Done this week")
  - L47: Small shards are the default; shard size is a setting; no hard-coded counts or sizes anywhere in the game (2026-12-09)
  - L48: Value "saved" rule is Claude's call, modular: durability setting with modes `disk` (batched disk commit about once a second; default) and `replicas:N` (N in-memory copies on different machines, disk behind); default `disk` (2026-12-09)
  - L49: Standby copies: NOT decided; owner unsure; default off as a setting; hand-off design should first check whether slices already swapped each tick give a free standby (2026-12-09)
  - L50: Freeze the stopgap value code (mining tally, value queue, AMANN_SETTLE, AMANN_JOURNAL interim paths); no new work; the ledger (M5) is where value goes (2026-12-09)
- Open proposals: L44 "Still open: write lanes (sec 14), value-hold tiers (sec 15), bursts (sec 16)" (open at this date, per the review)

## `docs/FLEET_DOCTRINE_V0_2026-11-30.md` (2026-11-30; status: current draft ("design draft for review"); section 13 lists items still to settle; boarding and core rules are marked "P)
- Decisions:
  - Owner rule (stated as the owner's rule): a ship's core, made from crystals, decides its radiation effectiveness (line 116).
  - Owner request: different engine flame by engine type and components (line 167, "the owner's ... request", served by component data).
  - Stated design lever: part size and hull size are independent; a part's size rank scales its footprint and stats; a part larger than its hull tier does not fit (lines 21-24). Unattributed design statement in doc.
  - Stated design rule: fleet jobs are rock-paper-scissors with a cost curve, not a ladder (line 28).
  - Stated rule: the fractal-fleet rule (a leader's large ships carry medium wings, each carrying small ships) is kept (line 19).
  - Stated rule: capture is an ownership transfer in the cargo store, journaled and fsynced, one owner at a time, idempotent receipt, like a market sale; must not be a buffered movement command (line 85). Listed as the doc's own durability rule, proposed.
  - Stated rule: ships differ by rating (atmo / space / both); a ship cannot enter the surface phase if a critical part lacks atmo or both rating (line 156), marked as "can be data".
  - Stated rule: GPU effects use one path, stateless shader particles; canvas fallback stays (lines 161-165). Recommendation, to be checked by measurement.
  - Interior scanner is a new requirement, computed on the server and sent only to the scanning seat (privacy rule) (lines 140-145). Labelled "new requirement".
- Open proposals: boarding rules 1-6 are "Proposed rules (nothing coded yet)" (lines 79-85); open questions on crew death, crew pay, recapture window (lines 87, 124, 148, 157); section 13 step 1 asks the owner to settle tier names, HIVE placement and boarding rules (line 178).

## `docs/GAME_DESIGN_RUNDOWN.md` (2026-12-11 (doc says it reflects owner decisions up to 2026-12-11; Nov 22-29 rulings included where not replaced); status: current for decided text; "Older alternative" items (sections 16 items 1-14) are superseded by the "now" positions; the )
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

## `docs/HANDOFF.md` (2026-11-22 (doc says "Date of this handoff: 2026-11-22"; line 3 points to docs/HANDOFF_2026-12-09.md as newer); status: partly superseded. Line 3 names docs/HANDOFF_2026-12-09.md as the newer handoff for the Mini MMO server work; the full d)
- Decisions:
  - Line 25 / 233-242 (section 7): Owner's design decisions 1-31 summarised, incl. 19 MMO-ready architecture, 22 weather architecture (zones first, effects off, top-down layers, logged keyframes), 24 scaling options, 25 distance-map update levels (TESTING), 26 fractal fleets, 27 contracts and negotiation, 28 hiring market, 29 REP, 30 ship sizes and roles, 31 network traffic plan. (Full text in DECISIONS.md, not in this file.)
  - Line 168: "Effects on ships are OFF (owner's call): zones are look-and-feel only so far."
  - Line 277: Owner's preferences: one design question at a time; plain language; do not run sims, tests or screenshots unless asked; when allowed cap at 1 minute.
  - Line 287: Record every owner decision in DECISIONS.md as it is made.
  - Line 281: HP has no Git; deliver by zip (working convention, not a decision).
  - Line 248-252: Design questions the owner still has to decide (REP gates, Level unlocks, size classes, ship names, weather v12 spec, turn length). Listed as open, not decided.

## `docs/HANDOFF_2026-12-09.md` (2026-12-09 (START HERE block updated 2026-12-10); status: partly superseded (the START HERE block is dated 2026-12-10 and says it replaces earlier orders; the "Handoff, 2026-12-0)
- Decisions:
  - Line 3: CORE_RULES.md are frozen rules: copy MassDrift, one conductor, coordinator and workers keep MassDrift jobs, every new feature is a new service, scalable and modular, nothing hard-coded.
  - Line 26: Owner order, 2026-12-10: first nail down how the game works (backlog re-sweep, one game design rundown, comprehension test); only after that, rebuild versus reuse.
  - Line 40: Server is rebuilt to copy MassDrift's design, the reference from the start; any difference must be stated and justified.
  - Line 44: Anything in our design not found in MASSDRIFT_REFERENCE_ARCHITECTURE.md is labelled "not MassDrift: our gap-fill" and needs the owner's OK.
  - Line 84: MassDrift is the reference.
  - Line 85: Everything modular and scalable, no hard-coded anything; counts and sizes are settings.
  - Line 86: The conductor does one job.
  - Line 87: No service may become a bottleneck at thousands of players; every service reports load.
  - Line 88: Do not run anything over 5 minutes without asking; no benchmarks or test suites on Claude's side; crash tests only with the owner.
  - Line 89: Subagents use Haiku for reading, Sonnet for code, Opus for architecture; subagents never push or delete.
  - Line 89: Weather is emergent; performance comes first.
  - Line 90: Do not change the save-fingerprint files except in the single hand-off step (sim.js, circular/checkpoint.js, circular/worker-runtime.js, circular/deployment.js, circular/mining.js, circular/sortie.js).
  - Line 78: Placement mode `gravity` is the owner's idea; `balance` is MassDrift's way.
  - Line 136: Owner chose the 75 ms tick on 2026-12-08.
  - Line 106: Stopgap value code (mining tally, value queue, AMANN_SETTLE, AMANN_JOURNAL) is frozen; value goes to the ledger (plan step 2, stated as a decision in the doc).
- Open proposals (awaiting owner):
  - Line 123: value path with separate cargo, money and mining services feeding a JetStream hot log with an archiver (owner's idea; awaiting owner approval).
  - Lines 127-133: journal write lanes, value-hold tiers, projectile bursts, standby copies (off by default), exact default cell size.
  - Line 16: owner answers needed on WORK_ORDER sections 10-13 (collision, sensors, planes, open roster, multi-ship boarding, engine stays as is).
  - Line 67: cell size small (5-10 pilots), small is the default (proposal in glossary).

## `docs/HANDOFF_DESIGN_BRIEF.md` (2026-12-11 (revised for WO 13m-13q); status: current (dated 2026-12-11; states that items in section 12 "Answered" were accepted by the owner in WO 13q; the revision)
- Decisions:
  - Line 5: Revision accepted by the owner in WO 13q: small slots are the hand-off unit; single streams with per-slot or per-shard subjects; only workers, collision and visibility gate the tick; last good tick rides in the tick-start message; the conductor never picks a worker; early warning belongs to the health watcher; all timings in ticks.
  - Line 61 / 363: `slots.count` default 4,096, "a few thousand" [OWNER 13m.1].
  - Line 71: A slot holds a player's ships and everything they fired, so its load swells when they fire; balancing uses measured slot tick time, not ship count [OWNER 13m.1].
  - Line 73: A live single ship never moves between slots [WO 13l.6].
  - Line 83: Shard map and slot map held in one JetStream key-value bucket `shardmap` [OWNER 13l.4].
  - Line 92: Tick-start message carries tick, mapVersion and lastGoodTick [OWNER 13l.5, 13o].
  - Line 116: One stream per purpose, with per-slot or per-shard subjects; no stream split [OWNER 13n.1].
  - Line 126 / 370: Recovery storage is file storage with no sync to disk per message [OWNER].
  - Line 145: Shard map in JetStream so a restarted conductor can find it [OWNER 13l.4].
  - Lines 147-157: Slow effects reach workers only as change packets, applied in fixed order [OWNER 13p].
  - Line 161: Last good tick is the newest tick with every tick-gated ack [OWNER 13o].
  - Line 191: Slots frozen during a crash takeover show as a single-tick snap [OWNER 13l.2].
  - Line 192: Move-back needs both the MassDrift 150-tick rule and the one-minute up-time rule, and applies when a takeover put shards on a loaded live worker [OWNER 13l.3].
  - Line 194 / 386: A spare that took over is promoted and keeps its slots; nothing moves back [OWNER 13l.3].
  - Line 210: "Every service acks" (WO 13m.3) superseded by 13o; only workers, collision and visibility gate the tick.
  - Line 208: Non-gated services use queue rules of 13n [OWNER 13n.2].
  - Line 240 / 389: Hand-off mode default `reassign-load`; prepare-then-commit is the fallback [OWNER 13c].
  - Line 253-260: Early warning by the worker health watcher (not conductor or coordinator) [OWNER 13l.8, 13n.2]; copying ahead to a spare was owner-approved (13c).
  - Line 285: Attach rule for docked or boarding ships is owner-approved (core rule 10).
  - Line 356: `tick.ms` 75 [OWNER].
  - Line 357: `tick.ack.deadTicks` 3 [OWNER 13l.1].
  - Line 366: Stream partitions default 1, raised only after a measured limit [OWNER 13n.1].
  - Line 386: `handoff.promoteSpare` on [OWNER 13l.3].
  - Line 392: `spares.count` 1 [OWNER].
  - Line 399: `service.missTicksHold` 1 and `missTicksHandOut` 2 [OWNER 13n.2].
  - Line 401: Cascade limits [OWNER 13n.2].
  - Line 408: `scale.targetPlayers` 12,000 [OWNER].
  - Line 418: Virtual players tested in three modes (static, scripted, simple bots) [OWNER 13n.3].
  - Line 424-425: Test ladder 5 to 12,000 players [OWNER 13n.3]; runs over 5 minutes need owner go-ahead.
  - Line 474: "Answered" list (WO 13l, 13m-13q): dead timeout 3 ticks; snap after a crash; move-back needs both MassDrift rules and a spare keeps slots; map in JetStream KV; map version and last good tick in tick-start message; only whole shards move on crash, slots on planned moves; planned moves always load from recovery stream; early warning by the health watcher.
- Open proposals (awaiting owner):
  - Lines 477: Conductor standby with lease vs supervisor restart (SR #15); which process supervisor.
  - Line 478: Confirm recovery subject per shard.
  - Line 479: Approve lease rule for visibility and collision partitions.
  - Line 480: Approve "conductor marks orphaned, coordinator places" for the all-targets-dead case.
  - Line 481: Default numbers not marked [MD] or [OWNER] are good starting points?

## `docs/INTERIOR_DAMAGE_REPAIR_AND_VISIBILITY_2026-11-30.md` (2026-11-30 (filename); owner questions 2026-11-30; some owner decisions dated 2026-12-03; status: partly superseded: L141 and L74 carry 2026-12-03 corrections (sleeping interior must not sit in per-tick checkpoint; cap)
- Decisions:
  - L24: Decided by the owner: it depends on the part; some parts break if they get too low; some restart after cooling; parts beside them can reboot things; cloning stations are not for small craft
  - L76: No spreading fires (owner's decision): damage applied where dealt, plus what an explosion's own radius reaches; nothing advances on its own across the ship
  - L128: Sightlines and facing (owner, 2026-12-03): a person aboard sees only their view cone (facing, width, range cut by walls/doors/bulkheads); each crew member and boarder has a turn speed
  - L80: The pipeline's use of heading and attack direction is "the owner's idea" as the doc frames it (the doc calls it the right core)
- Open proposals: L162-168 open questions (sector count, droid refund, crew repair, captured-ship droids, thermal scan reach, sightline sound, defender sensor layout); section 9 decisions "to make" with recommendations (L152-158) are not yet owner-approved

## `docs/LATER_NOTES_2026-11-29.md` (2026-11-29; status: partly superseded; the "Update (build 10)" section says both UIs are now in the game, and still-to-connect items are lis)
- Decisions:
  - Owner asked on 2026-11-29 to write these notes down and finish the current build first (line 3, date 2026-11-29).
  - Demo numbers in previews differ from the game; real values are Rook hold 60, dropship 240, station 1000 (line 10, decided 2026-11-29).
  - On the surface, repair needs only materials (matching crystals from dropship inventory); recharge needs energy from dropship batteries; no credits on the surface (line 20, decided, build in garage phase).
  - In orbit, servicing is better and credits can speed it up (line 21, decided, build in garage phase).
  - Weather interpolation is a client renderer change only; it must not change simulation weather samples or anything saved (line 17; the note says "Do this", not explicitly tagged as owner-approved).
- Open proposals: none explicit beyond the still-to-connect list in the build 10 update (line 25).

## `docs/LIVE_NATS_RUN_2026-11-29.md` (2026-11-29; status: historical (build 9 container run; the doc says numbers differ on the owner's machine))
- Decisions:
  - none
- Open proposals: none (it notes a live run on the owner's machine is still planned)

## `docs/MASSDRIFT_ALIGNMENT_DESIGN_2026-12-07.md` (2026-12-07 (owner answers 2026-12-08; build specs 2026-12-08 and 2026-12-09); status: partly superseded; M1 built (build 64), builds 65-66 done; section 4a supersedes the recorder doc's 1-per-second recover)
- Decisions:
  - L3 (owner direction 2026-12-07): "do it exactly how mass drift does it".
  - L136 (4a, Q1, 2026-12-08): MassDrift way: recovery slice every tick, last 8 kept per worker; replaces "1 restore point per second, keep 5".
  - L137 (4a, Q2, 2026-12-08): yes, only the dead worker's shards move on failure.
  - L138 (4a, Q3, 2026-12-08): yes, shards as a setting; a shard is a group of ships, each player's whole fleet in one shard (player number mod AMANN_SHARDS); whole shards handed to workers.
  - L139 (4a, Q4): intents store question still open at the 4a answer; decided on L171.
  - L140 (4a, Q5, 2026-12-08): yes, JetStream on in nats-server.
  - L141 (4a, Q6, 2026-12-08): tick length 75 ms.
  - L142 (4a, Q7, 2026-12-08): no collision pods; yes to visibility pods.
  - L143 (4a, new owner rule, 2026-12-08): new performance screens must link: same in-game panel, same run id and time base, one export.
  - L166 (2026-12-08): owner: the intents store is needed to hand ships between workers; decision 4 is now a shared intents store.
  - L171-172 (decided by owner 2026-12-08): try JetStream key-value first for the intents store; key `<shard>.<ship>`; latest input per ship overwrites ("buffer the last input of every ship and overwrite").
  - L258 (owner decision 2026-12-08): settle mining once a second, at the restore point.
  - L270 (as built, owner accepted): on recovery or shutdown the mining tally is dropped; up to about 1 s of mining is lost.
  - L302 (owner 2026-12-08): move the journal to another process because it will be busy checking 8000 player commands.
  - L359-360 (owner 2026-12-09): keep the conductor to one job; workers must grow dynamically; determine how and why MassDrift keeps work on a single core.
  - L477 (owner 2026-12-09): move workers' load to warm copies as soon as they show a baseline of trouble, so they can be fixed straight away (early warning).
  - L302 / L328-L339: service table requested by owner (2026-12-08) and linked to the performance panel.
  - Owner questions/ideas, not approved: L457 proximity gravity idea (2026-12-09; open question L474 on meaning of geographic workers); L551 buffered journal lanes proposal (2026-12-09, awaiting owner answer); L569 value holds tiers (owner idea, thresholds to be set by owner); L576 burst object idea (owner idea, unanswered, needs owner approval for measurement runs).
  - Open (awaiting owner): L474; L551; L576-583; recovery and early-warning thresholds (L494-L498) are proposals.

## `docs/MASSDRIFT_BIBLE_COMPARISON_2026-12-09.md` (2026-12-09; status: current (dated 2026-12-09); it is an analysis and not an owner decision record.)
- Decisions:
  - Shard size: "Small cells (5-10 pilots); count and size are settings" marked "Different (owner approved)" (line 40).
  - Persistence and ledger: "Owner sign-off first" before the ledger design proceeds (line 50; an owner gate, not a decision).
  - Drop `gravity` placement as drift (line 41, recommended action).
- Open proposals: Ledger candidate Postgres with periodic flush, pending owner sign-off (lines 68, 83); do not adopt `mod 72` shard rule (line 78, recommended); tick length 75 ms vs 400 ms to be justified in step 3 brief (line 76, recommended).

## `docs/MASSDRIFT_REFERENCE_ARCHITECTURE.md` (none (sources are video transcripts dated by filename 20261123; the doc has no date of its own); status: current (referenced as source of truth in HANDOFF_2026-12-09; it is a record of others' statements, not of owner decisio)
- Decisions:
  - Line 29: The owner, who watched the videos, confirms there is a single conductor.
  - Line 36: Rule for us: copy MassDrift's shard-move mechanism; fill only the gaps the videos skip, and label them as ours.
  - Line 37: Rule for our design: a job that grows with players belongs in a replicated pod, never in the conductor; the conductor only ticks and collects acks.
  - Line 38: Fan-out source summary (not a decision; source is FANOUT_VIDEO_SUMMARY.md, a summary of a video, not a transcript).
- Open proposals: none

## `docs/MASSDRIFT_SERVICE_MAP_2026-12-10.md` (2026-12-10; status: current for the mapping table; the cargo/money/mining hot-log idea is an open proposal awaiting the owner)
- Decisions:
  - L14: Inputs store decided: JetStream key-value, in memory (decided before this doc, per the 2026-12-09 review)
  - L11: Collision services: "Owner said no earlier; confirm whether that still stands" (owner decision recorded as an earlier no; not re-confirmed here)
  - L26: Owner rule: every service reports its load (Services table and monitor kept)
  - L23: Stopgap journal, cargo, money queue and mining tally are frozen and become the ledger (M5) (follows the 2026-12-09 owner freeze)
- Open proposals:
  - L28-38 (Owner idea, 2026-12-10): cargo, money and mining as separate services sharing one JetStream "hot" log, with an archiver copying older events to permanent storage; status stated as "proposal, awaiting the owner"

## `docs/MINI_MMO_BASELINE_2026-11-29.md` (2026-11-29; status: historical baseline; later builds 64-66 and later docs supersede it for the current server work (see SESSION_SUMMARY_202)
- Decisions:
  - Owner pinned Master build 3 as "workable for now" (line 3). Pinning is an owner decision.
  - Fresh worlds only for this baseline (line 4).
  - Owner's measured result: master build 3 median tick 40.6 ms, p95 69 ms, 1% over 75 ms (lines 6-13). Measurement, recorded.
  - Recommendation (not an owner ruling): keep world data on an SSD via SET_DATA_FOLDER.bat (line 21).
  - Not verified items listed (lines 24-27); "Short run: not yet a certification" (line 13).
- Open proposals: none marked as awaiting owner.

## `docs/NEXT_PHASE_REVIEW_REPORT_2026-11-29.md` (2026-11-29; status: historical. It resolves findings against revision 2 of NEXT_PHASE_REVIEW_TARGET_2026-11-29 and says Stage 8 had not yet )
- Decisions:
  - none. Line 33 records a DECLINE by the review (keeping line numbers in the spec), not an owner ruling.
- Open proposals (marked ESCALATE, awaiting the owner, default recorded in spec Section 12):
  - Line 13: stranded miner at ascent (Q8)
  - Line 15: gas vs radiation, default existing gas effects (Q6)
  - Line 31: "costs cheap" defined as in-game price (Q1)
  - Line 34: mid-world admission mechanism for the lobby (Q4)

## `docs/NEXT_PHASE_REVIEW_TARGET_2026-11-29.md` (2026-11-29; status: partly superseded. Status line 4 says nothing in Sections 5 to 8 is built as of 2026-11-29; section 13 records later bui)
- Decisions:
  - Line 28-31 (section 3, constraints as owner directives): C1 reuse, do not rewrite (R15 combat core, GPU renderer, NATS bus, two sim workers, APPLY/CALCULATE barriers, journal, coordinator, cargo store, tests stay); C2 full fsync for anything that can duplicate or lose value, no per-tick fsync for recovery frames; C3 in-game prices low relative to a typical sale; C4 conductor speed gate.
  - Line 38: Weather services move weather and workers sample it for their own ships (owner directive; not in the transcripts).
  - Line 77: Owner added P6 (launching docked ships and crystal transfer) at the Stage 5 checkpoint.
  - Line 94 (owner answer): Pilot limit must be changeable in game for stress tests; admission: in the real MMO a player chooses a valid drop location; test world made about 20 times the default arena size (area or side length to confirm).
  - Line 95 (owner answer, 7.1): Bots land in dropships, get out to gather minerals; attack players when they think they can win; if no miner ships they do that instead of mining.
  - Line 99 (owner answers 2026-11-29, latest): docked ship can be repaired and recharged on the dropship screen; repair needs crystals of same type from the dropship inventory; recharge energy moved from dropship battery, not copied; bays/modules speed up servicing; orbit servicing better than surface.
  - Line 99 (owner answer, credits): surface and dropship servicing costs crystals and battery energy, no credits; in orbit credits can speed servicing up ($5 starting price applies there; price rule deferred).
  - Line 99: Converter and separator modules; internal ship conveyors recorded as a requirement, scheduled after the garage, not built this phase.
  - Line 103 (owner answer): Prices dynamic, every service starts at $5; price rule deferred ("price tbd later"); pilot may pick manual or automatic servicing; automatic only when wallet and resources cover it.
  - Line 110 (owner answer): Gas display is the radiation visual; one weather field drives picture and ship multipliers; ship's core made from crystals determines radiation effectiveness; cores found on surface; crystal fuser out of scope for now.
  - Line 118 (owner words, 7.6): add launching of docked ships; rooks the only fighter/miner cannot unload crystals into dropship; must fill and leave orbit to sell; dedicated miners with miner docks can unload and head out again (requirement as understood; owner to confirm in Q7).
  - Line 119 (owner answer): ships can be relaunched after docking; player launches ships they own and ships in their fleet they have been given access to.
  - Line 120 (owner answer): Rooks keep crystals in their own hold; docking does not transfer them.
  - Line 121 (owner answers): Rooks are fighters with a mining beam and cannot dock at or unload into miner docks; player may fit as many miner docks as they like by giving up other components; miner stats three times a Rook's; hold derived from attached storage modules; miner dock 1.5 times a small fighter hangar; unarmed hull needs weapon-disable flag.
  - Line 122 (owner decision, revised): Orbital storage becomes 1000 (from 120) so a full 240 dropship hold unloads in one go.
  - Line 123 (owner answer): Ship left behind keeps its last heading until out of energy, then crashes and crystallises.
  - Line 173 (Q1 ANSWERED): dynamic pricing, start at $5; price rule deferred by owner.
  - Line 174 (Q2 ANSWERED): pilot chooses manual or automatic; automatic only if funds and resources allow.
  - Line 176 (Q4 ANSWERED): limit adjustable in game; players choose a valid drop location; test world about 20 times default arena (area or side length still open).
  - Line 178 (Q6 ANSWERED): gas is radiation visual (one field); ship crystal core sets radiation effectiveness; crystal fuser out of scope.
  - Line 180 (Q8 ANSWERED): left-behind ship coasts on last heading until energy runs out, then crashes and crystallises.
  - Line 181 (Q9 PARTLY ANSWERED): stats 3x Rook; hold from attached storage; miner dock 1.5x small fighter hangar; Rooks cannot use miner docks; price deferred.
  - Line 183 (Q12 ANSWERED): orbital storage 1000, dropship hold 240.
  - Line 173/175 (Q3 default, not answered): destroyed ship replacement is open.
  - Line 182 (Q10): transfer delay and cost still open (default short delay, free).
  - Open proposals (awaiting owner): Q3 (replacement fee/location), Q5 (bots count against seat limit, default yes), Q7 (confirm launch/Rook/miner requirement, default as written), Q10 (transfer delay), Q11 (re-pin baseline after owner build 6/7 run).

## `docs/PENDING_WORK_2026-12-07.md` (2026-12-07 (running log up to build 66, dated 2026-12-08); status: partly superseded. Line 25 says the build 39-47 rule "a station makes a part better, never makes it work" has been repla)
- Decisions:
  - Line 25: the owner replaced the build 39-47 rule "a station makes a part better, never makes it work" (2026-12-07 context)
  - Line 31-36 (decision 1): stations by ship size. Small ships have no stations; medium ships get better-not-required stations; large ships and above need the advanced module's station operated (2026-12-07)
  - Line 35: on large ships, with a station, an advanced module works when a crew player operates it, or when the ship carries an automation module (decision 13) (2026-12-07)
  - Line 36: other crew roles are scanners, internal security, large weapons, engineering and hangars (2026-12-07)
  - Line 37-39 (decision 2): crew is optional and makes a ship better; one player can run every station alone through menus if the ship carries an automation module (2026-12-07)
  - Line 40 (decision 3): the pilot steers by clicking, by clicking and holding, or with a controller, and usually has one weapon (2026-12-07)
  - Line 41 (decision 4): small ships are steered by remote control; their AI only shoots; the planet disrupts advanced AI (2026-12-07)
  - Line 42 (decision 5): ship size step is area, not length; a medium ship has 4 times the area of a small one, and so on up each size (confirmed 2026-12-07)
  - Line 43 (decision 6): walking during battle must work (2026-12-07)
  - Line 44 (decision 7): crew goes in now; it does not wait for the polish list (2026-12-07)
  - Line 45 (decision 8): the first crew test fits inside today's 8 player seats (2026-12-07)
  - Line 46 (decision 9): crew count is visible to outsiders only through scanners, depending on scanner type and range (2026-12-07)
  - Line 47 (decision 10): a player who crews another ship does not bring their own fleet on the mission; crew die when the ship dies (2026-12-07)
  - Line 48 (decision 11): front danger applies all proposed effects: damage, fuel drain and scrambled instruments (2026-12-07)
  - Line 49 (decision 12): the whole battle arena takes the same weather as its landing site (confirmed 2026-12-07)
  - Line 50 (decision 13): automation. A solo owner can run stations without crew; a sub-AI module plugs into each station and is wired to a master AI core; AI parts are large, less efficient than crew, and sensitive to heat (2026-12-07)
  - Line 57: build 55 owner rules (2026-12-07): a player is one person, so one station at a time across the battle; a damaged station keeps its crew and can be repaired with them in it; crew leave any time, and leave only when they die or the station is destroyed. Skills stay per battle for testing
  - Line 60-64: defaults from build 39 that still stand: ships nobody holds follow standing orders; interior state lives outside the per-tick checkpoint; crew interiors apply to new worlds only; the owner grants stations and can take them back
  - Line 66: on large ships a station run by a wired sub-AI module counts as operated (decision 13)
  - Line 68: answered 2026-12-07: Security and Hangar get their own new station parts; Sensors use the command station, Weapons the gunner station, Engineering the engineering station
  - Line 97: station bonuses for medium ships stay ("The 'make better' bonuses stay for medium ships") (answered 2026-12-07)
  - Line 94: change the size step from 5 to 4 times the area; apply to new worlds only (decision 5 task A4)
  - Line 134: G1 arena weather reading confirmed by the owner on 2026-12-07
  - Line 150: owner testing checkpoint: "make this a clear demarcation point for testing, do not do it now" (section L, network bandwidth, 2026-12-07)
  - Line 213-214: owner: "stop here, save note to continue"; the bigger changes coming, so the listed work is paused (2026-12-07)
  - Line 263: at the owner's request, build 57 timers were not tested beyond a syntax check (2026-12-07)
  - Line 284: build 58 test suites not run (owner's choice) (2026-12-07)
  - Line 307: build 59 no test suites (owner's choice) (2026-12-07)
  - Line 321-322: owner direction: the persistence redesign (conductor, recorder, ledger) is chosen over merging the journal's 5 per-tick transactions (2026-12-07)
  - Line 336: owner decides where crash tests run; "lets not run those tests but put it on the notes to do later" (2026-12-07)
  - Line 354: build 60 test suites not run (owner's choice) (2026-12-07)
  - Line 380-384: owner answers to recorder design questions (2026-12-07): Q1 one restore point per second, keep 5; Q2 replay means every tick's inputs plus a starting picture; Q3 losing commands after the restore point is acceptable; Q4 the ledger also covers inventory, crystals, crystallized parts and items on the planet
  - Line 483: owner direction: "do it exactly how mass drift does it" (2026-12-07)
  - Line 501-509 owner answers (2026-12-08): recovery is every tick, last 8 per worker; when a worker dies, move only its shards; shards as a setting; JetStream on; 75 ms tick kept; no collision pods, visibility pods become step M7; new rule: all new performance screens link up with the existing ones
  - Line 508: decision 4 (where inputs wait) still open (not a decision)
  - Line 555: owner chose option b, mining settles once a second (2026-12-08)
- Open proposals (awaiting the owner):
  - Line 149-157: section L bandwidth plan (not started; on hold)
  - Line 492-499: MassDrift alignment questions 1 to 7; answers given at lines 501-509 (decision 4 open)
  - Line 457-459: proposed service table with restarts and heartbeats (owner asked; proposed yes at line 578)
  - Line 578-581: proposed service table in sim.perf and panel (owner asked 2026-12-08; proposed yes)
  - Line 571-572: clock mode zero cargo saves and 16-pilot failure, owner asked for console text (not a decision)

## `docs/PLANETARY_WEATHER_LAYERS_PLAN_2026-12-04.md` (2026-12-04 (sections dated through 2026-12-05; build 38); status: partly superseded; section 18 changes the map send rate and section 20 (build 38) changes section 18's "every quarter st)
- Decisions:
  - L3: Weather itself frozen as in the Storm Lab; owner: "leave the weather as is for now" (2026-12-04 status).
  - L36: Owner judges a spot by a "good 10 minutes" read from the radar; section 7 step 1 targets about 10 minutes of stable radiation per spot (owner description, no date).
  - L42 / L152 / L225: Planet size is 1,000 miles as the diameter (confirmed owner 2026-12-05); one game unit is one metre.
  - L92: Owner: zoomed out the weather should look high-resolution, with much smaller cells (2026-12-04).
  - L117: Owner's radiation wheel numbers: own colour 100%, two neighbours 33% worse, opposite 66% worse (no date; "red" = cinder is marked "to confirm", L154, not decided).
  - L160: Owner: bands mix and get pulled apart, more Jupiter than Earth; bands not re-supplied; gas absorbed and converted to crystal; very low pressure spawns the rarest gas and a storm (2026-12-04).
  - L168: Owner: discourage vapour and sprays for gameplay; sprays and fluff condense into bubbles (2026-12-04).
  - L204: Owner: the rad map is the same for everyone and must draw fast and consistently; "a big game part is what rad you're in" (2026-12-04).
  - L214: Owner: interpolation question; keep the pre-rendered globe; grid on the server "for now"; let the gateway do the clearing up (2026-12-04).
  - L226: Map send rate is "your call" per owner, decided as one map per quarter weather step (2026-12-05); later changed to once per weather step (L246, build 38).
  - L227: Owner decision: the server runs the band weather before the game starts; every player joins an already-moving sky (2026-12-05).
  - L228: Owner decision: landing ring stays a fixed guide sized for an empty ship on one tank, with distance ticks; cargo tracked on the descent panel; ring never changes size (2026-12-05).
  - L229: Owner decision: "call in supplies" is a contract; its shape belongs with the contracts design (2026-12-05).
  - L231-233: Owner decision: weather runs at the game clock (1 sky second per 23 game seconds, one shared setting); built as build 33 (2026-12-05).
  - L235: Owner: fronts must be dangerous so players cannot ride the edges; every boundary gets a danger margin (2026-12-05).
  - L240: Owner: "yes, danger meter and add the weather to the game" (build 38, 2026-12-05).
  - L3 / L214 / L220: Owner accepted the grid-on-server route for now; an all-vector fallback is kept recorded if the route is too slow (section 17, 2026-12-04).
  - Open (not decided, awaiting owner): L153 calm spell ~10 minutes right?; L154 is red cinder?; L155 which planet model to keep; L156 how to stop client forecasting; L245 whether battles take their landing site's weather; L236 nature of front danger.

## `docs/PLAN_DOCS_UPDATE_2026-12-11.md` (2026-12-11; status: current as of 2026-12-11; says old WO 3 spare text, shards-as-hand-off-unit and gating rules are superseded by the rewri)
- Decisions:
  - Owner accepted the scenario walkthrough (D1.1-D7.6) in WO 13q (line 3).
  - Slot is the hand-off unit, default 4,096 slots as a new-world-only setting (line 6). Plan content, cites the accepted WO 13q.
  - Only workers, collision and visibility gate the tick (line 10; cites 13o).
  - The conductor never picks a worker; if every target is dead the shard is marked orphaned and the coordinator places it (line 11; cites SR #16).
  - Early warning belongs to the health watcher; `health.*` replaces `warn.*` (line 13).
  - One warm spare everywhere, `spares.count` default 1 (line 13).
  - All timings in ticks; budgets as percentages of tick.ms (line 14).
  - Test ladder 5 to 12,000 pilots (line 16).
  - Recovery, inputs and shard map replicas 1 in dev and 3 in prod (line 17).
  - Build order: nothing deleted at step 2; check fails on new hard-coded numbers; step 12 sign-off removes old paths (lines 21, 29).
  - CORE_RULES: no rule changed; dated clarifying notes added, including the 12,000 target (line 57).
- Open proposals (awaiting owner, listed in the doc as not resolved): SR #15 conductor standby and process supervisor (line 60, owner decision); owner confirmation of orphaned-shard flag reading (line 61); recovery subjects per shard (line 61); D7.6 meaning of WO 13i.2 "gateways control population" (line 65); swappable bus vs CR 7 (line 66); weather tiers, WO 13i not reopened (line 67).

## `docs/POLISH_AUDIT_AND_PLAN_2026-11-30.md` (2026-11-30; status: partly superseded (2026-11-30 snapshot; later work order and review documents supersede status; the owner's request to s)
- Decisions:
  - Line 3: owner request (2026-11-30): stop adding features; build and polish what exists; check the marketplace; ships destroyed on the surface crash and turn into crystals; weather working with one combination raining crystals; garage grid drag/drop, rotate and proximity views; finish anything started.
  - Line 16: owner rule (earlier): cannot descend while you have parts for sale (status: not verified, needs a check).
  - Line 27: owner rule: a ship out of energy drifts, then crashes and crystallizes (status: not verified, needs a check).
- Open proposals:
  - Line 46: owner decision needed: which colour combination rains crystals, and whether rained crystals are ordinary minable crystals (awaiting owner).
  - Line 28: needs a decision on what happens to a destroyed ship's parts and cargo (awaiting owner).
  - Line 65 and 83-85: suggested order and owner-run 30-minute test (proposal).

## `docs/RECORDER_LEDGER_DESIGN_2026-12-07.md` (2026-12-07; status: partly superseded; the file's own status line says R1-R3 built (builds 61-63), R4-R5 not started; TODO_MASSDRIFT_COMPLIA)
- Decisions:
  - L17: Owner (2026-12-07): a restore point 5-10 s old is acceptable for the recorder.
  - L21: Owner rule: crash restore is a rolling window, not history.
  - L22: Owner rule: fsync only what can dupe or lose value.
  - L23: Owner rule: modular and scalable, no hardcoded worker or seat counts.
  - L108: Accepted by the owner: on a crash, up to AMANN_RECORDER_KEEP ticks of movement and player commands given after the restore point are lost and re-issued by players.
  - L124 Q1 (2026-12-07): one restore point per second, keep 5 (AMANN_RECORDER_EVERY_TICKS default 1 s of ticks, AMANN_RECORDER_KEEP default 5).
  - L124 Q2 (2026-12-07): check every restore point; the recorder also logs every tick's inputs for replay.
  - L124 Q3 (2026-12-07): yes, losing commands after T is acceptable for now.
  - L124 Q4 (2026-12-07): the ledger value list adds inventory, crystals, crystallized parts and items on the planet.
  - L137: Crash tests run only with the owner.
  - L151: Standing orders: Sonnet implements R1-R4, the main session reviews each diff, the owner runs R5; only syntax and short checks run in-session (owner rule).

## `docs/SESSION_SUMMARY_2026-12-09.md` (2026-12-08 to 2026-12-09; status: partly superseded — its shard size (72 default) is contested by EGM_PROJECT_REVIEW items 3-4 and the later plan (slots);)
- Decisions:
  - Recovery data: MassDrift's way, save every tick, keep last 8 per worker (line 6).
  - Worker dies: move only its shards to a live worker (line 7).
  - Shard count is a setting, default 72, split evenly across workers (line 8).
  - Ship inputs kept in memory, latest input per ship, overwritten (JetStream KV); one-off commands go to the stored queue and are never overwritten (line 9).
  - JetStream on (line 10).
  - Tick stays at 75 ms (line 11).
  - Collision services: No (line 12).
  - Visibility services: Yes, as step M7 (line 13).
  - Mining saves once a second, not every tick (option b) (line 14).
  - Journal moves out of the conductor into its own process (line 15).
  - Conductor does one job only: start the tick and collect "done" reports (line 16).
  - Workers must grow and shrink with load; everything modular and scalable (line 17).
  - Every new performance screen links to the existing ones (line 18).
  - Reset plan order: conductor diet, validators (M2), ledger (M5), shards and growing coordinator (M3), takeover and warm spares (M4), visibility (M7) (lines 34-40). Presented as the plan the owner was waiting on; "Say 'go' for reset step 1" is pending (line 53).
  - Owner's proximity gravity idea kept, with a limit; plug-in `balance` or `gravity` compared with virtual players (line 47).
  - Owner answer on geographic workers: shard by location and likelihood of interacting, per design doc section 15 (line 54, answered).
  - Early warning: yellow watch, orange move ships to warm spare, red emergency takeover; if every worker slows, add a worker (line 48). Design discussed.
- Open proposals: "Say 'go' for reset step 1" (line 53); run START_VIRTUAL_PLAYERS on build 66 and send the json files (line 52); build 66 untested (line 31).

## `docs/SETTINGS_INVENTORY_2026-12-11.md` (2026-12-11; status: current (dated 2026-12-11), but a draft; several rows are marked for retirement or deletion by earlier review parts (par)
- Decisions: none. The doc records no owner ruling. Its recommendations ("decide one canonical set", "decide the behaviour" for the dormant tier, "retire" the older weather models) are proposals for the owner, not approved decisions.
- Open proposals: which value wins for the duplicated tunables across 02-combat, 05-extraction and 01-juggle sim.js (duplicates section, "Decide one canonical set"); reduced and dormant tier timing (sim.js:1346 vs tooltip at sim.js:104, "decide the behaviour"); planet LEAD 1 vs 2 and the planet clock unit (msPerStep); retire the geo planet clock and older blob sky models (part O, not yet approved in this doc).

## `docs/SHIP_COMPONENTS_AND_GARAGE_REQUIREMENTS_2026-11-29.md` (2026-11-29 (updated with build 13); status: partly superseded. Section 6 records what was built in build 12 and 13, and SHIP_COMPONENT_BIBLE_V0_2026-11-29.md (secti)
- Decisions:
  - Line 5-6 (owner rulings after build 11, built in build 12): launching needs cargo doors open, otherwise "Cargo doors not open"; charging needs doors closed, opening them stops charging and charging is not restarted
  - Line 6: how many ships charge at once and how fast are carrier properties that components will set (fields `chargeSlots` and `chargeRate`, defaults 2 and 1)
  - Line 6: launching while another ship charges is allowed
  - Line 6: Orbital Hangar shows hull and energy in red, yellow, green
  - Line 6: cannot descend with components listed for sale (enforced by existing `redeployReason` rule; reason shown on the Descent page)
  - Line 6: the old menu shell is removed from the lobby
  - Line 8: recharge and repair all, with costs, in the orbital Hangar; costs dynamic from $5 (price rule deferred) (owner requirement, for the garage phase)
  - Line 9: charging rate and number of ships charged at once depend on installed components (garage phase)
  - Line 10: ascent and descent effects (flame, plasma, smoke colour and type) depend on engine type and installed components (garage phase)
  - Line 11: ships take location-based component damage, more noticeable on larger ships (garage phase)
  - Line 12: internal structure is private; no one but the captain sees another ship's internals; damage applied from a direction relative to the ship's front (garage phase)
  - Line 13: adjacency boons and nerfs, and pipes and conveyors inside ships (Mindustry-like, only inside ships) (garage phase)
  - Line 23: owner's recommendation, agreed in this doc, to write the Ship Construction and Component Bible before the adjacency and conveyor simulation (section 3.3)
  - Line 29: radiation core efficiency values from the owner's pasted review: matching 100%, adjacent 67%, opposite 34% (the spec's 100/-33/-66 describe the same rule)
- Open proposals:
  - Lines 31-36: proposed build order (section 5)
  - Line 25: garage one-order-per-ship expansion (design proposal)

## `docs/SHIP_COMPONENT_BIBLE_V0_2026-11-29.md` (2026-11-29 (updated through build 17); status: current for principles and data format. Numbers are explicitly placeholders (line 3). Section 11 lists items still not b)
- Decisions:
  - Line 6: owner rule: rarity levels, size classes, grid sizes, stats, rules and limits are data in packs, not code (playtesting may change them)
  - Line 7: owner rule: always open-ended; any scale may gain levels; any rule may be added, patched, disabled or removed by a later pack; no entry has a maximum
  - Line 8: owner rule: add-ons layer on top; later packs override earlier ones; file names set the order
  - Line 9: owner rule: pros, cons and interactions are editable data
  - Line 10: owner rule: the interior of a ship is private to its captain; the server resolves damage inside
  - Line 28: owner: each ship size class is about 5 times the area of the one below; owner range is 4 to 6 times; the validator warns outside 4 to 6 and never errors
  - Line 92-93: rule: only the captain sees a ship's interior layout; other players receive hull, position and visible damage only
  - Line 118-121 (owner requirements, 2026-11-30, recorded, not built): captain and multicrew players can toggle the inside view; crew can leave posts, walk, fire guns, open and close doors and hatches, and repair parts; interior visibility extends from captain's seat to each crew seat (recipient-set change)
  - Line 121 (item 2, owner requirement, recorded not built): an interior scanner reveals cells in a cone, reach set by part rank and cut by bulkheads, doors and hatches; reveal set computed server-side and sent only to the scanning seat
  - Line 122 (item 3, owner requirement, recorded not built): a station shop that creates new parts at a price
  - Line 113 (build 16, built): interiors are private; gateway keeps layouts out of the shared snapshot and sends each captain only its own
- Open proposals:
  - Line 121: open questions on whether a scanner needs line of sight from outside the hull, and whether the target gets a warning
  - Line 106: whether a component bigger than its hull class is allowed (open, nothing forbids it today)

## `docs/SMALL_CRAFT_PARTS_MANEUVERS_AND_HEAT_2026-11-30.md` (2026-11-30; status: current (status says first build plus brainstorm; numbers are placeholders for playtests; section 7 lists what is not bu)
- Decisions:
  - Line 116: Uniform tile size was the owner's request, so the default keeps a single cell size for all hulls and bigger ships get more tiles.
  - Line 8: Square tile `grid.cell` 0.22 applies to the seven small craft (built; "the square tile" is the built design).
  - Line 82: `durationPerHeat` and `heatOnUse` are "the owner's examples" of module-specific attributes.
  - Line 3: Scope is the seven existing small craft only (stated scope; not separately attributed to the owner).
- Open proposals (awaiting owner):
  - Line 112: heat level as 10 % steps of the heat limit, or a smooth value.
  - Line 113: barrel roll deflect (recommended) or invulnerability, or both as variants.
  - Line 114: whether the cloning station belongs on small craft at all.
  - Line 115: whether sensitive parts restart by themselves when cool, or need a manual restart (refers to "the owner's earlier rule for charging", which is not restated here).
  - Line 116: tile size for larger hulls (keep 0.22 or step up per tier).
  - Line 57: make deflect the default barrel roll (recommended, not approved).
  - Section 2 and 4 ideas (brake-boost, drift, vent burst, phase hop, etc.): "further ideas to try" (not approved).

## `docs/STATIONS_IN_BATTLE_DESIGN_2026-12-07.md` (2026-12-07 (build 53 and build 55 additions; section 10 status 2026-12-11); status: partly superseded. Section 10 header says Phase 1 (boarding in the ship's battle worker), the main-world boarding commit)
- Decisions:
  - Carrier counts as large; tiers come from data (`core-scales` tiers medium 0.5, large 1.4); dropship (0.98) and hauler (0.73) stay medium (line 98, owner answer, 2026-12-07, build 53).
  - Crew access policy per ship `sim.sortie.crewPolicy`: `grant` (default, owner grants stations), `team` (any teammate may take a free station), `invite` (invited players take free stations) (lines 99-102, build 53, 2026-12-07).
  - Skills are earned by use in build 53 with levels from `core-types6` defaults (line 106); superseded by the 7a skills rule below.
  - A damaged station cannot be taken; taking another station releases the first (line 103, build 53).
  - Ship death clears that ship's claims (line 105, build 53).
  - One station per player across the whole battle; taking a station on another server section first leaves the old one (line 117, owner rule, build 55).
  - A damaged station keeps its crew, who can leave any time; they leave only when they die or the station is destroyed (lines 118-121, owner rule, build 55).
  - HARD RULE: everything is modular and scalable; no code may hardcode the worker count or where a system runs; placement is configuration (line 134, owner decision, 10.1).
  - Phase order: Phase 1 boarding inside the ship's own battle worker; Phase 2 boarding in its own world only when measurements show the need (lines 139-145, owner-approved order, 2026-12-07). Phase 1 later superseded (see status).
  - Owner wants walkabout and crew control; a formula-only boarding was rejected (line 149, owner decision, 2026-12-07).
  - Warm-up before boarding: warm when a troop ship comes within distance X; prep when the board command is issued; release on move-back, timeout or refusal; warm state never changes the result (lines 187-211, owner, 2026-12-07).
  - Skills rule (7a): skills last one mission; earned only from commands accepted at the station (for example a gunner's fire order), not from holding a station; per-role cap per minute (lines 251-255, owner, 2026-12-07; replaces the build 53 timer when skills are next changed).
- Open proposals: whether the old per-tick skill timer code is changed (line 256, "has not been changed yet"); hacking enemy stations (section 8, design only, waits for boarding; no owner label); distant skirmishes as own worlds (line 245, no design).

## `docs/SWEEP2_MERGED_2026-12-10.md` (2026-12-10; status: current as of 2026-12-10 for the conflict list; several rows are marked RESOLVED (WO 13i) without the resolving answer i)
- Decisions:
  - Line 15, 16, 17, 22, 23, 29 (marked "RESOLVED (WO 13i)"): How you drop (orbital gateway and drop window), orbit as a real place of stations, building ships in an orbital garage, roster as closed lobby per Circular Drop, weather as one planetary simulation (rundown) vs three tiers. Shown as resolved; the owner ruling itself is not quoted in this file.
  - Line 14: Where the owner has not spoken since, ask (sweep guidance, not a decision).
  - Line 32: Fires: "Rundown wins unless the owner says otherwise" (default, not an owner decision).
  - Lines 15-34: All other items (conflicts 4-7, 10-14, 16-21) are open conflicts for the owner.

## `docs/TODO_MASSDRIFT_COMPLIANCE.md` (build 66 onward; revisions dated 2026-12-10 and 2026-12-11 (WO 13 series); status: current (living checklist; items revised 2026-12-11); the file itself points to HANDOFF and SERVICE_MAP docs for detail.)
- Decisions:
  - L9 [x] (WO 13): Collision built so it can be switched on; first test fighters vs dropship. Owner-ticked.
  - L10 [x] (WO 13): 75 ms tick kept. Owner-ticked.
  - L11 [x] (WO 13): Conductor hands a dead worker's shards to another worker, as in MassDrift. Owner-ticked.
  - L12 [x] (WO 13): Value holds 1 s each as a setting; 1 warm spare; bursts = one line per gun burst, later. Owner-ticked.
  - L26 (OWNER rule): settings for shard count, shard size and move-back delay; nothing hard-coded.
  - L59 (revised 2026-12-11, WO 13 and 13c): warm spares default setting `spares.count` = 1; the earlier "off by default" is superseded.
  - L63 (revised 2026-12-11): re-measure on the full scale ladder.
  - L52 (revised 2026-12-11, WO 13o): hot-log event id from the item's life, not the tick.
  - L112 (rule per CORE_RULES.md): each new feature is its own service; workers keep only MassDrift's worker job; never add to the conductor or coordinator. Refers to owner-frozen core rules.
  - L95 / L93 / L125-L126 (refers to core rules 10 and 14): plane-aware hits and ship-simulation changes need owner approval first; ship class and weapon table move to data packs.
  - L139-L140 (section 13, owner, 2026-12-11): every weather layer interpolated on the client; every weather rate a setting adjustable at runtime. Listed as owner-requested, unticked.
  - L172 (WO 13o, owner-approved, CR 10): docked and boarding ships derive position from the host each tick, on their own worker.
  - L189 (WO 13, D4.2): environment/hazard service; "owner confirms CR 10" (pending owner confirmation).
  - L8 (owner review item, open): hot-log design review (no money during play; destroyed ship drops cargo; WO 13).
  - L13 (open): owner must settle conflicts in BACKLOG_SWEEP_MERGED_2026-12-10.md section 3.
  - L97 (owner idea, 2026-12-11, ship idea box): directional and variable shield types; needs design. Owner idea, not an approved design.
  - L98 (owner idea, proposal in chat 2026-12-10): ship zones with bonuses; needs design. Owner idea, not approved.
  - Open proposals (awaiting owner): L95 multiplane combat design; L116-L127 backlog placement table (proposal 2026-12-10); L148-L212 WO 13m-13q items (all unticked).

## `docs/WEATHER_IN_THE_MMO_PLAN_2026-12-03.md` (2026-12-03 (decisions); build 22, 24 and 25 status entries follow; status: partly superseded. Plan step 1 ("workers step the sky") is replaced as of 2026-12-11 (weather is its own scalable servic)
- Decisions:
  - Four crystal types, one per radiation (line 32, owner, 2026-12-03).
  - Victor's crystal (each neighbour seam rains the winner's colour; opposite seams make nothing): superseded by the Drops decision (lines 33, 53).
  - Natural and wreck crystals stay untyped for now; only rain crystals carry a colour (line 34, owner, earlier).
  - Crystals form only during a high-strength event, not whenever a seam exists (lines 36-38, owner, 2026-12-03).
  - Drops decision: both gases drop crystals of their own colour when any seam's storm breaks; opposite seams storm too (all six pairs); the owner wants handles for count, thresholds, and sky rotation so storms keep happening (lines 51-53, owner, 2026-12-03).
  - Absorbed pockets dropping crystals: shelved by the owner (lines 63-65, 2026-12-03).
  - Planetary rotation (spin, differential, bands handles) requested and built; the weather should turn with the planet, rotating right to left (lines 67-73, owner, 2026-12-03 and build 24).
  - Coriolis effect requested by the owner and built (line 75-77, build 25).
- Open proposals: whether each colour rains equally often or rarity follows the sky (line 49, open question); charge-and-break rule options (lines 47-48, "options also on the table"; the rule was built in `shared/wx/storms.js`, so approval is implied but not explicitly recorded); "Natural crystal formation" and effects on ships come last (line 21, not yet decided).

## `docs/WORKER_OFFLOAD_PLAN_2026-12-10.md` (2026-12-10; status: current (draft, 2026-12-10). The "Next" big-picture review has not been run.)
- Decisions:
  - Line 2: owner goal: workers keep only MassDrift's job (simulate ships, two-step tick, swap slices); everything else is read from the bus; changes reach a worker only as inputs, and only when something changes
- Open proposals:
  - Lines 5-12: the job-to-service moves table is a draft plan awaiting review
  - Lines 21-26: Stage-5 zoom-out review request (not run; budget)

## `docs/WORK_ORDER_TARGET_ARCHITECTURE.md` (2026-12-10 (edited in place 2026-12-11); status: current; the file itself says sections 13m-13q are newest and override older text; some older lines are marked "supersed)
- Decisions:
  - Precedence: sections 13m-13q are the newest owner decisions and override older sections (line 4).
  - Every service runs as several copies, reports load, and reads limits from settings (line 2).
  - 9a (2026-12-10): no fires modelled; "breach" means hull hole (pressure loss) (line 96). Report-back is event-only; optional heartbeat as setting (line 97). Sub-steps default 4 per main tick (line 98). Who sees inside a ship: boarders, boarded ship's players, scanner players part-way (lines 99-102). Boarding recovery helper saves to its own stream (line 118). Scanner service and line profile described (lines 103-112). Ship destroyed mid-boarding rules (lines 113-117).
  - 10 (2026-12-10): MassDrift architecture is the core; own features built on top and kept (line 121). Collision by size: same-size ships do not collide except at large sizes; only allowed pairs checked; table is data (lines 123-132).
  - 11 (2026-12-10): fighters may ride on bigger ships to disable turrets (idea; needs collision rule) (line 135). Zooming out never changes assigned area (line 136). Mission ring visible only to assigned players (line 137). Orbital view shows radiation layout and storms within view range (line 138). Sensors data-driven; run in visibility and scanner services (lines 139-144). All content from data libraries, never code (line 145).
  - 12 (owner ideas + proposal): plane switching with modifier (Shift per 13 line 176) (lines 152-154); other planes dimmed; targeting by plane rules data (lines 157-159); open items: default zoom, modifier key, dim level, cluster size (line 163).
  - 13 (2026-12-10): build 66 not yet run (line 166). Conductor does MassDrift's job incl. reassigning dead worker shards; tick stays 75 ms (line 167). Workers keep only MassDrift job (line 168). Heat/power/abilities as a service, not worker job (line 169). Weather and radiation checked only on change (line 170). Money: no money during play; trading off-map at stations; destroyed ship drops cargo (line 171). Value holds 1 second for every tier, as setting (line 172). Shard size: copy MassDrift for now, superseded by 13m.1 (line 173). Standby: 1 warm spare worker (line 174). Collision on hold but code must support it; first test fighters hit dropship (line 175). Zoom: default view wider than StarCraft, players can zoom in; plane modifier Shift (line 176). Transition plane: dive bombers and strike craft drop in and lose energy faster; big ground ships; ships above a set size always visible (lines 177-180). Leash on by default; mission creator can allow off-leash roles later (line 181). Crew: dead crew stay dead unless respawn chamber (line 182). Weather model: latest (Band Lab bands) (line 183). Engine: no switch now (line 184). Open roster; no fixed seats; AI stand-ins join through admission (lines 185-188). Multi-ship boarding; docked ships linked to target until undock (lines 189-194).
  - 13b (2026-12-10): money tracked from the start in value services and hot log; orbit servicing may cost credits (lines 196).
  - 13c (2026-12-10): warm spare plus early warning: yes (line 199). Two-step hand-off fine as fallback; start with reassign-and-load (line 200). Friendly fire is a toggle (setting) (line 201). Artillery: yes, big feature (line 202). Camera modes: yes (line 203). Salvage: yes (line 204). Out of energy: ship crashes and turns to crystal (line 205). Bots simple: turn toward nearest target, shoot, rescan; connect through gateway (line 206). Descent/landing flow believed built from owner's drawing; check code (line 207). Maneuver modules yes (line 208). Weather and crystal items approved (line 209). Interior view: owner can zoom into own ship; walking and repair need crew or droid (line 210). Unmanned gunners as AI service via validators (line 211).
  - 13d (2026-12-10): first loop: contract posted in battle, accepted, drop in, complete, money transfers (lines 215-218). Contracts need money (line 214).
  - 13e (2026-12-10): dropship treated as Large in collision table for now (line 222). Empty crew station part does not work unless crew, AI or backup fills it (line 223). Leash turns ship back at edge; strictness is drop-down option (line 224). Money spendable anywhere, any time; buy/sell at stations (line 225). Contract board: everyone sees, filterable, nearby priority (line 226). Health model: hull is health; shield powered by energy (lines 228). Transition plane: mix of everything near surface, drains atmosphere ships fast (line 229). Crystal formation: anything touching surface turns to crystal incl. wrecks; storms cause crystal rain (line 230). Friendly fire toggle, may be set per weapon (line 231).
  - 13f (2026-12-10, Claude proposal): radiation wheel per planetary plan: own 100%, neighbours 33% worse, opposite 66% worse; opposite types not neutral (line 257). (Labelled as owner radiation wheel decision.)
  - 13g (2026-12-10): crew only on Medium (frigate) and larger; every ship can have AI modules (line 260). Fixed terms: contract, mission, fleet action, mission ring, area of operations, tether=leash, landing ring (lines 262-267). Energy: one pool in batteries refilled by reactors; empty shield alone does not crash; empty energy crashes (line 268). Shield covers underside; live ships with energy do not crystallise (line 269). Radiation effect on core: neighbour 33%, opposite 66% (line 270). Contracts read history after the fact (line 271). Money unit: the Amann (line 272). Delivery point is an area (line 273). Several players may deliver if contract allows (line 274). Posting from anywhere; every contract has deadline (line 275). Size names: Fighter, Corvette, Frigate, Destroyer, Cruiser, Battleship, Carrier, Dreadnought (Titan); dropship Frigate, Cruiser size in collision table for now (line 276).
  - 13h (2026-12-10): steering: pilot steers if ship has pilot; standing order = last order (line 280). Missions created by high-leadership players (line 281). COP name for contract area; "Zone" only for radiation (line 282). Ground ships on Ground plane, overriding 13 (line 283). Two shields: damage shield and crystal shield (line 284). Transition plane worst radiation, default -33% (line 285). Air ships biggest penalty in Transition (line 286). Weather does not run out; Band Lab replenishes (line 287). Contract defaults: first loop Defend; full upfront payment; one taker; real-time deadline; automatic payout if no approval in set time (line 288).
  - 13i (2026-12-11): drop flow with orbital window and ETA (line 291). Gateways control population (in-game drop gates later defined in 13r) (line 292). Orbit: menus only for now (line 293). Building ships only in orbit (line 294). Open roster, no closed lobby (line 295). Weather: one planetary simulation, not three tiers (line 296).
  - 13j (2026-12-11, "use your suggestions"): contract pay: service judges completion; poster approval window else automatic; taker balance credited at once; extraction settles cargo only (line 299). Enemies: poster-marked hostile in COP plus test bots (line 300). Defend target named ship or crystal claim (line 301). Two times: accept by and hold for (line 302). First-loop defaults: Defend; accept within 10 min; hold 5 min; approval 2 min; full refund on failure; one taker (line 303). No rejection in first loop; later dispute to tribunal (line 304). Flow: accept, globe focuses, landing point, Drop (line 305). Smaller fixes incl. Corvette has pilot; starting kit includes dropship (line 306).
  - 13k (2026-12-11): garage fit leaves battle tick; stats frozen at launch; crew XP in crew service (line 309). Health model approved: hull + damage shield + crystal shield + energy pool (line 310). Part damage by damage service, narrowed by 13o (line 311). Planes approved (Air, Transition, Ground); players toggle views (line 312). Missile lock mini-game moves to own service (line 313). Unused files deleted: circular/round.js and circular/cargo-service.js (line 314).
  - 13l (2026-12-11): crash wait 3 ticks (line 317). After crash: snap (line 318). Move-back 150 ticks and 1 minute up; spare keeps shards: yes (line 319). Shard map in JetStream KV (line 320). Map version in tick-start message: yes (line 321). Single-ship moves: not for now; whole shards only (superseded in part by 13m.1) (line 322). Planned moves load from recovery stream: yes (line 323). Worker health watcher as its own service with levels green/yellow/orange/red; all thresholds settings (line 324).
  - 13m (2026-12-11): small slots, count default a few thousand; moving a slot is the hand-off unit; heavy slot moves alone (line 327). Item 2 superseded (line 328). Item 3 superseded by 13o (line 329). Scale proof steps 100, 250, 500, 1000, 4000, 12000 as setting; owner runs long ones (line 330). Scenario walkthrough review requested (line 331).
  - 13n (2026-12-11): stream partitions follow MassDrift: one stream each, per-slot/shard subjects, partition setting default 1 (line 334). Every service type behind a queue and reporting health; miss 1 tick stays queued; miss 2nd tick hands work out; restart/replacement; cascade limits; all thresholds settings (lines 335-343). Scale test ladder 5 to 12,000; three modes static, scripted, simple bots (line 344).
  - 13o (2026-12-11): journal is the log of everything; three stores: recovery stream, hot log, journal (lines 347). Tick number is game clock; off-tick services stamp latest tick (line 348). Last good tick definition and use (line 349). Value ids from item life, not tick (line 350). Item provenance: every item records who made, bought, sold, looted, stole (line 351). Interior damage only on breach (line 352). Tick gating corrected to MassDrift: workers, collision, visibility only (line 353). Docked ships stay on own workers; attached by host pose; needs small attach rule (owner-approved, CR 10) (line 354). No pause in MMO (line 355).
  - 13p (2026-12-11): 1000/75 ticks per second; tick length stays a setting (line 358). Workers keep combat job: movement, firing, cooldowns, ammo, projectiles, hit claims, hull/shield/energy/armour, breach (line 359). Slower work via helper services as change packets; apply in fixed order; no central collector (lines 360-364). Journal not the feed for simulation (line 365). Collision and visibility per MassDrift (line 366). Item provenance designed per MASTER_GAME_BIBLE_R13 section 17 item 5 (line 367). Ammo: worker keeps ship ammo count; no separate ammo service; helpers change ammo only via change packets for slow events (line 368). Item history visibility depends on skill/tech; appraisal service paid (line 369). Validator fire pre-check is configurable list; owning worker re-checks (line 370).
  - 13q (2026-12-11): all remaining suggested answers in EGM_SCENARIO_WALKTHROUGH D1.1-D7.6 and recommended fixes in EGM_SCALABILITY_REVIEW accepted, except where 13m-13p decided otherwise (line 373). Specific: combat history service = journal (line 374); tick gating = workers, collision, visibility (line 375); docked ships to host worker: no (line 376); no planet-wide pause (line 377); stream partitions single (line 378); shards many small slots (line 379).
  - 13r (2026-12-11): standby conductor: yes; supervisor restarts or promotes standby; resumes from last good tick (line 382). "Gateways control population" means in-game drop gates, not network gateways; extra gate opens; settings (line 383). "Everything swappable": parts inside ships and ships within slots/shards/workers; NATS stays the bus (line 384). Lease-based collision and visibility work: yes (line 385). Orphaned shard: coordinator flags and starts new worker; no new conductor job (line 386). Slots not pre-allocated; scale-up when worker nears headroom (line 387). Recovery data: one recovery stream, last 8 slices per worker, per-slot subject labels (line 388).
- Open proposals: 13l item 1-2 and 13d-13f contracts fully settled; still open: crystal shield destroyed outcome (line 284); Titan-size tier "to decide" (line 179); collision "?" cells in table (lines 127-130); value of wreck and orbit (line 291); friendly fire "real game has it on" (line 231, owner noted); default zoom, modifier key, dim level, cluster size (line 163); "Interior combat as own world", report-back rules, interior numbers "owner picks defaults" (lines 76-85); scanner warning and line-of-sight (not in this file).

## `docs/code_review/part_K.md` (2026-12-11; status: current (dated 2026-12-11, read-only review); its verdicts assume the design of 2026-12-10/11 and must be re-checked aft)
- Decisions:
  - None stated as an owner decision. Rules cited from CORE_RULES.md are referenced as the test (rule 3, 4, 5, 6, 12, 13, 14, 15 as cited in lines 10, 32, 34, 37, 51, 71, 139 of the related tables). Rule 6 (inputs come from the inputs store, not a conductor pending queue) is cited at line 32; rule 14 (no hard-coding; content from data) at lines 19, 71, 198.
- Open proposals: whether the lock mini-game stays in the worker (line 201a, to raise with the owner); whether the sim stays single-plane or planes become a worker field (line 201b); single energy pool vs glossary damage shield, crystal shield and reactor model, which "needs an owner decision" (line 201c); part damage from garage parts instead of class-row weak points (line 201d); whether the beat mode is dropped (line 23 "DROP", not in design, reviewer's view).

## `docs/code_review/part_L.md` (2026-12-11; status: current (dated 2026-12-11, judged against current CORE_RULES; findings are a review, not a ruling))
- Decisions:
  - Line 118: owner chose an open roster (work order 13i), replacing the closed ready-up lobby (the reviewer cites this as an owner decision).
- Open proposals:
  - Lines 292: items for the owner: rename `circular/coordinator.js` to avoid confusion with the MassDrift coordinator; the `ctl` subject open to every player through the gateway; gateway `route()` rewrites commands in code, conflicting with rules 4, 6 and 14 (awaiting owner).
  - Lines 282-290: recommendation not to adapt the server core as a whole; suggested build order (a)-(h) (proposal, not approved).

## `docs/code_review/part_M.md` (2026-12-11 (reviewer pass, stated in L3); status: current as a 2026-12-11 code snapshot; it names several design claims as refuted (100% encase, global window clock, time)
- Decisions:
  - L60 (and L252, L279): Crew XP must come from accepted commands, not a 16-tick timer; the doc cites an owner rule dated 2026-12-07 (memory note) and says the current timer contradicts it
  - L4, L11 (reference only): CORE_RULES.md and the hot-log proposal are the checklist; no new owner decision is stated in this file
- Open proposals: L273 "Do first" list and L281 (AMANN_SETTLE=point conflict with "counts only once saved") are reviewer recommendations awaiting owner review; hot-log design is "waiting for the owner" (L272)

## `docs/code_review/part_N.md` (2026-12-11; status: current (dated 2026-12-11); a review, not a decision record. Its "Items for the owner" are open.)
- Decisions:
  - Review tests (R-A client only draws what the server sends; R-B content from data libraries; R-C nothing hard-coded, rule 14; R-D 60 fps first) are stated as the test used (line 6). These are the reviewer's rule set, referring to CORE_RULES.md and the design; not new owner rulings.
  - Cites WORK_ORDER 13i as the design: "open roster, no closed Circular Drop lobby" (line 110). Cited design rule, not a new decision here.
  - Cites rule 16 (performance) at line 178 and the design 13i flow (contract focus, ETA, click landing, camera through gateway) as not started (line 263).
- Open proposals (awaiting the owner, listed in the doc as "Items for the owner"):
  - Decide whether `?classic`, `?oldhud`, `?oldmenu` stay (line 262).
  - Money unit shown is "credits" / "CR"; the rundown unit is the Amann (line 264).
  - Server tick in the client sim is 30 Hz while the design says 75 ms (line 265), to be confirmed.
  - Delete list (beat, fleet battle, carrier build, tutorial, title and garage, R13/R14/R15 pages, old HUD and menu) is a recommendation (line 258), not an approved decision.

## `docs/code_review/part_O.md` (2026-12-11; status: source material; reviewer verdicts, not owner rulings (the reviewed code is the prototypes copy; the file cites CORE_RUL)
- Decisions:
  - none
- Open proposals (awaiting owner, per the file):
  - Section 6 "Order of work" items 1 and 2 (Radiation service; moving Layout.fit/operations out of sortie.js) touch worker behaviour and need the owner's decision first (rules 8-10, CORE_RULES.md). Referenced, not decided here.
  - Section 2.1 and section 5: "Radiation wheel 100/67/34" is refuted in code; the rule itself is an owner design number from the rundown and is not settled here.

## `docs/design/MULTIPLANE_COMBAT_2026-12-10.md` (2026-12-10; status: current as a design discussion; the doc itself says it is not implementation authorization and that implementation waits)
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

## `docs/egm_review_stations_2026-12-07/comprehension_report.md` (2026-12-07; status: historical (review of a 2026-12-07 design text; the design it reviews is a pre-build proposal))
- Decisions: none
- Open proposals: none

## `docs/egm_review_stations_2026-12-07/critic_report.md` (2026-12-07; status: historical review of a 2026-12-07 draft; findings may have been addressed since, not confirmed here.)
- Decisions: none (no owner decisions stated in this file; it refers to the "owner's questions" only as the origin of sections 10-12, line 90).
- Open proposals: findings D-B1 to D-B4, D-M1 to D-M7 and S-series blockers are listed as review findings awaiting revision of the stations design (lines 10-82); none are owner decisions.

## `docs/egm_review_stations_2026-12-07/intermediate_zoom_out_report.md` (2026-12-07 (stage 8 review of STATIONS_IN_BATTLE_DESIGN_2026-12-07.md; no explicit date line in file); status: current for its date; it is a review, its findings still need the owner's confirmation (line 65).)
- Decisions:
  - Line 57: "the owner has decided the HARD RULE and the skills rule; the rest is direction" (reviewer's statement of which items are owner-decided).
  - Line 38 (reviewer recommendation, NOT an owner decision): keep only "nothing hardcodes the worker count" from the HARD RULE; no worker-placement mechanism until a second world exists.
  - Line 39: Skills rule to move to section 7 or its own decision (reviewer recommendation).
  - Line 61-65 (main-session note, needs owner confirmation): on 2026-12-07 the owner said boarding can have its own world; the 2026-11-30 decision says not before measurements show a need. Proposed sequence Phase 1 (interior in combat worker) then Phase 2 (boarding world split on measured need). Not confirmed by owner.

## `docs/egm_review_stations_2026-12-07/zoom_out_report.md` (2026-12-07 (target STATIONS_IN_BATTLE_DESIGN_2026-12-07); status: source material; the file's own fact-check says the reviewer saw an older copy and that the current game tree is newer.)
- Decisions:
  - none
- Note: it cites an earlier decision (INTERIOR_DAMAGE_REPAIR_AND_VISIBILITY_2026-11-30.md section 8, interior stays in ship's worker, separate interior worker only if measured need) that is not restated in this file; that prior decision is not verified here.

## `docs/handoffs_uploaded/Amann_Assault_Engineering_Handoff_2026-12-07.md` (2026-12-07; status: current - latest handoff; all architecture items are proposals, not implemented.)
- Decisions:
  - Owner requirement: modularity and scalability; placement on core, process or machine must be configurable, not embedded in subsystem logic (line 5)
  - Author-set, not owner-attributed: preserve gameplay, ownership and recovery semantics; no single unmeasured rewrite (line 5)
  - Author-set: critical validation, proposal durability, commit decision and economy guarantees stay on the authoritative barrier until a tested replacement is proven equivalent (line 67)
  - Author-set: no speculative authority deployed without owner approval and tests (line 85)
  - Author-set: create a new branch/build only after the owner authorizes code changes (line 93)
  - Author-set: instrument P0 in a separate build with CHANGELOG and DECISIONS entries (line 95)
  - Author-set: P3 is a later proposal, not authorization to rewrite gameplay or introduce adaptive ownership now (line 97)
- Handoff next steps:
  - P0 (lines 71-75): trace-off baseline first; nested validation and journal timing split; trace correlation and per-listener queue instrumentation; loopback NATS benchmark
  - P1 (lines 78-80): restoration constructor avoiding 2,048 temporary projectile slots per tick; profile manifest generation; regression and fault-injection tests
  - P2 (lines 83-85): validator interface; persistence interface with single ordered writer; separate archival and shadow validation from critical path
  - P3 (lines 88-90): versioned shard assignments replacing two-shard assumptions; adaptive interaction sharding; 8/32/128/512/1000+ ship tests
  - Acceptance gates (lines 94-97): run actual V3.1 trace on a disposable session; compare local and distributed modes; target p95 below 75 ms without claiming improvement before test
  - Immediate next action (line 99): hand the document and archives to the implementer and ask for P0 instrumentation, a small trace run and a nested timing report, not a wholesale redesign

## `docs/handoffs_uploaded/README.md` (2026-12-11 (added date); status: current)
- Decisions: none
- Handoff next steps: n/a (not a handoff)

## `docs/handoffs_uploaded/archive_2026-11-29/02_Reference_Documents/Amann-Orbital-Persistence-Review.md` (none (evidence from Nov 27 source and a Windows playtest save); status: historical / source material - explicitly a preliminary review; proposals not implemented (line 7).)
- Decisions: none
- Open proposals: lines 7-32 (timestamp/identity contract, concurrent sales, ship switching during ascent, zero surface players, refit, MMO vs Circular Drop scope, weather/window/destination, mercenary orders, shared history privacy, first integration gate). Reviewer proposals, not marked as awaiting the owner, so not listed as decisions.
- Handoff next steps: n/a (not a handoff)

## `docs/handoffs_uploaded/archive_2026-11-29/02_Reference_Documents/Amann_Assault_Bible_Addendum_2026-11-28_History.md` (2026-11-28; status: current - parked; line 98 says no code changes are requested at this stage.)
- Decisions:
  - Owner-approved investigation direction; implementation deferred; not authorization to change live simulation or remove durability (line 5)
  - Owner requirement: preserve complete recorded simulation history and attempted inputs, including rejected commands; do not equate compact summaries with complete recordings (line 12)
  - Owner requirement: delete only redundant temporary data after durable verification; keep provenance, ownership, cargo, credits, transactions protected (line 13)
  - Owner requirement: investigate worker-local recordings, deferred compilation and lossless encodings; experimental services modular, independently controlled, off by default (line 14)
  - Owner requirement: world services and outstanding economic work continue with zero players; no player-count-based deletion or session wipe (line 15)
  - Owner: implementation and client-assisted processing deferred until the owner returns to the topic (lines 9, 16)
  - Owner-approved direction: modular recording investigation, lossless history and attempted-input preservation, deferred compiler, permanent results, no gameplay rewrite (line 96)
  - Owner: topic is parked; no code changes requested at this stage (line 98)
  - Author-set, not owner-attributed: input audit is a permanent design requirement (lines 76-78); no automatic lossy retention approved (line 74); feature flags off by default (line 92)
- Open proposals (awaiting owner, line 96, explicitly unapproved defaults): segment size/time, checkpoint intervals, codec, replication topology, resource thresholds, replay format, retention/privacy policy, client job interface details
- Handoff next steps: n/a (not a handoff). Next time the topic resumes (line 98): run the read-only offline benchmark on the existing session fixture first.

## `docs/handoffs_uploaded/archive_2026-11-29/02_Reference_Documents/Hotfix_Docs/HOTFIX_TEST_RESULTS.txt` (none (hotfix of 2026-11-29 per READ_FIRST_HOTFIX.txt); status: historical - local Linux test run; the hotfix notes say Windows and browser-to-server retests were outstanding.)
- Decisions: none
- Handoff next steps: n/a (not a handoff)

## `docs/handoffs_uploaded/archive_2026-11-29/02_Reference_Documents/Hotfix_Docs/READ_FIRST_HOTFIX.txt` (2026-11-29; status: historical - Nov 29 hotfix; the live browser retest (including redeploy failure) was outstanding at the time.)
- Decisions:
  - Author-set, not owner-attributed: do not delete the world, coordinator.sqlite or its WAL/SHM (lines 2, 11)
  - Author-set: stop play before free space reaches the 2 GiB guard (line 11)
  - Author-set: lossless proposal storage and idle-world scheduling need a separate verified change; no new effects or dynamic workers before performance verification (line 11)
- Handoff next steps: n/a (not a handoff). Outstanding per line 9: browser-to-server live retest including the reported redeploy failure; Windows measurement.

## `docs/handoffs_uploaded/archive_2026-11-29/02_Reference_Documents/Plan Amann Assault Review.txt` (none; status: current - setup instructions; the file name does not match its content.)
- Decisions: none
- Handoff next steps: n/a (not a handoff)

## `docs/handoffs_uploaded/archive_2026-11-29/04_History_Evidence/Pasted text.txt` (none (Nov 28 diagnostic session per the addendum); status: source material - pasted copy; the Nov 28 addendum and Implementation_Plan say the installed tool must not be assumed id)
- Decisions: none
- Handoff next steps: n/a (not a handoff)

## `docs/handoffs_uploaded/archive_2026-11-29/06_Next_Agent/00_START_HERE.md` (2026-11-29; status: partly superseded - its priorities and "latest playtest" state predate the Nov 29 hotfix retest and the Dec 7 engineerin)
- Decisions:
  - Owner: modularity is the owner's highest architectural priority (line 4)
  - Owner: "Owner uses same browser profile/URL; do not clear local storage" (line 7)
  - Author-set, not owner-attributed: "do not build a new game"; preserve R15 GPU renderer, NATS BUS, two active simulation workers, APPLY/CALCULATE barriers (lines 3-4)
  - Author-set: AI off by default in MMO; update CHANGELOG.md and DECISIONS.md per change; quick tests under 2 min (line 4)
  - Author-set: do not delete databases or WAL/SHM (line 14)
  - Author-set: no new gameplay, launch FX or dynamic worker activation until stability (line 17)
- Handoff next steps: Read Implementation_Plan.md and Playback_Decision_History.md first (line 3). Apply the hotfix only to a test copy and preserve originals (line 7). Owner must provide a consistent stopped copy of the coordinator DB with companion DBs and WAL/SHM, protecting tokens (line 14). Immediate priorities (line 17): restore telemetry, matched baselines, lossless proposal benchmark, verified non-destructive migration, reduce synchronous I/O, worker-local history experiment, crash/zero-player/concurrent settlement certification, safe supervisor. Unverified: older 2026-11-28 master ZIP, live 2.4 GB DB, verbatim Nov 28 chat (line 20).

## `docs/handoffs_uploaded/archive_2026-11-29/06_Next_Agent/EGM_2026-11-29.md` (2026-11-29; status: historical - Nov 29 synthesis; the Dec 7 handoff supersedes its performance figures and priorities.)
- Decisions: none (owner decisions are not stated; lines 4 and 15 "keep 2 workers / no rewrite" and line 19 "do not re-open settled gameplay decisions" are reviewer recommendations)
- Handoff next steps: n/a (not a handoff)

## `docs/handoffs_uploaded/archive_2026-11-29/06_Next_Agent/Implementation_Plan.md` (none (lives in the 2026-11-29 archive); status: partly superseded - the Nov 29 hotfix has since been applied to a test copy and the Dec 7 handoff sets a later P0-P3 ord)
- Decisions:
  - Owner: asks for stabilization, not a new game (line 1)
  - Recorded game decision (deferred backlog, line 31, undated): seven tabs Home, Hangar, Market, Manifest, Contracts, Fleet, Descent; rust planet radiation behind pages
  - Recorded game decision (line 31): four immiscible radiation types, efficiency 100% matched, adjacent -33%, opposite -66%; artificial field halves wrong-radiation penalty (numerical reconciliation outstanding)
  - Recorded game decision (line 31): Circular Drop on planet, ready gate in initial lobby, Rook one possessed ship at a time, authorized rear docking, dropship total 10 energy/s
  - Recorded game decision (line 31): dynamic workers and NATS topology viewer deferred
  - Doc rule (line 31): newest explicit owner decision wins only on the matching topic
  - Author-set, not owner-attributed: target 75 ms tick is a target, not a guarantee (line 27); never claim live DB migration until owner tests actual data (line 13)
- Handoff next steps: Step 0 freeze and reproduce (line 3-4). Step 1 restore observation: perf pages, routes, all process metrics (line 7). Step 2 offline codec comparison (line 9-10). Step 3 lossless proposal storage and migration (line 12-13). Step 4 reduce durable critical path (line 15-16). Step 5 worker-local history experiment, off by default (line 18-19). Step 6 ops and gameplay certification: stale lock handling, Windows launcher test, browser direct Descent, bay authorization, UI removals, dashboard links (line 21-22). Acceptance gates at lines 25-28 (not yet verified).

## `docs/handoffs_uploaded/archive_2026-11-29/06_Next_Agent/Playback_Decision_History.md` (2026-11-28 to 2026-11-29 (times UTC per the doc); status: current - reconstructed digest; the Nov 28 Bible addendum records the same direction and parks the topic (addendum line )
- Decisions:
  - 2026-11-28 19:35 (line 4): owner PROPOSED deterministic playback from tick plus changed actions/events; determinism must be tested, not assumed (proposal, not accepted decision)
  - 19:42 (line 5): owner accepted a low-priority legacy recorder; deferred compression on server storage; server-first; client processing only if safe, anonymous public data
  - 21:58 (line 6): each worker retains independent history/checkpoints; master history may link separate streams instead of a merged physical file
  - 22:11 (line 7): history recording happens after conductor approval; records go to history workers; conductor not burdened with archive processing; incomplete/aborted attempts preserved distinctly; durable recovery before approval as needed
  - 23:44 (line 8): attempted input, including rejected input, must be retained to spot hacks/automation; gateway ingress before validation; reconciled counts
  - 2026-11-28 23:57 and 2026-11-29 00:04 (line 9): accepted worker-local recording, deferred compilation, complete recorded simulation information, timestamps/causal order, provenance/economic records; deletion only of verified redundant copies; client assistance deferred and untrusted
- Open proposals: none marked as awaiting owner
- Handoff next steps: n/a (not a handoff)

## `docs/handoffs_uploaded/monitor_v3_1/README.txt` (none (refers to the Dec 7 Build 55 recording); status: current - tool readme for V3.1; line 10 states no live Build 55 NATS trace was verified.)
- Decisions: none
- Handoff next steps: n/a (not a handoff)

## `docs/notes/CLAUDE_MEMORY_NOTES_2026-12-09.md` (2026-12-09 (copy; entries dated 2026-11-29 to 2026-12-08); status: partly superseded (the 2026-12-08 entry supersedes the 2026-11-29 and 2026-12-07 restore-window rules, as the file itsel)
- Decisions:
  - Line 6: Ask the owner before running anything (tests, browser checks, simulations, profiling) expected to take over 5 minutes (owner, 2026-12-05).
  - Line 8: Conductor does one job (start ticks, collect acks); put new work in other services (owner, 2026-12-09).
  - Line 10: Modular and scalable is a hard rule; no "exactly 2" workers, no fixed core, process or machine; no shard 0/1 literals (owner, 2026-12-07).
  - Line 12: Subagent standing orders: small edits direct; Haiku for search and reads, Sonnet for implementation, Opus for architecture; escalate on repeated test failure; subagents do not push, delete or migrate (owner, 2026-12-07).
  - Line 16: Restore is crash recovery only, a rolling window of recent frames, not an archive (owner, 2026-11-29 onward). Superseded in part by line 20.
  - Line 17: Game-state log is deterministic history (start positions plus each validated action); rejected inputs go to a separate anti-cheat log (owner, 2026-11-29 onward).
  - Line 18: Durability rule: full disk commit for value (cargo, credits, receipts, parts, custody, ownership) and the game-state log; recovery data does not commit per tick; anti-cheat log batched off the tick.
  - Line 19: 2026-12-07: restore data need not be real time (5-10 s old is fine); per-tick durability moves out of the conductor; ledger covers inventory, crystals, crystallized parts and surface items; replay logs every tick's inputs.
  - Line 20: 2026-12-08 (MassDrift alignment, supersedes the 1-per-second/keep-5 rule): recovery slice every tick, keep last 8 per worker; on worker death move only its shards; virtual shards as a setting; JetStream on; tick stays 75 ms; no collision pods; build visibility pods; new performance screens link with existing ones.
  - Line 21: Never delete the owner's old database.
  - Line 23: Mini MMO master build 3 pinned as the workable baseline (owner, 2026-11-29; owner-measured figures are in the same line).
  - Line 25: Crew and interiors parked 2026-12-03, resumed 2026-12-07 as build 39 (recorded state; unresolved items listed in the line).
  - Line 27: Crew skills last one mission and grow from commands given at the station's terminal, not time held (owner, 2026-12-07); replace the +16 XP timer.
- Open proposals (awaiting owner): line 25 lists open items: walking during battle, crew count visible, crew's own fleet while crewing, crew death location.

## `docs/review_pending_work_2026-12-07/comprehension_report.md` (2026-12-07 (target PENDING_WORK_2026-12-07.md); status: source material; review of a target document, no decisions.)
- Decisions:
  - none

## `docs/review_pending_work_2026-12-07/consolidated_review_report.md` (2026-12-07; status: partly superseded. The owner has since answered Q4 (arena weather reading, PENDING_WORK line 134) and Q5 (Security and H)
- Decisions:
  - none. The file lists owner questions Q1 to Q5 (lines 21-27) as unanswered. It records reviewer choices (for example rejecting feature-spec sections, lines 103-112), which are not owner decisions.
- Open proposals (awaiting the owner):
  - Lines 23-27: owner questions Q1 (solo pilot and several stations at once), Q2 (starter GRAYZER counts as medium, exempt or stations placed), Q3 (4 times the area or length), Q4 (arena meaning of "Are a?"), Q5 (Security and Hangar station parts or existing part)
  - Lines 32-95: T1 to T16 blocker, major fixes to the pending-work doc
  - Line 108: weather tied to the I1 input log dropped (reviewer choice)

## `docs/review_pending_work_2026-12-07/critic_report.md` (2026-12-07; status: partly superseded. Several findings (D1 missing station parts, D8 size scale, D13 weather order) have been addressed in )
- Decisions:
  - none. The file's findings cite owner sources (for example the owner's "two autonomous cannons" scenario in the weather plan section 8, line 19) but they are quoted context, not new rulings.
- Open proposals (awaiting the owner, as raised by the reviewers):
  - D2 (line 20): decide with the owner whether starter hulls are exempt from stations or come with stations already placed
  - D8 (line 30): confirm area or length for "4 times bigger"; migration or new worlds only
  - D11 (line 35): whether movement orders and waypoints count as remote steering
  - D6 (line 26): lease expiry rules, with a fallback to owner menu control
  - D9 (line 31): exact medium threshold, listing which hulls fall on each side

## `docs/review_pending_work_2026-12-07/implementation_readiness_report.md` (2026-12-07 (target PENDING_WORK_2026-12-07.md DetailedRange); status: source material; reviewer findings, not owner decisions.)
- Decisions:
  - none
- Open proposals (awaiting owner, per the file):
  - IR18: steps 6 and 8 of the pending-work plan are waiting on the owner and should move to a "blocked on owner" list.
  - IR4: crew seat kind and C2 (refactor) need scheduling or the first crew test limited to same-team crew (owner choice implied).

## `docs/review_pending_work_2026-12-07/intermediate_zoom_out_report.md` (2026-12-07; status: historical (review of 2026-12-07 pending work; its owner questions are still open as far as this file shows))
- Decisions: none (the report only recommends; it records no owner answer)
- Open proposals:
  - Line 23: reject the three-level station model (C1) unless offered as an answer to owner question E1 (recommendation).
  - Lines 52-58 (E1): owner questions: can a solo owner pilot and operate N stations at once; are starter hulls exempt from module switch-off or do they ship with stations placed; does "4 times" mean area or length (A4); and the arena weather reading (G2/F1). Net four owner questions (awaiting owner).
  - Line 24: shrink lease expiry to one rule (release on disconnect or death) until a playtest shows need (recommendation).

## `docs/review_pending_work_2026-12-07/zoom_out_report.md` (2026-12-07 (folder name; review of PENDING_WORK_2026-12-07.md); status: historical (a review of the 2026-12-07 pending-work plan; it cites code line numbers and decision numbers from that date)
- Decisions:
  - none. The report refers to "decision 2" and "decision 4" of PENDING_WORK_2026-12-07.md (lines 17, 50) and to an owner rule on solo operation, but it restates none as an owner ruling; it says the solo-operation reading must be confirmed by the owner (Z1).
- Open proposals (awaiting owner):
  - Z1 / C1: confirm the solo-operation reading (one station at a time while piloting) as a reading of decision 2.
  - Z4 (line 34): ask the owner whether "4 times bigger" means area or length (area 5x now; length would be 16x in area).
  - Z5 / C5 (line 38): decide whether crew tests are same-team only, deferring cross-team crewing (C2).
  - Z8 (line 50): standing orders default for small ships (firing rules only) versus decision 4.
  - C2 (line 89): treat arena weather as a durable input per weather step.
  - C3 (line 97): record the walking position check in the command.
  - C4 (line 104): lease expiry and fallback window.

## `docs/sweep/part_A.md` (none in filename; entries dated 2026-12-07 to 2026-12-10 and owner dates 12-08 to 12-10 inside; status: historical snapshot (about 2026-12-09 to 12-10); many rows are marked SUPERSEDED by WO 13 owner answers)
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

## `docs/sweep/part_B.md` (none in file (entries dated 2026-11-29 to 2026-12-09); status: partly superseded (its own rows mark items SUPERSEDED; HANDOFF_2026-12-09 says the backlog must be re-swept and merged, )
- Decisions:
  - Line 11: "A station makes a part better, never makes it work" rule is SUPERSEDED by owner decision 1 (2026-12-07).
  - Line 12: Owner decision 1: small ships have no stations (marked MISSING here, not in TODO).
  - Line 33: Medium-ship size step is 4x area, was 5x (task A4); the owner's "4 times bigger" wording is open (see zoom_out_report Z4).
  - Line 34: Owner decision 5: ships may be any shape, not only circular (marked MISSING).
  - Line 35: Owner decision 3: pilot steers by click, click-and-hold, or controller.
  - Line 36: Owner decision 4: small ships have remote steering only; their AI only shoots.
  - Line 37: Owner decision 4: planet disrupts advanced AI; standing orders stay simple rules.
  - Line 38: Owner decision 6: walking during battle must work.
  - Line 39: Owner decision 7: crew goes in now, not after the polish list.
  - Line 43: Owner decision 11: front danger (damage, fuel drain, scrambled instruments).
  - Line 44: Battle weather: whole arena takes landing-site weather; owner confirmed 2026-12-07.
  - Line 60-61: Owner: L network bandwidth (fan-out) work and JSON/SSE baseline are shelved, do not do now (2026-12-07).
  - Line 115-117: Owner Q1 (restore point once a second, keep 5), Q3 (losing commands after the restore point is acceptable) and the recorder approach they answered are now SUPERSEDED.
  - Line 118: Owner Q4: ledger covers inventory, crystals, crystallized parts and planet items (marked SUPERSEDED by "no money in play" here).
  - Line 116: Owner answered Q2: replay as per-tick inputs plus a starting picture (tied to gate G5).
  - Line 156: Owner 2026-12-08 said no collision pods; the later answer holds it (SUPERSEDED).
  - Line 157: Owner answer 2026-12-08: recovery slices every tick, last 8 per worker.
  - Line 160: Owner answer 2026-12-08: JetStream on for NATS.
  - Line 161: Owner answer 2026-12-08: keep the 75 ms tick.
  - Line 165: Owner rule: new performance screens link up with existing ones.
  - Line 184: Owner 2026-12-08: R4 folded into M5 (ledger part becomes M5).
  - Line 202: Owner's "no money in play" answer (orbit servicing with credits is SUPERSEDED).
  - Line 215: Owner pinned master build 3 as the baseline on 2026-11-29.
  - Line 263: Owner rule replaces "conductor as fast as possible" (conductor does one job).
  - Line 283 / 286: Restore = rolling window and "restore data 5-10 s old" are SUPERSEDED by the 2026-12-08 answer (recovery slice every tick).
  - Line 277-297: Memory-note rules restated as standing rules (ask before runs over 5 minutes; subagent orders; conductor one job; modular rule; never delete the owner's old database, line 293; 75 ms tick kept).
  - Line 155: M7 visibility pods: "Owner: build later".
  - Line 262: Bots default yes (Q5).
- Open proposals (awaiting owner):
  - Line 52/53: H1-H3 and H5 items; line 54 H3 (which weather combination rains crystals) "owner decision required".
  - Line 64: J1 crew repair reach, costlier or impossible in the field: owner decision needed.
  - Line 89: owner verdict on 30 Hz weather smoothness.
  - Line 163: where inputs wait, per-shard subjects (decision 4): still open.
  - Line 166: clock mode two round trips per tick: needs decision (owner measured 9.3 ms vs 12.8 ms).
  - Line 180: value queue full drops value: needs owner review.
  - Line 252: stranded miner at ascent: owner decision Q8.
  - Line 254: gas vs radiation effects: owner decision Q6.
  - Line 266: "costs cheap" number: owner number needed.
  - Line 270: re-pin baseline (Q11): owner decision.
  - Line 124: accepted loss of unbanked gains from last 5-10 s (owner answered Q3 for commands only).

## `docs/sweep/part_D.md` (sources dated 2026-11-30 to 2026-12-10 (plan dates 2026-12-03, 2026-12-04; multiplane 2026-12-10; bible comparison 2026-12-09); status: partly superseded (sweep of sources dated up to 2026-12-10; its SUPERSEDED rows name the replacing sections))
- Decisions:
  - Line 13: planet diameter 1,000 miles, one unit one metre; owner confirmed 2026-12-05 (planetary plan section 18).
  - Line 131: planet size 1,000 miles across; decision 2026-12-05.
  - Line 49: landing ring fixed size for an empty ship; section 18 decision, built fixed (fuel does not change ring size, line 52).
  - Line 164: natural and wreck crystals stay untyped; owner decision, nothing to build.
  - Line 169: both gases drop; all six seams storm (drops decision, built in storms.js); this replaces the Victor's-crystal rule (line 161).
  - Line 176: absorbed pockets drop crystals; shelved by owner, 2026-12-03 (line 177 pocket consumption rule shelved with it).
  - Line 328: small shards of 5 to 10 pilots superseded; owner answer: dozens of shards (work order 13).
  - Line 364: low tick of 2 to 10 Hz superseded; owner answer: tick stays at 75 ms (work order 13).
- Open proposals (marked NEEDS INFO or owner-decision-needed in the table):
  - Line 15: tune a spot to hold radiation about 10 minutes (owner decision 2 open).
  - Line 36: red taken to be cinder (owner to confirm, planetary plan section 10 decision 3).
  - Line 141: does the battle arena take landing-site radiation and danger (owner question, section 20).
  - Lines 167-168, 182: crystal charge threshold options; rarity rule; ten named pair-events (spec never received).
  - Line 192: hive between Medium and Large (keep or make Large).
  - Line 217-219: crew pay for boarding; captured ship lockout; recapture window.
  - Line 254: whether huge hulls may land.
  - Lines 290-294: transition duration, energy limit, interception, projectile plane policy; plane-aware collision needs owner approval (rule 10).
  - Line 305: keep 75 ms tick (owner confirms tick).
  - Line 306: interior as independent ship-local worlds (owner answers).
  - Lines 358-359: hot-log ledger design and Postgres candidate pending owner sign-off.

## `docs/sweep/part_E.md` (none (sweep of docs dated 2026-11-30, 2026-12-07, 2026-11-29; sweep date not stated); status: partly superseded. Many rows are marked SUPERSEDED against later docs (for example "Owner moved interiors off workers", )
- Decisions:
  - Line 11 / 68 (SUPERSEDED rows): "Owner moved interiors off workers" (work order s13: workers keep only MassDrift job) - owner decision as cited by the sweep.
  - Line 34: "No spreading fires" DROPPED, marked "Owner decision".
  - Line 91: "Carrier counts as large; dropship and hauler stay medium" marked "Owner answer" (build 53).
  - Line 138: HARD RULE: no hardcoded worker count or placement (status PLANNED, settings rule, core rules).
  - Line 140: Boarding without walkers DROPPED ("Owner wants walkabout").
  - Line 180 (2026-12-07): skills earned from accepted commands, not holding time ("Owner rule 2026-12-07").
  - Line 254: Where crew go when they die: "dead stay dead unless respawn chamber" (owner answer per work order s13).
  - Line 124 / 183: Timer XP for crew skills SUPERSEDED by command-based skills rule (replacement is the owner rule at line 180).
  - Line 169-178 SHELVED: interior view in battle (build 67), packed resend protocol and per-turret reserved field shelved ("Not now").
  - Open (awaiting owner; NEEDS INFO or owner question open in the sweep): battle-scale weather (line 255); rule for holding a station while commanding a fleet (251); crew count visible in battle (252); crew with own fleet while crewing (253); scanner grades and schematics vs live view (61-62); scanner line of sight and target warning (319-320); shields and sensors as roles later and per-role start (166-168); penetration zone table, shield pierce matrix and repair tiers (76-78); sector count 8 or 16 (79); micromanagement levels 0-2 (51); who pays for droids, captured ship keeps droids, crew repair (54-56); barrel roll deflect vs invulnerability (354-355); heat level steps (367); power net negative and heat above cooling on Anvil and Needle (379-380); cloning station on small craft (381); sensitive part restart mode (382); tile size for larger hulls (383).

## `docs/sweep2/part_F.md` (source dated 2026-11-23; owner answers referenced dated 2026-11-22 to 2026-12-10 (13e-13h dated 2026-12-10 and win where newer); status: historical snapshot against the 2026-11-23 source; the file itself says 13e-13h (2026-12-10) win where newer; several CO)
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

## `docs/sweep2/part_H.md` (sources dated 2025-11-22 to 2026-12-10 (Game-bible owner rulings 2026-11-25; Target owner answers 25-26 Nov; work order 13e/13g 2026-12-10); the sweep itself is undated; status: partly superseded (sources of 2026-11-25/26 are older than rundown and WO 13e-13h dated 2026-12-10, which win; rows mark)
- Decisions:
  - Section 1, Game-bible (prior/Game-bible.md, owner rulings dated 2026-11-25 unless stated; line numbers below are part_H lines):
    - L16: Circular Drop is a team-configurable, closed-lobby first mission (vertical slice); the real game is one continuous shared planet with live drop-ins (GB opening paragraph).
    - L17: persistence by location: a drop at a new location finds new crystals; returning restores what was left there, including wreck crystals (owner, 25 Nov).
    - L18: standalone or test modes keep their assets isolated; only successful upper-atmosphere extraction moves ships and materials to orbit.
    - L19: extraction moves ships and materials to orbit (in rundown).
    - L20: if Contracts or Inventory is offline, surface combat carries on and affected extraction payouts wait for recovery.
    - L21: the same extraction ID retried pays out exactly once; the extraction manifest is recorded durably before acknowledgement (in rundown).
    - L22: a lookup failure never triggers the default contract; a pending lookup is not evidence of an entitlement.
    - L23: a live ship cannot be deployed twice; a standalone asset cannot enter orbital inventory.
    - L24: ruling 1: after the dropship leaves, the player may abandon remaining ships and return to orbit; another player may pick them up before abandonment.
    - L25: ruling 1: abandoning self-destructs the remaining ships and ends pickup eligibility; a player may self-destruct their own ships at any time.
    - L26: ruling 1: once a player leaves the surface, they cannot return to that sortie.
    - L27: ruling 1: market access (buy and sell) opens at dropship departure.
    - L28: ruling 2: an unpowered surface ship crashes into the planet and crystallises (in rundown).
    - L29: ruling 2: an unattended, powered ship slows to cruise and drifts (reconciled 25 Nov).
    - L30: ruling 7: on disconnect the ship flies to the edge of its sphere and turns around; any AI help runs server-side; autonomous shooting is parked (AI takeover, circling module and one-per-fleet AI limit are proposals).
    - L31: ruling 3: initial mining yields minerals, not crystals; a mining cone drains crystal health most at its centre (CONFLICT; rundown newer, rundown wins).
    - L32: ruling 3: a depleted crystal despawns.
    - L33: ruling 3: recoverable components return 50% of their material value; the denominator is the component's own material value (wreck-material rule).
    - L34: ruling 3: wrecks crystallise on impact (in rundown).
    - L35: ruling 4: the earlier universal salvage rule is superseded; Circular Drop features Rooks (every ship or every other ship); wreck claims immediate and independent of faction for capable ships, including under fire.
    - L36: ruling 4 detail: a salvage-capable ship may salvage any wreck at once, including under fire; one ship can fight and salvage in the same mission.
    - L37: ruling 5: Radiant Warfront is an earlier name for Amann Assault; Directional Front is a separate game.
    - L38: ruling 5: current control is one ship at a time; multi-ship selection kept as a later server-side option.
    - L40: ruling 6: ships and parts vary in size; larger ships carry larger parts; each hull has its own outline; ships must physically fit their hangars (small craft in small hangars in larger hulls; medium craft in medium bays in large hulls).
    - L42: on-planet fleet-building mode (owner, 25 Nov): each player starts with one miner, mines minerals on the surface and spends them there to build ships during the match, using a shipbuilding carrier (CONFLICT; rundown does not have it, rundown newer).
    - L43: the miner must dock inside the carrier to unload; only delivered minerals can build; each player has their own carrier, including in team play.
    - L44: win conditions: destroying the enemy carrier wins a 1v1 at once; in 2v2 both enemy carriers must be destroyed; after the first loss the owner may keep piloting, the second loss ends it.
    - L45: after the player's dropship departs, they can buy, sell and build in orbit while others keep playing on the surface (Circular Drop owner decision; in rundown).
    - L46: the next Circular Drop launches all participants together, only when everyone is ready; departure alone does not mean ready (Circular Drop owner decision).
    - L47: only cargo actually extracted on the departing dropship settles through Contracts; ships left on the surface stay in the match and run down their energy (dropship departure and trading).
    - L48: server-side contract terms decide who may receive extracted material (in rundown).
    - L49: salvage on the extraction manifest goes to Contracts first; with no applicable salvage contract, a default contract gives all recovered material to the extracting player; the original salvager may differ from the extractor.
    - L50: Circular Drop insertion: fleets arrive at once; touchdown makes dropships vulnerable; ships unload into the same battle; a dropship destroyed during unloading loses ships still aboard; released ships stay in the fight.
    - L51: deployment settings: "unrestricted sequential" and "timed" (first ship at once, then one every 60 s); the default is not chosen.
    - L52: simultaneous insertion describes fleet arrival only; it does not give every carried ship an immediate launch.
    - L53: players can extract individually; a dropship may leave surface ships behind (in rundown for individual extraction).
    - L56: persistent sortie: prepare ships, pick or create a mission, scan the rotating planet from orbit, commit to a destination, then continuous descent to that same live region (in rundown).
    - L57: on the surface the pilot picks combat, collection, salvage or extraction while damage, energy and radiation build up; the station settles materials and supports repair and refit (in rundown).
    - L58: a player may leave a valuable wreck to save a damaged ship.
    - L59: the owner rejected the simplified normal-descent presentation; a separate visual review is needed with owner art.
    - L61: friendly fire defaults off and can be enabled separately (Nov 25 default; SUPERSEDED by WO 13e, 10 Dec: friendly fire is a toggle for now, "the real game will have it on", may be set per weapon).
    - L62: IFF targeting and damage eligibility are separate rules.
    - L63: optional AI defaults off, including for empty crew stations.
    - L64: human crew need physical support, stations and life support, bought with build resources.
    - L65: carrier passengers may be vulnerable during transport.
    - L66: formation command is voluntary within a mission; pilots can accept contracts for results without handing over control.
    - L67: mission command, ship ownership, assigned stations and simulation authority are four separate things.
    - L68: independent mercenaries may take concurrent work under disclosure and conflict-approval terms (decision of 24 Nov).
    - L69: a reconnecting player may reclaim their existing ghost.
    - L70: joining a launched crew remotely as a new member is excluded; new arrivals use actual travel (CONFLICT; rundown 10 Dec says players join and leave at any time).
    - L71: durable command rank, reputation, payouts and journalism are later work (in rundown).
    - L72: radiation wheel: Cinder, Bloom, Brine, Halo (in rundown).
    - L73: layers: upper air, planetary battlefield and a radiation-submerged layer, with airborne support, anti-air and future cross-layer weapons (CONFLICT; rundown has three planes).
    - L74: anti-air and airborne support as a combat role.
    - L75: keep combat altitude separate from weather sampling and camera zoom.
    - L76: surface multiplayer and GPU rendering stay central; keep the established GPU combat presentation and existing controls (reconciled 25 Nov).
  - Section 2 (Future-feature-registry): no owner decision stated in its table rows beyond the Game-bible text it repeats (lines 1-21 of that file are counted under Game-bible).
  - Section 3, Target.md (owner answers dated 25-26 Nov, numbered as in Target.md):
    - L160: one shared planet at first; the real game has a continuous surface (answers 1-3).
    - L161: radiation is the primary limit on travel (answers 1-3).
    - L162: Circular Drop is the controlled vertical slice: set teams in the lobby, land participating players together, exclude outside entrants; drop-in rules apply outside (answers 4-5).
    - L163: consequences keep running while a location is empty: energy depletion, crashes, crystallisation (answers 6-8).
    - L164: certain weather interactions create crystals or game events (answers 6-8).
    - L165: orbit is a menu-based abstraction for now; locate and inspect the earlier orbital GUI before designing another (answers 6-8; CONFLICT with rundown, which is newer).
    - L166: the owner delegates service boundaries, the conductor role and worker ownership, using MassDrift as a reference (answers 9-13).
    - L168: keep a warm replacement worker ready; workers report impending instability (answers 14-16).
    - L169: on broker or service failure the owner prefers a pause with an error until recovery; pause dependent play and show connection status locally (answers 14-16).
    - L170: standalone carrier fleet mode supplies test assets; label them and isolate their inventory (answers 17-19).
    - L171: real-game ships arrive by descent; a ship gets a UID; ownership recorded at its surface location (answers 17-19).
    - L173: moving a ship or material to orbit requires physical extraction (answers 17-19 and 22-24).
    - L174: destruction puts hull, parts and cargo at risk; each component has a salvage chance; remaining material crystallises (answers 20-21; odds open).
    - L175: SUPERSEDED: players sell minerals for credits or keep them in orbital storage (answers 20-21); WO 13g (10 Dec): the money unit is the Amann, replacing "credits".
    - L176: finite, expandable orbital storage for minerals or cargo (answers 20-21).
    - L177: direct player-to-player trades are future work (answers 22-24).
    - L178: some parts may bind on installation, to preserve custom builds (answers 22-24).
    - L179: once a player leaves the sortie personally there is no return; there is no second active mode (answers 22-24).
    - L180: a dropship can extract a full load while its pilot stays planetside; the pilot fills another ship and requests a contracted pickup (answers 22-24).
    - L181: abandonment self-destructs the remaining ships; a player may instead stay until death or extraction (answers 22-24).
    - L182: a successful climb from the upper atmosphere into orbit is the only live-world export boundary for ships and materials; modes without evacuation export nothing (answers 22-24).
    - L183: menu access at dropship departure is separate from making a particular cargo spendable (answers 22-24).
    - L184: natural and wreck crystals use the same beam; wreck accounting counts construction value, surviving parts and cargo; an intact recovered item must not also count as crystal (answers 25-29).
    - L186: miners earn their own contributions per second; requests granted first come first served against remaining stock; a full hold stops mining (answers 25-29).
    - L187: field transfers: docking, a transfer module, and physical jettison and pickup (answers 30-32).
    - L188: a contracted pickup by B for A binds the covered cargo; otherwise B acquires cargo on handoff (answers 30-32).
    - L189: hull is the identity; the blueprint governs visuals, spatial fit, hits, power and salvage (answers 33-37).
    - L190: component condition affects performance by a percentage (in rundown).
    - L191: hangars account for loaded mass; nested carriers may carry ships inside them (in rundown for nesting).
    - L193: ship switching is instant; the previous ship continues on its last heading (answers 38-40; standing orders in rundown).
    - L194: base commands: set heading, retarget, dock, self-destruct, select weapon; more commands invited (answers 38-40).
    - L195: landing sites must be physically reachable (answers 41-44).
    - L196: descending ships are present in the live world; surface detection needs range, altitude and suitably oriented sensors or shared contacts (answers 41-44).
    - L197: preserve physical state across transitions; sensor contacts last only within valid coverage (answers 41-44).
    - L198: steer to avoid enemies or follow guidance rings; thrust to brake; rotate weapons toward threats (answers 45-48).
    - L199: multicrew can manage power, shields and guns (answers 45-48).
    - L200: no descent abort for now (answers 45-48).
    - L201: during ascent, reduce throttle and land gently to abort (answers 45-48).
    - L202: low-altitude dropship hops burn a lot of energy in high gravity; replacement energy must be delivered (answers 45-48).
    - L203: rescue requires a dock request, acceptance and open doors (answers 45-48).
    - L204: number keys switch between a boosting dropship and other ships during flight (answers 45-48).
    - L205: four radiation types create geographic separation; they change energy drain and weapon effectiveness; all ships in the same field get equipment-specific effects (answers 49-52).
    - L206: player-made permanent environmental changes are deferred (answers 49-52).
    - L207: weather service loss freezes its last state (answers 49-52; superseded by answer 28).
    - L208: direct visual detection works; submerged units deferred; IFF included; relays extend allied sensor sharing (answers 53-56).
    - L209: separate altitude layers with lower cross-layer data rates; the final interface design is delegated (answers 53-56).
    - L210: server authority; pending requests kept durably on the bus for recovery and catch-up (answers 57-61).
    - L211: pending payouts allow other play and use of settled funds, subject to one active session and confirmed departure (answers 57-61).
    - L212: after an authoritative server failure, pause affected play, restore the fallback, process outstanding accepted commands oldest first before resuming (answers 57-61).
    - L213: independent combat continues during a settlement-only outage (answers 57-61).
    - L214: the operator is the person running the server; viewer priorities (answers 62-64).
    - L215: rollback preserves all committed player transactions (answers 62-64).
    - L216: two reference sessions at original defaults; protect frame rate, motion, input latency and ship rendering; preserve existing designs and silhouettes (answers 65-68).
    - L217: Circular Drop must show landing, mining, fighting, mining again and launching ships (answers 65-68).
    - L218: failure-test order delegated; a candidate is adopted only when it shows modularity, performance or capability; the owner leads player experience and rules and wants direct bus visibility (answers 69-72).
    - L219: first implementation milestone is Circular Drop; architecture tests belong inside that milestone (answers 69-72).
    - L220: bus diagnostic view with Circular Drop, approved in answer 29 (message rate, queue age, failures, redeliveries, ship trace).
    - L228: radiation: same colour gives 100% base weapon effectiveness and 100% energy efficiency; adjacent 67% and 67%; opposite 34% and 34% (owner rulings, 25 Nov follow-up; in rundown).
    - L229: historical radiation cycle and multipliers 0.25 / 0.6 / 1.0 / 1.6 (superseded inside Target by the symmetric table).
    - L230: players can change their core's radiation type in orbit, for free; the ship-wide setting is kept; permanent identity and physical form open (owner rulings, answer 17).
    - L231: players may land during storms and see live weather during descent (owner rulings).
    - L232: storm reactions occur along the front that touches a different radiation type; whether an area is isolated depends on the radiation involved (owner rulings).
    - L233: dropship modules can protect or recharge their units; artificial radiation emitters create protective fields (owner rulings; answers 1-17).
    - L234: projection coverage can be 360 degrees, or trade arc width for longer directional support (owner rulings).
    - L235: weapon definitions can weaken or strengthen in-flight in local radiation and give bonuses for changing type; some mining beams interact with radiation (owner rulings).
    - L237: with a flight battery, a matched colour gives 100 s of flight; adjacent 67 s; opposite 34 s (owner clarification on flight endurance).
    - L238: artificial dropship protection keeps the underlying type and halves the mismatch penalty; under one protective field: 100% base, 83.5% energy efficiency adjacent, 67% opposite; recharge excluded (owner clarification).
    - L239: some mining beams deal more damage across types, others less; the modifier applies to crystal health; mineral yield per health point not changed (owner clarification).
    - L240: overlapping fields: native radiation always applies; only the first artificial field covering a location affects a unit there; later overlaps add no protection; in opposite radiation two protective cones give the same 67% as one (owner ruling on overlapping fields and emitter aiming).
    - L241: field handoff: when the active artificial field stops covering a location, the next-oldest covering field takes effect at once; with none left only native radiation applies (owner ruling on field handoff).
    - L242: native radiation changes when a boundary passes the ship's centre (answer 7).
    - L243: different radiation types along a boundary make a mildly damaging discharge zone; lingering or repeated crossing is dangerous (answer 7).
    - L244: artificial field effects apply to everyone in the field regardless of allegiance; the first artificial field applies and handoff is immediate (answers 1, 2, 21).
    - L245: emitter colour can contradict the ship and give a negative or positive effect; the "always beneficial" table is conditional (answer 3).
    - L246: rotation depends on the module; hull-mounted and gimballed emitters possible; fixed emitters follow the hull (answers 4, 20, 31).
    - L247: projection is horizontal only, with no upward or downward aiming (answer 5; answer 19 says terrain blocks projection).
    - L248: recharge allocation: equal sharing, nearest-first or farthest-first; manual prioritising may suit larger multicrew vessels (answer 6).
    - L249: core mismatch percentages are fixed; storm severity changes interference and the number of effects (answer 8).
    - L250: extraction depends on an orbital window; missing it leaves players planetside until it returns; repeated purchased supply deliveries can sustain survival; radiation discourages long travel (answer 9).
    - L251: the surface radiation sits in its own altitude layer; ships can climb above it at high energy cost (answer 10).
    - L252: weather reactions can create small crystals (answer 11).
    - L253: the orbital map lets you zoom into live weather before committing; in-game forecasts deferred; third-party forecasts a possible future (answer 12).
    - L254: one selected core radiation type applies across the whole ship; mixed typed equipment is future scope (answer 13).
    - L255: detailed mining-beam path behaviour is deferred (answer 14).
    - L256: special weapons grow or weaken with time in a radiation type; crossing bonuses are rare (answer 15).
    - L257: the starter beam has a flat, predictable response; answer 22 sets it to universal 100 / 67 / 34 effectiveness (answers 16, 22).
    - L258: module data defines mounting, aiming, coverage, output and distribution; the oldest covering artificial emitter takes priority (architecture implications).
    - L260: answer 18: an extra half-strength penalty for contradictory artificial radiation as provisional playtest tuning.
    - L261: answer 19: terrain blocks artificial projection; horizontal projection still applies.
    - L262: answer 21: recharge serves allies only; artificial radiation effects still apply to everyone in the active field.
    - L263: answer 23: the planet rotates under the orbital window; landing on the far side gives more time; delaying extraction is a push-your-luck tradeoff.
    - L264: answer 24: the ship must reach orbit before the window closes; starting ascent before closure is not enough (in rundown).
    - L265: answer 25: supply ships can descend outside the window, take heavy damage, and stay until the next window (damage source, ownership and control open).
    - L266: answer 26 (and answer 32): window timing 20 minutes available then 20 unavailable, repeating every 40 minutes; more windows by population.
    - L267: answer 27: Circular Drop includes an orbital window.
    - L268: answer 28: pause on weather service failure, superseding the proposal to keep moving, mining and exposure running against frozen weather (scope of pause to be clarified).
    - L269: answer 29: approves the bus diagnostic view.
    - L270: answer 30 (half rule): harmful case halved, 34% becomes 17%, replacing the earlier additive 1% (owner said "16%"; calculated 17%, unresolved).
    - L271: answer 31: gimballed aiming is slower than hull rotation; fast hull rotation; fixed emitters follow the hull; per module.
    - L273: answer 33: a ship that misses its window must return to the surface; control on that return is open.
    - L274: answer 34: supply ships flown by other players; outer atmospheric layer is a merged radiation field, impassable; a crystal gateway in orbit orbits the planet and provides passage (CONFLICT; rundown says the gateway is fixed).
    - L275: outer atmospheric shell is impassable outside the gateway passage (answers 34, 38-43).
    - L276: answer 35: pause the whole planet during a Weather outage (movement, combat, mining, energy drain, extraction countdown); one planet simulation clock for rotation and windows.
    - L277: answer 36: additional windows open to everyone; accept advance announcements; honour announced closing times when population falls.
    - L278: answer 37: Circular Drop teams start in the same native radiation type.
    - L279: terminology: the orbital gateway is a physical game part; server connection routing is a "client connection service" (in rundown glossary).
    - L280: orbital window service outputs: gateway passage region, schedule revision, simulation time; only successful extraction settles inventory.
    - L282: answer 39: ascent guidance shows a reachable corridor and an estimated arrival time.
    - L283: answer 40: ships without dropship-capable ascent must be carried; ships designed for operating regions; energy and thrust alone do not give orbital capability.
    - L284: answer 41: manual control is kept when the window is missed; the pilot returns to the surface.
    - L285: answer 42: combat allowed during ascent and descent; the gateway cannot be touched; all ships in the high-altitude transition share one plane.
    - L286: answer 44: mixed deliveries of replacement ships, ammunition, repair parts and energy, within cargo limits.
    - L287: answer 45: field-selectable recharge access; example thresholds under 25 (squad), 50 (faction), 75 (fleet), 99 (allies).
    - L289: answer 46: generation cannot keep up with planetary shield drain; generation continues and stored energy is depleted.
    - L290: answer 47: a short synchronised countdown before resuming the planet after recovery.
    - L291: answer 54: the station ring makes a wide opening, miles across, for broad passage.
    - L298: answer 69 (guaranteed energy outranks ordinary access tiers and reserve preferences; reserve capacity on acceptance; reject overlapping guarantees).
    - L299: answer 70 (fleet and mission permissions govern ship control; a commercial contract does not grant them).
    - Chunk 2 and later answers:
    - L305: answer 48: recharge access thresholds use the supplying ship's remaining energy and are adjustable (group accumulation unresolved).
    - L306: answer 49: the 99% figure is for supply access, not a recipient charge ceiling.
    - L307: answers 50-51: supply designs vary; expensive ships do atmospheric supply and orbital transit; cheap atmospheric craft released from carriers; both supported.
    - L308: answer 52: physical supply cargo is dropped in a predesignated area; it may be intercepted or collected; existing contracts govern covered cargo.
    - L309: answer 53: players may stay on the shared high-altitude plane to escort or ambush supply traffic while sustaining energy.
    - L310: answer 55: delivery completion and method are contract-specific; airdrops have quantity and item-type limits; heavy items need landing and physical unloading; no universal completion event.
    - L311: answer 56: partial delivery and payment are contract terms (proportional default not confirmed).
    - L313: answer 58: the requester may propose a new drop area; the delivery pilot must accept the change.
    - L314: answer 59: cheapest parachute container can be caught by a ship; a ground hit crystallises it.
    - L316: answer 60: recharge tiers are cumulative.
    - L317: answer 61: support contracts may temporarily authorise recipients outside normal groups; whether that overrides reserve cutoffs is open.
    - L318: answer 62: "fleet" means a clan in the social and access system; "personal ship roster" for one player's collection; clan membership alone does not give permission to control another's ships.
    - L320: answer 63: server-held purchase funding, restricted to agreed supplies.
    - L321: answer 64: partial delivery acceptable only if it fits in one load; reimbursement applies when a supplier is shot down.
    - L322: answer 65: loss and reimbursement rules depend on the contract; an initial contract design pass was requested.
    - L323: answer 66: delivery-fee reservation and release delegated for recommendation.
    - L324: answer 67: a correctly dropped airdrop fulfils its obligation inside the designated area; absence, death or a missed catch does not invalidate it; later crystallisation does not reverse it.
    - L325: answer 68: orders may list primary, secondary and tertiary acceptable items; a lower-grade item may replace the energy quantity for power cells; if nothing acceptable can be bought, the order is void; unlisted substitutions need an amendment.
    - L326: answer 69: contractually guaranteed energy outranks ordinary supply controls within the accepted obligation; allocation between conflicting contracts open.
    - L327: answer 70: control of another player's ships is a unique fleet-operation or mission permission, outside contracts; clan membership does not grant it automatically.
    - L335 (open, not a decision): answer 71 partial-delivery rule to be recommended first.
    - L336: answer 72: loss reimbursement mainly concerns the pilot's ship; the requester sets a maximum reimbursement accepted by the pilot, funded separately from cargo and fees.
    - L337: answer 73: live orders show available supply; the requester buys and reserves at once, assigns a pilot, authorises pickup of identified items only; supersedes deposit-funded supplier workflow (answer 57); pickup gives no general account access.
    - L338: answer 74: self-destruct and deliberate destruction by the covered pilot excluded from ship-loss cover; qualifying combat loss evidenced by the server; authorised airdrops valid.
    - L339: answer 75: airdrop completion judged by where cargo is released against accepted method, cargo, quantity, area and deadline; drift, missed catch and ground crystallisation do not reverse it.
    - L340: answer 76: proportional payment for guaranteed energy actually delivered and refund of unearned reserve after unrecoverable interruption (recorded as "proposed default, subject to contract terms").
    - L347: owner correction to question 71 (26 Nov): a single-load contract's fee is all or nothing; a genuine tracked attempt earns the full fee even if delivery fails; not prorated by cargo delivered; supersedes the example and partial default; recorded delivery activity verifies unsuccessful attempts.
    - L348: ship-loss reimbursement is a separate obligation with the requester-set maximum accepted by the pilot; earning a fee gives no ship reimbursement and no refund of purchased cargo.
    - L337 and L347 are owner answers; see also L342 (SUPERSEDED: WO 13g, 10 Dec: money unit is the Amann, not credits).
    - L366: two combat simulation workers at the start of the reference runs (Detailed Implementation Plan rank 0; a plan, not a stated decision).
- Open proposals:
  - L222 (mining math), L281 (pending design questions), L288 (recharge recommendation for owner review), L335 (answer 71 partial rule to be recommended), L341 (decision brief for question 71), L343 (live order behaviour proposed for review), L346 and L334-type contract recommendations, L350-L366 (Detailed Implementation Plan and "Disposition after independent review" GAME-01 to GAME-07: dispositions whose owner approval is not stated in the table), L39 (command module proposal), L41 (part tiers and 10x7 bay unconfirmed), L60 (roster names need catalogue check).
  - L61 is superseded and L42 CONFLICT; they are not open.
  - L342 was superseded; see the decision above.

## `mini_mmo/Amann_Mini_MMO_V1/README.md` (none (build order table; R12 reference); status: partly superseded (it says the nine forks are answered in DECISIONS.md; the answers live there))
- Decisions:
  - Lines 26-28: all nine open forks have owner answers in DECISIONS.md (camera partly deferred to playtest); the prototypes are not yet updated to match. The forks are listed at lines 30-33 (descent energy-bank, battery-vs-field upgrade path, third no-drain condition in friendly field, per-class dodge specials, outfit shared IFF, artillery circle grow-vs-tighten, camera quadrant-split vs light overlay, opposition cap scaling, scatter radius numbers).
- Open proposals:
  - Lines 35-37: decisions the author made that deserve owner review: momentum-scaled crystal avoidance (01), order-TTL hired-pilot model (09), 13-module placeholder taxonomy (06), merged same-colour shelter semantics (04).
  - Line 22: feel gates still need hands on the sticks (playtest).

## `mini_mmo/Amann_Mini_MMO_V1/READ_FIRST_MASTER.txt` (2026-12-08; status: current (dated 2026-12-08; points to CHANGELOG.md for build history))
- Decisions: none
- Open proposals: none

## `mini_mmo/Amann_Mini_MMO_V1/READ_ME_MINI_MMO_FIRST.txt` (none (refers to build 16 and docs/MINI_MMO_V1_2026-11-29.md); status: historical. It describes build 16 and says old checkpoints are incompatible; later builds (up to 66) supersede it. Its o)
- Decisions:
  - none (launch and operating instructions only; "No automatic ship replacement when destroyed" is a description of the build state)
- Open proposals: none

## `mini_mmo/Amann_Mini_MMO_V1/assets/components/CHANGELOG.md` (none (version label V2 only); status: current (the only version entry))
- Decisions: none. States "no game mechanics or balance changes" as a scope note (line 6), not an owner ruling.
- Open proposals: none

## `mini_mmo/Amann_Mini_MMO_V1/assets/components/DECISIONS.md` (none; status: current (no date; no supersession marked))
- Decisions:
  - Line 2: Square 128x128 viewBox remains invariant; artwork dimensions are independent of simulation footprints (recorded design decision; not attributed to the owner).
  - Line 3: Neutral base, independently tinted alpha mask and fixed category details are separate layers (recorded design decision).
  - Line 3: Cyan pipe accents, amber conveyor arrows, teal walkable corridors, steel bulkheads; rarity is independent of these cues (recorded design decision).
  - Line 4: Port data and 90-degree rotation enable proposed visual snapping; closed gate state is not inferred from rarity or image colour; no live resource transport or navigation is implemented (recorded design decision).
  - Line 5: Related assets share visual design families; final production art can replace layers without changing type identifiers (recorded design decision).
- Open proposals: none (line 4 "proposed visual snapping" is a proposal, not approved)

## `mini_mmo/Amann_Mini_MMO_V1/assets/components/README.md` (none; status: current for the asset library; placeholder art, not commissioned)
- Decisions: none (the file states no owner decision; "proposed" connection rules are not approved)

## `mini_mmo/Amann_Mini_MMO_V1/docs/CHANGELOG.md` (2026-11-22 to 2026-11-23 (entries are dated; the top entry is 2026-11-23); status: historical (November 2026 entries); superseded in part by later build and work-order documents)
- Decisions:
  - L8 (2026-11-23 entry): kept the NATS two-worker conductor and default AI OFF unchanged
  - L27 and L48: project convention (from the handoff, as stated): no simulations or screenshots run without explicit owner permission
  - L101 (2026-11-22 sharding benchmark): recorded decision "do not enable live shards until cross-shard damage, snapshots, migration and deterministic tests exist" (written by the change author; not marked as an owner ruling)
  - L23 (2026-11-22): raising gateway cadence to 60 Hz is an experiment; "measure load and bandwidth before making 60 Hz the default in production" (rationale, not a decision)
  - L31 (2026-11-22): no edits to MassDrift server made because no credentials or deployment files were supplied
  - L72 (2026-11-22): "user requested NATS now" (owner request recorded as the reason for live multi-process deployment)
- Open proposals: none

## `mini_mmo/Amann_Mini_MMO_V1/docs/CIRCULAR_DEPLOYMENT_CONTRACT.md` (none (version 1 contract; implementation references R15); status: current for the test contract; the file states it is not the complete economy or extraction loop and lists open gates)
- Decisions:
  - L7: The lobby defaults to three Rooks per pilot; 1-8 seats supported; two teams; admission freezes the configuration
  - L11: Rooks use the existing fighter silhouette and combat stats; mining loadout is the next stage; inherited capital recharge disabled because artificial emitters are deferred
  - L24: Sequential release waits until the previous live release clears the hull-plus-ship radius; no arbitrary minute delay; timed release adds at least 60 simulation seconds between release starts
  - L43: No cargo quantity, mineral stock, loot grant or orbital credit is created here; cargo remains the sole economic authority; do not connect the old cargo-service.js or round.js candidates
  - L49: Still open: actual mining and salvage, economic loss outcomes, docking and extraction, normal descent, live radiation, production security, warm spares and repartitioning
- Open proposals: L49 gates (listed as open, not decided)

## `mini_mmo/Amann_Mini_MMO_V1/docs/CIRCULAR_DROP_BASELINE.md` (2026-11-26; status: historical (documentation pass of 2026-11-26; its own text says no measurement was done and no thresholds are accepted).)
- Decisions:
  - none

## `mini_mmo/Amann_Mini_MMO_V1/docs/CIRCULAR_DROP_BUS_SPEC.md` (2026-11-26 (line 3); status: partly superseded (lines 50 and 328: the harness contract supersedes Appendix B signatures for the isolated harness, and)
- Decisions:
  - none stated by the owner in this file. Line 9 and line 167 defer to the owner resolutions (CD-DISCONNECT-01 and CD-CARGO-BUS-01); line 167 restates the disconnect and readiness rule consistently with them.
  - Line 5 and line 137: design choices (two combat workers initially; a separate cargo worker; worker count is not player count; replace `id % 2` routing before adding workers). Proposed, not owner-approved.
- Open proposals (awaiting owner or review):
  - Line 3: "proposed engineering design for independent review"; no implementation or acceptance claimed.
  - Line 171-182: phases B-F are proposed; phases C-F need extra visual or physics details before being offered as zero-decision plans.
  - Line 211: performance gate (no more than 10 % deterioration in frame or input p95) is an engineering proposal, not a measured or owner-observed baseline.
  - Line 219: follow-up designs needed (descent and ascent presentation, collision mapping, orbit UI extraction, distributed checkpoint compatibility, multi-host failover, arbitrary hangar geometry, same-planet cargo partition splitting).
  - Line 135: warm spare and fencing by physical termination (design, not approved).

## `mini_mmo/Amann_Mini_MMO_V1/docs/CIRCULAR_DROP_HARNESS_CONTRACT.md` (none (no date in file; refers to Node 24.22.3 test run); status: current for the harness only; states it is not an enabled game service and claims no deployment readiness.)
- Decisions: none (contains no owner decision or ruling; it cites "the bus specification" and Appendix B as sources not in this group).

## `mini_mmo/Amann_Mini_MMO_V1/docs/CIRCULAR_DROP_OWNER_RESOLUTIONS.md` (none in file (resolutions recorded after the completed EGM review; the bus spec that cites them is dated 2026-11-26); status: current (approved rulings; the file says they are design approvals, not implementation or test results))
- Decisions:
  - CD-DISCONNECT-01 (approved; owner replied "Yes" to the five-point disconnect rule), lines 3-13: disconnected players' ships stay in the world under existing unattended-flight rules (line 7); the player may reconnect and regain control, subject to the personal-exit rule, and reconnection does not authorise a new drop after personal departure (line 8); disconnecting never automatically abandons or destroys ships (line 9); once all a disconnected participant's ships are extracted or destroyed, they no longer block next-round readiness, without auto-enrolment (line 10); cargo settlement continues independently (line 11); connections, sortie participation, physical ship state, settlement and readiness are separate fields (line 13); a connection loss is not an abandon command (line 13).
  - CD-RADIATION-01 (approved; owner replied "Yes" to the initial radiation scope), lines 31-41: all participants start in the same native radiation type (line 35); native/core efficiency 100% matching, 67% adjacent, 34% opposite (line 36); extraction window 20 minutes open then 20 minutes closed (line 37); artificial protection and recharge emitters deferred from the initial slice (line 38); earlier approved orbital-arrival validation and coordinated planet/window pause still apply (line 39).
  - CD-CARGO-BUS-01 (owner explicitly confirmed "So yes we need to keep it on the bus then"), lines 43-59: authoritative cargo changes, reservations, transfers, destruction and extraction are tracked through the bus and durably recorded by the cargo authority (line 47); clients request actions and cannot assert quantities, custody or successful extraction (line 47); one active writer per owned hold or lot (line 47); contract evaluation is a separate event-driven module, not per-frame (line 56); diagnostics must expose backlog age, retries, rejects and per-hop timing (line 57).
  - CD-OVERFLOW-01 (approved; owner replied "Yes"), lines 61-82: extraction succeeds even when orbital storage is full (line 65); unloaded quantities must fit available storage, and excess stays in the extracted ship's hold rather than being duplicated or discarded (line 66); the player may sell eligible retained cargo, free station space or expand storage before unloading, subject to existing contract entitlement (line 67); every unload, sale and custody change goes through the bus-tracked transaction path with durable receipts (line 68); a retry returns the original result and does not credit cargo again (line 69).
- Open proposals: none in this file (the acceptance cases at lines 17-22 and 73-78 are to implement, not decisions)

## `mini_mmo/Amann_Mini_MMO_V1/docs/CIRCULAR_EXTRACTION_CONTRACT.md` (2026-11-27; status: current for the isolated test fixture; the file states it is not the final descent presentation or flight design. Later )
- Decisions:
  - none stated as an owner ruling. The contract records terms of the test (for example the 12-second abstract ascent and the 1200/1200 window, lines 19-21); these are implementation specifications, not labelled owner decisions.
- Open proposals:
  - Line 39: production identity isolation, authenticated worker responses, bounded command queues and world-scale partitioning remain open

## `mini_mmo/Amann_Mini_MMO_V1/docs/CIRCULAR_MINING_CONTRACT.md` (2026-11-27; status: current for the test build (implemented 2026-11-27); the file marks beam numbers as versioned test values, not final bal)
- Decisions:
  - Clients can enable/disable an owned Rook's beam; they cannot supply quantity, crystal hit, grant, beneficiary or transaction (line 7). Design rule of the test contract.
  - Test pilots identities `pilot:<seat>` are local test identities, not real accounts; general contract obligations deferred (line 9).
  - Wreck minerals = existing cargo + floor(material value / 2); test hull values 100 (Rook) and 400 (dropship); the single 50% conversion; existing cargo not halved again (lines 42-44).
  - Lost holds cannot grant minerals; intact component salvage not implemented (line 44).
  - No extraction or orbit means minerals not spendable; test UI labels this limit (line 52).
  - Production scaling, normal descent, live radiation, warm spares, sustained performance and Windows qualification remain separate gates (line 52).
  - Beam values (range 220, half-angle 0.65 rad, rate 16/s falling to 25% at edge, capacity 60 Rook, 240 dropship) are "versioned test values, not final balance decisions" (lines 26-31).
- Open proposals: none awaiting owner in this file.

## `mini_mmo/Amann_Mini_MMO_V1/docs/CONTINUOUS_SALVAGE_FLEET_BUILDER_AND_PHONE.md` (none (refers to a 2026 pass; no date in file); status: partly superseded: says salvage modes are not wired into NATS or orbital mission; later fleet doctrine and master interv)
- Decisions: none (no owner decisions stated; the file records a scope limit: "not a multiplayer MMO; do not claim multiplayer scaling or persistence", line 16).
- Open proposals: lines 12-16 list items needing a separate integration phase (ship position, collision, drone persistence, contracts, bay embark) - not owner-approved.

## `mini_mmo/Amann_Mini_MMO_V1/docs/DISTRIBUTED_NATS.md` (2026-11-22; status: historical. It describes the 2026-11-22 multi-process state and says two-worker sharding is not yet done; later mini MMO)
- Decisions:
  - none
- Open proposals:
  - Lines 32-38: future two-simulation-worker milestone (per-ship ownership, Apply and Calculate split, cross-worker hit claims, conductor barrier, JetStream inputs, persistent wreck salvage worker later)

## `mini_mmo/Amann_Mini_MMO_V1/docs/GEOGRAPHIC_WEATHER.md` (none (references R2, R4, R5 runs; no calendar date); status: current preview documentation; some behaviour (e.g. weather ownership by regional coordinator) is later revised by the E)
- Decisions: none explicitly owner-attributed. Stated defaults (not owner decisions): PLAY_TICK_MS 75, SEATS 8, WX_LOCAL_MS 350, WX_REGION_MS 750, planetary circulation every 5000 ms (lines 77-86, 146-147).
- Open proposals: lines 113-116 - Fleet Lab shared economy, cross-host ownership and multi-host election remain future work; Windows runtime validation still needed (lines 106-107).

## `mini_mmo/Amann_Mini_MMO_V1/docs/GPU_SHIPS.md` (none; status: current (no date; describes an experiment, and the sweep notes the GPU renderer is kept))
- Decisions:
  - none (line 11-15 are technical design; "future stages" at lines 17-21 are plans, not approvals)
- Open proposals (awaiting owner):
  - Lines 18-21: profile 1000 ships; move health rings and projectiles to instanced rendering; ship parts as damageable data; crystal wreck geometry reuse.

## `mini_mmo/Amann_Mini_MMO_V1/docs/GPU_WORLD_R10.md` (none; status: current as a how-to for R10 (Linux correctness passed; no verified Windows FPS result, per line 11).)
- Decisions:
  - none
- Open proposals:
  - Line 11: Windows FPS comparison with GPU overlays on and off (not yet run)

## `mini_mmo/Amann_Mini_MMO_V1/docs/GRAPHICS_PASS_GAS_AND_GPU_FX.md` (none (no date in file; sits in the Amann Assault two-workers perf monitor fix build line); status: historical/experimental (describes an experimental pass; says the real GLSL path still needs Windows validation).)
- Decisions:
  - Line 4: "The LEGO-style modular ship silhouettes are retained" (scope statement, not stated as an owner ruling).
  - Line 6: Mine-layer ship, attachment-rule dataset, orbital/descent minigame and orbital HUD concepts are NOT implemented in this pass (scope, not a decision).
  - Line 12: Gas opacity default 16% (adjustable 0-40%) (implementation default, not stated as an owner decision here).
  - Open proposals: none.

## `mini_mmo/Amann_Mini_MMO_V1/docs/HANDOFF.md` (2026-11-27 (updated); status: partly superseded. Line 7 and 11 say the checkpoint supersedes earlier statements that docking and extraction are absent)
- Decisions:
  - Line 61: owner ran START_CIRCULAR_DROP.bat and reported it produces one ship per pilot only; next authorised work is the full dropship, mining, extraction and orbital loop (2026-11-27)
  - Line 65: owner authorised publishing the Circular Drop playtest branch; no approval implied to merge or force-push other branches
  - Line 97: one persistent shared planet is the long-term game; Circular Drop is a closed, team-configurable test slice; participants insert together, extract independently, and cannot start the next drop until everyone has finished and readied up
  - Line 98: orbit is menu-based; reuse and inspect the original orbital GUI first; required loop is orbit or lobby, dropship insertion, physical unloading, surface combat and mining, extraction, orbital settlement and next lobby
  - Line 99: preserve unrestricted sequential unloading and timed one-ship-per-60-seconds unloading, first ship immediately eligible; ships still aboard are lost if the dropship is destroyed; touchdown is immediately vulnerable
  - Line 100: Rooks provide mining capability; the earlier "every ship can salvage" statement corrected to Rooks for all or alternate ships; no universal mining
  - Line 101: control one ship at a time; switching is instant; unattended ships continue their last heading; multi-ship command and AI control deferred; keep existing designs and silhouettes
  - Line 102: dropship departure opens buying, selling and building menu access while others continue; menu access does not settle unextracted cargo; personal extraction or abandonment ends return eligibility for that sortie; abandonment self-destructs remaining ships; rescue possible before abandonment; self-destruct remains available
  - Line 103: unpowered ships crash and crystallise; locations retain depleted or remaining crystals; world consequences persist when unattended
  - Line 104: the on-planet mining and building carrier mode has no orbit and is parked; Directional Front is a separate game per the later clarification; Radiant Warfront is associated with the project's earlier vision
  - Line 108: initial mining produces minerals; a cone-style beam removes crystal health, stronger at centre; depleted crystals despawn; a full cargo hold stops mining
  - Line 109: owner-approved wreck conversion: 50% of destroyed material value forms the mineral pool, applied once (100-value part gives 50 units)
  - Line 110: cargo remains vulnerable in the carrying ship; only successful extraction into orbit creates orbital holdings; finite orbital storage can be expanded; modes with no evacuation export no live assets
  - Line 111: contracts checked first for allocation; confirmed unencumbered cargo defaults to the extractor; a failed contract lookup is not proof that no contract exists
  - Line 112: docking, transfer equipment and physical jettison or pickup are distinct transfer paths; docking another player's ship requires request and acceptance; ship-control permission separate from commercial contracts and clan membership
  - Line 116: four radiation types; matching core 100%, adjacent 67%, opposite 34%; core type can change in orbit; one ship-wide type initially
  - Line 117: native radiation plus only the earliest artificial field covering the location applies; next-oldest takes over immediately; no additive stacking; protection and recharge are separate; field effects can affect enemies; recharge allies-only under supply access rules
  - Line 118: beneficial half-penalty examples 100, 83.5, 67%; harmful halving of 34% is 17% (owner accepted, must be visible); terrain blocks projection; no vertical projection; hull rotation faster than emitter gimbals
  - Line 119: seams are dangerous; storm severity changes interactions and events, not base efficiency; weather can create crystals; live weather visible before and during descent; no player forecast initially
  - Line 120: outer shell impassable except the gateway opening formed by stations in a circle; gateway cannot be attacked; transition ships share the high-altitude plane; atmospheric supply ships may travel sideways then drop supplies, not permission to cross the shell elsewhere
  - Line 121: only ascent-capable ships extract themselves; others must be carried; no normal descent abort; ascent can be aborted under player control to return to surface
  - Line 122: initial window 20 minutes available and 20 unavailable with the planet rotating beneath it; later windows population-based and configurable; Circular Drop also needs a window; pause the whole planet and window clock for the approved authoritative or weather failure case
  - Line 122: normal descent needs separate visual and design approval and must not reuse the rejected simplified presentation as final
  - Line 126: server-side live contracts with versioned terms and visible milestones; colour coding also needs text or icons
  - Line 127: latest procurement supersedes deposit-funded supplier shopping: requester buys and reserves stock, assigns a pilot, grants pickup rights to specific lots only
  - Line 128: delivery method, quantity, area, deadlines and heavy-cargo restrictions belong to the contract; a valid airdrop completes at release within its area; recipient absence and later crystallisation do not reverse it
  - Line 129: single-load delivery fee is all-or-nothing for a genuine tracked attempt, even if unsuccessful; do not reintroduce percentage proration
  - Line 130: later thread clarification: optional ship-loss insurance compensation increases with progress toward the delivery target; 25% and 75% are examples of a configurable progress-linked coverage type, not automatic payments; a requester-set cap accepted by the pilot
  - Line 131: guaranteed energy may override ordinary access and reserve controls for the accepted obligation but cannot create energy; supply tiers use squad, faction, clan and allies; "fleet" means clan in social policy
  - Line 137: owner's later requirement: production must support independently scaling combat, cargo and other service workers; two combat workers is a regression fixture, not a maximum; player count independent of worker count
  - Line 150: scaling needs fenced ownership, checkpoints and replay; merely starting more processes is not scaling safely; keep a warm spare and worker health signals as recovery requirements
  - Line 152: critical accepted commands and economic events need durable retention; replay accepted history in owner order at its original logical boundary; do not fire stale input as a fresh command after restart
  - Line 183-184: next step: physical docking, extraction and durable orbital-arrival settlement, including overflow retained aboard (next step, implementation plan)
- Open proposals:
  - Line 129: unsuccessful-attempt predicate, approach threshold, exclusions and fee-release timing remain open
  - Line 109 and 113 context: intact-part survival odds and natural-crystal tuning not settled
  - Line 118: full native, core and emitter composition table not approved
  - Line 122: later population-based windows (configurable, not decided)

## `mini_mmo/Amann_Mini_MMO_V1/docs/LIVE_SHARDS_EXPERIMENT.md` (2026-11-22; status: historical (experiment of 2026-11-22); its limitations list is superseded in part by later MassDrift alignment work.)
- Decisions:
  - none

## `mini_mmo/Amann_Mini_MMO_V1/docs/MASSDRIFT_NO_AUTONOMY.md` (none; status: historical benchmark note; superseded by later MassDrift design docs.)
- Decisions: none (no owner decisions). Stated limits only: "avoid interpreting a no-combat scenario as a maximum MMO player capacity" (line 9).
- Open proposals: "There is no conductor-to-owner player-command routing ... must be built and verified" (line 5), not an owner decision.

## `mini_mmo/Amann_Mini_MMO_V1/docs/MASSDRIFT_TICK_LADDER.md` (none; status: current (no date; describes a test prototype))
- Decisions:
  - none (line 4 states the goal to start near 400 ms and cautiously decrease; a goal, not an owner ruling)
- Open proposals: none

## `mini_mmo/Amann_Mini_MMO_V1/docs/MASTER_GAME_BIBLE_R13.md` (2026-11-23 (consolidation); addenda dated 2026-11-23, 2026-11-24, 2026-11-28 and 2026-11-29 at the end; status: partly superseded (the file says so in several places: friendly fire and AI rules updated by newer owner decisions, line)
- Decisions:
  - Line 3: Owner vision, 2026-11-23: every player has a persistent career record; participants can annotate verified replays and commend teammates; journalists are a player role; verified history, user opinion, faction/wanted status and confidential conduct records are kept distinct (design only in section 17).
  - Line 6: Owner correction (2026-11-23): target 8,000 players, a faster 75 ms tick than MassDrift's 400 ms reference, and area-of-effect weapons; treated as unvalidated targets and a deliberate divergence.
  - Line 9: Owner MassDrift correction (2026-11-23): keep the conductor-coordinated APPLY/CALCULATE tick barrier as the baseline; engagement-local ticks are a later unvalidated optimisation.
  - Line 11: Latest scope update, 2026-11-23: add scripted banking and loop manoeuvres while keeping predictable base movement; an airborne battle layer with artillery, bombing and dedicated anti-air; capital-ship missiles and beams; fractal mercenary command.
  - Line 20: Precedence for conflicts: latest explicit owner decision, then source-verified behaviour, then dated decision log, then historical proposal.
  - Line 38: Friendly fire is OFF by default and separately toggleable (newer owner decision; supersedes the always-on rule).
  - Line 39: AI is OFF by default; crew roles and seat permissions do not create multiple authoritative owners; empty crew stations are not silently AI-controlled.
  - Line 41: Public stations are protected from attack; attackable private stations are not approved for current implementation.
  - Line 54: Surface contact crystallisation is an existing design rule; ordinary ground landing must not be quietly made safe.
  - Line 61: Push-your-luck is the economic centre.
  - Line 76: All worker categories can scale on demand, including combat (latest owner direction).
  - Line 105: The tablet companion or remote display feature was declined and must not be added to the roadmap.
  - Line 106: Sub-100 ms configurable tick target; 75 ms is a benchmark starting point, not an SLA.
  - Line 120: Monitoring visualiser deferred until the cycle after owner R12 testing.
  - Line 124: Operations controls are never exposed publicly by default; read-only diagnostics first.
  - Line 136: Mobile elastic fleet worker ownership is the owner-approved direction (not verified implemented).
  - Line 147: Mobile logical fleet territories are the current direction (geography independent for weather).
  - Line 154: Retain SQLite until evidence warrants migration.
  - Line 203-206: Current prototype is local or developer-only; gateway 8080, ops 8091, NATS 4222 and monitoring 8222 are not to be exposed; the ops dashboard stays loopback-only until authenticated.
  - Line 210: Handoff instruction to GPT-6 and Work: defer visualiser redesign and graphical NATS viewer until the cycle after owner R12 testing.
  - Line 228-232: Owner correction: 8,000 simultaneous players at a 75 ms authoritative tick (provisional, to be measured); the faster tick supersedes any earlier assertion that Amann Assault is slower than MassDrift.
  - Line 270: Confirmed owner directions (2026-11-23): 8,000-player target; faster authoritative tick than MassDrift; powerful AoE that reduces fleet survivability in dense combat; dynamic fleet-following workers; NATS; GPU rendering; preserve R12 for testing.
  - Line 281-291: Addendum A (owner direction, 2026-11-23): normal flight keeps fixed class speed and bounded turn model; authoritative manoeuvre events; start with banked hard turn, S-turn or jink, and break turn; loop, Immelmann and split-S need explicit altitude transitions.
  - Line 293-294: Owner envisions a second playable aerial battlefield above the surface battle, on a shared canonical XY world with altitude bands SURFACE, LOW_AIR, HIGH_AIR and ORBIT.
  - Line 305: Key principle: topology or layer is not authority; no second owner may apply damage to the same ship.
  - Line 309-313: Fractal command preserved from decisions 26-30: capital leader, captain medium wings, pilot fighter wings; fleet tracker is a logical service; small fighters stay subordinate in scale; mercenary contracts with escrow; AI stays off by default.
  - Line 385-393 (owner DIRECTION, section 1): safe orbital staging with no combat in orbit; rotating planet with drop windows (enter on the right-hand side, escape near the left); actual manual descent in the real dropship with no minigame; surface mission; physical loading under fire with abandonable fighters; contested ascent; safe return and settlement; no separate descent reserve (consistent with decision 1).
  - Line 395-407 (owner DIRECTION, section 2): three atmospheric realms (upper air, main surface, submerged radiation band); ship interiors and exteriors are nested local spaces, not a fourth world.
  - Line 407: Upper-air players are primarily paid mercenaries (income from escort, interdiction, bombing, AA suppression, salvage) rather than routine crystal harvesting.
  - Line 411-416 (DIRECTION/EXPLORE): AA coverage as geometry; bombing of the lower layer deliberately inaccurate; artillery passes over intervening troops; capital weapons batched.
  - Line 422: Hierarchy is leader then up to about four directly commanded large ships, then medium craft, then small wings; "four including the leader" versus "four plus" left open.
  - Line 423-427 (DIRECTION): carriers may deploy hundreds of fighters; docking inside a friendly carrier is an active game action; hangar doors are damageable; data-driven hull and bay capabilities.
  - Line 431-435 (DIRECTION): hull-specific internal cell masks; parts consume physical space; directional neighbour effects with previews in the builder; crew capacity is physically earned by life support and stations (earlier crew decision); crawlspaces and maintenance conduits.
  - Line 443: Owner's newest direction: shield (blue) and hull (yellow or green) shown as two semicircular status arcs on opposite sides; shield draws on energy; decision 2 keeps battery capacity and shield strength as independent upgrade tracks.
  - Line 445-450 (DIRECTION): heat is a separate game system (weapons, engines, boosts, shields generate heat; radiators dissipate; overheating disables or weakens systems).
  - Line 458-465 (DIRECTION): boarding breaches; top-down camera for infantry and interiors; no unrestricted free-flying jetpack combat as default vision; Line 467: reconnection follows the earlier owner decision: reclaim your ghost; do not join a launched ship remotely as a new crew member.
  - Line 477: Markets are dynamic; ship building, rebuilding and repair take time, parts and currency; items should not be made artificially impossible to find.
  - Line 478: Insurance and ship-loss reimbursement become a contract benefit.
  - Line 479: Mercenaries are hired by level, material or fleet worth and reputation; hidden reputation is not published as an exact number (decision 29 bands).
  - Line 480: REP changes slowly over days, from outcomes and behaviour.
  - Line 481: Jettisoned cargo must be a unique authoritative world item, never also in the original inventory.
  - Line 488-491 (owner imagines; safeguards): anonymised rapid tribunals for cheating complaints; watchdog workers; good-standing players get less optional scrutiny but never weaker core validation.
  - Line 496-498: Rotating planet background; the server maintains authoritative weather and regions around the whole globe; scans computed server-side.
  - Line 524-535 (open): see Open proposals.
  - Line 549-551 (owner-stated naming): four canonical affinity names Cinder, Bloom, Brine, Halo; the user's colour examples are illustrative, not a renaming decision.
  - Line 562 (OWNER DIRECTION): weapons may use crystal affinity; shields, hull plating and equipment may be specialised; same-colour protection resists the same energy.
  - Line 575-579 (OWNER DIRECTION): separate values for shield charge, power reserve, health or armour, radiation dose, heat and oxygen; do not merge into one HP pool; ship-level battery and field-strength upgrades stay independent (decision section 2).
  - Line 582-587 (OWNER DIRECTION): the seam between radiation types is dangerous and not a resting spot; cross roughly perpendicular; no infinite crossing bonuses.
  - Line 590: Intended weather ecology (user's intended): one radiation type consumes or displaces another, flow, pressure-driven winds, collision storms, lightning and natural crystal formation at some seams (existing intent, new priority).
  - Line 636-649 (owner vision confirmed; section 17): every player has a history; players comment on replays and commend teammates; journalists are a player role; four reputation concepts (conduct or trust, contract reliability, faction standing, wanted or bounty) are not merged into one score; item histories document makers, owners and trades.
  - Line 651-661: Design principle: multiple views of one verified history with distinct authority and visibility per record type.
  - Line 733-738 (owner directions confirmed in conversation, section 18): distinct fleet mass, command rank and experience rank alongside conduct, reliability, faction REP and wanted or bounty status; credit levies or fines are a possible penalty; a bounty target worth more captured alive than killed (line 735); every player keeps a verifiable career history; an outlaw career is legitimate gameplay and not automatically disruptive.
  - Line 757: Real-world misconduct (harassment, cheating, abuse) is handled by conduct moderation, not a pay-to-grief tax; wealth does not buy immunity.
  - Line 763-764 (owner direction, bounty): reward verified alive, custody-secured capture more than lethal neutralisation (see also line 735); capture is not permanent player imprisonment.
  - Line 816 (owner decision, 2026-11-23, "Authority boundary — confirmed"): a mission is a voluntary group operation with a fractal chain of command, and only missions confer command authority; contracts never grant tactical command; not joining or declining unaccepted commands carries no reputation penalty.
  - Line 818 (owner examples): a 1,000-credit contract with 500 on sign-on and up to 500 on measurable objectives; sign-on vesting and cancellation must be defined; reserve payment in escrow before acceptance.
  - Line 820 (confirmed direction): fulfilled objective service pays even if no enemy appears; kill-dependent bonuses may stay unearned; fulfilling written terms is distinct from subjective generosity.
  - Line 822 (confirmed): concurrent contracts allowed only when other commitments are disclosed to the relevant contractors; server flags conflicts.
  - Line 824 (confirmed): Fleet REP from missions; commanders gain or lose visible Command Rank; numerical caps undecided.
  - Line 830: Owner home-test finding (R12): the drop experience blocks at the choose-a-drop-location stage; descent gameplay not yet evaluated; treat as navigation or interaction problem; do not assert root cause without reproduction.
  - Line 842 (R14, 2026-11-24, owner decision): owner deferred orbital navigation in favour of a direct-click planetary destination map; ships enter the 06 descent simulation after a map click; old orbital window kept for rollback but not presented.
  - Line 845 (R15, 2026-11-24, owner order): continue the full integration roadmap with every optional module disableable.
  - Line 848 (2026-11-28): approved command-menu order and screen responsibilities recorded in COMMAND_MENU_DESIGN_2026-11-28.md (approval wording as stated in this file).
  - Line 851 (2026-11-29 owner decisions): the seven-tab menu is the direct entry to the game with legacy modes and garage accessible from it; the server is a miniature persistent MMO with repeat deployment, independent orbital activity when zero pilots are on the surface, and no arbitrary economy or ship resets; bottom status panel when a dropship is selected; authorised ships may dock by entering an open bay; fleet-owned ships require configurable minimum fleet rank; modular bus and separate feature gates; do not conflate the fixed-roster experiment with future open MMO admission or live weather.
- Open proposals (awaiting owner):
  - Line 422: four-ship command wording (four under direct control, or four plus own ship).
  - Line 437: mounting weapons anywhere versus defined hardpoints (EXPLORE).
  - Line 454 and 527: shield and energy coupling, colours; Line 527 "Shield and hull status colours finalised?" open.
  - Line 524-535 (section 14): carrier capacity; cargo jettison ownership and claim; AA visibility; interiors; radiation naming; automation (AI off approved default); faction and tribunal policy; lore.
  - Line 714-718 (unresolved owner choices, section 17): mandatory or optional career categories; who may be a journalist; commendation form; replay delay levels; item provenance visibility.
  - Line 776-799 and 797-802 (sections 18): cloning as canonical recovery (not owner-confirmed; line 781); incapacitation rules; what Fleet Mass counts; evidence for Command Rank; which factions may levy or license cloning; custody drama versus play time.
  - Line 578 and 577: exosuit versus infantry shield trade-off "tentative, not owner-locked".
  - Line 624-635 (section 16.10): hybrid affinities; typed guns; which seams make crystals; consumption rules; crystal yield limits.
  - Line 806 slice gates and Line 746 Fleet Mass vs Material.
  - Line 820/824: rank-based quotas (numerical caps undecided).

## `mini_mmo/Amann_Mini_MMO_V1/docs/MINI_MMO_V1_2026-11-29.md` (2026-11-29; status: partly superseded; later builds (R12, R15, MassDrift alignment) replaced parts of this build; the owner-approved directi)
- Decisions:
  - L4 (owner-approved direction, 2026-11-29): the seven-page orbital interface remains the launcher (Home, Hangar, Market, Manifest, Contracts, Fleet, Descent); the game server becomes a small persistent MMO environment; Circular Drop is the first operational deployment method.
  - L4: reuse the GPU renderer, two-worker APPLY/CALCULATE barriers, NATS bus, and durable cargo/journal coordinator; keep future services independent.
  - L4: fleet-owned ships require a configured minimum fleet rank.
  - L4: player and fleet storage, taxes, faction technology, honor bids and ancient crystal missions are future service requirements (not implemented here).
  - L11 / L15: no accounts, credential recovery, TLS or remote authentication; not for public internet deployment (stated scope, not a decision).

## `mini_mmo/Amann_Mini_MMO_V1/docs/NATS_INTEGRATION.md` (none; status: partly superseded. Its statement that the simulation is 30 Hz and the MassDrift reference tick is 400 ms is superseded b)
- Decisions:
  - none
- Open proposals:
  - Lines 36-39: compare SNAP_HZ 30 vs 60 with /perf.html and measure end-to-end latency before claiming a reduction

## `mini_mmo/Amann_Mini_MMO_V1/docs/ORBITAL_DROP_REDESIGN_AND_MODULAR_SERVICES.md` (none (refers to the 2026-11-24 R14 map drop by context; no date in file); status: partly superseded (the owner deferred orbital navigation in favour of the direct-click map on 2026-11-24, per MASTER_GAM)
- Decisions:
  - Line 4: Rule for agents: read DECISIONS.md and docs/HANDOFF.md before altering gameplay (project rule).
  - Line 7: The new mission begins in orbit, not mid-drop (design statement; not attributed to the owner in this file).
  - Line 70-71: AI remains OFF by default; no AI is introduced into the mission state machine.
- Open proposals: none (the explicit "NOT yet implemented" list at lines 38-54 is scope, not a decision)

## `mini_mmo/Amann_Mini_MMO_V1/docs/PERFORMANCE_CORE_AND_WEATHER.md` (2026-11-22; status: historical note for the 2026-11-22 change; no benchmark claimed until owner A/B testing.)
- Decisions: none. (Line 18: "No benchmark improvement is claimed until user A/B testing" is a stated scope rule, not an owner decision.)
- Open proposals: none awaiting owner.

## `mini_mmo/Amann_Mini_MMO_V1/docs/PERFORMANCE_HISTORY.md` (2026-11-22; status: historical (dated 2026-11-22; the diagnostic's later use is described in TWO_WORKER_GAME_AND_AI_TOGGLE.md))
- Decisions: none. The owner's observation (about 20 FPS at wide zoom with weather, 30s without) is context for the diagnostic, not a ruling. Design choice "no telemetry uploaded automatically" (line 10) is stated by the author, not labelled as an owner decision.
- Open proposals: none

## `mini_mmo/Amann_Mini_MMO_V1/docs/PERFORMANCE_OVERLAY_SHARD_HOTFIX.md` (2026-11-23; status: historical (dated 2026-11-23, rollback baseline archive))
- Decisions:
  - none (scope statements such as "leave the server unchanged" are hotfix scope, not owner rulings)
- Open proposals: none

## `mini_mmo/Amann_Mini_MMO_V1/docs/PERFORMANCE_R7.md` (none (build R7; no date in file); status: historical (R7); line 11 notes R8 removed the amber pulse ring and the MINE/H button.)
- Decisions:
  - none

## `mini_mmo/Amann_Mini_MMO_V1/docs/PERSISTENCE_R11.md` (2026-11-23; status: historical (R11 preview, 2026-11-23); later R13 and R15 docs supersede the implementation state.)
- Decisions:
  - Line 45 (agreed direction): always deploy from orbit.
  - Line 46 (agreed direction): energy and resupply govern survival, not an arbitrary stay timer.
  - Line 46-47 (agreed direction): forecast windows limit extraction; missing a window can mean a long wait; no permanent surface bases.
  - Line 48 (agreed direction): mandatory simulations have no rewards.
  - Line 48-49 (agreed direction): real-world tutorial contracts provide loaners; proceeds minus lost-loaner costs split per contract, never player debt.
  - Line 50 (agreed direction): cargo custody differs from contractual entitlement; tax is on returned value.
  - Line 51-52 (not requirements now): advanced interiors, boarding, communications, processor wiring, AI delegation and adaptive scrutiny are extension plans, not requirements to activate now.
  - Open proposals: none.

## `mini_mmo/Amann_Mini_MMO_V1/docs/R13_ORBITAL_RESTORATION.md` (2026-11-24; status: historical (R13 preview, 2026-11-24).)
- Decisions: none (the owner-reported bug at line 6 is a bug report, not a decision).

## `mini_mmo/Amann_Mini_MMO_V1/docs/R13_ROADMAP_EXECUTION.md` (2026-11-24; status: historical or partly superseded (dated 2026-11-24; later docs such as the 2026-12 work orders and build-order step 1 sup)
- Decisions:
  - Owner-approved direction: 8,000 players as the eventual simultaneous target (line 29, date 2026-11-24).
  - Owner-approved direction: 75 ms initial tick target, subject to benchmarking (line 29).
  - Owner-approved direction: massive capital beams and destruction (line 29).
  - Owner-approved direction: voluntary fractal command (line 29).
  - Owner-approved direction: no descent minigame; seamless flight eventually (line 29).
  - R13 only fixes the current blocker, without pretending the future flight model exists (line 29, stated approach).
  - Principle: keep the MassDrift-style two-phase simulation, NATS private fabric and R12 GPU renderer; never treat a documented feature as implemented without tests (lines 5, 7; principle, not labelled owner).
- Open proposals: none explicit

## `mini_mmo/Amann_Mini_MMO_V1/docs/R14_MAP_DROP.md` (2026-11-24; status: historical preview scope (2026-11-24); its owner playtest was still pending when written; later rundown keeps the orbita)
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

## `mini_mmo/Amann_Mini_MMO_V1/docs/R15_INTEGRATED_SORTIE.md` (2026-11-24; status: historical (build R15 dated 2026-11-24; the doc says Windows playtest pending))
- Decisions:
  - Line 13: Core settlement and ownership cannot be disabled by module switches (design rule as stated in the doc).
  - Line 31: Non-disableable invariants: authenticated session binding, ownership validation, mission idempotency, credit and inventory transactions, SQLite audit events, cargo reservations, deterministic mission state, anti-dupe checks, authoritative settlement (design rule as stated).
  - Line 46: Do not put this server on the public Internet; loopback-only authentication is for testing and is not production security, multiplayer ACLs or cheat protection (stated rule).
  - Line 44: Rescue requests remain local drafts; preview wreck proximity is angular, not final interception (scope statement).
- Open proposals: none

## `mini_mmo/Amann_Mini_MMO_V1/docs/R15_RELEASE_NOTES.md` (2026-11-24; status: historical (R15 release of 2026-11-24).)
- Decisions:
  - none

## `mini_mmo/Amann_Mini_MMO_V1/docs/R15_ROADMAP_EXECUTION.md` (2026-11-24; status: historical (2026-11-24); superseded in planning by later build docs.)
- Decisions: none (line 21 "Plan later stages as separate release trains, never mark an unbuilt MMO feature done" is a working convention of the doc, not an owner ruling).

## `mini_mmo/Amann_Mini_MMO_V1/docs/SHARDING_EXPERIMENT.md` (2026-11-22; status: historical (dated 2026-11-22; superseded in practice by the experimental two-worker path in TWO_WORKER_GAME_AND_AI_TOGGL)
- Decisions:
  - Engineering decision (author, not labelled owner): keep the existing start-distributed.bat, sim worker, gateway and weather worker unchanged; shipping broken cross-shard hits would be a regression (line 21).
  - "Do not change the working MMO or claim full combat sharding until correctness tests pass" (line 4, stated purpose).
- Open proposals: next milestone is shard ownership plus read-only global frames, cross-worker hit claims and tests, then optional live SHARDS=2 mode (line 21).

## `mini_mmo/Amann_Mini_MMO_V1/docs/SHIP_COMPONENT_BIBLE_V0_2026-11-29.md` (2026-11-29; status: partly superseded; sections 12-13 record later builds (15 and 16) that wire parts into charging and repair. Section 8 no)
- Decisions:
  - Nothing that playtesting may change is hard-coded; rarity levels, size classes, grid sizes, stats, rules and limits are data in packs (section 1 item 1, "owner's rules").
  - Always open-ended: any scale can gain levels; any rule can be added, patched, disabled or removed by a later pack; no entry has a maximum (section 1 item 2).
  - Later packs override earlier ones; file names set the order (section 1 item 3).
  - Pros, cons and interactions are editable data (section 1 item 4).
  - The interior of a ship is private to its captain; the server resolves damage inside (section 1 item 5; section 8 "Rule: only the captain sees a ship's interior layout").
  - Ship size: each class about 5 times the area of the one below; owner said 4 to 6 times; validator warns outside 4 to 6 (section 3, line 28, owner).
  - Rarity starts Common 0 to Legendary 4 with any real-number rank allowed (section 3, colours from the art pack).
  - Rules built in the game: launching needs doors open; charging needs them closed (section 7, line 90, built).
  - Build 15: charging is component-driven through recharge bays; nothing caps the numbers (section 12, line 109, built).
  - Build 16: parts installed in a carrier's hold change its layout; interiors are private; the gateway keeps layouts out of the shared snapshot (section 13, line 112, built).
- Open proposals: whether a component bigger than its hull class is allowed (section 11, line 106, open); exact adjacency formulas, rarity distribution, power routing, heat and coolant, and pipe flow rates are placeholders, not decided (section 11, lines 102-105); rotating parts in the UI and installing into Rooks' own layouts still open (line 112).

## `mini_mmo/Amann_Mini_MMO_V1/docs/TWO_WORKER_GAME_AND_AI_TOGGLE.md` (none in the doc (references build of the two-worker path; monitor repair section undated); status: partly superseded (the two-worker path and performance monitor were later reworked under the build-order plan; the doc i)
- Decisions:
  - Ship AI defaults to OFF; the toggle changes the server Sim and propagates to screens; with AI off, automated steering, auto-gunnery and auto missile firing are disabled (lines 4-5; stated default, author-recorded).
  - Experimental two-worker path is not for public servers; do not deploy (line 12, stated restriction).
  - 75 ms conductor cadence by default (13.3 Hz) with 30 Hz sim dt; do not claim 30 Hz smoothness (line 9, stated).
- Open proposals: none; the doc lists the two-worker restrictions as open (lines 8-14).

## `mini_mmo/Amann_Mini_MMO_V1/docs/WEATHER_AND_MARKET_R12.md` (2026-11-23; status: historical (R12 of 2026-11-23); its next-architecture-step section predates the later weather and MassDrift work.)
- Decisions:
  - none

## `mini_mmo/Amann_Mini_MMO_V1/docs/WEATHER_TROUBLESHOOTING.md` (none; status: current (operational how-to; no date))
- Decisions: none
- Open proposals: none

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/Master-interview-v15.md` (November 25-26 (no year in the file; sections dated "November 25" and "November 26"); status: current for the subjects it covers; the file says it takes precedence over earlier review language; some points are expl)
- Decisions:
  - Q1-3 (line 9): one shared planet initially; continuous surface; groups can meet and compete for crystals and drop into a battle in progress; radiation is primary travel limit.
  - Q4-5 (line 10): Circular Drop is the controlled vertical slice; teams set in lobby, land together, outside entrants excluded.
  - Q6-8 (line 11): consequences continue while a location is empty (energy depletion, crashes, crystallization); certain weather creates crystals; orbit is a menu-based abstraction for now.
  - Q14-16 (line 13): keep a warm replacement worker ready; workers report impending instability; on broker failure, pause with error until recovery (owner's preference).
  - Q17-19 (line 19): standalone carrier fleet mode supplies test assets, labelled and isolated; real-game ships arrive by descent.
  - Q20-21 (line 20): destruction puts hull, parts and cargo at risk; sell minerals for credits or keep in finite, expandable orbital storage.
  - Q22-24 (line 21): direct trades are future work; some parts bind on installation; no return after leaving sortie; dropship can extract full load; abandonment self-destructs remaining ships; crossing from upper atmosphere into orbit is the sole live-world export boundary; modes without evacuation export nothing.
  - Q25-29 (line 22): natural and wreck crystals use same beam; miners earn contributions per second, first come first served against stock; full hold stops mining.
  - Q30-32 (line 23): field transfers support docking, transfer module and jettison/pickup; contracted pickup binds covered cargo.
  - Q33-37 (line 29): hull is identity; blueprint governs visuals, fit, hits, power and salvage; component condition affects performance by percentage; hangars account for loaded mass; nested carriers.
  - Q38-40 (line 30): ship switching is instant; previous ship continues on last heading; base commands: set heading, retarget, dock, self-destruct, select weapon.
  - Q41-44 (line 31): landing sites must be physically reachable; descending ships present in the live world; orbit abstract.
  - Q45-48 (line 32): multicrew can manage power, shields and guns; no descent abort for now; during ascent, reduce throttle and land gently to abort; rescue requires dock request, acceptance and open doors.
  - Q49-52 (line 33): four radiation types create geographic separation; all ships experience same local field; weather service loss freezes last state.
  - Q53-56 (line 34): direct visual detection works; submerged units deferred; include IFF; relays extend allied sensor sharing; owner favours separate altitude layers and lower cross-layer rates.
  - Q57-61 (line 40): server authority; pending requests retained durably on the bus; pending payouts allow other play; pause affected play after authoritative server failure, process accepted commands oldest first before resuming; independent combat continues during settlement-only outage.
  - Q62-64 (line 41): rollback preserves all committed player transactions.
  - Q65-68 (line 42): two reference sessions at original defaults; protect frame rate, motion, input responsiveness and ship rendering; preserve existing ship designs and silhouettes; Circular Drop must demonstrate landing, mining, fighting, mining again and launching.
  - Q69-72 (line 43): owner leads player experience and rules and wants direct bus visibility; first implementation milestone is Circular Drop; architecture tests belong inside that milestone.
  - Radiation consumption table (line 94-98; "owner rulings, November 25 follow-up"): same colour 100% weapon and 100% energy; adjacent colour 67%; opposite 34%.
  - Players can change core radiation type in orbit (line 100).
  - Symmetric table supersedes the historical asymmetric matchup for these two statistics (line 100).
  - Players may land during storms and see live weather in descent (line 102).
  - Flight endurance: battery 100 s matched -> 67 s adjacent -> 34 s opposite; artificial dropship protection halves mismatch penalty; 100/83.5/67 under one protective field (line 110).
  - Mining beam: radiation modifier applies to crystal health; no change in mineral yield per point of health specified (line 112).
  - Overlap: native radiation stays in effect; only the first artificial field covering a location affects a unit there; later overlapping fields add no protection (line 116).
  - Field handoff: when active artificial field stops covering a location, next-oldest still covering takes effect immediately; with none, only native radiation (line 120).
  - Q1-17 batch (lines 126-142): everyone within the field receives its effect incl. enemies (1); first artificial field applies regardless of allegiance (2); emitter colour can contradict ship and give negative effect (3); rotation depends on module (4); projection is horizontal (5); recharge allocation depends on modules (6); native radiation changes when boundary passes ship centre; mild damaging discharge along seam (7); core mismatch percentages fixed; storm severity changes interference (8); extraction depends on passing orbital window (9); surface radiation has own altitude layer; ships may climb above at high energy cost (10); weather reactions create small crystals (11); orbital map zoom into live weather; in-game forecasts deferred (12); one selected reactor/core radiation type applies across the ship for now (13); mining-beam path behaviour deferred (14); special weapons grow or weaken with time in radiation type; crossing bonuses rare (15); starter beam flat response (16); selecting core radiation type in orbit is free (17).
  - Follow-up 18-29 (lines 152-163): try the additional half-strength penalty for contradictory artificial radiation as provisional playtest tuning (18); terrain blocks artificial projection (19); rotation is fast (20); recharge serves allies only; artificial effects apply to everyone in active field (21); starter beam gets universal 100/67/34 (22); planet rotates under the orbital window; landing on far side gives more time (23); ship must reach orbit before extraction window closes (24); supply ships may descend outside window and remain until next window (25); timing proposal 20 min available / 20 min unavailable (26); Circular Drop includes an orbital window (27); pause on weather service failure (28); approves bus diagnostic view with historical timestamps (29).
  - Follow-up 30-37 (lines 184-191): halve remaining effectiveness for the harmful artificial-field case; 17% accepted (line 360 confirms) (30); gimballed aiming slower than hull rotation (31); 20 min available, 20 min unavailable, repeating every 40 min (32); ship missing window returns to surface (33); supply ships flown by other players; orbital gateway of crystals orbiting planet provides passage (34); whole-planet pause during weather outage: pauses movement, combat, mining, energy drain and extraction countdown together (35); additional windows available to everyone; announced closing times honoured (36); Circular Drop teams start in same native radiation type (37).
  - Answers 38-47 (lines 206-218): outer radiation shell impassable outside gateway passage (38, supersedes damaged traversal); gateway of multiple crystal-built stations in a circle (line 209); approves ascent guidance showing reachable corridor and ETA (39); ships without dropship-capable ascent must be carried (40); manual control preserved when window missed; pilot returns to surface (41); combat allowed during ascent/descent; gateway cannot be touched (42); explicit prohibition on traversing outer shell (43); tentatively accepts mixed deliveries (44); field-selectable recharge access thresholds (example 25/50/75/99) (45); generation cannot keep up with planetary shield drain; stored energy depleted (46); approves short synchronized countdown before resuming planet after recovery (47).
  - Answers 48-54 (lines 232-237): recharge thresholds use supplying ship's remaining energy and are adjustable (48); 99% concerns supply access, not a recipient charge ceiling (49); both atmospheric and orbital supply variants supported (50-51); physical supply cargo dropped in a predesignated area (52); players may remain on high-altitude plane to escort or ambush (53); station ring is a huge opening (54).
  - Answers 55-62 (lines 243-250): delivery completion is contract-specific; heavy items need landing (55); yes to proportional payment or contract-defined partial acceptance (56); requester may propose new drop area; pilot must accept (58); cheapest airdrop uses parachute, crystallizes on ground impact (59); recharge tiers cumulative (60); support contracts may temporarily authorise recipients outside groups (61); "fleet" means clan; use "personal ships"; clan membership does not grant control (62).
  - Answers 63-70 (lines 260-267): server-held purchase funding restricted to agreed supplies (63); partial delivery acceptable only as one load (64); loss and reimbursement contract-dependent (65); agreed airdrop fulfils obligation when correctly dropped in area; recipient absence or failure to catch does not invalidate; later crystallization does not reverse (67); orders can specify primary/secondary/tertiary items; no purchasable acceptable item voids the order (68); guaranteed energy takes priority over ordinary supply controls (69); control of another player's ships is a unique fleet-operation or mission permission, outside contracts; clan membership does not grant it (70).
  - Answers 71-76 (lines 309-314): live order: requester buys and reserves supplies immediately, assigns pilot "Bob" who collects identified items under requester's account (73; supersedes deposit-funded purchasing); requester-set maximum ship reimbursement amount (72); ship-loss exclusions: self-destruct and deliberate destruction excluded, proposed (74); airdrop completion judged by release location (75); tentatively accepts proportional payment for guaranteed energy delivered and refund of unearned remainder (76, proposed default).
  - Correction to Q71 (lines 340-342): single-load delivery fee is all-or-nothing; genuine tracked attempt earns full fee even if failed; not prorated; ship reimbursement separate; owner reiterates modularity and scalability (lines 340-342).
  - Confirmed (line 354): destroyed parts create crystal mineral pool equal to 50% of original material value, conditional on rule staying modular and changeable; do not apply 50% again when granting mined material.
  - Confirmed (line 360): 17% accepted for harmful artificial-field rule, superseding 16%; effects must be visible to players (line 360).
  - Delivery attempt (line 366): pilot must genuinely get into position to try delivery; travelling or retreating alone must not earn fee (owner agreed).
  - Worker scaling (lines 386-387): two active combat sim workers are the reference test configuration; production must spawn additional combat, cargo and service workers independently as demand changes; dynamic scaling is a requirement; two is not a permanent limit.
- Open proposals: many items are explicitly awaiting owner or open, e.g. line 104 (owner's sentence ended), 128-131 (contradictions and rotation), 140-141, 159-160 (window schedule and population thresholds), 162 (outage clock), 216-224 (recharge tiers; cumulative eligibility; "awaiting owner confirmation"), 256 (deposit restrictions not yet approved), 287 (loss template "unapproved"), 319-322 (divisible vs complete lot recommendation), 366-372 (approach area, ambush, distance threshold: not approved), and lines 152-154 and 15 items "not established owner rule" (line 222, 99% ceiling).

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/Master-interview.md` (2026-11-25 (interview answers 1-72), with follow-up rulings dated 2026-11-25 to 2026-11-26; status: current for the answers it records as of 2026-11-26; partly superseded within itself (answer 57 deposit model superseded)
- Decisions:
  - L3: Record of design decisions and recommendations; takes precedence over earlier review language where scope matches.
  - L9 (answers 1-3, Nov 25): one shared planet initially; continuous surface; groups can meet, compete for the same crystals and drop into a battle already in progress; radiation is the primary limit on travel.
  - L10 (answers 4-5): Circular Drop is the controlled vertical slice; teams set in the lobby; participating players land together; outside entrants excluded; live drop-in rule applies outside the slice.
  - L11 (answers 6-8): consequences continue while a location is empty (energy depletion, crashes, crystallisation); certain weather interactions create crystals or events; orbit is a menu-based abstraction for now.
  - L12 (answers 9-13): owner delegates service boundaries, conductor role, worker ownership and cross-worker arbitration; use MassDrift as reference; preserve R15.
  - L13 (answers 14-16): keep a warm replacement worker ready; workers report impending instability; on broker failure the owner's preference is pause with an error until recovery.
  - L19 (answers 17-19): standalone carrier fleet mode supplies test assets, labelled and isolated; real-game ships currently arrive by descent.
  - L20 (answers 20-21): destruction puts hull, parts and cargo at risk; players can sell minerals for credits or keep them in finite, expandable orbital storage.
  - L21 (answers 22-24): direct trades are future work; some parts may bind on installation; no return after personally leaving the sortie; a dropship can extract a full load while its pilot stays planetside; choosing abandonment self-destructs remaining ships; crossing from upper atmosphere into orbit is the sole live-world export boundary; menu access at departure is distinct from making cargo spendable.
  - L22 (answers 25-29): natural and wreck crystals use the same beam; avoid counting an intact recovered item twice; miners earn their own contributions per second; requests granted first come first served against remaining stock; a full hold stops mining.
  - L23 (answers 30-32): field transfers support docking, a transfer module and physical jettison/pickup; a contracted pickup by B for A binds covered cargo; otherwise B acquires cargo on handoff.
  - L29 (answers 33-37): hull suggested as identity; blueprint governs visuals, spatial fit, hits, power and salvage; component condition affects performance by percentage; hangars count loaded mass; nested carriers allowed.
  - L30 (answers 38-40): ship switching is instant; previous ship continues on its last heading; base commands: set heading, retarget, dock, self-destruct, select weapon.
  - L31 (answers 41-44): landing sites must be physically reachable; descending ships are present in the live world; surface detection needs range, altitude and orientation or shared contacts; orbit remains abstract.
  - L32 (answers 45-48): multicrew can manage power, shields and guns; no descent abort for now; during ascent reduce throttle and land gently to abort; low-altitude hops need delivered replacement energy; rescue requires dock request, acceptance and open doors.
  - L33 (answers 49-52): four radiation types create geographic separation affecting energy drain and weapon effectiveness; all ships experience the same local field with equipment-specific consequences; player-made permanent environmental changes deferred; weather service loss freezes its last state.
  - L34 (answers 53-56): direct visual detection works, submerged units deferred; include IFF; relays extend allied sensor sharing; owner favours separate altitude layers with lower cross-layer data rates (interface delegated).
  - L40 (answers 57-61): server authority; retain pending requests durably; pending payouts allow other play and use of settled funds, subject to one active session and confirmed departure; after authoritative server failure pause affected play, restore fallback and process accepted commands oldest first before resuming; independent combat continues during settlement-only outage.
  - L41 (answers 62-64): viewer priorities: bus congestion, command path, service failures, ownership lookup; rollback preserves all committed player transactions.
  - L42 (answers 65-68): two reference sessions at original defaults (solo with AI, four-player local test); protect frame rate, motion, input responsiveness, latency and ship rendering; preserve existing ship designs and silhouettes; Circular Drop must demonstrate landing, mining, fighting, mining again and launching ships.
  - L43 (answers 69-72): adopt a candidate for demonstrable modularity, performance, capability or better behaviour; owner leads player experience and rules and wants direct bus visibility; first implementation milestone is Circular Drop; architecture tests belong inside that milestone.
  - L94-98 (Nov 25 ruling table): relative to ship's selected core, same colour = 100% base weapon effectiveness and 100% energy efficiency; either adjacent colour = 67%; opposite colour = 34%. Supersedes the asymmetric environmental matchup for these two statistics.
  - L100 (Nov 25 ruling): players can change their core radiation type in orbit (permanent identity and physical form of core open).
  - L102 (Nov 25 ruling): players may land during storms and see live weather during descent; storm reactions usually occur along the front touching a different radiation type; dropship modules can protect or recharge their units; coverage can be 360 degrees or trade arc width for longer directional support.
  - L110 (Nov 25 clarification): at identical throttle and load, 100 s matched-colour flight, 67 s adjacent, 34 s opposite; artificial dropship protection keeps underlying type and halves the mismatch penalty; under one protective field base effectiveness and energy efficiency 100%, 83.5% and 67%; recharge excluded.
  - L112 (Nov 25 clarification): mining-beam damage modifier applies to crystal health; no change in mineral yield per point of health specified; these rulings supersede open energy-accounting and beam-effect entries.
  - L116 (Nov 25 clarification): native radiation remains at a location; only the first artificial field already covering a location affects a unit there; later overlapping fields add no protection; two overlapping protective cones in opposite radiation give 67%. (Emitter turn "very slowly" here is superseded by answers 20 and 31, see L154 and L185.)
  - L120 (Nov 25 ruling): when the active artificial field stops covering a location, the next-oldest covering artificial field takes effect immediately; with none, only native radiation applies.
  - L126 (answer 1): everyone within the dropship or its field receives the field effect, including enemies.
  - L127 (answer 2): first artificial field covering the location applies regardless of allegiance; immediate handoff to next-oldest still applies.
  - L128 (answer 3): emitter colour can contradict the ship (negative or positive effect); the earlier beneficial-only table is conditional.
  - L129 (answer 4): rotation depends on the module; hull-mounted and gimballed emitters possible.
  - L130 (answer 5): projection is horizontal, no upward or downward aiming.
  - L131 (answer 6): recharge allocation depends on modules; dropships use their installed allocation; manual prioritisation may suit larger multicrew vessels.
  - L132 (answer 7): native radiation changes when a boundary passes the ship's centre; each boundary gives a mildly damaging discharge zone; lingering or repeat crossing remains dangerous.
  - L133 (answer 8): core mismatch percentages remain fixed; storm severity changes interference and number of triggered effects.
  - L134 (answer 9): extraction depends on a passing orbital window; missing it leaves players planetside until it returns; repeated purchased supply deliveries can sustain survival; radiation discourages long-distance travel and concentration of differently outfitted fleets.
  - L135 (answer 10): surface radiation occupies its own altitude layer; ships may climb above it at high energy cost.
  - L136 (answer 11): weather reactions can create small crystals (historical rule recovery still open).
  - L137 (answer 12): orbital map supports zooming into current live weather before committing; in-game forecasts deferred; third-party forecasting a possible future.
  - L138 (answer 13): one selected reactor or core radiation type applies across the whole ship (weapons, shields, energy, thrusters); mixed independently typed equipment is future scope.
  - L139 (answer 14): detailed mining-beam path behaviour deferred.
  - L140 (answer 15): special weapons primarily grow or weaken with time spent in a radiation type; crossing bonuses rare; details delegated.
  - L141 (answer 16): starter beam has a flat, predictable response.
  - L142 (answer 17): selecting the core radiation type in orbit is free.
  - L152 (answer 18): try the additional half-strength penalty for contradictory artificial radiation (provisional playtest tuning); earlier beneficial-field example remains.
  - L153 (answer 19): terrain blocks artificial projection; no terrain penetration; horizontal projection still applies.
  - L154 (answer 20): rotation is fast; fast hull rotation recorded as latest direction.
  - L155 (answer 21): recharge serves allies only; artificial radiation effects apply to everyone within the active field regardless of allegiance.
  - L156 (answer 22): starter mining beam receives the universal ship-level 100% / 67% / 34% effectiveness; flat response beyond that.
  - L157 (answer 23): planet rotates under the orbital window; landing on the far side gives more time; delaying extraction is a push-your-luck trade-off.
  - L158 (answer 24): ship must reach orbit before its extraction window closes; beginning ascent before closure is insufficient.
  - L159 (answer 25): supply ships can descend outside the window, take substantial damage and remain until the next window.
  - L160 (answer 26): initial timing proposal 20 minutes available then 20 minutes unavailable (confirmed as timing at L186).
  - L161 (answer 27): Circular Drop includes an orbital window.
  - L162 (answer 28): pause on Weather service failure (supersedes continue-with-frozen-weather proposal).
  - L163 (answer 29): approves the proposed bus diagnostic view with historical timestamps; includes message traffic, queue age, failures and ship trace with worker, latest command, native radiation and active emitter.
  - L184 (answer 30, Nov 26): halve remaining effectiveness for the harmful artificial-field case, replacing the earlier additive reduction to 1%; owner described as 16%; exactly half of 34% is 17% (later accepted, see L360).
  - L185 (answer 31, Nov 26): gimballed aiming slower than hull rotation; fixed emitters follow hull; rates per module, tested in play.
  - L186 (answer 32, Nov 26): start with 20 minutes available and 20 minutes unavailable, repeating every 40 minutes (timing confirmation).
  - L187 (answer 33, Nov 26): a ship missing its extraction window must return to the surface.
  - L188 (answer 34): supply ships are flown by other players; the orbital gateway (crystal-built, orbits the planet) provides passage; the outer layer is a merged radiation field.
  - L189 (answer 35): pause the whole planet during the Weather outage, approving pausing movement, combat, mining, energy drain and extraction countdown together.
  - L190 (answer 36): additional windows available to everyone; accept advance announcements; honour announced closing times when population falls.
  - L191 (answer 37): Circular Drop teams start in the same native radiation type.
  - L208 (answers 38 and 43, Nov 26): merged outer radiation shell is impassable outside the gateway passage; traversing the shell is explicitly prohibited (supersedes earlier damaged-traversal proposals); supply crews travel sideways in smaller atmospheric supply ships.
  - L209 (owner revision): the orbital gateway consists of multiple crystal-built stations arranged in a circle; exact passage geometry open.
  - L210 (answer 39): approves ascent guidance showing a reachable corridor and estimated arrival time.
  - L211 (answer 40): ships without dropship-capable ascent technology must be carried; ships designed for particular operating regions.
  - L212 (answer 41): manual control preserved when the window is missed; pilot returns to surface.
  - L213 (answer 42): combat permitted during ascent and descent; the gateway cannot be touched; all ships in the high-altitude transition share one plane.
  - L215 (answer 44): tentatively accepts mixed deliveries of replacement ships, ammunition, repair parts and energy within cargo limits.
  - L216 (answer 45): field-selectable recharge access with example thresholds under 25 squad, under 50 faction, under 75 fleet, under 99 allies.
  - L217 (answer 46): generation cannot keep up with planetary shield drain; generation continues but stored energy depleted.
  - L218 (answer 47): approves a short synchronised countdown before resuming the planet after recovery.
  - L232 (answer 48): recharge access thresholds use the supplying ship's remaining energy and are adjustable.
  - L233 (answer 49): the 99% figure concerns supply access, not an approved recipient charge ceiling.
  - L234 (answers 50-51): both supply designs supported (expensive ships do atmospheric and orbital transit; cheaper craft released from carriers and rely on carriage); outer shell impassable outside passage.
  - L235 (answer 52): physical supply cargo dropped into a predesignated area may be intercepted or collected; existing contracts govern covered cargo.
  - L236 (answer 53): players may remain on the shared high-altitude plane to escort or ambush supply traffic while sustaining energy.
  - L237 (answer 54): the station ring creates a huge opening, miles wide.
  - L243 (answer 55): delivery completion and method are contract-specific; airdrops have quantity and item-type limits; heavy items need landing and physical unloading or suffer damage.
  - L244 (answer 56): partial delivery handling belongs in the contract; no universal proportional-payment default approved.
  - L245 (answer 57, superseded by answer 73 at L311): supply jobs use requester deposit.
  - L246 (answer 58): requester may propose a new drop area; delivery pilot must accept the change.
  - L247 (answer 59): cheapest cargo drop uses a parachute and can be caught by a ship; if it hits the ground it crystallises (specific to that pod type).
  - L248 (answer 60): recharge-access tiers are cumulative.
  - L249 (answer 61): support contracts may temporarily authorise recipients outside the supplier's normal groups.
  - L250 (answer 62): fleet means a clan of players; "personal ships" means one player's collection; clan membership alone does not establish permission to control another player's ships.
  - L260 (answer 63): approves server-held purchase funding restricted to the agreed supplies.
  - L261 (answer 64): partial delivery acceptable only if it can be in one load (meaning open).
  - L262 (answer 65): loss and reimbursement rules must be contract-dependent; owner requests an initial contract design pass.
  - L263 (answer 66): delivery-fee reservation and release delegated for recommendation.
  - L264 (answer 67): an agreed airdrop fulfils its obligation when correctly dropped within the designated area; recipient absence, death or failure to catch does not invalidate; supersedes the earlier idea that crystallisation fails an airdrop.
  - L265 (answer 68): orders may specify primary, secondary and tertiary acceptable items; lower-grade replacements may supply equivalent energy; if no acceptable item can be bought the order is void; unlisted substitutions need an amendment.
  - L266 (answer 69): contractually guaranteed energy takes priority over ordinary supply controls within the accepted obligation.
  - L267 (answer 70): permission to control another player's ships is a unique fleet-operation or mission permission outside contracts; clan membership does not grant it.
  - L310 (answer 72, owner proposal): requester-set maximum ship reimbursement amount for pilot acceptance (recommend recording cap, funded separately).
  - L311 (answer 73): orders are live; requester buys and reserves supplies immediately, assigns pilot and authorises pickup of identified items only; supersedes the deposit-funded workflow.
  - L313 (answer 75): airdrop completion judged by where cargo is released; drift, missed catch and ground crystallisation do not reverse completed release-based delivery.
  - L314 (answer 76): tentatively accepts proportional payment for actual guaranteed energy delivered and refund of the unearned reserved remainder after an unrecoverable interruption (proposed default subject to contract terms).
  - L340 (owner correction, Nov 26): for a single-load contract the delivery fee is all-or-nothing; a genuine tracked delivery attempt earns the full fee even if it fails; not prorated; supersedes the ten-cell/eight-delivered example and the single-load partial-payment default; successful delivery is sufficient evidence of an attempt; does not change guaranteed-energy metering.
  - L342 (owner, Nov 26): ship-loss reimbursement remains a separate obligation with the requester-set maximum accepted by pilot; earning a delivery fee does not establish ship reimbursement or refund purchased cargo; owner reiterates modularity and scalability as requirements.
  - L354 (owner confirmed, Nov 26 EGM re-review): destroyed parts create a crystal mineral pool equal to 50% of original material value; conditional on rule remaining modular and changeable; do not apply the 50% wreck conversion again when granting mined material.
  - L360 (owner accepts, Nov 26): 17% accepted where the harmful artificial-field rule halves 34%; supersedes 16%; effects must be visible to players.
  - L366 (owner agrees): a pilot must genuinely get into a position to try delivery; travelling or retreating alone must not automatically earn the fee.
  - L368 (restated, Nov 26): single-load rule all-or-nothing; a qualifying genuine tracked attempt earns the full fee even if unsuccessful; valid airdrop completion remains contracted release in the designated area.
  - L382 (Nov 26 owner resolution): closes the 16-versus-17 question and selects the 50% wreck conversion basis.
  - Open proposals (awaiting owner, marked as recommendations or open in the file): L52-57 architecture authority table "for approval" (gateway, conductor, workers, weather, contracts, inventory, operations); L59 transport proposal (NATS for snapshots, JetStream for durable commands); L63 mining math (starter beam 50% recovery marked unapproved tuning); L65 failure drill; L87-88 review proposals; L144-145 architecture implications; L220-224 recharge recommendation (99% interpretation is a recommendation, not an owner rule); L239-256 contract and supply interfaces; L269-305 contracts first-pass recommendations (defaults marked unapproved, incl. deposit design L256 and loss template L287); L319-322 divisible vs complete-lot recommendation; L330-346 Contracts service recommendation; L366-372 delivery qualification (distance threshold and early-interception exception NOT approved, L366/L370/L372); L104 (in-flight weapon weakening, mining beam interaction; no balance numbers approved); L195 "orbital gateway" vs "client connection service" terminology (review implication); L197 orbital-window service outputs (proposal); L201 open gateway questions; L106 modular boundary proposal; L71-86 radiation questions (owner's questions to be answered, not decisions).

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/README.md` (2026-11-26 (updated); status: historical index. It says the notes are historical snapshots and that the current handoff holds precedence.)
- Decisions:
  - none
- Open proposals: none

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/bus-review/REPORT.md` (2026-11-26 (header says "November 26, 2026"); status: current as of 2026-11-26; its own verdict is "no clean implementation-readiness verdict yet".)
- Decisions: none (the design selections it reports are review-spec choices, not owner rulings; line 44 says owner decisions and frozen review snapshots remain preserved).

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/bus-review/SPEC-reviewed-v1.md` (2026-11-26; status: current as a proposal only; the file says it is not implemented and not accepted; it defers to CIRCULAR_DROP_OWNER_RESOL)
- Decisions:
  - none attributed to the owner in this file. Its "Selected" architecture choices (lines 25-30: SQLite journal over the bus; separate cargo process) are the author's selections, marked "Selected release topology", not owner rulings.
- Open proposals (awaiting review, per the file):
  - L184-186: acceptance and physical test lists are not yet passed.
  - L196: final descent/ascent presentation, collision mapping, orbit UI extraction, multi-host failover, hangar geometry and same-planet cargo partition splitting need bounded follow-up designs.
  - L188: performance gate of no more than 10% deterioration is an engineering proposal, not an owner-approved threshold.

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/bus-review/SPEC-reviewed-v2.md` (2026-11-26 (stated in L3); status: proposed; reviewed by goldfish review (see its block); no runtime acceptance claimed)
- Decisions: none. The file states no owner ruling. It cites "owner resolutions" (CIRCULAR_DROP_OWNER_RESOLUTIONS.md) as the latest gameplay authority (L9), which was not read here.
- Open proposals:
  - L5: More cargo workers serve different planet/economy partitions; splitting one planet's economy is a later gated migration (proposal)
  - L48: Initial test accepts only a server-created default-extractor-v1 grant for isolated test assets; supply contracts, progress insurance and policy amendments are future
  - L133: Warm spare process proposed, with fencing requirement
  - L163: Ascent is a test overlay of 12 logical seconds; final visual and altitude path not designed
  - L217: Full slice not implementation-ready (descent/ascent presentation, collision mapping, orbit UI extraction, multi-host failover, arbitrary hangar geometry, same-planet partition splitting)
  - L209: Performance gate (no more than 10% deterioration in frame or input p95) is an engineering proposal, not measured

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/bus-review/codebase-v1.md` (none (Stage 9 review of CIRCULAR_DROP_BUS_SPEC.md); status: historical (review of an earlier spec draft; its recommended next step is a Phase B adapter contract))
- Decisions: none
- Open proposals:
  - CB9-1 to CB9-4 and CB9-5 (Blocker): authentication transport, InventoryStore.operation adaptation, recovery epochs versus retry identity, identifier length; the review asks for these to be resolved before another readiness pass (awaiting author fix; not owner decisions).

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/bus-review/goldfish_review_report.md` (none (review of SPEC-reviewed-v1 to v2); status: historical; the file says repairs are documentation only, with no game-source fixes or runtime passes)
- Decisions:
  - L3: Repairs were applied to documentation "under the owner's standing authorization" (owner standing authorization for documentation repairs, as stated)
- Open proposals: none beyond the findings listed (residual Major findings recorded in REPORT.md, not read here)

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/bus-review/readiness-v1.md` (none; status: historical. Superseded by readiness-v2.md (same folder), which closes IR-B-02 to IR-B-04 and IR-B-06 in design and partl)
- Decisions:
  - none
- Open proposals: none beyond the six Major findings, which are review findings awaiting repair

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/bus-review/readiness-v2.md` (none; status: historical review; it re-audits readiness-v1.md and states which IR findings were closed in design.)
- Decisions:
  - none
- Open proposals:
  - Findings IR-R1 to IR-R3 (lines 16-32) await repair

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/bus-review/style-v1.md` (none; status: source material; review of a draft, no decisions.)
- Decisions:
  - none

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/bus-review/style-v2.md` (none; status: historical (style re-audit of an earlier draft))
- Decisions: none
- Open proposals: none

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/conductor-integration/REPORT.md` (2026-11-26; status: historical (checkpoint of 2026-11-26); says it is not an EGM PASS.)
- Decisions:
  - none

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/conductor-integration/adapter-audit.md` (2026-11-26; status: historical (dated 2026-11-26; the hostile-worker gate is still described as open in the doc))
- Decisions: none (reviewer and parent findings; no owner ruling). The doc states no production readiness or performance parity is asserted (line 43).
- Open proposals: the hostile-process finding remains open; shared conductor bearer credential, unsigned replies and same-user filesystem access remain (lines 30, 43).

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/conductor-integration/audit-tests.txt` (none; status: source material (test log; point-in-time output).)
- Decisions: none.
- Open proposals: none.

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/conductor-integration/lobby-tests.txt` (none; status: source material (test log).)
- Decisions: none.
- Open proposals: none.

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/conductor-integration/server-tests.txt` (none; status: historical (one test run; no date))
- Decisions: none
- Open proposals: none

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/conductor-integration/tests.txt` (none; status: historical (test log snapshot, undated))
- Decisions: none
- Open proposals: none

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/STATUS.md` (none (refers to a consolidated review); status: historical (pointer to a consolidated review; no date))
- Decisions: none
- Open proposals: none

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/comprehension_report.md` (none; status: historical review finding against HANDOFF.md at the time; the repairs are not shown in this file)
- Decisions: none (the review records gaps; the file states no owner ruling)
- Open proposals: L23-25 and L34 (define the R15 reference and the radiation type mapping and initial subset before implementing; recommended next step)

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/consolidated_review_report.md` (2026-11-26 (file states "November 26, 2026, owner timezone"); status: historical review snapshot ("preserved review snapshot"); its open actions were partly closed by later owner resolutions)
- Decisions: none new. It cites already-settled owner decisions: "Settled 50% wreck conversion and 17% harmful effectiveness are not reopened" (line 41) and that confirmed unencumbered cargo follows the default extractor allocation (line 63), which trace to the owner interview.
- Open proposals: actions A1-A6 are open review actions, not owner decisions; line 132 says isolate "actual gameplay-policy gaps", notably next-round roster retirement after permanent disconnect, for owner decision (not yet asked).

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/critic_report.md` (none (reviews HANDOFF.md of the 2026-11-26 Circular Drop review cycle); status: historical review of the 2026-11-26 handoff; findings are open as stated in later stage files)
- Decisions:
  - L43: recommendation to continue "the already authorized interface and baseline work" (refers to an authorization given earlier; the authorization itself is not in this file)
- Open proposals:
  - D7-1 / ST7-1: add a bounded alternatives evaluation (stream with checkpointed consumers vs database/outbox; co-located vs separate cargo authority)
  - D7-2: define a disconnect/reconnect lifecycle and next-round barrier outcome (undecided policy)
  - SY7-1 to SY7-3: evidence labels and wording changes (recommendations)

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/implementation_readiness_report.md` (none (reviews HANDOFF.md lines 118-130, the 2026-11-27 handoff); status: historical review of the 2026-11-27 handoff text. The findings may be stale after later handoff edits.)
- Decisions:
  - none (the report cites owner records, for example Master-interview-v15 lines 158, 191 and 211-214, as sources but does not add rulings)
- Open proposals:
  - IR9-1 to IR9-4 and CB9-1 to CB9-5 (per-file specification, ordering, durability protocol, radiation and window acceptance table, orbital UI reuse, mining numeric representation) await the engineering specification
  - SY9-1 and SY9-2 wording nits (calibrate acceptance wording)

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/intermediate_zoom_out_report.md` (none (Stage 8, reviews HANDOFF.md of the 2026-11-26 cycle); status: historical review; all listed findings still marked open in the file)
- Decisions:
  - L7: "Scalable ownership, durable economic outcomes and recovery are explicit owner requirements" (as stated by this review of the handoff)
  - L7: The target rejects a replacement game and keeps the preserved combat game as the base (owner requirement as stated)
  - L13: The owner interview (Master-interview-v15.md, lines 158, 191, 211-214, not read here) specifies: same-native-radiation starts; orbital arrival before window closure; manually controlled return after missing the window
- Open proposals:
  - Z8-1: compact milestone boundary and reference map for the minimum slice
  - Z8-2: bounded reconnect and round-reset contract (undecided policy; may be declared an acceptance dependency)
  - Z8-3: name the reusable transaction primitive and existing cargo candidate; select or bound a durability route

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/protocol/agents/bootstrap_orchestrator.md` (none; status: source material (agent prompt persona).)
- Decisions:
  - none

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/protocol/agents/codebase_details.md` (none; status: source material (process prompt for the EGM review cycle; no owner decision))
- Decisions:
  - none
- Open proposals: none

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/protocol/agents/comprehension.md` (none; status: source material (agent instructions, not a project document))
- Decisions: none
- Open proposals: none

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/protocol/agents/design_critic.md` (none; status: source material (process prompt for the EGM review cycle))
- Decisions:
  - none
- Open proposals: none

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/protocol/agents/implementation_readiness.md` (none; status: source material (reviewer persona prompt, not a project decision).)
- Decisions: none.

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/protocol/agents/inventive_catalyst.md` (none; status: source material)
- Decisions: none
- Open proposals: none

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/protocol/agents/structural.md` (none; status: source material (review tooling).)
- Decisions: none.
- Open proposals: none.

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/protocol/agents/style.md` (none; status: source material (process prompt for the EGM review cycle))
- Decisions:
  - none
- Open proposals: none

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/protocol/agents/synthesizer.md` (none; status: source material (review protocol).)
- Decisions:
  - none
- Open proposals: none

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/protocol/agents/zoom_out.md` (none; status: source material (agent prompt persona).)
- Decisions:
  - none

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/protocol/docs/codex.md` (none; status: source material (third-party tool guidance, not a project decision).)
- Decisions: none.

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/protocol/resources/document_standards/feature-spec-standard.md` (none; status: current as a process standard)
- Decisions: none (no owner decision; it is a process standard)

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/protocol/resources/document_standards/heilmeier-standard.md` (none; status: current (standard document; no date))
- Decisions: none stated as an owner ruling. The standard defines the bar for project proposals (core principle, lines 6-11), not an owner decision.
- Open proposals: none

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/protocol/resources/document_standards/implementation-readiness-standard.md` (none; status: current (no date; standard text))
- Decisions:
  - Line 14: Zero-decision rule: a plan must leave zero design or architectural choices to the implementer (standard rule, not attributed to the owner).
  - Line 22: Plans must partition work into incremental phases, each leaving the codebase stable, buildable and testable (standard rule).
- Open proposals: none

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/protocol/resources/document_standards/re-implementation-standard.md` (none; status: current (standard text, undated).)
- Decisions:
  - none

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/protocol/resources/document_standards/zoom-out-standard.md` (none; status: source material.)
- Decisions: none.
- Open proposals: none.

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/protocol/resources/execution_instructions.md` (none; status: source material (tooling).)
- Decisions: none (the file contains workflow rules for the tooling, not owner decisions).
- Open proposals: none.

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/protocol/skills/egm-review-loop/SKILL.md` (none; status: current as a process definition)
- Decisions: none (process rules only; the owner is not named as deciding any game rule)

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/protocol/skills/egm-review/SKILL.md` (none; status: source material (review protocol).)
- Decisions:
  - none
- Open proposals: none

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/stage5-catalyst.md` (none (stage 5 of an EGM review; cites a 2026-11-26 review file); status: historical (stage 5 result for an earlier review cycle; its own text says it does not certify readiness))
- Decisions:
  - Line 7: The approved planet-wide authoritative/weather pause is a stated consistency policy (the doc calls it approved; the owner approval itself is not restated here).
  - Line 7: Settlement-only outages may delay payouts while unrelated combat continues (stated distinction, as recorded by the reviewer from HANDOFF.md).
  - Line 7: Undefined contract obligations may be deferred without freezing independent engineering work (stated distinction).
- Open proposals: none

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/stage5-zoom.md` (none (reviews HANDOFF.md lines 1-130); status: historical review of the 2026-11-27 handoff.)
- Decisions:
  - none (the review quotes owner-record lines 191, 158 and 211-214 as support, not as new rulings)
- Open proposals:
  - Z5-1: define the minimum slice list (same-native starts, supported efficiency cases, orbital-arrival and window validation, missed-window return, coherent pause)
  - Z5-2: add a reuse map naming InventoryStore.operation as the reusable receipt primitive

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/stage7-design.md` (none (reviews HANDOFF.md lines 1-117); status: historical (review of an earlier handoff version))
- Decisions: none
- Open proposals:
  - D7-1: add a short alternatives section (durable stream with checkpointed consumers versus authoritative database/outbox; co-location versus separate cargo authority) (recommendation).
  - D7-2: add a disconnect and reconnect lifecycle contract for the all-player readiness barrier (recommendation; owner policy not yet stated).

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/stage7-structural.md` (none (stage 7 of the 2026-11-26 review run); status: historical review finding; the consolidated review (A2) carries it forward.)
- Decisions: none.
- Open proposals: ST7-1 recommends adding a comparison of stream-backed durable acceptance vs database journal/outbox (awaiting engineering/owner decision on the design, not decided here).

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/stage7-style.md` (none; status: historical review; same content as the style section of critic_report.md)
- Decisions: none
- Open proposals: SY7-1 to SY7-3 (recommended editorial corrections)

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/stage9-codebase.md` (none (reviews HANDOFF.md lines 118-130); status: historical. It is the same appended content as the codebase section of implementation_readiness_report.md.)
- Decisions:
  - none
- Open proposals:
  - CB9-1 to CB9-5 (see the implementation_readiness_report.md block)

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/stage9-readiness.md` (none (Stage 9 review; references docs/HANDOFF.md and the 2026-11-26 EGM review; no date line in file); status: current for its scope (review of HANDOFF.md section; the reviewed handoff is not in this group).)
- Decisions:
  - Line 27: states that HANDOFF.md lines 45, 48 and 68 already settle physical unloading, independent departure states and whole-planet/window pause; "those decisions should not be reopened" (reviewer's reading of settled owner decisions, referenced from HANDOFF).
  - Line 67: no finding requests renewed approval for the settled 50% wreck conversion, 17% harmful effectiveness, whole-planet pause, independent extraction, or the distinction between menu access and personal departure (reviewer's statement that these are settled).
  - Open proposals: none in this file as owner items; the four Major findings are open review corrections (not owner decisions).

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/stage9-style.md` (none; status: historical (stage 9 review of HANDOFF.md lines 118-130))
- Decisions: none
- Open proposals: calibrate two acceptance and release wordings in docs/HANDOFF.md (lines 9-29, reviewer recommendations, not approved)

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/supplemental-source-audits.md` (none (two fresh-context audits that preceded the canonical five-stage run, referencing round.js and cargo-service.js); status: historical audit snapshot of candidates round.js and cargo-service.js, which the file says were unwired at audit time)
- Decisions:
  - L21: Policy boundary: enforce test-only unencumbered cargo admission; a failed contract lookup must not be treated as "no contract" (reviewer recommendation)
  - L38: "Resolve the lifecycle/API failures and define the fenced commit/recovery contract before wiring the candidates into R15" (recommendation)
  - L34: "Advanced contracts, insurance and AI are deliberately deferred and not defects" (stated by the gameplay reviewer)
- Open proposals: CA-1 to CA-7 and GA-1 to GA-6 required corrections (listed as required checks, not approved)

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/zoom_out_report.md` (none (Stage 5 zoom-out; references the 2026-11-26 EGM review; no date line); status: current for its scope; the reviewed HANDOFF.md is not in this group.)
- Decisions:
  - Line 60: the approved planet-wide authoritative/weather pause is a stated consistency policy (owner-approved, referenced); settlement-only outages may delay payouts while unrelated combat continues (owner answers 57-61 in the Master interview, referenced).
  - Line 11-12 (cited owner rules via review, not decided here): same-native-radiation starts, reaching orbit before window closes rather than starting ascent, manual return on a missed window (cites Master-interview-v15.md lines 191, 158, 211-214; owner record not in this group).
  - Open proposals: Z5-1 minimum-slice list and Z5-2 reuse map are recommended corrections, not decisions.

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/deployment-integration/REPORT.md` (2026-11-26 (file: "November26,2026 (owner timezone)"); status: current as a checkpoint for this build (2026-11-26); its own limits say mining, extraction and orbit remain unfinished.)
- Decisions: none explicitly owner-attributed. Implemented behaviours (not stated as owner approvals): shared lobby unloading choice with readiness reset on change (line 9); sequential exit clearance and 60-second timed interval, first release immediate (line 9); owner-checked self-destruction (line 10). The phrase "owner-checked" refers to a check in code, not an owner ruling.
- Open proposals: line 38-40: next step is to connect Rook mining contact and cargo transactions; physical cargo seeding not done.

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/deployment-integration/browser-test.txt` (none; status: source material (failed test log; browser test unverified).)
- Decisions: none.
- Open proposals: none.

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/deployment-integration/server-tests.txt` (none; status: source material (test output; date not stated))
- Decisions: none (the checks record shared settings such as "any player can switch the shared game to Destroy the Carrier" and "any player can start beat mode", as test results, not as owner rulings)

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/deployment-integration/sim-tests.txt` (none; status: historical (test log snapshot; includes beat mode, which the 2026-12-11 review lists as not in design))
- Decisions: none (test names describe behaviour; they are not owner rulings)
- Open proposals: none

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/deployment-integration/tests.txt` (none (test run recorded in REPORT.md of 2026-11-26); status: historical (test log snapshot).)
- Decisions:
  - none

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/extraction-integration/REPORT.md` (2026-11-27; status: current as of 2026-11-27 as a local test extension; explicitly not a production clearance.)
- Decisions: none (no owner ruling stated in the file; the 12-second ascent is described as a test abstraction, not an owner decision).

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/extraction-integration/lobby-tests.txt` (none; status: historical (test log snapshot).)
- Decisions:
  - none

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/extraction-integration/server-tests.txt` (none; status: historical (a dated-less test log from one run))
- Decisions:
  - none
- Open proposals: none

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/extraction-integration/sim-tests.txt` (none; status: historical (undated test log; the neglect gate refers to the old neglect rule that the bible says must not be silently r)
- Decisions:
  - none
- Open proposals: none

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/extraction-integration/sortie-tests.txt` (none; status: historical (test log snapshot).)
- Decisions:
  - none

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/extraction-integration/tests.txt` (none (test run log for the extraction integration); status: source material (a point-in-time test log from the extraction integration checkpoint).)
- Decisions:
  - none
- Open proposals: none

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/extraction-integration/ui-parse.txt` (none; status: historical (one-line check output))
- Decisions: none
- Open proposals: none

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/harness-review/REPORT.md` (none (Circular Drop isolated harness checkpoint; test run on Node 24.22.3); status: current as a harness checkpoint; the file says no whole-project verdict is inferred and the playable ZIP is unchanged)
- Decisions: none
- Open proposals: L38-41 next integration boundary (adapter into the conductor's APPLY/CALCULATE lifecycle, then ship lifecycle, dropship unloading, mining contact proof, extraction and orbital UI); the file says physical and visual decisions remain outside the harness

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/harness-review/contract-verification.md` (none; status: current for its scope (undated); it explicitly does not cover production readiness.)
- Decisions:
  - User authorized verification and isolated harness implementation (line 3; owner authorization for this bounded check).
- Open proposals: none; production readiness and full Phase B are not cleared (line 9).

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/harness-review/test-results.txt` (none; status: historical (test log snapshot).)
- Decisions:
  - none

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/mining-integration/REPORT.md` (2026-11-27; status: historical (checkpoint of 2026-11-27; extraction and settlement stated as not yet built))
- Decisions: none (it implements earlier owner rulings on the 50% wreck conversion and full holds without recording a new owner ruling)
- Open proposals:
  - Line 32: general contract and insurance system deferred; uniform radiation remains a fixture; terrain occlusion, service scaling, warm spares and retention open.
  - Line 36: next step is physical docking, extraction and durable orbital-arrival settlement.

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/mining-integration/live-tests.txt` (none; status: historical (test log snapshot).)
- Decisions:
  - none

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/mining-integration/lobby-tests.txt` (none; status: historical (test log without date).)
- Decisions: none.

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/mining-integration/mining-tests.txt` (none; status: source material (test log).)
- Decisions: none.
- Open proposals: none.

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/mining-integration/server-tests.txt` (none; status: historical (test log snapshot))
- Decisions: none (test lines describe behaviour; for example "any player can switch the shared game to Destroy the Carrier" is a tested behaviour, not a recorded ruling)
- Open proposals: none

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/mining-integration/tests.txt` (none (test run; mining and cargo integration); status: historical (single test run; no date))
- Decisions: none
- Open proposals: none

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/Milestone-proposal.md` (after the 2026-11-25 Master interview (no date given); status: partly superseded (later owner correction on single-load fees and the procurement rule in the 2026-11-26 handoff and WO )
- Decisions:
  - Line 5: accepted single-load owner rule: full fee for a genuine tracked delivery attempt even if unsuccessful.
- Open proposals:
  - Line 5: owner has not answered the forced-retreat question and has not authorised a human dispute staffing model (awaiting owner).
  - Line 5: exact attempt eligibility and fee-release timing remain undecided.

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/Review-consolidated.md` (2026-11-26; status: current for 2026-11-26 (review); later Target.md and Master-interview revisions and the 2026-12-11 build-order work may )
- Decisions:
  - Owner requires a planet-wide pause on relevant weather failure, pausing simulation and window clocks together and resuming from a consistent boundary (line 49, "Owner requires").
  - Full-fee, all-or-nothing rule for a genuine tracked one-load attempt is already confirmed by the owner (line 95; the review says "the full-fee/all-or-nothing rule itself is already confirmed").
  - "Your 16% choice" for artificial-field effect is an owner choice (line 97; the review asks for the full table and rounding).
  - Most contradictions are resolved by the owner's newer decisions and need editing, not another interview (line 93).
  - Lifecycle states (dropship departure, personal extraction or abandonment, market access, next-drop readiness) are separate states, clarified without reopening owner decisions (line 99; reviewer's framing).
- Open proposals (awaiting the owner):
  - Attempt entitlement: what qualifies an unsuccessful one-load attempt; when the full fee is released (line 95).
  - Mineral accounting: relation of the 50% wreck-material conversion to crystal stock and beam yield; whether intact-component recovery belongs in the initial slice (line 96).
  - Artificial fields: complete effect table and rounding, including the 16% versus literal half of 34% (line 97).
  - Gateway extraction authorizes settlement; returning to a menu or starting ascent does not (line 59, proposed architecture).
  - Supply insurance, multi-load contracts and active energy guarantees may be deferred if admission is explicitly deferred (line 99, recommendation).

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/Review-scope.md` (none (EGM review context; related files dated 2026-11-26); status: historical (EGM review scope for an earlier review cycle))
- Decisions:
  - Line 3: Uninterrupted five-stage EGM review per the user's standing authorization (owner standing authorization).
  - Line 7: The owner has authorized independent review and proceeding through routine stages without approval prompts.
  - Line 9: The owner confirmed the need for milestones and requested game and real-life research, then requested this fresh review.
- Open proposals (awaiting owner):
  - Line 9: Milestones (purchased or reserved, accepted, cargo collected, underway, progress, outcome, settlement) are an unapproved proposal, explicitly "not an owner ruling".

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/comprehension_report.md` (none; status: historical or partly superseded (review of Target.md as it stood; the zoom-out and later reviews refer to the same issue)
- Decisions: none recorded as made. The reconstructed model (Circular Drop as first milestone with closed lobby; native radiation mismatch 100/67/34%; 20 minutes available / 20 minutes unavailable window; cargo becomes orbital inventory only after successful extraction) is a reading of Target.md (lines 7-13), not a new ruling in this file.
- Open proposals (owner decisions requested in this file):
  - C1: define intact-part salvage versus initial mineral mining and the single material-accounting formula (line 17, Owner decision).
  - C2: ratify the minimum milestone responsibilities after R15 validation (line 19, Owner/engineering decision).
  - C3: approve every native/core/emitter combination and numerical convention for artificial fields (line 21, Owner decision).
  - C4: approve qualifying evidence, cancellation/retry treatment and payment timing for paid attempts; define or defer multi-load contracts (line 23, Owner decision).
  - C5: distinguish settlement-only failures from unavailable active guarantees (line 25, engineering proposal and owner acceptance).
  - C6: approve transition triggers for market access, personal departure and next-drop readiness (line 27, Owner decision).

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/critic_report.md` (none (Stage 7 fresh critic review; references Target.md and Integration-plan of the Nov 25-26 review set; no date line); status: current for its scope (review of an integration proposal; references files not in this group).)
- Decisions:
  - Line 39: mining's initial primitive is settled (cites Target line 372); milestone choice and architectural delegation are explicit (lines 47 and 15); market access, personal departure and readiness are deliberately distinct (lines 25, 370, 380); gimbal rates delegated (line 189); Weather pause scope is settled (line 193). These are cited owner settlements in the referenced Target doc.
  - Line 41 (reviewer recommendation, NOT an owner decision): publish a current decision projection; do not ask again whether departure grants readiness or market access.
  - Open proposals: owner policy still needed for genuine-attempt eligibility, unresolved commercial terms, and preservation of open composition cases (line 25 and 43).

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/current/Integration-plan.md` (2026-11-25 (owner rulings within; some proposals undated); status: current (2026-11-25 rulings); partly superseded inside (ruling 3 supersedes the component-per-threshold proposal; ruling)
- Decisions:
  - Line 7 (owner decisions, 25 Nov): a drop at a new location meets new crystals; returning to the same location restores crystals left there, including wreck crystals; live-world assets persist; standalone modes without evacuation keep test assets isolated; only successful upper-atmosphere extraction transfers live units or materials into orbit; if Contracts or Inventory is offline, surface combat continues and extraction payouts wait.
  - Line 16 (ruling 1): after dropship departure the player may abandon remaining ships and return to orbit; another player can pick them up before abandonment; abandonment self-destructs the remaining ships and ends pickup eligibility; the player may self-destruct ships at any time; after leaving the surface the player cannot return to that sortie; market access opens at dropship departure.
  - Line 17 (ruling 2): an unpowered surface ship crashes and crystallises (energy-depletion outcome, distinct from an unattended powered ship drifting).
  - Line 18 (ruling 3): initial mining yields minerals; the mining cone drains crystal health most at its centre; wrecks crystallise on impact; depleted crystals despawn; the component-per-threshold proposal is superseded for the initial mode; the earlier 50% wreck-material rule is preserved pending a decision.
  - Line 19 (ruling 4): the earlier universal salvage rule is superseded; Circular Drop is to feature Rooks (every ship or at least every other ship); wreck eligibility is immediate and independent of faction for capable ships, including under fire.
  - Line 20 (ruling 5): Radiant Warfront is an earlier name for Amann Assault; current control is one ship at a time; multi-ship selection is kept as an option for later server-side enablement.
  - Line 21 (ruling 6): ships and parts vary in size; larger ships support larger parts; each hull has its own outline and ships must physically fit their hangars.
  - Line 22 (ruling 7): on disconnect the ship flies to the edge of its sphere and turns around; autonomous shooting is parked; any AI assistance runs server-side.
  - Line 24 (on-planet fleet-building mode, owner decision 25 Nov): each player starts with one miner, mines minerals on the surface and spends them to build ships during the match; a shipbuilding carrier is part of the mode; the miner must dock inside the carrier to unload; each player has their own carrier, including in team play; 1v1, destroying the enemy carrier wins immediately; 2v2, both enemy carriers must be destroyed; after the first carrier loss the owner can keep piloting surviving ships.
  - Line 26 (Circular Drop owner decision, 25 Nov): after a player's dropship leaves, that player can buy, sell and build in orbit while others keep playing; the next Circular Drop launches all participating players together only when everyone is ready; departure alone does not establish readiness.
  - Line 35 (owner decision, 25 Nov): contracts run on the server; on departure the player can immediately sell materials and buy items; ships left on the surface stay in the match until energy runs out; only cargo actually extracted on the departing dropship enters contract settlement.
  - Line 41 (owner clarification, 25 Nov): on successful extraction, salvage on the actual extraction manifest is submitted to Contracts first; applicable accepted salvage terms set recipients and amounts; with no applicable salvage contract, the default contract awards all recovered material to the extracting player; the 50% component recovery rule sets quantity before distribution.
  - Line 61: No change to worker count, conductor replacement or a new independent game is proposed (proposal wording).
- Open proposals (awaiting owner):
  - Line 18: mineral quantities, recovery percentage by beam type, simultaneous-miner accounting and interaction with the 50% wreck rule.
  - Line 20: whether a command module is required (proposal).
  - Line 21: specific part tiers, multi-launch behaviour and interpretation of the historical 10x7 cavity.
  - Line 22: AI takeover, circling module, one-per-fleet AI limit.
  - Line 24: exact launch position, build costs and construction times.
  - Line 28: numerical mining values (none approved).
  - Line 59: contract open decisions (ordering of simultaneous events, 60-second clock and pause, salvage rate, range, rounding and interruption, dual-purpose statistics).
  - Line 73-75 and 71: disposition of independent review findings; all awaiting owner review and implementation evidence (line 77).
  - Lines 47-55: rank 0-6 integration sequence and acceptance tests (proposed, not run).

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/current/Owner-review.md` (2026-11-25 (title "November 25 owner review"; year not stated in file); status: partly superseded: lines 16, 18, 24 and 26 are later refined or replaced by answers in Master-interview-v15 (e.g. the 50)
- Decisions:
  - Line 3: the real game is one continuous shared planet with live drop-in battles; Circular Drop is a team-configurable closed-lobby vertical slice; standalone carrier test cannot export assets; successful upper-atmosphere extraction transfers ships and materials to orbit.
  - Line 7 (Owner decisions, Nov 25): a drop at a new location meets new crystals; returning restores crystals left there, including wreck crystals; live-world assets persist; standalone modes keep test assets isolated; only successful upper-atmosphere extraction transfers units into orbit; if Contracts or Inventory is offline, surface combat continues and extraction payouts wait.
  - Ruling 1 (line 16): after dropship departure the player may abandon remaining ships and return to orbit; another player may pick them up before abandonment; abandonment self-destructs remaining ships and ends pickup eligibility; player may self-destruct ships any time; once off the surface they cannot return to that sortie; market access opens at departure.
  - Ruling 2 (line 17): an unpowered surface ship crashes and crystallizes (energy-depletion outcome).
  - Ruling 3 (line 18): initial mining yields minerals; cone drains crystal health most strongly at centre; wrecks crystallize on impact; depleted crystal despawns; per-component-threshold proposal superseded for initial mode; preserve earlier 50% wreck-material rule pending decision.
  - Ruling 4 (line 19): universal salvage rule superseded; Circular Drop features Rooks, every ship or at least every other ship; wreck eligibility immediate, faction-independent for capable ships, under fire included.
  - Ruling 5 (line 20): Radiant Warfront is an earlier name for Amann Assault; current control is one ship at a time; multi-ship selection kept as later server-side option; a command-module requirement is a proposal only.
  - Ruling 6 (line 21): ships and parts vary in size; larger ships support larger parts; ships must physically fit hangars (nesting candidate only; tiers unconfirmed).
  - Ruling 7 (line 22): on disconnect the ship flies to the edge of its sphere and turns around; any AI assistance runs server-side; autonomous shooting parked.
  - On-planet fleet-building mode (owner decision, Nov 25, line 24): each player starts with one miner; minerals mined on surface are spent to build ships; the shipbuilding carrier builds ships; miner must dock to unload; each player has own carrier including in team play; destroying the enemy carrier wins 1v1 immediately; in 2v2 both enemy carriers must be destroyed; after first carrier loss, owner keeps piloting surviving ships; Circular Drop has its own orbital trading, building and synchronized redeployment rules.
  - Circular Drop owner decision (Nov 25, line 26): after a player's dropship leaves, they can buy, sell and build in orbit while others play; the next Circular Drop launches all participating players together only when everyone is ready; departure alone is not readiness.
  - Contracts run on the server; on dropship departure the player can begin selling and buying immediately; ships left on the surface stay and run out of energy; only cargo actually extracted on the departing dropship enters contract settlement (line 35).
  - Salvage at extraction (clarification, Nov 25, line 41): submit extraction manifest salvage to Contracts first; applicable accepted salvage terms decide recipients; with no applicable salvage contract the default contract awards all recovered material to the extracting player; original salvager may differ from extractor; the 50% component recovery rule sets quantity before distribution.
  - Line 62-64 (cited): the November 25 owner handoff is the current authority for Circular Drop and preservation of original multiplayer/GPU/two workers; the Nov 23 friendly-fire decision supersedes DEC §5 for damage; "Four human-controlled fleets on two workers is an owner observation" (line 64).
  - Line 70: player-by-player extraction is already approved by the owner; the departing dropship can leave ships on the surface.
- Open proposals:
  - Line 15-16 / 21-22: candidate nesting sizes, multi-launch behaviour, 10x7 cavity interpretation, command module (line 20), AI takeover, circling module, one-per-fleet AI limit (line 22).
  - Line 28: per-beam-type recovery efficiency on the server, tuned separately from drain (no values approved).
  - Line 24: carrier launch position, build costs and construction times remain open.
  - Line 45: recommendation to retain the original GPU fleet game as the Circular Drop host; decision held until release and candidates are compared.
  - Line 70: whether the player can leave ships in combat and keep piloting them remains open in disposition file (see below).

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/prior/Architecture-bible.md` (2026-11-25 (owner decisions "November 25"; the file cites Nov 24 and Nov 23 sources); status: partly superseded: L18 superseded the component-per-threshold proposal for initial mode; L19 superseded the universal sa)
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

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/prior/Baseline.md` (2026-11-25 (decision date given in the file's first line); status: partly superseded (later performance runs and the 2026-12-08 build 66 changes are not reflected; the file says no new ow)
- Decisions:
  - Line 3: "Decision on November 25, 2026": archived Windows telemetry establishes comparison points for rendering and broker/worker experiments; the four-player four-fleet combat acceptance run is open (decision-maker not named in the file).
- Open proposals:
  - Line 66: acceptable latency tails, frame loss and regression tolerances must be agreed with the owner before these become release thresholds (awaiting owner).
  - Lines 54-64: reproduction procedure and acceptance criteria for a qualifying run (proposal).

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/prior/Compatibility.md` (2026-11-25 (planning-only note; owner rulings dated 2026-11-25); status: partly superseded (dated 2026-11-25; the rundown of 2026-12-10 and WO 13e-13h are newer and win))
- Decisions:
  - Line 3: the real game is one continuous shared planet with live drop-in battles; Circular Drop is a team-configurable closed-lobby vertical slice; the standalone carrier test cannot export assets; successful upper-atmosphere extraction transfers ships and materials to orbit; opening menus and settling cargo are distinct events.
  - Line 7 (ruling 1): after dropship departure the player may abandon remaining ships and return to orbit; another player may pick them up before abandonment; abandonment self-destructs remaining ships and ends pickup eligibility; self-destruct any time; no return to that sortie once off the surface; market access opens at dropship departure.
  - Line 8 (ruling 2): an unpowered surface ship crashes and crystallises, an energy-depletion outcome, distinct from an unattended powered ship drifting.
  - Line 9 (ruling 3): initial mining yields minerals; mining cone drains crystal health most at centre; wrecks crystallise on impact; depleted crystals despawn; original component-per-threshold proposal superseded for the initial mode; preserve the 50% wreck-material rule pending a decision on beam percentages.
  - Line 10 (ruling 4): earlier universal salvage rule superseded; Circular Drop to feature Rooks, every ship or at least every other ship; wreck eligibility immediate and independent of faction for capable ships, including under fire.
  - Line 11 (ruling 5): Radiant Warfront is an earlier name for Amann Assault; Directional Front is a separate game; current control is one ship at a time; multi-ship selection kept as a later server-side option.
  - Line 12 (ruling 6): ships and parts vary in size; each hull has its own outline; ships must physically fit their hangars.
  - Line 13 (ruling 7): on disconnect the ship flies to the edge of its sphere and turns around; any AI assistance runs server-side; autonomous shooting parked.
  - Line 15 (on-planet fleet-building mode, owner decision 25 Nov): each player starts with one miner; minerals mined on the surface are spent on the planet to build additional ships; the mode includes a shipbuilding carrier; the miner must dock inside the carrier to unload; only delivered minerals build ships; each player has their own carrier, including in team play; destroying the enemy carrier wins 1v1 at once; in 2v2 both enemy carriers must be destroyed; a second carrier loss ends it; the exact launch position remains open.
  - Line 17 (Circular Drop owner decision, 25 Nov): after a player's dropship leaves, that player can buy, sell and build in orbit while others play; the next Circular Drop launches all participants together, only when everyone is ready; departure alone does not establish readiness.
- Open proposals:
  - Line 19: proposed mining configuration (recovery efficiency per beam type set on the server); no numerical values approved.
  - Lines 21-22: fleet-builder evidence and the 18-block / 10x7 bay descriptions are unconfirmed.
  - Line 12: part tiers, multi-launch behaviour and 10x7 cavity unconfirmed.
  - Line 86: retain original fleet battles, AI-off baseline and other comparison controls (reviewer's plan, not an owner ruling).

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/prior/Coverage.md` (none; status: historical (access snapshot of the review archive).)
- Decisions: none.

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/prior/Decision-registry.md` (25 November 2026 as written at line 44 (rulings in the body are dated 23, 24 and 25 Nov; the year is as the doc writes it); status: partly superseded. The doc itself says the original DECISIONS.md is historical and the current use or limit is in the th)
- Decisions:
  - World persistence (Nov 25): a drop at a new location meets new crystals; returning restores the crystals left there, including wreck crystals; live-world assets persist; standalone modes keep test assets isolated; only successful upper-atmosphere extraction transfers into orbit; if Contracts or Inventory is offline, surface combat continues and affected payouts wait (lines 7).
  - Ruling 1: after dropship departure the player may abandon remaining ships and return to orbit; another player can pick them up before abandonment; abandonment self-destructs the ships; the player may self-destruct at any time; once the player leaves the surface they cannot return to that sortie; market access opens at dropship departure (line 16).
  - Ruling 2: an unpowered surface ship crashes into the planet and crystallizes; this is distinct from an unattended powered ship drifting (line 17).
  - Ruling 3: initial mining yields minerals; cone drains crystal health most strongly at its centre; wrecks crystallize on impact; depleted crystal despawns; component-per-threshold superseded for the initial mode; the 50% wreck-material rule is preserved pending a decision (line 18).
  - Ruling 4: universal salvage rule superseded; Circular Drop features Rooks (every ship or at least every other ship); wreck eligibility is immediate and independent of faction for capable ships, including under fire (line 19).
  - Ruling 5: Radiant Warfront is an earlier name for Amann Assault; Directional Front is a separate game; current control is one ship at a time; multi-ship selection kept as a later server-side option (line 20).
  - Ruling 6: ships and parts vary in size; larger ships support larger parts; each hull has its own outline; ships must physically fit their hangars (line 21; nesting candidate is not confirmed).
  - Ruling 7: on disconnect the ship flies to the edge of its sphere and turns around; any AI assistance runs server-side; autonomous shooting is parked (line 22).
  - On-planet fleet-building mode (Nov 25): each player starts with one miner; minerals are mined on the surface and spent to build ships on the planet; the carrier builds ships; the miner docks inside the carrier to unload; only delivered minerals are usable for construction; each player has their own carrier, including in team play; destroying the enemy carrier wins a one-on-one match; in 2v2 both enemy carriers must be destroyed; after the first carrier loss the owner may keep piloting surviving ships (line 24). Launch position, build costs and build times remain open.
  - Circular Drop (Nov 25): after a player's dropship leaves, that player can buy, sell and build in orbit while others play on the surface; the next Circular Drop launches all participants together only when everyone is ready; departure alone does not establish readiness (line 26).
  - Dropship departure and trading (Nov 25): Contracts run on the server; a departing player can sell and buy immediately; ships left on the surface remain and run out of energy; only cargo actually extracted on the departing dropship enters contract settlement; server-side terms decide who may receive the material (line 35).
  - Salvage ownership at extraction (Nov 25 clarification): salvage on the extraction manifest goes to Contracts first; applicable salvage terms determine recipients; with no applicable salvage contract the default contract awards all recovered material to the extracting player; the 50% component recovery sets the quantity before distribution (line 41).
  - Governing decisions recovered (23-25 Nov, lines 50-60): Circular Drop simultaneous fleet insertion, physical unloading, immediate vulnerability on touchdown; destroyed transport loses embarked ships (line 50, 25 Nov); unrestricted sequential unloading or first ship then one per 60 s, both in scope (line 51); salvage-capable ships may salvage any wreck under fire, recoverable components return 50% (line 52); extraction is individual; preserve multiplayer surface gameplay and GPU rendering (line 53); friendly fire defaults off and is independently toggleable (line 54, 23 Nov); very slow new small ship may fire independently of heading; existing fixed-gun hulls keep behaviour (line 55, 23 Nov, exact stats open); new crews must physically board before launch; later arrivals travel; same-player ghost reclaim restores state (line 56, 23 Nov); installed life support and emplacements enable crew and consume build resources (line 57, 23 Nov); optional AI stays off by default; when enabled, execution is server-side; trusted client help can be revoked (line 58, 23 Nov); voluntary missions alone grant player command; contracts specify deliverables, sign-on pay, bonuses and disclosure (line 59, 24 Nov); one-click map drop bypassed orbital navigation for the interim; R15 local persistent sortie has switchable optional modules, while ownership, inventory, idempotency, audit and settlement survive module disablement (line 60, 24 Nov).
  - Original DECISIONS.md sections (historical titles; current use per the registry): 1 no descent energy bank (line 66); 2 battery and field upgrades are separate tracks (line 67); 3 three crowded-field mechanics (line 68); 4 dodge specials are fitted modules (line 69); 5 IFF optional part, friendly fire always on, superseded by the 23 Nov toggle (line 70); 6 artillery aim circle is a per-weapon trait (line 71); 7 three camera modes, each with adjustable settings (line 72); 8 economy rules historical, Circular Drop recovers components from any wreck (line 73); 9 descent on the live map, Circular Drop a separate entry (line 74); 10 weighted random per-cell part attributes (line 75); 11 capital ship as player dropship (line 76); 12 arc-entry lock (line 77); 13 no auto-turn toward enemies (line 78); 14 turning radius and ship-specific turn speed, no instant heading change (line 79); 15 optional AI and empty stations default off (line 80); 16 current name is Amann Assault (line 81); 17 Grayzer and carrier rules are mode-specific (line 82); 18 no stalling; neglect causes cruising drift; supersedes stall death (line 83); 19 massively-multiplayer-ready architecture, Massdrift-style two-phase simulation (line 84); 20 beat mode planned after architecture (line 85); 21 turn-based mode planned (line 86); 22 weather zones first, effects later (line 87); 23 missiles, Fleet Battle and more seats are mode-specific; timed Circular Drop follows the newer rule (line 88); 24 scaling options logged, not decided; R13 adopts a coordinated baseline; 8k and 75 ms target unvalidated (line 89); 25 distance-map update levels are experimental (line 90); 26 fractal fleets, nested wings and voluntary mission command are design direction (line 91); 27 contracts and negotiation are refined by R13 rules (line 92); 28 rescue alerts concept, rescue pricing open (line 93); 29 reputation tracks, visible signals and Command Rank (line 94); 30 ship sizes, roles and customisation (line 95); 31 network traffic plan (interest filtering, low-frequency distant updates) as target (line 96).
  - Reconciliation rulings (lines 103-119): current explicit owner direction governs its scope; a newer filename alone cannot establish authority; build-only notes never become owner policy (line 103); Amann Assault and the original browser surface baseline govern (line 104); Circular Drop grants immediate wreck access for salvage-capable ships irrespective of faction (line 106); friendly fire independently switchable, default off (line 106); DEC #18 supersedes death by neglect; optional AI off by default (line 107); 30 Hz original, 75 ms conductor target and historical 400 ms reference are in separate contexts (line 112); original GPU surface path is the integration target (line 116).
- Open proposals (unresolved, per the registry): attempt entitlement and fee timing; mineral accounting formula; artificial-field table; fleet-builder cap and launch position; build costs; Rook roster and other salvage-capable classes; part tiers and multi-launch; mining recovery efficiency per beam type (server-side, no value approved, line 28); reservation lifetime (line 107); arc-sweep radar (line 114); the v12 pair matrix (line 110).

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/prior/Disposition-check.md` (none; status: historical review disposition (prior review).)
- Decisions:
  - Quotes the owner rule "Players may extract individually." (line 3). Stated as the owner's rule; one player can leave while others continue (line 3).
- Open proposals: whether a player can leave some ships in combat and keep piloting them (line 3) - owner has yet to decide.

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/prior/Future-feature-registry.md` (2026-11-25 (owner rulings of November 25); status: partly superseded; later decisions (e.g. the 2026-12 MassDrift and weather rulings) replace some items, and the file its)
- Decisions:
  - L7 (owner ruling 1, 25 Nov 2026): after dropship departure the player may abandon remaining ships and return to orbit; another player may pick them up before abandonment; abandonment self-destructs the remaining ships and ends pickup eligibility; the player may self-destruct ships at any time; once the player leaves the surface they cannot return to that sortie; market access opens at dropship departure.
  - L8 (ruling 2): an unpowered surface ship crashes into the planet and crystallises; this is an energy-depletion outcome, distinct from an unattended powered ship drifting.
  - L9 (ruling 3): initial mining yields minerals; the weapon-style mining cone drains crystal health most strongly at its centre; wrecks crystallise on impact; a depleted crystal despawns; the component-per-threshold proposal is superseded for the initial mode; the earlier 50% wreck-material rule is preserved pending a decision on beam-specific percentages.
  - L10 (ruling 4): the earlier universal salvage rule is superseded; Circular Drop is to feature Rooks, every ship or at least every other ship; wreck eligibility is immediate and independent of faction for capable ships, including under fire.
  - L11 (ruling 5): current control is one ship at a time; multi-ship selection kept as an option for later server-side enablement; a command module requirement is a proposal (not decided).
  - L12 (ruling 6): ships and parts vary in size; larger ships support larger parts; each hull has its own outline; ships must physically fit their hangars; candidate nesting is a proposal, unconfirmed.
  - L13 (ruling 7): on disconnect the ship flies to the edge of its sphere and turns around; AI takeover, circling module and one-per-fleet AI limit are proposals; any AI assistance runs server-side; autonomous shooting is parked.
  - L15 (owner decision, 25 Nov 2026): on-planet fleet-building mode: each player starts with one miner, mines minerals on the surface and spends them to build ships in the same match; includes a shipbuilding carrier; miners must dock inside the carrier to unload; each player has their own carrier including in team play; destroying the enemy carrier wins a 1v1 at once; 2v2 needs both enemy carriers destroyed; after the first carrier loss the owner may keep piloting surviving ships while the teammate's carrier is active. Launch position, build costs and build times remain open.
  - L17 (Circular Drop owner decision, 25 Nov 2026): after a player's dropship leaves, that player can buy, sell and build in orbit while others continue on the surface; the next Circular Drop launches all participating players together only when everyone is ready; departure alone is not readiness.
  - L19 (proposed, not approved): recovery efficiency per beam type set on the server, tuned separately from crystal-health drain; "No numerical values approved."
  - L37 (recorded rule referenced in the table): public station protection remains the recorded rule (DEC #20-21 reference).
  - L38 (recorded target referenced in the table): target 8,000 players and faster-than-400 ms response (DEC #19/#24/#25/#31 references); 75 ms target to be validated, no certification.
  - Open proposals: L19 mining configuration values; L11 command module; L12 nesting and part tiers; L13 AI takeover; table rows L27-L38 list open gates.

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/prior/Game-bible.md` (2026-11-25 (reconciled 25 November 2026); status: partly superseded. Its own text says the owner's later Master interview v15 and the Nov 26 review govern; several rules )
- Decisions:
  - Line 3: the real game is one continuous shared planet with live drop-in battles; Circular Drop is a team-configurable closed-lobby vertical slice; the standalone carrier test cannot export assets; successful upper-atmosphere extraction transfers to orbit; opening menus and settling cargo are distinct events
  - Line 7: owner decision (Nov 25): a drop at a new location meets new crystals; returning restores crystals left there, including wreck crystals; live-world assets persist
  - Line 7: owner decision (Nov 25): standalone modes without evacuation keep test assets isolated; only successful upper-atmosphere extraction moves live units or materials into orbit
  - Line 7: owner decision (Nov 25): if Contracts or Inventory goes offline, surface combat continues and affected extraction payouts wait for recovery
  - Line 16: Nov 25 ruling 1: after dropship departure the player may abandon remaining ships and return to orbit; another player can pick them up before abandonment; abandonment self-destructs remaining ships and ends pickup; self-destruct any time; cannot return to that sortie once off the surface; market access opens at departure
  - Line 17: Nov 25 ruling 2: an unpowered surface ship crashes and crystallises (energy depletion), distinct from an unattended powered ship drifting
  - Line 18: Nov 25 ruling 3: initial mining yields minerals; cone drains crystal health most at centre; wrecks crystallise on impact; depleted crystals despawn; component-per-threshold proposal superseded for initial mode; preserve the earlier 50% wreck-material rule pending a decision
  - Line 19: Nov 25 ruling 4: universal salvage rule superseded; Circular Drop to feature Rooks (every ship or at least every other ship); wreck eligibility immediate and faction-independent for capable ships, including under fire
  - Line 20: Nov 25 ruling 5: Radiant Warfront is an earlier name for Amann Assault; Directional Front is a separate game; control is one ship at a time; multi-ship selection kept as a later option; requiring a command module is a proposal
  - Line 21: Nov 25 ruling 6: ships and parts vary in size; larger ships support larger parts; each hull has its own outline; ships must physically fit their hangars
  - Line 22: Nov 25 ruling 7: on disconnect the ship flies to the edge of its sphere and turns around; any AI assistance runs server-side; autonomous shooting parked
  - Line 24: owner decision (Nov 25): on-planet fleet-building mode; each player starts with one miner; a shipbuilding carrier; miner docks inside the carrier to unload; only delivered minerals count; each player has their own carrier including in team play; enemy carrier destruction wins 1v1, both must fall in 2v2; surviving ships may be piloted after the first carrier loss
  - Line 26: Circular Drop owner decision (Nov 25): after the dropship leaves, the player can buy, sell and build in orbit while others play; the next Circular Drop launches all participants together only when everyone is ready; departure alone does not mean ready
  - Line 35: owner decision (Nov 25): contracts run on the server; a departed player can sell and buy at once; surface ships stay until energy runs out; only cargo extracted on the departing dropship enters contract settlement
  - Line 41: owner clarification (Nov 25): on successful extraction, salvage on the extraction manifest goes to Contracts first; accepted salvage terms set recipients and amounts; with no salvage contract the extracting player gets all recovered material; the original salvager may differ
  - Line 44: reconciled 25 Nov 2026: the original multiplayer surface game is the playable foundation; one ship piloted at a time; keep the GPU combat presentation, readable fleets and existing controls
  - Line 47: first mission rules: fleets arrive simultaneously; touchdown makes dropships immediately vulnerable; ships physically unload into the same battle; a dropship destroyed during unloading loses the ships still aboard
  - Line 49: two deployment settings must be covered: unrestricted sequential, and timed (first immediately, then one per 60 seconds)
  - Line 51: a salvage-capable ship may salvage any wreck immediately, including under fire; a ship can fight and salvage in one mission; recoverable components return 50% of their material value; players may extract individually; a dropship may leave surface ships behind
  - Line 63: owner rejected the earlier simplified normal descent presentation; normal descent needs a separate visual review using owner art and the real ship
  - Line 66: friendly fire defaults off and can be enabled separately; IFF targeting and damage eligibility are separate; optional AI defaults off, including empty crew stations; human crew capability depends on physical support, stations and life support bought with build resources
  - Line 68: formation command is voluntary within a mission; mission command, ship ownership, stations and simulation authority are distinct; a reconnecting player may reclaim their existing ghost; joining a launched crew remotely as a new member is excluded; new arrivals use actual travel
- Open proposals:
  - Line 23 and 30: the fleet-builder numbers (18-ship cap, 10x7 bay, 20 block types) are not confirmed
  - Line 28: mining recovery efficiency per beam type set on the server; no values approved
  - Line 51: rounding, contention policy and extraction timing need definitions before payout implementation
  - Line 68: the Nov 24 disclosure and conflict-approval terms for independent mercenaries (referenced, not restated)

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/prior/Goldfish-game.md` (none (Circular Drop review; references the 2026-11-26 EGM plan and R13 bible; no date line); status: current for its scope as a proposed review; closure tests are proposals.)
- Decisions: none (the findings cite owner bible sections but do not record new owner rulings in this file; GAME-07 says normal descent needs its own owner-reviewed sequence, an open proposal).

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/prior/Goldfish-state.md` (none (review of an integration-plan draft); status: historical (review of an earlier draft; findings are open against that draft))
- Decisions: none
- Open proposals:
  - GS-01 to GS-06: broker readiness and seat binding; tick barrier and incomplete acknowledgement response; atomic outcome and ledger handling; dependency behaviour during drain; checkpoint and rollback compatibility; performance measurements (all listed as open against the draft).

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/prior/Integration-plan.md` (2026-11-25 (reconciled with the Nov 25 owner rulings); status: partly superseded. Its rollout sequence was not approved as written; the file says it is a proposal awaiting owner revie)
- Decisions:
  - Line 3: restates the same owner framing as the game bible (one continuous shared planet; Circular Drop as a closed-lobby slice; distinct events for menus and settlement)
  - Line 7: restates the Nov 25 owner decision on new crystals and persistence by location (owner decisions, Nov 25)
  - Line 7: restates the Nov 25 owner decision on service outages (surface combat continues; payouts wait)
  - Line 16-22: restates Nov 25 owner rulings 1 to 7 (same content as Game-bible lines 16-22)
  - Line 24: restates the Nov 25 owner decision on fleet-building mode (one miner per player, shipbuilding carrier, carrier win conditions)
  - Line 26: restates the Nov 25 owner decision on synchronized redeployment (launch only when everyone is ready)
  - Line 35: restates the Nov 25 owner decision on contracts running on the server and departure settlement
  - Line 41: restates the Nov 25 owner clarification on salvage ownership at extraction
- Open proposals:
  - Lines 47-55: six-rank rollout sequence (certify original, observe contracts, admit optional match, physical unloading, salvage, extraction and settlement, visual and performance acceptance); not approved
  - Lines 57-61: open contract decisions (ordering of simultaneous events, clock for the 60-second rule, salvage rate, range and rounding)
  - Line 61: "no changes to worker count" proposal
  - Lines 69-75: reviewer dispositions GAME-01 to GS-06 (proposed decisions for the reviewed proposal, not owner rulings)

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/prior/Owner-review.md` (2026-11-25 (owner decisions of November 25; one reference to November 23 friendly-fire decision); status: partly superseded; the file itself says the Nov 23 friendly-fire decision supersedes DEC section 5 for damage, and later)
- Decisions:
  - L7 (owner decisions, 25 Nov 2026): a drop at a new location encounters new crystals; returning to the same location restores the crystals left there, including wreck crystals; live-world assets persist; standalone modes without evacuation keep test assets isolated; only successful upper-atmosphere extraction transfers live units or materials into orbit; if Contracts or Inventory is offline, surface combat continues and affected extraction payouts wait for recovery.
  - L16-L22 (seven-question owner rulings, 25 Nov 2026): same content as Future-feature-registry L7-L13 (abandonment and return; unpowered crash and crystallise; mining and wreck rules; Rooks in Circular Drop, salvage rule superseded; one-ship-at-a-time control; size and hangar fit; disconnect behaviour).
  - L24 (owner decision, 25 Nov 2026): on-planet fleet-building mode with a shipbuilding carrier, miner docking to unload, own carrier per player, carrier-destruction win conditions (same as Future-feature-registry L15).
  - L26 (Circular Drop owner decision, 25 Nov 2026): after a dropship leaves, the player can buy, sell and build in orbit; all participating players launch together only when everyone is ready; departure alone does not establish readiness.
  - L35 (owner decision, 25 Nov 2026): Contracts run on the server; on dropship departure the player may immediately sell materials and buy items; only cargo actually extracted on the departing dropship enters contract settlement; server-side contract terms determine who may receive that material; ships left on the surface run out of energy.
  - L41 (owner clarification, 25 Nov 2026): on successful extraction, submit the salvage on the actual extraction manifest to Contracts first; accepted salvage terms determine recipients and amounts; with no applicable salvage contract the default contract awards all recovered material to the extracting player; the 50% component recovery rule sets quantity before distribution.
  - L62 (stated as authority): the 25 November owner handoff is the current authority for Circular Drop, preservation of the original multiplayer/GPU/two-worker design, visual review of normal descent, and review-only scope; the 23 November friendly-fire decision explicitly supersedes DEC section 5 for damage.
  - L70 (owner decision, the "Decision requested" section): verify the original shared fleet battle as the live combat authority; player-by-player extraction is already approved; the departing dropship can leave ships on the surface; keep implementation held until release and candidates are compared, broker subjects traced and the four-human baseline captured.
  - Open proposals: L19-L28 proposed acceptance tests and mining configuration (no numerical values approved); L45 recommendation to keep the GPU game as the host (recommendation, not a decision).

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/prior/Review-plan.md` (2026-11-25; status: historical (plan for the 2026-11-25 review).)
- Decisions: none. (Line 2-3 mention the owner's November 25 Updated EGM Master Handoff as governing the review; that document is not in this group.)

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/readiness_report.md` (none (Stage 9 fresh readiness review); status: historical (readiness pass on an earlier package))
- Decisions: none
- Open proposals:
  - Lines 11, 17, 21-23: remaining conditions (demonstrate command parity, checkpoint compatibility, stale-writer rejection and crash recovery before adopting any adapter; pin captures for solo-AI and four-human references; apply the S1 wording amendment; complete the final assembly).

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/source_evidence.md` (none (read-only inspection of the R15, Task012 and integrated source packages); status: historical snapshot of the review package (November 2026))
- Decisions: none
- Open proposals: final recommendation (specify replay, fencing, command parity and persistence compatibility gates before integration)

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/zoom_out_report.md` (none; status: historical (stage 5 review; its proposals are awaiting reconciliation))
- Decisions: none recorded. It states that Review-scope.md and Milestone-proposal.md list the later milestone set as unapproved research, and that forced retreat and any human dispute staffing model remain unapproved (line 53); it keeps the later milestone list out of owner approval.
- Open proposals (for the owner or next plan, none approved):
  - Z1: publish a current slice scope row for native radiation, gateway/window validation and planet pause (line 17).
  - Z2: replace the active salvage milestone with a crystal-pool lifecycle; numerical efficiency unapproved (line 27).
  - Z3: name the live hold-capacity authority and a reservation protocol (line 37).
  - Z4: operation-specific outage table for Contracts (line 47).
  - Z5: one current contract lifecycle table (line 57).
  - Z6: separate baseline fixtures for solo-AI and four-player at original defaults (line 67).
  - Z7: separate clan, personal roster and admitted-roster identifiers (line 77).

## `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/zoom_out_second_report.md` (none (stage 8 of an EGM review cycle); status: historical (stage 8 review of an earlier review package))
- Decisions:
  - none
- Open proposals (awaiting owner):
  - S1: do not block delegated engineering on the unresolved policy groups; bind each policy only to its dependent gate.
  - S2: add the existing Canvas fleet-mode behaviour and fallback to the preservation gate.
  - S3: verify or reword completion statements until the final artifact is assembled.

## `mini_mmo/Amann_Mini_MMO_V1/prototypes/01-juggle/README.md` (none; status: historical prototype readme (build order step 1).)
- Decisions:
  - none
- Open proposals:
  - Gate question (line 32): "Is it tense with 4 ships?" awaits a human playtest

## `mini_mmo/Amann_Mini_MMO_V1/prototypes/02-combat/README.md` (none (build-order step 2; later features reference build 66-era steps; no date line); status: historical for the prototype; the file itself lists later steps as "Not yet" or deferred.)
- Decisions: none (the rules described are the prototype's implementation; "Deferred (flagged, not decided)" lines 205-208 are open items, e.g. per-class dodge specials "an open fork").

## `mini_mmo/Amann_Mini_MMO_V1/prototypes/02-combat/READ_FIRST_ARCHITECTURE.md` (none (refers to build 66 and docs dated 2026-12-10); status: current as a pointer; it describes build 66 code.)
- Decisions:
  - Line 3: references docs/CORE_RULES.md frozen rules (one conductor; workers and coordinator keep only their MassDrift jobs; every new feature is a new service; nothing hard-coded) (frozen owner rules as cited by the pointer; the rule text is in CORE_RULES.md, not in this group).

## `mini_mmo/Amann_Mini_MMO_V1/prototypes/02-combat/circular/README.md` (none (test counts reflect the latest checkpoint at time of writing); status: current (describes the latest opt-in fixtures; says Windows launchers and GPU acceptance are not verified))
- Decisions:
  - none stated by the owner. Engineering rules: do not point the fixtures at real inventory; do not connect these handlers to public player traffic before gateway, NATS authorisation and recovery are verified; keep the broker private.
- Open proposals: none

## `mini_mmo/Amann_Mini_MMO_V1/prototypes/03-architecture/BASELINE.md` (none; status: historical measurement (Node 22.23.5, Linux, 2.10GHz); later performance baselines (for example PENDING_WORK_2026-12-07.)
- Decisions:
  - none
- Open proposals: none

## `mini_mmo/Amann_Mini_MMO_V1/prototypes/04-fields/README.md` (none; status: historical prototype readme; it describes a headless-tested isolation step, with its own "not here yet" list.)
- Decisions: none.

## `mini_mmo/Amann_Mini_MMO_V1/prototypes/05-extraction/README.md` (none; status: historical prototype readme (build order step 5); later Circular Drop docs supersede extraction rules.)
- Decisions: none. Items are explicitly "Deferred (flagged, not decided)" (lines 39-43): battery tether, cloaking field, detonation rad-matchup scaling, battery-vs-field upgrade path (open fork), crashed-salvage nuance, capital class.
- Open proposals: line 33 "Is extraction a gamble, not a win button?" - gate question with headless proxy result, human playtest question still open.

## `mini_mmo/Amann_Mini_MMO_V1/prototypes/06-descent/README.md` (none; status: historical prototype readme; module taxonomy is declared placeholder.)
- Decisions:
  - none
- Open proposals:
  - Descent energy bank (whether good flying banks energy beyond stats and scatter) (NOT decided)
  - Scatter radius numbers, module taxonomy and stats, and the number of the 13 types that survive (NOT decided)

## `mini_mmo/Amann_Mini_MMO_V1/prototypes/08-weather/README.md` (none; status: historical prototype readme; line 48 says the v12 spec is still needed and was not invented.)
- Decisions: none (line 48-52 lists the ten named pair-events and gas weight as still needing the v12 spec, an open item).

## `mini_mmo/Amann_Mini_MMO_V1/prototypes/09-command/README.md` (none; status: current (prototype readme; the model is provisional and awaits owner review))
- Decisions: none
- Open proposals:
  - Lines 12-21: provisional order-TTL model (default 12 s) for hired groups; the author asks for review and names the knob to change if hired pilots should cost currency, degrade or persist (awaiting owner).
  - Lines 30-34: camera quadrant-split vs light overlay is an open fork; co-op role split, order types beyond attack and rally, group hiring economics out of scope.

## `mini_mmo/Amann_Mini_MMO_V1/prototypes/10-sharding/README.md` (none; status: historical or partly superseded (a standalone protocol demo; the in-game experimental path is described separately))
- Decisions: none
- Open proposals: before migrating combat, add deterministic input replay and durable event storage (line 15, stated requirement, not owner-approved).

## `mini_mmo/README_IN_REPO.md` (none; status: current as an index; it names docs/HANDOFF_2026-12-09.md as the design and plans reference.)
- Decisions:
  - none
- Open proposals: none

## `mini_mmo/research/massdrift_transcripts/FANOUT_VIDEO_SUMMARY.md` (2026-12-02 (video publish date given in the summary); status: source material (external video summary, not our decision record))
- Decisions: none. The file records no owner ruling.
- Open proposals: none

## `mini_mmo/research/massdrift_transcripts/MANIFEST.txt` (2026-11-23 (file names carry the timestamp 20261123; the manifest itself is undated); status: current (manifest of source material))
- Decisions: none
- Open proposals: none

## `mini_mmo/research/massdrift_transcripts/MASSDRIFT_BIBLE_GROK_2026-12-09.txt` (2026-12-09 (fetched; the source page is dated by its fetch date in the first line); status: source material (secondary; contains its author's own recommendations in section 10, which are not owner decisions and a)
- Decisions: none (no owner decision is recorded; section 10 "Our build" is labelled as suggestions and not started, line 680).

## `mini_mmo/research/massdrift_transcripts/Pasted text (2).txt` (none (video transcript, dated only by its title; a preface line says it was produced as a "full transcript"); status: source material)
- Decisions:
  - none (owner decisions do not appear in this transcript)
- Open proposals: none

## `mini_mmo/research/massdrift_transcripts/Pasted text(20261123-000205).txt` (2026-11-23 (per file name); status: source material (external transcript; contains a 72-shard example described as "let's say"))
- Decisions: none. The file has no owner decisions.
- Open proposals: none

## `mini_mmo/research/massdrift_transcripts/Pasted text(20261123-000655).txt` (2026-11-23 (from filename); status: source material.)
- Decisions:
  - none (third-party video; not an owner statement)

## `prototypes/01-juggle/README.md` (none; status: historical prototype readme (build order step 1).)
- Decisions: none.
- Open proposals: line 32-33 "Is it tense with 4 ships?" - human playtest question still open.

## `prototypes/02-combat/README.md` (none; status: historical (prototype readme with no date; the MMO builds and the 2026-12-10 rundown have moved on, e.g. crystals are no)
- Decisions: none (the readme records implementation choices; no owner ruling is cited)
- Open proposals:
  - Lines 205-208: per-class dodge specials are an open fork (dodge uniform on purpose); AI never dodges yet; harvester, capital, dropship and battery rows to land in step 5.
  - Line 139-141: crystals off for now (hazard count 0, no crystal wrecks), with sliders to restore them; the readme lists this as current state, not a decision.

## `prototypes/03-architecture/BASELINE.md` (none; status: current as a recorded measurement (machine and Node version stated); must be re-run after sim changes)
- Decisions: none (the gate is a build-order gate listed in README.md; no owner ruling is stated in this file)

## `prototypes/04-fields/README.md` (none; status: historical or partly superseded (superseded by the weather and radiation planning in later docs; step 4 of an earlier bu)
- Decisions:
  - Build order step 4 demands this isolation prototype before fields touch combat (line 3, stated requirement of the build order; not restated as a new owner ruling).
  - Rules implemented as stated: the wheel (cinder > bloom > brine > halo > cinder; opposite pairs neutral) and the drain multipliers ordered attuned < strong < neutral < weak (lines 15-16). These are the prototype's rules; the file does not attribute them to an owner ruling.
- Open proposals: whether colour changes play without being a wall, which is "yours" (the owner) to judge by feel (line 35, awaiting owner check); field damage, cone projections, seam protection visuals and weather drift are not built (lines 37-40).

## `prototypes/05-extraction/README.md` (none; status: historical (standalone prototype; its own "Deferred (flagged, not decided)" list lists open forks).)
- Decisions:
  - none

## `prototypes/06-descent/README.md` (none; status: historical; the README says the module taxonomy is placeholder and the descent flow is a prototype that the later rundow)
- Decisions:
  - none

## `prototypes/08-weather/README.md` (none; status: partly superseded (later weather work in the MMO and the 2026-12-10 rundown; this readme states effects are off for this)
- Decisions: none (the "effects off" state is the step's scope, not recorded as an owner ruling)
- Open proposals:
  - Lines 48-52: the ten named pair-events, gas weight and pressure-driven wind need the v12 spec, which is not invented here (awaiting owner-supplied spec).

## `prototypes/09-command/README.md` (none; status: historical prototype; the model is marked PROVISIONAL (line 12).)
- Decisions: none (line 12 says "PROVISIONAL - review this, it's a design call"; this is an author-marked open design call, not an owner ruling).
