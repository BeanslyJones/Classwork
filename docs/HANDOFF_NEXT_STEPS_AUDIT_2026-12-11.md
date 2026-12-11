# Handoff next-steps audit (2026-12-11)

Read-only audit of every handoff's "next steps", open items and shelved items: were they done, carried into the current plan, superseded, or dropped?

**Status key (strict).**
- **DONE** = built; evidence is a CHANGELOG build/section, a doc that exists, or code seen in the repo.
- **IN PLAN** = it is a `BUILD_ORDER_2026-12-11.md` (BO) step or a `TODO_MASSDRIFT_COMPLIANCE.md` (TODO) item. A mention only in the work order (WO), the sweeps or another design doc is **not** enough.
- **SUPERSEDED** = a newer owner decision or design replaced it (cited).
- **DROPPED/MISSING** = in no current plan and not done.

**Current plan checked against:** BO, TODO, WO (13a-13r), `mini_mmo/Amann_Mini_MMO_V1/CHANGELOG.md` (builds up to 67), `CODE_REUSE_MAP_2026-12-11.md` (CRM).
**Short forms:** CL = CHANGELOG; PW = `docs/PENDING_WORK_2026-12-07.md`; HB = `HANDOFF_DESIGN_BRIEF.md`; SR = `EGM_SCALABILITY_REVIEW_2026-12-11.md`.
**Handoff short forms:** H1 = `docs/HANDOFF.md` (2026-11-22) · H2 = `docs/HANDOFF_2026-12-09.md` (includes the 2026-12-10 "START HERE" block) · H3 = `mini_mmo/.../docs/HANDOFF.md` (2026-11-27) · H4 = the archived 11-22 copy · H5 = `egm-notes/current-review/HANDOFF-reviewed-snapshot.md` (2026-11-26) · H6 = `Amann_Assault_Engineering_Handoff_2026-12-07.md` · H7 = `archive_2026-11-29/06_Next_Agent/00_START_HERE.md` + `Implementation_Plan.md` · H8 = `PENDING_WORK_2026-12-07.md`.
`docs/index_build/part_9.md` lists the uploaded handoffs' next steps but does not classify them; this file does.

---

## H1. `docs/HANDOFF.md` (2026-11-22; line numbers are this file)

| # | Item | Source | Status | Evidence |
|---|---|---|---|---|
| 1.1 | Owner design question: what REP gates besides commanding (prices, deposits?) | L249 | DROPPED/MISSING | REP is a TODO §10 backlog feature, but the open question is not tracked anywhere in BO/TODO/WO |
| 1.2 | Owner design question: what Level unlocks | L249-250 | DROPPED/MISSING | No grep hit in BO/TODO/WO/CRM; only `BACKLOG_SWEEP_MERGED` mentions "Level" |
| 1.3 | Exact size-class list | L250 | SUPERSEDED | WO 13g: Fighter, Corvette, Frigate, Destroyer, Cruiser, Battleship, Carrier, Dreadnought (Titan), as data |
| 1.4 | Size-class counters and exceptions | L250 | DROPPED/MISSING | Only the collision-by-size table (WO §10) with "?" cells; no counters/exceptions item |
| 1.5 | How much more of the map bigger ships see | L250-251 | IN PLAN | BO step 9 (visibility, sensors and radar, crowd thinning); WO §11 sensors |
| 1.6 | Final ship names (NEEDLE, ANVIL, MANTA, BULWARK, HARPOON, HIVE, QUIVER are placeholders) | L251 | DROPPED/MISSING | Not in BO/TODO/WO. 13g sets class names only. Hull names in `core-fleet.pack.json` are still placeholder-style (BASTION, LEVIATHAN) |
| 1.7 | Weather v12 spec (10 named pair-events matrix, gas weight, pressure wind) "never received" | L251-252 | SUPERSEDED | WO 13 "Weather model: the latest one (Band Lab bands)"; 13i one planetary simulation; CL builds 27-29 (Band Lab) |
| 1.8 | Turn length for turn mode | L252 | DROPPED/MISSING | Turn mode itself is IN PLAN (TODO §10 "turn mode (decisions 21, 26-30)"), but the turn-length question is not tracked |
| 1.9 | Eng. 1: play session on HP + Android tablets of everything marked untested (§6) | L255 | IN PLAN | HP play-tests done (H2 L40 "play-tested with several players"); tablets: TODO §10 "tablet testing" |
| 1.10 | Eng. 2: measure dead reckoning (1-minute check, `DELTA=0`) | L256 | SUPERSEDED | Mini MMO sends full frames every tick (PW §L: "JSON over SSE, gzip per screen, full frames every 75 ms"); replaced by packed frames (BO step 9, TODO §5). Network baseline measured in build 60 (PW L375: ~11 KB/s wire per pilot) |
| 1.11 | Eng. 3: distance map near level edges, auto-switch when sparse, buffer reuse (decision 25 revisit) | L257-258 | DROPPED/MISSING | No grep hit for update levels / distance map in BO/TODO/WO/CRM. Closest is crowd thinning by distance (BO step 9, D7.4), a different thing |
| 1.12 | Eng. 4: WebGL shader for weather drawing, CPU fallback | L259 | DONE | `shared/wx/gpu.js` exists; CL build 56 "GPU weather re-samples..."; CL "Shader polish" (2026-11-23). **TODO §10 line 109 still lists "WebGL weather path" as open: stale** |
| 1.13 | Eng. 5: low-graphics toggle for tablets | L259-260 | IN PLAN | TODO §10 "low-graphics toggle, tablet testing" (CL R9 added graphics controls, not a low-graphics mode) |
| 1.14 | Eng. 6: hide hidden things server-side (dormant torpedoes, out-of-view ships) | L260-261 | IN PLAN | TODO §5 visibility services; TODO §10 "server-side hiding"; BO step 9. CRM §2 item 2 (browser decides visibility) is not in BO step 1 |
| 1.15 | Eng. 7: gateway onto its own process over NATS; then battle workers / fleet trackers | L261-262 | IN PLAN | BO 3.6 gateways as copies; BO 5 slots. Fleet trackers (decision 24 C) replaced by slots/shards (WO 13m.1). Gateway has own service-beat row since CL build 66 |
| 1.16 | Eng. 8: first playable fractal-fleet slice (leader, cap ship, wing, leash, rally point) | L263-264 | IN PLAN | TODO §10 "Fractal fleets"; leash WO 13/13e; tether BO 9. Unscheduled backlog |
| 1.17 | Eng. 9: `docs/design/` notes per system | L264 | DROPPED/MISSING | `docs/design/` has one file (`MULTIPLANE_COMBAT`); no item to create the rest. Likely obsolete (WO/HB now play that role): ask owner |
| 1.18 | Known issue: 1,000-ship benchmark in `03-architecture/bench.js` times out | L266-267 | SUPERSEDED | Load ladder to 1,008 ships (CL build 60); BO step 4 new ladder 5 to 1,000 |
| 1.19 | Known issue: slow fights (~1 kill per side per 30-45 s) | L267 | DROPPED/MISSING | PW K12 repeats it; in no plan |
| 1.20 | Known issue: carrier economy numbers are first guesses | L268 | DROPPED/MISSING | Balance pass not in any plan |
| 1.21 | Known issue: first `hello` lacks seed/mode (settings sent only on change) | L268-269 | DROPPED/MISSING | Only in `BACKLOG_SWEEP_MERGED`; harmless today |
| 1.22 | Untested: missiles/rockets/torpedoes + lock mini-game, reticles, lock %, Fleet Battle, 8 seats | L213-217 | DONE | Later play-tests (H2 L40); CL R-series and builds 11-15 (HUD, docking); lock mini-game's future home is BO step 6 "Missile lock" (WO 13k.5) |
| 1.23 | Untested: NATS adapter + separate weather program "not run against NATS here" | L219 | DONE | Owner Windows runs on real NATS: PW L267-376 (builds 57-60); CL build 38 server weather |
| 1.24 | Feature state: turn-based mode "Not started" | L222 | IN PLAN | TODO §10 (turn mode) |
| 1.25 | Planned network: only what you can see, binary format, hidden things never sent | L179-180 | IN PLAN | BO step 9 packed frames and visibility; TODO §5 |
| 1.26 | Planned network: slower updates for far or overhead units | L180 | IN PLAN | BO step 9 crowd thinning (D7.4), other planes at lower rate (D6.4) |
| 1.27 | Planned network: plan-change rules at helper boundaries (decision 31) | L180-181 | DROPPED/MISSING | Fractal-fleet detail (decisions 26-31); no item even under the TODO §10 "Fractal fleets" line |
| 1.28 | Decision 22 weather: effects on ships are OFF, "look-and-feel only so far" | L168-169 | IN PLAN | TODO §10 "weather affects ships in durable mode"; BO step 6 environment service |
| 1.29 | Decisions 26-30 (fractal fleets, contracts, hiring market, yellow/red rescue alerts with blind bids, REP, ship sizes/roles) as features | L240-243 | IN PLAN (partial) | Contracts BO step 8; REP/fractal TODO §10, BO step 11; **yellow/red rescue alerts and blind bids (decision 28) are in no plan** |
| 1.30 | Conventions: record every owner decision in `DECISIONS.md` | L285 | DONE | Mini MMO `DECISIONS.md` kept up to build 66-67 (CL cites DECISIONS entries) |

