> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Stage 9 — Implementation readiness review

**Mode:** REVIEW  
**Scope:** `docs/HANDOFF.md:118–130`  
**Verdict:** **FAIL against the implementation-readiness standard.** The sequence is a useful roadmap with meaningful acceptance scenarios, but it still delegates implementation design. Four Major findings remain. This does not block independent source inspection and specification work or imply that every future production feature must be designed now.

## IR9-1 — Major: no enforceable file boundary or executable phase checkpoints

**Affected scope:** `docs/HANDOFF.md:120–126,130`.

**Target evidence:** Step 1 says “Pin the existing launch paths, command/renderer fixtures and bus contracts” and “Inspect existing orbit UI and inventory APIs.” Subsequent steps identify systems rather than exact files and changes. None provides a create/modify/delete allowlist, per-file instructions, or the condition that makes each intermediate phase buildable and testable.

**Source evidence:** `implementation-readiness-standard.md:29–35` requires exact repository-relative paths and precise changes for each file; lines 22–23 require stable, buildable, testable phases. Context provides orientation rather than a current change plan: `docs/HANDOFF.md:29–35` names present entrypoints and limitations, while `docs/HANDOFF_2026-11-22_ARCHIVED.md:72–108` is explicitly a historical code map.

**Implementation hurdle:** A fresh implementer must decide where mode state, new commands, cargo ownership, persistence adapters and tests belong, and where each safe implementation increment ends. Naming likely existing files elsewhere does not establish which changes are authorized.

**Correction:** Turn the immediate module/interface checkpoint into a bounded deliverable with exact output paths and completion criteria. For each subsequent implementation phase, provide an explicit file allowlist, symbols/interfaces to change, configuration activation, prerequisite artifacts and exit checks. Keep unrelated refactors and additional dependencies outside that list. Unspecified later phases can remain a roadmap, provided they are not presented as immediately executable tasks.

**Strongest counterargument:** This is intentionally a concise handoff, and source discovery is its first task. That makes it suitable for directing discovery, but not sufficient to pass the selected detailed implementation standard. A linked, current implementation plan would resolve this without expanding the handoff itself substantially.

## IR9-2 — Major: the lifecycle tests depend on undecided execution ordering and fixture configuration

**Affected scope:** `docs/HANDOFF.md:121–122`.

**Target evidence:** Step 2 explicitly instructs the implementer to “Define the simulation-time ordering and pause semantics in code/contracts.” It requires carrier destruction on a release boundary, but supplies no ordering rule for that boundary. Step 3 adds contested mining, damage, destruction and replay without defining their relative commit order. Context at `docs/HANDOFF.md:46` still says to “choose a documented Rook-equipped test manifest.”

**Source evidence:** `implementation-readiness-standard.md:14–18` disallows leaving design choices to the implementer. The preserved assembled review at `docs/egm-notes/Amann_Assault_EGM_Review_2026-11-26.md:1495` explicitly records simultaneous destruction/release and claim/destruction/extraction ordering as open contract work. Its line 1519 supplies useful historical release checks—immediate first release and 60/120-second boundaries—but does not choose the simultaneous-event outcome. `docs/HANDOFF.md:45,48,68` already settles physical unloading, independent departure states and whole-planet/window pause; those decisions should not be reopened.

**Implementation hurdle:** Two implementations can satisfy the prose while disagreeing about whether a passenger escapes on the destruction tick or whether a mining grant survives destruction. A manifest also determines whether the three-unload and mining tests can actually run.

**Correction:** Before the lifecycle phase, specify one concrete test manifest with hull identifiers, passenger count, Rook equipment and capability settings. Document the authoritative tick phases and tie-break order for release, damage/destruction, mining grants and extraction; define the paused-clock behavior for unloading. Attach expected before/after states to boundary tests, including immediate/60/120-second releases, duplicate release requests and carrier destruction on the selected boundary. Preserve settled gameplay distinctions.

