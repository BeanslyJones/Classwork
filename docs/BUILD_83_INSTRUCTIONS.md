# Build 83 (step 4D, with the build 82 fix-up): instructions for the builder

**For:** any AI coding agent; it works on and pushes to its own branch `claude/build-83`. **Tester:** the lead (Claude) fetches that branch, re-runs everything in section 9, runs the rules check, and only then merges it into `claude/affectionate-mendel-j26fdb`. Written 2026-12-12.

Repository `BeanslyJones/Classwork`. Code root: `mini_mmo/Amann_Mini_MMO_V1/prototypes/` (below: "prototypes").

**Paste this to the builder agent, word for word:**

> You are building build 83 of the Amann Assault Mini MMO. Repository: `BeanslyJones/Classwork`. Start from branch `claude/affectionate-mendel-j26fdb` and create a new branch from it named `claude/build-83`. Read `docs/BUILD_83_INSTRUCTIONS.md` on that branch in full and follow it exactly; it is your whole job description. Do all your work on `claude/build-83` only. Change only the files its section 8 names. When you are done, run every command in its section 9, write your report as `docs/BUILD_83_BUILDER_REPORT.md` (section 10 says what goes in it), commit everything to `claude/build-83` and push that branch. Never push to `claude/affectionate-mendel-j26fdb` or any other branch, never force-push, and do not open a pull request. Do not claim any decision is the owner's unless it has a row in `docs/DECISIONS_REGISTER.md`; anything you choose yourself is labelled `[OURS - gap-fill]` and listed in your report. If anything would need a change outside section 8, stop, write it in the report, commit and push what you have, and say so.

---

## 0. Hard rules (breaking any one fails the build)

1. **Branch and push rules.** `git fetch origin claude/affectionate-mendel-j26fdb && git checkout -b claude/build-83 origin/claude/affectionate-mendel-j26fdb`. Commit only on `claude/build-83`, in small commits with clear messages (for example `Build 83 part B: gated roster in the conductor`). Push with `git push -u origin claude/build-83`; on a network failure retry up to 4 times, waiting 2, 4, 8 and 16 seconds. Never push anywhere else, never force-push, never rewrite pushed history, no pull request, delete no file.
2. **Only the files in section 8 change.** If you need another, stop and report it.
3. **Every number is a setting** in `prototypes/shared/setting-defaults.js`, with a note, scope and range, and its name in the expected list in `prototypes/02-combat/setting-defaults.test.js`. `node tools/check-new-numbers.js` (from `mini_mmo/Amann_Mini_MMO_V1`) must stay at **4151**. A value that can never change is a constant in code, not a setting (so `test.percentScale` goes away, see A7).
4. **No invented owner decisions.** Only rows in `docs/DECISIONS_REGISTER.md` are the owner's. Everything else you decide is `[OURS - gap-fill]` in a code comment and listed in your report.
5. **Never run** `prototypes/02-combat/test.js` or `prototypes/03-architecture/bench.js`. If `03-architecture/BASELINE.md` changes, restore it with `git checkout -- mini_mmo/Amann_Mini_MMO_V1/prototypes/03-architecture/BASELINE.md`.
6. **Nothing you run may take over 5 minutes.** The runner refuses runs it estimates over `test.ownerApprovalOverMin` unless `--owner-approved`; you never pass it. The NATS restart scenario (part C) is refused without it and you do not run it.
7. **Test with a plain NATS server:** `nats-server -a 127.0.0.1 -p 4222 -js -sd <temp folder>`, no `GOMAXPROCS`, no CPU mask. If `nats-server` is missing, use `mini_mmo/Amann_Mini_MMO_V1/nats-server.exe` on Windows or the official NATS release for your system. `npm install` in `mini_mmo/Amann_Mini_MMO_V1` if the `nats` package is missing. Stop only processes you started.
8. **Keep line endings.** Harness and spine files are LF; a file with CRLF stays CRLF. No new npm dependencies.
9. **The conductor keeps its one job** (CORE_RULES CR-1): start ticks and collect acks. Part B lets it know which gated members to wait for; it adds no other work. The coordinator stays the only placer (CR-2). No worker change.

## 1. Read first (in this order)

