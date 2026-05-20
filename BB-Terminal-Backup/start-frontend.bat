@echo off
cd /d "%~dp0app"
start "" cmd /k "npm run dev"
