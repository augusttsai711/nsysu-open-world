@echo off
chcp 65001 >nul
title 國立中山大學 NSYSU 開放世界校園
echo 正在啟動 國立中山大學 NSYSU 開放世界 伺服器 (http://localhost:8765) ...
start "" "http://localhost:8765"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\serve.ps1" -Port 8765
pause
