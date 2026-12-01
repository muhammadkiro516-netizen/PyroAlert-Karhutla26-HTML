/* ============================================================
 * HALAMAN TITIK API — peta NASA FIRMS + simulasi arah asap
 * Data: api/nasa-firms-titik-api.js · Peta: Leaflet + OpenStreetMap
 * 
 * DAFTAR ISI (cari judul bagian dengan Ctrl+F):
 *    1. Peta Leaflet
 *    2. Ringkasan
 *    3. Ranking ancaman
 *    4. Filter wilayah & urutan
 *    5. Daftar klaster
 *   ★ orkestrasi — mengatur kapan semua bagian digambar ulang
 * ============================================================ */
(function (PA) {
  "use strict";
  const { esc, ic, $ } = PA;
  // 📍 UBAH DI SINI: warna marker titik api per tingkat keyakinan
  const CONF_COLOR = { TINGGI: "#DC2626", SEDANG: "#F97316", RENDAH: "#EAB308" };
  // 📍 UBAH DI SINI: jumlah klaster per halaman
  const PAGE = 10;

  let hsState = PA.hotspots.state, airState = PA.air.state;
  const ui = { region: null, sort: "frp", query: "", filterCity: null, shown: PAGE };
  const payload = () => hsState.envelope && hsState.envelope.data;

  /* ═════════ Peta Leaflet ═════════ */
  let map = null, layer = null, driftLayer = null, fitted = false;
  const markers = new Map();
  function initMap() {
    if (map || !window.L) return;
    map = L.map("hotspot-map", { center: [-2.5, 116], zoom: 5, scrollWheelZoom: false, zoomControl: true });
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 14, attribution: "© OpenStreetMap" }).addTo(map);
    layer = L.layerGroup().addTo(map);
    driftLayer = L.layerGroup().addTo(map);
    // Cegah scroll halaman "terbajak" zoom peta: aktif hanya saat peta difokus/diklik.
    map.on("focus click", () => map.scrollWheelZoom.enable());
    map.on("blur mouseout", () => map.scrollWheelZoom.disable());
    map.on("popupclose", () => driftLayer.clearLayers());
  }
  function drawMap() {
    initMap();
    if (!map) return;
    layer.clearLayers(); markers.clear();
    const colorByCity = {};
    (airState.envelope ? airState.envelope.data : []).forEach((a) => { colorByCity[a.cityId] = a.ispuNow ? a.ispuNow.color : undefined; });
    for (const city of PA.CITIES) {
      const color = colorByCity[city.id] || "#94a3b8";
      const a = airState.envelope && airState.envelope.data.find((x) => x.cityId === city.id);
      L.marker([city.lat, city.lon], {
        icon: L.divIcon({ className: "", html: `<div class="marker-city" style="background:${color}"></div>`, iconSize: [18, 18], iconAnchor: [9, 9], popupAnchor: [0, -9] }),
      }).addTo(layer).bindPopup(`<div style="min-width:120px"><strong>${esc(city.name)}</strong><br/><span style="color:${color}">●</span> ${esc(city.province)}${a && a.ispuNow ? `<br/>ISPU <b>${a.ispuNow.value}</b> · ${a.ispuNow.label}` : ""}<br/><a href="${PA.url("udara", { kota: city.id })}" style="color:#2563eb">Lihat udara →</a></div>`);
    }
    const clusters = payload() ? payload().clusters : [];
    for (const c of clusters) {
      const color = CONF_COLOR[c.confidence] || "#6b7280";
      const city = PA.getCity(c.nearestCityId);
      const m = L.marker([c.lat, c.lon], {
        icon: L.divIcon({ className: "", html: `<div class="marker-fire ${c.confidence === "TINGGI" ? "pulse" : ""}" style="background:${color};color:${color};position:relative"><span>🔥</span></div>`, iconSize: [28, 28], iconAnchor: [14, 28], popupAnchor: [0, -28] }),
        zIndexOffset: 500,
      }).addTo(layer);
      const drift = c.drift.slice(0, 3).map((d) => `${esc((PA.getCity(d.cityId) || {}).name || d.cityId)} ±${d.etaHours} j`).join(", ");
      m.bindPopup(`<div style="min-width:170px"><strong style="color:${color}">🔥 ${c.confidence}</strong><br/>${c.count} deteksi • FRP ${c.maxFrp} MW<br/>Dekat ${esc(city ? city.name : c.nearestCityId)} (${c.nearestKm} km)<br/>${drift ? `<span style="color:#c2410c">🌬 Asap → ${drift}</span><br/>` : ""}<a href="https://www.google.com/maps?q=${c.lat.toFixed(4)},${c.lon.toFixed(4)}" target="_blank" rel="noopener" style="color:#2563eb">Buka di Google Maps ↗</a></div>`);
      m.on("popupopen", () => showDrift(c));
      markers.set(c.id, m);
    }
    if (clusters.length && !fitted) {
      const b = L.latLngBounds(clusters.map((c) => [c.lat, c.lon]));
      b.extend([-6, 106]); b.extend([0.5, 101]);
      map.fitBounds(b, { padding: [40, 40] });
      fitted = true;
    }
  }
  // Garis putus-putus dari klaster ke kota yang diperkirakan terkena asap.
  function showDrift(c) {
    driftLayer.clearLayers();
    c.drift.slice(0, 5).forEach((d) => {
      const city = PA.getCity(d.cityId); if (!city) return;
      L.polyline([[c.lat, c.lon], [city.lat, city.lon]], { color: "#f97316", weight: 2, dashArray: "6 6", opacity: .85 }).addTo(driftLayer)
        .bindTooltip(`${city.name} · ±${d.etaHours} jam`, { permanent: true, direction: "center", className: "tx-10" });
    });
  }

  /* ═════════ Ringkasan ═════════ */
  function renderSummary() {
    const p = payload(), env = hsState.envelope;
    const total = p ? p.clusters.length : 0;
    const high = p ? p.clusters.filter((c) => c.confidence === "TINGGI").length : 0;
    const med = p ? p.clusters.filter((c) => c.confidence === "SEDANG").length : 0;
    const time = env ? new Date(env.fetchedAt).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "UTC" }) : "—";
    $("#hs-summary").innerHTML = `
      <div class="hotspot-summary">
        <div class="d-flex align-items-center gap-md mb-3">
          <span class="tx-4xl">🔥</span>
          <div><div class="d-flex align-items-baseline gap-sm"><span class="tx-3xl fw-light tc-slate-700">${total}</span><span class="tx-sm tc-slate-500">klaster</span></div>
          <p class="tx-xs tc-slate-500">${high} tinggi • ${med} sedang</p>${p && p.totalClusters > total ? `<p class="tx-10 tc-slate-400">${total} teratas (FRP) dari ${p.totalClusters} klaster · ${p.totalDetections} deteksi</p>` : ""}</div>
          ${env && env.demo ? `<div class="ms-auto">${PA.demoChip()}</div>` : ""}
        </div>
        ${env && env.demo ? `<p class="tx-xs tc-amber-700 bgc-amber-50 r-xl px-3 py-2 mb-2">Contoh, bukan live — isi <code>FIRMS_MAP_KEY</code> di <code>js/config.js</code> untuk data satelit nyata.</p>` : ""}
        <p class="tx-xs tc-slate-400 mt-1">${esc(env ? env.source : "FIRMS VIIRS NRT")} • ${time} UTC</p>
      </div>`;
  }

  /* ═════════ Ranking ancaman ═════════ */
  function renderThreat() {
    const el = $("#hs-threat"), threat = payload() ? payload().threat : [];
    if (!threat.length) { el.innerHTML = ""; return; }
    el.innerHTML = `
      <div class="stack-sm">
        <p class="pa-card-label">Ancaman Terhadap Kota</p>
        <div class="d-flex flex-column gap-xs">
          ${threat.map((t) => { const c = PA.getCity(t.cityId), on = ui.filterCity === t.cityId; return `
            <button class="threat-btn ${on ? "active" : ""}" data-threat="${t.cityId}">
              <span class="fw-semibold tc-slate-700">${esc(c ? c.name : t.cityId)}</span>
              <span class="tc-slate-400 tx-xs">${t.clusters} klaster${t.earliestEtaHours != null ? ` • ETA ${t.earliestEtaHours}j` : ""}</span>
            </button>`; }).join("")}
        </div>
        ${ui.filterCity ? `<button class="link-btn tx-xs tc-blue-400 link-dotted align-self-start" data-threat-clear>Hapus filter kota</button>` : ""}
      </div>`;
  }

  /* ═════════ Filter wilayah & urutan ═════════ */
  function renderRegions() {
    $("#hs-regions").innerHTML = `<div class="d-flex gap-sm flex-wrap">
      <button class="chip ${ui.region === null ? "active" : ""}" data-region="">Semua</button>
      ${PA.REGIONS.map((r) => `<button class="chip ${ui.region === r.id ? "active" : ""}" data-region="${r.id}">${esc(r.name)}</button>`).join("")}
    </div>`;
  }
  function renderFilters() {
    const el = $("#hs-filters");
    if (!el.querySelector("[data-hs-q]")) {
      el.innerHTML = `
        <div class="d-flex flex-wrap align-items-center gap-sm">
          <input type="search" class="pa-input" style="width:11rem" placeholder="Cari kota/wilayah…" aria-label="Cari titik api" data-hs-q>
          <div class="d-flex gap-1" data-sorts></div>
        </div>`;
    }
    el.querySelector("[data-sorts]").innerHTML = [["frp", "FRP"], ["eta", "ETA"], ["distance", "Jarak"], ["time", "Waktu"]]
      .map(([k, l]) => `<button class="sort-btn ${ui.sort === k ? "active" : ""}" data-sort="${k}">${l}</button>`).join("");
  }

  /* ═════════ Daftar klaster ═════════ */
  function renderClusters() {
    const city = PA.currentCity();
    const list = PA.filterClusters(payload() ? payload().clusters : [], { region: ui.region, sort: ui.sort, query: ui.query, fromCityId: ui.filterCity || city.id });
    const hl = ui.filterCity || city.id;
    $("#hs-count").textContent = `${list.length} klaster ditampilkan`;
    const el = $("#hs-clusters");
    if (!list.length) { el.innerHTML = PA.emptyState("Tidak ada titik api yang cocok dengan filter.", "🌿"); return; }
    el.innerHTML = `<div class="d-flex flex-column gap-md">
      ${list.slice(0, ui.shown).map((c) => {
        const near = PA.getCity(c.nearestCityId);
        const time = near ? PA.formatLocalTime(c.latestUtc, near.tz, near.tzLabel) : c.latestUtc.slice(11, 16) + " UTC";
        const d = hl ? c.drift.find((x) => x.cityId === hl) : c.drift[0];
        return `
          <div class="cluster-card">
            <div class="d-flex align-items-start justify-content-between gap-md">
              <div class="flex-1">
                <div class="d-flex align-items-center gap-sm mb-2 flex-wrap">
                  <span class="conf-badge conf-${c.confidence}"><span class="dot" style="width:6px;height:6px"></span>${c.confidence}</span>
                  <span class="tx-xs tc-slate-400">${c.count} deteksi • FRP ${c.maxFrp} MW</span>
                </div>
                <p class="tx-sm fw-medium tc-slate-700">Dekat ${esc(near ? near.name : c.nearestCityId)}<span class="tc-slate-400 fw-normal"> (${c.nearestKm} km)</span></p>
                <p class="tx-xs tc-slate-400 mt-1">${time} • ${esc(c.satellites.join(", "))}</p>
              </div>
              <div class="d-flex flex-column gap-1 align-items-end">
                <button class="maps-link border-0" data-fly="${c.id}">${ic("map", 11)} Peta</button>
                <a class="maps-link" href="https://www.google.com/maps?q=${c.lat.toFixed(4)},${c.lon.toFixed(4)}" target="_blank" rel="noopener noreferrer">Maps ↗</a>
              </div>
            </div>
            ${d ? `<div class="drift-note">🌬 Asap menuju ${esc((PA.getCity(d.cityId) || {}).name || d.cityId)} dalam <strong>${d.etaHours} jam</strong> (${d.distanceKm} km)</div>` : ""}
          </div>`;
      }).join("")}
      ${ui.shown < list.length ? `<button class="btn-pa btn-outline r-2xl py-2 tc-slate-500" data-more>Muat lebih banyak (${list.length - ui.shown} tersisa)</button>` : ""}
    </div>`;
  }

  /* ═════════ orkestrasi ═════════ */
  function renderAll() {
    document.title = `Titik Api — PyroAlert Karhutla '26`;
    const state = $("#hs-state"), body = $("#hs-body");
    if (hsState.isLoading && !payload()) {
      state.innerHTML = ""; body.hidden = false; drawMap();
      $("#hs-summary").innerHTML = PA.skeleton("", "height:5rem"); $("#hs-clusters").innerHTML = PA.skeleton("", "height:8rem");
      return;
    }
    if (hsState.error && !payload()) { state.innerHTML = PA.errorCard("Gagal memuat data titik api.", "data-retry-hs"); body.hidden = true; return; }
    body.hidden = false;
    state.innerHTML = hsState.envelope && hsState.envelope.stale ? `<div class="mb-3">${PA.staleBanner(new Date(hsState.envelope.fetchedAt).toLocaleTimeString("id-ID"), "data-retry-hs")}</div>` : "";
    drawMap(); renderSummary(); renderThreat(); renderRegions(); renderFilters(); renderClusters();
  }

  PA.initShell();
  PA.hotspots.subscribe((st) => { hsState = st; renderAll(); });
  PA.air.subscribe((st) => { airState = st; if (payload()) drawMap(); });
  document.addEventListener("pa:city", () => { ui.shown = PAGE; renderClusters(); });
  document.addEventListener("input", (e) => { if (e.target.matches("[data-hs-q]")) { ui.query = e.target.value; ui.shown = PAGE; renderClusters(); } });
  document.addEventListener("click", (e) => {
    const t = e.target;
    if (t.closest("[data-retry-hs]")) PA.hotspots.retry();
    else if (t.closest("[data-threat]")) { const id = t.closest("[data-threat]").dataset.threat; ui.filterCity = ui.filterCity === id ? null : id; renderThreat(); renderClusters(); }
    else if (t.closest("[data-threat-clear]")) { ui.filterCity = null; renderThreat(); renderClusters(); }
    else if (t.closest("[data-region]")) { const r = t.closest("[data-region]").dataset.region || null; ui.region = ui.region === r ? null : r; ui.shown = PAGE; renderRegions(); renderClusters(); }
    else if (t.closest("[data-sort]")) { ui.sort = t.closest("[data-sort]").dataset.sort; renderFilters(); renderClusters(); }
    else if (t.closest("[data-more]")) { ui.shown += PAGE; renderClusters(); }
    else if (t.closest("[data-fly]")) {
      const m = markers.get(t.closest("[data-fly]").dataset.fly);
      if (m && map) {
        document.getElementById("hotspot-map").scrollIntoView({ behavior: "smooth", block: "center" });
        map.flyTo(m.getLatLng(), 9, { duration: 1.2 });
        map.once("moveend", () => m.openPopup());
      }
    }
  });
})(window.PA);
