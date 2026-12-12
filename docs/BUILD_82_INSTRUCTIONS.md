# Build 82 (step 4C): instructions for the builder

**For:** any AI coding agent that builds this; it works on and pushes to its own branch `claude/build-82`. **Tester:** the lead (Claude) fetches that branch, re-runs everything in section 8, runs the rules check, and only then merges it into `claude/affectionate-mendel-j26fdb`. Written 2026-12-12 at the owner's request: "make explicit instructions for another AI agent to draw up, then you'll test it."

Repository `BeanslyJones/Classwork`, branch `claude/affectionate-mendel-j26fdb`. Code root: `mini_mmo/Amann_Mini_MMO_V1/prototypes/` (below: "prototypes").

**Paste this to the builder agent, word for word:**

> You are building build 82 of the Amann Assault Mini MMO. Repository: `BeanslyJones/Classwork`. Start from branch `claude/affectionate-mendel-j26fdb` and create a new branch from it named `claude/build-82`. Read `docs/BUILD_82_INSTRUCTIONS.md` on that branch in full and follow it exactly; it is your whole job description. Do all your work on `claude/build-82` only. Change only the files its section 7a names. When you are done, run every command in its section 8, write your report as `docs/BUILD_82_BUILDER_REPORT.md` (section 9 says what goes in it), commit everything to `claude/build-82` and push that branch. Never push to `claude/affectionate-mendel-j26fdb` or any other branch, never force-push, and do not open a pull request. If anything would need a change outside section 7a, stop, write it in the report, commit and push what you have, and say so.

---

## 0. Hard rules (breaking any one fails the build)

1. **Branch and push rules.** Create `claude/build-82` from the tip of `claude/affectionate-mendel-j26fdb` (`git fetch origin claude/affectionate-mendel-j26fdb && git checkout -b claude/build-82 origin/claude/affectionate-mendel-j26fdb`). Commit only on `claude/build-82`, in small commits with clear messages (for example `Build 82 part A: MassDrift hits in the harness`). Push with `git push -u origin claude/build-82`; if the push fails on the network, retry up to 4 times, waiting 2, 4, 8 and 16 seconds. Never push to any other branch, never force-push, never rebase or rewrite history that is already pushed, do not open a pull request, do not delete files. The lead tests your branch and merges it.
2. **Change no file in `prototypes/spine/`, `prototypes/02-combat/` (except the expected-names list in `02-combat/setting-defaults.test.js`), or any game file.** The only folders you write in are `prototypes/harness/` and `prototypes/shared/setting-defaults.js`, plus the CHANGELOG entry. If you find you need a spine change, **stop and report it**; do not work around it.
3. **Every number is a setting** in `prototypes/shared/setting-defaults.js` (with a note, scope and range) and its name is added to the expected list in `prototypes/02-combat/setting-defaults.test.js`. No separate settings files (no `profile.json`). `node tools/check-new-numbers.js` (run from `mini_mmo/Amann_Mini_MMO_V1`) must still pass at **4151**.
4. **Label everything that is not from MassDrift or the design brief `[OURS - gap-fill]`** in a code comment.
5. **Never run** `prototypes/02-combat/test.js` or `prototypes/03-architecture/bench.js`. If `03-architecture/BASELINE.md` changes, restore it with `git checkout -- mini_mmo/Amann_Mini_MMO_V1/prototypes/03-architecture/BASELINE.md`.
6. **Nothing you run may take over 5 minutes.** The runner must refuse any run it estimates over `test.ownerApprovalOverMin` (5) unless `--owner-approved` is given. You never pass `--owner-approved`.
7. Use a private NATS server with JetStream on 127.0.0.1:4222 for tests (`nats-server -a 127.0.0.1 -p 4222 -js -sd <temp folder>`). If `nats-server` is not installed, use `mini_mmo/Amann_Mini_MMO_V1/nats-server.exe` on Windows, or download the NATS server release for your system from the official NATS GitHub releases. Run `npm install` in `mini_mmo/Amann_Mini_MMO_V1` once if the `nats` package is missing. Stop only the process you started.
8. Preserve line endings: harness files are LF; if a file you edit has CRLF, keep CRLF.
9. No new npm dependencies.

## 1. Read first (in this order)

