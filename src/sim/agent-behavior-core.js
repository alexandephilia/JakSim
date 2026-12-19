/**
 * Unified Behavioral Architecture Core for JakSim (Pedestrians + Drivers).
 *
 * Pure ES module (zero Three.js, zero Math.random(), zero hot-loop allocations):
 *   1. AgentRouteMemory: bounded ring-buffer episodic memory shared by pedestrians and drivers
 *      (failed segments/edges, failed doors, failed venues, failed parking bays, recent segments,
 *      failed sidestep sides) with TTL and world-revision invalidation.
 *   2. Portal Envelope & Tactical Door Selection: validates physical clearance of portal entry/exit
 *      envelopes against `localCrowdNav` + `roadNear`, and chooses doors by total travel+queue utility.
 *   3. Single Motion Commit Authority (`commitPedestrianMotion`): validates & commits a single
 *      atomic `(x, y, z, vx, vz, yaw)` step per tick with legal transition tagging (`TRANS_*`).
 *   4. Driver Tactical Intelligence: speed-adaptive 2-edge lookahead lane planning, anti-oscillation
 *      lane commitment, congestion/memory edge scoring, circular wait-cycle detection, and explicit
 *      human-readable `releaseCondition` stop proofs.
 *   5. Twelve Zero-Violation Invariants Evaluator (`evaluateTwelveInvariants`).
 */

export const TRANS_NONE          = 0;
export const TRANS_PORTAL_EXIT   = 1;
export const TRANS_HYDRATE       = 2;
export const TRANS_BOARD         = 3;
export const TRANS_ALIGHT        = 4;
export const TRANS_DISASTER_EJECT = 5;

const MEM_SLOTS = 4;

/* ============================================================================
   1. UNIFIED EPISODIC ROUTE MEMORY (ZERO-GC FIXED RING BUFFERS)
   ============================================================================ */

export function createAgentRouteMemory() {
  return {
    failSegId: new Int32Array(MEM_SLOTS).fill(-1),
    failSegUntil: new Float32Array(MEM_SLOTS),
    failSegRev: new Int32Array(MEM_SLOTS),
    failSegPtr: 0,

    failDoorId: new Int32Array(MEM_SLOTS).fill(-1),
    failDoorUntil: new Float32Array(MEM_SLOTS),
    failDoorPtr: 0,

    failVenueId: new Int32Array(MEM_SLOTS).fill(-1),
    failVenueUntil: new Float32Array(MEM_SLOTS),
    failVenuePtr: 0,

    failBayId: new Int32Array(MEM_SLOTS).fill(-1),
    failBayUntil: new Float32Array(MEM_SLOTS),
    failBayPtr: 0,

    recentSegId: new Int32Array(MEM_SLOTS).fill(-1),
    recentSegPtr: 0,

    failSideKey: -1,
    failSideDir: 0,
    failSideUntil: 0,
  };
}

export function resetAgentRouteMemory(mem) {
  if (!mem) return;
  mem.failSegId.fill(-1);
  mem.failSegUntil.fill(0);
  mem.failSegRev.fill(0);
  mem.failSegPtr = 0;
  mem.failDoorId.fill(-1);
  mem.failDoorUntil.fill(0);
  mem.failDoorPtr = 0;
  mem.failVenueId.fill(-1);
  mem.failVenueUntil.fill(0);
  mem.failVenuePtr = 0;
  mem.failBayId.fill(-1);
  mem.failBayUntil.fill(0);
  mem.failBayPtr = 0;
  mem.recentSegId.fill(-1);
  mem.recentSegPtr = 0;
  mem.failSideKey = -1;
  mem.failSideDir = 0;
  mem.failSideUntil = 0;
}

function _markSlot(ids, untils, ptrName, mem, id, simT, ttl, revs = null, worldRev = 0) {
  if (!mem || !(id >= 0)) return;
  const exp = simT + ttl;
  for (let i = 0; i < MEM_SLOTS; i++) {
    if (ids[i] === id) {
      untils[i] = exp;
      if (revs) revs[i] = worldRev | 0;
      return;
    }
  }
  const slot = mem[ptrName] & (MEM_SLOTS - 1);
  mem[ptrName] = (slot + 1) & (MEM_SLOTS - 1);
  ids[slot] = id;
  untils[slot] = exp;
  if (revs) revs[slot] = worldRev | 0;
}

