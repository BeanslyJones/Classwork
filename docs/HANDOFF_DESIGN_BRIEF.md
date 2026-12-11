# Hand-off design brief: moving shards between workers (2026-12-11)

Design only, no code. This brief follows `CORE_RULES.md` (frozen) and copies MassDrift's mechanism from `MASSDRIFT_REFERENCE_ARCHITECTURE.md`. Transcript labels match the reference: [NATS] = `Pasted text (2).txt`, [TICK] = `Pasted text(20261123-000655).txt`, [INTRO] = `Pasted text(20261123-000205).txt`, all in `mini_mmo/research/massdrift_transcripts/`. Timestamps are approximate.

Labels: **[MD]** = said in the transcripts. **[OWNER]** = an owner decision (work order 13, 13c, 13k). **[OURS — gap-fill]** = MassDrift says nothing about it, so we fill it. Each gap-fill has a one-line reason and needs owner approval (core rule 11). Every number in this brief is a setting (section 9, core rule 14).

---

## 1. Goal and scope

A **hand-off** moves one or more shards from one worker to another at a tick boundary. A shard is a group of players' ships. Before the boundary the old worker simulates the shard. After it the new worker does. No tick has two owners, and no tick has none (core rule 5).

There are two kinds, and both use **one path**: the new worker loads the shard from the recovery stream plus the inputs store [MD].

| Kind | Started by | Why | Old worker |
| :--- | :--- | :--- | :--- |
| **Crash takeover** | Conductor, on an ack timeout [MD] | A worker stopped acking ticks | Dead, or treated as dead (fenced) |
| **Planned move** | Coordinator [MD: it "manage[s] the load on the system", NATS 1:07] | Load balance, draining a troubled worker to the warm spare, moving shards back after a takeover, live upgrades | Alive. It stops at the boundary |

Out of scope: restore beyond the recovery window (the recorder), value safety (hot log, core rule 15), and visibility pods moving players (NATS 2:09).

---

## 2. What MassDrift does, and what it leaves unsaid

### 2.1 What the transcripts say [MD]

| Step | MassDrift | Source |
| :--- | :--- | :--- |
| Placement | Shards go on worker replicas: "take a bunch of these shards, put them on this replica" | NATS 1:30-2:09 |
| Live moves | "we can even do this while the server is running"; upgrades "move the players over to it in flight without downtime" | NATS 2:09-2:41 |
| Input routing | A shard's inputs go only to the worker subscribed to that shard | NATS 6:44 |
| Recovery stream | The worker "simultaneously writes to this combat recovery stream which is going to store the most recent eight slices from every single worker" | NATS 13:34 |
| Detect, reassign | "after a timeout, it's going to tell worker two, you're taking over these shards" | NATS 14:10 |
| Load | "read the latest committed state from that recovery stream and start managing those players" | NATS 14:21 |
| Inputs | Intents in Valky, "shared memory that any of the workers can read from" | TICK 7:10; NATS 11:27 |
| Slowdown | "slow down the simulation ... so this worker that's just doubled its load potentially has time" | NATS 2:41-3:13 |
| What players see | It "is going to look like it freezes, but it is just slowed down"; some players "flash for a single tick" | NATS 14:44-15:21 |
| Move back | "currently configured at 150" ticks; also not until the worker has been up "about a minute" | NATS 14:21, 15:45 |
| Warm spares | Planned, not built: spares "ready to pick up those players without dropping anything" | NATS 3:21 |
| Cross-worker hits | Buffered and sent "to the worker that is responsible for those players", applied in its apply phase | TICK 4:30-5:29, 8:01-12:08 |

### 2.2 What MassDrift leaves unsaid

The reference's section 9 lists these gaps: the timeout length, how the slowdown works, the step-by-step protocol, in-flight inputs, a failure in the middle of a move, double failure, conductor or NATS death, full-state or delta slices, how a returned worker rejoins, who owns a salvo, and how the 150-tick and one-minute rules combine. This brief fills only what the hand-off needs.

**Who moves shards back.** Reference section 2.1 reads the transcript as the conductor. Core rule 1 limits the conductor to dead-worker reassignment, and work order section 3 gives move-back to the coordinator. This brief follows the core rules: **the coordinator moves shards back, as a planned move.**

