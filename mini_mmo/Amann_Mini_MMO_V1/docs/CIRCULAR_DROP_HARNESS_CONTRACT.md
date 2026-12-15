> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Circular Drop isolated harness contract

This is the executable harness boundary, not an enabled game service. It consolidates the final signatures in the bus specification. Existing R15 and the two unfinished candidates remain unchanged. New files are `protocol.js`, `contracts.js`, `cargo-store.js`, `journal.js`, `fixtures.js`, `harness-service.js`, `bus-protocol.test.js`, `cargo-store.test.js`, `journal.test.js`, `harness.test.js`, and `README.md` under `prototypes/02-combat/circular/`.

## Shared implementation conventions

Synchronous storage methods return `{v:1,ok,status,operationId,revision,result,error}` with null for absent values. Expected errors return REJECTED and error code; internal errors throw so tests expose them. Protocol validators throw `ProtocolError(code)`; the transport wrapper catches only known ProtocolError, never logs credentials. Export from protocol.js: `canonical`, `hash`, `hid`, `id`, `integer`, `exact`, `assert`, `ProtocolError`, `ok`, `fail`, `validateTxn`, `validateDecision`, `serve`, `send`, `fragmentTxn`, `createAssembler`. Store modules may use these helpers; validation errors are caught at public storage boundaries. `hash` hashes canonical JSON; `hashBytes` hashes raw bytes. `ok(status,result,revision=0,operationId=null)` and `fail(code,result=null,operationId=null)` define the common wrapper.

`openCargoStore(path,{economyId='circular-test-v1',planetId='planet-1',partitionId='cargo-1'}={})`. Database tables/transaction semantics follow Appendix B; table rows may use validated JSON record columns with independent SQL keys and UNIQUE constraints. This harness deliberately proves transactional behavior, not a final query/index layout. InventoryStore.operation owns cargo transactions. Normalized public entity keys and economic sequence uniqueness are required; do not collapse all durable state into the candidate's mutable world JSON.

`openJournal(path,{economyId='circular-test-v1',planetId='planet-1',partitionId='cargo-1'}={})`. Uses its own SQLite WAL/FULL file with command, allocation, attempt and outbox records; never opens cargo file. No worker process takeover or persistent gateway session service in this harness. Conductor and gateway contexts are verified transport identities; actorId is filled by trusted gateway. Epoch authorization for economic commits is enforced by cargo; journal single-process ownership is a harness precondition, not a distributed election claim.

## Canonical methods

| Owner | Method |
|---|---|
| Journal | acceptIntent(intent,ctx), getResult({v,actorId,requestId},ctx) |
| Journal | allocateAttempt({v,allocationId,roundId,tick,commandSeqs,hasEconomy},ctx) |
| Journal | prepareTick({allocationId,input,txn},ctx) |
| Journal | decideTick({roundId,tick,attemptSeq,decision,preparedHash,result},ctx) |
| Journal | ackDelivery({txId,economicSeq,receiptHash,receipt},ctx), acknowledgeWorkers({roundId,tick,attemptSeq,phase},ctx), recover(), close() |
| Cargo | bootstrap(fixture,ctx), activate(activation,ctx), prepare(txn,ctx), decide(decision,ctx) |
| Cargo | read({actorId,assetIds},ctx), resolveDefaultGrant({economyId,roundId,holdIds},ctx) |
| Cargo | eventsAfter({consumerId,afterSeq,limit,pageId},ctx), ackEvents({consumerId,throughSeq},ctx), cursor({consumerId},ctx), close() |

Public method receipts are always envelopes; preparedHash hashes the prepared result excluding its own field, never wrapper. ackDelivery receives the full cargo response envelope; receiptHash=hash(receipt). Journal compares receipt.result fields with its durable decision before acknowledging.

Allocation returns `{allocationId,roundId,tick,attemptSeq,economicSeq,txId,originEpoch}`; originEpoch is conductorCtx.authorityEpoch frozen on allocation. Caller constructs effects then prepareTick validates all returned identifiers. `input` holds commandSeqs, dtMicros, weatherVersion and workerInputHashes; fixture dt=75000. Intent action args exclude server-assigned workerId, effectId and order. Effects reference initial transaction revisions and mutate staged records in canonical order. A rejected prepare consumes its allocated economic sequence only after ABORT decision.

Committed cargo receipt.result is `{txId,economicSeq,semanticHash,preparedHash,decision,revision,effects,revisions}`; status COMMITTED or ABORTED. ABORT preparedHash may be null; COMMIT must match prepared result. Journal permits ALLOCATED->ABORT. ABORT before any Txn exists uses `semanticHash:null,preparedHash:null`, accepted by cargo only if no prepare exists for that slot. A different txId for the consumed sequence returns SEQ_REUSE. No late prepare may revive that tx; it returns ABORTED by finalized tx/sequence rather than matching a nonexistent Txn hash. The abort decision itself still has an immutable hash. An already PREPARED transaction must be aborted with its real Txn semanticHash. COMMIT is never legal without a prepared result.

