> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Stage 9 — Codebase Details, Mode REVIEW

**Verdict: Phase B does not yet pass implementation readiness.** The proposed reuse is broadly sound, but transaction adaptation, authentication transport and recovery semantics still require implementation choices. Phases C–F were treated as explicitly deferred roadmaps, not executable plans.

Read receipts:

- Read persona `/workspace/scratch/320dc3fd102f/egm-reference/agents/codebase_details.md` and implementation-readiness standard.
- Read target `Classwork/docs/CIRCULAR_DROP_BUS_SPEC.md`, lines 1–196, with detailed scope 48–196.
- Read required owner resolutions, current handoff and prior consolidated report.
- Inspected `inventory/store.js`, `inventory/service.js`, relevant `PersistentMissions.settle`, `bus-nats.js`, in-process `bus.js`, both playable shard processes, `combat-checkpoint.js`, both circular candidates and `package.json`.
- Searched candidate imports/callers; no connection from other prototype JavaScript files was found.
- No edits, tests, runtime execution, memory/history retrieval or delegation performed.

## CB9-1 — Major: authentication contract has no specified compatible transport

Target: lines 56, 62, 172, 180. Source: `prototypes/shared/bus-nats.js:32,50–67`; `prototypes/shared/bus.js:32–47`; `prototypes/shared/inventory/service.js:23–27`.

The plan places credentials in transport metadata and requires authenticated roles. Neither existing bus exposes metadata to subscribers: handlers receive only decoded JSON, subject and reply address. The NATS adapter also supplies no explicit credential options beyond its URL/name connection configuration. Existing inventory authentication instead checks a JSON `serviceToken`.

Phase B’s allowlist contains neither bus adapter, and it does not define a new wrapper’s metadata representation or authenticated role binding. Implementers must choose between modifying shared transport, adding a wrapper, or embedding authentication outside the semantic JSON payload.

Fix: specify the precise adapter API and wire representation, secret/role binding and credential configuration, and identify its implementation file. Include equivalent authenticated context in the fault-injection bus. Ensure secrets are removed before `InventoryStore.operation`, which persists its request in generic events.

## CB9-2 — Major: InventoryStore.operation adaptation is incomplete

Target: lines 56, 80, 108–110, 120, 178. Source: `prototypes/shared/inventory/store.js:61–75`.

The existing primitive starts its own BEGIN IMMEDIATE, fingerprints the complete supplied `{kind,request}`, synchronously executes fn, and rolls back everything when fn throws. It also records both the operation receipt and an event containing `{request,result}`.

The specification does not say whether section-4 BEGIN IMMEDIATE belongs solely to this primitive or surrounds it; which exact request fields enter its fingerprint; how terminal business rejection becomes a durable return value rather than an exception that rolls back its receipt; or how existing generic operation events coexist with cd_events and which is externally replayable.

Fix: provide explicit prepare/decision adapter pseudocode: synchronous callback, sole transaction owner, immutable semantic request object, returned rejection envelope versus infrastructure exception, and separate internal/public event roles. Specify mapping of the primitive’s plain ID-reuse error to ID_REUSE.

## CB9-3 — Major: recovery epochs conflict with immutable retry identity unless separated explicitly

Target: lines 56, 78, 102, 110, 122, 125–131. Source: `prototypes/shared/inventory/store.js:63–69`.

Every request includes an epoch; cargo persists an epoch, rejects stale owners and fingerprints immutable retry requests. Recovery increments the conductor epoch, then must complete previously committed transactions. The specification does not determine whether a replacement conductor retransmits the old transaction epoch, sends its new epoch, or supplies both. Passing the changed epoch into the reused operation request causes ID reuse rejection; retaining only the old epoch conflicts with stale-owner rejection. The existing primitive does not solve this distinction.

Fix: separate immutable transaction-origin data from current authenticated sender/fence metadata; identify which epoch cargo compares and which fields enter the fingerprint. Define how a newly fenced conductor completes an older prepared transaction using the original decision/hash. Add a restart case that increments epoch between durable COMMIT and cargo application.

## CB9-4 — Major: specified identifiers can exceed the reused store’s hard limit

Target: lines 52, 78, 110, 145. Source: `prototypes/shared/inventory/store.js:9,62`.

The schema permits individual IDs up to128 characters but builds effect IDs from multiple IDs and extraction IDs from roundId, ship UUID and suffix. Such composite identifiers can exceed128 characters. Prepare and decision operation IDs must be distinct and deterministic, but their derivation is not specified. The reused store rejects operation IDs longer than128 characters.

Fix: distinguish external/component/composite ID limits and define bounded deterministic operation IDs, for example fixed prefixes plus SHA-256 of an explicitly canonical identity tuple. Retain constituents separately. Test maximum-length components.

## CB9-5 — Blocker: current worker duplicate behavior is inaccurately summarized

Target context: line16; related change at line119. Source: `prototypes/02-combat/play-shard-worker.js:27,41,46,59`.

The source summary says duplicate phase messages currently fault. Actual behavior is phase-dependent: after CALCULATE returns the worker to idle, a delayed duplicate APPLY is accepted without checking the previously applied tick. A repeated APPLY/CALCULATE pair can execute again. Immediate duplicate APPLY while busy and unmatched CALCULATE fault.

This severity follows the persona's requirement to classify contradictions of current code as Blocker; it is a narrow factual correction, not a claim that the design adopts the behavior.

Fix: replace with “duplicates can fault or re-execute depending on current phase; no durable phase-key deduplication.” Preserve proposed cache/hash guard and require a delayed duplicate pair after completed calculation in integration tests.

## Verified strengths

Schema4, synchronous receipt transactions and historical duplicate results are accurately described. Local mission settlement exclusion is correct. Conductor RAM queuing, hardcoded two-worker routing and transient NATS publication are accurately identified. Checkpoint serialization is correctly classified as local. Candidate files are explicitly proposed modifications. File actions are labeled Create/Modify.

Recommended next step: resolve CB9-1 through CB9-4 in a bounded Phase B adapter contract and correct the source summary before another readiness pass.