## H4. `HANDOFF_2026-11-22_ARCHIVED.md` (mini MMO docs)

| # | Item | Source | Status | Evidence |
|---|---|---|---|---|
| 4.1 | Identical to H1 apart from a 2-line "Newer handoff" banner (checked with a CR-stripped diff). Archive line numbers are H1 minus 2 | whole file | same as H1 | All of rows 1.1 to 1.30 apply unchanged |

---

## H2. `docs/HANDOFF_2026-12-09.md` (includes START HERE block of 2026-12-10)

| # | Item | Source | Status | Evidence |
|---|---|---|---|---|
| 2.1 | Owner runs build 66 (both virtual-player launchers) and sends the two JSON files | L27; L110 | IN PLAN | TODO §0 first box (unticked). **Conflict:** BO step 0 says "optional, not blocking" |
| 2.2 | Re-run the backlog sweep in full, split across Haiku agents | L28 | DONE | `docs/sweep2/part_F-J.md`, `SWEEP2_MERGED_2026-12-10.md`, `docs/sweep/` |
| 2.3 | Merge the sweep, resolve conflicts, **fold the real MISSING items into the to-do** | L28 | DROPPED/MISSING | Conflicts resolved (WO 13i). But SWEEP2 lists about 967 "missing" rows (F 214, G 183, H 230, I 97, J 243) and TODO §12 has only a pointer line plus 5 boxes. This audit finds many still unfolded |
| 2.4 | Big-picture review (end of offload plan) including WO sections 10-13 | L29 | DONE | `EGM_SCALABILITY_REVIEW_2026-12-11.md`, `EGM_SCENARIO_WALKTHROUGH_2026-12-11.md`; WO 13m-13q |
| 2.5 | 3b code reuse review (keep/move/rewrite, effort vs from scratch) | L30 | DONE | `CODE_REUSE_MAP_2026-12-11.md` |
| 2.6 | Sensors pass and content-data pass, then freeze game design as one rundown | L31 | DONE | `GAME_DESIGN_RUNDOWN.md` (sensors L160, content-as-data L375), `EGM_RUNDOWN_COMPREHENSION_1-3`, `SETTINGS_INVENTORY_2026-12-11.md` |
| 2.7 | Write the hand-off brief | L32 | DONE | `HANDOFF_DESIGN_BRIEF.md` (481 lines) |
| 2.8 | Owner answers before building: WO sections 10-13 (collision, sensors, planes, open roster, multi-ship boarding, engine) | L16 | DONE | WO 13, 13b-13r |
| 2.9 | Hand-off brief's 8 open questions | L20 | DONE | WO 13l items 1-8 |
| 2.10 | 12-09 step 2: mark superseded docs (NEXT_PHASE, RECORDER_LEDGER, INTERIOR sections 4 and 8) | L111 | IN PLAN | BO step 1 item 4; TODO §1 first box (unticked). Build 67 marked only STATIONS section 10 and WEATHER step 1 (CL L368); the others are not marked |
| 2.11 | 12-09 step 2: short scaling table (what each service owns, its load metric) | L111 | IN PLAN | TODO §1 third box |
| 2.12 | Step 3: hand-off brief on MassDrift's lines with pass/fail numbers | L112-117 | DONE | `HANDOFF_DESIGN_BRIEF.md` (section 10 PASS/FAIL checks) |
| 2.13 | Step 4: JetStream on, coordinator, settings (shard count/size, move-back delay), remove the 2-worker limit | L118 | IN PLAN | BO 3.1, 3.3; TODO §2 |
| 2.14 | Step 5: shards and hand-off (M3), one fresh data folder, measure slice bytes and parse time | L119 | IN PLAN | BO step 5; TODO §3 (4 boxes) |
| 2.15 | Step 6: move jobs out of the conductor into raw-inputs, validators and replicated services | L120 | IN PLAN | BO 3.2, 3.4; TODO §4 |
| 2.16 | Step 7: several gateways and visibility pods (M7); decide collision pods | L121 | IN PLAN | BO 3.6, step 9; collision decided WO 13 (empty gated pod, BO step 5) |
| 2.17 | Step 8: takeover, move-back, crash tests with owner; spares last, off by default | L122 | IN PLAN | TODO §7; BO step 5/12. "Off by default" superseded: `spares.count` default 1 (WO 13, 13c) |
| 2.18 | Step 9: value path (M5): cargo, money, mining services, hot log, archiver | L123 | IN PLAN | BO step 7; TODO §6 |
| 2.19 | Step 10: re-measure, remove old code paths (M6); then weather, stations, doctrine | L124 | IN PLAN | BO step 12; TODO §8, §9 |
| 2.20 | Open question: journal write lanes (design §14) | L129 | IN PLAN | BO step 7 hot log with pending items and archiver; WO §5 |
| 2.21 | Open question: value-hold tiers (design §15) | L130 | IN PLAN | TODO §10 "Value-hold tiers" (hold length decided: 1 s every tier, WO 13; `value.holdMs`, BO 7) |
| 2.22 | Open question: projectile bursts (design §16) | L131 | IN PLAN | TODO §10 "Projectile bursts"; WO 13 "later" |
| 2.23 | Open question: standby copies (setting, off by default) | L132 | SUPERSEDED | WO 13c / 13: warm spare yes, `spares.count` default 1 |
| 2.24 | Open question: exact default cell size | L133 | SUPERSEDED | WO 13m.1: `slots.count` default 4,096 (setting) |
| 2.25 | Bible open item: 75 ms vs MassDrift 400 ms must be justified in the brief | L136 | DONE | WO 13 (owner keeps 75 ms; TODO §0 ticked) |
| 2.26 | Bible: read, compare and contrast with our architecture | L138-142 | DONE | `MASSDRIFT_BIBLE_COMPARISON_2026-12-09.md`; text fetched (L135) |
| 2.27 | Bible: mark "bible only, unverified" claims in `MASSDRIFT_REFERENCE_ARCHITECTURE.md` | L142 | DROPPED/MISSING | 0 occurrences of "bible" or "unverified" in that file |
| 2.28 | Known limit: restore needs exactly 2 workers | L101 | IN PLAN | TODO §2 last box; TODO §3 "any number of workers" |
| 2.29 | Known limit: ship ownership fixed per round (`enableShard` throws after tick 0) | L102 | IN PLAN | BO step 5 (slots); TODO §3 |
| 2.30 | Known limit: conductor still has about nine jobs | L103 | IN PLAN | BO 3.2; TODO §4 |
| 2.31 | Freeze the stopgap value code; value goes to the ledger | L106 | DONE | TODO §1 ticked; hot log is BO step 7 |
| 2.32 | Rule: do not change the save-fingerprint files except in the one hand-off step | L90 | IN PLAN | BO step 5 "one fresh data folder". **Flag: build 67 edited `sim.js` (a listed fingerprint file) and its CL entry has no "fresh data folder" warning (`git show 18c75f3`)** |
| 2.33 | Read `EGM_DESIGN_CRITIC` (bottlenecks, failure gaps) before step 3 | L53 | DONE | SR and BO cite it; findings carried into HB and WO 13m-13r |

---

## H3. `mini_mmo/Amann_Mini_MMO_V1/docs/HANDOFF.md` (2026-11-27)

