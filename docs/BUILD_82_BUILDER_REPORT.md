# Build 82 builder report

Branch `claude/build-82`. Source `claude/affectionate-mendel-j26fdb` at `7f8066156d8beeb98630e37d72c06a2f49ecced7`. Build 82 is a harness change. No game or spine source changed. **Hold for timing review.** The final ladder passed 11 of 12 rows. At 50 static players, worker w2 took 131.07 ms on the tick 53 hand-off (limit 112.5 ms). Input p99 reached 207.11 ms (limit 150 ms). All 4,750 inputs were accepted. All three final 100-player rows passed. The two most recent player-suite runs each passed 13 of 14 tests.

## 1. Commands and results

Node 24.24.0 on Linux x86-64. One test file at a time. Each invocation used a private NATS 2.10.24 server on 127.0.0.1:4222 with JetStream and a temporary data directory. No new dependencies. The repository already included the NATS client. No owner override. The ladder used the specified player steps and unchanged check 7 limits.

There was also one interrupted player-suite attempt (exit 130) while switching the validator observer from the parent port to the bus. It reached 82.13, then I stopped the mixed-version ladder and excluded it from completed runs. The entries in each row are chronological. Each result gives passes / failures / skips, exit code and elapsed wall seconds. The LAN server suite uses its own output format. The first three harness passes preceded the final recovery and data projection changes. The first four breaks failures were during development of the dropped-defender test. The subsequent three runs used the corrected fault. The first two completed player-suite runs predate affinity. The next pins combat workers. Subsequent runs also pin validators. Starting with players9, the suite includes placement under pressure and live expansion on a scripted burst. The server test reported 0 failures on all three invocations. No tests were skipped.

| From prototypes unless noted | Results |
|---|---|
| `cd spine && node --test *.test.js` | 120/0/0 (exit 0, 15s) · 119/1/0 (exit 1, 16s) · 120/0/0 (exit 0, 15s) · 120/0/0 (exit 0, 16s) |
| `cd harness && node harness.test.js` | 13/0/0 (exit 0, 41s) · 13/0/0 (exit 0, 42s) · 13/0/0 (exit 0, 41s) · 13/0/0 (exit 0, 43s) |
| `cd harness && node breaks.test.js` | 9/1/0 (exit 1, 39s) · 9/1/0 (exit 1, 38s) · 9/1/0 (exit 1, 37s) · 9/1/0 (exit 1, 37s) · 10/0/0 (exit 0, 38s) · 10/0/0 (exit 0, 38s) · 10/0/0 (exit 0, 39s) |
| `cd harness && node faults.test.js` | 19/0/0 (exit 0, 64s) · 15/4/0 (exit 1, 66s) · 18/1/0 (exit 1, 64s) · 19/0/0 (exit 0, 63s) · 19/0/0 (exit 0, 63s) |
| `cd harness && node scenarios.test.js` | 14/0/0 (exit 0, 54s) · 14/0/0 (exit 0, 54s) · 13/1/0 (exit 1, 54s) · 14/0/0 (exit 0, 53s) |
| `cd harness && node players.test.js` | 12/2/0 (exit 1, 194s) · 13/1/0 (exit 1, 201s) · 13/1/0 (exit 1, 200s) · 13/1/0 (exit 1, 209s) · 13/1/0 (exit 1, 206s) · 13/1/0 (exit 1, 208s) · 14/0/0 (exit 0, 208s) · 14/0/0 (exit 0, 205s) · 13/1/0 (exit 1, 116s) · 13/1/0 (exit 1, 205s) · 13/1/0 (exit 1, 208s) |
| `node 02-combat/setting-defaults.test.js` | 5/0/0 (exit 0, 1s) · 5/0/0 (exit 0, 0s) · 5/0/0 (exit 0, 1s) · 5/0/0 (exit 0, 0s) · 5/0/0 (exit 0, 0s) · 5/0/0 (exit 0, 0s) |
| `node 02-combat/settings-registry.test.js` | 8/0/0 (exit 0, 6s) · 8/0/0 (exit 0, 6s) · 8/0/0 (exit 0, 7s) |
| `cd 02-combat && node server.test.js` | 43 passed (exit 0, 5s) · 43 passed (exit 0, 5s) · 43 passed (exit 0, 5s) |
| `node tools/check-new-numbers.js` from Amann_Mini_MMO_V1 | exit 0, 4151 literals |
| `node harness/runner.js all` | exit 1, 17/18 in 70 s. Rerun exit 0, OVERALL PASS 18/18 in 69 s |
| `node harness/runner.js ladder --steps 5,25,50,100` | first exit 0, 12/12 in 114 s, estimated 4.16 min. See repeat tables below. With scaling, exit 0, 12/12 in 117 s. Final standalone exit 1, 11/12 |
| `node harness/runner.js verify ladder5.jsonl` | exit 1, 12 rows, 1 failed |
| `node harness/runner.js verify ladder4.jsonl` | exit 0, 12 rows, 0 failed |
| `node harness/runner.js verify ladder1.jsonl` | exit 0, 12 rows, 0 failed. The negative fixture in 82.13 exited 1 |
| `node harness/runner.js ladder` | exit 1, refused before setup, estimated 12.13 min |
| `git diff --stat origin/claude/affectionate-mendel-j26fdb...claude/build-82` | exit 0. Only the section 7a paths listed below. 15 files changed, 1869 insertions(+), 164 deletions(-) |

