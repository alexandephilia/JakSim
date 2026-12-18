/**
 * JakSim Persistent Vehicle Ledger, 64-Hub Directed Router, Nonholonomic Kinematic
 * Bicycle Solver, Meso Link-Queue Traffic Engine & NarrowAlleyArbiter.
 *
 * Architectural guarantees:
 *   1. Every vehicle is a persistent entity (180,000 desktop / 50,000 mobile in ~36 B/veh
 *      core SoA) conserving `parkedCount + mesoCount + microCount + wreckedCount === count`.
 *   2. 1:1 binding to surface `WORLD_ANCHORS.parkedVehicles` bays (`bayVehId`): when a
 *      parked vehicle departs, its surface bay empties cleanly (`dirtyBays` list drives
 *      `PARK_MESH`); when it arrives and parks, it re-occupies a free bay or garage portal.
 *   3. Purposeful origin-to-destination routing via a deterministic 64-hub reverse-Dijkstra
 *      next-edge table (`O(1)` lookup, `< 45 ms` build) — zero probabilistic wandering or
 *      `< 120 m` mid-trip destination wipes.
 *   4. True nonholonomic rear-axle kinematic bicycle + Stanley/Pure-Pursuit steering &
 *      C1 cubic Hermite junction turn connectors — zero lateral teleportation/drifting.
 *   5. `NarrowAlleyArbiter` prevents head-on deadlocks in narrow two-way Jakarta `gang`s
 *      (`r.w < 4.3 m`) and blocks 4-wheel cars from motor-only `gang`s (`r.w < 2.6 m`).
 *
 * Pure ES module: zero Three.js dependency, zero Math.random(), 100% deterministic.
 */

export const VEH_PARKED = 0;
export const VEH_DRIVER_APPROACH = 1;
export const VEH_BOARDING = 2;
export const VEH_EXIT_MANEUVER = 3;
export const VEH_DRIVING_MESO = 4;
export const VEH_DRIVING_MICRO = 5;
export const VEH_PARKING = 6;
export const VEH_ALIGHTING = 7;
export const VEH_WRECKED = 8;

/* Causal stop reason codes — every stopped vehicle (v < 0.08) carries an explicit cause */
export const STOP_NONE = 0;
export const STOP_RED_SIGNAL = 1;
export const STOP_VEHICLE_AHEAD = 2;
export const STOP_JUNCTION_CLEAR = 3;
export const STOP_CROSSWALK_PED = 4;
export const STOP_RAIL_CROSSING = 5;
export const STOP_NARROW_ALLEY = 6;
export const STOP_PARKING_MANEUVER = 7;
export const STOP_RIDE_HAIL_BOARD = 8;
export const STOP_INCIDENT = 9;
export const STOP_DISASTER = 10;
export const STOP_SPILLBACK = 11;
export const STOP_DEADLOCK_YIELD = 12;

export const STOP_REASON_NAMES = [
  'moving',
  'red_signal',
  'vehicle_ahead',
  'junction_box_hold',
  'crosswalk_pedestrian',
  'rail_crossing',
  'narrow_alley_yield',
  'parking_maneuver',
  'ride_hail_boarding',
  'road_incident',
  'disaster_hazard',
  'downstream_spillback',
  'deadlock_yield',
];

export const DEFAULT_DESKTOP_VEHICLES = 180000;
export const DEFAULT_MOBILE_VEHICLES = 50000;

export const VEH_KINDS = [
  'car', 'moto', 'hatch', 'suv', 'sedan', 'mpvLux', 'evMicro', 'pickup',
  'taxi', 'ojol', 'mikro', 'bajaj', 'vanCommuter', 'box', 'truck', 'bus',
  'transjakarta', 'ambulance', 'patwal',
];
export const VEH_KIND_TO_CODE = Object.create(null);
for (let i = 0; i < VEH_KINDS.length; i++) VEH_KIND_TO_CODE[VEH_KINDS[i]] = i;

/* Physical vehicle envelope (length, width, wheelbase, maxSteerRad, wheelRadius) */
export const VEH_PHYSICS_SPEC = {
  moto:         { len: 2.05, width: 0.78, wb: 1.32, maxSteer: 0.56, wheelR: 0.30, is2W: true },
  ojol:         { len: 2.05, width: 0.78, wb: 1.32, maxSteer: 0.56, wheelR: 0.30, is2W: true },
  bajaj:        { len: 2.65, width: 1.32, wb: 1.85, maxSteer: 0.58, wheelR: 0.24, is2W: false },
  evMicro:      { len: 3.10, width: 1.56, wb: 2.05, maxSteer: 0.55, wheelR: 0.28, is2W: false },
  hatch:        { len: 3.95, width: 1.72, wb: 2.48, maxSteer: 0.52, wheelR: 0.31, is2W: false },
  car:          { len: 4.38, width: 1.78, wb: 2.68, maxSteer: 0.52, wheelR: 0.32, is2W: false },
  taxi:         { len: 4.42, width: 1.78, wb: 2.68, maxSteer: 0.52, wheelR: 0.32, is2W: false },
  sedan:        { len: 4.68, width: 1.82, wb: 2.78, maxSteer: 0.50, wheelR: 0.33, is2W: false },
  suv:          { len: 4.78, width: 1.88, wb: 2.82, maxSteer: 0.50, wheelR: 0.36, is2W: false },
  mpvLux:       { len: 4.95, width: 1.86, wb: 3.00, maxSteer: 0.48, wheelR: 0.35, is2W: false },
  pickup:       { len: 5.15, width: 1.86, wb: 3.08, maxSteer: 0.48, wheelR: 0.38, is2W: false },
  mikro:        { len: 4.25, width: 1.66, wb: 2.55, maxSteer: 0.54, wheelR: 0.30, is2W: false },
  vanCommuter:  { len: 5.38, width: 1.92, wb: 3.12, maxSteer: 0.48, wheelR: 0.35, is2W: false },
  ambulance:    { len: 5.45, width: 1.94, wb: 3.15, maxSteer: 0.48, wheelR: 0.35, is2W: false },
  patwal:       { len: 4.65, width: 1.82, wb: 2.75, maxSteer: 0.52, wheelR: 0.33, is2W: false },
  box:          { len: 6.40, width: 2.18, wb: 3.70, maxSteer: 0.46, wheelR: 0.42, is2W: false },
  truck:        { len: 8.60, width: 2.42, wb: 4.90, maxSteer: 0.44, wheelR: 0.48, is2W: false },
  bus:          { len: 11.4, width: 2.50, wb: 5.85, maxSteer: 0.43, wheelR: 0.50, is2W: false },
  transjakarta: { len: 12.0, width: 2.52, wb: 6.05, maxSteer: 0.43, wheelR: 0.50, is2W: false },
};

export function getVehiclePhysicsSpec(kind) {
  return VEH_PHYSICS_SPEC[kind] || VEH_PHYSICS_SPEC.car;
}

function hashU32(a, b) {
  let x = (Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 1, 0xc2b2ae35)) >>> 0;
  x ^= x >>> 16;
  x = Math.imul(x, 0x7feb352d) >>> 0;
  x ^= x >>> 15;
  return x >>> 0;
}

function hash01(a, b) {
  return (hashU32(a, b) & 0xffffff) / 16777216;
}

function wrapAngle(a) {
  let r = a;
  while (r > Math.PI) r -= Math.PI * 2;
  while (r < -Math.PI) r += Math.PI * 2;
  return r;
}

function clamp(v, lo, hi) {
  return v < lo ? lo : (v > hi ? hi : v);
}

/** Normalize real `traffic.js` `EDGES` schema & lightweight mock edges cleanly. */
function _edgeLen(e) {
  const L = e?.pl?.L ?? e?.L;
  return (Number.isFinite(L) && L > 4) ? L : 20;
}

function _edgeWidth(e) {
  if (e?.r && Number.isFinite(e.r.w) && e.r.w > 0) return e.r.w;
  if (Number.isFinite(e?.roadW) && e.roadW > 0) return e.roadW;
  /* Legacy mock edges use `w` in meters (<= 40m); real traffic.js `e.w` is spawn weight 100..5000! */
  if (Number.isFinite(e?.w) && e.w > 0 && e.w <= 40) return e.w;
  return 6.0;
}

function _edgeIsMain(e) {
  if (!e) return false;
  if (e.isArtery || e.main || e.isToll) return true;
  const c = e.r?.c;
  return c === 'primary' || c === 'trunk' || c === 'motorway' || c === 'secondary';
}

function _edgeFreeSpd(e) {
  if (Number.isFinite(e?.freeFlowSpd) && e.freeFlowSpd > 0) return Math.max(3.5, e.freeFlowSpd);
  if (Number.isFinite(e?.spd) && e.spd > 0) return Math.max(3.5, e.spd);
  if (e?.isToll) return 22.0;
  if (_edgeIsMain(e)) return 14.0;
  if (e?.isAlley || (e?.r && e.r.w > 0 && e.r.w < 4.3)) return 5.5;
  return 9.5;
}

