@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
 echo Node.js is required. This test was verified on Node 24.22.3.
 pause
 exit /b 1
)
if not exist "node_modules\nats" (
 echo Run npm install in this folder first, then start this launcher again.
 pause
 exit /b 1
)
if not exist "nats-server.exe" (
 echo The bundled nats-server.exe is missing from this folder.
 pause
 exit /b 1
)
rem JetStream is on (-js): settings registry, hot log and recovery streams live in %CIRCULAR_DATA_DIR%\jetstream.
rem Persistent test world. Never point this build at an older checkpoint directory.
rem Keep the data folder for diagnostics; do not delete it to bypass recovery.
set "CIRCULAR_DATA_DIR=%~dp0.local\mini-mmo-v1"
set "NATS_PREFIX=amann.mini.mmo.v1"
set "AMANN_MINI_MMO=1"
set "AMANN_MMO_RESERVE_BYTES=2147483648"
set "BUS=nats://127.0.0.1:4423"
set "CIRCULAR_DROP=1"
set "CIRCULAR_DURABLE=1"
set "CIRCULAR_DEPLOYMENT=manifest-v1"
set "CIRCULAR_MINING=rook-v1"
set "CIRCULAR_RADIATION=uniform-matched-v1"
set "WEATHER="
set "PORT=8083"
set "AMANN_BIND=127.0.0.1"
set "PLAY_TICK_MS=75"
set "AMANN_PROPOSAL_RING=5"
rem Build 63 (R3): workers save only a restore point per second, the journal runs only on ticks that move value,
rem and a crash restores from the recorder. r2 = build 62, shadow = build 61, off = no recorder.
if not defined AMANN_RECORDER set "AMANN_RECORDER=on"
rem M1: conductor = build 63 tick (default); clock = the conductor only starts ticks, workers swap slices, gateways merge (needs AMANN_RECORDER=on).
if not defined AMANN_TICK set "AMANN_TICK=conductor"
set "AMANN_IDLE_MAINTENANCE=1"
set "AMANN_BUFFERED_INTAKE=1"
set "AMANN_INTAKE_LIMITS=1"
set "GAME_PORT=8083"
start "Mini MMO broker - close after the test" "%~dp0nats-server.exe" -a 127.0.0.1 -p 4423 -m 8222 -js -sd "%CIRCULAR_DATA_DIR%\jetstream"
timeout /t 2 >nul
start "Mini MMO conductor and workers" cmd /k node prototypes\02-combat\play-shard-conductor.js
start "Mini MMO gateway" cmd /k node prototypes\02-combat\gateway.js
start "Mini MMO operations (http://127.0.0.1:8091)" cmd /k node ops\server.js
timeout /t 2 >nul
start "" http://127.0.0.1:8083
echo Mini MMO v1: same world, repeat drop, extraction and orbital settlement.
echo Select dropship, Open bay, fly owned Rooks into the rear bay, then Ascend.
echo Sell or cancel listings before returning through Descent.
echo Join every initial pilot before ready. Reopen the same browser profiles after restart.
echo Localhost only. Not production accounts or internet-safe. Keep at least 2 GiB free.
echo Close conductor, gateway and broker windows when finished.
echo Test records: %CIRCULAR_DATA_DIR%
pause
endlocal
