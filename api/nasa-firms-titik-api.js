/* ============================================================
 * API — NASA FIRMS (titik api satelit VIIRS)
 * Sumber: https://firms.modaps.eosdis.nasa.gov (butuh FIRMS_MAP_KEY di pengaturan/pengaturan.js).
 * Alur: ambil CSV 3 satelit → klaster → ambil angin (Open-Meteo) → simulasi asap → ranking ancaman.
 * Tanpa kunci / gagal → otomatis pakai data/contoh-titik-api.js.
 * ============================================================ */
(function (PA) {
  "use strict";
  const { fetchJson, fetchText, chunk, toArray, BATCH } = PA.http;
  const { Resource, store } = PA;

  /* ───────── TITIK API (pengganti /api/hotspots) ───────── */
  function parseCsv(text) {
    const lines = text.trim().split(/\r?\n/);
    if (lines.length < 2) return [];
    const head = lines[0].split(",").map((h) => h.trim());
    return lines.slice(1).filter(Boolean).map((line) => {
      const cells = line.split(",");
      const row = {};
      head.forEach((h, i) => { row[h] = (cells[i] || "").trim(); });
      return row;
    });
  }

  async function fetchFirms(key) {
    const [w, s, e, n] = PA.INDONESIA_BBOX;
    const results = await Promise.allSettled(PA.FIRMS_SOURCES.map(async (source) => {
      const text = await fetchText(`https://firms.modaps.eosdis.nasa.gov/api/area/csv/${key}/${source}/${w},${s},${e},${n}/2`, 25000);
      return parseCsv(text).map((r) => PA.normalizeRow(r, source)).filter(Boolean);
    }));
    const ok = results.filter((r) => r.status === "fulfilled");
    if (!ok.length) throw new Error("FIRMS tidak dapat diakses");
    return { hotspots: ok.flatMap((r) => r.value), sourcesOk: PA.FIRMS_SOURCES.filter((_, i) => results[i].status === "fulfilled") };
  }

  function sampleHotspots() {
    const today = new Date().toISOString().slice(0, 10);
    return PA.SAMPLE_HOTSPOTS.map((r) => PA.normalizeRow(Object.assign({}, r, { acq_date: today }), r.satellite || "SAMPLE")).filter(Boolean);
  }

  async function fetchWindAt(points) {
    if (!points.length) return [];
    const startHour = new Date().getUTCHours(); // mulai dari jam sekarang (UTC)
    const results = await Promise.all(chunk(points, BATCH).map(async (cs) => {
      const url = "https://api.open-meteo.com/v1/forecast" +
        `?latitude=${cs.map((p) => p.lat.toFixed(4)).join(",")}&longitude=${cs.map((p) => p.lon.toFixed(4)).join(",")}` +
        "&hourly=wind_speed_10m,wind_direction_10m&forecast_days=2&timezone=UTC&wind_speed_unit=kmh";
      return toArray(await fetchJson(url));
    }));
    return results.flat().map((b) => b.hourly.time.map((_, i) => ({
      windFromDeg: b.hourly.wind_direction_10m[i] ?? 0, windKmh: b.hourly.wind_speed_10m[i] ?? 0,
    })).slice(startHour));
  }

  function nearestCity(lat, lon) {
    const r = PA.nearest({ lat, lon }, PA.CITIES);
    return { city: r.item, km: r.km };
  }

  async function buildHotspotPayload() {
    const key = (PA.SETTINGS.FIRMS_MAP_KEY || "").trim();
    let hotspots, sourcesOk, demo = false, source = "FIRMS VIIRS NRT";
    if (key) {
      try {
        const r = await fetchFirms(key);
        hotspots = r.hotspots; sourcesOk = r.sourcesOk;
      } catch (e) {
        hotspots = sampleHotspots(); sourcesOk = ["SAMPLE"]; demo = true;
        source = "FIRMS (Contoh — data live gagal diambil)";
      }
    } else {
      hotspots = sampleHotspots(); sourcesOk = ["SAMPLE"]; demo = true;
      source = "FIRMS (Contoh, bukan live)";
    }
    const clusters = PA.clusterHotspots(hotspots);
    const top = clusters.slice(0, PA.HOTSPOT.driftTopClusters);
    let wind = [];
    try { wind = await fetchWindAt(top.map((c) => ({ lat: c.lat, lon: c.lon }))); } catch (e) { /* angin opsional */ }
    const rich = top.map((c, i) => {
      const { city, km } = nearestCity(c.lat, c.lon);
      const region = PA.REGIONS.find((r) => PA.inBbox({ lat: c.lat, lon: c.lon }, r.bbox));
      const w = wind[i] || [];
      const drift = w.length ? PA.simulateDrift({ lat: c.lat, lon: c.lon }, w, PA.CITIES) : [];
      return Object.assign({}, c, { nearestCityId: city.id, nearestKm: Math.round(km), regionId: region ? region.id : null, drift, windNow: w[0] });
    });
    const threatMap = new Map();
    for (const c of rich) {
      for (const d of c.drift) {
        const prev = threatMap.get(d.cityId);
        if (!prev) threatMap.set(d.cityId, { clusters: 1, earliestEtaHours: d.etaHours });
        else {
          prev.clusters++;
          if (prev.earliestEtaHours === null || d.etaHours < prev.earliestEtaHours) prev.earliestEtaHours = d.etaHours;
        }
      }
    }
    const threat = [...threatMap.entries()].map(([cityId, v]) => Object.assign({ cityId }, v))
      .sort((a, b) => (a.earliestEtaHours ?? 999) - (b.earliestEtaHours ?? 999));
    const latestUtc = hotspots.map((h) => h.acqUtc).sort().slice(-1)[0] || null;
    return { payload: { clusters: rich, threat, latestUtc, sourcesOk, totalClusters: clusters.length, totalDetections: hotspots.length }, demo, source };
  }

  PA.hotspots = new Resource({
    // 📍 refreshMs = interval auto-refresh (milidetik)
    key: `eduair-hotspots-cache-v2-${(PA.SETTINGS.FIRMS_MAP_KEY || "").trim() ? "live" : "demo"}`, ttlSec: PA.CACHE_SECONDS.hotspots, refreshMs: 15 * 60 * 1000,
    fetchRaw: buildHotspotPayload,
    derive: (raw, at, stale) => ({ data: raw.payload, source: raw.source, fetchedAt: new Date(at).toISOString(), stale, demo: raw.demo }),
  });
})(window.PA = window.PA || {});
