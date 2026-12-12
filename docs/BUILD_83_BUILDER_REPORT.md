# Build 83 builder report

Source `claude/affectionate-mendel-j26fdb` at `9e074f4a7b0ff69039f153102fecc9397d10f238`. The later lead instructions at that revision and ARC-096 specify CPU pinning on. The backup branch was untouched. Work was confined to `claude/build-83`.

**Hold for lead review.** The three combined runs each passed seven of eight tests. Every pinned ladder in those runs passed 12/12. Test 83.1 passed 5/6, 3/6 and 5/6 battle cases respectively. The full 100-player load and the crash takeover cases were inconsistent. No budgets were relaxed. Repeat them on an isolated host with thread scheduling, pending input counts and map versions recorded. Separate the time spent waiting for validation from the time waiting for a worker tick.

## 1. Verification

Linux, Node 24.24.0, plain NATS 2.10.24 with JetStream on loopback, temporary store, no NATS CPU mask or Go scheduler override. Each command ran alone. Each has a 293-second external timeout. Time below is wall time rounded to seconds. The restart refusal is the expected exit 1. No owner flag was passed.

| Command from prototypes | Log | Passed / failed / skipped | Exit | Time |
|---|---|---|---:|---:|
| `cd spine && node --test *.test.js` | b83spine1 | 122 / 0 / 0 | 0 | 15s |
| `cd spine && node --test *.test.js` | b83spine2 | 122 / 0 / 0 | 0 | 15s |
| `cd spine && node --test *.test.js` | b83spine3 | 122 / 0 / 0 | 0 | 16s |
| `node 02-combat/setting-defaults.test.js` | b83defaults1 | 5 / 0 / 0 | 0 | 1s |
| `node 02-combat/setting-defaults.test.js` | b83defaults2 | 5 / 0 / 0 | 0 | 0s |
| `node 02-combat/setting-defaults.test.js` | b83defaults3 | 5 / 0 / 0 | 0 | 1s |
| `node 02-combat/settings-registry.test.js` | b83registry1 | 8 / 0 / 0 | 0 | 5s |
| `node 02-combat/settings-registry.test.js` | b83registry2 | 8 / 0 / 0 | 0 | 6s |
| `node 02-combat/settings-registry.test.js` | b83registry3 | 8 / 0 / 0 | 0 | 6s |
| `cd 02-combat && node server.test.js` | b83server1 | 43 / 0 / 0 | 0 | 5s |
| `cd 02-combat && node server.test.js` | b83server2 | 43 / 0 / 0 | 0 | 5s |
| `cd 02-combat && node server.test.js` | b83server3 | 43 / 0 / 0 | 0 | 5s |
| `cd harness && node harness.test.js` | b83harness1 | 12 / 1 / 0 | 1 | 41s |
| `cd harness && node harness.test.js` | b83harness3 | 12 / 1 / 0 | 1 | 41s |
| `cd harness && node harness.test.js` | b83harness2 | 13 / 0 / 0 | 0 | 42s |
| `cd harness && node breaks.test.js` | b83breaks1 | 10 / 0 / 0 | 0 | 37s |
| `cd harness && node breaks.test.js` | b83breaks3 | 10 / 0 / 0 | 0 | 37s |
| `cd harness && node breaks.test.js` | b83breaks2 | 10 / 0 / 0 | 0 | 38s |
| `cd harness && node faults.test.js` | b83faults1 | 19 / 0 / 0 | 0 | 64s |
| `cd harness && node faults.test.js` | b83faults3 | 19 / 0 / 0 | 0 | 64s |
| `cd harness && node faults.test.js` | b83faults2 | 17 / 2 / 0 | 1 | 65s |
| `cd harness && node scenarios.test.js` | b83scenarios1 | 14 / 0 / 0 | 0 | 53s |
| `cd harness && node scenarios.test.js` | b83scenarios3 | 13 / 1 / 0 | 1 | 53s |
| `cd harness && node scenarios.test.js` | b83scenarios2 | 13 / 1 / 0 | 1 | 55s |
| `cd harness && node players.test.js` | b83players1 | 16 / 2 / 0 | 1 | 228s |
| `cd harness && node players.test.js` | b83players2 | 18 / 0 / 0 | 0 | 226s |
| `cd harness && node players.test.js` | b83players3 | 17 / 1 / 0 | 1 | 228s |
| `cd harness && node gated.test.js` | b83gated1 | 4 / 0 / 0 | 0 | 5s |
| `cd harness && node gated.test.js` | b83gated2 | 4 / 0 / 0 | 0 | 4s |
| `cd harness && node gated.test.js` | b83gated3 | 3 / 1 / 0 | 1 | 5s |
| `cd harness && node gated.test.js` | b83gated4 | 4 / 0 / 0 | 0 | 5s |
| `cd harness && node gated.test.js` | b83gated5 | 4 / 0 / 0 | 0 | 4s |
| `cd harness && node gated.test.js` | b83gated6 | 4 / 0 / 0 | 0 | 4s |
| `cd harness && node gated.test.js` | b83gated7 | 4 / 0 / 0 | 0 | 5s |
| `cd harness && node step4.test.js` | b83step41 | 7 / 1 / 0 | 1 | 264s |
| `cd harness && node step4.test.js` | b83step42 | 7 / 1 / 0 | 1 | 264s |
| `cd harness && node step4.test.js` | b83step43 | 7 / 1 / 0 | 1 | 268s |
| `node harness/runner.js all` | b83all | 16 / 2 / 0 | 1 | 70s |
| `node harness/runner.js all` | b83all2 | 18 / 0 / 0 | 0 | 69s |
| `node harness/runner.js ladder --steps 5,25,50,100` | b83ladder1 | 9 / 3 / 0 | 1 | 122s |
| `node harness/runner.js big-battle one-target` | b83battle1 | 4 / 2 / 0 | 1 | 64s |
| `node harness/runner.js nats-restart` | b83refuse | refused before startup | 1 | 0s |
| `node harness/runner.js ackAfterStore` | b83store1 | 4 / 0 / 0 | 0 | 40s |
| `node harness/runner.js slots-per-move` | b83caps1 | 0 / 4 / 0 | 1 | 13s |
| `node harness/runner.js slots-per-move` | b83caps2 | 3 / 1 / 0 | 1 | 43s |
| `node harness/runner.js stream-partitions` | b83streams1 | 1 / 0 / 0 | 0 | 10s |
| `node tools/check-new-numbers.js` from Amann_Mini_MMO_V1 | rule check | 4151 literals | 0 | 0.391s |
| `git diff --stat origin/claude/affectionate-mendel-j26fdb...claude/build-83` | final scope | 19 files changed, 1899 insertions(+), 245 deletions(-) | 0 | 0.018s before report, final counts checked with report staged |

