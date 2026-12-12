# Amann Assault • Step 4 test results

**Use these runs to find bottlenecks.** This is one Linux machine running a private message server. It cannot establish the number of players a production server will support. The larger capacity study belongs to step 10.

## What the rig checks

1. A planned handoff leaves no gap between owners.
2. Two workers never simulate the same slot at once.
3. Every admitted ship is present until it leaves.
4. Commands and changes are neither lost nor applied twice.
5. Another worker takes over quickly after a crash.
6. A transferred slot fits the recovery data budget.
7. Worker speed, handoff time, input delay and accounting meet their limits.
8. The defending ship takes each valid hit once. Missing evidence is flagged.
9. A worker that lost authority cannot change the world.
10. Lasting effects wait until the simulation confirms the tick.
11. The clock waits for live collision and visibility services. A surviving copy takes the lost copy’s work.

## What passed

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

## Where the time went

At 100 players, the longest stage in the bot run was between the gateway and validator. Pending includes raw commands delivered but still waiting for confirmation. Stage percentiles can come from different inputs, so adding them does not give the overall percentile.

| Pilots | Timed | Replaced | Gateway to validator p99 | Validator to worker p99 | Peak pending |
|---|---|---|---|---|---|
| static | 9200 | 881 | 273.555 | 77.275 | 201 |
| scripted | 9200 | 898 | 308.295 | 77.08 | 383 |
| bots | 9200 | 888 | 412.204 | 81.606 | 543 |

## Adding and retiring copies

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

## Cost of waiting for recovery data

Waiting means the worker confirms storage before acknowledging the tick. The faster of two individual runs is insufficient reason to change the recovery guarantee. The p99 below uses the worse of the two clocks.

| Players | Wait | Worker p99 | Handoff max | Overall |
|---|---|---|---|---|
| 25 | Yes | 28.92 | 11.96 | Pass |
| 25 | No | 13.424 | 8.39 | Pass |
| 100 | Yes | 34.109 | 19.352 | Pass |
| 100 | No | 21.289 | 20.844 | Pass |

## Moving groups of slots

A slot is a group of ships assigned together. The coordinator drained a worker using one slot per shard, the unit that moves together. A safe result needs the intended batch size, a passing handoff time and a passing run.

| Requested cap | Moved | Batches | Full test | Handoff max | Within handoff limit | Overall |
|---|---|---|---|---|---|---|
| 1 | 64 | 64 | True | 67.542 | True | Pass |
| 4 | 64 | 16 | True | 101.22 | True | Fail |
| 16 | 64 | 4 | True | 35.428 | True | Pass |
| 64 | 64 | 1 | True | 53.185 | True | Pass |

Largest demonstrated safe batch in these runs — 64.

## Messages and storage

The leader accepts writes. Lag is the age of data a replica has yet to copy. The single server had no replicas, so zero lag does not test real replication. A lag over 75 ms would trigger a review of splitting a stream. A write acknowledgement measures a separate round trip. Unknown means no measurement was available.

| Stream | Writes/s | Peak writes/s | Write p99 ms | Replica lag ms | Review split |
|---|---|---|---|---|---|
| raw_inputs | 922.257 | 1388.996 | 26.565 | 0 | False |
| inputs_oneoff | 19.416 | 57.642 | 4.692 | 0 | False |
| combat_recovery | 63.49 | 81.548 | 29.953 | 0 | False |
| changes | 29.124 | 209.723 | 1.404 | 0 | False |
| inputs | 873.247 | 1363.618 | 3.168 | 0 | False |
| shardmap | 0.388 | 2.032 | 2.406 | 0 | False |

## Next decision

Repeat the slow rows on the target hardware. Keep the current budgets until the cause is measured. The NATS restart experiment remains owner-only. The restart itself was not run.

<details>
<summary>Saved run records and deliberate failures</summary>

These JSON lines are the saved data behind the tables. The break cases intentionally cause violations. The builder report lists the commands and repeat results.

