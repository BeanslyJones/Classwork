# Compliance check: build 68

Date: 2026-12-11. Procedure: `docs/COMPLIANCE_CHECK.md`. Rules: `docs/CORE_RULES.md`.
Scope: uncommitted changes in `mini_mmo/Amann_Mini_MMO_V1` (35 modified files), untracked `prototypes/shared/constants.js`, untracked `docs/BUILD_68_OWNER_CASES_2026-12-11.md`.
Nothing committed, pushed or edited except this file.

**Overall: FAIL.** Three items must be fixed before the commit (see "Fix before commit").

## Session start

- `docs/CORE_RULES.md`: read.
- `docs/DECISIONS_REGISTER.md`, `docs/INDEX.md`: checked for the rows the diff touches; not read in full.
- `node tools/check-doc-index.js`: passes ("covers all 291 documents"). This is not evidence for the new doc (see step 1).

## Before commit

| # | Check | Result | Detail |
|---|-------|--------|--------|
| 1 | Index | **FAIL** | `docs/BUILD_68_OWNER_CASES_2026-12-11.md` has no row in `docs/INDEX.md` (0 matches). `tools/check-doc-index.js` reads `git ls-files`, so untracked files are never checked. |
| 2 | Decisions | NOT VERIFIED | No session decision list was supplied. The diff adds no owner decision. The register has no build 68 entry. |
| 3a | Rule 1, 3, 10: conductor and workers do no new work | PASS | Conductors (`play-shard-conductor.js`, `massdrift-conductor.js`, `live-shard-conductor.js`, `circular/runtime-host.js`) and workers (`massdrift-worker.js`, `live-shard-worker.js`, `play-shard-worker.js`, `shard-bench-worker.js`, `sim-worker.js`) only read a constant in place of a literal. No new call, timer or message. Subject strings are unchanged (`runtime-host.js` builds the same `circular.v1.*.cargo-1` strings from `CP`). |
| 3b | Rule 2: coordinator | PASS | `server.js` and `gateway.js` change only literal reads and the static route for `/shared/constants.js`. |
| 3c | Rule 4, 11: new service, gap-fill label | NOTE | No new service or feature. `shared/constants.js` is a refactor with no `[OURS - gap-fill]` label in the CHANGELOG entry. Owner to say whether a shared constants module needs the label. |
| 3d | Rule 14: no new hard-coded number | PASS | No new numeric literal in production lines. The eight numbers in `constants.js` already existed. `constants.js` is a default source, not yet the settings registry: rows in `docs/SETTINGS_INVENTORY_2026-12-11.md` stay `[V]` until build 69. |
| 3e | Rule 15: value saved with unique id | N/A | No money or item code in the diff. |
| 3f | Register consistency | PASS | The diff touches no register row. Nothing contradicts a current decision. |
| 4a | Value check: old vs new literals | PASS (production code) | Every replaced literal equals the old one: `WX_PER_TICK` 3, `HEARTBEAT_MS` 1000, `BUS_URL` `nats://localhost:4222`, `CARGO_PARTITION` `cargo-1`, `TOKEN_MIN_BYTES` 32, `RPC_TIMEOUT_MS` 2000, `FLEET_DEPLOY_SEC` 20 (also `combat.html` default, now set by JS), `SEAT_LIMIT_DEFAULT` 8. |
| 4b | Test value change | PASS (disclosed) | `server.test.js` speed 0.5 becomes 1.5 in input and assertions. Game default is still 0.5 (`server.js:79`), accepted range 0.1 to 2. CHANGELOG says so. |
| 5 | Nothing deleted | **FAIL** | `03-architecture/BASELINE.md` is rewritten, not part of build 68. Recorded benchmark replaced: gating OFF mean 0.926 to 1.946 ms; shots 12908 to 0; tier split 24/14/62 to 0/6/94; projectiles fired 12302 to 0. The text includes unrendered `${scale1k.mean.toFixed(2)}`, which matches the template in `03-architecture/bench.js`, so the file was probably overwritten by running that script. The whole file also changed CRLF to LF. CHANGELOG does not mention it. |
| 5b | Nothing deleted: other | PASS | `combat.html` default values removed from HTML are set by JS from the constant, not lost. No pure-deletion hunks elsewhere (31 hunks are pure additions; all others pair a removed and an added line). |

## Other findings (not in the rule list)

- `prototypes/02-combat/sim.js:36` reads the browser global `AmannConst` with no guard. It works today: only `combat.html` loads `02-combat/sim.js`, and it loads `constants.js` first. Any new page that loads that `sim.js` must load `constants.js` first.
- `shared/inventory/service.js` checks `secret.length` (characters) against `TOKEN_MIN_BYTES` (bytes). Same value 32, but the name is wrong for that check. Nit.
- `shared/wx/planet-weather.js` (`LEAD` 1) and `shared/wx/bands-worker.js` (`LEAD` 2) differ and are correctly left alone.
- `play-shard-worker.js` line 9: line ending changed from LF to CRLF with no content change. Nit.
- `server.js:573`: `require(...)` inside the request path. Cached, so harmless. Nit.

## Fix before commit

1. Restore `mini_mmo/Amann_Mini_MMO_V1/prototypes/03-architecture/BASELINE.md` from HEAD (`git checkout -- <that path>`). If the bench must be re-run, record the result properly in a separate change.
2. Add an index row for `docs/BUILD_68_OWNER_CASES_2026-12-11.md` and its status. Run the index check after `git add` so the untracked file is covered.
3. Owner: decide whether the shared constants module needs the `[OURS - gap-fill]` label.


## Follow-up (2026-12-11, before commit)

- BASELINE.md restored from HEAD. A benchmark run during testing had overwritten it; no build 68 change touches it. Rule 4 now PASS.
- Index rows added for the owner cases doc and this file. Index check run after `git add`.
- `constants.js` only holds same-value copies of existing numbers, so it is not a new design (no gap-fill label needed); owner may overrule.
