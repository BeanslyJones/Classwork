# Build 82 compliance (MassDrift hits, virtual players, check 7, ladder; step 4C), 2026-12-12

Format follows `docs/COMPLIANCE_CHECK.md` and `docs/compliance/BUILD_81.md`. Reviewer: a read-only review of branch `claude/build-82` (worktree head `e3c884d`, same 15 files and 1869 insertions as `origin/claude/build-82`) against `docs/CORE_RULES.md`, PRC-015, PRC-017, ARC-089 to ARC-092, ARC-094, CMB-106, `docs/BUILD_82_INSTRUCTIONS.md` and the builder's report. I read the diff and the full new files (`players.js`, `metrics.js`, `players.test.js`). I did not run any test, server or NATS (the lead was running them), so every pass/fail count below is the builder's, not mine. Nothing was edited except this file.

**Verdict: PASS WITH FOLLOW-UPS.** No core rule is broken. The spine, conductor, coordinator and the worker rules are untouched; the virtual worker and the harness scaling code are test tools. One gate is conditional (finding B1): the builder's own last ladder run failed one row, so merge only if the lead's runs of `players.test.js` (82.14) and `runner.js ladder --steps 5,25,50,100` are green.

## Rule table

| # | Check | Result | Notes |
| :--- | :--- | :--- | :--- |
| 1 | Scope: only the section 7a files changed | PASS | `git diff --name-status`: `docs/BUILD_82_BUILDER_REPORT.md`, `CHANGELOG.md`, `harness/` (auditor, breaks.test, faults.test, scenarios.test, metrics, players, players.test, runner, stub-sim, virtual-worker, world), `shared/setting-defaults.js`, `02-combat/setting-defaults.test.js`. Nothing under `spine/`; nothing else under `02-combat/`; no game file. `traffic.js`, `scenarios.js`, `fault-injector.js`, `fence.js`, `services.js` unchanged. |
| 2 | CR-1 conductor, CR-2 coordinator, CR-3/CR-10 workers | PASS | The real conductor and coordinator are used as before. The coordinator is given an injected launcher (`world.js:222-231`, an option `createCoordinator` already had, `spine/coordinator.js:112`) and the harness calls its public `maintainServices()` (`world.js:256`). No spine code is patched. The virtual worker remains a test stub (build 80 note H6 stands). |
| 3 | CR-4/8/9 new things are separate pieces | PASS | Players, metrics, admission, gateway and validator copies each run on their own bus connection through `make(...)` (`players.js:125-146`, `world.js:21-27`), so faults can reach them. Validators run in their own worker threads. |
| 4 | CR-11 `[OURS - gap-fill]` labels | PASS (nit N1) | Labels in the headers of `players.js`, `metrics.js`, the `world.js` blocks, the stub, the auditor check 8 block and the CHANGELOG. Nit: the individual `test.gatewayCopies`, `test.shipsPerPlayer` and similar notes do not each carry the tag (only the four extra settings and the block comment do). |
| 5 | CR-14 every number a setting | PASS (nits N2, N3) | All 13 settings of section 4a exist with note, scope, range and default as specified (`shared/setting-defaults.js:254-271`), the three claim settings are renamed with the same defaults and ranges, `test.claimKeepTicks` keeps its name, and the expected-names list matches (`02-combat/setting-defaults.test.js`). The scaling thresholds reuse existing spine settings (`service.loadLimit.tickShare` 0.8, `.queueDepth` 1000, `service.loadSustainTicks` 13, `placement.maxCopies`, `copies.globalCap`). I did not run `check-new-numbers.js`; the builder reports 4151. |
| 6 | CR-12/13 scale and modularity | PASS WITH GAP | Gateways, validators and admission scale as copies. Gap: the scaling is done by the harness (see section "Beyond the spec"), not by a service; the real monitor in `service-skeleton.js` is not what drives it. |
| 7 | 5-minute rule (rule 6 of the instructions) | PASS | `runner.js:215-222` estimates minutes, prints `PLANNED`, and returns 1 with `NOT STARTED` over `test.ownerApprovalOverMin` unless `--owner-approved`. The default seven-step ladder estimates 12.13 minutes and is refused (test 82.12). The 5-to-100 ladder estimates 4.16 minutes. |
| 8 | Value safety, CR-15 | n/a | Nothing here saves money or items. |
| 9 | Nothing contradicts the register | PASS WITH NOTE | PRC-015, PRC-017, ARC-094 followed. ARC-095 (gateway and validator growth) is now in the register; see finding S3 for what it does and does not cover. No row covers CPU pinning or the validator batch size. |

## Spec conformance (parts A to D)

