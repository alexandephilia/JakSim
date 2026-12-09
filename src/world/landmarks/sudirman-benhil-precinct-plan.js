/**
 * Pure Spatial Plan & Verified Architectural Curation for the
 * Jl. Jenderal Sudirman · Bendungan Hilir · Karet · Sampoerna Strategic Square ·
 * Jakarta Mori · BRI · Wisma Intiland · RDTX Square Precinct.
 *
 * Pure ES module (zero Three.js dependency) — imported by `osm-buildings.js?curation-only`,
 * `sudirman-benhil-precinct.js`, and `tests/sudirman-benhil-precinct.test.mjs`.
 *
 * Verified against Google Maps Satellite (2026), Google Street View (Apr–May 2025),
 * architectural photography, and `public/data/jakpus.json.gz`.
 */

export const SUDIRMAN_BENHIL_PRECINCT_CURATION = Object.freeze({
  /* --- Jakarta Mori Tower Integrated Podium & Curved NE Wing (kills generic brown 9F extrusion!) --- */
  w1074441132: {
    n: 'Jakarta Mori Tower · Podium & Sky-Garden Deck',
    h: 27.0, st: 2, t: 'office', own: true,
    note: 'Podium 9 lantai Jakarta Mori Tower (Jl. Jend. Sudirman Kav. 40-41, VERIFIED SV May 2025): kisi vertikal arang-perak rapat, dinding hidup vertikal hijau, dek taman kayu atap lantai podium & pelataran kedatangan bergaya Jepang.',
  },
  w1098419495: {
    n: 'Jakarta Mori Tower · Sayap Kaca Lengkung Timur Laut',
    h: 36.0, st: 2, t: 'office', own: true,
    note: 'Sayap perkantoran 12 lantai berkaca melengkung perak-biru dengan dua pita sabuk aluminium perak khas di sudut timur laut Jakarta Mori Tower (VERIFIED SV May 2025).',
  },

  /* --- Sampoerna Strategic Square Cream-White Neoclassical Atrium Podium, Dome & Food Hall --- */
  w656271465: {
    n: 'Sampoerna Strategic Square · Atrium Kubah Kaca & Podium Utara',
    h: 13.5, st: 1, t: 'commercial', own: true,
    note: 'Podium neoklasik batu krem-putih Sampoerna Strategic Square (VERIFIED SV May 2025 & Sat 2026): kolonnade lengkung klasik, kubah kaca-baja berusuk di atas atrium tengah, & arkade kedatangan Jl. Sudirman.',
  },
  w484876016: {
    n: 'Sampoerna Strategic Square · Podium Kolonnade Selatan',
    h: 13.5, st: 1, t: 'commercial', own: true,
    note: 'Sayap selatan podium neoklasik Sampoerna Strategic Square berpilaster beralur, kornis dentil, & gerbang kolonnade menuju air mancur bundar.',
  },
  w1386166561: {
    n: 'Kantin Sampoerna Strategic Square',
    h: 8.5, st: 3, t: 'commercial', own: true,
    note: 'Paviliun kuliner & kantin karyawan Sampoerna Strategic Square beratap pelana metal putih dengan panel aksen biru-kuning & selasar makan teduh (VERIFIED SV May 2025 Jl. Garnisun 1).',
  },

  /* --- RDTX Square (ex-Standard Chartered Tower, Jl. Prof. Dr. Satrio No. 164) --- */
  w484649877: {
    n: 'RDTX Square (Menara & Podium)',
    h: 152.0, st: 2, t: 'office', own: true,
    note: 'RDTX Square Jl. Prof. Dr. Satrio No. 164 (152 m, VERIFIED SV May 2025): podium 6 lantai batu kelabu-taupe miring beraksen perak, menara kaca cermin biru-perak berfaset prismatik diagonal, & monumen tembaga RDTX SQUARE.',
  },

  /* --- Wisma Intiland (Paul Rudolph) Folded Tropical Atrium Podium & West Annex --- */
  w498979312: {
    n: 'Wisma Intiland · Podium Atrium Tropis',
    h: 16.0, st: 1, t: 'commercial', own: true,
    note: 'Podium atrium tropis terlipat putih beton berteras hijau karya Paul Rudolph yang memeluk dasar Wisma Intiland & menghadap taman bendera Jl. Sudirman.',
  },
  w122152136: {
    n: 'Wisma Intiland · Gedung Penunjang Barat',
    h: 27.0, st: 1, t: 'office', own: true,
    note: 'Sayap penunjang & parkir bertingkat 9 lantai Wisma Intiland berkisi beton putih horizontal dan jendela perunggu cekung.',
  },

  /* --- Flanking High-Visibility Sudirman / Benhil / Karet Buildings --- */
  w484873756: {
    n: 'Sudirman Suites Apartment',
    h: 108.0, st: 2, t: 'apartments', own: true,
    note: 'Apartemen 35 lantai Sudirman Suites di Jl. Jend. Sudirman Kav. 36: fasad balkon krem-arang berlapis kaca perunggu, podium ritel & dek kolam renang atap.',
  },
  w120827475: {
    n: 'Wisma ANZ Sudirman',
    h: 100.0, st: 2, t: 'office', own: true,
    note: 'Wisma ANZ (Jl. Jend. Sudirman Kav. 33A, 24 lantai): menara perkantoran kaca biru-baja bersirip peneduh aluminium horizontal perak, porte-cochere & rooftop MEP tersaring.',
  },
  w157347175: {
    n: "Masjid Jami' Hidayatullah",
    h: 14.0, st: 1, t: 'mosque', own: true,
    note: "Masjid Jami' Hidayatullah di Jl. Masjid Hidayatullah Karet Semanggi (VERIFIED Sat 2026): atap tajug/limasan terakota bertingkat tradisional, menara putih ramping, serambi lengkung & halaman teduh.",
  },
  w124164164: {
    n: 'Gedung Parkir Karet Satrio (Timur Sampoerna)',
    h: 14.0, st: 1, t: 'parking', own: true,
    note: 'Gedung parkir bertingkat terbuka di sisi timur Jl. Prof. Dr. Satrio dengan dek parkir atap bermarka petak, mobil terparkir, tiang lampu ganda & rumah ramp.',
  },
  w484874671: {
    n: 'Pasar Bendungan Hilir',
    h: 12.0, st: 3, t: 'marketplace', own: true,
    note: 'Pasar Bendungan Hilir (Benhil): bangunan pasar bertingkat khas Jakarta beratap pelana ventilasi clerestory, kanopi kios warna-warni, & area bongkar muat.',
  },
  w484876585: {
    n: 'Gedung Komersial Karet Satrio Utara',
    h: 14.0, st: 1, t: 'commercial', own: true,
    note: 'Gedung komersial perkantoran 4 lantai di sisi timur Jl. Prof. Dr. Satrio berfasad krem-kaca gelap & atap MEP tersaring.',
  },
  w484876032: {
    n: 'Gedung Komersial Karet Satrio Selatan',
    h: 14.0, st: 1, t: 'commercial', own: true,
    note: 'Gedung perkantoran & ritel 4 lantai di persimpangan Jl. Prof. Dr. Satrio & Jl. Bek Murad berkanopi kaca & atap parapet rapi.',
  },
});

