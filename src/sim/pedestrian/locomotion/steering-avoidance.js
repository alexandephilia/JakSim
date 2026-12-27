/**
 * Multi-Lane Predictive Steering, Same-Direction Overtaking & Side-by-Side Buddy Formation
 * (`src/sim/pedestrian/locomotion/steering-avoidance.js`).
 *
 * Eliminates single-file conga lines & bilateral spin livelocks by:
 *   1. Spreading walkers naturally across wide sidewalks/plazas via per-agent `laneBias`
 *      scaled by local `smpNow.clearanceM` (emergent bidirectional lane formation).
 *   2. Performing genuine same-direction overtaking when a faster walker catches a slower
 *      leader (`speedDiff >= 0.22 m/s`, `d < 2.25 m`), biasing cleanly to the right passing
 *      lane with a 1.15 s sticky hysteresis lock + slight passing speed boost (`1.08x`).
 *   3. Forming natural side-by-side lateral spacing (`±0.82 m`) for paired buddy walkers
 *      instead of forcing companions to walk nose-to-tail.
 *   4. Enforcing deterministic ID-priority yielding in tight corridors (`clearanceM < 1.25 m`)
 *      and clamping steering to the forward hemisphere (`<= 68 deg`).
 */
import { clamp } from '../../unified-agent-kernel.js';
import { MIN_HUMAN_SEP_M } from '../contracts/states.js';

const _STAT_AVOID_TMP = { active: false, steerX: 0, steerZ: 0, minDist: Infinity, side: 0 };

