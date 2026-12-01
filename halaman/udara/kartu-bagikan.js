/* ============================================================
 * HALAMAN UDARA — KARTU BAGIKAN (kanvas animasi 1080×1920 + video/PNG/WA)
 * 1. Rekam animasi 15 dtk → MP4/WebM  2. Bagikan via menu OS  3. Cadangan: unduh file
 * 📍 Warna tema per kategori: THEME · teks caption: buildCaption()
 * ============================================================ */
(function (PA) {
  "use strict";
  const { esc, ic } = PA;

  // Polyfill roundRect untuk peramban lama.
  if (typeof CanvasRenderingContext2D !== "undefined" && !CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
      const rr = Math.min(r, w / 2, h / 2);
      this.moveTo(x + rr, y); this.arcTo(x + w, y, x + w, y + h, rr); this.arcTo(x + w, y + h, x, y + h, rr);
      this.arcTo(x, y + h, x, y, rr); this.arcTo(x, y, x + w, y, rr);
    };
  }

  /* ── Tema — tanpa emoji, murni warna ── */
  // 📍 UBAH DI SINI: warna tema kartu bagikan per kategori ISPU
  const THEME = {
    BAIK: { dark: "#0a1f0a", mid: "#14532d", light: "#22c55e", accent: "#4ade80", accentGlow: "rgba(74,222,128,0.4)", rgb: [74, 222, 128], label: "BAIK", statusWord: "AMAN" },
    SEDANG: { dark: "#05132e", mid: "#1e3a5f", light: "#3b82f6", accent: "#60a5fa", accentGlow: "rgba(96,165,250,0.4)", rgb: [96, 165, 250], label: "SEDANG", statusWord: "WASPADA" },
    TIDAK_SEHAT: { dark: "#1c0d00", mid: "#7c2d12", light: "#f97316", accent: "#fb923c", accentGlow: "rgba(251,146,60,0.5)", rgb: [251, 146, 60], label: "TIDAK SEHAT", statusWord: "BERBAHAYA" },
    SANGAT_TIDAK_SEHAT: { dark: "#1a0000", mid: "#7f1d1d", light: "#dc2626", accent: "#f87171", accentGlow: "rgba(248,113,113,0.5)", rgb: [248, 113, 113], label: "SGT TDK SEHAT", statusWord: "SANGAT BERBAHAYA" },
    BERBAHAYA: { dark: "#000000", mid: "#0f172a", light: "#475569", accent: "#f43f5e", accentGlow: "rgba(244,63,94,0.6)", rgb: [244, 63, 94], label: "BERBAHAYA", statusWord: "KRISIS" },
  };
  const FB = THEME.SEDANG;
  const SCHOOL_S = { NORMAL: "Normal", WASPADA: "Waspada", HYBRID: "Hybrid", DARING_DARURAT: "Darurat" };
  const CW = 1080, CH = 1920;
  const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif";

  function publicLink(cityId) {
    const local = /^https?:$/.test(location.protocol) && !/^(localhost|127\.0\.0\.1)$/.test(location.hostname);
    if (local) return new URL(PA.url("udara", { kota: cityId }), location.href).href;
    return `https://${PA.SETTINGS.PUBLIC_URL}/halaman/udara/udara.html?kota=${cityId}`;
  }
  const shortLink = (cityId) => publicLink(cityId).replace(/^https?:\/\//, "");
  const shortHost = () => shortLink("x").split("/")[0];

  function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); c.closePath(); }

  /* ── Lidah api ── */
  function fl(c, cx, by, sc, t, accent) {
    const fw = 28 * sc, fh = 60 * sc, w = Math.sin(t * 2.8) * 5 * sc;
    c.save(); c.beginPath();
    c.moveTo(cx, by);
    c.bezierCurveTo(cx - fw * .6, by - fh * .38, cx - fw * .3 + w, by - fh * .76, cx, by - fh);
    c.bezierCurveTo(cx + fw * .3 - w, by - fh * .76, cx + fw * .6, by - fh * .38, cx, by);
    const g = c.createLinearGradient(cx, by, cx, by - fh);
    g.addColorStop(0, "rgba(255,100,0,.9)"); g.addColorStop(.4, accent + "cc"); g.addColorStop(1, "rgba(255,255,180,.4)");
    c.fillStyle = g; c.fill(); c.restore();
    c.save(); c.beginPath();
    const w2 = Math.sin(t * 3.2 + 1) * 3 * sc;
    c.moveTo(cx, by - 4 * sc);
    c.bezierCurveTo(cx - fw * .3, by - fh * .44, cx - fw * .12 + w2, by - fh * .74, cx, by - fh * .88);
    c.bezierCurveTo(cx + fw * .12 - w2, by - fh * .74, cx + fw * .3, by - fh * .44, cx, by - 4 * sc);
    const g2 = c.createLinearGradient(cx, by - fh * .88, cx, by);
    g2.addColorStop(0, "rgba(255,255,200,.9)"); g2.addColorStop(1, "rgba(255,180,0,.3)");
    c.fillStyle = g2; c.fill(); c.restore();
  }

  /* ── Karakter ber-N95 yang bergerak sesuai kategori ──
   *  BAIK: memantul + melambai · SEDANG: satu tangan waspada · TIDAK_SEHAT: tangan menyilang
   *  SANGAT_TIDAK_SEHAT: panik, tangan ke atas · BERBAHAYA: jongkok melindungi diri */
  function drawChar(c, cx, baseY, cat, s, t = 0) {
    const shirt = { BAIK: "#22c55e", SEDANG: "#3b82f6", TIDAK_SEHAT: "#ea580c", SANGAT_TIDAK_SEHAT: "#dc2626", BERBAHAYA: "#1e293b" };
    const sc = shirt[cat] || "#3b82f6";
    const skin = "#f5c5a0", hair = "#1e293b";
    const bW = 88 * s, bH = 108 * s, hR = 50 * s;
    let bodyBob = 0, headTilt = 0, eyeBlink = 0, armPhase = 0, crouchAmt = 0, bounceAmt = 0;
    const loop = t % (Math.PI * 2);
    if (cat === "BAIK") {
      bodyBob = Math.sin(t * 2) * 8 * s; bounceAmt = Math.abs(Math.sin(t * 2)) * 6 * s; armPhase = t * 1.2;
      eyeBlink = loop > 5.8 && loop < 6.1 ? 1 : 0; headTilt = Math.sin(t * .8) * .06;
    } else if (cat === "SEDANG") {
      bodyBob = Math.sin(t * 1.5) * 5 * s; armPhase = Math.sin(t * .9) * 0.5; eyeBlink = loop > 5.9 && loop < 6.0 ? 1 : 0; headTilt = Math.sin(t * .5) * .04;
    } else if (cat === "TIDAK_SEHAT") {
      bodyBob = Math.sin(t * 1.2) * 4 * s; headTilt = Math.sin(t * .6) * .08; armPhase = Math.sin(t * .7) * 0.4; eyeBlink = loop > 4 && loop < 4.15 ? 1 : 0;
    } else if (cat === "SANGAT_TIDAK_SEHAT") {
      bodyBob = Math.sin(t * 3) * 12 * s; bounceAmt = Math.abs(Math.sin(t * 3)) * 10 * s; armPhase = t * 2.5;
      headTilt = Math.sin(t * 2.2) * .12; eyeBlink = loop > 2 && loop < 2.2 ? 1 : 0;
    } else {
      crouchAmt = (1 + Math.sin(t * .6)) * .5 * 20 * s; bodyBob = -crouchAmt; armPhase = Math.sin(t * .4) * 0.3;
      headTilt = Math.sin(t * .3) * .05; eyeBlink = loop > 3.5 && loop < 3.65 ? 1 : 0;
    }
    const aY = baseY - bodyBob - bounceAmt;
    const headY = aY - bH * (1 - crouchAmt / 80) - hR - 4 * s;

    c.save(); c.globalAlpha = .12 * (1 - bounceAmt / 50); c.fillStyle = "#000"; c.beginPath();
    c.ellipse(cx, baseY + 10 * s, 54 * s * (1 + bounceAmt / 60), 10 * s, 0, 0, Math.PI * 2); c.fill(); c.restore();

    const legLen = (bH - crouchAmt) * .45;
    c.save(); c.strokeStyle = "#1e293b"; c.lineWidth = 20 * s; c.lineCap = "round";
    [-28 * s, 28 * s].forEach((ox) => {
      c.beginPath(); c.moveTo(cx + ox, aY - 8 * s); c.lineTo(cx + ox, aY + legLen); c.stroke();
      c.fillStyle = "#334155"; c.beginPath();
      c.ellipse(cx + ox + (ox > 0 ? 9 : -9) * s, aY + legLen + 8 * s, 18 * s, 9 * s, ox > 0 ? .2 : -.2, 0, Math.PI * 2); c.fill();
    }); c.restore();

    const bodyH = bH - crouchAmt * .4;
    c.save(); c.fillStyle = sc; c.beginPath();
    c.moveTo(cx - bW / 2, aY);
    c.quadraticCurveTo(cx - bW / 2 - 8 * s, aY - bodyH * .4, cx - bW / 2 + 10 * s, aY - bodyH);
    c.lineTo(cx + bW / 2 - 10 * s, aY - bodyH);
    c.quadraticCurveTo(cx + bW / 2 + 8 * s, aY - bodyH * .4, cx + bW / 2, aY);
    c.closePath(); c.fill(); c.restore();

    c.save(); c.fillStyle = "rgba(255,255,255,0.9)"; c.beginPath();
    c.moveTo(cx - 16 * s, aY - bodyH + 2 * s); c.lineTo(cx, aY - bodyH + 26 * s); c.lineTo(cx + 16 * s, aY - bodyH + 2 * s);
    c.closePath(); c.fill(); c.restore();

    const ab = aY - bodyH * .38;
    const armDefs = [
      () => { const a = Math.sin(armPhase); return [[-bW / 2, ab, -bW / 2 - 30 * s, ab - 30 * s - a * 20 * s, -bW / 2 - 20 * s, ab - 80 * s - a * 30 * s], [bW / 2, ab, bW / 2 + 30 * s, ab - 30 * s + a * 20 * s, bW / 2 + 20 * s, ab - 80 * s + a * 30 * s]]; },
      () => { const a = Math.sin(armPhase); return [[-bW / 2, ab, -bW / 2 - 26 * s, ab - 18 * s, -bW / 2 - 34 * s, ab + 20 * s], [bW / 2, ab, bW / 2 + 28 * s, ab - 40 * s + a * 10 * s, bW / 2 + 18 * s, ab - 90 * s + a * 15 * s]]; },
      () => { const a = Math.sin(armPhase) * .3; return [[-bW / 2, ab, -bW / 2 - 10 * s, ab - 15 * s, cx + 20 * s, ab - 30 * s + a * 8 * s], [bW / 2, ab, bW / 2 + 10 * s, ab - 15 * s, cx - 20 * s, ab - 20 * s - a * 8 * s]]; },
      () => { const a = Math.sin(armPhase); return [[-bW / 2, ab, -bW / 2 - 40 * s, ab - 60 * s + a * 15 * s, -bW / 2 - 28 * s, ab - 120 * s + a * 20 * s], [bW / 2, ab, bW / 2 + 40 * s, ab - 60 * s - a * 15 * s, bW / 2 + 28 * s, ab - 120 * s - a * 20 * s]]; },
      () => { const a = Math.sin(armPhase); return [[-bW / 2, ab, -bW / 2 - 34 * s, ab + 10 * s + a * 5 * s, -bW / 2 - 44 * s, ab + 35 * s + a * 5 * s], [bW / 2, ab, bW / 2 + 34 * s, ab + 10 * s - a * 5 * s, bW / 2 + 44 * s, ab + 35 * s - a * 5 * s]]; },
    ];
    const ci = ["BAIK", "SEDANG", "TIDAK_SEHAT", "SANGAT_TIDAK_SEHAT", "BERBAHAYA"].indexOf(cat);
    (armDefs[Math.max(0, ci)] || armDefs[1])().forEach(([x1, y1, x2, y2, x3, y3]) => {
      c.save(); c.strokeStyle = sc; c.lineWidth = 18 * s; c.lineCap = "round";
      c.beginPath(); c.moveTo(cx + x1, y1); c.quadraticCurveTo(cx + x2, y2, cx + x3, y3); c.stroke();
      c.fillStyle = skin; c.beginPath(); c.arc(cx + x3, y3, 12 * s, 0, Math.PI * 2); c.fill(); c.restore();
    });

    c.save(); c.translate(cx, headY); c.rotate(headTilt);
    c.fillStyle = skin; c.beginPath(); c.arc(0, 0, hR, 0, Math.PI * 2); c.fill();
    c.fillStyle = hair; c.beginPath(); c.arc(0, -8 * s, hR * 1.02, Math.PI * 1.12, Math.PI * 1.88, false); c.fill();
    [-1, 1].forEach((side) => { c.fillStyle = skin; c.beginPath(); c.ellipse(side * hR * .95, 0, 8 * s, 12 * s, 0, 0, Math.PI * 2); c.fill(); });
    const eyeY = -8 * s, eyeX = 20 * s, blinkH = eyeBlink ? 2 * s : 9 * s;
    if (cat === "BAIK") {
      c.strokeStyle = hair; c.lineWidth = 4 * s;
      [-eyeX, eyeX].forEach((ox) => {
        c.beginPath();
        if (eyeBlink) { c.moveTo(ox - 9 * s, eyeY); c.lineTo(ox + 9 * s, eyeY); } else c.arc(ox, eyeY + 4 * s, 9 * s, Math.PI * 1.15, Math.PI * 1.85);
        c.stroke();
      });
    } else if (cat === "BERBAHAYA" || cat === "SANGAT_TIDAK_SEHAT") {
      [-eyeX, eyeX].forEach((ox, i) => {
        c.fillStyle = hair; c.beginPath(); c.ellipse(ox, eyeY, 9 * s, eyeBlink ? 1.5 * s : 6 * s, i === 0 ? .3 : -.3, 0, Math.PI * 2); c.fill();
        if (!eyeBlink) { c.fillStyle = "#fff"; c.beginPath(); c.arc(ox + 2 * s, eyeY - 1.5 * s, 2 * s, 0, Math.PI * 2); c.fill(); }
        c.strokeStyle = hair; c.lineWidth = 4 * s; c.lineCap = "round"; c.beginPath();
        c.moveTo(ox - 11 * s, eyeY - 16 * s + (i === 0 ? -5 : 5) * s); c.lineTo(ox + 11 * s, eyeY - 16 * s + (i === 0 ? 5 : -5) * s); c.stroke();
      });
    } else {
      [-eyeX, eyeX].forEach((ox) => {
        c.fillStyle = hair; c.beginPath(); c.ellipse(ox, eyeY, 9 * s, blinkH, 0, 0, Math.PI * 2); c.fill();
        if (!eyeBlink) { c.fillStyle = "#fff"; c.beginPath(); c.arc(ox + 2.5 * s, eyeY - 2 * s, 2.5 * s, 0, Math.PI * 2); c.fill(); }
      });
    }
    // Masker N95
    const mY = 16 * s, mW = hR * 1.56, mH = hR * .68;
    const mC = { BAIK: "#bbf7d0", SEDANG: "#bfdbfe", TIDAK_SEHAT: "#fed7aa", SANGAT_TIDAK_SEHAT: "#fecaca", BERBAHAYA: "#e2e8f0" }[cat] || "#e2e8f0";
    const mS = { BAIK: "#16a34a", SEDANG: "#2563eb", TIDAK_SEHAT: "#ea580c", SANGAT_TIDAK_SEHAT: "#dc2626", BERBAHAYA: "#64748b" }[cat] || "#64748b";
    rr(c, -mW / 2, -mH / 2 + mY, mW, mH, 14 * s);
    c.fillStyle = mC; c.fill(); c.strokeStyle = mS; c.lineWidth = 3 * s; c.stroke();
    c.strokeStyle = mS + "60"; c.lineWidth = 2 * s;
    for (let i = 1; i <= 2; i++) { c.beginPath(); c.moveTo(-mW * .36, -mH / 2 + mY + i * mH / 3); c.lineTo(mW * .36, -mH / 2 + mY + i * mH / 3); c.stroke(); }
    c.fillStyle = mS; c.font = `bold ${12 * s}px ${FONT}`; c.textAlign = "center"; c.fillText("N95", 0, mY + 5 * s);
    c.strokeStyle = "#94a3b8"; c.lineWidth = 3 * s; c.lineCap = "round";
    [-1, 1].forEach((sx) => { c.beginPath(); c.moveTo(sx * mW * .48, mY - 7 * s); c.quadraticCurveTo(sx * (hR + 14 * s), mY - 20 * s, sx * (hR - 2 * s), -14 * s); c.stroke(); });
    c.restore();
  }

  /* ── Gambar satu frame 1080×1920 ── */
  function drawFrame(cv, city, air, weather, t, qrImg) {
    const c = cv.getContext("2d"); if (!c) return;
    if (cv.width !== CW) { cv.width = CW; cv.height = CH; }
    const cat = air.ispuNow ? air.ispuNow.category : "SEDANG";
    const th = THEME[cat] || FB;
    const ispu = air.ispuNow ? air.ispuNow.value : 0;
    const pm25 = air.pm25 != null ? air.pm25 : 0;
    const i24 = air.ispu24h ? air.ispu24h.value : null;
    const temp = weather && weather.temp != null ? `${Math.round(weather.temp)}C` : "--";
    const wind = weather && weather.windKmh != null ? `${Math.round(weather.windKmh)} km/j` : "--";
    const rh = weather && weather.rh != null ? `${Math.round(weather.rh)}%` : "--";
    const school = SCHOOL_S[air.status.code] || air.status.label;
    const now = new Date();
    const dateStr = PA.fmtLongDate(now, city.tz);
    const timeStr = PA.fmtTime(now, city.tz) + " " + city.tzLabel;
    const [ar, ag, ab] = th.rgb;

    const bg = c.createLinearGradient(0, 0, 0, CH);
    bg.addColorStop(0, th.dark); bg.addColorStop(.42, th.mid); bg.addColorStop(.7, th.light + "88"); bg.addColorStop(.85, "#fbbf24"); bg.addColorStop(1, "#fef3c7");
    c.fillStyle = bg; c.fillRect(0, 0, CW, CH);
    const sp = c.createRadialGradient(CW / 2, CH * .35, 40, CW / 2, CH * .35, 580);
    sp.addColorStop(0, "rgba(255,255,255,0.08)"); sp.addColorStop(1, "transparent");
    c.fillStyle = sp; c.fillRect(0, 0, CW, CH * .75);
    const vig = c.createRadialGradient(CW / 2, CH * .4, 300, CW / 2, CH * .4, 750);
    vig.addColorStop(0, "transparent"); vig.addColorStop(1, "rgba(0,0,0,0.55)");
    c.fillStyle = vig; c.fillRect(0, 0, CW, CH * .8);

    const gY = CH * .775;
    const gGr = c.createLinearGradient(0, gY, 0, CH);
    gGr.addColorStop(0, `rgba(${ar},${ag},${ab},0.45)`); gGr.addColorStop(.5, "rgba(251,146,60,0.6)"); gGr.addColorStop(1, "rgba(254,240,138,0.95)");
    c.fillStyle = gGr; c.fillRect(0, gY, CW, CH - gY);
    [.055, .14, .24, .34, .46, .57, .67, .77, .87, .95].forEach((fx, i) => fl(c, fx * CW, gY, .85 + Math.sin(i * .9) * .3, t + i * .55, th.accent));
    for (let i = 0; i < 55; i++) {
      const phase = t * 1.1 + i * 1.37;
      const ex = (i * 137.5 + t * 38) % CW;
      const ey = gY - ((phase * 22 + i * 18) % (gY * .8)) - gY * .04;
      if (ey < 0 || ey > gY) continue;
      c.save(); c.globalAlpha = .25 + (Math.sin(phase * 4 + i) * .5 + .5) * .5;
      c.fillStyle = i % 3 === 0 ? th.accent : i % 3 === 1 ? "#fbbf24" : "#fb923c";
      c.beginPath(); c.arc(ex, ey, 1.2 + (i % 5) * .6, 0, Math.PI * 2); c.fill(); c.restore();
    }

    c.fillStyle = "rgba(255,255,255,0.11)"; rr(c, 56, 58, CW - 112, 70, 35); c.fill();
    c.fillStyle = "#fff"; c.font = `bold 28px ${FONT}`; c.textAlign = "left"; c.fillText("PyroAlert  Karhutla 26", 92, 103);
    c.textAlign = "right"; c.fillStyle = "rgba(255,255,255,0.55)"; c.font = `26px ${FONT}`; c.fillText(timeStr, CW - 80, 103);

    c.textAlign = "center"; c.fillStyle = "rgba(255,255,255,0.48)"; c.font = `34px ${FONT}`; c.fillText(city.province.toUpperCase(), CW / 2, 210);
    c.fillStyle = "#ffffff";
    const cityFont = city.name.length > 12 ? 70 : city.name.length > 8 ? 84 : 96;
    c.font = `bold ${cityFont}px ${FONT}`; c.fillText(city.name, CW / 2, 330);

    const glow = c.createRadialGradient(CW / 2, 650, 30, CW / 2, 650, 340);
    glow.addColorStop(0, "rgba(255,255,255,0.20)"); glow.addColorStop(1, "transparent");
    c.fillStyle = glow; c.fillRect(0, 380, CW, 420);
    c.fillStyle = "#ffffff"; c.textAlign = "center";
    let fs = ispu >= 300 ? 280 : ispu >= 100 ? 310 : 340;
    c.font = `900 ${fs}px ${FONT}`;
    while (c.measureText(String(ispu)).width > CW * .72 && fs > 160) { fs -= 10; c.font = `900 ${fs}px ${FONT}`; }
    c.fillText(String(ispu), CW / 2, 720);
    const lg = c.createLinearGradient(CW / 2 - 240, 736, CW / 2 + 240, 736);
    lg.addColorStop(0, "transparent"); lg.addColorStop(.5, th.accent); lg.addColorStop(1, "transparent");
    c.strokeStyle = lg; c.lineWidth = 5; c.beginPath(); c.moveTo(CW / 2 - 240, 736); c.lineTo(CW / 2 + 240, 736); c.stroke();

    rr(c, CW / 2 - 170, 752, 340, 64, 32);
    c.fillStyle = `rgba(${ar},${ag},${ab},0.25)`; c.fill(); c.strokeStyle = th.accent; c.lineWidth = 2; c.stroke();
    c.fillStyle = th.accent; c.font = `bold 36px ${FONT}`; c.textAlign = "center"; c.fillText(th.label, CW / 2, 791);
    c.fillStyle = "rgba(255,255,255,0.65)"; c.font = `700 30px ${FONT}`; c.fillText(th.statusWord + " UDARA", CW / 2, 840);
    const desc = { BAIK: "Aman beraktivitas di luar ruangan", SEDANG: "Bisa keluar, tetap perhatikan gejala", TIDAK_SEHAT: "Kurangi aktivitas di luar rumah", SANGAT_TIDAK_SEHAT: "Hindari keluar rumah sebisa mungkin", BERBAHAYA: "Tetap di dalam — tutup semua ventilasi" };
    c.fillStyle = "rgba(255,255,255,0.45)"; c.font = `28px ${FONT}`; c.fillText(desc[cat] || "", CW / 2, 890);

    // Kartu putih
    const cdX = 52, cdY = CH * .54, cdW = CW - 104, cdH = CH - cdY - 60;
    c.save(); c.shadowColor = "rgba(0,0,0,0.18)"; c.shadowBlur = 70; c.shadowOffsetY = 18;
    rr(c, cdX, cdY, cdW, cdH, 56); c.fillStyle = "#fff"; c.fill(); c.restore();
    rr(c, cdX, cdY, cdW, 12, 6); c.fillStyle = th.accent; c.fill();
    const cCX = cdX + cdW / 2;
    c.fillStyle = "#0f172a"; c.font = `bold 36px ${FONT}`; c.textAlign = "center"; c.fillText("Laporan Kualitas Udara", cCX, cdY + 76);
    c.strokeStyle = "#f1f5f9"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(cdX + 48, cdY + 106); c.lineTo(cdX + cdW - 48, cdY + 106); c.stroke();
    const stats = [{ l: "PM2.5", v: `${pm25.toFixed(1)} ug` }, { l: "ISPU 24j", v: i24 != null ? String(i24) : "--" }, { l: "Suhu", v: temp }, { l: "Angin", v: wind }, { l: "Kelembapan", v: rh }, { l: "Sekolah", v: school }];
    const gW = (cdW - 64) / 3, gH = 132, gSX = cdX + 32, gSY = cdY + 116;
    stats.forEach((s, i) => {
      const col = i % 3, row = Math.floor(i / 3);
      const bx = gSX + col * gW + 4, by = gSY + row * gH + 4;
      rr(c, bx, by, gW - 8, gH - 10, 18);
      c.fillStyle = col === 0 ? `rgba(${ar},${ag},${ab},0.07)` : "#f8fafc"; c.fill();
      const cx2 = bx + (gW - 8) / 2;
      c.fillStyle = "#94a3b8"; c.font = `19px ${FONT}`; c.textAlign = "center"; c.fillText(s.l.toUpperCase(), cx2, by + 32);
      c.fillStyle = i === 5 ? th.accent : "#0f172a"; c.font = `bold ${s.v.length > 7 ? 26 : 32}px ${FONT}`; c.fillText(s.v, cx2, by + 82);
    });
    const dY = gSY + 2 * gH + 12;
    rr(c, cdX + 42, dY, cdW - 84, 56, 14); c.fillStyle = "#f1f5f9"; c.fill();
    c.fillStyle = "#64748b"; c.font = `24px ${FONT}`; c.textAlign = "center"; c.fillText(dateStr, cCX, dY + 36);
    rr(c, cdX + 42, dY + 68, cdW - 84, 48, 12); c.fillStyle = "#f8fafc"; c.fill();
    c.fillStyle = "#94a3b8"; c.font = `20px ${FONT}`; c.fillText(shortLink(city.id), cCX, dY + 100);
    const fY = dY + 126;
    c.strokeStyle = "#f1f5f9"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(cdX + 56, fY); c.lineTo(cdX + cdW - 56, fY); c.stroke();

    // QR + gelembung ajakan
    const qrSize = 150, qrX = cdX + 52, qrY = fY + 16;
    rr(c, qrX, qrY, qrSize, qrSize, 16); c.fillStyle = "#f8fafc"; c.fill(); c.strokeStyle = "#e2e8f0"; c.lineWidth = 2; c.stroke();
    if (qrImg) c.drawImage(qrImg, qrX + 8, qrY + 8, qrSize - 16, qrSize - 16);
    else {
      c.strokeStyle = th.accent; c.lineWidth = 3;
      [[qrX + 8, qrY + 8], [qrX + qrSize - 28, qrY + 8], [qrX + 8, qrY + qrSize - 28]].forEach(([fx, fy]) => {
        c.strokeRect(fx, fy, 20, 20); c.fillStyle = th.accent + "44"; rr(c, fx + 4, fy + 4, 12, 12, 4); c.fill();
      });
      c.fillStyle = th.accent; c.font = "bold 16px sans-serif"; c.textAlign = "center"; c.fillText("QR", qrX + qrSize / 2, qrY + qrSize / 2 + 6);
    }
    c.fillStyle = "#94a3b8"; c.font = `18px ${FONT}`; c.textAlign = "center"; c.fillText("Scan untuk cek real-time", qrX + qrSize / 2, qrY + qrSize + 26);
    const sbX = qrX + qrSize + 28, sbY = qrY, sbW = cdW - qrSize - 52 - 80, sbH = qrSize;
    rr(c, sbX, sbY, sbW, sbH, 20); c.fillStyle = "#f8fafc"; c.fill(); c.strokeStyle = "#e2e8f0"; c.lineWidth = 1.5; c.stroke();
    c.fillStyle = "#f8fafc"; c.beginPath(); c.moveTo(sbX, sbY + 40); c.lineTo(sbX - 20, sbY + 55); c.lineTo(sbX, sbY + 70); c.closePath(); c.fill();
    const ctaFs = sbW < 260 ? 20 : 22;
    c.fillStyle = "#1e293b"; c.textAlign = "left"; c.font = `bold ${ctaFs}px ${FONT}`;
    ["Pantau udara kotamu", "setiap saat — gratis,", "tanpa install app!"].forEach((line, i) => c.fillText(line, sbX + 18, sbY + 34 + i * 32));
    c.fillStyle = "#64748b"; c.font = `${ctaFs - 2}px ${FONT}`; c.fillText(shortHost(), sbX + 18, sbY + sbH - 22);

    const brandY = qrY + qrSize + 52;
    c.strokeStyle = "#f1f5f9"; c.lineWidth = 1; c.beginPath(); c.moveTo(cdX + 56, brandY); c.lineTo(cdX + cdW - 56, brandY); c.stroke();
    c.fillStyle = th.accent; c.font = `bold 22px ${FONT}`; c.textAlign = "center"; c.fillText("PyroAlert Karhutla 26", cCX, brandY + 36);
    c.fillStyle = "#94a3b8"; c.font = `20px ${FONT}`; c.fillText("by Muhammad Salman Al Farisi  @avlfarizii", cCX, brandY + 60);
    c.fillStyle = "rgba(148,163,184,0.55)"; c.font = `18px ${FONT}`; c.fillText("Data estimasi CAMS  Bukan alat ukur resmi BMKG", CW / 2, CH - 48);

    // Karakter digambar TERAKHIR agar selalu di atas, mengintip dari tepi kartu.
    drawChar(c, CW * 0.81, cdY + 30, cat, 1.18, t);
  }

  const generateQR = (text) => PA.qrCanvas(text);


  /* ── Rekam video dari kanvas yang menempel di DOM ── */
  function recordVideo(city, air, weather, onProgress) {
    return new Promise((resolve, reject) => {
      const cv = document.createElement("canvas");
      cv.width = CW; cv.height = CH;
      cv.style.cssText = "position:fixed;top:-9999px;left:-9999px;opacity:0;pointer-events:none;";
      document.body.appendChild(cv);
      const types = ["video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm"];
      const type = types.find((t) => MediaRecorder.isTypeSupported(t)) || "video/webm";
      let stream;
      try { stream = cv.captureStream(30); } catch (e) { cv.remove(); reject(new Error("captureStream tidak didukung")); return; }
      const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 6000000 });
      const chunks = [];
      rec.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };
      rec.onstop = () => { cv.remove(); resolve(new Blob(chunks, { type: type.startsWith("video/mp4") ? "video/mp4" : "video/webm" })); };
      rec.onerror = () => { cv.remove(); reject(new Error("MediaRecorder error")); };
      const TOTAL = 15 * 30;
      let frame = 0, t = 0, qr = null;
      generateQR(publicLink(city.id)).then((q) => { qr = q; }).catch(() => {}).finally(() => {
        rec.start(100);
        const tick = () => {
          t += 0.055; frame++;
          drawFrame(cv, city, air, weather, t, qr);
          if (onProgress && frame % 15 === 0) onProgress(frame / TOTAL);
          if (frame < TOTAL) requestAnimationFrame(tick); else rec.stop();
        };
        requestAnimationFrame(tick);
      });
    });
  }

  function buildCaption(city, air) {
    const now = new Date();
    const cat = air.ispuNow ? air.ispuNow.category : "SEDANG";
    const th = THEME[cat] || FB;
    const advice = {
      BAIK: "Kondisi udara baik. Aktivitas luar ruangan aman dilakukan.",
      SEDANG: "Kualitas udara sedang. Kelompok sensitif disarankan mengurangi aktivitas berat di luar ruangan.",
      TIDAK_SEHAT: "Kualitas udara tidak sehat. Kurangi waktu di luar dan gunakan masker N95.",
      SANGAT_TIDAK_SEHAT: "Kualitas udara sangat tidak sehat. Hindari aktivitas luar ruangan. Gunakan masker N95 atau KN95.",
      BERBAHAYA: "Kualitas udara berbahaya. Tetap di dalam ruangan dan tutup semua ventilasi.",
    };
    return [
      `KONDISI UDARA ${city.name.toUpperCase()}`,
      `${PA.fmtLongDate(now, city.tz).toUpperCase()} | ${PA.fmtTime(now, city.tz)} ${city.tzLabel}`, "",
      `ISPU Sekarang    : ${air.ispuNow ? air.ispuNow.value : "--"} (${th.label})`,
      `Rata-rata 24 jam : ${air.ispu24h ? air.ispu24h.value : "--"}`,
      `PM2.5            : ${air.pm25 != null ? air.pm25.toFixed(1) : "--"} ug/m3`,
      `Status Sekolah   : ${SCHOOL_S[air.status.code] || air.status.label}`, "",
      advice[cat] || "", "",
      "Sumber data: Open-Meteo CAMS dan NASA FIRMS.",
      "Data bersifat estimasi model atmosfer, bukan pengganti informasi resmi BMKG.", "",
      `Pantau real-time: ${shortLink(city.id)}`,
      "PyroAlert Karhutla 2026 — dibuat oleh Muhammad Salman Al Farisi",
    ].join("\n");
  }

  function download(blob, name) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  /* ── Modal ── */
  function open(city, air, weather) {
    const cat = air.ispuNow ? air.ispuNow.category : "SEDANG";
    const th = THEME[cat] || FB;
    const canRecord = "MediaRecorder" in window && typeof document.createElement("canvas").captureStream === "function";
    const caption = buildCaption(city, air);
    let status = "idle", qr = null, raf = 0, t = 0, embers = [];
    generateQR(publicLink(city.id)).then((q) => { qr = q; }).catch(() => {});

    const root = document.createElement("div");
    root.className = "share-modal";
    root.innerHTML = `
      <div class="backdrop" data-close></div>
      <div class="panel" role="dialog" aria-modal="true" aria-label="Bagikan kartu animasi">
        <div class="handle d-flex justify-content-center pt-3 pb-1 flex-shrink-0"><div style="width:2.5rem;height:.25rem;border-radius:9999px;background:var(--slate-200)"></div></div>
        <div class="d-flex align-items-center justify-content-between px-4 pt-3 pb-3 flex-shrink-0">
          <div><p class="tx-10 fw-bold upper-widest" style="color:${th.accent}">Bagikan kartu animasi</p><p class="tc-slate-900 fw-black tx-lg">${esc(city.name)}</p></div>
          <button class="round-x" data-x aria-label="Tutup">${ic("x", 15)}</button>
        </div>
        <div class="preview-scroll">
          <div class="share-preview" style="box-shadow:0 0 40px ${th.accentGlow},0 8px 32px rgba(0,0,0,.4);border:1.5px solid ${th.accent}55">
            <canvas></canvas><div class="gloss"></div>
          </div>
          <div data-status-line class="tx-10 tc-slate-400 text-center">Preview animasi live · video bergerak saat dibagikan</div>
        </div>
        <div class="share-actions">
          ${canRecord ? `<button class="share-btn video" data-act="video" style="background:linear-gradient(90deg,${th.mid},${th.accent})">${ic("video", 17)}<span>Bagikan Video Animasi (IG / WA)</span></button>` : ""}
          <button class="share-btn" data-act="img" style="background:${th.accent}">${ic("share-2", 16)}<span>Bagikan Gambar (PNG)</span></button>
          <button class="share-btn wa" data-act="wa">${ic("message-circle", 16)}<span>WhatsApp</span></button>
          <button class="share-btn dl" data-act="dl">${ic("download", 16)}<span>Unduh PNG</span></button>
          <button class="share-btn cp" data-act="copy">${ic("copy", 15)}<span>Salin caption teks</span></button>
        </div>
      </div>`;
    document.body.appendChild(root);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    // Preview: frame penuh 1080×1920 diskalakan ke kanvas (tajam di layar retina).
    const cv = root.querySelector("canvas");
    const ctx = cv.getContext("2d");
    const off = document.createElement("canvas"); off.width = CW; off.height = CH;
    let dim = { w: 270, h: 480, dpr: 1 };
    const wrap = root.querySelector(".share-preview");
    const size = () => {
      const w = Math.min(wrap.clientWidth || 270, 390), h = Math.round(w * 16 / 9), dpr = Math.min(window.devicePixelRatio || 1, 2);
      dim = { w, h, dpr }; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    };
    size();
    const ro = new ResizeObserver(size); ro.observe(wrap);
    const loop = () => {
      t += 0.048;
      const { w, h, dpr } = dim;
      drawFrame(off, city, air, weather, t, qr);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(off, 0, 0, cv.width, cv.height);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const sx = w / 270, sy = h / 480;
      if (Math.random() < .45) embers.push({ x: Math.random() * w, y: h * .88, vx: (Math.random() - .5) * 1.5 * sx, vy: -(2 + Math.random() * 3) * sy, r: (1.2 + Math.random() * 2.4) * Math.min(sx, sy), a: .9, col: [th.accent, "#fbbf24", "#fb923c"][Math.floor(Math.random() * 3)] });
      embers = embers.filter((e) => e.a > .04);
      embers.forEach((e) => { e.x += e.vx; e.y += e.vy; e.a -= .017; e.r *= .994; ctx.save(); ctx.globalAlpha = e.a; ctx.fillStyle = e.col; ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2); ctx.fill(); ctx.restore(); });
      raf = requestAnimationFrame(loop);
    };
    loop();

    const btns = [...root.querySelectorAll("[data-act]")];
    const statusLine = root.querySelector("[data-status-line]");
    const labels = { recording: "Merekam video 15 detik...", working: "Memproses...", done: "Berhasil!", error: "Gagal, coba lagi" };
    const setStatus = (s, progress) => {
      status = s;
      btns.forEach((b) => { b.disabled = s !== "idle"; });
      root.querySelector("[data-x]").disabled = s === "recording";
      const vid = root.querySelector('[data-act="video"] span');
      if (vid) vid.textContent = s === "idle" ? "Bagikan Video Animasi (IG / WA)" : (s === "recording" && progress != null ? `Merekam… ${Math.round(progress * 100)}%` : labels[s]);
      const img = root.querySelector('[data-act="img"] span');
      img.textContent = s === "working" || s === "done" ? labels[s] : "Bagikan Gambar (PNG)";
      statusLine.innerHTML = s === "recording"
        ? `<div class="d-flex align-items-center gap-sm tx-sm fw-semibold tc-slate-600"><div class="rec-dot animate-pulse"></div>Merekam animasi 15 detik...</div>`
        : `Preview animasi live · video bergerak saat dibagikan`;
    };
    const resetLater = (ms) => setTimeout(() => { if (document.body.contains(root)) setStatus("idle"); }, ms);

    const getPng = () => new Promise((res, rej) => {
      const full = document.createElement("canvas"); full.width = CW; full.height = CH;
      drawFrame(full, city, air, weather, 0, qr);
      full.toBlob((b) => (b ? res(b) : rej(new Error("toBlob"))), "image/png");
    });
    const canShareFile = (file) => typeof navigator.canShare === "function" && navigator.canShare({ files: [file] });
    const isAbort = (e) => e && e.name === "AbortError";

    const actions = {
      async dl() {
        setStatus("working");
        try { download(await getPng(), `pyroalert-${city.id}.png`); setStatus("done"); } catch (e) { setStatus("error"); }
        resetLater(2500);
      },
      async video() {
        setStatus("recording", 0);
        try {
          const blob = await recordVideo(city, air, weather, (p) => setStatus("recording", p));
          const ext = blob.type.includes("mp4") ? "mp4" : "webm";
          const file = new File([blob], `pyroalert-${city.id}.${ext}`, { type: blob.type });
          if (canShareFile(file)) await navigator.share({ title: `Kondisi Udara ${city.name} — PyroAlert`, text: caption, files: [file] });
          else download(blob, file.name);
          setStatus("done");
        } catch (e) { setStatus(isAbort(e) ? "idle" : "error"); }
        resetLater(3000);
      },
      async img() {
        setStatus("working");
        try {
          const blob = await getPng();
          const file = new File([blob], `pyroalert-${city.id}.png`, { type: "image/png" });
          if (canShareFile(file)) { await navigator.share({ title: `Udara ${city.name} — PyroAlert`, text: `ISPU ${air.ispuNow ? air.ispuNow.value : ""} di ${city.name}`, files: [file] }); setStatus("done"); }
          else { setStatus("idle"); return actions.dl(); }
        } catch (e) { if (!isAbort(e)) { setStatus("idle"); return actions.dl(); } setStatus("idle"); }
        resetLater(2500);
      },
      async wa() {
        setStatus("working");
        try {
          const blob = await getPng();
          const file = new File([blob], `pyroalert-${city.id}.png`, { type: "image/png" });
          if (canShareFile(file)) { await navigator.share({ files: [file], title: `Udara ${city.name}` }); setStatus("done"); resetLater(2500); return; }
        } catch (e) { /* lanjut ke tautan WA */ }
        window.open(`https://wa.me/?text=${encodeURIComponent(caption)}`, "_blank", "noopener");
        setStatus("idle");
      },
      async copy() {
        const span = root.querySelector('[data-act="copy"]');
        if (await PA.copyText(caption)) {
          span.innerHTML = `${ic("check", 15, "tc-emerald-500")}<span>Teks caption disalin!</span>`;
          setTimeout(() => { span.innerHTML = `${ic("copy", 15)}<span>Salin caption teks</span>`; }, 2500);
        }
      },
    };

    const close = () => {
      if (status === "recording") return;
      cancelAnimationFrame(raf); ro.disconnect();
      document.removeEventListener("keydown", onKey);
      root.remove(); document.body.style.overflow = prevOverflow;
    };
    const onKey = (e) => { if (e.key === "Escape" && status === "idle") close(); };
    document.addEventListener("keydown", onKey);
    root.addEventListener("click", (e) => {
      if (e.target.closest("[data-x]")) close();
      else if (e.target.closest("[data-close]") && status === "idle") close();
      const a = e.target.closest("[data-act]");
      if (a && !a.disabled && status === "idle") actions[a.dataset.act]();
    });
    root.querySelector("[data-x]").focus({ preventScroll: true });
  }

  PA.ShareCard = { open, theme: (cat) => THEME[cat] || FB, drawFrame };
})(window.PA);
