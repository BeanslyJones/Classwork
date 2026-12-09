@echo off
rem Build 64 (M1): virtual LAN players with the MassDrift-style clock tick (AMANN_TICK=clock).
set "AMANN_TICK=clock"
set "AMANN_RECORDER=on"
call "%~dp0START_VIRTUAL_PLAYERS.bat" %*
