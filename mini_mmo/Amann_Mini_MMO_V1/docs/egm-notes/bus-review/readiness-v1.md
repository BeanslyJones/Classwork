> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Stage 9 — Implementation readiness review

Mode REVIEW, read-only. **FAIL — Phase B is not yet implementation-ready.** Six Major; no Blockers or Nits.

The plan selects separate durable journals, atomic cargo transactions, reservation retention, deterministic retries and isolated test assets. A fresh implementer must still choose API schemas, ordering rules and recovery transitions affecting economic correctness. Explicit later physical/UI/distributed/production-failover/partition-splitting deferrals are not counted as Phase B defects.

Required-read receipts: persona implementation_readiness.md lines1–62; implementation-readiness-standard.md lines1–37; target lines1–196; owner resolutions lines1–82; handoff lines1–132; prior consolidated report lines1–134. All read completely; initially truncated reads were reread individually. No writes, application/test execution, memory/history retrieval or delegation.

## IR-B-01 — Major: Phase B API and wire schemas require design

Affected lines52–58,64–78,88–106,172,178. Export names/common wrapper do not define argument schemas, sync/async behavior, concrete action/args vocabulary, economic effects, prepared results, grants or decision messages. Exact prepare revisions, decision hashes and partial-grant mappings are unknown.

Fix: specify each function's parameters/result/failure, finite action/effect schemas, ownership/revisions/quantities/IDs, deterministic operation IDs, exact hash fields, partial/rejected/historical/read result payloads, authenticated role binding and one valid/invalid fixture per supported message type.

## IR-B-02 — Major: economic order enforcement undecided

Affected lines78,93–106,120,172,184. “Buffer/reject” reversed sequence is two protocols. No partition sequence allocator, persisted watermark, gap response or advancement rule; disjoint assets bypass reservation conflicts. Orbital actions must share ordering.

Fix: choose ordering namespace/allocator, request sequence, watermark, advancement for commit/abort/rejected/no-economic ticks, and exact gap/stale/duplicate behavior. Test reversal on disjoint assets and shared hold.

## IR-B-03 — Major: restart fencing conflicts with old commits

Affected lines78–80,99–103,120–125,129–131,184. Incremented epoch can reject old committed transaction; replacing payload epoch can violate immutable fingerprint.

Fix: separate immutable origin from current authenticated authority; specify hash inputs, cargo authority record, replacement completion, stale sender rejection and checks before historical receipt. Test prepare E -> journal COMMIT -> crash -> recover E+1 -> complete once -> reject old new mutation; also recovery ABORT.

## IR-B-04 — Major: ABORT leaves tick/worker state undefined

Affected lines94,118–123,129,172,184. Tick PK/effect IDs/cache collide if reused; consuming aborted tick may skip combat/time. No rollback acknowledgement.

Fix: explicit attempt/tick state machine, progression, commands, logical time, worker rollback ACK, row retention and effect identity. Test runtime economic failure after worker calculate and PREPARING restart, including next tick, inputs, clock and outcomes. Phase B may stub production workers.

## IR-B-05 — Major: initialization and economic policies incomplete

Affected lines100–110,139–145,172. Default grant schema/creation/binding, bootstrap API/permissions, sale pricing/arithmetic and rescued-cargo lot transformation are unspecified.

Fix: bounded fixture bootstrap, immutable grant with asset/actor bindings, extraction custody/beneficiary transformation and server test-sale price or explicit sale deferral. Give own/rescued extraction, partial unload and retried sale exact record fixtures.

## IR-B-06 — Major: contract failure pending versus ABORT conflict

Affected lines108,114,120–123,145,172,184. Non-reducible prepare failure ABORTs whole tick; grant failure supposedly preserves physical extraction pending; unknown-contract test says pending. Prevalidation doesn't specify failure behavior or durable pending record.

Fix: matrix invalid/absent/unavailable/preaccepted grants aligned to custody/tick/reservation outcome. Explicitly defer post-extraction pending settlement with rejected precommit behavior, or fully define pending durable state/retry/spendability transition. Test each outcome.

Recommended next step: resolve all six, map contracts/fixtures to Phase B allowlist and run fresh readiness review. Passing standalone B establishes protocol/storage behavior only; real NATS, physical game, performance and release gates remain.
