/* ============================================================
 * HALAMAN BERANDA — animasi adegan api, reveal saat scroll, counter
 * HTML: index.html (di folder utama)
 * ============================================================ */
(function (PA) {
  "use strict";
  PA.hydrateIcons();
  PA.registerSW();

  // Angka dinamis dari data (bukan teks tetap).
  document.querySelectorAll("[data-cities-count]").forEach((el) => { el.textContent = PA.CITIES.length; });
  document.querySelectorAll("[data-schools-count]").forEach((el) => { el.textContent = PA.SCHOOLS.length; });

  /* ── Adegan api kartun (kanvas) ── */
  (function fireScene() {
    const canvas = document.getElementById("fire-scene");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let t = 0, raf = 0, visible = true;
    function resize() {
      const dpr = window.devicePixelRatio || 1;
      canvas.width = canvas.offsetWidth * dpr;
      canvas.height = canvas.offsetHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener("resize", resize);

    const particles = [];
    const smokeColors = ["#9ca3af", "#6b7280", "#d1d5db", "#b0b8c4"];
    const spawn = (x, y) => particles.push({ x, y, r: 8 + Math.random() * 18, vx: (Math.random() - 0.5) * 0.6, vy: -(0.4 + Math.random() * 0.8), alpha: 0.55 + Math.random() * 0.25, color: smokeColors[Math.floor(Math.random() * smokeColors.length)] });
    const trees = [{ x: 0.08, dead: true }, { x: 0.18, dead: false }, { x: 0.28, dead: true }, { x: 0.72, dead: false }, { x: 0.82, dead: true }, { x: 0.92, dead: false }];
    const fires = [{ x: 0.12, scale: 1.1 }, { x: 0.35, scale: 0.85 }, { x: 0.55, scale: 1.3 }, { x: 0.78, scale: 0.9 }];

    function flame(cx, cy, scale, phase, w, h) {
      const bx = cx * w, by = cy * h, fw = 28 * scale, fh = 48 * scale;
      ctx.save(); ctx.beginPath();
      const wob = Math.sin(phase * 2.5) * 4 * scale;
      ctx.moveTo(bx, by);
      ctx.bezierCurveTo(bx - fw * 0.6, by - fh * 0.4, bx - fw * 0.3 + wob, by - fh * 0.75, bx, by - fh);
      ctx.bezierCurveTo(bx + fw * 0.3 - wob, by - fh * 0.75, bx + fw * 0.6, by - fh * 0.4, bx, by);
      const go = ctx.createRadialGradient(bx, by - fh * 0.3, 2, bx, by, fw * 0.8);
      go.addColorStop(0, "rgba(255,80,0,0.95)"); go.addColorStop(0.5, "rgba(255,140,0,0.85)"); go.addColorStop(1, "rgba(255,60,0,0.4)");
      ctx.fillStyle = go; ctx.fill(); ctx.restore();
      ctx.save(); ctx.beginPath();
      const wob2 = Math.sin(phase * 3 + 1) * 3 * scale;
      ctx.moveTo(bx, by - 4 * scale);
      ctx.bezierCurveTo(bx - fw * 0.35, by - fh * 0.45, bx - fw * 0.15 + wob2, by - fh * 0.72, bx, by - fh * 0.85);
      ctx.bezierCurveTo(bx + fw * 0.15 - wob2, by - fh * 0.72, bx + fw * 0.35, by - fh * 0.45, bx, by - 4 * scale);
      const gi = ctx.createRadialGradient(bx, by - fh * 0.5, 1, bx, by - fh * 0.2, fw * 0.5);
      gi.addColorStop(0, "rgba(255,255,100,0.95)"); gi.addColorStop(0.6, "rgba(255,200,0,0.8)"); gi.addColorStop(1, "rgba(255,120,0,0.3)");
      ctx.fillStyle = gi; ctx.fill(); ctx.restore();
      ctx.save(); ctx.beginPath();
      ctx.ellipse(bx, by, fw * 0.9, 8 * scale, 0, 0, Math.PI * 2);
      const gg = ctx.createRadialGradient(bx, by, 0, bx, by, fw * 0.9);
      gg.addColorStop(0, "rgba(255,100,0,0.5)"); gg.addColorStop(1, "rgba(255,80,0,0)");
      ctx.fillStyle = gg; ctx.fill(); ctx.restore();
    }
    function tree(xr, dead, w, h) {
      const x = xr * w, gy = h * 0.72, th = dead ? 30 : 55, tw = dead ? 7 : 9;
      ctx.save(); ctx.fillStyle = dead ? "#5c3d1e" : "#6b4423";
      ctx.beginPath(); ctx.rect(x - tw / 2, gy - th, tw, th); ctx.fill();
      if (!dead) {
        ctx.fillStyle = "#2d6a4f"; ctx.beginPath(); ctx.arc(x, gy - th - 18, 22, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#40916c"; ctx.beginPath(); ctx.arc(x - 10, gy - th - 24, 14, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(x + 8, gy - th - 20, 12, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.strokeStyle = "#5c3d1e"; ctx.lineWidth = 3; ctx.beginPath();
        ctx.moveTo(x, gy - th); ctx.lineTo(x - 12, gy - th - 18); ctx.moveTo(x, gy - th + 6); ctx.lineTo(x + 10, gy - th - 12); ctx.stroke();
      }
      ctx.restore();
    }
    function draw() {
      const W = canvas.offsetWidth, H = canvas.offsetHeight;
      t += 0.035;
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, "#1a0a00"); sky.addColorStop(0.35, "#7c2d12"); sky.addColorStop(0.6, "#ea580c"); sky.addColorStop(0.78, "#fbbf24"); sky.addColorStop(0.9, "#fde68a"); sky.addColorStop(1, "#fef3c7");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
      const haze = ctx.createLinearGradient(0, H * 0.55, 0, H * 0.75);
      haze.addColorStop(0, "rgba(150,100,50,0)"); haze.addColorStop(0.5, "rgba(120,80,30,0.35)"); haze.addColorStop(1, "rgba(80,50,20,0)");
      ctx.fillStyle = haze; ctx.fillRect(0, H * 0.55, W, H * 0.2);
      const ground = ctx.createLinearGradient(0, H * 0.7, 0, H);
      ground.addColorStop(0, "#7c2d12"); ground.addColorStop(0.3, "#92400e"); ground.addColorStop(0.7, "#78350f"); ground.addColorStop(1, "#451a03");
      ctx.fillStyle = ground; ctx.fillRect(0, H * 0.72, W, H * 0.28);
      for (let i = 0; i < 18; i++) {
        const ex = (i * 137.5 + t * 60) % W;
        const ey = H * 0.3 + Math.sin(t * 1.3 + i) * H * 0.15 - ((t * 20 + i * 15) % (H * 0.6));
        if (ey < 0) continue;
        ctx.save(); ctx.globalAlpha = 0.7 + Math.sin(t * 4 + i) * 0.3;
        ctx.fillStyle = (i + Math.floor(t * 8)) % 2 ? "#fbbf24" : "#f97316";
        ctx.beginPath(); ctx.arc(ex, ey, Math.max(0.5, 1.5 + Math.sin(t * 2 + i)), 0, Math.PI * 2); ctx.fill(); ctx.restore();
      }
      trees.forEach((tr) => tree(tr.x, tr.dead, W, H));
      if (t % 0.07 < 0.035) {
        fires.forEach((f) => spawn(f.x * W, H * 0.68));
        spawn(W * 0.5 + (Math.random() - 0.5) * W * 0.6, H * 0.7);
      }
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx; p.y += p.vy; p.alpha -= 0.004; p.r += 0.2;
        if (p.alpha <= 0) { particles.splice(i, 1); continue; }
        ctx.save(); ctx.globalAlpha = p.alpha; ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      }
      fires.forEach((f) => flame(f.x, 0.72, f.scale, t, W, H));
      for (let i = 0; i < 10; i++) flame(0.05 + i * 0.1, 0.72, 0.5 + Math.sin(t + i) * 0.15, t + i * 0.4, W, H);
      raf = visible ? requestAnimationFrame(draw) : 0;
    }
    draw();
    // Hemat baterai: hentikan animasi saat hero tidak terlihat.
    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf) raf = requestAnimationFrame(draw);
    }).observe(canvas);
  })();

  /* ── Hero muncul ── */
  setTimeout(() => document.getElementById("hero-content").classList.add("on"), 60);

  /* ── Reveal saat di-scroll + counter ── */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add("on");
      io.unobserve(e.target);
      e.target.querySelectorAll("[data-counter]").forEach(countUp);
    });
  }, { threshold: 0.12 });
  document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

  function countUp(el) {
    const to = Number(el.textContent) || 0;
    let c = 0;
    const step = to / 50;
    el.textContent = "0";
    const id = setInterval(() => {
      c = Math.min(c + step, to);
      el.textContent = Math.round(c).toLocaleString("id-ID");
      if (c >= to) clearInterval(id);
    }, 25);
  }
})(window.PA);
