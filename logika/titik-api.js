/* ============================================================
 * LOGIKA — OLAH DATA TITIK API (NASA FIRMS)
 * Baca baris CSV FIRMS, gabungkan deteksi ganda jadi klaster (~2,2 km),
 * serta filter & urutkan daftar klaster di tab Titik Api.
 * ============================================================ */
(function (PA) {
  "use strict";

  /* ───────────────────── titik api ───────────────────── */
  const CONF_RANK = { RENDAH: 0, SEDANG: 1, TINGGI: 2 };

  /** VIIRS memakai l/n/h; MODIS memakai 0–100. */
  function parseConfidence(raw) {
    if (raw == null || raw === "") return null;
    const s = String(raw).trim().toLowerCase();
    if (s === "l" || s === "low") return "RENDAH";
    if (s === "n" || s === "nominal") return "SEDANG";
    if (s === "h" || s === "high") return "TINGGI";
    const n = Number(s);
    if (!Number.isFinite(n)) return null;
    return n < 30 ? "RENDAH" : n < 80 ? "SEDANG" : "TINGGI";
  }

  /** acq_date "2026-10-21" + acq_time "547" | "0547" (UTC HHMM) -> ISO UTC. */
  function acqToUtcIso(date, time) {
    const t = String(time).padStart(4, "0");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{4}$/.test(t)) return null;
    return `${date}T${t.slice(0, 2)}:${t.slice(2)}:00Z`;
  }

  function normalizeRow(row, satellite) {
    const lat = Number(row.latitude);
    const lon = Number(row.longitude);
    const frp = Number(row.frp);
    const confidence = parseConfidence(row.confidence);
    const acqUtc = acqToUtcIso(row.acq_date || "", row.acq_time || "");
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || !confidence || !acqUtc) return null;
    return { lat, lon, frp: Number.isFinite(frp) ? frp : 0, confidence, acqUtc, satellite };
  }

  /** Grid ~2,2 km menggabungkan deteksi ganda satu api dari 3 satelit VIIRS. */
  function clusterHotspots(points, cellDeg = PA.HOTSPOT.clusterCellDeg) {
    const cells = new Map();
    for (const p of points) {
      const key = `${Math.floor(p.lat / cellDeg)}_${Math.floor(p.lon / cellDeg)}`;
      const arr = cells.get(key);
      if (arr) arr.push(p); else cells.set(key, [p]);
    }
    return [...cells.entries()]
      .map(([id, pts]) => ({
        id,
        lat: pts.reduce((a, p) => a + p.lat, 0) / pts.length,
        lon: pts.reduce((a, p) => a + p.lon, 0) / pts.length,
        count: pts.length,
        maxFrp: Math.max(...pts.map((p) => p.frp)),
        sumFrp: Math.round(pts.reduce((a, p) => a + p.frp, 0) * 10) / 10,
        confidence: pts.reduce((best, p) => (CONF_RANK[p.confidence] > CONF_RANK[best] ? p.confidence : best), "RENDAH"),
        latestUtc: pts.map((p) => p.acqUtc).sort().slice(-1)[0] || pts[0].acqUtc,
        satellites: [...new Set(pts.map((p) => p.satellite))],
      }))
      .sort((a, b) => b.maxFrp - a.maxFrp);
  }

  /** Label "14.05 WIB" di zona waktu kota. */
  function formatLocalTime(isoUtc, tz, tzLabel) {
    const s = new Intl.DateTimeFormat("id-ID", { timeZone: tz, hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(isoUtc));
    return `${s} ${tzLabel}`;
  }

  /** Filter + urut daftar klaster (tab Titik Api). */
  function filterClusters(clusters, opts = {}) {
    let result = [...clusters];
    if (opts.region) result = result.filter((c) => c.regionId === opts.region);
    if (opts.confidence) {
      const minRank = CONF_RANK[opts.confidence];
      result = result.filter((c) => CONF_RANK[c.confidence] >= minRank);
    }
    if (opts.query && opts.query.trim().length > 0) {
      const q = opts.query.trim().toLowerCase();
      result = result.filter((c) => {
        const city = PA.getCity(c.nearestCityId);
        return c.nearestCityId.toLowerCase().includes(q) ||
          (city && city.name.toLowerCase().includes(q)) ||
          (c.regionId || "").toLowerCase().includes(q) ||
          c.satellites.some((s) => s.toLowerCase().includes(q));
      });
    }
    const sort = opts.sort || "frp";
    const etaOf = (c) => {
      const d = c.drift.find((x) => !opts.fromCityId || x.cityId === opts.fromCityId);
      return d ? d.etaHours : Infinity;
    };
    if (sort === "frp") result.sort((a, b) => b.maxFrp - a.maxFrp);
    else if (sort === "eta") result.sort((a, b) => etaOf(a) - etaOf(b));
    else if (sort === "distance") result.sort((a, b) => a.nearestKm - b.nearestKm);
    else if (sort === "time") result.sort((a, b) => b.latestUtc.localeCompare(a.latestUtc));
    return result;
  }

  Object.assign(PA, { parseConfidence, acqToUtcIso, normalizeRow, clusterHotspots, formatLocalTime, filterClusters });
})(window.PA = window.PA || {});