```jsonl
{"source":"negative80","check":1,"scenario":"drain","violation":"slot 0 is not in w4's slice at T=39"}
{"source":"negative80","check":3,"scenario":"drain","violation":"ship s1 (slot 0) is in no slice"}
{"source":"negative80","check":4,"scenario":"drain","violation":"change packet ammo.61 (slot 14) never applied"}
{"source":"negative80","check":1,"scenario":"drain","violation":"slot 0 is not in w4's slice at T=39"}
{"source":"negative80","check":3,"scenario":"drain","violation":"ship s1 (slot 0) is in no slice"}
{"source":"negative80","check":1,"scenario":"drain","violation":"slot 0 is still in w1's slice at T=39"}
{"source":"negative80","check":2,"scenario":"drain","violation":"slot 0 is in the slices of w1 and w4"}
{"source":"negative80","check":3,"scenario":"drain","violation":"ship s1 is in two slots/slices (w1 and w4)"}
{"source":"negative80","check":4,"scenario":"drain","violation":"change packet ammo.61 applied 2 times (ticks 39, 39)"}
{"source":"negative80","check":8,"scenario":"drain","violation":"ship s25 expected shot p.s1.29 once at tick 39 on w4, saw 2 applications at w1/39, w4/39"}
{"source":"negative80","check":3,"scenario":"drain","violation":"ship s1 (slot 0) is in no slice"}
{"source":"negative80","check":8,"scenario":"drain","violation":"ship s1 expected shot p.s25.30 once at tick 39 on w4, saw 0 applications"}
{"source":"negative80","check":4,"scenario":"steady","violation":"level input seq 1 of ship s32 not applied by tick 15 (applied 0)"}
{"source":"negative80","check":4,"scenario":"steady","violation":"change packet add.s9 applied 2 times (ticks 9, 9)"}
{"source":"negative80","check":4,"scenario":"steady","violation":"one-off oo.p12.3 (slot 8) never applied"}
{"source":"negative80","check":6,"scenario":"moveback","violation":"slot 5 moved 72439 bytes (limit 65536)"}
{"source":"negative80","check":4,"scenario":"steady","violation":"change packet ammo.48 (slot 10) never applied"}
{"source":"negative80","check":4,"scenario":"drain","violation":"change packet ammo.56 applied 2 times (ticks 33, 39)"}
{"source":"negative81","check":3,"scenario":"kill-before-apply","violation":"ship s17 (slot 16) is in no slice"}
{"source":"negative81","check":5,"scenario":"kill-before-apply","violation":"slot 4 of w2 resumed on w3 at tick 39, 8 ticks after detection at tick 31 (limit 2)"}
{"source":"negative81","check":3,"scenario":"kill-before-apply","violation":"ship s29 (slot 4) is in no slice"}
{"source":"negative81","check":4,"scenario":"kill-before-apply","violation":"change packet add.s40 (slot 4) never applied"}
{"source":"negative81","check":5,"scenario":"kill-before-apply","violation":"slot 4 of w2 was never simulated again after the takeover by w3 (detected at tick 31)"}
{"source":"negative81","check":8,"scenario":"kill-before-apply","violation":"ship s27 expected shot p.s37.16 once at tick 31 on w1, saw 0 applications"}
{"source":"negative81","check":8,"scenario":"kill-before-apply","violation":"ship s1 took 14 damage but only 7 was due from valid hits (shot p.s27.2)"}
{"source":"negative81","check":9,"scenario":"zombie","violation":"egress frame: egress#1 used w2's slice of tick 32 at tick 43, but w2 was fenced from tick 33 with lastGoodTick 31"}
{"source":"negative81","check":10,"scenario":"kill-after-publish","violation":"journal journal.join.s40 was committed for tick 31 by w2, which was fenced above its lastGoodTick, in a tick that was never good (not every gated ack for it was carried by the bus; the conductor's lastGoodTick jumped over it)"}
{"source":"negative81","check":10,"scenario":"kill-before-apply","violation":"journal journal.join.s13 for tick 9 was committed at tick 9 when lastGoodTick was 8"}
{"source":"negative81","check":8,"scenario":"kill-after-publish","violation":"ship s8 took 7 damage but only 0 was due from valid hits (shot )"}
{"source":"negative81","check":9,"scenario":"kill-after-publish","violation":"worker w1 report: used w2's slice of tick 31 at tick 32, but w2 was fenced from tick 32 with lastGoodTick 30"}
{"source":"negative81","check":11,"scenario":"gated-copy-kill","violation":"tick 32 lasted 7.9 ticks after v1 was killed: a stretch of 6.9 ticks (limit 2)"}
{"source":"negative81","check":6,"scenario":"drain","violation":"slot 2: w4 reported a 1163 byte section but the bus carried 1159 bytes (from w1 at tick 38)"}
{"source":"players1","check":7,"violation":"460 inputs never accepted"}
{"source":"players1","check":7,"violation":"worker w1 tick 11: worker report: worker w1 tick 11 took 122.81503599999996 ms; p99 122.81470799999806 ms > 75 ms"}
{"source":"players1","check":7,"violation":"auditor clock: worker w1 tick 9 took 123.62159300000349 ms; p99 121.72168200000306 ms > 75 ms"}
{"source":"players1","check":8,"violation":"ship s25 expected shot p.s1.1 once at tick 15 on w1, saw 0 applications"}
{"source":"players1","check":8,"violation":"ship s25 took 14 damage but only 7 was due from valid hits (shot p.s1.1)"}
{"source":"ladder","values":["ladder","5","static","Pass","21.617","22.098","9.487","82.459","475","0"],"observed":{"gatewayP99":16.371006000000307,"validatorP99":80.28226300000006,"pending":1,"players":5,"mode":"static","passed":true,"pinned":true,"preStart":false,"worker":21.616543000000092,"auditor":22.09774599999946,"handoff":9.487207999999555,"input":{"count":460,"p50":45.52091400000063,"p99":82.4589990000004,"max":126.46522900000036},"sent":475,"accepted":475,"rejects":0,"superseded":6,"targets":15,"shooters":15,"failed":[]}}
{"source":"ladder","values":["ladder","5","scripted","Pass","19.132","74.125","8.221","91.003","475","0"],"observed":{"gatewayP99":9.791504999999233,"validatorP99":83.44583300000158,"pending":1,"players":5,"mode":"scripted","passed":true,"pinned":true,"preStart":false,"worker":19.131607000001168,"auditor":74.12489099999948,"handoff":8.220973999999842,"input":{"count":460,"p50":45.8261330000023,"p99":91.00273000000016,"max":134.38167199999953},"sent":475,"accepted":475,"rejects":0,"superseded":3,"targets":15,"shooters":15,"failed":[]}}
{"source":"ladder","values":["ladder","5","bots","Pass","12.961","15.151","13.073","77.007","475","0"],"observed":{"gatewayP99":6.150526000001264,"validatorP99":75.6049430000021,"pending":1,"players":5,"mode":"bots","passed":true,"pinned":true,"preStart":false,"worker":12.961326000000554,"auditor":15.150559000001522,"handoff":13.072739999999612,"input":{"count":460,"p50":45.50675200000114,"p99":77.00720600000204,"max":79.29831700000068},"sent":475,"accepted":475,"rejects":0,"superseded":0,"targets":15,"shooters":15,"failed":[]}}
{"source":"ladder","values":["ladder","25","static","Pass","33.808","34.897","13.575","77.095","2375","0"],"observed":{"gatewayP99":12.40685300000041,"validatorP99":75.0774820000006,"pending":2,"players":25,"mode":"static","passed":true,"pinned":true,"preStart":false,"worker":33.80825499999992,"auditor":34.89658699999927,"handoff":13.57487100000435,"input":{"count":2300,"p50":40.716599999999744,"p99":77.09545799999978,"max":83.44213099999979},"sent":2375,"accepted":2375,"rejects":0,"superseded":24,"targets":75,"shooters":75,"failed":[]}}
{"source":"ladder","values":["ladder","25","scripted","Pass","25.93","31.182","13.715","76.798","2375","0"],"observed":{"gatewayP99":14.876604999997653,"validatorP99":74.89324799999304,"pending":2,"players":25,"mode":"scripted","passed":true,"pinned":true,"preStart":false,"worker":25.930081000005885,"auditor":31.182143000005453,"handoff":13.714632000002894,"input":{"count":2300,"p50":40.604763000003004,"p99":76.79751099999703,"max":93.98264100000233},"sent":2375,"accepted":2375,"rejects":0,"superseded":13,"targets":75,"shooters":75,"failed":[]}}
{"source":"ladder","values":["ladder","25","bots","Pass","17.441","20.596","12.757","77.61","2375","0"],"observed":{"gatewayP99":21.930175000001327,"validatorP99":75.15616800000134,"pending":2,"players":25,"mode":"bots","passed":true,"pinned":true,"preStart":false,"worker":17.44114399999671,"auditor":20.596197999999276,"handoff":12.757213999997475,"input":{"count":2300,"p50":40.52184999999736,"p99":77.60975999999937,"max":135.87433900000178},"sent":2375,"accepted":2375,"rejects":0,"superseded":43,"targets":75,"shooters":75,"failed":[]}}
{"source":"ladder","values":["ladder","50","static","Pass","40.48","40.345","25.098","78.216","4750","0"],"observed":{"gatewayP99":26.709911999991164,"validatorP99":75.05924800000503,"pending":8,"players":50,"mode":"static","passed":true,"pinned":true,"preStart":false,"worker":40.479669000000285,"auditor":40.3452660000039,"handoff":25.0976859999937,"input":{"count":4600,"p50":41.367521000000124,"p99":78.21640299999854,"max":90.88902299999609},"sent":4750,"accepted":4750,"rejects":0,"superseded":96,"targets":150,"shooters":150,"failed":[]}}
{"source":"ladder","values":["ladder","50","scripted","Pass","36.409","36.899","25.906","78.197","4750","0"],"observed":{"gatewayP99":23.027919999993173,"validatorP99":75.42690800000855,"pending":3,"players":50,"mode":"scripted","passed":true,"pinned":true,"preStart":false,"worker":36.40936399999191,"auditor":36.898775000008754,"handoff":25.906133000011323,"input":{"count":4600,"p50":40.79203199999756,"p99":78.19730899999558,"max":127.32962299999781},"sent":4750,"accepted":4750,"rejects":0,"superseded":109,"targets":150,"shooters":150,"failed":[]}}
{"source":"ladder","values":["ladder","50","bots","Pass","30.918","32.302","34.139","77.456","4750","0"],"observed":{"gatewayP99":14.601160999998683,"validatorP99":75.05413800000679,"pending":13,"players":50,"mode":"bots","passed":true,"pinned":true,"preStart":false,"worker":30.91795999999158,"auditor":32.30200300000433,"handoff":34.138569999995525,"input":{"count":4600,"p50":41.056767000001855,"p99":77.45564800000284,"max":84.64122799999313},"sent":4750,"accepted":4750,"rejects":0,"superseded":105,"targets":150,"shooters":150,"failed":[]}}
{"source":"ladder","values":["ladder","100","static","Fail 7","70.373","71.349","49.434","323.487","9500","0"],"observed":{"gatewayP99":273.5547349999979,"validatorP99":77.2747939999972,"pending":201,"players":100,"mode":"static","passed":false,"pinned":true,"preStart":false,"worker":70.37302799998724,"auditor":71.34883000000264,"handoff":49.43396300000313,"input":{"count":9200,"p50":62.70040899999731,"p99":323.4866000000038,"max":361.2903670000087},"sent":9500,"accepted":9500,"rejects":0,"superseded":881,"targets":300,"shooters":300,"failed":["7"]}}
{"source":"ladder","values":["ladder","100","scripted","Fail 7","37.711","49.091","83.086","352.574","9500","0"],"observed":{"gatewayP99":308.294590000005,"validatorP99":77.07954000000609,"pending":383,"players":100,"mode":"scripted","passed":false,"pinned":true,"preStart":false,"worker":37.71051800000714,"auditor":49.09052399999928,"handoff":83.08580000000075,"input":{"count":9200,"p50":84.43728800000099,"p99":352.5741500000004,"max":390.7543379999988},"sent":9500,"accepted":9500,"rejects":0,"superseded":898,"targets":300,"shooters":300,"failed":["7"]}}
{"source":"ladder","values":["ladder","100","bots","Fail 7","49.208","65.352","30.96","459.012","9500","0"],"observed":{"gatewayP99":412.2035990000004,"validatorP99":81.60573500000464,"pending":543,"players":100,"mode":"bots","passed":false,"pinned":true,"preStart":false,"worker":49.20776299999852,"auditor":65.35244200000307,"handoff":30.959866000004695,"input":{"count":9200,"p50":203.04963100000168,"p99":459.01175499999954,"max":479.4353620000038},"sent":9500,"accepted":9500,"rejects":0,"superseded":888,"targets":300,"shooters":300,"failed":["7"]}}
{"source":"big-battle","values":["big-battle","100","static","Fail 7","75.4","48.186","17.795","87.232","9500","0"],"observed":{"gatewayP99":35.95714300000009,"validatorP99":74.47562600000037,"pending":33,"players":100,"mode":"static","passed":false,"pinned":true,"preStart":false,"worker":75.4002959999998,"auditor":48.186484999999266,"handoff":17.79525999999987,"input":{"count":9200,"p50":42.00122599999986,"p99":87.23243300000013,"max":113.15632199999982},"sent":9500,"accepted":9500,"rejects":0,"superseded":417,"targets":300,"shooters":300,"failed":["7"]}}
{"source":"big-battle","values":["big-battle","100","scripted","Pass","27.989","31.73","16.3","76.568","9500","0"],"observed":{"gatewayP99":14.461789000000863,"validatorP99":74.13707900000009,"pending":42,"players":100,"mode":"scripted","passed":true,"pinned":true,"preStart":false,"worker":27.988600999999107,"auditor":31.729718999999022,"handoff":16.300216999999975,"input":{"count":9200,"p50":40.056454999999914,"p99":76.56761200000074,"max":95.09064799999942},"sent":9500,"accepted":9500,"rejects":0,"superseded":180,"targets":300,"shooters":300,"failed":[]}}
{"source":"big-battle","values":["big-battle","100","bots","Pass","40.511","45.143","24.583","76.553","9500","0"],"observed":{"gatewayP99":12.111408000000665,"validatorP99":74.36389000000054,"pending":5,"players":100,"mode":"bots","passed":true,"pinned":true,"preStart":false,"worker":40.511382000000594,"auditor":45.1432730000015,"handoff":24.58280200000081,"input":{"count":9200,"p50":40.146192000000156,"p99":76.5528000000013,"max":95.27309499999683},"sent":9500,"accepted":9500,"rejects":0,"superseded":155,"targets":300,"shooters":300,"failed":[]}}
{"source":"one-target","values":["one-target","100","static","Pass","57.908","59.439","57.115","80.811","9500","0"],"observed":{"gatewayP99":20.56586800000514,"validatorP99":76.20478699999512,"pending":16,"players":100,"mode":"static","passed":true,"pinned":true,"preStart":false,"worker":57.90788199999952,"auditor":59.43893299999763,"handoff":57.11548799999582,"input":{"count":9200,"p50":42.186077999998815,"p99":80.81128999999783,"max":118.50407899999846},"sent":9500,"accepted":9500,"rejects":0,"superseded":236,"targets":1,"shooters":300,"failed":[]}}
{"source":"one-target","values":["one-target","100","scripted","Fail 7","59.011","63.449","44.205","190.865","9500","0"],"observed":{"gatewayP99":141.91134199999942,"validatorP99":90.28271300000051,"pending":90,"players":100,"mode":"scripted","passed":false,"pinned":true,"preStart":false,"worker":59.01094400000147,"auditor":63.449085000000196,"handoff":44.204782000000705,"input":{"count":9200,"p50":56.02041800000006,"p99":190.86509300000034,"max":257.62767899999744},"sent":9500,"accepted":9500,"rejects":0,"superseded":871,"targets":1,"shooters":300,"failed":["7"]}}
{"source":"one-target","values":["one-target","100","bots","Pass","44.506","56.885","15.171","120.601","9500","0"],"observed":{"gatewayP99":81.14289899999858,"validatorP99":78.56968000000052,"pending":71,"players":100,"mode":"bots","passed":true,"pinned":true,"preStart":false,"worker":44.50560399999813,"auditor":56.884870999994746,"handoff":15.171386000001803,"input":{"count":9200,"p50":50.68362999999954,"p99":120.60062400000606,"max":190.49081999999908},"sent":9500,"accepted":9500,"rejects":0,"superseded":798,"targets":1,"shooters":300,"failed":[]}}
{"source":"latency","values":["static","9200","881","273.555","77.275","201"],"observed":{"gatewayP99":273.5547349999979,"validatorP99":77.2747939999972,"pending":201,"players":100,"mode":"static","passed":false,"pinned":true,"preStart":false,"worker":70.37302799998724,"auditor":71.34883000000264,"handoff":49.43396300000313,"input":{"count":9200,"p50":62.70040899999731,"p99":323.4866000000038,"max":361.2903670000087},"sent":9500,"accepted":9500,"rejects":0,"superseded":881,"targets":300,"shooters":300,"failed":["7"]}}
{"source":"latency","values":["scripted","9200","898","308.295","77.08","383"],"observed":{"gatewayP99":308.294590000005,"validatorP99":77.07954000000609,"pending":383,"players":100,"mode":"scripted","passed":false,"pinned":true,"preStart":false,"worker":37.71051800000714,"auditor":49.09052399999928,"handoff":83.08580000000075,"input":{"count":9200,"p50":84.43728800000099,"p99":352.5741500000004,"max":390.7543379999988},"sent":9500,"accepted":9500,"rejects":0,"superseded":898,"targets":300,"shooters":300,"failed":["7"]}}
{"source":"latency","values":["bots","9200","888","412.204","81.606","543"],"observed":{"gatewayP99":412.2035990000004,"validatorP99":81.60573500000464,"pending":543,"players":100,"mode":"bots","passed":false,"pinned":true,"preStart":false,"worker":49.20776299999852,"auditor":65.35244200000307,"handoff":30.959866000004695,"input":{"count":9200,"p50":203.04963100000168,"p99":459.01175499999954,"max":479.4353620000038},"sent":9500,"accepted":9500,"rejects":0,"superseded":888,"targets":300,"shooters":300,"failed":["7"]}}
{"source":"scaling","values":["Default","19","validator","2 → 3","154.658","0","0.401","share"],"observed":{"type":"validator","service":"validator","tick":19,"reason":"share","from":2,"to":3,"rate":1391.924408108322,"fillRate":1428.8005589142351,"capacity":900,"loadShare":1.5465826756759133,"timeToFull":0,"startSeconds":0.20059998300000734,"leadSeconds":0.4011999660000147}}
{"source":"scaling","values":["Default","19","gateway","2 → 3","92.795","0.076","0.018","share"],"observed":{"type":"gateway","service":"gateway","tick":19,"reason":"share","from":2,"to":3,"rate":1391.924408108322,"fillRate":1428.8005589142351,"capacity":1500,"loadShare":0.927949605405548,"timeToFull":0.07564078220532477,"startSeconds":0.009239168999993125,"leadSeconds":0.01847833799998625}}
{"source":"scaling","values":["Default","45","validator","3 → 4","101.302","0","0.401","share"],"observed":{"type":"validator","service":"validator","tick":45,"reason":"share","from":3,"to":4,"rate":1367.5792350587217,"fillRate":467.5682410409496,"capacity":1350,"loadShare":1.013021655599053,"timeToFull":0,"startSeconds":0.20059998300000734,"leadSeconds":0.4011999660000147}}
{"source":"scaling","values":["Fast","18","validator","2 → 3","62.251","0.214","166.338","time-to-full"],"observed":{"type":"validator","service":"validator","tick":18,"reason":"time-to-full","from":2,"to":3,"rate":933.7627295328281,"fillRate":2651.0823906657665,"capacity":1500,"loadShare":0.6225084863552187,"timeToFull":0.21358720214084811,"startSeconds":0.166338031,"leadSeconds":166.338031}}
{"source":"scaling","values":["Fast","18","gateway","2 → 3","62.251","0.214","9.181","time-to-full"],"observed":{"type":"gateway","service":"gateway","tick":18,"reason":"time-to-full","from":2,"to":3,"rate":933.7627295328281,"fillRate":2651.0823906657665,"capacity":1500,"loadShare":0.6225084863552187,"timeToFull":0.21358720214084811,"startSeconds":0.00918121999999994,"leadSeconds":9.18121999999994}}
{"source":"scaling","values":["Fast","84","gateway","3 → 2","0","infinite","9.181","down"],"observed":{"type":"gateway","service":"gateway","tick":84,"reason":"down","from":3,"to":2,"rate":0,"fillRate":0,"capacity":2250,"loadShare":0,"timeToFull":"infinite","startSeconds":0.00918121999999994,"leadSeconds":9.18121999999994}}
{"source":"scaling","values":["Fast","86","validator","3 → 2","0","infinite","166.338","down"],"observed":{"type":"validator","service":"validator","tick":86,"reason":"down","from":3,"to":2,"rate":0,"fillRate":0,"capacity":2250,"loadShare":0,"timeToFull":"infinite","startSeconds":0.166338031,"leadSeconds":166.338031}}
{"source":"scaling","values":["Slow","38","validator","2 → 3","82.023","0.521","0.001","share"],"observed":{"type":"validator","service":"validator","tick":38,"reason":"share","from":2,"to":3,"rate":1230.3486919589427,"fillRate":517.5768983001258,"capacity":1500,"loadShare":0.8202324613059618,"timeToFull":0.5209879129587723,"startSeconds":0.14896997700000064,"leadSeconds":0.0014896997700000064}}
{"source":"scaling","values":["Slow","38","gateway","2 → 3","82.023","0.521","0.0","share"],"observed":{"type":"gateway","service":"gateway","tick":38,"reason":"share","from":2,"to":3,"rate":1230.3486919589427,"fillRate":517.5768983001258,"capacity":1500,"loadShare":0.8202324613059618,"timeToFull":0.5209879129587723,"startSeconds":0.00658813999999984,"leadSeconds":6.58813999999984e-05}}
{"source":"scaling","values":["Slow","84","validator","3 → 2","0","infinite","0.001","down"],"observed":{"type":"validator","service":"validator","tick":84,"reason":"down","from":3,"to":2,"rate":0,"fillRate":0,"capacity":2250,"loadShare":0,"timeToFull":"infinite","startSeconds":0.14896997700000064,"leadSeconds":0.0014896997700000064}}
{"source":"scaling","values":["Slow","84","gateway","3 → 2","0","infinite","0.0","down"],"observed":{"type":"gateway","service":"gateway","tick":84,"reason":"down","from":3,"to":2,"rate":0,"fillRate":0,"capacity":2250,"loadShare":0,"timeToFull":"infinite","startSeconds":0.00658813999999984,"leadSeconds":6.58813999999984e-05}}
{"source":"ackAfterStore","values":["25","Yes","28.92","11.96","Pass"],"observed":{"ackAfterStore":1,"workerP99Ms":28.920288999999684,"handoffMaxMs":11.960262000000512,"streamsNeedingReview":[]}}
{"source":"ackAfterStore","values":["25","No","13.424","8.39","Pass"],"observed":{"ackAfterStore":0,"workerP99Ms":13.42424100000062,"handoffMaxMs":8.389782000000196,"streamsNeedingReview":[]}}
{"source":"ackAfterStore","values":["100","Yes","34.109","19.352","Pass"],"observed":{"ackAfterStore":1,"workerP99Ms":34.109370999998646,"handoffMaxMs":19.35186899999826,"streamsNeedingReview":[]}}
{"source":"ackAfterStore","values":["100","No","21.289","20.844","Pass"],"observed":{"ackAfterStore":0,"workerP99Ms":21.28871199999412,"handoffMaxMs":20.843896999998833,"streamsNeedingReview":[]}}
{"source":"slots-per-move","values":["1","64","64","True","67.542","True","Pass"],"observed":{"ackAfterStore":1,"workerP99Ms":65.62370400000054,"handoffMaxMs":67.54202400000031,"streamsNeedingReview":[],"cap":1,"moved":64,"batches":64,"exercised":true,"withinLimit":true}}
{"source":"slots-per-move","values":["4","64","16","True","101.22","True","Fail"],"observed":{"ackAfterStore":1,"workerP99Ms":106.78708899999765,"handoffMaxMs":101.2200840000005,"streamsNeedingReview":[],"cap":4,"moved":64,"batches":16,"exercised":true,"withinLimit":true}}
{"source":"slots-per-move","values":["16","64","4","True","35.428","True","Pass"],"observed":{"ackAfterStore":1,"workerP99Ms":47.52774999999747,"handoffMaxMs":35.42784599999868,"streamsNeedingReview":[],"cap":16,"moved":64,"batches":4,"exercised":true,"withinLimit":true}}
{"source":"slots-per-move","values":["64","64","1","True","53.185","True","Pass"],"observed":{"ackAfterStore":1,"workerP99Ms":53.18518600000243,"handoffMaxMs":53.18518600000243,"streamsNeedingReview":[],"cap":64,"moved":64,"batches":1,"exercised":true,"withinLimit":true}}
{"source":"stream","values":["raw_inputs","922.257","1388.996","26.565","0","False"],"observed":{"samples":11,"maxLag":0,"maxLagMs":0,"peakWritesPerSecond":1388.9956219813446,"replicas":0,"lag":0,"pending":0,"maxPending":28,"writes":9500,"writesPerSecond":922.2568202909661,"writeAckMs":{"count":9500,"p50":0.6194190000005619,"p99":26.565364000000045,"max":38.04153100000076},"needsPartitions":false}}
{"source":"stream","values":["inputs_oneoff","19.416","57.642","4.692","0","False"],"observed":{"samples":11,"maxLag":0,"maxLagMs":0,"peakWritesPerSecond":57.64166582689112,"replicas":0,"lag":0,"writes":200,"writesPerSecond":19.41585986112623,"writeAckMs":{"count":200,"p50":0.39782100000002174,"p99":4.691984000000048,"max":6.874084000000039},"needsPartitions":false}}
{"source":"stream","values":["combat_recovery","63.49","81.548","29.953","0","False"],"observed":{"samples":11,"maxLag":0,"maxLagMs":0,"peakWritesPerSecond":81.54845233553606,"replicas":0,"lag":0,"writes":654,"writesPerSecond":63.48987347512305,"writeAckMs":{"count":654,"p50":3.2546650000003865,"p99":29.953127000000222,"max":37.55323599999974},"needsPartitions":false}}
{"source":"stream","values":["changes","29.124","209.723","1.404","0","False"],"observed":{"samples":11,"maxLag":0,"maxLagMs":0,"peakWritesPerSecond":209.7232388536807,"replicas":0,"lag":0,"writes":300,"writesPerSecond":29.123864048535154,"writeAckMs":{"count":300,"p50":0.2462719999998626,"p99":1.4041600000000471,"max":8.865984000000026},"needsPartitions":false}}
{"source":"stream","values":["inputs","873.247","1363.618","3.168","0","False"],"observed":{"samples":11,"maxLag":0,"maxLagMs":0,"peakWritesPerSecond":1363.6182281989754,"replicas":0,"lag":0,"writes":9000,"writesPerSecond":873.2472251677494,"writeAckMs":{"count":9000,"p50":0.3811249999998836,"p99":3.167993999999908,"max":35.37671799999998},"needsPartitions":false}}
{"source":"stream","values":["shardmap","0.388","2.032","2.406","0","False"],"observed":{"samples":11,"maxLag":0,"maxLagMs":0,"peakWritesPerSecond":2.0323834264167813,"replicas":0,"lag":0,"writes":4,"writesPerSecond":0.38810976216908266,"writeAckMs":{"count":4,"p50":0.6504140000000689,"p99":2.4055889999999636,"max":2.4055889999999636},"needsPartitions":false}}
```

</details>
