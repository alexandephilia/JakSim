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
import { isVenueOpenAtHour } from '../../spatial/sim-semantics-runtime.js';
import { computePauseSafeIndoorDuration } from '../cognition/utility-brain.js';

export function createGoalArrival(activities,halls,mobility,intentPlanner) {
  return function arrive(h, simT, inDisaster = false, disOut = null) {
    const gt = h.goalType, obj = h.goalObj;
    if (gt === 'approach') {
      h.needsReplan = true;
      h.wpLen = h.wpIdx = 0;
      return;
    }
    h.tripsDone++;
    if (inDisaster) {
      if (gt === 'building' && obj?.aff && disOut?.shelterPref === 'indoor_bunker' && !obj.aff.destroyed && !obj.aff.burning && activities.enterBuildingPortal(h, obj, simT)) return;
      h.wpLen = 0; h.wpIdx = 0; h.goalType = 'evacuate'; h.goalObj = null;
      return;
    }
    if (gt === 'building' && obj?.aff) {
      if (!activities.enterBuildingPortal(h, obj, simT)) intentPlanner.assignNextGoal(h, simT);
    } else if (gt === 'seat' && h.seatRef) {
      if (!activities.beginSeatedRest(h)) intentPlanner.assignNextGoal(h, simT);
    } else if (halls.arrive(h, simT)) return;
    else if (gt === 'parking' && obj) {
      if (!mobility.beginParkingTransfer(h, obj, simT)) intentPlanner.assignNextGoal(h, simT);
    } else if (gt === 'border_exit' && obj) mobility.beginCrossRegionDeparture(h, obj);
    else activities.pauseAtLandmark(h);
  };
}

