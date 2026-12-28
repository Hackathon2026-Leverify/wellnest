@echo off
cd /d "%~dp0"
title DeskBloom
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Install the LTS version from https://nodejs.org and run this again.
  pause
  exit /b 1
)
if not exist node_modules\next (
  echo Installing packages. This happens once and takes a few minutes.
  call npm install
  if errorlevel 1 (
    echo The install failed. Check your internet connection and run this again.
    pause
    exit /b 1
  )
)
echo Opening http://localhost:3000 - keep this window open while you use the app.
start "" /b cmd /c "timeout /t 6 >nul & start http://localhost:3000"
call npm run dev
pause
