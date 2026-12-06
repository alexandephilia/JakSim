/**
 * Regional Asset Intelligence & Procedural Architecture Grammar:
 * Jl. Kyai Tapa Corridor, Grogol Petamburan, Jakarta Barat (1,368m, X = -4450..-2960, Z = -1985..-1680).
 *
 * Grounded in empirical OSM (`jakpus.json.gz`), live Overpass POIs, Esri z18 satellite overlays,
 * and Wikimedia street-level photography (`kt_wm_1/2`, `roxysq_wm_1`, `sw_wm_1`, `grogol_wm_1`).
 *
 * Designed as a pluggable Regional Grammar module: hooks into JakSim's existing 6-layer
 * `osm-buildings.js` -> `place-emitter.js` -> `jakarta-retail-kits.js` -> `parcel-composer.js`
 * pipeline with ZERO system duplication and strict slab/road/building collision safety.
 */

export const KYAI_TAPA_BOUNDS = {
  x0: -4450,
  x1: -2960,
  z0: -1985,
  z1: -1680,
};

/** Exact Jl. Kyai Tapa corridor centerline Z approximation along X = -4395..-3028 (VERIFIED OSM). */
export function kyaiTapaRoadZ(x) {
  const t = Math.max(0, Math.min(1, (x + 4395) / 1367));
  return -1852 - t * 94; // -1852 at Simpang Grogol -> -1946 at Roxy Square / KBB
}

/**
 * Resolve urban-morphology subzone along Jl. Kyai Tapa (KT-1..KT-5) or null outside corridor.
 * Segmentation follows real morphological transitions, not arbitrary distance slices.
 */
export function getKyaiTapaSubzone(x, z) {
  if (x < KYAI_TAPA_BOUNDS.x0 || x > KYAI_TAPA_BOUNDS.x1 || z < KYAI_TAPA_BOUNDS.z0 || z > KYAI_TAPA_BOUNDS.z1) {
    return null;
  }
  const rz = kyaiTapaRoadZ(x);
  if (Math.abs(z - rz) > 168) return null;
  if (x < -4020) return 'KT-1'; // Simpang Grogol Transit Gateway & Kampus A Trisakti
  if (x < -3740) return 'KT-2'; // Terminal Grogol, Aston Kartika, Bank Mandiri & Dr. Susilo/Semeru Kos
  if (x < -3470) return 'KT-3'; // Mid-Corridor Boulevard (Dr. Susilo F&B/Print vs Corporate/Plaza Toyota + Kampung Tawakal)
  if (x < -3210) return 'KT-4'; // SPBU Shell Kyai Tapa-1, FK Trisakti, RS Sumber Waras & North Service Ruko
  return 'KT-5';                // Roxy Square Commercial Trade Hub, Gadai Strip & KBB Gateway
}

/** Deterministic FNV-1a 32-bit hash -> [0, 1) for reproducible subzone/bay variation. */
export function ktHash(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return (h >>> 0) / 4294967296;
}

/**
 * VERIFIED Overpass POI & Real-World Tenant Pinning by exact OSM building ID.
 * Hydrates untagged OSM footprints so verified Kyai Tapa businesses win over random pools.
 */
