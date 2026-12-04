@echo off
setlocal
cd /d "%~dp0.."
echo === AV2 - regressao e funcionalidades novas ===
node --test backend/test/*.test.js
if errorlevel 1 (echo ERRO: testes Node falharam & pause & exit /b 1)
echo.
where k6 >nul 2>nul
if errorlevel 1 (echo Instale k6 e tente novamente & pause & exit /b 1)
echo Garanta que node backend/server.js esta executando em OUTRO terminal.
pause
echo === Integracao E2E ===
k6 run tests/k6/teste_integracao.js
if errorlevel 1 (echo Integracao falhou & pause & exit /b 1)
echo === Carga ===
k6 run tests/k6/load_test.js
if errorlevel 1 (echo Carga falhou & pause & exit /b 1)
echo === Estresse separado: maximo de 150 VUs ===
k6 run tests/k6/teste_estresse.js
if errorlevel 1 (echo Estresse nao atendeu aos criterios & pause & exit /b 1)
echo === Finalizado! relatorios contem os JSON ===
pause
