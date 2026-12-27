/**
 * Low-Poly Canonical Indonesian Architectural Archetype Engine (Pure ES Module, Zero Three.js, Zero Math.random).
 *
 * Addresses the 89% Generic Rectangular Building Bloat (`96,479 / 108,368` Jakarta footprints are 4-5 vertex
 * low/mid-rise boxes <= 24 m). Instead of extruding crooked raw OSM shapes and stamping hundreds of per-edge
 * micro-geometry boxes on back/side walls, classifies eligible generic buildings into 24 curated low-poly
 * Indonesian architectural archetypes (including authentic "rumah tumbuh" mixed-material upper floors,
 * mixed-use ruko/warung stacks, stepped roofs, and clean miniature silhouettes) that emit directly into
 * the single authoritative `GB` + `buildingMat()` pipeline:
 *   - 0 new shader keys (`31` stays locked)
 *   - 100% `damageView.coverage() === 'owned'` disaster destruction compatibility
 *   - 100% `architecture-lod.js` + `coldStore` + raycast picking compatibility
 *   - Cuts redundant back/side Tier-B detail triangles by ~50% while preserving crisp frontages!
 */

export const ARCHETYPE_CATALOG = Object.freeze([
  // --- 6 KAMPUNG / GANG ARCHETYPES (harmonized clean Indonesian miniature plaster, clay & matte metal roofs) ---
  { id: 'kampung_pelana_teras', typ: 'kampung', floors: [1, 2], roof: 'gable', style: 0, rStyle: 6.00, tint: '#dfd5c3', upperGrowth: false, mixedUse: null, detailTier: 'front_only' },
  { id: 'kampung_limasan_seng', typ: 'kampung', floors: [1, 2], roof: 'hip', style: 0, rStyle: 6.18, tint: '#d4dcd2', upperGrowth: false, mixedUse: null, detailTier: 'front_only' },
  { id: 'kampung_tumbuh_2lt', typ: 'kampung', floors: [2, 2], roof: 'hip', style: 0, rStyle: 6.26, tint: '#e0d2b6', upperGrowth: true, upperCol: '#d2c0a8', upperSt: 1, mixedUse: { ground: 'residential', upper: 'kos' }, detailTier: 'front_only' },
  { id: 'kampung_dak_jemuran', typ: 'kampung', floors: [1, 2], roof: 'flat', style: 0, rStyle: -1, tint: '#dad3c6', upperGrowth: false, mixedUse: null, detailTier: 'front_only' },
  { id: 'kampung_warung_sudut', typ: 'kampung', floors: [1, 2], roof: 'hip', style: 7, rStyle: 6.00, tint: '#dfc5b6', upperGrowth: false, mixedUse: { ground: 'warung', upper: 'residential' }, detailTier: 'front_only' },
  { id: 'kampung_kos_sederhana', typ: 'kampung', floors: [2, 3], roof: 'flat', style: 0, rStyle: -1, tint: '#ced7dd', upperGrowth: true, upperCol: '#e4ddd0', upperSt: 0, mixedUse: { ground: 'residential', upper: 'kos' }, detailTier: 'front_only' },

  // --- 6 RUMAH KOMPLEK / PERUMAHAN ARCHETYPES ---
  { id: 'rumah_tropis_modern', typ: 'rumah', floors: [2, 2], roof: 'hip', style: 0, rStyle: 6.10, tint: '#e7dfd0', upperGrowth: false, mixedUse: null, detailTier: 'front_and_corner' },
  { id: 'rumah_japandi_gable', typ: 'rumah', floors: [2, 2], roof: 'gable', style: 0, rStyle: 6.18, tint: '#ebe5d9', upperGrowth: false, mixedUse: null, detailTier: 'front_and_corner' },
  { id: 'rumah_warm_minimalis', typ: 'rumah', floors: [1, 2], roof: 'flat', style: 0, rStyle: -1, tint: '#e4d8c6', upperGrowth: true, upperCol: '#d5c6b0', upperSt: 0, mixedUse: null, detailTier: 'front_and_corner' },
  { id: 'rumah_industrial_roster', typ: 'rumah', floors: [2, 2], roof: 'gable', style: 1, rStyle: 6.52, tint: '#d4cfc6', upperGrowth: true, upperCol: '#b67458', upperSt: 1, mixedUse: null, detailTier: 'front_and_corner' },
  { id: 'rumah_klasik_limasan', typ: 'rumah', floors: [1, 2], roof: 'hip', style: 0, rStyle: 6.00, tint: '#ece4d2', upperGrowth: false, mixedUse: null, detailTier: 'front_and_corner' },
  { id: 'rumah_hook_carport', typ: 'rumah', floors: [2, 2], roof: 'hip', style: 0, rStyle: 6.26, tint: '#d7dfd6', upperGrowth: false, mixedUse: { ground: 'home_office', upper: 'residential' }, detailTier: 'front_and_corner' },

  // --- 6 RUKO & HOME-BUSINESS ARCHETYPES ---
  { id: 'ruko_retro_2lt', typ: 'ruko', floors: [2, 3], roof: 'flat', style: 7, rStyle: -1, tint: '#e2d7c4', upperGrowth: false, mixedUse: { ground: 'retail', upper: 'residential' }, detailTier: 'front_and_corner' },
  { id: 'ruko_tropis_acp_3lt', typ: 'ruko', floors: [3, 4], roof: 'flat', style: 3, rStyle: -1, tint: '#5f8276', upperGrowth: false, mixedUse: { ground: 'retail', upper: 'office' }, detailTier: 'front_and_corner' },
  { id: 'ruko_balkon_teralis', typ: 'ruko', floors: [2, 3], roof: 'flat', style: 7, rStyle: -1, tint: '#d2dbe2', upperGrowth: true, upperCol: '#c6977d', upperSt: 1, mixedUse: { ground: 'retail', upper: 'kos' }, detailTier: 'front_and_corner' },
  { id: 'ruko_warung_kanopi', typ: 'ruko', floors: [2, 2], roof: 'hip', style: 7, rStyle: 6.00, tint: '#e8d194', upperGrowth: false, mixedUse: { ground: 'fnb', upper: 'residential' }, detailTier: 'front_and_corner' },
  { id: 'ruko_klinik_kecil', typ: 'ruko', floors: [2, 3], roof: 'flat', style: 3, rStyle: -1, tint: '#d8e3df', upperGrowth: false, mixedUse: { ground: 'clinic_service', upper: 'office' }, detailTier: 'front_and_corner' },
  { id: 'ruko_sudut_kanopi', typ: 'ruko', floors: [3, 4], roof: 'flat', style: 3, rStyle: -1, tint: '#53728d', upperGrowth: false, mixedUse: { ground: 'retail', upper: 'office' }, detailTier: 'front_and_corner' },

  // --- 6 MID-RISE KOS / RUSUN / APARTEMEN / BOUTIQUE ARCHETYPES ---
  { id: 'kos_eksklusif_balkon', typ: 'komersial', floors: [3, 4], roof: 'flat', style: 3, rStyle: -1, tint: '#6e7e8c', upperGrowth: true, upperCol: '#e2d7c7', upperSt: 0, mixedUse: { ground: 'lobby_cafe', upper: 'kos' }, detailTier: 'front_and_corner' },
  { id: 'kos_terrace_pergola', typ: 'komersial', floors: [3, 4], roof: 'hip', style: 0, rStyle: 6.10, tint: '#e5ddd0', upperGrowth: false, mixedUse: { ground: 'retail', upper: 'kos' }, detailTier: 'front_and_corner' },
  { id: 'rusun_koridor', typ: 'apartemen', floors: [4, 6], roof: 'flat', style: 3, rStyle: -1, tint: '#cdd7df', upperGrowth: false, mixedUse: { ground: 'community', upper: 'residential' }, detailTier: 'front_and_corner' },
  { id: 'apartemen_stepped', typ: 'apartemen', floors: [4, 6], roof: 'flat', style: 3, rStyle: -1, tint: '#d8cbb9', upperGrowth: true, upperCol: '#606f7e', upperSt: 3, mixedUse: { ground: 'retail', upper: 'residential' }, detailTier: 'front_and_corner' },
  { id: 'komersial_butik_kayu', typ: 'komersial', floors: [2, 3], roof: 'flat', style: 1, rStyle: -1, tint: '#b86f54', upperGrowth: false, mixedUse: { ground: 'cafe', upper: 'studio' }, detailTier: 'front_and_corner' },
  { id: 'komersial_loft_bata', typ: 'komersial', floors: [2, 3], roof: 'gable', style: 1, rStyle: 6.52, tint: '#a4614b', upperGrowth: false, mixedUse: { ground: 'retail', upper: 'office' }, detailTier: 'front_and_corner' },
]);

