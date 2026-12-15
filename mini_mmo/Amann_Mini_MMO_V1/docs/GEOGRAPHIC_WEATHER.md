> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Geographic weather preview

## Run locally

Extract the preview ZIP to a new directory, open `Classwork`, run `npm ci` with
Node.js 22 or newer, then run `start-ops.bat`. The separate Windows x64 launcher
installs to its own folder under `%LOCALAPPDATA%\AmannAssault` and opens the same
dashboard. Both routes use your local Node.js and npm installation. R8 includes NATS Server 2.11.8 for Windows x64 in `Classwork/nats-server.exe`.
Operations starts and stops that bundled broker; no separate NATS install is needed.
Linux/macOS source users still need a native `nats-server` on PATH. An existing
external broker on localhost:4222 is detected and left alone.

1. Open the operations dashboard at `http://127.0.0.1:8091` and select **Start 2 workers**.
2. Select **Start geographic weather** to start one planetary process, the regional coordinator and local worker 1. Each row also has its own Start and Stop switch.
3. Open the game at `http://127.0.0.1:8080`. The **Graphics · Performance** panel has **Gas tint over ships** (default 6%) and **Local weather timing**. Enter an interval from 16 to 4000 ms and select **Apply**. This host-only setting updates the coordinator immediately and remains in effect until it restarts. Lower values can increase CPU and NATS traffic.
4. Start local worker 2 to split active work by entire geographic regions. Stop either worker to test reassignment. Start **Compatibility weather** if you want the original keyframe sampler available during a local-tier outage.
5. Open **Fleet Lab** and select **Use live weather** to try authoritative scanner, cutter and energy rules. **Return to local lab** switches back to the normal browser simulation. The combat settings also offer independent network interpolation and prediction switches under **Network display**.

Use the dashboard roles with either one or two local tile workers. The regional
coordinator assigns the largest active regions first to the least-loaded
registered worker. A region stays whole, including when its worker changes. Ordinary
single-worker startup still uses the compatibility path. The dashboard binds the
managed broker, gateway and operations server to loopback. An externally managed
broker keeps its own configuration.

The rollback ZIP and the uploaded test installer remain separate. Stop the
preview services before launching the earlier build because the launchers use
the same ports. The preview's files and its weather-state directory can be kept
for later use.

## Weather ownership and recovery

- The conductor announces the current battle's ID, geographic grid, seed and start
  time. Gameplay keeps the existing two ship owners and tick barriers. Restarts and tuning are applied between tick barriers. Combat
  frames continue to use the original protocol.
- The planetary process advances circulation, season, pressure and coherent storm
  fronts on a five-second cadence. One regional process advances the full coarse
  grid about every 750 ms, even with no active local tiles. The weather clock
  continues while combat is paused. An unattended skirmish uses coarse weather.
  Deliberately started stress workloads and active live salvage sessions still
  use local weather before a player takes a combat seat.
- Owners update reference counts for their own active ships after CALCULATE.
  A worker sends an initial tile set and sends additions or removals when the
  union changes. Movement predicts ahead for up to 750 ms of wall time over a
  bounded distance, with intermediate tiles and an optional neighbor radius.
  Weather never receives a ship roster or ship coordinates during subscription.
- Core NATS requests and replies manage membership sequence numbers and
  4.5-second leases. On a new epoch or expired lease, a worker registers its
  current interests again. The regional coordinator assigns each active tile
  once per local weather pass, processes returns from the matching worker lease, and
  commits only material changes on the shared lattice.
- Each owner receives versioned tile patches on its private delivery subject.
  Tile snapshots recover missing bases. Heartbeat revision fingerprints detect a
  missing final patch even when the field stops changing. Local samples fall back
  to the compatibility sampler if it is running, then to neutral combat behavior.
- Significant combat detonations produce bounded environmental impulses.
  The coordinator commits effect batches and receipt numbers to an atomic
  per-battle file under `weather-state/`. An empty tile is retired after its
  cooldown and unsettled effects. Its decaying ledger entries survive retirement
  and a coordinator restart during the same battle. Large accumulated effects
  modify regional pressure and can feed back to the planetary tier.
- Weather influences drive speed, combat targeting range and lock quality, energy
  use, and distinct weapon launch and impact modifiers. The strongest applicable
  directional crossing is used once. The client shades coarse regional data
  with the existing renderer. Local tile caches are used for gameplay, and the
  browser's weather is a coarse view. No weather process renders graphics.
- Optional Fleet Lab sessions belong to one of the live ship workers. The
  worker validates the assembly, uses its weather cache for scanner range,
  resolution and battery cost, and advances cutter progress and cargo. The
  client displays the results. A successful cut can disturb the local weather.
  With no weather sample the lab labels and uses the selected zone.

## Settings and diagnostics

