@echo off
setlocal
cd /d "%~dp0"
where git >nul 2>nul || goto fail
where python >nul 2>nul || goto fail
where node >nul 2>nul || goto fail
where ffmpeg >nul 2>nul || goto fail
where ffprobe >nul 2>nul || goto fail
git submodule update --init --recursive || goto fail
python -m pip install -r requirements-render.txt ./vendor/cit-voice-studio || goto fail
python -m playwright install chromium || goto fail
python studio.py prepare || goto fail
echo Open http://127.0.0.1:8765/editor/ after server starts.
python studio.py serve
if errorlevel 1 goto fail
exit /b 0
:fail
echo Setup failed. Check Git, Python, Node.js, FFmpeg and the error above.
pause
exit /b 1