**Strongest counterargument:** The owner delegated engineering ordering, so an engineer is authorized to choose it. Authorization is not the same as a predetermined plan: delegated choices belong in the module/interface specification before this phase passes the zero-decision rule.

## IR9-3 — Major: economic durability and recovery requirements are invariants without a selected protocol

**Affected scope:** `docs/HANDOFF.md:122–123,125,128`.

**Target evidence:** The sequence says “Add … the cargo authority seam,” keep extraction and pending settlement durable, prove ownership fences and checkpoint compatibility, and restore only a compatible binary/schema/checkpoint/input cursor/receipt watermark. These are correct constraints, but it does not select the record schemas, API operations, transaction boundaries or recovery transitions that implement them.

**Source evidence:** `docs/HANDOFF.md:89,92,98` identifies separate cargo and settlement authority and lists required contract metadata; it does not instantiate those contracts. The provided assembled review at `docs/egm-notes/Amann_Assault_EGM_Review_2026-11-26.md:394–402` distinguishes the historical volatile playable command path from separate local SQLite durability, and lines 451–459 explain why operation IDs alone do not serialize two distinct grants against one hold. These are historical source-inspection reports, not fresh code verification. The standard at lines 14–18 and 34–35 requires the protocol decisions and data transformations to be predetermined.

**Implementation hurdle:** An implementer must still choose how capacity is reserved, when crystal stock is consumed, where pending cargo/extraction is stored, what acknowledgement means and how a replacement owner rejects stale commits. The general rollback instruction cannot be executed without knowing the compatibility check and the handler for pending operations.

**Correction:** Specify only the protocols needed for this slice: concrete grant/reservation and extraction/receipt schemas; authoritative writers and ordering keys; acceptance and commit boundaries; retry identifiers; behavior after loss/destruction; durable pending records and reconciliation; owner-generation validation; checkpoint version/cursor rules. Identify the selected existing persistence adapter or new bounded dependency explicitly. Provide failure fixtures at each chosen commit boundary with exact stock, hold and receipt outcomes. Co-location is acceptable if its transaction boundary is documented and the separate-deployment interface remains explicit.

**Strongest counterargument:** Existing inventory transaction semantics may already supply much of this, and a distributed coordinator could be unnecessary. Agreed: trace and adopt that existing boundary where applicable. The defect is that the plan has not selected or mapped it, not that it lacks a particular new technology or production-scale architecture.

## IR9-4 — Major: “approved minimum” does not define an executable radiation/window acceptance scope

**Affected scope:** `docs/HANDOFF.md:124`.

**Target evidence:** Step 5 requires “the approved minimum radiation/window and pause behavior” without enumerating the enabled combinations or their fixture parameters. Earlier text at `docs/HANDOFF.md:64` explicitly leaves the full native/core/emitter composition table open. Lines 66–68 establish gateway passage, capability and a 20-minute available/20-minute unavailable window, but do not turn them into a bounded executable fixture.

**Source evidence:** `docs/egm-notes/Master-interview-v15.md:358–362` confirms 17% and visibility while leaving remaining composition and HUD work open. Lines 156–162 establish starter-beam penalties, arrival-before-closure and the slice window; lines 186–197 establish the repeating schedule, same-native-radiation start and coordinated pause. The standard at lines 14–18 prohibits silently filling unspecified cases.

**Implementation hurdle:** The implementer must decide which radiation combinations can occur, how their effects are computed and which physical/schedule boundary qualifies extraction in the initial slice. “Minimum” can be interpreted as excluding required behavior or as demanding unresolved broader functionality.

**Correction:** Add an explicit slice configuration and acceptance table: enabled native/core/emitter cases and exact effective values; handling that prevents admission of undefined combinations; initial schedule origin and authoritative time; concrete extraction eligibility/crossing predicate for the test geometry; and expected outcomes immediately before, at and after closure and through a weather pause. If a required case still needs a gameplay decision, isolate that dependency without delaying unrelated interface work. Do not require the full future weather, supply or insurance system.

