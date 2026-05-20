@echo off
title BB-Terminal Translation Server
cd /d "%~dp0"
echo.
echo  BB-Terminal ^| Translation Service on port 6902
echo  -------------------------------------------------
echo.
.venv\Scripts\uvicorn translate-server:app --host 127.0.0.1 --port 6902 --log-level warning
pause
