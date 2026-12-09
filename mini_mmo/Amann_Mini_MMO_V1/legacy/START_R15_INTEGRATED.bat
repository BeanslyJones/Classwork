@echo off
setlocal
cd /d "%~dp0..\"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js 22.13 or newer is required.
  pause
  exit /b 1
)
if not exist data mkdir data
set "INVENTORY_DB=%CD%\data\r15-integrated-preview.sqlite"
set "PERSISTENT_PORT=8094"
echo.
echo AMANN ASSAULT R15 - INTEGRATED MODULAR SORTIE
echo Open http://127.0.0.1:8094
echo Select a landing site by clicking the map.
echo Module switches are in the right-hand panel.
echo Saving to: %INVENTORY_DB%
echo R12 / R13 / R14 saves remain untouched.
echo To block modules at startup, set AMANN_DISABLE_MODULES in environment.
echo Press Ctrl+C to stop.
echo.
node prototypes\02-combat\persistent-server.js
if errorlevel 1 pause
endlocal
