/* ============================================================
 * HALAMAN STATUS SEKOLAH — tujuan QR poster
 * Alamat: halaman/status-sekolah/status-sekolah.html?school=<slug>
 * Menampilkan status resmi (bila ada) atau rekomendasi mesin, warna latar ikut status.
 * ============================================================ */
/* Halaman publik tujuan QR poster: s.html?school=<slug> */
(function () {
  const { esc } = PA;
  const slug = new URLSearchParams(location.search).get("school");
  const school = PA.SCHOOLS.find((s) => s.slug === slug);
  const card = document.getElementById("public-card");
  const bg = document.getElementById("public-bg");
  if (!school) {
    document.title = "Sekolah tidak ditemukan — PyroAlert";
    card.innerHTML = `<p class="tx-4xl mb-2">🏫</p><h1 class="tx-lg fw-bold mb-2">Sekolah tidak ditemukan</h1><p class="tx-sm tc-slate-500 mb-3">Kode QR mungkin rusak atau sekolah belum terdaftar.</p><a href="${PA.url("beranda")}" class="tx-sm tc-slate-500 text-decoration-underline">Buka PyroAlert lengkap &rarr;</a>`;
    return;
  }
  const city = PA.getCity(school.cityId);
  const vulnerable = school.level === "PAUD" || school.level === "SLB";
  PA.air.subscribe((st) => {
    const air = st.envelope && st.envelope.data.find((a) => a.cityId === school.cityId);
    if (st.isLoading && !air) return;
    const series = ((air && air.hourly) || []).filter((h) => !h.forecast).map((h) => h.ispu);
    // Keputusan resmi (jika ada di perangkat ini) diutamakan, selain itu rekomendasi mesin.
    const log = PA.store.get("eduair.decisions", []);
    const official = [...log].reverse().find((e) => e.school === slug);
    const LABELS = { NORMAL: "Normal", WASPADA: "Waspada", HYBRID: "Hybrid", DARING_DARURAT: "Daring Darurat" };
    const status = official
      ? { code: official.decided, label: LABELS[official.decided], reason: official.note || `Diputuskan oleh ${official.approver}.` }
      : PA.evaluateSchoolStatus(series, vulnerable);
    const color = PA.STATUS_COLORS[status.code] || "#6b7280";
    document.title = `Status ${school.name}: ${status.label}`;
    bg.style.background = color;
    document.querySelector('meta[name="theme-color"]').setAttribute("content", color);
    card.innerHTML = `
      <p class="tx-xs tc-slate-500 upper-wide mb-1">Status Sekolah</p>
      <h1 class="tx-lg fw-bold mb-3">${esc(school.name)}</h1>
      <div class="public-status" style="background:${color}">${esc(status.label)}</div>
      <p class="tx-sm tc-slate-600 mb-3 lh-relaxed">${esc(status.reason)}</p>
      ${air && air.ispuNow ? `<p class="tx-sm mb-2">ISPU sekarang: <b style="color:${air.ispuNow.color}">${air.ispuNow.value}</b> (${esc(air.ispuNow.label)})</p>` : ""}
      <p class="tx-xs tc-slate-400">${esc(city.name)} • ISPU diperbarui ${esc(air ? air.updatedLocal : "—")}</p>
      <p class="tx-xs tc-slate-400 mt-2">${official ? "Status resmi dari Kepala Sekolah/Dinas." : "Rekomendasi mesin — status resmi dari Kepala Sekolah/Dinas."} Bukan pengganti BMKG/BNPB.</p>
      ${st.error && !air ? `<p class="tx-xs tc-red-500 mt-2">Data udara gagal dimuat — status mungkin belum akurat.</p>` : ""}
      <a href="${PA.url("udara", { kota: city.id })}" class="mt-3 d-block tx-sm tc-slate-500 text-decoration-underline">Buka PyroAlert lengkap &rarr;</a>`;
  });
})();
