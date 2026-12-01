/* ============================================================
 * PENGATURAN APLIKASI  📍 UBAH DI SINI
 * File paling sering diubah: kunci API, PIN demo, passcode, alamat situs.
 * Setelah mengubah: simpan → refresh browser (Ctrl+Shift+R).
 * ============================================================ */
window.PA = window.PA || {};

PA.SETTINGS = {
  // 📍 Kunci NASA FIRMS (titik api satelit LIVE). Kosong "" = pakai data contoh.
  //    Daftar gratis: https://firms.modaps.eosdis.nasa.gov/api/map_key/
  FIRMS_MAP_KEY: "6e5b3aa89a75ed2b99a61aeec7a6cffb",

  // 📍 Supabase (opsional) untuk menyimpan laporan & stok ke database.
  //    Kosong = mode demo (tersimpan di browser saja).
  SUPABASE_URL: "",
  SUPABASE_ANON_KEY: "",

  // 📍 PIN masuk sebagai Kepala Sekolah/Dinas (tab Sekolah)
  DEMO_PIN: "2026",

  // 📍 Passcode petugas untuk update stok APD (tab Posko)
  ADMIN_PASSCODE: "posko2026",

  // 📍 Alamat situs (tanpa https://) — dicetak di kartu bagikan & QR
  PUBLIC_URL: "muhammadkiro516-netizen.github.io/PyroAlert-Karhutla26-HTML",
};