function _isSlotActive(ids, untils, id, simT, revs = null, worldRev = -1) {
  if (!(id >= 0)) return false;
  for (let i = 0; i < MEM_SLOTS; i++) {
    if (ids[i] === id && untils[i] > simT) {
      if (revs && worldRev >= 0 && revs[i] !== (worldRev | 0)) continue;
      return true;
    }
  }
  return false;
}

export function markFailedSegment(mem, segId, simT, ttl = 28, worldRev = 0) {
  _markSlot(mem.failSegId, mem.failSegUntil, 'failSegPtr', mem, segId | 0, simT, ttl, mem.failSegRev, worldRev);
}

export function isSegmentFailed(mem, segId, simT, worldRev = -1) {
  if (!mem) return false;
  return _isSlotActive(mem.failSegId, mem.failSegUntil, segId | 0, simT, mem.failSegRev, worldRev);
}

export function markFailedDoor(mem, doorKey, simT, ttl = 32) {
  if (!mem) return;
  _markSlot(mem.failDoorId, mem.failDoorUntil, 'failDoorPtr', mem, doorKey | 0, simT, ttl);
}

export function isDoorFailed(mem, doorKey, simT) {
  if (!mem) return false;
  return _isSlotActive(mem.failDoorId, mem.failDoorUntil, doorKey | 0, simT);
}

export function markFailedVenue(mem, affId, simT, ttl = 45) {
  if (!mem) return;
  _markSlot(mem.failVenueId, mem.failVenueUntil, 'failVenuePtr', mem, affId | 0, simT, ttl);
}

export function isVenueFailed(mem, affId, simT) {
  if (!mem) return false;
  return _isSlotActive(mem.failVenueId, mem.failVenueUntil, affId | 0, simT);
}

export function markFailedBay(mem, bayIdx, simT, ttl = 40) {
  if (!mem) return;
  _markSlot(mem.failBayId, mem.failBayUntil, 'failBayPtr', mem, bayIdx | 0, simT, ttl);
}

export function isBayFailed(mem, bayIdx, simT) {
  if (!mem) return false;
  return _isSlotActive(mem.failBayId, mem.failBayUntil, bayIdx | 0, simT);
}

export function pushRecentSegment(mem, segId) {
  if (!mem || !(segId >= 0)) return;
  const r = mem.recentSegId;
  if (r[0] === segId) return;
  r[3] = r[2];
  r[2] = r[1];
  r[1] = r[0];
  r[0] = segId | 0;
}

export function recentSegmentPenalty(mem, segId) {
  if (!mem || !(segId >= 0)) return 0;
  const r = mem.recentSegId;
  if (r[0] === segId) return 115;
  if (r[1] === segId) return 75;
  if (r[2] === segId) return 42;
  if (r[3] === segId) return 20;
  return 0;
}

export function markFailedSide(mem, obsKey, sideDir, simT, ttl = 8.0) {
  if (!mem || !sideDir) return;
  mem.failSideKey = obsKey | 0;
  mem.failSideDir = sideDir > 0 ? 1 : -1;
  mem.failSideUntil = simT + ttl;
}

export function getBlockedSide(mem, obsKey, simT) {
  if (!mem || mem.failSideUntil <= simT) return 0;
  if (mem.failSideKey >= 0 && obsKey >= 0 && mem.failSideKey !== (obsKey | 0)) return 0;
  return mem.failSideDir;
}

/* ============================================================================
   2. PORTAL ENVELOPE RESOLUTION & TACTICAL DOOR SELECTION
   ============================================================================ */

const _PORTAL_DISTS = [1.45, 1.15, 1.85, 0.85, 2.25];
const _PORTAL_LATS = [0.45, 0.0, -0.45, 0.90, -0.90];
const _portalResolveTmp = { hit: false, x: 0, z: 0, hitKind: 0 };

/**
 * Validates and computes a physical exterior exit point (`outX`, `outZ`) for a doorway so exiting
 * NPCs never target the interior of a street planter, lamp post, bollard, or live carriageway.
 */