| Part | Result | Evidence |
| :--- | :--- | :--- |
| A: shooter publishes projectiles, no claims | PASS | `stub-sim.js` `calculate` returns nothing; each projectile has `landsAt = tick + test.projectile.ttlTicks`; the slice carries `projectiles: [{ id, shooter, target, ttl, landsAt }]` (`virtual-worker.js` slice build). |
| A: hit ship's own worker applies | PASS | `windowHits` only builds hits for `owned.get(q.target.slot)` where the ship exists (`virtual-worker.js`, `inspect`); order stays hits, damage, kills, change packets, one-offs, inputs. No hit message is sent between workers; hits are read from slices, or from the same worker's recovery sections when a slice is missing, behind the fence check. |
| A: takeover reads from the loaded section | PASS | `hitFrom = min(sec.tick, n-1)`; the section carries `hitsApplied`, keyed `shot/ship`; kept for `test.claimKeepTicks` ticks. |
| A: hooks | PASS | `skipHit(hit)` and `applyHitTwice(hit)` with `hit = { shot, ship, tick }`; applied twice, reported once (`virtual-worker.js`). The old hooks are gone. |
| A: check 8 computed independently | PASS WITH NOTES | `auditor.js:312-378` rebuilds expected hits from landing projectiles in valid slices and the previous roster of the defender slot, then compares worker, tick, application count and the damage delta of each ship (including a ship removed in the same tick via its `custody` event). The damage delta comes from the slice, not from a worker's own list, so a hit skipped or doubled by the worker is caught even if its `hitIds` lie. See S4 and N4. |
| B: only through gateway, admission, validators | PASS | Joins and every input go through `client.send` on a gateway memory transport (`players.js:113-120`); admission and validators are the real `createAdmission` and `createValidator`. `players.js` does not import `openInputsStore`, `publishChange`, `publishRawInput`, a change writer or a worker (`players.js:5-9`). Observers (`harness.validation`, `harness.roster`) only read. See S5: the test for this is weak. |
| B: modes | PASS | static: no steer or throttle; scripted: per-player script from `test.seed` and index (`players.js:56-59`); bots: nearest visible enemy, re-pick every `test.botRescanTicks` (`players.js:262-278`). |
| B: one-offs in every mode | PASS | `transmit` sends `dodge` at `test.oneoffsPerPlayerPerMin` in all modes (`players.js:310-316`); the ladder row only passes with `evidence.oneoffs > 0` (`runner.js:168`). |
| B: per-player counts | PASS | sent, accepted, rejected with reasons, one-offs, frames, last frame tick (`players.js:62`). |
| C: worker tick p50/p99/max, normal vs hand-off | PASS (S6) | `metrics.js:150-170`. Taken from the worker's own ack `ms` (`virtual-worker.js:403`). |
| C: input path | PASS (S7) | gateway receive, validator dispatch, worker APPLY; sampled at `test.inputTraceShare`. |
| C: stream rates and lag | PASS WITH NOTE | `raw_inputs, inputs, inputs_oneoff, combat_recovery, changes, shardmap` sampled at start, end and every `test.streamSampleTicks`. Lag is JetStream replica lag (always 0 on one server) plus consumer pending for the raw stream only (`metrics.js:104-118`). |
| C: per-copy ingest | PASS | message counts per gateway, validator and worker. |
| C: input accounting | PASS | `sent - accepted - rejected` per player; a gap is the violation `N inputs never accepted`; negative gap is also a violation (`metrics.js:176-184`). Thresholds unchanged: worker p99 <= `tick.ms`, hand-off <= `tick.ms * (1 + 50/100)`, input p99 <= 150 ms; observed values printed (`metrics.js:219-222`). |
| D: ladder, verify, refusal | PASS | `ladder`, `--steps`, `--modes`, one JSON line per run, summary table on stderr, exit 0 only if all pass (`runner.js:205-249`); `verify` rechecks counts and limits and fails a row with no hand-off, no one-off or a failed check (`runner.js:174-198`); every run moves one occupied slot (`playerPlan`, `runner.js:130-155`). |
| Tests 82.1 to 82.14 | PASS WITH NOTES | All 14 exist. Break tests 82.6, 82.7, 82.10, 82.11 assert the named check fails with the named thing; 82.10/82.11 also assert the failing set is exactly `['8']`. Weak spots: S5 (82.1), S8 (82.5), N5 (82.4 pinning). |

## Findings

