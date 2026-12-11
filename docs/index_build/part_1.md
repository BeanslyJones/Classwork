# Index part 1 (group_1): owner decisions and document metadata

### docs/EGM_DESIGN_CRITIC_2026-12-09.md
- Date: 2026-12-09
- Kind: review/report
- Summary: One-reviewer architecture critique of EGM Stage 7 listing bottlenecks, failure gaps and missing items before step 3, with no code read.
- Authority for: none
- Status hint: source material; reviewer findings and recommendations, not owner rulings (no owner approval recorded in the file).
- Decisions:
  - none

### docs/EGM_RUNDOWN_COMPREHENSION_2_2026-12-10.md
- Date: 2026-12-10
- Kind: review/report
- Summary: Comprehension report on GAME_DESIGN_RUNDOWN.md listing gaps, contradictions and undefined terms the author could not resolve.
- Authority for: none
- Status hint: source material; lists open questions against the rundown, no decisions recorded.
- Decisions:
  - none

### docs/PLANETARY_WEATHER_LAYERS_PLAN_2026-12-04.md
- Date: 2026-12-04 (sections dated through 2026-12-05; build 38)
- Kind: design
- Summary: Plan for planetary weather layers (sky, regional, local, altitude layers, rad map, zoom, front danger) with owner decisions recorded inline by date and build number.
- Authority for: planetary weather model, rad map, zoom/detail levels, planet size and scale, front danger rule, descent-ring sizing.
- Status hint: partly superseded; section 18 changes the map send rate and section 20 (build 38) changes section 18's "every quarter step" to once per weather step (L246), and section 10 items 2-5 remain open.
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

### docs/RECORDER_LEDGER_DESIGN_2026-12-07.md
- Date: 2026-12-07
- Kind: design
- Summary: Design to move crash-restore saving (recorder) and value/economy durability (ledger) off the conductor's tick thread, with build steps R1-R5 and owner answers to Q1-Q4.
- Authority for: recorder and ledger split, restore-point and reconcile-on-restore rules, anti-dupe rules, the accepted crash loss.
- Status hint: partly superseded; the file's own status line says R1-R3 built (builds 61-63), R4-R5 not started; TODO_MASSDRIFT_COMPLIANCE.md (sec 1, 8) marks it as superseded in part, and the recorder is to be replaced by the recovery stream (TODO item L23).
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

### docs/TODO_MASSDRIFT_COMPLIANCE.md
- Date: build 66 onward; revisions dated 2026-12-10 and 2026-12-11 (WO 13 series)
- Kind: notes
- Summary: Master checklist from build 66 to the MassDrift-compliant target, with owner actions, [OWNER]/[MD]/[OURS] tags, backlog, and the WO 13 series dated 2026-12-11.
- Authority for: the work checklist and its ordering; the list of owner-pending actions.
- Status hint: current (living checklist; items revised 2026-12-11); the file itself points to HANDOFF and SERVICE_MAP docs for detail.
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

### docs/MASSDRIFT_ALIGNMENT_DESIGN_2026-12-07.md
- Date: 2026-12-07 (owner answers 2026-12-08; build specs 2026-12-08 and 2026-12-09)
- Kind: design
- Summary: Design to make the server tick follow MassDrift (conductor as clock, shards, validators, recovery stream, ledger, visibility pods), with owner answers in section 4a and later owner rulings in sections 8-16.
- Authority for: conductor-as-clock design, shard model (player number mod AMANN_SHARDS), recovery-slice policy, intents store choice, mining settlement timing, journal process split, service table and early-warning design.
- Status hint: partly superseded; M1 built (build 64), builds 65-66 done; section 4a supersedes the recorder doc's 1-per-second recovery rule (RECORDER_LEDGER L124); sections 10-16 are later planning, some still awaiting owner answers.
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

### docs/code_review/part_O.md
- Date: 2026-12-11
- Kind: review/report
- Summary: Read-only code review of shared libraries, weather models and standalone prototypes, with KEEP/MOVE/REWRITE/OBSOLETE verdicts and hard-coded-number lists.
- Authority for: none
- Status hint: source material; reviewer verdicts, not owner rulings (the reviewed code is the prototypes copy; the file cites CORE_RULES.md and GAME_DESIGN_RUNDOWN.md as its targets).
- Decisions:
  - none
- Open proposals (awaiting owner, per the file):
  - Section 6 "Order of work" items 1 and 2 (Radiation service; moving Layout.fit/operations out of sortie.js) touch worker behaviour and need the owner's decision first (rules 8-10, CORE_RULES.md). Referenced, not decided here.
  - Section 2.1 and section 5: "Radiation wheel 100/67/34" is refuted in code; the rule itself is an owner design number from the rundown and is not settled here.

