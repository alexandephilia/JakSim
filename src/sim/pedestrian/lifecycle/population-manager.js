/**
 * Render-Independent Pedestrian Population & Persistent Identity Manager (Lifecycle Subsystem).
 *
 * Manages Gambir Validation Region #1's controlled population (`420` desktop / `220` mobile,
 * overrideable via `?gambirPop=N`), 1:1 `citizenLedger` identity binding, zero spawn overlap,
 * and continuous off-camera simulation completely independent of rendering.
 */
import {
  generateContinuousHumanTraits,
  packAgeBuildRain,
  JAKARTA_PROFILES,
  PROFILE_OFFICE,
  CLIP_IDLE,
  UPPER_NONE,
} from '../../human-rig-bat.js';
import {
  HEALTH_ALIVE,
  LOC_INDOOR,
  LOC_WALK,
  LOC_TRANSIT_TJ,
  LOC_TRANSIT_RAIL,
  WAIT_NONE,
  WAIT_TRANSIT_ARRIVAL,
} from '../../citizen-ledger.js';
import {
  ST_INDOOR,
  ST_WALK_SURFACE,
  ST_WAIT_GATE,
  INTENT_WORK_COMMUTE,
  INTENT_PARK_REST,
  INTENT_TRANSIT_TJ,
  INTENT_TRANSIT_RAIL,
  INTENT_CROSS_REGION,
  INTENT_CIVIC_ERRAND,
  INTENT_PARKING_ACCESS,
  MIN_HUMAN_SEP_M,
} from '../contracts/states.js';
import { createPedestrianRouteMemory } from '../navigation/route-memory.js';
import {
  JAKARTA_SHIRT_PAL,
  UMB_PAL,
  pickRoleForSlot,
  resolveJakartaRoleAndGear,
} from './jakarta-wardrobe.js';

export { resolveJakartaRoleAndGear };

