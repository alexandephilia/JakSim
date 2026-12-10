/**
 * Unified Context-Aware Urban Agent Simulation & Fluid Motion Kernel (JakSim).
 *
 * Strictly separates four architectural layers with zero per-frame heap allocations:
 *   1. Behavior Intelligence : Shared WorldContext + Utility AI + Persistent Daily Routines
 *   2. Spatial Intelligence  : 3-Tier Simulation LOD + O(1) TypedArray Personal-Space Grid
 *   3. Kinematic Intelligence: Stride-Locked Gait, Critically-Damped Yaw, Bicycle/Suspension/Moto Filtering
 *   4. Animation & Interp    : Contiguous SoA TypedArray Render Interpolation Pools (60/120 Hz)
 *
 * Pure ES module (no Three.js import required) so deterministic Node tests verify every
 * invariant directly against the exact runtime math.
 */

export const TWO_PI = Math.PI * 2;
export const WALK_STRIDE_LEN_M = 0.68;
export const JOG_STRIDE_LEN_M = 0.96;

/* Persistent human archetypes (replaces artificial roleScale shrinking!) */
export const ARCH_COMMUTER = 0;
export const ARCH_OFFICE = 1;
export const ARCH_STUDENT = 2;
export const ARCH_SHOPPER = 3;
export const ARCH_RESIDENT = 4;
export const ARCH_JOGGER = 5;
export const ARCH_NIGHTLIFE = 6;
export const ARCH_VENDOR = 7;
export const ARCH_STAFF = 8;

