> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Stage 7 — Design Critic

Mode: REVIEW. Single pass, read only. Findings target `Classwork/docs/HANDOFF.md`, lines 1–117.

**Verdict: revise before treating this handoff as a complete feature specification. Two Major findings; no Blocker findings.** The preservation boundaries, authority separation and disclosure of unimplemented capabilities are sound. Independent interface and baseline work can proceed.

## D7-1 — Major: alternatives are preserved historically but not evaluated for the current architecture

**Affected scope:** `docs/HANDOFF.md:81–98`, particularly lines 89, 96 and 98.

**Evidence:** The handoff assigns live cargo to independently deployable workers, requires fenced recovery and mandates durable critical events. It does not compare viable implementations of those boundaries or explain why a particular approach should be selected. Line 98 explicitly says to document each bus contract later. The historical assembled review acknowledges that a stream versus database/outbox is an implementation choice requiring compatibility evidence; it does not resolve that choice. Historical rejection of wholesale Task012 replacement addresses a different, owner-constrained alternative.

**Finding:** The feature standard’s mandatory alternatives evaluation is missing for the current design. Naming responsibilities and listing implementation requirements does not establish the trade-offs between viable ways of providing them. A new implementer can reasonably choose substantially different transaction and operational models while claiming to follow this handoff.

**Recommendation:** Add a short alternatives section covering at least the critical durability/custody seam. Compare a durable stream with checkpointed consumers against an authoritative database/outbox, and compare initial co-location of cargo authority with separate deployment. State compatibility, crash-recovery, coordination and operating-cost trade-offs. Select a provisional approach or identify the bounded source investigation that will select it before dependent integration. Do not reopen the owner’s R15 preservation requirement.

**Strongest counterargument:** This is a concise implementation handoff, not a detailed architecture decision record; the document explicitly schedules interface work next. That supports keeping the comparison short or linking a specific decision record. It does not meet the supplied feature standard’s mandatory alternatives rule today.

## D7-2 — Major: the all-player readiness barrier has no defined disconnected-participant outcome

**Affected scope:** `docs/HANDOFF.md:30`, `43–48`, and `87`.

**Evidence:** Line 30 reports a frozen, in-memory roster with no completed-round reset/recovery. Line 43 prohibits the next drop until everyone has finished and readied up. Line 48 correctly separates menu access, personal departure, abandonment and readiness. Line 87 assigns readiness to Gateway/lobby, but specifies no transition for a player who disconnects and never returns.

Historical context describes disconnected ship movement, but that is not a readiness rule. It does not establish when a disconnected participant stops being part of the next-round barrier.

**Finding:** A single departed client can leave the lobby permanently waiting even after that player’s ships have been destroyed or settled. Conversely, treating disconnection as automatic abandonment would invent destructive gameplay and could race reconnect/rescue. These are separate concerns from combat-worker recovery, which the handoff already addresses.

**Recommendation:** Add a bounded disconnect/reconnect lifecycle contract: retain the admitted participant identity across connections; distinguish disconnected from personally departed; define who may retire a participant from the next-round roster and under what recorded condition; preserve outstanding ships, cargo and settlements. If policy remains undecided, explicitly identify this as a round-reset acceptance dependency. Include reconnect-before-resolution, permanent disconnect, and disconnect-after-extraction-before-ready cases in the later acceptance sequence. Do not silently implement timeout-based self-destruction.

**Strongest counterargument:** A closed friend-group playtest may intentionally wait indefinitely for every admitted player. If that is the intended limitation, state it and specify a safe operator cancellation/reset path that preserves accepted outcomes. Without that declaration, the required repeatable loop lacks a defined failure outcome.

## Findings deliberately not repeated

Durable command acceptance, replacement fencing, concurrent cargo grants, pending settlement, radiation composition, unsupported contract admission and performance evidence are explicitly identified as open gates. Their absence from implemented code is not a new documentation finding. This review does not demand a complete production autoscaler or a full insurance service before the core slice.

## Read receipts

Read in full: canonical design_critic.md and feature-spec-standard.md; target all 130 lines (findings restricted to 1–117); checkpoint context manifest only; all five context files (README 56 lines, interview 389, assembled review 1,530 including appendices, archived handoff 341, manifest 240).

No source edits, tests, services, commits, history or memory lookup. No other current-review reports read. Historical implementation claims were treated as documentary evidence, not independently verified runtime behavior.

Recommended next step: add the bounded alternatives evaluation and disconnected-participant contract while continuing the already authorized interface and baseline work.


---

# Stage 7 structural review

Completed in REVIEW mode, uninterrupted single pass. Result: **one Major finding; no Blocker or Nit findings.**

**ST7-1 — Major — Mandatory evaluation of viable alternatives is incomplete.**

Affected scope: `docs/HANDOFF.md:9`, `81–98`, and the feature scope overall (`1–117`).

Evidence:

- Line 9: “Do not replace R15 with Task012 or a standalone persistent game.”
- Lines 85–94 assign the proposed module responsibilities and authoritative boundaries.
- Line 96 permits modules to be co-located while requiring separate-deployment support.
- Line 98 rejects core NATS publish for critical retention: “Core NATS publish does not provide that.”
- The target contains no corresponding evaluation of viable approaches for supplying the required durable acceptance and recovery while preserving R15.
- The supplied historical review explicitly identifies the unresolved choice: “Whether the durable record is a stream or a database/outbox is an implementation choice requiring compatibility evidence” (`Amann_Assault_EGM_Review_2026-11-26.md`, “Proposed architecture: bus and modularity first”).

