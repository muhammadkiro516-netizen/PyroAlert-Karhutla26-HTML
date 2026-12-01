# ✏️ Panduan Live Coding — PyroAlert

Contekan kalau saat presentasi diminta *"coba ubah ini"*. Setiap resep berisi:
**file mana yang dibuka → apa yang diubah → bagaimana mengeceknya.**

> 🔎 **Cara cepat cari lokasi:** buka file, tekan **Ctrl + F** (Mac: **Cmd + F**), lalu cari `📍` atau nama yang disebut di resep.

---

## 0️⃣ Persiapan (lakukan sebelum presentasi)

1. Buka folder proyek di **VS Code**.
2. Jalankan server lokal:
   - Windows: klik dua kali `perintah/jalankan-server.bat`
   - Mac/Linux: `sh perintah/jalankan-server.sh`
3. Browser terbuka di `http://localhost:8000`.
4. Setiap kali selesai mengubah file: **simpan (Ctrl + S) lalu refresh browser (F5)**.
   Kalau tampilannya belum berubah, pakai **Ctrl + Shift + R** (refresh paksa).

---

## 1️⃣ Ubah angka batas status sekolah

**Contoh permintaan:** *"Kalau batas Waspada diturunkan jadi 80, apa yang berubah?"*

📂 `pengaturan/ambang-batas.js`

```js
PA.SCHOOL_RULES = {
  waspada: { above: 100, hours: 1 },   // ← ganti 100 jadi 80
  hybrid:  { above: 150, hours: 3 },
  daring:  { above: 200, hours: 2 },
  ...
```

✅ **Cek:** buka tab **Sekolah**. Kartu "Aturan Status" sekarang tertulis `ISPU > 80`, dan status sekolah ikut dihitung ulang.
Halaman Udara dan simulasi juga ikut berubah, karena semuanya membaca angka dari file yang sama.

---

## 2️⃣ Ganti PIN kepala sekolah / passcode petugas

📂 `pengaturan/pengaturan.js`

```js
DEMO_PIN: "2026",            // ← PIN login Kepala Sekolah (tab Sekolah)
ADMIN_PASSCODE: "posko2026", // ← passcode update stok (tab Posko)
```

✅ **Cek:** tab Sekolah → **Masuk sebagai Kepala Sekolah/Dinas** → coba PIN baru.

---

## 3️⃣ Tambah kota baru

📂 `data/kota.js` — salin satu baris kota, lalu ubah isinya:

```js
{"id":"kota-baru","name":"Kota Baru","province":"Kalimantan Selatan","lat":-3.2,"lon":116.2,"tz":"Asia/Makassar","tzLabel":"WITA"},
```

- `id` → huruf kecil tanpa spasi (pakai tanda `-`), harus unik
- `lat` / `lon` → koordinat (bisa dicari di Google Maps: klik kanan pada peta → angka pertama = lat, kedua = lon)
- `tz` → `Asia/Jakarta` (WIB), `Asia/Makassar` (WITA), atau `Asia/Jayapura` (WIT)

✅ **Cek:** klik tombol **Cari** di strip kota, lalu ketik nama kotanya. Data udaranya langsung diambil otomatis.

**Bonus:** supaya kotanya muncul sebagai tombol cepat, tambahkan `id`-nya ke `PA.POPULAR_CITY_IDS` di file yang sama.

---

## 4️⃣ Tambah sekolah

📂 `data/sekolah.js`

```js
{"slug":"sdn-99-jambi","name":"SD Negeri 99 Jambi","cityId":"jambi","level":"SD"},
```

- `slug` → harus unik (dipakai untuk QR dan log keputusan)
- `cityId` → harus sama dengan `id` di `data/kota.js`
- `level` → `PAUD`, `SD`, `SMP`, `SMA`, atau `SLB` (PAUD & SLB otomatis dianggap kelompok rentan)

✅ **Cek:** tab Sekolah → pilih kota Jambi → cari *"99"*.

---

## 5️⃣ Ganti warna utama (oranye)

📂 `umum/css/warna.css` → cari `--orange-500`

```css
--orange-500: #f97316;   /* ← ganti, misalnya #8b5cf6 (ungu) */
```

✅ **Cek:** logo, tombol "+ Laporan", garis tab aktif, dan aksen lainnya ikut berubah warna.

Warna kategori ISPU (hijau/biru/kuning/merah/hitam) ada di `logika/ispu.js` → `ISPU_META`.

---

## 6️⃣ Ubah teks di layar

| Teks yang mau diubah | Buka file | Cari |
|---|---|---|
| Judul besar di kartu ISPU ("Udara Sehat", dst.) | `halaman/udara/udara.js` | `CAT_CONFIG` |
| Langkah "Yang harus kamu lakukan" | `halaman/udara/udara.js` | `LEVEL_ACTIONS` |
| Saran kesehatan per kategori | `logika/saran-dan-pengumuman.js` | `ADVICE_BASE` |
| Nomor kontak darurat | `halaman/posko/posko.js` | `EMERGENCY` |
| Tips "Langkah Mandiri" | `halaman/posko/posko.html` | `Langkah Mandiri` |
| Judul & teks halaman beranda | `index.html` | teks yang ingin diganti |
| Jenis stok APD | `data/fasilitas-kesehatan.js` | `STOCK_ITEMS` |

