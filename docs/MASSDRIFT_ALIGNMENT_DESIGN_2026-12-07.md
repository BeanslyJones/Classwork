> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# MassDrift alignment: the conductor becomes a clock (design, 2026-12-07)

Status: **M1 built (build 64, opt-in with `AMANN_TICK=clock`); builds 65–66 added once-a-second mining settlement, the journal process, saving off the tick and the service table; M2–M7 not started.** Owner direction (2026-12-07): "do it exactly how mass drift does it".

Sources: the three original MassDrift transcripts the owner supplied (`MassDrift_Three_Original_Transcripts.zip`, 2026-11-23) and the fan-out video summary (2026-12-02). They are cited below as:
- **T1:** "Why (and how) I'm building an MMO for 16,000 player battles";
- **T2:** "Why (and how) my MMO uses a two-phase tick";
- **T3:** "How I'm using NATS to build an MMO for 16,000 player battles".

Times are the video timestamps. **The transcripts are not a specification.** Where they are silent, this doc says so and marks the choice as ours.

## 1. What MassDrift does (from the transcripts)

| Part | What the source says |
| :--- | :--- |
| **Conductor** | "a conductor that's going to tell all of the other services when a tick starts and wait for them to acknowledge that it's completed before progressing to the next tick" (T3 1:07). It publishes on the subject `combat.sync.tick` and every pod subscribes. Pods acknowledge on `combat.sync.ack.<pod>`, for example `combat.sync.ack.collision.1`, and the conductor subscribes with a wildcard, so pods can come and go (T3 5:30–6:18). **That is all it does.** |
| **Coordinator** (separate from the conductor) | "a dedicated coordinator that's going to help spin all of this up and help to maintain and manage the load on the system and the configuration" (T3 1:07). It allocates shards to pods and moves them while running (T3 1:39–2:26). |
| **Virtual shards** | Players are allocated to virtual shards (72 in the example). Shards, not players, are given to worker replicas. One pod can hold all shards; more replicas divide them. Shards can move between pods while the game runs, also for live upgrades (T1 2:48, T3 1:30–2:41). |
| **Gateways** | Hold the client connections, "a few hundred players each" (T1 3:46). They publish raw inputs, fan state out to clients, and are scaled horizontally (T2 17:15). |
| **Inputs** | Client → gateway → JetStream stream **`raw inputs`** → durable pull consumer **`combat validator`** → any validator replica. The validators are stateless and have no shards; if one dies, the message goes to another (T3 10:31–11:27). Validators check the inputs ("can you actually activate your rail guns? Are they off cool down?") as a first pass; the workers check again (T2 6:48). They then pass each input "to either the worker or to Valky", where intents are stored "for now" as shared memory any worker can read (T2 7:10, T3 11:27). A worker can subscribe to its own shard's input subject (T3 6:44). |
| **Workers** | Own the players of their shards: movement, weapons, damage (T1 4:02, T3 0:47). |
| **Two-phase tick** | **APPLY:** apply everything from the previous tick to the players this worker owns: claimed hits, damage, cross-worker changes, collision impulses. Fixed order rules, for example "first settle all the hit claims, then apply all the damage, then announce all the kills" (T2 3:52, 6:14). **CALCULATE:** inputs, movement (keeping each ship's start and end position for the tick, against tunnelling), weapons fire and hits against its own players. It writes nothing shared during calculate: writes are made at the end or buffered (T2 4:02, 7:21). |
| **Swap** | "we will actually share our version of the game, our slice of the game state and we'll swap that with all the other workers so everyone has a complete picture". Worker 0 writes only slice 0 and reads slice 1. After the halfway point everything is read-only: "no tearing and no lock contention" (T2 4:16–5:29). |
| **Cross-worker changes** | Buffered and sent "to the worker that is responsible for those players", which applies them in its next APPLY (T2 4:30). Damage to another worker's ship lands one tick late (T2 5:29). |
| **Rail guns** | Every worker knows every slug and tests it against its own players, recording the distance from the shooter. The next tick, the hit claims are exchanged and the **closest claim wins**; the other workers drop theirs. This is "defender authority" (T2 8:03–9:57). |
| **Torpedoes** | The launching worker owns the salvo and shares its position every tick. A defender's worker announces point defence. The salvo's owner resolves hits on its own salvo, then broadcasts the losses and the detonation. Area damage is applied in APPLY (T2 10:22–11:44). |
| **Collision pods** | Subscribe to the worker slices. They have no two-phase tick, so they can use the whole tick window. They send impulses to the owning workers, which apply them during CALCULATE (T2 12:08–13:36). |
| **Visibility pods** | Each pod checks a subset of ship pairs, chosen by an ID-parity rule: if the sum of the two IDs is odd, the smaller ID resolves; if even, the larger. They produce a visibility bitmap per player and send partial bitmaps as soon as they can; workers merge them. The server never sends a ship's position to a player who cannot see it (T1 7:30, T2 14:10–16:24). |
| **Live updates and recovery** | When a worker completes its work, it publishes its live update on a core NATS subject "and simultaneously writes to this combat recovery stream which is going to store the most recent eight slices from every single worker" (T3 13:34). |
| **Worker failure** | The conductor sees a worker not acknowledging and, after a timeout, tells another worker to take over its shards. That worker "read[s] the latest committed state from that recovery stream". The simulation slows down while this happens (players "flash for a single tick"). The shards move back after the restarted worker has been up for a while (150 ticks, or about a minute) (T3 14:10–15:57). Planned: warm spare workers (T3 3:21). |
| **Lost messages** | Live positions are core NATS: missing a tick is fine. Inputs are durable in JetStream (T3 10:03–10:16). |
| **Bus** | NATS core plus JetStream. Subjects with wildcards, so no pod needs a list of other pods (T3 5:06–7:27). Pods can be pinned to CPU cores (T3 3:38). |
| **Tick** | 400 ms (T3 10:03). |
| **Fan-out** | Relative 21-bit coordinates and bit-packing at the gateways (fan-out summary). **Shelved by the owner** (pending work, section L). |

**What the transcripts do not cover:**
- message formats;
- the exact acknowledgement rule;
- how the halfway barrier is signalled;
- what "committed" state means for the recovery stream;
- an economy, ledger or anything that must never be duplicated;
- weather;
- how a recovered worker catches up on the ticks after its last slice.

The choices for these are marked **(ours)** below.

## 2. Where our game differs today

| MassDrift | Ours (build 63) |
| :--- | :--- |
| The conductor only starts ticks and collects acknowledgements | The conductor runs the whole tick: it builds each worker's input, including the ghost list of every other worker's ships, hashes it, sends APPLY then CALCULATE as requests, merges all frames, copies the result and publishes one frame |
| Workers swap slices directly on the bus | Slices go worker → conductor → worker (as ghosts in the next input) |
| Gateways subscribe to the worker slices | The gateway gets one merged frame from the conductor |
| Inputs: gateway → `raw inputs` stream → stateless validators → worker's shard | Inputs: gateway → conductor intake → conductor puts them into each worker's input |
| Virtual shards (for example 72), allocated to workers by a coordinator, movable | Ships are fixed to a worker by pilot (`pilot % AMANN_WORKERS`) |
| Recovery stream: last 8 slices per worker, written every tick | Recorder: 1 restore point per second, 5 kept (owner decision 2026-12-07) |
| A dead worker's shards move to a live worker; the others carry on | Any failure restores **every** worker from the recorder |
| Collision and visibility pods | No collision service; every player receives every ship |

## 3. Target layout (exactly as MassDrift, plus our additions)

```
clients ─► GATEWAYS ─► JetStream "raw inputs" ─► VALIDATORS (stateless, any replica)
   ▲                                                │ per-shard input subjects
   │ state at end of each tick                      ▼
   └──── GATEWAYS ◄── worker slices ── WORKERS (own their shards: APPLY → CALCULATE → swap)
                          │   ▲  slices + claims          │ value effects (ours)
                          ▼   │                           ▼
            COLLISION pods, VISIBILITY pods          LEDGER (ours, fsync, keyed)
                          │
   CONDUCTOR: combat.sync.tick ──► all pods ──► combat.sync.ack.<pod>.<n>
   COORDINATOR: start-up, shard → pod allocation, configuration, moving shards
   recovery stream: last N slices per worker (JetStream)
```

### 3.1 Subjects
All subjects are under our `NATS_PREFIX`. MassDrift names are used where the source gives them; the others are **(ours)**.

| Subject or stream | Published by | Read by |
| :--- | :--- | :--- |
| `combat.sync.tick` | conductor: `{tick, phase}` | every pod |
| `combat.sync.ack.<pod>.<n>` | each pod when done | conductor (wildcard `combat.sync.ack.>`) |
| `raw.inputs` (JetStream stream), consumer `combat.validator` | gateways | validators |
| `combat.input.<shard>` (ours; MassDrift uses Valkey "for now" or a per-shard subject) | validators | the worker that owns that shard |
| `combat.slice.<worker>` | each worker at the end of CALCULATE | other workers, gateways, collision and visibility pods |
| `combat.claims.<worker>` | each worker: hit claims and cross-worker changes | the workers that own the targets |
| `combat.impulse.<shard>` | collision pods | owning worker |
| `combat.vis.<pod>` | visibility pods: partial bitmaps | workers and gateways |
| `combat.recovery` (JetStream stream, last N per worker) | each worker, at the same time as its live slice | the worker taking over shards |
| `combat.ledger.*` (ours) | workers: value effects | ledger |

### 3.2 The tick (ours where marked)
1. The conductor publishes `combat.sync.tick {tick:N, phase:'apply'}`.
2. **APPLY:** each worker applies, in a fixed order, the claims and changes for its shards from tick N-1: settle hit claims, apply damage, announce kills, then collision impulses and validated inputs. It acknowledges `apply`.
3. When every worker has acknowledged, the conductor publishes `{tick:N, phase:'calculate'}`. This is the halfway point; from here everything is read-only. **(ours:** the transcripts do not say how the halfway point is signalled; a second conductor message is the simplest form consistent with "the conductor tells them when to start and waits for acks".)
4. **CALCULATE:** each worker reads the other workers' slices from tick N-1 as read-only ghosts and calculates for its own players. It then publishes its slice for tick N, its claims, and its recovery slice, and acknowledges `calculate`.
5. Collision and visibility pods run on the slices during the whole tick window and acknowledge.
6. When every acknowledgement is in, tick N is done. The conductor waits for the tick timer and starts N+1.

### 3.3 Our additions (MassDrift is silent; owner rules apply)
- **Ledger (ours):** value effects go from the workers straight to the ledger (the cargo store, extended). Each effect has a unique key built from things that do not change on replay. The ledger fsyncs every transaction and refuses keys it has already applied.
  - A worker acknowledges CALCULATE only after the ledger has accepted that tick's effects, so value is durable before the tick counts as done.
  - This replaces the journal's two-phase path. It is the R4 idea, now without the conductor in the middle.
- **Epoch fencing (ours, kept from R1–R3):** every message carries the authority epoch, and the ledger and the recovery readers refuse older epochs.
- **Weather (owner directive):** weather services move the weather and workers sample it for their own ships. There is no change to the weather design.
- **Replay input log:** the `raw inputs` stream (plus the validated per-shard subjects) is the input log for deterministic replay. The recorder's input log is no longer needed.

## 4. Decisions needed from the owner
These are places where "exactly MassDrift" conflicts with an earlier decision, or where the source leaves a choice.

1. **Recovery data:**
   - MassDrift writes a slice **every tick** and keeps the **last 8 per worker**. On 2026-12-07 you chose 1 restore point per second, keeping 5.
   - In MassDrift the recovery slice is the same data as the live swap slice, so it costs one extra stream write and no extra work. Our full checkpoint (RNG state, projectile pool, timers) is bigger than a swap slice.
   - **Option A (exact):** recovery slice every tick, last 8, as small as the swap slice plus the hidden state needed to continue.
   - **Option B:** keep your 1 per second, last 5.
   - Recommendation: **A**, because it is what makes per-worker takeover work. With B, a takeover loses up to a second for that worker's players only.
2. **Failure handling:**
   - MassDrift moves only the dead worker's shards to a live worker and slows the simulation while it does. Today we restore every worker.
   - The MassDrift way needs virtual shards (decision 3). Recommendation: **the MassDrift way.**
3. **Virtual shards:**
   - How many? MassDrift uses 72.
   - Ships are allocated by player, so a player's whole fleet stays in one shard. A setting such as `AMANN_SHARDS`, default 72, fits the modular rule: 2 workers hold 36 shards each.
4. **Intents store:** MassDrift uses Valkey "for now". Options:
   - **(a)** per-shard NATS subjects, which the source also describes;
   - **(b)** JetStream key-value, which is built into the NATS we already ship.
   - Recommendation: **(a)**, with no new software.
5. **JetStream:** our `nats-server.exe` must start with JetStream on (`-js`, with a storage folder). It is the same program, with no new download.
6. **Tick length:** MassDrift is 400 ms. We keep 75 ms.
7. **Collision and visibility pods:** these are new game features (ships do not physically collide today, and every player sees every ship).
   - Recommendation: build the visibility pods after the core change. They also cut bandwidth, because the server stops sending ships a player cannot see.
   - Build collision pods only when ship collisions are wanted in the game.

## 4a. Owner answers (2026-12-08)
| # | Answer |
| :--- | :--- |
| 1 | **MassDrift way:** a recovery slice every tick, last 8 kept per worker. This replaces "1 restore point per second, keep 5". |
| 2 | **Yes:** only the dead worker's shards move. |
| 3 | **Yes**, as a setting. A shard is **not** a ship number. It is a group of ships: each player's whole fleet goes into one shard (player number mod `AMANN_SHARDS`), and whole shards are handed to workers. See 4b. |
| 4 | Owner asked what the benefit is; answer in 4b. Still open. |
| 5 | **Yes:** JetStream on. |
| 6 | **75 ms.** |
| 7 | **No collision pods.** **Yes** to visibility pods. |
| — | **New owner rule:** any new performance screens (per-service acknowledgement times, the shard map, the recovery stream, validators, visibility pods) must link up with the existing ones: the in-game performance panel, the virtual LAN and ladder reports, and the monitor. That means one navigation, the same run id and time base, and one export. |

## 4b. Shards and the intents store, explained
**Shards.** Think of shards as numbered boxes, for example 72.
- Every player's ships go in one box, worked out from the player number, so a fleet never splits across workers.
- Workers own boxes, not ships. With 2 workers each owns 36; with 3, each owns 24. Nothing in the code names a worker count, which keeps the modular rule.
- Moving load, or taking over from a dead worker, means handing over boxes. Players stay in their box, so nothing about them changes when it moves.
- The number of boxes should be well above the number of workers you could ever run, so the load can be split evenly. That is why MassDrift uses 72.

**Intents store (decision 4).** This is where checked inputs wait for the worker that owns the ship.
- **Per-shard subjects on the NATS we already run (recommended):**
  - no new program to install or run on the PC;
  - inputs travel by the same route as everything else;
  - with JetStream on, the stream already keeps them durably;
  - a worker that takes over a shard just subscribes to that shard's subject.
- **Valkey (what MassDrift uses "for now"):**
  - a separate in-memory database any worker can read at any time;
  - the benefit is that a worker can look up the latest input of any ship whenever it wants, instead of receiving it as a message;
  - the cost is one more server program on the PC, one more thing that can crash, and one more thing to restore after a crash.
- **JetStream key-value:** the same look-up benefit as Valkey, built into the NATS we already ship, with no new program.

Recommendation: per-shard subjects. Add JetStream key-value only if a worker ever needs to look up inputs it was not sent.

**Owner, 2026-12-08:** the store is needed to hand ships between workers. When a shard moves, the new owner must read that shard's current intents straight away. So decision 4 is now a **shared intents store**, not per-shard messages alone.
- It sits behind one small interface (`put`, `get`, `scan shard`) so the backend can change.
- Valkey has no official Windows build, and the owner's PC runs Windows. Valkey needs WSL, Docker or a third-party port there.
- Proposed backend: JetStream key-value, kept in memory, inside the `nats-server.exe` we already ship. It gives the same shared-memory look-up and hand-over, with no new program.
- A Valkey backend can be added behind the same interface for a Linux server.
- **Decided (owner, 2026-12-08): try JetStream key-value first.**
  - It is kept in memory, with no disk, and keeps one value per key: the latest input of each ship overwrites the one before. This is the owner's "buffer the last input of every ship and overwrite".
  - The key is `<shard>.<ship>`, so a worker taking over a shard lists that shard's keys and has every ship's current input at once.
  - If it turns out too slow, swap the backend behind the same interface.
- **Two kinds of input (ours):**
  - **Intents** are "what the ship is doing now": throttle, heading, target, and fire held down. Only the latest one matters, so they go in the store and overwrite.
  - **One-off commands** are things like taking or leaving a crew station, buying, or a single trigger press. Each one must happen exactly once, so they stay in the durable `raw.inputs` stream and are never overwritten.

## 5. Build steps (each behind a setting; the build 63 path stays until M6 passes)

| Step | What | Done when |
| :--- | :--- | :--- |
| **M1** | **Conductor as clock.** `combat.sync.tick` and `combat.sync.ack.*`. Workers subscribe to ticks, swap slices directly, and send claims to the owning worker. The conductor stops building inputs, hashing and merging frames. The gateway subscribes to the worker slices and assembles what each client gets. | The ladder and virtual players run with the conductor doing only timing; the tick cost no longer grows on the conductor with ship count. |
| **M2** | **Inputs.** Gateway → `raw.inputs` stream → validator service (stateless, any number) → `combat.input.<shard>`. Command intake leaves the conductor. | Commands survive a validator restart; a second validator can be added while running. |
| **M3** | **Virtual shards and the coordinator.** `AMANN_SHARDS`, the shard → worker map, the coordinator service, and moving shards while running. | Shards can be moved between the 2 workers during play with no visible jump. |
| **M4** | **Recovery stream and takeover.** Workers write recovery slices (decision 1). The conductor detects a silent worker, and the coordinator moves its shards to a live worker, which reads the recovery stream. The simulation slows, then catches up. The shards move back after the restarted worker has been up for 150 ticks. | Killing a worker in play behaves as in the MassDrift demo (T3 14:44): a slowdown and a one-tick flash, then play continues. |
| **M5** | **Ledger from workers** (R4 merged in): keyed effects, epoch fencing, acknowledge after the ledger accepts, and mining settled through the ledger. Plus service tracking: each pod's acknowledgement time per tick gives a per-service health table for free. | No value is duplicated or lost in the crash tests; the performance panel shows every pod. |
| **M6** | **Crash tests with the owner**, then remove the old path. | Owner signs off. |
| **M7** | **Visibility pods** (owner: yes). Pair-parity split, per-player bitmaps; gateways stop sending ships a player cannot see. | Clients receive only visible ships; the pod time shows in the linked performance screens. |
| — | Collision pods: **not built** (owner 2026-12-08). The fan-out compression stays shelved (section L). | |

## 6. Risks
- **This is a rewrite of the tick**, not a tweak. `coordinator.js`, the worker host, the gateway and intake all change, and the existing tests of the conductor-driven tick will not apply to the new path. Each step keeps the old path behind a setting until M6.
- **Every step after M1 needs a fresh data folder.**
- **Determinism and replay are still unproven** (weather and cross-shard claims are open, as before). MassDrift does not claim replay.
- **Catching up after a takeover:** the transcripts do not say how a worker that takes over from a slice catches up on the ticks after it. With per-tick slices (decision 1A) the gap is at most one tick.
- **CPU:** all of this runs on one 8-core PC for now. MassDrift pins pods to cores (T3 3:38). We can do the same with a setting once there are more pods than cores.

## 7. M1 build spec (2026-12-08, owner said "go")
**Setting:** `AMANN_TICK=clock|conductor`, default `conductor` (build 63 path, unchanged).
- `clock` needs durable mode and `AMANN_RECORDER=on`. Start-up refuses any other combination with a clear message.
- In M1, "worker" still means a battle worker process (`AMANN_WORKERS`). Virtual shards come in M3.

### What the conductor does per tick N in `clock` mode
1. Takes the commands waiting in intake. Intake stays in the conductor until M2.
2. Publishes `combat.sync.tick` with `{epoch, roundId, tick:N, phase:'apply', seats, economy, commands}`.
   - `commands` rides on the tick message only until M2 moves inputs to `combat.input.<shard>`.
   - Each worker keeps only the commands for ships it owns.
3. Waits for an `apply` ack from every worker on `combat.sync.ack.worker.<w>`, then publishes `{tick:N, phase:'calculate'}`. Then waits for every `calculate` ack.
   - A timeout (`AMANN_ACK_TIMEOUT_MS`, default 2000) or an ack with an error means the tick failed.
   - On failure the conductor runs today's recovery: it restores every worker from the recorder. Per-worker takeover is M4.
4. **Value path (temporary, until M5):** the conductor reads the workers' slices for tick N, like any other reader, and computes mining effects from them.
   - If there are effects, it runs today's R3 journal and cargo two-phase path and updates the economy, which goes out on the next tick message.
   - Ticks with no value effects do no disk work.
5. **Recorder:** sends the tick record with `global` (the owners from all slices, sorted by id) and `deferred` (claims with a target, from all slices), plus the input and checkpoint hashes reported in the acks. The record has the same shape as today.
6. Publishes `combat.economy` `{tick, mining presentation}` when the economy changes, and `sim.perf` with the new stage keys.
7. **No longer done:**
   - building or hashing each worker's input;
   - merging frames;
   - cloning the frame;
   - publishing `state.full`.

### What each worker does (new `circular/clock-worker.js`, wrapping `worker-runtime.js`, which itself is unchanged)
- **On `apply` for tick N:** builds its own input locally.
  - `ghosts`: the other workers' `owners` from their tick N-1 slices.
  - `hits`: the claims from every N-1 slice whose target this worker owns.
  - `commands`: those for its own ships.
  - `economy`, `seats` and `init` (settings at tick 0) come from the tick message.
  - If a needed slice from N-1 has not arrived yet, it waits for it, up to the ack timeout. Messages on different connections are not ordered.
  - It then calls `runtime.apply`, publishes `combat.applied.<w>` `{tick, owners}`, and acks.
- **On `calculate`:**
  - waits for the other workers' `combat.applied.*` messages for tick N, which become the deployment ghosts, as `calculationGhosts` does today;
  - calls `runtime.calculate` then `runtime.finalize`;
  - publishes its slice on `combat.slice.<w>`: the frame parts (owners, units, proj, projIdx, head, mining, deployment, claims, stepMs, thinkMs), `tick` and `inputHash`;
  - on restore-point ticks, offers the checkpoint to the recorder as today, and puts its `dataHash` in the ack;
  - acks with its own apply and calculate times.
- Attempt keys come from the tick message: `{epoch, roundId, tick, attemptSeq: tick+1}`. A failed tick is never retried; recovery restores instead.

### Gateway (`server.js`)
A new `circular/slice-merge.js` holds the frame merge, moved out of `coordinator.js` with identical output. That covers `head.held` per pilot, the deployment ships and skills, events, units, proj and projIdx.

In `clock` mode the gateway subscribes to `combat.slice.*`. When all `AMANN_WORKERS` slices of tick N are in, it merges them, attaches the latest `combat.economy` presentation, and feeds the result into the same code path `state.full` uses today. The client cannot tell the difference.

### Performance screens (owner rule: they all link up)
The new numbers go into the existing `sim.perf` message, so the in-game panel, the virtual LAN report, the ladder report and the export pick them up with no new screen:
- `clockApplyWaitMs`, `clockCalculateWaitMs`, `valueMs`, `recorderMs`;
- per worker: `worker<w>ApplyMs`, `worker<w>CalculateMs`, `worker<w>SliceWaitMs`;
- per gateway: `gatewayMergeMs`.

`tools/virtual-lan.cjs` and `tools/load-ladder.cjs` record `AMANN_TICK` in their options.

### Checks (seconds, in-process, no long runs)
- `slice-merge.js` gives the same frame as the old merge for a recorded pair of worker frames.
- A short scripted run of about 40 ticks in both modes gives identical frames and identical economy.
- `node --check` on every changed file.

## 8. Build 65 spec (2026-12-08): settle mining once per restore point (owner chose option b), value-tick counters, gateway stops waiting
Owner decision 2026-12-08: settle mining once a second, at the restore point. If there is a crash, up to the last second of mining is lost, which matches the recorder's window.

### 8.1 Mining settlement (`AMANN_SETTLE=point|tick`, default `point`; `tick` is the build 64 behaviour)
This applies to both the conductor tick (R3) and the clock tick, through the shared `valueTick` in `coordinator.js`. `mining.js` and `cargo-store.js` are not changed, because `mining.js` is a save-fingerprint file.

1. Each tick, `mining.effects(frames, key, economy)` runs as today. The result is split into:
   - `mine` effects;
   - everything else: redeploy, loss, deploy, dock, extract, unload, sell, parts, service and serviceAck.
2. `mine` effects are not sent to cargo. They are added to an in-memory tally keyed by `holdId|crystalId`, which keeps the summed `requested`, `workerId`, `grantId` and the ship's `shipUid`.
3. The tally is settled as one value transaction when any of these happens:
   - (a) the next tick is a restore point (`REC.isPoint(tick+1)`), so the settlement lands on the restore-point tick;
   - (b) the tick has any non-mine effect. Settle the tally first, as its own journal attempt, then the tick's other effects as a second attempt, with effects recomputed against the economy after the first commit. The cargo store requires the hold to be on the SURFACE for `mine` and checks exact revisions, so the tally must land before a dock or loss.
   - (c) **As built, after review:** on a recovery or shutdown the tally is **dropped**, never settled. A restart rewinds ships to the newest restore point, so settling would let the same ore be mined twice. Up to about 1 s of mining is lost, as the owner accepted.
4. **Settlement effects:** one `mine` effect per tally entry, with `requested` equal to the sum and the current `crystalRevision` and `holdRevision` from `world.economy`.
   - Order and number them exactly as `mining.effects` does: sort by `shipUid`, then a per-`workerId` ordinal, then `effectId = P.hid('fx', [roundId, tick, attemptSeq, workerId, ordinal])`.
   - The cargo store already clamps each grant to the crystal's stock and the hold's free space.
   - Drop a tally entry whose hold is no longer on the SURFACE, or whose crystal is gone, and count it as `miningDropped`.
5. **Workers:** they see hold and crystal amounts up to a second late, which is accepted. A full hold is still capped by the cargo store at settlement.
6. **Duplication edge, pre-existing and unchanged:** recovery restores ships from a restore point but reads the economy from cargo. Mining done after the restore point and already settled can therefore be mined again after a crash. Batching does not make this worse, because settlement lands on the restore-point tick.

### 8.2 Value-tick counters (both tick modes)
- `lastStepMetrics` gets `valueTx` (number of cargo transactions this tick: 0, 1 or 2) and `mineTally` (entries waiting).
- `play-shard-conductor.js` adds these to `sim.perf`:
  - `value: {txPerSec, msPerTx, ticksWithValuePct, mineTallyMax, miningDropped}`, computed over its reporting window.
- `tools/virtual-lan.cjs` copies `value` into each step's server summary. The in-game panel and export already carry all of `sim.perf`.

### 8.3 Gateway stops waiting for the economy (clock mode)
- The conductor publishes `combat.economy {epoch, roundId, tick, economy}` only when the economy changed, and once after a start or recovery. It does not publish every tick.
- The tick message carries `economy` only when it changed, and on resume.
  - `clock-worker.js` keeps the last economy it received and passes it to `runtime.apply` every tick.
  - `worker-runtime.js` is unchanged and still gets an economy on every apply.
- The gateway builds `frame.mining` itself with `mining.presentation(settings, roundId, latestEconomy, slices)` as soon as a tick's slices are complete. Remove the 250 ms economy wait. Keep the short wait for missing slices.
- Before the first economy message arrives, frames are held, as today.

### 8.4 Checks (seconds, in-process)
- `m1check` still passes in both modes with `AMANN_SETTLE=tick`: the frames and economy match build 64.
- With `AMANN_SETTLE=point`:
  - total value is conserved;
  - the economy at each restore-point tick equals the `tick` mode's economy at the same tick, when no cargo clamping happens in that second;
  - frames from the gateway equal the merged frames;
  - value transactions fall to about 1 per second plus one per discrete event.
- `node --check` on every changed file.

## 9. Build 66 spec (2026-12-08): the journal gets its own process; settlement leaves the tick; service table; clock start-up fix
Owner, 2026-12-08: "move [the journal] to another process. the journal is going to get very busy with checking 8000 player commands."

**Note on command checking:** today the journal does not check player commands. Command intake writes them to `coordinator.sqlite` inside the conductor, and the journal records only value transactions. In the MassDrift layout, player commands are checked by stateless validator processes that can be scaled out (M2). The journal (later the ledger, M5) only ever sees value events. This build moves the journal out. M2 moves command checking out.

### 9.1 Journal service (`circular/journal-worker.js`, a new process, started and restarted by `runtime-host.js` like `cargo-worker.js`)
- It owns `journal.sqlite`. It serves every journal method the coordinator calls (`allocateAttempt`, `prepareTick`, `attachOutcome`, `decideTick`, `acknowledgeWorkers`, `ackDelivery`, `recover`, `latestCommitted` and any others in use) over the bus.
- Requests are authenticated with the conductor role and epoch-fenced, as for cargo.
- The coordinator gets an async journal client with the same method names. Every journal call in `coordinator.js` becomes `await`.
- Setting `AMANN_JOURNAL=process|inline`, default `process`. `inline` keeps the old in-process journal, for checks and as a fallback.
- `journal.js` itself is not changed.

### 9.2 Settlement leaves the tick (both tick modes, `AMANN_SETTLE=point`)
- The tick no longer awaits any value transaction. At the end of each tick the conductor puts `{frames, key, inputHashes}` on a **serial value queue**, if mining effects are possible.
- One worker loop takes the queue in order. For each item it computes `mining.effects(frames, key, economy)` against the economy **as it is now**, then runs build 65's tally logic:
  - add the `mine` effects to the tally;
  - settle the tally at restore points;
  - settle the tally first, then the discrete effects, when there are discrete effects.
- Because effects are recomputed when their turn comes, repeats of the same event are dropped naturally. For example, `deploy` is emitted on every tick until the economy shows it.
- When a transaction commits, `world.economy` is updated and marked changed. Workers and gateways get it on the next tick, as in build 65.
- **Recovery:** let the transaction in flight finish, or abandon it if its service is gone. Then drop the rest of the queue and the tally, and count both in `miningDropped` and `valueDropped`. A player order (sell, buy, service) still waiting in the queue is lost on a crash. This is the same as losing commands given after the restore point, which the owner accepted on 2026-12-07.
- `AMANN_SETTLE=tick` keeps build 64's in-tick behaviour.
- **New metrics:**
  - `valueQueue` (length) and `valueQueueMaxAgeMs`;
  - `value.txPerSec`, `msPerTx` and `ticksWithValuePct`, which now count the queue's transactions;
  - `value.effectsSeen`: effects of any kind computed per second, so a run with no mining at all shows 0 here, and is not confused with a run where mining happened but was not counted.

### 9.3 Service table (owner asked 2026-12-08)
Every process publishes a heartbeat on `circular.v1.service.<role>.<n>` about once a second:
- `{role, n, pid, uptimeS, cpuPct, rssMB, lastTick, msPerTick, lastError, at}`;
- roles: conductor, worker, cargo, journal, recorder, gateway, and weather if it is easy.

The conductor collects them and adds `services: [...]` to `sim.perf`, with `ageMs` and `missing: true` when a heartbeat is more than 3 s old.
- The in-game performance panel gets a "Services" table (red row when missing).
- The panel export carries it.
- `tools/virtual-lan.cjs` copies the last services table and any missing roles into each step's summary.
- The ladder records its in-process services, if any.

All of this is the same `sim.perf` stream, so the screens stay linked.

### 9.4 Clock start-up fix and error logging (likely cause of the 16-pilot clock failure)
- **Likely cause:** with 16 pilots, the first clock tick (world initialisation in every worker) can take longer than the 2 s acknowledgement timeout on Windows. Each timeout triggers a recovery back to tick 0, which times out again, so no tick ever completes. That fits "0 server samples, 0 frames". Conductor mode does not hit this, because its worker requests use the 5 s request timeout.
- **Fix:** the first tick after a start or recovery waits `AMANN_ACK_FIRST_TIMEOUT_MS` (default 30000).
- `CLOCK_ACK_TIMEOUT`, `CLOCK_SLICE_TIMEOUT`, worker error acks and recoveries are printed to the console, with tick, phase and missing workers, and counted in `sim.perf` as `clockFailures`.

### 9.5 Checks (seconds, in-process)
- `m1check` and `m65check` still pass, adapted where the background queue changes timing.
- The new `m66check`:
  - journal in its own process (spawned child; the in-process bus is acceptable if the check harness cannot use NATS);
  - the value queue drains and value is conserved;
  - the economy at the end equals `AMANN_SETTLE=tick`'s, when no cargo clamping happens;
  - repeated `deploy` is not applied twice;
  - recovery drops the queue;
  - the services table lists every role, and a stopped role shows `missing`;
  - a slow first clock tick (simulated delay over 2 s) completes under the first-tick timeout.
- `node --check` on every changed file.

## 10. Reset (owner, 2026-12-09): the conductor does one job; workers grow dynamically; core pinning
Owner: "We want to keep the conductor only to do one job. Stop burdening it with more work." "We need the workers to grow dynamically." "Determine how and what and why MD is keeping in a single core."

### 10.1 What the sources say about cores (all of it; nothing else in the three transcripts)
- **T3 3:38:** "pin these workers to specific cores on a CPU."
- **T3 3:47:** "these pods can run on the same server. They can run on different servers. But whatever we do, we do want to try and minimize the amount of hopping between cores that any given thread will do."
- **T3 4:00:** more on this and other optimisations is promised "in a later video". We do not have that video.
- **T1 2:48–3:07:** players are split into 72 shards, and "all the logic for those players is handled by a different thread, different core, maybe even a different machine."
- **T2 2:07–3:09:** the reason for one owner per player. If two threads write the same memory you get tearing or crashes. Locks cause lock contention, which is "back to square one", so each worker writes only its own slice and reads the others after the swap.

**What this means (our reading, not stated in the sources):**
- They keep **one worker = one thread = one core**, holding the same players tick after tick.
- Each core has its own fast caches. When the operating system moves a thread to another core, that thread's working data must be fetched again into the new core's caches, which costs time and makes tick times jumpy.
- Pinning keeps a worker's players hot in one core's cache, and the two-phase tick means no two cores ever write the same data.
- **It is not about compression or retransmission.** Nothing is compressed or resent between cores on one machine. Messages between pods go over NATS, whether the pods are on one server or several. Compression belongs to the fan-out to players, which is shelved.

**Should we do the same? Yes, cheaply:**
- Node runs one main thread per process, so one worker process per core is natural.
- On Windows the coordinator can set each worker's processor affinity, with a setting `AMANN_PIN=on|off`. It is measured against off, because Node also runs helper threads (garbage collection, I/O).
- Keep the conductor, gateway, cargo, ledger and recorder off the worker cores.

### 10.2 How MassDrift grows workers (from the sources)
- **T3 1:07:** a dedicated coordinator, separate from the conductor, "help[s] spin all of this up and help[s] to maintain and manage the load on the system and the configuration".
- **T3 1:39–2:41:**
  - with one pod, all shards are on it;
  - add replicas, and shards are divided across them;
  - shards move between pods while the game runs, which is also how live upgrades work.
- **T3 3:21:** planned warm spares, workers holding no shards that are ready to take over.
- **T3 14:10:** on a missed acknowledgement, "the conductor" tells another worker to take the shards.
  - **(ours)** To keep the conductor to one job, the conductor only reports the missing acknowledgement, and the coordinator decides the move.

### 10.3 Where we drifted, and why
- **The cause:** we kept the original conductor-centred durable design (journal, proposals, cargo two-phase) and optimised it one problem at a time. Each fix was put where the data already was, which was the conductor.
- **What the conductor does today:**
  - starts ticks and collects acknowledgements;
  - **plus** command intake and its database;
  - the journal client and the value queue;
  - the mining tally;
  - publishing the economy;
  - recorder tick records;
  - the service table;
  - spawning and restarting workers, cargo, journal and recorder;
  - recovery;
  - in conductor mode, the whole merge.
- **MassDrift's conductor does only the first item.**

### 10.4 Target: one job per service
| Service | Its one job | Moves out of the conductor |
| :--- | :--- | :--- |
| Conductor | publish `combat.sync.tick`, collect `combat.sync.ack.*`, report missing acknowledgements | — |
| Coordinator (new process) | start and stop workers, keep the shard → worker map, grow and shrink workers by load, move shards, warm spares, core pinning, collect the service table | process spawning, recovery decisions, service table |
| Ledger (journal and cargo, one service, M5) | value events straight from the workers, the mining tally, settlement, publishing the economy | journal client, value queue, tally, economy |
| Validators (M2) | check commands from the `raw.inputs` stream and put them on `combat.input.<shard>` | command intake and its database |
| Recorder | reads the slices and inputs itself, from the bus | tick records |
| Gateway | merges slices for players | (already done in clock mode) |

**Growth rule (ours, to be tuned):**
- The coordinator watches each worker's calculate time from the heartbeats. When the busiest worker uses more than a set share of the tick budget for a set time (for example 60% for 10 s), it starts a new worker, pins it to a free core, and moves shards to it.
- When load falls, it moves shards back and stops the extra worker.
- Moving a shard: the old owner publishes that shard's state at a tick boundary, the new owner loads it, and from the next tick the new owner owns it. This is M3 and M4.

### 10.5 Proposed order (each behind a setting, old path kept until signed off)
1. **Conductor diet:**
   - the recorder subscribes to slices itself;
   - the economy is published by the value service, not the conductor;
   - service-table collection and process spawning move to a new coordinator process.
   - After this step the conductor still holds intake and the value queue. Those move in steps 2 and 3.
2. **M2 validators** (intake leaves).
3. **M5 ledger** (journal, cargo, value queue and tally become one service fed by the workers).
4. **M3 shards plus a dynamic coordinator:** `AMANN_SHARDS`, the shard map, growing and shrinking workers, moving shards, and pinning.
5. **M4 takeover** on worker failure, and warm spares.

## 11. Moving ships between workers; the owner's "proximity gravity" idea (2026-12-09)
### 11.1 What MassDrift keeps for a hand-over
- **The last input of each player:** a shared intents store, Valkey "for now" (T2 7:10, T3 11:27). Any worker, including one that just received a shard, can read it.
- **The state:** the recovery stream, holding the last 8 slices per worker, written every tick (T3 13:34).

With both, a worker taking a shard needs nothing from the old worker.

### 11.2 Where we are (build 66)
- **Inputs:** we keep no per-ship last input. Commands sit in the conductor's intake and ride on the tick message. The intents store (JetStream key-value, latest input per ship, decided 2026-12-08) is not built.
- **State:** a ship's state lives only in its worker's memory, plus the recorder's restore point once a second.
- **Ownership is fixed for the whole round:**
  - `deployment.ownerFor` computes the worker as `floor(id / shipsPerPilot) % WORKER_COUNT`;
  - `sim.enableShard` refuses changes after tick 0;
  - checkpoints are validated against that fixed map (`CHECKPOINT_ROSTER_MISMATCH`).
- **Result:** ships cannot be moved between workers today. Changing this touches the save-fingerprint files `deployment.js`, `sim.js` and `checkpoint.js`, so it needs a fresh data folder.

### 11.3 A planned move (ours, M3)
1. The coordinator decides "shard S goes from worker A to worker B from tick N+1". It publishes this; the conductor is not involved.
2. In tick N, A calculates S as usual and publishes the full state of S's ships, and of the projectiles S fired, with its slice.
3. B loads it, and A drops it. The intents for S are already in the shared store.
4. From tick N+1, B owns S. Other workers read S from B's slice.

**Cost (estimate, to be measured):** about 400 bytes per ship (build 65 checkpoint: 30,704 characters for 72 ships). A 10-ship shard is about 4 KB, sent once. On one PC that is under a millisecond; over a LAN, a few. It fits inside one tick.

**How the sim reacts:** done at a tick boundary, a planned move should be invisible. It is the same ships, the same state and the same tick, and the swap already sends them to everyone. MassDrift's one-tick "flash" is for **failure** takeover (T3 15:21), where the new owner reloads from the recovery stream and the simulation slows while it catches up.

### 11.4 The owner's idea: proximity gravity
**The idea:** a new battle or fleet worker pulls the ships nearest to it from the workers serving the area, pushes lighter workers outward, and battle workers are stronger or carry fewer ships.

**Against the sources:** MassDrift deliberately does **not** split by location: "what if we didn't shard the players by where they were? We just sharded the players themselves" (T1 2:39). The reason is the EVE problem: when everyone fights in one place, the server for that place cannot cope. Pure proximity puts the biggest fight on one worker.

**What proximity does buy:**
- hits between ships on the same worker apply in the same tick, not one tick late;
- fewer cross-worker claims;
- later, a worker could read only nearby slices instead of all of them.

**Recommendation (ours): proximity with a capacity cap, as one placement policy among several.**
- **Gravity for sparse areas.** A worker pulls ships near its area until it reaches its budget, for example 60% of the tick.
- **A hot spot never sits on one worker.** When an area is over one worker's budget, the coordinator adds workers to that area and splits its ships among them **by player**, as MassDrift does. So gravity groups the quiet parts, and a big fight spills across as many workers as it needs.
- **Battle workers handle fewer units.** Capacity is measured in tick time, not ship count, so a worker in a fight ends up with fewer ships automatically.
- **Battle workers can be faster.** On Intel CPUs with performance and efficiency cores, the coordinator pins battle workers to performance cores. Across machines, it places them on the faster hosts.
- **Hysteresis:** moves are rate-limited, with a minimum stay per shard (MassDrift waits about 150 ticks before moving shards back, T3 15:57), so ships near a boundary do not bounce.
- **Modular:** placement is a plug-in in the coordinator (`AMANN_PLACEMENT=balance|gravity`). We build `balance` (MassDrift) first, then `gravity`, and compare them with the virtual players.

**Open question for the owner:** whether "geographic workers" means areas of one battle map, or separate places (planets or systems) with their own workers. Both fit the plug-in, but separate places can simply get separate worker groups.

## 12. Early warning: move work to warm spares before a worker fails (owner, 2026-12-09)
**Owner:** move workers' load to the warm copies as soon as they show a baseline of trouble, so they can be fixed straight away.

**Sources:** MassDrift plans warm spares (T3 3:21) but describes only failure takeover. Early-warning draining is **ours**.

### 12.1 Warning signs each worker reports (added to its build 66 heartbeat)
| Sign | What it catches |
| :--- | :--- |
| Calculate and apply time **per ship** against its own baseline | the worker getting slower for the same work |
| The same, against the other workers | one sick worker, not general load |
| Acknowledgement margin (time left before the deadline), and late acks | about to miss ticks |
| Event-loop delay (Node `monitorEventLoopDelay`) | the process stalling |
| Garbage-collection pause time per second | memory pressure |
| Heap and memory growth over minutes | a leak |
| Errors, retries, bus reconnects | a failing connection or bad state |
| Slice-wait time (waiting for other workers) | the network or bus, which is not the worker's fault |

### 12.2 Baseline and levels (ours, to tune)
- Each sign keeps a rolling baseline per worker: the median over the last few minutes, and its normal spread.
- A sign is "troubled" when it stays above baseline by several times its spread for a set time, for example 10 s.
- **Green:** normal.
- **Yellow (watch):** one sign is troubled. It is logged, and the row turns yellow in the Services table.
- **Orange (drain):** two signs are troubled, or one stays troubled for longer, for example 30 s. The coordinator moves this worker's shards to a warm spare as **planned moves** at tick boundaries, one shard per tick. This is invisible to players (section 11.3). The worker is then restarted and checked.
- **Red (failed):** a missed acknowledgement. This is the failure takeover (M4). Players see a slow-down and a one-tick flash, but it should now be rare, because most failures are drained at orange.

### 12.3 Not confusing load with sickness
- **If every worker slows together, that is load, not sickness.** The coordinator adds a worker (section 10.4) instead of draining.
- **Per-ship cost decides:** a worker is sick when its time per ship is well above its peers' for similar work.
- **Limits against flapping:**
  - at most one drain at a time;
  - a minimum stay before shards move back (MassDrift: about 150 ticks);
  - a worker that was drained must run healthy for a soak period before it becomes a spare again.

### 12.4 Warm spares
- A warm spare is a running worker process, already pinned to its core, with the world settings loaded and subscribed to the tick. It holds **no shards**, so it takes over in one tick.
- `AMANN_WARM_SPARES` sets how many, default 1. The coordinator keeps that many spares at all times, and starts a new one when a spare is used.
- On one 8-core PC, a spare costs one idle core. The coordinator can let the spare share a core with a light service until it is needed.

### 12.5 Where it runs
- The **coordinator** owns the baselines, the levels, the drains and the spares.
- The **conductor** only reports late or missing acknowledgements.
- The Services table shows each worker's level and its troubled signs, linked to the existing performance screens.

### 12.6 Depends on
- M3 (movable shards and the coordinator);
- the build 66 heartbeats, which gain the signs above;
- M4 for the red case.

Build it as part of M3/M4, not before. Without movable shards there is nothing to drain to.

## 13. Owner Q&A, 2026-12-09: shard contents, shards per worker, hand-over size, why shard by player
- **What a shard holds (ours):**
  - a fixed group of pilots, each with their whole fleet (carrier and rooks);
  - the projectiles and salvos those ships fired;
  - their deployment, sortie, crew and mining state;
  - their latest intents, kept in the intents store.
  - A shard is not a place.
- **How many per worker:**
  - `AMANN_SHARDS` total, default 72, divided across the workers: 2 workers hold 36 each, 3 hold 24, and so on.
  - The transcripts give 72 only as an example (T1 2:52).
  - **(ours)** 72 divides evenly by 1, 2, 3, 4, 6, 8, 9, 12, 18, 24 and 36 workers, which is a likely reason for the choice.
  - At 8000 players that is about 111 players per shard.
- **Hand-over size (about 400 bytes per ship) is not the same as what players receive:**
  - A hand-over sends everything the new owner needs to continue the simulation: position, velocity, energy, battery, weak points, cooldowns, orders, crew, mining and cargo links. It cannot be truncated, and it is sent once per move.
  - MassDrift's fan-out tricks (21-bit relative coordinates, bit-packed ids, only what a player can see) cut what goes **to players** every tick. That is shelved (section L).
  - The 400 is an estimate from compressed checkpoints and includes projectiles. A packed binary state would likely be smaller.
  - **Where compact encoding pays off for us:** the worker-to-worker slice swap, which is sent every tick and is JSON today. It has not been measured yet.
- **Why MassDrift always shards by player:**
  - Zone sharding fails when everyone fights in one place (T1 2:16–2:45).
  - One owner per player means one writer, so no locks and no tearing (T2 2:07–3:09).
  - Ownership does not change as ships move, so there is no churn at zone borders. **(ours)** It also keeps the cache warm on a pinned core.
  - Shards are the unit for spreading load, failover and live upgrades (T3 1:39–2:41).
  - Interactions between workers are handled by the slice swap and hit claims, not by keeping neighbours together.

## 14. Buffered journal writes (owner question, 2026-12-09)
Owner asked: should journal writes go through a delayed buffer, with timestamps, except fungible value (cargo, money, inventory)?
Proposed three lanes, each keyed by tick number + worker + sequence (not wall-clock time), so a resend applies once:
1. **Buffered, flushed about once a second, one disk flush per batch:** the input/replay log, anti-cheat log, stats, combat events. A crash loses at most the unflushed second, which is inside the restore window.
2. **Single-owner value (mining, loot, a player's own purchases):** also buffered and batched, but "pending until saved": nothing can be spent, sold or traded until the ledger confirms it. On a crash, unsaved items are dropped together with the rewind, so nothing is paid twice or spent before it exists. Build 66's background queue is the start of this.
3. **Two-party value (trades between players, market, transfers):** one atomic commit covering both sides; neither side sees the result until it is saved. May wait a few hundred ms; never on the tick.
Status: proposal, awaiting owner answer.

## 15. Geo workers, ship handoff, and value holds (owner planning talk, 2026-12-09; no code)
**Geo workers (owner's meaning):** shard players by location and likelihood of interacting, so ships likely to fight share a worker.
- Benefit is real only together with interest filtering: today every worker sends its whole slice to every other worker each tick, so grouping alone does not cut traffic. Grouping + sending slices only to workers with nearby ships makes traffic scale with group boundaries, and same-worker hits resolve in the same tick (no one-tick delay).
- Costs: ships move, so groups change and handoffs happen more often; a big battle concentrates on one worker. Hybrid kept: group by interaction likelihood up to a worker's time budget, split by player beyond it (the `gravity` plug-in, section 11).
**Handoff risks:** two workers owning one ship (duplication), neither owning it (lost ship), shots and hit claims in flight across the move, inputs reaching the old worker, bouncing.
**Safe pattern:** move only at a tick boundary. Old worker finishes tick N and publishes the shard's final state; new worker loads it and owns it from N+1. The ownership map carries a version number; every slice, hit claim and input carries the map version and stale ones are rejected. Inputs sit in the shared store, so none are lost. Minimum stay (~150 ticks) stops bouncing.
**What MassDrift has said:** shards are the unit moved by the coordinator; on failure the new worker reads the recovery stream (last 8 slices) and intents from Valkey; players see a slowdown and a one-tick flash; shards move back after ~150 ticks. Finer detail was promised in a video we do not have.
**Our gap:** ownership is fixed per round (`enableShard` throws after tick 0, roster-checked checkpoints, checkpoints need exactly 2 workers). Every later step (growing workers, spares, early warning, gravity) depends on handoff, so it is the crux.
**Proposed order:** conductor diet (small) -> handoff design -> handoff network simulation -> shards and handoff in the game.
**Handoff network simulation (owner open to it):** standalone tool; virtual workers over the real message system with injected latency, jitter and loss; scripted ships crossing groups plus one large battle; scripted worker kills. Reports handoff time, ticks of delay, double-owned or lost ships, lost inputs, and bytes between workers for `balance` vs `gravity`.
**Value durability:** value must be on disk before it is real. Buffering does not change that: an item is "pending" (unusable) until saved; a crash before saving drops it together with the rewind.
**Value holds (owner idea):** delay buying, selling and transfers, longer with more checks for valuable items. Proposed tiers as settings: small (ammo, ore) wait only for the save; medium (parts) a few seconds with ownership and rate checks; high (whole ships, big trades) escrow hold, both sides locked and shown "pending", anti-cheat checks (odd price, new account, rapid flipping), cancellable during the hold. Thresholds and times to be set by the owner.

## 16. Planning talk not yet recorded (2026-12-09; no code)
**Shots belong to shards.** A shard holds the shots its ships fired that are still flying; they move with the shard at the same tick boundary. A hit on a ship in another shard: the firing worker detects it and sends a hit claim (`sim.js` ~1051, "Target owner applies next tick"), so cross-worker damage lands one tick late. Hand-off must handle claims in transit: stale ownership version -> rejected; new owner takes it next tick. Add to the hand-off simulation: hand-offs with missiles in flight, ships hit while moving.
**Shards per worker are not fixed.** Total is a setting (default 72), split evenly at start (2 workers = 36 each, 8 = 9 each), then rebalanced by tick cost: quiet workers hold many, a battle worker a few heavy ones, a warm spare 0. A shard cannot be split, so total shards caps useful workers; more shards = finer balancing.
**Two fighting fleets on one worker (= one core) is allowed** and best while they fit the worker's tick budget (e.g. 60% of 75 ms): all hits same tick, no cross-worker traffic. Past the budget the coordinator splits them. Catch: MassDrift shards are fixed random groups of players (~111 at 8000), so co-locating two fleets drags bystanders. Options to test in the hand-off simulation: (1) many small shards (1000+); (2) pilots can change shard, e.g. into a "battle shard" (a hand-off of its own, same safety rules).
**Seamlessness.** Planned moves can be invisible: tick-boundary switch, a few KB per shard, optionally pre-copied ahead and kept in sync so the switch only sends the last tick's change; one shard per tick. Risk: a move longer than the tick's spare time makes that tick late for everyone (a stutter). Crashes are not seamless: detection (missed deadline), reload from restore point + latest inputs, brief slowdown and a one-tick snap. Early-warning drain turns most crashes into planned moves. Unproven until the hand-off simulation measures it.
**Owner idea, unanswered when the session ended: rapid-fire "burst" as one segmented object.** A burst = one object (ship, weapon, start tick, fire rate, shot count) instead of N separate shots.
Facts in today's `sim.js`: every shot is its own pooled object (`_fireProjectile` ~828; pool up to `MAX_PROJECTILES` 65536, no per-shot allocation; fields x, y, vx, vy, ttl, owner, team, damage, aoe). Cooldowns 0.1-1.6 s (~121-171), lifetimes 1-3.7 s, so a fast gun has ~10-17 shots alive at once.
Assessment (to discuss with owner):
- Each shot still flies straight from where and how the ship was pointing when it fired, so after a turn the shots spread like water from a swung hose. The "line" between shots is only a drawing; a ship passing between two marks must not be hit. Collision stays per shot, but the burst gives a cheap first check: test the burst's bounding box, and only test its shots if a ship is inside.
- A shot that hits stops; the rest fly on. The burst needs a per-shot alive mask.
- Biggest win is network, not CPU: send "ship X fires weapon W from tick A to tick B" instead of every shot; clients rebuild the shots from the ship's known path. Also simpler hand-off (one object per burst).
- Guided missiles steer on their own and stay separate objects.
- Suggested next step: measure how much time `sim.js` spends on shots at 8 and 32 pilots before changing anything (owner approval needed for any run).
