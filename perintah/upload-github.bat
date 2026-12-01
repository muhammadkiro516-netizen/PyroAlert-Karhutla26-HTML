@echo off
REM Menyimpan perubahan & mengunggah ke GitHub -> situs online ikut ter-update +-1 menit.
REM Cara pakai: upload-github.bat "pesan perubahan"
cd /d "%~dp0.."
set PESAN=%~1
if "%PESAN%"=="" set PESAN=Update PyroAlert
git add -A
git commit -m "%PESAN%"
git push origin main
echo Selesai. Cek situs: https://muhammadkiro516-netizen.github.io/PyroAlert-Karhutla26-HTML/
pause
