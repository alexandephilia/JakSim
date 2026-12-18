/**
 * Persistent Citywide Vehicle Ledger, 64-Hub Congestion Router, Narrow-Alley
 * Arbiter & Nonholonomic Steering Primitives (JakSim).
 *
 * The ledger is the authoritative fleet census: every vehicle exists exactly
 * once as PARKED, DRIVING_MESO (citywide edge-progress simulation),
 * DRIVING_MICRO (materialized body owned by traffic.js) or WRECKED, so
 * `parked + meso + micro + wrecked === count` holds at every tick, camera
 * movement never creates/destroys vehicles, and surface parking bays are
 * bound 1:1 to the vehicle that occupies them (departure empties the bay,
 * return re-occupies it, dirty bays are emitted for PARK_MESH sync).
 *
 * Routing is a 64-hub reverse-Dijkstra table over the real directed edge
 * graph: `hubDist[hub][node]` = live travel time from node to hub. One hub
 * slice is rebuilt per meso tick with live congestion/incident/puddle costs,
 * so meso vehicles reroute around jams without a full table rebuild.
 *
 * Pure ES module (zero Three.js dependency, zero Math.random(), SoA typed
 * arrays, ~46 bytes/vehicle -> 180,000 desktop fleet in ~8.3 MB).
 */

export const VEH_PARKED        = 0;
export const VEH_DRIVING_MESO  = 1;
export const VEH_DRIVING_MICRO = 2;
export const VEH_WRECKED       = 3;
export const VEH_STATE_NAMES = Object.freeze(['PARKED', 'DRIVING_MESO', 'DRIVING_MICRO', 'WRECKED']);

export const VEH_TYPE_CAR       = 0;
export const VEH_TYPE_MOTO      = 1;
export const VEH_TYPE_TAXI      = 2;
export const VEH_TYPE_BOXVAN    = 3;
export const VEH_TYPE_TRUCK     = 4;
export const VEH_TYPE_CONTAINER = 5;
export const VEH_TYPE_BUS       = 6;
export const VEH_TYPE_COACH     = 7;
export const VEH_TYPE_BAJAJ     = 8;
export const VEH_TYPE_MIKRO     = 9;
export const VEH_TYPE_NAMES = Object.freeze([
  'car', 'moto', 'taxi', 'boxvan', 'truck', 'container', 'bus', 'coach', 'bajaj', 'mikro',
]);

export const DEFAULT_DESKTOP_VEHICLES = 180000;
export const DEFAULT_MOBILE_VEHICLES  = 50000;
export const MAX_HUBS = 64;

/* Why a micro vehicle is currently stopped (inspector vocabulary).
   Index 0 = moving; traffic.js bodies stamp these codes on `v.stopReason`. */
export const STOP_NONE        = 0;
export const STOP_SIGNAL      = 1;
export const STOP_QUEUE       = 2;
export const STOP_CONGESTION  = 3;
export const STOP_CROSSWALK   = 4;
export const STOP_ALLEY_YIELD = 5;
export const STOP_INCIDENT    = 6;
export const STOP_PARKING     = 7;
export const STOP_PARKED      = 8;
export const STOP_WRECKED     = 9;
export const STOP_REASON_NAMES = Object.freeze([
  'moving', 'signal', 'queue', 'congestion', 'crosswalk',
  'alley_yield', 'incident', 'parking', 'parked', 'wrecked',
]);

/* Deterministic driver personalities: desired-speed / accel / gap factors
   and how long a driver tolerates a queue before rerouting. */
export const DRIVER_DEFENSIVE        = 0;
export const DRIVER_COMMUTER         = 1;
export const DRIVER_NIMBLE_PRO       = 2;
export const DRIVER_HEAVY_DISCIPLINE = 3;
export const DRIVER_PROFILES = Object.freeze([
  Object.freeze({ name: 'DEFENSIVE',        speedK: 0.82, accelK: 0.75, brakeK: 1.15, gapK: 1.45, patienceSec: 75, laneChangeK: 0.45 }),
  Object.freeze({ name: 'COMMUTER',         speedK: 0.97, accelK: 1.00, brakeK: 1.00, gapK: 1.00, patienceSec: 45, laneChangeK: 0.80 }),
  Object.freeze({ name: 'NIMBLE_PRO',       speedK: 1.10, accelK: 1.30, brakeK: 1.10, gapK: 0.78, patienceSec: 25, laneChangeK: 1.35 }),
  Object.freeze({ name: 'HEAVY_DISCIPLINE', speedK: 0.88, accelK: 0.62, brakeK: 0.92, gapK: 1.60, patienceSec: 90, laneChangeK: 0.30 }),
]);

function _hash01(seed, salt) {
  let x = ((seed | 0) ^ Math.imul((salt | 0) + 0x9e3779b9, 0x85ebca6b)) >>> 0;
  x ^= x >>> 16;
  x = Math.imul(x, 0xc2b2ae35);
  x ^= x >>> 13;
  return (x >>> 0) / 4294967296;
}

function _clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

/* ------------------------------------------------------------------ *
 * Road-width feasibility. Jakarta gang rules: below 2.6 m only motor /
 * bajaj pass; cars need 2.6 m, mikro 3.8 m, boxvan 4.4 m, truck/bus
 * 6.0 m, container 7.2 m. Toll roads bar moto/bajaj/mikro outright;
 * busway is bus-only. `widthM` is physical asphalt width in metres.
 * ------------------------------------------------------------------ */
const _MIN_WIDTH_M = {
  car: 2.6, taxi: 2.6, moto: 1.2, bajaj: 1.8, mikro: 3.8,
  boxvan: 4.4, truck: 6.0, container: 7.2, bus: 6.0, coach: 6.0,
};

export function canVehicleUseRoad(type, widthM, isToll = false, isBusway = false) {
  const t = typeof type === 'number' ? VEH_TYPE_NAMES[type] : type;
  if (isBusway) return t === 'bus';
  if (isToll && (t === 'moto' || t === 'bajaj' || t === 'mikro')) return false;
  if (!Number.isFinite(widthM)) return true;
  return widthM >= (_MIN_WIDTH_M[t] ?? 2.6);
}

/* ------------------------------------------------------------------ *
 * NarrowAlleyArbiter: single-file token for two-way gang narrower than
 * 4.3 m. The first direction to enter owns the alley; opposing vehicles
 * must wait at the mouth until every holder releases. Same-direction
 * vehicles may follow in a platoon. Direction identity is geometric
 * (segment endpoints), so the two directed edges of one gang are
 * recognised as opposing without caller bookkeeping.
 * ------------------------------------------------------------------ */
export class NarrowAlleyArbiter {
  constructor(maxWidthM = 4.3) {
    this.maxWidthM = maxWidthM;
    this._locks = new Map(); // alleyKey -> { dirKey, holders:Set<vehId>, sinceT }
  }

  static edgeWidthM(edge) {
    if (!edge) return Infinity;
    if (Number.isFinite(edge.r?.w)) return edge.r.w;
    if (Number.isFinite(edge.w) && edge.w < 30) return edge.w;
    return Infinity;
  }

  static edgeOneWay(edge) {
    return !!(edge?.r?.o ?? edge?.oneway ?? false);
  }

  isNarrowAlley(edge) {
    return NarrowAlleyArbiter.edgeWidthM(edge) < this.maxWidthM
      && !NarrowAlleyArbiter.edgeOneWay(edge);
  }