/* 3-Tier Simulation LOD */
export const LOD_NEAR = 0; // < 180 m in frustum: full kinematics + local avoidance + 60/120Hz interp
export const LOD_MID = 1;  // 180..650 m in frustum: coarse 1D edge progression + 60/120Hz interp
export const LOD_FAR = 2;  // >= 650 m or offscreen: analytic macro progression, persistent state

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function smoothstep(x, e0, e1) {
  const t = clamp((x - e0) / (e1 - e0 || 1e-6), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Shortest signed angular difference from `fromYaw` to `toYaw` in [-PI, PI].
 */
export function wrapAngleDelta(fromYaw, toYaw) {
  let d = toYaw - fromYaw;
  d -= Math.round(d / TWO_PI) * TWO_PI;
  return d;
}

/**
 * Shortest-arc angle interpolation (2D SLERP equivalent for yaw angles).
 */
export function lerpAngle(a, b, alpha) {
  return a + wrapAngleDelta(a, b) * alpha;
}

/**
 * Critically-damped, rate-clamped angular tracking.
 * Mathematically prevents instantaneous rotation snapping at corners/waypoints.
 */
export function stepDampedYaw(curYaw, targetYaw, dt, rate = 6.5, maxYawRate = 5.4) {
  if (!Number.isFinite(curYaw)) return Number.isFinite(targetYaw) ? targetYaw : 0;
  if (!Number.isFinite(targetYaw) || dt <= 0) return curYaw;
  const dy = wrapAngleDelta(curYaw, targetYaw);
  const k = 1 - Math.exp(-Math.max(0.1, rate) * dt);
  const maxStep = Math.max(0.05, maxYawRate) * dt;
  const step = clamp(dy * k, -maxStep, maxStep);
  return curYaw + step;
}

/**
 * LAYER 1: SHARED WORLD CONTEXT (Time of day, weather, transit/event cadence).
 * Used identically across human Utility AI, transit flows, and traffic demand.
 */
export function evaluateWorldContext(hour, dayMode = 'work', rainGlobal = 0, jamK = 0, out = {}) {
  const h = ((hour % 24) + 24) % 24;
  const isFriday = dayMode === 'friday' || dayMode === 'jumat';
  const isCfdDay = dayMode === 'cfd';
  const morningCommute = smoothstep(h, 5.4, 6.6) * (1 - smoothstep(h, 9.2, 10.6));
  const schoolMorning = smoothstep(h, 5.8, 6.6) * (1 - smoothstep(h, 7.6, 8.6));
  const middayCommercial = smoothstep(h, 11.0, 11.9) * (1 - smoothstep(h, 13.8, 15.0));
  const eveningRush = smoothstep(h, 16.0, 17.1) * (1 - smoothstep(h, 19.3, 20.6));
  const nightLeisure = Math.max(
    smoothstep(h, 17.5, 19.0) * (1 - smoothstep(h, 22.8, 23.95)),
    (1 - smoothstep(h, 0.0, 1.4)) * 0.72,
  );
  const lateNight = Math.max(smoothstep(h, 22.8, 23.9), 1 - smoothstep(h, 4.3, 5.6));
  const gbkJogK = Math.max(
    smoothstep(h, 5.1, 6.0) * (1 - smoothstep(h, 8.7, 9.6)),
    smoothstep(h, 15.8, 16.6) * (1 - smoothstep(h, 19.1, 20.1)),
    isCfdDay ? smoothstep(h, 5.6, 6.3) * (1 - smoothstep(h, 9.6, 10.4)) : 0,
  );
  const jumatK = isFriday ? smoothstep(h, 11.1, 11.75) * (1 - smoothstep(h, 13.1, 13.8)) : 0;
  const cfdK = isCfdDay ? smoothstep(h, 5.8, 6.3) * (1 - smoothstep(h, 9.7, 10.3)) : 0;

  out.hour = h;
  out.dayMode = dayMode;
  out.rain = clamp(rainGlobal || 0, 0, 1);
  out.jamK = clamp(jamK || 0, 0, 1);
  out.morningCommute = morningCommute;
  out.schoolMorning = schoolMorning;
  out.middayCommercial = middayCommercial;
  out.eveningRush = eveningRush;
  out.rush = Math.max(morningCommute, eveningRush);
  out.nightLeisure = nightLeisure;
  out.lateNight = lateNight;
  out.gbkJogK = gbkJogK;
  out.jumatK = jumatK;
  out.cfdK = cfdK;
  return out;
}

/**
 * Deterministic persistent archetype assignment from existing role + id.
 */
export function assignAgentArchetype(role, id = 0) {
  if (role === 'petugas_tj' || role === 'ta_staff' || role === 'spbu_staff') return ARCH_STAFF;
  if (role === 'warung' || role === 'pkl') return ARCH_VENDOR;
  if (role === 'gbk_jog' || role === 'cfd') return ARCH_JOGGER;
  if (role === 'night_hangout') return ARCH_NIGHTLIFE;
  if (role === 'rush_commuter') return (id & 3) === 0 ? ARCH_OFFICE : ARCH_COMMUTER;
  if (role === 'jumat') return ARCH_COMMUTER;
  const m = Math.abs(id * 2654435761) % 100;
  if (m < 30) return ARCH_COMMUTER;
  if (m < 50) return ARCH_OFFICE;
  if (m < 62) return ARCH_STUDENT;
  if (m < 78) return ARCH_SHOPPER;
  if (m < 90) return ARCH_RESIDENT;
  return ARCH_NIGHTLIFE;
}

/**
 * Returns desired outdoor presence probability [0..1] for an agent's persistent archetype.
 * Used to drive REAL portal entry/exit rather than shrinking meshes via `roleScale`.
 */
export function computeArchetypeOutdoorActivity(archetype, role, wCtx) {
  if (role === 'petugas_tj' || archetype === ARCH_STAFF) return 1.0;
  if (role === 'jumat') return wCtx.jumatK;
  if (role === 'cfd') return wCtx.cfdK;
  if (role === 'gbk_jog') return wCtx.gbkJogK * (1 - wCtx.rain * 0.72);
  if (role === 'warung') return Math.max(wCtx.middayCommercial, wCtx.nightLeisure * 0.65);
  if (role === 'pkl') return Math.max(wCtx.nightLeisure, wCtx.eveningRush * 0.45);
  if (role === 'night_hangout' || archetype === ARCH_NIGHTLIFE) {
    return clamp(wCtx.nightLeisure * 0.95 + wCtx.middayCommercial * 0.22 + (1 - wCtx.lateNight) * 0.14, 0, 1);
  }
  if (archetype === ARCH_OFFICE) {
    return clamp(wCtx.morningCommute * 0.95 + wCtx.middayCommercial * 0.85 + wCtx.eveningRush * 0.98 + (1 - wCtx.lateNight) * 0.18, 0, 1);
  }
  if (archetype === ARCH_STUDENT) {
    return clamp(wCtx.schoolMorning * 0.95 + wCtx.middayCommercial * 0.68 + wCtx.eveningRush * 0.35, 0, 1);
  }
  if (archetype === ARCH_SHOPPER) {
    return clamp(wCtx.middayCommercial * 0.82 + wCtx.eveningRush * 0.76 + wCtx.nightLeisure * 0.78 + (1 - wCtx.lateNight) * 0.20, 0, 1);
  }
  if (archetype === ARCH_COMMUTER) {
    return clamp(wCtx.rush * 0.98 + wCtx.middayCommercial * 0.65 + (1 - wCtx.lateNight) * 0.30, 0, 1);
  }
  /* ARCH_RESIDENT / general */
  return clamp(0.88 - wCtx.lateNight * 0.68, 0.16, 1.0);
}

/**
 * Deterministic indoor/outdoor schedule check (zero scale shrinking!).
 * Returns true if this persistent agent is currently scheduled indoors (office/home/mall/station).
 */
export function isAgentScheduledIndoors(archetype, role, wCtx, agentHash01) {
  const act = computeArchetypeOutdoorActivity(archetype, role, wCtx);
  if (act >= 0.96) return false;
  if (act <= 0.03) return true;
  return agentHash01 > act;
}

/**
 * LAYER 1 UTILITY AI: Scores contextual next action for a sidewalk pedestrian.
 * Produces cause-and-effect Jakarta urban behavior across time of day & weather.
 */
export function chooseContextualPedAction({
  archetype,
  wCtx,
  localRain = 0,
  hasUmb = false,
  nearShelter = false,
  nearPortalKind = null,
  hasSeat = false,
  canHail = false,
  roll01 = 0.5,
}) {
  const wet = clamp(localRain, 0, 1);
  const rainExposure = wet > 0.18 ? (hasUmb ? wet * 0.35 : wet) : 0;

  let uWalk = 0.52 - rainExposure * 0.28;
  let uShelter = (nearShelter && !hasUmb && wet > 0.20) ? (1.15 + wet * 0.65) : 0;
  let uHail = canHail
    ? (0.14 + wCtx.rush * 0.26 + rainExposure * 0.55 + (archetype === ARCH_OFFICE || archetype === ARCH_SHOPPER ? 0.10 : 0))
    : 0;
  let uPortal = 0;
  if (nearPortalKind) {
    uPortal = 0.20 + rainExposure * 0.52;
    if (nearPortalKind === 'station' || nearPortalKind === 'halte') {
      uPortal += wCtx.rush * 0.38 + (archetype === ARCH_COMMUTER ? 0.18 : 0);
    } else if (nearPortalKind === 'mall' || nearPortalKind === 'market') {
      uPortal += wCtx.middayCommercial * 0.26 + wCtx.nightLeisure * 0.34 + (archetype === ARCH_SHOPPER || archetype === ARCH_NIGHTLIFE ? 0.18 : 0);
    } else if (nearPortalKind === 'office') {
      uPortal += wCtx.morningCommute * 0.42 + wCtx.middayCommercial * 0.14 + (archetype === ARCH_OFFICE ? 0.20 : 0);
    }
    if (wCtx.lateNight > 0.45) uPortal += 0.45;
  }
  let uSeat = (hasSeat && wet < 0.18)
    ? (0.16 + wCtx.middayCommercial * 0.18 + wCtx.nightLeisure * 0.14 - wCtx.rush * 0.10)
    : 0;
  let uPause = wet < 0.18 ? (0.12 + wCtx.nightLeisure * 0.10) : 0;

  /* Deterministic soft-priority selection: shelter > utility-weighted draw */
  if (uShelter > 0.95) return 'shelter';
  const sum = uWalk + uHail + uPortal + uSeat + uPause;
  if (sum <= 1e-6) return 'walk';
  let r = clamp(roll01, 0, 0.999999) * sum;
  if ((r -= uHail) < 0) return 'hail';
  if ((r -= uPortal) < 0) return 'portal';
  if ((r -= uSeat) < 0) return 'seat';
  if ((r -= uPause) < 0) return 'pause';
  return 'walk';
}

/**
 * LAYER 2: 3-TIER SIMULATION LOD CLASSIFIER
 */
export function classifySimLod(distSq, inFrustum) {
  if (!inFrustum) return LOD_FAR;
  if (distSq < 180 * 180) return LOD_NEAR;
  if (distSq < 650 * 650) return LOD_MID;
  return LOD_FAR;
}

/**
 * LAYER 2: O(1) ZERO-ALLOCATION PEDESTRIAN PERSONAL-SPACE SEPARATION GRID.
 * Prevents visible walkers from passing through each other like ghosts without O(N^2) loops.
 */
export class PedSeparationGrid {
  constructor(maxAgents = 2048, tableSize = 4096, cellSize = 2.5) {
    this.maxAgents = maxAgents;
    this.tableMask = tableSize - 1;
    this.cellSize = cellSize;
    this.invCell = 1 / cellSize;
    this.head = new Int32Array(tableSize);
    this.next = new Int32Array(maxAgents);
    this.px = new Float32Array(maxAgents);
    this.pz = new Float32Array(maxAgents);
    this.ids = new Int32Array(maxAgents);
    this.count = 0;
    this.head.fill(-1);
  }

  clear() {
    this.head.fill(-1);
    this.count = 0;
  }

  _hash(cx, cz) {
    return ((cx * 73856093) ^ (cz * 19349663)) & this.tableMask;
  }

  insert(id, x, z) {
    const slot = this.count;
    if (slot >= this.maxAgents) return;
    this.count = slot + 1;
    this.ids[slot] = id;
    this.px[slot] = x;
    this.pz[slot] = z;
    const h = this._hash(Math.floor(x * this.invCell), Math.floor(z * this.invCell));
    this.next[slot] = this.head[h];
    this.head[h] = slot;
  }

  /**
   * Computes bounded horizontal separation impulse `(out[0], out[1])` in meters/sec
   * for pedestrian `id` at `(x, z)` with personal radius `minSep` (default 0.72 m).
   */
  computePush(id, x, z, out, minSep = 0.72) {
    let fx = 0, fz = 0;
    const cx0 = Math.floor(x * this.invCell);
    const cz0 = Math.floor(z * this.invCell);
    const r2 = minSep * minSep;
    let neighbors = 0;
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        let slot = this.head[this._hash(cx0 + dx, cz0 + dz)];
        while (slot >= 0) {
          if (this.ids[slot] !== id) {
            const rx = x - this.px[slot];
            const rz = z - this.pz[slot];
            const d2 = rx * rx + rz * rz;
            if (d2 > 1e-5 && d2 < r2) {
              const d = Math.sqrt(d2);
              const push = (minSep - d) / minSep;
              fx += (rx / d) * push;
              fz += (rz / d) * push;
              if (++neighbors >= 6) break;
            }
          }
          slot = this.next[slot];
        }
        if (neighbors >= 6) break;
      }
      if (neighbors >= 6) break;
    }
    const mag = Math.hypot(fx, fz);
    if (mag > 1.0) {
      fx /= mag;
      fz /= mag;
    }
    out[0] = fx;
    out[1] = fz;
    return neighbors;
  }
}

