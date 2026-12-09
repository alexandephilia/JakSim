/**
 * Pure-data Extra Curation & Spatial Composition Plan for the Wisma 46 · Kota BNI Superblock.
 * Zero Three.js or DOM imports so osm-buildings.js, trees-wind-bakes.js, and tests stay fast & pure.
 *
 * Verified 2026-12-09 against Google Maps Satellite (2026), May 2025 & Jan 2026 Street View,
 * Wikimedia Commons, and exact OSM footprints in public/data/jakpus.json.gz.
 */

/**
 * 8 verified unowned Kota BNI / South Border buildings & canopies (`own: true`, zero ID collisions
 * with DUKUH_ATAS_KOTA_BNI_CURATION or KARET_HOTELS_CURATION!).
 */
export const KOTA_BNI_EXTRA_CURATION = Object.freeze({
  w849992572: {
    n: 'Kanopi North Lobby Wisma 46',
    h: 5.5, st: 2, t: 'roof', own: true,
    note: 'Kanopi baja-kaca melengkung North Lobby Wisma 46 (sisi Starbucks) bertiang silinder perak, kabel tarik tension-rod, soffit lengkung & huruf 3D NORTH LOBBY.',
  },
  w849992575: {
    n: 'Kanopi Lobi Barat Grha BNI',
    h: 5.5, st: 2, t: 'roof', own: true,
    note: 'Kanopi drop-off baja-kaca Grha BNI di sisi jalan masuk utama dengan struktur kolom bebas badan jalan.',
  },
  w334982525: {
    n: "Masjid Jami' Al-I'tisham · Kota BNI",
    h: 12.0, st: 3, t: 'mosque', own: true,
    note: "Masjid Jami' Al-I'tisham putih klasik di sudut barat daya Kota BNI: kubah bawang putih utama di atas drum berventilasi, 2 kubah sudut kecil, menara persegi timur laut berkubah bawang, portiko busur runcing ber-mashrabiya putih & tangga masuk monumental.",
  },
  w482151213: {
    n: 'Paviliun Gerbang Utara Two Sudirman',
    h: 7.5, st: 2, t: 'commercial', own: true,
    note: 'Paviliun gerbang kantilever perunggu-gelap Two Sudirman di selatan Jl. Karet Pasar Baru Timur III bermonogram emas 3D TS.',
  },
  w494145168: {
    n: 'Kantor Proyek Two Sudirman Annex',
    h: 8.0, st: 2, t: 'office', own: true,
    note: 'Gedung kantor proyek dua lantai modular timur paviliun gerbang Two Sudirman.',
  },
  w494145166: {
    n: 'Kanopi Gerbang Selatan Kota BNI (Gate 4)',
    h: 4.8, st: 2, t: 'roof', own: true,
    note: 'Kanopi gerbang akses selatan Kota BNI (Wisma 46 Gate 4) lengkap dengan pos satpam & palang boom barrier.',
  },
  w494145164: {
    n: 'Kanopi Kantor Pemasaran Two Sudirman',
    h: 5.0, st: 2, t: 'roof', own: true,
    note: 'Kanopi pintu masuk kantilever gelap Kantor Pemasaran Two Sudirman.',
  },
  w497058050: {
    n: 'Kantor Pemasaran Two Sudirman',
    h: 8.5, st: 2, t: 'commercial', own: true,
    note: 'Galeri pemasaran & show unit 2 lantai Two Sudirman berfasad kaca arang-perunggu modern.',
  },
});

/**
 * Stage-0 tree clearing rectangles `[x0, x1, z0, z1]` across Kota BNI plazas, canopies,
 * Grha BNI twin-fountain forecourt, north parking aisles & Masjid Al-I'tisham courtyard.
 * Strictly respects Shangri-La boundary (`x >= -884`) except Masjid Al-I'tisham own parcel!
 */
export const KOTA_BNI_NO_TREE_RECTS = Object.freeze([
  [-866, -728, 2152, 2264], // Wisma 46 prow, North Canopy w849992572, SE Roundabout & drop-off
  [-736, -618, 2112, 2266], // Grha BNI East Twin-Fountain Forecourt, plaza & SE/NE parking lots
  [-878, -720, 2082, 2186], // Kota BNI Main North Surface Parking Lot (w367528478, uses curated aisle trees!)
  [-1004, -956, 2334, 2384], // Masjid Jami' Al-I'tisham courtyard & monumental entry stairs
]);

/**
 * Verified Spatial Plan constants for Kota BNI Superblock site architecture & props.
 */
