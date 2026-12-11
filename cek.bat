@echo off
title Pemeriksaan Kesiapan
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0cek.ps1"
echo.
pause
