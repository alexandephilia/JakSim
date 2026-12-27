import {impactBreakup,clearFragment,resolveFragment} from './impact-breakup.js';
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
import { HEALTH_ALIVE, HEALTH_INJURED, HEALTH_INCAPACITATED, HEALTH_CASUALTY } from '../../citizen-ledger.js';
import { SURF_SOLID } from '../contracts/states.js';
import { applyBlastImpulse, impactHash } from './blast-impulse.js';
import { sweepFlight, bounceAtSupport } from './flight-contact.js';
import { restoreCitizenProp } from './prop-drop-and-escape.js';
const _physSmp = { walkable: false, surf: 0, y: 0.24, isRoad: false, isBusway: false };
const _resetSnap = { found: false, x: 0, z: 0, y: 0.24 };
let _lastVfxEmitT = -99;

/**
 * Cleanly restore a citizen from all disaster physical states on full city reset.
 */
export function resetCitizenDisasterPhysics(h, navWorld = null) {
  if (!h) return;
  h._disintegrated = false; h._disintegrateT = 0; h._disScale = 1.0;
  h._physActive = false; h._physVx = h._physVy = h._physVz = 0; h._physBounces = 0;
  h.tumblePitch = h.tumbleRoll = h._spinPitch = h._spinRoll = 0;
  h._lostParts=0;
  h._fallen=null; h._contactVx=h._contactVz=h._contactSpeed=0;
  clearFragment(h);
  h._aidReported=h._witnessed=false; h._witnessT=0;
  h._injuryZone=h._injuryMaterial=null;
  h._burnDose = 0;
  h._impactDose = h._kickX = h._kickY = h._kickZ = 0;
  h._physLethal = false;
  h._priorBlastKey=h._thirdBlastKey=h._fourthBlastKey=h._injuryCause=null;
  h._reflexKey = null; h._reflexT = h._exitAge = h._escHoldT = 0; h._escapePath=false;
  h._checkLanding = h._roadExit = false;
  h._retryEscapeAt = h._trapT = 0;
  h._casualty = h._injured = false;
  h._burningT = h._burningMax = h._charAmt = h._ashAmt = 0;
  h._lastBlastKey = null; h._inVoidPull = h._absorbedByVoid = false;
  h._disState = 'none'; h._disTimer = h._disClearT = h._fleeHoldT = h._evacPlanCD = h._stallGaitT = 0; h._fleeUx = h._fleeUz = NaN; if (h.intentKind === 'disaster_evacuation') h.intentKind = 'civic_and_worship';
  h.disasterPose = 'none'; h.healthState = HEALTH_ALIVE;
  restoreCitizenProp(h);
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
  if (h.healthState === HEALTH_CASUALTY && !h._physActive && !h._inVoidPull && !(h._fragmentDose>0) && !(haz?.overpressure >= .24)) return 'none';
  const safeDt = clamp(Number.isFinite(dt) ? dt : 0.016, 1e-4, 0.12);
  const simT = ctx?.state?.simT || 0;
  if (h._physActive || h._inVoidPull) h._kickX = h._kickY = h._kickZ = 0;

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
  // Legacy callers may supply a single unlocated test impact. Live samples
  // carry independent pressure and heat origins even when fire dominates.
  const impacts = ctx?.disaster?.ledger?.impacts;
  const legacy = impacts?.length === 1 && impacts[0]?.nuclear && impacts[0].x == null;
  const isNuke = haz?.blastNuclear ?? legacy;
  const nuclearHeat = haz?.thermalNuclear ?? legacy;

  // Trigger Zone-0 Nuclear Disintegration (fireball / lethal extreme thermal or core overpressure)
  if ((nuclearHeat && thermal >= 0.85) || (isNuke && overP >= 0.92)) {
    h._disintegrateT = 0.001;
    h._charAmt = 1.0; h._ashAmt = 1.0;
    h._disScale = 1.0;
    h.disasterPose = 'flash_blind';
    h.currentActivity = 'Terpapar inti fireball nuklir';
    return 'disintegrating';
  }

  applyBlastImpulse(h,haz,overP,isNuke,stats);
  if(h._fragmentDose>0){
    const peak=h._fragmentPeak||0;
    resolveFragment(h);
    if(peak>=2){
      h._contactVx=h._physVx;h._contactVz=h._physVz;
      impactBreakup(h,0,peak,ctx,simT);
    }
  }
  if(h._fallen && h._physActive){ h.tumblePitch=h._fallen.pitch; h.tumbleRoll=h._fallen.roll; }
  if (h.healthState === HEALTH_CASUALTY && !h._physActive) return 'none';

  // Thermal exposure and flight share the same tick. A brief fire front
  // can ignite clothing even if the first impulse carries the person clear.
  if (h.healthState !== HEALTH_CASUALTY && (h._burningT > 0 || fire >= 0.32 || thermal >= 0.45))
    stepBurn(h, fire, thermal, safeDt, localRain, simT, ctx, stats);

  // Integrate active 3D ballistic flight + wall stop + bounce + ground settlement
  if (h._physActive) {
    const drag = Math.exp(-0.34 * safeDt);
    const flightTime = (1 - drag) / 0.34;
    // Integrate the trailing gust independently of the one-shot impulse.
    const gx = clamp(haz?.windX || 0,-2,2)*6, gz = clamp(haz?.windZ || 0,-2,2)*6;
    const dx = h._physVx * flightTime + gx*(safeDt-flightTime)/.34;
    const dz = h._physVz * flightTime + gz*(safeDt-flightTime)/.34;
    const dy = (h._physVy - 4.905 * safeDt) * safeDt;
    const x0 = h.x, z0 = h.z;
    h._physVx = h._physVx*drag + gx*flightTime;
    h._physVz = h._physVz*drag + gz*flightTime;
    h._physVy -= 9.81 * safeDt;
    const gY = sweepFlight(h, ctx, navWorld, dx, dy, dz);
    const startY = h.y;
    h.y += dy;
    h.tumblePitch = (h.tumblePitch || 0) + (h._spinPitch || 0) * safeDt;
    h.tumbleRoll  = (h.tumbleRoll  || 0) + (h._spinRoll  || 0) * safeDt;
    h.vx = h._physVx; h.vz = h._physVz;
    h.speed = Math.hypot(h._physVx, h._physVz);
    h._lastStepDist = Math.hypot(h.x-x0, h.z-z0);

    if (h.y <= gY) {
      const bounce=bounceAtSupport(h,startY,gY);
      impactBreakup(h,h._contactSpeed,0,ctx,simT);
      if(!bounce || h._physVy>.85) ctx?.contactMarks?.stamp(h,simT);
      if (!bounce) {
        h._physActive = false; h._physVx = h._physVy = h._physVz = 0;
        if (!h._physLethal && h.healthState !== HEALTH_CASUALTY) h.tumblePitch = h.tumbleRoll = h._spinPitch = h._spinRoll = 0;
        h.speed = h.vx = h.vz = 0;
        if (h._physLethal || h.healthState === HEALTH_CASUALTY) {
          if (h._burningT > 0) { h._burningT = 0; h._ashAmt = 0.35; h._charAmt = 0.88; }
          h._disState = 'casualty'; h.healthState = HEALTH_CASUALTY;
          h.disasterPose = Math.sin(h.tumblePitch) > 0 ? 'casualty_supine' : 'fall_prone';
          h.currentActivity = h._injuryCause==='crush'?'Tertimpa reruntuhan':h._injuryCause==='debris'?'Terkena pecahan':
            h._injuryCause==='fire'?'Roboh akibat luka bakar': 'Roboh akibat benturan';
        } else if(h._impactDose>=.72 || h.healthState===HEALTH_INCAPACITATED) {
          h._disState='incapacitated'; h.healthState=HEALTH_INCAPACITATED;
          h.disasterPose='fall_prone'; h.currentActivity='Tidak mampu berdiri setelah benturan';
        } else {
          h._disState = 'injured'; h.healthState = HEALTH_INJURED;
          h._checkLanding=true;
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

  if (h._burningT > 0) return 'burning';

  // Dust / ash accumulation near collapse or heavy shake
  if ((haz?.mmi || 0) >= 5.5 || (haz?.collapseRisk || 0) >= 0.35) {
    h._ashAmt = Math.min(0.68, (h._ashAmt || 0) + safeDt * 0.18);
  }

  return 'none';
}

function stepBurn(h, fire, thermal, safeDt, localRain, simT, ctx, stats) {
  if (!(h._burningT > 0) && h._disState !== 'casualty' && (fire >= 0.32 || (thermal >= 0.45 && thermal < 1.40))) {
    const rF = impactHash(h.seed || h.id || 1, 131);
    if (!h._physLethal) h._injuryCause='fire';
    h._burningT = 6.5 + rF * 4.0;
    h._burningMax = h._burningT;
    if(h.healthState!==HEALTH_INCAPACITATED) h.healthState = HEALTH_INJURED;
    if (stats) stats.burningIgnitions = (stats.burningIgnitions || 0) + 1;
  }

  if (h._burningT > 0) {
    const rainQuench = localRain > 0.30 ? (1.0 + localRain * 3.8) : 1.0;
    // Dose persists across reignition. Rain shortens exposure, it cannot
    // undo the previous seconds of burning on the last tick.
    h._burnDose = (h._burnDose || 0) + Math.min(safeDt, h._burningT / rainQuench) * (1 + fire * 0.45);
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
      if (h._physActive) {
        // Finish flight even if the thermal dose became fatal in air.
        h._physLethal ||= h._burnDose >= 5.5;
        h._ashAmt = 0.32;
        h._charAmt = h._physLethal ? 0.88 : 0.58;
      } else if (h._burnDose < 5.5) {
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
        h.disasterPose = 'fall_prone';
        h.currentActivity = 'Roboh akibat luka bakar bencana';
      }
    } else if (!h._physActive) {
      h.disasterPose = 'sprint';
      h.currentActivity = 'Terbakar! Lari panik menjauh dari api';
    }
  }
}
