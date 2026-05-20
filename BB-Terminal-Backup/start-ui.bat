@echo off
title BB-Terminal UI
cd /d "%~dp0app"
echo.
echo  BB-Terminal ^| Vite Dev Server
echo  http://localhost:5173
echo  ----------------------------------------
echo.
npm run dev
pause
