@echo off
rem Starts two authoritative combat workers through one NATS conductor.
rem Separate experimental mode; DO NOT also run start-distributed.bat.
cd /d "%~dp0..\"
if not exist "node_modules\nats" (
 echo Run npm install in this Classwork folder first.
 pause
 exit /b 1
)
set "BUS=nats://localhost:4222"
set "NATS_PREFIX=amann.assault"
if not defined PLAY_TICK_MS set "PLAY_TICK_MS=75"
start "Amann 2-shard conductor and simulation workers" cmd /k "set BUS=%BUS%&& set NATS_PREFIX=%NATS_PREFIX%&& npm run play-shards"
start "Amann gateway" cmd /k "set BUS=%BUS%&& set NATS_PREFIX=%NATS_PREFIX%&& npm run gateway"
start "Amann weather" cmd /k "set BUS=%BUS%&& set NATS_PREFIX=%NATS_PREFIX%&& npm run weather"
echo Experimental live two-worker mode (AI OFF). Do not run normal sim-worker simultaneously.
echo Open http://localhost:8080
pause
