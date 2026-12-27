/**
 * Adaptive Global-Coordinate Road-Aware Pedestrian Path Planner.
 *
 * Two-tier routing uniting:
 *   1. Local 128 m rendered NavField A* (exact sidewalk, crosswalk & clearance verification)
 *      with per-agent failed-cell penalties for genuine obstacle detours.
 *   2. Citywide Road Spatial Awareness Corridor A* (`roadAwareness.planCorridorRoute`) for
 *      long-range trips (> 140 m) or when local raster A* exhausts its expansion cap,
 *      recording street-level route awareness (`currentStreet`, `corridorRole`, `routeStreets`)
 *      directly on the citizen entity!
 */

export function createPedestrianPathPlanner(navWorld, stats, roadAwareness = null) {
  const _pathBufX = new Float64Array(64);
  const _pathBufZ = new Float64Array(64);
  const _corBufX  = new Float64Array(48);
  const _corBufZ  = new Float64Array(48);
  const _snapTmp  = { found: false, x: 0, z: 0, y: 0.24, surf: 0, clearanceM: 0 };
  const _ctxTmp   = {};
  let _tickBudget = Infinity;
  let _tickUsed = 0;

  function beginTick(maxCalls = 6) {
    _tickBudget = maxCalls;
    _tickUsed = 0;
  }

  function hasBudget() {
    return _tickUsed < _tickBudget;
  }

  function _tagRoadContext(h) {
    if (!roadAwareness?.queryRoadContext) return;
    roadAwareness.queryRoadContext(h.x, h.z, h.y ?? 0.24, _ctxTmp);
    h.currentStreet = _ctxTmp.streetName || '';
    h.corridorRole = _ctxTmp.corridorRoleName || 'none';
  }

  function _commitWaypoints(h, bufX, bufZ, n, simT) {
    for (let i = 0; i < n; i++) {
      h.wpX[i] = bufX[i];
      h.wpZ[i] = bufZ[i];
    }
    h.wpLen = n;
    h.wpIdx = 0;
    h.goalX = bufX[n - 1];
    h.goalZ = bufZ[n - 1];
    h.progRefX = h.x;
    h.progRefZ = h.z;
    h.progGoalD = Math.hypot(h.goalX - h.x, h.goalZ - h.z);
    h.progT = simT;
    h.turnAccum = 0;
    h.blockedT = 0;
  }

  function planPath(h, gx, gz, simT, opts = null) {
    if (_tickUsed >= _tickBudget) return false;
    _tickUsed++;
    if (stats) stats.pathPlans++;
    const mem = h.routeMem;
    const hasBlocked = mem && mem.activeBlockedCount(simT) > 0;
    const astarOpts = hasBlocked
      ? { ...(opts || {}), penaltyFn: (wx, wz) => mem.getCellPenalty(wx, wz, simT) }
      : opts;

    const dist = Math.hypot(gx - h.x, gz - h.z);
    let n = 0;

    // Tier 1: Local rendered NavField A* for near/mid-range precision
    if (dist <= 165 || !roadAwareness) {
      n = navWorld.findPath(h.x, h.z, gx, gz, _pathBufX, _pathBufZ, 64, astarOpts);
      if (n > 0) {
        _tagRoadContext(h);
        _commitWaypoints(h, _pathBufX, _pathBufZ, n, simT);
        return true;
      }
    }

    // Tier 2: Citywide Road Spatial Awareness Corridor A* -> snap macro waypoints onto sidewalks
    if (roadAwareness?.planCorridorRoute) {
      const routeMeta = { streets: null, totalDistM: 0, crossingCount: 0 };
      const cn = roadAwareness.planCorridorRoute(h.x, h.z, gx, gz, _corBufX, _corBufZ, 48, { outMeta: routeMeta });
      if (cn > 0) {
        // Snap the first macro corridor anchor onto a verified walkable sidewalk and stitch local A* to it
        let outN = 0;
        let firstLegOk = false;
        const firstTarget = navWorld.findNearestWalkable(_corBufX[0], _corBufZ[0], 14, 0.35, _snapTmp);
        if (firstTarget.found) {
          const legN = navWorld.findPath(h.x, h.z, firstTarget.x, firstTarget.z, _pathBufX, _pathBufZ, 24, astarOpts);
          if (legN > 0) {
            outN = legN;
            firstLegOk = true;
          }
        }
        for (let i = firstLegOk ? 1 : 0; i < cn && outN < 64; i++) {
          const snapped = navWorld.findNearestWalkable(_corBufX[i], _corBufZ[i], 14, 0.30, _snapTmp);
          if (!snapped.found) continue;
          if (outN > 0 && Math.hypot(snapped.x - _pathBufX[outN - 1], snapped.z - _pathBufZ[outN - 1]) < 1.2) continue;
          _pathBufX[outN] = snapped.x;
          _pathBufZ[outN] = snapped.z;
          outN++;
        }
        if (outN > 0) {
          h.routeStreets = routeMeta.streets || null;
          h.routeCrossingCount = routeMeta.crossingCount || 0;
          _tagRoadContext(h);
          if (stats) stats.corridorRoutePlans = (stats.corridorRoutePlans || 0) + 1;
          _commitWaypoints(h, _pathBufX, _pathBufZ, outN, simT);
          return true;
        }
      }
    }

    // Fallback: retry local NavField A* for long distance if corridor graph had no snap
    if (dist > 165) {
      n = navWorld.findPath(h.x, h.z, gx, gz, _pathBufX, _pathBufZ, 64, astarOpts);
      if (n > 0) {
        _tagRoadContext(h);
        _commitWaypoints(h, _pathBufX, _pathBufZ, n, simT);
        return true;
      }
    }

    if (stats) stats.pathFails++;
    return false;
  }

  /**
   * Adaptive obstacle detour: remember the blocked cell ahead and replan around it
   * toward the SAME destination first!
   */
  function replanAroundObstacle(h, simT, aheadDist = 2.2) {
    if (!h.routeMem) return false;
    const ax = h.x + Math.cos(h.yaw) * aheadDist;
    const az = h.z - Math.sin(h.yaw) * aheadDist;
    h.routeMem.markBlockedCell(ax, az, simT, 24);
    h.replanCount = (h.replanCount || 0) + 1;
    if (stats) stats.adaptiveReplans = (stats.adaptiveReplans || 0) + 1;
    if (h.replanCount <= 2 && Number.isFinite(h.goalX) && Number.isFinite(h.goalZ)) {
      return planPath(h, h.goalX, h.goalZ, simT);
    }
    return false;
  }

  return {
    beginTick,
    hasBudget,
    planPath,
    replanAroundObstacle,
  };
}