export const KT_VERIFIED_BUILDINGS = {
  // KT-1 / KT-2 North Dr. Susilo III & Terminal Grogol backing strip
  w521138369: { n: 'Laundry Day · Dr. Susilo', t: 'commercial', st: 7, h: 7.5, brandHint: 'laundry', ktKit: 'student_kos_shophouse' },
  w521138343: { n: 'Steak Mpok Judes · Food Court', t: 'commercial', st: 7, h: 10.5, brandHint: 'sabang_padang', ktKit: 'kyai_tapa_90s_ruko' },
  w521138394: { n: 'Fotoku · Digital Print', t: 'commercial', st: 7, h: 7.4, brandHint: 'fotocopy', ktKit: 'student_kos_shophouse' },
  w521138355: { n: 'Ruko Terminal Grogol Barat', t: 'commercial', st: 7, h: 7.6, ktKit: 'kyai_tapa_90s_ruko' },
  w521138340: { n: 'Ruko Terminal Grogol Tengah', t: 'commercial', st: 7, h: 7.8, ktKit: 'kyai_tapa_90s_ruko' },
  w521138371: { n: 'Ruko Terminal Grogol Timur', t: 'commercial', st: 7, h: 7.5, ktKit: 'kyai_tapa_90s_ruko' },
  w521151291: { n: 'FamilyMart Dr. Susilo Grogol', t: 'commercial', st: 7, h: 7.6, brandHint: 'familymart', ktKit: 'kyai_tapa_90s_ruko' },
  w521151387: { n: 'Ruko Dr. Susilo Raya', t: 'commercial', st: 7, h: 10.8, ktKit: 'kyai_tapa_90s_ruko' },
  w521151343: { n: 'Ruko Agen & Kuliner Susilo', t: 'commercial', st: 7, h: 7.4, ktKit: 'student_kos_shophouse' },
  w521151385: { n: 'Skynet · Ruko Dr. Susilo', t: 'commercial', st: 7, h: 10.8, ktKit: 'kyai_tapa_90s_ruko' },

  // KT-2 South Arterial & Semeru/Tawakal Student Economy
  w521151339: { n: 'Ruko Niaga Kyai Tapa Barat', t: 'commercial', st: 7, h: 14.0, ktKit: 'kyai_tapa_90s_ruko' },
  w521151325: { n: 'Ruko Komersial TSM Kyai Tapa', t: 'commercial', st: 7, h: 14.0, ktKit: 'kyai_tapa_90s_ruko' },
  w521151304: { n: 'Alfamart Semeru Tawakal', t: 'commercial', st: 7, h: 7.2, brandHint: 'alfamart', ktKit: 'student_kos_shophouse' },
  w521151378: { n: 'Rama Laundry · Kos Mahasiswa', t: 'commercial', st: 7, h: 7.4, brandHint: 'laundry', ktKit: 'student_kos_shophouse' },
  w521151345: { n: 'JNE Express Tawakal', t: 'commercial', st: 7, h: 7.2, brandHint: 'jne', ktKit: 'student_kos_shophouse' },
  w522018528: { n: 'Vika Laundry · Semeru', t: 'commercial', st: 7, h: 7.0, brandHint: 'laundry', ktKit: 'student_kos_shophouse' },

  // KT-3 North Dr. Susilo Student F&B & Print Strip
  w521151342: { n: 'Ruko Kos & Kopi Dr. Susilo', t: 'commercial', st: 7, h: 7.8, ktKit: 'student_kos_shophouse' },
  w521151292: { n: 'Ruko Dr. Susilo Tengah', t: 'commercial', st: 7, h: 10.6, ktKit: 'kyai_tapa_90s_ruko' },
  w521151386: { n: 'Warunk UPNormal Grogol', t: 'commercial', st: 7, h: 10.6, brandHint: 'upnormal', ktKit: 'kyai_tapa_90s_ruko' },
  w521151377: { n: 'O Good Coffee · Dr. Susilo', t: 'commercial', st: 7, h: 10.5, brandHint: 'kopi_mahasiswa', ktKit: 'student_kos_shophouse' },
  w521151299: { n: 'Digital Dimensi Copyshop', t: 'commercial', st: 7, h: 10.5, brandHint: 'fotocopy', ktKit: 'student_kos_shophouse' },
  w521159948: { n: 'Ruko Kuliner & Print Susilo', t: 'commercial', st: 7, h: 10.6, ktKit: 'kyai_tapa_90s_ruko' },
  w521159957: { n: 'Waroeng Makan Dr. Susilo', t: 'commercial', st: 7, h: 7.4, brandHint: 'warteg', ktKit: 'student_kos_shophouse' },

  // KT-3 South Kampung Tawakal Interior Convenience & Laundry
  w521159974: { n: 'Alfamart Tawakal Raya', t: 'commercial', st: 7, h: 7.2, brandHint: 'alfamart', ktKit: 'student_kos_shophouse' },
  w521151381: { n: 'Londre Laundry · Tawakal', t: 'commercial', st: 7, h: 7.0, brandHint: 'laundry', ktKit: 'student_kos_shophouse' },

  // KT-4 South Shell Select, FK Trisakti / LEUmart & RS Sumber Waras Medical Cluster
  w1319706059: { n: 'Shell Select Kyai Tapa', t: 'commercial', st: 0, h: 4.8, brandHint: 'shell_select', ktKit: 'shell_select_store' },
  w521159853: { n: 'Apotek Medika Usakti · Klinik', t: 'pharmacy', st: 7, h: 14.0, brandHint: 'apotek_medika', ktKit: 'kyai_tapa_90s_ruko' },
  w784662619: { n: 'LEUmart · Minimarket FK Trisakti', t: 'commercial', st: 7, h: 7.0, brandHint: 'leumart', ktKit: 'student_kos_shophouse' },

  // KT-4 North Service Ruko Strip (frontage-slice along Z >= -1984)
  w521159867: { n: 'Pos Indonesia · Rawa Bahagia', t: 'commercial', st: 7, h: 7.2, brandHint: 'pos_indonesia', ktKit: 'kyai_tapa_90s_ruko' },
  w521159950: { n: 'Rental Mobil & Jasa Kyai Tapa', t: 'commercial', st: 7, h: 7.6, brandHint: 'bengkel', ktKit: 'kyai_tapa_90s_ruko' },
  w521159862: { n: 'Ruko Niaga Rawa Bahagia', t: 'commercial', st: 7, h: 10.8, ktKit: 'kyai_tapa_90s_ruko' },
  w521159958: { n: 'Ruko Apotek & Jasa Kyai Tapa', t: 'commercial', st: 7, h: 10.6, brandHint: 'apotek_k24', ktKit: 'kyai_tapa_90s_ruko' },
  w504663039: { n: 'TB Bahagia · Toko Material', t: 'commercial', st: 7, h: 7.4, brandHint: 'toko_bangunan', ktKit: 'kyai_tapa_90s_ruko' },

  // KT-5 North Trade / Pawnshop / Clinic Strip & South Indomaret Tomang Utara
  w504667850: { n: 'Klinik Gigi drg. Sutoyo', t: 'clinic', st: 7, h: 7.2, brandHint: 'klinik', ktKit: 'kyai_tapa_90s_ruko' },
  w504667877: { n: 'Apotek Sehat Sejahtera', t: 'pharmacy', st: 7, h: 7.2, brandHint: 'apotek_medika', ktKit: 'kyai_tapa_90s_ruko' },
  w504662997: { n: 'Ruko Jasa & Klinik Roxy', t: 'commercial', st: 7, h: 7.4, ktKit: 'kyai_tapa_90s_ruko' },
  w504663012: { n: 'Pusat Gadai · Pegadaian Kyai Tapa', t: 'commercial', st: 7, h: 11.2, brandHint: 'gadai', ktKit: 'kyai_tapa_90s_ruko' },
  w504662952: { n: 'Ruko Niaga Elektronik Roxy Barat', t: 'commercial', st: 7, h: 11.0, brandHint: 'gadai', ktKit: 'kyai_tapa_90s_ruko' },
  w504663058: { n: 'Ruko Perdagangan Kyai Tapa Timur', t: 'commercial', st: 7, h: 11.4, ktKit: 'kyai_tapa_90s_ruko' },
  w504662916: { n: 'Ruko KBB Gateway · Apotek & Bank', t: 'commercial', st: 7, h: 11.2, brandHint: 'bri', ktKit: 'kyai_tapa_90s_ruko' },
  w504662936: { n: 'Indomaret Tomang Utara Roxy', t: 'commercial', st: 7, h: 7.4, brandHint: 'indomaret', ktKit: 'kyai_tapa_90s_ruko' },
};