1. `docs/CORE_RULES.md`
2. `docs/DECISIONS_REGISTER.md`: PRC-017 (MassDrift methods; settles D1), ARC-076 to ARC-097, especially **ARC-095 and ARC-096 (scaling)** and **ARC-097 (build 82)**
3. `docs/compliance/BUILD_82.md` (the review findings S1 to S8 and notes you are fixing)
4. `docs/BUILD_82_BUILDER_REPORT.md` (what build 82 did and its timing record)
5. `docs/WORK_REMAINING_2026-12-12.md` section 3 (build 82 fix-up and build 83)
6. `docs/HANDOFF_DESIGN_BRIEF.md` sections 5.4, 9 and 10 (gated partitions, scale, checks)
7. The code you change (section 8), plus `spine/service-skeleton.js` (the `coord.service.<type>.<copy>` heartbeat) and `spine/coordinator.js` (how it records service copies)

## 2. What this build delivers

- **Part A:** the build 82 fix-up (CPU pinning stays on) and memory storage for game-speed streams (A8).
- **Part B:** gated copies (collision, visibility) are waited for like workers (D1, the MassDrift way).
- **Part C:** the big-battle and one-target scenarios, three measurements, and a NATS restart scenario for the owner.
- **Part D:** the step 4 report for the owner.

---

## 3. Part A: build 82 fix-up

**A1. CPU pinning on, with a safe fallback.** New setting `test.cpuPinning` (default `1`, ARC-096: MassDrift pins sim pods to cores, and the real launcher pins by `placement.<service>.cores`). When 1, `world.js` pins as build 82 does; if `taskset` is missing or fails, print one warning and run unpinned, never throw. When 0, never pin. Every result row says whether it ran pinned.

**A2. Pre-starting copies off by default.** New setting `test.preStartCopies` (default `0`). When 0, the ladder starts `test.gatewayCopies` and `test.validatorCopies` and grows only by the scaling rule (A3). When 1, the current predicted-demand placement (players.js around "Each connected pilot sends at least one control per tick") is used. Report which was used in every result row.

**A3. Scaling by timing (ARC-096).** Replace the harness's growth trigger with this rule, for gateways and validators:
1. Every `test.scaleSampleTicks` (default 13), each type computes its load as a share of capacity: load = inputs per second over the last `scale.rateWindowSec` (5) seconds, capacity = copies × the per-copy rate (`test.validatorInputsPerSec`, `test.gatewayInputsPerSec`).
2. Fill rate = change of load per second over the same window. Time to full = (capacity − load) / fill rate (infinite if fill rate ≤ 0).
3. Start one copy when load share ≥ `scale.maxShare` (0.8), or when time to full < `scale.leadSeconds` where lead = the measured time a new copy took to become ready (first copy start in the run; use `scale.startGuessSec` 1 until measured) × `scale.safetyFactor` (2). Never grow from a load share below `scale.minShare` (0.4). The trigger must hold for `service.loadSustainTicks` (13).
4. Shrink one copy when every copy of the type has been below `scale.downShare` (0.4) for `scale.downSeconds` (60). A gateway hands its players to the other copies (they reconnect through the normal connect path) before it stops. Never below 1 copy.
5. At most `scale.maxCopies` (16) per type.
6. Every grow and shrink is one line in the run result: tick, type, from → to copies, load share, time to full, reason (`share`, `time-to-full`, `down`).
Settings `scale.*` are real (not `test.*`) because the coordinator will use the same rule at step 6; scope `live`. They are new: add them.

**A4. Test 82.1 checks indirect reach.** Besides the direct imports, walk the `require` graph from `harness/players.js` and fail if any reachable module exports or calls the inputs store writer (`openInputsStore` put), the change writer (`publishChange`) or creates a virtual worker, other than through `world.js` functions that the player code is allowed to call (list them in the test). Add a break test: a temporary require of `spine/changes.js` in a fixture module must make 82.1 fail.

**A5. Check 7 does not trust worker self-reports alone.** In `harness/metrics.js` (the check 7 block near `limits = { workerP99Ms: ...}`), also measure each worker's tick time from the auditor's own clock: time from the conductor's tick start (`combat.sync.tick` arrival at the auditor) to that worker's ack arrival. Check 7 fails if either the worker's report or the auditor's own measure breaks the limit, and the message says which. Break test: a worker that under-reports its `ms` by a test hook must still fail check 7.

**A6. Input timing counts every input.** In `harness/metrics.js`: a superseded level input counts with its time until it was replaced (it waited that long); use all inputs (not the `test.inputTraceShare` sample) when the run has fewer than `test.traceAllBelowPlayers` (default 1000) players. Report p50, p99, max and the count used.

**A7. Small fixes.**
- `test.percentScale` is removed; use the constant `100` in code (`players.js` line with `busyCount`, `metrics.js`), commented `// percent`.
- Test 82.5 compares the accepted input sequence too (not only what was sent), with scaling and pre-start off.
- Rejected inputs above `test.maxRejectShare` (default 0) fail the run, with the count and the top 3 reasons.
- Check 8 in `harness/auditor.js`: a hit whose shooter or defender roster is missing is a violation ("hit could not be checked"), not a silent skip.
- Each new setting note starts with `[OURS - gap-fill]` where it is ours.