### First standalone ladder before worker isolation

All 51,300 submissions, including joins, received validator decisions. There were zero rejections and 24,300 expected hits matched 24,300 applications. Every row included an occupied move and one-off evidence. Checks 5, 9 and 11 were inapplicable in the absence of a crash, fence or gated copy loss. Latencies are in milliseconds, rounded for display. The limits are 75 ms per-worker p99, 112.5 ms hand-off maximum and 150 ms input p99. The repeat results above and failures below are part of the result.

| Players | Mode | One-offs | Accepted/sent | Applied/expected hits | Worst worker p99 | Hand-off max | Input p99 | Result |
|---:|---|---:|---:|---:|---:|---:|---:|---|
| 5 | static | 10 | 475/475 | 225/225 | 13.13 | 10.24 | 75.36 | PASS |
| 5 | scripted | 10 | 475/475 | 225/225 | 10.98 | 6.69 | 108.12 | PASS |
| 5 | bots | 10 | 475/475 | 225/225 | 12.42 | 7.81 | 78.74 | PASS |
| 25 | static | 50 | 2375/2375 | 1125/1125 | 31.07 | 25.53 | 75.84 | PASS |
| 25 | scripted | 50 | 2375/2375 | 1125/1125 | 25.93 | 10.71 | 72.75 | PASS |
| 25 | bots | 50 | 2375/2375 | 1125/1125 | 27.15 | 17.17 | 72.67 | PASS |
| 50 | static | 100 | 4750/4750 | 2250/2250 | 24.39 | 23.38 | 76.15 | PASS |
| 50 | scripted | 100 | 4750/4750 | 2250/2250 | 30.20 | 12.14 | 76.35 | PASS |
| 50 | bots | 100 | 4750/4750 | 2250/2250 | 15.05 | 9.80 | 75.72 | PASS |
| 100 | static | 200 | 9500/9500 | 4500/4500 | 29.59 | 29.59 | 78.17 | PASS |
| 100 | scripted | 200 | 9500/9500 | 4500/4500 | 25.47 | 25.69 | 78.18 | PASS |
| 100 | bots | 200 | 9500/9500 | 4500/4500 | 28.43 | 18.42 | 100.32 | PASS |

The same command ran again after isolation. The second standalone run pinned combat workers. The third pinned both combat workers and validators and used a separate two-CPU NATS server mask. Offline `verify` rejected row 10 of ladder2 and rows 10–12 of ladder3 (exit 1 in both cases). All pinned standalone runs used the same budgets and three ships per player.

### ladder2 — 11/12 passed in 119s, exit 1

| Players | Mode | One-offs | Accepted/sent | Applied/expected hits | Worst worker p99 | Hand-off max | Input p99 | Result |
|---:|---|---:|---:|---:|---:|---:|---:|---|
| 5 | static | 10 | 475/475 | 225/225 | 23.95 | 11.30 | 91.62 | PASS |
| 5 | scripted | 10 | 475/475 | 225/225 | 10.42 | 6.23 | 75.01 | PASS |
| 5 | bots | 10 | 475/475 | 225/225 | 12.88 | 8.80 | 74.48 | PASS |
| 25 | static | 50 | 2375/2375 | 1125/1125 | 19.54 | 6.92 | 73.03 | PASS |
| 25 | scripted | 50 | 2375/2375 | 1125/1125 | 22.35 | 7.99 | 75.47 | PASS |
| 25 | bots | 50 | 2375/2375 | 1125/1125 | 22.39 | 11.71 | 76.42 | PASS |
| 50 | static | 100 | 4750/4750 | 2250/2250 | 23.22 | 33.25 | 75.83 | PASS |
| 50 | scripted | 100 | 4750/4750 | 2250/2250 | 25.08 | 11.46 | 74.76 | PASS |
| 50 | bots | 100 | 4750/4750 | 2250/2250 | 24.19 | 14.07 | 75.83 | PASS |
| 100 | static | 200 | 9500/9500 | 4500/4500 | 42.83 | 21.83 | 301.86 | FAIL |
| 100 | scripted | 200 | 9500/9500 | 4500/4500 | 26.01 | 32.12 | 105.94 | PASS |
| 100 | bots | 200 | 9500/9500 | 4500/4500 | 25.00 | 18.08 | 113.37 | PASS |

### ladder3 — 9/12 passed in 122s, exit 1