| # | Item | Source | Status | Evidence |
|---|---|---|---|---|
| 3.1 | Remaining: cross-player contract pickup | L13 | IN PLAN | BO step 8 contracts service; TODO §14 contracts |
| 3.2 | Remaining: purchasing / building | L13 | IN PLAN | TODO §10 "Buy ships in game" (shelved build 68), §11 admission service |
| 3.3 | Remaining: next-round lobby reset | L13 | SUPERSEDED | WO 13i: open roster, no closed Circular Drop lobby |
| 3.4 | Remaining: final altitude/throttle/energy gameplay and descent visuals | L13 | IN PLAN (descent only) | BO step 8 Drop flow (click landing point, descend through gateway). CRM §3 "Not built". Ascent has no item (see 3.5) |
| 3.5 | "Test ascent is an explicit 12-second abstraction, not final flight design" | L13 | DROPPED/MISSING | CRM §5 lists the 12 s as a hard-coded number only; no step designs ascent |
| 3.6 | Windows execution of the new tests | L13; L21 | DONE | Owner ran builds 57-65 on Windows (PW L267, L290, L312, L359) |
| 3.7 | Browser / GPU visual validation | L13; L21 | DROPPED/MISSING | No GPU-visual validation step in BO/TODO (BO 12 re-runs the ladder only) |
| 3.8 | Production isolation and authenticated responses (shared conductor secrets, same-user filesystem access) | L35 | DROPPED/MISSING | Only admin-role lock exists (CL build 67); no worker/process isolation item |
| 3.9 | Next: existing-conductor adapter, then physical mode/UI integration (deployment, mining, extraction) | L49; L29 | DONE | CL "Existing-conductor integration", "physical deployment", "Rook mining", "extraction test" (Nov 26-27) |
| 3.10 | Phases C-F: physical transition/renderer mapping, orbit UI details | L57 | DONE | CL Nov 27 extraction test; builds 9-13 orbital menus |
| 3.11 | Phases C-F: distributed recovery and measured acceptance | L57 | IN PLAN | BO step 4 (11 PASS/FAIL checks, ladder), step 5, step 12 |
| 3.12 | "Do not claim a downloadable corrected build exists; branch publication unverified" | L65 | SUPERSEDED | Tree is in git on `claude/affectionate-mendel-j26fdb` (H2 L56); zips per build |
| 3.13 | EGM R1: durable acceptance, replacement fencing, recovery of the RAM/core-NATS path | L158 | IN PLAN | BO 3.1-3.5, step 4; TODO §2, §7; fencing built for recorder (CL build 61) |
| 3.14 | EGM R2: serialize live hold reservations across distinct crystal grants (two grants must not overfill one hold) | L159 | DROPPED/MISSING | BO step 7 only says "mining follows the object"; no hold-reservation item |
| 3.15 | EGM R3: 50% wreck conversion applied once; conservation | L160 | DONE | CRM §3 "50% wreck yield once - Built"; build 63 check "crystals plus holds = 600" (CL L460) |
| 3.16 | EGM R3: mounted-part provenance, intact-part scope, "encase chance" | L160; L109 | DROPPED/MISSING | CRM §3: encase chance "always 100%, not a chance"; no step fixes it. WO 13e wants a chance. Provenance itself is IN PLAN (BO step 7 appraisal) |
| 3.17 | EGM R4: unsuccessful-attempt predicate, approach threshold, fee-release timing | L129; L161 | DROPPED/MISSING | Not in BO/TODO/WO |
| 3.18 | Delivery-contract rules (airdrop completes at release, heavy cargo landing, destination amendments, single-load fee all-or-nothing) | L127-129 | DROPPED/MISSING | WO 13f has a "Mine / haul" goal but no delivery rules; first loop is Defend |
| 3.19 | Progress-linked ship-loss insurance (requester cap, anti-farming) | L130; L161 | IN PLAN | TODO §10 "Escort contracts, insurance, ..." (unscheduled backlog) |
| 3.20 | Procurement: requester reserves stock, pickup rights on specific lots; supply tiers; guaranteed energy | L128; L131 | IN PLAN (partial) | BO step 11 "supply contracts"; 13j recharge tiers reworded. Pickup-rights-on-lots detail not planned |
| 3.21 | EGM R5: window clock | L162; L122 | DONE | CL R13 orbital window; CRM §3 "Drop greyed while window closed - Built" |
| 3.22 | EGM R5 / L122: pause whole planet and window clock on authoritative/weather failure | L122; L162; L109 | SUPERSEDED | WO 13o "No pause in the MMO"; BO step 6 "no planet-wide pause" |
| 3.23 | EGM R5: normal descent (separate visual approval) | L122; L162 | IN PLAN | BO step 8 Drop flow; WO 13i |
| 3.24 | EGM R6: operation-specific outages (guarantees, pickup, amendments, settlement) | L163 | IN PLAN | BO 3.8 service skeleton (durable queue, hand-off after 2 missed ticks, restart) |
| 3.25 | EGM R7: full native/core/emitter field composition table; harmful halving 17% visible; show effective percentages | L118; L164; L179 | DROPPED/MISSING | 100/67/34 set (WO 13f/13g); BO 6 lists "artificial fields" but no composition table or "show effective %" item. CRM §3: wheel "Not in code" |
| 3.26 | EGM R8: matched four-human GPU baseline | L165 | SUPERSEDED | Virtual-player baselines (CL builds 60-66; PW L359-376); BO step 4 ladder |
| 3.27 | EGM R9: clan vs personal roster wording; interface mapping for legacy "fleet" names | L166 | IN PLAN | BO step 8 Accounts / roster; BO step 11 clans |
| 3.28 | EGM C6: model menu access, dropship departure, personal departure, settlement, readiness separately | L167 | IN PLAN | BO step 8 Sortie service (stages exactly once) |
| 3.29 | Rules: abandonment self-destructs ships; rescue before abandonment | L102 | IN PLAN (partial) | BO step 8 sortie service. **Rescue alerts / blind bids (decision 28) not planned** |
| 3.30 | Docking another player's ship needs request and acceptance | L112 | DROPPED/MISSING | Not in BO/TODO/WO (WO 13 multi-ship boarding only). Per-ship crew access policy exists (CL build 53) |
| 3.31 | Finite orbital storage can be expanded | L110 | DROPPED/MISSING | Station storage 1000 (CL build 10) exists; expansion only in `SWEEP2_MERGED` |
| 3.32 | Acceptance 1: pin launch paths, fixtures, bus contracts; inspect orbit UI | L174 | DONE | CL Nov 26 bus spec and harness |
| 3.33 | Acceptance 2: round/lobby lifecycle, dropship manifests, physical unloads | L175 | DONE | CL "physical deployment" (L200-202); lobby lifecycle part SUPERSEDED by WO 13i |
| 3.34 | Acceptance 3: Rook mining, cargo authority seam | L176 | DONE | CL "Rook mining" (L204-208); but see 3.14 |
| 3.35 | Acceptance 4: extraction with orbital UI and ledger; no unextracted spending | L177 | DONE | CL "extraction test" (L209-216); "all-ready next round" part SUPERSEDED (3.3) |
| 3.36 | Acceptance 5: minimum radiation, window, pause behaviour, percentages shown | L178 | IN PLAN | Radiation: BO step 6; window DONE; pause SUPERSEDED (3.22); percentages see 3.25 |
| 3.37 | Acceptance 6: prove distributed execution (fences, lost acks, worker death, pending transfer, replay, schema compatibility) | L179 | IN PLAN | BO step 4 (HB section 10 harness), step 12; TODO §7 crash tests |
| 3.38 | Acceptance 7: matched solo-AI and four-human runs; agree thresholds | L180 | SUPERSEDED | BO step 4 ladder with three modes (WO 13n.3); HB section 10 thresholds |
| 3.39 | Acceptance 7: package complete Windows tree with launcher and limitations | L180 | DONE | Zipped builds 56-66 with `READ_FIRST_MASTER.txt` (CL build 58; PW) |
| 3.40 | Rollback: drain/pause, compatible binary/schema, never erase committed transactions | L182 | IN PLAN | BO 3.3 drains and live upgrades; BO header "old path kept behind a setting until sign-off" |
| 3.41 | Next step: physical docking/extraction and durable orbital-arrival settlement, overflow retained aboard | L184 | DONE | CL L209-216 |
| 3.42 | Bus rule: every contract documents schema version, ordering key, ack boundary, expiry, retry, dead-letter | L152 | IN PLAN (partial) | HB stream/subject tables, BO 3.1; "dead-letter" appears in no plan doc |
| 3.43 | Diagnostics: trace IDs, queue age, per-hop timestamps, retries, owner epochs, recovery backlog | L148 | IN PLAN (partial) | BO 3.8-3.9 health reports and Services table (CL build 66); trace IDs / per-hop timestamps see 6.2 |
| 3.44 | Scaling beyond 2 workers, warm spare, worker health signals | L137; L150 | IN PLAN | BO 3.3, 3.9; TODO §3, §7; `spares.count` default 1 |

