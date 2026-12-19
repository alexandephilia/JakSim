/**
 * Semantic Activities Subsystem (Buildings, Grounded Seating, Crosswalk Gates & Weather).
 *
 * Ensures buildings are entered/exited ONLY through verified semantic door portals,
 * seated humans keep feet strictly grounded on the walkable floor (`float = 0`),
 * and crosswalks check live APILL signals + oncoming vehicles before entry.
 */
import {
  LOC_INDOOR,
  LOC_WALK,
  WAIT_NONE,
  WAIT_CROSSWALK_SIGNAL,
  WAIT_CROSSWALK_GAP,
  WAIT_SEATED_REST,
} from '../../citizen-ledger.js';
import {
  ST_INDOOR,
  ST_WALK_SURFACE,
  ST_SEATED,
  ST_WAIT_GATE,
  SURF_SOLID,
  MIN_HUMAN_SEP_M,
} from '../contracts/states.js';
import { computePauseSafeIndoorDuration } from '../cognition/utility-brain.js';

export function createActivityRunner({ ctx, navWorld, citizenLedger, localCrowdNav, spatialHash, wCtx, stats, rng }) {
  const _smpNow  = { walkable: false, surf: 0, y: 0.24, clearanceM: 0, gradX: 0, gradZ: 0, isBusway: false, isRoad: false };
  const _snapTmp = { found: false, x: 0, z: 0, y: 0.24, surf: 0, clearanceM: 0 };
  const _vehTmp  = { hit: false, x: 0, z: 0, vehSpeed: 0, pushX: 0, pushZ: 0 };
  const _pedSigTmp = { found: false, signal: 'G', remainingSec: 99, isAmber: false, junctionId: -1, armIdx: -1 };

  function _findSpacedExit(h, bx, bz) {
    const minSep = MIN_HUMAN_SEP_M + 0.14;
    const radii = [0, 0.9, 1.6, 2.4, 3.4];
    for (let ri = 0; ri < radii.length; ri++) {
      const r = radii[ri];
      const steps = ri === 0 ? 1 : 6;
      const baseA = rng() * Math.PI * 2;
      for (let k = 0; k < steps; k++) {
        const a = baseA + (k / steps) * Math.PI * 2;
        const cx = bx + Math.cos(a) * r;
        const cz = bz + Math.sin(a) * r;
        if (!navWorld.isInCertifiedRegion(cx, cz)) continue;
        navWorld.sample(cx, cz, 0.24, _smpNow);
        if (!_smpNow.walkable || _smpNow.isBusway || _smpNow.isRoad || _smpNow.surf === SURF_SOLID) continue;
        if (spatialHash && spatialHash.hasBodyCollision(h, cx, cz, _smpNow.y, minSep)) continue;
        return { x: cx, z: cz, y: _smpNow.y };
      }
    }
    if (navWorld.findNearestWalkable(bx, bz, 8, 0.50, _snapTmp).found && navWorld.isInCertifiedRegion(_snapTmp.x, _snapTmp.z)) {
      navWorld.sample(_snapTmp.x, _snapTmp.z, 0.24, _smpNow);
      if (_smpNow.walkable && !_smpNow.isBusway && !_smpNow.isRoad && _smpNow.surf !== SURF_SOLID
          && (!spatialHash || !spatialHash.hasBodyCollision(h, _snapTmp.x, _snapTmp.z, _smpNow.y, minSep))) {
        return { x: _snapTmp.x, z: _snapTmp.z, y: _smpNow.y };
      }
    }
    return null;
  }

  function releaseSeat(h) {
    if (h.seatRef) {
      if (h.seatRef.occ === h.id) h.seatRef.occ = -1;
      h.seatRef = null;
    }
  }

  function queryMidCrosswalkUrgency(x, z) {
    const jc = ctx.junctionController;
    if (jc && typeof jc.queryPedestrianSignalAt === 'function') {
      const q = jc.queryPedestrianSignalAt(x, z, 20, _pedSigTmp);
      if (q.found) {
        const urgent = q.signal === 'y' || q.signal === 'r' || (q.remainingSec > 0 && q.remainingSec <= 3.8);
        return { urgent, signal: q.signal, remainingSec: q.remainingSec };
      }
    }
    if (localCrowdNav?.queryVehicleBlock) {
      const vb = localCrowdNav.queryVehicleBlock(x, z, 0.3, 2.2, _vehTmp);
      if (vb && vb.hit && (vb.vehSpeed ?? 0) > 1.5) return { urgent: true, signal: 'y', remainingSec: 1.5 };
    }
    return { urgent: false, signal: 'G', remainingSec: 99 };
  }

  function isCrosswalkSafeToEnter(x, z, dirX, dirZ) {
    const px = x + dirX * 1.4, pz = z + dirZ * 1.4;
    const jc = ctx.junctionController;
    if (jc && typeof jc.queryPedestrianSignalAt === 'function') {
      const q = jc.queryPedestrianSignalAt(px, pz, 16, _pedSigTmp);
      if (q.found) {
        if (q.signal === 'r' || (q.signal === 'y' && q.remainingSec <= 2.4)) {
          jc.recordPedestrianDemand?.(q.junctionId, q.armIdx, 1);
          return {
            allow: false, hasSignal: true, signal: q.signal, remainingSec: q.remainingSec,
            code: WAIT_CROSSWALK_SIGNAL,
            label: q.signal === 'y' ? 'Lampu kuning berkedip, menahan penyeberangan' : 'Menunggu APILL penyeberangan hijau',
          };
        }
        return { allow: true, hasSignal: true, signal: q.signal, remainingSec: q.remainingSec, code: WAIT_NONE, label: '' };
      }
    }
    if (typeof ctx.isPedCrosswalkGreen === 'function') {
      const sig = ctx.isPedCrosswalkGreen(px, pz);
      if (sig === false) {
        return { allow: false, hasSignal: true, signal: 'r', remainingSec: 0, code: WAIT_CROSSWALK_SIGNAL, label: 'Menunggu lampu penyeberangan' };
      }
    }
    if (localCrowdNav?.queryVehicleBlock) {
      for (let d = 1.2; d <= 3.6; d += 1.2) {
        const vb = localCrowdNav.queryVehicleBlock(x + dirX * d, z + dirZ * d, 0.3, 0.9, _vehTmp);
        if (vb && vb.hit && (vb.vehSpeed ?? 0) > 1.2) {
          return { allow: false, hasSignal: false, signal: 'y', remainingSec: 1.0, code: WAIT_CROSSWALK_GAP, label: 'Menunggu kendaraan lewat di zebra cross' };
        }
      }
    }
    return { allow: true, hasSignal: false, signal: 'G', remainingSec: 99, code: WAIT_NONE, label: '' };
  }

  function enterBuildingPortal(h, venue, simT) {
    if (!venue?.aff) return false;
    const entered = citizenLedger && h.citizenId >= 0
      ? citizenLedger.enterBuilding(h.citizenId, venue.aff.id, simT, { wCtx })
      : true;
    if (!entered) {
      if (h.routeMem) h.routeMem.markFailedPortal(venue.id, simT, 35);
      return false;
    }
    h.st = ST_INDOOR;
    h.insideAff = venue.aff;
    h.locMode = LOC_INDOOR;
    h.stT = computePauseSafeIndoorDuration(h, wCtx, rng);
    stats.buildingEntries++;
    ctx.bldgOccGpu?.markDirty?.();
    return true;
  }

  function exitBuildingPortal(h, simT) {
    const spot = _findSpacedExit(h, h.x, h.z);
    if (!spot) {
      // Doorway threshold temporarily occupied -> wait 1.5s indoors instead of overlapping!
      h.stT = 1.5;
      return false;
    }
    const exitAff = h.insideAff;
    if (exitAff && citizenLedger && h.citizenId >= 0) {
      citizenLedger.exitBuilding(h.citizenId, exitAff.id, simT, { wCtx });
    }
    h.insideAff = null;
    h.locMode = LOC_WALK;
    stats.buildingExits++;
    ctx.bldgOccGpu?.markDirty?.();
    h._portalTransitionTick = true;
    h.x = h.prevX = spot.x;
    h.z = h.prevZ = spot.z;
    h.y = h.prevY = spot.y;
    h.st = ST_WALK_SURFACE;
    spatialHash?.insertSingle?.(h);
    return true;
  }

  function beginSeatedRest(h) {
    if (!h.seatRef) return false;
    // Validate seat position is strictly walkable (never sit inside a SURF_SOLID planter/wall!)
    let sx = h.seatRef.x, sz = h.seatRef.z;
    navWorld.sample(sx, sz, 0.24, _smpNow);
    if (!_smpNow.walkable || _smpNow.isBusway || _smpNow.isRoad || _smpNow.surf === SURF_SOLID) {
      sx = h.seatRef.appX; sz = h.seatRef.appZ;
      navWorld.sample(sx, sz, 0.24, _smpNow);
      if (!_smpNow.walkable || _smpNow.isBusway || _smpNow.isRoad || _smpNow.surf === SURF_SOLID) {
        releaseSeat(h);
        return false;
      }
    }
    h.st = ST_SEATED;
    h._portalTransitionTick = true;
    h.x = sx;
    h.z = sz;
    h.y = _smpNow.y;
    h.yaw = h.seatRef.yaw;
    h.stT = 18 + rng() * 42;
    h.waitReasonCode = WAIT_SEATED_REST;
    h.waitReasonLabel = 'Duduk istirahat';
    stats.seatsUsed++;
    return true;
  }

  function standUpFromSeat(h) {
    if (h.seatRef) {
      const spot = _findSpacedExit(h, h.seatRef.appX, h.seatRef.appZ);
      if (spot) {
        h._portalTransitionTick = true;
        h.x = spot.x;
        h.z = spot.z;
        h.y = spot.y;
      }
      releaseSeat(h);
    }
    h.sit = 0;
    h.st = ST_WALK_SURFACE;
    h.waitReasonCode = WAIT_NONE;
    h.waitReasonLabel = '';
  }

  function pauseAtLandmark(h) {
    h.st = ST_WAIT_GATE;
    h.stT = 0;
    h.waitMaxT = 4 + rng() * 7;
    h.waitReasonCode = WAIT_NONE;
    h.waitReasonLabel = h.currentActivity;
  }

  return {
    releaseSeat,
    queryMidCrosswalkUrgency,
    isCrosswalkSafeToEnter,
    enterBuildingPortal,
    exitBuildingPortal,
    beginSeatedRest,
    standUpFromSeat,
    pauseAtLandmark,
  };
}
