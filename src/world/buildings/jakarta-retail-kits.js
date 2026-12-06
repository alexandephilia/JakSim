import * as THREE from 'three';
import {
  pickKyaiTapaBrandId, pickKyaiTapaRukoKit,
} from './regional-grammars/kyai-tapa-grammar.js';
import {
  pickSudirmanGatsuBrandId, pickSudirmanGatsuRukoKit,
} from './regional-grammars/sudirman-gatsu-grammar.js';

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
export const BRAND_ROWS = 10;

export const JKT_BRANDS = [
  { id: 0,  re: /indomaret(?!.*point)/i, kit: 'indomaret_std', c1: [0.06, 0.34, 0.72], c2: [0.95, 0.78, 0.10], c3: [0.85, 0.14, 0.14] },
  { id: 1,  re: /indomaret.*point|point coffee/i, kit: 'indomaret_pt', c1: [0.06, 0.34, 0.72], c2: [0.95, 0.78, 0.10], c3: [0.10, 0.54, 0.28] },
  { id: 2,  re: /alfamart/i,             kit: 'alfamart',      c1: [0.85, 0.12, 0.14], c2: [0.96, 0.80, 0.10], c3: [0.06, 0.32, 0.70] },
  { id: 3,  re: /alfamidi/i,             kit: 'alfamart',      c1: [0.78, 0.10, 0.14], c2: [0.95, 0.95, 0.94], c3: [0.95, 0.76, 0.12] },
  { id: 4,  re: /kenangan/i,             kit: 'kopi_kenangan', c1: [0.43, 0.30, 0.25], c2: [0.91, 0.88, 0.81], c3: [0.86, 0.18, 0.20] },
  { id: 5,  re: /janji jiwa|jiwa toast/i,kit: 'janji_jiwa',    c1: [0.13, 0.14, 0.16], c2: [0.92, 0.92, 0.90], c3: [0.48, 0.34, 0.22] },
  { id: 6,  re: /\bfore\b|fore coffee/i, kit: 'fore_coffee',   c1: [0.95, 0.95, 0.92], c2: [0.10, 0.42, 0.25], c3: [0.42, 0.26, 0.16] },
  { id: 7,  re: /tuku|kopi|starbucks/i,  kit: 'kopi_tuku',     c1: [0.94, 0.93, 0.90], c2: [0.74, 0.38, 0.22], c3: [0.22, 0.24, 0.26] },
  { id: 8,  re: /mcdonald|mcd|mccafe/i,  kit: 'mcdonalds',     c1: [0.98, 0.78, 0.12], c2: [0.84, 0.14, 0.14], c3: [0.14, 0.20, 0.18] },
  { id: 9,  re: /\bkfc\b|kentucky/i,     kit: 'kfc',           c1: [0.80, 0.08, 0.14], c2: [0.94, 0.94, 0.92], c3: [0.22, 0.23, 0.26] },
  { id: 10, re: /mixue/i,                kit: 'mixue',         c1: [0.88, 0.12, 0.14], c2: [0.96, 0.96, 0.96], c3: [0.96, 0.76, 0.76] },
  { id: 11, re: /lawson/i,               kit: 'modern_mini',   c1: [0.07, 0.30, 0.68], c2: [0.95, 0.96, 0.98], c3: [0.84, 0.18, 0.24] },
  { id: 12, re: /familymart|family mart/i,kit:'modern_mini',   c1: [0.08, 0.56, 0.30], c2: [0.96, 0.96, 0.96], c3: [0.08, 0.48, 0.80] },
  { id: 13, re: /warteg|bahari/i,        kit: 'warteg_bahari', c1: [0.22, 0.78, 0.12], c2: [0.92, 0.84, 0.26], c3: [0.84, 0.14, 0.14] },
  { id: 14, re: /padang|sederhana|pagi sore|warung|bakmi/i, kit: 'sabang_padang', c1: [0.76, 0.12, 0.14], c2: [0.94, 0.78, 0.18], c3: [0.46, 0.30, 0.20] },
  { id: 15, re: /apotek.*k-?24|\bk-?24\b|guardian|century/i, kit: 'apotek_k24', c1: [0.10, 0.56, 0.26], c2: [0.96, 0.96, 0.94], c3: [0.96, 0.80, 0.12] },
  { id: 16, re: /holland|bakery/i,       kit: 'bakery_shop',   c1: [0.10, 0.26, 0.58], c2: [0.90, 0.72, 0.22], c3: [0.94, 0.90, 0.82] },
  { id: 17, re: /jne|tiki|j&t|pos/i,     kit: 'courier_shop',  c1: [0.08, 0.28, 0.64], c2: [0.84, 0.14, 0.16], c3: [0.95, 0.95, 0.96] },
  { id: 18, re: /bengkel|ban|otomotif|motor/i, kit: 'bengkel', c1: [0.08, 0.24, 0.48], c2: [0.94, 0.76, 0.12], c3: [0.46, 0.48, 0.50] },
  { id: 19, re: /gym|fitness|celebrity/i,kit: 'podium_tenant', c1: [0.18, 0.20, 0.22], c2: [0.86, 0.70, 0.24], c3: [0.92, 0.90, 0.86] },
  { id: 20, re: /\bbca\b|bank central asia/i, kit: 'bank_branch', c1: [0.00, 0.32, 0.61], c2: [0.94, 0.95, 0.97], c3: [0.06, 0.46, 0.82] },
  { id: 21, re: /mandiri/i,              kit: 'bank_branch',   c1: [0.00, 0.24, 0.48], c2: [0.93, 0.94, 0.96], c3: [0.95, 0.72, 0.04] },
  { id: 22, re: /\bbri\b|bank rakyat/i,  kit: 'bank_branch',   c1: [0.00, 0.32, 0.61], c2: [0.94, 0.95, 0.96], c3: [0.95, 0.44, 0.12] },
  { id: 23, re: /\bbni\b|bank negara/i,  kit: 'bank_branch',   c1: [0.00, 0.40, 0.47], c2: [0.94, 0.95, 0.95], c3: [0.94, 0.35, 0.14] },
  { id: 24, re: /kimia farma|apotek/i,   kit: 'apotek_k24',    c1: [0.08, 0.34, 0.66], c2: [0.96, 0.96, 0.95], c3: [0.94, 0.46, 0.10] },
  { id: 25, re: /laundry|binatu|cuci/i,  kit: 'laundry_shop',  c1: [0.10, 0.56, 0.84], c2: [0.95, 0.97, 0.99], c3: [0.96, 0.80, 0.16] },
  { id: 26, re: /ahass|honda|yamaha|astra/i, kit: 'bengkel',   c1: [0.82, 0.10, 0.14], c2: [0.96, 0.96, 0.95], c3: [0.16, 0.17, 0.20] },
  { id: 27, re: /madura|kelontong|sembako|agen/i, kit: 'warung_madura', c1: [0.94, 0.76, 0.10], c2: [0.12, 0.54, 0.24], c3: [0.84, 0.14, 0.14] },
  { id: 28, re: /\batm\b/i,              kit: 'bank_branch',   c1: [0.08, 0.28, 0.58], c2: [0.92, 0.94, 0.96], c3: [0.94, 0.74, 0.14] },
  { id: 29, re: /klinik|clinic|puskesmas|dokter|gigi/i, kit: 'apotek_k24', c1: [0.12, 0.54, 0.44], c2: [0.96, 0.96, 0.94], c3: [0.16, 0.42, 0.72] },
  { id: 30, re: /fotocopy|foto copy|print|atk|digital dimensi|surya|fotoku/i, kit: 'courier_shop', c1: [0.14, 0.36, 0.68], c2: [0.96, 0.82, 0.14], c3: [0.94, 0.94, 0.92] },
  { id: 31, re: /bangunan|material|besi|cat|tb bahagia/i, kit: 'bengkel', c1: [0.76, 0.28, 0.12], c2: [0.92, 0.88, 0.78], c3: [0.24, 0.26, 0.30] },
  // 32..39: Jl. Kyai Tapa, Jakarta Barat Verified Regional Brand Slots (4x10 atlas, 1 draw call!)
  { id: 32, re: /domino/i, kit: 'dominos', c1: [0.02, 0.36, 0.64], c2: [0.84, 0.12, 0.18], c3: [0.96, 0.96, 0.96] },
  { id: 33, re: /shell.*select|deli2go/i, kit: 'shell_select_store', c1: [0.98, 0.80, 0.08], c2: [0.86, 0.11, 0.13], c3: [0.96, 0.96, 0.94] },
  { id: 34, re: /plaza toyota|toyota/i, kit: 'automotive_showroom', c1: [0.82, 0.08, 0.12], c2: [0.94, 0.95, 0.96], c3: [0.20, 0.22, 0.25] },
  { id: 35, re: /gadai|pegadaian/i, kit: 'gadai_shop', c1: [0.00, 0.48, 0.24], c2: [0.96, 0.78, 0.10], c3: [0.95, 0.96, 0.94] },
  { id: 36, re: /upnormal|o good coffee|kopi_mahasiswa/i, kit: 'upnormal_cafe', c1: [0.16, 0.17, 0.19], c2: [0.90, 0.46, 0.12], c3: [0.94, 0.92, 0.86] },
  { id: 37, re: /pos indonesia|pos_indonesia|\btiki\b/i, kit: 'courier_shop', c1: [0.92, 0.38, 0.10], c2: [0.12, 0.19, 0.34], c3: [0.96, 0.96, 0.94] },
  { id: 38, re: /apotek.*medika|usakti.*farma|sehat sejahtera|apotek_medika/i, kit: 'apotek_k24', c1: [0.06, 0.48, 0.36], c2: [0.96, 0.97, 0.96], c3: [0.94, 0.78, 0.14] },
  { id: 39, re: /leumart/i, kit: 'modern_mini', c1: [0.08, 0.34, 0.62], c2: [0.16, 0.66, 0.44], c3: [0.96, 0.96, 0.95] },
];