## 2. Files

Two additional harness files were explicitly authorized in chat. One is the target selector in `harness/stub-sim.js`. The other is the exact scenario inventory in `harness/scenarios.test.js`. No edits to the game worker, compliance, decisions register, baseline or INDEX.

- A `docs/STEP4_REPORT_2026-12-12.md`
- M `mini_mmo/Amann_Mini_MMO_V1/CHANGELOG.md`
- M `mini_mmo/Amann_Mini_MMO_V1/prototypes/02-combat/setting-defaults.test.js`
- M `mini_mmo/Amann_Mini_MMO_V1/prototypes/harness/auditor.js`
- A `mini_mmo/Amann_Mini_MMO_V1/prototypes/harness/gated.test.js`
- M `mini_mmo/Amann_Mini_MMO_V1/prototypes/harness/metrics.js`
- M `mini_mmo/Amann_Mini_MMO_V1/prototypes/harness/players.js`
- M `mini_mmo/Amann_Mini_MMO_V1/prototypes/harness/players.test.js`
- M `mini_mmo/Amann_Mini_MMO_V1/prototypes/harness/runner.js`
- M `mini_mmo/Amann_Mini_MMO_V1/prototypes/harness/scenarios.js`
- M `mini_mmo/Amann_Mini_MMO_V1/prototypes/harness/scenarios.test.js`
- M `mini_mmo/Amann_Mini_MMO_V1/prototypes/harness/services.js`
- A `mini_mmo/Amann_Mini_MMO_V1/prototypes/harness/step4.test.js`
- M `mini_mmo/Amann_Mini_MMO_V1/prototypes/harness/stub-sim.js`
- M `mini_mmo/Amann_Mini_MMO_V1/prototypes/harness/world.js`
- M `mini_mmo/Amann_Mini_MMO_V1/prototypes/shared/setting-defaults.js`
- M `mini_mmo/Amann_Mini_MMO_V1/prototypes/spine/conductor.js`
- M `mini_mmo/Amann_Mini_MMO_V1/prototypes/spine/conductor.test.js`
- A `docs/BUILD_83_BUILDER_REPORT.md`

## 3. Deliberate failures

The legacy negative suites were also observed with a temporary preload that prints the first violation for each failed check after the real run returns. Each line gives the scenario, check and recorded text. Additional violations can accompany one injected fault. The new controls below include an indirect writer, a stalled validator, a slow worker and a false worker report, absent roster information, skipped and doubled hits, and a conductor with its discovery path disabled.

```text
1 missing slot | OBS drain 1 slot 0 is not in w4's slice at T=39
1 missing slot | OBS drain 3 ship s1 (slot 0) is in no slice
1 missing slot | OBS drain 4 change packet ammo.61 (slot 14) never applied
1 one-tick gap | OBS drain 1 slot 0 is not in w4's slice at T=39
1 one-tick gap | OBS drain 3 ship s1 (slot 0) is in no slice
2 two owners | OBS drain 1 slot 0 is still in w1's slice at T=39
2 two owners | OBS drain 2 slot 0 is in the slices of w1 and w4
2 two owners | OBS drain 3 ship s1 is in two slots/slices (w1 and w4)
2 two owners | OBS drain 4 change packet ammo.61 applied 2 times (ticks 39, 39)
2 two owners | OBS drain 8 ship s25 expected shot p.s1.29 once at tick 39 on w4, saw 2 applications at w1/39, w4/39
3 dropped ship | OBS drain 3 ship s1 (slot 0) is in no slice
3 dropped ship | OBS drain 8 ship s1 expected shot p.s25.30 once at tick 39 on w4, saw 0 applications
4 lost input | OBS steady 4 level input seq 1 of ship s32 not applied by tick 15 (applied 0)
4 duplicate packet | OBS steady 4 change packet add.s9 applied 2 times (ticks 9, 9)
4 lost one-off | OBS steady 4 one-off oo.p12.3 (slot 8) never applied
6 oversized slot | OBS moveback 6 slot 5 moved 72439 bytes (limit 65536)
4 lost packet | OBS steady 4 change packet ammo.48 (slot 10) never applied
4 ignored applied state | OBS drain 4 change packet ammo.56 applied 2 times (ticks 33, 39)
5 late takeover | OBS kill-before-apply 3 ship s17 (slot 16) is in no slice
5 late takeover | OBS kill-before-apply 5 slot 4 of w2 resumed on w3 at tick 39, 8 ticks after detection at tick 31 (limit 2)
5 no takeover | OBS kill-before-apply 3 ship s29 (slot 4) is in no slice
5 no takeover | OBS kill-before-apply 4 change packet add.s40 (slot 4) never applied
5 no takeover | OBS kill-before-apply 5 slot 4 of w2 was never simulated again after the takeover by w3 (detected at tick 31)
8 lost hit | OBS kill-before-apply 8 ship s27 expected shot p.s37.16 once at tick 31 on w1, saw 0 applications
8 doubled damage | OBS kill-before-apply 8 ship s1 took 14 damage but only 7 was due from valid hits (shot p.s27.2)
9 stale egress | OBS zombie 9 egress frame: egress#1 used w2's slice of tick 32 at tick 43, but w2 was fenced from tick 33 with lastGoodTick 31
10 fenced journal | OBS kill-after-publish 10 journal journal.join.s40 was committed for tick 31 by w2, which was fenced above its lastGoodTick, in a tick that was never good (not every gated ack for it was carried by the bus; the conductor's lastGoodTick jumped over it)
10 early commit | OBS kill-before-apply 10 journal journal.join.s13 for tick 9 was committed at tick 9 when lastGoodTick was 8
9 stale worker read | OBS kill-after-publish 8 ship s8 took 7 damage but only 0 was due from valid hits (shot )
9 stale worker read | OBS kill-after-publish 9 worker w1 report: used w2's slice of tick 31 at tick 32, but w2 was fenced from tick 32 with lastGoodTick 30
11 prolonged wait | OBS gated-copy-kill 11 tick 32 lasted 7.9 ticks after v1 was killed: a stretch of 6.9 ticks (limit 2)
6 false size | OBS drain 6 slot 2: w4 reported a 1163 byte section but the bus carried 1159 bytes (from w1 at tick 38)
82.1b indirect writer | ℹ writer or worker in mini_mmo/Amann_Mini_MMO_V1/prototypes/spine/changes.js
82.6 stalled validator | ℹ 460 inputs never accepted
82.7 slow worker | ℹ worker w1 tick 11: worker report: worker w1 tick 11 took 122.81503599999996 ms; p99 122.81470799999806 ms > 75 ms
82.7b false time | ℹ auditor clock: worker w1 tick 9 took 123.62159300000349 ms; p99 121.72168200000306 ms > 75 ms
82.10 skipped hit | ℹ ship s25 expected shot p.s1.1 once at tick 15 on w1, saw 0 applications
82.11 duplicate hit | ℹ ship s25 took 14 damage but only 7 was due from valid hits (shot p.s1.1)
82.8b missing shooter | ℹ ship s25 expected shot p.s1.31, saw 0 applications; hit could not be checked: missing roster for shooter absent-shooter
G.4 ignored heartbeat | ℹ visibility/v1 was not waited for on tick 1 without its ack
11 prolonged wait |   FAIL #11 tick 31 worker v1: tick 31 lasted 8.1 ticks after v1 was killed: a stretch of 7.1 ticks (limit 2)
```

