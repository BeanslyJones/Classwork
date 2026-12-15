> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Recorder and Ledger: moving durability off the conductor (design, 2026-12-07)

Status: **R1 built (build 61), R2 built (build 62), R3 built (build 63); see the notes under the R2 and R3 rows. R4–R5 not started.** Owner answers to Q1–Q4 are in section 6.
Game tree: `Amann_Mini_MMO_V1` (session scratchpad, not in git). Paths below are under `prototypes/02-combat/`.

## 1. Goal

The conductor's single thread does the work that limits the tick. It saves, hashes and checks every tick. Move that work into two services, following MassDrift's rules:
- the conductor only keeps time and orders commands;
- each worker saves its own recovery slice;
- nothing central reads every ship every tick.

The services:

| Service | Holds | Speed rule | Disk rule |
| :--- | :--- | :--- | :--- |
| **Recorder** | Crash-restore slices from each worker, plus a small per-tick record | May lag behind the live tick. A restore point 5–10 s old is acceptable (owner, 2026-12-07). | No per-tick fsync. Writes in batches. |
| **Ledger** | Anything that can be duped or lost: credits, cargo, holds, parts, ownership, receipts | Must never lose or repeat a transaction | fsync every transaction (it already does, as the cargo store) |

Owner rules this follows:
- crash restore is a rolling window, not history;
- fsync only what can dupe or lose value;
- modular and scalable, with no hardcoded worker or seat counts (`circular/scale.js`).

## 2. What the conductor does today (measured at 72 ships, owner's ladder)

`circular/coordinator.js` `step()` runs in this order, all on the conductor's thread (`runtime-host.js` opens the journal and the coordinator in-process; only `cargo-worker.js` is a separate process):

| Stage | Time | What it does |
| :--- | :--- | :--- |
| `journalAllocatePrepareMs` | part of 10–40 ms journal | `journal.allocateAttempt`, binds commands in SQLite, hashes worker inputs, `journal.prepareTick`. Each is a `synchronous=FULL` commit. |
| `workerApplyMs` / `workerCalculateMs` | ~24 ms | The workers' sim step (0.33 ms each) **and** building their checkpoint. The checkpoint is sent back to the conductor in the CALCULATED reply. |
| `validateCheckpointsMs` | ~25 ms | For every worker: restore the checkpoint (gunzip, deserialize, rebuild the Sim), check the roster, deployment and projectile owners, rebuild the snapshot and compare it to the frame. |
| `proposalWriteMs` | ~14 ms | `P.canonical` of the whole proposal (checkpoints and frame included, ~11 ms), hash it, insert it into `proposals`. |
| `journalOutcomeMs`, `journalDecisionMs`, `journalAckMs` | rest of the journal | `attachOutcome`, `decideTick`, acknowledge, mark commands COMPLETED. Each one is a commit. |
| `cargoPrepareMs`, `cargoDeliveryMs` | only on ticks with an economy change | The cargo store prepares and decides the transaction (separate process, fsync). |

Already in place and reusable:
- **Workers already hash their own checkpoint.** `checkpoint.js:75` adds `dataHash`, and `checkpoint.js:87` checks it on restore. The conductor's proposal hash repeats this work over a larger record.
- **Economy effects already carry stable keys.** `mining.effects` gives each effect a `holdRevision`, and losses and extractions have ids such as `${ship.uid}:loss` and `${carrier.uid}:arrival:${sortieNo}`. The journal already has an outbox with a unique `economic_seq` (`journal.js` `cd_outbox`).
- **The cargo store is already its own process** with fsync, authority epochs and an `activate` step (`runtime-host.js` `changeEpoch`). It becomes the ledger.

## 3. Target layout

```
             commands                    frames to gateway
players ──► conductor (clock + order) ──────────────────────►
              │  tick N go / done
              ▼
       worker 0 … worker W-1   (W = AMANN_WORKERS)
              │ slice(N) + dataHash        │ value effects (keyed)
              ▼                            ▼
          RECORDER  (lags, batches)      LEDGER (fsync, idempotent)
          recorder.sqlite ring           cargo.sqlite (today's cargo store)
```

### 3.1 Conductor (what is left)
- Owns the tick number and the authority epoch.
- Orders and binds commands, builds each worker's input (ghosts, deferred hits, commands), and runs APPLY → CALCULATE → FINALIZE.
- Merges frames for the gateway (unchanged).
- Sends one **small tick record** per tick to the recorder: key (epoch, round, tick), input hashes, command ids, each worker's `dataHash`. No checkpoint bodies and no full canonical proposal.
- Sends the tick's value effects to the ledger (section 3.3). It **does not wait** for the recorder, and waits for the ledger only when the tick has a value change.
- No per-tick SQLite commit on the conductor in the normal path.