1. `docs/CORE_RULES.md`
2. `docs/DECISIONS_REGISTER.md`, especially PRC-014, PRC-015, **PRC-017**, ARC-076 to ARC-092, **ARC-094**, CMB-106, PLY-105
3. `docs/WORK_REMAINING_2026-12-12.md` section 3 (build 82)
4. `docs/HANDOFF_DESIGN_BRIEF.md` section 10 (10.1 to 10.4)
5. `docs/compliance/BUILD_80.md` and `BUILD_81.md` (findings, so you do not repeat them)
6. The harness: `prototypes/harness/*.js` (virtual-worker, stub-sim, map-view, auditor, traffic, world, scenarios, runner, fault-injector, fence, services, and the four test files)
7. The spine pieces you will use but not change: `spine/gateway.js`, `spine/admission.js`, `spine/memory-transport.js`, `spine/inputs.js`, `spine/bus.js`, `spine/conductor.js`

## 2. What build 82 delivers

- **Part A:** the harness hits switched to MassDrift's method (PRC-017).
- **Part B:** virtual players that connect like real players (PRC-015).
- **Part C:** measurements and check 7.
- **Part D:** the ladder in the existing runner.

Not in this build: gated pods acking every tick (D1, build 83) and per-shard consumers in the real worker (D4, step 5).

---

## 3. Part A: MassDrift hits (defender authority)

**Why:** the owner ruled (PRC-017) that where MassDrift has a method we use it. In MassDrift no hit is sent between workers: every worker reads every slice, tests the shots in flight against **its own ships only**, and in the next apply step the hit ship's own worker claims the hit (closest claim wins), applies the damage and announces it in its slice. Today `stub-sim.js` makes the **shooter** address hit claims to the target's slot (HB 7.4, now superseded).

