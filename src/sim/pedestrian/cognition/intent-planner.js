/**
 * Autonomous Goal & Intent Planner (Cognition Subsystem).
 *
 * Every trip carries an explicit causal `intentKind`, `intentReason`, `scheduleContext`,
 * valid semantic destination, and verified portal. Zero decorative random wandering.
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
} from '../contracts/states.js';

export function createIntentPlanner({ ctx, navWorld, catalog, pathPlanner, wCtx, rng, releaseSeat, releaseParkingReservation }) {
  const _doorSnap = { found: false, x: 0, z: 0, y: 0.24, surf: 0, clearanceM: 0 };

  function assignNextGoal(h, simT) {
    if (releaseSeat) releaseSeat(h);
    if (releaseParkingReservation) releaseParkingReservation(h);
    h.replanCount = 0;
    const hr = wCtx?.hour ?? 9.0;
    const isMorning = hr >= 5.5 && hr < 10.5;
    const isMidday  = hr >= 10.5 && hr < 15.5;
    const isRushOut = hr >= 16.0 && hr < 20.5;
    const isNight   = hr >= 20.5 || hr < 5.5;
    const todLabel  = isMorning ? 'pagi' : isMidday ? 'siang' : isRushOut ? 'sore_pulang' : 'malam';

    // 1) Cross-region commuter departure (nearest verified border portal for natural regional flow)
    const nearBorder = catalog.pickBorderPortal(h.x, h.z, rng, true);
    const nearBorderDist = nearBorder ? Math.hypot(nearBorder.x - h.x, nearBorder.z - h.z) : 9999;
    const wantBorderExit = (isRushOut && rng() < 0.28)
      || (isNight && rng() < 0.34)
      || (h.crossRegionOrigin && h.tripsDone >= 1 && rng() < 0.45)
      || (nearBorderDist < 190 && rng() < 0.30)
      || (rng() < 0.14);
    if (wantBorderExit && nearBorder && nearBorderDist > 18 && nearBorderDist < 620) {
      if (pathPlanner.planPath(h, nearBorder.x, nearBorder.z, simT)) {
        h.intentKind = INTENT_CROSS_REGION;
        h.intentReason = `Lintas regional (${todLabel}) menuju ${nearBorder.targetRegion}`;
        h.goalType = 'border_exit';
        h.goalObj = nearBorder;
        h.currentActivity = `Menuju ${nearBorder.name}`;
        h.st = ST_WALK_SURFACE;
        return true;
      }
    }

    // 2) Multimodal Transit: Halte TransJakarta or Stasiun Gambir / Juanda (KAI/KRL)
    const wantTransit = (h.role === 'traveler' && rng() < 0.58)
      || ((isMorning || isRushOut) && rng() < 0.28)
      || (isMidday && rng() < 0.18);
    if (wantTransit) {
      const useRail = (h.role === 'traveler' || rng() < 0.40) && navWorld.railPortals.length > 0;
      if (useRail) {
        // Pick nearest rail portal
        let bestRp = null, bestD = Infinity;
        for (let i = 0; i < navWorld.railPortals.length; i++) {
          const rp = navWorld.railPortals[i];
          const d = Math.hypot(rp.x - h.x, rp.z - h.z);
          if (d > 16 && d < bestD) { bestD = d; bestRp = rp; }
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
      } else if (navWorld.haltePortals.length > 0) {
        let bestHp = null, bestD = Infinity;
        for (let i = 0; i < navWorld.haltePortals.length; i++) {
          const hp = navWorld.haltePortals[i];
          const d = Math.hypot(hp.entryX - h.x, hp.entryZ - h.z);
          if (d > 16 && d < bestD) { bestD = d; bestHp = hp; }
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
      }
    }

    // 3) Verified Gambir Building Entry (SimCity proximity utility: nearby doors first!)
    const wantBuilding = rng() < (isNight ? 0.56 : 0.50);
    if (wantBuilding && catalog.venues.length) {
      let kindPref = null;
      let intentKind = INTENT_CIVIC_ERRAND;
      if (isMorning && (h.role === 'office' || h.role === 'executive' || h.role === 'satpam')) {
        kindPref = 'office'; intentKind = INTENT_WORK_COMMUTE;
      } else if (isMidday && rng() < 0.48) {
        kindPref = 'dining'; intentKind = INTENT_DINING_SHOP;
      } else if (isNight) {
        kindPref = 'home'; intentKind = INTENT_RETURN_HOME;
      } else if (h.role === 'courier' || h.role === 'ojol') {
        kindPref = rng() < 0.5 ? 'dining' : 'office'; intentKind = INTENT_DINING_SHOP;
      } else if (h.role === 'resident') {
        kindPref = rng() < 0.45 ? 'retail' : 'home'; intentKind = kindPref === 'home' ? INTENT_RETURN_HOME : INTENT_DINING_SHOP;
      } else if (h.role === 'student') {
        kindPref = 'school'; intentKind = INTENT_WORK_COMMUTE;
      }
      const v = catalog.pickVenue(kindPref, h.x, h.z, h, simT, rng, 190)
        || catalog.pickVenue(null, h.x, h.z, h, simT, rng, 260)
        || catalog.pickVenue(null, h.x, h.z, h, simT, rng, 520);
      if (v) {
        const door = v.doors[Math.floor(rng() * v.doors.length)] || { x: v.doorX, z: v.doorZ };
        if (pathPlanner.planPath(h, door.x, door.z, simT)) {
          h.intentKind = intentKind;
          h.intentReason = `Masuk portal ${v.name} (${todLabel})`;
          h.goalType = 'building';
          h.goalObj = v;
          h.currentActivity = `Menuju ${v.name}`;
          h.st = ST_WALK_SURFACE;
          return true;
        }
      }
    }

    // 4) Real Physical Parked Vehicle Access (SimCity Car-Door -> Launch into Gambir Traffic!)
    if (rng() < 0.24) {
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
        const cand = catalog.parking[Math.floor(rng() * catalog.parking.length)];
        if (cand && Math.hypot(cand.x - h.x, cand.z - h.z) <= 240) bay = cand;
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
    }

    // 5) Verified Gambir Bench / Seat Rest (Monas, Stasiun Gambir, Balai Kota)
    if (navWorld.verifiedSeats.length && rng() < 0.28) {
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
    }

    // 6) Verified Gambir Civic / Monas Promenade Destination
    if (catalog.landmarks.length) {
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

    // 7) Verified nearby sidewalk walk toward certified civic activity (never unanchored random!)
    const snap = { found: false, x: 0, z: 0, y: 0.24, surf: 0, clearanceM: 0 };
    const ang = rng() * Math.PI * 2;
    const ok = navWorld.findNearestWalkable(h.x + Math.cos(ang) * 42, h.z + Math.sin(ang) * 42, 16, 0.5, snap);
    if (ok.found && navWorld.isInCertifiedRegion(snap.x, snap.z) && pathPlanner.planPath(h, snap.x, snap.z, simT)) {
      h.intentKind = INTENT_CIVIC_ERRAND;
      h.intentReason = `Mencari akses trotoar lanjutan (${todLabel})`;
      h.goalType = 'stroll';
      h.goalObj = null;
      h.currentActivity = 'Berjalan di koridor Gambir';
      h.st = ST_WALK_SURFACE;
      return true;
    }
    return false;
  }

  return { assignNextGoal };
}