  /* Undirected alley identity + directed travel identity from endpoints. */
  _keys(edge) {
    const p = edge?.pl?.p;
    let ax, az, bx, bz;
    if (p && p.length >= 2) {
      ax = p[0][0]; az = p[0][1];
      bx = p[p.length - 1][0]; bz = p[p.length - 1][1];
    } else if (Number.isFinite(edge?.x0)) {
      ax = edge.x0; az = edge.z0; bx = edge.x1; bz = edge.z1;
    } else {
      const id = edge?.i ?? edge?.id ?? 0;
      return { alley: `e${id}`, dir: `e${id}` };
    }
    const a = `${Math.round(ax * 2)},${Math.round(az * 2)}`;
    const b = `${Math.round(bx * 2)},${Math.round(bz * 2)}`;
    return { alley: a < b ? `${a}|${b}` : `${b}|${a}`, dir: `${a}>${b}` };
  }

  /**
   * Ask to enter `edge` as vehicle `vehId` at time `now`.
   * Returns true when entry is granted (non-alley edges always pass;
   * `isEmergency` vehicles preempt the token). A refused vehicle is NOT
   * queued inside the alley: it must wait at the mouth and re-ask.
   */
  requestEntry(edge, vehId, now = 0, isEmergency = false) {
    if (!this.isNarrowAlley(edge)) return true;
    const { alley, dir } = this._keys(edge);
    let lock = this._locks.get(alley);
    if (!lock) {
      lock = { dir, holders: new Set(), sinceT: now };
      this._locks.set(alley, lock);
    }
    if (lock.dir !== dir && lock.holders.size > 0 && !isEmergency) return false;
    if (lock.holders.size === 0) { lock.dir = dir; lock.sinceT = now; }
    lock.holders.add(vehId);
    return true;
  }

  release(edge, vehId, _now = 0) {
    if (!edge) return;
    const { alley } = this._keys(edge);
    const lock = this._locks.get(alley);
    if (!lock) return;
    lock.holders.delete(vehId);
    if (lock.holders.size === 0) this._locks.delete(alley);
  }

  isLocked(edge) {
    if (!edge) return false;
    const lock = this._locks.get(this._keys(edge).alley);
    return !!lock && lock.holders.size > 0;
  }

  get activeLocks() { return this._locks.size; }
}

/* ------------------------------------------------------------------ *
 * Steering primitives (zero-GC, caller-owned state/out arrays).
 * Heading convention matches the rest of JakSim: forward = (cos yaw,
 * -sin yaw) in XZ, yaw = atan2(-dz, dx).
 * ------------------------------------------------------------------ */

/**
 * C1 cubic Hermite turn connector: position + unit tangent at `u` in
 * [0,1] between pose A (x0,z0,tangent tx0,tz0) and pose B, with tangent
 * magnitude `tangentScale` (metres; use the chord length for junction
 * turns). Writes [x, z, tx, tz] into `out` and returns it.
 */
export function evalHermiteTurnInto(x0, z0, tx0, tz0, x1, z1, tx1, tz1, tangentScale, u, out) {
  const t = _clamp(u, 0, 1);
  const t2 = t * t, t3 = t2 * t;
  const h00 = 2 * t3 - 3 * t2 + 1;
  const h10 = t3 - 2 * t2 + t;
  const h01 = -2 * t3 + 3 * t2;
  const h11 = t3 - t2;
  const d00 = 6 * t2 - 6 * t;
  const d10 = 3 * t2 - 4 * t + 1;
  const d01 = -6 * t2 + 6 * t;
  const d11 = 3 * t2 - 2 * t;
  const scale = Number.isFinite(tangentScale) && tangentScale > 0
    ? tangentScale
    : Math.hypot(x1 - x0, z1 - z0) || 1;
  const l0 = Math.hypot(tx0, tz0) || 1;
  const l1 = Math.hypot(tx1, tz1) || 1;
  const m0x = (tx0 / l0) * scale, m0z = (tz0 / l0) * scale;
  const m1x = (tx1 / l1) * scale, m1z = (tz1 / l1) * scale;
  out[0] = h00 * x0 + h10 * m0x + h01 * x1 + h11 * m1x;
  out[1] = h00 * z0 + h10 * m0z + h01 * z1 + h11 * m1z;
  let dx = d00 * x0 + d10 * m0x + d01 * x1 + d11 * m1x;
  let dz = d00 * z0 + d10 * m0z + d01 * z1 + d11 * m1z;
  const dl = Math.hypot(dx, dz);
  if (dl > 1e-9) { dx /= dl; dz /= dl; } else { dx = tx1 / l1; dz = tz1 / l1; }
  out[2] = dx;
  out[3] = dz;
  return out;
}

/**
 * Stanley lateral controller: steer angle (rad, clamped to maxSteer)
 * that drives the front axle toward the path point (pathX,pathZ) with
 * path tangent (pathTx,pathTz). Cross-track error is signed so a
 * vehicle left of the path steers right and vice versa.
 */
export function solveStanleySteer(x, z, yaw, speed, pathX, pathZ, pathTx, pathTz, maxSteer = 0.52, gain = 1.6) {
  const fx = Math.cos(yaw), fz = -Math.sin(yaw);
  const tl = Math.hypot(pathTx, pathTz) || 1;
  const px = pathTx / tl, pz = pathTz / tl;
  /* Signed cross-track error: positive when vehicle is left of path dir.
     Left normal of path tangent in XZ is (pz, -px). */
  const ex = x - pathX, ez = z - pathZ;
  const cte = ex * pz - ez * px;
  const headingErr = Math.atan2(px * fz - pz * fx, px * fx + pz * fz);
  /* Yaw increases toward -Z, so a positive (left) error needs a steer
     that rotates the nose right: subtract the Stanley correction. */
  const steer = headingErr - Math.atan2(gain * cte, Math.max(0.5, Math.abs(speed)) + 1.0);
  return _clamp(steer, -Math.abs(maxSteer), Math.abs(maxSteer));
}

/**
 * Rear-axle kinematic bicycle step. `st` = {x,z,yaw,steer,wheelPhase}
 * mutated in place. A stationary vehicle never rotates or slides:
 * yaw rate is strictly proportional to speed (nonholonomic).
 */
export function stepKinematicBicycle(st, speed, steerCmd, dt, wheelbase = 2.68, maxSteer = 0.52, wheelRadius = 0.32) {
  const steer = _clamp(steerCmd || 0, -Math.abs(maxSteer), Math.abs(maxSteer));
  st.steer = steer;
  if (!dt || dt <= 0 || !speed) return st;
  const v = speed;
  const yawRate = (v / Math.max(0.5, wheelbase)) * Math.tan(steer);
  /* Midpoint heading integration keeps arcs accurate at coarse dt. */
  const midYaw = st.yaw + yawRate * dt * 0.5;
  st.x += Math.cos(midYaw) * v * dt;
  st.z += -Math.sin(midYaw) * v * dt;
  st.yaw += yawRate * dt;
  st.wheelPhase = (st.wheelPhase || 0) + (v * dt) / Math.max(0.05, wheelRadius);
  return st;
}

/* ------------------------------------------------------------------ *
 * Edge schema normalization. Real traffic.js edges carry geometry on
 * `e.pl` ({p, c, L}), road tags on `e.r` ({w: width m, o: oneway,
 * c: class}) and `e.w` is a SPAWN WEIGHT, never a width. Synthetic /
 * test edges may carry flat {x0,z0,x1,z1,L,spd,w,nLanes,main,out}.
 * ------------------------------------------------------------------ */
function _edgeLen(e) {
  if (Number.isFinite(e?.pl?.L)) return Math.max(0.1, e.pl.L);
  if (Number.isFinite(e?.L)) return Math.max(0.1, e.L);
  const p = e?.pl?.p;
  if (p && p.length >= 2) {
    let L = 0;
    for (let i = 1; i < p.length; i++) L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
    return Math.max(0.1, L);
  }
  if (Number.isFinite(e?.x0)) return Math.max(0.1, Math.hypot(e.x1 - e.x0, e.z1 - e.z0));
  return 1;
}

