# Compliance check: build 74

Date: 2026-12-12. Procedure: `docs/COMPLIANCE_CHECK.md`. Rules: `docs/CORE_RULES.md`.
Scope: uncommitted changes in `mini_mmo/Amann_Mini_MMO_V1` (tracked: `CHANGELOG.md`, `prototypes/shared/setting-defaults.js`, `prototypes/02-combat/setting-defaults.test.js`; plus `docs/DECISIONS_REGISTER.md` and `docs/INDEX.md`, the expected register and index rows; untracked: `prototypes/spine/` with `bus.js`, `streams.js`, `maps.js`, `hash.js`, `testkit.js`, `bus.test.js`, `streams.test.js`, `maps.test.js`). Register row ARC-085 (line 528) and the index row for this file (line 585) were checked, not edited.
Nothing committed, pushed or edited except this file. `bench.js` not run. Run: `node --test bus.test.js streams.test.js maps.test.js` in `prototypes/spine` with no NATS server: 21 pass. The NATS-backed tests return early (skip) without a server, so the JetStream behaviour was NOT exercised. `check-doc-index.js` not run.

**Overall: FAIL on check 4 (one hard-coded timeout in the new bus). Fix before commit. Checks 1, 2, 3, 5, 6, 7 and 8 PASS with the RISKs and nits listed below.**

## Before commit

| # | Check | Result | Detail |
|---|-------|--------|--------|
| 1 | Old game untouched; old path stays the default | PASS | `git status` shows no change to any old game file. Outside `spine/` the code changes are `setting-defaults.js` (additions only, no existing default changed), its test (new EXPECT lines), and `CHANGELOG.md`. `shared/bus-nats.js` is untouched. No file outside `prototypes/spine/` mentions `spine` as code (grep), so nothing starts the spine. The only other changes are the register row and the index row. |
| 2 | No conductor, coordinator or worker logic | PASS (RISK noted) | The spine is bus, streams, key-value maps and a hash. No tick, ack, takeover or worker code. RISK: `maps.js` `initialShardMap()` places shards round-robin over the worker list and `slotsPerShard` sets the default slot layout. That is placement (CR 2, "places shards"). It is a library function, and it must only be called by the coordinator service when that exists. Nothing calls it yet. |
| 3 | Streams match the STEP3 subject table; 8 kept per shard subject (CR-5, ARC-030) | PASS (RISK noted) | `streams.js` gives `raw_inputs`, `inputs.oneoff.<slot>`, `change.<slot>`, `combat.recovery.<shard>` and `value.<kind>`, plus KV `inputs` (key `<slot>.<ship>`). `combat_recovery` uses `max_msgs_per_subject` = `recovery.keepSlices` = 8, and the test checks 8 kept after 12 publishes. `changes.maxAgeTicks` must exceed `keepSlices` (enforced). Not streams in this build: `combat.sync.*`, `combat.slice.<w>`, `interior.events`, `player.<id>.>`; they are not stream rows of the table. RISK: the hot log dedups by `Nats-Msg-Id` only inside `streams.dedupWindowMs` (120000 ms). CR-15 says duplicates are rejected. A money event repeated after 2 minutes is stored twice unless the life-based id design prevents it. The owner should confirm that rule. |
| 4 | No hard-coded numbers outside `shared/setting-defaults.js` (CR-14) | FAIL | `bus.js` lines 113, 192 and 194 default every request, `next()` and `fetch()` timeout to `C.RPC_TIMEOUT_MS` (2000, `shared/constants.js` line 16). No setting covers it. `testkit.js` line 27 uses the same constant. Fix: add a setting (for example `spine.rpcTimeoutMs`, restart scope) and read it through the registry or `S.get`. Other literals are acceptable: `SCHEMA_VERSION = 1` in `bus.js` is a protocol version, not a limit; FNV offset and prime come from `slots.hashOffset` and `slots.hashPrime` (hash.js falls back to `S.get`); zeros in `initialShardMap` are initial values; numbers in the tests are test data. |
| 5 | `[OURS - gap-fill]` labels present | PASS | `bus.js`, `streams.js` (stream names, partitions), `maps.js`, `hash.js` headers; the settings block in `setting-defaults.js`; ARC-085; CHANGELOG entry. Nit: `testkit.js` has no label (test helper, not a feature). |
| 6 | Register row ARC-085 and index row for `BUILD_74.md` exist | PASS | `docs/DECISIONS_REGISTER.md` line 528 (2026-12-12, CURRENT, names the step 3 plan and PRC-013). `docs/INDEX.md` line 585 (`docs/compliance/BUILD_74.md`, review, current). Both were verified, not edited. |
| 7 | CHANGELOG says no fresh data folder is needed | PASS | The Build 74 entry says so. Checked: the save fingerprint in `circular/checkpoint.js` hashes only `sim.js`, `data/combat-data.js`, `ship-store.js`, `checkpoint.js`, `worker-runtime.js`, `deployment.js`, `mining.js` and `sortie.js`. None of these changed, and `setting-defaults.js` is not in the list. |
| 8 | Tests clean up their streams and buckets | PASS (nit) | `streams.test.js` and `maps.test.js` call `deleteAll` in `finally`. `bus.test.js` deletes `dur`, `share` and `ens` in `finally`. Nit: `bus.test.js` (the compare-and-set test) destroys the `kvt` bucket only on the success path, so a failed assertion leaves it behind. Fix: destroy in `finally`. The test prefix is unique per run, so the leak does not reach the old game. |

## Notes (not failures)

- **RISK A (CR 2):** shard placement helpers sit in the spine library (see check 2). Keep them out of any service that is not the coordinator.
- **RISK B (CR 15):** the hot-log dedup window (check 3). Owner to confirm that life-based ids make the window sufficient.
- **RISK C (tests):** the JetStream tests were not run in this check (no NATS server). Run them with `nats-server -js` before commit.
- **Nit:** `maps.js` `slotCache` is per process and has no watch yet, so a second copy sees a planned move only after it reloads the slot map. Acceptable for step 3A.
- **Nit:** with few slots and many shards (for example 100 slots, 72 shards), `slotsPerShard` = 2 leaves shards 50 to 71 empty. Not a bug at the default size.

## Follow-up

- Check 4 fix (timeout setting) and the `kvt` cleanup are the two changes needed before commit.

## Follow-up (2026-12-12, before commit)

- Check 4 fixed: the spine bus now takes its default wait from the new setting `bus.rpcTimeoutMs` (2000, scope restart) instead of the shared constant. Expected-settings test updated.
- The reviewer ran without a broker and saw the JetStream tests skip. The main session then ran them against a JetStream test server: bus, streams and maps tests all pass (21 plus the JetStream cases), and no test streams or buckets are left behind.
- Carried forward: the `hot_log` dedup window is 120 s and must be checked against CR-15 in step 4 (life-based ids make it safe only while the window outlasts any replay); the placement helpers in `maps.js` belong to the coordinator (build 77) and must not be used by workers or the conductor; one test bucket can leak if an assertion fails mid-test (nit).
