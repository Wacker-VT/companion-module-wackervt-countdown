@echo off
chcp 65001 >nul
cd /d "%~dp0"
rem ============================================================
rem  Wacker-VT Countdown Timer (Companion-Modul): Paket bauen
rem  Ergebnis: eine Paketdatei (.tgz) im Ordner "release".
rem  In Companion: Modules > Importieren (Import module package).
rem ============================================================
echo === Wacker-VT Countdown Timer: Paket bauen ===
where node >nul 2>nul || (echo Node.js fehlt. Bitte Node.js 22 oder neuer von https://nodejs.org installieren und dann nochmal starten. & pause & exit /b 1)
call corepack enable >nul 2>nul
for /f %%v in ('call yarn -v 2^>nul') do set YV=%%v
if not defined YV (echo Yarn nicht gefunden. Bitte in einer Eingabeaufforderung als Administrator "corepack enable" ausfuehren und dann nochmal starten. & pause & exit /b 1)
echo Yarn-Version: %YV%
if "%YV:~0,2%"=="1." (echo Yarn 1.x gefunden, benoetigt wird Yarn 4. Bitte in einer Eingabeaufforderung als Administrator "corepack enable" ausfuehren und dann nochmal starten. & pause & exit /b 1)

call yarn install || (echo yarn install fehlgeschlagen & pause & exit /b 1)

rem alte Pakete entfernen, damit sicher das neue gefunden wird
del /q "*.tgz" >nul 2>nul
call yarn package || (echo Paketbau fehlgeschlagen & pause & exit /b 1)

if not exist release mkdir release
set FOUND=
for %%f in (*.tgz) do (
  move /y "%%f" "release\%%f" >nul
  set FOUND=%%f
)
if not defined FOUND (echo Es wurde keine Paketdatei gefunden. Bitte die Ausgabe oben pruefen. & pause & exit /b 1)

echo.
echo Fertig! Paket: release\%FOUND%
for %%s in ("release\%FOUND%") do echo Groesse: %%~zs Bytes
echo In Companion: Modules ^> Importieren ^(Import module package^) und diese Datei waehlen.
pause
