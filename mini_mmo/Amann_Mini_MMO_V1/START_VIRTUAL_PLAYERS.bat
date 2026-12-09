@echo off
setlocal
cd /d "%~dp0"
rem Build 60: virtual LAN players, ramped 8 > 16 > 32 > 64 pilots, 60 s per step.
rem Each step starts its OWN throwaway test game (port 8093, NATS 4433, temporary folder) and deletes it afterwards.
rem Your real game, its data folder and its ports are not touched. Close the real game first so the CPU is free.
rem Change the steps or add a slow network, for example:
rem   node tools\virtual-lan.cjs --steps 8,16,32,64,128 --step-seconds 90 --lag 40 --jitter 20
where node >nul 2>nul || (echo Node.js is required.& pause & exit /b 1)
if not exist "node_modules\nats" (echo Run npm install in this folder first.& pause & exit /b 1)
echo Running virtual players. This takes about 6 minutes with the default steps.
node tools\virtual-lan.cjs %*
echo.
echo Send the virtual-lan-*.json file from this folder for review.
pause
endlocal
