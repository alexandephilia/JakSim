/**
 * Pure-data spatial plan, Stage-0 tree suppression rects, night LMAP streetlight pools,
 * sibling SUGBK exclusion ellipse, Pintu 1-12 perimeter gates, and wayfinding totem anchors
 * for the full Gelora Bung Karno (GBK) Precinct (`gbk-precinct-detail.js`).
 *
 * Zero Three.js or DOM imports so Stage-0 (`trees-wind-bakes.js`) and Node unit tests stay fast and pure.
 */

/**
 * Active sibling lane exclusion ellipse for Stadion Utama GBK (`r9474954` in `sugbk-plan.js` / `senayan-gbk-dpr.js`).
 * Every vertex emitted by `gbk-precinct-detail.js` must stay strictly outside this ellipse (`>= 0.98`).
 */
export const SUGBK_SIBLING_EXCLUSION = Object.freeze({
  cx: -2757.3,
  cz: 3865.5,
  rx: 160.0,
  rz: 191.0,
});

export function isOutsideSugbkSibling(x, z, pad = 0) {
  const rx = SUGBK_SIBLING_EXCLUSION.rx + pad;
  const rz = SUGBK_SIBLING_EXCLUSION.rz + pad;
  const dx = (x - SUGBK_SIBLING_EXCLUSION.cx) / rx;
  const dz = (z - SUGBK_SIBLING_EXCLUSION.cz) / rz;
  return (dx * dx + dz * dz) >= 1.0;
}

/**
 * Stage-0 tree exclusion rectangles `[x0, x1, z0, z1]` clearing random Stage-0 trees inside
 * curated GBK pavilions, ceremonial plazas, sports fields, and perimeter gate aprons while
 * preserving Hutan Kota, Taman Kota, Kridaloka woods, and Parkir Timur shade rows.
 */
export const GBK_PRECINCT_NO_TREE_RECTS = Object.freeze([
  // 1) Plaza Tenggara: On Your Right (w755282387), Locker Plaza Tenggara (w755282386) & Asian Games Cauldron court
  [-2624, -2542, 3972, 4072],
  // 2) Plaza Timur ceremonial axis (full x=-2568..-2362) & Stadion Akuatik West pavilions (w403720931, w403722793, w755282385)
  [-2568, -2362, 3844, 3894],
  [-2524, -2490, 3598, 3740],
  // 3) Lapangan Panahan archery field (w29026803) & southern gallery (w754516399)
  [-2892, -2776, 3384, 3524],
  // 4) Lapangan Basket A-D (w403720900..w755282361) & Pintu 10 canopy/gatehouse (w1475004334, w403720933)
  [-2732, -2622, 3318, 3386],
  // 5) Lapangan Sepak Bola A (w403720906) & PaxelBox C060/C061 pavilions (w403720957, w403720943)
  [-2728, -2650, 3394, 3506],
  [-2654, -2636, 3416, 3466],
  [-2569, -2550, 3420, 3467],
  // 6) Lapangan Hoki clubhouse & Musholla Utara (w554816259, w1487319442)
  [-2604, -2544, 3344, 3378],
  // 7) Plaza Barat Food Court (w403720944), Pergola (w754512459) & Outdoor Tennis Courts (w1487319432/33)
  [-2958, -2904, 3936, 4042],
  // 8) Plaza Selatan twin pavilions (w403720951, w403720934), Octagonal Pavilion (w755282390) & Toko Kopi Tuku City Park
  [-2806, -2776, 4052, 4076],
  [-2856, -2832, 4148, 4172],
  [-2780, -2750, 4202, 4228],
  // 9) Langit Senayan (w754513775, w493628799), Kios Loker Padu (w493628797) & PLN SN 94 (w496025649)
  [-2358, -2324, 4276, 4308],
  [-2270, -2252, 4186, 4204],
  [-2208, -2186, 4158, 4178],
  // 10) Key perimeter gate arrival plazas (Pintu 5, Pintu 6, Pintu 7, Pintu 1)
  [-2660, -2624, 4382, 4416],
  [-2358, -2316, 4404, 4444],
  [-2098, -2060, 4228, 4264],
  [-3174, -3138, 4106, 4138],
  // 11) Stadion Madya oval track/infield, Lapangan Latihan (w1561538022), Tennis Outdoor/Indoor, Baseball & Plaza Barat medallion
  [-3175, -3022, 3592, 3832],
  [-3006, -2936, 3682, 3794],
  [-3136, -2952, 3902, 3988],
  [-3145, -2960, 4002, 4148],
  [-3055, -2925, 3845, 3905],
  // 12) Tight circular plaza & fountain basins inside Taman Kota GBK (preserves 99% of surrounding urban forest!)
  [-2649, -2612, 4286, 4323], // South Circular Fountain Plaza (w1054148528)
  [-2693, -2657, 4158, 4195], // North Circular Runner Plaza (w1054148530)
  [-2500, -2446, 4217, 4271], // Plaza Selatan Amphitheater & Trembesi Reflecting Pond (w403720919)
]);

