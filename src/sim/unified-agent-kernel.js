/**
 * Unified Context-Aware Urban Mobility Intelligence & Fluid Motion Kernel (JakSim).
 *
 * Three tightly integrated foundations with zero per-frame heap allocations:
 *   1. Behavioral Intelligence : Shared WorldContext (24h/weekday/weekend/CFD/weather/disaster),
 *                                Destination-Driven Persistent Agents, Daily Routines, Utility AI,
 *                                Multimodal Trip Chains, and Origin-Destination (OD) Traffic Demand.
 *   2. Spatial Intelligence    : Layer-Aware 3D Navigation Graph (ground/halte/platform/JPO/tunnel),
 *                                Authoritative Surface Elevation, Explicit Portals (stairs/ramps/crosswalks),
 *                                Bounded TypedArray A* Pathfinding, 3-Tier LOD, O(1) Personal-Space Grid,
 *                                and Junction Box Reservation + Downstream Capacity + Safe Gap Acceptance.
 *   3. Kinematic Intelligence  : Curvature-Aware Continuous Trajectories, Wheelbase Bicycle Steering,
 *                                Jerk-Limited Longitudinal Acceleration (road & rail), 2nd-Order Suspension,
 *                                Motorcycle Centripetal Banking, Wheel Angular Integration,
 *                                Kinematic Articulated Hitch (bus/40ft semi), Stride-Locked Foot Grounding,
 *                                Continuous Animation Blending (walk/run/stop/turn/umbrella/hail/board/sit)
 *                                with Anticipation & Follow-Through, and 60/120Hz SoA Interpolation Pools.
 *
 * Pure ES module (no Three.js import required) so deterministic Node simulation tests execute
 * directly against the exact runtime math.
 */

export const TWO_PI = Math.PI * 2;
export const WALK_STRIDE_LEN_M = 0.68;
export const JOG_STRIDE_LEN_M = 0.96;

/* Persistent human archetypes (zero artificial scale shrinking!) */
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
export const LOD_MID = 1;  // 180..650 m in frustum: coarse progression + 60/120Hz interp
export const LOD_FAR = 2;  // >= 650 m or offscreen: analytic macro progression, persistent state

/* Navigation Surface Layers */
export const LAYER_UNDERPASS = -1;
export const LAYER_GROUND = 0;
export const LAYER_PLATFORM = 1; // Raised halte decks & ground rail platforms (1.0 - 1.5 m)
export const LAYER_ELEVATED = 2; // JPO skybridges, elevated KRL/MRT/LRT viaduct platforms (5.5 - 13 m)

/* Multimodal Trip Leg Kinds */
export const LEG_WALK = 0;
export const LEG_CROSSWALK = 1;
export const LEG_PORTAL_RAMP = 2;
export const LEG_WAIT_TRANSIT = 3;
export const LEG_RIDE_TJ = 4;
export const LEG_RIDE_RAIL = 5;
export const LEG_RIDE_HAIL = 6;
export const LEG_POI_ACTIVITY = 7;
export const LEG_BOARD_TJ = 8;
export const LEG_ALIGHT_TJ = 9;
export const LEG_BOARD_RAIL = 10;
export const LEG_ALIGHT_RAIL = 11;
export const LEG_HAIL_PICKUP = 12;
export const LEG_EVAC = 13;
export const LEG_SHELTER = 14;
export const LEG_NAMES = Object.freeze([
  'walk', 'crosswalk', 'portal_ramp', 'wait_transit', 'ride_tj', 'ride_rail', 'ride_hail', 'poi_activity',
  'board_tj', 'alight_tj', 'board_rail', 'alight_rail', 'hail_pickup', 'evac', 'shelter',
]);

/* Dynamic Navigation Graph Blocking Bitflags (Disasters, Roadwork, CFD) */
export const NAV_BLOCK_NONE         = 0;
export const NAV_BLOCK_CRATER       = 1 << 0;
export const NAV_BLOCK_RIFT         = 1 << 1;
export const NAV_BLOCK_FIRE         = 1 << 2;
export const NAV_BLOCK_COLLAPSE     = 1 << 3;
export const NAV_BLOCK_TREE         = 1 << 4;
export const NAV_BLOCK_WRECK        = 1 << 5;
export const NAV_BLOCK_FLOOD        = 1 << 6;
export const NAV_BLOCK_TOXIC        = 1 << 7;
export const NAV_BLOCK_CONSTRUCTION = 1 << 8;
export const NAV_BLOCK_CFD          = 1 << 9;
export const NAV_BLOCK_ALL          = 0xFFFF;

/* Vehicle Wheelbase & Kinematic Constants (meters, rad, m/s^2, m/s^3) */
export const VEH_KINEMATICS = {
  car:       { wheelbase: 2.68, maxSteer: 0.64, wheelR: 0.33, aLatMax: 2.8, jAccel: 2.8, jBrake: 4.5, hitchL: 0 },
  taxi:      { wheelbase: 2.65, maxSteer: 0.65, wheelR: 0.32, aLatMax: 2.9, jAccel: 3.0, jBrake: 4.8, hitchL: 0 },
  boxvan:    { wheelbase: 3.10, maxSteer: 0.58, wheelR: 0.36, aLatMax: 2.3, jAccel: 2.2, jBrake: 3.8, hitchL: 0 },
  truck:     { wheelbase: 4.60, maxSteer: 0.52, wheelR: 0.48, aLatMax: 1.8, jAccel: 1.6, jBrake: 3.2, hitchL: 0 },
  container: { wheelbase: 3.85, maxSteer: 0.50, wheelR: 0.52, aLatMax: 1.55, jAccel: 1.4, jBrake: 2.8, hitchL: 8.35 },
  moto:      { wheelbase: 1.32, maxSteer: 0.76, wheelR: 0.27, aLatMax: 3.6, jAccel: 4.2, jBrake: 6.2, hitchL: 0 },
  bus:       { wheelbase: 5.80, maxSteer: 0.50, wheelR: 0.50, aLatMax: 1.65, jAccel: 1.5, jBrake: 3.0, hitchL: 9.80 },
  coach:     { wheelbase: 6.00, maxSteer: 0.48, wheelR: 0.50, aLatMax: 1.75, jAccel: 1.6, jBrake: 3.1, hitchL: 0 },
  bajaj:     { wheelbase: 1.95, maxSteer: 0.74, wheelR: 0.22, aLatMax: 2.5, jAccel: 2.6, jBrake: 4.0, hitchL: 0 },
  mikro:     { wheelbase: 2.62, maxSteer: 0.64, wheelR: 0.31, aLatMax: 2.4, jAccel: 2.4, jBrake: 4.0, hitchL: 0 },
};

/* Deterministic Jakarta Driver Personality Profiles (zero-GC frozen constants) */
export const DRIVER_PROFILES = Object.freeze({
  DEFENSIVE: Object.freeze({
    id: 0, name: 'defensive', vMul: 0.90, headwayMul: 1.24, brakeMul: 0.88, laneAssert: 0.65, courtesy: 0.95, yellowRisk: 0.0,
  }),
  COMMUTER: Object.freeze({
    id: 1, name: 'commuter', vMul: 1.00, headwayMul: 1.00, brakeMul: 1.00, laneAssert: 1.00, courtesy: 0.72, yellowRisk: 0.15,
  }),
  NIMBLE_PRO: Object.freeze({
    id: 2, name: 'nimble_pro', vMul: 1.08, headwayMul: 0.86, brakeMul: 1.12, laneAssert: 1.25, courtesy: 0.58, yellowRisk: 0.25,
  }),
  HEAVY_DISCIPLINE: Object.freeze({
    id: 3, name: 'heavy_discipline', vMul: 0.84, headwayMul: 1.38, brakeMul: 0.78, laneAssert: 0.45, courtesy: 0.82, yellowRisk: 0.0,
  }),
});

export function getDriverProfile(uid, vehType = 'car') {
  if (vehType === 'bus' || vehType === 'transjakarta' || vehType === 'coach' || vehType === 'truck' || vehType === 'container' || vehType === 'boxvan' || vehType === 'box') {
    return DRIVER_PROFILES.HEAVY_DISCIPLINE;
  }
  if (vehType === 'ambulance' || vehType === 'patwal') {
    return DRIVER_PROFILES.NIMBLE_PRO;
  }
  let h = Math.imul((uid | 0) ^ 0x9e3779b9, 0x85ebca6b) >>> 0;
  h ^= h >>> 16;
  const roll = (h & 0xffff) / 65536;
  if (vehType === 'taxi' || vehType === 'ojol') {
    return roll < 0.65 ? DRIVER_PROFILES.NIMBLE_PRO : DRIVER_PROFILES.COMMUTER;
  }
  if (roll < 0.25) return DRIVER_PROFILES.DEFENSIVE;
  if (roll < 0.80) return DRIVER_PROFILES.COMMUTER;
  return DRIVER_PROFILES.NIMBLE_PRO;
}

/* Major Jakarta Origin-Destination Macro Zones (authoritative coordinates in JakSim XZ meters) */
export const OD_ZONES = [
  { id: 'cbd_thamrin',  x: -360,  z: 1120,  kind: 'cbd',        amIn: 1.8, pmOut: 1.9, mid: 1.3, night: 0.9 },
  { id: 'cbd_sudirman', x: -780,  z: 2300,  kind: 'cbd',        amIn: 2.0, pmOut: 2.1, mid: 1.2, night: 0.7 },
  { id: 'cbd_scbd',     x: -1820, z: 4460,  kind: 'cbd',        amIn: 2.1, pmOut: 2.2, mid: 1.4, night: 1.3 },
  { id: 'comm_ta',      x: -1450, z: 180,   kind: 'commercial', amIn: 1.4, pmOut: 1.4, mid: 1.8, night: 0.5 },
  { id: 'comm_grogol',  x: -4050, z: -760,  kind: 'commercial', amIn: 1.3, pmOut: 1.5, mid: 1.7, night: 1.4 },
  { id: 'comm_blokm',   x: -3150, z: 6550,  kind: 'commercial', amIn: 1.2, pmOut: 1.4, mid: 1.5, night: 1.8 },
  { id: 'civic_monas',  x: -20,   z: -900,  kind: 'civic',      amIn: 1.5, pmOut: 1.4, mid: 1.1, night: 0.6 },
  { id: 'res_west',     x: -3650, z: -1350, kind: 'residential',amIn: 0.4, pmOut: 0.5, mid: 0.7, night: 1.2 },
  { id: 'res_east',     x: 680,   z: 450,   kind: 'residential',amIn: 0.5, pmOut: 0.5, mid: 0.7, night: 0.9 },
  { id: 'res_south',    x: -2400, z: 5400,  kind: 'residential',amIn: 0.5, pmOut: 0.6, mid: 0.8, night: 1.3 },
];

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function smoothstep(x, e0, e1) {
  const t = clamp((x - e0) / (e1 - e0 || 1e-6), 0, 1);
  return t * t * (3 - 2 * t);
}

export function wrapAngleDelta(fromYaw, toYaw) {
  let d = toYaw - fromYaw;
  d -= Math.round(d / TWO_PI) * TWO_PI;
  return d;
}

export function lerpAngle(a, b, alpha) {
  return a + wrapAngleDelta(a, b) * alpha;
}

export function stepDampedYaw(curYaw, targetYaw, dt, rate = 6.5, maxYawRate = 5.4) {
  if (!Number.isFinite(curYaw)) return Number.isFinite(targetYaw) ? targetYaw : 0;
  if (!Number.isFinite(targetYaw) || !Number.isFinite(dt) || dt <= 0) return curYaw;
  const safeDt = Math.min(dt, 0.25);
  const dy = wrapAngleDelta(curYaw, targetYaw);
  if (Math.abs(dy) < 0.0015) return curYaw;
  const k = 1 - Math.exp(-Math.max(0.1, rate) * safeDt);
  const maxStep = Math.max(0.05, maxYawRate) * safeDt;
  const step = clamp(dy * k, -maxStep, maxStep);
  const next = curYaw + step;
  return Math.abs(next) > 100.0 ? (next - Math.round(next / TWO_PI) * TWO_PI) : next;
}

/* ============================================================================
   FOUNDATION 1: BEHAVIORAL INTELLIGENCE (WorldContext, Routines, Utility AI, OD)
   ============================================================================ */

/**
 * Shared WorldContext synchronized across pedestrians, transit schedules, and traffic OD demand.
 */