| Players | Mode | One-offs | Accepted/sent | Applied/expected hits | Worst worker p99 | Hand-off max | Input p99 | Result |
|---:|---|---:|---:|---:|---:|---:|---:|---|
| 5 | static | 10 | 475/475 | 225/225 | 13.73 | 4.77 | 98.69 | PASS |
| 5 | scripted | 10 | 475/475 | 225/225 | 9.69 | 5.04 | 61.47 | PASS |
| 5 | bots | 10 | 475/475 | 225/225 | 7.29 | 6.42 | 61.60 | PASS |
| 25 | static | 50 | 2375/2375 | 1125/1125 | 24.30 | 9.10 | 75.85 | PASS |
| 25 | scripted | 50 | 2375/2375 | 1125/1125 | 26.45 | 6.58 | 76.36 | PASS |
| 25 | bots | 50 | 2375/2375 | 1125/1125 | 28.33 | 28.33 | 73.68 | PASS |
| 50 | static | 100 | 4750/4750 | 2250/2250 | 29.74 | 10.10 | 78.18 | PASS |
| 50 | scripted | 100 | 4750/4750 | 2250/2250 | 16.33 | 7.29 | 76.32 | PASS |
| 50 | bots | 100 | 4750/4750 | 2250/2250 | 21.93 | 8.35 | 140.47 | PASS |
| 100 | static | 200 | 9500/9500 | 4500/4500 | 33.77 | 16.97 | 288.31 | FAIL |
| 100 | scripted | 200 | 9500/9500 | 4500/4500 | 76.62 | 15.92 | 160.47 | FAIL |
| 100 | bots | 200 | 9500/9500 | 4500/4500 | 33.49 | 15.03 | 273.81 | FAIL |

After the owner clarified scaling, the fourth standalone run used coordinator placement, roster sizing, live pressure monitoring and eight-message validator pulls. The server used GOMAXPROCS=3 and no external affinity mask. The earlier batch-size probe passed all three 100-player modes in 32 s. A reactive-only prototype added copies at tick 19 and accepted 9,500/9,500 in static mode but failed check 7 with input p99 160.12731600000006 ms > 150 ms. The revised harness places predictable demand as soon as pilots connect.

### ladder4 — 12/12 passed in 117s, exit 0

| Players | Mode | One-offs | Accepted/sent | Applied/expected hits | Worst worker p99 | Hand-off max | Input p99 | Result |
|---:|---|---:|---:|---:|---:|---:|---:|---|
| 5 | static | 10 | 475/475 | 225/225 | 10.62 | 6.32 | 76.15 | PASS |
| 5 | scripted | 10 | 475/475 | 225/225 | 8.44 | 7.16 | 74.85 | PASS |
| 5 | bots | 10 | 475/475 | 225/225 | 8.31 | 5.41 | 75.74 | PASS |
| 25 | static | 50 | 2375/2375 | 1125/1125 | 35.23 | 9.56 | 75.49 | PASS |
| 25 | scripted | 50 | 2375/2375 | 1125/1125 | 23.18 | 7.68 | 72.37 | PASS |
| 25 | bots | 50 | 2375/2375 | 1125/1125 | 13.96 | 8.52 | 75.82 | PASS |
| 50 | static | 100 | 4750/4750 | 2250/2250 | 23.95 | 13.19 | 74.46 | PASS |
| 50 | scripted | 100 | 4750/4750 | 2250/2250 | 22.79 | 12.52 | 75.92 | PASS |
| 50 | bots | 100 | 4750/4750 | 2250/2250 | 27.97 | 9.27 | 76.37 | PASS |
| 100 | static | 200 | 9500/9500 | 4500/4500 | 24.97 | 26.40 | 76.09 | PASS |
| 100 | scripted | 200 | 9500/9500 | 4500/4500 | 18.69 | 19.47 | 78.80 | PASS |
| 100 | bots | 200 | 9500/9500 | 4500/4500 | 30.48 | 25.69 | 83.27 | PASS |

The last standalone run below includes both the early verdict guard and the shutdown order fix. The two full player-suite runs after the shutdown fix each passed 13/14. In both cases 82.14 failed one of its twelve rows. The first miss was the 100-player static worker and hand-off timing, the second the 100-player scripted worker p99. The gateway timer error did not recur. No time limit was relaxed.

### ladder5 — 11/12 passed in 121s, exit 1

| Players | Mode | One-offs | Accepted/sent | Applied/expected hits | Worst worker p99 | Hand-off max | Input p99 | Result |
|---:|---|---:|---:|---:|---:|---:|---:|---|
| 5 | static | 10 | 475/475 | 225/225 | 17.74 | 7.44 | 92.76 | PASS |
| 5 | scripted | 10 | 475/475 | 225/225 | 14.14 | 5.54 | 75.82 | PASS |
| 5 | bots | 10 | 475/475 | 225/225 | 14.67 | 6.19 | 61.05 | PASS |
| 25 | static | 50 | 2375/2375 | 1125/1125 | 14.11 | 8.12 | 76.29 | PASS |
| 25 | scripted | 50 | 2375/2375 | 1125/1125 | 19.78 | 14.68 | 75.52 | PASS |
| 25 | bots | 50 | 2375/2375 | 1125/1125 | 17.62 | 15.92 | 75.75 | PASS |
| 50 | static | 100 | 4750/4750 | 2250/2250 | 72.51 | 131.07 | 207.11 | FAIL |
| 50 | scripted | 100 | 4750/4750 | 2250/2250 | 42.33 | 12.39 | 89.81 | PASS |
| 50 | bots | 100 | 4750/4750 | 2250/2250 | 19.62 | 10.30 | 75.48 | PASS |
| 100 | static | 200 | 9500/9500 | 4500/4500 | 40.29 | 19.69 | 92.99 | PASS |
| 100 | scripted | 200 | 9500/9500 | 4500/4500 | 63.91 | 32.43 | 77.29 | PASS |
| 100 | bots | 200 | 9500/9500 | 4500/4500 | 37.51 | 26.54 | 91.69 | PASS |

