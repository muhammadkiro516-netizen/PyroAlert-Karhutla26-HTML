/* ============================================================
 * API — OPENSTREETMAP OVERPASS (fasilitas kesehatan)
 * Sumber: Overpass API (+ mirror cadangan). Cari RS/klinik/apotek radius 15 km dari kota.
 * Digabung dengan data/fasilitas-kesehatan.js; bila semua server gagal → pakai data seed.
 * ============================================================ */
(function (PA) {
  "use strict";
  const { fetchJson, fetchText, chunk, toArray, BATCH } = PA.http;
  const { Resource, store } = PA;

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
      // 📍 refreshMs = interval auto-refresh (milidetik)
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
})(window.PA = window.PA || {});
