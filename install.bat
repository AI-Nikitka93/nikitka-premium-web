@echo off
setlocal
cd /d "%~dp0"

call npm install
if errorlevel 1 goto :fail

call npx astro sync
if errorlevel 1 goto :fail

echo.
echo Installation complete.
endlocal
exit /b 0

:fail
set "EXIT_CODE=%ERRORLEVEL%"
echo.
echo Installation failed with exit code %EXIT_CODE%.
endlocal
exit /b %EXIT_CODE%