---

## 3. Data model

### 3.1 Identifiers

| Item | Form | Notes |
| :--- | :--- | :--- |
| **Shard id** | Integer `0 .. shards.count-1` | Default count 72, copied from MassDrift's example (INTRO 2:50) [OWNER: copy MassDrift's size for now, as a setting] |
| **Ship id** | A stable id issued by admission when the ship joins. It is never an array index and never reused | Replaces today's array indices (part K, finding 3) |
| **Player to shard** | `shard = hash(playerId) mod shards.count`, fixed while the player is in the world. All of a player's ships share that shard | **[OURS — gap-fill]** MassDrift never gives the rule (reference section 4). This is the simplest "by player" rule |
| **Projectile id** | `(shardId, shooterShipId, shotSeq)` | **[OURS — gap-fill]** Ids stay unique after a move. Today's code keeps worker pools apart with the `i % count` hack (part K) |
| **Hit claim id** | `(tick, shooterShipId, shotId, targetShipId)` | **[OURS — gap-fill]** Lets the new owner drop duplicate claims after a takeover. The design critic asked for this |
| **Worker id + incarnation** | `worker-7#3`: a name plus a number that rises on every restart | **[OURS — gap-fill]** Lets everyone ignore a restarted or "zombie" worker's old traffic (the epoch-fencing idea in today's `coordinator.js`, which part L says to keep) |

A ship never changes shard while it is alive. Only whole shards move. **[OURS — gap-fill]** MassDrift does not say a player ever moves between shards. A fixed shard keeps the hand-off to one mechanism.

### 3.2 The id-keyed ship store

Each worker keeps owned ships by id, grouped by shard (`shards[shardId].ships[shipId]`), so a shard is added or dropped as one group. Ghosts from the swap sit in a separate, read-only map. Today ships are array indices that are never removed (part K, finding 3).

### 3.3 The shard map and its version

The shard map is **one record** that says which worker owns each shard.

| Field | Meaning |
| :--- | :--- |
| `version` | Rises by 1 on every change. Every change is a whole-record compare-and-set (the write fails if someone else wrote first) |
| `fromTick` | The first tick this version applies to |
| `owner[shardId]` | Worker id and incarnation |
| `prevOwner[shardId]`, `handedAt[shardId]` | The last previous owner and the tick of the hand-off (used when a worker dies in the middle of a move, section 7.1) |
| `workers[workerId]` | State: `live`, `spare`, `warming`, `draining` or `fenced`. For a fenced worker, `lastGoodTick` |
| `takeover[workerId]` | An ordered list of workers to take that worker's shards if it dies. The coordinator keeps it current, and the warm spare comes first |
| `locks[shardId]` | Optional hold, for example "boarding in progress" (section 7.6) |

**[OURS — gap-fill]** MassDrift does not describe the map. The takeover list means the conductor needs no placement logic of its own: it reads the list and writes one new version (core rules 1 and 2).

**The tick-start message carries the map version** (`tick N, mapVersion V`). A worker simulates shard S at tick N only if version V gives S to it. If a worker does not yet hold version V, it fetches it before the apply step. **[OURS — gap-fill]** This one number is how the brief guarantees one owner per tick. The conductor only copies the newest version whose `fromTick` is at or before N. That is part of starting the tick, not new work.

### 3.4 What a shard's state contains

A shard's state is what the new worker needs to carry on as if nothing happened. The worker writes it every tick, as a section of its recovery slice.

| Part | Contents |
| :--- | :--- |
| Header | Shard id, tick, map version, owner worker id and incarnation, hash of the section |
| **Ships** | Full record: start and end positions (TICK 7:21), velocity, heading, hull, shields and energy (13k item 2), cooldowns, locks, turret angles, RNG state, plane, docked links by ship id, launch stats (13k item 1) |
| **Shots and missiles in flight** | Every projectile, torpedo salvo and missile the shard's ships fired, with its own state (position, guidance target by ship id, time to live). [OWNER] They move with their shard. In MassDrift the firing worker owns the salvo (TICK 10:22) |
| **Pending hit claims** | Claims the shard's ships made this tick against ships in other shards that are not yet settled, and claims received for the shard's ships that are not yet applied (both by claim id) |
| **Latest inputs applied** | Per ship: the sequence number of the last level input applied, and the last one-off command applied (used for de-duplication) |
| **Locks** | Any shard-level hold, for example boarding |

