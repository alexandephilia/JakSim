import * as THREE from 'three';

/**
 * Photo-verified Jakarta Retail, Cafe, Kuliner, Standalone QSR (McD / KFC),
 * and Ruko Architectural Ecosystem Kits.
 *
 * Grounded directly in field-studied Jakarta Pusat photography:
 *  - Indomaret Standar (tri-stripe off-center capsule, gooseneck floodlights, hanging promo banners, UMKM gerobak + Aqua gallons, blue/yellow bin, parked scooters)
 *  - Indomaret Point (3-bay white arcade, Point Coffee bistro bay, Sosis Bakar booth, standing roll-up banners, ATM blade, 3 wall-bracket ACs above fascia)
 *  - Alfamart / Alfamidi (segmented vertical red-yellow fascia panels, red scalloped awning below fascia, yellow bin, low yellow pipe guardrail)
 *  - Kopi Kenangan Modern (matte terracotta-chocolate chamfered fascia + cream soffit, black andesite stone column bases, corner-protruding red heart, circular 24-jam lollipop sign)
 *  - Janji Jiwa / Jiwa Toast (full 2F matte-black vertical steel-slat cage + floating white text, steel truss downlight canopy, raised dark-brick terrace + stairs + scooters)
 *  - Fore Coffee (floor-to-ceiling white aluminum glass grid with warm bright interior, diagonal white steel struts + dark wood soffit, pickup window, striped curb)
 *  - Toko Kopi Tuku (white plaster cottage gable, terracotta clay-tile rain eaves, thin black pole with glowing white cube signbox, hanging ferns, orange traffic cone)
 *  - McDonald's Standalone (2-story tinted curtain-wall glass cube, bold wrap-around yellow spandrel, dark stone service shaft, Golden Arches crown, red overhead Drive-Thru clearance gantry)
 *  - KFC Standalone (asymmetric red corner signage tower, curved gray bay, 3 rooftop sail fins, 2F balcony railing, red patio umbrellas, palms, Drive-Thru pylon)
 *  - Warteg Kharisma Bahari & Warung Sabang / RM Padang (acid lime-green + butter-yellow dual banners; checkerboard tiles + projecting bright vitrine + folded brown gate)
 *  - Ruko Modern 2026 (twin sharp triangular gables, exposed concrete panels, floating white-framed dark terracotta roster box, 2F sill planters)
 *  - Heritage Pasar Baru & Senen (ribbed white metal fascia + dark blue soffit + blade lightbox; Peranakan stepped gable + clay eaves + turquoise iron 2F loggia)
 */

export const BRAND_COLS = 4;
export const BRAND_ROWS = 5;

export const JKT_BRANDS = [
  { id: 0,  re: /indomaret(?!.*point)/i, kit: 'indomaret_std', c1: [0.06, 0.34, 0.72], c2: [0.95, 0.78, 0.10], c3: [0.85, 0.14, 0.14] },
  { id: 1,  re: /indomaret.*point|point coffee/i, kit: 'indomaret_pt', c1: [0.06, 0.34, 0.72], c2: [0.95, 0.78, 0.10], c3: [0.10, 0.54, 0.28] },
  { id: 2,  re: /alfamart/i,             kit: 'alfamart',      c1: [0.85, 0.12, 0.14], c2: [0.96, 0.80, 0.10], c3: [0.06, 0.32, 0.70] },
  { id: 3,  re: /alfamidi/i,             kit: 'alfamart',      c1: [0.78, 0.10, 0.14], c2: [0.95, 0.95, 0.94], c3: [0.95, 0.76, 0.12] },
  { id: 4,  re: /kenangan/i,             kit: 'kopi_kenangan', c1: [0.43, 0.30, 0.25], c2: [0.91, 0.88, 0.81], c3: [0.86, 0.18, 0.20] },
  { id: 5,  re: /janji jiwa|jiwa toast/i,kit: 'janji_jiwa',    c1: [0.13, 0.14, 0.16], c2: [0.92, 0.92, 0.90], c3: [0.48, 0.34, 0.22] },
  { id: 6,  re: /\bfore\b|fore coffee/i, kit: 'fore_coffee',   c1: [0.95, 0.95, 0.92], c2: [0.10, 0.42, 0.25], c3: [0.42, 0.26, 0.16] },
  { id: 7,  re: /tuku|kopi/i,            kit: 'kopi_tuku',     c1: [0.94, 0.93, 0.90], c2: [0.74, 0.38, 0.22], c3: [0.22, 0.24, 0.26] },
  { id: 8,  re: /mcdonald|mcd|mccafe/i,  kit: 'mcdonalds',     c1: [0.98, 0.78, 0.12], c2: [0.84, 0.14, 0.14], c3: [0.14, 0.20, 0.18] },
  { id: 9,  re: /\bkfc\b|kentucky/i,     kit: 'kfc',           c1: [0.80, 0.08, 0.14], c2: [0.94, 0.94, 0.92], c3: [0.22, 0.23, 0.26] },
  { id: 10, re: /mixue/i,                kit: 'mixue',         c1: [0.88, 0.12, 0.14], c2: [0.96, 0.96, 0.96], c3: [0.96, 0.76, 0.76] },
  { id: 11, re: /lawson/i,               kit: 'modern_mini',   c1: [0.07, 0.30, 0.68], c2: [0.95, 0.96, 0.98], c3: [0.84, 0.18, 0.24] },
  { id: 12, re: /familymart|family mart/i,kit:'modern_mini',   c1: [0.08, 0.56, 0.30], c2: [0.96, 0.96, 0.96], c3: [0.08, 0.48, 0.80] },
  { id: 13, re: /warteg|bahari/i,        kit: 'warteg_bahari', c1: [0.22, 0.78, 0.12], c2: [0.92, 0.84, 0.26], c3: [0.84, 0.14, 0.14] },
  { id: 14, re: /padang|sederhana|pagi sore|warung|bakmi/i, kit: 'sabang_padang', c1: [0.76, 0.12, 0.14], c2: [0.94, 0.78, 0.18], c3: [0.46, 0.30, 0.20] },
  { id: 15, re: /apotek|kimia farma|guardian|century/i, kit: 'modern_mini', c1: [0.10, 0.56, 0.26], c2: [0.96, 0.96, 0.94], c3: [0.92, 0.52, 0.10] },
  { id: 16, re: /holland|bakery/i,       kit: 'bakery_shop',   c1: [0.10, 0.26, 0.58], c2: [0.90, 0.72, 0.22], c3: [0.94, 0.90, 0.82] },
  { id: 17, re: /jne|tiki|j&t|pos/i,     kit: 'courier_shop',  c1: [0.08, 0.28, 0.64], c2: [0.84, 0.14, 0.16], c3: [0.95, 0.95, 0.96] },
  { id: 18, re: /bengkel|ban|otomotif|motor|astra/i, kit: 'bengkel', c1: [0.08, 0.24, 0.48], c2: [0.94, 0.76, 0.12], c3: [0.46, 0.48, 0.50] },
  { id: 19, re: /gym|fitness|celebrity/i,kit: 'podium_tenant', c1: [0.18, 0.20, 0.22], c2: [0.86, 0.70, 0.24], c3: [0.92, 0.90, 0.86] },
];

// Realistic Jakarta Pusat street distribution (excludes McD/KFC & Gym which target standalone/podium plots)
const RUKO_POOL = [
  [0, 0.14],  // Indomaret Standar
  [1, 0.05],  // Indomaret Point
  [2, 0.13],  // Alfamart
  [3, 0.04],  // Alfamidi
  [4, 0.08],  // Kopi Kenangan
  [5, 0.07],  // Janji Jiwa
  [6, 0.05],  // Fore Coffee
  [7, 0.04],  // Kopi Tuku
  [10, 0.05], // Mixue
  [11, 0.04], // Lawson
  [12, 0.04], // FamilyMart
  [13, 0.07], // Warteg Kharisma Bahari
  [14, 0.06], // RM Padang / Warung Sabang
  [15, 0.04], // Apotek K-24
  [16, 0.03], // Holland Bakery
  [17, 0.03], // JNE Express
  [18, 0.04], // Bengkel & Ban
];

export function pickRukoBrand(rName, hVal) {
  if (rName) {
    const hit = JKT_BRANDS.find(b => b.re.test(rName));
    if (hit && hit.kit !== 'mcdonalds' && hit.kit !== 'kfc' && hit.kit !== 'podium_tenant') return hit;
  }
  // ~44% branded Jakarta storefronts, ~56% authentic non-chain Jakarta ruko architectures
  if (hVal > 0.44) return null;
  const p = hVal / 0.44;
  let acc = 0;
  for (let i = 0; i < RUKO_POOL.length; i++) {
    acc += RUKO_POOL[i][1];
    if (p <= acc) return JKT_BRANDS[RUKO_POOL[i][0]];
  }
  return JKT_BRANDS[0];
}

export function pickStandaloneQSR(rName, hVal, l, H, A, mh = 0) {
  if (mh > 0.5 || H > 14.5 || H < 3.6 || l < 7.0 || l > 38 || A < 70 || A > 1800) return null;
  if (rName) {
    if (/mcdonald|mcd|mccafe/i.test(rName)) return JKT_BRANDS[8];
    if (/\bkfc\b|kentucky/i.test(rName)) return JKT_BRANDS[9];
  }
  if (hVal < 0.18) return JKT_BRANDS[8]; // McDonald's standalone glass + Drive-Thru
  if (hVal < 0.36) return JKT_BRANDS[9]; // KFC standalone corner tower + umbrellas
  if (hVal < 0.44) return JKT_BRANDS[4]; // Standalone Kopi Kenangan flagship
  if (hVal < 0.52) return JKT_BRANDS[6]; // Standalone Fore Coffee glass pavilion
  return null;
}

/**
 * Emit a complete photo-accurate Jakarta Ruko bay (architecture + signage + environmental forecourt).
 */