/**
 * Warm night LMAP streetlight pools `[x, z, radius]` lighting every GBK plaza, F&B pavilion,
 * sports facility, Parkir Timur aisle, and all 12 perimeter gates (`Pintu 1`–`Pintu 12`).
 */
export const GBK_PRECINCT_NIGHT_LAMPS = Object.freeze([
  // Plaza Tenggara: On Your Right, Locker Plaza Tenggara & Asian Games Cauldron
  [-2604, 3992, 34], [-2588, 4012, 34], [-2567, 4011, 30], [-2562, 4056, 36],
  [-2540, 3972, 26], [-2628, 4025, 28], [-2596, 4065, 28], [-2528, 4035, 26],
  // Plaza Timur ceremonial axis & Stadion Akuatik West pavilions + Kridaloka
  [-2552, 3868, 34], [-2512, 3868, 34], [-2472, 3868, 34], [-2430, 3868, 32],
  [-2388, 3868, 30], [-2507, 3720, 30], [-2510, 3669, 30], [-2503, 3609, 28],
  [-2455, 3896, 26], [-2445, 3780, 28], [-2390, 3665, 28], [-2370, 3570, 30],
  // Parkir Timur Senayan (w403720910 North & w403720911 South) & Shelter (w1314070488)
  [-2298, 3688, 28], [-2235, 3620, 34], [-2165, 3620, 34], [-2235, 3710, 34],
  [-2165, 3710, 34], [-2235, 3800, 34], [-2165, 3800, 34], [-2235, 3945, 34],
  [-2165, 3945, 34], [-2235, 4040, 34], [-2165, 4040, 34], [-2235, 4120, 32],
  // Plaza Utara, Lapangan Panahan, Basket A-D, Sepak Bola A, PaxelBox C060/C061 & Hoki
  [-2844, 3514, 38], [-2868, 3455, 34], [-2800, 3455, 34], [-2757, 3530, 34],
  [-2715, 3362, 28], [-2678, 3361, 30], [-2640, 3360, 28], [-2689, 3450, 38],
  [-2645, 3440, 30], [-2559, 3443, 30], [-2593, 3355, 28], [-2556, 3364, 30],
  [-2679, 3334, 36], [-2715, 3330, 28],
  // Plaza Barat: Food Court, Pergola, Outdoor Tennis Courts & Stadion Madya approach
  [-2945, 3963, 34], [-2927, 4000, 32], [-2926, 4024, 30], [-2975, 3975, 28],
  [-3098, 3945, 34], [-3042, 3920, 28], [-3042, 3985, 28],
  // Plaza Selatan, Masjid Al-Bina pavilions & Toko Kopi Tuku City Park
  [-2790, 4064, 32], [-2845, 4161, 32], [-2765, 4215, 30], [-2730, 4125, 28],
  [-2685, 4245, 28], [-2620, 4295, 28],
  // Hutan Kota adjacent: Langit Senayan, Kios Loker Padu, PLN SN 94 & walks
  [-2342, 4291, 34], [-2261, 4195, 28], [-2197, 4168, 26], [-2295, 4235, 30],
  [-2230, 4290, 30], [-2395, 4200, 30],
  // All 12 GBK Perimeter Entrance Gates (Pintu 1-12)
  [-3156, 4122, 34], [-3018, 4206, 30], [-2874, 4245, 30], [-2751, 4312, 30],
  [-2642, 4398, 38], [-2337, 4424, 40], [-2078, 4246, 38], [-2116, 3541, 32],
  [-2359, 3322, 32], [-2679, 3328, 36], [-3091, 3352, 34], [-3228, 3527, 34],
  // West & SW GBK: Stadion Madya, Lapangan Latihan, Tennis Outdoor/Indoor, Plaza Barat, Baseball, Masjid Al-Bina & Jl. Asia Afrika
  [-3098, 3710, 46], [-3098, 3640, 36], [-3098, 3780, 36], [-2971, 3738, 38],
  [-3098, 3945, 40], [-2995, 3942, 42], [-2980, 3872, 38], [-3042, 3872, 34],
  [-3055, 4082, 42], [-3118, 4055, 34], [-2940, 4125, 34], [-2885, 4155, 34],
  [-2824, 4180, 40], [-2800, 4344, 34], [-2538, 4302, 36], [-2568, 4383, 30],
  [-2394, 4198, 36], [-2324, 3666, 34], [-3215, 3640, 30], [-3215, 3800, 30],
  [-3215, 3960, 30], [-3215, 4060, 30],
  // Taman Kota GBK (`w403720826`) 3 Circular Plazas, Trembesi Pond Boardwalk, Jogging Paths & Green Belt (`w403720887`)
  [-2630, 4304, 40], [-2675, 4176, 38], [-2473, 4244, 44], [-2616, 4212, 32],
  [-2692, 4236, 32], [-2565, 4266, 32], [-2582, 4356, 36], [-2660, 4340, 32],
  [-2708, 4322, 34], [-2646, 4390, 34], [-2596, 4454, 34], [-2525, 4382, 38],
]);