In ladder4 the 100-player rows each went from two gateways and two validators to three gateways and four validators. The three gateways hosted 34, 33 and 33 clients in each run. All four validators recorded decisions. The following counts include subscription and pull deliveries, so they exceed the number of unique player commands.

| Mode | Validator messages in ascending copy ID order | Accepted | Rejected |
|---|---|---:|---:|
| static | 2704, 2684, 2651, 2661 | 9500 | 0 |
| scripted | 2696, 2663, 2655, 2686 | 9500 | 0 |
| bots | 2681, 2678, 2664, 2677 | 9500 | 0 |

Final 100-player distribution from ladder5, after both fixes

| Mode | Clients per gateway | Validator deliveries by copy | Rejected |
|---|---|---|---:|
| static | 34, 33, 33 | 2634, 2660, 2684, 2722 | 0 |
| scripted | 34, 33, 33 | 2642, 2652, 2709, 2697 | 0 |
| bots | 34, 33, 33 | 2773, 2801, 2568, 2558 | 0 |

## 2. Files

Under `mini_mmo/Amann_Mini_MMO_V1/prototypes/` unless noted.

- Created `harness/players.js`, `harness/metrics.js`, `harness/players.test.js` and the repository-level `docs/BUILD_82_BUILDER_REPORT.md`.
- Updated `harness/stub-sim.js`, `harness/virtual-worker.js`, `harness/auditor.js`, `harness/world.js`, `harness/runner.js`, `harness/breaks.test.js`, `harness/faults.test.js` and `harness/scenarios.test.js`.
- Updated `shared/setting-defaults.js`, only the expected list in `02-combat/setting-defaults.test.js`, and `../CHANGELOG.md`. No change to traffic, scenarios, baseline, compliance, register or INDEX.

## 3. Break evidence

Actual diagnostics from the first player suite, including the deliberately slow worker's measured time.

```text
460 inputs never accepted
worker w1 tick 9: worker w1 tick 9 took 121.79275599999528 ms; p99 121.47651000000042 ms > 75 ms
ship s25 expected shot p.s1.1 once at tick 15 on w1, saw 0 applications
ship s25 took 14 damage but only 7 was due from valid hits (shot p.s1.1)
```

82.6 and 82.7 exercise check 7. 82.10 and 82.11 exercise check 8. The validator stall starts after admission. In the double-hit test the worker reports one application and the damage delta exposes the duplicate.

Additional diagnostic runs (breaks 10/10 in 38 s, faults 19/19 in 63 s, both exit 0) used a temporary Node preload to print the first violation for each failed check after each scenario returned. These lines are in execution order, with scenario and check number before the violation. Multiple checks may detect the same injected fault.

```text
drain 1 slot 0 is not in w4's slice at T=39
drain 3 ship s1 (slot 0) is in no slice
drain 4 change packet ammo.61 (slot 14) never applied
drain 1 slot 0 is not in w4's slice at T=39
drain 3 ship s1 (slot 0) is in no slice
drain 1 slot 0 is still in w1's slice at T=39
drain 2 slot 0 is in the slices of w1 and w4
drain 3 ship s1 is in two slots/slices (w1 and w4)
drain 4 change packet ammo.61 applied 2 times (ticks 39, 39)
drain 8 ship s25 expected shot p.s1.29 once at tick 39 on w4, saw 2 applications at w1/39, w4/39
drain 3 ship s1 (slot 0) is in no slice
drain 8 ship s1 expected shot p.s25.30 once at tick 39 on w4, saw 0 applications
steady 4 level input seq 1 of ship s32 not applied by tick 15 (applied 0)
steady 4 change packet add.s9 applied 2 times (ticks 9, 9)
steady 4 one-off oo.p12.3 (slot 8) never applied
moveback 6 slot 5 moved 72443 bytes (limit 65536)
steady 4 change packet ammo.48 (slot 10) never applied
drain 4 change packet ammo.56 applied 2 times (ticks 33, 39)
kill-before-apply 3 ship s29 (slot 4) is in no slice
kill-before-apply 5 slot 4 of w2 resumed on w3 at tick 39, 8 ticks after detection at tick 31 (limit 2)
kill-before-apply 3 ship s29 (slot 4) is in no slice
kill-before-apply 4 change packet add.s40 (slot 4) never applied
kill-before-apply 5 slot 4 of w2 was never simulated again after the takeover by w3 (detected at tick 31)
kill-before-apply 8 ship s27 expected shot p.s37.16 once at tick 31 on w1, saw 0 applications
kill-before-apply 8 ship s1 took 14 damage but only 7 was due from valid hits (shot p.s27.2)
zombie 9 egress frame: egress#1 used w2's slice of tick 31 at tick 43, but w2 was fenced from tick 32 with lastGoodTick 30
kill-after-publish 10 journal journal.join.s40 was committed for tick 31 by w2, which was fenced above its lastGoodTick, in a tick that was never good (not every gated ack for it was carried by the bus; the conductor's lastGoodTick jumped over it)
kill-before-apply 10 journal journal.join.s13 for tick 9 was committed at tick 9 when lastGoodTick was 8
kill-after-publish 8 ship s15 took 7 damage but only 0 was due from valid hits (shot )
kill-after-publish 9 worker w1 report: used w2's slice of tick 31 at tick 32, but w2 was fenced from tick 32 with lastGoodTick 30
steady 5 the world lost 7.59 ticks of wall time from tick 31 to the tick after w3's slots resumed at 32 (limit 5)
gated-copy-kill 11 tick 32 lasted 7.9 ticks after v1 was killed: a stretch of 6.9 ticks (limit 2)
drain 6 slot 2: w4 reported a 1159 byte section but the bus carried 1155 bytes (from w1 at tick 38)
```

