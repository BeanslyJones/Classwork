> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# EGM Stage 7 design critic (architecture), 2026-12-09

One Sonnet reviewer; inputs: the handoff, both EGM reviews, and design doc sections 10-16. No code was read. The structure and style reviewers were skipped to save budget.

## Cross-cutting (Major)
There is no per-service scaling table. Add one before step 3, with these columns: service, what grows, cost per tick, ceiling, how it scales out, load metric.

## Bottlenecks, in the order they hit
| Where | Severity | Problem | Fix |
| :--- | :--- | :--- | :--- |
| Slice all-to-all swap | Blocker at 10k, Major at 1k | Every worker reads every slice, so traffic grows with the square of the worker count; JSON parsing lands on every tick; adding workers adds cost | Interest filtering is required in step 3; per-shard slices that each worker subscribes to as needed; a binary slice format as a setting; measure bytes and parse time in step 4 |
| Gateway | Major at 1k | One copy merges everything and sends to every player | N gateway copies, each with a player partition; per-player visibility filtering before 1k players, not at M7 |
| Ledger | Major at 1k, Blocker at 10k | One service for all value is the next conductor | Partition by account or shard; one owner's value handled idempotently per partition; only two-party trades cross partitions; report queue depth |
| Conductor acks | Major at 10k | Acks per shard would explode | Acks are per worker; optional per-machine ack aggregators; report ack time |
| Shard map | Major | A single writer and 1000+ versions | Store the map in a replicated key-value bucket; publish diffs; keep map keeper, placement, health and spawn separate |
| NATS / JetStream | Major | Recovery, inputs and swap all share one broker; no sizing | A message-rate budget per subject class; report broker lag; a clustering plan before M3 |

## Failure and consistency gaps
- **Hand-off mid-failure (Blocker for step 3).** Define the move as two-phase: prepare, then commit. The commit is one compare-and-set map write. The old worker owns the shard until the new owner acks. Add timeouts and rollback.
- **Hit claims rejected on a stale version get lost.** Retry them against the current map; make them idempotent by (tick, shooter, shot id).
- **Inputs.** Keep latest-wins level inputs apart from sequenced, acknowledged event inputs (fire, dock, trade).
- **Recovery stream.** Key it by shard, not worker, so it survives moves.
- **Ledger vs rewind.** Every value event carries (tick, worker, seq, map version). The ledger has a "world rewound to tick T" operation that voids pending events above T. State the maximum value lost per crash.
- **Value holds.** Write the escrow state machine. A held ship is a shard-level lock.
- **Spares and early warning.** The drain-rate cap is a setting. A spare must prove itself healthy before it takes shards.

## Deviations from MassDrift still to justify
- Shelving compact slices is the biggest one.
- Gravity placement stays off until `balance` is proven at scale, with a pass/fail comparison.
- Early warning, bursts and value tiers each need an alternatives section; none starts before M3.
- Small cells versus 72 shards: at 10k players this means about 1000 shards, so budget the cost of the map and the per-shard streams.
- The single ledger is our design, not MassDrift's; mark it as a deviation.

## Missing before step 3
1. The scaling table.
2. A hand-off brief that includes the failure protocol above.
3. Pass/fail numbers at 1k and 10k players: bytes per tick, p99 hand-off time and hand-offs per second, all as settings.
4. Measure whether today's JSON slices carry full state (this decides the standby question).
5. The intents store's key schema and the level/event split.
6. A cost-per-cell metric for placement.
7. The map keeper's design.
8. An alternatives section.

The step 4 simulation must cover every field step 6 adds to the save fingerprint, or a second data-folder wipe will be needed. Every threshold ("for example" or "to tune") becomes a setting with a default.
