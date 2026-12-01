/* ============================================================
 * LOGIKA — SIMULASI ARAH ASAP + PETUNJUK ASAP
 * Asap digerakkan jam demi jam mengikuti angin; kota 'kena' bila masuk koridor.
 * smokeHint(): kalimat peringatan di tab Udara.
 * ============================================================ */
(function (PA) {
  "use strict";
  const { destination, downwindDeg, haversineKm, angularDiff, bearingDeg, compassName } = PA;

  /* ───────────────────── drift asap ───────────────────── */
  /**
   * Trajektori adveksi per jam (sederhana, BUKAN model dispersi).
   * Pusat asap bergerak mengikuti angin di lokasi SUMBER; kota "kena" bila masuk
   * koridor yang lebarnya bertambah seiring jarak.
   */
  function simulateDrift(origin, wind, targets, cfg = PA.DRIFT) {
    if (wind.length === 0) return [];
    const hits = new Map();
    let pos = origin;
    let travelled = 0;
    const SUB = 6;
    for (let h = 0; h < cfg.maxHours; h++) {
      const w = wind[Math.min(h, wind.length - 1)];
      const speed = w.windKmh >= cfg.minWindKmh ? w.windKmh : 0;
      const next = speed > 0 ? destination(pos, downwindDeg(w.windFromDeg), speed) : pos;
      for (let s = 0; s <= SUB; s++) {
        const f = s / SUB;
        const p = { lat: pos.lat + (next.lat - pos.lat) * f, lon: pos.lon + (next.lon - pos.lon) * f };
        const half = cfg.baseHalfWidthKm + cfg.spreadPerKm * (travelled + speed * f);
        for (const t of targets) {
          if (hits.has(t.id)) continue;
          if (haversineKm(p, t) <= half) {
            hits.set(t.id, { cityId: t.id, etaHours: Math.round((h + f) * 10) / 10, distanceKm: Math.round(haversineKm(origin, t)) });
          }
        }
      }
      pos = next;
      travelled += speed;
    }
    return [...hits.values()].sort((a, b) => a.etaHours - b.etaHours);
  }

  /** Kerucut lama (±45°, ≤300 km). Hanya bila tidak ada deret angin per jam. */
  function coneDrift(origin, city, windFromDeg, windKmh, cfg = PA.DRIFT) {
    const distanceKm = haversineKm(origin, city);
    const diff = angularDiff(bearingDeg(origin, city), downwindDeg(windFromDeg));
    const affected = windKmh >= cfg.minWindKmh && diff <= cfg.coneFallbackDeg && distanceKm <= cfg.coneFallbackMaxKm;
    return { affected, distanceKm, etaHours: affected ? distanceKm / windKmh : null, angleDiff: diff };
  }

  const fmtId = (n) => n.toLocaleString("id-ID", { maximumFractionDigits: 1 });

  function driftSentence(p) {
    const when = p.etaHours < 1 ? "kurang dari 1 jam" : `sekitar ${fmtId(p.etaHours)} jam`;
    return `Angin dari ${compassName(p.windFromDeg)} ±${Math.round(p.windKmh)} km/jam berpotensi membawa asap dari titik api dekat ${p.sourceNear} (${Math.round(p.sourceKm)} km) ke ${p.city} dalam ${when}.`;
  }
  /* ───────────────────── atribusi asap ───────────────────── */
  function smokeHint({ cityThreat, nearestClusterKm, pm25Last6h }) {
    if (!cityThreat && (nearestClusterKm == null || nearestClusterKm > 200)) return { show: false, message: "" };
    const valid = pm25Last6h.filter((v) => v != null);
    const rising = valid.length >= 4 &&
      valid.slice(-3).reduce((a, b) => a + b, 0) / 3 > valid.slice(0, 3).reduce((a, b) => a + b, 0) / 3;
    if (cityThreat && cityThreat.earliestEtaHours != null && cityThreat.earliestEtaHours <= 6) {
      return { show: true, message: `${cityThreat.clusters} klaster titik api mengarah ke kota ini, perkiraan asap tiba dalam ${cityThreat.earliestEtaHours} jam.` };
    }
    if (nearestClusterKm != null && nearestClusterKm < 100 && rising) {
      return { show: true, message: `Titik api terdekat ${Math.round(nearestClusterKm)} km dari kota ini. PM2.5 cenderung meningkat dalam 6 jam terakhir.` };
    }
    if (cityThreat && cityThreat.clusters > 0) {
      return { show: true, message: `${cityThreat.clusters} klaster titik api terdeteksi berpotensi memengaruhi kota ini.` };
    }
    return { show: false, message: "" };
  }

  Object.assign(PA, { simulateDrift, coneDrift, driftSentence, smokeHint, DRIFT_DISCLAIMER: "Perkiraan sederhana berbasis angin permukaan (bukan model dispersi)." });
})(window.PA = window.PA || {});
