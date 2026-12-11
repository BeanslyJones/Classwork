# Compliance check: build 72

Date: 2026-12-11. Procedure: `docs/COMPLIANCE_CHECK.md`. Rules: `docs/CORE_RULES.md`.
Scope: uncommitted changes in `mini_mmo/Amann_Mini_MMO_V1` (tracked: `CHANGELOG.md`, `READ_FIRST_MASTER.txt`, `prototypes/02-combat/combat.html`, `server.js`, `sim.js`, `tools/check-new-numbers.js`, `tools/new-numbers-baseline.json`; untracked: `prototypes/02-combat/data/combat-data.js`, `prototypes/02-combat/combat-data.test.js`). Register row CMB-105 and index row for this file were checked, not edited.
Nothing committed, pushed or edited except this file. `bench.js` not run. Only `combat-data.test.js` was run (5 of 5 pass). A Node comparison of the build 71 `sim.js` (from `git show HEAD`) against the working tree was run from a scratch file outside the repo.

**Overall: PASS on checks 1 to 3 and 5 to 7. Check 4 is a RISK, not a breach. One extra RISK (save fingerprint, below) is recommended as a fix before commit.**

## Session start

- `docs/CORE_RULES.md`, `docs/COMPLIANCE_CHECK.md`: read.
- `docs/DECISIONS_REGISTER.md`: CMB-105 row found (line 525), CURRENT. Not read in full.
- `docs/INDEX.md`: `BUILD_71.md` row found (line 581); `BUILD_72.md` row found (line 582).
- `node tools/check-doc-index.js`: not run (this check covers the index and register rows only).

## Before commit

