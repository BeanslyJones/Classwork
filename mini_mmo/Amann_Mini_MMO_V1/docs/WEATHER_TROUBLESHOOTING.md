# Weather troubleshooting — NATS mode

Run one NATS process, one game process, and one weather process. All must use the same `BUS` URL and `NATS_PREFIX` (default `amann.assault`).

PowerShell window 1 (game, in Classwork):
```powershell
$env:BUS="nats://localhost:4222"
$env:WEATHER="external"
npm start
```

PowerShell window 2 (weather, in Classwork):
```powershell
$env:BUS="nats://localhost:4222"
npm run weather
```

Game: Ctrl+Shift+R; G for diagnostics, Z for weather visibility, V toggles renderer.

Expected: `WEATHER` keyframe and log counts increase, `service active`, `sim ready`, `received` grows, and `ships in zones` show nonzero counts. `weather CPU 0.0 ms` alone is not proof the generator is broken: the renderer may not draw (weather hidden/unready), or costs may round to zero. If keyframes are still 0, inspect weather process window and verify both processes have the same `BUS` and `NATS_PREFIX`.

If the weather process is not started, game still works, but no weather keyframes arrive. The GPU/CPU toggle affects drawing only and cannot generate missing weather data.