// Realistic Jakarta street retail distribution weighted across 30 ruko/neighborhood tenant types
const RUKO_POOL = [
  [0, 0.11],  // Indomaret Standar
  [1, 0.04],  // Indomaret Point
  [2, 0.10],  // Alfamart
  [3, 0.03],  // Alfamidi
  [4, 0.06],  // Kopi Kenangan
  [5, 0.05],  // Janji Jiwa
  [6, 0.04],  // Fore Coffee
  [7, 0.03],  // Kopi Tuku
  [10, 0.04], // Mixue
  [11, 0.03], // Lawson
  [12, 0.03], // FamilyMart
  [13, 0.06], // Warteg Kharisma Bahari
  [14, 0.05], // RM Padang / Warung Sabang
  [15, 0.04], // Apotek K-24
  [16, 0.025],// Holland Bakery
  [17, 0.025],// JNE Express
  [18, 0.03], // Bengkel & Ban
  [20, 0.02], // Bank BCA
  [21, 0.02], // Bank Mandiri
  [22, 0.02], // Bank BRI
  [24, 0.02], // Kimia Farma
  [25, 0.04], // Laundry Kiloan
  [26, 0.025],// AHASS Honda Service
  [27, 0.045],// Warung Madura 24 Jam
  [30, 0.02], // Foto Copy & Print
];

export function pickRukoBrand(rName, hVal, zone = 'mixed', regionMeta = null) {
  const hint = regionMeta?.brandHint || '';
  if (hint) {
    const hitH = JKT_BRANDS.find(b => b.re.test(hint));
    if (hitH && hitH.kit !== 'mcdonalds' && hitH.kit !== 'kfc' && hitH.kit !== 'podium_tenant') return hitH;
  }
  if (rName) {
    const hit = JKT_BRANDS.find(b => b.re.test(rName));
    if (hit && hit.kit !== 'mcdonalds' && hit.kit !== 'kfc' && hit.kit !== 'podium_tenant') return hit;
  }
  if (regionMeta?.region === 'kyai_tapa' && regionMeta.subzone) {
    const bid = pickKyaiTapaBrandId(regionMeta.subzone, hVal);
    return bid >= 0 ? JKT_BRANDS[bid] : null;
  }
  if (regionMeta?.region === 'sudirman_gatsu' && regionMeta.subzone) {
    const bid = pickSudirmanGatsuBrandId(regionMeta.subzone, hVal);
    return bid >= 0 ? JKT_BRANDS[bid] : null;
  }
  const brandRate = zone === 'cbd' || zone === 'hub' ? 0.56 : zone === 'kampung' ? 0.36 : 0.48;
  if (hVal > brandRate) return null;
  const p = hVal / brandRate;
  let acc = 0;
  for (let i = 0; i < RUKO_POOL.length; i++) {
    acc += RUKO_POOL[i][1];
    if (p <= acc) return JKT_BRANDS[RUKO_POOL[i][0]];
  }
  return JKT_BRANDS[0];
}