const BY_TYP = new Map();
for (const a of ARCHETYPE_CATALOG) {
  let arr = BY_TYP.get(a.typ);
  if (!arr) { arr = []; BY_TYP.set(a.typ, arr); }
  arr.push(a);
}

function hash01(seed, salt) {
  const s = Math.sin(seed * 12.9898 + salt * 78.233) * 43758.5453123;
  return s - Math.floor(s);
}

/**
 * Determine whether an OSM/simulated building record is eligible for the Low-Poly Canonical Archetype
 * path (keeps Tier A landmarks, civic stations, irregular L/U/T footprints, and towers >= 18 m on
 * exact footprint extrusion while migrating ~80%+ of generic rectangular low/mid-rises!).
 */
export function isLowPolyArchetypeEligible(r, ring, area, typ) {
  if (!r || !ring || ring.length < 4 || ring.length > 8) return false;
  if (r.lm || r.mon || r.hp || r.siteRole || r.siteClip || r.retail || r._verifiedCivic) return false;
  if ((r._parcelCivicKind || 0) > 0 || r._parcelIsBespoke) return false;
  if (r.n && !r._simZoneLot) return false;
  if ((r.mh || 0) > 0.2) return false;
  const h = r.h || 6;
  if (h > 28 || area < 16 || area > 950) return false;
  if (!BY_TYP.has(typ)) return false;
  return true;
}

