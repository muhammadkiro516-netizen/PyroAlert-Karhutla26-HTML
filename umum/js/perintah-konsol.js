/* ============================================================
 * UMUM — PERINTAH KONSOL UNTUK DEMO & LIVE CODING
 * Buka browser → tekan F12 → tab "Console" → ketik:  pyro.bantuan()
 *
 *   pyro.bantuan()                 daftar semua perintah
 *   pyro.gantiKota("jambi")        pindah kota
 *   pyro.daftarKota("kalimantan")  cari id kota (nama/provinsi/pulau)
 *   pyro.paksaISPU(250)            tampilkan ISPU palsu → lihat animasi & status berubah
 *   pyro.hitungISPU(80)            hitung ISPU dari PM2.5 (µg/m³)
 *   pyro.cekStatus([120,160,170,180])  status sekolah dari deret ISPU per jam
 *   pyro.modeRentan(true)          nyalakan/matikan Mode Rentan
 *   pyro.hematData(true)           nyalakan/matikan Mode Hemat Data
 *   pyro.dataUdara()               tabel data udara kota aktif
 *   pyro.segarkan()                ambil ulang semua data dari API
 *   pyro.hapusCache()              hapus cache data lalu muat ulang
 *   pyro.resetSemua()              hapus SEMUA data lokal (log keputusan, laporan, stok)
 * ============================================================ */
