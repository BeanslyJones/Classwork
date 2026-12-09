@echo off
cd /d "%~dp0..\"
set "CIRCULAR_DROP=1"
set "BUS="
set "WEATHER="
set "PORT=8080"
start "" http://localhost:8080
node prototypes\02-combat\server.js
pause