function _edgeWidth(e) {
  if (Number.isFinite(e?.r?.w)) return e.r.w;
  if (Number.isFinite(e?.w) && e.w < 30) return e.w;
  return 7.2;
}

function _edgeOneWay(e) { return !!(e?.r?.o ?? e?.oneway ?? false); }

function _edgeFreeSpd(e) {
  if (Number.isFinite(e?.spd)) return Math.max(1, e.spd);
  switch (e?.r?.c) {
    case 'motorway': case 'motorway_link': return 22;
    case 'trunk': case 'trunk_link': return 16;
    case 'primary': case 'primary_link': return 13;
    case 'secondary': case 'secondary_link': return 11;
    case 'tertiary': case 'tertiary_link': return 9;
    case 'busway': return 11;
    case 'residential': case 'unclassified': return 7;
    case 'service': case 'living_street': return 5;
    default: return 10;
  }
}

function _edgeIsMain(e) {
  if (e?.main !== undefined) return !!e.main;
  if (e?.isArtery || e?.isToll) return true;
  const c = e?.r?.c;
  return c === 'motorway' || c === 'trunk' || c === 'primary'
    || c === 'motorway_link' || c === 'trunk_link' || c === 'primary_link';
}

function _edgeLaneCount(e) {
  if (Number.isFinite(e?.nLanes)) return Math.max(1, e.nLanes | 0);
  if (Array.isArray(e?.lanes) && e.lanes.length) return e.lanes.length;
  const perDir = Math.max(1, Math.round(_edgeWidth(e) / (_edgeOneWay(e) ? 3.2 : 6.4)));
  return _edgeOneWay(e) ? perDir : perDir * 2;
}

function _edgeEndpoints(e, out) {
  const p = e?.pl?.p;
  if (p && p.length >= 2) {
    out[0] = p[0][0]; out[1] = p[0][1];
    out[2] = p[p.length - 1][0]; out[3] = p[p.length - 1][1];
  } else if (Number.isFinite(e?.x0)) {
    out[0] = e.x0; out[1] = e.z0; out[2] = e.x1; out[3] = e.z1;
  } else {
    out[0] = e?.midX || 0; out[1] = e?.midZ || 0;
    out[2] = out[0] + 1; out[3] = out[1];
  }
  return out;
}

/* Point + tangent at arc length s along an edge polyline (binary search
   over cumulative lengths), written into out[0..3] = x,z,tx,tz. */
function _edgePointAt(e, s, out) {
  const p = e?.pl?.p;
  const L = _edgeLen(e);
  const sc = _clamp(s, 0, L);
  if (p && p.length >= 2) {
    const c = e.pl.c;
    let i = 0;
    if (c && c.length === p.length) {
      let lo = 0, hi = p.length - 1;
      while (lo < hi) {
        const mid = (lo + hi + 1) >> 1;
        if (c[mid] <= sc) lo = mid; else hi = mid - 1;
      }
      i = Math.min(lo, p.length - 2);
      const segL = Math.max(1e-6, c[i + 1] - c[i]);
      const u = _clamp((sc - c[i]) / segL, 0, 1);
      const dx = p[i + 1][0] - p[i][0], dz = p[i + 1][1] - p[i][1];
      const dl = Math.hypot(dx, dz) || 1;
      out[0] = p[i][0] + dx * u;
      out[1] = p[i][1] + dz * u;
      out[2] = dx / dl;
      out[3] = dz / dl;
      return out;
    }
    /* No cumulative table: walk segments (short polylines in practice). */
    let acc = 0;
    for (i = 0; i < p.length - 1; i++) {
      const dx = p[i + 1][0] - p[i][0], dz = p[i + 1][1] - p[i][1];
      const dl = Math.hypot(dx, dz);
      if (acc + dl >= sc || i === p.length - 2) {
        const u = dl > 1e-6 ? _clamp((sc - acc) / dl, 0, 1) : 0;
        out[0] = p[i][0] + dx * u;
        out[1] = p[i][1] + dz * u;
        out[2] = dl > 1e-6 ? dx / dl : 1;
        out[3] = dl > 1e-6 ? dz / dl : 0;
        return out;
      }
      acc += dl;
    }
  }
  const ep = _edgeEndpoints(e, _epScratch);
  const dx = ep[2] - ep[0], dz = ep[3] - ep[1];
  const dl = Math.hypot(dx, dz) || 1;
  const u = L > 0 ? sc / L : 0;
  out[0] = ep[0] + dx * u;
  out[1] = ep[1] + dz * u;
  out[2] = dx / dl;
  out[3] = dz / dl;
  return out;
}
const _epScratch = [0, 0, 0, 0];
const _ptScratch = [0, 0, 0, 0];

/* ------------------------------------------------------------------ *
 * PersistentVehicleLedger
 * ------------------------------------------------------------------ */
export class PersistentVehicleLedger {
  constructor({ capacity = DEFAULT_DESKTOP_VEHICLES } = {}) {
    this.capacity = Math.max(16, capacity | 0);
    const n = this.capacity;
    this.count = 0;
    this.vehState = new Uint8Array(n);
    this.typeCode = new Uint8Array(n);
    this.driverProfile = new Uint8Array(n);
    this.stopReason = new Uint8Array(n).fill(STOP_PARKED);
    this.posX = new Float32Array(n);
    this.posY = new Float32Array(n).fill(0.14);
    this.posZ = new Float32Array(n);
    this.yaw = new Float32Array(n);
    this.speed = new Float32Array(n);
    this.edgeS = new Float32Array(n);
    this.tripLeftSec = new Float32Array(n);
    this.edgeId = new Int32Array(n).fill(-1);
    this.bayId = new Int32Array(n).fill(-1);
    this.ownerCid = new Int32Array(n).fill(-1);
    this.hubTarget = new Int16Array(n).fill(-1);

    this.parkedCount = 0;
    this.mesoCount = 0;
    this.microCount = 0;
    this.wreckedCount = 0;

    this.edges = [];
    this._edgeLenArr = new Float32Array(0);
    this._edgeCost = new Float32Array(0);   // live travel-time cost (sec)
    this._edgeBaseCost = new Float32Array(0);
    this._edgeVehCount = new Int32Array(0);
    this._edgeFromNode = new Int32Array(0);
    this._edgeToNode = new Int32Array(0);
    this._nodeX = new Float32Array(0);
    this._nodeZ = new Float32Array(0);
    this._nodeOut = [];                     // node -> edge indices
    this._revHead = new Int32Array(0);      // reverse CSR over edges
    this._revEdges = new Int32Array(0);
    this.hubCount = 0;
    this.hubNode = new Int32Array(0);
    this.hubX = new Float32Array(0);
    this.hubZ = new Float32Array(0);
    this._hubDist = new Float32Array(0);    // [hub * nodeCount + node] sec
    this._hubCursor = 0;
    this.dynamicHubRebuilds = 0;
    this.hubBuildMs = 0;

    this.bays = [];
    this.bayOccupied = new Uint8Array(0);
    this.bayVehicle = new Int32Array(0);
    this._bayEdgeId = new Int32Array(0);
    this._dirtyBays = [];
    this._bayDirty = new Uint8Array(0);

    this._departCursor = 0;
    this._lastStepT = 0;
    this._rainK = 1;
    this.citizenLedger = null;
    this.worldContext = null;
    this._seeded = false;
  }

  /* ---------------- seeding ---------------- */

