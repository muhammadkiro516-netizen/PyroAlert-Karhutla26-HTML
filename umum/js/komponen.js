/* ============================================================
 * UMUM — KOMPONEN TAMPILAN (dipakai semua halaman)
 * esc() keamanan teks · ic() ikon SVG · skeleton/errorCard/badge · openSheet() dialog bawah
 * toast() notifikasi kecil · copyText() salin · qrCanvas() buat QR · format tanggal/jam.
 * ============================================================ */
(function (PA) {
  "use strict";

  /* ───────── Alamat halaman (struktur folder halaman/<nama>/<nama>.html) ───────── */
  // <body data-root="../../"> memberi tahu posisi folder utama dari halaman saat ini.
  PA.ROOT = (document.body && document.body.dataset.root) || "";
  /** PA.url("udara", { kota: "jambi" }) → "../../halaman/udara/udara.html?kota=jambi" */
  PA.url = function (page, params) {
    const path = page === "beranda" ? "index.html" : `halaman/${page}/${page}.html`;
    const q = params ? "?" + new URLSearchParams(params).toString() : "";
    return PA.ROOT + path + q;
  };

  /* ───────── helper dasar ───────── */
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  PA.esc = esc; PA.$ = $; PA.$$ = $$;

  /** Ikon lucide sebagai string SVG. name = kebab-case, mis. "map-pin". */
  const pascal = (n) => n.split("-").map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join("");
  PA.ic = function (name, size = 16, cls = "", strokeWidth = 2) {
    const node = window.PA_ICONS && window.PA_ICONS[pascal(name)];
    if (!node) return `<span class="d-inline-block ${cls}" style="width:${size}px;height:${size}px"></span>`;
    const children = node.map(([tag, attrs]) =>
      `<${tag} ${Object.entries(attrs).map(([k, v]) => `${k}="${esc(v)}"`).join(" ")}/>`).join("");
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-${name} ${cls}" aria-hidden="true">${children}</svg>`;
  };
  /** Ganti semua <i data-icon="nama" data-size="16"> di HTML statis dengan SVG. */
  PA.hydrateIcons = function (root = document) {
    $$("i[data-icon]", root).forEach((el) => {
      const tmp = document.createElement("span");
      tmp.innerHTML = PA.ic(el.dataset.icon, Number(el.dataset.size || 16), el.className, Number(el.dataset.stroke || 2));
      el.replaceWith(tmp.firstChild);
    });
  };

  PA.skeleton = (cls = "", style = "") => `<div class="skeleton ${cls}" style="${style}"></div>`;
  PA.demoChip = () => `<span class="demo-chip">Data demo</span>`;
  PA.errorCard = (msg, retryAttr = "") => `
    <div class="error-card">
      <p class="tx-2xl mb-2">⚠️</p>
      <p class="tc-red-700 tx-sm mb-3">${esc(msg || "Gagal memuat data.")}</p>
      ${retryAttr ? `<button class="btn-retry" ${retryAttr}>Coba lagi</button>` : ""}
    </div>`;
  PA.staleBanner = (updatedAt, retryAttr) => `
    <div class="stale-banner"><span>Data tertunda (diperbarui ${esc(updatedAt)})</span><button ${retryAttr}>Coba lagi</button></div>`;
  PA.emptyState = (msg, icon = "🌿") => `<div class="empty-state">${icon ? `<span class="icon">${icon}</span>` : ""}<p class="tx-sm">${esc(msg)}</p></div>`;

  const STATUS_COLORS = { NORMAL: "#16A34A", WASPADA: "#EAB308", HYBRID: "#F97316", DARING_DARURAT: "#DC2626" };
  PA.STATUS_COLORS = STATUS_COLORS;
  PA.statusBadge = (status, vulnerable = false, size = "md") => `
    <span class="status-badge ${size}" style="background:${STATUS_COLORS[status.code] || "#6b7280"}">${esc(status.label)}${vulnerable ? `<span title="Mode Rentan aktif" class="tx-xs" style="opacity:.8">⚠</span>` : ""}</span>`;

  PA.toast = function (msg, ms = 2200) {
    const t = document.createElement("div");
    t.className = "pa-toast"; t.textContent = msg; t.setAttribute("role", "status");
    document.body.appendChild(t);
    setTimeout(() => { t.style.transition = "opacity .3s"; t.style.opacity = "0"; setTimeout(() => t.remove(), 300); }, ms);
  };

  PA.copyText = async function (text) {
    try { await navigator.clipboard.writeText(text); return true; }
    catch (e) {
      const ta = document.createElement("textarea");
      ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      let ok = false; try { ok = document.execCommand("copy"); } catch (e2) { /* abaikan */ }
      ta.remove(); return ok;
    }
  };

  /* ───────── Sheet (dialog bawah) dengan focus trap + Esc ───────── */
  PA.openSheet = function ({ title = "", html = "", onMount, onClose } = {}) {
    const root = document.createElement("div");
    root.className = "sheet-root";
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-modal", "true");
    if (title) root.setAttribute("aria-label", title);
    root.innerHTML = `
      <div class="sheet-backdrop" data-close></div>
      <div class="sheet-panel">
        <button class="sheet-close" data-close aria-label="Tutup">${PA.ic("x", 15)}</button>
        ${title ? `<h2>${esc(title)}</h2>` : ""}
        <div class="sheet-body">${html}</div>
      </div>`;
    document.body.appendChild(root);
    const prevFocus = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    let closed = false;
    const close = () => {
      if (closed) return; closed = true;
      document.removeEventListener("keydown", onKey);
      root.classList.add("closing");
      setTimeout(() => { root.remove(); document.body.style.overflow = prevOverflow; }, 190);
      if (prevFocus && prevFocus.focus) prevFocus.focus();
      if (onClose) onClose();
    };
    const focusables = () => $$('button,[href],input,select,textarea,[tabindex]:not([tabindex="-1"])', root.querySelector(".sheet-panel"))
      .filter((el) => !el.disabled && el.offsetParent !== null);
    const onKey = (e) => {
      if (e.key === "Escape") { close(); return; }
      if (e.key !== "Tab") return;
      const f = focusables(); if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey);
    root.addEventListener("click", (e) => { if (e.target.closest("[data-close]")) close(); });
    const body = root.querySelector(".sheet-body");
    if (onMount) onMount(body, close);
    const f = focusables(); (f[1] || f[0]) && (f[1] || f[0]).focus({ preventScroll: true });
    return { el: body, close };
  };

  /* ───────── QR code (library qrcode-generator) → kanvas ───────── */
  PA.qrCanvas = function (text, size = 280) {
    return new Promise((resolve, reject) => {
      if (!window.qrcode) { reject(new Error("qrcode tidak tersedia")); return; }
      const qr = window.qrcode(0, "M"); qr.addData(text); qr.make();
      const n = qr.getModuleCount(), margin = 1, cell = size / (n + margin * 2);
      const cv = document.createElement("canvas"); cv.width = cv.height = size;
      const g = cv.getContext("2d");
      g.fillStyle = "#ffffff"; g.fillRect(0, 0, size, size); g.fillStyle = "#0f172a";
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
        if (qr.isDark(r, c)) g.fillRect(Math.floor((c + margin) * cell), Math.floor((r + margin) * cell), Math.ceil(cell), Math.ceil(cell));
      }
      resolve(cv);
    });
  };

  /* ───────── format ───────── */
  PA.fmtTime = (d, tz) => new Intl.DateTimeFormat("id-ID", { timeZone: tz, hour: "2-digit", minute: "2-digit", hour12: false }).format(d);
  PA.fmtLongDate = (d, tz) => new Intl.DateTimeFormat("id-ID", { timeZone: tz, weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(d);
})(window.PA = window.PA || {});