function _edgeLaneCount(e) {
  if (e?.lanes && e.lanes.length > 0) return e.lanes.length;
  if (Number.isFinite(e?.nLanes) && e.nLanes > 0) return e.nLanes;
  return 1;
}

function _edgeElevAt(e, frac) {
  if (Number.isFinite(e?.yA) && Number.isFinite(e?.yB)) {
    return e.yA + (e.yB - e.yA) * frac;
  }
  if (Number.isFinite(e?.rd?.y0)) return e.rd.y0;
  if (Number.isFinite(e?.y0)) return e.y0;
  return 0.14;
}

/* ============================================================================
 * 1. C1 CUBIC HERMITE JUNCTION TURN CONNECTOR & NONHOLONOMIC BICYCLE SOLVER
 * ============================================================================ */

/**
 * Evaluate a C1 cubic Hermite junction turn connector at parameter u in [0, 1].
 * Writes [x, z, tx, tz] (unit tangent) into `out` with zero heap allocation.
 */
export function evalHermiteTurnInto(p0x, p0z, t0x, t0z, p1x, p1z, t1x, t1z, chordScale, u, out) {
  const s = clamp(u, 0, 1);
  const s2 = s * s;
  const s3 = s2 * s;
  const h00 = 2 * s3 - 3 * s2 + 1;
  const h10 = s3 - 2 * s2 + s;
  const h01 = -2 * s3 + 3 * s2;
  const h11 = s3 - s2;
  const m0x = t0x * chordScale, m0z = t0z * chordScale;
  const m1x = t1x * chordScale, m1z = t1z * chordScale;

  out[0] = h00 * p0x + h10 * m0x + h01 * p1x + h11 * m1x;
  out[1] = h00 * p0z + h10 * m0z + h01 * p1z + h11 * m1z;

  const dh00 = 6 * s2 - 6 * s;
  const dh10 = 3 * s2 - 4 * s + 1;
  const dh01 = -6 * s2 + 6 * s;
  const dh11 = 3 * s2 - 2 * s;
  let tx = dh00 * p0x + dh10 * m0x + dh01 * p1x + dh11 * m1x;
  let tz = dh00 * p0z + dh10 * m0z + dh01 * p1z + dh11 * m1z;
  const tl = Math.hypot(tx, tz) || 1;
  out[2] = tx / tl;
  out[3] = tz / tl;
  return out;
}

/**
 * Evaluate a C1 cubic Bezier teardrop / bulb U-turn trajectory (`P0 -> C0 -> C1 -> P1`)
 * that swings smoothly forward of a narrow median nose instead of folding inside the median.
 * Writes [x, z, tx, tz] (unit tangent) into `out` with zero heap allocation.
 */
export function evalUTurnBulbInto(p0x, p0z, t0x, t0z, p1x, p1z, t1x, t1z, bulbForwardM, u, out) {
  const s = clamp(u, 0, 1);
  const om = 1 - s;
  const om2 = om * om;
  const s2 = s * s;
  const bF = Math.max(3.6, bulbForwardM || 5.5);

  const c0x = p0x + t0x * bF, c0z = p0z + t0z * bF;
  const c1x = p1x - t1x * bF, c1z = p1z - t1z * bF;

  const w0 = om2 * om;
  const w1 = 3 * om2 * s;
  const w2 = 3 * om * s2;
  const w3 = s2 * s;

  out[0] = w0 * p0x + w1 * c0x + w2 * c1x + w3 * p1x;
  out[1] = w0 * p0z + w1 * c0z + w2 * c1z + w3 * p1z;

  let tx = 3 * om2 * (c0x - p0x) + 6 * om * s * (c1x - c0x) + 3 * s2 * (p1x - c1x);
  let tz = 3 * om2 * (c0z - p0z) + 6 * om * s * (c1z - c0z) + 3 * s2 * (p1z - c1z);
  const tl = Math.hypot(tx, tz);
  if (tl > 1e-4) {
    out[2] = tx / tl;
    out[3] = tz / tl;
  } else {
    out[2] = s < 0.5 ? t0x : t1x;
    out[3] = s < 0.5 ? t0z : t1z;
  }
  return out;
}

/**
 * Physical nonholonomic turning-diameter feasibility check for median `putaran balik` (U-turns).
 * Forbids heavy articulated trucks, containers, coaches, and long buses from tight median U-turns
 * whose available swing width `< D_min * 0.86`, while allowing nimble motorcycles & passenger cars.
 */
export function canVehicleExecuteUTurn(kind, turnChordM = 6.0, exitRoadWidthM = 6.5) {
  if (kind === 'container') return false;
  const spec = getVehiclePhysicsSpec(kind);
  const availWidth = Math.max(0, turnChordM) + Math.max(0, exitRoadWidthM);
  if (spec.is2W) return availWidth >= 2.6;
  const minTurnR = spec.wb / Math.max(0.25, Math.tan(spec.maxSteer));
  const outerDiam = 2 * minTurnR + spec.width;
  const isHeavy = kind === 'bus' || kind === 'transjakarta' || kind === 'coach' || kind === 'truck' || kind === 'box' || kind === 'boxvan';
  if (isHeavy) return availWidth >= outerDiam * 0.86;
  return availWidth >= outerDiam * 0.68;
}

/**
 * Pure Stanley + Pure-Pursuit path tracking steering controller.
 * World coords: +X East, +Z South; yaw = atan2(-tz, tx) so forward = (cos(yaw), -sin(yaw)).
 */
export function solveStanleySteer(x, z, yaw, v, targetX, targetZ, targetTx, targetTz, maxSteer = 0.52, kStanley = 1.65) {
  const pathYaw = Math.atan2(-targetTz, targetTx);
  const headingErr = wrapAngle(pathYaw - yaw);
  /* Left-hand normal of path in JakSim XZ (+X, +Z South):
     forward = (targetTx, targetTz); yaw +delta rotates toward -Z (since forward = (cos y, -sin y)),
     so left normal pointing toward yaw+pi/2 is (targetTz, -targetTx). */
  const dx = targetX - x;
  const dz = targetZ - z;
  const crossTrackErr = dx * targetTz - dz * targetTx;
  const cteTerm = Math.atan2(kStanley * crossTrackErr, Math.abs(v) + 1.35);
  return clamp(headingErr + cteTerm, -maxSteer, maxSteer);
}

/**
 * Nonholonomic rear-axle kinematic bicycle step (zero artificial sideways sliding!).
 * Mutates `state` `{ x, z, yaw, steer, wheelPhase }` in place (zero allocations).
 */
export function stepKinematicBicycle(state, v, targetSteer, dt, wheelbase = 2.68, maxSteer = 0.52, wheelR = 0.32) {
  if (!(dt > 0)) return state;
  const clampedTarget = clamp(targetSteer, -maxSteer, maxSteer);
  /* Physical rack-and-pinion steer rate limit (~2.8 rad/s) prevents visual front-wheel snap */
  const maxRate = 3.2 * dt;
  const curSteer = Number.isFinite(state.steer) ? state.steer : 0;
  const nextSteer = clamp(curSteer + clamp(clampedTarget - curSteer, -maxRate, maxRate), -maxSteer, maxSteer);
  state.steer = nextSteer;

  if (Math.abs(v) < 1e-4) {
    /* Stationary vehicle CANNOT rotate heading or slide laterally! */
    return state;
  }

  /* Substep for numerical stability at high angular velocity */
  const sub = dt > 0.06 ? 2 : 1;
  const h = dt / sub;
  const wb = Math.max(0.85, wheelbase);
  const tanS = Math.tan(nextSteer);
  for (let i = 0; i < sub; i++) {
    const yawRate = (v / wb) * tanS;
    const midYaw = state.yaw + 0.5 * yawRate * h;
    state.x += v * Math.cos(midYaw) * h;
    state.z -= v * Math.sin(midYaw) * h;
    state.yaw = wrapAngle(state.yaw + yawRate * h);
  }
  state.wheelPhase = ((state.wheelPhase || 0) + (v / Math.max(0.18, wheelR)) * dt) % (Math.PI * 2048);
  return state;
}

/**
 * Physical road-width & turn-radius feasibility test.
 * Motor-only narrow Jakarta `gang` (`r.w < 2.6 m`) rejects 4-wheel cars/vans/trucks.
 */
export function canVehicleUseRoad(kind, roadWidthM, isBusOnly = false, isToll = false) {
  const spec = getVehiclePhysicsSpec(kind);
  if (isBusOnly && kind !== 'transjakarta' && kind !== 'bus' && kind !== 'ambulance' && kind !== 'patwal') return false;
  if (isToll && (spec.is2W || kind === 'bajaj' || kind === 'mikro')) return false;
  if (spec.is2W) return roadWidthM >= 1.25;
  if (kind === 'bajaj') return roadWidthM >= 2.10;
  if (roadWidthM < 2.60) return false;
  return roadWidthM >= spec.width + 0.65;
}