## 4. Failures and reruns

Captured excerpts follow. A timing correlation alone does not identify the cause. Log identifiers below are launch labels. Queued labels can complete out of order.


- The promoted spare assertion failed once in the unmodified spine. The other three runs passed. In the first combined run, move-old-owner-dies had four takeovers and no resumed slots. It passed on the next full run. In scenarios3, kill-mid-calculate observed four takeovers instead of the expected one (`4 !== 1`).
- In development, the missing-ship fault also orphaned live projectiles. It now drops the removed ship's own projectiles like a normal removal. Where a landing hit cannot be applied to a deliberately dropped defender, the test requires every reported exception to name that removed ship. The old failure excerpts are included below. The recovery snapshot was also moved before live projectile retirement.
- Early probes included severe queueing in a single event loop. In the first 100-bot probe, 8,772 inputs had no decision at settle. Restricting redundant frame data and separating validators improved throughput. In the first CPU-pinned 100-bot probe, all 9,500 inputs were accepted but p99 was 379.17 ms. These are development observations, separate from the standalone ladder tables.
- The first player suite printed only the failed row and check for 82.14. The runner now also prints the exact observed values on stderr. The first 82.9 failure had four early takeovers and no admitted ship visible in its audited ticks. The crash tests use the original 30 ms scenario profile.

**spine2**

```text
✖ (g2) automatic move-back after both minimums; a promoted spare keeps what it took (2135.402086ms)
AssertionError [ERR_ASSERTION]: the promoted spare w4 keeps the shards: {"0":"w1","1":"w1","2":"w1","3":"w1","4":"w1","5":"w1"}
```

**breaks1 (same assertion on breaks2)**

```text
✖ check 3 broken: the new owner drops one admitted ship while loading a slot, the ship count is short, and the harness reports FAIL (3991.031373ms)
AssertionError [ERR_ASSERTION]: only ship related checks fail
+   '8'
```

**breaks4 (same assertion on breaks3)**

```text
✖ check 3 broken: the new owner drops one admitted ship while loading a slot, the ship count is short, and the harness reports FAIL (3714.87301ms)
AssertionError [ERR_ASSERTION]: HAND-OFF HARNESS  scenario drain  (4 workers, 24 slots, 6 shards, tick 30 ms, 108 ticks, 3680 ms wall)
FAIL #3 tick 39 worker w4: ship s1 (slot 0) is in no slice
FAIL #8 tick 39 worker w4: ship s1 expected shot p.s25.30 once at tick 39 on w4, saw 0 applications at
```

**players1**

```text
✖ 82.9 defender applies every hit once across deaths before apply and after publish (3640.252721ms)
✖ 82.14 ladder 5 to 100 passes all twelve runs within the owner budget and verifies offline (114806.5555ms)
AssertionError [ERR_ASSERTION]: HAND-OFF HARNESS  scenario kill-before-apply  (4 workers, 24 slots, 6 shards, tick 30 ms, 108 ticks, 3621 ms wall)
FAIL #3 evidence: no ship was admitted or audited
FAIL #4 evidence: only 0 packets, one-offs or inputs were due at a hand-off tick (test.minAcrossMoves 1)
FAIL #5 evidence: no slot of a crashed worker was seen simulated again
FAIL #8 evidence: only 0 valid hits (test.minHits 20)
FAIL #10 evidence: only 0 lasting entries were committed (test.minLasting 1)
100	bots	FAIL	200	7
```

**all1**

