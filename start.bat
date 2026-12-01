@echo off
chcp 65001 >nul
title AstralAzes
set TENTATIVES=0

:boucle
echo [%date% %time%] Demarrage du processus...
node index.js
set CODE=%errorlevel%

rem Codes : 0 = arret volontaire | 2 = erreur fatale | 3 = restart demande | 4 = crash apres execution stable | autre = crash
if %CODE% EQU 0 goto fin
if %CODE% EQU 2 goto fatal
if %CODE% EQU 3 (
  set TENTATIVES=0
  echo [%date% %time%] Redemarrage demande par la commande restart...
  timeout /t 5 /nobreak >nul
  goto boucle
)
if %CODE% EQU 4 set TENTATIVES=0

rem Attente exponentielle entre deux redemarrages (evite de se reconnecter en boucle) : 5s, 20s, 45s, 80s, 125s, 180s
set /a TENTATIVES+=1
if %TENTATIVES% GTR 6 goto trop
set /a ATTENTE=5*TENTATIVES*TENTATIVES
if %ATTENTE% GTR 300 set ATTENTE=300
echo [%date% %time%] Crash detecte (code %CODE%, tentative %TENTATIVES%/6). Nouvelle connexion dans %ATTENTE% secondes...
timeout /t %ATTENTE% /nobreak >nul
goto boucle

:trop
echo [%date% %time%] Trop de crashs consecutifs : arret pour eviter des reconnexions en boucle. Consulte les logs puis relance.
pause
exit /b 1

:fatal
echo [%date% %time%] Erreur fatale de configuration. Corrige le .env puis relance.
pause
exit /b 2

:fin
echo Arret normal.
pause