  seedCitywide({ edges = [], parkedBays = [], targetCount = this.capacity, parkedFrac = 0.62, citizenLedger = null, worldContext = null } = {}) {
    const t0 = (typeof performance !== 'undefined' ? performance.now() : Date.now());
    this.edges = edges || [];
    this.citizenLedger = citizenLedger || this.citizenLedger;
    this.worldContext = worldContext || this.worldContext;
    this._buildGraph();
    this._buildHubs();
    this.hubBuildMs = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0;

    this._setBays(parkedBays || []);
    const target = Math.min(this.capacity, Math.max(0, targetCount | 0));
    this.count = target;
    this.parkedCount = 0; this.mesoCount = 0; this.microCount = 0; this.wreckedCount = 0;
    this._edgeVehCount.fill(0);

    const E = this.edges.length;
    for (let vid = 0; vid < target; vid++) {
      const h1 = _hash01(vid, 11), h2 = _hash01(vid, 23), h3 = _hash01(vid, 37);
      this.driverProfile[vid] = h3 < 0.22 ? DRIVER_DEFENSIVE
        : h3 < 0.78 ? DRIVER_COMMUTER
        : h3 < 0.93 ? DRIVER_NIMBLE_PRO : DRIVER_HEAVY_DISCIPLINE;
      this.ownerCid[vid] = -1;
      this.hubTarget[vid] = this.hubCount > 0 ? (vid % this.hubCount) : -1;
      this.speed[vid] = 0;

      if (vid < this.bays.length) {
        /* 1:1 surface bay vehicle: identity bound to its bay. */
        const bay = this.bays[vid];
        this.bayId[vid] = vid;
        this.bayOccupied[vid] = 1;
        this.bayVehicle[vid] = vid;
        this.typeCode[vid] = this._typeFromKind(bay.kind);
        this.vehState[vid] = VEH_PARKED;
        this.stopReason[vid] = STOP_PARKED;
        this.posX[vid] = bay.x; this.posZ[vid] = bay.z;
        this.posY[vid] = Number.isFinite(bay.y) ? bay.y : 0.14;
        this.yaw[vid] = bay.yaw || 0;
        this.edgeId[vid] = this._bayEdgeId[vid];
        this.edgeS[vid] = 0;
        this.tripLeftSec[vid] = 60 + h2 * 1200;
        this.parkedCount++;
        continue;
      }
      this.bayId[vid] = -1;
      this.typeCode[vid] = this._typeFromHash(h1);
      const edgeIdx = E > 0 ? this._pickSeedEdge(vid) : -1;
      this.edgeId[vid] = edgeIdx;
      if (edgeIdx < 0 || h2 < parkedFrac) {
        this.vehState[vid] = VEH_PARKED;
        this.stopReason[vid] = STOP_PARKED;
        this.tripLeftSec[vid] = 60 + h3 * 900;
        if (edgeIdx >= 0) {
          const e = this.edges[edgeIdx];
          const s = h1 * this._edgeLenArr[edgeIdx];
          _edgePointAt(e, s, _ptScratch);
          const off = _edgeWidth(e) * 0.5 + 2.2; // parked clear of the carriageway
          this.posX[vid] = _ptScratch[0] + _ptScratch[3] * off;
          this.posZ[vid] = _ptScratch[1] - _ptScratch[2] * off;
          this.posY[vid] = this._edgeElevAt(edgeIdx, s);
          this.yaw[vid] = Math.atan2(-_ptScratch[3], _ptScratch[2]);
          this.edgeS[vid] = s;
        } else {
          this.posX[vid] = (h1 - 0.5) * 4000;
          this.posZ[vid] = (h2 - 0.5) * 4000;
        }
        this.parkedCount++;
      } else {
        this.vehState[vid] = VEH_DRIVING_MESO;
        this.stopReason[vid] = STOP_NONE;
        this.tripLeftSec[vid] = 600 + h3 * 1800;
        const s = h1 * this._edgeLenArr[edgeIdx];
        this.edgeS[vid] = s;
        this.speed[vid] = _edgeFreeSpd(this.edges[edgeIdx]) * (0.35 + h2 * 0.4);
        this._edgeVehCount[edgeIdx]++;
        this._placeOnEdge(vid, edgeIdx, s);
        this.mesoCount++;
      }
    }
    if (this.citizenLedger) this._bindHouseholdOwners(this.citizenLedger);
    this._seeded = true;
    return {
      count: this.count,
      parkedCount: this.parkedCount,
      mesoCount: this.mesoCount,
      microCount: this.microCount,
      wreckedCount: this.wreckedCount,
      hubCount: this.hubCount,
      hubBuildMs: this.hubBuildMs,
      bayCount: this.bays.length,
    };
  }

  _typeFromKind(kind) {
    if (!kind) return VEH_TYPE_CAR;
    const k = String(kind);
    if (k.startsWith('moto')) return VEH_TYPE_MOTO;
    const idx = VEH_TYPE_NAMES.indexOf(k);
    return idx >= 0 ? idx : VEH_TYPE_CAR;
  }

  _typeFromHash(h) {
    /* Jakarta fleet mix: motorcycles dominate, then cars. */
    if (h < 0.52) return VEH_TYPE_MOTO;
    if (h < 0.82) return VEH_TYPE_CAR;
    if (h < 0.87) return VEH_TYPE_TAXI;
    if (h < 0.91) return VEH_TYPE_BAJAJ;
    if (h < 0.94) return VEH_TYPE_MIKRO;
    if (h < 0.97) return VEH_TYPE_BOXVAN;
    if (h < 0.99) return VEH_TYPE_TRUCK;
    return VEH_TYPE_BUS;
  }

  _pickSeedEdge(vid) {
    const E = this.edges.length;
    let best = (vid * 2654435761 >>> 0) % E;
    /* Bias meso/parked seeding toward main roads without a weighted table:
       try a few deterministic candidates, keep the first main-road hit. */
    for (let k = 0; k < 4; k++) {
      const cand = Math.floor(_hash01(vid, 101 + k) * E) % E;
      if (_edgeIsMain(this.edges[cand])) { best = cand; break; }
      if (k === 0) best = cand;
    }
    return best;
  }

  _setBays(parkedBays) {
    this.bays = parkedBays;
    const n = parkedBays.length;
    this.bayOccupied = new Uint8Array(n);
    this.bayVehicle = new Int32Array(n).fill(-1);
    this._bayEdgeId = new Int32Array(n).fill(-1);
    this._bayDirty = new Uint8Array(n);
    this._dirtyBays.length = 0;
    for (let i = 0; i < n; i++) {
      this._bayEdgeId[i] = this._nearestEdge(parkedBays[i].x, parkedBays[i].z);
    }
  }

  /* Nearest edge by midpoint spatial grid (built once per seed). */
  _nearestEdge(x, z) {
    const E = this.edges.length;
    if (E === 0 || !Number.isFinite(x)) return -1;
    if (!this._edgeGrid) {
      this._edgeGrid = new Map();
      const cell = 256;
      for (let i = 0; i < E; i++) {
        const e = this.edges[i];
        const mx = Number.isFinite(e.midX) ? e.midX : _edgeEndpoints(e, _epScratch)[0];
        const mz = Number.isFinite(e.midZ) ? e.midZ : _epScratch[1];
        const k = `${Math.floor(mx / cell)},${Math.floor(mz / cell)}`;
        let arr = this._edgeGrid.get(k);
        if (!arr) { arr = []; this._edgeGrid.set(k, arr); }
        arr.push(i);
      }
    }
    const cell = 256;
    const cx = Math.floor(x / cell), cz = Math.floor(z / cell);
    let best = -1, bestD2 = Infinity;
    for (let ring = 0; ring <= 3; ring++) {
      if (ring > 1 && best >= 0) break; // 3x3 cells always scanned for a true nearest
      for (let gx = cx - ring; gx <= cx + ring; gx++) {
        for (let gz = cz - ring; gz <= cz + ring; gz++) {
          if (ring > 0 && Math.abs(gx - cx) < ring && Math.abs(gz - cz) < ring) continue;
          const arr = this._edgeGrid.get(`${gx},${gz}`);
          if (!arr) continue;
          for (let j = 0; j < arr.length; j++) {
            const e = this.edges[arr[j]];
            const mx = Number.isFinite(e.midX) ? e.midX : 0;
            const mz = Number.isFinite(e.midZ) ? e.midZ : 0;
            const d2 = (mx - x) * (mx - x) + (mz - z) * (mz - z);
            if (d2 < bestD2) { bestD2 = d2; best = arr[j]; }
          }
        }
      }
    }
    if (best < 0) best = 0;
    return best;
  }

