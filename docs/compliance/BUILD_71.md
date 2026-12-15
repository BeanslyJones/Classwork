# Compliance check: build 71

Date: 2026-12-11. Procedure: `docs/COMPLIANCE_CHECK.md`. Rules: `docs/CORE_RULES.md`.
Scope: uncommitted changes in `mini_mmo/Amann_Mini_MMO_V1` (tracked: `CHANGELOG.md`, `prototypes/02-combat/combat.html`, `server.js`, `setting-defaults.test.js`, `prototypes/shared/setting-defaults.js`, `prototypes/shared/wx/geo/view.js`; untracked: `prototypes/shared/wx/smooth-frames.js`, `prototypes/02-combat/weather-frame-smooth.test.js`). Register row WX-104 and index row for this file were checked, not edited.
Nothing committed, pushed or edited except this file. `bench.js` not run. Unit tests not run.

**Overall: PASS (checks 1 to 5).** Two risks in `view.js` (A, B below) are for the owner to accept or fix; neither breaks a rule.

## Session start

- `docs/CORE_RULES.md`, `docs/COMPLIANCE_CHECK.md`: read.
- `docs/DECISIONS_REGISTER.md`: WX-104 row found (line 524), CURRENT, owner step 2 plan approval. Not read in full.
- `docs/INDEX.md`: `BUILD_71.md` row found (line 581).
- `node tools/check-doc-index.js`: not run (read-only check requested only for the index and register rows).

## Before commit

| # | Check | Result | Detail |
|---|-------|--------|--------|
| 1 | Rules 1, 3, 10: no new work on conductor, coordinator, workers | PASS | No diff under the conductor, coordinator or worker files (`play-shard-conductor.js`, `circular/`, `worker-runtime.js`). `server.js` diff is one static route line (`/shared/wx/smooth-frames.js`); no publishing code changed. The change is client-side in `shared/wx/geo/view.js` and a new pure module, so it is a client feature, not MassDrift work (CR 3, CR 10). |
| 2 | Old behaviour reachable, nothing deleted | PASS | `weather.smooth.enabled` 0 gives mode `off`: `sampleTrack` returns the newest frame unchanged, and `setTime()` sets `shown` to undefined so `sampleRegional` and `fieldRevision` read `frame` as before. Covered by `weather-frame-smooth.test.js` (enabled = 0 test and the view test with the real setting). The `view.js` diff only replaces lines in `accept`, `clear`, `setTime`, `fieldRevision` and the UMD header; no function or export is removed. `wxClient` and the old path stay. Default is 1, so smoothing is on by default; that is a behaviour change, recorded in CHANGELOG and WX-104. |
| 3 | No new hard-coded number outside `shared/setting-defaults.js` (CR 14) | PASS | New settings are in `setting-defaults.js`: `weather.smooth.enabled` (1) and `weather.smoothDelayMs` (0). `view.js` adds no numeric literal. `smooth-frames.js` has only structural maths: clamp bounds 0 and 1, the discrete switch at 0.5, the half-turn `period / 2`. These are not counts, limits or rates, so they are not settings. The `delayFor` fallback reads the layer step from settings, not a literal. Tests use literal 750 and 1000 steps; tests are not production numbers. |
| 4 | Anything not from MassDrift labelled `[OURS - gap-fill]` | PASS | Label present in: header of `shared/wx/smooth-frames.js`, the `view.js` header and two comments in `createView`, the `setting-defaults.js` build 71 comment, the CHANGELOG build 71 entry, the test file header, and WX-104. |
| 5 | Register and index rows exist | PASS | WX-104 row present in `docs/DECISIONS_REGISTER.md` (line 524); `BUILD_71.md` row present in `docs/INDEX.md` (line 581). Not edited. |
| 6 | `view.js` risk review | RISK | See A and B. Not a rule breach. |

## Defects found (not in the rule list)

- **A. Per-frame allocation in the render path (risk).** While a blend is running, `a` changes on every `setTime()` call, so the cache test `r.a === shownA` never hits. Each render then runs `blendArrays` over the whole regional grid (new nested arrays) and `Object.assign`. At 60 Hz this is a full copy of the regional frame every render, against rule 16 (performance first). Suggest reusing one output buffer per track, or caching by a quantised `a`.
- **B. Clock offset jitter (risk).** `offset = frame.now - Date.now()` is re-estimated on every arrival and includes one-way latency and jitter. The render time jumps by that jitter each frame. The 750 ms delay is the only cushion, so jitter above one step gives a visible snap or a hold. Suggest a smoothed offset (a minimum or moving average over recent frames), as the `wx-rad` maps may already do.
- **C. Not checked (nit).** `setTime()` must run before each sample, or `sampleRegional` reads a stale `shown`. Confirm the caller order in `combat.html`.

## Fix before commit

None required for PASS. Owner to decide on A and B (fix or accept as known limits, and say which in CHANGELOG).

## Follow-up (2026-12-11, before commit)

- Smoothing is on by default (`weather.smooth.enabled` 1); that is the intended new client behaviour. Setting it to 0 restores the old path.
- Risks carried to the owner's by-eye check: a regional-grid copy per render while blending (cost grows with grid size; measure in the browser), and the clock offset is re-estimated per frame, so jitter above one step could cause snaps. A filtered offset is the likely fix if it shows.
