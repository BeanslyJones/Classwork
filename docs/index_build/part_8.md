# Index part 8 (owner decisions and document metadata)

### docs/BACKLOG_SWEEP_MERGED_2026-12-10.md
- Date: 2026-12-10
- Kind: review/report
- Summary: Merged backlog sweep of five reviewer tables, listing dropped items, genuinely missing to-do items, and conflicts for the owner to settle; "DONE" claims are unchecked against code.
- Authority for: none (a sweep of other docs; it is a to-do input, not a source of truth)
- Status hint: current (dated 2026-12-10); it replaces the first-pass BACKLOG_SWEEP_2026-12-10.md. Several conflicts are marked resolved in-line.
- Decisions:
  - Early-warning levels and drain re-approved by the owner 2026-12-10 (WO 13c): planned with spares (line 16, date 2026-12-10).
  - Money exists and is tracked from the start; trading happens off-map (WO 13b), resolving the orbit-servicing-credits conflict (line 76, resolved).
  - Every owner can zoom in and see their own ship's modules and damage; to verify in code (line 77, resolved WO 13c).
  - AI modules can man stations, run as an AI service (line 78, resolved WO 13c).
  - Conductor reassigns shards: yes; collision on hold pending fighters vs dropship test (line 82, answered questions).
  - Never delete the owner's old database (memory rule) (line 36).
  - Save changes need a migration plan, never a silent reset (line 37; listed as a missing requirement).
  - Small 5-10 pilot shards superseded by copying MassDrift's shard size (WO 13) (line 19; recorded as superseded in the doc).
  - Two-phase prepare/commit, separate map keeper, etc. dropped as drift removed by Stage 8 (line 15; doc's own classification).
  - Fleet doctrine radiation wheel superseded by planetary plan (own 100%, neighbours -33%, opposite -66%); "owner to confirm" (line 21). Not yet an approved decision.
- Open proposals: Radiation wheel numbers, doctrine vs planetary plan (line 81, owner to settle); cloning stations hull class (line 79, owner question); component-driven rates build 13 vs 15 (line 80, owner question).

### docs/LATER_NOTES_2026-11-29.md
- Date: 2026-11-29
- Kind: notes
- Summary: Parked notes for after build 8 covering new GUI and orbital menu previews, weather interpolation, and decided servicing rules, with a build-10 status update.
- Authority for: surface and orbit servicing rules (repair, recharge, credits) as written in this note; integration notes for the two UI previews.
- Status hint: partly superseded; the "Update (build 10)" section says both UIs are now in the game, and still-to-connect items are listed there.
- Decisions:
  - Owner asked on 2026-11-29 to write these notes down and finish the current build first (line 3, date 2026-11-29).
  - Demo numbers in previews differ from the game; real values are Rook hold 60, dropship 240, station 1000 (line 10, decided 2026-11-29).
  - On the surface, repair needs only materials (matching crystals from dropship inventory); recharge needs energy from dropship batteries; no credits on the surface (line 20, decided, build in garage phase).
  - In orbit, servicing is better and credits can speed it up (line 21, decided, build in garage phase).
  - Weather interpolation is a client renderer change only; it must not change simulation weather samples or anything saved (line 17; the note says "Do this", not explicitly tagged as owner-approved).
- Open proposals: none explicit beyond the still-to-connect list in the build 10 update (line 25).

### docs/MASSDRIFT_BIBLE_COMPARISON_2026-12-09.md
- Date: 2026-12-09
- Kind: review/report
- Summary: Compares the MassDrift "bible" (a secondary Grok write-up) with the primary transcript reference and with our build 66 and roadmap, listing new unverified claims and roadmap changes.
- Authority for: the classification of MassDrift-bible claims as verified, conflicting, or unverified against the transcript reference (the transcripts are primary per this doc).
- Status hint: current (dated 2026-12-09); it is an analysis and not an owner decision record.
- Decisions:
  - Shard size: "Small cells (5-10 pilots); count and size are settings" marked "Different (owner approved)" (line 40).
  - Persistence and ledger: "Owner sign-off first" before the ledger design proceeds (line 50; an owner gate, not a decision).
  - Drop `gravity` placement as drift (line 41, recommended action).
- Open proposals: Ledger candidate Postgres with periodic flush, pending owner sign-off (lines 68, 83); do not adopt `mod 72` shard rule (line 78, recommended); tick length 75 ms vs 400 ms to be justified in step 3 brief (line 76, recommended).

### docs/SETTINGS_INVENTORY_2026-12-11.md
- Date: 2026-12-11
- Kind: review/report
- Summary: Read-only draft inventory of about 520 hard-coded numbers in the game code, each with file:line, current value, suggested setting name and default, plus lists of conflicting duplicates and coverage gaps.
- Authority for: the list of hard-coded numeric values found in the game code on 2026-12-11 and the duplicate or conflicting values (as a draft inventory; values are re-checked only where tagged [V]).
- Status hint: current (dated 2026-12-11), but a draft; several rows are marked for retirement or deletion by earlier review parts (part K to O), and line references may drift.
- Decisions: none. The doc records no owner ruling. Its recommendations ("decide one canonical set", "decide the behaviour" for the dormant tier, "retire" the older weather models) are proposals for the owner, not approved decisions.
- Open proposals: which value wins for the duplicated tunables across 02-combat, 05-extraction and 01-juggle sim.js (duplicates section, "Decide one canonical set"); reduced and dormant tier timing (sim.js:1346 vs tooltip at sim.js:104, "decide the behaviour"); planet LEAD 1 vs 2 and the planet clock unit (msPerStep); retire the geo planet clock and older blob sky models (part O, not yet approved in this doc).

### docs/STATIONS_IN_BATTLE_DESIGN_2026-12-07.md
- Date: 2026-12-07 (build 53 and build 55 additions; section 10 status 2026-12-11)
- Kind: design
- Summary: Design for how crew stations and AI automation change battle (per-role quality, size tiers, crew claims, skills, access policy), with the owner's answers, the boarding direction, and the 2026-12-11 supersession of the Phase 1 boarding placement.
- Authority for: station and crew claim rules, crew access policy values (grant, team, invite), the one-station-per-player rule, the skills-by-command rule (7a), and the boarding phase order and HARD RULE (10.1, 10.2) as owner-decided.
- Status hint: partly superseded. Section 10 header says Phase 1 (boarding in the ship's battle worker), the main-world boarding commit and the SQLite journal are replaced as of 2026-12-11 (build order step 1; see CORE_RULES.md rules 3-4). Section 7 skill timer (+16 XP every 16 ticks) is replaced by 7a, but the code had not yet changed (line 256).
- Decisions:
  - Carrier counts as large; tiers come from data (`core-scales` tiers medium 0.5, large 1.4); dropship (0.98) and hauler (0.73) stay medium (line 98, owner answer, 2026-12-07, build 53).
  - Crew access policy per ship `sim.sortie.crewPolicy`: `grant` (default, owner grants stations), `team` (any teammate may take a free station), `invite` (invited players take free stations) (lines 99-102, build 53, 2026-12-07).
  - Skills are earned by use in build 53 with levels from `core-types6` defaults (line 106); superseded by the 7a skills rule below.
  - A damaged station cannot be taken; taking another station releases the first (line 103, build 53).
  - Ship death clears that ship's claims (line 105, build 53).
  - One station per player across the whole battle; taking a station on another server section first leaves the old one (line 117, owner rule, build 55).
  - A damaged station keeps its crew, who can leave any time; they leave only when they die or the station is destroyed (lines 118-121, owner rule, build 55).
  - HARD RULE: everything is modular and scalable; no code may hardcode the worker count or where a system runs; placement is configuration (line 134, owner decision, 10.1).
  - Phase order: Phase 1 boarding inside the ship's own battle worker; Phase 2 boarding in its own world only when measurements show the need (lines 139-145, owner-approved order, 2026-12-07). Phase 1 later superseded (see status).
  - Owner wants walkabout and crew control; a formula-only boarding was rejected (line 149, owner decision, 2026-12-07).
  - Warm-up before boarding: warm when a troop ship comes within distance X; prep when the board command is issued; release on move-back, timeout or refusal; warm state never changes the result (lines 187-211, owner, 2026-12-07).
  - Skills rule (7a): skills last one mission; earned only from commands accepted at the station (for example a gunner's fire order), not from holding a station; per-role cap per minute (lines 251-255, owner, 2026-12-07; replaces the build 53 timer when skills are next changed).
- Open proposals: whether the old per-tick skill timer code is changed (line 256, "has not been changed yet"); hacking enemy stations (section 8, design only, waits for boarding; no owner label); distant skirmishes as own worlds (line 245, no design).

### docs/WEATHER_IN_THE_MMO_PLAN_2026-12-03.md
- Date: 2026-12-03 (decisions); build 22, 24 and 25 status entries follow
- Kind: design
- Summary: Plan to bring the sky simulation, storms, crystal rain and planetary rotation/Coriolis into the durable MMO, recording the owner's decisions on crystal types, storm triggers, drops and features.
- Authority for: owner decisions on weather-generated crystals (four types, high-strength-only storms, both gases drop, opposite seams storm, shelved pockets, rotation and Coriolis as wanted features).
- Status hint: partly superseded. Plan step 1 ("workers step the sky") is replaced as of 2026-12-11 (weather is its own scalable service; workers only receive change packets). The "Victor's crystal" decision is replaced by the "Drops decision" of the same date.
- Decisions:
  - Four crystal types, one per radiation (line 32, owner, 2026-12-03).
  - Victor's crystal (each neighbour seam rains the winner's colour; opposite seams make nothing): superseded by the Drops decision (lines 33, 53).
  - Natural and wreck crystals stay untyped for now; only rain crystals carry a colour (line 34, owner, earlier).
  - Crystals form only during a high-strength event, not whenever a seam exists (lines 36-38, owner, 2026-12-03).
  - Drops decision: both gases drop crystals of their own colour when any seam's storm breaks; opposite seams storm too (all six pairs); the owner wants handles for count, thresholds, and sky rotation so storms keep happening (lines 51-53, owner, 2026-12-03).
  - Absorbed pockets dropping crystals: shelved by the owner (lines 63-65, 2026-12-03).
  - Planetary rotation (spin, differential, bands handles) requested and built; the weather should turn with the planet, rotating right to left (lines 67-73, owner, 2026-12-03 and build 24).
  - Coriolis effect requested by the owner and built (line 75-77, build 25).
- Open proposals: whether each colour rains equally often or rarity follows the sky (line 49, open question); charge-and-break rule options (lines 47-48, "options also on the table"; the rule was built in `shared/wx/storms.js`, so approval is implied but not explicitly recorded); "Natural crystal formation" and effects on ships come last (line 21, not yet decided).

### docs/code_review/part_K.md
- Date: 2026-12-11
- Kind: review/report
- Summary: Code reuse review of the simulation and worker files (sim.js, worker-runtime, clock-worker, runtime-host and related), giving KEEP/MOVE/REWRITE/DROP verdicts, hard-coded number tables, and claims checked against the code.
- Authority for: the verdicts on sim.js and worker files as judged against CORE_RULES.md rules 3, 4, 8, 10, 12, 14 (as cited); the list of latent bugs at sim.js:1270 and 1302.
- Status hint: current (dated 2026-12-11, read-only review); its verdicts assume the design of 2026-12-10/11 and must be re-checked after build order step 1 changes.
- Decisions:
  - None stated as an owner decision. Rules cited from CORE_RULES.md are referenced as the test (rule 3, 4, 5, 6, 12, 13, 14, 15 as cited in lines 10, 32, 34, 37, 51, 71, 139 of the related tables). Rule 6 (inputs come from the inputs store, not a conductor pending queue) is cited at line 32; rule 14 (no hard-coding; content from data) at lines 19, 71, 198.
- Open proposals: whether the lock mini-game stays in the worker (line 201a, to raise with the owner); whether the sim stays single-plane or planes become a worker field (line 201b); single energy pool vs glossary damage shield, crystal shield and reactor model, which "needs an owner decision" (line 201c); part damage from garage parts instead of class-row weak points (line 201d); whether the beat mode is dropped (line 23 "DROP", not in design, reviewer's view).

### docs/code_review/part_N.md
- Date: 2026-12-11
- Kind: review/report
- Summary: Read-only review of the browser client in 02-combat (combat.html, renderers, orbit pages, lobby and sim-in-browser), with KEEP/MOVE/REWRITE verdicts, hard-coded number tables and built-claim checks.
- Authority for: the client-side verdicts and the list of authority leaks (client sends tune, restart, speed, pause, ai) and window-maths duplication, as of 2026-12-11.
- Status hint: current (dated 2026-12-11); a review, not a decision record. Its "Items for the owner" are open.
- Decisions:
  - Review tests (R-A client only draws what the server sends; R-B content from data libraries; R-C nothing hard-coded, rule 14; R-D 60 fps first) are stated as the test used (line 6). These are the reviewer's rule set, referring to CORE_RULES.md and the design; not new owner rulings.
  - Cites WORK_ORDER 13i as the design: "open roster, no closed Circular Drop lobby" (line 110). Cited design rule, not a new decision here.
  - Cites rule 16 (performance) at line 178 and the design 13i flow (contract focus, ETA, click landing, camera through gateway) as not started (line 263).
- Open proposals (awaiting the owner, listed in the doc as "Items for the owner"):
  - Decide whether `?classic`, `?oldhud`, `?oldmenu` stay (line 262).
  - Money unit shown is "credits" / "CR"; the rundown unit is the Amann (line 264).
  - Server tick in the client sim is 30 Hz while the design says 75 ms (line 265), to be confirmed.
  - Delete list (beat, fleet battle, carrier build, tutorial, title and garage, R13/R14/R15 pages, old HUD and menu) is a recommendation (line 258), not an approved decision.

### mini_mmo/Amann_Mini_MMO_V1/assets/components/CHANGELOG.md
- Date: none (version label V2 only)
- Kind: changelog
- Summary: Six-line changelog for the component art V2 pack (rebuilt equipment graphics, directional infrastructure assets, rotation and connection metadata).
- Authority for: none
- Status hint: current (the only version entry)
- Decisions: none. States "no game mechanics or balance changes" as a scope note (line 6), not an owner ruling.
- Open proposals: none

### mini_mmo/Amann_Mini_MMO_V1/docs/PERFORMANCE_HISTORY.md
- Date: 2026-11-22
- Kind: notes
- Summary: Describes the `/perf-history.html` diagnostic added to investigate the owner's report of about 20 FPS at 1,000 ships with weather on, with its sampling, export and qualifications.
- Authority for: how the performance-history diagnostic works and its stated limits (no NATS messages, no game-logic changes).
- Status hint: historical (dated 2026-11-22; the diagnostic's later use is described in TWO_WORKER_GAME_AND_AI_TOGGLE.md)
- Decisions: none. The owner's observation (about 20 FPS at wide zoom with weather, 30s without) is context for the diagnostic, not a ruling. Design choice "no telemetry uploaded automatically" (line 10) is stated by the author, not labelled as an owner decision.
- Open proposals: none

### mini_mmo/Amann_Mini_MMO_V1/docs/R13_ROADMAP_EXECUTION.md
- Date: 2026-11-24
- Kind: decision log
- Summary: R13 milestone tracker (M0-M9) with implementation state and acceptance gates, the contracts for the next coding cycle, and the owner-approved direction for the target game.
- Authority for: the milestone status table (M0 to M9) as of 2026-11-24 and the owner-approved direction (8,000 players, 75 ms initial tick, massive capital beams and destruction, voluntary fractal command, no descent minigame).
- Status hint: historical or partly superseded (dated 2026-11-24; later docs such as the 2026-12 work orders and build-order step 1 supersede some milestones). It names MASSDRIFT-style two-phase simulation as the principle.
- Decisions:
  - Owner-approved direction: 8,000 players as the eventual simultaneous target (line 29, date 2026-11-24).
  - Owner-approved direction: 75 ms initial tick target, subject to benchmarking (line 29).
  - Owner-approved direction: massive capital beams and destruction (line 29).
  - Owner-approved direction: voluntary fractal command (line 29).
  - Owner-approved direction: no descent minigame; seamless flight eventually (line 29).
  - R13 only fixes the current blocker, without pretending the future flight model exists (line 29, stated approach).
  - Principle: keep the MassDrift-style two-phase simulation, NATS private fabric and R12 GPU renderer; never treat a documented feature as implemented without tests (lines 5, 7; principle, not labelled owner).
- Open proposals: none explicit

### mini_mmo/Amann_Mini_MMO_V1/docs/SHARDING_EXPERIMENT.md
- Date: 2026-11-22
- Kind: notes
- Summary: Describes the NATS worker sharding benchmark (one versus two shard workers), its limitations (not a correct multi-shard simulation), and the engineering decision to leave the working game unchanged until correctness tests pass.
- Authority for: the statement that the 2026-11-22 benchmark is not evidence of multiplayer correctness, and the engineering decision on keeping the working game unchanged.
- Status hint: historical (dated 2026-11-22; superseded in practice by the experimental two-worker path in TWO_WORKER_GAME_AND_AI_TOGGLE.md and later architecture work)
- Decisions:
  - Engineering decision (author, not labelled owner): keep the existing start-distributed.bat, sim worker, gateway and weather worker unchanged; shipping broken cross-shard hits would be a regression (line 21).
  - "Do not change the working MMO or claim full combat sharding until correctness tests pass" (line 4, stated purpose).
- Open proposals: next milestone is shard ownership plus read-only global frames, cross-worker hit claims and tests, then optional live SHARDS=2 mode (line 21).

### mini_mmo/Amann_Mini_MMO_V1/docs/TWO_WORKER_GAME_AND_AI_TOGGLE.md
- Date: none in the doc (references build of the two-worker path; monitor repair section undated)
- Kind: notes
- Summary: Explains the Windows launch choices, the Ship AI toggle (default OFF) and the experimental two-worker same-world path, with its restrictions and smoke checks.
- Authority for: the Ship AI toggle default (OFF) and what it disables, and the stated restrictions of the experimental two-worker path.
- Status hint: partly superseded (the two-worker path and performance monitor were later reworked under the build-order plan; the doc itself is experimental-only)
- Decisions:
  - Ship AI defaults to OFF; the toggle changes the server Sim and propagates to screens; with AI off, automated steering, auto-gunnery and auto missile firing are disabled (lines 4-5; stated default, author-recorded).
  - Experimental two-worker path is not for public servers; do not deploy (line 12, stated restriction).
  - 75 ms conductor cadence by default (13.3 Hz) with 30 Hz sim dt; do not claim 30 Hz smoothness (line 9, stated).
- Open proposals: none; the doc lists the two-worker restrictions as open (lines 8-14).

### mini_mmo/Amann_Mini_MMO_V1/docs/SHIP_COMPONENT_BIBLE_V0_2026-11-29.md
- Date: 2026-11-29
- Kind: design
- Summary: Version 0 of the ship construction and component bible (data-driven parts, open-ended rarity and size scales, interactions as data, corridors, hangars, hidden interiors and internal damage), with values marked as placeholders and build updates 15 and 16.
- Authority for: the owner's principles for component data (section 1), the open-ended scales (section 3), and the rule that only the captain sees a ship's interior (section 8).
- Status hint: partly superseded; sections 12-13 record later builds (15 and 16) that wire parts into charging and repair. Section 8 notes internal damage is not built.
- Decisions:
  - Nothing that playtesting may change is hard-coded; rarity levels, size classes, grid sizes, stats, rules and limits are data in packs (section 1 item 1, "owner's rules").
  - Always open-ended: any scale can gain levels; any rule can be added, patched, disabled or removed by a later pack; no entry has a maximum (section 1 item 2).
  - Later packs override earlier ones; file names set the order (section 1 item 3).
  - Pros, cons and interactions are editable data (section 1 item 4).
  - The interior of a ship is private to its captain; the server resolves damage inside (section 1 item 5; section 8 "Rule: only the captain sees a ship's interior layout").
  - Ship size: each class about 5 times the area of the one below; owner said 4 to 6 times; validator warns outside 4 to 6 (section 3, line 28, owner).
  - Rarity starts Common 0 to Legendary 4 with any real-number rank allowed (section 3, colours from the art pack).
  - Rules built in the game: launching needs doors open; charging needs them closed (section 7, line 90, built).
  - Build 15: charging is component-driven through recharge bays; nothing caps the numbers (section 12, line 109, built).
  - Build 16: parts installed in a carrier's hold change its layout; interiors are private; the gateway keeps layouts out of the shared snapshot (section 13, line 112, built).
- Open proposals: whether a component bigger than its hull class is allowed (section 11, line 106, open); exact adjacency formulas, rarity distribution, power routing, heat and coolant, and pipe flow rates are placeholders, not decided (section 11, lines 102-105); rotating parts in the UI and installing into Rooks' own layouts still open (line 112).

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/conductor-integration/adapter-audit.md
- Date: 2026-11-26
- Kind: review/report
- Summary: Independent adapter audit of the conductor integration, with three findings (P1 reply validation, P1 hostile-worker trust, P2 pre-world cargo recovery), parent disposition, and the re-audit.
- Authority for: the status of the three audit findings as of 2026-11-26 (two fixed or partly fixed; hostile-process trust model remains an open production security gate).
- Status hint: historical (dated 2026-11-26; the hostile-worker gate is still described as open in the doc)
- Decisions: none (reviewer and parent findings; no owner ruling). The doc states no production readiness or performance parity is asserted (line 43).
- Open proposals: the hostile-process finding remains open; shared conductor bearer credential, unsigned replies and same-user filesystem access remain (lines 30, 43).

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/conductor-integration/tests.txt
- Date: none
- Kind: transcript/source
- Summary: Captured output of 48 passing conductor-integration tests (names and durations), with no failures.
- Authority for: none
- Status hint: historical (test log snapshot, undated)
- Decisions: none
- Open proposals: none

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/protocol/agents/inventive_catalyst.md
- Date: none
- Kind: other
- Summary: Agent persona prompt (TRIZ-based inventive catalyst reviewer) with its mandates, pattern catalogue and output format.
- Authority for: none (an agent instruction file, not a project decision)
- Status hint: source material
- Decisions: none
- Open proposals: none

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/protocol/resources/document_standards/heilmeier-standard.md
- Date: none
- Kind: other
- Summary: Quality standard for project proposals based on the Heilmeier Catechism (objectives, state of the art, new approach, impact, risks, cost, timeline, metrics).
- Authority for: the proposal quality bar used by the EGM review process (the standard the doc defines).
- Status hint: current (standard document; no date)
- Decisions: none stated as an owner ruling. The standard defines the bar for project proposals (core principle, lines 6-11), not an owner decision.
- Open proposals: none

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/stage9-style.md
- Date: none
- Kind: review/report
- Summary: Style review of a handoff document's acceptance wording, giving two Nit findings (SY9-1 and SY9-2) with suggested rewording.
- Authority for: none
- Status hint: historical (stage 9 review of HANDOFF.md lines 118-130)
- Decisions: none
- Open proposals: calibrate two acceptance and release wordings in docs/HANDOFF.md (lines 9-29, reviewer recommendations, not approved)

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/deployment-integration/sim-tests.txt
- Date: none
- Kind: transcript/source
- Summary: Captured output of the combat simulation test suite (determinism, targeting, turrets, weak points, battery, carrier mode, beat mode, dodge, soak), all reported PASS.
- Authority for: none
- Status hint: historical (test log snapshot; includes beat mode, which the 2026-12-11 review lists as not in design)
- Decisions: none (test names describe behaviour; they are not owner rulings)
- Open proposals: none

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/harness-review/contract-verification.md
- Date: none
- Kind: review/report
- Summary: Bounded independent check of four residual contracts in the circular drop harness; the two Major issues are reported resolved for the isolated harness only.
- Authority for: the clearance scope of the isolated harness contract (ALLOCATED to ABORT, contiguous event prefix, fragment bounds, BUSY behaviour); it excludes full Phase B and production readiness.
- Status hint: current for its scope (undated); it explicitly does not cover production readiness.
- Decisions:
  - User authorized verification and isolated harness implementation (line 3; owner authorization for this bounded check).
- Open proposals: none; production readiness and full Phase B are not cleared (line 9).

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/mining-integration/server-tests.txt
- Date: none
- Kind: transcript/source
- Summary: Captured output of the LAN server test run (serving, seats, grabs, game speed, mode changes, weather keyframes, bus and interest filtering), all reported PASS.
- Authority for: none
- Status hint: historical (test log snapshot)
- Decisions: none (test lines describe behaviour; for example "any player can switch the shared game to Destroy the Carrier" is a tested behaviour, not a recorded ruling)
- Open proposals: none

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/comprehension_report.md
- Date: none
- Kind: review/report
- Summary: Fresh-reader comprehension review of Target.md that reconstructs the current model and lists six high and medium findings, each asking for an owner decision (mining/salvage, milestone scope, artificial-field combinations, paid-attempt predicate, outage classification, departure states).
- Authority for: none (it reports that Target.md does not yet give one unambiguous contract)
- Status hint: historical or partly superseded (review of Target.md as it stood; the zoom-out and later reviews refer to the same issues)
- Decisions: none recorded as made. The reconstructed model (Circular Drop as first milestone with closed lobby; native radiation mismatch 100/67/34%; 20 minutes available / 20 minutes unavailable window; cargo becomes orbital inventory only after successful extraction) is a reading of Target.md (lines 7-13), not a new ruling in this file.
- Open proposals (owner decisions requested in this file):
  - C1: define intact-part salvage versus initial mineral mining and the single material-accounting formula (line 17, Owner decision).
  - C2: ratify the minimum milestone responsibilities after R15 validation (line 19, Owner/engineering decision).
  - C3: approve every native/core/emitter combination and numerical convention for artificial fields (line 21, Owner decision).
  - C4: approve qualifying evidence, cancellation/retry treatment and payment timing for paid attempts; define or defer multi-load contracts (line 23, Owner decision).
  - C5: distinguish settlement-only failures from unavailable active guarantees (line 25, engineering proposal and owner acceptance).
  - C6: approve transition triggers for market access, personal departure and next-drop readiness (line 27, Owner decision).

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/zoom_out_report.md
- Date: none
- Kind: review/report
- Summary: Stage 5 zoom-out review of the R15 integration against Target.md, giving seven findings (Z1-Z7) on weather and window scope, salvage, mining commit boundary, contract outage, contract lifecycle, baseline gates and fleet vocabulary.
- Authority for: none (review; it says the proposals are not adopted)
- Status hint: historical (stage 5 review; its proposals are awaiting reconciliation)
- Decisions: none recorded. It states that Review-scope.md and Milestone-proposal.md list the later milestone set as unapproved research, and that forced retreat and any human dispute staffing model remain unapproved (line 53); it keeps the later milestone list out of owner approval.
- Open proposals (for the owner or next plan, none approved):
  - Z1: publish a current slice scope row for native radiation, gateway/window validation and planet pause (line 17).
  - Z2: replace the active salvage milestone with a crystal-pool lifecycle; numerical efficiency unapproved (line 27).
  - Z3: name the live hold-capacity authority and a reservation protocol (line 37).
  - Z4: operation-specific outage table for Contracts (line 47).
  - Z5: one current contract lifecycle table (line 57).
  - Z6: separate baseline fixtures for solo-AI and four-player at original defaults (line 67).
  - Z7: separate clan, personal roster and admitted-roster identifiers (line 77).

### prototypes/10-sharding/README.md
- Date: none
- Kind: readme
- Summary: How to run the two-worker NATS conductor proof of concept, with the statement that it does not partition production sim.js and is not a load benchmark.
- Authority for: the limitations of the 10-sharding proof of concept (not production two-worker play).
- Status hint: historical or partly superseded (a standalone protocol demo; the in-game experimental path is described separately)
- Decisions: none
- Open proposals: before migrating combat, add deterministic input replay and durable event storage (line 15, stated requirement, not owner-approved).

### prototypes/04-fields/README.md
- Date: none
- Kind: readme
- Summary: Readme for the two-touching-radiation-fields isolation prototype (build order step 4), listing the implemented wheel and drain rules, the gate question, and what is not built yet.
- Authority for: the implemented field rules as verified headlessly by this prototype (wheel cinder > bloom > brine > halo > cinder; drain ordering; seam behaviour).
- Status hint: historical or partly superseded (superseded by the weather and radiation planning in later docs; step 4 of an earlier build order)
- Decisions:
  - Build order step 4 demands this isolation prototype before fields touch combat (line 3, stated requirement of the build order; not restated as a new owner ruling).
  - Rules implemented as stated: the wheel (cinder > bloom > brine > halo > cinder; opposite pairs neutral) and the drain multipliers ordered attuned < strong < neutral < weak (lines 15-16). These are the prototype's rules; the file does not attribute them to an owner ruling.
- Open proposals: whether colour changes play without being a wall, which is "yours" (the owner) to judge by feel (line 35, awaiting owner check); field damage, cone projections, seam protection visuals and weather drift are not built (lines 37-40).

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/Review-consolidated.md
- Date: 2026-11-26
- Kind: review/report
- Summary: Consolidated EGM re-review verdict (continue specification, do not adopt candidate code yet), with nine findings (R1-R9), a proposed bus and module boundary table, a Codex-to-R15 disposition, a ranked integration sequence, and the three policy questions for the owner.
- Authority for: the 2026-11-26 consolidated review findings and the candidate-code adoption gates (not a design authority; it names owner decisions still needed).
- Status hint: current for 2026-11-26 (review); later Target.md and Master-interview revisions and the 2026-12-11 build-order work may supersede parts of the sequence.
- Decisions:
  - Owner requires a planet-wide pause on relevant weather failure, pausing simulation and window clocks together and resuming from a consistent boundary (line 49, "Owner requires").
  - Full-fee, all-or-nothing rule for a genuine tracked one-load attempt is already confirmed by the owner (line 95; the review says "the full-fee/all-or-nothing rule itself is already confirmed").
  - "Your 16% choice" for artificial-field effect is an owner choice (line 97; the review asks for the full table and rounding).
  - Most contradictions are resolved by the owner's newer decisions and need editing, not another interview (line 93).
  - Lifecycle states (dropship departure, personal extraction or abandonment, market access, next-drop readiness) are separate states, clarified without reopening owner decisions (line 99; reviewer's framing).
- Open proposals (awaiting the owner):
  - Attempt entitlement: what qualifies an unsuccessful one-load attempt; when the full fee is released (line 95).
  - Mineral accounting: relation of the 50% wreck-material conversion to crystal stock and beam yield; whether intact-component recovery belongs in the initial slice (line 96).
  - Artificial fields: complete effect table and rounding, including the 16% versus literal half of 34% (line 97).
  - Gateway extraction authorizes settlement; returning to a menu or starting ascent does not (line 59, proposed architecture).
  - Supply insurance, multi-load contracts and active energy guarantees may be deferred if admission is explicitly deferred (line 99, recommendation).

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/prior/Decision-registry.md
- Date: 25 November 2026 as written at line 44 (rulings in the body are dated 23, 24 and 25 Nov; the year is as the doc writes it)
- Kind: decision log
- Summary: Registry of owner rulings from the 25 November review (world persistence, abandonment, mining, salvage, fleet building, Circular Drop, contracts), the governing decisions recovered from the DECISIONS.md library copy (sections 1-31), and a reconciliation of conflicting review flags.
- Authority for: the owner rulings listed below as recorded in this registry; the reconciliation rule that current explicit owner direction governs its scope and a newer filename alone does not establish authority (line 103).
- Status hint: partly superseded. The doc itself says the original DECISIONS.md is historical and the current use or limit is in the third column; several rulings are superseded (for example the component-per-threshold mining proposal, the universal salvage rule, DEC #18 supersedes stalling). Later owner rulings are in Master-interview.md.
- Decisions:
  - World persistence (Nov 25): a drop at a new location meets new crystals; returning restores the crystals left there, including wreck crystals; live-world assets persist; standalone modes keep test assets isolated; only successful upper-atmosphere extraction transfers into orbit; if Contracts or Inventory is offline, surface combat continues and affected payouts wait (lines 7).
  - Ruling 1: after dropship departure the player may abandon remaining ships and return to orbit; another player can pick them up before abandonment; abandonment self-destructs the ships; the player may self-destruct at any time; once the player leaves the surface they cannot return to that sortie; market access opens at dropship departure (line 16).
  - Ruling 2: an unpowered surface ship crashes into the planet and crystallizes; this is distinct from an unattended powered ship drifting (line 17).
  - Ruling 3: initial mining yields minerals; cone drains crystal health most strongly at its centre; wrecks crystallize on impact; depleted crystal despawns; component-per-threshold superseded for the initial mode; the 50% wreck-material rule is preserved pending a decision (line 18).
  - Ruling 4: universal salvage rule superseded; Circular Drop features Rooks (every ship or at least every other ship); wreck eligibility is immediate and independent of faction for capable ships, including under fire (line 19).
  - Ruling 5: Radiant Warfront is an earlier name for Amann Assault; Directional Front is a separate game; current control is one ship at a time; multi-ship selection kept as a later server-side option (line 20).
  - Ruling 6: ships and parts vary in size; larger ships support larger parts; each hull has its own outline; ships must physically fit their hangars (line 21; nesting candidate is not confirmed).
  - Ruling 7: on disconnect the ship flies to the edge of its sphere and turns around; any AI assistance runs server-side; autonomous shooting is parked (line 22).
  - On-planet fleet-building mode (Nov 25): each player starts with one miner; minerals are mined on the surface and spent to build ships on the planet; the carrier builds ships; the miner docks inside the carrier to unload; only delivered minerals are usable for construction; each player has their own carrier, including in team play; destroying the enemy carrier wins a one-on-one match; in 2v2 both enemy carriers must be destroyed; after the first carrier loss the owner may keep piloting surviving ships (line 24). Launch position, build costs and build times remain open.
  - Circular Drop (Nov 25): after a player's dropship leaves, that player can buy, sell and build in orbit while others play on the surface; the next Circular Drop launches all participants together only when everyone is ready; departure alone does not establish readiness (line 26).
  - Dropship departure and trading (Nov 25): Contracts run on the server; a departing player can sell and buy immediately; ships left on the surface remain and run out of energy; only cargo actually extracted on the departing dropship enters contract settlement; server-side terms decide who may receive the material (line 35).
  - Salvage ownership at extraction (Nov 25 clarification): salvage on the extraction manifest goes to Contracts first; applicable salvage terms determine recipients; with no applicable salvage contract the default contract awards all recovered material to the extracting player; the 50% component recovery sets the quantity before distribution (line 41).
  - Governing decisions recovered (23-25 Nov, lines 50-60): Circular Drop simultaneous fleet insertion, physical unloading, immediate vulnerability on touchdown; destroyed transport loses embarked ships (line 50, 25 Nov); unrestricted sequential unloading or first ship then one per 60 s, both in scope (line 51); salvage-capable ships may salvage any wreck under fire, recoverable components return 50% (line 52); extraction is individual; preserve multiplayer surface gameplay and GPU rendering (line 53); friendly fire defaults off and is independently toggleable (line 54, 23 Nov); very slow new small ship may fire independently of heading; existing fixed-gun hulls keep behaviour (line 55, 23 Nov, exact stats open); new crews must physically board before launch; later arrivals travel; same-player ghost reclaim restores state (line 56, 23 Nov); installed life support and emplacements enable crew and consume build resources (line 57, 23 Nov); optional AI stays off by default; when enabled, execution is server-side; trusted client help can be revoked (line 58, 23 Nov); voluntary missions alone grant player command; contracts specify deliverables, sign-on pay, bonuses and disclosure (line 59, 24 Nov); one-click map drop bypassed orbital navigation for the interim; R15 local persistent sortie has switchable optional modules, while ownership, inventory, idempotency, audit and settlement survive module disablement (line 60, 24 Nov).
  - Original DECISIONS.md sections (historical titles; current use per the registry): 1 no descent energy bank (line 66); 2 battery and field upgrades are separate tracks (line 67); 3 three crowded-field mechanics (line 68); 4 dodge specials are fitted modules (line 69); 5 IFF optional part, friendly fire always on, superseded by the 23 Nov toggle (line 70); 6 artillery aim circle is a per-weapon trait (line 71); 7 three camera modes, each with adjustable settings (line 72); 8 economy rules historical, Circular Drop recovers components from any wreck (line 73); 9 descent on the live map, Circular Drop a separate entry (line 74); 10 weighted random per-cell part attributes (line 75); 11 capital ship as player dropship (line 76); 12 arc-entry lock (line 77); 13 no auto-turn toward enemies (line 78); 14 turning radius and ship-specific turn speed, no instant heading change (line 79); 15 optional AI and empty stations default off (line 80); 16 current name is Amann Assault (line 81); 17 Grayzer and carrier rules are mode-specific (line 82); 18 no stalling; neglect causes cruising drift; supersedes stall death (line 83); 19 massively-multiplayer-ready architecture, Massdrift-style two-phase simulation (line 84); 20 beat mode planned after architecture (line 85); 21 turn-based mode planned (line 86); 22 weather zones first, effects later (line 87); 23 missiles, Fleet Battle and more seats are mode-specific; timed Circular Drop follows the newer rule (line 88); 24 scaling options logged, not decided; R13 adopts a coordinated baseline; 8k and 75 ms target unvalidated (line 89); 25 distance-map update levels are experimental (line 90); 26 fractal fleets, nested wings and voluntary mission command are design direction (line 91); 27 contracts and negotiation are refined by R13 rules (line 92); 28 rescue alerts concept, rescue pricing open (line 93); 29 reputation tracks, visible signals and Command Rank (line 94); 30 ship sizes, roles and customisation (line 95); 31 network traffic plan (interest filtering, low-frequency distant updates) as target (line 96).
  - Reconciliation rulings (lines 103-119): current explicit owner direction governs its scope; a newer filename alone cannot establish authority; build-only notes never become owner policy (line 103); Amann Assault and the original browser surface baseline govern (line 104); Circular Drop grants immediate wreck access for salvage-capable ships irrespective of faction (line 106); friendly fire independently switchable, default off (line 106); DEC #18 supersedes death by neglect; optional AI off by default (line 107); 30 Hz original, 75 ms conductor target and historical 400 ms reference are in separate contexts (line 112); original GPU surface path is the integration target (line 116).
- Open proposals (unresolved, per the registry): attempt entitlement and fee timing; mineral accounting formula; artificial-field table; fleet-builder cap and launch position; build costs; Rook roster and other salvage-capable classes; part tiers and multi-launch; mining recovery efficiency per beam type (server-side, no value approved, line 28); reservation lifetime (line 107); arc-sweep radar (line 114); the v12 pair matrix (line 110).

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/Target.md
- Date: 2026-11-26 (title and review assembly); master interview answers dated 2026-11-25; radiation batch 1-17 undated ("dictated reply in this conversation")
- Kind: review/report (assembly of owner decision records, proposals and the Circular Drop integration plan)
- Summary: Review target that assembles the owner's numbered interview answers (1-76 across Nov 25-26), radiation rulings, contracts and supply rules, and a proposed Circular Drop integration plan with ranked gates; it states that owner decisions supersede earlier entries and the integration plan predates many answers.
- Authority for: the owner decisions recorded in the Master interview sections and follow-ups (radiation percentages, orbital window timing, gateway and shell rules, contract fee rule, recharge access policy, permission model) as of 2026-11-26, subject to the precedence statement at line 3 and 7.
- Status hint: partly superseded. Line 3 says the integration plan predates many interview additions and newer owner decisions supersede earlier entries; line 210 supersedes damaged outer-shell traversal; line 268 supersedes the crystallization-fails-airdrop suggestion; line 344 supersedes the ten-cell proration example. Line 431: the architecture has not qualified for integration.
- Decisions (owner, from the Master interview section, lines 13-47, Nov 25 unless noted):
  - One shared planet initially; continuous surface; groups meet and compete for crystals; radiation is the primary travel limit (line 13, answers 1-3).
  - Circular Drop is the controlled vertical slice: teams set in lobby, land together, outside entrants excluded (line 14, answers 4-5).
  - Consequences continue while a location is empty (energy depletion, crashes, crystallization); orbit is a menu abstraction for now (line 15, answers 6-8).
  - Keep a warm replacement worker ready; on broker failure the owner's preference is to pause with an error until recovery (line 17, answers 14-16).
  - Standalone carrier fleet mode supplies test assets, labelled and inventory-isolated; real-game ships arrive by descent (line 23, answers 17-19).
  - Destruction puts hull, parts and cargo at risk; per-component salvage chance recalled, odds open (line 24, answers 20-21).
  - Players can sell minerals for credits or keep them in finite, expandable orbital storage (line 24, answer 21).
  - No second active mode; no return after personally leaving the sortie; choosing abandonment self-destructs remaining ships; a player may stay until death or extraction (line 25, answers 22-24).
  - Crossing from upper atmosphere into orbit successfully is the sole live-world export boundary; modes without evacuation export nothing; menu access at dropship departure is distinct from making cargo spendable (line 25, answers 22-24).
  - Natural and wreck crystals use the same beam; wreck accounting must not count an intact recovered item again as crystal (line 26, answers 25-26).
  - Miners earn their own contributions per second; requests are granted first come first served against remaining stock; a full hold stops mining (line 26, answers 27-29).
  - Field transfers support docking, a transfer module and physical jettison/pickup; a contracted pickup binds covered cargo; otherwise the receiver acquires cargo on handoff (line 27, answers 30-32).
  - Hull is the ship's identity; the blueprint governs visuals, fit, hits, power and salvage; component condition affects performance by percentage; hangars account for loaded mass (line 33, answers 33-37).
  - Ship switching is instant; the previous ship continues on its last heading; base commands are set heading, retarget, dock, self-destruct and select weapon (line 34, answers 38-40).
  - Landing sites must be physically reachable; descending ships stay in the live world (line 35, answers 41-44).
  - No descent abort for now; during ascent reduce throttle and land gently to abort; rescue requires dock request, acceptance and open doors (line 36, answers 45-48).
  - Four radiation types create geographic separation and affect energy drain and weapon effectiveness; all ships in the same local field share the field (line 37, answers 49-52).
  - Weather service loss freezes its last state (line 37, answer 52).
  - Direct visual detection works; submerged units deferred; IFF included; relays extend allied sensor sharing; separate altitude layers favoured (line 38, answers 53-56).
  - Server authority; pending requests kept durably on the bus; pending payouts allow other play and use of settled funds, subject to one active session and confirmed departure; pause affected play after authoritative server failure, restore fallback, process accepted commands oldest first before resuming; independent combat continues during a settlement-only outage (line 44, answers 57-61).
  - Two reference sessions at original defaults (top battle mode with one human and AI; four-player local test); protect frame rate, motion, input responsiveness, latency and ship rendering; preserve ship designs and silhouettes; Circular Drop must demonstrate landing, mining, fighting, mining again and launching (line 46, answers 65-68).
  - Owner leads player experience and rules and wants direct bus visibility; first implementation milestone is Circular Drop; architecture tests belong inside that milestone (line 47, answers 69-72).
  - Radiation table (follow-up, Nov 25, lines 98-102): same colour 100% base weapon and 100% energy efficiency; adjacent colour 67% and 67%; opposite colour 34% and 34%.
  - Players may change their core radiation type in orbit; the symmetric table supersedes the asymmetric historical matchup for these two statistics (line 104).
  - Players may land during storms and see live weather during descent; storm reactions occur along the front touching a different radiation type; dropship modules protect or recharge units; coverage can be 360 degrees or trade arc width for range (line 106).
  - Owner clarification: a battery sustaining 100 s of matched-colour flight sustains 67 s adjacent and 34 s opposite; artificial dropship protection preserves the underlying type and halves the mismatch penalty, giving 100%, 83.5% and 67% under one protective field (line 114).
  - Mining-beam damage modifiers apply to crystal health; no change to mineral yield per point of health was specified (line 116).
  - Native radiation stays in effect at a location; only the first artificial field covering it affects a unit there; later overlapping fields add no protection (line 120).
  - When the active artificial field stops covering a location, the next-oldest artificial field still covering it takes effect immediately; with none left only native radiation applies (line 124).
  - Radiation batch 1-17 (undated): field effect applies to everyone within the field including enemies (line 130, answer 1); the first artificial field applies regardless of allegiance, with the immediate handoff (line 131, answer 2); a native type change occurs when a boundary passes the ship's centre; differing types create a mildly damaging discharge zone along the seam (line 136, answer 7); core mismatch percentages remain fixed; storm severity changes interference and number of effects (line 137, answer 8); extraction depends on a passing orbital window (line 138, answer 9); the surface radiation occupies its own altitude layer; climbing above costs high energy, compatible with the ban on aborting descent (line 139, answer 10); one selected core radiation type applies across the whole ship for now (line 142, answer 13); starter beam response is flat (line 145, answer 16); selecting the generator/core type in orbit is free (line 146, answer 17).
  - Follow-up 18-29 (Nov 25): provisional playtest trial of an extra half-strength penalty for contradictory artificial radiation, with the earlier beneficial example kept (line 156, answer 18); terrain blocks artificial projection; no terrain penetration; horizontal projection still applies (line 157, answer 19); rotation is fast (line 158, answer 20, direction recorded); recharge serves allies only; artificial radiation effects apply to everyone within the active field (line 159, answer 21); the starter mining beam receives the universal 100/67/34 effectiveness (line 160, answer 22); the planet rotates under the orbital window (line 161, answer 23); the ship must reach orbit before the window closes; starting ascent before closure is insufficient (line 162, answer 24); initial timing of 20 minutes available followed by 20 minutes unavailable (line 164, answer 26); Circular Drop includes an orbital window (line 165, answer 27); pause on Weather service failure, superseding continued movement against frozen weather (line 166, answer 28); the bus diagnostic view is approved with timestamps per stop (line 167, answer 29).
  - Nov 26, answers 30-37: harmful artificial-field case halves remaining effectiveness (owner said 16%; calculated trial value 17%; 16% unresolved) (line 188, answer 30); gimballed aiming slower than hull rotation, with rates delegated (line 189, answer 31); 20 minutes available and 20 minutes unavailable at a location, repeating every 40 minutes (line 190, answer 32); a ship missing its window must return to the surface (line 191, answer 33); the outer layer is a merged radiation field; the orbital gateway is crystal-built and passage is through it (line 192, answer 34); pause the whole planet during a Weather outage (movement, combat, mining, energy drain and the extraction countdown together); one planet clock for rotation and windows (line 193, answer 35); extra windows are available to everyone, with advance announcement and honoured closing times when population falls (line 194, answer 36); Circular Drop teams start in the same native radiation type (line 195, answer 37).
  - Nov 26, answers 38-47: the merged outer shell is impassable outside the gateway passage; supply crews fly sideways inside the atmosphere in smaller supply ships (line 212, answer 38); the orbital gateway is a ring of crystal-built stations (line 213); ascent guidance showing a reachable corridor and ETA is approved (line 214, answer 39); ships without dropship-capable ascent must be carried (line 215, answer 40); manual control preserved when the window is missed; the pilot returns to the surface (line 216, answer 41); combat allowed during ascent and descent; the gateway cannot be touched; all ships in the high-altitude transition share one plane (line 217, answer 42); traversing the outer shell is prohibited (line 218, answer 43); mixed deliveries of replacement ships, ammunition, repair parts and energy tentatively accepted within cargo limits (line 219, answer 44); a short synchronized countdown before resuming the planet after recovery is approved (line 222, answer 47).
  - Nov 26, answers 48-54: recharge access thresholds use the supplying ship's remaining energy and are adjustable (line 236, answer 48); the 99% figure is not an approved recipient ceiling (line 237, answer 49); both supply designs are supported; the outer shell stays impassable outside the gateway (line 238, answers 50-51); supply cargo dropped into a predesignated area may be intercepted or collected; existing contracts govern covered cargo (line 239, answer 52); players may stay on the high-altitude plane to escort or ambush supply traffic (line 240, answer 53); the station ring opening is miles wide (line 241, answer 54).
  - Nov 26, answers 55-62: delivery completion and method are contract-specific; airdrops have quantity and item-type limits; heavy items need landing and physical unloading (line 247, answer 55); yes to proportional payment or contract-defined partial acceptance; partial handling belongs in the contract (line 248, answer 56); supply jobs: requester makes a deposit and the delivering player buys with it (line 249, answer 57, custody open); requester may propose a new drop area; the pilot must accept (line 250, answer 58); recharge tiers are cumulative (line 252, answer 60); support contracts may temporarily authorize recipients outside normal groups (line 253, answer 61); "fleet" means a clan; use "personal ships"; clan membership alone does not allow controlling another's ships (line 254, answer 62).
  - Nov 26, answers 63-70: server-held purchase funding restricted to agreed supplies is approved (line 264, answer 63); partial delivery acceptable only as one load (meaning open) (line 265, answer 64); loss and reimbursement are contract-dependent; initial contract design pass requested (line 266, answer 65); a correctly released airdrop fulfils its obligation within the area; recipient absence, death or missed catch does not invalidate it; later crystallization does not reverse it; supersedes the earlier crystallization rule for airdrops (line 268, answer 67); orders may list primary, secondary and tertiary items; power-cell substitutes match equivalent energy; void if none purchasable; unlisted substitutions need an amendment (line 269, answer 68); contractually guaranteed energy outranks ordinary supply controls; allocation among conflicting contracts open (line 270, answer 69); control of another player's ships is a unique fleet-operation or mission permission, outside contracts (line 271, answer 70).
  - Nov 26, answers 71-76 and procurement revision: live orders; requester buys and reserves supplies immediately, assigns the pilot, and authorizes pickup of identified items under the requester's account; supersedes the deposit-funded supplier workflow; pickup limited to reserved cargo (line 315, answer 73); a requester-set maximum ship reimbursement is proposed (line 314, answer 72, recommended); airdrop completion judged by where cargo is released (line 317, answer 75); tentatively accepts proportional payment for guaranteed energy actually delivered and refund of unearned reserved remainder after unrecoverable interruption, as a proposed default (line 318, answer 76).
  - Correction to answer 71 (Nov 26): single-load contract delivery fee is all-or-nothing; a genuine tracked delivery attempt earns the full fee even if delivery fails; not prorated; supersedes the ten-cell example and the partial-payment default; a successful delivery is evidence of an attempt (line 344); ship-loss reimbursement is a separate obligation with the requester-set maximum accepted by the pilot; earning a fee does not entitle reimbursement or refund of cargo (line 346); modularity and scalability are owner requirements (line 346).
  - Owner ruling 1 (Nov 25 seven-question review, repeated at 370): after dropship departure the player may abandon remaining ships and return to orbit; another player may pick them up before abandonment; abandonment self-destructs the remaining ships and ends pickup eligibility; self-destruct allowed at any time; once the player leaves the surface they cannot return to that sortie; market access opens at departure (line 370).
  - Ruling 2: unpowered surface ship crashes and crystallizes, distinct from an unattended powered ship drifting (line 371).
  - Ruling 3: initial mining yields minerals; cone drains crystal health most at centre; wrecks crystallize on impact; depleted crystal despawns; component-per-threshold superseded for initial mode; 50% wreck-material rule preserved pending decision (line 372).
  - Ruling 4: universal salvage rule superseded; Circular Drop features Rooks, every ship or at least every other ship; wreck eligibility immediate and faction-independent for capable ships, including under fire (line 373).
  - Ruling 5: Radiant Warfront is an earlier name for Amann Assault; Directional Front is separate; one ship at a time control; multi-ship selection kept as a later server option (line 374).
  - Ruling 6: ships and parts vary in size; larger ships support larger parts; hulls have own outlines; ships must fit hangars; candidate nesting unconfirmed (line 375).
  - Ruling 7: on disconnect the ship flies to the edge of its sphere and turns around; any AI assistance runs server-side; autonomous shooting parked (line 376).
  - On-planet fleet-building mode (owner decision, Nov 25): one starting miner per player; minerals mined and spent on the surface to build ships in the same match; carrier builds ships; miner docks inside carrier to unload; only delivered minerals usable; each player has their own carrier, including in team play; destroying the enemy carrier wins 1v1 immediately; in 2v2 both enemy carriers must be destroyed; after the first carrier loss the owner keeps piloting surviving ships (line 378). Launch position, build costs and build times remain open.
  - Circular Drop (owner decision, Nov 25): after a dropship leaves, that player can buy, sell and build in orbit while others play; the next Circular Drop launches all participants together only when everyone is ready; departure alone is not readiness (line 380).
  - Dropship departure and trading (owner decision, Nov 25): Contracts run on the server; after departure the player can sell and buy immediately; surface ships remain and run out of energy; only cargo actually extracted enters contract settlement; server-side terms decide recipients (line 389).
  - Salvage at extraction (owner clarification, Nov 25): salvage on the extraction manifest goes to Contracts first; applicable salvage terms decide recipients; with no applicable contract, the default contract gives all recovered material to the extracting player; the 50% component recovery sets quantity before distribution (line 395).
  - Disposition table (lines 423-429): GAME-01 test that individual extraction proceeds while the same player's remaining ships consume energy; GAME-02/GS-03 an accepted claim consumes the wreck component once and creates carried material; the station balance changes only on successful extraction; GAME-03 timed path release boundaries at 60 and 120 s on the agreed clock (proposed test); GAME-04 recoverability and material derived from mounted instances (proposed). These are review corrections, not approvals.
  - Radiation and other rulings are stated as "owner decision" or "owner answer" as listed above; no decision in the file is marked as approved by the reviewers.
- Open proposals (not approved; the file lists them as pending):
  - Mining accounting: mineral pool from crystal remainder; starter beam 50% recovery as a test (line 67); recovery efficiency per beam type on the server, no value approved (line 382).
  - Contracts service: independently deployable, one active processor per agreement (lines 334-336); fee reservation and release against fulfilled lots (line 287, recommendation).
  - Attempt policy: genuine-attempt criteria, fee timing, multi-load rules unresolved (lines 344, 348-350).
  - Radiation: exact emitter turn rate (line 120, 124, 189); mixed field composition beyond the harmful case (lines 132, 156, 203); recharge cutoff behaviour (lines 220, 228).
  - Orbital window: gateway aperture versus corridor, which ships may reach orbit, whether gateways may be attacked, manual versus automatic return, window geography and population thresholds (lines 164, 205).
  - Supply deposit custody and loss policy (lines 249, 260); partial-delivery rule (lines 265, 313).
  - Circular Drop salvage rate, range, rounding (line 413); simultaneous destruction and release ordering (line 413).
  - Normal descent design sequence (line 429, owner-reviewed later).
  - Bus diagnostics, trace contract (lines 177, 348-350) as proposals.

### mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/current/Master-interview.md
- Date: 2026-11-25 (interview); follow-ups 2026-11-26 (lines 204-347); radiation batch undated
- Kind: decision log
- Summary: The owner's numbered interview answers 1-76 (Nov 25-26) on the shared planet, Circular Drop, custody and mining, ships, sensors, recovery, radiation, orbital windows, supply contracts and permissions. Its content matches the first 350 lines of review/Target.md; it is the interview record that Target.md assembles.
- Authority for: the owner's recorded answers 1-76 as the precedence record for the EGM review scope (line 3: "This record takes precedence over earlier review language wherever the scope matches"; line 3 also says these are design decisions and recommendations, and release source certification and runtime tests remain open).
- Status hint: partly superseded. Lines 3-4 say later entries supersede earlier ones on the same subject; line 206 supersedes damaged outer-shell traversal; line 264 supersedes the crystallization-fails-airdrop suggestion; line 340 supersedes the proration example; line 316 "one-load qualification remains unresolved".
- Decisions (owner, as recorded here; same wording as Target.md):
  - One shared planet initially; continuous surface; radiation is the primary travel limit (line 9, answers 1-3).
  - Circular Drop is the controlled vertical slice: set teams in lobby, land together, exclude outside entrants (line 10, answers 4-5).
  - Consequences continue while a location is empty; orbit is a menu abstraction for now (line 11, answers 6-8).
  - Warm replacement worker kept ready; broker failure preference: pause with an error until recovery (line 13, answers 14-16).
  - Standalone carrier mode supplies test assets, labelled and isolated (line 19, answers 17-19).
  - Destruction puts hull, parts and cargo at risk; minerals sellable or storable in finite, expandable orbital storage (line 20, answers 20-21).
  - No second active mode; no return after personally leaving the sortie; abandonment self-destructs remaining ships; crossing into orbit is the sole live export boundary (line 21, answers 22-24).
  - Natural and wreck crystals use the same beam; miners earn contributions per second; requests first come first served against remaining stock; full hold stops mining (line 22, answers 25-29).
  - Field transfers with docking, transfer module and jettison/pickup; a contracted pickup binds covered cargo (line 23, answers 30-32).
  - Hull as identity; blueprint governs visuals, fit, hits, power, salvage (line 29, answers 33-37).
  - Instant ship switching; base commands set heading, retarget, dock, self-destruct, select weapon (line 30, answers 38-40).
  - Landing sites must be physically reachable; descending ships stay in the live world (line 31, answers 41-44).
  - No descent abort; ascent abort by throttle reduction and gentle landing; rescue needs dock request, acceptance and open doors (line 32, answers 45-48).
  - Four radiation types create geographic separation; all ships in one field share it (line 33, answers 49-52).
  - Weather service loss freezes its last state (line 33, answer 52).
  - Visual detection works; IFF included; relays extend sharing; separate altitude layers favoured (line 34, answers 53-56).
  - Server authority; pending requests durable on bus; pending payouts allow other play and settled funds use; pause on authoritative server failure, process outstanding accepted commands oldest first, then resume; combat continues during settlement-only outage (line 40, answers 57-61).
  - Two reference sessions at original defaults; protect frame rate, motion, input responsiveness, latency and ship rendering; preserve ship designs; Circular Drop must show landing, mining, fighting, mining again and launching (line 42, answers 65-68).
  - Owner leads player experience and rules; wants direct bus visibility; first milestone is Circular Drop; architecture tests inside that milestone (line 43, answers 69-72).
  - Radiation table (line 96-98): same colour 100%/100%; adjacent 67%/67%; opposite 34%/34%.
  - Core radiation type changeable in orbit; the symmetric table supersedes the asymmetric matchup for these two statistics (line 100).
  - Owner clarification: battery 100 s matched; 67 s adjacent; 34 s opposite; dropship protection preserves type and halves the mismatch penalty, giving 100%, 83.5%, 67% (line 110).
  - Mining-beam damage modifiers apply to crystal health; no change in mineral yield per point (line 112).
  - Native radiation stays; only the first artificial field covering a location affects units there; later overlaps add no protection; emitters turn very slowly (line 116).
  - Next-oldest artificial field takes effect immediately when the active one stops covering a location (line 120).
  - Radiation batch 1-17: field effect applies to everyone, including enemies (line 126, answer 1); first artificial field applies regardless of allegiance (line 127, answer 2); core mismatch percentages fixed (line 133, answer 8); extraction depends on a passing orbital window (line 134, answer 9); surface radiation occupies its own altitude layer; climbing costs high energy (line 135, answer 10); one selected core type applies to the whole ship for now (line 138, answer 13); starter beam flat (line 141, answer 16); core selection in orbit is free (line 142, answer 17).
  - Answers 18-29 (lines 152-163): provisional half-strength penalty for contradictory artificial radiation (line 152, answer 18); terrain blocks projection (line 153, answer 19); rotation is fast (line 154, answer 20); recharge serves allies only (line 155, answer 21); starter beam gets 100/67/34 (line 156, answer 22); planet rotates under the window (line 157, answer 23); reach orbit before window closes (line 158, answer 24); 20 min available, 20 min unavailable (line 160, answer 26); Circular Drop includes an orbital window (line 161, answer 27); pause on Weather failure (line 162, answer 28); bus diagnostic view approved (line 163, answer 29).
  - Answers 30-37 (Nov 26, lines 184-191): harmful artificial-field case halves remaining effectiveness; owner described 16%, calculated 17% (line 184, answer 30); gimballed aiming slower than hull (line 185, answer 31); 20/20 minutes repeating every 40 (line 186, answer 32); missed-window ship returns to surface (line 187, answer 33); gateway crystal-built orbit passage (line 188, answer 34); whole-planet pause during Weather outage incl. movement, combat, mining, drain and countdown (line 189, answer 35); extra windows open to everyone with honoured announcements (line 190, answer 36); Circular Drop teams in the same native radiation type (line 191, answer 37).
  - Answers 38-47 (Nov 26, lines 208-218): outer shell impassable outside gateway passage (line 208, answer 38); gateway = ring of crystal stations (line 209); ascent guidance approved (line 210, answer 39); ships without dropship ascent must be carried (line 211, answer 40); manual control kept when window missed; pilot returns to surface (line 212, answer 41); combat allowed during ascent and descent; gateway cannot be touched (line 213, answer 42); traversing outer shell prohibited (line 214, answer 43); mixed deliveries tentatively accepted within cargo limits (line 215, answer 44); synchronized countdown approved before resuming after recovery (line 218, answer 47).
  - Answers 48-54 (Nov 26, lines 232-237): recharge thresholds use supplier's remaining energy and are adjustable (line 232, answer 48); 99% is not an approved recipient ceiling (line 233, answer 49); both supply designs supported (line 234, answers 50-51); cargo dropped into a predesignated area (line 235, answer 52); players may stay on the high plane to escort or ambush (line 236, answer 53); station ring miles wide (line 237, answer 54).
  - Answers 55-62 (Nov 26, lines 243-250): delivery completion is contract-specific; no universal default (line 243, answer 55); yes to contract-defined partial acceptance, universal proportional default unconfirmed (line 244, answer 56); supply jobs: requester deposit used by delivering player to buy (line 245, answer 57; custody open); requester may propose new drop area; pilot must accept (line 246, answer 58); recharge tiers cumulative (line 248, answer 60); support contracts may temporarily authorize recipients (line 249, answer 61); fleet means clan; use "personal ships"; clan membership gives no control permission (line 250, answer 62).
  - Answers 63-70 (Nov 26, lines 260-267): server-held purchase funding restricted to agreed supplies (line 260, answer 63); partial delivery acceptable only in one load (meaning open) (line 261, answer 64); airdrop fulfils obligation when correctly dropped within the area; recipient absence or missed catch does not invalidate; later crystallization does not reverse; supersedes the earlier crystallization rule (line 264, answer 67); orders with primary, secondary, tertiary items; void if none purchasable; unlisted substitutions need amendment (line 265, answer 68); guaranteed energy outranks ordinary supply controls (line 266, answer 69); control of another's ships is a fleet-operation permission outside contracts; clan membership does not grant it (line 267, answer 70).
  - Answers 71-76 (Nov 26, lines 309-314): requester buys and reserves immediately, assigns the pilot, authorizes pickup of identified items under requester's account; supersedes deposit-funded supplier purchasing (line 311, answer 73); airdrop completion judged by release location (line 313, answer 75); tentatively accepts proportional payment for guaranteed energy and refund of unearned reserved remainder (line 314, answer 76, proposed default).
  - Correction to answer 71 (Nov 26, line 340): single-load delivery fee is all-or-nothing; a genuine tracked attempt earns the full fee even if delivery fails; supersedes the ten-cell example and partial-payment default (line 340); ship-loss reimbursement is separate, with a requester-set maximum accepted by the pilot (line 342); modularity and scalability are owner requirements (line 342).
- Open proposals: the content of lines 165-175, 193-201, 220-228, 252-305, 320-336 and 344-346 is proposed architecture or contract design, marked pending review or unapproved (for example the 16%-versus-17% choice at line 184, the 99% recharge reading at line 222, the template at line 287, the attempt policy at line 344, and the bus trace contract at line 173).

### mini_mmo/research/massdrift_transcripts/FANOUT_VIDEO_SUMMARY.md
- Date: 2026-12-02 (video publish date given in the summary)
- Kind: transcript/source
- Summary: Chapter timestamps and detailed breakdown of a MassDrift video on network fan-out for 16,000 players (coordinate compression, bit-packing, bandwidth 225 Gbps to 82 Gbps, CPU-for-bandwidth trade-off).
- Authority for: none for our project (it is a summary of an external video; the MassDrift bible comparison treats the transcripts as primary reference for MassDrift claims)
- Status hint: source material (external video summary, not our decision record)
- Decisions: none. The file records no owner ruling.
- Open proposals: none

### mini_mmo/research/massdrift_transcripts/MANIFEST.txt
- Date: 2026-11-23 (file names carry the timestamp 20261123; the manifest itself is undated)
- Kind: other
- Summary: Manifest of the MassDrift transcript files with SHA-256 hashes and a note that a duplicate paste was omitted.
- Authority for: the identity (hash) of the MassDrift transcript files listed
- Status hint: current (manifest of source material)
- Decisions: none
- Open proposals: none

### mini_mmo/research/massdrift_transcripts/Pasted text(20261123-000205).txt
- Date: 2026-11-23 (per file name)
- Kind: transcript/source
- Summary: Verbatim transcript (with a short intro and three questions) of a MassDrift video on sharding players, the two-phase tick, microservices, and the planned eight-episode series.
- Authority for: none for our project; it is the primary external source for MassDrift claims (sharding by player, 72 shards as an example, two-phase tick, 8,000 players at zero time dilation, "server authority" framing) as cited in the bible comparison doc.
- Status hint: source material (external transcript; contains a 72-shard example described as "let's say")
- Decisions: none. The file has no owner decisions.
- Open proposals: none

## Coverage

- docs/BACKLOG_SWEEP_MERGED_2026-12-10.md: read in full
- docs/LATER_NOTES_2026-11-29.md: read in full
- docs/MASSDRIFT_BIBLE_COMPARISON_2026-12-09.md: read in full
- docs/SETTINGS_INVENTORY_2026-12-11.md: read in full (829 lines, read in three chunks)
- docs/STATIONS_IN_BATTLE_DESIGN_2026-12-07.md: read in full
- docs/WEATHER_IN_THE_MMO_PLAN_2026-12-03.md: read in full
- docs/code_review/part_K.md: read in full
- docs/code_review/part_N.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/assets/components/CHANGELOG.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/PERFORMANCE_HISTORY.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/R13_ROADMAP_EXECUTION.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/SHARDING_EXPERIMENT.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/SHIP_COMPONENT_BIBLE_V0_2026-11-29.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/TWO_WORKER_GAME_AND_AI_TOGGLE.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/conductor-integration/adapter-audit.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/conductor-integration/tests.txt: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/protocol/agents/inventive_catalyst.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/protocol/resources/document_standards/heilmeier-standard.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/current-review/stage9-style.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/deployment-integration/sim-tests.txt: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/harness-review/contract-verification.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/mining-integration/server-tests.txt: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/Review-consolidated.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/Target.md: read in full (431 lines, read in three chunks)
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/comprehension_report.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/current/Master-interview.md: read in full (346 lines, read in three chunks; content largely duplicates Target.md lines 5-351)
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/prior/Decision-registry.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/zoom_out_report.md: read in full
- mini_mmo/Amann_Mini_MMO_V1/prototypes/10-sharding/README.md: read in full
- mini_mmo/research/massdrift_transcripts/FANOUT_VIDEO_SUMMARY.md: read in full
- mini_mmo/research/massdrift_transcripts/MANIFEST.txt: read in full
- mini_mmo/research/massdrift_transcripts/Pasted text(20261123-000205).txt: read in full (303 lines, read in two chunks)
- prototypes/04-fields/README.md: read in full
