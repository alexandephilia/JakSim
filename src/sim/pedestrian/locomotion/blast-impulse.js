import { clamp } from '../../unified-agent-kernel.js';
import { HEALTH_CASUALTY } from '../../citizen-ledger.js';

export function impactHash(seed, salt) {
  let x = ((seed >>> 0) ^ Math.imul(salt >>> 0, 0x9e3779b9)) >>> 0;
  x = (x ^ (x >>> 13)) >>> 0;
  x = Math.imul(x, 0x27d4eb2d) >>> 0;
  x = (x ^ (x >>> 15)) >>> 0;
  return (x & 0xFFFF) / 65536.0;
}

// Multiple pressure fronts can overtake one another. Remember the most
// recent sources so switching dominant A -> B -> A cannot launch twice.
export function applyBlastImpulse(h, haz, overP, isNuke, stats) {
  const blastKey = haz?.blastId ?? haz?.eventId ?? 'ev';
  const isRift = typeof blastKey === 'string' && blastKey.startsWith('rift:');
  if (!isRift && overP >= .24 && h._lastBlastKey !== blastKey && h._priorBlastKey !== blastKey &&
      h._thirdBlastKey !== blastKey && h._fourthBlastKey !== blastKey) {
    h._fourthBlastKey=h._thirdBlastKey; h._thirdBlastKey=h._priorBlastKey; h._priorBlastKey=h._lastBlastKey;
    h._lastBlastKey = blastKey;
    h._reflexKey=blastKey; h._reflexT=0;
    const srcX = Number.isFinite(haz?.blastX) ? haz.blastX : Number.isFinite(haz?.sourceX) ? haz.sourceX : h.x - 10;
    const srcZ = Number.isFinite(haz?.blastZ) ? haz.blastZ : Number.isFinite(haz?.sourceZ) ? haz.sourceZ : h.z;
    const dx = h.x - srcX, dz = h.z - srcZ;
    const dl = Math.hypot(dx, dz) || 1;
    const ax = dx / dl, az = dz / dl;
    const r0 = impactHash(h.seed || h.id || 1, 71);
    const r1 = impactHash(h.seed || h.id || 1, 97);
    const hSpd = isNuke
      ? clamp(6.0 + overP * 24.0 * (0.8 + r0 * 0.4), 6.0, 28.0)
      : clamp(4.5 + overP * 14.0 * (0.8 + r0 * 0.4), 4.5, 16.0);
    const vSpd = clamp(2.8 + overP * 6.8 * (0.75 + r1 * 0.5), 2.8, 10.5);
    const scale = h.healthState===HEALTH_CASUALTY && !h._physActive ? .62 : 1;
    const vx = h._physActive ? h._physVx : h.vx || 0;
    const vy = h._physActive ? h._physVy : 0;
    const vz = h._physActive ? h._physVz : h.vz || 0;
    h._physActive = true;
    h._physVx = clamp(vx + ax*hSpd*scale,-38,38);
    h._physVz = clamp(vz + az*hSpd*scale,-38,38);
    h._physVy = clamp(vy + vSpd*scale,-40,17);
    h._kickX=h._physVx-vx; h._kickY=h._physVy-vy; h._kickZ=h._physVz-vz;
    h._physBounces = 0;
    h._physLethal ||= overP >= .42;
    if (overP >= .42) h._injuryCause='blast';
    h._spinPitch = (r0 > 0.5 ? 1 : -1) * (4.2 + overP * 5.2);
    h._spinRoll  = (r1 > 0.5 ? 1 : -1) * (3.0 + overP * 4.0);
    h._charAmt = Math.max(h._charAmt || 0, clamp(overP * 0.55, 0, 0.72));
    h._ashAmt  = Math.max(h._ashAmt  || 0, clamp(overP * 0.65, 0, 0.72));
    h.disasterPose = 'airborne_flail';
    h.currentActivity = 'Terlempar gelombang kejut bencana';
    if (stats) stats.ballisticLaunches = (stats.ballisticLaunches || 0) + 1;
  }

}