export function resolvePortalExitEnvelope(doorX, doorZ, nx, nz, y, localCrowdNav, roadNearFn, out, keepLeftSign = 1) {
  const ol = Math.hypot(nx, nz) || 1;
  const ux = nx / ol, uz = nz / ol;
  // In +X=East, +Z=South, left of outward (ux, uz) is (+uz, -ux).
  const lx = uz * keepLeftSign, lz = -ux * keepLeftSign;
  let bestX = doorX + ux * 1.45, bestZ = doorZ + uz * 1.45;
  let bestClr = -999;
  let foundClear = false;
  for (let di = 0; di < _PORTAL_DISTS.length && !foundClear; di++) {
    const dist = _PORTAL_DISTS[di];
    for (let li = 0; li < _PORTAL_LATS.length; li++) {
      const lat = _PORTAL_LATS[li];
      const cx = doorX + ux * dist + lx * lat;
      const cz = doorZ + uz * dist + lz * lat;
      const onRd = roadNearFn ? Boolean(roadNearFn(cx, cz, -1, 0.05)) : false;
      if (onRd) continue;
      const clr = localCrowdNav?.measureStaticClearance
        ? localCrowdNav.measureStaticClearance(cx, y, cz, 0.24)
        : 0.5;
      if (clr >= 0.0) {
        bestX = cx; bestZ = cz; bestClr = clr; foundClear = true;
        break;
      }
      if (clr > bestClr) { bestClr = clr; bestX = cx; bestZ = cz; }
    }
  }
  if (!foundClear && localCrowdNav?.resolveStaticPoint) {
    if (localCrowdNav.resolveStaticPoint(bestX, y, bestZ, 0.36, _portalResolveTmp, false).hit) {
      const rx = _portalResolveTmp.x, rz = _portalResolveTmp.z;
      const onRd = roadNearFn ? Boolean(roadNearFn(rx, rz, -1, 0.05)) : false;
      if (!onRd && Math.hypot(rx - doorX, rz - doorZ) <= 4.5) {
        bestX = rx; bestZ = rz;
        bestClr = localCrowdNav.measureStaticClearance ? localCrowdNav.measureStaticClearance(rx, y, rz, 0.22) : 0;
        foundClear = bestClr >= -0.05;
      }
    }
  }
  out.outX = bestX;
  out.outZ = bestZ;
  out.clearance = bestClr;
  out.valid = foundClear;
  return out;
}

const _envProbeTmp = { outX: 0, outZ: 0, clearance: 0, valid: true };

/**
 * Intention-driven tactical portal selector: scores every doorway of an affordance by total
 * effective travel time (walk distance + queue wait + exterior crowd + road crossing + recent failure
 * memory + physical exit obstruction) instead of blindly picking the closest coordinate.
 */
