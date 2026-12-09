@echo off
cd /d "%~dp0..\"
if not exist node_modules\nats (
 echo Install dependencies first: npm install
 pause
 exit /b 1
)
node prototypes\02-combat\live-shard-conductor.js
pause