/**
 * Satellite-verified missing building footprints along Jl. Kyai Tapa (Esri z18 + Overpass gap closure).
 * Replaces the 13 fake crude `rukoSlots` previously hacked into `taman-anggrek-trisakti.js`.
 * Every entry is strictly verified inside Z >= -1983.5 and validated at runtime against road/building grids!
 *
 * Format: { id, cx, cz, w, d, ang, h, st, t, c, rf, n, subzone, ktKit, brandHint }
 */
export const KT_SATELLITE_INFILL = [
  // VERIFIED Plaza Toyota Kyai Tapa No. 263 (Sales, Service, Parts) tucked cleanly between BNI 46 (-3492.5) and HKBP Petojo (-3477.5)!
  {
    id: 'syn_kt_plaza_toyota', cx: -3485.0, cz: -1847.0, w: 10.6, d: 28.0, ang: -0.068,
    h: 9.2, st: 0, t: 'commercial', c: '#d8dce0', rf: 0,
    n: 'Plaza Toyota Kyai Tapa · Sales Service Parts', subzone: 'KT-3',
    ktKit: 'automotive_showroom', brandHint: 'plaza_toyota',
  },

  // KT-3 North Dr. Susilo continuous student ruko infill (exact satellite gaps between OSM polygons, safely Z >= -1982!)
  {
    id: 'syn_kt_susilo_w1', cx: -3659.0, cz: -1967.0, w: 16.5, d: 12.5, ang: -0.068,
    h: 10.6, st: 7, t: 'commercial', c: '#dfd4c2', rf: 0,
    n: 'Ruko Kuliner Mahasiswa Dr. Susilo', subzone: 'KT-3',
    ktKit: 'student_kos_shophouse', brandHint: 'kopi_mahasiswa',
  },
  {
    id: 'syn_kt_susilo_w2', cx: -3641.5, cz: -1968.0, w: 15.5, d: 12.2, ang: -0.068,
    h: 10.8, st: 7, t: 'commercial', c: '#d6cfc2', rf: 0,
    n: 'O Good Coffee & Ruko Susilo', subzone: 'KT-3',
    ktKit: 'kyai_tapa_90s_ruko', brandHint: 'upnormal',
  },
  {
    id: 'syn_kt_susilo_m1', cx: -3583.0, cz: -1970.0, w: 18.0, d: 12.0, ang: -0.068,
    h: 11.0, st: 7, t: 'commercial', c: '#dcd4c6', rf: 0,
    n: 'Digital Print & Ruko Dr. Susilo', subzone: 'KT-3',
    ktKit: 'kyai_tapa_90s_ruko', brandHint: 'fotocopy',
  },
  {
    id: 'syn_kt_susilo_e1', cx: -3540.5, cz: -1971.5, w: 15.5, d: 11.5, ang: -0.068,
    h: 10.4, st: 7, t: 'commercial', c: '#e0d6c4', rf: 0,
    n: 'Ruko Kuliner & Laundry Susilo', subzone: 'KT-3',
    ktKit: 'student_kos_shophouse', brandHint: 'laundry',
  },
  {
    id: 'syn_kt_susilo_e2', cx: -3508.0, cz: -1972.5, w: 18.5, d: 11.5, ang: -0.068,
    h: 11.2, st: 7, t: 'commercial', c: '#d8d2c8', rf: 0,
    n: 'Food & Music · Ruko Kyai Tapa Utara', subzone: 'KT-3',
    ktKit: 'kyai_tapa_90s_ruko', brandHint: 'sabang_padang',
  },
  {
    id: 'syn_kt_susilo_e3', cx: -3484.5, cz: -1973.5, w: 18.0, d: 11.2, ang: -0.068,
    h: 10.8, st: 7, t: 'commercial', c: '#ded3bf', rf: 0,
    n: 'Surya Copyshop · Ruko Kyai Tapa', subzone: 'KT-3',
    ktKit: 'student_kos_shophouse', brandHint: 'fotocopy',
  },

  // KT-4 North Rawa Bahagia frontage-slice ruko row (strictly Z >= -1982.5, facing South onto Jl. Kyai Tapa!)
  {
    id: 'syn_kt_rawabahagia_1', cx: -3457.0, cz: -1974.5, w: 19.0, d: 10.8, ang: -0.068,
    h: 11.2, st: 7, t: 'commercial', c: '#d9d3c9', rf: 0,
    n: 'Ruko Servis & Apotek Kyai Tapa Utara', subzone: 'KT-4',
    ktKit: 'kyai_tapa_90s_ruko', brandHint: 'apotek_k24',
  },
  {
    id: 'syn_kt_rawabahagia_2', cx: -3434.0, cz: -1975.0, w: 18.5, d: 10.5, ang: -0.068,
    h: 10.6, st: 7, t: 'commercial', c: '#dad0be', rf: 0,
    n: 'Ruko Niaga Seberang Shell Kyai Tapa', subzone: 'KT-4',
    ktKit: 'kyai_tapa_90s_ruko', brandHint: 'indomaret',
  },
  {
    id: 'syn_kt_rawabahagia_3', cx: -3406.0, cz: -1975.5, w: 18.0, d: 10.2, ang: -0.068,
    h: 10.8, st: 7, t: 'commercial', c: '#d4d8dc', rf: 0,
    n: 'Pos Indonesia & ATM · Rawa Bahagia', subzone: 'KT-4',
    ktKit: 'kyai_tapa_90s_ruko', brandHint: 'pos_indonesia',
  },
  {
    id: 'syn_kt_rawabahagia_4', cx: -3382.0, cz: -1975.5, w: 17.5, d: 10.2, ang: -0.068,
    h: 10.4, st: 7, t: 'commercial', c: '#dfd4c0', rf: 0,
    n: 'Ruko Rawa Bahagia Barat', subzone: 'KT-4',
    ktKit: 'kyai_tapa_90s_ruko', brandHint: 'alfamart',
  },
  {
    id: 'syn_kt_rawabahagia_5', cx: -3266.0, cz: -1975.5, w: 14.5, d: 9.8, ang: -0.068,
    h: 10.6, st: 7, t: 'commercial', c: '#d7cfc4', rf: 0,
    n: 'Ruko Klinik & Jasa Kyai Tapa', subzone: 'KT-4',
    ktKit: 'kyai_tapa_90s_ruko', brandHint: 'klinik',
  },
  {
    id: 'syn_kt_rawabahagia_6', cx: -3204.0, cz: -1975.0, w: 18.0, d: 10.0, ang: -0.068,
    h: 11.0, st: 7, t: 'commercial', c: '#dbd2c2', rf: 0,
    n: 'Ruko Perdagangan Seberang Sumber Waras', subzone: 'KT-5',
    ktKit: 'kyai_tapa_90s_ruko', brandHint: 'gadai',
  },

  // KT-3 South Arterial Commercial Ruko Row between PLN (-3693) and Apartemen Gloria (-3590)
  {
    id: 'syn_kt_south_mid_1', cx: -3674.0, cz: -1854.0, w: 18.0, d: 14.5, ang: -0.068,
    h: 13.8, st: 7, t: 'commercial', c: '#ded5c5', rf: 0,
    n: 'Ruko Arteri Kyai Tapa · Bank & Kopi', subzone: 'KT-3',
    ktKit: 'kyai_tapa_90s_ruko', brandHint: 'bca',
  },
  {
    id: 'syn_kt_south_mid_2', cx: -3651.0, cz: -1856.0, w: 18.5, d: 14.5, ang: -0.068,
    h: 14.2, st: 7, t: 'commercial', c: '#d5d9dc', rf: 0,
    n: 'Ruko Arteri Kyai Tapa · Minimarket & Print', subzone: 'KT-3',
    ktKit: 'kyai_tapa_90s_ruko', brandHint: 'indomaret',
  },
  {
    id: 'syn_kt_south_mid_3', cx: -3624.0, cz: -1858.0, w: 19.0, d: 14.5, ang: -0.068,
    h: 13.6, st: 7, t: 'commercial', c: '#e0d3be', rf: 0,
    n: 'Ruko Arteri Kyai Tapa · Kuliner & Apotek', subzone: 'KT-3',
    ktKit: 'kyai_tapa_90s_ruko', brandHint: 'apotek_k24',
  },
];

