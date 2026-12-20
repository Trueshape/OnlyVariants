@echo off
title Marvel Snap Variants - Server
cd /d "%~dp0"

echo ===============================================
echo   Marvel Snap Variants Wishlist
echo ===============================================
echo.

call "%~dp0_ensure-node.bat" || exit /b 1

if not exist "node_modules" (
    echo Prima installazione: installo le dipendenze...
    call npm install --legacy-peer-deps
    echo.
)

echo Avvio del server di sviluppo...
echo Il sito si aprira automaticamente nel browser tra qualche secondo.
echo Questa finestra si chiude da sola quando chiudi la pagina del sito.
echo.

REM --open: il browser si apre solo quando il server e' pronto
set ONLYVARIANTS_AUTOCLOSE=1
call npm run dev -- --open

REM Resta aperta solo se c'e' un errore da leggere
if errorlevel 1 pause