export function pickCommercialBrand(rName, hVal, l, H, A, mh = 0, t = '', regionMeta = null) {
  if (mh > 0.5 || H > 18 || H < 3.4 || l < 4.5 || A > 2200) return null;
  if (regionMeta?.brandHint) {
    const hitH = JKT_BRANDS.find(b => b.re.test(regionMeta.brandHint));
    if (hitH) return hitH;
  }
  if (rName) {
    const hit = JKT_BRANDS.find(b => b.re.test(rName));
    if (hit) return hit;
  }
  if (/bank/i.test(t)) return JKT_BRANDS[20 + Math.floor(hVal * 4) % 4];
  if (/clinic|pharmacy/i.test(t)) return hVal < 0.45 ? JKT_BRANDS[15] : hVal < 0.72 ? JKT_BRANDS[24] : JKT_BRANDS[29];
  if (H <= 14.5 && l >= 7.0 && l <= 38 && A >= 70 && A <= 1800) {
    if (hVal < 0.11) return JKT_BRANDS[8];  // McDonald's
    if (hVal < 0.21) return JKT_BRANDS[9];  // KFC
    if (hVal < 0.34) return JKT_BRANDS[0];  // Standalone Indomaret
    if (hVal < 0.44) return JKT_BRANDS[2];  // Standalone Alfamart
    if (hVal < 0.52) return JKT_BRANDS[15]; // Standalone Apotek K-24
    if (hVal < 0.60) return JKT_BRANDS[20 + Math.floor((hVal - 0.52) * 50) % 4]; // Standalone Bank Branch
    if (hVal < 0.67) return JKT_BRANDS[26]; // Standalone AHASS / Bengkel
    if (hVal < 0.72) return JKT_BRANDS[4];  // Kopi Kenangan flagship
    if (hVal < 0.77) return JKT_BRANDS[6];  // Fore Coffee pavilion
  }
  return null;
}