/**
 * Per-subzone Regional Architectural & Environmental Detailing Profiles.
 * Governs brand distribution, facade archetype weights, forecourt surfaces, curb styles,
 * and contextual prop density across KT-1..KT-5.
 */
export const KT_SUBZONE_PROFILES = {
  'KT-1': {
    name: 'Simpang Grogol & Kampus A Trisakti',
    brandRate: 0.52,
    rukoWeights: { kyai_tapa_90s_ruko: 0.45, student_kos_shophouse: 0.42, ruko_90s: 0.13 },
    // Weighted brand IDs in 4x10 JKT_BRANDS atlas
    brandPool: [
      [25, 0.18], // Laundry Kiloan
      [30, 0.16], // Fotocopy & Print
      [13, 0.14], // Warteg
      [0, 0.12],  // Indomaret
      [2, 0.12],  // Alfamart
      [36, 0.10], // Warunk UPNormal / Kopi Mahasiswa
      [27, 0.10], // Warung Madura
      [17, 0.08], // JNE Express
    ],
    parcel: { surfaceTile: 0, curbStyle: 'bw', pMoto: 0.72, pCart: 0.55, wantGuardBooth: false, weathering: 0.48 },
  },
  'KT-2': {
    name: 'Terminal Grogol, Aston & Dr. Susilo',
    brandRate: 0.68,
    rukoWeights: { kyai_tapa_90s_ruko: 0.46, student_kos_shophouse: 0.44, ruko_90s: 0.10 },
    brandPool: [
      [12, 0.12], // FamilyMart
      [2, 0.13],  // Alfamart
      [25, 0.15], // Laundry Kiloan
      [30, 0.12], // Fotocopy
      [13, 0.12], // Warteg
      [14, 0.10], // RM Padang / Warung
      [17, 0.09], // JNE Express
      [36, 0.09], // Warunk UPNormal / Kopi Mahasiswa
      [27, 0.08], // Warung Madura
    ],
    parcel: { surfaceTile: 1, curbStyle: 'bw', pMoto: 0.85, pCart: 0.68, wantGuardBooth: true, weathering: 0.56 },
  },
  'KT-3': {
    name: 'Mid-Corridor Boulevard & Kampung Tawakal',
    brandRate: 0.74,
    rukoWeights: { kyai_tapa_90s_ruko: 0.52, student_kos_shophouse: 0.38, ruko_90s: 0.10 },
    brandPool: [
      [36, 0.14], // Warunk UPNormal / Kopi Mahasiswa
      [30, 0.15], // Fotocopy & Digital Print
      [25, 0.13], // Laundry Kiloan
      [2, 0.11],  // Alfamart
      [0, 0.10],  // Indomaret
      [4, 0.09],  // Kopi Kenangan
      [5, 0.07],  // Janji Jiwa
      [14, 0.08], // RM Padang / Warung
      [20, 0.07], // Bank BCA
      [15, 0.06], // Apotek K-24
    ],
    parcel: { surfaceTile: 0, curbStyle: 'bw', pMoto: 0.82, pCart: 0.62, wantGuardBooth: true, weathering: 0.52 },
  },
  'KT-4': {
    name: 'SPBU Shell, FK Trisakti & RS Sumber Waras',
    brandRate: 0.66,
    rukoWeights: { kyai_tapa_90s_ruko: 0.66, student_kos_shophouse: 0.20, ruko_90s: 0.14 },
    brandPool: [
      [38, 0.18], // Apotek Medika / Usakti
      [15, 0.14], // Apotek K-24
      [29, 0.12], // Klinik Pratama
      [37, 0.11], // Pos Indonesia / TIKI
      [31, 0.10], // TB Bahagia / Material
      [18, 0.10], // Bengkel / Rental Otomotif
      [39, 0.09], // LEUmart / Kelontong
      [0, 0.08],  // Indomaret
      [22, 0.08], // BRI
    ],
    parcel: { surfaceTile: 1, curbStyle: 'bw', pMoto: 0.64, pCart: 0.42, wantGuardBooth: true, weathering: 0.58 },
  },
  'KT-5': {
    name: 'Roxy Square & Kanal Banjir Barat Gateway',
    brandRate: 0.78,
    rukoWeights: { kyai_tapa_90s_ruko: 0.72, ruko_90s: 0.18, ruko_modern_2026: 0.10 },
    brandPool: [
      [35, 0.22], // Pegadaian / Gadai (verified "Gadai along the block")
      [38, 0.14], // Apotek Medika / Sehat Sejahtera
      [29, 0.12], // Klinik Gigi & Pratama
      [0, 0.12],  // Indomaret
      [2, 0.10],  // Alfamart
      [22, 0.08], // Bank BRI
      [10, 0.08], // Mixue
      [14, 0.07], // Kuliner / Padang
      [16, 0.07], // Holland Bakery
    ],
    parcel: { surfaceTile: 0, curbStyle: 'yw', pMoto: 0.76, pCart: 0.58, wantGuardBooth: true, weathering: 0.54 },
  },
};