export function selectTacticalPortalDoor(aff, px, py, pz, pedId, simT, mem, opts = {}) {
  const {
    doorApproachMap = null,
    countDoorCrowd = null,
    segmentClearOfFastRoad = null,
    isApproachClear = null,
    localCrowdNav = null,
    roadNear = null,
    allowAcrossRoad = false,
    out = null,
  } = opts;
  const aps = (Array.isArray(aff?._accessPoints) && aff._accessPoints.length > 0) ? aff._accessPoints : null;
  const affId = aff?.id ?? -1;
  const nCand = aps ? aps.length : 1;
  const navRev = (localCrowdNav?.obstacles?._staticRev ?? localCrowdNav?._staticRev ?? 0) | 0;
  let bestIdx = 0;
  let bestScore = Infinity;
  let bestDoor = aps ? aps[0] : aff;
  let bestOutX = 0, bestOutZ = 0, bestValid = true;
  let secondIdx = -1, secondScore = Infinity, secondDoor = null, secondOutX = 0, secondOutZ = 0, secondValid = true;

  for (let i = 0; i < nCand; i++) {
    const d = aps ? aps[i] : aff;
    if (!d || !Number.isFinite(d.x) || !Number.isFinite(d.z)) continue;
    const dy = d.y ?? aff.y ?? 0.24;
    const ox = d.outX ?? aff.outX ?? 0;
    const oz = d.outZ ?? aff.outZ ?? 1;
    const ol = Math.hypot(ox, oz) || 1;
    const nx = ox / ol, nz = oz / ol;
    const dk = affId >= 0 ? (affId * 16 + i) : -1;
    const dist = Math.hypot(d.x - px, d.z - pz);
    const approachCnt = (dk >= 0 && doorApproachMap) ? (doorApproachMap.get(dk) || 0) : 0;
    /* Memoize static exit envelope per door & static-obstacle revision (cuts ~25 spatial queries/door -> 0 in steady state!) */
    let eOutX, eOutZ, eValid;
    if (d._envNav === localCrowdNav && d._envRd === roadNear && d._envRev === navRev && Number.isFinite(d._envOutX)) {
      eOutX = d._envOutX; eOutZ = d._envOutZ; eValid = d._envValid;
    } else {
      resolvePortalExitEnvelope(d.x, d.z, nx, nz, dy, localCrowdNav, roadNear, _envProbeTmp, 1);
      eOutX = _envProbeTmp.outX; eOutZ = _envProbeTmp.outZ; eValid = _envProbeTmp.valid;
      d._envNav = localCrowdNav; d._envRd = roadNear; d._envRev = navRev;
      d._envOutX = eOutX; d._envOutZ = eOutZ; d._envValid = eValid;
    }
    const extCrowd = countDoorCrowd ? countDoorCrowd(eOutX, eOutZ) : 0;
    const elevPen = (!Number.isFinite(py) || Math.abs(dy - py) <= 2.0) ? 0 : 85;
    const roadPen = (!allowAcrossRoad && dist > 5.0 && segmentClearOfFastRoad && !segmentClearOfFastRoad(px, pz, d.x, d.z, 0.30)) ? 115 : 0;
    const failPen = (dk >= 0 && mem && isDoorFailed(mem, dk, simT)) ? 140 : 0;
    const obsPen = eValid ? 0 : 65;
    const queuePen = approachCnt * 9.5 + extCrowd * 7.5;
    const tie = ((pedId + i) & 3) * 0.15;
    const score = dist + queuePen + elevPen + roadPen + failPen + obsPen + tie;
    if (score < bestScore) {
      secondIdx = bestIdx; secondScore = bestScore; secondDoor = bestDoor;
      secondOutX = bestOutX; secondOutZ = bestOutZ; secondValid = bestValid;
      bestScore = score; bestIdx = i; bestDoor = d;
      bestOutX = eOutX; bestOutZ = eOutZ; bestValid = eValid;
    } else if (score < secondScore) {
      secondIdx = i; secondScore = score; secondDoor = d;
      secondOutX = eOutX; secondOutZ = eOutZ; secondValid = eValid;
    }
  }

  /* Lazy winner-only wall-visibility check: avoid ray-marching losing doors unless the top door is wall-blocked! */
  if (!allowAcrossRoad && isApproachClear && secondDoor && nCand > 1) {
    const bDist = Math.hypot(bestDoor.x - px, bestDoor.z - pz);
    const bY = Number.isFinite(py) ? py : (bestDoor.y ?? aff.y ?? 0.24);
    if (bDist > 3.5 && !isApproachClear(px, bY, pz, bestDoor.x, bestDoor.z, 1.85)) {
      const penalizedBest = bestScore + 135;
      if (secondScore < penalizedBest) {
        const sDist = Math.hypot(secondDoor.x - px, secondDoor.z - pz);
        const sWallPen = (sDist > 3.5 && !isApproachClear(px, bY, pz, secondDoor.x, secondDoor.z, 1.85)) ? 135 : 0;
        if (secondScore + sWallPen < penalizedBest) {
          bestIdx = secondIdx; bestScore = secondScore + sWallPen; bestDoor = secondDoor;
          bestOutX = secondOutX; bestOutZ = secondOutZ; bestValid = secondValid;
        }
      }
    }
  }

  const dy = bestDoor.y ?? aff.y ?? 0.24;
  const ox = bestDoor.outX ?? aff.outX ?? 0;
  const oz = bestDoor.outZ ?? aff.outZ ?? 1;
  const ol = Math.hypot(ox, oz) || 1;
  const nx = ox / ol, nz = oz / ol;
  const dk = affId >= 0 ? (affId * 16 + bestIdx) : -1;
  const approachCnt = (dk >= 0 && doorApproachMap) ? (doorApproachMap.get(dk) || 0) : 0;
  let dx = bestDoor.x, dz = bestDoor.z;
  const entryMag = approachCnt >= 1 ? Math.min(1.4, Math.max(0.45, 0.45 + Math.floor((approachCnt - 1) / 2) * 0.40)) : 0.45;
  const entrySgn = approachCnt >= 3 && ((approachCnt + (pedId & 1)) & 1) ? -1 : 1;
  const lx = dx - nz * entrySgn * entryMag, lz = dz + nx * entrySgn * entryMag;
  const latOnRd = roadNear ? Boolean(roadNear(lx, lz, -1, 0.05)) : false;
  const latBlocked = !latOnRd && (localCrowdNav?.isStaticBlocked
    ? localCrowdNav.isStaticBlocked(lx, dy, lz, 0.22, -0.05)
    : (localCrowdNav?.measureStaticClearance ? localCrowdNav.measureStaticClearance(lx, dy, lz, 0.22) < -0.05 : false));
  if (!latOnRd && !latBlocked) { dx = lx; dz = lz; }
  const res = out || {};
  res.id = affId; res.x = dx; res.y = dy; res.z = dz;
  res.outX = bestOutX; res.outZ = bestOutZ;
  res.nx = nx; res.nz = nz;
  res.yaw = bestDoor.yaw ?? aff.yaw ?? Math.atan2(-nz, nx);
  res.kind = aff.kind; res.name = aff.name || aff.kind;
  res._doorKey = dk; res._doorIdx = bestIdx; res._exitValid = bestValid;
  return res;
}

