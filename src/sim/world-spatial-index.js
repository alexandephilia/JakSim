/**
 * Layer 1: Unified Cross-Domain Spatial Index & Atomic Surface-Mutation Bus
 * (`src/sim/world-spatial-index.js`).
 *
 * Bridges Layer 0 (`worldSimRegistry`), Pedestrian 128 m NavField (`navWorld`),
 * Live Pedestrian Spatial Hash (`PED_SPATIAL`), Live Vehicle OBBs (`localCrowdNav`),
 * Road Network Obstructions, and Disaster Damage Zones behind ONE unified API.
 *
 * When a building collapses, a crater forms, or a late regional landmark streams in:
 *   ONE call (`applyDisasterBlockZone` / `invalidateBounds`) atomically updates
 *   pedestrian NavField tiles, notifies traffic/transit listeners, and keeps every
 *   domain reading the exact same spatial reality!
 *
 * Pure ES Module — Zero Three.js, Deterministic, Zero Hot-Loop Allocations.
 */
import { findRegionAt, isPointInCertifiedRegion } from './pedestrian/spatial/regional-graph.js';

export function createWorldSpatialIndex({ worldSimRegistry, navWorld, localCrowdNav, wCtx, roadAwareness } = {}) {
  const blockedZones = new Map(); // zoneId -> { id, x0, z0, x1, z1, state, reason }
  const domainListeners = new Set();
  let mutationCount = 0;

  const _navTmp = {
    walkable: false, surf: 0, y: 0.24, clearanceM: 0, gradX: 0, gradZ: 0,
    isBusway: false, isRoad: false, isCrosswalk: false, isElevated: false,
  };
  const _vehTmp = { hit: false, x: 0, z: 0, vehSpeed: 0, pushX: 0, pushZ: 0 };
  const _hazTmp = { severity: 0, overpressure: 0, thermalFlux: 0 };
  const _rdTmp  = {};

  function onSurfaceMutated(fn) {
    if (typeof fn !== 'function') return () => {};
    domainListeners.add(fn);
    return () => domainListeners.delete(fn);
  }

  function _notify(payload) {
    for (const fn of domainListeners) fn(payload);
  }

  function invalidateBounds(x0, z0, x1, z1, reason = 'world_mutation') {
    if (!Number.isFinite(x0) || !Number.isFinite(x1)) return 0;
    const bx0 = Math.min(x0, x1), bx1 = Math.max(x0, x1);
    const bz0 = Math.min(z0, z1), bz1 = Math.max(z0, z1);
    mutationCount++;
    const evictedTiles = navWorld?.invalidateBounds?.(bx0, bz0, bx1, bz1) ?? 0;
    _notify({ type: 'invalidate', reason, x0: bx0, z0: bz0, x1: bx1, z1: bz1, evictedTiles });
    return evictedTiles;
  }

  function applyDisasterBlockZone(zoneId, x0, z0, x1, z1, state = 3, reason = 'collapsed_building') {
    const id = String(zoneId);
    const bx0 = Math.min(x0, x1), bx1 = Math.max(x0, x1);
    const bz0 = Math.min(z0, z1), bz1 = Math.max(z0, z1);
    const rec = { id, x0: bx0, z0: bz0, x1: bx1, z1: bz1, state, reason };
    blockedZones.set(id, rec);
    mutationCount++;
    worldSimRegistry?.setEntityDamage?.(id, state, { x0: bx0, z0: bz0, x1: bx1, z1: bz1 });
    navWorld?.addDynamicBlockZone?.(id, bx0, bz0, bx1, bz1);
    if (localCrowdNav?.blockDisasterRadius) {
      const cx = (bx0 + bx1) * 0.5, cz = (bz0 + bz1) * 0.5;
      const r = Math.max(6, Math.hypot(bx1 - bx0, bz1 - bz0) * 0.5 + 1.5);
      localCrowdNav.blockDisasterRadius(cx, cz, r, 1);
    }
    if (roadAwareness?.blockRadius) {
      const cx = (bx0 + bx1) * 0.5, cz = (bz0 + bz1) * 0.5;
      const r = Math.max(6, Math.hypot(bx1 - bx0, bz1 - bz0) * 0.5 + 1.5);
      roadAwareness.blockRadius(cx, cz, r, 1, false);
    }
    _notify({ type: 'disaster_block', ...rec });
    return rec;
  }

  function clearDisasterBlockZones() {
    const count = blockedZones.size;
    blockedZones.clear();
    mutationCount++;
    worldSimRegistry?.resetAllDamage?.();
    navWorld?.clearDynamicBlockZones?.();
    localCrowdNav?.clearDisasterState?.();
    roadAwareness?.clearBlocks?.();
    _notify({ type: 'disaster_reset', cleared: count });
    return count;
  }

  function isPointInBlockedZone(x, z, padM = 0) {
    for (const zRec of blockedZones.values()) {
      if (x >= zRec.x0 - padM && x <= zRec.x1 + padM && z >= zRec.z0 - padM && z <= zRec.z1 + padM) {
        return zRec;
      }
    }
    return null;
  }

  /**
   * Unified cross-domain point query: returns region, pedestrian surface/clearance,
   * live vehicle obstruction, dynamic disaster block, and hazard severity in one call.
   */
  function queryPoint(x, z, refY = 0.24, out = null) {
    const res = out || {};
    const reg = findRegionAt(x, z);
    res.regionId = reg ? reg.id : 'outer_jakarta';
    res.certified = isPointInCertifiedRegion(x, z);

    if (navWorld) {
      navWorld.sample(x, z, refY, _navTmp);
      res.walkable = _navTmp.walkable;
      res.surf = _navTmp.surf;
      res.y = _navTmp.y;
      res.clearanceM = _navTmp.clearanceM;
      res.isBusway = _navTmp.isBusway;
      res.isRoad = _navTmp.isRoad;
      res.isCrosswalk = _navTmp.isCrosswalk;
    } else {
      res.walkable = false; res.surf = 0; res.y = refY; res.clearanceM = 0;
      res.isBusway = false; res.isRoad = false; res.isCrosswalk = false;
    }

    if (localCrowdNav?.queryVehicleBlock) {
      const vb = localCrowdNav.queryVehicleBlock(x, z, refY, 0.45, _vehTmp);
      res.vehicleBlocked = Boolean(vb && vb.hit);
    } else {
      res.vehicleBlocked = false;
    }

    const blk = isPointInBlockedZone(x, z, 0);
    res.disasterBlocked = Boolean(blk);
    res.disasterReason = blk ? blk.reason : null;

    if (wCtx?.sampleHazard) {
      _hazTmp.severity = 0;
      wCtx.sampleHazard(x, refY, z, _hazTmp);
      res.hazardSeverity = _hazTmp.severity || 0;
    } else {
      res.hazardSeverity = 0;
    }

    if (roadAwareness?.queryRoadContext) {
      roadAwareness.queryRoadContext(x, z, refY, _rdTmp);
      res.roadFound = _rdTmp.found;
      res.roadOsmId = _rdTmp.osmId;
      res.streetName = _rdTmp.streetName;
      res.roadClass = _rdTmp.roadClass;
      res.corridorRole = _rdTmp.corridorRole;
      res.corridorRoleName = _rdTmp.corridorRoleName;
      res.pedPriorityScore = _rdTmp.pedPriorityScore;
      res.distToCurbM = _rdTmp.distToCurbM;
      res.distToJunctionM = _rdTmp.distToJunctionM;
      res.nearestCrossingDistM = _rdTmp.nearestCrossingDistM;
    } else {
      res.roadFound = false; res.roadOsmId = ''; res.streetName = ''; res.roadClass = '';
      res.corridorRole = -1; res.corridorRoleName = 'none'; res.pedPriorityScore = 0;
      res.distToCurbM = Infinity; res.distToJunctionM = Infinity; res.nearestCrossingDistM = Infinity;
    }
    return res;
  }

  function queryRoadContext(x, z, refY = 0.24, out = null) {
    return roadAwareness?.queryRoadContext ? roadAwareness.queryRoadContext(x, z, refY, out) : null;
  }

  function planCorridorRoute(sx, sz, gx, gz, outX, outZ, maxPts = 48, opts = null) {
    return roadAwareness?.planCorridorRoute ? roadAwareness.planCorridorRoute(sx, sz, gx, gz, outX, outZ, maxPts, opts) : 0;
  }

  // Subscribe automatically to Layer 0 surface mutations (late landmarks, streamed buildings!)
  const unsubSurface = worldSimRegistry?.on?.('surfaceMutated', (ev) => {
    if (!ev) return;
    invalidateBounds(ev.x0 - 1.5, ev.z0 - 1.5, ev.x1 + 1.5, ev.z1 + 1.5, ev.reason || 'registry_surface');
  });

  function getAudit() {
    return {
      layer0: worldSimRegistry?.getStats?.() || null,
      dynamicBlockZones: blockedZones.size,
      surfaceMutations: mutationCount,
      navTiles: navWorld?.getStats?.() || null,
      roadAwareness: roadAwareness?.getAudit?.() || null,
    };
  }

  function dispose() {
    if (typeof unsubSurface === 'function') unsubSurface();
    domainListeners.clear();
  }

  return {
    onSurfaceMutated,
    invalidateBounds,
    applyDisasterBlockZone,
    clearDisasterBlockZones,
    isPointInBlockedZone,
    queryPoint,
    queryRoadContext,
    planCorridorRoute,
    getAudit,
    dispose,
  };
}
