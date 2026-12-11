@echo off
setlocal
cd /d "%~dp0"
git submodule update --init --recursive || goto fail
python -m pip install -r requirements-render.txt || goto fail
python -m playwright install chromium || goto fail
python studio.py prepare || goto fail
start "" http://127.0.0.1:8765/
python studio.py serve
if errorlevel 1 goto fail
exit /b 0
:fail
echo Setup failed. Check the error above.
pause
exit /b 1