export function emitRukoUnit(p) {
  const {
    at, add, P, ang, um, w, uw, mh, GF, fl, y1, nF, roof, deep,
    brand, q, paint, conc, frameC, DARK, WHITE, WOOD,
    SIGN, ROLLC, GOODS, AWNC, GRC, TANK, inSafeRoof, BRAND_SIGNS,
  } = p;

  const rClrR = mh < 0.5 ? p.rClrR : 0;
  const maxCan = mh < 0.5 ? p.maxCan : 0.85;
  const TEAK = [0.46, 0.30, 0.17], SLATE = [0.24, 0.26, 0.30], TRAV = [0.85, 0.80, 0.72];
  const ROST = [0.64, 0.34, 0.22], ANDESITE = [0.22, 0.23, 0.24], CHOC = [0.44, 0.31, 0.25];
  const CREAM = [0.91, 0.88, 0.81], LIME_W = [0.22, 0.76, 0.14], BUTTER = [0.90, 0.83, 0.34];
  const LEAF = [0.20, 0.46, 0.20], TURQ = [0.24, 0.56, 0.62], NAVY_S = [0.14, 0.24, 0.38];
  const COOL_WIN = [0.86, 0.94, 1.00], WARM_WIN = [1.00, 0.80, 0.52], NEON_WIN = [0.96, 0.96, 0.76];

  const signW = Math.max(1.85, Math.min(w - 0.26, 4.1));
  const signH = Math.min(0.98, Math.max(0.68, signW * 0.28));

  const putBrandAt = (uPos, zOut, yBot, sw, sh2, cabCol, br = brand) => {
    at('box', uPos, zOut - 0.15, yBot, sw + 0.12, sh2 + 0.08, 0.18, cabCol);
    if (br && BRAND_SIGNS.length < 24000) {
      const [bx, bz] = P(uPos, zOut + 0.075);
      BRAND_SIGNS.push([bx, yBot + (sh2 + 0.08) * 0.5, bz, ang, sw, sh2, br.id]);
    }
  };

  const kit = brand
    ? brand.kit
    : (q(77) < 0.24 ? 'ruko_modern_2026'
      : q(77) < 0.48 ? 'ruko_pasar_baru'
      : q(77) < 0.70 ? 'ruko_peranakan'
      : 'ruko_90s');

  /* ======================================================================
     1) INDOMARET STANDAR (tri-stripe, gooseneck lamps, yellow hanging banners,
        UMKM gerobak + Aqua gallons, blue/yellow bin, parked scooters!)
     ====================================================================== */
  if (kit === 'indomaret_std') {
    const cd = Math.min(2.05, Math.max(1.15, maxCan + 0.15)), cy = mh + GF - 0.22;
    at('box', um, 0.02, mh, w - 0.02, 0.20, 0.55, [0.82, 0.80, 0.76]); // tiled step
    at('winShop', um, 0.04, mh + 0.20, w * 0.94, GF - 0.52, 1, COOL_WIN); // bright 5500K interior!
    // Folded accordion security gate bunched at right column
    at('box', um + w * 0.44, 0.08, mh + 0.20, 0.28, GF - 0.55, 0.22, [0.62, 0.60, 0.54]);
    // Thin translucent polycarbonate/spandek canopy on slim steel pipes
    at('box', um, 0.02, cy, w - 0.02, 0.10, cd, [0.88, 0.90, 0.92]);
    for (const sd of [-1, 1]) at('col', um + sd * (w * 0.44), cd - 0.12, mh, 0.11, cy - mh, 0.11, [0.76, 0.78, 0.80]);
    // Full-width Indomaret tri-stripe fascia mounted cleanly above canopy lip
    putBrandAt(um, 0.26, cy + 0.12, Math.min(w - 0.14, 4.4), Math.min(1.02, signH * 1.05), brand.c1);
    // 3 gooseneck floodlight arms poking over the top of the fascia!
    at('floodArm', um, 0.26, cy + 0.16 + Math.min(1.02, signH * 1.05), Math.min(w * 0.82, 3.8), 1, 1, [0.95, 0.95, 0.92]);
    // Yellow hanging price promo banners dangling from front canopy lip!
    if (w > 3.2) {
      at('banner', um - w * 0.24, cd - 0.04, cy - 0.56, Math.min(1.45, w * 0.36), 0.54, 1, [0.96, 0.84, 0.14]);
      at('banner', um + w * 0.22, cd - 0.04, cy - 0.54, Math.min(1.35, w * 0.34), 0.50, 1, [0.90, 0.34, 0.14]);
    }
    // Forecourt micro-ecosystem: UMKM gerobak + Aqua gallons, wheeled blue/yellow bin, parked scooters!
    if (rClrR > 1.85) {
      if (q(41) < 0.62 && w > 3.6) {
        const [gx, gz] = P(um - w * 0.30, Math.min(1.25, rClrR - 0.85));
        add('cart', gx, mh, gz, ang, 0.92, 0.92, 0.92, q(42) < 0.5 ? [0.92, 0.38, 0.12] : [0.14, 0.44, 0.78]);
      }
      const [bx0, bz0] = P(um + w * 0.38, Math.min(0.95, rClrR - 0.70));
      add('bin', bx0, mh, bz0, ang, 1, 1, 1, [0.12, 0.40, 0.78]); // blue bin + yellow lid!
      if (rClrR > 2.65) {
        const [mx, mz] = P(um + w * 0.05, Math.min(2.15, rClrR - 0.95));
        add('motoPark', mx, mh, mz, ang + (q(44) - 0.5) * 0.25, 1, 1, 1, [1, 1, 1]);
      }
    }
    if (nF) {
      at('box', um, 0.03, mh + GF, w - 0.02, y1 - mh - GF, 0.16, [0.84, 0.84, 0.82]);
      for (let f = 0; f < nF; f++) {
        const yb = mh + GF + f * fl;
        at('win', um, 0.23, yb + 0.65, w * 0.80, fl * 0.54, 1, DARK);
        if (q(34 + f) < 0.65) at('ac', um + w * 0.34, 0.22, yb + 0.45, 1, 1, 1, WHITE);
      }
    }
  } else if (kit === 'indomaret_pt') {
    /* ======================================================================
       2) INDOMARET POINT (3-bay white arcade, Point Coffee bistro bay,
          standing roll-up promo banners, ATM blade, 3 ACs above fascia!)
       ====================================================================== */
    const cd = Math.min(1.65, maxCan), cy = mh + GF - 0.16;
    at('box', um, 0.02, mh, w - 0.02, 0.16, cd, [0.76, 0.76, 0.74]); // arcade floor
    at('winShop', um, 0.04, mh + 0.16, w * 0.94, GF - 0.42, 1, COOL_WIN);
    at('box', um, 0.02, cy, w - 0.02, 0.26, cd, [0.92, 0.92, 0.90]); // crisp white arcade beam
    for (const sd of [-1, 1]) at('box', um + sd * (w * 0.45), cd - 0.26, mh, 0.28, cy - mh, 0.28, WHITE);
    putBrandAt(um, cd + 0.02, cy + 0.20, signW, signH * 1.04, WHITE);
    // Standing roll-up promo banners flanking entrance + ATM perpendicular blade sign
    if (rClrR > 1.55) {
      at('banner', um - w * 0.22, cd - 0.14, mh + 0.16, 0.58, 1.48, 1, [0.96, 0.94, 0.86]);
      at('banner', um + w * 0.22, cd - 0.14, mh + 0.16, 0.58, 1.48, 1, [0.88, 0.18, 0.18]);
      at('blade', um - w * 0.34, cd - 0.12, mh + GF - 1.15, 0.65, 0.55, 0.75, [0.16, 0.28, 0.52]); // ATM sign!
      if (rClrR > 2.2) {
        const [bx0, bz0] = P(um - w * 0.32, Math.min(1.55, rClrR - 0.75));
        add('bistro', bx0, mh, bz0, ang, 0.95, 0.95, 0.95, [0.22, 0.24, 0.26]); // Point Coffee outdoor seat!
      }
    }
    if (nF) {
      at('box', um, 0.03, mh + GF, w - 0.02, y1 - mh - GF, 0.16, WHITE);
      // Iconic row of wall-bracket AC outdoor units right above fascia (Indomaret Point photo!)
      for (const sd of [-0.32, 0.32]) at('ac', um + sd * w, 0.22, mh + GF + 0.25, 1, 1, 1, WHITE);
      for (let f = 0; f < nF; f++) {
        const yb = mh + GF + f * fl;
        at('win', um, 0.23, yb + 0.85, w * 0.82, fl * 0.48, 1, DARK);
      }
    }
  } else if (kit === 'alfamart') {
    /* ======================================================================
       3) ALFAMART / ALFAMIDI (modular red-yellow fascia panels, red fabric
          awning hanging below fascia, yellow bin, yellow pipe guardrail!)
       ====================================================================== */
    const cd = Math.min(1.75, maxCan), cy = mh + GF - 0.18;
    at('box', um, 0.02, mh, w - 0.02, 0.18, 0.44, [0.84, 0.82, 0.78]);
    at('winShop', um, 0.04, mh + 0.18, w * 0.94, GF - 0.46, 1, COOL_WIN);
    // Red fabric sloped awning projecting directly BELOW the fascia (Alfamart Ancol photo!)
    at('awn', um, 0.04, cy - 0.04, w - 0.02, 1.05, Math.min(1.35, cd), brand.c1);
    // Modular segmented fascia box mounted flush above the red awning
    putBrandAt(um, 0.26, cy + 0.06, Math.min(w - 0.12, 4.3), signH * 1.02, brand.c1);
    // Vertical seam trim dividers across fascia
    for (const sd of [-0.34, 0.34]) at('box', um + sd * w, 0.28, cy + 0.06, 0.06, signH + 0.06, 0.08, WHITE);
    if (rClrR > 1.65) {
      // Yellow bin + compact bench + low yellow steel perimeter guardrail!
      const [bx0, bz0] = P(um - w * 0.18, Math.min(0.85, rClrR - 0.65));
      add('bin', bx0, mh, bz0, ang, 0.95, 0.95, 0.95, [0.95, 0.76, 0.10]);
      at('box', um + w * 0.24, Math.min(0.85, rClrR - 0.65), mh, Math.min(1.25, w * 0.36), 0.44, 0.36, brand.c1);
      if (rClrR > 2.1) {
        // Low yellow twin-rail curb guardrail
        const gZ = Math.min(1.55, rClrR - 0.55);
        at('box', um, gZ, mh + 0.48, w * 0.84, 0.055, 0.055, brand.c2);
        at('box', um, gZ, mh + 0.24, w * 0.84, 0.055, 0.055, brand.c2);
        for (const sd of [-0.40, 0, 0.40]) at('col', um + sd * w, gZ + 0.02, mh, 0.06, 0.56, 0.06, brand.c2);
      }
      if (rClrR > 2.75 && q(45) < 0.55) {
        const [mx, mz] = P(um - w * 0.12, Math.min(2.25, rClrR - 0.95));
        add('motoPark', mx, mh, mz, ang + 0.18, 1, 1, 1, [1, 1, 1]);
      }
    }
    if (nF) {
      at('box', um, 0.03, mh + GF, w - 0.02, y1 - mh - GF, 0.16, paint);
      for (let f = 0; f < nF; f++) {
        const yb = mh + GF + f * fl;
        at('win', um, 0.23, yb + 0.65, w * 0.78, fl * 0.54, 1, WHITE);
        if (q(34 + f) < 0.55) at('ac', um - w * 0.34, 0.22, yb + 0.45, 1, 1, 1, WHITE);
      }
    }
  } else if (kit === 'kopi_kenangan') {
    /* ======================================================================
       4) KOPI KENANGAN MODERN (Ruko Mardani JakPus photo!):
          Warm terracotta-chocolate thick chamfered fascia + cream soffit,
          black split-face andesite column plinths, corner-protruding red heart,
          circular lollipop BUKA 24 JAM pole sign!
       ====================================================================== */
    const cd = Math.min(1.55, maxCan), cy = mh + GF - 0.12;
    // Flanking columns clad in dark split-face black andesite at base + chocolate stucco above!
    for (const sd of [-1, 1]) {
      at('box', um + sd * (w * 0.43), 0.03, mh, w * 0.15, GF * 0.56, 0.48, ANDESITE);
      at('box', um + sd * (w * 0.43), 0.03, mh + GF * 0.56, w * 0.15, GF * 0.44, 0.44, CHOC);
    }
    at('winShop', um, 0.05, mh + 0.10, w * 0.74, GF - 0.34, 1, WARM_WIN);
    // Warm cream soffit underside + thick matte terracotta-chocolate monolithic canopy fascia!
    at('box', um, 0.04, cy - 0.08, w - 0.02, 0.10, cd, CREAM);
    at('box', um, 0.03, cy + 0.02, w - 0.02, 1.55, cd + 0.08, CHOC);
    putBrandAt(um - w * 0.04, cd + 0.12, cy + 0.28, signW * 0.92, signH * 0.92, CHOC);
    // Protruding 3D red heart accent sticking past the right corner edge!
    at('box', um + w * 0.48, cd + 0.06, cy + 0.95, 0.44, 0.56, 0.14, [0.86, 0.16, 0.20]);
    // Freestanding circular lollipop 24-JAM pole sign + bistro/moto forecourt
    if (rClrR > 1.75) {
      const [lx, lz] = P(um + w * 0.44, Math.min(1.55, rClrR - 0.65));
      add('lollipop', lx, mh, lz, ang, 1, 1, 1, [0.84, 0.16, 0.18]);
      if (rClrR > 2.4 && q(46) < 0.65) {
        const [mx, mz] = P(um - w * 0.15, Math.min(1.95, rClrR - 0.9));
        add('motoPark', mx, mh, mz, ang - 0.12, 0.95, 0.95, 0.95, [1, 1, 1]);
      }
    }
    if (nF) {
      at('box', um, 0.03, mh + GF + 1.45, w - 0.02, Math.max(0.2, y1 - mh - GF - 1.45), 0.16, CHOC);
      for (let f = 1; f < nF; f++) {
        const yb = mh + GF + f * fl;
        at('win', um, 0.23, yb + 0.55, w * 0.72, fl * 0.52, 1, DARK);
      }
    }
  } else if (kit === 'janji_jiwa') {
    /* ======================================================================
       5) JANJI JIWA / JIWA TOAST (ARDAYA architect photo!):
          Full 2nd-floor matte-black vertical steel-slat cage + floating white
          signage, dark steel truss downlight canopy, raised dark-brick terrace
          with perforated railing + steps + parked scooters!
       ====================================================================== */
    const cd = Math.min(1.55, maxCan), cy = mh + GF - 0.15;
    at('box', um, 0.03, mh, w - 0.02, GF, 0.16, [0.14, 0.14, 0.16]);
    at('winShop', um + w * 0.04, 0.22, mh + 0.55, w * 0.76, GF - 0.85, 1, WARM_WIN);
    // Dark steel truss canopy overhanging raised terrace
    at('box', um, 0.04, cy, w - 0.02, 0.14, cd, [0.15, 0.16, 0.18]);
    // Raised black-brick terrace plinth on left + concrete entry stairs on right!
    if (rClrR > 1.75) {
      const td = Math.min(1.45, rClrR - 0.65);
      at('box', um - w * 0.16, 0.04, mh, w * 0.56, 0.65, td, [0.24, 0.25, 0.27]); // dark brick plinth
      at('grille', um - w * 0.16, td + 0.02, mh + 0.65, w * 0.54, 0.82, 1, DARK); // perforated steel railing
      at('box', um + w * 0.30, 0.04, mh, w * 0.32, 0.22, td, [0.64, 0.63, 0.60]); // step 1
      at('box', um + w * 0.30, 0.04, mh + 0.22, w * 0.32, 0.22, td * 0.65, [0.68, 0.67, 0.64]); // step 2
      at('box', um + w * 0.30, 0.04, mh + 0.44, w * 0.32, 0.21, td * 0.35, [0.72, 0.71, 0.68]); // step 3
      if (rClrR > 2.45) {
        const [mx, mz] = P(um - w * 0.22, Math.min(td + 0.68, rClrR - 0.80));
        add('motoPark', mx, mh, mz, ang + 0.25, 0.95, 0.95, 0.95, [1, 1, 1]);
      }
    }
    if (nF) {
      const h2 = y1 - mh - GF;
      at('box', um, 0.03, mh + GF, w - 0.02, h2, 0.16, [0.16, 0.17, 0.19]);
      // Full-height matte-black vertical steel-slat cage secondary skin!
      const nBars = Math.min(9, Math.max(5, Math.floor(w * 1.9)));
      for (let bi = 0; bi < nBars; bi++) {
        const bu = um - w * 0.45 + (w * 0.90) * (bi / Math.max(1, nBars - 1));
        at('box', bu, 0.42, mh + GF + 0.05, 0.055, h2 + (roof ? 0.65 : 0), 0.10, DARK);
      }
      // Projecting horizontal steel cage frame rails
      at('box', um, 0.20, mh + GF + 0.05, w * 0.94, 0.12, 0.36, DARK);
      at('box', um, 0.20, y1 + (roof ? 0.65 : -0.14), w * 0.94, 0.12, 0.36, DARK);
      putBrandAt(um, 0.56, mh + GF + Math.min(1.05, h2 * 0.35), signW * 0.94, signH * 1.05, DARK);
    } else {
      putBrandAt(um, cd + 0.04, cy + 0.14, signW * 0.92, signH * 0.92, DARK);
    }
  } else if (kit === 'fore_coffee') {
    /* ======================================================================
       6) FORE COFFEE (clean Jakarta glass outlet photo!):
          Pure white floor-to-ceiling aluminum mullion storefront with warm
          visible interior, diagonal white struts + dark wood soffit overhang,
          clean bistro seating + palm planter!
       ====================================================================== */
    const cd = Math.min(1.45, maxCan), cy = mh + GF - 0.14;
    at('box', um, 0.03, mh, w - 0.02, GF, 0.14, [0.94, 0.94, 0.91]);
    at('winShop', um, 0.18, mh + 0.08, w * 0.90, GF - 0.26, 1, WARM_WIN);
    // Crisp white vertical mullions flanking glass
    for (const sd of [-0.46, 0.46]) at('box', um + sd * w, 0.14, mh, 0.16, GF + 0.15, 0.26, WHITE);
    // Dark wood soffit overhang + white horizontal trim + diagonal strut brackets
    at('box', um, 0.06, cy, w - 0.02, 0.16, cd, TEAK);
    at('box', um, 0.04, cy + 0.16, w - 0.02, 0.24, cd + 0.08, [0.94, 0.94, 0.92]);
    putBrandAt(um, 0.30, mh + GF * 0.54, signW * 0.80, signH * 0.78, [0.95, 0.95, 0.92]);
    if (rClrR > 1.75) {
      const [bx0, bz0] = P(um - w * 0.22, Math.min(1.25, rClrR - 0.70));
      add('bistro', bx0, mh, bz0, ang, 1, 1, 1, [0.84, 0.76, 0.64]);
      const [px, pz] = P(um + w * 0.34, Math.min(0.95, rClrR - 0.65));
      add('palmPot', px, mh, pz, ang, 0.72, 0.75, 0.72, [1, 1, 1]);
      const [ax, az] = P(um + w * 0.12, Math.min(1.35, rClrR - 0.65));
      add('aframe', ax, mh, az, ang + 0.18, 0.9, 0.9, 0.9, [0.10, 0.42, 0.25]);
    }
    if (nF) {
      at('box', um, 0.03, mh + GF, w - 0.02, y1 - mh - GF, 0.16, [0.94, 0.93, 0.89]);
      for (let f = 0; f < nF; f++) {
        const yb = mh + GF + f * fl;
        at('win', um, 0.23, yb + 0.45, w * 0.78, fl * 0.62, 1, WHITE);
      }
    }
  } else if (kit === 'kopi_tuku') {
    /* ======================================================================
       7) TOKO KOPI TUKU (adaptive neighborhood white gable cafe photo!):
          White plaster storefront, orange terracotta clay-tile rain skirt,
          glowing white cube lightbox on thin black pole, ferns + traffic cone!
       ====================================================================== */
    const cd = Math.min(1.25, maxCan), cy = mh + GF - 0.22;
    at('box', um, 0.03, mh, w - 0.02, GF, 0.16, [0.95, 0.94, 0.91]);
    at('winShop', um, 0.21, mh + 0.08, w * 0.82, GF - 0.44, 1, WARM_WIN);
    // Warm orange terracotta clay-tile projecting rain skirt (tritisan genteng!)
    at('awn', um, 0.04, cy + 0.14, w - 0.02, 1.0, cd, [0.76, 0.38, 0.21]);
    at('box', um, 0.04, cy - 0.04, w - 0.02, 0.10, cd * 0.85, TEAK);
    putBrandAt(um + w * 0.22, 0.28, mh + GF * 0.62, signW * 0.56, signH * 0.86, WHITE);
    if (rClrR > 1.65) {
      // Iconic thin black steel pole with glowing white cube signbox!
      const [cx0, cz0] = P(um - w * 0.40, Math.min(1.15, rClrR - 0.60));
      add('cubeSign', cx0, mh, cz0, ang, 1, 1, 1, [0.96, 0.95, 0.92]);
      // Orange traffic cone on right corner + lush pot!
      const [cnX, cnZ] = P(um + w * 0.38, Math.min(1.05, rClrR - 0.55));
      add('cone', cnX, mh, cnZ, ang, 1, 1, 1, [1, 1, 1]);
      at('pot', um + w * 0.30, 0.55, mh, 1.0, 1.15, 1.0, [1, 1, 1]);
    }
    if (nF) {
      at('box', um, 0.03, mh + GF, w - 0.02, y1 - mh - GF, 0.16, [0.94, 0.93, 0.90]);
      for (let f = 0; f < nF; f++) {
        const yb = mh + GF + f * fl;
        at('win', um, 0.23, yb + 0.55, w * 0.66, fl * 0.52, 1, TEAK);
      }
    }
    if (roof) at('gable', um, 0.03, y1, w - 0.04, Math.min(1.85, w * 0.32), 0.32, [0.94, 0.93, 0.90]);
  } else if (kit === 'warteg_bahari') {
    /* ======================================================================
       8) WARTEG KHARISMA BAHARI (acid lime-green + butter-yellow tiles +
          dual red-on-yellow banners + neon lit vitrine + parked scooters!)
       ====================================================================== */
    const cd = Math.min(1.25, maxCan), cy = mh + GF - 0.16;
    // Butter-yellow ceramic tiled lower facade + acid lime-green door/window trims!
    at('box', um, 0.03, mh, w - 0.02, GF, 0.18, BUTTER);
    at('box', um - w * 0.35, 0.20, mh, w * 0.22, GF - 0.45, 0.08, LIME_W); // green entry door
    at('winShop', um + w * 0.12, 0.22, mh + 0.72, w * 0.64, GF - 1.25, 1, NEON_WIN); // glowing lauk vitrine
    at('box', um + w * 0.12, 0.21, mh + 0.64, w * 0.68, 0.08, 0.12, LIME_W);
    at('box', um + w * 0.12, 0.21, mh + GF - 0.52, w * 0.68, 0.08, 0.12, LIME_W);
    // Bold acid lime-green overhanging fascia box + red-yellow vinyl banner!
    at('box', um, 0.03, cy, w - 0.02, 1.05, Math.min(0.85, cd), LIME_W);
    putBrandAt(um, Math.min(0.85, cd) + 0.04, cy + 0.10, Math.min(w - 0.18, 4.2), signH * 0.96, LIME_W);
    // Lower window promo strip
    at('banner', um + w * 0.12, 0.30, mh + 0.76, w * 0.60, 0.38, 1, [0.84, 0.14, 0.14]);
    if (rClrR > 1.8) {
      const [mx, mz] = P(um - w * 0.06, Math.min(1.45, rClrR - 0.75));
      add('motoPark', mx, mh, mz, ang + 0.35, 0.95, 0.95, 0.95, [1, 1, 1]);
    }
    if (nF) {
      at('box', um, 0.03, mh + GF, w - 0.02, y1 - mh - GF, 0.16, paint);
      for (let f = 0; f < nF; f++) {
        const yb = mh + GF + f * fl;
        at('win', um, 0.23, yb + 0.55, w * 0.72, fl * 0.52, 1, WOOD);
        if (q(34 + f) < 0.5) at('ac', um + w * 0.34, 0.22, yb + 0.45, 1, 1, 1, WHITE);
      }
    }
  } else if (kit === 'sabang_padang') {
    /* ======================================================================
       9) WARUNG SABANG / RM PADANG (projecting lit glass lauk vitrine,
          checkerboard trim, folded brown steel gate, colorful umbul-umbul!)
       ====================================================================== */
    const cd = Math.min(1.45, maxCan), cy = mh + GF - 0.14;
    at('box', um, 0.03, mh, w - 0.02, GF, 0.16, [0.90, 0.89, 0.85]);
    // Checkerboard dark-trim plinth under projecting vitrine
    at('box', um + w * 0.12, 0.18, mh, w * 0.62, 0.78, 0.42, [0.22, 0.22, 0.24]);
    at('winShop', um + w * 0.12, 0.48, mh + 0.78, w * 0.60, GF - 1.20, 1, NEON_WIN); // projecting glass vitrine!
    at('box', um + w * 0.12, 0.18, mh + 0.78, w * 0.62, 0.34, 0.44, [0.95, 0.78, 0.14]); // yellow vitrine band
    // Folded brown corrugated iron gate pushed to left
    at('roll', um - w * 0.36, 0.18, mh, w * 0.22, GF - 0.32, 1, [0.46, 0.30, 0.20]);
    at('awn', um, 0.04, cy + 0.06, w - 0.02, 1, cd, [0.76, 0.14, 0.16]);
    putBrandAt(um, 0.28, cy + 0.18, signW * 0.94, signH * 0.94, brand.c1);
    if (rClrR > 1.65) {
      // Wooden bench + tall vertical umbul-umbul curb banner!
      at('box', um + w * 0.12, Math.min(1.15, rClrR - 0.65), mh, Math.min(1.4, w * 0.42), 0.42, 0.36, WOOD);
      at('banner', um - w * 0.42, Math.min(1.35, rClrR - 0.55), mh + 0.55, 0.42, 2.25, 1, q(47) < 0.5 ? [0.92, 0.18, 0.18] : [0.95, 0.76, 0.12]);
    }
    if (nF) {
      at('box', um, 0.03, mh + GF, w - 0.02, y1 - mh - GF, 0.16, paint);
      for (let f = 0; f < nF; f++) {
        const yb = mh + GF + f * fl;
        at('win', um, 0.23, yb + 0.55, w * 0.74, fl * 0.54, 1, WOOD);
      }
    }
  } else if (kit === 'mixue' || kit === 'modern_mini' || kit === 'bakery_shop' || kit === 'courier_shop' || kit === 'bengkel') {
    /* ======================================================================
       10) MIXUE / LAWSON / FAMILYMART / APOTEK / BAKERY / JNE / BENGKEL
           Distinct storefront architectures per business type!
       ====================================================================== */
    const isBengkel = kit === 'bengkel';
    const isMixue = kit === 'mixue';
    const cd = Math.min(1.65, maxCan), cy = mh + GF - 0.16;
    if (isBengkel) {
      // Wide open rolling-door workshop bay + deep zinc spandek canopy + tires/compressor + A-frame!
      at('roll', um, 0.04, mh + GF * 0.52, w - 0.04, GF * 0.42, 1, [0.32, 0.44, 0.58]); // half-open rolling door!
      at('box', um, 0.03, mh, w - 0.04, GF * 0.54, 0.08, [0.10, 0.11, 0.12]); // dark garage interior
      at('awn', um, 0.03, cy + 0.14, w - 0.02, 1, Math.min(1.75, cd + 0.2), [0.50, 0.54, 0.58]);
      putBrandAt(um, 0.26, cy + 0.22, signW * 0.96, signH * 0.94, brand.c1);
      if (rClrR > 1.75) {
        const [mx, mz] = P(um - w * 0.14, Math.min(1.55, rClrR - 0.75));
        add('motoPark', mx, mh, mz, ang - 0.4, 1, 1, 1, [1, 1, 1]);
        const [ax, az] = P(um + w * 0.36, Math.min(1.45, rClrR - 0.65));
        add('aframe', ax, mh, az, ang, 1, 1, 1, brand.c2);
      }
    } else if (isMixue) {
      // Vibrant red portal framing crisp white glass + vertical corner fin + umbrella/bistro!
      at('box', um, 0.03, mh, w - 0.02, GF, 0.18, brand.c1);
      at('winShop', um, 0.22, mh + 0.12, w * 0.84, GF - 0.42, 1, COOL_WIN);
      at('box', um, 0.04, cy, w - 0.02, 0.24, Math.min(1.15, cd), brand.c1);
      putBrandAt(um, Math.min(1.15, cd) + 0.04, cy + 0.16, signW, signH * 1.04, brand.c1);
      if (rClrR > 2.15) {
        const [ux, uz] = P(um, Math.min(1.55, rClrR - 0.85));
        add('umbrella', ux, mh, uz, ang, 0.82, 0.88, 0.82, [0.90, 0.14, 0.16]);
      }
    } else {
      // Lawson / FamilyMart / Apotek / Holland Bakery / JNE: asymmetric architectural tower fin + clean glass + pylon!
      const finSide = q(65) < 0.5 ? -1 : 1;
      at('box', um + finSide * (w * 0.39), 0.04, mh, w * 0.20, (y1 - mh) + (roof ? 1.45 : 0.3), 0.52, brand.c1);
      at('winShop', um - finSide * (w * 0.11), 0.05, mh + 0.12, w * 0.76, GF - 0.40, 1, kit === 'bakery_shop' ? WARM_WIN : COOL_WIN);
      at('box', um - finSide * (w * 0.11), 0.04, cy, w * 0.76, 0.20, Math.min(1.25, cd), brand.c2);
      putBrandAt(um - finSide * (w * 0.11), 0.34, cy + 0.16, signW * 0.78, signH * 0.92, brand.c1);
      if (rClrR > 1.85) {
        const [px, pz] = P(um + finSide * (w * 0.38), Math.min(1.45, rClrR - 0.65));
        add('pylon', px, mh, pz, ang, 0.55, 3.2, 0.65, brand.c1);
        const [bx0, bz0] = P(um - finSide * (w * 0.26), Math.min(0.90, rClrR - 0.65));
        add('bin', bx0, mh, bz0, ang, 0.9, 0.9, 0.9, brand.c1);
      }
    }
    if (nF) {
      at('box', um, 0.03, mh + GF, w - 0.02, y1 - mh - GF, 0.16, kit === 'bakery_shop' ? CREAM : TRAV);
      for (let f = 0; f < nF; f++) {
        const yb = mh + GF + f * fl;
        at('win', um, 0.23, yb + 0.50, w * 0.74, fl * 0.58, 1, DARK);
        if (q(34 + f) < 0.55) at('ac', um + w * 0.32, 0.22, yb + 0.45, 1, 1, 1, WHITE);
      }
    }
  } else if (kit === 'ruko_modern_2026') {
    /* ======================================================================
       11) RUKO MODERN 2026 (Cibubur / Cideng photo!):
           Sharp minimalist triangular gable roof crown, raw exposed concrete
           panels, floating white-framed dark terracotta roster box, 2F linear
           planter boxes, wide black steel parking canopy, warm interior glow!
       ====================================================================== */
    const cd = Math.min(1.65, maxCan), cy = mh + GF - 0.14;
    at('box', um, 0.03, mh, w - 0.02, GF, 0.16, [0.90, 0.89, 0.86]);
    at('winShop', um, 0.21, mh + 0.10, w * 0.84, GF - 0.36, 1, WARM_WIN);
    // Wide flat black steel canopy with warm timber soffit
    at('box', um, 0.04, cy, w - 0.02, 0.16, cd, SLATE);
    at('box', um, 0.06, cy - 0.06, w * 0.92, 0.06, cd * 0.88, TEAK);
    if (rClrR > 1.65) {
      // Built-in low planter strip + warm bistro or palm pot
      at('box', um - w * 0.22, 0.55, mh, w * 0.42, 0.36, 0.40, WHITE);
      at('box', um - w * 0.22, 0.58, mh + 0.34, w * 0.38, 0.30, 0.32, LEAF);
      const [px, pz] = P(um + w * 0.36, Math.min(1.15, rClrR - 0.65));
      add('palmPot', px, mh, pz, ang, 0.72, 0.78, 0.72, [1, 1, 1]);
    }
    if (nF) {
      const h2 = y1 - mh - GF;
      at('box', um, 0.03, mh + GF, w - 0.02, h2, 0.16, [0.93, 0.93, 0.91]); // crisp white gable wall
      // Raw exposed concrete panel inlay on 2F
      at('box', um, 0.19, mh + GF + 0.25, w * 0.72, Math.max(1.2, h2 - 0.45), 0.10, [0.64, 0.64, 0.62]);
      // Floating white-framed dark terracotta roster box centered on 2F!
      at('box', um, 0.29, mh + GF + 0.65, w * 0.56, Math.min(2.1, fl * 0.66), 0.34, WHITE);
      at('box', um, 0.36, mh + GF + 0.77, w * 0.48, Math.min(1.86, fl * 0.58), 0.30, ROST);
      at('grille', um, 0.67, mh + GF + 0.77, w * 0.46, Math.min(1.84, fl * 0.56), 1, DARK);
      // 2F linear sill green planter strip!
      at('box', um, 0.22, mh + GF + 0.04, w * 0.86, 0.28, 0.38, WHITE);
      at('box', um, 0.26, mh + GF + 0.30, w * 0.80, 0.26, 0.30, LEAF);
      for (let f = 1; f < nF; f++) {
        const yb = mh + GF + f * fl;
        at('win', um, 0.23, yb + 0.45, w * 0.68, fl * 0.56, 1, DARK);
      }
    }
    // Crisp minimalist triangular gable crown!
    if (roof) at('gable', um, 0.03, y1, w - 0.04, Math.min(2.15, w * 0.38), 0.32, [0.93, 0.93, 0.91]);
  } else if (kit === 'ruko_pasar_baru') {
    /* ======================================================================
       12) PASAR BARU COMMERCIAL (Tropic Pasar Baru photo!):
           Ribbed vertical white/silver metal-sheet fascia + deep dark-blue
           painted soffit + brown accordion gates + perpendicular weathered
           lightbox blade sign + potted palms!
       ====================================================================== */
    const cd = Math.min(1.55, maxCan), cy = mh + GF - 0.14;
    at('winShop', um, 0.04, mh + 0.14, w * 0.84, GF - 0.38, 1, WARM_WIN);
    // Brown folded accordion iron gates pushed to left & right sides
    for (const sd of [-1, 1]) at('roll', um + sd * (w * 0.42), 0.06, mh, w * 0.14, GF - 0.22, 1, [0.40, 0.28, 0.20]);
    // Deep dark-blue painted corrugated soffit + tall vertical ribbed silver-white metal fascia!
    at('box', um, 0.03, cy - 0.08, w - 0.02, 0.12, cd, NAVY_S);
    at('box', um, 0.03, cy + 0.04, w - 0.02, 1.08, cd, [0.88, 0.90, 0.92]);
    // Subtle vertical ribs on the metal fascia
    for (let rk = -2; rk <= 2; rk++) at('box', um + rk * (w * 0.19), cd + 0.02, cy + 0.05, 0.04, 1.04, 0.04, [0.74, 0.77, 0.80]);
    // Perpendicular glowing lightbox blade sign projecting off column!
    at('blade', um - w * 0.44, 0.36, cy + 0.15, 0.85, 1.05, 1.0, SIGN[Math.floor(q(16) * SIGN.length)]);
    if (rClrR > 1.7) {
      const [px, pz] = P(um + w * 0.36, Math.min(1.15, rClrR - 0.65));
      add('palmPot', px, mh, pz, ang, 0.68, 0.72, 0.68, [1, 1, 1]);
      if (q(48) < 0.45 && rClrR > 2.3) {
        const [mx, mz] = P(um - w * 0.12, Math.min(1.75, rClrR - 0.85));
        add('motoPark', mx, mh, mz, ang - 0.25, 0.95, 0.95, 0.95, [1, 1, 1]);
      }
    }
    if (nF) {
      at('box', um, 0.03, mh + GF, w - 0.02, y1 - mh - GF, 0.16, paint);
      for (let f = 0; f < nF; f++) {
        const yb = mh + GF + f * fl;
        at('win', um, 0.23, yb + 0.55, w * 0.76, fl * 0.54, 1, WOOD);
        at('box', um, 0.22, yb + 0.55 + fl * 0.54, w * 0.84, 0.12, 0.40, WHITE);
      }
    }
  } else if (kit === 'ruko_peranakan') {
    /* ======================================================================
       13) HERITAGE SENEN / PERANAKAN SHOPHOUSE (Senen photo!):
           Blue timber folding doors, terracotta clay-tile rain eaves between
           1F & 2F, deep shaded 2F loggia with turquoise geometric iron
           balustrade, ventilation roster squares, stepped heritage gable!
       ====================================================================== */
    const cd = Math.min(1.40, maxCan), cy = mh + GF - 0.14;
    // Painted heritage timber folding doors + side shutter window
    at('box', um - w * 0.18, 0.04, mh, w * 0.54, GF - 0.34, 0.10, [0.36, 0.52, 0.62]);
    at('win', um + w * 0.28, 0.04, mh + 0.65, w * 0.32, GF - 1.15, 1, [0.36, 0.52, 0.62]);
    // Terracotta clay-tile sloped rain eaves between 1F and 2F!
    at('awn', um, 0.03, cy + 0.10, w - 0.02, 1.0, cd, [0.74, 0.37, 0.20]);
    if (rClrR > 1.5) at('pot', um + w * 0.36, 0.65, mh, 1.0, 1.15, 1.0, [1, 1, 1]);
    if (nF) {
      at('box', um, 0.03, mh + GF, w - 0.02, y1 - mh - GF, 0.14, paint);
      for (let f = 0; f < nF; f++) {
        const yb = mh + GF + f * fl;
        // Deep shaded 2F loggia recessed shadow box + turquoise decorative iron balustrade!
        at('box', um, 0.18, yb + 0.12, w * 0.86, fl - 0.35, 0.12, [0.09, 0.09, 0.11]);
        at('balc', um, 0.22, yb, w * 0.88, 0.92, 0.66, WHITE);
        at('grille', um, 0.90, yb + 0.14, w * 0.84, 0.78, 1, TURQ);
        // Row of ventilation roster dots above loggia
        for (let rv = -2; rv <= 2; rv++) at('box', um + rv * (w * 0.16), 0.19, yb + fl - 0.38, 0.22, 0.22, 0.08, [0.22, 0.22, 0.22]);
      }
    }
    // Stepped Chinese-Indies / Art-Deco heritage gable parapet + party-wall ridges (sopiana!)
    if (roof) {
      at('gable', um, 0.03, y1, uw - 0.04, Math.min(1.95, uw * 0.35), 0.32, paint);
      at('box', um, 0.03, y1 + Math.min(1.95, uw * 0.35) - 0.15, uw * 0.34, 0.42, 0.36, WHITE);
      at('corn', um, 0.03, y1 + 0.02, uw + 0.04, 0.85, 0.85, WHITE);
    }
  } else {
    /* ======================================================================
       14) RUKO KLASIK JAKARTA 90AN (rolling door + goods + kerangkeng besi +
           corrugated awning + wooden warteg bench + AC + rooftop tank)
       ====================================================================== */
    const cd = Math.min(1.35, maxCan), cy = mh + GF - 0.08 + (q(3) - 0.5) * 0.35;
    if (q(1) < 0.50) at('roll', um, 0.03, mh, w - 0.02, GF - 0.35, 1, ROLLC[Math.floor(q(11) * ROLLC.length)]);
    else {
      at('box', um, 0.03, mh, w - 0.04, GF - 0.35, 0.08, [0.07, 0.07, 0.08]);
      for (let k = 0; k < 3; k++) at('box', um + (k - 1) * w * 0.31, 0.18 + q(12 + k) * 0.42, mh, w * 0.26, 0.48 + q(k + 5) * 0.72, 0.58, GOODS[Math.floor(q(18 + k) * GOODS.length)]);
    }
    at('awn', um, 0.02, cy + 0.22, w - 0.02, 1, cd, AWNC[Math.floor(q(13) * AWNC.length)]);
    if (rClrR > 1.55) {
      at('box', um - w * 0.25, 0.82, mh, 1.35, 0.42, 0.36, WOOD);
      if (q(49) < 0.38 && rClrR > 2.4) {
        const [mx, mz] = P(um + w * 0.15, Math.min(1.85, rClrR - 0.85));
        add('motoPark', mx, mh, mz, ang + 0.15, 0.95, 0.95, 0.95, [1, 1, 1]);
      }
    }
    if (nF) {
      at('box', um, 0.03, mh + GF, w - 0.02, y1 - mh - GF, 0.16, paint);
      if (q(8) < 0.78) at('box', um, 0.21, mh + GF + 0.30, w * 0.76, 0.66, 0.12, SIGN[Math.floor(q(6) * SIGN.length)]);
      for (let f = 0; f < nF; f++) {
        const yb = mh + GF + f * fl, gc = GRC[Math.floor(q(30) * GRC.length)];
        at('balc', um, 0.20, yb, w * 0.90, 1, 0.82, conc);
        at('win', um, 0.23, yb + 0.25, w * 0.64, fl - 0.75, 1, frameC);
        at('grille', um, 1.10, yb + 0.12, w * 0.90, fl - 0.45, 1, gc);
        if (q(34 + f) < 0.6) at('ac', um + w * 0.35, 0.21, yb + 0.45, 1, 1, 1, WHITE);
      }
    }
    if (q(10) < 0.35 && nF) at('blade', um - w * 0.42, 0.34, mh + GF + 0.8, 1, 0.95, 1, SIGN[Math.floor(q(16) * SIGN.length)]);
  }

  // Rooftop parapet + water tank + dish for flat-parapet kits
  if (roof && kit !== 'ruko_peranakan' && kit !== 'ruko_modern_2026' && kit !== 'kopi_tuku') {
    const ph = 0.55 + q(40) * 1.10;
    const pCol = kit === 'kopi_kenangan' ? CHOC : kit === 'janji_jiwa' ? DARK : kit === 'fore_coffee' ? WHITE : paint;
    at('box', um, 0.02, y1, w - 0.02, ph, 0.24, pCol);
    at('corn', um, 0.02, y1 + ph, uw + 0.06, 1, 1, kit === 'kopi_kenangan' ? CREAM : WHITE);
    if (q(50) < 0.42 && deep > 6) {
      const [tx, tz] = P(um + (q(52) - 0.5) * w * 0.4, -2.5);
      if (inSafeRoof(tx, tz, 1.0)) {
        add('stand', tx, y1, tz, ang, 1.25, 1.4, 1.25, [0.4, 0.42, 0.44]);
        add('tank', tx, y1 + 1.4, tz, ang, 1.05, 1.25 + q(53) * 0.35, 1.05, TANK[Math.floor(q(54) * 3)]);
      }
    }
    if (q(51) < 0.18) {
      const [dx0, dz0] = P(um - w * 0.28, -1.4);
      if (inSafeRoof(dx0, dz0, 0.7)) add('dish', dx0, y1, dz0, ang, 1, 1, 1, WHITE);
    }
  } else if (!roof) {
    at('corn', um, 0, y1 - 0.4, uw, 0.8, 0.8, WHITE);
  }
}