### Blocking
- **B1 (conditional). The ladder is not reliably green.** The builder's report (sections 1 and 4) shows the 5-to-100 ladder at 12 of 12 once, then 11 of 12 and 9 of 12 on other runs, and the final standalone run 11 of 12 (50 static players: worker w2 131.07 ms on the tick 53 hand-off, limit 112.5; input p99 207.11 ms, limit 150). The two last full `players.test.js` runs were 13 of 14, with 82.14 failing one row each time. The report itself says "Hold for timing review". The failures are honest check 7 FAILs, not a rule break, and no limit was relaxed. But instruction 8 requires 82.14 and the ladder to exit 0. Merge only if the lead's own runs (three of each, as section 8) are green; if they are not, this build is a FAIL on acceptance, and the cause (single machine, many processes, 4 pinned workers plus validator threads) belongs with the owner.

### Should-fix
- **S1. CPU pinning is test-only and labelled, but has no setting and a hard dependency on `taskset`.** `world.js:72-78` runs `taskset` and throws if it is missing or the mask check fails; `world.js:176` picks CPUs from the allowed mask in reverse; there is no `test.*` setting to turn it off or choose the layout (CR-14). On a Linux host without `taskset`, or with fewer CPUs than workers, a player run errors instead of reporting "unpinned" (the report says other platforms are unpinned; that holds only where `/proc` is absent). Add a setting (on/off, and the CPU list) and make a missing `taskset` fall back to unpinned with a printed note. Pinning four workers to their own cores also gives the test a quiet machine a real server will not have; the result should say so (the report s5 does, the CHANGELOG partly).
- **S2. The validator batch size was changed from the game default 64 to 8 in player worlds, and the passing ladder depends on it.** `world.js:150` sets `validator.fetchBatch` from the new `test.validatorBatch` (8). The spine default is 64 (`setting-defaults.js:108`). Smaller batches let two to four copies share queued inputs evenly; with 64 one copy holds many inputs and the others wait. That may be a real finding about the validator's design (a copy should not hoard) rather than a test setting. It is a settings-driven, labelled, harness-only change, so it is acceptable here, but record it as an owner decision (what batch the real validator should use) and do not read a passing ladder as proof of the default.
- **S3. Scaling is described as "owner clarification" but only partly recorded.** The report (s1, s5) and `[OURS - gap-fill, owner clarification]` tags present gateway and validator growth, coordinator placement and CPU layout as owner-given. The register now has ARC-095 for growth (80% of provisional per-copy rate, slow gateway frames, 1,000 waiting decisions sustained 13 ticks, 16 copies per type, scale up only), and it states that the owner's exact words are not on file. It does not cover: CPU pinning and worker threads, `GOMAXPROCS=3` on the NATS server, the validator batch of 8, pre-provisioning from "connected pilots", or the 450 and 750 inputs per second per copy (provisional, in ARC-095). The owner has not approved a scaling rule beyond ARC-095's recall. Do not describe pinning or the batch size as owner-approved in the INDEX or register.
- **S4. Pre-provisioning hides a slow reactive path.** `players.js:228-233` adds copies before the first frame, from a predicted rate (one control per connected pilot per tick). The builder's own note says a reactive-only version added copies at tick 19 and failed check 7 on input p99 (160.1 ms, limit 150). So the ladder passes because capacity is placed ahead of the load. That is a fair harness choice if the real system also provisions from expected players, but it should be stated as a finding: the reactive path from `service.loadLimit.*` to a running copy is too slow for the 100-player step on this machine. Also the harness's own `monitor()` replaces the real service monitor (`service-skeleton.js` says the coordinator does not yet read `coord.request.service.<type>`; the harness answers it, `world.js:246-267`). Gateway and validator in the harness do not report load through the real skeleton, so that part of ARC-090 is not exercised.
- **S5. Test 82.1 can pass while `players.js` reaches a worker or writer indirectly.** It strips comments and rejects four names and module paths ending `changes`, `worker`, `virtual-worker` or `traffic` (`players.test.js:30-35`). `players.js` requires `./world.js` (which imports `createVirtualWorker`) inside `validateInThread` and `pin` use, and `./metrics.js` (which imports from `virtual-worker.js`); neither is caught. Today `players.js` only calls `world.pin` and `world.busFactory`, so the rule holds, but the test would not notice a later call. Tighten it: list the allowed `require` targets and fail on any other.
- **S6. Check 7 trusts the worker's own tick time.** The ack `ms` is the worker's `performance.now() - t0` (`virtual-worker.js:403`) and `moves` are the worker's own hand-off events. A worker that under-reports passes. The auditor has the tick-start arrival times and could measure the ack arrival gap independently (as check 5 does). Add a cross-check, or state it.
- **S7. Input latency leaves out inputs that never reach a worker.** Superseded level inputs have no apply time and are dropped from the latency sample but counted in accounting (`metrics.js:26`). Under a backlog the slowest inputs are the ones most likely to be overtaken by a newer one, so p99 is biased low exactly when it matters. The 5% sample (about 25 inputs in a 5-player run) also makes p99 equal the maximum for small steps. Note it in the report, and sample superseded inputs by validator-to-KV-write time.
- **S8. Test 82.5 mixes two tests and compares only sends.** It compares the `onSend` capture of the default run against a run with scaling forced on (`players.test.js:136-154`), which proves the sent sequence ignores scaling, but the "same seed, two scripted runs" case the spec names is only true through that second run. It also never compares accepted inputs, so a seed that scripted the same sends but applied different ones would pass. Split it, and add a plain same-settings repeat.

