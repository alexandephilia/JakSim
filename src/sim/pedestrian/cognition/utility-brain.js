/**
 * Citizen Brain 2.0: 24h Jakarta Diurnal Routine Matrix (Pause-Safe Steady State),
 * Needs-Based Utility AI, Pace Traits, Crosswalk Yellow-Light Sprint,
 * Rain Shelter Seeking & Buddy Pair Coordination (`src/sim/pedestrian/cognition/utility-brain.js`).
 *
 * Pure ES Module — Zero Three.js, zero hot-loop heap allocations, deterministic.
 */
import { clamp } from '../../unified-agent-kernel.js';
import { ST_CROSS_ROAD, ST_INDOOR, ST_SEATED } from '../contracts/states.js';

function _uHash(seed, salt) {
  let x = ((seed >>> 0) ^ Math.imul(salt >>> 0, 0x9e3779b9)) >>> 0;
  x = (x ^ (x >>> 13)) >>> 0;
  x = Math.imul(x, 0x27d4eb2d) >>> 0;
  x = (x ^ (x >>> 15)) >>> 0;
  return (x & 0xFFFF) / 65536.0;
}

/**
 * Initialize persistent pace personality (`stroller | normal | brisk | hurried`),
 * sidewalk multi-lane bias, and dynamic physiological needs.
 */
export function assignCitizenPaceAndNeeds(h, role, seedU32) {
  const u0 = _uHash(seedU32, 11);
  const u1 = _uHash(seedU32, 23);
  const u2 = _uHash(seedU32, 37);
  const u3 = _uHash(seedU32, 53);

  let paceTrait = 'normal';
  let baseSpd = 1.16 + u0 * 0.22;

  if (role === 'jogger') {
    paceTrait = 'hurried';
    baseSpd = 2.15 + u0 * 0.34;
  } else if (role === 'elder') {
    paceTrait = 'stroller';
    baseSpd = 0.84 + u0 * 0.14;
  } else if (role === 'child') {
    paceTrait = u0 < 0.45 ? 'brisk' : 'normal';
    baseSpd = 1.15 + u0 * 0.28;
  } else if (role === 'ojol' || role === 'courier') {
    paceTrait = u0 < 0.32 ? 'hurried' : 'brisk';
    baseSpd = paceTrait === 'hurried' ? (1.88 + u1 * 0.28) : (1.44 + u1 * 0.22);
  } else if (role === 'traveler') {
    paceTrait = u0 < 0.28 ? 'hurried' : (u0 < 0.65 ? 'brisk' : 'normal');
    baseSpd = paceTrait === 'hurried' ? (1.92 + u1 * 0.30) : (paceTrait === 'brisk' ? (1.42 + u1 * 0.20) : (1.12 + u1 * 0.18));
  } else {
    if (u0 < 0.22) { paceTrait = 'stroller'; baseSpd = 0.88 + u1 * 0.14; }
    else if (u0 < 0.68) { paceTrait = 'normal'; baseSpd = 1.14 + u1 * 0.22; }
    else if (u0 < 0.90) { paceTrait = 'brisk'; baseSpd = 1.46 + u1 * 0.22; }
    else { paceTrait = 'hurried'; baseSpd = 1.94 + u1 * 0.32; }
  }

  h.paceTrait = paceTrait;
  h.baseSpd = baseSpd;
  h.laneBias = (u3 - 0.5) * 1.15; // Spreads sidewalk traffic across multiple parallel lanes
  h.hunger  = 0.18 + u1 * 0.56;
  h.fatigue = 0.10 + u2 * 0.48;
  h.urgency = paceTrait === 'hurried' ? (0.68 + u1 * 0.28) : (paceTrait === 'brisk' ? (0.42 + u1 * 0.26) : (0.12 + u2 * 0.34));
  h.buddyId = -1;
  h.hasteMode = 'none';
  h.disasterPose = 'none';
  h._eventAction = null;
  h._queueKey = null;
  h.turnLean = 0;
  h.yawRate = 0;
  h._lastStepDist = 0;
  h._lastStepDy = 0;
  return h;
}

/**
 * Evolve citizen needs smoothly with decoupled simulation time (`safeDt`) and contextual ToD (`hour`).
 */
