# Build 82 (4C) compliance review — preliminary

**Reviewer:** Luna substitute (read-only code review). **Status:** preliminary PASS
for the reviewed changes; full scale ladder and owner report are pending. The lead
reports 12 tests green, the added settings test green, and the three 5-player modes
under budget. I did not run tests, servers, scripts, or the full ladder.

## Docs read

- `docs/COMPLIANCE_CHECK.md` (full)
- `docs/REVIEW_BRIEF_TEMPLATE.md` (full)
- `docs/CORE_RULES.md` (full)
- `docs/DECISIONS_REGISTER.md` (full; especially ARC-061, PRC-015, ARC-089–092)
- `docs/INDEX.md` (full; relevant entries for the build order, hand-off brief,
  settings inventory, step 4 plan, handoff, and compliance reports)
- `docs/HANDOFF_2026-12-12.md` (relevant sections 2, 5–7)
- `docs/HANDOFF_DESIGN_BRIEF.md` (sections 10.1–10.4)
- `docs/STEP4_BUILD_PLAN_2026-12-12.md` (full)
- `docs/BUILD_ORDER_2026-12-11.md` (steps 4 and 10; relevant run and scale rules)
- `docs/SETTINGS_INVENTORY_2026-12-11.md` (scope/exclusion notes)
- `mini_mmo/Amann_Mini_MMO_V1/prototypes/shared/setting-defaults.js` (harness
  setting definitions used by the ladder)
- Build 82 files: `prototypes/ladder/runner.js`, `profile.json`, `settings.js`,
  `players.js`, `gateway-adapter.js`, `metrics.js`, `runner.test.js`,
  `players.test.js`, `gateway-adapter.test.js`, `metrics.test.js`,
  `players-progress.txt`, and `metrics-progress.txt`.

## Findings (highest severity first)

No blocking compliance finding remains in the reviewed ladder files. The initial
CR-14 concern about profile values is addressed by the new ladder-only defaults
in `profile.json` and the validated override loader in `settings.js`; runner
settings remain isolated from the game's settings registry.

**P2 — Full scale gate remains open.** The lead's 5-player three-mode smoke run
does not prove the required 5–1,000 player ladder in all three modes or check 7 at
each point. The runner estimates 21 runs and refuses the full run without
`--owner-approved`; the owner must run it and attach/review its report before the
build is treated as complete. This follows the owner-run limit in PRC-015 / CR-14
and the step 4 plan. No full ladder result was available to this review.

**P3 — Report omits effective shot profile fields.** `runner.js` returns the
profile and `settings` overlay, but the report does not include the resolved
`test.shotsPerSecond` or `test.crossShardFireShare` values read from shared
defaults. The work uses those defaults, but printing the effective values would
make each result self-describing and confirm the planned 2 shots/second and 50%
cross-shard profile. This is a reporting gap against `STEP4_BUILD_PLAN` (load
profile/measurement), not a core-rule violation.

## Rule and decision checks

| Check | Result | Basis |
|---|---|---|
| CR-1 conductor scope | PASS | Ladder starts the existing conductor through `createWorld`; no conductor implementation changed. |
| CR-2 coordinator scope | PASS | Uses the existing coordinator only to move one occupied slot; no coordinator code changed. |
| CR-3 / CR-10 worker scope | PASS | Uses the existing virtual worker and stub sim; no production worker or combat simulation change. |
| CR-4 / CR-8 / CR-9 service boundaries | PASS | Uses real gateway, admission and validator copies; additions are test-only clients, adapters and metrics. |
| CR-11 / PRC-015 | PASS | The gateway and admission services are real build-78 services; memory transport is the explicitly owner-approved transport. All client inputs enter via gateway/raw-inputs/validators. Files are labelled `[OURS - gap-fill]` where the harness adds behavior. |
| CR-12 / CR-13 | PASS with scale gate open | Per-copy service counters, stream rates/lag and worker metrics are collected. Full ladder evidence remains pending (P2). |
| CR-14 numbers/settings | PASS | Ladder defaults are in `profile.json` under named test settings; `settings.js` validates allow-listed environment overrides. The game registry is not mutated. Shared harness settings supply shot rate and cross-shard share. |
| CR-15 value safety | PASS / not applicable | No money or item value path is introduced. Admission emits ordinary test add-ship changes through the existing service path. |
| Current register decisions | PASS | PRC-015 is followed; no new owner decision or changed architecture rule was introduced. |

## Unrecorded decisions