```text
FAIL #4 evidence: only 0 packets, one-offs or inputs were due at a hand-off tick (test.minAcrossMoves 1)
FAIL #5 evidence: no slot of a crashed worker was seen simulated again
FAIL #8 evidence: only 0 hits on a slot that changed hands within the hand-off window (test.minHitsAcross 1)
```

**faults2**

```text
✖ check 5 passes on the real spine: w2 is killed, the conductor detects it, the takeover list is copied, its slots are simulated again within test.takeoverResumeTicks and the world loses at most test.takeoverSlowTicks (4015.745794ms)
✖ check 5 broken: the new owners own the taken-over slots but hold them for several ticks, so they resume late; the harness reports FAIL and names the slot and the worker (4364.730311ms)
✖ check 8 passes on the real spine across a kill: hits (including cross-worker fire) from the last good tick on are applied exactly once by the new owner, none lost, none doubled (0.789637ms)
✖ check 10 passes on the real spine: wrecks, custody moves and journal entries are committed only when their tick is at or below the conductor's lastGoodTick, also across a kill (0.678748ms)
AssertionError [ERR_ASSERTION]: HAND-OFF HARNESS  scenario kill-before-apply  (4 workers, 24 slots, 6 shards, tick 30 ms, 108 ticks, 3865 ms wall)
FAIL #2 evidence: no slice was audited
FAIL #3 evidence: no ship was admitted or audited
FAIL #4 evidence: only 0 packets, one-offs or inputs were due at a hand-off tick (test.minAcrossMoves 1)
FAIL #5 evidence: no slot of a crashed worker was seen simulated again
FAIL #8 evidence: only 0 valid hits (test.minHits 20)
FAIL #10 evidence: only 0 lasting entries were committed (test.minLasting 1)
AssertionError [ERR_ASSERTION]: only 5 (and 3, held ships) fail
+   '4'
```

**players2**

```text
✖ 82.14 ladder 5 to 100 passes all twelve runs within the owner budget and verifies offline (115477.904686ms)
50 scripted #7 worst worker p99 53.29716900001222 ms, hand-off max 15.672907999993186 ms, 4750 sent, 4750 accepted, 0 rejected, input p99 162.43642500000715 ms per-worker p99 <= 75 ms, hand-off max <= 112.5 ms, sent = accepted + rejected, input p99 <= 150 ms
100 static #7 worst worker p99 39.94067399999767 ms, hand-off max 23.34958799999731 ms, 9500 sent, 9500 accepted, 0 rejected, input p99 152.0727110000007 ms per-worker p99 <= 75 ms, hand-off max <= 112.5 ms, sent = accepted + rejected, input p99 <= 150 ms
50	scripted	FAIL	100	7
100	static	FAIL	200	7
```

**players4**

```text
✖ 82.14 ladder 5 to 100 passes all twelve runs within the owner budget and verifies offline (116057.580367ms)
50 scripted #7 worst worker p99 84.78887499999837 ms, hand-off max 15.79789200000232 ms, 4750 sent, 4750 accepted, 0 rejected, input p99 125.66551099999924 ms per-worker p99 <= 75 ms, hand-off max <= 112.5 ms, sent = accepted + rejected, input p99 <= 150 ms
100 scripted #7 worst worker p99 114.95042600001034 ms, hand-off max 44.704366999998456 ms, 9500 sent, 9500 accepted, 0 rejected, input p99 167.9737199999945 ms per-worker p99 <= 75 ms, hand-off max <= 112.5 ms, sent = accepted + rejected, input p99 <= 150 ms
100 bots #7 worst worker p99 142.81533499999205 ms, hand-off max 103.86514799999713 ms, 9500 sent, 9500 accepted, 0 rejected, input p99 205.45257799999672 ms per-worker p99 <= 75 ms, hand-off max <= 112.5 ms, sent = accepted + rejected, input p99 <= 150 ms
50	scripted	FAIL	100	7
100	scripted	FAIL	200	7
100	bots	FAIL	200	7
```

**faults4**

```text
✖ check 9 broken: the egress consumer ignores the fence and shows the zombie's late slices; the harness reads the frames from the bus and reports FAIL naming the worker, the tick and its lastGoodTick (3631.559419ms)
AssertionError [ERR_ASSERTION]: HAND-OFF HARNESS  scenario zombie  (4 workers, 24 slots, 6 shards, tick 30 ms, 108 ticks, 3600 ms wall)
FAIL #3 evidence: no ship was admitted or audited
FAIL #4 evidence: only 0 packets, one-offs or inputs were due at a hand-off tick (test.minAcrossMoves 1)
FAIL #5 evidence: no slot of a crashed worker was seen simulated again
FAIL #8 evidence: only 0 valid hits (test.minHits 20)
FAIL #9 evidence: only 0 late slices of a fenced worker reached the bus (test.minZombieSlices 1)
FAIL #10 evidence: only 0 lasting entries were committed (test.minLasting 1)
```

**players5**

