@echo off
:: BB-Terminal — launch both servers then open browser
cd /d "%~dp0"

echo.
echo  ============================================
echo    BB-Terminal Launcher
echo  ============================================
echo.
echo  Opening API window (backend)...
start "BB-Terminal API"        cmd /k "%~dp0start-api.bat"

echo  Opening Translate window (translation microservice)...
start "BB-Terminal Translate"  cmd /k "%~dp0start-translate.bat"

echo  Opening UI window (frontend)...
start "BB-Terminal UI"         cmd /k "%~dp0start-ui.bat"

:: Give Vite a few seconds then open browser
echo  Waiting for Vite to start...
timeout /t 6 /nobreak >nul
start http://localhost:5173

echo.
echo  Done! Browser opening to http://localhost:5173
echo  Close the API and UI windows to stop the servers.
echo.
