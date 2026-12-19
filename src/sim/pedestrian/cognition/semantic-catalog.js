/**
 * Semantic Destination & Portal Catalog for Certified Regions.
 *
 * Indexes real building entrance portals from `CITY_INTEL`, civic/park promenades,
 * parking access thresholds, TransJakarta haltes, KAI/KRL rail portals, seats, and
 * cross-region border portals — EVERY anchor verified walkable against `navWorld`.
 */

const GAMBIR_RAW_LANDMARKS = Object.freeze([
  { id: 'monas_pelataran_s',   name: 'Pelataran Monas Selatan',            kind: 'park',    x: -42,  z: -775 },
  { id: 'monas_pelataran_n',   name: 'Pelataran Monas Utara',              kind: 'park',    x: -42,  z: -1045 },
  { id: 'monas_pelataran_e',   name: 'Pelataran Monas Timur',              kind: 'park',    x: 92,   z: -910 },
  { id: 'monas_pelataran_w',   name: 'Pelataran Monas Barat',              kind: 'park',    x: -175, z: -910 },
  { id: 'monas_west_plaza',    name: 'Taman Air Mancur Pesona',            kind: 'park',    x: -265, z: -912 },
  { id: 'monas_taman_pandang', name: 'Taman Pandang Istana',               kind: 'park',    x: -456, z: -1258 },
  { id: 'gambir_forecourt_w',  name: 'Pelataran Barat Stasiun Gambir',     kind: 'station', x: 318,  z: -770 },
  { id: 'gambir_forecourt_e',  name: 'Pelataran Timur Stasiun Gambir',     kind: 'station', x: 392,  z: -740 },
  { id: 'gambir_kfc_plaza',    name: 'KFC & Halte Stasiun Gambir',         kind: 'dining',  x: 312,  z: -726 },
  { id: 'balai_kota_front',    name: 'Trotoar Balai Kota DKI',             kind: 'civic',   x: 92,   z: -338 },
  { id: 'patung_kuda_sw',      name: 'Trotoar Patung Kuda / BI',           kind: 'plaza',   x: -565, z: -315 },
  { id: 'patung_kuda_ne',      name: 'Trotoar Monas Barat Daya',           kind: 'plaza',   x: -462, z: -455 },
  { id: 'istiqlal_plaza',      name: 'Pelataran Masjid Istiqlal',          kind: 'mosque',  x: 425,  z: -1410 },
  { id: 'katedral_front',      name: 'Halaman Gereja Katedral',            kind: 'civic',   x: 590,  z: -1545 },
  { id: 'perpusnas_front',     name: 'Pelataran Perpusnas RI',             kind: 'civic',   x: -185, z: -336 },
  { id: 'petojo_gambir',       name: 'Trotoar Kec. Gambir / Petojo',       kind: 'civic',   x: -860, z: -1420 },
]);

import { isVenueOpenAtHour } from '../../spatial/sim-semantics-runtime.js';

/**
 * Infer realistic Jakarta SimCity archetype for generic OSM `t="yes"` buildings by fusing
 * Multi-Source Evidence (Overture Places + DKI RDTR Zoning) before falling back to geometry priors!
 */