/**
 * LAYER 3: STRIDE-LOCKED HUMAN KINEMATICS.
 * Updates smooth velocity, damped yaw, turning lean, and displacement-locked gait phase
 * so feet NEVER slide across the ground regardless of speed changes or rain jogging.
 */
export function stepHumanKinematics(kState, actualDisp, targetSpeed, targetYaw, dt, isJog = false) {
  const safeDt = Math.max(1e-4, Math.min(0.25, dt));
  const curV = Number.isFinite(kState.speed) ? kState.speed : 0;
  const accel = targetSpeed > curV ? 3.4 : 4.6;
  const nextV = curV + clamp(targetSpeed - curV, -accel * safeDt, accel * safeDt);
  kState.speed = Math.max(0, nextV);

  const prevYaw = Number.isFinite(kState.yaw) ? kState.yaw : targetYaw;
  const nextYaw = stepDampedYaw(prevYaw, targetYaw, safeDt, 7.2, 5.6);
  const yawRate = wrapAngleDelta(prevYaw, nextYaw) / safeDt;
  kState.yaw = nextYaw;

  /* Stride phase locked strictly to true physical displacement (1 step = PI rad = strideLen m) */
  const strideLen = isJog ? JOG_STRIDE_LEN_M : WALK_STRIDE_LEN_M;
  const ds = Math.max(0, Number.isFinite(actualDisp) ? actualDisp : 0);
  kState.stridePh = (Number.isFinite(kState.stridePh) ? kState.stridePh : 0) + (ds / strideLen) * Math.PI;

  /* Continuous normalized locomotion blend [0..1.35] for zero animation popping */
  const targetMv = clamp((ds / safeDt) / 1.28, 0, isJog ? 1.35 : 1.15);
  const prevMv = Number.isFinite(kState.mvSmooth) ? kState.mvSmooth : 0;
  kState.mvSmooth = prevMv + (targetMv - prevMv) * (1 - Math.exp(-10.0 * safeDt));

  /* Subtle torso banking / weight shift into corners */
  const targetLean = clamp(yawRate * kState.speed * 0.065, -0.22, 0.22);
  const prevLean = Number.isFinite(kState.lean) ? kState.lean : 0;
  kState.lean = prevLean + (targetLean - prevLean) * (1 - Math.exp(-8.0 * safeDt));

  return kState;
}

