# Index part 2 (group_2)

### docs/BACKLOG_SWEEP_2026-12-10.md
- Date: 2026-12-10
- Kind: notes
- Summary: First-pass Haiku sweep table of every idea, feature and open question across the docs, each tagged DONE, PLANNED, SHELVED, DROPPED, MISSING or NEEDS INFO, with source doc.
- Authority for: none (a derived sweep; it says its own statuses must be spot-checked)
- Status hint: partly superseded. Line 3 says it was partly rebuilt from notes and some MISSING items were dropped as drift by the Stage 8 MassDrift check; those are DROPPED unless the owner revives them.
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

### docs/BUILD_ORDER_2026-12-11.md
- Date: 2026-12-11
- Kind: design
- Summary: Staged build order from build 66 to the target architecture, with rules for every step, each step kept behind a setting until owner sign-off.
- Authority for: build sequencing and step plan from build 66 to the target (revised for WO 13m-13q); the per-step rules on conductor/coordinator/worker scope, settings-driven timings and the 5-minute owner-run limit.
- Status hint: current (dated 2026-12-11, revised for WO 13m-13q); it references other docs (CODE_REUSE_MAP, SETTINGS_INVENTORY, HANDOFF_DESIGN_BRIEF) not in this group.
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
  - Line 22 (step 1.1): Lock restart, tune, speed, pause, ai to an admin role (plan item, not yet an approval).