export function evaluateWorldContext(hour, dayMode = 'work', rainGlobal = 0, jamK = 0, out = {}, disasterK = 0) {
  const h = ((hour % 24) + 24) % 24;
  const isFriday = dayMode === 'friday' || dayMode === 'jumat';
  const isCfdDay = dayMode === 'cfd' || dayMode === 'weekend';
  const rain = clamp(rainGlobal || 0, 0, 1);
  const disaster = clamp(disasterK || (rain > 0.82 ? (rain - 0.82) / 0.18 : 0), 0, 1);

  const weekdayMul = isCfdDay ? 0.35 : 1.0;
  const morningCommute = smoothstep(h, 5.4, 6.6) * (1 - smoothstep(h, 9.2, 10.6)) * weekdayMul;
  const schoolMorning = smoothstep(h, 5.8, 6.6) * (1 - smoothstep(h, 7.6, 8.6)) * weekdayMul;
  const middayCommercial = smoothstep(h, 11.0, 11.9) * (1 - smoothstep(h, 13.8, 15.0)) * (isCfdDay ? 1.12 : 1.0);
  const eveningRush = smoothstep(h, 16.0, 17.1) * (1 - smoothstep(h, 19.3, 20.6)) * (isCfdDay ? 0.55 : (isFriday ? 1.08 : 1.0));
  const nightLeisure = Math.max(
    smoothstep(h, 17.5, 19.0) * (1 - smoothstep(h, 22.8, 23.95)),
    (1 - smoothstep(h, 0.0, 1.4)) * 0.72,
  ) * (isCfdDay ? 1.15 : 1.0) * (1 - disaster * 0.75);
  const lateNight = Math.max(smoothstep(h, 22.8, 23.9), 1 - smoothstep(h, 4.3, 5.6));
  const gbkJogK = Math.max(
    smoothstep(h, 5.1, 6.0) * (1 - smoothstep(h, 8.7, 9.6)),
    smoothstep(h, 15.8, 16.6) * (1 - smoothstep(h, 19.1, 20.1)),
    isCfdDay ? smoothstep(h, 5.6, 6.3) * (1 - smoothstep(h, 9.6, 10.4)) : 0,
  ) * (1 - rain * 0.78) * (1 - disaster);
  const jumatK = isFriday ? smoothstep(h, 11.1, 11.75) * (1 - smoothstep(h, 13.1, 13.8)) : 0;
  const cfdK = isCfdDay ? smoothstep(h, 5.8, 6.3) * (1 - smoothstep(h, 9.7, 10.3)) * (1 - disaster * 0.85) : 0;

  /* Transit service headway factor (higher frequency during peak rush, reduced late night) */
  const transitServiceK = clamp(0.32 + Math.max(morningCommute, eveningRush) * 0.68 + middayCommercial * 0.35 - lateNight * 0.22, 0.12, 1.0);

  out.hour = h;
  out.dayMode = dayMode;
  out.isWeekend = isCfdDay;
  out.isFriday = isFriday;
  out.rain = rain;
  out.disaster = disaster;
  out.jamK = clamp(jamK || 0, 0, 1);
  out.morningCommute = clamp(morningCommute, 0, 1);
  out.schoolMorning = clamp(schoolMorning, 0, 1);
  out.middayCommercial = clamp(middayCommercial, 0, 1);
  out.eveningRush = clamp(eveningRush, 0, 1);
  out.rush = clamp(Math.max(morningCommute, eveningRush), 0, 1);
  out.nightLeisure = clamp(nightLeisure, 0, 1);
  out.lateNight = clamp(lateNight, 0, 1);
  out.gbkJogK = clamp(gbkJogK, 0, 1);
  out.jumatK = clamp(jumatK, 0, 1);
  out.cfdK = clamp(cfdK, 0, 1);
  out.transitServiceK = transitServiceK;
  return out;
}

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

export function computeArchetypeOutdoorActivity(archetype, role, wCtx) {
  const disDamp = 1 - (wCtx.disaster || 0) * 0.72;
  if (role === 'petugas_tj' || archetype === ARCH_STAFF) return 1.0;
  if (role === 'jumat') return wCtx.jumatK * disDamp;
  if (role === 'cfd') return wCtx.cfdK * disDamp;
  if (role === 'gbk_jog') return wCtx.gbkJogK * (1 - wCtx.rain * 0.72) * disDamp;
  if (role === 'warung') return Math.max(wCtx.middayCommercial, wCtx.nightLeisure * 0.65) * disDamp;
  if (role === 'pkl') return Math.max(wCtx.nightLeisure, wCtx.eveningRush * 0.45) * disDamp;
  if (role === 'night_hangout' || archetype === ARCH_NIGHTLIFE) {
    return clamp(wCtx.nightLeisure * 0.95 + wCtx.middayCommercial * 0.22 + (1 - wCtx.lateNight) * 0.14, 0, 1) * disDamp;
  }
  if (archetype === ARCH_OFFICE) {
    return clamp(wCtx.morningCommute * 0.95 + wCtx.middayCommercial * 0.85 + wCtx.eveningRush * 0.98 + (1 - wCtx.lateNight) * 0.18, 0, 1) * disDamp;
  }
  if (archetype === ARCH_STUDENT) {
    return clamp(wCtx.schoolMorning * 0.95 + wCtx.middayCommercial * 0.68 + wCtx.eveningRush * 0.35, 0, 1) * disDamp;
  }
  if (archetype === ARCH_SHOPPER) {
    return clamp(wCtx.middayCommercial * 0.82 + wCtx.eveningRush * 0.76 + wCtx.nightLeisure * 0.78 + (1 - wCtx.lateNight) * 0.20, 0, 1) * disDamp;
  }
  if (archetype === ARCH_COMMUTER) {
    return clamp(wCtx.rush * 0.98 + wCtx.middayCommercial * 0.65 + (1 - wCtx.lateNight) * 0.30, 0, 1) * disDamp;
  }
  return clamp(0.88 - wCtx.lateNight * 0.68, 0.16, 1.0) * disDamp;
}

export function isAgentScheduledIndoors(archetype, role, wCtx, agentHash01) {
  const act = computeArchetypeOutdoorActivity(archetype, role, wCtx);
  if (act >= 0.96) return false;
  if (act <= 0.03) return true;
  return agentHash01 > act;
}

/**
 * Destination-Driven Daily Routine Goal Selector.
 * Returns target POI category ('office' | 'station' | 'halte' | 'mall' | 'market' | 'park' | 'mosque' | 'home')
 * and preferred mode ('walk' | 'transit_tj' | 'transit_rail' | 'hail_moto' | 'hail_car').
 */
export function selectAgentRoutineGoal(archetype, wCtx, roll01 = 0.5, distToGoalM = 120) {
  const r = clamp(roll01, 0, 0.999999);
  const rain = wCtx.rain || 0;
  let targetKind = 'office';
  if (wCtx.disaster > 0.5) {
    targetKind = r < 0.55 ? 'mall' : 'station';
  } else if (wCtx.jumatK > 0.45 && r < 0.45) {
    targetKind = 'mosque';
  } else if (archetype === ARCH_JOGGER || wCtx.cfdK > 0.45) {
    targetKind = 'park';
  } else if (wCtx.morningCommute > 0.40) {
    if (archetype === ARCH_OFFICE || archetype === ARCH_COMMUTER) targetKind = r < 0.46 ? 'office' : (r < 0.78 ? 'halte' : 'station');
    else if (archetype === ARCH_STUDENT) targetKind = r < 0.65 ? 'office' : 'halte';
    else targetKind = r < 0.50 ? 'market' : 'mall';
  } else if (wCtx.middayCommercial > 0.40) {
    targetKind = r < 0.48 ? 'mall' : (r < 0.74 ? 'market' : (r < 0.88 ? 'park' : 'office'));
  } else if (wCtx.eveningRush > 0.40) {
    if (archetype === ARCH_COMMUTER || archetype === ARCH_OFFICE) targetKind = r < 0.42 ? 'halte' : (r < 0.78 ? 'station' : 'mall');
    else targetKind = r < 0.58 ? 'mall' : 'park';
  } else if (wCtx.nightLeisure > 0.40) {
    targetKind = r < 0.55 ? 'mall' : (r < 0.82 ? 'park' : 'halte');
  } else {
    targetKind = r < 0.40 ? 'halte' : (r < 0.72 ? 'mall' : 'office');
  }

  /* Multimodal mode choice based on distance, rush hour, rain, and archetype */
  let mode = 'walk';
  if (targetKind === 'halte') {
    mode = 'transit_tj';
  } else if (targetKind === 'station') {
    mode = 'transit_rail';
  } else if (distToGoalM > 260) {
    const pHail = clamp(0.18 + rain * 0.42 + wCtx.rush * 0.18, 0.12, 0.78);
    const pTransit = clamp(0.28 + wCtx.transitServiceK * 0.35 - rain * 0.10, 0.15, 0.65);
    if (r < pHail * 0.55) mode = rain > 0.35 ? 'hail_car' : 'hail_moto';
    else if (r < pHail) mode = 'hail_car';
    else if (r < pHail + pTransit * 0.6) mode = 'transit_tj';
    else if (r < pHail + pTransit) mode = 'transit_rail';
  }
  return { targetKind, mode };
}

/**
 * LAYER 1 UTILITY AI: Scores contextual next action for a sidewalk pedestrian.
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
  let uShelter = (nearShelter && !hasUmb && wet > 0.20) ? (1.15 + wet * 0.65 + (wCtx.disaster || 0) * 0.8) : 0;
  let uHail = canHail
    ? (0.14 + wCtx.rush * 0.26 + rainExposure * 0.55 + (archetype === ARCH_OFFICE || archetype === ARCH_SHOPPER ? 0.10 : 0))
    : 0;
  let uPortal = 0;
  if (nearPortalKind) {
    uPortal = 0.22 + rainExposure * 0.52 + (wCtx.disaster || 0) * 0.45;
    if (nearPortalKind === 'station' || nearPortalKind === 'halte') {
      uPortal += wCtx.rush * 0.42 + (archetype === ARCH_COMMUTER ? 0.22 : 0);
    } else if (nearPortalKind === 'cafe' || nearPortalKind === 'ruko' || nearPortalKind === 'minimarket') {
      uPortal += 0.28 + wCtx.middayCommercial * 0.26 + wCtx.nightLeisure * 0.34;
    } else if (nearPortalKind === 'mall' || nearPortalKind === 'market') {
      uPortal += 0.16 + wCtx.middayCommercial * 0.30 + wCtx.nightLeisure * 0.38 + (archetype === ARCH_SHOPPER || archetype === ARCH_NIGHTLIFE ? 0.20 : 0);
    } else if (nearPortalKind === 'office') {
      uPortal += wCtx.morningCommute * 0.44 + wCtx.middayCommercial * 0.22 + (archetype === ARCH_OFFICE ? 0.22 : 0);
    } else if (nearPortalKind === 'park') {
      uPortal += wCtx.gbkJogK * 0.34 + wCtx.middayCommercial * 0.22 + wCtx.nightLeisure * 0.18 - wet * 0.40;
    }
    if (wCtx.lateNight > 0.45) uPortal += 0.45;
  }
  let uSeat = (hasSeat && wet < 0.18 && (wCtx.disaster || 0) < 0.2)
    ? (0.20 + wCtx.middayCommercial * 0.22 + wCtx.nightLeisure * 0.18 - wCtx.rush * 0.08)
    : 0;
  /* Zero idle sidewalk standing: shift prior pause weight into purposeful seating, venue entry, or continued walking. */
  const uPause = 0;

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

/* ── UNIFIED 9-STAGE NPC AI KERNEL (Utility AI + HFSM + Bounded 4-Step GOAP) ──────── */
export const GOAP_NONE           = 0;
export const GOAP_WALK_TO        = 1;
export const GOAP_DRIVE_PRIVATE  = 2;
export const GOAP_RIDE_HAIL      = 3;
export const GOAP_RIDE_TRANSIT   = 4;
export const GOAP_QUEUE_ORDER    = 5;
export const GOAP_SIT_DINE       = 6;
export const GOAP_HOTEL_CHECKIN  = 7;
export const GOAP_WORK_POST      = 8;
export const GOAP_WALK_PET       = 9;
export const GOAP_ENTER_ZONE     = 10;
export const GOAP_SHELTER_HOLD   = 11;
export const GOAP_ESCORT_CHILD   = 12;

export const GOAP_ACTION_NAMES = Object.freeze([
  'NONE', 'WALK_TO', 'DRIVE_PRIVATE', 'RIDE_HAIL', 'RIDE_TRANSIT',
  'QUEUE_ORDER', 'SIT_DINE', 'HOTEL_CHECKIN', 'WORK_POST', 'WALK_PET',
  'ENTER_ZONE', 'SHELTER_HOLD', 'ESCORT_CHILD',
]);

/* Extensible data-driven urban activity templates covering all Jakarta facility kinds */
export const ACTIVITY_TEMPLATES = Object.freeze({
  home_rest:     { goalId: 0, targetKinds: ['home', 'apartment', 'ruko'], stayMinS: 220, stayMaxS: 520, zone: 2 },
  work_shift:    { goalId: 1, targetKinds: ['office', 'civic', 'hospital', 'ruko', 'mall', 'hotel'], stayMinS: 180, stayMaxS: 440, zone: 1 },
  study_class:   { goalId: 2, targetKinds: ['school', 'university'], stayMinS: 180, stayMaxS: 420, zone: 1 },
  dine_fnb:      { goalId: 3, targetKinds: ['cafe', 'mall', 'ruko', 'pkl'], stayMinS: 60, stayMaxS: 150, zone: 0 },
  shop_errand:   { goalId: 4, targetKinds: ['mall', 'market', 'minimarket', 'ruko'], stayMinS: 75, stayMaxS: 190, zone: 0 },
  pray_mosque:   { goalId: 5, targetKinds: ['mosque'], stayMinS: 45, stayMaxS: 95, zone: 0 },
  park_leisure:  { goalId: 6, targetKinds: ['park'], stayMinS: 60, stayMaxS: 180, zone: 0 },
  walk_pet:      { goalId: 7, targetKinds: ['park'], stayMinS: 75, stayMaxS: 165, zone: 0 },
  hotel_stay:    { goalId: 8, targetKinds: ['hotel'], stayMinS: 240, stayMaxS: 540, zone: 2 },
  escort_sd:     { goalId: 9, targetKinds: ['school'], stayMinS: 25, stayMaxS: 55, zone: 0 },
  nightlife:     { goalId: 10, targetKinds: ['cafe', 'mall', 'hotel', 'pkl'], stayMinS: 80, stayMaxS: 180, zone: 0 },
  evacuate:      { goalId: 11, targetKinds: ['park', 'mall', 'station'], stayMinS: 60, stayMaxS: 180, zone: 0 },
  shelter_rain:  { goalId: 12, targetKinds: ['mall', 'station', 'halte', 'ruko', 'cafe', 'hotel'], stayMinS: 30, stayMaxS: 120, zone: 0 },
});