## 4. Failures before retries

The initial default-list test used reference equality on two new arrays and failed with `AssertionError [ERR_ASSERTION]: test.storeSteps [25, 100]`. The expected list now checks array contents before comparing references, as for the existing player steps. The first harness import scan mistook a fixture string for a write to changes.js. The fixture now resolves the dependency path separately. The first missing-shooter fixture selected an already landed projectile. It now selects only shots that land after pickup. The direct rerun passed.

The first player suite used synchronous dodge bursts and sampled the sustained condition only at sample boundaries. Later runs distribute the same number of dodges at the same cadence and track sustained demand between placement samples. No production threshold was increased. A failure of a time budget is a real failure even when a subsequent run passes.

The separate diagnostic capture b83negative81 had 16 passes and 3 failed positive checks (5, 8 and 10) in 64 s, exit 1. The same kill-before-apply run was reused for these checks. It reported no slot of a crashed worker simulated again and zero valid hits. The injected negative cases were detected. The break-only capture b83negative80 passed 10/10 in 38 s. The accelerated ramp probe passed in 20 s. The missing-shooter retest passed in 4 s. The deliberate gated timeout exited 1 in 4 s as expected.
A later import scan identified a string concatenation in the temporary fixture as an import. Using a template string fixed it. A gated trial reported two dead events when only one service was killed. The harness now subscribes before publishing live. This removes a startup race. The exact cause of the extra event is unproven. The first cap experiment stopped with TypeError: move?.unsubscribe is not a function. Explicitly omitting the one-slot planner for drain tests corrected that error.
The b83faults2 positive control recorded four takeovers with zero resumed slots. The delayed takeover control failed its isolation assertion because checks 4 and 8 also failed. The other two full fault runs each passed 19 tests. In b83scenarios3 the new-owner crash test found no recorded conversion of the planned move. In b83scenarios2 the old owner died and the simulation lost 6.15 ticks against a limit of 5. The available logs cannot establish whether scheduling or a logic defect caused these events. Keep these cases open for independent reproduction. The labels identify log files, which completed in the order shown within each suite.
**b83harness1**

```text
✖ (j) the harness is a test tool: it imports only spine files, shared settings, its own files and node built-ins, and spine files are not wrapped or patched (9.927797ms)
✖ failing tests:
AssertionError [ERR_ASSERTION]: players.test.js writes changes.js
```

**b83harness3**

```text
✖ (j) the harness is a test tool: it imports only spine files, shared settings, its own files and node built-ins, and spine files are not wrapped or patched (3.434952ms)
✖ failing tests:
AssertionError [ERR_ASSERTION]: players.test.js requires  + JSON.stringify(modulePath) +
```

**b83faults2**

```text
✖ check 5 passes on the real spine: w2 is killed, the conductor detects it, the takeover list is copied, its slots are simulated again within test.takeoverResumeTicks and the world loses at most test.takeoverSlowTicks (4372.124428ms)
✖ check 5 broken: the new owners own the taken-over slots but hold them for several ticks, so they resume late; the harness reports FAIL and names the slot and the worker (3740.297687ms)
✖ failing tests:
AssertionError [ERR_ASSERTION]: HAND-OFF HARNESS  scenario kill-before-apply  (4 workers, 24 slots, 6 shards, tick 30 ms, 108 ticks, 4245 ms wall)
FAIL #5 evidence: no slot of a crashed worker was seen simulated again
AssertionError [ERR_ASSERTION]: only 5 (and 3, held ships) fail
```

**b83scenarios3**

```text
✖ move-new-owner-dies: the new owner of a planned move dies at the hand-off; the move becomes a crash takeover (not judged as a planned move), no slot is owned twice, no ship, packet or hit is lost (3635.642685ms)
✖ failing tests:
AssertionError [ERR_ASSERTION]: the planned move was converted: []
0 !== 1
```

**b83scenarios2**

```text
✖ move-old-owner-dies: the old owner of a planned move dies at the hand-off; the move becomes a crash takeover (not judged as a planned move), no slot is owned twice, no ship, packet or hit is lost (3950.781115ms)
✖ failing tests:
AssertionError [ERR_ASSERTION]: 5: HAND-OFF HARNESS  scenario move-old-owner-dies  (4 workers, 24 slots, 6 shards, tick 30 ms, 108 ticks, 3925 ms wall)
FAIL #5 tick 38 worker w1: the world lost 6.15 ticks of wall time from tick 38 to the tick after w1's slots resumed at 39 (limit 5)
```

**b83players1**

