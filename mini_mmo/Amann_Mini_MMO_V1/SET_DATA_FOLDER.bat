@echo off
setlocal
cd /d "%~dp0"
echo Choose the folder where the game keeps its world data.
echo Use a folder on an SSD (for example C:\AmannData\mini-mmo-v1). Slow or synced drives make every tick slower.
echo Leave empty to use the default inside this game folder.
set "P="
set /p P=Data folder: 
if "%P%"=="" (
  if exist "%~dp0data-folder.txt" del "%~dp0data-folder.txt"
  echo Using the default folder: %~dp0.local\mini-mmo-v1
  pause
  exit /b 0
)
mkdir "%P%" 2>nul
if not exist "%P%\" (echo Could not create or reach that folder. Nothing changed.& pause & exit /b 1)
>"%~dp0data-folder.txt" echo %P%
echo Saved. START_MINI_MMO.bat will now keep the world in: %P%
echo Start a fresh world there. Do not point this build at an older world folder.
pause
endlocal