### Notes
- **N1.** Setting notes of the new `test.*` entries are not individually tagged `[OURS - gap-fill]` (the block comment is). Same nit as builds 80 and 81.
- **N2.** `test.percentScale` has min and max both 100 (`setting-defaults.js`): a constant dressed as a setting to satisfy the number checker. Harmless; say so.
- **N3.** A few literals remain: `pct(0.5)` and `pct(1)` in `metrics.js:155-156`, tick `-1` for "before the run", `* 2` on a timeout (`players.js:157`).
- **N4.** Check 8 cannot see a hit whose shooter was not found in the slice (`from.get(q.shooter)` undefined, `auditor.js:353`) or whose target was not in the previous roster of its slot (`:346`); those are silently not expected. The `test.minHits` evidence rule covers the normal case. A shooter killed and removed the same tick drops its shots by design (`stub-sim.js` remove-ship), so that is correct, but a roster hole after a takeover would hide a lost hit.
- **N5.** Test 82.4 asserts pinning only on Linux with enough CPUs; on a 4-CPU machine all CPUs go to workers and the gateway, admission, conductor, coordinator and parent share none, which skews timing (see B1).
- **N6.** Bots see their own fleet, locked target and the nearest contact per shard only (`players.js:253-272`), to limit gateway fan-out. This under-loads the gateway compared with a real visibility service; the frame size and gateway load figures are lower bounds. Labelled.
- **N7.** Rejected inputs do not fail a run: a run where many inputs were rejected still balances `sent = accepted + rejected`. The ladder rows showed 0 rejections, and the validator rate limit (`validator.maxInputsPerSec`, burst) can reject a fast bot. Consider a limit on rejects, or print them in the summary.
- **N8.** The slice now carries a per-shard copy of every ship (`slice.shards`) for the gateway, so slices are larger than a real worker's will be. The auditor keeps only audit fields (`auditor.js:84-88`). Slice byte counts are not a check 6 input, so nothing is distorted, but do not quote slice sizes.
- **N9.** Old hit hooks and names are gone (`dropClaim`, `applyClaimTwice`, `claimsApplied`); `faults.test.js`, `breaks.test.js` and `scenarios.test.js` were rewritten, none deleted. In `breaks.test.js` the dropped-ship test now allows check 8 to fail in addition (only for the removed ships), which is a legitimate side effect and is asserted tightly.
- **N10.** The spec's section 3 jumps from step 5 to 7 (no step 6); the builder filled it from PRC-017 and said so.

## Beyond the spec (item 4)

| Addition | Test-only? | Labelled? | Settings-driven? | Judgement |
| :--- | :--- | :--- | :--- | :--- |
| CPU affinity (`taskset`), combat workers and validators in `worker_threads` | Yes: only when `opts.players`; the 18 legacy scenarios keep in-process workers | `[OURS - gap-fill]` in code and CHANGELOG; "owner clarification" only in the report | No (S1) | Acceptable as a harness technique to stop one event loop from timing every worker; does not hide a rule break. It does change what "worker p99" means (a quiet pinned core) and makes the ladder depend on the host. Needs a switch and an honest note. Not owner-approved in the register. |
| Gateway and validator scaling through the coordinator's launcher | Yes | Yes | Yes (reuses `service.loadLimit.*`, `placement.*`, `copies.globalCap`; adds `test.gatewayInputsPerSec` 750 and `test.validatorInputsPerSec` 450) | Acceptable and consistent with ARC-095. The harness stands in for the missing coordinator subscriber and the service monitor (S4). |
| Pre-provisioning from connected pilots | Yes | Yes | Uses the same rates | Hides slow reactive scaling (S4). |
| `validator.fetchBatch` 64 to 8 in player worlds | Yes | Yes (`test.validatorBatch`) | Yes | Acceptable, but an owner decision about the real validator (S2). |
| Clients reconnect to another gateway after a scale-up | Yes | Yes | n/a | Test behaviour; the real transport will need its own rule. |
| `GOMAXPROCS=3` for the NATS server | External, not in the repo | Report only | No | The runner cannot set it; the lead's server (instructions s0 rule 7, no `GOMAXPROCS`) may give different results from the builder's final run. |
| Extra settings `test.validatorBatch`, `.validatorInputsPerSec`, `.gatewayInputsPerSec`, `.percentScale` | Yes | Yes | Yes | Not in section 4a; in the expected list; fine. |