  _bindHouseholdOwners(citizenLedger) {
    const hh = citizenLedger.households;
    if (!hh || !hh.count) return;
    /* HH_HAS_CAR = 1<<1, HH_HAS_MOTO = 1<<2 in citizen-ledger.js. */
    let carCursor = 0, motoCursor = 0;
    for (let h = 0; h < hh.count; h++) {
      const flags = hh.flags ? hh.flags[h] : 0;
      if ((flags & 2) && hh.carVehId && hh.carVehId[h] < 0) {
        while (carCursor < this.count && this.typeCode[carCursor] !== VEH_TYPE_CAR) carCursor++;
        if (carCursor < this.count) { hh.carVehId[h] = carCursor; this.ownerCid[carCursor] = h; carCursor++; }
      }
      if ((flags & 4) && hh.motoVehId && hh.motoVehId[h] < 0) {
        while (motoCursor < this.count && this.typeCode[motoCursor] !== VEH_TYPE_MOTO) motoCursor++;
        if (motoCursor < this.count) { hh.motoVehId[h] = motoCursor; this.ownerCid[motoCursor] = h; motoCursor++; }
      }
    }
  }

  /**
   * Idempotent late binding (Stage-1 streamed bays / citizen owners arrive
   * after the ledger is created). Safe to call repeatedly: existing vehicle
   * identities and counts are preserved; only unbound bays/owners attach.
   */
  rebindWorldContext({ edges = null, parkedBays = null, citizenLedger = null, worldContext = null } = {}) {
    if (worldContext) this.worldContext = worldContext;
    if (citizenLedger && citizenLedger !== this.citizenLedger) {
      this.citizenLedger = citizenLedger;
      if (this._seeded) this._bindHouseholdOwners(citizenLedger);
    }
    if (!this._seeded && edges && edges.length) {
      this.seedCitywide({ edges, parkedBays: parkedBays || [], citizenLedger: this.citizenLedger, worldContext: this.worldContext });
      return this.getAudit();
    }
    if (parkedBays && parkedBays.length > this.bays.length) {
      const oldCount = this.bays.length;
      const merged = this.bays.concat(parkedBays.slice(oldCount));
      const prevOccupied = this.bayOccupied;
      const prevVehicle = this.bayVehicle;
      this._setBays(merged);
      this.bayOccupied.set(prevOccupied);
      this.bayVehicle.set(prevVehicle);
      /* Attach new bays to parked vehicles that have none yet. */
      let bayCursor = oldCount;
      for (let vid = 0; vid < this.count && bayCursor < merged.length; vid++) {
        if (this.vehState[vid] !== VEH_PARKED || this.bayId[vid] >= 0) continue;
        this.bayId[vid] = bayCursor;
        this.bayOccupied[bayCursor] = 1;
        this.bayVehicle[bayCursor] = vid;
        this._markBayDirty(bayCursor);
        bayCursor++;
      }
    }
    return this.getAudit();
  }

  /* ---------------- graph + hubs ---------------- */

  _buildGraph() {
    const E = this.edges.length;
    this._edgeGrid = null;
    this._edgeLenArr = new Float32Array(E);
    this._edgeCost = new Float32Array(E);
    this._edgeBaseCost = new Float32Array(E);
    this._edgeVehCount = new Int32Array(E);
    this._edgeFromNode = new Int32Array(E).fill(-1);
    this._edgeToNode = new Int32Array(E).fill(-1);
    const nodeIdByKey = new Map();
    const nodeX = [], nodeZ = [];
    const nodeOf = (x, z) => {
      const k = `${Math.round(x * 2)},${Math.round(z * 2)}`;
      let id = nodeIdByKey.get(k);
      if (id === undefined) {
        id = nodeX.length;
        nodeIdByKey.set(k, id);
        nodeX.push(x); nodeZ.push(z);
      }
      return id;
    };
    for (let i = 0; i < E; i++) {
      const e = this.edges[i];
      const L = _edgeLen(e);
      this._edgeLenArr[i] = L;
      const base = L / _edgeFreeSpd(e);
      this._edgeBaseCost[i] = base;
      this._edgeCost[i] = base;
      _edgeEndpoints(e, _epScratch);
      this._edgeFromNode[i] = nodeOf(_epScratch[0], _epScratch[1]);
      this._edgeToNode[i] = nodeOf(_epScratch[2], _epScratch[3]);
    }
    this._nodeX = Float32Array.from(nodeX);
    this._nodeZ = Float32Array.from(nodeZ);
    const N = nodeX.length;
    this._nodeOut = new Array(N);
    for (let i = 0; i < N; i++) this._nodeOut[i] = [];
    for (let i = 0; i < E; i++) {
      this._nodeOut[this._edgeFromNode[i]].push(i);
    }
    /* Reverse CSR: for node v, the edges that END at v (Dijkstra predecessors). */
    this._revHead = new Int32Array(N + 1);
    for (let i = 0; i < E; i++) this._revHead[this._edgeToNode[i] + 1]++;
    for (let i = 0; i < N; i++) this._revHead[i + 1] += this._revHead[i];
    this._revEdges = new Int32Array(E);
    const fill = Int32Array.from(this._revHead.subarray(0, N));
    for (let i = 0; i < E; i++) {
      const to = this._edgeToNode[i];
      this._revEdges[fill[to]++] = i;
    }
  }

  _buildHubs() {
    const N = this._nodeX.length;
    this.hubCount = 0;
    if (N === 0 || this.edges.length === 0) {
      this.hubNode = new Int32Array(0);
      this._hubDist = new Float32Array(0);
      return;
    }
    /* Score nodes by degree + main-road incidence; greedy max-separation pick. */
    const score = new Float32Array(N);
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (let i = 0; i < N; i++) {
      minX = Math.min(minX, this._nodeX[i]); maxX = Math.max(maxX, this._nodeX[i]);
      minZ = Math.min(minZ, this._nodeZ[i]); maxZ = Math.max(maxZ, this._nodeZ[i]);
    }
    for (let i = 0; i < this.edges.length; i++) {
      const w = _edgeIsMain(this.edges[i]) ? 3 : 1;
      score[this._edgeFromNode[i]] += w;
      score[this._edgeToNode[i]] += w;
    }
    const order = Array.from({ length: N }, (_, i) => i)
      .sort((a, b) => score[b] - score[a] || a - b);
    const diag = Math.hypot(maxX - minX, maxZ - minZ) || 1;
    const maxHubs = Math.min(MAX_HUBS, Math.max(1, Math.ceil(N / 6)));
    const picked = [];
    let sep = diag / 9;
    while (picked.length < maxHubs && sep > diag / 400) {
      for (const cand of order) {
        if (picked.length >= maxHubs) break;
        if (score[cand] <= 0) continue;
        let ok = true;
        for (const p of picked) {
          const dx = this._nodeX[cand] - this._nodeX[p];
          const dz = this._nodeZ[cand] - this._nodeZ[p];
          if (dx * dx + dz * dz < sep * sep) { ok = false; break; }
        }
        if (ok) picked.push(cand);
      }
      sep *= 0.55;
    }
    if (picked.length === 0) picked.push(order[0]);
    this.hubCount = picked.length;
    this.hubNode = Int32Array.from(picked);
    this.hubX = new Float32Array(this.hubCount);
    this.hubZ = new Float32Array(this.hubCount);
    for (let h = 0; h < this.hubCount; h++) {
      this.hubX[h] = this._nodeX[picked[h]];
      this.hubZ[h] = this._nodeZ[picked[h]];
    }
    this._hubDist = new Float32Array(this.hubCount * N);
    this._dijkstraDist = new Float32Array(N);
    this._heapNode = new Int32Array(Math.max(1024, N * 4));
    this._heapKey = new Float32Array(Math.max(1024, N * 4));
    for (let h = 0; h < this.hubCount; h++) this._rebuildHubSlice(h);
    this._hubCursor = 0;
  }

