@echo off
cd /d "%~dp0"
echo.
echo  Переводчик: http://localhost:3456
echo  Для остановки нажмите Ctrl+C
echo.
start "" "http://localhost:3456"
npx --yes serve . -p 3456
