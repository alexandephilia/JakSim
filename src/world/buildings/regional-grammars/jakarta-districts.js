/**
 * City-Wide Jakarta Socio-Spatial District Intelligence & Regional Grammar Resolver.
 *
 * Maps any OSM building centroid `(cx, cz)` inside JakSim's 5.6 km x 9.1 km world
 * (`x: [-4450..1185], z: [-1986..7150]`) to its real-world Jakarta neighborhood
 * character, 3-tier residential class (`kampung_gang` | `middle_class` | `elite_villa`),
 * and district-appropriate weighted brand & cafe pools.
 *
 * Provenance separation:
 *  - VERIFIED: Real Jakarta neighborhood boundaries, building density patterns, and real
 *    brand typologies cross-checked against OSM coordinates & street-level photography
 *    (Menteng, Kebayoran Baru/Senopati, Cikini/Sabang, Pasar Baru/Senen, Tanah Abang/
 *    Petamburan, Benhil/Setiabudi/Kuningan, Tomang/Slipi/Kemanggisan).
 *  - INFERRED: Deterministic socio-spatial tier assignment combining district bounds with
 *    parcel area (`A`), building height (`h`), and neighborhood density (`r.zone`).
 *  - CREATIVE PROPOSAL: Site-specific architectural improvisations (patio decks, heritage
 *    adaptive-reuse Starbucks, Gonjong RM Padang crowns, flood steps, estate guard booths)
 *    for parcels without literal photo elevation specs.
 */

/**
 * Resolve real Jakarta neighborhood district ID from world coordinates `(cx, cz)`.
 */
export function resolveJakartaDistrict(cx, cz, zone = 'mixed') {
  // 1) Menteng / Taman Suropati / Gondangdia / Diponegoro (Old Elite Colonial Garden City)
  if (cx >= -420 && cx <= 1185 && cz >= 620 && cz <= 2180) {
    // Exclude dense western Kebon Kacang/Melati edge west of Thamrin
    if (cx >= -340 || cz >= 1050) return 'menteng_elite';
  }
  // 2) Kebayoran Baru / Senopati / Gunawarman / Dharmawangsa / Blok M / Suryo (Elite Villa + Upscale Boutique F&B!)
  if (cx >= -3450 && cx <= -1100 && cz >= 4550 && cz <= 7150) {
    if (cx >= -2750 && cx <= -1200 && cz >= 4850 && cz <= 6350) return 'kebayoran_senopati';
    return 'kebayoran_elite';
  }
  // 3) Patra Kuningan / Kuningan Timur Elite Enclave
  if (cx >= 120 && cx <= 1185 && cz >= 4450 && cz <= 6050) {
    return 'patra_kuningan';
  }
  // 4) Cikini / Sabang / Kebon Sirih / Kwitang (Heritage Kuliner, Indie Coffee & Art Deco)
  if (cx >= -580 && cx <= 1185 && cz >= -260 && cz < 620) {
    return 'cikini_sabang';
  }
  // 5) Pasar Baru / Pecenongan / Senen Utara (Peranakan Shophouses & Old Commercial Arcades)
  if (cx >= -350 && cx <= 1185 && cz >= -1986 && cz <= -1080) {
    return 'pasar_baru_senen';
  }
  // 6) Tanah Abang / Petamburan / Kebon Melati / Kebon Kacang / Cideng / Karet Tengsin (Hyper-Dense Kampung & Wholesale Ruko)
  if (cx >= -2950 && cx <= -760 && cz >= -350 && cz <= 2150) {
    return 'tanah_abang_kampung';
  }
  // 7) Bendungan Hilir / Pejompongan / Setiabudi / Karet / Kuningan (Middle-Class Perumahan + CBD-Edge Corporate Strips)
  if (cx >= -2750 && cx <= 1185 && cz > 2150 && cz < 4550) {
    return 'benhil_setiabudi';
  }
  // 8) Tomang / Grogol / Slipi / Palmerah / Kemanggisan (West Jakarta Planned Middle-Class Grid + Student Culinary)
  if (cx >= -4450 && cx < -2450 && cz >= -1986 && cz <= 4550) {
    return 'tomang_kemanggisan';
  }
  if (zone === 'cbd') return 'cbd_core';
  return 'general_urban';
}