/**
 * LAYER 3: CONTEXTUAL MOTORCYCLE SUBLANE FILTERING EVALUATOR.
 * Replaces static spawn-time `v.split` flag with physical gap-aware lane filtering:
 *   - Engages filtering ONLY when slowed behind a wider vehicle (`gap < 15 m && leadV < 7.0 m/s`)
 *     and adjacent lateral space is physically clear of car/bus bodies.
 *   - Smoothly returns to natural lane position once free-flow resumes.
 */
export function evaluateMotoSublaneFilter({
  curLat,
  curSplit,
  curSide,
  speed,
  leadGap,
  leadV,
  leadIsMoto,
  canSplitRoad,
  laneIdx,
  numLanes,
  leftClear,
  rightClear,
  baseLaneLat,
  dt,
  out,
}) {
  let split = !!curSplit;
  let side = curSide >= 0 ? 1 : -1;
  const congested = !leadIsMoto && leadGap < 15.0 && leadV < 7.2;
  const freeFlow = leadGap > 24.0 && speed > 8.2;

  if (!canSplitRoad) {
    split = false;
  } else if (!split && congested) {
    const preferRight = laneIdx === 0 && numLanes >= 2;
    const preferLeft = laneIdx === numLanes - 1 && numLanes >= 2;
    if (preferRight && rightClear) { split = true; side = 1; }
    else if (preferLeft && leftClear) { split = true; side = -1; }
    else if (side > 0 && rightClear) { split = true; side = 1; }
    else if (side < 0 && leftClear) { split = true; side = -1; }
    else if (rightClear) { split = true; side = 1; }
    else if (leftClear) { split = true; side = -1; }
  } else if (split) {
    const blockedSide = side > 0 ? !rightClear : !leftClear;
    if (blockedSide && leadGap < 8.0) {
      if (side > 0 && leftClear) side = -1;
      else if (side < 0 && rightClear) side = 1;
      else split = false;
    } else if (freeFlow) {
      split = false;
    }
  }

  const targetLat = split ? side * 1.48 : clamp(baseLaneLat || 0, -0.35, 0.35);
  const safeDt = Math.max(1e-4, Math.min(0.25, dt));
  const maxLatSpeed = split ? 1.25 : 0.95;
  const nextLat = curLat + clamp((targetLat - curLat) * (1 - Math.exp(-3.4 * safeDt)), -maxLatSpeed * safeDt, maxLatSpeed * safeDt);
  const latVel = (nextLat - curLat) / safeDt;

  out.split = split;
  out.side = side;
  out.lat = nextLat;
  out.latVel = latVel;
  return out;
}