/**
 * Lazy-integrate biological/social drives (`energy`, `hunger`, `duty`/`work`, `social`, `comfort` in `[0..1]`)
 * over elapsed simulation seconds `dtSec`, writing into reusable `outNeeds`.
 */
export function integrateCitizenNeeds(packedNeeds, dtSec, activityKey, hour, outNeeds, localRain = 0) {
  const dtH = clamp(dtSec / 3600, 0, 8);
  let energy = ((packedNeeds & 0xFF) / 255);
  let hunger = (((packedNeeds >>> 8) & 0xFF) / 255);
  let duty   = (((packedNeeds >>> 16) & 0xFF) / 255);
  let social = (((packedNeeds >>> 24) & 0xFF) / 255);
  let comfort = Number.isFinite(outNeeds.comfort) ? outNeeds.comfort : 0.78;
  const rain = clamp(localRain || 0, 0, 1);

  if (activityKey === 'home_rest' || activityKey === 'hotel_stay') {
    energy = clamp(energy + dtH * 0.16, 0, 1);
    hunger = clamp(hunger + dtH * 0.05, 0, 1);
    comfort = clamp(comfort + dtH * 0.24, 0, 1);
  } else if (activityKey === 'dine_fnb') {
    hunger = clamp(hunger - dtH * 0.95 - Math.min(0.55, dtH * 1.65), 0, 1);
    social = clamp(social - dtH * 0.30, 0, 1);
    comfort = clamp(comfort + dtH * 0.12, 0, 1);
  } else if (activityKey === 'work_shift' || activityKey === 'study_class') {
    energy = clamp(energy - dtH * 0.08, 0, 1);
    hunger = clamp(hunger + dtH * 0.14, 0, 1);
    duty   = clamp(duty - dtH * 0.18, 0, 1);
    comfort = clamp(comfort + dtH * 0.04, 0, 1);
  } else {
    energy = clamp(energy - dtH * 0.06, 0, 1);
    hunger = clamp(hunger + dtH * 0.11, 0, 1);
    social = clamp(social - dtH * 0.25, 0, 1);
    const heat = (hour >= 11.5 && hour <= 15.0) ? 0.12 : 0;
    comfort = clamp(comfort - dtH * (rain * 0.48 + heat), 0, 1);
  }
  /* Circadian duty pressure ramps during workday/school hours; lunch hunger scales smoothly with dtH */
  if (hour >= 6.5 && hour <= 16.5) duty = clamp(duty + dtH * 0.10, 0, 1);
  if (activityKey !== 'dine_fnb' && hour >= 11.2 && hour <= 13.5) hunger = clamp(hunger + Math.min(0.12, dtH * 1.8), 0, 1);

  outNeeds.energy = energy;
  outNeeds.hunger = hunger;
  outNeeds.duty = duty;
  outNeeds.work = duty;
  outNeeds.social = social;
  outNeeds.comfort = comfort;
  return outNeeds;
}

/**
 * Deterministic GOAP-lite multimodal travel mode utility scorer shared by macro ledger and lifecycle planner.
 * Returns numeric mode code: `0=walk, 1=private_veh, 2=transit_tj, 3=transit_rail, 4=ride_hail` into `out` (zero-GC).
 */
export function selectGoapTravelMode({
  distM = 0,
  rain = 0,
  jamK = 0.3,
  arch = ARCH_RESIDENT,
  hasCar = false,
  hasMoto = false,
  hasHalte = false,
  hasStation = false,
  hasUmbrella = false,
  injured = false,
  comfort01 = 0.75,
  traitRainTransit01 = 0.5,
  lastDelaySec = 0,
  spread01 = 0.5,
}, out = null) {
  const r = clamp(rain || 0, 0, 1);
  const jam = clamp(jamK || 0, 0, 1);
  const tRain = clamp(traitRainTransit01, 0, 1);
  const comf = clamp(comfort01, 0, 1);
  const delayPen = clamp((lastDelaySec || 0) / 240, 0, 0.90);
  const motoOnly = hasMoto && !hasCar;

  if (distM <= 460 && !(r > 0.35 && hasCar)) {
    if (distM > 260 && r > 0.55 && !hasUmbrella && hasHalte && tRain > 0.65 && delayPen < 0.35) {
      if (out) { out.mode = 2; return out; }
      return 2;
    }
    if (out) { out.mode = 0; return out; }
    return 0;
  }

  /* 5 independent deterministic jitter terms from spread01, damped when heavy rain drives a strong modal switch */
  const heavyRainMoto = motoOnly && r > 0.35 && tRain >= 0.55;
  const amp = heavyRainMoto ? 0.08 : 0.28;
  const s = clamp(spread01, 0, 0.999999);
  const sInt = (s * 4294967296) >>> 0;
  let h0 = Math.imul(sInt ^ 0x9e3779b9, 0x85ebca6b) >>> 0; h0 ^= h0 >>> 16;
  let h1 = Math.imul(h0 ^ 0xc2b2ae35, 0x27d4eb2f) >>> 0;   h1 ^= h1 >>> 15;
  let h2 = Math.imul(h1 ^ 0x165667b1, 0x85ebca6b) >>> 0;   h2 ^= h2 >>> 16;
  let h3 = Math.imul(h2 ^ 0xd3a2646c, 0x27d4eb2f) >>> 0;   h3 ^= h3 >>> 15;
  let h4 = Math.imul(h3 ^ 0xfd7046c5, 0x85ebca6b) >>> 0;   h4 ^= h4 >>> 16;
  const j0 = ((h0 & 0xFFFF) / 32768 - 1) * amp;
  const j1 = ((h1 & 0xFFFF) / 32768 - 1) * amp;
  const j2 = ((h2 & 0xFFFF) / 32768 - 1) * amp;
  const j3 = ((h3 & 0xFFFF) / 32768 - 1) * amp;
  const j4 = ((h4 & 0xFFFF) / 32768 - 1) * amp;

  let uWalk = distM <= 880
    ? (0.46 - (distM - 460) / 760 - r * (hasUmbrella ? 0.24 : 0.68) - (injured ? 0.48 : 0) + j0)
    : -9.0;

  let uPriv = -9.0;
  if (hasCar) {
    uPriv = 0.92 - jam * 0.20 + (r > 0.30 ? 0.38 : 0) + j1;
  } else if (hasMoto) {
    if (r > 0.35) {
      uPriv = 0.92 - r * (0.45 + tRain * 1.15) - (1 - comf) * 0.18 + j1;
    } else {
      uPriv = 0.94 - jam * 0.08 - r * tRain * 0.18 + j1;
    }
  }

  let uTj = -9.0;
  if (hasHalte && distM > 460) {
    const isCommuter = arch === ARCH_COMMUTER || arch === ARCH_OFFICE;
    const rainBoost = (r > 0.35 && !hasCar) ? (0.14 + tRain * 0.52) : 0;
    const distFit = distM < 4200 ? 0.10 : 0.02;
    uTj = 0.525 + distFit + rainBoost + jam * 0.12 + (isCommuter ? 0.05 : 0) - delayPen * 0.82 + j2;
  }

  let uRail = -9.0;
  if (hasStation && distM > 620) {
    const rainBoost = (r > 0.35 && !hasCar) ? (0.10 + tRain * 0.28) : 0;
    uRail = 0.465 + (distM > 1800 ? 0.22 : 0) + rainBoost + jam * 0.18 - delayPen * 0.60 + j3;
  }

  let uHail = -9.0;
  if (distM > 480) {
    const rainBoost = (r > 0.35 && !hasCar) ? (0.24 + (1 - tRain) * 0.28) : 0;
    const delayShift = delayPen > 0.35 ? 0.30 : 0;
    uHail = 0.67 + rainBoost + delayShift - jam * 0.12 + ((arch === ARCH_SHOPPER || arch === ARCH_NIGHTLIFE) ? 0.14 : 0) + j4;
  }

  let bestMode = 0;
  let bestU = uWalk;
  if (uPriv > bestU) { bestU = uPriv; bestMode = 1; }
  if (uTj > bestU) { bestU = uTj; bestMode = 2; }
  if (uRail > bestU) { bestU = uRail; bestMode = 3; }
  if (uHail > bestU) { bestU = uHail; bestMode = 4; }
  if (out) { out.mode = bestMode; return out; }
  return bestMode;
}

const _modeOptScratch = {
  distM: 0, rain: 0, jamK: 0.3, arch: 0, hasCar: false, hasMoto: false,
  hasHalte: false, hasStation: false, hasUmbrella: false, injured: false,
  comfort01: 0.75, traitRainTransit01: 0.5, lastDelaySec: 0, spread01: 0.5,
};

function _normTrait01(raw, defVal = 0.5) {
  if (!Number.isFinite(raw)) return defVal;
  return raw > 1 ? clamp(raw / 255, 0, 1) : clamp(raw, 0, 1);
}

/**
 * Unified 9-Stage AI Utility Scorer & Bounded 4-Step GOAP Planner (Zero-GC!).
 * Outputs `{ goalKey, targetKind, scores, stepCount, steps[0..3] }` into `outPlan`.
 */
