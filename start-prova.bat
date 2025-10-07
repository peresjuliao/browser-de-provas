@echo off
REM Launcher para Browser de Provas com bloqueio de teclado

:: Verificar se está rodando como admin
net session >nul 2>&1
if %errorLevel% neq 0 (
    echo ERRO: Execute este arquivo como Administrador!
    echo Clique com botao direito e selecione "Executar como Administrador"
    pause
    exit /b 1
)

echo ===================================
echo  Browser de Provas - Modo Seguro
echo ===================================
echo.
echo Iniciando bloqueio de teclado...
echo.

:: Obter diretório do executável
set APP_DIR=%~dp0

:: Iniciar bloqueador de teclado em background
start /min powershell.exe -ExecutionPolicy Bypass -WindowStyle Hidden -File "%APP_DIR%keyboard-blocker.ps1"

timeout /t 2 /nobreak >nul

echo Iniciando aplicacao...
echo.

:: Iniciar Browser de Provas
start "" "%APP_DIR%Browser de Provas.exe"

:: Aguardar o app fechar
echo Aplicacao em execucao...
echo Para desbloquear as teclas, encerre este script (Ctrl+C)
echo.
pause >nul
