@echo off
setlocal
cd /d "%~dp0..\"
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
rem A new isolated test session avoids mixing incompatible checkpoints or assets.
rem Keep the data folder for diagnostics; do not delete it to bypass recovery.
set "CIRCULAR_DATA_DIR=%~dp0..\.local\circular-extraction-%RANDOM%-%RANDOM%"
set "NATS_PREFIX=amann.circular.extraction.%RANDOM%.%RANDOM%"
set "BUS=nats://127.0.0.1:4422"
set "CIRCULAR_DROP=1"
set "CIRCULAR_DURABLE=1"
set "CIRCULAR_DEPLOYMENT=manifest-v1"
set "CIRCULAR_MINING=rook-v1"
set "CIRCULAR_RADIATION=uniform-matched-v1"
set "WEATHER="
set "PORT=8082"
set "AMANN_BIND=127.0.0.1"
set "PLAY_TICK_MS=75"
start "Circular test broker - close after the test" "%~dp0..\nats-server.exe" -a 127.0.0.1 -p 4422
timeout /t 2 >nul
start "Circular test conductor and workers" cmd /k node prototypes\02-combat\play-shard-conductor.js
start "Circular test gateway" cmd /k node prototypes\02-combat\gateway.js
timeout /t 2 >nul
start "" http://127.0.0.1:8082
echo Extraction test: dropships, Rook mining, own-carrier docking and orbital settlement.
echo Use Dock near your own dropship, then Ascend. Overflow stays aboard. Test economy only.
echo For multiple pilots, open separate browser profiles on this computer.
echo Close conductor, gateway and broker windows when finished.
echo Test records: %CIRCULAR_DATA_DIR%
pause
endlocal
