# Index part 3 (owner decisions)

### DECISIONS.md
- Date: none
- Kind: decision log
- Summary: Running log of owner answers to the open design forks for Radiant Warfront (later Amann Assault), covering descent, field/shield mechanics, dodge and equipment grid, IFF, camera, economy, capitals, aiming, pacing, naming, architecture, beat/turn-based modes, weather, fleets, scaling options, and network traffic.
- Authority for: owner decisions for Radiant Warfront / Amann Assault design forks 1-31 (as recorded in this file); the file says prototypes are not yet changed to match unless noted.
- Status hint: partly superseded — entry 4 says it supersedes prototype 06's placeholder taxonomy; entries 24 and 25 are marked as options logged / testing (not final); entry 11 says 02's capital class is a placeholder; entries 26-30 are marked as direction with open details.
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


### docs/EGM_PROJECT_REVIEW_2026-12-09.md
- Date: 2026-12-09
- Kind: review/report
- Summary: Whole-project zoom-out review of Amann Assault docs, covering server, ships, crew, weather, fleet doctrine and polish, with contradictions, a roadmap, top risks and owner notes.
- Authority for: none (review of the docs; roadmap in section 4 is a proposal, not an owner ruling)
- Status hint: current as a dated review; it says older docs are history and that the 11-22 handoff and NEXT_PHASE are superseded in places (section 3 item 10), and that a later HANDOFF_2026-12-09.md was written to fix its findings.
- Decisions:
  - Owner note: dated docs are expected; older docs are history, not errors; mark superseded ones rather than rewrite them (line 62).
  - Owner note: the game is fun and worth continuing to build (line 63).
  - Owner note: MassDrift design is the reference; any difference must be stated and justified; the owner asked from the start to copy MassDrift (line 64).
  - Owner rule: no component may become the next bottleneck (conductor, coordinator, ledger, etc.); design for thousands of players (line 65).
  - Owner rule: every service reports load (time per tick, queue depth, messages per second) to the Services table, watched continuously (line 66).
  - Owner rule: for each service write down what grows with player count and design around the limit before it hits (line 67).
  - Owner rule: no service holds a job that grows with players unless it can run as many copies as needed (line 68).
- Open proposals: section 4 roadmap (owner runs build 66; hand-off design on paper; conductor diet with coordinator split; M2/M4/M5/M6/M7 milestones; weather Band model as one bus service) is the reviewer's proposed order, not approved; section 3 items 4-5 flag conflicts (shard sizing, ledger vs shards order) for owner resolution.

