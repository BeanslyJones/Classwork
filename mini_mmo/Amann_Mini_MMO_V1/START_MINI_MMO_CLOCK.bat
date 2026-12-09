@echo off
rem Build 64 (M1): start the game with the MassDrift-style clock tick (AMANN_TICK=clock).
rem Same as START_MINI_MMO.bat otherwise. Compare against START_MINI_MMO.bat (the build 63 tick).
set "AMANN_TICK=clock"
set "AMANN_RECORDER=on"
call "%~dp0START_MINI_MMO.bat" %*
