@echo off
title Open-KapitalWerk - WPMS Uninstaller
cd /d "%~dp0"

if /I "%~1"=="/S" goto DO_UNINSTALL
if /I "%~1"=="--yes" goto DO_UNINSTALL

echo ========================================================
echo   Open-KapitalWerk - WPMS Local Uninstall ^& Reset
echo ========================================================
echo.
echo This will remove:
echo   1. Desktop shortcut ("KapitalWerk WPMS.lnk")
echo   2. Windows Installed Apps entry ("Open-KapitalWerk - WPMS")
echo   3. Local SQLite/D1 database cache (.wrangler)
echo   4. Local setup secrets, config, and launchers
echo.
set /p "CONFIRM=Proceed with local uninstall? [y/N]: "
if /I not "%CONFIRM%"=="Y" (
  echo Cancelled. Nothing was removed.
  pause
  exit /b 0
)

:DO_UNINSTALL
echo.
echo Stopping any running local Wrangler server on port 8787...
powershell -NoProfile -Command "Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -like '*wrangler*8787*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }"

echo Removing Desktop shortcuts...
powershell -NoProfile -Command "$dirs = @([Environment]::GetFolderPath('Desktop'), (Join-Path $env:USERPROFILE 'Desktop')) | Select-Object -Unique; foreach ($d in $dirs) { if ($d) { $p = Join-Path $d 'KapitalWerk WPMS.lnk'; if (Test-Path $p) { Remove-Item -Force $p; Write-Host ('Removed ' + $p) } } }"

echo Removing Windows Installed Apps registry entry...
reg delete "HKCU\Software\Microsoft\Windows\CurrentVersion\Uninstall\OpenKapitalWerkWPMS" /f >nul 2>&1

echo Removing local database and setup files...
if exist ".wrangler" rmdir /s /q ".wrangler"
if exist ".setup-state.json" del /f /q ".setup-state.json"
if exist ".setup-secrets.json" del /f /q ".setup-secrets.json"
if exist ".dev.vars" del /f /q ".dev.vars"
if exist "start-local.bat" del /f /q "start-local.bat"
if exist "start-local.sh" del /f /q "start-local.sh"
if exist "wrangler.template.toml" copy /y "wrangler.template.toml" "wrangler.toml" >nul

echo.
echo Done! Local Open-KapitalWerk WPMS data, shortcut, and registration are removed.
echo To remove the remaining source code, you can now delete this folder:
echo   "%cd%"
echo.
if /I not "%~1"=="/S" if /I not "%~1"=="--yes" pause
