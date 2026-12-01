/* ============================================================
 * PyroAlert Karhutla '26 — Konfigurasi & data statis
 * (diekstrak 1:1 dari src/config/*.ts dan src/data/seed.ts versi Next.js)
 * ============================================================ */
window.PA = window.PA || {};

/* ---------- Pengaturan yang bisa diubah ---------- */
PA.SETTINGS = {
  // Kunci NASA FIRMS (gratis: https://firms.modaps.eosdis.nasa.gov/api/map_key/).
  // Kosong = pakai data contoh (sama seperti versi asli tanpa FIRMS_MAP_KEY).
  FIRMS_MAP_KEY: "6e5b3aa89a75ed2b99a61aeec7a6cffb",
  // Supabase (opsional). Kosong = mode demo, data disimpan di browser.
  SUPABASE_URL: "",
  SUPABASE_ANON_KEY: "",
  // PIN demo Kepala Sekolah/Dinas (tab Sekolah)
  DEMO_PIN: "2026",
  // Passcode petugas untuk update stok (tab Posko)
  ADMIN_PASSCODE: "posko2026",
  // URL publik aplikasi (dipakai di kartu bagikan & caption)
  PUBLIC_URL: "muhammadkiro516-netizen.github.io/PyroAlert-Karhutla26-HTML",
};

