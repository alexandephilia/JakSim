/**
 * Authoritative Multimodal Trip Transaction Manager (JakSim).
 *
 * Enforces strict 1:1 passenger conservation across:
 *   - Ride-hailing (Gojek/GoCar — 128 regional slots, real OD curb routing, zero rideDur timer dumps)
 *   - TransJakarta BRT (per-bus passengers Set, doorOpen, alight-before-board, dwell interlock, live pose sync)
 *   - Rail (KRL/MRT/LRT/ARS/KAI — turnstile tap, alight-before-board, passengersCrossing door interlock)
 *   - Multi-segment non-levitating vertical stair/ramp/escalator paths (clamped slope <= 30 deg)
 *   - Disaster emergency egress at exact live vehicle/bus/train pose (zero teleports, zero ghost traps)
 *
 * Pure ES module (no Three.js dependency, zero Math.random(), zero hot-loop GC).
 */
import { clamp } from './unified-agent-kernel.js';

export const RIDE_HAIL_SLOT_COUNT = 128;
export const MAX_BUS_CAPACITY = 42;
export const MAX_TRAIN_CAPACITY = 180;
export const MAX_BUS_DWELL_HOLD_S = 6.5;
export const MAX_TRAIN_DWELL_HOLD_S = 7.0;
export const MAX_STAIR_SLOPE = 0.577; // tan(30 deg) — prevents 67-deg concrete-piercing slopes!

export const TX_MODE_NONE = 0;
export const TX_MODE_RIDE_HAIL = 1;
export const TX_MODE_TJ = 2;
export const TX_MODE_RAIL = 3;
export const TX_MODE_PRIVATE_VEH = 4;
export const TX_MODE_MIKRO = 5;

/**
 * Build a non-levitating multi-segment vertical polyline from ground (gx, gy, gz)
 * to elevated/underground target (tx, ty, tz).
 *
 * If |dy| / horizDist exceeds MAX_STAIR_SLOPE (30 deg, e.g. Stasiun Juanda's 9.91m / 4.2m = 67 deg!),
 * inserts switchback intermediate landings perpendicular to the horizontal chord so every
 * flight remains at a realistic human stair/escalator grade (<= 30 deg) with zero vertical snaps.
 */
export function buildMultiSegmentVerticalPath(gx, gy, gz, tx, ty, tz, opts = null) {
  const dx = tx - gx;
  const dz = tz - gz;
  const dy = ty - gy;
  const horiz = Math.hypot(dx, dz);
  const absDy = Math.abs(dy);

  if (opts?.waypoints && Array.isArray(opts.waypoints) && opts.waypoints.length >= 2) {
    return _finalizeWaypoints(opts.waypoints);
  }

  /* Gentle ramp or flat connector: direct 2-point path */
  if (absDy < 0.35 || (horiz > 0.5 && absDy / horiz <= MAX_STAIR_SLOPE)) {
    return _finalizeWaypoints([
      [gx, gy, gz],
      [tx, ty, tz],
    ]);
  }

  /* Steep climb/descent (e.g. elevated KRL/MRT/LRT or compact tower): construct exact switchback flights (<= 28.4 deg) */
  const dirX = horiz > 1e-3 ? dx / horiz : (opts?.dirX ?? 1);
  const dirZ = horiz > 1e-3 ? dz / horiz : (opts?.dirZ ?? 0);
  const perpX = -dirZ;
  const perpZ = dirX;
  const sideSign = opts?.sideSign ?? 1;
  const flights = absDy > 7.5 ? 4 : 2;
  const flightDy = absDy / flights;
  const targetSlope = 0.54; // ~28.37 deg, strictly below MAX_STAIR_SLOPE (30 deg)
  const stepDu = horiz / flights;
  const halfLand = Math.min(0.5, stepDu * 0.25);
  const effDu = Math.max(0, stepDu - (halfLand > 0.12 ? 2 * halfLand : 0));
  const minRunPerFlight = flightDy / targetSlope;
  const latRun = Math.max(2.4, Math.sqrt(Math.max(0, minRunPerFlight * minRunPerFlight - effDu * effDu)) + 0.2);

  const pts = [[gx, gy, gz]];
  for (let f = 1; f < flights; f++) {
    const frac = f / flights;
    const yL = gy + dy * frac;
    const baseX = gx + dx * frac;
    const baseZ = gz + dz * frac;
    const isOuter = (f & 1) === 1;
    const vOff = isOuter ? sideSign * latRun : 0;
    const lx = baseX + perpX * vOff;
    const lz = baseZ + perpZ * vOff;
    if (halfLand > 0.12) {
      pts.push([lx - dirX * halfLand, yL, lz - dirZ * halfLand]);
      pts.push([lx + dirX * halfLand, yL, lz + dirZ * halfLand]);
    } else {
      pts.push([lx, yL, lz]);
    }
  }
  pts.push([tx, ty, tz]);
  return _finalizeWaypoints(pts);
}

function _finalizeWaypoints(pts) {
  const n = pts.length;
  const cum = new Float32Array(n);
  let totalHoriz = 0;
  let total3D = 0;
  let maxSlope = 0;
  for (let i = 1; i < n; i++) {
    const a = pts[i - 1], b = pts[i];
    const dh = Math.hypot(b[0] - a[0], b[2] - a[2]);
    const dy = Math.abs(b[1] - a[1]);
    const d3 = Math.hypot(dh, dy);
    totalHoriz += dh;
    total3D += d3;
    cum[i] = total3D;
    if (dh > 0.05 && dy > 0.02) {
      const sl = dy / dh;
      if (sl > maxSlope) maxSlope = sl;
    }
  }
  return { pts, cum, totalLen: Math.max(0.1, total3D), totalHoriz, maxSlope };
}

/**
 * Sample a multi-segment vertical path at arc-length distance `s` (reverse=true walks from end to start).
 * Writes into caller-owned `out = { x, y, z, dx, dz, slope, done }` with zero allocations.
 */
export function sampleVerticalPathInto(path, s, reverse, out) {
  const pts = path.pts;
  const cum = path.cum;
  const n = pts.length;
  const total = path.totalLen;
  const sc = clamp(reverse ? (total - s) : s, 0, total);
  let lo = 0;
  let hi = n - 2;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (cum[mid] <= sc) lo = mid;
    else hi = mid - 1;
  }
  const a = pts[lo];
  const b = pts[lo + 1];
  const segLen = Math.max(1e-5, cum[lo + 1] - cum[lo]);
  const u = clamp((sc - cum[lo]) / segLen, 0, 1);
  out.x = a[0] + (b[0] - a[0]) * u;
  out.y = a[1] + (b[1] - a[1]) * u;
  out.z = a[2] + (b[2] - a[2]) * u;
  const dir = reverse ? -1 : 1;
  const hdx = (b[0] - a[0]) * dir;
  const hdz = (b[2] - a[2]) * dir;
  const hl = Math.hypot(hdx, hdz);
  out.dx = hl > 1e-4 ? hdx / hl : 0;
  out.dz = hl > 1e-4 ? hdz / hl : 0;
  out.slope = hl > 1e-4 ? ((b[1] - a[1]) * dir) / hl : 0;
  out.done = s >= total - 0.05;
  return out;
}

const DEFAULT_PATH_MIN_HEADWAY = 0.75;
const DEFAULT_PATH_SOFT_HEADWAY = 1.05;

/**
 * Advance a pedestrian along a shared 1D vertical path (ramp/stair) with deterministic,
 * zero-GC headway spacing against anyone in the same direction within `minHeadwayM` (0.75 m).
 * Writes `{ nextS, speed, slowed }` into caller-owned `out` if provided.
 */