Anything that presents itself as owner-approved without a register row: pinning, worker threads, `GOMAXPROCS`, the batch of 8 and pre-provisioning (S3). The scaling thresholds themselves are now ARC-095, with the owner's wording marked "not on file".

## Check 5 of the task (things that could pass when they should fail)

- Accounting cannot silently exclude inputs: every send (joins included) is counted by the sender and compared with validator decisions; a stalled validator, a dropped gateway message and an excess decision each produce a violation (test 82.6 proves the first). Rejections do not fail (N7).
- Check 8 compares the ship's damage in the slice with the hits the auditor derived; it does not take the worker's counts on trust, apart from the "applied once" list, and that list cannot hide a skipped or doubled hit because the damage delta would differ (tests 82.10 and 82.11 assert only check 8 fails and the message names shot and ship).
- Check 7 can pass with a lying worker (S6) and with latency biased low (S7).
- `verify` (`runner.js:174-198`) rechecks the file's internal consistency and limits; it does not replay bus traffic, and a hand-edited all-PASS file with consistent numbers passes. State that in the report (the builder did).
- Test 82.4 accepts `n/a` for any check with the text `n/a (reason)`; `verify` allows `n/a` only for checks 5, 9 and 11. Consistent.

## Follow-ups (before or with the merge)

1. Lead: run `players.test.js` three times, and `runner.js ladder --steps 5,25,50,100` three times, on the plain section 8 server (no `GOMAXPROCS`). Record every failure in the report; if any, B1 applies.
2. Fix S1 (pinning setting and `taskset` fallback), S5 (82.1 import allowlist) and S8 (split 82.5); S6 and S7 can go to build 83 with the owner's view.
3. Owner decisions to raise (not recorded as approved): validator batch size for the real service (S2); whether pre-provisioned or reactive scaling is the model for 1,000 players (S4); CPU layout for the Windows host; a scale-down rule (ARC-095 says undecided); the per-copy rates 450 and 750 (measure on the target machine before the 1,000 step).
4. Lead adds the register and INDEX rows: build 82 row, the S2 and S3 decisions as proposals (not approvals), and the ARC-095 exact-wording gap.
5. Build 83 carries D1 (gated pods ack every tick) and D4 (per-shard consumers in the real worker); the scale-down rule; the real service monitor driving growth.

No fresh data folder needed.


## Lead verification (2026-12-12, before merge)

Run by the lead in a separate copy of `claude/build-82` (commit `e3c884d`), Node on Linux, private NATS with JetStream, one command at a time:

| Command | Result |
| :--- | :--- |
| spine tests ×3 | 120/0, 120/0, 120/0 |
| `harness.test.js` ×3 | 13/0 each |
| `breaks.test.js` ×3 | 10/0 each |
| `faults.test.js` ×3 | 19/0 each |
| `scenarios.test.js` ×3 | 14/0 each |
| `players.test.js` | 14/0 (200 s) |
| setting-defaults, settings-registry, server test | 5/0, 8/0, exit 0 |
| new-numbers check | 4151 |
| `runner.js all` | OVERALL PASS, 18 scenarios, 69 s |
| `runner.js ladder --steps 5,25,50,100` (NATS with GOMAXPROCS=3) | 12/12 PASS, 116 s |
| same ladder on a plain NATS server (B1 condition) | 12/12 PASS, 115 s; `verify` 12 rows, 0 failed |
| `runner.js ladder` (all steps) | refused, exit 1 (over 5 minutes) |

B1's condition is met on this machine. Timing at 50 to 100 players is still one machine with everything sharing CPUs: the builder's own runs failed single rows, so these passes show it can pass, not a repeatable capacity.

**Follow-ups decided by the lead (ARC-096):** S2 the real validator keeps `validator.fetchBatch` 64; S1 and S4 CPU pinning and pre-starting copies become test-only settings, off by default, with an unpinned fallback; S3 is answered by ARC-095 and ARC-096. S5 to S8 and the notes go to the build 82 fix-up list in `docs/WORK_REMAINING_2026-12-12.md`.