```text
✖ 82.8b check 8 reports a projectile whose shooter is absent from the slice (3691.02312ms)
✖ 82.14 ladder 5 to 100 passes all twelve runs within the owner budget and verifies offline (118586.284303ms)
✖ failing tests:
AssertionError [ERR_ASSERTION]: HAND-OFF HARNESS  scenario drain  (4 workers, 24 slots, 6 shards, tick 30 ms, 108 ticks, 3668 ms wall)
AssertionError [ERR_ASSERTION]: PLANNED: 12 runs, about 4.16 minutes
100 static #7 worker report p99 57.727281999992556 ms, hand-off max 26.713092000005418 ms, auditor clock p99 59.03293099999428 ms, hand-off max 30.217081000009784 ms, 9500 sent, 9500 accepted, 0 rejected, input p99 464.8429390000092 ms per-worker p99 <= 75 ms, hand-off max <= 112.5 ms, sent = accepted + rejected, input p99 <= 150 ms
input path p99 464.8429390000092 ms > 150 ms
100 scripted #7 worker report p99 41.270404000009876 ms, hand-off max 28.3551129999978 ms, auditor clock p99 42.79968500000541 ms, hand-off max 30.23232700000517 ms, 9500 sent, 9500 accepted, 0 rejected, input p99 366.85189099999843 ms per-worker p99 <= 75 ms, hand-off max <= 112.5 ms, sent = accepted + rejected, input p99 <= 150 ms
input path p99 366.85189099999843 ms > 150 ms
100 bots #7 worker report p99 35.27196900000854 ms, hand-off max 27.789623999997275 ms, auditor clock p99 37.83677599999646 ms, hand-off max 30.406719000005978 ms, 9500 sent, 9500 accepted, 0 rejected, input p99 505.1909830000077 ms per-worker p99 <= 75 ms, hand-off max <= 112.5 ms, sent = accepted + rejected, input p99 <= 150 ms
input path p99 505.1909830000077 ms > 150 ms
100	static	FAIL	200	7
100	scripted	FAIL	200	7
100	bots	FAIL	200	7
1 !== 0
```

**b83players3**

```text
✖ 82.14 ladder 5 to 100 passes all twelve runs within the owner budget and verifies offline (117243.064126ms)
✖ failing tests:
AssertionError [ERR_ASSERTION]: PLANNED: 12 runs, about 4.16 minutes
100 scripted #7 worker report p99 60.821996999991825 ms, hand-off max 89.75279800000135 ms, auditor clock p99 61.755721000008634 ms, hand-off max 95.5718510000006 ms, 9500 sent, 9500 accepted, 0 rejected, input p99 200.41005400000722 ms per-worker p99 <= 75 ms, hand-off max <= 112.5 ms, sent = accepted + rejected, input p99 <= 150 ms
input path p99 200.41005400000722 ms > 150 ms
100 bots #7 worker report p99 44.988661999988835 ms, hand-off max 27.08307500000228 ms, auditor clock p99 48.62802999999258 ms, hand-off max 28.940190000008442 ms, 9500 sent, 9500 accepted, 0 rejected, input p99 278.984454999998 ms per-worker p99 <= 75 ms, hand-off max <= 112.5 ms, sent = accepted + rejected, input p99 <= 150 ms
input path p99 278.984454999998 ms > 150 ms
100	scripted	FAIL	200	7
100	bots	FAIL	200	7
1 !== 0
```

**b83gated3**

```text
✖ G.3 check 11 uses actual membership, records the missing ack and transfers the leases (3899.582157ms)
✖ failing tests:
AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:
2 !== 1
```

**b83step41**

```text
✖ 83.1 big-battle and one-target, all modes at 100 players (61059.727563ms)
ℹ ["big-battle","static",true,null,"worker report p99 43.60300499999994 ms, hand-off max 16.69254699999965 ms, auditor clock p99 44.478603999999905 ms, hand-off max 22.938522999999805 ms, 9500 sent, 9500 accepted, 0 rejected, input p99 79.74898499999972 ms"]
ℹ ["big-battle","scripted",true,null,"worker report p99 23.116518999999244 ms, hand-off max 16.99185799999941 ms, auditor clock p99 21.558618999999453 ms, hand-off max 19.772829999999885 ms, 9500 sent, 9500 accepted, 0 rejected, input p99 76.9127669999998 ms"]
ℹ ["big-battle","bots",true,null,"worker report p99 18.285068000001047 ms, hand-off max 27.55874500000209 ms, auditor clock p99 22.263300000002346 ms, hand-off max 31.233243999999104 ms, 9500 sent, 9500 accepted, 0 rejected, input p99 76.46955000000162 ms"]
ℹ ["one-target","static",true,null,"worker report p99 36.84644199999457 ms, hand-off max 19.94186699999409 ms, auditor clock p99 38.966098999997484 ms, hand-off max 23.198118999993312 ms, 9500 sent, 9500 accepted, 0 rejected, input p99 77.51464699999633 ms"]
ℹ ["one-target","scripted",false,null,"worker report p99 93.69496300000174 ms, hand-off max 151.75312300000223 ms, auditor clock p99 95.73890599999868 ms, hand-off max 152.86915299999964 ms, 9500 sent, 9500 accepted, 0 rejected, input p99 90.39826799999719 ms"]
ℹ ["one-target","bots",true,null,"worker report p99 18.033856000001833 ms, hand-off max 15.916452999998 ms, auditor clock p99 21.499086000003444 ms, hand-off max 14.298887999997532 ms, 9500 sent, 9500 accepted, 0 rejected, input p99 76.98917900000379 ms"]
✖ failing tests:
AssertionError [ERR_ASSERTION]: one-target scripted worker report p99 93.69496300000174 ms, hand-off max 151.75312300000223 ms, auditor clock p99 95.73890599999868 ms, hand-off max 152.86915299999964 ms, 9500 sent, 9500 accepted, 0 rejected, input p99 90.39826799999719 ms
```

**b83step42**

