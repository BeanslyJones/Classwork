@echo off
rem Run from Classwork; a NATS broker must already be running on localhost:4222.
rem Does NOT start or stop the shared broker (MassDrift safe).
cd /d "%~dp0..\"
if not exist "node_modules\nats" (
 echo Install dependencies first with npm install
 pause
 exit /b 1
)
set "BUS=nats://localhost:4222"
set "NATS_PREFIX=amann.assault"
set "SNAP_HZ=60"
start "Amann simulation worker" cmd /k "set BUS=%BUS%&& set NATS_PREFIX=%NATS_PREFIX%&& set SNAP_HZ=%SNAP_HZ%&& npm run sim-worker"
start "Amann gateway" cmd /k "set BUS=%BUS%&& set NATS_PREFIX=%NATS_PREFIX%&& npm run gateway"
start "Amann weather worker" cmd /k "set BUS=%BUS%&& set NATS_PREFIX=%NATS_PREFIX%&& npm run weather"
echo Started independent SIM / GATEWAY / WEATHER services; use an existing NATS broker.
echo Close the OLD combined game server before launching, or port 8080 will be busy.
echo http://localhost:8080
pause
