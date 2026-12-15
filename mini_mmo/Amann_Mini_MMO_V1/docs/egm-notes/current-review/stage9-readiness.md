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
