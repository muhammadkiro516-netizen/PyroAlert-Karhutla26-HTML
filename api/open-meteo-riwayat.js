/* ============================================================
 * API — OPEN-METEO RIWAYAT 3 BULAN (rekap bulanan)
 * Sumber: air-quality-api.open-meteo.com dengan start_date/end_date.
 * Hasil: PA.monthly(kota) → rata-rata & maksimum ISPU per bulan.
 * ============================================================ */
(function (PA) {
  "use strict";
  const { fetchJson, fetchText, chunk, toArray, BATCH } = PA.http;
  const { Resource, store } = PA;

  /* ───────── REKAP BULANAN (pengganti /api/monthly) ───────── */
  const MONTHS_ID = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  const monthly = {};
  PA.monthly = function (cityId) {
    if (monthly[cityId]) return monthly[cityId];
    const city = PA.getCity(cityId);
    monthly[cityId] = new Resource({
      // 📍 refreshMs = interval auto-refresh (milidetik)
      key: `eduair-monthly-${cityId}`, ttlSec: 3600, refreshMs: 0,
      fetchRaw: async () => {
        const now = new Date();
        const endDate = now.toISOString().slice(0, 10);
        const start = new Date(now); start.setDate(start.getDate() - 3 * 31 - 1);
        const url = "https://air-quality-api.open-meteo.com/v1/air-quality" +
          `?latitude=${city.lat}&longitude=${city.lon}&hourly=pm2_5&start_date=${start.toISOString().slice(0, 10)}&end_date=${endDate}&timezone=auto`;
        const raw = await fetchJson(url, {}, 15000);
        const times = (raw.hourly && raw.hourly.time) || [];
        const vals = (raw.hourly && raw.hourly.pm2_5) || [];
        const buckets = new Map();
        times.forEach((t, i) => {
          const v = vals[i];
          if (v == null || v < 0) return;
          const ym = t.slice(0, 7);
          if (!buckets.has(ym)) buckets.set(ym, { sum: 0, count: 0, max: 0, days: new Set(), a100: 0, a200: 0 });
          const b = buckets.get(ym);
          b.sum += v; b.count++; if (v > b.max) b.max = v; b.days.add(t.slice(0, 10));
          const iv = (PA.pm25ToIspu(v) || { value: 0 }).value;
          if (iv > 100) b.a100++; if (iv > 200) b.a200++;
        });
        return [...buckets.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([ym, b]) => {
          const avgPm25 = b.count ? Math.round((b.sum / b.count) * 10) / 10 : 0;
          const maxPm25 = Math.round(b.max * 10) / 10;
          const [y, m] = ym.split("-");
          return {
            month: ym, label: `${MONTHS_ID[parseInt(m, 10) - 1]} ${y}`, avgPm25,
            avgIspu: (PA.pm25ToIspu(avgPm25) || { value: 0 }).value, maxPm25, maxIspu: (PA.pm25ToIspu(maxPm25) || { value: 0 }).value,
            days: b.days.size, hoursAbove100: b.a100, hoursAbove200: b.a200,
          };
        });
      },
      derive: (raw, at, stale) => ({ data: raw, source: "Open-Meteo CAMS historical", fetchedAt: new Date(at).toISOString(), stale }),
    });
    return monthly[cityId];
  };
})(window.PA = window.PA || {});