```text
✖ 83.1 big-battle and one-target, all modes at 100 players (62692.537283ms)
ℹ ["big-battle","static",false,null,"worker report p99 97.70449899999949 ms, hand-off max 84.22122800000034 ms, auditor clock p99 113.08671900000081 ms, hand-off max 86.97571200000039 ms, 9500 sent, 9500 accepted, 0 rejected, input p99 495.0763619999998 ms"]
ℹ ["big-battle","scripted",true,null,"worker report p99 34.3758940000007 ms, hand-off max 20.911394000002474 ms, auditor clock p99 30.31004799999937 ms, hand-off max 22.977655999999115 ms, 9500 sent, 9500 accepted, 0 rejected, input p99 104.02464399999917 ms"]
ℹ ["big-battle","bots",true,null,"worker report p99 27.550210000001243 ms, hand-off max 24.38244499999928 ms, auditor clock p99 28.162552999998297 ms, hand-off max 25.597913999998127 ms, 9500 sent, 9500 accepted, 0 rejected, input p99 77.11039999999775 ms"]
ℹ ["one-target","static",true,null,"worker report p99 50.19324499999493 ms, hand-off max 25.735486999998102 ms, auditor clock p99 51.006554999999935 ms, hand-off max 26.325916000001598 ms, 9500 sent, 9500 accepted, 0 rejected, input p99 111.14204899999459 ms"]
ℹ ["one-target","scripted",false,null,"worker report p99 64.65675899999769 ms, hand-off max 19.20187799999985 ms, auditor clock p99 66.91341400000238 ms, hand-off max 20.788259000000835 ms, 9500 sent, 9500 accepted, 0 rejected, input p99 181.6503190000003 ms"]
ℹ ["one-target","bots",false,null,"worker report p99 49.978516000002855 ms, hand-off max 17.091930999995384 ms, auditor clock p99 48.34099199999764 ms, hand-off max 28.399108999998134 ms, 9500 sent, 9500 accepted, 0 rejected, input p99 181.3397000000041 ms"]
✖ failing tests:
AssertionError [ERR_ASSERTION]: big-battle static worker report p99 97.70449899999949 ms, hand-off max 84.22122800000034 ms, auditor clock p99 113.08671900000081 ms, hand-off max 86.97571200000039 ms, 9500 sent, 9500 accepted, 0 rejected, input p99 495.0763619999998 ms
```

**b83step43**

```text
✖ 83.1 big-battle and one-target, all modes at 100 players (62068.30736ms)
ℹ ["big-battle","static",true,null,"worker report p99 28.821226000000024 ms, hand-off max 28.591162000000622 ms, auditor clock p99 36.92243700000017 ms, hand-off max 28.31738899999982 ms, 9500 sent, 9500 accepted, 0 rejected, input p99 98.11945900000046 ms"]
ℹ ["big-battle","scripted",true,null,"worker report p99 38.98879699999998 ms, hand-off max 31.001075000000128 ms, auditor clock p99 37.62758000000031 ms, hand-off max 32.42695000000094 ms, 9500 sent, 9500 accepted, 0 rejected, input p99 87.1308570000001 ms"]
ℹ ["big-battle","bots",true,null,"worker report p99 41.738336999998864 ms, hand-off max 20.491462999998475 ms, auditor clock p99 43.77512499999648 ms, hand-off max 21.251659000001382 ms, 9500 sent, 9500 accepted, 0 rejected, input p99 78.83805799999755 ms"]
ℹ ["one-target","static",true,null,"worker report p99 26.75112600000284 ms, hand-off max 26.74221299999772 ms, auditor clock p99 28.406184999999823 ms, hand-off max 28.406184999999823 ms, 9500 sent, 9500 accepted, 0 rejected, input p99 79.48253000000113 ms"]
ℹ ["one-target","scripted",true,null,"worker report p99 50.107683000002 ms, hand-off max 57.0034450000021 ms, auditor clock p99 55.44046099999832 ms, hand-off max 56.83050299999741 ms, 9500 sent, 9500 accepted, 0 rejected, input p99 106.37811800000054 ms"]
ℹ ["one-target","bots",false,null,"worker report p99 77.63035800000216 ms, hand-off max 24.06846499999665 ms, auditor clock p99 81.44712399999844 ms, hand-off max 26.93653600000107 ms, 9500 sent, 9500 accepted, 0 rejected, input p99 758.5073540000012 ms"]
✖ failing tests:
AssertionError [ERR_ASSERTION]: one-target bots worker report p99 77.63035800000216 ms, hand-off max 24.06846499999665 ms, auditor clock p99 81.44712399999844 ms, hand-off max 26.93653600000107 ms, 9500 sent, 9500 accepted, 0 rejected, input p99 758.5073540000012 ms
```

**b83all**

```text
HAND-OFF HARNESS  scenario move-old-owner-dies  (4 workers, 24 slots, 6 shards, tick 30 ms, 108 ticks, 3870 ms wall)
FAIL #5 evidence: no slot of a crashed worker was seen simulated again
HAND-OFF HARNESS  scenario move-new-owner-dies  (4 workers, 24 slots, 6 shards, tick 30 ms, 108 ticks, 3784 ms wall)
FAIL #8 evidence: only 0 hits on a slot that changed hands within the hand-off window (test.minHitsAcross 1)
OVERALL: FAIL (2 of 18 scenarios)
```

**b83ladder1**

```text
100 static #7 worker report p99 70.37302799998724 ms, hand-off max 48.80859900001087 ms, auditor clock p99 71.34883000000264 ms, hand-off max 49.43396300000313 ms, 9500 sent, 9500 accepted, 0 rejected, input p99 323.4866000000038 ms per-worker p99 <= 75 ms, hand-off max <= 112.5 ms, sent = accepted + rejected, input p99 <= 150 ms
input path p99 323.4866000000038 ms > 150 ms
100 scripted #7 worker report p99 37.71051800000714 ms, hand-off max 72.18736599999829 ms, auditor clock p99 49.09052399999928 ms, hand-off max 83.08580000000075 ms, 9500 sent, 9500 accepted, 0 rejected, input p99 352.5741500000004 ms per-worker p99 <= 75 ms, hand-off max <= 112.5 ms, sent = accepted + rejected, input p99 <= 150 ms
input path p99 352.5741500000004 ms > 150 ms
100 bots #7 worker report p99 49.20776299999852 ms, hand-off max 30.741147000007913 ms, auditor clock p99 65.35244200000307 ms, hand-off max 30.959866000004695 ms, 9500 sent, 9500 accepted, 0 rejected, input p99 459.01175499999954 ms per-worker p99 <= 75 ms, hand-off max <= 112.5 ms, sent = accepted + rejected, input p99 <= 150 ms
input path p99 459.01175499999954 ms > 150 ms
100	static	FAIL	200	7
100	scripted	FAIL	200	7
100	bots	FAIL	200	7
```

