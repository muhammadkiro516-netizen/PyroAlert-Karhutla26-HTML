/* ============================================================
 * API — OPEN-METEO FORECAST (suhu, kelembaban, angin)
 * Sumber: https://api.open-meteo.com (gratis, tanpa kunci).
 * Hasil: PA.weather → dipakai kompas angin, metric pills, kartu tindakan.
 * ============================================================ */
(function (PA) {
  "use strict";
  const { fetchJson, fetchText, chunk, toArray, BATCH } = PA.http;
  const { Resource, store } = PA;

  /* ───────── CUACA (pengganti /api/weather) ───────── */
  async function fetchWeatherAll() {
    const results = await Promise.all(chunk(PA.CITIES, BATCH).map(async (cs) => {
      const url = "https://api.open-meteo.com/v1/forecast" +
        `?latitude=${cs.map((c) => c.lat).join(",")}&longitude=${cs.map((c) => c.lon).join(",")}` +
        "&current=temperature_2m,relative_humidity_2m,wind_speed_10m,wind_direction_10m" +
        "&hourly=wind_speed_10m,wind_direction_10m&wind_speed_unit=kmh&past_days=1&forecast_days=2&timezone=auto";
      return toArray(await fetchJson(url));
    }));
    return results.flat().map((b) => ({ current: b.current, hourly: b.hourly, timezone: b.timezone }));
  }

  function deriveWeather(blocks, at, stale) {
    const now = new Date();
    const data = PA.CITIES.map((city, i) => {
      const block = blocks[i];
      if (!block) return { cityId: city.id, temp: null, rh: null, windKmh: null, windFromDeg: null, hourlyWind: [] };
      const cur = block.current || {};
      const nowLocal = PA.localIso(now, block.timezone || city.tz).slice(0, 16);
      const all = block.hourly.time.map((t, idx) => ({
        time: t, windKmh: block.hourly.wind_speed_10m[idx] ?? 0, windFromDeg: block.hourly.wind_direction_10m[idx] ?? 0,
      }));
      // Sparkline "24 jam terakhir": jam-jam yang sudah lewat (perbaikan: dulu memakai 24 jam terakhir dari prakiraan).
      const past = all.filter((h) => h.time <= nowLocal);
      return {
        cityId: city.id,
        temp: cur.temperature_2m ?? null, rh: cur.relative_humidity_2m ?? null,
        windKmh: cur.wind_speed_10m ?? null, windFromDeg: cur.wind_direction_10m ?? null,
        hourlyWind: past.length >= 2 ? past : all,
      };
    });
    return { data, source: "Open-Meteo", fetchedAt: new Date(at).toISOString(), stale };
  }

  PA.weather = new Resource({
    // 📍 refreshMs = interval auto-refresh (milidetik)
    key: "eduair-weather-cache-v2", ttlSec: PA.CACHE_SECONDS.weather, refreshMs: 10 * 60 * 1000,
    fetchRaw: fetchWeatherAll, derive: deriveWeather, rederiveEachMinute: true,
  });
})(window.PA = window.PA || {});
