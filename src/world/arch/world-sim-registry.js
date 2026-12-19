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

export const ENTITY_STATE_INTACT    = 0;
export const ENTITY_STATE_DAMAGED   = 1;
export const ENTITY_STATE_HEAVY     = 2;
export const ENTITY_STATE_COLLAPSED = 3;
export const ENTITY_STATE_DESTROYED = 4;

export const WORLD_ENTITY_KINDS = Object.freeze(new Set([
  'building', 'landmark', 'walk_surface', 'solid_obstacle', 'stair_link',
  'portal', 'halte', 'station', 'parking_bay', 'seat', 'road_corridor', 'utility_node',
]));

export function createWorldSimRegistry() {
  const entities = new Map();       // entityId -> EntityRecord
  const walkSurfaces = [];          // { id, owner, kind, x0, x1, z0, z1, y, solidBelow }
  const solidObstacles = [];        // { id, owner, kind, x0, x1, z0, z1, y0, y1 }
  const portals = [];               // { id, owner, kind, x, y, z, outX, outZ, widthM }
  const stairLinks = [];            // { id, owner, x0, y0, z0, x1, y1, z1, widthM }
  const parkingBays = [];           // { id, bayIdx, owner, x, y, z, yaw, kind, occupied, accessible, reservedByPed }
  const parkingBayById = new Map(); // bayId -> ParkingBayRecord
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
    emitSolidObstacle,
    emitPortal,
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
  if (!ctx.worldSimRegistry) ctx.worldSimRegistry = createWorldSimRegistry();
  return ctx.worldSimRegistry;
}
