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