/* ============================================================================
   3. SINGLE MOTION COMMIT AUTHORITY (PEDESTRIANS)
   ============================================================================ */

const _commitObsTmp = { hit: false, x: 0, z: 0, hitKind: 0 };
const _commitVehTmp = { hit: false, x: 0, z: 0, vehSpeed: 0, pushX: 0, pushZ: 0 };

/**
 * Single authoritative commit for free-space pedestrian motion per tick:
 * advances along the validated steering vector, resolves static/vehicle/water boundaries once,
 * locks vertical elevation to solid walkable surfaces, updates damped velocity + heading, and
 * detects any illegal unannounced teleport.
 */
export function commitPedestrianMotion(p, prop, world, dt, out) {
  const preX = p.x, preZ = p.z;
  const stepD = Math.min(prop.maxDist, Math.max(0, prop.speed * dt));
  let nx = preX + prop.dirX * stepD;
  let nz = preZ + prop.dirZ * stepD;
  let rejected = false;
  let hitStatic = false;
  let hitVehicle = false;

  if (world.isBlocked && world.isBlocked(nx, nz)) {
    nx = preX; nz = preZ; rejected = true;
  } else {
    if (world.resolveStatic && world.resolveStatic(nx, p.y, nz, prop.radius, _commitObsTmp, prop.exX, prop.exZ, prop.exR)) {
      if (!world.isWater || !world.isWater(_commitObsTmp.x, p.y, _commitObsTmp.z)) {
        nx = _commitObsTmp.x; nz = _commitObsTmp.z;
        hitStatic = true;
      }
    }
    if (world.resolveVehicle && world.resolveVehicle(nx, p.y, nz, prop.radius + 0.06, _commitVehTmp)) {
      if (!world.isWater || !world.isWater(_commitVehTmp.x, p.y, _commitVehTmp.z)) {
        nx = _commitVehTmp.x; nz = _commitVehTmp.z;
        hitVehicle = true;
      }
    }
  }

  const disp = Math.hypot(nx - preX, nz - preZ);
  const maxLegalStep = Math.max(0.65, prop.speed * Math.max(dt, 0.05) * 2.6 + 0.55);
  let illegalTeleport = false;
  if ((prop.transitionTag | 0) === TRANS_NONE && disp > maxLegalStep) {
    // Clamp unannounced jump back to physical stride envelope instead of teleporting.
    const sc = maxLegalStep / disp;
    nx = preX + (nx - preX) * sc;
    nz = preZ + (nz - preZ) * sc;
    illegalTeleport = true;
  }

  p.x = nx;
  p.z = nz;
  if (world.followSurfaceY) {
    world.followSurfaceY(p, prop.fallbackY, prop.lerpRate || 6.0, dt);
  }
  if (dt > 1e-4) {
    const vk = Math.min(1, dt * 8.0);
    const ivx = (nx - preX) / dt;
    const ivz = (nz - preZ) / dt;
    p._vx = Number.isFinite(p._vx) ? (p._vx + (ivx - p._vx) * vk) : ivx;
    p._vz = Number.isFinite(p._vz) ? (p._vz + (ivz - p._vz) * vk) : ivz;
  }
  const hSpd = Math.hypot(p._vx || 0, p._vz || 0);
  if (hSpd > 0.20 && world.stepYaw) {
    p.yaw = world.stepYaw(p.yaw, Math.atan2(-p._vz, p._vx), dt, 6.8, 5.2);
  }
  if (out) {
    out.moved = !rejected && disp > 1e-4;
    out.rejected = rejected;
    out.hitStatic = hitStatic;
    out.hitVehicle = hitVehicle;
    out.illegalTeleport = illegalTeleport;
    out.disp = disp;
  }
  return out;
}

