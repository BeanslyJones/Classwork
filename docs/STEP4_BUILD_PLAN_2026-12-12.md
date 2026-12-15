# Step 4 build plan: the hand-off harness and the lower scale ladder (2026-12-12)

Source: `docs/BUILD_ORDER_2026-12-11.md` step 4, `docs/HANDOFF_DESIGN_BRIEF.md` section 10 (10.1 what it simulates, 10.2 the ladder, 10.3 what it measures, 10.4 the eleven PASS/FAIL checks), register PRC-014 (owner: "Start step 4", 2026-12-12). The harness is a test tool. It is not the game, it never ships, and it changes no game code, no conductor, no worker.

Rules for every build: frozen core rules (`CORE_RULES.md`); every number is a setting (CR-14); anything not from MassDrift is labelled `[OURS - gap-fill]`; one rules check per build (`docs/compliance/BUILD_<n>.md`); the owner runs anything expected to take over 5 minutes (`test.ownerApprovalOverMin`); one build at a time, each committed and pushed before the next. Code lives in `mini_mmo/Amann_Mini_MMO_V1/prototypes/harness/`, using the step 3 spine on real NATS with JetStream.

| Build | What it adds | PASS/FAIL checks (HB 10.4) | Depends on |
| :--- | :--- | :--- | :--- |
| 80 (4A) | Virtual workers (the real two-step tick, stub ships, slices, ack, recovery stream, inputs store, change packets) wired to the step 3 conductor, coordinator and maps; the auditor (test-only; checks slot owners, ship count, packets and inputs per tick); a runner that prints a PASS/FAIL report; planned moves (balance, drain, move-back). | 1 planned move within one tick boundary, 2 no slot owned twice, 3 no ship lost, 4 no input or packet lost, 6 bytes per hand-off | step 3 |
| 81 (4B) | Fault injector: per-subject delay, jitter and loss, slow workers, worker kills (before apply, mid-calculate, after publish before ack, after ack), conductor and coordinator kills, gated copy kill, NATS restart, orphaned shard, death of old or new owner mid-move. Hit claims and zombie fencing. | 5 crash takeover, 8 claims survive, 9 zombie fenced, 10 nothing lasting from an unconfirmed tick, 11 gated copy loss | 80 |
| 82 (4C) | Virtual players that connect like real players (PRC-015): through the real gateway copies and the real admission service of build 78, then the raw-inputs stream and the real validators, in three modes (static, scripted, simple bots); the load profile (`test.shipsPerPlayer`, `test.shotsPerSecond`, `test.pctInOneArea`, `test.crossShardFirePct`); the ladder steps 5, 25, 50, 100, 250, 500, 1,000 (`test.playerSteps`); per-stream leader write rate and lag, per-copy ingest, tick time split into normal and hand-off work. | 7 tick time under budget at every step | 81 |
| 83 (4D) | The big battle (everyone in one place, and everyone at one target), the final report for the owner, and the measurements that settle the open settings: `recovery.ackAfterStore` cost, `handoff.maxSlotsPerTick`, any `*.partitions` above 1. | all eleven together | 82 |

The 4,000 and 12,000 steps in HB 10.2 are step 10 work (see build order), not here. Runs over 5 minutes are run by the owner; the harness prints the exact command and the expected time.

## Done when
All eleven checks have a test that fails when its rule is broken (each proven by breaking the rule on purpose once) and passes on the step 3 spine, and the ladder runs 5 to 1,000 players in all three modes with a report the owner can read.