export function computeSteerCommand(h, dirX, dirZ, smpNow, spatialHash, dt, out, buddyPed = null, localCrowdNav = null) {
  let sx = dirX;
  let sz = dirZ;
  let speedScale = 1.0;
  let yielding = false;

  // Indonesian keep-left lateral tangent: left of (dirX, dirZ) in (+X=East, +Z=South) is (dirZ, -dirX)
  const keepLeftX = dirZ, keepLeftZ = -dirX;
  const clearance = Number.isFinite(smpNow.clearanceM) ? smpNow.clearanceM : 1.5;

  // 1) Multi-lane sidewalk utilization + perpendicular SDF wall centering
  if (clearance < 0.72 && (smpNow.gradX !== 0 || smpNow.gradZ !== 0)) {
    const dot = smpNow.gradX * dirX + smpNow.gradZ * dirZ;
    const px = smpNow.gradX - dirX * dot;
    const pz = smpNow.gradZ - dirZ * dot;
    const w = (0.72 - clearance) * 0.78;
    sx += px * w;
    sz += pz * w;
  } else if (clearance > 1.45 && (h._passLockT || 0) <= 0) {
    // Spread across wide sidewalks/plazas without triggering narrow-corridor wall bounce
    const laneSlot = Number.isFinite(h.laneBias) ? h.laneBias : ((((h.id * 2654435761) >>> 24) / 255) * 1.15 - 0.35);
    const laneSpan = Math.min(0.45, (clearance - 1.25) * 0.26);
    const lanePull = laneSlot * laneSpan * 0.22;
    sx += keepLeftX * lanePull;
    sz += keepLeftZ * lanePull;
  }

  // 2) Natural side-by-side buddy formation (companions walk abreast ~0.82 m apart on wide walks!)
  if (buddyPed && buddyPed.active && buddyPed.st === h.st && clearance > 1.30) {
    const bdx = buddyPed.x - h.x;
    const bdz = buddyPed.z - h.z;
    const bd = Math.hypot(bdx, bdz);
    if (bd > 0.35 && bd < 4.5) {
      const latSigned = bdx * keepLeftX + bdz * keepLeftZ;
      const desiredLat = h.id < buddyPed.id ? -0.82 : 0.82;
      const latErr = clamp(desiredLat - latSigned, -1.2, 1.2);
      sx -= keepLeftX * latErr * 0.14;
      sz -= keepLeftZ * latErr * 0.14;
    }
  }

  // 3) O(1) Predictive Separation, Head-On Keep-Left Split & Same-Direction Overtaking
  let sepX = 0, sepZ = 0;
  let oncomingBlock = false;
  let overtaking = false;
  const tightCorridor = clearance < 1.25;
  const interactR = 2.25;
  const mySpd = Math.max(h.baseSpd || 1.25, h.speed || 0);
  const sideBias = (h._passLockT || 0) > 0 ? (h._passSide || 1) : 1;
  if ((h._passLockT || 0) > 0) h._passLockT = Math.max(0, h._passLockT - dt);

  spatialHash.forEachNeighbor(h.x, h.z, interactR, (q) => {
    if (q === h) return;
    if (Math.abs((q.y || 0) - (h.y || 0)) > 1.2) return;
    const rx = h.x - q.x, rz = h.z - q.z;
    const d2 = rx * rx + rz * rz;
    if (d2 < 1e-6) {
      const a = (h.id & 7) * 0.785;
      sepX += Math.cos(a) * 0.6;
      sepZ += Math.sin(a) * 0.6;
      return;
    }
    const d = Math.sqrt(d2);
    const invD = 1 / d;
    const nx = rx * invD, nz = rz * invD;
    const aheadDot = -(nx * dirX + nz * dirZ);
    const qvx = q.vx || 0, qvz = q.vz || 0;
    const qSpd = Math.hypot(qvx, qvz);
    const sameDirDot = qSpd > 0.15 ? ((qvx * dirX + qvz * dirZ) / qSpd) : 0;

    if (d < MIN_HUMAN_SEP_M * 1.15) {
      const hardW = 1.45 * clamp((MIN_HUMAN_SEP_M * 1.25 - d) / 0.45, 0.25, 1.5);
      sepX += (nx + keepLeftX * sideBias * 0.38) * hardW;
      sepZ += (nz + keepLeftZ * sideBias * 0.38) * hardW;
      return;
    }

    if (aheadDot > 0.35 && sameDirDot > 0.45 && (mySpd - qSpd) >= 0.22 && !tightCorridor && q !== buddyPed) {
      // Genuine same-direction overtaking: pull right (-keepLeft) around slower walker instead of tailgating!
      const latOfLeader = -rx * keepLeftX - rz * keepLeftZ;
      if (Math.abs(latOfLeader) < 0.78) {
        const overtakeSide = latOfLeader >= 0 ? -1 : 1; // pass on clear side (default right = -1)
        if ((h._passLockT || 0) <= 0) {
          h._passSide = overtakeSide;
          h._passLockT = 1.45;
        }
        const passW = clamp((2.25 - d) / 1.55, 0.20, 1.0) * 0.78;
        sepX += keepLeftX * (h._passSide || -1) * passW;
        sepZ += keepLeftZ * (h._passSide || -1) * passW;
        overtaking = true;
      }
      return;
    }

    if (d > 1.38) return;
    const pen = clamp((1.38 - d) / 1.38, 0, 1);
    if (aheadDot > 0.25) {
      const rvx = qvx - (h.vx || 0);
      const rvz = qvz - (h.vz || 0);
      const closing = (rx * rvx + rz * rvz) * invD;
      const headOn = (qvx * dirX + qvz * dirZ) < -0.15;
      if (headOn) {
        h._passSide = 1;
        h._passLockT = 1.1;
      }
      if (tightCorridor && headOn && d < 1.15) {
        if (h.id > q.id) {
          oncomingBlock = true;
          yielding = true;
          speedScale = Math.min(speedScale, 0.12);
          sepX += (keepLeftX * 0.78 + nx * 0.14) * pen;
          sepZ += (keepLeftZ * 0.78 + nz * 0.14) * pen;
        } else {
          sepX += (keepLeftX * 0.34) * pen;
          sepZ += (keepLeftZ * 0.34) * pen;
        }
      } else if (closing > -0.15) {
        sepX += (nx * 0.42 + keepLeftX * sideBias * 0.58) * pen * 0.85;
        sepZ += (nz * 0.42 + keepLeftZ * sideBias * 0.58) * pen * 0.85;
      }
    }
  });

  // 3b) Predictive tangential weave around poles, signs, nameplates, lamps, APILL posts, trees & fences
  if (localCrowdNav?.computeStaticAvoidance) {
    const av = localCrowdNav.computeStaticAvoidance(h.x, h.z, h.y ?? 0.24, dirX, dirZ, 2.05, 0.26, _STAT_AVOID_TMP);
    if (av.active) {
      sx += av.steerX;
      sz += av.steerZ;
      if (av.minDist < 0.95) speedScale = Math.min(speedScale, 0.86);
    }
  }

  if (overtaking && !oncomingBlock) speedScale = Math.max(speedScale, 1.08);
  h._isOvertaking = overtaking;
  out.yielding = yielding;

  sx += sepX;
  sz += sepZ;
  const sLen = Math.hypot(sx, sz) || 1;
  sx /= sLen;
  sz /= sLen;

  // Hard forward-hemisphere clamp (<= 68 deg from waypoint tangent -> NEVER pushes agent backwards!)
  const fwdAlign = sx * dirX + sz * dirZ;
  if (fwdAlign < 0.37) {
    const cross = dirX * sz - dirZ * sx;
    const sideSign = cross >= 0 ? 1 : -1;
    sx = dirX * 0.3746 - dirZ * (0.9272 * sideSign);
    sz = dirX * (0.9272 * sideSign) + dirZ * 0.3746;
  }

  // 4) Asymmetric smooth heading filter
  const smK = Math.min(1, dt * (oncomingBlock ? 5.5 : 8.5));
  h.smDirX += (sx - h.smDirX) * smK;
  h.smDirZ += (sz - h.smDirZ) * smK;
  const smL = Math.hypot(h.smDirX, h.smDirZ);
  if (smL > 0.18) {
    out.dirX = h.smDirX / smL;
    out.dirZ = h.smDirZ / smL;
  } else {
    out.dirX = sx;
    out.dirZ = sz;
  }
  out.speedScale = speedScale;
  return out;
}

