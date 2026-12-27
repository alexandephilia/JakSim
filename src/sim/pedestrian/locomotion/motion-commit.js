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
  INTENT_EVACUATE,
  MAX_STEP_SPEED_MPS,
} from '../contracts/states.js';

export function createMotionCommitter({ ctx, navWorld, localCrowdNav, spatialHash, stats }) {
  const _smpNow  = { walkable: false, surf: 0, y: 0.24, clearanceM: 0, gradX: 0, gradZ: 0, isBusway: false, isRoad: false, isCrosswalk: false, isElevated: false };
  const _smpNext = { walkable: false, surf: 0, y: 0.24, clearanceM: 0, gradX: 0, gradZ: 0, isBusway: false, isRoad: false, isCrosswalk: false, isElevated: false };
  const _vehTmp  = { hit: false, x: 0, z: 0, vehSpeed: 0, pushX: 0, pushZ: 0 };
  const _obsTmp  = { hit: false, nx: 0, nz: 0, pen: 0, kind: 0, r: 0 };
  const _obsCur  = { hit: false, nx: 0, nz: 0, pen: 0, kind: 0, r: 0 };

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

    // Steering can reverse at a new goal or after a bypass. Turn from the
    // last committed direction, including across ticks with zero velocity.
    const walking=h.intentKind!==INTENT_EVACUATE;
    if(walking && h._travelX!=null){
      const dot=h._travelX*dirX+h._travelZ*dirZ;
      const limit=Math.min(1.3,dt*7.5);
      if(dot<Math.cos(limit)){
        const cross=h._travelX*dirZ-h._travelZ*dirX;
        const side=Math.abs(cross)<.04?(h.dodgeSide||1):Math.sign(cross);
        const c=Math.cos(limit), s=side*Math.sin(limit);
        dirX=c*h._travelX-s*h._travelZ;dirZ=s*h._travelX+c*h._travelZ;
      }
    }
    const _tryCand = (ux, uz, scaleStep = 1.0, pivot=false) => {
      const fwdDot = ux * dirX + uz * dirZ;
      // HARD ZERO-RUBBER-BANDING INVARIANT: never accept a backwards or >= 76-deg reverse step!
      if (!pivot && fwdDot < 0.24) return false;
      if(!pivot && walking && h._travelX!=null && ux*h._travelX+uz*h._travelZ<0)return false;
      const sd = stepD * scaleStep;
      const nx = h.x + ux * sd;
      const nz = h.z + uz * sd;
      if (!navWorld.isInCertifiedRegion(nx, nz)) return false;

      navWorld.sample(nx, nz, h.y, _smpNext);
      const exiting = h._roadExit && h._escapePath && h.intentKind===INTENT_EVACUATE && h.wpIdx<h.wpLen;
      if (!_smpNext.walkable && !(exiting && _smpNext.isRoad)) return false;
      if (_smpNext.surf === SURF_FORBIDDEN_BUSWAY || _smpNext.surf === SURF_SOLID || _smpNext.surf === SURF_VOID) return false;
      if (_smpNext.surf === SURF_CARRIAGEWAY) {
        if(!exiting) return false;
        navWorld.sample(h.x,h.z,h.y,_smpNow);
        if(!_smpNow.isRoad || (h.wpX[h.wpIdx]-h.x)*ux+(h.wpZ[h.wpIdx]-h.z)*uz<=sd*.5) return false;
      }
      if (_smpNext.surf === SURF_CROSSWALK && !allowCrosswalk) return false;
      if (Math.abs(_smpNext.y - h.y) > 0.72) return false;
      const sim = ctx?.disaster;
      if (sim?.blocked?.(nx,nz,.22,_smpNext.y)
          && !sim.blocked(h.x,h.z,.22,h.y)) return false;

      // Reject stepping into any live moving/stopped vehicle OBB
      if (localCrowdNav?.queryVehicleBlock) {
        const vb = localCrowdNav.queryVehicleBlock(nx, nz, h.y, 0.45, _vehTmp);
        if (vb && vb.hit) return false;
      }

      // Enforce exact continuous non-penetration for poles, signs, nameplates, lamps, APILL posts, trees & fences!
      if (localCrowdNav?.queryStaticObstacle) {
        const ob = localCrowdNav.queryStaticObstacle(nx, nz, h.y, 0.24, _obsTmp);
        if (ob && ob.hit) {
          // Allow stepping OUT if the citizen spawned/was pushed slightly inside an obstacle margin
          const curOb = localCrowdNav.queryStaticObstacle(h.x, h.z, h.y, 0.24, _obsCur);
          if (!curOb.hit || ob.pen >= curOb.pen - 0.01) return false;
        }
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
      if (!pivot) h.turnAccum += Math.abs(signedDYaw);
      else h.turnAccum += Math.abs(signedDYaw) * 0.25;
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
      h._moveX=h._travelX=walking?ux:null;h._moveZ=h._travelZ=walking?uz:null;
      return true;
    };

    if(walking && h._moveX!=null && h._moveX*dirX+h._moveZ*dirZ<0){
      const side=Math.sign(h._moveX*dirZ-h._moveZ*dirX)||h.dodgeSide||1;
      const x=-side*h._moveZ,z=side*h._moveX;
      if(_tryCand(x,z,.45,true)||_tryCand(-x,-z,.45,true))return true;
    }
    if (_tryCand(dirX, dirZ, 1.0)) return true;

    // Exact tangential surface slide past poles, signs, trees & fence corners before angular fallback!
    if (_obsTmp.hit) {
      const nx = _obsTmp.nx, nz = _obsTmp.nz;
      let tx = -nz, tz = nx;
      if (tx * dirX + tz * dirZ < 0) { tx = -tx; tz = -tz; }
      const slX = tx * 0.90 + nx * 0.22, slZ = tz * 0.90 + nz * 0.22;
      const slL = Math.hypot(slX, slZ) || 1;
      if (_tryCand(slX / slL, slZ / slL, 0.88, true)) return true;
      if (_tryCand(-tx * 0.90 + nx * 0.22, -tz * 0.90 + nz * 0.22, 0.78, true)) return true;
    }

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

    if (stats) stats.stepRejects++;
    if(walking && h._travelX!=null){
      h._travelX=dirX;h._travelZ=dirZ;
      h.yaw=stepDampedYaw(h.yaw,Math.atan2(-dirZ,dirX),dt,6.2);
    }
    h.vx = 0; h.vz = 0; h.speed = 0; h.yawRate = 0;
    return false;
  }

  return { commitStep };
}
