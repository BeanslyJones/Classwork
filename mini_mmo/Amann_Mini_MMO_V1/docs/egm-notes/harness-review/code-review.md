> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Independent isolated-harness source review

Reviewer `harness_safety_review` used a fresh context and read-only instructions. It inspected protocol, cargo store, journal, service adapters, contracts, fixtures, relevant tests, canonical harness contract and the existing InventoryStore.operation transaction primitive. It did not run code/tests or modify files. This was a bounded implementation audit, not certification of full Phase B or live game integration.

## P1 — wrong partition reset cargo metadata

Initial finding at cargo-store.js22–23: initialization operation keyed by partitionId could reinitialize metadata on an existing file when the caller supplied a different partition, preserving records but clearing sequence/revision/authority. Required repair: validate file identity before initialization; initialize only empty state.

Parent repair: compare persisted economy/planet/partition identity before mutation, close on mismatch, use file-global initialization ID and refuse partially initialized populated state. Added harness regression comparing metadata/assets/lots/transactions/events/operation receipts before and after wrong-partition and wrong-planet opens, then correct reopen and receipt replay.

Reviewer follow-up: **P1 repaired**. Existing identity is checked before initialization; mismatch closes without resetting metadata; global schema operation identity is used. The regression covers wrong partition/planet, unchanged durable records and correct receipt replay. Follow-up was read-only, no test rerun by reviewer.

No additional material issue was identified in reviewed transaction, epoch, staging, fragment, journal delivery or cursor paths. This is a static review result, not proof against all failures. Parent executed the final28-test suite separately.
