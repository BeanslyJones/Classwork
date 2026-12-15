# Session record, 2026-12-08 to 2026-12-11, with owner feedback

This is a record of what happened in the working session, including every correction the owner made. It is background. For the current state, start at `docs/HANDOFF_2026-12-11.md`. Where this record and a newer decision disagree, the decision register (`docs/DECISIONS_REGISTER.md`) wins.

## 1. Why this record exists
The owner asked for everything from this stretch to be written down, including their feedback. The main reason is the drift problem: earlier sessions wandered from the MassDrift design, missed older docs, and built plans on guesses. The owner's corrections are the most useful part of this record, so they are listed in full in section 3.

## 2. What was done, in order

### 2.1 Build 66 and the first reviews (2026-12-08)
- Build 66 added the services table. The owner was told running it is optional; build order step 0 was marked optional.
- The owner's 8-pilot virtual-player runs were analysed. Findings: the clock tick was fast; once-a-second mining saves cost about 35 ms each; the clock run at 16 pilots failed. Build 66's journal and settlement change was specified (journal in its own process, settlement off the tick); it was not the basis of the later plan.
- The owner asked for the journal to move out of the conductor. The conductor was found to hold about nine jobs.

### 2.2 Design-review rounds (2026-12-09 to 2026-12-10)
- MassDrift transcripts were re-read. The reference document (`docs/MASSDRIFT_REFERENCE_ARCHITECTURE.md`) was corrected: one conductor; many copies of workers, gateways, validators, visibility and collision services; a coordinator that places shards.
- A Grok-generated "MassDrift bible" was fetched and compared. The transcripts win on any conflict. Points only the bible makes are marked "bible only, unverified".
- A design critic, an architecture review and a now-versus-target review were run. The now-versus-target review traced one player's input through 11 steps; none worked fully in build 66.
- A backlog sweep was run, then re-run in full after the owner said earlier sweeps skipped material. The game folder's own docs (`mini_mmo/Amann_Mini_MMO_V1/docs/`, including the master bible) were found to be missing from the early sweeps.
- A handoff next-steps audit found 58 handed-over items that were dropped and in no plan. These were put into the to-do list (section 15).
- A walkthrough review traced seven real situations through the services. It found missing pieces such as no committed-tick watermark, slot-by-player breaking on capture, and worker-only rules broken by older docs.

### 2.3 Build 67 (2026-12-11)
Step 1 of the build order: the "fix first" build.
- Server controls (restart, tune, speed, pause, AI) are admin-only. `AMANN_ADMIN` takes `local` (default), `token` or `open`.
- The money queue waits for room instead of dropping items. The limit is the `AMANN_VALUE_QUEUE_MAX` setting, default 600.
- Two AI loop bugs in `sim.js` were fixed (teammate or dead ship stopped target search; crystal avoidance gave up early).
- Build 67 changes `sim.js`, which is part of the save fingerprint, so it needs a fresh data folder. This was caught in the audit and written into the changelog.
- Not run: the owner was asked to run `node server.test.js` in `prototypes/02-combat`.

### 2.4 The drift guard (2026-12-11)
Built after the owner said the same drift kept happening.
- `tools/check-doc-index.js` fails if any tracked document is missing from `docs/INDEX.md`, or if the index names a file that is gone.
- `docs/INDEX.md` lists all doc files in both doc folders, the research transcripts and the uploaded handoffs, each with a status and the topic it is the authority for.
- `docs/DECISIONS_REGISTER.md` holds the owner's decisions, each with an id, a date and its source. Newest wins. Conflicts X-01..X-16 were raised and then ruled on by the owner (section 7 of the register).
- `docs/REVIEW_BRIEF_TEMPLATE.md`: every review starts from the index and register and lists what it read.
- `docs/COMPLIANCE_CHECK.md`: every build gets a rules check before it is committed.
- Uploaded handoffs that had never been committed were added under `docs/handoffs_uploaded/`.

### 2.5 Owner answers (2026-12-11)
All recorded in the register:
- **Section 6:** REP is hidden (team-play trust); a vague public flag updates a few times a season; faction rep is separate; command rank sets missions and hiring; level sets which ships and tech you can buy; size counters depend on ship size, type and build; ship names keep originals with naval class terms; cargo depends on type and contract; radiation 100/66/33; docking needs the other player's acceptance; med bays and medics; radiation shields glow by type; old crystal ideas kept, real money dropped; Mac is for the browser client only; message tracing done as MassDrift does.
- **Section 7:** rulings on conflicts X-01..X-16 (see the register).
- **Section 8:** part C closed. Turn mode dropped. Obsolete items closed.