/**
 * LAYER 4: UNIFIED HUMAN RENDER INTERPOLATION POOL (Contiguous SoA TypedArrays).
 * Decouples 20 Hz fixed-timestep human sim from 60/120 Hz render interpolation!
 * Supports BOTH core PEDS and unified station/SPBU/halte agents in ONE single pool.
 */
export class HumanInterpPool {
  constructor(capacity = 4096) {
    this.cap = Math.max(16, capacity);
    this.count = 0;

    /* Previous tick snapshot */
    this.pX = new Float32Array(this.cap);
    this.pY = new Float32Array(this.cap);
    this.pZ = new Float32Array(this.cap);
    this.pYaw = new Float32Array(this.cap);
    this.pMv = new Float32Array(this.cap);
    this.pPh = new Float32Array(this.cap);
    this.pSit = new Float32Array(this.cap);
    this.pUmb = new Float32Array(this.cap);
    this.pLean = new Float32Array(this.cap);
    this.pScale = new Float32Array(this.cap);

    /* Current tick snapshot */
    this.cX = new Float32Array(this.cap);
    this.cY = new Float32Array(this.cap);
    this.cZ = new Float32Array(this.cap);
    this.cYaw = new Float32Array(this.cap);
    this.cMv = new Float32Array(this.cap);
    this.cPh = new Float32Array(this.cap);
    this.cSit = new Float32Array(this.cap);
    this.cUmb = new Float32Array(this.cap);
    this.cLean = new Float32Array(this.cap);
    this.cScale = new Float32Array(this.cap);

    /* Appearance & mode metadata */
    this.seed = new Float32Array(this.cap);
    this.actM = new Float32Array(this.cap);
    this.rainGear = new Float32Array(this.cap);
    this.colR = new Float32Array(this.cap);
    this.colG = new Float32Array(this.cap);
    this.colB = new Float32Array(this.cap);
    this.umbR = new Float32Array(this.cap);
    this.umbG = new Float32Array(this.cap);
    this.umbB = new Float32Array(this.cap);
  }

