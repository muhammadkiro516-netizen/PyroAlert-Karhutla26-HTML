#!/bin/sh
# Menyimpan perubahan & mengunggah ke GitHub → situs online ikut ter-update ±1 menit.
# Cara pakai:  sh perintah/upload-github.sh "pesan perubahan"
cd "$(dirname "$0")/.." || exit 1
PESAN="${1:-Update PyroAlert}"
git add -A
git commit -m "$PESAN" || echo "(tidak ada perubahan baru)"
git push origin main
echo "Selesai. Cek situs: https://muhammadkiro516-netizen.github.io/PyroAlert-Karhutla26-HTML/"