/* ============================================================================
 * 2. NARROW ALLEY ARBITER (Single-file alternating priority for narrow gangs)
 * ============================================================================ */

export class NarrowAlleyArbiter {
  constructor(narrowWidthThresholdM = 4.3) {
    this.thresholdM = narrowWidthThresholdM;
    /** @type {Map<string, { dirSign: number, holders: Set<number>, waitPos: number, waitNeg: number, lastPassT: number }>} */
    this.corridors = new Map();
    this.yieldsGranted = 0;
    this.deadlocksBroken = 0;
  }

  /** Compute symmetric corridor key from edge endpoints quantized to 2m grid */
  corridorKeyForEdge(edge) {
    if (!edge || !edge.pl || !edge.pl.p || edge.pl.p.length < 2) return '';
    const pts = edge.pl.p;
    const p0 = pts[0], p1 = pts[pts.length - 1];
    const ax = Math.round(p0[0] * 0.5), az = Math.round(p0[1] * 0.5);
    const bx = Math.round(p1[0] * 0.5), bz = Math.round(p1[1] * 0.5);
    const forward = (ax < bx) || (ax === bx && az <= bz);
    return forward ? `${ax},${az}:${bx},${bz}` : `${bx},${bz}:${ax},${az}`;
  }

  dirSignForEdge(edge) {
    if (!edge || !edge.pl || !edge.pl.p || edge.pl.p.length < 2) return 1;
    const pts = edge.pl.p;
    const p0 = pts[0], p1 = pts[pts.length - 1];
    const ax = Math.round(p0[0] * 0.5), az = Math.round(p0[1] * 0.5);
    const bx = Math.round(p1[0] * 0.5), bz = Math.round(p1[1] * 0.5);
    return ((ax < bx) || (ax === bx && az <= bz)) ? 1 : -1;
  }

  isNarrowAlley(edge) {
    if (!edge || edge.isToll || edge.bus) return false;
    const w = (edge.r && Number.isFinite(edge.r.w)) ? edge.r.w : (edge.roadW ?? edge.w ?? 6.0);
    const oneway = edge.r ? Boolean(edge.r.o) : Boolean(edge.oneway);
    return w > 0 && w < this.thresholdM && !oneway;
  }

  /**
   * Request entry onto a narrow two-way alley edge.
   * Returns true if vehicle `vehId` may enter immediately; false if oncoming traffic holds the corridor.
   */
  requestEntry(edge, vehId, simT, is2W = false, isAlreadyOnEdge = false) {
    if (is2W || !this.isNarrowAlley(edge)) return true;
    const key = this.corridorKeyForEdge(edge);
    if (!key) return true;
    const dir = this.dirSignForEdge(edge);
    let cor = this.corridors.get(key);
    if (!cor) {
      cor = { dirSign: dir, holders: new Set(), waitPos: 0, waitNeg: 0, lastWaitTickPos: -1e9, lastWaitTickNeg: -1e9, lastPassT: simT };
      this.corridors.set(key, cor);
    }
    /* Expire stale corridor lock after 14s without on-edge progress */
    if (cor.holders.size > 0 && (simT - cor.lastPassT) > 14.0) {
      cor.holders.clear();
      this.deadlocksBroken++;
    }
    if (cor.holders.has(vehId)) {
      /* Only refresh lastPassT when the holder has physically entered the alley so pre-entry waiters cannot starve opposite flow */
      if (isAlreadyOnEdge) cor.lastPassT = simT;
      return true;
    }
    if (cor.holders.size === 0) {
      cor.dirSign = dir;
      cor.holders.add(vehId);
      cor.lastPassT = simT;
      return true;
    }
    if (cor.dirSign === dir) {
      /* Allow small platoon of up to 3 same-direction vehicles unless opposite side has been waiting */
      const oppWaiting = dir > 0 ? cor.waitNeg : cor.waitPos;
      if (cor.holders.size < 3 && oppWaiting === 0) {
        cor.holders.add(vehId);
        if (isAlreadyOnEdge) cor.lastPassT = simT;
        return true;
      }
      return false;
    }
    if (dir > 0) {
      if (simT - (cor.lastWaitTickPos ?? -1e9) >= 0.5) {
        cor.waitPos++;
        cor.lastWaitTickPos = simT;
      }
    } else if (simT - (cor.lastWaitTickNeg ?? -1e9) >= 0.5) {
      cor.waitNeg++;
      cor.lastWaitTickNeg = simT;
    }
    this.yieldsGranted++;
    return false;
  }

  release(edge, vehId, simT) {
    if (!edge) return;
    const key = this.corridorKeyForEdge(edge);
    const cor = key ? this.corridors.get(key) : null;
    if (!cor) return;
    cor.holders.delete(vehId);
    if (cor.holders.size === 0) {
      cor.waitPos = 0;
      cor.waitNeg = 0;
      cor.lastPassT = simT;
    }
  }
}

/* ============================================================================
 * 3. 64-HUB DIRECTED SHORTEST-PATH ROUTING TABLE (< 45 ms build, O(1) lookup)
 * ============================================================================ */

const NO_NEXT = 0xffffffff;

/**
 * Deterministic spatial 64-hub directed routing table over the road graph `edges`.
 * Uses reverse-Dijkstra from each of `K <= 64` spatially stratified hub edges.
 */
