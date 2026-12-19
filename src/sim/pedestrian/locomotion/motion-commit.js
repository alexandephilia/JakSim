/**
 * Single Motion Commit Authority (Locomotion Subsystem).
 *
 * The ONLY function allowed to mutate an outdoor pedestrian's `(x, y, z, yaw, vx, vz)`.
 * Enforces by construction:
 *   1. Certified-region containment
 *   2. Hard rendered-surface exclusion (0 busway, 0 solid, 0 uncrossed carriageway)
 *   3. Live vehicle OBB collision avoidance
 *   4. Hard physical occupancy (human-human non-penetration >= MIN_HUMAN_SEP_M)
 *   5. Spatial continuity (step clamped <= MAX_STEP_SPEED_MPS * dt)
 *   6. Committed single-side tangential steering (prevents spin/oscillation)
 */
import { stepDampedYaw } from '../../unified-agent-kernel.js';
import {
  SURF_VOID,
  SURF_SOLID,
  SURF_FORBIDDEN_BUSWAY,
  SURF_CARRIAGEWAY,
  SURF_CROSSWALK,
  MIN_HUMAN_SEP_M,
  MAX_STEP_SPEED_MPS,
} from '../contracts/states.js';

export function createMotionCommitter({ navWorld, localCrowdNav, spatialHash, stats }) {
  const _smpNow  = { walkable: false, surf: 0, y: 0.24, clearanceM: 0, gradX: 0, gradZ: 0, isBusway: false, isRoad: false, isCrosswalk: false, isElevated: false };
  const _smpNext = { walkable: false, surf: 0, y: 0.24, clearanceM: 0, gradX: 0, gradZ: 0, isBusway: false, isRoad: false, isCrosswalk: false, isElevated: false };
  const _vehTmp  = { hit: false, x: 0, z: 0, vehSpeed: 0, pushX: 0, pushZ: 0 };

  function commitStep(h, dirX, dirZ, wantSpeed, dt, allowCrosswalk) {
    if (h.dodgeLockT > 0) h.dodgeLockT = Math.max(0, h.dodgeLockT - dt);
    h._lastStepFwdDot = 0;
    h._lastStepDist = 0;
    h._lastStepDy = 0;

    const safeSpeed = Math.min(MAX_STEP_SPEED_MPS, Math.max(0, wantSpeed));
    const stepD = Math.min(0.42, safeSpeed * dt);
    if (stepD <= 1e-5) {
      h.vx = 0; h.vz = 0; h.speed = 0; h.yawRate = 0;
      return true;
    }

    const _tryCand = (ux, uz, scaleStep = 1.0) => {
      const fwdDot = ux * dirX + uz * dirZ;
      // HARD ZERO-RUBBER-BANDING INVARIANT: never accept a backwards or >= 76-deg reverse step!
      if (fwdDot < 0.24) return false;
      const sd = stepD * scaleStep;
      const nx = h.x + ux * sd;
      const nz = h.z + uz * sd;
      if (!navWorld.isInCertifiedRegion(nx, nz)) return false;

      navWorld.sample(nx, nz, h.y, _smpNext);
      if (!_smpNext.walkable) return false;
      if (_smpNext.surf === SURF_FORBIDDEN_BUSWAY || _smpNext.surf === SURF_SOLID || _smpNext.surf === SURF_VOID) return false;
      if (_smpNext.surf === SURF_CARRIAGEWAY) return false;
      if (_smpNext.surf === SURF_CROSSWALK && !allowCrosswalk) return false;
      if (Math.abs(_smpNext.y - h.y) > 0.72) return false;

      // Reject stepping into any live moving/stopped vehicle OBB
      if (localCrowdNav?.queryVehicleBlock) {
        const vb = localCrowdNav.queryVehicleBlock(nx, nz, h.y, 0.45, _vehTmp);
        if (vb && vb.hit) return false;
      }

      // Enforce hard Physical Occupancy (no human-human body penetration!)
      if (spatialHash && spatialHash.hasBodyCollision(h, nx, nz, _smpNext.y, MIN_HUMAN_SEP_M)) {
        return false;
      }

      const targetYaw = Math.atan2(-uz, ux);
      const prevYaw = h.yaw;
      const newYaw = stepDampedYaw(prevYaw, targetYaw, dt, 6.2);
      let signedDYaw = newYaw - prevYaw;
      if (signedDYaw > Math.PI) signedDYaw -= Math.PI * 2;
      else if (signedDYaw < -Math.PI) signedDYaw += Math.PI * 2;
      h.turnAccum += Math.abs(signedDYaw);
      const prevY = h.y;
      const nextY = prevY + (_smpNext.y - prevY) * Math.min(1, dt * 14.0);
      h.x = nx;
      h.z = nz;
      h.y = nextY;
      h.yaw = newYaw;
      h.yawRate = signedDYaw / Math.max(dt, 1e-3);
      h.vx = (ux * sd) / Math.max(dt, 1e-3);
      h.vz = (uz * sd) / Math.max(dt, 1e-3);
      h.speed = sd / Math.max(dt, 1e-3);
      h._lastStepDist = sd;
      h._lastStepDy = nextY - prevY;
      h._lastStepFwdDot = fwdDot;
      return true;
    };

    if (_tryCand(dirX, dirZ, 1.0)) return true;

    // Committed single-side tangential bypass with 1.4s hysteresis lock (kills left-right ping-pong!)
    const sd = h.dodgeSide || 1;
    const primaryAngles = [0.36 * sd, 0.72 * sd, 1.08 * sd];
    for (let i = 0; i < primaryAngles.length; i++) {
      const ca = Math.cos(primaryAngles[i]), sa = Math.sin(primaryAngles[i]);
      const ux = dirX * ca - dirZ * sa;
      const uz = dirX * sa + dirZ * ca;
      if (_tryCand(ux, uz, 0.90)) {
        h.dodgeLockT = Math.max(h.dodgeLockT || 0, 1.4);
        return true;
      }
    }
    if (!(h.dodgeLockT > 0)) {
      const altAngles = [-0.36 * sd, -0.72 * sd, -1.08 * sd];
      for (let i = 0; i < altAngles.length; i++) {
        const ca = Math.cos(altAngles[i]), sa = Math.sin(altAngles[i]);
        const ux = dirX * ca - dirZ * sa;
        const uz = dirX * sa + dirZ * ca;
        if (_tryCand(ux, uz, 0.85)) {
          h.dodgeSide = -sd;
          h.dodgeLockT = 1.4;
          return true;
        }
      }
    }

    // Polite stationary yield halt (NEVER step backwards along SDF gradient -> zero rubber-banding!)
    if (stats) stats.stepRejects++;
    h.vx = 0; h.vz = 0; h.speed = 0; h.yawRate = 0;
    return false;
  }

  return { commitStep };
}
