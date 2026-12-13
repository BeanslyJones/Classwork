# M2 — Publish shard messages alongside worker slices

The default both mode allows an incremental transition. Each active shard publishes loc, state and salvo. Projectile slots come from the source section even when a shooter leaves. Recovery publishing is unchanged.
# M2 verification notes (intermediate; not completed validation)

Source of job requirements: `docs/FIX_JOBS_MASSDRIFT_2026-12-13.md`, M2. Its intended transition default is `both`, publishing existing worker slices and the new per-kind/per-shard messages.

## MassDrift evidence and rationale

- Primary transcript `mini_mmo/research/massdrift_transcripts/Pasted text(20261123-000655).txt`: “we will actually share our version of the game, our slice of the game state and we'll swap that with all the other workers so everyone has a complete picture.” On torpedoes it says “one of the workers is going to own that salvo and track the movement and share that movement with all of the other workers.” This supports worker-owned state and distributing that state to peers.
- Primary transcript `mini_mmo/research/massdrift_transcripts/Pasted text (2).txt` says the worker “will publish the live updates to a coreNAT subject” and simultaneously writes recovery slices. This supports live publication on Core NATS.
- Per-kind/per-shard topic spelling and temporary dual-publish layout are the job's adaptation/transition choices; MassDrift speaks of slices and a core NATS subject but is silent on this exact schema. FIX_JOBS says recovery messages remain unchanged.

## Observed M2 results and failures

- `logs/m2end-slices-publish-1/-2`: both `M2 live slices: both` and `... shard` pass in each capture. `logs/dual-slices-publish-1/-2` likewise pass both cases.
- The third captures are failures: `logs/dual-slices-publish-3` has shard-mode assertion `36 !== 50` at `slices-publish.test.js:44`; `logs/m2end-slices-publish-3` has shard-mode `assert.ok(move.moved)` false at line 30. The `both` case passed in both captures.
- Earlier exploratory failures in `logs/vM2-spine-*` include conductor/coordinator cases (e.g. `no further write`, `the coordinator placed orphaned shards`, takeover/move-back assertions). These appear outside the M2 publisher-specific tests and are not evidence that M2 passed section V.
- Captured runs are inconsistent, so shard-mode behavior is not established. Owner paused intermediate testing; no new tests were run for these notes. Do not claim M2 or full validation complete.