**[OURS — gap-fill]** The swap slice may carry less than this (today's ghosts copy only some fields, part K). The recovery section must be **full state**. The design critic asked us to measure whether today's slices are full. This list defines "full".

---

## 4. Streams and stores (all on NATS JetStream, core rule 7)

### 4.1 Recovery stream [MD]

| Setting | Value |
| :--- | :--- |
| Stream | `combat_recovery`. Subjects `combat.recovery.<workerId>` |
| Keep | `recovery.slicesPerWorker` = 8 per subject [MD, NATS 13:34] |
| Message | One per worker per tick: a header (worker, incarnation, tick, map version) plus one section per owned shard (section 3.4) |
| Storage | File storage, no sync to disk per message [OWNER: crash-restore data does not sync per tick]. Replicas = `recovery.replicas` |
| Written | Every tick, at the same moment as the swap publish [MD: "simultaneously"]. The worker does not wait for the store to confirm before it acks |

The stream is keyed **per worker**, as MassDrift does it. The conformance review called a per-shard stream drift. Sections inside each message let a loader take just one shard.

Size watch: a worker slice can pass NATS's default 1 MB message limit. `nats.maxPayloadBytes` is a setting, and the harness measures slice size (section 10).

### 4.2 Inputs store [MD as "Valky"; we use JetStream key-value]

| Part | Design |
| :--- | :--- |
| **Level inputs** (steer, throttle, aim, trigger held) | Key-value bucket `inputs`. Key `<shardId>.<shipId>`. Value `{seq, controls}`. History 1, so the latest input wins. The validator writes it, then acks the raw-inputs message. The owner watches `inputs.<shardId>.>` for each shard it owns |
| **One-off ship commands** (launch, dodge, release, refocus) | Stream `inputs_oneoff`. Subject `inputs.oneoff.<shardId>`. One durable pull consumer per shard, `oneoff-<shardId>`. Only the shard's owner pulls from it |
| Non-ship commands (dock, buy, take a station) | Not worker inputs. They go to their own services (work order section 2) |

**[OURS — gap-fill]** MassDrift keeps intents in Valky and says nothing more (reference 2.7). We use JetStream key-value so everything is on one bus (core rule 7). We keep one-off commands apart because "latest wins" would drop a second command sent in the same tick (the design critic's level/event split).

**When a one-off is acked.** The owner applies it in tick N, records its sequence number in the shard state, and acks only after the tick-N recovery slice is written. After a crash the message is redelivered to the new owner, which skips it if the loaded slice already shows that number. So it takes effect exactly once.

### 4.3 Shard map store

Key-value bucket `shardmap`, one key (`map`), history `shardmap.history` (default 16). The conductor (crash takeover only) and the coordinator (all other placement) both write it with compare-and-set. Workers, the conductor and gateways watch it.

**[OURS — gap-fill]** Keeping the map in JetStream rather than in the coordinator's memory means a crash takeover still works when the coordinator is down, and a restarted conductor can find the map. It stays one versioned record with no diffs and no partitioning, which is the conformance review's "start simple" option. 72 shards make a record of about 2 KB.

---

## 5. Crash takeover, step by step

Worker A owns shards S1..Sk and dies during tick N. A's takeover list starts with the warm spare W (or, with no spare, live worker B).

| When | Who | Step |
| :--- | :--- | :--- |
| Tick N start | Conductor | Publishes `tick N, mapVersion V` as usual [MD] |
| During N | Other workers | Finish N normally. A's ships are ghosts at N-1. Hits on them become claims addressed to their shards, not to A |
| N + `tick.ack.deadMs` | Conductor | **Detect:** A has not acked [MD: "after a timeout"]. Until then the tick is just late (the MassDrift slowdown) |
| Same moment | Conductor | **Reassign:** takes the first live entry in `takeover[A]` and writes map V+1 by compare-and-set: A's shards to the new owner, A `fenced` with `lastGoodTick = N-1`, `prevOwner`/`handedAt` set, `fromTick = N+1`. On a race it re-reads and retries |
| Same moment | Conductor | Closes tick N without A. Pacing does not make up lost time (`tick.catchUp = off`) [MD: slow down, not skip] |
| Tick N+1 start | Conductor | Publishes `tick N+1, mapVersion V+1` [MD: "you're taking over these shards"] |
| N+1, before apply | New owner | **Load:** fetches A's newest recovery slice with `tick ≤ lastGoodTick`. That is usually N-1 [MD: "the latest committed state"]. If that slice is missing, it uses the next newest of the 8. It takes the sections for the reassigned shards and inserts them into its id-keyed store |
| N+1, before apply | New owner | Starts watching `inputs.<S>.>` for each shard. The watch first delivers the latest input per ship. It binds each shard's one-off consumer, so unacked commands are redelivered |
| N+1 apply | New owner | **Resume:** applies claims addressed to the new shards from the N slices it read at swap, plus the pending claims carried in the loaded sections, dropping duplicates by claim id. Then it applies the shards' inputs |
| N+1 calculate, swap | New owner | Simulates its old shards plus the new ones. Publishes one slice and one recovery message holding all of them, and acks. If this tick runs long, the conductor waits [MD: "slow it down"] |
| N+2 onward | Everyone | Normal ticks. A's shards were frozen for one or more ticks (N, plus any older slice used). This is the single-tick "flash" [MD, NATS 15:21] |
| Later | Coordinator | **Move back** (section 6) once both `handoff.moveBackTicks` (150) [MD] **and** `handoff.moveBackMinUpMs` (60,000) [MD] are met, if a takeover put the shards on a loaded live worker |

**[OURS — gap-fill]** If the takeover went to the warm spare, the spare is **promoted** to a normal worker and the coordinator starts a new spare. Nothing moves back. The reason: MassDrift moves shards back because the taking worker "just doubled its load", and a spare has no other load. (Open question 3.)

**[OURS — gap-fill]** Default: the missed tick N is **not** re-run for the moved shards. That copies MassDrift's "flash for a single tick". A catch-up re-run (`handoff.catchUpMissedTicks`, default off) is possible later, because the other workers' N-1 slices are in the recovery stream.

---

## 6. Planned move: balance, drain, move back

### 6.1 Sequence (shard S from worker A to worker B)

| When | Who | Step |
| :--- | :--- | :--- |
| Any time | Coordinator | Decides the move. Checks that S has no lock (section 7.6). Writes map V+1 by compare-and-set: `owner[S] = B`, `prevOwner[S] = A`, `fromTick = T`, where T = the current tick + `handoff.leadTicks` (2) |
| T-2 .. T-1 | A and B | Both see V+1 through the map watch. B **pre-binds**: starts watching `inputs.S.>` and loads nothing yet. A carries on simulating S |
| T-1 | A | Last tick owning S. Writes S's section into its recovery slice for T-1 as normal |
| Tick T start | Conductor | Publishes `tick T, mapVersion V+1` (the newest version with `fromTick ≤ T`) |
| T, before apply | A | Drops S's group from its store. Releases S's one-off consumer. S's ships become ghosts for A |
| T, before apply | B | Loads S's section from A's T-1 recovery slice. Binds S's one-off consumer |
| T apply, calculate | B | Applies claims addressed to S, then S's inputs. Simulates S. Publishes S in its slice and acks |
| T end | Harness and auditor | S appeared in A's slice up to T-1 and in B's from T, never in both and never in neither |

The planned move completes within one tick boundary. If B's tick T would run past its budget, the coordinator moves fewer shards per tick (`handoff.maxShardsPerTick`).

This is the conformance review's "same path as takeover" option. A prepare-then-commit two-step move is kept as a fallback only, used if a test shows double ownership [OWNER 13c: "fine as a fallback; start with MassDrift's reassign-and-load"].

### 6.2 What triggers planned moves (coordinator)

Load balance (a worker above `balance.highPct` of the tick for `balance.windowTicks`), a drain after early warning (6.3), move-back (section 5), a live upgrade [MD, NATS 2:26], and a new worker added under load (work order section 3).

### 6.3 Warm spare and pre-copy [OWNER 13, 13c; MD planned]

One warm spare (`spares.count` = 1). It has no shards and does not ack ticks. It does report health.

1. **Healthy first.** The spare must pass a self-check (load and re-hash a recent recovery slice) before it enters any takeover list. **[OURS — gap-fill]** The critic: a spare "must prove itself healthy".
2. **Early warning.** The coordinator reads heartbeats and ack times (it manages load, NATS 1:07). Signs, each a setting: late acks (`warn.lateAck*`), missed heartbeats, memory growth, JetStream publish errors.
3. **Pre-copy.** On warning for worker A, the coordinator marks A `warming`, puts the spare first in `takeover[A]`, and tells it to follow A. The spare reads `combat.recovery.A` every tick, keeps A's newest sections in memory and watches A's input keys. This is the owner-approved "copying ahead of time".
4. **Outcomes.** Signs clear for `warn.clearTicks`: the copy is dropped. Signs persist past `warn.drainAfterTicks`: the coordinator drains A to the spare by planned moves, capped at `handoff.maxShardsPerTick`. The load step is almost free, because the spare already holds the T-1 sections (it checks tick and hash, and falls back to the stream on a mismatch). A dies: a crash takeover to the spare, with detection as usual but a load step close to zero.

---

## 7. Edge cases

### 7.1 A worker dies in the middle of a move
- **The old owner A dies before writing its T-1 slice.** The conductor fences A with `lastGoodTick = T-2`. B still owns S from T, since V+1 still applies. B loads S from A's newest slice at or before T-2. One rule covers both kinds of hand-off: *load from the previous owner's newest slice at or before its `lastGoodTick` and before the hand-off tick.*
- **The new owner B dies at tick T, its first tick owning S.** B never wrote a slice holding S. The conductor reassigns B's shards to C. C finds no S section in B's slices, so it follows `prevOwner[S]` back to A and loads from A's T-1 slice. **[OURS — gap-fill]** This is why the map keeps `prevOwner` and `handedAt`.
- **Two workers die at once.** Each is fenced and reassigned in turn by compare-and-set. If every entry in a takeover list is dead, the conductor uses any live worker, chosen in map order. If no workers are live, the world waits until the coordinator starts new ones.

### 7.2 The conductor dies
MassDrift is silent. Following the conformance review, the process supervisor restarts it, with no election. Meanwhile there are no ticks, so the game freezes. On restart the conductor reads `shardmap` and the newest tick in the recovery stream, then continues at that tick + 1. If it died mid-reassignment, its compare-and-set either landed (V+1 is seen) or did not (the dead worker times out again). Either way, one owner.

### 7.3 NATS dies
A single node loss is covered by clustering and the replica settings. Losing the whole bus stops everything. When it returns, the conductor resumes as in 7.2. If the recovery data was lost too, restoring the world is the recorder's job (out of scope). MassDrift is silent here (reference section 9).

### 7.4 Hit claims sent to the old owner
They cannot be. **A claim is addressed to the target's shard, not to a worker,** and travels inside the shooter's slice (TICK 4:30). Whoever owns the shard at the apply step, under the tick's map version, applies it [OWNER: hit claims go to the target's owner]. Claims are also in the recovery stream, and duplicates are dropped by claim id. **[OURS — gap-fill]** Addressing by shard removes the need for the critic's "retry against the current map".

### 7.5 Missiles in flight
They belong to the shooter's shard and move inside its state [OWNER]. A missile guided at a ship in another shard keeps the target's ship id, so a move on either side leaves it valid. A rail-gun slug lasts one tick and sits in the slice. Every worker tests it against its own ships [MD, TICK 8:01], so a move does not touch it.

### 7.6 A ship that is boarding or docked
The boarding service sets a shard lock while a boarding is on (work order section 4; the critic: "a held ship is a shard-level lock"). **Planned moves skip a locked shard** for up to `handoff.lockWaitMaxTicks` and then raise a warning. **A crash takeover ignores locks**: the shard must move, and the lock moves with its state. Docked links are stored on both ships by ship id, so either shard can move freely. Ships aboard a carrier stay in their own shard's state, unsimulated. **[OURS — gap-fill]** MassDrift has no boarding.

### 7.7 Two workers both think they own a shard
The map version prevents it. (1) Each tick start names one version, and a worker simulates only what that version gives it. (2) Every section is stamped with tick, version and incarnation, and every reader ignores a section whose owner does not match the tick's version, and anything from a fenced worker after its `lastGoodTick`. (3) Map writes are compare-and-set, so only one writer wins. (4) A fenced worker that wakes up sees the newer version, drops its stale shards, and must re-register with a new incarnation before it gets work. A late "zombie" slice may still be published, but nobody uses it. The auditor checks this (section 10).

### 7.8 A slow worker versus a dead one

| | Slow | Dead |
| :--- | :--- | :--- |
| Sign | Acks after the tick but before `tick.ack.deadMs` | No ack by `tick.ack.deadMs` |
| Effect | The tick stretches and the world slows [MD]. Counts toward early warning | Crash takeover |
| Response | The coordinator warms the spare, then drains if the signs persist | The conductor reassigns |

The dead timeout must be well above a normal late ack, or slow workers will be killed by mistake. The harness sets it from measured ack spread (open question 1).

---

## 8. Fit in the 75 ms tick

The tick stays 75 ms [OWNER]. **All numbers below are estimates** until the harness measures them. They assume one LAN NATS cluster, where MassDrift measured about 3 ms P99 latency (NATS 12:58), JSON slices, and about 500 bytes of full state per ship.

### 8.1 Planned move (B's tick T), extra work on top of a normal tick

| Step | Estimate | Note |
| :--- | :--- | :--- |
| Map version V+1 | 0 ms | Already held through the watch |
| Fetch A's T-1 recovery slice | 1-3 ms | One JetStream get. B already waits for T-1 slices at swap |
| Parse and extract S (about 220 ships at 16k players / 72 shards; about 1 at 64 pilots) | 1-6 ms | Grows with slice size. A binary format would cut it, but only if a measurement shows the need |
| Insert into the id-keyed store and grid | under 1 ms | |
| Inputs | 0 ms | Pre-bound in T-2 |
| Bind the one-off consumer | 1-2 ms | Can overlap the fetch |
| Apply S's claims | under 0.5 ms | Already in memory from swap |
| **Total extra** | **about 3-12 ms** | With the spare's pre-copy, about 1-3 ms |

### 8.2 Worker budget per tick

| Part | Budget (setting `tick.budget.*`) |
| :--- | :--- |
| Tick-start fan-out | 3 ms |
| Apply + calculate + swap (normal work) | ≤ 45 ms (60% of the tick) |
| Hand-off headroom | ≤ 15 ms (`handoff.budgetMs`) |
| Ack and jitter margin | 12 ms |
| **Total** | **75 ms** |

So a planned move fits in one tick when the receiving worker runs at 60% of its budget or less. `handoff.maxShardsPerTick` keeps each tick's hand-off under 15 ms.

### 8.3 Crash takeover

Detection cannot fit inside one tick without false alarms, because a late ack has to be told apart from a dead worker. With `tick.ack.deadMs` = 225 ms (3 ticks), the timeline is:

| Phase | Wall time (estimate) |
| :--- | :--- |
| Tick N waits for the dead worker | 225 ms (the visible "freeze") |
| Map write by compare-and-set | 1-3 ms |
| Tick N+1 with the load (double load, plus 3-12 ms, or less with pre-copy) | 75-110 ms (may run long: the MassDrift slowdown) |
| Back to 75 ms ticks | From N+2 or N+3 |

That is about 300-350 ms of slowdown per crash, and about 3-5 ticks of world time. The takeover itself (reassign, load, resume) fits within one tick. Only the detection wait is longer.

---

## 9. Settings

| Name | Default | Meaning |
| :--- | :--- | :--- |
| `tick.ms` | 75 | Tick length [OWNER] |
| `tick.ack.deadMs` | 225 | No ack by this long after tick start means dead |
| `tick.catchUp` | off | After a slow tick, do not run fast ticks to make up time |
| `tick.budget.workMs` / `.handoffMs` / `.marginMs` | 45 / 15 / 12 | Section 8.2 |
| `shards.count` | 72 | Number of shards [OWNER: copy MassDrift] |
| `shards.assign` | `hash-mod` | Player-to-shard rule |
| `recovery.slicesPerWorker` | 8 | Recovery stream depth [MD] |
| `recovery.replicas` | 1 (dev), 3 (prod) | JetStream replicas |
| `recovery.storage` | file, no per-message sync | |
| `inputs.replicas` / `inputs.oneoff.maxAgeMs` | 1 / 10,000 | Inputs store replicas; drop unapplied one-offs after this long |
| `shardmap.history` / `.replicas` | 16 / 1 | Map versions kept; replicas |
| `nats.maxPayloadBytes` | 8 MB | Largest slice message |
| `handoff.leadTicks` | 2 | Ticks between a planned map write and its `fromTick` |
| `handoff.maxShardsPerTick` | 4 | Drain-rate cap per receiving worker |
| `handoff.moveBackTicks` | 150 | Ticks after a takeover before moving back [MD] |
| `handoff.moveBackMinUpMs` | 60,000 | The returned worker must be up this long [MD] |
| `handoff.promoteSpare` | on | A spare that took over keeps its shards |
| `handoff.catchUpMissedTicks` | off | Re-run missed ticks after a takeover |
| `handoff.lockWaitMaxTicks` | 400 | How long a planned move waits on a lock |
| `handoff.mode` | `reassign-load` | `prepare-commit` is the fallback [OWNER 13c] |
| `spares.count` | 1 | Warm spares [OWNER] |
| `warn.lateAckPct` / `.lateAckTicks` / `.windowTicks` | 90 / 10 / 40 | Early warning on late acks |
| `warn.missedBeats` / `.memGrowthMbPerMin` / `.publishErrors` | 2 / 200 / 3 | Other warning signs |
| `warn.clearTicks` / `.drainAfterTicks` | 200 / 80 | Cancel the warning / start draining |
| `balance.highPct` / `.windowTicks` | 75 / 200 | Load-balance trigger |

Defaults other than those marked [MD] or [OWNER] are starting guesses for the harness to tune.

---

## 10. Hand-off simulation (build before game code)

A test harness that checks the hand-off on its own. **It is not the game.**

### 10.1 What it simulates
- **Virtual workers on real NATS and JetStream**: stub ships, projectiles, guided missiles, rail-gun segments and cross-shard claims, run through the real two-step tick, swap, recovery stream, inputs store and shard map. Minimal conductor and coordinator built to this brief until the real ones exist.
- **Bot pilots** sending level inputs and one-offs through a stub gateway, the raw-inputs stream and a validator.
- **Injected faults**: per-subject delay, jitter and loss; slow workers; **worker kills** before apply, mid-calculate, after the slice publish but before the ack, and after the ack; conductor and coordinator kills; a NATS node restart.
- **A big battle**: everyone in one place, at least half of all fire crossing shard and worker lines, plus an everyone-at-one-target variant (as in MassDrift's test, NATS 12:20).
- **Moves during the fight**: balance, drain to the spare, crash takeover, move-back, and the death of the old or new owner mid-move.

### 10.2 What it measures
- Hand-off time: ticks and ms from the map write to the first ack holding the shard. Crash: from the last good tick to resumed ticks.
- Tick time per worker and overall (p50, p99, max), split into normal work and hand-off work.
- Bytes moved per hand-off (recovery fetch plus consumer redelivery), and slice size per worker.
- JetStream publish and fetch latency, stream lag, consumer redeliveries.
- An **auditor** process subscribes to all slices and the map. Per tick it checks the owner of every ship, the ship count, claims applied, and inputs applied against inputs accepted.

### 10.3 PASS/FAIL (each threshold is a setting)

| # | Criterion | PASS |
| :--- | :--- | :--- |
| 1 | A planned move completes within one tick boundary | Every planned move: last owned by A at T-1, owned by B at T |
| 2 | No ship owned by two workers in the same tick | 0 violations (the auditor checks the stamps of accepted sections) |
| 3 | No ship lost | The ship count matches admission's adds minus removes, every tick |
| 4 | No accepted input lost | Every input written to the inputs store is applied, or superseded by a newer level input for the same ship before a tick read it. Every one-off is applied exactly once (0 missing, 0 doubled) |
| 5 | Crash takeover resumes quickly | Moved shards are simulated again within `test.takeoverMaxTicks` (default 2) ticks after detection. Slowdown ≤ `test.takeoverMaxMs` (default 400) |
| 6 | Bytes moved per hand-off | Reported, and ≤ `test.handoffMaxBytes` (default 2 MB) per shard |
| 7 | Tick time stays under budget | p99 worker tick ≤ 75 ms, and hand-off ticks ≤ 75 ms + `test.handoffOverrunMs` (default 0 for planned moves), at **8, 16, 32 and 64** simulated pilots |
| 8 | Claims survive moves | 0 hit claims lost or applied twice across every move and kill |
| 9 | Zombie fenced | A fenced worker's late slices are never used (0 uses) |

Runs over 5 minutes (soak runs, 64 pilots with repeated kills) need the owner's go-ahead first (owner rule).

---

## 11. What must exist first

From the code reuse map and parts K and L. Today the clock tick and slice swap work, but ships are array indices that are never removed, every worker holds every ship, ownership is `pilot % WORKER_COUNT`, there is no recovery stream, and restore works only with 2 workers.

| # | Prerequisite | Today | Source |
| :--- | :--- | :--- | :--- |
| 1 | **JetStream on** in `bus-nats.js`: streams, pull consumers, key-value, compare-and-set, de-duplication | Core NATS only | Part L 2.12 |
| 2 | **Settings registry** for every number in section 9 | About 300 hard-coded values | Reuse map 5 |
| 3 | **Id-keyed ship store** with add, remove and move-shard; shard-prefixed projectile ids | Array indices, never removed | Part K finding 3 |
| 4 | **Shard-local state**: ships grouped by shard, ghosts apart, ownership from the map | Every worker holds every ship; `pilot % WORKER_COUNT` | Part K finding 2; part L 2.13 |
| 5 | **Recovery stream**: 8 per worker, full-state sections per shard | Not built; the recorder restores the whole world | Part K 5; part L 2.3 |
| 6 | **Inputs store** as in 4.2, fed by validators | Commands ride in the tick message (`clock-worker.js:75`) | Part K 5 |
| 7 | **Real coordinator**: copies, placement, takeover lists, early warning, spare, planned moves | Does not exist (`circular/coordinator.js` is the conductor's engine) | Part L naming trap |
| 8 | **Fresh conductor** from `clock-conductor.js`: open worker set, dead timeout, reassignment, map version in tick start | Fails the tick and restores the world | Part L rows 2-3 |
| 9 | **Gateways and visibility merge by ship id** for any worker set | Gateway expects `WORKER_COUNT` slices | Part L 2.1 |

Items 1, 3, 4, 5 and 6 are enough to build the harness with stub conductor and coordinator code. Items 7 and 8 replace the stubs.

---

## 12. Open questions for the owner

1. **Dead timeout:** is a freeze of about 225 ms (3 ticks) per worker crash acceptable? Shorter risks killing slow workers by mistake.
2. **The missed tick:** accept MassDrift's one-tick "flash" for crashed shards (default), or re-run the missed ticks (more load on the taker)?
3. **Move back:** apply both MassDrift rules (150 ticks **and** 1 minute up)? And when the spare takes over, promote it rather than move back?
4. **Shard map in JetStream key-value** (one record, compare-and-set), rather than held by the coordinator. The conformance review's simplest option was the coordinator's memory. Approve?
5. **Map version in the tick-start message:** one number added by the conductor. Approve as part of "starting the tick"?
6. **A ship never changes shard while alive**, and only whole shards move. Approve?
7. **Recovery slice = full state.** If the swap slice is a smaller subset, should a planned move ever load from the swap copy instead of the stream, to save time? (Default: always the stream, as MassDrift does.)
8. **Early-warning thresholds:** are the defaults in section 9 good starting points, or are there signs you want added?