## H5. `egm-notes/current-review/HANDOFF-reviewed-snapshot.md` (2026-11-26)

Same text as H3 for its 7-step acceptance sequence (L119-126), the EGM-findings table (L101-114) and the decision lists. Only the checkpoint wording differs.

| # | Item | Source | Status | Evidence |
|---|---|---|---|---|
| 5.1 | Acceptance steps 1-7 | L120-126 | see H3 rows 3.32 to 3.40 | Same statuses (DONE for 1-4 and packaging, IN PLAN for 5-6, SUPERSEDED for 7's matched runs) |
| 5.2 | EGM findings R1-R9, C6, S1-S3 | L102-114 | see H3 rows 3.13 to 3.28 | Same statuses |
| 5.3 | Next step: resume at module/interface checkpoint, then implement the dropship, mining, extraction, orbit loop | L130 | DONE | CL L192-216 |
| 5.4 | Immediate checkpoint: Playtest01 is a scaffold; complete the loop in original R15 with a dynamic-player team lobby | L7 | DONE (loop) / SUPERSEDED (team lobby) | CL L200-216; WO 13i open roster |
| 5.5 | Publish `codex/circular-drop-playtest-01`; remote head not verified | L11 | SUPERSEDED | Work lives on `claude/affectionate-mendel-j26fdb` (H2 L56) |
| 5.6 | Two-worker is a fixture, not a maximum | L83 | IN PLAN | TODO §2-§3; BO step 5 |

---

## H6. `docs/handoffs_uploaded/Amann_Assault_Engineering_Handoff_2026-12-07.md`

| # | Item | Source | Status | Evidence |
|---|---|---|---|---|
| 6.1 | Monitor V3.1 future additions (explicit queue age, per-listener backlog lanes, publisher-to-listener animation, unique worker count, scheduler migrations, critical-path time, event stepping) | L16 | DROPPED/MISSING | The monitor tool is not in BO/TODO; the Services table (CL build 66) is a different feature. Ask owner whether the monitor is still wanted |
| 6.2 | Verify a real build 55 NATS trace with V3.1; trace-off baseline first; drop handling | L24; L94 gate 2; L99 | DROPPED/MISSING | Only `-m 8222` broker monitoring was fixed (CL build 57). No trace run in any plan |
| 6.3 | Versioned telemetry schema (session/run id, host/process ids, clock domain, parent/root ids, queue depth/oldest age, drops); keep adapters in step | L21; L97 gate 5 | DROPPED/MISSING | BO 3.8 health reports cover queue depth and time per item only |
| 6.4 | P0: reproduce build 55 baseline on same hardware | L71 | DONE | PW L267-317 (builds 55-59 owner runs) |
| 6.5 | P0: trace OFF vs ON; CPU, GC, allocation, broker counters, queue age | L71 | DROPPED/MISSING | Not in any plan |
| 6.6 | P0: split validation timing (eight comparisons, gunzip, deserialize, constructor) | L72 | DONE | CL build 57 (L539-546) |
| 6.7 | P0: split journal and proposal timing | L73 | DONE | CL build 57 (L544) |
| 6.8 | P0: trace correlation and per-listener queue instrumentation; fan-out, retry, duplicate handling | L74 | DROPPED/MISSING | Same gap as 6.2/6.3 |
| 6.9 | P0: independent loopback NATS benchmark, sweep to the limit, broker CPU | L75 | IN PLAN | BO step 4 (virtual workers on real NATS; per-stream leader load, per-copy ingest); step 10 |
| 6.10 | P1: restoration constructor that skips unused projectile objects | L78; L49 | DONE | CL build 58 (sparse checkpoints, schema v3) |
| 6.11 | P1: profile manifest and canonicalization; cache immutable inputs | L79 | SUPERSEDED | CL build 62 (slim proposal) and build 63 (no proposal on no-value ticks) |
| 6.12 | P1: regression and fault-injection tests (corruption, replay) | L80 | IN PLAN | BO step 4 / HB section 10 (11 PASS/FAIL checks); TODO §6-§7 crash tests |
| 6.13 | P2: validator interface, shard-parallel, verdict tied to checkpoint hash | L83 | SUPERSEDED | Checkpoint check moved to the recorder process and every 100 ticks (CL builds 61-62); BO 3.4 validators are input validators |
| 6.14 | P2: persistence interface, single ordered writer, explicit durable acks | L84 | SUPERSEDED | Journal process (CL build 66); recorder (build 61-63); BO step 7 journal and hot log |
| 6.15 | P2: archival logging and shadow validation off the critical path | L85 | DONE | CL build 61 (recorder shadow mode); verifier service is WO §3 / BO step 6 |
| 6.16 | P2: provisional events, quarantine and rollback for async validation | L85 | SUPERSEDED | WO 13o "last good tick" rule |
| 6.17 | P2: independent archival copies; deterministic replay; record input order, RNG, versions | L67 | IN PLAN | TODO §10 "Deterministic input log and replay (gate G5)"; BO step 6 Verifier; BO step 7 journal |
| 6.18 | P3: replace hard-coded two-shard assumptions with versioned shard assignments | L88 | IN PLAN | BO step 5; TODO §3, §14; seats/workers made settings in CL build 60 |
| 6.19 | P3: adaptive interaction sharding (frontline regions, interaction-cost grouping, hysteresis, migration budgets, prewarmed ghosts) | L89 | DROPPED/MISSING | WO 13m.1 balances by slot tick time; `handoff.maxSlotsPerTick` (TODO §14) covers a migration budget. Interaction grouping ("gravity" mode in H2 glossary L79) is in no plan |
| 6.20 | P3: test 8 ships first, then 32/128/512/1,000+; report p50/p95/p99/max | L90 | IN PLAN | BO step 4 ladder 5 to 1,000 and step 10 (4,000, 12,000) |
| 6.21 | Gate 3: P0 instrumentation as a separate build with CHANGELOG and DECISIONS | L95 | DONE | CL build 57 |
| 6.22 | Gate 4: failure tests (restore, replay, ownership, worker failure, duplicate/reordered, corrupt, crash at each transition, no double delivery, fencing) | L96 | IN PLAN | HB section 10; TODO §6, §7; BO step 12 |
| 6.23 | Gate 4: p95 below 75 ms, fewer missed ticks | L96 | DONE (small scale) | CL builds 59-63: 13.33 ticks/s; 144 ships p95 73.5 ms (PW L463-469). Larger scale is BO step 4/10 |
| 6.24 | Immediate next action: P0 instrumentation plus small trace run and nested timing report | L99 | DONE (instrumentation, timing report) / DROPPED/MISSING (trace run) | PW L267-277; trace run see 6.2 |

---

## H7. `handoffs_uploaded/archive_2026-11-29/06_Next_Agent/00_START_HERE.md` and `Implementation_Plan.md`

| # | Item | Source | Status | Evidence |
|---|---|---|---|---|
| 7.1 | Immediate priority: restore telemetry (perf.html, perf-history, dashboard ports, all roles) | START_HERE L17; Plan §1 | DONE | CL master build 2 (Server Load page), hotfix 2 (dashboard links, L245), build 66 (Services table). Disk/WAL flush and per-core metrics: partly (build 57 timers) |
| 7.2 | Matched baselines (4-ship idle/active, pre-MMO stress reference) | Plan §0 | DONE | PW L267-317; load ladder to 1,008 ships (CL build 60) |
| 7.3 | Lossless proposal benchmark and storage (gzip/Zstd/binary/delta) | Plan §2; §3 | SUPERSEDED | CL master build 6 (proposal 417 KB to 19 KB); builds 58, 62, 63 shrink or remove per-tick proposals |
| 7.4 | Verified non-destructive migration of the 2.4 GB DB; owner to provide a consistent stopped copy | START_HERE L14; Plan §3 | SUPERSEDED | Fresh data folders since builds 58, 60, 63; old DB format no longer loads |
| 7.5 | Reduce synchronous I/O with intact commit/recovery semantics | START_HERE L17; Plan §4 | DONE | CL builds 62-66 (recorder, journal process, settle off the tick); owner chose this over merging transactions (PW L319-323) |
| 7.6 | Worker-local history experiment | Plan §5 | SUPERSEDED | WO 13o journal (reads slices and streams, lags the game) and the recovery stream |
| 7.7 | Retain all attempted input incl. rejected, gateway ingress before validation | Playback digest; Plan §5 | IN PLAN | WO §2 rejected inputs to anti-cheat stream; BO 3.4 raw-inputs stream; TODO §10 "separate anti-cheat log" |
| 7.8 | Crash certification | START_HERE L17; Plan gates | IN PLAN | TODO §6, §7; HB section 10; BO step 12 |
| 7.9 | Zero-player surface: world must continue, ledger separate, throttle safely | START_HERE L17; Plan §5; gates | DROPPED/MISSING | No zero-player or idle-throttle item (grep found none); PW I3 "idle throttle" also unplanned |
| 7.10 | Concurrent settlement: two pilots extract/sell at once | START_HERE L17; Plan §6 | IN PLAN (partial) | TODO §9 "polish checks (market sale, crash to crystal)", §10 "Live market sale" (one pilot-pair check, not concurrent extraction) |
| 7.11 | Safe supervisor (PID/creation time/instance identity, fencing, graceful stop and drain, isolated restarts) | Plan §6 | IN PLAN | TODO §14 "named process supervisor (SR #13)"; BO 3.3 drains. Stale-lock fix built (CL master build 11). Standby conductor + supervisor is WO 13r only |
| 7.12 | Windows launcher test (PowerShell 5.1, Node 22) | Plan §6 | DONE | Owner Windows runs (PW) |
| 7.13 | Mac test "later" | Plan §6 | DROPPED/MISSING | Not in any plan |
| 7.14 | Verify direct Descent into battle, same-world repeat cycles, inventory/market/unload | Plan §6; START_HERE L10 | DONE (cycles) / IN PLAN (market) | Owner redeployed 3 cycles (START_HERE L10 "Latest owner playtest"); market sale TODO §10 |
| 7.15 | Test bay authorization (legacy `dockOwn` path may bypass a closed bay) | Plan §6 | DROPPED/MISSING | Not in any plan |
| 7.16 | UI: bottom dropship panel, right close, remove legacy Mine/Drop | Plan §6 | DONE | CL master builds 9, 12 (new surface HUD, no old menu) |
| 7.17 | Gate: 13.33 Hz sustained, p50/p95/p99/max, four-ship fixture | Plan gates | DONE | CL build 59 (13.33), PW L312-317 |
| 7.18 | Gate: same world 3+ drop/extract loops; no-surface-pilot world continues; restart state preserved | Plan gates | DONE (loops) / IN PLAN (restart) | START_HERE L10 playtest; crash tests TODO §7 |
| 7.19 | Gate: storage growth bytes/tick/hour, temp peak, compression, recovery time | Plan gates | DROPPED/MISSING | HB measures takeover time only; storage growth not in any plan |
| 7.20 | Deferred: seven orbit tabs (Home, Hangar, Market, Manifest, Contracts, Fleet, Descent) | START_HERE L20 | IN PLAN (partial) | CRM §3: seven menus built, "Home, Contracts, Fleet are empty shells". Contracts BO step 8; Home has no item |
| 7.21 | Deferred: Fleet clan permissions, minimum rank, storage/treasury/taxes | START_HERE L20 | IN PLAN (partial) | BO step 11 "clans and factions"; treasury/taxes not itemised |
| 7.22 | Deferred: Hangar hardpoints, component grid/adjacency/weight, external addons | START_HERE L20 | DONE | CL builds 14-21, 39-44 (component bible, ship builder, neighbour effects) |
| 7.23 | Deferred: Market random attributes; Manifest limited upgradeable cargo; private provenance viewer | START_HERE L20 | IN PLAN (partial) | Provenance BO step 7 appraisal; market TODO §11; random attributes and cargo upgrades unplanned |
| 7.24 | Deferred: orbit-capable launch GPU exhaust/smoke/heat effects (no particle bus flood) | START_HERE L20 | DROPPED/MISSING | Not in any plan |
| 7.25 | Deferred: radiation types 100% / -33% / -66%; field projection; dropship total 10 energy/s; "numerical reconciliation outstanding" | START_HERE L20 | IN PLAN (partial) | 100/67/34 settled (WO 13f); BO step 6 environment service; "10 energy/s" in no plan |
| 7.26 | Deferred: constant motion, wrecks crystallize/tumble, mining beam steals crystal health, unique-component custody | START_HERE L20 | DONE (beam) / IN PLAN (rest) | Beam built (CRM §3); WO 13e crystal rules; BO step 7 world-object and custody |
| 7.27 | Deferred: hierarchical planetary/regional/local weather tiles with leases; pause planet on weather failure | START_HERE L20 | SUPERSEDED | WO 13i one planetary simulation; WO 13o no pause |
| 7.28 | Deferred: future factions | START_HERE L20 | IN PLAN | BO step 11 |
| 7.29 | Deferred: ancient crystals, honor bids, crystal maturation, real-money concepts (exploratory) | START_HERE L20 | DROPPED/MISSING | Not in any plan (only decision/bible text) |
| 7.30 | Deferred: dynamic workers | START_HERE L20 | IN PLAN | BO 3.3 coordinator; WO 13n.2 scale-up; WO 13r item 6 |
| 7.31 | Deferred: NATS topology viewer | START_HERE L20 | DROPPED/MISSING | Services table (CL build 66) is a different view; topology viewer not planned |
| 7.32 | "No new gameplay, launch FX or dynamic worker activation until stability" | START_HERE L17 | SUPERSEDED | BO order replaces it (stability and spine first) |

---

## H8. `docs/PENDING_WORK_2026-12-07.md`

### Open tasks A-K

| # | Item | Source | Status | Evidence |
|---|---|---|---|---|
| 8.1 | A1 mark advanced modules with the station role they need (test fails if one has none) | L75-87 | DONE (rule) | CL builds 48, 52 (roles; unmanned station crippled on large ships). The "test fails if no role" check is not evidenced |
| 8.2 | A2 stations required only on large ships and up; medium keep bonus | L88-90 | DONE | CL build 52 (L585-595), build 53 tiers |
| 8.3 | A3 automation module (solo owner runs stations through menus) | L91-93 | DONE | CL builds 49-52 (master AI core, sub-AI, wiring, battle) |
| 8.4 | A4 change size step from 5 to 4 times the area (new worlds only) | L94-96 | DROPPED/MISSING | `core-scales.pack.json` `step.default` is still 5; not in BO/TODO/WO |
| 8.5 | A5 carry medium-ship station bonuses into battle | L97 | DONE | CL build 52 ("a station adds its bonus scaled by quality") |
| 8.6 | B1 interior service outside the battle tick (8 crew walking cost nothing) | L100-102 | IN PLAN | BO step 6 Interior service; TODO §10 "Walking during battle" |
| 8.7 | B2 server station leases (durable, owner or granted player only) | L103-105 | DONE | CL build 53 (`crewTake`, policy, checkpointed in `sim.sortie`), builds 54-55 |
| 8.8 | B3 battle view for crew: Stations menu | L106-108 | DONE | CL build 54 (Stations drawer in battle HUD) |
| 8.9 | B3 battle view for crew: see the interior and walk it in battle | L106-108 | IN PLAN | TODO §10 "Interior view in battle... Walking during battle"; BO step 11 |
| 8.10 | B4 ship death kills crew; claims cleared | L109-110 | DONE (claims) / IN PLAN (crew death) | CL build 53 ("Ship death clears its claims"); TODO §10 "crew death", WO 13 dead crew stay dead |
| 8.11 | B4 seat returns to lobby with no fleet | L109-110 | SUPERSEDED | WO 13 / 13g open roster, every crew member is a player |
| 8.12 | C1 crew uses one of the 8 player seats, no own fleet | L112-114 | SUPERSEDED | WO 13 (no fixed seats; crew count dynamic); BO step 3.6 |
| 8.13 | C2 separate player identity from seat and team | L115 | IN PLAN | BO step 8 Accounts / roster |
| 8.14 | D1 small ships: remote steering only; AI may shoot but never steer | L117-119 | DROPPED/MISSING | Not in BO/TODO/WO (WO 13g says only that a fighter's stations are run by pilot and AI modules) |
| 8.15 | D2 planet disrupts advanced AI; nothing adaptive in durable sim | L121 | DROPPED/MISSING | Not in any plan |
| 8.16 | E1 crew count visible only through scanners | L123-126 | IN PLAN (partial) | BO step 11 "scanner and line profile"; WO §9a scanner service. Crew-count rule itself not itemised |
| 8.17 | F1 front-danger meter acts on ships (damage, fuel drain, scrambled instruments) | L128-131 | IN PLAN | BO step 6 Environment / hazard service ("danger meter"); TODO §14 |
| 8.18 | G2 carry landing-site weather (radiation, front danger) in the durable tick | L134-135 | IN PLAN | BO step 6 Environment service; TODO §10 "weather affects ships in durable mode" |
| 8.19 | H1 live two-pilot market sale | L138 | IN PLAN | TODO §9 and §10 "Live market sale and crash-to-crystal checks" |
| 8.20 | H2 shot-down ship crashes to crystals; out-of-energy crash rule | L139 | IN PLAN | TODO §12 "Out of energy: ship crashes and turns into surface crystal"; BO step 7 |
| 8.21 | H3 crystal rain: owner must pick the weather combination | L140 | IN PLAN | BO step 7 "rain crystals created from weather's deterministic ids (D4.3)"; WO 13e "storms also cause crystal rain" |
| 8.22 | H4 very large grids (cruiser and up) may need canvas instead of SVG | L141 | DROPPED/MISSING | Not in any plan |
| 8.23 | H5 never-done live runs: install owned part into a Rook; restart mid-repair | L142 | DROPPED/MISSING | Only generic "live NATS runs and crash tests" (TODO §10) |
| 8.24 | I1 deterministic input log plus separate anti-cheat log, with keyframes | L145 | IN PLAN | TODO §10 "Deterministic input log and replay (gate G5); separate anti-cheat log"; BO step 7 anti-cheat checker |
| 8.25 | I2 crash and power-loss tests | L146 | IN PLAN | TODO §6, §7; BO step 12 |
| 8.26 | I3 station and ledger service | L147 | IN PLAN | BO step 7 value spine; TODO §6 |
| 8.27 | I3 idle throttle | L147 | DROPPED/MISSING | No idle-throttle item (see 7.9) |
| 8.28 | L1 shelved bandwidth: measure the baseline first | L152-154 | DONE | Build 60 virtual LAN: ~11 KB/s per pilot on the wire (PW L375) |
| 8.29 | L2-3 trim the durable frame (deltas), then shared binary ship frame | L155-157 | IN PLAN | BO step 9 packed frames (`slice.format`, `frame.*`); TODO §5 "Packed frames later" |
| 8.30 | J1 crew repair reach is display-only; decide cost or no field repair | L160 | DROPPED/MISSING | Not in any plan |
| 8.31 | J2 heat and power from the layout do not reach battle | L161 | IN PLAN | BO step 6 "Heat, power and abilities" service; TODO §10, §14 |
| 8.32 | K0 server tick nearly full at 8 ships | L167 | DONE | CL builds 58, 59, 62, 63 (median 12.9 ms at 4 ships; 144 ships pass); scale is BO step 4/10 |
| 8.33 | K1 proposal-write spikes (WAL flush) | L168 | SUPERSEDED | CL build 63: no journal or proposal on no-value ticks |
| 8.34 | K2 `bench.js` 1,000-ship benchmark times out | L169 | SUPERSEDED | Load ladder (CL build 60); BO step 4 |
| 8.35 | K3 first `hello` lacks seed/mode | L170 | DROPPED/MISSING | Harmless; only in `BACKLOG_SWEEP_MERGED` |
| 8.36 | K4 monitoring dashboard broken | L171 | DONE | CL master build 2, hotfix 2 (links), build 66 (Services table) |
| 8.37 | K5 one-time 81 ms fit spike at startup | L172 | DROPPED/MISSING | Not in any plan; build 43 staggering already limits it |
| 8.38 | K6 walk-view browser crash seen once, never explained | L173 | DROPPED/MISSING | Not in any plan |
| 8.39 | K7 moving a part or tile on a real ship is not atomic (remove then place) | L175-176 | DROPPED/MISSING | Only `BACKLOG_SWEEP_MERGED` mentions "atomic" |
| 8.40 | K8 crew state lives only in the browser (leases and walking positions lost on refresh) | L177 | DONE (leases) / IN PLAN (walking) | Leases server-side (CL build 53); walking = BO step 6 Interior service |
| 8.41 | K9 a buried hatch can be placed (builder only warns) | L178 | DONE | CL build 42: a buried hatch is "just floor" |
| 8.42 | K10 battle radiation uniform; meter does not act | L179 | IN PLAN | BO step 6 |
| 8.43 | K11 Orbital Command opened alone falls back to local weather | L180 | SUPERSEDED | WO 13i one planetary simulation; TODO §13 live planetary weather on the globe |
| 8.44 | K12 fights slow; carrier economy numbers are guesses | L181 | DROPPED/MISSING | See 1.19, 1.20 |
| 8.45 | K13 Windows end to end with real NATS under current build | L183-184 | IN PLAN | TODO §0 first box; §10 "Live NATS runs" |
| 8.46 | K14 extraction and sale with the economy on | L185 | DONE | H7 START_HERE L10 owner playtest ("Extract/unload/sell works"); CL L209-216 |
| 8.47 | K15 crash and power-loss tests | L186 | IN PLAN | TODO §6, §7 |
| 8.48 | K16 long idle-in-station runs | L187 | DROPPED/MISSING | Not in any plan |
| 8.49 | K17 two live test files (`diagnostics-live`, `geographic-weather-live`) not run | L188 | DROPPED/MISSING | Only the generic live-run item exists |
| 8.50 | Build 55 follow-up: live heat in battle; numeric battle radiation level | L58 | IN PLAN | BO step 6 (Heat/power service; Environment service) |
| 8.51 | Build 55 follow-up: crew leases feeding `sim.sortie.crew`; wire `crewStation` to the gateway | L58 | DONE | CL builds 53-54 (`intake.js`, `server.js` route, bridge) |
| 8.52 | Build 53 follow-up: skills kept across battles | L55 | SUPERSEDED | BO step 6 Crew: "skills from commands for one mission"; TODO §10 "skills earned from commands" |
| 8.53 | Build 53: hacking enemy stations (boarding only) | L55 | DROPPED/MISSING | Boarding is IN PLAN (BO step 11, TODO §10) but hacking is not itemised |
| 8.54 | Build 55: station destroyed when parts take hits ("applies once parts take hits") | L57 | IN PLAN | BO step 6 Damage service (parts, after a breach) |

### Detailed implementation plan (L190-211)

| # | Item | Source | Status | Evidence |
|---|---|---|---|---|
| 8.55 | Steps 1-8 (roles, leases, interior service, crew in battle, small-ship AI, F1/G2, E1, A4/A5) | L194-208 | see rows 8.1 to 8.21 | Steps 1, 2, 8 (A5) DONE; 3, 4, 6, 7 IN PLAN; D1 and A4 DROPPED/MISSING |
| 8.56 | Step 9: polish list H and persistence I in parallel | L209 | see 8.19 to 8.27 | Mostly IN PLAN |
| 8.57 | Each step checked with the full non-live test set (under 3 min) and a 1,000-ship tick timing, at most +0.5 ms per tick | L211 | IN PLAN | BO header "owner runs anything over 5 minutes"; `test.*` settings; budget stated per step in CL (e.g. build 52 L592) |

### Shelved items (L213-257)

| # | Item | Source | Status | Evidence |
|---|---|---|---|---|
| 8.58 | Build 56 not done: re-run the other-folder test suite (stopped at 3.5 min) | L236 | DROPPED/MISSING | Not in any plan (owner rule: Claude does not run long tests; owner run not requested) |
| 8.59 | Build 56 not done: check on the durable Mini MMO with NATS that weather keeps moving | L237 | SUPERSEDED | TODO §13 finding: build 56 interpolation covers only the old `wxClient` path; rework planned |
| 8.60 | Build 56 not done: owner's verdict on 30 Hz smoothness (`minResampleMs`) | L238 | SUPERSEDED | TODO §13 (all rates become runtime settings; adaptive rates; client interpolation on every layer) |
| 8.61 | Build 67 (interior of owned ships at zoom; not started) | L241-247 | IN PLAN | TODO §10 "Interior view in battle (shelved build 67)"; BO step 11; WO 13c. Note: CL "build 67" is now the fix-first build, so the number was reused |
| 8.62 | Build 68 buy ships (carrier first), unlimited test money, hangar placement by footprint | L249-250 | IN PLAN | TODO §10 "Buy ships in game, carrier first; test money; hangar placement in the builder (shelved build 68)"; BO step 6 hangar/admission |
| 8.63 | Shield glow by radiation zone (keep original shield colour visible) | L253 | DROPPED/MISSING | TODO §10 "Shield types" is a different idea. Not in any plan |
| 8.64 | Server tick cost (K0 second report): validate every Nth checkpoint; save per-tick changes, not a full copy | L254 | DONE | CL build 62 (`AMANN_FRAME_CHECK_EVERY` 100; slim proposal) and build 63 |
| 8.65 | Boarding on its own sub-bus (STATIONS design section 10, revised) | L255 | IN PLAN | TODO §10 "Boarding on its own sub-bus"; BO step 11; WO §9 |
| 8.66 | MassDrift bandwidth plan (shelved, owner: "not now") | L256 | IN PLAN | See 8.29 |

### Builds 57-66 "next" notes and persistence redesign (L258-603)

| # | Item | Source | Status | Evidence |
|---|---|---|---|---|
| 8.67 | Build 57 next: owner 2-minute Windows run with the timers; optional trace run | L264 | DONE (run) / DROPPED/MISSING (trace) | Result at L267-277; trace see 6.2 |
| 8.68 | Build 58 next: owner 2-minute run on a fresh folder | L287 | DONE | Result L290-302 |
| 8.69 | Build 58 P1 candidates: merge journal's 5 transactions (needs owner approval and crash tests); proposal canonical form | L288; L302 | SUPERSEDED | Owner chose the recorder redesign instead (L319-323); builds 61-63 |
| 8.70 | Build 59 next: owner 2-minute run (expect 13.3 ticks/s) | L309 | DONE | Result L312-317 |
| 8.71 | Build 59 note: trace captures need `ENABLE_TRACE.cmd` and `AMANN_TRACE_SECONDS=120` | L310 | DROPPED/MISSING | Same as 6.2 |
| 8.72 | Recorder: restore points, input log (R1-R3) | L324; L379-452 | DONE | CL builds 61-63 |
| 8.73 | Ledger as the single authority for fungible value, fsync each transaction | L325 | IN PLAN | BO step 7 (journal, hot log, money, cargo custody); TODO §6 |
| 8.74 | Anti-dupe rules 1-4 (one owner per item; unique command key; fencing; reconcile after restore) | L326-330 | IN PLAN | BO step 7 hot-log ids from the item's life (WO 13o), WO §5 "after a crash the value services check the hot log"; fencing in recorder (CL build 61) |
| 8.75 | Deferred crash tests for the redesign (kill each service at each step; retry storms; recorder far behind) | L335-347 | IN PLAN | TODO §6, §7 "Crash tests with the owner"; HB section 10; BO step 12 |
| 8.76 | Build 60: browser lobby/HUD lists still assume at most 8 people | L355 | IN PLAN | TODO §10 "Open roster... remove the 8-seat and 128-player caps"; BO 3.6 |
| 8.77 | Build 60: `AMANN_WORKERS` other than 2 untested | L355 | IN PLAN | TODO §2-§3 |
| 8.78 | Build 60 next: owner runs the virtual-player and load-ladder tools | L357 | DONE | Results L359-376 |
| 8.79 | Build 60 interim option: `AMANN_VALIDATE_EVERY` | L377 | DONE | Built as `AMANN_FRAME_CHECK_EVERY` (CL build 62) |
| 8.80 | Build 61: remove the duplicate slice check in `coordinator.js` in R2 | L392 | SUPERSEDED | Reduced to every 100 ticks (CL build 62); the recorder itself is replaced by the recovery stream (TODO §2, §8) |
| 8.81 | Build 63 limit 1: mining still takes the journal path every tick (settle per restore point) | L447 | DONE | CL build 65 (`AMANN_SETTLE=point`) |
| 8.82 | Build 63 limit 2: warning when the restore point is too old (`AMANN_RECORDER_WARN_S`) | L448 | DROPPED/MISSING | No grep hit in any plan; recorder itself is slated to be replaced, so possibly obsolete |
| 8.83 | Build 63 limit 3: economic command bound to a crashed tick is marked REJECTED though its effect committed | L449 | DROPPED/MISSING | Not in BO/TODO; command path is rebuilt (BO 3.4), so possibly obsolete: ask owner |
| 8.84 | Build 63 limit 4: hard-coded for 2 workers | L450 | IN PLAN | TODO §2 last box, §3 |
| 8.85 | Build 63 option: R4 settle mining per point; restore-point age warning; service tracking | L476 | DONE / SUPERSEDED | Settle: CL build 65; service table: CL build 66; R4 folded into M5 (L500) = BO step 7 |
| 8.86 | Build 63 option: copy-and-hash pass; MassDrift-style ghost exchange between workers | L477-480 | DONE | CL build 64: conductor no longer builds/hashes inputs, merges or clones frames; workers swap slices directly |
| 8.87 | Owner question: track where services run (service table) | L457-459; L578-588 | DONE | CL build 66 (Services table in `sim.perf` and HUD) |
| 8.88 | MassDrift alignment M1 (conductor as clock) | L484-485 | DONE | CL build 64 |
| 8.89 | M2 input stream and stateless validators | L486 | IN PLAN | BO 3.4; TODO §4 |
| 8.90 | M3 shards and coordinator | L487 | IN PLAN | BO 3.3, step 5; TODO §2, §3 |
| 8.91 | M4 recovery stream and per-worker takeover | L488 | IN PLAN | BO 3.5, step 5; TODO §2, §7 |
| 8.92 | M5 ledger fed from workers, service tracking | L489 | IN PLAN | BO step 7; TODO §6 |
| 8.93 | M6 crash tests with the owner | L490 | IN PLAN | BO step 12; TODO §7 |
| 8.94 | M7 visibility pods | L491; L507 | IN PLAN | BO step 9; TODO §5 |
| 8.95 | Owner decision 4 (where inputs wait; per-shard NATS subjects) "still open" | L508 | SUPERSEDED | WO 13n.1: one stream per purpose with per-slot/shard subjects; BO 3.1 |
| 8.96 | Owner answer: "no collision pods; visibility pods are M7" | L507 | SUPERSEDED | WO 13: collision on hold but supported; BO step 5 empty gated collision pod |
| 8.97 | New rule: all new performance screens link up with existing ones | L509 | DROPPED/MISSING | Not in `CORE_RULES.md`, BO, TODO (grep "link up" no hit); Services table work obeyed it (CL build 66, perf-history updated) |
| 8.98 | Build 64: commands still go through the conductor (M2); value path in conductor (M5); recovery restores every worker (M4) | L530-532 | IN PLAN | Same as 8.89, 8.92, 8.91 |
| 8.99 | Build 64 next fixes: value-tick counter; gateway stops waiting for economy | L550-553 | DONE | CL build 65 |
| 8.100 | Build 64 known: economy rides on every tick message | L533 | DONE | CL build 65 ("economy sent only when it changes") |
| 8.101 | Build 64 known: load ladder always measures the conductor tick; `gatewayMergeMs` not in `sim.perf` | L534-536 | SUPERSEDED | BO step 4 builds a new harness on real NATS (virtual workers) |
| 8.102 | Build 65 next: diagnose clock 16-pilot failure and the zero cargo-saves count in clock mode | L575-577 | IN PLAN (start-up fix built) / DROPPED/MISSING (zero count) | CL build 66 clock start-up fix (unverified); owner run is TODO §0. The "0 cargo saves in clock mode" question has no follow-up |
| 8.103 | Build 65 next: take the settlement save off the tick (background queue) | L577 | DONE | CL build 66 |
| 8.104 | Build 66 not run: journal process over real NATS; runtime-host spawn and health | L597 | IN PLAN | TODO §0 first box (owner run); BO 3.8 |
| 8.105 | Build 66: value queue drops the oldest when full | L600 | DONE | CL build 67 ("never drops value") |
| 8.106 | Build 66: `perf-overlay.test.js` not re-run after the Services table | L595 | DROPPED/MISSING | No item; tests are run by the owner |

---

## Counts per status

Counted from the status column of the tables above (rows with a split status such as "DONE (x) / IN PLAN (y)" are counted under the first status; "see rows" and "same as" rows are excluded).

| Status | Rows |
|---|---:|
| DONE | 77 |
| IN PLAN | 102 |
| SUPERSEDED | 34 |
| DROPPED/MISSING | 58 |
| Not counted (pointer rows: 4.1, 5.1, 5.2, 8.55, 8.56) | 5 |
| **Total rows** | **276** |

Three more rows have a DROPPED/MISSING part inside a split status (6.24, 8.67, 8.102: the trace run and the zero-cargo-saves question), so 61 rows feed the list below. Many "IN PLAN (partial)" rows also hide an unplanned detail (1.29, 3.20, 3.29, 7.10, 7.20, 7.21, 7.23, 7.25); those details are in the list too.

A strictness note: about a third of the IN PLAN rows point at TODO §10 ("Backlog and wish list"), which says these items are "not yet scheduled" and have no BO step. They count as IN PLAN because they are to-do boxes, but they are not scheduled.

---

## Missing from the current plan

Every DROPPED/MISSING item, with a one-line suggestion. "Add to to-do" means a new box in `TODO_MASSDRIFT_COMPLIANCE.md`; "ask owner" means a design or scope decision first; "obsolete" means the item looks overtaken by the rebuild.

**Add to to-do (concrete work that nothing tracks)**

| Rows | Item | Suggestion |
|---|---|---|
| 8.4 | Size step 5 to 4 times the area (owner decision 2026-12-07; data still says 5) | Add to to-do under BO step 2 (data libraries). Also reconcile with WO 13g size names |
| 3.14 | Cargo hold reservation when two crystal owners feed one hold | Add to to-do under TODO §6 / BO step 7 (world-object single writer plus cargo custody) |
| 3.16 | Encase chance is always 100% (CRM §3); intact-part survival odds | Add to to-do under BO step 7 world-object service (WO 13e wants a chance) |
| 3.8 | Worker/process isolation, authenticated responses, shared secrets | Add to to-do (security pass); only the admin-role lock exists |
| 3.31 | Expandable orbital storage | Add to to-do under BO step 8 / station shop |
| 3.7, 7.24 | Browser/GPU visual validation; launch exhaust/smoke/heat effects | Add to to-do under TODO §10 "Weather and graphics" (owner runs the GPU checks) |
| 7.9, 8.27 | Zero-player surface and idle throttle (world, weather and wrecks continue; ledger separate) | Add to to-do under BO step 7/12; note WO 13o "no pause" already rules out stopping the world |
| 7.15 | Bay authorization check (legacy `dockOwn` path) | Add to to-do under BO step 6 hangar service |
| 7.19 | Storage growth (bytes/tick/hour), recovery time reporting | Add to to-do as a BO step 4 measurement |
| 8.23, 8.49, 8.48 | Live runs never done: install owned part in a Rook, restart mid-repair, long idle-in-station, `diagnostics-live` and `geographic-weather-live` | Add to to-do under TODO §10 "Live NATS runs and crash tests" as named checks |
| 8.39 | Atomic part/tile move (remove then place can lose the item) | Add to to-do under BO step 6 garage service |
| 8.53 | Hacking enemy stations (boarding only) | Add to to-do under TODO §10 boarding line |
| 8.97 | Rule: new performance screens link up with existing ones | Add one line to `CORE_RULES.md` or BO rules |
| 2.3 | Fold SWEEP2 "missing" rows into the to-do | Add a to-do box; pick the sweep groups that matter (decision for owner) |
| 2.27 | Mark "bible only, unverified" claims in `MASSDRIFT_REFERENCE_ARCHITECTURE.md` | Add to to-do under TODO §1 clean-up (or confirm `MASSDRIFT_BIBLE_COMPARISON` covers it) |
| 8.102 (part) | Why clock mode showed 0 cargo saves in 60 s | Add to the TODO §0 owner-run checklist: check the settle counter after the build 66 run |
| 3.5 | Ascent flight design (the 12-second test ascent is an abstraction) | Add to to-do under BO step 8 Drop flow (there is only a descent step) |
| 1.27 | Plan-change rules at helper boundaries (decision 31) | Add under the TODO §10 fractal-fleets line |

**Ask the owner (design or scope decision first)**

| Rows | Item | Suggestion |
|---|---|---|
| 1.1, 1.2 | What REP gates besides commanding; what Level unlocks | Ask owner, then record in the rundown |
| 1.4 | Size-class counters and exceptions | Ask owner (ties to the collision table "?" cells in WO §10) |
| 1.6 | Final ship names | Ask owner (placeholders still in `core-fleet.pack.json`) |
| 1.8 | Turn length for turn mode | Ask owner when turn mode is scheduled |
| 3.17 | Unsuccessful-delivery-attempt predicate, approach threshold, fee-release timing | Ask owner with the contracts rules (first loop is Defend) |
| 3.18 | Delivery-contract rules (airdrop at release, heavy cargo, amendments, all-or-nothing fee) | Ask owner; add a "Haul" contract spec after the Defend loop |
| 3.25 | Field composition table (native/core/emitter), 17% halving shown, effective percentages in the UI | Ask owner for the table, then add under BO step 6 environment service |
| 3.30 | Docking another player's ship needs request and acceptance | Ask owner (relates to multi-ship boarding, WO 13) |
| 8.14, 8.15 | Small ships remote-steered only, AI shoots only; planet disrupts advanced AI | Ask owner whether still wanted (WO 13g changed crew and AI-module rules) |
| 8.30 | Crew repair reach: cost or no field repair | Ask owner (needs interior service first) |
| 8.63 | Shield glow by radiation zone | Ask owner; fold into the TODO §10 "Shield types" idea |
| 7.29 | Ancient crystals, honor bids, crystal maturation, real-money concepts | Ask owner: park explicitly or drop |
| 1.19, 1.20, 8.44 | Slow fights; carrier economy numbers are guesses | Ask owner for a balance pass at the first full game loop test (BO step 8) |
| 6.19 | Adaptive interaction sharding / "gravity" placement (H2 glossary) | Ask owner: WO 13m.1 chose slot-time balancing; confirm gravity placement is dropped |
| 1.11 | Distance-map update levels (decision 25 revisit) | Ask owner: probably obsolete once workers are rewritten, or add a to-do |
| 7.13 | Mac test | Ask owner whether Mac is still a target |

**Obsolete or low value (confirm, then close)**

| Rows | Item | Suggestion |
|---|---|---|
| 1.17 | `docs/design/` notes per system | Obsolete: WO, HB and the rundown now serve this; confirm |
| 1.21, 8.35 | First `hello` lacks seed/mode | Obsolete after the gateway rewrite (BO 3.6); close |
| 8.37 | One-time 81 ms fit spike | Obsolete unless seen again; close |
| 8.38 | One walk-view browser crash | Close unless it recurs; the interior view is rebuilt in BO step 11 |
| 8.22 | Canvas for very large grids | Fold into the interior-view rebuild (BO step 11) or close |
| 8.58 | Re-run the other-folder test suite | Owner-run item; add to TODO §0 or close |
| 8.82, 8.83 | Restore-point age warning; command REJECTED mis-mark | Obsolete: recorder and the conductor intake are replaced (BO 3.4, 3.5); confirm |
| 8.106 | Re-run `perf-overlay.test.js` after the Services table | Add to the next owner test run or close |
| 6.1, 6.2, 6.3, 6.5, 6.8, 6.24 (trace part), 7.31, 8.67 (trace part), 8.71 | NATS Monitor V3.1 work (trace run, schema, queue instrumentation, topology viewer) | Ask owner whether the monitor is still wanted. If yes, add a to-do; BO 3.8 health reports do not replace per-message tracing. If no, mark obsolete |

All 61 DROPPED/MISSING rows appear above.

---

## Other findings (not handoff next steps, but found while auditing)

1. **Build 67 may have broken saved worlds.** It edited `sim.js` (`git show 18c75f3`). H2 L90 and CL build 60 both say `sim.js` is part of the save fingerprint, so old data folders should be refused. The build 67 CHANGELOG entry has no "needs a fresh data folder" note. Check before the owner runs it on an existing folder.
2. **TODO §10 line 109 is stale:** "WebGL weather path" is listed as open but `shared/wx/gpu.js` exists and was built (CL build 56, 2026-11-23 shader polish).
3. **BO step 0 versus TODO §0:** BO calls the build 66 owner run optional; TODO §0 lists it as the first unticked owner action; H2 puts it first in the order of work.
4. **CRM fix-first item 2 is not in BO step 1.** "The browser decides enemy visibility" (CRM §2) is covered only later by visibility (BO step 9), while step 1 carries items 1, 3 and 4.
5. **TODO §12 does not hold the sweep results.** H2 L28 asked for the real MISSING items to be folded into the to-do. SWEEP2 alone lists about 967 missing rows, and TODO §12 has a pointer plus 5 boxes. This audit's list below is only the part reachable from the handoffs.
6. **Build number reuse:** PW promised "build 67 = interior view" and "build 68 = buy ships" (after several renumberings). CL build 67 is now fix-first, so those shelved builds need new numbers when scheduled.