export function stepVerticalPathHeadway(buckets, key, pedId, myS, desiredSpd, dt, curTick, out = null, minHeadwayM = DEFAULT_PATH_MIN_HEADWAY) {
  const safeDt = (Number.isFinite(dt) && dt > 0) ? dt : 0;
  const safeS = Number.isFinite(myS) ? myS : 0;
  const safeSpd = Math.max(0, Number.isFinite(desiredSpd) ? desiredSpd : 0);
  const hasId = typeof pedId === 'number' && Number.isFinite(pedId) && pedId >= 0;
  if (!buckets || !hasId) {
    const nextS = safeS + safeSpd * safeDt;
    if (out) { out.nextS = nextS; out.speed = safeSpd; out.slowed = false; }
    return nextS;
  }

  let b = buckets.get(key);
  if (!b) {
    b = { ids: [], start: [], s: [], v: [], tick: [], count: 0 };
    buckets.set(key, b);
  }

  let myIdx = -1;
  let minGap = Infinity;
  let leaderV = safeSpd;
  let leaderAdvance = 0;
  let write = 0;
  for (let i = 0; i < b.count; i++) {
    const tk = b.tick[i];
    if (curTick - tk > 1) continue;
    const id = b.ids[i];
    const os = b.s[i];
    const ov = b.v[i];
    if (write !== i) {
      b.ids[write] = id;
      b.start[write] = b.start[i];
      b.s[write] = os;
      b.v[write] = ov;
      b.tick[write] = tk;
    }
    if (id === pedId) {
      myIdx = write;
    } else {
      // The leader may have taken a different time step, or not moved yet.
      const refS = tk === curTick ? b.start[i] : os;
      const gap = refS - safeS;
      if ((gap > 1e-4 || (gap >= -1e-4 && id < pedId)) && gap < minGap) {
        minGap = gap;
        leaderV = ov;
        leaderAdvance = os - refS;
      }
    }
    write++;
  }
  b.count = write;

  let effSpd = safeSpd;
  let slowed = false;
  const softHeadway = Math.max(minHeadwayM + 0.25, DEFAULT_PATH_SOFT_HEADWAY);
  if (minGap < minHeadwayM) {
    slowed = true;
    if (leaderV <= 0.02) {
      effSpd = minGap > minHeadwayM * 0.85 ? safeSpd * 0.2 : 0;
    } else {
      const ratio = clamp((minGap - 0.12) / Math.max(0.1, minHeadwayM - 0.12), 0.05, 1.0);
      effSpd = Math.min(safeSpd, Math.max(0.05, Math.min(leaderV, safeSpd) * ratio));
    }
  } else if (minGap < softHeadway && leaderV < safeSpd) {
    const t = (minGap - minHeadwayM) / (softHeadway - minHeadwayM);
    effSpd = leaderV + (safeSpd - leaderV) * t;
    slowed = effSpd < safeSpd * 0.92;
  }

  let nextS = safeS + effSpd * safeDt;
  if (minGap < Infinity) {
    const floorGap = leaderV <= 0.02 ? (minHeadwayM * 0.86) : (minHeadwayM * 0.72);
    const maxAllowedS = safeS + Math.max(0, minGap - floorGap + leaderAdvance);
    if (nextS > maxAllowedS) {
      nextS = Math.max(safeS, maxAllowedS);
      slowed = true;
    }
  }
  const actualV = safeDt > 1e-5 ? Math.max(0, (nextS - safeS) / safeDt) : effSpd;

  if (myIdx < 0) myIdx = b.count++;
  b.ids[myIdx] = pedId;
  b.start[myIdx] = safeS;
  b.s[myIdx] = nextS;
  b.v[myIdx] = actualV;
  b.tick[myIdx] = curTick;

  if (out) { out.nextS = nextS; out.speed = actualV; out.slowed = slowed; }
  return nextS;
}

/**
 * Remove a pedestrian from a vertical path headway bucket once they exit/finish the ramp or stair.
 */
export function removeVerticalPathHeadway(buckets, key, pedId) {
  if (!buckets || typeof pedId !== 'number' || pedId < 0) return;
  const b = buckets.get(key);
  if (!b || !b.count) return;
  for (let i = 0; i < b.count; i++) {
    if (b.ids[i] === pedId) {
      const last = b.count - 1;
      if (i !== last) {
        b.ids[i] = b.ids[last];
        b.start[i] = b.start[last];
        b.s[i] = b.s[last];
        b.v[i] = b.v[last];
        b.tick[i] = b.tick[last];
      }
      b.count = last;
      return;
    }
  }
}

/**
 * Bounded deterministic road-graph A* routing between two drivable edges for Gojek/GoCar OD trips.
 * Returns an array of edge references `[startEdge, ..., goalEdge]` or null if unreachable within budget.
 */
export function findRoadEdgeRoute(startEdge, goalEdge, maxExpansions = 192, canUseEdgeFn = null) {
  if (!startEdge || !goalEdge) return null;
  if (startEdge === goalEdge) return [startEdge];
  const gx = goalEdge.midX ?? 0;
  const gz = goalEdge.midZ ?? 0;

  const gScore = new Map();
  const parent = new Map();
  const closed = new Set();
  const openList = [];

  const hOf = (e) => Math.hypot((e.midX ?? 0) - gx, (e.midZ ?? 0) - gz);
  gScore.set(startEdge, 0);
  openList.push({ e: startEdge, f: hOf(startEdge) });

  let bestEdge = startEdge;
  let bestH = hOf(startEdge);
  let expanded = 0;

  while (openList.length > 0 && expanded < maxExpansions) {
    let bestIdx = 0;
    let bestF = openList[0].f;
    for (let i = 1; i < openList.length; i++) {
      if (openList[i].f < bestF) {
        bestF = openList[i].f;
        bestIdx = i;
      }
    }
    const cur = openList[bestIdx].e;
    openList[bestIdx] = openList[openList.length - 1];
    openList.pop();
    if (closed.has(cur)) continue;
    closed.add(cur);
    expanded++;

    if (cur === goalEdge) {
      return _reconstructEdgePath(parent, goalEdge);
    }
    const curH = hOf(cur);
    if (curH < bestH) {
      bestH = curH;
      bestEdge = cur;
    }

    const outs = cur.out;
    if (!outs || !outs.length) continue;
    const curG = gScore.get(cur) || 0;
    const curLen = cur.pl?.L || 25;
    for (let i = 0; i < outs.length; i++) {
      const nb = outs[i];
      if (!nb || closed.has(nb) || nb.bus) continue;
      if (canUseEdgeFn && !canUseEdgeFn(nb)) continue;
      const ng = curG + curLen;
      const prevG = gScore.get(nb);
      if (prevG === undefined || ng < prevG) {
        gScore.set(nb, ng);
        parent.set(nb, cur);
        openList.push({ e: nb, f: ng + hOf(nb) });
      }
    }
  }

  /* Partial best-progress corridor route when destination is further than expansion cap */
  if (bestEdge !== startEdge) {
    return _reconstructEdgePath(parent, bestEdge);
  }
  return null;
}

function _reconstructEdgePath(parent, endEdge) {
  const rev = [];
  let cur = endEdge;
  let guard = 0;
  while (cur && guard++ < 512) {
    rev.push(cur);
    cur = parent.get(cur);
  }
  rev.reverse();
  return rev;
}

