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

