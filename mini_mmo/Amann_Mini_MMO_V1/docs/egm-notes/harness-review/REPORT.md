> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Circular Drop isolated harness checkpoint

**Completed: the four bounded contracts were independently checked, consolidated and implemented as an isolated test harness. Final suite: 28 passed, zero failed.** Existing playable R15 files and earlier candidate modules remain unchanged.

## What this establishes

| Question | Implemented evidence |
|---|---|
| Can interrupted/repeated messages recover? | Strict canonical identities; bounded fragment assembly; missing/reordered/conflicting chunks; timeout and resend after durable prepare; authenticated stale-sender rejection |
| Does pending stay pending until receipt? | Separate journal/cargo files; durable COMMIT reports PENDING through restart and reply loss; matched cargo receipt changes status to APPLIED exactly once |
| Is mined cargo identified and assigned consistently? | One grant per hold/round; deterministic mineral lot; repeated mining merges that lot; capacities and stock conserved; rescue beneficiary distinct from hull owner |
| Can replay move event progress backward or skip delivery? | Contiguous delivered prefix; immutable page IDs/ACK receipts; current cursor read; gap rejection and retained maxima after restart |

Additional tested boundaries: epoch replacement completes old committed work; allocation-only ABORT consumes sequence without advancing simulation tick; explicit worker acknowledgement stub gates new attempts; extraction retains cargo aboard; explicit unload respects finite station capacity; sale retry credits once; crash conversion applies50% once; injected SQLite failure rolls back assets/events/receipt together; abrupt process exit after commit retains the receipt; wrong database identity cannot reset state.

## Verification actually run

Runtime: Node24.22.3 on this Linux workspace.

- New combined harness suite: **28/28 passed**, approximately0.35 seconds. [Raw output](test-results.txt).
- Existing `node --test prototypes/02-combat/circular-drop.test.js`: **4/4 passed**, covering 1/3/4/8-pilot lobby/scaffold admission.
- Existing `SEATS=2 node prototypes/02-combat/server.test.js`: **ALL SERVER TESTS PASSED**. The explicit two-seat setting matches that suite's existing assumptions.
- `git diff --check`: passed.
- [Source verification](source-verification.json): prior144 JavaScript/HTML/batch files unchanged; ten new harness JavaScript files added.

These are executable tests, not a four-human performance benchmark. No real-NATS distributed run, live worker takeover, Windows launcher test, Node22 run, visual test, or production database migration occurred. The process-exit test exits after COMMIT; the separate SQLite-trigger failure test exercises rollback inside COMMIT. Neither is claimed as a complete fault matrix for every machine/power failure.

## Independent review

[Contract verification](contract-verification.md) identified and closed allocation-only abort and event-delivery-gap semantics, then explicitly cleared the isolated harness scope. [Code review](code-review.md) found a database-identity initialization defect; it was fixed, regression-tested and confirmed repaired by that reviewer. No clean whole-project/whole-Phase-B verdict is inferred from either bounded clearance.

## Files and operation

[Harness README](../../../prototypes/02-combat/circular/README.md) contains the exact test command and module map. [Canonical harness contract](../../CIRCULAR_DROP_HARNESS_CONTRACT.md) replaces inconsistent legacy Appendix B signatures for this harness. Source files are new and unconnected to server/conductor/game launchers; no package dependency was added. Test files clean their temporary databases.

No corrected playable ZIP or remote publication is claimed. The old download still contains the lobby/fighter scaffold. Cargo and contract worker deployment is not active in that build.

## Next integration boundary

Define and implement the adapter into the existing conductor's APPLY/CALCULATE lifecycle: record exact input/weather, use committed-tick/attempt/owner fences, restore workers from compatible checkpoints, and drive the tested cargo transaction path. Keep the existing two-worker regression fixture and original renderer. Then integrate the separate ship lifecycle, physical dropship unloading, mining contact proof, extraction and orbital UI. Those physical/visual decisions remain outside this harness and must not be inferred from test stubs.
