@echo off
setlocal
cd /d "%~dp0"
set PYTHONUTF8=1
where py >nul 2>nul
if errorlevel 1 (
  python setup_studio.py %*
) else (
  py -3.12 setup_studio.py %*
)
if errorlevel 1 goto fail
echo.
echo Setup completed. Run START-STUDIO.cmd.
pause
exit /b 0
:fail
echo Setup failed. Read the error above. Internet is required for first setup.
pause
exit /b 1
