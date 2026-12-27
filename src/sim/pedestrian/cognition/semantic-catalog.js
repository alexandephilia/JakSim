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
  { id: 'kebon_kacang_core',   name: 'Koridor Gang Kebon Kacang',          kind: 'plaza',   x: -756, z: 186 },
  { id: 'thamrin_sarinah',     name: 'Trotoar Sarinah · Jl. M.H. Thamrin', kind: 'retail',  x: -505, z: 425 },
  { id: 'bundaran_hi_plaza',   name: 'Promenade Bundaran HI',              kind: 'plaza',   x: -492, z: 1090 },
  { id: 'sabang_kuliner',      name: 'Koridor Sabang · Jl. H. Agus Salim', kind: 'dining',  x: -195, z: 375 },
  { id: 'tanah_abang_blok_b',  name: 'Trotoar Pasar Tanah Abang Blok B',   kind: 'retail',  x: -1430, z: 495 },
  { id: 'menteng_gondangdia',  name: 'Koridor Stasiun Gondangdia Menteng', kind: 'station', x: 760,  z: 185 },
  { id: 'scbd_pacific_walk',   name: 'Promenade SCBD · Pacific Place',     kind: 'plaza',   x: -2160, z: 4860 },
]);

import { isVenueOpenAtHour } from '../../spatial/sim-semantics-runtime.js';

/**
 * Infer realistic Jakarta SimCity archetype for generic OSM `t="yes"` buildings by fusing
 * Multi-Source Evidence (Overture Places + DKI RDTR Zoning) before falling back to geometry priors!
 */
export const DESTINATION_ROLE = Object.freeze(Object.fromEntries(Object.entries({
  apartment:'home',ruko:'retail',mall:'retail',market:'retail',minimarket:'retail',
  cafe:'dining',pkl:'dining',university:'school',hospital:'health',station:'transit',halte:'transit'
})));
export function canonicalVenueKind(kind){ return DESTINATION_ROLE[kind] || kind; }
const destinationRole = new Map(Object.entries(DESTINATION_ROLE));

function buildingEvidence(aff,sem,hour){
  if(!sem?.queryBuildingSemantics || !Number.isFinite(aff?.x) || !Number.isFinite(aff?.z))return null;
  return sem.queryBuildingSemantics(aff.x,aff.z,aff.osmId||null,hour,null,!!aff.osmId);
}

function resolveKind(aff,fused){
  const raw = String(aff?.kind || '').toLowerCase();
  if (raw && raw !== 'yes' && raw !== 'building' && raw !== 'generic') return destinationRole.get(raw) || raw;
  if(fused?.role)return fused.role;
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
  return 'home';
}

export function inferJakartaBuildingKind(aff, simSemantics = null, hour = 12) {
  return resolveKind(aff,buildingEvidence(aff,simSemantics,hour));
}

