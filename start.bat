@echo off
echo Starting CareerMind...
echo.
echo [1/2] Starting FastAPI backend on http://localhost:8000
start "CareerMind Backend" cmd /k "cd /d %~dp0 && uvicorn backend.main:app --reload --port 8000"
timeout /t 2 /nobreak >nul
echo [2/2] Starting Next.js frontend on http://localhost:3000
start "CareerMind Frontend" cmd /k "cd /d %~dp0\frontend && npm run dev"
echo.
echo Both servers starting. Open http://localhost:3000
