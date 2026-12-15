> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Circular Drop bus/cargo specification — focused EGM result

November 26, 2026. Documentation pass completed. **No clean implementation-readiness verdict yet. No gameplay code changed.**

## Delivered decisions

The [specification](../../CIRCULAR_DROP_BUS_SPEC.md) selects a separate cargo worker, durable command journal in the existing conductor, transactional cargo receipts/outbox, ordered economic sequences, separate transaction-origin and current-worker authority, and rollback/replay rules. Contracts use a separate event-driven module and versioned grants. Cargo stays bus-tracked; motion does not become cargo traffic.

Two combat workers remain the regression fixture. Additional cargo workers initially own complete separate planet/economy partitions. This is a bounded first deployment, not a claim that same-planet horizontal cargo partitioning or multi-host failover is implemented. Existing source APIs and the [baseline procedure](../../CIRCULAR_DROP_BASELINE.md) are identified explicitly.

## Independent review evidence

Protocol: focused Stage9, followed by one bounded Stage9 re-audit. Six fresh-context agent passes total, not another full five-stage/ten-pass review. Each agent used fork_turns=none, explicit canonical persona/standard paths and a bounded reading list. All six returned required-read receipts. Read-only behavior was instructed, not enforced by separate filesystem permissions; host instruction isolation is not claimed.

| Pass | Result | Evidence |
|---|---|---|
| Initial readiness | FAIL; six Major | [report](readiness-v1.md) |
| Initial codebase | One factual-description Blocker, four Major | [report](codebase-v1.md) |
| Initial style | Pass with two Nits | [report](style-v1.md) |
| Fresh readiness re-audit | Four original findings closed in design; three remaining Major contract gaps | [report](readiness-v2.md) |
| Fresh codebase re-audit | All five original findings repaired; one remaining Major cursor-contract gap | [report](codebase-v2.md) |
| Fresh style re-audit | One original Nit closed; numeric readability Nit remains; one closure-claim Nit | [report](style-v2.md) |

Frozen targets: [v1](SPEC-reviewed-v1.md), [v2](SPEC-reviewed-v2.md). The factual Blocker concerned inaccurately saying duplicate worker messages always fault; source actually permits fault or repeat execution depending on phase. This was corrected and independently confirmed. It was not a new runtime failure observed during this pass.

## Final corrections and remaining gate

The final specification adds B7 for the four residual Major findings: fragment/result/event schemas; allocation and pending-to-applied delivery status; mining grant/lot identity; and event page/ACK receipt identities. It also fixes the final editorial points. These final corrections are parent-authored and **not independently cleared**. Preserve the last FAIL verdict; do not translate “text repaired” into “implementation ready.”

| Residual finding | Disposition | Final repair |
|---|---|---|
| IR-R1 | PROPOSE FIX, applied; unverified | Fragment correlation/hashes/limits/ACKs; result.get; committed event and cursor subjects |
| IR-R2 | PROPOSE FIX, applied; unverified | Durable allocation handshake; explicit null no-economy transaction; outbox acknowledgement and PENDING/APPLIED visibility |
| IR-R3 | PROPOSE FIX, applied; unverified | Unique grant per hold/round, explicit mine grantId and deterministic mined-lot merge identity |
| CB9-R1 | PROPOSE FIX, applied; unverified | Bounded page/ACK operation IDs, immutable payloads, monotonic cursors and stale receipt tests |
| S1/S3 | PROPOSE FIX, applied | Readable values and calibrated proposed-repair wording |

No finding was silently accepted as an economic risk. The single re-audit limit was respected; no third review round is claimed. Next engineering checkpoint is a focused verification of B7 and reconciliation of its replacement signatures into one contract before Phase B implementation. Full physical round/UI/distributed recovery remains a separate incomplete plan, not something Phase B approval would automatically certify.

## Verification and handoff

[source-verification.json](source-verification.json) compares144 JavaScript/HTML/batch files before/after: zero modifications and zero additions. No application/test/benchmark/Windows run was performed. No corrected downloadable build, remote branch publication, or playable extraction/mining claim is made.

The current handoff links this specification and result. The prior full EGM review, old source notes, owner decisions and frozen review snapshots remain preserved. Proposed gameplay tuning is labeled test configuration; it does not override owner policy.