export function inferJakartaBuildingKind(aff, simSemantics = null, hour = 12) {
  if (simSemantics && typeof simSemantics.queryBuildingSemantics === 'function' && Number.isFinite(aff?.x) && Number.isFinite(aff?.z)) {
    const fused = simSemantics.queryBuildingSemantics(aff.x, aff.z, aff.osmId || null, hour);
    if (fused && fused.role) return fused.role;
  }
  const raw = String(aff?.kind || '').toLowerCase();
  if (raw && raw !== 'yes' && raw !== 'building' && raw !== 'generic') return raw;
  const name = String(aff?.name || '');
  if (/kfc|mcd|kopi|cafe|warkop|resto|warung|soto|bakmi|padang|starbucks/i.test(name)) return 'dining';
  if (/stasiun|terminal|halte|bandara/i.test(name)) return 'transit';
  if (/masjid|gereja|katedral|vihara|pura/i.test(name)) return 'civic';
  if (/hotel|apartemen|residence|tower|wisma|menara|gedung|kementerian|bank|kantor|balai/i.test(name)) return 'office';
  if (/sekolah|sma|smp|sd|kampus|universitas/i.test(name)) return 'school';
  if (/mall|plaza|pasar|minimarket|indomaret|alfamart|toko/i.test(name)) return 'retail';
  const h = aff?.h || aff?.height || 10;
  const area = aff?.area || 200;
  if (h >= 22 || area >= 1400) return 'office';
  if (h >= 10 || area >= 550) return 'retail';
  return (Math.abs(Math.round((aff?.x || 0) + (aff?.z || 0))) & 1) === 0 ? 'dining' : 'home';
}

