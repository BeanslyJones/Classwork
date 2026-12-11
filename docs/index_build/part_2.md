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
  - Line 38 (reviewer recommendation, NOT an owner decision): keep only "nothing hardcodes the worker count" from the HARD RULE; no worker-placement mechanism until a second world exists.
  - Line 39: Skills rule to move to section 7 or its own decision (reviewer recommendation).
  - Line 61-65 (main-session note, needs owner confirmation): on 2026-12-07 the owner said boarding can have its own world; the 2026-11-30 decision says not before measurements show a need. Proposed sequence Phase 1 (interior in combat worker) then Phase 2 (boarding world split on measured need). Not confirmed by owner.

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
  - Line 169-178 SHELVED: interior view in battle (build 67), packed resend protocol and per-turret reserved field shelved ("Not now").
  - Open (awaiting owner; NEEDS INFO or owner question open in the sweep): battle-scale weather (line 255); rule for holding a station while commanding a fleet (251); crew count visible in battle (252); crew with own fleet while crewing (253); scanner grades and schematics vs live view (61-62); scanner line of sight and target warning (319-320); shields and sensors as roles later and per-role start (166-168); penetration zone table, shield pierce matrix and repair tiers (76-78); sector count 8 or 16 (79); micromanagement levels 0-2 (51); who pays for droids, captured ship keeps droids, crew repair (54-56); barrel roll deflect vs invulnerability (354-355); heat level steps (367); power net negative and heat above cooling on Anvil and Needle (379-380); cloning station on small craft (381); sensitive part restart mode (382); tile size for larger hulls (383).

