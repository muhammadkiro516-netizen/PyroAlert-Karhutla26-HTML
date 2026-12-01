@echo off
REM Menjalankan situs di komputer sendiri -> otomatis membuka http://localhost:8000
REM Cara pakai (Windows): klik dua kali file ini  (berhenti: Ctrl+C)
cd /d "%~dp0.."
python perintah\server.py %*
pause
