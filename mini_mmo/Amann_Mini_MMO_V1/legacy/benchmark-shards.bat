@echo off
cd /d "%~dp0..\"
if not exist "node_modules\nats" (
 echo Install dependencies first: npm install
 pause
 exit /b 1
)
set "BUS=nats://localhost:4222"
echo Isolated 1-vs-2 worker comparison. Your running game is NOT modified.
npm run benchmark-shards
pause
