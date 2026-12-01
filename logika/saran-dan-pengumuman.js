/* ============================================================
 * LOGIKA — SARAN KESEHATAN & TEKS PENGUMUMAN
 * 📍 Ubah teks saran per kategori ISPU di ADVICE_BASE.
 * ============================================================ */
(function (PA) {
  "use strict";
  const { ISPU_META } = PA;

  /* ───────────────────── saran & pengumuman ───────────────────── */
  const ADVICE_BASE = {
    BAIK: { school: "Sekolah tatap muka seperti biasa.", outdoor: "Aman beraktivitas di luar.", mask: "Masker tidak wajib." },
    SEDANG: { school: "Sekolah tatap muka seperti biasa.", outdoor: "Kelompok sensitif kurangi aktivitas berat di luar.", mask: "Masker untuk kelompok sensitif." },
    TIDAK_SEHAT: { school: "Batasi olahraga & upacara luar ruang.", outdoor: "Kurangi aktivitas luar, tutup jendela.", mask: "Pakai masker; N95/KN95 bila lama di luar." },
    SANGAT_TIDAK_SEHAT: { school: "Disarankan pembelajaran daring/hybrid.", outdoor: "Hindari aktivitas luar ruang.", mask: "Wajib N95/KN95 di luar ruangan." },
    BERBAHAYA: { school: "Sekolah daring. Tetap di dalam ruangan.", outdoor: "Jangan keluar kecuali darurat.", mask: "Wajib N95/KN95; cari ruang udara bersih." },
  };

  function adviceFor(category, vulnerable = false) {
    const b = ADVICE_BASE[category];
    const extra = vulnerable && category !== "BAIK" ? " Kelompok rentan: lebih waspada, siapkan obat/inhaler." : "";
    return Object.assign({ headline: `${ISPU_META[category].label}. ${b.school}${extra}` }, b);
  }

  /** Teks pengumuman resmi (salin / WhatsApp / cetak). */
  function buildAnnouncement(p) {
    return [
      `PENGUMUMAN ${p.school.toUpperCase()}`,
      `Berdasarkan pemantauan kualitas udara ${p.city} pada ${p.dateLabel} pukul ${p.timeLabel}, ISPU (PM2.5) tercatat ${p.ispu}.`,
      `Status kegiatan belajar: ${p.status.label.toUpperCase()}.`,
      `Dasar: ${p.status.reason}`,
      "Orang tua dimohon memastikan anak memakai masker yang layak dan membatasi aktivitas luar ruang.",
      "Sumber data: Open-Meteo (model CAMS) & NASA FIRMS, diolah PyroAlert Karhutla '26. Bukan pengganti informasi resmi BMKG/BNPB.",
    ].join("\n");
  }

  const waShareUrl = (text) => `https://wa.me/?text=${encodeURIComponent(text)}`;

  Object.assign(PA, { adviceFor, buildAnnouncement, waShareUrl });
})(window.PA = window.PA || {});