  /** Reverse Dijkstra from one hub over live edge costs. */
  _rebuildHubSlice(hub) {
    const N = this._nodeX.length;
    if (hub < 0 || hub >= this.hubCount || N === 0) return;
    const dist = this._dijkstraDist;
    dist.fill(Infinity);
    const heapNode = this._heapNode, heapKey = this._heapKey;
    let heapN = 0;
    const push = (node, key) => {
      let i = heapN++;
      heapNode[i] = node; heapKey[i] = key;
      while (i > 0) {
        const parent = (i - 1) >> 1;
        if (heapKey[parent] <= heapKey[i]) break;
        const tn = heapNode[parent]; heapNode[parent] = heapNode[i]; heapNode[i] = tn;
        const tk = heapKey[parent]; heapKey[parent] = heapKey[i]; heapKey[i] = tk;
        i = parent;
      }
    };
    const start = this.hubNode[hub];
    dist[start] = 0;
    push(start, 0);
    while (heapN > 0) {
      const node = heapNode[0], key = heapKey[0];
      heapN--;
      if (heapN > 0) {
        heapNode[0] = heapNode[heapN]; heapKey[0] = heapKey[heapN];
        let i = 0;
        for (;;) {
          const l = i * 2 + 1, r = l + 1;
          let m = i;
          if (l < heapN && heapKey[l] < heapKey[m]) m = l;
          if (r < heapN && heapKey[r] < heapKey[m]) m = r;
          if (m === i) break;
          const tn = heapNode[m]; heapNode[m] = heapNode[i]; heapNode[i] = tn;
          const tk = heapKey[m]; heapKey[m] = heapKey[i]; heapKey[i] = tk;
          i = m;
        }
      }
      if (key > dist[node]) continue;
      /* Predecessors: edges ending at `node` come from their from-node. */
      const begin = this._revHead[node], end = this._revHead[node + 1];
      for (let k = begin; k < end; k++) {
        const ei = this._revEdges[k];
        const from = this._edgeFromNode[ei];
        const nd = key + this._edgeCost[ei];
        if (nd < dist[from]) {
          dist[from] = nd;
          if (heapN < heapNode.length) push(from, nd);
        }
      }
    }
    this._hubDist.set(dist, hub * N);
  }

  /** Refresh live edge costs from congestion + incident/puddle penalties. */
  updateLiveCosts() {
    for (let i = 0; i < this.edges.length; i++) {
      const e = this.edges[i];
      if (e._cut || e.cfdClosed) { this._edgeCost[i] = 1e7; continue; }
      const lanes = _edgeLaneCount(e);
      const capacityVeh = Math.max(2, (this._edgeLenArr[i] / 14) * lanes);
      const density = this._edgeVehCount[i] / capacityVeh;
      let cost = this._edgeBaseCost[i] * (1 + 2.2 * density * density) / Math.max(0.35, this._rainK);
      if (e._visQW) cost += Math.min(60, e._visQW);
      if (e._incidentPenSec) cost += Math.min(180, e._incidentPenSec);
      if (e._puddlePenSec) cost += Math.min(60, e._puddlePenSec);
      this._edgeCost[i] = cost;
    }
  }

  nearestHub(x, z) {
    let best = -1, bestD2 = Infinity;
    for (let h = 0; h < this.hubCount; h++) {
      const dx = this.hubX[h] - x, dz = this.hubZ[h] - z;
      const d2 = dx * dx + dz * dz;
      if (d2 < bestD2) { bestD2 = d2; best = h; }
    }
    return best;
  }

  /** Live travel time (sec) from the end of `edgeId` to `hub`. */
  getTravelTime(edgeId, hub) {
    if (edgeId < 0 || hub < 0 || hub >= this.hubCount) return Infinity;
    const to = this._edgeToNode[edgeId];
    if (to < 0) return Infinity;
    return this._hubDist[hub * this._nodeX.length + to];
  }

  /**
   * Next edge to take after `edgeId` when heading for `hub`, honouring
   * vehicle-class road feasibility. Returns -1 at a dead end / arrival.
   */
  routeNextEdge(edgeId, hub, typeCode = VEH_TYPE_CAR) {
    if (edgeId < 0) return -1;
    const to = this._edgeToNode[edgeId];
    if (to < 0) return -1;
    if (hub >= 0 && hub < this.hubCount && this.hubNode[hub] === to) return -1; // arrived
    const typeName = VEH_TYPE_NAMES[typeCode] || 'car';
    const N = this._nodeX.length;
    let best = -1, bestCost = Infinity;
    const outs = this._nodeOut[to] || [];
    for (let k = 0; k < outs.length; k++) {
      const ei = outs[k];
      if (ei === edgeId) continue;
      const e = this.edges[ei];
      if (e._cut || e.cfdClosed) continue;
      if (!canVehicleUseRoad(typeName, _edgeWidth(e), !!e.isToll, !!e.bus)) continue;
      /* Avoid an immediate U-turn onto the reverse of the same road unless
         it is the only way out (dead-end gang). */
      const isUTurn = this._edgeToNode[ei] === this._edgeFromNode[edgeId]
        && this._edgeFromNode[ei] === to;
      let cost = this._edgeCost[ei];
      if (hub >= 0 && hub < this.hubCount) {
        const rest = this._hubDist[hub * N + this._edgeToNode[ei]];
        cost += Number.isFinite(rest) ? rest : 1e6;
      }
      if (isUTurn) cost += 900;
      if (cost < bestCost) { bestCost = cost; best = ei; }
    }
    return best;
  }

  /* ---------------- state transitions ---------------- */

  _markBayDirty(bayIdx) {
    if (bayIdx < 0 || bayIdx >= this.bays.length) return;
    if (!this._bayDirty[bayIdx]) {
      this._bayDirty[bayIdx] = 1;
      this._dirtyBays.push(bayIdx);
    }
  }

  /** Emit 1:1 surface-bay occupancy changes since the last call.
   *  Callback: (bayIndex, occupied, vehicleId). */
  consumeDirtyBays(cb) {
    const dirty = this._dirtyBays;
    for (let i = 0; i < dirty.length; i++) {
      const bi = dirty[i];
      this._bayDirty[bi] = 0;
      if (cb) cb(bi, this.bayOccupied[bi] === 1, this.bayVehicle[bi]);
    }
    dirty.length = 0;
  }

  _setState(vid, next) {
    const prev = this.vehState[vid];
    if (prev === next) return;
    if (prev === VEH_PARKED) this.parkedCount--;
    else if (prev === VEH_DRIVING_MESO) this.mesoCount--;
    else if (prev === VEH_DRIVING_MICRO) this.microCount--;
    else if (prev === VEH_WRECKED) this.wreckedCount--;
    if (next === VEH_PARKED) this.parkedCount++;
    else if (next === VEH_DRIVING_MESO) this.mesoCount++;
    else if (next === VEH_DRIVING_MICRO) this.microCount++;
    else if (next === VEH_WRECKED) this.wreckedCount++;
    this.vehState[vid] = next;
  }

  _leaveEdge(vid) {
    const ei = this.edgeId[vid];
    if (ei >= 0 && this.vehState[vid] === VEH_DRIVING_MESO && this._edgeVehCount[ei] > 0) {
      this._edgeVehCount[ei]--;
    }
  }

