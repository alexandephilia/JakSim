/**
 * Contextual Multi-Variant Architectural Rooftop Kits (`src/world/buildings/reusable-roof-kits.js`).
 *
 * 6 typology families x 3-4 contextual Jakarta architectural sets (20 distinct variants total),
 * selected deterministically by building typology, height, area, and hash seed.
 * Zero Math.random(), zero new shader keys, strictly contained within `mBox`.
 */

export const REUSABLE_ROOF_KITS = Object.freeze([
  'office_mep_screened',
  'mall_skylight_chiller',
  'apartment_podium_terrace',
  'hotel_lounge_terrace',
  'civic_clean_parapet',
  'ruko_clean_utility',
]);

export const ROOF_KIT_VARIANTS = Object.freeze({
  office_mep_screened: ['office_mep_louver', 'office_solar_deck', 'office_twin_bulkhead', 'office_green_terrace'],
  mall_skylight_chiller: ['mall_skylight_chiller', 'mall_sawtooth_vents', 'mall_dual_atrium', 'mall_plaza_deck'],
  apartment_podium_terrace: ['apt_garden_core', 'apt_sky_pergola', 'apt_dual_utility'],
  hotel_lounge_terrace: ['hotel_timber_pergola', 'hotel_pool_terrace', 'hotel_cabana_deck'],
  civic_clean_parapet: ['civic_screened_pad', 'civic_solar_court', 'civic_clerestory_core'],
  ruko_clean_utility: ['ruko_toren_screen', 'ruko_partial_canopy', 'ruko_ac_parapet'],
});

export function selectReusableRoofKit(typ, H = 12, area = 160) {
  const t = String(typ || '').toLowerCase();
  if (t === 'mall' || t === 'komersial' || /pasar/.test(t)) return 'mall_skylight_chiller';
  if (t === 'apartemen' || t === 'rusunami') return 'apartment_podium_terrace';
  if (t === 'hotel') return 'hotel_lounge_terrace';
  if (t === 'institusi' || t === 'civic' || t === 'masjid' || t === 'gereja' || t === 'sekolah' || t === 'rs') {
    return 'civic_clean_parapet';
  }
  if (t === 'kantor' || (H >= 18 && area >= 220)) return 'office_mep_screened';
  return 'ruko_clean_utility';
}

export function selectReusableRoofVariant(typ, H = 12, area = 160, hs = null) {
  const fam = selectReusableRoofKit(typ, H, area);
  const pool = ROOF_KIT_VARIANTS[fam] || [fam];
  const r = hs ? hs(181) : 0.0;
  const idx = Math.floor(Math.abs(r) * pool.length) % pool.length;
  return { family: fam, variant: pool[idx], index: idx };
}

