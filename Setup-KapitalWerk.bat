@echo off
title Open-KapitalWerk - WPMS Setup
cd /d "%~dp0"
if not exist "node_modules" (
  echo Installing dependencies for Open-KapitalWerk WPMS...
  call npm install
)
echo Launching Open-KapitalWerk WPMS Setup Wizard...
call npm run dev -- --open