### docs/EGM_NOW_VS_TARGET_2026-12-10.md
- Date: 2026-12-10
- Kind: review/report
- Summary: Zoom-out comparing the target 11-step flow with build 66 status, listing the top five gaps and contradictions fixed.
- Authority for: none
- Status hint: historical (build 66 snapshot, 2026-12-10); superseded in part by BUILD_ORDER_2026-12-11.md.
- Decisions:
  - Line 29: Owner's hot-log idea replaces the handoff's "one ledger" (described as the owner's idea; roadmap step 9 points to the hot-log proposal).
  - Line 34: Collision services and the 75 ms tick still need the owner's confirmation and justification (open, not decided).
  - Line 33: Our choice of JetStream key-value instead of MassDrift's Valkey needs a stated reason (open).

### docs/HANDOFF.md
- Date: 2026-11-22 (doc says "Date of this handoff: 2026-11-22"; line 3 points to docs/HANDOFF_2026-12-09.md as newer)
- Kind: handoff
- Summary: Project handoff for Amann Assault (browser fleet battler and Mini MMO path): how to run it, code map, architecture, measured numbers, feature status, summarised design decisions 1-31, open questions and working conventions.
- Authority for: none for current state (superseded by the 2026-12-09 handoff for Mini MMO server work); the owner's working conventions in section 9 are still a stated reference.
- Status hint: partly superseded. Line 3 names docs/HANDOFF_2026-12-09.md as the newer handoff for the Mini MMO server work; the full decision text is said to live in DECISIONS.md, which is not in this group.
- Decisions:
  - Line 25 / 233-242 (section 7): Owner's design decisions 1-31 summarised, incl. 19 MMO-ready architecture, 22 weather architecture (zones first, effects off, top-down layers, logged keyframes), 24 scaling options, 25 distance-map update levels (TESTING), 26 fractal fleets, 27 contracts and negotiation, 28 hiring market, 29 REP, 30 ship sizes and roles, 31 network traffic plan. (Full text in DECISIONS.md, not in this file.)
  - Line 168: "Effects on ships are OFF (owner's call): zones are look-and-feel only so far."
  - Line 277: Owner's preferences: one design question at a time; plain language; do not run sims, tests or screenshots unless asked; when allowed cap at 1 minute.
  - Line 287: Record every owner decision in DECISIONS.md as it is made.
  - Line 281: HP has no Git; deliver by zip (working convention, not a decision).
  - Line 248-252: Design questions the owner still has to decide (REP gates, Level unlocks, size classes, ship names, weather v12 spec, turn length). Listed as open, not decided.

### docs/NEXT_PHASE_REVIEW_TARGET_2026-11-29.md
- Date: 2026-11-29
- Kind: design
- Summary: Revision 2 feature spec for the Mini MMO next phase (open roster, bots, garage, weather on ships, menu, launch and crystal transfer), with facts, gates, risks and owner answers recorded inline.
- Authority for: Mini MMO next-phase feature spec (garage, bots, open roster, launch/transfer, weather on ships) as of 2026-11-29; the owner answers recorded in sections 7.1-7.6 and section 12.
- Status hint: partly superseded. Status line 4 says nothing in Sections 5 to 8 is built as of 2026-11-29; section 13 records later builds (9, 11, 12) and the 2026-12-10 target work is in other docs. Treat owner answers as the record unless a later doc replaces them.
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
  - Line 95/Line 96 recommendation (for review): dormant slots with runtime pilot limit (default 8) — recommendation, not approved.
  - Open proposals (awaiting owner): Q3 (replacement fee/location), Q5 (bots count against seat limit, default yes), Q7 (confirm launch/Rook/miner requirement, default as written), Q10 (transfer delay), Q11 (re-pin baseline after owner build 6/7 run).

### docs/SWEEP2_MERGED_2026-12-10.md
- Date: 2026-12-10
- Kind: review/report
- Summary: Merged second sweep comparing game-folder docs (bible, owner interview, older handoffs) with GAME_DESIGN_RUNDOWN.md, listing 20 deduplicated conflicts for the owner and grouping missing rundown content.
- Authority for: none (a comparison; it defers to the owner for conflicts)
- Status hint: current as of 2026-12-10 for the conflict list; several rows are marked RESOLVED (WO 13i) without the resolving answer in this file.
- Decisions:
  - Line 15, 16, 17, 22, 23, 29 (marked "RESOLVED (WO 13i)"): How you drop (orbital gateway and drop window), orbit as a real place of stations, building ships in an orbital garage, roster as closed lobby per Circular Drop, weather as one planetary simulation (rundown) vs three tiers. Shown as resolved; the owner ruling itself is not quoted in this file.
  - Line 14: Where the owner has not spoken since, ask (sweep guidance, not a decision).
  - Line 32: Fires: "Rundown wins unless the owner says otherwise" (default, not an owner decision).
  - Lines 15-34: All other items (conflicts 4-7, 10-14, 16-21) are open conflicts for the owner.

### docs/egm_review_stations_2026-12-07/intermediate_zoom_out_report.md
- Date: 2026-12-07 (stage 8 review of STATIONS_IN_BATTLE_DESIGN_2026-12-07.md; no explicit date line in file)
- Kind: review/report
- Summary: Stage 8 zoom-out reviewer verdict on the stations-in-battle boarding design (sections 10-12b): not approved as a build spec, approved as a direction note after about 8 small edits, and over-building flagged.
- Authority for: none (a review; the verdict is a recommendation)
- Status hint: current for its date; it is a review, its findings still need the owner's confirmation (line 65).
- Decisions:
  - Line 57: "the owner has decided the HARD RULE and the skills rule; the rest is direction" (reviewer's statement of which items are owner-decided).
  - Line 38 (reviewer recommendation): keep only "nothing hardcodes the worker count" from the HARD RULE; no worker-placement mechanism until a second world exists.
  - Line 39: Skills rule to move to section 7 or its own decision (reviewer recommendation).
  - Line 61-65 (main-session note, needs owner confirmation): on 2026-12-07 the owner said boarding can have its own world; the 2026-11-30 decision says not before measurements show a need. Proposed sequence Phase 1 (interior in combat worker) then Phase 2 (boarding world split on measured need). Not confirmed by owner.
  - Line 54: Reviewer's blocker: adopt the 2026-11-30 Phase 1 as the default, with 10-12b as direction.

### docs/sweep/part_E.md
- Date: none (sweep of docs dated 2026-11-30, 2026-12-07, 2026-11-29; sweep date not stated)
- Kind: review/report
- Summary: Haiku sweep table, one row per idea from four design docs (interior damage, stations in battle, crew walking, ship component bible, small craft, components/garage), each tagged with a status against the TODO and work order.
- Authority for: none (a derived sweep table)
- Status hint: partly superseded. Many rows are marked SUPERSEDED against later docs (for example "Owner moved interiors off workers", work order s13); statuses are the sweep's own and need spot-checking.
- Decisions:
  - Line 11 / 68 (SUPERSEDED rows): "Owner moved interiors off workers" (work order s13: workers keep only MassDrift job) - owner decision as cited by the sweep.
  - Line 34: "No spreading fires" DROPPED, marked "Owner decision".
  - Line 91: "Carrier counts as large; dropship and hauler stay medium" marked "Owner answer" (build 53).
  - Line 138: HARD RULE: no hardcoded worker count or placement (status PLANNED, settings rule, core rules).
  - Line 140: Boarding without walkers DROPPED ("Owner wants walkabout").
  - Line 180 (2026-12-07): skills earned from accepted commands, not holding time ("Owner rule 2026-12-07").
  - Line 254: Where crew go when they die: "dead stay dead unless respawn chamber" (owner answer per work order s13).
  - Line 124 / 183: Timer XP for crew skills SUPERSEDED by command-based skills rule (replacement is the owner rule at line 180).
  - Line 400 / 399: Flat $5 recharge and repair only when needed in orbital Hangar (built, build 13 B13); dynamic price rule deferred.
  - Line 275-277, 313: Miner hangars 1.5 times fighter; per-ship layouts (built).
  - Line 255 / 251 / 252 / 253 (owner questions open): battle-scale weather, rule for holding a station while commanding a fleet, crew count visible in battle, crew's own fleet while crewing - all listed as open owner questions.
  - Line 166-168: Capability per role; shields and sensors become roles later (NEEDS INFO, owner decision later).
  - Line 169-178 SHELVED: interior view in battle (build 67), packed resend protocol and per-turret reserved field shelved ("Not now").
  - Line 319-320, 61-62, 66: Scanner needs line of sight; target warning; scanner grades - NEEDS INFO, owner decision pending.
  - Line 354-355: Barrel roll deflect vs invulnerability variant - owner decision open.
  - Line 367, 379-383: heat level steps, power net negative, cloning station on small craft, sensitive part restart mode, tile size for larger hulls - NEEDS INFO, not decided.