### 2.6 Handoff for the next AI (2026-12-11)
`docs/HANDOFF_2026-12-11.md` was written to replace the 2026-12-09 handoff, which now points to it. It covers the owner's rules, status, the drift guard, the reading order, the server design in one paragraph, and the test plan. An owner scenario was added to the test rounds (section 1.6 below).

### 2.7 Older-document banners (2026-12-11)
252 older indexed documents were given a banner at the top saying they are background, that the handoff is the start point, and that the register wins on conflicts. The banner is a pure insertion; no existing text was changed.

## 3. The owner's feedback (verbatim in substance)

These are the corrections and instructions the owner gave. Several showed errors in earlier work. They are recorded so future sessions do not repeat them.

**On drift and missed material**
- "Did they not read all the handoffs and bibles?" The reviewers had not been pointed at the game folder's docs. Fixed by the index and register.
- "Don't forget the handoffs." Uploaded handoffs had never been committed. Added.
- "Also have notes say to re run it. Since it skipped things." Backlog sweeps must be re-run in full, reading every doc line by line, split across several small agents.
- "I feel like this keeps happening... What's the best way to do this?" Answer: the index, the register, the brief template and the per-build check.
- "The design keeps changing, because from the jump I told us to copy what MassDrift did, and you started hallucinating with sideways, wasting weeks of tokens."

**On MassDrift**
- "They have a video and it shows everything is scalable." The conductor is the one single-copy service; everything else can have many copies.
- "Did we add in the validator and other services from MD?" No; they were in the plan but not built. Added to the roadmap.
- "It does say how ships are handled, they shard them by worker remember?" Yes. Hand-off is MassDrift's design: shards go to another worker, which loads them from the recovery stream. I had labelled it as our own addition; that was wrong.
- "Does MD do that?" (sharding by worker): no. MassDrift shards by player. Our first design had location grouping, which was rejected in favour of slot-by-player with measured balancing.
- "Why is Valkey? ... it's for taking over control of ships. We need it for passing ships around." Valkey was proposed for the shared input store. The owner's point was that the store exists for hand-over, so the design followed that.
- "Remember mass drift is just a combat simulation. There's nothing else." The workers should do only the combat work MassDrift does. Money, crew, contracts and so on go to separate services.

**On the conductor and coordinator**
- "The conductor is one job. Stop burdening it with more work."
- "We don't want to overload the workers. Workers already have their jobs." Keep them to MassDrift's work.
- "The journal is on the conductor? Why? Move that to another process." The journal was moved out.

**On how the system should work**
- "Remember everything has to be scalable and modular... no hard-coded anything." This became a hard rule. Settings, data and counts are never fixed in code.
- "We need the core principles of the game" frozen as `docs/CORE_RULES.md`.
- "Services are easy to do. We have to create new services versus overloading old services." New features get new services.
- "We need the workers to grow dynamically." Workers grow and shrink with load; slots move; the coordinator starts and places them.
- "What if the workers had a proximity gravity?" Kept as a later option, tested on its own branch, only if it cuts traffic within one worker.
- "Early warning" for failing workers, moving work to warm spares, and "limits to prevent cascades".
- "Also every service type should have a queue in front: missed one tick, its commands queue; missed a second, they go to other copies; still silent after a time, restart or replace."
- "What is done at a tick? Is it one task?" Answer: each tick-based service does its one job per tick. Validators and gateways work from their own queues outside the tick.

**On the tick and the journal**
- "Should journal writes happen in a delayed buffer?" Yes, with timestamps, except value (cargo, money, inventory), which goes to the hot log.
- "Shouldn't the journal be logging everything?" Yes. It lags behind the game, reads streams in order and is sortable.
- "How many 75 ms ticks in a second?" About 13.3.
- "Who chops up the timestamps into ticks?" The conductor's tick number is the clock; wall time is stamped for people.

**On damage, crew and layers**
- "Damage inside a ship only when it breaches the outer armour; two layers, the second still holds." Interior damage is checked only after a breach.
- "The crystal left after a rewind should be undone since it wasn't destroyed at the time." Yes: the wreck service waits for the last good tick before creating anything.
- "Who keeps track of ammo?" The worker, per ship, as with cooldowns; helpers change it only through change packets.
- "Crew can walk away from a station; overheating and parts offline." These go through packets from helper services.
- "Items: who made, bought, sold, stole?" Item history is kept (bible section 17). Depth depends on skill or technology; a player can specialise as an appraiser as a paid service.

