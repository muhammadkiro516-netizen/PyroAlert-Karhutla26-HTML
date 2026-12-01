/* ============================================================
 * API — OPEN-METEO AIR QUALITY (PM2.5 → ISPU)
 * Sumber: https://air-quality-api.open-meteo.com (model Copernicus CAMS, gratis, tanpa kunci).
 * Hasil: PA.air → ISPU sekarang, rata-rata 24 jam, per jam 48 jam, status sekolah, prakiraan besok.
 * 📍 Auto-refresh tiap 10 menit (refreshMs).
 * ============================================================ */
(function (PA) {
  "use strict";
  const { fetchJson, fetchText, chunk, toArray, BATCH } = PA.http;
  const { Resource, store } = PA;

  /* ───────── UDARA (pengganti /api/air) ───────── */
  async function fetchAirAll() {
    const results = await Promise.all(chunk(PA.CITIES, BATCH).map(async (cs) => {
      const url = "https://air-quality-api.open-meteo.com/v1/air-quality" +
        `?latitude=${cs.map((c) => c.lat).join(",")}&longitude=${cs.map((c) => c.lon).join(",")}` +
        "&current=pm2_5,pm10,us_aqi&hourly=pm2_5,pm10,us_aqi&past_days=1&forecast_days=2&timezone=auto";
      const raw = await fetchJson(url);
      return toArray(raw).map((b) => ({
        current: b.current ? { pm2_5: b.current.pm2_5 ?? null, pm10: b.current.pm10 ?? null, us_aqi: b.current.us_aqi ?? null } : undefined,
        hourly: { time: b.hourly.time, pm2_5: b.hourly.pm2_5, pm10: b.hourly.pm10 || [], us_aqi: b.hourly.us_aqi || [] },
        timezone: b.timezone,
      }));
    }));
    const blocks = results.flat();
    if (!blocks.length || !blocks[0].hourly || !Array.isArray(blocks[0].hourly.time)) throw new Error("Format Open-Meteo tidak dikenali");
    return blocks;
  }

  function fallbackCity(city) {
    return {
      cityId: city.id, tzLabel: city.tzLabel, updatedLocal: "-", pm25: null, pm10: null, usAqi: null,
      ispuNow: null, ispu24h: null, hourly: [],
      status: PA.statusOf(0, "Tidak ada data."), statusVulnerable: PA.statusOf(0, "Tidak ada data."), tomorrow: null,
    };
  }

  function deriveAir(blocks, at, stale) {
    const now = new Date();
    const cities = PA.CITIES.map((city, i) => {
      const block = blocks[i];
      if (!block) return fallbackCity(city);
      const tz = block.timezone || city.tz;
      const nowLocal = PA.localIso(now, tz).slice(0, 16);
      const times = block.hourly.time;
      const pm25Arr = block.hourly.pm2_5;
      const pm10Arr = block.hourly.pm10 || [];
      const usAqiArr = block.hourly.us_aqi || [];
      const points = times.map((t, idx) => ({ time: t, value: pm25Arr[idx] ?? null }));
      const ispuSeries = PA.toIspuSeries(points);
      const hourly = times.map((t, idx) => ({
        time: t, pm25: pm25Arr[idx] ?? null, ispu: ispuSeries[idx] ? ispuSeries[idx].value : null,
        usAqi: usAqiArr[idx] ?? null, forecast: t > nowLocal,
      }));
      const observed = ispuSeries.filter((_, idx) => !hourly[idx].forecast).map((p) => p.value);
      const status = PA.evaluateSchoolStatus(observed);
      const statusVulnerable = PA.evaluateSchoolStatus(observed, true);

      const tomorrowD = new Date(now.getTime() + 24 * 3600 * 1000);
      const tomorrowDate = PA.localIso(tomorrowD, tz).slice(0, 10);
      const tf = PA.forecastSchoolDay(points.filter((p) => p.time.startsWith(tomorrowDate)), tomorrowDate);

      // PM2.5 "sekarang": nilai current, atau jam terakhir yang terukur.
      const lastObs = [...hourly].reverse().find((h) => !h.forecast && h.pm25 != null);
      const pm25Now = (block.current && block.current.pm2_5 != null) ? block.current.pm2_5 : (lastObs ? lastObs.pm25 : null);
      const updatedLocal = new Intl.DateTimeFormat("id-ID", { timeZone: tz, hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(at)) + " " + city.tzLabel;
      return {
        cityId: city.id, tzLabel: city.tzLabel, updatedLocal,
        pm25: pm25Now,
        pm10: (block.current && block.current.pm10 != null) ? block.current.pm10 : (pm10Arr[pm10Arr.length - 1] ?? null),
        usAqi: block.current ? block.current.us_aqi : null,
        ispuNow: PA.pm25ToIspu(pm25Now),
        ispu24h: PA.ispu24h(points.filter((_, idx) => !hourly[idx].forecast)),
        hourly, status, statusVulnerable,
        tomorrow: tf ? { date: tomorrowDate, status: tf.status, peakIspu: tf.peakIspu, window: tf.window } : null,
      };
    });
    return { data: cities, source: "Open-Meteo (CAMS)", fetchedAt: new Date(at).toISOString(), stale };
  }

  PA.air = new Resource({
    // 📍 refreshMs = interval auto-refresh (milidetik)
    key: "eduair-air-cache-v2", ttlSec: PA.CACHE_SECONDS.air, refreshMs: 10 * 60 * 1000,
    fetchRaw: fetchAirAll, derive: deriveAir, rederiveEachMinute: true,
  });
})(window.PA = window.PA || {});