function _createRideHailSlot(idx) {
  return {
    idx,
    txId: 0,
    active: false,
    state: 'free', // free | waiting | claimed | stopped | boarding | riding | dropping | alighted | done
    pedId: -1,
    citizenId: -1,
    wantKind: 'moto',
    x: 0,
    y: 0,
    z: 0,
    edge: null,
    edgeS: 0,
    vehUid: -1,
    vehX: 0,
    vehY: 0,
    vehZ: 0,
    vehYaw: 0,
    destAffId: -1,
    destX: NaN,
    destY: 0.24,
    destZ: NaN,
    dropEdge: null,
    dropS: 0,
    dropX: NaN,
    dropY: 0.24,
    dropZ: NaN,
    pickupRoute: null,
    pickupRouteIdx: 0,
    odRoute: null,
    odRouteIdx: 0,
    timer: 0,
    travelDistM: 0,
    managedByTripTx: true,
    emergencyEgress: false,
    emergencyLethal: false,
  };
}

function _normalizeExternalHailSlot(slot, idx) {
  slot.idx = idx;
  slot.txId = slot.txId || 0;
  slot.active = false;
  slot.state = 'free';
  slot.pedId = -1;
  slot.citizenId = -1;
  slot.wantKind = 'moto';
  slot.x = 0; slot.y = 0; slot.z = 0;
  slot.edge = null; slot.edgeS = 0;
  slot.vehUid = -1;
  slot.vehX = 0; slot.vehY = 0; slot.vehZ = 0; slot.vehYaw = 0;
  slot.destAffId = -1;
  slot.destX = NaN; slot.destY = 0.24; slot.destZ = NaN;
  slot.dropEdge = null; slot.dropS = 0;
  slot.dropX = NaN; slot.dropY = 0.24; slot.dropZ = NaN;
  slot.pickupRoute = null; slot.pickupRouteIdx = 0;
  slot.odRoute = null; slot.odRouteIdx = 0;
  slot.timer = 0;
  slot.travelDistM = 0;
  slot.managedByTripTx = true;
  slot.emergencyEgress = false;
  slot.emergencyLethal = false;
  slot.rideDur = undefined;
  return slot;
}

const _bridgePoseTmp = { x: 0, y: 0, z: 0, yaw: 0, v: 0, edge: null, edgeId: -1, lane: 0, s: 0, wrecked: false, doorOpen: false, dwell: 0 };
const _interlockTmp = { boardingActive: 0, alightingActive: 0, holdDoors: false };

/**
 * Create the authoritative Multimodal Trip Transaction Manager.
 */
