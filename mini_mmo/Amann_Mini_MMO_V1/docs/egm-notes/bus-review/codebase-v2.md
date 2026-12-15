> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Stage 9 codebase re-audit

**CB9-1 through CB9-5 repaired, but Phase B still has one Major transaction-adaptation gap.** Deferred production integration not counted against B.

Resolved: CB9-1 auth envelope/role map compatible with existing adapters; CB9-2 sole transaction ownership, sync callback, fingerprints, rejection and audit roles, authenticated historical lookup; CB9-3 origin/current authority distinction and replacement test; CB9-4 bounded hashes; CB9-5 accurate phase-dependent duplicate behavior and test.

## CB9-R1 — Major: cursor mutation identity/retry contract missing

Target232,260,264,315; source inventory/store.js61–75. ackEvents uses InventoryStore.operation but supplies no operation ID, derivation or kind. eventsAfter persists delivery watermark but its transaction/receipt adaptation is unspecified. Historical callback bypass means old retries must not regress either cursor.

Required: deterministic bounded IDs, operation kinds, immutable ACK/delivery payloads; monotonic watermarks; historical receipt versus current cursor response. Fixture: advance, replay old ACK/page, restart, maxima retained.

Read receipts: personas/standard full; target1–321 (detailed50–321); owner resolutions, handoff, baseline, codebase-v1 and dispositions; both buses; InventoryStore schema/operation; inventory auth; local mission settlement; worker/conductor; checkpoint; candidates; package. Import search found no candidate callers. No edits/tests/runtime/history/memory/delegation.