export function evaluateCitizenLifecycle(agent, wCtx, localRain = 0, outPlan = {}) {
  const h = wCtx?.hour ?? 10;
  const dis = wCtx?.disasterSeverity ?? wCtx?.disaster ?? 0;
  const rain = Math.max(localRain, wCtx?.rainIntensity ?? wCtx?.rain ?? 0);
  const arch = agent.arch ?? agent.archetype ?? ARCH_RESIDENT;
  const hasUmb = !!agent.hasUmbrella;
  const isGuest = !!agent.isHotelGuest;
  const isSd = !!agent.isSdChild;
  const isUni = !!agent.isUniStudent;
  const ownsDog = !!(agent.ownsPet || agent.hasDog);
  const isWeekend = !!(wCtx && (wCtx.dayMode === 2 || wCtx.dayMode === 'cfd' || wCtx.dayMode === 'weekend' || wCtx.isWeekend || wCtx.dayModeCode === 2));
  const lunchK = wCtx?.lunchK ?? 0;
  const cfdK = wCtx?.cfdActive ?? wCtx?.cfdK ?? 0;
  const jumatK = wCtx?.jumatWindow ?? wCtx?.jumatK ?? 0;
  const lateNight = wCtx?.lateNight ?? 0;
  const lebaranK = wCtx?.lebaranK ?? 0;
  const simT = wCtx?.simTimeSec ?? agent._simT ?? 0;

  const tr = agent.traits;
  const tRain = _normTrait01(agent.traitRainTransit ?? tr?.rainTransit, 0.5);
  const tOT = _normTrait01(agent.traitOvertime ?? tr?.overtime, 0.5);
  const tPunc = _normTrait01(agent.traitPunctuality ?? tr?.punctuality, 0.5);
  const tSoc = _normTrait01(agent.traitSocial ?? tr?.social, 0.5);
  const tShift = _normTrait01(agent.traitShift ?? tr?.shift, 0.5);

  const mem = agent.memory;
  const avoidAffId = agent.memAvoidAffId ?? mem?.avoidAffId ?? -1;
  const avoidUntilT = agent.memAvoidUntilT ?? mem?.avoidUntilT ?? 0;
  const avoidActive = avoidAffId >= 0 && simT < avoidUntilT;
  const lastDelaySec = agent.memLastDelaySec ?? mem?.lastDelaySec ?? 0;

  /* 1-2. PERCEIVE & EVALUATE NEEDS */
  const needs = outPlan.needs || (outPlan.needs = { energy: 0.7, hunger: 0.3, duty: 0.5, work: 0.5, social: 0.3, comfort: 0.78 });
  if (Number.isFinite(agent.needComfort)) needs.comfort = _normTrait01(agent.needComfort, 0.78);
  integrateCitizenNeeds(agent.needsPacked ?? 0x4C7F4CB2, agent._needDt || 60, agent.currentActivity || '', h, needs, rain);

  /* 3. SELECT GOAL via Utility AI scores (exposed verbatim to Living World Inspector!) */
  const sc = outPlan.scores || (outPlan.scores = {});
  sc.evacuate     = dis > 0.35 ? (1.5 + dis * 1.5) : 0;
  sc.shelter_rain = (!hasUmb && rain > 0.24 && dis <= 0.35) ? (0.95 + rain * 0.65 + (1 - needs.comfort) * 0.25) : 0;
  const inPrayer  = (h >= 4.25 && h <= 5.35) || (h >= 11.7 && h <= 13.15) || (h >= 15.05 && h <= 16.05) || (h >= 17.8 && h <= 18.75) || (h >= 19.05 && h <= 20.65);
  sc.pray_mosque  = inPrayer ? (jumatK > 0.35 ? 0.92 : (wCtx?.tarawihK > 0.3 ? 0.84 : 0.42)) : 0;
  sc.walk_pet     = (ownsDog && rain < 0.25 && ((h >= 5.5 && h <= 8.5) || (h >= 16.0 && h <= 18.5) || cfdK > 0.4)) ? 0.86 : 0;
  sc.hotel_stay   = isGuest ? ((lateNight > 0.4 || h >= 21.0 || h < 7.5) ? 0.94 : 0.46) : 0;
  const inSchool  = arch === ARCH_STUDENT && !isWeekend && lebaranK < 0.5 && (isSd ? (h >= 6.1 && h <= 12.2) : isUni ? (h >= 7.0 && h <= 21.0) : (h >= 6.2 && h <= 15.1));
  sc.study_class  = inSchool ? (0.76 + needs.duty * 0.28) : 0;

  const isWorker = arch === ARCH_OFFICE || arch === ARCH_COMMUTER || arch === ARCH_STAFF || arch === ARCH_VENDOR;
  const isNightShift = (arch === ARCH_STAFF && tShift >= 0.58) || ((arch === ARCH_OFFICE || arch === ARCH_COMMUTER) && tShift >= 0.84);
  const arrShift = (0.5 - tPunc) * 1.9;
  const workStart = 7.2 + arrShift;
  const baseWorkEnd = 17.6 + arrShift * 0.5;
  const inOvertime = !isGuest && !isWeekend && lebaranK < 0.5 && tOT > 0.68 && (arch === ARCH_OFFICE || arch === ARCH_COMMUTER) && h > baseWorkEnd && h <= (19.4 + (tOT - 0.68) * 9.6);
  const inNightWin = !isGuest && isNightShift && (h >= 21.5 || h <= 6.2);
  const inDayWork = !isGuest && arch !== ARCH_STUDENT && !isWeekend && lebaranK < 0.5 && !isNightShift && h >= workStart && h <= baseWorkEnd;
  let uWork = 0;
  if (inDayWork) uWork = (isWorker ? 0.66 : 0.32) + needs.duty * 0.34;
  else if (inOvertime) uWork = 0.62 + tOT * 0.28 + needs.duty * 0.22;
  else if (inNightWin) uWork = 0.72 + tShift * 0.22 + needs.duty * 0.20;
  else if (arch === ARCH_STAFF && !isWeekend) uWork = 0.52;
  if (avoidActive && agent.workAffId === avoidAffId) uWork = Math.max(0, uWork - 0.95);
  sc.work_shift   = uWork;

  const socBonus = (tSoc - 0.5) * 0.28;
  sc.dine_fnb     = (needs.hunger * 0.65 + lunchK * 0.52 + (wCtx?.iftarK || 0) * 0.55 + Math.max(0, socBonus) * (lunchK > 0.2 ? 0.8 : 0.3)) * (lateNight > 0.6 && !inNightWin ? 0.35 : 1.0);
  sc.shop_errand  = (h >= 9.5 && h <= 21.5) ? Math.max(0, 0.28 + (arch === ARCH_SHOPPER ? 0.36 : 0.14) + (isWeekend ? 0.22 : 0) + needs.social * 0.25 + socBonus + (isGuest ? 0.38 : 0)) : 0.05;
  sc.park_leisure = (rain < 0.25 && ((h >= 5.2 && h <= 9.5) || (h >= 16.0 && h <= 18.8) || isWeekend)) ? (0.24 + (arch === ARCH_JOGGER ? 0.58 : 0.16) + cfdK * 0.45 + (isWeekend ? 0.18 : 0)) : 0;
  sc.nightlife    = (h >= 19.5 || h < 2.5) ? Math.max(0, (arch === ARCH_NIGHTLIFE ? 0.78 : 0.22) + (wCtx?.satNightK || 0) * 0.32 + socBonus * 0.8) : 0;
  sc.home_rest    = isGuest ? 0 : (0.22 + (1 - needs.energy) * 0.68 + (inNightWin ? 0 : lateNight * 0.72) + (h >= 18.0 && !inOvertime && !inNightWin ? 0.28 : 0));

  let bestKey = 'home_rest';
  let bestScore = -1;
  for (const k in sc) {
    if (sc[k] > bestScore) { bestScore = sc[k]; bestKey = k; }
  }

  /* 4. PLAN (Bounded <= 4-Step GOAP Sequence) */
  const steps = outPlan.steps || (outPlan.steps = new Uint8Array(4));
  let stepCount = 0;
  const distM = agent._distToGoalM ?? 180;
  let moveOp = GOAP_WALK_TO;
  if (distM > 460) {
    const mo = _modeOptScratch;
    mo.distM = distM;
    mo.rain = rain;
    mo.jamK = wCtx?.jamK ?? 0.3;
    mo.arch = arch;
    mo.hasCar = !!(agent.hasCar || (agent.hasPrivateVeh && !agent.hasMoto));
    mo.hasMoto = !!agent.hasMoto;
    mo.hasHalte = !!(agent.hasHalte || agent.transitAffId >= 0);
    mo.hasStation = !!agent.hasStation;
    mo.hasUmbrella = hasUmb;
    mo.injured = agent.healthState === 1;
    mo.comfort01 = needs.comfort;
    mo.traitRainTransit01 = tRain;
    mo.lastDelaySec = lastDelaySec;
    mo.spread01 = 0.5;
    const mCode = selectGoapTravelMode(mo);
    moveOp = mCode === 1 ? GOAP_DRIVE_PRIVATE
      : (mCode === 2 || mCode === 3) ? GOAP_RIDE_TRANSIT
      : mCode === 4 ? GOAP_RIDE_HAIL
      : GOAP_WALK_TO;
  }

  if (bestKey === 'evacuate') {
    steps[stepCount++] = GOAP_WALK_TO;
    steps[stepCount++] = GOAP_SHELTER_HOLD;
  } else if (bestKey === 'shelter_rain') {
    steps[stepCount++] = GOAP_WALK_TO;
    steps[stepCount++] = GOAP_SHELTER_HOLD;
  } else if (bestKey === 'dine_fnb') {
    steps[stepCount++] = moveOp;
    steps[stepCount++] = GOAP_QUEUE_ORDER;
    steps[stepCount++] = GOAP_SIT_DINE;
    steps[stepCount++] = GOAP_WALK_TO;
  } else if (bestKey === 'hotel_stay') {
    steps[stepCount++] = distM > 320 ? GOAP_RIDE_HAIL : GOAP_WALK_TO;
    steps[stepCount++] = GOAP_HOTEL_CHECKIN;
    steps[stepCount++] = GOAP_ENTER_ZONE;
  } else if (bestKey === 'walk_pet') {
    steps[stepCount++] = GOAP_WALK_PET;
    steps[stepCount++] = GOAP_WALK_TO;
  } else if (bestKey === 'work_shift' && (arch === ARCH_STAFF || arch === ARCH_VENDOR)) {
    steps[stepCount++] = moveOp;
    steps[stepCount++] = GOAP_WORK_POST;
  } else {
    steps[stepCount++] = moveOp;
    steps[stepCount++] = GOAP_ENTER_ZONE;
  }

  outPlan.goalKey = bestKey;
  outPlan.score = bestScore;
  outPlan.template = ACTIVITY_TEMPLATES[bestKey] || ACTIVITY_TEMPLATES.home_rest;
  outPlan.stepCount = stepCount;
  outPlan.stepIdx = 0;
  return outPlan;
}

/**
 * Emergent Origin-Destination Traffic Demand Calculator.
 * Drives vehicle spawn rates & destination distribution from real Jakarta diurnal/weather demand
 * (zero fake sine-wave congestion pulses!).
 */
export function computeOdDemand(wCtx, out = {}) {
  const rain = wCtx.rain || 0;
  const dis = wCtx.disaster || 0;
  const dayActive = 1 - wCtx.lateNight;
  /* Demand volume scales organically with rush hour, midday commerce, and night leisure */
  const demandScale = clamp(
    (0.32 + dayActive * 0.34 + wCtx.morningCommute * 0.42 + wCtx.eveningRush * 0.52 + wCtx.middayCommercial * 0.22 + wCtx.nightLeisure * 0.14)
    * (1 - wCtx.cfdK * 0.28)
    * (1 - dis * 0.35),
    0.22,
    1.35,
  );
  /* Rain shifts riders from moto to cars/taxis and increases headway caution */
  const motoShareMul = clamp(1 - rain * 0.36 - dis * 0.45, 0.35, 1.05);
  const carShareMul = clamp(1 + rain * 0.22, 0.90, 1.25);
  const transitShareMul = clamp(0.55 + wCtx.transitServiceK * 0.65, 0.45, 1.20);

  out.demandScale = demandScale;
  out.motoShareMul = motoShareMul;
  out.carShareMul = carShareMul;
  out.transitShareMul = transitShareMul;
  out.inboundCbdBias = clamp(wCtx.morningCommute * 0.85 + wCtx.middayCommercial * 0.35, 0, 1);
  out.outboundCbdBias = clamp(wCtx.eveningRush * 0.92 + wCtx.lateNight * 0.25, 0, 1);
  return out;
}

/**
 * Pick an OD destination zone for a vehicle based on current WorldContext and origin coordinates.
 */
export function pickVehicleDestination(originX, originZ, wCtx, vehType, rand01) {
  let totalW = 0;
  const weights = _odWScratch;
  for (let i = 0; i < OD_ZONES.length; i++) {
    const z = OD_ZONES[i];
    const dist = Math.hypot(z.x - originX, z.z - originZ);
    if (dist < 280) { weights[i] = 0.05; totalW += 0.05; continue; }
    let w = 0.4;
    if (z.kind === 'cbd') {
      w = 0.35 + wCtx.morningCommute * z.amIn + wCtx.middayCommercial * z.mid + wCtx.nightLeisure * z.night * 0.6;
    } else if (z.kind === 'residential') {
      w = 0.35 + wCtx.eveningRush * 1.9 + wCtx.lateNight * 0.8;
    } else if (z.kind === 'commercial') {
      w = 0.45 + wCtx.middayCommercial * z.mid + wCtx.eveningRush * 0.9 + wCtx.nightLeisure * z.night;
    } else {
      w = 0.40 + wCtx.morningCommute * 1.1 + wCtx.middayCommercial * 0.8;
    }
    if ((vehType === 'container' || vehType === 'truck') && (z.id === 'res_west' || z.id === 'comm_grogol' || z.id === 'comm_ta')) {
      w *= 1.85;
    }
    weights[i] = w;
    totalW += w;
  }
  let r = clamp(rand01, 0, 0.999999) * totalW;
  for (let i = 0; i < OD_ZONES.length; i++) {
    r -= weights[i];
    if (r <= 0) return OD_ZONES[i];
  }
  return OD_ZONES[0];
}
const _odWScratch = new Float64Array(OD_ZONES.length);

/**
 * Goal-Directed & Capacity-Aware Next-Edge Scoring for Vehicles (replaces blind Markov wandering).
 * Returns score > 0 for candidate edge `cand` moving toward `(destX, destZ)` while respecting
 * road continuity, vehicle class, and downstream occupancy!
 */
export function scoreOdNextEdge({
  curEndX,
  curEndZ,
  curTx,
  curTz,
  candStartX,
  candStartZ,
  candTx,
  candTz,
  candEndX,
  candEndZ,
  destX,
  destZ,
  occupancy01 = 0,
  sameRoad = false,
  isBus = false,
  candIsBus = false,
  candIsToll = false,
  candIsArtery = false,
  vehType = 'car',
}) {
  const dot = curTx * candTx + curTz * candTz;
  /* Strong directional continuity prevents unrealistic hairpin zig-zags */
  let w = dot > 0.78 ? 5.2 : dot > 0.35 ? 2.2 : dot > -0.22 ? 0.85 : 0.03;
  if (sameRoad && dot > 0.45) w *= 1.65;

  /* Origin-Destination progress alignment toward destination */
  if (Number.isFinite(destX) && Number.isFinite(destZ)) {
    const toDestX = destX - curEndX, toDestZ = destZ - curEndZ;
    const dLen = Math.hypot(toDestX, toDestZ);
    if (dLen > 45) {
      const udx = toDestX / dLen, udz = toDestZ / dLen;
      const edgeDx = candEndX - candStartX, edgeDz = candEndZ - candStartZ;
      const eLen = Math.hypot(edgeDx, edgeDz) || 1;
      const align = (edgeDx / eLen) * udx + (edgeDz / eLen) * udz;
      /* Strong smooth attraction toward destination (+2.6x aligned, 0.35x moving away) */
      w *= 0.35 + 1.15 * (0.5 + 0.5 * align) * (0.5 + 0.5 * align) * 2.0;
    }
  }

  /* Emergent congestion rerouting: drivers prefer less saturated parallel routes when jammed */
  const occ = clamp(occupancy01 || 0, 0, 1);
  w *= (1.0 - occ * 0.55);

  if (isBus && candIsBus) w *= 14.0;
  else if (vehType === 'container' && candIsToll) w *= 3.6;
  else if (vehType === 'truck' && candIsToll) w *= 2.2;
  else if ((vehType === 'car' || vehType === 'taxi') && candIsArtery) w *= 1.25;
  return Math.max(0.01, w);
}

/* ============================================================================
   FOUNDATION 2: SPATIAL INTELLIGENCE (3D NavGraph, Elevation, LOD, Junctions)
   ============================================================================ */

export function classifySimLod(distSq, inFrustum) {
  if (!inFrustum) return LOD_FAR;
  if (distSq < 180 * 180) return LOD_NEAR;
  if (distSq < 650 * 650) return LOD_MID;
  return LOD_FAR;
}

/**
 * Layer-Aware 3D Spatial Navigation Graph & Authoritative Surface Elevation Resolver.
 * Unifies sidewalks, crosswalks, stairs, ramps, elevated halte decks, JPOs, rail platforms,
 * mall entrances, and park paths into ONE navigable 3D graph with bounded A* pathfinding!
 */
