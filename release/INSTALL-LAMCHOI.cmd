@echo off
setlocal
cd /d "%~dp0"
where git >nul 2>nul || goto fail
if not exist RELEASE-COMMIT.txt goto fail
set /p REV=<RELEASE-COMMIT.txt
if not defined REV goto fail
if exist "lamchoi-studio" (
 echo Folder lamchoi-studio already exists. To avoid overwriting your project, choose a new folder or run its existing SETUP-STUDIO.cmd.
 pause
 exit /b 1
)
git clone --no-checkout https://github.com/kenhgt247/lamchoi-studio.git lamchoi-studio || goto fail
cd lamchoi-studio
git checkout --detach "%REV%" || goto fail
call SETUP-STUDIO.cmd
exit /b %errorlevel%
:fail
echo Install failed. Check Git, internet access and the error above.
pause
exit /b 1