## Transport and fragment rules

`serve(bus,subject,trust,handler,roles)` authenticates the outer `{auth,payload}` envelope, binds sender role from trust and calls handler(payload,ctx). Every subject has an explicit role allowlist. Service wrapper handlers never call raw mutations on user payload without storage validation. ctx token is omitted. Internal direct method calls in unit tests use the same trusted-role context shape.

`fragmentTxn(txn,chunkBytes=32768)` returns ordered fragment payloads. `createAssembler({prepare,authorize,clock=Date.now})` returns `{accept(fragment,ctx),clear()}`. authorize(ctx) checks live cargo authority BEFORE buffer inspection, including duplicate fragments. Full hash is canonical Txn SHA256, raw chunk hashes use hashBytes. index is zero-based, 0<=index<count. Every accepted incomplete fragment returns PENDING with receivedIndexes sorted and complete:false. Incomplete fragments never reserve or mutate cargo. On completion txId must equal parsed Txn.txId, not merely any self-consistent JSON hash. One buffer per partition; another tx gets BUSY until completion/expiry. No overwrite. Duplicate identical fragments are accepted, conflicting duplicates ID_REUSE. After completed buffer is freed, retries may reassemble the same payload and receive the same durable prepare receipt; no requirement to cache completed payload forever. Never allow an old sender to complete a buffer after authority changed.

The harness-service module exposes `attachHarnessCargo(bus,store,trust,partitionId)` and `attachHarnessJournal(bus,journal,trust)` returning unsubscribe/cleanup functions. Cargo handles prepare/fragment/decide/read/events.get/events.ack/events.cursor and admin bootstrap/activate. Journal handles intent/result.get. Tick coordination in the harness calls journal methods through the trusted conductor stub; the live conductor remains untouched.

## Event consumer acknowledgment semantics

The test event stream is complete and unfiltered for each registered consumer. A new consumer must request afterSeq=0. A new page may request afterSeq <= highestReturnedSeq; requesting a future offset returns INVALID_CURSOR. Responses contain contiguous sequence numbers starting afterSeq+1, with limit<=256. Thus highestReturnedSeq records a contiguous delivered prefix. ACK cannot skip undelivered events. Fresh pageId observes new events; retry pageId is immutable and never moves cursor backward. Invalid ACK receipt is terminal under its deterministic ID; consumers must not retry a previously rejected cursor as if its status changed. Current cursor() is authoritative, old ACK/page receipts are historical.

## Harness-only acceptance

Four gates: (1) missing/reordered/conflicting fragments and dropped replies; (2) journal COMMIT -> pending, process/storage restart -> cargo receipt -> applied; (3) same lot identity for repeated mining and atomic rejection of overlapping grants, with conservation; (4) event/ACK replay and restart preserve contiguous monotonic cursor. Also cover epoch replacement, capacity race, extraction retention/unload, rescue beneficiary, sale retry, loss conversion and old-owner rejection.

Use local temporary SQLite files and the existing in-process bus with injected loss; no HTTP/player frontend, real NATS/worker takeover, production inventory or launch script changes. A passing harness does not certify these deferred integrations. Runtime availability is Node24 in this workspace; Node22 compatibility must be separately reported if not exercised.

Worker-stub completion is explicit: acknowledgeWorkers phase is ROLLBACK after ABORT or FINALIZE after COMMIT. Next allocation requires this acknowledgement plus economic delivery ACK if applicable. It is a trusted harness stub, not a production worker-recovery claim. recover returns undecided attempts, pending outbox decisions and awaitingWorkers separately.


## Implemented receipt details

Prepared result includes `deletedLots` in the hashed public plan; commit removes those lots atomically. Event revision maps include deletion/tombstone revisions. Additional errors used by the isolated adapters include IDENTITY_MISMATCH, INVALID_ECONOMY, RECEIPT_MISMATCH, PREPARE_REQUIRED, COMMAND_ASSIGNED, INVALID_TICK and REVISION_CONFLICT; the last is the starting-asset-revision rejection. Stored schema identity is checked before any initialization, and mismatch fails closed without resetting metadata.

Admin bus payload is `{action:'bootstrap'|'activate',request}` under supervisor authentication. Consumer/page reads return status OK; durable failures return REJECTED. Journal decideTick takes the prepared response's result object (not its wrapper); ackDelivery takes the complete committed receipt wrapper. A harness gateway is a trusted identity boundary, not an implemented public session service. These details are exercised by harness.test.js.

Verification:28 harness tests passed on Node24.22.3; see the focused harness report. No whole-plan or live deployment readiness is claimed.
