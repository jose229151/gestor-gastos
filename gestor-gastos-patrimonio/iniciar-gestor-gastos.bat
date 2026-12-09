@echo off
chcp 65001 >nul
title Gestor de Gastos - Servidor Local + Enlace Movil
cd /d "%~dp0"

echo ============================================================
echo   Iniciando Gestor de Gastos en este ordenador...
echo ============================================================
echo.

:: Iniciar el servidor local en una ventana aparte (puerto 8081)
start "Servidor Gestor de Gastos (no cerrar)" powershell -NoExit -ExecutionPolicy Bypass -File "%~dp0server.ps1"

timeout /t 2 /nobreak >nul

:: Comprobar si cloudflared esta instalado
where cloudflared >nul 2>nul
if %errorlevel%==0 (
    echo Generando enlace seguro sin marcas de agua con Cloudflare Tunnel...
    echo Copia el enlace que termina en ".trycloudflare.com" y abrelo en tu iPhone.
    echo.
    cloudflared tunnel --url http://localhost:8081
) else (
    echo [Aviso] Cloudflare Tunnel ^(cloudflared^) no esta instalado todavia.
    echo Gestor de Gastos YA funciona en este PC en: http://localhost:8081
    echo.
    echo Para generar un enlace https:// para tu movil sin marcas de agua,
    echo instala cloudflared ejecutando este comando una sola vez en PowerShell:
    echo.
    echo     winget install --id Cloudflare.cloudflared -e
    echo.
    echo Despues cierra esta ventana y vuelve a abrir iniciar-gestor-gastos.bat.
    echo.
    start http://localhost:8081
    pause
)