export function createSemanticCatalog(ctx, navWorld, CITY_INTEL) {
  const _snapTmp = { found: false, x: 0, z: 0, y: 0.24, surf: 0, clearanceM: 0 };
  const venues = [];
  const venuesByKind = new Map();

  const _addVenue = (v) => {
    // Store the canonical destination vocabulary so school/university and
    // station/halte share one pool instead of silently missing each other.
    v.kind = canonicalVenueKind(v.kind);
    venues.push(v);
    let arr = venuesByKind.get(v.kind);
    if (!arr) { arr = []; venuesByKind.set(v.kind, arr); }
    arr.push(v);
  };

  function reachableDoor(ap, outX, outZ, authored = false) {
    if (!Number.isFinite(ap?.x) || !Number.isFinite(ap?.z)) return null;
    // An affordance direction is not a coordinate. Only Layer-0 authored
    // portals publish absolute outward points under the legacy outX/outZ names.
    const len = Math.hypot(outX, outZ) || 1;
    const nx = Number.isFinite(outX) ? outX / len : 0;
    const nz = Number.isFinite(outZ) ? outZ / len : 0;
    const x = authored ? (outX ?? ap.x) : ap.x + nx * 1.05;
    const z = authored ? (outZ ?? ap.z) : ap.z + nz * 1.05;
    if (!Number.isFinite(x) || !Number.isFinite(z)) return null;
    const s = navWorld.findNearestWalkable(x, z, authored ? 3.5 : 2.25, 0.45, _snapTmp);
    if (!s.found || !navWorld.isInCertifiedRegion(s.x, s.z) ||
        (s.x-ap.x)**2+(s.z-ap.z)**2 > (authored ? 7 : 3.3)**2) return null;
    if (navWorld.isSegmentWalkable && !navWorld.isSegmentWalkable(x,z,s.x,s.z,false)) return null;
    if (!authored && nx*(s.x-ap.x)+nz*(s.z-ap.z) < .2) return null;
    return {x:s.x,z:s.z,y:s.y};
  }

  // 1) Verified building entrance portals inside certified regions
  const allAffs = CITY_INTEL?.items || [];
  for (let i = 0; i < allAffs.length; i++) {
    const aff = allAffs[i];
    if (!aff || aff.destroyed || aff.streetAccessUnresolved || !Number.isFinite(aff.x) || !Number.isFinite(aff.z)) continue;
    if (!navWorld.isInCertifiedRegion(aff.x, aff.z)) continue;
    const doors = [];
    if (aff.verifiedStreetApproach) {
      // Do not interpret a unit outward normal as a world coordinate or snap
      // across an intervening street to a different building's sidewalk.
      const p=aff.verifiedStreetApproach, s=navWorld.sample(p.x,p.z);
      if (!s.walkable || s.isElevated || s.isRoad || s.isBusway) continue;
      doors.push({x:p.x,z:p.z,y:s.y});
    } else if (Array.isArray(aff._accessPoints) && aff._accessPoints.length) {
      for (let d = 0; d < aff._accessPoints.length && doors.length < 4; d++) {
        const ap = aff._accessPoints[d];
        const door = reachableDoor(ap, ap.nx ?? ap.outX, ap.nz ?? ap.outZ);
        if (door && !doors.some(d=>Math.hypot(d.x-door.x,d.z-door.z)<.6)) doors.push(door);
      }
    }
    if (!doors.length) {
      const door = reachableDoor(aff, aff.nx ?? aff.outX, aff.nz ?? aff.outZ);
      if (door) doors.push(door);
    }
    if (!doors.length) continue;
    const evidence=buildingEvidence(aff,ctx?.simSemantics,ctx?.ENV?.hour??12);
    const inferredKind=resolveKind(aff,evidence);
    const fused=evidence?.role===inferredKind?evidence:null;
    const resolvedName = (aff.name && aff.name.length > 2)
      ? aff.name
      : (fused?.name || 'Bangunan');
    _addVenue({
      id: aff.id,
      osmId: aff.osmId || `aff_${aff.id}`,
      name: resolvedName,
      kind: inferredKind,
      openH: aff.openH>=0 ? aff.openH : (fused?.openH??0),
      closeH: aff.closeH>=0 ? aff.closeH : (fused?.closeH??24),
      provenance: fused ? fused.provenance : (aff.name ? 'osm_named' : 'prior'),
      doorX: doors[0].x,
      doorZ: doors[0].z,
      doorY: doors[0].y,
      doors,
      aff,
    });
  }

  // 1b) Single-Emitter Layer-0 portals (`ctx.worldSimRegistry.portals`) not yet covered by CITY_INTEL
  const regPortals = ctx?.worldSimRegistry?.portals || [];
  if (regPortals.length) {
    const seenIds = new Set(venues.map(v => v.osmId));
    for (let i = 0; i < regPortals.length; i++) {
      const rp = regPortals[i];
      if (!rp || !Number.isFinite(rp.x) || !Number.isFinite(rp.z)) continue;
      const oid = rp.owner || rp.buildingId || rp.id;
      if(rp.id===`bld_${oid}` && CITY_INTEL?.excludedParcels?.has(oid))continue;
      if (oid && seenIds.has(oid)) continue;
      const affId=CITY_INTEL?.byOsmId?.get(oid);
      if(affId!==undefined && (allAffs[affId]?.streetAccessUnresolved || rp.id===`bld_${oid}`))continue;
      if (!navWorld.isInCertifiedRegion(rp.x, rp.z)) continue;
      const door = reachableDoor(rp, rp.outX, rp.outZ, true);
      if (!door) continue;
      if (oid) seenIds.add(oid);
      const pk = String(rp.kind || 'door');
      const vKind = /lobby|office/.test(pk) ? 'office' : /retail|mall|shop|qsr/.test(pk) ? 'retail' : /civic/.test(pk) ? 'civic' : /transit|mrt|station/.test(pk) ? 'transit' : 'home';
      _addVenue({
        id: rp.id || `reg_${i}`,
        osmId: oid || `reg_${i}`,
        name: rp.name || 'Portal Bangunan',
        kind: vKind,
        openH: 0,
        closeH: 24,
        provenance: 'registry_portal',
        doorX: door.x,
        doorZ: door.z,
        doorY: door.y,
        doors: [door],
        aff: null,
      });
    }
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
    const pool = kindPref ? venuesByKind.get(canonicalVenueKind(kindPref)) : venues;
    if (!pool?.length) return null;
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
      if(!isOpen)continue;
      const score = d * (0.75 + rng() * 0.5);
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
