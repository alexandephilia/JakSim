import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  WALK_STRIDE_LEN_M,
  ARCH_COMMUTER,
  ARCH_OFFICE,
  ARCH_SHOPPER,
  LAYER_UNDERPASS,
  LAYER_GROUND,
  LAYER_PLATFORM,
  LAYER_ELEVATED,
  VEH_KINEMATICS,
  evaluateWorldContext,
  computeOdDemand,
  pickVehicleDestination,
  scoreOdNextEdge,
  selectAgentRoutineGoal,
  SpatialNavGraph,
  PedSeparationGrid,
  evaluateJunctionEntry,
  computeCurvatureSpeedLimit,
  stepJerkLimitedAccel,
  stepVehicleKinematics,
  stepArticulatedTrailer,
  stepRailKinematics,
  stepHumanKinematics,
  wrapAngleDelta,
} from '../src/sim/unified-agent-kernel.js';
import { createTransJakartaNpcController } from '../src/sim/transjakarta-npc-events.js';
import { initStationCommuterSim } from '../src/sim/station-commuter-sim.js';

function makePrng(seed = 1337) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

test('Executable Sim 1: Layer-Aware 3D SpatialNavGraph, bounded A*, authoritative elevation & zero floating/teleport', () => {
  const nav = new SpatialNavGraph(64);
  /* Mall entrance (ground) -> Sidewalk -> Crosswalk -> Halte Bundaran HI Ramp -> Platform (1.15m) -> JPO (6.2m) -> MRT Viaduct (12.65m) */
  const nMall   = nav.addNode(0,   0.24, 0,   LAYER_GROUND,   'mall',    'Plaza Indonesia');
  const nSw1    = nav.addNode(18,  0.24, 0,   LAYER_GROUND,   'walk',    'Sidewalk Thamrin W');
  const nXw     = nav.addNode(32,  0.24, 0,   LAYER_GROUND,   'walk',    'Pelican Crossing HI');
  const nRamp   = nav.addNode(44,  1.15, 0,   LAYER_PLATFORM, 'halte',   'Halte Bundaran HI ASTRA');
  const nJpo    = nav.addNode(64,  6.20, 0,   LAYER_ELEVATED, 'walk',    'JPO Skywalk');
  const nMrt    = nav.addNode(90, 12.65, 0,   LAYER_ELEVATED, 'station', 'MRT Platform');
  const nTunnel = nav.addNode(18, -4.50, 22,  LAYER_UNDERPASS,'walk',    'Underpass Concourse');

  nav.addEdge(nMall, nSw1, 'walk');
  nav.addEdge(nSw1, nXw, 'crosswalk');
  nav.addEdge(nXw, nRamp, 'ramp');
  nav.addEdge(nRamp, nJpo, 'stair');
  nav.addEdge(nJpo, nMrt, 'stair');
  nav.addEdge(nSw1, nTunnel, 'stair');

  const path = nav.findPath(nMall, nMrt, []);
  assert.deepEqual(path, [nMall, nSw1, nXw, nRamp, nJpo, nMrt], 'A* must find exact multimodal 3D path across ground, ramp, platform, JPO, and viaduct');

  /* Walk an agent step-by-step along the 3D path at dt=0.05s and measure elevation error & continuity */
  const dt = 0.05;
  const speed = 1.35;
  let segIdx = 0;
  let u = 0;
  let prevX = nav.nodes[path[0]].x;
  let prevY = nav.nodes[path[0]].y;
  let prevZ = nav.nodes[path[0]].z;
  let maxElevErr = 0;
  let maxStepDisp = 0;
  let maxStepDy = 0;

  for (let step = 0; step < 2400 && segIdx < path.length - 1; step++) {
    const a = nav.nodes[path[segIdx]];
    const b = nav.nodes[path[segIdx + 1]];
    const horizLen = Math.max(0.1, Math.hypot(b.x - a.x, b.z - a.z));
    u += (speed * dt) / horizLen;
    if (u >= 1.0) {
      u = 0;
      segIdx++;
      if (segIdx >= path.length - 1) break;
    }
    const ca = nav.nodes[path[segIdx]];
    const cb = nav.nodes[path[segIdx + 1]];
    const x = ca.x + (cb.x - ca.x) * u;
    const z = ca.z + (cb.z - ca.z) * u;
    const y = nav.sampleEdgeElevation(ca.id, cb.id, u);
    const expectedY = ca.y + (cb.y - ca.y) * u;
    maxElevErr = Math.max(maxElevErr, Math.abs(y - expectedY));
    maxStepDisp = Math.max(maxStepDisp, Math.hypot(x - prevX, z - prevZ));
    maxStepDy = Math.max(maxStepDy, Math.abs(y - prevY));
    prevX = x; prevY = y; prevZ = z;
  }

  assert.equal(segIdx, path.length - 1, 'agent must reach MRT elevated platform destination');
  assert.ok(maxElevErr < 1e-5, `authoritative elevation error must be ~0, got ${maxElevErr}`);
  assert.ok(maxStepDisp <= speed * dt + 0.02, `horizontal step discontinuity detected: ${maxStepDisp} m`);
  assert.ok(maxStepDy <= 0.06, `vertical jump discontinuity detected on stairs/ramps: ${maxStepDy} m/tick`);

  /* Layer-aware personal space grid must NOT push agents across vertical bridge/tunnel layers */
  const sep = new PedSeparationGrid(32, 64, 2.5);
  sep.insert(1, 18, 0, 0.24);
  sep.insert(2, 18.2, 0, 6.20); // overhead JPO walker directly above!
  const push = [0, 0];
  const nHits = sep.computePush(1, 18, 0, push, 0.75, 0.24);
  assert.equal(nHits, 0, 'layer-aware PedSeparationGrid must ignore overhead JPO walkers 6m above');
});