None found. The four gateway/validator/admission copies and the in-memory
transport are test configuration; the transport choice is already recorded in
PRC-015. Ladder-only test settings are explicitly marked as gap-fill.

## Verification status

Lead-reported evidence only: 12 tests green, the settings test green, and three
5-player modes within budget. Reviewer did not independently execute these checks.
Full scale run (21 runs across 5, 25, 50, 100, 250, 500 and 1,000 players in
static, scripted and bots modes), the complete check-7 evidence at every step,
and final owner report remain pending.

Lead follow-up after review: the runner now records both effective settings under
load.shotsPerSecond and load.crossSlotShare. Confirmed 2 and 0.5 in a fresh
scripted five-player run. The stub chooses slots, so the actual cross-shard
fraction must still be measured separately. Scripted 25 also passed before the
report-only addition. Full ladder pending.

## Continuation verification — Build 82 remains open

The owner authorized continuing the full ladder. Local test-only profile change
from 6 to 28 shards keeps 24 initially occupied slot addresses distinct and leaves
one spare shard per worker. This changes the recovery stream workload. Compare
only runs using this profile. No existing JavaScript file was changed.
The new offline checker and its tests are test tooling only. The timing budget
remains 75 ms. All 15 tests passed with no skips. The default ladder failed
8 of 21 cases. No Build 83 sign-off. See CONTINUE.txt for the per-case log.

The full run used a standalone NATS 2.11.8 server with JetStream, not a cluster.
From the mini MMO root the command was
`node prototypes/ladder/runner.js --all --owner-approved`.
Estimated 6.3 minutes, measured about 4 minutes 53 seconds to last row.
All 113,415 cross-slot claims in 225,255 raw claims crossed shards, none unknown.
These counts cannot prove claim application, and the audit found damage mismatches.
The worker timing includes tick work after callback entry, not full client latency.
Four copies each of gateway, admission and validator were in the same process as
the virtual workers. The separate twelve-copy experiment is excluded from verdicts.
No game, worker, coordinator, conductor or production settings change is approved
by these results. Check 11 and other handoff section 5 decisions remain open.

## Isolated follow-up on 5ded681

Trial code under prototypes/ladder/trial is opt-in, in a dedicated Node process.
CR-1 through CR-4 and CR-10: existing worker, conductor, coordinator and validator
sources unchanged. The test substitutes the worker's tick map lookup, optionally
batches recovery reads and schedules concurrent validator handlers. No production
behavior is approved. CR-14: handler width is a command argument, read width is
TRIAL_READS, defaults are serial. CR-15: no inventory or monetary writes.
No change to deadlines, input count, budget or acceptance checks. No new owner
decision. The pre-existing profile is used except for the explicitly labeled
later-move runs. Review is preliminary. No full-scale or Build 83 sign-off.

The test remembers announcements for one bounded run only. Missing map history
fails the test. An unexpected fresh start is flagged after the fact. A worker
restart still needs authoritative map history and must prevent fresh admission
of a previously owned slot. Per-player ordering in the concurrency experiment
is local to a copy. Cross-copy redelivery, restart and fencing need independent
coverage before any integration. The trial uses the same downstream writes and
acknowledgments. No claim of sustained capacity follows from draining at shutdown.

## Virtual LAN cargo experiment 2026-12-12
Separate from the ladder gate. The opt-in tools/cargo-trial generator creates
a temporary tree with one list check substituted. No tracked game files changed.
Independent review found no blocker for isolated testing. The checks are now
explicitly invoked only in the generated copy. No generic exemption for enlarged
lists. The regeneration path uses the configured seat range and trial defaults.
It establishes matching default inventory content, not a separate roster proof.
Original supervisor, asset, grant, ID and transaction checks still execute.
15 tests passed. SQLite replay does not establish production value durability.
The 250-pilot LAN case still fails journal and NATS limits. No rollout authorized.

### 82AV–82AZ | Virtual LAN comparison and journal recovery

The existing two-worker Core NATS launcher met both 50-pilot timing targets
in one of two clock runs and neither conductor run. All 60 sampled restore
checks passed across those four runs. Neither 250-pilot diagnostic delivered
frames. Both attempted 250 deploy effects and logged INVALID_SCHEMA.
Conductor also exceeded the NATS limit on state.full.

The isolated cargo trial passed 25 tests including a counterexample to
independent deployment commits. Reopening and replaying the first receipt
left 128 deployed and 122 aboard. Preserve lastGoodTick and VAL-010/023.
Test one durable group decision before changing any runtime behavior.
JetStream check 7 remains open. No runtime or limit changes.
