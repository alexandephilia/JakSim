/**
 * Adaptive Global-Coordinate Pedestrian Path Planner.
 *
 * Wraps the global 128 m tiled NavField A* with per-agent failed-cell penalties
 * so obstructed agents evaluate genuine detour paths to their original destination
 * before ever abandoning an activity.
 */

export function createPedestrianPathPlanner(navWorld, stats) {
  const _pathBufX = new Float64Array(64);
  const _pathBufZ = new Float64Array(64);
  let _tickBudget = Infinity;
  let _tickUsed = 0;

  function beginTick(maxCalls = 6) {
    _tickBudget = maxCalls;
    _tickUsed = 0;
  }

  function hasBudget() {
    return _tickUsed < _tickBudget;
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

    const n = navWorld.findPath(h.x, h.z, gx, gz, _pathBufX, _pathBufZ, 64, astarOpts);
    if (n <= 0) {
      if (stats) stats.pathFails++;
      return false;
    }
    for (let i = 0; i < n; i++) {
      h.wpX[i] = _pathBufX[i];
      h.wpZ[i] = _pathBufZ[i];
    }
    h.wpLen = n;
    h.wpIdx = 0;
    h.goalX = _pathBufX[n - 1];
    h.goalZ = _pathBufZ[n - 1];
    h.progRefX = h.x;
    h.progRefZ = h.z;
    h.progGoalD = Math.hypot(h.goalX - h.x, h.goalZ - h.z);
    h.progT = simT;
    h.turnAccum = 0;
    h.blockedT = 0;
    return true;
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