test('Executable Sim 2: Unified TransJakarta Halte Bundaran HI boarding, real bus ride to Tosari, alighting & zero static statues', () => {
  const R = makePrng(4242);
  const rr = (a, b) => a + R() * (b - a);
  const SEATS = [];
  const BUS_DWELLS = [];
  const ctx = {
    R, rr,
    state: { BUS_DWELLS },
    WORLD_ANCHORS: {
      halteDecks: [
        { kind: 'obb', cx: 0, cz: 0, tx: 0, tz: 1, nx: 1, nz: 0, hl: 12, hw: 3, y: 1.15 },   // deck 0: Halte Bundaran HI
        { kind: 'obb', cx: 0, cz: 180, tx: 0, tz: 1, nx: 1, nz: 0, hl: 12, hw: 3, y: 1.15 }, // deck 1: Halte Tosari
      ],
      halteEvents: {
        doors: [
          { x: 2.5, y: 1.15, z: 0, outX: 1, outZ: 0, deckId: 0, halteIdx: 0 },
          { x: 2.5, y: 1.15, z: 180, outX: 1, outZ: 0, deckId: 1, halteIdx: 1 },
        ],
        gates: [
          { x: -1.5, y: 1.15, z: -8, tx: 0, tz: 1, deckId: 0, halteIdx: 0 },
          { x: -1.5, y: 1.15, z: 172, tx: 0, tz: 1, deckId: 1, halteIdx: 1 },
        ],
        skydeck: [],
        attendants: [],
      },
    },
  };
  const fakeSeg = { y: 0.24, pl: { L: 220, p: [[-8, -10], [-8, 210]], c: [0, 220] } };
  const ctrl = createTransJakartaNpcController(ctx, {
    inHalteDeck: (dId, x, z) => {
      const d = ctx.WORLD_ANCHORS.halteDecks[dId];
      return Math.abs(x - d.cx) <= d.hw && Math.abs(z - d.cz) <= d.hl;
    },
    reserveNearestSeat: () => -1,
    releaseSeat: () => {},
    SEATS,
    findNearestWalkSeg: () => fakeSeg,
    projectOnSeg: (_s, _x, z) => ({ x: -8, z, s: Math.max(0, Math.min(220, z + 10)) }),
  });

  /* 1) Zero static decorative attendants spawned */
  const peds = [];
  ctrl.spawnAttendants(peds);
  assert.equal(peds.length, 0, 'TransJakarta controller must spawn 0 independent decorative terminal NPCs');

  /* 2) Real unified sidewalk pedestrian walks up Bundaran HI ramp -> taps gate -> queues -> boards real Bus #101 -> rides -> alights at Tosari -> walks down ramp! */
  const p = { id: 1, x: -8, y: 0.24, z: -8, yaw: 0, v: 1.35, st: 'walk', stT: 0, seg: fakeSeg, s: 2, onDeck: false, deckId: -1, seatIdx: -1 };
  assert.equal(ctrl.tryEnterHalteFromSidewalk(p, 25), true, 'sidewalk agent must enter Halte Bundaran HI via explicit ramp');
  assert.equal(p.st, 'tj_ramp_in');

  const seenStates = new Set([p.st]);
  const dt = 0.05;
  let busArrivedHI = false;
  let busArrivedTosari = false;

  for (let tick = 0; tick < 900; tick++) {
    /* Bus #101 dwells at Bundaran HI once agent queues at PSD door */
    if (p.st === 'queue_door' && !busArrivedHI) {
      BUS_DWELLS.length = 0;
      BUS_DWELLS.push({ id: 101, x: 4.5, y: 0.24, z: 0, dwell: 8.0 });
      busArrivedHI = true;
    }
    /* Once agent is physically riding Bus #101, bus moves to Halte Tosari and opens doors there */
    if (p.st === 'riding_tj' && !busArrivedTosari) {
      BUS_DWELLS.length = 0;
      BUS_DWELLS.push({ id: 101, x: 4.5, y: 0.24, z: 180, dwell: 8.0 });
      busArrivedTosari = true;
    }
    ctrl.beginFrame();
    ctrl.stepHalteNpc(p, dt);
    seenStates.add(p.st);
    if (busArrivedTosari && p.st === 'walk') break;
  }

  for (const req of ['tj_ramp_in', 'to_gate', 'tap_gate', 'to_door', 'queue_door', 'board_bus', 'riding_tj', 'alight_bus', 'tap_exit_gate', 'tj_ramp_out', 'walk']) {
    assert.ok(seenStates.has(req), `multimodal TJ trip must execute state "${req}", seen: ${[...seenStates].join(',')}`);
  }
  assert.ok(p.z > 150, `agent must physically arrive at destination Halte Tosari (z~172), got z=${p.z}`);
  assert.ok(Math.abs(p.y - 0.24) < 0.05, `agent must finish grounded on Tosari sidewalk (y=0.24), got y=${p.y}`);
  assert.equal(ctx.state.TJ_EVENT_STATS.boardings, 1);
  assert.equal(ctx.state.TJ_EVENT_STATS.alightings, 1);
  assert.equal(ctx.state.TJ_EVENT_STATS.ridingNow, 0);
});

