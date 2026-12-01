<div align="center">

# 🔥 PyroAlert Karhutla '26

### Aplikasi peringatan dini kebakaran hutan & lahan untuk Indonesia

*"Hari ini anak-anak aman ke sekolah, atau belajar dari rumah saja?"*

**[🌐 Buka Aplikasinya](https://muhammadkiro516-netizen.github.io/PyroAlert-Karhutla26-HTML/)**

`HTML` · `CSS` · `Bootstrap 5` · `JavaScript murni` · tanpa framework, tanpa instalasi

</div>

---

## 📖 Daftar Isi

1. [Kenapa aplikasi ini dibuat?](#-kenapa-aplikasi-ini-dibuat)
2. [Apa saja yang bisa dilakukan?](#-apa-saja-yang-bisa-dilakukan)
3. [Cara kerjanya, singkat saja](#-cara-kerjanya-singkat-saja)
4. [Peta folder: file apa ada di mana](#️-peta-folder-file-apa-ada-di-mana)
5. [Dari mana datanya?](#️-dari-mana-datanya)
6. [Cara menjalankan](#️-cara-menjalankan)
7. [Kalau disuruh mengubah sesuatu (live coding)](#️-kalau-disuruh-mengubah-sesuatu-live-coding)
8. [Batasan yang perlu jujur kita akui](#️-batasan-yang-perlu-jujur-kita-akui)

---

## 🤔 Kenapa aplikasi ini dibuat?

Setiap musim kemarau, asap kebakaran hutan menyelimuti Sumatera dan Kalimantan. Kadar debu halus (PM2.5)
bisa naik sampai **500 µg/m³**, padahal batas aman menurut WHO cuma **15 µg/m³**.

Masalahnya, saat itu terjadi banyak orang bingung:

- 👨‍👩‍👧 **Orang tua:** *"Aman nggak ya anak saya berangkat sekolah hari ini?"*
- 🏫 **Kepala sekolah:** *"Saya harus pakai data apa untuk memutuskan sekolah libur?"*
- ⛑️ **Petugas posko:** *"Asapnya datang dari mana, dan kapan sampai ke sini?"*

PyroAlert menggabungkan **data satelit NASA**, **model kualitas udara Copernicus**, dan **peta OpenStreetMap**
jadi satu tampilan yang gampang dipahami dan langsung bisa dipakai untuk mengambil keputusan.

---

## ✨ Apa saja yang bisa dilakukan?

Aplikasinya punya **4 tab utama** ditambah halaman beranda:

| Halaman | Isinya |
|---|---|
| 🏠 **Beranda** | Halaman pembuka dengan animasi kebakaran, penjelasan singkat, dan tombol masuk ke aplikasi. |
| 🌬️ **Udara** | Angka ISPU sekarang, gauge berjarum, grafik 48 jam, peta panas per jam, kompas angin, risiko kesehatan per kelompok, kalkulator *"berapa banyak debu yang masuk ke paru-paru saya"*, rekap 3 bulan, kondisi 65 kota, dan kartu animasi yang bisa dibagikan ke IG/WA. |
| 🏫 **Sekolah** | Rekomendasi status 128 sekolah (Normal / Waspada / Hybrid / Daring Darurat). Kepala sekolah bisa login, menyetujui atau mengubah status, mengirim pengumuman lewat WhatsApp, mencetak, dan membuat QR poster. Semua keputusan tercatat di log yang tidak bisa diubah diam-diam. |
| 🔥 **Titik Api** | Peta titik api dari satelit NASA, dikelompokkan per klaster. Ada perkiraan ke kota mana asapnya bergerak dan kapan sampai, plus urutan kota yang paling terancam. |
| ⛺ **Posko** | Rumah sakit, puskesmas, dan apotek terdekat, lengkap dengan nomor telepon dan peta. Ada stok masker/oksigen, laporan warga dengan pengecekan keaslian foto, dan kontak darurat. |

Fitur kecil yang juga ada: pilih kota atau deteksi lokasi otomatis, **Mode Rentan** untuk anak/lansia/penderita asma,
**Mode Hemat Data**, tombol **Bacakan** (suara), dan aplikasinya bisa di-*install* di HP seperti aplikasi biasa.

---

## ⚙️ Cara kerjanya, singkat saja

Bayangkan seperti dapur restoran:

```
  🛒 BELANJA BAHAN           🍳 MASAK                   🍽️ SAJIKAN               🎨 HIAS
  folder  api/         →     folder  logika/      →     folder  halaman/   →     file  .css
  ambil data dari            ubah PM2.5 jadi ISPU,      susun jadi kartu-        warna, tata letak,
  internet (NASA,            tentukan status sekolah,   kartu yang tampil        dan animasi
  Open-Meteo, OSM)           hitung arah asap           di layar
```

Contoh nyata alurnya:

1. `api/open-meteo-udara.js` mengambil angka PM2.5 Jambi, misalnya **80 µg/m³**.
2. `logika/ispu.js` mengubahnya menjadi **ISPU 163, kategori "Tidak Sehat"**.
3. `logika/status-sekolah.js` melihat ISPU sudah di atas 150 selama 3 jam, jadi rekomendasinya **Hybrid**.
4. `halaman/udara/udara.js` dan `halaman/sekolah/sekolah.js` menampilkannya di layar.

Angka-angka batasnya (100, 150, 200, dan seterusnya) tidak ditulis langsung di dalam kode. Semuanya dikumpulkan di satu file,
`pengaturan/ambang-batas.js`, jadi gampang dicari dan diubah.

---

## 🗂️ Peta folder: file apa ada di mana

Prinsipnya: **satu folder untuk satu urusan**, dan **namanya pakai bahasa Indonesia** supaya langsung kebaca.

```
📦 PyroAlert-Karhutla26-HTML
│
├── 🏠 index.html ················ Halaman beranda (harus di sini supaya GitHub Pages jalan)
│
├── 📄 halaman/ ·················· SEMUA HALAMAN — tiap folder berisi HTML + CSS + JS-nya sendiri
│   ├── beranda/                  animasi & gaya untuk index.html
│   ├── udara/                    tab Udara (+ kartu-bagikan.js untuk kartu animasi)
│   ├── sekolah/                  tab Sekolah
│   ├── titik-api/                tab Titik Api
│   ├── posko/                    tab Posko
│   ├── tentang/                  halaman Tentang
│   └── status-sekolah/           halaman yang terbuka saat QR poster di-scan
│
├── 🌐 api/ ······················ SEMUA YANG MENGAMBIL DATA DARI INTERNET (1 file = 1 sumber)
│   ├── koneksi-dan-cache.js      fondasi: ambil data, simpan sementara, refresh otomatis
│   ├── open-meteo-udara.js       kualitas udara (PM2.5)
│   ├── open-meteo-cuaca.js       suhu, kelembaban, angin
│   ├── open-meteo-riwayat.js     data 3 bulan ke belakang
│   ├── nasa-firms-titik-api.js   titik api dari satelit NASA
│   ├── openstreetmap-fasilitas.js  rumah sakit & puskesmas
│   └── supabase-laporan-stok.js  menyimpan laporan & stok ke database (opsional)
│
├── 🧠 logika/ ··················· RUMUS & ATURAN (otaknya aplikasi, tidak mengurus tampilan)
│   ├── ispu.js                   PM2.5 → ISPU sesuai Permen LHK P.14/2020
│   ├── status-sekolah.js         menentukan Normal / Waspada / Hybrid / Daring Darurat
│   ├── simulasi-asap.js          memperkirakan ke mana asap bergerak & kapan sampai
│   ├── titik-api.js              menggabungkan deteksi satelit yang berdekatan jadi 1 klaster
│   ├── jarak-dan-arah.js         menghitung jarak (km) & arah mata angin
│   ├── bukti-foto.js             mengecek waktu & lokasi foto laporan warga
│   ├── log-audit.js              log keputusan yang ketahuan kalau diubah-ubah
│   ├── hash-sha256.js            "sidik jari digital" untuk foto & log
│   ├── saran-dan-pengumuman.js   teks saran kesehatan & pengumuman sekolah
│   └── kota-dan-waktu.js         bantuan cari kota & jam WIB/WITA/WIT
│
├── 📊 data/ ····················· DATA YANG TETAP (tidak diambil dari internet)
│   ├── kota.js                   65 kota beserta koordinatnya
│   ├── sekolah.js                128 sekolah contoh di 8 kota
│   ├── fasilitas-kesehatan.js    42 RS/puskesmas cadangan kalau internet bermasalah
│   └── contoh-titik-api.js       contoh data satelit kalau NASA tidak bisa diakses
│
├── ⚙️ pengaturan/ ··············· 📍 FILE YANG PALING SERING DIUBAH
│   ├── pengaturan.js             kunci API, PIN kepala sekolah, passcode petugas
│   └── ambang-batas.js           angka batas ISPU & aturan status sekolah
│
├── 🧩 umum/ ····················· BAGIAN YANG DIPAKAI SEMUA HALAMAN
│   ├── css/                      warna, dasar, komponen (kartu/tombol), navigasi
│   └── js/                       ikon, komponen, navigasi, perintah-konsol
│
├── 🖼️ gambar/ ··················· logo NASA, BMKG, ikon aplikasi
├── ▶️ perintah/ ·················· tombol siap klik: jalankan server, tes, upload ke GitHub
├── ✅ tes/ ······················· tes otomatis untuk memastikan rumusnya benar
├── sw.js, manifest.webmanifest ·· supaya bisa di-install di HP & tetap terbuka saat offline
└── 📝 PANDUAN-LIVECODING.md ····· contekan kalau disuruh mengubah kode saat presentasi
```

> 💡 **Tips presentasi:** di setiap file `.html`, bagian paling bawahnya memuat script dengan urutan yang sama:
> **① pengaturan & data → ② logika → ③ api → ④ tampilan umum → ⑤ khusus halaman.**
> Urutan ini sama persis dengan cerita "dapur restoran" di atas.

---

## 🛰️ Dari mana datanya?

Semua sumber datanya **gratis dan publik**:

| Data | Sumber | Perlu kunci? | Diperbarui |
|---|---|---|---|
| Kualitas udara (PM2.5) | [Open-Meteo](https://open-meteo.com), model Copernicus CAMS | Tidak | tiap 10 menit |
| Suhu & angin | Open-Meteo Forecast | Tidak | tiap 10 menit |
| Titik api | [NASA FIRMS](https://firms.modaps.eosdis.nasa.gov), 3 satelit VIIRS | **Ya**, sudah dipasang | tiap 15 menit |
| Rumah sakit & puskesmas | [OpenStreetMap](https://www.openstreetmap.org) | Tidak | tiap 1 jam |
| Simpan laporan & stok | Supabase | Opsional | saat dikirim |

Library yang dipakai (dimuat dari CDN, jadi tidak perlu diinstal):
**Bootstrap 5** (tata letak) · **Chart.js** (grafik) · **Leaflet** (peta) · **qrcode-generator** (QR) · **exifr** (membaca data foto).

### Aturan status sekolah

| Status | Kapan muncul? | Artinya |
|---|---|---|
| 🟢 **Normal** | ISPU masih di bawah batas | Sekolah tatap muka seperti biasa |
| 🔵 **Waspada** | ISPU di atas 100, minimal 1 jam | Kurangi olahraga & upacara di luar |
| 🟠 **Hybrid** | ISPU di atas 150, 3 jam berturut-turut | Sebagian siswa belajar dari rumah |
| 🔴 **Daring Darurat** | ISPU di atas 200, 2 jam berturut-turut | Semua belajar dari rumah |

Ada tiga hal penting di aturan ini:

- **Tidak naik-turun terus:** status baru turun setelah udara bagus **3 jam berturut-turut**.
- **Lebih ketat untuk yang rentan:** PAUD, SLB, dan Mode Rentan memakai batas yang lebih rendah (semua dikurangi 50).
- **Manusia yang memutuskan:** mesin cuma memberi rekomendasi, dan status resmi berlaku setelah **disetujui kepala sekolah**.

---

## ▶️ Cara menjalankan

**Cara paling gampang:** buka saja https://muhammadkiro516-netizen.github.io/PyroAlert-Karhutla26-HTML/

**Kalau mau dijalankan dari laptop sendiri:**

| Kamu pakai | Lakukan ini |
|---|---|
| 🪟 Windows | Klik dua kali `perintah/jalankan-server.bat` |
| 🍎 Mac / 🐧 Linux | Buka terminal di folder ini, ketik `sh perintah/jalankan-server.sh` |
| 💻 VS Code | Klik kanan `index.html` → **Open with Live Server** |
| ⚡ Darurat | Klik dua kali `index.html` (sebagian besar fitur tetap jalan) |

Browser akan terbuka di `http://localhost:8000`. Untuk berhenti, tekan **Ctrl + C** di terminal.

> Butuh **Python 3** untuk server lokal, dan **Node.js** kalau ingin menjalankan tes. Keduanya cukup diinstal sekali.

**Perintah lain yang berguna:**

| Mau apa? | Perintah |
|---|---|
| Cek semua rumus masih benar | `sh perintah/jalankan-tes.sh` (Windows: `perintah\jalankan-tes.bat`) |
| Upload perubahan ke GitHub | `sh perintah/upload-github.sh "tulis pesan perubahan"` |

Setelah di-upload, situs online ikut berubah sendiri dalam **±1 menit**.

---

## ✏️ Kalau disuruh mengubah sesuatu (live coding)

Cari tanda **`📍 UBAH DI SINI`** di dalam kode. Tanda itu ada di bagian-bagian yang paling sering diminta untuk diubah.
Panduan lengkap langkah demi langkah ada di **[PANDUAN-LIVECODING.md](PANDUAN-LIVECODING.md)**.

Contoh permintaan yang sering muncul:

| Permintaan | Buka file ini |
|---|---|
| "Ubah batas Waspada jadi 80" | `pengaturan/ambang-batas.js` |
| "Ganti PIN kepala sekolah" | `pengaturan/pengaturan.js` |
| "Tambahkan kota baru" | `data/kota.js` |
| "Tambahkan sekolah" | `data/sekolah.js` |
| "Ganti warna oranye" | `umum/css/warna.css` |
| "Ubah teks langkah keselamatan" | `halaman/udara/udara.js` → cari `LEVEL_ACTIONS` |
| "Ganti nomor darurat" | `halaman/posko/posko.js` → cari `EMERGENCY` |

**Trik demo tanpa mengubah kode:** tekan **F12** → buka tab **Console**, lalu ketik:

```js
pyro.bantuan()          // lihat semua perintah
pyro.paksaISPU(280)     // pura-pura udara sangat buruk → lihat warna & animasinya berubah
pyro.gantiKota("jambi") // pindah kota
pyro.segarkan()         // kembalikan ke data asli
```

---

## ⚠️ Batasan yang perlu jujur kita akui

- **Data udara adalah perkiraan model**, bukan alat ukur di lapangan. Satu titik data mewakili area sekitar 40 km, dan selisihnya dengan stasiun resmi bisa 20–40%.
- **Titik panas belum tentu kebakaran.** Satelit menangkap panas, jadi pabrik atau aspal panas juga bisa terdeteksi.
- **Simulasi asapnya sederhana**, hanya berdasarkan arah angin, bukan model resmi BMKG.
- **Karena tanpa server**, PIN dan passcode hanya pengaman untuk demo, dan kunci API terlihat di file pengaturan.
- **Aplikasi ini alat bantu**, bukan pengganti informasi resmi **BMKG, BNPB, atau Dinas Kesehatan**.

---

<div align="center">

Dibuat oleh **Muhammad Salman Al Farisi** · [@avlfarizii](https://instagram.com/avlfarizii)

Data: Open-Meteo CAMS (CC BY 4.0) · NASA FIRMS · OpenStreetMap (ODbL)

</div>
