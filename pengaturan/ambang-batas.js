/* ============================================================
 * AMBANG BATAS & ATURAN  📍 UBAH DI SINI
 * Semua angka keputusan ada di sini (Permen LHK P.14/2020).
 * Contoh live coding: ubah SCHOOL_RULES.waspada.above dari 100 ke 80,
 * lalu refresh → status sekolah & tab Sekolah langsung ikut berubah.
 * ============================================================ */
window.PA = window.PA || {};

/* Konversi PM2.5 (µg/m³) → ISPU. cLo–cHi = rentang PM2.5, iLo–iHi = rentang ISPU. */
PA.ISPU_PM25_BREAKPOINTS = [
  {"cLo":0,"cHi":15.5,"iLo":0,"iHi":50,"category":"BAIK"},
  {"cLo":15.6,"cHi":55.4,"iLo":51,"iHi":100,"category":"SEDANG"},
  {"cLo":55.5,"cHi":150.4,"iLo":101,"iHi":200,"category":"TIDAK_SEHAT"},
  {"cLo":150.5,"cHi":250.4,"iLo":201,"iHi":300,"category":"SANGAT_TIDAK_SEHAT"},
  {"cLo":250.5,"cHi":500,"iLo":301,"iHi":500,"category":"BERBAHAYA"}
];

/* 📍 Aturan status sekolah: "above" = ambang ISPU, "hours" = berapa jam berturut-turut. */
PA.SCHOOL_RULES = {
  waspada: { above: 100, hours: 1 },     // Waspada: ISPU > 100 selama 1 jam
  hybrid: { above: 150, hours: 3 },      // Hybrid: ISPU > 150 selama 3 jam
  daring: { above: 200, hours: 2 },      // Daring Darurat: ISPU > 200 selama 2 jam
  hysteresisHours: 3,                    // turun level setelah 3 jam di bawah ambang
  vulnerableOffset: 50,                  // Mode Rentan / PAUD / SLB: semua ambang −50
  schoolHours: { start: 6, end: 13 },    // jam sekolah untuk "Rekomendasi Besok"
  tomorrowPublishHour: 18,               // rekomendasi besok tampil mulai pukul 18.00
};

/* Simulasi arah asap (model sederhana, bukan model dispersi). */
PA.DRIFT = {"maxHours":24,"baseHalfWidthKm":10,"spreadPerKm":0.25,"minWindKmh":2,"coneFallbackDeg":45,"coneFallbackMaxKm":300};

/* Titik api: ukuran grid klaster (~2,2 km) & jumlah klaster yang dihitung arah asapnya. */
PA.HOTSPOT = {"clusterCellDeg":0.02,"driftTopClusters":40};

/* Verifikasi foto laporan: umur maks (jam), toleransi jam (menit), radius (km). */
PA.EVIDENCE = {"maxAgeHours":24,"futureSkewMinutes":10,"radiusKm":50};

/* 📍 Umur cache data (detik) sebelum diambil ulang dari API. */
PA.CACHE_SECONDS = {"air":600,"weather":600,"hotspots":900,"facilities":86400};