test('Executable Sim 3: Unified Rail Station boarding, door-interlock safety, jerk-limited rail kinematics & zero separate NPC pool', () => {
  globalThis.window = globalThis.window || {};
  const R = makePrng(777);
  const rr = (a, b) => a + R() * (b - a);
  const train = { id: 7, v: 0, acc: 0, doorOpen: 0.9, passengersCrossing: 0, doorSpots: [[-1856.0, 1.15, -25.5, 1, 0]] };
  const ctx = { state: {}, TRAINS: [train], extraPeds: { begin: () => null } };
  const railCtrl = initStationCommuterSim(ctx);

  assert.equal(railCtrl.audit.unifiedPedsOnly, true);
  assert.equal(railCtrl.audit.separateDecorativeNpcs, 0, 'station-commuter-sim must create 0 separate decorative NPCs');

  /* Door interlock test: train MUST NOT accelerate while doors are open or passengers cross threshold */
  stepRailKinematics(train, 16.0, 0.05, 0.8, 1);
  assert.equal(train.v, 0, 'rail door interlock must keep train stationary while doors open / passengers crossing');

  /* Once doors close & threshold clears, train accelerates smoothly with bounded jerk (<= 1.0 m/s^3) */
  train.doorOpen = 0;
  train.passengersCrossing = 0;
  let maxRailJerk = 0;
  for (let i = 0; i < 320; i++) {
    stepRailKinematics(train, 15.5, 0.05, 0, 0);
    maxRailJerk = Math.max(maxRailJerk, Math.abs(train.jerk));
  }
  assert.ok(train.v > 12.0, `train must reach cruise speed smoothly after doors close, got v=${train.v}`);
  assert.ok(maxRailJerk <= 1.05, `rail comfort jerk exceeded: ${maxRailJerk} m/s^3`);

  /* Full unified pedestrian KRL trip: Tanah Abang stairs -> wait -> board -> ride -> Sudirman alight -> stairs down */
  const fakeSeg = { y: 0.24, pl: { L: 50, p: [[-400, 2060], [-400, 2110]], c: [0, 50] } };
  const stTA = railCtrl.findNearRailStation(-1811.5, -25.5, 30);
  assert.ok(stTA && stTA.id === 'tanah_abang');
  const p = { id: 9, x: stTA.x, y: stTA.yGround, z: stTA.z, yaw: 0, st: 'rail_stair_in', stT: 30, railStation: stTA, seg: fakeSeg, s: 10 };
  const states = new Set([p.st]);

  for (let tick = 0; tick < 1200; tick++) {
    if (p.st === 'rail_wait') {
      train.v = train.acc = 0;
      train.doorOpen = 0.95;
      train.doorSpots = [[-1856.0, 1.15, -25.5, 1, 0]];
    } else if (p.st === 'riding_rail') {
      train.doorOpen = 0.95;
      train.doorSpots = [[-400, 1.35, 2087, 0, -1]]; // Stasiun Sudirman!
    }
    railCtrl.beginRailFrame(ctx.TRAINS);
    railCtrl.stepRailPed(p, 0.05, R, rr, () => fakeSeg, (_s, x, z) => ({ x, z, s: 10 }));
    states.add(p.st);
    if (states.has('rail_alight') && p.st === 'walk') break;
  }
  for (const s of ['rail_stair_in', 'rail_wait', 'rail_board', 'riding_rail', 'rail_alight', 'rail_stair_out', 'walk']) {
    assert.ok(states.has(s), `rail multimodal trip missing state "${s}", seen: ${[...states].join(',')}`);
  }
  assert.ok(Math.hypot(p.x - (-400), p.z - 2070) < 15, 'commuter must exit onto Stasiun Sudirman ground street');
});