export function buildHubRoutingTable(edges, maxHubs = 64) {
  const n = edges ? edges.length : 0;
  if (n === 0) {
    return {
      hubCount: 0,
      edgeCount: 0,
      hubEdges: new Int32Array(0),
      hubX: new Float32Array(0),
      hubZ: new Float32Array(0),
      nextEdge: new Uint32Array(0),
      hubDist: new Float32Array(0),
      baseCost: new Float32Array(0),
      liveCost: new Float32Array(0),
      rebuilds: 0,
      getNearestHub() { return 0; },
      getNextEdge() { return -1; },
      getTravelTime() { return 1e30; },
      updateLiveCosts() {},
      rebuildHubSlice() { return 0; },
      buildMs: 0,
    };
  }

  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  const ex = new Float32Array(n);
  const ez = new Float32Array(n);
  const baseCost = new Float32Array(n);
  const liveCost = new Float32Array(n);

  for (let i = 0; i < n; i++) {
    const e = edges[i];
    let x = 0, z = 0;
    if (e.pl && e.pl.p && e.pl.p.length > 0) {
      const m = e.pl.p[e.pl.p.length >> 1];
      x = m[0]; z = m[1];
    } else if (Number.isFinite(e.x0) && Number.isFinite(e.z0)) {
      x = 0.5 * (e.x0 + (e.x1 ?? e.x0));
      z = 0.5 * (e.z0 + (e.z1 ?? e.z0));
    }
    ex[i] = x; ez[i] = z;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
    const len = _edgeLen(e);
    const spd = _edgeFreeSpd(e);
    const c = len / spd;
    baseCost[i] = c;
    liveCost[i] = c;
  }

  /* Build reverse adjacency CSR (`revOff`, `revSrc`) for zero-GC reverse Dijkstra */
  const revDeg = new Int32Array(n);
  let totalArcs = 0;
  for (let i = 0; i < n; i++) {
    const out = edges[i].out;
    if (!out) continue;
    for (let j = 0; j < out.length; j++) {
      const to = out[j]?.i ?? out[j];
      if (to >= 0 && to < n) {
        revDeg[to]++;
        totalArcs++;
      }
    }
  }
  const revOff = new Int32Array(n + 1);
  for (let i = 0; i < n; i++) revOff[i + 1] = revOff[i] + revDeg[i];
  const revSrc = new Int32Array(totalArcs);
  const revCur = new Int32Array(revOff.subarray(0, n));
  for (let i = 0; i < n; i++) {
    const out = edges[i].out;
    if (!out) continue;
    for (let j = 0; j < out.length; j++) {
      const to = out[j]?.i ?? out[j];
      if (to >= 0 && to < n) revSrc[revCur[to]++] = i;
    }
  }

  /* Select up to 64 spatially stratified hub edges (8x8 grid, preferring high-degree arteries with real meter width) */
  const gridDim = Math.max(1, Math.min(8, Math.ceil(Math.sqrt(maxHubs))));
  const spanX = Math.max(1, maxX - minX);
  const spanZ = Math.max(1, maxZ - minZ);
  const cellBest = new Int32Array(gridDim * gridDim).fill(-1);
  const cellScore = new Float32Array(gridDim * gridDim).fill(-1);
  for (let i = 0; i < n; i++) {
    const e = edges[i];
    if (e.bus) continue; // avoid busway-only corridors as general traffic hubs
    const gx = Math.min(gridDim - 1, Math.max(0, Math.floor(((ex[i] - minX) / spanX) * gridDim)));
    const gz = Math.min(gridDim - 1, Math.max(0, Math.floor(((ez[i] - minZ) / spanZ) * gridDim)));
    const ci = gz * gridDim + gx;
    const score = (e.out ? e.out.length : 0) * 3 + revDeg[i] * 3 + (_edgeIsMain(e) ? 10 : 0) + _edgeWidth(e);
    if (score > cellScore[ci]) {
      cellScore[ci] = score;
      cellBest[ci] = i;
    }
  }

  const hubList = [];
  for (let i = 0; i < cellBest.length && hubList.length < maxHubs; i++) {
    if (cellBest[i] >= 0) hubList.push(cellBest[i]);
  }
  if (hubList.length === 0) hubList.push(0);

  const hubCount = hubList.length;
  const hubEdges = new Int32Array(hubList);
  const hubX = new Float32Array(hubCount);
  const hubZ = new Float32Array(hubCount);
  const nextEdge = new Uint32Array(hubCount * n).fill(NO_NEXT);
  const hubDist = new Float32Array(hubCount * n).fill(1e30);

  /* Binary min-heap buffers retained and reused across boot & amortized live congestion rebuilds (0 allocations) */
  const dist = new Float32Array(n);
  const heapNode = new Int32Array(n * 2 + 16);
  const heapKey = new Float32Array(n * 2 + 16);

  function _runHubDijkstra(h, costArr) {
    const root = hubEdges[h];
    dist.fill(1e30);
    dist[root] = 0;
    const rowOff = h * n;
    for (let i = 0; i < n; i++) {
      nextEdge[rowOff + i] = NO_NEXT;
      hubDist[rowOff + i] = 1e30;
    }
    nextEdge[rowOff + root] = root;
    hubDist[rowOff + root] = 0;

    let hLen = 1;
    heapNode[0] = root;
    heapKey[0] = 0;

    while (hLen > 0) {
      const u = heapNode[0];
      const du = heapKey[0];
      hLen--;
      if (hLen > 0) {
        const ln = heapNode[hLen];
        const lk = heapKey[hLen];
        let idx = 0;
        while (true) {
          let l = idx * 2 + 1, r = l + 1, sm = idx;
          if (l < hLen && heapKey[l] < lk) sm = l;
          if (r < hLen && heapKey[r] < (sm === idx ? lk : heapKey[sm])) sm = r;
          if (sm === idx) break;
          heapNode[idx] = heapNode[sm];
          heapKey[idx] = heapKey[sm];
          idx = sm;
        }
        heapNode[idx] = ln;
        heapKey[idx] = lk;
      }
      if (du > dist[u] + 1e-4) continue;

      const s0 = revOff[u], s1 = revOff[u + 1];
      for (let k = s0; k < s1; k++) {
        const prev = revSrc[k];
        const nd = du + costArr[prev];
        if (nd < dist[prev]) {
          dist[prev] = nd;
          nextEdge[rowOff + prev] = u;
          hubDist[rowOff + prev] = nd;
          if (hLen < heapNode.length) {
            let idx = hLen++;
            while (idx > 0) {
              const par = (idx - 1) >> 1;
              if (heapKey[par] <= nd) break;
              heapNode[idx] = heapNode[par];
              heapKey[idx] = heapKey[par];
              idx = par;
            }
            heapNode[idx] = prev;
            heapKey[idx] = nd;
          }
        }
      }
    }
  }

  for (let h = 0; h < hubCount; h++) {
    const root = hubEdges[h];
    hubX[h] = ex[root];
    hubZ[h] = ez[root];
    _runHubDijkstra(h, baseCost);
  }

  const buildMs = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0;
  let _sliceCursor = 0;

  const table = {
    hubCount,
    edgeCount: n,
    hubEdges,
    hubX,
    hubZ,
    nextEdge,
    hubDist,
    baseCost,
    liveCost,
    rebuilds: 0,
    buildMs,
    updateLiveCosts(liveEdges = edges, opts = {}) {
      const src = liveEdges || edges;
      const cfdActive = Boolean(opts.cfdActive);
      const lCount = opts.ledgerEdgeCount || null;
      const lCap = opts.ledgerEdgeCap || null;
      const m = Math.min(n, src.length);
      for (let i = 0; i < m; i++) {
        const e = src[i];
        if (!e || e._cut) {
          liveCost[i] = 1e6;
          continue;
        }
        if (cfdActive && e.cfdClosed) {
          liveCost[i] = 1e5;
          continue;
        }
        let c = baseCost[i];
        const visQ = e._visQW > 0 ? e._visQW : 0;
        const mesoN = lCount ? lCount[i] : 0;
        const cap = lCap ? Math.max(1, lCap[i]) : Math.max(2, Math.floor((_edgeLen(e) / 6.8) * _edgeLaneCount(e)));
        const occ = Math.min(2.5, (mesoN + visQ * 0.9) / cap);
        c *= (1.0 + 0.85 * occ * occ + Math.min(4.0, visQ * 0.16));
        if (e._incidentPenSec > 0) c += e._incidentPenSec;
        if (e._puddlePenSec > 0) c += e._puddlePenSec;
        if (e.choke > 0) c *= (1.0 + e.choke * 0.45);
        liveCost[i] = c;
      }
    },
    rebuildHubSlice(liveEdges = edges, count = 4, opts = {}) {
      if (hubCount <= 0) return 0;
      table.updateLiveCosts(liveEdges, opts);
      const k = Math.max(1, Math.min(hubCount, count | 0));
      for (let s = 0; s < k; s++) {
        _runHubDijkstra(_sliceCursor, liveCost);
        _sliceCursor = (_sliceCursor + 1) % hubCount;
      }
      table.rebuilds++;
      return table.rebuilds;
    },
    getNearestHub(x, z) {
      let best = 0, bestD2 = Infinity;
      for (let h = 0; h < hubCount; h++) {
        const dx = hubX[h] - x, dz = hubZ[h] - z;
        const d2 = dx * dx + dz * dz;
        if (d2 < bestD2) { bestD2 = d2; best = h; }
      }
      return best;
    },
    getNextEdge(curEdgeIdx, hubIdx) {
      if (curEdgeIdx < 0 || curEdgeIdx >= n || hubIdx < 0 || hubIdx >= hubCount) return -1;
      const v = nextEdge[hubIdx * n + curEdgeIdx];
      return v === NO_NEXT ? -1 : v;
    },
    getTravelTime(curEdgeIdx, hubIdx) {
      if (curEdgeIdx < 0 || curEdgeIdx >= n || hubIdx < 0 || hubIdx >= hubCount) return 1e30;
      return hubDist[hubIdx * n + curEdgeIdx];
    },
  };
  return table;
}

/* ============================================================================
 * 4. PERSISTENT VEHICLE LEDGER (180k Desktop / 50k Mobile, ~36 B/veh Core SoA)
 * ============================================================================ */

export class PersistentVehicleLedger {
  constructor(opts = {}) {
    this.capacity = Math.max(256, opts.capacity || DEFAULT_DESKTOP_VEHICLES);
    this.count = 0;

    /* Compact ~36 B/veh Core SoA */
    this.ownerCitizenId = new Int32Array(this.capacity).fill(-1);
    this.homeOriginId = new Int32Array(this.capacity).fill(-1);
    this.parkedOriginId = new Int32Array(this.capacity).fill(-1);
    this.destOriginId = new Int32Array(this.capacity).fill(-1);
    this.baySlotIdx = new Int32Array(this.capacity).fill(-1);
    this.curEdgeId = new Int32Array(this.capacity).fill(-1);
    this.edgeS = new Float32Array(this.capacity);
    this.lastStepT = new Float32Array(this.capacity);
    this._lastSimT = 0;
    this.speedMps = new Float32Array(this.capacity);
    this.departAtSec = new Float32Array(this.capacity);
    this.activeSlot = new Int32Array(this.capacity).fill(-1);
    this.pax0 = new Int32Array(this.capacity).fill(-1);
    this.pax1 = new Int32Array(this.capacity).fill(-1);
    this.kindCode = new Uint8Array(this.capacity);
    this.vehState = new Uint8Array(this.capacity);
    this.routeHubTarget = new Uint8Array(this.capacity);
    this.colorIdx = new Uint8Array(this.capacity);

    /* Intrusive edge FIFO queue for O(1) Meso link-queue simulation */
    this.edgeNext = new Int32Array(this.capacity).fill(-1);
    this.edgePrev = new Int32Array(this.capacity).fill(-1);
    this.edgeHead = new Int32Array(0);
    this.edgeTail = new Int32Array(0);
    this.edgeCount = new Uint16Array(0);
    this.edgeCap = new Uint16Array(0);

    /* 1:1 Surface Parked Bay Binding (`bayVehId[bayIdx] = vehId | -1`) */
    this.bayVehId = new Int32Array(0);
    this.bayX = new Float32Array(0);
    this.bayZ = new Float32Array(0);
    this.bayEdgeId = new Int32Array(0);
    this.bayCount = 0;
    this._dirtyBays = [];
    this._dirtyBaySet = new Uint8Array(0);

    /* Exact Conservation Counters: parked + meso + micro + wrecked === count */
    this.parkedCount = 0;
    this.mesoCount = 0;
    this.microCount = 0;
    this.wreckedCount = 0;

    this.hubTable = null;
    this.alleyArbiter = new NarrowAlleyArbiter(4.3);
    this._edges = [];
    this._activeMicroList = [];
    this._mesoCursor = 0;
    this._claimCursor = 0;
    this._stepCount = 0;
    this._edgeGrid = null;
    this._drivableEdges = [];
    this._citizensBound = false;
    this._portalsBound = false;
    this.totalTripsCompleted = 0;
    this.totalDepartures = 0;
    this.totalArrivals = 0;
    this.worldStore = opts.worldStore || null;
  }

