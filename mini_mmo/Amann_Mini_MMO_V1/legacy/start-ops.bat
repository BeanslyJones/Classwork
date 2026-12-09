@echo off
setlocal
cd /d "%~dp0..\"
where node >nul 2>&1
if errorlevel 1 (
  echo ERROR: Node.js is not installed or not on PATH.
  pause
  exit /b 1
)
echo Opening Amann Assault service dashboard at http://localhost:8091
start "" "http://localhost:8091"
node ops\server.js
if errorlevel 1 (
  echo ERROR: Service dashboard stopped unexpectedly.
  pause
)