### 3.2 Recorder (new process, `circular/recorder-worker.js`)
- Started by the conductor like `cargo-worker.js`, with a heartbeat and the same authority epoch. Writes from an old epoch are refused.
- **Input:**
  - each worker publishes its slice (checkpoint body + `dataHash`, ~11 KB since build 58) on `<base>.recorder.slice.<shard>`;
  - the conductor publishes the tick record on `<base>.recorder.tick`.
- **Storage:** `recorder.sqlite`, `journal_mode=WAL`, `synchronous=NORMAL`:
  - `slices(shard, tick, hash, body)`;
  - `ticks(tick, record, verified)`.
  - It writes in one transaction per batch (default every 500 ms, setting `AMANN_RECORDER_FLUSH_MS`).
  - It keeps a ring of the newest `AMANN_RECORDER_KEEP` ticks (default 200, about 15 s at 75 ms) and deletes older rows on its idle cycle.
- **Checks (moved from the conductor, off the tick path):**
  1. `dataHash` matches the body (the existing `restoreCheckpoint` check).
  2. The cursor (round, tick, shard, worker count) matches the tick record.
  3. Roster, deployment and projectile-owner checks: today's `validateCheckpoints` without the frame comparison, so the recorder does not need frames.
  - Setting `AMANN_RECORDER_VERIFY_EVERY` (default 1) checks every Nth tick if the recorder cannot keep up.
  - A failed check marks the tick unusable for restore and raises an alarm on `sim.perf` and the monitor. The game keeps running.
- **Restore point** = the newest tick T where the tick record and **every** worker's slice are present and verified. It is published on `<base>.recorder.status` with its age in ticks.
- **Scaling:** one recorder per group of workers (setting `AMANN_RECORDERS`, default 1). Shard s goes to recorder `s % AMANN_RECORDERS`. No counts are hardcoded; they come from `scale.js`.
- **If it falls behind or dies:** nothing on the tick path waits. The restore point just gets older. If it is older than `AMANN_RECORDER_WARN_S` (default 30 s), the monitor shows a warning. The conductor restarts the process the same way it restarts cargo.

### 3.3 Ledger (today's cargo store, extended)
- It stays the only place value lives. The world's economy view (`world.economy`) is a **copy** that is rebuilt from the ledger on restore.
- **Every value effect has a unique key** from things that do not change when a tick is replayed:
  - asset id + revision (holds already have `holdRevision`);
  - event ids such as `${ship.uid}:loss`, `${carrier.uid}:arrival:${sortieNo}`, and for mining the hold id + haul number.
  - **Not the tick number**, because after a rollback the same event can happen on a different tick.
- The ledger refuses a key it has already applied and returns the first receipt again. A replayed tick therefore cannot pay twice.
- **Fencing:** every request carries the authority epoch. The ledger refuses an epoch older than its active one (the existing `activate` step), so a conductor that is still alive after a restart cannot write.
- The economy parts of today's journal move to the ledger: `economic_seq`, the outbox and receipts. The per-tick parts of the journal (`cd_ticks`, `cd_allocations`, attempt numbers) go to the recorder's tick record or are dropped.

## 4. Anti-dupe rules (the four from the notes, made concrete)

1. **One owner per item.** The ledger owns value. Workers own ships and projectiles (`deployment.ownerFor`). The recorder owns nothing; it only stores copies.
2. **A unique key per command and per effect.** Player commands keep their `(actor, requestId)` key (`cd_commands UNIQUE(actor,request)`), which moves to the conductor's intake. Effects use the keys in 3.3.
3. **Fencing epoch.** The conductor raises the epoch on every start or recovery (as `changeEpoch` does today). Workers, the recorder and the ledger refuse older epochs.
4. **Reconcile on restore**, in this order:
   1. raise the epoch, so the ledger and recorder fence the old conductor;
   2. read the restore point T from the recorder;
   3. read the ledger's current state, which may be newer than T;
   4. restore the workers from T's slices;
   5. **patch the restored world from the ledger:** each hold's status and revision, credits and cargo come from the ledger, not from the slice. A ship whose hold the ledger shows as extracted or lost after T is set to match.
   6. resume. Effects that happen again after T carry keys the ledger has already seen, so they are refused and never paid twice.

**Lost on a crash (accepted by the owner):** up to `AMANN_RECORDER_KEEP` ticks of movement, and player commands given after T. Players re-issue them. A later option is to replay the command log from T, but that needs the deterministic replay work, which is not proven (weather and cross-shard claims are open).

