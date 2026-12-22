@echo off
echo ==============================================================
echo       EduMind AI - Smart Document Intelligence Platform
echo ==============================================================
echo.
echo Starting FastAPI Backend and Vite Frontend...
echo.

set PYTHONPATH=.
set PYTHON_CMD=python
if exist ".venv\Scripts\python.exe" (
    ".venv\Scripts\python.exe" -c "import uvicorn" >nul 2>nul
    if not errorlevel 1 (
        set PYTHON_CMD=.venv\Scripts\python.exe
    )
)
if "%PYTHON_CMD%"=="python" (
    python -c "import uvicorn" >nul 2>nul
    if errorlevel 1 (
        where py >nul 2>nul && set PYTHON_CMD=py
    )
)

if not exist "frontend\node_modules" (
    echo Installing frontend dependencies...
    cd frontend && call npm install && cd ..
)

start "EduMind AI Backend (FastAPI)" cmd /k "%PYTHON_CMD% -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8005 --reload"

timeout /t 2 /nobreak >nul

start "EduMind AI Frontend (Vite)" cmd /k "cd frontend && npm run dev -- --host 127.0.0.1 --port 5175"

echo.
echo ==============================================================
echo Application Launched Successfully!
echo Frontend: http://127.0.0.1:5175
echo Backend API Docs: http://127.0.0.1:8005/docs
echo ==============================================================
echo.
pause
