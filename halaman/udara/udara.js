/* ============================================================
 * HALAMAN UDARA — "Seberapa berbahaya udara sekarang?"
 * HTML: halaman/udara/udara.html · CSS: udara.css · Data: api/open-meteo-*.js
 * 
 * DAFTAR ISI (cari judul bagian dengan Ctrl+F):
 *    1. 1. HERO ISPU
 *    2. 2. METRIC PILLS
 *    3. 3. TOMBOL BAGIKAN
 *    4. 4. GAUGE ISPU
 *    5. 5. KARTU TINDAKAN
 *    6. 6. RISIKO KESEHATAN
 *    7. 7. KALKULATOR PAPARAN
 *    8. 8. PETUNJUK ASAP
 *    9. 9. PRAKIRAAN BESOK
 *   10. 10. BACAKAN
 *   11. 11. GRAFIK 48 JAM (Chart.js)
 *   12. 12. PETA PANAS PER JAM
 *   13. 13. KOMPAS ANGIN
 *   14. 14. RINGKASAN 24 JAM
 *   15. 15. REKAP BULANAN
 *   16. 16. KOTA LAIN
 *   ★ orkestrasi — mengatur kapan semua bagian digambar ulang
 * ============================================================ */
(function (PA) {
  "use strict";
  const { esc, ic, $ } = PA;

  const S = { air: PA.air.state, weather: PA.weather.state, hotspots: PA.hotspots.state };
  const cityAir = () => S.air.envelope && S.air.envelope.data.find((a) => a.cityId === PA.getCityId());
  const cityWeather = () => S.weather.envelope && S.weather.envelope.data.find((w) => w.cityId === PA.getCityId());

  /* ═════════════ 1. HERO ISPU ═════════════ */
  // 📍 UBAH DI SINI: judul & sub-judul kartu ISPU besar per kategori
  const CAT_CONFIG = {
    BAIK: { label: "Udara Sehat", sublabel: "Aman untuk beraktivitas di luar" },
    SEDANG: { label: "Udara Cukup Baik", sublabel: "Bisa keluar, tapi tetap waspada" },
    TIDAK_SEHAT: { label: "Udara Tidak Sehat", sublabel: "Kurangi aktivitas di luar rumah" },
    SANGAT_TIDAK_SEHAT: { label: "Udara Sangat Buruk", sublabel: "Hindari keluar rumah jika bisa" },
    BERBAHAYA: { label: "Udara Berbahaya", sublabel: "Tetap di dalam, tutup semua ventilasi" },
  };
  let flickerRaf = 0;
  function startFlicker(canvas) {
    cancelAnimationFrame(flickerRaf);
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let t = 0;
    const draw = () => {
      const W = canvas.width, H = canvas.height;
      ctx.clearRect(0, 0, W, H);
      for (let i = 0; i < 6; i++) {
        const x = (i / 6 + 0.08) * W;
        const h = (0.5 + 0.35 * Math.sin(t * 2.5 + i * 1.3)) * H;
        const g = ctx.createLinearGradient(x, H, x, H - h);
        g.addColorStop(0, "rgba(251,146,60,0.8)");
        g.addColorStop(0.5, "rgba(239,68,68,0.5)");
        g.addColorStop(1, "rgba(239,68,68,0)");
        ctx.beginPath();
        const w = W / 7;
        ctx.moveTo(x - w / 2, H);
        ctx.bezierCurveTo(x - w / 3, H - h * 0.5, x + w * 0.3 * Math.sin(t + i), H - h, x, H - h);
        ctx.bezierCurveTo(x - w * 0.3 * Math.sin(t + i), H - h, x + w / 3, H - h * 0.5, x + w / 2, H);
        ctx.fillStyle = g;
        ctx.fill();
      }
      t += 0.05;
      flickerRaf = requestAnimationFrame(draw);
    };
    draw();
  }

  let heroValueShown = null;
  function renderHero(air) {
    const el = $("#air-hero");
    const env = S.air.envelope;
    if (S.air.isLoading && !air) { cancelAnimationFrame(flickerRaf); el.innerHTML = PA.skeleton("", "height:13rem;border-radius:1.5rem"); return; }
    if (S.air.error && !air) { cancelAnimationFrame(flickerRaf); el.innerHTML = PA.errorCard("Gagal memuat data udara.", "data-retry-air"); return; }
    if (!air) { el.innerHTML = PA.emptyState("Tidak ada data untuk kota ini.", ""); return; }
    const ispu = air.ispuNow;
    const cat = ispu ? ispu.category : "SEDANG";
    const cfg = CAT_CONFIG[cat] || CAT_CONFIG.SEDANG;
    const flicker = cat === "BERBAHAYA" || cat === "SANGAT_TIDAK_SEHAT";
    el.innerHTML = `
      <div class="air-hero cat-${cat}">
        ${flicker ? `<canvas class="flicker" width="400" height="60"></canvas>` : ""}
        <div class="inner">
          ${env && env.stale ? `<div class="mb-3">${PA.staleBanner(air.updatedLocal, "data-retry-air")}</div>` : ""}
          ${env && env.demo ? `<div class="mb-2">${PA.demoChip()}</div>` : ""}
          <div class="d-flex align-items-start justify-content-between gap-lg">
            <div class="flex-1">
              <p class="tx-xs fw-semibold upper-widest w60 mb-1">${esc(air.tzLabel)} — Kondisi Sekarang</p>
              <p class="big" data-count="${ispu ? ispu.value : ""}">${ispu ? ispu.value : "—"}</p>
              <p class="tx-2xl fw-bold mt-1">${cfg.label}</p>
              <p class="tx-sm w80 mt-1">${cfg.sublabel}</p>
            </div>
            ${air.ispu24h ? `
            <div class="avg">
              <p class="tx-10 fw-semibold upper-widest w60">Rata-rata 24 jam</p>
              <p class="tx-3xl fw-black tabular mt-1">${air.ispu24h.value}</p>
              <p class="tx-xs w80 mt-1">${esc(air.ispu24h.label)}</p>
            </div>` : ""}
          </div>
          <p class="tx-xs w50 mt-3">Data: Open-Meteo CAMS · Diperbarui ${esc(air.updatedLocal)} · Model atmosfer, bukan alat ukur langsung</p>
        </div>
      </div>`;
    startFlicker(flicker ? el.querySelector("canvas") : null);
    // Angka besar menghitung naik saat kota/nilai berubah.
    const big = el.querySelector(".big[data-count]");
    if (big && ispu && heroValueShown !== `${PA.getCityId()}:${ispu.value}`) {
      heroValueShown = `${PA.getCityId()}:${ispu.value}`;
      countUp(big, ispu.value, 700);
    }
  }
  function countUp(node, to, dur) {
    const start = performance.now();
    const step = (now) => {
      const t = Math.min((now - start) / dur, 1);
      node.textContent = Math.round(to * (1 - Math.pow(1 - t, 3)));
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* ═════════════ 2. METRIC PILLS ═════════════ */
  function pill(label, value, sub, icon) {
    return `<div class="metric-pill">
      <div class="d-flex align-items-center gap-xs mb-1">${ic(icon, 13, "tc-slate-300")}<span class="tx-10 fw-semibold upper-wide tc-slate-400 text-truncate">${label}</span></div>
      <span class="tx-base fw-bold tc-slate-800 tabular lh-tight">${value}</span>
      ${sub ? `<span class="tx-10 tc-slate-400 mt-1 lh-snug">${sub}</span>` : ""}
    </div>`;
  }
  function renderPills(air, w) {
    const windDir = w && w.windFromDeg != null ? PA.compassName(w.windFromDeg) : null;
    const pm25Sub = air && air.pm25 != null ? (air.pm25 > 55 ? "Berbahaya di luar" : air.pm25 > 15 ? "Perlu diperhatikan" : "Bagus") : "";
    const rhSub = w && w.rh != null ? (w.rh > 70 ? "Lembab" : w.rh < 40 ? "Kering" : "Normal") : "";
    $("#metric-pills").innerHTML =
      pill("Debu halus", air && air.pm25 != null ? `${air.pm25.toFixed(0)} µg` : "—", pm25Sub, "droplets") +
      pill("Kelembaban", w && w.rh != null ? `${Math.round(w.rh)}%` : "—", rhSub, "thermometer") +
      pill("Angin", w && w.windKmh != null ? `${Math.round(w.windKmh)} km/j` : "—", windDir ? `dari ${windDir}` : "", "wind");
  }

  /* ═════════════ 3. TOMBOL BAGIKAN ═════════════ */
  function renderShare(air) {
    const el = $("#share-card");
    if (!air || !air.ispuNow) { el.innerHTML = ""; return; }
    const th = PA.ShareCard ? PA.ShareCard.theme(air.ispuNow.category) : { accent: "#60a5fa" };
    el.innerHTML = `
      <button class="share-trigger" data-open-share>
        <div class="d-flex align-items-center gap-md">
          <div class="ic" style="background:${th.accent}14;border:1.5px solid ${th.accent}35;color:${th.accent}">${ic("share-2", 17)}</div>
          <div><p class="fw-black tx-sm tc-slate-800">Bagikan Kartu Animasi</p><p class="tx-xs tc-slate-400">Video · IG Story · WA Status · PNG</p></div>
        </div>
        <div class="r-xl px-3 py-2 text-center" style="background:${th.accent}10;border:1.5px solid ${th.accent}28">
          <p class="fw-black tx-lg tabular lh-tight" style="color:${th.accent}">${air.ispuNow.value}</p><p class="tx-10 tc-slate-400">ISPU</p>
        </div>
      </button>`;
  }

  /* ═════════════ 4. GAUGE ISPU ═════════════ */
  const G = { W: 280, H: 160, CX: 140, CY: 140, RO: 120, RI: 84, RN: 108 };
  // 📍 UBAH DI SINI: warna segmen gauge
  const SEGMENTS = [
    { lo: 0, hi: 50, color: "#16a34a" }, { lo: 50, hi: 100, color: "#2563eb" }, { lo: 100, hi: 200, color: "#eab308" },
    { lo: 200, hi: 300, color: "#dc2626" }, { lo: 300, hi: 500, color: "#111827" },
  ];
  const ispuToAngle = (v) => -90 + (Math.max(0, Math.min(500, v)) / 500) * 180;
  function polar(cx, cy, r, a) { const rr = (a * Math.PI) / 180; return { x: cx + r * Math.cos(rr), y: cy + r * Math.sin(rr) }; }
  // Sudut gauge diukur dari arah atas: -90 = kiri, 0 = atas, 90 = kanan → konversi ke sudut layar.
  const gp = (r, a) => polar(G.CX, G.CY, r, a - 90);
  function arcPath(ri, ro, s, e) {
    const s1 = gp(ro, s), e1 = gp(ro, e), s2 = gp(ri, e), e2 = gp(ri, s);
    const large = e - s > 180 ? 1 : 0;
    return `M ${s1.x} ${s1.y} A ${ro} ${ro} 0 ${large} 1 ${e1.x} ${e1.y} L ${s2.x} ${s2.y} A ${ri} ${ri} 0 ${large} 0 ${e2.x} ${e2.y} Z`;
  }
  let gaugeShown = 0, gaugeRaf = 0;
  function needlePoints(angle) {
    const tip = gp(G.RN, angle), b1 = gp(10, angle + 90), b2 = gp(10, angle - 90);
    return `${tip.x},${tip.y} ${b1.x},${b1.y} ${b2.x},${b2.y}`;
  }
  function renderGauge(air) {
    const el = $("#ispu-gauge");
    const now = air && air.ispuNow ? air.ispuNow.value : null;
    const avg = air && air.ispu24h ? air.ispu24h.value : null;
    if (now == null && avg == null) { el.hidden = true; return; }
    el.hidden = false;
    if (!el.querySelector("svg")) {
      el.innerHTML = `
        <div class="pa-card stack-md">
          <div class="d-flex align-items-center justify-content-between">
            <p class="pa-card-label">Gauge ISPU</p>
            <div class="d-flex align-items-center gap-md tx-10 tc-slate-400">
              <span class="d-flex align-items-center gap-1"><span class="gauge-legend-line" style="background:var(--slate-800)"></span> Sekarang</span>
              <span class="d-flex align-items-center gap-1" data-g24-legend><span class="gauge-legend-line" style="background:var(--slate-400)"></span> 24 jam</span>
            </div>
          </div>
          <div class="d-flex justify-content-center">
            <svg viewBox="-10 0 ${G.W + 20} ${G.H}" class="w-100" style="max-width:300px" role="img">
              ${SEGMENTS.map((s, i) => `<path d="${arcPath(G.RI, G.RO, (s.lo / 500) * 180 - 90, (s.hi / 500) * 180 - 90 - (i < SEGMENTS.length - 1 ? 0.8 : 0))}" fill="${s.color}" opacity="0.85"/>`).join("")}
              <line data-g24 stroke="#64748b" stroke-width="2" stroke-dasharray="3 2"/>
              <polygon data-needle fill="#1e293b" opacity="0.85" points="${needlePoints(-90)}"/>
              <circle cx="${G.CX}" cy="${G.CY}" r="8" fill="#1e293b"/><circle cx="${G.CX}" cy="${G.CY}" r="4" fill="white"/>
              ${[0, 100, 200, 300, 500].map((v) => { const p = gp(G.RO + 14, ispuToAngle(v)); return `<text x="${p.x}" y="${p.y}" text-anchor="middle" dominant-baseline="middle" font-size="9" fill="#94a3b8" font-weight="600">${v}</text>`; }).join("")}
            </svg>
          </div>
          <div class="row g-2" data-gauge-nums></div>
          <div class="d-flex gap-1 justify-content-between flex-wrap">
            ${SEGMENTS.map((s) => `<div class="d-flex align-items-center gap-1"><span class="sq" style="background:${s.color}"></span><span class="tx-9 tc-slate-400">${s.lo}–${s.hi}</span></div>`).join("")}
          </div>
          <p class="tx-10 tc-slate-300">Warna segmen: KLHK ISPU resmi (Permen LHK P.14/2020). Jarum = ISPU per jam indikatif. Garis putus = ISPU 24-jam.</p>
        </div>`;
    }
    const svg = el.querySelector("svg");
    svg.setAttribute("aria-label", `ISPU gauge: ${now}`);
    const line = el.querySelector("[data-g24]");
    el.querySelector("[data-g24-legend]").style.display = avg != null ? "" : "none";
    if (avg != null) {
      const a = ispuToAngle(avg), i1 = gp(G.RI - 4, a), o1 = gp(G.RO + 4, a);
      Object.entries({ x1: i1.x, y1: i1.y, x2: o1.x, y2: o1.y }).forEach(([k, v]) => line.setAttribute(k, v));
      line.style.display = "";
    } else line.style.display = "none";
    const box = (title, value, color, label, note) => `
      <div class="col-6"><div class="r-2xl bgc-slate-50 bd p-3 text-center h-100">
        <p class="tx-10 fw-semibold tc-slate-400 upper-wide mb-1">${title}</p>
        <p class="tx-3xl fw-black tabular" style="color:${color}">${value}</p>
        <p class="tx-xs tc-slate-500 mt-1">${esc(label)}</p><p class="tx-10 tc-slate-300 mt-1">${note}</p>
      </div></div>`;
    el.querySelector("[data-gauge-nums]").innerHTML =
      box("ISPU per jam", now == null ? "—" : now, air.ispuNow ? air.ispuNow.color : "#94a3b8", air.ispuNow ? air.ispuNow.label : "", "indikatif per jam") +
      (avg != null ? box("Rata-rata 24 jam", avg, air.ispu24h.color, air.ispu24h.label, "dasar keputusan resmi") : "");
    // Animasi jarum (ease-out kubik 1,2 dtk) dari posisi sebelumnya ke nilai baru.
    if (now != null) {
      cancelAnimationFrame(gaugeRaf);
      const from = gaugeShown, to = now, t0 = performance.now();
      const needle = el.querySelector("[data-needle]");
      const tick = (t) => {
        const k = Math.min((t - t0) / 1200, 1);
        gaugeShown = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3)));
        needle.setAttribute("points", needlePoints(ispuToAngle(gaugeShown)));
        if (k < 1) gaugeRaf = requestAnimationFrame(tick);
      };
      gaugeRaf = requestAnimationFrame(tick);
    }
  }

  /* ═════════════ 5. KARTU TINDAKAN ═════════════ */
  // 📍 UBAH DI SINI: langkah tindakan per status (teks bisa diganti bebas)
  const LEVEL_ACTIONS = {
    NORMAL: { title: "Kondisi Aman", c: "emerald", icon: "circle-check-big", steps: ["Kamu bisa beraktivitas normal di luar ruangan.", "Tetap minum air putih yang cukup.", "Pantau terus udara, kondisi bisa berubah sewaktu-waktu."] },
    WASPADA: { title: "Sebaiknya Hati-hati", c: "blue", icon: "info", steps: ["Batasi kegiatan berat di luar seperti olahraga atau berlari.", "Gunakan masker jika harus keluar lebih dari 30 menit.", "Anak-anak dan lansia sebaiknya bermain di dalam rumah."] },
    HYBRID: { title: "Kurangi Waktu di Luar", c: "amber", icon: "triangle-alert", steps: ["Tutup jendela dan pintu rumah sekarang.", "Pakai masker N95 atau KN95 jika terpaksa keluar.", "Anak-anak, lansia, penderita asma — tetap di dalam.", "Matikan kipas angin jendela agar asap tidak masuk."] },
    DARING_DARURAT: { title: "Tetap di Dalam Rumah", c: "red", icon: "shield-alert", steps: ["Tutup semua jendela dan pintu rapat-rapat sekarang.", "Nyalakan air purifier atau AC filter jika ada.", "Jangan keluar kecuali sangat mendesak.", "Jika sesak napas atau mata perih, hubungi dokter atau Puskesmas.", "Gunakan masker N95 bahkan di dalam rumah jika ada."] },
  };
  function renderAction(status, w, vulnerable, cityName) {
    const el = $("#action-card");
    if (!status) { el.innerHTML = ""; return; }
    const cfg = LEVEL_ACTIONS[status.code] || LEVEL_ACTIONS.NORMAL;
    const wk = w && w.windKmh != null ? Math.round(w.windKmh) : null;
    const wd = w && w.windFromDeg != null ? PA.compassName(w.windFromDeg) : "—";
    const windDesc = wk == null ? null : wk < 5 ? "Angin hampir tidak bergerak"
      : wk < 15 ? `Angin pelan dari arah ${wd} (${wk} km/jam)`
      : wk < 30 ? `Angin sedang dari arah ${wd} (${wk} km/jam) — asap bisa menyebar cepat`
      : `Angin kencang dari arah ${wd} (${wk} km/jam) — asap menyebar sangat cepat`;
    const rh = w && w.rh != null ? Math.round(w.rh) : null;
    const rhDesc = rh == null ? null : rh < 40 ? `Udara kering (${rh}%) — partikel debu mudah beterbangan` : rh < 70 ? `Kelembaban normal (${rh}%)` : `Udara lembab (${rh}%) — sedikit mengurangi debu`;
    el.innerHTML = `
      <div class="action-card bc-${cfg.c}-200 bgc-${cfg.c}-50">
        <div class="d-flex align-items-center gap-md mb-3">
          <div class="icon-tile tc-${cfg.c}-600">${ic(cfg.icon, 20)}</div>
          <div><p class="pa-card-label">Yang harus kamu lakukan di ${esc(cityName)} sekarang</p><p class="tx-base fw-bold tc-slate-800">${cfg.title}</p></div>
        </div>
        <ul class="stack-sm mb-3 animate-rise">
          ${cfg.steps.map((s, i) => `<li class="d-flex align-items-start gap-10 tx-sm tc-slate-700"><span class="step-num">${i + 1}</span>${s}</li>`).join("")}
          ${vulnerable && status.code !== "NORMAL" ? `<li class="d-flex align-items-start gap-10 tx-sm tc-slate-700"><span class="step-num bgc-amber-200 tc-amber-700">!</span>Karena Mode Rentan aktif: anak kecil, lansia, penderita asma, ibu hamil perlu lebih ketat menjaga diri.</li>` : ""}
        </ul>
        ${windDesc || rhDesc ? `<div class="pt-3 stack-sm" style="border-top:1px solid rgb(0 0 0 / .06);gap:.375rem">
          ${windDesc ? `<div class="d-flex align-items-center gap-sm tx-xs tc-slate-600">${ic("wind", 13, "tc-slate-400")}<span>${windDesc}</span></div>` : ""}
          ${rhDesc ? `<p class="tx-xs tc-slate-500" style="padding-left:1.25rem">${rhDesc}</p>` : ""}
        </div>` : ""}
      </div>`;
  }

  /* ═════════════ 6. RISIKO KESEHATAN ═════════════ */
  const RISK = {
    AMAN: { label: "Aman", c: "emerald" }, HATI_HATI: { label: "Hati-hati", c: "blue" },
    WASPADA: { label: "Waspada", c: "amber" }, BAHAYA: { label: "Berbahaya", c: "red" },
  };
  function riskGroups(p) {
    return [
      { label: "Orang Dewasa Sehat", icon: "person-standing",
        risk: p <= 15.5 ? "AMAN" : p <= 55.4 ? "HATI_HATI" : p <= 150.4 ? "WASPADA" : "BAHAYA",
        note: p <= 15.5 ? "Tidak ada dampak kesehatan yang diharapkan." : p <= 55.4 ? "Batasi aktivitas fisik berat di luar jika terasa tidak nyaman." : p <= 150.4 ? "Kurangi aktivitas luar ruang. Gunakan masker bedah minimal." : "Hindari semua aktivitas di luar. Gunakan N95/KN95." },
      { label: "Anak < 12 thn, Lansia, Ibu Hamil", icon: "baby",
        risk: p <= 5 ? "AMAN" : p <= 15.5 ? "HATI_HATI" : p <= 55.4 ? "WASPADA" : "BAHAYA",
        note: p <= 5 ? "Aman sesuai panduan WHO." : p <= 15.5 ? "Melewati ambang tahunan WHO. Kelompok rentan perlu hati-hati." : p <= 55.4 ? "Batasi aktivitas luar. Pakai masker. Pantau gejala napas." : "Tetap di dalam. Jika sesak napas, segera ke Puskesmas." },
      { label: "Penderita Asma & PPOK", icon: "heart",
        risk: p <= 5 ? "AMAN" : p <= 15.5 ? "HATI_HATI" : p <= 35.4 ? "WASPADA" : "BAHAYA",
        note: p <= 5 ? "Aman, tetap bawa inhaler." : p <= 15.5 ? "Siapkan inhaler. Hindari olahraga berat di luar." : p <= 35.4 ? "Gunakan inhaler pencegahan. Pakai masker N95 di luar." : "Tetap di dalam. Pastikan inhaler/obat tersedia. Pertimbangkan evakuasi jika paparan >8 jam." },
    ];
  }
  function renderHealth(air, w) {
    const el = $("#health-risk");
    const p = air ? air.pm25 : null;
    if (p == null) { el.innerHTML = ""; return; }
    const who = 15, over = p > who;
    const mask = p <= 15.5 ? null : p <= 55.4 ? "Masker kain berlapis 3 (non-woven) sudah membantu." : p <= 150.4 ? "Masker bedah atau masker kain berlapis. Lebih baik N95/KN95." : "Wajib masker N95 atau KN95. Masker bedah tidak cukup untuk kondisi ini.";
    const wk = w && w.windKmh != null ? w.windKmh : 0;
    const indoor = wk < 3 ? "Udara hampir tidak bergerak — membuka jendela tidak membantu malam ini." : wk < 15 ? "Tutup jendela yang menghadap arah angin datang untuk mengurangi masuknya asap." : "Angin kencang — tutup semua ventilasi, asap bisa masuk cepat.";
    el.innerHTML = `
      <div class="pa-card stack">
        <div class="d-flex align-items-center justify-content-between">
          <p class="pa-card-label">Risiko Kesehatan</p>
          <span class="tx-10 tc-slate-400 bgc-slate-50 bd px-2 py-1 r-full">PM2.5 = ${p.toFixed(1)} µg/m³</span>
        </div>
        <div class="stack-sm">
          ${riskGroups(p).map((g) => { const c = RISK[g.risk].c; return `
            <div class="risk-row bc-${c}-100 bgc-${c}-50">
              <div class="risk-ic bc-${c}-100 tc-${c}-700">${ic(g.icon, 14)}</div>
              <div class="flex-1">
                <div class="d-flex align-items-center gap-xs mb-1"><span class="tx-xs fw-bold tc-slate-700 text-truncate">${g.label}</span><span class="risk-tag tc-${c}-700 bc-${c}-100">${RISK[g.risk].label}</span></div>
                <p class="tx-xs tc-slate-500 lh-relaxed">${g.note}</p>
              </div>
            </div>`; }).join("")}
        </div>
        <div class="info-row bgc-slate-50 bc-slate-100">${ic("cigarette", 15, "tc-slate-400 mt-1")}
          <div><p class="tx-xs fw-semibold tc-slate-700">Setara dengan ${(p / 22).toFixed(1)} rokok/hari</p>
          <p class="tx-10 tc-slate-400 lh-relaxed mt-1">Berdasarkan metode Berkeley Earth (1 rokok ≈ +22 µg/m³). Menghirup udara ini 24 jam sama seperti merokok sebanyak itu.</p></div>
        </div>
        <div class="info-row ${over ? "bgc-amber-50 bc-amber-100" : "bgc-emerald-50 bc-emerald-100"}">${ic("shield-alert", 15, (over ? "tc-amber-500" : "tc-emerald-500") + " mt-1")}
          <div><p class="tx-xs fw-semibold ${over ? "tc-amber-700" : "tc-emerald-700"}">${over ? `${(p / who).toFixed(1)}× di atas panduan 24-jam WHO (${who} µg/m³)` : `Di bawah panduan 24-jam WHO (${who} µg/m³)`}</p>
          <p class="tx-10 tc-slate-400 mt-1">WHO Air Quality Guidelines 2021. Panduan resmi Indonesia (ISPU P.14/2020) menggunakan skala berbeda.</p></div>
        </div>
        ${mask ? `<div class="info-row bgc-blue-50 bc-blue-100">${ic("wind", 15, "tc-blue-500 mt-1")}<div><p class="tx-xs fw-semibold tc-blue-700">Rekomendasi Masker</p><p class="tx-xs tc-slate-500 mt-1 lh-relaxed">${mask}</p></div></div>` : ""}
        <p class="tx-11 tc-slate-400 lh-relaxed px-1"><span class="fw-semibold tc-slate-500">Tips dalam ruangan: </span>${indoor}</p>
      </div>`;
  }

  /* ═════════════ 7. KALKULATOR PAPARAN ═════════════ */
  // 📍 UBAH DI SINI: aktivitas (L/menit) & efektivitas masker di kalkulator
  const ACTIVITIES = [{ id: "rest", label: "Istirahat", vent: 8 }, { id: "walk", label: "Jalan", vent: 20 }, { id: "run", label: "Olahraga", vent: 50 }];
  const MASKS = [{ id: "none", label: "Tanpa masker", eff: 0 }, { id: "surgical", label: "Masker bedah", eff: 0.4 }, { id: "n95", label: "N95 / KN95", eff: 0.95 }];
  const CIG_DAILY_UG = 22 * 8e-3 * 60 * 24; // ≈ 253 µg (referensi istirahat Berkeley Earth)
  const calc = { hours: 2, activity: "walk", mask: "none", pm25: null };
  function exposureRisk(ug, pm25, mask) {
    if (ug < 5) return "Paparan sangat rendah. Tidak ada risiko kesehatan yang diperkirakan.";
    if (ug < 50) return "Paparan ringan. Kelompok sensitif (asma, anak kecil) sebaiknya tetap waspada.";
    if (ug < 200) return "Paparan sedang. Batasi waktu di luar. Pertimbangkan N95 untuk aktivitas lebih.";
    if (mask === "none" && pm25 > 55) return "Paparan tinggi tanpa pelindung! Segera pakai masker N95/KN95.";
    if (ug < 600) return "Paparan cukup tinggi. Kurangi jam di luar atau tingkatkan proteksi masker.";
    return "Paparan sangat tinggi. Masuk ke dalam ruangan sekarang dan minimalkan aktivitas luar.";
  }
  function renderExposure(pm25) {
    const el = $("#exposure");
    calc.pm25 = pm25;
    if (pm25 == null) { el.innerHTML = ""; return; }
    if (!el.querySelector("[data-calc]")) {
      el.innerHTML = `
        <div class="pa-card stack" data-calc>
          <div class="d-flex align-items-center gap-sm">${ic("activity", 16, "tc-slate-400")}<p class="pa-card-label">Kalkulator Paparan</p></div>
          <p class="tx-11 tc-slate-400 lh-relaxed" style="margin-top:-.5rem">Hitung berapa partikel PM2.5 yang masuk ke paru-parumu hari ini</p>
          <div>
            <div class="d-flex justify-content-between align-items-center mb-2">
              <span class="tx-xs fw-semibold tc-slate-600">Jam di luar ruangan</span><span class="tx-sm fw-black tabular tc-slate-800" data-hours-label></span>
            </div>
            <input type="range" class="pa-range" min="0" max="12" step="0.5" value="${calc.hours}" data-hours aria-label="Jam di luar">
            <div class="d-flex justify-content-between tx-10 tc-slate-300 mt-1"><span>0 jam</span><span>12 jam</span></div>
          </div>
          <div>
            <p class="tx-xs fw-semibold tc-slate-600 mb-2">Tingkat aktivitas</p>
            <div class="d-flex gap-sm">${ACTIVITIES.map((a) => `<button class="seg-btn" data-activity="${a.id}"><div>${a.label}</div><div class="sub">${a.vent} L/min</div></button>`).join("")}</div>
          </div>
          <div>
            <p class="tx-xs fw-semibold tc-slate-600 mb-2">Masker yang dipakai</p>
            <div class="stack-sm" style="gap:.375rem">${MASKS.map((m) => `<button class="mask-btn m-${m.id}" data-mask="${m.id}"><span>${m.label}</span><span class="eff">blokir ${(m.eff * 100).toFixed(0)}% PM2.5</span></button>`).join("")}</div>
          </div>
          <div class="r-2xl bgc-slate-50 bd p-3 stack-md" data-result></div>
          <p class="tx-10 tc-slate-300 lh-relaxed">Formula: EPA Exposure Factors Handbook (ventilasi), Berkeley Earth (rokok). Estimasi — kondisi aktual bervariasi.</p>
        </div>`;
      el.addEventListener("input", (e) => { if (e.target.matches("[data-hours]")) { calc.hours = Number(e.target.value); updateExposure(); } });
      el.addEventListener("click", (e) => {
        const a = e.target.closest("[data-activity]"); if (a) { calc.activity = a.dataset.activity; updateExposure(); }
        const m = e.target.closest("[data-mask]"); if (m) { calc.mask = m.dataset.mask; updateExposure(); }
      });
    }
    updateExposure();
  }
  function updateExposure() {
    const el = $("#exposure");
    const pm25 = calc.pm25;
    if (pm25 == null || !el.querySelector("[data-calc]")) return;
    const act = ACTIVITIES.find((a) => a.id === calc.activity);
    const mask = MASKS.find((m) => m.id === calc.mask);
    const vol = act.vent * calc.hours * 60 * 1e-3;
    const ug = pm25 * (1 - mask.eff) * vol;
    const cig = ug / CIG_DAILY_UG;
    el.querySelector("[data-hours-label]").textContent = `${calc.hours} jam`;
    el.querySelectorAll("[data-activity]").forEach((b) => b.classList.toggle("active", b.dataset.activity === calc.activity));
    el.querySelectorAll("[data-mask]").forEach((b) => b.classList.toggle("active", b.dataset.mask === calc.mask));
    const cigColor = cig < 0.2 ? "tc-emerald-600" : cig < 1 ? "tc-amber-600" : "tc-red-600";
    const box = ug < 5 ? "bgc-emerald-50 tc-emerald-700 bc-emerald-100" : ug < 200 ? "bgc-amber-50 tc-amber-700 bc-amber-100" : "bgc-red-50 tc-red-700 bc-red-100";
    el.querySelector("[data-result]").innerHTML = `
      <div class="row g-3">
        <div class="col-6 text-center">
          <p class="tx-10 fw-semibold tc-slate-400 upper-wide mb-1">PM2.5 masuk paru</p>
          <p class="tx-2xl fw-black tabular tc-slate-800 result-num">${ug < 1000 ? `${ug.toFixed(1)} µg` : `${(ug / 1000).toFixed(2)} mg`}</p>
          <p class="tx-10 tc-slate-400 mt-1">${act.vent} L/min × ${calc.hours}j × ${pm25.toFixed(0)} µg/m³${mask.eff > 0 ? ` × ${Math.round((1 - mask.eff) * 100)}%` : ""}</p>
        </div>
        <div class="col-6 text-center">
          <p class="tx-10 fw-semibold tc-slate-400 upper-wide mb-1">Setara rokok</p>
          <p class="tx-2xl fw-black tabular result-num ${cigColor}">${cig < 0.1 ? "< 0.1" : cig.toFixed(cig < 10 ? 1 : 0)}</p>
          <div class="d-flex align-items-center justify-content-center gap-1 mt-1">${ic("cigarette", 10, "tc-slate-300")}<p class="tx-10 tc-slate-400">batang rokok</p></div>
        </div>
      </div>
      <div class="r-xl px-3 py-2 tx-xs lh-relaxed fw-medium bd ${box}">${exposureRisk(ug, pm25, calc.mask)}</div>
      <p class="tx-10 tc-slate-300 lh-relaxed text-center">${ic("wind", 9, "me-1")}Volume napas: ${vol.toFixed(1)} m³ udara dalam ${calc.hours} jam</p>`;
  }

  /* ═════════════ 8. PETUNJUK ASAP ═════════════ */
  function renderSmoke(air) {
    const el = $("#smoke-hint");
    const hp = S.hotspots.envelope && S.hotspots.envelope.data;
    const id = PA.getCityId();
    const threat = hp ? hp.threat.find((t) => t.cityId === id) : undefined;
    // Klaster terdekat yang kota terdekatnya adalah kota ini (perbaikan: dulu hanya klaster pertama).
    const mine = hp ? hp.clusters.filter((c) => c.nearestCityId === id) : [];
    const nearestKm = mine.length ? Math.min(...mine.map((c) => c.nearestKm)) : null;
    const pm6 = ((air && air.hourly) || []).filter((h) => !h.forecast).slice(-6).map((h) => h.pm25);
    const hint = PA.smokeHint({ cityThreat: threat, nearestClusterKm: nearestKm, pm25Last6h: pm6 });
    el.innerHTML = !hint.show ? "" : `
      <div class="r-3xl bd bc-orange-200 bgc-orange-50 p-3 sh-sm">
        <div class="d-flex align-items-center gap-sm mb-2">${ic("flame", 15, "tc-orange-500")}<p class="tx-sm fw-bold tc-orange-700">Ada titik api di sekitar sini</p></div>
        <p class="tx-sm tc-orange-700 lh-relaxed">${esc(hint.message)}</p>
        <p class="tx-xs tc-orange-400 mt-2">Titik api dari satelit — belum tentu kebakaran yang terkonfirmasi. Simulasi arah asap sangat sederhana. <a class="tc-orange-600 fw-semibold" href="${PA.url("titik-api", { kota: id })}">Lihat peta →</a></p>
      </div>`;
  }

  /* ═════════════ 9. PRAKIRAAN BESOK ═════════════ */
  const STATUS_FRIENDLY = { NORMAL: "Aman", WASPADA: "Hati-hati", HYBRID: "Waspada", DARING_DARURAT: "Darurat" };
  const peakColor = (v) => (v == null ? "#94a3b8" : PA.ISPU_META[PA.ispuCategory(v)].color);
  function renderTomorrow(air, city) {
    const el = $("#tomorrow-card");
    const t = air && air.tomorrow;
    if (!t || PA.localHour(city.tz) < PA.SCHOOL_RULES.tomorrowPublishHour) { el.innerHTML = ""; return; }
    el.innerHTML = `
      <div class="pa-card d-flex align-items-center justify-content-between gap-lg" style="padding:1rem">
        <div class="d-flex align-items-center gap-md">
          <div class="r-2xl bgc-slate-50 bd d-flex align-items-center justify-content-center flex-shrink-0" style="width:2.5rem;height:2.5rem">${ic("calendar-days", 18, "tc-slate-400")}</div>
          <div><p class="tx-xs tc-slate-400 fw-medium">Prakiraan besok (${t.window})</p><p class="tx-sm fw-semibold tc-slate-800">${t.date}</p>
          ${t.peakIspu != null ? `<p class="tx-xs tc-slate-400">Puncak debu: ${t.peakIspu}</p>` : ""}</div>
        </div>
        <span class="tx-sm fw-bold px-3 py-1 r-xl text-white flex-shrink-0" style="background:${peakColor(t.peakIspu)}">${STATUS_FRIENDLY[t.status.code] || esc(t.status.label)}</span>
      </div>`;
  }

  /* ═════════════ 10. BACAKAN ═════════════ */
  let speaking = false;
  function renderRead(air, status) {
    const el = $("#read-aloud");
    if (!air || !("speechSynthesis" in window)) { el.innerHTML = ""; return; }
    el.innerHTML = `<button class="link-btn d-flex align-items-center gap-sm tx-sm tc-slate-500" data-read aria-label="${speaking ? "Hentikan bacaan" : "Bacakan status udara"}">
      ${ic(speaking ? "volume-x" : "volume-2", 16)}<span>${speaking ? "Hentikan" : "Bacakan"}</span></button>`;
    el.querySelector("[data-read]").onclick = () => {
      if (speaking) { speechSynthesis.cancel(); speaking = false; renderRead(air, status); return; }
      const city = PA.currentCity();
      const st = status || air.status;
      const u = new SpeechSynthesisUtterance(`Kualitas udara di ${city.name} saat ini ${air.ispuNow ? air.ispuNow.label : "tidak tersedia"}. Nilai ISPU ${air.ispuNow ? air.ispuNow.value : "tidak tersedia"}. Status sekolah: ${st.label}. ${st.reason}`);
      u.lang = "id-ID";
      u.onend = u.onerror = () => { speaking = false; renderRead(cityAir(), currentStatus()); };
      speechSynthesis.speak(u);
      speaking = true; renderRead(air, status);
    };
  }

  /* ═════════════ 11. GRAFIK 48 JAM (Chart.js) ═════════════ */
  let chart = null;
  // 📍 UBAH DI SINI: pita warna di grafik 48 jam
  const BANDS = [[0, 50, "BAIK"], [51, 100, "SEDANG"], [101, 200, "TIDAK_SEHAT"], [201, 300, "SANGAT_TIDAK_SEHAT"], [301, 500, "BERBAHAYA"]];
  const bandsPlugin = {
    id: "ispuBands",
    beforeDatasetsDraw(c) {
      const { ctx, chartArea: a, scales: { y } } = c;
      ctx.save();
      for (const [lo, hi, cat] of BANDS) {
        const top = y.getPixelForValue(Math.min(hi, y.max)), bottom = y.getPixelForValue(Math.max(lo, y.min));
        if (lo > y.max) continue;
        ctx.globalAlpha = 0.12; ctx.fillStyle = PA.ISPU_META[cat].color;
        ctx.fillRect(a.left, top, a.right - a.left, bottom - top);
      }
      ctx.restore();
    },
    afterDatasetsDraw(c, _args, opts) {
      if (opts.nowIndex == null || opts.nowIndex < 0) return;
      const { ctx, chartArea: a, scales: { x } } = c;
      const px = x.getPixelForValue(opts.nowIndex);
      ctx.save();
      ctx.strokeStyle = "#374151"; ctx.setLineDash([4, 2]); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(px, a.top); ctx.lineTo(px, a.bottom); ctx.stroke();
      ctx.setLineDash([]); ctx.fillStyle = "#374151"; ctx.font = "10px " + getComputedStyle(document.body).fontFamily;
      ctx.textAlign = "center"; ctx.fillText("kini", px, a.top + 10);
      ctx.restore();
    },
  };
  function renderChart(air) {
    const el = $("#ispu-chart");
    if (!air) {
      if (chart) { chart.destroy(); chart = null; }
      el.innerHTML = S.air.isLoading ? PA.skeleton("", "height:13rem") : "";
      return;
    }
    if (PA.modes.lowData) {
      if (chart) { chart.destroy(); chart = null; }
      const latest = [...air.hourly].reverse().find((h) => h.ispu != null && !h.forecast);
      el.innerHTML = `<div class="lowdata-note"><p class="fw-medium">Mode Hemat Data aktif — grafik disembunyikan.</p>${latest ? `<p class="mt-1">ISPU terakhir tercatat: ${latest.ispu} (${latest.time.slice(11, 16)} ${air.tzLabel})</p>` : ""}</div>`;
      return;
    }
    if (!window.Chart) { el.innerHTML = PA.skeleton("", "height:13rem"); return; }
    const labels = air.hourly.map((h) => h.time.slice(11, 16));
    const nowIndex = air.hourly.reduce((acc, h, i) => (!h.forecast ? i : acc), -1);
    const past = air.hourly.map((h) => (h.forecast ? null : h.ispu));
    // Prakiraan disambung dari titik terukur terakhir agar garis kontinu.
    const fc = air.hourly.map((h, i) => (h.forecast || i === nowIndex ? h.ispu : null));
    const tz = air.tzLabel;
    if (!chart || !el.querySelector("canvas")) {
      el.innerHTML = `<div class="chart-box"><canvas aria-label="Grafik ISPU 48 jam" role="img"></canvas></div>`;
      chart = new Chart(el.querySelector("canvas"), {
        type: "line",
        data: { labels, datasets: [
          { label: "Terukur", data: past, borderColor: "#374151", borderWidth: 2, pointRadius: 0, pointHoverRadius: 4, spanGaps: true, tension: 0.25 },
          { label: "Prakiraan", data: fc, borderColor: "#9ca3af", borderWidth: 2, borderDash: [4, 4], pointRadius: 0, pointHoverRadius: 4, spanGaps: true, tension: 0.25 },
        ] },
        options: {
          responsive: true, maintainAspectRatio: false, interaction: { mode: "index", intersect: false },
          animation: { duration: 900, easing: "easeOutQuart" },
          scales: {
            x: { ticks: { font: { size: 10 }, autoSkip: false, maxRotation: 0, callback(v, i) { return i % (this.chart.width < 520 ? 12 : 6) === 0 ? this.getLabelForValue(v) : ""; } }, grid: { color: "#e5e7eb", tickBorderDash: [3, 3] }, border: { dash: [3, 3] } },
            y: { min: 0, suggestedMax: 100, ticks: { font: { size: 10 } }, grid: { color: "#e5e7eb" }, border: { dash: [3, 3] } },
          },
          plugins: {
            legend: { position: "bottom", labels: { font: { size: 11 }, boxWidth: 18, boxHeight: 2 } },
            tooltip: { callbacks: { title: (items) => `${items[0].label} ${chart._tz}`, label: (it) => (it.raw != null ? `${it.dataset.label}: ISPU ${it.raw}` : "—") } },
            ispuBands: { nowIndex },
          },
        },
        plugins: [bandsPlugin],
      });
    } else {
      chart.data.labels = labels;
      chart.data.datasets[0].data = past;
      chart.data.datasets[1].data = fc;
      chart.options.plugins.ispuBands.nowIndex = nowIndex;
      chart.update();
    }
    chart._tz = tz;
  }

  /* ═════════════ 12. PETA PANAS PER JAM ═════════════ */
  const heatLevel = (v) => (v == null ? 0 : v <= 50 ? 1 : v <= 100 ? 2 : v <= 200 ? 3 : v <= 300 ? 4 : 5);
  const heatLabel = (v) => (v == null ? "Tidak ada data" : PA.ISPU_META[PA.ispuCategory(v)].label);
  const heatText = ["tc-slate-400", "tc-emerald-600", "tc-blue-600", "tc-amber-600", "tc-red-600", "tc-gray-800"];
  const heatBox = ["bgc-slate-50 bc-slate-100", "bgc-emerald-50 bc-emerald-100", "bgc-blue-50 bc-blue-100", "bgc-amber-50 bc-amber-100", "bgc-red-50 bc-red-100", "bgc-red-50 bc-red-100"];
  let heatCells = new Map(), heatSig = "", pinned = null;
  function renderHeatmap(air, city) {
    const el = $("#heatmap");
    if (!air || !air.hourly.length) { el.innerHTML = ""; heatSig = ""; return; }
    // Bangun ulang hanya bila data berubah — sel yang dipilih tetap terkunci saat auto-refresh.
    const sig = city.id + "|" + air.hourly.map((h) => `${h.time}:${h.ispu}:${h.forecast ? 1 : 0}`).join(",");
    if (sig === heatSig && el.querySelector(".heat-grid")) return;
    if (!heatSig.startsWith(city.id + "|")) pinned = null;
    heatSig = sig;
    heatCells = new Map();
    const days = [];
    for (const h of air.hourly) {
      const date = h.time.slice(0, 10), hour = parseInt(h.time.slice(11, 13), 10);
      if (!days.includes(date)) days.push(date);
      heatCells.set(`${date}-${hour}`, { date, hour, ispu: h.ispu, pm25: h.pm25, forecast: h.forecast, time: h.time.slice(11, 16) });
    }
    days.sort();
    const today = PA.localIso(new Date(), city.tz).slice(0, 10); // hari ini menurut zona waktu kota
    const legend = [["v1", "Baik"], ["v2", "Sedang"], ["v3", "Tdk Sehat"], ["v4", "Sgt Tdk Sehat"], ["v5", "Bahaya"], ["v0", "Tdk ada data"]];
    el.innerHTML = `
      <div class="pa-card stack-md">
        <div class="d-flex align-items-center justify-content-between">
          <p class="pa-card-label">Peta Panas ISPU per Jam</p>
          <span class="tx-10 tc-slate-400 bgc-slate-50 bd px-2 py-1 r-full">${esc(air.tzLabel)}</span>
        </div>
        <div class="d-flex align-items-center gap-xs flex-wrap">
          ${legend.map(([v, l]) => `<div class="d-flex align-items-center gap-1"><span class="heat-cell ${v}" style="flex:none;width:.625rem;height:.625rem;cursor:default"></span><span class="tx-10 tc-slate-400">${l}</span></div>`).join("")}
        </div>
        <div class="overflow-auto">
          <div class="heat-grid">
            <div class="d-flex mb-1" style="padding-left:4rem">
              ${Array.from({ length: 8 }, (_, i) => `<div class="text-center tx-9 tc-slate-400 fw-medium" style="width:12.5%">${String(i * 3).padStart(2, "0")}</div>`).join("")}
            </div>
            ${days.map((day) => `
              <div class="d-flex align-items-center gap-1 mb-1">
                <div class="tx-10 fw-semibold text-end pe-2 flex-shrink-0 ${day === today ? "tc-blue-600" : "tc-slate-400"}" style="width:3.5rem">${day === today ? "Hari ini" : day.slice(5)}</div>
                <div class="d-flex gap-px flex-1">
                  ${Array.from({ length: 24 }, (_, h) => { const c = heatCells.get(`${day}-${h}`); return `<button class="heat-cell v${heatLevel(c ? c.ispu : null)} ${c && c.forecast ? "fc" : ""}" data-cell="${day}-${h}" aria-label="${day} ${String(h).padStart(2, "0")}:00 — ISPU ${c && c.ispu != null ? c.ispu : "tidak ada data"}"></button>`; }).join("")}
                </div>
              </div>`).join("")}
          </div>
        </div>
        <div data-heat-detail><p class="tx-10 tc-slate-300 text-center">Sentuh sel untuk melihat detail · Warna lebih terang = prakiraan</p></div>
      </div>`;
    const detail = el.querySelector("[data-heat-detail]");
    const show = (key) => {
      el.querySelectorAll(".heat-cell.active").forEach((b) => b.classList.remove("active"));
      const c = key && heatCells.get(key);
      if (!c) { detail.innerHTML = `<p class="tx-10 tc-slate-300 text-center">Sentuh sel untuk melihat detail · Warna lebih terang = prakiraan</p>`; return; }
      el.querySelector(`[data-cell="${key}"]`).classList.add("active");
      const lv = heatLevel(c.ispu);
      detail.innerHTML = `
        <div class="r-2xl px-3 py-2 bd d-flex align-items-center gap-md ${heatBox[lv]}" style="animation:pa-pop-in .15s ease-out">
          <div class="flex-1">
            <p class="tx-sm fw-bold ${heatText[lv]}">${c.date} ${c.time} ${esc(air.tzLabel)}</p>
            <p class="tx-xs tc-slate-500">ISPU ${c.ispu == null ? "—" : c.ispu} · ${heatLabel(c.ispu)}${c.pm25 != null ? ` · PM2.5 ${c.pm25.toFixed(1)} µg/m³` : ""}</p>
            ${c.forecast ? `<p class="tx-10 tc-slate-400 mt-1">Prakiraan (belum terukur)</p>` : ""}
          </div>
          ${c.ispu != null ? `<span class="tx-2xl fw-black tabular ${heatText[lv]}">${c.ispu}</span>` : ""}
        </div>`;
    };
    el.querySelectorAll("[data-cell]").forEach((b) => {
      const k = b.dataset.cell;
      b.addEventListener("mouseenter", () => show(k));
      b.addEventListener("focus", () => show(k));
      b.addEventListener("mouseleave", () => show(pinned));
      b.addEventListener("blur", () => show(pinned));
      b.addEventListener("click", () => { pinned = pinned === k ? null : k; show(pinned); });
    });
    if (pinned && heatCells.has(pinned)) show(pinned);
  }

  /* ═════════════ 13. KOMPAS ANGIN ═════════════ */
  const WC = { SIZE: 180, C: 90, RO: 78, RT: 72, RI: 58 };
  const wpolar = (r, deg) => polar(WC.C, WC.C, r, deg - 90);
  const CIRC = 2 * Math.PI * WC.RO;
  function renderCompass(w) {
    const el = $("#wind-compass");
    const from = w ? w.windFromDeg : null, kmh = w ? w.windKmh : null, rh = w ? w.rh : null, temp = w ? w.temp : null;
    if (!el.querySelector("svg")) {
      const DIRS = ["U", "TL", "T", "TG", "S", "BD", "B", "BL"];
      const tip = wpolar(WC.RI - 6, 0), b1 = wpolar(14, 135), b2 = wpolar(14, -135);
      el.innerHTML = `
        <div class="pa-card stack-md">
          <p class="pa-card-label">Angin &amp; Cuaca</p>
          <div class="d-flex align-items-center gap-lg">
            <div class="flex-shrink-0">
              <svg width="${WC.SIZE}" height="${WC.SIZE}" viewBox="0 0 ${WC.SIZE} ${WC.SIZE}" aria-label="Kompas angin" style="max-width:42vw;height:auto">
                <circle cx="90" cy="90" r="${WC.RO}" fill="none" stroke="#f1f5f9" stroke-width="6"/>
                <circle data-ring class="wind-ring" cx="90" cy="90" r="${WC.RO}" fill="none" stroke="#e2e8f0" stroke-width="6" stroke-linecap="round" stroke-dasharray="${CIRC}" stroke-dashoffset="${CIRC}" transform="rotate(-90 90 90)"/>
                <circle cx="90" cy="90" r="${WC.RI}" fill="#f8fafc" stroke="#e2e8f0" stroke-width="1"/>
                ${[0, 45, 90, 135, 180, 225, 270, 315].map((b, i) => { const o = wpolar(WC.RT, b), n = wpolar(WC.RT - (i % 2 === 0 ? 7 : 4), b), l = wpolar(WC.RT + 10, b); return `<line x1="${o.x}" y1="${o.y}" x2="${n.x}" y2="${n.y}" stroke="${i % 2 === 0 ? "#94a3b8" : "#cbd5e1"}" stroke-width="${i % 2 === 0 ? 2 : 1}"/>${i % 2 === 0 ? `<text x="${l.x}" y="${l.y}" text-anchor="middle" dominant-baseline="middle" font-size="9" font-weight="700" fill="#94a3b8">${DIRS[i]}</text>` : ""}`; }).join("")}
                <g data-arrow class="wind-arrow" style="opacity:0"><polygon points="${tip.x},${tip.y} ${b1.x},${b1.y} ${b2.x},${b2.y}" fill="#3b82f6" opacity="0.9"/><circle cx="90" cy="90" r="4" fill="#3b82f6"/></g>
                <text data-speed x="90" y="84" text-anchor="middle" font-size="18" font-weight="900" fill="#1e293b"></text>
                <text data-unit x="90" y="100" text-anchor="middle" font-size="9" font-weight="600" fill="#94a3b8">km/jam</text>
              </svg>
            </div>
            <div class="stack-md flex-1" data-wind-stats></div>
          </div>
          <div data-wind-smoke></div>
          <div data-wind-spark></div>
          <p class="tx-10 tc-slate-300">Sumber: Open-Meteo · Arah = dari mana angin datang</p>
        </div>`;
    }
    const ring = el.querySelector("[data-ring]");
    const frac = kmh != null ? Math.min(kmh / 60, 1) : 0;
    const ringColor = kmh == null ? "#e2e8f0" : kmh < 12 ? "#22c55e" : kmh < 25 ? "#f59e0b" : "#ef4444";
    requestAnimationFrame(() => { ring.setAttribute("stroke-dashoffset", CIRC * (1 - frac)); ring.setAttribute("stroke", ringColor); });
    const arrow = el.querySelector("[data-arrow]");
    if (from != null) {
      arrow.style.opacity = "1";
      // Rotasi kumulatif agar jarum berputar lewat jalur terpendek.
      const target = (from + 180) % 360;
      const prev = Number(arrow.dataset.rot || target);
      let delta = ((target - (prev % 360)) + 540) % 360 - 180;
      const rot = arrow.dataset.rot ? prev + delta : target;
      arrow.dataset.rot = rot;
      requestAnimationFrame(() => { arrow.style.transform = `rotate(${rot}deg)`; });
    } else arrow.style.opacity = "0";
    el.querySelector("[data-speed]").textContent = kmh != null ? Math.round(kmh) : "—";
    el.querySelector("[data-unit]").style.display = kmh != null ? "" : "none";
    const label = from != null ? PA.compassName(from) : null;
    const beaufort = kmh == null ? null : kmh < 1 ? "Tenang" : kmh < 6 ? "Angin sepoi" : kmh < 12 ? "Angin lemah" : kmh < 20 ? "Angin sedang" : kmh < 29 ? "Angin agak kencang" : kmh < 39 ? "Angin kencang" : "Angin sangat kencang";
    el.querySelector("[data-wind-stats]").innerHTML = `
      ${label ? `<div><p class="tx-10 fw-semibold tc-slate-400 upper-wide">Arah angin dari</p><p class="tx-base fw-black tc-slate-800 capitalize">${label}</p>${beaufort ? `<p class="tx-xs tc-slate-400">${beaufort}</p>` : ""}</div>` : ""}
      ${temp != null ? `<div><p class="tx-10 fw-semibold tc-slate-400 upper-wide">Suhu</p><p class="tx-base fw-black tc-slate-800">${Math.round(temp)}°C</p></div>` : ""}
      ${rh != null ? `<div><p class="tx-10 fw-semibold tc-slate-400 upper-wide">Kelembaban</p><p class="tx-base fw-black tc-slate-800">${Math.round(rh)}%</p><p class="tx-10 tc-slate-400">${rh < 40 ? "Kering — debu mudah beterbangan" : rh < 70 ? "Normal" : "Lembab — sedikit menekan debu"}</p></div>` : ""}
      ${!w ? PA.skeleton("", "height:4rem") : ""}`;
    el.querySelector("[data-wind-smoke]").innerHTML = from != null && kmh != null && kmh >= 2 ? `
      <div class="r-2xl bgc-blue-50 bd bc-blue-100 px-3 py-2">
        <p class="tx-xs fw-semibold tc-blue-700">Asap bergerak ke arah ${PA.compassName((from + 180) % 360)}</p>
        <p class="tx-10 tc-slate-500 mt-1">Angin dari ${label} artinya asap terbawa ke arah sebaliknya.${kmh < 10 ? " Kecepatan rendah — asap bisa menumpuk di sekitar sumber." : ""}${kmh >= 25 ? " Kecepatan tinggi — asap menyebar lebih cepat tapi juga lebih jauh." : ""}</p>
      </div>` : "";
    const hw = w && w.hourlyWind ? w.hourlyWind.slice(-24) : [];
    const sp = el.querySelector("[data-wind-spark]");
    if (hw.length > 1) {
      const maxV = Math.max(...hw.map((h) => h.windKmh), 10), W = 240, H = 40;
      const pts = hw.map((h, i) => `${((i / (hw.length - 1)) * W).toFixed(1)},${(H - (h.windKmh / maxV) * (H - 4) - 2).toFixed(1)}`).join(" ");
      sp.innerHTML = `
        <p class="tx-10 fw-semibold tc-slate-400 upper-wide mb-2">Kecepatan angin 24 jam terakhir</p>
        <svg viewBox="0 0 ${W} ${H}" class="w-100" style="height:2.5rem" preserveAspectRatio="none" aria-label="Grafik kecepatan angin">
          <polyline points="${pts}" fill="none" stroke="#3b82f6" stroke-width="1.5" stroke-linejoin="round" vector-effect="non-scaling-stroke" style="stroke-dasharray:600;stroke-dashoffset:600;animation:pa-draw 1.2s ease-out forwards"/>
          <line x1="0" y1="2" x2="${W}" y2="2" stroke="#e2e8f0" stroke-width="1" stroke-dasharray="4 4"/>
        </svg>
        <div class="d-flex justify-content-between tx-9 tc-slate-300 mt-1"><span>${hw[0].time.slice(11, 16)}</span><span>${maxV.toFixed(0)} km/j maks</span><span>${hw[hw.length - 1].time.slice(11, 16)}</span></div>`;
    } else sp.innerHTML = "";
  }

  /* ═════════════ 14. RINGKASAN 24 JAM ═════════════ */
  function renderTrend(air) {
    const el = $("#trend-summary");
    if (!air || !air.hourly.length) { el.innerHTML = ""; return; }
    const obs = air.hourly.filter((h) => !h.forecast && h.ispu != null);
    let trend = null;
    if (obs.length >= 6) {
      const vals = obs.map((h) => h.ispu), mid = Math.floor(vals.length / 2);
      const avg = (a) => a.reduce((s, v) => s + v, 0) / a.length;
      const first = avg(vals.slice(0, mid)), second = avg(vals.slice(mid)), diff = second - first;
      const pct = first > 0 ? Math.abs(diff / first) * 100 : 0;
      trend = pct < 5 ? { dir: "flat", label: "Stabil" } : diff > 0 ? { dir: "up", label: `Naik ${Math.round(pct)}%` } : { dir: "down", label: `Turun ${Math.round(pct)}%` };
    }
    const peak = obs.length ? obs.reduce((b, h) => (h.ispu > b.ispu ? h : b)) : null;
    const low = obs.length ? obs.reduce((b, h) => (h.ispu < b.ispu ? h : b)) : null;
    const unhealthy = air.hourly.filter((h) => !h.forecast && (h.ispu || 0) > 100).length;
    const danger = air.hourly.filter((h) => !h.forecast && (h.ispu || 0) > 200).length;
    const tIcon = trend && trend.dir === "up" ? "trending-up" : trend && trend.dir === "down" ? "trending-down" : "minus";
    const tColor = trend && trend.dir === "up" ? "tc-red-500" : trend && trend.dir === "down" ? "tc-emerald-500" : "tc-slate-400";
    const tile = (on, c, title, value, sub) => `
      <div class="col-6"><div class="stat-tile h-100 ${on ? `bgc-${c}-50 bc-${c}-100` : "bgc-slate-50 bc-slate-100"}">
        <p class="tx-10 fw-semibold upper-wide mb-1 ${on ? `tc-${c}-400` : "tc-slate-400"}">${title}</p>
        <p class="tx-base fw-black tabular ${on ? `tc-${c}-600` : "tc-slate-600"}">${value}</p>
        <p class="tx-xs ${on ? `tc-${c}-400` : "tc-slate-400"}">${sub}</p>
      </div></div>`;
    el.innerHTML = `
      <div class="pa-card stack-md">
        <p class="pa-card-label">Ringkasan 24 Jam Terakhir</p>
        ${trend ? `<div class="d-flex align-items-center gap-sm">${ic(tIcon, 18, tColor)}<span class="tx-sm fw-bold ${tColor}">${trend.label}</span><span class="tx-xs tc-slate-400">dibanding paruh waktu sebelumnya</span></div>` : ""}
        <div class="row g-2">
          ${peak ? tile(true, "red", "Jam Terburuk", peak.time.slice(11, 16), `ISPU ${peak.ispu}`) : ""}
          ${low ? tile(true, "emerald", "Jam Terbaik", low.time.slice(11, 16), `ISPU ${low.ispu}`) : ""}
          ${tile(unhealthy > 0, "amber", "Jam Tidak Sehat", unhealthy, `dari ${obs.length} jam data`)}
          ${tile(danger > 0, "rose", "Jam Darurat", danger, "ISPU &gt; 200")}
        </div>
        ${low ? `<div class="r-2xl bgc-blue-50 bd bc-blue-100 px-3 py-2"><p class="tx-xs fw-semibold tc-blue-700">Waktu terbaik keluar hari ini: sekitar pukul ${low.time.slice(11, 16)}</p><p class="tx-10 tc-slate-400 mt-1">Berdasarkan ISPU terendah dalam 24 jam terakhir. Kondisi bisa berubah — pantau terus.</p></div>` : ""}
        <p class="tx-10 tc-slate-300 lh-relaxed">Sumber: Open-Meteo CAMS model atmosfer 40 km. Estimasi, bukan alat ukur langsung.</p>
      </div>`;
  }

  /* ═════════════ 15. REKAP BULANAN ═════════════ */
  let monthlyUnsub = null;
  const mColor = (v) => (v <= 50 ? "#16a34a" : v <= 100 ? "#2563eb" : v <= 200 ? "#d97706" : v <= 300 ? "#dc2626" : "#0f172a");
  const mBg = (v) => (v <= 50 ? "bgc-emerald-50 bc-emerald-100" : v <= 100 ? "bgc-blue-50 bc-blue-100" : v <= 200 ? "bgc-amber-50 bc-amber-100" : v <= 300 ? "bgc-red-50 bc-red-100" : "bgc-gray-100 bc-gray-200");
  const mLabel = (v) => (v <= 50 ? "Baik" : v <= 100 ? "Sedang" : v <= 200 ? "Tidak Sehat" : v <= 300 ? "Sgt Tdk Sehat" : "Berbahaya");
  function bindMonthly(cityId) {
    if (monthlyUnsub) monthlyUnsub();
    monthlyUnsub = PA.monthly(cityId).subscribe((st) => renderMonthly(st));
  }
  function renderMonthly(st) {
    const el = $("#monthly-recap");
    if (st.isLoading && !st.envelope) {
      el.innerHTML = `<div class="pa-card"><div class="skeleton mb-3" style="height:1rem;width:10rem"></div><div class="row g-2">${[0, 1, 2].map(() => `<div class="col-4"><div class="skeleton" style="height:7rem"></div></div>`).join("")}</div></div>`;
      return;
    }
    const data = st.envelope && st.envelope.data;
    if (!data || !data.length) { el.innerHTML = ""; return; }
    const months = data.slice(-3), latest = months[months.length - 1], prev = months[months.length - 2];
    const trend = prev && latest ? (latest.avgIspu > prev.avgIspu + 5 ? "up" : latest.avgIspu < prev.avgIspu - 5 ? "down" : "flat") : "flat";
    const tIcon = trend === "up" ? "trending-up" : trend === "down" ? "trending-down" : "minus";
    const tColor = trend === "up" ? "tc-red-500" : trend === "down" ? "tc-emerald-500" : "tc-slate-400";
    const tLabel = trend === "up" ? "Memburuk dari bulan lalu" : trend === "down" ? "Membaik dari bulan lalu" : "Stabil dari bulan lalu";
    const maxAvg = Math.max(...months.map((m) => m.avgIspu), 50);
    el.innerHTML = `
      <div class="pa-card stack">
        <div class="d-flex align-items-center justify-content-between">
          <div class="d-flex align-items-center gap-sm">${ic("calendar", 14, "tc-slate-400")}<p class="pa-card-label">Rekap Bulanan</p></div>
          <div class="d-flex align-items-center gap-xs">${ic(tIcon, 14, tColor)}<span class="tx-xs fw-semibold ${tColor}">${tLabel}</span></div>
        </div>
        <div class="row g-2">
          ${months.map((m, i) => { const c = mColor(m.avgIspu), isL = i === months.length - 1; return `
            <div class="col-4"><div class="month-card h-100 ${mBg(m.avgIspu)} ${isL ? "latest" : ""}" style="${isL ? `color:${c}` : ""}">
              <div><p class="tx-10 fw-bold tc-slate-500 upper-wide">${m.label}</p>${isL ? `<span class="tx-9 bgc-slate-800 text-white px-2 r-full fw-bold">Terbaru</span>` : ""}</div>
              <div><p class="tx-10 tc-slate-400 fw-medium">Rata-rata ISPU</p><p class="tx-xl fw-black tabular lh-tight" style="color:${c}">${m.avgIspu}</p><p class="tx-10 fw-semibold" style="color:${c}">${mLabel(m.avgIspu)}</p></div>
              <div class="month-bar"><div data-w="${(m.avgIspu / maxAvg) * 100}" style="background:${c}"></div></div>
              <div class="d-flex flex-column" style="gap:2px">
                <p class="tx-9 tc-slate-400">Maks: <span class="fw-bold tc-slate-600">${m.maxIspu}</span></p>
                <p class="tx-9 tc-slate-400">PM2.5 avg: <span class="fw-bold tc-slate-600">${m.avgPm25} µg</span></p>
                ${m.hoursAbove100 > 0 ? `<p class="tx-9 tc-amber-500 fw-semibold">${m.hoursAbove100}j tdk sehat</p>` : ""}
                ${m.hoursAbove200 > 0 ? `<p class="tx-9 tc-red-500 fw-semibold">${m.hoursAbove200}j darurat</p>` : ""}
              </div>
            </div></div>`; }).join("")}
        </div>
        ${prev && latest ? `<div class="r-2xl px-3 py-2 tx-xs lh-relaxed bd ${trend === "up" ? "bgc-red-50 bc-red-100 tc-red-700" : trend === "down" ? "bgc-emerald-50 bc-emerald-100 tc-emerald-700" : "bgc-slate-50 bc-slate-100 tc-slate-600"}">
          ${trend === "up" ? `⚠️ Kualitas udara bulan ini (rata-rata ISPU ${latest.avgIspu}) lebih buruk ${latest.avgIspu - prev.avgIspu} poin dari ${prev.label} (${prev.avgIspu}).` : trend === "down" ? `✅ Kualitas udara membaik ${prev.avgIspu - latest.avgIspu} poin dari ${prev.label} (${prev.avgIspu}) ke ${latest.label} (${latest.avgIspu}).` : `📊 Kualitas udara relatif stabil antara ${prev.label} (${prev.avgIspu}) dan ${latest.label} (${latest.avgIspu}).`}
        </div>` : ""}
        <p class="tx-10 tc-slate-300 lh-relaxed">Sumber: Open-Meteo CAMS historis · Data realtime diperbarui setiap jam · Estimasi model atmosfer 40 km</p>
      </div>`;
    requestAnimationFrame(() => requestAnimationFrame(() => el.querySelectorAll("[data-w]").forEach((b) => { b.style.width = b.dataset.w + "%"; })));
  }

  /* ═════════════ 16. KOTA LAIN ═════════════ */
  let othersExpanded = false;
  const oColor = (v) => (v == null ? "#94a3b8" : v <= 50 ? "#22c55e" : v <= 100 ? "#3b82f6" : v <= 200 ? "#f59e0b" : v <= 300 ? "#ef4444" : "#1e1e1e");
  const oLabel = (v) => (v == null ? "—" : v <= 50 ? "Baik" : v <= 100 ? "Sedang" : v <= 200 ? "Tdk Sehat" : v <= 300 ? "Sgt Tdk Sehat" : "Berbahaya");
  const oDot = (v) => (v == null ? "bgc-slate-200" : v <= 50 ? "bgc-emerald-400" : v <= 100 ? "bgc-blue-400" : v <= 200 ? "bgc-amber-400" : v <= 300 ? "bgc-red-500" : "bgc-gray-900");
  function renderOthers() {
    const el = $("#other-cities");
    const all = S.air.envelope ? S.air.envelope.data : null;
    const id = PA.getCityId();
    const enriched = PA.CITIES.filter((c) => c.id !== id).map((c) => ({ c, a: all && all.find((x) => x.cityId === c.id) }))
      .sort((x, y) => ((y.a && y.a.ispuNow ? y.a.ispuNow.value : -1) - (x.a && x.a.ispuNow ? x.a.ispuNow.value : -1)));
    const loaded = enriched.filter((x) => x.a && x.a.ispuNow);
    const val = (x) => x.a.ispuNow.value;
    const dangerous = loaded.filter((x) => val(x) > 200).length;
    const unhealthy = loaded.filter((x) => val(x) > 100 && val(x) <= 200).length;
    const avg = loaded.length ? Math.round(loaded.reduce((s, x) => s + val(x), 0) / loaded.length) : null;
    const shown = othersExpanded ? enriched : enriched.slice(0, 8);
    el.innerHTML = `
      <div class="d-flex flex-column gap-10">
        <div class="d-flex align-items-center justify-content-between"><p class="pa-card-label">Kondisi Kota Lain</p><span class="tx-10 tc-slate-400">${loaded.length}/${PA.CITIES.length - 1} kota</span></div>
        ${loaded.length ? `<div class="d-flex gap-xs">
          <div class="flex-1 r-xl bgc-slate-50 bd px-2 py-1 text-center"><p class="tx-sm fw-black tc-slate-700 tabular">${avg == null ? "—" : avg}</p><p class="tx-9 tc-slate-400">Rata-rata</p></div>
          <div class="flex-1 r-xl bgc-amber-50 bd bc-amber-100 px-2 py-1 text-center"><p class="tx-sm fw-black tc-amber-600 tabular">${unhealthy}</p><p class="tx-9 tc-amber-500">Tdk Sehat</p></div>
          <div class="flex-1 r-xl bgc-red-50 bd bc-red-100 px-2 py-1 text-center"><p class="tx-sm fw-black tc-red-600 tabular">${dangerous}</p><p class="tx-9 tc-red-500">Berbahaya</p></div>
        </div>` : ""}
        <div class="city-lines">
          ${shown.map(({ c, a }) => { const v = a && a.ispuNow ? a.ispuNow.value : null; return `
            <button class="city-line" data-city="${c.id}">
              <span class="dot ${oDot(v)}"></span>
              <div class="flex-1"><p class="tx-sm fw-semibold tc-slate-800 text-truncate lh-tight">${esc(c.name)}</p><p class="tx-10 tc-slate-400 text-truncate lh-none">${esc(c.province)}</p></div>
              ${v != null ? `<div class="text-end flex-shrink-0"><span class="tx-sm fw-black tabular" style="color:${oColor(v)}">${v}</span><p class="tx-9 tc-slate-400 lh-none">${oLabel(v)}</p></div>` : `<span class="tx-xs tc-slate-300">—</span>`}
            </button>`; }).join("")}
        </div>
        <button class="link-btn d-flex align-items-center justify-content-center gap-1 tx-xs fw-semibold tc-blue-500 py-1" data-toggle-others>
          ${othersExpanded ? `${ic("chevron-up", 13)} Sembunyikan` : `${ic("chevron-down", 13)} Lihat semua ${enriched.length} kota`}
        </button>
      </div>`;
  }

  /* ═════════════ orkestrasi render ═════════════ */
  const currentStatus = () => { const a = cityAir(); return a ? (PA.modes.vulnerable ? a.statusVulnerable : a.status) : undefined; };
  let rafPending = false;
  function renderAll() {
    if (rafPending) return;
    rafPending = true;
    requestAnimationFrame(() => {
      rafPending = false;
      const city = PA.currentCity(), air = cityAir(), w = cityWeather(), status = currentStatus();
      document.title = `Udara ${city.name} — PyroAlert Karhutla '26`;
      renderHero(air); renderPills(air, w); renderShare(air); renderGauge(air);
      renderAction(status, w, PA.modes.vulnerable, city.name);
      renderHealth(air, w); renderExposure(air ? air.pm25 : null); renderSmoke(air);
      renderTomorrow(air, city); renderRead(air, status);
      renderChart(air); renderHeatmap(air, city); renderCompass(w); renderTrend(air); renderOthers();
    });
  }

  PA.initShell();
  PA.air.subscribe((st) => { S.air = st; renderAll(); });
  PA.weather.subscribe((st) => { S.weather = st; renderAll(); });
  PA.hotspots.subscribe((st) => { S.hotspots = st; renderAll(); });
  bindMonthly(PA.getCityId());
  document.addEventListener("pa:city", () => { bindMonthly(PA.getCityId()); if (speaking) { speechSynthesis.cancel(); speaking = false; } renderAll(); window.scrollTo({ top: 0, behavior: "smooth" }); });
  document.addEventListener("pa:modes", renderAll);
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-retry-air]")) PA.air.retry();
    if (e.target.closest("[data-toggle-others]")) { othersExpanded = !othersExpanded; renderOthers(); }
    if (e.target.closest("[data-open-share]")) { const a = cityAir(); if (a && PA.ShareCard) PA.ShareCard.open(PA.currentCity(), a, cityWeather()); }
  });
  // Grafik dimuat 'defer' — pastikan digambar saat library siap.
  if (!window.Chart) window.addEventListener("load", renderAll);
})(window.PA);
