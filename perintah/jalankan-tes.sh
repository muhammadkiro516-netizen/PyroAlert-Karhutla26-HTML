#!/bin/sh
# Menjalankan tes otomatis logika (ISPU, status sekolah, simulasi asap, dll.)
# Butuh Node.js 18+.  Cara pakai:  sh perintah/jalankan-tes.sh
cd "$(dirname "$0")/.." || exit 1
node --test tes/
