/* ============================================================
 * LOGIKA — VERIFIKASI FOTO LAPORAN (EXIF)
 * Cek waktu & lokasi GPS di dalam foto → TERVERIFIKASI / SEBAGIAN / TIDAK_SESUAI.
 * Batas umur & radius: pengaturan/ambang-batas.js → PA.EVIDENCE.
 * ============================================================ */
(function (PA) {
  "use strict";
  const { haversineKm, sha256Hex } = PA;

  /* ───────────────────── bukti foto (EXIF) ───────────────────── */
  function classifyEvidence(meta, city, now, cfg = PA.EVIDENCE) {
    const reasons = [];
    const hasTime = meta.takenAt instanceof Date && !Number.isNaN(meta.takenAt.getTime());
    const hasGps = !!meta.gps && Number.isFinite(meta.gps.lat) && Number.isFinite(meta.gps.lon) && !(meta.gps.lat === 0 && meta.gps.lon === 0);
    if (!hasTime && !hasGps) {
      return { status: "BELUM_TERVERIFIKASI", reasons: ["Foto tidak memuat waktu maupun lokasi (EXIF). Ambil foto langsung dengan kamera dan aktifkan lokasi."] };
    }
    let failed = false;
    let ageHours;
    let distanceKm;
    if (hasTime) {
      ageHours = Math.round(((now.getTime() - meta.takenAt.getTime()) / 36e5) * 10) / 10;
      if (ageHours < -cfg.futureSkewMinutes / 60) { failed = true; reasons.push("Waktu foto berada di masa depan; jam perangkat mungkin salah."); }
      else if (ageHours > cfg.maxAgeHours) { failed = true; reasons.push(`Foto berumur ${ageHours} jam (> ${cfg.maxAgeHours} jam).`); }
      else reasons.push(`Foto diambil ${Math.max(0, ageHours)} jam lalu.`);
    } else reasons.push("Waktu pengambilan tidak ada.");
    if (hasGps) {
      distanceKm = Math.round(haversineKm(meta.gps, city));
      if (distanceKm > cfg.radiusKm) { failed = true; reasons.push(`Lokasi foto ${distanceKm} km dari kota yang dipilih (> ${cfg.radiusKm} km).`); }
      else reasons.push(`Lokasi foto ${distanceKm} km dari kota yang dipilih.`);
    } else reasons.push("Koordinat GPS tidak ada.");
    const status = failed ? "TIDAK_SESUAI" : hasTime && hasGps ? "TERVERIFIKASI" : "SEBAGIAN";
    return { status, reasons, ageHours, distanceKm };
  }

  /** Baca EXIF dari File (butuh library exifr di halaman), klasifikasi, dan hash. */
  async function analyzeFile(file, cityCenter) {
    if (file.size > 15 * 1024 * 1024) {
      return { meta: {}, result: { status: "TIDAK_SESUAI", reasons: ["File terlalu besar (maks 15 MB)."] }, hash: "" };
    }
    let meta = {};
    try {
      if (window.exifr) {
        const parsed = await window.exifr.parse(file, { pick: ["DateTimeOriginal", "latitude", "longitude"] });
        if (parsed) {
          meta = {
            takenAt: parsed.DateTimeOriginal instanceof Date ? parsed.DateTimeOriginal : undefined,
            gps: parsed.latitude != null && parsed.longitude != null ? { lat: parsed.latitude, lon: parsed.longitude } : undefined,
          };
        }
      }
    } catch (e) { /* EXIF gagal dibaca — meta kosong */ }
    const buf = await file.arrayBuffer();
    const hash = await sha256Hex(new Uint8Array(buf));
    const result = classifyEvidence(meta, cityCenter, new Date());
    return { meta, result, hash };
  }

  function buildReportId(hash, date) {
    const dateStr = date.toISOString().slice(0, 10).replace(/-/g, "");
    return `LPR-${dateStr}-${hash.slice(0, 4).toUpperCase()}`;
  }

  Object.assign(PA, { classifyEvidence, analyzeFile, buildReportId, EVIDENCE_DISCLAIMER: "Metadata foto dapat dipalsukan. Status ini adalah indikator awal; verifikasi akhir dilakukan petugas." });
})(window.PA = window.PA || {});
