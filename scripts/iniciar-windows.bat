@echo off
setlocal
cd /d "%~dp0.."
where node >nul 2>nul
if errorlevel 1 (echo Instale Node.js 22.13 ou mais novo: https://nodejs.org & pause & exit /b 1)
set "DATA_FILE=%CD%\backend\dados-demonstracao.json"
echo Aplica Facil: abrindo servidor na porta 3333 com dados ficticios isolados...
node backend\server.js
pause
