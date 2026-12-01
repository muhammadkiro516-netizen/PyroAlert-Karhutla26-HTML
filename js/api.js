/* ============================================================
 * PyroAlert — Lapisan data (pengganti route /api/* Next.js)
 * Semua data diambil langsung dari browser:
 *   • Open-Meteo CAMS (udara) & Open-Meteo Forecast (cuaca/angin)
 *   • NASA FIRMS VIIRS (titik api) — atau data contoh bila tanpa kunci
 *   • OpenStreetMap Overpass (fasilitas kesehatan)
 * Cache disimpan di localStorage dengan TTL yang sama seperti versi
 * server; bila sumber gagal, data cache lama ditampilkan (stale).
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

  /* ───────── UDARA (pengganti /api/air) ───────── */
  async function fetchAirAll() {
    const results = await Promise.all(chunk(PA.CITIES, BATCH).map(async (cs) => {
      const url = "https://air-quality-api.open-meteo.com/v1/air-quality" +
        `?latitude=${cs.map((c) => c.lat).join(",")}&longitude=${cs.map((c) => c.lon).join(",")}` +
        "&current=pm2_5,pm10,us_aqi&hourly=pm2_5,pm10,us_aqi&past_days=1&forecast_days=2&timezone=auto";
      const raw = await fetchJson(url);
      return toArray(raw).map((b) => ({
        current: b.current ? { pm2_5: b.current.pm2_5 ?? null, pm10: b.current.pm10 ?? null, us_aqi: b.current.us_aqi ?? null } : undefined,
        hourly: { time: b.hourly.time, pm2_5: b.hourly.pm2_5, pm10: b.hourly.pm10 || [], us_aqi: b.hourly.us_aqi || [] },
        timezone: b.timezone,
      }));
    }));
    const blocks = results.flat();
    if (!blocks.length || !blocks[0].hourly || !Array.isArray(blocks[0].hourly.time)) throw new Error("Format Open-Meteo tidak dikenali");
    return blocks;
  }

  function fallbackCity(city) {
    return {
      cityId: city.id, tzLabel: city.tzLabel, updatedLocal: "-", pm25: null, pm10: null, usAqi: null,
      ispuNow: null, ispu24h: null, hourly: [],
      status: PA.statusOf(0, "Tidak ada data."), statusVulnerable: PA.statusOf(0, "Tidak ada data."), tomorrow: null,
    };
  }

  function deriveAir(blocks, at, stale) {
    const now = new Date();
    const cities = PA.CITIES.map((city, i) => {
      const block = blocks[i];
      if (!block) return fallbackCity(city);
      const tz = block.timezone || city.tz;
      const nowLocal = PA.localIso(now, tz).slice(0, 16);
      const times = block.hourly.time;
      const pm25Arr = block.hourly.pm2_5;
      const pm10Arr = block.hourly.pm10 || [];
      const usAqiArr = block.hourly.us_aqi || [];
      const points = times.map((t, idx) => ({ time: t, value: pm25Arr[idx] ?? null }));
      const ispuSeries = PA.toIspuSeries(points);
      const hourly = times.map((t, idx) => ({
        time: t, pm25: pm25Arr[idx] ?? null, ispu: ispuSeries[idx] ? ispuSeries[idx].value : null,
        usAqi: usAqiArr[idx] ?? null, forecast: t > nowLocal,
      }));
      const observed = ispuSeries.filter((_, idx) => !hourly[idx].forecast).map((p) => p.value);
      const status = PA.evaluateSchoolStatus(observed);
      const statusVulnerable = PA.evaluateSchoolStatus(observed, true);

      const tomorrowD = new Date(now.getTime() + 24 * 3600 * 1000);
      const tomorrowDate = PA.localIso(tomorrowD, tz).slice(0, 10);
      const tf = PA.forecastSchoolDay(points.filter((p) => p.time.startsWith(tomorrowDate)), tomorrowDate);

      // PM2.5 "sekarang": nilai current, atau jam terakhir yang terukur.
      const lastObs = [...hourly].reverse().find((h) => !h.forecast && h.pm25 != null);
      const pm25Now = (block.current && block.current.pm2_5 != null) ? block.current.pm2_5 : (lastObs ? lastObs.pm25 : null);
      const updatedLocal = new Intl.DateTimeFormat("id-ID", { timeZone: tz, hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(at)) + " " + city.tzLabel;
      return {
        cityId: city.id, tzLabel: city.tzLabel, updatedLocal,
        pm25: pm25Now,
        pm10: (block.current && block.current.pm10 != null) ? block.current.pm10 : (pm10Arr[pm10Arr.length - 1] ?? null),
        usAqi: block.current ? block.current.us_aqi : null,
        ispuNow: PA.pm25ToIspu(pm25Now),
        ispu24h: PA.ispu24h(points.filter((_, idx) => !hourly[idx].forecast)),
        hourly, status, statusVulnerable,
        tomorrow: tf ? { date: tomorrowDate, status: tf.status, peakIspu: tf.peakIspu, window: tf.window } : null,
      };
    });
    return { data: cities, source: "Open-Meteo (CAMS)", fetchedAt: new Date(at).toISOString(), stale };
  }

  PA.air = new Resource({
    key: "eduair-air-cache-v2", ttlSec: PA.CACHE_SECONDS.air, refreshMs: 10 * 60 * 1000,
    fetchRaw: fetchAirAll, derive: deriveAir, rederiveEachMinute: true,
  });

  /* ───────── CUACA (pengganti /api/weather) ───────── */
  async function fetchWeatherAll() {
    const results = await Promise.all(chunk(PA.CITIES, BATCH).map(async (cs) => {
      const url = "https://api.open-meteo.com/v1/forecast" +
        `?latitude=${cs.map((c) => c.lat).join(",")}&longitude=${cs.map((c) => c.lon).join(",")}` +
        "&current=temperature_2m,relative_humidity_2m,wind_speed_10m,wind_direction_10m" +
        "&hourly=wind_speed_10m,wind_direction_10m&wind_speed_unit=kmh&past_days=1&forecast_days=2&timezone=auto";
      return toArray(await fetchJson(url));
    }));
    return results.flat().map((b) => ({ current: b.current, hourly: b.hourly, timezone: b.timezone }));
  }

  function deriveWeather(blocks, at, stale) {
    const now = new Date();
    const data = PA.CITIES.map((city, i) => {
      const block = blocks[i];
      if (!block) return { cityId: city.id, temp: null, rh: null, windKmh: null, windFromDeg: null, hourlyWind: [] };
      const cur = block.current || {};
      const nowLocal = PA.localIso(now, block.timezone || city.tz).slice(0, 16);
      const all = block.hourly.time.map((t, idx) => ({
        time: t, windKmh: block.hourly.wind_speed_10m[idx] ?? 0, windFromDeg: block.hourly.wind_direction_10m[idx] ?? 0,
      }));
      // Sparkline "24 jam terakhir": jam-jam yang sudah lewat (perbaikan: dulu memakai 24 jam terakhir dari prakiraan).
      const past = all.filter((h) => h.time <= nowLocal);
      return {
        cityId: city.id,
        temp: cur.temperature_2m ?? null, rh: cur.relative_humidity_2m ?? null,
        windKmh: cur.wind_speed_10m ?? null, windFromDeg: cur.wind_direction_10m ?? null,
        hourlyWind: past.length >= 2 ? past : all,
      };
    });
    return { data, source: "Open-Meteo", fetchedAt: new Date(at).toISOString(), stale };
  }

  PA.weather = new Resource({
    key: "eduair-weather-cache-v2", ttlSec: PA.CACHE_SECONDS.weather, refreshMs: 10 * 60 * 1000,
    fetchRaw: fetchWeatherAll, derive: deriveWeather, rederiveEachMinute: true,
  });

  /* ───────── TITIK API (pengganti /api/hotspots) ───────── */
  function parseCsv(text) {
    const lines = text.trim().split(/\r?\n/);
    if (lines.length < 2) return [];
    const head = lines[0].split(",").map((h) => h.trim());
    return lines.slice(1).filter(Boolean).map((line) => {
      const cells = line.split(",");
      const row = {};
      head.forEach((h, i) => { row[h] = (cells[i] || "").trim(); });
      return row;
    });
  }

  async function fetchFirms(key) {
    const [w, s, e, n] = PA.INDONESIA_BBOX;
    const results = await Promise.allSettled(PA.FIRMS_SOURCES.map(async (source) => {
      const text = await fetchText(`https://firms.modaps.eosdis.nasa.gov/api/area/csv/${key}/${source}/${w},${s},${e},${n}/2`, 25000);
      return parseCsv(text).map((r) => PA.normalizeRow(r, source)).filter(Boolean);
    }));
    const ok = results.filter((r) => r.status === "fulfilled");
    if (!ok.length) throw new Error("FIRMS tidak dapat diakses");
    return { hotspots: ok.flatMap((r) => r.value), sourcesOk: PA.FIRMS_SOURCES.filter((_, i) => results[i].status === "fulfilled") };
  }

  function sampleHotspots() {
    const today = new Date().toISOString().slice(0, 10);
    return PA.SAMPLE_HOTSPOTS.map((r) => PA.normalizeRow(Object.assign({}, r, { acq_date: today }), r.satellite || "SAMPLE")).filter(Boolean);
  }

  async function fetchWindAt(points) {
    if (!points.length) return [];
    const startHour = new Date().getUTCHours(); // mulai dari jam sekarang (UTC)
    const results = await Promise.all(chunk(points, BATCH).map(async (cs) => {
      const url = "https://api.open-meteo.com/v1/forecast" +
        `?latitude=${cs.map((p) => p.lat.toFixed(4)).join(",")}&longitude=${cs.map((p) => p.lon.toFixed(4)).join(",")}` +
        "&hourly=wind_speed_10m,wind_direction_10m&forecast_days=2&timezone=UTC&wind_speed_unit=kmh";
      return toArray(await fetchJson(url));
    }));
    return results.flat().map((b) => b.hourly.time.map((_, i) => ({
      windFromDeg: b.hourly.wind_direction_10m[i] ?? 0, windKmh: b.hourly.wind_speed_10m[i] ?? 0,
    })).slice(startHour));
  }

  function nearestCity(lat, lon) {
    const r = PA.nearest({ lat, lon }, PA.CITIES);
    return { city: r.item, km: r.km };
  }

  async function buildHotspotPayload() {
    const key = (PA.SETTINGS.FIRMS_MAP_KEY || "").trim();
    let hotspots, sourcesOk, demo = false, source = "FIRMS VIIRS NRT";
    if (key) {
      try {
        const r = await fetchFirms(key);
        hotspots = r.hotspots; sourcesOk = r.sourcesOk;
      } catch (e) {
        hotspots = sampleHotspots(); sourcesOk = ["SAMPLE"]; demo = true;
        source = "FIRMS (Contoh — data live gagal diambil)";
      }
    } else {
      hotspots = sampleHotspots(); sourcesOk = ["SAMPLE"]; demo = true;
      source = "FIRMS (Contoh, bukan live)";
    }
    const clusters = PA.clusterHotspots(hotspots);
    const top = clusters.slice(0, PA.HOTSPOT.driftTopClusters);
    let wind = [];
    try { wind = await fetchWindAt(top.map((c) => ({ lat: c.lat, lon: c.lon }))); } catch (e) { /* angin opsional */ }
    const rich = top.map((c, i) => {
      const { city, km } = nearestCity(c.lat, c.lon);
      const region = PA.REGIONS.find((r) => PA.inBbox({ lat: c.lat, lon: c.lon }, r.bbox));
      const w = wind[i] || [];
      const drift = w.length ? PA.simulateDrift({ lat: c.lat, lon: c.lon }, w, PA.CITIES) : [];
      return Object.assign({}, c, { nearestCityId: city.id, nearestKm: Math.round(km), regionId: region ? region.id : null, drift, windNow: w[0] });
    });
    const threatMap = new Map();
    for (const c of rich) {
      for (const d of c.drift) {
        const prev = threatMap.get(d.cityId);
        if (!prev) threatMap.set(d.cityId, { clusters: 1, earliestEtaHours: d.etaHours });
        else {
          prev.clusters++;
          if (prev.earliestEtaHours === null || d.etaHours < prev.earliestEtaHours) prev.earliestEtaHours = d.etaHours;
        }
      }
    }
    const threat = [...threatMap.entries()].map(([cityId, v]) => Object.assign({ cityId }, v))
      .sort((a, b) => (a.earliestEtaHours ?? 999) - (b.earliestEtaHours ?? 999));
    const latestUtc = hotspots.map((h) => h.acqUtc).sort().slice(-1)[0] || null;
    return { payload: { clusters: rich, threat, latestUtc, sourcesOk, totalClusters: clusters.length, totalDetections: hotspots.length }, demo, source };
  }

  PA.hotspots = new Resource({
    key: `eduair-hotspots-cache-v2-${(PA.SETTINGS.FIRMS_MAP_KEY || "").trim() ? "live" : "demo"}`, ttlSec: PA.CACHE_SECONDS.hotspots, refreshMs: 15 * 60 * 1000,
    fetchRaw: buildHotspotPayload,
    derive: (raw, at, stale) => ({ data: raw.payload, source: raw.source, fetchedAt: new Date(at).toISOString(), stale, demo: raw.demo }),
  });

  /* ───────── REKAP BULANAN (pengganti /api/monthly) ───────── */
  const MONTHS_ID = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  const monthly = {};
  PA.monthly = function (cityId) {
    if (monthly[cityId]) return monthly[cityId];
    const city = PA.getCity(cityId);
    monthly[cityId] = new Resource({
      key: `eduair-monthly-${cityId}`, ttlSec: 3600, refreshMs: 0,
      fetchRaw: async () => {
        const now = new Date();
        const endDate = now.toISOString().slice(0, 10);
        const start = new Date(now); start.setDate(start.getDate() - 3 * 31 - 1);
        const url = "https://air-quality-api.open-meteo.com/v1/air-quality" +
          `?latitude=${city.lat}&longitude=${city.lon}&hourly=pm2_5&start_date=${start.toISOString().slice(0, 10)}&end_date=${endDate}&timezone=auto`;
        const raw = await fetchJson(url, {}, 15000);
        const times = (raw.hourly && raw.hourly.time) || [];
        const vals = (raw.hourly && raw.hourly.pm2_5) || [];
        const buckets = new Map();
        times.forEach((t, i) => {
          const v = vals[i];
          if (v == null || v < 0) return;
          const ym = t.slice(0, 7);
          if (!buckets.has(ym)) buckets.set(ym, { sum: 0, count: 0, max: 0, days: new Set(), a100: 0, a200: 0 });
          const b = buckets.get(ym);
          b.sum += v; b.count++; if (v > b.max) b.max = v; b.days.add(t.slice(0, 10));
          const iv = (PA.pm25ToIspu(v) || { value: 0 }).value;
          if (iv > 100) b.a100++; if (iv > 200) b.a200++;
        });
        return [...buckets.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([ym, b]) => {
          const avgPm25 = b.count ? Math.round((b.sum / b.count) * 10) / 10 : 0;
          const maxPm25 = Math.round(b.max * 10) / 10;
          const [y, m] = ym.split("-");
          return {
            month: ym, label: `${MONTHS_ID[parseInt(m, 10) - 1]} ${y}`, avgPm25,
            avgIspu: (PA.pm25ToIspu(avgPm25) || { value: 0 }).value, maxPm25, maxIspu: (PA.pm25ToIspu(maxPm25) || { value: 0 }).value,
            days: b.days.size, hoursAbove100: b.a100, hoursAbove200: b.a200,
          };
        });
      },
      derive: (raw, at, stale) => ({ data: raw, source: "Open-Meteo CAMS historical", fetchedAt: new Date(at).toISOString(), stale }),
    });
    return monthly[cityId];
  };

  /* ───────── FASILITAS (pengganti /api/facilities) ───────── */
  function mapType(tags) {
    const amenity = tags.amenity || "";
    const name = (tags.name || "").toLowerCase();
    if (amenity === "hospital") return "RS";
    if (amenity === "pharmacy") return "APOTEK";
    if (tags.healthcare === "centre" || name.includes("puskesmas")) return "PUSKESMAS_KLINIK";
    return "PUSKESMAS_KLINIK";
  }

  async function fetchOverpass(city) {
    const query = `[out:json][timeout:25];(nwr["amenity"~"^(hospital|clinic|doctors|pharmacy)$"](around:15000,${city.lat},${city.lon}););out center tags 200;`;
    // Server Overpass publik sering sibuk → coba beberapa mirror secara berurutan.
    const MIRRORS = [["https://overpass-api.de/api/interpreter", 10000], ["https://maps.mail.ru/osm/tools/overpass/api/interpreter", 30000], ["https://overpass.kumi.systems/api/interpreter", 20000]];
    let raw = null, lastErr = null;
    for (const [url, timeout] of MIRRORS) {
      try {
        raw = await fetchJson(url, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: "data=" + encodeURIComponent(query) }, timeout);
        if (raw && Array.isArray(raw.elements)) break;
      } catch (e) { lastErr = e; raw = null; console.info(`[overpass] ${url} gagal: ${e.name === "AbortError" ? "timeout" : e.message}`); }
    }
    if (!raw) throw lastErr || new Error("Overpass tidak tersedia");
    return (raw.elements || []).filter((el) => (el.lat && el.lon) || el.center).map((el) => {
      const tags = el.tags || {};
      return {
        id: String(el.id), type: mapType(tags), name: tags.name || "Fasilitas Kesehatan",
        address: tags["addr:street"] || tags["addr:full"] || undefined,
        phone: tags.phone || tags["contact:phone"] || undefined,
        lat: el.lat != null ? el.lat : el.center.lat, lon: el.lon != null ? el.lon : el.center.lon,
      };
    });
  }

  const facilities = {};
  PA.facilities = function (cityId) {
    if (facilities[cityId]) return facilities[cityId];
    const city = PA.getCity(cityId);
    const r = new Resource({
      key: `eduair-facilities-${cityId}`, ttlSec: PA.CACHE_SECONDS.facilities, refreshMs: 60 * 60 * 1000,
      fetchRaw: () => fetchOverpass(city),
      derive: (live, at, stale) => mergeFacilities(city, live, at, stale, false),
    });
    // Overpass gagal & belum ada cache → tampilkan seed saja (mode demo), seperti versi asli.
    const orig = r.revalidate.bind(r);
    r.revalidate = function () {
      return orig().then(() => {
        if (r.state.error && (!r.state.envelope || r.state.envelope.pending)) r.emit({ envelope: mergeFacilities(city, [], Date.now(), false, true), error: null });
      });
    };
    // Selama data OSM dimuat (bisa >15 dtk), tampilkan seed dulu agar halaman langsung berguna.
    const origStart = r.start.bind(r);
    r.start = function () {
      origStart();
      if (!r.state.envelope) {
        const env = mergeFacilities(city, [], Date.now(), false, true);
        env.pending = true;
        r.state = { envelope: env, isLoading: true, error: null };
      }
    };
    facilities[cityId] = r;
    return r;
  };

  function mergeFacilities(city, live, at, stale, demo) {
    const round1 = (x) => Math.round(x * 10) / 10;
    const merged = live.map((f) => Object.assign({}, f, { distanceKm: round1(PA.haversineKm(f, city)), seeded: false }));
    const seeds = PA.SEED_HOSPITALS.filter((h) => PA.haversineKm(h, city) <= 50)
      .map((h) => Object.assign({}, h, { distanceKm: round1(PA.haversineKm(h, city)) }));
    for (const seed of seeds) {
      const dupe = merged.find((f) => f.name.toLowerCase() === seed.name.toLowerCase() || PA.haversineKm(f, seed) < 0.2);
      if (!dupe) merged.push(seed);
    }
    merged.sort((a, b) => a.distanceKm - b.distanceKm);
    return {
      data: merged, source: demo ? "Data seed (Overpass tidak tersedia)" : "OpenStreetMap Overpass",
      fetchedAt: new Date(at).toISOString(), stale, demo: demo || undefined,
    };
  }

  /* ───────── POST laporan & stok (pengganti /api/reports, /api/stock) ───────── */
  // Pembatas sederhana: maks 5 permintaan per menit per jenis (meniru rate limit server).
  function rateLimited(kind) {
    const key = `eduair-rl-${kind}`;
    const now = Date.now();
    const hits = store.get(key, []).filter((t) => now - t < 60000);
    if (hits.length >= 5) return true;
    hits.push(now); store.set(key, hits);
    return false;
  }

  async function supabaseInsert(table, rows, upsertOn) {
    const { SUPABASE_URL: url, SUPABASE_ANON_KEY: key } = PA.SETTINGS;
    const q = upsertOn ? `?on_conflict=${encodeURIComponent(upsertOn)}` : "";
    const res = await fetch(`${url.replace(/\/$/, "")}/rest/v1/${table}${q}`, {
      method: "POST",
      headers: {
        apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json",
        Prefer: upsertOn ? "resolution=merge-duplicates,return=minimal" : "return=minimal",
      },
      body: JSON.stringify(rows),
    });
    if (!res.ok) throw new Error(`Supabase HTTP ${res.status}`);
  }
  const hasSupabase = () => !!(PA.SETTINGS.SUPABASE_URL && PA.SETTINGS.SUPABASE_ANON_KEY);

  PA.postReport = async function (body) {
    if (rateLimited("reports")) return { ok: false, error: "Terlalu banyak permintaan." };
    const statuses = ["TERVERIFIKASI", "SEBAGIAN", "TIDAK_SESUAI", "BELUM_TERVERIFIKASI"];
    if (!body.cityId || !body.reportId || !statuses.includes(body.status) || String(body.description).length > 500) {
      return { ok: false, error: "Data tidak valid." };
    }
    // GPS mentah tidak pernah disimpan — hanya metadata.
    const row = {
      report_id: body.reportId, city_id: body.cityId, description: String(body.description).slice(0, 500),
      evidence_hash: body.evidenceHash || null, status: body.status, at: new Date().toISOString(),
    };
    if (hasSupabase()) {
      try { await supabaseInsert("reports", [row]); return { ok: true, reportId: body.reportId }; }
      catch (e) { return { ok: false, error: "Gagal menyimpan." }; }
    }
    return { ok: true, demo: true, reportId: body.reportId };
  };

  PA.postStock = async function (facilityId, updates, passcode) {
    if (rateLimited("stock")) return { ok: false, error: "Terlalu banyak permintaan." };
    const valid = ["BANYAK", "MENIPIS", "HABIS"];
    if (!facilityId || Object.values(updates).some((v) => !valid.includes(v))) return { ok: false, error: "Data tidak valid." };
    if (!PA.SETTINGS.ADMIN_PASSCODE || passcode !== PA.SETTINGS.ADMIN_PASSCODE) return { ok: false, error: "Passcode salah." };
    if (hasSupabase()) {
      try {
        const rows = Object.entries(updates).map(([item, level]) => ({ facility_id: facilityId, item, level, updated_at: new Date().toISOString() }));
        await supabaseInsert("facility_stock", rows, "facility_id,item");
        return { ok: true };
      } catch (e) { return { ok: false, error: "Gagal menyimpan ke database." }; }
    }
    return { ok: true, demo: true };
  };
})(window.PA = window.PA || {});
