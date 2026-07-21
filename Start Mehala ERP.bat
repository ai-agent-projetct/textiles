@echo off
title Mehala ERP
cd /d "%~dp0mehala-erp"

echo ============================================================
echo   MEHALA ERP - AI Powered Textile Manufacturing ERP
echo ============================================================
echo.

if not exist "node_modules" (
  echo First run: installing dependencies. This takes a few minutes...
  echo.
  call npm install
  echo.
)

echo Starting the app... it will open in your browser automatically.
echo.
echo   Main ERP :  http://localhost:3000/login   (role: Administrator)
echo   HR Portal:  http://localhost:3000/hr/login (role: HR Manager)
echo.
echo   Keep THIS window open while you use the app.
echo   Close this window to stop the app.
echo ============================================================
echo.

rem Open the browser a few seconds after the server starts booting.
start "" /min cmd /c "timeout /t 7 >nul & explorer http://localhost:3000"

rem Run the app (this keeps the window open and the server alive).
call npm run dev
