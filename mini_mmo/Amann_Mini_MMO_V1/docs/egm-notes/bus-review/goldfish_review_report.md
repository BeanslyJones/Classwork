> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Goldfish annotated review report

Target v1: [frozen specification](SPEC-reviewed-v1.md), feature1–47/detailed48–196. All reviewer severities retained. Status: proposed repairs applied to documentation under the owner's standing authorization; independent re-audit completed, with residual findings recorded in REPORT.md. No game-source fixes or runtime passes claimed.

| Finding | Severity | Disposition | Applied textual repair |
|---|---|---|---|
| CB9-5 | Blocker | PROPOSE FIX | Source anchor now says duplicate phases can fault OR re-execute; delayed completed-pair fixture added. |
| CB9-1 | Major | PROPOSE FIX | B1 specifies JSON outer auth envelope compatible with both current bus adapters; role-bound trust map, no secrets in ledger, Phase B wrapper file. |
| CB9-2 | Major | PROPOSE FIX | B3 makes InventoryStore.operation sole transaction owner, separates business rejection from exceptions, semantic fingerprint and private/public events. |
| CB9-3 | Major | PROPOSE FIX | B2–B4 separates immutable originEpoch from authenticated current authority; supervisor activation and old-commit completion fixture. |
| CB9-4 | Major | PROPOSE FIX | B1 bounded SHA256-derived IDs with preserved constituents and max-input test. |
| IR-B-01 | Major | PROPOSE FIX | B1/B2 API vocabulary, arguments, hashes/results; B6 valid/invalid wire fixtures. |
| IR-B-02 | Major | PROPOSE FIX | B3 single partition economicSeq, persistent last_final_seq, SEQ_GAP rejection, advancement only on final decision including abort; orbital actions share sequence. |
| IR-B-03 | Major | PROPOSE FIX | Same authority repair as CB9-3; old actor cannot read historical mutation receipt or submit new work. |
| IR-B-04 | Major | PROPOSE FIX | B4 adds independent attemptSeq, rollback ACK, unchanged logical tick after abort, terminal input outcome and new effect identities. |
| IR-B-05 | Major | PROPOSE FIX | B5 atomic test-only bootstrap, grant schema/binding, fixed test sale price, lot/custody fixtures including rescue. |
| IR-B-06 | Major | PROPOSE FIX | B5 grant-failure matrix; unknown grant aborts before physical commit, valid cached grant survives service outage. General post-extraction pending obligations explicitly deferred. |
| S1 | Nit | PROPOSE FIX | Acceptance paragraph replaced by trigger/result table, explicit Unload after extraction, spaces in timing/index wording. |
| S2 | Nit | PROPOSE FIX | Remaining owned surface ships block pilot exit regardless of current selection. |

13 accepted documentation fixes; 0 contested, escalated or declined. “Applied” is parent repair status, not an independent clean verdict. Readiness/codebase reports record why each change was required. Full slice remains gated by deferred physical/UI/distributed acceptance work even if Phase B passes.

Review reports: [readiness](readiness-v1.md), [codebase](codebase-v1.md), [style](style-v1.md). These files preserve finding IDs, severities, scope and required fixes; prose has been formatted for the artifact. They are not test results.

Final status: original codebase findings independently repaired; residual Major findings received parent-authored B7 corrections, not a clean independent verdict. See [final report](REPORT.md).
