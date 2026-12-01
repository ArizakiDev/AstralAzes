@echo off
chcp 65001 >nul
cd /d "%~dp0"
dotnet publish RpcStudio.csproj -c Release -o dist
if errorlevel 1 (
  echo [ERREUR] Compilation impossible : verifie que le SDK .NET est installe.
  pause
  exit /b 1
)
echo [OK] RPC Studio compile dans rpc-studio\dist\RpcStudio.exe
pause
