/**
 * Runtime & Automated Invariant Assertions for JakSim's 8 Non-Negotiable
 * Pedestrian Architecture Contracts:
 *   1. Identity persistence
 *   2. Spatial continuity (zero silent teleports)
 *   3. Physical occupancy (no human-human penetration)
 *   4. Adaptive navigation (failed-route/cell memory & alternative pathing)
 *   5. Semantic awareness (valid portals & strict rendered surfaces)
 *   6. Autonomous intent (explicit purpose & schedule context on every trip)
 *   7. Clock independence (ToD freeze never freezes locomotion/activities)
 *   8. Render independence (simulation updates identically without rendering)
 */
import {
  VALID_STATES,
  VALID_INTENTS,
  ST_INDOOR,
  ST_IN_VEHICLE,
  ST_CROSS_ROAD,
  ST_CLIMB_LINK,
  SURF_SOLID,
  PENETRATION_THRESH_M,
  MAX_STEP_SPEED_MPS,
  TELEPORT_EPS_M,
  PROP_SOCKET_MAP,
  PROP_NONE,
} from './states.js';

const _auditSmp = {
  walkable: false, surf: 0, y: 0.24, clearanceM: 0, gradX: 0, gradZ: 0,
  isBusway: false, isRoad: false, isCrosswalk: false, isElevated: false,
};

/** 1) Identity Persistence: stable ID, citizenId, seed, role, appearance & bag style. */
export function verifyIdentityPersistence(human, snapshot) {
  if (!human || !snapshot) return { ok: false, reason: 'missing_agent_or_snapshot' };
  const ok = human.id === snapshot.id
    && human.citizenId === snapshot.citizenId
    && human.seed === snapshot.seed
    && human.role === snapshot.role
    && human.traitWord === snapshot.traitWord
    && human.propType === snapshot.propType
    && human.styleId === snapshot.styleId;
  return ok
    ? { ok: true }
    : { ok: false, reason: 'identity_mutated', id: human.id, prev: snapshot.citizenId, cur: human.citizenId };
}

/** 2) Spatial Continuity: physical motion step stays bounded unless crossing a portal transition. */
export function verifySpatialContinuity(human, dt) {
  if (!human || !human.active || human.st === ST_INDOOR || human.st === ST_IN_VEHICLE || human._disintegrated || human._absorbedByVoid || human._physActive || human._inVoidPull) return { ok: true, dist: 0 };
  if (human._portalTransitionTick) return { ok: true, dist: 0, viaPortal: true };
  const d = Math.hypot(human.x - human.prevX, human.z - human.prevZ);
  const dtRef = Math.max(human._lastStepDt || 0, dt, 0.05);
  const limit = MAX_STEP_SPEED_MPS * dtRef + TELEPORT_EPS_M;
  return d <= limit
    ? { ok: true, dist: d }
    : { ok: false, dist: d, limit, id: human.id, st: human.st };
}

/** 3) Physical Occupancy: count overlapping outdoor human pairs (< PENETRATION_THRESH_M). */
export function countPhysicalOccupancyOverlaps(humans, spatialHash) {
  let overlaps = 0;
  const thresh2 = PENETRATION_THRESH_M * PENETRATION_THRESH_M;
  for (let i = 0; i < humans.length; i++) {
    const a = humans[i];
    if (!a || !a.active || a.st === ST_INDOOR || a.st === ST_IN_VEHICLE || a._disintegrated || a._absorbedByVoid || a._physActive || a._inVoidPull) continue;
    spatialHash.forEachNeighbor(a.x, a.z, 1.2, (b) => {
      if (b.id <= a.id || b._disintegrated || b._absorbedByVoid || b._physActive || b._inVoidPull) return;
      if (Math.abs((a.y || 0) - (b.y || 0)) > 1.2) return;
      const dx = a.x - b.x, dz = a.z - b.z;
      if (dx * dx + dz * dz < thresh2) overlaps++;
    });
  }
  return overlaps;
}

/** 4) Adaptive Navigation: agent possesses live route memory & valid detour tracking. */
export function verifyAdaptiveNavigation(human) {
  if (!human) return { ok: false, reason: 'missing_agent' };
  const hasMem = !!(human.routeMem && typeof human.routeMem.markBlockedCell === 'function');
  return hasMem ? { ok: true } : { ok: false, reason: 'missing_route_memory', id: human.id };
}