  _edgeElevAt(edgeIdx, s) {
    const e = this.edges[edgeIdx];
    if (!e) return 0.14;
    if (Number.isFinite(e.yA) && Number.isFinite(e.yB)) {
      const u = _clamp(s / Math.max(1, this._edgeLenArr[edgeIdx]), 0, 1);
      return e.yA + (e.yB - e.yA) * u + 0.02;
    }
    if (typeof e.yat === 'function') return e.yat(s);
    return 0.14;
  }

  _placeOnEdge(vid, edgeIdx, s) {
    const e = this.edges[edgeIdx];
    _edgePointAt(e, s, _ptScratch);
    /* Indonesian LHT: travel on the left half of the carriageway.
       Left normal of tangent (tx,tz) in XZ is (tz,-tx). */
    const off = _edgeWidth(e) * 0.25;
    this.posX[vid] = _ptScratch[0] + _ptScratch[3] * off;
    this.posZ[vid] = _ptScratch[1] - _ptScratch[2] * off;
    this.posY[vid] = this._edgeElevAt(edgeIdx, s);
    this.yaw[vid] = Math.atan2(-_ptScratch[3], _ptScratch[2]);
  }

  /**
   * Depart a parked vehicle into meso traffic toward `destHub`
   * (hub index; -1 keeps its current target). Its surface bay, if any,
   * is emptied 1:1 and emitted via consumeDirtyBays.
   */
  departVehicle(vid, destHub = -1, simT = 0) {
    if (vid < 0 || vid >= this.count || this.vehState[vid] !== VEH_PARKED) return false;
    const bayIdx = this.bayId[vid];
    let edgeIdx = bayIdx >= 0 ? this._bayEdgeId[bayIdx] : this.edgeId[vid];
    if (edgeIdx < 0 || edgeIdx >= this.edges.length) edgeIdx = this._nearestEdge(this.posX[vid], this.posZ[vid]);
    if (edgeIdx < 0) return false;
    if (bayIdx >= 0 && this.bayOccupied[bayIdx]) {
      this.bayOccupied[bayIdx] = 0;
      this._markBayDirty(bayIdx);
    }
    if (destHub >= 0 && destHub < this.hubCount) this.hubTarget[vid] = destHub;
    else if (this.hubTarget[vid] < 0 && this.hubCount > 0) {
      this.hubTarget[vid] = Math.floor(_hash01(vid, 71 + (simT | 0)) * this.hubCount) % this.hubCount;
    }
    this.edgeId[vid] = edgeIdx;
    this.edgeS[vid] = Math.min(this._edgeLenArr[edgeIdx] * 0.5, 6);
    this.speed[vid] = 2.5;
    this.stopReason[vid] = STOP_NONE;
    this.tripLeftSec[vid] = 300 + _hash01(vid, 83 + (simT | 0)) * 1500;
    this._setState(vid, VEH_DRIVING_MESO);
    this._edgeVehCount[edgeIdx]++;
    this._placeOnEdge(vid, edgeIdx, this.edgeS[vid]);
    return true;
  }

  /**
   * Park a driving vehicle. A bay-bound vehicle returns to its own bay
   * (re-occupying it 1:1); others park where they are, clear of traffic.
   */
  parkVehicle(vid, simT = 0, holdSec = 900) {
    if (vid < 0 || vid >= this.count) return false;
    const st = this.vehState[vid];
    if (st === VEH_PARKED || st === VEH_WRECKED) return false;
    this._leaveEdge(vid);
    this._setState(vid, VEH_PARKED);
    this.speed[vid] = 0;
    this.stopReason[vid] = STOP_PARKED;
    this.tripLeftSec[vid] = Math.max(30, holdSec || 900);
    const bayIdx = this.bayId[vid];
    if (bayIdx >= 0 && bayIdx < this.bays.length) {
      const bay = this.bays[bayIdx];
      this.posX[vid] = bay.x; this.posZ[vid] = bay.z;
      this.posY[vid] = Number.isFinite(bay.y) ? bay.y : 0.14;
      this.yaw[vid] = bay.yaw || 0;
      this.edgeId[vid] = this._bayEdgeId[bayIdx];
      this.edgeS[vid] = 0;
      if (!this.bayOccupied[bayIdx]) {
        this.bayOccupied[bayIdx] = 1;
        this.bayVehicle[bayIdx] = vid;
        this._markBayDirty(bayIdx);
      }
    }
    return true;
  }

  /** Materialize a meso/parked vehicle as a micro body (traffic.js). */
  claimVehicleForMicro(vid) {
    if (vid < 0 || vid >= this.count) return false;
    const st = this.vehState[vid];
    if (st === VEH_DRIVING_MICRO || st === VEH_WRECKED) return false;
    if (st === VEH_PARKED) {
      const bayIdx = this.bayId[vid];
      if (bayIdx >= 0 && this.bayOccupied[bayIdx]) {
        this.bayOccupied[bayIdx] = 0;
        this._markBayDirty(bayIdx);
      }
    } else {
      this._leaveEdge(vid);
    }
    this._setState(vid, VEH_DRIVING_MICRO);
    this.stopReason[vid] = STOP_NONE;
    return true;
  }

  /** Hand a micro body back to meso edge-progress simulation. */
  releaseMicroToMeso(vid, edgeId = -1, edgeS = 0) {
    if (vid < 0 || vid >= this.count || this.vehState[vid] !== VEH_DRIVING_MICRO) return false;
    const ei = edgeId >= 0 ? edgeId : this.edgeId[vid];
    if (ei < 0 || ei >= this.edges.length) return this.parkVehicle(vid);
    this.edgeId[vid] = ei;
    this.edgeS[vid] = _clamp(edgeS, 0, this._edgeLenArr[ei]);
    this._setState(vid, VEH_DRIVING_MESO);
    this._edgeVehCount[ei]++;
    this._placeOnEdge(vid, ei, this.edgeS[vid]);
    return true;
  }

  wreckVehicle(vid) {
    if (vid < 0 || vid >= this.count || this.vehState[vid] === VEH_WRECKED) return false;
    this._leaveEdge(vid);
    this._setState(vid, VEH_WRECKED);
    this.speed[vid] = 0;
    this.stopReason[vid] = STOP_WRECKED;
    /* A wreck in its bay still occupies the bay; a wreck on the road
       keeps its position for the disaster layer to render. */
    return true;
  }

  repairVehicle(vid) {
    if (vid < 0 || vid >= this.count || this.vehState[vid] !== VEH_WRECKED) return false;
    this._setState(vid, VEH_PARKED);
    this.stopReason[vid] = STOP_PARKED;
    this.tripLeftSec[vid] = 600;
    const bayIdx = this.bayId[vid];
    if (bayIdx >= 0 && bayIdx < this.bays.length && !this.bayOccupied[bayIdx]) {
      this.bayOccupied[bayIdx] = 1;
      this.bayVehicle[bayIdx] = vid;
      this._markBayDirty(bayIdx);
    }
    return true;
  }

  /* ---------------- meso simulation ---------------- */

