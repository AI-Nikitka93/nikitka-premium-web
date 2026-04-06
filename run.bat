@echo off
setlocal
cd /d "%~dp0"

if not exist node_modules (
  echo Dependencies are missing. Run install.bat first.
  endlocal
  exit /b 1
)

if "%SESSION_COOKIE_SECRET%"=="" (
  set "SESSION_COOKIE_SECRET=nikitka-premium-local-dev-secret-change-me-2026"
  echo SESSION_COOKIE_SECRET is not set. Using local development fallback.
)

call npm run dev -- --host 0.0.0.0
set "EXIT_CODE=%ERRORLEVEL%"
endlocal
exit /b %EXIT_CODE%
