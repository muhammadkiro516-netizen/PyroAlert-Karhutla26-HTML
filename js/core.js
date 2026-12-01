/* ============================================================
 * PyroAlert Karhutla '26 — Logika inti (JavaScript murni)
 * Port 1:1 dari src/lib/*.ts. Tidak menyentuh DOM, sehingga
 * bisa diuji langsung dengan Node (lihat tests/core.test.js).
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

  /* ───────────────────── status sekolah ───────────────────── */
  const CODES = ["NORMAL", "WASPADA", "HYBRID", "DARING_DARURAT"];
  const LABELS = ["Normal", "Waspada", "Hybrid", "Daring Darurat"];

  function rulesFor(vulnerable = false, rules = PA.SCHOOL_RULES) {
    const off = vulnerable ? rules.vulnerableOffset : 0;
    return {
      thr: [Infinity, rules.waspada.above - off, rules.hybrid.above - off, rules.daring.above - off],
      hours: [0, rules.waspada.hours, rules.hybrid.hours, rules.daring.hours],
      hysteresis: rules.hysteresisHours,
    };
  }

  function statusOf(level, reason) {
    return { level, code: CODES[level], label: LABELS[level], reason };
  }

  function explain(level, v, rs, above, below) {
    const now = v == null ? "data jam ini kosong" : `ISPU jam ini ${v}`;
    if (level === 0) return `${now}; di bawah ambang Waspada (>${rs.thr[1]}).`;
    const streak = above[level] >= rs.hours[level]
      ? `di atas ${rs.thr[level]} selama ${above[level]} jam berturut-turut`
      : `belum ${rs.hysteresis} jam berturut-turut di bawah ${rs.thr[level]} (baru ${below} jam), status ditahan`;
    return `${now}; ${streak}.`;
  }

  /**
   * Memutar ulang deret ISPU per jam (lama -> baru) dan mengembalikan status setiap jam.
   * - Naik level segera saat aturan durasi terpenuhi.
   * - Turun level hanya setelah `hysteresis` jam valid berturut-turut di bawah ambang level SAAT INI.
   * - null (data kosong) tidak pernah menaikkan dan tidak dihitung untuk turun.
   */
  function deriveStatusTimeline(series, rs = rulesFor()) {
    const above = [0, 0, 0, 0];
    let level = 0;
    let below = 0;
    const out = [];
    for (const v of series) {
      for (let L = 1; L <= 3; L++) above[L] = v != null && v > rs.thr[L] ? above[L] + 1 : 0;
      let target = 0;
      for (let L = 3; L >= 1; L--) {
        if (above[L] >= rs.hours[L]) { target = L; break; }
      }
      if (target > level) {
        level = target;
        below = 0;
      } else if (level > 0 && v != null) {
        below = v <= rs.thr[level] ? below + 1 : 0;
        if (below >= rs.hysteresis) {
          level = target;
          below = 0;
        }
      }
      out.push(statusOf(level, explain(level, v, rs, above, below)));
    }
    return out;
  }

  function evaluateSchoolStatus(series, vulnerable = false) {
    const tl = deriveStatusTimeline(series, rulesFor(vulnerable));
    return tl[tl.length - 1] || statusOf(0, "Belum ada data.");
  }

  /** Rekomendasi hari sekolah (mis. besok) dari prakiraan ISPU per jam, waktu lokal "YYYY-MM-DDTHH:mm". */
  function forecastSchoolDay(points, date, vulnerable = false, rules = PA.SCHOOL_RULES) {
    const day = points.filter((p) => p.time.startsWith(date));
    if (day.length === 0) return null;
    const tl = deriveStatusTimeline(day.map((p) => p.value), rulesFor(vulnerable, rules));
    let worst = statusOf(0, "Prakiraan jam sekolah di bawah ambang.");
    let peak = null;
    day.forEach((p, i) => {
      const hour = Number(p.time.slice(11, 13));
      if (hour < rules.schoolHours.start || hour > rules.schoolHours.end) return;
      if (p.value != null) peak = Math.max(peak == null ? 0 : peak, p.value);
      if (tl[i].level > worst.level) worst = tl[i];
    });
    const pad = (n) => String(n).padStart(2, "0");
    return { status: worst, peakIspu: peak, window: `${pad(rules.schoolHours.start)}.00–${pad(rules.schoolHours.end)}.00` };
  }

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
        const city = getCity(c.nearestCityId);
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

  /* ───────────────────── SHA-256 ───────────────────── */
  // Fallback murni JS bila crypto.subtle tidak tersedia (mis. dibuka lewat http biasa).
  function sha256Fallback(bytes) {
    const K = [
      0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
      0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
      0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
      0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
      0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
      0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
      0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
      0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
    ];
    const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    const len = bytes.length;
    const total = Math.ceil((len + 9) / 64) * 64;
    const buf = new Uint8Array(total);
    buf.set(bytes);
    buf[len] = 0x80;
    const bitLen = len * 8;
    const dv = new DataView(buf.buffer);
    dv.setUint32(total - 4, bitLen >>> 0);
    dv.setUint32(total - 8, Math.floor(bitLen / 0x100000000));
    const W = new Uint32Array(64);
    const rotr = (x, n) => (x >>> n) | (x << (32 - n));
    for (let off = 0; off < total; off += 64) {
      for (let i = 0; i < 16; i++) W[i] = dv.getUint32(off + i * 4);
      for (let i = 16; i < 64; i++) {
        const s0 = rotr(W[i - 15], 7) ^ rotr(W[i - 15], 18) ^ (W[i - 15] >>> 3);
        const s1 = rotr(W[i - 2], 17) ^ rotr(W[i - 2], 19) ^ (W[i - 2] >>> 10);
        W[i] = (W[i - 16] + s0 + W[i - 7] + s1) >>> 0;
      }
      let [a, b, c, d, e, f, g, h] = H;
      for (let i = 0; i < 64; i++) {
        const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        const ch = (e & f) ^ (~e & g);
        const t1 = (h + S1 + ch + K[i] + W[i]) >>> 0;
        const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        const mj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + mj) >>> 0;
        h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
      }
      H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0; H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
      H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0; H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
    }
    return H.map((x) => x.toString(16).padStart(8, "0")).join("");
  }

  async function sha256Hex(data) {
    const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
    const subtle = typeof crypto !== "undefined" && crypto.subtle;
    if (subtle) {
      try {
        const buf = await subtle.digest("SHA-256", bytes);
        return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
      } catch (e) { /* jatuh ke fallback */ }
    }
    return sha256Fallback(bytes);
  }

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

  /* ───────────────────── log audit (hash chain) ───────────────────── */
  const GENESIS = "0".repeat(64);
  const enc = (s) => new TextEncoder().encode(s);

  function canonical(o) {
    return JSON.stringify(Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined).sort(([a], [b]) => a.localeCompare(b))));
  }

  async function appendDecision(log, p) {
    const prevHash = log.length ? log[log.length - 1].hash : GENESIS;
    const hash = await sha256Hex(enc(prevHash + canonical(p)));
    return [...log, Object.assign({}, p, { prevHash, hash })];
  }

  /** Indeks entri pertama yang rusak, atau -1 bila seluruh rantai utuh. */
  async function verifyChain(log) {
    let prev = GENESIS;
    for (let i = 0; i < log.length; i++) {
      const { hash, prevHash, ...p } = log[i];
      const expect = await sha256Hex(enc(prev + canonical(p)));
      if (prevHash !== prev || hash !== expect) return i;
      prev = hash;
    }
    return -1;
  }

  /* ───────────────────── kota ───────────────────── */
  function getCity(id) { return PA.CITIES.find((c) => c.id === id); }
  function cityIsland(city) {
    for (const [island, provinces] of Object.entries(PA.ISLAND_GROUPS)) {
      if (provinces.includes(city.province)) return island;
    }
    return "Lainnya";
  }

  /** Stok demo deterministik — stabil antar muat ulang. */
  function demoStockLevel(facilityId, item) {
    const hash = (facilityId + item).split("").reduce((a, c) => a + c.charCodeAt(0), 0);
    const levels = ["BANYAK", "BANYAK", "MENIPIS", "HABIS"];
    return levels[hash % levels.length];
  }

  /** Tanggal/jam lokal kota dalam format "YYYY-MM-DDTHH:mm". */
  function localIso(date, tz) {
    return new Intl.DateTimeFormat("sv-SE", {
      timeZone: tz, hour12: false, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
    }).format(date).replace(" ", "T");
  }
  function localHour(tz) {
    return Number(new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "numeric", hour12: false }).format(new Date())) % 24;
  }

  Object.assign(PA, {
    haversineKm, bearingDeg, destination, angularDiff, downwindDeg, compassName, nearest, inBbox,
    ISPU_META, pm25ToIspu, ispuCategory, rollingMean, toIspuSeries, ispu24h,
    rulesFor, statusOf, deriveStatusTimeline, evaluateSchoolStatus, forecastSchoolDay,
    simulateDrift, coneDrift, driftSentence, DRIFT_DISCLAIMER: "Perkiraan sederhana berbasis angin permukaan (bukan model dispersi).",
    parseConfidence, acqToUtcIso, normalizeRow, clusterHotspots, formatLocalTime, filterClusters,
    smokeHint, adviceFor, buildAnnouncement, waShareUrl,
    sha256Hex, sha256Fallback, classifyEvidence, analyzeFile, buildReportId,
    EVIDENCE_DISCLAIMER: "Metadata foto dapat dipalsukan. Status ini adalah indikator awal; verifikasi akhir dilakukan petugas.",
    GENESIS, appendDecision, verifyChain,
    getCity, cityIsland, demoStockLevel, localIso, localHour,
  });
})(window.PA = window.PA || {});