/* ---------- Kota (66) ---------- */
PA.CITIES = [
    {"id":"pekanbaru","name":"Pekanbaru","province":"Riau","lat":0.5071,"lon":101.4478,"tz":"Asia/Jakarta","tzLabel":"WIB"},
    {"id":"palangka-raya","name":"Palangka Raya","province":"Kalimantan Tengah","lat":-2.2161,"lon":113.9135,"tz":"Asia/Jakarta","tzLabel":"WIB"},
    {"id":"jambi","name":"Jambi","province":"Jambi","lat":-1.6101,"lon":103.6131,"tz":"Asia/Jakarta","tzLabel":"WIB"},
    {"id":"pontianak","name":"Pontianak","province":"Kalimantan Barat","lat":-0.0263,"lon":109.3425,"tz":"Asia/Jakarta","tzLabel":"WIB"},
    {"id":"banjarmasin","name":"Banjarmasin","province":"Kalimantan Selatan","lat":-3.3194,"lon":114.5908,"tz":"Asia/Makassar","tzLabel":"WITA"},
    {"id":"samarinda","name":"Samarinda","province":"Kalimantan Timur","lat":-0.5022,"lon":117.1536,"tz":"Asia/Makassar","tzLabel":"WITA"},
    {"id":"jakarta","name":"Jakarta","province":"DKI Jakarta","lat":-6.2088,"lon":106.8456,"tz":"Asia/Jakarta","tzLabel":"WIB"},
    {"id":"bandung","name":"Bandung","province":"Jawa Barat","lat":-6.9175,"lon":107.6191,"tz":"Asia/Jakarta","tzLabel":"WIB"},
    {"id":"banda-aceh","name":"Banda Aceh","province":"Aceh","lat":5.5483,"lon":95.3238,"tz":"Asia/Jakarta","tzLabel":"WIB"},
    {"id":"lhokseumawe","name":"Lhokseumawe","province":"Aceh","lat":5.185,"lon":97.14,"tz":"Asia/Jakarta","tzLabel":"WIB"},
    {"id":"medan","name":"Medan","province":"Sumatera Utara","lat":3.5952,"lon":98.6722,"tz":"Asia/Jakarta","tzLabel":"WIB"},
    {"id":"pematangsiantar","name":"Pematangsiantar","province":"Sumatera Utara","lat":2.9596,"lon":99.0613,"tz":"Asia/Jakarta","tzLabel":"WIB"},
    {"id":"padang","name":"Padang","province":"Sumatera Barat","lat":-0.9471,"lon":100.4172,"tz":"Asia/Jakarta","tzLabel":"WIB"},
    {"id":"bukittinggi","name":"Bukittinggi","province":"Sumatera Barat","lat":-0.3054,"lon":100.3692,"tz":"Asia/Jakarta","tzLabel":"WIB"},
    {"id":"dumai","name":"Dumai","province":"Riau","lat":1.6667,"lon":101.3833,"tz":"Asia/Jakarta","tzLabel":"WIB"},
    {"id":"tanjung-pinang","name":"Tanjung Pinang","province":"Kepulauan Riau","lat":0.9187,"lon":104.4538,"tz":"Asia/Jakarta","tzLabel":"WIB"},
    {"id":"batam","name":"Batam","province":"Kepulauan Riau","lat":1.0482,"lon":104.0306,"tz":"Asia/Jakarta","tzLabel":"WIB"},
    {"id":"palembang","name":"Palembang","province":"Sumatera Selatan","lat":-2.9761,"lon":104.7755,"tz":"Asia/Jakarta","tzLabel":"WIB"},
    {"id":"lubuklinggau","name":"Lubuklinggau","province":"Sumatera Selatan","lat":-3.295,"lon":102.86,"tz":"Asia/Jakarta","tzLabel":"WIB"},
    {"id":"bengkulu","name":"Bengkulu","province":"Bengkulu","lat":-3.8004,"lon":102.2655,"tz":"Asia/Jakarta","tzLabel":"WIB"},
    {"id":"bandar-lampung","name":"Bandar Lampung","province":"Lampung","lat":-5.4284,"lon":105.258,"tz":"Asia/Jakarta","tzLabel":"WIB"},
    {"id":"metro","name":"Metro","province":"Lampung","lat":-5.107,"lon":105.3068,"tz":"Asia/Jakarta","tzLabel":"WIB"},
    {"id":"pangkal-pinang","name":"Pangkal Pinang","province":"Bangka Belitung","lat":-2.1319,"lon":106.1127,"tz":"Asia/Jakarta","tzLabel":"WIB"},
    {"id":"bogor","name":"Bogor","province":"Jawa Barat","lat":-6.595,"lon":106.7897,"tz":"Asia/Jakarta","tzLabel":"WIB"},
    {"id":"depok","name":"Depok","province":"Jawa Barat","lat":-6.4096,"lon":106.8166,"tz":"Asia/Jakarta","tzLabel":"WIB"},
    {"id":"bekasi","name":"Bekasi","province":"Jawa Barat","lat":-6.2383,"lon":106.9756,"tz":"Asia/Jakarta","tzLabel":"WIB"},
    {"id":"tangerang","name":"Tangerang","province":"Banten","lat":-6.1783,"lon":106.6317,"tz":"Asia/Jakarta","tzLabel":"WIB"},
    {"id":"serang","name":"Serang","province":"Banten","lat":-6.12,"lon":106.1503,"tz":"Asia/Jakarta","tzLabel":"WIB"},
    {"id":"cirebon","name":"Cirebon","province":"Jawa Barat","lat":-6.7333,"lon":108.55,"tz":"Asia/Jakarta","tzLabel":"WIB"},
    {"id":"tasikmalaya","name":"Tasikmalaya","province":"Jawa Barat","lat":-7.3274,"lon":108.2027,"tz":"Asia/Jakarta","tzLabel":"WIB"},
    {"id":"semarang","name":"Semarang","province":"Jawa Tengah","lat":-6.9667,"lon":110.4167,"tz":"Asia/Jakarta","tzLabel":"WIB"},
    {"id":"solo","name":"Solo","province":"Jawa Tengah","lat":-7.5755,"lon":110.8243,"tz":"Asia/Jakarta","tzLabel":"WIB"},
    {"id":"tegal","name":"Tegal","province":"Jawa Tengah","lat":-6.8706,"lon":109.14,"tz":"Asia/Jakarta","tzLabel":"WIB"},
    {"id":"yogyakarta","name":"Yogyakarta","province":"DI Yogyakarta","lat":-7.7956,"lon":110.3664,"tz":"Asia/Jakarta","tzLabel":"WIB"},
    {"id":"surabaya","name":"Surabaya","province":"Jawa Timur","lat":-7.2575,"lon":112.7521,"tz":"Asia/Jakarta","tzLabel":"WIB"},
    {"id":"malang","name":"Malang","province":"Jawa Timur","lat":-7.9666,"lon":112.6326,"tz":"Asia/Jakarta","tzLabel":"WIB"},
    {"id":"kediri","name":"Kediri","province":"Jawa Timur","lat":-7.8272,"lon":112.02,"tz":"Asia/Jakarta","tzLabel":"WIB"},
    {"id":"madiun","name":"Madiun","province":"Jawa Timur","lat":-7.6298,"lon":111.5239,"tz":"Asia/Jakarta","tzLabel":"WIB"},
    {"id":"jember","name":"Jember","province":"Jawa Timur","lat":-8.3394,"lon":113.8184,"tz":"Asia/Jakarta","tzLabel":"WIB"},
    {"id":"banyuwangi","name":"Banyuwangi","province":"Jawa Timur","lat":-8.2192,"lon":114.3691,"tz":"Asia/Jakarta","tzLabel":"WIB"},
    {"id":"sampit","name":"Sampit","province":"Kalimantan Tengah","lat":-2.5333,"lon":113.1,"tz":"Asia/Jakarta","tzLabel":"WIB"},
    {"id":"banjarbaru","name":"Banjarbaru","province":"Kalimantan Selatan","lat":-3.45,"lon":114.8,"tz":"Asia/Makassar","tzLabel":"WITA"},
    {"id":"balikpapan","name":"Balikpapan","province":"Kalimantan Timur","lat":-1.2379,"lon":116.8529,"tz":"Asia/Makassar","tzLabel":"WITA"},
    {"id":"nusantara","name":"Nusantara","province":"Kalimantan Timur","lat":-0.9733,"lon":116.7089,"tz":"Asia/Makassar","tzLabel":"WITA"},
    {"id":"tarakan","name":"Tarakan","province":"Kalimantan Utara","lat":3.3,"lon":117.6333,"tz":"Asia/Makassar","tzLabel":"WITA"},
    {"id":"denpasar","name":"Denpasar","province":"Bali","lat":-8.6705,"lon":115.2126,"tz":"Asia/Makassar","tzLabel":"WITA"},
    {"id":"mataram","name":"Mataram","province":"Nusa Tenggara Barat","lat":-8.5833,"lon":116.1167,"tz":"Asia/Makassar","tzLabel":"WITA"},
    {"id":"bima","name":"Bima","province":"Nusa Tenggara Barat","lat":-8.46,"lon":118.7267,"tz":"Asia/Makassar","tzLabel":"WITA"},
    {"id":"kupang","name":"Kupang","province":"Nusa Tenggara Timur","lat":-10.1772,"lon":123.6097,"tz":"Asia/Makassar","tzLabel":"WITA"},
    {"id":"makassar","name":"Makassar","province":"Sulawesi Selatan","lat":-5.1477,"lon":119.4327,"tz":"Asia/Makassar","tzLabel":"WITA"},
    {"id":"palopo","name":"Palopo","province":"Sulawesi Selatan","lat":-2.9833,"lon":120.2,"tz":"Asia/Makassar","tzLabel":"WITA"},
    {"id":"palu","name":"Palu","province":"Sulawesi Tengah","lat":-0.8917,"lon":119.8707,"tz":"Asia/Makassar","tzLabel":"WITA"},
    {"id":"kendari","name":"Kendari","province":"Sulawesi Tenggara","lat":-3.9985,"lon":122.513,"tz":"Asia/Makassar","tzLabel":"WITA"},
    {"id":"baubau","name":"Bau-Bau","province":"Sulawesi Tenggara","lat":-5.4833,"lon":122.6,"tz":"Asia/Makassar","tzLabel":"WITA"},
    {"id":"gorontalo","name":"Gorontalo","province":"Gorontalo","lat":0.5435,"lon":123.0568,"tz":"Asia/Makassar","tzLabel":"WITA"},
    {"id":"manado","name":"Manado","province":"Sulawesi Utara","lat":1.4748,"lon":124.8421,"tz":"Asia/Makassar","tzLabel":"WITA"},
    {"id":"mamuju","name":"Mamuju","province":"Sulawesi Barat","lat":-2.6748,"lon":118.8885,"tz":"Asia/Makassar","tzLabel":"WITA"},
    {"id":"ambon","name":"Ambon","province":"Maluku","lat":-3.6954,"lon":128.1814,"tz":"Asia/Jayapura","tzLabel":"WIT"},
    {"id":"ternate","name":"Ternate","province":"Maluku Utara","lat":0.7733,"lon":127.3722,"tz":"Asia/Jayapura","tzLabel":"WIT"},
    {"id":"jayapura","name":"Jayapura","province":"Papua","lat":-2.5916,"lon":140.669,"tz":"Asia/Jayapura","tzLabel":"WIT"},
    {"id":"manokwari","name":"Manokwari","province":"Papua Barat","lat":-0.8615,"lon":134.062,"tz":"Asia/Jayapura","tzLabel":"WIT"},
    {"id":"sorong","name":"Sorong","province":"Papua Barat","lat":-0.8787,"lon":131.255,"tz":"Asia/Jayapura","tzLabel":"WIT"},
    {"id":"nabire","name":"Nabire","province":"Papua Tengah","lat":-3.3742,"lon":135.5028,"tz":"Asia/Jayapura","tzLabel":"WIT"},
    {"id":"timika","name":"Timika","province":"Papua Tengah","lat":-4.5289,"lon":136.8869,"tz":"Asia/Jayapura","tzLabel":"WIT"},
    {"id":"merauke","name":"Merauke","province":"Papua Selatan","lat":-8.4932,"lon":140.4019,"tz":"Asia/Jayapura","tzLabel":"WIT"}
  ];
