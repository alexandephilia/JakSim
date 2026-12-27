/**
 * Layer 0: Authoritative World Entity & Single-Emitter Simulation Registry
 * (`src/world/arch/world-sim-registry.js`).
 *
 * Solves the "Diorama-First" inversion: instead of simulation subsystems guessing
 * what Three.js drew after the fact, every world builder (buildings, landmarks,
 * streetscape, fences, stairs, doors, seats, haltes, parking bays) emits structured
 * entity + spatial primitives into ONE authoritative World Model here.
 *
 * Pure ES Module — Zero Three.js, Deterministic, Zero Hot-Loop Allocations.
 */

import { blockedHIParking } from '../../sim/parked-cars.js';
export const ENTITY_STATE_INTACT    = 0;
export const ENTITY_STATE_DAMAGED   = 1;
export const ENTITY_STATE_HEAVY     = 2;
export const ENTITY_STATE_COLLAPSED = 3;
export const ENTITY_STATE_DESTROYED = 4;

export const WORLD_ENTITY_KINDS = Object.freeze(new Set([
  'building', 'landmark', 'walk_surface', 'solid_obstacle', 'stair_link',
  'portal', 'halte', 'station', 'parking_bay', 'seat', 'road_corridor', 'utility_node',
]));

export function createWorldSimRegistry(ctx = null) {
  const entities = new Map();       // entityId -> EntityRecord
  const walkSurfaces = [];          // { id, owner, kind, x0, x1, z0, z1, y, solidBelow }
  const solidObstacles = [];        // { id, owner, kind, x0, x1, z0, z1, y0, y1 }
  const portals = [];               // { id, owner, kind, x, y, z, outX, outZ, widthM }
  const stairLinks = [];            // { id, owner, x0, y0, z0, x1, y1, z1, widthM }
  const parkingBays = [];           // { id, bayIdx, owner, x, y, z, yaw, kind, occupied, accessible, reservedByPed }
  const parkingBayById = new Map(); // bayId -> ParkingBayRecord
  // Compact typed citywide building portals (108k+ buildings -> ~2.8 MB, O(1) lookup by fid & 64m grid!)
  const BLDG_PORTAL_CELL = 64;
  let bldgPortals = null;
  let bldgPortalByFid = null;
  let bldgPortalGrid = null;
  const listeners = {
    entityRegistered: new Set(),
    surfaceMutated: new Set(),
    damageChanged: new Set(),
    reset: new Set(),
  };

  let rev = 0;
  let seq = 1;

  function _emit(ev, payload) {
    const set = listeners[ev];
    if (!set || !set.size) return;
    for (const fn of set) fn(payload);
  }

  function on(eventName, fn) {
    const set = listeners[eventName];
    if (!set || typeof fn !== 'function') return () => {};
    set.add(fn);
    return () => set.delete(fn);
  }

  function registerEntity(spec) {
    if (!spec || typeof spec !== 'object') return null;
    const id = String(spec.id ?? `ent_${seq++}`);
    const kind = WORLD_ENTITY_KINDS.has(spec.kind) ? spec.kind : 'building';
    const rec = {
      id,
      kind,
      owner: spec.owner || 'world',
      name: spec.name || id,
      archetype: spec.archetype || 'generic_concrete',
      x0: Number.isFinite(spec.x0) ? spec.x0 : (spec.x ?? 0),
      x1: Number.isFinite(spec.x1) ? spec.x1 : (spec.x ?? 0),
      z0: Number.isFinite(spec.z0) ? spec.z0 : (spec.z ?? 0),
      z1: Number.isFinite(spec.z1) ? spec.z1 : (spec.z ?? 0),
      y0: Number.isFinite(spec.y0) ? spec.y0 : 0,
      y1: Number.isFinite(spec.y1) ? spec.y1 : 0,
      damageState: ENTITY_STATE_INTACT,
      powered: spec.powered !== false,
      accessible: spec.accessible !== false,
      meta: spec.meta || null,
    };
    entities.set(id, rec);
    rev++;
    _emit('entityRegistered', rec);
    return rec;
  }

  function emitWalkSurface(spec) {
    if (!spec || !Number.isFinite(spec.x0) || !Number.isFinite(spec.x1)) return null;
    const rec = {
      id: spec.id || `ws_${seq++}`,
      owner: spec.owner || 'landmark',
      kind: spec.kind || 'plaza',
      x0: Math.min(spec.x0, spec.x1),
      x1: Math.max(spec.x0, spec.x1),
      z0: Math.min(spec.z0, spec.z1),
      z1: Math.max(spec.z0, spec.z1),
      y: Number.isFinite(spec.y) ? spec.y : 0.24,
      solidBelow: Boolean(spec.solidBelow),
    };
    walkSurfaces.push(rec);
    rev++;
    _emit('surfaceMutated', { reason: 'walk_surface_added', x0: rec.x0, z0: rec.z0, x1: rec.x1, z1: rec.z1, ref: rec });
    return rec;
  }

  function emitSolidObstacle(spec) {
    if (!spec || !Number.isFinite(spec.x0) || !Number.isFinite(spec.x1)) return null;
    const rec = {
      id: spec.id || `obs_${seq++}`,
      owner: spec.owner || 'landmark',
      kind: spec.kind || 'wall',
      x0: Math.min(spec.x0, spec.x1),
      x1: Math.max(spec.x0, spec.x1),
      z0: Math.min(spec.z0, spec.z1),
      z1: Math.max(spec.z0, spec.z1),
      y0: Number.isFinite(spec.y0) ? spec.y0 : 0,
      y1: Number.isFinite(spec.y1) ? spec.y1 : 2.5,
    };
    solidObstacles.push(rec);
    rev++;
    _emit('surfaceMutated', { reason: 'solid_obstacle_added', x0: rec.x0, z0: rec.z0, x1: rec.x1, z1: rec.z1, ref: rec });
    return rec;
  }

  function removeSolidObstacle(id) {
    if (id == null) return false;
    const key = String(id);
    for (let i = solidObstacles.length - 1; i >= 0; i--) {
      if (solidObstacles[i].id === key) {
        const rec = solidObstacles[i];
        solidObstacles.splice(i, 1);
        rev++;
        _emit('surfaceMutated', { reason: 'solid_obstacle_removed', x0: rec.x0, z0: rec.z0, x1: rec.x1, z1: rec.z1, ref: rec });
        return true;
      }
    }
    return false;
  }

  function removeWalkSurface(id) {
    if (id == null) return false;
    const key = String(id);
    for (let i = walkSurfaces.length - 1; i >= 0; i--) {
      if (walkSurfaces[i].id === key) {
        const rec = walkSurfaces[i];
        walkSurfaces.splice(i, 1);
        rev++;
        _emit('surfaceMutated', { reason: 'walk_surface_removed', x0: rec.x0, z0: rec.z0, x1: rec.x1, z1: rec.z1, ref: rec });
        return true;
      }
    }
    return false;
  }

  function emitPortal(spec) {
    if (!spec || !Number.isFinite(spec.x) || !Number.isFinite(spec.z)) return null;
    const rec = {
      id: spec.id || `ptl_${seq++}`,
      owner: spec.owner || 'building',
      kind: spec.kind || 'door',
      x: spec.x,
      y: Number.isFinite(spec.y) ? spec.y : 0.24,
      z: spec.z,
      outX: Number.isFinite(spec.outX) ? spec.outX : spec.x,
      outZ: Number.isFinite(spec.outZ) ? spec.outZ : spec.z,
      widthM: Number.isFinite(spec.widthM) ? spec.widthM : 2.0,
    };
    portals.push(rec);
    rev++;
    return rec;
  }

  function emitStairLink(spec) {
    if (!spec || !Number.isFinite(spec.x0) || !Number.isFinite(spec.x1)) return null;
    const rec = {
      id: spec.id || `str_${seq++}`,
      owner: spec.owner || 'landmark',
      x0: spec.x0, y0: spec.y0 ?? 0.24, z0: spec.z0,
      x1: spec.x1, y1: spec.y1 ?? 3.0,  z1: spec.z1,
      widthM: spec.widthM ?? 2.0,
    };
    stairLinks.push(rec);
    rev++;
    _emit('surfaceMutated', {
      reason: 'stair_link_added',
      x0: Math.min(rec.x0, rec.x1) - 1.5, z0: Math.min(rec.z0, rec.z1) - 1.5,
      x1: Math.max(rec.x0, rec.x1) + 1.5, z1: Math.max(rec.z0, rec.z1) + 1.5,
      ref: rec,
    });
    return rec;
  }

  function emitParkingBay(spec) {
    if (!spec || !Number.isFinite(spec.x) || !Number.isFinite(spec.z)) return null;
    if (blockedHIParking(ctx,spec.x,spec.z,spec.yaw||0,spec.kind||spec.vehicleKind,spec.y??0)) return null;
    const id = spec.id || `bay_${seq++}`;
    const existing = parkingBayById.get(id);
    if (existing) {
      if (spec.occupied !== undefined) existing.occupied = Boolean(spec.occupied);
      if (spec.accessible !== undefined) existing.accessible = existing.accessible || Boolean(spec.accessible);
      if (spec.reservedByPed !== undefined) existing.reservedByPed = spec.reservedByPed;
      if (spec.kind || spec.vehicleKind) existing.kind = spec.kind || spec.vehicleKind;
      rev++;
      return existing;
    }
    const rec = {
      id,
      bayIdx: Number.isInteger(spec.bayIdx) ? spec.bayIdx : -1,
      owner: spec.owner || 'parking',
      x: spec.x, y: spec.y ?? 0.24, z: spec.z,
      yaw: spec.yaw ?? 0,
      kind: spec.kind || spec.vehicleKind || 'car',
      occupied: spec.occupied !== false,
      accessible: Boolean(spec.accessible),
      reservedByPed: spec.reservedByPed ?? -1,
    };
    parkingBays.push(rec);
    parkingBayById.set(id, rec);
    rev++;
    return rec;
  }

  function setEntityDamage(entityId, state, bounds = null) {
    const key = String(entityId);
    let rec = entities.get(key);
    if (!rec && bounds) {
      rec = registerEntity({ id: key, kind: 'building', ...bounds });
    }
    if (!rec) return null;
    const next = Math.max(ENTITY_STATE_INTACT, Math.min(ENTITY_STATE_DESTROYED, state | 0));
    if (rec.damageState === next && !bounds) return rec;
    rec.damageState = next;
    rec.accessible = next < ENTITY_STATE_COLLAPSED;
    if (bounds) {
      if (Number.isFinite(bounds.x0)) rec.x0 = bounds.x0;
      if (Number.isFinite(bounds.x1)) rec.x1 = bounds.x1;
      if (Number.isFinite(bounds.z0)) rec.z0 = bounds.z0;
      if (Number.isFinite(bounds.z1)) rec.z1 = bounds.z1;
    }
    rev++;
    _emit('damageChanged', rec);
    return rec;
  }

  function resetAllDamage() {
    let changed = 0;
    for (const rec of entities.values()) {
      if (rec.damageState !== ENTITY_STATE_INTACT || !rec.accessible || !rec.powered) {
        rec.damageState = ENTITY_STATE_INTACT;
        rec.accessible = true;
        rec.powered = true;
        changed++;
      }
    }
    if (changed > 0) rev++;
    _emit('reset', { changed });
    return changed;
  }

  function _portalCellKey(cx, cz) {
    return ((cx + 4096) << 13) | (cz + 4096);
  }

  function setBuildingPortals(packed) {
    if (!packed || !(packed.count > 0)) {
      bldgPortals = null;
      bldgPortalByFid = null;
      bldgPortalGrid = null;
      rev++;
      return 0;
    }
    const n = packed.count | 0;
    bldgPortals = packed;
    const byFid = new Map();
    const grid = new Map();
    const { ownerFid, x, z } = packed;
    for (let i = 0; i < n; i++) {
      const fid = ownerFid[i];
      if (fid >= 0 && !byFid.has(fid)) byFid.set(fid, i);
      const gk = _portalCellKey(Math.floor(x[i] / BLDG_PORTAL_CELL), Math.floor(z[i] / BLDG_PORTAL_CELL));
      let bucket = grid.get(gk);
      if (!bucket) { bucket = []; grid.set(gk, bucket); }
      bucket.push(i);
    }
    bldgPortalByFid = byFid;
    bldgPortalGrid = grid;
    rev++;
    return n;
  }

  function getBuildingPortal(fid) {
    if (!bldgPortals || !bldgPortalByFid) return null;
    const idx = bldgPortalByFid.get(fid | 0);
    if (idx === undefined) return null;
    return {
      idx,
      fid: bldgPortals.ownerFid[idx],
      x: bldgPortals.x[idx],
      y: bldgPortals.y[idx],
      z: bldgPortals.z[idx],
      outX: bldgPortals.outX[idx],
      outZ: bldgPortals.outZ[idx],
      widthM: bldgPortals.widthM[idx],
      kind: bldgPortals.kind[idx],
      source: bldgPortals.source[idx],
    };
  }

  function queryBuildingPortalsNear(qx, qz, radiusM = 48, out = []) {
    out.length = 0;
    if (!bldgPortals || !bldgPortalGrid) return out;
    const r = Math.max(0, radiusM);
    const r2 = r * r;
    const cx0 = Math.floor((qx - r) / BLDG_PORTAL_CELL);
    const cx1 = Math.floor((qx + r) / BLDG_PORTAL_CELL);
    const cz0 = Math.floor((qz - r) / BLDG_PORTAL_CELL);
    const cz1 = Math.floor((qz + r) / BLDG_PORTAL_CELL);
    const { x, z } = bldgPortals;
    for (let cx = cx0; cx <= cx1; cx++) {
      for (let cz = cz0; cz <= cz1; cz++) {
        const bucket = bldgPortalGrid.get(_portalCellKey(cx, cz));
        if (!bucket) continue;
        for (let bi = 0; bi < bucket.length; bi++) {
          const i = bucket[bi];
          const dx = x[i] - qx, dz = z[i] - qz;
          if (dx * dx + dz * dz <= r2) out.push(i);
        }
      }
    }
    return out;
  }

  function getStats() {
    let damagedCount = 0;
    for (const rec of entities.values()) if (rec.damageState > ENTITY_STATE_INTACT) damagedCount++;
    let occupiedParkingBays = 0;
    for (let i = 0; i < parkingBays.length; i++) if (parkingBays[i].occupied) occupiedParkingBays++;
    return {
      rev,
      entities: entities.size,
      walkSurfaces: walkSurfaces.length,
      solidObstacles: solidObstacles.length,
      portals: portals.length,
      buildingPortals: bldgPortals ? bldgPortals.count : 0,
      stairLinks: stairLinks.length,
      parkingBays: parkingBays.length,
      occupiedParkingBays,
      damagedEntities: damagedCount,
    };
  }

  return {
    entities,
    walkSurfaces,
    solidObstacles,
    portals,
    stairLinks,
    parkingBays,
    parkingBayById,
    on,
    registerEntity,
    emitWalkSurface,
    removeWalkSurface,
    emitSolidObstacle,
    removeSolidObstacle,
    emitPortal,
    setBuildingPortals,
    getBuildingPortal,
    queryBuildingPortalsNear,
    getPackedBuildingPortals: () => bldgPortals,
    emitStairLink,
    emitParkingBay,
    setEntityDamage,
    resetAllDamage,
    getStats,
    getRev: () => rev,
  };
}

/** Lazily obtain or initialize `ctx.worldSimRegistry` (idempotent across early/late Stage-0/1 loaders). */
export function ensureWorldSimRegistry(ctx) {
  if (!ctx) return null;
  if (!ctx.worldSimRegistry) ctx.worldSimRegistry = createWorldSimRegistry(ctx);
  return ctx.worldSimRegistry;
}
