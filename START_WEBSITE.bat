@echo off
title SAJID HASSAN - FRAGRANCE & SKIN CARE SERVER
cd /d "%~dp0"
echo ========================================================
echo   SAJID HASSAN - FRAGRANCE & SKIN CARE
echo   LUXURY IN EVERY DROP
echo   Boutique: Shop #139, Ocean Mall, Clifton, Karachi
echo ========================================================
echo.
echo Starting web server on http://localhost:3000 ...
timeout /t 2 /nobreak >nul
start "" "http://localhost:3000"
.\.bin\node.exe .\node_modules\next\dist\bin\next start -p 3000
pause
