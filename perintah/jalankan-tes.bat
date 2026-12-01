@echo off
REM Menjalankan tes otomatis logika. Butuh Node.js 18+.
cd /d "%~dp0.."
node --test tes/
pause
