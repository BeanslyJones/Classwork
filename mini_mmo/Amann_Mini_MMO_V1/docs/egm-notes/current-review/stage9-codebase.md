> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Stage 9 — Codebase Details Goldfish

Mode: REVIEW; uninterrupted single pass  
Target: `docs/HANDOFF.md:118–130`  
Verdict: **Does not meet the implementation-readiness standard.** Five Major findings; no verified Blocker contradiction within the target range.

**CB9-1 — Major: No enforceable file boundary or per-file implementation actions.**

Affected scope: `docs/HANDOFF.md:120–126`.

The seven steps name capabilities but supply no repository-relative Create/Modify/Delete allowlist. Context identifies some existing files, but neither establishes the full write scope nor assigns changes to their APIs. This fails the standard’s explicit file-boundary requirement. Report this once; missing proposed files are not separate nonexistent-reference defects.

Concrete correction: add a phase-by-phase list of exact paths, operation type, affected exports/handlers and intended changes, including migrations, configuration, UI, launchers and any shared test infrastructure. Explicitly classify existing `prototypes/02-combat/circular/round.js` and `circular/cargo-service.js` as candidates to retain, modify or exclude; their presence must not silently authorize adoption.

**CB9-2 — Major: Orbital UI and ledger reuse is unresolved across incompatible entrypoints and identity models.**

Affected scope: `docs/HANDOFF.md:120,123`.

“Inspect existing orbit UI and inventory APIs” leaves the adapter design to implementation. Verified alternatives have materially different contracts:

- `prototypes/02-combat/orbital-ui.js:19–20,45` invokes local mission methods and advances its own mission state.
- `prototypes/02-combat/persistent-server.js:14–24` creates cookie-based local test profiles and starter holdings; `:35–38` rejects non-loopback hosts; `:50–57` exposes mission-oriented endpoints; `:69–74` advances a separate local mission/combat loop.
- `prototypes/shared/inventory/service.js:8–25` offers a trusted-gateway bus protocol requiring a service secret, actor ID, operation ID and mission-specific arguments.
- `prototypes/02-combat/circular-lobby.js:34–36,45,57` maps transient tokens to seats and publishes only the admitted seat roster.

Consequently, reusing “the existing orbital UI and ledger” still requires choosing the UI, mapping token/seat to durable actor and ship identity, selecting a settlement interface, and preventing a second simulation authority. The handoff correctly acknowledges that persistence is separate; it does not supply the missing integration contract.

Concrete correction: identify the chosen UI components and exact trusted adapter; specify actor/seat/hull/hold/mission mappings, authenticated command routing, extraction payload and response schemas, pending settlement storage, and isolated test-profile provisioning. State which existing local mission controls and advancement paths are excluded from the shared battle.

**CB9-3 — Major: Durable distributed execution remains a test objective without a concrete change to the existing protocol.**

Affected scope: `docs/HANDOFF.md:120,125,128`.

The source confirms specific missing seams:

- `prototypes/02-combat/play-shard-conductor.js:60,66–68,112` accepts commands into an in-memory queue and drains it into APPLY.
- `:82–89` keys acknowledgements by phase/tick and shard, with timeout/fault throwing.
- `:90–99,111–124` fixes startup and dispatch to two workers and modulo-two ownership.
- `prototypes/02-combat/play-shard-worker.js:8–10,26–42,45–59` likewise fixes two owners and responds without a replacement generation or persisted replay cursor.
- `prototypes/shared/bus-nats.js:53–68` uses core publish/subscribe/request.
- `prototypes/shared/integration/combat-service.js:34–45` persists local mission commands, but that is a different authority path.

The target asks to prove fences, replay and compatibility without choosing the durable acceptance mechanism, defining a commit/fencing destination, or mapping it onto these handlers. “Designing additional-worker handoff tests” leaves the ownership transition itself undecided.

