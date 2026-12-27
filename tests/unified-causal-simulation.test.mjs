import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  PedSeparationGrid,
  selectGoapTravelMode,
  ARCH_OFFICE,
} from '../src/sim/unified-agent-kernel.js';
import {
  createLocalCrowdNavigator,
  registerWalkSurface,
  registerWorldObstacleBox,
  PED_VERTICAL_SLAB_M,
  AGENT_FLAG_ACTIVE,
  AGENT_FLAG_ELEVATED,
  OBS_PROP,
  VEH_STRIDE,
} from '../src/sim/local-crowd-nav.js';
import {
  bakeHumanAnimationTexture,
  createMesoHumanGeometry,
  sampleBatBoneDQ,
  sampleBatHandWorldInto,
  dqTransformPoint,
  BONE_BIND_POS,
  BONE_THIGH_L,
  BONE_SHIN_L,
  BONE_SHIN_R,
  BONE_FOOT_L,
  BONE_FOOT_R,
  CLIP_IDLE,
  CLIP_WALK,
  CLIP_JOG,
  CLIP_SPRINT,
  CLIP_STAIR_UP,
  CLIP_STAIR_DN,
  BAT_FRAMES,
} from '../src/sim/human-rig-bat.js';
import {
  CitywideAffordanceRegistry,
  classifyBuildingAffordance,
  pointInRing,
  computeBuildingEntrance,
  computeBuildingAccessPoints,
  getAccessPoints,
  isMosquePrayerWindow,
  AFF_HOME,
  AFF_OFFICE,
  AFF_CAFE,
  AFF_MALL,
  AFF_HALTE,
  AFF_HOSPITAL,
  ROLE_NONE,
  ROLE_DESK,
  ROLE_MEETING,
  ROLE_PANTRY,
  ROLE_OVERTIME,
  ROLE_CLEANING,
  ROLE_SECURITY,
  ROLE_COUNT,
} from '../src/sim/citywide-world-intelligence.js';
import {
  createCitizenLedger,
  computeInteriorRole,
  LOC_INDOOR,
  LOC_TRANSIT_TJ,
  LOC_PRIVATE_VEH,
  HH_HAS_MOTO,
  HH_HAS_CAR,
  GOAL_WORK_SHIFT,
  GOAL_DINE_LUNCH,
  GOAL_PARK_LEISURE,
} from '../src/sim/citizen-ledger.js';
import { createWorldContext, bindCitySchedBridge } from '../src/sim/world-context.js';
import { buildSarinahAnjungan, SARINAH_ANJUNGAN } from '../src/world/landmarks/sarinah-anjungan.js';
import {
  MAX_BUS_CAPACITY,
  MAX_TRAIN_CAPACITY,
  createTripTransactionManager,
  stepVerticalPathHeadway,
  removeVerticalPathHeadway,
} from '../src/sim/trip-transactions.js';
import { createTransJakartaNpcController } from '../src/sim/transjakarta-npc-events.js';
import { initStationCommuterSim } from '../src/sim/station-commuter-sim.js';
import {
  createVehicleLedger,
  VEH_PARKED,
  STOP_NONE,
  STOP_VEHICLE_AHEAD,
  STOP_BUS_DWELL,
  STOP_UNKNOWN,
  STOP_REASON_NAMES,
} from '../src/sim/vehicle-ledger.js';
import {
  computeBuildingOccTexel,
  createBuildingOccupancyGpu,
  packOccRoleAlpha,
} from '../src/sim/building-occupancy-gpu.js';
import { parkVehicle } from '../src/sim/parked-cars.js';
import {
  buildCitizenInspectorModel,
  buildVehicleInspectorModel,
  buildBuildingOccupancyModel,
  formatStopEvidence,
} from '../src/ui/camera-picking-hud.js';
import { stripJsComments, checkPatchKeyBudget } from '../scripts/lib/engine-invariants.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

function makePrng(seed = 20261218) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeSimpleEdge(i, x0, z0, x1, z1, opts = {}) {
  const L = Math.hypot(x1 - x0, z1 - z0);
  const tx = (x1 - x0) / (L || 1);
  const tz = (z1 - z0) / (L || 1);
  const pl = {
    L,
    p: [[x0, z0], [x1, z1]],
    c: [0, L],
    at: (s) => {
      const u = Math.max(0, Math.min(1, s / (L || 1)));
      return [x0 + (x1 - x0) * u, z0 + (z1 - z0) * u, tx, tz];
    },
    atInto: (s, out) => {
      const u = Math.max(0, Math.min(1, s / (L || 1)));
      out[0] = x0 + (x1 - x0) * u;
      out[1] = z0 + (z1 - z0) * u;
      out[2] = tx;
      out[3] = tz;
      return out;
    },
  };
  return {
    i,
    pl,
    lanes: [pl],
    midX: (x0 + x1) * 0.5,
    midZ: (z0 + z1) * 0.5,
    isToll: Boolean(opts.isToll),
    bus: Boolean(opts.bus),
    _inMainScc: true,
    out: [],
    r: { c: opts.cls || 'secondary', w: opts.w || 7, o: 0 },
    yat: () => opts.y ?? 0.24,
  };
}

