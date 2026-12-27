@echo off
title Build Open-KapitalWerk - WPMS Electron Installer
cd /d "%~dp0"
if not exist "node_modules" (
  echo Installing Electron builder dependencies...
  call npm install
)
echo Building standalone Electron installer EXE...
call npm run build:exe
if %errorlevel% neq 0 (
  echo Build failed!
  pause
  exit /b %errorlevel%
)
echo.
pause
