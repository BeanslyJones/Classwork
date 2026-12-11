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
