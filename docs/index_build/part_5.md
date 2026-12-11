# Index build part 5

### docs/CORE_RULES.md
- Date: 2026-12-10 (frozen); clarifying notes dated 2026-12-11
- Kind: decision log
- Summary: Frozen core rules for the MassDrift layout (one conductor, one coordinator role, worker job, services, inputs flow, NATS/JetStream, new features as services, scale and value-safety rules), plus 2026-12-11 clarifying notes tied to owner decisions in WO 13m-13q.
- Authority for: core architecture rules for MassDrift and the Amann server (layout, adding features, scale, value safety, game weather rule); rule changes need owner approval written here with a date.
- Status hint: current (self-declared frozen; clarifying notes of 2026-12-11 refine rules 1, 2, 3, 5, 7, 12 without changing them)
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

### docs/EGM_RUNDOWN_COMPREHENSION_3_2026-12-11.md
- Date: 2026-12-11
- Kind: review/report
- Summary: A reader-comprehension test of a game rundown document for Amann Assault that lists 29 places where the first-loop contract design is unclear, contradictory or undefined.
- Authority for: none
- Status hint: historical (a one-off review of an older design text; no owner ruling in it)
- Decisions: none (the document is a reviewer's findings; it records no owner decision)
- Open proposals: none

### docs/POLISH_AUDIT_AND_PLAN_2026-11-30.md
- Date: 2026-11-30
- Kind: review/report
- Summary: Status audit of marketplace, crash-to-crystal, weather/crystal rain, garage grid and unfinished work, with a suggested no-new-features polish order.
- Authority for: the status (Verified live / Tested / Not verified / Missing) of marketplace, wreck crystals, weather and garage features as of 2026-11-30.
- Status hint: partly superseded (2026-11-30 snapshot; later work order and review documents supersede status; the owner's request to stop adding features is still the stated direction)
- Decisions:
  - Line 3: owner request (2026-11-30): stop adding features; build and polish what exists; check the marketplace; ships destroyed on the surface crash and turn into crystals; weather working with one combination raining crystals; garage grid drag/drop, rotate and proximity views; finish anything started.
  - Line 16: owner rule (earlier): cannot descend while you have parts for sale (status: not verified, needs a check).
  - Line 27: owner rule: a ship out of energy drifts, then crashes and crystallizes (status: not verified, needs a check).
- Open proposals:
  - Line 46: owner decision needed: which colour combination rains crystals, and whether rained crystals are ordinary minable crystals (awaiting owner).
  - Line 28: needs a decision on what happens to a destroyed ship's parts and cargo (awaiting owner).
  - Line 65 and 83-85: suggested order and owner-run 30-minute test (proposal).

### docs/code_review/part_L.md
- Date: 2026-12-11
- Kind: review/report
- Summary: Read-only review of the server core in the prototypes folder, classifying each unit as KEEP, MOVE or REWRITE against CORE_RULES and the MassDrift target, with hard-coded numbers and built-claim checks.
- Authority for: the verdicts on current server-core code (conductor, coordinator, gateway, protocol, intake, heartbeat, bus) against the MassDrift target, as of 2026-12-11.
- Status hint: current (dated 2026-12-11, judged against current CORE_RULES; findings are a review, not a ruling)
- Decisions:
  - Line 118: owner chose an open roster (work order 13i), replacing the closed ready-up lobby (the reviewer cites this as an owner decision).
- Open proposals:
  - Lines 292: items for the owner: rename `circular/coordinator.js` to avoid confusion with the MassDrift coordinator; the `ctl` subject open to every player through the gateway; gateway `route()` rewrites commands in code, conflicting with rules 4, 6 and 14 (awaiting owner).
  - Lines 282-290: recommendation not to adapt the server core as a whole; suggested build order (a)-(h) (proposal, not approved).

### docs/egm_review_stations_2026-12-07/comprehension_report.md
- Date: 2026-12-07
- Kind: review/report
- Summary: Stage 6 comprehension test of the stations-in-battle design (sections 10-12b) for boarding, finding 12 issues, the largest being undefined infrastructure terms and conflicting cross-world contracts.
- Authority for: none
- Status hint: historical (review of a 2026-12-07 design text; the design it reviews is a pre-build proposal)
- Decisions: none
- Open proposals: none

### docs/review_pending_work_2026-12-07/intermediate_zoom_out_report.md
- Date: 2026-12-07
- Kind: review/report
- Summary: Stage 8 zoom-out review of the pending-work list, recommending rejecting or shrinking several requests and naming four owner questions to answer before building.
- Authority for: none
- Status hint: historical (review of 2026-12-07 pending work; its owner questions are still open as far as this file shows)
- Decisions: none (the report only recommends; it records no owner answer)
- Open proposals:
  - Line 23: reject the three-level station model (C1) unless offered as an answer to owner question E1 (recommendation).
  - Lines 52-58 (E1): owner questions: can a solo owner pilot and operate N stations at once; are starter hulls exempt from module switch-off or do they ship with stations placed; does "4 times" mean area or length (A4); and the arena weather reading (G2/F1). Net four owner questions (awaiting owner).
  - Line 24: shrink lease expiry to one rule (release on disconnect or death) until a playtest shows need (recommendation).