**Contoh:** menambah satu langkah di status Normal:

```js
NORMAL: { title: "Kondisi Aman", ..., steps: [
  "Kamu bisa beraktivitas normal di luar ruangan.",
  "Tetap minum air putih yang cukup.",
  "Pantau terus udara, kondisi bisa berubah sewaktu-waktu.",
  "Jangan lupa sarapan sebelum berangkat sekolah.",   // ← baris baru
] },
```

---

## 7️⃣ Tambah kartu baru di halaman Udara

Ini permintaan yang paling "berat", tapi polanya selalu sama: **wadah di HTML → fungsi gambar di JS → panggil fungsinya**.

**Langkah 1:** buat wadah. 📂 `halaman/udara/udara.html`, letakkan di kolom yang diinginkan:

```html
<!-- 17. Kartu baru -->
<section id="kartu-baru"></section>
```

**Langkah 2:** buat fungsi gambarnya. 📂 `halaman/udara/udara.js`, tulis di atas bagian `orkestrasi render`:

```js
/* ═════════════ 17. KARTU BARU ═════════════ */
function renderKartuBaru(air) {
  const el = $("#kartu-baru");
  if (!air) { el.innerHTML = ""; return; }
  el.innerHTML = `
    <div class="pa-card">
      <p class="pa-card-label">Info Tambahan</p>
      <p class="tx-2xl fw-black">PM10: ${air.pm10 ?? "—"} µg/m³</p>
    </div>`;
}
```

**Langkah 3:** panggil fungsinya. Masih di `udara.js`, cari `function renderAll()` lalu tambahkan:

```js
renderKartuBaru(air);
```

✅ **Cek:** refresh, dan kartu baru muncul dengan data PM10 asli.

> 🎨 Kelas CSS siap pakai: `pa-card` (kartu putih), `pa-card-label` (judul kecil abu-abu),
> `tx-sm` / `tx-2xl` (ukuran teks), `fw-bold` / `fw-black` (tebal), `tc-red-600` (warna teks), `bgc-amber-50` (warna latar).

---

## 8️⃣ Ubah seberapa sering data diperbarui

📂 `api/open-meteo-udara.js` (atau file lain di folder `api/`), cari `📍 refreshMs`:

```js
refreshMs: 10 * 60 * 1000,   // 10 menit → ganti 5 * 60 * 1000 untuk 5 menit
```

---

## 9️⃣ Matikan / nyalakan data satelit live

📂 `pengaturan/pengaturan.js`

```js
FIRMS_MAP_KEY: "",   // dikosongkan → tab Titik Api memakai data contoh (ada label "Data demo")
```

---

## 🎬 Trik demo tanpa mengubah kode (Console)

Tekan **F12** → tab **Console** → ketik perintahnya, lalu tekan Enter:

| Perintah | Hasilnya |
|---|---|
| `pyro.bantuan()` | menampilkan semua perintah |
| `pyro.paksaISPU(280)` | pura-pura udara sangat buruk: warna, animasi api, & status langsung berubah |
| `pyro.paksaISPU(30)` | pura-pura udara bersih |
| `pyro.segarkan()` | kembali ke data asli |
| `pyro.gantiKota("palangka-raya")` | pindah kota |
| `pyro.daftarKota("kalimantan")` | daftar id kota di Kalimantan |
| `pyro.hitungISPU(80)` | PM2.5 80 µg/m³ → ISPU berapa? |
| `pyro.cekStatus([120,160,170,180])` | status sekolah dari deret ISPU per jam |
| `pyro.modeRentan(true)` | nyalakan Mode Rentan |
| `pyro.dataUdara()` | tabel data udara kota aktif |
| `pyro.resetSemua()` | hapus semua data lokal (log, laporan, stok) |

---

## 🚀 Simpan & upload perubahan ke GitHub

```bash
sh perintah/upload-github.sh "ubah batas waspada jadi 80"
```

Windows: `perintah\upload-github.bat "ubah batas waspada jadi 80"`

Atau manual dengan git:

```bash
git add -A
git commit -m "ubah batas waspada jadi 80"
git push origin main
```

Situs online ikut berubah dalam **±1 menit**. Kalau tampilannya belum berubah, refresh dua kali,
karena aplikasi menyimpan salinan halaman supaya tetap bisa dibuka saat offline.

---

## 🆘 Kalau ada yang error

1. Tekan **F12** → tab **Console**. Tulisan merah menunjukkan **file dan nomor barisnya**.
2. Penyebab paling sering:
   - lupa tanda koma `,` di akhir baris data
   - tanda kutip `"` atau kurung `{ }` tidak berpasangan
   - `id` kota atau `slug` sekolah tidak sama persis
3. Belum yakin? Jalankan tes: `sh perintah/jalankan-tes.sh`. Kalau semua ✔, berarti rumusnya aman.
4. Mau batalkan semua perubahan yang belum di-upload: `git checkout -- .`