### docs/sweep2/part_J.md
- Date: 2026-12-10 (sweep date; compares sources dated 2026-11-22 to 2026-12-10)
- Kind: review/report
- Summary: Sweep 2 part J: game-concept check of game-folder docs (orbital drop, salvage, Mini MMO, weather, circular mining/extraction/deployment, EGM review and the 2026-11-25 owner interview) against GAME_DESIGN_RUNDOWN.md, listing IN RUNDOWN, CONFLICT and MISSING items with owner answers quoted by line label.
- Authority for: none (a comparison; it states that WO 13e-13h win over the rundown where they differ)
- Status hint: historical/source material for its sources; the owner answers it cites (Appendix I of the EGM review, interview dated 2026-11-25) are the record for those rulings unless later docs replace them. Several rows say "owner must confirm".
- Decisions (line numbers are this file's lines; date = date of the cited owner answer or ruling):
  - Line 3: Rundown (owner decisions to 2026-12-10) and owner answers in WORK_ORDER_TARGET_ARCHITECTURE sections 13e-13h win over the rundown where they differ (stated rule of the sweep).
  - Line 19: Owner said the normal descent flow is believed built and must be checked against code (WO 13c; 2026-12-10).
  - Line 49-56: Owner-approved direction (MINI_MMO_V1, 2026-11-29): seven-page orbital launcher (Home, Hangar, Market, Manifest, Contracts, Fleet, Descent); fleet-owned ships require a configured minimum fleet rank; future services for taxes on income, faction technology, honor bids, ancient crystal missions, player and fleet storage (rates and rules not yet ruled).
  - Line 51: WO 13h (2026-12-10) sets mission quotas by Command Rank from leadership (newer than MINI_MMO_V1).
  - Line 65: Fixed roster after first all-ready gate is a limit of the test build; open roster (WO 13) is the plan (rundown and WO 13 win).
  - Line 95: The owner's 75 ms tick ruling is the newer word (WO 13, 2026-12-10).
  - Line 96-97: MassDrift's 400 ms multi-shard tick not to be used as simulation cadence; two-phase APPLY/CALCULATE with NATS tick barrier (in rundown).
  - Line 187: Owner requirement (EGM review standing requirement): planet-wide pause on a relevant weather failure, pausing simulation and window clocks together.
  - Line 193: Owner confirmed in the EGM review that the single-load delivery fee is all-or-nothing for a genuine tracked attempt (qualifying criteria open).
  - Line 195: Owner chose 16% for artificial fields (EGM review decision item 3; 16% vs literal half of 34% still open).
  - Line 188-190, 223: Warm spare passive until ownership transfers; contracts never move ships or credit wallets directly (payouts go through value services); contracts run outside the combat loop; server certifies physical events, contracts evaluate obligations, inventory and wallet commit receipts (EGM review principles; marked IN RUNDOWN).
  - Line 234 (answers 1-3, 2025-11-25 interview): one shared continuous planet; groups can meet, compete for crystals, and drop into battles in progress.
  - Line 237 (answers 4-5): Circular Drop is the controlled vertical slice; teams set in lobby; participants land together; outside entrants excluded; live drop-in rule applies outside the slice.
  - Line 238 (answers 6-8): consequences continue while a location is empty (energy depletion, crashes, crystallisation).
  - Line 240 (answers 9-13): service boundaries, conductor role and worker ownership delegated to engineering; use MassDrift as reference; preserve R15.
  - Line 241 (Nov 25 answer): contested outcomes first come first served (mining contract orders equal-time requests by ID; choice open).
  - Line 242 (answers 14-16): warm replacement worker kept ready; workers report impending instability.
  - Line 243 (owner's stated preference): on broker failure, pause with an error until recovery.
  - Line 244 (answers 17-19): real-game ships arrive by descent.
  - Line 245 (answers 17-19): planetary manufacturing "if later allowed" (ship UID, ownership at surface location, extraction needed to move to orbit).
  - Line 246 (answers 20-21): destruction puts hull, parts and cargo at risk; each component has a salvage chance; remaining material crystallised (odds open).
  - Line 247 (answers 20-21): finite, expandable orbital storage; players may sell minerals for credits or keep them in storage.
  - Line 248 (answers 22-24): direct player-to-player trades are future work.
  - Line 249 (answers 22-24): some parts bind on installation to protect custom builds.
  - Line 250 (answers 22-24): a dropship can extract a full load while its pilot stays planetside; pilot can fill another ship and request a contracted pickup.
  - Line 251 (answers 22-24): choosing abandonment self-destructs remaining ships; player may instead stay until death or extraction.
  - Line 252 (answers 22-24): crossing from upper atmosphere into orbit is the only live-world export boundary.
  - Line 253 (answers 25-29): natural and wreck crystals use the same beam.
  - Line 255 (answers 25-29): a miner earns its own contribution per second; a full hold stops mining.
  - Line 256-257 (answers 30-32): field transfers by docking, transfer module, jettison and pickup; contracted pickup by B for A binds covered cargo.
  - Line 258-260 (answers 33-37): hull is the ship's identity; blueprint governs visuals, spatial fit, hits, power and salvage; component condition affects performance by a percentage (IN RUNDOWN); hangars count loaded mass; nested carriers may carry ships inside them.
  - Line 261-263 (answers 38-40): ship switching is instant; previous ship keeps its last heading or order (IN RUNDOWN); base ship commands: set heading, retarget, dock, self-destruct, select weapon; more invited.
  - Line 264-266 (answers 41-44): landing sites must be physically reachable; descending ships are seen by downward sensors, weapons and allied links; surface detection needs range, altitude and orientation, or shared contacts; contacts last while coverage is valid.
  - Line 267 (answers 45-48): multicrew can manage power, shields and guns (IN RUNDOWN).
  - Line 268 (answers 45-48): no descent abort for now; during ascent reduce throttle and land gently to abort.
  - Line 269-270 (answers 45-48): low-altitude dropship hops burn heavy energy in high gravity and replacement energy must be delivered; rescue needs dock request, acceptance and open doors.
  - Line 271-272 (answers 49-52): four radiation types create geographic separation affecting energy drain and weapon effectiveness (IN RUNDOWN); all ships experience the same local field with equipment-specific consequences (IN RUNDOWN).
  - Line 273-274 (answers 49-52): player-made permanent environmental changes deferred; weather service loss freezes its last state.
  - Line 275 (answers 53-56): direct visual detection, IFF and relays extend allied sensor sharing; submerged units deferred (IN RUNDOWN).
  - Line 276 (answers 53-56): separate altitude layers with lower data rates between layers; owner's final interface delegated.
  - Line 277-278 (answers 57-61): pending payouts allow other play and use of settled funds, subject to one active session and confirmed departure; after an authoritative server failure, pause affected play, restore fallback, process accepted commands oldest first before resume.
  - Line 279-280 (answers 62-64): operator dashboard priorities (bus congestion, command path, service failures, ownership lookup); rollback preserves all committed player transactions.
  - Line 281-282 (answers 65-68): Circular Drop must show landing, mining, fighting, mining again and launching ships; preserve existing ship designs and silhouettes.
  - Line 283-297 (open owner questions 1-15, Nov 25 interview): radiation survival time, starter trip, dangerous band openings, descent into unsurvivable field, overlap rules, shelter, protection by gear, which field counts for weapons, weapon reliability, altitude detours, storm pairs, rain crystals on long seams, sensor/warning rules, exposure across crossings, outage exposure. These are OPEN questions, not decisions.
  - Line 298 (ruling of Nov 25): players can change their ship's core radiation type in orbit; permanent identity and physical form open.
  - Line 299 (ruling of Nov 25): players may land during storms and see live weather during descent.
  - Line 300 (ruling of Nov 25): storm reactions along the front where a different radiation type touches; crystal rain forms along a seam (IN RUNDOWN).
  - Line 301 (ruling of Nov 25): dropship modules protect or recharge their units; a closed dropship shelters units from storms (IN RUNDOWN).
  - Line 302 (ruling of Nov 25): coverage can be 360 degrees or trade arc width for longer directional support.
  - Line 303-305 (ruling of Nov 25): weapons can weaken or strengthen in flight in local radiation and may get a bonus for changing type; some mining beams interact with radiation; seam-crossing bonus open.
  - Line 306 (owner clarification): endurance at identical throttle and load: 100 s matched, 67 s adjacent, 34 s opposite (rundown wording to confirm).
  - Line 307 (owner clarification): artificial dropship protection keeps the underlying type and halves the mismatch penalty; under one protective field results 100%, 83.5%, 67%.
  - Line 317 (owner clarification): mining-beam damage modifier applies to crystal health; the rulings supersede the open beam entries.
  - Line 318 (owner clarification): overlapping fields: native radiation stays; only the first artificial field already covering a location affects a unit there; two overlapping protective cones in opposite radiation still give 67%.
  - Line 319 (owner ruling): field handoff: when the active artificial field stops covering a location, the next-oldest covering field takes effect at once.
  - Line 320 (answers 1-2): artificial fields affect everyone inside them including enemies; first covering field applies regardless of allegiance.
  - Line 321 (answer 3): emitter colour can contradict the ship (negative or positive effect).
  - Line 322 (answers 4, 20, 31): emitter rotation: fixed emitters follow hull; gimballed move slower relative to hull; rates per module, tested in play.
  - Line 323 (answers 5, 19): artificial projection horizontal only; terrain blocks it.
  - Line 325 (answer 7): native radiation changes when a boundary passes the ship's centre; each boundary gives a mildly damaging discharge zone.
  - Line 326 (answer 8): core mismatch percentages stay fixed; storm severity changes interference and effect count.
  - Line 327 (answer 9): a missed extraction window leaves players planetside until the next window (interval unspecified).
  - Line 328 (answer 9): players left planetside can call in supplies; repeated purchased deliveries can sustain survival (IN RUNDOWN).
  - Line 329 (answer 9): radiation discourages long-distance travel and concentration of differently outfitted fleets.
  - Line 330 (answer 10): surface radiation occupies its own altitude layer; ships may climb above at high energy cost.
  - Line 331 (answer 11): weather reactions can create small crystals (IN RUNDOWN).
  - Line 332 (answer 12): players can zoom into live weather on orbital map before committing; in-game forecasts deferred; third-party forecasting possible future (CONFLICT with rundown; owner to confirm).
  - Line 333 (answer 13): one selected reactor or core radiation type applies across the whole ship; mixed independent equipment is future scope (IN RUNDOWN).
  - Line 334 (answer 14): detailed mining-beam path behaviour deferred.
  - Line 336 (answer 22): starter beam takes the 100%, 67% and 34% table.
  - Line 337 (answer 17): choosing generator or core radiation type in orbit is free.
  - Line 338 (answers 18, 30): harmful artificial-field case: remaining effectiveness halved (17% from 34%), called 16% by owner; provisional playtest value; literal additive alternative rejected in favour of this value.
  - Line 339 (answer 21): recharge serves allies only; artificial radiation effects apply to everyone in the active field.
  - Line 340 (answer 23): planet rotates under the window; far-side landing gives more time; delaying extraction is a push-your-luck choice.
  - Line 341 (answer 24): a ship must reach orbit before its window closes; starting an ascent before closure is not enough.
  - Line 342 (answer 25): supply ships may descend outside window, take heavy damage and wait for next window.
  - Line 343 (answers 26, 32): window timing: 20 minutes available, 20 minutes unavailable, repeating every 40 minutes; more windows may open with population.
  - Line 344 (answer 27): Circular Drop includes an orbital window.
  - Line 345 (answers 28, 35): pause the whole planet on a weather service failure: movement, combat, mining, energy drain and extraction countdown together, from one planet clock.
  - Line 346 (answer 33): a ship that misses its window must return to the surface (control behaviour open).
  - Line 347 (answer 34): supply ships are flown by other players.
  - Line 348 (answers 34, 38, 43): outer atmosphere is a merged radiation shell, impassable outside the gateway passage; answer 43 bans traversing it outside the passage; damage rate unspecified.
  - Line 349 (owner revision): orbital gateway is a ring of several crystal-built stations; passage geometry open.
  - Line 350 (answer 54): the station ring creates a very large opening, miles wide; exact dimensions unspecified.
  - Line 351 (answer 36): additional windows open to everyone; advance announcements accepted; announced closing times honoured when population falls.
  - Line 352 (EGM review, Appendix I, L199): use "orbital gateway" for the physical thing and "client connection service" for software (IN RUNDOWN).
  - Line 354 (answer 38): supply crews travel sideways in smaller atmospheric supply ships.
  - Line 355 (answer 39): ascent guidance shows a reachable corridor and estimated arrival time.
  - Line 356 (answer 40): ships without dropship-capable ascent technology must be carried; ships designed for operating regions.
  - Line 357 (answer 42): combat allowed during ascent and descent; gateway cannot be touched; ships in the high-altitude transition share one plane.
  - Line 358 (answer 44): mixed deliveries of replacement ships, ammunition, repair parts and energy within cargo limits (tentatively accepted).
  - Line 359 (answers 45, 48, 49, 60): recharge access policy chosen by pilot in field; example thresholds 25 squad, 50 faction, 75 fleet, 99 allies; thresholds use supplier's remaining stored energy; tiers cumulative; 99% is not a charge ceiling.
  - Line 360 (answer 46): generation cannot keep up with planetary shield drain; generation continues, stored energy depleted.
  - Line 361 (answer 47): short synchronised countdown before the planet resumes after recovery.
  - Line 362 (answers 50, 51): expensive ships can do atmospheric supply and orbital transit; cheaper atmospheric craft released from carriers rely on carriage to return.
  - Line 363 (answer 52): supply cargo dropped in predesignated area; may be intercepted or collected; existing contracts govern covered cargo.
  - Line 364 (answer 53): players may stay on shared high-altitude plane to escort or ambush supply traffic.
  - Line 365 (answer 55): delivery completion and method set per contract; airdrops have quantity and item-type limits; heavy items need landing and unloading.
  - Line 366 (answer 56): partial acceptance set in contract; universal proportional-payment default not confirmed.
  - Line 367 (answer 57): supply jobs funded by requester deposit (superseded by answer 73, line 391).
  - Line 368 (answer 58): requester may propose a new drop area; delivering pilot must accept the change.
  - Line 369-370 (answer 59): parachute cargo pod can be caught by a ship; cargo that hits ground crystallises (IN RUNDOWN).
  - Line 371 (answer 61): support contracts may temporarily authorise recipients outside supplier's normal groups.
  - Line 372 (answer 62): "fleet" means clan; "personal ships" means one player's own collection; clan membership alone gives no control of another player's ships.
  - Line 373 (answer 63): server-held purchase funding restricted to agreed supplies.
  - Line 374 (answer 64): partial delivery acceptable only if it fits in one load.
  - Line 384 (answer 65): loss and reimbursement rules are contract-dependent.
  - Line 385 (answer 66): delivery-fee reservation and release delegated for recommendation.
  - Line 386 (answers 67, 75): an agreed airdrop fulfils the delivery when correctly dropped in the designated area; recipient absence, death, missed catch or later ground crystallisation do not reverse it; replaces the earlier idea that crystallisation fails an airdrop.
  - Line 387 (answer 68): orders may list primary, secondary and tertiary acceptable items; lower-grade replacements may supply equivalent energy; unlisted substitutions need an amendment.
  - Line 388 (answer 69): contractually guaranteed energy takes priority over ordinary supply controls within accepted obligation.
  - Line 389 (answer 70): control of another player's ships is a separate fleet or mission permission; clan membership does not grant it.
  - Line 390 (answer 72): ship-loss reimbursement: requester sets a maximum, pilot accepts, funded separately from cargo and delivery fees.
  - Line 391 (answer 73): live supply orders: requester buys and reserves supplies at once, names the pilot, authorises pickup of identified items only; replaces the deposit-funded purchasing of answer 57.
  - Line 392 (answer 74): ship-loss exclusions: self-destruct and deliberate destruction by the covered pilot excluded; combat loss evidenced by server; authorised airdrops valid.
  - Line 393 (owner correction): earning a delivery fee does not give entitlement to ship reimbursement and does not refund purchased cargo.
  - Line 394 (owner correction, 2026-11-26): for a single-load contract a genuine tracked attempt earns the full fee even if it fails; successful delivery is evidence of an attempt.
  - Line 395 (owner rule "pays once", EGM review): one delivery-fee entitlement per load, settled once; repeated evidence pays once.
  - Line 396 (answer 76, tentatively accepted default): guaranteed energy paid proportionally for energy delivered; unearned reserved remainder refunded after unrecoverable interruption.
  - Line 398 (EGM review L357): opening orbital menus and settling extracted cargo are distinct events.
  - Line 399 (owner decisions, 2026-11-25): a drop at a new location meets new crystals; returning to the same location restores crystals left there including wreck crystals; live-world assets persist.
  - Line 400 (owner decisions, 2026-11-25): if Contracts or Inventory goes offline, surface combat continues and affected extraction payouts wait until recovery.
  - Line 401-402 (ruling 1, 2026-11-25): after dropship departure a player may abandon remaining ships and return to orbit; abandonment self-destructs them and ends pickup eligibility; a player may self-destruct ships at any time.
  - Line 403 (ruling 2, 2026-11-25): an unpowered surface ship crashes and crystallises (IN RUNDOWN).
  - Line 404 (ruling 2, 2026-11-25): an unattended powered ship drifts, distinct from energy-depleted crash.
  - Line 405 (ruling 3, 2026-11-25): mining cone drains crystal health most strongly at its centre.
  - Line 406 (ruling 3, 2026-11-25): wrecks crystallise on impact (IN RUNDOWN).
  - Line 407 (ruling 3, 2026-11-25): a depleted crystal despawns.
  - Line 409 (ruling 4, 2026-11-25): Circular Drop features Rooks: every ship, or at least every other ship; exact roster open.
  - Line 410 (ruling 4, 2026-11-25): wreck eligibility immediate and not faction-dependent for capable ships, including under fire.
  - Line 411 (ruling 5, 2026-11-25): current control is one ship at a time; multi-ship selection may be enabled later on the server (IN RUNDOWN).
  - Line 413 (ruling 6, 2026-11-25): each hull has its own outline; ships must physically fit their hangars.
  - Line 414 (ruling 6, 2026-11-25): nesting of small craft in small hangars installed in larger hulls (part tiers, multi-launch, 10 x 7 cavity unconfirmed).
  - Line 415 (ruling 7, 2026-11-25): on disconnect a ship flies to the edge of its sphere and turns around.
  - Line 416 (ruling 7, 2026-11-25): AI assistance runs on the server; autonomous shooting parked (CONFLICT with rundown; owner to confirm).
  - Line 419-420 (owner decision, 2026-11-25): miner must dock inside carrier to unload minerals (only delivered minerals fund construction); each player has own carrier including in team play; destroying enemy carrier wins a one-on-one match at once.
  - Line 421 (owner decision, 2026-11-25): in 2v2 both enemy carriers must be destroyed; after the first falls its owner may keep piloting surviving ships; second loss wins at once.
  - Line 423 (owner decision, 2026-11-25): after dropship leaves, a player can buy, sell and build in orbit while others keep playing on surface (IN RUNDOWN).
  - Line 424 (owner decision, 2026-11-25): ships left on surface stay in match, run out of energy and crash (IN RUNDOWN).
  - Line 425 (owner decision, 2026-11-25): trading opens as soon as the dropship departs (IN RUNDOWN).
  - Line 426 (owner decision, 2026-11-25): only cargo actually extracted on the departing dropship enters contract settlement; server-side contract terms decide who may receive it.
  - Line 427 (owner clarification, 2026-11-25): on successful extraction, salvage on the actual manifest is sent to Contracts first; salvage terms decide recipients and amounts.
  - Line 428 (owner clarification, 2026-11-25): with no salvage contract the default contract gives all recovered material to the extracting player.
  - Line 431 (GAME-07 disposition): normal descent needs its own owner-reviewed sequence; approval of Circular Drop does not approve it.
  - Line 432 (GAME-02 and GS-03 disposition): custody of recovered material: accepted claim consumes wreck component once and creates carried material for the claimant; station balance changes only on successful extraction; after carrier loss no station credit.
  - Line 433 (GAME-04 disposition): recoverability and material value come from mounted instances; absent parts rejected; each component reconciled with its build record.
  - Open proposals (awaiting owner, marked as such in source or as "owner must say/confirm"): lines 39 (no-stop rule for salvage craft), 73 (three weather tiers vs one planetary sim), 128 (players left on ground keep playing vs must call in supplies), 147 and 541 (normal descent built per owner 2026-12-10 but check needed), 157 (whether one tick is one simulation step; 75 ms tick vs 30 Hz dt), 209 (Circular Drop closed lobby vs open roster; milestone rule), 224 and 582 (AI default on or off), 239 (orbit as menu-based abstraction vs place; owner to say whether menu abstraction still stands), 332 (in-game forecasts deferred vs rundown "nobody can forecast"), 408 (component-per-threshold salvage superseded vs rundown chance of encasing), 418 (on-planet fleet-building mode still exists?), 434 and 749 (fleet builder model: whole-ship roster vs block builder vs tile grid), 196 and 563 (vocabulary: "fleet" = clan), 51 (command gate: fleet rank vs REP; rundown reword), 59 (re-drop energy rule to confirm), 65 (fixed roster, implemented but plan is open roster), 15-32 items marked "owner has not ruled" (not decisions).

### mini_mmo/Amann_Mini_MMO_V1/docs/CIRCULAR_DROP_HARNESS_CONTRACT.md
- Date: none (no date in file; refers to Node 24.22.3 test run)
- Kind: design
- Summary: Interface contract for an isolated Circular Drop harness (protocol, cargo store, journal, transport fragments, event ACK semantics) with its acceptance gates and verification result (28 harness tests passed).
- Authority for: the harness-only interface and acceptance gates for the isolated cargo/journal/bus adapters (per this file; not the live conductor).
- Status hint: current for the harness only; states it is not an enabled game service and claims no deployment readiness.
- Decisions: none (contains no owner decision or ruling; it cites "the bus specification" and Appendix B as sources not in this group).

### mini_mmo/Amann_Mini_MMO_V1/docs/GRAPHICS_PASS_GAS_AND_GPU_FX.md
- Date: none (no date in file; sits in the Amann Assault two-workers perf monitor fix build line)
- Kind: notes
- Summary: Visual-only GPU and gas-veil graphics pass (projectile GPU renderer, engine wash, gas veil at 16% default opacity, graphics control panel) with controls, install steps and verification limits.
- Authority for: none
- Status hint: historical/experimental (describes an experimental pass; says the real GLSL path still needs Windows validation).
- Decisions:
  - Line 4: "The LEGO-style modular ship silhouettes are retained" (scope statement, not stated as an owner ruling).
  - Line 6: Mine-layer ship, attachment-rule dataset, orbital/descent minigame and orbital HUD concepts are NOT implemented in this pass (scope, not a decision).
  - Line 12: Gas opacity default 16% (adjustable 0-40%) (implementation default, not stated as an owner decision here).
  - Open proposals: none.

### mini_mmo/Amann_Mini_MMO_V1/docs/PERSISTENCE_R11.md
- Date: 2026-11-23
- Kind: notes
- Summary: R11 persistence integration preview: what is implemented (SQLite ownership, containers, salvage, extraction settlement), what remains, and a list of "agreed direction retained" items.
- Authority for: the "Agreed direction retained" list (lines 44-52) as recorded at R11 (2026-11-23).
- Status hint: historical (R11 preview, 2026-11-23); later R13 and R15 docs supersede the implementation state.
- Decisions:
  - Line 45 (agreed direction): always deploy from orbit.
  - Line 46 (agreed direction): energy and resupply govern survival, not an arbitrary stay timer.
  - Line 46-47 (agreed direction): forecast windows limit extraction; missing a window can mean a long wait; no permanent surface bases.
  - Line 48 (agreed direction): mandatory simulations have no rewards.
  - Line 48-49 (agreed direction): real-world tutorial contracts provide loaners; proceeds minus lost-loaner costs split per contract, never player debt.
  - Line 50 (agreed direction): cargo custody differs from contractual entitlement; tax is on returned value.
  - Line 51-52 (not requirements now): advanced interiors, boarding, communications, processor wiring, AI delegation and adaptive scrutiny are extension plans, not requirements to activate now.
  - Open proposals: none.

### mini_mmo/Amann_Mini_MMO_V1/docs/R13_ORBITAL_RESTORATION.md
- Date: 2026-11-24
- Kind: notes
- Summary: R13 change note restoring saved orbital controls (advance, align, auto-launch) after an owner-reported bug, with tests and Windows quick-start; says owner Windows acceptance is pending.
- Authority for: none
- Status hint: historical (R13 preview, 2026-11-24).
- Decisions: none (the owner-reported bug at line 6 is a bug report, not a decision).

### mini_mmo/Amann_Mini_MMO_V1/docs/R15_ROADMAP_EXECUTION.md
- Date: 2026-11-24
- Kind: notes
- Summary: R15 integration execution tracker: milestone status table (implemented, local, preview, not implemented, not verified) and next development priority.
- Authority for: the R15 implementation status as of 2026-11-24 (status, not readiness).
- Status hint: historical (2026-11-24); superseded in planning by later build docs.
- Decisions: none (line 21 "Plan later stages as separate release trains, never mark an unbuilt MMO feature done" is a working convention of the doc, not an owner ruling).

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/Master-interview.md
- Date: 2026-11-25 (interview answers 1-72), with follow-up rulings dated 2026-11-25 to 2026-11-26
- Kind: decision log
- Summary: The owner's numbered Master interview (answers 1-72, plus follow-up question sets to 76 and EGM re-review resolutions), recording shared-world, economy, radiation, window, contract and architecture decisions, with engineering proposals kept separate and marked as awaiting approval.
- Authority for: owner decisions on the shared world, Circular Drop slice, custody and mining basics, radiation effectiveness table and artificial-field rules, extraction windows and outer shell, supply contracts and single-load fee, wreck conversion (50% pool) and the 17% harmful-field value. Doc says it takes precedence over earlier review language where scope matches (line 3).
- Status hint: current for the answers it records as of 2026-11-26; partly superseded within itself (answer 57 deposit model superseded by answer 73; line 116 "very slow" emitter aiming superseded by answers 20 and 31; 16% superseded by 17% at line 360; the single-load partial-payment default superseded by the correction at line 340). Proposals and recommendations in the file are NOT decisions.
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

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/bus-review/REPORT.md
- Date: 2026-11-26 (header says "November 26, 2026")
- Kind: review/report
- Summary: Focused EGM result on the Circular Drop bus/cargo specification: six review passes ending in FAIL on residual findings, with the final corrections marked unverified and no implementation readiness claimed.
- Authority for: none (points to CIRCULAR_DROP_BUS_SPEC.md as the spec; that file is not in this group)
- Status hint: current as of 2026-11-26; its own verdict is "no clean implementation-readiness verdict yet".
- Decisions: none (the design selections it reports are review-spec choices, not owner rulings; line 44 says owner decisions and frozen review snapshots remain preserved).

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/protocol/agents/implementation_readiness.md
- Date: none
- Kind: other
- Summary: Persona and standards file for the EGM implementation-readiness reviewer (read-only Goldfish role with review and brainstorm modes and output format).
- Authority for: none
- Status hint: source material (reviewer persona prompt, not a project decision).
- Decisions: none.

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/protocol/docs/codex.md
- Date: none
- Kind: readme
- Summary: Installation and usage notes for running the Elephant-Goldfish Model review plugin in Codex and ChatGPT (fresh-context reviewer rules, artifact directory and verification).
- Authority for: none
- Status hint: source material (third-party tool guidance, not a project decision).
- Decisions: none.

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/stage9-readiness.md
- Date: none (Stage 9 review; references docs/HANDOFF.md and the 2026-11-26 EGM review; no date line in file)
- Kind: review/report
- Summary: Stage 9 implementation-readiness review of the handoff sequence (lines 118-130): FAIL with four Major findings (file boundaries and checkpoints, lifecycle ordering, durable economic protocols, undefined radiation/window minimum).
- Authority for: none
- Status hint: current for its scope (review of HANDOFF.md section; the reviewed handoff is not in this group).
- Decisions:
  - Line 27: states that HANDOFF.md lines 45, 48 and 68 already settle physical unloading, independent departure states and whole-planet/window pause; "those decisions should not be reopened" (reviewer's reading of settled owner decisions, referenced from HANDOFF).
  - Line 67: no finding requests renewed approval for the settled 50% wreck conversion, 17% harmful effectiveness, whole-planet pause, independent extraction, or the distinction between menu access and personal departure (reviewer's statement that these are settled).
  - Open proposals: none in this file as owner items; the four Major findings are open review corrections (not owner decisions).

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/zoom_out_report.md
- Date: none (Stage 5 zoom-out; references the 2026-11-26 EGM review; no date line)
- Kind: review/report
- Summary: Stage 5 zoom-out (Inventive Catalyst) review of HANDOFF.md: no Blocker; one Major (define the slice's "approved minimum radiation/window") and one Nit (identify reusable ledger primitive and its incompatible wrapper).
- Authority for: none
- Status hint: current for its scope; the reviewed HANDOFF.md is not in this group.
- Decisions:
  - Line 60: the approved planet-wide authoritative/weather pause is a stated consistency policy (owner-approved, referenced); settlement-only outages may delay payouts while unrelated combat continues (owner answers 57-61 in the Master interview, referenced).
  - Line 11-12 (cited owner rules via review, not decided here): same-native-radiation starts, reaching orbit before window closes rather than starting ascent, manual return on a missed window (cites Master-interview-v15.md lines 191, 158, 211-214; owner record not in this group).
  - Open proposals: Z5-1 minimum-slice list and Z5-2 reuse map are recommended corrections, not decisions.

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/extraction-integration/REPORT.md
- Date: 2026-11-27
- Kind: review/report
- Summary: Checkpoint report for the local Circular Drop docking, extraction and orbital settlement extension (85 circular tests passed on Linux with NATS 2.11.8), with fixes to two review findings and remaining open items.
- Authority for: none (references CIRCULAR_EXTRACTION_CONTRACT.md for test values)
- Status hint: current as of 2026-11-27 as a local test extension; explicitly not a production clearance.
- Decisions: none (no owner ruling stated in the file; the 12-second ascent is described as a test abstraction, not an owner decision).

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/mining-integration/lobby-tests.txt
- Date: none
- Kind: transcript/source
- Summary: Test output for the HTTP lobby to R15 simulation at 1, 3, 4 and 8 pilots (4 of 4 passed).
- Authority for: none
- Status hint: historical (test log without date).
- Decisions: none.

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/critic_report.md
- Date: none (Stage 7 fresh critic review; references Target.md and Integration-plan of the Nov 25-26 review set; no date line)
- Kind: review/report
- Summary: Stage 7 critic review revising the current integration contract: structural conflation of durable sortie state with the playable bus authority, cross-owner commit protocol for concurrent grants, contract entitlement gaps, stale acceptance rows, and over-stated owner questioning.
- Authority for: none
- Status hint: current for its scope (review of an integration proposal; references files not in this group).
- Decisions:
  - Line 39: mining's initial primitive is settled (cites Target line 372); milestone choice and architectural delegation are explicit (lines 47 and 15); market access, personal departure and readiness are deliberately distinct (lines 25, 370, 380); gimbal rates delegated (line 189); Weather pause scope is settled (line 193). These are cited owner settlements in the referenced Target doc.
  - Line 41 (reviewer recommendation, NOT an owner decision): publish a current decision projection; do not ask again whether departure grants readiness or market access.
  - Open proposals: owner policy still needed for genuine-attempt eligibility, unresolved commercial terms, and preservation of open composition cases (line 25 and 43).

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/prior/Coverage.md
- Date: none
- Kind: other
- Summary: Access snapshot for the review source set (180 release-level records; hash verification counts; three historical code files opened at a pinned revision).
- Authority for: none
- Status hint: historical (access snapshot of the review archive).
- Decisions: none.

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/prior/Goldfish-game.md
- Date: none (Circular Drop review; references the 2026-11-26 EGM plan and R13 bible; no date line)
- Kind: review/report
- Summary: Independent review of the Circular Drop gameplay integration plan, listing seven findings (GAME-01 to GAME-07: per-ship extraction, custody of first material credit, mounted-part identity, common arrival and release timing, control under overlays, renderer comparison, descent acceptance) with proposed closure tests.
- Authority for: none
- Status hint: current for its scope as a proposed review; closure tests are proposals.
- Decisions: none (the findings cite owner bible sections but do not record new owner rulings in this file; GAME-07 says normal descent needs its own owner-reviewed sequence, an open proposal).

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/prior/Review-plan.md
- Date: 2026-11-25
- Kind: notes
- Summary: Amendment to the review plan: five steps for cataloguing sources, reconciling decisions by provenance, tracing the original launcher, comparing experiments, and challenging the integration proposal, ending at planning.
- Authority for: the review procedure for the November 25 EGM review (process rules, not game decisions)
- Status hint: historical (plan for the 2026-11-25 review).
- Decisions: none. (Line 2-3 mention the owner's November 25 Updated EGM Master Handoff as governing the review; that document is not in this group.)

### mini_mmo/Amann_Mini_MMO_V1/prototypes/02-combat/README.md
- Date: none (build-order step 2; later features reference build 66-era steps; no date line)
- Kind: readme
- Summary: Readme for the 02 combat prototype: controls, camera, title/garage/sound, carrier and beat modes, optional NATS run, LAN play, implemented combat rules, the neglect gate result and deferred items.
- Authority for: none (the prototype's own behaviour notes; not a design authority)
- Status hint: historical for the prototype; the file itself lists later steps as "Not yet" or deferred.
- Decisions: none (the rules described are the prototype's implementation; "Deferred (flagged, not decided)" lines 205-208 are open items, e.g. per-class dodge specials "an open fork").

### mini_mmo/Amann_Mini_MMO_V1/prototypes/02-combat/READ_FIRST_ARCHITECTURE.md
- Date: none (refers to build 66 and docs dated 2026-12-10)
- Kind: readme
- Summary: Short pointer saying this code is the old (build 66) layout and naming the target-design docs to read first, with known gaps in the code.
- Authority for: none (it points to CORE_RULES.md as the frozen rules source)
- Status hint: current as a pointer; it describes build 66 code.
- Decisions:
  - Line 3: references docs/CORE_RULES.md frozen rules (one conductor; workers and coordinator keep only their MassDrift jobs; every new feature is a new service; nothing hard-coded) (frozen owner rules as cited by the pointer; the rule text is in CORE_RULES.md, not in this group).

### mini_mmo/Amann_Mini_MMO_V1/prototypes/04-fields/README.md
- Date: none
- Kind: readme
- Summary: Readme for the radiation-fields prototype (two touching fields, wheel of four types, drain rules, seam behaviour, gate result).
- Authority for: none
- Status hint: historical prototype readme; it describes a headless-tested isolation step, with its own "not here yet" list.
- Decisions: none.

### mini_mmo/Amann_Mini_MMO_V1/prototypes/08-weather/README.md
- Date: none
- Kind: readme
- Summary: Readme for the radiation weather prototype: zones on the message bus with effects off, layers (global, regional, local), keyframes, collisions, verified properties, and the need for the v12 spec.
- Authority for: none
- Status hint: historical prototype readme; line 48 says the v12 spec is still needed and was not invented.
- Decisions: none (line 48-52 lists the ten named pair-events and gas weight as still needing the v12 spec, an open item).

### prototypes/09-command/README.md
- Date: none
- Kind: readme
- Summary: Readme for the 09 command prototype: three hireable AI groups taking point-targeted, TTL-limited orders, with a PROVISIONAL model and a gate result on whether commanding still feels like juggling.
- Authority for: none
- Status hint: historical prototype; the model is marked PROVISIONAL (line 12).
- Decisions: none (line 12 says "PROVISIONAL - review this, it's a design call"; this is an author-marked open design call, not an owner ruling).

### mini_mmo/research/massdrift_transcripts/MASSDRIFT_BIBLE_GROK_2026-12-09.txt
- Date: 2026-12-09 (fetched; the source page is dated by its fetch date in the first line)
- Kind: transcript/source
- Summary: AI-written secondary "MassDrift Game Bible" (Grok, rendered web text) summarising MassDrift's videos and site (vision, combat, two-phase tick, NATS, wire format, test history, open questions) plus a suggested build order; it says the transcripts win on conflict.
- Authority for: none (secondary source; the owner's transcripts are the primary reference per the file's own header)
- Status hint: source material (secondary; contains its author's own recommendations in section 10, which are not owner decisions and are labelled as such).
- Decisions: none (no owner decision is recorded; section 10 "Our build" is labelled as suggestions and not started, line 680).


## Coverage
- docs/BACKLOG_SWEEP_2026-12-10.md: read in full
- docs/BUILD_ORDER_2026-12-11.md: read in full
- docs/EGM_NOW_VS_TARGET_2026-12-10.md: read in full
- docs/HANDOFF.md: read in full
- docs/NEXT_PHASE_REVIEW_TARGET_2026-11-29.md: read in full
- docs/SWEEP2_MERGED_2026-12-10.md: read in full
- docs/egm_review_stations_2026-12-07/intermediate_zoom_out_report.md: read in full
- docs/sweep/part_E.md: read in full
- docs/sweep2/part_J.md: read in full (three chunked reads: lines 1-250, 251-500, 501-750 of 750)
- mini_mmo/Amann_Mini_MMO_V1/docs/CIRCULAR_DROP_HARNESS_CONTRACT.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/GRAPHICS_PASS_GAS_AND_GPU_FX.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/PERSISTENCE_R11.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/R13_ORBITAL_RESTORATION.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/R15_ROADMAP_EXECUTION.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/Master-interview.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/bus-review/REPORT.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/protocol/agents/implementation_readiness.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/protocol/docs/codex.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/stage9-readiness.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/zoom_out_report.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/extraction-integration/REPORT.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/mining-integration/lobby-tests.txt: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/critic_report.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/prior/Coverage.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/prior/Goldfish-game.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/prior/Review-plan.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/prototypes/02-combat/README.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/prototypes/02-combat/READ_FIRST_ARCHITECTURE.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/prototypes/04-fields/README.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/prototypes/08-weather/README.md: read in full
- mini_mmo/research/massdrift_transcripts/MASSDRIFT_BIBLE_GROK_2026-12-09.txt: read in full (three chunked reads: lines 1-280, 281-570, 571-831)
- prototypes/09-command/README.md: read in full