/**
 * Determine explicit 3-tier Jakarta residential socio-spatial class (`resTier`):
 *  - 'kampung_gang' : Dense informal kampung & narrow gang (low/zero fence, no carport, flood steps, loteng)
 *  - 'middle_class' : Planned suburban Jakarta house / klaster (1-1.5m semi-open fence, 1-2 car carport, batu alam)
 *  - 'elite_villa'  : Luxury estate / colonial villa (Menteng, Kebayoran Baru, Patra Kuningan, or A >= 210 m2)
 */
export function resolveResidentialTier(district, zone, typ, A, h) {
  if (typ === 'kampung') {
    // Even inside elite districts, genuine tiny dense pockets (<55m2) stay kampung_gang (authentic Jakarta urban contrast!)
    if ((district === 'menteng_elite' || district === 'kebayoran_elite' || district === 'patra_kuningan') && A >= 85) {
      return 'middle_class';
    }
    return 'kampung_gang';
  }
  // Luxury Elite Estates
  if (district === 'menteng_elite' || district === 'kebayoran_elite' || district === 'kebayoran_senopati' || district === 'patra_kuningan') {
    if (A >= 135 || zone === 'villa') return 'elite_villa';
    if (A >= 75) return 'middle_class';
    return 'kampung_gang';
  }
  // Standalone large luxury mansions in any district
  if (A >= 220 || (zone === 'villa' && A >= 155)) return 'elite_villa';
  // Dense kampung belt: only wider structured lots (>= 95 m2) become middle_class
  if (district === 'tanah_abang_kampung') {
    return A >= 95 ? 'middle_class' : 'kampung_gang';
  }
  // Planned suburban middle-class belts (Benhil, Setiabudi, Tomang, Kemanggisan, Cikini)
  if (A >= 62 || h >= 5.0) return 'middle_class';
  return 'kampung_gang';
}

/**
 * District-weighted brand pools for Ruko & Street Retail (`[brandId, cumulativeWeight]` normalized to 1.0).
 * Brand IDs map directly to `JKT_BRANDS` in `jakarta-retail-kits.js` (0..57).
 */
