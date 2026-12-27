import { ST_WALK_SURFACE } from '../contracts/states.js';

// Cruise only between waypoints. Never delay a door, queue, crossing or hazard.
export function isMacroCruise(h, disaster) {
  return !disaster && h.st === ST_WALK_SURFACE && !h._eventTask && !h.needsReplan
    && !h._physActive && !h._inVoidPull && !h._disintegrateT && h.wpIdx < h.wpLen
    && (h.wpX[h.wpIdx] - h.x) ** 2 + (h.wpZ[h.wpIdx] - h.z) ** 2 > 16;
}

export function stepCadence(h, tick, dt, cruise) {
  const period = cruise && dt > 0 ? Math.min(4, Math.max(1, Math.floor(0.200001 / dt))) : 1;
  const phase = (tick + h.id) % period;
  const elapsed = (h._macroDt || 0) + dt;
  if (phase && h._posePeriod === period && elapsed + dt <= 0.200001) {
    h._macroDt = elapsed;
    return phase;
  }
  // Enter a new interpolation period only on its first phase.
  h._posePeriod = phase ? 1 : period;
  h._lastStepDt = elapsed;
  h._macroDt = 0;
  return 0;
}
