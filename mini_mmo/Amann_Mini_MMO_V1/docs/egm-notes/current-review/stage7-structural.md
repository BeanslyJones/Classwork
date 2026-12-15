> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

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