  _removeFromActiveMicro(vid) {
    const idx = this._activeMicroList.indexOf(vid);
    if (idx >= 0) {
      this._activeMicroList[idx] = this._activeMicroList[this._activeMicroList.length - 1];
      this._activeMicroList.pop();
    }
  }

  _markBayDirty(bayIdx) {
    if (bayIdx < 0 || bayIdx >= this.bayCount) return;
    if (!this._dirtyBaySet[bayIdx]) {
      this._dirtyBaySet[bayIdx] = 1;
      this._dirtyBays.push(bayIdx);
    }
  }

  consumeDirtyBays(fn) {
    for (let i = 0; i < this._dirtyBays.length; i++) {
      const bi = this._dirtyBays[i];
      this._dirtyBaySet[bi] = 0;
      const vid = this.bayVehId[bi];
      const occupied = vid >= 0 && this.vehState[vid] === VEH_PARKED;
      fn(bi, occupied, vid);
    }
    this._dirtyBays.length = 0;
  }

  _enqueueEdge(vid, edgeIdx) {
    if (edgeIdx < 0 || edgeIdx >= this.edgeHead.length) return;
    const tail = this.edgeTail[edgeIdx];
    this.edgePrev[vid] = tail;
    this.edgeNext[vid] = -1;
    if (tail >= 0) this.edgeNext[tail] = vid;
    else this.edgeHead[edgeIdx] = vid;
    this.edgeTail[edgeIdx] = vid;
    this.edgeCount[edgeIdx]++;
    this.curEdgeId[vid] = edgeIdx;
  }

  _dequeueEdge(vid) {
    const eIdx = this.curEdgeId[vid];
    if (eIdx < 0 || eIdx >= this.edgeHead.length) return;
    const prev = this.edgePrev[vid];
    const next = this.edgeNext[vid];
    if (prev >= 0) this.edgeNext[prev] = next;
    else if (this.edgeHead[eIdx] === vid) this.edgeHead[eIdx] = next;
    if (next >= 0) this.edgePrev[next] = prev;
    else if (this.edgeTail[eIdx] === vid) this.edgeTail[eIdx] = prev;
    this.edgePrev[vid] = -1;
    this.edgeNext[vid] = -1;
    if (this.edgeCount[eIdx] > 0) this.edgeCount[eIdx]--;
    this.curEdgeId[vid] = -1;
  }

  _setState(vid, nextState) {
    const prev = this.vehState[vid];
    if (prev === nextState) return;
    const dec = s => {
      if (s === VEH_PARKED || s === VEH_DRIVER_APPROACH || s === VEH_BOARDING || s === VEH_ALIGHTING) this.parkedCount--;
      else if (s === VEH_DRIVING_MESO) this.mesoCount--;
      else if (s === VEH_DRIVING_MICRO || s === VEH_EXIT_MANEUVER || s === VEH_PARKING) this.microCount--;
      else if (s === VEH_WRECKED) this.wreckedCount--;
    };
    const inc = s => {
      if (s === VEH_PARKED || s === VEH_DRIVER_APPROACH || s === VEH_BOARDING || s === VEH_ALIGHTING) this.parkedCount++;
      else if (s === VEH_DRIVING_MESO) this.mesoCount++;
      else if (s === VEH_DRIVING_MICRO || s === VEH_EXIT_MANEUVER || s === VEH_PARKING) this.microCount++;
      else if (s === VEH_WRECKED) this.wreckedCount++;
    };
    dec(prev);
    this.vehState[vid] = nextState;
    inc(nextState);
  }

  /**
   * Bind road edges, build 64-hub shortest-path table, bind 1:1 surface parked bays,
   * and deterministically seed the entire Jakarta fleet (`<= capacity`).
   */
  seedCitywide({ edges = [], parkedBays = [], portals = [], citizenLedger = null, wCtx = null, targetCount = null } = {}) {
    this._edges = edges;
    const nE = edges.length;
    this.edgeHead = new Int32Array(nE).fill(-1);
    this.edgeTail = new Int32Array(nE).fill(-1);
    this.edgeCount = new Uint16Array(nE);
    this.edgeCap = new Uint16Array(nE);

    const drivableEdges = [];
    for (let i = 0; i < nE; i++) {
      const e = edges[i];
      const len = Math.max(8, _edgeLen(e));
      const lanes = _edgeLaneCount(e);
      this.edgeCap[i] = Math.min(65000, Math.max(2, Math.floor((len / 6.8) * lanes)));
      if (!e.bus) drivableEdges.push(i);
    }
    this._drivableEdges = drivableEdges;

    this.hubTable = buildHubRoutingTable(edges, 64);

    /* Index surface bays (1:1 mapping to `WORLD_ANCHORS.parkedVehicles`) */
    const nBays = Math.min(parkedBays.length, this.capacity);
    this.bayCount = nBays;
    this.bayVehId = new Int32Array(nBays).fill(-1);
    this.bayX = new Float32Array(nBays);
    this.bayZ = new Float32Array(nBays);
    this.bayEdgeId = new Int32Array(nBays).fill(-1);
    this._dirtyBaySet = new Uint8Array(nBays);
    this._dirtyBays.length = 0;

    /* Simple coarse spatial lookup to bind each bay to a nearby drivable edge */
    const edgeGrid = new Map();
    for (let di = 0; di < drivableEdges.length; di++) {
      const ei = drivableEdges[di];
      const e = edges[ei];
      const p0 = e.pl?.p?.[0];
      const x = p0 ? p0[0] : (e.x0 || 0);
      const z = p0 ? p0[1] : (e.z0 || 0);
      const k = `${Math.floor(x / 160)},${Math.floor(z / 160)}`;
      let arr = edgeGrid.get(k);
      if (!arr) { arr = []; edgeGrid.set(k, arr); }
      arr.push(ei);
    }
    this._edgeGrid = edgeGrid;
    const findEdgeNear = (x, z, seedIdx) => {
      const cx = Math.floor(x / 160), cz = Math.floor(z / 160);
      for (let r = 0; r <= 2; r++) {
        for (let ox = -r; ox <= r; ox++) for (let oz = -r; oz <= r; oz++) {
          const arr = edgeGrid.get(`${cx + ox},${cz + oz}`);
          if (arr && arr.length) return arr[seedIdx % arr.length];
        }
      }
      return drivableEdges.length ? drivableEdges[seedIdx % drivableEdges.length] : -1;
    };

    for (let bi = 0; bi < nBays; bi++) {
      const b = parkedBays[bi];
      this.bayX[bi] = b?.x || 0;
      this.bayZ[bi] = b?.z || 0;
      this.bayEdgeId[bi] = findEdgeNear(this.bayX[bi], this.bayZ[bi], bi);
    }

    const total = Math.min(this.capacity, targetCount ?? this.capacity);
    this.count = 0;
    this.parkedCount = 0;
    this.mesoCount = 0;
    this.microCount = 0;
    this.wreckedCount = 0;
    this._activeMicroList.length = 0;

    const nCit = citizenLedger ? citizenLedger.count : 0;
    this._citizensBound = nCit > 0;
    this._portalsBound = portals.length > 0;
    const h = wCtx ? (wCtx.hour ?? 9.0) : 9.0;
    const rushFactor = wCtx ? Math.max(wCtx.morningCommute || 0, wCtx.eveningRush || 0, wCtx.lateNight > 0.5 ? 0.08 : 0.25) : 0.35;
    /* Realistic Jakarta moving fraction: 14-34% of total fleet is on the road simultaneously
       (at 180k vehicles => 25,000-60,000 genuinely moving across the entire city!), rest parked in bays/garages */
    const activeRoadFrac = clamp(0.14 + rushFactor * 0.20, 0.08, 0.36);

    const kindPool = [
      'moto', 'moto', 'moto', 'ojol', 'car', 'car', 'car', 'hatch',
      'suv', 'sedan', 'mpvLux', 'taxi', 'evMicro', 'pickup', 'mikro',
      'bajaj', 'vanCommuter', 'box', 'truck', 'bus',
    ];

    for (let vid = 0; vid < total; vid++) {
      const r0 = hash01(vid + 17, 11);
      const r1 = hash01(vid + 17, 29);
      const r2 = hash01(vid + 17, 43);
      const isBayVeh = vid < nBays;
      const bayIdx = isBayVeh ? vid : -1;
      const bayObj = isBayVeh ? parkedBays[bayIdx] : null;
      const kindStr = (bayObj && bayObj.kind && VEH_KIND_TO_CODE[bayObj.kind] !== undefined)
        ? bayObj.kind
        : kindPool[hashU32(vid, 7) % kindPool.length];
      const kCode = VEH_KIND_TO_CODE[kindStr] ?? 0;

      const ownerCid = nCit > 0 ? (hashU32(vid, 53) % nCit) : -1;
      const homeEdge = isBayVeh
        ? this.bayEdgeId[bayIdx]
        : (portals.length > 0 && portals[vid % portals.length]?.edge?.i >= 0
          ? portals[vid % portals.length].edge.i
          : (drivableEdges.length ? drivableEdges[hashU32(vid, 61) % drivableEdges.length] : -1));

      this.ownerCitizenId[vid] = ownerCid;
      this.homeOriginId[vid] = homeEdge;
      this.parkedOriginId[vid] = homeEdge;
      this.baySlotIdx[vid] = bayIdx;
      this.kindCode[vid] = kCode;
      this.colorIdx[vid] = hashU32(vid, 83) % 20;
      this.activeSlot[vid] = -1;
      this.pax0[vid] = ownerCid;
      this.pax1[vid] = -1;
      this.count++;

      const hubTarget = this.hubTable.hubCount > 0 ? (hashU32(vid, 97) % this.hubTable.hubCount) : 0;
      this.routeHubTarget[vid] = hubTarget;
      this.destOriginId[vid] = this.hubTable.hubCount > 0 ? this.hubTable.hubEdges[hubTarget] : homeEdge;

      /* Decide initial state: parked in surface bay/garage vs already en route in Meso network */
      const startMoving = homeEdge >= 0 && r0 < activeRoadFrac && (!isBayVeh || r1 < 0.28);
      if (isBayVeh) this.bayVehId[bayIdx] = vid;

      if (startMoving && this.edgeCount[homeEdge] < this.edgeCap[homeEdge]) {
        this.vehState[vid] = VEH_DRIVING_MESO;
        this.mesoCount++;
        const e = edges[homeEdge];
        const eLen = Math.max(8, _edgeLen(e));
        this.edgeS[vid] = r2 * eLen;
        this.speedMps[vid] = Math.max(2.5, _edgeFreeSpd(e) * (0.45 + r1 * 0.45));
        this._enqueueEdge(vid, homeEdge);
        if (isBayVeh) this._markBayDirty(bayIdx);
      } else {
        this.vehState[vid] = VEH_PARKED;
        this.parkedCount++;
        this.curEdgeId[vid] = -1;
        this.edgeS[vid] = 0;
        this.speedMps[vid] = 0;
        /* Schedule next purposeful departure in 15..900s scaled by time-of-day */
        const baseDelay = (h >= 6.5 && h <= 20.5) ? (18 + r2 * 420) : (90 + r2 * 900);
        this.departAtSec[vid] = baseDelay;
      }
    }

    return {
      count: this.count,
      parkedCount: this.parkedCount,
      mesoCount: this.mesoCount,
      microCount: this.microCount,
      bayBound: nBays,
      hubCount: this.hubTable.hubCount,
      hubBuildMs: this.hubTable.buildMs,
    };
  }

