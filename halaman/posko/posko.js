/* ============================================================
 * HALAMAN POSKO — fasilitas kesehatan, stok APD, laporan warga
 * Data: api/openstreetmap-fasilitas.js, api/supabase-laporan-stok.js · Logika: logika/bukti-foto.js
 * 
 * DAFTAR ISI (cari judul bagian dengan Ctrl+F):
 *    1. Kontak darurat
 *    2. Fasilitas
 *    3. Laporan warga
 *   ★ orkestrasi — mengatur kapan semua bagian digambar ulang
 * ============================================================ */
(function (PA) {
  "use strict";
  const { esc, ic, $ } = PA;
  // 📍 UBAH DI SINI: nama jenis fasilitas
  const TYPE_LABEL = { RS: "Rumah Sakit", PUSKESMAS_KLINIK: "Puskesmas / Klinik", APOTEK: "Apotek", POSKO: "Posko" };
  const TYPE_ICON = { RS: "cross", PUSKESMAS_KLINIK: "building-2", APOTEK: "pill", POSKO: "tent" };
  const FILTERS = [["SEMUA", "Semua"], ["RS", "RS"], ["PUSKESMAS_KLINIK", "Puskesmas/Klinik"], ["APOTEK", "Apotek"], ["POSKO", "Posko"]];
  const LEVELS = ["BANYAK", "MENIPIS", "HABIS"];
  const EVIDENCE_COLOR = { TERVERIFIKASI: "tc-emerald-700", SEBAGIAN: "tc-amber-700", TIDAK_SESUAI: "tc-red-600", BELUM_TERVERIFIKASI: "tc-slate-500" };
  // 📍 UBAH DI SINI: jumlah fasilitas per halaman
  const PAGE = 15;

  let facState = { isLoading: true }, airState = PA.air.state, unsub = null;
  const ui = { filter: "SEMUA", shown: PAGE };
  const stockOverrides = () => PA.store.get("eduair.stock", {});
  const reports = () => PA.store.get("eduair.reports", []);
  const facilities = () => (facState.envelope ? facState.envelope.data : null);
  const isUrgent = () => {
    const a = airState.envelope && airState.envelope.data.find((x) => x.cityId === PA.getCityId());
    return !!a && a.status.level >= 2;
  };
  const stockOf = (id) => stockOverrides()[id] || Object.fromEntries(PA.STOCK_ITEMS.map((i) => [i, PA.demoStockLevel(id, i)]));

  function bindFacilities() {
    if (unsub) unsub();
    facState = { isLoading: true };
    unsub = PA.facilities(PA.getCityId()).subscribe((st) => { facState = st; renderAll(); });
  }

  /* ═════════ Kontak darurat ═════════ */
  // 📍 UBAH DI SINI: nomor kontak darurat
  const EMERGENCY = [["BNPB", "117"], ["BMKG", "(021) 6546318"], ["Damkar", "113"]];
  const emergencyCard = () => `
    <div class="emergency">
      <p class="tx-sm fw-bold tc-red-700 mb-3">🚨 Kontak Darurat</p>
      <div class="d-flex flex-column gap-sm">
        ${EMERGENCY.map(([n, num]) => `<div class="d-flex align-items-center justify-content-between tx-sm"><span class="tc-slate-700">${n}</span><a href="tel:${num.replace(/[^0-9]/g, "")}">${num}</a></div>`).join("")}
      </div>
    </div>`;

  /* ═════════ Fasilitas ═════════ */
  function facilityCard(f) {
    const stock = stockOf(f.id);
    return `
      <div class="d-flex flex-column gap-sm">
        <div class="facility-card">
          <div class="d-flex align-items-start gap-md">
            <div class="fac-ic fac-${f.type}">${ic(TYPE_ICON[f.type], 16)}</div>
            <div class="flex-1">
              <div class="d-flex align-items-center gap-xs mb-1"><span class="tx-10 fw-semibold tc-slate-400">${TYPE_LABEL[f.type]}</span>${f.seeded ? PA.demoChip() : ""}</div>
              <p class="tx-sm fw-bold tc-slate-800 text-truncate">${esc(f.name)}</p>
              ${f.address ? `<p class="tx-xs tc-slate-400 mt-1 text-truncate">${esc(f.address)}</p>` : ""}
            </div>
            <span class="tx-xs fw-bold tc-slate-500 bgc-slate-100 px-2 py-1 r-xl flex-shrink-0 text-nowrap">${f.distanceKm} km</span>
          </div>
          <div class="d-flex gap-sm">
            ${f.phone ? `<a class="fac-action call" href="tel:${esc(f.phone.replace(/[^0-9+]/g, ""))}">${ic("phone", 12)}${esc(f.phone)}</a>` : ""}
            <a class="fac-action map ${f.phone ? "" : "flex-1"}" href="https://www.google.com/maps?q=${f.lat},${f.lon}" target="_blank" rel="noopener noreferrer">${ic("map-pin", 12)}Peta</a>
          </div>
          <p class="tx-10 tc-slate-300">${f.seeded ? "Data seed — belum terverifikasi lapangan" : "Sumber: OpenStreetMap (ODbL)"}</p>
        </div>
        <div class="d-flex flex-column gap-xs">
          <p class="tx-xs tc-slate-400">${esc(f.name)}</p>
          <div class="d-flex flex-wrap gap-xs">${PA.STOCK_ITEMS.map((i) => `<span class="stock-chip stock-${stock[i] || "BANYAK"}">${i}: ${(stock[i] || "BANYAK").toLowerCase()}</span>`).join("")}</div>
        </div>
        <button class="link-btn tx-xs tc-blue-400 link-dotted align-self-start" data-stock="${esc(f.id)}">Update stok</button>
      </div>`;
  }
  function renderFacilities() {
    const el = $("#fac-list"), list = facilities() || [];
    $("#fac-filters").innerHTML = FILTERS.map(([k, l]) => `<button class="chip ${ui.filter === k ? "active" : ""}" data-ffilter="${k}">${l}</button>`).join("");
    const filtered = ui.filter === "SEMUA" ? list : list.filter((f) => f.type === ui.filter);
    if (!filtered.length) { el.innerHTML = PA.emptyState("Tidak ada fasilitas untuk filter ini.", "🏥"); return; }
    const env = facState.envelope;
    el.innerHTML = `
      ${env && env.pending ? `<p class="tx-xs tc-blue-700 bgc-blue-50 bd bc-blue-200 r-xl px-3 py-2 animate-pulse">Memuat fasilitas dari OpenStreetMap… sementara menampilkan data seed.</p>`
        : env && env.demo ? `<p class="tx-xs tc-amber-700 bgc-amber-50 bd bc-amber-200 r-xl px-3 py-2">Overpass (OpenStreetMap) sedang tidak tersedia — menampilkan data seed. ${PA.demoChip()} <button class="link-btn tc-amber-700 fw-semibold link-dotted" data-retry-fac>Coba lagi</button></p>` : ""}
      <p class="tx-xs tc-slate-400">${filtered.length} fasilitas · ${esc(env ? (env.pending ? "Data seed" : env.source) : "")}</p>
      ${filtered.slice(0, ui.shown).map(facilityCard).join("")}
      ${ui.shown < filtered.length ? `<button class="btn-pa btn-outline r-2xl py-2 tc-slate-500" data-fmore>Muat lebih banyak (${filtered.length - ui.shown} tersisa)</button>` : ""}`;
  }

  function openStock(id) {
    const f = (facilities() || []).find((x) => x.id === id);
    if (!f) return;
    const draft = Object.assign({}, stockOf(id));
    PA.openSheet({
      title: `Stok — ${f.name}`,
      html: `
        <div class="stack">
          ${PA.STOCK_ITEMS.map((item) => `
            <div class="d-flex align-items-center justify-content-between gap-md flex-wrap">
              <span class="tx-sm fw-medium tc-slate-700">${item}</span>
              <div class="d-flex gap-xs">${LEVELS.map((l) => `<button class="lvl-btn" data-item="${item}" data-lvl="${l}">${l.toLowerCase()}</button>`).join("")}</div>
            </div>`).join("")}
          <div><label class="tx-xs tc-slate-400 mb-2 d-block upper-wide fw-medium" for="stk-pass">Passcode petugas</label>
            <input id="stk-pass" type="password" class="pa-input w-100 py-2" placeholder="Masukkan passcode" aria-label="Passcode petugas" autocomplete="off"></div>
          <p class="tx-xs tc-red-500" data-err></p>
          <button class="btn-pa btn-blue btn-block" data-save>Simpan Stok</button>
        </div>`,
      onMount(body, close) {
        const paint = () => body.querySelectorAll("[data-lvl]").forEach((b) => {
          LEVELS.forEach((l) => b.classList.remove(`on-${l}`));
          if (draft[b.dataset.item] === b.dataset.lvl) b.classList.add(`on-${b.dataset.lvl}`);
        });
        paint();
        body.addEventListener("click", async (e) => {
          const b = e.target.closest("[data-lvl]");
          if (b) { draft[b.dataset.item] = b.dataset.lvl; paint(); return; }
          if (!e.target.closest("[data-save]")) return;
          const btn = body.querySelector("[data-save]");
          btn.disabled = true; btn.textContent = "Menyimpan…";
          const r = await PA.postStock(id, draft, body.querySelector("#stk-pass").value);
          btn.disabled = false; btn.textContent = "Simpan Stok";
          if (r.ok) {
            const all = stockOverrides(); all[id] = draft; PA.store.set("eduair.stock", all);
            close(); renderFacilities(); PA.toast(r.demo ? "Stok disimpan (mode demo, di perangkat ini)" : "Stok tersimpan");
          } else body.querySelector("[data-err]").textContent = r.error || "Gagal menyimpan.";
        });
      },
    });
  }

  /* ═════════ Laporan warga ═════════ */
  function openReport() {
    const city = PA.currentCity();
    let evidence = null;
    PA.openSheet({
      title: "Laporkan Asap",
      html: `
        <div class="stack" data-form>
          <div><label class="tx-xs tc-slate-400 mb-2 d-block upper-wide fw-medium" for="rp-desc">Deskripsi (wajib)</label>
            <textarea id="rp-desc" class="pa-input" rows="3" maxlength="500" placeholder="Lokasi, kondisi asap, waktu…"></textarea>
            <p class="tx-10 tc-slate-300 text-end mt-1" data-len>0/500</p></div>
          <div class="stack-sm">
            <label class="tx-xs tc-slate-400 d-block" for="rp-file">Lampirkan foto asap (opsional)</label>
            <input id="rp-file" type="file" accept="image/*" class="file-input" aria-label="Upload foto bukti">
            <div data-evidence></div>
          </div>
          <button class="btn-pa btn-blue btn-block" data-send disabled>Kirim Laporan</button>
        </div>`,
      onMount(body, close) {
        const desc = body.querySelector("#rp-desc"), send = body.querySelector("[data-send]");
        desc.addEventListener("input", () => { send.disabled = !desc.value.trim(); body.querySelector("[data-len]").textContent = `${desc.value.length}/500`; });
        body.querySelector("#rp-file").addEventListener("change", async (e) => {
          const file = e.target.files[0], box = body.querySelector("[data-evidence]");
          if (!file) { evidence = null; box.innerHTML = ""; return; }
          box.innerHTML = `<p class="tx-xs tc-slate-400 animate-pulse">Menganalisis EXIF…</p>`;
          evidence = await PA.analyzeFile(file, { lat: city.lat, lon: city.lon });
          const r = evidence.result;
          box.innerHTML = `
            <div class="r-2xl bgc-slate-50 p-3 tx-xs d-flex flex-column gap-xs" style="animation:pa-pop-in .2s ease-out">
              <p class="fw-semibold ${EVIDENCE_COLOR[r.status]}">${r.status.replace(/_/g, " ")}</p>
              ${r.reasons.map((x) => `<p class="tc-slate-500">• ${esc(x)}</p>`).join("")}
              ${evidence.hash ? `<p class="font-mono tx-10 tc-slate-400 break-all">SHA-256: ${evidence.hash.slice(0, 32)}…</p>` : ""}
              <p class="tc-slate-400 mt-1">EXIF dapat dimanipulasi, bukan bukti hukum.</p>
            </div>`;
        });
        send.addEventListener("click", async () => {
          if (!desc.value.trim()) return;
          send.disabled = true; send.textContent = "Mengirim…";
          const hash = evidence && evidence.hash ? evidence.hash : [...crypto.getRandomValues(new Uint8Array(8))].map((b) => b.toString(16).padStart(2, "0")).join("");
          const reportId = PA.buildReportId(hash, new Date());
          const status = evidence ? evidence.result.status : "BELUM_TERVERIFIKASI";
          const res = await PA.postReport({ cityId: city.id, description: desc.value.trim(), evidenceHash: evidence ? evidence.hash : "", status, reportId });
          if (!res.ok) { send.disabled = false; send.textContent = "Kirim Laporan"; PA.toast(res.error || "Gagal mengirim"); return; }
          PA.store.set("eduair.reports", [{ reportId, description: desc.value.trim(), at: new Date().toISOString(), status, cityId: city.id }, ...reports()].slice(0, 50));
          body.innerHTML = `
            <div class="text-center py-4" style="animation:pa-pop-in .25s ease-out">
              <p class="tx-3xl mb-3">✅</p>
              <p class="tc-emerald-600 fw-semibold mb-2">Laporan dikirim!</p>
              <p class="tx-sm tc-slate-600">ID: <span class="font-mono fw-bold">${reportId}</span></p>
              ${res.demo ? `<p class="tx-xs tc-slate-400 mt-2">Mode demo — laporan disimpan di perangkat ini.</p>` : ""}
              <button class="link-btn mt-3 tx-sm tc-blue-500" data-done>Tutup</button>
            </div>`;
          body.querySelector("[data-done]").onclick = close;
          renderReports();
        });
      },
    });
  }
  function renderReports() {
    const list = reports();
    $("#recent-reports").innerHTML = !list.length ? "" : `
      <div class="stack-sm">
        <p class="pa-card-label">Laporan Terakhir</p>
        ${list.slice(0, 5).map((r) => `
          <div class="report-entry">
            <div class="d-flex justify-content-between gap-sm"><span class="font-mono fw-semibold tc-slate-600">${esc(r.reportId)}</span><span class="tc-slate-400">${new Date(r.at).toLocaleString("id-ID")}</span></div>
            <p class="tc-slate-500 mt-1 text-truncate">${esc(r.description)}</p>
          </div>`).join("")}
      </div>`;
  }

  /* ═════════ orkestrasi ═════════ */
  function renderAll() {
    document.title = `Posko ${PA.currentCity().name} — PyroAlert Karhutla '26`;
    const state = $("#pk-state"), body = $("#pk-body");
    if (facState.isLoading && !facilities()) { body.hidden = true; state.innerHTML = `<div class="stack">${PA.skeleton("", "height:5rem")}${PA.skeleton("", "height:16rem")}</div>`; return; }
    if (facState.error && !facilities()) { body.hidden = true; state.innerHTML = PA.errorCard("Gagal memuat fasilitas.", "data-retry-fac"); return; }
    body.hidden = false;
    const urgent = isUrgent();
    state.innerHTML = (facState.envelope && facState.envelope.stale ? `<div class="mb-3">${PA.staleBanner("-", "data-retry-fac")}</div>` : "") + (urgent ? `<div class="mb-3">${emergencyCard()}</div>` : "");
    $("#emergency-side").innerHTML = urgent ? "" : emergencyCard();
    renderFacilities(); renderReports();
  }

  PA.initShell();
  PA.hydrateIcons(document.getElementById("pk-body"));
  bindFacilities();
  PA.air.subscribe((st) => { airState = st; if (facilities()) renderAll(); });
  document.addEventListener("pa:city", () => { ui.shown = PAGE; ui.filter = "SEMUA"; bindFacilities(); });
  document.addEventListener("click", (e) => {
    const t = e.target;
    if (t.closest("[data-retry-fac]")) PA.facilities(PA.getCityId()).retry();
    else if (t.closest("[data-ffilter]")) { ui.filter = t.closest("[data-ffilter]").dataset.ffilter; ui.shown = PAGE; renderFacilities(); }
    else if (t.closest("[data-fmore]")) { ui.shown += PAGE; renderFacilities(); }
    else if (t.closest("[data-stock]")) openStock(t.closest("[data-stock]").dataset.stock);
    else if (t.closest("[data-open-report]")) openReport();
  });
})(window.PA);
