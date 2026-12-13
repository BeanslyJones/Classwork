# M1 — Shard subjects and slice round trips

Added loc, state and salvo helpers without switching the runtime. The state header preserves empty slots and audit counters. The current harness has no source for absent ship fields.
# M1 verification notes (intermediate; not completed validation)

Source of job requirements: `docs/FIX_JOBS_MASSDRIFT_2026-12-13.md`, M1. M1 adds subject helpers and split/join support; it is not wired into readers/workers yet.

## MassDrift evidence and rationale

- **Subjects / slice ownership.** The primary transcript `mini_mmo/research/massdrift_transcripts/Pasted text(20261123-000655).txt` says: “we will actually share our version of the game, our slice of the game state and we'll swap that with all the other workers so everyone has a complete picture.” It further says each worker “can only write to slice zero but it can read from slice one.” This supports identifying slices by owner and sharing them at tick boundaries. The transcript does not specify literal subject strings or the `loc/state/salvo` taxonomy; the FIX_JOBS document explicitly labels its subject prefix as an adaptation and cites the bible for kind names. Report per mechanism: **slice exchange matches** (quote above); **literal `combat.<kind>.shard.<N>` names are our prefix adaptation**; **MassDrift silent on exact naming syntax**.
- **Position and salvo categories.** The transcript says “Every worker will have the location of every torpedo salvo” (same source, around 10:22–10:55), and describes exchanging worker slices for all ships. This supports separating location/salvo data semantically. `loc/state/salvo` exact partition and field shapes are documented as required in FIX_JOBS and bible, not as literal transcript subject names.

## Observed M1 results

- `logs/vM1-spine-1`, `-2`, `-3`: each reports `M1 canonical subjects` and `M1 per-shard wire roundtrip including empty slots and a moved slot` as passing. This establishes those targeted cases passed in the three captured runs, not overall validation.
- Early broader `logs/vM1-spine-1` had an unrelated coordinator failure: `(g2) automatic move-back...` with `AssertionError: w1 got its shards back` (line 144). `logs/vM1-spine-2/-3` passed on both subsequent runs. These are evidence that the broader suite was not clean; they do not show M1 helper failure.
- No fresh checks were run for these notes. Owner paused intermediate testing; do not call M1 validated or complete.