**b83battle1**

```text
big-battle 100 static FAIL  #7 worker report p99 75.4002959999998 ms, hand-off max 15.797225999999682 ms, auditor clock p99 48.186484999999266 ms, hand-off max 17.79525999999987 ms, 9500 sent, 9500 accepted, 0 rejected, input p99 87.23243300000013 ms
one-target 100 scripted FAIL  #7 worker report p99 59.01094400000147 ms, hand-off max 40.609103000002506 ms, auditor clock p99 63.449085000000196 ms, hand-off max 44.204782000000705 ms, 9500 sent, 9500 accepted, 0 rejected, input p99 190.86509300000034 ms
```

**b83caps1**

```text
slots-per-move 100 scripted FAIL TypeError: move?.unsubscribe is not a function
```

**b83caps2**

```text
slots-per-move 100 scripted FAIL  #7 worker report p99 103.35331299999962 ms, hand-off max 94.56953199999953 ms, auditor clock p99 106.78708899999765 ms, hand-off max 101.2200840000005 ms, 9500 sent, 9500 accepted, 0 rejected, input p99 104.21807799999988 ms
```

### Step 4 comparisons

**b83step41**

```text
✖ 83.1 big-battle and one-target, all modes at 100 players (61059.727563ms)
✔ 83.2 each check has a recorded negative control and the new break tests detect their faults (10582.754844ms)
✔ 83.3 recovery store costs at 25 and 100 players (40111.309171ms)
✔ 83.4 gated death, actual expected member and lease transfer with six worker ticks (3789.932746ms)
✔ 83.5 fast ramp anticipates saturation, slow ramp crosses share, idle drains (20032.362949ms)
✔ 83.6 pinned default ladder, reactive startup and an unpinned comparison (128356.450688ms)
ℹ unpinned {"pass":false,"timing":"worker report p99 54.07509799997206 ms, hand-off max 23.064839999977266 ms, auditor clock p99 52.463591000007 ms, hand-off max 24.21023399999831 ms, 9500 sent, 9500 accepted, 0 rejected, input p99 239.25161999999546 ms"}
100	static	PASS	200	-
100	scripted	PASS	200	-
100	bots	PASS	200	-
✔ 83.7 step 4 report tables reproduce the saved JSON lines (1.37403ms)
✔ 83.8 restart prints estimate and owner command, and is refused (109.577101ms)
```

**b83step42**

```text
✖ 83.1 big-battle and one-target, all modes at 100 players (62692.537283ms)
✔ 83.2 each check has a recorded negative control and the new break tests detect their faults (10512.152295ms)
✔ 83.3 recovery store costs at 25 and 100 players (39731.291978ms)
✔ 83.4 gated death, actual expected member and lease transfer with six worker ticks (3767.855121ms)
✔ 83.5 fast ramp anticipates saturation, slow ramp crosses share, idle drains (20163.222935ms)
✔ 83.6 pinned default ladder, reactive startup and an unpinned comparison (126918.066239ms)
ℹ unpinned {"pass":true,"timing":"worker report p99 40.500926000007894 ms, hand-off max 29.473136999993585 ms, auditor clock p99 60.258096000005025 ms, hand-off max 31.816740000009304 ms, 9500 sent, 9500 accepted, 0 rejected, input p99 99.05598199999076 ms"}
100	static	PASS	200	-
100	scripted	PASS	200	-
100	bots	PASS	200	-
✔ 83.7 step 4 report tables reproduce the saved JSON lines (1.210116ms)
✔ 83.8 restart prints estimate and owner command, and is refused (101.396041ms)
```

**b83step43**

```text
✖ 83.1 big-battle and one-target, all modes at 100 players (62068.30736ms)
✔ 83.2 each check has a recorded negative control and the new break tests detect their faults (10729.353182ms)
✔ 83.3 recovery store costs at 25 and 100 players (40622.397802ms)
✔ 83.4 gated death, actual expected member and lease transfer with six worker ticks (3755.83241ms)
✔ 83.5 fast ramp anticipates saturation, slow ramp crosses share, idle drains (21178.960962ms)
✔ 83.6 pinned default ladder, reactive startup and an unpinned comparison (129406.183181ms)
ℹ unpinned {"pass":true,"timing":"worker report p99 45.351121999992756 ms, hand-off max 41.661404999991646 ms, auditor clock p99 62.76226499999757 ms, hand-off max 45.77679599999101 ms, 9500 sent, 9500 accepted, 0 rejected, input p99 103.38858100000652 ms"}
100	static	PASS	200	-
100	scripted	PASS	200	-
100	bots	PASS	200	-
✔ 83.7 step 4 report tables reproduce the saved JSON lines (4.329315ms)
✔ 83.8 restart prints estimate and owner command, and is refused (128.822365ms)
```

The standalone ladder also failed offline verification on rows 10–12 (exit 1). Each 100-player run accepted 9,500 inputs without a rejection. The slowest gateway-to-validator p99 was 412.204 ms. Check 7 kept its original budget. The earlier report parser treated p99 column headings as data. The test now identifies a header by the separator below it.

## 5. Measurement results

See [the step 4 report](STEP4_REPORT_2026-12-12.md) for saved JSON lines, per-mode counts and thresholds. Each command uses real gateway inputs. A result can have usable timing samples and still fail another check.



A tick is one simulation update. A handoff transfers work between workers. The 99th percentile, or p99, is the time at or below which 99% of observations fell. Times below are milliseconds. A worker has 75 ms at p99 and a handoff has 112.5 ms at most. Input p99 must stay within 150 ms. “Observed” is the independent clock from tick arrival to acknowledgement. “Worker” is the slowest worker’s own p99. Both count. The input column includes waiting and commands replaced before use.

**9 of 12 ladder runs and 4 of 6 battle runs passed.** Each row includes only the checks that apply to that scenario. The ladder varied player count. Big battle put everyone together. One target directed all ships at a single defender.