/**
 * Emit a complete photo-accurate Standalone QSR / Flagship Commercial building
 * (McDonald's Hayam Wuruk / KFC Kemang / Flagship Kopi Kenangan / Fore Pavilion).
 */
export function emitStandaloneQSR(p) {
  const {
    at, add, P, ang, l, mh, y0, y1, H, brand, rClrR, DARK, WHITE, BRAND_SIGNS,
  } = p;
  const hSpan = Math.max(4.0, y1 - mh);
  const mid = l * 0.5;
  const putBrandAt = (uPos, zOut, yBot, sw, sh2, cabCol) => {
    at('box', uPos, zOut - 0.16, yBot, sw + 0.18, sh2 + 0.12, 0.22, cabCol);
    if (BRAND_SIGNS.length < 24000) {
      const [bx, bz] = P(uPos, zOut + 0.09);
      BRAND_SIGNS.push([bx, yBot + (sh2 + 0.12) * 0.5, bz, ang, sw, sh2, brand.id]);
    }
  };

  if (brand.kit === 'mcdonalds') {
    /* MCDONALD'S HAYAM WURUK JAKARTA PUSAT:
       2-story tinted green-cyan curtain-wall glass cube + wrap-around signature YELLOW
       horizontal spandrel band + dark stone left service shaft + Golden Arches crown +
       tension-rod glass entrance canopy + red overhead Drive-Thru clearance gantry! */
    const glassW = l * 0.76, glassMid = l * 0.58;
    // Dark stone service core shaft on left
    at('box', l * 0.12, 0.03, mh, l * 0.22, hSpan + 0.45, 0.55, [0.22, 0.23, 0.25]);
    // Full-height 2-story tinted curtain-wall glass facade!
    at('winShop', glassMid, 0.06, mh + 0.12, glassW, hSpan - 0.55, 1, [0.46, 0.68, 0.74]);
    // Wrap-around bold McDonald's YELLOW horizontal spandrel band near roofline!
    at('box', glassMid, 0.06, y1 - 1.35, glassW + 0.28, 0.62, 0.52, [0.98, 0.78, 0.10]);
    at('box', glassMid, 0.06, y1 - 0.35, glassW + 0.24, 0.42, 0.44, [0.16, 0.20, 0.18]);
    // Golden Arches crown box centered on top!
    putBrandAt(glassMid, 0.42, y1 + 0.06, Math.min(4.6, glassW * 0.48), 1.38, [0.14, 0.20, 0.18]);
    // Cantilevered glass-and-steel entrance visor canopy + flanking drink banners
    at('box', glassMid, 0.08, mh + 3.65, Math.min(6.4, glassW * 0.55), 0.12, Math.min(2.1, Math.max(1.2, rClrR - 0.8)), [0.36, 0.48, 0.54]);
    if (glassW > 6.5) {
      at('banner', glassMid - glassW * 0.34, 0.22, mh + 0.35, 1.45, Math.min(3.4, hSpan * 0.52), 1, [0.94, 0.66, 0.16]);
      at('banner', glassMid + glassW * 0.34, 0.22, mh + 0.35, 1.45, Math.min(3.4, hSpan * 0.52), 1, [0.58, 0.36, 0.20]);
    }
    // Red overhead Drive-Thru clearance gantry on left side + tall McD Drive-Thru Pylon!
    if (rClrR > 2.2) {
      const [gx, gz] = P(l * 0.08, Math.min(2.2, rClrR - 0.9));
      add('driveThru', gx, mh, gz, ang, 3.6, 3.6, 1, [0.86, 0.14, 0.14]);
      const [px, pz] = P(l * 0.90, Math.min(2.0, rClrR - 0.8));
      add('pylon', px, mh, pz, ang, 0.95, 5.4, 0.95, [0.98, 0.78, 0.10]);
      const [bx0, bz0] = P(glassMid, Math.min(1.55, rClrR - 0.85));
      add('bistro', bx0, mh, bz0, ang, 1.0, 1.0, 1.0, [0.22, 0.24, 0.26]);
    }
    return true;
  }

  if (brand.kit === 'kfc') {
    /* KFC KEMANG JAKARTA:
       Asymmetric towering RED corner signage monolith (+2.2m above roof), curved gray
       vertical-window cladding bay, 3 diagonal rooftop sail fins, 2F balcony railing,
       red outdoor patio umbrellas + tropical palms + Drive-Thru pylon! */
    const towerW = Math.min(4.6, l * 0.32);
    // Asymmetric tall KFC crimson corner tower on right
    at('box', l - towerW * 0.52, 0.04, mh, towerW, hSpan + 2.15, 0.65, [0.80, 0.08, 0.14]);
    at('winShop', l - towerW * 0.52, 0.68, mh + 0.20, towerW * 0.62, hSpan - 0.85, 1, [0.96, 0.86, 0.70]);
    putBrandAt(l - towerW * 0.52, 0.72, y1 + 0.32, Math.min(towerW * 0.88, 3.8), 1.28, [0.80, 0.08, 0.14]);
    // Main facade: crisp light-gray cladding + red frame trim + dark tall windows
    const mainW = l - towerW - 0.2;
    const mainMid = mainW * 0.5;
    at('box', mainMid, 0.04, mh, mainW, hSpan, 0.32, [0.80, 0.81, 0.82]);
    at('box', mainMid, 0.34, y1 - 0.45, mainW + 0.2, 0.45, 0.28, [0.80, 0.08, 0.14]);
    at('winShop', mainMid, 0.36, mh + 0.25, mainW * 0.74, Math.min(3.4, hSpan - 0.8), 1, [0.96, 0.84, 0.64]);
    // Thin steel entrance canopy visor
    at('box', mainMid, 0.34, mh + 3.55, mainW * 0.86, 0.12, Math.min(1.85, Math.max(1.0, rClrR - 0.8)), [0.46, 0.48, 0.52]);
    // 2F cantilevered open terrace railing (if >= 2 floors)
    if (hSpan >= 6.4) {
      at('balc', mainMid * 0.55, 0.34, mh + 3.75, Math.min(5.2, mainW * 0.52), 1.0, 1.35, [0.76, 0.78, 0.80]);
    }
    // 3 iconic diagonal rooftop sail fins!
    for (let fk = 0; fk < 3; fk++) {
      const [fx, fz] = P(mainMid * 0.4 + fk * Math.min(2.2, mainW * 0.24), -0.4);
      add('wedge', fx, y1, fz, ang + Math.PI * 0.5, 0.24, 2.35, 1.25, fk === 1 ? [0.80, 0.08, 0.14] : WHITE);
    }
    // Red patio umbrellas + tropical fan palms + KFC Drive-Thru pylon!
    if (rClrR > 2.2) {
      const [ux, uz] = P(mainMid - 1.4, Math.min(1.85, rClrR - 0.85));
      add('umbrella', ux, mh, uz, ang, 1.05, 1.05, 1.05, [0.84, 0.10, 0.14]);
      const [px, pz] = P(mainMid + 1.6, Math.min(1.65, rClrR - 0.80));
      add('palmPot', px, mh, pz, ang, 1.05, 1.25, 1.05, [1, 1, 1]);
      const [pyX, pyZ] = P(l * 0.10, Math.min(2.0, rClrR - 0.85));
      add('pylon', pyX, mh, pyZ, ang, 0.90, 5.2, 0.90, [0.80, 0.08, 0.14]);
    }
    return true;
  }

  // Flagship standalone Kopi Kenangan or Fore Coffee pavilion
  if (brand.kit === 'kopi_kenangan' || brand.kit === 'fore_coffee') {
    const isKK = brand.kit === 'kopi_kenangan';
    const wallC = isKK ? [0.44, 0.31, 0.25] : [0.94, 0.94, 0.91];
    at('box', mid, 0.04, mh, l - 0.1, hSpan, 0.28, wallC);
    at('winShop', mid, 0.32, mh + 0.14, l * 0.78, Math.min(4.2, hSpan - 0.9), 1, [1.0, 0.80, 0.54]);
    at('box', mid, 0.06, mh + Math.min(4.4, hSpan - 0.6), l, 0.26, Math.min(1.9, Math.max(1.1, rClrR - 0.7)), isKK ? [0.44, 0.31, 0.25] : [0.46, 0.30, 0.17]);
    putBrandAt(mid, 0.42, y1 - 1.35, Math.min(4.8, l * 0.46), 1.18, wallC);
    if (rClrR > 2.2) {
      const [lx, lz] = P(l * 0.14, Math.min(1.85, rClrR - 0.75));
      add(isKK ? 'lollipop' : 'pylon', lx, mh, lz, ang, isKK ? 1.08 : 0.72, isKK ? 1.08 : 3.8, isKK ? 1.08 : 0.72, isKK ? [0.84, 0.16, 0.18] : [0.10, 0.42, 0.25]);
      for (const sd of [-1, 1]) {
        const [ux, uz] = P(mid + sd * Math.min(2.6, l * 0.22), Math.min(1.85, rClrR - 0.85));
        add('umbrella', ux, mh, uz, ang, 0.92, 0.95, 0.92, isKK ? [0.90, 0.86, 0.76] : [0.14, 0.44, 0.26]);
      }
      const [mx, mz] = P(l * 0.84, Math.min(1.95, rClrR - 0.85));
      add('motoPark', mx, mh, mz, ang + 0.15, 1, 1, 1, [1, 1, 1]);
    }
    return true;
  }

  return false;
}

