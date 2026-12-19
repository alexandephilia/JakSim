/**
 * Unified 3D Citizen Disaster Physics Engine (`src/sim/pedestrian/locomotion/disaster-physics.js`).
 *
 * Bridges physical `hazard-field.js` channels + live `ctx.disaster` forces directly onto
 * persistent citizens with ZERO legacy 1D OSM dependencies:
 *   1. Nuclear Radius Disintegration (Zone 0 fireball): bright flash + shader dissolve + ash burst -> `DISINTEGRATED`
 *   2. 3D Ballistic Blast Launch & Tumble (Nuclear/Meteor shockwave): vx/vy/vz + gravity + drag + wall stop + bounce
 *   3. Meteor / Thermal On-Fire Panic (`h._burningT`): glowing fire rim + scorch + sprint + rain quench / collapse
 *   4. Alien Rift Suction Render Continuity (`h._inVoidPull`): 3D tumble spin while `mobility.js` pulls citizen skyward
 *
 * Pure ES Module — Zero Three.js, deterministic seeded PRNG, zero hot-loop heap allocations.
 */
import { clamp } from '../../unified-agent-kernel.js';
import { HEALTH_ALIVE, HEALTH_INJURED, HEALTH_CASUALTY } from '../../citizen-ledger.js';
import { SURF_SOLID } from '../contracts/states.js';

const _physSmp = { walkable: false, surf: 0, y: 0.24, isRoad: false, isBusway: false };
const _resetSnap = { found: false, x: 0, z: 0, y: 0.24 };
let _lastVfxEmitT = -99;

function _hash01(seed, salt) {
  let x = ((seed >>> 0) ^ Math.imul(salt >>> 0, 0x9e3779b9)) >>> 0;
  x = (x ^ (x >>> 13)) >>> 0;
  x = Math.imul(x, 0x27d4eb2d) >>> 0;
  x = (x ^ (x >>> 15)) >>> 0;
  return (x & 0xFFFF) / 65536.0;
}

function _isNuclearActiveNear(ctx, haz) {
  if (haz?.thermalFlux >= 1.15) return true;
  const imps = ctx?.disaster?.ledger?.impacts;
  if (imps && imps.length) {
    for (let i = imps.length - 1; i >= 0; i--) {
      if (imps[i]?.nuclear) return true;
    }
  }
  const evs = ctx?.disasterSim?.events;
  if (evs && evs.length) {
    for (let i = 0; i < evs.length; i++) {
      if (evs[i] && (evs[i].nuclear || /nuke|nuclear/i.test(String(evs[i].kind || evs[i].type || '')))) return true;
    }
  }
  return false;
}

/**
 * Cleanly restore a citizen from all disaster physical states on full city reset.
 */
export function resetCitizenDisasterPhysics(h, navWorld = null) {
  if (!h) return;
  h._disintegrated = false; h._disintegrateT = 0; h._disScale = 1.0;
  h._physActive = false; h._physVx = h._physVy = h._physVz = 0; h._physBounces = 0;
  h.tumblePitch = h.tumbleRoll = h._spinPitch = h._spinRoll = 0;
  h._burningT = h._burningMax = h._charAmt = h._ashAmt = 0;
  h._lastBlastKey = null; h._inVoidPull = h._absorbedByVoid = false;
  h._disState = 'none'; h._disTimer = h._disClearT = h._fleeHoldT = h._evacPlanCD = h._stallGaitT = 0; h._fleeUx = h._fleeUz = NaN; if (h.intentKind === 'disaster_evacuation') h.intentKind = 'civic_and_worship';
  h.disasterPose = 'none'; h.healthState = HEALTH_ALIVE;
  if (navWorld && h.st !== 'indoor' && h.st !== 'in_vehicle') {
    navWorld.sample(h.x, h.z, h.y, _physSmp);
    const bad = (navWorld.isInCertifiedRegion && !navWorld.isInCertifiedRegion(h.x, h.z))
      || !_physSmp.walkable || _physSmp.isRoad || _physSmp.isBusway
      || _physSmp.surf === SURF_SOLID || Math.abs((h.y ?? 0) - _physSmp.y) > 0.35;
    if (bad && navWorld.findNearestWalkable) {
      navWorld.findNearestWalkable(h.x, h.z, 36, 0.45, _resetSnap);
      if (!_resetSnap.found || (navWorld.isInCertifiedRegion && !navWorld.isInCertifiedRegion(_resetSnap.x, _resetSnap.z))) {
        navWorld.findNearestWalkable(335, -765, 28, 0.45, _resetSnap);
      }
      if (_resetSnap.found) { h.x = _resetSnap.x; h.z = _resetSnap.z; h.y = _resetSnap.y; h.st = 'walk_surface'; }
    }
    h.prevX = h.x; h.prevY = h.y; h.prevZ = h.z; h._portalTransitionTick = true;
    h.wpLen = 0; h.wpIdx = 0; h.needsReplan = true; h.speed = 0; h.vx = 0; h.vz = 0;
  }
}