Rationale: The standard mandates an evaluation of alternatives with concrete technical or scope trade-offs. The handoff gives a useful constraint against replacing R15 and a concrete reason to reject core-NATS-only durability. Those statements do not establish why a viable retained-R15 durability design was selected over other viable designs. The historical context names alternatives without resolving their trade-offs. This is a missing required content element, **not a missing mandatory heading**; the standard does not prescribe exact section names or ordering.

Correction: Add a concise comparison within the feature scope, or an explicit reference to a current decision record, comparing viable retained-R15 approaches such as stream-backed durable acceptance and a database journal/outbox adapter. State the proposed selection, concrete compatibility/replay/operational trade-offs, and why alternatives are rejected or deferred. Preserve unresolved engineering choices as unresolved rather than inventing an approved decision.

Structural map and other checks:

- H1 at line 1.
- H2 sections at lines 5, 13, 25, 39, 81 and 100.
- H3 subsections under line 39 at lines 41, 52, 60 and 70.
- No skipped heading level or malformed nesting found.
- Three Markdown tables have matching headers, separators and row structures.
- The reading-order list and decision bullets are consistently formed.
- No unclosed fenced block or malformed Markdown link found in the feature scope.
- The standard prescribes no additional link-text convention or mandatory heading names; none were invented for this review.
- Problem, intended scope, exclusions, architecture, risks and mitigation directions are present across the existing sections. This does not certify implementation completeness or operational acceptance.

Read receipts — all required reads completed: canonical structural persona; feature-spec-standard; checkpoint context registry; target lines 1–130 (findings restricted to 1–117); all five supplied context files in full (README 56 lines, interview 389, assembled review 1,530, archived handoff 341, manifest 240).

Truncated initial output was covered by subsequent bounded reads. No required file was inaccessible. No other current-review reports, history or memory were retrieved. No edits, tests, services or commits were performed.

Recommended next step: record ST7-1 and add the bounded alternatives evaluation before claiming feature-standard compliance.


---

# Stage 7 Style review — Mode REVIEW, single pass

**Three Nit findings; no Major or Blocker findings.**

**SY7-1 — Nit — CALIBRATE — HANDOFF.md:25–29, 37**

Evidence: section heading “What actually runs”; table heading “Verified source/current checkpoint”; row “Windows launch | Root `START_CIRCULAR_DROP.bat`, Node 22, port 8080; `CIRCULAR_DROP=1`”. Line 37 separately states that “Windows release acceptance remain[s] pending.”

The headings combine source inspection, an owner-reported launch, and runtime verification into one evidence category. The later limitation is appropriately explicit, but a reader scanning the table can mistake the launch configuration for a passed release check. Label the section “Implementation checkpoint” and distinguish source configuration, owner observation, and recorded test results. Preserve the pending Windows acceptance statement. This is an evidence-labeling issue, not a claim that the launcher fails.

**SY7-2 — Nit — CALIBRATE — HANDOFF.md:111**

Evidence: “Source identity caveat remains.”

This caveat does not identify the uncertainty or the decision it constrains. The required context supplies the specific issue: the original-labelled and integrated archives were byte-identical, so their names do not establish a separate pre-integration baseline. A fresh reader should not need to search the historical package to discover what baseline selection must avoid.

Replace the shorthand with the concrete limitation and action, for example: “Original-labelled and integrated archives are byte-identical; identify the provenance of the baseline used for performance comparisons.” Retain the separate requirement for matched runtime measurements.

**SY7-3 — Nit — DROP — HANDOFF.md:116, with repetition at 21, 37 and 114**

Evidence: “This table does not silently mark their proposed tests passed.”

Line 21 already establishes that a proposed test is not a passed test; line 37 identifies the recorded tests and pending acceptance; the disposition table itself repeatedly marks gates open, unverified or undelivered. This additional defensive sentence introduces no new reader decision and repeats the evidence-status rule.

Drop this sentence while retaining the directions to read the original reports and the distinction between implementation authorization and acceptance evidence. The latter distinction still informs whether a candidate can be certified.

Read receipts:

- Canonical persona: `/workspace/scratch/320dc3fd102f/egm-reference/agents/style.md`, read fully.
- Target: `/workspace/scratch/320dc3fd102f/Classwork/docs/HANDOFF.md`, lines 1–117 reviewed; lines 118–130 read for context only.
- Context registry: `Classwork/docs/egm-notes/current-review/checkpoint.json`, read to identify the required context files.
- Required context, all read fully: notes README (56 lines), Master-interview-v15.md (389), assembled November 26 review (1,530), archived handoff (341), archive-manifest.json (240).
- Required read failures: none. Initially truncated output was recovered with bounded reads.
- No separate style standard supplied. No edits, tests, services, commits, memory/history lookup, or other current-review reports accessed.

Recommended next step: apply the three bounded editorial corrections while preserving the concrete implementation and acceptance limitations.