```text
✖ 82.14 ladder 5 to 100 passes all twelve runs within the owner budget and verifies offline (119299.565667ms)
100 bots #7 worst worker p99 27.473209000003408 ms, hand-off max 23.86972699999751 ms, 9500 sent, 9500 accepted, 0 rejected, input p99 163.39499400000204 ms per-worker p99 <= 75 ms, hand-off max <= 112.5 ms, sent = accepted + rejected, input p99 <= 150 ms
100	bots	FAIL	200	7
```

**players6**

```text
✖ 82.14 ladder 5 to 100 passes all twelve runs within the owner budget and verifies offline (118763.479037ms)
100 scripted #7 worst worker p99 21.92194400000153 ms, hand-off max 36.196557999996 ms, 9500 sent, 9500 accepted, 0 rejected, input p99 190.1168719999987 ms per-worker p99 <= 75 ms, hand-off max <= 112.5 ms, sent = accepted + rejected, input p99 <= 150 ms
100	scripted	FAIL	200	7
```

**players8**

```text
✖ 82.14 ladder 5 to 100 passes all twelve runs within the owner budget and verifies offline (118935.064561ms)
100 static #7 worst worker p99 18.534587999994983 ms, hand-off max 14.753763000000617 ms, 9500 sent, 9500 accepted, 0 rejected, input p99 258.65729800000554 ms per-worker p99 <= 75 ms, hand-off max <= 112.5 ms, sent = accepted + rejected, input p99 <= 150 ms
100	static	FAIL	200	7
```

**scenarios3**

```text
✖ kill-mid-calculate: one worker dies at that point of HB 10.1; the takeover resumes it, no slot is owned twice, no ship is lost, no hit is lost or doubled, nothing lasting comes from an unconfirmed tick (3783.170282ms)
```

**scaleProbe**

```text
100 static #7 worst worker p99 89.40086400000018 ms, hand-off max 23.478336000000127 ms, 9500 sent, 9500 accepted, 0 rejected, input p99 160.12731600000006 ms per-worker p99 <= 75 ms, hand-off max <= 112.5 ms, sent = accepted + rejected, input p99 <= 150 ms
100	static	FAIL	200	7
```

**players10**

The repeat reached 82.14 and exited with a gateway load timer publishing to a closed bus. During teardown, stopping a gateway while placement was active could trigger a replacement. The final revision waits for outstanding scale requests and stops the coordinator before stopping services. A separate direct test injected a validator observation before the ready message and verified its count survived registration.

```text
NatsError: CONNECTION_CLOSED
    at NatsConnectionImpl.publish (nats.js:113:14)
    at Object.publish (spine/bus.js:96:39)
    at reportLoad (spine/gateway.js:259:9)
    at Timeout._onTimeout (spine/gateway.js:283:39)
```


```text
✖ 82.14 ladder 5 to 100 passes all twelve runs within the owner budget and verifies offline (29511.485429ms)
```

**players11**

```text
✖ 82.14 ladder 5 to 100 passes all twelve runs within the owner budget and verifies offline (118548.267313ms)
100 static #7 worst worker p99 131.19412600000214 ms, hand-off max 134.6329950000072 ms, 9500 sent, 9500 accepted, 0 rejected, input p99 143.73302800000238 ms per-worker p99 <= 75 ms, hand-off max <= 112.5 ms, sent = accepted + rejected, input p99 <= 150 ms
100	static	FAIL	200	7
```

**players12**

```text
✖ 82.14 ladder 5 to 100 passes all twelve runs within the owner budget and verifies offline (120058.579199ms)
100 scripted #7 worst worker p99 78.0298560000083 ms, hand-off max 19.673267999998643 ms, 9500 sent, 9500 accepted, 0 rejected, input p99 100.54043500000262 ms per-worker p99 <= 75 ms, hand-off max <= 112.5 ms, sent = accepted + rejected, input p99 <= 150 ms
100	scripted	FAIL	200	7
```

## 5. Limits and implementation details