export class SpatialNavGraph {
  constructor(maxNodes = 4096) {
    this.nodes = [];   // { id, x, y, z, layer, kind, name, meta, edges: [{ to, cost, dist, kind, y0, y1, blockedMask, meta }] }
    this.portals = []; // Subset of nodes that act as named POI / transit portals
    this._byKind = new Map();
    this._metaIndex = new Map(); // `${key}:${value}` -> number[] (nodeIds)
    this._cellSize = 80;
    this._grid = new Map();
    this.version = 1;
    /* Pre-allocated zero-GC A* & dynamic blocking buffers */
    this._cap = maxNodes;
    this.nodeBlockedMask = new Uint16Array(maxNodes);
    this.nodeCostPenalty = new Float32Array(maxNodes);
    this._gScore = new Float32Array(maxNodes);
    this._fScore = new Float32Array(maxNodes);
    this._cameFrom = new Int32Array(maxNodes);
    this._closed = new Uint32Array(maxNodes);
    this._opened = new Uint32Array(maxNodes);
    this._heap = new Int32Array(maxNodes);
    this._stamp = 1;
  }

  _gridKey(gx, gz) {
    return ((gx + 2048) << 12) | ((gz + 2048) & 0xfff);
  }

  _indexMeta(nodeId, meta) {
    if (!meta || typeof meta !== 'object') return;
    for (const key of ['jpoId', 'stationId', 'osmId', 'deckId', 'xwId']) {
      const val = meta[key];
      if (val === undefined || val === null || val === '') continue;
      const mk = `${key}:${val}`;
      let arr = this._metaIndex.get(mk);
      if (!arr) { arr = []; this._metaIndex.set(mk, arr); }
      arr.push(nodeId);
    }
  }

  addNode(x, y, z, layer = LAYER_GROUND, kind = 'walk', name = '', meta = null) {
    const id = this.nodes.length;
    if (id >= this._cap) {
      this._grow(Math.max(this._cap * 2, id + 512));
    }
    const node = { id, x, y, z, layer, kind, name, meta, edges: [] };
    this.nodes.push(node);
    this.nodeBlockedMask[id] = 0;
    this.nodeCostPenalty[id] = 0;
    this._indexMeta(id, meta);
    const key = this._gridKey(Math.floor(x / this._cellSize), Math.floor(z / this._cellSize));
    let b = this._grid.get(key);
    if (!b) { b = []; this._grid.set(key, b); }
    b.push(node);
    if (kind !== 'walk') {
      this.portals.push(node);
      let kb = this._byKind.get(kind);
      if (!kb) { kb = []; this._byKind.set(kind, kb); }
      kb.push(node);
    }
    this.version++;
    return id;
  }

  _grow(newCap) {
    const prevMask = this.nodeBlockedMask;
    const prevPen = this.nodeCostPenalty;
    this._cap = newCap;
    this.nodeBlockedMask = new Uint16Array(newCap);
    this.nodeBlockedMask.set(prevMask);
    this.nodeCostPenalty = new Float32Array(newCap);
    this.nodeCostPenalty.set(prevPen);
    this._gScore = new Float32Array(newCap);
    this._fScore = new Float32Array(newCap);
    this._cameFrom = new Int32Array(newCap);
    this._closed = new Uint32Array(newCap);
    this._opened = new Uint32Array(newCap);
    this._heap = new Int32Array(newCap);
  }

  addEdge(aId, bId, kind = 'walk', bidirectional = true, costMul = 1.0, meta = null) {
    const a = this.nodes[aId], b = this.nodes[bId];
    if (!a || !b || aId === bId) return;
    const horizDist = Math.hypot(b.x - a.x, b.z - a.z);
    const dist = Math.hypot(b.x - a.x, b.z - a.z, (b.y - a.y) * 1.8);
    const cost = Math.max(0.5, dist * costMul);
    a.edges.push({ to: bId, cost, dist: horizDist, kind, y0: a.y, y1: b.y, blockedMask: 0, meta });
    if (bidirectional) {
      b.edges.push({ to: aId, cost, dist: horizDist, kind, y0: b.y, y1: a.y, blockedMask: 0, meta });
    }
    this.version++;
  }

  isNodeBlocked(nodeId, ignoreMask = 0) {
    if (nodeId < 0 || nodeId >= this.nodes.length) return true;
    return (this.nodeBlockedMask[nodeId] & (~ignoreMask & NAV_BLOCK_ALL)) !== 0;
  }

  setNodeBlocked(nodeId, maskBits = NAV_BLOCK_CRATER, blocked = true, costPenalty = 0) {
    if (nodeId < 0 || nodeId >= this.nodes.length) return false;
    const prev = this.nodeBlockedMask[nodeId];
    const next = blocked ? (prev | maskBits) : (prev & ~maskBits);
    this.nodeBlockedMask[nodeId] = next;
    if (costPenalty > 0) this.nodeCostPenalty[nodeId] = Math.max(this.nodeCostPenalty[nodeId], costPenalty);
    else if (!blocked && next === 0) this.nodeCostPenalty[nodeId] = 0;
    if (next !== prev) this.version++;
    return next !== prev;
  }

  setEdgeBlocked(aId, bId, maskBits = NAV_BLOCK_CRATER, blocked = true, bidirectional = true) {
    let changed = false;
    const a = this.nodes[aId];
    if (a) {
      for (let i = 0; i < a.edges.length; i++) {
        const e = a.edges[i];
        if (e.to === bId) {
          const prev = e.blockedMask || 0;
          e.blockedMask = blocked ? (prev | maskBits) : (prev & ~maskBits);
          if (e.blockedMask !== prev) changed = true;
        }
      }
    }
    if (bidirectional) {
      const b = this.nodes[bId];
      if (b) {
        for (let i = 0; i < b.edges.length; i++) {
          const e = b.edges[i];
          if (e.to === aId) {
            const prev = e.blockedMask || 0;
            e.blockedMask = blocked ? (prev | maskBits) : (prev & ~maskBits);
            if (e.blockedMask !== prev) changed = true;
          }
        }
      }
    }
    if (changed) this.version++;
    return changed;
  }

  blockRadius(x, z, radius, maskBits = NAV_BLOCK_CRATER, opts = null) {
    const r = Math.max(0.1, radius);
    const r2 = r * r;
    const gx0 = Math.floor(x / this._cellSize), gz0 = Math.floor(z / this._cellSize);
    const cr = Math.ceil(r / this._cellSize);
    const layerFilter = opts && opts.layer !== undefined ? opts.layer : null;
    const yMin = opts && Number.isFinite(opts.yMin) ? opts.yMin : -1e9;
    const yMax = opts && Number.isFinite(opts.yMax) ? opts.yMax : 1e9;
    const blocked = opts && opts.unblock ? false : true;
    const costPenalty = opts && Number.isFinite(opts.costPenalty) ? opts.costPenalty : 0;
    let affected = 0;
    for (let dx = -cr; dx <= cr; dx++) {
      for (let dz = -cr; dz <= cr; dz++) {
        const b = this._grid.get(this._gridKey(gx0 + dx, gz0 + dz));
        if (!b) continue;
        for (let i = 0; i < b.length; i++) {
          const n = b[i];
          if (layerFilter !== null && n.layer !== layerFilter) continue;
          if (n.y < yMin || n.y > yMax) continue;
          const d2 = (n.x - x) * (n.x - x) + (n.z - z) * (n.z - z);
          if (d2 > r2) continue;
          const prev = this.nodeBlockedMask[n.id];
          this.nodeBlockedMask[n.id] = blocked ? (prev | maskBits) : (prev & ~maskBits);
          if (costPenalty > 0 && blocked) this.nodeCostPenalty[n.id] = Math.max(this.nodeCostPenalty[n.id], costPenalty);
          else if (!blocked && this.nodeBlockedMask[n.id] === 0) this.nodeCostPenalty[n.id] = 0;
          affected++;
        }
      }
    }
    if (affected > 0) this.version++;
    return affected;
  }

  blockByMeta(key, value, maskBits = NAV_BLOCK_COLLAPSE, blocked = true) {
    const list = this._metaIndex.get(`${key}:${value}`);
    if (!list || !list.length) return 0;
    for (let i = 0; i < list.length; i++) {
      const id = list[i];
      const prev = this.nodeBlockedMask[id];
      this.nodeBlockedMask[id] = blocked ? (prev | maskBits) : (prev & ~maskBits);
    }
    this.version++;
    return list.length;
  }

  unblockMask(maskBits = NAV_BLOCK_ALL) {
    const clearBits = ~maskBits & NAV_BLOCK_ALL;
    const len = this.nodes.length;
    for (let i = 0; i < len; i++) {
      this.nodeBlockedMask[i] &= clearBits;
      if (this.nodeBlockedMask[i] === 0) this.nodeCostPenalty[i] = 0;
      const edges = this.nodes[i].edges;
      for (let j = 0; j < edges.length; j++) {
        if (edges[j].blockedMask) edges[j].blockedMask &= clearBits;
      }
    }
    this.version++;
  }

  clearBlockedMask() {
    this.unblockMask(NAV_BLOCK_ALL);
  }

  /**
   * Authoritative 3D surface elevation interpolation along a graph edge (u in [0..1]).
   * Guarantees zero vertical snapping on ramps, stairs, JPOs, or sloped viaduct decks!
   */
  sampleEdgeElevation(fromId, toId, u01) {
    const a = this.nodes[fromId], b = this.nodes[toId];
    if (!a || !b) return 0.22;
    const t = clamp(u01, 0, 1);
    return a.y + (b.y - a.y) * t;
  }

  findNearestNode(x, z, layer = null, maxR = 120, kindFilter = null, skipBlocked = false, ignoreMask = 0) {
    const gx0 = Math.floor(x / this._cellSize), gz0 = Math.floor(z / this._cellSize);
    const cr = Math.ceil(maxR / this._cellSize);
    const effMask = NAV_BLOCK_ALL & ~ignoreMask;
    let best = null, bestD2 = maxR * maxR;
    for (let dx = -cr; dx <= cr; dx++) {
      for (let dz = -cr; dz <= cr; dz++) {
        const b = this._grid.get(this._gridKey(gx0 + dx, gz0 + dz));
        if (!b) continue;
        for (let i = 0; i < b.length; i++) {
          const n = b[i];
          if (layer !== null && n.layer !== layer) continue;
          if (kindFilter && n.kind !== kindFilter) continue;
          if (skipBlocked && (this.nodeBlockedMask[n.id] & effMask) !== 0) continue;
          const d2 = (n.x - x) * (n.x - x) + (n.z - z) * (n.z - z);
          if (d2 < bestD2) { bestD2 = d2; best = n; }
        }
      }
    }
    return best;
  }

  findNearestUnblockedNode(x, z, layer = null, maxR = 120, kindFilter = null, ignoreMask = 0) {
    return this.findNearestNode(x, z, layer, maxR, kindFilter, true, ignoreMask);
  }

  pickPortalByKind(kind, originX, originZ, rand01 = 0.5, minR = 35, maxR = 650) {
    const list = this._byKind.get(kind);
    if (!list || !list.length) return null;
    let best = null, count = 0;
    const startIdx = Math.floor(clamp(rand01, 0, 0.999999) * list.length);
    for (let k = 0; k < list.length; k++) {
      const n = list[(startIdx + k) % list.length];
      if (this.nodeBlockedMask[n.id] !== 0) continue;
      const d = Math.hypot(n.x - originX, n.z - originZ);
      if (d >= minR && d <= maxR) {
        best = n;
        if (++count >= 3) break;
      }
    }
    return best || list[startIdx];
  }

  /**
   * Bounded zero-allocation A* pathfinder across layers (walk + crosswalk + ramp/stairs + portal).
   * Respects live `nodeBlockedMask` and per-edge `blockedMask` bitflags while allowing an agent
   * trapped inside a freshly blocked node to step OUT toward safety.
   */
  findPath(startId, goalId, outPath = [], maxExpand = 180, opts = null) {
    outPath.length = 0;
    const start = this.nodes[startId], goal = this.nodes[goalId];
    if (!start || !goal) return outPath;
    if (startId === goalId) { outPath.push(startId); return outPath; }

    const avoidMask = opts && opts.avoidMask !== undefined ? opts.avoidMask : NAV_BLOCK_ALL;
    const ignoreMask = opts && opts.ignoreBlockMask !== undefined ? opts.ignoreBlockMask : 0;
    const effMask = avoidMask & (~ignoreMask & NAV_BLOCK_ALL);
    const requireComplete = !!(opts && opts.requireComplete);
    const nodeMask = this.nodeBlockedMask;
    const nodePen = this.nodeCostPenalty;

    /* Fast-reject when goal itself is blocked and caller requires a complete unblocked path */
    if (requireComplete && effMask !== 0 && (nodeMask[goalId] & effMask) !== 0) {
      return outPath;
    }

    const stamp = ++this._stamp;
    const gScore = this._gScore, fScore = this._fScore, cameFrom = this._cameFrom;
    const closed = this._closed, opened = this._opened, heap = this._heap;

    let heapLen = 0;
    const heapPush = (id) => {
      let i = heapLen++;
      heap[i] = id;
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (fScore[heap[p]] <= fScore[heap[i]]) break;
        const tmp = heap[p]; heap[p] = heap[i]; heap[i] = tmp;
        i = p;
      }
    };
    const heapPop = () => {
      const top = heap[0];
      heapLen--;
      if (heapLen > 0) {
        heap[0] = heap[heapLen];
        let i = 0;
        for (;;) {
          const l = (i << 1) + 1, r = l + 1;
          let sm = i;
          if (l < heapLen && fScore[heap[l]] < fScore[heap[sm]]) sm = l;
          if (r < heapLen && fScore[heap[r]] < fScore[heap[sm]]) sm = r;
          if (sm === i) break;
          const tmp = heap[i]; heap[i] = heap[sm]; heap[sm] = tmp;
          i = sm;
        }
      }
      return top;
    };

