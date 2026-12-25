@echo off
chcp 65001 > nul
title Melomaniak - Mis Valoraciones de Discos
echo ========================================================
echo        MELOMANIAK - VALORACION DE DISCOS MUSICALES
echo ========================================================
echo.

set "AGY_NODE=C:\Users\Berriartua\AppData\Roaming\Antigravity\bin\agy-node.cmd"
cd /d "%~dp0"

if exist "%AGY_NODE%" (
    echo [INFO] Iniciando servidor local con Node...
    start "" /b "%AGY_NODE%" server.js
    timeout /t 2 /nobreak > nul
    echo [INFO] Abriendo aplicacion en el navegador...
    start http://localhost:3000
) else (
    where node >nul 2>&1
    if %ERRORLEVEL% equ 0 (
        echo [INFO] Iniciando servidor con Node global...
        start "" /b node server.js
        timeout /t 2 /nobreak > nul
        start http://localhost:3000
    ) else (
        echo [AVISO] Node no encontrado en PATH. Abriendo directamente en el navegador...
        start "" index.html
    )
)

echo.
echo ========================================================
echo  Aplicacion lista! Puedes acceder en:
echo  http://localhost:3000 o abriendo index.html
echo ========================================================
