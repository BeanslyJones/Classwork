@echo off
setlocal
cd /d "%~dp0..\"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js 22 or newer is required. Install it, then run again.
  pause
  exit /b 1
)
if not exist data mkdir data
set "INVENTORY_DB=%CD%\data\r14-map-drop-preview.sqlite"
set "PERSISTENT_PORT=8093"
echo.
echo AMANN ASSAULT R14 - ONE CLICK MAP DROP
 echo Open http://127.0.0.1:8093
 echo Click any location on the map to begin descent.
echo Saving to: %INVENTORY_DB%
echo R12 and R13 databases are not modified.
echo Press Ctrl+C to stop.
echo.
node prototypes\02-combat\persistent-server.js
if errorlevel 1 pause
endlocal