### docs/EGM_SCALABILITY_REVIEW_2026-12-11.md
- Date: 2026-12-11
- Kind: review/report
- Summary: Read-only scalability and "nothing hard-coded" critique of CORE_RULES, BUILD_ORDER, HANDOFF_DESIGN_BRIEF, WORK_ORDER_TARGET_ARCHITECTURE and the MassDrift reference, ranking 25 findings and listing hard-coded numbers, single-copy services and doc contradictions.
- Authority for: none (critique; it cites owner rules CR 12-14 and the owner's 12,000+ target as the yardstick, but does not itself decide anything)
- Status hint: current as a dated critique; several contradictions it lists are marked as stale in WO (e.g. WO 3 warm-spare text is stale per WO 13).
- Decisions:
  - Yardstick it applies (quoting owner hard rules CR 12-14 and memory notes): every count, size, limit, timeout, rate and threshold is a named setting with a default; no single-copy service holds growing work; parts run as copies or move by configuration; target thousands of players with a 12,000+ scale proof (lines 5). Quoted from owner rules, not new here.
  - Records that the owner's 12,000+ player target is the scale goal (Part G line 252; Part B.3 line 127 proposes `scale.targetPlayers` = 12,000). Proposal only.
  - Records memory note from owner 2026-12-07: "2 battle workers for now" (Part D line 186), cited as owner statement from memory.
  - Records memory note from owner 2026-12-09: warm standby copies default off (Part G line 236), cited from memory.
- Open proposals (awaiting owner): finding 15 / line 29 - whether a passive conductor standby with a lease is allowed ("Owner decision needed"); Part C line 146 - owner decision on a passive standby; Part E line 198 - whether CR 7 (NATS fixed) overrides CR 13 (every part swappable) for the bus; Part E line 200 - per-shard recovery subject inside per-worker stream ("owner call"); Part G line 235 - owner must reconcile CR 14 "small shards" with 72 shards; Part G line 249 - owner to state which wins for the bus; Part G line 244 - BO deletes before sign-off; Part H line 258 - owner runs the 12,000 stub harness (over 5 minutes, needs owner approval).

### docs/FLEET_DOCTRINE_V0_2026-11-30.md
- Date: 2026-11-30
- Kind: design
- Summary: Draft v0 fleet doctrine covering five size tiers and naval names, ship jobs, archetypes, boarding/capture, radiation moves, crystal cores, interior scanner, atmosphere ratings and GPU effects, with a suggested build order; all numbers are placeholders.
- Authority for: draft fleet doctrine (tiers, roles, boarding draft rules, radiation move list, crystal core model) as design reference; not approved for play.
- Status hint: current draft ("design draft for review"); section 13 lists items still to settle; boarding and core rules are marked "Proposed" / "Open".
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

### docs/MINI_MMO_BASELINE_2026-11-29.md
- Date: 2026-11-29
- Kind: decision log
- Summary: Records the owner pinning Mini MMO master build 3 as the workable baseline, with measured tick results, what changed from the original, and what is not verified.
- Authority for: which build is the pinned Mini MMO v1 baseline (master build 3, zip sha256 given in line 3) and its measured tick numbers as of 2026-11-29.
- Status hint: historical baseline; later builds 64-66 and later docs supersede it for the current server work (see SESSION_SUMMARY_2026-12-09 and EGM reviews).
- Decisions:
  - Owner pinned Master build 3 as "workable for now" (line 3). Pinning is an owner decision.
  - Fresh worlds only for this baseline (line 4).
  - Owner's measured result: master build 3 median tick 40.6 ms, p95 69 ms, 1% over 75 ms (lines 6-13). Measurement, recorded.
  - Recommendation (not an owner ruling): keep world data on an SSD via SET_DATA_FOLDER.bat (line 21).
  - Not verified items listed (lines 24-27); "Short run: not yet a certification" (line 13).
- Open proposals: none marked as awaiting owner.

### docs/PLAN_DOCS_UPDATE_2026-12-11.md
- Date: 2026-12-11
- Kind: changelog
- Summary: Records the 2026-12-11 edits that brought the plan docs (handoff brief, build order, work order, TODO, rundown, core rules) into line with work orders 13m-13q, the scalability review and the scenario walkthrough.
- Authority for: none directly; it is a change log of plan doc edits; the source of the revised plan terms is WO 13m-13q and the scenario walkthrough it cites.
- Status hint: current as of 2026-12-11; says old WO 3 spare text, shards-as-hand-off-unit and gating rules are superseded by the rewritten brief.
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

### docs/SESSION_SUMMARY_2026-12-09.md
- Date: 2026-12-08 to 2026-12-09
- Kind: handoff
- Summary: Session handoff recording the owner's decisions on recovery, sharding, input storage, tick rate, services and modularity, the builds 64-66 results, the reset plan, and items waiting on the owner.
- Authority for: the owner decisions table in this file (recovery, shard count, inputs, tick, collision/visibility services, mining saves, journal, conductor job, workers growth, screens) as of 2026-12-09.
- Status hint: partly superseded — its shard size (72 default) is contested by EGM_PROJECT_REVIEW items 3-4 and the later plan (slots); build 66 "not yet tested" and "Waiting on you" items were open at the time; the 2026-12-11 docs supersede the hand-off design.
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

### docs/WORK_ORDER_TARGET_ARCHITECTURE.md
- Date: 2026-12-10 (edited in place 2026-12-11)
- Kind: design
- Summary: Target architecture work order for the Amann Assault MMO server: services and their copies, tick gating, inputs, placement and recovery, change-driven helper services, value and journal, and a long series of dated owner answers (sections 9a, 10-13r) that override older text.
- Authority for: target architecture of the MMO server (service roles, tick gating, change-packet pattern, value/hot-log/journal stores, takeover, health watcher, slots and shards, visibility/collision/line profile, contracts starter set, plane and sensor rules) as stated in sections 13m-13r with the precedence note at line 4.
- Status hint: current; the file itself says sections 13m-13q are newest and override older text; some older lines are marked "superseded by" (e.g. line 173 shard size, 322, 328-329, 334, 336-337 notes). Section 13r items are the latest owner answers.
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

### docs/egm_review_stations_2026-12-07/critic_report.md
- Date: 2026-12-07
- Kind: review/report
- Summary: One light-pass critic review (Stage 7) of STATIONS_IN_BATTLE_DESIGN_2026-12-07.md sections 10-12b, listing blockers, major issues and nits.
- Authority for: none (critic review; does not decide design)
- Status hint: historical review of a 2026-12-07 draft; findings may have been addressed since, not confirmed here.
- Decisions: none (no owner decisions stated in this file; it refers to the "owner's questions" only as the origin of sections 10-12, line 90).
- Open proposals: findings D-B1 to D-B4, D-M1 to D-M7 and S-series blockers are listed as review findings awaiting revision of the stations design (lines 10-82); none are owner decisions.

### mini_mmo/Amann_Mini_MMO_V1/docs/ARCHITECTURE_DECISIONS.md
- Date: 2026-11-22 (sections dated 2026-11-22; "Visual shader experiment - Nov 22, 2026")
- Kind: decision log
- Summary: Architecture decision records for Amann Assault NATS integration, latency cadence, gateway boundary, weather overlay, and sharding experiment scope.
- Authority for: NATS subject prefixing (AD-001), simulation cadence kept at 30 Hz with SNAP_HZ experiment (AD-002), browser gateway as only exposed endpoint (AD-003), and the 2026-11-22 decisions on process split and sharding experiment.
- Status hint: partly superseded in its own text: the sharding experiment and process-split decisions are described as preliminary; the later MASSDRIFT and EGM documents supersede the worker/sharding design.
- Decisions (these are headed "Decision" in the file; the file does not attribute them to the owner):
  - AD-001: prefix all Amann Assault NATS subjects with `amann.assault.` (line 4).
  - AD-002: keep deterministic 30 Hz simulation; SNAP_HZ=60 only in Windows experimental profile, 30 Hz default for npm start (lines 10-12).
  - AD-003: browsers use HTTP/SSE; only Node services use NATS (lines 16-17).
  - Visual shader experiment (2026-11-22): add optional WebGL2 weather overlay rather than replacing Canvas2D in one release (line 21).
  - 2026-11-22: weather process retries discovery; namespaced subjects for `wx.kf.get` (line 31).
  - 2026-11-22: split real NATS processes before split combat ownership; keep one battle authority and 30 Hz; legacy single-process mode kept for rollback (line 34).
  - 2026-11-22: NATS-based 1-vs-2-worker tick barrier benchmark labelled "isolated workload", not cross-shard complete (line 37).
  - Note at line 24: do not import 400 ms as Amann Assault cadence (not owner-attributed).
- Open proposals: none explicitly awaiting owner.

### mini_mmo/Amann_Mini_MMO_V1/docs/CIRCULAR_MINING_CONTRACT.md
- Date: 2026-11-27
- Kind: design
- Summary: Test contract v1 for Circular Drop Rook mining: ownership boundaries, bus contracts, beam test values, deploy and loss transactions, and recovery rules.
- Authority for: the Circular Drop mining test contract (ownership of ship position vs cargo stock, bus boundaries, deploy/loss transaction rules and wreck conversion formula for this test build).
- Status hint: current for the test build (implemented 2026-11-27); the file marks beam numbers as versioned test values, not final balance; later docs (master interview, mining report) add the 50% wreck basis as owner-confirmed.
- Decisions:
  - Clients can enable/disable an owned Rook's beam; they cannot supply quantity, crystal hit, grant, beneficiary or transaction (line 7). Design rule of the test contract.
  - Test pilots identities `pilot:<seat>` are local test identities, not real accounts; general contract obligations deferred (line 9).
  - Wreck minerals = existing cargo + floor(material value / 2); test hull values 100 (Rook) and 400 (dropship); the single 50% conversion; existing cargo not halved again (lines 42-44).
  - Lost holds cannot grant minerals; intact component salvage not implemented (line 44).
  - No extraction or orbit means minerals not spendable; test UI labels this limit (line 52).
  - Production scaling, normal descent, live radiation, warm spares, sustained performance and Windows qualification remain separate gates (line 52).
  - Beam values (range 220, half-angle 0.65 rad, rate 16/s falling to 25% at edge, capacity 60 Rook, 240 dropship) are "versioned test values, not final balance decisions" (lines 26-31).
- Open proposals: none awaiting owner in this file.

### mini_mmo/Amann_Mini_MMO_V1/docs/CONTINUOUS_SALVAGE_FLEET_BUILDER_AND_PHONE.md
- Date: none (refers to a 2026 pass; no date in file)
- Kind: notes
- Summary: Summary of an implementation pass adding a fleet block builder, vector geometry, a local salvage prototype, a Fleet Lab page, and an offline/PWA phone preview, with what is not yet connected.
- Authority for: none (prototype status note)
- Status hint: partly superseded: says salvage modes are not wired into NATS or orbital mission; later fleet doctrine and master interview cover the design.
- Decisions: none (no owner decisions stated; the file records a scope limit: "not a multiplayer MMO; do not claim multiplayer scaling or persistence", line 16).
- Open proposals: lines 12-16 list items needing a separate integration phase (ship position, collision, drone persistence, contracts, bay embark) - not owner-approved.

### mini_mmo/Amann_Mini_MMO_V1/docs/GEOGRAPHIC_WEATHER.md
- Date: none (references R2, R4, R5 runs; no calendar date)
- Kind: readme
- Summary: Run guide and technical reference for the geographic weather preview: dashboard roles, weather ownership and recovery, settings table, verification, and timing runs.
- Authority for: how the geographic weather preview is run, its tick settings (WX_* and PLAY_TICK_MS defaults) and its ownership/recovery rules, as documented for the preview build.
- Status hint: current preview documentation; some behaviour (e.g. weather ownership by regional coordinator) is later revised by the EGM master interview and WORK_ORDER docs (planetary/regional/local tiers replaced by one planetary simulation per WO 13i).
- Decisions: none explicitly owner-attributed. Stated defaults (not owner decisions): PLAY_TICK_MS 75, SEATS 8, WX_LOCAL_MS 350, WX_REGION_MS 750, planetary circulation every 5000 ms (lines 77-86, 146-147).
- Open proposals: lines 113-116 - Fleet Lab shared economy, cross-host ownership and multi-host election remain future work; Windows runtime validation still needed (lines 106-107).

### mini_mmo/Amann_Mini_MMO_V1/docs/MASSDRIFT_NO_AUTONOMY.md
- Date: none
- Kind: notes
- Summary: Describes the MassDrift-style shard ladder benchmark run with autonomous ship behaviour disabled, and the NATS conductor tick order.
- Authority for: how the no-autonomy benchmark ladder is run and its limits (not a multiplayer workload).
- Status hint: historical benchmark note; superseded by later MassDrift design docs.
- Decisions: none (no owner decisions). Stated limits only: "avoid interpreting a no-combat scenario as a maximum MMO player capacity" (line 9).
- Open proposals: "There is no conductor-to-owner player-command routing ... must be built and verified" (line 5), not an owner decision.

### mini_mmo/Amann_Mini_MMO_V1/docs/PERFORMANCE_CORE_AND_WEATHER.md
- Date: 2026-11-22
- Kind: notes
- Summary: Notes on performance telemetry and a weather cache change (cached gas field sampling, per-core CPU metrics, perf history page), with limitations.
- Authority for: none (implementation note)
- Status hint: historical note for the 2026-11-22 change; no benchmark claimed until owner A/B testing.
- Decisions: none. (Line 18: "No benchmark improvement is claimed until user A/B testing" is a stated scope rule, not an owner decision.)
- Open proposals: none awaiting owner.

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/Master-interview-v15.md
- Date: November 25-26 (no year in the file; sections dated "November 25" and "November 26")
- Kind: decision log
- Summary: Record of the owner's numbered answers 1-76 (plus later answers 38-76 and corrections) from the EGM interview on shared world, Circular Drop, economy and mining, ships, radiation, orbital window, supply contracts and worker scaling, taking precedence over earlier review language.
- Authority for: owner decisions on the Circular Drop vertical slice, radiation percentages and emitter rules, orbital window and gateway, supply/contract delivery rules, and worker scaling, as listed below (per the file's own precedence statement, line 3).
- Status hint: current for the subjects it covers; the file says it takes precedence over earlier review language; some points are explicitly superseded in-file (e.g. line 128 earlier table, line 264 earlier airdrop crystallization failure, line 311 deposit workflow superseded by answer 73, line 338 correction to Q71, line 352 wreck basis confirmed, line 360 17% supersedes 16%).
- Note: the file gives month and day only. Year not stated in the file; other project docs of this period are 2026, which is likely but not confirmed here.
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

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/conductor-integration/audit-tests.txt
- Date: none
- Kind: transcript/source
- Summary: Raw test-runner output (60 tests, all passing) for conductor/cargo/bus/recovery audit checks.
- Authority for: none
- Status hint: source material (test log; point-in-time output).
- Decisions: none.
- Open proposals: none.

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/conductor-integration/lobby-tests.txt
- Date: none
- Kind: transcript/source
- Summary: Raw test-runner output showing four HTTP lobby-to-simulation tests passing (1, 3, 4 and 8 pilots).
- Authority for: none
- Status hint: source material (test log).
- Decisions: none.
- Open proposals: none.

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/consolidated_review_report.md
- Date: 2026-11-26 (file states "November 26, 2026, owner timezone")
- Kind: review/report
- Summary: Consolidated result of the completed Elephant-Goldfish review of the Circular Drop handoff; the implementation plan failed readiness, with a seven-item action list (A1-A7) and raw-finding traceability.
- Authority for: review disposition of the Circular Drop handoff (which action items are open); it does not decide game design.
- Status hint: historical review snapshot ("preserved review snapshot"); its open actions were partly closed by later owner resolutions recorded in the Master interview (wreck basis, 17% effect), which the review itself says it does not reopen.
- Decisions: none new. It cites already-settled owner decisions: "Settled 50% wreck conversion and 17% harmful effectiveness are not reopened" (line 41) and that confirmed unencumbered cargo follows the default extractor allocation (line 63), which trace to the owner interview.
- Open proposals: actions A1-A6 are open review actions, not owner decisions; line 132 says isolate "actual gameplay-policy gaps", notably next-round roster retirement after permanent disconnect, for owner decision (not yet asked).

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/protocol/agents/structural.md
- Date: none
- Kind: other
- Summary: Persona definition file for the "Structural Goldfish" reviewer subagent in the Elephant-Goldfish Model review workflow.
- Authority for: none (process tooling, not project design)
- Status hint: source material (review tooling).
- Decisions: none.
- Open proposals: none.

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/protocol/resources/document_standards/zoom-out-standard.md
- Date: none
- Kind: other
- Summary: Quality-bar standard for high-level design review (context sufficiency, root problem, simplicity, altitude control, leverage existing code) used by the review workflow.
- Authority for: none (review standard, not project decisions)
- Status hint: source material.
- Decisions: none.
- Open proposals: none.

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/protocol/resources/execution_instructions.md
- Date: none
- Kind: other
- Summary: Shared execution rules for the Elephant-Goldfish Model skills (subagent isolation, artifact-first delivery, drafting constraints, interaction rules).
- Authority for: none (review workflow rules, not project decisions)
- Status hint: source material (tooling).
- Decisions: none (the file contains workflow rules for the tooling, not owner decisions).
- Open proposals: none.

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/stage7-structural.md
- Date: none (stage 7 of the 2026-11-26 review run)
- Kind: review/report
- Summary: Structural review of docs/HANDOFF.md with one Major finding (ST7-1): the handoff lacks a documented evaluation of viable alternatives for durable acceptance while keeping R15.
- Authority for: none
- Status hint: historical review finding; the consolidated review (A2) carries it forward.
- Decisions: none.
- Open proposals: ST7-1 recommends adding a comparison of stream-backed durable acceptance vs database journal/outbox (awaiting engineering/owner decision on the design, not decided here).

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/deployment-integration/REPORT.md
- Date: 2026-11-26 (file: "November26,2026 (owner timezone)")
- Kind: review/report
- Summary: Checkpoint report for physical dropship deployment (manifests, passenger unloading, release timing, carrier-loss ordering) integrated into the two-worker conductor, with test evidence and limits.
- Authority for: the implemented deployment-manifest and physical-unloading behaviour of this build, as reported; not a design decision record.
- Status hint: current as a checkpoint for this build (2026-11-26); its own limits say mining, extraction and orbit remain unfinished.
- Decisions: none explicitly owner-attributed. Implemented behaviours (not stated as owner approvals): shared lobby unloading choice with readiness reset on change (line 9); sequential exit clearance and 60-second timed interval, first release immediate (line 9); owner-checked self-destruction (line 10). The phrase "owner-checked" refers to a check in code, not an owner ruling.
- Open proposals: line 38-40: next step is to connect Rook mining contact and cargo transactions; physical cargo seeding not done.

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/deployment-integration/browser-test.txt
- Date: none
- Kind: transcript/source
- Summary: Failed browser-test run log: real HTTP lobby deploy test failed because Chromium could not launch (executable not found).
- Authority for: none
- Status hint: source material (failed test log; browser test unverified).
- Decisions: none.
- Open proposals: none.

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/mining-integration/mining-tests.txt
- Date: none
- Kind: transcript/source
- Summary: Raw output of seven mining-contract tests (all passing), covering beam range, contested crystals, crash conversion, and cargo projection rejection.
- Authority for: none
- Status hint: source material (test log).
- Decisions: none.
- Open proposals: none.

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/current/Owner-review.md
- Date: 2026-11-25 (title "November 25 owner review"; year not stated in file)
- Kind: decision log
- Summary: Owner review of the November 25 Amann Assault state: the owner's rulings on persistence, dropship departure, abandonment, mining, wreck salvage, fleet-building carriers, contracts on the server, and salvage allocation at extraction, plus pointers to the Master interview.
- Authority for: the November 25 owner rulings on Circular Drop persistence, departure/abandonment, mining and wreck salvage, on-planet fleet-building carriers, and extraction salvage allocation, as listed below; the file says "Latest owner rulings ... are in Master-interview.md" (line 3), so Master interview answers take precedence on overlapping subjects.
- Status hint: partly superseded: lines 16, 18, 24 and 26 are later refined or replaced by answers in Master-interview-v15 (e.g. the 50% wreck basis confirmed on 2026-11-26) and the R15 map; Circular Drop line 26 and 35 remain as stated.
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

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/prior/Disposition-check.md
- Date: none
- Kind: review/report
- Summary: Short disposition note for the Circular Drop extraction finding, stating that independent player extraction is agreed and that whether a player may keep piloting left-behind ships is still undecided by the owner.
- Authority for: none
- Status hint: historical review disposition (prior review).
- Decisions:
  - Quotes the owner rule "Players may extract individually." (line 3). Stated as the owner's rule; one player can leave while others continue (line 3).
- Open proposals: whether a player can leave some ships in combat and keep piloting them (line 3) - owner has yet to decide.

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/prior/R15-interface-map.md
- Date: 2026-11-25 (section "November 25 owner rulings"; year not stated in file)
- Kind: review/report
- Summary: Interface map of the R15 build: owner rulings restated (same as Owner-review), historical command trace, bus vocabulary, operator switches, save boundaries and evidence key.
- Authority for: the restated November 25 owner rulings (lines 7-17) and the mapping of entry points and bus subjects of the historical and R15 builds as of this review; the owner-ruling part defers to Master-interview for later answers.
- Status hint: partly superseded: some subjects (wreck basis, orbital window, contract rules) were answered later in Master-interview-v15; bus map is a historical map (commit 074449a) and says to confirm against the release.
- Decisions (owner rulings restated, same wording as Owner-review, lines 7-17): after departure may abandon and return to orbit (line 7); unpowered surface ship crashes and crystallizes (line 8); mining yields minerals; wrecks crystallize; depleted crystal despawns; 50% wreck rule preserved pending decision (line 9); Rooks in Circular Drop, every ship or at least every other ship; wreck eligibility immediate (line 10); Radiant Warfront = earlier name for Amann Assault; one ship at a time control (line 11); size and hangar fit (line 12); disconnect behaviour (line 13); on-planet fleet-building mode with carriers (line 15); Circular Drop owner decision (Nov 25): buy/sell/build in orbit after departure; all participating players launch together only when ready (line 17).
- Open proposals: line 19 recovery efficiency per beam type (no values approved); line 21 fleet-builder evidence conflict (18-ship cap, grid, launch not established); line 85 illustrative retry flow and two-process failure trace still required.

### prototypes/05-extraction/README.md
- Date: none
- Kind: readme
- Summary: Readme for prototype 05 (dropship, battery vessel, harvester and extraction mission economy), with run instructions, systems, the extraction gate question and a list of deferred items.
- Authority for: the prototype 05 mission/extraction mechanics as built in this prototype (not the live game).
- Status hint: historical prototype readme (build order step 5); later Circular Drop docs supersede extraction rules.
- Decisions: none. Items are explicitly "Deferred (flagged, not decided)" (lines 39-43): battery tether, cloaking field, detonation rad-matchup scaling, battery-vs-field upgrade path (open fork), crashed-salvage nuance, capital class.
- Open proposals: line 33 "Is extraction a gamble, not a win button?" - gate question with headless proxy result, human playtest question still open.

### prototypes/01-juggle/README.md
- Date: none
- Kind: readme
- Summary: Readme for prototype 01 (The Juggle), a one-ship-at-a-time momentum game with run controls, design notes and a headless gate result.
- Authority for: prototype 01 design notes only.
- Status hint: historical prototype readme (build order step 1).
- Decisions: none.
- Open proposals: line 32-33 "Is it tense with 4 ships?" - human playtest question still open.

### mini_mmo/Amann_Mini_MMO_V1/CHANGELOG.md
- Date: 2026-11-22 to 2026-12-11 (per-entry headings; several Circular Drop entries have no date line, see line refs)
- Kind: changelog
- Summary: Version-by-version changelog for the Amann Assault / Mini MMO v1 builds from the 2026-11-22 NATS work through R10-R15, Circular Drop, Mini MMO builds 1-18, and Builds 17-67 (component framework, weather, crew, garage, admin controls, journal process), recording owner reports and owner rules as they shaped each build.
- Authority for: none as a whole (changelog); it is the record of what each build changed. Owner rules are cited per entry below.
- Status hint: mixed. Entries are historical per build; the 2026-12-11 build 67 entry is the newest. Several entries say later builds supersede them (e.g. line 368 superseded boarding phase 1 and weather step 1; line 448 known limit; line 260 and 262 notes). Current design authority is in the WORK_ORDER and EGM docs, not here.
- Decisions (owner-attributed, by line; other build behaviour listed only where the entry states it as recorded policy):
  - L22 (R8): owner reported gold/amber circles still flashing; amber pulse ring removed.
  - L33 (R7): packet recorder, interactive topology viewer and full game replay deferred "per the owner's scope correction".
  - L172 (Circular Drop post-EGM): owner-approved disconnect/reconnect and readiness-retirement policy recorded.
  - L177 (Circular Drop radiation and cargo bus): CD-RADIATION-01 and CD-CARGO-BUS-01 recorded "from explicit owner approvals"; orbital overflow status kept unapproved here.
  - L180-182 (Circular Drop overflow): CD-OVERFLOW-01 "approved orbital overflow handling" recorded.
  - L198: compromised-worker containment is an explicit production gate (entry text).
  - L253 (master build): world data folder on an SSD (recommendation in text).
  - L281 (build 6): old saves refused; "Start a FRESH data folder" (instruction).
  - L297 (build 8): roster fixed once everyone is ready; open roster later; seats 8.
  - L294-296 (build 8): username and password login, at least 4 characters, lockout after five wrong attempts (30 s) (stated build rule).
  - L301-308 (build 9): owner-facing HUD and dock recharge rule - energy moved from dropship battery into docked ship, only for pilot's own docked ships (rule in entry).
  - L326-333 (build 12): owner report on build 11 accepted as requirements: launch needs cargo doors open with a refusal; charging needs doors closed; opening doors stops charging; charge slots and rate are carrier properties; hangar colours; descent page shows held reasons (all implemented per owner report).
  - L345-346 (build 14): owner brief - use the component art pack; make everything modular and scalable with levels in between; no hard-coded limits until playtests; component design bible open-ended; medium ships 4-6 times bigger than small ones.
  - L356 (build 15): owner said yes to component-driven stats (charge slots and rate) and to Hangar page reading the catalogue; keep it editable, dynamic, no hard limits, scalable.
  - L364-369 (build 67, 2026-12-11): server controls admin-only (AMANN_ADMIN default local); value queue never drops value; "Tests were not run in the cloud session, per the owner's instruction" (L369).
  - L371-393 (build 66, 2026-12-08): journal in own process; saving leaves the tick; service table; first clock tick may wait up to 30 s. Not an owner-attributed decision; "Not yet run" (L393).
  - L400-404 (build 65): mining saved once a second; crash drops the waiting tally; "At most about a second of mining is lost (owner decision 2026-12-08)" (L404).
  - L484-485 (build 60): seats and workers are settings - "owner's HARD RULE: modular and scalable" (L484); AMANN_MAX_SEATS 2-256 default 8; AMANN_WORKERS 1-16 default 2 (L485-486).
  - L498-499 (build 60): virtual LAN steps 8 -> 16 -> 32 -> 64 pilots by default.
  - L517, L525, L533, L547 (builds 57-60): "Test suites were not run (owner's choice)" - owner's test-run instruction.
  - L518 (build 60): more than 8 real people not supported by screens yet (stated limit).
  - L549-551 (build 56): owner reported battle weather was jumpy; "Interpolate weather" option added (on by default).
  - L561 (build 55, owner rules 2026-12-07): a player is one person in the world and holds one station at a time; a damaged station keeps its crew and they can leave any time; crew leaves only on death or station destruction.
  - L577 and L593 (builds 53 and 52): crew commands - owner only for crewGrant and crewStation (entry text).
  - L608 (build 50): owner: AI loses efficiency per status level (heat or other), scalable and modular (quoted).
  - L620 (build 49): owner design - instead of crew, a sub-AI module plugs into each station and wires back to a master AI core.
  - L628 (build 48): owner decision - security and hangars get their own station parts.
  - L689 (build 40): "Found, not changed yet (owner decision)": parts grow faster than the grid on the biggest hulls.
  - L699 (build 39): the owner can grant a station to another player and take it back.
  - L720 (build 36): owner: "some are 1x2, 2x1 etc, some are 90 angles" - parts made square on bigger ships.
  - L728 (build 35): owner: footprints must be a uniform size to fit - square footprints adopted.
  - L737 (build 34): owner reported garage click bug, ship picture bug, Band Lab slowdown after ~10 minutes; fixed.
  - L741 (build 34): "Waiting on the owner's choice of graphics-first shapes" (open at the time; build 37 later followed the drawing-first rule).
  - L745 (build 33): owner: "we need to slow the sim down" - weather runs at the game clock (one sky second per 23 game seconds).
  - L754 (build 32): owner asked weather updates to be fast and clients to interpolate; grid stays on server for now; globe is a pre-rendered shell observation.
  - L766 (build 31): owner - the rad map must be the same for everyone and draw fast and consistently.
  - L776 (build 30): owner asked for a zoom slider, the orbital gateway and descent storyboard in the game, and live weather planet behind every menu.
  - L786 (build 29): owner asked for vertical cells to mix the bands more.
  - L795 (build 28): owner - exposed surface reacts more; discourage vapour and sprays; gas condenses into bubbles for play.
  - L804 (build 27): owner rules for bands - mixing, friction between bands, not one front; nothing resupplied (gas used up into crystal); very low pressure spawns the lowest radiation and makes a storm.
  - L821 (build 25): owner asked for Coriolis from planetary rotation.
  - L830 (build 24): owner asked to see the weather spinning like Jupiter; rotation applied.
  - L840-841 (build 23): owner idea "absorbed pockets" recorded as shelved (no consumption rule yet).
  - L848 (build 22): owner - four crystal types, both gases drop, opposite seams storm too, crystals only on high-strength events, build handles for tuning, stir the sky with rotation.
  - L885-887 (build 18): owner asked for five size tiers with naval names, typical ship roles, components that make hulls into roles, boarding, atmosphere ships, radiation reactions, crystal cores and GPU effects (content requested).
  - L900-902 (build 17): owner asked for a bigger inside view with a square grid over the detailed hull outline, all ships imported from the old garage, place components on the outline, buy at market, rotate parts, see total output.
  - L910 (build 16): owner: do both (repair bay into the garage; installing components from the Hangar page); keep scalable, modular and growable.
  - L918 (build 16): interiors private to the captain (owner: other ships should not receive or draw your interior).
  - L699 and L649 (build 45): owner can take up any corridor, door, hatch or locker tile to redesign the interior; built-in parts cannot be removed as tiles.
- Open proposals: L303 (not in this build: repair with crystals, buying ships, orbit credit speed-up, miner ships, open roster, bots, weather on ships); L689 and L741 (owner decision asked); L908 (not built: station shop, multicrew inside view, interior scanner); L918-area and build 14 Bible items; L518 (screens for more than 8 players).

## Coverage

Every path on the assigned list was read in full (all 32 files; the CHANGELOG was read in three chunks covering lines 1-918). No file was skipped. Nothing was run, committed, pushed or deleted.

- DECISIONS.md: read in full
- docs/EGM_PROJECT_REVIEW_2026-12-09.md: read in full
- docs/EGM_SCALABILITY_REVIEW_2026-12-11.md: read in full
- docs/FLEET_DOCTRINE_V0_2026-11-30.md: read in full
- docs/MINI_MMO_BASELINE_2026-11-29.md: read in full
- docs/PLAN_DOCS_UPDATE_2026-12-11.md: read in full
- docs/SESSION_SUMMARY_2026-12-09.md: read in full
- docs/WORK_ORDER_TARGET_ARCHITECTURE.md: read in full
- docs/egm_review_stations_2026-12-07/critic_report.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/CHANGELOG.md: read in full (lines 1-918)
- mini_mmo/Amann_Mini_MMO_V1/docs/ARCHITECTURE_DECISIONS.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/CIRCULAR_MINING_CONTRACT.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/CONTINUOUS_SALVAGE_FLEET_BUILDER_AND_PHONE.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/GEOGRAPHIC_WEATHER.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/MASSDRIFT_NO_AUTONOMY.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/PERFORMANCE_CORE_AND_WEATHER.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/Master-interview-v15.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/conductor-integration/audit-tests.txt: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/conductor-integration/lobby-tests.txt: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/consolidated_review_report.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/protocol/agents/structural.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/protocol/resources/document_standards/zoom-out-standard.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/protocol/resources/execution_instructions.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/stage7-structural.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/deployment-integration/REPORT.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/deployment-integration/browser-test.txt: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/mining-integration/mining-tests.txt: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/current/Owner-review.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/prior/Disposition-check.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/prior/R15-interface-map.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/prototypes/05-extraction/README.md: read in full
- prototypes/01-juggle/README.md: read in full