PA.DEFAULT_CITY = "pekanbaru";
PA.POPULAR_CITY_IDS = ["pekanbaru","jambi","palangka-raya","pontianak","banjarmasin","samarinda","medan","jakarta","bandung","surabaya","makassar","denpasar"];
PA.REGIONS = [
    {"id":"riau","name":"Riau","bbox":[100,-1.2,103.9,2.9]},
    {"id":"jambi","name":"Jambi","bbox":[101.1,-2.8,104.6,-0.7]},
    {"id":"sumsel","name":"Sumatera Selatan","bbox":[102,-5,106.2,-1.6]},
    {"id":"kalbar","name":"Kalimantan Barat","bbox":[108.6,-3.1,114.2,2.1]},
    {"id":"kalteng","name":"Kalimantan Tengah","bbox":[110.7,-3.6,115.9,0.8]},
    {"id":"kalsel","name":"Kalimantan Selatan","bbox":[114.3,-4.2,116.6,-1.3]},
    {"id":"kaltim","name":"Kalimantan Timur","bbox":[113.8,-2.6,119.1,2.6]}
  ];
PA.INDONESIA_BBOX = [95,-11,141,6];
PA.FIRMS_SOURCES = ["VIIRS_SNPP_NRT","VIIRS_NOAA20_NRT","VIIRS_NOAA21_NRT"];
PA.ISLAND_GROUPS = {
  "Sumatera": [
    "Aceh",
    "Sumatera Utara",
    "Sumatera Barat",
    "Riau",
    "Kepulauan Riau",
    "Jambi",
    "Sumatera Selatan",
    "Bengkulu",
    "Lampung",
    "Bangka Belitung"
  ],
  "Jawa": [
    "DKI Jakarta",
    "Jawa Barat",
    "Banten",
    "Jawa Tengah",
    "DI Yogyakarta",
    "Jawa Timur"
  ],
  "Kalimantan": [
    "Kalimantan Barat",
    "Kalimantan Tengah",
    "Kalimantan Selatan",
    "Kalimantan Timur",
    "Kalimantan Utara"
  ],
  "Bali & Nusa Tenggara": [
    "Bali",
    "Nusa Tenggara Barat",
    "Nusa Tenggara Timur"
  ],
  "Sulawesi": [
    "Sulawesi Selatan",
    "Sulawesi Tengah",
    "Sulawesi Tenggara",
    "Gorontalo",
    "Sulawesi Utara",
    "Sulawesi Barat"
  ],
  "Maluku & Papua": [
    "Maluku",
    "Maluku Utara",
    "Papua",
    "Papua Barat",
    "Papua Tengah",
    "Papua Selatan"
  ]
};

