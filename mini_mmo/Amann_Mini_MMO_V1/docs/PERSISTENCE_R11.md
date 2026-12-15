> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# R11 persistence integration preview — 2026-11-23

This is a tested local persistence foundation, not the completed game integration.
R10 is preserved. Run with Node.js 22.13+ or 24: start-persistent.bat on Windows,
or npm run persistent from Classwork. Open http://127.0.0.1:8092.
Operations continues to use 8091. This host is intentionally loopback-only.

## Implemented
SQLite ownership records, station/hold containers, item revisions, deployment
reservations, saved orbital prototype state, salvage, extraction settlement,
abandoned wreck records and first-successful-settlement recovery. Duplicate
operation IDs return the original outcome. Transfers and settlement are atomic.
The local cookie identifies a test profile across restarts. Initial equipment is
test provisioning, not the final tutorial loan contract system. Do not delete the
cookie to recover an account; public account authentication is not implemented.
The optional NATS inventory adapter is independently launched with npm run inventory;
it requires INVENTORY_SERVICE_TOKEN for trusted service callers. Never ship this
secret to browsers. Do not run both hosts against one active mission database.

The preview database is data/persistent-preview.sqlite (override INVENTORY_DB).
Stop the service before copying the complete data directory as a backup. Data is
not included in this source archive. Unreleased schema versions 1/2 are rejected,
not silently upgraded; preserve any such database for explicit migration.

## Validation
14 Node tests pass in under one second: process restart, abrupt-process rollback,
failed audit write rollback, ownership/capacity checks, duplicate transactions,
orbital descent/harvest/extraction, competing wreck settlement, command revisions,
and HTTP profile/deploy/retry/restart/cross-origin rejection.
Browser test could not start: Chromium ICU runtime failure. Windows testing pending.
No new Windows installer is included.

## Important remaining work
This uses the existing isolated orbital prototype. It is not connected to shared
combat, real geographic weather, forecast-controlled extraction windows, spatial
wreck interactions or real multiplayer identity. Wreck recovery here selects a
record, validates packing capacity, then awards it at settlement; physical recovery
and transport remain unimplemented. Item survival/condition still needs combat
outcome integration. It is not yet the complete moving-radiation game loop.
Money, XP, reputation, contracts/escrow, loans/taxes, tutorials, shared catalogue
migration, globe integration and service-launcher UI integration remain outstanding.
No claims of MMO readiness, full match replay, or completed game are made.

## Agreed direction retained
Use existing R10 combat/rendering and moving radiation. Always deploy from orbit.
Energy/resupply governs survival, not an arbitrary stay timer. Forecast windows
limit extraction; missing a window can mean a long wait. No permanent surface bases.
Mandatory simulations have no rewards. Real-world tutorial contracts provide
loaners; proceeds minus lost-loaner costs are split per contract, never player debt.
Cargo custody differs from contractual entitlement; tax is on returned value.
Advanced interiors, boarding, communications, processor wiring, AI delegation and
adaptive scrutiny are extension plans, not requirements to activate now.
