@echo off
echo Starting AlphaView Terminal...

:: Backend
echo Starting FastAPI backend on port 8000...
cd backend
python -m venv venv
call venv\Scripts\activate
pip install -r requirements.txt -q
start "AlphaView Backend" cmd /k "uvicorn main:app --reload --port 8000"
cd ..

timeout /t 3 /nobreak >nul

:: Frontend
echo Starting React frontend on port 5173...
cd frontend
call npm install -q
start "AlphaView Frontend" cmd /k "npm run dev"
cd ..

echo.
echo AlphaView is starting!
echo    Frontend: http://localhost:5173
echo    Backend:  http://localhost:8000
echo    API Docs: http://localhost:8000/docs
pause