    gScore[startId] = 0;
    fScore[startId] = Math.hypot(goal.x - start.x, goal.z - start.z);
    cameFrom[startId] = -1;
    opened[startId] = stamp;
    heapPush(startId);

    let expanded = 0;
    let bestId = startId, bestH = fScore[startId];

    while (heapLen > 0 && expanded < maxExpand) {
      const curId = heapPop();
      if (closed[curId] === stamp) continue;
      closed[curId] = stamp;
      expanded++;

      if (curId === goalId) { bestId = goalId; break; }
      const cur = this.nodes[curId];
      const hCur = Math.hypot(goal.x - cur.x, goal.z - cur.z);
      if (hCur < bestH) { bestH = hCur; bestId = curId; }

      const edges = cur.edges;
      for (let i = 0; i < edges.length; i++) {
        const e = edges[i];
        const nb = e.to;
        if (closed[nb] === stamp) continue;
        if (effMask !== 0) {
          if (((e.blockedMask || 0) & effMask) !== 0) continue;
          if ((nodeMask[nb] & effMask) !== 0) continue;
        }
        const tentG = gScore[curId] + e.cost + nodePen[nb];
        if (opened[nb] !== stamp || tentG < gScore[nb]) {
          cameFrom[nb] = curId;
          gScore[nb] = tentG;
          const nbNode = this.nodes[nb];
          fScore[nb] = tentG + Math.hypot(goal.x - nbNode.x, goal.z - nbNode.z);
          opened[nb] = stamp;
          heapPush(nb);
        }
      }
    }

    if (requireComplete && bestId !== goalId) return outPath;

    let c = bestId;
    while (c >= 0) {
      outPath.push(c);
      c = cameFrom[c];
      if (outPath.length > maxExpand + 2) break;
    }
    outPath.reverse();
    return outPath;
  }

  hasPath(startId, goalId, maxExpand = 512, opts = null) {
    const tmp = [];
    this.findPath(startId, goalId, tmp, maxExpand, { ...(opts || {}), requireComplete: true });
    return tmp.length > 0 && tmp[tmp.length - 1] === goalId;
  }

  /**
   * Export flat CSR TypedArrays for zero-copy Web Worker transfer (`nav-crowd.worker.js`).
   */
  exportCompactBuffers() {
    const nCount = this.nodes.length;
    let eCount = 0;
    for (let i = 0; i < nCount; i++) eCount += this.nodes[i].edges.length;
    const nodeX = new Float32Array(nCount);
    const nodeY = new Float32Array(nCount);
    const nodeZ = new Float32Array(nCount);
    const nodeLayer = new Int8Array(nCount);
    const nodeBlockedMask = new Uint16Array(nCount);
    const nodeCostPenalty = new Float32Array(nCount);
    const edgeHead = new Int32Array(nCount + 1);
    const edgeTo = new Int32Array(eCount);
    const edgeCost = new Float32Array(eCount);
    const edgeKind = new Uint8Array(eCount);
    const edgeFlags = new Uint32Array(eCount);
    const edgeBlockedMask = new Uint16Array(eCount);
    let cursor = 0;
    for (let i = 0; i < nCount; i++) {
      const n = this.nodes[i];
      nodeX[i] = n.x; nodeY[i] = n.y; nodeZ[i] = n.z;
      nodeLayer[i] = n.layer;
      nodeBlockedMask[i] = this.nodeBlockedMask[i];
      nodeCostPenalty[i] = this.nodeCostPenalty[i];
      edgeHead[i] = cursor;
      const edges = n.edges;
      for (let j = 0; j < edges.length; j++) {
        const eg = edges[j];
        edgeTo[cursor] = eg.to;
        edgeCost[cursor] = eg.cost;
        const ek = eg.kind || '';
        edgeKind[cursor] = ek === 'xw' || ek === 'crosswalk' ? 1 : (ek === 'stair' || ek === 'jpo_stair' ? 2 : (ek === 'jpo' ? 5 : (ek === 'alley' ? 7 : 0)));
        let fl = eg.flags || 0;
        if (ek === 'xw' || ek === 'crosswalk') fl |= (1 << 7);
        else if (ek === 'stair' || ek === 'jpo_stair') fl |= (1 << 3);
        else if (ek === 'jpo') fl |= (1 << 6);
        else if (ek === 'jaywalk' || eg.jaywalk) fl |= (1 << 9);
        edgeFlags[cursor] = fl >>> 0;
        edgeBlockedMask[cursor] = eg.blockedMask || 0;
        cursor++;
      }
    }
    edgeHead[nCount] = cursor;
    return {
      version: this.version,
      nodeCount: nCount,
      edgeCount: eCount,
      nodeX, nodeY, nodeZ, nodeLayer, nodeBlockedMask, nodeCostPenalty,
      edgeHead, edgeTo, edgeCost, edgeKind, edgeFlags, edgeBlockedMask,
    };
  }
}

/**
 * O(1) Zero-Allocation Pedestrian Personal-Space Separation Grid (Layer-Aware!).
 * Prevents walkers on the same elevation layer from overlapping without interfering across bridge decks.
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
    this.py = new Float32Array(maxAgents);
    this.pz = new Float32Array(maxAgents);
    this.ids = new Int32Array(maxAgents);
    this._origX = new Float32Array(maxAgents);
    this._origZ = new Float32Array(maxAgents);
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

  insert(id, x, z, y = 0.22) {
    const slot = this.count;
    if (slot >= this.maxAgents) return;
    this.count = slot + 1;
    this.ids[slot] = id;
    this.px[slot] = x;
    this.py[slot] = y;
    this.pz[slot] = z;
    const h = this._hash(Math.floor(x * this.invCell), Math.floor(z * this.invCell));
    this.next[slot] = this.head[h];
    this.head[h] = slot;
  }

  computePush(id, x, z, out, minSep = 0.72, y = 0.22) {
    let fx = 0, fz = 0;
    const cx0 = Math.floor(x * this.invCell);
    const cz0 = Math.floor(z * this.invCell);
    const r2 = minSep * minSep;
    let neighbors = 0;
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        let slot = this.head[this._hash(cx0 + dx, cz0 + dz)];
        while (slot >= 0) {
          if (this.ids[slot] !== id && Math.abs(this.py[slot] - y) < 1.6) {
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
    if (mag > 1.0) { fx /= mag; fz /= mag; }
    out[0] = fx;
    out[1] = fz;
    return neighbors;
  }

  /**
   * Zero-GC iterative Gauss-Seidel / PBD hard circle separation pass over packed SoA pedestrian arrays.
   * Respects vertical elevation slabs (`|yA - yB| < ySlab`) and inverse mass (`0` = stationary anchor),
   * breaking exact-coincident positions deterministically via agent IDs (zero Math.random, zero NaN).
   * Returns total pairwise overlaps resolved across all iterations.
   */
  solvePbd(ids, xs, ys, zs, radii, invMass, count, iterations = 2, ySlab = 1.65, relax = 0.65, maxIterCorr = 0.22, maxAgentDisp = 0) {
    const n = Math.min(count | 0, this.maxAgents);
    if (n < 2) return 0;
    const iters = Math.max(1, iterations | 0);
    const rlx = clamp(Number.isFinite(relax) ? relax : 0.65, 0.05, 1.0);
    const iterCap = Math.max(0.02, Number.isFinite(maxIterCorr) && maxIterCorr > 0 ? maxIterCorr : 0.22);
    const dispCap = (Number.isFinite(maxAgentDisp) && maxAgentDisp > 0) ? maxAgentDisp : 0;
    const slop = 0.002;
    const invC = this.invCell;
    const mask = this.tableMask;
    const head = this.head;
    const next = this.next;
    const origX = this._origX;
    const origZ = this._origZ;
    if (dispCap > 0) {
      for (let i = 0; i < n; i++) { origX[i] = xs[i]; origZ[i] = zs[i]; }
    }
    let resolved = 0;
    for (let it = 0; it < iters; it++) {
      head.fill(-1);
      for (let i = 0; i < n; i++) {
        const h = ((Math.floor(xs[i] * invC) * 73856093) ^ (Math.floor(zs[i] * invC) * 19349663)) & mask;
        next[i] = head[h];
        head[h] = i;
      }
      let any = false;
      for (let i = 0; i < n; i++) {
        const wi = invMass ? invMass[i] : 1;
        let xi = xs[i], yi = ys[i], zi = zs[i];
        const ri = radii[i];
        const cx0 = Math.floor(xi * invC);
        const cz0 = Math.floor(zi * invC);
        for (let dx = -1; dx <= 1; dx++) {
          for (let dz = -1; dz <= 1; dz++) {
            let j = head[(((cx0 + dx) * 73856093) ^ ((cz0 + dz) * 19349663)) & mask];
            while (j >= 0) {
              if (j > i) {
                const wj = invMass ? invMass[j] : 1;
                const wSum = wi + wj;
                if (wSum > 0 && Math.abs(yi - ys[j]) < ySlab) {
                  const minD = ri + radii[j];
                  const rx = xi - xs[j];
                  const rz = zi - zs[j];
                  const d2 = rx * rx + rz * rz;
                  if (d2 < minD * minD) {
                    let nx, nz, pen;
                    if (d2 > 1e-8) {
                      const d = Math.sqrt(d2);
                      pen = minD - d;
                      if (pen <= slop) { j = next[j]; continue; }
                      nx = rx / d;
                      nz = rz / d;
                    } else {
                      // Symmetric, array-order-invariant deterministic tie-break (zero slot-swap jitter!)
                      const idI = ids[i] | 0;
                      const idJ = ids[j] | 0;
                      const lo = idI <= idJ ? idI : idJ;
                      const hi = idI <= idJ ? idJ : idI;
                      const sgn = idI !== idJ ? (idI < idJ ? 1 : -1) : (i < j ? 1 : -1);
                      let hKey = (Math.imul(lo ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(hi ^ 0xc2b2ae35, 0x27d4eb2f)) >>> 0;
                      hKey ^= hKey >>> 15;
                      const ang = ((hKey & 1023) / 1024) * TWO_PI;
                      nx = Math.cos(ang) * sgn;
                      nz = Math.sin(ang) * sgn;
                      pen = Math.min(minD, iterCap);
                    }
                    const effPen = Math.min(pen * rlx, iterCap);
                    const corr = effPen / wSum;
                    if (wi > 0) { xi += nx * corr * wi; zi += nz * corr * wi; }
                    if (wj > 0) { xs[j] -= nx * corr * wj; zs[j] -= nz * corr * wj; }
                    resolved++;
                    any = true;
                  }
                }
              }
              j = next[j];
            }
          }
        }
        xs[i] = xi;
        zs[i] = zi;
      }
      if (!any) break;
    }
    if (dispCap > 0 && resolved > 0) {
      const cap2 = dispCap * dispCap;
      for (let i = 0; i < n; i++) {
        const ddx = xs[i] - origX[i];
        const ddz = zs[i] - origZ[i];
        const d2 = ddx * ddx + ddz * ddz;
        if (d2 > cap2) {
          const sc = dispCap / Math.sqrt(d2);
          xs[i] = origX[i] + ddx * sc;
          zs[i] = origZ[i] + ddz * sc;
        }
      }
    }
    this.count = n;
    return resolved;
  }
}

/**
 * Junction Box Reservation & Safe Gap Acceptance Evaluator (Zero Timeout Collision Bypasses!).
 * Guarantees:
 *   1. Downstream Capacity Gate: never enter a junction box when the target exit lane lacks physical room.
 *   2. Physical Safe Gap Acceptance (TTC): never merge or cross when an approaching vehicle has TTC < minSafeGap.
 *   3. Deterministic Priority: resolves symmetric unsignalized standoffs strictly by (priority, UID) WITHOUT
 *      ever allowing physical bounding-box overlap!
 */
/**
 * Zero-GC scratch variant of Junction Box Reservation & Safe Gap Acceptance Evaluator.
 * Accepts EITHER `(out, optsObject)` OR zero-allocation positional arguments:
 * `(out, downstreamFreeM, vehLenM, minStandGapM, conflictGapM, conflictClosingSpeed,
 *   conflictPhysicalBlocked, myPriority, otherPriority, myUid, otherUid, minTtcSec, isHeavy)`.
 */
