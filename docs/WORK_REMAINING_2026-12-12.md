# Work remaining after build 81: instructions and pass tests (2026-12-12)

Owner request (2026-12-12): "scrap ChatGPT's work … look at all the work we have left and write detailed instructions and the pass tests required to roll it all into our existing work." ChatGPT's continuation (ladder, cargo trial, its docs) was removed in a revert commit; ARC-093 is marked SCRAPPED. Everything below builds on what is in the branch now: the step 3 spine (`prototypes/spine/`, builds 74 to 79) and the step 4 harness (`prototypes/harness/`, builds 80 and 81).

Sources: `docs/BUILD_ORDER_2026-12-11.md` (steps 5 to 12), `docs/HANDOFF_DESIGN_BRIEF.md` (HB), `docs/WORK_ORDER_TARGET_ARCHITECTURE.md` (WO), `docs/STEP4_BUILD_PLAN_2026-12-12.md`, `docs/DECISIONS_REGISTER.md`, `docs/HANDOFF_2026-12-11.md` sections 9 to 12, `docs/HANDOFF_2026-12-12.md`, `docs/compliance/BUILD_74.md` to `BUILD_81.md`.

Build numbers from 82 on are **provisional**: a build gets its number when it starts. Steps are in the build order's sequence. Nothing here is a decision; open decisions are listed in section 2 and must be answered by the owner and written into the register first.

---

## 1. How every build is done (unchanged pipeline)

1. **Drift guard.** Read `docs/CORE_RULES.md`, `docs/DECISIONS_REGISTER.md`, `docs/INDEX.md`; run `node tools/check-doc-index.js`.
2. **Gate check.** Confirm every owner decision the build depends on (section 2) is answered and in the register. If one is not, ask; do not guess.
3. **Builder** (Sonnet; Opus for architecture or a CR-10 worker change) writes the code beside the old code, behind a setting, with tests. Old code stays the default until step 12. Nothing is deleted.
4. **Lead re-runs every test** independently (section 1.1), one file at a time.
5. **Rules check** by a reviewer: `docs/compliance/BUILD_<n>.md` per `docs/COMPLIANCE_CHECK.md`. Every finding is fixed or listed for the owner. A blocking finding stops the commit.
6. **Register row** (ARC/CMB/VAL/… id, date, what was built, owner decisions open) and **INDEX row** for the compliance doc.
7. **Commit and push** to `claude/affectionate-mendel-j26fdb`. No pull request unless asked.

Rules that apply everywhere: CR-1 to CR-15; every number a setting in `prototypes/shared/setting-defaults.js` with its name in `02-combat/setting-defaults.test.js` (no side settings files); anything not from MassDrift labelled `[OURS - gap-fill]`; runs over 5 minutes are the owner's (`test.ownerApprovalOverMin`); never run `02-combat/test.js` or `03-architecture/bench.js`.

### 1.1 The standard verification set (run for every build, all must pass)

Start a private NATS server with JetStream on 127.0.0.1:4222 (temporary store folder). Stop only that process at the end.

| Command (from `mini_mmo/Amann_Mini_MMO_V1/prototypes`) | Pass |
| :--- | :--- |
| `cd spine && node --test *.test.js` | 120 or more pass, 0 fail, 0 skipped |
| `cd harness && node harness.test.js` | 13 or more pass |
| `cd harness && node breaks.test.js` | 10 or more pass |
| `cd harness && node faults.test.js` | 19 or more pass |
| `cd harness && node scenarios.test.js` | 14 or more pass |
| `node 02-combat/setting-defaults.test.js` | all pass (expected-names list updated) |
| `node 02-combat/settings-registry.test.js` | all pass |
| `cd 02-combat && node server.test.js` | exit 0 |
| `node tools/check-new-numbers.js` (from `Amann_Mini_MMO_V1`) | passes; baseline 4151 unless the build deliberately moves numbers into settings (then the new baseline is recorded in the register) |
| `node tools/check-doc-index.js` (repo root) | covers every document |
| every new test file of the build | passes 3 runs in a row, one at a time |
| `node harness/runner.js all` (from `prototypes`) | OVERALL PASS, under 5 minutes |

Harness files are sensitive to CPU starvation (30 ms test tick in one process): run them on an idle machine. A failure is captured (test name and output) before any rerun; flakes are recorded, never hidden.