/**
 * All 12 verified GBK perimeter entrance gates (`Pintu 1` through `Pintu 12`) anchored to
 * OSM perimeter road-junction coordinates and inward entry yaw (`rad`).
 * `kind`: 'portal_classic' (Pintu 1), 'blade_major' (Pintu 5, 7), 'granite_towers' (Pintu 6),
 *         'monument_canopy' (Pintu 10 — paired with w1475004334), 'blade_std' (Pintu 2,3,4,8,9,11,12).
 */
export const GBK_GATES = Object.freeze([
  { num: 1,  label: 'PINTU 1',  cx: -3156.0, cz: 4122.0, yaw: -1.58, kind: 'portal_classic', road: 'Jl. Pintu Satu Senayan' },
  { num: 2,  label: 'PINTU 2',  cx: -3018.0, cz: 4206.0, yaw: -1.52, kind: 'blade_std',      road: 'Jl. Pintu Satu Senayan' },
  { num: 3,  label: 'PINTU 3',  cx: -2874.0, cz: 4245.0, yaw: -1.35, kind: 'blade_std',      road: 'Jl. Pintu Satu Senayan' },
  { num: 4,  label: 'PINTU 4',  cx: -2751.0, cz: 4312.0, yaw: -1.55, kind: 'blade_std',      road: 'Jl. Pintu Satu Senayan' },
  { num: 5,  label: 'PINTU 5',  cx: -2642.0, cz: 4398.0, yaw: -0.78, kind: 'blade_major',    road: 'Jl. Pintu Satu Senayan' },
  { num: 6,  label: 'PINTU 6',  cx: -2337.0, cz: 4424.0, yaw: -2.25, kind: 'granite_towers', road: 'Jl. Jenderal Sudirman' },
  { num: 7,  label: 'PINTU 7',  cx: -2078.0, cz: 4246.0, yaw: -2.20, kind: 'blade_major',    road: 'Jl. Jenderal Sudirman' },
  { num: 8,  label: 'PINTU 8',  cx: -2116.0, cz: 3541.0, yaw:  3.12, kind: 'blade_std',      road: 'Jl. Gatot Subroto / Parkir Timur' },
  { num: 9,  label: 'PINTU 9',  cx: -2359.0, cz: 3322.0, yaw:  1.42, kind: 'blade_std',      road: 'Jl. Gerbang Pemuda' },
  { num: 10, label: 'PINTU 10', cx: -2679.0, cz: 3324.0, yaw:  1.56, kind: 'monument_canopy', road: 'Jl. Gerbang Pemuda' },
  { num: 11, label: 'PINTU 11', cx: -3091.0, cz: 3352.0, yaw:  1.38, kind: 'blade_std',      road: 'Jl. Gerbang Pemuda' },
  { num: 12, label: 'PINTU 12', cx: -3228.0, cz: 3527.0, yaw:  0.05, kind: 'blade_std',      road: 'Jl. Asia Afrika' },
]);

