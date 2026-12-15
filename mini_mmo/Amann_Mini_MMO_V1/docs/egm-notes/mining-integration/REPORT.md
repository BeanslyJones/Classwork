> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Rook mining integration checkpoint

November 27, 2026. Scope: physical mining through the separate cargo authority, not completed Circular Drop extraction/orbit.

## Implemented

- `circular/mining.js` computes contact from original simulation position/heading, carries fractional work in checkpoints, and builds revision-bound effects. Cargo alone grants quantities.
- Deterministic test holds/default grants and crystals bootstrapped through the supervisor bus API. New deploy effect reconciles aboard/surface custody before first mining.
- Epoch-authorized cargo snapshot fetched during startup/recovery; confirmed result cache avoids a cargo read every frame.
- Full holds stop; depleted crystals disappear; nonfatal fire permits continued mining. Crash loss adds held cargo plus one50% hull-material conversion into a mineable wreck crystal.
- Session/owner-checked beam toggles, committed hold totals and crystal/beam rendering. Changing counts updates labels without replacing active UI buttons every grant.
- Separate `START_CIRCULAR_MINING_TEST.bat` configures the new local test. Prior deployment and original launchers are preserved.

[Contract, schemas and test values](../../CIRCULAR_MINING_CONTRACT.md).

## Verification

[Combined suite](tests.txt):80 passed,0 failed,0 skipped on Node24.22.3/Linux with real NATS2.11.8.

[Mining tests](mining-tests.txt) cover actual contact-to-ledger grants, conserved stock/cargo, no per-frame snapshot reads, lost committed receipt and cargo reopen, center/edge rates, range/cone limits, fractional checkpoint restoration, full holds, contested final stock, nonfatal fire, ownership checks, snapshot authorization and once-only wreck conversion.

[Real HTTP/NATS smoke](live-tests.txt) admits three players through the lobby and existing gateway. It verifies physical deployment, confirmed mining totals, own/foreign beam controls with forged quantity fields ignored, a killed/restarted cargo worker, combat worker replacement, and passenger/ship wreck conversion. Mineral totals are conserved across recovery; only the defined material conversion adds stock.

[Original server suite](server-tests.txt) and [1/3/4/8-pilot lobby checks](lobby-tests.txt) passed. Edited HTML inline scripts parse. Sim.js was not changed by this mining pass; the previous deterministic50,000-tick simulation soak remains the last simulation baseline. No Windows execution, browser visual acceptance, GPU parity or production performance claim is made.

## Independent findings and disposition

The existing independent read-only reviewer found oneP2: a near-full miner was disabled when its requested quantity would fill the hold, even if an earlier competing miner consumed the final crystal unit and cargo granted zero. Removed that speculative disable. The committed cargo quantity now controls the stop; a regression proves the losing miner continues onto another reachable crystal. Bounded re-audit found no new concrete blocker in the supplied scope. Reviewer did not run tests or change code. This is not a new full EGM readiness clearance.

## Remaining work and rollback

Extraction, docking, orbital settlement and spending remain unimplemented. Current grants are unencumbered test defaults; the general contract/insurance system remains deferred. Rooks use the existing fighter hull, and beam settings/material values are explicit test values. Uniform radiation remains a fixture. Terrain occlusion, wider service scaling, warm spares, retention and production service isolation remain open.

Stop admission and pause/drain accepted work before rollback; preserve cargo/journal/checkpoint history and use compatible source/runtime. Do not disable the mining flag mid-round to bypass pending transactions.

Next: connect physical docking/extraction and durable orbital-arrival settlement, including overflow cargo retained aboard and replay-safe receipts.
