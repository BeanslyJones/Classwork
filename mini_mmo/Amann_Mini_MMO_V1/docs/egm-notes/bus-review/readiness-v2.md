> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Stage 9 readiness re-audit

**FAIL — Phase B still requires bounded contract repairs.** Three Major, no Blockers/Nits. Deferred C–F roadmap not counted against B.

Read receipts: implementation persona1–62, standard1–37, target1–321, owner resolutions1–82, handoff1–132, baseline1–33, readiness-v1 1–45, dispositions1–23. All full; truncated reads repeated individually. Detailed starts50. No edits/tests/application execution/history/memory/delegation.

| Prior ID | Disposition |
|---|---|
| IR-B-01 | Partially repaired, Major: remaining wire/recovery surfaces below |
| IR-B-02 | Closed in design: allocator/watermark/gaps/final advancement/orbital order explicit |
| IR-B-03 | Closed in design: origin versus active authority, old commits and stale caller rules explicit |
| IR-B-04 | Closed in design: attempt ID, rollback ACK, rejected inputs, unchanged time and retained rows |
| IR-B-05 | Partially repaired, Major: mining lot/grant identity still ambiguous |
| IR-B-06 | Closed in design: missing/invalid/cached grant matrix and deferred general pending settlement |

## IR-R1 — Major: required wire surfaces still lack schemas

Section2 lines69,76–84; B1 lines226–230; B2 lines236,254–260; B3 line272. Strict unknown-key rules lack fragment envelope, correlation/hash/duplicate handling. result.get lacks request/result/journal export; committed event payload and ackEvents subject unspecified.

Required: exact fragments/hash/ACK/conflict outcomes, result lookup and committed event shape sufficient for named consumers, and ACK subject mapping.

## IR-R2 — Major: journal allocation and delivery lifecycle incomplete

Section4 lines116,120,124–125; B2 lines238,254–256; B3 lines268,272; B4 line280. prepareTick receives preconstructed Txn identities but journal must allocate them. No allocation handshake or retry contract; no-economy txn representation unclear. decideTick sets terminal command statuses before cargo application, with no client-visible pending distinction or durable delivery ACK method.

Required: identity allocation, no-economy argument, outbox delivery ACK operation, status progression through decision/cargo receipt, and status lookup fixture after decision/before apply including restart.

## IR-R3 — Major: mined-lot identity/grant choice ambiguous

B2 lines242,250; B5 lines284–286. Mine effect/hold does not identify grant; bootstrap permits overlapping grant membership; no mining lot ID/merge key.

Required: explicit unique grant-per-hold/round binding and stable lot merge ID. Tests: first mining empty hold, repeated mining same lot, ambiguous bootstrap rejected.

Recommended: close these bounded gaps without expanding to deferred physical integration. No runtime success/failure implied.