export function createTripTransactionManager(ctx = null, opts = {}) {
  const slotCount = Math.max(32, opts.rideHailSlots || RIDE_HAIL_SLOT_COUNT);
  let hailSlots;
  if (Array.isArray(opts.existingHailPool) && opts.existingHailPool.length > 0) {
    hailSlots = opts.existingHailPool;
    while (hailSlots.length < slotCount) hailSlots.push(_createRideHailSlot(hailSlots.length));
    for (let i = 0; i < hailSlots.length; i++) _normalizeExternalHailSlot(hailSlots[i], i);
  } else {
    hailSlots = Array.from({ length: slotCount }, (_, idx) => _createRideHailSlot(idx));
  }

  /* Strict 1:1 passenger conservation registry: citizenId -> { mode, vehicleId, txId, destAffId, destX, destZ } */
  const passengerOwners = new Map();
  // A pedestrian crossing a door is not necessarily on a passenger manifest.
  const crossings = new Map();

  function _canClaim(vehicle, pedId, capacity) {
    if (passengerOwners.has(pedId) || hailByPed.has(pedId) || vehicle.alightingPeds.size) return false;
    const pending = crossings.get(pedId);
    if (pending) return pending === vehicle && vehicle.boardingPeds.has(pedId);
    return vehicle.passengers.size + vehicle.boardingPeds.size < capacity;
  }

  function _endBoard(vehicle, pedId) {
    if (vehicle.boardingPeds.delete(pedId)) {
      crossings.delete(pedId);
      if (vehicle.train) syncRailCrossings(vehicle);
    }
  }

  function _clearCrossings(vehicle) {
    for (const id of vehicle.boardingPeds) crossings.delete(id);
    for (const id of vehicle.alightingPeds) crossings.delete(id);
    vehicle.boardingPeds.clear();
    vehicle.alightingPeds.clear();
  }

  /* Per-bus authoritative occupancy & door-interlock ledger */
  const buses = new Map();

  /* Per-train authoritative occupancy & door-interlock ledger */
  const trains = new Map();

  /* Fast active ride-hail lookup by pedId & vehUid */
  const hailByPed = new Map();
  const hailByVeh = new Map();

  let _nextTxId = 1;

  const stats = {
    requests: 0,
    claimed: 0,
    motoBoards: 0,
    carBoards: 0,
    dropoffs: 0,
    activeWaiting: 0,
    activeRiding: 0,
    completedRideHail: 0,
    completedTJ: 0,
    completedRail: 0,
    tjBoardings: 0,
    tjAlightings: 0,
    railBoardings: 0,
    railAlightings: 0,
    emergencyEgresses: 0,
    abortedTrips: 0,
    conservationViolations: 0,
  };

  function _ensureBus(busId) {
    let b = buses.get(busId);
    if (!b) {
      b = {
        id: busId,
        passengers: new Set(),
        alightingPeds: new Set(),
        boardingPeds: new Set(),
        doorOpen: false,
        _doorForcedClosed: false,
        deckId: -1,
        route: 0,
        dwell: 0,
        dwellHoldSec: 0,
        maxDwellHoldSec: MAX_BUS_DWELL_HOLD_S,
        x: 0,
        y: 0.24,
        z: 0,
        tx: 1,
        tz: 0,
        wrecked: false,
        aliveTick: 0,
      };
      buses.set(busId, b);
    }
    return b;
  }

  function _ensureTrain(trainId) {
    let tr = trains.get(trainId);
    if (!tr) {
      tr = {
        id: trainId,
        passengers: new Set(),
        alightingPeds: new Set(),
        boardingPeds: new Set(),
        doorOpen: 0,
        stationId: null,
        dwellHoldSec: 0,
        maxDwellHoldSec: MAX_TRAIN_DWELL_HOLD_S,
        train: null,
        stop: null,
        x: 0,
        y: 1.35,
        z: 0,
        mode: 'krl',
        wrecked: false,
        aliveTick: 0,
      };
      trains.set(trainId, tr);
    }
    return tr;
  }

  function _registerOwner(pedId, mode, vehicleId, txId, destAffId = -1, destX = NaN, destZ = NaN) {
    const prev = passengerOwners.get(pedId);
    if (prev) {
      /* Enforce strict 1:1 ownership: detach stale owner before re-binding */
      _forceDetachOwner(pedId, prev);
    }
    passengerOwners.set(pedId, { mode, vehicleId, txId, destAffId, destX, destZ });
  }

  function _forceDetachOwner(pedId, owner) {
    if (!owner) return;
    if (owner.mode === TX_MODE_TJ) {
      const b = buses.get(owner.vehicleId);
      if (b) {
        b.passengers.delete(pedId);
        b.alightingPeds.delete(pedId);
        b.boardingPeds.delete(pedId);
      }
    } else if (owner.mode === TX_MODE_RAIL) {
      const tr = trains.get(owner.vehicleId);
      if (tr) {
        tr.passengers.delete(pedId);
        tr.alightingPeds.delete(pedId);
        tr.boardingPeds.delete(pedId);
      }
    } else if (owner.mode === TX_MODE_RIDE_HAIL) {
      const slot = hailByPed.get(pedId);
      if (slot) _releaseHailSlot(slot, false);
    }
    passengerOwners.delete(pedId);
  }

  function _releaseHailSlot(slot, completed = false) {
    if (!slot) return;
    const driver = slot.vehUid >= 0 ? ctx?.tripBridge?.getVehicleByUid?.(slot.vehUid) : null;
    if (driver && (driver.hailReq === slot || (!driver.hailReq && driver.passengerId === slot.pedId))) {
      driver.passengerId = -1;
      driver.carryingPax = false;
      driver.hailReq = null;
      driver._holdCurb = false;
      ctx.tripBridge.clearVehicleRouteOverride?.(slot.vehUid);
    }
    if (slot.pedId >= 0) {
      if (hailByPed.get(slot.pedId) === slot) hailByPed.delete(slot.pedId);
      const owner = passengerOwners.get(slot.pedId);
      if (owner && owner.mode === TX_MODE_RIDE_HAIL && owner.txId === slot.txId) {
        passengerOwners.delete(slot.pedId);
      }
    }
    if (slot.vehUid >= 0 && hailByVeh.get(slot.vehUid) === slot) {
      hailByVeh.delete(slot.vehUid);
    }
    if (completed) {
      stats.completedRideHail++;
      stats.dropoffs++;
    }
    slot.active = false;
    slot.state = 'free';
    slot.managedByTripTx = true;
    slot.pedId = -1;
    slot.citizenId = -1;
    slot.vehUid = -1;
    slot.edge = null;
    slot.dropEdge = null;
    slot.pickupRoute = null;
    slot.pickupRouteIdx = 0;
    slot.odRoute = null;
    slot.odRouteIdx = 0;
    slot.timer = 0;
    slot.travelDistM = 0;
    slot.emergencyEgress = false;
    slot.emergencyLethal = false;
    slot.destAffId = -1;
    slot.destX = NaN;
    slot.destZ = NaN;
    slot.dropX = NaN;
    slot.dropZ = NaN;
  }

  /* ============================================================================
     1. RIDE-HAILING (GOJEK / GOCAR) — REAL OD ROUTING, ZERO RANDOM rideDur!
     ============================================================================ */

  function requestRideHail({
    pedId,
    citizenId = pedId,
    wantKind = 'moto',
    x,
    y = 0.24,
    z,
    pickupEdge,
    pickupS = 0,
    destAffId = -1,
    destX = NaN,
    destY = 0.24,
    destZ = NaN,
    dropEdge = null,
    dropS = 0,
    dropX = destX,
    dropY = destY,
    dropZ = destZ,
  }) {
    if (!pickupEdge || pedId < 0) return null;
    if (hailByPed.has(pedId)) return hailByPed.get(pedId);
    if (passengerOwners.has(pedId) || crossings.has(pedId)) return null;

    let slot = null;
    for (let i = 0; i < hailSlots.length; i++) {
      if (!hailSlots[i].active) {
        slot = hailSlots[i];
        break;
      }
    }
    if (!slot) return null;

    slot.txId = _nextTxId++;
    slot.active = true;
    slot.state = 'waiting';
    slot.managedByTripTx = true;
    slot.pedId = pedId;
    slot.citizenId = citizenId;
    slot.wantKind = wantKind === 'car' ? 'car' : 'moto';
    slot.x = x;
    slot.y = y;
    slot.z = z;
    slot.edge = pickupEdge;
    slot.edgeS = clamp(pickupS, 2, Math.max(2, (pickupEdge.pl?.L || 20) - 2));
    slot.vehUid = -1;
    slot.vehX = x;
    slot.vehY = y;
    slot.vehZ = z;
    slot.vehYaw = 0;
    slot.destAffId = destAffId;
    slot.destX = Number.isFinite(destX) ? destX : dropX;
    slot.destY = destY;
    slot.destZ = Number.isFinite(destZ) ? destZ : dropZ;
    slot.dropEdge = dropEdge || null;
    slot.dropS = dropEdge ? clamp(dropS, 2, Math.max(2, (dropEdge.pl?.L || 20) - 2)) : 0;
    slot.dropX = Number.isFinite(dropX) ? dropX : slot.destX;
    slot.dropY = dropY;
    slot.dropZ = Number.isFinite(dropZ) ? dropZ : slot.destZ;
    slot.pickupRoute = null;
    slot.pickupRouteIdx = 0;
    slot.odRoute = null;
    slot.odRouteIdx = 0;
    slot.timer = 0;
    slot.travelDistM = 0;
    slot.emergencyEgress = false;
    slot.emergencyLethal = false;

    hailByPed.set(pedId, slot);
    stats.requests++;
    return slot;
  }

  /**
   * Assign nearest eligible roaming Gojek/GoCar driver (even upstream on adjacent edges!)
   * and compute an actual road-graph route to the pickup curb.
   */
  function assignNearestDriver(req, vehicles, maxDist = 260, canUseEdgeFn = null) {
    if (!req || !req.active || req.state !== 'waiting' || !vehicles || !vehicles.length) return null;
    let bestV = null;
    let bestScore = maxDist;
    const isMoto = req.wantKind === 'moto';
    for (let i = 0; i < vehicles.length; i++) {
      const v = vehicles[i];
      if (!v || v.hailReq || v.spbu || v._wreck || !v.e || v.e.isToll || v.e.bus) continue;
      if (hailByVeh.has(v.uid)) continue;
      const okKind = isMoto
        ? (v.sub === 'motoOjol' || (v.type === 'moto' && v.isOjol))
        : (v.type === 'taxi' || (v.type === 'car' && (v.sub === 'car' || v.sub === 'hatch' || v.sub === 'sedan')));
      if (!okKind) continue;
      const vx = v.x ?? v.e.midX ?? 0;
      const vz = v.z ?? v.e.midZ ?? 0;
      const d = Math.hypot(vx - req.x, vz - req.z);
      if (d >= bestScore) continue;
      /* Prefer drivers already on the same edge behind pickupS */
      let score = d;
      if (v.e === req.edge) {
        const ds = req.edgeS - (v.s || 0);
        if (ds >= 2.5 && ds <= 95) score = ds * 0.65;
        else if (ds < 0) score = d + 120;
      }
      if (score < bestScore) {
        bestScore = score;
        bestV = v;
      }
    }
    if (!bestV) return null;
    return claimRideHail(req, bestV, canUseEdgeFn);
  }

  function claimRideHail(req, vehicle, canUseEdgeFn = null) {
    if (!req || !req.active || req.state !== 'waiting' || !vehicle || vehicle.hailReq || vehicle._wreck) return null;
    const pickupRoute = vehicle.e === req.edge
      ? [req.edge]
      : findRoadEdgeRoute(vehicle.e, req.edge, 240, canUseEdgeFn);
    if (!pickupRoute && vehicle.e !== req.edge) return null;

    req.state = 'claimed';
    req.vehUid = vehicle.uid;
    req.timer = 0;
    req.pickupRoute = pickupRoute;
    req.pickupRouteIdx = 0;
    vehicle.hailReq = req;
    hailByVeh.set(vehicle.uid, req);
    stats.claimed++;
    return vehicle;
  }

  function markDriverArrivedPickup(req, vehicle, vx, vy, vz, vyaw) {
    if (!req || !req.active) return false;
    req.state = 'stopped';
    req.timer = 0;
    req.vehX = vx;
    req.vehY = vy;
    req.vehZ = vz;
    req.vehYaw = vyaw;
    return true;
  }

  /**
   * Citizen physically boards the waiting Gojek/GoCar at the pickup curb.
   * Vehicle takes strict ownership (`vehicle.passengerId`, `vehicle.carryingPax = true`)
   * and computes an actual road-graph route to citizen's real `dropEdge` / `destAffId`!
   */
  function boardRideHail(req, vehicle = null, canUseEdgeFn = null) {
    if (!req || !req.active || (req.state !== 'stopped' && req.state !== 'boarding')) return false;
    if (crossings.has(req.pedId) || passengerOwners.has(req.pedId)) return false;
    req.state = 'riding';
    req.timer = 0;
    req.travelDistM = 0;
    req.lastRideX = req.vehX;
    req.lastRideZ = req.vehZ;

    const startEdge = vehicle?.e || req.edge;
    if (startEdge && req.dropEdge) {
      req.odRoute = findRoadEdgeRoute(startEdge, req.dropEdge, 240, canUseEdgeFn);
      req.odRouteIdx = 0;
    } else {
      req.odRoute = null;
      req.odRouteIdx = 0;
    }

    if (vehicle) {
      vehicle.carryingPax = true;
      vehicle.passengerId = req.pedId;
      vehicle.hailReq = req;
    }

    _registerOwner(req.pedId, TX_MODE_RIDE_HAIL, req.vehUid, req.txId, req.destAffId, req.destX, req.destZ);
    if (req.wantKind === 'moto') stats.motoBoards++;
    else stats.carBoards++;
    return true;
  }

  /**
   * Authoritative next-edge selector for a Gojek/GoCar driver executing either:
   *   - pickup approach (`state === 'claimed'`), routing to `req.edge`
   *   - passenger OD delivery (`state === 'riding'`), routing to `req.dropEdge` / `(req.destX, req.destZ)`!
   */
  function chooseDriverNextEdge(vehicle, currentEdge, candidates) {
    const req = vehicle?.hailReq || (vehicle ? hailByVeh.get(vehicle.uid) : null);
    if (!req || !req.active || !candidates || !candidates.length) return null;

    const isPickup = req.state === 'claimed';
    const isRiding = req.state === 'riding';
    if (!isPickup && !isRiding) return null;

    const route = isPickup ? req.pickupRoute : req.odRoute;
    if (route && route.length > 1) {
      const idx = route.indexOf(currentEdge);
      if (idx >= 0 && idx + 1 < route.length) {
        const nextPlanned = route[idx + 1];
        for (let i = 0; i < candidates.length; i++) {
          if (candidates[i] === nextPlanned) {
            if (isPickup) req.pickupRouteIdx = idx + 1;
            else req.odRouteIdx = idx + 1;
            return nextPlanned;
          }
        }
      }
    }

    /* Greedy progress toward actual pickup or real destination coordinates */
    const targetX = isPickup ? req.x : req.destX;
    const targetZ = isPickup ? req.z : req.destZ;
    if (!Number.isFinite(targetX) || !Number.isFinite(targetZ)) return null;

    let best = null;
    let bestD = Infinity;
    for (let i = 0; i < candidates.length; i++) {
      const c = candidates[i];
      if (!c || c.bus) continue;
      if (req.wantKind === 'moto' && c.isToll) continue;
      if (c === (isPickup ? req.edge : req.dropEdge)) return c;
      const d = Math.hypot((c.midX ?? 0) - targetX, (c.midZ ?? 0) - targetZ);
      if (d < bestD) {
        bestD = d;
        best = c;
      }
    }
    return best;
  }

  /**
   * Called by traffic engine every tick for a riding vehicle: updates live passenger coordinates
   * and detects arrival at the citizen's ACTUAL destination curb (ZERO random rideDur timer!).
   * Returns `'continue' | 'begin_drop' | 'alighted'`.
   */
  function stepRideHailVehicle(req, vehicle, curEdge, curS, vx, vy, vz, vyaw, dt) {
    if (!req || !req.active) return 'done';
    // Traffic writes vehX/Z before the pedestrian tick, so they are not the previous sample.
    const prevX = req.lastRideX, prevZ = req.lastRideZ;
    req.lastRideX = vx;
    req.lastRideZ = vz;
    req.vehX = vx;
    req.vehY = vy;
    req.vehZ = vz;
    req.vehYaw = vyaw;
    if (Number.isFinite(prevX) && Number.isFinite(prevZ)) {
      req.travelDistM += Math.hypot(vx - prevX, vz - prevZ);
    }
    // Live traffic already advances the curb timer and computes the sidewalk exit pose.
    if (!ctx?.tripBridge) req.timer += dt;
    const safeCurb = curEdge && !curEdge.isToll && !curEdge.bus && !curEdge._cut && curEdge.pl?.L >= 10;

    if (req.state === 'riding') {
      const onDropEdge = !!(req.dropEdge && curEdge === req.dropEdge);
      const distToDest = (Number.isFinite(req.destX) && Number.isFinite(req.destZ))
        ? Math.hypot(vx - req.destX, vz - req.destZ)
        : Infinity;

      const reachedDropTarget = safeCurb && onDropEdge && (req.dropS - curS <= 18) && (req.dropS - curS >= 0);
      const reachedDestRadius = safeCurb && distToDest <= 28 && req.travelDistM >= 8;
      if (reachedDropTarget || (reachedDestRadius && curS < curEdge.pl.L - 5)) {
        req.state = 'dropping';
        req.dropEdge = curEdge;
        req.dropS = reachedDropTarget
          ? clamp(req.dropS, 4, Math.max(4, curEdge.pl.L - 4))
          : clamp(curS + 10, 4, Math.max(4, curEdge.pl.L - 4));
        req.timer = 0;
        return 'begin_drop';
      }
      return 'continue';
    }

    if (req.state === 'dropping') {
      const gDrop = req.dropS - curS;
      if (!safeCurb || curEdge !== req.dropEdge || gDrop < -2.4) {
        req.state = 'riding';
        if (vehicle) vehicle._holdCurb = false;
        return 'continue';
      }
      if (!ctx?.tripBridge && gDrop <= 2.4 && Math.abs(vehicle?.v) < 0.85) {
        req.dropX = vx;
        req.dropY = vy;
        req.dropZ = vz;
        req.state = 'alighted';
        req.timer = 0;
        if (vehicle) {
          vehicle.carryingPax = false;
          vehicle.passengerId = -1;
          vehicle.hailReq = null;
          vehicle._holdCurb = false;
        }
        hailByVeh.delete(req.vehUid);
        passengerOwners.delete(req.pedId);
        return 'alighted';
      }
      return 'continue';
    }

    return req.state;
  }

  function completeRideHailAlight(req) {
    if (!req?.active) return;
    _releaseHailSlot(req, true);
  }

  function cancelRideHail(req, vehicle = null) {
    if (!req) return;
    if (vehicle) {
      vehicle.carryingPax = false;
      vehicle.passengerId = -1;
      vehicle.hailReq = null;
      vehicle._holdCurb = false;
    }
    if (req.active && req.state !== 'alighted' && req.state !== 'done') {
      stats.abortedTrips++;
    }
    _releaseHailSlot(req, false);
  }

  /**
   * Emergency disaster egress for a wrecked/impacted ride-hail vehicle.
   * Releases the rider at the ACTUAL wreck pose (NEVER teleports back to pickup!).
   */
  function triggerVehicleEmergencyEgress(vehUid, pose, isLethal = false) {
    const req = hailByVeh.get(vehUid);
    if (!req || !req.active) return null;
    if (pose) {
      if (Number.isFinite(pose.x)) req.vehX = req.dropX = pose.x;
      if (Number.isFinite(pose.y)) req.vehY = req.dropY = pose.y;
      if (Number.isFinite(pose.z)) req.vehZ = req.dropZ = pose.z;
    }
    req.emergencyEgress = true;
    req.emergencyLethal = !!isLethal;
    if (req.state === 'riding' || req.state === 'dropping' || req.state === 'boarding') {
      req.state = 'alighted';
      stats.emergencyEgresses++;
    } else {
      req.state = 'done';
    }
    hailByVeh.delete(vehUid);
    return {
      pedId: req.pedId,
      x: req.dropX,
      y: req.dropY,
      z: req.dropZ,
      lethal: req.emergencyLethal,
      req,
    };
  }

  /* ============================================================================
     2. TRANSJAKARTA BRT — PASSENGERS SET, ALIGHT-BEFORE-BOARD, DWELL INTERLOCK
     ============================================================================ */

  let _busFrameTick = 0;

  function _syncBusBridgeInterlock(b) {
    const bridge = ctx?.tripBridge;
    if (!bridge || !b) return;
    _interlockTmp.boardingActive = b.boardingPeds.size;
    _interlockTmp.alightingActive = b.alightingPeds.size;
    _interlockTmp.holdDoors = shouldHoldBusDwell(b.id);
    bridge.setBusDoorInterlock(b.id, _interlockTmp);
  }

  function beginBusFrame(busDwells, liveVehicles = null, dt = 0.05) {
    _busFrameTick++;
    const bridge = ctx?.tripBridge || null;
    /* First reset doorOpen on tracked buses; live dwell records reopen them */
    for (const b of buses.values()) {
      b.doorOpen = false;
      b.portal = null;
      b.vehicle = null;
      b._doorForcedClosed = false;
      b.deckId = -1;
      b.dwell = 0;
      /* O(1) offscreen live pose sync via traffic.js tripBridge (zero full-VEH scans!) */
      if (bridge) {
        const pose = bridge.getVehiclePose(b.id, _bridgePoseTmp);
        if (pose) {
          b.aliveTick = _busFrameTick;
          b.x = pose.x;
          b.y = pose.y;
          b.z = pose.z;
          b.dwell = pose.dwell || 0;
          b.wrecked = !!pose.wrecked;
          const rawBus = bridge.getBusByUid(b.id);
          const rawVeh = (!rawBus && bridge.getVehicleByUid) ? bridge.getVehicleByUid(b.id) : null;
          const busObj = rawBus || (rawVeh && rawVeh.type === 'mikro' ? rawVeh : null);
          if (busObj) {
            busObj.passengers = b.passengers;
            b.route = busObj.busRow || b.route;
          }
        }
      }
    }
    /* Fallback live positions for standalone unit tests without tripBridge */
    if (!bridge && liveVehicles && liveVehicles.length) {
      for (let i = 0; i < liveVehicles.length; i++) {
        const v = liveVehicles[i];
        if (!v || (v.type !== 'bus' && v.type !== 'mikro')) continue;
        const b = _ensureBus(v.uid);
        b.aliveTick = _busFrameTick;
        b.route = v.busRow || 0;
        b.wrecked = !!v._wreck;
        if (Number.isFinite(v.x) && Number.isFinite(v.z)) {
          b.x = v.x;
          b.y = Number.isFinite(v.y) ? v.y : b.y;
          b.z = v.z;
        } else if (v.e?.pl) {
          const pt = v.e.pl.at(clamp(v.s || 0, 0, v.e.pl.L));
          b.x = pt[0];
          b.z = pt[1];
          b.y = v.e.yat ? v.e.yat(clamp(v.s || 0, 0, v.e.pl.L)) : 0.24;
          b.tx = pt[2];
          b.tz = pt[3];
        }
        if (v._wreck && Number.isFinite(v._wreck.x) && Number.isFinite(v._wreck.z)) {
          b.x = v._wreck.x;
          b.y = v._wreck.y ?? b.y;
          b.z = v._wreck.z;
        }
        /* Keep bus.passengers reference synced onto live vehicle object without clobbering caller-owned doorOpen */
        v.passengers = b.passengers;
      }
    }
    /* Bind dwelling buses */
    if (busDwells && busDwells.length) {
      for (let i = 0; i < busDwells.length; i++) {
        const d = busDwells[i];
        if (d?.id == null || (d.veh && d.veh.uid !== d.id)) continue;
        const b = _ensureBus(d.id);
        b.vehicle = d.veh ?? null;
        if (d.veh) d.veh.passengers = b.passengers;
        b.aliveTick = _busFrameTick;
        b.x = d.x;
        b.y = d.y ?? 0.24;
        b.z = d.z;
        b.tx = d.tx ?? b.tx;
        b.tz = d.tz ?? b.tz;
        b.dwell = d.veh?.dwell ?? d.dwell ?? 0;
        b.route = d.route || b.route;
        b.wrecked = !!(d.wrecked || b.wrecked);
        b._doorForcedClosed = d.doorOpen === false || !busIsStopped(b);
        const crossingActive = b.boardingPeds.size > 0 || b.alightingPeds.size > 0;
        b.doorOpen = !b.wrecked && !b._doorForcedClosed && (b.dwell > 0.35 || (crossingActive && b.dwell >= 0.30));
        if (b.doorOpen && crossingActive && b.dwell <= 0.35) {
          b.dwellHoldSec = Math.min(b.maxDwellHoldSec, b.dwellHoldSec + Math.max(0, dt));
          if (b.dwellHoldSec >= b.maxDwellHoldSec) {
            _clearCrossings(b);
            b.doorOpen = false;
          }
        }
        /* Publish live occupancy/interlock flags back onto dwell record & traffic.js tripBridge */
        d.passengersCount = b.passengers.size;
        d.alightingCount = b.alightingPeds.size;
        d.boardingCount = b.boardingPeds.size;
        d.holdDwell = shouldHoldBusDwell(b.id);
        _syncBusBridgeInterlock(b);
      }
    }
    for (const b of buses.values()) {
      if (b.doorOpen) continue;
      b.dwellHoldSec = 0;
      // Absence from the dwell list means travel, not disappearance.
      if (bridge && b.aliveTick !== _busFrameTick && b.passengers.size) detachMissingVehicle(b);
      if (!b.boardingPeds.size && !b.alightingPeds.size) continue;
      _clearCrossings(b);
      _syncBusBridgeInterlock(b);
    }
  }

  function bindBusToDeck(busId, deckId) {
    const b = _ensureBus(busId);
    b.deckId = deckId;
    const crossingActive = b.boardingPeds.size > 0 || b.alightingPeds.size > 0;
    b.doorOpen = !b.wrecked && !b._doorForcedClosed && (b.dwell > 0.35 || (crossingActive && b.dwell >= 0.30));
    return b;
  }

  function busIsStopped(b) {
    const v = b.vehicle;
    return !v || (v.uid === b.id && v.doorOpen === true && v.dwell > 0 && !v._wreck && Math.abs(v.v ?? 0) < 0.1);
  }

  function busAcceptsBoarding(b) {
    return !!b?.doorOpen && !b.wrecked && b.dwell > 0.35 && busIsStopped(b);
  }

  function getBusState(busId) {
    return buses.get(busId) || null;
  }

  function isBusAlive(busId) {
    const b = buses.get(busId);
    return !!(b && b.aliveTick === _busFrameTick);
  }

  function beginBusAlight(busId, pedId) {
    const b = buses.get(busId);
    const owner = passengerOwners.get(pedId);
    if (!b?.doorOpen || b.wrecked || !busIsStopped(b) || crossings.has(pedId) || !b.passengers.has(pedId)
        || owner?.mode !== TX_MODE_TJ || owner.vehicleId !== busId) return null;
    crossings.set(pedId, b);
    b.alightingPeds.add(pedId);
    _syncBusBridgeInterlock(b);
    return b;
  }

  function finishBusAlight(busId, pedId) {
    const b = buses.get(busId);
    if (!b?.alightingPeds.delete(pedId)) return;
    crossings.delete(pedId);
    b.passengers.delete(pedId);
    passengerOwners.delete(pedId);
    stats.tjAlightings++;
    _syncBusBridgeInterlock(b);
    stats.completedTJ++;
  }

  function canBoardBus(busId, pendingAlighters = 0) {
    const b = buses.get(busId);
    if (!busAcceptsBoarding(b)) return false;
    if (b.alightingPeds.size > 0 || pendingAlighters > 0) return false;
    return b.passengers.size + b.boardingPeds.size < MAX_BUS_CAPACITY;
  }

  function beginBusBoard(busId, pedId) {
    const b = buses.get(busId);
    if (!busAcceptsBoarding(b)) return false;
    if (!_canClaim(b, pedId, MAX_BUS_CAPACITY)) return false;
    crossings.set(pedId, b);
    b.boardingPeds.add(pedId);
    _syncBusBridgeInterlock(b);
    return true;
  }

  function completeBusBoard(busId, pedId, destAffId = -1, destX = NaN, destZ = NaN) {
    const b = buses.get(busId);
    if (b?.passengers.has(pedId)) return true;
    if (!b?.doorOpen || b.wrecked || !busIsStopped(b) || !b.boardingPeds.has(pedId)
        || b.passengers.size >= MAX_BUS_CAPACITY || !_canClaim(b, pedId, MAX_BUS_CAPACITY)) {
      abortBusBoard(busId, pedId);
      return false;
    }
    _endBoard(b, pedId);
    b.passengers.add(pedId);
    _registerOwner(pedId, TX_MODE_TJ, busId, _nextTxId++, destAffId, destX, destZ);
    stats.tjBoardings++;
    _syncBusBridgeInterlock(b);
    return true;
  }

  function abortBusBoard(busId, pedId) {
    const b = buses.get(busId);
    if (b) {
      _endBoard(b, pedId);
      _syncBusBridgeInterlock(b);
    }
  }

  function shouldHoldBusDwell(busId) {
    const b = buses.get(busId);
    if (!b || b.wrecked) return false;
    const crossing = b.alightingPeds.size + b.boardingPeds.size;
    return crossing > 0 && b.dwellHoldSec < b.maxDwellHoldSec;
  }

  function triggerBusEmergencyEgress(busId, pose = null) {
    const b = buses.get(busId);
    if (!b) return [];
    b.wrecked = true;
    b.doorOpen = false;
    const ex = pose?.x ?? b.x;
    const ey = pose?.y ?? b.y;
    const ez = pose?.z ?? b.z;
    const released = [];
    for (const pedId of b.passengers) {
      released.push({ pedId, x: ex, y: ey, z: ez });
      const owner = passengerOwners.get(pedId);
      if (owner && owner.mode === TX_MODE_TJ && owner.vehicleId === busId) {
        passengerOwners.delete(pedId);
      }
      stats.emergencyEgresses++;
    }
    b.passengers.clear();
    _clearCrossings(b);
    _syncBusBridgeInterlock(b);
    return released;
  }

  /* ============================================================================
     3. RAIL (KRL / MRT / LRT / ARS / KAI) — ALIGHT-BEFORE-BOARD & DOOR INTERLOCK
     ============================================================================ */

  let _railFrameTick = 0;

  function syncRailCrossings(tr) {
    tr.train.passengersCrossing = tr.boardingPeds.size + tr.alightingPeds.size;
  }

  function railDoorOpen(tr) {
    const T = tr?.train;
    return !!T && !tr.wrecked && !T._wreck && !T._braking && !(T.idle > 0) && (T.dwell == null || T.dwell > 0)
      && tr.doorOpen > 0.35 && T.doorOpen > 0.35 && Math.abs(T.v ?? 0) < 0.1;
  }

  function closeRailStop(tr) {
    if (tr.train) tr.train.passengersCrossing = 0;
    if (tr.boardingPeds.size || tr.alightingPeds.size) _clearCrossings(tr);
    tr.stop = null;
    tr.stationId = null;
    tr.dwellHoldSec = 0;
  }

  function detachMissingVehicle(vehicle) {
    _clearCrossings(vehicle);
    for (const id of vehicle.passengers) {
      passengerOwners.delete(id);
      stats.abortedTrips++;
    }
    vehicle.passengers.clear();
  }

  function beginRailFrame(TRAINS, dt = 0.05) {
    _railFrameTick++;
    for (let i = 0; i < (TRAINS?.length ?? 0); i++) {
      const T = TRAINS[i];
      if (T?.id == null) continue;
      const tr = _ensureTrain(T.id);
      if (tr.train && tr.train !== T) {
        closeRailStop(tr);
        detachMissingVehicle(tr);
      }
      tr.train = T;
      tr.aliveTick = _railFrameTick;
      tr.doorOpen = T.doorOpen || 0;
      tr.wrecked = !!T._wreck;
      if (Number.isFinite(T._headX) && Number.isFinite(T._headZ)) {
        tr.x = T._headX;
        tr.y = T._headY ?? 1.35;
        tr.z = T._headZ;
      }
      tr.mode = T.service || T.kind || 'krl';
      T.passengers = tr.passengers;
      if (!railDoorOpen(tr)) {
        closeRailStop(tr);
        continue;
      }
      // The door cycle survives camera jumps. Its identity invalidates a
      // delayed boarding completion even if the same consist opens again.
      tr.stop ??= { x: T.stopInfo?.x ?? T._headX, z: T.stopInfo?.z ?? T._headZ, served: false };
      const crossing = tr.alightingPeds.size + tr.boardingPeds.size;
      if (crossing && (T.dwell == null || T.dwell <= 1.30)) {
        tr.dwellHoldSec = Math.min(tr.maxDwellHoldSec, tr.dwellHoldSec + Math.max(0, dt));
        if (tr.dwellHoldSec >= tr.maxDwellHoldSec) _clearCrossings(tr);
      }
      syncRailCrossings(tr);
    }
    for (const tr of trains.values()) if (tr.train && tr.aliveTick !== _railFrameTick) {
      closeRailStop(tr);
      detachMissingVehicle(tr);
      tr.train = null;
      tr.doorOpen = 0;
    }
  }

  function bindTrainToStation(trainId, stationId) {
    const tr = _ensureTrain(trainId);
    tr.stationId = stationId;
    return tr;
  }

  function getTrainState(trainId) {
    return trains.get(trainId) || null;
  }

  function beginRailAlight(trainId, pedId) {
    const tr = trains.get(trainId);
    const owner = passengerOwners.get(pedId);
    if (!railDoorOpen(tr) || tr.dwellHoldSec >= tr.maxDwellHoldSec || crossings.has(pedId) || !tr.passengers.has(pedId)
        || owner?.mode !== TX_MODE_RAIL || owner.vehicleId !== trainId) return null;
    crossings.set(pedId, tr);
    tr.alightingPeds.add(pedId);
    syncRailCrossings(tr);
    return tr;
  }

  function finishRailAlight(trainId, pedId) {
    const tr = trains.get(trainId);
    if (!tr?.alightingPeds.delete(pedId)) return;
    crossings.delete(pedId);
    syncRailCrossings(tr);
    tr.passengers.delete(pedId);
    passengerOwners.delete(pedId);
    stats.railAlightings++;
    stats.completedRail++;
  }

  function canBoardTrain(trainId, pendingAlighters = 0) {
    const tr = trains.get(trainId);
    if (!railDoorOpen(tr) || tr.dwellHoldSec >= tr.maxDwellHoldSec) return false;
    if (tr.alightingPeds.size > 0 || pendingAlighters > 0) return false;
    return tr.passengers.size + tr.boardingPeds.size < MAX_TRAIN_CAPACITY;
  }

  function beginRailBoard(trainId, pedId) {
    const tr = trains.get(trainId);
    if (!railDoorOpen(tr) || tr.dwellHoldSec >= tr.maxDwellHoldSec) return false;
    if (!_canClaim(tr, pedId, MAX_TRAIN_CAPACITY)) return false;
    crossings.set(pedId, tr);
    tr.boardingPeds.add(pedId);
    syncRailCrossings(tr);
    return true;
  }

  function completeRailBoard(trainId, pedId, destAffId = -1, destX = NaN, destZ = NaN) {
    const tr = trains.get(trainId);
    if (tr?.passengers.has(pedId)) return true;
    if (!railDoorOpen(tr) || !tr.boardingPeds.has(pedId) || tr.dwellHoldSec >= tr.maxDwellHoldSec || tr.passengers.size >= MAX_TRAIN_CAPACITY || !_canClaim(tr, pedId, MAX_TRAIN_CAPACITY)) {
      abortRailBoard(trainId, pedId);
      return false;
    }
    _endBoard(tr, pedId);
    tr.passengers.add(pedId);
    _registerOwner(pedId, TX_MODE_RAIL, trainId, _nextTxId++, destAffId, destX, destZ);
    stats.railBoardings++;
    return true;
  }

  function abortRailBoard(trainId, pedId) {
    const tr = trains.get(trainId);
    if (tr) _endBoard(tr, pedId);
  }

  function shouldHoldTrainDwell(trainId) {
    const tr = trains.get(trainId);
    if (!railDoorOpen(tr)) return false;
    const crossing = tr.alightingPeds.size + tr.boardingPeds.size;
    return crossing > 0 && tr.dwellHoldSec < tr.maxDwellHoldSec;
  }

  function triggerTrainEmergencyEgress(trainId, pose = null) {
    const tr = trains.get(trainId);
    if (!tr) return [];
    tr.wrecked = true;
    const ex = pose?.x ?? tr.x;
    const ey = pose?.y ?? tr.y;
    const ez = pose?.z ?? tr.z;
    const released = [];
    for (const pedId of tr.passengers) {
      released.push({ pedId, x: ex, y: ey, z: ez });
      const owner = passengerOwners.get(pedId);
      if (owner && owner.mode === TX_MODE_RAIL && owner.vehicleId === trainId) {
        passengerOwners.delete(pedId);
      }
      stats.emergencyEgresses++;
    }
    tr.passengers.clear();
    closeRailStop(tr);
    return released;
  }

  /* ============================================================================
     4. CONSERVATION AUDIT & DIAGNOSTICS
     ============================================================================ */

  function releaseCitizen(pedId) {
    const vehicle = crossings.get(pedId);
    if (vehicle) {
      vehicle.boardingPeds.delete(pedId);
      vehicle.alightingPeds.delete(pedId);
      crossings.delete(pedId);
      if (vehicle.train) syncRailCrossings(vehicle);
      if (buses.get(vehicle.id) === vehicle) _syncBusBridgeInterlock(vehicle);
    }
    const owner = passengerOwners.get(pedId);
    if (owner) _forceDetachOwner(pedId, owner);
    const hSlot = hailByPed.get(pedId);
    if (hSlot) _releaseHailSlot(hSlot, false);
  }

  function getConservationAudit() {
    let mismatches = 0;
    function checkOwner(pedId, mode, vehicleId) {
      const owner = passengerOwners.get(pedId);
      if (owner?.mode !== mode || owner.vehicleId !== vehicleId) mismatches++;
    }
    function auditFleet(fleet, mode) {
      let count = 0;
      for (const v of fleet.values()) {
        count += v.passengers.size;
        for (const id of v.passengers) checkOwner(id, mode, v.id);
      }
      return count;
    }
    const busPassengers = auditFleet(buses, TX_MODE_TJ);
    const trainPassengers = auditFleet(trains, TX_MODE_RAIL);
    let hailWaiting = 0;
    let hailRiding = 0;
    for (let i = 0; i < hailSlots.length; i++) {
      const s = hailSlots[i];
      if (!s.active) continue;
      if (s.state === 'waiting' || s.state === 'claimed' || s.state === 'stopped' || s.state === 'boarding') hailWaiting++;
      else if (s.state === 'riding' || s.state === 'dropping') {
        hailRiding++;
        checkOwner(s.pedId, TX_MODE_RIDE_HAIL, s.vehUid);
      }
    }
    stats.activeWaiting = hailWaiting;
    stats.activeRiding = hailRiding;

    const totalInVehicles = busPassengers + trainPassengers + hailRiding;
    const conserved = !mismatches && totalInVehicles === passengerOwners.size;
    if (!conserved) stats.conservationViolations++;

    return {
      conserved,
      mismatches,
      ownedTotal: passengerOwners.size,
      totalInVehicles,
      busPassengers,
      trainPassengers,
      hailWaiting,
      hailRiding,
      hailCapacity: hailSlots.length,
      completedTrips: {
        rideHail: stats.completedRideHail,
        transjakarta: stats.completedTJ,
        rail: stats.completedRail,
        total: stats.completedRideHail + stats.completedTJ + stats.completedRail,
      },
      emergencyEgresses: stats.emergencyEgresses,
      abortedTrips: stats.abortedTrips,
      conservationViolations: stats.conservationViolations,
    };
  }

  function reset() {
    for (let i = 0; i < hailSlots.length; i++) _releaseHailSlot(hailSlots[i], false);
    passengerOwners.clear();
    crossings.clear();
    buses.clear();
    trains.clear();
    hailByPed.clear();
    hailByVeh.clear();
  }

  const manager = {
    hailSlots,
    hailByPed,
    hailByVeh,
    buses,
    trains,
    passengerOwners,
    stats,
    // Ride-hail API
    requestRideHail,
    assignNearestDriver,
    claimRideHail,
    markDriverArrivedPickup,
    boardRideHail,
    chooseDriverNextEdge,
    stepRideHailVehicle,
    completeRideHailAlight,
    cancelRideHail,
    triggerVehicleEmergencyEgress,
    // TransJakarta API
    beginBusFrame,
    bindBusToDeck,
    getBusState,
    isBusAlive,
    beginBusAlight,
    finishBusAlight,
    canBoardBus,
    beginBusBoard,
    completeBusBoard,
    abortBusBoard,
    shouldHoldBusDwell,
    triggerBusEmergencyEgress,
    // Rail API
    beginRailFrame,
    bindTrainToStation,
    getTrainState,
    beginRailAlight,
    finishRailAlight,
    canBoardTrain,
    beginRailBoard,
    completeRailBoard,
    abortRailBoard,
    shouldHoldTrainDwell,
    triggerTrainEmergencyEgress,
    // Lifecycle & Audit
    releaseCitizen,
    getConservationAudit,
    reset,
  };

  if (ctx) {
    ctx.tripTransactions = manager;
    if (ctx.state) {
      ctx.state.HAIL_REQS = hailSlots;
      ctx.state.HAIL_STATS = stats;
    }
  }
  return manager;
}
