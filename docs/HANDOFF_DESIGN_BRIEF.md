# Hand-off design brief: moving slots between workers (2026-12-11, revised for WO 13m-13q)

Design only, no code. This brief follows `CORE_RULES.md` (frozen) and copies MassDrift's mechanism from `MASSDRIFT_REFERENCE_ARCHITECTURE.md`. Transcript labels match the reference: [NATS] = `Pasted text (2).txt`, [TICK] = `Pasted text(20261123-000655).txt`, [INTRO] = `Pasted text(20261123-000205).txt`, all in `mini_mmo/research/massdrift_transcripts/`. Timestamps are approximate.

**Revision (2026-12-11).** Rewritten to match work order 13m-13q, the scalability review (`EGM_SCALABILITY_REVIEW_2026-12-11.md`, "SR #n") and the scenario walkthrough (`EGM_SCENARIO_WALKTHROUGH_2026-12-11.md`, "D n.n"), all accepted by the owner in WO 13q. Main changes: small **slots** are the hand-off unit; single streams with per-slot or per-shard subjects; only workers, collision and visibility gate the tick; "last good tick" rides in the tick-start message; the conductor never picks a worker; early warning belongs to the health watcher; every timing is in ticks.

Labels: **[MD]** = said in the transcripts. **[OWNER]** = an owner decision (work order section named). **[OURS — gap-fill]** = MassDrift says nothing about it, so we fill it; each has a one-line reason and needs owner approval (core rule 11). **Every number in this brief is a default setting** listed in section 9 (core rule 14), unless it is marked *estimate* (a guess for the harness to replace with a measurement) or it is a MassDrift quote. Times are given in ticks; milliseconds appear only as "at 75 ms ticks" for reading convenience.

---

## 1. Goal and scope

A **hand-off** moves one or more **slots** from one worker to another at a tick boundary. Before the boundary the old worker simulates the slot. After it the new worker does. No tick has two owners, and no tick has none (core rule 5).

There are two kinds, and both use **one path**: the new worker loads the slot from the recovery stream plus the inputs store [MD].