export function createPopulationManager({
  ctx, navWorld, CITY_INTEL, citizenLedger, catalog, pathPlanner, intentPlanner, spatialHash, stats, rng, targetPopulation,
}) {
  const PEDS = [];
  const _slotByCitizen = new Map();
  const _snapTmp = { found: false, x: 0, z: 0, y: 0.24, surf: 0, clearanceM: 0 };

  const pickedCitizens = [];
  const pickedSet = new Set();
  if (citizenLedger && citizenLedger.count > 0) {
    const stride = Math.max(1, Math.floor(citizenLedger.count / (targetPopulation * 6)));
    for (let cid = 0; cid < citizenLedger.count && pickedCitizens.length < targetPopulation; cid += stride) {
      const hx = citizenLedger.posX[cid], hz = citizenLedger.posZ[cid];
      const workId = citizenLedger.workAffId?.[cid] ?? -1;
      const workAff = workId >= 0 ? CITY_INTEL?.items?.[workId] : null;
      const homeId = citizenLedger.homeAffId?.[cid] ?? -1;
      const homeAff = homeId >= 0 ? CITY_INTEL?.items?.[homeId] : null;
      const inGambir = navWorld.isInCertifiedRegion(hx, hz)
        || (workAff && navWorld.isInCertifiedRegion(workAff.x, workAff.z))
        || (homeAff && navWorld.isInCertifiedRegion(homeAff.x, homeAff.z));
      if (inGambir && !pickedSet.has(cid)) { pickedCitizens.push(cid); pickedSet.add(cid); }
    }
    let cidCur = 1;
    const step = Math.max(1, Math.floor(citizenLedger.count / (targetPopulation * 2)));
    while (pickedCitizens.length < targetPopulation && cidCur < citizenLedger.count) {
      if (!pickedSet.has(cidCur)) { pickedCitizens.push(cidCur); pickedSet.add(cidCur); }
      cidCur += step;
    }
  }

  // Spread spawns with strict non-overlap (>= 0.72 m)
  const sep2 = (MIN_HUMAN_SEP_M + 0.16) * (MIN_HUMAN_SEP_M + 0.16);
  function _isClearOfPeers(x, z) {
    for (let j = 0; j < PEDS.length; j++) {
      const q = PEDS[j];
      const dx = q.x - x, dz = q.z - z;
      if (dx * dx + dz * dz < sep2) return false;
    }
    return true;
  }

  function _findSpacedSpawn(baseX, baseZ, radiusM) {
    for (let attempt = 0; attempt < 14; attempt++) {
      const r = attempt === 0 ? 0 : (1.2 + attempt * 1.4);
      const a = rng() * Math.PI * 2;
      const ok = navWorld.findNearestWalkable(baseX + Math.cos(a) * r, baseZ + Math.sin(a) * r, radiusM, 0.50, _snapTmp);
      if (!ok.found || !navWorld.isInCertifiedRegion(_snapTmp.x, _snapTmp.z)) continue;
      if (_isClearOfPeers(_snapTmp.x, _snapTmp.z)) {
        return { x: _snapTmp.x, z: _snapTmp.z, y: _snapTmp.y };
      }
    }
    return null;
  }

  let created = 0;
  for (let i = 0; i < targetPopulation; i++) {
    const cid = i < pickedCitizens.length ? pickedCitizens[i] : -1;
    let spawn = null;
    let regionOrigin = 'gambir_core';
    let crossRegionOrigin = false;
    let initialHalte = null;
    let initialRail = null;
    let initialIndoorVenue = null;
    let initialNearVenue = null;
    let initialParkBay = null;
    let initialSeat = null;

    if (i % 10 === 2 && catalog.venues.length) {
      const iv = catalog.venues[(i * 5) % catalog.venues.length];
      spawn = { x: iv.doorX, z: iv.doorZ, y: iv.doorY };
      initialIndoorVenue = iv;
    } else if (i % 11 === 3 && catalog.venues.length) {
      const nv = catalog.venues[(i * 3) % catalog.venues.length];
      spawn = _findSpacedSpawn(nv.doorX + (rng() - 0.5) * 18, nv.doorZ + (rng() - 0.5) * 18, 16);
      if (spawn) initialNearVenue = nv;
    } else if (i % 15 === 4 && catalog.parking.length) {
      const pb = catalog.parking[(i * 7) % catalog.parking.length];
      spawn = _findSpacedSpawn(pb.x + (rng() - 0.5) * 14, pb.z + (rng() - 0.5) * 14, 14);
      if (spawn) initialParkBay = pb;
    } else if (i % 19 === 6 && navWorld.verifiedSeats.length) {
      const sb = navWorld.verifiedSeats[(i * 3) % navWorld.verifiedSeats.length];
      if (sb && sb.occ < 0) {
        spawn = _findSpacedSpawn(sb.appX + (rng() - 0.5) * 10, sb.appZ + (rng() - 0.5) * 10, 12);
        if (spawn) initialSeat = sb;
      }
    } else if (i % 26 === 0 && navWorld.haltePortals.length) {
      const hp = navWorld.haltePortals[i % navWorld.haltePortals.length];
      spawn = _findSpacedSpawn(hp.entryX, hp.entryZ, 12);
      if (spawn) initialHalte = hp;
    } else if (i % 34 === 1 && navWorld.railPortals.length) {
      const rp = navWorld.railPortals[i % navWorld.railPortals.length];
      spawn = _findSpacedSpawn(rp.x, rp.z, 14);
      if (spawn) initialRail = rp;
    } else if (i % 4 === 0 && navWorld.borderPortals.length) {
      const bp = navWorld.borderPortals[i % navWorld.borderPortals.length];
      if (bp?.verified) {
        spawn = _findSpacedSpawn(bp.x, bp.z, 18);
        if (spawn) { regionOrigin = bp.targetRegion; crossRegionOrigin = true; stats.crossRegionArrivals++; }
      }
    }
    if (!spawn && catalog.landmarks.length) {
      const lm = catalog.landmarks[i % catalog.landmarks.length];
      spawn = _findSpacedSpawn(lm.x + (rng() - 0.5) * 24, lm.z + (rng() - 0.5) * 24, 18);
    }
    if (!spawn && catalog.venues.length) {
      const v = catalog.venues[(i * 7) % catalog.venues.length];
      spawn = _findSpacedSpawn(v.doorX + (rng() - 0.5) * 14, v.doorZ + (rng() - 0.5) * 14, 16);
    }
    if (!spawn && navWorld.verifiedSeats.length) {
      const st = navWorld.verifiedSeats[i % navWorld.verifiedSeats.length];
      spawn = _findSpacedSpawn(st.appX + (rng() - 0.5) * 18, st.appZ + (rng() - 0.5) * 18, 18);
    }
    if (!spawn) continue;

    const seedU32 = ((created + 1) * 2654435761) >>> 0;
    const role = pickRoleForSlot(created, crossRegionOrigin);
    const { styleId, propType, propCol, wantBackpack, shirtOverride } = resolveJakartaRoleAndGear(role, seedU32, rng);
    const prof = JAKARTA_PROFILES[styleId] || JAKARTA_PROFILES[PROFILE_OFFICE];
    const traits = generateContinuousHumanTraits(seedU32, styleId);
    let traitWord = traits.traitWord >>> 0;
    traitWord = wantBackpack ? ((traitWord | (1 << 17)) >>> 0) : ((traitWord & ~(1 << 17)) >>> 0);

    const shirt = shirtOverride || JAKARTA_SHIRT_PAL[seedU32 % JAKARTA_SHIRT_PAL.length];
    const umbCol = UMB_PAL[(seedU32 >>> 5) % UMB_PAL.length];
    const speedBase = role === 'jogger' ? (2.15 + rng() * 0.35)
      : role === 'elder' ? (0.86 + rng() * 0.16)
      : role === 'child' ? (1.18 + rng() * 0.22)
      : (role === 'ojol' || role === 'courier') ? (1.35 + rng() * 0.22)
      : (1.08 + rng() * 0.30);

    const h = {
      id: created,
      citizenId: cid,
      seed: seedU32,
      seed24: seedU32 & 0xffffff,
      active: true,
      role, styleId, traitWord,
      ageBuildRain: packAgeBuildRain(traits.ageBand, traits.buildN, 0),
      scaleX: (prof.scaleX || 1.0) * (traits.scaleX || 1.0),
      scaleY: (prof.scaleY || 1.0) * (traits.scaleY || 1.0),
      scaleZ: (prof.scaleZ || 1.0) * (traits.scaleZ || 1.0),
      colR: shirt[0], colG: shirt[1], colB: shirt[2],
      umbR: umbCol[0], umbG: umbCol[1], umbB: umbCol[2],
      propType, propR: propCol[0], propG: propCol[1], propB: propCol[2],
      hasBackpack: wantBackpack,
      regionOrigin, crossRegionOrigin, tripsDone: 0,
      x: spawn.x, y: spawn.y, z: spawn.z,
      prevX: spawn.x, prevY: spawn.y, prevZ: spawn.z,
      vx: 0, vz: 0, yaw: rng() * Math.PI * 2, prevYaw: 0,
      speed: 0, baseSpd: speedBase,
      st: ST_WALK_SURFACE, stT: 0, waitMaxT: 0,
      waitReasonCode: WAIT_NONE, waitReasonLabel: '',
      waitTargetX: 0, waitTargetZ: 0,
      intentKind: INTENT_CIVIC_ERRAND, intentReason: 'Inisialisasi aktivitas Gambir',
      goalType: 'none', goalObj: null, goalX: spawn.x, goalZ: spawn.z,
      currentActivity: 'Menuju tujuan di Gambir',
      insideAff: null, seatRef: null, locMode: LOC_WALK, healthState: HEALTH_ALIVE,
      reservedBayIdx: -1, drivenVehUid: -1, drivenBayIdx: -1,
      _portalTransitionTick: false,
      wpX: new Float64Array(64), wpZ: new Float64Array(64), wpLen: 0, wpIdx: 0,
      progRefX: spawn.x, progRefZ: spawn.z, progGoalD: 0, progT: 0,
      turnAccum: 0, blockedT: 0, replanCount: 0, needsReplan: false,
      dodgeSide: (created & 1) ? 1 : -1, dodgeLockT: 0, _lastStepFwdDot: 1, smDirX: 0, smDirZ: 0,
      routeMem: createPedestrianRouteMemory(),
      climbX0: 0, climbY0: 0, climbZ0: 0, climbX1: 0, climbY1: 0, climbZ1: 0, climbU: 0, climbLen: 1,
      clipA: CLIP_IDLE, clipB: CLIP_IDLE, clipBlend: 0,
      upperClip: UPPER_NONE, upperWeight: 0,
      animPhase: rng(), prevAnimPhase: 0,
      mv: 0, prevMv: 0, stride: 0, prevStride: 0,
      sit: 0, prevSit: 0, umb: 0, prevUmb: 0,
      phase: rng() * Math.PI * 2, slopePitch: 0, freqJitter: 0.90 + rng() * 0.22,
      _tileGx: 0, _tileGz: 0, _fineGx: 0, _fineGz: 0,
    };
    h.prevYaw = h.yaw;
    h.prevAnimPhase = h.animPhase;
    h.smDirX = Math.cos(h.yaw);
    h.smDirZ = -Math.sin(h.yaw);

    if (cid >= 0) {
      _slotByCitizen.set(cid, h);
      if (citizenLedger) {
        citizenLedger.posX[cid] = h.x;
        citizenLedger.posZ[cid] = h.z;
        citizenLedger.locMode[cid] = LOC_WALK;
      }
    }

    if (initialIndoorVenue?.aff) {
      const entered = citizenLedger && cid >= 0
        ? citizenLedger.enterBuilding(cid, initialIndoorVenue.aff.id, 0, { wCtx: ctx?.worldContext })
        : true;
      if (entered) {
        h.st = ST_INDOOR;
        h.insideAff = initialIndoorVenue.aff;
        h.locMode = LOC_INDOOR;
        h.stT = 2.0 + rng() * 16.0;
        h.intentKind = INTENT_WORK_COMMUTE;
        h.intentReason = `Beraktivitas di dalam ${initialIndoorVenue.name}`;
        h.goalType = 'building';
        h.goalObj = initialIndoorVenue;
        h.currentActivity = `Di dalam ${initialIndoorVenue.name}`;
      } else {
        const sp = _findSpacedSpawn(initialIndoorVenue.doorX, initialIndoorVenue.doorZ, 16);
        if (sp) { h.x = h.prevX = sp.x; h.z = h.prevZ = sp.z; h.y = h.prevY = sp.y; }
        intentPlanner.assignNextGoal(h, 0);
      }
    } else if (initialNearVenue && pathPlanner.planPath(h, initialNearVenue.doorX, initialNearVenue.doorZ, 0)) {
      h.intentKind = INTENT_WORK_COMMUTE;
      h.intentReason = `Masuk portal ${initialNearVenue.name}`;
      h.goalType = 'building';
      h.goalObj = initialNearVenue;
      h.currentActivity = `Menuju ${initialNearVenue.name}`;
      h.st = ST_WALK_SURFACE;
    } else if (initialParkBay && pathPlanner.planPath(h, initialParkBay.x, initialParkBay.z, 0)
        && (!ctx?.tripBridge?.reserveBayForDriver || ctx.tripBridge.reserveBayForDriver(initialParkBay.bayIdx, h.id, 0))) {
      h.reservedBayIdx = initialParkBay.bayIdx;
      h.intentKind = INTENT_PARKING_ACCESS;
      h.intentReason = 'Mengambil kendaraan parkir Gambir';
      h.goalType = 'parking';
      h.goalObj = initialParkBay;
      h.currentActivity = 'Berjalan ke pintu kendaraan parkir';
      h.st = ST_WALK_SURFACE;
    } else if (initialSeat && initialSeat.occ < 0 && pathPlanner.planPath(h, initialSeat.appX, initialSeat.appZ, 0)) {
      initialSeat.occ = h.id;
      h.seatRef = initialSeat;
      h.intentKind = INTENT_PARK_REST;
      h.intentReason = 'Istirahat duduk di taman Gambir';
      h.goalType = 'seat';
      h.goalObj = initialSeat;
      h.currentActivity = 'Menuju bangku taman';
      h.st = ST_WALK_SURFACE;
    } else if (initialHalte) {
      h.st = ST_WAIT_GATE; h.stT = 0; h.waitMaxT = 15 + rng() * 12;
      h.waitReasonCode = WAIT_TRANSIT_ARRIVAL;
      h.waitReasonLabel = `Menunggu bus TransJakarta · ${initialHalte.name}`;
      h.intentKind = INTENT_TRANSIT_TJ; h.intentReason = `Menunggu bus di ${initialHalte.name}`;
      h.goalType = 'halte_tj'; h.goalObj = initialHalte; h.currentActivity = `Menunggu TransJakarta · ${initialHalte.name}`;
      if (citizenLedger && cid >= 0) citizenLedger.locMode[cid] = LOC_TRANSIT_TJ;
    } else if (initialRail) {
      h.st = ST_WAIT_GATE; h.stT = 0; h.waitMaxT = 14 + rng() * 12;
      h.waitReasonCode = WAIT_TRANSIT_ARRIVAL;
      h.waitReasonLabel = `Menunggu kereta · ${initialRail.name}`;
      h.intentKind = INTENT_TRANSIT_RAIL; h.intentReason = `Menunggu kereta di ${initialRail.name}`;
      h.goalType = 'rail_station'; h.goalObj = initialRail; h.currentActivity = `Menunggu kereta · ${initialRail.name}`;
      if (citizenLedger && cid >= 0) citizenLedger.locMode[cid] = LOC_TRANSIT_RAIL;
    } else if (crossRegionOrigin && i % 8 === 0 && navWorld.borderPortals.length) {
      const nearBp = catalog.pickBorderPortal(h.x, h.z, rng, true);
      if (nearBp && Math.hypot(nearBp.x - h.x, nearBp.z - h.z) < 95 && pathPlanner.planPath(h, nearBp.x, nearBp.z, 0)) {
        h.intentKind = INTENT_CROSS_REGION; h.intentReason = `Keluar Gambir -> ${nearBp.targetRegion}`;
        h.goalType = 'border_exit'; h.goalObj = nearBp; h.currentActivity = `Menuju ${nearBp.name}`;
        h.st = ST_WALK_SURFACE;
      } else {
        intentPlanner.assignNextGoal(h, 0);
      }
    } else {
      intentPlanner.assignNextGoal(h, 0);
    }

    PEDS.push(h);
    created++;
  }

  spatialHash.rebuild(PEDS);

  function getPedById(id) {
    const numId = Number(id);
    if (!Number.isFinite(numId)) return null;
    const hit = _slotByCitizen.get(numId);
    if (hit && hit.active) return hit;
    const idx = numId | 0;
    if (idx >= 0 && idx < PEDS.length && PEDS[idx].active) return PEDS[idx];
    return null;
  }

  return { PEDS, getPedById, slotByCitizen: _slotByCitizen, targetPopulation };
}