**A8. Memory storage for game-speed streams (ARC-098, MassDrift).** In `spine/streams.js` (`streamDefs(settings)`, the `common = { storage: ... }` line, and the key-value definitions below it that use `storage`): replace the single `streams.storage` with one setting per purpose: `streams.storage.rawInputs`, `streams.storage.oneOffs`, `streams.storage.recovery`, `streams.storage.changes`, `streams.storage.inputsStore` (default `memory`), `streams.storage.hotLog` and `streams.storage.maps` (default `file`). Keep `streams.storage` only as a fallback if a per-purpose value is missing, then remove it from defaults once nothing reads it. Spine tests that create streams must pass with these defaults. Report the ladder at 100 players with memory storage next to the build 82 numbers (file storage).

## 4. Part B: gated copies are waited for (D1, PRC-017)

**Why:** MassDrift's conductor waits for the collision and visibility pods' acks (`combat.sync.ack.collision.1`, `.vision.1`) as it waits for workers. Today the conductor (`spine/conductor.js`, `rosterFor(role)`) only knows gated members if a roster is passed in at start (`opts.roster`); in a real run it would wait for none, so check 11 passes only because the harness passes one.

**Do:**
1. In `spine/conductor.js`, `rosterFor(role)`: for a gated role other than `workers` (from `tick.gatedRoles`), when no `opts.roster` is given, build the roster from the service heartbeats `coord.service.<type>.<copy>` (the subject `spine/service-skeleton.js` already publishes) of copies whose type is that role and whose state is `live`. One wildcard subscription; membership only.
2. A copy joins the expected set from the tick after the conductor first hears it `live` (it must not be expected for a tick already started). It leaves when its heartbeat says `stopped`, or when the dead rule (`tick.ack.deadTicks`) marks it dead (as for workers today); a dead gated member's partitions are taken by the other copies through the existing lease rule (HB 5.4).
3. The conductor does nothing else with these heartbeats (no health judging, no placement).
4. In `harness/services.js`, `createGatedPod`: its copy publishes the heartbeat with `state: live` once started (check it already does through the skeleton; if not, use the skeleton's heartbeat, not a new subject), and `stopped` on a clean stop; `kill()` stays silent like a crash.
5. In `harness/world.js`: stop passing a gated roster to the conductor, so the test uses the real path.
6. Check 11 in `harness/auditor.js` adds evidence that the conductor really waited: the killed member is in the conductor's expected set on the tick it died (read from the conductor's `dead` event).

**Tests (new file `harness/gated.test.js`):**
- G.1 a gated copy that starts is waited for from the next tick on (a tick cannot complete without its ack).
- G.2 a copy that stops cleanly is not waited for after its `stopped` heartbeat.
- G.3 killing one of two gated copies stretches at most `service.missTicksHandOut` ticks, then normal (check 11 PASS) with no roster passed in.
- G.4 break: the conductor ignores heartbeats (test hook) → G.1 fails.
- G.5 `spine/conductor.test.js` and all other spine tests still pass (120 or more; add new ones there for the roster).

## 5. Part C: big battle, one target, measurements, NATS restart

Add to `harness/scenarios.js` (same shape as the existing scenarios: description, settings, expect, world, plan):