| Run | Players | Pilots | Result | Worker | Observed | Handoff | Input | Accepted | Rejected |
|---|---|---|---|---|---|---|---|---|---|
| ladder | 5 | static | Pass | 21.617 | 22.098 | 9.487 | 82.459 | 475 | 0 |
| ladder | 5 | scripted | Pass | 19.132 | 74.125 | 8.221 | 91.003 | 475 | 0 |
| ladder | 5 | bots | Pass | 12.961 | 15.151 | 13.073 | 77.007 | 475 | 0 |
| ladder | 25 | static | Pass | 33.808 | 34.897 | 13.575 | 77.095 | 2375 | 0 |
| ladder | 25 | scripted | Pass | 25.93 | 31.182 | 13.715 | 76.798 | 2375 | 0 |
| ladder | 25 | bots | Pass | 17.441 | 20.596 | 12.757 | 77.61 | 2375 | 0 |
| ladder | 50 | static | Pass | 40.48 | 40.345 | 25.098 | 78.216 | 4750 | 0 |
| ladder | 50 | scripted | Pass | 36.409 | 36.899 | 25.906 | 78.197 | 4750 | 0 |
| ladder | 50 | bots | Pass | 30.918 | 32.302 | 34.139 | 77.456 | 4750 | 0 |
| ladder | 100 | static | Fail 7 | 70.373 | 71.349 | 49.434 | 323.487 | 9500 | 0 |
| ladder | 100 | scripted | Fail 7 | 37.711 | 49.091 | 83.086 | 352.574 | 9500 | 0 |
| ladder | 100 | bots | Fail 7 | 49.208 | 65.352 | 30.96 | 459.012 | 9500 | 0 |
| big-battle | 100 | static | Fail 7 | 75.4 | 48.186 | 17.795 | 87.232 | 9500 | 0 |
| big-battle | 100 | scripted | Pass | 27.989 | 31.73 | 16.3 | 76.568 | 9500 | 0 |
| big-battle | 100 | bots | Pass | 40.511 | 45.143 | 24.583 | 76.553 | 9500 | 0 |
| one-target | 100 | static | Pass | 57.908 | 59.439 | 57.115 | 80.811 | 9500 | 0 |
| one-target | 100 | scripted | Fail 7 | 59.011 | 63.449 | 44.205 | 190.865 | 9500 | 0 |
| one-target | 100 | bots | Pass | 44.506 | 56.885 | 15.171 | 120.601 | 9500 | 0 |

### Where the time went

At 100 players, the longest stage in the bot run was between the gateway and validator. Pending includes raw commands delivered but still waiting for confirmation. Stage percentiles can come from different inputs, so adding them does not give the overall percentile.

| Pilots | Timed | Replaced | Gateway to validator p99 | Validator to worker p99 | Peak pending |
|---|---|---|---|---|---|
| static | 9200 | 881 | 273.555 | 77.275 | 201 |
| scripted | 9200 | 898 | 308.295 | 77.08 | 383 |
| bots | 9200 | 888 | 412.204 | 81.606 | 543 |


### Recovery and moves


Waiting means the worker confirms storage before acknowledging the tick. The faster of two individual runs is insufficient reason to change the recovery guarantee. The p99 below uses the worse of the two clocks.

| Players | Wait | Worker p99 | Handoff max | Overall |
|---|---|---|---|---|
| 25 | Yes | 28.92 | 11.96 | Pass |
| 25 | No | 13.424 | 8.39 | Pass |
| 100 | Yes | 34.109 | 19.352 | Pass |
| 100 | No | 21.289 | 20.844 | Pass |

### Moving groups of slots

A slot is a group of ships assigned together. The coordinator drained a worker using one slot per shard, the unit that moves together. A safe result needs the intended batch size, a passing handoff time and a passing run.

| Requested cap | Moved | Batches | Full test | Handoff max | Within handoff limit | Overall |
|---|---|---|---|---|---|---|
| 1 | 64 | 64 | True | 67.542 | True | Pass |
| 4 | 64 | 16 | True | 101.22 | True | Fail |
| 16 | 64 | 4 | True | 35.428 | True | Pass |
| 64 | 64 | 1 | True | 53.185 | True | Pass |

Largest demonstrated safe batch in these runs — 64.

### Messages and storage

The leader accepts writes. Lag is the age of data a replica has yet to copy. The single server had no replicas, so zero lag does not test real replication. A lag over 75 ms would trigger a review of splitting a stream. A write acknowledgement measures a separate round trip. Unknown means no measurement was available.

| Stream | Writes/s | Peak writes/s | Write p99 ms | Replica lag ms | Review split |
|---|---|---|---|---|---|
| raw_inputs | 922.257 | 1388.996 | 26.565 | 0 | False |
| inputs_oneoff | 19.416 | 57.642 | 4.692 | 0 | False |
| combat_recovery | 63.49 | 81.548 | 29.953 | 0 | False |
| changes | 29.124 | 209.723 | 1.404 | 0 | False |
| inputs | 873.247 | 1363.618 | 3.168 | 0 | False |
| shardmap | 0.388 | 2.032 | 2.406 | 0 | False |


## 6. Growth and retirement


Each service starts with two copies. “Share” means the fraction of estimated input capacity in use. A service can grow at 80% or earlier if a new copy would take longer to start than the remaining time to fill. It must reach 40% first. The normal idle wait is 60 seconds, longer than these short battles. The first series below is the default scripted run. The other two series deliberately accelerate the startup allowance and idle window to exercise both decisions. They use 100 connected pilots and reduce active pilots to zero. They are test conditions, not recommendations for a production server.

| Series | Tick | Service | Copies | Share % | Seconds to full | Lead seconds | Reason |
|---|---|---|---|---|---|---|---|
| Default | 19 | validator | 2 → 3 | 154.658 | 0 | 0.401 | share |
| Default | 19 | gateway | 2 → 3 | 92.795 | 0.076 | 0.018 | share |
| Default | 45 | validator | 3 → 4 | 101.302 | 0 | 0.401 | share |
| Fast | 18 | validator | 2 → 3 | 62.251 | 0.214 | 166.338 | time-to-full |
| Fast | 18 | gateway | 2 → 3 | 62.251 | 0.214 | 9.181 | time-to-full |
| Fast | 84 | gateway | 3 → 2 | 0 | infinite | 9.181 | down |
| Fast | 86 | validator | 3 → 2 | 0 | infinite | 166.338 | down |
| Slow | 38 | validator | 2 → 3 | 82.023 | 0.521 | 0.001 | share |
| Slow | 38 | gateway | 2 → 3 | 82.023 | 0.521 | 0.0 | share |
| Slow | 84 | validator | 3 → 2 | 0 | infinite | 0.001 | down |
| Slow | 84 | gateway | 3 → 2 | 0 | infinite | 0.0 | down |


