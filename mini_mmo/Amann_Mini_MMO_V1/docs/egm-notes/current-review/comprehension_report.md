> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

## What this proposes

The document calls for completing Circular Drop as a closed team test inside the original R15 game, with a lobby, dropship insertion, physical unloading, combat and Rook mining, extraction, orbital settlement, and coordinated readiness for the next round. It requires preserving the original presentation and controls while separating simulation, cargo, contracts, and settlement authority through bus interfaces that support independent worker scaling. The implementation sequence adds gameplay incrementally, then requires recovery, distributed execution, performance, and Windows packaging evidence before claiming completion. Several broader policies remain unresolved or explicitly deferred.

## How the existing system works, per this document

The Windows launcher currently starts an in-process multiplayer scaffold whose lobby admits players and supplies a frozen roster to the existing combat client. Each admitted player receives one fighter at a ring position; dropships, mining, extraction, and orbital settlement are not implemented in this path. A separate distributed route propagates the roster through a fixed worker pair, and separate persistence modules exist, but their integration and live distributed acceptance remain unverified. Previously recorded tests cover admission and fighter spawning, not the complete gameplay loop or recovery and performance requirements.

## Findings

### C6-1 — Major: The required implementation baseline lacks an identifiable entry point

**Affected scope:** “Immediate checkpoint,” lines 7–9; “What actually runs,” line 31; “Next implementation and acceptance sequence,” line 120.

**Evidence:** The document requires completing the loop “within original R15,” says “Do not replace R15 with Task012,” and instructs developers to “Preserve R15 defaults and an isolated reference.”

**Discrepancy and rationale:** Neither R15 nor Task012 is defined or directly linked anywhere in the target document. The repository, commits, launcher, and combat files provide useful anchors, but the document does not identify which anchor constitutes R15 or where its defaults and reference implementation reside. A new developer can understand the intended gameplay yet cannot confidently identify the baseline whose preservation is mandatory or distinguish it from the prohibited replacement. Add a short definition and a specific path or documentation link for each project-specific identifier, explicitly mapping R15 to its reference.

### C6-2 — Major: Radiation relationships and the required minimum are not sufficiently identified

**Affected scope:** “Radiation, weather, window and transition,” lines 62–64; “Next implementation and acceptance sequence,” line 124.

**Evidence:** Line 62 specifies “Four radiation types” and effectiveness for “Matching,” “adjacent,” and “opposite” cores. Line 64 says the full native/core/emitter composition table remains unapproved. Line 124 nevertheless requires “the approved minimum radiation/window and pause behavior.”

**Discrepancy and rationale:** The target never names the four radiation types or defines their adjacency/opposition ordering, and it supplies no direct link for that mapping. It also does not distinguish the radiation behavior required for the initial implementation from the unresolved composition behavior. The percentages themselves are understandable, but a new developer cannot determine which concrete core/field combinations receive them or the acceptance boundary for the “approved minimum.” Define or link the type mapping and explicitly enumerate the initial radiation subset; the full composition table can remain an acknowledged open decision.

## Read receipts

- Read the complete persona file: `/workspace/scratch/320dc3fd102f/egm-reference/agents/comprehension.md`.
- Read the complete target: `/workspace/scratch/320dc3fd102f/Classwork/docs/HANDOFF.md`, lines 1–130, including feature scope 1–117 and implementation scope 118–130.
- Checked the entire target for definitions before reporting the gaps.
- Read no other documents or source files; made no edits and ran no tests, services, or commits.

Recommended next step: identify the R15 reference and define the initial radiation mapping and acceptance subset before implementing those requirements.