/**
 * 14 standardized bilingual red-and-silver GBK wayfinding map totems positioned at major
 * internal plaza intersections (all strictly outside SUGBK sibling ellipse).
 */
export const GBK_WAYFINDING_TOTEMS = Object.freeze([
  { id: 't_tenggara_nw', x: -2616.0, z: 3972.0, yaw: -2.14, zone: 'PLAZA TENGGARA' },
  { id: 't_tenggara_se', x: -2548.0, z: 4038.0, yaw: -0.54, zone: 'PLAZA TENGGARA' },
  { id: 't_timur_w',     x: -2555.0, z: 3854.0, yaw:  1.57, zone: 'PLAZA TIMUR' },
  { id: 't_timur_e',     x: -2448.0, z: 3854.0, yaw:  1.57, zone: 'STADION AKUATIK' },
  { id: 't_kridaloka',   x: -2485.0, z: 3695.0, yaw:  0.00, zone: 'TAMAN KRIDALOKA' },
  { id: 't_parkir_tim',  x: -2284.0, z: 3720.0, yaw:  3.14, zone: 'PARKIR TIMUR' },
  { id: 't_utara_c',     x: -2757.0, z: 3538.0, yaw: -1.57, zone: 'PLAZA UTARA' },
  { id: 't_panahan',     x: -2805.0, z: 3505.0, yaw:  1.57, zone: 'LAPANGAN PANAHAN' },
  { id: 't_abc',         x: -2645.0, z: 3495.0, yaw:  1.57, zone: 'LAPANGAN ABC' },
  { id: 't_hoki',        x: -2565.0, z: 3388.0, yaw:  0.00, zone: 'LAPANGAN HOKI' },
  { id: 't_barat_fc',    x: -2928.0, z: 3960.0, yaw:  0.00, zone: 'PLAZA BARAT' },
  { id: 't_barat_ten',   x: -3036.0, z: 3938.0, yaw:  1.57, zone: 'TENNIS INDOOR' },
  { id: 't_selatan',     x: -2789.0, z: 4082.0, yaw: -1.57, zone: 'PLAZA SELATAN' },
  { id: 't_hutankota',   x: -2315.0, z: 4278.0, yaw: -0.75, zone: 'HUTAN KOTA GBK' },
]);

/**
 * 3 sculptural vibrant-red & white 3D GBK ground brand monoliths at key plaza axes.
 */
export const GBK_BRAND_MONOLITHS = Object.freeze([
  { id: 'm_tenggara', x: -2582.0, z: 4042.0, yaw: -0.56 },
  { id: 'm_timur',    x: -2492.0, z: 3868.0, yaw:  1.57 },
  { id: 'm_utara',    x: -2757.0, z: 3528.0, yaw:  0.00 },
]);