export function stepCitizenNeeds(h, dt, hour = 10.5) {
  if (!(dt > 0)) return;
  const isMealPeak = (hour >= 11.2 && hour <= 14.0) || (hour >= 17.8 && hour <= 20.5);
  const isRushPeak = (hour >= 6.8 && hour <= 9.6) || (hour >= 16.2 && hour <= 19.2);

  if (h.st === ST_INDOOR) {
    h.fatigue = Math.max(0.05, (h.fatigue || 0.3) - dt * 0.012);
    if (h.goalObj?.kind === 'dining') h.hunger = Math.max(0.05, (h.hunger || 0.4) - dt * 0.032);
    else h.hunger = Math.min(1.0, (h.hunger || 0.3) + dt * (isMealPeak ? 0.005 : 0.002));
  } else if (h.st === ST_SEATED) {
    h.fatigue = Math.max(0.04, (h.fatigue || 0.4) - dt * 0.024);
    h.hunger  = Math.min(1.0, (h.hunger || 0.3) + dt * (isMealPeak ? 0.004 : 0.0018));
  } else {
    const moveFactor = clamp((h.speed || 0) / 1.35, 0.2, 2.2);
    h.fatigue = Math.min(1.0, (h.fatigue || 0.2) + dt * 0.0038 * moveFactor);
    h.hunger  = Math.min(1.0, (h.hunger || 0.3) + dt * (isMealPeak ? 0.0065 : 0.0024));
  }
  const baseUrg = h.paceTrait === 'hurried' ? 0.78 : (h.paceTrait === 'brisk' ? 0.52 : (h.paceTrait === 'stroller' ? 0.16 : 0.34));
  const targetUrg = clamp(baseUrg + (isRushPeak ? 0.18 : 0), 0.08, 0.96);
  h.urgency = (h.urgency || baseUrg) + (targetUrg - (h.urgency || baseUrg)) * Math.min(1, dt * 0.35);
}

/**
 * Pause-safe indoor dwell duration: keeps balanced ingress/egress circulation when ToD is frozen
 * so streets never empty into buildings or saturate during long frozen-hour observation.
 */
export function computePauseSafeIndoorDuration(h, wCtx, rng) {
  const kind = h?.goalObj?.kind || 'office';
  const r = typeof rng === 'function' ? rng() : 0.5;
  if (wCtx?.todPaused) {
    return kind === 'dining' ? (12 + r * 18) : (14 + r * 24);
  }
  if (kind === 'dining') return 16 + r * 22;
  if (kind === 'mosque') return 20 + r * 24;
  return 18 + r * 44;
}

const _C_RAIN     = { key: 'rain_shelter',  score: 0 };
const _C_MOSQUE   = { key: 'mosque_prayer', score: 0 };
const _C_BORDER   = { key: 'border_exit',   score: 0 };
const _C_RAIL     = { key: 'rail_station',  score: 0 };
const _C_HALTE    = { key: 'halte_tj',      score: 0 };
const _C_DINING   = { key: 'dining',        score: 0 };
const _C_BUILDING = { key: 'building',      score: 0 };
const _C_PARKING  = { key: 'parking',       score: 0 };
const _C_SEAT     = { key: 'seat',          score: 0 };
const _C_LANDMARK = { key: 'landmark',      score: 0 };
const _CANDS = [
  _C_RAIN, _C_MOSQUE, _C_BORDER, _C_RAIL, _C_HALTE,
  _C_DINING, _C_BUILDING, _C_PARKING, _C_SEAT, _C_LANDMARK,
];

/**
 * Score & rank autonomous destination intents via the 24h Jakarta Diurnal Routine Matrix.
 * Accepts either a numeric `hour` (unit-test compat) or full authoritative `wCtx`.
 * Returns the shared zero-GC `_CANDS` array sorted descending by utility score.
 */
