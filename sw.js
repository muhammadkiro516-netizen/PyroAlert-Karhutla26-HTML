// PyroAlert Karhutla '26 — Service Worker (PWA: bisa di-install & tetap terbuka saat offline)
// Harus berada di folder utama agar berlaku untuk semua halaman.
// Cache-first untuk aset aplikasi; network-first untuk data API (fallback ke cache).
const CACHE = "pyroalert-static-v3"; // 📍 naikkan angka versi bila mengubah file agar pengguna dapat versi baru
const PRECACHE = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "halaman/posko/posko.html",
  "halaman/sekolah/sekolah.html",
  "halaman/status-sekolah/status-sekolah.html",
  "halaman/tentang/tentang.html",
  "halaman/titik-api/titik-api.html",
  "halaman/udara/udara.html",
  "halaman/beranda/beranda.css",
  "halaman/posko/posko.css",
  "halaman/sekolah/sekolah.css",
  "halaman/status-sekolah/status-sekolah.css",
  "halaman/tentang/tentang.css",
  "halaman/titik-api/titik-api.css",
  "halaman/udara/udara.css",
  "halaman/beranda/beranda.js",
  "halaman/posko/posko.js",
  "halaman/sekolah/sekolah.js",
  "halaman/status-sekolah/status-sekolah.js",
  "halaman/tentang/tentang.js",
  "halaman/titik-api/titik-api.js",
  "halaman/udara/kartu-bagikan.js",
  "halaman/udara/udara.js",
  "umum/css/dasar.css",
  "umum/css/komponen.css",
  "umum/css/navigasi.css",
  "umum/css/warna.css",
  "umum/js/ikon.js",
  "umum/js/komponen.js",
  "umum/js/navigasi.js",
  "umum/js/perintah-konsol.js",
  "api/koneksi-dan-cache.js",
  "api/nasa-firms-titik-api.js",
  "api/open-meteo-cuaca.js",
  "api/open-meteo-riwayat.js",
  "api/open-meteo-udara.js",
  "api/openstreetmap-fasilitas.js",
  "api/supabase-laporan-stok.js",
  "logika/bukti-foto.js",
  "logika/hash-sha256.js",
  "logika/ispu.js",
  "logika/jarak-dan-arah.js",
  "logika/kota-dan-waktu.js",
  "logika/log-audit.js",
  "logika/saran-dan-pengumuman.js",
  "logika/simulasi-asap.js",
  "logika/status-sekolah.js",
  "logika/titik-api.js",
  "data/contoh-titik-api.js",
  "data/fasilitas-kesehatan.js",
  "data/kota.js",
  "data/sekolah.js",
  "pengaturan/ambang-batas.js",
  "pengaturan/pengaturan.js",
  "gambar/ikon-aplikasi.svg",
  "gambar/logo-bmkg.webp",
  "gambar/logo-nasa.png",
];
const API_HOSTS = ["air-quality-api.open-meteo.com", "api.open-meteo.com", "overpass-api.de", "maps.mail.ru", "overpass.kumi.systems", "firms.modaps.eosdis.nasa.gov"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  // Data API: network-first (timeout 10 dtk), fallback cache.
  if (API_HOSTS.includes(url.hostname)) {
    e.respondWith(
      Promise.race([
        fetch(e.request).then((res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); } return res; }),
        new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), 10000)),
      ]).catch(() => caches.match(e.request).then((r) => r || Response.error()))
    );
    return;
  }
  // Aset (lokal & CDN): stale-while-revalidate.
  e.respondWith(
    caches.match(e.request, { ignoreSearch: url.origin === location.origin }).then((cached) => {
      const net = fetch(e.request).then((res) => {
        if (res.ok && res.type !== "opaqueredirect") { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
        return res;
      }).catch(() => cached);
      return cached || net;
    })
  );
});
