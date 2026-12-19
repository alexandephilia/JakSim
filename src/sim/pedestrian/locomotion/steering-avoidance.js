/**
 * Zero-Spin Predictive Steering & Deterministic Right-of-Way Avoidance.
 *
 * Eliminates oscillation / livelock spins in narrow sidewalks & gates by:
 *   1. Applying SDF curb centering strictly PERPENDICULAR to the goal tangent (never fighting forward motion).
 *   2. Computing predictive ORCA-style neighbor repulsion with right-hand passing bias.
 *   3. Enforcing a deterministic ID-priority yield rule in tight corridors (`clearanceM < 1.25 m`)
 *      so oncoming agents smoothly pass single-file instead of head-on deadlocking or spinning!
 */
import { clamp } from '../../unified-agent-kernel.js';
import { MIN_HUMAN_SEP_M } from '../contracts/states.js';

export function computeSteerCommand(h, dirX, dirZ, smpNow, spatialHash, dt, out) {
  let sx = dirX;
  let sz = dirZ;
  let speedScale = 1.0;

  // 1) Perpendicular-only SDF curb/wall centering (keeps humans centered without opposing forward progress)
  if (smpNow.clearanceM < 0.72 && (smpNow.gradX !== 0 || smpNow.gradZ !== 0)) {
    const dot = smpNow.gradX * dirX + smpNow.gradZ * dirZ;
    // Project gradient onto perpendicular of travel direction
    const px = smpNow.gradX - dirX * dot;
    const pz = smpNow.gradZ - dirZ * dot;
    const w = (0.72 - smpNow.clearanceM) * 0.78;
    sx += px * w;
    sz += pz * w;
  }

  // 2) O(1) Predictive Human-Human Separation + Narrow Corridor Right-of-Way Yield
  let sepX = 0, sepZ = 0;
  let oncomingBlock = false;
  const tightCorridor = smpNow.clearanceM < 1.25;
  const interactR = 1.35;

  spatialHash.forEachNeighbor(h.x, h.z, interactR, (q) => {
    if (q === h) return;
    if (Math.abs((q.y || 0) - (h.y || 0)) > 1.2) return;
    const rx = h.x - q.x, rz = h.z - q.z;
    const d2 = rx * rx + rz * rz;
    if (d2 < 1e-6) {
      // Exact tie break deterministically by id
      const a = (h.id & 7) * 0.785;
      sepX += Math.cos(a) * 0.6;
      sepZ += Math.sin(a) * 0.6;
      return;
    }
    const d = Math.sqrt(d2);
    const invD = 1 / d;
    const nx = rx * invD, nz = rz * invD;
    // Is neighbor in front of us?
    const aheadDot = -(nx * dirX + nz * dirZ);
    const pen = clamp((interactR - d) / interactR, 0, 1);

    if (d < MIN_HUMAN_SEP_M * 1.15) {
      // Strong immediate personal-space separation (physical occupancy guarantee!)
      const hardW = 1.45 * clamp((MIN_HUMAN_SEP_M * 1.25 - d) / 0.45, 0.25, 1.5);
      sepX += (nx + nz * 0.35) * hardW;
      sepZ += (nz - nx * 0.35) * hardW;
    } else if (aheadDot > 0.25) {
      // Predictive passing: steer consistently right-hand (Indonesian convention)
      const rvx = (q.vx || 0) - (h.vx || 0);
      const rvz = (q.vz || 0) - (h.vz || 0);
      const closing = (rx * rvx + rz * rvz) * invD; // > 0 means approaching
      const headOn = ((q.vx || 0) * dirX + (q.vz || 0) * dirZ) < -0.15;
      if (tightCorridor && headOn && d < 1.15) {
        // Deterministic ID tie-breaker: higher ID yields speed and steps right cleanly
        if (h.id > q.id) {
          oncomingBlock = true;
          speedScale = Math.min(speedScale, 0.38);
          sepX += (nz * 0.75 + nx * 0.25) * pen;
          sepZ += (-nx * 0.75 + nz * 0.25) * pen;
        } else {
          sepX += (nz * 0.32) * pen;
          sepZ += (-nx * 0.32) * pen;
        }
      } else if (closing > -0.15) {
        sepX += (nx * 0.45 + nz * 0.55) * pen * 0.85;
        sepZ += (nz * 0.45 - nx * 0.55) * pen * 0.85;
      }
    }
  });

  sx += sepX;
  sz += sepZ;
  let sLen = Math.hypot(sx, sz) || 1;
  sx /= sLen;
  sz /= sLen;

  // Hard forward-hemisphere clamp (<= 68 deg from waypoint tangent -> NEVER pushes agent backwards!)
  const fwdAlign = sx * dirX + sz * dirZ;
  if (fwdAlign < 0.37) {
    const cross = dirX * sz - dirZ * sx;
    const sideSign = cross >= 0 ? 1 : -1;
    // Rotate (dirX, dirZ) by +/- 68 deg (cos=0.3746, sin=0.9272)
    sx = dirX * 0.3746 - dirZ * (0.9272 * sideSign);
    sz = dirX * (0.9272 * sideSign) + dirZ * 0.3746;
  }

  // 3) Asymmetric smooth heading filter (fast recovery toward goal, damped against jitter)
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