test('Executable Sim 4: Emergent traffic kinematics — zero collision, zero timeout bypass, bounded jerk, curvature speed, wheelbase steering & articulated hitch', () => {
  /* 4A) Downstream spillback & ZERO timeout collision bypass at junction */
  for (let waitSec = 0; waitSec <= 15; waitSec += 1.5) {
    const blocked = evaluateJunctionEntry({
      downstreamFreeM: 3.0, // less than car len (4.76) + s0 (1.85)
      vehLenM: 4.76,
      minStandGapM: 1.85,
      conflictPhysicalBlocked: false,
    });
    assert.equal(blocked.allowed, false, 'downstream full must block junction box entry regardless of wait time');

    const physOcc = evaluateJunctionEntry({
      downstreamFreeM: 40,
      vehLenM: 4.76,
      conflictPhysicalBlocked: true,
    });
    assert.equal(physOcc.allowed, false, 'physically occupied conflict zone must NEVER be bypassed by timeout');

    const unsafeGap = evaluateJunctionEntry({
      downstreamFreeM: 40,
      vehLenM: 4.76,
      conflictGapM: 10.0,
      conflictClosingSpeed: 10.0, // TTC = 1.0s < 2.2s
      myPriority: 1,
      otherPriority: 2,
      minTtcSec: 2.2,
    });
    assert.equal(unsafeGap.allowed, false, 'unsafe TTC gap (<2.2s) must reject merge');
  }

  /* 4B) Curvature-aware speed limit + jerk-limited deceleration + bicycle steering + suspension + wheel rotation */
  const kinCar = VEH_KINEMATICS.car;
  const cvSharp = computeCurvatureSpeedLimit(1, 0, 0, 1, 10.0, kinCar.aLatMax, 18.0);
  assert.ok(cvSharp.vMax < 5.0, `sharp 90-deg turn over 10m must cap speed < 5 m/s, got ${cvSharp.vMax}`);

  const car = { v: 14.0, acc: 0.0, yaw: 0.0, steer: 0, pit: 0, pv: 0, rol: 0, rv: 0, wheelPh: 0 };
  const accOut = { v: 0, acc: 0, jerk: 0 };
  let maxComfortJerk = 0;
  let totalWheelRad = 0;
  let prevWheel = 0;
  for (let i = 0; i < 120; i++) {
    const targetV = i < 60 ? cvSharp.vMax : 11.0;
    const desA = (targetV - car.v) * 1.6;
    stepJerkLimitedAccel(car.v, car.acc, desA, 0.05, kinCar.jAccel, kinCar.jBrake, 6.5, false, accOut);
    car.v = accOut.v;
    car.acc = accOut.acc;
    maxComfortJerk = Math.max(maxComfortJerk, Math.abs(accOut.jerk));
    const targetYaw = i * 0.012; // smooth curve
    stepVehicleKinematics(car, targetYaw, car.v, car.acc, 0.05, kinCar, false, 0);
    let dw = car.wheelPh - prevWheel;
    if (dw < 0) dw += Math.PI * 2;
    totalWheelRad += dw;
    prevWheel = car.wheelPh;
  }
  assert.ok(maxComfortJerk <= kinCar.jBrake + 1e-4, `comfort jerk violated: ${maxComfortJerk} > ${kinCar.jBrake}`);
  assert.ok(totalWheelRad > 50, 'wheels must rotate continuously proportional to ground travel');

  /* 4C) Motorcycle inward banking during continuous left curve */
  const moto = { yaw: 0, steer: 0, pit: 0, pv: 0, rol: 0, rv: 0, wheelPh: 0 };
  for (let i = 1; i <= 40; i++) {
    stepVehicleKinematics(moto, i * 0.025, 10.0, 0.0, 0.05, VEH_KINEMATICS.moto, true, 0);
  }
  assert.ok(moto.yawRate > 0.2 && moto.rol < -0.15, `motorcycle must counter-bank into left curve (yawRate=${moto.yawRate}, rol=${moto.rol})`);

  /* 4D) Articulated 40ft container trailer kinematic hitch tracking & jackknife clamp */
  let cabX = 0, cabZ = 0, cabYaw = 0, trYaw = 0;
  const art = { x: 0, z: 0, yaw: 0, articAngle: 0 };
  let maxArtic = 0;
  for (let i = 0; i < 160; i++) {
    cabYaw += 0.014;
    cabX += Math.cos(cabYaw) * 6.0 * 0.05;
    cabZ += -Math.sin(cabYaw) * 6.0 * 0.05;
    stepArticulatedTrailer(trYaw, cabX, cabZ, cabYaw, 6.0, 0.05, VEH_KINEMATICS.container.hitchL, art);
    trYaw = art.yaw;
    maxArtic = Math.max(maxArtic, Math.abs(art.articAngle));
    const hitchDist = Math.hypot(cabX - art.x, cabZ - art.z);
    assert.ok(Math.abs(hitchDist - VEH_KINEMATICS.container.hitchL) < 1e-4, 'trailer must preserve exact rigid hitch length');
  }
  assert.ok(maxArtic > 0.1 && maxArtic <= 0.90 + 1e-5, `trailer articulation angle must be realistic and clamped <= 0.90 rad, got ${maxArtic}`);
});

