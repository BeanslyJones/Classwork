# Decisions register (Amann Assault / Mini MMO)

**Built:** 2026-12-11, from `docs/index_build/decisions_extract.md` (the "Decisions" lists of nine readers who read all 273 docs), `docs/WORK_ORDER_TARGET_ARCHITECTURE.md` sections 13a-13r, `docs/CORE_RULES.md`, direct re-reads of `MASTER_GAME_BIBLE_R13.md` lines 640-860 and `CIRCULAR_DROP_BUS_SPEC.md` lines 280-350, and `docs/INDEX.md`.

## 1. How this register works

**Purpose.** One place that lists every owner decision, ruling or approved choice, with where it was said and whether it still holds. Reviewer recommendations, Claude's own proposals and open questions are **not** listed unless the owner approved them (for example by "use your suggestions", WO 13j and 13q).

**Rule: newest decision wins.** When two owner decisions on the same topic disagree, the newer one holds. The older one stays listed, marked `SUPERSEDED by <id>`, so the history is never lost. WO 13m-13r (2026-12-11) override everything older. Where two current decisions disagree and no newer ruling settles it, the pair is listed in section 4 for the owner, not guessed.

**Status values.** `CURRENT` = holds today. `SUPERSEDED by <id>` = replaced; read the newer entry. `CURRENT (conflict X-nn)` = holds today but disagrees with another current entry; see section 4.

**How to add a decision.**
1. Find the area (section 3) and take the next free id in it (for example `ARC-071`). Never reuse or renumber an id.
2. Write: date (`YYYY-MM-DD`; if the owner gave no date, write `undated (source dated YYYY-MM-DD)`), the decision in the owner's own words as closely as possible, the source doc path plus line or section, and the status `CURRENT`.
3. If it replaces an older entry, change the older entry's status to `SUPERSEDED by <new id>` and add "Supersedes <old id>" to the new entry. Do not delete the old entry.
4. If it replaces text in another doc, add a row to section 5.
5. If it settles a conflict in section 4, mark that conflict `SETTLED by <id>`.
6. A change to a core rule (CR-1..CR-16) needs the owner's explicit approval written into `docs/CORE_RULES.md` with a date; record it here too.

**Source abbreviations** (full paths; "L" = line, "s" = section):

| Short | Path |
| :--- | :--- |
| WO | `docs/WORK_ORDER_TARGET_ARCHITECTURE.md` |
| CR | `docs/CORE_RULES.md` |
| GDR | `docs/GAME_DESIGN_RUNDOWN.md` |
| HB | `docs/HANDOFF_DESIGN_BRIEF.md` |
| BO | `docs/BUILD_ORDER_2026-12-11.md` |
| PDU | `docs/PLAN_DOCS_UPDATE_2026-12-11.md` |
| SW | `docs/EGM_SCENARIO_WALKTHROUGH_2026-12-11.md` (D-items accepted by WO 13q) |
| SR | `docs/EGM_SCALABILITY_REVIEW_2026-12-11.md` (fixes accepted by WO 13q) |
| TODO | `docs/TODO_MASSDRIFT_COMPLIANCE.md` |
| H1209 | `docs/HANDOFF_2026-12-09.md` |
| H1122 | `docs/HANDOFF.md` |
| SS | `docs/SESSION_SUMMARY_2026-12-09.md` |
| WK | `docs/EGM_WEEK_REVIEW_2026-12-09.md` |
| EPR | `docs/EGM_PROJECT_REVIEW_2026-12-09.md` |
| MDA | `docs/MASSDRIFT_ALIGNMENT_DESIGN_2026-12-07.md` |
| MDR | `docs/MASSDRIFT_REFERENCE_ARCHITECTURE.md` |
| SM | `docs/MASSDRIFT_SERVICE_MAP_2026-12-10.md` |
| ST8 | `docs/EGM_STAGE8_MASSDRIFT_CONFORMANCE_2026-12-09.md` |
| BSM | `docs/BACKLOG_SWEEP_MERGED_2026-12-10.md` |
| PW | `docs/PENDING_WORK_2026-12-07.md` |
| RL | `docs/RECORDER_LEDGER_DESIGN_2026-12-07.md` |
| SIB | `docs/STATIONS_IN_BATTLE_DESIGN_2026-12-07.md` |
| CWS | `docs/CREW_WALKING_AND_STATIONS_2026-12-07.md` |
| IDR | `docs/INTERIOR_DAMAGE_REPAIR_AND_VISIBILITY_2026-11-30.md` |
| PWL | `docs/PLANETARY_WEATHER_LAYERS_PLAN_2026-12-04.md` |
| WMMO | `docs/WEATHER_IN_THE_MMO_PLAN_2026-12-03.md` |
| MPC | `docs/design/MULTIPLANE_COMBAT_2026-12-10.md` |
| WOP | `docs/WORKER_OFFLOAD_PLAN_2026-12-10.md` |
| NPT | `docs/NEXT_PHASE_REVIEW_TARGET_2026-11-29.md` |
| LN | `docs/LATER_NOTES_2026-11-29.md` |
| SCG | `docs/SHIP_COMPONENTS_AND_GARAGE_REQUIREMENTS_2026-11-29.md` |
| SCB | `docs/SHIP_COMPONENT_BIBLE_V0_2026-11-29.md` (same text in `mini_mmo/Amann_Mini_MMO_V1/docs/`) |
| SCPH | `docs/SMALL_CRAFT_PARTS_MANEUVERS_AND_HEAT_2026-11-30.md` |
| FD | `docs/FLEET_DOCTRINE_V0_2026-11-30.md` |
| PA | `docs/POLISH_AUDIT_AND_PLAN_2026-11-30.md` |
| MEM | `docs/notes/CLAUDE_MEMORY_NOTES_2026-12-09.md` |
| DEC | `DECISIONS.md` (repo root; section numbers §1-§31) |
| SWA / SWB / SWD / SWE | `docs/sweep/part_A.md` / `part_B.md` / `part_D.md` / `part_E.md` |
| SWF / SWH | `docs/sweep2/part_F.md` / `docs/sweep2/part_H.md` |
| ADD | `docs/handoffs_uploaded/archive_2026-11-29/02_Reference_Documents/Amann_Assault_Bible_Addendum_2026-11-28_History.md` |
| PDH | `docs/handoffs_uploaded/archive_2026-11-29/06_Next_Agent/Playback_Decision_History.md` |
| EH | `docs/handoffs_uploaded/Amann_Assault_Engineering_Handoff_2026-12-07.md` |
| BIB | `mini_mmo/Amann_Mini_MMO_V1/docs/MASTER_GAME_BIBLE_R13.md` |
| MI | `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/Master-interview.md` (answers restated in `Master-interview-v15.md`) |
| CDOR | `mini_mmo/Amann_Mini_MMO_V1/docs/CIRCULAR_DROP_OWNER_RESOLUTIONS.md` |
| MMH | `mini_mmo/Amann_Mini_MMO_V1/docs/HANDOFF.md` |
| OR25 | 2026-11-25 owner rulings 1-7 and decisions in `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/current/Owner-review.md` (restated verbatim in `review/prior/Owner-review.md`, `Game-bible.md`, `Architecture-bible.md`, `Compatibility.md`, `Decision-registry.md`, `Future-feature-registry.md`, `Integration-plan.md` and `review/current/Integration-plan.md`) |
| R11 / R13R / R14 / R15 | `mini_mmo/Amann_Mini_MMO_V1/docs/PERSISTENCE_R11.md` / `R13_ROADMAP_EXECUTION.md` / `R14_MAP_DROP.md` / `R15_INTEGRATED_SORTIE.md` |
| MV1 | `mini_mmo/Amann_Mini_MMO_V1/docs/MINI_MMO_V1_2026-11-29.md` |

Re-read notes: `MASTER_GAME_BIBLE_R13.md` L640-860 holds the owner's career/journalist/provenance vision (s17), rank/bounty directions (s18), the 2026-11-23 missions-and-contracts decision (L814-826) and the R14/R15/2026-11-29 notes; all are recorded below. `CIRCULAR_DROP_BUS_SPEC.md` L280-350 is engineering text (tick attempts, bootstrap fixtures, B7 repairs) with no owner ruling in it.

---

## 2. Core rules (frozen, owner 2026-12-10; source `docs/CORE_RULES.md`)

These hold at all times. A change needs the owner's explicit approval written in `CORE_RULES.md` with a date. Wording copied unchanged.

**A. The MassDrift layout is frozen**
- **CR-1. One conductor.** It starts each tick, collects every service's "done", and hands a dead worker's shards to another worker. Nothing else, ever.
- **CR-2. One coordinator role** (run as copies). It starts service copies and places shards. Nothing else, ever.
- **CR-3. Workers do only MassDrift's worker job:** simulate their shards' ships in the two-step tick (apply, then calculate) and swap slices. Nothing else, ever.
- **CR-4. Everything else is its own service,** run as many copies as needed: gateways, validators, visibility, inputs store, raw-inputs stream, recovery stream, and every one of our own features.
- **CR-5. Ships are sharded by player.** Shards move between workers only at a tick boundary, by MassDrift's mechanism (recovery stream plus inputs store).
- **CR-6. Inputs flow one way:** client, then gateway, then raw-inputs stream, then validator, then inputs store or worker. State flows back: workers, then gateways, then players.
- **CR-7. NATS and JetStream** carry all messages and streams.

**B. Adding anything new**
- **CR-8. A new feature is a new service,** never extra work for the conductor, coordinator or workers.
- **CR-9. Services are easy to add; overloading one is not allowed.**
- **CR-10. If a feature seems to need a change inside the workers' simulation,** stop and get the owner's decision first.
- **CR-11. Anything not in MassDrift is labelled "our gap-fill"** and needs the owner's approval.

**C. Scale**
- **CR-12. Built for thousands of players.** No service may become a bottleneck. Every service reports its load (time per tick, queue depth, messages per second).
- **CR-13. Everything is scalable and modular.** Every part can run as more copies, be swapped out, or be moved to another core or machine without a rewrite.
- **CR-14. Nothing is hard-coded.** Every count, size, limit, timeout, rate and threshold is a setting with a default, so changing it never means redoing code. This covers worker, shard, seat and player counts, tick length, batch sizes, retention windows and caps. Small shards are the default.

**D. Value safety**
- **CR-15. Money and items count only once saved** to the JetStream hot log, each with a unique event id. Duplicates are rejected. Pending items cannot be used.

**E. Game**
- **CR-16. Weather is emergent.** Performance comes first.

**Clarifying notes (2026-12-11, from owner decisions in WO 13m-13q; the rules above are unchanged)** — copied unchanged:
- **Rule 1, "every service's done":** read as MassDrift's tick-gated pods only: workers, collision and visibility. Validators, gateways and every helper service work outside the tick and never make the world wait (WO 13o; MassDrift reference section 3). The tick-start message also carries the map version and "last good tick", both copied from what the conductor already holds (WO 13l.5, 13o). The conductor copies the coordinator's takeover lists and never picks a worker itself.
- **Rule 2:** "places shards" includes placing slots (WO 13m.1). Early warning is read from the worker health watcher, its own service (WO 13l.8).
- **Rule 3:** MassDrift's combat job includes movement, firing, cooldowns, ammo, projectiles, hit claims, and hull, shields, energy and armour layers (WO 13p). Two owner-approved additions under rule 10: the attach rule for docked or boarding ships, and breach detection (WO 13o). Part damage after a breach is the damage service's job.
- **Rule 5:** players are hashed into small slots grouped into shards; a crash moves whole shards, a planned move can move one slot, by the same recovery-stream path (WO 13m.1). A live single ship never moves on its own.
- **Rule 7:** one stream per purpose with per-slot or per-shard subjects, as MassDrift; the partition count is a setting, default 1 (WO 13n.1).
- **Rule 12:** the scale target is `scale.targetPlayers` (default setting 12,000), proven by the test ladder in WO 13n.3.

Restated (no new content) in: H1209 L3, L84-89; BO L6-8; TODO L112; `mini_mmo/Amann_Mini_MMO_V1/prototypes/02-combat/READ_FIRST_ARCHITECTURE.md` L3; MEM L8, L10.

---

## 3. Decisions by area

### 3.1 Architecture & server (ARC)

