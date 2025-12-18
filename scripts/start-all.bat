@echo off
REM 

echo ═══════════════════════════════════════════════════════════
echo            🌐 AGREST NET - Starting All Services
echo ═══════════════════════════════════════════════════════════

REM 
if not exist "..\database" mkdir ..\database
if not exist "..\sites" mkdir ..\sites
if not exist "..\agrest-registry\uploads" mkdir ..\agrest-registry\uploads

echo.
echo 📡 Starting DNS Server...
start "Agrest DNS" cmd /c "cd ..\agrest-dns && go run main.go"
timeout /t 2 /nobreak >nul

echo.
echo 🚀 Starting Gateway Server...
start "Agrest Gateway" cmd /c "cd ..\agrest-gateway && go run main.go"
timeout /t 2 /nobreak >nul

echo.
echo 📝 Starting Registry Server...
start "Agrest Registry" cmd /c "cd ..\agrest-registry && npm start"
timeout /t 2 /nobreak >nul

echo.
echo ═══════════════════════════════════════════════════════════
echo            ✅ All Services Started Successfully
echo ═══════════════════════════════════════════════════════════
echo   DNS Server:      http://127.0.0.1:5380
echo   Gateway Server:  http://127.0.0.1:5381
echo   Registry Server: http://127.0.0.1:5382
echo ═══════════════════════════════════════════════════════════

pause