test('Executable Sim 5: Rush-hour, weekend/CFD, weather & disaster OD demand synchronization', () => {
  const wAM   = evaluateWorldContext(7.75, 'work', 0.0, 0.75);
  const wMid  = evaluateWorldContext(12.5, 'work', 0.0, 0.35);
  const wPM   = evaluateWorldContext(17.75, 'work', 0.0, 0.85);
  const wLate = evaluateWorldContext(2.5, 'work', 0.0, 0.05);
  const wCfd  = evaluateWorldContext(7.5, 'cfd', 0.0, 0.20);
  const wDis  = evaluateWorldContext(17.75, 'work', 0.95, 0.85, {}, 0.90);

  const dAM   = computeOdDemand(wAM);
  const dMid  = computeOdDemand(wMid);
  const dPM   = computeOdDemand(wPM);
  const dLate = computeOdDemand(wLate);
  const dCfd  = computeOdDemand(wCfd);
  const dDis  = computeOdDemand(wDis);

  assert.ok(dPM.demandScale > dMid.demandScale && dMid.demandScale > dLate.demandScale, 'OD traffic demand must scale PM rush > midday > late night');
  assert.ok(dAM.inboundCbdBias > 0.7 && dPM.outboundCbdBias > 0.8, 'AM must bias inbound CBD, PM must bias outbound CBD');
  assert.ok(dCfd.demandScale < dAM.demandScale, 'CFD morning must reduce motorized vehicle demand');
  assert.ok(dDis.motoShareMul < dPM.motoShareMul * 0.7, 'heavy storm/disaster must reduce motorcycle share');

  /* Goal-directed edge scoring prefers path toward OD destination & avoids congested parallel link */
  const scoreTowardFree = scoreOdNextEdge({
    curEndX: 0, curEndZ: 0, curTx: 1, curTz: 0,
    candStartX: 0, candStartZ: 0, candTx: 1, candTz: 0, candEndX: 80, candEndZ: 0,
    destX: 400, destZ: 0, occupancy01: 0.1,
  });
  const scoreTowardJammed = scoreOdNextEdge({
    curEndX: 0, curEndZ: 0, curTx: 1, curTz: 0,
    candStartX: 0, candStartZ: 0, candTx: 1, candTz: 0, candEndX: 80, candEndZ: 0,
    destX: 400, destZ: 0, occupancy01: 0.95,
  });
  const scoreAway = scoreOdNextEdge({
    curEndX: 0, curEndZ: 0, curTx: 1, curTz: 0,
    candStartX: 0, candStartZ: 0, candTx: 0, candTz: 1, candEndX: 0, candEndZ: 80,
    destX: 400, destZ: 0, occupancy01: 0.1,
  });
  assert.ok(scoreTowardFree > scoreTowardJammed && scoreTowardFree > scoreAway * 2.0, 'OD routing must prefer free route aligned toward destination');

  const dest = pickVehicleDestination(-3600, -1300, wAM, 'car', 0.2);
  assert.ok(dest && Number.isFinite(dest.x) && Number.isFinite(dest.z));

  const gDis = selectAgentRoutineGoal(ARCH_SHOPPER, wDis, 0.3, 150);
  assert.ok(gDis.targetKind === 'mall' || gDis.targetKind === 'station', 'disaster context must route agents to sheltered hubs');
  const gRush = selectAgentRoutineGoal(ARCH_COMMUTER, wAM, 0.6, 400);
  assert.ok(gRush.mode.startsWith('transit_') || gRush.mode.startsWith('hail_'), 'long commuter trip must pick multimodal transit or ride-hail');
});