/* ---------- Ambang keputusan (Permen LHK P.14/2020) ---------- */
PA.ISPU_PM25_BREAKPOINTS = [
    {"cLo":0,"cHi":15.5,"iLo":0,"iHi":50,"category":"BAIK"},
    {"cLo":15.6,"cHi":55.4,"iLo":51,"iHi":100,"category":"SEDANG"},
    {"cLo":55.5,"cHi":150.4,"iLo":101,"iHi":200,"category":"TIDAK_SEHAT"},
    {"cLo":150.5,"cHi":250.4,"iLo":201,"iHi":300,"category":"SANGAT_TIDAK_SEHAT"},
    {"cLo":250.5,"cHi":500,"iLo":301,"iHi":500,"category":"BERBAHAYA"}
  ];
PA.SCHOOL_RULES = {
  "waspada": {
    "above": 100,
    "hours": 1
  },
  "hybrid": {
    "above": 150,
    "hours": 3
  },
  "daring": {
    "above": 200,
    "hours": 2
  },
  "hysteresisHours": 3,
  "vulnerableOffset": 50,
  "schoolHours": {
    "start": 6,
    "end": 13
  },
  "tomorrowPublishHour": 18
};
PA.DRIFT = {"maxHours":24,"baseHalfWidthKm":10,"spreadPerKm":0.25,"minWindKmh":2,"coneFallbackDeg":45,"coneFallbackMaxKm":300};
PA.HOTSPOT = {"clusterCellDeg":0.02,"driftTopClusters":40};
PA.EVIDENCE = {"maxAgeHours":24,"futureSkewMinutes":10,"radiusKm":50};
PA.CACHE_SECONDS = {"air":600,"weather":600,"hotspots":900,"facilities":86400};
