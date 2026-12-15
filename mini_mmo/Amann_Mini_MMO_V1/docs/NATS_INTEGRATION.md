> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Shared NATS broker integration

The uploaded project already includes its own NATS adapter and a separable weather service. This change makes both safe to run on the **same NATS broker** as another application (e.g. MassDrift) without using the same subject names. It does **not** install or alter MassDrift.

## Run on the Windows HP
1. Extract the updated ZIP, keeping the complete `Classwork/` folder.
2. Install Node.js and `nats` (`npm install`) once.
3. If MassDrift's NATS broker already listens at `localhost:4222`, do not start a second broker. Run `start-nats.bat`; it detects a local `nats-server.exe` process by image name. If the broker is remote or has a different port, set `BUS` and start game/weather manually as below.
4. Open `http://localhost:8080` on the HP or the HP's LAN IP on Android devices. MassDrift must use a **different HTTP port** if it also serves a web page.

### PowerShell manual launch, two terminals
```powershell
# Terminal 1: game + HTTP gateway
$env:BUS='nats://localhost:4222'
$env:NATS_PREFIX='amann.assault'
$env:WEATHER='external'
$env:SNAP_HZ='60'
$env:PORT='8080'
node prototypes/02-combat/server.js

# Terminal 2: weather (same broker AND namespace)
$env:BUS='nats://localhost:4222'
$env:NATS_PREFIX='amann.assault'
node prototypes/02-combat/weather-service.js
```

For a remote broker, substitute the proper NATS URL. Protect broker access and firewall port 4222 rather than exposing it publicly.

## Subjects
`cmd.0` -> `amann.assault.cmd.0`; `state.full` -> `amann.assault.state.full`; `wx.global.kf` -> `amann.assault.wx.global.kf`, etc. All process-local handler names remain unchanged. NATS request-reply inboxes are left intact.

`NATS_PREFIX=` (an explicitly empty value) restores legacy unprefixed subjects; **do not use it on a shared broker** unless you have reserved those subjects. Different game instances can use distinct prefixes (`amann.assault.dev`, `amann.assault.prod`).

## Latency and benchmark plan
- Existing sim is **30 Hz / 33.3 ms per fixed tick** and is not equivalent to MassDrift's 400 ms reference tick.
- The experiment sets **snapshot delivery at 60 Hz / 16.7 ms cadence**, not simulation at 60 Hz. It changes publication frequency, not network propagation time or physical simulation rate.
- Compare the exact same battle at `SNAP_HZ=30` vs `60` using `/perf.html`: `stepMs`, `snapMs`, `behind`, `lagMax`, `outKBs`, `perScreenKBs`, and Android FPS.
- Also measure actual end-to-end input->authoritative simulation->client render latency with command IDs and timestamps before claiming a 50% reduction.
- If throughput or tablet performance suffers, return to `SNAP_HZ=30` (or trial 40/45).
- NATS optional: `npm start` still runs on the original in-process bus at 30 Hz by default.

## Not yet implemented
Full MassDrift-style conductor barriers/sharding, 200 ms deterministic shard scheduling, authoritative persistent debris and economy, GPU instancing, and bullet rendering are future work. This release integrates the existing game with a *shared broker*, not the internal MassDrift game server.

## GPU weather rendering alongside NATS
WebGL2 weather rendering is **client-only** and does not change NATS traffic, subjects, tick cadence, or state authority. The browser loads `/shared/wx/gpu.js` from the same Node HTTP server. If WebGL2 cannot initialize, the existing Canvas2D weather renderer is used. Press `Z` to toggle weather, `V` to switch GPU/CPU mode and `G` to view the frame-time comparison. This is not yet a crystallization shader or a GPU bullet renderer.
