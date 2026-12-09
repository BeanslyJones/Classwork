@echo off
cd /d "%~dp0..\"
echo Persistent integration preview: http://127.0.0.1:8092
echo Requires Node.js 22.13+ or 24. Keep this window open.
node prototypes/02-combat/persistent-server.js
pause