const DISTRICT_RUKO_POOLS = {
  // Menteng: heritage cafes, specialty coffee, patisserie, boutique dining, discreet banks & apotek
  menteng_elite: [
    [45, 0.14], // Anomali Coffee
    [40, 0.12], // Starbucks (adaptive-reuse heritage villa!)
    [47, 0.11], // Bakoel Koffie / Heritage Cafe
    [48, 0.11], // Monsieur Spoon / Artisan Bakery
    [46, 0.08], // Tanamera Coffee
    [6,  0.07], // Fore Coffee
    [7,  0.06], // Kopi Tuku
    [57, 0.06], // Kopi Kenangan Rumah
    [20, 0.06], // Bank BCA
    [21, 0.05], // Bank Mandiri
    [15, 0.05], // Apotek K-24
    [16, 0.05], // Holland Bakery
    [1,  0.04], // Indomaret Point
  ],
  // Kebayoran Baru & Senopati: Jakarta's premier specialty coffee, bistro, patisserie & lifestyle hub!
  kebayoran_senopati: [
    [44, 0.13], // Kopi Nako glasshouse
    [46, 0.12], // Tanamera Coffee
    [45, 0.11], // Anomali Coffee
    [48, 0.11], // Monsieur Spoon / Artisan Bakery
    [40, 0.10], // Starbucks Reserve/Modern
    [6,  0.09], // Fore Coffee
    [7,  0.07], // Kopi Tuku
    [57, 0.06], // Kopi Kenangan Rumah
    [5,  0.05], // Janji Jiwa
    [52, 0.04], // Bakmi GM
    [55, 0.04], // Solaria
    [11, 0.04], // Lawson
    [12, 0.04], // FamilyMart
  ],
  // Cikini & Sabang: historic bohemian cafes, iconic kuliner, Padang Gonjong, Bakmi GM, Holland Bakery
  cikini_sabang: [
    [47, 0.14], // Bakoel Koffie / Heritage Cafe
    [48, 0.08], // Artisan Bakery / Patisserie
    [53, 0.07], // RM Padang Sederhana (Gonjong!)
    [52, 0.09], // Bakmi GM
    [40, 0.08], // Starbucks Heritage
    [45, 0.07], // Anomali Coffee
    [7,  0.07], // Kopi Tuku
    [16, 0.07], // Holland Bakery
    [4,  0.06], // Kopi Kenangan
    [14, 0.06], // Warung Sabang / Bakmi
    [0,  0.06], // Indomaret
    [2,  0.06], // Alfamart
    [24, 0.05], // Kimia Farma
    [13, 0.04], // Warteg Bahari
  ],
  // Tanah Abang / Petamburan / Dense Kampung: minimarkets, Warung Madura, Warteg, Warkop, Sembako, Bakso, Laundry, Bengkel
  tanah_abang_kampung: [
    [0,  0.11], // Indomaret
    [2,  0.11], // Alfamart
    [27, 0.09], // Warung Madura 24 Jam
    [13, 0.08], // Warteg Kharisma Bahari
    [58, 0.07], // Warteg Bahari Classic
    [59, 0.07], // Warkop 24 Jam
    [60, 0.07], // Warung Sembako Galon & LPG
    [61, 0.06], // Bakso & Mie Ayam
    [62, 0.05], // Konter Pulsa & BRILink
    [53, 0.05], // RM Padang Sederhana
    [10, 0.05], // Mixue
    [25, 0.06], // Laundry Kiloan
    [18, 0.04], // Bengkel & Ban
    [63, 0.03], // Cuci Steam Motor
    [17, 0.03], // JNE Express
    [30, 0.03], // Foto Copy & Print
  ],
  // Benhil / Setiabudi / Kuningan CBD-edge: commuter coffee, modern minimarkets, F&B chains, banks, apotek
  benhil_setiabudi: [
    [4,  0.09], // Kopi Kenangan
    [5,  0.08], // Janji Jiwa
    [6,  0.08], // Fore Coffee
    [44, 0.07], // Kopi Nako
    [1,  0.08], // Indomaret Point
    [2,  0.08], // Alfamart
    [11, 0.06], // Lawson
    [12, 0.06], // FamilyMart
    [51, 0.06], // Mie Gacoan
    [52, 0.06], // Bakmi GM
    [53, 0.06], // RM Padang Sederhana
    [54, 0.05], // Chatime / Haus!
    [15, 0.05], // Apotek K-24
    [20, 0.04], // Bank BCA
    [21, 0.04], // Bank Mandiri
    [40, 0.04], // Starbucks
  ],
  // Tomang / Slipi / Kemanggisan / Tanjung Duren: authentic West Jakarta neighborhood kuliner, Warteg, Warung Madura, Warkop, Bakso, Laundry, Minimarkets & student coffee
  tomang_kemanggisan: [
    [0,  0.09], // Indomaret
    [2,  0.09], // Alfamart
    [13, 0.08], // Warteg Kharisma Bahari
    [58, 0.08], // Warteg Bahari Classic
    [27, 0.08], // Warung Madura 24 Jam
    [59, 0.08], // Warkop 24 Jam / Indomie
    [60, 0.07], // Warung Sembako / Galon & LPG
    [61, 0.07], // Bakso / Mie Ayam / Soto Betawi
    [62, 0.05], // Konter Pulsa & BRILink
    [25, 0.06], // Laundry Kiloan
    [53, 0.05], // RM Padang Sederhana
    [4,  0.05], // Kopi Kenangan
    [10, 0.05], // Mixue
    [15, 0.04], // Apotek K-24
    [63, 0.03], // Cuci Steam Motor
    [26, 0.03], // AHASS Honda
  ],
  // Pasar Baru & Senen: heritage kuliner, Holland Bakery, Bakmi, Padang, Apotek, Banks, Minimarkets
  pasar_baru_senen: [
    [53, 0.12], // RM Padang Sederhana
    [16, 0.10], // Holland Bakery
    [52, 0.09], // Bakmi GM
    [14, 0.09], // Warung Sabang / Bakmi
    [0,  0.10], // Indomaret
    [2,  0.09], // Alfamart
    [24, 0.07], // Kimia Farma
    [20, 0.06], // Bank BCA
    [22, 0.06], // Bank BRI
    [10, 0.06], // Mixue
    [47, 0.06], // Bakoel Koffie / Heritage
    [17, 0.05], // JNE Express
    [35, 0.05], // Pegadaian
  ],
};

