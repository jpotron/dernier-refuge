@echo off
cd /d "%~dp0"
start "Serveur Dernier Refuge" /min node serveur.js
timeout /t 1 /nobreak >nul
start "" http://localhost:8785
