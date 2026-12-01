/* ============================================================
 * LOGIKA — BANTUAN KOTA & WAKTU
 * Cari kota, kelompok pulau, jam lokal (WIB/WITA/WIT), stok demo.
 * ============================================================ */
(function (PA) {
  "use strict";

  /* ───────────────────── kota ───────────────────── */
  function getCity(id) { return PA.CITIES.find((c) => c.id === id); }
  function cityIsland(city) {
    for (const [island, provinces] of Object.entries(PA.ISLAND_GROUPS)) {
      if (provinces.includes(city.province)) return island;
    }
    return "Lainnya";
  }

  /** Stok demo deterministik — stabil antar muat ulang. */
  function demoStockLevel(facilityId, item) {
    const hash = (facilityId + item).split("").reduce((a, c) => a + c.charCodeAt(0), 0);
    const levels = ["BANYAK", "BANYAK", "MENIPIS", "HABIS"];
    return levels[hash % levels.length];
  }

  /** Tanggal/jam lokal kota dalam format "YYYY-MM-DDTHH:mm". */
  function localIso(date, tz) {
    return new Intl.DateTimeFormat("sv-SE", {
      timeZone: tz, hour12: false, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
    }).format(date).replace(" ", "T");
  }
  function localHour(tz) {
    return Number(new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "numeric", hour12: false }).format(new Date())) % 24;
  }

  Object.assign(PA, { getCity, cityIsland, demoStockLevel, localIso, localHour });
})(window.PA = window.PA || {});