**Do (the stub has no hull shapes, so a shot keeps the target it picked when fired; what changes is WHO decides and applies the hit):**
1. **Shots stay with the shooter.** The shooter's slot keeps its projectiles (as today) and publishes every projectile in flight in its slice: `{ id, shooter, target: { slot, ship }, ttl, landsAt }` where `landsAt = fire tick + test.projectile.ttlTicks`. The shooter no longer makes claims.
2. **The hit ship's own worker finds and applies its hits.** In APPLY of tick n, each worker reads the slices of tick n-1 (from every worker, its own included) and, for each slot it owns now, takes every projectile with `landsAt == n-1` whose `target.ship` is one of that slot's ships. It applies `test.hitDamage` per hit, then kills (same order as today: hits, damage, kills, change packets, inputs).
3. **The shooter's worker retires the shot** when `ttl` reaches 0 (as today). Nothing is sent between workers.
4. **After a move or a crash** the new owner of a slot applies the hits of every tick from the loaded section's tick up to n-1, reading the same slices (or, for a slice that did not arrive, the projectile lists in that worker's recovery messages). It knows which it already applied from the section's `hitsApplied` list (shot id + target ship), so nothing is applied twice. This keeps the build 81 fence and recovery-message fallback; only the thing read changes from claims to projectiles.
5. **Break hooks:** replace `dropClaim(claim)` with `skipHit(hit)` (the hit ship's worker ignores one hit) and `applyClaimTwice(claim)` with `applyHitTwice(hit)` (applies one hit twice but reports it once). `hit` is `{ shot, ship, tick }`.
7. Keep checks 1 to 6 and 9 to 11 working unchanged.

## 4. Part B: virtual players through the real gateway

**Do:** create `prototypes/harness/players.js`:
1. Start `test.gatewayCopies` gateway copies (`spine/gateway.js`), `test.admissionCopies` admission copies (`spine/admission.js`) and `test.validatorCopies` validator copies (`spine/inputs.js`), each on its own bus connection, with an in-memory transport per gateway (`spine/memory-transport.js`; owner confirmed in-memory is fine, PRC-015).
2. Each virtual player connects to a gateway copy (round robin; a `full` answer makes it try the next copy), authenticates with a test token, and asks to join with `test.shipsPerPlayer` ships (default 3; PLY-105: many ships per player are allowed).
3. A player sends inputs **only** through its gateway connection. players.js must not import or call the inputs store writer, the change stream writer, or any worker directly.
4. Three modes (`test.modes`, default all three):
   - **static:** no movement inputs, but still sends one-off commands;
   - **scripted:** a per-player input script generated from `test.seed` before the run (same seed, same script);
   - **bots:** each tick, turn toward the nearest visible enemy ship from the frames the gateway sends, fire, re-pick the target every `test.botRescanTicks`.
5. **Every mode sends one-off commands** at `test.oneoffsPerPlayerPerMin` (new setting, default high enough that every 100-tick run has at least 10), so check 4 always has evidence (fixes the gap where static and bot runs had none).
6. Use the existing `test.shotsPerSecond` and `test.crossShardFireShare`; add the new settings in section 4a.
7. Keep counts per player: inputs sent, accepted, rejected (with reason), one-offs sent, frames received, and the last frame tick.

## 4a. New settings to add (all in `shared/setting-defaults.js`, all `[OURS - gap-fill]` unless noted)

None of these exist yet. Add each with a note, scope `test` and a range, and add its name to the expected list in `02-combat/setting-defaults.test.js`.

| Setting | Default | Meaning |
| :--- | :--- | :--- |
| `test.gatewayCopies` | 2 | gateway copies in a run |
| `test.admissionCopies` | 1 | admission copies |
| `test.validatorCopies` | 2 | validator copies |
| `test.shipsPerPlayer` | 3 | ships each virtual player joins with (PLY-105) |
| `test.modes` | `["static","scripted","bots"]` | modes the ladder runs |
| `test.playerSteps` | `[5,25,50,100,250,500,1000]` | ladder steps (HB 10.2) |
| `test.pctInOneArea` | 50 | share of players placed in one busy area |
| `test.botRescanTicks` | 10 | how often a bot re-picks its target |
| `test.oneoffsPerPlayerPerMin` | 12 | one-off commands per player per minute, every mode |
| `test.inputTraceShare` | 0.05 | share of inputs traced end to end |
| `test.streamSampleTicks` | 13 | how often stream info is sampled |
| `test.handoffOverrunPct` | 50 | allowed hand-off tick overrun over `tick.ms` (HB 10.4 check 7) |
| `test.inputPathP99Ms` | 150 | p99 gateway-to-worker input time limit (2 × `tick.ms`) |

Rename three old claim settings (same defaults, same ranges, notes reworded for hits): `test.claimDamage` to `test.hitDamage`, `test.minClaims` to `test.minHits`, `test.minClaimsAcross` to `test.minHitsAcross`. Keep `test.claimKeepTicks` under its name: it also bounds how long slices and map versions are kept. Update the expected-names list to match. Use the existing `test.oneoffEveryTicks` only for the old scenarios; players use `test.oneoffsPerPlayerPerMin`.

## 5. Part C: measurements and check 7

Add to `auditor.js` / a new `harness/metrics.js`:
1. **Worker tick time** p50, p99 and max, split into normal ticks and hand-off ticks (`harness.handoff` ticks).
2. **Input path time**: for a sample of inputs (`test.inputTraceShare`), the time from the gateway receiving it to the validator accepting it to the worker applying it. Queue time counts. Report p50, p99 and max per stage.
3. **Per-stream leader write rate and lag** for `raw_inputs`, `inputs`, `inputs_oneoff`, `combat_recovery`, `changes`, `shardmap`, read with JetStream stream info at start and end and every `test.streamSampleTicks`.
4. **Per-copy ingest**: messages per second per gateway, validator and worker.
5. **Input accounting**: inputs sent = accepted + rejected. Any difference at the end of the settle time is a **violation** ("N inputs never accepted").
6. **Check 7** (HB 10.4): PASS only if worker p99 tick ≤ `tick.ms`, every hand-off tick ≤ `tick.ms × (1 + test.handoffOverrunPct/100)`, input accounting balances, and the p99 input path time ≤ `test.inputPathP99Ms` (new setting; default `2 × tick.ms`). The report prints the observed values next to each threshold.

## 6. Part D: the ladder in the runner

Extend `prototypes/harness/runner.js` (no new runner):
1. `node harness/runner.js ladder [--steps 5,25,50] [--modes static,scripted,bots] [--owner-approved]`. Default steps from `test.playerSteps` (5, 25, 50, 100, 250, 500, 1,000).
2. Each step and mode is one run of the existing world with players from Part B; every run includes at least one **occupied** slot move (a slot with ships moves to another worker in the middle of the run) so hand-off time is measured under load.
3. Print the estimated minutes first; refuse over `test.ownerApprovalOverMin` without `--owner-approved`.
4. Print one JSON line per run (mode, players, checks 1 to 11 with PASS/FAIL/n-a, the metrics of Part C) and a summary table at the end. Exit 0 only if every run passed.
5. `node harness/runner.js verify <results.jsonl>` re-checks a saved results file without starting anything, and exits 1 if any row failed.
6. `test.playerSteps` above 100 is for the owner; the default `ladder` without `--steps` covers all seven steps and is therefore refused without `--owner-approved`.

## 7. Tests you must write (new file `prototypes/harness/players.test.js`, plus updates)

Each test name starts with its number. Each must pass on the real spine; each break test must make **the named check FAIL** with a violation that names the broken thing.

| # | Test | Pass |
| :--- | :--- | :--- |
| 82.1 | inputs only through the gateway | a static import check shows `players.js` does not import the inputs store writer, change writer or worker; the auditor finds 0 applied inputs without a validator record |
| 82.2 | admission refusal | a bad token and a full gateway copy each give 0 ships for that player |
| 82.3 | several ships per player | a player joining with 3 ships owns exactly 3, all in the slices |
| 82.4 | all three modes at 5 players | checks 1 to 11 PASS or n/a with a reason; check 4 has one-off evidence in every mode |
| 82.5 | scripted is repeatable | two scripted runs with the same `test.seed` send identical input sequences |
| 82.6 | input accounting break | a validator stalled by a test hook leaves inputs unaccepted: check 7 FAILs naming the count |
| 82.7 | slow worker break | a worker slowed past `tick.ms` by a test hook: check 7 FAILs naming the worker and tick |
| 82.8 | MassDrift hits, normal | a run with cross-worker fire: check 8 PASS; auditor's expected hits = applied hits |
| 82.9 | MassDrift hits, crash | kill-before-apply and kill-after-publish with fire: check 8 PASS, no hit lost or doubled |
| 82.10 | hit break, skip | `skipHit` on one hit: check 8 FAILs naming the shot and ship |
| 82.11 | hit break, twice | `applyHitTwice` on one hit: check 8 FAILs naming the shot and ship |
| 82.12 | ladder refusal | `runner.js ladder` with the default steps is refused without `--owner-approved` and prints the estimate |
| 82.13 | verify | `runner.js verify` on a saved file with one failed row exits 1; on an all-pass file exits 0 |
| 82.14 | ladder 5 to 100 | `runner.js ladder --steps 5,25,50,100` (12 runs, must estimate under 5 minutes) exits 0 |

Update the existing tests that relied on the old cross-slot claims (in `faults.test.js`, `breaks.test.js`, `scenarios.test.js`) to the new hit method; do not delete a test, rewrite it.

## 7a. Where each change goes in the existing code (all under `prototypes/`)

Function names are the ones in the code at commit `d08eb67`. Line numbers drift; search for the name.

| File | Where | Change |
| :--- | :--- | :--- |
| `harness/stub-sim.js` | header comment | rewrite the lines about claims addressed to a slot (HB 7.4) to describe MassDrift hits (PRC-017) |
| `harness/stub-sim.js` | `calculate(st, tick, ghosts)` | delete the `claims.push({ id: 'c.' + tick ...})` line; on fire, store `landsAt`; return nothing about hits (keep its return value an empty array or change callers) |
| `harness/stub-sim.js` | `applyClaims(st, claims)` | rename to `applyHits(st, hits)`; a hit is `{ shot, ship, tick }`; damage is `get('test.hitDamage')`; keep the hit, damage, kill order and the wreck event |
| `harness/stub-sim.js` | `applyChange(st, p)` | also accept `p.change.op` (the real admission in `spine/admission.js` sends `op: 'add-ship'`, the stub reads `kind`); either name works |
| `harness/stub-sim.js` | `sectionOf` / `fromSection` | projectiles already go in the section; add nothing else here |
| `harness/virtual-worker.js` | header comment, lines on CLAIMS and the hook list | rewrite for hits; list `skipHit` and `applyHitTwice` |
| `harness/virtual-worker.js` | `owned` entries (`claimFrom`, `claimsApplied`) | rename to `hitFrom`, `hitsApplied` (key `shot + '/' + ship`) |
| `harness/virtual-worker.js` | `onSlice(env)` | store each worker's `projectiles` list per tick instead of `claims` |
| `harness/virtual-worker.js` | `claimsFromRecovery(t, w)` and `windowClaims(from, to)` | become `projectilesFromRecovery` and `windowHits`: return the hits that land in the window for ships this worker owns; keep the fence check (`fence.ownerOk`) and the `mark(w, t, ...)` use report |
| `harness/virtual-worker.js` | `runTick(env)`, the per-slot block that builds `mine` and calls `sim.applyClaims` | build `mine` from `windowHits` for this slot's ships, call `sim.applyHits`, record in `hitsApplied`, call the new hooks |
| `harness/virtual-worker.js` | `runTick(env)`, where the slice and recovery sections are built (`slice = { ..., claims: claimsOut ...}` and `extra = { ..., claimsOut ..., claimsApplied ...}`) | publish `projectiles` instead of `claims`; sections carry `hitsApplied` |
| `harness/virtual-worker.js` | `metrics()` / `stats` | rename `claimsApplied`, `claimsMissed`, `claimsFromRecovery` to hit names |
| `harness/auditor.js` | header comment for check 8, `CHECK_NAMES['8']` | "Hits applied once by the hit ship's worker" |
| `harness/auditor.js` | `start()`, the `combat.recovery.>` subscription | collect each section's projectile list instead of `claimsOut` |
| `harness/auditor.js` | `evaluate()`, the block starting `// check 8: hit claims` through the `c8 = mk('8', ...)` line | rebuild as in Part A step 6; keep the fenced-slice handling and the evidence rule (`test.minHits`, `test.minHitsAcross`, at least one hit whose shooter and target are on different workers) |
| `harness/traffic.js` | `level` and one-off senders | leave as they are for the existing 18 scenarios; player runs use `players.js` instead and must not call them |
| `harness/players.js` | new file | Part B; uses `createGateway` (`spine/gateway.js`), `createAdmission` (`spine/admission.js`), `createValidator` and `ensureIngressStreams` (`spine/inputs.js`), and the memory transport (`spine/memory-transport.js`) |
| `harness/metrics.js` | new file | Part C measurements |
| `harness/world.js` | `createWorld(opts)` | new option `opts.players` (count and mode): when set, start the gateway, admission and validator copies on their own buses (through `make(...)` so faults can hit them), and the players from `players.js`; when not set, nothing changes |
| `harness/runner.js` | `parseArgs(argv)` | accept a first word `ladder` or `verify`, and `--steps`, `--modes` |
| `harness/runner.js` | `main(argv)` | add the `ladder` branch (estimate, refusal, one run per step and mode, one JSON line each, summary) and the `verify` branch (read a file, exit 1 on any failed row); the existing scenario path stays as it is |
| `harness/faults.test.js`, `breaks.test.js`, `scenarios.test.js` | tests that use `dropClaim`, `applyClaimTwice` or claim counts | rewrite to the hit hooks and names; do not delete a test |
| `harness/players.test.js` | new file | tests 82.1 to 82.14 |
| `shared/setting-defaults.js` | the `test.*` block | add section 4a's settings next to the other `test.*` entries; rename the three claim settings |
| `02-combat/setting-defaults.test.js` | the expected-names list | the same additions and renames |
| `CHANGELOG.md` (in `Amann_Mini_MMO_V1`) | top | a "Build 82" entry in the same style as build 81's |
| `docs/BUILD_82_BUILDER_REPORT.md` | new file | your report (section 9) |

## 8. What the lead will run to test your build (make sure it all passes first)

From `prototypes`, one at a time, each test file 3 times:

| Command | Pass |
| :--- | :--- |
| `cd spine && node --test *.test.js` | 120 pass, 0 fail, 0 skipped (unchanged) |
| `cd harness && node harness.test.js` | all pass |
| `cd harness && node breaks.test.js` | all pass |
| `cd harness && node faults.test.js` | all pass |
| `cd harness && node scenarios.test.js` | all pass |
| `cd harness && node players.test.js` | all pass (82.1 to 82.14) |
| `node 02-combat/setting-defaults.test.js` | pass |
| `node 02-combat/settings-registry.test.js` | pass |
| `cd 02-combat && node server.test.js` | exit 0 |
| `node tools/check-new-numbers.js` (from `Amann_Mini_MMO_V1`) | passes at 4151 |
| `node harness/runner.js all` | OVERALL PASS, under 5 minutes |
| `node harness/runner.js ladder --steps 5,25,50,100` | exit 0, all rows PASS, every row with one-off evidence |
| `git diff --stat origin/claude/affectionate-mendel-j26fdb...claude/build-82` | only the files section 7a names, plus `docs/BUILD_82_BUILDER_REPORT.md`; in `spine/` and `02-combat/` only `02-combat/setting-defaults.test.js` |

Then a reviewer writes `docs/compliance/BUILD_82.md`. The lead adds the register and INDEX rows and commits.

## 9. Your report (when done)

Write it as `docs/BUILD_82_BUILDER_REPORT.md` on `claude/build-82`, commit it with your last commit, and push. Put in, in this order:
1. Every command of section 8 and its exact result (pass and fail counts, exit codes, the ladder summary table).
2. Files created and files changed.
3. For each break test, the violation text it produced.
4. Any flake: the test name and the output captured before you reran it.
5. Anything you could not do honestly and why. A check you could not build without a change outside section 7a is reported as blocked, never faked.
6. New and renamed settings with their defaults.
7. Owner decisions you think are needed.
8. The final commit id you pushed.

Do not write the compliance doc, the register or the INDEX: the lead does those after testing. Your last message in your own chat should say: "Build 82 pushed to claude/build-82 at <commit id>; report in docs/BUILD_82_BUILDER_REPORT.md."
