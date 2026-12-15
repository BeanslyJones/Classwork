> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Amann Assault R13 — Saved orbital controls restoration
**Date:** 2026-11-24  
**Status:** Implemented and independently tested in a new R13 source bundle; owner Windows acceptance pending.

## Owner-reported bug
Destination selection changes the marker in R12, but user cannot progress past selection. The old Orbital Mission Lab offers `Advance orbit +10s`, `Align automatically` and `Enter drop corridor`. The R12 `persistent-ui.js` dropped the first two controls despite keeping the original orbital state machine. R12 automatically advances at approximately 30 simulation ticks/second, but without actionable controls or clear offset/readiness.

## Implementation (R12 remains untouched)
- NEW `prototypes/shared/orbit-navigation.js`: deterministic bounded orbit stepping, automatic alignment, shared readiness/window logic. Does not access DB or transport.
- NEW `prototypes/02-combat/persistent-orbit-controls.js`: DOM-only orbit controls; it cannot calculate launch results or modify authoritative state.
- `prototypes/shared/inventory/mission.js`: three added server-authoritative commands: `orbit.advance` (exactly 300 legacy orbit ticks), `orbit.align` (bounded to 4500 legacy orbit ticks, finishes within 0.15 radians), and `orbit.launch` (atomic auto-align then launch, avoiding the moving-window race). The existing `drop` remains subject to original 0.26-radian and energy checks.
- `persistent.html`, `persistent-ui.js`, `persistent-server.js`: serve browser modules, present offset and navigation controls; drop button disabled until eligible, authoritative server still enforces eligibility.
- Separate default R13 preview DB: `data/r13-preview.sqlite`, not R12's `data/persistent-preview.sqlite`. Override via `INVENTORY_DB` only after backing up any existing DB.
- No changes to existing ship flight physics, combat simulation, 3-layer world, weather authority, inventory schema, or session design.

## Tested (Linux/Node 22; does not replace Windows owner verification)
1. Module unit tests: 7 longitudes, bounded alignment, phase/energy checks, exactly 300 canonical tick advance.
2. SQLite command tests: restart persistence, command revision, idempotency, locked manifest, no unauthorized raw time advancement.
3. Loopback HTTP integration test: `/api/state` → `/api/start` → `choose` → `orbit.align` → `drop` → state retrieval.
4. In-memory Chromium UI smoke: buttons render, disabled before alignment, enable when aligned, hidden after descent. Localhost browser navigation blocked by the environment policy; browser-and-live-server on Windows still needs owner acceptance.
5. Existing R12 `npm test` with `SEATS=2`: pass (legacy suite assumes a two-seat server; default server has eight seats). Additional targeted R12 tests are run as appropriate.

## Windows quick start
Extract the R13 ZIP into a NEW folder, NOT over the installed R12 folder. Run `Classwork\START_R13_PREVIEW.bat` with Node 22+ installed; visit `http://127.0.0.1:8092`. If port 8092 is already in use, stop the old R12 persistent server before launching the R13 preview. DO NOT reuse the R12 database during testing.

Use: Load/confirm owned starter cargo → Commit owned loadout → Orbit → click desired target (marker changes) → Align Automatically → Enter Drop Corridor. Or choose Auto-align & Launch for a guaranteed single-action entry, or manually Advance Orbit +10s. This reaches the ORIGINAL local descent simulation, not yet the planned seamless shared-world descent.

## Rollback
Stop R13, keep its `data/r13-preview.sqlite` separately, and relaunch unmodified R12. No migration or code change was applied to R12.
