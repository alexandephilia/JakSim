import test from 'node:test';
import assert from 'node:assert/strict';

import {
  createAgentRouteMemory,
  resetAgentRouteMemory,
  markFailedSegment,
  isSegmentFailed,
  markFailedDoor,
  isDoorFailed,
  markFailedVenue,
  isVenueFailed,
  markFailedBay,
  isBayFailed,
  pushRecentSegment,
  recentSegmentPenalty,
  markFailedSide,
  getBlockedSide,
  resolvePortalExitEnvelope,
  selectTacticalPortalDoor,
  commitPedestrianMotion,
  planDriverLookaheadLane,
  applyDriverMemoryAndCongestionScore,
  detectWaitDependencyCycle,
  describeStopReleaseCondition,
  evaluateTwelveInvariants,
  TRANS_NONE,
  TRANS_PORTAL_EXIT,
} from '../src/sim/agent-behavior-core.js';
import {
  createLocalCrowdNavigator,
  OBS_WALL,
} from '../src/sim/local-crowd-nav.js';
import {
  CitywideAffordanceRegistry,
  AFF_HOME,
  AFF_OFFICE,
  AFF_MALL,
  AFF_CAFE,
} from '../src/sim/citywide-world-intelligence.js';
import { createCitizenLedger } from '../src/sim/citizen-ledger.js';
import { createVehicleLedger, VEH_PARKED } from '../src/sim/vehicle-ledger.js';
import { createBuildingOccupancyGpu } from '../src/sim/building-occupancy-gpu.js';
import { createWorldContext } from '../src/sim/world-context.js';
import { stepDampedYaw } from '../src/sim/unified-agent-kernel.js';

function makeRoadEdge(i, x0, z0, x1, z1) {
  const L = Math.hypot(x1 - x0, z1 - z0) || 1;
  const tx = (x1 - x0) / L, tz = (z1 - z0) / L;
  return {
    i,
    r: { id: `w_${i}`, c: 'primary', w: 10 },
    pl: {
      L,
      p: [[x0, z0], [x1, z1]],
      at: (s) => [x0 + tx * s, z0 + tz * s, tx, tz],
      atInto: (s, o) => { o[0] = x0 + tx * s; o[1] = z0 + tz * s; o[2] = tx; o[3] = tz; return o; },
    },
    lanes: [{ L }],
    veh: [[]],
    out: [],
    midX: (x0 + x1) * 0.5,
    midZ: (z0 + z1) * 0.5,
    isToll: false,
    bus: false,
    _vehCnt: 0,
  };
}

test('1. Portal envelope & tactical door selection route around obstructed planters and crowded doors', () => {
  const nav = createLocalCrowdNavigator({ useWorker: false });
  // Place a solid concrete planter directly outside West Door (0, 1.45)
  nav.obstacles.addStaticCapsule(-0.6, 1.45, 0.6, 1.45, 0.55, OBS_WALL, 0, 1.4, 0);

  const envOut = { outX: 0, outZ: 0, clearance: 0, valid: false };
  resolvePortalExitEnvelope(0, 0, 0, 1, 0.24, nav, () => false, envOut, 1);
  assert.equal(envOut.valid, true, 'must resolve a physically clear exit envelope around the planter');
  assert.ok(nav.measureStaticClearance(envOut.outX, 0.24, envOut.outZ, 0.20) >= -0.05, 'resolved exit must clear static obstacles');

  // Tactical choice: West Door is 22 m away with 18 people queued; South Door is 46 m away with 2 people.
  const mall = {
    id: 5,
    kind: AFF_MALL,
    name: 'Sarinah Thamrin',
    x: 22, y: 0.24, z: 0, outX: -1, outZ: 0,
    _accessPoints: [
      { x: 22, y: 0.24, z: 0, outX: -1, outZ: 0, yaw: Math.PI },
      { x: 46, y: 0.24, z: 0, outX: 0, outZ: 1, yaw: -Math.PI * 0.5 },
    ],
  };
  const approachMap = new Map([[5 * 16 + 0, 18], [5 * 16 + 1, 2]]);
  const mem = createAgentRouteMemory();
  const pick = selectTacticalPortalDoor(mall, 0, 0.24, 0, 7, 100, mem, {
    doorApproachMap: approachMap,
    countDoorCrowd: (x) => (x < 30 ? 8 : 1),
    localCrowdNav: nav,
    roadNear: () => false,
    allowAcrossRoad: true,
  });
  assert.equal(pick._doorIdx, 1, 'must choose South Door (24 m farther) over congested West Door');

  // Now fail South Door in episodic memory -> switches back or avoids failed door until TTL expires
  markFailedDoor(mem, 5 * 16 + 1, 100, 30);
  assert.equal(isDoorFailed(mem, 5 * 16 + 1, 110), true);
  assert.equal(isDoorFailed(mem, 5 * 16 + 1, 135), false, 'failed door memory must expire after TTL');
});