Concrete correction: specify the retained command path and exact durable store/stream, acceptance acknowledgement, ordering key, epoch validation, checkpoint contents/version, replay cursor, restart handshake and ownership-transfer protocol. Give explicit edits to conductor, workers and transport adapters, with phase gates before economic operations depend on them. Define compatible rollback tuples and rejection behavior rather than leaving compatibility as an adjective.

**CB9-4 — Major: Round lifecycle and physical-release ordering are still delegated to code design.**

Affected scope: `docs/HANDOFF.md:121,123`.

The active lobby only progresses from `open` to `boarding` to `active`: `prototypes/02-combat/circular-lobby.js:8,28,44–57`. Its returned API at `:77` has no round completion/reset operation. Current Circular Drop spawn logic creates one fighter per seat at `prototypes/02-combat/sim.js:445–462`.

The plan asks implementers to “define” ordering and pause semantics, rather than supplying them. It does not map independent menu access, ship extraction, pilot departure, readiness and reconnect state onto the existing lobby/session API. Although the context establishes gameplay principles, it does not resolve exact authoritative transitions, simultaneous events or message schemas.

Concrete correction: specify a transition table with state owner, preconditions, event/tick boundary, persisted fields and emitted messages. Define manifest contents and UID mapping; first/second/third unload eligibility; collision/release/destruction ordering; disconnect/rejoin handling; readiness invalidation; and the all-finished/all-ready reset. Bind those transitions to concrete handlers and expected assertions.

**CB9-5 — Major: Mining/cargo implementation lacks the numeric representation and cross-owner transaction contract required by existing persistence.**

Affected scope: `docs/HANDOFF.md:122–124`.

The context assigns cargo authority and states conservation requirements, but neither the target nor its context chooses the grant/reservation protocol or compatible mineral representation. Existing persistence requires integer quantities and mass (`prototypes/shared/inventory/store.js:29–35`) and fingerprints the entire operation request (`:61–75`), rejecting changed-payload reuse. These constraints matter for fractional beam production, retrying an extraction and rounding odd-valued wreck conversion.

Two existing, unconnected candidate files make the design choice concrete rather than hypothetical:

- `prototypes/02-combat/circular/round.js:75–77` generates fractional mineral effects.
- `prototypes/02-combat/circular/cargo-service.js:36–39` serializes stock and capacity in one JSON world aggregate; `:47` floors wreck conversion; `:49–56` posts extraction and checkpoint state in the same operation.
- Focused import searches found no connection from current launcher/server/conductor/worker paths to those modules.

Their presence does not establish shipped behavior, and their decisions should not be silently inherited as approved implementation.

Concrete correction: select the authoritative data model, units and rounding policy; specify beam rate/range/falloff and interruption rules for the admitted slice; define reservation/grant/commit/reconciliation messages across crystal and hold owners; and pin immutable retry payloads. Document how fractional carried stock becomes the existing ledger’s integer items, how destroyed cargo is conserved, and how contract lookup failure preserves pending settlement. Include exact expected balances for competing grants and each crash boundary.

Read receipts:

- Read the complete canonical `agents/codebase_details.md` and `resources/document_standards/implementation-readiness-standard.md`.
- Read `docs/HANDOFF.md:1–130`; audited only `118–130`.
- Read all five checkpoint context files: notes README (56 lines), interview (389), assembled review (1,530), archived handoff (341), manifest (240). Large output truncations were recovered with narrower reads.
- Read the checkpoint solely for target/context identification; did not read other current-review reports.
- Performed focused source inspection of the launcher, lobby, spawn logic, conductor/worker protocol, NATS adapter, orbital UI, persistent host, inventory service/store, local combat service, renderer gating and the two existing circular candidates.

Failure and evidence limits: no missing required local source, failed command or unrecovered output truncation prevented this review. Source inspection was focused, not a full repository audit. No tests, services, edits, commits, history or memory operations were performed. No runtime, performance, migration or distributed-recovery success is claimed.

Recommended next step: turn these five implementation choices into a bounded per-file specification before treating lines 118–130 as executable implementation instructions.
