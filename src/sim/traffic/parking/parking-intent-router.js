/**
 * Parking Intent & Pre-Gate Lane-Sorting Router (`src/sim/traffic/parking/parking-intent-router.js`).
 *
 * Bridges arterial traffic with compound parking gates and vacant surface bays:
 *   1. Assigns `_wantPark` + `_parkGoalEdgeId` to eligible arriving private cars/motos/taxis when
 *      vacant fence-verified surface bays exist in their destination precinct (e.g. Stasiun Gambir / IRTI).
 *   2. Applies early Indonesian LHT curb-lane pre-sorting (`_wantLane = 0`, left blinker ON) and smooth
 *      approach deceleration `8..58 m` ahead of a vacant bay or compound gate so vehicles never blow past
 *      the entry portal at arterial speed or sit trapped in lane 2!
 *
 * Pure ES Module — Zero Three.js, fully deterministic, zero hot-loop allocations.
 */
import { isPointInCertifiedRegion } from '../../pedestrian/spatial/regional-graph.js';

const _tgtTmp = { edgeId: -1, edge: null, bayIdx: -1, x: 0, z: 0, dist: 0 };
let _lastAssignTick = -1;
let _tickAssignCount = 0;

/**
 * Evaluate whether an active visible vehicle should lock onto a real vacant parking bay & gate.
 * Bounded to max 6 evaluations/tick (O(1) spatial lookup -> < 0.02 ms/tick total).
 */
export function assignParkingIntent(v, e, simT, simTick, surfaceParking, barrierGraph, simSemantics, hour) {
  if (!v || !e || v.portal || v._wreck || v._wantPark || v._wantExitWorld || v._routeOverride) return false;
  if (v.type === 'bus' || v.type === 'coach' || v.type === 'truck' || v.type === 'container') return false;
  if (v.passengers && v.passengers.size > 0) return false;
  if (!surfaceParking || surfaceParking.bayVacatedCount <= 0) return false;

  // Priority fast-path: vehicles ALREADY inside a compound service aisle with vacant stalls right on this edge!
  const onAisleWithVacancy = Boolean(
    (e.r?.c === 'service' || barrierGraph?.isCompoundServiceEdge?.(e.i))
    && surfaceParking.hasVacantBayOnEdge?.(e.i, v.type, simT)
  );
  if (onAisleWithVacancy) {
    const epNow = surfaceParking.findFreeBayAhead?.(e.i, v.s, v.type, simT, 65, v._routeMem);
    if (epNow) {
      v._wantPark = true;
      v._parkGoalEdgeId = e.i;
      v._parkGoalBayIdx = epNow._bayIdx ?? -1;
      if (!v.dest) v.dest = { x: epNow.curbX, z: epNow.curbZ };
      else { v.dest.x = epNow.curbX; v.dest.z = epNow.curbZ; }
      return true;
    }
  }

  if (((v.uid + simTick) & 7) !== 0) return false;
  if ((v._parkCheckCooldownUntil || 0) > simT) return false;
  if (_lastAssignTick !== simTick) { _lastAssignTick = simTick; _tickAssignCount = 0; }
  if (_tickAssignCount >= 6) return false;
  _tickAssignCount++;
  v._parkCheckCooldownUntil = simT + 3.0;

  const curX = e.midX, curZ = e.midZ;
  const inCert = isPointInCertifiedRegion(curX, curZ);
  let nearDest = false;
  if (v.dest && Number.isFinite(v.dest.x) && Number.isFinite(v.dest.z)) {
    const dDest = Math.hypot(v.dest.x - curX, v.dest.z - curZ);
    nearDest = dDest < (inCert ? 340 : 180);
  }
  const hasDriver = Boolean(v._privateDriver);
  // In certified Gambir precinct, convert a deterministic share of arriving commuters/visitors into real parkers
  const gambirVisitor = inCert && ((v.uid * 2654435761) >>> 0) % 100 < 38;
  if (!nearDest && !hasDriver && !gambirVisitor) return false;

  // Prefer open semantic POI parking targets when compiled multi-source semantics are loaded
  let searchX = curX, searchZ = curZ;
  if (simSemantics && typeof simSemantics.findParkingTargetForArea === 'function') {
    const semTgt = simSemantics.findParkingTargetForArea(curX, curZ, v.type, hour, v.uid);
    if (semTgt) { searchX = semTgt.x; searchZ = semTgt.z; }
  }

  const found = surfaceParking.findNearestVacantBayEdge(searchX, searchZ, v.type, inCert ? 290 : 190, simT, _tgtTmp);
  if (!found || found.edgeId < 0) return false;

  v._wantPark = true;
  v._parkGoalEdgeId = found.edgeId;
  v._parkGoalBayIdx = found.bayIdx;
  if (!v.dest) v.dest = { x: found.x, z: found.z };
  else { v.dest.x = found.x; v.dest.z = found.z; }
  if (v._odPlan) { v._odPlan.ids.length = 0; v._odPlan.idx = 0; }
  return true;
}

/**
 * Early LHT curb-lane pre-sorting + gentle deceleration ahead of a vacant bay or compound gate turnoff.
 */
export function prepareParkingApproach(v, e, simT, surfaceParking, barrierGraph) {
  if (!v || !e || !v._wantPark || v.portal || v._wreck) return false;
  if (e.isToll || e.bus) return false;

  // 1) Vacant bay directly ahead on current edge: move to lane 0 and ease down to safe pull-in speed
  const ep = surfaceParking?.findFreeBayAhead?.(e.i, v.s, v.type, simT, 62, v._routeMem);
  if (ep) {
    const ds = ep.edgeS - v.s;
    if (v.lane > 0) v._wantLane = 0;
    if (ds >= -0.4 && ds <= 48.0) {
      v._blinkDir = -1;
      const cap = Math.max(1.8, Math.sqrt(3.0 + 5.8 * Math.max(0, ds - 1.2)));
      if (v.v > cap) v.v = cap;
    }
    return true;
  }

  // 2) Next edge is our target parking aisle or a compound vehicle gate: shift to lane 0 early!
  if (v.nx && (v.nx.i === v._parkGoalEdgeId || barrierGraph?.isCompoundGateEdge?.(v.nx.i))) {
    const distEnd = e.pl.L - v.s;
    if (distEnd < 65) {
      if (v.lane > 0) v._wantLane = 0;
      if (distEnd < 32) {
        v._blinkDir = -1;
        const cap = Math.max(3.5, Math.sqrt(12.0 + 4.5 * Math.max(0, distEnd - 2.0)));
        if (v.v > cap) v.v = cap;
      }
      return true;
    }
  }
  return false;
}