export function createSemanticCatalog(ctx, navWorld, CITY_INTEL) {
  const _snapTmp = { found: false, x: 0, z: 0, y: 0.24, surf: 0, clearanceM: 0 };
  const venues = [];
  const venuesByKind = new Map();

  const _addVenue = (v) => {
    venues.push(v);
    let arr = venuesByKind.get(v.kind);
    if (!arr) { arr = []; venuesByKind.set(v.kind, arr); }
    arr.push(v);
  };

  // 1) Verified building entrance portals inside certified regions
  const allAffs = CITY_INTEL?.items || [];
  for (let i = 0; i < allAffs.length; i++) {
    const aff = allAffs[i];
    if (!aff || aff.destroyed || !Number.isFinite(aff.x) || !Number.isFinite(aff.z)) continue;
    if (!navWorld.isInCertifiedRegion(aff.x, aff.z)) continue;
    const doors = [];
    if (Array.isArray(aff._accessPoints) && aff._accessPoints.length) {
      for (let d = 0; d < aff._accessPoints.length && doors.length < 4; d++) {
        const ap = aff._accessPoints[d];
        const ok = navWorld.findNearestWalkable(ap.outX ?? ap.x, ap.outZ ?? ap.z, 12, 0.45, _snapTmp);
        if (ok.found && navWorld.isInCertifiedRegion(_snapTmp.x, _snapTmp.z)) {
          doors.push({ x: _snapTmp.x, z: _snapTmp.z, y: _snapTmp.y });
        }
      }
    }
    if (!doors.length) {
      const rawX = aff.x + (aff.outX || 0) * 2.0;
      const rawZ = aff.z + (aff.outZ || 1) * 2.0;
      const ok = navWorld.findNearestWalkable(rawX, rawZ, 12, 0.45, _snapTmp);
      if (ok.found && navWorld.isInCertifiedRegion(_snapTmp.x, _snapTmp.z)) {
        doors.push({ x: _snapTmp.x, z: _snapTmp.z, y: _snapTmp.y });
      }
    }
    if (!doors.length) continue;
    const sem = ctx?.simSemantics || null;
    const semHour = ctx?.ENV?.hour ?? 12;
    const fused = sem && typeof sem.queryBuildingSemantics === 'function'
      ? sem.queryBuildingSemantics(aff.x, aff.z, aff.osmId || null, semHour)
      : null;
    const inferredKind = fused?.role || inferJakartaBuildingKind(aff, sem, semHour);
    const resolvedName = (aff.name && aff.name.length > 2)
      ? aff.name
      : (fused?.name || (inferredKind === 'office' ? 'Perkantoran Gambir' : inferredKind === 'dining' ? 'Kuliner Gambir' : inferredKind === 'retail' ? 'Pertokoan Gambir' : 'Gedung Gambir'));
    _addVenue({
      id: aff.id,
      osmId: aff.osmId || `aff_${aff.id}`,
      name: resolvedName,
      kind: inferredKind,
      openH: fused ? fused.openH : 0,
      closeH: fused ? fused.closeH : 24,
      provenance: fused ? fused.provenance : (aff.name ? 'osm_named' : 'prior'),
      doorX: doors[0].x,
      doorZ: doors[0].z,
      doorY: doors[0].y,
      doors,
      aff,
    });
  }

  // 2) Curated certified open-air civic, Monas, station & dining plazas
  const landmarks = [];
  for (let i = 0; i < GAMBIR_RAW_LANDMARKS.length; i++) {
    const lm = GAMBIR_RAW_LANDMARKS[i];
    if (!navWorld.isInCertifiedRegion(lm.x, lm.z)) continue;
    const ok = navWorld.findNearestWalkable(lm.x, lm.z, 18, 0.55, _snapTmp);
    if (ok.found && navWorld.isInCertifiedRegion(_snapTmp.x, _snapTmp.z)) {
      landmarks.push({ ...lm, x: _snapTmp.x, z: _snapTmp.z, y: _snapTmp.y });
    }
  }

  // 3) Verified parking access portals inside certified regions
  const parking = [];
  const rawParked = ctx.WORLD_ANCHORS?.parkedVehicles || [];
  for (let i = 0; i < rawParked.length && parking.length < 64; i++) {
    const pv = rawParked[i];
    if (!pv || !Number.isFinite(pv.x) || !navWorld.isInCertifiedRegion(pv.x, pv.z)) continue;
    const ok = navWorld.findNearestWalkable(pv.x, pv.z, 6.0, 0.4, _snapTmp);
    if (ok.found) {
      parking.push({ bayIdx: i, x: _snapTmp.x, z: _snapTmp.z, y: _snapTmp.y, vehX: pv.x, vehZ: pv.z });
    }
  }

  function pickVenue(kindPref, fromX, fromZ, h, simT, rng, maxDist = 520) {
    let pool = kindPref ? venuesByKind.get(kindPref) : null;
    if (!pool || !pool.length) pool = venues;
    if (!pool.length) return null;
    let best = null, bestScore = Infinity;
    const curHour = ctx?.ENV?.hour ?? 12;
    const tries = Math.min(16, pool.length);
    for (let k = 0; k < tries; k++) {
      const v = pool[Math.floor(rng() * pool.length)];
      if (!v || (v.aff && (v.aff.destroyed || v.aff.burning || v.aff.contaminated))) continue;
      if (h.routeMem && h.routeMem.isPortalFailed(v.id, simT)) continue;
      if (v.aff && CITY_INTEL?.hasFreeCapacity && !CITY_INTEL.hasFreeCapacity(v.aff)) continue;
      const d = Math.hypot(v.doorX - fromX, v.doorZ - fromZ);
      if (d < 16 || d > maxDist) continue;
      const isOpen = isVenueOpenAtHour(v.openH ?? 0, v.closeH ?? 24, curHour);
      const openMul = isOpen ? 1.0 : 3.2;
      const score = d * openMul * (0.75 + rng() * 0.5);
      if (score < bestScore) { bestScore = score; best = v; }
    }
    return best;
  }

  /** Choose nearest verified cross-region border portal (maximizes real live regional flow!). */
  function pickBorderPortal(fromX, fromZ, rng, preferNearest = true) {
    const list = navWorld.borderPortals || [];
    if (!list.length) return null;
    if (!preferNearest) {
      const bp = list[Math.floor(rng() * list.length)];
      return bp?.verified ? bp : null;
    }
    let best = null, bestScore = Infinity;
    for (let i = 0; i < list.length; i++) {
      const bp = list[i];
      if (!bp || !bp.verified) continue;
      const d = Math.hypot(bp.x - fromX, bp.z - fromZ);
      if (d < 18) continue;
      const score = d * (0.85 + rng() * 0.35);
      if (score < bestScore) { bestScore = score; best = bp; }
    }
    return best;
  }

  return {
    venues,
    venuesByKind,
    landmarks,
    parking,
    pickVenue,
    pickBorderPortal,
  };
}