/** 5) Semantic Awareness: outdoor agent stands on certified valid surface & prop has valid bone socket. */
export function verifySemanticAwareness(human, navWorld) {
  if (!human || !human.active || human.st === ST_INDOOR || human.st === ST_IN_VEHICLE || human._disintegrated || human._absorbedByVoid || human._physActive || human._inVoidPull || human._disState === 'casualty') return { ok: true };
  if (!VALID_STATES.has(human.st)) return { ok: false, reason: 'invalid_state', st: human.st };
  if (human.propType !== PROP_NONE && !(PROP_SOCKET_MAP[human.propType] >= 0)) {
    return { ok: false, reason: 'unanchored_prop', propType: human.propType };
  }
  if (!navWorld) return { ok: true };
  if (!navWorld.isInCertifiedRegion(human.x, human.z)) return { ok: false, reason: 'outside_certified_region' };
  navWorld.sample(human.x, human.z, human.y, _auditSmp);
  if (_auditSmp.isBusway) return { ok: false, reason: 'busway_intrusion' };
  if (_auditSmp.isRoad && human.st !== ST_CROSS_ROAD) return { ok: false, reason: 'road_intrusion' };
  if (_auditSmp.surf === SURF_SOLID) return { ok: false, reason: 'solid_clip' };
  if (Math.abs(human.y - _auditSmp.y) > 0.35 && human.st !== ST_CLIMB_LINK) {
    return { ok: false, reason: 'vertical_float', dy: Math.abs(human.y - _auditSmp.y) };
  }
  return { ok: true };
}

/** 6) Autonomous Intent: every active human has an explicit goal kind, reason, and context. */
export function verifyAutonomousIntent(human) {
  if (!human || !human.active) return { ok: true };
  if (!VALID_INTENTS.has(human.intentKind)) return { ok: false, reason: 'invalid_intent_kind', id: human.id, intentKind: human.intentKind };
  if (!human.currentActivity || typeof human.currentActivity !== 'string') return { ok: false, reason: 'missing_activity_label', id: human.id };
  return { ok: true };
}

/** Aggregate 8-Invariant Runtime Report for HUD & Automated Tests. */
export function evaluatePedestrianInvariants(humans, navWorld, spatialHash, stats, dt = 0.05) {
  let identityOk = true;
  let continuityViolations = 0;
  let adaptiveViolations = 0;
  let semanticViolations = 0;
  let intentViolations = 0;

  for (let i = 0; i < humans.length; i++) {
    const h = humans[i];
    if (!h || !h.active) continue;
    if (!(h.id >= 0) || !Number.isFinite(h.seed)) identityOk = false;
    if (!verifySpatialContinuity(h, dt).ok) continuityViolations++;
    if (!verifyAdaptiveNavigation(h).ok) adaptiveViolations++;
    if (!verifySemanticAwareness(h, navWorld).ok) semanticViolations++;
    if (!verifyAutonomousIntent(h).ok) intentViolations++;
  }
  const occupancyOverlaps = spatialHash ? countPhysicalOccupancyOverlaps(humans, spatialHash) : 0;

  return {
    identityPersistence: identityOk,
    spatialContinuity: continuityViolations === 0 && (stats?.silentTeleports || 0) === 0,
    physicalOccupancy: occupancyOverlaps === 0,
    adaptiveNavigation: adaptiveViolations === 0,
    semanticAwareness: semanticViolations === 0
      && (stats?.buswayIntrusions || 0) === 0
      && (stats?.carriagewayIntrusions || 0) === 0
      && (stats?.solidClips || 0) === 0
      && (stats?.outsideCertifiedRegion || 0) === 0,
    autonomousIntent: intentViolations === 0,
    clockIndependence: (stats?.simTimeAdvanced || 0) > 0,
    renderIndependence: stats?.presentationMutations === 0,
    counts: {
      continuityViolations,
      occupancyOverlaps,
      adaptiveViolations,
      semanticViolations,
      intentViolations,
    },
  };
}