  reset() {
    this.count = 0;
  }

  push(
    px, py, pz, pyaw, pmv, pph, psit, pumb, plean, pscale,
    cx, cy, cz, cyaw, cmv, cph, csit, cumb, clean, cscale,
    seed, actM, rainGear, cr, cg, cb, ur = 0, ug = 0, ub = 0
  ) {
    const i = this.count;
    if (i >= this.cap) return -1;
    this.count = i + 1;
    this.pX[i] = px; this.pY[i] = py; this.pZ[i] = pz; this.pYaw[i] = pyaw;
    this.pMv[i] = pmv; this.pPh[i] = pph; this.pSit[i] = psit; this.pUmb[i] = pumb;
    this.pLean[i] = plean; this.pScale[i] = pscale;

    this.cX[i] = cx; this.cY[i] = cy; this.cZ[i] = cz; this.cYaw[i] = cyaw;
    this.cMv[i] = cmv; this.cPh[i] = cph; this.cSit[i] = csit; this.cUmb[i] = cumb;
    this.cLean[i] = clean; this.cScale[i] = cscale;

    this.seed[i] = seed; this.actM[i] = actM; this.rainGear[i] = rainGear;
    this.colR[i] = cr; this.colG[i] = cg; this.colB[i] = cb;
    this.umbR[i] = ur; this.umbG[i] = ug; this.umbB[i] = ub;
    return i;
  }

  sampleInto(i, alpha, out) {
    const a = clamp(alpha, 0, 1);
    const ia = 1 - a;
    out.x = this.pX[i] * ia + this.cX[i] * a;
    out.y = this.pY[i] * ia + this.cY[i] * a;
    out.z = this.pZ[i] * ia + this.cZ[i] * a;
    out.yaw = lerpAngle(this.pYaw[i], this.cYaw[i], a);
    out.mv = this.pMv[i] * ia + this.cMv[i] * a;
    out.ph = this.pPh[i] * ia + this.cPh[i] * a;
    out.sit = this.pSit[i] * ia + this.cSit[i] * a;
    out.umb = this.pUmb[i] * ia + this.cUmb[i] * a;
    out.lean = this.pLean[i] * ia + this.cLean[i] * a;
    out.scale = this.pScale[i] * ia + this.cScale[i] * a;
    out.seed = this.seed[i];
    out.actM = this.actM[i];
    out.rainGear = this.rainGear[i];
    return out;
  }
}

/**
 * LAYER 4: TRAFFIC RENDER INTERPOLATION POOL (Contiguous SoA TypedArrays).
 * Decouples 20-30 Hz fixed-timestep vehicle physics from 60/120 Hz render interpolation!
 * Stores front unit + optional articulated rear unit (TransJakarta busR / 40ft semiTrailer).
 */