export function emitReusableRooftopKit({ typ, H, area, mBox, add, DARK, TANK, hs }) {
  if (!mBox || !add) return null;
  const { family, variant } = selectReusableRoofVariant(typ, H, area, hs);
  const mOa = -mBox.ang;
  const mCa = Math.cos(mOa);
  const mSa = Math.sin(mOa);
  const bw = mBox.pw;
  const bd = mBox.pd;
  const put = (u, lu, dy, lv, sx, sy, sz, col) =>
    add(u, mBox.cx + mCa * lu + mSa * lv, H + dy, mBox.cz - mSa * lu + mCa * lv, mOa, sx, sy, sz, col);

  const SLAB = [0.34, 0.36, 0.39];
  const LOUV = [0.43, 0.46, 0.50];
  const CAP = [0.70, 0.72, 0.75];
  const CORE = [0.76, 0.75, 0.72];
  const FAN = [0.62, 0.65, 0.68];
  const GLASS = [0.22, 0.34, 0.44];
  const SOLAR = [0.12, 0.21, 0.35];
  const WOOD = [0.50, 0.36, 0.24];
  const LEAF = [0.22, 0.44, 0.21];
  const WATER = [0.18, 0.48, 0.56];
  const STEEL = [0.56, 0.59, 0.63];
  const tCol = Array.isArray(TANK) && TANK.length
    ? TANK[Math.floor((hs ? hs(182) : 0.2) * TANK.length) % TANK.length]
    : DARK;

  switch (variant) {
    // --- OFFICE (4 contextual variants) ---
    case 'office_mep_louver': {
      put('rbox', 0, 0, 0, bw, 0.18, bd, SLAB);
      put('rbox', 0, 0.18, 0, bw - 0.24, 1.55, bd - 0.24, LOUV);
      put('rbox', 0, 1.73, 0, bw, 0.14, bd, CAP);
      put('rbox', -bw * 0.28, 0.18, 0, Math.max(2.2, bw * 0.34), 2.45, Math.max(2.0, bd * 0.72), CORE);
      if (bw >= 5.0) put('tank', bw * 0.26, 1.87, 0, 1.45, 0.92, 1.45, FAN);
      break;
    }
    case 'office_solar_deck': {
      put('rbox', 0, 0, 0, bw, 0.14, bd, SLAB);
      const nR = bd >= 4.2 ? 2 : 1;
      for (let i = 0; i < nR; i++) {
        const lv = nR === 1 ? 0 : (i === 0 ? -bd * 0.24 : bd * 0.24);
        put('rbox', -bw * 0.12, 0.14, lv, bw * 0.62, 0.34, 1.15, STEEL);
        put('rbox', -bw * 0.12, 0.48, lv, bw * 0.64, 0.10, 1.38, SOLAR);
      }
      put('rbox', bw * 0.34, 0.14, 0, Math.max(1.8, bw * 0.24), 2.15, Math.max(1.8, bd * 0.68), CORE);
      break;
    }
    case 'office_twin_bulkhead': {
      put('rbox', 0, 0, 0, bw, 0.18, bd, SLAB);
      put('rbox', -bw * 0.26, 0.18, -bd * 0.12, Math.max(2.0, bw * 0.32), 2.35, Math.max(1.8, bd * 0.56), CORE);
      put('rbox', bw * 0.22, 0.18, bd * 0.12, Math.max(2.0, bw * 0.34), 1.45, Math.max(1.8, bd * 0.58), LOUV);
      put('tank', bw * 0.14, 1.63, bd * 0.12, 1.05, 0.65, 1.05, FAN);
      put('tank', bw * 0.32, 1.63, bd * 0.12, 1.05, 0.65, 1.05, FAN);
      break;
    }
    case 'office_green_terrace': {
      put('rbox', 0, 0, 0, bw, 0.16, bd, WOOD);
      put('rbox', -bw * 0.26, 0.16, 0, Math.max(2.0, bw * 0.34), 2.10, Math.max(1.8, bd * 0.66), CORE);
      put('rbox', bw * 0.18, 0.16, -bd * 0.26, bw * 0.46, 0.44, Math.max(0.75, bd * 0.22), LEAF);
      put('rbox', bw * 0.18, 0.16, bd * 0.26, bw * 0.46, 0.44, Math.max(0.75, bd * 0.22), LEAF);
      put('rbox', bw * 0.18, 2.24, 0, bw * 0.44, 0.12, bd * 0.52, [0.38, 0.26, 0.18]);
      break;
    }

    // --- MALL / KOMERSIAL (4 contextual variants) ---
    case 'mall_skylight_chiller': {
      put('rbox', 0, 0, 0, bw, 0.18, bd, SLAB);
      put('rbox', -bw * 0.18, 0.18, 0, Math.max(2.2, bw * 0.48), 0.72, Math.max(1.8, bd * 0.68), CAP);
      put('rbox', -bw * 0.18, 0.90, 0, Math.max(2.0, bw * 0.44), 0.14, Math.max(1.6, bd * 0.62), GLASS);
      put('rbox', bw * 0.28, 0.18, 0, Math.max(1.8, bw * 0.28), 1.35, Math.max(1.8, bd * 0.66), LOUV);
      put('tank', bw * 0.28, 1.53, 0, 1.25, 0.72, 1.25, FAN);
      break;
    }
    case 'mall_sawtooth_vents': {
      put('rbox', 0, 0, 0, bw, 0.16, bd, SLAB);
      const nB = bw >= 7.5 ? 3 : 2;
      for (let i = 0; i < nB; i++) {
        const lu = -bw * 0.34 + (bw * 0.68) * (i / Math.max(1, nB - 1));
        put('rbox', lu, 0.16, 0, bw / (nB * 1.45), 0.86, bd * 0.76, LOUV);
        put('rbox', lu + 0.12, 1.02, 0, bw / (nB * 1.55), 0.12, bd * 0.72, GLASS);
      }
      break;
    }
    case 'mall_dual_atrium': {
      put('rbox', 0, 0, 0, bw, 0.16, bd, SLAB);
      for (const s of [-0.24, 0.24]) {
        put('rbox', bw * s, 0.16, 0, bw * 0.36, 0.56, bd * 0.68, CAP);
        put('rbox', bw * s, 0.72, 0, bw * 0.32, 0.12, bd * 0.60, GLASS);
      }
      put('rbox', 0, 0.16, -bd * 0.36, bw * 0.52, 0.95, bd * 0.20, LOUV);
      break;
    }
    case 'mall_plaza_deck': {
      put('rbox', 0, 0, 0, bw, 0.16, bd, CAP);
      put('rbox', -bw * 0.26, 0.16, 0, bw * 0.34, 1.65, bd * 0.66, CORE);
      put('rbox', bw * 0.16, 0.16, 0, bw * 0.44, 0.42, bd * 0.70, LEAF);
      put('tank', -bw * 0.26, 1.81, 0, 1.15, 0.68, 1.15, FAN);
      break;
    }

    // --- APARTMENT (3 contextual variants) ---
    case 'apt_garden_core': {
      put('rbox', 0, 0, 0, bw, 0.16, bd, SLAB);
      put('rbox', -bw * 0.24, 0.16, 0, Math.max(2.0, bw * 0.38), 2.15, Math.max(1.8, bd * 0.68), CORE);
      put('rbox', bw * 0.22, 0.16, 0, Math.max(1.8, bw * 0.42), 0.48, Math.max(1.4, bd * 0.64), LEAF);
      break;
    }
    case 'apt_sky_pergola': {
      put('rbox', 0, 0, 0, bw, 0.16, bd, WOOD);
      put('rbox', -bw * 0.30, 0.16, 0, Math.max(1.8, bw * 0.28), 2.25, Math.max(1.8, bd * 0.64), CORE);
      put('rbox', bw * 0.16, 2.25, 0, bw * 0.48, 0.14, bd * 0.66, DARK);
      put('rbox', bw * 0.16, 0.16, bd * 0.32, bw * 0.46, 0.42, 0.68, LEAF);
      break;
    }
    case 'apt_dual_utility': {
      put('rbox', 0, 0, 0, bw, 0.16, bd, SLAB);
      put('rbox', -bw * 0.22, 0.16, 0, Math.max(2.0, bw * 0.38), 1.95, Math.max(1.8, bd * 0.66), LOUV);
      put('tank', bw * 0.24, 0.16, -bd * 0.18, 1.18, 1.35, 1.18, tCol);
      put('tank', bw * 0.24, 0.16, bd * 0.18, 1.18, 1.35, 1.18, FAN);
      break;
    }

    // --- HOTEL (3 contextual variants) ---
    case 'hotel_timber_pergola': {
      put('rbox', 0, 0, 0, bw, 0.18, bd, WOOD);
      put('rbox', 0, 2.28, 0, bw * 0.74, 0.14, bd * 0.72, [0.42, 0.28, 0.18]);
      put('rbox', -bw * 0.30, 0.18, 0, Math.max(1.8, bw * 0.28), 2.10, Math.max(1.8, bd * 0.62), CORE);
      put('rbox', bw * 0.38, 0.18, 0, Math.max(0.65, bw * 0.12), 0.48, Math.max(1.2, bd * 0.72), LEAF);
      break;
    }
    case 'hotel_pool_terrace': {
      put('rbox', 0, 0, 0, bw, 0.18, bd, CAP);
      put('rbox', bw * 0.10, 0.18, 0, bw * 0.56, 0.22, bd * 0.58, WATER);
      put('rbox', -bw * 0.32, 0.18, 0, Math.max(1.8, bw * 0.24), 2.15, Math.max(1.8, bd * 0.66), CORE);
      put('rbox', bw * 0.10, 0.18, bd * 0.38, bw * 0.54, 0.42, 0.52, LEAF);
      break;
    }
    case 'hotel_cabana_deck': {
      put('rbox', 0, 0, 0, bw, 0.16, bd, WOOD);
      put('rbox', -bw * 0.22, 0.16, 0, bw * 0.36, 1.85, bd * 0.62, CORE);
      put('rbox', bw * 0.24, 0.16, -bd * 0.18, bw * 0.32, 1.15, bd * 0.32, CAP);
      put('rbox', bw * 0.24, 0.16, bd * 0.24, bw * 0.36, 0.44, bd * 0.28, LEAF);
      break;
    }

    // --- CIVIC / INSTITUSI (3 contextual variants) ---
    case 'civic_screened_pad': {
      put('rbox', 0, 0, 0, bw, 0.18, bd, SLAB);
      put('rbox', -bw * 0.20, 0.18, 0, Math.max(2.2, bw * 0.42), 1.95, Math.max(2.0, bd * 0.64), CORE);
      put('rbox', bw * 0.26, 0.18, 0, Math.max(1.6, bw * 0.28), 1.05, Math.max(1.4, bd * 0.56), LOUV);
      break;
    }
    case 'civic_solar_court': {
      put('rbox', 0, 0, 0, bw, 0.16, bd, SLAB);
      put('rbox', -bw * 0.16, 0.16, 0, bw * 0.52, 0.36, bd * 0.62, STEEL);
      put('rbox', -bw * 0.16, 0.52, 0, bw * 0.54, 0.10, bd * 0.64, SOLAR);
      put('rbox', bw * 0.30, 0.16, 0, Math.max(1.8, bw * 0.26), 1.85, Math.max(1.6, bd * 0.58), CORE);
      break;
    }
    case 'civic_clerestory_core': {
      put('rbox', 0, 0, 0, bw, 0.16, bd, SLAB);
      put('rbox', 0, 0.16, 0, bw * 0.68, 1.15, bd * 0.56, CORE);
      put('rbox', 0, 1.31, 0, bw * 0.72, 0.16, bd * 0.60, CAP);
      break;
    }

    // --- RUKO (3 contextual variants) ---
    case 'ruko_partial_canopy': {
      put('rbox', 0, 0, 0, bw, 0.14, bd, SLAB);
      put('rbox', -bw * 0.18, 1.85, 0, bw * 0.54, 0.12, bd * 0.70, STEEL);
      put('rbox', -bw * 0.38, 0.14, -bd * 0.28, 0.14, 1.72, 0.14, DARK);
      put('rbox', -bw * 0.38, 0.14, bd * 0.28, 0.14, 1.72, 0.14, DARK);
      put('tank', bw * 0.28, 0.14, 0, 1.02, 1.22, 1.02, tCol);
      break;
    }
    case 'ruko_ac_parapet': {
      put('rbox', 0, 0, 0, bw, 0.14, bd, SLAB);
      put('rbox', -bw * 0.22, 0.14, 0, Math.max(1.5, bw * 0.44), 1.35, Math.max(1.4, bd * 0.60), CORE);
      put('rbox', bw * 0.22, 0.14, -bd * 0.16, 1.15, 0.85, 0.72, LOUV);
      put('rbox', bw * 0.22, 0.14, bd * 0.16, 1.15, 0.85, 0.72, LOUV);
      break;
    }
    case 'ruko_toren_screen':
    default: {
      put('rbox', 0, 0, 0, bw, 0.16, bd, SLAB);
      put('rbox', -bw * 0.20, 0.16, 0, Math.max(1.5, bw * 0.42), 1.10, Math.max(1.4, bd * 0.58), LOUV);
      put('tank', bw * 0.28, 0.16, 0, 1.08, 1.28, 1.08, tCol);
      break;
    }
  }
  return family;
}
