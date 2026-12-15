# Compliance check: build 69

Date: 2026-12-11. Procedure: `docs/COMPLIANCE_CHECK.md`. Rules: `docs/CORE_RULES.md`.
Scope: uncommitted changes in `mini_mmo/Amann_Mini_MMO_V1` (tracked: `CHANGELOG.md`, `READ_FIRST_MASTER.txt`, `prototypes/02-combat/circular/scale.js`, `circular/sortie.js`, `server.js`, `setting-defaults.test.js`, `sim.js`, `prototypes/shared/bus-nats.js`, `shared/setting-defaults.js`; untracked: `prototypes/shared/settings-registry.js`, `02-combat/settings-registry.test.js`, `02-combat/new-numbers.test.js`, `tools/check-new-numbers.js`, `tools/new-numbers-baseline.json`).
Nothing committed, pushed or edited except this file. `bench.js` not run. Unit tests not run.

**Overall: FAIL.** Four items must be fixed or decided before the commit (see "Fix before commit").

## Session start

- `docs/CORE_RULES.md`, `docs/COMPLIANCE_CHECK.md`: read.
- `docs/DECISIONS_REGISTER.md`, `docs/INDEX.md`: searched for the rows the diff touches (OPS-102, WX-102, ECO-102, CMB-103, CMB-104, SRT-101, SRT-102, CR-14, CR-15); not read in full.
- `node tools/check-doc-index.js`: passes ("covers all 293 documents"). It reads `git ls-files`, so it does not see the new `BUILD_69.md` (see item 7).
- `node tools/check-new-numbers.js --changed`: passes ("688 literals in 6 changed files"). Read-only; baseline not written.

## Before commit

| # | Check | Result | Detail |
|---|-------|--------|--------|
| 1 | Rules 1, 3, 10: no new work on conductor, coordinator, workers | PASS (see defect A and B) | No new call, timer, message or subject. `scale.js` reads `seats.max` once at require time. `sim.js` reads it in the constructor. `sortie.js` reads the two window settings each time `windowOpen()` runs. `worker-runtime.js` and `deployment.js` require `sortie.js`, so the worker side reads the window settings too. |
| 2 | Defaults equal old literals | PASS | `seats.max` 8 = `SEAT_LIMIT_DEFAULT` 8 (`shared/constants.js:18`). `orbital.window.openMinutes` 20 and `closedMinutes` 20 = old `windowSeconds:1200`, `closedSeconds:1200` divided by 60. `tick.ms` 75 = `PLAY_TICK_MS` fallback 75 (`recorder-config.js:16`, `play-shard-conductor.js:18`). `drop.timerSeconds` 0 = off (SRT-101); no old literal. `weather.model` `bandlab`: no old literal in the diff; nothing reads it. |
| 3 | Writes admin-only, existing admin lock | PARTIAL | WebSocket path PASS: `route()` runs `settings` only when `c.admin` (`server.js:526`), the same test as `tune` (`ADMIN_CMDS`, line 576). KV path FAIL (defect C): the bundled `nats-server` starts without auth (`START_MINI_MMO.bat:47`), so any local client can `put` into bucket `amann_settings`. The watch path in `settings-registry.js` (`apply()`) does not call `check()` (type, min, max) or check admin. `GET /settings` is read-only and unauthenticated; it exposes no secret. |
| 4 | Anything not from MassDrift labelled `[OURS - gap-fill]` | PARTIAL | `settings-registry.js` header, `tools/check-new-numbers.js` header and the CHANGELOG entry are labelled. The `settings` command block and `GET /settings` route in `server.js` say only "build 69". Label them. |
| 5 | Nothing deleted | PASS | 16 removed lines in total (`server.js` 4, `setting-defaults.js` 9, `sortie.js`, `scale.js`, `sim.js` 1 each). Each is replaced by an added line on the same construct. No deleted setting name. |
| 6 | Registry per register OPS-102 / owner decisions | FAIL | The file header cites "owner decisions 2026-12-11: JetStream key-value, admin-only writes, everything tunable, nothing locked". `DECISIONS_REGISTER.md` has no row for the registry, its backend, or the admin-only write rule. `tick.ms` and `weather.model` have no row (OPS-102 names tick length limits only in general). `seats.max` has no row. Owner to add rows; no row is written here. SRT-101, SRT-102, OPS-102, WX-102, CMB-103 and CMB-104 match the code. |
| 7 | Index | FAIL (1 missing) | No new doc other than this file. Missing row: `docs/compliance/BUILD_69.md`. Add it after `git add` so the untracked file is covered. No other doc is missing a row. |

## Defects found (not in the rule list)

- **A. `seats.max` is read two ways (important).** `circular/scale.js` runs `AMS.get('seats.max')` at require time. `server.js:67` requires `scale.js` at top level, before `createServer()` calls `AmannSettings.bind(registry)`, and before the registry loads. So `SEAT_LIMIT` (used by `coordinator.js`, `worker-runtime.js`, `play-shard-worker.js`) is always the default 8. But `startSimService` (`server.js:82`) and `Sim` read the registry value. If an admin sets `seats.max` to 16, seats 8 to 15 are rejected by the coordinator's `P.integer(s, 0, SEAT_LIMIT-1)` checks. Restart does not fix it.
- **B. Window setting does not reach worker processes (important).** `AmannSettings.bind()` is process-local. Worker processes never bind, so `windowOpen()` there uses the default 20/20. A live change to `orbital.window.*` changes the gateway side only.
- **C. KV writes bypass the lock and checks (important).** See item 3. Fix options: NATS permissions so only the gateway's account may write `amann_settings`, and run `check()` inside `apply()`.
- **D. Live window change moves the phase (owner note).** `windowOpen()` is `tick*dt % (open+closed) < open`. A live change of `openMinutes` shifts the open/closed phase for every ship at once. Owner to decide whether this setting is `live` or `newWorld`.
- **E. Non-atomic JetStream `set()` (nit).** `writeRecord()` reads the stored version, then puts. Two admins writing at once can get the same version; instances then keep different values until the next write.
- **F. Per-tick registry read in `sortie.js` (nit, CR-12).** Each `RULES.windowSeconds` access calls `AMS.get()`. Cheap (a Map lookup) but avoidable.

## Fix before commit

1. Defect A: read `seats.max` after the registry is bound (for example through a function called in `createServer`), or remove the `scale.js` read and make `SEAT_LIMIT` come from one place.
2. Defect B and C: decide. Either give workers a registry on the same bucket and call `load()`, or document that `orbital.window.*` and `seats.max` are gateway-only and mark them so. Add NATS permissions for `amann_settings`, and run `check()` in `apply()`.
3. Item 6: owner to add register rows for the registry (backend, admin-only writes, scope rules) and for `tick.ms`, `weather.model`, `seats.max`.
4. Item 4: add `[OURS - gap-fill]` to the `server.js` settings command and `/settings` route.
5. Item 7: add the index row for `docs/compliance/BUILD_69.md` after `git add`.

## Follow-up (2026-12-11, before commit)

- Register rows ARC-082 (settings registry) and ARC-083 (new-numbers check) added. Index row for this file added.
- `[OURS - gap-fill]` labels added at the `settings` command and the `/settings` route in `server.js`.
- Values arriving over the KV watch are now checked like `set()` (type, min, max); a bad stored value is ignored with a logged message. The bucket itself still has no per-user access control (recorded in ARC-082 as a known limit).
- `seats.max` has scope `restart`, so reading it once at startup matches its scope. The window settings are `live` in the server process only; other processes need their own registry on the same bucket (not wired yet, recorded in ARC-082).