test('(a) 3D stair/JPO separation, vertical elevation bands, and removal of blanket elevated skips', () => {
  assert.equal(PED_VERTICAL_SLAB_M, 1.65);
  assert.ok(AGENT_FLAG_ELEVATED > 0);

  /* Same-elevation stair/JPO peds (|dy| < 1.65) separate cleanly; stacked levels (|dy| >= 1.65) share (x, z) cleanly */
  const grid = new PedSeparationGrid(32, 64, 2.5);
  const ids = new Int32Array([1, 2, 3, 4]);
  const xs = new Float32Array([10.0, 10.05, 10.0, 20.0]);
  const ys = new Float32Array([3.20, 3.80, 5.40, 0.24]); // |3.20-3.80|=0.60 < 1.65; |5.40-3.80|=1.60 -> keep 5.50 for >=1.65
  ys[2] = 5.50; // |5.50 - 3.80| = 1.70 >= 1.65
  const zs = new Float32Array([20.0, 20.0, 20.0, 20.0]);
  const rs = new Float32Array([0.30, 0.30, 0.30, 0.30]);
  const invM = new Float32Array([1, 1, 1, 1]);
  grid.solvePbd(ids, xs, ys, zs, rs, invM, 4, 12, PED_VERTICAL_SLAB_M);

  const dSame = Math.hypot(xs[0] - xs[1], zs[0] - zs[1]);
  assert.ok(dSame >= 0.58, `same-flight peds (|dy|=0.60) must separate cleanly, got dist=${dSame.toFixed(3)}`);
  assert.equal(xs[2], 10.0, 'stacked upper-level ped (|dy|>=1.65) must not be pushed by lower flight');
  assert.equal(zs[2], 20.0, 'stacked upper-level ped Z must remain untouched');

  /* Layer-bounded static & vehicle obstacle queries isolate elevated JPO peds from ground curbs/cars */
  const nav = createLocalCrowdNavigator({ maxAgents: 16, useWorker: false });
  nav.obstacles.addStaticCircle(0, 0, 0.8, OBS_PROP, -0.2, 2.2, 0); // ground bollard
  nav.obstacles.addStaticCircle(8, 0, 0.8, OBS_PROP, 4.5, 7.0, 0);  // JPO-level kiosk/pillar
  const vehBuf = new Float32Array(VEH_STRIDE);
  vehBuf.set([99, 0, 0.24, 0, 0, 0, 1, 0, 2.2, 1.0], 0);
  nav.setVehicles(vehBuf, 1);

  const out = { hit: false, x: 0, z: 0, hitKind: 0 };
  nav.resolveStaticPoint(0, 5.4, 0, 0.32, out, false, NaN, NaN, 0.78, 4.4, 7.2);
  assert.equal(out.hit, false, 'elevated JPO ped must ignore ground bollard 5 m below');
  nav.resolveStaticPoint(8, 5.4, 0, 0.32, out, false, NaN, NaN, 0.78, 4.4, 7.2);
  assert.equal(out.hit, true, 'elevated JPO ped must still collide with same-level obstacle');
  nav.resolveStaticPoint(0, 0.24, 0, 0.32, out, false, NaN, NaN, 0.78, -0.5, 2.2);
  assert.equal(out.hit, true, 'ground ped must still collide with ground bollard');

  const block = {};
  assert.ok(nav.queryVehicleBlock(0, 0, .24, .32, block).hit);
  assert.ok(!nav.queryVehicleBlock(0, 0, 5.4, .32, block).hit);
  assert.equal(block.vehSpeed,0);
  assert.equal(block.pushX,0);
  assert.ok(nav.measureVehicleClearance(0, 0.24, 0, 0.32) < 0, 'ground ped must detect ground vehicle');
  assert.ok(nav.measureVehicleClearance(0, 0.24 + 1.70, 0, 0.32) > 5, 'ped >= 1.65 m above vehicle must ignore it');
  assert.ok(nav.measureVehicleClearance(0, 0.24 + 1.55, 0, 0.32) < 0, 'ped < 1.65 m above vehicle must detect it');

  const steerElev = { dirX: 1, dirZ: 0, blocked: false, clearSide: 0, hitKind: 0 };
  nav.steerAroundStaticInto(steerElev, -2.0, 5.4, 0, 1, 0, 2.6, 0.32, NaN, NaN, 0.78, 0, false, 4.4, 7.2);
  assert.equal(steerElev.blocked, false, 'elevated ped must not steer around ground bollard/car');
  nav.dispose();

  /* Source contracts on modular pedestrian reboot: zero blanket !_isElevatedTransit skips, explicit 8-state machine, honest audit & window.__getPedById */
  const tplCode = stripJsComments(read('src/sim/trains-peds-life.js'));
  const hSimCode = stripJsComments(read('src/sim/pedestrian/contracts/states.js'))
    + '\n' + stripJsComments(read('src/sim/pedestrian/index.js'));
  assert.doesNotMatch(tplCode + hSimCode, /!\s*_isElevatedTransit\s*\(/, 'blanket !_isElevatedTransit skips must stay removed');
  for (const st of ['indoor', 'walk_surface', 'cross_road', 'climb_link', 'wait_gate', 'seated', 'boarding_transit', 'in_vehicle']) {
    assert.ok(hSimCode.includes(`'${st}'`), `clean human-sim must define explicit state ${st}`);
  }
  assert.doesNotMatch(tplCode + hSimCode, /R\(\)\s*<\s*0\.28/, 'opportunistic 28% halte grab must stay removed');
  assert.match(hSimCode, /buswayIntrusions/, 'clean human audit must expose buswayIntrusions');
  assert.match(hSimCode, /outsideCertifiedRegion/, 'clean human audit must expose outsideCertifiedRegion');
  assert.match(tplCode, /window\.__getPedById\s*=/, 'window.__getPedById must be exposed');
  assert.match(tplCode, /window\.__gambirHumanAudit\s*=/, 'window.__gambirHumanAudit must be exposed');
});

test('(b) Strict enterBuilding() transaction rejects full/closed/destroyed/blackout without double-counting and conserves roles/zones on exit', () => {
  const reg = new CitywideAffordanceRegistry(256);
  const addAff = (spec) => reg.items[reg.addAffordance(spec)];
  const bFull = addAff({ osmId: 'w_full', x: 0, y: 0.24, z: 0, kind: AFF_OFFICE, name: 'Tiny Office', capacity: 2 });
  assert.equal(bFull.capacity, 2);
  const bOther = addAff({ osmId: 'w_other', x: 40, y: 0.24, z: 0, kind: AFF_OFFICE, name: 'Tower B', capacity: 4 });
  const bClosed = addAff({ osmId: 'w_closed', x: 80, y: 0.24, z: 0, kind: AFF_OFFICE, name: 'Closed Office', capacity: 4, openH: 9, closeH: 17 });
  bClosed.isClosed = true;
  const bDead = addAff({ osmId: 'w_dead', x: 120, y: 0.24, z: 0, kind: AFF_OFFICE, name: 'Ruined Office', capacity: 4 });
  bDead.destroyed = true;
  const bBlackout = addAff({ osmId: 'w_dark', x: 500, y: 0.24, z: 0, kind: AFF_OFFICE, name: 'Blackout Tower', capacity: 4 });

  const wCtx = createWorldContext({ hour: 10.0, dayMode: 'work', outageAt: (x) => x > 450 });
  const ledger = createCitizenLedger({ capacity: 64, maxActiveSlots: 16, registry: reg });
  ledger._lastWCtx = wCtx;
  ledger.count = 4;
  for (let cid = 0; cid < 4; cid++) {
    ledger.seed[cid] = 1000 + cid * 7919;
    ledger.arch[cid] = ARCH_OFFICE;
    ledger.goalCode[cid] = GOAL_WORK_SHIFT;
    ledger.insideAffId[cid] = -1;
    ledger.householdId[cid] = cid;
    ledger.households.homeAffId[cid] = bOther.id;
    ledger.workAffId[cid] = bFull.id;
  }

  /* 1) First two citizens fill capacity-2 building */
  assert.equal(ledger.enterBuilding(0, bFull.id, 100), true);
  assert.equal(ledger.enterBuilding(1, bFull.id, 100), true);
  assert.equal(ledger.insideAffId[0], bFull.id);
  assert.equal(bFull.occCount, 2);
  const role0 = ledger.interiorRole[0];
  assert.ok(role0 > ROLE_NONE && role0 < ROLE_COUNT, `assigned role must be valid, got ${role0}`);
  assert.ok(bFull._roleCounts[role0] >= 1);

  /* 2) Third citizen rejected because full -> zero mutation */
  const rejBefore = ledger.stats.enterBuildingRejected;
  assert.equal(ledger.enterBuilding(2, bFull.id, 101), false);
  assert.equal(ledger.insideAffId[2], -1, 'rejected citizen must not be marked inside');
  assert.equal(ledger.interiorRole[2], ROLE_NONE, 'rejected citizen must keep ROLE_NONE');
  assert.equal(bFull.occCount, 2, 'rejected enterBuilding must not increment occCount');
  assert.ok(ledger.stats.enterBuildingRejected > rejBefore);

  /* 3) Closed, destroyed, and blackout buildings reject cleanly */
  assert.equal(ledger.enterBuilding(2, bClosed.id, 102), false);
  assert.equal(bClosed.occCount, 0);
  assert.equal(ledger.enterBuilding(2, bDead.id, 103), false);
  assert.equal(bDead.occCount, 0);
  assert.equal(ledger.enterBuilding(2, bBlackout.id, 104), false);
  assert.equal(bBlackout.occCount, 0);
  assert.equal(ledger.insideAffId[2], -1);

  /* 4) Already inside bFull -> failing transfer to bDead must keep cid 0 intact inside bFull; succeeding transfer to bOther must NEVER double-count */
  assert.equal(ledger.enterBuilding(0, bDead.id, 105), false);
  assert.equal(ledger.insideAffId[0], bFull.id, 'failed transfer must preserve prior indoor state');
  assert.equal(bFull.occCount, 2);

  const moved = ledger.enterBuilding(0, bOther.id, 106);
  const totalOcc = bFull.occCount + bOther.occCount;
  const sumRoles = (aff) => (aff._roleCounts ? Array.from(aff._roleCounts).reduce((a, b) => a + b, 0) : 0);
  assert.equal(totalOcc, 2, `citizen must never be counted in 2 buildings simultaneously (moved=${moved}, full=${bFull.occCount}, other=${bOther.occCount})`);
  assert.equal(sumRoles(bFull) + sumRoles(bOther), 2, 'role count sum across buildings must stay exactly 2');
  const activeAff = moved ? bOther : bFull;
  assert.equal(ledger.insideAffId[0], activeAff.id);

  /* 5) Exit decrements exact role & zone back to 0 */
  const zoneBefore = ledger.insideZone[0];
  assert.ok(zoneBefore >= 0 && zoneBefore <= 3);
  ledger.exitBuilding(0, 110);
  ledger.exitBuilding(1, 110);
  assert.equal(ledger.insideAffId[0], -1);
  assert.equal(ledger.insideAffId[1], -1);
  assert.equal(ledger.interiorRole[0], ROLE_NONE);
  assert.equal(ledger.interiorRole[1], ROLE_NONE);
  assert.equal(bFull.occCount, 0);
  assert.equal(bOther.occCount, 0);
  assert.equal(sumRoles(bFull), 0);
  assert.equal(sumRoles(bOther), 0);
  assert.equal((activeAff._zone0 || 0) + (activeAff._zone1 || 0) + (activeAff._zone2 || 0) + (activeAff._zone3 || 0), 0);

  /* 6) Modular activity-runner checks citizenLedger.enterBuilding return value before transitioning to ST_INDOOR */
  const hSimCode = stripJsComments(read('src/sim/pedestrian/activities/activity-runner.js'));
  assert.match(hSimCode, /citizenLedger\.enterBuilding\([\s\S]*?if \(!entered\)/);
  assert.match(hSimCode, /markFailedPortal/);
});

test('(c) Zero timer-forced ghost boarding on TransJakarta & rail, causal patience, full-bus waits & planned trips', () => {
  const R = makePrng(314159);
  const rr = (a, b) => a + R() * (b - a);
  const BUS_DWELLS = [];
  const decks = [
    { kind: 'obb', id: 'brt:A', name: 'Halte A', cx: 0, cz: 0, tx: 0, tz: 1, nx: 1, nz: 0, hl: 14, hw: 3, y: 1.15, access: [-5, -10] },
    { kind: 'obb', id: 'brt:B', name: 'Halte B', cx: 0, cz: 600, tx: 0, tz: 1, nx: 1, nz: 0, hl: 14, hw: 3, y: 1.15, access: [-5, 590] },
    { kind: 'obb', id: 'brt:Dead', name: 'Halte Ruined', cx: 0, cz: 1200, tx: 0, tz: 1, nx: 1, nz: 0, hl: 14, hw: 3, y: 1.15, destroyed: true, access: [-5, 1190] },
  ];
  const doors = [
    { x: 2.5, y: 1.15, z: 0, outX: 1, outZ: 0, deckId: 0, halteIdx: 0 },
    { x: 2.5, y: 1.15, z: 600, outX: 1, outZ: 0, deckId: 1, halteIdx: 1 },
    { x: 2.5, y: 1.15, z: 1200, outX: 1, outZ: 0, deckId: 2, halteIdx: 2 },
  ];
  const wCtx = createWorldContext({ hour: 8.0, dayMode: 'work', rainIntensity: 0.0 });
  const fakeSeg = { y: 0.24, pl: { L: 800, p: [[-10, -20], [-10, 780]], c: [0, 800] } };
  const delayCalls = [];
  const ctx = {
    R,
    rr,
    worldContext: wCtx,
    VEH: [],
    state: { BUS_DWELLS },
    WORLD_ANCHORS: { halteDecks: decks, halteEvents: { doors, gates: [], skydeck: [], attendants: [] } },
    citizenLedger: { recordDelayMemory: (...args) => delayCalls.push(args) },
  };
  const ctrl = createTransJakartaNpcController(ctx, {
    inHalteDeck: (dId, x, z) => {
      const d = decks[dId];
      return Boolean(d && Math.abs(x - d.cx) <= d.hw && Math.abs(z - d.cz) <= d.hl);
    },
    findNearestWalkSeg: () => fakeSeg,
    projectOnSeg: (_s, _x, z) => ({ x: -10, z, s: Math.max(0, z + 20) }),
  });

  /* 1) Expiring stT while dist >= 0.55 MUST abort, NOT ghost-board */
  const bus = { id: 501, x: 4.5, y: 0.24, z: 0, tx: 0, tz: 1, dwell: 6.0, doorOpen: true };
  BUS_DWELLS.push(bus);
  ctrl.beginFrame(0.05);
  assert.equal(ctrl.txMgr.beginBusBoard(501, 77), true);
  let abortCalls = 0;
  const origAbort = ctrl.txMgr.abortBusBoard;
  ctrl.txMgr.abortBusBoard = (bId, pId) => { abortCalls++; return origAbort(bId, pId); };

  const ghostPed = {
    id: 77, citizenId: 77, x: -0.5, y: 1.15, z: -2.0, tx: 3.68, tz: 0, yaw: 0, v: 1.35,
    st: 'board_bus', stT: 0.02, tjBusId: 501, deckId: 0, onDeck: true, seatIdx: -1,
    doorRef: doors[0], goalX: 0, goalZ: 600,
  };
  ctrl.stepHalteNpc(ghostPed, 0.05);
  assert.notEqual(ghostPed.st, 'riding_tj', 'expiring stT while far from door must NEVER ghost-board');
  assert.ok(ghostPed.st === 'queue_door' || ghostPed.st === 'to_door', `must return to queue/door, got ${ghostPed.st}`);
  assert.equal(ghostPed.tjBusId, -1);
  assert.equal(abortCalls, 1, 'must invoke abortBusBoard');
  assert.equal(ctrl.stats.abortedBoards, 1);
  assert.equal(ctrl.stats.boardings, 0);
  assert.equal(ctrl.txMgr.getConservationAudit().busPassengers, 0);

  /* 2) Door closed / wrecked / full completeBusBoard rejection */
  const tx = createTripTransactionManager({ state: {} });
  tx.beginBusFrame([]);
  assert.equal(tx.completeBusBoard(999, 1), false, 'missing/closed bus must reject completeBusBoard');
  tx.beginBusFrame([{ id: 600, x: 0, y: 0.24, z: 0, dwell: 5, doorOpen: true }]);
  for (let i = 0; i < MAX_BUS_CAPACITY; i++) {
    assert.equal(tx.beginBusBoard(600, 1000 + i), true);
    assert.equal(tx.completeBusBoard(600, 1000 + i), true);
  }
  assert.equal(tx.completeBusBoard(600, 9999), false, 'full bus must reject overflow passenger');
  assert.equal(tx.getConservationAudit().busPassengers, MAX_BUS_CAPACITY);
  tx.beginBusFrame([{ id: 601, x: 0, y: 0.24, z: 0, dwell: 5, doorOpen: false }]);
  assert.equal(tx.completeBusBoard(601, 2001), false, 'closed-door bus must reject completeBusBoard');
  tx.beginBusFrame([{ id: 602, x: 0, y: 0.24, z: 0, dwell: 5, doorOpen: true, wrecked: true }]);
  assert.equal(tx.completeBusBoard(602, 2002), false, 'wrecked bus must reject completeBusBoard');

  /* 3) Full bus keeps overflow commuter queued with explicit waitReason */
  for (let i = 0; i < MAX_BUS_CAPACITY; i++) {
    assert.ok(ctrl.txMgr.beginBusBoard(501, 5000 + i));
    assert.ok(ctrl.txMgr.completeBusBoard(501, 5000 + i));
  }
  const overflowPed = {
    id: 88, citizenId: 88, x: 1.4, y: 1.15, z: 0, yaw: 0, v: 1.35,
    st: 'queue_door', stT: 30, deckId: 0, onDeck: true, seatIdx: -1,
    doorRef: doors[0], goalX: 0, goalZ: 600, tjDestDeckId: 1,
  };
  ctrl.beginFrame(0.05);
  ctrl.stepHalteNpc(overflowPed, 0.05);
  assert.equal(overflowPed.st, 'queue_door', 'overflow commuter must remain queued when bus is full');
  assert.match(overflowPed.waitReason, /full/i);
  assert.ok(ctrl.stats.fullBusWaits >= 1);

  /* 4) Causal patience: waits past old blind timer when bus is approaching or rainy urgent commute; evacuates if deck destroyed */
  BUS_DWELLS.length = 0;
  BUS_DWELLS.push({ id: 700, type: 'bus', x: 0, y: 0.24, z: -120, tx: 0, tz: 1, dwell: 4.0 }); // approaching within 280 m
  const patientPed = {
    id: 89, citizenId: 89, x: 1.4, y: 1.15, z: 0, yaw: 0, v: 1.35,
    st: 'queue_door', stT: 0, _tjWaitSec: 200, goalCode: GOAL_WORK_SHIFT,
    deckId: 0, onDeck: true, seatIdx: -1, doorRef: doors[0], goalX: 0, goalZ: 600,
  };
  ctrl.beginFrame(0.1);
  ctrl.stepHalteNpc(patientPed, 0.1);
  assert.equal(patientPed.st, 'queue_door', 'commuter must wait when a bus is approaching nearby');

  BUS_DWELLS.length = 0;
  wCtx.update({ hour: 8.0, dayMode: 'work', rainIntensity: 0.85 });
  const rainyPed = {
    id: 90, citizenId: 90, x: 1.4, y: 1.15, z: 0, yaw: 0, v: 1.35,
    st: 'queue_door', stT: 0, _tjWaitSec: 160, goalCode: GOAL_WORK_SHIFT,
    deckId: 0, onDeck: true, seatIdx: -1, doorRef: doors[0], goalX: 0, goalZ: 600,
  };
  ctrl.beginFrame(0.1);
  ctrl.stepHalteNpc(rainyPed, 0.1);
  assert.equal(rainyPed.st, 'queue_door', 'urgent rainy commuter must keep waiting past old 75-135 s blind cutoff');

  decks[0].destroyed = true;
  ctrl.beginFrame(0.1);
  ctrl.stepHalteNpc(rainyPed, 0.1);
  assert.notEqual(rainyPed.st, 'queue_door', 'destroyed halte must immediately trigger exit/evacuation');
  decks[0].destroyed = false;

  /* 5) findBestTransitPlan & getCommuterDiagnostics */
  const plan = ctrl.findBestTransitPlan(-20, -10, -20, 590, 480);
  assert.ok(plan && plan.boardDeckId === 0 && plan.alightDeckId === 1 && plan.savedM >= 140, `expected valid plan, got ${JSON.stringify(plan)}`);
  assert.equal(ctrl.findBestTransitPlan(-20, -10, -20, 40, 480), null, 'short hop must return null transit plan');
  const diag = ctrl.getCommuterDiagnostics(patientPed);
  assert.equal(diag.halteName, 'Halte A');
  assert.equal(diag.deckId, 0);

  /* 6) Vertical path headway spacing converges without overlap */
  const hMap = new Map();
  const sLead = stepVerticalPathHeadway(hMap, 'ramp:0', 1, 2.0, 2.0, 1.0, 10);
  const sFollow = stepVerticalPathHeadway(hMap, 'ramp:0', 2, 1.5, 2.0, 1.0, 10);
  assert.ok(sLead - sFollow >= 0.74, `vertical headway must keep >= 0.75 m gap, got ${(sLead - sFollow).toFixed(3)}`);
  removeVerticalPathHeadway(hMap, 'ramp:0', 1);
  removeVerticalPathHeadway(hMap, 'ramp:0', 2);

  /* 7) Rail: expiring stT while dist >= 0.55 aborts back to rail_wait (never ghost-boards) */
  const prevWin = globalThis.window;
  try {
    globalThis.window = {};
    const train = { id: 3, v: 0, acc: 0, doorOpen: 0.95, passengersCrossing: 0, doorSpots: [[-1856.0, 1.15, -25.5, 1, 0]] };
    const rCtx = { state: {}, TRAINS: [train] };
    const rail = initStationCommuterSim(rCtx);
    const stTA = rail.stationById.get('tanah_abang');
    rail.beginRailFrame(rCtx.TRAINS, 0.05);
    const rPed = {
      id: 404, x: -1859.5, y: 1.15, z: -25.5, tx: -1856.0, tz: -25.5, yaw: 0,
      st: 'rail_board', stT: 0.01, railTrainId: 3, railStation: stTA,
    };
    rail.stepRailPed(rPed, 0.05, R, rr);
    assert.equal(rPed.st, 'rail_wait', 'rail_board expiring while dist >= 0.55 must abort back to rail_wait');
    assert.equal(rail.audit.ridingTrains, 0);
    assert.ok(rail.audit.abortedBoards >= 1);
    assert.ok(MAX_TRAIN_CAPACITY >= 100);
  } finally {
    if (prevWin === undefined) delete globalThis.window;
    else globalThis.window = prevWin;
  }
});

test('(d) & (e) Honest STOP_UNKNOWN causality & activity-based vehicle lifecycle (no blind _tripAge parking)', () => {
  assert.notEqual(STOP_UNKNOWN, STOP_NONE);
  assert.notEqual(STOP_UNKNOWN, STOP_VEHICLE_AHEAD);
  assert.notEqual(STOP_BUS_DWELL, STOP_VEHICLE_AHEAD);
  assert.equal(STOP_REASON_NAMES[STOP_UNKNOWN], 'unknown');
  assert.equal(STOP_REASON_NAMES[STOP_BUS_DWELL], 'bus_dwell');

  const trCode = stripJsComments(read('src/sim/traffic.js'));
  assert.doesNotMatch(trCode, /:\s*STOP_VEHICLE_AHEAD\s*;/, 'blind STOP_VEHICLE_AHEAD fallback must be eliminated');
  assert.match(trCode, /unattributed_stop/, 'unattributed stops must record unattributed_stop note');
  assert.match(trCode, /unknownStops/, '__tollTrafficAudit must expose unknownStops');
  assert.match(trCode, /unknownStopOffenders/, '__tollTrafficAudit must expose unknownStopOffenders');
  assert.match(trCode, /window\.__getVehByUid\s*=/, 'window.__getVehByUid must be exposed');

  /* Blind timer/probability parking removed in 2P */
  assert.doesNotMatch(trCode, /v\._tripAge\s*>\s*16/, 'blind private-driver _tripAge > 16 parking must be removed');
  assert.doesNotMatch(trCode, /drv\s*&&\s*v\._tripAge\s*>\s*8/, 'blind private-driver _tripAge > 8 bay parking must be removed');
  assert.doesNotMatch(trCode, /curbArrive\s*=\s*v\._tripAge\s*>\s*14/, 'blind random curbArrive parking must be removed');
  assert.doesNotMatch(trCode, /v\._tripAge\s*>\s*10\s*&&\s*R\(\)\s*<\s*0\.16/, 'blind random bayCheck parking must be removed');
  assert.match(trCode, /Math\.hypot\(drv\.dest\.x - e\.midX, drv\.dest\.z - e\.midZ\)\s*<\s*180/);

  /* Vehicle ledger binds owner activity, syncs nextEventT, keeps sleeping owner parked, conserves 1:1 */
  const e0 = makeSimpleEdge(0, 0, 0, 120, 0);
  const e1 = makeSimpleEdge(1, 120, 0, 240, 0);
  e0.out.push(e1);
  e1.out.push(e0);
  const fakeCl = {
    count: 10,
    householdId: new Int32Array(10).map((_, i) => i),
    households: { homeAffId: new Int32Array(10).fill(11) },
    workAffId: new Int32Array(10).fill(22),
    destAffId: new Int32Array(10).fill(22),
    goalCode: new Uint8Array(10).fill(GOAL_WORK_SHIFT),
    locMode: new Uint8Array(10).fill(LOC_INDOOR),
    nextEventT: new Float32Array(10).fill(3600),
  };
  const vLed = createVehicleLedger({ capacity: 64 });
  vLed.seedCitywide({
    edges: [e0, e1],
    parkedBays: [{ x: 10, z: -2, edgeIdx: 0, s: 10 }],
    citizenLedger: fakeCl,
    targetCount: 32,
    simT: 100,
  });
  let parkedVid = -1;
  for (let i = 0; i < vLed.count; i++) {
    if (vLed.vehState[i] === VEH_PARKED) { parkedVid = i; break; }
  }
  assert.ok(parkedVid >= 0, 'seedCitywide must populate at least one parked vehicle');
  assert.equal(vLed.bindOwnerActivity(parkedVid, { ownerCitizenId: 3, bayIdx: 0, purpose: 'commute_work', destX: 200, destZ: 0 }), true);
  const cs = vLed.getVehicleCausalState(parkedVid);
  assert.equal(cs.ownerCitizenId, 3);
  assert.equal(cs.homeAffId, 11);
  assert.equal(cs.workAffId, 22);
  assert.equal(cs.departAtSec, 3600, 'owned parked vehicle must sync departAtSec from owner nextEventT');
  assert.equal(vLed.isBayOwnerSleeping(0, 200, 9), true, 'bay owned by indoor sleeping citizen must reject other drivers');
  assert.equal(vLed.isBayOwnerSleeping(0, 200, 3), false, 'owner citizen must be allowed to claim own bay');
  assert.equal(vLed.getAudit().conservationDelta, 0, 'vehicle ledger conservationDelta must stay 0');
});

test('(f) Autonomous citizen brain: needs update, rain moto->TJ switch, episodic memory penalty & 24h interior role rotation', () => {
  /* 1) Direct GOAP mode switch: moto-only owner with high traitRainTransit switches to TransJakarta (2) in heavy rain */
  const baseMode = {
    distM: 1800, jamK: 0.45, arch: ARCH_OFFICE, hasCar: false, hasMoto: true,
    hasHalte: true, hasStation: false, hasUmbrella: false, injured: false,
    comfort01: 0.5, traitRainTransit01: 0.96, lastDelaySec: 0,
  };
  let rainTj = 0;
  let clearPriv = 0;
  for (let i = 0; i < 20; i++) {
    const sp = (i + 0.5) / 20;
    if (selectGoapTravelMode({ ...baseMode, rain: 0.0, spread01: sp }) === 1) clearPriv++;
    if (selectGoapTravelMode({ ...baseMode, rain: 0.85, spread01: sp }) === 2) rainTj++;
  }
  assert.ok(clearPriv >= 10, `clear weather moto owner should mostly pick private moto, got ${clearPriv}/20`);
  assert.ok(rainTj >= 16, `heavy rain moto owner with high traitRainTransit must switch to TransJakarta, got ${rainTj}/20`);

  /* 2) Full CitizenPopulationLedger: needs decay, rain mode switch, episodic memory, role rotation across 02:00/09:00/12:15/20:30 */
  const reg = new CitywideAffordanceRegistry(256);
  const addAff = (spec) => reg.items[reg.addAffordance(spec)];
  const home = addAff({ osmId: 'h1', x: 0, y: 0.24, z: 0, kind: AFF_HOME, name: 'Home', capacity: 200 });
  const office = addAff({ osmId: 'o1', x: 1800, y: 0.24, z: 0, kind: AFF_OFFICE, name: 'SCBD Office', capacity: 200 });
  const cafeA = addAff({ osmId: 'cA', x: 1840, y: 0.24, z: 20, kind: AFF_CAFE, name: 'Cafe A', capacity: 100 });
  const cafeB = addAff({ osmId: 'cB', x: 1860, y: 0.24, z: -20, kind: AFF_CAFE, name: 'Cafe B', capacity: 100 });
  const halte = addAff({ osmId: 'ht1', x: 60, y: 0.24, z: 0, kind: AFF_HALTE, name: 'Halte Home', capacity: 200 });
  halte.deckId = 0;

  const wCtx = createWorldContext({ hour: 8.5, dayMode: 'work', rainIntensity: 0.0 });
  const ledger = createCitizenLedger({ capacity: 128, maxActiveSlots: 32, registry: reg });
  ledger._lastWCtx = wCtx;
  ledger.count = 60;
  for (let cid = 0; cid < 60; cid++) {
    ledger.seed[cid] = (cid + 1) * 2654435761;
    ledger.arch[cid] = ARCH_OFFICE;
    ledger.householdId[cid] = cid;
    ledger.households.homeAffId[cid] = home.id;
    ledger.households.transitAffId[cid] = halte.id;
    ledger.households.flags[cid] = HH_HAS_MOTO & ~HH_HAS_CAR;
    ledger.workAffId[cid] = office.id;
    ledger.goalCode[cid] = GOAL_WORK_SHIFT;
    ledger.insideAffId[cid] = -1;
    ledger.posX[cid] = 10;
    ledger.posZ[cid] = 0;
  }

  /* Needs update cleanly across elapsed time */
  const h0 = ledger.needHunger[0];
  const e0 = ledger.needEnergy[0];
  ledger.updateCitizenNeeds(0, 1800, wCtx);
  assert.ok(ledger.needHunger[0] !== h0 || ledger.needEnergy[0] !== e0, 'needs must evolve with elapsed time');

  /* Ledger travel mode switches to LOC_TRANSIT_TJ in heavy rain */
  ledger.traitRainTransit[0] = 248;
  wCtx.update({ hour: 8.0, dayMode: 'work', rainIntensity: 0.85 });
  const modeRain = ledger._selectMacroTravelMode(0, 1800, wCtx, 0.5);
  assert.equal(modeRain.locMode, LOC_TRANSIT_TJ, 'ledger must route moto owner with high traitRainTransit onto LOC_TRANSIT_TJ in heavy rain');

  /* Episodic memory records hazard & delay and avoids flagged halte */
  ledger.recordDelayMemory(1, halte.id, 600, 100);
  ledger.recordHazardMemory(1, halte.id, 100, 900);
  assert.equal(ledger.memAvoidAffId[1], halte.id);
  assert.ok(ledger.memAvoidUntilT[1] >= 1000);
  assert.ok(ledger.memLastDelaySec[1] >= 600);
  assert.ok(ledger.memHazardCount[1] >= 1);
  ledger.traitRainTransit[1] = 248;
  const modeAvoid = ledger._selectMacroTravelMode(1, 1800, wCtx, 0.5);
  assert.notEqual(modeAvoid.locMode, LOC_TRANSIT_TJ, 'episodic hazard/avoid memory on sole halte must prevent selecting LOC_TRANSIT_TJ');

  /* Interior roles rotate across 02:00, 09:00, 12:15, 20:30 */
  const sampleHour = (hr) => {
    const counts = { desk: 0, meet: 0, pantry: 0, ot: 0, clean: 0, sec: 0 };
    for (let i = 0; i < 60; i++) {
      const r = computeInteriorRole(AFF_OFFICE, GOAL_WORK_SHIFT, hr, ledger.traitShift[i], ledger.traitOvertime[i], (i + 0.5) / 60, ARCH_OFFICE);
      if (r === ROLE_DESK) counts.desk++;
      else if (r === ROLE_MEETING) counts.meet++;
      else if (r === ROLE_PANTRY) counts.pantry++;
      else if (r === ROLE_OVERTIME) counts.ot++;
      else if (r === ROLE_CLEANING) counts.clean++;
      else if (r === ROLE_SECURITY) counts.sec++;
    }
    return counts;
  };
  const r02 = sampleHour(2.0);
  const r09 = sampleHour(9.0);
  const r12 = sampleHour(12.25);
  const r20 = sampleHour(20.5);
  assert.equal(r02.clean + r02.sec, 60, `02:00 office must be security/cleaning only, got ${JSON.stringify(r02)}`);
  assert.ok(r09.desk > 20 && r09.meet > 0, `09:00 office must be mostly desk/meeting, got ${JSON.stringify(r09)}`);
  assert.ok(r12.pantry > r09.pantry && r12.desk < r09.desk, `12:15 office must show lunch dip & higher pantry (${JSON.stringify(r12)} vs ${JSON.stringify(r09)})`);
  assert.ok(r20.ot > 0 && (r20.clean + r20.sec) > 0, `20:30 office must show overtime pockets + cleaning/security, got ${JSON.stringify(r20)}`);

  /* refreshIndoorRoles updates live occupant roles & _roleCounts cleanly */
  wCtx.update({ hour: 9.0, dayMode: 'work', rainIntensity: 0.0 });
  for (let cid = 0; cid < 20; cid++) assert.equal(ledger.enterBuilding(cid, office.id, 100), true);
  wCtx.update({ hour: 2.0, dayMode: 'work', rainIntensity: 0.0 });
  ledger.refreshIndoorRoles(500, wCtx);
  const sum02 = ledger.getBuildingActivitySummary(office.id);
  assert.equal(sum02.roleTotal, 20);
  const cleanCnt = sum02.roles.CLEANING ?? sum02.roles.cleaning ?? 0;
  const secCnt = sum02.roles.SECURITY ?? sum02.roles.security ?? 0;
  assert.equal(cleanCnt + secCnt, 20, `refreshIndoorRoles(02:00) must leave only cleaning/security, got ${JSON.stringify(sum02.roles)}`);

  /* Unused goal/cafe references keep sanity check explicit */
  assert.ok(cafeA.id !== cafeB.id && GOAL_DINE_LUNCH !== GOAL_PARK_LEISURE && LOC_PRIVATE_VEH !== LOC_TRANSIT_TJ);
});

test('(g) & (h) Living interiors GPU coupling, monotonic occupancy, shader budget & causal inspector HUD contracts', () => {
  const wCtx = createWorldContext({ hour: 10.0, dayMode: 'work', outageAt: (x) => x > 900 });
  const out = new Uint8Array(4);

  /* Empty authoritative, destroyed, burning, and outage buildings output [0,0,0,0] */
  for (const kind of [AFF_OFFICE, AFF_HOSPITAL]) {
    computeBuildingOccTexel({ kind, _liveAuthoritative: true, capacity: 100, occCount: 0, x: 0, z: 0 }, wCtx, out);
    assert.deepEqual(Array.from(out), [0, 0, 0, 0], `empty authoritative ${kind} must emit [0,0,0,0]`);
  }
  computeBuildingOccTexel({ kind: AFF_OFFICE, capacity: 100, occCount: 80, destroyed: true, x: 0, z: 0 }, wCtx, out);
  assert.deepEqual(Array.from(out), [0, 0, 0, 0]);
  computeBuildingOccTexel({ kind: AFF_OFFICE, capacity: 100, occCount: 80, burning: true, x: 0, z: 0 }, wCtx, out);
  assert.deepEqual(Array.from(out), [0, 0, 0, 0]);
  computeBuildingOccTexel({ kind: AFF_OFFICE, capacity: 100, occCount: 80, x: 1000, z: 0 }, wCtx, out);
  assert.deepEqual(Array.from(out), [0, 0, 0, 0]);

  /* Monotonic response to live occCount */
  let prevR = -1;
  for (const occ of [0, 5, 20, 50, 80, 120]) {
    const rc = new Uint16Array(ROLE_COUNT);
    rc[ROLE_DESK] = occ;
    computeBuildingOccTexel({ kind: AFF_OFFICE, _liveAuthoritative: true, capacity: 120, occCount: occ, _zone1: occ, _roleCounts: rc, x: 0, z: 0 }, wCtx, out);
    assert.ok(out[0] > prevR, `occ=${occ} must strictly increase texel R (${out[0]} vs ${prevR})`);
    prevR = out[0];
  }

  /* Role-packed alpha differs between desk-dominant, meeting-dominant, overtime-dominant, and service-only */
  const aDesk = packOccRoleAlpha(AFF_OFFICE, false, 0.9, 0.0, 0.0, 0.0, 0);
  const aMeet = packOccRoleAlpha(AFF_OFFICE, false, 0.1, 0.8, 0.0, 0.0, 0);
  const aOt = packOccRoleAlpha(AFF_OFFICE, false, 0.0, 0.0, 0.85, 0.0, 0);
  const aSvc = packOccRoleAlpha(AFF_OFFICE, false, 0.0, 0.0, 0.0, 0.95, 0);
  assert.equal(new Set([aDesk, aMeet, aOt, aSvc]).size, 4, `packed role alphas must be distinct (${aDesk},${aMeet},${aOt},${aSvc})`);

  /* evalInteriorV2Occ: zero reversed smoothstep, preserves _hasOcc/hasSil2/monFl, 0 extra fragment samplers, 31/40 patch() keys */
  const renSrc = read('src/engine/renderer.js');
  const start = renSrc.indexOf('vec3 evalInteriorV2Occ(');
  const end = renSrc.indexOf('vec3 evalInteriorV2(', start);
  assert.ok(start > 0 && end > start);
  const fnBody = renSrc.slice(start, end);
  assert.match(fnBody, /float _hasOcc = smoothstep\(0\.005, 0\.04,/);
  assert.match(fnBody, /hasSil2/);
  assert.match(fnBody, /monFl/);
  for (const m of fnBody.matchAll(/smoothstep\(\s*([+-]?\d+(?:\.\d+)?)\s*,\s*([+-]?\d+(?:\.\d+)?)\s*,/g)) {
    assert.ok(parseFloat(m[1]) < parseFloat(m[2]), `reversed smoothstep(${m[1]}, ${m[2]}) in evalInteriorV2Occ`);
  }
  const bldMatSrc = read('src/world/buildings/building-mat.js');
  assert.doesNotMatch(bldMatSrc, /fragmentShader[\s\S]*sampler2D uBldg(Occ|Act)Tex/);
  const tkSrc = read('src/world/landmarks/toolkit.js');
  const agStart = tkSrc.indexOf("patch(m, 'archGlassMerged'");
  const agFrag = tkSrc.slice(tkSrc.indexOf('sh.fragmentShader', agStart), agStart + 4500);
  assert.doesNotMatch(agFrag, /sampler2D uBldg(Occ|Act)Tex/);

  const srcFiles = {};
  const walkSrc = (dir) => {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const fp = path.join(dir, ent.name);
      if (ent.isDirectory()) walkSrc(fp);
      else if (ent.name.endsWith('.js')) srcFiles[fp] = fs.readFileSync(fp, 'utf8');
    }
  };
  walkSrc(path.join(ROOT, 'src'));
  const patchBudget = checkPatchKeyBudget(srcFiles, 40);
  assert.equal(patchBudget.count, 31, `expected 0 new literal patch() keys (31/40), got ${patchBudget.count}`);

  /* Causal inspector HUD pure builders + zero em dash / double hyphen */
  const unkFmt = formatStopEvidence(STOP_UNKNOWN, { reason: STOP_UNKNOWN, note: 'unattributed_stop' });
  assert.equal(unkFmt.isUnknown, true);
  assert.match(unkFmt.label, /UNKNOWN/i);

  const mockAff = { id: 0, osmId: 'w123', name: 'Menara Sudirman', kind: AFF_OFFICE, occCount: 42, capacity: 120, _zone0: 4, _zone1: 30, _zone2: 0, _zone3: 8 };
  const mockCtx = {
    CITY_INTEL: { byOsmId: new Map([['w123', 0]]), items: [mockAff] },
    citizenLedger: {
      getCitizenCausalState: () => ({
        citizenId: 7, archName: 'OFFICE', goalName: 'WORK_SHIFT', locMode: 2, mode: 'transit_tj',
        needsScale: 100, needs: { hunger: 30, energy: 75, work: 60, social: 40, comfort: 80 },
        ownerVehId: 12, interiorRole: ROLE_DESK, interiorRoleLabel: 'Desk',
        transitPlan: { boardDeckId: 0, alightDeckId: 1 },
      }),
      getBuildingActivitySummary: () => ({
        affId: 0, osmId: 'w123', name: 'Menara Sudirman', kind: AFF_OFFICE, occCount: 42, capacity: 120,
        zones: { groundPublic: 4, midWorkStudy: 30, upperResGuest: 0, staffDuty: 8 },
        roles: { DESK: 24, MEETING: 6, CLEANING: 0, SECURITY: 2 },
      }),
    },
    tjNpcCtrl: {
      getCommuterDiagnostics: () => ({
        state: 'queue_door', halteName: 'Halte HI', deckId: 0, isCurbStop: false,
        queueRank: 2, queueLen: 5, waitingSec: 18, expectedWaitSec: 45, nextAction: 'Board bus', reason: 'Waiting for TransJakarta',
      }),
    },
    vehicleLedger: {
      getVehicleCausalState: () => ({ vid: 12, kind: 'car', ownerCitizenId: 7, purpose: 'commute_work', dest: 'SCBD' }),
    },
  };
  const cMod = buildCitizenInspectorModel(mockCtx, {
    cid: 7,
    ped: { id: 7, citizenId: 7, st: 'queue_door', y: 1.15, surfaceKind: 'halte_deck', surfaceId: 'brt:0', deckId: 0, waitReason: 'Waiting for TransJakarta', blockEvidence: null },
  });
  assert.ok(JSON.stringify(cMod).includes('Halte Deck'));
  assert.ok(JSON.stringify(cMod).includes('Waiting for TransJakarta'));
  assert.equal(JSON.stringify(cMod).includes('\u2014'), false, 'citizen inspector must emit zero em dashes');

  const vMod = buildVehicleInspectorModel(mockCtx, {
    veh: { uid: 99, _ledgerVid: 12, type: 'car', v: 0, stopReason: STOP_UNKNOWN, stopEvidence: { reason: STOP_UNKNOWN, note: 'unattributed_stop' } },
  });
  assert.ok(JSON.stringify(vMod).includes('UNKNOWN'));
  assert.equal(JSON.stringify(vMod).includes('\u2014'), false, 'vehicle inspector must emit zero em dashes');

  const bMod = buildBuildingOccupancyModel(mockCtx, 'w123');
  const bJson = JSON.stringify(bMod);
  assert.ok(bJson.includes('Desk') && bJson.includes('24'));
  assert.equal(bJson.includes('Cleaning'), false, 'zero-count roles must be omitted from building inspector');
  assert.equal(bJson.includes('\u2014'), false, 'building inspector must emit zero em dashes');

  /* Zero Math.random() in all causal sim & HUD modules edited by this swarm */
  for (const rel of [
    'src/sim/local-crowd-nav.js',
    'src/sim/trains-peds-life.js',
    'src/sim/transjakarta-npc-events.js',
    'src/sim/trip-transactions.js',
    'src/sim/station-commuter-sim.js',
    'src/sim/traffic.js',
    'src/sim/vehicle-ledger.js',
    'src/sim/citizen-ledger.js',
    'src/sim/citywide-world-intelligence.js',
    'src/sim/unified-agent-kernel.js',
    'src/sim/building-occupancy-gpu.js',
  ]) {
    assert.equal(/\bMath\.random\s*\(/.test(stripJsComments(read(rel))), false, `Math.random() forbidden in ${rel}`);
  }
});

test('(i) QA #22 regressions: office classification, 0 overflow on >=500 registries, TJ board gate & narrow-deck spacing, abortRailBoardExternal & HUD fixes', () => {
  /* 1) Office tower classification vs real malls */
  assert.equal(classifyBuildingAffordance({ n: 'Menara BCA (Grand Indonesia)', t: 'office', h: 230 }), AFF_OFFICE);
  assert.equal(classifyBuildingAffordance({ n: 'One Pacific Place & The Ritz-Carlton Jakarta (North Tower)', t: 'office', h: 190 }), AFF_OFFICE);
  assert.equal(classifyBuildingAffordance({ n: 'Dipo Tower', t: 'office', h: 68 }), AFF_OFFICE);
  assert.equal(classifyBuildingAffordance({ n: 'Grand Indonesia West Mall', t: 'mall', h: 42 }), AFF_MALL);

  /* 2) Scaled real-scale registry (>= 500 buildings) enforces 0 overflow (occCount <= capacity) with exact conservation */
  const reg = new CitywideAffordanceRegistry(256);
  const bldgs = [];
  for (let i = 0; i < 600; i++) {
    const gx = (i % 30) * 60 - 900;
    const gz = Math.floor(i / 30) * 60 - 600;
    const kind = i % 5 === 0 ? 'office' : i % 5 === 1 ? 'mall' : i % 5 === 2 ? 'ruko' : 'house';
    bldgs.push({
      id: `scale_${i}`,
      cx: gx,
      cz: gz,
      h: kind === 'office' ? 32 : 8,
      ring: [[gx - 6, gz - 6], [gx + 6, gz - 6], [gx + 6, gz + 6], [gx - 6, gz + 6]],
      arch: kind === 'office' ? 'tower' : kind === 'mall' ? 'mall' : kind === 'ruko' ? 'ruko' : 'house',
      name: `Bldg_${i}`,
    });
  }
  reg.ingestBuildings(bldgs);
  assert.ok(reg.items.length >= 500);
  for (const it of reg.items) it.capacity = 4;
  const wCtx = createWorldContext({ hour: 10.0, dayMode: 'work', rainIntensity: 0 });
  const ledger = createCitizenLedger({ capacity: 4800, maxActiveSlots: 64, registry: reg });
  ledger.seedCitywide(reg, wCtx);
  assert.equal(ledger.count, 4800);
  let overflow = 0;
  let indoorSum = 0;
  let inTripSum = 0;
  for (let cid = 0; cid < ledger.count; cid++) {
    if (ledger.insideAffId[cid] >= 0) indoorSum++;
    else inTripSum++;
  }
  assert.equal(indoorSum + inTripSum, 4800, 'exact citizen conservation on scaled seed');
  for (const it of reg.items) {
    const occ = reg._liveAuthoritativeOccupancy ? (reg.affTotalOcc?.[it.id] | 0) : (it.occCount | 0);
    const cap = Math.max(it.capacity || 0, it.expectedLiveCap || 0);
    if (occ > it.capacity || occ > cap) overflow++;
  }
  assert.equal(overflow, 0, `expected 0 over-capacity buildings on >=500 registry, got ${overflow}`);

  /* 3) Narrow-deck longitudinal queue spacing (>= 0.65 m) & closing-dwell / distance boarding gate */
  const R = makePrng(220022);
  const rr = (a, b) => a + R() * (b - a);
  const BUS_DWELLS = [];
  const narrowDeck = { kind: 'obb', id: 'brt:Narrow', name: 'Halte Grogol Test', cx: 0, cz: 0, tx: 0, tz: 1, nx: 1, nz: 0, hl: 14, hw: 1.05, y: 1.15 };
  const destDeck = { kind: 'obb', id: 'brt:Dest', name: 'Halte Dest', cx: 0, cz: 500, tx: 0, tz: 1, nx: 1, nz: 0, hl: 14, hw: 1.5, y: 1.15 };
  const doorN = { x: 0.75, y: 1.15, z: 0, outX: 1, outZ: 0, deckId: 0, halteIdx: 0 };
  const doorD = { x: 1.1, y: 1.15, z: 500, outX: 1, outZ: 0, deckId: 1, halteIdx: 1 };
  const tjCtx = {
    R, rr, VEH: [], state: { BUS_DWELLS },
    WORLD_ANCHORS: { halteDecks: [narrowDeck, destDeck], halteEvents: { doors: [doorN, doorD], gates: [], skydeck: [], attendants: [] } },
  };
  const tjCtrl = createTransJakartaNpcController(tjCtx, {
    inHalteDeck: (dId, x, z) => {
      const d = tjCtx.WORLD_ANCHORS.halteDecks[dId];
      return Boolean(d && Math.abs(x - d.cx) <= d.hw && Math.abs(z - d.cz) <= d.hl);
    },
    findNearestWalkSeg: () => ({ y: 0.24, pl: { L: 20, p: [[-5, -10], [-5, 10]], c: [0, 20] } }),
    projectOnSeg: (_s, x, z) => ({ x, z, s: 10 }),
  });
  const qPeds = [];
  for (let i = 0; i < 6; i++) {
    const p = { id: 300 + i, x: 0, y: 1.15, z: 0, yaw: 0, v: 1.35, st: 'walk', onDeck: false, deckId: -1, seatIdx: -1 };
    tjCtrl.placeQueuedCommuterOnDeck(p, 0, doorN);
    qPeds.push(p);
    assert.ok(Math.abs(p.x - narrowDeck.cx) <= narrowDeck.hw + 1e-4 && Math.abs(p.z - narrowDeck.cz) <= narrowDeck.hl + 1e-4, `queued ped ${i} outside narrow deck`);
  }
  for (let i = 0; i < qPeds.length; i++) {
    for (let j = i + 1; j < qPeds.length; j++) {
      const d = Math.hypot(qPeds[i].x - qPeds[j].x, qPeds[i].z - qPeds[j].z);
      assert.ok(d >= 0.65, `narrow-deck queued peds ${i},${j} stacked too closely (${d.toFixed(3)} m < 0.65 m)`);
    }
  }

  /* Closing-dwell gate: bus closing in 0.8 s from ~6 m away must NOT start board_bus */
  BUS_DWELLS.push({ id: 811, type: 'bus', x: 2.8, y: 0.24, z: 0, tx: 0, tz: 1, dwell: 0.8, doorOpen: true });
  tjCtrl.beginFrame(0.05);
  const latePed = { id: 399, x: 0.1, y: 1.15, z: -6.0, yaw: 0, v: 1.35, st: 'queue_door', stT: 30, deckId: 0, onDeck: true, seatIdx: -1, doorRef: doorN, tjDestDeckId: 1 };
  tjCtrl.stepHalteNpc(latePed, 0.05);
  assert.equal(latePed.st, 'queue_door', 'must not start boarding a bus closing before commuter can reach PSD threshold');
  assert.equal(tjCtrl.stats.abortedBoards, 0);

  const tjCode = stripJsComments(read('src/sim/transjakarta-npc-events.js'));
  assert.match(tjCode, /const btx = dr\.x \+ \(rawOx \/ oLen\) \* 0\.45;/, 'boarding target must sit on open PSD threshold (dr + out * 0.45)');
  assert.match(tjCode, /dist > 11\.5 \|\| active\.bus\.dwell < \(dist \/ 1\.45 \+ 0\.9\)/, 'boarding gate must enforce dist <= 11.5 and reachable dwell');

  /* 4) Idempotent abortRailBoardExternal */
  const prevWin = globalThis.window;
  try {
    globalThis.window = {};
    const train = { id: 12, v: 0, acc: 0, doorOpen: 0.95, passengersCrossing: 0, doorSpots: [[-1856.0, 1.15, -25.5, 1, 0]] };
    const rail = initStationCommuterSim({ state: {}, TRAINS: [train] });
    rail.beginRailFrame([train], 0.05);
    assert.equal(rail.txMgr.beginRailBoard(12, 901), true);
    rail.audit.activeBoarding++;
    assert.equal(rail.abortRailBoardExternal(12, 901), true);
    assert.equal(rail.audit.activeBoarding, 0);
    assert.equal(rail.audit.abortedBoards, 1);
    assert.equal(rail.abortRailBoardExternal(12, 901), false, 'second abortRailBoardExternal must be an idempotent no-op');
    assert.equal(rail.audit.abortedBoards, 1);
  } finally {
    if (prevWin === undefined) delete globalThis.window;
    else globalThis.window = prevWin;
  }

  /* 5) Modular pedestrian explicit wait reasons, living-world-inspector string waitReason, & HUD expectedLiveCap denominator */
  const hSimCode = stripJsComments(read('src/sim/pedestrian/index.js'));
  assert.match(hSimCode, /waitReasonLabel/);
  assert.match(hSimCode, /ST_WAIT_GATE/);

  const lwiCode = read('src/ui/living-world-inspector.js');
  assert.match(lwiCode, /typeof p\.waitReason === 'string' && p\.waitReason/);

  const bCapMod = buildBuildingOccupancyModel({
    CITY_INTEL: { byOsmId: new Map([['w492250605', 0]]), items: [{ id: 0, osmId: 'w492250605', name: 'Menara BCA', kind: AFF_OFFICE, occCount: 761, capacity: 270 }] },
    citizenLedger: { getBuildingActivitySummary: () => ({ occCount: 761, capacity: 1829, expectedLiveCap: 1829, roles: { OVERTIME: 359 } }) },
  }, 'w492250605');
  assert.equal(bCapMod.cap, 1829, 'building inspector must use authoritative Math.max(capacity, expectedLiveCap)');
});

test('(j) Opposing 2-ped keep-left passing, stacked pass-through, crosswalk bumper detour & 13x13 local grid detour', () => {
  /* 1) Opposing 2-ped head-on Indonesian keep-left passing (zero deadlock, zero overlap) */
  const nav = createLocalCrowdNavigator({ maxAgents: 8, useWorker: false });
  const makePair = (y0, y1) => ({
    count: 2,
    posX: new Float32Array([-4.0, 4.0]),
    posY: new Float32Array([y0, y1]),
    posZ: new Float32Array([0.0, 0.0]),
    velX: new Float32Array([1.35, -1.35]),
    velZ: new Float32Array([0.0, 0.0]),
    prefVx: new Float32Array([1.35, -1.35]),
    prefVz: new Float32Array([0.0, 0.0]),
    radius: new Float32Array([0.32, 0.32]),
    maxSpeed: new Float32Array([1.65, 1.65]),
    flags: new Uint32Array([AGENT_FLAG_ACTIVE, AGENT_FLAG_ACTIVE]),
  });
  const same = makePair(0.24, 0.24);
  let minZ0 = 0;
  let maxZ1 = 0;
  let minDist = Infinity;
  for (let i = 0; i < 180; i++) {
    const r = nav.stepCrowd(same, 0.05, true);
    same.posX.set(r.posX.subarray(0, 2));
    same.posZ.set(r.posZ.subarray(0, 2));
    same.velX.set(r.outVx.subarray(0, 2));
    same.velZ.set(r.outVz.subarray(0, 2));
    if (same.posZ[0] < minZ0) minZ0 = same.posZ[0];
    if (same.posZ[1] > maxZ1) maxZ1 = same.posZ[1];
    minDist = Math.min(minDist, Math.hypot(same.posX[0] - same.posX[1], same.posZ[0] - same.posZ[1]));
  }
  assert.ok(same.posX[0] > 3.5 && same.posX[1] < -3.5, `head-on pair must pass cleanly without deadlock (x0=${same.posX[0].toFixed(2)}, x1=${same.posX[1].toFixed(2)})`);
  assert.ok(minZ0 < -0.20 && maxZ1 > 0.20, `keep-left symmetry break expected (minZ0=${minZ0.toFixed(2)}, maxZ1=${maxZ1.toFixed(2)})`);
  assert.ok(minDist >= 0.62, `head-on pair must not penetrate (minDist=${minDist.toFixed(3)})`);

  /* 2) Stacked dy >= 1.65 m vertical pass-through (zero peer block, zero lateral deflection) */
  const stacked = makePair(0.24, 0.24 + 1.70);
  let anyBlock = 0;
  for (let i = 0; i < 140; i++) {
    const r = nav.stepCrowd(stacked, 0.05, true);
    anyBlock += r.outPeerBlock[0] + r.outPeerBlock[1];
    stacked.posX.set(r.posX.subarray(0, 2));
    stacked.posZ.set(r.posZ.subarray(0, 2));
    stacked.velX.set(r.outVx.subarray(0, 2));
    stacked.velZ.set(r.outVz.subarray(0, 2));
  }
  assert.equal(anyBlock, 0, 'stacked peds (dy >= 1.65 m) must not flag outPeerBlock');
  assert.ok(Math.abs(stacked.posZ[0]) < 1e-3 && Math.abs(stacked.posZ[1]) < 1e-3, 'stacked peds must pass straight through vertically');

  /* 3) Crosswalk gap + bumper detour: rear preference, front fallback, solid-queue & fast-parallel-lane rejection */
  const setVehs = (list) => {
    const b = new Float32Array(list.length * VEH_STRIDE);
    for (let i = 0; i < list.length; i++) b.set(list[i], i * VEH_STRIDE);
    nav.setVehicles(b, list.length);
  };
  const gapOut = {};
  const detOut = {};
  setVehs([[1, 0, 0.24, 0, 0, 0, 1, 0, 2.2, 1.0]]);
  nav.evaluateCrosswalkGap({ startX: 0, startZ: -4.5, endX: 0, endZ: 4.5, pedY: 0.24, walkSpeed: 1.35 }, gapOut);
  assert.equal(gapOut.movingSafe, true);
  assert.equal(gapOut.stoppedBlocker, true);
  nav.findCrosswalkBumperDetourInto(detOut, 0, -4.5, 0, 4.5, 0.24, 0.34, 1.35, 0.55, gapOut);
  assert.equal(detOut.found, true, 'must find rear-bumper detour around single stopped car');
  assert.equal(detOut.isRear, true, 'must prefer clearing behind the rear bumper');
  assert.ok(detOut.wp1X < -2.2, `rear detour must lie behind rear bumper (wp1X=${detOut.wp1X.toFixed(2)})`);

  /* Block behind rear bumper -> must fall back to front bumper */
  setVehs([
    [1, 0, 0.24, 0, 0, 0, 1, 0, 2.2, 1.0],
    [2, -5.0, 0.24, 0, 0, 0, 1, 0, 2.2, 1.0],
  ]);
  nav.evaluateCrosswalkGap({ startX: 0, startZ: -4.5, endX: 0, endZ: 4.5, pedY: 0.24, walkSpeed: 1.35 }, gapOut);
  nav.findCrosswalkBumperDetourInto(detOut, 0, -4.5, 0, 4.5, 0.24, 0.34, 1.35, 0.55, gapOut);
  assert.equal(detOut.found, true, 'must fall back to front bumper when rear is blocked');
  assert.equal(detOut.isRear, false);
  assert.ok(detOut.wp1X > 2.2, `front detour must lie ahead of front bumper (wp1X=${detOut.wp1X.toFixed(2)})`);

  /* Solid bumper-to-bumper queue across [-15, +15] -> must reject */
  const solid = [];
  for (let x = -15, id = 10; x <= 15; x += 4.6, id++) solid.push([id, x, 0.24, 0, 0, 0, 1, 0, 2.2, 1.0]);
  setVehs(solid);
  nav.findCrosswalkBumperDetourInto(detOut, 0, -4.5, 0, 4.5, 0.24, 0.34, 1.35, 0.55, null);
  assert.equal(detOut.found, false, 'solid bumper-to-bumper queue must not emit a detour');

  /* Fast parallel-lane cross-traffic sweeping both rear and front detours -> must reject */
  setVehs([
    [1, 0, 0.24, 0, 0, 0, 1, 0, 2.2, 1.0],
    [20, 16, 0.24, 2.5, -14, 0, -1, 0, 2.2, 1.0],
    [21, -16, 0.24, -2.5, 14, 0, 1, 0, 2.2, 1.0],
  ]);
  nav.findCrosswalkBumperDetourInto(detOut, 0, -4.5, 0, 4.5, 0.24, 0.34, 1.35, 0.55, null);
  assert.equal(detOut.found, false, 'fast parallel-lane traffic must reject unsafe bumper detours');

  /* 4) 13x13 local grid detour A* around U-shaped parked-car cluster when trapped */
  setVehs([
    [30, 0.0, 0.24, 2.0, 0, 0, 1, 0, 2.6, 0.85],   // front wall (+Z)
    [31, -2.1, 0.24, -0.1, 0, 0, 0, 1, 2.1, 0.85], // left wall (-X)
    [32, 2.1, 0.24, -0.1, 0, 0, 0, 1, 2.1, 0.85],  // right wall (+X)
  ]);
  const ldOut = {};
  nav.findLocalDetourInto(ldOut, 0, 0.24, 0, 0, 6.0, 0.32, null, NaN, NaN);
  assert.equal(ldOut.found, true, '13x13 local detour must escape U-shaped car cluster');
  assert.ok(ldOut.expanded > 0 && ldOut.expanded <= 96);
  assert.ok(ldOut.wz < 0, `detour waypoint must exit open -Z back of U-trap (wz=${ldOut.wz.toFixed(2)})`);
  nav.dispose();
});

test('(k) BAT overlay mask, C0 ankle seam continuity, Meso shin binding, solvePbd maxAgentDisp & frame-loop pedAlpha hysteresis', () => {
  assert.equal(BONE_THIGH_L, 13);
  const batSrc = read('src/sim/human-rig-bat.js');
  assert.match(batSrc, /if \(b < 2 \|\| b > 12\) continue;/, 'extended upper-body bake must exclude BONE_THIGH_L (13)');
  assert.match(batSrc, /else if \(boneIdx >= 2 && boneIdx <= 12\)/, 'GLSL extended overlay must exclude BONE_THIGH_L (13)');

  /* C0 ankle seam continuity & smooth frame steps across looping locomotion clips */
  const bat = bakeHumanAnimationTexture();
  const qr = new Float32Array(4);
  const qd = new Float32Array(4);
  const p0 = new Float32Array(3);
  const pEnd = new Float32Array(3);
  for (const clip of [CLIP_WALK, CLIP_JOG, CLIP_SPRINT, CLIP_STAIR_UP, CLIP_STAIR_DN]) {
    for (const bone of [BONE_FOOT_L, BONE_FOOT_R]) {
      const bx = BONE_BIND_POS[bone * 3];
      const by = BONE_BIND_POS[bone * 3 + 1];
      const bz = BONE_BIND_POS[bone * 3 + 2];
      sampleBatBoneDQ(bat.halfData, clip, 0.0, bone, qr, qd);
      dqTransformPoint(qr, qd, bx, by, bz, p0);
      sampleBatBoneDQ(bat.halfData, clip, 1.0 - 1e-4, bone, qr, qd);
      dqTransformPoint(qr, qd, bx, by, bz, pEnd);
      const seam = Math.hypot(pEnd[0] - p0[0], pEnd[1] - p0[1], pEnd[2] - p0[2]);
      assert.ok(seam < 0.005, `clip ${clip} bone ${bone} loop seam too large: ${seam.toFixed(5)} m`);
    }
  }
  /* Walk consecutive-frame vertical ankle drop must stay well below legacy 1.9 cm discontinuity */
  const bx = BONE_BIND_POS[BONE_FOOT_L * 3];
  const by = BONE_BIND_POS[BONE_FOOT_L * 3 + 1];
  const bz = BONE_BIND_POS[BONE_FOOT_L * 3 + 2];
  let prevY = 0;
  let maxStepDy = 0;
  for (let f = 0; f <= BAT_FRAMES; f++) {
    sampleBatBoneDQ(bat.halfData, CLIP_WALK, f / BAT_FRAMES, BONE_FOOT_L, qr, qd);
    dqTransformPoint(qr, qd, bx, by, bz, p0);
    if (f > 0) maxStepDy = Math.max(maxStepDy, Math.abs(p0[1] - prevY));
    prevY = p0[1];
  }
  assert.ok(maxStepDy < 0.018, `walk foot L max single-frame vertical jump must be smooth, got ${maxStepDy.toFixed(4)} m`);

  /* 16-arg sampleBatHandWorldInto blends cleanly across clipB */
  const hA = new Float32Array(3);
  const hB = new Float32Array(3);
  const hMid = new Float32Array(3);
  sampleBatHandWorldInto(bat.halfData, CLIP_IDLE, 0.25, 0, 0, 0, 0, 1, true, hA, 1, 1, 0, 0, CLIP_WALK, 0.0);
  sampleBatHandWorldInto(bat.halfData, CLIP_IDLE, 0.25, 0, 0, 0, 0, 1, true, hB, 1, 1, 0, 0, CLIP_WALK, 1.0);
  sampleBatHandWorldInto(bat.halfData, CLIP_IDLE, 0.25, 0, 0, 0, 0, 1, true, hMid, 1, 1, 0, 0, CLIP_WALK, 0.5);
  assert.ok(Number.isFinite(hMid[0]) && Number.isFinite(hMid[1]) && Number.isFinite(hMid[2]));
  assert.ok(Math.hypot(hA[0] - hB[0], hA[1] - hB[1], hA[2] - hB[2]) > 0.02);
  assert.ok(Math.hypot(hMid[0] - hA[0], hMid[1] - hA[1], hMid[2] - hA[2]) < Math.hypot(hB[0] - hA[0], hB[1] - hA[1], hB[2] - hA[2]));
  bat.texture.dispose();

  /* Meso LOD ground-level leg ring binds strictly to BONE_SHIN_L / BONE_SHIN_R */
  const meso = createMesoHumanGeometry();
  const pos = meso.attributes.position;
  const sIdx = meso.attributes.aSkinIdx;
  let footVerts = 0;
  for (let i = 0; i < pos.count; i++) {
    if (pos.getY(i) <= 0.02) {
      const b0 = sIdx.getX(i);
      assert.ok(b0 === BONE_SHIN_L || b0 === BONE_SHIN_R, `Meso y=0 leg vertex ${i} must bind to shin, got bone ${b0}`);
      footVerts++;
    }
  }
  assert.ok(footVerts >= 8, `expected >= 8 Meso leg-ring verts at y=0, got ${footVerts}`);
  meso.dispose();

  /* PedSeparationGrid.solvePbd honors maxAgentDisp cap */
  const n = 12;
  const grid = new PedSeparationGrid(32, 64, 2.5);
  const ids = new Int32Array(n).map((_, i) => i + 1);
  const xs = new Float32Array(n).fill(5.0);
  const ys = new Float32Array(n).fill(0.24);
  const zs = new Float32Array(n).fill(5.0);
  const rs = new Float32Array(n).fill(0.32);
  const invM = new Float32Array(n).fill(1.0);
  const resolved = grid.solvePbd(ids, xs, ys, zs, rs, invM, n, 10, 1.65, 0.65, 0.22, 0.25);
  assert.ok(resolved > 0);
  let maxDisp = 0;
  for (let i = 0; i < n; i++) maxDisp = Math.max(maxDisp, Math.hypot(xs[i] - 5.0, zs[i] - 5.0));
  assert.ok(maxDisp > 0.10 && maxDisp <= 0.25 + 1e-4, `solvePbd maxAgentDisp=0.25 violated: maxDisp=${maxDisp.toFixed(4)}`);

  /* frame-loop.js zoom hysteresis, proportional pedAcc rescaling & monotonic pedAlpha */
  const flCode = stripJsComments(read('src/loop/frame-loop.js'));
  assert.match(flCode, /else if \(pedTier === 1\) \{ if \(z < 0\.55\) pedTier = 0; else if \(z > 0\.92\) pedTier = 2; \}/);
  assert.match(flCode, /else if \(z <= 0\.80\) pedTier = z < 0\.55 \? 0 : 1;/);
  assert.match(flCode, /_sim\.pedAcc = Math\.min\(pedStep, Math\.max\(0, _sim\.pedAcc\) \* \(pedStep \/ prevPedStep\)\);/);
  assert.match(flCode, /const pedAlpha = Math\.max\(_sim\.pedAlpha \|\| 0, rawPedAlpha\);/);
  assert.match(flCode, /ctx\.interpolatePeds\(pedAlpha\);/);
});

test('(l) Motion smoothness contracts in clean human engine, crosswalk/alley/stale-pose guards in traffic.js & cross-file call signatures', () => {
  const tplCode = stripJsComments(read('src/sim/trains-peds-life.js'));
  const hSimCode = stripJsComments(read('src/sim/pedestrian/locomotion/motion-commit.js'));
  const presCode = stripJsComments(read('src/sim/pedestrian/rendering/prop-sockets.js'));
  assert.match(hSimCode, /stepDampedYaw\(/);
  assert.match(hSimCode, /Math\.min\(0\.42, safeSpeed \* dt\)/);
  assert.match(presCode, /sampleBatSocketWorldInto\(/);
  assert.match(tplCode, /function interpolatePeds\(alpha = 1\.0\)/);

  const trCode = stripJsComments(read('src/sim/traffic.js'));
  assert.match(trCode, /const clearS = xwi\.s - xwHalf - 1\.2;/);
  assert.match(trCode, /jEntry\.arm\.stopS = bestStopS;/);
  assert.match(trCode, /keep_crosswalk_clear/);
  assert.match(trCode, /keep_exit_crosswalk_clear/);
  assert.match(trCode, /const hL2 = \(dimP2\.front \+ dimP2\.rear\) \* 0\.5;/);
  assert.match(trCode, /ctx\.PED_SPATIAL\.queryCorridor\(me\._wCx, me\._wCy, me\._wCz, me\._wTx, me\._wTz, fwdMinPed, hL2 \+ fwdReach, pedHalfW, _pedCorridorOut, true\)/);
  assert.match(trCode, /pv\.hasRp = false;\s*pv\._hasRearSnap = false;\s*pv\._renF = -1;/);
  assert.match(trCode, /if \(me\.v > 0\.25 && alleyPedSide !== 0\)/);
});

test('(m) Clean Gambir NavField & Single-Writer Human Engine invariants (zero legacy 1D OSM rail spaghetti)', () => {
  const tplCode = stripJsComments(read('src/sim/trains-peds-life.js'));
  const hSimCode = stripJsComments(read('src/sim/pedestrian/locomotion/motion-commit.js'))
    + '\n' + stripJsComments(read('src/sim/pedestrian/index.js'));
  const navCode = stripJsComments(read('src/sim/nav-world-tiles.js'));
  assert.equal(tplCode.includes('const WALK_SEGS'), false, 'legacy 1D OSM WALK_SEGS must stay deleted');
  assert.match(navCode, /SURF_FORBIDDEN_BUSWAY/);
  assert.match(navCode, /GAMBIR_BORDER_PORTALS/);
  assert.match(hSimCode, /function commitStep\(/);
  assert.match(hSimCode, /buswayIntrusions/);
  assert.match(hSimCode, /silentTeleports/);
});

test('(n) Clean human steering hysteresis, per-tick A* budget & traffic compound intersection box guards', () => {
  const hSimCode = stripJsComments(read('src/sim/pedestrian/locomotion/motion-commit.js'))
    + '\n' + stripJsComments(read('src/sim/pedestrian/locomotion/steering-avoidance.js'))
    + '\n' + stripJsComments(read('src/sim/pedestrian/index.js'));
  assert.match(hSimCode, /dodgeSide/);
  assert.match(hSimCode, /const astarCap = hasCityDis \? 14 : 6;\s*pathPlanner\.beginTick\(astarCap\);/);
  assert.match(hSimCode, /let pathBudget = Math\.max\(astarCap, Math\.ceil\(PEDS\.length \/ \(hasCityDis \? 100 : 220\)\)\);/);
  assert.match(hSimCode, /if \(pathBudget > 0\) \{\s*pathBudget--;/);
  assert.match(hSimCode, /h\.smDirX \+=/);

  const trCode = stripJsComments(read('src/sim/traffic.js'));
  assert.match(trCode, /if \(e\.xws && !e\.isToll && !cfdBlk && !\(e\._internalJuncId >= 0\)/, '2-OFF keep-zebra-clear must exclude compound intersection boxes');
  assert.match(trCode, /if \(!e\.isToll && !isCfdBlock && !\(e\._internalJuncId >= 0\) && \(e\.xws \|\| me\.nx\?\.xws\)/, '2H2 keep-zebra-clear must exclude compound intersection boxes');
});

test('(o) Decoupled clocks & WorldContext contracts (#68, #73, #74)', () => {
  /* Executable WorldContext decoupled clock & single-source scrubBurst */
  const wCtx = createWorldContext({ hour: 10.0, dayMode: 'work' });
  const fakeSched = { hour: 10.0, dayMode: 'work', eventMode: 'none', scrubBurst: 0, update() {} };
  bindCitySchedBridge(fakeSched, wCtx);
  wCtx.update({ dt: 0, hour: 10.0, todPaused: true, todRate: 0, realtime: false, dayMode: 'work', eventMode: 'none' });
  assert.equal(wCtx.todHour, 10.0);
  assert.equal(wCtx.todPaused, true);
  assert.equal(wCtx.todRate, 0);
  assert.equal(wCtx.realtime, false);
  /* External raise merges via Math.max and decays once per update without re-latching */
  fakeSched.scrubBurst = 2.5;
  wCtx.update({ dt: 0.5, hour: 10.0 });
  assert.ok(Math.abs(wCtx.scrubBurst - 2.5) < 1e-6 && fakeSched.scrubBurst === wCtx.scrubBurst);
  wCtx.update({ dt: 0.5, hour: 10.0 });
  assert.ok(Math.abs(wCtx.scrubBurst - 2.0) < 1e-6, `scrubBurst must decay without re-latching, got ${wCtx.scrubBurst}`);

  /* building-occupancy-gpu dayModeCode, midnight-wrap & 1.5 s PLAY throttle */
  const out = new Uint8Array(4);
  const lateCafe = { kind: AFF_CAFE, x: 0, z: 0, capacity: 40, occCount: 0, openH: 20, closeH: 2 };
  wCtx.update({ dt: 0, hour: 1.0, dayMode: 'work' });
  computeBuildingOccTexel(lateCafe, wCtx, out);
  assert.ok(out[2] > 0 && out[3] === 255, `midnight-wrap cafe (20..02) must stay open at 01:00, got ${Array.from(out)}`);
  wCtx.update({ dt: 0, hour: 10.0, dayMode: 'cfd' });
  assert.equal(wCtx.dayModeCode, 2);
  const items = [{ osmId: 'w_occ_0', kind: AFF_OFFICE, capacity: 100, occCount: 50, x: 0, z: 0 }];
  const gpu = createBuildingOccupancyGpu({ BID: new Map([['w_occ_0', 0]]), U: { uBldgOccTex: { value: null }, uBldgOccOn: { value: 0 } } }, { items });
  wCtx.update({ dt: 0, hour: 10.0, dayMode: 'work', todRate: 1 / 6 });
  gpu.update(wCtx, 10.0);
  wCtx.update({ dt: 0, hour: 10.5, dayMode: 'work', todRate: 1 / 6 });
  assert.equal(gpu.update(wCtx, 0.5), false, 'non-urgent PLAY recompute must throttle under 1.5 s');
  gpu.dispose();

  /* Source contracts */
  const flCode = stripJsComments(read('src/loop/frame-loop.js'));
  assert.match(flCode, /window\.__worldClock = \(\) => \(\{/);
  const idxWib = flCode.indexOf('ENV.hour = getWibHour()');
  const idxUpd = flCode.indexOf('worldContext.update(_wCtxUpdateParams)');
  assert.ok(idxWib > 0 && idxUpd > idxWib, 'getWibHour sync must run before worldContext.update');
  assert.match(flCode, /if \(ctx\.interpolateLivingCity && dt > 0\) \{\s*ctx\.interpolateLivingCity\(/);

  const hudCode = stripJsComments(read('src/ui/camera-picking-hud.js'));
  assert.match(hudCode, /if \(dh >= 0\.15 - 1e-9\) CITY_SCHED\.scrubBurst = 2\.5;/);

  const teCode = stripJsComments(read('src/sim/traffic-events.js'));
  assert.match(teCode, /triggerBreakdown:\s*\(\)\s*=>\s*null/);
  assert.match(teCode, /triggerCollision:\s*\(\)\s*=>\s*null/);

  const trCode = stripJsComments(read('src/sim/traffic.js'));
  assert.match(trCode, /const liveStore = ctx\.worldStore \|\| ctx\.worldStateStore \|\| null;/);
  assert.match(trCode, /if \(!ctx\.worldContext && CITY_SCHED\.scrubBurst > 0\)/);

  const pfCode = stripJsComments(read('src/sim/population-field.js'));
  assert.match(pfCode, /wCtx\?\.ramadanK > 0\.05/);
  assert.match(pfCode, /wCtx\?\.lebaranK > 0\.05/);
  assert.match(pfCode, /const truckK = 0\.45 \+ \(2\.4 - 0\.45\) \* \(fT \* fT \* \(3 - 2 \* fT\)\);/);

  const gpuCode = stripJsComments(read('src/sim/building-occupancy-gpu.js'));
  assert.match(gpuCode, /if \(fastPlay && \(simT - _lastFullRecomputeT\) < 1\.5\) return false;/);
  assert.match(gpuCode, /closeH < openH \? \(h >= openH \|\| h <= closeH\)/);

  const swaCode = stripJsComments(read('src/loop/shadows-wind-aq.js'));
  assert.match(swaCode, /const streetFade = 1 - THREE\.MathUtils\.smoothstep\(z, 5\.0, 14\.0\);/);

  const wssCode = stripJsComments(read('src/sim/world-state-store.js'));
  assert.match(wssCode, /staySec === Infinity \? Infinity : \(staySec > 0 \? \(simT \+ staySec\) : \(simT \+ 1800\)\)/);
});

test('(p) Citizen ledger resilience, 1M memory < 80 MiB & concave multi-door affordances (#73)', () => {
  /* Concave U-shaped polygon: courtyard (0, 2) is outside, arms are inside; entrance normal must point outward into exterior */
  const uRing = [
    [-20, -20], [20, -20], [20, 20], [8, 20],
    [8, -6], [-8, -6], [-8, 20], [-20, 20],
  ];
  assert.equal(pointInRing(0, 5, uRing), false, 'concave courtyard pocket must lie outside ring');
  assert.equal(pointInRing(-14, 10, uRing), true, 'left arm must lie inside ring');
  const ent = computeBuildingEntrance(uRing, 4); // recessed inner edge (8,-6)->(-8,-6) facing +Z courtyard
  assert.equal(pointInRing(ent.x + ent.outX * 0.5, ent.z + ent.outZ * 0.5, uRing), false, 'concave entrance outward normal must point into exterior courtyard');

  /* Multi-door access points for large perimeter >= 80 m spaced >= 12 m */
  const aps = computeBuildingAccessPoints(uRing, ent, 0.24, null);
  assert.ok(aps.length >= 2 && aps.length <= 4, `expected 2..4 access points on large building, got ${aps.length}`);
  for (let i = 0; i < aps.length; i++) {
    assert.ok(Number.isFinite(aps[i].outX) && Number.isFinite(aps[i].outZ) && Number.isFinite(aps[i].yaw));
    for (let j = i + 1; j < aps.length; j++) {
      assert.ok(Math.hypot(aps[i].x - aps[j].x, aps[i].z - aps[j].z) >= 11.9, 'access points must be spaced >= 12 m');
    }
  }
  assert.deepEqual(getAccessPoints({ x: 0, y: 0.24, z: 0, outX: 1, outZ: 0, _accessPoints: aps }), aps);

  /* isMosquePrayerWindow Friday dayModeCode */
  assert.equal(isMosquePrayerWindow(12.2, { dayModeCode: 1 }), 2);
  assert.equal(isMosquePrayerWindow(12.2, { dayModeCode: 0 }), 1);

  /* 1M citizen memory strictly < 80 MiB */
  const bigLed = createCitizenLedger({ capacity: 1_000_000, maxActiveSlots: 1200 });
  const mib = bigLed.getMemoryBytes() / (1024 * 1024);
  assert.ok(mib < 80.0, `1M citizen ledger must stay < 80 MiB, got ${mib.toFixed(3)} MiB`);

  /* onTimeScrub spreads reconvergence across 8..180 s + _roleSweepCursor wraps without reset + _strandedCids conservation */
  const clCode = stripJsComments(read('src/sim/citizen-ledger.js'));
  assert.match(clCode, /const targetT = simT \+ 8\.0 \+ hash01\(this\.seed\[cid\], 401\) \* 172\.0;/);
  assert.match(clCode, /let cur = this\._roleSweepCursor % n;/);
  assert.match(clCode, /this\._roleSweepRemaining = Math\.max\(0, rem - steps\);/);
  assert.match(clCode, /this\._strandedCids = new Set\(\);/);
  assert.match(clCode, /mesoR \+ 180/);
});

test('(q) Unified parking, 3D dedup, sidewalk/Sarinah fixes & portal lifecycle (#70, #71, #74)', () => {
  /* 3D (x,z,y) dedup & { occupied: false } empty stall */
  const pCtx = { WORLD_ANCHORS: {} };
  assert.equal(parkVehicle(pCtx, 10, 20, 0.5, 0.24, 'car'), true);
  assert.equal(parkVehicle(pCtx, 10, 20, 0.5, 0.24, 'car'), true);
  assert.equal(parkVehicle(pCtx, 10, 20, 0.5, 6.24, 'car'), true); // upper deck
  assert.equal(parkVehicle(pCtx, 14, 20, 0.5, 0.24, 'car', null, { occupied: false }), true);
  assert.equal(pCtx.WORLD_ANCHORS.parkedVehicles.length, 3, 'same-floor duplicate must collapse while stacked y-level stays distinct');
  assert.equal(pCtx.WORLD_ANCHORS.parkedVehicles[2]._vacated, true);
  assert.equal(pCtx.WORLD_ANCHORS.parkedVehicles[2].isEmptyStall, true);

  /* street-furniture.js 6B offsets, 5C obbClear5C/walkOrServiceNear & Sultan exclusions */
  const sfCode = stripJsComments(read('src/world/streetscape/street-furniture.js'));
  assert.match(sfCode, /const oC = w \/ 2 - 1\.02, yC = rd\.y0 \+ 0\.01;/);
  assert.match(sfCode, /const oSet = w \/ 2 \+ 2\.85/);
  assert.match(sfCode, /const oEd = w \/ 2 - 0\.50/);
  assert.match(sfCode, /const obbClear5C = \(px, pz, yaw, hl, hw, pad, rg/);
  assert.match(sfCode, /const walkOrServiceNear = \(px, pz, pad = 0\.3/);
  assert.match(sfCode, /lot\.id === 'w458624454' \|\| lot\.id === 'w458624519'/);
  assert.match(sfCode, /emptyStallsRouted: nEmptyStalls/);

  /* thamrin-cfd-showcase.js: only 1 fillParkingLot call (Waduk Melati), none for Sarinah or Oil Center */
  const tcsCode = stripJsComments(read('src/world/landmarks/thamrin-cfd-showcase.js'));
  const fillCalls = tcsCode.match(/\bfillParkingLot\(/g) || [];
  assert.equal(fillCalls.length, 1, `expected only 1 fillParkingLot call (Waduk Melati), got ${fillCalls.length}`);

  /* vehicle-portals.js minDs = -0.35 & 2-leg reverse exit */
  const vpCode = stripJsComments(read('src/sim/vehicle-portals.js'));
  assert.match(vpCode, /function findEnterPortalAhead\(edgeIdx, sNow, type, simT, maxAheadM = 48, minDs = -0\.35\)/);
  assert.match(vpCode, /export function evalPortalPathInto\(portal, u01, isEntering, out, reverse = false\)/);

  /* vehicle-ledger.js _resolveKindCode & consumeDirtyBays */
  const vl = createVehicleLedger({ capacity: 16 });
  assert.equal(vl._resolveKindCode('motor'), vl._resolveKindCode('moto'), "'motor' must normalize to 'moto'");

  /* traffic.js wiring & invariants */
  const trCode = stripJsComments(read('src/sim/traffic.js'));
  const spCode = stripJsComments(read('src/sim/traffic/parking/surface-parking-manager.js'));
  assert.match(trCode, /vehicleLedger\.consumeDirtyBays\(_onLedgerBayDirty\);/);
  assert.match(spCode, /Math\.abs\(pkY - eyA\) > 1\.25 && Math\.abs\(pkY - eyB\) > 1\.25/);
  assert.doesNotMatch(trCode, /pt\.waitT\s*<\s*7\.5/, 'EXIT yield must not cut off at 7.5 s');
  assert.match(trCode, /if \(pt\.waitT >= \(yieldPed \? 10\.0 : 18\.0\)\)/);
  assert.match(trCode, /'portal_enter_ped_yield'/);
  for (const k of ['bajaj', 'truck', 'busSingle']) {
    assert.match(trCode, new RegExp(`const PARK_KEYS = \\[[^\\]]*'${k}'`), `PARK_KEYS must include ${k}`);
  }
  assert.match(trCode, /aBrake\.array\[idx\] = -1\.0;/);
  assert.match(trCode, /isOjolStandVisible:/);
});

test('(r) & (s) Clean presenter prop array, NavField routing & transit caps (#69, #72)', () => {
  const presCode = stripJsComments(read('src/sim/pedestrian/rendering/presenter.js'));
  const apStart = presCode.indexOf('const propByType = [');
  const apBlock = presCode.slice(apStart, presCode.indexOf('];', apStart));
  assert.equal((apBlock.match(/\bped[A-Za-z]+Mesh\b/g) || []).length, 13, 'propByType must contain all 13 bone-socketed prop meshes incl. sling & shoulder bag');
  const tplCode = stripJsComments(read('src/sim/trains-peds-life.js'));
  assert.match(tplCode, /pedPropMeshes: presenter\.allPropMeshes/);
  const hSimCode = stripJsComments(read('src/sim/pedestrian/cognition/semantic-catalog.js'));
  assert.match(hSimCode, /Array\.isArray\(aff\._accessPoints\)/);

  const flCode = stripJsComments(read('src/loop/frame-loop.js'));
  assert.match(flCode, /if \(Array\.isArray\(ctx\.pedPropMeshes\)\)/);

  const navCode = stripJsComments(read('src/sim/local-crowd-nav.js'));
  assert.match(navCode, /const _LD_N = 19;/);

  /* (s) Transit (#69) */
  const tjCode = stripJsComments(read('src/sim/transjakarta-npc-events.js'));
  assert.match(tjCode, /const RAMP_APPROACH_CAP = 14;/);
  assert.match(tjCode, /const rampsByDeck = new Map\(\);/);
  assert.match(tjCode, /\brampsByDeck,/);
  assert.match(tjCode, /function _releaseFromRampToWalk\(p, rp, isExit, maxFarDist\)/);
  assert.match(tjCode, /function hydrateTransitCommuter\(p, maxDist = 85, roll01 = 0\.5, isInInnerView = null\)/);

  const railCode = stripJsComments(read('src/sim/station-commuter-sim.js'));
  assert.match(railCode, /const MRT_CONSIST_BOARD_CAP = 40;/);
  assert.match(railCode, /const fallbackVis = !rSt\.underground \|\| \(portalDist >= 2\.2 && !pastPortalDeep\);/);
});

test('(t) Multi-tenant GPU building occupancy aggregation is strictly order-independent', () => {
  const mkEntry = (id, osmId, parentOsmId, kind, occCount, capacity = 100) => ({
    id, osmId, parentOsmId, kind, occCount, capacity, openH: -1, closeH: -1,
    destroyed: false, burning: false, isClosed: false, x: 0, z: 0, _roleCounts: null,
  });
  const perms = [
    ['M', 'A', 'B'],
    ['M', 'B', 'A'],
    ['B', 'M', 'A'],
    ['A', 'B', 'M'],
  ];
  const runOrder = (order, occA2, occB2) => {
    const map = {
      M: mkEntry(0, 'w_mall_1', null, AFF_MALL, 0, 200),
      A: mkEntry(1, 'w_mall_1:a', 'w_mall_1', AFF_CAFE, 80, 100),
      B: mkEntry(2, 'w_mall_1:b', 'w_mall_1', AFF_CAFE, 0, 100),
    };
    const items = order.map(k => map[k]);
    items.forEach((it, idx) => { it.id = idx; });
    const ctx = { BID: new Map([['w_mall_1', 7]]), U: { uBldgOccTex: { value: null }, uBldgOccOn: { value: 0 } } };
    const gpu = createBuildingOccupancyGpu(ctx, { items });
    const wCtx = { hour: 17.5, dayModeCode: 0, eventMode: 'none', rainIntensity: 0, todRate: 0, simTimeSec: 10 };
    gpu.update(wCtx, 0.5);
    const d = gpu.texture.image.data;
    const snap1 = [d[28], d[29], d[30], d[31]];
    // Incremental update at same 5-min bucket (no globalChanged)
    map.A.occCount = occA2;
    map.B.occCount = occB2;
    wCtx.simTimeSec = 11;
    gpu.update(wCtx, 0.5);
    const snap2 = [d[28], d[29], d[30], d[31]];
    gpu.dispose();
    return { snap1, snap2 };
  };
  const ref = runOrder(perms[0], 80, 0);
  assert.ok(ref.snap1[0] > 0 && ref.snap1[3] > 0, `expected lit mall with 80 visitors in A, got ${ref.snap1}`);
  for (const perm of perms) {
    const out = runOrder(perm, 80, 0);
    assert.deepEqual(out.snap1, ref.snap1, `full update differed for order ${perm.join(',')}`);
    assert.deepEqual(out.snap2, ref.snap2, `incremental idle differed for order ${perm.join(',')}`);
  }
  const refInc = runOrder(perms[0], 40, 0);
  for (const perm of perms) {
    const out = runOrder(perm, 40, 0);
    assert.deepEqual(out.snap2, refInc.snap2, `incremental change differed for order ${perm.join(',')}`);
  }
  assert.ok(refInc.snap2[0] > 0, 'empty tenant B must never wipe out active tenant A');

  // Damaged parent (pfK = 0.5) must scale once, not double-scale, and stay order-independent
  const runDmg = (rev) => {
    const p = mkEntry(0, 'w_m2', null, AFF_MALL, 120, 120);
    const s = mkEntry(1, 'w_m2:s', 'w_m2', AFF_CAFE, 0, 60);
    const items = rev ? [s, p] : [p, s];
    items.forEach((it, idx) => { it.id = idx; });
    const alive = new Float32Array(2).fill(1);
    const res = new Float32Array(2).fill(0);
    const displaced = new Float32Array(2).fill(0);
    alive[rev ? 1 : 0] = 0.5;
    const ctx = {
      BID: new Map([['w_m2', 3]]),
      U: { uBldgOccTex: { value: null }, uBldgOccOn: { value: 0 } },
      populationField: { nItems: 2, alive, res, displaced, _damageEpoch: 1 },
    };
    const gpu = createBuildingOccupancyGpu(ctx, { items });
    gpu.update({ hour: 17.5, dayModeCode: 0, eventMode: 'none', rainIntensity: 0, todRate: 0, simTimeSec: 1 }, 0.5);
    const d = gpu.texture.image.data;
    const out = [d[12], d[13], d[14], d[15]];
    gpu.dispose();
    return out;
  };
  assert.deepEqual(runDmg(false), runDmg(true));
});

test('(u) Strict vehicle-ledger 1:1 ownership and parking bay exclusivity (car & moto)', () => {
  for (const kind of ['car', 'moto']) {
    const e0 = makeSimpleEdge(0, 0, 0, 120, 0);
    const e1 = makeSimpleEdge(1, 120, 0, 240, 0);
    e0.out.push(e1); e1.out.push(e0);
    const vl = createVehicleLedger({ capacity: 16 });
    vl.seedCitywide({
      edges: [e0, e1],
      parkedBays: [
        { x: 10, z: -2, edgeIdx: 0, s: 10, kind },
        { x: 20, z: -2, edgeIdx: 0, s: 20, kind },
      ],
      targetCount: 4,
      simT: 1,
    });
    const v0 = vl.bayVehId[0];
    const v1 = vl.bayVehId[1];
    assert.ok(v0 >= 0 && v1 >= 0 && v0 !== v1, `${kind}: expected two distinct seeded parked vehicles`);
    assert.equal(vl.bindOwnerActivity(v0, { ownerCitizenId: 12 }), true, `${kind}: initial pin must succeed`);
    assert.equal(vl.bindOwnerActivity(v0, { ownerCitizenId: 32, purpose: 'hijack' }), false, `${kind}: conflicting owner must be rejected`);
    assert.equal(vl.ownerCitizenId[v0], 12, `${kind}: ownerCitizenId must stay untouched`);
    assert.equal(vl.bindOwnerActivity(v0, { ownerCitizenId: 12, bayIdx: 1 }), false, `${kind}: claiming occupied bay 1 must fail`);
    assert.equal(vl.baySlotIdx[v0], 0);
    assert.equal(vl.bayVehId[1], v1);
    assert.equal(vl.parkVehicle(v1, 5, 180, 0, 0), false, `${kind}: parking v1 into occupied bay 0 must be rejected`);
    assert.equal(vl.bayVehId[0], v0, `${kind}: v0 must remain in bay 0`);
    assert.equal(vl.baySlotIdx[v0], 0, `${kind}: v0 baySlotIdx must not be evicted to -1`);
    assert.equal(vl.bayVehId[1], v1, `${kind}: v1 must remain in bay 1`);
    assert.equal(vl.baySlotIdx[v1], 1);
  }
});

test('(v) Spatial bridge helpers and Sarinah Anjungan register exact stairs, obstacles & non-elevated amphi seats', () => {
  const ctx = {
    WORLD_ANCHORS: {},
    state: { EXTRA_TREES: [] },
    LMK: {
      calls: 0,
      allNoSpatial: true,
      put(_mat, _g, _fid, meta) {
        this.calls++;
        if (meta?.noSpatial !== true) this.allNoSpatial = false;
      },
    },
    LK: {
      frame: () => ({}),
      box: () => ({}),
    },
  };
  const m = { paver: {}, stone: {}, wood: {}, rail: {}, soil: {}, red: {} };
  buildSarinahAnjungan(ctx, 42, m);
  assert.ok(ctx.LMK.calls > 40 && ctx.LMK.allNoSpatial, 'Sarinah Anjungan visual meshes must opt out of auto-spatial micro-slabs');
  const surfs = ctx.WORLD_ANCHORS.walkSurfaces || [];
  const stairs = surfs.filter(s => s.kind === 'stairs');
  const amphi = surfs.filter(s => s.kind === 'amphi');
  const landings = surfs.filter(s => s.kind === 'landing');
  assert.equal(stairs.length, 3, 'expected 3 sloped Anjungan stair aisles');
  assert.equal(amphi.length, 12, 'expected 2x6 Anjungan seating terraces');
  assert.equal(landings.length, 1, 'expected 1 lower Anjungan landing');
  for (const st of stairs) {
    assert.equal(st.solidBelow, true);
    assert.equal(st.y0, 0.09);
    assert.ok(Math.abs(st.y1 - (0.09 + SARINAH_ANJUNGAN.stairTop)) < 1e-6);
    assert.equal(st.slopeX, 1);
  }
  assert.ok((ctx.WORLD_ANCHORS._dynObsCaps?.length || 0) >= 5 * 8, 'expected planters, blade sign, and N/S railings as obstacle capsules');
  assert.ok((ctx.WORLD_ANCHORS._dynObsCircles?.length || 0) >= 2 * 6, 'expected blade sign legs as obstacle circles');
  const seats = ctx.WORLD_ANCHORS.seats || [];
  assert.equal(seats.length, 36, 'expected 36 Anjungan amphi seats');
  assert.ok(seats.every(s => s.elevated === false && Number.isFinite(s.floorY)), 'all 36 amphi seats must be walkable (elevated: false)');
  // Invalid surf / thin box rejected cleanly
  assert.equal(registerWalkSurface(ctx, { x0: 5, x1: 2, z0: 0, z1: 2, y: 1 }), null);
  assert.equal(registerWorldObstacleBox(ctx, 0, 0, 0.05, 2, 0, 1, OBS_PROP), false);
});

test('(w) & (x) Spatial unification, rendered NavField, honest audit & E2E fault gate', () => {
  const navW = stripJsComments(read('src/sim/nav-world-tiles.js'));
  const hSim = stripJsComments(read('src/sim/pedestrian/index.js'));
  for (const pat of [/SURF_FORBIDDEN_BUSWAY/, /_computeClearanceSdf/, /monasFenceSet/, /GAMBIR_BORDER_PORTALS/]) {
    assert.match(navW, pat, `nav-world-tiles.js missing ${pat}`);
  }
  for (const pat of [/buswayIntrusions/, /outsideCertifiedRegion/, /livelockSpins/, /silentTeleports/]) {
    assert.match(hSim, pat, `human-sim.js missing ${pat}`);
  }
  const tk = stripJsComments(read('src/world/landmarks/toolkit.js'));
  assert.match(tk, /registerWalkSurface\(ctx,/);
  assert.match(tk, /registerWorldObstacleBox\(ctx,/);
  const sf = stripJsComments(read('src/world/streetscape/street-furniture.js'));
  assert.match(sf, /ctx\.WORLD_ANCHORS\.streetObstacles = packed;/);
  assert.match(sf, /ctx\.inParkingArea = inParkingArea;/);
  const fl = stripJsComments(read('src/loop/frame-loop.js'));
  assert.match(fl, /loopFaultCount: ctx\.state\._loopFaultCount \|\| 0/);
  const tr = stripJsComments(read('src/sim/traffic.js'));
  assert.match(tr, /bayFreeInLedger/);
  const e2e = stripJsComments(read('scripts/e2e/run.mjs'));
  assert.match(e2e, /\\\[JakSim tick fault\|ReferenceError\|TypeError\|Circuit breaker\|pageerror:/);
  assert.match(e2e, /hasLoopFault = \(res\.loopFaultCount \|\| 0\) > 0/);
  assert.match(e2e, /!hasConsoleFault && !hasLoopFault/);
});
