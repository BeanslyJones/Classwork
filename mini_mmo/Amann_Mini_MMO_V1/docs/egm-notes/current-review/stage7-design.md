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
