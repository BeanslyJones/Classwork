> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Hotfix: two-worker performance overlay / 100–1000 ship stress mode

Date: 2026-11-23
Parent archive: Amann_Assault_Rollback_Baseline_2026-11-23.zip

## Root cause
The original `combat.html` `updatePerf()` unconditionally accessed `p.zones.join(' / ')`. The experimental two-shard conductor publishes `sim.perf` but does not supply `zones` or other legacy weather and bandwidth counters. Any stress test automatically shows the performance overlay, so toggling G off did not prevent this exception.

## Changes
- In `prototypes/02-combat/combat.html`, make the performance overlay tolerant of optional or absent `sim.perf` fields.
- Display separate two-shard status and per-worker step times when supplied.
- Display `not reported` instead of throwing, printing `undefined` or misleading zeros when legacy weather/network information is absent.
- Leave the server, conductor, NATS services, ships, weather renderer, and tick scheduling unchanged.
- Add `prototypes/02-combat/perf-overlay.test.js` covering two-worker telemetry, missing fields, single-worker telemetry, and local rendering.

## Validation
Run `node prototypes/02-combat/perf-overlay.test.js` and `node prototypes/02-combat/play-shard-smoke.js` from the `Classwork` folder. Both passed locally when this archive was created.

## Limitations / next diagnostics
This hotfix addresses a *browser-side crash* and is not a fix for NATS disconnections, worker process crashes, gameplay simulation bugs, or performance bottlenecks. It was not tested against your running Windows NATS broker. The game still needs full two-worker integration and parity testing. If it still crashes, send the new red error text or server console traceback.

## Rollback
The original `Amann_Assault_Rollback_Baseline_2026-11-23.zip` remains unchanged and can be restored.