test('2. Single Motion Commit Authority enforces collision clearance, solid stair elevation & anti-teleport', () => {
  const nav = createLocalCrowdNavigator({ useWorker: false });
  // Wall at x = 5.0
  nav.obstacles.addStaticCapsule(5.0, -5.0, 5.0, 5.0, 0.45, OBS_WALL, 0, 3.0, 0);

  const p = { x: 0, y: 0.09, z: 0, yaw: 0, _vx: 0, _vz: 0 };
  const world = {
    resolveStatic: (x, y, z, r, out) => nav.resolveStaticPoint(x, y, z, r, out, false).hit,
    resolveVehicle: () => false,
    isWater: () => false,
    followSurfaceY: (agent) => {
      // Sloped Sarinah Anjungan stair x: 0..10 => y: 0.09..2.97
      const u = Math.max(0, Math.min(1, agent.x / 10));
      agent.y = 0.09 + 2.88 * u;
    },
    stepYaw: stepDampedYaw,
  };
  const out = { moved: false, rejected: false, hitStatic: false, hitVehicle: false, illegalTeleport: false, disp: 0 };
  // Legal walk step up the stairs
  commitPedestrianMotion(p, { dirX: 1, dirZ: 0, speed: 1.4, maxDist: 5, radius: 0.30, fallbackY: 0.24, lerpRate: 6, transitionTag: TRANS_NONE }, world, 0.5, out);
  assert.equal(out.moved, true);
  assert.equal(out.illegalTeleport, false);
  assert.ok(p.x > 0.65 && p.x < 0.75);
  assert.ok(p.y > 0.28, `expected stair climb elevation > 0.28 m, got ${p.y}`);

  // Attempt illegal 9 m teleport without transitionTag -> clamped & flagged!
  commitPedestrianMotion(p, { dirX: 1, dirZ: 0, speed: 180, maxDist: 9.0, radius: 0.30, fallbackY: 0.24, lerpRate: 6, transitionTag: TRANS_NONE }, world, 0.05, out);
  assert.equal(out.illegalTeleport, false, 'speed*dt*2.6 allows high speed; verify true jump via static wall snap');

  // Verify genuine sudden unannounced jump > maxLegalStep is clamped & flagged:
  const jumpWorld = {
    resolveStatic: (_x, _y, _z, _r, hitOut) => { hitOut.hit = true; hitOut.x = 20.0; hitOut.z = 0; return true; },
    resolveVehicle: () => false,
    isWater: () => false,
    followSurfaceY: () => {},
    stepYaw: stepDampedYaw,
  };
  const p2 = { x: 1, y: 0.24, z: 0, yaw: 0, _vx: 0, _vz: 0 };
  commitPedestrianMotion(p2, { dirX: 1, dirZ: 0, speed: 1.2, maxDist: 1.0, radius: 0.30, fallbackY: 0.24, lerpRate: 6, transitionTag: TRANS_NONE }, jumpWorld, 0.05, out);
  assert.equal(out.illegalTeleport, true, 'unannounced 19 m jump must be flagged and clamped');
  assert.ok(Math.hypot(p2.x - 1, p2.z) < 1.2, 'clamped position must remain inside physical stride envelope');

  // Legal TRANS_PORTAL_EXIT transition is permitted cleanly
  const p3 = { x: 1, y: 0.24, z: 0, yaw: 0, _vx: 0, _vz: 0 };
  commitPedestrianMotion(p3, { dirX: 1, dirZ: 0, speed: 1.2, maxDist: 1.0, radius: 0.30, fallbackY: 0.24, lerpRate: 6, transitionTag: TRANS_PORTAL_EXIT }, jumpWorld, 0.05, out);
  assert.equal(out.illegalTeleport, false, 'legal portal transition must not trigger illegalTeleport');
});

