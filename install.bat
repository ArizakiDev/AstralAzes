@echo off
chcp 65001 >nul
title Installation - AstralAzes
echo ==========================================
echo   Installation des dependances
echo ==========================================

where node >nul 2>nul
if errorlevel 1 (
  echo [ERREUR] Node.js n'est pas installe. Telecharge la version LTS sur https://nodejs.org
  pause
  exit /b 1
)

if not exist ".env" (
  copy ".env.example" ".env" >nul
  echo [INFO] Fichier .env cree. Ouvre-le et renseigne TOKEN avant de lancer start.bat
)

call npm install
if errorlevel 1 (
  echo [ERREUR] L'installation npm a echoue.
  pause
  exit /b 1
)

echo.
echo [OK] Installation terminee. Lance start.bat pour demarrer.
pause
