/* ============================================================
 * LOGIKA — KONVERSI PM2.5 → ISPU
 * Rumus resmi Permen LHK P.14/2020 (interpolasi linear antar breakpoint).
 * Angka breakpoint ada di pengaturan/ambang-batas.js.
 * ============================================================ */
(function (PA) {
  "use strict";

  /* ───────────────────────── ISPU ───────────────────────── */
  // Warna resmi ISPU (P.14/2020): hijau, biru, kuning, merah, hitam.
  const ISPU_META = {
    BAIK: { label: "Baik", color: "#16A34A" },
    SEDANG: { label: "Sedang", color: "#2563EB" },
    TIDAK_SEHAT: { label: "Tidak Sehat", color: "#EAB308" },
    SANGAT_TIDAK_SEHAT: { label: "Sangat Tidak Sehat", color: "#DC2626" },
    BERBAHAYA: { label: "Berbahaya", color: "#111827" },
  };

  function buildIspu(value, category, capped) {
    return { value, category, capped, label: ISPU_META[category].label, color: ISPU_META[category].color };
  }

  /** PM2.5 (µg/m³) -> ISPU via interpolasi linear. null bila input tidak valid. */
  function pm25ToIspu(pm25) {
    if (pm25 == null || !Number.isFinite(pm25) || pm25 < 0) return null;
    const BP = PA.ISPU_PM25_BREAKPOINTS;
    const c = Math.round(pm25 * 10) / 10; // breakpoint berada di grid 0,1
    const top = BP[BP.length - 1];
    if (c > top.cHi) return buildIspu(top.iHi, top.category, true);
    const bp = BP.find((b) => c <= b.cHi) || top;
    const raw = ((bp.iHi - bp.iLo) / (bp.cHi - bp.cLo)) * (c - bp.cLo) + bp.iLo;
    const value = Math.min(bp.iHi, Math.max(bp.iLo, Math.round(raw)));
    return buildIspu(value, bp.category, false);
  }

  /** Kategori dari nilai ISPU yang sudah dihitung (slider simulasi). */
  function ispuCategory(value) {
    if (value <= 50) return "BAIK";
    if (value <= 100) return "SEDANG";
    if (value <= 200) return "TIDAK_SEHAT";
    if (value <= 300) return "SANGAT_TIDAK_SEHAT";
    return "BERBAHAYA";
  }

  /** Rata-rata bergulir; null bila nilai valid < minValid dalam jendela. */
  function rollingMean(values, window = 24, minValid = 18) {
    return values.map((_, i) => {
      const slice = values.slice(Math.max(0, i - window + 1), i + 1).filter((v) => v != null);
      return slice.length >= Math.min(minValid, window) ? slice.reduce((a, b) => a + b, 0) / slice.length : null;
    });
  }

  function toIspuSeries(points) {
    return points.map((p) => {
      const r = pm25ToIspu(p.value);
      return { time: p.time, value: r ? r.value : null };
    });
  }

  /** ISPU resmi-pembanding dari rata-rata 24 jam PM2.5 (nilai terakhir). */
  function ispu24h(points) {
    const means = rollingMean(points.map((p) => p.value));
    const last = means.length ? means[means.length - 1] : null;
    return pm25ToIspu(last == null ? null : last);
  }

  Object.assign(PA, { ISPU_META, pm25ToIspu, ispuCategory, rollingMean, toIspuSeries, ispu24h });
})(window.PA = window.PA || {});
