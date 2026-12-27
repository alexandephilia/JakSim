/**
 * Multimodal Transit & Regional Mobility Subsystem.
 *
 * Connects Gambir pedestrians causally to:
 *   - Real TransJakarta & Mikrotrans dwelling buses (`ctx.state.BUS_DWELLS`)
 *   - Real elevated KAI & KRL trains at Stasiun Gambir / Juanda (`ctx.TRAINS`)
 *   - Persistent parked vehicle access transfers
 *   - Inter-regional border portal departures & arrivals (`REGIONAL_CONNECTIVITY_GRAPH`)
 *
 * Never ghost-boards: boarding only triggers when a real bus/train door opens nearby!
 */
import {
  LOC_WALK,
  LOC_PRIVATE_VEH,
  LOC_TRANSIT_TJ,
  LOC_TRANSIT_RAIL,
  WAIT_TRANSIT_ARRIVAL,
} from '../../citizen-ledger.js';
import {
  ST_WALK_SURFACE,
  ST_WAIT_GATE,
  ST_BOARDING_TRANSIT,
  ST_IN_VEHICLE,
  SURF_SOLID,
  MIN_HUMAN_SEP_M,
} from '../contracts/states.js';
import { REGIONAL_CONNECTIVITY_GRAPH } from '../spatial/regional-graph.js';
import { transitAccessOpen, matchBusPortal, matchRailDoor, stepDoorExit } from './transit-doors.js';