**Strongest counterargument:** The owner decisions and latest-wins precedence already define much of the minimum. They do settle many values and behaviors. They do not choose the bounded enabled configuration or supply the missing composition cases, so the implementation cannot safely infer those details.

## Positive observations and scope limits

The sequence explicitly preserves original rendering and R15, requires physical unloading, covers concurrent cargo grants and repeated settlement, protects committed transactions during rollback, and allows undefined contract templates to be deferred. These are substantive strengths. Performance parity is correctly withheld until thresholds are agreed; no numerical budget should be invented during this review.

No finding requests renewed approval for already settled 50% wreck conversion, 17% harmful effectiveness, whole-planet pause, independent extraction or the distinction between menu access and personal departure. No runtime or source-code defect is asserted from this document-only audit.

## Read receipts and failures

Read in full: canonical implementation_readiness persona; implementation-readiness-standard (37 lines); target (130 lines, findings restricted to 118–130); checkpoint scope metadata only; all five context files (README 56, interview 389, assembled review 1,530 including appendices, archived handoff 341, manifest 240).

**Read failures:** Initial combined output was truncated. Affected documents/ranges were subsequently reread in bounded outputs; no required input remains unread. No other current-review reports were read. No edits, tests, services, commits, repository-history inspection or memory lookup occurred.

**Recommended next step:** Produce the bounded module/interface specification and file-level phase plan, then carry forward these four findings to the relevant implementation gates.


---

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


---

# Stage 9 Style review

Completed in REVIEW mode, uninterrupted single pass. Scope: `docs/HANDOFF.md:118–130`. Canonical persona: `egm-reference/agents/style.md`; no separate style standard supplied.

Two Nit findings; no Major or Blocker findings.

**SY9-1 — Nit — Acceptance wording uses an undefined quality criterion**

Affected scope: `docs/HANDOFF.md:124`.

Exact evidence: “Full supply/insurance system need not block the core slice; default allocation must still be explicit and safe.”

Style rationale: “Safe” does not identify an observable allocation outcome. The surrounding document already supplies concrete criteria: confirmed unencumbered cargo defaults to the extractor, and a failed contract lookup does not establish default entitlement (`HANDOFF.md:57`). Repeating those criteria, or directly referencing them, would make the acceptance instruction verifiable.

Suggested wording: “Full supply/insurance need not block the core slice. Apply the allocation rule at line 57: award confirmed unencumbered cargo to the extractor and keep failed contract lookups pending.”

Rubric action: **CALIBRATE** the acceptance criterion to named outcomes. This is imprecise requirement wording, not an unsupported claim that behavior already exists.

**SY9-2 — Nit — Release instruction asks for subjective characterization**

Affected scope: `docs/HANDOFF.md:126`.

Exact evidence: “Package the complete Windows tree with its launcher, revision and honest limitations”.

Style rationale: “Honest” describes the writer’s conduct rather than the release information the reader needs. Name the information to include so someone can check the package: known missing behavior and acceptance checks that have not passed. The current handoff’s distinction between admission/fighter-spawn tests and pending gameplay/distributed/performance checks provides the relevant model (`HANDOFF.md:32–37`).

Suggested wording: “Package the complete Windows tree with its launcher, revision, known missing behavior and acceptance checks that have not passed”.

Rubric action: **CALIBRATE** the release-note requirement to observable contents.

The scoped sequence describes future implementation and tests; it does not claim those tests passed. Its caveats about unsupported contract admission, isolated inventory, distributed readiness, branch publication and compatible rollback each affect a concrete implementation, release or operator decision. They do not warrant DROP or RELOCATE findings.

Read receipts: fully read canonical style persona; checkpoint scope/context; target all 130 lines (findings confined to 118–130); all five required context files (README 56 lines, interview 389, assembled review 1,530, archived handoff 341, manifest 240).

An initial combined context output was truncated; the affected longer documents were subsequently read in bounded chunks. No remaining read failure. No other current-review report read. No files modified, tests/services run, commits made, or memory/history retrieved.

Recommended next step: retain both findings as editorial Nits when assembling the stage 9 report.
