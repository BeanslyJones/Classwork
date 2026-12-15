> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Targeted independent contract verification

User authorized verification and isolated harness implementation. Reviewer `final_contract_check` ran with fresh context, read-only instructions and canonical EGM implementation-readiness persona/standard. This was a bounded check of four residual contracts, not another full-project review.

Initial result: two Major issues remained. ALLOCATED recovery lacked a representable ABORT before Txn/hash existed; highest-returned event cursor permitted gaps. Reviewer also requested explicit fragment index/PENDING/BUSY rules. Mining identity and pending command visibility were cleared within scope.

Parent consolidated the harness API in CIRCULAR_DROP_HARNESS_CONTRACT.md: ALLOCATED->ABORT with null hashes only without prepare, durable nonrevivable tombstone, contiguous delivered event prefix, zero-based fragment bounds and bounded BUSY behavior. Reviewer reread that contract in full and returned:

> Scoped clearance for the isolated harness. Both Major findings are resolved: allocation-only ABORT explicitly permits null hashes and records a nonrevivable tombstone; event pages enforce a contiguous delivered prefix before ACK. Fragment index bounds, incomplete PENDING responses, and competing-transaction BUSY behavior are explicit. No remaining defect in those reviewed clauses. This clearance does not cover full Phase B or production readiness.

No application tests were performed by the reviewer. Implementation and executed harness tests are recorded separately. Prior failed whole-plan verdicts remain historical evidence and do not imply the game is ready.