1. **`big-battle`:** all virtual players' ships in one area (`test.pctInOneArea` 100), everyone fires; players come through the real gateways (build 82 players). Default 100 players, `test.modes` all three.
2. **`one-target`:** every ship fires at one target ship (MassDrift's own test). Default 100 players.

Measurements (each is a runner sub-command or a scenario option, printed and saved as JSON lines like the ladder, each under 5 minutes):
3. **`ackAfterStore` cost:** run `big-battle` at 25 and 100 players with `recovery.ackAfterStore` 1 and 0; report worker p99 and hand-off max for each.
4. **Largest safe slots per move:** run the planned-move scenario with `placement.maxSlotsPerMove` at 1, 4, 16, 64 at 100 players; the largest value whose hand-off max stays within check 7's hand-off limit is reported.
5. **Stream partitions:** during `big-battle` at 100 players, report each stream's leader write rate and the lag; say whether any stream would need `streams.partitions` above 1 (lag above `test.streamLagLimitMs`, default 75). Do not change `streams.partitions`.
6. **`nats-restart`:** restart the NATS server mid-run (the runner starts its own NATS for this scenario, with the binary named in `test.natsBin`); refused without `--owner-approved`; you write it and run only the refusal.

## 6. Part D: the step 4 report

Write `docs/STEP4_REPORT_2026-12-12.md` in plain English for the owner: what the test rig checks (one line per check 1 to 11), what passed, what failed, at what player counts, with the numbers from parts A3, C3, C4 and C5, the scaling grow and shrink lines from a 100-player run, and what is still not proven (one machine; capacity numbers come from step 10). Short sentences; no jargon without a one-line explanation.

## 7. Tests you must write (each name starts with its number)

| # | Test | Pass |
| :--- | :--- | :--- |
| 83.1 | big-battle and one-target at 100 players, three modes | checks 1 to 11 PASS or n/a with reason |
| 83.2 | every check still fails when its rule is broken | all break tests of builds 80 to 82 and the new A4, A5, G.4 ones FAIL as designed |
| 83.3 | ackAfterStore cost measured | p99 and hand-off max with it on and off at 25 and 100 players are in the result |
| 83.4 | check 11 with the real gated path | G.3 passes with no roster passed in, `test.deadTicks` 6 |
| 83.5 | scaling by timing | a run whose input rate is ramped fast grows below 80% with reason `time-to-full`; a slow ramp grows at 80% with reason `share`; an idle period after it shrinks with reason `down`; never above `scale.maxCopies` |
| 83.6 | pinning on, pre-start off | the ladder 5 to 100 passes 12/12 pinned with pre-start off; one unpinned run is also reported (pass or fail, for comparison) |
| 83.7 | step 4 report | the file exists and lists every number it claims from a saved run file |
| 83.9 | memory storage | streams for raw inputs, one-offs, recovery, changes and the inputs store are created as memory; hot log and maps as file (read back with JetStream stream info) |
| 83.8 | nats-restart refused | refused without `--owner-approved`, prints the estimate and the command for the owner |

## 8. Where each change goes (all under `prototypes/` unless noted)

| File | Where | Change |
| :--- | :--- | :--- |
| `harness/world.js` | `function pin(cpu)` and its caller near `const placement = pin(cpu)` | A1: setting check, warning fallback |
| `harness/world.js` | `createWorld(opts)` | A2 pre-start switch; Part B step 5: stop passing a gated roster to the conductor |
| `harness/players.js` | the block after the comment "Each connected pilot sends at least one control per tick"; the growth trigger; the `busyCount` line | A2, A3, A7 |
| `harness/metrics.js` | the check 7 block (`limits = { workerP99Ms: ...}` and the `fail(...)` lines); input timing (`inputTraceShare` use, superseded inputs) | A5, A6, A7 |
| `harness/auditor.js` | check 8 block in `evaluate()`; check 11 evidence | A7; Part B step 6 |
| `harness/services.js` | `createGatedPod(opts)` | Part B step 4 |
| `spine/streams.js` | `streamDefs(settings)` and the key-value definitions using `storage` | A8 |
| `spine/streams.test.js` (or the existing streams tests) | new tests | A8: each purpose gets its storage setting |
| `spine/conductor.js` | `rosterFor(role)`, the ack subscription setup, `start()` | Part B steps 1 to 3 |
| `spine/conductor.test.js` | new tests | G.5 |
| `harness/scenarios.js` | `SCENARIOS` | `big-battle`, `one-target`, `nats-restart`, measurement scenarios |
| `harness/runner.js` | `parseArgs`, `main` | measurement sub-commands; `nats-restart` refusal |
| `harness/players.test.js` | 82.1, 82.5 | A4, A7 |
| `harness/gated.test.js` | new | G.1 to G.4 |
| `harness/step4.test.js` | new | 83.1 to 83.8 |
| `shared/setting-defaults.js` | the `test.*` block and a new `scale.*` block | new settings; remove `test.percentScale` |
| `02-combat/setting-defaults.test.js` | expected-names list | same additions and removal |
| `CHANGELOG.md` (in `Amann_Mini_MMO_V1`) | top | "Build 83" entry in the style of build 82's |
| `docs/STEP4_REPORT_2026-12-12.md` | new | part D |
| `docs/BUILD_83_BUILDER_REPORT.md` | new | your report |

## 9. What the lead will run to test your build (make sure it all passes first)

Plain NATS (rule 7). From `prototypes`, one at a time; each test file 3 times:

| Command | Pass |
| :--- | :--- |
| `cd spine && node --test *.test.js` | all pass (120 plus your new conductor tests), 0 fail |
| `cd harness && node harness.test.js` | all pass |
| `cd harness && node breaks.test.js` | all pass |
| `cd harness && node faults.test.js` | all pass |
| `cd harness && node scenarios.test.js` | all pass |
| `cd harness && node players.test.js` | all pass |
| `cd harness && node gated.test.js` | all pass |
| `cd harness && node step4.test.js` | all pass (each under 5 minutes) |
| `node 02-combat/setting-defaults.test.js` | pass |
| `node 02-combat/settings-registry.test.js` | pass |
| `cd 02-combat && node server.test.js` | exit 0 |
| `node tools/check-new-numbers.js` (from `Amann_Mini_MMO_V1`) | passes at 4151 |
| `node harness/runner.js all` | OVERALL PASS, under 5 minutes |
| `node harness/runner.js ladder --steps 5,25,50,100` | exit 0, 12/12, pinned, pre-start off |
| `node harness/runner.js big-battle one-target` | PASS |
| `node harness/runner.js nats-restart` | refused, exit 1 |
| `git diff --stat origin/claude/affectionate-mendel-j26fdb...claude/build-83` | only the files in section 8 |

## 10. Your report

Write `docs/BUILD_83_BUILDER_REPORT.md` on `claude/build-83`, commit it last, push. In order:
1. Every command of section 9 and its exact result (counts, exit codes, times).
2. Files created and changed.
3. Each break test and the violation text it produced.
4. Flakes: test name and output captured before any rerun. Never relax a limit to make a run pass; report it.
5. The measurement results of part C (tables).
6. The scaling lines (grow and shrink) from one 100-player run.
7. Anything blocked and why.
8. New, renamed and removed settings with defaults.
9. Everything you decided yourself (`[OURS - gap-fill]`), one line each.
10. The final commit id.

Do not write the compliance doc, the register or the INDEX. Your last chat message: "Build 83 pushed to claude/build-83 at <commit id>; report in docs/BUILD_83_BUILDER_REPORT.md."

---

## 12. Fix-up round 1 (2026-12-13, after the lead read `docs/BUILD_83_BUILDER_REPORT.md`)

**WITHDRAWN 2026-12-13 (ARC-101): do not send this to the builder. Build 83 is on hold until the backbone is MassDrift's.**

> **Paste this to the builder agent, word for word:** Build 83 is not merged yet. Read section 12 of `docs/BUILD_83_INSTRUCTIONS.md` on branch `claude/affectionate-mendel-j26fdb` and do every item on your existing branch `claude/build-83`. All earlier rules in that file still apply. Push only `claude/build-83`, then update `docs/BUILD_83_BUILDER_REPORT.md` with a new section "Fix-up round 1".

**Why it is not merged.** Your own report shows: item A8 is missing; `slots-per-move` crashes with `TypeError: move?.unsubscribe is not a function`; tests pass on some runs and fail on others (harness (j), faults, scenarios `move-old-owner-dies` / `move-new-owner-dies`, gated, players, step4); the 5-100 ladder is 9/12 and `runner.js all` 16/18 on one run. The lead merges only a build whose standard checks pass on every run.

1. **Bring in the newer docs first.** `git fetch origin claude/affectionate-mendel-j26fdb && git merge --no-edit FETCH_HEAD` on `claude/build-83` (a merge, not a rebase; never force-push). Your branch started before item A8 was added, so read section 4 A8 now.
2. **Do A8** (memory storage per stream, ARC-098) exactly as section 4 says, with its test.
3. **Fix the `slots-per-move` crash** (`move?.unsubscribe is not a function`). Find what `move` is at that point and handle it properly; do not wrap it in a try/catch that hides it.
4. **Make every flaky test deterministic.** For each test that failed on any run, find the cause (a race, a timing assumption, a missing wait for an event) and fix it so the result does not depend on machine speed. Never relax a limit or lengthen a timeout to make it pass (section 0). The two `move-*-owner-dies` scenarios must pass every run: either the harness waits for the right event, or there is a real bug in the spine to fix and report.
5. **Run each test file 5 times** (not 3) and `runner.js all` 3 times. Every run must pass. Report every run.
6. **Timing at 100 players (ladder rows 10-12, big-battle, one-target).** If they still fail check 7 after items 3-4, do not change the limit. Report, for each failing run: the worker's own p99, the auditor-clock p99, the slowest stage, and CPU use per process. The lead and owner decide from that; a timing failure at 100 players on one shared machine does not block the merge if every correctness check passes and items 1-5 are done.
7. **Add a "MassDrift" line per mechanism** you touched (rule in `docs/COMPLIANCE_CHECK.md`): matches / differs / silent, with the transcript quote.

**Pass for the merge:** items 1-5 and 7 done; every correctness check passes on every run; timing results reported as in item 6.
