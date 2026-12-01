/* ============================================================
 * LOGIKA — LOG AUDIT KEPUTUSAN (hash chain)
 * Setiap keputusan Kepala Sekolah di-hash bersama hash sebelumnya,
 * sehingga perubahan diam-diam pada log lama langsung ketahuan.
 * ============================================================ */
(function (PA) {
  "use strict";
  const { sha256Hex } = PA;

  /* ───────────────────── log audit (hash chain) ───────────────────── */
  const GENESIS = "0".repeat(64);
  const enc = (s) => new TextEncoder().encode(s);

  function canonical(o) {
    return JSON.stringify(Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined).sort(([a], [b]) => a.localeCompare(b))));
  }

  async function appendDecision(log, p) {
    const prevHash = log.length ? log[log.length - 1].hash : GENESIS;
    const hash = await sha256Hex(enc(prevHash + canonical(p)));
    return [...log, Object.assign({}, p, { prevHash, hash })];
  }

  /** Indeks entri pertama yang rusak, atau -1 bila seluruh rantai utuh. */
  async function verifyChain(log) {
    let prev = GENESIS;
    for (let i = 0; i < log.length; i++) {
      const { hash, prevHash, ...p } = log[i];
      const expect = await sha256Hex(enc(prev + canonical(p)));
      if (prevHash !== prev || hash !== expect) return i;
      prev = hash;
    }
    return -1;
  }

  Object.assign(PA, { GENESIS, appendDecision, verifyChain });
})(window.PA = window.PA || {});
