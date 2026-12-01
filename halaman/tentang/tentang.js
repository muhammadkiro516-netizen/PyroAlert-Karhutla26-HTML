/* ============================================================
 * HALAMAN TENTANG
 * Halaman statis; JS hanya untuk ikon & jumlah kota.
 * ============================================================ */
PA.hydrateIcons();
document.querySelectorAll("[data-cities-count]").forEach((el) => { el.textContent = PA.CITIES.length; });
