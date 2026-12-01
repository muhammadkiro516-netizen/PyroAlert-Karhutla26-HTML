/* ============================================================
 * LOGIKA — JARAK & ARAH (geografi)
 * Hitung jarak antar koordinat (haversine), arah kompas, titik tujuan.
 * Dipakai oleh: simulasi asap, kota terdekat, verifikasi foto.
 * ============================================================ */
(function (PA) {
  "use strict";

  /* ───────────────────────── geo ───────────────────────── */
  const R = 6371; // km
  const rad = (d) => (d * Math.PI) / 180;
  const deg = (r) => (r * 180) / Math.PI;

  function haversineKm(a, b) {
    const dLat = rad(b.lat - a.lat);
    const dLon = rad(b.lon - a.lon);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
  }

  /** Arah awal a -> b dalam derajat [0, 360). */
  function bearingDeg(a, b) {
    const y = Math.sin(rad(b.lon - a.lon)) * Math.cos(rad(b.lat));
    const x = Math.cos(rad(a.lat)) * Math.sin(rad(b.lat)) - Math.sin(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.cos(rad(b.lon - a.lon));
    return (deg(Math.atan2(y, x)) + 360) % 360;
  }

  /** Titik yang dicapai dari p sejauh km ke arah bearing. */
  function destination(p, bearing, km) {
    const d = km / R;
    const b = rad(bearing);
    const lat1 = rad(p.lat);
    const lon1 = rad(p.lon);
    const lat2 = Math.asin(Math.sin(lat1) * Math.cos(d) + Math.cos(lat1) * Math.sin(d) * Math.cos(b));
    const lon2 = lon1 + Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(lat1), Math.cos(d) - Math.sin(lat1) * Math.sin(lat2));
    return { lat: deg(lat2), lon: ((deg(lon2) + 540) % 360) - 180 };
  }

  /** Selisih sudut terkecil, 0..180. */
  function angularDiff(a, b) {
    const d = Math.abs((((a - b) % 360) + 360) % 360);
    return d > 180 ? 360 - d : d;
  }

  /** Angin meteorologi = "dari"; asap bergerak ke from+180. */
  const downwindDeg = (windFromDeg) => (windFromDeg + 180) % 360;

  const COMPASS = ["utara", "timur laut", "timur", "tenggara", "selatan", "barat daya", "barat", "barat laut"];
  function compassName(bearing) {
    return COMPASS[Math.round((((bearing % 360) + 360) % 360) / 45) % 8];
  }

  function nearest(p, items) {
    let best = { item: items[0], km: haversineKm(p, items[0]) };
    for (const it of items.slice(1)) {
      const km = haversineKm(p, it);
      if (km < best.km) best = { item: it, km };
    }
    return best;
  }

  const inBbox = (p, bbox) => p.lon >= bbox[0] && p.lon <= bbox[2] && p.lat >= bbox[1] && p.lat <= bbox[3];

  Object.assign(PA, { haversineKm, bearingDeg, destination, angularDiff, downwindDeg, compassName, nearest, inBbox });
})(window.PA = window.PA || {});
