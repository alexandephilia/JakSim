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

export function createTransitHandoff({ ctx, navWorld, citizenLedger, spatialHash, stats, rng }) {
  const _egSmp = { walkable: false, surf: 0, y: 0.24, clearanceM: 0, isBusway: false, isRoad: false };
  const _egSnap = { found: false, x: 0, z: 0, y: 0.24, surf: 0, clearanceM: 0 };
  const _lastRailWaveT = new WeakMap();

  function _findSpacedWalkableExit(h, bx, bz) {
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
        navWorld.sample(cx, cz, 0.24, _egSmp);
        if (!_egSmp.walkable || _egSmp.isBusway || _egSmp.isRoad || _egSmp.surf === SURF_SOLID) continue;
        if (spatialHash && spatialHash.hasBodyCollision(h, cx, cz, _egSmp.y, minSep)) continue;
        return { x: cx, z: cz, y: _egSmp.y };
      }
    }
    const ok = navWorld.findNearestWalkable(bx, bz, 10, 0.55, _egSnap);
    if (ok.found && navWorld.isInCertifiedRegion(_egSnap.x, _egSnap.z)) {
      navWorld.sample(_egSnap.x, _egSnap.z, 0.24, _egSmp);
      if (_egSmp.walkable && !_egSmp.isBusway && !_egSmp.isRoad && _egSmp.surf !== SURF_SOLID
          && (!spatialHash || !spatialHash.hasBodyCollision(h, _egSnap.x, _egSnap.z, _egSmp.y, minSep))) {
        return { x: _egSnap.x, z: _egSnap.z, y: _egSmp.y };
      }
    }
    return null;
  }
  function findArrivingBusNear(x, z, maxD = 54) {
    const dwells = ctx.BUS_DWELLS || ctx.state?.BUS_DWELLS;
    if (!dwells || !dwells.length) return null;
    for (let i = 0; i < dwells.length; i++) {
      const b = dwells[i];
      if (!b || (!b.doorOpen && !(b.dwell > 0.25))) continue;
      if (Math.hypot((b.x ?? 0) - x, (b.z ?? 0) - z) <= maxD) return b;
    }
    return null;
  }

  function findArrivingTrainNear(x, z, maxD = 125) {
    const trains = ctx.TRAINS;
    if (!trains || !trains.length) return null;
    for (let i = 0; i < trains.length; i++) {
      const T = trains[i];
      if (!T || !(T.doorOpen > 0.30) || !T.c?.pl) continue;
      const p = T.c.pl.at(Math.max(0, Math.min(T.c.pl.L, T.h)));
      if (Math.hypot(p[0] - x, p[1] - z) <= maxD) return T;
    }
    return null;
  }

  function beginHalteWait(h, halteObj) {
    h.st = ST_WAIT_GATE;
    h.stT = 0;
    h.waitMaxT = 15 + rng() * 12;
    h.waitReasonCode = WAIT_TRANSIT_ARRIVAL;
    h.waitReasonLabel = `Menunggu bus TransJakarta · ${halteObj.name}`;
    if (citizenLedger && h.citizenId >= 0) citizenLedger.locMode[h.citizenId] = LOC_TRANSIT_TJ;
  }

  function beginRailWait(h, railObj) {
    h.st = ST_WAIT_GATE;
    h.stT = 0;
    h.waitMaxT = 14 + rng() * 12;
    h.waitReasonCode = WAIT_TRANSIT_ARRIVAL;
    h.waitReasonLabel = `Menunggu kereta · ${railObj.name}`;
    if (citizenLedger && h.citizenId >= 0) citizenLedger.locMode[h.citizenId] = LOC_TRANSIT_RAIL;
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
      if (uid < 0) return false;
      h.drivenVehUid = uid;
      h.drivenBayIdx = bayIdx;
      stats.parkingTransfers++;
      stats.parkingDepartures++;
      h.st = ST_IN_VEHICLE;
      h.stT = 22 + rng() * 28;
      h.goalType = 'driving_private';
      h.currentActivity = `Mengendarai kendaraan #${uid} keluar parkir`;
      return true;
    }
    releaseParkingReservation(h);
    stats.parkingTransfers++;
    h.st = ST_IN_VEHICLE;
    h.stT = 16 + rng() * 24;
    h.goalType = 'driving_private';
    h.currentActivity = 'Mengendarai kendaraan pribadi';
    return true;
  }

  /**
   * SimCity Closed-Loop Bay Arrivals:
   * Drain real vehicles that finished parking inside Gambir (`ctx.tripBridge.drainBayArrivals()`)
   * and step the persistent citizen directly out of the physical car door onto the NavField!
   * Conserves 100% of persistent citizen IDs (zero ghost spawning, zero overlaps).
   */
  function consumeBayArrivals(PEDS, simT, onCitizenEmerged) {
    const arrivals = ctx.tripBridge?.drainBayArrivals?.();
    if (!arrivals || !arrivals.length) return 0;
    let emerged = 0;
    for (let i = 0; i < arrivals.length; i++) {
      const arr = arrivals[i];
      if (!arr || !Number.isFinite(arr.x) || !Number.isFinite(arr.z)) continue;
      if (!navWorld.isInCertifiedRegion(arr.x, arr.z)) continue;
      let driverPed = null;
      if (arr.driver && Number.isInteger(arr.driver.pedId) && arr.driver.pedId >= 0) {
        const cand = PEDS[arr.driver.pedId];
        if (cand && cand.active && cand.st === ST_IN_VEHICLE) driverPed = cand;
      }
      if (!driverPed) {
        // Bind an arriving in-vehicle Gambir citizen to this real physical car/drop-off arrival
        for (let pi = 0; pi < PEDS.length; pi++) {
          const cand = PEDS[pi];
          if (!cand || !cand.active || cand.st !== ST_IN_VEHICLE) continue;
          if (arr.isDropoff || arr.isDisasterEgress || cand.goalType === 'driving_private' || cand.goalType === 'border_reenter') {
            driverPed = cand;
            break;
          }
        }
      }
      if (!driverPed) continue;
      const exitBaseX = Number.isFinite(arr.doorX) ? arr.doorX : arr.x;
      const exitBaseZ = Number.isFinite(arr.doorZ) ? arr.doorZ : arr.z;
      const spot = _findSpacedWalkableExit(driverPed, exitBaseX, exitBaseZ);
      if (!spot) continue;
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

  /**
   * Stasiun Gambir Living Rail Arrival Waves:
   * When a real KAI/KRL train stops with open doors (`doorOpen > 0.30`) at Stasiun Gambir / Juanda,
   * release a causal wave of `4..7` arriving citizens (travelers/commuters currently `ST_IN_VEHICLE`)
   * spaced cleanly out of the verified station portals into the plaza/drop-off/parking/busway network.
   */
  function stepRailArrivalWaves(PEDS, simT, onWaveCitizenEmerged) {
    const trains = ctx.TRAINS;
    const portals = navWorld.railPortals;
    if (!trains || !trains.length || !portals || !portals.length) return 0;
    let totalEmerged = 0;
    for (let ti = 0; ti < trains.length; ti++) {
      const T = trains[ti];
      if (!T || !(T.doorOpen > 0.30) || !T.c?.pl) continue;
      const lastT = _lastRailWaveT.get(T) ?? -999;
      if (simT - lastT < 26.0) continue;
      const tp = T.c.pl.at(Math.max(0, Math.min(T.c.pl.L, T.h)));
      let bestRp = null, bestD = 145;
      for (let pi = 0; pi < portals.length; pi++) {
        const rp = portals[pi];
        const d = Math.hypot(tp[0] - (rp.platX ?? rp.x), tp[1] - (rp.platZ ?? rp.z));
        if (d < bestD) { bestD = d; bestRp = rp; }
      }
      if (!bestRp) continue;

      _lastRailWaveT.set(T, simT);
      const wantWave = 4 + ((Math.floor(simT) + ti) % 4);
      let waveEmerged = 0;
      for (let i = 0; i < PEDS.length && waveEmerged < wantWave; i++) {
        const h = PEDS[i];
        if (!h || !h.active || h.st !== ST_IN_VEHICLE) continue;
        if (h.goalType !== 'rail_station' && h.goalType !== 'border_reenter' && h.role !== 'traveler') continue;
        const spot = _findSpacedWalkableExit(h, bestRp.x, bestRp.z);
        if (!spot) break;
        h._portalTransitionTick = true;
        h.x = h.prevX = spot.x;
        h.z = h.prevZ = spot.z;
        h.y = h.prevY = spot.y;
        h.st = ST_WALK_SURFACE;
        h.locMode = LOC_WALK;
        h.currentActivity = `Baru turun kereta · ${bestRp.name}`;
        h.urgency = Math.min(0.95, Math.max(h.urgency || 0.4, 0.72));
        spatialHash?.insertSingle?.(h);
        stats.transitAlightings++;
        waveEmerged++;
        totalEmerged++;
        if (onWaveCitizenEmerged) onWaveCitizenEmerged(h, simT);
      }
      if (waveEmerged > 0) {
        stats.railArrivalWaves = (stats.railArrivalWaves || 0) + 1;
      }
    }
    return totalEmerged;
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
    let targetX = h.x, targetZ = h.z;
    let mode = 'parking';
    let chosenBp = null;
    if (h.goalType === 'border_reenter' && navWorld.borderPortals.length) {
      // Return coherently through the matching regional corridor portal (never teleport across town!)
      const matched = h.returnBorderId
        ? navWorld.borderPortals.find((b) => b.id === h.returnBorderId && b.verified)
        : null;
      const bp = matched || navWorld.borderPortals[Math.floor(rng() * navWorld.borderPortals.length)];
      if (bp?.verified) { targetX = bp.x; targetZ = bp.z; mode = 'border'; chosenBp = bp; }
    } else if (h.goalType === 'halte_tj' && navWorld.haltePortals.length) {
      const hp = navWorld.haltePortals[Math.floor(rng() * navWorld.haltePortals.length)];
      if (hp) { targetX = hp.entryX; targetZ = hp.entryZ; mode = 'halte'; }
    } else if (h.goalType === 'rail_station' && navWorld.railPortals.length) {
      const rp = navWorld.railPortals[Math.floor(rng() * navWorld.railPortals.length)];
      if (rp) { targetX = rp.x; targetZ = rp.z; mode = 'rail'; }
    }

    const spot = _findSpacedWalkableExit(h, targetX, targetZ);
    if (!spot) {
      // Portal exit temporarily crowded -> wait 1.5s cleanly instead of stacking or stepping on road!
      h.stT = 1.5;
      return false;
    }

    h._portalTransitionTick = true;
    h.x = h.prevX = spot.x;
    h.z = h.prevZ = spot.z;
    h.y = h.prevY = spot.y;
    if (mode === 'border' && chosenBp) {
      h.regionOrigin = chosenBp.targetRegion;
      h.crossRegionOrigin = true;
      h.tripsDone = 0;
      stats.crossRegionArrivals++;
    } else if (mode === 'halte' || mode === 'rail') {
      stats.transitAlightings++;
    }
    h.st = ST_WALK_SURFACE;
    h.locMode = LOC_WALK;
    spatialHash?.insertSingle?.(h);
    return true;
  }

  function tryBoardWaitingTransit(h) {
    if (h.goalType === 'halte_tj' && h.goalObj) {
      if (findArrivingBusNear(h.goalObj.x, h.goalObj.z, 54)) {
        h.st = ST_BOARDING_TRANSIT;
        h.stT = 1.4;
        return true;
      }
    } else if (h.goalType === 'rail_station' && h.goalObj) {
      if (findArrivingTrainNear(h.goalObj.platX, h.goalObj.platZ, 125)) {
        h.st = ST_BOARDING_TRANSIT;
        h.stT = 1.6;
        return true;
      }
    }
    return false;
  }

  function finishBoarding(h) {
    stats.transitBoardings++;
    h.st = ST_IN_VEHICLE;
    h.stT = 14 + rng() * 24;
    h.currentActivity = h.goalType === 'rail_station' ? 'Naik kereta antar-regional' : 'Naik TransJakarta';
  }

  return {
    findArrivingBusNear,
    findArrivingTrainNear,
    beginHalteWait,
    beginRailWait,
    releaseParkingReservation,
    beginParkingTransfer,
    consumeBayArrivals,
    stepRailArrivalWaves,
    beginCrossRegionDeparture,
    completeVehicleOrRegionalTrip,
    tryBoardWaitingTransit,
    finishBoarding,
  };
}