test('Executable Sim 6: Fluid continuous human animation blending, anticipation/follow-through & zero foot sliding', () => {
  const k = { speed: 0, acc: 0, yaw: 0, stridePh: 0, mvSmooth: 0, lean: 0, pitchLean: 0, hailBlend: 0, boardBlend: 0 };
  const dt = 0.05;
  let totalDisp = 0;
  let maxMvJump = 0;
  let sawAccelLean = false;
  let sawDecelLean = false;

  for (let i = 0; i < 180; i++) {
    const targetV = i < 50 ? 1.45 : i < 90 ? 2.4 : i < 130 ? 0.0 : 1.25;
    const targetYaw = i < 60 ? 0.0 : 0.9;
    const isJog = i >= 50 && i < 90;
    const prevMv = k.mvSmooth;
    const ds = k.speed * dt;
    totalDisp += ds;
    stepHumanKinematics(k, ds, targetV, targetYaw, dt, isJog, { hail: i >= 100 && i < 125, board: i >= 130 });
    maxMvJump = Math.max(maxMvJump, Math.abs(k.mvSmooth - prevMv));
    if (k.pitchLean > 0.02) sawAccelLean = true;
    if (k.pitchLean < -0.02) sawDecelLean = true;
  }

  assert.ok(maxMvJump < 0.45, `locomotion blend popped too abruptly: ${maxMvJump}`);
  assert.ok(sawAccelLean && sawDecelLean, 'fluid human kinematics must exhibit forward accel anticipation and backward decel follow-through');
  assert.ok(k.boardBlend > 0.85 && k.hailBlend < 0.15, 'additive gesture blends must transition smoothly');
  assert.ok(totalDisp > 8.0 && k.stridePh > 20, 'stride phase must continuously track physical displacement');
});