export function evaluateJunctionEntryInto(
  out,
  downstreamFreeM,
  vehLenM,
  minStandGapM = 1.8,
  conflictGapM = 999,
  conflictClosingSpeed = 0,
  conflictPhysicalBlocked = false,
  myPriority = 1,
  otherPriority = 1,
  myUid = 0,
  otherUid = 1,
  minTtcSec = 2.2,
  isHeavy = false,
) {
  let dsFree, vLen, sGap, cGap, cSpd, cPhys, mPri, oPri, mUid, oUid, ttcMin, heavy;
  if (typeof downstreamFreeM === 'object' && downstreamFreeM !== null) {
    const o = downstreamFreeM;
    dsFree = o.downstreamFreeM;
    vLen = o.vehLenM;
    sGap = o.minStandGapM !== undefined ? o.minStandGapM : 1.8;
    cGap = o.conflictGapM !== undefined ? o.conflictGapM : 999;
    cSpd = o.conflictClosingSpeed !== undefined ? o.conflictClosingSpeed : 0;
    cPhys = !!o.conflictPhysicalBlocked;
    mPri = o.myPriority !== undefined ? o.myPriority : 1;
    oPri = o.otherPriority !== undefined ? o.otherPriority : 1;
    mUid = o.myUid !== undefined ? o.myUid : 0;
    oUid = o.otherUid !== undefined ? o.otherUid : 1;
    ttcMin = o.minTtcSec !== undefined ? o.minTtcSec : 2.2;
    heavy = !!o.isHeavy;
  } else {
    dsFree = downstreamFreeM;
    vLen = vehLenM;
    sGap = minStandGapM;
    cGap = conflictGapM;
    cSpd = conflictClosingSpeed;
    cPhys = !!conflictPhysicalBlocked;
    mPri = myPriority;
    oPri = otherPriority;
    mUid = myUid;
    oUid = otherUid;
    ttcMin = minTtcSec;
    heavy = !!isHeavy;
  }

  /* 1) Downstream capacity spillback guard (anti-box-blocking!) */
  const reqExitSpace = vLen + sGap;
  if (dsFree < reqExitSpace) {
    out.allowed = false;
    out.reason = 'downstream_full';
    out.safeStopDist = 0.4;
    return out;
  }
  /* 2) Physical occupancy guard: NEVER bypass a physically occupied conflict zone regardless of wait time! */
  if (cPhys) {
    out.allowed = false;
    out.reason = 'physical_occupied';
    out.safeStopDist = 0.35;
    return out;
  }
  /* 3) Safe gap acceptance (Time-To-Collision) for approaching cross/merge traffic */
  const reqTtc = heavy ? Math.max(ttcMin, 2.8) : ttcMin;
  if (cGap < 45 && cSpd > 0.3) {
    const ttc = cGap / cSpd;
    const otherWins = oPri > mPri || (oPri === mPri && oUid < mUid);
    if (ttc < reqTtc && otherWins) {
      out.allowed = false;
      out.reason = 'unsafe_gap_ttc';
      out.safeStopDist = Math.max(0.4, cGap * 0.25);
      return out;
    }
  }
  out.allowed = true;
  out.reason = 'clear';
  out.safeStopDist = 999;
  return out;
}

export function evaluateJunctionEntry(opts) {
  return evaluateJunctionEntryInto({ allowed: true, reason: 'clear', safeStopDist: 999 }, opts);
}

/* ============================================================================
   FOUNDATION 3: KINEMATIC INTELLIGENCE (Curvature, Jerk, Bicycle, Hitch, Fluid Gait)
   ============================================================================ */

/**
 * Zero-GC scratch variant of Curvature-Aware Speed Envelope.
 * Populates `out.kappa` and `out.vMax` enforcing `v_max = sqrt(aLatMax / |kappa|)`.
 */
export function computeCurvatureSpeedLimitInto(out, tx0, tz0, tx1, tz1, segDist, aLatMax = 2.6, vCap = 24.0) {
  const ds = Math.max(0.6, segDist);
  const dot = clamp(tx0 * tx1 + tz0 * tz1, -1, 1);
  const dTheta = Math.acos(dot);
  const kappa = dTheta / ds;
  if (kappa < 1e-4) {
    out.kappa = 0;
    out.vMax = vCap;
    return out;
  }
  out.kappa = kappa;
  out.vMax = Math.min(vCap, Math.sqrt(Math.max(0.5, aLatMax) / kappa));
  return out;
}

/**
 * Curvature-Aware Speed Envelope from 3 consecutive path samples `(p0, p1, p2)` or tangent turn angle.
 * Enforces physical centripetal lateral acceleration limit: `v_max = sqrt(aLatMax / |kappa|)`.
 */
export function computeCurvatureSpeedLimit(tx0, tz0, tx1, tz1, segDist, aLatMax = 2.6, vCap = 24.0) {
  return computeCurvatureSpeedLimitInto({ kappa: 0, vMax: vCap }, tx0, tz0, tx1, tz1, segDist, aLatMax, vCap);
}

/**
 * Jerk-Limited Longitudinal Acceleration Stepper (Road Vehicles & Trains).
 * Smoothly moves current acceleration `curAcc` toward desired acceleration `targetAcc`
 * subject to physical jerk bounds `[-jBrake, +jAccel]` (eliminates sudden infinite-jerk snaps!).
 * Emergency physical barrier flag bypasses comfort jerk limit ONLY to prevent physical collision.
 */
export function stepJerkLimitedAccel(curV, curAcc, targetAcc, dt, jAccel = 2.8, jBrake = 4.5, maxDecel = 7.5, emergency = false, out = {}) {
  const safeDt = clamp(dt, 1e-4, 0.25);
  /* Smooth brake-feathering as vehicle comes to a gentle rest (eliminates harsh head-nod stop jerk!) */
  const featheredTarget = (!emergency && curV < 0.75 && targetAcc < -1.4)
    ? Math.max(targetAcc, -(1.2 + curV * 3.8))
    : targetAcc;
  let nextAcc;
  if (emergency && featheredTarget < curAcc) {
    nextAcc = Math.max(-maxDecel, featheredTarget);
  } else {
    const da = featheredTarget - curAcc;
    const maxUp = jAccel * safeDt;
    const maxDn = jBrake * safeDt;
    nextAcc = clamp(curAcc + clamp(da, -maxDn, maxUp), -maxDecel, 4.5);
  }
  const jerk = (nextAcc - curAcc) / safeDt;
  const nextV = Math.max(0, curV + nextAcc * safeDt);
  const effAcc = (nextV <= 1e-4 && nextAcc < 0) ? 0 : nextAcc;

  out.v = nextV;
  out.acc = effAcc;
  out.jerk = jerk;
  return out;
}

/**
 * Kinematic Bicycle Wheelbase Steering + 2nd-Order Suspension + Motorcycle Lean + Wheel Rotation.
 * Guarantees realistic wheelbase turning radius, zero sideways crab-drifting, smooth suspension
 * dive/squat/roll, centripetal motorcycle banking, and displacement-locked wheel angular rotation!
 */
export function stepVehicleKinematics(vState, targetYaw, speed, acc, dt, kin = VEH_KINEMATICS.car, isMoto = false, latVel = 0, travel = undefined) {
  const safeDt = clamp(dt, 1e-4, 0.25);
  const wb = Math.max(1.0, kin.wheelbase || 2.68);
  const maxSteer = kin.maxSteer || 0.62;
  const curYaw = Number.isFinite(vState.yaw) ? vState.yaw : targetYaw;
  const dy = wrapAngleDelta(curYaw, targetYaw);

  /* Wheelbase-constrained steering angle delta and yaw rate omega = (v / L) * tan(delta) */
  const lookDist = Math.max(wb * 1.45, speed * 0.42 + wb);
  const steerDes = clamp(Math.atan2(2.0 * wb * Math.sin(clamp(dy, -1.35, 1.35)), lookDist), -maxSteer, maxSteer);
  const prevSteer = Number.isFinite(vState.steer) ? vState.steer : 0;
  const steerRate = isMoto ? 8.5 : 5.8;
  const nextSteer = prevSteer + (steerDes - prevSteer) * (1 - Math.exp(-steerRate * safeDt));

  let nextYaw;
  let yawRate;
  if (speed < 0.25) {
    /* Stationary / creeping: hold chassis heading cleanly (no spinning in place!) */
    nextYaw = curYaw;
    yawRate = 0;
  } else {
    const maxPhysOmega = (speed / wb) * Math.tan(maxSteer);
    /* Speed is already clamped upstream by curvature lookahead (2E) to sqrt(aLatMax / kappa);
       clamping yaw-rate below trajectory curvature here causes sideways crab-drifting on sharp kinks. */
    const omegaCmd = clamp((speed / wb) * Math.tan(nextSteer) + dy * 2.8, -maxPhysOmega, maxPhysOmega);
    const step = clamp(omegaCmd * safeDt, -Math.abs(dy) - 0.02, Math.abs(dy) + 0.02);
    /* Prevent overshoot past targetYaw */
    nextYaw = Math.abs(step) > Math.abs(dy) && Math.sign(step) === Math.sign(dy) ? targetYaw : (curYaw + step);
    yawRate = wrapAngleDelta(curYaw, nextYaw) / safeDt;
  }

  /* Centripetal acceleration a_lat = v * yawRate -> drives suspension body roll & motorcycle banking!
   * Sign convention (+X fwd, +Y up, +Z right): +rotZ pitches nose UP (squat on accel), -rotZ pitches nose DOWN (dive on braking)! */
  const aLat = speed * yawRate;
  const pTarget = clamp(acc * (isMoto ? 0.0085 : (wb > 4.2 ? 0.0075 : 0.0155)), -0.058, 0.058);
  const motoBank = isMoto
    ? clamp(-Math.atan2(aLat, 9.81) + clamp(latVel * 0.14, -0.22, 0.22), -0.52, 0.52)
    : clamp(aLat * (wb > 4.2 ? 0.0085 : 0.0125), -0.068, 0.068);

  const kS = isMoto ? 42.0 : 24.0;
  const kD = isMoto ? 11.5 : 7.2;
  const pit = Number.isFinite(vState.pit) ? vState.pit : 0;
  const pv = Number.isFinite(vState.pv) ? vState.pv : 0;
  const rol = Number.isFinite(vState.rol) ? vState.rol : 0;
  const rv = Number.isFinite(vState.rv) ? vState.rv : 0;

  /* Unconditionally stable exponential-damped semi-implicit harmonic suspension (zero 5 Hz Euler explosion!) */
  const subN = safeDt > 0.06 ? 2 : 1;
  const subDt = safeDt / subN;
  const dSub = Math.exp(-kD * subDt);
  let nextPit = pit, nextPv = pv, nextRol = rol, nextRv = rv;
  for (let si = 0; si < subN; si++) {
    nextPv = (nextPv + kS * (pTarget - nextPit) * subDt) * dSub;
    nextPit = clamp(nextPit + nextPv * subDt, -0.08, 0.08);
    nextRv = (nextRv + kS * (motoBank - nextRol) * subDt) * dSub;
    nextRol = clamp(nextRol + nextRv * subDt, isMoto ? -0.58 : -0.09, isMoto ? 0.58 : 0.09);
  }

  vState.yaw = nextYaw;
  vState.yawRate = yawRate;
  vState.steer = nextSteer;
  vState.pit = nextPit;
  vState.pv = nextPv;
  vState.rol = nextRol;
  vState.rv = nextRv;
  // Traffic defers rolling until contact and heading constraints are resolved.
  if (travel !== null) advanceWheel(vState, kin, travel ?? speed * safeDt);
  return vState;
}

export function advanceWheel(state, kin, distance) {
  const delta = distance / Math.max(0.18, kin.wheelR || 0.33);
  state.wheelPh = ((Number.isFinite(state.wheelPh) ? state.wheelPh : 0) + delta) % TWO_PI;
  return delta;
}

export function rollingDistance(dx, dz, prevYaw, yaw, slope) {
  const mid = prevYaw + wrapAngleDelta(prevYaw, yaw) * 0.5;
  const forward = dx * Math.cos(mid) - dz * Math.sin(mid);
  return slope ? forward / Math.cos(slope) : forward;
}

/**
 * Curvature-Continuous Nonholonomic Quintic S-Curve Lane Change & Curbside Pull-Over Integrator.
 * Strictly driven by forward arc-length `ds = speed * dt` (ZERO time-based sideways sliding!).
 * Guarantees:
 *   - Stationary vehicle (`speed <= 0.12 m/s`) has EXACTLY `0.0 m/s` lateral velocity!
 *   - C² smooth lateral offset `s(u) = 1 - u^3*(10 - 15u + 6u^2)` with zero curvature jump at endpoints.
 *   - Outputs exact lateral velocity `latVel` for physically coupled steering yaw & suspension roll.
 */
export function stepNonholonomicLaneChange(lcState, speed, dt) {
  const safeDt = clamp(dt, 1e-4, 0.25);
  if (!lcState || !lcState.active) return 0;
  const dist = Math.max(4.0, lcState.dist || 14.0);
  const fwd = Math.max(0, speed);
  if (fwd <= 0.12) {
    lcState.latVel = 0;
    return lcState.curOff || 0;
  }
  const prevOff = Number.isFinite(lcState.curOff) ? lcState.curOff : lcState.startOff;
  const nextU = clamp((lcState.u || 0) + (fwd * safeDt) / dist, 0, 1);
  lcState.u = nextU;
  /* C² quintic smoothstep: zero velocity & zero curvature at u=0 and u=1 */
  const ease = nextU * nextU * nextU * (10 + nextU * (-15 + 6 * nextU));
  const curOff = lcState.startOff + (lcState.endOff - lcState.startOff) * ease;
  lcState.curOff = curOff;
  lcState.latVel = (curOff - prevOff) / safeDt;
  if (nextU >= 1.0 - 1e-4) {
    lcState.active = false;
    lcState.curOff = lcState.endOff;
    lcState.latVel = 0;
  }
  return lcState.curOff;
}

/**
 * Kinematic Tractor-Trailer / Articulated Bus Hitch Model with Physical Fifth-Wheel / Turntable Pivot.
 * Integrates true hitch differential equation: dtheta_trailer/dt = (v / L_eff) * sin(theta_cab - theta_trailer)
 * around the real cab hitch point (`cabHitchOff` behind cab origin) + `trailerHitchOff` to trailer center,
 * with physical jackknife angle clamp (±52 deg).
 */
