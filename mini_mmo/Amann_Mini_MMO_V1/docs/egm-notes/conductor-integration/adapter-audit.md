> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Independent adapter audit

November 26, 2026. Fresh-context native subagent `adapter_audit`, fork_turns=none. Read-only by instruction, not an OS-enforced filesystem boundary. Scoped code audit, not a complete EGM review pipeline. No tests run by the reviewer. Parent ran the regression suite separately.

## Original reviewer findings

1. **P1 — Worker results can become irrevocably committed before their identity and recoverability are validated.**

   coordinator.js accepted any response with ok:true without checking phase, key, input hash, frame shard/tick, checkpoint cursor/build/hash, or correspondence between checkpoint and frame. Contiguous combined owner IDs allowed empty/truncated or exchanged shard rosters. A malformed checkpoint could therefore become committed, including cargo effects, and permanently block later recovery.

   Required fix: bind replies to request identity and expected shard roster; validate checkpoint integrity and restore compatibility before attachOutcome/COMMIT; reject duplicate/foreign/missing owners and invalid projectile ownership. Inject invalid replies in regression tests.

2. **P1 for hostile-worker requirements — Combat workers possess supervisor and conductor authority.**

   runtime-host.js created one trust file holding both supervisor and conductor bearer tokens; the conductor passed it to combat workers. protocol.js authenticates by direct token comparison. A compromised combat worker could impersonate the supervisor and conductor and bypass journal decisions. Replies were unsigned. This is a trust-model gap beyond pending broker ACL certification.

   Required fix for containment: avoid exposing signing authority to verification-only processes; isolate process/filesystem access and broker permissions, and authenticate replies.

3. **P2 — Cargo failure before the initial world exists leaves the conductor permanently paused without recovery.**

   checkHealth ran before coordinator.start; failure set paused/recovery-required, but recovery required an existing world. Thus the host could never respawn cargo after this startup failure.

   Required fix: recover host services independently from world/checkpoint recovery and kill cargo before the first round in an integration test.

## Parent disposition and evidence

| Finding | Action | Status |
|---|---|---|
| P1 reply validation | Bind all phase replies to key/hash/status; validate restore receipts; reconstruct both checkpoints before commit; check build/runtime/hash/cursor, full admitted roster and projectile shard ownership; compare frame owners/units/projectiles/claims/head with checkpoint-derived state. Verify recovery checkpoint before replaying pending cargo decision. | Confirmed by bounded re-audit; regression passed |
| P1 hostile worker | Combat verification file now excludes supervisor secret. Document local trusted-process threat model. Shared conductor bearer credential, unsigned replies and same-user filesystem access remain. | Open production security gate; partial exposure reduction only |
| P2 startup | Allow recovery when no world exists; host repairs cargo authority first and simulation starts afterward. | Implemented; real-NATS regression passed |

[audit-tests.txt](audit-tests.txt):60 passed,0 failed,0 skipped. Added12 tests for malformed phase replies/checkpoints/rosters/frame data and finalization receipts; extended distributed coverage to pre-world cargo death. Existing coordinator tests now use actual worker runtimes instead of permissive fake acknowledgements.

Full checkpoint restoration before commit is a deliberately expensive fixture correctness check. Sustained performance, retention, independently scalable ownership and production security remain gates. No physical mining/extraction producer was added during remediation.

## Bounded re-audit and final repair

The same isolated reviewer inspected the fixes and confirmed that precommit validation and pre-world recovery closed the original paths. It found one additional P2: a pause received while recovery awaited workers or seat discovery was overwritten by paused=false at completion.

The conductor now sets paused=userPaused when recovery finishes. The real-NATS test sends a pause during a delayed recovery seat response, verifies no frames advance while paused, then resumes and verifies continued recovery. [Targeted final log](audit-distributed-tests.txt): all3 distributed tests passed after this last change. The full60-test suite had passed immediately before this final conductor-only correction; only the affected distributed tests were rerun. No further independent re-audit was performed after the pause correction.

The hostile-process finding remains open. No broad EGM PASS, production readiness, gameplay completion or performance parity is asserted.