| # | Check | Result | Detail |
|---|-------|--------|--------|
| 1 | `sim.js` behaviour unchanged (CR 3, CR 10) | PASS | The `sim.js` diff is one hunk (`@@ -36,165 +36,31 @@`). Logic edits, all listed: (a) `TUNABLES`, `CLASSES`, `GRADE_SPEED`, `GRADE_LOCK` are now `DATA.copy(...)` of the library, same values. (b) `CLASSES.heavy.launcher = 'rocket'` (a post-assignment) moved into the library's heavy row. The value is the same, but the key position changes (launcher is now the 9th key, not the last); grep finds no code that iterates row keys. (c) `ordnance()` reads its fixed numbers from `DATA.ordnance`; the torpedo `damage` 38.8 is read too. Same returned keys and order. (d) `iconRadius()`: the if-chain is now `DATA.iconScale[clsName] || 1`. Same result for all nine classes. Nit: a name that exists on `Object.prototype` (for example `constructor`) would return a function, not 1; no real class name does this. (e) Top-of-file require / browser-global branch, the same pattern as `AMC` and `AMS`. No other logic changed. Nothing in workers, conductor, coordinator or gateway changed. |
| 2 | Values equal (at least 15 spot checks) | PASS | Node comparison, build 71 `sim.js` (HEAD) against the working tree: all 68 `TUNABLES` (value, min, max, tooltip, key order) and all 9 `CLASSES` rows are equal by JSON deep-equal. `CLASS_LIST`, `BUILDABLE`, `SONGS`, `iconRadius` and `lockZoneRadius` (all 9 classes) are equal. Spot checks: `momentumDrain` 0.0275, `tickRate` 30, `missileSpeed` 175, `torpedoReload` 4, `fleetBudget` 2000, `gateDormantDist` 1400, `fleetDeploySec` 20 (from `AMC.FLEET_DEPLOY_SEC`), `lockCatch` 55, `heavy.launcher` rocket, `capital.energyMax` 678, `capital.battery` {300, 5, 200, 15}, `carrier.energyMax` 1600. Ordnance and lock grades read from the HEAD diff against the library: missile ttl 4.5, aoe 30, cost 6, vsCapital 1.5; rocket turn 0, ttl 1.6, aoe 24, cost 3, vsCapital 1; torpedo ttl 6, damage 38.8, aoe 30, cost 6, vsCapital 4.0; grade speed [1.7, 1.7, 1.0, 0.55], lock [0, 0.5, 0.8, 1]; icon scale bomber/heavy/torpedo 1.3, interceptor 0.8. |
| 3 | `tune` mutates a copy; library deep-frozen | PASS | `sim.js` sets `TUNABLES = DATA.copy(DATA.tunables)` and `CLASSES = DATA.copy(DATA.classes)`. `combat-data.js` runs `deepFreeze` on every table and `Object.freeze`s the export. `combat-data.test.js` (5 of 5 pass) asserts: a write to a frozen value throws; changing `sim.TUNABLES` and `sim.CLASSES` leaves the library unchanged; a new `Sim` sees the changed value; the test restores the values. |
| 4 | `tools/check-new-numbers.js` data exclusion documented and not a loophole (CR 14) | RISK | The exclusion is `path.basename(cur) === 'data'`, which applies to every `.js` file in any folder named `data` under the scanned folders. It is documented in the tool header, the CHANGELOG entry and CMB-105. Today it is not a breach: the only `.js` in a `data` folder is `combat-data.js`, and `prototypes/shared/components/data/` holds JSON packs only. But it is a loophole by construction: a logic file placed in any folder named `data` is no longer counted. The total falls 4443 to 4151 (-292), which equals `sim.js` 529 to 237. This is relocation, not reduction: the same literals are now in the library, uncounted, and none became settings. |
| 5 | Register row CMB-105 and index row for BUILD_72.md exist | PASS | CMB-105 at `docs/DECISIONS_REGISTER.md` line 525, date 2026-12-11, status CURRENT. Index row for `docs/compliance/BUILD_72.md` at `docs/INDEX.md` line 582. Not edited. Nits: CMB-105 does not state what it supersedes; its source reads "owner answer in session", so the exact owner wording cannot be checked from the repo. |
| 6 | CHANGELOG states a fresh data folder is required | PASS | The Build 72 entry begins "FRESH DATA FOLDER REQUIRED". `READ_FIRST_MASTER.txt` line 2 says the same. The claim is correct: `prototypes/02-combat/circular/checkpoint.js` line 9 hashes `sim.js` into `BUILD`. |
| 7 | Nothing deleted | PASS | `git diff --name-status` shows only `M` and untracked entries; no `D`. Every literal removed from `sim.js` appears in the library. No test or document was removed. |
| 8 | Save fingerprint covers the numbers | RISK | `circular/checkpoint.js` line 9 builds `BUILD` from `sim.js`, `worker-runtime.js`, `deployment.js`, `mining.js` and `sortie.js`. It does not include `02-combat/data/combat-data.js`, where the simulation numbers now live. A later number change made only in the library would not change `BUILD`, so an old save would load under new numbers without the INCOMPATIBLE_CHECKPOINT error. This build is covered only because `sim.js` also changed. |

## Defects found (not in the rule list)

- **A. Save fingerprint misses the library (RISK, recommended fix before commit).** Add `combat-data.js` to the `BUILD` hash in `circular/checkpoint.js` line 9. This changes `BUILD` for this build too, which is already covered by the fresh-folder requirement.
- **B. `data/` folder exclusion is broad (RISK, owner decision).** Narrow it to `prototypes/02-combat/data/`, or require a header marker such as the "DATA PACK" line, so a logic file cannot pass by its folder name alone.
- **C. Counted total drops by relocation (RISK, owner awareness).** The 292 literals that left the count are fixed constants (ordnance, lock grades, icon scales, class rows). CR 14 says every number is a setting with a default. These were not made settings in this build; the count only moved.

## Fix before commit

Recommended: A. Owner to decide B and C (fix, or accept as known limits and say so in CHANGELOG). None breaks a core rule; the logic of `sim.js` is unchanged.

## Follow-up (2026-12-11, before commit)

- `combat-data.js` is now part of the build fingerprint (`circular/checkpoint.js` line 9 reads it with `sim.js`), so a data change gives a new fingerprint like a code change. All 25 circular tests pass except the two known baseline failures (`checkpoint-codec`, `crew-leases`).
- The new-numbers check skips `.js` files inside a folder named `data/`. This is a known loophole: logic placed in a `data/` folder would escape the check. It is accepted for now because the folder holds only `combat-data.js`; a future build should make the exclusion name specific files.