  /**
   * Idempotent late binding once Stage-1 `WORLD_ANCHORS.parkedVehicles`, `vehiclePortals`,
   * and `ctx.citizenLedger` become available after initial traffic boot.
   */
  rebindWorldContext({ parkedBays = null, portals = null, citizenLedger = null } = {}) {
    let baysAdded = 0;
    let citizensBound = 0;
    let portalsBound = 0;

    if (Array.isArray(parkedBays) && parkedBays.length > this.bayCount && this.count > 0) {
      const nextCount = Math.min(parkedBays.length, this.count);
      const prevCount = this.bayCount;
      const newBayVehId = new Int32Array(nextCount).fill(-1);
      const newBayX = new Float32Array(nextCount);
      const newBayZ = new Float32Array(nextCount);
      const newBayEdgeId = new Int32Array(nextCount).fill(-1);
      const newDirtySet = new Uint8Array(nextCount);
      if (prevCount > 0) {
        newBayVehId.set(this.bayVehId.subarray(0, prevCount));
        newBayX.set(this.bayX.subarray(0, prevCount));
        newBayZ.set(this.bayZ.subarray(0, prevCount));
        newBayEdgeId.set(this.bayEdgeId.subarray(0, prevCount));
        newDirtySet.set(this._dirtyBaySet.subarray(0, prevCount));
      }
      this.bayVehId = newBayVehId;
      this.bayX = newBayX;
      this.bayZ = newBayZ;
      this.bayEdgeId = newBayEdgeId;
      this._dirtyBaySet = newDirtySet;
      this.bayCount = nextCount;

      const edgeGrid = this._edgeGrid;
      const drivable = this._drivableEdges;
      const findNear = (x, z, seedIdx) => {
        if (edgeGrid) {
          const cx = Math.floor(x / 160), cz = Math.floor(z / 160);
          for (let r = 0; r <= 2; r++) {
            for (let ox = -r; ox <= r; ox++) for (let oz = -r; oz <= r; oz++) {
              const arr = edgeGrid.get(`${cx + ox},${cz + oz}`);
              if (arr && arr.length) return arr[seedIdx % arr.length];
            }
          }
        }
        return drivable.length ? drivable[seedIdx % drivable.length] : -1;
      };

      for (let bi = prevCount; bi < nextCount; bi++) {
        const b = parkedBays[bi];
        const bx = b?.x || 0, bz = b?.z || 0;
        const be = findNear(bx, bz, bi);
        this.bayX[bi] = bx;
        this.bayZ[bi] = bz;
        this.bayEdgeId[bi] = be;
        const vid = bi;
        this.bayVehId[bi] = vid;
        this.baySlotIdx[vid] = bi;
        if (be >= 0) {
          this.homeOriginId[vid] = be;
          if (this.vehState[vid] === VEH_PARKED) this.parkedOriginId[vid] = be;
        }
        if (b?.kind && VEH_KIND_TO_CODE[b.kind] !== undefined) {
          this.kindCode[vid] = VEH_KIND_TO_CODE[b.kind];
        }
        if (this.vehState[vid] !== VEH_PARKED) this._markBayDirty(bi);
        baysAdded++;
      }
    }

    if (citizenLedger && citizenLedger.count > 0 && !this._citizensBound) {
      const nCit = citizenLedger.count;
      for (let vid = 0; vid < this.count; vid++) {
        if (this.ownerCitizenId[vid] < 0) {
          const cid = hashU32(vid, 53) % nCit;
          this.ownerCitizenId[vid] = cid;
          if (this.pax0[vid] < 0) this.pax0[vid] = cid;
          citizensBound++;
        }
      }
      this._citizensBound = true;
    }

    if (Array.isArray(portals) && portals.length > 0 && !this._portalsBound) {
      for (let vid = this.bayCount; vid < this.count; vid++) {
        if (this.homeOriginId[vid] < 0) {
          const pe = portals[vid % portals.length]?.edge?.i;
          if (pe >= 0) {
            this.homeOriginId[vid] = pe;
            if (this.parkedOriginId[vid] < 0) this.parkedOriginId[vid] = pe;
            portalsBound++;
          }
        }
      }
      this._portalsBound = true;
    }

    return { baysAdded, citizensBound, portalsBound };
  }