/**
 * Build the 1-draw-call 2048x2560 (4 cols x 5 rows = 20 exact 512x512 cells + 16px gutter pad)
 * photo-accurate Jakarta Brand & Tenant Signage Atlas Texture.
 */
export function buildJakartaBrandAtlas(renderer) {
  const cv = document.createElement('canvas');
  cv.width = 2048;
  cv.height = 2560;
  const c = cv.getContext('2d');
  const cw0 = 512, ch0 = 512, padB = 16;

  const drawCell = (idx, fn) => {
    const col = idx % BRAND_COLS, row = Math.floor(idx / BRAND_COLS);
    const x0 = col * cw0, y0 = row * ch0;
    c.save();
    c.beginPath(); c.rect(x0, y0, cw0, ch0); c.clip();
    c.translate(x0, y0);
    fn(cw0, ch0);
    c.restore();
    // Edge bleed into 16px outer gutter so mipmaps stay locked inside each brand palette
    c.save();
    c.drawImage(cv, x0 + padB, y0 + padB, cw0 - padB * 2, 2, x0, y0, cw0, padB);
    c.drawImage(cv, x0 + padB, y0 + ch0 - padB - 2, cw0 - padB * 2, 2, x0, y0 + ch0 - padB, cw0, padB);
    c.drawImage(cv, x0 + padB, y0 + padB, 2, ch0 - padB * 2, x0, y0, padB, ch0);
    c.drawImage(cv, x0 + cw0 - padB - 2, y0 + padB, 2, ch0 - padB * 2, x0 + cw0 - padB, y0, padB, ch0);
    c.restore();
  };

  const txt = (s, x, y, font, col, align = 'center') => {
    c.fillStyle = col; c.font = font; c.textAlign = align; c.textBaseline = 'middle';
    c.fillText(s, x, y);
  };

  const pill = (x, y, w, h, r) => {
    c.beginPath();
    c.moveTo(x + r, y); c.lineTo(x + w - r, y);
    c.quadraticCurveTo(x + w, y, x + w, y + r); c.lineTo(x + w, y + h - r);
    c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - r); c.lineTo(x, y + r);
    c.quadraticCurveTo(x, y, x + r, y); c.closePath();
  };

  // 0: Indomaret Standar (REAL PHOTO: Full red-blue-yellow tri-stripe + 24 JAM left + off-center white capsule right!)
  drawCell(0, (w, h) => {
    c.fillStyle = '#d92323'; c.fillRect(0, 0, w, h * 0.34);
    c.fillStyle = '#0f56b8'; c.fillRect(0, h * 0.34, w, h * 0.33);
    c.fillStyle = '#f5c71a'; c.fillRect(0, h * 0.67, w, h * 0.33);
    // 24 JAM badge left
    c.fillStyle = '#1b1d22'; c.fillRect(26, h * 0.34, 96, h * 0.32);
    c.strokeStyle = '#f5c71a'; c.lineWidth = 4; c.strokeRect(26, h * 0.34, 96, h * 0.32);
    txt('24', 74, h * 0.45, '900 44px sans-serif', '#f5c71a');
    txt('JAM', 74, h * 0.58, '800 24px sans-serif', '#ffffff');
    // Off-center white beveled capsule right
    pill(144, h * 0.16, 336, h * 0.68, 42);
    c.fillStyle = '#ffffff'; c.fill();
    c.lineWidth = 10; c.strokeStyle = '#d92323'; c.stroke();
    txt('Indomaret', 312, h * 0.52, 'italic 900 62px sans-serif', '#0f56b8');
  });

  // 1: Indomaret Point (REAL PHOTO: tri-stripe + Indomaret capsule + Point badge!)
  drawCell(1, (w, h) => {
    c.fillStyle = '#d92323'; c.fillRect(0, 0, w, h * 0.34);
    c.fillStyle = '#0f56b8'; c.fillRect(0, h * 0.34, w, h * 0.33);
    c.fillStyle = '#f5c71a'; c.fillRect(0, h * 0.67, w, h * 0.33);
    pill(68, h * 0.10, 376, h * 0.50, 34);
    c.fillStyle = '#ffffff'; c.fill();
    c.lineWidth = 8; c.strokeStyle = '#d92323'; c.stroke();
    txt('Indomaret', 256, h * 0.36, 'italic 900 66px sans-serif', '#0f56b8');
    pill(160, h * 0.63, 210, h * 0.28, 20);
    c.fillStyle = '#0f56b8'; c.fill();
    c.lineWidth = 5; c.strokeStyle = '#ffffff'; c.stroke();
    txt('Point', 265, h * 0.78, 'italic 900 54px sans-serif', '#ffffff');
  });

  // 2: Alfamart (REAL PHOTO: red modular panels + yellow & blue bottom stripes!)
  drawCell(2, (w, h) => {
    c.fillStyle = '#d91e24'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#f7cb15'; c.fillRect(0, h * 0.72, w, h * 0.14);
    c.fillStyle = '#0f4fa8'; c.fillRect(0, h * 0.86, w, h * 0.14);
    c.strokeStyle = 'rgba(255,255,255,0.28)'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(w * 0.22, 0); c.lineTo(w * 0.22, h); c.moveTo(w * 0.78, 0); c.lineTo(w * 0.78, h); c.stroke();
    txt('Alfamart', w * 0.5, h * 0.40, '900 94px sans-serif', '#ffffff');
  });

  // 3: Alfamidi
  drawCell(3, (w, h) => {
    c.fillStyle = '#c8161d'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffffff'; c.fillRect(0, h * 0.72, w, h * 0.12);
    c.fillStyle = '#f4c41c'; c.fillRect(0, h * 0.84, w, h * 0.16);
    txt('Alfamidi', w * 0.5, h * 0.40, '900 90px sans-serif', '#ffffff');
  });

  // 4: Kopi Kenangan (REAL PHOTO Ruko Mardani: terracotta-chocolate stucco + white lowercase script + red striped heart!)
  drawCell(4, (w, h) => {
    c.fillStyle = '#6d4c41'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#e8e2d0'; c.fillRect(0, h * 0.88, w, h * 0.12);
    txt('kopi kenangan', w * 0.43, h * 0.48, 'italic 900 50px Georgia, serif', '#ffffff');
    c.fillStyle = '#e02832';
    c.beginPath(); c.arc(w * 0.86, h * 0.44, 46, 0, Math.PI * 2); c.fill();
    txt('♥', w * 0.86, h * 0.47, '900 56px sans-serif', '#ffffff');
  });

  // 5: Janji Jiwa / Jiwa Toast (REAL PHOTO ARDAYA: matte black steel-slat cage + floating white text!)
  drawCell(5, (w, h) => {
    c.fillStyle = '#18191c'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#25272c';
    for (let x = 10; x < w; x += 18) c.fillRect(x, 0, 5, h);
    txt('Janji Jiwa', w * 0.5, h * 0.30, 'italic 800 72px Georgia, serif', '#ffffff');
    txt('jiwa', w * 0.5, h * 0.62, '900 94px sans-serif', '#ffffff');
    txt('t o a s t', w * 0.5, h * 0.83, '700 34px sans-serif', '#d8d6d0');
  });

  // 6: Fore Coffee (REAL PHOTO: pure white clean backdrop + wireframe leaf + lowercase fore!)
  drawCell(6, (w, h) => {
    c.fillStyle = '#f5f5f0'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#115836'; c.fillRect(0, h * 0.86, w, h * 0.14);
    c.strokeStyle = '#115836'; c.lineWidth = 10;
    pill(38, h * 0.22, 108, 170, 38); c.stroke();
    c.beginPath(); c.moveTo(92, h * 0.26); c.lineTo(92, h * 0.60); c.stroke();
    txt('fore', w * 0.62, h * 0.44, '700 124px sans-serif', '#115836');
    txt('C O F F E E', w * 0.62, h * 0.72, '700 28px sans-serif', '#2a6b48');
  });

  // 7: Toko Kopi Tuku (REAL PHOTO: warm white box + simple charcoal cup + TUKU!)
  drawCell(7, (w, h) => {
    c.fillStyle = '#f7f5ef'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#2b2d30'; c.lineWidth = 12;
    c.strokeRect(204, 72, 104, 134);
    c.beginPath(); c.moveTo(190, 72); c.lineTo(322, 72); c.stroke();
    txt('TUKU', w * 0.5, h * 0.68, '900 96px sans-serif', '#2b2d30');
    txt('TOKO KOPI', w * 0.5, h * 0.86, '700 32px sans-serif', '#765038');
  });

  // 8: McDonald's (REAL PHOTO Hayam Wuruk: deep green-charcoal + giant Golden Arches M + yellow bar!)
  drawCell(8, (w, h) => {
    c.fillStyle = '#1b2b22'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffc72c'; c.fillRect(0, h * 0.84, w, h * 0.16);
    c.strokeStyle = '#ffc72c'; c.lineWidth = 34; c.lineCap = 'round';
    c.beginPath();
    c.moveTo(118, h * 0.74); c.quadraticCurveTo(165, h * 0.04, 256, h * 0.52);
    c.quadraticCurveTo(347, h * 0.04, 394, h * 0.74);
    c.stroke();
    txt('McCafé', w * 0.5, h * 0.92, 'italic 900 36px Georgia, serif', '#1b2b22');
  });

  // 9: KFC (REAL PHOTO Kemang: crimson red + bold white slab KFC + 14022!)
  drawCell(9, (w, h) => {
    c.fillStyle = '#c8102e'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h * 0.10); c.fillRect(0, h * 0.90, w, h * 0.10);
    txt('KFC', w * 0.5, h * 0.42, 'italic 900 162px Georgia, serif', '#ffffff');
    txt('PESAN ANTAR 14022', w * 0.5, h * 0.77, '900 36px sans-serif', '#ffe6e6');
  });

  // 10: Mixue
  drawCell(10, (w, h) => {
    c.fillStyle = '#e61c24'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffffff'; c.beginPath(); c.arc(w * 0.17, h * 0.50, 56, 0, Math.PI * 2); c.fill();
    txt('M', w * 0.17, h * 0.53, '900 66px sans-serif', '#e61c24');
    txt('MIXUE', w * 0.60, h * 0.44, '900 88px sans-serif', '#ffffff');
    txt('ICE CREAM & TEA', w * 0.60, h * 0.76, '700 26px sans-serif', '#ffe6e6');
  });

  // 11: Lawson
  drawCell(11, (w, h) => {
    c.fillStyle = '#0e4c9c'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffffff'; c.fillRect(0, h * 0.74, w, h * 0.12);
    c.fillStyle = '#e02840'; c.fillRect(0, h * 0.86, w, h * 0.14);
    txt('LAWSON', w * 0.5, h * 0.42, '900 88px sans-serif', '#ffffff');
  });

  // 12: FamilyMart
  drawCell(12, (w, h) => {
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#149448'; c.fillRect(0, 0, w, h * 0.22);
    c.fillStyle = '#1282cc'; c.fillRect(0, h * 0.78, w, h * 0.22);
    txt('FamilyMart', w * 0.5, h * 0.52, '900 76px sans-serif', '#1282cc');
  });

  // 13: Warteg Kharisma Bahari (REAL PHOTO: acid lime-green border + yellow vinyl + bold red outlined text!)
  drawCell(13, (w, h) => {
    c.fillStyle = '#39c81e'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#f5e232'; c.fillRect(18, 28, w - 36, h - 56);
    c.lineWidth = 8; c.strokeStyle = '#ffffff';
    c.font = '900 58px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.strokeText('WARTEG', w * 0.5, h * 0.24); c.fillStyle = '#d91818'; c.fillText('WARTEG', w * 0.5, h * 0.24);
    c.font = '900 68px sans-serif';
    c.strokeText('KHARISMA', w * 0.5, h * 0.50); c.fillText('KHARISMA', w * 0.5, h * 0.50);
    txt('B A H A R I  ·  24 JAM', w * 0.5, h * 0.76, '900 34px sans-serif', '#0d6e18');
  });

  // 14: RM Padang Sederhana / Sabang (REAL PHOTO: crimson & gold + bold arched lettering!)
  drawCell(14, (w, h) => {
    c.fillStyle = '#a81418'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#f5cb24'; c.fillRect(16, 16, w - 32, h * 0.22); c.fillRect(16, h * 0.78, w - 32, h * 0.16);
    txt('MASAKAN PADANG', w * 0.5, h * 0.15, '900 40px sans-serif', '#961214');
    txt('SEDERHANA', w * 0.5, h * 0.52, '900 66px Georgia, serif', '#ffe26a');
    txt('RM · SABANG JAKARTA', w * 0.5, h * 0.86, '800 30px sans-serif', '#8a1012');
  });

  // 15: Apotek K-24
  drawCell(15, (w, h) => {
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#188e42'; c.fillRect(0, 0, w, h * 0.16); c.fillRect(0, h * 0.84, w, h * 0.16);
    c.fillRect(w * 0.08, h * 0.44, 68, 22); c.fillRect(w * 0.08 + 23, h * 0.44 - 23, 22, 68);
    txt('APOTEK K-24', w * 0.58, h * 0.52, '900 54px sans-serif', '#188e42');
  });

  // 16: Holland Bakery
  drawCell(16, (w, h) => {
    c.fillStyle = '#163a78'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#e8b93a'; c.lineWidth = 10; c.strokeRect(16, 16, w - 32, h - 32);
    txt('Holland Bakery', w * 0.5, h * 0.52, '800 58px Georgia, serif', '#f5cf58');
  });

  // 17: JNE Express
  drawCell(17, (w, h) => {
    c.fillStyle = '#104494'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#d92228'; c.fillRect(0, h * 0.78, w, h * 0.22);
    txt('JNE', w * 0.30, h * 0.44, '900 96px sans-serif', '#ffffff');
    txt('EXPRESS', w * 0.70, h * 0.46, '800 44px sans-serif', '#f5c71a');
  });

  // 18: Bengkel & Ban
  drawCell(18, (w, h) => {
    c.fillStyle = '#12386e'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#f2c21a'; c.fillRect(0, h * 0.72, w, h * 0.28);
    txt('BENGKEL & BAN', w * 0.5, h * 0.38, '900 56px sans-serif', '#ffffff');
    txt('SERVIS · OLI · AKI', w * 0.5, h * 0.86, '900 36px sans-serif', '#12386e');
  });

  // 19: Podium Tenant (GOLD'S GYM / FITNESS — Cosmo Terrace Thamrin City photo!)
  drawCell(19, (w, h) => {
    c.fillStyle = '#24262a'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#d9b23a'; c.fillRect(0, h * 0.82, w, h * 0.18);
    txt("GOLD'S GYM", w * 0.5, h * 0.44, '900 68px sans-serif', '#f0c846');
    txt('FITNESS & WELLNESS', w * 0.5, h * 0.91, '800 28px sans-serif', '#1e2024');
  });

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(16, renderer.capabilities.getMaxAnisotropy());
  return tex;
}
