# Build 82 (step 4C): instructions for the builder

**For:** any AI coding agent that builds this. **Tester:** the lead (Claude) re-runs everything in section 8 and runs the rules check before anything is committed. Written 2026-12-12 at the owner's request: "make explicit instructions for another AI agent to draw up, then you'll test it."

Repository `BeanslyJones/Classwork`, branch `claude/affectionate-mendel-j26fdb`. Code root: `mini_mmo/Amann_Mini_MMO_V1/prototypes/` (below: "prototypes").

---

## 0. Hard rules (breaking any one fails the build)

1. **Do not commit, push, delete files, or switch branches.** Leave all changes in the working tree. The lead commits.
2. **Change no file in `prototypes/spine/`, `prototypes/02-combat/` (except the expected-names list in `02-combat/setting-defaults.test.js`), or any game file.** The only folders you write in are `prototypes/harness/` and `prototypes/shared/setting-defaults.js`, plus the CHANGELOG entry. If you find you need a spine change, **stop and report it**; do not work around it.
3. **Every number is a setting** in `prototypes/shared/setting-defaults.js` (with a note, scope and range) and its name is added to the expected list in `prototypes/02-combat/setting-defaults.test.js`. No separate settings files (no `profile.json`). `node tools/check-new-numbers.js` (run from `mini_mmo/Amann_Mini_MMO_V1`) must still pass at **4151**.
4. **Label everything that is not from MassDrift or the design brief `[OURS - gap-fill]`** in a code comment.
5. **Never run** `prototypes/02-combat/test.js` or `prototypes/03-architecture/bench.js`. If `03-architecture/BASELINE.md` changes, restore it with `git checkout -- mini_mmo/Amann_Mini_MMO_V1/prototypes/03-architecture/BASELINE.md`.
6. **Nothing you run may take over 5 minutes.** The runner must refuse any run it estimates over `test.ownerApprovalOverMin` (5) unless `--owner-approved` is given. You never pass `--owner-approved`.
7. Use a private NATS server with JetStream on 127.0.0.1:4222 for tests (`nats-server -a 127.0.0.1 -p 4222 -js -sd <temp folder>`). Stop only the process you started.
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

**Do:**
1. In `stub-sim.js`: shots stay in the shooter's slot section and are published in the shooter's slice (position, velocity, damage, shooter ship, shot id, fire tick). Remove the creation of claims addressed to another slot.
2. In `stub-sim.js` / `virtual-worker.js`: in CALCULATE of tick N, each worker tests every shot in flight from **all** slices of tick N-1 (its own included) against **its own** ships, and records each hit it finds in its own slot section as `hitsFound` (shot id, target ship, distance). In APPLY of tick N+1 each worker settles its own `hitsFound`: if two of a worker's ships were hit by the same shot, the closest wins; if a shot hit ships owned by different workers, every worker reads the others' `hitsFound` from the slices and the closest claim wins (ties broken by the lower ship id), so every worker reaches the same answer without a message. The winning worker applies the damage; the shooter's worker retires the shot when it sees it claimed.
3. A worker that takes over a slot after a crash re-tests from the **same read-only slices** (from the recovery stream when the live slice did not arrive) and must reach the same result. No hit ids are needed for de-duplication; a hit is identified by (shot id, target ship) only for auditing.
4. Remove the `dropClaim` and `applyClaimTwice` hooks' old meaning and replace them with: `skipHit(shotId)` (the hit ship's worker ignores one hit it found) and `applyHitTwice(shotId)` (applies one hit's damage twice).
5. Change **check 8** in `auditor.js` to: "every hit is applied exactly once, by the hit ship's own worker, also across moves and kills". The auditor computes the expected hits itself from the published shots and ship positions in the slices (closest claim wins), and compares with the damage each ship shows in its owner's slices. It must not trust a worker's own count.
6. Keep checks 1 to 6 and 9 to 11 working unchanged.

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

The existing claim settings (`test.claimDamage`, `test.claimKeepTicks`, `test.minClaims`, `test.minClaimsAcross`) belong to the old cross-slot claims. Rename them to hit settings (`test.hitDamage`, `test.minHits`, `test.minHitsAcross`) and remove `test.claimKeepTicks` if nothing uses it after Part A; update the expected-names list to match. Use the existing `test.oneoffEveryTicks` only for the old scenarios; players use `test.oneoffsPerPlayerPerMin`.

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
| `git diff --stat -- mini_mmo/Amann_Mini_MMO_V1/prototypes/spine mini_mmo/Amann_Mini_MMO_V1/prototypes/02-combat` | only `02-combat/setting-defaults.test.js` changed |

Then a reviewer writes `docs/compliance/BUILD_82.md`. The lead adds the register and INDEX rows and commits.

## 9. Your report (when done)

Give, in this order: (1) every command of section 8 and its exact result; (2) files created and changed; (3) for each break test, the violation text it produced; (4) any flake, with the test name and output captured before the rerun; (5) anything you could not do honestly and why (a check you could not build without a spine change is reported as blocked, never faked); (6) new settings with their defaults; (7) owner decisions you think are needed. Do not write the compliance doc, the register or the INDEX.
