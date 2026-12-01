# 🔥 PyroAlert Karhutla '26 — Versi HTML, CSS & Bootstrap

🌐 **Demo langsung:** https://muhammadkiro516-netizen.github.io/PyroAlert-Karhutla26-HTML/

Aplikasi web peringatan dini kebakaran hutan & lahan (karhutla) Indonesia.
Ini konversi dari versi **Next.js + React + TypeScript + Tailwind** menjadi
**HTML + CSS + Bootstrap 5 + JavaScript murni**, tanpa framework dan tanpa proses build.
Semua fitur dan animasi versi asli tetap ada.

---

## ▶️ Cara menjalankan

**Cara 1: buka langsung.** Klik dua kali `index.html`. Semua fitur jalan karena data diambil
langsung dari API publik.

**Cara 2: server lokal (disarankan).** Diperlukan agar PWA/service worker aktif:

```bash
cd Karhutla2026-DW-html
python3 -m http.server 8000
# buka http://localhost:8000
```

Bisa juga memakai ekstensi **Live Server** di VS Code, atau diunggah ke GitHub Pages / Netlify
(cukup unggah folder ini apa adanya).

> Butuh koneksi internet untuk data live (Open-Meteo, OpenStreetMap) dan library dari CDN.

---

## 📁 Struktur folder

```
index.html        Landing page (adegan api kanvas, animasi reveal & counter)
udara.html        Tab Udara: ISPU, gauge, grafik 48 jam, heatmap, kompas angin, dll.
sekolah.html      Tab Sekolah: status 128 sekolah, persetujuan Kepsek, log audit, QR
titik-api.html    Tab Titik Api: peta Leaflet, klaster, ranking ancaman, arah asap
posko.html        Tab Posko: fasilitas kesehatan, stok APD, laporan warga + EXIF
about.html        Tentang aplikasi
s.html            Halaman publik status sekolah (tujuan QR poster): s.html?school=<slug>
manifest.webmanifest, sw.js   PWA (bisa di-install, cache offline)

css/
  palette.css     Utilitas warna (.tc-*, .bgc-*, .bc-*)
  app.css         Token desain, utilitas, komponen, animasi, semua tab
  landing.css     Landing page & halaman Tentang

js/
  config.js       ⚙️ PENGATURAN + 65 kota + ambang ISPU/sekolah (dari src/config/*.ts)
  seed.js         128 sekolah, 42 fasilitas, contoh titik api (dari src/data/*)
  core.js         Logika inti: ISPU, status sekolah + histeresis, drift asap, klaster,
                  verifikasi EXIF, SHA-256, log audit hash-chain (dari src/lib/*.ts)
  api.js          Pengganti route /api/* (fetch + cache localStorage + auto-refresh)
  ui.js           Helper UI + shell (navigasi, pilih kota, pengaturan, sheet, toast)
  icons.js        Ikon Lucide yang dipakai (SVG)
  share-card.js   Kartu animasi 1080×1920 + ekspor video/PNG/WhatsApp
  pages/*.js      Logika tiap halaman

tests/core.test.js   Uji logika inti → jalankan: node --test tests/
assets/              Logo NASA & BMKG, ikon aplikasi
```

---

## ⚙️ Pengaturan (`js/config.js` → `PA.SETTINGS`)

