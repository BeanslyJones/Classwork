# Step 3 proposals (2026-12-11): the four items to settle before the server spine

**These are proposals, not decisions.** Only the owner's answer in section 1 is a decision (ARC-076). Everything else needs the owner's approval, then goes into `docs/DECISIONS_REGISTER.md` first. Anything not from MassDrift is labelled [OURS - gap-fill]. Every number is a setting (CR-14); the defaults come from the step 4 test harness.
Sources: `HANDOFF_DESIGN_BRIEF.md` (HB) 4.1, 4.4, 5.2, 5.3, 9; `BUILD_ORDER_2026-12-11.md` step 3; register ARC-010, ARC-036, ARC-041; MassDrift transcript `Pasted text (2).txt` 13:34-15:21; first test round, `HANDOFF_2026-12-11.md` section 9.

## 1. Crash rule (owner decision 2026-12-11: ARC-076)
**Decision:** the world slows (the conductor waits for acks). Then the dead worker's slots resume on another worker from the last good tick, and the missed tick is not re-run for them. Nobody else rewinds. This is MassDrift's way and is what HB 5.2 already describes. A whole-world rewind can be added later as a setting to try in the harness; it is not built now.

What HB already covers: detection after `tick.ack.deadTicks` (3), the takeover list, loading from the recovery stream at or below `lastGoodTick`, applying claims by id with no duplicates, and a one-tick snap on the client.

**Still missing, proposed:**
1. **Ack after the store confirms [OURS].** HB 4.1 lets a worker ack before the recovery message is confirmed stored. Then "tick N is good" (ARC-010) can be true while tick N's recovery message was lost, and a takeover would load tick N-1 while a wreck or payout made at N already exists. Proposal: the worker acks only after the recovery publish is confirmed (`recovery.ackAfterStore`, default on). Cost: store latency lands inside the tick, so the harness measures it; if too slow, the setting is switched off and the harness shows the duplicate risk.
2. **Change packets live on a JetStream stream** with per-slot subjects (`change.<slotId>`, BO 3.4), not plain NATS, so a packet sent while a worker is dead is replayed to the new owner.
3. **Applied-packet marks** (HB 107): each recovery slice records, per source service, the highest packet sequence applied. The new owner skips anything at or below it. Every packet and claim has a unique id; a repeat is dropped.
4. **Side effects wait for last good tick** (ARC-010, unchanged): wrecks, payouts, contract steps and the journal only act on ticks at or below it.
5. **Harness checks to add** (HB section 10 lists the existing ones): kill a worker after it publishes slice N but before it acks; kill it after the recovery write but before the ack; kill it with change packets in flight; each must end with no duplicate money, wreck or hit.

## 2. Inputs store keyed by slot
The build order (step 3.4) keys inputs by `<slotId>.<shipId>`. Register ARC-036 still says `<shard>.<ship>`. Because a slot can now move on its own (ARC-022), a shard key would miss the latest input after a one-slot move.
**Proposal:** `<slotId>.<shipId>` is the key; ARC-036 is superseded by a new decision. One-off commands stay on per-slot subjects with one consumer per shard, as the build order already says.

## 3. Message formats [OURS - gap-fill]
No doc defines a common message. Proposed envelope for every message the services send, so nothing is guessed:
`{ id, source, schema, tick, applyAtTick?, slot?, ship?, body }`
- `id`: unique and stable across replays (derived from the item or event, not the tick; VAL-005).
- `source`: the sending service type and copy.
- `schema`: a version number so old and new copies can run together.
- `tick`: the tick it was made on. `applyAtTick` only on change packets.

Subjects, from the existing docs (names marked "proposed" are new):
| Subject | From to | Body |
| :--- | :--- | :--- |
| `raw_inputs` | gateway to validator | the client command, unchecked |
| `inputs.<slotId>.<shipId>` | validator to worker (key-value) | latest valid input, overwritten |
| `inputs.oneoff.<slotId>` | validator to worker | dodge, release, refocus; never overwritten |
| `change.<slotId>` | service to worker | one change to one ship, with `applyAtTick` (ARC-041) |
| `combat.sync.tick` / `combat.sync.ack.worker.<w>` | conductor and workers | tick number, `mapVersion`, `lastGoodTick` / done |
| `combat.slice.<w>` (core bus) and `combat.recovery.<shard>` (JetStream) | worker | the swap slice; the saved slice, 8 kept |
| hot log (proposed `value.<kind>`) | services to money and items | value events with life-based ids (VAL-005) |
| `interior.events` | interior world | short-retention events (BRD-004) |
| `player.<playerId>.>` | services to a player | board, balance, approvals, notices (ARC-056) |
The full field list for each body is written when its service is built; each lands in the register before its build step.

