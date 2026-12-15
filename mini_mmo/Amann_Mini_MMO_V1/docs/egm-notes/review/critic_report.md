> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Stage 7 — fresh critic review

**Disposition: revise the current integration contract; preserve R15.** Documentation-only review from explicit design, structural and style perspectives. Read Target, Review-scope, source_evidence, zoom_out_report, comprehension_report and Milestone-proposal. Source findings below rely on the scout’s scoped inspection, not independent execution. Linked specialist resources were unavailable; this is an explicit-role fallback. No code changes or tests.

## 1. High — Structural: the plan conflates durable local sortie state with the playable bus authority

**Evidence:** Target.md:403–408 assumes the existing worker and durable inventory can form one integration sequence. source_evidence.md findings 1–5 distinguish the local persistent host from the two-worker launcher; playable commands are volatile, and the inspected replacement protocol lacks epochs/checkpoints. Task012’s experimental recovery and shared-world path are separate candidates, not interchangeable replacements (findings 8–10).

**Fix:** document the exact retained two-worker command path and an incremental adapter contract: authenticated acceptance → durable record → owner-ordered APPLY → committed checkpoint/result → acknowledgment. Name durability ownership, epoch fencing at the commit destination, replay cursor and checkpoint compatibility. Reject expired controls as fresh actions while preserving accepted historical outcomes. Specify sudden-crash recovery as well as warned replacement. Keep ledger writing exclusive and reuse local transaction semantics only where their boundary actually applies.

**Counterargument:** this is a proposal, not a false implementation claim. Nevertheless, its ranked dependency graph must identify missing bridges before adoption. This is delegated engineering, not another owner architecture interview.

## 2. High — Structural: conservation needs a cross-owner commit protocol

**Evidence:** Target.md:57 gives the crystal owner stock grants and capacity checks; :60 gives Inventory custody/capacity; :424 proposes durable carried material. None specifies concurrent distinct grants from two crystals into one nearly full hold. Operation IDs deduplicate retries, not competing allocations.

**Fix:** identify the authoritative live hold and serialize or reserve capacity there. Bind the stock decrement and pending cargo delivery through durable, reconcilable records with operation IDs and owner generations. Document loss/destruction handling between reservation and receipt. Acceptance should cover two crystal owners, one hold and a crash between stock allocation and cargo application, with conservation and no overfill. Adapt to traced R15 ownership; do not add a second physical simulation.

**Counterargument:** co-location could make this one local transaction. Document that boundary if available instead of mandating a distributed coordinator. Protocol choice is engineering; mineral conversion percentages remain tuning.

## 3. High — Design: contract evidence is modular, but executable entitlement remains incomplete

**Evidence:** Target.md:315 and :344 settle requester procurement and full single-load attempted-delivery fees; :348–350 cleanly separate physical evidence, attempt policy, entitlement and settlement. :338 still leaves active guaranteed-energy recovery undefined. Milestone-proposal explicitly disclaims approved unsuccessful-attempt criteria.

**Fix:** retain the attempt-policy module inside Contracts and one writer per agreement. Publish separate entitlement and outage tables: qualify an unsuccessful attempt, cancellation/retry, payment release; then cached active grants, expiry, amendments, pickup and settlement during outage. Record policy version, evidence cursor, entitlement and retryable settlement together or with a durable outbox. Owner policy is needed for genuine-attempt eligibility and unresolved commercial terms; grant fencing, persistence and reporting are engineering recommendations. Preserve combat during settlement-only outages without assuming every contract dependency is settlement-only.

**Counterargument:** supply guarantees may follow the slice. Explicitly defer admission of unsupported obligations; do not make every future contract rule a Circular Drop blocker.

## 4. High — Design: stale acceptance rows can pass the wrong game

**Evidence:** Target.md:407/:424 still test component consumption despite initial mineral mining at :372; :415 defers weather despite the approved slice window, common native starting radiation and planet-wide pause (:165, :193, :195). :403/:409 omit the separately requested solo-AI baseline (:46).

**Fix:** replace active gates with mineral-pool conservation, valid gateway extraction and coherent pause/countdown/resume; include original-default solo-AI and four-player/two-worker comparisons. Preserve GPU presentation and silhouettes; source_evidence finding 7 cautions that fleet mode also uses Canvas. Certify the actual original rendering configuration, not an invented universal GPU-only mode. The root’s additional provenance check found the original-labelled and integrated archives identical, with an embedded manifest describing an integrated preview; accessible bytes therefore do not establish a separately preserved pre-integration baseline.

**Counterargument:** precedence resolves history logically. It does not make an obsolete runnable checklist safe. These are stale-text corrections, not renewed permission requests.

## 5. Medium — Style: unresolved labels overstate the need for owner questioning

**Evidence:** comprehension_report C1/C2/C6 broadly request owner decisions. Yet mining’s initial primitive is settled (:372), milestone choice and architectural delegation are explicit (:47/:15), and market access, personal departure and readiness are deliberately distinct (:25, :370, :380). Gimbal rates are delegated (:189); Weather pause scope is settled (:193).

**Fix:** publish a concise current decision/interface projection with approved behavior, superseded text, delegated engineering and genuinely open policy. Do not ask again whether departure grants readiness or market access. Implement explicit independent states; ask only if a specific remaining transition cannot follow existing rulings. Preserve open composition cases and unsuccessful-attempt rules without inflating them into total architectural uncertainty.

**Counterargument:** documentation alone cannot invent missing gameplay. Precisely scoped questions remain appropriate after the projection exposes an actual gap.

Recommended next step: reconcile these gates and authority contracts into the current proposal before any implementation adoption.
