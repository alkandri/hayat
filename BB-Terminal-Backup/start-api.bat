@echo off
title BB-Terminal API
cd /d "%~dp0"
echo.
echo  BB-Terminal ^| OpenBB API on port 6900
echo  ----------------------------------------
echo.

:: One-time setup if venv not present
if not exist ".venv\Scripts\openbb-api.exe" (
    echo  [SETUP] First-time install - this takes ~3 minutes...
    echo.
    :: Try py launcher with different versions, fall back to python
    py -3.12 -m venv .venv 2>nul || py -3.11 -m venv .venv 2>nul || py -3.10 -m venv .venv 2>nul || py -3.13 -m venv .venv 2>nul || python -m venv .venv
    .venv\Scripts\pip install --upgrade pip wheel --quiet
    .venv\Scripts\pip install "openbb[all]" --quiet
    echo  [SETUP] Done!
    echo.
)

echo  Starting OpenBB API...
.venv\Scripts\openbb-api --host 127.0.0.1 --port 6901
pause
