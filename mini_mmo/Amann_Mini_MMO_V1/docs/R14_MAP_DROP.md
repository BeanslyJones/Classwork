> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Amann Assault — R14 ONE-CLICK MAP DROP
**Date:** 2026-11-24  
**Baseline:** R13; independent install and data.  
**Status:** Implemented and verified on Linux Node 22; Windows owner playtest pending.

## New experience
- Load the existing starter fighter, harvester and optional energy cargo, or adjust owned cargo at the station.
- CLICK ANYWHERE on the large flat top-down planetary map. This atomically commits the manifest, reserves the items, chooses those map coordinates, and **begins descent immediately**. No rotating globe, advance-orbit, alignment, or separate launch button.
- During descent a ship appears in its actual map context at **100× wide view** and the map camera continuously zooms to **1×** at landing. Camera zoom uses server-published descent progress with bounded short visual interpolation. Ship drift reflects the original deterministic descent's lateral course error. The marker represents the intended landing position.
- Steer using `A` / `D`, `←` / `→`, or the sidebar slider. Steering still uses existing authoritative descent energy/turbulence/hull rules.
- After descent, keep current local surface salvage, extraction and persistent cargo behavior.

## Start on Windows
1. Extract the complete R14 ZIP to a NEW folder, not over R12/R13.
2. Install Node.js 22+ if needed.
3. Double-click `Classwork\START_R14_MAP_DROP.bat`.
4. Visit **http://127.0.0.1:8093** in your browser.
5. CLICK THE MAP to drop; steer during descent.
6. If the map does not load, check that the batch window reports the server listening and nothing else occupies port 8093.

Default save: `Classwork/data/r14-map-drop-preview.sqlite`, isolated from R12/R13; the launcher sets `INVENTORY_DB` and port 8093 explicitly. Stop the preview with Ctrl+C.

## Engineering scope / honesty
- This is a **local persistent preview**. The landing map is lightweight procedural 2D illustration, not authoritative planet terrain. It does NOT integrate the combat multiplayer world, upper-layer enemies, AA, cross-layer fights, or your new descent artwork yet.
- The **original descent physics** remain in place, while orbital alignment is BYPASSED for the new `map.drop` and `/api/start-drop` server operations. The legacy `drop`, `orbit.align`, `orbit.launch` commands still exist for compatibility but no longer appear in the R14 UI.
- R13 source remains as-is. R12/R13 databases must NOT be reused without a deliberate migration and backup.
- This build has no production identity/auth, no public hosting, no final market rewards. Loopback-only HTTP.
- UI smoke test used an in-memory browser simulation because the isolated Chromium environment blocks direct localhost navigation. Separately, the real HTTP route and persistence were exercised via Node.

## Modular implementation
- **New** `prototypes/shared/map-drop.js`: pure coordinate conversion, map geometry, zoom/interpolation. Testable independently of DOM and server.
- **New** `prototypes/02-combat/map-drop-view.js`: renderer only; world/camera preview does not own game state.
- **Updated** `prototypes/02-combat/orbital-mission.js`: shared descent entry helper and direct map drop, reuses original deterministic descent.
- **Updated** `prototypes/shared/inventory/mission.js`: optional atomic `dropTarget` for start, and authoritative `map.drop` for already-active legacy orbit missions.
- **Updated** `prototypes/02-combat/persistent-server.js`: same-origin, loopback-only `/api/start-drop`, two new static modules, separate default database.
- **Updated** `persistent-ui.js` and `persistent.html`: no globe/old corridor display; click map to enter, zoom animation, A/D + slider.
- Three new test files: pure camera geometry, SQLite mission/phase/idempotency, HTTP route/authorization.
- Adjusted `persistent-orbit-http.test.js` browser markup expectation to check the new map instead of the retired orbital panel; its original backend commands still work.

## Acceptance evidence
- `SEATS=2 npm test` — PASS (legacy spectator tests assume a two-seat fixture).
- `npm run test:mission` — PASS.
- `npm run test:inventory` — PASS (25 tests).
- `npm run test:orbit:r13` — PASS (7 tests, adjusted R14 UI markup assertion).
- `npm run test:map:r14` — PASS (7 tests).
- In-memory Chromium UI click smoke — PASS, no script errors, phase switched from STATION to DESCENT and frame rendered at initial/mid zoom.
- **Still required:** owner verifies actual Windows flow, performance on a tablet, landing with real keyboard/slider, and whether the top-down camera matches their intended visual framing.

## Rollback
Close the R14 process and return to untouched R13 or R12. No saved files are migrated or overwritten. Avoid running another build on the same preview port.
