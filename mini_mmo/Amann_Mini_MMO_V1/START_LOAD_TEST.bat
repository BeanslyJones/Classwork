@echo off
setlocal
cd /d "%~dp0"
rem Build 60: server-core load ladder. 8 > 16 > 32 > 64 > 112 pilots x 9 ships (up to 1008 ships), 60 s per step.
rem Runs the real coordinator, journal and workers in one process in a temporary folder; no network, no screens.
rem Your real game and its data folder are not touched. Close the real game first so the CPU is free.
rem Options, for example:
rem   node tools\load-ladder.cjs --pilots 8,64,112,224 --behaviour stationary --keep-going
where node >nul 2>nul || (echo Node.js is required.& pause & exit /b 1)
echo Running the load ladder. This takes about 5 minutes with the default steps (it stops early if a step goes over budget).
node tools\load-ladder.cjs %*
echo.
echo Send the load-ladder-*.json file from this folder for review.
pause
endlocal