export function rankIntentUtilities(
  h, hourOrWCtx, localRain, nearBorderDist, hasRail, hasHalte, hasParking, hasSeats, queuePressure = 0
) {
  const isObj = hourOrWCtx && typeof hourOrWCtx === 'object';
  const hour = isObj ? (hourOrWCtx.hour ?? 10.5) : (Number.isFinite(hourOrWCtx) ? hourOrWCtx : 10.5);
  const morningK = isObj ? (hourOrWCtx.morningCommute ?? 0) : (hour >= 5.5 && hour < 10.5 ? 0.8 : 0);
  const lunchK   = isObj ? (hourOrWCtx.lunchK ?? 0)         : (hour >= 11.2 && hour <= 14.0 ? 0.8 : 0);
  const pulangK  = isObj ? (hourOrWCtx.pulangKerja ?? 0)    : (hour >= 16.0 && hour < 20.5 ? 0.8 : 0);
  const jumatK   = isObj ? Math.max(hourOrWCtx.jumatK ?? 0, hourOrWCtx.jumatWindow ?? 0) : 0;
  const cfdK     = isObj ? Math.max(hourOrWCtx.cfdActive ?? 0, hourOrWCtx.cfdK ?? 0) : 0;
  const nightK   = isObj ? (hourOrWCtx.nightLeisure ?? 0)   : ((hour >= 19.2 && hour < 23.2) ? 0.65 : 0);
  const todPaused = isObj ? Boolean(hourOrWCtx.todPaused) : false;

  const isMorning = hour >= 5.5 && hour < 10.5;
  const isMidday  = hour >= 10.5 && hour < 15.5;
  const isRushOut = hour >= 16.0 && hour < 20.5;
  const isNight   = hour >= 20.5 || hour < 5.5;
  const saltBase  = ((h.tripsDone || 0) * 131 + (h.id || 0) * 17) >>> 0;
  const jit = (k) => (_uHash(h.seed || 1, saltBase + k * 29) - 0.5) * 0.24;
  const qPen = clamp(queuePressure || 0, 0, 1) * 0.28;
  // Steady-state circulation balance when ToD is paused: alternates outdoor & indoor trips smoothly
  const pauseOutBoost = todPaused ? (((h.tripsDone || 0) & 1) === 0 ? 0.14 : -0.06) : 0;

  _C_RAIN.score = (localRain > 0.28 && (h.umb || 0) < 0.25) ? (1.42 + localRain * 0.35 + jit(0)) : -1;

  // Istiqlal Friday Prayer wave (Sholat Jumat 11:15-13:15) + daily Maghrib/Dzuhur pulse
  const dailyPrayerPulse = ((hour >= 11.9 && hour <= 12.6) || (hour >= 17.9 && hour <= 18.7)) ? 0.28 : 0;
  _C_MOSQUE.score = (jumatK > 0.20 || dailyPrayerPulse > 0)
    ? (jumatK * 1.18 + dailyPrayerPulse + (h.role === 'office' || h.role === 'resident' || h.role === 'elder' ? 0.16 : 0) + jit(9))
    : -1;

  _C_BORDER.score = (nearBorderDist > 18 && nearBorderDist < 620)
    ? ((isRushOut ? 0.54 + pulangK * 0.18 : isNight ? 0.62 : 0.30)
      + (h.crossRegionOrigin && h.tripsDone >= 1 ? 0.34 : 0)
      + (nearBorderDist < 190 ? 0.16 : 0) + pauseOutBoost + jit(1))
    : -1;

  _C_RAIL.score = hasRail
    ? ((h.role === 'traveler' ? 0.88 : (0.34 + Math.max(morningK, pulangK) * 0.32))
      + (h.commuteMode === 'rail' ? 0.16 : 0) + (h.urgency || 0.3) * 0.14 - qPen + jit(2))
    : -1;

  _C_HALTE.score = hasHalte
    ? ((0.28 + Math.max(morningK, pulangK) * 0.36 + (isMidday ? 0.12 : 0))
      + (h.commuteMode === 'transjakarta' ? 0.16 : 0)
      + (h.role === 'office' || h.role === 'student' ? 0.12 : 0) - qPen + jit(3))
    : -1;

  _C_DINING.score = (h.hunger || 0.3) * 0.80 + lunchK * 0.42 + nightK * 0.26
    + (h.role === 'ojol' || h.role === 'waiter' ? 0.16 : 0) + jit(4);

  _C_BUILDING.score = (isMorning ? 0.62 + morningK * 0.24 : (isNight ? 0.78 : 0.56))
    + (h.role === 'office' || h.role === 'executive' || h.role === 'student' ? 0.16 : 0)
    - (cfdK * 0.22) - pauseOutBoost + jit(5);

  _C_PARKING.score = hasParking
    ? ((0.40 + pulangK * 0.28)
      + (h.commuteMode === 'private_vehicle' ? 0.18 : 0)
      + (h.role === 'executive' || h.role === 'office' || h.role === 'resident' ? 0.12 : -0.10) + jit(6))
    : -1;

  _C_SEAT.score = hasSeats
    ? ((h.fatigue || 0.2) * 0.88 + cfdK * 0.22 + nightK * 0.16
      + (h.paceTrait === 'stroller' ? 0.24 : 0.04) - (localRain > 0.25 ? 0.90 : 0) + jit(7))
    : -1;

  _C_LANDMARK.score = 0.34 + cfdK * 0.52 + nightK * 0.22 + pauseOutBoost
    + (h.role === 'jogger' || h.role === 'traveler' || h.paceTrait === 'stroller' ? 0.26 : 0) + jit(8);

  _CANDS.sort((a, b) => b.score - a.score);
  return _CANDS;
}