| Kunci | Fungsi | Bawaan |
|---|---|---|
| `FIRMS_MAP_KEY` | Kunci NASA FIRMS untuk titik api **live** (sudah terpasang). Kosong = data contoh | kunci milik pemilik proyek |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY` | Simpan laporan & stok ke Supabase. Kosong = mode demo (disimpan di browser) | `""` |
| `DEMO_PIN` | PIN masuk Kepala Sekolah/Dinas (tab Sekolah) | `2026` |
| `ADMIN_PASSCODE` | Passcode petugas untuk update stok (tab Posko) | `posko2026` |
| `PUBLIC_URL` | Alamat situs yang dicetak di kartu bagikan & QR | alamat GitHub Pages |

---

## 🔁 Pemetaan teknologi (asli → versi ini)

| Versi Next.js | Versi HTML/CSS |
|---|---|
| React components (`.tsx`) | HTML statis + template string JS |
| Tailwind CSS | CSS sendiri (`app.css`, `palette.css`) + **Bootstrap 5** (grid, utilitas) |
| Next.js API routes (`/api/air`, `/weather`, `/hotspots`, `/monthly`, `/facilities`) | `js/api.js` mengambil langsung dari Open-Meteo / Overpass / FIRMS |
| Cache server in-memory + SWR | Cache `localStorage` (TTL sama) + auto-refresh 10/15/60 menit |
| `/api/reports`, `/api/stock` (Supabase) | Supabase REST langsung, atau mode demo di browser |
| Recharts | Chart.js 4 (pita warna ISPU + garis "kini" via plugin) |
| react-leaflet / Leaflet | Leaflet 1.9 |
| lucide-react | Ikon Lucide sebagai SVG (`icons.js`) |
| `qrcode` (npm) | qrcode-generator (CDN) |
| framer-motion / transisi Tailwind | CSS `@keyframes`, `transition`, IntersectionObserver |
| `/s/[school]` (SSR) | `s.html?school=<slug>` |
| TypeScript + Zod | JavaScript murni + validasi manual |
| Vitest + fast-check | `node:test` (`tests/core.test.js`) |

---

## ✨ Perbaikan dibanding versi asli

- **Gauge ISPU**: busur sekarang benar-benar setengah lingkaran atas (sebelumnya terpotong ke bawah).
- **Rata-rata 24 jam** dihitung dari data terukur, bukan ikut menghitung jam prakiraan besok.
- **PM2.5 "sekarang"** memakai jam terukur terakhir bila nilai `current` tidak ada (sebelumnya jam prakiraan terakhir).
- **Garis "kini"** pada grafik sudah di jam yang benar (sebelumnya membandingkan jam UTC dengan jam lokal).
- **Sparkline angin** menampilkan 24 jam yang sudah lewat, bukan prakiraan.
- **Simulasi asap** memakai angin mulai jam sekarang, bukan dari 00:00 UTC.
- **Pengumuman sekolah** memakai nama kota & zona waktu yang benar (WIB/WITA/WIT).
- **Laporan ke Supabase** memakai nama kolom sesuai `schema.sql` (snake_case).
- Kota tanpa data sekolah menampilkan petunjuk, tidak lagi kosong.
- Tambahan: klik titik api memunculkan **garis lintasan asap** ke kota terdampak; tombol "Peta" langsung zoom ke lokasi; progres % saat merekam video; tombol unduh QR; jumlah kota & sekolah dihitung dari data (65 kota, bukan teks "66").
- SHA-256 tetap jalan walau `crypto.subtle` tidak tersedia (ada fallback JS murni).

---

## ⚠️ Keterbatasan (sama seperti versi asli)

- CAMS = model 40 km, bukan alat ukur stasiun. Titik panas ≠ kebakaran terkonfirmasi.
- Simulasi asap sederhana, bukan model dispersi BMKG. **Bukan pengganti BMKG/BNPB.**
- Karena tanpa server, PIN/passcode hanya pengaman demo (terlihat di `config.js`).
- Kunci FIRMS tersimpan di `config.js` dan terlihat publik bila situs diunggah (wajar untuk situs
  statis; kuota 5.000 transaksi / 10 menit). Bila FIRMS gagal diakses, aplikasi otomatis memakai
  data contoh dan memberi label "Data demo".
- Sama seperti versi asli, hanya 40 klaster terbesar (FRP) yang dihitung arah asapnya.

---

Dibuat oleh **Muhammad Salman Al Farisi** · [@avlfarizii](https://instagram.com/avlfarizii)
Data: Open-Meteo CAMS (CC BY 4.0) · NASA FIRMS · OpenStreetMap (ODbL)
