@echo off
rem SEASIDE BREW market research system launcher
cd /d "%~dp0"
where python >nul 2>nul
if %errorlevel%==0 (
  echo Starting local server at http://localhost:8574
  echo Keep this window open while using the program.
  start "" http://localhost:8574
  python server.py
) else (
  echo Python not found - opening index.html directly.
  echo Note: Naver API collector is disabled in this mode.
  start "" "%~dp0index.html"
)