export class TrafficInterpPool {
  constructor(capacity = 3200) {
    this.cap = Math.max(32, capacity);
    this.count = 0;

    /* Front vehicle prev -> curr */
    this.pX = new Float32Array(this.cap);
    this.pY = new Float32Array(this.cap);
    this.pZ = new Float32Array(this.cap);
    this.pYaw = new Float32Array(this.cap);
    this.pPit = new Float32Array(this.cap);
    this.pRol = new Float32Array(this.cap);
    this.pBrk = new Float32Array(this.cap);

    this.cX = new Float32Array(this.cap);
    this.cY = new Float32Array(this.cap);
    this.cZ = new Float32Array(this.cap);
    this.cYaw = new Float32Array(this.cap);
    this.cPit = new Float32Array(this.cap);
    this.cRol = new Float32Array(this.cap);
    this.cBrk = new Float32Array(this.cap);

    /* Articulated rear unit (busR / semiTrailer) prev -> curr */
    this.hasRear = new Uint8Array(this.cap); // 0=none, 1=busR+joint, 2=semiTrailer
    this.pRX = new Float32Array(this.cap);
    this.pRY = new Float32Array(this.cap);
    this.pRZ = new Float32Array(this.cap);
    this.pRYaw = new Float32Array(this.cap);
    this.cRX = new Float32Array(this.cap);
    this.cRY = new Float32Array(this.cap);
    this.cRZ = new Float32Array(this.cap);
    this.cRYaw = new Float32Array(this.cap);

    /* Rendering metadata (indices & packed flags — zero object refs inside hot loop!) */
    this.meshIdx = new Uint8Array(this.cap);
    this.vehTypeCode = new Uint8Array(this.cap); // 0=car,1=moto,2=bus,3=container,4=heavy,5=boxvan,6=bajaj
    this.colR = new Float32Array(this.cap);
    this.colG = new Float32Array(this.cap);
    this.colB = new Float32Array(this.cap);
    this.trColR = new Float32Array(this.cap);
    this.trColG = new Float32Array(this.cap);
    this.trColB = new Float32Array(this.cap);
    this.speed = new Float32Array(this.cap);
    this.roadSlope = new Float32Array(this.cap);
    this.headSlope = new Float32Array(this.cap);
    this.tailSlope = new Float32Array(this.cap);
    this.dwellGlow = new Float32Array(this.cap);
    this.busRow = new Int16Array(this.cap);
    this.contRow = new Int16Array(this.cap);
    this.fleetRow = new Int16Array(this.cap);
    this.flags = new Uint8Array(this.cap); // bit0=headBeam, bit1=spray, bit2=trail, bit3=tailBeam, bit4=highBeam, bit5=underpass
    this.hId = new Float32Array(this.cap);
    this.hMode = new Float32Array(this.cap);
    this.tMode = new Float32Array(this.cap);
    this.kelvin = new Float32Array(this.cap);
    this.emFlag = new Float32Array(this.cap);
    this.turnSig = new Float32Array(this.cap);
    this.headLen = new Float32Array(this.cap);
  }

  reset() {
    this.count = 0;
  }

  sampleFrontInto(i, alpha, out) {
    const a = clamp(alpha, 0, 1);
    const ia = 1 - a;
    out.x = this.pX[i] * ia + this.cX[i] * a;
    out.y = this.pY[i] * ia + this.cY[i] * a;
    out.z = this.pZ[i] * ia + this.cZ[i] * a;
    out.yaw = lerpAngle(this.pYaw[i], this.cYaw[i], a);
    out.pit = this.pPit[i] * ia + this.cPit[i] * a;
    out.rol = this.pRol[i] * ia + this.cRol[i] * a;
    out.brk = this.pBrk[i] * ia + this.cBrk[i] * a;
    return out;
  }

  sampleRearInto(i, alpha, out) {
    const a = clamp(alpha, 0, 1);
    const ia = 1 - a;
    out.x = this.pRX[i] * ia + this.cRX[i] * a;
    out.y = this.pRY[i] * ia + this.cRY[i] * a;
    out.z = this.pRZ[i] * ia + this.cRZ[i] * a;
    out.yaw = lerpAngle(this.pRYaw[i], this.cRYaw[i], a);
    return out;
  }
}