From step 5 on, add the step's own game tests (listed per build) and the old game's existing tests that the build touches.

---

## 2. Owner decisions that gate work (answer before the build that needs it)

**Settled 2026-12-12: D11 and the ETA part of D12 by SRT-105 (one gate, more when busy; 1 to 20 minutes by landing position), the lock ring by CMB-107 (circle first, hull outline later), salvage by ECO-103 (share of value by damage). D3, D5, D6, D7, D8 and bus trust by ARC-094 (one-offs travel like MassDrift fire inputs; check-in every tick confirmed; coordinator reads the requests; CPU and memory measured from outside the worker; `working()` kept; per-role NATS permissions before any public test); several ships per player up to a level limit by PLY-105. D9 by VAL-101 (stage big deployments, 128 at a time). By PRC-017 (owner: where MassDrift has a method, use it): D1 (gated pods ack every tick, as MassDrift), D2 (defender authority for hits: the hit ship's worker claims and applies its own hits; no hit messages or hit ids), D4 (real worker follows the harness protocol, listening per shard).** The harness's cross-slot hit claims become MassDrift defender-authority hits in build 82, and check 8 becomes "every hit applied once by the hit ship's own worker, also after a crash". The rows below are kept for the record.

| # | Decision | Blocks | Options (recommendation first) |
| :--- | :--- | :--- | :--- |
| D1 | Gated copies (visibility, collision) need their own tick ack and a roster (check 11 passes only by luck today) | build 83, step 9 | (a) per-partition acks in the gated service copy and a gated roster the conductor reads (recommended; changes step 3 code, not workers); (b) a rule `tick.ack.deadTicks - 1 <= service.missTicksHandOut` with a test; (c) reword HB 10.4 #11 to "at most the dead-worker time" |
| D2 | Claim ids stay the same if a tick is redone (HB 7.7 gap) | step 5 | (a) each claim carries the sender's incarnation and map version, receivers drop claims from a non-owner, and the target is fixed in the projectile at fire time with the id derived from the shooter's life (recommended; CR-10 worker change); (b) apply claims only up to lastGoodTick (a tick of latency, not MassDrift) |
| D3 | One-off inputs acked on receipt (harness) vs after the recovery message (HB 4.2) | step 5 | (a) ack after the recovery message, as HB says (recommended); (b) ack on receipt and de-duplicate by stored ids |
| D4 | The virtual worker's hand-off protocol is the template for the real worker | step 5 | yes (recommended), with the per-slot consumers replaced by per-shard consumers so it scales to 4,096 slots |
| D5 | Missed-tick definition for services that never ack (ARC-090) | step 6 | confirm as built (one report per tick, counted against the conductor's tick) or another definition |
| D6 | Who reads `coord.request.service.<type>`, `coord.hold.workers`, `health.degrade` | step 6 | (a) a small subscriber in the coordinator (recommended; no new job: it already launches copies); (b) the launcher; (c) a separate service |
| D7 | Worker health signals beyond tick time (memory, GC, CPU, errors, backlog; HB 6.4) | step 9 | (a) add them to the workers' existing ack (CR-10); (b) watcher stays with ack time only |
| D8 | The one `working()` line added to `spine/bus.js` in build 79 | none (confirm) | accept or ask for another form |
| D9 | Journal deployments larger than one journal transaction (our old `circular/journal.js` accepts at most 128 effects; a 250-ship deployment cannot be one transaction) | step 7 | (a) one logical deployment group with a stable id, content digest, ordered bounded parts, one durable decision and an idempotent receipt; all or none visible (recommended); (b) raise the limit (moves the problem); (c) cap deployments at 128 ships. This point came from ChatGPT's report; it is checked in our code (journal.js line 89) but not yet reproduced by us |
| D10 | Ram-and-seal boarding, chained docking, crew printer vs respawn chamber, ship gifting and sale, door hacking, exosuits, tips | step 11 | design decisions from the defend-a-miner scenario; not needed before step 11 |
| D11 | One gate only, or extra gates under heavy load (WO 13r.2) | step 8 | one gate (owner's last word) or extras under load |
| D12 | Lock ring from hull size or hull outline (CMB-104); salvage as a share of ship value (ECO-102); ETA geometry for far-side landing (SRT-103) | steps 8 and 11 | design detail for the owner |

---

## 3. Step 4 (finish): builds 82 and 83

### Build 82 (4C): virtual players and the lower ladder

**Instructions.** In `prototypes/harness/` (no separate ladder folder; one runner):
- `players.js`: virtual players that connect like real players (PRC-015): each opens an in-memory transport connection (`spine/memory-transport.js`) to a real gateway copy (`spine/gateway.js`), is admitted by the real admission service (`spine/admission.js`) and sends inputs only through the gateway into `raw_inputs` and the real validators (`spine/inputs.js`). No direct writes to the inputs store. Gateway copies, validator copies and admission copies are each a setting (`test.gatewayCopies` etc.).
- Three modes (`test.modes`): static (no commands), scripted (pre-generated input scripts from `test.seed`), simple bots (turn to nearest target, fire, rescan). Every mode must send one-offs (`test.oneoffsPerPlayerPerMin`) so check 4 always has evidence.
- Load profile settings: `test.shipsPerPlayer` 3, `test.shotsPerSecond` 2, `test.pctInOneArea` 100, `test.crossShardFirePct` 50.
- Measurements (HB 10.3): worker tick time p50/p99/max split into normal and hand-off ticks; per-stream leader write rate and lag (`raw_inputs`, `inputs`, `inputs_oneoff`, `combat_recovery`, `changes`, `shardmap`); per-copy ingest; raw queue age from gateway receipt to validator accept to worker apply (queue time counts against the budget, not only the worker callback).
- Check 7: p99 worker tick at most `tick.ms`, hand-off ticks at most `tick.ms × (1 + test.handoffOverrunPct/100)`; a run that accepted fewer inputs than the clients sent FAILs (no silent backlog).
- Ladder runner: `node harness/runner.js ladder [--steps 5,25,...] [--owner-approved]`; steps from `test.playerSteps` (5, 25, 50, 100, 250, 500, 1,000); prints the planned minutes and refuses over 5 minutes without `--owner-approved`; writes one JSON line per run; a `verify` sub-command re-checks a saved results file without starting anything.
- Every ladder run includes at least one occupied slot move so hand-off timing is measured under load.

**Pass tests.**
| # | Test | Pass |
| :--- | :--- | :--- |
| 82.1 | a virtual player's input reaches a worker only through gateway, raw inputs and a validator | the auditor finds 0 inputs that did not pass a validator; a static import test shows players.js does not import the inputs store writer |
| 82.2 | a player rejected by admission (bad token, full copy) never gets a ship | 0 ships for rejected players |
| 82.3 | all three modes at 5 and 25 players | checks 1 to 11 PASS or n/a with reason; check 4 has one-off evidence in every mode |
| 82.4 | input accounting | inputs sent = inputs accepted + inputs rejected (with reason); a forced validator stall makes check 7 FAIL, not pass with a backlog |
| 82.5 | break test for check 7 | a worker slowed past `tick.ms` makes check 7 FAIL naming the worker and tick |
| 82.6 | ladder 5 to 100, three modes (12 runs, under 5 minutes) | all PASS; results file re-checked by `verify` |
| 82.7 | owner run: full ladder 5 to 1,000, three modes | the owner runs it; result recorded honestly in the register, failing rows kept; this build is complete when 82.1 to 82.6 pass and the owner's run is recorded, whatever it shows |

### Build 82 fix-up (before or with build 83)

From the build 82 review (`docs/compliance/BUILD_82.md`) and ARC-096:
1. Settings `test.cpuPinning` (default on, ARC-096) and `test.preStartCopies` (default off); without `taskset`, run unpinned with a warning instead of throwing.
2. The harness scaling follows ARC-096 (fill rate and time to full, 80% cap, 40% floor, scale down); report each grow and shrink with its reason.
3. Test 82.1 also checks indirect reach (no store writer, change writer or worker reachable through `world.js` or `metrics.js` from player code).
4. Check 7 takes worker tick time from the auditor's own clock (ack arrival) as well as the worker's report, and fails on either.
5. Input p99 includes superseded inputs (time until replaced) and uses all inputs, not a 5% sample, below 1,000 players.
6. Test 82.5 compares accepted inputs too, and runs without forced scaling.
7. Rejected inputs above `test.maxRejectShare` (default 0) fail the run; `test.percentScale` becomes a constant in code.
8. Check 8 counts a hit whose roster is missing as a violation, not a skip.

**Pass:** the build 82 verification set still passes; the ladder 5 to 100 passes with pinning and pre-start off; the new tests for 1, 2, 4 and 8 fail when broken on purpose.

### Build 83 (4D): big battle, measurements and the step 4 report

**Gate:** D1 answered (and built if option a).

**Instructions.** Scenarios `big-battle` (everyone in one area) and `one-target` (everyone fires at one ship, as in MassDrift's test); measure the cost of `recovery.ackAfterStore` (on vs off), the largest safe `handoff.maxSlotsPerTick`, and whether any stream leader needs `*.partitions` above 1; NATS restart scenario (refused without `--owner-approved`); write `docs/STEP4_REPORT_<date>.md` for the owner in plain English: what passed, what failed, at what player count, with the numbers.

**Pass tests.**
| # | Test | Pass |
| :--- | :--- | :--- |
| 83.1 | big battle and one-target at 100 players | all eleven checks PASS |
| 83.2 | every check proven to fail when its rule is broken | the break tests of builds 80 to 82 all still FAIL as designed |
| 83.3 | ackAfterStore cost measured | report gives p99 with it on and off at 25 and 100 players |
| 83.4 | check 11 with D1 built | gated copy loss stretches at most `service.missTicksHandOut` ticks at the harness default `test.deadTicks` 6 |
| 83.5 | step 4 done | report written; HANDOFF updated; register row |

---

## 4. Step 5: slots in the game (one fresh data folder)

**Gate:** D2, D3, D4 answered; CR-10 approvals in the register for every worker change below.

### Build 5A: the real worker on the spine
**Instructions.** A new worker (`prototypes/02-combat/` beside the old one, chosen by setting `combat.engine = spine|legacy`, default legacy) that follows the virtual worker's protocol (D4) with per-shard consumers: two-step tick (apply: hit claims, damage, kills, change packets, inputs; calculate; swap); slot-local ships and their projectiles; slice to `combat.slice.<worker>`; recovery slice stored before the ack (`recovery.ackAfterStore`); hits applied by the hit ship's own worker from the slices, MassDrift's way (PRC-017; no hit messages, no hit ids); crash takeover by shard and planned moves by slot; the new owner applies the hits owed from lastGoodTick on; one warm spare (`spares.count` 1). The worker's combat job made explicit (WO 13p): movement, firing, cooldowns, ammo and uses, weapon heat level (CMB-102), ability activations and power (CMB-106), projectiles, hit claims, hull, shields, energy, armour layers with breach detection. The attach rule (docked ships follow the host's pose, stay on their own worker).
**Pass tests.** (1) the step 4 harness runs with the real worker in place of the virtual one (`test.workerKind = real`) and all eleven checks PASS at 5, 25, 100 players; (2) fixed-seed battles: the spine engine matches the legacy engine's outcome where the rules are the same, and every difference is listed and explained; (3) a redone tick applies each hit exactly once (PRC-017); (4) a hit read from a fenced worker's slice is not applied; (5) docked ship pose equals the host pose every tick; (6) breach detection fires exactly once per breach.

### Build 5B: health model, change-packet order, collision pod
**Instructions.** Hull + damage shield + crystal shield + energy pool (WO 13k.2); change packets applied at the apply step in MassDrift order, exactly once; collision service as an empty gated pod, off by default.
**Pass tests.** damage order unit tests per layer; a packet applied twice or out of order is caught by the harness (check 4); collision pod on and off gives identical results; the owner plays a battle on a fresh data folder and it feels the same.

---

## 5. Step 6: helper services (each its own service, each sends change packets)

**Gate:** D5, D6 answered. Every service uses `spine/service-skeleton.js` (durable queue, health, missed-tick rules, cascade limits).

Common pass tests for every service build: (a) killing one copy loses no work (the item is handed out after 2 missed ticks and applied once); (b) the service never makes the world wait (conductor tick time unchanged with the service stalled); (c) its change packets carry `applyAtTick` and unique ids and are applied exactly once (harness check 4); (d) every number a setting; (e) a harness scenario with the service running passes all eleven checks.

| Build | Service | Specific instructions | Specific pass tests |
| :--- | :--- | :--- | :--- |
| 6A | Hangar / admission (launch, dock, undock) | launch is validator → hangar → "add ship" packet (never a worker one-off); hangar owns the dock link and sends attach/detach to both workers with the same `applyAtTick`, committed at or before lastGoodTick | launch, dock, undock round trip; dock link survives a crash of either worker; no attach committed above lastGoodTick |
| 6B | Garage | stats frozen at launch, sent as a packet with the ship id, layout code and check hash (SHP-105), kept in the slot state; fit library in key-value | a stats change after launch has no effect until the next launch; the layout code decodes back to the exact fit; a changed code fails its check hash; two identical fits share one code but keep two ship ids |
| 6C | Crew | station holders; skills from what the crew member actually did, per mission, contract or fleet action (X-10) | skills reset at mission end; seat holder never two players |
| 6D | Damage service (parts after a breach) | parts only, only after a breach; walks the penetration path once; tells the interior world "crew hit at cell"; own recovery per slot group | no part damage before a breach; one walk per breach; survives a copy kill |
| 6E | Missile lock | per-tick slice reader partitioned by shooter slot; sends lock level only on a threshold crossing | lock level matches the legacy engine; no packet without a crossing |
| 6F | Ship limits from contents (was "heat, power and abilities") | per CMB-106 the worker tracks cooldowns, uses, activations and power each tick; this service only works out the limits from what is inside the ship and sends them on change | a limit change reaches the worker once, as a packet; the worker's timers and counters match legacy |
| 6G | Environment / hazard | radiation type, storm drain, radar blank, danger meter, seam discharge; sends multipliers only on change; hysteresis and check rate are settings; the one-stat worker change (X-08) | stat change packet only on a type change; 100/66/33 table (WX-101) |
| 6H | Relations | side tags on change (clans, missions, contract hostiles, squads, uplink groups) | friendly fire follows per-weapon data with the tags |
| 6I | Weather service | `weather.*` block, model choice, state save and restart; one planetary simulation; on outage keep the last maps and alarm (no pause) | restart resumes the same weather; outage keeps last maps and raises the alarm |
| 6J | Weather smoothing on every layer | client interpolates local, middle and globe frames by server timestamps; local gets its own frame source (owner saw no difference from local smoothing) | the owner sees smooth local weather; frame gaps do not jump |
| 6K | Interior service | own recovery and `interior.events` stream, never `raw_inputs` | interior survives a copy kill; no interior event on raw inputs |
| 6L | Verifier | checks slices against rules after the fact | a planted rule break is reported |
| 6M | Coordinator reads requests (D6) | the small subscriber for `coord.request.service.<type>`, `coord.hold.workers`, `health.degrade`, and the automatic drain after `health.drainAfterTicks` | a load request starts a copy within cascade limits; hold stops new workers at `workers.max` |

---

## 6. Step 7: records and value spine (written fresh)

**Gate:** D9 answered.

| Build | What | Pass tests |
| :--- | :--- | :--- |
| 7A | Journal (fresh), many copies split by partition (ARC-100: combat by shard, value by account; scale by backlog; readers merge by tick): reads slices, service events and the hot log in order; acts only on ticks at or before lastGoodTick; permanent log indexed by tick, player, ship, item, contract, area; archiver | nothing written for a tick above lastGoodTick (harness check 10 against the real journal); replay of the log rebuilds the same state; a crash mid-write loses nothing and duplicates nothing |
| 7B | Hot log on JetStream with ids from the item's life; `value.holdMs` 1,000; pending items; anti-cheat checker; the dedup window set longer than hot-log retention (CR-15) | a replayed event is dropped by id; money spendable only after the hold; dedup window test |
| 7C | Staged deployments (VAL-101: stages of at most `deploy.stageSize`, = the journal limit) | 128, 129 and 250 ships; crash before, during and after each stage: every ship is either aboard or deployed, never both or neither; a retry skips finished stages and never doubles a ship; stages commit in order; no stage committed above lastGoodTick |
| 7D | Money (Amann) with escrow per contract and balance snapshots; cargo and item custody | money never created or lost (sum check over every event); escrow released once |
| 7E | World-object service (crystals, rain crystals, wrecks and pools, jettisoned items, claims; partitioned by area; single writer per object) | one writer per object under a copy kill; rain crystal ids deterministic from weather |
| 7F | Appraisal / provenance service | item history from the journal; visible depth from settings |

---

## 7. Step 8: first full game loop

**Gate:** D11, D12 (ETA) answered.

| Build | What | Pass tests |
| :--- | :--- | :--- |
| 8A | Accounts / roster (identity, sessions, ship ownership; validator ownership checks) | an input for a ship the player does not own is rejected; capture moves ownership here |
| 8B | Per-player data channel (board, balances, approvals, notifications) | reads by request/reply; writes only through raw inputs and validators |
| 8C | Sortie service (stages once, one active sortie) and orbital-window service (20 open, 20 closed, settings; one gate fixed in station orbit with the planet rotating beneath; ETA; atmospheric ships get a larger radius and time, SRT-104) | window timing per area; no 20-second drop timer (SRT-101); far-side landing gives more time (SRT-103) |
| 8D | Contracts (Defend; single writer by compare-and-set; hold-for starts when the taker's first ship enters the COP; durable timers; judged from the journal) | post, take, complete, get paid, all from the journal; a crash mid-contract pays once |
| 8E | Drop flow (contract → globe → window and ETA → landing point → Drop → descend) | the owner can redrop to the surface (the bug from the build 73 test must be gone) |
| 8F | Owner play test | owner posts, takes, completes and gets paid, on a fresh data folder |

---

## 8. Steps 9 to 12

| Step | What | Pass tests |
| :--- | :--- | :--- |
| 9 | Visibility as gated partitions by sensor group (needs D1), per-player maps in KV read by gateways and validators; crowd thinning; packed frames; planes and radar; missions and tether services; `area.maxPlayers`; worker health signals (D7) | ladder 5 to 1,000 with visibility on passes all checks; a gated visibility copy kill passes check 11; frame size per client within `frame.*` limits |
| 10 | Upper ladder 4,000 and 12,000, three modes, stub ships; raise `*.partitions` only where a measured leader is the limit | owner runs; stream leader lag and per-copy ingest within limits; results recorded |
| 11 | Wider game: own-ship interior, crew stations in battle, boarding (D10 answered 2026-12-12; plan and tests in `docs/STEP11_BOARDING_INSTRUCTIONS.md`), scanner and line profile, artillery, AoE, bombers, anti-air, supply contracts, salvage (ECO-102), reputation, clans, ship sections, collision on | the defend-a-miner scenario (OWNER_SCENARIO_DEFEND_MINER) traced beat by beat with no gaps, then played by the owner |
| 12 | Sign-off: re-run the whole ladder 5 to 12,000, three modes; crash tests with the owner; only then remove old code paths and unused weather models | owner's sign-off recorded in the register |

---

## 9. Track B: the owner's play-test bugs (old game, can run beside steps 4 to 6)

From the owner's build 73 test. Each is a small build on the current playable game, with its own rules check.

| Bug | Instructions | Pass test |
| :--- | :--- | :--- |
| B1 Orbit: every vertical scroll area jumps back to the top | find the re-render that replaces the scroll containers; keep the element or save and restore `scrollTop` per panel | a browser test scrolls each orbit panel, waits through 3 server updates, and the position holds; the owner confirms |
| B2 Garage: zoom in on ships | wheel and pinch zoom with limits as settings; zoom centred on the cursor | browser test zooms in and out within limits; the owner confirms |
| B3 Most of the UI too small to see | a UI scale setting (default larger), applied to orbit, garage and HUD; check at 1080p and 4K | screenshots at both sizes reviewed by the owner |
| B4 Cannot redrop to the surface | reproduce first; check `drop.timerSeconds` (0 since SRT-101) and the `orbital.window.*` settings; fix the cause, not the symptom | an automated test drops, returns to orbit and drops again; the owner confirms |
| B5 The owner's JSON file (promised for the morning of 2026-12-13) | read it first; it may change B1 to B4 | as the file requires |

---

## 10. What is complete now (for reference)

- Steps 1 and 2 (builds 67 to 73), owner-tested.
- Step 3 (builds 74 to 79): the spine, tested in isolation.
- Step 4 builds 80 and 81: the harness with checks 1 to 6 and 8 to 11 and 18 scenarios; build 81 verified by the lead on 2026-12-12 (spine 120, harness 13, breaks 10, faults 19, scenarios 14).
- Removed: ChatGPT's ladder, cargo trial and its docs (owner, 2026-12-12).
