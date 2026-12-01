@echo off
chcp 65001 >nul
title AstralAzes - Launcher
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo [ERREUR] Node.js n'est pas installe. Telecharge la version LTS sur https://nodejs.org
  pause
  exit /b 1
)

node launcher.js %*
