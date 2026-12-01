/* ============================================================
 * DATA — 42 FASILITAS KESEHATAN (cadangan bila OpenStreetMap gagal)
 * type: RS | PUSKESMAS_KLINIK | APOTEK | POSKO
 * ============================================================ */
window.PA = window.PA || {};

PA.SEED_HOSPITALS = [
  {"id":"rsud-arifin-pekanbaru","type":"RS","name":"RSUD Arifin Achmad","address":"Jl. Diponegoro No.2, Pekanbaru","lat":0.5022,"lon":101.4497,"phone":"(0761) 20214","seeded":true},
  {"id":"rsj-tampan-pekanbaru","type":"RS","name":"RSJ Tampan","address":"Jl. Tampan, Pekanbaru","lat":0.5188,"lon":101.4017,"phone":"(0761) 64135","seeded":true},
  {"id":"rs-santa-maria-pkb","type":"RS","name":"RS Santa Maria","address":"Jl. Ahmad Yani No.68, Pekanbaru","lat":0.5091,"lon":101.4441,"phone":"(0761) 20272","seeded":true},
  {"id":"rs-awal-bros-pkb","type":"RS","name":"RS Awal Bros Pekanbaru","address":"Jl. Jend. Sudirman No.117, Pekanbaru","lat":0.5011,"lon":101.4412,"phone":"(0761) 47333","seeded":true},
  {"id":"pusk-sail-pkb","type":"PUSKESMAS_KLINIK","name":"Puskesmas Sail","address":"Jl. Sail, Pekanbaru","lat":0.5071,"lon":101.4612,"phone":"(0761) 22073","seeded":true},
  {"id":"pusk-senapelan-pkb","type":"PUSKESMAS_KLINIK","name":"Puskesmas Senapelan","address":"Jl. Senapelan, Pekanbaru","lat":0.5192,"lon":101.4502,"phone":"(0761) 21020","seeded":true},
  {"id":"apotek-k24-pkb","type":"APOTEK","name":"Apotek K-24 Pekanbaru","address":"Jl. Ahmad Yani, Pekanbaru","lat":0.5082,"lon":101.4455,"phone":"(0761) 859393","seeded":true},
  {"id":"posko-bpbd-riau","type":"POSKO","name":"Posko BPBD Provinsi Riau","address":"Jl. Jend. Sudirman, Pekanbaru","lat":0.503,"lon":101.447,"phone":"(0761) 27338","seeded":true},
  {"id":"rsud-doris-palangka","type":"RS","name":"RSUD dr. Doris Sylvanus","address":"Jl. Tambun Bungai, Palangka Raya","lat":-2.2046,"lon":113.9141,"phone":"(0536) 3228864","seeded":true},
  {"id":"rs-betang-pambelum","type":"RS","name":"RS Betang Pambelum","address":"Jl. Imam Bonjol, Palangka Raya","lat":-2.211,"lon":113.907,"phone":"(0536) 3237411","seeded":true},
  {"id":"rs-bhayangkara-palangka","type":"RS","name":"RS Bhayangkara Palangka Raya","address":"Jl. Tjilik Riwut, Palangka Raya","lat":-2.218,"lon":113.921,"phone":"(0536) 3221002","seeded":true},
  {"id":"pusk-pahandut","type":"PUSKESMAS_KLINIK","name":"Puskesmas Pahandut","address":"Jl. Tjilik Riwut Km 1, Palangka Raya","lat":-2.2082,"lon":113.9152,"phone":"(0536) 3221077","seeded":true},
  {"id":"pusk-bukit-hindu","type":"PUSKESMAS_KLINIK","name":"Puskesmas Bukit Hindu","address":"Jl. Bukit Hindu, Palangka Raya","lat":-2.226,"lon":113.902,"phone":"(0536) 3226012","seeded":true},
  {"id":"apotek-kimia-palangka","type":"APOTEK","name":"Apotek Kimia Farma Palangka Raya","address":"Jl. Ahmad Yani, Palangka Raya","lat":-2.2145,"lon":113.9098,"phone":"(0536) 3227890","seeded":true},
  {"id":"posko-bpbd-kalteng","type":"POSKO","name":"Posko BPBD Kalimantan Tengah","address":"Jl. S. Parman, Palangka Raya","lat":-2.2198,"lon":113.9155,"phone":"(0536) 3222345","seeded":true},
  {"id":"posko-manggala-agni-plt","type":"POSKO","name":"Posko Manggala Agni Kalteng","address":"Jl. Tjilik Riwut Km 5, Palangka Raya","lat":-2.189,"lon":113.93,"phone":"(0536) 3240123","seeded":true},
  {"id":"rsud-mattaher-jambi","type":"RS","name":"RSUD Raden Mattaher","address":"Jl. Let. Jend. Suprapto, Jambi","lat":-1.6046,"lon":103.6213,"phone":"(0741) 61692","seeded":true},
  {"id":"rs-st-theresia-jambi","type":"RS","name":"RS St. Theresia Jambi","address":"Jl. Ahmad Yani No.6, Jambi","lat":-1.601,"lon":103.615,"phone":"(0741) 61619","seeded":true},
  {"id":"rs-bratanata-jambi","type":"RS","name":"RS Bratanata Jambi","address":"Jl. Let. Jend. Suprapto No.39, Jambi","lat":-1.6085,"lon":103.6198,"phone":"(0741) 61584","seeded":true},
  {"id":"pusk-rawasari-jambi","type":"PUSKESMAS_KLINIK","name":"Puskesmas Rawasari","address":"Jl. Rawasari, Jambi","lat":-1.5988,"lon":103.6122,"phone":"(0741) 7553116","seeded":true},
  {"id":"apotek-k24-jambi","type":"APOTEK","name":"Apotek K-24 Jambi","address":"Jl. Jend. Sudirman, Jambi","lat":-1.6052,"lon":103.617,"phone":"(0741) 669977","seeded":true},
  {"id":"posko-bpbd-jambi","type":"POSKO","name":"Posko BPBD Provinsi Jambi","address":"Jl. Ahmad Yani, Jambi","lat":-1.602,"lon":103.609,"phone":"(0741) 40350","seeded":true},
  {"id":"rsud-soedarso-ptk","type":"RS","name":"RSUD Soedarso","address":"Jl. Dr. Soedarso, Pontianak","lat":-0.0544,"lon":109.3441,"phone":"(0561) 737701","seeded":true},
  {"id":"rs-santo-antonius-ptk","type":"RS","name":"RS Santo Antonius","address":"Jl. KH Ahmad Dahlan No.2, Pontianak","lat":-0.0291,"lon":109.3362,"phone":"(0561) 734000","seeded":true},
  {"id":"rs-yarsi-pontianak","type":"RS","name":"RS YARSI Pontianak","address":"Jl. Tanjungpura No.73, Pontianak","lat":-0.0222,"lon":109.3328,"phone":"(0561) 734388","seeded":true},
  {"id":"pusk-perumnas-ptk","type":"PUSKESMAS_KLINIK","name":"Puskesmas Perumnas I","address":"Jl. Kom Yos Sudarso, Pontianak","lat":-0.0411,"lon":109.315,"phone":"(0561) 887032","seeded":true},
  {"id":"posko-bpbd-kalbar","type":"POSKO","name":"Posko BPBD Kalimantan Barat","address":"Jl. Sutan Syahrir, Pontianak","lat":-0.028,"lon":109.3415,"phone":"(0561) 731999","seeded":true},
  {"id":"rsud-ulin-banjar","type":"RS","name":"RSUD Ulin Banjarmasin","address":"Jl. A. Yani No.43, Banjarmasin","lat":-3.2899,"lon":114.5871,"phone":"(0511) 3252180","seeded":true},
  {"id":"rs-suaka-insan-banjar","type":"RS","name":"RS Suaka Insan","address":"Jl. Intan, Banjarmasin","lat":-3.3102,"lon":114.5814,"phone":"(0511) 3255120","seeded":true},
  {"id":"rs-sari-mulia-banjar","type":"RS","name":"RS Sari Mulia Banjarmasin","address":"Jl. Pramuka No.67, Banjarmasin","lat":-3.2977,"lon":114.6012,"phone":"(0511) 3260082","seeded":true},
  {"id":"pusk-kayu-tangi-banjar","type":"PUSKESMAS_KLINIK","name":"Puskesmas Kayu Tangi","address":"Jl. Kayu Tangi, Banjarmasin","lat":-3.2811,"lon":114.5921,"phone":"(0511) 3303412","seeded":true},
  {"id":"posko-bpbd-kalsel","type":"POSKO","name":"Posko BPBD Kalimantan Selatan","address":"Jl. A. Yani Km 3, Banjarmasin","lat":-3.2966,"lon":114.595,"phone":"(0511) 3270011","seeded":true},
  {"id":"rsud-aw-samarinda","type":"RS","name":"RSUD AW Sjahranie","address":"Jl. Palang Merah Indonesia, Samarinda","lat":-0.4897,"lon":117.1486,"phone":"(0541) 738118","seeded":true},
  {"id":"rs-dirgahayu-samarinda","type":"RS","name":"RS Dirgahayu","address":"Jl. KH Abul Hasan, Samarinda","lat":-0.5012,"lon":117.1545,"phone":"(0541) 733995","seeded":true},
  {"id":"rs-pertamina-samarinda","type":"RS","name":"RS Pertamina Balikpapan","address":"Jl. MT Haryono, Samarinda","lat":-0.4788,"lon":117.1411,"phone":"(0541) 888765","seeded":true},
  {"id":"pusk-samarinda-kota","type":"PUSKESMAS_KLINIK","name":"Puskesmas Samarinda Kota","address":"Jl. Awang Long, Samarinda","lat":-0.5022,"lon":117.153,"phone":"(0541) 742277","seeded":true},
  {"id":"posko-bpbd-kaltim","type":"POSKO","name":"Posko BPBD Kalimantan Timur","address":"Jl. MT Haryono, Samarinda","lat":-0.5055,"lon":117.1477,"phone":"(0541) 736688","seeded":true},
  {"id":"rscm-jakarta","type":"RS","name":"RSUP Dr. Cipto Mangunkusumo","address":"Jl. Diponegoro No.71, Jakarta","lat":-6.1966,"lon":106.8458,"phone":"(021) 3910040","seeded":true},
  {"id":"rs-persahabatan-jkt","type":"RS","name":"RSUP Persahabatan Jakarta","address":"Jl. Persahabatan Raya No.1, Jakarta","lat":-6.2194,"lon":106.8957,"phone":"(021) 4891708","seeded":true},
  {"id":"posko-bnpb-jakarta","type":"POSKO","name":"Posko BNPB Nasional","address":"Jl. Pramuka Kav.38, Jakarta","lat":-6.2003,"lon":106.8555,"phone":"(021) 21281200","seeded":true},
  {"id":"rshs-bandung","type":"RS","name":"RSUP Dr. Hasan Sadikin","address":"Jl. Pasteur No.38, Bandung","lat":-6.8964,"lon":107.6054,"phone":"(022) 2034953","seeded":true},
  {"id":"rs-borromeus-bandung","type":"RS","name":"RS Borromeus","address":"Jl. Ir. H. Juanda No.100, Bandung","lat":-6.9022,"lon":107.617,"phone":"(022) 2552221","seeded":true}
];

/* 📍 Jenis stok APD yang dipantau di tab Posko */
PA.STOCK_ITEMS = ["Masker N95","Masker Medis","Nebulizer","Oksigen","Obat Asma"];
