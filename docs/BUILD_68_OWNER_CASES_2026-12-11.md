# Build 68: duplicates whose values differ (owner decides)

Build 68 merged every copy that had the SAME value into `prototypes/shared/constants.js`. The cases below have DIFFERENT values, so they were left alone. Line numbers are as of the end of build 68 (paths under `mini_mmo/Amann_Mini_MMO_V1/prototypes`).

| # | Case | Where and value | What would change if made equal |
|---|------|-----------------|---------------------------------|
| 1 | Battle tick length (`PLAY_TICK_MS`, default 75 in both) | `02-combat/play-shard-conductor.js:17` clamps to 50-400. `02-combat/circular/recorder-config.js:15` clamps to 10-1000. | Setting 30 or 600 is accepted by the recorder but forced to 50 or 400 by the conductor, so the restore-point spacing is computed from a tick length the game does not run at. One range would fix that. |
| 2 | Weather lead (maps sent ahead) | `shared/wx/planet-weather.js:19` `LEAD = 1`. `shared/wx/bands-worker.js:12` `LEAD = 2`. | Planet maps would arrive one step further ahead (or bands one step less): a little more or less smoothing, a little more or less delay. |
| 3 | Heartbeat "stale" age | `02-combat/circular/service-beat.js:11` `STALE_MS = 3000`. `02-combat/circular/runtime-host.js:135-136` 3500 (cargo and journal health). | The service table marks a role missing at 3.0 s, but the conductor only refuses work after 3.5 s. Equal would make both react at the same moment. |
| 4 | Wait for workers to be ready | `02-combat/play-shard-conductor.js:161` 50 tries x 100 ms (5 s, recovery). `:167` 70 tries x 100 ms (7 s, first start). Also `massdrift-conductor.js:34` and `live-shard-conductor.js:30` wait 12 s. | Recovery would wait 2 s longer, or first start 2 s less. May be on purpose (restart is faster than a cold start). |
| 5 | Phase / ack timeout | `02-combat/circular/tick-config.js:14` 2000 ms (first tick 30000). `play-shard-conductor.js:147` 5000. `massdrift-conductor.js:39` 12000. `live-shard-conductor.js:44` 12000. | A slow tick fails after 2, 5 or 12 s depending on which launcher runs. One value would make failures (and recoveries) appear at the same delay everywhere. |
| 6 | Ship cost fallback | `02-combat/sim.js:335` 600 (fleet draft price). `02-combat/sim.js:1513` 400 (salvage value). | Only matters for a class with no `cost`. Making them equal would change fleet price or salvage for such a class. |
| 7 | Lock ring offset | `02-combat/sim.js:192` is 8.5 but the comment on line 191 says 7. | Either the lock zone is 1.5 units too large, or the comment is stale. Changing the value changes lock hit chance (and the save fingerprint). |
| 8 | Reduced / dormant ship timing | `02-combat/sim.js:1348`: a Reduced ship (tier 1) fires every 2nd tick; a Dormant ship (tier 2) never fires. Tooltip `sim.js:106` says Dormant is "every 4th tick". | Either the tooltip is wrong, or Dormant ships should think every 4th tick. Changing the code changes battle results. |
| 9 | Planet seed vs sim seed | `02-combat/server.js:320` planet seed 42 (`AMANN_PLANET_SEED`). `play-shard-conductor.js:49` and `massdrift-worker.js:12` sim seed 4242. | Different jobs (planet shape vs battle random numbers). Only documented; not a duplicate to merge. |

Also noted, not merged: `02-combat/circular/runtime-host.js:63` admin request timeout 500 ms vs the 2000 ms default, `shared/bus.js:46` still has its own `|| 2000` (browser-loaded by `08-weather/weather.html`).

## Decided 2026-12-11 (build 68 part 2)

The owner decided every case: each differing number becomes its own named setting in `prototypes/shared/setting-defaults.js`, default equal to today's value, except the three changes marked CHANGED. Register rows: OPS-102, WX-102, ECO-102, CMB-103, CMB-104.

| # | Setting name(s) | Default | Decision |
|---|-----------------|---------|----------|
| 1 | `tick.ms.min.conductor`, `tick.ms.max.conductor`, `tick.ms.min.recorder`, `tick.ms.max.recorder` | 50, 400, 10, 1000 | Separate settings, no behaviour change (OPS-102). Open: should the recorder follow the conductor's real tick length? |
| 2 | `weather.leadSteps` | 2 | CHANGED (WX-102): one setting, the Band Lab value 2. Planet weather moves from 1 to 2. |
| 3 | `heartbeat.staleMs.table`, `heartbeat.staleMs.health` | 3000, 3500 | Separate settings, no behaviour change (OPS-102). |
| 4 | `worker.readyWait.recovery.ms`, `.firstStart.ms`, `.massdrift.ms`, `.live.ms`, `.pollMs` | 5000, 7000, 12000, 12000, 100 | Separate settings; tries = wait / pollMs, loops unchanged (OPS-102). |
| 5 | `tick.phaseTimeoutMs.tickConfig`, `.tickConfigFirst`, `.playShard`, `.massdrift`, `.live` | 2000, 30000, 5000, 12000, 12000 | Separate settings, no behaviour change (OPS-102). |
| 6 | `ship.costFallback.fleetDraft`, `ship.costFallback.salvage` | 600, 400 | Settings, no behaviour change (ECO-102). Real salvage (a share of ship value incl. components, only before crystallising) is not designed yet. |
| 7 | `lock.ringOffset` | 8.5 | Value stays; stale "7" comment fixed. Open: ring should come from each ship's hull radius (CMB-104). |
| 8 | `gate.dormantEnabled` | 0 | CHANGED (CMB-103): Dormant tier switched off; far ships are Reduced (tier 1). Code kept as LEGACY. Tooltip fixed (Dormant: no target acquisition, never fires). |
| 9 | `planet.seed` 42, `sim.seed` 4242 | 42, 4242 | Documented only (different jobs); comments at the use sites point at the names. Not read through `get()`; `AMANN_PLANET_SEED` still works. |
