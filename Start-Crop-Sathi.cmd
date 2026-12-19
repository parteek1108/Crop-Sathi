@echo off
setlocal
cd /d "%~dp0"
node -e "if(Number(process.versions.node.split('.')[0]) < 24) process.exit(1)"
if errorlevel 1 (
  echo Install Node.js 24 or newer, then reopen this file.
  pause
  exit /b 1
)
if not exist "node_modules\vite\package.json" goto install
if not exist "server\node_modules\mongodb\package.json" goto install
if not exist "node_modules\lucide-react\package.json" goto install
goto run
:install
echo Installing dependencies. Internet is needed on the first run.
call npm.cmd ci --no-audit --no-fund
if errorlevel 1 goto fail
:run
if /i "%~1"=="setup" (
  node server/configure.js --launch
  if errorlevel 1 goto fail
  goto launch
)
node server/configure.js --first
if errorlevel 1 goto fail
:launch
call npm.cmd start
if not errorlevel 1 exit /b 0
:fail
echo Check the message above. Use Setup-Crop-Sathi.cmd to change connections.
pause
exit /b 1
