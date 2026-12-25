@echo off
title GX Track Texture Studio
cd /d "%~dp0"
if not exist server.py goto unzip
if exist python\python.exe python\python.exe -c "" >nul 2>nul && (python\python.exe server.py & goto done)
py -3 -c "import sys; sys.exit(sys.version_info < (3, 8))" >nul 2>nul && (py -3 server.py & goto done)
python -c "import sys; sys.exit(sys.version_info < (3, 8))" >nul 2>nul && (python server.py & goto done)
echo.
echo The Studio could not start its own copy of Python, in the "python" folder.
echo Unzip the whole download again, and check that your antivirus did not remove anything.
echo If that does not help, install Python 3 from https://www.python.org/downloads/ and start this file again.
echo.
pause
exit /b
:unzip
echo.
echo Please unzip the whole folder first, then start this file from the unzipped folder.
echo.
pause
exit /b
:done
if errorlevel 1 pause
