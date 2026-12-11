# Index build part 4

Decision index entries for group 4 (read-only pass).

### docs/CODE_REUSE_MAP_2026-12-11.md
- Date: 2026-12-11
- Kind: review/report
- Summary: Consolidated verdict of five reviewer reports on build 66 code (keep/move/rewrite/drop per area), with fix-first risks, built-vs-doc claim check, hard-coded number inventory and six open owner questions.
- Authority for: none (review input only; the reviewed work is not authoritative here)
- Status hint: current (dated 2026-12-11; recommendations only, not adopted)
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

### docs/CREW_WALKING_AND_STATIONS_2026-12-07.md
- Date: 2026-12-07 (builds 39-47; includes a build 40 note)
- Kind: design
- Summary: Crew walking, stations, suits, lockers and ship-to-ship takeover on the ship builder grid, with build-by-build log through build 47 and owner questions still open.
- Authority for: crew walking, stations, suits, lockers and structure tiles (build 39-47 behaviour)
- Status hint: current (dated 2026-12-07; the "Still open" items are unresolved; the parked brainstorm it started is noted in the memory notes)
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

### docs/HANDOFF_2026-12-09.md
- Date: 2026-12-09 (START HERE block updated 2026-12-10)
- Kind: handoff
- Summary: Start-here handoff for the MassDrift-aligned server rebuild, with reading order, glossary, build 66 state, the ordered work plan, owner rules and open owner questions.
- Authority for: owner rules restated for the server rebuild (MassDrift as reference, modular, conductor one job, measurement limits); the work order sequence in lines 108-124 (which states it replaces earlier orders)
- Status hint: partly superseded (the START HERE block is dated 2026-12-10 and says it replaces earlier orders; the "Handoff, 2026-12-09" body below it is older and points to other docs that may supersede it)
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

### docs/HANDOFF_DESIGN_BRIEF.md
- Date: 2026-12-11 (revised for WO 13m-13q)
- Kind: design
- Summary: Design-only brief for moving slots and shards between workers (crash takeover, planned move, warm spare, edge cases, settings table, PASS/FAIL harness criteria), with owner-tagged rulings from work orders 13c-13q.
- Authority for: hand-off mechanism and its settings table (section 9) and PASS/FAIL criteria (section 10.4), as the design of record for slot/shard hand-off
- Status hint: current (dated 2026-12-11; states that items in section 12 "Answered" were accepted by the owner in WO 13q; the revision describes itself as replacing the earlier version)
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

