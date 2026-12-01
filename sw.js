// PyroAlert Karhutla '26 — Service Worker (versi HTML statis)
// Cache-first untuk aset aplikasi; network-first untuk data API (fallback ke cache).
const CACHE = "pyroalert-static-v2";
const PRECACHE = [
  "./", "index.html", "udara.html", "sekolah.html", "titik-api.html", "posko.html", "about.html", "s.html",
  "css/palette.css", "css/app.css", "css/landing.css",
  "js/icons.js", "js/config.js", "js/seed.js", "js/core.js", "js/api.js", "js/ui.js", "js/share-card.js",
  "js/pages/udara.js", "js/pages/sekolah.js", "js/pages/titik-api.js", "js/pages/posko.js", "js/pages/landing.js",
  "assets/logo-nasa.png", "assets/logo-bmkg.webp", "manifest.webmanifest",
];
const API_HOSTS = ["air-quality-api.open-meteo.com", "api.open-meteo.com", "overpass-api.de", "maps.mail.ru", "overpass.kumi.systems", "firms.modaps.eosdis.nasa.gov"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  // Data API: network-first (timeout 10 dtk), fallback cache.
  if (API_HOSTS.includes(url.hostname)) {
    e.respondWith(
      Promise.race([
        fetch(e.request).then((res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); } return res; }),
        new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), 10000)),
      ]).catch(() => caches.match(e.request).then((r) => r || Response.error()))
    );
    return;
  }
  // Aset (lokal & CDN): stale-while-revalidate.
  e.respondWith(
    caches.match(e.request, { ignoreSearch: url.origin === location.origin }).then((cached) => {
      const net = fetch(e.request).then((res) => {
        if (res.ok && res.type !== "opaqueredirect") { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
        return res;
      }).catch(() => cached);
      return cached || net;
    })
  );
});