export const KOTA_BNI_SITE_PLAN = Object.freeze({
  /* Hard western boundary keeping 0.0 m overlap with karet-hotels.js (Shangri-La maxX = -888) */
  shangriLaMinX: -884.0,

  /* Circular landscaped drop-off roundabout at Wisma 46 SE corner (strictly inside OSM w1314797975..80!) */
  roundabout: Object.freeze({ cx: -739.0, cz: 2237.0, r: 5.8 }),

  /* Grha BNI East Twin-Fountain Forecourt Plaza facing Jl. RM Margono / Sudirman (road-clear verified!) */
  grhaBniForecourt: Object.freeze({
    neFountain: Object.freeze([-664.5, 2164.0]),
    seFountain: Object.freeze([-675.0, 2227.5]),
    centralPlaza: Object.freeze({ cx: -645.5, cz: 2204.5, yaw: 0.22, w: 11.5, d: 18.0 }),
    flagpole: Object.freeze([-647.5, 2196.5]),
    monument: Object.freeze({ x: -644.5, z: 2184.0, nx: 0.97, nz: -0.22 }),
    bniTotem: Object.freeze({ x: -645.5, z: 2208.5, nx: 0.97, nz: -0.22 }),
    guardhouse: Object.freeze({ x: -629.0, z: 2145.0, yaw: 0.22 }),
    atmDriveThru: Object.freeze({ x: -628.0, z: 2257.5, yaw: 0.22 }),
  }),

  /* Wisma 46 freestanding diagonal white-marble/charcoal granite monolith & tenant totem */
  wisma46Monolith: Object.freeze({ x: -779.0, z: 2179.0, nx: 0.20, nz: -0.98 }),
  tenantTotem: Object.freeze({ x: -754.5, z: 2249.5, nx: 0.45, nz: 0.89 }),

  /* Real OSM `t=pa` parking polygons inside Kota BNI */
  parkingLotIds: Object.freeze(['w367528478', 'w367528482', 'w367528480', 'w367528479']),

  /* Real OSM internal parking aisle way IDs (+11.5° aligned!) */
  parkingAisleIds: Object.freeze([
    'w676475854', 'w367528485', 'w367528483', 'w367528487', 'w367528495',
    'w367528490', 'w974578460', 'w729003802', 'w367527394', 'w805557442',
    'w805557443', 'w805557444', 'w805557451',
  ]),

  /* North edge Parkir Motor Wisma 46 / Gate 7 shelter along w367528478 north hedge (road-clear +8.18..9.47 m!) */
  gate7MotorShelter: Object.freeze({ a: [-848.5, 2082.0], b: [-787.0, 2094.0] }),

  /* Curated Stage-1 trees with canonical INTEGER species IDs (3=palem, 11=ketapang_tier, 2=glodokan, 4=tabebuya)
     pushed with protMode = 3 so they survive KOTA_BNI_NO_TREE_RECTS cleanly! Zero banned wide species. */
  curatedTrees: Object.freeze([
    // Wisma 46 SE Roundabout & South Plaza Royal Palms
    [-739.0, 2237.0, 3, 1.02], [-736.2, 2234.6, 3, 0.94], [-741.8, 2239.2, 3, 0.94],
    [-764.0, 2253.5, 3, 0.98], [-784.0, 2253.5, 3, 0.96], [-804.0, 2253.0, 11, 0.94],
    [-834.0, 2250.5, 3, 0.96], [-854.0, 2246.5, 11, 0.92],
    // Wisma 46 North Lobby & Lawns flanking w849992572
    [-842.0, 2196.0, 3, 0.98], [-835.0, 2198.5, 3, 0.94], [-804.0, 2196.5, 3, 0.96],
    [-792.0, 2194.0, 11, 0.94], [-782.0, 2188.0, 3, 0.96],
    // Grha BNI East Forecourt Perimeter Royal Palms & Ketapang
    [-643.5, 2166.0, 3, 1.02], [-641.5, 2178.0, 3, 0.98], [-642.0, 2212.0, 3, 0.98],
    [-644.0, 2228.0, 3, 1.00], [-668.0, 2152.0, 11, 0.94], [-686.0, 2236.0, 11, 0.94],
    [-636.0, 2156.0, 3, 0.98], [-635.5, 2192.0, 3, 0.96], [-636.0, 2238.0, 3, 0.98],
    [-656.0, 2148.0, 11, 0.92], [-658.0, 2242.0, 11, 0.94], [-674.0, 2244.0, 3, 0.96],
    // Kota BNI South & Inter-Tower Landscaped Buffer Palms
    [-718.0, 2246.0, 3, 0.96], [-726.0, 2254.0, 11, 0.92], [-746.0, 2255.0, 3, 0.96],
    [-720.0, 2152.0, 3, 0.96], [-736.0, 2154.0, 11, 0.92], [-758.0, 2158.0, 3, 0.96],
    // Kota BNI North Parking Tree-Lined Median Shade Trees (strictly verified against roadIdx at build time!)
    [-852.0, 2112.0, 11, 0.92], [-830.0, 2116.5, 3, 0.95], [-795.0, 2124.0, 11, 0.92],
    [-762.0, 2131.0, 3, 0.95], [-740.0, 2135.5, 11, 0.92], [-854.0, 2144.0, 11, 0.90],
    [-832.0, 2148.5, 3, 0.94], [-800.0, 2155.0, 11, 0.90],
    // Masjid Al-I'tisham Perimeter Palms
    [-957.5, 2348.0, 3, 0.94], [-970.5, 2381.0, 3, 0.94], [-992.5, 2336.5, 11, 0.90],
  ]),
});
