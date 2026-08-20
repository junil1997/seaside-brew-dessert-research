@echo off
rem SEASIDE BREW - open a public (read-only) share tunnel
rem The local working server (start.bat, port 8574) is unaffected.
cd /d "%~dp0"
setlocal

set SEASIDE_PUBLIC=1
set SEASIDE_PORT=8575

where cloudflared >nul 2>nul
if errorlevel 1 (
  echo [ERROR] cloudflared not found.
  echo Install it first:  winget install --id Cloudflare.cloudflared
  pause
  exit /b 1
)

echo ============================================================
echo  SEASIDE BREW - public share tunnel
echo ------------------------------------------------------------
echo  Read-only mode: collecting and saving are disabled,
echo  and the Naver API key file is never served.
echo  Viewers can browse data, filters, comparisons and reports.
echo ------------------------------------------------------------
echo  Keep this window open. Closing it ends the share link.
echo ============================================================
echo.

start "seaside-public-server" /min cmd /c "python server.py"
timeout /t 3 /nobreak >nul

echo Opening tunnel... the https://...trycloudflare.com address
echo will appear below in a few seconds.
echo.
cloudflared tunnel --url http://localhost:8575 --no-autoupdate

echo.
echo Tunnel closed. Stopping the share server...
taskkill /FI "WINDOWTITLE eq seaside-public-server*" /T /F >nul 2>nul
endlocal