| Kind | Started by | Unit moved | Why | Old worker |
| :--- | :--- | :--- | :--- | :--- |
| **Crash takeover** | Conductor, on an ack timeout [MD] | Whole shards (the dead worker's) | A worker stopped acking ticks | Dead, or treated as dead (fenced) |
| **Planned move** | Coordinator [MD: it "manage[s] the load on the system", NATS 1:07] | Single slots, or whole shards | Load balance, drain to the warm spare, move-back, live upgrade | Alive. It stops at the boundary |

Out of scope: restore beyond the recovery window (the journal and archiver), value safety (hot log, core rule 15), and visibility pods moving players between themselves (NATS 2:09).

---

## 2. What MassDrift does, and what it leaves unsaid

### 2.1 What the transcripts say [MD]

| Step | MassDrift | Source |
| :--- | :--- | :--- |
| Placement | Shards go on worker replicas: "take a bunch of these shards, put them on this replica" | NATS 1:30-2:09 |
| Live moves | "we can even do this while the server is running"; upgrades "move the players over to it in flight without downtime" | NATS 2:09-2:41 |
| Input routing | A shard's inputs go only to the worker subscribed to that shard (per-shard subjects on one stream) | NATS 6:44 |
| Recovery stream | The worker "simultaneously writes to this combat recovery stream which is going to store the most recent eight slices from every single worker" | NATS 13:34 |
| Detect, reassign | "after a timeout, it's going to tell worker two, you're taking over these shards" | NATS 14:10 |
| Load | "read the latest committed state from that recovery stream and start managing those players" | NATS 14:21 |
| Inputs | Intents in Valky, "shared memory that any of the workers can read from" | TICK 7:10; NATS 11:27 |
| Slowdown | "slow down the simulation ... so this worker that's just doubled its load potentially has time" | NATS 2:41-3:13 |
| What players see | It "is going to look like it freezes, but it is just slowed down"; some players "flash for a single tick" | NATS 14:44-15:21 |
| Move back | "currently configured at 150" ticks; also not until the worker has been up "about a minute" | NATS 14:21, 15:45 |
| Warm spares | Planned, not built: spares "ready to pick up those players without dropping anything" | NATS 3:21 |
| Cross-worker hits | Buffered and sent "to the worker that is responsible for those players", applied in its apply phase | TICK 4:30-5:29, 8:01-12:08 |
| Who gates the tick | Workers (apply, calculate, swap); collision and visibility pods use the whole tick window; "validators and gateways are outside the tick window" | TICK 12:36-18:04 (reference section 3, "Who waits on whom") |
| Stateless retry | Validators read a durable pull consumer; "if one fails to acknowledge", the message goes to another | NATS 11:06 |

### 2.2 What MassDrift leaves unsaid

The reference's section 9 lists these gaps: the timeout length, how the slowdown works, the step-by-step protocol, in-flight inputs, a failure in the middle of a move, double failure, conductor or NATS death, full-state or delta slices, how a returned worker rejoins, who owns a salvo, and how the 150-tick and one-minute rules combine. This brief fills only what the hand-off needs.

**Who moves shards back.** Reference section 2.1 reads the transcript as the conductor. Core rule 1 limits the conductor to dead-worker reassignment, and work order section 3 gives move-back to the coordinator. This brief follows the core rules: **the coordinator moves slots back, as planned moves.**

---

## 3. Data model

### 3.1 Identifiers

| Item | Form | Notes |
| :--- | :--- | :--- |
| **Slot id** | Integer `0 .. slots.count-1`; `slots.count` default 4,096 (default setting; "a few thousand", WO 13m.1) | **[OURS — gap-fill]** on MassDrift's shards [OWNER 13m.1]. The hand-off unit. A new-world-only setting (changing it re-maps players) |
| **Player to slot** | `slot = hash(playerId) mod slots.count` (`slots.assign` default `hash-mod`). All of a player's ships share that slot | **[OURS — gap-fill]** MassDrift never gives the rule (reference section 4) |
| **Shard id** | Integer `0 .. shards.count-1`; `shards.count` default 72 (default setting, MassDrift's example, INTRO 2:50) | A shard is now a **placement group of slots**. Slots move between shards; shards are what a crash takeover reassigns [MD] |
| **Slot to shard** | Held in the slot map (3.3). Changes only on a planned slot move | **[OURS — gap-fill]** (D3.5) keeps the crash-path write small |
| **Ship id** | A stable id issued by admission when the ship joins. Never an array index, never reused | Replaces today's array indices (part K, finding 3). Admission copies issue ids from a per-copy prefix or a JetStream sequence (SR #18) |
| **Projectile id** | `(slotId, shooterShipId, shotSeq)` | **[OURS — gap-fill]** Projectiles live in the shooter's slot [OWNER 13m.1], so ids stay unique after any move |
| **Hit claim id** | `(tick, shooterShipId, shotId, targetShipId)` | **[OURS — gap-fill]** Lets the new owner drop duplicate claims after a takeover |
| **Change packet id** | `(source service, source copy, sequence)` plus `applyAtTick` | **[OURS — gap-fill]** [OWNER 13p] Exactly-once application of helper-service changes (section 4.4) |
| **Worker id + incarnation** | `worker-7#3`: a name plus a number that rises on every restart | **[OURS — gap-fill]** Lets everyone ignore a restarted or "zombie" worker's old traffic |

**A slot holds a player's ships and everything they fired** (shots, missiles, bursts), so its load swells when its ships fire [OWNER 13m.1]. Balancing uses each slot's **measured tick time**, not its ship count; a heavy slot can move alone to a lighter worker.

**A ship stays in its player's slot while alive.** A live single ship never moves between slots (WO 13l.6). A captured ship stays in its original slot until it next docks, lands or extracts, then leaves and re-enters through the hangar into the captor's slot; ownership itself lives in the accounts/roster service, not in the slot (D5.2).

**Known limits of slots** (measured, not designed away): the cost of incoming fire lands on the target's slot (defender authority, MD), so moving a victim's slot moves its cost with it; and one player is the smallest movable unit, so a carrier player with many fighters is one slot. Caps `player.maxDeployedShips` and `carrier.maxLaunchedFighters` (default settings, D7.2; values set from the scale ladder) bound the largest slot.

### 3.2 The id-keyed ship store

Each worker keeps owned ships by id, grouped by slot (`slots[slotId].ships[shipId]`, `slots[slotId].projectiles[...]`), so a slot is added or dropped as one group. Ghosts from the swap sit in a separate, read-only map.

### 3.3 Shard map, slot map and version

Two records in one JetStream key-value bucket `shardmap` [OWNER 13l.4] (D3.5):

| Record | Holds | Written by | Size |
| :--- | :--- | :--- | :--- |
| `shards` | `version`; `fromTick`; per shard: `owner`, `prevOwner`, `handedAt`; per worker: state (`live`, `spare`, `warming`, `draining`, `fenced`) and, if fenced, `lastGoodTick`; `takeover[shardId]` (ordered list of targets, section 5.1); `slotMapRev` (the slot-map revision this version uses) | Conductor (crash takeover only) and the coordinator's active placer (everything else), both by compare-and-set | Small; grows with `shards.count`, not with slots. Warn above `shardmap.maxBytes` |
| `slots` | Revision; per slot: `shard`, `prevShard`, `movedAt`; `locks[slotId]` | Coordinator's active placer only, before it writes the matching `shards` version | Grows with `slots.count`; changes only on a planned slot move |

**One version number covers both.** A planned slot move writes a new `slots` revision first, then a `shards` version that names it (`slotMapRev`) with a `fromTick` at least `handoff.leadTicks` ahead. The crash path rewrites only `shards`. **[OURS — gap-fill]** MassDrift does not describe the map.

**The tick-start message** carries three numbers: `tick N, mapVersion V, lastGoodTick L` [OWNER 13l.5, 13o]. A worker simulates slot S at tick N only if version V puts S in a shard it owns. If a worker does not yet hold V (and its `slotMapRev`), it fetches them before the apply step. The conductor copies the newest version whose `fromTick` is at or before N, and copies `L` from the acks it already collects (section 4.5). Both are part of starting the tick, not new work.

**Coordinator copies (SR #5).** The coordinator runs as copies (core rule 2); exactly one is the **active placer** at a time, holding a lease key in JetStream key-value (`coordinator.leaseTicks`). Other copies stand by, or start and stop service copies only. **[OURS — gap-fill]** MassDrift does not say how coordinator copies split work.

### 3.4 What a slot's state contains

A slot's state is what a new worker needs to carry on as if nothing happened. The worker writes it every tick as a section of its recovery message.

| Part | Contents |
| :--- | :--- |
| Header | Slot id, shard id, tick, map version, owner worker id and incarnation, hash of the section |
| **Ships** | Full record: start and end positions (TICK 7:21), velocity, heading, plane, hull, damage shield, crystal shield, energy pool, **armour layers** (WO 13o: breach detection stays on the worker), weapon cooldowns, **ammo counts and weapon heat level** (WO 13p), locks, turret angles, RNG state, launch stats as last delivered by the garage, **attachment** (host ship id, offset, orientation, if docked or boarding; WO 13o) |
| **Shots and missiles in flight** | Every projectile, salvo, missile and burst the slot's ships fired, with its own state (position, guidance target by ship id, time to live). They move with their slot [OWNER 13m.1]. In MassDrift the firing worker owns the salvo (TICK 10:22) |
| **Pending hit claims** | Claims the slot's ships made this tick that are not settled, and claims received for the slot's ships not yet applied (by claim id) |
| **Applied-input marks** | Per ship: the sequence of the last level input applied and the last one-off applied |
| **Applied change packets** | Per source service: the highest packet sequence applied (section 4.4) |
| **Locks** | Any slot-level hold, for example "boarding host" |

**[OURS — gap-fill]** The recovery section must be **full state**; the swap slice may carry less. The harness measures whether it does.

---

## 4. Streams and stores (all on NATS JetStream, core rule 7)

**One stream per purpose, per-slot or per-shard subjects** [OWNER 13n.1, MD NATS 6:44-6:54]. No stream is split. `streams.partitions` (default 1 for every stream, = MassDrift) is raised only for a stream whose leader a measurement shows is the limit (SR #2 is answered by measuring at each ladder step, section 10).

### 4.1 Recovery stream [MD]

| Setting | Value |
| :--- | :--- |
| Stream | `combat_recovery` (one stream) |
| Subjects | `combat.recovery.<shardId>` (`recovery.subjectBy` default `shard`; `worker` = MassDrift's literal layout). **[OURS — gap-fill]** (SR #19, owner 13n.1): a loader fetches only the shards it takes, and message size stays bounded by shard size, not by worker size |
| Keep | `recovery.slicesPerSubject` default 8 per subject [MD: "the most recent eight slices"] |
| Message | One per shard per tick: a header (worker, incarnation, tick, map version) plus one section per slot (section 3.4) |
| Storage | File storage, no sync to disk per message [OWNER]. Replicas `recovery.replicas` default 1 (dev) / 3 (prod) |
| Written | Every tick, at the same moment as the swap publish [MD: "simultaneously"]. The worker does not wait for the store to confirm before it acks; because the publish happens before the ack, "all acks for tick N" means all of tick N's recovery messages were sent (WO 13o) |

Message size is bounded by `nats.maxPayloadBytes`, which is read from the NATS server's own `max_payload` (one source, SR B.1); default server value 8 MB (default setting).

### 4.2 Inputs store [MD as "Valky"; we use JetStream key-value]

| Part | Design |
| :--- | :--- |
| **Level inputs** (steer, throttle, aim, trigger held) | Key-value bucket `inputs`. Key `<slotId>.<shipId>`. Value `{seq, controls}`. `inputs.history` default 1, so the latest input wins. The validator writes it, then acks the raw-inputs message. The owning worker reads it through one watch per worker whose filter lists its slots (`inputs.<slotId>.>`), updated at each move. Replicas `inputs.replicas` default 1 (dev) / 3 (prod) |
| **One-off ship commands** (dodge, release, refocus, ability trigger) | Stream `inputs_oneoff`. Subject `inputs.oneoff.<slotId>`. One durable pull consumer per **shard** (`inputs.oneoff.consumerScope` default `shard`) filtered to that shard's slots. A crash takeover binds one consumer per moved shard (dozens), not one per slot (thousands; walkthrough 3a step 8). A planned slot move updates the two shards' filters at the boundary (section 6.1). Unapplied one-offs expire after `inputs.oneoff.maxAgeTicks` (default 133 ticks, about 10 s at 75 ms ticks) |
| **Not worker inputs** | Launch, dock, undock, buy, take a station, post or accept a contract. They go from the validator to the owning service (WO 2); any effect on a ship reaches the worker as a change packet (4.4). **Launch is not a worker one-off** (SR Part G 11, resolved): validator → hangar/admission → "add ship" change packet |

**[OURS — gap-fill]** MassDrift keeps intents in Valky and says nothing more (reference 2.7). We use JetStream key-value so everything is on one bus (core rule 7), and keep one-offs apart because "latest wins" would drop a second command sent in the same tick.

**When a one-off is acked.** The owner applies it in tick N, records its sequence in the slot state, and acks only after the tick-N recovery message is written. After a crash the message is redelivered to the new owner, which skips it if the loaded section already shows that sequence. So it takes effect exactly once.

### 4.3 Shard map store

Key-value bucket `shardmap` (section 3.3), history `shardmap.history` default 16 versions, replicas `shardmap.replicas` default 1 (dev) / 3 (prod) (SR #14). Workers, the conductor, gateways and the health watcher watch it. Keeping it in JetStream means a crash takeover still works when the coordinator is down, and a restarted conductor can find the map [OWNER 13l.4].

### 4.4 Change packets from helper services [OWNER 13p]

Slow effects reach a worker only as **change packets**, the same pattern MassDrift uses for collision impulses and buffered cross-worker damage.

| Part | Design |
| :--- | :--- |
| Stream and subjects | One stream `changes`; subject `change.<slotId>` (per-slot subjects, 13n.1). Retention `changes.maxAgeTicks` default 16 ticks (must exceed `recovery.slicesPerSubject`) |
| Packet | `{id, applyAtTick, ship, change}`. Examples: "station X empty" (crew), "part Y offline" (damage, after a breach), "add 200 rounds" (resupply), environment multipliers, garage launch stats, attach/detach (hangar), "add ship" / "remove ship" (hangar/admission) |
| Applied | At the apply step of tick `applyAtTick`, in MassDrift's fixed order: hit claims, then damage, then kills, then service changes (by source, then sequence), each exactly once (WO 13p). A packet that arrives late is applied on arrival and counted in a lateness metric (D2.2). Services pick `applyAtTick` from the source tick plus their own delay setting (e.g. `damage.delayTicks`, default 2 ticks), so replays match |
| On a hand-off | The new owner reads packets for the moved slots with `applyAtTick` after the loaded tick and skips any at or below the per-source sequence in the loaded section |
| No collector | Each service publishes per slot; each worker reads only its slots. No central collector (WO 13p) |

### 4.5 Last good tick [OWNER 13o]

Tick N is **good** once the conductor holds every tick-gated ack for N (workers, collision and visibility; section 5.4). The conductor puts the newest good tick in the next tick-start message as `lastGoodTick`. It is a by-product of acks it already collects, not a new job.

Every service that **creates or commits** anything lasting (wrecks, crystals, cargo and custody moves, captures, dock commits, contract steps, the journal) acts on tick T only when T ≤ `lastGoodTick`. Readers that only display (gateways, visibility) do not wait. **[OURS — gap-fill]** MassDrift has no value or history to protect.

**Value ids come from the item's life, not the tick** (WO 13o, D3.2): wreck = (shipId, sortieId, "destroyed"); custody move = (itemId, from, to, sortieId); mining = (objectId, minerShip, second index). A ship rolled back by a takeover and destroyed again on a later tick produces the same id, so the hot log drops the duplicate.

---

## 5. Crash takeover, step by step

Worker A owns shards H1..Hk and dies during tick N.

### 5.1 Takeover targets (computed ahead by the coordinator)

`takeover[shardId]` is a **per-shard** ordered list of `takeover.targetsPerShard` workers (default 3). The coordinator keeps it current: the warm spare first for a worker the health watcher has flagged; otherwise A's shards are spread evenly across live workers with headroom, so one survivor does not take the whole dead worker (SR #9). **[OURS — gap-fill]**: this keeps all placement in the coordinator (SR #16).

### 5.2 Sequence

| When | Who | Step |
| :--- | :--- | :--- |
| Tick N start | Conductor | Publishes `tick N, mapVersion V, lastGoodTick N-1` as usual [MD] |
| During N | Other workers | Finish N normally. A's ships are ghosts at N-1. Hits on them become claims addressed to their slots, not to A |
| N + `tick.ack.deadTicks` (default 3 ticks, 225 ms at 75 ms ticks) | Conductor | **Detect:** A has not acked [MD: "after a timeout"]. Until then the tick is just late (the MassDrift slowdown) |
| Same moment | Conductor | **Reassign:** for each of A's shards, takes the first live entry in `takeover[shard]` and writes `shards` V+1 by compare-and-set: owners changed, A `fenced` with `lastGoodTick = N-1`, `prevOwner`/`handedAt` set, `fromTick = N+1`. On a race it re-reads and retries. It copies lists; it never chooses |
| Same moment | Conductor | Closes tick N without A. Pacing does not make up lost time (`tick.catchUp` default off) [MD: slow down, not skip] |
| Tick N+1 start | Conductor | Publishes `tick N+1, mapVersion V+1, lastGoodTick` (N-1 stays the newest good tick until N+1 is good) |
| N+1, before apply | Each new owner | **Load:** fetches `combat.recovery.<shard>` for each shard it received, newest message with tick ≤ `lastGoodTick` (usually N-1) [MD: "the latest committed state"]. If missing, the next newest of the `recovery.slicesPerSubject` kept |
| N+1, before apply | Each new owner | Adds the shards' slots to its inputs watch filter (the watch first delivers the latest input per ship); binds each moved shard's one-off consumer (unacked commands are redelivered); subscribes to the slots' change subjects |
| N+1 apply | Each new owner | **Resume (D3.4):** applies every claim addressed to the moved slots with claim tick ≥ `lastGoodTick`, read from the other shards' recovery messages for those ticks plus the pending claims in the loaded sections, de-duplicated by claim id. This covers claims in tick N-1 slices that A would have applied at N (walkthrough 3a step 9). Then change packets, then inputs |
| N+1 calculate, swap | Each new owner | Simulates its old slots plus the new ones; publishes, writes recovery, acks. If this tick runs long, the conductor waits [MD: "slow it down"] |
| N+2 onward | Everyone | Normal ticks. A's slots were frozen for one or more ticks: the single-tick "flash" [MD, NATS 15:21; OWNER 13l.2: snap] |
| Later | Coordinator | **Move back** (section 6) once both `handoff.moveBackTicks` (default 150 ticks) [MD] **and** `handoff.moveBackMinUpTicks` (default 800 ticks, about a minute at 75 ms ticks) [MD] are met, if a takeover put shards on a loaded live worker [OWNER 13l.3] |

**[OURS — gap-fill]** If the takeover went to the warm spare, the spare is **promoted** (`handoff.promoteSpare` default on) and the coordinator starts a new spare. Nothing moves back [OWNER 13l.3].

**[OURS — gap-fill]** The missed tick N is **not** re-run for the moved slots (`handoff.catchUpMissedTicks` default off), copying MassDrift's "flash for a single tick".

### 5.3 Effects of the rollback on other services

A may have published slice N before dying (a kill point the harness tests). Readers that only display may have shown tick N; anything lasting waits for `lastGoodTick` (4.5), so nothing is created from tick N. Gateways hold the last frame of a slot whose slice is missing for up to `gateway.missingSliceHoldTicks` (default 3 ticks) rather than dropping those ships (walkthrough 3a step 14).

### 5.4 Who gates the tick [MD 3; OWNER 13o]

| Role | Gates the tick? | If a copy stops |
| :--- | :--- | :--- |
| Workers | Yes (apply, calculate, swap, ack) | Conductor reassigns its shards (this section) [MD] |
| Collision pods, visibility pods | Yes (whole tick window, no apply step) | Each type's work is split into fixed partitions (`visibility.partitions`, `collision.partitions`, default settings). The conductor waits per partition. Copies hold partitions by lease in key-value; a copy that misses `service.missTicksHandOut` ticks (default 2) loses the lease and another copy of the same type claims the partition. **[OURS — gap-fill]**: MassDrift does not say; the hand-out is the type's own lease, so the conductor and coordinator gain no job |
| Validators, gateways, and every other service (helpers, contracts, money, journal, health watcher) | **No** — outside the tick [MD: "validators and gateways are outside the tick window"] | Queue rules of 13n (section 5.5). They never make the world wait |

`tick.gatedRoles` (default `workers, collision, visibility`) names the set. "Every service acks" (WO 13m.3) is superseded by 13o.

### 5.5 Services outside the tick: queues and health [OWNER 13n.2]

Every non-gated service type sits behind a JetStream durable consumer (its queue) and sends health reports (time per item, queue depth, errors) to the **worker health watcher**. Per type, all default settings:
- misses `service.missTicksHold` (default 1 tick): its work stays queued for it;
- misses `service.missTicksHandOut` (default 2 ticks): its queued work is handed to other copies of the same type (consumer redelivery, as MassDrift's validators, NATS 11:06);
- silent for `service.silentRestartTicks` (default 40 ticks, 3 s at 75 ms ticks): flagged; the coordinator restarts it or starts a replacement;
- near a load limit (`service.loadLimit.queueDepth`, `.tickPct`, `.cpuPct`): a request for another copy;
- **cascade limits:** `cascade.maxNewCopiesPerMin` (default 4), `cascade.maxRestartPct` (default 25 % of a type at once), `cascade.coolDownTicks` (default 400), `copies.globalCap` (default 2,000), and a back-off when everything slows together (that is load: add copies, don't restart).

---

## 6. Planned move: balance, drain, move back

### 6.1 Sequence (slot S from worker A, shard a, to worker B, shard b)

| When | Who | Step |
| :--- | :--- | :--- |
| Any time | Coordinator (active placer) | Decides the move. Checks S has no lock (7.6). Writes `slots` revision r (S → shard b), then `shards` V+1 with `slotMapRev = r`, `fromTick = T` = current tick + `handoff.leadTicks` (default 2 ticks) |
| T-2 .. T-1 | A and B | Both see V+1 through the map watch. B **pre-binds**: adds S to its inputs watch filter and change subscription, loads nothing yet. A carries on simulating S |
| T-1 | A | Last tick owning S. Writes S's section into shard a's recovery message for T-1 as normal; acks S's applied one-offs |
| Tick T start | Conductor | Publishes `tick T, mapVersion V+1, lastGoodTick` |
| T, before apply | A | Drops S from its store and filters. S's ships become ghosts for A |
| T, before apply | B | Loads S's section from `combat.recovery.a` at T-1. The one-off consumer filters move S from shard a to shard b |
| T apply, calculate | B | Applies claims addressed to S, change packets, then S's inputs. Simulates S. Publishes S in shard b's recovery message and acks |
| T end | Harness and auditor | S appeared under A up to T-1 and under B from T, never in both and never in neither |

A **whole-shard** planned move (drain, live upgrade) is the same sequence with `owner[shard]` changed instead of a slot's shard.

This is the "same path as takeover" option. A prepare-then-commit move stays a fallback (`handoff.mode` default `reassign-load`) [OWNER 13c].

### 6.2 How many slots move per tick (SR #8, fixed)

The old cap (4 shards per tick against a 15 ms headroom, with each shard estimated at 3-12 ms) did not fit its own budget. Now:
- `handoff.maxSlotsPerTick` default `auto` = floor(hand-off headroom ÷ measured load cost per slot), where the headroom is `tick.budget.handoffPct` (default 20 %) of `tick.ms`, and the per-slot cost is a rolling measurement on the receiving worker;
- `handoff.maxSlotsPerTickCap` (default 32 slots) is a hard ceiling on `auto`;
- a whole-shard planned move counts as its number of slots; a crash takeover is not capped (the shards must move) and is spread by the per-shard takeover lists (5.1).

### 6.3 What triggers planned moves (coordinator)

Load balance by measured slot tick time (a worker above `balance.highPct`, default 75 % of the tick, for `balance.windowTicks`, default 200 ticks; `balance.by` default `slotTickTime`), a drain after a health-watcher warning (6.4), move-back (section 5), a live upgrade [MD, NATS 2:26], and a new worker added under load (WO 3). When the health watcher reports "all slow and ingest-bound", the coordinator stops at `workers.max` and turns on the degrade steps instead of adding workers (D7.3).

### 6.4 Warm spare and early warning [OWNER 13, 13c, 13l.8; MD planned]

`spares.count` default **1** (`spares.perWorkers` default 0 = off; a ratio can replace the fixed count later, SR #21). The spare has no slots and does not ack ticks. It does report health.

1. **Healthy first.** The spare passes a self-check (load and re-hash `spares.selfCheckSlices` recent recovery messages, default 1) before it enters any takeover list. **[OURS — gap-fill]**
2. **Early warning is the health watcher's job** [OWNER 13l.8, 13n.2] (SR #20, resolved). The watcher (its own service, not the conductor or coordinator) keeps a rolling per-worker baseline and sets green / yellow / orange / red from ack time (median and slow tail) against its own baseline and other workers, trend, late or missed acks, memory growth, garbage-collection pauses, CPU, backlog and errors. It owns every `health.*` threshold (section 9). It tells the coordinator the level; it decides nothing about placement.
3. **Pre-copy.** On orange for worker A, the coordinator marks A `warming`, puts the spare first in `takeover[...]` for A's shards, and tells it to follow A: the spare reads A's shards' recovery subjects every tick, keeps the newest sections in memory and watches their input keys (the owner-approved "copying ahead of time", 13c).
4. **Outcomes.** Back to green for `health.clearTicks` (default 200 ticks): the copy is dropped. Orange or red past `health.drainAfterTicks` (default 80 ticks): the coordinator drains A to the spare by planned moves within the per-tick cap. A dies: crash takeover to the spare with a load step close to zero. If all workers slow together, that is load: add a worker, do not drain.

---

## 7. Edge cases

### 7.1 A worker dies in the middle of a move
- **The old owner A dies before writing its T-1 message.** The conductor fences A with `lastGoodTick = T-2`. B still owns S from T. B loads S from shard a's newest message at or before T-2. One rule covers both kinds: *load from the previous owner's newest message at or before its `lastGoodTick` and before the hand-off tick.*
- **The new owner B dies at tick T, its first tick owning S.** B never wrote a message holding S. B's shards go to their takeover targets. The target finds no S section in shard b's messages, so it follows `prevShard[S]` / `prevOwner` back and loads from shard a's T-1 message. **[OURS — gap-fill]** This is why the maps keep `prevShard`, `prevOwner` and `handedAt`.
- **Two workers die at once.** Each is fenced and reassigned in turn by compare-and-set, using the per-shard lists.
- **Every entry in a shard's takeover list is dead.** The conductor **does not pick a worker** (core rule 1; SR #16). It marks the shard `orphaned` in the same map write and keeps ticking the rest of the world; the orphaned slots stay frozen (a longer "flash"). The coordinator's active placer sees the orphaned shard through its map watch and places it as a planned move (load from the recovery stream, `lastGoodTick` unchanged). Claims addressed to it older than the recovery depth are dropped and counted. If no worker is live at all, the world waits until the coordinator starts new ones.

### 7.2 The conductor dies
MassDrift is silent. The process supervisor restarts it, with no election. Meanwhile there are no ticks, so the game freezes. On restart the conductor reads `shardmap` and the newest tick in the recovery stream, then continues at that tick + 1. If it died mid-reassignment, its compare-and-set either landed or did not; either way, one owner. A passive standby with a lease is an open owner question (SR #15).

### 7.3 NATS dies
A single node loss is covered by clustering with the prod replica defaults (3 for `recovery`, `inputs`, `shardmap`). Losing the whole bus stops everything; when it returns the conductor resumes as in 7.2. Restoring beyond the recovery window uses the journal (WO 13o). MassDrift is silent (reference section 9).

### 7.4 Hit claims sent to the old owner
They cannot be. **A claim is addressed to the target's slot, not to a worker,** and travels inside the shooter's slice (TICK 4:30). Whoever owns the slot at the apply step, under the tick's map version, applies it. Claims are in the recovery stream, and duplicates are dropped by claim id. After a takeover the new owner applies claims from `lastGoodTick` onward (5.2).

### 7.5 Missiles in flight
They belong to the shooter's slot and move inside its state [OWNER 13m.1]. A missile guided at a ship in another slot keeps the target's ship id, so a move on either side leaves it valid. A rail-gun slug lasts one tick and sits in the slice; every worker tests it against its own ships [MD, TICK 8:01].

### 7.6 Docked, attached and boarding ships [OWNER 13o]
- **Attached ships stay in their own slot on their own worker.** A docked or boarding ship stores "attached to host X at offset and orientation"; every worker and client derives its position from the host's pose each tick, so it moves with the host with no lag. It keeps its own hull, energy, ammo and crew on its own worker. This needs a small **attach rule** in the worker simulation, owner-approved (core rule 10). Co-locating docked slots on the host's worker (D5.1) is **not** used.
- **One owner for the dock link (D3.6):** the hangar service (or the boarding service for a boarding dock) holds the link. Both workers receive "attach X to C" / "detach" change packets with the same `applyAtTick`, committed only at or before `lastGoodTick`. Neither worker owns the link.
- **Locks:** the boarding service locks the **host's slot only** (D5.8). Planned moves skip a locked slot for up to `handoff.lockWaitMaxTicks` (default 400 ticks) and then raise a warning. **A crash takeover ignores locks**: the slot must move, and the lock moves with its state.
- Ships carried inside a carrier stay in their own slot's state, attached and unsimulated. **[OURS — gap-fill]** MassDrift has no boarding or docking.

### 7.7 Two workers both think they own a slot
The map version prevents it. (1) Each tick start names one version, and a worker simulates only what that version gives it. (2) Every section is stamped with tick, version and incarnation; readers ignore a section whose owner does not match the tick's version, and anything from a fenced worker after its `lastGoodTick`. (3) Map writes are compare-and-set. (4) A fenced worker that wakes sees the newer version, drops its stale slots, and must re-register with a new incarnation. The auditor checks this (section 10).

### 7.8 A slow worker versus a dead one

| | Slow | Dead |
| :--- | :--- | :--- |
| Sign | Acks after the tick but before `tick.ack.deadTicks` | No ack by `tick.ack.deadTicks` |
| Effect | The tick stretches and the world slows [MD]. Counts toward the health watcher's level | Crash takeover |
| Response | The coordinator warms the spare, then drains if the level persists | The conductor reassigns |

The dead timeout must be well above a normal late ack. `tick.ack.deadMode` (default `fixed`; `p99xK` uses the measured ack spread) lets the harness test both. A tick stretched past `tick.maxStretchTicks` (default 4 ticks) raises an alarm in the health watcher; `tick.ms` itself never changes automatically.

---

## 8. Fit in the tick

All tick budgets are **percentages of `tick.ms`** (default 75 ms) so a change to the tick length carries through (SR #10). **All costs below are estimates** until the harness measures them; they assume one LAN NATS cluster (a deployment assumption; a multi-site layout is out of scope), where MassDrift measured about 3 ms P99 latency (NATS 12:58), `slice.format` default `json`, and about 500 bytes of full state per ship (estimate).

### 8.1 Worker budget per tick

| Part | Setting (default) | At 75 ms ticks |
| :--- | :--- | :--- |
| Tick-start fan-out | `tick.budget.fanoutPct` (4 %) | 3 ms |
| Apply + calculate + swap (normal work) | `tick.budget.workPct` (60 %) | 45 ms |
| Hand-off headroom | `tick.budget.handoffPct` (20 %) | 15 ms |
| Ack and jitter margin | `tick.budget.marginPct` (16 %) | 12 ms |
| **Total** | 100 % | 75 ms |

### 8.2 Planned slot move: extra work on the receiving worker (estimates)

At `scale.targetPlayers` (default 12,000) over `slots.count` (default 4,096), a slot holds about 3 players (estimate), i.e. about 10-15 ships plus their projectiles (estimate, depends on `test.shipsPerPlayer` and fire rate).

| Step | Estimate per slot | Note |
| :--- | :--- | :--- |
| Map version | 0 | Already held through the watch |
| Fetch the shard's T-1 recovery message | shared by all slots moved from that shard in the tick | One JetStream get per source shard |
| Parse and extract the slot | about 0.1-0.4 ms | Grows with ships and projectiles in the slot |
| Insert into store and grid | under 0.1 ms | |
| Inputs, change subscription | 0 | Pre-bound at T-2 |
| One-off filter update | under 0.5 ms per source shard | Can overlap the fetch |
| **Total** | **about 0.2-0.5 ms per slot** | With pre-copy, less |

With a 15 ms headroom (at 75 ms ticks), `auto` gives roughly 30-75 slots per tick (estimate), so the cap `handoff.maxSlotsPerTickCap` (default 32) is the binding limit until measured. A whole shard of about 57 slots (4,096 / 72, estimate) moves over two ticks under the cap; under the old math it was 3-12 ms per shard and up to 48 ms for 4 shards, over budget.

### 8.3 Crash takeover

Detection cannot fit inside one tick without false alarms. With `tick.ack.deadTicks` (default 3):

| Phase | Ticks (estimate) | At 75 ms ticks |
| :--- | :--- | :--- |
| Tick N waits for the dead worker | 3 | 225 ms (the visible "freeze") |
| Map write by compare-and-set | well under 1 | 1-3 ms |
| Tick N+1 with the load (each target receives only its share of the shards, 5.1) | 1-1.5 | 75-110 ms (may run long: the MassDrift slowdown) |
| Back to normal ticks | from N+2 or N+3 | |

About 4-5 ticks of world time per crash (estimate; 300-375 ms at 75 ms ticks). The takeover itself fits within one tick; only detection is longer.

---

## 9. Settings

Every value is a **default setting**, held in the distributed settings registry (JetStream key-value, versioned; step 2 of `BUILD_ORDER_2026-12-11.md`). Scope: **L** = live, **R** = at restart, **W** = new world only. Defaults not marked [MD] or [OWNER] are starting guesses for the harness to tune.

| Name | Default | Scope | Meaning |
| :--- | :--- | :--- | :--- |
| `tick.ms` | 75 [OWNER] | R | Tick length |
| `tick.ack.deadTicks` | 3 [OWNER 13l.1] | L | No ack this many ticks after tick start means dead (225 ms at 75 ms ticks) |
| `tick.ack.deadMode` | `fixed` | L | `p99xK` derives the timeout from measured ack spread |
| `tick.catchUp` | off [MD] | L | After a slow tick, do not run fast ticks to make up time |
| `tick.gatedRoles` | `workers, collision, visibility` [MD 3; OWNER 13o] | R | Roles whose acks the conductor waits for |
| `tick.maxStretchTicks` | 4 | L | Alarm when one tick takes longer than this many tick lengths |
| `tick.budget.fanoutPct` / `.workPct` / `.handoffPct` / `.marginPct` | 4 / 60 / 20 / 16 | L | Section 8.1 |
| `slots.count` | 4,096 [OWNER 13m.1: "a few thousand"] | W | Number of slots |
| `slots.assign` | `hash-mod` | W | Player-to-slot rule |
| `shards.count` | 72 [MD example] | R | Number of shards (placement groups of slots) |
| `streams.partitions` (and per stream: `rawInputs.`, `inputs.`, `oneoff.`, `recovery.`, `changes.`, `hotlog.partitions`) | 1 [OWNER 13n.1 = MD] | R | Raised only after a measured stream-leader limit |
| `recovery.slicesPerSubject` | 8 [MD] | R | Recovery depth per subject |
| `recovery.subjectBy` | `shard` | R | `worker` = MassDrift's literal layout |
| `recovery.replicas` | 1 (dev) / 3 (prod) | R | JetStream replicas |
| `recovery.storage` | file, no per-message sync [OWNER] | R | |
| `inputs.history` | 1 | R | Latest-wins depth |
| `inputs.replicas` | 1 (dev) / 3 (prod) | R | |
| `inputs.oneoff.consumerScope` | `shard` | R | `slot` = one consumer per slot |
| `inputs.oneoff.maxAgeTicks` | 133 | L | Drop unapplied one-offs (about 10 s at 75 ms ticks) |
| `changes.maxAgeTicks` | 16 | R | Change-packet retention; must exceed recovery depth |
| `damage.delayTicks` | 2 [D2.2] | L | Damage packets apply at hit tick + this |
| `shardmap.history` / `.replicas` | 16 / 1 (dev), 3 (prod) | R | Map versions kept; replicas |
| `shardmap.maxBytes` | 65,536 | L | Warn when the `shards` record grows past this |
| `nats.maxPayloadBytes` | read from the server's `max_payload` (server default setting 8 MB) | R | One source (SR B.1) |
| `slice.format` | `json` | R | `packed` later (build step 9) |
| `handoff.leadTicks` | 2 | L | Ticks between a planned map write and its `fromTick` |
| `handoff.maxSlotsPerTick` | `auto` | L | Section 6.2 |
| `handoff.maxSlotsPerTickCap` | 32 | L | Ceiling on `auto` |
| `handoff.moveBackTicks` | 150 [MD] | L | Ticks after a takeover before moving back |
| `handoff.moveBackMinUpTicks` | 800 [MD "about a minute"] | L | The returned worker must be up this long (60 s at 75 ms ticks) |
| `handoff.promoteSpare` | on [OWNER 13l.3] | L | A spare that took over keeps its slots |
| `handoff.catchUpMissedTicks` | off | L | Re-run missed ticks after a takeover |
| `handoff.lockWaitMaxTicks` | 400 | L | How long a planned move waits on a lock |
| `handoff.mode` | `reassign-load` [OWNER 13c] | R | `prepare-commit` is the fallback |
| `takeover.targetsPerShard` | 3 | L | Length of each shard's takeover list |
| `coordinator.leaseTicks` | 40 | L | Active-placer lease (3 s at 75 ms ticks) |
| `spares.count` | 1 [OWNER 13] | L | Warm spares |
| `spares.perWorkers` | 0 (off) | L | Optional ratio instead of a fixed count |
| `spares.selfCheckSlices` | 1 | L | Recovery messages re-hashed in the self-check |
| `health.baselineWindowTicks` | 800 | L | Rolling baseline per worker |
| `health.lateAckPct` / `.lateAckTicks` / `.windowTicks` | 90 / 10 / 40 | L | Late-ack signal (owned by the health watcher; was `warn.*`) |
| `health.missedBeats` / `.memGrowthMbPerMin` / `.publishErrors` | 2 / 200 / 3 | L | Other signals |
| `health.clearTicks` / `.drainAfterTicks` | 200 / 80 | L | Cancel the warning / start draining |
| `service.missTicksHold` / `.missTicksHandOut` / `.silentRestartTicks` | 1 / 2 / 40 [OWNER 13n.2 for 1 and 2] | L | Section 5.5 |
| `service.loadLimit.queueDepth` / `.tickPct` / `.cpuPct` | 1,000 / 80 / 80 | L | Scale-up trigger per type |
| `cascade.maxNewCopiesPerMin` / `.maxRestartPct` / `.coolDownTicks` | 4 / 25 / 400 | L | Cascade limits [OWNER 13n.2] |
| `copies.globalCap` | 2,000 | L | All service copies together |
| `visibility.partitions` / `collision.partitions` | 16 / 8 | R | Gated work partitions (5.4) |
| `balance.highPct` / `.windowTicks` / `.by` | 75 / 200 / `slotTickTime` | L | Load-balance trigger |
| `workers.max` | 64 | L | Coordinator stops adding workers here and turns on degrade steps (D7.3) |
| `gateway.missingSliceHoldTicks` | 3 | L | Hold a slot's last frame while its slice is missing |
| `player.maxDeployedShips` / `carrier.maxLaunchedFighters` | 6 / 48 | L | Largest-slot caps (D7.2) |
| `scale.targetPlayers` | 12,000 [OWNER] | L | Scale goal |

---

## 10. Hand-off simulation and scale ladder (build before game code)

A test harness that checks the hand-off on its own. **It is not the game.**

### 10.1 What it simulates
- **Virtual workers on real NATS and JetStream**: stub ships, projectiles, guided missiles, rail-gun segments and cross-slot claims, through the real two-step tick, swap, recovery stream, inputs store, change packets and maps. Minimal conductor and coordinator built to this brief until the real ones exist.
- **Virtual players** sending level inputs and one-offs through a stub gateway, the raw-inputs stream and a validator, in three modes per step [OWNER 13n.3] (`test.modes` default all three): **static** (no commands), **scripted** (preloaded scripts the AI plays back), **simple bots** (turn toward the nearest target, fire, rescan).
- **Load profile** (D7.5): `test.shipsPerPlayer` (default 3), `test.shotsPerSecond` (default 2 per ship), `test.pctInOneArea` (default 100 %), `test.crossShardFirePct` (default 50 %).
- **Injected faults**: per-subject delay, jitter and loss; slow workers; **worker kills** before apply, mid-calculate, after the slice publish but before the ack, and after the ack; conductor and coordinator kills; a gated visibility copy killed; a NATS node restart.
- **A big battle**: everyone in one place, plus an everyone-at-one-target variant (as in MassDrift's test, NATS 12:20).
- **Moves during the fight**: balance by slot tick time, drain to the spare, crash takeover, move-back, the death of the old or new owner mid-move, and an orphaned shard.

### 10.2 The ladder [OWNER 13n.3]
`test.playerSteps` default **5, 25, 50, 100, 250, 500, 1,000, 4,000, 12,000**. Each step runs all three modes. Small steps run on one machine; the 4,000 and 12,000 steps use stub ships. Any run over `test.ownerApprovalOverMin` (default 5 minutes) needs the owner's go-ahead and is run by the owner.

### 10.3 What it measures
- Hand-off time in ticks: from the map write to the first ack holding the slot; crash: from the last good tick to resumed ticks.
- Tick time per worker and overall (p50, p99, max), split into normal work and hand-off work; measured per-slot load cost (feeds `handoff.maxSlotsPerTick = auto`).
- Bytes moved per hand-off and message size per shard.
- **Per stream: leader write rate and lag** (`raw_inputs`, `inputs`, `inputs_oneoff`, `combat_recovery`, `changes`, `shardmap`), to decide whether any `*.partitions` must rise above 1.
- Per-copy ingest (workers, gateways, visibility) against total players.
- An **auditor** (test-only, never shipped) subscribes to all slices and the maps. Per tick it checks the owner of every slot, the ship count, claims applied, packets applied, and inputs applied against inputs accepted.

### 10.4 PASS/FAIL (each threshold is a default setting)

| # | Criterion | PASS |
| :--- | :--- | :--- |
| 1 | A planned move completes within one tick boundary | Every planned move: last owned by A at T-1, owned by B at T |
| 2 | No slot owned by two workers in the same tick | 0 violations |
| 3 | No ship lost | The ship count matches admission's adds minus removes, every tick |
| 4 | No accepted input or change packet lost | Every level input applied or superseded; every one-off and packet applied exactly once |
| 5 | Crash takeover resumes quickly | Moved slots simulated again within `test.takeoverResumeTicks` (default 2) ticks after detection; total slowdown ≤ `test.takeoverSlowTicks` (default 5 ticks, 375 ms at 75 ms ticks; was 400 ms) |
| 6 | Bytes moved per hand-off | ≤ `test.handoffMaxBytesPerSlot` (default 64 KB) |
| 7 | Tick time stays under budget | p99 worker tick ≤ `tick.ms`, and hand-off ticks ≤ `tick.ms` × (1 + `test.handoffOverrunPct`/100) (default 0 % for planned moves), at **every ladder step** |
| 8 | Claims survive moves | 0 hit claims lost or applied twice across every move and kill, including claims from `lastGoodTick` |
| 9 | Zombie fenced | A fenced worker's late slices are never used |
| 10 | Nothing lasting from an unconfirmed tick | 0 wrecks, custody moves or journal entries created for a tick above `lastGoodTick` |
| 11 | Gated copy loss | Losing one visibility or collision copy stretches at most `service.missTicksHandOut` ticks, then normal |

---

## 11. What must exist first

| # | Prerequisite | Today | Source |
| :--- | :--- | :--- | :--- |
| 1 | **JetStream on** in `bus-nats.js`: streams, pull consumers with filter lists, key-value, compare-and-set, de-duplication | Core NATS only | Part L 2.12 |
| 2 | **Distributed settings registry** for every number in section 9, with L/R/W scope; fed by `SETTINGS_INVENTORY_2026-12-11.md` | 522 hard-coded rows | Reuse map 5; SR #23 |
| 3 | **Id-keyed ship store** with add, remove and move-slot; slot-prefixed projectile ids | Array indices, never removed | Part K finding 3 |
| 4 | **Slot-local state**: ships and projectiles grouped by slot, ghosts apart, ownership from the maps | Every worker holds every ship; `pilot % WORKER_COUNT` | Part K finding 2; part L 2.13 |
| 5 | **Recovery stream**: per-shard subjects, 8 kept, full-state sections per slot | Not built; the recorder restores the whole world | Part K 5; part L 2.3 |
| 6 | **Inputs store** as in 4.2, fed by validators; **change-packet stream** as in 4.4 | Commands ride in the tick message (`clock-worker.js:75`) | Part K 5 |
| 7 | **Real coordinator**: copies with an active-placer lease, placement, per-shard takeover lists, spare, planned moves | Does not exist (`circular/coordinator.js` is the conductor's engine) | Part L naming trap |
| 8 | **Fresh conductor** from `clock-conductor.js`: open worker set, gated-ack set, dead timeout in ticks, reassignment by list, map version and `lastGoodTick` in tick start | Fails the tick and restores the world | Part L rows 2-3 |
| 9 | **Gateways and visibility merge by ship id** for any worker set | Gateway expects `WORKER_COUNT` slices | Part L 2.1 |
| 10 | **Worker health watcher** service | Not built | WO 13l.8 |

Items 1, 2, 3, 4, 5 and 6 are enough for the harness with stub conductor and coordinator code. Items 7, 8 and 10 replace the stubs.

---

## 12. Owner questions

**Answered (WO 13l, 13m-13q):** dead timeout 3 ticks; snap after a crash; move-back needs both MassDrift rules and a spare keeps the slots; map in JetStream key-value; map version (and now last good tick) in the tick-start message; only whole shards move on a crash, slots move on planned moves; planned moves always load from the recovery stream; early warning by the health watcher.

**Still open:**
1. **Conductor standby** (SR #15): keep "supervisor restarts it, world frozen meanwhile", or allow a passive standby with a lease (never two active)? Which process supervisor (SR Part E)?
2. **Recovery subject per shard** instead of per worker (4.1): accepted under 13n.1's "per-slot/shard subjects"; confirm.
3. **Gated partitions by lease** (5.4): approve the lease rule for visibility and collision copies.
4. **Orphaned shards** (7.1): approve "conductor marks orphaned, coordinator places" for the all-targets-dead case.
5. **Default numbers** in section 9 not marked [MD] or [OWNER]: good starting points?