/* Tight no-tree rectangles protecting plazas, fountains, tensile pavilions & parking lanes.
   Order is [x0, x1, z0, z1] like every CUSTOM_NO_TREE_RECTS consumer (tests/no-tree-rects.test.mjs). */
export const SUDIRMAN_BENHIL_NO_TREE_RECTS = Object.freeze([
  [-1052, -1012, 3622, 3654], // Sampoerna circular arrival fountain roundabout
  [-1042, -1006, 3578, 3606], // Kopi SSS white tensile garden pavilion
  [-1108, -1066, 3440, 3476], // Intiland front flagpole arrival plaza
  [-1364, -1312, 3648, 3682], // Jakarta Mori Sudirman porte-cochere & granite monument
  [-1204, -1148, 3758, 3798], // Plaza Sentral / AIA SPKLU parking courtyard lanes
  [-1530, -1488, 3668, 3700], // BRI Park central ceremonial walkway
]);

/* Curated 3-layer tropical vegetation (filtered at runtime against ROADS & tree-clearance.js!)
   Format: [x, z, species, scale] */
export const SUDIRMAN_BENHIL_TREES = Object.freeze([
  /* 1) Sampoerna Strategic Square Grand Circular Park Lawn & Perimeter (-1085..-945, 3560..3665) */
  [-1018, 3568, 'palem', 0.96],
  [-995,  3576, 'ketapang_tier', 0.92],
  [-975,  3592, 'tabebuya', 0.88],
  [-964,  3612, 'ketapang_tier', 0.90],
  [-962,  3634, 'palem', 0.94],
  [-972,  3652, 'tabebuya_yel', 0.86],
  [-1060, 3602, 'ketapang_tier', 0.92],
  [-1076, 3622, 'palem', 0.92],
  [-1082, 3642, 'tabebuya', 0.86],
  [-1004, 3616, 'palem', 0.88],
  [-986,  3622, 'ketapang_tier', 0.88],
  [-986,  3644, 'palem', 0.90],
  [-1048, 3588, 'glodokan', 0.90],
  [-1068, 3666, 'ketapang_tier', 0.86],

  /* 2) Karet / Kali Krukut Riparian Park & Intiland Tropical Garden (-1285..-1050, 3405..3585 — fills empty void!) */
  [-1246, 3432, 'ketapang_tier', 0.96],
  [-1226, 3452, 'tabebuya', 0.90],
  [-1208, 3474, 'ketapang_tier', 0.94],
  [-1186, 3496, 'palem', 0.92],
  [-1168, 3518, 'ketapang_tier', 0.90],
  [-1146, 3512, 'tabebuya_yel', 0.88],
  [-1128, 3496, 'ketapang_tier', 0.92],
  [-1114, 3478, 'palem', 0.94],
  [-1132, 3458, 'ketapang_tier', 0.94],
  [-1156, 3442, 'tabebuya', 0.90],
  [-1182, 3430, 'ketapang_tier', 0.94],
  [-1204, 3446, 'palem', 0.92],
  [-1174, 3466, 'ketapang_tier', 0.92],
  [-1152, 3482, 'glodokan', 0.90],
  [-1134, 3432, 'palem', 0.92],
  [-1104, 3448, 'palem', 0.90],
  [-1078, 3446, 'palem', 0.90],
  [-1062, 3466, 'tabebuya', 0.86],
  [-1224, 3492, 'ketapang_tier', 0.90],
  [-1258, 3472, 'tabebuya_yel', 0.88],
  [-1274, 3450, 'ketapang_tier', 0.92],
  [-1202, 3522, 'glodokan', 0.88],
  [-1182, 3538, 'ketapang_tier', 0.88],
  [-1152, 3566, 'ketapang_tier', 0.88],
  [-1132, 3586, 'tabebuya', 0.86],
  [-1112, 3574, 'palem', 0.90],
  [-1098, 3592, 'ketapang_tier', 0.88],
  [-1082, 3558, 'tabebuya_yel', 0.86],
  [-1136, 3622, 'ketapang_tier', 0.88],
  [-1122, 3640, 'palem', 0.88],
  [-1112, 3662, 'ketapang_tier', 0.86],
  [-1176, 3648, 'glodokan', 0.86],
  [-1192, 3626, 'ketapang_tier', 0.86],

  /* 3) Plaza Sentral / Kembang Goela Tropical Grove, Masjid Hidayatullah & AIA/RDTX Edges */
  [-1264, 3726, 'ketapang_tier', 0.92],
  [-1246, 3754, 'tabebuya', 0.88],
  [-1228, 3782, 'ketapang_tier', 0.90],
  [-1174, 3706, 'ketapang_tier', 0.90],
  [-1152, 3728, 'palem', 0.90],
  [-1134, 3752, 'tabebuya_yel', 0.86],
  [-1092, 3768, 'ketapang_tier', 0.88],
  [-1074, 3782, 'palem', 0.88],
  [-1118, 3812, 'ketapang_tier', 0.88],
  [-1086, 3864, 'tabebuya', 0.86],
  [-1036, 3856, 'palem', 0.90],
  [-952,  3736, 'palem', 0.90],
  [-928,  3756, 'ketapang_tier', 0.88],

  /* 4) BRILiaN Park, Jakarta Mori Forecourt & Sudirman Suites / Benhil Margins */
  [-1554, 3662, 'ketapang_tier', 0.92],
  [-1546, 3696, 'tabebuya', 0.88],
  [-1526, 3648, 'palem', 0.90],
  [-1492, 3684, 'palem', 0.88],
  [-1460, 3732, 'ketapang_tier', 0.88],
  [-1392, 3692, 'palem', 0.88],
  [-1312, 3642, 'palem', 0.90],
  [-1288, 3606, 'tabebuya_yel', 0.86],
  [-1274, 3574, 'ketapang_tier', 0.88],
  [-1224, 3566, 'palem', 0.88],
  [-1348, 3542, 'ketapang_tier', 0.88],
  [-1368, 3560, 'tabebuya', 0.86],

  /* 5) Karet North / Wisma ANZ / East of Kali Krukut (-1250..-970, 3260..3400) */
  [-1218, 3336, 'ketapang_tier', 0.92],
  [-1198, 3366, 'tabebuya', 0.88],
  [-1236, 3386, 'ketapang_tier', 0.90],
  [-1162, 3334, 'palem', 0.88],
  [-1074, 3328, 'ketapang_tier', 0.90],
  [-1042, 3356, 'tabebuya_yel', 0.88],
  [-1016, 3386, 'palem', 0.90],
  [-986,  3492, 'ketapang_tier', 0.88],
  [-962,  3526, 'palem', 0.88],
]);
