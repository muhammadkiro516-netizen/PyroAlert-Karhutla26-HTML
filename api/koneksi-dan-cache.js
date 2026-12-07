/* ============================================================
 * API — KONEKSI & CACHE (dasar semua API)
 * fetchJson/fetchText: ambil data dengan batas waktu.
 * store: simpan ke localStorage dengan aman.
 * Resource: cache + auto-refresh + fallback data lama bila sumber gagal (mirip SWR).
 * ============================================================ */
(function (PA) {
  "use strict";

  /* ───────── penyimpanan lokal aman ───────── */
  const store = {
  get(key, fallback) {
    try { const raw = localStorage.getItem(key); return raw === null ? fallback : JSON.parse(raw); } catch (e) { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* kuota penuh / mode privat */ }
  },
  remove(key) {
    try { localStorage.removeItem(key); } catch (e) { /* mode privat */ }
  },
};
  PA.store = store;

  async function fetchJson(url, opts = {}, timeoutMs = 12000) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(url, Object.assign({}, opts, { signal: ctrl.signal }));
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } finally { clearTimeout(timer); }
  }
  async function fetchText(url, timeoutMs = 12000) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(url, { signal: ctrl.signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.text();
    } finally { clearTimeout(timer); }
  }

  const chunk = (arr, size) => { const out = []; for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size)); return out; };
  const toArray = (raw) => (Array.isArray(raw) ? raw : raw && typeof raw === "object" ? [raw] : []);
  const BATCH = 50; // Open-Meteo menerima banyak koordinat per panggilan

  /* ───────── Resource: cache + revalidasi + langganan (mirip SWR) ───────── */
  class Resource {
    /**
     * @param {object} o
     *  key        kunci localStorage
     *  ttlSec     umur cache sebelum diambil ulang
     *  refreshMs  interval auto-refresh saat halaman terbuka
     *  fetchRaw   async () => data mentah
     *  derive     (raw, at, stale) => envelope {data, source, fetchedAt, stale, demo}
     */
    constructor(o) {
      Object.assign(this, o);
      this.subs = new Set();
      this.state = { envelope: undefined, isLoading: true, error: null };
      this.inflight = null;
      this.timer = null;
      this.started = false;
    }
    subscribe(fn) {
      this.subs.add(fn);
      if (!this.started) this.start();
      fn(this.state);
      return () => this.subs.delete(fn);
    }
    emit(patch) {
      this.state = Object.assign({}, this.state, patch);
      this.subs.forEach((fn) => { try { fn(this.state); } catch (e) { console.error(e); } });
    }
    cached() { return store.get(this.key, null); }
    start() {
      this.started = true;
      const c = this.cached();
      if (c && c.raw) {
        const envelope = this.safeDerive(c.raw, c.at, false);
        if (envelope) this.state = { envelope, isLoading: false, error: null };
      }
      const age = c ? (Date.now() - c.at) / 1000 : Infinity;
      if (age >= this.ttlSec) this.revalidate();
      if (this.refreshMs) this.timer = setInterval(() => this.revalidate(), this.refreshMs);
      // Data jam (prakiraan vs terukur) berubah seiring waktu → hitung ulang tiap menit.
      if (this.rederiveEachMinute) setInterval(() => this.rederive(), 60000);
    }
    safeDerive(raw, at, stale) {
      try { return this.derive(raw, at, stale); } catch (e) { console.error(e); return undefined; }
    }
    rederive() {
      const c = this.cached();
      if (c && c.raw && this.state.envelope) this.emit({ envelope: this.safeDerive(c.raw, c.at, this.state.envelope.stale) });
    }
    revalidate() {
      if (this.inflight) return this.inflight;
      if (!this.state.envelope) this.emit({ isLoading: true });
      this.inflight = (async () => {
        try {
          const raw = await this.fetchRaw();
          const at = Date.now();
          store.set(this.key, { at, raw });
          this.emit({ envelope: this.safeDerive(raw, at, false), isLoading: false, error: null });
        } catch (err) {
          console.warn(`[${this.key}]`, err);
          const c = this.cached();
          if (c && c.raw) this.emit({ envelope: this.safeDerive(c.raw, c.at, true), isLoading: false, error: err });
          else this.emit({ isLoading: false, error: err });
        } finally { this.inflight = null; }
      })();
      return this.inflight;
    }
    retry() { return this.revalidate(); }
  }
  PA.Resource = Resource;

  PA.http = { fetchJson, fetchText, chunk, toArray, BATCH };
})(window.PA = window.PA || {});
