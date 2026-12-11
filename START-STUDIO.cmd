@echo off
setlocal
cd /d "%~dp0"
set PYTHONUTF8=1
set "HF_HOME=%CD%\.model-cache"
set LC_OFFLINE_DEPS=1
if not exist ".venv\Scripts\python.exe" goto setup
".venv\Scripts\python.exe" setup_studio.py --check
if errorlevel 1 goto setup
".venv\Scripts\python.exe" launch_studio.py
if errorlevel 1 goto fail
exit /b 0
:setup
echo First-time setup or update required. Run SETUP-STUDIO.cmd.
pause
exit /b 1
:fail
echo Studio stopped with an error. Check the message above.
pause
exit /b 1
