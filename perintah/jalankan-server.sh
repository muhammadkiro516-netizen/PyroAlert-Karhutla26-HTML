#!/bin/sh
# Menjalankan situs di komputer sendiri → otomatis membuka http://localhost:8000
# Cara pakai (Mac/Linux):  sh perintah/jalankan-server.sh      (berhenti: Ctrl+C)
cd "$(dirname "$0")/.." || exit 1
python3 perintah/server.py "$@"