### docs/MASSDRIFT_REFERENCE_ARCHITECTURE.md
- Date: none (sources are video transcripts dated by filename 20261123; the doc has no date of its own)
- Kind: source material (reference record of MassDrift, from transcripts)
- Summary: Factual record of MassDrift's server (pods, two-phase tick, sharding, failure and recovery, data flow) cited to transcript timestamps, with a list of what is not stated.
- Authority for: what MassDrift does (the design reference that every review reads first, per HANDOFF_2026-12-09); anything not in it must be labelled "our gap-fill"
- Status hint: current (referenced as source of truth in HANDOFF_2026-12-09; it is a record of others' statements, not of owner decisions)
- Decisions:
  - Line 29: The owner, who watched the videos, confirms there is a single conductor.
  - Line 36: Rule for us: copy MassDrift's shard-move mechanism; fill only the gaps the videos skip, and label them as ours.
  - Line 37: Rule for our design: a job that grows with players belongs in a replicated pod, never in the conductor; the conductor only ticks and collects acks.
  - Line 38: Fan-out source summary (not a decision; source is FANOUT_VIDEO_SUMMARY.md, a summary of a video, not a transcript).
- Open proposals: none

### docs/SMALL_CRAFT_PARTS_MANEUVERS_AND_HEAT_2026-11-30.md
- Date: 2026-11-30
- Kind: design
- Summary: Small strike craft design (square uniform tiles, multi-tile parts, manoeuvre modules, heat as a build resource) with the first build and brainstorm, placeholder numbers and open questions.
- Authority for: small craft (seven hulls) tile grid, module and heat design as built through this doc's first build; the uniform square tile size
- Status hint: current (status says first build plus brainstorm; numbers are placeholders for playtests; section 7 lists what is not built)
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

### docs/review_pending_work_2026-12-07/zoom_out_report.md
- Date: 2026-12-07 (folder name; review of PENDING_WORK_2026-12-07.md)
- Kind: review/report
- Summary: Stage 5 zoom-out review and inventive-catalyst review of the pending-work plan for crew, weather and leases, listing major and nit findings, false compromises and resolutions.
- Authority for: none
- Status hint: historical (a review of the 2026-12-07 pending-work plan; it cites code line numbers and decision numbers from that date and proposes changes that later builds may have resolved)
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

### docs/sweep/part_B.md
- Date: none in file (entries dated 2026-11-29 to 2026-12-09)
- Kind: other (backlog sweep status table)
- Summary: Line-item status table (DONE, PLANNED, MISSING, SUPERSEDED, NEEDS INFO, SHELVED) for items from PENDING_WORK_2026-12-07, LATER_NOTES, MINI_MMO_BASELINE, LIVE_NATS_RUN, NEXT_PHASE_REVIEW and CLAUDE_MEMORY_NOTES, recording many owner answers.
- Authority for: none (it is a status index; its rows point to TODO and work-order sections)
- Status hint: partly superseded (its own rows mark items SUPERSEDED; HANDOFF_2026-12-09 says the backlog must be re-swept and merged, so this is input, not current truth)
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


### docs/LIVE_NATS_RUN_2026-11-29.md
- Date: 2026-11-29
- Kind: changelog (test run results)
- Summary: Short container run of build 9 against nats-server 2.11.8 with normal and flood command loads, tick percentiles and broker test results (explicitly not a certification).
- Authority for: none
- Status hint: historical (build 9 container run; the doc says numbers differ on the owner's machine)
- Decisions:
  - none
- Open proposals: none (it notes a live run on the owner's machine is still planned)

### docs/notes/CLAUDE_MEMORY_NOTES_2026-12-09.md
- Date: 2026-12-09 (copy; entries dated 2026-11-29 to 2026-12-08)
- Kind: notes (copy of Claude Code memory notes)
- Summary: Git copy of the eight Claude Code memory notes for this repository, covering owner working rules, persistence models, MassDrift alignment, the pinned baseline and crew skill rules.
- Authority for: owner working rules as copied here (the live notes in claude.ai Settings may change, per the file)
- Status hint: partly superseded (the 2026-12-08 entry supersedes the 2026-11-29 and 2026-12-07 restore-window rules, as the file itself states at line 20)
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

### mini_mmo/Amann_Mini_MMO_V1/assets/components/DECISIONS.md
- Date: none
- Kind: decision log (design decisions for component art)
- Summary: Six-line record of visual design decisions for the components asset library (square 128x128 viewBox, layered art, cue colours, port data and snapping).
- Authority for: visual design rules for the components asset library (viewBox invariant, layer separation, cue colours)
- Status hint: current (no date; no supersession marked)
- Decisions:
  - Line 2: Square 128x128 viewBox remains invariant; artwork dimensions are independent of simulation footprints (recorded design decision; not attributed to the owner).
  - Line 3: Neutral base, independently tinted alpha mask and fixed category details are separate layers (recorded design decision).
  - Line 3: Cyan pipe accents, amber conveyor arrows, teal walkable corridors, steel bulkheads; rarity is independent of these cues (recorded design decision).
  - Line 4: Port data and 90-degree rotation enable proposed visual snapping; closed gate state is not inferred from rarity or image colour; no live resource transport or navigation is implemented (recorded design decision).
  - Line 5: Related assets share visual design families; final production art can replace layers without changing type identifiers (recorded design decision).
- Open proposals: none (line 4 "proposed visual snapping" is a proposal, not approved)

### mini_mmo/Amann_Mini_MMO_V1/docs/GPU_SHIPS.md
- Date: none
- Kind: readme
- Summary: How to use and the technical design of the GPU (WebGL2) ship-rendering experiment, with future stages and caveats.
- Authority for: GPU ship renderer experiment controls and design (keys B, G, V, Z; Canvas fallback)
- Status hint: current (no date; describes an experiment, and the sweep notes the GPU renderer is kept)
- Decisions:
  - none (line 11-15 are technical design; "future stages" at lines 17-21 are plans, not approvals)
- Open proposals (awaiting owner):
  - Lines 18-21: profile 1000 ships; move health rings and projectiles to instanced rendering; ship parts as damageable data; crystal wreck geometry reuse.

### mini_mmo/Amann_Mini_MMO_V1/docs/MASSDRIFT_TICK_LADDER.md
- Date: none
- Kind: readme
- Summary: How to run the MassDrift-style apply/calculate tick ladder test (400 to 33.3 ms stages), with the protocol it follows and its limitations.
- Authority for: none
- Status hint: current (no date; describes a test prototype)
- Decisions:
  - none (line 4 states the goal to start near 400 ms and cautiously decrease; a goal, not an owner ruling)
- Open proposals: none

### mini_mmo/Amann_Mini_MMO_V1/docs/PERFORMANCE_OVERLAY_SHARD_HOTFIX.md
- Date: 2026-11-23
- Kind: changelog (hotfix note)
- Summary: Hotfix making the performance overlay tolerate missing sim.perf fields after the two-shard conductor crashed it, with validation and rollback notes.
- Authority for: none
- Status hint: historical (dated 2026-11-23, rollback baseline archive)
- Decisions:
  - none (scope statements such as "leave the server unchanged" are hotfix scope, not owner rulings)
- Open proposals: none

### mini_mmo/Amann_Mini_MMO_V1/docs/R15_INTEGRATED_SORTIE.md
- Date: 2026-11-24
- Kind: readme
- Summary: Start-up, module-switch, scope and verification guide for the R15 integrated modular sortie preview (one local sortie vertical slice, not the full MMO).
- Authority for: R15 preview scope boundaries and module-switch behaviour
- Status hint: historical (build R15 dated 2026-11-24; the doc says Windows playtest pending)
- Decisions:
  - Line 13: Core settlement and ownership cannot be disabled by module switches (design rule as stated in the doc).
  - Line 31: Non-disableable invariants: authenticated session binding, ownership validation, mission idempotency, credit and inventory transactions, SQLite audit events, cargo reservations, deterministic mission state, anti-dupe checks, authoritative settlement (design rule as stated).
  - Line 46: Do not put this server on the public Internet; loopback-only authentication is for testing and is not production security, multiplayer ACLs or cheat protection (stated rule).
  - Line 44: Rescue requests remain local drafts; preview wreck proximity is angular, not final interception (scope statement).
- Open proposals: none

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/Review-scope.md
- Date: none (EGM review context; related files dated 2026-11-26)
- Kind: review/report (review scope)
- Summary: Scope and authority note for an uninterrupted five-stage EGM documentation review, listing context files, limits and the unapproved milestone proposal.
- Authority for: none
- Status hint: historical (EGM review scope for an earlier review cycle)
- Decisions:
  - Line 3: Uninterrupted five-stage EGM review per the user's standing authorization (owner standing authorization).
  - Line 7: The owner has authorized independent review and proceeding through routine stages without approval prompts.
  - Line 9: The owner confirmed the need for milestones and requested game and real-life research, then requested this fresh review.
- Open proposals (awaiting owner):
  - Line 9: Milestones (purchased or reserved, accepted, cargo collected, underway, progress, outcome, settlement) are an unapproved proposal, explicitly "not an owner ruling".

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/zoom_out_second_report.md
- Date: none (stage 8 of an EGM review cycle)
- Kind: review/report
- Summary: Stage 8 second zoom-out review of the consolidated review package: architecture judged coherent and preserving R15, with three bounded clarifications.
- Authority for: none
- Status hint: historical (stage 8 review of an earlier review package)
- Decisions:
  - none
- Open proposals (awaiting owner):
  - S1: do not block delegated engineering on the unresolved policy groups; bind each policy only to its dependent gate.
  - S2: add the existing Canvas fleet-mode behaviour and fallback to the preservation gate.
  - S3: verify or reword completion statements until the final artifact is assembled.

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/stage5-catalyst.md
- Date: none (stage 5 of an EGM review; cites a 2026-11-26 review file)
- Kind: review/report
- Summary: Stage 5 inventive-catalyst review of HANDOFF.md, finding no false compromise and listing the read receipts.
- Authority for: none
- Status hint: historical (stage 5 result for an earlier review cycle; its own text says it does not certify readiness)
- Decisions:
  - Line 7: The approved planet-wide authoritative/weather pause is a stated consistency policy (the doc calls it approved; the owner approval itself is not restated here).
  - Line 7: Settlement-only outages may delay payouts while unrelated combat continues (stated distinction, as recorded by the reviewer from HANDOFF.md).
  - Line 7: Undefined contract obligations may be deferred without freezing independent engineering work (stated distinction).
- Open proposals: none

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/protocol/resources/document_standards/implementation-readiness-standard.md
- Date: none
- Kind: other (document quality standard)
- Summary: Quality standard for implementation plans and task lists: a plan passes only if a fresh engineer can execute it with zero design choices left open, with phasing and required detail.
- Authority for: the bar that implementation plans and task lists must meet (zero-decision rule)
- Status hint: current (no date; standard text)
- Decisions:
  - Line 14: Zero-decision rule: a plan must leave zero design or architectural choices to the implementer (standard rule, not attributed to the owner).
  - Line 22: Plans must partition work into incremental phases, each leaving the codebase stable, buildable and testable (standard rule).
- Open proposals: none

### mini_mmo/Amann_Mini_MMO_V1/docs/CIRCULAR_DROP_OWNER_RESOLUTIONS.md
- Date: none in file (resolutions recorded after the completed EGM review; the bus spec that cites them is dated 2026-11-26)
- Kind: decision log
- Summary: Four owner rulings on Circular Drop (disconnect rule, initial radiation scope, bus-tracked cargo, orbital overflow), each with acceptance cases and a note that no game code changed.
- Authority for: Circular Drop disconnect/readiness rule (CD-DISCONNECT-01), initial radiation slice scope (CD-RADIATION-01), cargo on the bus (CD-CARGO-BUS-01), orbital storage overflow (CD-OVERFLOW-01)
- Status hint: current (approved rulings; the file says they are design approvals, not implementation or test results)
- Decisions:
  - CD-DISCONNECT-01 (approved; owner replied "Yes" to the five-point disconnect rule), lines 3-13: disconnected players' ships stay in the world under existing unattended-flight rules (line 7); the player may reconnect and regain control, subject to the personal-exit rule, and reconnection does not authorise a new drop after personal departure (line 8); disconnecting never automatically abandons or destroys ships (line 9); once all a disconnected participant's ships are extracted or destroyed, they no longer block next-round readiness, without auto-enrolment (line 10); cargo settlement continues independently (line 11); connections, sortie participation, physical ship state, settlement and readiness are separate fields (line 13); a connection loss is not an abandon command (line 13).
  - CD-RADIATION-01 (approved; owner replied "Yes" to the initial radiation scope), lines 31-41: all participants start in the same native radiation type (line 35); native/core efficiency 100% matching, 67% adjacent, 34% opposite (line 36); extraction window 20 minutes open then 20 minutes closed (line 37); artificial protection and recharge emitters deferred from the initial slice (line 38); earlier approved orbital-arrival validation and coordinated planet/window pause still apply (line 39).
  - CD-CARGO-BUS-01 (owner explicitly confirmed "So yes we need to keep it on the bus then"), lines 43-59: authoritative cargo changes, reservations, transfers, destruction and extraction are tracked through the bus and durably recorded by the cargo authority (line 47); clients request actions and cannot assert quantities, custody or successful extraction (line 47); one active writer per owned hold or lot (line 47); contract evaluation is a separate event-driven module, not per-frame (line 56); diagnostics must expose backlog age, retries, rejects and per-hop timing (line 57).
  - CD-OVERFLOW-01 (approved; owner replied "Yes"), lines 61-82: extraction succeeds even when orbital storage is full (line 65); unloaded quantities must fit available storage, and excess stays in the extracted ship's hold rather than being duplicated or discarded (line 66); the player may sell eligible retained cargo, free station space or expand storage before unloading, subject to existing contract entitlement (line 67); every unload, sale and custody change goes through the bus-tracked transaction path with durable receipts (line 68); a retry returns the original result and does not credit cargo again (line 69).
- Open proposals: none in this file (the acceptance cases at lines 17-22 and 73-78 are to implement, not decisions)

### mini_mmo/Amann_Mini_MMO_V1/docs/CIRCULAR_DROP_BUS_SPEC.md
- Date: 2026-11-26 (line 3)
- Kind: design
- Summary: Proposed durable bus, cargo, journal and recovery specification for Circular Drop (two combat workers plus a separate cargo worker), with interface contracts, schemas, lifecycle rules, phases A-F and protocol test matrix; explicitly not implemented or certified.
- Authority for: Circular Drop durable-bus and cargo-ledger design as proposed (Appendix B is the Phase B executable contract, repaired by B7); subject to the owner rulings in CIRCULAR_DROP_OWNER_RESOLUTIONS.md
- Status hint: partly superseded (lines 50 and 328: the harness contract supersedes Appendix B signatures for the isolated harness, and B7 replaces conflicting B2 allocation and status signatures; the document says the final B7 repairs have not had an independent pass)
- Decisions:
  - none stated by the owner in this file. Line 9 and line 167 defer to the owner resolutions (CD-DISCONNECT-01 and CD-CARGO-BUS-01); line 167 restates the disconnect and readiness rule consistently with them.
  - Line 5 and line 137: design choices (two combat workers initially; a separate cargo worker; worker count is not player count; replace `id % 2` routing before adding workers). Proposed, not owner-approved.
- Open proposals (awaiting owner or review):
  - Line 3: "proposed engineering design for independent review"; no implementation or acceptance claimed.
  - Line 171-182: phases B-F are proposed; phases C-F need extra visual or physics details before being offered as zero-decision plans.
  - Line 211: performance gate (no more than 10 % deterioration in frame or input p95) is an engineering proposal, not a measured or owner-observed baseline.
  - Line 219: follow-up designs needed (descent and ascent presentation, collision mapping, orbit UI extraction, distributed checkpoint compatibility, multi-host failover, arbitrary hangar geometry, same-planet cargo partition splitting).
  - Line 135: warm spare and fencing by physical termination (design, not approved).

### mini_mmo/Amann_Mini_MMO_V1/docs/HANDOFF_2026-11-22_ARCHIVED.md
- Date: 2026-11-22
- Kind: handoff
- Summary: Archived 2026-11-22 handoff for Amann Assault (what the game is, how to run it, code map, measured numbers, feature status, a summary of design decisions 1-31, open questions and working conventions).
- Authority for: none now (archived; its decision summary points to DECISIONS.md at the Classwork root, which is not on this list)
- Status hint: historical (filename says ARCHIVED; dated 2026-11-22; later documents and builds supersede its feature status and measurements)
- Decisions (owner decisions, as summarised in this file; full text lives in DECISIONS.md, not on this list):
  - Line 125: Update levels by distance (decision 25), marked TESTING.
  - Line 166: "Effects on ships are OFF (owner's call)" for weather; zones are look-and-feel only (weather architecture).
  - Line 226-229: Decisions 1-15: early calls (descent energy bank, battery vs shield tracks, shield crowding, part grid shapes, IFF and friendly fire, artillery, camera modes, multiplayer world and salvage, descent on the live map, weighted-random parts, capitals as dropships with weak points, arc-entry locks, pacing, turning radius, APM-matched AI).
  - Line 230: Decision 16: name "Amann Assault". Decision 17: cones, carrier and tutorial batch.
  - Line 230-231: Decision 18: ships never stall. Decision 19: MMO-ready architecture. Decision 20: beat mode. Decision 21: turn mode (planned).
  - Line 231-232: Decision 22: weather architecture (zones first, effects off, top-down layers, logged keyframes).
  - Line 232-233: Decision 23: missiles, Fleet Battle, 8 players.
  - Line 233-234: Decision 24: scaling options (A MassDrift player shards, B location cells with hand-off, C fleet trackers that merge in engagements).
  - Line 234-235: Decision 25: distance-map update levels (TESTING).
  - Line 235-236: Decision 26: fractal fleets (leash areas, rally points, tethers, shields as equipment, hangars and evac, agency, defection).
  - Line 236-237: Decision 27: contracts and negotiation. Decision 28: hiring market, yellow and red rescue alerts with blind bids.
  - Line 238-239: Decision 29: REP (hidden tracks, slow, weighted votes, investigations, badges and history, visible Command, REP-gated commanding, Material, Level from XP, rough bands).
  - Line 240: Decision 30: ship sizes, roles, part customisation. Decision 31: network traffic plan.
  - Line 23: Decisions 26-30 describe the fractal fleet concept.
  - Line 285: Standing convention: record every owner decision in DECISIONS.md as it is made.
  - Line 273-275: Owner's working preferences: one design question at a time; plain language; do not run sims, tests or screenshots unless asked (when allowed, cap at 1 minute).
- Open proposals (awaiting owner):
  - Lines 246-250: REP gates besides commanding; what Level unlocks; exact size-class list; how much more map bigger ships see; final ship names (NEEDLE, ANVIL, MANTA, BULWARK, HARPOON, HIVE, QUIVER are placeholders); weather v12 spec (never received); turn length for turn mode.
  - Line 252-262: suggested engineering order (play session, measure dead reckoning, distance-map revisit, WebGL weather, low-graphics toggle, server-side hiding, gateway onto NATS, fractal-fleet slice).

### mini_mmo/Amann_Mini_MMO_V1/docs/MASTER_GAME_BIBLE_R13.md
- Date: 2026-11-23 (consolidation); addenda dated 2026-11-23, 2026-11-24, 2026-11-28 and 2026-11-29 at the end
- Kind: design (master game bible with owner-direction addenda and decision records)
- Summary: Master game bible for Amann Assault: product fantasy, gameplay and architecture bible, status ledger, MassDrift deviations (8,000 players, 75 ms tick, AoE), air and ground layers, fractal command, four-affinity radiation system, player histories, bounties and cloning, plus dated owner decisions up to 2026-11-29.
- Authority for: product vision and gameplay bible as the working synthesis for R13 planning; dated owner decisions listed below; the 2026-11-29 entry (seven-tab menu, persistent mini MMO) is later than the rest and supersedes the older isolated-sortie UI direction (stated at line 851)
- Status hint: partly superseded (the file says so in several places: friendly fire and AI rules updated by newer owner decisions, line 159-160; 2026-11-28 command-menu addendum supersedes older navigation descriptions, line 848; 2026-11-29 supersedes isolated-sortie-only UI, line 851; line 154 keeps SQLite; section 16 and 17 are design only; the 2026-11-23 status ledger is dated)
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

### mini_mmo/Amann_Mini_MMO_V1/docs/ORBITAL_DROP_REDESIGN_AND_MODULAR_SERVICES.md
- Date: none (refers to the 2026-11-24 R14 map drop by context; no date in file)
- Kind: readme
- Summary: Description of the local orbital-drop and crystal-heist mission flow, its explicit feature boundaries (not implemented), the ops and settings additions, launch steps and known test failures.
- Authority for: none (describes a local prototype)
- Status hint: partly superseded (the owner deferred orbital navigation in favour of the direct-click map on 2026-11-24, per MASTER_GAME_BIBLE_R13.md line 842; the old orbital window stays only for rollback)
- Decisions:
  - Line 4: Rule for agents: read DECISIONS.md and docs/HANDOFF.md before altering gameplay (project rule).
  - Line 7: The new mission begins in orbit, not mid-drop (design statement; not attributed to the owner in this file).
  - Line 70-71: AI remains OFF by default; no AI is introduced into the mission state machine.
- Open proposals: none (the explicit "NOT yet implemented" list at lines 38-54 is scope, not a decision)

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/protocol/agents/codebase_details.md
- Date: none
- Kind: other (agent persona prompt)
- Summary: Persona and mode instructions for the EGM "codebase details" auditor (checks documentation against code, audit vectors, output format).
- Authority for: none
- Status hint: source material (process prompt for the EGM review cycle; no owner decision)
- Decisions:
  - none
- Open proposals: none

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/protocol/agents/design_critic.md
- Date: none
- Kind: other (agent persona prompt)
- Summary: Persona and mode instructions for the EGM "design critic" reviewer (cost, bottleneck, risk audit).
- Authority for: none
- Status hint: source material (process prompt for the EGM review cycle)
- Decisions:
  - none
- Open proposals: none

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/protocol/agents/style.md
- Date: none
- Kind: other (agent persona prompt)
- Summary: Persona and mode instructions for the EGM "style" copy editor (tone, claim calibration, DROP/CALIBRATE/RELOCATE/KEEP classification).
- Authority for: none
- Status hint: source material (process prompt for the EGM review cycle)
- Decisions:
  - none
- Open proposals: none

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/extraction-integration/server-tests.txt
- Date: none
- Kind: other (test run output log)
- Summary: Recorded pass list for LAN server, message bus and interest-filtering tests (all passing at the time of the log).
- Authority for: none
- Status hint: historical (a dated-less test log from one run)
- Decisions:
  - none
- Open proposals: none

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/extraction-integration/sim-tests.txt
- Date: none
- Kind: other (test run output log)
- Summary: Recorded results of simulation tests (determinism, targeting, lock, torpedo, turrets, capital weak points, Destroy the Carrier, two-phase tick order independence, beat mode, dodge, neglect gate, soak); all passed in that run.
- Authority for: none
- Status hint: historical (undated test log; the neglect gate refers to the old neglect rule that the bible says must not be silently reintroduced)
- Decisions:
  - none
- Open proposals: none

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/current/Integration-plan.md
- Date: 2026-11-25 (owner rulings within; some proposals undated)
- Kind: decision log (with proposal and acceptance-test tables)
- Summary: Circular Drop integration proposal for owner review, recording the owner's 25 November rulings on persistence, abandonment, mining, salvage, fleet-building, departure trading and contract settlement, followed by proposed ranked rows with acceptance tests and a disposition of independent review findings.
- Authority for: the 25 November owner rulings on Circular Drop as listed; the proposed integration sequence (ranks 0-6) is not approved
- Status hint: current (2026-11-25 rulings); partly superseded inside (ruling 3 supersedes the component-per-threshold proposal; ruling 4 supersedes the universal salvage rule; file says the disposition is awaiting owner review)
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

### mini_mmo/Amann_Mini_MMO_V1/prototypes/02-combat/circular/README.md
- Date: none (test counts reflect the latest checkpoint at time of writing)
- Kind: readme
- Summary: How to run the Circular Drop bus, cargo and journal test suites and the opt-in fixtures (conductor, deployment, Rook mining, extraction), with verification levels and limits.
- Authority for: none
- Status hint: current (describes the latest opt-in fixtures; says Windows launchers and GPU acceptance are not verified)
- Decisions:
  - none stated by the owner. Engineering rules: do not point the fixtures at real inventory; do not connect these handlers to public player traffic before gateway, NATS authorisation and recovery are verified; keep the broker private.
- Open proposals: none

### mini_mmo/research/massdrift_transcripts/Pasted text (2).txt
- Date: none (video transcript, dated only by its title; a preface line says it was produced as a "full transcript")
- Kind: transcript/source
- Summary: Transcript of a third-party video on using NATS for MMO battles (pods, conductor, shards, validators, JetStream, recovery stream, shard migration, stress numbers).
- Authority for: none (source material; the reference record of its content is MASSDRIFT_REFERENCE_ARCHITECTURE.md)
- Status hint: source material
- Decisions:
  - none (owner decisions do not appear in this transcript)
- Open proposals: none

## Coverage
- docs/CODE_REUSE_MAP_2026-12-11.md: read in full
- docs/CREW_WALKING_AND_STATIONS_2026-12-07.md: read in full
- docs/HANDOFF_2026-12-09.md: read in full
- docs/HANDOFF_DESIGN_BRIEF.md: read in full (lines 1-481, two chunks)
- docs/LIVE_NATS_RUN_2026-11-29.md: read in full
- docs/MASSDRIFT_REFERENCE_ARCHITECTURE.md: read in full (lines 1-374, two chunks)
- docs/SMALL_CRAFT_PARTS_MANEUVERS_AND_HEAT_2026-11-30.md: read in full
- docs/notes/CLAUDE_MEMORY_NOTES_2026-12-09.md: read in full
- docs/review_pending_work_2026-12-07/zoom_out_report.md: read in full
- docs/sweep/part_B.md: read in full (lines 1-297, two chunks)
- mini_mmo/Amann_Mini_MMO_V1/assets/components/DECISIONS.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/CIRCULAR_DROP_BUS_SPEC.md: read in full (lines 1-348). Display note: lines 121-128 and 129-348 were shown with some long lines cut at 900 characters (notably lines 286, 330, 332, 340-348); the decision-relevant content of those lines was read, and the cut tails were not displayed.
- mini_mmo/Amann_Mini_MMO_V1/docs/CIRCULAR_DROP_OWNER_RESOLUTIONS.md: read in full (82 lines)
- mini_mmo/Amann_Mini_MMO_V1/docs/GPU_SHIPS.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/HANDOFF_2026-11-22_ARCHIVED.md: read in full (341 lines)
- mini_mmo/Amann_Mini_MMO_V1/docs/MASSDRIFT_TICK_LADDER.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/MASTER_GAME_BIBLE_R13.md: read in full (851 lines, in chunks). Display note: lines 657-740 and 741-851 were shown with each line cut at 600-700 characters, and the tails of a few long lines were not displayed (notably the 2026-11-23 contract text at lines 818-834). Line 851 was read separately in full.
- mini_mmo/Amann_Mini_MMO_V1/docs/ORBITAL_DROP_REDESIGN_AND_MODULAR_SERVICES.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/PERFORMANCE_OVERLAY_SHARD_HOTFIX.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/R15_INTEGRATED_SORTIE.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/protocol/agents/codebase_details.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/protocol/agents/design_critic.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/protocol/agents/style.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/protocol/resources/document_standards/implementation-readiness-standard.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/stage5-catalyst.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/extraction-integration/server-tests.txt: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/extraction-integration/sim-tests.txt: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/Review-scope.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/current/Integration-plan.md: read in full (77 lines; several long lines displayed at 1500 characters)
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/zoom_out_second_report.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/prototypes/02-combat/circular/README.md: read in full
- mini_mmo/research/massdrift_transcripts/Pasted text (2).txt: read in full (64 lines)
