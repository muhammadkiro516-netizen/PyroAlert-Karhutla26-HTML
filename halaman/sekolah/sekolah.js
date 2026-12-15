/* ============================================================
 * HALAMAN SEKOLAH — "Hari ini sekolah masuk atau tidak?"
 * Data: api/open-meteo-udara.js + data/sekolah.js · Logika: logika/status-sekolah.js, logika/log-audit.js
 * 
 * DAFTAR ISI (cari judul bagian dengan Ctrl+F):
 *    1. Rekomendasi besok
 *    2. Peran (PIN demo)
 *    3. Daftar sekolah
 *    4. Panel admin: setujui, pengumuman, QR
 *    5. Simulasi
 *    6. Aturan
 *    7. Log audit
 *   ★ orkestrasi — mengatur kapan semua bagian digambar ulang
 * ============================================================ */
(function (PA) {
  "use strict";
  // Ambil helper bawaan dari namespace global PA:
  // esc = pengaman teks anti-XSS, ic = pembuat ikon SVG, $ = shortcut document.querySelector
  const { esc, ic, $ } = PA;

  // [SETUP KONSTANTA & KAMUS STATUS]
  // LABELS: nama status yang tampil di layar buat user
  // CODES: daftar kode status resmi dari paling aman ke paling darurat
  // STATUS_ORDER: bobot urutan biar sekolah yang statusnya paling darurat (0) tampil paling atas
  // LEVELS: daftar tab filter jenjang sekolah
  // DECISIONS_KEY & ADMIN_KEY: nama kunci penyimpanan di localStorage browser
  // 📍 UBAH DI SINI: nama status sekolah
  const LABELS = { NORMAL: "Normal", WASPADA: "Waspada", HYBRID: "Hybrid", DARING_DARURAT: "Daring Darurat" };
  const CODES = ["NORMAL", "WASPADA", "HYBRID", "DARING_DARURAT"];
  const STATUS_ORDER = { DARING_DARURAT: 0, HYBRID: 1, WASPADA: 2, NORMAL: 3 };
  const LEVELS = ["SEMUA", "SD", "SMP", "SMA", "PAUD", "SLB"];
  const DECISIONS_KEY = "eduair.decisions";
  const ADMIN_KEY = "eduair-role-admin";

  // [STATE APLIKASI & VERIFIKASI LOG]
  // airState: nyimpen data kualitas udara kota terkini
  // log: ngambil riwayat keputusan kepsek yang tersimpan di localStorage
  // chainValid: penanda apakah rantai hash log audit masih utuh (true/false)
  // ui: nyimpen state interaksi user (tab jenjang aktif, kata kunci search, status buka form PIN & panel)
  let airState = PA.air.state;
  let log = PA.store.get(DECISIONS_KEY, []);
  let chainValid = null;
  const ui = { level: "SEMUA", query: "", pinOpen: false, pinError: "", openPanel: {} };

  // Cek keutuhan rantai hash SHA-256 pada log keputusan secara asynchronous pas halaman dibuka
  PA.verifyChain(log).then((broken) => { chainValid = broken === -1; renderAudit(); });

  // [HELPER PENGOLAH DATA SEKOLAH]
  // isAdmin: ngecek apakah user lagi login sebagai Kepala Sekolah/Dinas (demo)
  // cityAir: nyari data udara milik kota yang lagi dipilih user
  // ispuSeries: ngambil deret angka ISPU per jam yang sudah terjadi (!h.forecast) buat dihitung rumusnya
  // citySchools: nyaring daftar sekolah dari data/sekolah.js khusus di kota aktif
  // isVulnerableSchool: nentuin apakah sekolah masuk kelompok rentan (PAUD atau SLB)
  const isAdmin = () => !!PA.store.get(ADMIN_KEY, false);
  const cityAir = () => airState.envelope && airState.envelope.data.find((a) => a.cityId === PA.getCityId());
  const ispuSeries = () => ((cityAir() || {}).hourly || []).filter((h) => !h.forecast).map((h) => h.ispu);
  const citySchools = () => PA.SCHOOLS.filter((s) => s.cityId === PA.getCityId());
  const isVulnerableSchool = (s) => s.level === "PAUD" || s.level === "SLB";

  // latestDecision: nyari keputusan resmi terbaru yang pernah disetujui kepsek buat sekolah tertentu
  const latestDecision = (slug) => [...log].reverse().find((e) => e.school === slug);

  // officialStatus: ngubah data keputusan terbaru dari log jadi objek status lengkap (level, kode, label, alasan)
  function officialStatus(slug) {
    const d = latestDecision(slug);
    if (!d) return null;
    return { level: Math.max(0, CODES.indexOf(d.decided)), code: d.decided, label: LABELS[d.decided] || d.decided, reason: d.note || `Diputuskan oleh ${d.approver}.` };
  }

  // enriched: fungsi inti yang ngebungkus tiap data sekolah dengan:
  // 1) recommended: hasil itungan otomatis mesin (PA.evaluateSchoolStatus)
  // 2) official: keputusan resmi kepsek (kalau sudah disetujui)
  // 3) display: status akhir yang ditampilin ke user (prioritas official, kalau belum ada pakai recommended)
  function enriched() {
    const series = ispuSeries();
    return citySchools().map((s) => {
      const recommended = PA.evaluateSchoolStatus(series, isVulnerableSchool(s));
      const official = officialStatus(s.slug);
      return Object.assign({}, s, { isVulnerable: isVulnerableSchool(s), recommended, official, display: official || recommended });
    });
  }

  /* ═════════ Rekomendasi besok ═════════ */
  // Nampilin banner prediksi status belajar buat besok (jam 06.00-13.00) beserta puncak ISPU-nya.
  // Banner cuma muncul kalau data besok tersedia DAN jam lokal kota sudah lewat jam 18.00 (tomorrowPublishHour).
  function renderTomorrow() {
    const el = $("#tomorrow-strip"), city = PA.currentCity(), t = (cityAir() || {}).tomorrow;
    if (!t || PA.localHour(city.tz) < PA.SCHOOL_RULES.tomorrowPublishHour) { el.innerHTML = ""; return; }
    el.innerHTML = `
      <div class="tomorrow-strip">
        <div><p class="tx-xs fw-semibold tc-blue-600 upper-wide">Rekomendasi Besok (${t.window})</p>
        <p class="tx-xs tc-blue-500 mt-1">${t.date}${t.peakIspu != null ? ` • Puncak ISPU: ${t.peakIspu}` : ""}</p></div>
        ${PA.statusBadge(t.status, false, "sm")}
      </div>`;
  }

  /* ═════════ Peran (PIN demo) ═════════ */
  // Ngatur tombol switch login peran Kepala Sekolah/Dinas.
  // Kalau udah login -> nampilin badge aktif + tombol keluar.
  // Kalau belum -> nampilin tombol buka form PIN (bawaan demo: 2026).
  function renderRole() {
    const el = $("#role-switch");
    if (isAdmin()) {
      el.innerHTML = `<button class="role-on border-0" data-logout>${ic("shield", 14)}<span class="fw-medium">Kepala Sekolah/Dinas</span><span class="tx-xs" style="opacity:.6">(keluar)</span></button>`;
      return;
    }
    el.innerHTML = `
      <div class="d-flex flex-column gap-xs">
        ${!ui.pinOpen
          ? `<button class="link-btn d-flex align-items-center gap-sm tx-sm tc-slate-500 align-self-start" data-pin-open>${ic("shield-off", 14)}<span>Masuk sebagai Kepala Sekolah/Dinas</span></button>`
          : `<form class="d-flex align-items-center gap-sm flex-wrap" data-pin-form>
              <input type="password" class="pa-input" style="width:7rem" placeholder="PIN demo" aria-label="Masukkan PIN" autocomplete="off" data-pin>
              <button class="btn-pa btn-blue" type="submit">Masuk</button>
              <button class="link-btn tx-sm tc-slate-400" type="button" data-pin-cancel>Batal</button>
              ${ui.pinError ? `<p class="tx-xs tc-red-500 w-100">${ui.pinError}</p>` : ""}
            </form>`}
        <p class="tx-xs tc-slate-400">PIN demo (bawaan: ${esc(PA.SETTINGS.DEMO_PIN)}); produksi memakai login Supabase.</p>
      </div>`;
    const pin = el.querySelector("[data-pin]");
    if (pin) pin.focus();
  }

  /* ═════════ Daftar sekolah ═════════ */
  // renderSchoolShell: ngebangun kerangka luar Daftar Sekolah.
  // - Kalau kota yang dipilih belum punya data sekolah demo -> nampilin pilihan 8 kota yang tersedia + rekomendasi umum kota tsb.
  // - Kalau ada -> nampilin kotak pencarian, wadah tab filter jenjang, dan wadah list kartu sekolah, lalu manggil renderSchoolItems().
  function renderSchoolShell() {
    const el = $("#school-list");
    const schools = citySchools();
    const city = PA.currentCity();
    if (!schools.length) {
      const withData = [...new Set(PA.SCHOOLS.map((s) => s.cityId))].map(PA.getCity);
      el.innerHTML = `
        <div class="pa-card text-center">
          <p class="tx-4xl mb-2">🏫</p>
          <p class="tx-sm fw-semibold tc-slate-700">Belum ada data sekolah untuk ${esc(city.name)}</p>
          <p class="tx-xs tc-slate-400 mt-1 mb-3">Data demo tersedia untuk ${withData.length} kota rawan karhutla. Rekomendasi status di bawah tetap berlaku untuk sekolah mana pun di ${esc(city.name)}.</p>
          <div class="d-flex flex-wrap gap-xs justify-content-center">${withData.map((c) => `<button class="chip" data-city="${c.id}">${esc(c.name)}</button>`).join("")}</div>
        </div>
        ${cityAir() ? `<div class="pa-card mt-3 d-flex align-items-center justify-content-between gap-md">
          <div><p class="pa-card-label">Rekomendasi umum ${esc(city.name)}</p><p class="tx-xs tc-slate-500 mt-1 lh-relaxed">${esc(currentGeneralStatus().reason)}</p></div>
          ${PA.statusBadge(currentGeneralStatus(), PA.modes.vulnerable)}
        </div>` : ""}`;
      return;
    }
    el.innerHTML = `
      <div class="stack-md">
        <div class="d-flex align-items-center justify-content-between gap-sm">
          <div class="d-flex align-items-center gap-sm"><p class="pa-card-label">Daftar Sekolah</p>${PA.demoChip()}</div>
          <span data-urgent></span>
        </div>
        <div class="search-field">${ic("search", 13)}<input type="text" placeholder="Cari nama sekolah…" value="${esc(ui.query)}" data-school-q aria-label="Cari sekolah"></div>
        <div class="d-flex gap-xs overflow-auto scrollbar-none pb-1" data-levels></div>
        <div class="stack-md" data-school-items></div>
        <p class="tx-10 tc-slate-400 text-center" data-school-total></p>
      </div>`;
    renderSchoolItems();
  }

  // currentGeneralStatus: ngambil status udara umum kota aktif (dipakai kalau kota tsb belum punya daftar sekolah spesifik)
  function currentGeneralStatus() {
    const a = cityAir();
    return a ? (PA.modes.vulnerable ? a.statusVulnerable : a.status) : PA.statusOf(0, "Belum ada data.");
  }

  // renderSchoolItems: ngisi isi kartu-kartu sekolah di dalam daftar:
  // 1) Ng hitung jumlah sekolah per jenjang buat angka di tab filter (SEMUA, SD, SMP, SMA, PAUD, SLB)
  // 2) Ng hitung badge merah berapa sekolah yang statusnya darurat (HYBRID / DARING_DARURAT)
  // 3) Filter berdasarkan jenjang + kata kunci pencarian, lalu urutin dari status terparah ke paling aman
  // 4) Render tiap kartu sekolah lengkap dengan badge status, label (Kelompok Rentan), tombol "Kenapa?", dan link "Bagikan" WA
  function renderSchoolItems() {
    const el = $("#school-list");
    const items = el.querySelector("[data-school-items]");
    if (!items) return;
    const city = PA.currentCity();
    const all = enriched();
    const counts = { SEMUA: all.length };
    all.forEach((s) => { counts[s.level] = (counts[s.level] || 0) + 1; });
    el.querySelector("[data-levels]").innerHTML = LEVELS.map((l) =>
      `<button class="level-tab ${ui.level === l ? "active" : ""}" data-level="${l}">${l} ${counts[l] != null ? `(${counts[l]})` : ""}</button>`).join("");
    const urgent = all.filter((s) => s.display.code === "DARING_DARURAT" || s.display.code === "HYBRID").length;
    el.querySelector("[data-urgent]").innerHTML = urgent ? `<span class="tx-10 fw-bold tc-red-600 bgc-red-50 bd bc-red-100 px-2 r-full">${urgent} perlu perhatian</span>` : "";
    const q = ui.query.toLowerCase();
    const list = all.filter((s) => ui.level === "SEMUA" || s.level === ui.level)
      .filter((s) => !q || s.name.toLowerCase().includes(q))
      .sort((a, b) => (STATUS_ORDER[a.display.code] ?? 99) - (STATUS_ORDER[b.display.code] ?? 99));
    const now = new Date();
    const air = cityAir();
    items.innerHTML = !list.length ? `<p class="tx-sm tc-slate-400 text-center py-3">Tidak ada sekolah ditemukan.</p>` : list.map((s) => {
      const urgentCls = s.display.code === "DARING_DARURAT" ? "urgent" : s.display.code === "HYBRID" || s.display.code === "WASPADA" ? "warn" : "";
      const text = PA.buildAnnouncement({
        school: s.name, city: city.name, ispu: air && air.ispuNow ? air.ispuNow.value : 0, status: s.display,
        timeLabel: `${PA.fmtTime(now, city.tz)} ${city.tzLabel}`, dateLabel: PA.fmtLongDate(now, city.tz),
      });
      return `
        <div class="pa-card school-card ${urgentCls}">
          <div class="d-flex align-items-start justify-content-between gap-sm">
            <div class="min-w-0">
              <p class="tx-sm fw-semibold text-truncate tc-slate-800">${esc(s.name)}</p>
              <p class="tx-xs tc-slate-400">${s.level}${s.isVulnerable ? `<span class="ms-1 tc-amber-500 fw-semibold">(Kelompok Rentan)</span>` : ""} · ${s.official ? `<span class="tc-emerald-600 fw-semibold">Resmi ✓</span>` : "Rekomendasi mesin"}</p>
            </div>
            ${PA.statusBadge(s.display, s.isVulnerable, "sm")}
          </div>
          <div class="d-flex gap-sm">
            <button class="btn-pa btn-soft flex-1 tx-xs py-2" data-why="${s.slug}">Kenapa?</button>
            <a class="btn-pa flex-1 tx-xs py-2 bgc-emerald-50 tc-emerald-700 bd bc-emerald-200" href="${PA.waShareUrl(text)}" target="_blank" rel="noopener noreferrer">${ic("message-circle", 12)} Bagikan</a>
          </div>
        </div>`;
    }).join("");
    el.querySelector("[data-school-total]").textContent = `Menampilkan ${list.length} dari ${all.length} sekolah di ${city.name}`;
  }

  // openWhy: ngebuka bottom sheet penjelasan saat tombol "Kenapa?" di kartu sekolah diklik.
  // Nampilin alasan detail kenapa sekolah dapat status tersebut + info bahwa rekomendasi baru sah kalau disetujui kepsek.
  function openWhy(slug) {
    const s = enriched().find((x) => x.slug === slug);
    if (!s) return;
    PA.openSheet({
      title: `Kenapa ${s.display.label}?`,
      html: `
        <p class="tx-sm fw-semibold tc-slate-600 mb-2">${esc(s.name)}</p>
        <p class="tx-sm tc-slate-700 lh-relaxed">${esc(s.display.reason)}</p>
        ${s.official ? `<p class="tx-xs tc-slate-500 mt-2">Rekomendasi mesin saat ini: ${PA.statusBadge(s.recommended, s.isVulnerable, "sm")}</p>` : ""}
        <div class="mt-3 p-3 bgc-slate-50 r-2xl"><p class="tx-xs tc-slate-500">Rekomendasi ini dihasilkan oleh mesin berdasarkan data ISPU. Status resmi hanya berlaku setelah disetujui oleh Kepala Sekolah/Dinas.</p></div>`,
    });
  }

  /* ═════════ Panel admin: setujui, pengumuman, QR ═════════ */
  // renderAdmin: panel khusus yang baru muncul kalau isAdmin() === true (udah login pakai PIN).
  // Isinya tombol "Setujui", tombol buka kartu "Pengumuman", dan tombol generate "QR Poster" per sekolah.
  function renderAdmin() {
    const el = $("#admin-panel");
    const schools = citySchools();
    if (!isAdmin() || !schools.length) { el.innerHTML = ""; return; }
    const city = PA.currentCity();
    const air = cityAir();
    const today = PA.fmtLongDate(new Date(), city.tz);
    el.innerHTML = `
      <div class="pa-card stack-md">
        <div class="d-flex align-items-center gap-sm">${ic("shield-check", 16, "tc-emerald-600")}<p class="pa-card-label">Panel Kepala Sekolah/Dinas</p></div>
        <p class="tx-xs tc-slate-400" style="margin-top:-.25rem">Mesin hanya memberi rekomendasi — status resmi berlaku setelah Anda setujui.</p>
        ${schools.map((s) => {
          const official = officialStatus(s.slug);
          const open = ui.openPanel[s.slug];
          return `
          <div class="admin-row pt-2 bd-t">
            <div class="flex-1"><p class="tx-sm fw-semibold tc-slate-800 text-truncate">${esc(s.name)}</p>
              <p class="tx-xs tc-slate-400">${s.level}${official ? ` · resmi: <b>${official.label}</b>` : " · belum ada keputusan"}</p></div>
            <button class="btn-pa btn-blue py-1" data-approve="${s.slug}">Setujui ${s.level}</button>
            ${official ? `
              <button class="btn-pa btn-outline py-1 ${open === "ann" ? "bgc-slate-100" : ""}" data-panel="${s.slug}:ann">Pengumuman</button>
              <button class="btn-pa btn-outline py-1 ${open === "qr" ? "bgc-slate-100" : ""}" data-panel="${s.slug}:qr">QR Poster</button>` : ""}
            ${official && open === "ann" ? announcementCard(s, city, official, today, air) : ""}
            ${official && open === "qr" ? qrPoster(s, official) : ""}
          </div>`;
        }).join("")}
      </div>`;
    // Render gambar QR code ke elemen <img> dan pasang link download PNG-nya
    el.querySelectorAll("[data-qr-for]").forEach(async (img) => {
      try { const cv = await PA.qrCanvas(schoolUrl(img.dataset.qrFor)); img.src = cv.toDataURL("image/png"); img.closest("[data-qr-box]").querySelector("[data-qr-dl]").href = img.src; } catch (e) { img.alt = "QR gagal dibuat"; }
    });
  }

  // schoolUrl: bikin URL tujuan scan QR yang ngarah ke halaman status-sekolah.html?school=<slug>
  const schoolUrl = (slug) => new URL(PA.url("status-sekolah", { school: slug }), location.href).href;

  // announcementText & announcementCard: nyusun format teks + kartu pengumuman resmi siap Salin, WhatsApp, atau Cetak
  function announcementText(s, city, status, date, ispu) {
    return ["PENGUMUMAN STATUS SEKOLAH", "", s.name, city.name, "", `Status: ${status.label.toUpperCase()}`, `Tanggal: ${date}`,
      ispu != null ? `ISPU: ${ispu}` : "", status.reason, "", `Sumber: PyroAlert Karhutla '26 (${PA.SETTINGS.PUBLIC_URL})`, "Bukan pengganti BMKG/BNPB."].join("\n");
  }
  function announcementCard(s, city, status, date, air) {
    const ispu = air && air.ispuNow ? air.ispuNow.value : null;
    const text = announcementText(s, city, status, date, ispu);
    return `
      <div class="pa-card announcement-card admin-panel mt-2" data-ann="${s.slug}">
        <div class="d-flex align-items-start justify-content-between gap-lg mb-3">
          <div><p class="pa-card-label">Pengumuman Resmi</p><p class="fw-semibold mt-1">${esc(s.name)}</p><p class="tx-sm tc-slate-400">${esc(city.name)} • ${esc(date)}</p></div>
          ${PA.statusBadge(status, false, "lg")}
        </div>
        <p class="tx-sm tc-slate-600 lh-relaxed mb-3">${esc(status.reason)}</p>
        ${ispu != null ? `<p class="tx-xs tc-slate-400 mb-3">ISPU saat keputusan: ${ispu}</p>` : ""}
        <p class="print-only tx-xs tc-slate-400 mt-2">Sumber: PyroAlert Karhutla '26 — Bukan pengganti BMKG/BNPB.</p>
        <div class="d-flex gap-sm no-print mt-3">
          <button class="btn-pa btn-outline flex-1" data-copy-ann="${esc(encodeURIComponent(text))}">Salin</button>
          <a class="btn-pa btn-green flex-1" href="${PA.waShareUrl(text)}" target="_blank" rel="noopener">WhatsApp</a>
          <button class="btn-pa btn-outline flex-1" data-print="${s.slug}">Cetak</button>
        </div>
      </div>`;
  }

  // qrPoster: nampilin kotak poster QR code yang bisa ditempel di gerbang/mading sekolah
  function qrPoster(s, status) {
    const url = schoolUrl(s.slug);
    return `
      <div class="d-flex flex-column align-items-center gap-md p-3 r-3xl bgc-white bd bc-slate-200 sh-sm admin-panel mt-2" data-qr-box>
        <img data-qr-for="${s.slug}" width="160" height="160" class="r-xl" alt="QR kode status ${esc(s.name)}">
        <div class="text-center">
          <p class="tx-sm fw-semibold tc-slate-700 mb-1">${esc(s.name)}</p>${PA.statusBadge(status, false, "sm")}
          <p class="tx-xs tc-slate-400 mt-2 break-all"><a class="tc-slate-400" href="${url}" target="_blank">${esc(url)}</a></p>
          <a class="btn-pa btn-soft tx-xs mt-2" data-qr-dl download="qr-${s.slug}.png">${ic("download", 12)} Unduh QR</a>
        </div>
      </div>`;
  }

  // openApprove: ngebuka modal pengesahan status oleh Kepala Sekolah/Dinas.
  // Kepsek bisa ngikutin rekomendasi mesin atau milih status lain + nulis catatan, lalu disimpen ke log audit berantai hash.
  function openApprove(slug) {
    const s = citySchools().find((x) => x.slug === slug);
    if (!s) return;
    const air = cityAir();
    const recommended = PA.evaluateSchoolStatus(ispuSeries(), isVulnerableSchool(s));
    let decided = recommended.code;
    const colors = { NORMAL: "#10b981", WASPADA: "#eab308", HYBRID: "#f97316", DARING_DARURAT: "#dc2626" };
    PA.openSheet({
      title: `Setujui Status — ${s.name}`,
      html: `
        <div class="d-flex flex-column gap-xl">
          <div><p class="tx-xs tc-slate-400 mb-2 upper-wide fw-medium">Rekomendasi mesin</p>${PA.statusBadge(recommended, false, "sm")}
            <p class="tx-xs tc-slate-400 mt-2 lh-relaxed">${esc(recommended.reason)}</p></div>
          <div><p class="tx-xs tc-slate-400 mb-3 upper-wide fw-medium">Status yang disetujui</p>
            <div class="d-flex flex-wrap gap-sm" data-decide>${CODES.map((c) => `<button class="decision-btn" data-code="${c}">${LABELS[c]}</button>`).join("")}</div></div>
          <div><label class="tx-xs tc-slate-400 mb-2 d-block upper-wide fw-medium" for="ap-note">Catatan (opsional)</label>
            <textarea id="ap-note" class="pa-input" rows="2" maxlength="300" placeholder="Alasan perubahan dari rekomendasi..."></textarea></div>
          <button class="btn-pa btn-blue btn-block" data-approve-go>Setujui</button>
        </div>`,
      onMount(body, close) {
        const paint = () => body.querySelectorAll("[data-code]").forEach((b) => {
          const on = b.dataset.code === decided;
          b.classList.toggle("active", on); b.style.background = on ? colors[b.dataset.code] : "";
        });
        paint();
        body.querySelector("[data-decide]").addEventListener("click", (e) => { const b = e.target.closest("[data-code]"); if (b) { decided = b.dataset.code; paint(); } });
        body.querySelector("[data-approve-go]").addEventListener("click", async (e) => {
          const btn = e.currentTarget; btn.disabled = true; btn.textContent = "Menyimpan…";
          const note = body.querySelector("#ap-note").value.trim();
          const payload = { at: new Date().toISOString(), cityId: PA.getCityId(), school: s.slug, ispu: air && air.ispuNow ? air.ispuNow.value : 0,
            recommended: recommended.code, decided, approver: "Kepala Sekolah/Dinas (demo)" };
          if (note) payload.note = note;
          log = await PA.appendDecision(log, payload);
          PA.store.set(DECISIONS_KEY, log);
          chainValid = true;
          close();
          PA.toast(`Status ${s.name}: ${LABELS[decided]} ✓`);
          renderSchoolItems(); renderAdmin(); renderAudit();
        });
      },
    });
  }

  /* ═════════ Simulasi ═════════ */
  // Nilai default awal slider simulasi: ISPU 150 selama 4 jam
  // 📍 UBAH DI SINI: nilai awal slider simulasi
  const sim = { ispu: 150, hours: 4 };

  // renderSimulation: ngerender panel interaktif "Simulasi Status" di kolom kanan (slider ISPU 0-500 & Durasi 1-24 jam).
  // Setiap slider digeser, event 'input' langsung manggil updateSimulation() tanpa ngubah data asli.
  function renderSimulation() {
    const el = $("#simulation");
    if (!el.querySelector("[data-sim]")) {
      el.innerHTML = `
        <div class="pa-card" data-sim>
          <p class="pa-card-label mb-3">Simulasi Status (log terpisah)</p>
          <div class="stack">
            <div><label class="tx-sm tc-slate-600 mb-2 d-flex justify-content-between"><span>ISPU</span><span class="fw-bold tc-slate-800" data-sim-ispu></span></label>
              <input type="range" class="pa-range" min="0" max="500" value="${sim.ispu}" data-sim-in="ispu" aria-label="Nilai ISPU simulasi"></div>
            <div><label class="tx-sm tc-slate-600 mb-2 d-flex justify-content-between"><span>Durasi</span><span class="fw-bold tc-slate-800" data-sim-hours></span></label>
              <input type="range" class="pa-range" min="1" max="24" value="${sim.hours}" data-sim-in="hours" aria-label="Durasi jam simulasi"></div>
            <div data-sim-result></div>
            <p class="tx-xs tc-slate-400">Simulasi tidak memengaruhi status resmi.</p>
          </div>
        </div>`;
      el.addEventListener("input", (e) => { const k = e.target.dataset.simIn; if (k) { sim[k] = Number(e.target.value); updateSimulation(); } });
    }
    updateSimulation();
  }

  // updateSimulation: ngitung hasil simulasi secara real-time.
  // Caranya: bikin array 24 jam tiruan (jam awal diisi 0, lalu 'sim.hours' jam terakhir diisi angka 'sim.ispu'),
  // terus dilempar ke mesin rumus PA.deriveStatusTimeline() buat dapet status akhir & alasannya.
  function updateSimulation() {
    const el = $("#simulation"), vulnerable = PA.modes.vulnerable;
    const series = [...Array(Math.max(0, 24 - sim.hours)).fill(0), ...Array(sim.hours).fill(sim.ispu)];
    const tl = PA.deriveStatusTimeline(series, PA.rulesFor(vulnerable));
    const r = tl[tl.length - 1];
    el.querySelector("[data-sim-ispu]").textContent = sim.ispu;
    el.querySelector("[data-sim-ispu]").style.color = PA.ISPU_META[PA.ispuCategory(sim.ispu)].color === "#111827" ? "" : PA.ISPU_META[PA.ispuCategory(sim.ispu)].color;
    el.querySelector("[data-sim-hours]").textContent = `${sim.hours} jam`;
    el.querySelector("[data-sim-result]").innerHTML = `
      <div class="d-flex align-items-center gap-md p-3 r-2xl bgc-slate-50 ${r.level >= 2 ? "animate-pulse" : ""}">
        ${PA.statusBadge(r, vulnerable, "md")}<p class="tx-xs tc-slate-500 lh-relaxed flex-1">${esc(r.reason)}</p>
      </div>`;
  }

  /* ═════════ Aturan ═════════ */
  // renderRules: nampilin kartu referensi aturan ambang batas ISPU (Waspada, Hybrid, Daring Darurat)
  // beserta syarat turun level (histeresis 3 jam di bawah ambang). Kalau Mode Rentan aktif, angka batas otomatis dikurangi 50.
  function renderRules() {
    const v = PA.modes.vulnerable, R = PA.SCHOOL_RULES, off = v ? R.vulnerableOffset : 0;
    const rules = [["Waspada", "tc-yellow-600", R.waspada], ["Hybrid", "tc-orange-600", R.hybrid], ["Daring Darurat", "tc-red-600", R.daring]];
    $("#rule-card").innerHTML = `
      <div class="pa-card">
        <p class="pa-card-label mb-3">Aturan Status${v ? " (Mode Rentan)" : ""}</p>
        <div class="d-flex flex-column gap-10">
          ${rules.map(([l, c, r]) => `<div class="d-flex align-items-center justify-content-between tx-sm"><span class="fw-semibold ${c}">${l}</span><span class="tc-slate-400 tx-xs">ISPU &gt; ${r.above - off} selama ${r.hours} jam</span></div>`).join("")}
          <div class="d-flex align-items-center justify-content-between tx-sm bd-t pt-2 mt-1"><span class="tc-slate-400 fw-medium">Turun level</span><span class="tc-slate-400 tx-xs">${R.hysteresisHours} jam di bawah ambang</span></div>
        </div>
        ${v ? `<p class="tx-xs tc-amber-600 mt-3 bgc-amber-50 r-xl px-3 py-2">⚠ Ambang diturunkan ${R.vulnerableOffset} poin untuk PAUD/SLB.</p>` : ""}
      </div>`;
  }

  /* ═════════ Log audit ═════════ */
  // renderAudit: nampilin riwayat keputusan resmi kepsek (dari terbaru ke terlama)
  // lengkap dengan potongan kode hash SHA-256 (#hash <- prevHash) dan status apakah rantai log utuh atau rusak.
  function renderAudit() {
    const el = $("#audit-log");
    if (!log.length) { el.innerHTML = `<p class="tx-xs tc-slate-400">Belum ada keputusan resmi.</p>`; return; }
    const nameOf = (slug) => { const s = PA.SCHOOLS.find((x) => x.slug === slug); return s ? s.name : slug; };
    el.innerHTML = `
      <div class="stack-sm">
        <div class="d-flex align-items-center gap-sm flex-wrap">
          <p class="pa-card-label">Log Keputusan</p>
          ${chainValid === true ? `<span class="tx-xs tc-emerald-600">Rantai log utuh ✓</span>` : ""}
          ${chainValid === false ? `<span class="tx-xs tc-red-500">Log rusak pada entri</span>` : ""}
        </div>
        <div class="d-flex flex-column gap-xs overflow-auto" style="max-height:12rem">
          ${[...log].reverse().map((e) => `
            <div class="audit-entry" title="hash ${e.hash.slice(0, 16)}…">
              <div class="d-flex justify-content-between gap-sm"><span class="fw-semibold text-truncate tc-slate-700">${esc(nameOf(e.school))}</span><span class="tc-slate-400 flex-shrink-0">${new Date(e.at).toLocaleString("id-ID")}</span></div>
              <p class="tc-slate-500 mt-1">Mesin: ${e.recommended} → <span class="fw-semibold tc-slate-700">${e.decided}</span>${e.note ? ` • ${esc(e.note)}` : ""}</p>
              <p class="font-mono tx-9 tc-slate-300 mt-1">#${e.hash.slice(0, 12)} ← ${e.prevHash.slice(0, 8)}</p>
            </div>`).join("")}
        </div>
      </div>`;
  }

  /* ═════════ orkestrasi ═════════ */
  // renderAll: fungsi "dirigen" utama yang ngecek status loading/error data udara,
  // lalu manggil ulang ketujuh fungsi render bagian di atas secara berurutan.
  function renderAll() {
    const city = PA.currentCity();
    document.title = `Sekolah ${city.name} — PyroAlert Karhutla '26`;
    const air = cityAir(), main = $("#sekolah-main"), state = $("#sekolah-state");
    if (airState.isLoading && !air) { state.innerHTML = `<div class="stack">${PA.skeleton("", "height:5rem")}${PA.skeleton("", "height:12rem")}</div>`; main.hidden = true; return; }
    if (airState.error && !air) { state.innerHTML = PA.errorCard("Gagal memuat data udara.", "data-retry-air"); main.hidden = true; return; }
    main.hidden = false;
    state.innerHTML = airState.envelope && airState.envelope.stale ? `<div class="mb-3">${PA.staleBanner(air ? air.updatedLocal : "-", "data-retry-air")}</div>` : "";
    renderTomorrow(); renderRole(); renderSchoolShell(); renderAdmin(); renderSimulation(); renderRules(); renderAudit();
  }

  // Inisialisasi navigasi shell global + berlangganan perubahan data udara & event ganti kota/mode rentan
  PA.initShell();
  PA.air.subscribe((st) => { airState = st; renderAll(); });
  document.addEventListener("pa:city", () => { ui.query = ""; ui.level = "SEMUA"; ui.openPanel = {}; renderAll(); });
  document.addEventListener("pa:modes", renderAll);

  // Event listener ketikan pada kotak pencarian nama sekolah
  document.addEventListener("input", (e) => { if (e.target.matches("[data-school-q]")) { ui.query = e.target.value; renderSchoolItems(); } });

  // Event listener submit form PIN Kepala Sekolah/Dinas
  document.addEventListener("submit", (e) => {
    if (!e.target.matches("[data-pin-form]")) return;
    e.preventDefault();
    if (e.target.querySelector("[data-pin]").value === PA.SETTINGS.DEMO_PIN) {
      PA.store.set(ADMIN_KEY, true); ui.pinOpen = false; ui.pinError = "";
      PA.toast("Masuk sebagai Kepala Sekolah/Dinas"); renderRole(); renderAdmin();
    } else { ui.pinError = "PIN salah."; renderRole(); }
  });

  // Event delegation buat semua tombol klik di halaman Sekolah:
  // retry data udara, buka/tutup/logout PIN admin, klik filter jenjang, buka modal "Kenapa?",
  // buka modal "Setujui", buka/tutup panel Pengumuman & QR Poster, salin teks pengumuman, dan cetak pengumuman.
  document.addEventListener("click", async (e) => {
    const t = e.target;
    if (t.closest("[data-retry-air]")) PA.air.retry();
    else if (t.closest("[data-pin-open]")) { ui.pinOpen = true; renderRole(); }
    else if (t.closest("[data-pin-cancel]")) { ui.pinOpen = false; ui.pinError = ""; renderRole(); }
    else if (t.closest("[data-logout]")) { PA.store.set(ADMIN_KEY, false); renderRole(); renderAdmin(); }
    else if (t.closest("[data-level]")) { ui.level = t.closest("[data-level]").dataset.level; renderSchoolItems(); }
    else if (t.closest("[data-why]")) openWhy(t.closest("[data-why]").dataset.why);
    else if (t.closest("[data-approve]")) openApprove(t.closest("[data-approve]").dataset.approve);
    else if (t.closest("[data-panel]")) {
      const [slug, kind] = t.closest("[data-panel]").dataset.panel.split(":");
      ui.openPanel[slug] = ui.openPanel[slug] === kind ? null : kind; renderAdmin();
    } else if (t.closest("[data-copy-ann]")) {
      if (await PA.copyText(decodeURIComponent(t.closest("[data-copy-ann]").dataset.copyAnn))) PA.toast("Pengumuman disalin");
    } else if (t.closest("[data-print]")) {
      const card = document.querySelector(`[data-ann="${t.closest("[data-print]").dataset.print}"]`);
      document.body.classList.add("printing-announcement"); card.classList.add("print-target");
      window.print();
      setTimeout(() => { document.body.classList.remove("printing-announcement"); card.classList.remove("print-target"); }, 500);
    }
  });
})(window.PA);