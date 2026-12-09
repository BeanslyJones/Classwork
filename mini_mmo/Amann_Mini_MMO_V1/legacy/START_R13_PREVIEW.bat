@echo off
setlocal
cd /d "%~dp0..\"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js 22 or newer is required. Install it, then run this launcher again.
  pause
  exit /b 1
)
if not exist data mkdir data
set "INVENTORY_DB=%CD%\data\r13-preview.sqlite"
set "PERSISTENT_PORT=8092"
echo.
echo Amann Assault R13 LOCAL preview
 echo Visit http://127.0.0.1:8092 in your browser.
echo Database: %INVENTORY_DB%
echo This is separate from your R12 database.
echo Press Ctrl+C to stop.
echo.
node prototypes\02-combat\persistent-server.js
if errorlevel 1 pause
endlocal
