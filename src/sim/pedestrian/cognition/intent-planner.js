import { transitAccessOpen } from '../mobility/transit-doors.js';
/**
 * Autonomous Goal & Intent Planner (Cognition Subsystem — Utility AI Brain 2.0).
 *
 * Evaluates persistent citizen needs (`hunger`, `fatigue`, `urgency`), pace traits,
 * weather/rain shelter, and contextual Jakarta time-of-day via `rankIntentUtilities`.
 * Every trip carries an explicit causal `intentKind`, `intentReason`, valid semantic
 * destination, and verified portal. Zero decorative random wandering.
 */
import {
  ST_WALK_SURFACE,
  INTENT_WORK_COMMUTE,
  INTENT_RETURN_HOME,
  INTENT_TRANSIT_TJ,
  INTENT_TRANSIT_RAIL,
  INTENT_CROSS_REGION,
  INTENT_DINING_SHOP,
  INTENT_PARK_REST,
  INTENT_CIVIC_ERRAND,
  INTENT_PARKING_ACCESS,
  INTENT_EVACUATE,
  INTENT_RAIN_SHELTER,
} from '../contracts/states.js';
import { rankIntentUtilities } from './utility-brain.js';

export function createIntentPlanner({ ctx, navWorld, catalog, pathPlanner, wCtx, stats, rng, releaseSeat, releaseParkingReservation }) {
  const _doorSnap = { found: false, x: 0, z: 0, y: 0.24, surf: 0, clearanceM: 0 };
  const _fleeSmp = { walkable: false, surf: 0, y: 0.24, clearanceM: 0, isBusway: false, isRoad: false, isCrosswalk: false };
  const _FLEE_ANG = [0, 0.45, -0.45, 0.90, -0.90, 1.35, -1.35, 1.80, -1.80, 2.45, -2.45, Math.PI];

  function pickTacticalFleeDir(h, rawX, rawZ, dt, out) {
    const rLen = Math.hypot(rawX || 0, rawZ || 0);
    const rx = rLen > 1e-3 ? rawX / rLen : 1, rz = rLen > 1e-3 ? rawZ / rLen : 0;
    const isOk = (s, px, pz) => s.walkable && !s.isBusway && !s.isRoad && s.surf >= 4
      && Math.abs(s.y - h.y) <= 0.72 && navWorld.isInCertifiedRegion(px, pz)
      && !ctx.disaster?.blocked?.(px,pz,.18,s.y)
      && (!(h._trapT>0) || Math.hypot(px-h._trapX,pz-h._trapZ)>=Math.min(4,Math.hypot(h.x-h._trapX,h.z-h._trapZ)));
    if ((h._fleeHoldT || 0) > 0 && Number.isFinite(h._fleeUx)) {
      h._fleeHoldT = Math.max(0, h._fleeHoldT - dt);
      const px = h.x + h._fleeUx * .45, pz = h.z + h._fleeUz * .45;
      navWorld.sample(px, pz, h.y, _fleeSmp);
      if (isOk(_fleeSmp, px, pz)) { out.x = h._fleeUx; out.z = h._fleeUz; return true; }
    }
    const side = h.dodgeSide || 1, hasPrev = Number.isFinite(h._fleeUx);
    let bestScore = -1e9, bestX = rx, bestZ = rz, found = false;
    for (let i = 0; i < _FLEE_ANG.length; i++) {
      const ang = _FLEE_ANG[i] * side, ca = Math.cos(ang), sa = Math.sin(ang);
      const ux = rx * ca - rz * sa, uz = rx * sa + rz * ca;
      const closeX=h.x+ux*.45,closeZ=h.z+uz*.45;
      navWorld.sample(closeX,closeZ,h.y,_fleeSmp);
      if(!isOk(_fleeSmp,closeX,closeZ)) continue;
      const px1 = h.x + ux * 1.6, pz1 = h.z + uz * 1.6;
      navWorld.sample(px1, pz1, h.y, _fleeSmp);
      if (!isOk(_fleeSmp, px1, pz1)) continue;
      const clr = Math.min(1.5, _fleeSmp.clearanceM || 0);
      const px2 = h.x + ux * 3.6, pz2 = h.z + uz * 3.6;
      navWorld.sample(px2, pz2, h.y, _fleeSmp);
      const farOk = isOk(_fleeSmp, px2, pz2);
      const sc = (ux * rx + uz * rz) * 1.45 + (farOk ? 0.95 : 0) + clr * 0.35 + (hasPrev ? (ux * h._fleeUx + uz * h._fleeUz) * 0.55 : 0);
      if (sc > bestScore) { bestScore = sc; bestX = ux; bestZ = uz; found = true; }
    }
    h._fleeUx = bestX; h._fleeUz = bestZ; h._fleeHoldT = found ? 0.55 : 0;
    out.x = found ? bestX : 0; out.z = found ? bestZ : 0;
    return found;
  }

  function _trySpecificVenue(h, venueId, intentKind, reasonPrefix, maxDist, simT) {
    if (venueId < 0 || !catalog.venues.length) return false;
    const v = catalog.venues.find((vn) => vn.id === venueId);
    if (!v || (v.aff && (v.aff.destroyed || v.aff.burning || v.aff.contaminated))) return false;
    if (h.routeMem && h.routeMem.isPortalFailed(v.id, simT)) return false;
    const d = Math.hypot(v.doorX - h.x, v.doorZ - h.z);
    if (d < 16 || d > maxDist) return false;
    const door = v.doors[Math.floor(rng() * v.doors.length)] || { x: v.doorX, z: v.doorZ };
    if (!pathPlanner.planPath(h, door.x, door.z, simT)) return false;
    h.intentKind = intentKind;
    h.intentReason = `${reasonPrefix} ${v.name}`;
    h.goalType = 'building';
    h.goalObj = v;
    h.currentActivity = `Menuju ${v.name}`;
    h.st = ST_WALK_SURFACE;
    return true;
  }

  function _tryBuildingGoal(h, kindPref, intentKind, reasonPrefix, maxDist, simT) {
    const v = catalog.pickVenue(kindPref, h.x, h.z, h, simT, rng, maxDist);
    if (!v) return false;
    const door = v.doors[Math.floor(rng() * v.doors.length)] || { x: v.doorX, z: v.doorZ };
    if (!pathPlanner.planPath(h, door.x, door.z, simT)) return false;
    h.intentKind = intentKind;
    h.intentReason = `${reasonPrefix} ${v.name}`;
    h.goalType = 'building';
    h.goalObj = v;
    h.currentActivity = `Menuju ${v.name}`;
    h.st = ST_WALK_SURFACE;
    return true;
  }

  function assignNextGoal(h, simT, queuePressure = 0) {
    h.needsReplan = false;
    h._routeRetryAt = 0;
    if (releaseSeat) releaseSeat(h);
    if (releaseParkingReservation) releaseParkingReservation(h);
    h.replanCount = 0;
    const hr = wCtx?.hour ?? 9.0;
    const isMorning = hr >= 5.5 && hr < 10.5;
    const isMidday  = hr >= 10.5 && hr < 15.5;
    const isRushOut = hr >= 16.0 && hr < 20.5;
    const isNight   = hr >= 20.5 || hr < 5.5;
    const todLabel  = isMorning ? 'pagi' : isMidday ? 'siang' : isRushOut ? 'sore_pulang' : 'malam';
    const localRain = typeof ctx?.rainAtSafe === 'function' ? ctx.rainAtSafe(h.x, h.z) : (wCtx?.rain || 0);

    const nearBorder = catalog.pickBorderPortal(h.x, h.z, rng, true);
    const nearBorderDist = nearBorder ? Math.hypot(nearBorder.x - h.x, nearBorder.z - h.z) : 9999;
    const ranked = rankIntentUtilities(
      h, wCtx || hr, localRain, nearBorderDist,
      navWorld.railPortals.length > 0,
      navWorld.haltePortals.length > 0,
      catalog.parking.length > 0 || Boolean(ctx?.tripBridge?.findNearestOccupiedBay),
      navWorld.verifiedSeats.length > 0,
      queuePressure
    );

    for (let ci = 0; ci < ranked.length; ci++) {
      const cand = ranked[ci];
      if (cand.score < 0) continue;

      if (cand.key === 'rain_shelter' && catalog.venues.length) {
        if (_tryBuildingGoal(h, null, INTENT_RAIN_SHELTER, 'Berteduh hujan di', 160, simT)) return true;
      } else if (cand.key === 'mosque_prayer') {
        const mosqueLm = catalog.landmarks.find((l) => l.kind === 'mosque' || /istiqlal|masjid/i.test(l.name));
        if (mosqueLm && Math.hypot(mosqueLm.x - h.x, mosqueLm.z - h.z) > 16
            && pathPlanner.planPath(h, mosqueLm.x, mosqueLm.z, simT)) {
          h.intentKind = INTENT_CIVIC_ERRAND;
          h.intentReason = `Sholat / ibadah (${todLabel}) di ${mosqueLm.name}`;
          h.goalType = 'landmark';
          h.goalObj = mosqueLm;
          h.currentActivity = `Menuju ${mosqueLm.name}`;
          h.st = ST_WALK_SURFACE;
          if (stats) stats.prayerTrips = (stats.prayerTrips || 0) + 1;
          return true;
        }
      } else if (cand.key === 'border_exit' && nearBorder && nearBorderDist > 18 && nearBorderDist < 620) {
        if (pathPlanner.planPath(h, nearBorder.x, nearBorder.z, simT)) {
          h.intentKind = INTENT_CROSS_REGION;
          h.intentReason = `Lintas regional (${todLabel}) menuju ${nearBorder.targetRegion}`;
          h.goalType = 'border_exit';
          h.goalObj = nearBorder;
          h.currentActivity = `Menuju ${nearBorder.name}`;
          h.st = ST_WALK_SURFACE;
          return true;
        }
      } else if (cand.key === 'rail_station' && navWorld.railPortals.length) {
        let bestRp = null, bestD = Infinity;
        for (let i = 0; i < navWorld.railPortals.length; i++) {
          const rp = navWorld.railPortals[i];
          const d = Math.hypot(rp.x - h.x, rp.z - h.z);
          if (d > 16 && d < bestD && transitAccessOpen(ctx, rp, true)) { bestD = d; bestRp = rp; }
        }
        if (bestRp && pathPlanner.planPath(h, bestRp.x, bestRp.z, simT)) {
          h.intentKind = INTENT_TRANSIT_RAIL;
          h.intentReason = `Naik kereta (${todLabel})`;
          h.goalType = 'rail_station';
          h.goalObj = bestRp;
          h.currentActivity = `Ke ${bestRp.name}`;
          h.st = ST_WALK_SURFACE;
          return true;
        }
      } else if (cand.key === 'halte_tj' && navWorld.haltePortals.length) {
        let bestHp = null, bestD = Infinity;
        for (let i = 0; i < navWorld.haltePortals.length; i++) {
          const hp = navWorld.haltePortals[i];
          const d = Math.hypot(hp.entryX - h.x, hp.entryZ - h.z);
          if (d > 16 && d < bestD && transitAccessOpen(ctx, hp, false)) { bestD = d; bestHp = hp; }
        }
        if (bestHp && pathPlanner.planPath(h, bestHp.entryX, bestHp.entryZ, simT)) {
          h.intentKind = INTENT_TRANSIT_TJ;
          h.intentReason = `Naik TransJakarta (${todLabel})`;
          h.goalType = 'halte_tj';
          h.goalObj = bestHp;
          h.currentActivity = `Ke ${bestHp.name}`;
          h.st = ST_WALK_SURFACE;
          return true;
        }
      } else if (cand.key === 'dining' && catalog.venues.length) {
        if (_trySpecificVenue(h, h.favDiningId ?? -1, INTENT_DINING_SHOP, `Kuliner favorit (${todLabel}) di`, 240, simT)) return true;
        if (_tryBuildingGoal(h, 'dining', INTENT_DINING_SHOP, `Makan/ngopi (${todLabel}) di`, 220, simT)) return true;
      } else if (cand.key === 'building' && catalog.venues.length) {
        let kindPref = null, intentKind = INTENT_CIVIC_ERRAND;
        if (isMorning && (h.role === 'office' || h.role === 'executive' || h.role === 'satpam')) {
          if (_trySpecificVenue(h, h.workVenueId ?? -1, INTENT_WORK_COMMUTE, `Berangkat kerja (${todLabel}) ke`, 290, simT)) return true;
          kindPref = 'office'; intentKind = INTENT_WORK_COMMUTE;
        } else if (isNight) {
          kindPref = 'home'; intentKind = INTENT_RETURN_HOME;
        } else if (h.role === 'student') {
          kindPref = 'school'; intentKind = INTENT_WORK_COMMUTE;
        } else if (h.role === 'resident') {
          kindPref = rng() < 0.45 ? 'retail' : 'home';
          intentKind = kindPref === 'home' ? INTENT_RETURN_HOME : INTENT_DINING_SHOP;
        }
        if (_tryBuildingGoal(h, kindPref, intentKind, `Masuk portal (${todLabel})`, 240, simT)) return true;
      } else if (cand.key === 'parking') {
        const tb = ctx?.tripBridge;
        let bay = null;
        if (tb?.findNearestOccupiedBay) {
          const liveBay = tb.findNearestOccupiedBay(h.x, h.z, 210, simT, h.citizenId, null, h.y);
          if (liveBay && navWorld.isInCertifiedRegion(liveBay.x, liveBay.z)) {
            const okDoor = navWorld.findNearestWalkable(liveBay.doorX ?? liveBay.x, liveBay.doorZ ?? liveBay.z, 8.0, 0.40, _doorSnap);
            if (okDoor.found && navWorld.isInCertifiedRegion(_doorSnap.x, _doorSnap.z)) {
              bay = { bayIdx: liveBay.bayIdx, x: _doorSnap.x, z: _doorSnap.z, y: _doorSnap.y, vehX: liveBay.x, vehZ: liveBay.z };
            }
          }
        }
        if (!bay && catalog.parking.length) {
          const c = catalog.parking[Math.floor(rng() * catalog.parking.length)];
          if (c && Math.hypot(c.x - h.x, c.z - h.z) <= 240) bay = c;
        }
        if (bay && Math.hypot(bay.x - h.x, bay.z - h.z) > 6 && pathPlanner.planPath(h, bay.x, bay.z, simT)) {
          const reserved = !tb?.reserveBayForDriver || tb.reserveBayForDriver(bay.bayIdx, h.id, simT);
          if (reserved) {
            h.reservedBayIdx = bay.bayIdx;
            const destV = catalog.venues.length ? catalog.venues[Math.floor(rng() * catalog.venues.length)] : null;
            bay.tripDest = destV ? { id: destV.id, x: destV.doorX, z: destV.doorZ } : null;
            h.intentKind = INTENT_PARKING_ACCESS;
            h.intentReason = `Mengambil kendaraan parkir (${todLabel})`;
            h.goalType = 'parking';
            h.goalObj = bay;
            h.currentActivity = 'Berjalan ke pintu kendaraan parkir';
            h.st = ST_WALK_SURFACE;
            return true;
          }
        }
      } else if (cand.key === 'seat' && navWorld.verifiedSeats.length) {
        let bestSeat = null, bestD = 160;
        for (let k = 0; k < 18; k++) {
          const st = navWorld.verifiedSeats[Math.floor(rng() * navWorld.verifiedSeats.length)];
          if (!st || st.occ >= 0) continue;
          const d = Math.hypot(st.appX - h.x, st.appZ - h.z);
          if (d > 4 && d < bestD) { bestD = d; bestSeat = st; }
        }
        if (bestSeat && pathPlanner.planPath(h, bestSeat.appX, bestSeat.appZ, simT)) {
          bestSeat.occ = h.id;
          h.seatRef = bestSeat;
          h.intentKind = INTENT_PARK_REST;
          h.intentReason = `Istirahat duduk (${todLabel})`;
          h.goalType = 'seat';
          h.goalObj = bestSeat;
          h.currentActivity = 'Duduk istirahat';
          h.st = ST_WALK_SURFACE;
          return true;
        }
      } else if (cand.key === 'landmark' && catalog.landmarks.length) {
        for (let t = 0; t < 8; t++) {
          const lm = catalog.landmarks[Math.floor(rng() * catalog.landmarks.length)];
          const d = Math.hypot(lm.x - h.x, lm.z - h.z);
          if (d < 22 || d > 540) continue;
          if (pathPlanner.planPath(h, lm.x, lm.z, simT)) {
            h.intentKind = lm.kind === 'park' ? INTENT_PARK_REST : (lm.kind === 'dining' ? INTENT_DINING_SHOP : INTENT_CIVIC_ERRAND);
            h.intentReason = `Kunjungan ${lm.name} (${todLabel})`;
            h.goalType = 'landmark';
            h.goalObj = lm;
            h.currentActivity = `Menuju ${lm.name}`;
            h.st = ST_WALK_SURFACE;
            return true;
          }
        }
      }
    }

    if (catalog.venues.length && _tryBuildingGoal(h, null, INTENT_CIVIC_ERRAND, `Aktivitas Gambir (${todLabel})`, 600, simT)) {
      return true;
    }
    // A rejected reservation may already have written a complete path.
    h.wpIdx = h.wpLen = 0;
    h.goalObj = h.goalType = null;
    h.needsReplan = true;
    h._routeRetryAt = simT + .12 + ((h.id || 0) % 11) * .025;
    return false;
  }

  function assignDisasterEvacuationGoal(h, disOut, simT) {
    if (releaseSeat) releaseSeat(h);
    if (releaseParkingReservation) releaseParkingReservation(h);
    if (!pathPlanner.hasBudget()) return false;
    if (disOut.shelterPref === 'open_park' && catalog.landmarks.length) {
      let best = null, bestD = Infinity;
      for (let i = 0; i < catalog.landmarks.length; i++) {
        const lm = catalog.landmarks[i];
        if (lm.kind !== 'park' && lm.kind !== 'plaza') continue;
        const d = Math.hypot(lm.x - h.x, lm.z - h.z);
        if (d > 10 && d < bestD) { bestD = d; best = lm; }
      }
      if (best) {
        if (!pathPlanner.planPath(h, best.x, best.z, simT)) return false;
        h.intentKind = INTENT_EVACUATE; h.intentReason = `Evakuasi ruang terbuka -> ${best.name}`;
        h.goalType = 'landmark'; h.goalObj = best; h.st = ST_WALK_SURFACE;
        return true;
      }
    }
    if (disOut.shelterPref === 'indoor_bunker' && catalog.venues.length) {
      return _tryBuildingGoal(h, null, INTENT_EVACUATE, 'Mencari perlindungan di', 180, simT);
    }
    const fx = h.x + (disOut.fleeDirX ?? 1) * 55, fz = h.z + (disOut.fleeDirZ ?? 0) * 55;
    const ok = navWorld.findNearestWalkable(fx, fz, 24, 0.45, _doorSnap);
    if (ok.found && !ctx.disaster?.blocked?.(_doorSnap.x,_doorSnap.z,.4,_doorSnap.y)
        && pathPlanner.planPath(h, _doorSnap.x, _doorSnap.z, simT)) {
      h.intentKind = INTENT_EVACUATE; h.intentReason = 'Evakuasi menjauhi episentrum bencana';
      h.goalType = 'evacuate'; h.goalObj = null; h.st = ST_WALK_SURFACE;
      return true;
    }
    return false;
  }

  return { assignNextGoal, assignDisasterEvacuationGoal, pickTacticalFleeDir };
}