/**
 * Pick deterministic regional ruko brand ID from subzone pool (returns JKT_BRANDS index or -1).
 */
export function pickKyaiTapaBrandId(subzone, hVal) {
  const prof = KT_SUBZONE_PROFILES[subzone];
  if (!prof || hVal > prof.brandRate) return -1;
  const p = hVal / prof.brandRate;
  let acc = 0;
  for (let i = 0; i < prof.brandPool.length; i++) {
    acc += prof.brandPool[i][1];
    if (p <= acc) return prof.brandPool[i][0];
  }
  return prof.brandPool[0][0];
}

/**
 * Pick deterministic regional ruko architectural kit when no specific chain overrides the facade.
 */
export function pickKyaiTapaRukoKit(subzone, hVal, explicitKit = null) {
  if (explicitKit) return explicitKit;
  const prof = KT_SUBZONE_PROFILES[subzone];
  if (!prof) return 'kyai_tapa_90s_ruko';
  const entries = Object.entries(prof.rukoWeights);
  let acc = 0;
  for (let i = 0; i < entries.length; i++) {
    acc += entries[i][1];
    if (hVal <= acc) return entries[i][0];
  }
  return entries[0][0];
}

/**
 * Hydrate Jl. Kyai Tapa corridor buildings inside `osm-buildings.js`:
 *  1) Inject satellite-verified infill lots through the existing collision-checked `placeInfill` guard.
 *  2) Tag all buildings inside the Jl. Kyai Tapa 160m corridor with `r.region = 'kyai_tapa'` & `r.subzone`.
 *  3) Pin verified Overpass POI identities (`KT_VERIFIED_BUILDINGS`) onto real OSM footprints.
 */
