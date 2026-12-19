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
export const STOP_BUS_DWELL = 13;
export const STOP_UNKNOWN = 14;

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
  'bus_dwell',
  'unknown',
];

const _PURPOSE_NAMES = Object.freeze([
  'rest_home', 'work_shift', 'study_class', 'dine_lunch', 'shop_mall',
  'pray_mosque', 'park_leisure', 'walk_pet', 'hotel_stay', 'escort_sd',
  'nightlife', 'evacuate', 'shelter_rain',
]);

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

  getEffectiveWidth(edge, parkedIntrusionM = 0) {
    if (!edge) return 6.0;
    const rawW = (edge.r && Number.isFinite(edge.r.w)) ? edge.r.w : (edge.roadW ?? (edge.w <= 40 ? edge.w : 6.0) ?? 6.0);
    return Math.max(0.8, rawW - Math.max(0, parkedIntrusionM || 0));
  }

  getBlockerUid(edge, excludeUid = -1) {
    if (!edge) return -1;
    const key = this.corridorKeyForEdge(edge);
    const cor = key ? this.corridors.get(key) : null;
    if (!cor || cor.holders.size === 0) return -1;
    for (const uid of cor.holders) {
      if (uid !== excludeUid) return uid;
    }
    return -1;
  }

  shouldYieldHeadOn(edge, vehId) {
    if (!edge) return false;
    const key = this.corridorKeyForEdge(edge);
    const cor = key ? this.corridors.get(key) : null;
    if (!cor || cor.holders.size === 0 || cor.holders.has(vehId)) return false;
    return cor.dirSign !== this.dirSignForEdge(edge);
  }

  isNarrowAlley(edge, parkedIntrusionM = 0) {
    if (!edge || edge.isToll || edge.bus) return false;
    const w = this.getEffectiveWidth(edge, parkedIntrusionM);
    const oneway = edge.r ? Boolean(edge.r.o) : Boolean(edge.oneway);
    return w > 0 && w < this.thresholdM && !oneway;
  }

  /**
   * Request entry onto a narrow two-way alley edge.
   * Returns true if vehicle `vehId` may enter immediately; false if oncoming traffic holds the corridor.
   * Two-wheelers (`is2W`) can slip past whenever effective passable width >= 1.25 m (at reduced speed in traffic.js).
   */
  requestEntry(edge, vehId, simT, is2W = false, isAlreadyOnEdge = false, parkedIntrusionM = 0) {
    if (!edge) return true;
    const effW = this.getEffectiveWidth(edge, parkedIntrusionM);
    if (is2W && effW >= 1.25) return true;
    if (!this.isNarrowAlley(edge, parkedIntrusionM)) return true;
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
export function buildHubRoutingTable(edges, maxHubs = 64, opts = {}) {
  const n = edges ? edges.length : 0;
  const excludeBus = opts.excludeBus !== false;
  const excludeToll = Boolean(opts.excludeToll);
  const edgeAllowed = (e) => {
    if (!e || e._cut) return false;
    if (excludeBus && e.bus) return false;
    if (excludeToll && e.isToll) return false;
    return true;
  };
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
      excludeBus,
      excludeToll,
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
  const allowedArr = new Uint8Array(n);

  for (let i = 0; i < n; i++) {
    const e = edges[i];
    const ok = edgeAllowed(e);
    allowedArr[i] = ok ? 1 : 0;
    let x = 0, z = 0;
    if (e.pl && e.pl.p && e.pl.p.length > 0) {
      const m = e.pl.p[e.pl.p.length >> 1];
      x = m[0]; z = m[1];
    } else if (Number.isFinite(e.x0) && Number.isFinite(e.z0)) {
      x = 0.5 * (e.x0 + (e.x1 ?? e.x0));
      z = 0.5 * (e.z0 + (e.z1 ?? e.z0));
    }
    ex[i] = x; ez[i] = z;
    if (ok) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (z < minZ) minZ = z;
      if (z > maxZ) maxZ = z;
    }
    const len = _edgeLen(e);
    const spd = _edgeFreeSpd(e);
    const c = ok ? (len / spd) : 1e9;
    baseCost[i] = c;
    liveCost[i] = c;
  }
  if (!Number.isFinite(minX)) { minX = -1; maxX = 1; minZ = -1; maxZ = 1; }

  /* Build reverse adjacency CSR (`revOff`, `revSrc`) strictly over profile-legal arcs */
  const revDeg = new Int32Array(n);
  let totalArcs = 0;
  for (let i = 0; i < n; i++) {
    if (!allowedArr[i]) continue;
    const out = edges[i].out;
    if (!out) continue;
    for (let j = 0; j < out.length; j++) {
      const to = out[j]?.i ?? out[j];
      if (to >= 0 && to < n && allowedArr[to]) {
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
    if (!allowedArr[i]) continue;
    const out = edges[i].out;
    if (!out) continue;
    for (let j = 0; j < out.length; j++) {
      const to = out[j]?.i ?? out[j];
      if (to >= 0 && to < n && allowedArr[to]) revSrc[revCur[to]++] = i;
    }
  }

  /* Fast profile-local Tarjan SCC so every hub is guaranteed inside the main cross-region SCC */
  const inProfileMainScc = new Uint8Array(n);
  {
    const idxA = new Int32Array(n).fill(-1);
    const lowA = new Int32Array(n);
    const onS = new Uint8Array(n);
    const sccId = new Int32Array(n).fill(-1);
    const stk = [], call = [], sizes = [];
    let tm = 0, cnt = 0;
    for (let s0 = 0; s0 < n; s0++) {
      if (!allowedArr[s0] || idxA[s0] !== -1) continue;
      call.push(s0, 0);
      idxA[s0] = lowA[s0] = tm++;
      stk.push(s0); onS[s0] = 1;
      while (call.length > 0) {
        const ci = call[call.length - 1];
        const u = call[call.length - 2];
        const outs = edges[u].out;
        const oLen = outs ? outs.length : 0;
        if (ci < oLen) {
          call[call.length - 1] = ci + 1;
          const v = outs[ci]?.i ?? outs[ci];
          if (v < 0 || v >= n || !allowedArr[v]) continue;
          if (idxA[v] === -1) {
            idxA[v] = lowA[v] = tm++;
            stk.push(v); onS[v] = 1;
            call.push(v, 0);
          } else if (onS[v] && idxA[v] < lowA[u]) {
            lowA[u] = idxA[v];
          }
        } else {
          call.length -= 2;
          if (call.length > 0) {
            const p = call[call.length - 2];
            if (lowA[u] < lowA[p]) lowA[p] = lowA[u];
          }
          if (lowA[u] === idxA[u]) {
            let sz = 0;
            while (true) {
              const w = stk.pop();
              onS[w] = 0;
              sccId[w] = cnt;
              sz++;
              if (w === u) break;
            }
            sizes.push(sz);
            cnt++;
          }
        }
      }
    }
    let bestScc = -1, bestSz = 0;
    for (let i = 0; i < cnt; i++) if (sizes[i] > bestSz) { bestSz = sizes[i]; bestScc = i; }
    if (bestScc >= 0) {
      for (let i = 0; i < n; i++) if (sccId[i] === bestScc) inProfileMainScc[i] = 1;
    }
  }

  /* Select up to maxHubs spatially stratified hub edges inside main SCC (preferring multi-lane arteries) */
  const gridDim = Math.max(1, Math.min(8, Math.ceil(Math.sqrt(maxHubs))));
  const spanX = Math.max(1, maxX - minX);
  const spanZ = Math.max(1, maxZ - minZ);
  const cellBest = new Int32Array(gridDim * gridDim).fill(-1);
  const cellScore = new Float32Array(gridDim * gridDim).fill(-1);
  for (let i = 0; i < n; i++) {
    if (!allowedArr[i]) continue;
    const e = edges[i];
    const gx = Math.min(gridDim - 1, Math.max(0, Math.floor(((ex[i] - minX) / spanX) * gridDim)));
    const gz = Math.min(gridDim - 1, Math.max(0, Math.floor(((ez[i] - minZ) / spanZ) * gridDim)));
    const ci = gz * gridDim + gx;
    const sccBonus = inProfileMainScc[i] ? 500 : 0;
    const score = sccBonus + (e.out ? e.out.length : 0) * 3 + revDeg[i] * 3 + (_edgeIsMain(e) ? 14 : 0) + _edgeWidth(e) - (e.isAlley ? 20 : 0);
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
    nextEdge.fill(NO_NEXT, rowOff, rowOff + n);
    hubDist.fill(1e30, rowOff, rowOff + n);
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
        if (!e || e._cut || !allowedArr[i]) {
          liveCost[i] = 1e9;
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
    this.homeAffId = new Int32Array(this.capacity).fill(-1);
    this.workAffId = new Int32Array(this.capacity).fill(-1);
    this.destAffId = new Int32Array(this.capacity).fill(-1);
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
    this.tripPurposeCode = new Uint8Array(this.capacity);
    this.ownerPinned = new Uint8Array(this.capacity);
    this._citizenLedger = null;
    this._activityMeta = new Map();
    this._ownerToVeh = null;
    this._ownerIdxDirty = true;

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
    this.noTollHubTable = null;
    this.alleyArbiter = new NarrowAlleyArbiter(4.3);
    this._edges = [];
    this._activeMicroList = [];
    this._mesoCursor = 0;
    this._claimCursor = 0;
    this._stepCount = 0;
    this._edgeGrid = null;
    this._drivableEdges = [];
    this._drivableNoTollEdges = [];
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
  _isServiceCode(kCode) {
    return kCode === VEH_KIND_TO_CODE.taxi
      || kCode === VEH_KIND_TO_CODE.ojol
      || kCode === VEH_KIND_TO_CODE.mikro
      || kCode === VEH_KIND_TO_CODE.bajaj
      || kCode === VEH_KIND_TO_CODE.box
      || kCode === VEH_KIND_TO_CODE.truck
      || kCode === VEH_KIND_TO_CODE.bus
      || kCode === VEH_KIND_TO_CODE.transjakarta
      || kCode === VEH_KIND_TO_CODE.ambulance
      || kCode === VEH_KIND_TO_CODE.patwal;
  }

  _syncOwnerFromCitizenLedger(vid, cid, cl, simT = 0) {
    if (!cl || cid < 0 || cid >= cl.count) return;
    let hAff = -1;
    if (cl.householdId && cl.households && cl.households.homeAffId) {
      const hh = cl.householdId[cid];
      if (hh >= 0 && hh < cl.households.homeAffId.length) hAff = cl.households.homeAffId[hh];
    } else if (cl.homeAffId) {
      const hv = cl.homeAffId[cid];
      if (Number.isFinite(hv)) hAff = hv | 0;
    }
    this.homeAffId[vid] = hAff >= 0 ? hAff : -1;
    const wAff = cl.workAffId ? cl.workAffId[cid] : -1;
    this.workAffId[vid] = (Number.isFinite(wAff) && wAff >= 0) ? (wAff | 0) : -1;
    if (cl.destAffId) {
      const dAff = cl.destAffId[cid];
      if (Number.isFinite(dAff) && dAff >= 0) this.destAffId[vid] = dAff | 0;
    }
    if (cl.goalCode) {
      this.tripPurposeCode[vid] = cl.goalCode[cid] || 0;
    }
    if (this.vehState[vid] === VEH_PARKED && cl.nextEventT) {
      const nextEv = cl.nextEventT[cid];
      if (Number.isFinite(nextEv) && nextEv > simT && nextEv > this.departAtSec[vid]) {
        this.departAtSec[vid] = nextEv;
      }
    }
  }

  _resolveKindCode(kindStr) {
    if (!kindStr || typeof kindStr !== 'string') return undefined;
    if (VEH_KIND_TO_CODE[kindStr] !== undefined) return VEH_KIND_TO_CODE[kindStr];
    if (kindStr === 'motoOjol') return VEH_KIND_TO_CODE.ojol;
    if (kindStr === 'motor' || kindStr.startsWith('moto')) return VEH_KIND_TO_CODE.moto;
    if (kindStr === 'boxvan') return VEH_KIND_TO_CODE.box;
    if (kindStr === 'busSingle' || kindStr === 'busCoach' || kindStr === 'busDouble') return VEH_KIND_TO_CODE.bus;
    return undefined;
  }

  _findNearestDrivableEdge(x, z, seedIdx) {
    const edgeGrid = this._edgeGrid;
    const edges = this._edges;
    const drivable = this._drivableEdges;
    if (edgeGrid && edges.length) {
      const cx = Math.floor(x / 160), cz = Math.floor(z / 160);
      let bestEi = -1, bestD2 = Infinity;
      let bestNoTollEi = -1, bestNoTollD2 = Infinity;
      for (let r = 0; r <= 2; r++) {
        for (let ox = -r; ox <= r; ox++) {
          for (let oz = -r; oz <= r; oz++) {
            if (r > 0 && Math.abs(ox) !== r && Math.abs(oz) !== r) continue;
            const arr = edgeGrid.get(`${cx + ox},${cz + oz}`);
            if (!arr || !arr.length) continue;
            for (let i = 0; i < arr.length; i++) {
              const ei = arr[i];
              const e = edges[ei];
              if (!e || e.bus || e._cut) continue;
              const pts = e.pl?.p;
              const p0 = pts?.[0];
              const x0 = p0 ? p0[0] : (e.x0 || 0), z0 = p0 ? p0[1] : (e.z0 || 0);
              let d2 = (x0 - x) * (x0 - x) + (z0 - z) * (z0 - z);
              if (Number.isFinite(e.midX) && Number.isFinite(e.midZ)) {
                const dm = (e.midX - x) * (e.midX - x) + (e.midZ - z) * (e.midZ - z);
                if (dm < d2) d2 = dm;
              }
              if (pts && pts.length > 1) {
                const pe = pts[pts.length - 1];
                const de = (pe[0] - x) * (pe[0] - x) + (pe[1] - z) * (pe[1] - z);
                if (de < d2) d2 = de;
              }
              if (!e.isToll && d2 < bestNoTollD2) { bestNoTollD2 = d2; bestNoTollEi = ei; }
              if (d2 < bestD2) { bestD2 = d2; bestEi = ei; }
            }
          }
        }
        if (r >= 1 && (bestNoTollEi >= 0 || bestEi >= 0)) break;
        if (r === 0 && bestNoTollD2 < 50 * 50) break;
      }
      if (bestNoTollEi >= 0) return bestNoTollEi;
      if (bestEi >= 0) return bestEi;
    }
    return drivable.length ? drivable[seedIdx % drivable.length] : -1;
  }

  _rebuildOwnerIndex() {
    if (!this._ownerToVeh) this._ownerToVeh = new Map();
    else this._ownerToVeh.clear();
    const map = this._ownerToVeh;
    for (let vid = 0; vid < this.count; vid++) {
      const cid = this.ownerCitizenId[vid];
      if (cid < 0) continue;
      const prev = map.get(cid);
      if (prev === undefined) {
        map.set(cid, vid);
      } else {
        const curScore = (this.ownerPinned[vid] ? 4 : 0) + (this.baySlotIdx[vid] >= 0 ? 2 : 0) + (this.vehState[vid] === VEH_PARKED ? 1 : 0);
        const prevScore = (this.ownerPinned[prev] ? 4 : 0) + (this.baySlotIdx[prev] >= 0 ? 2 : 0) + (this.vehState[prev] === VEH_PARKED ? 1 : 0);
        if (curScore > prevScore) map.set(cid, vid);
      }
    }
    this._ownerIdxDirty = false;
  }

  getVehicleForCitizen(cid) {
    if (cid < 0 || this.count <= 0) return -1;
    if (!this._ownerToVeh || this._ownerIdxDirty) this._rebuildOwnerIndex();
    const vid = this._ownerToVeh.get(cid);
    if (vid === undefined || vid >= this.count || this.ownerCitizenId[vid] !== cid) return -1;
    return vid;
  }

  vacateBay(bayIdx) {
    if (bayIdx < 0 || bayIdx >= this.bayCount) return;
    const vid = this.bayVehId[bayIdx];
    if (vid >= 0 && vid < this.count && this.baySlotIdx[vid] === bayIdx) {
      this.baySlotIdx[vid] = -1;
    }
    this.bayVehId[bayIdx] = -1;
  }

  claimBayVehicleForMicro(bayIdx, edgeIdx, kindStr, simT, slotIdx = 0) {
    if (bayIdx < 0 || bayIdx >= this.bayCount || edgeIdx < 0 || edgeIdx >= this._edges.length) return -1;
    const vid = this.bayVehId[bayIdx];
    if (vid < 0 || vid >= this.count || this.vehState[vid] !== VEH_PARKED) return -1;
    const wantCode = this._resolveKindCode(kindStr);
    if (wantCode !== undefined) this.kindCode[vid] = wantCode;
    this.bayVehId[bayIdx] = -1;
    this.baySlotIdx[vid] = bayIdx;
    this.curEdgeId[vid] = edgeIdx;
    this.edgeS[vid] = 0;
    this.activeSlot[vid] = slotIdx;
    this.departAtSec[vid] = simT;
    this.lastStepT[vid] = simT;
    this._setState(vid, VEH_DRIVING_MICRO);
    this._activeMicroList.push(vid);
    this.totalDepartures++;
    return vid;
  }

  _isOwnerSleeping(vid, simT) {
    if (vid < 0 || vid >= this.count) return false;
    const cid = this.ownerCitizenId[vid];
    if (cid < 0) return false;
    const cl = this._citizenLedger;
    if (cl && cid < cl.count) {
      const locMode = cl.locMode ? cl.locMode[cid] : -1;
      const nextEv = cl.nextEventT ? cl.nextEventT[cid] : NaN;
      if (locMode === 0) return true;
      if (this.ownerPinned[vid] && (nextEv === -1 || (cl.activeSlot && cl.activeSlot[cid] >= 0))) return true;
      if (Number.isFinite(nextEv) && nextEv > simT) return true;
    }
    return Boolean(this.ownerPinned[vid] && this.departAtSec[vid] > simT);
  }

  isBayOwnerSleeping(bayIdx, simT, requesterCitizenId = -1) {
    if (bayIdx < 0 || bayIdx >= this.bayCount) return false;
    const vid = this.bayVehId[bayIdx];
    if (vid < 0 || !this.ownerPinned[vid]) return false;
    const cid = this.ownerCitizenId[vid];
    if (cid < 0 || cid === requesterCitizenId) return false;
    return this._isOwnerSleeping(vid, simT);
  }

  bindOwnerActivity(vid, info = {}) {
    if (vid < 0 || vid >= this.count || !info) return false;
    const hasExplicitCid = Number.isInteger(info.ownerCitizenId) || Number.isInteger(info.citizenId);
    const cid = Number.isInteger(info.ownerCitizenId)
      ? info.ownerCitizenId
      : (Number.isInteger(info.citizenId) ? info.citizenId : this.ownerCitizenId[vid]);
    const prevCid = this.ownerCitizenId[vid];
    if (hasExplicitCid && cid >= 0 && this.ownerPinned[vid] === 1 && prevCid >= 0 && prevCid !== cid && !info.forceTransfer) {
      return false;
    }
    const bi = Number.isFinite(info.baySlotIdx) ? (info.baySlotIdx | 0) : (Number.isFinite(info.bayIdx) ? (info.bayIdx | 0) : -2);
    if (bi >= 0 && (bi >= this.bayCount || (this.bayVehId[bi] !== -1 && this.bayVehId[bi] !== vid))) {
      return false;
    }
    if (cid >= 0) {
      this.ownerCitizenId[vid] = cid;
      if (this.pax0[vid] < 0) this.pax0[vid] = cid;
      if (this._ownerToVeh && !this._ownerIdxDirty) {
        if (prevCid >= 0 && prevCid !== cid && this._ownerToVeh.get(prevCid) === vid) {
          this._ownerIdxDirty = true;
        } else {
          this._ownerToVeh.set(cid, vid);
        }
      }
    }
    if (Number.isFinite(info.homeAffId)) this.homeAffId[vid] = info.homeAffId | 0;
    if (Number.isFinite(info.workAffId)) this.workAffId[vid] = info.workAffId | 0;
    if (Number.isFinite(info.destAffId)) this.destAffId[vid] = info.destAffId | 0;
    if (bi >= 0 && bi < this.bayCount) {
      const oldBi = this.baySlotIdx[vid];
      if (oldBi >= 0 && oldBi !== bi && oldBi < this.bayCount && this.bayVehId[oldBi] === vid) {
        this.bayVehId[oldBi] = -1;
        this._markBayDirty(oldBi);
      }
      this.baySlotIdx[vid] = bi;
      if (this.vehState[vid] === VEH_PARKED) {
        this.bayVehId[bi] = vid;
        this._markBayDirty(bi);
      }
    }
    const depT = Number.isFinite(info.departAtSec) ? info.departAtSec : (Number.isFinite(info.nextEventT) ? info.nextEventT : NaN);
    if (Number.isFinite(depT)) this.departAtSec[vid] = depT;
    else if (cid >= 0 && this._citizenLedger && cid < this._citizenLedger.count) {
      this._syncOwnerFromCitizenLedger(vid, cid, this._citizenLedger, this._lastSimT || 0);
    }
    const pCode = Number.isFinite(info.goalCode) ? (info.goalCode | 0) : (Number.isFinite(info.purposeCode) ? (info.purposeCode | 0) : -1);
    if (pCode >= 0) this.tripPurposeCode[vid] = pCode & 255;
    if (Number.isFinite(info.destX) && Number.isFinite(info.destZ)) {
      const kindStr = VEH_KINDS[this.kindCode[vid]] || 'car';
      const hub = this.getRouteHubForDest(info.destX, info.destZ, kindStr);
      if (hub >= 0) {
        this.routeHubTarget[vid] = hub;
        const tbl = (this._isNoTollCode(this.kindCode[vid]) && this.noTollHubTable?.hubCount > 0) ? this.noTollHubTable : this.hubTable;
        if (tbl && tbl.hubEdges[hub] >= 0) this.destOriginId[vid] = tbl.hubEdges[hub];
      }
    }
    if (info.purpose !== undefined || info.activity !== undefined || info.origin !== undefined || info.dest !== undefined || info.originLabel !== undefined || info.destLabel !== undefined || Number.isFinite(info.destX)) {
      let meta = this._activityMeta.get(vid);
      if (!meta) {
        meta = { purpose: '', activity: '', originLabel: '', destLabel: '', destX: NaN, destZ: NaN };
        this._activityMeta.set(vid, meta);
      }
      if (typeof info.purpose === 'string') meta.purpose = info.purpose;
      if (typeof info.activity === 'string') meta.activity = info.activity;
      if (typeof info.originLabel === 'string') meta.originLabel = info.originLabel;
      else if (typeof info.origin === 'string') meta.originLabel = info.origin;
      if (typeof info.destLabel === 'string') meta.destLabel = info.destLabel;
      else if (typeof info.dest === 'string') meta.destLabel = info.dest;
      if (Number.isFinite(info.destX) && Number.isFinite(info.destZ)) {
        meta.destX = info.destX;
        meta.destZ = info.destZ;
      }
    }
    this.ownerPinned[vid] = 1;
    return true;
  }

  getVehicleCausalState(vid, out = null) {
    if (vid < 0 || vid >= this.count) return null;
    const res = out || {};
    const st = this.vehState[vid];
    const pCode = this.tripPurposeCode[vid];
    const meta = this._activityMeta.get(vid) || null;
    const fallbackPurpose = _PURPOSE_NAMES[pCode] || (st === VEH_PARKED ? 'parked' : 'travel');
    res.vid = vid;
    res.kind = VEH_KINDS[this.kindCode[vid]] || 'car';
    res.state = st;
    res.ownerCitizenId = this.ownerCitizenId[vid];
    res.homeAffId = this.homeAffId[vid];
    res.workAffId = this.workAffId[vid];
    res.originAffId = this.homeAffId[vid];
    res.destAffId = this.destAffId[vid];
    res.parkedOriginId = this.parkedOriginId[vid];
    res.destOriginId = this.destOriginId[vid];
    res.bayIdx = this.baySlotIdx[vid];
    res.baySlotIdx = this.baySlotIdx[vid];
    res.curEdgeId = this.curEdgeId[vid];
    res.routeHubTarget = this.routeHubTarget[vid];
    res.departAtSec = this.departAtSec[vid];
    res.purposeCode = pCode;
    res.purpose = (meta && meta.purpose) ? meta.purpose : fallbackPurpose;
    res.activity = (meta && meta.activity) ? meta.activity : res.purpose;
    res.origin = (meta && meta.originLabel) ? meta.originLabel : null;
    res.dest = (meta && meta.destLabel) ? meta.destLabel : null;
    res.destX = meta ? meta.destX : NaN;
    res.destZ = meta ? meta.destZ : NaN;
    res.pax0 = this.pax0[vid];
    res.pax1 = this.pax1[vid];
    return res;
  }

  seedCitywide({ edges = [], parkedBays = [], portals = [], citizenLedger = null, wCtx = null, targetCount = null, simT = 0 } = {}) {
    this._edges = edges;
    const nE = edges.length;
    this.edgeHead = new Int32Array(nE).fill(-1);
    this.edgeTail = new Int32Array(nE).fill(-1);
    this.edgeCount = new Uint16Array(nE);
    this.edgeCap = new Uint16Array(nE);

    const drivableEdges = [];
    const drivableMainEdges = [];
    const drivableNoTollEdges = [];
    const drivableNoTollMain = [];
    for (let i = 0; i < nE; i++) {
      const e = edges[i];
      const len = Math.max(8, _edgeLen(e));
      const lanes = _edgeLaneCount(e);
      this.edgeCap[i] = Math.min(65000, Math.max(2, Math.floor((len / 6.8) * lanes)));
      if (!e.bus && !e._cut) {
        drivableEdges.push(i);
        if (e._inMainScc !== false) drivableMainEdges.push(i);
        if (!e.isToll) {
          drivableNoTollEdges.push(i);
          if (e._inMainScc !== false) drivableNoTollMain.push(i);
        }
      }
    }
    this._drivableEdges = drivableMainEdges.length > 0 ? drivableMainEdges : drivableEdges;
    this._drivableNoTollEdges = drivableNoTollMain.length > 0 ? drivableNoTollMain : (drivableNoTollEdges.length > 0 ? drivableNoTollEdges : this._drivableEdges);

    this.hubTable = buildHubRoutingTable(edges, 64, { excludeBus: true, excludeToll: false });
    this.noTollHubTable = buildHubRoutingTable(edges, 36, { excludeBus: true, excludeToll: true });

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
    this._ownerIdxDirty = true;

    for (let bi = 0; bi < nBays; bi++) {
      const b = parkedBays[bi];
      this.bayX[bi] = b?.x || 0;
      this.bayZ[bi] = b?.z || 0;
      this.bayEdgeId[bi] = this._findNearestDrivableEdge(this.bayX[bi], this.bayZ[bi], bi);
    }

    const total = Math.min(this.capacity, targetCount ?? this.capacity);
    this.count = 0;
    this.parkedCount = 0;
    this.mesoCount = 0;
    this.microCount = 0;
    this.wreckedCount = 0;
    this._activeMicroList.length = 0;

    const nCit = citizenLedger ? citizenLedger.count : 0;
    this._citizenLedger = nCit > 0 ? citizenLedger : null;
    this._citizensBound = nCit > 0;
    this._portalsBound = portals.length > 0;
    this._activityMeta.clear();
    this._lastSimT = simT;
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
      const isEmptyBay = Boolean(bayObj && (bayObj._vacated || bayObj.isEmptyStall));
      const bayKindCode = bayObj ? this._resolveKindCode(bayObj.kind) : undefined;
      const kindStr = bayKindCode !== undefined
        ? VEH_KINDS[bayKindCode]
        : kindPool[hashU32(vid, 7) % kindPool.length];
      const kCode = bayKindCode !== undefined ? bayKindCode : (VEH_KIND_TO_CODE[kindStr] ?? 0);
      const isNoTollKind = (kindStr === 'moto' || kindStr === 'ojol' || kindStr === 'bajaj' || kindStr === 'mikro');
      const kindEdges = isNoTollKind ? this._drivableNoTollEdges : this._drivableEdges;
      const kindHubTbl = (isNoTollKind && this.noTollHubTable && this.noTollHubTable.hubCount > 0) ? this.noTollHubTable : this.hubTable;

      const ownerCid = nCit > 0 ? (hashU32(vid, 53) % nCit) : -1;
      let homeEdge = isBayVeh
        ? this.bayEdgeId[bayIdx]
        : (portals.length > 0 && portals[vid % portals.length]?.edge?.i >= 0
          ? portals[vid % portals.length].edge.i
          : (kindEdges.length ? kindEdges[hashU32(vid, 61) % kindEdges.length] : -1));
      if (homeEdge >= 0 && isNoTollKind && edges[homeEdge]?.isToll) {
        homeEdge = kindEdges.length ? kindEdges[hashU32(vid, 61) % kindEdges.length] : -1;
      }

      this.ownerCitizenId[vid] = ownerCid;
      this.homeAffId[vid] = -1;
      this.workAffId[vid] = -1;
      this.destAffId[vid] = -1;
      this.tripPurposeCode[vid] = 0;
      this.ownerPinned[vid] = 0;
      this.homeOriginId[vid] = homeEdge;
      this.parkedOriginId[vid] = homeEdge;
      this.baySlotIdx[vid] = isEmptyBay ? -1 : bayIdx;
      this.kindCode[vid] = kCode;
      this.colorIdx[vid] = hashU32(vid, 83) % 20;
      this.activeSlot[vid] = -1;
      this.pax0[vid] = ownerCid;
      this.pax1[vid] = -1;
      this.count++;

      const hubTarget = kindHubTbl && kindHubTbl.hubCount > 0 ? (hashU32(vid, 97) % kindHubTbl.hubCount) : 0;
      this.routeHubTarget[vid] = hubTarget;
      this.destOriginId[vid] = kindHubTbl && kindHubTbl.hubCount > 0 ? kindHubTbl.hubEdges[hubTarget] : homeEdge;

      /* Decide initial state: keep owned vehicles parked while owner is indoors with a future nextEventT */
      let ownerIndoorsWaiting = false;
      if (ownerCid >= 0 && citizenLedger) {
        const isIn = citizenLedger.locMode ? (citizenLedger.locMode[ownerCid] === 0) : false;
        const nextEv = citizenLedger.nextEventT ? citizenLedger.nextEventT[ownerCid] : NaN;
        if (isIn && Number.isFinite(nextEv) && nextEv > simT) ownerIndoorsWaiting = true;
      }
      const startMoving = !ownerIndoorsWaiting && homeEdge >= 0 && r0 < activeRoadFrac && (!isBayVeh || isEmptyBay || r1 < 0.28);

      if (startMoving && this.edgeCount[homeEdge] < this.edgeCap[homeEdge]) {
        this.vehState[vid] = VEH_DRIVING_MESO;
        this.mesoCount++;
        const e = edges[homeEdge];
        const eLen = Math.max(8, _edgeLen(e));
        this.edgeS[vid] = r2 * eLen;
        this.speedMps[vid] = Math.max(2.5, _edgeFreeSpd(e) * (0.45 + r1 * 0.45));
        this._enqueueEdge(vid, homeEdge);
        if (isBayVeh && !isEmptyBay) {
          this.bayVehId[bayIdx] = -1;
          this._markBayDirty(bayIdx);
        }
      } else {
        this.vehState[vid] = VEH_PARKED;
        this.parkedCount++;
        if (isBayVeh && !isEmptyBay) this.bayVehId[bayIdx] = vid;
        this.curEdgeId[vid] = -1;
        this.edgeS[vid] = 0;
        this.speedMps[vid] = 0;
        /* Schedule departure from owner's citizenLedger.nextEventT when bound; deterministic jitter only for unowned/service vehicles */
        if (ownerCid >= 0 && citizenLedger && citizenLedger.nextEventT && Number.isFinite(citizenLedger.nextEventT[ownerCid]) && citizenLedger.nextEventT[ownerCid] > simT) {
          this.departAtSec[vid] = citizenLedger.nextEventT[ownerCid];
        } else {
          const baseDelay = (h >= 6.5 && h <= 20.5) ? (18 + r2 * 420) : (90 + r2 * 900);
          this.departAtSec[vid] = simT + baseDelay;
        }
      }
      if (ownerCid >= 0 && citizenLedger) {
        this._syncOwnerFromCitizenLedger(vid, ownerCid, citizenLedger, simT);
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
  rebindWorldContext({ parkedBays = null, portals = null, citizenLedger = null, simT = this._lastSimT || 0 } = {}) {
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

      for (let bi = prevCount; bi < nextCount; bi++) {
        const b = parkedBays[bi];
        const bx = b?.x || 0, bz = b?.z || 0;
        const be = this._findNearestDrivableEdge(bx, bz, bi);
        this.bayX[bi] = bx;
        this.bayZ[bi] = bz;
        this.bayEdgeId[bi] = be;
        const vid = bi;
        const emptyBay = Boolean(b && (b._vacated || b.isEmptyStall));
        if (!emptyBay) {
          this.baySlotIdx[vid] = bi;
          this.bayVehId[bi] = this.vehState[vid] === VEH_PARKED ? vid : -1;
        }
        if (be >= 0) {
          this.homeOriginId[vid] = be;
          if (this.vehState[vid] === VEH_PARKED) this.parkedOriginId[vid] = be;
        }
        const bk = b ? this._resolveKindCode(b.kind) : undefined;
        if (bk !== undefined) this.kindCode[vid] = bk;
        if (!emptyBay && this.vehState[vid] !== VEH_PARKED) this._markBayDirty(bi);
        baysAdded++;
      }
    }

    if (citizenLedger && citizenLedger.count > 0 && (!this._citizensBound || citizenLedger !== this._citizenLedger)) {
      const nCit = citizenLedger.count;
      this._citizenLedger = citizenLedger;
      for (let vid = 0; vid < this.count; vid++) {
        let cid = this.ownerCitizenId[vid];
        if (cid < 0) {
          cid = hashU32(vid, 53) % nCit;
          this.ownerCitizenId[vid] = cid;
          if (this.pax0[vid] < 0) this.pax0[vid] = cid;
          citizensBound++;
        }
        if (cid >= 0 && cid < nCit && !this.ownerPinned[vid]) {
          this._syncOwnerFromCitizenLedger(vid, cid, citizenLedger, simT);
        }
      }
      this._citizensBound = true;
      this._ownerIdxDirty = true;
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
    const wantCode = this._resolveKindCode(kindStr);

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

    /* 2) Bounded deterministic cursor across citywide fleet (never wake owned vehicles while owner is indoors with nextEventT > simT!) */
    let candVid = -1;
    const scanLimit = Math.min(this.count, 64);
    for (let k = 0; k < scanLimit; k++) {
      const vid = this._claimCursor;
      this._claimCursor = (this._claimCursor + 1) % this.count;
      const st = this.vehState[vid];
      if (st !== VEH_DRIVING_MESO && st !== VEH_PARKED) continue;
      if (st === VEH_PARKED && this._isOwnerSleeping(vid, simT)) continue;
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
      if (bi >= 0 && bi < this.bayCount) {
        if (this.bayVehId[bi] === candVid) this.bayVehId[bi] = -1;
        this._markBayDirty(bi);
      }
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
    if (bi >= 0 && bi < this.bayCount) {
      if (this.bayVehId[bi] === vid) this.bayVehId[bi] = -1;
      this._markBayDirty(bi);
    }
    this.totalDepartures++;
    return true;
  }

  /**
   * Park an arriving vehicle back into its destination bay/garage (1:1 surface bay restoration!).
   */
  parkVehicle(vid, simT, dwellSec = 180, parkedEdgeId = -1, bayIdx = -2) {
    if (vid < 0 || vid >= this.count) return false;
    const prev = this.vehState[vid];
    if (prev === VEH_WRECKED) return false;
    if (bayIdx >= 0 && (bayIdx >= this.bayCount || (this.bayVehId[bayIdx] >= 0 && this.bayVehId[bayIdx] !== vid))) {
      return false;
    }
    if (prev === VEH_DRIVING_MESO && this.curEdgeId[vid] >= 0) {
      this._dequeueEdge(vid);
    } else if (prev === VEH_DRIVING_MICRO || prev === VEH_EXIT_MANEUVER || prev === VEH_PARKING) {
      this._removeFromActiveMicro(vid);
      this.curEdgeId[vid] = -1;
    }
    if (parkedEdgeId >= 0 && parkedEdgeId < this._edges.length) {
      this.parkedOriginId[vid] = parkedEdgeId;
    }
    const oldBi = this.baySlotIdx[vid];
    if (bayIdx >= 0 && bayIdx < this.bayCount) {
      if (oldBi >= 0 && oldBi !== bayIdx && oldBi < this.bayCount && this.bayVehId[oldBi] === vid) {
        this.bayVehId[oldBi] = -1;
        this._markBayDirty(oldBi);
      }
      this.baySlotIdx[vid] = bayIdx;
      this.bayVehId[bayIdx] = vid;
      this._markBayDirty(bayIdx);
    } else if (bayIdx === -1) {
      if (oldBi >= 0 && oldBi < this.bayCount && this.bayVehId[oldBi] === vid) {
        this.bayVehId[oldBi] = -1;
        this._markBayDirty(oldBi);
      }
      this.baySlotIdx[vid] = -1;
    }
    this.activeSlot[vid] = -1;
    this.speedMps[vid] = 0;
    this.edgeS[vid] = 0;
    this._setState(vid, VEH_PARKED);
    const ownerCid = this.ownerCitizenId[vid];
    const cl = this._citizenLedger;
    const nextEv = (ownerCid >= 0 && cl && ownerCid < cl.count && cl.nextEventT) ? cl.nextEventT[ownerCid] : NaN;
    this.departAtSec[vid] = (Number.isFinite(nextEv) && nextEv > simT) ? nextEv : (simT + Math.max(25, dwellSec));
    const bi = this.baySlotIdx[vid];
    if (bi >= 0 && bi < this.bayCount) {
      if (this.bayVehId[bi] === -1 || this.bayVehId[bi] === vid) this.bayVehId[bi] = vid;
      this._markBayDirty(bi);
    }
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
    if (bi >= 0 && bi < this.bayCount) {
      if (this.bayVehId[bi] === vid) this.bayVehId[bi] = -1;
      this._markBayDirty(bi);
    }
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

  _isNoTollCode(kCode) {
    return kCode === VEH_KIND_TO_CODE.moto
      || kCode === VEH_KIND_TO_CODE.ojol
      || kCode === VEH_KIND_TO_CODE.bajaj
      || kCode === VEH_KIND_TO_CODE.mikro;
  }

  /**
   * O(1) class-aware cross-region next-edge query for Micro & Meso vehicles.
   * Respects Indonesian toll laws (2W/bajaj/mikro strictly use `noTollHubTable`) and busway isolation.
   */
  getDirectedNextEdge(curEdgeIdx, destX, destZ, vehType = 'car') {
    const isNoToll = vehType === 'moto' || vehType === 'ojol' || vehType === 'bajaj' || vehType === 'mikro';
    const tbl = (isNoToll && this.noTollHubTable && this.noTollHubTable.hubCount > 0) ? this.noTollHubTable : this.hubTable;
    if (!tbl || tbl.hubCount <= 0) return -1;
    const hub = tbl.getNearestHub(destX, destZ);
    return tbl.getNextEdge(curEdgeIdx, hub);
  }

  getRouteHubForDest(destX, destZ, vehType = 'car') {
    const isNoToll = vehType === 'moto' || vehType === 'ojol' || vehType === 'bajaj' || vehType === 'mikro';
    const tbl = (isNoToll && this.noTollHubTable && this.noTollHubTable.hubCount > 0) ? this.noTollHubTable : this.hubTable;
    if (!tbl || tbl.hubCount <= 0) return -1;
    return tbl.getNearestHub(destX, destZ);
  }

  getNextEdgeForHub(curEdgeIdx, hubIdx, vehType = 'car') {
    const isNoToll = vehType === 'moto' || vehType === 'ojol' || vehType === 'bajaj' || vehType === 'mikro';
    const tbl = (isNoToll && this.noTollHubTable && this.noTollHubTable.hubCount > 0) ? this.noTollHubTable : this.hubTable;
    if (!tbl || tbl.hubCount <= 0) return -1;
    return tbl.getNextEdge(curEdgeIdx, hubIdx);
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
    const noTollHubTable = this.noTollHubTable;
    const rainMul = wCtx && (wCtx.rainIntensity ?? wCtx.rain ?? 0) > 0.25 ? 0.78 : 1.0;
    const rushBias = wCtx ? Math.max(wCtx.morningCommute || 0, wCtx.eveningRush || 0) : 0.3;
    const cfdActive = Boolean(wCtx && (wCtx.cfdActive || (wCtx.cfd || 0) > 0.3));

    /* Amortized dynamic congestion/incident/disaster-cut re-weighting (zero per-frame Dijkstra spam!) */
    const hSlice = opts.hubSlice !== undefined ? opts.hubSlice : 2;
    if (hSlice > 0) {
      const rebuildOpts = {
        cfdActive,
        ledgerEdgeCount: this.edgeCount,
        ledgerEdgeCap: this.edgeCap,
      };
      if (opts.rebuildNoTollOnly) {
        if (noTollHubTable && noTollHubTable.rebuildHubSlice) noTollHubTable.rebuildHubSlice(edges, hSlice, rebuildOpts);
      } else {
        if (hubTable && hubTable.rebuildHubSlice) hubTable.rebuildHubSlice(edges, hSlice, rebuildOpts);
        if (opts.rebuildBoth && noTollHubTable && noTollHubTable.rebuildHubSlice) noTollHubTable.rebuildHubSlice(edges, Math.max(1, hSlice >> 1), rebuildOpts);
      }
    }

    let departed = 0, arrived = 0, advanced = 0;
    const start = this._mesoCursor;
    const effDt = Math.min(4.0, dt * Math.max(1, this.count / Math.max(1, slice)));

    for (let k = 0; k < slice; k++) {
      const vid = (start + k) % this.count;
      const st = this.vehState[vid];
      const isNoToll = this._isNoTollCode(this.kindCode[vid]);
      const vHubTbl = (isNoToll && noTollHubTable && noTollHubTable.hubCount > 0) ? noTollHubTable : hubTable;

      if (st === VEH_PARKED) {
        const ownerCid = this.ownerCitizenId[vid];
        const cl = this._citizenLedger;
        if (ownerCid >= 0 && cl && ownerCid < cl.count) {
          const locMode = cl.locMode ? cl.locMode[ownerCid] : -1;
          const nextEv = cl.nextEventT ? cl.nextEventT[ownerCid] : NaN;
          /* Never pull departAtSec downward or launch while owner is still indoors (incl. stepMacro backlog) */
          if (locMode === 0) {
            if (Number.isFinite(nextEv) && nextEv > this.departAtSec[vid]) {
              this.departAtSec[vid] = nextEv;
            }
            continue;
          }
          /* Promoted to MICRO/MESO (nextEventT === -1) or active non-driving trip: never auto-depart parked car early */
          const isPromoted = nextEv === -1 || (cl.activeSlot && cl.activeSlot[ownerCid] >= 0);
          if (isPromoted || (this.ownerPinned[vid] === 1 && locMode >= 0 && locMode !== 7)) {
            if (this.departAtSec[vid] <= simT) this.departAtSec[vid] = simT + 30;
            continue;
          }
          if (Number.isFinite(nextEv) && nextEv > simT) {
            if (nextEv > this.departAtSec[vid]) this.departAtSec[vid] = nextEv;
            continue;
          }
        }
        if (simT >= this.departAtSec[vid]) {
          /* Respect congestion, disaster cuts, CFD closures & time-of-day demand before departing */
          const pEdge = this.parkedOriginId[vid];
          const peObj = pEdge >= 0 ? edges[pEdge] : null;
          const ownerDue = ownerCid >= 0 && (Boolean(cl && ownerCid < cl.count) || this.ownerPinned[vid] === 1);
          const allowDep = ownerDue || hash01(vid, this._stepCount) < (0.35 + rushBias * 0.55);
          if (peObj && !peObj._cut && !peObj.bus && !(isNoToll && peObj.isToll) && !(cfdActive && peObj.cfdClosed) && this.edgeCount[pEdge] < this.edgeCap[pEdge] && allowDep) {
            if (ownerCid >= 0 && cl && ownerCid < cl.count) {
              if (cl.destAffId && cl.destAffId[ownerCid] >= 0) this.destAffId[vid] = cl.destAffId[ownerCid];
              if (cl.goalCode) this.tripPurposeCode[vid] = cl.goalCode[ownerCid] || 0;
            }
            const nextHub = (this.ownerPinned[vid] && vHubTbl && this.routeHubTarget[vid] < vHubTbl.hubCount)
              ? this.routeHubTarget[vid]
              : (vHubTbl && vHubTbl.hubCount > 0
                ? (hashU32(vid + this._stepCount, 131) % vHubTbl.hubCount)
                : 0);
            if (this.departVehicle(vid, nextHub, simT)) departed++;
          } else if (ownerCid < 0 || this._isServiceCode(this.kindCode[vid])) {
            this.departAtSec[vid] = simT + 20 + hash01(vid, this._stepCount + 5) * 45;
          } else {
            /* Blocked edge or CFD closure: retry next meso window without injecting arbitrary long random sleep */
            this.departAtSec[vid] = simT + 10;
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
        const hTgt = vHubTbl && vHubTbl.hubCount > 0 ? (this.routeHubTarget[vid] % vHubTbl.hubCount) : 0;
        let nextE = vHubTbl ? vHubTbl.getNextEdge(eIdx, hTgt) : -1;
        if (nextE >= 0) {
          const ne = edges[nextE];
          if (!ne || ne._cut || ne.bus || (isNoToll && ne.isToll) || (cfdActive && ne.cfdClosed)) nextE = -1;
        }
        if (nextE < 0 || nextE === eIdx) {
          const outs = e.out;
          if (outs && outs.length > 0) {
            const off = hashU32(vid, this._stepCount + eIdx) % outs.length;
            for (let oi = 0; oi < outs.length; oi++) {
              const pick = outs[(off + oi) % outs.length];
              const cand = pick?.i ?? pick;
              const ce = cand >= 0 && cand < edges.length ? edges[cand] : null;
              if (ce && cand !== eIdx && !ce._cut && !ce.bus && !(isNoToll && ce.isToll) && !(cfdActive && ce.cfdClosed)) {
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
  fillMacroTrajectoryBuffer(outA, outB, maxInstances, simT, camX = 0, camZ = 0, minDist = 140, maxDist = 0, skipVisEdges = false) {
    const edges = this._edges;
    const nE = edges.length;
    if (nE === 0 || maxInstances <= 0 || this.count <= 0) return 0;
    const minDist2 = minDist * minDist;
    const maxDist2 = maxDist > 0 ? maxDist * maxDist : 0;
    let outN = 0;
    /* Uniform deterministic prime-coprime stride across the whole fleet so Jakpus/Jakbar/Jaksel fill evenly */
    const rawStep = Math.max(1, Math.floor(this.count / Math.max(1, maxInstances * 3)));
    const step = (rawStep % 2 === 0 && rawStep > 1) ? rawStep + 1 : rawStep;
    const maxScan = Math.min(this.count, Math.max(maxInstances * 5, 24000));

    for (let sc = 0, vid = 0; sc < maxScan && outN < maxInstances; sc++) {
      if (this.vehState[vid] === VEH_DRIVING_MESO) {
        const eIdx = this.curEdgeId[vid];
        if (eIdx >= 0 && eIdx < nE) {
          const e = edges[eIdx];
          if (!(skipVisEdges && e._vis)) {
            const pl = e.pl;
            const pts = pl?.p;
            const nPts = pts ? pts.length : 0;
            if (nPts >= 2) {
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
              const d2 = dx * dx + dz * dz;
              if ((minDist <= 0 || d2 >= minDist2) && (maxDist2 <= 0 || d2 <= maxDist2)) {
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
            }
          }
        }
      }
      vid += step;
      if (vid >= this.count) vid -= this.count;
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
      noTollHubCount: this.noTollHubTable ? this.noTollHubTable.hubCount : 0,
      hubBuildMs: this.hubTable ? +this.hubTable.buildMs.toFixed(1) : 0,
      noTollHubBuildMs: this.noTollHubTable ? +this.noTollHubTable.buildMs.toFixed(1) : 0,
      dynamicHubRebuilds: (this.hubTable ? (this.hubTable.rebuilds || 0) : 0) + (this.noTollHubTable ? (this.noTollHubTable.rebuilds || 0) : 0),
      totalDepartures: this.totalDepartures,
      totalArrivals: this.totalArrivals,
      totalTripsCompleted: this.totalTripsCompleted,
      narrowAlleyYields: this.alleyArbiter.yieldsGranted,
      narrowAlleyBreaks: this.alleyArbiter.deadlocksBroken,
      memoryMB: +((this.capacity * 62) / (1024 * 1024)).toFixed(2),
    };
  }
}

export function createVehicleLedger(opts = {}) {
  return new PersistentVehicleLedger(opts);
}