**On collisions and visibility**
- Ships of the same size should not collide except at the largest sizes. Fighters don't hit fighters or small ships. Small ships hit medium ships; medium ships hit small ships and large ships. Collisions are a later build; the first test is fighters hitting the dropship.
- "The line profile is how many zones of radiation it crosses. There is no radiation in the air zone."
- Zoom: you can zoom out and look around while in a fleet action or contract, but you can't stop or leave your assigned area. The enemy never sees mission zones.

**On planes and sensors**
- Planes: ground, transition and air (subsurface later). Switch with a modifier key (Shift chosen) and zoom. Transition is the worst radiation layer; dive bombers lose energy there.
- Sensors: distant clusters show as a larger, obscure signal; radar fronts look like a wall; per-cluster rather than per-ship.

**On the first contract loop and money**
- Money is needed in-game; contracts need money up front; posting, taking and completing a contract with another player is the first test loop.
- Buying, selling and trading happen at stations. Money can be spent any time.
- Contracts: anyone can see the board; nearby players are prioritised; payment held up front and refunded if it fails.
- Health: the hull is health; energy is the shield's health; running out of energy crashes the ship.
- Crew: only medium ships and larger have crew; crew need life support; AI modules don't.
- Open roster: join and leave freely; AI players fill in for testing.

**On the rules and scope the owner corrected**
- "Opposite radiation types are not neutral." Planetary plan: own type 100%, neighbours 66%, opposite 33%.
- "Ground ships are not in the transition layer; they're on the lowest layer."
- "Transition has the worst effect, a special shield or hull is needed to stay, changing plane takes time."
- "Did they read all the handoffs and bibles?" See 3, drift.
- "Remember permissions and requests for help." (Standing rule: ask before long or expensive work.)
- "Don't run anything longer than 5 minutes without asking." "Don't run tests on your side."
- "Use your suggestions" is accepted as approval of the suggestion stated.

**On the pasted MassDrift sources**
- The owner sent four transcripts, one duplicated, and a fan-out summary. The reference was re-checked against all of them.

**On this session's last steps**
- "Document everything we did in this chat including my feedback." This record.

## 4. Decisions in force (short list)
The full list is in the register. The ones most often needed:
- One conductor, copies of everything else; coordinator places shards.
- Slots are the hand-off unit (4,096 default, a setting); shards group slots.
- Balance by measured slot time; gravity placement only on a test branch.
- Visibility bitmaps go to workers, merged as partials (MassDrift way).
- Radiation stat changes on the worker only when radiation type changes.
- Ammo and cooldowns stay on the worker; helpers send change packets.
- Hot log for money and items; journal for everything; recovery stream for crashes.
- Last good tick gates every service that creates lasting things.
- Drop gates in geosynchronous orbit; drop timer dropped, duration a setting.
- Crew skills grow per mission, contract or fleet action, from actions taken.
- Dropship counts as Cruiser-size for collisions.
- Rebuild the server, reuse what fits.
- Standby conductor is passive until promoted.
- Turn mode dropped.
- Message tracing as MassDrift does; the old monitor V3.1 work dropped.

## 5. Open items and known gaps
- **Ramming to board** (owner scenario): not specified.
- **Energy resupply and energy contracts:** not specified; only ammo resupply exists in the plan.
- **Who can post a contract after a capture:** not specified; command rank and REP limits not set.
- **Capture and slot:** a captured ship stays in its old slot until it next docks or lands (decided in the walkthrough and register BRD-003); the owner has not confirmed this.
- **Build 67 owner checks:** run with a fresh data folder; run `node server.test.js` in `prototypes/02-combat`.
- **Plan test rounds:** consistency, comprehension, walkthrough again, MassDrift conformance. Not started; the owner wants them run many times before any build.
- **Settings work:** the 522 hard-coded numbers and the weather smoothing are planned for build step 2, not started.
- **Old bible and older docs:** banners added; any further conflicts are resolved by the register.

## 6. Where things are
- Repository: `BeanslyJones/Classwork`, branch `claude/affectionate-mendel-j26fdb`. The default branch is a different one, so GitHub opens elsewhere by default.
- Plan entry point: `docs/HANDOFF_2026-12-11.md`.
- Decisions: `docs/DECISIONS_REGISTER.md`. Index: `docs/INDEX.md`. Rules: `docs/CORE_RULES.md`.
- Game (build 67): `mini_mmo/Amann_Mini_MMO_V1/`. Server code: `prototypes/02-combat/`. Launchers at the game folder's top level.
- MassDrift transcripts: `mini_mmo/research/massdrift_transcripts/`.
- Drift guard script: `tools/check-doc-index.js`.

## 7. Notes on how this record was made
Written by hand from the session's own record of the work, on the Haiku model after a model switch. It is a summary, so a detail may be missing; the owner's feedback in section 3 was taken from the conversation text.