export function createTransitHandoff({ ctx, navWorld, citizenLedger, spatialHash, stats, rng }) {
  const _egSmp = { walkable: false, surf: 0, y: 0.24, clearanceM: 0, isBusway: false, isRoad: false };
  const _egSnap = { found: false, x: 0, z: 0, y: 0.24, surf: 0, clearanceM: 0 };
  const tx = ctx.tripTransactions;
  const pendingExits = new Map();
  const driverPose = {};

  function _findSpacedWalkableExit(h, bx, bz, level = 0.24) {
    const minSep = MIN_HUMAN_SEP_M + 0.14;
    const radii = [0, 0.9, 1.6, 2.4, 3.3, 4.4];
    for (let ri = 0; ri < radii.length; ri++) {
      const r = radii[ri];
      const steps = ri === 0 ? 1 : 6;
      const baseA = rng() * Math.PI * 2;
      for (let k = 0; k < steps; k++) {
        const a = baseA + (k / steps) * Math.PI * 2;
        const cx = bx + Math.cos(a) * r;
        const cz = bz + Math.sin(a) * r;
        if (!navWorld.isInCertifiedRegion(cx, cz)) continue;
        navWorld.sample(cx, cz, level, _egSmp);
        if (Math.abs(_egSmp.y - level) > 0.72 || ctx.disaster?.blocked?.(cx, cz, 0.35)) continue;
        if (!_egSmp.walkable || _egSmp.isBusway || _egSmp.isRoad || _egSmp.surf === SURF_SOLID) continue;
        if (spatialHash && spatialHash.hasBodyCollision(h, cx, cz, _egSmp.y, minSep)) continue;
        return { x: cx, z: cz, y: _egSmp.y };
      }
    }
    const ok = navWorld.findNearestWalkable(bx, bz, 10, 0.55, _egSnap);
    if (ok.found && navWorld.isInCertifiedRegion(_egSnap.x, _egSnap.z)) {
      navWorld.sample(_egSnap.x, _egSnap.z, level, _egSmp);
      if (Math.abs(_egSmp.y - level) > 0.72 || ctx.disaster?.blocked?.(_egSnap.x, _egSnap.z, 0.35)) return null;
      if (_egSmp.walkable && !_egSmp.isBusway && !_egSmp.isRoad && _egSmp.surf !== SURF_SOLID
          && (!spatialHash || !spatialHash.hasBodyCollision(h, _egSnap.x, _egSnap.z, _egSmp.y, minSep))) {
        return { x: _egSnap.x, z: _egSnap.z, y: _egSmp.y };
      }
    }
    return null;
  }
  function findArrivingBusNear(portal) {
    const dwells = ctx.BUS_DWELLS || ctx.state?.BUS_DWELLS;
    if (!dwells || !dwells.length) return null;
    for (let i = 0; i < dwells.length; i++) {
      const b = dwells[i];
      if (b?.doorOpen && tx?.canBoardBus(b.id) && tx.getBusState(b.id).portal === portal) return b;
    }
    return null;
  }

  function findArrivingTrainNear(portal) {
    const trains = ctx.TRAINS;
    if (!trains || !trains.length) return null;
    for (let i = 0; i < trains.length; i++) {
      const T = trains[i];
      const tr = T && tx?.getTrainState(T.id);
      if (tr?.stop && tr.train === T && tx.canBoardTrain(T.id) && matchRailDoor(T, portal)) return T;
    }
    return null;
  }

  function beginHalteWait(h, halteObj) {
    h.st = ST_WAIT_GATE;
    h.stT = 0;
    h.waitMaxT = 15 + rng() * 12;
    h.waitReasonCode = WAIT_TRANSIT_ARRIVAL;
    h.waitReasonLabel = `Menunggu bus TransJakarta · ${halteObj.name}`;
  }

  function beginRailWait(h, railObj) {
    h.st = ST_WAIT_GATE;
    h.stT = 0;
    h.waitMaxT = 14 + rng() * 12;
    h.waitReasonCode = WAIT_TRANSIT_ARRIVAL;
    h.waitReasonLabel = `Menunggu kereta · ${railObj.name}`;
  }

  function releaseParkingReservation(h) {
    if (h && h.reservedBayIdx >= 0) {
      ctx.tripBridge?.releaseBayReservation?.(h.reservedBayIdx, h.id);
      h.reservedBayIdx = -1;
    }
  }

  function beginParkingTransfer(h, bayObj = null, simT = 0) {
    const bayIdx = bayObj?.bayIdx ?? h.reservedBayIdx ?? -1;
    const tb = ctx.tripBridge;
    if (tb && bayIdx >= 0 && typeof tb.launchVehicleFromBay === 'function') {
      const driverInfo = {
        pedId: h.id,
        citizenId: h.citizenId,
        role: h.role,
        purpose: 'private_trip',
        activity: 'Mengendarai kendaraan dari parkir',
        dest: bayObj?.tripDest || null,
      };
      const uid = tb.launchVehicleFromBay(bayIdx, driverInfo, simT);
      releaseParkingReservation(h);
      if (!Number.isInteger(uid) || uid < 0) return false;
      h.drivenVehUid = uid;
      h.locMode = LOC_PRIVATE_VEH;
      h.drivenBayIdx = bayIdx;
      stats.parkingTransfers++;
      stats.parkingDepartures++;
      h.st = ST_IN_VEHICLE;
      h.stT = 0;
      h.goalType = 'driving_private';
      h.currentActivity = `Mengendarai kendaraan #${uid} keluar parkir`;
      return true;
    }
    releaseParkingReservation(h);
    return false;
  }

  function stepDriver(h) {
    const pose = ctx.tripBridge?.getVehiclePose?.(h.drivenVehUid, driverPose);
    if (!pose) return;
    h.x = pose.x;
    h.y = pose.y;
    h.z = pose.z;
  }

  /**
   * SimCity Closed-Loop Bay Arrivals:
   * Drain real vehicles that finished parking inside Gambir (`ctx.tripBridge.drainBayArrivals()`)
   * and step the persistent citizen directly out of the physical car door onto the NavField!
   * Conserves 100% of persistent citizen IDs (zero ghost spawning, zero overlaps).
   */
  function consumeBayArrivals(PEDS, simT, onCitizenEmerged) {
    const arrivals = ctx.tripBridge?.drainBayArrivals?.();
    for (let i = 0; i < (arrivals?.length ?? 0); i++) {
      const arr = arrivals[i], id = arr?.driver?.pedId;
      if (!Number.isInteger(id) || id < 0 || !Number.isFinite(arr.x) || !Number.isFinite(arr.z)) continue;
      const h = PEDS[id];
      if (h?.drivenVehUid === arr.vehicleId && h.citizenId === arr.driver.citizenId) pendingExits.set(id, arr);
    }
    if (!pendingExits.size) return 0;
    let emerged = 0;
    for (const [id, arr] of pendingExits) {
      const driverPed = PEDS[id];
      if (!driverPed?.active || driverPed.st !== ST_IN_VEHICLE || driverPed.goalType !== 'driving_private'
          || driverPed.drivenVehUid !== arr.vehicleId || driverPed.citizenId !== arr.driver.citizenId
          || driverPed.busId != null || driverPed.railTrainId != null) {
        pendingExits.delete(id);
        continue;
      }
      // Check the door and walkable candidates, not the car centre. A bay may straddle a nav boundary.
      const exitBaseX = Number.isFinite(arr.doorX) ? arr.doorX : arr.x;
      const exitBaseZ = Number.isFinite(arr.doorZ) ? arr.doorZ : arr.z;
      const spot = _findSpacedWalkableExit(driverPed, exitBaseX, exitBaseZ, Number.isFinite(arr.y) ? arr.y : .24);
      if (!spot) continue;
      pendingExits.delete(id);
      driverPed._portalTransitionTick = true;
      driverPed.x = driverPed.prevX = spot.x;
      driverPed.z = driverPed.prevZ = spot.z;
      driverPed.y = driverPed.prevY = spot.y;
      driverPed.drivenVehUid = -1;
      driverPed.drivenBayIdx = arr.bayIdx ?? -1;
      driverPed.st = ST_WALK_SURFACE;
      driverPed.locMode = LOC_WALK;
      driverPed.currentActivity = arr.isDisasterEgress ? 'Evakuasi keluar dari kendaraan/kereta'
        : arr.isDropoff ? 'Turun di drop-off Stasiun Gambir' : 'Keluar dari kendaraan parkir';
      spatialHash?.insertSingle?.(driverPed);
      if (arr.isDisasterEgress) {
        stats.disasterDriverEgress = (stats.disasterDriverEgress || 0) + 1;
      } else if (arr.isDropoff) {
        stats.dropoffArrivals = (stats.dropoffArrivals || 0) + 1;
      } else {
        stats.parkingArrivals++;
      }
      emerged++;
      if (onCitizenEmerged) onCitizenEmerged(driverPed, simT);
    }
    return emerged;
  }

  function prepareArrivals(PEDS) {
    if (!tx) return;
    const dwells = ctx.BUS_DWELLS || ctx.state?.BUS_DWELLS;
    for (let i = 0; i < (dwells?.length ?? 0); i++) {
      const d = dwells[i], bus = tx.getBusState(d.id);
      if (!bus?.doorOpen || !d.doorOpen) continue;
      const hp = bus.portal = matchBusPortal(d, navWorld.haltePortals);
      if (!hp || !bus.passengers.size) continue;
      for (const id of bus.passengers) {
        const h = PEDS[id];
        if (!h?.active || h.id !== id || h.st !== ST_IN_VEHICLE || h.busId !== d.id
            || h.transitExit || h.goalObj.deckId === hp.deckId) continue;
        if (!tx.beginBusAlight(d.id, id)) continue;
        const dx = hp.entryX - bus.x, dz = hp.entryZ - bus.z, len = Math.hypot(dx,dz) || 1;
        h.transitExit = { portal: hp, x: bus.x, z: bus.z, nx: dx/len, nz: dz/len, distance: 0 };
      }
    }
    const trains = ctx.TRAINS;
    const portals = navWorld.railPortals;
    if (!trains?.length || !portals?.length) return;
    for (let ti = 0; ti < trains.length; ti++) {
      const T = trains[ti];
      const tr = T && tx.getTrainState(T.id);
      if (!tr?.stop || tr.train !== T || tr.stop.served || !tr.passengers.size) continue;
      const { stop, passengers } = tr;
      let bestRp = null, bestD = Infinity, door = null;
      for (let pi = 0; pi < portals.length; pi++) {
        const rp = portals[pi];
        const spot = matchRailDoor(T, rp);
        if (!spot || !transitAccessOpen(ctx, rp, true)) continue;
        const d = Math.hypot(spot[0] - rp.x, spot[2] - rp.z);
        if (d < bestD) { bestD = d; bestRp = rp; door = spot; }
      }
      if (!bestRp) continue;

      let remaining = 7;
      for (const id of passengers) {
        const h = PEDS[id];
        if (!h?.active || h.id !== id || h.st !== ST_IN_VEHICLE || h.railTrainId !== T.id
            || h.railOrigin === stop || h.transitExit) continue;
        if (!tx.beginRailAlight(T.id, id)) continue;
        h.transitExit = { portal: bestRp, x: door[0], z: door[2], nx: door[3], nz: door[4], distance: 0 };
        h.y = door[1];
        if (!stop.served) stats.railArrivalWaves = (stats.railArrivalWaves || 0) + 1;
        stop.served = true;
        if (!--remaining) break;
      }
    }
  }

  function beginCrossRegionDeparture(h, borderPortal) {
    stats.crossRegionDepartures++;
    const edge = REGIONAL_CONNECTIVITY_GRAPH.edges.find(
      (e) => (e.from === 'gambir_core' && e.to === borderPortal.targetRegion)
        || (e.to === 'gambir_core' && e.from === borderPortal.targetRegion)
    );
    const travelMin = edge?.travelMin ?? 8;
    const corridor = edge?.corridor || borderPortal.name;
    const etaSec = Math.max(6, Math.min(26, travelMin * 1.15));
    h.destRegion = borderPortal.targetRegion;
    h.returnBorderId = borderPortal.id;
    h.tripEtaSec = etaSec;
    h.st = ST_IN_VEHICLE;
    h.stT = etaSec * (0.85 + rng() * 0.30);
    h.goalType = 'border_reenter';
    h.currentActivity = `Komuter ${corridor} -> ${borderPortal.targetRegion}`;
  }

  /** Complete an in-vehicle / macro-regional trip at a strictly spaced, verified walkable portal (zero stacking, zero busway!). */
  function completeVehicleOrRegionalTrip(h) {
    if (h.railTrainId != null || h.busId != null || h.goalType !== 'border_reenter') return false;
    const portal = navWorld.borderPortals.find(b => b.verified && b.id === h.returnBorderId && b.targetRegion === h.destRegion);
    const spot = portal && _findSpacedWalkableExit(h, portal.x, portal.z);
    if (!spot) {
      // Portal exit temporarily crowded -> wait 1.5s cleanly instead of stacking or stepping on road!
      h.stT = 1.5;
      return false;
    }

    h._portalTransitionTick = true;
    h.x = h.prevX = spot.x;
    h.z = h.prevZ = spot.z;
    h.y = h.prevY = spot.y;
    h.regionOrigin = portal.targetRegion;
    h.crossRegionOrigin = true;
    h.tripsDone = 0;
    stats.crossRegionArrivals++;
    h.st = ST_WALK_SURFACE;
    h.locMode = LOC_WALK;
    spatialHash?.insertSingle?.(h);
    return true;
  }

  function atEntrance(h, p, radius) {
    if (!transitAccessOpen(ctx, p, h.goalType === 'rail_station')) return false;
    const level = p.entryY ?? p.y;
    if (Number.isFinite(level) && Number.isFinite(h.y) && Math.abs(level - h.y) > 0.72) return false;
    return Math.hypot(h.x - (p.entryX ?? p.x), h.z - (p.entryZ ?? p.z)) <= radius;
  }

  function tryBoardWaitingTransit(h) {
    const p = h.goalObj;
    if (!atEntrance(h, p, 2.1)) return false;
    if (h.goalType === 'halte_tj' && h.goalObj) {
      const bus = findArrivingBusNear(p);
      if (bus && tx.beginBusBoard(bus.id, h.id)) {
        h.busId = bus.id;
        h.st = ST_BOARDING_TRANSIT;
        h.stT = 1.4;
        return true;
      }
    } else if (h.goalType === 'rail_station' && h.goalObj) {
      const train = findArrivingTrainNear(p);
      if (train && tx.beginRailBoard(train.id, h.id)) {
        h.railTrainId = train.id;
        h.railCarIndex = matchRailDoor(train,p)?.[5] ?? null;
        h.railOrigin = tx.getTrainState(train.id).stop;
        h.st = ST_BOARDING_TRANSIT;
        h.stT = 1.6;
        return true;
      }
    }
    return false;
  }

  function clearTransit(h) {
    h.railCarIndex = h.railTrainId = h.railOrigin = h.busId = h.transitExit = null;
    h.locMode = LOC_WALK;
    if (citizenLedger && h.citizenId >= 0) citizenLedger.locMode[h.citizenId] = LOC_WALK;
  }

  function releaseRider(h) {
    tx.releaseCitizen(h.id);
    clearTransit(h);
  }

  function stepRider(h, dt) {
    const rail = h.railTrainId != null;
    const state = rail ? tx.getTrainState(h.railTrainId) : tx.getBusState(h.busId);
    const cleared = h.transitExit?.clear;
    if (cleared || !state?.passengers.has(h.id)) {
      // Lost vehicles do not grant a trip to their next stop. Recover only
      // on a safe surface near the last simulated position.
      const p = cleared ? h.transitExit.portal : h;
      if (cleared && !transitAccessOpen(ctx, p, false)) return false;
      const spot = _findSpacedWalkableExit(h, p.entryX ?? p.x, p.entryZ ?? p.z, p.entryY ?? p.y ?? 0.24);
      if (!spot) return false;
      clearTransit(h);
      h._portalTransitionTick = true;
      h.x = h.prevX = spot.x;
      h.z = h.prevZ = spot.z;
      h.y = h.prevY = spot.y;
      h.st = ST_WALK_SURFACE;
      h.currentActivity = cleared ? `Baru turun · ${p.name}` : 'Perjalanan terputus';
      spatialHash?.insertSingle?.(h);
      if (cleared) stats.transitAlightings++;
      return true;
    }
    const T = rail ? state?.train : ctx.tripBridge?.getVehicleByUid(h.busId) || state;
    if (!T) return false;
    if (T._wreck) {
      const responder = ctx.disaster?.mobility || ctx.disasterMobility;
      const result = responder?.resolveTransitHazard?.(h, T);
      if (!result || result.action === 'none') return;
      releaseRider(h);
      h.st = ST_WALK_SURFACE;
      h.wpLen = h.wpIdx = 0;
      h._portalTransitionTick = true;
      h.prevX = h.x; h.prevY = h.y; h.prevZ = h.z;
    } else if (h.transitExit) {
      stepDoorExit(h, state, dt, tx);
    } else if (!rail) {
      h.x = state.x; h.y = state.y; h.z = state.z;
    } else if (Number.isFinite(T._headX) && Number.isFinite(T._headZ)) {
      h.x = T._headX; h.y = T._headY ?? h.y; h.z = T._headZ;
    }
  }

  function abortBoarding(h) {
    if (h.railTrainId != null) tx.abortRailBoard(h.railTrainId, h.id);
    if (h.busId != null) tx.abortBusBoard(h.busId, h.id);
    clearTransit(h);
  }

  function approachEntrance(h, safeDt, committer) {
    const gate = h.goalObj;
    const dx = (gate.entryX ?? gate.x) - h.x, dz = (gate.entryZ ?? gate.z) - h.z;
    const distance = Math.hypot(dx, dz);
    h.speed = h.vx = h.vz = h._lastStepDist = h._lastStepDy = 0;
    if (distance > 0.35) committer.commitStep(h, dx / distance, dz / distance, Math.min(1.35, distance / safeDt), safeDt, false);
  }

  function finishBoarding(h) {
    const rail = h.railTrainId != null;
    const tr = rail ? tx.getTrainState(h.railTrainId) : tx?.getBusState(h.busId);
    const boarded = atEntrance(h, h.goalObj, 0.85) && tr?.boardingPeds.has(h.id) && (rail
      ? tr.stop === h.railOrigin && matchRailDoor(tr.train, h.goalObj) && tx.completeRailBoard(tr.id, h.id)
      : tr.portal === h.goalObj && tx.completeBusBoard(tr.id, h.id));
    if (!boarded) {
      abortBoarding(h);
      if (rail) beginRailWait(h, h.goalObj);
      else beginHalteWait(h, h.goalObj);
      return;
    }
    stats.transitBoardings++;
    h.st = ST_IN_VEHICLE;
    h.stT = 0;
    h.locMode = rail ? LOC_TRANSIT_RAIL : LOC_TRANSIT_TJ;
    h.currentActivity = h.goalType === 'rail_station' ? 'Naik kereta antar-regional' : 'Naik TransJakarta';
  }

  return {
    findArrivingBusNear,
    findArrivingTrainNear,
    beginHalteWait,
    beginRailWait,
    releaseParkingReservation,
    beginParkingTransfer,
    stepDriver,
    consumeBayArrivals,
    prepareArrivals,
    beginCrossRegionDeparture,
    completeVehicleOrRegionalTrip,
    tryBoardWaitingTransit,
    stepRider,
    releaseRider,
    abortBoarding,
    approachEntrance,
    finishBoarding,
  };
}