export function pickDistrictRukoBrandId(district, p) {
  const pool = DISTRICT_RUKO_POOLS[district]
    || (district === 'kebayoran_elite' || district === 'patra_kuningan' ? DISTRICT_RUKO_POOLS.menteng_elite : null);
  if (!pool) return -1;
  let acc = 0;
  for (let i = 0; i < pool.length; i++) {
    acc += pool[i][1];
    if (p <= acc) return pool[i][0];
  }
  return pool[pool.length - 1][0];
}

/**
 * District-weighted standalone commercial / QSR / flagship cafe selector.
 * Returns a brand ID from `JKT_BRANDS` so Menteng/Senopati get flagship specialty cafes
 * & Starbucks Heritage while arterial corridors get McD, KFC, HokBen, Burger King, Mie Gacoan,
 * RM Padang Sederhana, and standalone Alfamart/Indomaret!
 */
export function pickDistrictStandaloneBrandId(district, hVal) {
  if (district === 'menteng_elite' || district === 'patra_kuningan') {
    if (hVal < 0.18) return 40; // Starbucks Heritage Villa
    if (hVal < 0.34) return 45; // Anomali Coffee
    if (hVal < 0.48) return 48; // Monsieur Spoon / Artisan Bakery
    if (hVal < 0.60) return 47; // Bakoel Koffie Heritage
    if (hVal < 0.72) return 46; // Tanamera Coffee
    if (hVal < 0.82) return 20 + Math.floor(hVal * 40) % 4; // Flagship Bank Branch
    if (hVal < 0.90) return 15; // Apotek K-24
    return 1; // Indomaret Point
  }
  if (district === 'kebayoran_senopati' || district === 'kebayoran_elite') {
    if (hVal < 0.16) return 44; // Kopi Nako Glasshouse
    if (hVal < 0.30) return 46; // Tanamera Coffee
    if (hVal < 0.42) return 40; // Starbucks Pavilion
    if (hVal < 0.54) return 45; // Anomali Coffee
    if (hVal < 0.64) return 48; // Monsieur Spoon / Patisserie
    if (hVal < 0.72) return 6;  // Fore Coffee Flagship
    if (hVal < 0.80) return 8;  // McDonald's
    if (hVal < 0.87) return 49; // HokBen
    if (hVal < 0.94) return 50; // Burger King
    return 57; // Kopi Kenangan Rumah
  }
  if (district === 'cikini_sabang' || district === 'pasar_baru_senen') {
    if (hVal < 0.16) return 53; // RM Padang Sederhana (Gonjong!)
    if (hVal < 0.30) return 47; // Bakoel Koffie / Heritage Cafe
    if (hVal < 0.42) return 40; // Starbucks Cikini Heritage
    if (hVal < 0.54) return 9;  // KFC
    if (hVal < 0.64) return 8;  // McDonald's
    if (hVal < 0.74) return 49; // HokBen
    if (hVal < 0.84) return 0;  // Indomaret
    if (hVal < 0.92) return 2;  // Alfamart
    return 24; // Kimia Farma
  }
  // Arterial / Mixed / Benhil / Tomang / Tanah Abang standalone mix:
  if (hVal < 0.10) return 8;  // McDonald's
  if (hVal < 0.19) return 9;  // KFC
  if (hVal < 0.27) return 49; // HokBen
  if (hVal < 0.35) return 50; // Burger King
  if (hVal < 0.43) return 51; // Mie Gacoan open-air pavilion!
  if (hVal < 0.50) return 44; // Kopi Nako glasshouse!
  if (hVal < 0.57) return 53; // RM Padang Sederhana (Gonjong!)
  if (hVal < 0.64) return 40; // Starbucks
  if (hVal < 0.73) return 0;  // Standalone Indomaret
  if (hVal < 0.82) return 2;  // Standalone Alfamart
  if (hVal < 0.88) return 56; // Richeese Factory
  if (hVal < 0.94) return 15; // Apotek K-24
  return 20 + Math.floor(hVal * 100) % 4; // Bank branch
}