### docs/egm_review_stations_2026-12-07/zoom_out_report.md
- Date: 2026-12-07 (target STATIONS_IN_BATTLE_DESIGN_2026-12-07)
- Kind: review/report
- Summary: Stage 5 zoom-out and alternative-ideas review of the stations-in-battle design (sections 10-12b), verdict "do not approve as written".
- Authority for: none
- Status hint: source material; the file's own fact-check says the reviewer saw an older copy and that the current game tree is newer.
- Decisions:
  - none
- Note: it cites an earlier decision (INTERIOR_DAMAGE_REPAIR_AND_VISIBILITY_2026-11-30.md section 8, interior stays in ship's worker, separate interior worker only if measured need) that is not restated in this file; that prior decision is not verified here.

### docs/review_pending_work_2026-12-07/comprehension_report.md
- Date: 2026-12-07 (target PENDING_WORK_2026-12-07.md)
- Kind: review/report
- Summary: Stage 6 naive-reader comprehension test of PENDING_WORK_2026-12-07.md listing undefined terms and contradictions.
- Authority for: none
- Status hint: source material; review of a target document, no decisions.
- Decisions:
  - none

### docs/review_pending_work_2026-12-07/implementation_readiness_report.md
- Date: 2026-12-07 (target PENDING_WORK_2026-12-07.md DetailedRange)
- Kind: review/report
- Summary: Stage 9 implementation-readiness review of the pending-work detailed steps, concluding not ready with blockers IR1-IR4 and major items IR5-IR15.
- Authority for: none
- Status hint: source material; reviewer findings, not owner decisions.
- Decisions:
  - none
- Open proposals (awaiting owner, per the file):
  - IR18: steps 6 and 8 of the pending-work plan are waiting on the owner and should move to a "blocked on owner" list.
  - IR4: crew seat kind and C2 (refactor) need scheduling or the first crew test limited to same-team crew (owner choice implied).

### mini_mmo/Amann_Mini_MMO_V1/docs/CIRCULAR_DROP_BASELINE.md
- Date: 2026-11-26
- Kind: notes
- Summary: Evidence-gate record identifying the Circular Drop reference configuration, launch paths, and the required capture procedure, with no new measurement.
- Authority for: the reference-baseline capture procedure and launch-path list for Circular Drop comparisons.
- Status hint: historical (documentation pass of 2026-11-26; its own text says no measurement was done and no thresholds are accepted).
- Decisions:
  - none

### mini_mmo/Amann_Mini_MMO_V1/docs/LIVE_SHARDS_EXPERIMENT.md
- Date: 2026-11-22
- Kind: notes
- Summary: Description of the experimental two-process shared-world NATS combat run (1,000 ships, two workers) with its known limitations.
- Authority for: none
- Status hint: historical (experiment of 2026-11-22); its limitations list is superseded in part by later MassDrift alignment work.
- Decisions:
  - none

### mini_mmo/Amann_Mini_MMO_V1/docs/MINI_MMO_V1_2026-11-29.md
- Date: 2026-11-29
- Kind: decision log
- Summary: Mini MMO v1 deployment and bottom HUD build notes, recording the owner-approved direction for the persistent MMO environment and the scope of what was implemented and not delivered.
- Authority for: the owner-approved direction for the Mini MMO v1 launcher and persistent environment (as of 2026-11-29).
- Status hint: partly superseded; later builds (R12, R15, MassDrift alignment) replaced parts of this build; the owner-approved direction at line 4 still stands as recorded.
- Decisions:
  - L4 (owner-approved direction, 2026-11-29): the seven-page orbital interface remains the launcher (Home, Hangar, Market, Manifest, Contracts, Fleet, Descent); the game server becomes a small persistent MMO environment; Circular Drop is the first operational deployment method.
  - L4: reuse the GPU renderer, two-worker APPLY/CALCULATE barriers, NATS bus, and durable cargo/journal coordinator; keep future services independent.
  - L4: fleet-owned ships require a configured minimum fleet rank.
  - L4: player and fleet storage, taxes, faction technology, honor bids and ancient crystal missions are future service requirements (not implemented here).
  - L11 / L15: no accounts, credential recovery, TLS or remote authentication; not for public internet deployment (stated scope, not a decision).

### mini_mmo/Amann_Mini_MMO_V1/docs/PERFORMANCE_R7.md
- Date: none (build R7; no date in file)
- Kind: notes
- Summary: How to use the R7 performance investigation screens (stationary 1000-ship fixture, performance history, GPU-only world switch) and what the metrics measure.
- Authority for: none
- Status hint: historical (R7); line 11 notes R8 removed the amber pulse ring and the MINE/H button.
- Decisions:
  - none

### mini_mmo/Amann_Mini_MMO_V1/docs/R15_RELEASE_NOTES.md
- Date: 2026-11-24
- Kind: changelog
- Summary: Release notes for R15, the integrated modular sortie build (local-playable), with verification done and features not present.
- Authority for: none
- Status hint: historical (R15 release of 2026-11-24).
- Decisions:
  - none

### mini_mmo/Amann_Mini_MMO_V1/docs/WEATHER_AND_MARKET_R12.md
- Date: 2026-11-23
- Kind: changelog
- Summary: R12 release notes covering mission radiation from the shared geo model and a station market preview with fixed test prices, with validation results and limitations.
- Authority for: none
- Status hint: historical (R12 of 2026-11-23); its next-architecture-step section predates the later weather and MassDrift work.
- Decisions:
  - none

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/bus-review/style-v1.md
- Date: none
- Kind: review/report
- Summary: Stage 9 style review of the Circular Drop bus specification, verdict "Pass with Nits" with two editorial clarifications.
- Authority for: none
- Status hint: source material; review of a draft, no decisions.
- Decisions:
  - none

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/bus-review/SPEC-reviewed-v1.md
- Date: 2026-11-26
- Kind: design
- Summary: Proposed durable bus, cargo and recovery specification for Circular Drop (journal, cargo worker, command envelope, tick commit, extraction, lifecycle, phased plan A-F).
- Authority for: proposed (not accepted) Circular Drop durable bus, cargo custody and recovery design, pending independent review.
- Status hint: current as a proposal only; the file says it is not implemented and not accepted; it defers to CIRCULAR_DROP_OWNER_RESOLUTIONS.md (not in this file) as the latest gameplay authority.
- Decisions:
  - none attributed to the owner in this file. Its "Selected" architecture choices (lines 25-30: SQLite journal over the bus; separate cargo process) are the author's selections, marked "Selected release topology", not owner rulings.
- Open proposals (awaiting review, per the file):
  - L184-186: acceptance and physical test lists are not yet passed.
  - L196: final descent/ascent presentation, collision mapping, orbit UI extraction, multi-host failover, hangar geometry and same-planet cargo partition splitting need bounded follow-up designs.
  - L188: performance gate of no more than 10% deterioration is an engineering proposal, not an owner-approved threshold.

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/conductor-integration/REPORT.md
- Date: 2026-11-26
- Kind: review/report
- Summary: Integration checkpoint for the existing two-worker conductor with an opt-in durable Circular Drop adapter and a separate cargo worker, with verification and remaining gates.
- Authority for: none
- Status hint: historical (checkpoint of 2026-11-26); says it is not an EGM PASS.
- Decisions:
  - none

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/protocol/agents/bootstrap_orchestrator.md
- Date: none
- Kind: other
- Summary: Agent persona definition for a documentation bootstrap orchestrator (README indexing, subtree partitioning, EGM compliance).
- Authority for: none
- Status hint: source material (agent prompt persona).
- Decisions:
  - none

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/protocol/agents/zoom_out.md
- Date: none
- Kind: other
- Summary: Agent persona definition for the zoom-out (skeptical architect) reviewer with BRAINSTORM and REVIEW modes.
- Authority for: none
- Status hint: source material (agent prompt persona).
- Decisions:
  - none

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/protocol/resources/document_standards/re-implementation-standard.md
- Date: none
- Kind: notes
- Summary: Documentation quality standard stating a document passes if a fresh engineer can reimplement the behaviour from it alone, with the scope of required detail.
- Authority for: the documentation quality bar for codebase-state documents (the zero-assumption rule and scope of detail), as a standard in the EGM review protocol. Owner attribution not stated.
- Status hint: current (standard text, undated).
- Decisions:
  - none

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/deployment-integration/tests.txt
- Date: none (test run recorded in REPORT.md of 2026-11-26)
- Kind: other
- Summary: Test-run log of 72 passing tests for the durable protocol, real NATS, cargo and recovery, with no failures.
- Authority for: none
- Status hint: historical (test log snapshot).
- Decisions:
  - none

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/extraction-integration/lobby-tests.txt
- Date: none
- Kind: other
- Summary: Test-run log showing four passing HTTP lobby-to-simulation tests (1, 3, 4, 8 pilots).
- Authority for: none
- Status hint: historical (test log snapshot).
- Decisions:
  - none

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/extraction-integration/sortie-tests.txt
- Date: none
- Kind: other
- Summary: Test-run log of five passing sortie, docking, arrival and extraction tests.
- Authority for: none
- Status hint: historical (test log snapshot).
- Decisions:
  - none

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/harness-review/test-results.txt
- Date: none
- Kind: other
- Summary: Test-run log of 28 passing durable-store and bus tests.
- Authority for: none
- Status hint: historical (test log snapshot).
- Decisions:
  - none

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/mining-integration/live-tests.txt
- Date: none
- Kind: other
- Summary: Test-run log of two passing live HTTP lobby mining and deployment tests over NATS.
- Authority for: none
- Status hint: historical (test log snapshot).
- Decisions:
  - none

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/prior/Future-feature-registry.md
- Date: 2026-11-25 (owner rulings of November 25)
- Kind: decision log
- Summary: Future-feature registry listing owner rulings of 25 November 2026 and the deferred feature directions, dependencies and review gates.
- Authority for: the November 25 owner rulings on abandonment, crashing, mining, salvage, size fit, disconnect, the on-planet fleet-building mode and Circular Drop readiness (as recorded here); the registry's list of deferred feature gates.
- Status hint: partly superseded; later decisions (e.g. the 2026-12 MassDrift and weather rulings) replace some items, and the file itself says "Latest owner rulings ... are in Master-interview.md" (not in this file). Note: sections marked "proposed" are not approved.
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

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/prior/Owner-review.md
- Date: 2026-11-25 (owner decisions of November 25; one reference to November 23 friendly-fire decision)
- Kind: decision log
- Summary: Owner review of 25 November 2026 recording world persistence, the seven owner rulings, the on-planet fleet mode, Circular Drop readiness, Contracts-on-server settlement and salvage allocation at extraction.
- Authority for: the November 25 owner rulings on world persistence, dropship departure and trading, Contracts settlement at extraction, and salvage allocation at extraction; the authority of the 25 November handoff for Circular Drop (as stated in the file).
- Status hint: partly superseded; the file itself says the Nov 23 friendly-fire decision supersedes DEC section 5 for damage, and later builds and decisions (e.g. 2026-12 MassDrift and weather rulings) supersede some details.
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

### prototypes/05-extraction/README.md
- Date: none
- Kind: readme
- Summary: README for the 05 prototype (dropship, harvester, battery vessel, extraction climb) with run and verify instructions and gate results.
- Authority for: none
- Status hint: historical (standalone prototype; its own "Deferred (flagged, not decided)" list lists open forks).
- Decisions:
  - none

### prototypes/06-descent/README.md
- Date: none
- Kind: readme
- Summary: README for the 06 prototype (cross-section loadout, descent steering minigame, prewarm hook) with the open forks listed as not decided.
- Authority for: none
- Status hint: historical; the README says the module taxonomy is placeholder and the descent flow is a prototype that the later rundown and weather plan contradict (per part_O.md section 3).
- Decisions:
  - none

### mini_mmo/research/massdrift_transcripts/Pasted text(20261123-000655).txt
- Date: 2026-11-23 (from filename)
- Kind: transcript/source
- Summary: Transcript of the MassDrift video "Why (and how) my MMO uses a two-phase tick to run 16,000 player battles" (third-party source material).
- Authority for: none (external source; the MassDrift design choices are owner-directed elsewhere)
- Status hint: source material.
- Decisions:
  - none (third-party video; not an owner statement)

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/Amann_Assault_EGM_Review_2026-11-26.md
- Date: 2026-11-26 (embedded owner interview answers dated 2026-11-25 and 2026-11-26)
- Kind: review/report
- Summary: EGM re-review (zoom-out, comprehension, critique, readiness) of the Amann Assault / Circular Drop plan that also embeds the full owner interview (answers 1-76) and owner rulings on radiation, contracts and extraction.
- Authority for: the Nov 25-26 owner interview decisions on Circular Drop scope, extraction and settlement, radiation values (100/67/34 and the 16%/17% harmful case), recharge access, orbital window (20/20 minutes), Weather-failure pause, contracts (single-load all-or-nothing fee, requester-reserved procurement, airdrop completion by release); the review's own verdict (do not adopt candidate code).
- Status hint: partly superseded; the file states that newer owner decisions supersede earlier entries on the same subject (Appendix I L3, L7), and parts of the appended plan (Appendix I, "Circular Drop integration proposal") are noted as proposals or superseded (e.g. L315 supersedes deposit-funded purchasing at L57; L344 supersedes the prorated single-load default; L210 and L218 supersede outer-shell damage traversal). Verdict sections are reviewer findings, not owner rulings.
- Decisions (owner, with file line):
  - L3 / L7 (precedence rule): newer explicit owner decisions supersede earlier entries on the same subject.
  - L49 (ranked architecture table, stated as owner requirement): planet-wide pause on relevant weather failure; pause simulation and window clocks together.
  - L5 / L71 (preservation directive referenced): preserve R15 rendering and two-worker simulation baseline; the "R15 preservation directive" is cited as owner direction.
  - L109 (settled items, per the review): initial mineral mining, Circular Drop priority, market access versus departure/readiness, and architectural delegation are already settled.
  - L95 (settled, per the review): full-fee, all-or-nothing rule for a single-load attempt is confirmed.
  - L97 (per review): the owner's 16% choice for the harmful artificial-field case is recorded (value still disputed; see L188).
  - L695 (Q1-3, Appendix I): one shared planet initially; continuous surface; radiation is the primary travel limit.
  - L697 (Q4-5): Circular Drop is the controlled vertical slice; teams set in lobby; participants land together; outside entrants excluded.
  - L699 (Q6-8): consequences continue while a location is empty (energy depletion, crashes, crystallisation); some weather interactions create crystals or events; orbit is a menu abstraction for now.
  - L701 (Q9-13): owner delegates service boundaries, conductor role, worker ownership and arbitration to engineering; use MassDrift as reference; preserve R15 (first-come ordering suggested; reproducible server order to be specified).
  - L703 (Q14-16): keep a warm replacement worker ready; workers report impending instability; on broker failure, owner prefers pause with an error until recovery; recovery detail delegated.
  - L715 (Q17-19): standalone carrier fleet mode supplies test assets, labelled and isolated; live ships arrive by descent.
  - L717 (Q20-21): destruction puts hull, parts and cargo at risk; players can sell minerals for credits or keep them in finite, expandable orbital storage.
  - L719 (Q22-24): no second active mode and no return after personally leaving the sortie; a dropship can extract a full load while its pilot stays planetside; abandonment self-destructs remaining ships; crossing from upper atmosphere into orbit is the sole live-world export boundary; modes without evacuation export nothing; menu access at departure is distinct from making cargo spendable.
  - L721 (Q25-29): natural and wreck crystals use the same beam; wreck accounting counts construction value, surviving parts and cargo without double counting; miners earn contributions per second; requests granted first come first served against remaining stock; a full hold stops mining.
  - L723 (Q30-32): field transfers support docking, a transfer module and physical jettison/pickup; a contracted pickup binds covered cargo; otherwise the acquirer gets cargo on handoff.
  - L735 (Q33-37): hull is suggested as identity; blueprint governs visuals, spatial fit, hits, power and salvage; component condition affects performance by percentage; hangars account for loaded mass; nested carriers may carry ships.
  - L737 (Q38-40): ship switching is instant; previous ship continues on its last heading; base commands are set heading, retarget, dock, self-destruct, select weapon.
  - L739 (Q41-44): landing sites must be physically reachable; descending ships are present in the live world; surface detection needs range, altitude and oriented sensors or shared contacts; physical state preserved across transitions; orbit abstract.
  - L741 (Q45-48): steer to avoid enemies or follow rings; thrust to brake; multicrew can run power, shields and guns; no descent abort for now; during ascent, reduce throttle and land gently to abort; rescue requires dock request, acceptance and open doors.
  - L743 (Q49-52): four radiation types create geographic separation and affect energy drain and weapon effectiveness; all ships share the same local field with equipment-specific consequences; player-made permanent environmental change deferred; a weather-service loss freezes its last state.
  - L745 (Q53-56): direct visual detection works; submerged units deferred; include IFF; relays extend allied sharing; owner favours separate altitude layers and lower cross-layer data rates (final design delegated).
  - L757 (Q57-61): server authority; pending requests kept durably on the bus; pending payouts allow other play and use of settled funds subject to one active session and confirmed departure; after authoritative server failure, pause affected play, restore fallback and process accepted commands oldest first before resuming; independent combat continues during settlement-only outage.
  - L759 (Q62-64): operator role needs explaining; rollback preserves all committed player transactions.
  - L761 (Q65-68): two reference sessions at original defaults (top battle mode with one human and AI; four-player local test); protect frame rate, motion, input latency and ship rendering; preserve ship designs and silhouettes; Circular Drop must show landing, mining, fighting, mining again and launching.
  - L763 (Q69-72): failure-test order delegated; a candidate is adopted only for demonstrable modularity, performance, capability or better behaviour; owner leads player experience and rules and wants direct bus visibility; first milestone is Circular Drop with architecture tests inside it.
  - L775-L795: architecture table marked "for approval" (proposal, not decided).
  - L98-L102 (owner rulings on radiation, 25 Nov follow-up; table): same colour 100% weapon / 100% energy; either adjacent colour 67% / 67%; opposite colour 34% / 34%. Supersedes the historical asymmetric matchup for these two statistics.
  - L104 (same ruling): players may change their core radiation type in orbit; permanent identity and core physical form left open.
  - L106 (same ruling): players may land during storms and see live weather during descent; dropship modules can protect or recharge; coverage may be 360 degrees or trade arc width for range.
  - L114 (owner clarification): at identical throttle and load, a battery sustaining 100 s matched-colour flight sustains 67 s adjacent and 34 s opposite; artificial dropship protection halves the mismatch penalty, giving 100%, 83.5% and 67%; recharge excluded.
  - L116 (owner clarification): mining-beam damage modifier applies to crystal health; no change in mineral yield per point of health specified; exact modifiers open.
  - L120 (owner clarification): native radiation stays in effect; only the first artificial field already covering a location affects a unit there; later overlapping fields add no protection and cannot displace it; two overlapping protective cones in opposite radiation give the same 67% as one.
  - L124 (owner ruling on handoff): when the active artificial field stops covering a location, the next-oldest covering field takes effect immediately; with none left, only native radiation applies.
  - L130 (answer 1): everyone within the dropship or its field receives the field effect, including enemies; recharge eligibility open.
  - L131 (answer 2): the first artificial field covering a location applies regardless of allegiance; the immediate handoff applies.
  - L132 (answer 3): emitter colour can contradict the ship and produce a negative or positive effect; the earlier beneficial-only table is conditional.
  - L133 (answer 4): rotation depends on the module; hull-mounted and gimballed emitters are possible.
  - L134 (answer 5): projection is horizontal, no up or down aiming (terrain obstruction later ruled at L157).
  - L135 (answer 6): recharge allocation depends on modules; dropships use installed allocation behaviour.
  - L136 (answer 7): native radiation changes when a boundary passes the ship's centre; a mildly damaging discharge zone lies along different-radiation boundaries; lingering there stays dangerous.
  - L137 (answer 8): core mismatch percentages stay fixed; storm severity changes interference with surrounding types and the number of triggered effects.
  - L138 (answer 9): extraction depends on a passing orbital window; missing it leaves players planetside until the next window; repeated supply deliveries can sustain survival; radiation discourages long-distance travel and concentration of differently outfitted fleets.
  - L139 (answer 10): surface radiation occupies its own altitude layer; ships may climb above at high energy cost; compatible with the ban on aborting descent back to orbit.
  - L141 (answer 12): the orbital map supports zooming into live weather before committing; in-game forecasts deferred; third-party forecasting possible, no API commitment.
  - L142 (answer 13): one selected reactor or core radiation type applies across the ship (weapons, shields, energy, thrusters); mixed independently typed equipment is future scope.
  - L143 (answer 14): detailed mining-beam path behaviour deferred.
  - L145 (answer 16): starter beam has a flat, predictable response; interaction with the ship-level penalty still to clarify.
  - L146 (answer 17): choosing the generator or core radiation type in orbit is free; whole-ship selection remains the model.
  - L156 (answer 18): try an additional half-strength penalty for contradictory artificial radiation; provisional playtest tuning; prior beneficial-field example remains.
  - L157 (answer 19): terrain blocks artificial projection; no terrain penetration; horizontal projection still applies.
  - L158 (answer 20): rotation is fast; fast rotation recorded as latest direction (whether it supersedes slow gimballed aiming needs clarification).
  - L159 (answer 21): recharge serves allies only; artificial radiation effects apply to everyone in the active field regardless of allegiance.
  - L160 (answer 22): starter mining beam receives the universal ship-level 100/67/34 effectiveness; flat beyond that.
  - L161 (answer 23): the planet rotates under the orbital window; far-side landing gives more time; delaying extraction is a push-your-luck trade-off.
  - L162 (answer 24): the ship must reach orbit before the window closes; starting ascent before closure is not enough.
  - L163 (answer 25): supply ships may descend outside the window, take damage and remain until the next window.
  - L165 (answer 27): Circular Drop includes an orbital window.
  - L166 (answer 28): pause on Weather service failure (supersedes continuing movement, mining and exposure against frozen weather); whether window time also pauses needs clarification.
  - L167 (answer 29): approves the bus diagnostic view with stop timestamps, message traffic, queue age, failures and a ship trace (worker, latest command, native radiation, active emitter).
  - L188 (answer 30, 26 Nov): halve the remaining effectiveness in the harmful artificial-field case (replacing the additive 1% result at L171); owner described it as 16%; the file's recommended trial value is 17%; 16% left unresolved.
  - L189 (answer 31): gimballed aiming slower than hull rotation; rates delegated per module, tuned in playtests.
  - L190 (answer 32): window timing 20 minutes available, 20 unavailable at a location, repeating every 40 minutes ("Yes to start" read as timing confirmation).
  - L191 (answer 33): a ship missing its extraction window must return to the surface; exact return control open.
  - L192 (answer 34): supply ships are flown by other players; the outer atmospheric layer is a merged radiation field and impassable (L212); a crystal-built gateway in orbit provides passage; damage rate unspecified.
  - L193 (answer 35): pause the whole planet during a Weather outage (approves pausing movement, combat, mining, energy drain and the extraction countdown together); planet simulation clock proposed for rotation and windows.
  - L194 (answer 36): additional windows available to everyone; advance announcement accepted; announced closing times honoured when population falls.
  - L195 (answer 37): Circular Drop teams start in the same native radiation type.
  - L210 (owner revisions 38-47): these rulings supersede earlier passages allowing damaged traversal of the outer shell.
  - L212 (owner revisions 38-47): the merged outer radiation shell is impassable outside the gateway passage; supply crews travel sideways in the upper atmosphere in smaller supply ships.
  - L213: the orbital gateway is multiple crystal-built stations in a circle; exact passage geometry open.
  - L214 (answer 39): ascent guidance showing a reachable corridor and estimated arrival time approved.
  - L215 (answer 40): ships without dropship-capable ascent technology must be carried; energy and thrust alone do not establish orbital capability.
  - L216 (answer 41): manual control preserved when the window is missed; the pilot returns to the surface.
  - L217 (answer 42): combat during ascent and descent permitted; the gateway cannot be touched; all ships in the high-altitude transition share one plane.
  - L218 (answer 43): traversing the outer shell is explicitly prohibited; supersedes outside-window damage or survival proposals.
  - L219 (answer 44): mixed deliveries of replacement ships, ammunition, repair parts and energy tentatively accepted, within cargo limits.
  - L220 (answer 45): field-selectable recharge access thresholds (example values under 25, 50, 75, 99 for squad, faction, fleet, allies); details need clarification.
  - L221 (answer 46): generation cannot keep up with planetary shield drain; generation continues but stored energy is depleted.
  - L222 (answer 47): a short synchronised countdown before resuming the planet after recovery is approved.
  - L236 (answer 48): recharge access thresholds use the supplying ship's remaining energy and are adjustable; group accumulation not resolved.
  - L237 (answer 49): the 99% figure concerns supply access, not a recipient charge ceiling.
  - L238 (answers 50-51): both supply designs supported (expensive ships with atmospheric and orbital transit; cheap atmospheric craft released from carriers and relying on carriage for return); outer shell stays impassable outside the gateway passage.
  - L239 (answer 52): physical supply cargo dropped into a predesignated area, interceptable or collectable; existing contracts govern covered cargo.
  - L240 (answer 53): players may stay on the shared high-altitude plane to escort or ambush supply traffic while sustaining energy.
  - L241 (answer 54): the station ring is a broad opening, miles wide; exact dimensions unspecified.
  - L247 (answer 55): delivery completion and method are contract-specific; airdrops have quantity and item-type limits; heavy items need landing and physical unloading; no universal default completion event approved.
  - L248 (answer 56): proportional payment or contract-defined partial acceptance accepted as contract-defined; no universal proportional default.
  - L250 (answer 58): requester may propose a new drop area; the delivery pilot must accept the change.
  - L252 (answer 60): recharge access tiers are cumulative; groups eligible at lower tiers stay eligible.
  - L253 (answer 61): support contracts may temporarily authorise recipients outside normal groups; override of energy-reserve cutoffs unspecified.
  - L254 (answer 62): "fleet" means a clan; use "personal ships" or "personal ship roster" for a player's collection; clan membership alone does not allow controlling others' ships.
  - L264 (answer 63): server-held purchase funding restricted to the agreed supplies approved.
  - L265 (answer 64): partial delivery acceptable only if it can be in one load (meaning open); owner raises reimbursement when a supplier is shot down.
  - L266 (answer 65): loss and reimbursement rules are contract-dependent; an initial contract design pass requested.
  - L268 (answer 67): an agreed airdrop fulfils its obligation when correctly dropped in the designated area; recipient absence, death or failure to catch does not invalidate it; ground crystallisation of an uncaught container does not reverse it (supersedes the earlier suggestion that crystallisation fails an airdrop).
  - L269 (answer 68): orders may list primary, secondary and tertiary acceptable items; lower-grade power cells may replace by equivalent energy; no acceptable item purchasable voids the order; whether one unavailable line voids a multi-line contract remains open.
  - L270 (answer 69): contractually guaranteed energy outranks ordinary supply controls; contracts can supersede access and reserve settings within the accepted obligation; allocation between conflicting contracts open.
  - L271 (answer 70): permission to control another player's ships is a separate fleet-operation or mission permission, outside contracts; clan membership does not grant it.
  - L313 (answer 71): owner asks for context and a recommendation before deciding partial delivery; asks whether contracts need a worker; no partial-delivery rule approved.
  - L314 (answer 72): ship-loss reimbursement mainly concerns the pilot's ship; requester-set maximum reimbursement proposed by owner; recording the cap explicitly is recommended.
  - L315 (answer 73, 26 Nov): orders are live and show available supply; requester buys and reserves immediately, assigns the pilot in the agreement and authorises pickup of identified items under the requester's account; supersedes deposit-funded supplier purchasing (L249); pickup limited to accepted reserved cargo; no general account access.
  - L316 (answer 74): ship-loss exclusions delegated; initial proposed coverage excludes self-destruct and deliberate destruction; authorised airdrops are valid operations; coverage edge cases remain selectable terms.
  - L317 (answer 75): airdrop completion judged by where cargo is released against method, cargo, quantity, area and deadline; later drift, missed catch and ground crystallisation do not reverse completed release-based delivery.
  - L318 (answer 76): tentatively accepts proportional payment for actual guaranteed energy delivered and refund of the unearned reserved remainder after an unrecoverable interruption (recorded as a proposed default subject to contract terms).
  - L344 (owner correction to question 71, 26 Nov): for a single-load contract the delivery fee is all-or-nothing; a genuine tracked delivery attempt earns the full agreed fee even if delivery fails; not prorated; successful delivery is sufficient evidence of an attempt; the owner relies on recorded delivery activity to verify unsuccessful attempts; qualifying criteria and payment timing still to define; no multi-load schedule approved.
  - L346 (26 Nov): ship-loss reimbursement remains a separate obligation with the requester-set maximum accepted by the pilot; a delivery fee does not entitle ship reimbursement or refund of purchased cargo; owner reiterates modularity and scalability as requirements.
  - L361 (owner decisions, 25 Nov): a drop at a new location encounters new crystals; returning to the same location restores crystals left there, including wreck crystals; live-world assets persist; standalone modes without evacuation keep test assets isolated; only successful upper-atmosphere extraction transfers live units or materials to orbit; if Contracts or Inventory is offline, surface combat continues and affected extraction payouts wait.
  - L370-L376 (seven owner rulings, 25 Nov): same content as Future-feature-registry L7-L13 (abandonment and return; unpowered crash; mining and wreck rules; Rooks feature and salvage rule superseded; one-ship-at-a-time control; size and hangar fit; disconnect behaviour).
  - L378 (owner decision, 25 Nov): on-planet fleet-building mode with a shipbuilding carrier and carrier-destruction win conditions (same as Future-feature-registry L15).
  - L380 (Circular Drop owner decision, 25 Nov): after a dropship leaves, the player can buy, sell and build in orbit; all participants launch together only when everyone is ready; departure alone does not establish readiness.
  - L389 (owner decision, 25 Nov): Contracts run on the server; on departure the player may sell and buy at once; only cargo actually extracted on the departing dropship enters contract settlement; server-side terms determine who receives it.
  - L395 (owner clarification, 25 Nov): on successful extraction, submit the extraction manifest's salvage to Contracts first; accepted salvage terms set recipients and amounts; with no applicable salvage contract the default contract awards all recovered material to the extracting player; the 50% component recovery rule sets quantity before distribution.
  - L423 (disposition GAME-01): corrected the game bible to the owner's scope: players may extract individually.
  - Open proposals awaiting owner (per the file): policy groups (L95-L97: single-load attempt eligibility and timing; mineral accounting with the 50% factor applied once; artificial-field table and rounding incl. 16% vs 17%); L413 (ordering of simultaneous destruction/release, 60-second clock, salvage rate and rounding); L305-L309 and L336-L350 contract acceptance and rollout; L226-L228 recharge tier interpretation (99% reading is a recommendation); L233 atmospheric delivery checks; L275-L303 contract first pass (all recommendations, unapproved); L291 loss clauses template; L260 deposit design (owner has not approved); L324-L326 divisible vs complete lot (recommendation); L382 mining configuration values (no numbers approved).

## Coverage
- docs/EGM_DESIGN_CRITIC_2026-12-09.md: read in full
- docs/EGM_RUNDOWN_COMPREHENSION_2_2026-12-10.md: read in full
- docs/MASSDRIFT_ALIGNMENT_DESIGN_2026-12-07.md: read in full (583 lines, one read)
- docs/PLANETARY_WEATHER_LAYERS_PLAN_2026-12-04.md: read in full
- docs/RECORDER_LEDGER_DESIGN_2026-12-07.md: read in full
- docs/TODO_MASSDRIFT_COMPLIANCE.md: read in full
- docs/code_review/part_O.md: read in full
- docs/egm_review_stations_2026-12-07/zoom_out_report.md: read in full
- docs/review_pending_work_2026-12-07/comprehension_report.md: read in full
- docs/review_pending_work_2026-12-07/implementation_readiness_report.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/CIRCULAR_DROP_BASELINE.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/LIVE_SHARDS_EXPERIMENT.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/MINI_MMO_V1_2026-11-29.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/PERFORMANCE_R7.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/R15_RELEASE_NOTES.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/WEATHER_AND_MARKET_R12.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/Amann_Assault_EGM_Review_2026-11-26.md: read in full (1530 lines, four chunks: 1-400, 401-800, 801-1170, 1171-1530)
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/bus-review/SPEC-reviewed-v1.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/bus-review/style-v1.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/conductor-integration/REPORT.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/protocol/agents/bootstrap_orchestrator.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/protocol/agents/zoom_out.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/protocol/resources/document_standards/re-implementation-standard.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/deployment-integration/tests.txt: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/extraction-integration/lobby-tests.txt: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/extraction-integration/sortie-tests.txt: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/harness-review/test-results.txt: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/mining-integration/live-tests.txt: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/prior/Future-feature-registry.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/prior/Owner-review.md: read in full
- mini_mmo/research/massdrift_transcripts/Pasted text(20261123-000655).txt: read in full
- prototypes/05-extraction/README.md: read in full
- prototypes/06-descent/README.md: read in full
