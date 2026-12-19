/**
 * 3-Brain Vehicle Behavior Controller (`src/sim/traffic/physics/three-brain-controller.js`).
 *
 * Pure, zero-GC, deterministic vehicle intelligence split by real Indonesian vehicle class:
 *   1. 4W / Heavy Brain: forbids OSM `service` driveways as through-traffic shortcuts (access-only
 *      near origin/destination/parking), and routes `_wantExitWorld` vehicles cleanly toward their
 *      assigned outbound perimeter slab cut.
 *   2. 2W Motorcycle Brain: Ruang Henti Khusus (RHK) red-light staging up to `+2.2 m` past queue stop
 *      while staying strictly behind zebra crosswalk / intersection box, plus lane-filtering only
 *      through verified `>= 1.05 m` sub-lane gaps (never clipping cars or riding onto sidewalks).
 *   3. TransJakarta BRT Brain: headway anti-bunching so trailing buses on the same corridor trim
 *      cruise speed and extend halte dwell when another bus is `< 95 m` ahead, preventing bumper-to-bumper
 *      bus convoys inside intersection boxes.
 */

export const SERVICE_ACCESS_RADIUS_M = 140;
export const MOTO_RHK_MAX_ADVANCE_M = 2.2;
export const MOTO_FILTER_MIN_GAP_M = 1.05;
export const BUS_BUNCH_THRESHOLD_M = 95.0;
export const BUS_BUNCH_EXTRA_DWELL_S = 4.5;
export const BUS_BUNCH_MAX_DWELL_S = 14.0;

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function isServiceAccessOnlyEdge(e) {
  if (!e) return false;
  if (e.bus || e.isToll || e.isArtery || e._isLink || e._isUTurnLink || e._internalJuncId >= 0) return false;
  const cls = e.r?.c || '';
  return cls === 'service';
}

/**
 * Brain 1: 4W / Heavy access-only gating + outbound border-exit scoring.
 * Returns a deterministic multiplier/penalty (`< 1` strongly penalizes shortcutting).
 */
export function evaluateCarAccessAndExit(veh, candEdge, borderMgr = null, out = null, barrierGraph = null) {
  const res = out || { allowed: true, penalty: 1.0, exitBonus: 0 };
  res.allowed = true;
  res.penalty = 1.0;
  res.exitBonus = 0;
  if (!veh || !candEdge) return res;
  const is2W = veh.type === 'moto';
  const isHeavy = veh.type === 'bus' || veh.type === 'coach' || veh.type === 'truck' || veh.type === 'container';

  let penalty = 1.0;
  if (isServiceAccessOnlyEdge(candEdge)) {
    const wantPark = Boolean(veh._wantPark || veh._bayTarget);
    const isGoalEdge = veh._parkGoalEdgeId >= 0 && candEdge.i === veh._parkGoalEdgeId;
    const isCompoundGate = Boolean(barrierGraph && barrierGraph.isCompoundGateEdge(candEdge.i));
    const isCompoundAisle = Boolean(barrierGraph && barrierGraph.isCompoundServiceEdge(candEdge.i));
    const curIsService = isServiceAccessOnlyEdge(veh.e);
    let nearDest = false;
    const dest = veh.dest;
    if (dest && Number.isFinite(dest.x) && Number.isFinite(dest.z)) {
      const dx = candEdge.midX - dest.x;
      const dz = candEdge.midZ - dest.z;
      nearDest = (dx * dx + dz * dz) <= SERVICE_ACCESS_RADIUS_M * SERVICE_ACCESS_RADIUS_M;
    }
    if (!is2W && !wantPark && !nearDest && !curIsService) {
      res.allowed = false;
      res.penalty = isHeavy ? 0.0 : 0.002;
      return res;
    }
    if (isHeavy) {
      penalty = 0.005;
    } else if (isGoalEdge) {
      penalty = 3.2;
    } else if (wantPark && (isCompoundGate || isCompoundAisle)) {
      penalty = 2.15;
    } else if (wantPark) {
      penalty = 1.55;
    } else if (is2W) {
      penalty = (nearDest || curIsService) ? 1.0 : 0.42;
    } else {
      penalty = 0.65;
    }
  }

  let exitBonus = 0;
  if (veh._wantExitWorld) {
    if (!veh._exitTarget && borderMgr && typeof borderMgr.findNearestOutboundBorder === 'function') {
      veh._exitTarget = borderMgr.findNearestOutboundBorder(veh.e?.midX ?? 0, veh.e?.midZ ?? 0, veh.type);
    }
    const tgt = veh._exitTarget;
    if (tgt && candEdge.pl?.p?.length >= 2) {
      if (candEdge.i === tgt.edgeId || candEdge.atSlab || candEdge.atSlabExit) {
        exitBonus = 24.0;
      } else {
        const curD = Math.hypot((veh.e?.midX ?? candEdge.midX) - tgt.x, (veh.e?.midZ ?? candEdge.midZ) - tgt.z);
        const nxtD = Math.hypot(candEdge.midX - tgt.x, candEdge.midZ - tgt.z);
        exitBonus = clamp((curD - nxtD) * 0.14, -8.0, 12.0);
      }
    }
  }

  res.penalty = penalty;
  res.exitBonus = exitBonus;
  return res;
}

/**
 * Brain 2: 2W Motorcycle RHK red-light staging & safe sub-lane gap filtering.
 * Mutates `out` in place (zero GC).
 */