export function createActivityRunner({ ctx, navWorld, citizenLedger, localCrowdNav, spatialHash, wCtx, stats, rng }) {
  const _smpNow  = { walkable: false, surf: 0, y: 0.24, clearanceM: 0, gradX: 0, gradZ: 0, isBusway: false, isRoad: false };
  const _snapTmp = { found: false, x: 0, z: 0, y: 0.24, surf: 0, clearanceM: 0 };
  const _vehTmp  = { hit: false, x: 0, z: 0, vehSpeed: 0, pushX: 0, pushZ: 0 };
  const _pedSigTmp = { found: false, signal: 'G', remainingSec: 99, isAmber: false, junctionId: -1, armIdx: -1 };

  const entryOptions = { wCtx };
  const hazard = {};
  function unsafe(x, y, z) {
    const hz = ctx.disaster?.hazardField?.sampleHazard(x, y, z, hazard);
    return hz ? hz.blocked || hz.fireHeat >= 0.32 || hz.waterDepth >= 0.45 : !!ctx.disaster?.blocked?.(x, z, 0.35);
  }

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
        navWorld.sample(cx, cz, h.y, _smpNow);
        if (Math.abs(_smpNow.y - h.y) > 0.72 || unsafe(cx, _smpNow.y, cz)) continue;
        if (!_smpNow.walkable || _smpNow.isBusway || _smpNow.isRoad || _smpNow.surf === SURF_SOLID) continue;
        if (spatialHash && spatialHash.hasBodyCollision(h, cx, cz, _smpNow.y, minSep)) continue;
        return { x: cx, z: cz, y: _smpNow.y };
      }
    }
    if (navWorld.findNearestWalkable(bx, bz, 8, 0.50, _snapTmp).found && navWorld.isInCertifiedRegion(_snapTmp.x, _snapTmp.z)) {
      navWorld.sample(_snapTmp.x, _snapTmp.z, h.y, _smpNow);
      if (Math.abs(_smpNow.y - h.y) > 0.72 || unsafe(_snapTmp.x, _smpNow.y, _snapTmp.z)) return null;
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
    const a=navWorld?.crosswalkAtFoot?.(px,pz,0.25)?.raw;
    let walkSignal=null;
    if (!a?.uncontrolled && jc && typeof jc.queryPedestrianSignalAt === 'function') {
      const q = a?.junctionId>=0 && a.armIdx>=0 && jc.readPedestrianSignal
        ? jc.readPedestrianSignal(a.junctionId,a.armIdx,_pedSigTmp) : jc.queryPedestrianSignalAt(px, pz, 16, _pedSigTmp);
      if (q.found) {
        if (q.signal === 'r' || (q.signal === 'y' && q.remainingSec <= 2.4)) {
          jc.recordPedestrianDemand?.(q.junctionId, q.armIdx, 1);
          return {
            allow: false, hasSignal: true, signal: q.signal, remainingSec: q.remainingSec,
            code: WAIT_CROSSWALK_SIGNAL,
            label: q.signal === 'y' ? 'Lampu kuning berkedip, menahan penyeberangan' : 'Menunggu APILL penyeberangan hijau',
          };
        }
        walkSignal=q;
      }
    }
    if (!a?.uncontrolled && !walkSignal && typeof ctx.isPedCrosswalkGreen === 'function') {
      const sig = ctx.isPedCrosswalkGreen(px, pz);
      if (sig === false) {
        return { allow: false, hasSignal: true, signal: 'r', remainingSec: 0, code: WAIT_CROSSWALK_SIGNAL, label: 'Menunggu lampu penyeberangan' };
      }
    }
    if (localCrowdNav?.queryVehicleBlock) {
      for (let d = 1.2; d <= 3.6; d += 1.2) {
        const vb = localCrowdNav.queryVehicleBlock(x + dirX * d, z + dirZ * d, 0.3, 0.9, _vehTmp);
        if (vb?.hit) {
          return { allow: false, hasSignal: !!walkSignal, signal: walkSignal?.signal||'y', remainingSec: walkSignal?.remainingSec??1, code: WAIT_CROSSWALK_GAP, label: 'Menunggu kendaraan lewat di zebra cross' };
        }
      }
    }
    return { allow: true, hasSignal: !!walkSignal, signal:walkSignal?.signal||'G', remainingSec:walkSignal?.remainingSec??99, code: WAIT_NONE, label: '' };
  }

  function enterBuildingPortal(h, venue, simT) {
    const aff = venue?.aff;
    if (!aff || aff.destroyed || aff.burning || aff.contaminated || aff.isClosed ||
        !isVenueOpenAtHour(venue.openH ?? 0, venue.closeH ?? 24, wCtx?.hour ?? ctx.ENV?.hour ?? 12)) return false;
    let accessible = false;
    for (const door of venue.doors || []) {
      if (Math.hypot(h.x - door.x, h.z - door.z) > 1.55 || Math.abs(h.y - door.y) > 0.72) continue;
      if (!unsafe(door.x, door.y, door.z)) { accessible = true; break; }
    }
    if (!accessible) return false;
    const stay = computePauseSafeIndoorDuration(h, wCtx, rng);
    const entered = citizenLedger && h.citizenId >= 0
      ? citizenLedger.enterBuilding(h.citizenId, aff.id, simT, stay, -1, entryOptions)
      : true;
    if (!entered) {
      if (h.routeMem) h.routeMem.markFailedPortal(venue.id, simT, 35);
      return false;
    }
    h.st = ST_INDOOR;
    h.insideAff = venue.aff;
    h.locMode = LOC_INDOOR;
    h.stT = stay;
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
      const id = h.citizenId;
      if (citizenLedger.insideAffId?.[id] >= 0 && citizenLedger.insideAffId[id] !== exitAff.id) return false;
      if (citizenLedger.exitBuilding(id) === null && citizenLedger.insideAffId?.[id] === exitAff.id) return false;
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
    if (h.seatRef.occ !== h.id) { releaseSeat(h); return false; }
    // Validate exact seat position (never fall back to appX/appZ and stand awkwardly on bench apron!)
    const sx = h.seatRef.x, sz = h.seatRef.z;
    navWorld.sample(sx, sz, 0.24, _smpNow);
    if (!_smpNow.walkable || _smpNow.isBusway || _smpNow.isRoad || _smpNow.surf === SURF_SOLID) {
      releaseSeat(h);
      return false;
    }
    if (!navWorld.isInCertifiedRegion(sx, sz) || spatialHash?.hasBodyCollision(h, sx, sz, _smpNow.y, MIN_HUMAN_SEP_M)) {
      releaseSeat(h);
      return false;
    }
    h.st = ST_SEATED;
    h._portalTransitionTick = true;
    h.x = h.prevX = sx;
    h.z = h.prevZ = sz;
    h.y = h.prevY = _smpNow.y;
    h.yaw = h.prevYaw = h.seatRef.yaw;
    h.sit = h.prevSit = 1.0;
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
    h.waitMaxT = 2.5 + rng() * 4.5;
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