/**
 * Step 3D physical disaster effects on an outdoor citizen.
 * Returns: `'disintegrated' | 'disintegrating' | 'void_pull' | 'ballistic' | 'burning' | 'none'`.
 */
export function stepCitizenDisasterPhysics(h, haz, ctx, navWorld, dt, localRain = 0, stats = null) {
  if (!h || h._disintegrated) return 'disintegrated';
  const safeDt = clamp(Number.isFinite(dt) ? dt : 0.016, 1e-4, 0.12);
  const simT = ctx?.state?.simT || 0;

  // 1) Alien Rift Gravitational Pull (position driven by `mobility.js`; add dramatic 3D tumble spin)
  if (h._inVoidPull) {
    h._physActive = false;
    const sp = (h.id & 1) ? 1 : -1;
    h.tumblePitch = (h.tumblePitch || 0) + sp * 4.8 * safeDt;
    h.tumbleRoll  = (h.tumbleRoll  || 0) + sp * 3.6 * safeDt;
    h.disasterPose = 'airborne_flail';
    h.speed = 0; h._lastStepDist = 0;
    h.currentActivity = 'Terhisap ke dalam Alien Rift';
    return 'void_pull';
  }

  // 2) Active Nuclear Vaporization / Disintegration Flash -> Ash Burst -> Vanish
  if (h._disintegrateT > 0) {
    h._disintegrateT += safeDt;
    h._charAmt = 1.0;
    h._ashAmt  = 1.0;
    h._disScale = clamp(1.0 - Math.max(0, h._disintegrateT - 0.14) / 0.34, 0, 1);
    h.speed = 0; h.vx = 0; h.vz = 0; h._lastStepDist = 0;
    h.disasterPose = 'flash_blind';
    if (h._disintegrateT >= 0.48) {
      h._disintegrated = true;
      h._disScale = 0;
      h.healthState = HEALTH_CASUALTY;
      h.currentActivity = 'Tervaporisasi oleh fireball nuklir';
      if (stats) stats.disintegrated = (stats.disintegrated || 0) + 1;
      if (simT - _lastVfxEmitT > 0.12 && ctx?.disaster?.effects?.igniteFuel) {
        _lastVfxEmitT = simT;
        ctx.disaster.effects.igniteFuel(h.x, h.y + 0.7, h.z, 0.75, 2.2, 0.45, 'ash');
      }
      return 'disintegrated';
    }
    return 'disintegrating';
  }

  const overP   = haz?.overpressure || 0;
  const thermal = haz?.thermalFlux || 0;
  const fire    = haz?.fireHeat || 0;
  const isNuke  = _isNuclearActiveNear(ctx, haz);

  // Trigger Zone-0 Nuclear Disintegration (fireball / lethal extreme thermal or core overpressure)
  if ((isNuke && (thermal >= 0.85 || overP >= 0.92)) || thermal >= 1.12 || overP >= 1.32) {
    h._disintegrateT = 0.001;
    h._charAmt = 1.0; h._ashAmt = 1.0;
    h._disScale = 1.0;
    h.disasterPose = 'flash_blind';
    h.currentActivity = 'Terpapar inti fireball nuklir';
    return 'disintegrating';
  }

  // 3) Trigger 3D Ballistic Ragdoll Launch from Nuclear / Meteor Shockwave (never hijack Alien Rift pull)
  const isRift = typeof haz?.eventId === 'string' && haz.eventId.startsWith('rift:');
  const blastKey = `${haz?.eventId || 'ev'}_${Math.round(haz?.sourceX || 0)}_${Math.round(haz?.sourceZ || 0)}`;
  if (!isRift && !h._physActive && overP >= 0.24 && h._lastBlastKey !== blastKey) {
    h._lastBlastKey = blastKey;
    const srcX = Number.isFinite(haz?.sourceX) ? haz.sourceX : h.x - 10;
    const srcZ = Number.isFinite(haz?.sourceZ) ? haz.sourceZ : h.z;
    const dx = h.x - srcX, dz = h.z - srcZ;
    const dl = Math.hypot(dx, dz) || 1;
    const ax = dx / dl, az = dz / dl;
    const r0 = _hash01(h.seed || h.id || 1, 71);
    const r1 = _hash01(h.seed || h.id || 1, 97);
    const hSpd = isNuke
      ? clamp(6.0 + overP * 24.0 * (0.8 + r0 * 0.4), 6.0, 28.0)
      : clamp(4.5 + overP * 14.0 * (0.8 + r0 * 0.4), 4.5, 16.0);
    const vSpd = clamp(2.8 + overP * 6.8 * (0.75 + r1 * 0.5), 2.8, 10.5);
    h._physActive = true;
    h._physVx = ax * hSpd;
    h._physVz = az * hSpd;
    h._physVy = vSpd;
    h._physBounces = 0;
    h._physLethal = overP >= 0.42;
    h._spinPitch = (r0 > 0.5 ? 1 : -1) * (4.2 + overP * 5.2);
    h._spinRoll  = (r1 > 0.5 ? 1 : -1) * (3.0 + overP * 4.0);
    h._charAmt = Math.max(h._charAmt || 0, clamp(overP * 0.55, 0, 0.72));
    h._ashAmt  = Math.max(h._ashAmt  || 0, clamp(overP * 0.65, 0, 0.72));
    h.disasterPose = 'airborne_flail';
    h.currentActivity = 'Terlempar gelombang kejut bencana';
    if (stats) stats.ballisticLaunches = (stats.ballisticLaunches || 0) + 1;
  }

  // Integrate active 3D ballistic flight + wall stop + bounce + ground settlement
  if (h._physActive) {
    const drag = Math.exp(-0.34 * safeDt);
    h._physVx *= drag;
    h._physVz *= drag;
    h._physVy -= 9.81 * safeDt;
    const nx = h.x + h._physVx * safeDt;
    const nz = h.z + h._physVz * safeDt;
    let gY = ctx?.getGroundY ? ctx.getGroundY(nx, nz) : 0.24;
    let blockedWall = false;
    if (navWorld) {
      navWorld.sample(nx, nz, h.y, _physSmp);
      if (_physSmp.surf === SURF_SOLID && h.y < gY + 6.0) blockedWall = true;
      else if (_physSmp.walkable) gY = _physSmp.y;
    }
    if (blockedWall) {
      h._physVx *= -0.25;
      h._physVz *= -0.25;
      h._spinPitch *= 0.4;
      h._physLethal = true;
    } else {
      h.x = nx;
      h.z = nz;
    }
    h.y += h._physVy * safeDt;
    h.tumblePitch = (h.tumblePitch || 0) + (h._spinPitch || 0) * safeDt;
    h.tumbleRoll  = (h.tumbleRoll  || 0) + (h._spinRoll  || 0) * safeDt;
    h.vx = h._physVx; h.vz = h._physVz;
    h.speed = Math.hypot(h._physVx, h._physVz);
    h._lastStepDist = h.speed * safeDt;

    if (h.y <= gY) {
      h.y = gY;
      if (h._physBounces < 1 && Math.abs(h._physVy) > 3.2) {
        h._physBounces++; h._physVy = Math.abs(h._physVy) * 0.24;
        h._physVx *= 0.42; h._physVz *= 0.42; h._spinPitch *= 0.35; h._spinRoll *= 0.35;
      } else {
        h._physActive = false; h._physVx = h._physVy = h._physVz = 0;
        h.tumblePitch = h.tumbleRoll = h._spinPitch = h._spinRoll = 0;
        h.speed = h.vx = h.vz = 0;
        if (h._physLethal) {
          h._disState = 'casualty'; h.healthState = HEALTH_CASUALTY;
          const vIdx = (h.id || 0) % 4;
          h.disasterPose = vIdx === 0 ? 'fall_prone' : vIdx === 1 ? 'casualty_supine' : vIdx === 2 ? 'casualty_crumpled' : 'crawl_drag';
          h.currentActivity = 'Terdampak hantaman gelombang kejut';
        } else {
          h._disState = 'injured'; h.healthState = HEALTH_INJURED;
          h.disasterPose = 'injured_limp'; h.currentActivity = 'Bangkit pincang setelah terlempar';
        }
      }
    } else h.disasterPose = 'airborne_flail';
    return 'ballistic';
  }

  // Smoothly decay any leftover tumble angles when grounded
  if (Math.abs(h.tumblePitch || 0) > 1e-3 || Math.abs(h.tumbleRoll || 0) > 1e-3) {
    const kDec = Math.max(0, 1 - safeDt * 9.0);
    h.tumblePitch *= kDec;
    h.tumbleRoll  *= kDec;
  }

  // 4) Meteor / Fire Pool Ignition -> On-Fire Panic Sprint (`h._burningT`)
  if (!(h._burningT > 0) && h._disState !== 'casualty' && (fire >= 0.32 || (thermal >= 0.45 && thermal < 1.40))) {
    const rF = _hash01(h.seed || h.id || 1, 131);
    h._burningT = 6.5 + rF * 4.0;
    h._burningMax = h._burningT;
    h.healthState = HEALTH_INJURED;
    if (stats) stats.burningIgnitions = (stats.burningIgnitions || 0) + 1;
  }

  if (h._burningT > 0) {
    const rainQuench = localRain > 0.30 ? (1.0 + localRain * 3.8) : 1.0;
    h._burningT -= safeDt * rainQuench;
    // Pack into [0.79..0.92] with _ashAmt=0.86 (< 0.94) so shader renders flickering orange-gold flames
    h._charAmt = clamp(0.80 + 0.09 * (0.5 + 0.5 * Math.sin(simT * 15.0 + (h.id || 0))), 0.79, 0.92);
    h._ashAmt  = 0.86;
    if (simT - _lastVfxEmitT > 0.28 && ctx?.disaster?.effects?.igniteFuel) {
      _lastVfxEmitT = simT;
      ctx.disaster.effects.igniteFuel(h.x, h.y + 0.95, h.z, 0.42, 1.4, 0.55, 'fire');
    }
    if (h._burningT <= 0) {
      h._burningT = 0;
      if (localRain > 0.30) {
        h._ashAmt = 0.25;
        h._charAmt = 0.58;
        h._disState = 'injured';
        h.disasterPose = 'injured_limp';
        h.currentActivity = 'Api padam oleh hujan, berjalan pincang';
      } else {
        h._ashAmt = 0.35;
        h._charAmt = 0.88;
        h._disState = 'casualty';
        h.healthState = HEALTH_CASUALTY;
        h.disasterPose = (h.id & 1) ? 'fall_prone' : 'casualty_crumpled';
        h.currentActivity = 'Roboh akibat luka bakar bencana';
      }
    } else {
      h.disasterPose = 'sprint';
      h.currentActivity = 'Terbakar! Lari panik menjauh dari api';
      return 'burning';
    }
  }

  // Dust / ash accumulation near collapse or heavy shake
  if ((haz?.mmi || 0) >= 5.5 || (haz?.collapseRisk || 0) >= 0.35) {
    h._ashAmt = Math.min(0.68, (h._ashAmt || 0) + safeDt * 0.18);
  }

  return 'none';
}
