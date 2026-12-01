/* ============================================================
 * API — SUPABASE (kirim laporan warga & stok APD)
 * Opsional: isi SUPABASE_URL & SUPABASE_ANON_KEY di pengaturan/pengaturan.js.
 * Kosong → mode demo (data disimpan di browser). Ada pembatas 5 kiriman/menit.
 * ============================================================ */
(function (PA) {
  "use strict";
  const { fetchJson, fetchText, chunk, toArray, BATCH } = PA.http;
  const { Resource, store } = PA;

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