export function pickStandaloneQSR(rName, hVal, l, H, A, mh = 0) {
  const b = pickCommercialBrand(rName, hVal, l, H, A, mh, '');
  return (b && (b.kit === 'mcdonalds' || b.kit === 'kfc' || b.kit === 'kopi_kenangan' || b.kit === 'fore_coffee')) ? b : null;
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

  const regionMeta = p.regionMeta || null;
  const isKyaiTapa = regionMeta?.region === 'kyai_tapa';
  const isSudGatsu = regionMeta?.region === 'sudirman_gatsu';
  const kit = brand
    ? brand.kit
    : isKyaiTapa
      ? pickKyaiTapaRukoKit(regionMeta.subzone, q(77), regionMeta.ktKit)
      : isSudGatsu
        ? pickSudirmanGatsuRukoKit(regionMeta.subzone, q(77), regionMeta.sgKit)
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
  } else if (kit === 'apotek_k24') {
    /* Dedicated inline Apotek K-24 / Kimia Farma / Klinik bay: clinical white + emerald/blue trim + 3D glowing cross! */
    const cd = Math.min(1.55, maxCan), cy = mh + GF - 0.16;
    at('box', um, 0.03, mh, w - 0.02, GF, 0.16, WHITE);
    at('winShop', um, 0.20, mh + 0.12, w * 0.88, GF - 0.36, 1, [0.94, 0.98, 1.00]);
    at('box', um, 0.04, cy, w - 0.02, 0.16, cd, WHITE);
    at('box', um, 0.04, cy + 0.14, w - 0.02, 0.14, cd + 0.04, brand.c1);
    putBrandAt(um, 0.32, cy + 0.24, signW * 0.92, signH * 0.94, WHITE);
    at('pharmCross', um + w * 0.43, 0.18, cy - 0.15, 0.92, 0.92, 0.92, brand.c1);
    if (rClrR > 1.85) {
      const [px, pz] = P(um - w * 0.38, Math.min(1.55, rClrR - 0.65));
      add('pylon', px, mh, pz, ang, 0.54, 3.4, 0.54, brand.c1);
      const [mx, mz] = P(um + w * 0.10, Math.min(1.85, rClrR - 0.85));
      add('motoPark', mx, mh, mz, ang + 0.20, 0.94, 0.94, 0.94, [1, 1, 1]);
    }
    if (nF) {
      at('box', um, 0.03, mh + GF, w - 0.02, y1 - mh - GF, 0.16, WHITE);
      for (let f = 0; f < nF; f++) {
        const yb = mh + GF + f * fl;
        at('win', um, 0.23, yb + 0.55, w * 0.76, fl * 0.54, 1, DARK);
        if (q(34 + f) < 0.6) at('ac', um - w * 0.34, 0.22, yb + 0.45, 1, 1, 1, WHITE);
      }
    }
  } else if (kit === 'bank_branch') {
    /* Inline Bank BCA / Mandiri / BRI / BNI ruko branch: corporate ACP + blue glass + embedded ATM booth + bollards! */
    const cd = Math.min(1.55, maxCan), cy = mh + GF - 0.14;
    at('box', um, 0.03, mh, w - 0.02, GF, 0.16, brand.c2);
    at('winShop', um, 0.20, mh + 0.10, w * 0.86, GF - 0.32, 1, [0.68, 0.82, 0.96]);
    at('box', um, 0.04, cy, w - 0.02, 0.18, cd, brand.c1);
    at('box', um, 0.06, cy - 0.10, w - 0.02, 0.12, cd + 0.04, brand.c3);
    putBrandAt(um, 0.34, cy + 0.20, signW * 0.94, signH * 0.98, brand.c1);
    if (rClrR > 2.25 && w >= 3.8) {
      const [ax, az] = P(um + w * 0.32, 0.08);
      add('atmBooth', ax, mh, az, ang, 0.84, 0.92, 0.84, brand.c1);
      const [bx, bz] = P(um - w * 0.36, Math.min(1.35, rClrR - 0.65));
      add('bollard', bx, mh, bz, ang, 1, 1, 1, [0.76, 0.78, 0.82]);
    }
    if (nF) {
      at('box', um, 0.03, mh + GF, w - 0.02, y1 - mh - GF, 0.16, brand.c2);
      at('box', um - w * 0.40, 0.18, mh + GF, w * 0.16, y1 - mh - GF, 0.22, brand.c1);
      for (let f = 0; f < nF; f++) {
        const yb = mh + GF + f * fl;
        at('win', um + w * 0.06, 0.23, yb + 0.50, w * 0.72, fl * 0.56, 1, DARK);
      }
    }
  } else if (kit === 'laundry_shop') {
    /* Dedicated Laundry Kiloan / Coin Laundry bay: cyan-white facade + visible washer-dryer drums + tariff banner! */
    const cd = Math.min(1.45, maxCan), cy = mh + GF - 0.16;
    at('box', um, 0.03, mh, w - 0.02, GF, 0.16, [0.95, 0.97, 0.99]);
    at('winShop', um, 0.20, mh + 0.14, w * 0.84, GF - 0.42, 1, COOL_WIN);
    at('awn', um, 0.04, cy + 0.06, w - 0.02, 1.0, cd, brand.c1);
    putBrandAt(um, 0.28, cy + 0.18, signW * 0.92, signH * 0.92, brand.c1);
    if (rClrR > 1.55) {
      const [lx, lz] = P(um - w * 0.16, 0.24);
      add('laundryRack', lx, mh, lz, ang, 0.88, 0.92, 0.88, [0.16, 0.62, 0.88]);
      at('banner', um + w * 0.38, Math.min(1.15, rClrR - 0.55), mh + 0.45, 0.48, 1.85, 1, brand.c3);
      if (rClrR > 2.2) {
        const [mx, mz] = P(um + w * 0.20, Math.min(1.65, rClrR - 0.75));
        add('motoSingle', mx, mh, mz, ang + 0.35, 0.95, 0.95, 0.95, [0.16, 0.17, 0.19]);
      }
    }
    if (nF) {
      at('box', um, 0.03, mh + GF, w - 0.02, y1 - mh - GF, 0.16, paint);
      for (let f = 0; f < nF; f++) {
        const yb = mh + GF + f * fl;
        at('win', um, 0.23, yb + 0.55, w * 0.72, fl * 0.52, 1, WHITE);
        at('ac', um + w * 0.34, 0.22, yb + 0.42, 1, 1, 1, WHITE);
      }
    }
  } else if (kit === 'warung_madura') {
    /* Warung Madura 24 Jam / Toko Kelontong: bright yellow-green-red fascia + stacked Aqua gallons & green 3kg LPG! */
    const cd = Math.min(1.45, maxCan), cy = mh + GF - 0.16;
    at('box', um, 0.03, mh, w - 0.02, GF, 0.16, [0.94, 0.92, 0.84]);
    at('box', um, 0.06, mh, w * 0.88, GF * 0.42, 0.28, [0.12, 0.50, 0.24]);
    at('winShop', um, 0.22, mh + GF * 0.40, w * 0.84, GF * 0.46, 1, NEON_WIN);
    at('awn', um, 0.04, cy + 0.08, w - 0.02, 1.0, cd, [0.84, 0.16, 0.16]);
    putBrandAt(um, 0.28, cy + 0.16, signW * 0.94, signH * 0.92, brand.c1);
    if (rClrR > 1.55) {
      const [ax, az] = P(um - w * 0.32, Math.min(0.85, rClrR - 0.65));
      add('aquaLpgStack', ax, mh, az, ang, 0.92, 0.92, 0.92, [1, 1, 1]);
      if (rClrR > 2.2) {
        const [mx, mz] = P(um + w * 0.22, Math.min(1.65, rClrR - 0.75));
        add('motoSingle', mx, mh, mz, ang - 0.28, 0.95, 0.95, 0.95, [0.82, 0.16, 0.16]);
      }
    }
    if (nF) {
      at('box', um, 0.03, mh + GF, w - 0.02, y1 - mh - GF, 0.16, paint);
      for (let f = 0; f < nF; f++) {
        const yb = mh + GF + f * fl;
        at('win', um, 0.23, yb + 0.55, w * 0.72, fl * 0.52, 1, WOOD);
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
      // Wide open rolling-door workshop bay + deep zinc spandek canopy + tireRack/oil drum/compressor + A-frame!
      at('roll', um, 0.04, mh + GF * 0.52, w - 0.04, GF * 0.42, 1, [0.32, 0.44, 0.58]); // half-open rolling door!
      at('box', um, 0.03, mh, w - 0.04, GF * 0.54, 0.08, [0.10, 0.11, 0.12]); // dark garage interior
      at('awn', um, 0.03, cy + 0.14, w - 0.02, 1, Math.min(1.85, cd + 0.25), [0.50, 0.54, 0.58]);
      putBrandAt(um, 0.26, cy + 0.22, signW * 0.96, signH * 0.94, brand.c1);
      if (rClrR > 1.75) {
        const [tx, tz] = P(um - w * 0.28, Math.min(0.95, rClrR - 0.72));
        add('tireRack', tx, mh, tz, ang, 0.88, 0.88, 0.88, brand.c1);
        const [mx, mz] = P(um + w * 0.14, Math.min(1.65, rClrR - 0.75));
        add('motoPark', mx, mh, mz, ang - 0.4, 0.96, 0.96, 0.96, [1, 1, 1]);
        const [ax, az] = P(um + w * 0.38, Math.min(1.45, rClrR - 0.65));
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
  } else if (kit === 'kyai_tapa_90s_ruko' || kit === 'gadai_shop' || kit === 'upnormal_cafe' || kit === 'dominos') {
    /* ======================================================================
       14) JL. KYAI TAPA 1988-2005 ARTERIAL BOULEVARD RUKO + REGIONAL CHAINS:
           Deep galvanized steel-pipe spandek awning, folded harmonika iron
           gate flanking bright storefront glass, patchy per-bay ACP renovation
           vs weathered plaster upper floors, concrete eyebrow sunshades,
           security grilles, clustered outdoor AC units, & split-tenant signage!
       ====================================================================== */
    const cd = Math.min(3.05, Math.max(1.25, maxCan + 0.35));
    const cy = mh + GF - 0.14;
    const isCafe = kit === 'upnormal_cafe';
    const isGadai = kit === 'gadai_shop';
    const isDom = kit === 'dominos';
    const hasAcpRenov = isCafe || isGadai || isDom || q(61) < (regionMeta?.subzone === 'KT-5' ? 0.42 : 0.28);

    // Ground floor: bright interior glass + folded steel harmonika gate bunched at party wall
    at('box', um, 0.02, mh, w - 0.02, 0.16, 0.45, [0.76, 0.74, 0.70]);
    at('winShop', um, 0.05, mh + 0.16, w * 0.86, GF - 0.44, 1, isCafe ? WARM_WIN : COOL_WIN);
    at('roll', um + w * 0.43, 0.08, mh + 0.16, Math.min(0.45, w * 0.12), GF - 0.42, 1, ROLLC[Math.floor(q(11) * ROLLC.length)]);

    // Deep galvanized pipe-truss spandek canopy projecting over scooter forecourt
    const canCol = isCafe ? [0.20, 0.21, 0.23] : isGadai ? [0.06, 0.42, 0.24] : isDom ? [0.04, 0.34, 0.62] : [0.58, 0.61, 0.64];
    at('spandekCanopy', um, 0.03, cy, w - 0.02, 1, cd, canCol);
    if (cd > 1.85) {
      for (const sd of [-1, 1]) at('col', um + sd * (w * 0.45), cd - 0.14, mh, 0.09, cy - mh - 0.08, 0.09, [0.56, 0.58, 0.60]);
    }

    // Tenant fascia board mounted cleanly above canopy lip
    if (brand) {
      putBrandAt(um, 0.30, cy + 0.12, signW, signH * 1.02, brand.c1);
      if (isGadai || isCafe) {
        at('floodArm', um, 0.32, cy + 0.18 + signH, Math.min(w * 0.76, 3.6), 1, 1, [0.95, 0.95, 0.92]);
      }
    } else if (q(8) < 0.82) {
      at('box', um, 0.18, cy + 0.14, w * 0.86, 0.78, 0.16, SIGN[Math.floor(q(6) * SIGN.length)]);
    }

    // Street-edge contextual forecourt micro-props (respecting 2.4m Door-Corridor Invariant!)
    if (rClrR > 1.75) {
      if (isCafe && rClrR > 2.2) {
        const [bx0, bz0] = P(um - w * 0.30, Math.min(1.55, rClrR - 0.75));
        add('bistro', bx0, mh, bz0, ang, 0.92, 0.92, 0.92, [0.22, 0.23, 0.25]);
      } else if (rClrR > 1.95 && q(43) < 0.52) {
        const [ax, az] = P(um + w * 0.36, Math.min(1.35, rClrR - 0.68));
        add('aframe', ax, mh, az, ang + (q(44) - 0.5) * 0.25, 0.96, 0.96, 0.96, brand ? brand.c2 : SIGN[Math.floor(q(14) * SIGN.length)]);
      }
      if (rClrR > 2.45 && q(49) < 0.70) {
        const [mx, mz] = P(um + (isCafe ? w * 0.24 : -w * 0.14), Math.min(2.15, rClrR - 0.85));
        add('motoPark', mx, mh, mz, ang + 0.20 + (q(45) - 0.5) * 0.24, 0.95, 0.95, 0.95, [1, 1, 1]);
      }
    }

    // Upper floors: patchy ACP renovation vs weathered 90s West-Jakarta plaster + concrete eyebrows + clustered ACs
    if (nF) {
      const upperWall = isCafe ? [0.22, 0.23, 0.26]
        : hasAcpRenov ? [0.76, 0.78, 0.80]
        : paint.map(v => v * (0.86 + 0.10 * q(63)));
      at('box', um, 0.03, mh + GF, w - 0.02, y1 - mh - GF, 0.16, upperWall);
      for (let f = 0; f < nF; f++) {
        const yb = mh + GF + f * fl;
        const winH = fl * 0.52;
        at('win', um, 0.22, yb + 0.52, w * 0.78, winH, 1, isCafe ? DARK : frameC);
        // Thin concrete eyebrow sunshade above each window bay
        at('box', um, 0.20, yb + 0.52 + winH + 0.04, w * 0.86, 0.11, 0.44, conc);
        // Narrow utility balcony + security iron grille on alternate bays
        if (!hasAcpRenov && q(28 + f) < 0.68) {
          at('balc', um, 0.20, yb, w * 0.88, 0.92, 0.58, conc);
          at('grille', um, 0.80, yb + 0.10, w * 0.86, fl * 0.42, 1, GRC[Math.floor(q(30 + f) * GRC.length)]);
        }
        // Dense West-Jakarta split AC outdoor units (staggered left/right!)
        if (q(34 + f) < 0.78) {
          const acSide = ((f + Math.floor(q(39) * 2)) % 2 === 0) ? 0.34 : -0.34;
          at('ac', um + w * acSide, 0.22, yb + 0.40, 1, 1, 1, WHITE);
        }
      }
    }
    if (q(10) < 0.42 && nF) {
      at('blade', um - w * 0.44, 0.34, mh + GF + 0.75, 0.85, 0.95, 0.92, brand ? brand.c1 : SIGN[Math.floor(q(16) * SIGN.length)]);
    }
  } else if (kit === 'student_kos_shophouse') {
    /* ======================================================================
       15) DR. SUSILO / TAWAKAL STUDENT SHOPHOUSE & KOS-KOSAN HYBRID:
           Ground-floor open print/laundry/warung/kopi bay with low spandek
           canopy, A-frame tariff sign, laundry rack / scooter bays; upper 2F-3F
           continuous steel-railing kos corridor, compact room windows,
           clustered split ACs, & student drying laundry!
       ====================================================================== */
    const cd = Math.min(2.35, Math.max(1.15, maxCan + 0.20));
    const cy = mh + Math.min(3.35, GF - 0.10);
    at('box', um, 0.02, mh, w - 0.02, 0.14, 0.40, [0.78, 0.76, 0.72]);
    at('winShop', um, 0.04, mh + 0.14, w * 0.84, Math.max(2.3, cy - mh - 0.30), 1, q(19) < 0.5 ? NEON_WIN : COOL_WIN);
    at('spandekCanopy', um, 0.02, cy, w - 0.02, 1, cd, AWNC[Math.floor(q(13) * AWNC.length)]);
    if (brand) {
      putBrandAt(um, 0.28, cy + 0.08, signW, signH * 0.92, brand.c1);
    } else {
      // Wide student vinyl banner (`PRINT · JILID · KOST · LAUNDRY`)
      at('banner', um, cd - 0.04, cy - 0.52, Math.min(w * 0.86, 3.6), 0.56, 1, SIGN[Math.floor(q(6) * SIGN.length)]);
    }
    if (rClrR > 1.65) {
      const [ax, az] = P(um - w * 0.34, Math.min(1.25, rClrR - 0.65));
      add('aframe', ax, mh, az, ang + 0.12, 0.92, 0.92, 0.92, brand ? brand.c2 : [0.95, 0.80, 0.14]);
      if (rClrR > 2.25 && q(46) < 0.78) {
        const [mx, mz] = P(um + w * 0.16, Math.min(1.95, rClrR - 0.80));
        add('motoPark', mx, mh, mz, ang + 0.26, 0.94, 0.94, 0.94, [1, 1, 1]);
      }
    }
    if (nF) {
      at('box', um, 0.03, mh + GF, w - 0.02, y1 - mh - GF, 0.16, paint);
      for (let f = 0; f < nF; f++) {
        const yb = mh + GF + f * fl;
        // Exterior student kos corridor balcony + hollow-steel railing
        at('balc', um, 0.18, yb, w * 0.94, 0.92, 0.92, [0.74, 0.72, 0.68]);
        at('grille', um, 1.08, yb + 0.12, w * 0.92, 0.88, 1, DARK);
        // Twin compact kos room windows side-by-side
        const nWin = w > 4.2 ? 2 : 1;
        for (let wi = 0; wi < nWin; wi++) {
          const wu = um + (nWin === 2 ? (wi === 0 ? -w * 0.22 : w * 0.22) : 0);
          at('win', wu, 0.22, yb + 0.58, nWin === 2 ? w * 0.34 : w * 0.62, fl * 0.46, 1, WOOD);
        }
        // Dense student AC units + hanging kos laundry!
        if (q(34 + f) < 0.84) at('ac', um + w * 0.36, 0.22, yb + 0.42, 1, 1, 1, WHITE);
        if (q(55 + f) < 0.56) at('cloth', um - w * 0.12, 0.72, yb + 0.14, Math.min(w * 0.58, 2.2), 1, 1, [1, 1, 1]);
      }
    }
  } else if (kit === 'senopati_boutique') {
    /* ======================================================================
       16) SENOPATI / KEBAYORAN BARU BOUTIQUE F&B VILLA (SG-5 Sudirman South):
           Converted upscale residential-to-dining frontage: matte oat or
           charcoal plaster shell, warm 3000K recessed black-steel glazing,
           slim matte-black architectural awning, vertical teak louver screen,
           minimalist brass/dark plaque (ZERO cluttered banners/rolling doors!),
           & curated sidewalk bistro/planter terrace!
       ====================================================================== */
    const darkShell = q(15) < 0.38;
    const shellCol = darkShell ? [0.22, 0.23, 0.25] : [0.89, 0.86, 0.80];
    const cd = Math.min(1.55, Math.max(0.85, maxCan));
    const cy = mh + Math.min(3.55, GF - 0.18);
    // Raised travertine/andesite entry plinth + recessed warm hospitality glazing
    at('box', um, 0.02, mh, w - 0.02, 0.24, 0.52, darkShell ? ANDESITE : TRAV);
    at('winShop', um, 0.04, mh + 0.24, w * 0.90, Math.max(2.4, cy - mh - 0.36), 1, WARM_WIN);
    // Matte-black steel framing pilasters & slim cantilevered steel blade canopy
    for (const sd of [-1, 1]) at('box', um + sd * (w * 0.46), 0.08, mh + 0.24, 0.14, cy - mh - 0.24, 0.18, DARK);
    at('box', um, 0.02, cy, w - 0.02, 0.11, cd, DARK);
    at('box', um, 0.02, cy - 0.04, w - 0.08, 0.05, Math.max(0.45, cd - 0.12), TEAK);
    // Minimalist architectural fascia plaque or brand emblem
    if (brand) {
      putBrandAt(um, 0.24, cy + 0.14, Math.min(w * 0.62, 2.8), Math.min(0.76, signH * 0.84), DARK);
    } else {
      at('box', um, 0.16, cy + 0.16, Math.min(w * 0.48, 2.1), 0.48, 0.12, darkShell ? TRAV : DARK);
    }
    // Sidewalk bistro seating + lush planter pot (strictly respecting door clearance)
    if (rClrR > 1.85) {
      const [bx0, bz0] = P(um - w * 0.26, Math.min(1.45, rClrR - 0.72));
      add('bistro', bx0, mh, bz0, ang, 0.96, 0.96, 0.96, darkShell ? TEAK : DARK);
      if (w > 3.6 && rClrR > 2.0) {
        const [px0, pz0] = P(um + w * 0.34, Math.min(1.15, rClrR - 0.65));
        add('palmPot', px0, mh, pz0, ang, 0.75, 0.78, 0.75, LEAF);
      }
    }
    if (nF) {
      at('box', um, 0.03, mh + GF, w - 0.02, y1 - mh - GF, 0.16, shellCol);
      for (let f = 0; f < nF; f++) {
        const yb = mh + GF + f * fl;
        at('win', um, 0.20, yb + 0.42, w * 0.78, fl * 0.56, 1, DARK);
        // Signature Senopati vertical teak-slat architectural louver screen over half bay
        if (q(25 + f) < 0.72) {
          const side = q(29 + f) < 0.5 ? -0.22 : 0.22;
          at('box', um + w * side, 0.28, yb + 0.22, w * 0.44, fl * 0.74, 0.14, TEAK);
        }
        at('box', um, 0.16, yb + fl - 0.14, w * 0.92, 0.12, 0.34, darkShell ? SLATE : CREAM);
      }
    }
  } else if (kit === 'sudirman_office_arcade') {
    /* ======================================================================
       17) SUDIRMAN / BENHIL / KARET / MAMPANG CORPORATE-BELT SHOPHOUSE (SG-1/3/7):
           Modernized CBD backing-pocket ruko serving white-collar employees:
           dark granite base plinth, bright cool-white glass storefront, sleek
           charcoal cantilevered canopy, clean backlit corporate fascia, modern
           cream/cool-grey plastered upper bays with dark ribbon windows & neat
           commuter scooter forecourt.
       ====================================================================== */
    const cd = Math.min(1.85, Math.max(1.05, maxCan));
    const cy = mh + Math.min(3.65, GF - 0.12);
    const bodyCol = q(17) < 0.52 ? [0.90, 0.90, 0.88] : [0.78, 0.81, 0.84];
    at('box', um, 0.02, mh, w - 0.02, 0.22, 0.46, ANDESITE);
    at('winShop', um, 0.04, mh + 0.22, w * 0.92, Math.max(2.4, cy - mh - 0.34), 1, q(19) < 0.65 ? COOL_WIN : WARM_WIN);
    // Clean charcoal-steel flat cantilevered canopy (no rusted corrugated awnings)
    at('box', um, 0.02, cy, w - 0.02, 0.16, cd, SLATE);
    at('box', um, 0.02, cy - 0.05, w - 0.06, 0.06, Math.max(0.55, cd - 0.10), CREAM);
    if (brand) {
      putBrandAt(um, 0.26, cy + 0.18, signW, signH * 0.96, brand.c1);
    } else if (q(8) < 0.78) {
      at('box', um, 0.20, cy + 0.18, w * 0.82, 0.72, 0.16, SIGN[Math.floor(q(6) * SIGN.length)]);
    }
    if (rClrR > 1.85) {
      if (q(41) < 0.46) {
        const [ax, az] = P(um + w * 0.32, Math.min(1.30, rClrR - 0.68));
        add('aframe', ax, mh, az, ang + (q(44) - 0.5) * 0.20, 0.94, 0.94, 0.94, brand ? brand.c2 : SLATE);
      }
      if (rClrR > 2.40 && q(49) < 0.62) {
        const [mx, mz] = P(um - w * 0.12, Math.min(2.05, rClrR - 0.85));
        add('motoPark', mx, mh, mz, ang + 0.18 + (q(45) - 0.5) * 0.20, 0.95, 0.95, 0.95, [1, 1, 1]);
      }
    }
    if (nF) {
      at('box', um, 0.03, mh + GF, w - 0.02, y1 - mh - GF, 0.16, bodyCol);
      for (let f = 0; f < nF; f++) {
        const yb = mh + GF + f * fl;
        at('win', um, 0.22, yb + 0.46, w * 0.82, fl * 0.56, 1, DARK);
        at('box', um, 0.18, yb + fl - 0.16, w * 0.94, 0.14, 0.38, conc);
        if (q(34 + f) < 0.52) at('ac', um + w * 0.36, 0.22, yb + 0.36, 1, 1, 1, WHITE);
      }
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
 * Build the 1-draw-call 32-brand (4 cols x 8 rows) photo-accurate Jakarta Brand & Tenant Signage Atlas.
 * Uses 256x256 crisp cells (1024x2048 total = 8 MB VRAM vs 20 MB before -> 2.5x lighter & 60% more brands!).
 */
export function buildJakartaBrandAtlas(renderer) {
  const cv = document.createElement('canvas');
  const cellSz = 256;
  cv.width = BRAND_COLS * cellSz;   // 1024
  cv.height = BRAND_ROWS * cellSz;  // 2048
  const c = cv.getContext('2d');
  const cw0 = 512, ch0 = 512, padB = 16;
  const sc = cellSz / 512;

  const drawCell = (idx, fn) => {
    const col = idx % BRAND_COLS, row = Math.floor(idx / BRAND_COLS);
    const x0 = col * cellSz, y0 = row * cellSz;
    const pB = Math.round(padB * sc);
    c.save();
    c.beginPath(); c.rect(x0, y0, cellSz, cellSz); c.clip();
    c.translate(x0, y0);
    c.scale(sc, sc);
    fn(cw0, ch0);
    c.restore();
    // Edge bleed into outer gutter so mipmaps stay locked inside each brand palette
    c.save();
    c.drawImage(cv, x0 + pB, y0 + pB, cellSz - pB * 2, 2, x0, y0, cellSz, pB);
    c.drawImage(cv, x0 + pB, y0 + cellSz - pB - 2, cellSz - pB * 2, 2, x0, y0 + cellSz - pB, cellSz, pB);
    c.drawImage(cv, x0 + pB, y0 + pB, 2, cellSz - pB * 2, x0, y0, pB, cellSz);
    c.drawImage(cv, x0 + cellSz - pB - 2, y0 + pB, 2, cellSz - pB * 2, x0 + cellSz - pB, y0, pB, cellSz);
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

  // 20: Bank BCA (crisp corporate navy-blue + clean white BCA wordmark + KCP/ATM badge)
  drawCell(20, (w, h) => {
    c.fillStyle = '#00529b'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffffff'; c.fillRect(0, h * 0.82, w, h * 0.18);
    txt('BCA', w * 0.52, h * 0.46, 'italic 900 132px sans-serif', '#ffffff');
    txt('KCP · GALERI ATM 24 JAM', w * 0.5, h * 0.91, '800 28px sans-serif', '#00529b');
  });

  // 21: Bank Mandiri (deep midnight navy + golden ribbon wave + lowercase mandiri)
  drawCell(21, (w, h) => {
    c.fillStyle = '#003d79'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#f5b800'; c.fillRect(0, h * 0.74, w, h * 0.14);
    c.fillStyle = '#002c58'; c.fillRect(0, h * 0.88, w, h * 0.12);
    txt('mandiri', w * 0.5, h * 0.44, '800 108px sans-serif', '#ffffff');
    txt('CABANG · ATM CENTER', w * 0.5, h * 0.81, '900 28px sans-serif', '#003d79');
  });

  // 22: Bank BRI (cobalt blue + bright orange accent stripe + bold BRI)
  drawCell(22, (w, h) => {
    c.fillStyle = '#00529c'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#f37021'; c.fillRect(0, h * 0.76, w, h * 0.24);
    txt('BRI', w * 0.5, h * 0.42, '900 138px sans-serif', '#ffffff');
    txt('BANK RAKYAT INDONESIA', w * 0.5, h * 0.88, '800 30px sans-serif', '#ffffff');
  });

  // 23: Bank BNI (deep teal + vibrant orange bar + bold BNI)
  drawCell(23, (w, h) => {
    c.fillStyle = '#006677'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#f15a23'; c.fillRect(0, h * 0.76, w, h * 0.24);
    txt('BNI', w * 0.5, h * 0.42, '900 138px sans-serif', '#ffffff');
    txt('MELAYANI NEGERI · ATM', w * 0.5, h * 0.88, '800 30px sans-serif', '#ffffff');
  });

  // 24: Kimia Farma (clinical white + cobalt blue + bright orange pharmacy wave)
  drawCell(24, (w, h) => {
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#1256a8'; c.fillRect(0, 0, w, h * 0.18);
    c.fillStyle = '#f07418'; c.fillRect(0, h * 0.82, w, h * 0.18);
    txt('kimia farma', w * 0.5, h * 0.48, '800 72px sans-serif', '#1256a8');
    txt('APOTEK & KLINIK', w * 0.5, h * 0.70, '800 30px sans-serif', '#f07418');
  });

  // 25: Laundry Kiloan / Coin Laundry (fresh sky-blue + white bubble icon + yellow tariff strip)
  drawCell(25, (w, h) => {
    c.fillStyle = '#1490d8'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#f7cf22'; c.fillRect(0, h * 0.74, w, h * 0.26);
    txt('LAUNDRY', w * 0.5, h * 0.34, '900 84px sans-serif', '#ffffff');
    txt('KILOAN · EXPRESS', w * 0.5, h * 0.58, '800 38px sans-serif', '#d8f2ff');
    txt('CUCI SETRIKA · COIN', w * 0.5, h * 0.87, '900 34px sans-serif', '#0e4a78');
  });

  // 26: AHASS Honda Service (bold crimson red + white stripe + black sub-bar)
  drawCell(26, (w, h) => {
    c.fillStyle = '#cc141b'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffffff'; c.fillRect(0, h * 0.68, w, h * 0.14);
    c.fillStyle = '#1a1c20'; c.fillRect(0, h * 0.82, w, h * 0.18);
    txt('AHASS', w * 0.5, h * 0.38, 'italic 900 118px sans-serif', '#ffffff');
    txt('BENGKEL RESMI HONDA', w * 0.5, h * 0.75, '900 30px sans-serif', '#cc141b');
    txt('SERVIS · SUKU CADANG ASLI', w * 0.5, h * 0.91, '800 26px sans-serif', '#f2f2f0');
  });

  // 27: Warung Madura 24 Jam (iconic bright yellow + green header + bold red lettering)
  drawCell(27, (w, h) => {
    c.fillStyle = '#f5ca18'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#148436'; c.fillRect(0, 0, w, h * 0.24);
    c.fillStyle = '#d61c1c'; c.fillRect(0, h * 0.78, w, h * 0.22);
    txt('TOKO KELONTONG', w * 0.5, h * 0.13, '900 36px sans-serif', '#ffffff');
    txt('WARUNG', w * 0.5, h * 0.44, '900 76px sans-serif', '#d61c1c');
    txt('MADURA', w * 0.5, h * 0.66, '900 72px sans-serif', '#148436');
    txt('BUKA 24 JAM · SEMBAKO', w * 0.5, h * 0.89, '900 32px sans-serif', '#ffe842');
  });

  // 28: Galeri ATM Center
  drawCell(28, (w, h) => {
    c.fillStyle = '#123d7a'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#f4c41c'; c.fillRect(0, h * 0.76, w, h * 0.24);
    txt('ATM CENTER', w * 0.5, h * 0.42, '900 68px sans-serif', '#ffffff');
    txt('BCA · MANDIRI · BRI · BNI', w * 0.5, h * 0.88, '900 30px sans-serif', '#123d7a');
  });

  // 29: Klinik Pratama & Dokter
  drawCell(29, (w, h) => {
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#18886e'; c.fillRect(0, 0, w, h * 0.20); c.fillRect(0, h * 0.80, w, h * 0.20);
    txt('KLINIK PRATAMA', w * 0.5, h * 0.46, '900 52px sans-serif', '#18886e');
    txt('DOKTER UMUM & GIGI', w * 0.5, h * 0.68, '800 30px sans-serif', '#2a5a96');
  });

  // 30: Foto Copy & Digital Print
  drawCell(30, (w, h) => {
    c.fillStyle = '#18509a'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#f5cb20'; c.fillRect(14, 14, w - 28, h * 0.20);
    txt('FOTOCOPY', w * 0.5, h * 0.50, '900 78px sans-serif', '#ffffff');
    txt('PRINT · JILID · ATK', w * 0.5, h * 0.78, '900 38px sans-serif', '#f5cb20');
  });

  // 31: Toko Bangunan / Material
  drawCell(31, (w, h) => {
    c.fillStyle = '#c4441a'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#24262a'; c.fillRect(0, h * 0.74, w, h * 0.26);
    txt('TB · MATERIAL', w * 0.5, h * 0.42, '900 62px sans-serif', '#ffffff');
    txt('SEMEN · CAT · BESI · ALAT', w * 0.5, h * 0.87, '800 30px sans-serif', '#f5cb20');
  });

  // 32: Domino's Pizza (Apartemen Gloria Jl. Kyai Tapa verified!)
  drawCell(32, (w, h) => {
    c.fillStyle = '#006491'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#e31837'; c.fillRect(0, h * 0.76, w, h * 0.24);
    c.fillStyle = '#ffffff'; c.fillRect(34, 62, 74, 74); c.fillStyle = '#e31837'; c.fillRect(34, 140, 74, 74);
    txt("Domino's", w * 0.60, h * 0.40, '900 76px sans-serif', '#ffffff');
    txt('PIZZA · DELIVERY 30 MIN', w * 0.5, h * 0.88, '900 30px sans-serif', '#ffffff');
  });

  // 33: Shell Select / deli2go (Jl. Kyai Tapa No. 261 verified!)
  drawCell(33, (w, h) => {
    c.fillStyle = '#fbce07'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#dd1d21'; c.fillRect(0, h * 0.74, w, h * 0.26);
    c.fillStyle = '#dd1d21'; c.beginPath(); c.arc(w * 0.16, h * 0.38, 52, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#fbce07'; c.beginPath(); c.arc(w * 0.16, h * 0.40, 34, 0, Math.PI * 2); c.fill();
    txt('Shell Select', w * 0.60, h * 0.40, '900 66px sans-serif', '#dd1d21');
    txt('deli2go · COFFEE & SNACKS', w * 0.5, h * 0.87, '800 30px sans-serif', '#ffffff');
  });

  // 34: Plaza Toyota Kyai Tapa (No. 263 verified!)
  drawCell(34, (w, h) => {
    c.fillStyle = '#f4f5f7'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#cc0014'; c.fillRect(0, 0, w, h * 0.16); c.fillRect(0, h * 0.78, w, h * 0.22);
    txt('PLAZA TOYOTA', w * 0.5, h * 0.46, '900 56px sans-serif', '#cc0014');
    txt('KYAI TAPA · SALES · SERVICE · PARTS', w * 0.5, h * 0.89, '800 24px sans-serif', '#ffffff');
  });

  // 35: Pegadaian / Pusat Gadai (KT-5 Roxy north strip verified!)
  drawCell(35, (w, h) => {
    c.fillStyle = '#007a3d'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#f2c419'; c.fillRect(0, h * 0.74, w, h * 0.26);
    txt('PUSAT GADAI', w * 0.5, h * 0.36, '900 62px sans-serif', '#ffffff');
    txt('PEGADAIAN · ELEKTRONIK', w * 0.5, h * 0.60, '800 30px sans-serif', '#d9f99d');
    txt('CAIR CEPAT · RESMI OJK', w * 0.5, h * 0.87, '900 30px sans-serif', '#005a2b');
  });

  // 36: Warunk UPNormal / Kopi Mahasiswa (Dr. Susilo KT-3 verified!)
  drawCell(36, (w, h) => {
    c.fillStyle = '#1f2226'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#e87a1e'; c.fillRect(0, h * 0.76, w, h * 0.24);
    txt('WARUNK', w * 0.5, h * 0.28, '900 48px sans-serif', '#e87a1e');
    txt('UPNORMAL', w * 0.5, h * 0.56, '900 76px sans-serif', '#ffffff');
    txt('KOPI · ROTI · INDOMIE · WIFI', w * 0.5, h * 0.88, '900 28px sans-serif', '#1f2226');
  });

  // 37: Pos Indonesia / TIKI (KT-4 Rawa Bahagia verified!)
  drawCell(37, (w, h) => {
    c.fillStyle = '#f26522'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#1a2b4c'; c.fillRect(0, h * 0.74, w, h * 0.26);
    txt('POS IND', w * 0.5, h * 0.40, '900 84px sans-serif', '#ffffff');
    txt('KANTOR POS · PAKET KILAT', w * 0.5, h * 0.87, '800 28px sans-serif', '#facc15');
  });

  // 38: Apotek Medika / Usakti Farma (KT-4/KT-5 medical cluster verified!)
  drawCell(38, (w, h) => {
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#0c7c59'; c.fillRect(0, 0, w, h * 0.20); c.fillRect(0, h * 0.80, w, h * 0.20);
    c.fillRect(w * 0.08, h * 0.44, 62, 20); c.fillRect(w * 0.08 + 21, h * 0.44 - 21, 20, 62);
    txt('APOTEK MEDIKA', w * 0.58, h * 0.46, '900 48px sans-serif', '#0c7c59');
    txt('OBAT RESEP · ALKES · 24 JAM', w * 0.55, h * 0.68, '800 26px sans-serif', '#1f4e5f');
  });

  // 39: LEUmart / Minimarket Kampus (FK Trisakti KT-4 verified!)
  drawCell(39, (w, h) => {
    c.fillStyle = '#145096'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#22a86e'; c.fillRect(0, h * 0.74, w, h * 0.26);
    txt('LEUmart', w * 0.5, h * 0.42, '900 84px sans-serif', '#ffffff');
    txt('MINIMARKET · KOPI · SNACK', w * 0.5, h * 0.87, '800 28px sans-serif', '#ffffff');
  });

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(16, renderer.capabilities.getMaxAnisotropy());
  return tex;
}
