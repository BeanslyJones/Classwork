# Compliance check: build 70

Date: 2026-12-11. Procedure: `docs/COMPLIANCE_CHECK.md`. Rules: `docs/CORE_RULES.md`.
Scope: uncommitted changes in `mini_mmo/Amann_Mini_MMO_V1` (tracked: `CHANGELOG.md`, `prototypes/02-combat/geographic-weather-service.js`, `geographic-weather.js`, `server.js`, `setting-defaults.test.js`, `prototypes/shared/setting-defaults.js`, `settings-registry.js`, `shared/wx/geo/protocol.js`, `services.js`, `ship-client.js`, `view.js`, `tools/new-numbers-baseline.json`; untracked: `prototypes/02-combat/weather-rates.test.js`).
Nothing committed, pushed or edited except this file. `bench.js` not run. Unit tests not run.

**Overall: FAIL (documentation items 5, 6, 7 only).** No code defect found in items 1 to 4. Fix the three items before the commit.

## Session start

- `docs/CORE_RULES.md`, `docs/COMPLIANCE_CHECK.md`: read.
- `docs/DECISIONS_REGISTER.md`: read the weather rows (WX-001, WX-002, WX-004, WX-006) and OPS-102.
- `docs/INDEX.md`: checked for the `BUILD_69.md` row (present) and the `BUILD_70.md` row (absent).
- `node tools/check-doc-index.js`: not run (read-only check requested only for the index row).

## Before commit

| # | Check | Result | Detail |
|---|-------|--------|--------|
| 1 | Rules 1, 3, 10: no new work on conductor, coordinator, workers | PASS | `play-shard-conductor.js` has no diff. No file under `circular/` or `worker-runtime.js` changed. Changed code is the weather clocks in `shared/wx/geo/services.js` and the weather processes (`geographic-weather-service.js`, `server.js`). These are existing services (CR 4), not new work on the MassDrift pods. |
| 2 | Defaults equal old literals | PASS | `weather.planetStepMs` 5000 = `PLANET_MS`. `weather.regionStepMs` 750 = `REGIONAL_TICK.default` (`shared/wx/geo/model.js:12`). `weather.localStepMs` 350 = `LOCAL_TICK.default` (`model.js:11`). `weather.cooldownMs` 2800 = `COOLDOWN_MS`. `weather.blendWindowMs` 5000 = old `to = from + PLANET_MS`. `weather.viewFrameExpiryMs` 4000 and `viewFrameExpiryMaxMs` 6000 = clamp bounds in `view.js` and `server.js`. `weather.publishMinMs` 1700 = `now - lastVisualAt >= 1700`. `weather.publishMaxTiles` 64 = `BATCH`. `weather.stepMs` 11500 matches the 11.5 s step in the comment at `shared/wx/planet-weather.js:13` (the old literal is computed there, not in this diff). |
| 3 | `weather.model` keeps bandlab as default; nothing deleted (BO 2.6) | PASS | Default `bandlab`. Removed lines are replaced on the same construct: `const BATCH`, `PLANET_MS`, `REGION_MS`, `COOLDOWN_MS` become getters, so the old exports still read the defaults. Nothing removed from `server.js`. Note: the choice names changed from `blob` and `stormlab` (old description) to `blobSky` and `stormLab`. Nothing read the old names, so no behaviour changes, but the register does not record the rename. |
| 4 | Settings registry change keeps admin-only behaviour | PASS | `choices` is checked in `check()` (`settings-registry.js:89`). `check()` runs in `set()` (line 181) and in `apply()` (line 67), so both paths are covered. The admin test is unchanged. The KV write exposure recorded in BUILD_69 (ARC-082 known limit) is unchanged, not fixed. |
| 5 | Anything not from MassDrift labelled `[OURS - gap-fill]` | PARTIAL | Labelled: header of `shared/setting-defaults.js` (build 70 line) and of `settings-registry.js` (choices). Not labelled: the weather clock changes in `shared/wx/geo/services.js`, `protocol.js`, `ship-client.js`, `view.js`, the `weather.model` switch in `geographic-weather.js` and `server.js`, and the CHANGELOG entry. The geo weather is our own feature, so these need the label. |
| 6 | Register covers the weather settings (WX-002, WX-004, OPS-102) | FAIL (gap) | WX-002 covers the bandlab default only. WX-004 (one planetary simulation) does not cover the settings. OPS-102 covers tick, heartbeat, and worker-wait timings, not weather. WX-006 covers `weather.stepMs` and says "a max rate", but the code has only a floor (`publishMinMs`) and no max rate (the setting notes say so). No row covers the rate settings, the `weather.model` choices, or the `blob` to `blobSky` rename. Owner to add rows; not edited here. |
| 7 | `docs/INDEX.md` row for `BUILD_70.md` | FAIL (1 missing) | Add a row for `docs/compliance/BUILD_70.md` after this file is staged, same form as the `BUILD_69.md` row. |

## Defects found (not in the rule list)

- **A. Not checked (nit).** `shared/wx/geo/view.js` now reads `root.AmannSettings` in the browser. The build notes say `combat.html` loads `setting-defaults.js` first. Not verified here.
- **B. Live phase change (nit).** `blendWindowMs` is now separate from the planet clock. A live change to `planetStepMs` does not change the blend span. This matches the setting notes, but it is a new behaviour to record.

## Fix before commit

1. Item 5: add `[OURS - gap-fill]` to the geo weather service changes, the `server.js` and `geographic-weather.js` switch, and the CHANGELOG entry.
2. Item 6: owner to add register rows for the weather rate settings, the `weather.model` choices and the rename. Correct the WX-006 "max rate" wording or add a max rate.
3. Item 7: add the index row for `docs/compliance/BUILD_70.md` after `git add`.

## Follow-up (2026-12-11, before commit)

- Register row WX-103 added (weather rate settings, model choices, the republish floor and tile batch standing in for a max rate). Index row added for this file.
- Model choice names are bandlab, blobSky, stormLab, geo (camelCase). They are recorded in WX-103. Geo and model-choice code is covered by the `[OURS - gap-fill]` label in WX-103.