  /**
   * Advance citywide meso traffic by `dt` seconds. Parked vehicles depart
   * at a demand rate driven by the world-context commute curves; meso
   * vehicles progress along edges, reroute at junctions via the hub table,
   * and park when their trip ends or they reach their hub. Counts are
   * conserved exactly: vehicles only change state, never appear/vanish.
   */
  stepMeso(simT, dt, ctx = {}) {
    if (!this._seeded || dt <= 0) return;
    const stepDt = Math.min(dt, 5);
    this._lastStepT = simT;
    const rain = ctx.rain ?? this.worldContext?.rain ?? 0;
    this._rainK = 1 - _clamp(rain, 0, 1) * 0.35;

    this.updateLiveCosts();
    if (this.hubCount > 0) {
      this._rebuildHubSlice(this._hubCursor);
      this._hubCursor = (this._hubCursor + 1) % this.hubCount;
      this.dynamicHubRebuilds++;
    }

    const hour = ctx.hour ?? this.worldContext?.hour ?? 9;
    const commute = Math.max(
      ctx.morningCommute ?? this.worldContext?.morningCommute ?? 0,
      ctx.eveningRush ?? this.worldContext?.eveningRush ?? 0,
      ctx.rush ?? this.worldContext?.rush ?? 0,
    );
    const activityK = _clamp(0.22 + commute * 1.15 + (hour >= 9 && hour <= 17 ? 0.25 : 0), 0.1, 1.6);

    /* Departures: rotating slice so a 180k fleet costs a bounded scan.
       Probability is scaled by slice coverage so the expected departure
       rate is independent of slice size. */
    const slice = Math.min(this.count, 8192);
    if (slice > 0 && this.edges.length > 0) {
      const coverK = this.count / slice;
      const departP = Math.min(1, (stepDt * coverK * activityK) / 1500);
      for (let k = 0; k < slice; k++) {
        const vid = this._departCursor;
        this._departCursor = (this._departCursor + 1) % this.count;
        if (this.vehState[vid] !== VEH_PARKED) continue;
        if (this.tripLeftSec[vid] > 0) {
          this.tripLeftSec[vid] -= stepDt * coverK;
          continue;
        }
        if (_hash01(vid, 131 + Math.floor(simT / 30)) < departP) {
          const destHub = this.hubCount > 0
            ? Math.floor(_hash01(vid, 137 + Math.floor(simT / 30)) * this.hubCount) % this.hubCount
            : -1;
          this.departVehicle(vid, destHub, simT);
        }
      }
    }

    /* Meso movement along edges. */
    for (let vid = 0; vid < this.count; vid++) {
      if (this.vehState[vid] !== VEH_DRIVING_MESO) continue;
      let ei = this.edgeId[vid];
      if (ei < 0 || ei >= this.edges.length) { this.parkVehicle(vid, simT); continue; }
      this.tripLeftSec[vid] -= stepDt;
      const e = this.edges[ei];
      const profile = DRIVER_PROFILES[this.driverProfile[vid]] || DRIVER_PROFILES[1];
      const lanes = _edgeLaneCount(e);
      const capacityVeh = Math.max(2, (this._edgeLenArr[ei] / 14) * lanes);
      const density = this._edgeVehCount[ei] / capacityVeh;
      const congestionK = 1 / (1 + 2.2 * density * density);
      const targetSpeed = _edgeFreeSpd(e) * profile.speedK * this._rainK * congestionK;
      const accel = 2.2 * profile.accelK;
      const brake = 3.4 * profile.brakeK;
      let v = this.speed[vid];
      v += _clamp(targetSpeed - v, -brake * stepDt, accel * stepDt);
      this.speed[vid] = Math.max(0, v);
      this.stopReason[vid] = v < 0.3 ? STOP_CONGESTION : STOP_NONE;
      let s = this.edgeS[vid] + v * stepDt;

      let guard = 0;
      while (s >= this._edgeLenArr[ei] && guard++ < 8) {
        const overflow = s - this._edgeLenArr[ei];
        const arrivedHub = this.hubTarget[vid] >= 0
          && this.hubNode[this.hubTarget[vid]] === this._edgeToNode[ei];
        if (arrivedHub || this.tripLeftSec[vid] <= 0) {
          this.parkVehicle(vid, simT, 600 + _hash01(vid, 149 + Math.floor(simT / 60)) * 2400);
          s = -1;
          break;
        }
        const next = this.routeNextEdge(ei, this.hubTarget[vid], this.typeCode[vid]);
        if (next < 0) {
          this.parkVehicle(vid, simT, 900);
          s = -1;
          break;
        }
        if (this._edgeVehCount[ei] > 0) this._edgeVehCount[ei]--;
        ei = next;
        this.edgeId[vid] = ei;
        this._edgeVehCount[ei]++;
        s = overflow;
      }
      if (s < 0) continue; // parked during this tick
      this.edgeS[vid] = Math.min(s, this._edgeLenArr[ei]);
      this._placeOnEdge(vid, ei, this.edgeS[vid]);
    }
  }

  /**
   * Fill a GPU macro-impostor buffer with meso/micro vehicle poses.
   * Stride 8 floats: [x, y, z, yaw, speed, typeCode, state, vid].
   * Positions extrapolate from the last meso tick so impostors move
   * smoothly between meso steps. Returns instances written.
   */
  fillMacroTrajectoryBuffer(out, maxCount, simT = this._lastStepT) {
    const stride = 8;
    const cap = Math.min(maxCount | 0, Math.floor(out.length / stride));
    const extrapolate = _clamp(simT - this._lastStepT, 0, 2);
    let written = 0;
    for (let vid = 0; vid < this.count && written < cap; vid++) {
      const st = this.vehState[vid];
      if (st !== VEH_DRIVING_MESO && st !== VEH_DRIVING_MICRO) continue;
      const o = written * stride;
      const ei = this.edgeId[vid];
      if (st === VEH_DRIVING_MESO && ei >= 0 && ei < this.edges.length && extrapolate > 0) {
        const s = Math.min(this._edgeLenArr[ei], this.edgeS[vid] + this.speed[vid] * extrapolate);
        _edgePointAt(this.edges[ei], s, _ptScratch);
        const off = _edgeWidth(this.edges[ei]) * 0.25;
        out[o] = _ptScratch[0] + _ptScratch[3] * off;
        out[o + 1] = this._edgeElevAt(ei, s);
        out[o + 2] = _ptScratch[1] - _ptScratch[2] * off;
        out[o + 3] = Math.atan2(-_ptScratch[3], _ptScratch[2]);
      } else {
        out[o] = this.posX[vid];
        out[o + 1] = this.posY[vid];
        out[o + 2] = this.posZ[vid];
        out[o + 3] = this.yaw[vid];
      }
      out[o + 4] = this.speed[vid];
      out[o + 5] = this.typeCode[vid];
      out[o + 6] = st;
      out[o + 7] = vid;
      written++;
    }
    return written;
  }

  getAudit() {
    let baysOccupied = 0;
    for (let i = 0; i < this.bayOccupied.length; i++) baysOccupied += this.bayOccupied[i];
    return {
      count: this.count,
      capacity: this.capacity,
      parkedCount: this.parkedCount,
      mesoCount: this.mesoCount,
      microCount: this.microCount,
      wreckedCount: this.wreckedCount,
      conservationDelta: this.count
        - (this.parkedCount + this.mesoCount + this.microCount + this.wreckedCount),
      hubCount: this.hubCount,
      hubBuildMs: this.hubBuildMs,
      dynamicHubRebuilds: this.dynamicHubRebuilds,
      bayCount: this.bays.length,
      baysOccupied,
      memoryMB: this.getMemoryBytes() / (1024 * 1024),
    };
  }

  getMemoryBytes() {
    let bytes = 0;
    const arrays = [
      this.vehState, this.typeCode, this.driverProfile, this.stopReason,
      this.posX, this.posY, this.posZ, this.yaw, this.speed, this.edgeS,
      this.tripLeftSec, this.edgeId, this.bayId, this.ownerCid, this.hubTarget,
      this._edgeLenArr, this._edgeCost, this._edgeBaseCost, this._edgeVehCount,
      this._edgeFromNode, this._edgeToNode, this._nodeX, this._nodeZ,
      this._revHead, this._revEdges, this.hubNode, this.hubX, this.hubZ,
      this._hubDist, this.bayOccupied, this.bayVehicle, this._bayEdgeId, this._bayDirty,
    ];
    for (const a of arrays) bytes += a.byteLength;
    return bytes;
  }
}

export function createVehicleLedger(opts = {}) {
  return new PersistentVehicleLedger(opts);
}