export function stepArticulatedTrailer(trailerYaw, cabX, cabZ, cabYaw, speed, dt, hitchLen = 9.0, out = {}, cabHitchOff = 0) {
  const safeDt = clamp(dt, 1e-4, 0.25);
  const cOff = clamp(cabHitchOff || 0, 0, hitchLen * 0.65);
  const tOff = Math.max(2.0, hitchLen - cOff);
  let curT = Number.isFinite(trailerYaw) ? trailerYaw : cabYaw;
  let diff = wrapAngleDelta(curT, cabYaw);
  const maxArtic = 0.90; // ~51.5 deg physical articulation stop
  if (Math.abs(diff) > maxArtic) {
    curT = cabYaw - Math.sign(diff) * maxArtic;
    diff = Math.sign(diff) * maxArtic;
  }
  const dTheta = (Math.max(0, speed) / tOff) * Math.sin(diff) * safeDt;
  const nextYaw = curT + dTheta;
  const finalDiff = wrapAngleDelta(nextYaw, cabYaw);
  const clampedYaw = Math.abs(finalDiff) > maxArtic ? (cabYaw - Math.sign(finalDiff) * maxArtic) : nextYaw;

  /* Physical fifth-wheel / bellows turntable joint behind cab center along cab heading */
  const cfx = Math.cos(cabYaw), cfz = -Math.sin(cabYaw);
  const hx = cabX - cfx * cOff;
  const hz = cabZ - cfz * cOff;
  /* Trailer center sits tOff behind the physical hitch along trailer heading */
  const tfx = Math.cos(clampedYaw), tfz = -Math.sin(clampedYaw);
  out.yaw = clampedYaw;
  out.hitchX = hx;
  out.hitchZ = hz;
  out.x = hx - tfx * tOff;
  out.z = hz - tfz * tOff;
  out.articAngle = wrapAngleDelta(clampedYaw, cabYaw);
  return out;
}

/**
 * Jerk-Limited Rail Vehicle Kinematics (KRL / MRT / LRT / KAI / ARS).
 * Smooth passenger-comfort traction & station braking with strict door-interlock safety!
 */
export function stepRailKinematics(rState, targetV, dt, doorOpen = 0, passengersCrossing = 0) {
  const safeDt = clamp(dt, 1e-4, 0.20);
  /* Hard door interlock: rail vehicle NEVER accelerates while doors are open or passengers cross threshold! */
  const interlock = doorOpen > 0.01 || passengersCrossing > 0;
  const effTargetV = interlock ? 0 : Math.max(0, targetV);
  const curV = Number.isFinite(rState.v) ? rState.v : 0;
  const curA = Number.isFinite(rState.acc) ? rState.acc : 0;
  const isBraking = effTargetV < curV - 0.02;
  const desAcc = clamp((effTargetV - curV) * (isBraking ? 2.5 : 1.45), -1.45, 0.95);
  const res = stepJerkLimitedAccel(curV, curA, desAcc, safeDt, isBraking ? 1.45 : 0.78, 0.95, 1.55, false, _railAccTmp);
  rState.v = res.v;
  rState.acc = res.acc;
  rState.jerk = res.jerk;
  return rState;
}
const _railAccTmp = { v: 0, acc: 0, jerk: 0 };

/**
 * LAYER 3: STRIDE-LOCKED FLUID HUMAN KINEMATICS & CONTINUOUS ANIMATION BLENDING.
 * Updates smooth velocity, acceleration/deceleration anticipation pitch, damped yaw, turning lean,
 * displacement-locked gait phase, and continuous blend weights for umbrella/hailing/boarding/sitting
 * so feet NEVER slide and posture transitions NEVER pop!
 */
export function stepHumanKinematics(kState, actualDisp, targetSpeed, targetYaw, dt, isJog = false, gestureTarget = null) {
  const safeDt = clamp(Number.isFinite(dt) ? dt : 0.016, 1e-4, 0.25);
  const safeTargetV = Number.isFinite(targetSpeed) ? Math.max(0, targetSpeed) : 0;
  const curV = Number.isFinite(kState.speed) ? kState.speed : 0;
  const prevAcc = Number.isFinite(kState.acc) ? kState.acc : 0;
  // Critically damped velocity tracking with soft brake feathering near standstill
  const rawDesAcc = (safeTargetV - curV) * 4.4 - prevAcc * 0.22;
  const desAcc = clamp((curV < 0.35 && safeTargetV < 0.05 && rawDesAcc < -1.4) ? Math.max(rawDesAcc, -(1.2 + curV * 4.5)) : rawDesAcc, -4.6, 3.4);
  /* Jerk-limited human acceleration for organic start anticipation & stop follow-through */
  const jLim = 11.5 * safeDt;
  const nextAcc = prevAcc + clamp(desAcc - prevAcc, -jLim, jLim);
  const nextV = Math.max(0, curV + nextAcc * safeDt);
  kState.speed = (nextV < 0.005 && safeTargetV < 0.01) ? 0 : nextV;
  kState.acc = (kState.speed <= 1e-4 && nextAcc < 0) ? 0 : nextAcc;

  /* Stride phase locked strictly to true physical displacement (1 step = PI rad = strideLen m) */
  const strideLen = isJog ? JOG_STRIDE_LEN_M : WALK_STRIDE_LEN_M;
  const ds = Math.max(0, Number.isFinite(actualDisp) ? actualDisp : 0);
  const instSpd = ds / safeDt;
  kState.stridePh = (Number.isFinite(kState.stridePh) ? kState.stridePh : 0) + (ds / strideLen) * Math.PI;
  kState.cadenceHz = instSpd < 0.04 ? 0 : (instSpd / (strideLen * 2));

  /* Heading yaw: shortest-arc, 180-deg branch-cut lock, angular-accel limit, and <0.12 m/s micro-deadband */
  const prevYaw = Number.isFinite(kState.yaw) ? kState.yaw : (Number.isFinite(targetYaw) ? targetYaw : 0);
  const safeTargetYaw = Number.isFinite(targetYaw) ? targetYaw : prevYaw;
  let dy = wrapAngleDelta(prevYaw, safeTargetYaw);
  const nearPi = Math.abs(Math.abs(dy) - Math.PI) < 0.30;
  if (nearPi) {
    const lockDir = (kState._turnDir === 1 || kState._turnDir === -1) ? kState._turnDir : (dy >= 0 ? 1 : -1);
    kState._turnDir = lockDir;
    if (dy * lockDir < 0) dy += lockDir * TWO_PI;
  } else {
    kState._turnDir = 0;
  }
  const slowNow = Math.max(kState.speed, instSpd) < 0.12;
  const allowIdleTurn = !!(gestureTarget && gestureTarget.allowIdleTurn);
  const prevYawRate = Number.isFinite(kState.yawRate) ? kState.yawRate : 0;
  let nextYaw = prevYaw;
  let yawRate = 0;
  if (Math.abs(dy) >= (slowNow && !allowIdleTurn ? 0.18 : 0.002)) {
    const yRate = slowNow ? 4.6 : 7.2;
    const maxYR = slowNow ? 3.4 : 5.6;
    const desiredYR = clamp(dy * yRate, -maxYR, maxYR);
    const maxYAcc = 28.0 * safeDt;
    yawRate = prevYawRate + clamp(desiredYR - prevYawRate, -maxYAcc, maxYAcc);
    let step = yawRate * safeDt;
    if (Math.abs(step) > Math.abs(dy) && step * dy > 0) {
      step = dy;
      yawRate = step / safeDt;
    }
    nextYaw = prevYaw + step;
    if (Math.abs(nextYaw) > 100.0) nextYaw -= Math.round(nextYaw / TWO_PI) * TWO_PI;
  } else {
    yawRate = prevYawRate * Math.exp(-16.0 * safeDt);
  }
  kState.yaw = nextYaw;
  kState.yawRate = yawRate;

  /* Continuous normalized locomotion blend [0..1.35] for zero animation popping */
  const targetMv = instSpd < 0.04 ? 0 : clamp(instSpd / 1.28, 0, isJog ? 1.35 : 1.15);
  const prevMv = Number.isFinite(kState.mvSmooth) ? kState.mvSmooth : 0;
  kState.mvSmooth = prevMv + (targetMv - prevMv) * (1 - Math.exp(-8.5 * safeDt));

  /* Lateral torso banking into turns (suppressed near standstill to avoid wobble) */
  const leanK = smoothstep(kState.speed, 0.18, 0.85) * kState.speed;
  const targetLean = clamp(yawRate * leanK * 0.068, -0.24, 0.24);
  const prevLean = Number.isFinite(kState.lean) ? kState.lean : 0;
  kState.lean = prevLean + (targetLean - prevLean) * (1 - Math.exp(-8.5 * safeDt));

  /* Forward anticipation on acceleration, backward follow-through on braking, plus uphill stair/ramp climb lean! */
  const slopeLean = (gestureTarget && Number.isFinite(gestureTarget.slope)) ? clamp(gestureTarget.slope * 0.24, -0.10, 0.14) : 0;
  const targetPitch = clamp(kState.acc * 0.036 + slopeLean, -0.15, 0.16);
  const prevPitch = Number.isFinite(kState.pitchLean) ? kState.pitchLean : 0;
  kState.pitchLean = prevPitch + (targetPitch - prevPitch) * (1 - Math.exp(-9.0 * safeDt));

  /* Continuous additive gesture blends (umbrella raise, hailing wave, boarding step-up) */
  if (gestureTarget) {
    const rate = 1 - Math.exp(-7.5 * safeDt);
    const hT = gestureTarget.hail ? 1 : 0;
    const bT = gestureTarget.board ? 1 : 0;
    kState.hailBlend = (kState.hailBlend || 0) + (hT - (kState.hailBlend || 0)) * rate;
    kState.boardBlend = (kState.boardBlend || 0) + (bT - (kState.boardBlend || 0)) * rate;
  }

  return kState;
}

/**
 * LAYER 3: NONHOLONOMIC MOTORCYCLE SUBLANE FILTERING EVALUATOR.
 * Strictly velocity-gated: a stopped motorcycle (`speed < 0.25 m/s`) NEVER crabs sideways (`latVel === 0`).
 * Lateral filtering only happens while rolling forward with safe lateral clearance (`|dLat/ds| <= 0.34`).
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
  const safeDt = clamp(dt, 1e-4, 0.25);
  let split = !!curSplit;
  let side = curSide >= 0 ? 1 : -1;

  /* Nonholonomic invariant: stopped or near-stopped bikes CANNOT slide sideways in place! */
  if (speed < 0.25) {
    out.split = split;
    out.side = side;
    out.lat = curLat;
    out.latVel = 0;
    return out;
  }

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

  const targetLat = split ? side * 1.44 : clamp(baseLaneLat || 0, -0.35, 0.35);
  /* Physical slip angle cap: lateral speed bounded by forward speed * tan(maxSlip ~ 19 deg) */
  const maxLatSpeed = Math.min(split ? 1.15 : 0.85, speed * 0.34);
  const maxStep = maxLatSpeed * safeDt;
  const rawDelta = (targetLat - curLat) * (1 - Math.exp(-Math.min(3.4, speed * 0.55) * safeDt));
  const nextLat = curLat + clamp(rawDelta, -maxStep, maxStep);
  const latVel = (nextLat - curLat) / safeDt;

  out.split = split;
  out.side = side;
  out.lat = nextLat;
  out.latVel = latVel;
  return out;
}

/* ============================================================================
   LAYER 4: CONTIGUOUS SoA TYPED-ARRAY 60/120Hz RENDER INTERPOLATION POOLS
   ============================================================================ */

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
    this.pPitch = new Float32Array(this.cap);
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
    this.cPitch = new Float32Array(this.cap);
    this.cScale = new Float32Array(this.cap);

    /* Appearance & continuous gesture metadata */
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
    seed, actM, rainGear, cr, cg, cb, ur = 0, ug = 0, ub = 0,
    ppitch = 0, cpitch = 0
  ) {
    const i = this.count;
    if (i >= this.cap) return -1;
    this.count = i + 1;
    this.pX[i] = px; this.pY[i] = py; this.pZ[i] = pz; this.pYaw[i] = pyaw;
    this.pMv[i] = pmv; this.pPh[i] = pph; this.pSit[i] = psit; this.pUmb[i] = pumb;
    this.pLean[i] = plean; this.pPitch[i] = ppitch; this.pScale[i] = pscale;

    this.cX[i] = cx; this.cY[i] = cy; this.cZ[i] = cz; this.cYaw[i] = cyaw;
    this.cMv[i] = cmv; this.cPh[i] = cph; this.cSit[i] = csit; this.cUmb[i] = cumb;
    this.cLean[i] = clean; this.cPitch[i] = cpitch; this.cScale[i] = cscale;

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
    out.pitch = this.pPitch[i] * ia + this.cPitch[i] * a;
    out.scale = this.pScale[i] * ia + this.cScale[i] * a;
    out.seed = this.seed[i];
    out.actM = this.actM[i];
    out.rainGear = this.rainGear[i];
    return out;
  }
}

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
    this.pWheel = new Float32Array(this.cap);
    this.pSteer = new Float32Array(this.cap);

    this.cX = new Float32Array(this.cap);
    this.cY = new Float32Array(this.cap);
    this.cZ = new Float32Array(this.cap);
    this.cYaw = new Float32Array(this.cap);
    this.cPit = new Float32Array(this.cap);
    this.cRol = new Float32Array(this.cap);
    this.cBrk = new Float32Array(this.cap);
    this.cWheel = new Float32Array(this.cap);
    this.cSteer = new Float32Array(this.cap);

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

    /* Rendering metadata */
    this.meshIdx = new Uint8Array(this.cap);
    this.vehTypeCode = new Uint8Array(this.cap);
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
    this.flags = new Uint8Array(this.cap);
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
    // Endpoints are one signed travel interval apart, not shortest-arc yaw.
    out.wheel = this.pWheel[i] * ia + this.cWheel[i] * a;
    out.steer = this.pSteer[i] * ia + this.cSteer[i] * a;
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
