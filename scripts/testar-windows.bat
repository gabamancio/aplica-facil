@echo off
setlocal
cd /d "%~dp0.."
where node >nul 2>nul
if errorlevel 1 (echo Node.js nao encontrado & pause & exit /b 1)
echo Executando testes automatizados do Node.js...
cd backend
node --test
if errorlevel 1 (echo FALHA NOS TESTES & pause & exit /b 1)
cd ..
echo.
where k6 >nul 2>nul
if errorlevel 1 (echo k6 nao encontrado. Instale em https://grafana.com/docs/k6/latest/set-up/install-k6/ & pause & exit /b 1)
echo Abra outro terminal e inicie primeiro scripts\iniciar-windows.bat
pause
k6 run tests\k6\teste_integracao.js
if errorlevel 1 (echo FALHA NO TESTE E2E & pause & exit /b 1)
k6 run tests\k6\load_test.js
if errorlevel 1 (echo FALHA NO TESTE DE CARGA & pause & exit /b 1)
echo Testes finalizados. Confira a pasta relatorios.
pause