// Pick an approach before the feet reach the obstruction. The motion
// committer still owns each step and validates vehicles and neighbours.
function unsafe(s,y){return !s.walkable || s.isBusway || s.isRoad || s.isCrosswalk || Math.abs(s.y-y)>.55;}
export function steerPastObstacle(h,nav,sim,ahead,tmp,out,dt){
  h._avoidTime=Math.max(0,(h._avoidTime||0)-dt);

  const dx=out.dirX,dz=out.dirZ;
  if(ahead.isCrosswalk || (!unsafe(ahead,h.y) &&
      !sim?.blocked?.(h.x+.75*dx,h.z+.75*dz,.25,h.y)))return;
  const first=h._avoidTime>0?h._avoidSide:((h.id&1)?1:-1);
  let best=-Infinity;
  for(const side of [first,-first]){
    const x=.6*dx-.8*side*dz,z=.6*dz+.8*side*dx;
    let score=side===first && h._avoidTime>0?.35:0;
    for(let i=1;i<=3;i++){
      const px=h.x+x*.38*i,pz=h.z+z*.38*i;
      nav.sample(px,pz,h.y,tmp);
      if(unsafe(tmp,h.y)||sim?.blocked?.(px,pz,.25,tmp.y)){score=-Infinity;break;}
      score+=Math.min(1,tmp.clearanceM??0);
    }
    if(score>best){
      best=score;
      out.dirX=x;out.dirZ=z;h._avoidSide=side;
    }
  }
  if(best>-Infinity){h._avoidTime=.65;out.speedScale*=.83;}
}