- A single successful ladder does not prove repeatable capacity. The earlier single-event-loop combat run is retained in the record. The pinned results are the relevant evidence for the current branch. The unchanged timing gates include queueing, and illustrative short probes cannot replace the integration suite.
- **CPU layout [OURS - gap-fill, owner clarification].** The environment exposed nine logical CPUs. Each player-world simulation runs on a separate Node worker thread, with its own real spine bus, fault injector and subscriptions. Linux `taskset` sets affinity and the thread reads its own mask from `/proc/thread-self/status` before startup and during final metrics collection. CPUs 8, 7, 6 and 5 correspond to w1, w2, w3 and w4. Validator copies start on CPUs 4 and 3, with 2 and 1 used for the next two copies. The gateway, admission, conductor, coordinator and test observers have independent bus connections but share the parent event loop. CPU affinity constrains scheduling. It cannot reserve physical hardware or prevent unrelated work on a core.
- To repeat the final standalone server setup on a similar host, run `GOMAXPROCS=3 nats-server -a 127.0.0.1 -p 4222 -js -sd "$(mktemp -d)"`. Start the runner separately with all nine CPUs allowed. This server launch option is external to the repository. On other platforms and for workers beyond the available CPU count, thread placement is reported as unpinned. Linux needs `taskset`. Legacy scenarios keep in-process workers and their synchronous fault hooks under section 7a. The dedicated crash tests use those scenarios.
- **NATS paths.** Each service uses the spine bus. Worker measurements come from slices, hand-off events and acks. Validators listen to admission announcements for ownership and report completed decisions on `harness.validation`. Thread ports handle lifecycle and aggregate inspection only. The test clients use the approved memory transport. One pilot sends a control each tick for the flagship. The other two ships run the stub's firing cadence. The default bot view includes its fleet, locked target and nearest contact per watched shard. One-offs begin at startup and continue at the configured rate. Clients transmit at stable phases within a tick. Admission gets an initial burst sized for the roster before the clock starts.
- **Scaling [OURS - gap-fill, owner clarification].** In the player harness, a NATS request handler connects `coord.request.service.*` to the existing coordinator's placement settings, maintenance pass and launcher. Fresh run prefixes use a 100 ms adoption window. Initial counts are floors. A full roster tries each gateway then requests another within the caps. Connected pilots predict a minimum of one control each tick. The harness also tracks actual sends per tick, outstanding decisions and maximum gateway frame time. Demand over 80% of a provisional per-copy rate, slow frames or 1,000 outstanding decisions for 13 ticks triggers an expansion. The global cap applies to harness gateway, admission and validator copies, and the per-type cap defaults to 16. The stall fault deliberately disables recovery. Independent memory transports rebalance by authenticating before disconnecting and retaining existing ships. Validators subscribe to joins before requesting an ownership snapshot on NATS. Each pulls up to eight messages from the same durable consumer. The monitor only scales up. Gateways share the main event loop, so additional copies do not provide CPU isolation for frame encoding. This is harness behavior only.
- **Metrics.** Gateway ingress is timestamped before raw queueing. Validator dispatch time is retained only after downstream success. The worker timestamps APPLY before calculate. Superseded levels have no apply time and are excluded from latency but counted in accounting. Per-stream rates use JetStream sequence changes. Replica lag is normally zero on a standalone server. The shared raw consumer's pending and unacknowledged count is sampled separately. JSONL verification rechecks saved rows and latency limits. It cannot replay unrecorded bus traffic.
- **Specification gap.** Section 3 jumps from 5 to 7. The missing step 6 referenced in 7a was implemented from PRC-017 and the check 8 tests. Terminal projectiles remain in the landing slice and recovery snapshot. The live list retires them. The auditor independently checks fenced ownership, expected defender, application tick, shot/ship identity and damage.
- Shell Git read access worked. HTTPS push reported `could not read Username for 'https://github.com'`. The authorized GitHub connection created the requested branch from the exact base, grouped the local commits and updated only that branch with non-forced, expected-head checks. Each uploaded tree was checked against the corresponding local Git tree. No PR or merge.

## 6. Settings

All names below have the `test.` prefix. New defaults use test scope and carry range or choices. The expected list checks array contents as well as names.

| Name | Default |
|---|---|
| gatewayCopies / admissionCopies / validatorCopies | 2 / 1 / 2 |
| gatewayInputsPerSec / validatorInputsPerSec [OURS - gap-fill] | 750 / 450 before headroom |
| validatorBatch [OURS - gap-fill] | 8 |
| shipsPerPlayer | 3 |
| modes | static, scripted, bots |
| playerSteps | 5, 25, 50, 100, 250, 500, 1000 |
| pctInOneArea / botRescanTicks | 50 / 10 |
| oneoffsPerPlayerPerMin / inputTraceShare | 12 / 0.05 |
| streamSampleTicks / handoffOverrunPct / inputPathP99Ms | 13 / 50 / 150 |
| percentScale [OURS - gap-fill] | 100, fixed percent conversion for CR-14 |
| claimDamage → hitDamage | 7 |
| minClaims → minHits | 20 |
| minClaimsAcross → minHitsAcross | 1 |

The three renames retain their ranges. `test.claimKeepTicks` stays at 12. Legacy traffic retains `test.oneoffEveryTicks`. Player runs use the 75 ms battle tick, 90 traffic ticks and the original warm-up and settle windows.

## 7. Owner and lead review

Recheck timing on the intended host before treating 100 players as a repeatable capacity result. Keep current budgets. Confirm how to allocate logical CPUs on the intended Windows host and whether to migrate the 18 legacy fault scenarios to isolated workers in a separate change. The default seven-step ladder requires the owner. Calibrate the provisional gateway and validator budgets and cap on the target machine before the 1,000-player step. The 16-copy limit and available cores may constrain it. Review separate gateway event loops as a follow-up. The lead retains compliance, register, INDEX and merge work.

## 8. Commit identification

The tested code and changelog are at `fa4bc44296b8db5cef210ff81870852e5f0b6c1b` on `claude/build-82`. The report-only child is the final delivery. A Git object cannot contain its own content-derived SHA. Resolve that child with `git log -1 --format=%H origin/claude/build-82 -- docs/BUILD_82_BUILDER_REPORT.md` after fetching the branch. The chat handoff provides the exact final SHA.