| Setting | Default | Purpose |
| --- | --- | --- |
| `PLAY_TICK_MS` | `75` | Combat pacing from 50 to 400 ms |
| `PLAY_MAX_COUNT` | `1000` | Maximum stress-mode ship count per side |
| `SEATS` | `8` | Gateway player seat cap from 2 to 8 |
| `WX_TILE_COLUMNS`, `WX_TILE_ROWS` | `48`, `24` | Longitude by latitude tile counts |
| `WX_REGION_COLUMNS`, `WX_REGION_ROWS` | `2`, `2` | Coarse geographic partitions that divide the tile axes |
| `WX_INTEREST_RADIUS` | `1` | Buffered tiles around present and predicted locations, from 0 to 2 |
| `WX_REGION_MS` | `750` | Coarse regional cadence from 350 to 4000 ms |
| `WX_LOCAL_MS` | `350` | Startup local tile cadence from 16 to 4000 ms. The game host can adjust it live. |
| `WX_GEO` | Automatic | `0` disables the ship cache integration. `1` allows compatibility weather to modify combat before the local tier is ready. |
| `WX_STATE_DIR` | `Classwork/weather-state` | Regional disturbance storage, scoped by broker namespace |

The dashboard shows process status, geographic activity, leases, interested and
cooling tiles, disturbed tiles, update rate, bytes per second, resyncs, failed
batches, compute time, CPU and memory. Service startup or shutdown is independent.
A regional process can report active coarse weather while having no registered
local compute workers. A match reset starts a new weather epoch. Existing
single-worker rendering and equipment paths are still available.

## Verification and scope

- `npm run test:weather:geo` covers empty regions, overlapping subscriptions,
  prewarm, leases, seams, durable effects, revision loss and 1,152 unique tiles.
- `npm run test:weather:live` uses a running broker specified by `BUS` and
  creates a temporary namespace. It exercises a real two-shard 1,000-ship battle
  with zero, one and two local workers, restart, reassignment and fallback.
- Linux validation used Node.js 24 and NATS Server 2.11.8. Run
  `npm run bench:weather:geo` for comparable 1,000-ship windows with zero, one
  and two workers. It reports processing wall time and tick barrier percentiles
  with pacing sleep removed. `WX_BENCH_SECONDS` defaults to 6 per condition.
  The Windows executable is unsigned and cross-built. Windows runtime and
  Windows tick performance still need validation.
- The source baseline's aggregate combat suite aborts in the lock-spread test.
  The LAN suite expects two seats and passes when run with `SEATS=2`.
  The dashboard smoke check verified service switches, resource health and the
  gateway's regional weather event stream. Chromium exercised live salvage and
  checked that prediction restores authoritative ship positions after rendering.
- The Fleet Lab live option is a local preview with isolated sessions. A
  persistent shared salvage economy and cross-host ship ownership remain
  future work. The geographic coordinator is a single-host authority.
  Durable match replay and multi-host election remain separate work.

## R2 short Linux timing run

The test used one seed, 1,000 ships, AI off, real NATS, and no browser
clients. It sampled approximately six seconds per worker count with a
75 ms configured budget. These windows cannot establish a scaling trend.

| Local workers | Ticks | Processing p50 | Processing p95 | Over budget |
| --- | ---: | ---: | ---: | ---: |
| 0 | 85 | 12.61 ms | 24.88 ms | 0 |
| 1 | 77 | 13.18 ms | 21.94 ms | 0 |
| 2 | 77 | 11.62 ms | 19.12 ms | 0 |

## R4 controls and diagnostics

Open Weather simulation in the combat panel for local tile and regional tick
sliders. Apply weather tick rates sends the changed values to the coordinator.
Regional settings accept 350–4000 ms and local settings accept 200–4000 ms.
Open /perf-history.html for nested graphs and Open capture to review an export.
The Sound section offers mute, also available with Shift+M during combat.
Audio graphs measure scheduling and sources. Listening quality still requires
a test on the target Windows PC.

## R5 layer mapping and faster rates

Local tiles accept 16–4000 ms. Presets apply 33 ms or 16 ms. The retained startup
default is 350 ms. Rates are targets and completed batches depend on load.
The Performance History weather group shows completed local updates per second.

Planetary circulation updates every 5000 ms. Its current and next states are
interpolated when regional frames are built. Regional weather defaults to 750 ms
and covers the full longitude/latitude grid. Local workers sample the latest
regional frame, adding fine spatial variation and disturbances near ship interests.
The default grid is 48 by 24 tiles, divided into 2 by 2 regions. Local tiles use
a shared 3 by 3 lattice per tile with bilinear spatial sampling.

Camera zoom does not change weather ownership or activate weather tiers.
The browser currently renders the coarse regional field at every zoom.
Gameplay samples local tiles for ship effects when available, with compatibility
and neutral fallbacks. Ship effects are consumed on combat ticks, whose default
wall-clock scheduling interval is 75 ms. Local cadence alone does not raise that rate.
Interest and disturbance requests are pumped about every 110 ms.

The globe is a mathematical longitude/latitude domain. Longitude wraps and
latitude reflects across the poles. The flat arena maps into this domain with
a global width of twice its weather-world height. Arena coordinates therefore
select a patch of this domain. There is no separate interactive globe view or
zoom transition into geographic sectors in the combat renderer.
Fine local variation and disturbances can differ from the coarse visible field.
