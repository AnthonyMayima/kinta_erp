@echo off
setlocal
title Kinta - Nouvelle boutique (port 3001)
set "PORT=3001"
set "NODE_ENV=production"
set "ALLOW_BOUTIQUE_REGISTRATION=true"
set "ALLOW_TEST_CLOCK=true"
set "ALLOW_MOBILE_MONEY_SIMULATION=true"
set "JWT_SECRET=kinta-new-shop-local-2026-8f4d2a9c7e1b6f3a"
set "DB_PATH=%~dp0kinta-backend\database\kinta-new.db"
set "INITIAL_ADMIN_PASSWORD="
cd /d "%~dp0kinta-backend"
echo Nouvelle instance Kinta : http://localhost:3001
echo Base separee : %DB_PATH%
echo Le serveur Poto-Poto sur le port 3000 reste independant.
echo.
node src\server.js
endlocal