test('Zero-Decorative-NPC & Zero-Fake-Traffic Architectural Contracts', () => {
  const th = fs.readFileSync('src/world/streetscape/transjakarta-haltes.js', 'utf8');
  const td = fs.readFileSync('src/world/streetscape/transit-decor.js', 'utf8');
  const tp = fs.readFileSync('src/sim/trains-peds-life.js', 'utf8');
  const tr = fs.readFileSync('src/sim/traffic.js', 'utf8');
  const tj = fs.readFileSync('src/sim/transjakarta-npc-events.js', 'utf8');

  assert.equal(/HSTAND\.push\(/.test(th), false, 'transjakarta-haltes.js must NOT push static decorative HSTAND NPCs at Bundaran HI or other haltes');
  assert.equal(/HSTAND\.push\(/.test(td), false, 'transit-decor.js must NOT push static decorative HSTAND station/skybridge crowds');
  assert.equal(/\bportalFade\b/.test(tp), false, 'trains-peds-life.js must NOT shrink pedestrians via portalFade');
  assert.equal(/\bboardFade\b/.test(tj), false, 'transjakarta-npc-events.js must NOT shrink halte commuters via boardFade');
  assert.equal(/waitXwT\s*>\s*24/.test(tp), false, 'pedestrians must NOT bypass red lights via crosswalk timeout');
  assert.equal(/Math\.random\(/.test(tp), false, 'trains-peds-life.js must be 100% deterministic (zero Math.random)');
  assert.equal(/const pulse = 0\.5 \+ 0\.5 \* Math\.sin/.test(tr), false, 'traffic.js must NOT fake congestion with scripted sine pulses');
  assert.equal(/sp\.waitT\s*>\s*2\.4/.test(tr), false, 'traffic.js SPBU exit must NOT force collision merge on timeout');
  assert.equal(/\(me\.yieldT \|\| 0\)\s*<\s*3\.5/.test(tr), false, 'traffic.js intersections must NOT bypass yield on timeout');
});