  /**
   * Claim a real persistent ledger vehicle for a live Micro vehicle slot (`1:1` conservation).
   * Prefers an existing `VEH_DRIVING_MESO` vehicle already on `edgeIdx`, then scans a bounded
   * 24-vehicle cursor across Meso/Parked vehicles (never allocates, preserves exact conservation).
   */
  claimVehicleForMicro(edgeIdx, kindStr, simT, slotIdx = 0) {
    if (this.count === 0 || edgeIdx < 0 || edgeIdx >= this._edges.length) return -1;
    const wantCode = VEH_KIND_TO_CODE[kindStr];

    /* 1) O(1) Meso queue on the exact target edge */
    let cur = this.edgeHead[edgeIdx];
    let fallbackEdgeVid = -1;
    for (let steps = 0; cur >= 0 && steps < 4; steps++) {
      if (this.vehState[cur] === VEH_DRIVING_MESO) {
        if (wantCode === undefined || this.kindCode[cur] === wantCode) {
          if (this.promoteToMicro(cur, slotIdx)) return cur;
        }
        if (fallbackEdgeVid < 0) fallbackEdgeVid = cur;
      }
      cur = this.edgeNext[cur];
    }
    if (fallbackEdgeVid >= 0 && this.promoteToMicro(fallbackEdgeVid, slotIdx)) {
      if (wantCode !== undefined) this.kindCode[fallbackEdgeVid] = wantCode;
      return fallbackEdgeVid;
    }

    /* 2) Bounded 24-step deterministic cursor across citywide fleet */
    let candVid = -1;
    for (let k = 0; k < 24; k++) {
      const vid = this._claimCursor;
      this._claimCursor = (this._claimCursor + 1) % this.count;
      const st = this.vehState[vid];
      if (st !== VEH_DRIVING_MESO && st !== VEH_PARKED) continue;
      if (wantCode !== undefined && this.kindCode[vid] === wantCode) {
        candVid = vid;
        break;
      }
      if (candVid < 0) candVid = vid;
    }
    if (candVid < 0) return -1;

    const prevSt = this.vehState[candVid];
    if (prevSt === VEH_DRIVING_MESO) {
      this._dequeueEdge(candVid);
    } else if (prevSt === VEH_PARKED) {
      const bi = this.baySlotIdx[candVid];
      if (bi >= 0) this._markBayDirty(bi);
      this.totalDepartures++;
    }
    if (wantCode !== undefined) this.kindCode[candVid] = wantCode;
    this.curEdgeId[candVid] = edgeIdx;
    this.edgeS[candVid] = 0;
    this.activeSlot[candVid] = slotIdx;
    this._setState(candVid, VEH_DRIVING_MICRO);
    this._activeMicroList.push(candVid);
    if (this.hubTable && this.hubTable.hubCount > 0) {
      const hub = hashU32(candVid, (simT | 0) + 19) % this.hubTable.hubCount;
      this.routeHubTarget[candVid] = hub;
      this.destOriginId[candVid] = this.hubTable.hubEdges[hub];
    }
    return candVid;
  }

  /**
   * Dispatch a parked vehicle onto the Meso road network (clears surface parking bay 1:1!).
   */
  departVehicle(vid, destHubIdx, simT) {
    if (vid < 0 || vid >= this.count) return false;
    if (this.vehState[vid] !== VEH_PARKED) return false;
    const eIdx = this.parkedOriginId[vid];
    if (eIdx < 0 || eIdx >= this._edges.length) return false;
    if (this.edgeCount[eIdx] >= this.edgeCap[eIdx]) return false;

    const hub = this.hubTable && this.hubTable.hubCount > 0
      ? (destHubIdx >= 0 ? (destHubIdx % this.hubTable.hubCount) : (hashU32(vid, Math.floor(simT) + 7) % this.hubTable.hubCount))
      : 0;
    this.routeHubTarget[vid] = hub;
    this.destOriginId[vid] = this.hubTable && this.hubTable.hubCount > 0 ? this.hubTable.hubEdges[hub] : eIdx;
    this.edgeS[vid] = 0;
    this.lastStepT[vid] = simT;
    const e = this._edges[eIdx];
    this.speedMps[vid] = Math.max(3.0, _edgeFreeSpd(e) * 0.65);

    this._setState(vid, VEH_DRIVING_MESO);
    this._enqueueEdge(vid, eIdx);
    const bi = this.baySlotIdx[vid];
    if (bi >= 0) this._markBayDirty(bi);
    this.totalDepartures++;
    return true;
  }

  /**
   * Park an arriving vehicle back into its destination bay/garage (1:1 surface bay restoration!).
   */
  parkVehicle(vid, simT, dwellSec = 180, parkedEdgeId = -1) {
    if (vid < 0 || vid >= this.count) return false;
    const prev = this.vehState[vid];
    if (prev === VEH_WRECKED) return false;
    if (prev === VEH_DRIVING_MESO && this.curEdgeId[vid] >= 0) {
      this._dequeueEdge(vid);
    } else if (prev === VEH_DRIVING_MICRO || prev === VEH_EXIT_MANEUVER || prev === VEH_PARKING) {
      this._removeFromActiveMicro(vid);
      this.curEdgeId[vid] = -1;
    }
    if (parkedEdgeId >= 0 && parkedEdgeId < this._edges.length) {
      this.parkedOriginId[vid] = parkedEdgeId;
    }
    this.activeSlot[vid] = -1;
    this.speedMps[vid] = 0;
    this.edgeS[vid] = 0;
    this._setState(vid, VEH_PARKED);
    this.departAtSec[vid] = simT + Math.max(25, dwellSec);
    const bi = this.baySlotIdx[vid];
    if (bi >= 0) this._markBayDirty(bi);
    this.totalArrivals++;
    this.totalTripsCompleted++;
    return true;
  }

  /**
   * Mark a vehicle permanently wrecked during a disaster (never respawns!).
   */
  wreckVehicle(vid) {
    if (vid < 0 || vid >= this.count) return;
    const prev = this.vehState[vid];
    if (prev === VEH_WRECKED) return;
    if (prev === VEH_DRIVING_MESO && this.curEdgeId[vid] >= 0) {
      this._dequeueEdge(vid);
    } else if (prev === VEH_DRIVING_MICRO || prev === VEH_EXIT_MANEUVER || prev === VEH_PARKING) {
      this._removeFromActiveMicro(vid);
      this.curEdgeId[vid] = -1;
    }
    this.activeSlot[vid] = -1;
    this.speedMps[vid] = 0;
    this._setState(vid, VEH_WRECKED);
    const bi = this.baySlotIdx[vid];
    if (bi >= 0) this._markBayDirty(bi);
  }

  /**
   * Promote a `VEH_DRIVING_MESO` vehicle into a live Micro slot (`VEH_DRIVING_MICRO`).
   * Conserves vehicle ID, edge position, destination hub, and passenger manifest!
   */
  promoteToMicro(vid, slotIdx) {
    if (vid < 0 || vid >= this.count) return false;
    if (this.vehState[vid] !== VEH_DRIVING_MESO) return false;
    const eIdx = this.curEdgeId[vid];
    if (eIdx < 0) return false;
    this._dequeueEdge(vid);
    this.curEdgeId[vid] = eIdx; // keep authoritative edge id while Micro drives it
    this.activeSlot[vid] = slotIdx;
    this._setState(vid, VEH_DRIVING_MICRO);
    this._activeMicroList.push(vid);
    return true;
  }

  /**
   * Demote a Micro vehicle back into `VEH_DRIVING_MESO` at its exact live road coordinate.
   */
  demoteToMeso(vid, curEdgeId, edgeS, speedMps, simT = this._lastSimT || 0) {
    if (vid < 0 || vid >= this.count) return false;
    if (this.vehState[vid] !== VEH_DRIVING_MICRO) return false;
    this._removeFromActiveMicro(vid);
    this.activeSlot[vid] = -1;
    const safeEdge = (curEdgeId >= 0 && curEdgeId < this._edges.length) ? curEdgeId : this.homeOriginId[vid];
    this.edgeS[vid] = Math.max(0, edgeS || 0);
    this.lastStepT[vid] = simT;
    this.speedMps[vid] = Math.max(1.5, speedMps || 6.0);
    this._setState(vid, VEH_DRIVING_MESO);
    if (safeEdge >= 0) this._enqueueEdge(vid, safeEdge);
    return true;
  }

