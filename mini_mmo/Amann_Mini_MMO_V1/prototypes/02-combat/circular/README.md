> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Circular Drop bus/cargo integration

The isolated harness is now connected to the existing conductor behind an explicit opt-in flag. The ordinary game launcher remains unchanged. Existing `cargo-service.js` and `round.js` remain unconnected earlier candidates, not the tested service.

Run from repository root:

```sh
node --test prototypes/02-combat/circular/bus-protocol.test.js prototypes/02-combat/circular/cargo-store.test.js prototypes/02-combat/circular/journal.test.js prototypes/02-combat/circular/harness.test.js
```

The suite uses temporary SQLite files, the existing in-process bus, injected dropped replies, database reopen, one abruptly exiting child process, and an injected SQLite write failure. No real inventory or gameplay data is used. Final verified runtime: Node24.22.3; 28 tests passed. Node22, real NATS, Windows launcher, multiple combat processes and GPU performance are not certified by this suite.

| Module | Responsibility |
|---|---|
| protocol.js | Strict message validation, canonical IDs/hashes, authenticated role wrapper, bounded fragment assembly |
| contracts.js | Default test-grant validation; no general contract execution |
| cargo-store.js | Durable test custody/lots, atomic preparation/commit/abort, epoch checks, event delivery cursors |
| journal.js | Durable intent/order/attempt/decision/outbox; pending-to-applied status after receipt |
| harness-service.js | Bus-only adapters for the isolated stores |
| fixtures.js | Test assets, grants, contexts and deterministic transaction construction |

The journal and cargo store use different files. Cargo reuses `InventoryStore.operation` for atomic receipts, not the standalone mission simulation. Authority changes require an explicit supervisor action; the harness does not implement real host fencing. Worker finalize/rollback acknowledgements are explicit stubs. A recovered coordinator can finish an old immutable transaction with current authority; a stale sender cannot mutate or retrieve its receipt.

Test economy only: fixed one-credit mineral sale price, mineral units, default grants, known fixture holds. These are not final balance or general contract rules. Do not connect these handlers to public player traffic before the gateway/session, physical proof, NATS authorization and distributed recovery adapters are designed and verified.

Current interfaces: [harness contract](../../../docs/CIRCULAR_DROP_HARNESS_CONTRACT.md). Evidence and next integration boundary: [harness report](../../../docs/egm-notes/harness-review/REPORT.md).

## Opt-in existing-conductor fixture

Latest verification: 48 tests passed, zero skipped, on Node24.22.3/Linux with a real NATS2.11.8 broker. The earlier28-test result above describes only the historical isolated harness. Real worker phases and snapshots now replace its stubs in this gated path. [Full checkpoint](../../../docs/egm-notes/conductor-integration/REPORT.md).

Run the full suite with an installed NATS server binary:

```sh
CIRCULAR_NATS_SERVER=/absolute/path/to/nats-server node --test prototypes/02-combat/circular/*.test.js
```

Without that variable the three distributed tests skip; do not report a fully verified distributed run from that result.

For a local engineering fixture, run an isolated NATS broker, install the existing package dependencies, then set these variables in both gateway and conductor terminals (repository root):

```sh
export BUS=nats://127.0.0.1:4222
export NATS_PREFIX=amann.circular.fixture
export CIRCULAR_DROP=1
export CIRCULAR_DURABLE=1
export CIRCULAR_RADIATION=uniform-matched-v1
export CIRCULAR_DATA_DIR=/absolute/path/to/isolated-circular-data
```

Run `node prototypes/02-combat/gateway.js` in one terminal and `node prototypes/02-combat/play-shard-conductor.js` in the other. The conductor launches two combat workers and a separate cargo worker. Open the gateway on localhost:8080. Keep the broker private; this fixture does not certify production broker ACLs or player economic authorization.

Do not point at real inventory. Reuse the same directory only for compatible recovery. Preserve its journals/checkpoints/service trust; a killed conductor can leave a lock requiring verification of its dead PID before removal. Full snapshots have no retention policy yet. The current live adapter produces no economic effects: actual Rook mining/dropship/extraction outcomes are the next integration work. There is no completed downloadable gameplay loop at this checkpoint.

## Adapter audit follow-up

The follow-up suite passes60 tests, including real NATS. [Audit and fixes](../../../docs/egm-notes/conductor-integration/adapter-audit.md) record reply/checkpoint validation before commit and cargo recovery before world creation. The fixture currently validates its fixed admitted entity roster; a future versioned dropship manifest must explicitly replace that roster constraint before adding passengers.

Security boundary: server processes are trusted and run as the same OS user. The combat verification file excludes the supervisor token, but contains a conductor bearer credential; replies are not cryptographically authenticated. The fixture therefore does **not** contain a compromised combat process. Keep it private and use test assets only. Production requires separate OS/filesystem/broker permissions and verification without exposing signing credentials.

## Physical deployment test

The latest opt-in module adds dropships and three Rooks per pilot, physical sequential/timed unloading and passenger loss. Enable `CIRCULAR_DEPLOYMENT=manifest-v1` in both gateway and conductor in addition to the durable settings above, using a new isolated data directory. The lobby exposes unloading policy and teams. On Windows the separate root launcher `START_CIRCULAR_DEPLOYMENT_TEST.bat` prepares those settings on localhost:8082; run it from the complete repository. That launcher has not been executed on Windows here.

[Deployment contract](../../../docs/CIRCULAR_DEPLOYMENT_CONTRACT.md) and [72-test checkpoint](../../../docs/egm-notes/deployment-integration/REPORT.md). Mining, extraction and orbit are not connected. Fixed fighter-only checkpoint roster validation has been replaced by a versioned full manifest and family ownership table. Do not reuse old checkpoint files with a new source fingerprint or claim arbitrary worker scaling from this fixture.

## Rook mining test

Add `CIRCULAR_MINING=rook-v1` to the deployment configuration in gateway and conductor, using a new isolated data directory. On Windows, the separate root `START_CIRCULAR_MINING_TEST.bat` supplies these settings for localhost:8082. Windows execution and browser visual acceptance remain unverified here.

Rooks start with mining enabled, show committed hold totals and stop when full. Cargo owns all quantities and receipts; combat proves contact. Depleted crystals disappear and crashed ships produce mineral wrecks. No docking/extraction, orbit or spendable credits yet. [Mining contract](../../../docs/CIRCULAR_MINING_CONTRACT.md), [80-test evidence](../../../docs/egm-notes/mining-integration/REPORT.md).


### Extraction test extension

Run legacy\START_CIRCULAR_EXTRACTION_TEST.bat (it changes to the repository root itself). Dock Rooks within 85 units of their own dropship, then use Ascend. Arrival is confirmed only after a 12-simulation-second abstract test ascent and the remote-hit barrier. Use orbital unload/sell buttons; overflow remains aboard. Same-pilot pickup only. See docs/CIRCULAR_EXTRACTION_CONTRACT.md for authority, fixtures, limitations and rollback.
