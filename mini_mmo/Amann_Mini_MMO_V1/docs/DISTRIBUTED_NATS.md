> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Live NATS multi-process deployment (2026-11-22)

## What is genuinely distributed now
The HTTP/SSE gateway, the authoritative 30 Hz battle simulator, and the weather generator can run as **three separate Node.js processes**, each schedulable on a different CPU core, connected through the existing NATS broker at port 4222. The gateway never constructs a `Sim`. The simulation worker does not open an HTTP server. Existing command, snapshot, player-seat, and weather subjects stay namespaced under `amann.assault`.

**Important:** This does **not** yet distribute ship ownership across two simulation workers. It moves work off the battle core. The experimental `prototypes/10-sharding/` two-simulation-worker barrier remains isolated, and is not production combat. Calling this 2x combat throughput would be unsupported.

## Running on the HP (NATS already running elsewhere)
1. Stop the **old combined game server** (otherwise TCP 8080 is occupied). Keep the NATS broker running.
2. Extract the entire `Classwork` folder. From that folder, run `npm install` if dependencies are absent.
3. Double-click `start-distributed.bat` (does not start/stop any broker). It opens separate SIM, GATEWAY, and WEATHER process windows.
4. Open http://localhost:8080 and http://localhost:8080/perf.html.

Alternatively in three PowerShell terminals from `Classwork`:

```powershell
$env:BUS='nats://localhost:4222'; npm run sim-worker
$env:BUS='nats://localhost:4222'; npm run gateway
$env:BUS='nats://localhost:4222'; npm run weather
```

Run each command in **its own** terminal. All three use the same default `NATS_PREFIX=amann.assault`. Do not simultaneously run `npm start` and `npm run gateway` (both would listen on port 8080), or `npm start` with `npm run sim-worker` (would create competing authoritative simulations).

The old `npm start` command still starts the combined gateway+sim for backward compatibility. The original `start-nats.bat` likewise remains a legacy combined-mode launcher.

## Why these changes
- Externalize the gateway: compression, SSE, seat management, and HTTP requests no longer compete for the simulation event loop.
- Explicit simulation worker: deterministic combat remains in one authoritative instance, avoiding accidental duplicated damage/projectiles before full shard ownership is designed.
- Gateway settings discovery: on NATS Core, a startup publication is lost if the subscriber isn't connected yet. Re-request settings each second until received; simulation answers `sim.settings.get` by publishing current settings. This also supports either startup order.
- Preserve weather as an independent NATS service.

## Future two-simulation-worker milestone
1. Design per-ship authoritative ownership, with stable ship IDs across respawns and fleet reinforcements.
2. Separate **Apply** (previous tick intents) / **Calculate** (current tick intents) and preserve frozen frame semantics.
3. Explicit owner of missiles/projectiles; deterministic cross-worker hit claims; at-most-once damage application keyed by tick+hit ID.
4. NATS conductor barrier and acknowledgments, late/missing-worker policy, state handoff and deterministic replay.
5. JetStream durable inputs + authoritative recovery snapshots for resilience; measure latency and bandwidth, then add worker count.
6. Persistent wreck salvage worker **later**: make event-committed, spatially indexed, and harvest transactions idempotent; it needn't join the per-tick barrier.

## Known verification gaps
`node --check` passes for changed JavaScript. Existing `npm test` currently reports one torpedo bomber test failure and three seat/spectator test failures in `server.test.js` (tests assume a two-seat default while product default is eight). These failures are not fixed in this networking milestone; their origin has not been established. Full distributed-mode testing against a live broker and browser remains necessary. Do not treat this build as a validated multi-worker combat shard release.