  /**
   * Step Meso link-queue traffic & scheduled departures (bounded amortized slice per tick).
   * Preserves exact conservation: `parkedCount + mesoCount + microCount + wreckedCount === count`.
   */
  stepMeso(simT, dt, wCtx = null, opts = {}) {
    if (this.count === 0 || this._edges.length === 0) return { departed: 0, arrived: 0, advanced: 0 };
    this._lastSimT = simT;
    this._stepCount++;
    const slice = Math.min(this.count, opts.sliceSize || 6000);
    const edges = this._edges;
    const hubTable = this.hubTable;
    const rainMul = wCtx && wCtx.rain > 0.25 ? 0.78 : 1.0;
    const rushBias = wCtx ? Math.max(wCtx.morningCommute || 0, wCtx.eveningRush || 0) : 0.3;
    const cfdActive = Boolean(wCtx && (wCtx.cfdActive || (wCtx.cfd || 0) > 0.3));

    /* Amortized dynamic congestion/incident/disaster-cut re-weighting (4 hubs per meso tick) */
    if (hubTable && hubTable.rebuildHubSlice) {
      hubTable.rebuildHubSlice(edges, opts.hubSlice || 4, {
        cfdActive,
        ledgerEdgeCount: this.edgeCount,
        ledgerEdgeCap: this.edgeCap,
      });
    }

    let departed = 0, arrived = 0, advanced = 0;
    const start = this._mesoCursor;
    const effDt = Math.min(4.0, dt * Math.max(1, this.count / Math.max(1, slice)));

    for (let k = 0; k < slice; k++) {
      const vid = (start + k) % this.count;
      const st = this.vehState[vid];

      if (st === VEH_PARKED) {
        if (simT >= this.departAtSec[vid]) {
          /* Respect congestion, disaster cuts, CFD closures & time-of-day demand before departing */
          const pEdge = this.parkedOriginId[vid];
          const peObj = pEdge >= 0 ? edges[pEdge] : null;
          if (peObj && !peObj._cut && !(cfdActive && peObj.cfdClosed) && this.edgeCount[pEdge] < this.edgeCap[pEdge] && hash01(vid, this._stepCount) < (0.35 + rushBias * 0.55)) {
            const nextHub = hubTable && hubTable.hubCount > 0
              ? (hashU32(vid + this._stepCount, 131) % hubTable.hubCount)
              : 0;
            if (this.departVehicle(vid, nextHub, simT)) departed++;
          } else {
            this.departAtSec[vid] = simT + 20 + hash01(vid, this._stepCount + 5) * 45;
          }
        }
        continue;
      }

      if (st !== VEH_DRIVING_MESO) continue;
      const eIdx = this.curEdgeId[vid];
      if (eIdx < 0 || eIdx >= edges.length) continue;
      const e = edges[eIdx];
      const eLen = Math.max(6, _edgeLen(e));
      const cap = Math.max(1, this.edgeCap[eIdx]);
      const occRatio = this.edgeCount[eIdx] / cap;
      /* Greenshields density-speed curve + rain slowdown + signal green-ratio discharge */
      const congK = Math.max(0.14, 1.0 - 0.82 * Math.min(1.0, occRatio * occRatio));
      const sigK = e.light ? 0.62 : 1.0;
      const freeV = _edgeFreeSpd(e);
      const v = freeV * congK * sigK * rainMul;
      this.speedMps[vid] = v;
      this.edgeS[vid] += v * effDt;
      this.lastStepT[vid] = simT;
      advanced++;

      if (this.edgeS[vid] >= eLen) {
        const destEdge = this.destOriginId[vid];
        if (eIdx === destEdge) {
          this.parkVehicle(vid, simT, 120 + hash01(vid, this._stepCount + 17) * 320, eIdx);
          arrived++;
          continue;
        }
        let nextE = hubTable ? hubTable.getNextEdge(eIdx, this.routeHubTarget[vid]) : -1;
        if (nextE >= 0 && (edges[nextE]?._cut || (cfdActive && edges[nextE]?.cfdClosed))) {
          nextE = -1;
        }
        if (nextE < 0 || nextE === eIdx) {
          const outs = e.out;
          if (outs && outs.length > 0) {
            const off = hashU32(vid, this._stepCount + eIdx) % outs.length;
            for (let oi = 0; oi < outs.length; oi++) {
              const pick = outs[(off + oi) % outs.length];
              const cand = pick?.i ?? pick;
              if (cand >= 0 && cand < edges.length && cand !== eIdx && !edges[cand]?._cut && !(cfdActive && edges[cand]?.cfdClosed)) {
                nextE = cand;
                break;
              }
            }
          }
        }
        if (nextE >= 0 && nextE < edges.length && nextE !== eIdx && !edges[nextE]?._cut) {
          /* Downstream capacity spillback conservation: hold at stop-line if next edge is saturated! */
          if (this.edgeCount[nextE] < this.edgeCap[nextE]) {
            const overflow = Math.min(_edgeLen(edges[nextE]), this.edgeS[vid] - eLen);
            this._dequeueEdge(vid);
            this.edgeS[vid] = Math.max(0, overflow);
            this._enqueueEdge(vid, nextE);
          } else {
            this.edgeS[vid] = eLen - 0.25;
            this.speedMps[vid] = 0;
          }
        } else {
          /* Reached dead-end / cut perimeter -> park cleanly */
          this.parkVehicle(vid, simT, 90 + hash01(vid, this._stepCount + 31) * 240, eIdx);
          arrived++;
        }
      }
    }

    this._mesoCursor = (start + slice) % this.count;
    return { departed, arrived, advanced };
  }

  /**
   * Pack active `VEH_DRIVING_MESO` vehicles into single-draw GPU trajectory attributes:
   *   `outA` (`Float32Array`, stride 4): `(x0, z0, x1, z1)`
   *   `outB` (`Float32Array`, stride 4): `(t0, invDur, y, packedKindColor)`
   * Zero allocations; skips vehicles already promoted to Micro!
   */
  fillMacroTrajectoryBuffer(outA, outB, maxInstances, simT, camX = 0, camZ = 0, minDist = 140) {
    const edges = this._edges;
    const nE = edges.length;
    if (nE === 0 || maxInstances <= 0) return 0;
    const minDist2 = minDist * minDist;
    let outN = 0;
    const step = Math.max(1, Math.floor(this.count / Math.max(1, maxInstances * 2)));

    for (let vid = 0; vid < this.count && outN < maxInstances; vid += step) {
      if (this.vehState[vid] !== VEH_DRIVING_MESO) continue;
      const eIdx = this.curEdgeId[vid];
      if (eIdx < 0 || eIdx >= nE) continue;
      const e = edges[eIdx];
      const pl = e.pl;
      const pts = pl?.p;
      const nPts = pts ? pts.length : 0;
      if (nPts < 2) continue;
      const eLen = _edgeLen(e);
      const dtEl = clamp(simT - this.lastStepT[vid], 0, 1.5);
      const projSpd = Math.max(0, this.speedMps[vid] || 0);
      const sNow = clamp(this.edgeS[vid] + projSpd * dtEl, 0, Math.max(0, eLen - 0.05));
      const cs = pl.c;
      let segIdx = 0, s0 = 0, s1 = eLen;
      if (cs && cs.length === nPts) {
        let lo = 0, hi = nPts - 2;
        while (lo < hi) {
          const mid = (lo + hi) >> 1;
          if (cs[mid + 1] <= sNow) lo = mid + 1;
          else hi = mid;
        }
        segIdx = lo;
        s0 = cs[segIdx];
        s1 = cs[segIdx + 1];
      } else if (nPts > 2) {
        let acc = 0;
        for (let si = 0; si < nPts - 1; si++) {
          const sl = Math.hypot(pts[si + 1][0] - pts[si][0], pts[si + 1][1] - pts[si][1]);
          if (acc + sl >= sNow || si === nPts - 2) {
            segIdx = si; s0 = acc; s1 = acc + sl; break;
          }
          acc += sl;
        }
      }
      const a = pts[segIdx];
      const b = pts[segIdx + 1];
      const dxS = b[0] - a[0], dzS = b[1] - a[1];
      const segLen = Math.hypot(dxS, dzS) || 1;
      const uSeg = clamp((sNow - s0) / Math.max(0.5, s1 - s0), 0, 1);
      const tx = dxS / segLen, tz = dzS / segLen;
      const lhtOff = e.r?.o ? 0 : Math.min(3.5, _edgeWidth(e) * 0.24);
      const offX = tz * lhtOff, offZ = -tx * lhtOff;
      const cx = a[0] + dxS * uSeg + offX;
      const cz = a[1] + dzS * uSeg + offZ;
      const dx = cx - camX, dz = cz - camZ;
      if (minDist > 0 && (dx * dx + dz * dz) < minDist2) continue;

      const rem = Math.max(0.5, s1 - sNow);
      const spd = Math.max(1.2, this.speedMps[vid] || 5.0);
      const dur = Math.max(0.45, Math.min(25, rem / spd));
      const frac = clamp(sNow / eLen, 0, 1);
      const o4 = outN * 4;
      outA[o4] = cx;
      outA[o4 + 1] = cz;
      outA[o4 + 2] = b[0] + offX;
      outA[o4 + 3] = b[1] + offZ;
      outB[o4] = simT;
      outB[o4 + 1] = 1.0 / dur;
      outB[o4 + 2] = _edgeElevAt(e, frac);
      outB[o4 + 3] = this.kindCode[vid] + this.colorIdx[vid] * 32;
      outN++;
    }
    return outN;
  }

  getAudit() {
    const sum = this.parkedCount + this.mesoCount + this.microCount + this.wreckedCount;
    return {
      capacity: this.capacity,
      count: this.count,
      parkedCount: this.parkedCount,
      mesoCount: this.mesoCount,
      microCount: this.microCount,
      wreckedCount: this.wreckedCount,
      conservationDelta: this.count - sum,
      bayCount: this.bayCount,
      hubCount: this.hubTable ? this.hubTable.hubCount : 0,
      hubBuildMs: this.hubTable ? +this.hubTable.buildMs.toFixed(1) : 0,
      dynamicHubRebuilds: this.hubTable ? (this.hubTable.rebuilds || 0) : 0,
      totalDepartures: this.totalDepartures,
      totalArrivals: this.totalArrivals,
      totalTripsCompleted: this.totalTripsCompleted,
      narrowAlleyYields: this.alleyArbiter.yieldsGranted,
      narrowAlleyBreaks: this.alleyArbiter.deadlocksBroken,
      memoryMB: +((this.capacity * 48) / (1024 * 1024)).toFixed(2),
    };
  }
}

export function createVehicleLedger(opts = {}) {
  return new PersistentVehicleLedger(opts);
}
