@echo off
setlocal
cd /d "%~dp0..\"
where node >nul 2>nul
if errorlevel 1 ( echo Node.js is required.& pause & exit /b 1 )
node tools\run-r15-tests.js
if errorlevel 1 ( echo Tests failed. See output above.& pause & exit /b 1 )
echo Tests passed.
pause
endlocal