| ID | Date | Decision | Sources | Status |
| :--- | :--- | :--- | :--- | :--- |
| ARC-001 | 2026-12-07 (restated 12-09, 12-10) | MassDrift is the reference design and the core: "do it exactly how mass drift does it". The server is rebuilt to copy it; any difference must be stated and justified. Our own features are built on top and kept, not given up. | MDA L3; PW L483; H1209 L40, L84; EPR L64; WO s10; MDR L36 | CURRENT |
| ARC-002 | 2026-12-10, refined 2026-12-11 | Conductor does what MassDrift's does: starts each tick, waits for the tick-gated acks only, and on an ack timeout gives a dead worker's shards to the targets the coordinator listed. It never picks a worker itself. The tick-start message carries the map version and "last good tick" (one number each, no new job). Settles the source conflict flagged in ST8 L5. | WO s1, s13 L167, 13l.5, 13o; CR notes; BO L6; HB L5, L92; PDU L11; TODO L11; SWA L31 | CURRENT |
| ARC-003 | 2026-12-09 | Keep the conductor to one job and never add work to it; per-tick durability, journal, intake and value work move to other services. Workers grow and shrink dynamically, MassDrift style. | SS L16-17; MDA L359-360; MEM L8; MDR L37; SWB L263 | CURRENT |
| ARC-004 | 2026-12-11 | Standby conductor: yes. A standby conductor waits; a small supervisor restarts the conductor or promotes the standby, and play resumes from the last good tick. | WO 13r.1 | CURRENT |
| ARC-005 | 2026-12-11 | Tick gating follows MassDrift: only workers, collision and visibility gate the tick. Validators, gateways, contracts, money, journal and all helpers work from their queues outside the tick and never make the world wait. | WO 13o, 13q (D3.3); CR note 1; GDR L111-112, L617; HB L210; PDU L10 | CURRENT. Supersedes ARC-006 |
| ARC-006 | 2026-12-11 | Every service acks each tick and the conductor waits for all of them (WO 13m item 3). | WO 13m.3 | SUPERSEDED by ARC-005 |
| ARC-007 | 2026-12-08 (restated 12-10, 12-11) | Tick length 75 ms, kept as the setting `tick.ms` (1000/75 = 13.3 ticks per second). The faster-than-MassDrift tick is a deliberate divergence. | MDA L141; SS L11; H1209 L136; WO 13, 13p; HB L356; TODO L10; SWA L70; BIB L6, L228 (2026-11-23 target); R13R L29 | CURRENT. Supersedes the "low tick 2-10 Hz" idea (SWD L364) |
| ARC-008 | 2026-12-11 | Every timing is written in ticks; tick budgets are percentages of `tick.ms`; ms appear only as "at 75 ms ticks". | BO L9; PDU L14; WO header; SR Part H item 6 (via 13q) | CURRENT |
| ARC-009 | 2026-12-11 | The conductor's tick number is the game clock. Every record carries its tick plus a wall-clock time; no service converts timestamps to ticks; off-tick services stamp the latest tick seen plus their own sequence number. | WO 13o | CURRENT |
| ARC-010 | 2026-12-11 | Last good tick: tick N is safe once the conductor has every tick-gated ack for N; it rides in the next tick-start message. Services that create anything (wrecks, crystals, cargo, captures, contract steps) and the journal act only on ticks at or before last good. [OURS - gap-fill] | WO 13o; SW D3.1 (13q); HB L161 | CURRENT |
| ARC-011 | 2026-12-11 | No pause in the MMO. If weather fails, the last rad map and storms stay frozen and an alarm is raised. | WO 13o, 13q (D4.5); GDR L129, L624, L640 | CURRENT. Supersedes ARC-012, ARC-013, ARC-014 |
| ARC-012 | 2026-11-25/26 | Pause the whole planet (movement, combat, mining, energy drain, extraction countdown, window clock) on a weather-service or authoritative failure, with a short synchronised countdown before resuming. | MI answers 28, 35, 47 (L162, L189, L218); CDOR CD-RADIATION-01 L39; MMH L122; `egm-notes/review/Review-consolidated.md` L49 | SUPERSEDED by ARC-011 |
| ARC-013 | 2026-11-25 | On broker or authoritative-server failure, pause affected play with an error until recovery, then process accepted commands oldest first. (Answer 49-52 "weather loss freezes last state" was itself replaced by answer 28.) | MI answers 14-16, 57-61 (L13, L40); SWH L169, L207, L212 | SUPERSEDED by ARC-011 (non-gated services now queue and recover per ARC-048) |
| ARC-014 | 2026-12-11 | Contract timers pause with the world (SW D4.6). Moot because the world never pauses. | SW D4.6 (13q) | SUPERSEDED by ARC-011 |
| ARC-015 | 2026-12-08 (frozen 12-10) | Ships are sharded by player, not by location zone; no worker per plane; no altitude or geographic ownership replacing player sharding (any geographic placement would be a separate approved policy). | CR-5; MDA L138; SWA L84; `docs/BACKLOG_SWEEP_2026-12-10.md` L35; MPC L19 | CURRENT. Supersedes ARC-016 |
| ARC-016 | 2026-11-23 | Mobile elastic fleet-following worker ownership and mobile logical fleet territories are the approved direction. | BIB L76, L136, L147, L270 | SUPERSEDED by ARC-015 |
| ARC-017 | 2026-12-11 | Small slots: players are hashed into many small fixed slots (`slots.count`, default 4,096, a new-world-only setting), grouped into shards. A slot holds a player's ships and everything they fired, so its load swells when they fire. Balancing uses each slot's measured tick time, not ship count; a heavy slot can move alone to a lighter worker. [OURS - gap-fill] | WO 13m.1, 13q; CR note 5; HB L61, L71, L363; PDU L6; GDR L109 | CURRENT. Supersedes ARC-019, ARC-020, ARC-021 |
| ARC-018 | 2026-12-11 | Slots are not pre-allocated: a slot is only a label on a player and its data grows and shrinks. When a worker nears its headroom limit (tick time, memory, queue depth; settings) it reports via the health watcher, and the coordinator starts another worker and moves some slots to it, within cascade limits. | WO 13r.6 | CURRENT |
| ARC-019 | 2026-12-09 | Small shards (5-10 pilots) are the default; shard size is a setting; no hard-coded counts anywhere. | WK L47; ST8 L37; `docs/MASSDRIFT_BIBLE_COMPARISON_2026-12-09.md` L40; H1209 L67; SWA L173 | SUPERSEDED by ARC-017 (the "no hard-coded counts" part lives on in CR-14) |
| ARC-020 | 2026-12-08/09 | Shards as a setting: each player's whole fleet in one shard (player number mod `AMANN_SHARDS`), default 72, split evenly across workers. | MDA L138; SS L8 | SUPERSEDED by ARC-017 |
| ARC-021 | 2026-12-10 | Shard size: copy MassDrift for now (dozens of shards), as a setting. | WO 13 L173; SWA L12; SWD L328 | SUPERSEDED by ARC-017 |
| ARC-022 | 2026-12-11 | A crash moves whole shards; a planned move can move one slot (a player's ships together); a single live ship never moves on its own. Planned moves always load from the recovery stream. | WO 13l.6 (as amended by 13m.1), 13l.7; CR note 5; HB L73, L474 | CURRENT. Supersedes ARC-023 |
| ARC-023 | 2026-12-11 | Moving single ships between shards: for now only whole shards move. | WO 13l.6 | SUPERSEDED by ARC-022 |
| ARC-024 | 2026-12-11 | Crash wait 3 ticks (`tick.ack.deadTicks` 3, about 225 ms at 75 ms ticks), plus worker health indicators. | WO 13l.1; HB L357 | CURRENT |
| ARC-025 | 2026-12-11 | After a crash: snap (MassDrift's one-tick flash) for the frozen slots. | WO 13l.2; HB L191 | CURRENT |
| ARC-026 | 2026-12-11 | Move-back needs both the MassDrift 150-tick rule and one minute of up-time; a spare that took over is promoted and keeps its slots (`handoff.promoteSpare` on). | WO 13l.3; HB L192, L194, L386 | CURRENT |
| ARC-027 | 2026-12-11 | The shard map (and slot map) is stored in JetStream key-value (bucket `shardmap`) so a restarted conductor can find it. The map keeps shards as its unit plus a small slot-to-shard record that changes only on a slot move. | WO 13l.4; HB L83, L145; SW D3.5 (13q) | CURRENT |
| ARC-028 | 2026-12-10 | Hand-off: start with MassDrift's reassign-and-load (`handoff.mode` default `reassign-load`); the two-step prepare-then-commit is the fallback. | WO 13c; HB L240, L389 | CURRENT |
| ARC-029 | 2026-12-11 | Takeover targets are computed per shard by the coordinator; the conductor only copies them (no "map order" pick). If every target is dead (orphaned shard), the coordinator flags it and starts a new worker; no new conductor job. | SR Part D and Part H item 7 (13q); WO 13r.5; PDU L11 | CURRENT |
| ARC-030 | 2026-12-08, refined 2026-12-11 | Recovery is MassDrift's way: a recovery slice every tick, last 8 kept per worker, in one recovery stream, with each slot's part labelled by its own subject so a worker taking over reads only that part (same stream, finer labels, not a new store). File storage, no sync to disk per message. | MDA L136; SS L6; PW L501; MEM L20; WO s3, 13n.1, 13r.6; HB L126, L370; SWA L26; SWB L157 | CURRENT. Supersedes ARC-031, ARC-032 |
| ARC-031 | 2026-12-07 | Recorder restore points: 1 tick saved per second, keep 5 (5 s window); a restore point 5-10 s old is acceptable. | RL L17, L124 Q1; PW L380-384; MEM L19 | SUPERSEDED by ARC-030 |
| ARC-032 | 2026-11-29 | Restore = crash recovery only, a rolling ring of X = 5 frames overwritten in place. | MEM L16 | SUPERSEDED by ARC-030 (the "rolling window, not history" principle still holds) |
| ARC-033 | 2026-12-11 | Streams follow MassDrift: one stream per purpose (for example raw inputs, combat recovery) with per-slot or per-shard subjects; never split. The partition-count setting stays at 1 and is raised only if a measurement shows a stream leader is the limit. Still one bus. | WO 13n.1, 13q; CR note 7; HB L116, L366 | CURRENT. Supersedes ARC-034 and SR finding 2 / Part H item 2 (not adopted) |
| ARC-034 | 2026-12-11 | Stream partitions by slot group on the same bus, count a setting default 1 (Claude's call, owner deferred). | WO 13m.2 | SUPERSEDED by ARC-033 |
| ARC-035 | 2026-12-08 | JetStream on in nats-server. | MDA L140; SS L10; SWA L71; SWB L160 | CURRENT |
| ARC-036 | 2026-12-08 | Inputs store: JetStream key-value, in memory, key `<shard>.<ship>`, latest input per ship overwrites ("buffer the last input of every ship and overwrite"); one-off commands go to a stored queue and are never overwritten. Intents store sits behind one put/get/scan interface; a Valkey backend may come later for a Linux server. | MDA L166, L171-172; SS L9; SM L14; SWA L21-23 | SUPERSEDED in part by ARC-077 (the key is `<slotId>.<shipId>`) |
| ARC-037 | 2026-12-10 | Inputs: player -> gateway -> raw-inputs stream (stored) -> stateless validator -> inputs store -> owning worker. One-off commands (launch, dock, buy, take a station) go from the validator to the owning service, never straight into a worker, and reach the worker as a change packet; only fast ship one-offs (dodge, release, refocus) use the one-off store. Rejected inputs go to the anti-cheat stream. | WO s2, 13p | CURRENT (settles SR Part G item 11) |
| ARC-038 | 2026-12-11 | The validator's first-pass fire checks (off cooldown, has ammo) are a configurable list that reads the latest slice (maybe a tick old); the owning worker re-checks and has the final say. | WO 13p | CURRENT |
| ARC-039 | 2026-12-11 | Workers keep only MassDrift's combat job: movement, firing, weapon cooldowns, ammo, projectiles and missiles in flight, hit claims, applying hits to hull, shields, energy and armour layers (breach detection), the two-step tick and slice swap. Owner-approved additions under CR-10: the attach rule and breach detection. Part damage is not a worker job. (Keeps the conductor-coordinated APPLY/CALCULATE barrier of BIB L9, 2026-11-23.) | WO s1, 13p, 13o; CR note 3; BO L6 | CURRENT |
| ARC-040 | 2026-12-10 | Everything else leaves the workers: mining, crew, deployment, the fingerprint and the garage fit move off them; heat, power, abilities and bursts are ship attributes switched by what is inside the ship, handled by a service. Changes reach a worker only as inputs, only when something changes. | WO 13 L168-169; WOP L2; GDR L400 | SUPERSEDED in part by CMB-102 (weapon heat level stays on the worker) and CMB-106 (cooldowns, uses, activations and power tracked on the worker) |
| ARC-041 | 2026-12-11 | Change packets: slower helper services (crew, damage-after-breach, heat/power, radiation, garage stats, hangar, missile lock) publish small packets on the slot's change subject, each with `applyAtTick` and a unique id. At the next apply step each worker reads only its slots' packets and applies them once, in MassDrift order (hit claims, damage, kills, service changes). No central collector. Delay one or two ticks; damage uses hit tick + `damage.delayTicks` (default 2); a late packet applies on arrival and counts a lateness metric. A worker reads only the inputs store, the recovery stream, other workers' slices and its own slots' change packets. | WO s4, s7, 13p; SW D2.2 (13q); HB L147-157 | CURRENT |
| ARC-042 | 2026-12-11 | Attach rule: docked and boarding ships stay on their own workers. A docked ship stores "attached to host X at offset and orientation"; every worker and client derives its position from the host's pose each tick. It keeps its own hull, energy and crew. Owner-approved (CR-10). Co-locating docked slots on the host's worker (SW D5.1) is rejected. | WO 13o, 13q; BO L49; HB L285; TODO L172 | CURRENT |
| ARC-043 | 2026-12-10/11 | Coordinator: starts and stops service copies; places slots and shards; adds workers under load and removes them when quiet; moves slots back after a set time; checks load every `coordinator.loadCheckTicks` (default 40). Early warning is read from the health watcher, not computed here. | WO s3; CR note 2 | CURRENT |
| ARC-044 | 2026-12-11 | Coordinator copies: one active placer per scope, held by a lease; other copies stand by or do service spawning. | SR finding 5, Part H item 5 (13q) | CURRENT |
| ARC-045 | 2026-12-11 (early warning first asked 2026-12-09) | Worker health watcher is its own service (not the conductor or coordinator): reads every worker's tick timings and heartbeats, keeps a rolling baseline per worker, flags workers that lag or get worse (time to "done" median and tail, trend, late or missed acks, memory growth, GC pauses, CPU, backlog, errors). Levels green / yellow / orange / red in the Services table. It tells the coordinator, which decides drains to the warm spare. If all workers slow together, that is load: add a worker, do not drain. All thresholds are settings (`health.*` replaces `warn.*`). | WO 13l.8; PDU L13; HB L253-260; MDA L477; SS L48 | CURRENT |
| ARC-046 | 2026-12-10 | One warm spare worker (`spares.count` default 1); test warming it up, shutting it down and moving shards to it. With early warning, the spare starts copying a warning worker's shards ahead of time. (MI answers 14-16 of 2026-11-25 already asked for a warm replacement worker and instability reports.) | WO 13 L174, 13c; TODO L12, L59; HB L392; PDU L13; SWA L34-35; MI L13 | CURRENT (settled by X-14). Supersedes ARC-047 |
| ARC-047 | 2026-12-09 | Standby copies not decided; default off as a setting; first check whether swapped slices already give a free standby. | WK L49; SWA L177; H1209 L127-133 | SUPERSEDED by ARC-046 |
| ARC-048 | 2026-12-11 | Every service type sits behind a queue (JetStream durable consumer) and reports health like the workers. Miss 1 tick: work stays queued (`service.missTicksHold` 1). Miss a 2nd: queued work goes to other copies (`missTicksHandOut` 2). Still silent: flagged; the coordinator restarts or replaces it. Near a load limit: request another copy. Cascade limits: max new copies per minute, max share restarting at once, cool-down, global copy cap, back-off when everything slows. All thresholds are settings. Every new feature uses this shared service skeleton (BO step 3.8). | WO 13n.2; HB L208, L399, L401; BO L7 | CURRENT |
| ARC-049 | 2026-12-09, extended 2026-12-11 | For each service, write down what grows with player count, where it would hit a limit and how it splits; no single-copy service may hold a job that grows with players. Every service (visibility, line profile, admission with an id scheme, recorder, collision, damage, mining, crew, contracts, weather and the rest) gets copy counts, a split key and rate settings. | EPR L65-68; SR Part C and Part H item 9 (13q) | CURRENT |
| ARC-050 | 2026-12-07, extended 2026-12-11 | HARD RULE: everything modular and scalable; no code may hard-code the worker count ("2 battle workers for now" is not a limit) or where a system runs; placement is configuration (`placement.<service>.*`, applied by the coordinator, with a named process supervisor). Settings live in one distributed registry, each marked live / restart / new-world. | SIB L134 (10.1); MEM L10; EH L5; `docs/handoffs_uploaded/archive_2026-11-29/06_Next_Agent/00_START_HERE.md` L4; SR Part H item 8 (13q) | CURRENT |
| ARC-051 | 2026-12-11 | Recovery, inputs and shard-map replicas: 1 in dev, 3 in production. | PDU L17; SR finding 14 (13q) | CURRENT |
| ARC-052 | 2026-12-08, refined 2026-12-11 | Visibility pods: yes (step M7). Visibility is tick-gated, split into partitions held by a lease (broken copies restarted), partitioned by sensor (uplink) group, and writes per-player maps to a KV store that gateways and validators read. [OURS - gap-fill for the split and KV] | MDA L142; SS L13; WO s1, 13p, 13r.4; SW D6.3 (13q); SWA L72; SWB L155 | SUPERSEDED in part by X-03 (visibility bitmaps go to the workers; any copy gateways read comes from the same output) |
| ARC-053 | 2026-12-10, refined 2026-12-11 | Collision is on hold but the code must support it: MassDrift collision pods as their own tick-gated service, empty and off until switched on; impulses go to workers as change packets applied at the next apply step; lease-based partitions. | WO s1, 13 L175, 13p, 13r.4; TODO L9; SR finding 22 (13q); GDR L443 | CURRENT. Supersedes ARC-054 |
| ARC-054 | 2026-12-08 | No collision pods. | MDA L142; SS L12; SWA L75; SWB L156 | SUPERSEDED by ARC-053 |
| ARC-055 | 2026-12-10/11 | Connection gateways (network): many copies (`gateway.maxPlayersPerCopy`, default 300), outside the tick window, send packed frames every tick. Docs call them "connection gateways" to avoid confusion with in-game drop gates. | WO s1, 13r.2; SR Part B (13q) | CURRENT |
| ARC-056 | 2026-12-11 | Non-frame state reaches players on per-player subjects `player.<id>.>` on the same bus; reads (board, balance, window) are request/reply to each service; writes still go through raw inputs and validators. [OURS] | SW D1.2 (13q) | CURRENT |
| ARC-057 | 2026-12-10 | Line profile: a shared, cheap helper read from the bus. For a line A to B it gives how much lies in each radiation type, how many type changes, storms crossed and ships in the way (grid walk of the weather band grid plus blockers from visibility). Used by scanner, weapons and visibility. It counts radiation zones crossed and their types; the Air plane has no radiation. Needs copy, cache and cap settings. | WO 9a, s10; SR Part C (13q) | CURRENT |
| ARC-058 | 2026-12-11 | "Everything swappable" means parts inside ships (data-driven) and ships within slots, shards and workers (movable). NATS stays the bus. The architecture stays scalable and modular with as little hard-coding as possible. (Settles CR-7 vs CR-13 for the bus.) | WO 13r.3 | CURRENT |
| ARC-059 | 2026-12-11 | Scale target `scale.targetPlayers`, default 12,000 ("thousands"; owner "12,000+"). | CR note 12; HB L408; SR Part G item 18 | CURRENT. Supersedes ARC-060 |
| ARC-060 | 2026-11-23/24 | Target 8,000 simultaneous players at a 75 ms authoritative tick (provisional, to measure). | BIB L6, L228-232, L270; R13R L29; DEC §24 | SUPERSEDED by ARC-059 |
| ARC-061 | 2026-12-11 | Scale test ladder 5, 25, 50, 100, 250, 500, 1,000, 4,000, 12,000 players (steps a setting), each in three modes: static, scripted, simple bots. Profile fields `test.shipsPerPlayer`, `test.shotsPerSecond`, `test.pctInOneArea`. The owner runs the long ones. | WO 13n.3; SW D7.5 (13q); HB L418, L424-425; PDU L16; GDR L625 | CURRENT. Supersedes ARC-062 |
| ARC-062 | 2026-12-11 | Scale proof steps 100, 250, 500, 1,000, 4,000, 12,000. | WO 13m.4 | SUPERSEDED by ARC-061 |
| ARC-063 | 2026-12-11 | Load caps and degrade steps: `area.maxPlayers` (off in tests; admission refuses a drop into a full area); `player.maxDeployedShips` and launched fighters per carrier; the coordinator stops at `workers.max` and turns on degrade steps (far visibility every k ticks, thinner frames, lower history sample rate); crowd frames send nearest and targeted ships every tick and the rest at lower rates by distance. | SW D7.1-D7.4 (13q) | CURRENT. Supersedes ARC-064 |
| ARC-064 | 2026-12-07 | Network bandwidth work (section L, packed resend, fan-out compression, JSON/SSE baseline): shelved, "make this a clear demarcation point for testing, do not do it now". | PW L150; SWA L74, L290; SWB L60-61; SWE L169-178 | SUPERSEDED by ARC-063 (crowd thinning) and BO step 9 (packing) |
| ARC-065 | undated (source DEC §31) | Network traffic plan as the target: interest filtering, binary, send plan changes not positions, full refresh every 1-2 s, shots sent once, slower far updates, hidden stays hidden. | DEC §31; H1122 L25 | CURRENT |
| ARC-066 | 2026-11-24 to 2026-12-07 | Production must scale combat, cargo and other service workers independently as demand changes; two combat workers are the reference / regression setup, not a maximum; player count is independent of worker count; all worker categories can scale on demand. | MI L386-387; MMH L137; BIB L76; GDR L619 | CURRENT |
| ARC-067 | 2026-12-08 | Owner asked for a service table (restarts, heartbeats) linked to the performance panel; every new performance screen links to the existing ones (same in-game panel, same run id and time base, one export). Every service reports its load to the Services table. | MDA L143, L302, L328-339; SS L18; SM L26; SWA L68, L137; SWB L165 | CURRENT |
| ARC-068 | 2026-11-25 | Approve the bus diagnostic view (message rate, queue age, failures, redeliveries, ship trace with worker, latest command, radiation, emitter); the owner wants direct bus visibility. | MI answer 29 (L163), answers 69-72 (L43); SWH L220, L269 | SUPERSEDED in part by OPS-101 (per-message tracing dropped; MassDrift way) |
| ARC-069 | undated (sources 2026-11-23 to 2026-11-29) | Server authority: scans, weather bonuses, damage, loot, cargo, escrow, money and REP are server-authoritative; the server sets prices and payouts; no client authority over weather, loot, damage, market or REP; GPU visuals never decide outcomes; no account skips authorisation, speed, hit or anti-duplication checks. | SWF L65, L93, L191, L199-200; BIB L496-498; MI answers 57-61 | CURRENT |
| ARC-070 | 2026-11-23/24 | Local prototype ports (gateway 8080, ops 8091, NATS 4222, monitoring 8222) are not exposed; operations controls are never public by default; ops dashboard loopback-only until authenticated; do not put the server on the public internet. | BIB L124, L203-206; R15 L46; R14 L27 | CURRENT |
| ARC-071 | 2026-11-24, restated 2026-11-29 | Every optional module can be switched off; identity, command authority, mission truth, ownership, inventory, idempotency, audit and settlement always stay on. Keep the bus and services modular with explicit authority and separate feature gates. | BIB L845, L851; R15 L13, L31; GDR L609; SWF L288, L296 | CURRENT |
| ARC-072 | 2026-12-10 | Engine: no switch now; the server design does not depend on the engine. Benchmark the existing GPU renderer before considering a replacement; preserve the R10/R12 WebGL combat renderer. | WO 13 L184; MPC L13; SWF L51; BIB L270 | CURRENT |
| ARC-073 | 2026-11-29 | Reuse, do not rewrite: R15 combat core, GPU renderer, NATS bus, two sim workers, APPLY/CALCULATE barriers, journal, coordinator and cargo store stay. | NPT L28-31 (C1); MV1 L4; MI answers 9-13 (preserve R15) | SUPERSEDED by X-13 (rebuild the server; reuse what fits) |
| ARC-074 | 2026-12-09 | Placement: the owner's proximity "gravity" idea is kept with a limit, as a plug-in beside MassDrift's `balance`, compared with virtual players. Geographic workers: hybrid only (shard by location and likelihood of interacting). | SS L47, L54; H1209 L78; SWA L85, L142, L149 | SUPERSEDED in part by X-04 (gravity placement is later, only if it cuts traffic inside one worker, tested on its own branch) |
| ARC-075 | 2026-11-25 | The owner delegates service boundaries, the conductor role, worker ownership and cross-worker arbitration, using MassDrift as the reference. | MI answers 9-13 (L12); SWH L166 | SUPERSEDED by ARC-001 and CR-1..CR-11 (owner froze the layout himself) |
| ARC-076 | 2026-12-11 | **Worker crash behaviour (owner chose option A):** the world slows while the conductor waits for acks; the dead worker's slots resume on another worker from the last good tick and the missed tick is not re-run; nobody else rewinds. A whole-world rewind may be added later as a setting to test in the harness. | owner answer in session; HB 5.2; MassDrift NATS 2:41, 14:21-15:21 | CURRENT |
| ARC-077 | 2026-12-11 | **Inputs store is keyed by slot, `<slotId>.<shipId>`.** One-off commands stay on per-slot subjects with one consumer per shard. Supersedes ARC-036's shard key. | owner "yes" in session; `STEP3_PROPOSALS_2026-12-11.md` s2; BO step 3.4 | CURRENT. Supersedes ARC-036 (key only) |
| ARC-078 | 2026-12-11 | **Crash additions:** a worker acks only after its recovery slice is confirmed stored (`recovery.ackAfterStore`, default on, measured in the harness); change packets live on a JetStream stream; each recovery slice records the highest packet sequence applied per source; every packet and claim has a unique id and repeats are dropped; new crash tests added to the harness. [OURS - gap-fill] | owner "yes" in session; `STEP3_PROPOSALS_2026-12-11.md` s1 | CURRENT |
| ARC-079 | 2026-12-11 | **Common message envelope** `{ id, source, schema, tick, applyAtTick?, slot?, ship?, body }` and the subject table in `STEP3_PROPOSALS_2026-12-11.md` s3. Listener and group table s3b is still proposed. [OURS - gap-fill] | owner "yes" in session; same doc s3 | CURRENT |
| ARC-080 | 2026-12-11 | **Tick time budget:** the tick is split into stages, each a share of `tick.ms` set as `tick.budget.<stage>`; defaults come from step 4 measurements; a ladder step fails if stages exceed the tick or a stage's p99 exceeds its share. Conductor waits only for `tick.gatedRoles`, dead after `tick.ack.deadTicks`; both settings. [OURS - gap-fill] | owner "yes" in session; same doc s4 | CURRENT |
| ARC-081 | 2026-12-11 | **Listeners and queue groups: do what MassDrift does.** The listener and group table in `STEP3_PROPOSALS_2026-12-11.md` s3b is approved on that rule. Rows MassDrift shows (shared validator consumer, tick start to all pods, one wildcard for acks, many readers of slices, worker subscribes to its own shard) follow it. Rows MassDrift is silent on are [OURS - gap-fill] defaults, tested in step 4. | owner "just do what MD does" in session; MassDrift NATS 5:30-6:54, 10:31 | CURRENT |

### 3.2 Persistence & value (VAL)

| ID | Date | Decision | Sources | Status |
| :--- | :--- | :--- | :--- | :--- |
| VAL-001 | 2026-12-10 (frozen) | Money and items count only once saved to the JetStream hot log, each with a unique event id; duplicates rejected; pending items cannot be used (CR-15). | CR-15; WO s5; HB L171 | CURRENT |
| VAL-002 | 2026-12-08/09 | Value split: the hot log is the value list (money, items, cargo, wallet, contract steps) written once per event before anything counts; the journal is the log of everything (history, replay, audit). MassDrift never writes ship state to disk; the recovery stream is the only per-tick save. | MDA L163-165; SS L14-15; MEM L21; WO s5; SWA L24, L73 | CURRENT |
| VAL-003 | 2026-12-10 | Value holds for 1 second: a new value event must reach the hot log within 1 s, otherwise it is held and retried; the player sees "pending" for up to that hold. (`value.holdMs` 1000.) | WO 13 L172, 13j; SR Part B (13q); HB L172 | CURRENT |
| VAL-004 | 2026-12-10 | The hot log design needs a step back before it is built further (owner asked for a fresh look). Build step 5 (value) waits for the owner's approval of the hot-log design. | WO 13 L171, s8; TODO L8 | SUPERSEDED by X-07 (hot-log design signed off) |
| VAL-005 | 2026-12-11 | Value ids come from the item's life, not the tick: each value event's id is built from the thing it belongs to (item, cargo lot, contract step, wallet change) plus its own sequence, so a replay or a retried write gets the same id and the hot log rejects the duplicate. Each item keeps a life id from creation to destruction. | WO 13o; SW D3.2 (13q) | CURRENT. Supersedes VAL-006 |
| VAL-006 | 2026-12-08/10 | Value event ids are (tick, source, sequence). | MDA L163; WO s5 (before 13o) | SUPERSEDED by VAL-005 |
| VAL-007 | 2026-12-11 | The journal keeps combat history (hits, kills, part damage, contract steps) for replay and contract checks; no separate combat-history service (SW D1.1 rejected). | WO 13o, 13q | CURRENT |
| VAL-008 | 2026-12-10/11 | Archiver: old hot-log entries move to long-term storage after `hotlog.archiveAfterTicks`; an anti-cheat checker reads the hot log and the anti-cheat stream. | WO s5; SR Part B (13q) | CURRENT |
| VAL-009 | 2026-12-09 | Value saving: durability is a setting (disk vs replicas); no money or item counts before it is stored; real money comes later. | SS L15; MEM L21; SWA L176 | CURRENT (refined by VAL-001, VAL-003; the real-money part is superseded by ECO-101) |
| VAL-010 | 2026-11-29 to 2026-12-08 | Two persistence models: the world (positions, combat) is not saved per tick and recovers from the last restore; value (money, items, cargo, history) is saved event by event and never lost. Never delete the old database (`MASTER 3` baseline). (Memory note "project-two-persistence-models"; "mini-mmo-baseline-master3".) | MEM L15-21; MV1; memory notes | CURRENT |
| VAL-011 | 2026-12-10 | During play, money is not changed per tick by workers; a destroyed ship drops its cargo into the world. | WO 13 L170-171 | CURRENT (money tracking itself: VAL-012) |
| VAL-012 | 2026-12-10 | Money is tracked from the start; servicing in orbit may cost credits (now Amanns). Money can be spent anywhere; trading happens at stations. | WO 13b, 13e; GDR L551 | CURRENT. Supersedes VAL-013 |
| VAL-013 | 2026-11-29 | Orbit servicing is free for now; credits and payments are a later feature. | LN; NPT | SUPERSEDED by VAL-012 |
| VAL-014 | 2026-12-10 | The money unit is the Amann (replaces "credits" everywhere). | WO 13g; GDR L541 | CURRENT. Supersedes VAL-015 |
| VAL-015 | 2026-11-23 to 2026-11-29 | Currency called credits (contract example 1,000 credits with 500 sign-on; $5-style placeholder prices). | BIB L818; NPT; LN | SUPERSEDED by VAL-014 (the amounts stay as examples) |
| VAL-016 | 2026-12-11 | Contract payments: one escrow account per contract; every step (post, accept, deposit, payout, refund) is a hot-log event keyed by (contractId, step); payout is automatic on completion; a failed contract refunds in full. | SW D1.4 (13q); WO 13j | CURRENT |
| VAL-017 | 2026-12-10 | Pay rules: the poster's money is locked when posting; a taker is paid automatically when the contract checks pass; no partial payout in the first loop (single load, all or nothing). | WO 13j; GDR L560-L575 | CURRENT. Supersedes VAL-018 |
| VAL-018 | 2026-11-23/25 | Partial payment for partial delivery; supply contracts funded from a deposit. | BIB L816-822; MI answer 73 | SUPERSEDED by VAL-017 (partial) and CON-020 (live orders) |
| VAL-019 | 2026-12-11 | Part condition is not value during play: the damage service keeps it live; the hangar records it as value only at extraction or landing. | SW D2.7 (13q) | CURRENT |
| VAL-020 | 2026-12-11 | Item provenance: every item keeps its life history (made, owned, used, destroyed) in the journal; who can see it follows the data library setting. (Settles the open "provenance visibility" item in BIB s17.) | WO 13p; BIB L640-700 (s17) | CURRENT |
| VAL-021 | 2026-11-23 | Owner vision confirmed: history matters; battles can be replayed with commentary; journalists can report; item histories are kept; the four REP concepts stay separate, not merged. | BIB L640-720 (s17) | CURRENT |
| VAL-022 | 2026-11-29 | Miniature persistent MMO with no resets; the world keeps going. | BIB L851; MV1 L4 | CURRENT |
| VAL-023 | 2026-11-25 | Cargo bus: cargo moves only by an explicit bus event with idempotent ids; no cargo is created or destroyed except by a logged event (CD-CARGO-BUS-01); overflow goes to a holding area, never silently lost (CD-OVERFLOW-01). | CDOR L20-L60 | CURRENT (now carried by VAL-001, VAL-005) |
| VAL-024 | 2026-12-07 | Recorder/ledger design: history is a ledger of events, not snapshots; the recorder keeps it outside the tick. | RL L10-40 | CURRENT (restore-point part SUPERSEDED by ARC-030) |
| VAL-025 | 2026-12-11 | Mining is partitioned by world object (a world-object service by map area); rain crystals are world objects with anti-farming caps. | SW D4.1, D4.3 (13q); WO s5 | CURRENT. Supersedes VAL-026 |
| VAL-101 | **Big deployments load in stages of at most one journal transaction (owner 2026-12-12; answers D9).** Owner: "if it's only 128 at a time for the journal, bring ships in at 128 at a time." A deployment larger than the journal's limit is split into stages of at most `deploy.stageSize` ships (default = the journal's per-transaction limit, 128, read from the same setting, never a second number). Each stage is one journal transaction in which each ship moves completely (aboard to deployed in the same commit, never both and never neither; GDR §6: no passenger is aboard and on the surface at once). Stages go in a fixed order and each has a stable id (deployment id + stage number), so a retry after a crash skips stages already committed and never doubles a ship. After a crash between stages, the ships of finished stages are down and the rest are still aboard; the deployment resumes from the next stage. [OURS - gap-fill: MassDrift has no journal] | VAL-010, VAL-023, CR-15, GDR §6 | CURRENT |
| VAL-026 | 2026-12-08 | Mining settles once per second in the worker. | SS L19; MDA L380 | SUPERSEDED by VAL-025 |

### 3.3 Combat & ships (CMB)

| ID | Date | Decision | Sources | Status |
| :--- | :--- | :--- | :--- | :--- |
| CMB-001 | 2026-12-10 | Health model: hull, a damage shield, a crystal (radiation) shield and one energy pool. Approved as written. | WO 13e, 13g, 13h, 13k; GDR L240-L270 | CURRENT |
| CMB-002 | 2026-12-10 | Two shields: a damage shield and a crystal shield; each has its own capacity and recharges from the energy pool. | WO 13h, 13j | CURRENT |
| CMB-003 | 2026-12-10 | The shield covers the underside too. | WO 13g | CURRENT |
| CMB-004 | 2026-12-10 | Energy: one pool feeds engines, weapons and shields. | WO 13g; GDR L258 | CURRENT |
| CMB-005 | 2026-12-10 | Out of energy: the ship crashes to crystal at once; no drifting first. The wreck crystallises whole; 50% of the pool plus its cargo drops. | WO 13c; SW D4.4 (13q) | CURRENT. Supersedes CMB-006 |
| CMB-006 | 2026-11-30 | Out of energy: drift, then crash. | PA | SUPERSEDED by CMB-005 |
| CMB-007 | 2026-12-11 | Armour layers are handled on the worker; the worker detects a breach. Part damage after a breach is the damage service's job (narrows SW D2.3, which had the damage service walk the whole penetration path). | WO 13o, 13p, 13k; CR note 3 | CURRENT. Supersedes CMB-008 |
| CMB-008 | 2026-12-10/11 | The damage service walks the penetration path through armour and parts. | WO 13k; SW D2.3 (13q) | SUPERSEDED by CMB-007 |
| CMB-009 | 2026-12-10 | A breach is a hole in the hull; there are no fires. | WO 9a | CURRENT |
| CMB-010 | 2026-12-11 | Ammo is tracked on the worker (part of MassDrift's combat job). | WO 13p; CR note 3 | CURRENT |
| CMB-011 | 2026-12-11 | Damage service: hits are applied at hit tick + `damage.delayTicks` (default 2); split by target shard; with `damage.recovery.*` and `interior.recovery.*` settings. | SW D2.2, D2.5 (13q); SR Part H item 9 | CURRENT |
| CMB-012 | 2026-12-10/11 | Missile lock is its own service: a per-tick reader by shooter slot that sends the lock when the threshold is reached. | WO 13k; SW D2.6 (13q) | CURRENT |
| CMB-013 | 2026-12-10 | Friendly fire is a toggle; in the real game it is on, and set per weapon. | WO 13c, 13e | CURRENT. Supersedes CMB-014, CMB-015 |
| CMB-014 | 2026-11-23 | Friendly fire off by default, as a toggle. | BIB L38 | SUPERSEDED by CMB-013 |
| CMB-015 | undated (source DEC) | Friendly fire always on. | DEC §5 | SUPERSEDED by CMB-013 |
| CMB-016 | 2026-12-10 | Collision: on hold; first test is fighters hitting a dropship. Collision by size: same-size ships do not collide except large ones (proposal table, approved for testing). | WO 13 L175, s10 | CURRENT (pods: ARC-053) |
| CMB-017 | 2026-12-10 | Dropship size in the collision table: Frigate hull, Cruiser-size for collision. | WO 13g; GDR L445 | CURRENT (settled by X-05). Supersedes 13e "Large" only if 13g is taken as later |
| CMB-018 | 2026-12-10 | Planes: Air, Transition and Ground. Switching planes with modifier + scroll; other planes are dimmed; targeting follows plane rules. Approved. | WO 12, 13k; MPC | CURRENT |
| CMB-019 | 2026-12-10 | Ground ships fly in the Ground plane. | WO 13h | CURRENT. Supersedes CMB-020 |
| CMB-020 | 2026-12-10 | Big ground ships sit in the Transition plane; huge ground ships extend into Transition. | WO 13 L178; MPC | SUPERSEDED by CMB-019 |
| CMB-021 | 2026-12-10 | Transition plane: dive bombers; ships above a set size are visible across planes; the mix of planes drains atmosphere ships. | WO 13, 13e | CURRENT |
| CMB-022 | 2026-12-10 | Naval size names: Fighter, Corvette, Frigate, Destroyer, Cruiser, Battleship, Dreadnought (Titan). | WO 13g; GDR L430 | CURRENT |
| CMB-023 | 2026-12-10 | Crew start at Frigate and up; AI modules can go on all ships; fighters' stations are run by the pilot plus AI modules; a Corvette is flown by one pilot. | WO 13g, 13j | CURRENT. Supersedes CMB-024 |
| CMB-024 | 2026-12-07 | Small craft have no stations. | SIB | SUPERSEDED by CMB-023 |
| CMB-025 | 2026-12-10 | Artillery: yes. Salvage: yes. Maneuver modules: yes. | WO 13c | CURRENT |
| CMB-026 | 2026-12-10 | Unmanned gunners are run by an AI service through the validators. | WO 13c | CURRENT |
| CMB-027 | 2026-12-10 | Heat, power, abilities and bursts are ship attributes switched by what is inside the ship; one service handles them. | WO 13 L169 | SUPERSEDED in part by CMB-102 (weapon heat level stays on the worker) and CMB-106 (cooldowns, uses, activations and power tracked on the worker) |
| CMB-028 | 2026-12-10 | Garage fit is frozen at launch and leaves the tick; ship stats come from the garage service as change packets. | WO s4, 13k | CURRENT |
| CMB-029 | 2026-12-10 | An empty station part does not work (it needs crew or an AI module). | WO 13e | CURRENT. Supersedes CMB-030, CMB-031 |
| CMB-030 | 2026-12-07 | A station makes a part better; it never makes it work ("make better, never make work"). | CWS; SIB | SUPERSEDED by CMB-029 |
| CMB-031 | 2026-12-07 | Stations scale with ship size. | PW decision 1 | SUPERSEDED by CMB-029 (size rule kept by CMB-023) |
| CMB-032 | 2026-12-10 | Crew who die stay dead unless the ship has a respawn chamber. Crew XP lives in the crew service. | WO 13, 13k | CURRENT |
| CMB-033 | 2026-12-07 | Crew skills grow per mission, by commands given (not by timer). (Memory note "skills-per-mission-by-commands".) | memory note 2026-12-07; MEM | SUPERSEDED by X-10. Supersedes CMB-034 |
| CMB-034 | 2026-12-07 | Crew XP on a timer while at a station. | SIB s7 | SUPERSEDED by CMB-033 |
| CMB-035 | 2026-12-10 | Sensors are data-driven, in the visibility and scanner services; all content (ships, parts, weapons) comes from data libraries. | WO 11 | CURRENT |
| CMB-036 | 2026-12-10 | Radar: a fleet sensor network; radar contacts are a front cloud. Radar contacts can be targeted only by indirect or guided weapons after a lock; clouds never. | WO 12; SW D6.2 (13q) | CURRENT |
| CMB-037 | 2026-12-10 | The server sends each player only what they may see. | WO 12 | CURRENT |
| CMB-038 | 2026-11-29 | Ship component bible v0: ships built from parts by zone; each part has hit points and a role. | SCB; SCG | CURRENT (who sees inside: BRD-006) |
| CMB-039 | 2026-11-30 | Small craft have parts, maneuvers and heat. | SCPH | CURRENT (heat as service: CMB-027) |
| CMB-040 | 2026-12-07 | Ship size steps are 4x in area. | PW decision 5 | CURRENT (settled by X-11) |
| CMB-041 | undated (source DEC §18; 2026-11-25 ruling 2) | Ships left unattended keep their last powered order and drift on it. | DEC §18; OR25 ruling 2 | CURRENT (disconnect: X-06) |
| CMB-042 | 2026-12-10 | Steering and standing orders are kept for ships. | WO 13h | CURRENT |

### 3.4 Boarding & interiors (BRD)

| ID | Date | Decision | Sources | Status |
| :--- | :--- | :--- | :--- | :--- |
| BRD-001 | 2026-12-10 | Boarding, interiors and crew are their own services (multi-rate worlds): the interior runs at its own rate and reports back to the ship's worker by events only (an optional heartbeat), in 4 sub-steps per tick. | WO s9, 9a | CURRENT. Supersedes BRD-002 |
| BRD-002 | 2026-12-07 | Boarding Phase 1 runs inside the battle worker. | SIB s10 | SUPERSEDED by BRD-001 |
| BRD-003 | 2026-12-11 | Boarding lock is on the host slot only; a boarding commit is accepted only at a tick at or before last good. The boarding service owns the attached seat holders. A captured ship's ownership is in the roster and its slot moves at the next dock, land or extract. | WO s4; SW D5.2, D5.3, D5.6, D5.8 (13q) | CURRENT |
| BRD-004 | 2026-12-11 | Interior events go on an `interior.events` stream (replaces the earlier interior stream text in WO s9). | SW D5.7 (13q); WO s9 | CURRENT |
| BRD-005 | 2026-12-10 | Ship destroyed mid-boarding: the explosion runs through the interior into docked ships; blast doors absorb it; doors close on pressure loss; the wreck falls for a few seconds then crystallises. Explosion damage is sent as hit claims; docked ships crystallise with the wreck. A boarding recovery helper restores boarders after a crash. | WO 9a; SW D5.4, D5.5 (13q) | CURRENT |
| BRD-006 | 2026-12-10 | Who sees inside a ship: your own crew; boarders inside it; scanners via the scanner service. The interior view is for your own ship; walking and repair need crew or a droid. | WO 9a, 13c | CURRENT. Supersedes BRD-007 |
| BRD-007 | 2026-11-29 | Only the captain sees the interior. | SCB | SUPERSEDED by BRD-006 |
| BRD-008 | 2026-12-10 | Boarding is shown to everyone nearby ("board everyone sees"); multi-ship boarding is allowed. | WO 13, 13e | CURRENT |
| BRD-009 | 2026-11-30 | Interior damage, repair and visibility: damaged parts are repaired by crew inside; repair takes time. | IDR | CURRENT (visibility part SUPERSEDED by BRD-006) |
| BRD-010 | 2026-12-07 | Crew interiors work resumed (build 39) after being parked. (Memory note "crew-interiors-parked".) | memory note; CWS | CURRENT |
| BRD-011 | 2026-12-10 | Hangar/admission service owns the dock link (docking and undocking go through it). | WO s4; SW D3.6 (13q) | CURRENT |
| BRD-012 | 2026-11-29 | Dock via an open bay. | BIB L851 | CURRENT |

### 3.5 Weather & radiation (WX)

| ID | Date | Decision | Sources | Status |
| :--- | :--- | :--- | :--- | :--- |
| WX-001 | 2026-12-10 (frozen) | Weather is emergent; performance comes first (CR-16). | CR-16; PWL; WMMO | CURRENT |
| WX-002 | 2026-12-10 | Weather is its own service and changes reach the ships only on change; the Band Lab weather model is the default (`weather.model` bandlab). | WO s4, 13 L183; SR Part H item 10 (13q) | CURRENT. Supersedes WX-003 |
| WX-003 | 2026-12-03 | Weather workers step the sky (weather in the sim workers). | WMMO step 1 | SUPERSEDED by WX-002 |
| WX-004 | 2026-12-10 | One planetary weather simulation. | WO 13i | CURRENT. Supersedes WX-005 |
| WX-005 | 2026-12-04 | Three weather tiers (planet, region, local layers). | PWL | SUPERSEDED by WX-004 |
| WX-006 | 2026-12-11 | Weather settings: `weather.stepMs` independent of `tick.ms`; publish only deltas, with a max rate; delete the old weather code only at sign-off. The rad map is sent once per weather step. | SR Part H item 10 (13q) | CURRENT. Supersedes WX-007 |
| WX-007 | 2026-12-04 | Send the weather map at a quarter of the weather step. | PWL | SUPERSEDED by WX-006 |
| WX-008 | 2026-12-10 | Radiation wheel: own type 100%, neighbour -33% (67%), opposite -66% (34%); opposite is not neutral; all values are settings. | WO 13f, 13g | SUPERSEDED by WX-101 (owner confirmed 100 / 66 / 33, 2026-12-11). Supersedes WX-009, WX-010 |
| WX-009 | 2026-11-30 | Opposite radiation type is neutral. | FD; `prototypes/04-fields` | SUPERSEDED by WX-008 |
| WX-010 | undated | Harmful radiation field reduces by 16%. | `prototypes/04-fields` | SUPERSEDED by WX-008 (rounded steps 17%) |
| WX-011 | 2026-12-10 | Transition plane: worst case -33% radiation; air ships take the biggest penalty; the Air plane has no radiation. | WO 13h, s10 | CURRENT |
| WX-012 | 2026-12-10 | Weather does not run out (storms keep forming). Incoming storms are visible. | WO 13h, 13j | CURRENT |
| WX-013 | 2026-12-10 | Weather and crystal items approved; crystal formation as designed. | WO 13c, 13e | CURRENT |
| WX-014 | 2026-12-11 | Radiation checks every `radiation.checkEveryTicks` with hysteresis; the environment/hazard service applies the stat change (owner confirms under CR-10 for the one-stat change). | SR Part H item 9; SW D4.2 (13q); BO L60 | SUPERSEDED in part by X-08 (the radiation stat change is approved on the worker, only when a ship's type changes) |
| WX-015 | undated (source DEC §22; MMH L168) | Weather effects off in the build for now. | DEC §22; MMH L168 | SUPERSEDED by WX-002 (weather is live as a service) |
| WX-016 | 2026-11-25 | Radiation from crystal fields is server-authoritative; the radiation map comes from the weather service (CD-RADIATION-01, without the pause part). | CDOR | CURRENT (pause SUPERSEDED by ARC-011) |

### 3.6 Sortie, drop, orbit & gateways (SRT)

| ID | Date | Decision | Sources | Status |
| :--- | :--- | :--- | :--- | :--- |
| SRT-001 | 2026-12-10 | Drop flow: orbit, pick a gateway on the globe, drop through it; gateways control how many players are in an area. | WO 13i | CURRENT. Supersedes SRT-002 |
| SRT-002 | 2026-11-24 | Drop by clicking a point on the map (R14 direct-click map drop). | BIB L842; R14 | SUPERSEDED by SRT-001 |
| SRT-003 | 2026-12-11 | Drop gates (in-game gates players drop through) are separate from connection gateways (network); docs use "drop gate" and "connection gateway". | WO 13r.2 (answers SW D7.6) | CURRENT |
| SRT-004 | 2026-12-10 | Orbit is menus only. Ships are built only in orbit. | WO 13i | CURRENT. Supersedes SRT-005 |
| SRT-005 | 2026-11-25 | On-planet fleet-building mode. | OR25 | SUPERSEDED by SRT-004 |
| SRT-006 | 2026-12-10 | Open roster: players can join a team; AI stand-ins fill seats via admission. | WO 13, 13i | SUPERSEDED in part by X-09 (joining a launched crew only through a crew printer, or at a dock or drop gate). Supersedes SRT-007 |
| SRT-007 | 2026-11-22 | Circular Drop lobby is closed once launched. | MMH L97 | SUPERSEDED by SRT-006 |
| SRT-008 | 2026-12-10 | Descent flow: check it in code. Starting kit: a dropship. | WO 13c, 13j | CURRENT |
| SRT-009 | 2026-12-10 | Leash (tether) on by default; the leash turns a ship back; strictness is a dropdown. | WO 13, 13e, 13g | CURRENT |
| SRT-010 | 2026-12-10 | Zooming out never changes your assigned area; a mission ring is visible only to those assigned; orbital view shows radiation and storms. | WO 11 | CURRENT |
| SRT-011 | 2026-12-11 | Sortie service, orbital window service and accounts/roster service are their own services. | SW D1.7 (13q) | CURRENT |
| SRT-012 | 2026-11-25 | Drop window 20/20 (bounded window), as ruled for the Circular Drop. | OR25; MI | CURRENT (the window stays, SRT-102; the 20-second drop timer is dropped, SRT-101). The planet rotates under fixed gates |
| SRT-013 | 2026-11-25 | The crystal gateway orbits the planet. | MI answer 34 | SUPERSEDED by X-15 (gates are geosynchronous; no orbiting gateway) |
| SRT-014 | 2026-11-25 | Stations form a fixed ring. | MI answer 54; GDR | CURRENT (settled by X-15) |
| SRT-015 | 2026-11-24 | Integrated sortie (R15): launch, fight, extract, land as one flow. | R15 | CURRENT |
| SRT-016 | 2026-11-25 | Disconnect: the ship flies to the edge of its sphere and turns around (ruling 7; CD-DISCONNECT-01). | OR25 ruling 7; CDOR | SUPERSEDED by X-06 |
| SRT-017 | 2026-12-10 | Riding on big ships: kept as an idea. | WO 11 | CURRENT (idea, not scheduled) |

### 3.7 Contracts, missions, fleets, clans, reputation, careers (CON)

| ID | Date | Decision | Sources | Status |
| :--- | :--- | :--- | :--- | :--- |
| CON-001 | 2026-12-10 | First loop is a Defend contract. | WO 13d, 13j | CURRENT |
| CON-002 | 2026-12-10 | Contract timers: accept by 10 minutes; hold for 5 minutes; approval within 2 minutes; payout automatic. All are settings. | WO 13j; GDR L560-575 | CURRENT |
| CON-003 | 2026-12-11 | The hold-for clock starts when the taker's first ship enters the COP; fallback `contract.arriveWithinMs`. | SW D1.3 (13q) | CURRENT |
| CON-004 | 2026-12-11 | The COP ring is shown only to the poster and takers. | SW D1.5 (13q); WO 11 | CURRENT |
| CON-005 | 2026-12-11 | Contracts are partitioned by contract id; the first compare-and-set wins an accept. | SW D1.6 (13q) | CURRENT |
| CON-006 | 2026-12-10 | Contracts are a deep system: posted anywhere, with a deadline; several players can take one; delivery point is an area; contracts read the history after the fact to check completion. | WO 13e, 13g | CURRENT |
| CON-007 | 2026-12-10 | Terms: contract, mission, fleet action, mission ring, area of operations, tether = leash, landing ring; poster and taker. | WO 13g, 13j | CURRENT |
| CON-008 | 2026-12-10 | No rejection and no tribunal in the first loop (later). | WO 13j | CURRENT |
| CON-009 | 2026-12-10 | Contract starter set: Claude's proposal used ("use your suggestions"). | WO 13f, 13j | CURRENT |
| CON-010 | 2026-12-10 | Missions are given by leadership rank (as in bible R13); missions service is its own service. | WO 13h; SW D6.6 (13q); BIB L816 | CURRENT |
| CON-011 | 2026-11-23 | Missions and contracts are separate authorities: missions come from fleet command; contracts are between players. | BIB L816 | CURRENT |
| CON-012 | 2026-11-23 | Concurrent contracts setting: Strict, Approval Required (default), Open. | BIB L822 | CURRENT |
| CON-013 | 2026-11-23 | A contract with no opportunity to fight still pays. | BIB L820 | CURRENT |
| CON-014 | 2026-11-23 | Fleet REP and Command Rank are separate; mission quotas by rank (caps undecided); new pilots are not treated as bad. | BIB L824 | CURRENT |
| CON-015 | 2026-11-23 | Fleet mass, command rank and experience rank are distinct; credit levies are possible; a bounty pays more alive than dead; cloning is NOT approved; career history kept; outlaws are a legitimate path. | BIB s18 | CURRENT |
| CON-016 | 2026-11-29 | Fleet-owned ships need a minimum fleet rank to fly. | BIB L851 | CURRENT |
| CON-017 | 2026-12-11 | Relations service with side tags decides who is friend or enemy. | WO s4; SW D2.1 (13q) | CURRENT |
| CON-018 | 2026-12-11 | Uplink (sensor sharing) groups: clan in a fleet action, mission members, contract members if the contract says so. | SW D6.1 (13q) | CURRENT |
| CON-019 | 2026-12-10 | Common operating picture (COP) for fleets. | WO 13h | CURRENT |
| CON-020 | 2026-11-25 | Supply runs on live orders, not deposits. | MI answer 73 | CURRENT. Supersedes deposit-funded supply (VAL-018) |
| CON-021 | 2026-12-10 | Faction names: Rook, Seams, Hive. | WO 13g | CURRENT |
| CON-022 | 2026-12-10 | Enemies and defend target as defined for the first loop (default values used). | WO 13j | CURRENT |

### 3.8 UI & camera (UI)

| ID | Date | Decision | Sources | Status |
| :--- | :--- | :--- | :--- | :--- |
| UI-001 | 2026-12-10 | Zoom out wider than StarCraft; the modifier key is Shift. | WO 13 L176 | CURRENT |
| UI-002 | 2026-12-10 | Camera modes: yes (three modes). | WO 13c; DEC §7 | CURRENT |
| UI-003 | 2026-12-10 | Plane switching with modifier + scroll; other planes dimmed when shown (`visibility.otherPlaneEveryTicks` when on). | WO 12; SW D6.4 (13q) | CURRENT |
| UI-004 | 2026-11-29 | Seven-tab menu as the entry point; bottom status panel. | BIB L851 | CURRENT |
| UI-005 | 2026-11-28 | Command menu as designed. | BIB L848 | CURRENT |
| UI-006 | 2026-12-11 | Autopilot / tether service handles steering orders. | SW D6.5 (13q) | CURRENT |
| UI-007 | 2026-12-08 | Every performance screen links to the existing ones (see ARC-067). | MDA L328-339 | CURRENT |
| UI-008 | 2026-12-11 | Players see "pending" until value is saved (see VAL-003). | WO 13j | CURRENT |

### 3.9 Economy & market (ECO)

| ID | Date | Decision | Sources | Status |
| :--- | :--- | :--- | :--- | :--- |
| ECO-001 | 2026-12-10 | Money can be spent anywhere; trade only at stations. | WO 13e | CURRENT |
| ECO-002 | 2026-12-10 | Market, contracts and reputation are value services writing to the hot log. | WO s5 | CURRENT |
| ECO-003 | undated (sources 2026-11-23 to 2026-11-29) | The server sets prices and payouts. | SWF; BIB | CURRENT |
| ECO-004 | 2026-12-10 | Mining yields crystals (newest rundown). | GDR; WO 13e | CURRENT (settled by X-16) |
| ECO-005 | 2026-12-11 | Rain crystals have anti-farming caps. | SW D4.3 (13q) | CURRENT |
| ECO-006 | 2026-12-10 | A destroyed ship drops its cargo into the world as salvage. | WO 13, 13c | CURRENT |

### 3.10 Process & working rules (PRC)

| ID | Date | Decision | Sources | Status |
| :--- | :--- | :--- | :--- | :--- |
| PRC-001 | 2026-12-05 | Ask before any run longer than 5 minutes; the owner runs the long ones. (Memory note "ask-before-long-runs".) | memory note; WO 13n.3 | CURRENT |
| PRC-002 | 2026-12-07 | Model tiers: Haiku for search, reads and docs; Sonnet for implementation and tests; Opus for architecture; escalate one tier if tests fail twice; subagents never push, delete or migrate. (Memory note "subagent-standing-orders".) | memory note | CURRENT |
| PRC-003 | 2026-12-09 | No future bottlenecks: every new piece must say how it scales. (Memory note "no-future-bottlenecks".) | memory note; EPR L65 | CURRENT |
| PRC-004 | 2026-12-07 | Modular and scalable is a hard rule; no hard-coded anything. (Memory note "modular-scalable-hard-rule"; now CR-13/CR-14.) | memory note; SIB L134 | CURRENT |
| PRC-005 | 2026-12-10 | Core rules are frozen; changes need explicit written owner approval. (Memory note "core-rules-frozen".) | CR; memory note | CURRENT |
| PRC-006 | 2026-12-10 | Build 66 was not run; nothing is claimed as working without a test. | WO 13 L166 | CURRENT |
| PRC-007 | 2026-12-10 | Next work: sensors and content-data pass, then freeze the design rundown. | WO 11 | CURRENT |
| PRC-008 | 2026-12-10 | Deleted `circular/round.js` and `cargo-service.js` (owner approved). | WO 13k | CURRENT |
| PRC-009 | 2026-11-29 | Never delete the old database; MASTER 3 is the baseline. (Memory note "mini-mmo-baseline-master3".) | memory note | CURRENT |
| PRC-010 | 2026-12-11 | Write timings in ticks; use plain words in docs; label our gap-fills. | BO L9; PDU L14; CR-11 | CURRENT |
| PRC-011 | 2026-12-11 | Walkthrough of scenarios requested before building further; accepted suggestions recorded as decisions. | WO 13m, 13q | CURRENT |
| PRC-012 | 2026-12-11 | **Do not build anything yet; test the plan many times first.** The owner is asked before each test round. Crash tests run only with the owner. Build step 2 is split into smaller builds. Stop testing when a full round is clean or the owner is satisfied. | docs/HANDOFF_2026-12-11.md L19, L39, L85-104 | CURRENT |
| PRC-013 | 2026-12-12 | **Step 3 may start, in smaller builds.** After the owner tested build 73 (low CPU, gameplay the same) the owner said "Let's run the next steps". Step 3 is split into builds 74 to 79 (`docs/STEP3_BUILD_PLAN_2026-12-12.md`). Old code stays until the step 12 sign-off. Anything expected to take over 5 minutes is run by the owner (CR / `test.ownerApprovalOverMin`). Supersedes PRC-012 for step 3 only. | owner answer in session, 2026-12-12 | CURRENT |
| PRC-014 | 2026-12-12 | **Owner go-ahead for step 4** ("Start step 4"): the hand-off harness and the lower scale ladder, built in smaller builds 80 to 83 per `docs/STEP4_BUILD_PLAN_2026-12-12.md`. The harness is a test tool only: no game code, conductor or worker changes. Runs expected to take over 5 minutes are run by the owner. | PRC-013, HB 10 | CURRENT |
| PRC-015 | 2026-12-12 | **Virtual players in the harness connect like real players** (owner, 2026-12-12): every virtual player connects through a real connection gateway copy (build 78), authenticates, is admitted by the real admission service (build 78), and sends inputs only through the gateway into the raw-inputs stream and the real validators. No stub gateway, no direct writes to the inputs store. Where the real wire transport (WebSocket) is not built yet, the harness uses the in-memory transport from build 78 (`memory-transport.js`), which implements the same transport contract the gateway reads; a real socket transport is a later build, and the ladder can then run against it unchanged. Owner confirmed 2026-12-12: the in-memory transport is fine for now. This replaces the "stub gateway" wording in HB 10.1 for build 82. | HB 10.1, ARC-089, PRC-014 | CURRENT |
| PRC-016 | 2026-12-12 | **Owner scrapped ChatGPT's continuation** ("let's scrap chat gpts work"): its ladder, cargo trial and docs were removed in one revert commit (ARC-093 marked SCRAPPED). All remaining work is planned on our own spine and harness in `docs/WORK_REMAINING_2026-12-12.md`, with pass tests per build and the owner decisions that gate each step. | PRC-014, ARC-093 | CURRENT |
| PRC-017 | 2026-12-12 | **Owner rule: where MassDrift has already shown a method, use it** ("if Massdrift has a method that's already been previously stated, let's use that way of doing things"). Applied now to three open decisions: **D1** gated pods (collision, visibility) ack every tick on their own subjects and the conductor waits for them like workers (MassDrift `combat.sync.ack.collision.1`, `.vision.1`); **D2** hits use defender authority: every worker reads every slice, tests the shots in flight against its own ships only, and in the next apply step the hit ship's own worker claims the hit (closest claim wins), applies the damage and announces it in its slice; no hit messages between workers, no hit ids, no hit acks (MassDrift video at 5:20 to 6:04; bible: railguns and torpedoes); a crash takeover re-checks the same read-only slices and gets the same result; **D4** the real worker follows the harness worker's protocol and listens per shard (MassDrift `validated.input.shard.N`). Owner direction covering the worker changes these need (CR-10). Supersedes HB 7.4 (hit claims sent to the old owner), the hit claim id in HB 2, and the hit-claim part of ARC-078 ("every packet and claim has a unique id": packets keep their ids, hits no longer need one). Decisions without a MassDrift method stay with the owner: D3, D5 to D12 in `docs/WORK_REMAINING_2026-12-12.md`. | ARC-081, ARC-078, HB 7.4, CR-10 | CURRENT |

---

## 4. Conflicts (all settled in section 7, 2026-12-11)

Each conflict was between two current decisions. Every one has an owner ruling in section 7 and is marked `SETTLED`. The suggested answers below are kept for history.

| ID | Topic | Side A | Side B | Suggested answer |
| :--- | :--- | :--- | :--- | :--- |
| X-01 (SETTLED, section 7) | One conductor vs standby | CR-1 "One conductor" (CR) | ARC-004 standby conductor + supervisor (WO 13r.1) | Add a clarifying note to CR-1: one active conductor; the standby is passive until promoted. |
| X-02 (SETTLED, section 7) | CR-14 "small shards are the default" | CR-14 wording (CR) | ARC-017 slots grouped into shards (WO 13m.1) | Clarifying note: "small slots are the default; shard grouping follows". |
| X-03 (SETTLED, section 7) | Where visibility output goes | ARC-052: per-player maps in KV, read by gateways and validators (WO s1; SW D6.3) | WO 13p: MassDrift-style bitmaps sent to workers and merged as partials | Keep both: bitmaps to workers for the tick, KV maps for gateways/validators; confirm one owner of the source. |
| X-04 (SETTLED, section 7) | Placement policy | ARC-074 gravity placement plug-in kept (SS L47) | ARC-015/ARC-017 shard by player, balance by measured slot time (WO 13m.1, 13r.6) | Keep gravity as an optional policy behind a setting, default off, tested against virtual players. |
| X-05 (SETTLED, section 7) | Dropship collision size | WO 13e: Large | WO 13g / GDR L445: Cruiser-size (Frigate hull) | Cruiser-size (the later 13g text). |
| X-06 (SETTLED, section 7) | Disconnect behaviour | SRT-016: fly to sphere edge and turn around (OR25 ruling 7; CDOR) | GDR L608: keep last order and tether; CMB-041 powered drift | Keep last order within the tether; leash (SRT-009) turns the ship back at the edge. |
| X-07 (SETTLED, section 7) | Hot-log design approval | VAL-004: design needs a step back; build step 5 waits (WO 13, s8; TODO L8) | VAL-001/VAL-005/VAL-016: hot log in use for ids and contracts (13o, 13q) | Owner signs off the hot-log design as now written in WO s5 + 13o. |
| X-08 (SETTLED, section 7) | Environment service under CR-10 | WX-014: environment service applies a stat change in workers (SW D4.2, 13q) | CR-10: any change inside workers' simulation needs the owner first; BO L60 "owner confirms" still open | Owner confirms the one-stat change as an approved CR-10 addition, like the attach rule. |
| X-09 (SETTLED, section 7) | Joining a launched crew | SRT-006 open roster, join any time (WO 13i) | Earlier ruling: joining a launched crew remotely excluded (SWH L70) | Allow joining via admission at the next dock or drop gate, not mid-flight teleport. |
| X-10 (SETTLED, section 7) | When crew skills grow | CMB-033 per mission, by commands (memory 2026-12-07) | PW L57: skills per battle (build 55 testing) | Per mission by commands; per battle only as a test setting. |
| X-11 (SETTLED, section 7) | Ship size step | CMB-040 4x area (PW decision 5) | BIB: about 5x; owner said 4-6 | Make the step a setting, default 4x. |
| X-12 (SETTLED, section 7) | Drop windows | SRT-012 window 20/20 (OR25) | SRT-001/SRT-003 drop gates control population; area.maxPlayers (SW D7.1) | Replace the fixed window by gate population caps; keep 20/20 as a default setting for the Circular Drop mode. |
| X-13 (SETTLED, section 7) | Reuse vs rebuild | ARC-073 reuse R15 core, two workers (NPT C1) | ARC-001 rebuild to copy MassDrift (MDA, WO s10) | Reuse renderer and data; server follows MassDrift (ARC-001 is newer on the server). |
| X-14 (SETTLED, section 7) | Spare count | ARC-046 `spares.count` 1 (WO 13, 13c) | SR Part H: spares per warning worker (`spares.perWorkers`, `spares.max`) accepted via 13q | Keep default 1 plus the per-warning settings, capped by `spares.max`. |
| X-15 (SETTLED, section 7) | Where gateways/stations sit | SRT-013 crystal gateway orbits (MI 34) | SRT-014 fixed station ring (MI 54; GDR) and SRT-003 drop gates (13r.2) | Drop gates fixed on the globe; stations in a fixed ring; drop the orbiting gateway. |
| X-16 (SETTLED, section 7) | What mining yields | ECO-004 crystals (GDR, newer) | Earlier designs: minerals | Crystals, with minerals as a later item type if wanted. |

---

## 5. Docs made stale by current decisions

| Doc | Section / lines | Overridden by |
| :--- | :--- | :--- |
| `docs/HANDOFF_DESIGN_BRIEF.md` | HB 7.1 conductor map-order pick | ARC-029 |
| `docs/STATIONS_IN_BATTLE_DESIGN_2026-12-07.md` | s7 timer XP | CMB-033 |
| `docs/STATIONS_IN_BATTLE_DESIGN_2026-12-07.md` | s10 boarding Phase 1 in worker | BRD-001 |
| `docs/CREW_WALKING_AND_STATIONS_2026-12-07.md` | build-39 default "station improves, never makes work" | CMB-029 |
| `docs/PENDING_WORK_2026-12-07.md` | L57 skills per battle | CMB-033 |
| `docs/PENDING_WORK_2026-12-07.md` | L380-384 restore points 1/s keep 5 | ARC-030 |
| `docs/RECORDER_LEDGER_DESIGN_2026-12-07.md` | L17, L124 restore points | ARC-030 |
| `docs/WEATHER_IN_THE_MMO_PLAN_2026-12-03.md` | step 1 weather in workers | WX-002 |
| `docs/PLANETARY_WEATHER_LAYERS_PLAN_2026-12-04.md` | three tiers; quarter-step map send | WX-004, WX-006 |
| `docs/SESSION_SUMMARY_2026-12-09.md` | L8 72 shards | ARC-017 |
| `docs/MASSDRIFT_ALIGNMENT_DESIGN_2026-12-07.md` | L142 no collision pods; L138 shards mod 72 | ARC-053, ARC-017 |
| `docs/EGM_WEEK_REVIEW_2026-12-09.md` | L47-49 small shards 5-10, standby off | ARC-017, ARC-046 |
| `docs/WORK_ORDER_TARGET_ARCHITECTURE.md` | s5 (tick, source, seq) ids | VAL-005 |
| `docs/WORK_ORDER_TARGET_ARCHITECTURE.md` | s9 interior stream text | BRD-004 |
| `docs/WORK_ORDER_TARGET_ARCHITECTURE.md` | 13 L173 shard size; 13 L178 big ground ships in Transition | ARC-017, CMB-019 |
| `docs/WORK_ORDER_TARGET_ARCHITECTURE.md` | 13m.2-13m.4 | ARC-033, ARC-005, ARC-061 |
| `docs/EGM_SCENARIO_WALKTHROUGH_2026-12-11.md` | D1.1, D2.3 (full path), D3.3, D4.5, D4.6, D5.1 | VAL-007, CMB-007, ARC-005, ARC-011, ARC-014, ARC-042 |
| `docs/EGM_SCALABILITY_REVIEW_2026-12-11.md` | finding 2 / Part H item 2 (stream partitioning) | ARC-033 |
| `docs/FLEET_DOCTRINE_V0_2026-11-30.md` | radiation wheel (opposite neutral) | WX-008 |
| `mini_mmo/Amann_Mini_MMO_V1/prototypes/04-fields` | opposite neutral; 16% | WX-008 |
| `docs/POLISH_AUDIT_AND_PLAN_2026-11-30.md` | out of energy drift then crash | CMB-005 |
| `docs/design/MULTIPLANE_COMBAT_2026-12-10.md` | huge ground ships extend into Transition | CMB-019 |
| `docs/SHIP_COMPONENT_BIBLE_V0_2026-11-29.md` | captain only sees interior | BRD-006 |
| `docs/NEXT_PHASE_REVIEW_TARGET_2026-11-29.md` | credits / $5 prices | VAL-014 |
| `docs/LATER_NOTES_2026-11-29.md` | orbit servicing free; credits | VAL-012, VAL-014 |
| `DECISIONS.md` | §5 friendly fire always on | CMB-013 |
| `DECISIONS.md` | §22 weather effects off | WX-002 |
| `DECISIONS.md` | §24 8,000 players | ARC-059 |
| `docs/HANDOFF.md` | L168 weather effects off | WX-002 |
| `mini_mmo/Amann_Mini_MMO_V1/docs/MASTER_GAME_BIBLE_R13.md` | L6, L228 8,000 players; L38 friendly fire off; L76/L136/L147 mobile fleet territories; L818 credits; L842 click-map drop | ARC-059, CMB-013, ARC-015, VAL-014, SRT-001 |
| `mini_mmo/Amann_Mini_MMO_V1/docs/R14_MAP_DROP.md` | drop method | SRT-001 |
| `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/Master-interview.md` | answers 14-16, 28, 35, 47, 57-61 (pause) | ARC-011 |
| `mini_mmo/Amann_Mini_MMO_V1/docs/CIRCULAR_DROP_OWNER_RESOLUTIONS.md` | L39 CD-RADIATION-01 pause | ARC-011 |
| `mini_mmo/Amann_Mini_MMO_V1/docs/HANDOFF.md` | L97 closed Circular Drop lobby; L122 pause | SRT-006, ARC-011 |
| `mini_mmo/Amann_Mini_MMO_V1/docs/egm-notes/review/current/Owner-review.md` (and restatements) | on-planet fleet-building mode | SRT-004 |
| `docs/BACKLOG_SWEEP_MERGED_2026-12-10.md` | L21 radiation "owner to confirm" | WX-008 |
| `docs/BUILD_ORDER_2026-12-11.md` | BO 2.4 deletes before sign-off; BO 3.6 "seats" | WX-006, ARC-055 |
| `docs/BUILD_ORDER_2026-12-11.md` | step 8 L80 click-landing drop flow (the orbital-window service stays, SRT-102) | SRT-001, X-15 |
| `docs/BUILD_ORDER_2026-12-11.md` | step 6 L60 "Owner confirms the one-stat worker change"; step 9 L84 per-player KV maps | X-08, X-03 |
| `docs/HANDOFF_DESIGN_BRIEF.md` | s7.2 and s12 "still open" (standby conductor, recovery subject, gated partitions, orphaned shards) | ARC-004, ARC-029, X-01, WO 13r.1-13r.6 |
| `docs/GAME_DESIGN_RUNDOWN.md` | REP, command rank, level, Experience Rank, factions (L90-95, L567-581) | PLY-101..104 |
| `docs/GAME_DESIGN_RUNDOWN.md`, `docs/BUILD_ORDER_2026-12-11.md`, `docs/TODO_MASSDRIFT_COMPLIANCE.md` | crew skills "from commands given" | X-10 |
| `docs/GAME_DESIGN_RUNDOWN.md` | "players join and leave at any time" (s14) | X-09 |
| `docs/WORK_ORDER_TARGET_ARCHITECTURE.md`, `docs/GAME_DESIGN_RUNDOWN.md` | WO 13 L169 and GDR L400 "heat is a service, not a worker job" (weapon heat level only) | CMB-102 |
| `docs/MASSDRIFT_SERVICE_MAP_2026-12-10.md` | L9 shards as the unit, L18 spares off by default, L30 hot-log id by tick, L38 hot log "proposal" | ARC-017, ARC-046, X-14, VAL-005, X-07 |


## 6. Owner answers, 2026-12-11 (audit questions, part B)
| ID | Decision |
| :--- | :--- |
| PLY-101 | **REP is hidden.** It measures team play (trusted team player vs troll or team-killer). A few times a season it updates a vague public flag (for example trustworthy, danger, space troll). Contract posters can filter takers by it. |
| PLY-102 | **Faction rep** is separate: how each in-game NPC faction sees you. You need a faction's rep to buy its tech. |
| PLY-103 | **Command rank** is separate from REP: it sets how many missions you can create per hour or day, and how many players you can hire. |
| PLY-104 | **Level** sets which ships, ship sizes and tech you can buy. |
| PLY-105 | 2026-12-12 | **A player may bring many ships (owner).** "When you deploy … a lot of the ships under your command are AI, or drones. So a player can bring as many ships as they are allowed to, depending on their level." Admission allows several ships per player up to a limit from the player's level (data and settings, e.g. a fleet limit by level); AI and drone ships count toward it. Answers the build 78 question "one ship per player". | ARC-089, CON-015 | CURRENT |
| CMB-101 | **Size counters depend on ship size, type and build.** Rough rule: a ship does best against one size above and below it. Large capital weapons are poor against small, fast ships. All as data per weapon and hull, not fixed rules. |
| SHP-101 | **Ship names:** keep the original names; classify each with a naval class term (frigate, destroyer, cruiser and so on). |
| CON-101 | **Delivery cargo depends on cargo type and the contract.** Some cargo can be airdropped with a radiation shield. Some is too sensitive and explodes (usable as a bomb). A delivery fails if it does not reach the drop point. |
| WX-101 | **Radiation table is the planetary 100 / 66 / 33** (already decided; WO 13f). Closes the "mix table" question. |
| BRD-101 | **Docking to another player's ship needs their acceptance.** |
| BRD-102 | **Ram boarding (owner, 2026-12-12, D10 question 1).** Ramming is done by the ship's ram or boarding head, a part fitted to the ship (possibly only on dedicated ramming ships). Two kinds: (1) **attaching heads** can only lock on where there is a hull breach or something to attach to: a dock, a door or a hatch; (2) **explosive-tip heads** do damage on impact; if the hit makes a breach the ram engages and attaches, and if it does not make a breach the ramming head (or ship) is destroyed or damaged. Head types, damage and the attach rule are data. Attach uses the approved attach rule (the attached ship follows the host's pose); still open: whether docking at another player's hatch this way needs BRD-101 acceptance (D10 question 4). |
| SHP-102 | **Small ships remote-steered and AI-only shooting; the planet disrupts advanced AI:** still wanted. Large AI pods are the answer to the disruption. |
| CRW-101 | **Field repair and healing:** med bays and medics (parts and data). |
| SHP-103 | **All radiation shields glow by type,** so others can see a ship's radiation type and choose whether to engage. |
| ECO-101 | **Ancient crystals, honor bids, crystal maturing:** keep for later. **Real-money concepts: dropped.** |
| PLT-101 | **Mac:** test the browser client on Mac; the server is not a Mac target. |
| OPS-101 | **Message tracing: do it as MassDrift does.** The transcripts show no per-message tracing tool, only the conductor's acks and service monitoring. So the old NATS Monitor V3.1 work is dropped; we use the health reports, the Services table and NATS's own built-in monitoring. |
| — | Still open: balance pass (explained). Closed since: conflicts X-01..X-16 (section 7), turn mode and the part C obsolete list (section 8). |

## 6b. Owner answers to the first test round (2026-12-11)
| ID | Decision |
| :--- | :--- |
| CMB-102 | **Weapon heat level stays on the worker, like ammo.** This is an owner-approved addition to the worker job under CR-10. It covers the per-weapon heat level only. Power, abilities and bursts stay with the heat/power service (ARC-040, CMB-027 stand for those). Supersedes ARC-040 and CMB-027 in part. |
| SRT-101 | **X-12 drops the 20-second drop timer.** Drop gates stay. If a drop timer is ever wanted it is the setting `drop.timerSeconds`, off by default. |
| SRT-102 | **Keep the 20-minute orbital window** (open 20, closed 20): it gives a push-your-luck feeling. Both window lengths are settings (`orbital.window.openMinutes`, `orbital.window.closedMinutes`). The gates are fixed in station orbit (X-15) and the planet rotates beneath them, so each surface area passes under a gate for the open period (owner clarification, 2026-12-11). Supersedes the open question in SRT-101's first wording. |
| SRT-104 | **Drop gate and window by ship (owner, 2026-12-11).** The gate is fixed in one spot in station orbit and is **not geostationary**; the planet rotates under it, so the station view shows the planet spinning beneath the gate, and the aim is one gate as the focus. The 20/20 window (SRT-102) is for a **standard dropship**. An atmospheric ship gets a much bigger radius and more time; an atmospheric carryall transport gets a much bigger radius and time again. Radius and time per ship are data and settings. Clarifies X-15 ("geosynchronous"). | owner answer in session | CURRENT |
| SRT-105 | 2026-12-12 | **Drop gates are dynamic; landing position sets the time left (owner, answers D11 and the ETA part of D12).** Gates: "it's one gate to start off with, but it's dynamic": one gate by default, and extra gates open when it is very busy (WO 13r.2 stands); the busy threshold and the most gates are settings. Time left: "if you land all the way on the right-hand side, you have 20 minutes; if you land on the left side, you get this little 1 minute": the time a landed player has before the window closes runs from `orbital.window.minLandMinutes` (1) at the left edge of the window's area to `orbital.window.openMinutes` (20) at the right edge, by position across the area (linear unless changed later). For a standard dropship; atmospheric ships keep their larger radius and time (SRT-104). | SRT-102, SRT-103, SRT-104, WO 13r.2 | CURRENT |
| SHP-104 | **Atmospheric ships are fast, fragile, expensive glass cannons; the bigger they are, the more so.** Balance numbers are data. | owner answer in session, 2026-12-11 | CURRENT |
| SHP-105 | **Fit code: the garage sends a code for what is installed on each ship and where (owner 2026-12-12) [OURS - MassDrift has no garage].** Owner: "the garage is going to have to send a custom ID showing what's installed on each ship and where … like a mathematical formula that displays the layout, like an encoding … that plus a unique identifier of the player will make it so that they load each ship properly." Design: (1) the **layout code** is a reversible encoding of the fit (each part's type id, version, grid position and rotation, in a fixed sorted order), so the code alone rebuilds the layout; (2) a short **check hash** of the layout code catches a damaged or tampered code; (3) the **ship id** is the player id plus a per-player ship number, so two identical fits stay two ships; (4) identical fits share one layout code, stored once in a fit library (key-value) and read by code. The garage sends ship id, layout code, check hash and the frozen stats at launch; the worker uses only the stats and the code (CMB-106), never rebuilds a layout. Encoding format, part-id table and version rules are settings and data, decided at build 6B. | CMB-106, ARC-040, step 6B | CURRENT |
| OPS-102 | **Each differing timing number is its own setting, defaulting to today's value.** Tick length limits (conductor and recorder), heartbeat stale age (service table and health check), worker-ready waits (recovery, first start, two launchers) and tick/phase timeouts (five places) each get a named setting so they can be made equal or different later. Nothing is hard-coded. The step 4 harness measures them; until then defaults equal current behaviour. Open: should the recorder follow the conductor's real tick length instead of its own limit? | owner answer in session, 2026-12-11 (after the build 68 differing-copies list) | CURRENT |
| WX-102 | **Weather lead is one setting, `weather.leadSteps`, default 2 (the Band Lab value).** Band Lab is the newest weather model (WX-002); the planet code's older 1 is dropped. | owner answer in session, 2026-12-11 (after the build 68 differing-copies list) | CURRENT |
| WX-103 | 2026-12-11 | **Weather rates are settings (build 70).** `weather.planetStepMs` 5000, `regionStepMs` 750, `localStepMs` 350, `cooldownMs` 2800, `blendWindowMs` 5000, `viewFrameExpiryMs` 4000 / `viewFrameExpiryMaxMs` 6000, `publishMinMs` 1700, `publishMaxTiles` 64 are live (re-read each cycle); `weather.stepMs` 11500 and `weather.model` are restart. `weather.model` choices are bandlab (default), blobSky, stormLab, geo; nothing is deleted. The code has only a republish floor (1700 ms) and a 64-tile batch, no true max rate, so WX-006's "max rate" is met by those two. [OURS - gap-fill] | owner: "keep everything tunable"; WX-002, WX-004, WX-006 | CURRENT |
| WX-104 | 2026-12-11 | **Client weather smoothing (build 71) [OURS - gap-fill].** The client keeps the last two frames of each weather layer and renders one step behind the server clock, blending between them by server timestamps; it never extrapolates, holds the newer frame when the gap exceeds `weather.viewFrameExpiryMs`, and `weather.smooth.enabled` 0 restores the old behaviour. Local and middle weather share one regional frame today, so the delay uses `weather.regionStepMs`. Live globe weather stays in build order step 6. | owner step 2 plan approval; TODO s13 | CURRENT |
| CMB-105 | 2026-12-11 | **Combat numbers live in a data library (build 72).** The 68 tunables, the nine ship classes, the ordnance numbers and the lock grades moved from `sim.js` to `02-combat/data/combat-data.js` (one file: ship rows carry their own gun columns). `sim.js` clones them at load, so `tune` still works. **Everything stays tunable exactly as it was; there is no canonical set** (owner: still beta testing, lock in later if ever). The extraction and juggle prototypes keep their own values. Ship rows leave room for a `components` list because ships will later act from the parts inside them (nothing invented). Data libraries in `data/` folders are counted as data packs by the new-numbers check. | owner answer in session, 2026-12-11 | CURRENT |
| CMB-106 | **The worker tracks weapon and ability use in battle (owner 2026-12-12, PRC-017: MassDrift's worker state carries hit points, activations, power and modules, and the defender's worker announces activations).** Owner: "skills and abilities with like weapons that have cooldowns and uses … the worker manages and tracks those, right?" On the worker, every tick: cooldowns, uses and charges left (ammo, CMB-102 heat level), ability activations and their timers, and the power drawn and left. Off the worker, sent as a change packet only when they change: what is installed and its limits (garage, frozen at launch), crew skill bonuses (crew service, X-10), and environment multipliers (environment service). Supersedes in part ARC-040 and CMB-027 ("heat, power, abilities and bursts … handled by a service") and the build order's "heat, power and abilities service": that service now only works out the limits from the ship's contents and sends them on change. |
| CMB-107 | **Lock ring follows the hull outline; a circle first (owner, answers D12).** "It would be best if it outlined the hull's outline, but we were doing a circle just to make it simple at the time." Target: the lock zone follows each ship's hull outline (from its layout, SHP-105). First version: a circle sized to the ship's hull radius, `lock.ringOffset` as the margin (CMB-104); the outline replaces it in a later build. |
| ARC-084 | 2026-12-11 | **Id-keyed ship store and open-roster caps (build 73) [OURS - gap-fill].** Ships are held in a store keyed by id (`02-combat/ship-store.js`): add, remove, replace, move-slot, insertion order kept, ids never reused or shifted. `sim.units` stays as a live view. Team is `seat mod roster.teams` (default 2, same assignment as the old `seat & 1`); worker count is `workers.count` (default 2); seats come from `seats.max`. All are restart-scope settings. Checkpoints restore by id and no longer need exactly two workers. This changes worker-side simulation code and was approved as part of the step 2 plan (CR-10). Left index-based on purpose until slots arrive in step 3: slice merge, ownership by `id % workers`, two-sided combat state (human/AI flag, money, build queue). | owner approved step 2 plan, 2026-12-11 ("approve everything ... go all the way through 73") | CURRENT |
| ARC-085 | 2026-12-12 | **Spine bus interface and streams (build 74, step 3A) [OURS - gap-fill where marked].** New code in `prototypes/spine/` (old code untouched, still the default). Streams under prefix `amann.spine`: `raw_inputs`, `inputs_oneoff` (`inputs.oneoff.<slot>`), `combat_recovery` (`combat.recovery.<shard>`, 8 kept per subject = `recovery.keepSlices`), `changes` (`change.<slot>`), `hot_log` (`value.<kind>`); KV `inputs` (key `<slot>.<ship>`) and `shardmap` (keys `shards`, `slots`). `mapVersion` is the shard-map record version; every write is compare-and-set on the KV revision. Slot to shard follows the formula as the starting layout and the map as the authority (HB 3.1). Partitions: `streams.partitions` default 1; above 1 each stream splits into `<name>_p<k>`. Gap-fills: stream names for raw inputs and hot log, pull consumers, KV values are plain JSON, dedup window capped at stream max age. `slots.count` and the hash settings are scope newWorld (HB 9). Open: HB 9 names `recovery.slicesPerSubject` and per-stream partition settings; build 74 used `recovery.keepSlices` and one `streams.partitions`. | step 3 plan (PRC-013); proposals ARC-077 to ARC-081 | CURRENT |
| ARC-086 | 2026-12-12 | **New conductor (build 75, step 3B) [OURS - gap-fill where marked].** `prototypes/spine/conductor.js`, beside the old conductors (untouched, still default). One job: publish `combat.sync.tick` `{tick, mapVersion, lastGoodTick}` every `tick.ms`; collect acks from `tick.gatedRoles` members only (one wildcard, `combat.sync.ack.>`); a member missing `tick.ack.deadTicks` (3) ticks is dead and its shards are copied from the shard map's takeover list by compare-and-set; it never picks a worker; an all-dead list marks the shard orphaned for the coordinator. The world waits (no tick skipped); the missed tick is not re-run (ARC-076). `lastGoodTick` = latest tick whose gated acks are all in; a tick closed by the dead rule is skipped over (HB 5.2), not required to be good. Passive standby promotes by a KV lease (`conductor.leaseMs` 375, must exceed `(deadTicks + 1) * tick.ms`) (X-01). Gap-fills: ack subjects for collision and visibility, role token `worker` vs setting `workers`, lease record, roster rule (a spare that owns shards acks), dead rule measured as `deadTicks * tick.ms` of waiting. Not built: `tick.catchUp`, `tick.ack.deadMode`, map-version history lookup (HB 3.3). Owner to confirm: the lastGoodTick wording above, and whether a spare acks. | step 3 plan (PRC-013); ARC-004, ARC-005, ARC-076, X-01 | CURRENT |
| ARC-087 | 2026-12-12 | **Inputs, validators and change packets (build 76, step 3C) [OURS - gap-fill where marked].** `prototypes/spine/inputs.js`, `changes.js`, `route.js`. Validators are stateless copies sharing ONE durable pull consumer on `raw_inputs` (each input handled by one copy); configurable pre-check list `validator.checks` (schema, rate, ownership, size, range); continuous controls go to the inputs store `<slot>.<ship>` (latest wins, compare-and-set on clientSeq), one-offs to `inputs.oneoff.<slot>`, service actions to `svc.<service>.<action>`, rejections to `anticheat.rejected`. A message is acked only after its downstream write; msgId dedup makes a replay harmless. Change packets go to `change.<slot>` with a unique id and `applyAtTick`; the worker-side helper `createChangeReader` returns due packets in order (applyAtTick, source, seq, id) and keeps a bounded applied-id set so a replay applies each id once. **Across a takeover this holds only if the new reader is given the loaded applied state (or the consumer starts after the slice); step 4 must do that.** Gap-fills: rate buckets per validator copy; a packet older than the applied memory is dropped as expired; clientSeq must rise per player (a control with a lower seq than the stored one is skipped as stale; other kinds rely on msgId dedup only); how invalid envelopes reach anti-cheat is covered by `inputs.test.js` and the owner is asked whether they should; changes are acked on apply, not after the slice is stored; placeholder service names (hangar, market, crew, contracts). Owner to confirm those. | step 3 plan (PRC-013); ARC-077 to ARC-081 | CURRENT |
| ARC-088 | 2026-12-12 | **New coordinator (build 77, step 3D) [OURS - gap-fill where marked].** `prototypes/spine/coordinator.js`, run as copies with one active placer holding a KV lease; the lease record `{holder, epoch, renewedAt}` carries a fencing epoch that rises on every promotion, every shard-map write carries it, and a write with a lower stored epoch is refused (`STALE_EPOCH`, one backward-compatible option added to `maps.js`). It is the only writer of placement: initial shard map, per-shard takeover lists (spare first, then least loaded, never the owner), placement of shards the conductor marked orphaned, planned moves (`fromTick` at least `placement.leadTicks` ahead), drains, move-back (after both minimums), balance by measured load, and service copies through an injected launcher (`placement.<service>.{hosts, cores, copies}`, restart rate limit, one-at-a-time upgrade). It does not tick, validate, simulate or judge health: a stale worker heartbeat only means "not a placement target"; service copies are stopped or replaced only when they report `stopped` or `draining` themselves or when a flag arrives on `coord.flag.service.<copy>` (sent by the health watcher, build 79) [OURS - gap-fill]. `conductor.js` unchanged. Subjects: `coord.worker.<id>`, `coord.load.<worker>`, `coord.service.<svc>.<copy>`, `coord.warnings`. Owner to decide: move-back settings (the brief says `handoff.moveBackTicks` 150 and `moveBackMinUpTicks` 800; the build used `moveBack.minTicks` and `moveBack.minMs`, and automatic move-back skips a promoted spare as the brief says); settings named as shares (`balance.highShare`) not percents; lease in ms not ticks; new empty workers get no shards without load reports; slot locks only refuse a move (no `lockWaitMaxTicks` wait); a planned `fromTick` later than a following crash write's `fromTick` can make the conductor pick that version early. | step 3 plan (PRC-013); ARC-003, ARC-004, ARC-046, X-14 | CURRENT |
| ARC-089 | 2026-12-12 | **Connection gateways and admission (build 78, step 3E) [OURS - gap-fill where marked].** `prototypes/spine/gateway.js`, `admission.js`, `memory-transport.js` (tests only). Gateways run as copies of at most `gateway.maxPlayersPerCopy` (300) clients, no seats; a full copy refuses a connect before authentication and publishes `gateway.load.<copy>`; which copy a client picks is left to the transport layer. Ingress is `publishRawInput` only; egress reads `combat.slice.<worker>` for the shards that hold the clients' ships and re-subscribes on a map-version change. Missing slice: repeat the last frame for `gateway.missingSliceHoldTicks` (3) ticks, then a `stale` marker; after a gap or a new sender, a snap (HB 8.3). The gateway carries no weather (SR #17). Admission copies share one durable consumer on `svc.admission.join`; ship ids by `admission.idScheme` (`prefix`: `<copy>-<nonce>-<counter>`, or `sequence`: a KV counter by compare-and-set); the join record is keyed by request id so a replay reuses the first ship; the ship is added by an `add ship` change packet with an id derived from the request; `admission.maxJoinsPerSec` delays, never drops. Gap-fills: slice and frame formats (whole state assumed; the docs give no field list), hold counting by slice tick numbers (gateways are not in the tick listener table), the snap rule, previous owner accepted before `fromTick`, the clientSeq base, load subjects. Open: a player reconnecting to a full copy is refused; the same player on two copies at once needs a presence service; stream max ages (133 ticks) force tests to raise `changes.maxAgeTicks`. `join:admission` added to the default of `validator.serviceRoutes`. Also fixed a build 76 bug: `publishChange` passed `source: undefined` and overrode the bus default. | step 3 plan (PRC-013); SR #17, SR #18, HB 8.3 | CURRENT |
| ARC-090 | 2026-12-12 | **Service skeleton and worker health watcher (build 79, step 3F) [OURS - gap-fill where marked].** `prototypes/spine/service-skeleton.js`, `health-watcher.js`, `fake-bus.js` (tests only). Every service type shares one durable consumer; a copy reports health once per tick. **Missed tick [OURS - gap-fill, owner to confirm]:** a copy is owed a report up to tick N-1 when tick N is heard on `combat.sync.tick` (listened to only); missed = max(0, N-1-last-(`service.reportEveryTicks`-1)). 1 missed = hold (work stays queued), 2 = hand-out (the consumer's ack wait is `missTicksHandOut` x `tick.ms`, so JetStream gives the item to another copy), `service.silentRestartTicks` (40) = flag on `coord.flag.service.<copy>` (build 77 acts on it). Gated types (visibility, collision) have no queue; they hold fixed partitions by lease in KV with an epoch; a crashed copy's partitions move after 2 missed ticks, and the partition count and key rule never change. Load-limit requests on `coord.request.service.<type>` with cascade limits (`cascade.maxNewCopiesPerWindow` + `cascade.windowMs`, cool-down, restart share, global and per-type caps) and back-off. **Health watcher:** separate service; per-worker rolling baseline of tick-start-to-ack time on its own clock; green/yellow/orange/red from ratio thresholds (settings, starting guesses for the step 4 harness); samples taken while orange or red stay out of the baseline; orange sends one `coord.warnings` (existing pre-copy subject); all workers slow together sends no warning and, if validators' queue is deep, flags `coord.hold.workers` and `health.degrade` steps. It never moves a shard and never uses the conductor's subjects. Not changed: conductor, workers, coordinator. **Owner decisions open:** the missed-tick definition; the coordinator does not read `coord.request.service.<type>`, `coord.hold.workers` or `health.degrade` yet; no automatic drain after `health.drainAfterTicks`; memory, GC, CPU and error signals from HB 6.4 are not built (workers may not change, CR-10); "ingest-bound" means queue depth of `health.ingestService` (default `validator`); a copy pulls one item per free slot (`service.concurrency` 1) and sends in-progress acks (`service.workingShare`) so a slow healthy copy keeps its item and a hung one loses it after 2 ticks (one backward-compatible line added to `bus.js`: `working()`); handlers should still be repeat-safe; no lease for several watchers. | PRC-013, ARC-048, ARC-088, CR-8, CR-10, CR-14 | CURRENT |
| ARC-091 | 2026-12-12 | **Hand-off harness core (build 80, step 4A) [OURS - gap-fill where marked].** `prototypes/harness/` (virtual-worker, stub-sim, map-view, auditor [test-only], traffic, world, scenarios, runner, tests). Virtual workers run MassDrift's two-step tick on the real step 3 conductor, coordinator, maps and streams, with stub ships; the runner prints a PASS/FAIL table for HB 10.4 checks 1 (planned move within one tick boundary), 2 (no slot owned twice), 3 (no ship lost), 4 (no input or packet lost, applied once) and 6 (bytes per hand-off), every threshold a setting (`test.*`, plus `recovery.ackAfterStore` from ARC-078). Empty evidence is a FAIL (checks 1 and 6 show n/a, neither pass nor fail, only in a scenario that plans no move). Scenarios: steady, balance, drain, move-back (move-back here is a planned move away and back [OURS]; the coordinator's real `moveBack` needs a crash and is build 81). Each check has a test that passes on the real spine and a test that breaks the rule on purpose and proves FAIL. A run expected to exceed `test.ownerApprovalOverMin` is refused without `--owner-approved`. No spine, game, conductor, worker or coordinator file changed. **Owner decisions open:** one-offs are acked on receipt and de-duplicated by applied ids stored in the section (HB 4.2 says ack after the recovery message); per-slot consumers do not scale to 4,096 slots (a later build); tests use a 30 ms tick in one Node process, so a very slow machine could show a false FAIL; the simulated load and sim are stubs. | PRC-014, PRC-015, HB 10, ARC-078 | CURRENT |
| ARC-092 | 2026-12-12 | **Fault injection and checks 5, 8, 9, 10, 11 (build 81, step 4B) [OURS - gap-fill where marked].** `prototypes/harness/` gained `fault-injector.js` (per-subject delay, jitter, loss, slow workers, worker kills before apply, mid-calculate, after publish before ack, after ack; conductor, coordinator and gated-copy kills; deterministic from `test.seed`), `fence.js`, `services.js` (egress probe, lasting-effects log, gated pod wrapper) and 18 scenarios. New checks, each measured from what the bus carried: #5 crash takeover resumes within `test.takeoverResumeTicks` and total slowdown within `test.takeoverSlowTicks`; #8 hit claims survive moves and kills (none lost, none doubled); #9 a zombie's late slices are never used (measured on egress frames); #10 nothing lasting for a tick above lastGoodTick (reads `value.>`); #11 gated copy loss stretches at most `service.missTicksHandOut` ticks. Real step 3 pieces exercised: conductor failover, coordinator standby, orphaned shard placement, and the coordinator's real `moveBack` after a crash takeover (replacing build 80's planned move away and back, which stays as scenario `moveback`). Each check has a passing test on the real spine and a break test that proves FAIL and names the broken thing. No spine, game, conductor, worker or coordinator file changed. **Owner decisions open:** (1) check 11 passes only narrowly: nothing in step 3 builds a gated roster or gives a gated copy its own tick ack, so the harness injects both [OURS]; at the harness default `test.deadTicks` 6 it would FAIL; (2) a possible HB 7.7 gap found under CPU starvation: claims applied from a slice of an unconfirmed tick before the fence is known are doubled when the new owner redoes that tick with different claim ids; decide whether claim ids must be deterministic across a redo or consumers must wait for lastGoodTick; (3) NATS restart scenario not built; (4) the 30 ms tick in one process can give false deaths under CPU starvation; (5) one consumer per slot in the virtual worker does not scale to 4,096 slots. | PRC-014, PRC-015, ARC-091, HB 10, HB 7.7 | CURRENT |
| ARC-093 | 2026-12-12 | **SCRAPPED by the owner 2026-12-12 ("let's scrap ChatGPT's work"): all its code and docs were removed in a revert commit; nothing below is in the branch. Kept only as a record.** **Ladder, virtual players and the scale ladder (build 82, step 4C), PARTIAL [OURS - gap-fill where marked].** Written by another AI (ChatGPT) on a local branch from base `31b584c`, brought in by the lead from `continuation.bundle` (HEAD `7fd82b2`) and checked independently. `prototypes/ladder/` (runner, players, metrics, gateway-adapter, settings + `profile.json`, verify-results, trial/) and `tools/cargo-trial/` (disposable-copy cargo and journal trials). Virtual players connect like real players (PRC-015): the real gateway copies, admission and validators of build 78 over the in-memory transport; three modes (static, scripted, bots); check 7 per worker p99 and hand-off time. Ladder values live in the ladder's own `profile.json` with a validated override (`AMANN_LADDER_SETTINGS`), not in `shared/setting-defaults.js` [OURS; owner to confirm or move]. **Lead's independent runs (2026-12-12):** spine 120, harness 13/10/19/14, defaults 5, registry 8, server, new-numbers 4151, ladder tests 19 all pass; ladder steps 5, 25, 50, 100 in all three modes passed (12 of 12; static and bots show check 4 incomplete: no one-off events). Their reported matrix: static passed to 100, scripted and bots failed at 250, all failed at 500 and 1,000; everything shared one Node process, so these show where a single-process test breaks, not distributed capacity; the 100 step missed timing in some of their later controls but passed three modes in the lead's run: unproven either way. **Findings kept:** (a) the journal accepts 128 effects per transaction, so a 250-ship deployment can commit 128, lose the receipt and retry to 128 deployed and 122 aboard (a synthetic crash demonstration; VAL-010, VAL-023): needs an owner decision (atomic deployment group with stable id, content digest, ordered bounded parts and an idempotent receipt) before anyone builds it; (b) the old game server (`prototypes/02-combat`, the default) fails at 250 pilots on startup (INVALID_SCHEMA from 250 deployment effects against the 128 limit, and a 1,345,896-byte `state.full` against the 1,048,576-byte NATS limit in conductor mode): old-code issues for step 5 planning, not spine issues; (c) a worker reading a missing recovery record during an occupied transfer needs explicit handling. **Still open:** the 250, 500 and 1,000 rows (the full ladder is about 6.3 minutes, so the owner runs it), build 83 is not started. | PRC-014, PRC-015, ARC-091, ARC-092, HB 10 | SUPERSEDED |
| ARC-094 | 2026-12-12 | **Owner answers to D3, D5, D6, D7, D8 and bus trust.** **D3** (owner: "treat it the same way as any other gun in MassDrift"; PRC-017): one-off commands (dodge, missile release) take exactly the path MassDrift's fire inputs take: client to gateway, the `raw_inputs` JetStream stream, a validator on the shared durable consumer (acks only after it has forwarded the checked input), the owning worker by shard, applied in the next tick (input in tick N is processed in tick N+1). No separate rule for one-offs. **D5** confirmed as built (ARC-090): every service copy reports once per tick and is behind by the number of reports it has missed; MassDrift's pods all check in every tick. Load check: one small health message per copy per tick is about 13 messages a second per copy at 75 ms ticks, far below NATS's measured rates (MassDrift's own run shows NATS moving about 13,600 messages a second of full slices); `service.reportEveryTicks` can thin it if ever needed. **D6** yes: the coordinator reads `coord.request.service.<type>`, `coord.hold.workers` and `health.degrade` (build 6M). **D7** (owner: "a MassDrift question"): MassDrift runs its pods on Kubernetes, which measures CPU and memory per pod from outside the program; workers report nothing extra. So the health watcher reads CPU and memory per worker process from the host or launcher (or the platform's metrics), not from the worker: no worker change (CR-10). **D8** kept: the `working()` line in `spine/bus.js` (a slow but healthy service tells NATS it is still working on an item, so the item is not handed to a second copy). **Bus trust** (owner: "up to you"): the internal bus stays trusted on the private network for now; before any public test, each service role gets its own NATS user with publish and subscribe permissions limited to its subjects (NATS accounts and permissions), so a slice or ack can only come from the role that owns it. [OURS - gap-fill] | PRC-017, ARC-090, ARC-089, CR-10 | CURRENT |
| ECO-102 | **Ship cost fallbacks are settings** (`ship.costFallback.fleetDraft` 600, `ship.costFallback.salvage` 400). Real salvage value will be a share of the ship's value, including its components, and only while it has not crystallised. Not designed yet. | owner answer in session, 2026-12-11 (after the build 68 differing-copies list) | CURRENT; design open |
| ECO-103 | 2026-12-12 | **Salvage value is a share of the ship's value, by damage (owner, answers D12).** "Salvage is a percentage of the ship's value, depending on how damaged it is." Salvage = ship value (including components) x a share that falls with damage; the curve and its limits are settings; only before the wreck crystallises (ECO-102). | ECO-102, SHP-105 | CURRENT |
| CMB-103 | **Ships do not go dormant.** The Dormant tier (never fires) is switched off by setting `gate.dormantEnabled` (default 0). The code stays, flagged as legacy and ignored for now. This is an owner-approved change to the combat simulation (CR-10). | owner answer in session, 2026-12-11 (after the build 68 differing-copies list) | CURRENT |
| CMB-104 | **Lock ring offset stays 8.5 as a setting (`lock.ringOffset`); the stale comment saying 7 is fixed.** Open design question: the ring should come from each ship's hull radius (data, later from its components) rather than one number. Hull outline versus a plain radius is undecided. | owner answer in session, 2026-12-11 (after the build 68 differing-copies list) | CURRENT; design open |
| ARC-082 | 2026-12-11 | **Settings registry [OURS - gap-fill].** Settings live in a JetStream key-value bucket (`amann_settings`), each with a default, scope (live, restart, new world), version and short history. Reads are a local map lookup. Writes are admin-only through the build 67 admin lock; the bucket itself has no per-user access control yet. Names are dot.case. Everything stays tunable; nothing is locked. Processes other than the server see a change only if they run their own registry on the same bucket (not wired yet). | owner answer in session, 2026-12-11 ("it's in JetStream, turn it on"; "keep everything tunable") | CURRENT |
| ARC-083 | 2026-12-11 | **New-numbers check.** A test fails when a file gains hard-coded numbers beyond its saved baseline (4,453 literals today); the baseline shrinks as later builds move numbers out (CR-14). | build 69 plan; owner approved the step 2 plan | CURRENT |
| SRT-103 | **The landing point changes the ETA** (far-side landing gives more time), unless the player plans to stay on the planet. Exact geometry is still open (GDR section 16). | owner answer in session, 2026-12-11 | CURRENT |
| WX-101 (confirmed) | **Radiation table is 100 / 66 / 33.** WX-008's 100 / 67 / 34 is superseded. |

## 7. Owner rulings on conflicts X-01..X-16 (2026-12-11)
**Owner confirmed (2026-12-11, in session): use all the suggestions.** Rows marked "(suggestion)" are approved as written.

| Conflict | Ruling |
| :--- | :--- |
| X-01 | One active conductor; the standby is passive until promoted (suggestion). |
| X-02 | CR-14 reads "small slots are the default, grouped into shards" (suggestion). |
| X-03 | **MassDrift way:** visibility services produce bitmaps sent to the workers and merged as partials. Any copy that gateways read comes from the same output; no second design. |
| X-04 | Balance by measured slot time is the default. **Gravity placement later, only if it cuts traffic inside one worker, tested on its own branch.** |
| X-05 | Dropship counts as Cruiser-size for collisions (suggestion). |
| X-06 | Disconnect: keep last order; the tether turns the ship back at the edge (suggestion). |
| X-07 | Owner signs off the hot-log design as written in WO s5 + 13o (suggestion). |
| X-08 | **Approved on the worker:** the radiation stat change is key gameplay like ammo. It runs **only when a ship's radiation type changes**, never every tick. |
| X-09 | **Joining a launched crew is possible through a working crew printer on that ship** (powered and supplied). Otherwise join at a dock or drop gate. No free teleport. |
| X-10 | **Crew skills grow per mission, contract or fleet action, from what the crew member actually did.** |
| X-11 | Size step is a setting, default 4x area (suggestion). |
| X-12 | **Keep orbital drop gates; drop the 20-second drop timer.** Drop duration is unknown and is a setting to tune. |
| X-13 | **Rebuild the server; reuse whatever code fits.** |
| X-14 | Spares: default 1, plus per-warning spares up to `spares.max` (suggestion). |
| X-15 | **Crystal drop gates sit in geosynchronous orbit, like the space stations of all NPC factions.** No orbiting (moving) gateway. |
| X-16 | Mining yields crystals; minerals possible later (suggestion). |

Part C obsolete items: closed in section 8.

## 8. Part C closed by the owner (2026-12-11)
Closed as obsolete, no work planned: per-system `docs/design/` notes (audit 1.17); first `hello` lacks seed/mode (1.21, 8.35); one-time 81 ms fit spike (8.37); restore-point age warning (8.82); command REJECTED mis-mark (8.83); distance-map update levels (1.11); **turn mode dropped** (decision 21, audit 1.8, 1.24).
