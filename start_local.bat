@echo off
title QFedAutoML Full-Stack Platform Launcher
echo ========================================================
echo   Launching QFedAutoML Real Machine Learning Platform
echo ========================================================
echo.

echo [1/3] Checking SQLite Database initialization...
python -c "from backend.database.connection import init_db; from backend.database.models_orm import *; init_db()"
echo Database is ready!
echo.

echo [2/3] Starting Python FastAPI Backend Server on port 8001...
start "QFedAutoML Backend (Port 8001)" cmd /k "python -m uvicorn backend.main:app --host 127.0.0.1 --port 8001 --reload"
echo Backend server started in a new terminal window.
echo.

echo [3/3] Starting Frontend Web Interface on port 5173...
cd frontend
start "QFedAutoML Frontend (Port 5173)" cmd /k "npm run dev"
cd ..
echo Frontend server started in a new terminal window.
echo.

echo ========================================================
echo   QFedAutoML is now running!
echo   Frontend Dashboard: http://localhost:5173
echo   Backend API & Docs: http://127.0.0.1:8001/docs
echo ========================================================
echo.
timeout /t 3 >nul
start http://localhost:5173
exit
