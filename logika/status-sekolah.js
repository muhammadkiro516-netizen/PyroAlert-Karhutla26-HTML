/* ============================================================
 * LOGIKA — STATUS SEKOLAH (Normal / Waspada / Hybrid / Daring Darurat)
 * Membaca deret ISPU per jam lalu menentukan status + alasannya.
 * Naik level langsung; turun level hanya setelah 3 jam tenang (histeresis).
 * Ambang & durasi: pengaturan/ambang-batas.js → PA.SCHOOL_RULES.
 * ============================================================ */
(function (PA) {
  "use strict";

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

  Object.assign(PA, { rulesFor, statusOf, deriveStatusTimeline, evaluateSchoolStatus, forecastSchoolDay });
})(window.PA = window.PA || {});