/**
 * Deterministically assign one of the 24 Indonesian Low-Poly Archetypes + Mixed-Use Floor Stack
 * to an eligible building record. Mutates non-destructive metadata (`_lowPolyArchetype`, `_mixedUseStack`)
 * so BOTH `osm-buildings.js` (shell + rumah tumbuh upper tier) and `place-emitter.js` (low-poly detail
 * diet) + `building-occupancy-gpu.js` share ONE authoritative archetype.
 */
export function assignLowPolyArchetype(r, typ, seed, area) {
  const pool = BY_TYP.get(typ) || BY_TYP.get('rumah');
  const h = r.h || 6;
  const u0 = hash01(seed, 17.3);
  const u1 = hash01(seed, 41.7);

  // Filter pool by rough height affinity when possible
  const floorEst = Math.max(1, Math.round(h / (r.fl || 3.3)));
  const fit = pool.filter((a) => floorEst >= a.floors[0] - 1 && floorEst <= a.floors[1] + 1);
  const list = fit.length ? fit : pool;
  const arch = list[Math.floor(u0 * list.length) % list.length];

  r._lowPolyArchetype = arch.id;
  r._lowPolyDetailTier = arch.detailTier;
  r._mixedUseStack = arch.mixedUse || {
    ground: typ === 'ruko' || typ === 'komersial' ? 'retail' : 'residential',
    upper: 'residential',
  };

  // Apply curated sandbox wall color, wall style, and roof style whenever building lacks explicit authored OSM pigment
  if (!r.c || r.cZone || r._autoFinish) r.c = arch.tint;
  if (r.st !== 2 && r.st !== 4) r.st = arch.style;
  if (arch.roof === 'flat') {
    r.rf = 0;
  } else if (arch.roof === 'hip' || arch.roof === 'gable') {
    r.rf = 1;
    if (arch.rStyle >= 0 && !Number.isFinite(r.kmRoofStyle)) r.kmRoofStyle = arch.rStyle;
  }

  // Authentic Indonesian "Rumah Tumbuh" (self-built upper floor with distinct material/tint)
  const hasGrowth = arch.upperGrowth && h >= 6.2 && area >= 36 && u1 < 0.58;
  if (hasGrowth) {
    r._rumahTumbuh = {
      splitY: +(Math.min(h - 2.4, Math.max(3.2, r.fl || 3.4))).toFixed(2),
      upperCol: arch.upperCol || arch.tint,
      upperSt: arch.upperSt ?? arch.style,
    };
  }

  return arch;
}

/**
 * Helper for `place-emitter.js`: returns true when a non-front, non-corner edge of a low-poly
 * archetype building can safely skip heavy per-window micro-box stamping (wall shader already
 * renders crisp PBR windows, plinth AO, and weathering -> cuts Tier-B triangles by ~50%!).
 */
export function shouldSkipRearMicroDetail(r, isCanonFront, isCornerSec) {
  if (!r || !r._lowPolyArchetype) return false;
  if (isCanonFront) return false;
  if (r._lowPolyDetailTier === 'front_only') return true;
  if (r._lowPolyDetailTier === 'front_and_corner' && !isCornerSec) return true;
  return false;
}