/* ============================================================================
   4. DRIVER TACTICAL INTELLIGENCE & CAUSAL STOP PROOFS
   ============================================================================ */

/**
 * Computes speed-adaptive lane preparation distance and 2-edge lookahead target lane (Indonesian LHT:
 * lane 0 = leftmost/slow/left-turn, lane n-1 = rightmost/fast/right-turn/U-turn).
 */
export function planDriverLookaheadLane(curLane, numLanes, distToEndM, nextEdgeLenM, vehSpeed, turn1, turn2, jArmEdge, isLaneAllowedFn, out) {
  out.wantLane = -1;
  out.blinkDir = 0;
  out.lookaheadHops = 0;
  if (numLanes < 2) return out;
  const prepM = Math.min(165, Math.max(48, vehSpeed * 7.2 + 32));
  if (distToEndM <= prepM && turn1 !== 0) {
    if (jArmEdge && isLaneAllowedFn) {
      if (!isLaneAllowedFn(jArmEdge, curLane, turn1)) {
        let bestL = -1, bestD = 99;
        for (let l = 0; l < numLanes; l++) {
          if (isLaneAllowedFn(jArmEdge, l, turn1) && Math.abs(l - curLane) < bestD) {
            bestD = Math.abs(l - curLane); bestL = l;
          }
        }
        if (bestL >= 0) { out.wantLane = bestL; out.lookaheadHops = 1; }
      }
    } else {
      // TURN_LEFT = 1, TURN_RIGHT = 2, TURN_UTURN = 3
      if (turn1 === 1 && curLane > 0) { out.wantLane = 0; out.lookaheadHops = 1; }
      else if ((turn1 === 2 || turn1 === 3) && curLane < numLanes - 1) { out.wantLane = numLanes - 1; out.lookaheadHops = 1; }
    }
  }
  if (out.wantLane < 0 && turn2 !== 0 && (distToEndM + nextEdgeLenM) <= prepM) {
    if (turn2 === 1 && curLane > 0) { out.wantLane = 0; out.lookaheadHops = 2; }
    else if ((turn2 === 2 || turn2 === 3) && curLane < numLanes - 1) { out.wantLane = numLanes - 1; out.lookaheadHops = 2; }
  }
  if (out.wantLane >= 0 && out.wantLane !== curLane) {
    out.blinkDir = out.wantLane > curLane ? 1 : -1;
  }
  return out;
}

/**
 * Adjusts an outgoing edge's routing score using the driver's episodic failed-edge memory and
 * live downstream congestion so drivers naturally detour around deadlocks/spillback without random wandering.
 */
export function applyDriverMemoryAndCongestionScore(baseW, candEdgeId, occ01, mem, simT, isFailedAllowed = true) {
  let w = baseW;
  if (isFailedAllowed && mem && isSegmentFailed(mem, candEdgeId, simT)) {
    w *= 0.04;
  }
  if (occ01 > 0.72) {
    const excess = (occ01 - 0.72) / 0.28;
    w *= Math.max(0.15, 1.0 - excess * 0.78);
  }
  return w;
}

const _cycleVisited = new Int32Array(8);

/**
 * Zero-GC circular wait-dependency detector (`A -> B -> ... -> A`) for junction deadlock breaking.
 */