/**
 * Evaluate physical target speed & urgency mode (`yellow_sprint`, `catch_transit`, `rain_dash`, `jog`, `buddy`).
 */
export function evaluateLocomotionTempo(h, {
  inDisaster = false,
  disasterSpeedCap = 0,
  localRain = 0,
  crosswalkUrgent = false,
  catchingTransit = false,
  buddyPed = null,
}, out) {
  let wantSpd = h.baseSpd || 1.25;
  let isJogging = false;
  let isSprinting = false;
  let hasteMode = 'none';

  if (inDisaster) {
    wantSpd = disasterSpeedCap > 0 ? disasterSpeedCap : 3.15;
    isSprinting = wantSpd >= 2.45;
    isJogging = !isSprinting && wantSpd >= 1.55;
    hasteMode = 'evacuate';
  } else if (h.st === ST_CROSS_ROAD) {
    if (crosswalkUrgent) {
      wantSpd = Math.max(2.68, Math.min(3.15, (h.baseSpd || 1.25) * 1.95));
      isSprinting = wantSpd >= 2.75;
      isJogging = !isSprinting;
      hasteMode = 'yellow_sprint';
    } else {
      wantSpd = Math.max(h.baseSpd || 1.25, 1.54);
      isJogging = wantSpd >= 1.95;
      hasteMode = 'crosswalk_brisk';
    }
  } else if (catchingTransit) {
    wantSpd = Math.max(2.18, Math.min(2.62, (h.baseSpd || 1.25) * 1.55));
    isJogging = true;
    hasteMode = 'catch_transit';
  } else if (localRain > 0.35 && (h.umb || 0) < 0.25) {
    wantSpd = Math.max(2.10, Math.min(2.55, (h.baseSpd || 1.25) * 1.48));
    isJogging = true;
    hasteMode = 'rain_dash';
  } else if (h.role === 'jogger' || (h.paceTrait === 'hurried' && (h.urgency || 0) > 0.78)) {
    wantSpd = Math.max(2.08, h.baseSpd || 2.15);
    isJogging = true;
    hasteMode = h.role === 'jogger' ? 'jogger' : 'hurried_commute';
  } else if (localRain > 0.16) {
    wantSpd = (h.baseSpd || 1.25) * 1.12;
  }

  // Buddy pair pace matching (keeps companions strolling side-by-side naturally)
  if (!isSprinting && !isJogging && buddyPed && buddyPed.active && buddyPed.st === h.st) {
    const bd = Math.hypot(buddyPed.x - h.x, buddyPed.z - h.z);
    if (bd > 1.4 && bd < 7.0) {
      const toBx = (buddyPed.x - h.x) / bd;
      const toBz = (buddyPed.z - h.z) / bd;
      const fwdDot = toBx * Math.cos(h.yaw) - toBz * Math.sin(h.yaw);
      if (fwdDot > 0.25) wantSpd *= 1.14;
      else if (fwdDot < -0.25) wantSpd *= 0.88;
    }
  }

  h.hasteMode = hasteMode;
  out.wantSpd = wantSpd;
  out.isJogging = isJogging;
  out.isSprinting = isSprinting;
  out.hasteMode = hasteMode;
  return out;
}