export function hydrateKyaiTapaCorridor(REC, helpers) {
  const { placeInfill, pts2, centroid, Qd } = helpers;

  // 1) Inject verified satellite gap footprints via collision-guarded placeInfill
  let added = 0;
  if (typeof placeInfill === 'function') {
    for (const lot of KT_SATELLITE_INFILL) {
      // Strictly clamp north edge inside slab Z >= -1983.5 (frontage-slice invariant)
      if (lot.cz - lot.d * 0.5 < -1983.8) continue;
      const ok = placeInfill(lot.cx, lot.cz, lot.w, lot.d, lot.ang, lot.h, lot.st, lot.t, lot.c, lot.rf, lot.n);
      if (ok) {
        const rec = REC.b[REC.b.length - 1];
        rec.id = lot.id;
        rec.region = 'kyai_tapa';
        rec.subzone = lot.subzone;
        rec.ktKit = lot.ktKit;
        rec.brandHint = lot.brandHint;
        added++;
      }
    }
  }

  // 2) Tag existing OSM buildings in corridor + apply verified Overpass POI metadata
  let tagged = 0, pinned = 0;
  for (const r of REC.b) {
    if (!r.r || !r.r[0] || r.r[0].length < 6) continue;
    const p0 = r.r[0];
    // Fast bbox pre-reject using first vertex before full centroid
    const xTest = p0[0] * Qd, zTest = p0[1] * Qd;
    if (xTest < KYAI_TAPA_BOUNDS.x0 - 40 || xTest > KYAI_TAPA_BOUNDS.x1 + 40 || zTest < KYAI_TAPA_BOUNDS.z0 - 20 || zTest > KYAI_TAPA_BOUNDS.z1 + 40) {
      continue;
    }
    const ring = pts2(p0);
    const [cx, cz] = centroid(ring);
    const sz = getKyaiTapaSubzone(cx, cz);
    if (!sz) continue;

    r.region = 'kyai_tapa';
    r.subzone = sz;
    r.ktSide = cz < kyaiTapaRoadZ(cx) ? 'N' : 'S';
    tagged++;

    const pin = KT_VERIFIED_BUILDINGS[r.id];
    if (pin) {
      if (!r.n) r.n = pin.n;
      if (pin.t && !r.t) r.t = pin.t;
      if (pin.st !== undefined && !r.lm) r.st = pin.st;
      if (pin.h && (!r.h || r.h < 4.0)) r.h = pin.h;
      if (pin.brandHint) r.brandHint = pin.brandHint;
      if (pin.ktKit) r.ktKit = pin.ktKit;
      pinned++;
    } else if (!r.lm && !r.t) {
      // Morphologically classify untagged buildings in Kyai Tapa:
      // Arterial frontage (North strip or South within 48m) -> ruko; behind arterial -> student kos / kampung!
      const dRoad = Math.abs(cz - kyaiTapaRoadZ(cx));
      if (r.ktSide === 'N' && dRoad < 82 && r.h >= 3.5 && r.h <= 16) {
        r.st = 7;
        r.ktKit = (sz === 'KT-2' || sz === 'KT-3') && ktHash(r.id + ':k') < 0.45 ? 'student_kos_shophouse' : 'kyai_tapa_90s_ruko';
      } else if (r.ktSide === 'S' && dRoad > 56 && r.h <= 10.5) {
        // Behind-arterial Kampung Tawakal / Semeru / Tomang Utara residential & student kos grid
        r.ktResidential = (sz === 'KT-2' || sz === 'KT-3') ? 'tawakal_kos' : 'tomang_kampung';
      }
    }
  }

  return { added, tagged, pinned };
}