**Not lost:** anything the ledger accepted. That includes ticks after T.

## 5. Expected gain (estimate, not measured)

Leaves the tick path:
- `validateCheckpointsMs`, ~25 ms;
- `proposalWriteMs`, ~14 ms;
- most of the journal, 10–40 ms;
- the checkpoint bodies no longer travel to the conductor.

That is roughly 50–75 ms of the 95 ms per tick at 72 ships. What remains is the workers' step and checkpoint build (in parallel across processes), the merge, and the ledger only on ticks with a value change. The ladder tool must be updated to measure the new path (section 7, R1).

## 6. Risks and open questions

- **Owner answers (2026-12-07):** Q1: one restore point per second, keep 5 (so `AMANN_RECORDER_EVERY_TICKS` defaults to 1 s of ticks and `AMANN_RECORDER_KEEP` to 5). Q2: check every restore point; the recorder also logs every tick's inputs for replay. Q3: yes. Q4: add inventory, crystals, crystallized parts and items on the planet.
- **Original questions:**
  - **Q1:** ring size: is `AMANN_RECORDER_KEEP` = 200 ticks (about 15 s) right?
  - **Q2:** check every slice, or every Nth?
  - **Q3:** is losing commands after T acceptable for now, or do you want the command-log replay sooner?
  - **Q4:** confirm the value list for the ledger: credits, cargo, holds, parts, ship ownership, receipts. Anything else?
- **The frame comparison check goes away.** Today the conductor checks that each worker's frame matches its checkpoint. The recorder has no frames. Options:
  - keep it as a sampled check in the recorder, with the worker also sending its frame every Nth tick;
  - or drop it.
  - Recommendation: sampled, every 100 ticks.
- **Bus load:** at 2 workers and ~11 KB per slice, that is about 290 KB/s on the local bus. This is fine for NATS, but at larger worker counts and ship counts the recorder group setting is needed.
- **A slow ledger slows ticks that carry value.** It only does so on those ticks, as today. If this shows in tests, those effects can be sent asynchronously with their keys, with the result shown as "pending" until the receipt arrives.
- **Save format change:** a new world format, so the owner needs a fresh data folder. Old worlds are not migrated (same rule as before).
- **Crash tests are required before trusting it.** These are the deferred list in `PENDING_WORK_2026-12-07.md`: kill the conductor, recorder, ledger and a worker, each at a bad moment, and check for no dupes and no lost value. **Run them only with the owner.**

## 7. Build steps (each one behind a setting; the old path stays until R5 passes)

| Step | What | Setting | Done when |
| :--- | :--- | :--- | :--- |
| **R1** | Recorder process; workers publish slices; conductor publishes tick records. **Shadow mode:** the conductor still does everything as today. Ladder and virtual-LAN tools report recorder lag. | `AMANN_RECORDER=shadow` | The recorder keeps up at 72 ships, and its restore point matches the journal's. |
| **R2** | Conductor stops validating checkpoints and stops writing proposals; the recorder checks instead. Checkpoints are no longer sent in the CALCULATED reply. | `AMANN_RECORDER=on` | Tick time drops by the validate and proposal costs; the recorder reports no failed checks. |
| | *As built (build 62):* recovery still reads the conductor's proposal until R3, so checkpoints stay in the CALCULATED reply and in a slimmed proposal (no frame, no worker inputs). The full check runs every 100 ticks (`AMANN_FRAME_CHECK_EVERY`) and on recovery. Commands are completed in one transaction per tick. | | |
| **R3** | Per-tick journal commits leave the tick path. Command binding moves into conductor memory, and the tick record goes to the recorder. Recovery reads the restore point from the recorder. | same | A normal stop and start resumes from the recorder. |
| | *As built (build 63):* `AMANN_RECORDER=on`. Ticks that move value still run the full journal and cargo path; with mining that is most ticks, so R4 adds settling mining once per restore point. Recovery restores from `recorder.sqlite`, or from tick 0 if there is no point yet. See the pending-work notes for the known limits. | | |
| **R4** | Ledger: keyed effects, epoch fencing on every request, economy parts of the journal moved in, reconcile on restore (section 4). | `AMANN_LEDGER=keyed` | Unit checks show a replayed effect is refused and a restore patches holds from the ledger. |
| **R5** | Crash tests with the owner. Remove the old path only after they pass. | none | Owner signs off. |

Delegation (standing orders): Sonnet implements R1–R4; the main session reviews every diff; the owner runs R5. Only syntax checks and short checks run in this session (owner rule).