export function detectWaitDependencyCycle(startUid, getBlockerUid, maxDepth = 6) {
  if (!(startUid >= 0) || typeof getBlockerUid !== 'function') return false;
  const lim = Math.min(maxDepth, _cycleVisited.length);
  let cur = startUid;
  for (let d = 0; d < lim; d++) {
    _cycleVisited[d] = cur;
    const next = getBlockerUid(cur);
    if (!(next >= 0)) return false;
    if (next === startUid) return true;
    for (let j = 0; j <= d; j++) {
      if (_cycleVisited[j] === next) return false;
    }
    cur = next;
  }
  return false;
}

/**
 * Produces an explicit causal release condition string for any stopped vehicle's `stopEvidence`.
 */
export function describeStopReleaseCondition(ev) {
  if (!ev || !ev.reason) return 'moving';
  const r = ev.reason;
  // Matches STOP_* codes in traffic.js:
  // 1=VEHICLE_AHEAD, 2=RED_SIGNAL, 3=CROSSWALK_PED, 4=SPILLBACK, 5=JUNCTION_CLEAR,
  // 6=BUS_DWELL, 7=RIDE_HAIL_BOARD, 8=PARKING_MANEUVER, 9=INCIDENT, 10=RAIL_CROSSING,
  // 11=DISASTER, 12=UNKNOWN
  if (r === 1) return ev.blockerId >= 0 ? `leader #${ev.blockerId} accelerates (gap ${ev.distM >= 0 ? ev.distM : '?'}m)` : 'leader accelerates';
  if (r === 2) return ev.signalId >= 0 ? `APILL #${ev.signalId} turns green (phase ${ev.phase || 'r'})` : 'signal turns green';
  if (r === 3) return ev.pedId >= 0 ? `pedestrian #${ev.pedId} clears crosswalk` : 'pedestrians clear crosswalk';
  if (r === 4) return ev.outEdgeId >= 0 ? `downstream edge #${ev.outEdgeId} frees space (free ${ev.freeM >= 0 ? ev.freeM : '?'}m)` : 'downstream corridor clears';
  if (r === 5) return ev.blockerId >= 0 ? `conflicting vehicle #${ev.blockerId} clears junction` : 'junction conflict box clears';
  if (r === 6) return 'bus boarding/alighting dwell completes';
  if (r === 7) return ev.pedId >= 0 ? `passenger #${ev.pedId} finishes boarding/alighting` : 'ride-hail pickup/dropoff finishes';
  if (r === 8) return ev.bayIdx >= 0 ? `parking bay #${ev.bayIdx} maneuver finishes` : 'parking/SPBU maneuver finishes';
  if (r === 9) return ev.incidentId >= 0 ? `incident #${ev.incidentId} clears` : 'road incident clears';
  if (r === 10) return 'rail crossing gate opens';
  if (r === 11) return 'disaster hazard/cut clears';
  return 'BUG_UNATTRIBUTED_STOP';
}

/* ============================================================================
   5. TWELVE ZERO-VIOLATION BEHAVIORAL INVARIANTS EVALUATOR
   ============================================================================ */

export function evaluateTwelveInvariants(s = {}) {
  const checks = {
    runtimeExceptions: (s.runtimeExceptions | 0) === 0,
    identityLoss: (s.identityLoss | 0) === 0,
    ownershipConflicts: (s.ownershipConflicts | 0) === 0,
    parkingDoubleBookings: (s.parkingDoubleBookings | 0) === 0,
    illegalTeleports: (s.illegalTeleports | 0) === 0,
    unexplainedVehicleStops: (s.unexplainedVehicleStops | 0) === 0,
    persistentWallPenetrations: (s.persistentWallPenetrations | 0) === 0,
    invalidEntranceTraversals: (s.invalidEntranceTraversals | 0) === 0,
    unreachableWithoutRecovery: (s.unreachableWithoutRecovery | 0) === 0,
    livelockWithoutReplan: (s.livelockWithoutReplan | 0) === 0,
    invalidActivityLocations: (s.invalidActivityLocations | 0) === 0,
    ledgerRenderDrift: (s.ledgerRenderDrift | 0) === 0,
  };
  let passed = 0;
  const failed = [];
  for (const k in checks) {
    if (checks[k]) passed++;
    else failed.push(k);
  }
  return { ok: failed.length === 0, passed, total: 12, failed, checks };
}