export function evaluateMotoRhkAndSublane(out, {
  isStoppedAtRed = false,
  stopLineS = Infinity,
  crosswalkStartS = Infinity,
  curS = 0,
  frontM = 1.0,
  queueGapM = 0,
  leftGapM = 0,
  rightGapM = 0,
  laneHalfWidthM = 1.65,
  leaderSpeed = 0,
  isSplittingAllowed = true,
} = {}) {
  out.canFilter = false;
  out.filterDir = 0;
  out.maxLateralOffsetM = 0;
  out.rhkAdvanceM = 0;

  // Hard sidewalk/curb ceiling: moto lateral offset never leaves carriageway lane envelope
  const maxSafeLat = Math.max(0.25, laneHalfWidthM - 0.62);

  if (isStoppedAtRed && Number.isFinite(stopLineS)) {
    const hardZebraBack = Number.isFinite(crosswalkStartS) ? (crosswalkStartS - 0.35) : stopLineS;
    const rhkCap = Math.min(stopLineS, hardZebraBack);
    const roomPastNose = rhkCap - (curS + frontM);
    if (roomPastNose > 0.25 && roomPastNose <= MOTO_RHK_MAX_ADVANCE_M + 2.5) {
      out.rhkAdvanceM = clamp(roomPastNose, 0, MOTO_RHK_MAX_ADVANCE_M);
    }
  }

  if (!isSplittingAllowed || leaderSpeed > 7.5) return out;
  const bestLeft = leftGapM >= MOTO_FILTER_MIN_GAP_M;
  const bestRight = rightGapM >= MOTO_FILTER_MIN_GAP_M;
  if (bestLeft || bestRight || (queueGapM >= MOTO_FILTER_MIN_GAP_M && isStoppedAtRed)) {
    out.canFilter = true;
    // Prefer right side between lanes (Indonesian LHT inner seam away from pedestrian curb!)
    if (bestRight && (!bestLeft || rightGapM >= leftGapM - 0.15)) {
      out.filterDir = -1;
      out.maxLateralOffsetM = Math.min(maxSafeLat, (rightGapM - 0.55) * 0.5);
    } else if (bestLeft) {
      out.filterDir = 1;
      out.maxLateralOffsetM = Math.min(maxSafeLat, (leftGapM - 0.55) * 0.5);
    }
  }
  return out;
}

/**
 * Brain 3: TransJakarta BRT & corridor bus anti-bunching headway regulator.
 * Mutates `out` in place (zero GC).
 */
export function evaluateBuswayAntiBunching(out, {
  sameBusAheadDist = Infinity,
  baseDwellS = 0,
  isDwelling = false,
  isAtBusStop = false,
} = {}) {
  out.speedMul = 1.0;
  out.dwellExtendS = 0;
  out.targetDwellS = baseDwellS;
  out.bunching = false;

  if (!Number.isFinite(sameBusAheadDist) || sameBusAheadDist >= BUS_BUNCH_THRESHOLD_M) {
    return out;
  }

  out.bunching = true;
  const closeness = clamp(1.0 - Math.max(0, sameBusAheadDist) / BUS_BUNCH_THRESHOLD_M, 0, 1);
  out.speedMul = +(clamp(1.0 - closeness * 0.28, 0.72, 1.0)).toFixed(3);
  if (isDwelling || isAtBusStop) {
    out.dwellExtendS = +(closeness * BUS_BUNCH_EXTRA_DWELL_S).toFixed(2);
    out.targetDwellS = Math.min(BUS_BUNCH_MAX_DWELL_S, baseDwellS + out.dwellExtendS);
  }
  return out;
}

/** Zero-GC positional fast path for 2W RHK red-light staging inside `_stepVisibleTraffic`. */
export function evaluateMotoRhkFast(out, stopLineS, crosswalkStartS, curS, frontM) {
  out.rhkAdvanceM = 0;
  if (!Number.isFinite(stopLineS)) return out;
  const hardZebraBack = Number.isFinite(crosswalkStartS) ? (crosswalkStartS - 0.35) : stopLineS;
  const rhkCap = stopLineS < hardZebraBack ? stopLineS : hardZebraBack;
  const roomPastNose = rhkCap - (curS + frontM);
  if (roomPastNose > 0.25 && roomPastNose <= MOTO_RHK_MAX_ADVANCE_M + 2.5) {
    out.rhkAdvanceM = roomPastNose < MOTO_RHK_MAX_ADVANCE_M ? roomPastNose : MOTO_RHK_MAX_ADVANCE_M;
  }
  return out;
}

/** Zero-GC positional fast path for TransJakarta BRT anti-bunching inside `_stepVisibleTraffic`. */
export function evaluateBusBunchFast(out, sameBusAheadDist, baseDwellS, isAtBusStop) {
  if (!Number.isFinite(sameBusAheadDist) || sameBusAheadDist >= BUS_BUNCH_THRESHOLD_M) {
    out.bunching = false;
    out.speedMul = 1.0;
    out.dwellExtendS = 0;
    out.targetDwellS = baseDwellS;
    return out;
  }
  const d = sameBusAheadDist > 0 ? sameBusAheadDist : 0;
  const closeness = clamp(1.0 - d / BUS_BUNCH_THRESHOLD_M, 0, 1);
  out.bunching = true;
  out.speedMul = clamp(1.0 - closeness * 0.28, 0.72, 1.0);
  if (isAtBusStop) {
    out.dwellExtendS = closeness * BUS_BUNCH_EXTRA_DWELL_S;
    const tgt = baseDwellS + out.dwellExtendS;
    out.targetDwellS = tgt < BUS_BUNCH_MAX_DWELL_S ? tgt : BUS_BUNCH_MAX_DWELL_S;
  } else {
    out.dwellExtendS = 0;
    out.targetDwellS = baseDwellS;
  }
  return out;
}