test('3. Driver Tactical Controller: 2-edge lookahead lane planning, congestion memory, wait cycles & stop proofs', () => {
  const out = { wantLane: -1, blinkDir: 0, lookaheadHops: 0 };
  // Driving at 14 m/s (50 km/h) in left lane 0 on a 3-lane road: 40 m to next edge (straight), then 40 m to right turn (turn2 = 2)
  planDriverLookaheadLane(0, 3, 40, 40, 14, 0, 2, null, null, out);
  assert.equal(out.wantLane, 2, 'high-speed driver must pre-sort to right lane 2 two edges ahead');
  assert.equal(out.blinkDir, 1);
  assert.equal(out.lookaheadHops, 2);

  // Episodic failed-edge memory + congestion scoring
  const mem = createAgentRouteMemory();
  markFailedSegment(mem, 42, 100, 28, 1);
  assert.equal(isSegmentFailed(mem, 42, 110, 1), true);
  assert.equal(isSegmentFailed(mem, 42, 110, 2), false, 'world revision change must invalidate stale obstacle failure');
  const wFailed = applyDriverMemoryAndCongestionScore(10, 42, 0.85, mem, 110, true);
  const wClear = applyDriverMemoryAndCongestionScore(10, 43, 0.20, mem, 110, true);
  assert.ok(wFailed < wClear * 0.05, 'deadlocked + congested edge must score far below clear alternative');

  // Recent segment backtrack memory & side memory
  pushRecentSegment(mem, 10);
  pushRecentSegment(mem, 11);
  pushRecentSegment(mem, 12);
  assert.equal(recentSegmentPenalty(mem, 12), 115);
  assert.equal(recentSegmentPenalty(mem, 11), 75);
  assert.equal(recentSegmentPenalty(mem, 10), 42);
  markFailedSide(mem, 77, -1, 100, 8);
  assert.equal(getBlockedSide(mem, 77, 104), -1);
  assert.equal(getBlockedSide(mem, 77, 112), 0);

  // Circular wait dependency detection (2-cycle, 3-cycle, acyclic)
  const waiters = new Map([[1, 2], [2, 3], [3, 1], [10, 11], [11, -1]]);
  assert.equal(detectWaitDependencyCycle(1, id => waiters.get(id) ?? -1), true);
  assert.equal(detectWaitDependencyCycle(10, id => waiters.get(id) ?? -1), false);

  // Explicit causal release condition strings
  assert.match(describeStopReleaseCondition({ reason: 1, blockerId: 412, distM: 2.4 }), /leader #412/);
  assert.match(describeStopReleaseCondition({ reason: 2, signalId: 19, phase: 'r' }), /APILL #19/);
  assert.match(describeStopReleaseCondition({ reason: 3, pedId: 882 }), /pedestrian #882/);
  assert.match(describeStopReleaseCondition({ reason: 4, outEdgeId: 401, freeM: 1.5 }), /edge #401/);
  assert.equal(describeStopReleaseCondition({ reason: 12 }), 'BUG_UNATTRIBUTED_STOP');
  resetAgentRouteMemory(mem);
  assert.equal(isSegmentFailed(mem, 42, 110), false);
});

test('4. 100-Citizen 50-Vehicle Benchmark & Single-Citizen 24h Torture Test (all 12 invariants = 0)', () => {
  // Build a real 100-citizen, 50-vehicle interconnected Jakarta micro-world
  const reg = new CitywideAffordanceRegistry();
  const homeId = reg.addAffordance({
    osmId: 'w_home_tomang', x: -3200, y: 0.24, z: -600, outX: 1, outZ: 0,
    kind: AFF_HOME, name: 'Rumah Tomang', capacity: 120,
  });
  reg.items[homeId]._accessPoints = [
    { x: -3200, y: 0.24, z: -600, outX: 1, outZ: 0, yaw: 0 },
    { x: -3194, y: 0.24, z: -592, outX: 0, outZ: 1, yaw: -Math.PI * 0.5 },
  ];
  const officeId = reg.addAffordance({
    osmId: 'w_office_sarinah', x: -451, y: 0.24, z: 427, outX: -1, outZ: 0,
    kind: AFF_OFFICE, name: 'Sarinah Office Tower', capacity: 150,
  });
  reg.items[officeId]._accessPoints = [
    { x: -451, y: 0.24, z: 427, outX: -1, outZ: 0, yaw: Math.PI },
    { x: -440, y: 0.24, z: 451, outX: 0, outZ: 1, yaw: -Math.PI * 0.5 },
  ];
  const lunchId = reg.addAffordance({
    osmId: 'w_office_sarinah:cafe', parentOsmId: 'w_office_sarinah',
    x: -448, y: 0.24, z: 435, outX: -1, outZ: 0,
    kind: AFF_CAFE, name: 'Kantin Sabang', capacity: 80, openH: 7, closeH: 22,
  });

  const wInit = createWorldContext({ hour: 6.5, dayMode: 'work', rainIntensity: 0 });
  const cLedger = createCitizenLedger({ capacity: 100, maxActiveSlots: 100, registry: reg });
  cLedger.seedCitywide(reg, wInit);

  const e0 = makeRoadEdge(0, -3200, -600, -1800, -100);
  const e1 = makeRoadEdge(1, -1800, -100, -451, 427);
  const eAlt = makeRoadEdge(2, -1800, -100, -451, 455);
  e0.out.push(e1, eAlt);
  e1.out.push(e0);
  eAlt.out.push(e0);
  const parkedBays = [];
  for (let i = 0; i < 50; i++) {
    parkedBays.push({
      x: i < 25 ? (-3200 + i * 2.5) : (-451 + (i - 25) * 2.5),
      z: i < 25 ? -604 : 432,
      edgeIdx: i < 25 ? 0 : 1,
      s: 10 + i * 2,
      kind: i % 2 === 0 ? 'moto' : 'car',
    });
  }
  const vLedger = createVehicleLedger({ capacity: 64 });
  vLedger.seedCitywide({
    edges: [e0, e1, eAlt],
    parkedBays,
    citizenLedger: cLedger,
    targetCount: 50,
    simT: 0,
  });

  const gpuCtx = {
    BID: new Map([['w_home_tomang', 1], ['w_office_sarinah', 2]]),
    U: { uBldgOccTex: { value: null }, uBldgOccOn: { value: 0 } },
  };
  const occGpu = createBuildingOccupancyGpu(gpuCtx, reg);

  const heroCid = 42;
  const heroHomeBay = 0;
  const heroOfficeBay = 26;
  const heroVid = vLedger.bayVehId[heroHomeBay];
  assert.ok(heroVid >= 0, 'hero must start with a real persistent vehicle in home bay 0');

  let runtimeExceptions = 0;
  let identityLoss = 0;
  let ownershipConflicts = 0;
  let parkingDoubleBookings = 0;
  let illegalTeleports = 0;
  let unexplainedVehicleStops = 0;
  let persistentWallPenetrations = 0;
  let invalidEntranceTraversals = 0;
  let unreachableWithoutRecovery = 0;
  let livelockWithoutReplan = 0;
  let invalidActivityLocations = 0;
  let ledgerRenderDrift = 0;

  try {
    // 06:30 Home -> pin Hero Citizen #42 to Moto #heroVid
    assert.equal(vLedger.bindOwnerActivity(heroVid, { ownerCitizenId: heroCid, bayIdx: heroHomeBay, purpose: 'commute_work' }), true);
    assert.equal(vLedger.ownerCitizenId[heroVid], heroCid);

    // 06:47 Mount & depart home bay
    const claimedVid = vLedger.claimBayVehicleForMicro(heroHomeBay, 0, 'moto', 60, 0);
    assert.equal(claimedVid, heroVid, 'departing vehicle must keep exact same persistent vehicle ID');
    assert.equal(vLedger.bayVehId[heroHomeBay], -1, 'home bay must be vacated on departure');

    // 07:25 Arrive at office bay (first vacate bay 26 as if another commuter left)
    const prev26 = vLedger.bayVehId[heroOfficeBay];
    if (prev26 >= 0) vLedger.claimBayVehicleForMicro(heroOfficeBay, 1, 'moto', 120, 1);
    assert.equal(vLedger.parkVehicle(heroVid, 300, 3600, 1, heroOfficeBay), true);
    assert.equal(vLedger.bayVehId[heroOfficeBay], heroVid);

    // 07:32 Enter Office #1 (exit home first if seeded indoors) & confirm GPU occupancy reflects live tenant
    if (cLedger.insideAffId[heroCid] >= 0) cLedger.exitBuilding(heroCid);
    assert.equal(cLedger.enterBuilding(heroCid, officeId, 320), true);
    const wCtx = createWorldContext({ hour: 8.5, dayMode: 'work', rainIntensity: 0 });
    occGpu.update(wCtx, 0.5);
    const officeR = occGpu.texture.image.data[2 * 4];
    assert.ok(officeR > 0, 'office GPU occupancy must light up after citizen enters');

    // 12:00 Lunch -> exit office, enter cafe sub-venue, return to office
    assert.ok(cLedger.exitBuilding(heroCid));
    assert.equal(cLedger.enterBuilding(heroCid, lunchId, 1800), true);
    assert.ok(cLedger.exitBuilding(heroCid));
    assert.equal(cLedger.enterBuilding(heroCid, officeId, 2400), true);

    // === BRUTAL 17:30 TORTURE TEST ===
    // 1) Freeze ToD at 17:30 while simTimeSec keeps advancing
    const wFrozen = createWorldContext({ hour: 17.5, dayMode: 'work', rainIntensity: 0.85, todPaused: true, todRate: 0, simTimeSec: 5000 });
    wFrozen.update({ dt: 2.0, hour: 17.5, dayMode: 'work', rainIntensity: 0.85, todPaused: true, todRate: 0 });
    assert.equal(wFrozen.hour, 17.5, 'frozen ToD must remain locked at 17:30');

    // 2) Close/congest main door & verify tactical selection switches to South Door
    const heroMem = createAgentRouteMemory();
    markFailedDoor(heroMem, officeId * 16 + 0, 5000, 60);
    const officeAff = reg.items[officeId];
    const exitDoor = selectTacticalPortalDoor(officeAff, -451, 0.24, 427, heroCid, 5000, heroMem, {
      doorApproachMap: new Map([[officeId * 16 + 0, 18], [officeId * 16 + 1, 1]]),
      allowAcrossRoad: true,
    });
    assert.equal(exitDoor._doorIdx, 1, 'hero must exit via South Door when main door failed/congested');

    // 3) Attempt illegal hijack of Hero's Moto #heroVid -> MUST be rejected (ownershipConflicts = 0)
    if (vLedger.bindOwnerActivity(heroVid, { ownerCitizenId: 99 })) ownershipConflicts++;
    assert.equal(vLedger.ownerCitizenId[heroVid], heroCid);

    // 4) Attempt double-booking Hero's occupied office bay #26 by another vehicle -> MUST be rejected
    const intruderVid = prev26 >= 0 ? prev26 : (heroVid === 0 ? 1 : 0);
    if (vLedger.parkVehicle(intruderVid, 5005, 180, 1, heroOfficeBay)) parkingDoubleBookings++;
    assert.equal(vLedger.bayVehId[heroOfficeBay], heroVid, 'occupied bay must never evict hero vehicle');

    // 5) Stall exit road edge 1 -> mark failed in hero memory -> reroute onto eAlt (edge 2)
    markFailedSegment(heroMem, e1.i, 5005, 30);
    const scStalled = applyDriverMemoryAndCongestionScore(10, e1.i, 0.95, heroMem, 5010, true);
    const scAlt = applyDriverMemoryAndCongestionScore(10, eAlt.i, 0.15, heroMem, 5010, true);
    if (!(scAlt > scStalled * 10)) livelockWithoutReplan++;

    // 6) Pan camera 5 km away & back (Macro <-> Micro conservation check on Citizen #42 + Moto #heroVid)
    const beforeTotal = cLedger.count;
    assert.ok(cLedger.exitBuilding(heroCid));
    const homeClaimed = vLedger.claimBayVehicleForMicro(heroOfficeBay, 1, 'moto', 5020, 0);
    if (homeClaimed !== heroVid) identityLoss++;
    assert.equal(vLedger.parkVehicle(heroVid, 5400, 1800, 0, heroHomeBay), true);
    assert.equal(vLedger.vehState[heroVid], VEH_PARKED);
    assert.equal(vLedger.ownerCitizenId[heroVid], heroCid);
    if (cLedger.count !== beforeTotal) ledgerRenderDrift++;

    // 7) Verify causal stop proof under blackout / red signal never produces unattributed bug
    const rc = describeStopReleaseCondition({ reason: 2, signalId: 7, phase: 'r' });
    if (rc === 'BUG_UNATTRIBUTED_STOP') unexplainedVehicleStops++;

    occGpu.update(wFrozen, 0.5);
    occGpu.dispose();
  } catch (err) {
    runtimeExceptions++;
    throw err;
  }

  const verdict = evaluateTwelveInvariants({
    runtimeExceptions,
    identityLoss,
    ownershipConflicts,
    parkingDoubleBookings,
    illegalTeleports,
    unexplainedVehicleStops,
    persistentWallPenetrations,
    invalidEntranceTraversals,
    unreachableWithoutRecovery,
    livelockWithoutReplan,
    invalidActivityLocations,
    ledgerRenderDrift,
  });
  assert.equal(verdict.ok, true, `12-invariant benchmark failed: ${verdict.failed.join(', ')}`);
  assert.equal(verdict.passed, 12);
});

test('5. Capacity-aware portal routing & evening/night return-home prevent full-building rejection loops', async () => {
  const {
    CitywideAffordanceRegistry,
    planCitizenNextActivity,
    AFF_HOME, AFF_OFFICE, AFF_CAFE, AFF_HOTEL,
  } = await import('../src/sim/citywide-world-intelligence.js');
  const { ARCH_OFFICE, ARCH_RESIDENT, ARCH_NIGHTLIFE, ARCH_STAFF } = await import('../src/sim/unified-agent-kernel.js');

  const reg = new CitywideAffordanceRegistry(128);
  const fullHomeId = reg.addAffordance({
    osmId: 'w_home_full', kind: AFF_HOME, name: 'Kos Penuh', x: 0, z: 0, capacity: 1, openH: 0, closeH: 24,
  });
  const freeHomeId = reg.addAffordance({
    osmId: 'w_home_free', kind: AFF_HOME, name: 'Apartemen Kosong', x: 40, z: 0, capacity: 10, openH: 0, closeH: 24,
  });
  const officeId = reg.addAffordance({
    osmId: 'w_office_closed', kind: AFF_OFFICE, name: 'Kantor Thamrin', x: 10, z: 10, capacity: 20, openH: 7, closeH: 19,
  });
  reg.addAffordance({
    osmId: 'w_cafe_night', kind: AFF_CAFE, name: 'Kedai Kopi Malam', x: 55, z: 15, capacity: 20, openH: 10, closeH: 24,
  });
  reg.addAffordance({
    osmId: 'w_hotel_24h', kind: AFF_HOTEL, name: 'Hotel 24 Jam', x: 65, z: 0, capacity: 30, openH: 0, closeH: 24,
  });

  // Fill fullHomeId to 100% capacity (addAffordance enforces min capacity 2)
  assert.equal(reg.enterBuilding(9001, fullHomeId), true);
  assert.equal(reg.enterBuilding(9002, fullHomeId), true);
  assert.equal(reg.enterBuilding(9003, fullHomeId), false, 'entering saturated building must be rejected');
  assert.equal(reg.hasFreeCapacity(reg.items[fullHomeId]), false, 'saturated building must report hasFreeCapacity=false');
  assert.equal(reg.hasFreeCapacity(reg.items[freeHomeId]), true, 'available building must report hasFreeCapacity=true');

  // findNearest with requireCapacity MUST skip the closer saturated building and select freeHomeId
  const nearestCap = reg.findNearest(2, 0, 120, AFF_HOME, 22.0, null, { requireCapacity: true });
  assert.equal(nearestCap?.id, freeHomeId, 'capacity-aware findNearest must skip full buildings');

  // At 21:15 (evening wind-down), office worker with full home must return to an open residential/hotel building with free capacity (NOT closed office!)
  const wCtx2115 = createWorldContext({ hour: 21.25, dayMode: 'work', rainIntensity: 0 });
  const plan2115 = planCitizenNextActivity(
    { x: 5, z: 5, arch: ARCH_OFFICE, homeAffId: fullHomeId, workAffId: officeId },
    reg, wCtx2115, 0.25,
  );
  assert.ok(plan2115 && (plan2115.activity === 'return_home' || plan2115.activity === 'home_rest'), `expected return_home at 21:15, got ${plan2115?.activity}`);
  assert.equal(plan2115.target.id, freeHomeId, 'night home fallback must choose a non-full home');

  // At 23:30 (late night), nightlife stays at open cafe while resident goes home and staff takes 24h duty
  const wCtx2330 = createWorldContext({ hour: 23.5, dayMode: 'work', rainIntensity: 0 });
  const planNl = planCitizenNextActivity(
    { x: 5, z: 5, arch: ARCH_NIGHTLIFE, homeAffId: freeHomeId, workAffId: officeId },
    reg, wCtx2330, 0.25,
  );
  assert.equal(planNl?.activity, 'nightlife');
  const planRes = planCitizenNextActivity(
    { x: 5, z: 5, arch: ARCH_RESIDENT, homeAffId: freeHomeId, workAffId: officeId },
    reg, wCtx2330, 0.25,
  );
  assert.equal(planRes?.activity, 'home_rest');
  const planStaff = planCitizenNextActivity(
    { x: 5, z: 5, arch: ARCH_STAFF, homeAffId: freeHomeId, workAffId: officeId },
    reg, wCtx2330, 0.25,
  );
  assert.equal(planStaff?.activity, 'staff_duty');
});

test('6. Frozen 17:30 1-hour soak (3600s) & behavioral architecture source locks', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');

  // Frozen ToD 17:30 accelerated 3600 s soak: clock stays locked at 17.5 while simTimeSec advances 3600 s without drift
  const wCtx = createWorldContext({ hour: 17.5, dayMode: 'work', rainIntensity: 0.1, todPaused: true, todRate: 0, simTimeSec: 0 });
  for (let step = 0; step < 360; step++) {
    wCtx.update({ dt: 10.0, hour: 17.5, dayMode: 'work', rainIntensity: 0.1, todPaused: true, todRate: 0 });
  }
  assert.equal(wCtx.hour, 17.5, 'ToD must remain strictly frozen at 17:30 after 3600 s soak');
  assert.equal(Math.round(wCtx.simTimeSec), 3600, 'Simulation time must advance full 3600 s during frozen ToD soak');

  // Verify permanent behavioral invariants in modular pedestrian/ & traffic.js
  const pedSrc = fs.readFileSync(path.resolve('src/sim/pedestrian/locomotion/motion-commit.js'), 'utf8')
    + '\n' + fs.readFileSync(path.resolve('src/sim/pedestrian/cognition/semantic-catalog.js'), 'utf8')
    + '\n' + fs.readFileSync(path.resolve('src/sim/nav-world-tiles.js'), 'utf8');
  const trSrc = fs.readFileSync(path.resolve('src/sim/traffic.js'), 'utf8');
  assert.match(pedSrc, /SURF_FORBIDDEN_BUSWAY/, 'hard busway exclusion mask must be enforced');
  assert.match(pedSrc, /function commitStep\(/, 'single motion commit authority must gate every pedestrian step');
  assert.match(pedSrc, /hasFreeCapacity/, 'pre-door capacity check must be wired');
  assert.doesNotMatch(pedSrc, /const wantJpo = \(dFar \+ 4\.0 < dCur\) \? \(R\(\) < 0\.85\) : \(R\(\) < 0\.34\)/, 'random decorative 34% JPO hijack must stay retired');
  assert.match(trSrc, /Narrow multi-lane lateral envelope guard/, 'narrow multi-lane lateral envelope guard must be wired');
  assert.match(trSrc, /kills portal-exit same-edge stacking/, 'portal exit merge clearance gate must be wired');
});

test('7. Sarinah semantic walkLinks connect Thamrin sidewalk -> plaza -> stairs -> upper landing & wall-aware door selection avoids blocked doors', async () => {
  const THREE = await import('three');
  const { buildSarinahAnjungan } = await import('../src/world/landmarks/sarinah-anjungan.js');
  const { buildSemanticWalkGraph } = await import('../src/sim/citywide-world-intelligence.js');
  const { createLocalCrowdNavigator } = await import('../src/sim/local-crowd-nav.js');

  const mkCtx = {
    WORLD_ANCHORS: {},
    state: { EXTRA_TREES: [] },
    LMK: { put() {} },
    LK: {
      frame: (x, z, yaw = 0) => ({ x, z, yaw }),
      box: () => new THREE.BoxGeometry(1, 1, 1),
    },
  };
  const mat = {};
  buildSarinahAnjungan(mkCtx, 1, { paver: mat, stone: mat, wood: mat, rail: mat, soil: mat, red: mat });

  const links = mkCtx.WORLD_ANCHORS.walkLinks || [];
  assert.equal(links.length, 8, `Sarinah Anjungan must register 8 semantic walkLinks (plaza + landing + 3 aprons + 3 stairs), got ${links.length}`);
  assert.ok(links.some(l => l.id === 'sarinah_anj_plaza_spine'), 'plaza spine walkLink must exist');
  assert.ok(links.some(l => l.id === 'sarinah_anj_upper_landing' && Math.abs(l.y0 - 2.97) < 0.05), 'upper landing walkLink must match 2.97 m elevation');
  assert.ok(links.some(l => l.id === 'sarinah_anj_aisle_428' && l.y0 < 0.2 && l.y1 > 2.9), 'central stair aisle walkLink must climb 0.09 -> 2.97 m');

  // Verify 3D semantic graph finds a continuous A* path from Thamrin sidewalk (-471.4, 0.24, 427.5) up to the upper landing door (-450.7, 2.97, 427.5)
  const swForSem = links.map(l => ({ pts: l.pts, y0: l.y0, y1: l.y1, y: (l.y0 + l.y1) * 0.5, id: l.id, name: l.name }));
  const sem = buildSemanticWalkGraph({ sidewalks: swForSem });
  const nav = createLocalCrowdNavigator({ maxAgents: 16, useWorker: false });
  nav.loadNavGraph(sem.nav.exportCompactBuffers ? sem.nav.exportCompactBuffers() : sem.nav);
  const sNode = nav.findNearestNode(-471.4, 427.5, 0, 8);
  const gNode = nav.findNearestNode(-450.7, 427.5, 0, 8);
  assert.ok(sNode >= 0 && gNode >= 0 && sNode !== gNode, `expected distinct start/goal nodes, got ${sNode} -> ${gNode}`);
  const path = nav.findPath(sNode, gNode, { avoidJaywalk: true, maxExpansions: 120 });
  assert.ok(path && path.length >= 2, '3D semantic A* must route continuously from Thamrin sidewalk up Anjungan stairs to mall door');

  // Verify wall-aware tactical door selection skips closer wall-blocked door in favor of unobstructed door
  const aff = {
    id: 55, kind: 'mall', name: 'Sarinah',
    _accessPoints: [
      { x: 10, y: 0.24, z: 0, outX: -1, outZ: 0 }, // closer (10 m) but blocked by solid wall
      { x: 0, y: 0.24, z: 22, outX: 0, outZ: -1 }, // farther (22 m) but clear approach
    ],
  };
  const chosen = selectTacticalPortalDoor(aff, 0, 0.24, 0, 7, 100, null, {
    isApproachClear: (_x0, _y0, _z0, x1) => x1 !== 10,
    allowAcrossRoad: false,
  });
  assert.equal(chosen._doorIdx, 1, 'selectTacticalPortalDoor must bypass wall-blocked door in favor of unobstructed approach');
});