(function (PA) {
  "use strict";
  const ok = (msg) => { console.log(`%c✔ ${msg}`, "color:#16a34a;font-weight:bold"); return undefined; };
  const cariKota = (id) => {
    const c = PA.getCity(id) || PA.CITIES.find((x) => x.name.toLowerCase() === String(id).toLowerCase());
    if (!c) console.warn(`Kota "${id}" tidak ditemukan. Coba: pyro.daftarKota("${id}")`);
    return c;
  };

  // Kebalikan rumus ISPU: nilai ISPU → perkiraan PM2.5.
  function ispuKePm25(v) {
    const bp = PA.ISPU_PM25_BREAKPOINTS.find((b) => v <= b.iHi) || PA.ISPU_PM25_BREAKPOINTS[PA.ISPU_PM25_BREAKPOINTS.length - 1];
    return Math.round((bp.cLo + ((v - bp.iLo) * (bp.cHi - bp.cLo)) / (bp.iHi - bp.iLo)) * 10) / 10;
  }

  const pyro = {
    bantuan() {
      console.log("%c🔥 PyroAlert — perintah konsol", "font-size:14px;font-weight:bold;color:#f97316");
      console.table([
        ["pyro.gantiKota(\"jambi\")", "Pindah kota"],
        ["pyro.daftarKota(\"riau\")", "Cari id kota"],
        ["pyro.paksaISPU(250)", "Simulasi ISPU di layar (0–500)"],
        ["pyro.hitungISPU(80)", "PM2.5 → ISPU"],
        ["pyro.cekStatus([120,160,170,180])", "Deret ISPU → status sekolah"],
        ["pyro.modeRentan(true)", "Mode Rentan on/off"],
        ["pyro.hematData(true)", "Mode Hemat Data on/off"],
        ["pyro.dataUdara()", "Tabel data udara kota aktif"],
        ["pyro.segarkan()", "Ambil ulang semua data"],
        ["pyro.hapusCache()", "Hapus cache data + muat ulang"],
        ["pyro.resetSemua()", "Hapus semua data lokal"],
      ].map(([perintah, fungsi]) => ({ perintah, fungsi })));
    },
    gantiKota(id) {
      const c = cariKota(id); if (!c) return;
      if (document.querySelector("#city-strip")) PA.setCity(c.id);
      else location.href = PA.url("udara", { kota: c.id });
      return ok(`Kota aktif: ${c.name} (${c.province})`);
    },
    daftarKota(teks = "") {
      const q = teks.toLowerCase();
      const hasil = PA.CITIES.filter((c) => !q || c.name.toLowerCase().includes(q) || c.province.toLowerCase().includes(q) || PA.cityIsland(c).toLowerCase().includes(q));
      console.table(hasil.map((c) => ({ id: c.id, nama: c.name, provinsi: c.province, zona: c.tzLabel })));
      return hasil.length + " kota";
    },
    paksaISPU(nilai) {
      const v = Math.max(0, Math.min(500, Math.round(nilai)));
      const env = PA.air.state.envelope;
      if (!env) { console.warn("Data udara belum dimuat."); return; }
      const id = PA.getCityId();
      const deret = Array(6).fill(v);
      const data = env.data.map((a) => a.cityId !== id ? a : Object.assign({}, a, {
        pm25: ispuKePm25(v),
        ispuNow: PA.pm25ToIspu(ispuKePm25(v)),
        status: PA.evaluateSchoolStatus(deret),
        statusVulnerable: PA.evaluateSchoolStatus(deret, true),
      }));
      PA.air.emit({ envelope: Object.assign({}, env, { data }) });
      const r = PA.pm25ToIspu(ispuKePm25(v));
      return ok(`ISPU ${PA.currentCity().name} dipaksa ${r.value} (${r.label}). Kembali normal: pyro.segarkan()`);
    },
    hitungISPU(pm25) {
      const r = PA.pm25ToIspu(pm25);
      if (!r) return "PM2.5 tidak valid";
      console.log(`PM2.5 ${pm25} µg/m³ → ISPU %c${r.value} (${r.label})`, `color:${r.color};font-weight:bold`);
      return r;
    },
    cekStatus(deretIspu, rentan = false) {
      const tl = PA.deriveStatusTimeline(deretIspu, PA.rulesFor(rentan));
      console.table(tl.map((s, i) => ({ jam: i + 1, ispu: deretIspu[i], status: s.label })));
      const akhir = tl[tl.length - 1];
      return akhir ? `${akhir.label} — ${akhir.reason}` : "Deret kosong";
    },
    modeRentan(on = true) { PA.modes.set("vulnerable", on); return ok(`Mode Rentan ${on ? "AKTIF" : "mati"}`); },
    hematData(on = true) { PA.modes.set("lowData", on); return ok(`Mode Hemat Data ${on ? "AKTIF" : "mati"}`); },
    dataUdara() {
      const a = PA.air.state.envelope && PA.air.state.envelope.data.find((x) => x.cityId === PA.getCityId());
      if (!a) return "Data udara belum dimuat.";
      console.table({ kota: PA.currentCity().name, ispu: a.ispuNow && a.ispuNow.value, kategori: a.ispuNow && a.ispuNow.label, ispu24jam: a.ispu24h && a.ispu24h.value, pm25: a.pm25, status: a.status.label, diperbarui: a.updatedLocal });
      return a;
    },
    segarkan() {
      [PA.air, PA.weather, PA.hotspots].forEach((r) => r.retry());
      return ok("Mengambil ulang data dari API…");
    },
    hapusCache() {
      Object.keys(localStorage).filter((k) => /cache|monthly|facilities/.test(k)).forEach((k) => localStorage.removeItem(k));
      ok("Cache data dihapus, memuat ulang…"); setTimeout(() => location.reload(), 400);
    },
    resetSemua() {
      if (!confirm("Hapus SEMUA data lokal (log keputusan, laporan, stok, pengaturan)?")) return "Dibatalkan";
      Object.keys(localStorage).filter((k) => k.startsWith("eduair")).forEach((k) => localStorage.removeItem(k));
      ok("Semua data lokal dihapus, memuat ulang…"); setTimeout(() => location.reload(), 400);
    },
  };

  window.pyro = pyro;
  console.log("%c🔥 PyroAlert siap. Ketik pyro.bantuan() untuk daftar perintah demo.", "color:#f97316;font-weight:bold");
})(window.PA = window.PA || {});