## 7. Limits and open items

- This host exposes nine logical CPUs. A pinned thread has an affinity mask and can still share time with other tasks. The four ladder workers and validator threads are independently placed. Gateways, coordinator, admission, conductor and harness observers still share the parent event loop. Legacy fault scenarios use in-process workers. Linux is the verified platform.
- A preliminary 100-player static probe verified eight distinct thread masks (workers on 8, 7, 6, 5 and validators on 4, 3, 2, 1). With pinning disabled the five-player probe reported zero of six pinned. A separate probe with no taskset on PATH printed one warning and ran unpinned. Both exited 0. These pre-integration checks tested affinity in isolation.
- Automatic runs use the 18 original scenarios. The six player experiments have their own cost checks. The private restart path is untested beyond refusal, as required. No restart, owner override, production capacity claim, or change to the stream partition count.
- The initial capacity rates remain provisional. A default pair of gateways can refuse clients before demand sampling if both are already full at admission. The 1,000-player step needs a deployment and admission review. Only the requested smaller steps were run.
- One JetStream leader with no replicas cannot establish replication delay under real deployment. No rolling node failure was simulated here. The owner should repeat the storage comparison and check the maximum move size against production data.
- The transport from this workspace could fetch Git over HTTPS. The direct push failed with `could not read Username for 'https://github.com'`. The authenticated GitHub connection published exact matching trees to claude/build-83 using the expected previous revision, without force. No pull request or merge.

## 8. Settings

The new scaling settings have live scope. The test settings have test scope. `scale.leadSeconds` is derived from measured startup and the safety factor. It is not an independent override.

| Name | Default |
|---|---|
| scale.rateWindowSec | 5 |
| scale.minShare / scale.maxShare | 0.4 / 0.8 |
| scale.startGuessSec / scale.safetyFactor | 1 / 2 |
| scale.downShare / scale.downSeconds | 0.4 / 60 |
| scale.maxCopies | 16 |
| test.cpuPinning / test.preStartCopies / test.scalingEnabled | 1 / 0 / 1 |
| test.scaleSampleTicks / test.traceAllBelowPlayers | 13 / 1000 |
| test.maxRejectShare / test.rejectReasons | 0 / 3 |
| test.streamLagLimitMs | 75 |
| test.oneTarget / test.battlePlayers | 0 / 100 |
| test.storeSteps / test.moveCaps | [25, 100] / [1, 4, 16, 64] |
| test.natsBin / test.restartPort | nats-server / 44222 |
| test.percentScale | Removed, previously 100. Percent conversion is constant. |

No renames. The live validator fetch default remains 64 and the ladder retains its test batch of 8.

## 9. [OURS - gap-fill] Implementation choices

- Keep build 82 ordering of allowed CPUs. Warn once per process and retain each fallback reason. Report requested, pinned, total and complete status.
- Count offered commands for both service types. Use per-copy sends and completed decisions to determine whether all copies are idle.
- Compare adjacent rolling windows on a monotonic clock. Use a partial initial history and a zero baseline. Track sustained demand each tick and change placement only on sample ticks.
- Start with the configured floor at setup. Shrink no lower than one. Honor the coordinator’s selected retiring copy. Reconnect clients to the least occupied available gateway before closing the original connection. Defer draining if clients cannot fit.
- Use accelerated idle and lead settings for the two ramp tests. No default threshold is adjusted to pass a test.
- Keep service construction in world helpers. Walk literal client dependencies, forbid dynamic imports and explicitly allow only named lifecycle helpers. Check a temporary indirect import outside the repository.
- Normalize time-based client sequence origins per player before comparing accepted runs. Compare payloads and relative sequence numbers. Capture that payload only during replay testing.
- Stagger first one-off commands over the available slack. Subsequent commands preserve the period and count for every pilot.
- Use first application, the next successful level write acknowledgement or observed stale decision as the end of a control’s wait. Keep joins and rejects in accounting. They have no worker input application.
- Compare both clocks at both limits and report the worse p99 for measurements. Only the fault hook falsifies a reported duration.
- Treat a recorded departure before landing as a miss. Report absent roster evidence in all other cases.
- The membership subscription does no placement. The harness uses six ticks for worker death and the existing three-tick crash setting for gated copies, with an eight-tick negative control. The conductor otherwise defaults to the shared dead rule. This is a harness-specific distinction, not evidence of a two-tick stretch when every role waits six ticks.
- Aim at the first ship in the lowest occupied slot from the prior slice, including the target’s own shots. Count actual shooters and target IDs from checked hits.
- Separate the bounded automatic suite from multi-run experiments and owner-only restart. The private restart command creates its own directory, child and loopback port. The runner requests a restart midway via a lifecycle message.
- Compare scripted players for storage and move experiments. Use one slot per shard with enough shards to fill the largest requested drain cap. Count batches from the coordinator’s actual map versions. Report no safe value unless both the workload and timing checks succeed.
- Report the oldest missing replica message age and a separate producer write acknowledgement time. A missing retained message makes lag unknown. Recovery can have outstanding acknowledgements at teardown when asynchronous.
- Keep compact saved JSON lines with the owner report so test 83.7 can reproduce table rows without adding an unlisted data file. The separate suites exercise all negative controls. Test 83.2 checks their saved coverage and reruns the new cases.

## 10. Published revision

The tested source and owner report are at `bc1986e422ae3921baa40a39f0fc7722b4c3943e`. The final report-only commit is its child. Git computes the commit ID from the report contents. To resolve the final ID, fetch the branch and run `git log -1 --format=%H origin/claude/build-83 -- docs/BUILD_83_BUILDER_REPORT.md`. The handoff message provides that ID.
