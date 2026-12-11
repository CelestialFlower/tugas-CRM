@echo off
title e-CRM Kopi Masgart Jaya
cd /d "%~dp0"

echo.
echo   e-CRM Kopi Masgart Jaya
echo   -----------------------
echo.

if not exist "kopi.db" (
  echo   Database belum ada, mengisi data awal...
  "%~dp0node.exe" seed.js
  echo.
)

echo   Membuka http://localhost:3000
start "" http://localhost:3000
echo   Tutup jendela ini untuk mematikan server.
echo.

"%~dp0node.exe" server.js

pause
