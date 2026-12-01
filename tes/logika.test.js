/* TES OTOMATIS LOGIKA — jalankan:  node --test tes/   (atau sh perintah/jalankan-tes.sh)
 * Port dari src/lib/__tests__/*.test.ts (vitest + fast-check) ke node:test murni. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

// Muat config.js, seed.js, core.js ke dalam satu konteks "window".
const ctx = { console, Intl, TextEncoder, Date, Math, JSON, crypto: globalThis.crypto };
ctx.window = ctx;
vm.createContext(ctx);
// Urutan sama dengan <script> di halaman: pengaturan → data → logika.
const FILES = [
  "pengaturan/pengaturan.js", "pengaturan/ambang-batas.js",
  "data/kota.js", "data/sekolah.js", "data/fasilitas-kesehatan.js", "data/contoh-titik-api.js",
  "logika/jarak-dan-arah.js", "logika/ispu.js", "logika/status-sekolah.js", "logika/simulasi-asap.js",
  "logika/titik-api.js", "logika/saran-dan-pengumuman.js", "logika/hash-sha256.js", "logika/bukti-foto.js",
  "logika/log-audit.js", "logika/kota-dan-waktu.js",
];
for (const f of FILES) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, "..", f), "utf8"), ctx, { filename: f });
}
const PA = ctx.PA;
const CITIES = PA.CITIES;
const rnd = (min, max) => min + Math.random() * (max - min);
const property = (n, fn) => { for (let i = 0; i < n; i++) assert.ok(fn(), "property gagal"); };
const plain = (v) => JSON.parse(JSON.stringify(v));

test("pm25ToIspu: breakpoint resmi", () => {
  const cases = [[0, 0, "BAIK"], [15.5, 50, "BAIK"], [15.6, 51, "SEDANG"], [55.4, 100, "SEDANG"],
    [55.5, 101, "TIDAK_SEHAT"], [150.4, 200, "TIDAK_SEHAT"], [150.5, 201, "SANGAT_TIDAK_SEHAT"],
    [250.4, 300, "SANGAT_TIDAK_SEHAT"], [250.5, 301, "BERBAHAYA"], [500, 500, "BERBAHAYA"]];
  for (const [c, v, cat] of cases) {
    const r = PA.pm25ToIspu(c);
    assert.equal(r.value, v, `${c}`);
    assert.equal(r.category, cat);
  }
  assert.equal(PA.pm25ToIspu(15.55).category, "SEDANG");
  const capped = PA.pm25ToIspu(812);
  assert.equal(capped.value, 500); assert.equal(capped.capped, true);
  assert.equal(PA.pm25ToIspu(-1), null);
  assert.equal(PA.pm25ToIspu(NaN), null);
  assert.equal(PA.pm25ToIspu(null), null);
  property(500, () => { const a = rnd(0, 600), b = rnd(0, 600); const [lo, hi] = a <= b ? [a, b] : [b, a]; return PA.pm25ToIspu(lo).value <= PA.pm25ToIspu(hi).value; });
  property(500, () => { const r = PA.pm25ToIspu(rnd(0, 500)); return PA.ispuCategory(r.value) === r.category; });
  assert.deepEqual(plain(PA.rollingMean([1, null, 3], 3, 2)), [null, null, 2]);
});

test("geo", () => {
  const pku = PA.getCity("pekanbaru");
  assert.ok(PA.haversineKm(pku, PA.getCity("jambi")) > 240);
  assert.ok(Math.abs(PA.bearingDeg({ lat: 0, lon: 100 }, { lat: 0, lon: 101 }) - 90) < 1e-3);
  property(300, () => { const b = rnd(0, 359.9), km = rnd(1, 400); return Math.abs(PA.haversineKm(pku, PA.destination(pku, b, km)) - km) < 0.5; });
  assert.equal(PA.angularDiff(350, 10), 20);
  assert.equal(PA.angularDiff(10, 350), 20);
  assert.equal(PA.angularDiff(0, 180), 180);
  assert.equal(PA.compassName(0), "utara");
  assert.equal(PA.compassName(44), "timur laut");
  assert.equal(PA.compassName(359), "utara");
  assert.equal(PA.compassName(225), "barat daya");
  assert.equal(PA.nearest({ lat: 0.4, lon: 101.5 }, CITIES).item.id, "pekanbaru");
});

test("status sekolah (aturan + histeresis)", () => {
  const level = (s) => plain(PA.deriveStatusTimeline(s).map((x) => x.level));
  assert.equal(PA.evaluateSchoolStatus([90, 101]).code, "WASPADA");
  assert.equal(PA.evaluateSchoolStatus([100]).code, "NORMAL");
  assert.deepEqual(level([151, 151, 151]), [1, 1, 2]);
  assert.deepEqual(level([201, 201]), [1, 3]);
  assert.deepEqual(level([120, 250, 120]), [1, 1, 1]);
  assert.deepEqual(level([201, 201, 90, 90, 90]), [1, 3, 3, 3, 0]);
  assert.deepEqual(level([201, 201, 90, 90, 210, 90, 90, 90]), [1, 3, 3, 3, 3, 3, 3, 0]);
  assert.deepEqual(level([201, 201, 180, 180, 180]), [1, 3, 3, 3, 2]);
  assert.deepEqual(level([201, null, 201]), [1, 1, 1]);
  assert.deepEqual(level([201, 201, 90, null, 90, 90]), [1, 3, 3, 3, 3, 0]);
  assert.equal(PA.evaluateSchoolStatus([60], true).code, "WASPADA");
  assert.ok(PA.evaluateSchoolStatus([201, 205]).reason.includes("205"));
  property(300, () => {
    const s = Array.from({ length: Math.floor(rnd(0, 48)) }, () => (Math.random() < 0.15 ? null : Math.floor(rnd(0, 400))));
    const thr = [Infinity, 100, 150, 200];
    const tl = PA.deriveStatusTimeline(s);
    for (let i = 1; i < tl.length; i++) {
      if (tl[i].level < tl[i - 1].level) {
        const calm = s.slice(0, i + 1).filter((v) => v != null).slice(-3);
        if (s[i] == null || calm.length < 3 || calm.some((v) => v > thr[tl[i - 1].level])) return false;
      }
    }
    return true;
  });
  const pts = Array.from({ length: 24 }, (_, h) => ({ time: `2026-10-22T${String(h).padStart(2, "0")}:00`, value: h >= 15 ? 260 : 80 }));
  assert.equal(PA.forecastSchoolDay(pts, "2026-10-22").status.code, "NORMAL");
  const smoky = pts.map((p, h) => ({ ...p, value: h >= 4 && h <= 9 ? 230 : 80 }));
  const r = PA.forecastSchoolDay(smoky, "2026-10-22");
  assert.equal(r.status.code, "DARING_DARURAT");
  assert.equal(r.peakIspu, 230);
});

test("drift asap", () => {
  const jambi = PA.getCity("jambi");
  const pku = PA.getCity("pekanbaru");
  const fire = PA.destination(pku, 135, 100);
  const hit = PA.simulateDrift(fire, [{ windFromDeg: 135, windKmh: 20 }], CITIES).find((x) => x.cityId === "pekanbaru");
  assert.ok(hit);
  assert.equal(hit.distanceKm, 100);
  assert.ok(hit.etaHours > 3 && hit.etaHours <= 5);
  assert.equal(PA.simulateDrift(fire, [{ windFromDeg: 315, windKmh: 20 }], [pku]).length, 0);
  assert.equal(PA.simulateDrift(fire, [{ windFromDeg: 135, windKmh: 1 }], [pku]).length, 0);
  const shifting = [{ windFromDeg: 135, windKmh: 20 }, { windFromDeg: 135, windKmh: 20 }, ...Array(22).fill({ windFromDeg: 45, windKmh: 20 })];
  assert.equal(PA.simulateDrift(fire, shifting, [pku, jambi]).find((x) => x.cityId === "pekanbaru"), undefined);
  const c = PA.coneDrift(fire, pku, 135, 20);
  assert.equal(c.affected, true);
  assert.ok(Math.abs(c.etaHours - 5) < 0.5);
  assert.equal(PA.coneDrift(fire, pku, 315, 20).affected, false);
  const s = PA.driftSentence({ windFromDeg: 45, windKmh: 15, sourceNear: "Jambi", sourceKm: 42, city: "Pekanbaru", etaHours: 3.5 });
  assert.ok(s.includes("timur laut"));
  assert.ok(s.includes("3,5 jam"));
});

test("titik api", () => {
  assert.equal(PA.parseConfidence("h"), "TINGGI");
  assert.equal(PA.parseConfidence("n"), "SEDANG");
  assert.equal(PA.parseConfidence(25), "RENDAH");
  assert.equal(PA.parseConfidence("x"), null);
  assert.equal(PA.acqToUtcIso("2026-10-21", "547"), "2026-10-21T05:47:00Z");
  assert.equal(PA.acqToUtcIso("bad", "0547"), null);
  assert.equal(PA.formatLocalTime("2026-10-21T05:47:00Z", "Asia/Jakarta", "WIB"), "12.47 WIB");
  assert.equal(PA.formatLocalTime("2026-10-21T05:47:00Z", "Asia/Makassar", "WITA"), "13.47 WITA");
  const rows = [
    { latitude: "-1.501", longitude: "103.501", acq_date: "2026-10-21", acq_time: "0547", confidence: "n", frp: "12.3" },
    { latitude: "-1.502", longitude: "103.503", acq_date: "2026-10-21", acq_time: "0640", confidence: "h", frp: "30.1" },
    { latitude: "-2.900", longitude: "104.000", acq_date: "2026-10-21", acq_time: "0547", confidence: "l", frp: "3" },
    { latitude: "x", longitude: "1", acq_date: "2026-10-21", acq_time: "0547", confidence: "l", frp: "3" },
  ];
  const pts = rows.map((r, i) => PA.normalizeRow(r, i ? "NOAA20" : "SNPP")).filter((p) => p !== null);
  assert.equal(pts.length, 3);
  const cl = PA.clusterHotspots(pts);
  assert.equal(cl.length, 2);
  assert.equal(cl[0].count, 2);
  assert.equal(cl[0].maxFrp, 30.1);
  assert.equal(cl[0].confidence, "TINGGI");
  assert.equal(cl[0].latestUtc, "2026-10-21T06:40:00Z");
});

test("filter klaster", () => {
  const mk = (id, o) => Object.assign({ id, lat: 0, lon: 0, count: 1, maxFrp: 1, sumFrp: 1, confidence: "SEDANG", latestUtc: "2026-10-21T00:00:00Z", satellites: ["N20"], nearestCityId: "jambi", nearestKm: 10, regionId: "jambi", drift: [] }, o);
  const list = [mk("a", { maxFrp: 5, nearestKm: 30, regionId: "riau", nearestCityId: "pekanbaru" }), mk("b", { maxFrp: 50, nearestKm: 5, confidence: "TINGGI" }), mk("c", { maxFrp: 20, latestUtc: "2026-10-22T00:00:00Z", confidence: "RENDAH" })];
  assert.deepEqual(plain(PA.filterClusters(list).map((c) => c.id)), ["b", "c", "a"]);
  assert.deepEqual(plain(PA.filterClusters(list, { region: "riau" }).map((c) => c.id)), ["a"]);
  assert.deepEqual(plain(PA.filterClusters(list, { confidence: "SEDANG" }).map((c) => c.id).sort()), ["a", "b"]);
  assert.deepEqual(plain(PA.filterClusters(list, { sort: "distance" }).map((c) => c.id)), ["b", "c", "a"]);
  assert.deepEqual(PA.filterClusters(list, { sort: "time" })[0].id, "c");
  assert.deepEqual(plain(PA.filterClusters(list, { query: "pekan" }).map((c) => c.id)), ["a"]);
});

test("atribusi asap", () => {
  assert.equal(PA.smokeHint({ cityThreat: undefined, nearestClusterKm: 300, pm25Last6h: [] }).show, false);
  assert.ok(PA.smokeHint({ cityThreat: { clusters: 2, earliestEtaHours: 3 }, nearestClusterKm: null, pm25Last6h: [] }).message.includes("3 jam"));
  assert.equal(PA.smokeHint({ cityThreat: undefined, nearestClusterKm: 50, pm25Last6h: [10, 10, 10, 30, 30, 30] }).show, true);
  assert.equal(PA.smokeHint({ cityThreat: undefined, nearestClusterKm: 50, pm25Last6h: [30, 30, 30, 10, 10, 10] }).show, false);
});

test("bukti foto", async () => {
  const city = PA.getCity("pekanbaru");
  const now = new Date("2026-10-21T10:00:00Z");
  const near = PA.destination(city, 0, 5);
  const cls = (m) => PA.classifyEvidence(m, city, now).status;
  assert.equal(cls({ takenAt: new Date("2026-10-21T08:00:00Z"), gps: near }), "TERVERIFIKASI");
  assert.equal(cls({ takenAt: new Date("2026-10-21T08:00:00Z") }), "SEBAGIAN");
  assert.equal(cls({ gps: near }), "SEBAGIAN");
  assert.equal(cls({}), "BELUM_TERVERIFIKASI");
  assert.equal(cls({ takenAt: new Date("2026-10-19T08:00:00Z"), gps: near }), "TIDAK_SESUAI");
  assert.equal(cls({ takenAt: new Date("2026-10-21T08:00:00Z"), gps: PA.destination(city, 90, 120) }), "TIDAK_SESUAI");
  assert.equal(cls({ takenAt: new Date("2026-10-21T12:00:00Z"), gps: near }), "TIDAK_SESUAI");
  assert.equal(cls({ gps: { lat: 0, lon: 0 } }), "BELUM_TERVERIFIKASI");
  const abc = "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad";
  assert.equal(await PA.sha256Hex(new TextEncoder().encode("abc")), abc);
  assert.equal(PA.sha256Fallback(new TextEncoder().encode("abc")), abc);
  const long = new TextEncoder().encode("x".repeat(1000));
  assert.equal(PA.sha256Fallback(long), await PA.sha256Hex(long));
});

test("log audit hash chain", async () => {
  let log = await PA.appendDecision([], { at: "2026-10-21T01:00:00Z", cityId: "jambi", school: "SDN 1", ispu: 230, recommended: "DARING_DARURAT", decided: "DARING_DARURAT", approver: "Kepsek" });
  log = await PA.appendDecision(log, { at: "2026-10-21T05:00:00Z", cityId: "jambi", school: "SDN 1", ispu: 140, recommended: "WASPADA", decided: "HYBRID", approver: "Kepsek", note: "override" });
  assert.equal(await PA.verifyChain(log), -1);
  const tampered = log.map((e, i) => (i === 0 ? { ...e, ispu: 90 } : e));
  assert.equal(await PA.verifyChain(tampered), 0);
});