### 3b. Who listens, and how copies share the work [OURS - gap-fill, proposed]
A **queue group** (a durable shared consumer, for the JetStream streams) means all copies of one service share a subject: each message goes to exactly one copy. A message that every listener must see has no group.
| Subject | Who listens | Group or not |
| :--- | :--- | :--- |
| `raw_inputs` | validators | One shared durable consumer for all validator copies: each input goes to one validator (MassDrift: "combat validator") |
| `inputs.<slotId>.<shipId>` (key-value) | the one worker that owns the slot | No group. A single owner watches its own slots only; on a takeover the new owner's watch starts and first delivers the latest input per ship |
| `inputs.oneoff.<slotId>` | the worker that owns the shard | One consumer per shard, no sharing. Unacked commands are redelivered to the new owner |
| `change.<slotId>` | the one worker that owns the slot | No group. Stream is durable, so a new owner gets what the old one missed |
| `combat.sync.tick` | every tick-gated role: workers, collision, visibility (and the standby conductor, passive) | No group: everyone must hear it |
| `combat.sync.ack.worker.<w>` | the active conductor only (wildcard) | No group |
| `combat.slice.<w>` | other workers, collision, visibility, gateways, and slice-reading services (missile lock, environment, damage) | No group: each reader needs every slice it uses. Services split the reading by slot (for example missile lock by shooter slot), not by sharing messages |
| `combat.recovery.<shard>` | read on demand by a takeover worker, and by the journal | Not a live listener: read by sequence from the stream |
| `value.<kind>` (hot log) | money, cargo and item services; the journal | One shared durable consumer per service type, split by account so one account's events stay in order |
| `interior.events` | interior, crew and damage services | One shared durable consumer per service type |
| `player.<playerId>.>` | the one gateway that holds that player's connection | No group; subscribed when the player connects, dropped on disconnect |
**Which rows are MassDrift and which are ours (checked against the transcript, `Pasted text (2).txt`):**
- **MassDrift [MD]:** `raw_inputs` is read by a durable pull consumer shared by the validators (10:31). All pods subscribe to the tick start and the conductor subscribes to every ack with one wildcard (5:30-6:18). Slices have many subscribers: collision, visibility, gateways (6:30). A worker subscribes only to its own shard so other pods are not sent what they do not need (6:54). The recovery stream keeps 8 slices (13:34).
- **Ours [OURS - gap-fill], tested in step 4:** the per-slot subjects (`inputs.*`, `change.*`), the value and interior consumers, and the per-player subjects. They follow the same pattern as the MassDrift rows.
- **Rule (owner, 2026-12-11):** where MassDrift says how, do what MassDrift does. Where it is silent, the ours rows stand as the default and the harness tests them.

Every service type also follows the shared skeleton (BO step 3.8): its own durable queue, so a copy that dies leaves its work for the other copies (hand-over after 2 missed ticks).

## 4. Time budget per tick [OURS - gap-fill]
The tick is `tick.ms` (75). MassDrift's is about 400 ms, so 5.3 times less time for the same steps. Proposal: split the tick into stages, each given a share of `tick.ms` as a setting (`tick.budget.<stage>`), and fail a ladder step if the stages add up to more than the tick or any stage's p99 goes over its share.
Stages: tick start and acks, apply, calculate, swap and recovery write, visibility, collision, gateway fan-out.
**Defaults are not guessed here.** Step 4 measures real timings on the harness at 5 to 1,000 players, then the shares are set from those numbers, and the 4,000 and 12,000 steps (step 10) test them. If a stage cannot fit, the fallbacks are a longer `tick.ms` or the existing degrade steps (ARC-063), both settings.
**Conductor wait (owner question, 2026-12-11):** the conductor waits only for `tick.gatedRoles` (default workers, collision, visibility) and treats a worker as dead after `tick.ack.deadTicks` (default 3). Both are settings. The harness tests them and the owner revises.

## What the owner approves
- Section 1, items 1 to 5 (the decision itself is already recorded).
- Section 2: key by slot.
- Section 3: the common message envelope and subject table (approved 2026-12-11); the listener and group table 3b is approved on the rule "do what MassDrift does" (ARC-081).
- Section 4: stages as settings, defaults from step 4.
