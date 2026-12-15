> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Existing-conductor integration checkpoint

November 26, 2026 (owner timezone). Engineering evidence, not a whole-project EGM readiness clearance.

## Result and boundaries

The existing two-worker conductor now has an opt-in durable Circular Drop adapter and an independently running cargo worker. Original flag-off combat remains available. This is a correctness fixture using uniform matched radiation, not the completed physical dropship/mining/extraction/orbit mode. START_CIRCULAR_DROP.bat is unchanged and still starts the previous admission scaffold.

The bus carries authenticated service requests; separate SQLite journals own durability. Core NATS alone does not retain accepted work. Cargo owns lots and custody; combat owns simulation; the coordinator owns durable tick decisions. General contracts remain a separate future module, with no per-frame contract RPC. Empty economic ticks make no cargo prepare/decision request.

## Implementation evidence

| Boundary | Source and evidence |
|---|---|
| Existing conductor integration | `prototypes/02-combat/play-shard-conductor.js`: explicit CIRCULAR_DURABLE gate, same two combat processes, committed-frame publication, pause/recovery |
| Durable decision | `circular/coordinator.js`: immutable proposal on disk before decision; cargo receipt and both worker finalizations before publication |
| Journal outcome | `circular/journal.js`: attachOutcome allocates economic sequence only for actual effects; latestCommitted supplies recovery cursor |
| Actual simulation checkpoint | `circular/checkpoint.js`, `worker-runtime.js`: typed arrays, nonfinite values, RNG, projectile ownership/free order; rebuilt grids; duplicate/rollback phases |
| Cargo process | `circular/cargo-worker.js`, `runtime-host.js`: independent database and process; supervisor authority change before recovery traffic |
| Gateway presence | `server.js`, `circular/gateway-seats.test.js`: query existing connected seats after conductor recovery |
| Distributed verification | `circular/distributed.test.js`: actual NATS broker and actual workers, replacement/restart and lost receipt tests |

Paths in the table are relative to prototypes/02-combat unless stated otherwise. Canonical isolated economic contracts remain in [the harness contract](../../CIRCULAR_DROP_HARNESS_CONTRACT.md); this stage replaces stub worker acknowledgements with actual simulation phase acknowledgements in the opt-in path.

## Verification

- [Full test log](tests.txt): 48 passed, zero failed/skipped, including three real-NATS tests. Node24.22.3, nats client2.29.3, NATS server2.11.8 on Linux.
- [Original server tests](server-tests.txt): passed with SEATS=2.
- [Lobby tests](lobby-tests.txt): 1/3/4/8 pilots passed. Initial concurrent run failed the single-pilot spawn-position assertion because simulation advanced during HTTP admission. The test now pauses before asynchronous admission; production movement was not changed.
- Real-NATS test1 kills one combat worker, observes replacement and resumed ticks, then cleanly restarts the conductor and verifies monotonic recovery and connected-seat resynchronization.
- Real-NATS test2 injects a trusted test economic outcome, drops the committed reply and reopens coordinator/journal. Recovery produces one transaction/event and one mineral unit. This proves the transaction seam, not gameplay mining contact.
- Real-NATS test3 runs the original flag-off two-worker conductor and verifies frames without cargo heartbeats.
- Official Linux NATS archive SHA-256 verified against release checksums: `397a6deffb5533e160de0cca322bc3dcaec7fb7282d66a3dfa87a9c183152ad1`.

Initial focused independent design findings required full phase keys, actual 30Hz dt rather than barrier pacing, complete checkpoints, grid rebuilding, and projectile ownership on pool growth. These were addressed and tested. A final independent code audit did not complete because the reviewer hit its usage limit; final integration corrections and combined tests were performed by the primary agent. Do not promote this checkpoint to an independent EGM PASS.

## Remaining gates and rollback

- Full snapshots are persisted each tick; retention/compaction and sustained disk/bus load are not solved. No four-human GPU/performance parity claim. Windows and Node22 remain untested.
- Checkpoints pin Node/V8 and relevant source hashes. Incompatible recovery fails closed; do not discard databases to bypass it.
- Single-host exclusive conductor lock; SIGKILL can leave a stale lock. Verify that the recorded process is dead before operator removal. No multi-host election, warm-spare handoff or arbitrary shard repartitioning.
- Current fixture retains two combat workers and 1–8 seats. Production independent scaling is a requirement, not demonstrated by this fixture.
- No public economic command route, production broker ACL certification, durable gateway acceptance receipt, gateway-restart session restoration, real mining outcome producer or orbital settlement integration.
- Existing cargo-service.js and round.js remain unconnected old candidates. No live weather, AI or final descent presentation in this fixture.
- Stop mode admission and pause/drain accepted work before reverting. Preserve all journals, receipts, trust and checkpoints; restore compatible code/runtime. Disabling the flag is suitable for a separate legacy session, not permission to abandon an active economic history.

Next: independently audit this bounded adapter, then connect physical dropship manifests/unloading and Rook mining outcomes through these existing ownership boundaries. Keep extraction settlement gated until its durable receipt path is verified.
