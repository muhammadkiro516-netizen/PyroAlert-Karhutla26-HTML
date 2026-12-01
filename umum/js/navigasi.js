/* ============================================================
 * UMUM — NAVIGASI & STATE APLIKASI
 * Kota aktif (?kota= di URL + localStorage) · Mode Rentan & Hemat Data
 * Shell: navigasi pil, strip kota, pencarian kota, pengaturan · Service worker (PWA).
 * ============================================================ */
(function (PA) {
  "use strict";
  const { esc, $, $$ } = PA;

  /* ───────── Status kota (URL ?kota= → localStorage) ───────── */
  const CITY_KEY = "eduair-city";
  function initialCityId() {
    const q = new URLSearchParams(location.search).get("kota");
    if (q && PA.getCity(q)) { PA.store.set(CITY_KEY, q); return q; }
    const stored = PA.store.get(CITY_KEY, null);
    if (stored && PA.getCity(stored)) return stored;
    return PA.DEFAULT_CITY;
  }
  let cityId = null;
  PA.getCityId = () => cityId || (cityId = initialCityId());
  PA.currentCity = () => PA.getCity(PA.getCityId()) || PA.getCity(PA.DEFAULT_CITY);
  PA.setCity = function (id) {
    if (!PA.getCity(id) || id === PA.getCityId()) return;
    cityId = id;
    PA.store.set(CITY_KEY, id);
    const url = new URL(location.href);
    url.searchParams.set("kota", id);
    history.replaceState(null, "", url);
    document.dispatchEvent(new CustomEvent("pa:city", { detail: PA.currentCity() }));
  };
  PA.detectLocation = function (btn) {
    if (!navigator.geolocation) { PA.toast("Lokasi tidak didukung peramban ini"); return; }
    if (btn) btn.classList.add("locating");
    navigator.geolocation.getCurrentPosition((pos) => {
      if (btn) btn.classList.remove("locating");
      const { item } = PA.nearest({ lat: pos.coords.latitude, lon: pos.coords.longitude }, PA.CITIES);
      PA.setCity(item.id);
      PA.toast(`Kota terdekat: ${item.name}`);
    }, () => { if (btn) btn.classList.remove("locating"); PA.toast("Izin lokasi ditolak / tidak tersedia"); }, { timeout: 8000 });
  };
  /* ───────── Mode (rentan / hemat data) ───────── */
  PA.modes = {
    get vulnerable() { return !!PA.store.get("eduair-vulnerable", false); },
    get lowData() { return !!PA.store.get("eduair-lowdata", false); },
    set(key, val) {
      PA.store.set(key === "vulnerable" ? "eduair-vulnerable" : "eduair-lowdata", !!val);
      document.dispatchEvent(new CustomEvent("pa:modes"));
    },
  };
  /* ───────── Shell: nav pil, strip kota, banner mode, pengaturan ───────── */
  function renderCityStrip() {
    const host = $("#city-strip");
    if (!host) return;
    const city = PA.currentCity();
    const popular = PA.POPULAR_CITY_IDS.map(PA.getCity).filter(Boolean);
    const quick = popular.filter((c) => c.id !== city.id).slice(0, 6);
    const isPopular = popular.some((c) => c.id === city.id);
    host.innerHTML = `
      <div class="city-row">
        <button class="city-active" data-open-search aria-label="Pilih kota: ${esc(city.name)}">
          ${PA.ic("map-pin", 12, "tc-orange-400")}
          <div class="min-w-0"><p class="name">${esc(city.name)}</p><p class="prov">${esc(city.province)}</p></div>
          ${PA.ic("chevron-down", 12, "chev")}
        </button>
        <div class="v-divider"></div>
        <div class="quick-cities scrollbar-none">
          ${quick.map((c) => `<button class="quick-city" data-city="${c.id}">${esc(c.name)}</button>`).join("")}
          ${!isPopular ? `<button class="quick-city dashed" data-open-search>+ kota lain</button>` : ""}
        </div>
        <div class="v-divider"></div>
        <div class="d-flex gap-xs flex-shrink-0">
          <button class="strip-btn" data-open-search aria-label="Cari kota">${PA.ic("search", 13)}<span>Cari</span></button>
          <button class="strip-btn loc" data-locate aria-label="Gunakan lokasi saya">${PA.ic("map-pin", 13)}<span>Lokasi</span></button>
        </div>
      </div>
      <p class="tx-10 tc-slate-400 text-end pe-1 pb-1">${PA.CITIES.length} kota tersedia</p>`;
  }

  function renderModeBanner() {
    const host = $("#mode-banner");
    if (!host) return;
    const active = [PA.modes.vulnerable && "Mode Rentan", PA.modes.lowData && "Mode Hemat Data"].filter(Boolean);
    host.innerHTML = active.length ? `<div class="mode-banner">${active.map((m) => `<span>${m}</span>`).join("")}</div>` : "";
  }

  function openCitySearch() {
    const current = PA.getCityId();
    const ORDER = ["Sumatera", "Jawa", "Kalimantan", "Bali & Nusa Tenggara", "Sulawesi", "Maluku & Papua"];
    const root = document.createElement("div");
    root.className = "city-modal";
    root.innerHTML = `
      <div class="backdrop" data-close></div>
      <div class="panel" role="dialog" aria-modal="true" aria-label="Cari kota">
        <div class="handle"><div></div></div>
        <div class="head">
          <div class="field">${PA.ic("search", 16)}<input type="search" autocomplete="off" placeholder="Cari kota atau provinsi…" aria-label="Cari kota"></div>
          <button class="round-x" data-close aria-label="Tutup pencarian">${PA.ic("x", 16)}</button>
        </div>
        <div style="height:1px;background:var(--slate-100);margin:0 1rem"></div>
        <div class="list"></div>
      </div>`;
    document.body.appendChild(root);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const input = root.querySelector("input");
    const list = root.querySelector(".list");
    const draw = () => {
      const q = input.value.trim().toLowerCase();
      const filtered = q ? PA.CITIES.filter((c) => c.name.toLowerCase().includes(q) || c.province.toLowerCase().includes(q)) : PA.CITIES;
      if (!filtered.length) {
        list.innerHTML = `<div class="d-flex flex-column align-items-center justify-content-center gap-sm py-5 tc-slate-400">${PA.ic("search", 32, "", 1.5)}<p class="tx-sm">Kota tidak ditemukan</p><p class="tx-xs">Coba kata kunci lain</p></div>`;
        return;
      }
      const groups = new Map();
      for (const c of filtered) { const k = PA.cityIsland(c); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(c); }
      const keys = [...ORDER.filter((k) => groups.has(k)), ...[...groups.keys()].filter((k) => !ORDER.includes(k))];
      list.innerHTML = keys.map((k) => `
        <div><div class="group-head">${esc(k)}</div>
        ${groups.get(k).map((c) => `
          <button class="city-row-btn ${c.id === current ? "active" : ""}" data-pick="${c.id}">
            <div class="ic">${PA.ic("map-pin", 14)}</div>
            <div class="flex-1"><p class="nm text-truncate">${esc(c.name)}</p><p class="tx-xs tc-slate-400 text-truncate">${esc(c.province)}</p></div>
            ${c.id === current ? PA.ic("check", 16, "tc-blue-500") : ""}
          </button>`).join("")}
        </div>`).join("") + `<div style="height:1.5rem"></div>`;
    };
    const close = () => {
      document.removeEventListener("keydown", onKey);
      root.remove(); document.body.style.overflow = prevOverflow;
    };
    const onKey = (e) => { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", onKey);
    input.addEventListener("input", draw);
    root.addEventListener("click", (e) => {
      if (e.target.closest("[data-close]")) { close(); return; }
      const pick = e.target.closest("[data-pick]");
      if (pick) { PA.setCity(pick.dataset.pick); close(); }
    });
    draw();
    setTimeout(() => input.focus(), 50);
  }
  PA.openCitySearch = openCitySearch;

  function openSettings() {
    PA.openSheet({
      title: "Pengaturan",
      html: `
        <div class="stack">
          <label class="d-flex align-items-center justify-content-between gap-lg tx-sm">
            <div><p class="fw-medium tc-slate-900">Mode Rentan</p><p class="tx-xs tc-slate-400">Aktifkan untuk anak kecil, lansia, penderita asma, ibu hamil</p></div>
            <input type="checkbox" class="pa-check" data-mode="vulnerable" ${PA.modes.vulnerable ? "checked" : ""}>
          </label>
          <label class="d-flex align-items-center justify-content-between gap-lg tx-sm">
            <div><p class="fw-medium tc-slate-900">Hemat Data</p><p class="tx-xs tc-slate-400">Sembunyikan grafik, pakai teks saja</p></div>
            <input type="checkbox" class="pa-check" data-mode="lowData" ${PA.modes.lowData ? "checked" : ""}>
          </label>
          <a href="${PA.url("tentang")}" class="tx-sm tc-blue-600 bd-t pt-3">Tentang PyroAlert &rarr;</a>
        </div>`,
      onMount(body) {
        body.addEventListener("change", (e) => {
          const m = e.target.dataset.mode;
          if (m) PA.modes.set(m, e.target.checked);
        });
      },
    });
  }

  /** Dipanggil di setiap halaman tab (udara/sekolah/titik-api/posko). */
  PA.initShell = function () {
    PA.hydrateIcons();
    const nav = $(".floating-nav");
    if (nav) {
      const onScroll = () => nav.classList.toggle("scrolled", window.scrollY > 60);
      onScroll();
      window.addEventListener("scroll", onScroll, { passive: true });
    }
    // Pertahankan ?kota= saat berpindah tab.
    const syncTabLinks = () => $$("a[data-tab]").forEach((a) => {
      const u = new URL(a.getAttribute("href"), location.href);
      u.searchParams.set("kota", PA.getCityId());
      a.href = u.href;
    });
    syncTabLinks();
    renderCityStrip();
    renderModeBanner();
    document.addEventListener("pa:city", () => { renderCityStrip(); syncTabLinks(); });
    document.addEventListener("pa:modes", renderModeBanner);
    document.addEventListener("click", (e) => {
      if (e.target.closest("[data-open-search]")) openCitySearch();
      else if (e.target.closest("[data-open-settings]")) openSettings();
      else if (e.target.closest("[data-locate]")) PA.detectLocation(e.target.closest("[data-locate]"));
      else {
        const c = e.target.closest("[data-city]");
        if (c) PA.setCity(c.dataset.city);
      }
    });
    PA.registerSW();
  };
  /* ───────── Service worker (PWA) — hanya saat disajikan via http(s) ───────── */
  PA.registerSW = function () {
    if (!("serviceWorker" in navigator) || !/^https?:$/.test(location.protocol)) return;
    if (location.hostname === "localhost" || location.hostname === "127.0.0.1") return; // seperti versi asli: hanya produksi
    navigator.serviceWorker.register(PA.ROOT + "sw.js", { scope: PA.ROOT || "./" }).catch(() => { /* tidak fatal */ });
  };
})(window.PA = window.PA || {});
