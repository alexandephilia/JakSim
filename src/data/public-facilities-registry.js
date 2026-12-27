import publicFacilitiesData from './jakarta-public-facilities.json' with { type: 'json' };
import { CIVIC_KIND } from '../world/buildings/civic-taxonomy.js';

export const PUBLIC_FACILITIES_META = Object.freeze(publicFacilitiesData.meta || {});
export const PUBLIC_FACILITIES_LIST = Object.freeze(publicFacilitiesData.facilities || []);

const _byId = new Map();
for (const fac of PUBLIC_FACILITIES_LIST) {
  if (fac && fac.id) _byId.set(fac.id, fac);
}

/** O(1) lookup for a verified multi-source Jakarta public facility (Damkar, Polsek, Puskesmas, Klinik, RS). */
export function getVerifiedPublicFacility(buildingId) {
  return buildingId ? (_byId.get(buildingId) || null) : null;
}

/** Map CIVIC_KIND to emergency dispatch service domain ('damkar' | 'polisi' | 'kesehatan'). */
export function civicKindToServiceDomain(civicKind) {
  if (civicKind === CIVIC_KIND.DAMKAR) return 'damkar';
  if (civicKind === CIVIC_KIND.POLISI) return 'polisi';
  if (civicKind === CIVIC_KIND.PUSKESMAS || civicKind === CIVIC_KIND.RUMAH_SAKIT || civicKind === CIVIC_KIND.KLINIK_APOTEK) {
    return 'kesehatan';
  }
  return '';
}

/**
 * Register a live rendered/hydrated civic facility into `ctx.WORLD_ANCHORS.serviceStations`
 * (deduped by building ID) so traffic incidents, disasters, and emergency sirens dispatch
 * from real Jakarta Damkar, Polsek, Puskesmas, and RSUD coordinates instead of map edges.
 */
export function registerServiceStationAnchor(ctx, entry) {
  if (!ctx || !entry || !entry.id || !Number.isFinite(entry.x) || !Number.isFinite(entry.z)) return null;
  const wa = ctx.WORLD_ANCHORS || (ctx.WORLD_ANCHORS = {});
  const list = wa.serviceStations || (wa.serviceStations = []);
  const seen = wa._serviceStationIds || (wa._serviceStationIds = new Map());
  const existing = seen.get(entry.id);
  if (existing) {
    // Upgrade coordinates/outX/outZ when street-level parcel frame provides exact curb exit portal
    if (Number.isFinite(entry.outX) && Number.isFinite(entry.outZ)) {
      existing.outX = entry.outX;
      existing.outZ = entry.outZ;
    }
    if (entry.name && existing.name === existing.kind) existing.name = entry.name;
    return existing;
  }
  const rec = {
    id: entry.id,
    kind: entry.kind,
    civicKind: entry.civicKind | 0,
    name: String(entry.name || entry.kind || 'Pos Layanan'),
    x: +entry.x,
    z: +entry.z,
    outX: Number.isFinite(entry.outX) ? +entry.outX : +entry.x,
    outZ: Number.isFinite(entry.outZ) ? +entry.outZ : +entry.z,
    source: entry.source || 'verified',
    provenance: entry.provenance || 'verified',
  };
  seen.set(rec.id, rec);
  list.push(rec);
  return rec;
}

/**
 * Seed `ctx.WORLD_ANCHORS.serviceStations` upfront from the verified multi-source registry
 * so emergency dispatch works citywide immediately even before distant 210m detail cells stream in.
 */
export function seedVerifiedServiceStations(ctx) {
  if (!ctx) return 0;
  let n = 0;
  for (const fac of PUBLIC_FACILITIES_LIST) {
    const kind = civicKindToServiceDomain(fac.civicKind);
    if (!kind) continue;
    registerServiceStationAnchor(ctx, {
      id: fac.id,
      kind,
      civicKind: fac.civicKind,
      name: fac.name,
      x: fac.x,
      z: fac.z,
      outX: fac.x,
      outZ: fac.z,
      source: fac.source,
      provenance: fac.provenance,
    });
    n++;
  }
  return n;
}

/**
 * Find the nearest registered real service station matching one of `preferredKinds`
 * (e.g. `['polisi', 'kesehatan']` for traffic rollover, `['damkar', 'kesehatan']` for fire/disaster).
 */
export function findNearestServiceStation(ctx, x, z, preferredKinds = ['polisi', 'damkar', 'kesehatan'], maxDistM = 3500) {
  const list = ctx?.WORLD_ANCHORS?.serviceStations;
  if (!Array.isArray(list) || list.length === 0) return null;
  const maxD2 = maxDistM * maxDistM;
  const kindSet = Array.isArray(preferredKinds) && preferredKinds.length ? new Set(preferredKinds) : null;
  let best = null;
  let bestD2 = maxD2;
  for (let i = 0; i < list.length; i++) {
    const st = list[i];
    if (kindSet && !kindSet.has(st.kind)) continue;
    const dx = st.x - x;
    const dz = st.z - z;
    const d2 = dx * dx + dz * dz;
    if (d2 < bestD2) {
      bestD2 = d2;
      best = st;
    }
  }
  return best ? { station: best, distM: Math.sqrt(bestD2) } : null;
}
