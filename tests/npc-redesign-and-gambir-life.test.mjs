/**
 * Major NPC Anatomy Redesign, Zero-Float GPU-Parity Bone Sockets, Physics-Grounded Gait,
 * Citizen Brain 2.0 (Utility AI + APILL Yellow-Light Sprint) & Stasiun Gambir Living Hub Suite.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import * as THREE from 'three';

import { initMath } from '../src/core/math.js';
import {
  createHumanGeometry,
  createHumanPropGeometries,
  bakeHumanAnimationTexture,
  computeBatUpperPhase,
  sampleBatSocketWorldInto,
  PED_BAT_VERT_DECL,
  CLIP_IDLE,
  CLIP_WALK,
  CLIP_JOG,
  CLIP_SPRINT,
  CLIP_STRIDE_CYCLE_M,
  UPPER_NONE,
  UPPER_PHONE,
  UPPER_UMBRELLA,
  UPPER_CARRY_TRAY,
  UPPER_LUGGAGE_PULL,
  UPPER_FOOD_DRINK,
  SOCKET_HAND_L,
  SOCKET_HAND_R,
  SOCKET_CHEST_SLING,
  SOCKET_TWO_HAND_FRONT,
} from '../src/sim/human-rig-bat.js';
import {
  PROP_SOCKET_MAP,
  PROP_TRAY,
  PROP_PARCEL,
  PROP_GUITAR,
  PROP_COFFEE,
  PROP_PHONE,
  PROP_SUITCASE,
  ST_CROSS_ROAD,
  ST_WALK_SURFACE,
  ST_IN_VEHICLE,
} from '../src/sim/pedestrian/contracts/states.js';
import { composePropWorldMatrix, composeUmbrellaWorldMatrix } from '../src/sim/pedestrian/rendering/prop-sockets.js';
import { stepPhysicsGait, PRESENTER_WORLD_SCALE } from '../src/sim/pedestrian/locomotion/gait-physics.js';
import {
  assignCitizenPaceAndNeeds,
  stepCitizenNeeds,
  rankIntentUtilities,
  evaluateLocomotionTempo,
} from '../src/sim/pedestrian/cognition/utility-brain.js';
import { createActivityRunner } from '../src/sim/pedestrian/activities/activity-runner.js';
import { createEventParticipationHook } from '../src/sim/pedestrian/activities/event-participation.js';
import { createTransitHandoff } from '../src/sim/pedestrian/mobility/transit-handoff.js';
import { createTripTransactionManager } from '../src/sim/trip-transactions.js';
import { createGambirDropoffZone, GAMBIR_DROPOFF_SPECS } from '../src/sim/traffic/parking/gambir-dropoff-zone.js';
import { assignParkingIntent } from '../src/sim/traffic/parking/parking-intent-router.js';
import { STOP_RIDE_HAIL_BOARD, STOP_NONE } from '../src/sim/vehicle-ledger.js';
import { stripJsComments } from '../scripts/lib/engine-invariants.mjs';

const WORLD_DATA = JSON.parse(zlib.gunzipSync(fs.readFileSync('public/compiled/world.json.gz')));

test('1. Major NPC Anatomy Redesign: sculpted head/torso/hands/shoes fit budgets, 0 flipped, and wristFade eliminates sleeve dislocation', () => {
  const geo = createHumanGeometry();
  const verts = geo.attributes.position.count;
  const tris = geo.index.count / 3;
  assert.ok(verts >= 420 && verts <= 660, `verts=${verts} must fit 420..660`);
  assert.ok(tris >= 600 && tris <= 1100, `tris=${tris} must fit 600..1100`);

  const pos = geo.attributes.position.array;
  let minY = Infinity, maxHeadX = -Infinity;
  for (let i = 0; i < verts; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1];
    if (y < minY) minY = y;
    if (y >= 1.56 && y <= 1.66 && x > maxHeadX) maxHeadX = x;
  }
  assert.ok(Math.abs(minY) < 1e-4, `soles must sit strictly at y=0, got ${minY}`);
  assert.ok(maxHeadX > 0.105, `sculpted head nose/face contour must extend cleanly forward (+X), got ${maxHeadX.toFixed(4)}`);
  assert.ok(PED_BAT_VERT_DECL.includes('float wristFade = smoothstep(0.95, 1.12, p.y);'), 'garment puff must fade out cleanly at wrists');
  geo.dispose();
});

test('2. Exact GPU/CPU _pedHash24 Parity & Zero-Float Bone Sockets across all 13 props + umbrella in IDLE/WALK/JOG/SPRINT', () => {
  const bat = bakeHumanAnimationTexture({ keepFloatCopy: false });
  const props = createHumanPropGeometries();

  // Exact GLSL `_pedHash24(uint s, uint salt)` mirror check (eliminates coffee/phone/suitcase phase drift!)
  for (let s = 1; s <= 120; s++) {
    const s24 = ((s * 2654435761) >>> 0) & 0xFFFFFF;
    let x = (s24 ^ Math.imul(7, 0x9e3779b9)) >>> 0;
    x = (x ^ (x >>> 13)) >>> 0;
    x = Math.imul(x, 0x27d4eb2d) >>> 0;
    x = (x ^ (x >>> 15)) >>> 0;
    const gpuHash = (x & 0xFFFF) / 65536.0;
    const cpuPh = computeBatUpperPhase(0.0, 1.0, UPPER_FOOD_DRINK, s24);
    assert.ok(Math.abs(cpuPh - gpuHash) < 1e-6, `seed ${s24}: CPU upperPhase (${cpuPh}) must match GPU _pedHash24 (${gpuHash})`);
  }

  // Two-handed tray & parcel center symmetrically between L & R palms
  assert.equal(PROP_SOCKET_MAP[PROP_TRAY], SOCKET_TWO_HAND_FRONT);
  assert.equal(PROP_SOCKET_MAP[PROP_PARCEL], SOCKET_TWO_HAND_FRONT);
  assert.equal(PROP_SOCKET_MAP[PROP_GUITAR], SOCKET_CHEST_SLING);

  const pL = new Float32Array(3), pR = new Float32Array(3), pMid = new Float32Array(3);
  sampleBatSocketWorldInto(bat.halfData, SOCKET_HAND_L, CLIP_WALK, 0.3, 0, 0, 0, 0, 1, 1, 1, pL, null, UPPER_CARRY_TRAY, 1.0);
  sampleBatSocketWorldInto(bat.halfData, SOCKET_HAND_R, CLIP_WALK, 0.3, 0, 0, 0, 0, 1, 1, 1, pR, null, UPPER_CARRY_TRAY, 1.0);
  sampleBatSocketWorldInto(bat.halfData, SOCKET_TWO_HAND_FRONT, CLIP_WALK, 0.3, 0, 0, 0, 0, 1, 1, 1, pMid, null, UPPER_CARRY_TRAY, 1.0);
  assert.ok(Math.abs(pMid[0] - (pL[0] + pR[0]) * 0.5) < 1e-4);
  assert.ok(Math.abs(pMid[1] - (pL[1] + pR[1]) * 0.5) < 1e-4);
  assert.ok(Math.abs(pMid[2] - (pL[2] + pR[2]) * 0.5) < 1e-4);

  // turnLean shifts chest/hand socket Z identically to GPU `_pedApplyPosture`
  const pNoLean = new Float32Array(3), pLean = new Float32Array(3);
  sampleBatSocketWorldInto(bat.halfData, SOCKET_CHEST_SLING, CLIP_JOG, 0.25, 0, 0, 0, 0, 1, 1, 1, pNoLean, null, 0, 0, -1, 0, 0.25, 0, 0, 0, 0);
  sampleBatSocketWorldInto(bat.halfData, SOCKET_CHEST_SLING, CLIP_JOG, 0.25, 0, 0, 0, 0, 1, 1, 1, pLean, null, 0, 0, -1, 0, 0.25, 0, 0, 0, 0.20);
  assert.ok(pLean[2] > pNoLean[2] + 0.04, `turnLean=+0.20 must bank chest socket laterally (${pLean[2]} vs ${pNoLean[2]})`);

  // Every prop 1..13 + umbrella composes finite matrices across IDLE/WALK/JOG/SPRINT
  const vP = new THREE.Vector3(), vS = new THREE.Vector3(), q = new THREE.Quaternion(), m = new THREE.Matrix4();
  for (const clip of [CLIP_IDLE, CLIP_WALK, CLIP_JOG, CLIP_SPRINT]) {
    for (let pt = 1; pt <= 13; pt++) {
      const uTrack = pt === PROP_COFFEE ? UPPER_FOOD_DRINK : pt === PROP_PHONE ? UPPER_PHONE : pt === PROP_SUITCASE ? UPPER_LUGGAGE_PULL : (pt === PROP_TRAY || pt === PROP_PARCEL) ? UPPER_CARRY_TRAY : UPPER_NONE;
      composePropWorldMatrix(bat.halfData, pt, clip, 0.35, clip, 0, uTrack, uTrack ? 0.94 : 0, 4.2, 1.0, 12345, 0, 0, 0.08, 10, 0.24, -15, 0.4, 1.05, 1.05, 1.05, 1.0, vP, q, vS, m, 0.12);
      assert.ok(m.elements.every(Number.isFinite), `prop ${pt} clip ${clip} produced non-finite matrix`);
    }
    composeUmbrellaWorldMatrix(bat.halfData, clip, 0.35, clip, 0, UPPER_UMBRELLA, 0.94, 4.2, 1.0, 12345, 0, 0, 0.05, 10, 0.24, -15, 0.4, 1.05, 1.05, 1.05, 1.0, 0, vP, q, vS, m, -0.10);
    assert.ok(m.elements.every(Number.isFinite), `umbrella clip ${clip} produced non-finite matrix`);
  }

  bat.texture.dispose();
  for (const g of Object.values(props)) g.dispose();
});

test('3. Physics-Based Grounded Gait: 0.000 m displacement foot-slip across heights & smooth crossfades + lean/pitch', () => {
  for (const [scaleY, speed, clip] of [
    [0.74, 1.20, CLIP_WALK],
    [1.00, 1.35, CLIP_WALK],
    [1.12, 2.25, CLIP_JOG],
    [1.02, 2.95, CLIP_SPRINT],
  ]) {
    const h = {
      id: 7, scaleY, clipA: clip, clipB: clip, clipBlend: 0,
      animPhase: 0, stride: 0, mv: 0, speed, yawRate: 1.4,
      propType: 0, umb: 0, upperClip: 0, upperWeight: 0, freqJitter: 1.0,
      slopePitch: 0, turnLean: 0,
    };
    const dt = 0.02;
    let totalDist = 0;
    for (let k = 0; k < 400; k++) {
      const ds = speed * dt;
      totalDist += ds;
      stepPhysicsGait(h, dt, { actualDs: ds, stepDy: 0, isSprinting: clip === CLIP_SPRINT, isJogging: clip === CLIP_JOG });
    }
    const cycles = h.stride / (Math.PI * 2);
    const visualTravel = cycles * CLIP_STRIDE_CYCLE_M[clip] * (scaleY * PRESENTER_WORLD_SCALE);
    assert.ok(Math.abs(visualTravel - totalDist) < 0.01, `foot slip detected for scaleY=${scaleY} clip=${clip}: visual=${visualTravel.toFixed(4)} vs actual=${totalDist.toFixed(4)}`);
    assert.ok(Math.abs(h.turnLean) > 0.05, 'turning must induce centripetal lateral lean');
    if (clip === CLIP_SPRINT) assert.ok(h.slopePitch > 0.03, 'sprinting must induce forward momentum pitch');
  }

  // Smooth IDLE -> WALK crossfade (never 1-frame snap!)
  const hBlend = { id: 9, scaleY: 1.0, clipA: CLIP_IDLE, clipB: CLIP_IDLE, clipBlend: 0, animPhase: 0, stride: 0, mv: 0, speed: 1.3, yawRate: 0, propType: 0, umb: 0, upperClip: 0, upperWeight: 0, freqJitter: 1.0 };
  stepPhysicsGait(hBlend, 0.05, { actualDs: 1.3 * 0.05, stepDy: 0 });
  assert.equal(hBlend.clipA, CLIP_IDLE);
  assert.equal(hBlend.clipB, CLIP_WALK);
  assert.ok(hBlend.clipBlend > 0.05 && hBlend.clipBlend < 0.95, `expected mid-crossfade blend, got ${hBlend.clipBlend}`);
});

test('4. Citizen Brain 2.0: Tempo Spread, Utility AI Needs & APILL Flashing-Yellow Sprint / Red-Light Obedience', () => {
  const speedsByTrait = { stroller: [], normal: [], brisk: [], hurried: [] };
  for (let i = 0; i < 240; i++) {
    const role = i % 10 === 0 ? 'jogger' : i % 10 === 1 ? 'elder' : i % 10 === 2 ? 'traveler' : 'office';
    const h = assignCitizenPaceAndNeeds({ id: i, seed: ((i + 1) * 2654435761) >>> 0 }, role, ((i + 1) * 2654435761) >>> 0);
    speedsByTrait[h.paceTrait].push(h.baseSpd);
  }
  const avg = (arr) => arr.reduce((a, b) => a + b, 0) / Math.max(1, arr.length);
  assert.ok(speedsByTrait.stroller.length > 10 && speedsByTrait.hurried.length > 10, 'must generate full tempo spread');
  assert.ok(avg(speedsByTrait.stroller) < avg(speedsByTrait.normal), 'stroller < normal');
  assert.ok(avg(speedsByTrait.normal) < avg(speedsByTrait.brisk), 'normal < brisk');
  assert.ok(avg(speedsByTrait.brisk) < avg(speedsByTrait.hurried), 'brisk < hurried');

  // Rain shelter wins utility during downpour without umbrella
  const hRain = assignCitizenPaceAndNeeds({ id: 5, seed: 99, umb: 0, tripsDone: 1 }, 'office', 99);
  const rainRank = rankIntentUtilities(hRain, 13.0, 0.75, 250, true, true, true, true);
  assert.equal(rainRank[0].key, 'rain_shelter', 'heavy rain without umbrella must prioritize rain shelter');

  // Hungry midday citizen prioritizes dining
  const hHungry = assignCitizenPaceAndNeeds({ id: 6, seed: 101, umb: 0, tripsDone: 1 }, 'office', 101);
  hHungry.hunger = 0.95; hHungry.fatigue = 0.10;
  const lunchRank = rankIntentUtilities(hHungry, 12.2, 0.0, 500, false, false, false, true);
  assert.equal(lunchRank[0].key, 'dining', 'hungry midday citizen must prioritize dining');

  // APILL Red-light obedience & Flashing-Yellow mid-crosswalk sprint
  let curSig = 'r', curRem = 0;
  const mockCtx = {
    junctionController: {
      queryPedestrianSignalAt: (_x, _z, _r, out) => {
        out.found = true; out.signal = curSig; out.remainingSec = curRem; out.isAmber = curSig === 'y'; out.junctionId = 1; out.armIdx = 0;
        return out;
      },
      recordPedestrianDemand: () => {},
    },
  };
  const act = createActivityRunner({ ctx: mockCtx, navWorld: {}, citizenLedger: null, localCrowdNav: null, spatialHash: null, wCtx: null, stats: {}, rng: () => 0.5 });
  const redGate = act.isCrosswalkSafeToEnter(10, 10, 1, 0);
  assert.equal(redGate.allow, false);
  assert.equal(redGate.hasSignal, true);
  assert.equal(redGate.signal, 'r');

  curSig = 'y'; curRem = 2.0;
  assert.equal(act.isCrosswalkSafeToEnter(10, 10, 1, 0).allow, false, 'must hold at curb on late flashing yellow');
  assert.equal(act.queryMidCrosswalkUrgency(10, 10).urgent, true, 'mid-crosswalk on flashing yellow must trigger urgency');

  const tempoOut = {};
  const hCross = { st: ST_CROSS_ROAD, baseSpd: 1.2, role: 'office', paceTrait: 'normal', urgency: 0.4, umb: 0, yaw: 0 };
  evaluateLocomotionTempo(hCross, { crosswalkUrgent: true }, tempoOut);
  assert.equal(tempoOut.hasteMode, 'yellow_sprint');
  assert.ok(tempoOut.wantSpd >= 2.65, `yellow-light sprint speed must be >= 2.65 m/s, got ${tempoOut.wantSpd}`);
});

test('5. Paket B: Stasiun Gambir KAI Rail Arrival Waves, Canopy Drop-Off Zone & Compound-Aisle Parking Fast-Path', () => {
  const stats = { transitBoardings: 0, transitAlightings: 0, railArrivalWaves: 0, dropoffArrivals: 0, parkingArrivals: 0 };
  const mockNav = {
    railPortals: [{ name: 'Stasiun Gambir', verified: true, svc: 'kai', x: 350, z: -775, platX: 360, platZ: -775 }],
    isInCertifiedRegion: () => true,
    sample: (_x, _z, _y, out) => { out.walkable = true; out.isBusway = false; out.isRoad = false; out.surf = 5; out.y = 0.24; },
    findNearestWalkable: (x, z, _r, _c, out) => { out.found = true; out.x = x; out.z = z; out.y = 0.24; return out; },
  };
  const train = { id: 17, doorOpen: 0.85, service: 'kai', stopInfo: { x: 360, z: -775 }, doorSpots: [] };
  const tx = createTripTransactionManager();
  const ctxRail = { TRAINS: [train], tripTransactions: tx };
  const mob = createTransitHandoff({ ctx: ctxRail, navWorld: mockNav, citizenLedger: null, spatialHash: null, stats, rng: () => 0.35 });
  const PEDS = Array.from({ length: 12 }, (_, i) => ({
    id: i, active: true, st: ST_IN_VEHICLE, goalType: 'rail_station', role: 'traveler',
    x: 0, y: 0, z: 0, prevX: 0, prevY: 0, prevZ: 0, urgency: 0.3,
  }));
  tx.beginRailFrame(ctxRail.TRAINS);
  mob.prepareArrivals(PEDS);
  assert.equal(stats.transitAlightings, 0);
  train.doorSpots.push([360, 10.15, -775, -1, 0]);
  for (const h of PEDS.slice(1)) {
    h.goalObj = mockNav.railPortals[0];
    mob.beginRailWait(h, h.goalObj);
    assert.equal(mob.tryBoardWaitingTransit(h), false, 'remote traveler cannot use a nearby train');
    h.x = h.goalObj.x; h.z = h.goalObj.z;
    assert.ok(mob.tryBoardWaitingTransit(h));
    assert.ok(tx.shouldHoldTrainDwell(17));
    mob.finishBoarding(h);
    assert.equal(tx.passengerOwners.get(h.id).vehicleId, 17);
    assert.equal(mob.completeVehicleOrRegionalTrip(h), false);
  }
  mob.prepareArrivals(PEDS);
  assert.equal(tx.shouldHoldTrainDwell(17), false, 'no exit in boarding cycle');
  train.doorOpen = 0;
  tx.beginRailFrame(ctxRail.TRAINS);
  const rider = PEDS[11];
  Object.assign(train, { _headX: 365, _headY: 7, _headZ: -780 });
  mob.stepRider(rider, 0.05);
  assert.deepEqual([rider.x, rider.y, rider.z], [365, 7, -780]);
  train.doorOpen = 1;
  tx.beginRailFrame(ctxRail.TRAINS);
  mob.prepareArrivals(PEDS);
  mob.prepareArrivals(PEDS);
  assert.equal(stats.railArrivalWaves, 1);
  assert.equal(PEDS[0].st, ST_IN_VEHICLE);
  assert.equal(tx.canBoardTrain(17), false);
  assert.equal(tx.getTrainState(17).alightingPeds.size, 7, 'one bounded wave per door cycle');
  for (const h of PEDS.slice(1, 8)) {
    mob.stepRider(h, 1.8);
    assert.ok(tx.passengerOwners.has(h.id), '2.592 m is still inside clearance');
    mob.stepRider(h, 0.05);
    assert.equal(tx.passengerOwners.has(h.id), false);
    assert.equal(mob.stepRider(h, 0.05), true);
  }
  mob.prepareArrivals(PEDS);
  assert.equal(stats.transitAlightings, 7);
  assert.equal(tx.getConservationAudit().trainPassengers, 4);
  assert.ok(tx.getConservationAudit().conserved);
  ctxRail.disasterMobility = { resolveTransitHazard(h, t) {
    assert.equal(t, train);
    h.x = t._headX + 1.9;
    return { action: 'egress' };
  } };
  train._wreck = {};
  mob.stepRider(rider, 0.05);
  assert.equal(rider.prevX, 366.9);
  assert.equal(tx.passengerOwners.has(rider.id), false);
  assert.equal(tx.getConservationAudit().trainPassengers, 3);
  assert.equal(tx.shouldHoldTrainDwell(17), false);
  tx.beginRailFrame([]);
  assert.equal(tx.getConservationAudit().trainPassengers, 0);
  assert.ok(mob.stepRider(PEDS[8], 0.05));
  assert.equal(stats.transitAlightings, 7, 'missing vehicle is not a successful trip');

  // 5b) Gambir Canopy Drop-Off Zone binds real OSM w557219812 & w201183557, dwells with causal STOP_RIDE_HAIL_BOARD, emits dropoff arrival
  const q = WORLD_DATA[0].q;
  const ctx = { Qd: q };
  initMath(ctx);
  const edges = [];
  for (const r of WORLD_DATA) {
    if (r.k !== 'r' || !r.p) continue;
    if (r.id !== 'w557219812' && r.id !== 'w201183557') continue;
    const pts = [];
    for (let i = 0; i < r.p.length; i += 2) pts.push([r.p[i] * q, r.p[i + 1] * q]);
    edges.push({ i: edges.length, r, pl: new ctx.PL(pts), yat: () => 0.24, bus: false, isToll: false });
  }
  const dz = createGambirDropoffZone();
  const bindSt = dz.bindEdges(edges);
  assert.equal(bindSt.zonesBound, GAMBIR_DROPOFF_SPECS.length, 'must bind both Gambir East & West canopy drop-off driveways');

  const zone0 = dz.zones[0];
  const e0 = edges.find((e) => e.i === zone0.edgeId);
  const pushed = [];
  const mockSp = { pushArrival: (rec) => pushed.push(rec), bayVacatedCount: 10, hasVacantBayOnEdge: () => true, findFreeBayAhead: () => ({ _bayIdx: 4, curbX: 350, curbZ: -775 }) };
  const taxi = { uid: 77, type: 'car', sub: 'taxi', s: zone0.stopS - 0.5, v: 4.0, yaw: 0, stopReason: STOP_NONE };
  assert.equal(dz.stepVehicleDropoff(taxi, e0, 0.1, 10.0, mockSp), true, 'taxi must engage Gambir canopy drop-off');
  assert.equal(taxi.stopReason, STOP_RIDE_HAIL_BOARD, 'drop-off dwell must record causal STOP_RIDE_HAIL_BOARD (zero phantom stop!)');
  for (let t = 0; t < 120; t++) dz.stepVehicleDropoff(taxi, e0, 0.1, 10.1 + t * 0.1, mockSp);
  assert.equal(pushed.length, 1, 'drop-off dwell must emit exactly 1 causal passenger drop-off event');
  assert.equal(pushed[0].isDropoff, true);
  assert.equal(dz.getStats().completed, 1);
  assert.equal(taxi.stopReason, STOP_NONE, 'taxi must clear stopReason on departure');

  // 5c) Compound-aisle parking fast-path assigns _wantPark immediately for vehicles already on Gambir service aisle
  const aisleCar = { uid: 99, type: 'car', s: 5, v: 6, _wantPark: false };
  const assigned = assignParkingIntent(aisleCar, { i: 5, r: { c: 'service' }, midX: 350, midZ: -775 }, 20, 1, mockSp, { isCompoundServiceEdge: () => true }, null, 11);
  assert.equal(assigned, true);
  assert.equal(aisleCar._wantPark, true);

  // 5d) mogok_push completion transitions road helpers smoothly to `return_to_curb` (never marooned on SURF_CARRIAGEWAY!)
  let clearedCb = null;
  const mockEvDir = {
    activeEvents: [{ id: 1, state: 'ACTIVE', x: 300, z: -760, data: { tx: 1, tz: 0 } }],
    onEventCleared: (cb) => { clearedCb = cb; },
    getActiveEventAffordances: (_x, _z, _r, out) => { out.length = 0; out.push({ eventId: 1, kind: 'help_push_car', onClaim: () => true }); },
  };
  const mockRoadNav = {
    sample: (x, _z, _y, out) => { out.walkable = x >= 306; out.isRoad = x < 306; out.isBusway = false; out.y = 0.24; },
    findNearestWalkable: (_x, z, _r, _c, out) => { out.found = true; out.x = 307; out.z = z; out.y = 0.24; return out; },
  };
  const eh = createEventParticipationHook({ ctx: { worldEvents: mockEvDir }, navWorld: mockRoadNav });
  const helper = { id: 55, st: ST_WALK_SURFACE, x: 302, y: 0.24, z: -760, vx: 0, vz: 0, speed: 0, yaw: 0 };
  assert.equal(eh.evaluatePedEventStep(helper, 0.1), true);
  assert.equal(helper._eventTask, 'help_push_car');
  mockEvDir.activeEvents[0].state = 'CLEARED';
  clearedCb({ id: 1 });
  assert.equal(helper._eventTask, 'return_to_curb', 'cleared mogok_push must transition road helper to return_to_curb');
  for (let k = 0; k < 40 && helper._eventTask === 'return_to_curb'; k++) eh.evaluatePedEventStep(helper, 0.1);
  assert.equal(helper._eventTask, null, 'helper must reach walkable sidewalk cleanly');
  assert.ok(helper.x >= 306.5, `helper must step back onto sidewalk (x=${helper.x})`);
});

test('6. Hard File-Size & Determinism Budgets (traffic.js <= 8250, pedestrian/*.js <= 460, zero Math.random)', () => {
  const trLines = fs.readFileSync('src/sim/traffic.js', 'utf8').split('\n').length;
  assert.ok(trLines <= 8250, `src/sim/traffic.js is ${trLines} lines (budget <= 8250)`);

  const checkedFiles = [
    'src/sim/human-rig-bat.js',
    'src/sim/junction-control.js',
    'src/sim/pedestrian/index.js',
    'src/sim/pedestrian/cognition/utility-brain.js',
    'src/sim/pedestrian/cognition/intent-planner.js',
    'src/sim/pedestrian/locomotion/gait-physics.js',
    'src/sim/pedestrian/locomotion/motion-commit.js',
    'src/sim/pedestrian/activities/activity-runner.js',
    'src/sim/pedestrian/mobility/transit-handoff.js',
    'src/sim/pedestrian/rendering/prop-sockets.js',
    'src/sim/pedestrian/rendering/presenter.js',
    'src/sim/traffic/parking/gambir-dropoff-zone.js',
    'src/sim/traffic/parking/parking-intent-router.js',
    'src/sim/traffic/parking/surface-parking-manager.js',
  ];
  for (const fp of checkedFiles) {
    const src = fs.readFileSync(fp, 'utf8');
    assert.doesNotMatch(stripJsComments(src), /\bMath\.random\s*\(/, `Math.random() forbidden in ${fp}`);
    if (fp.startsWith('src/sim/pedestrian/')) {
      const lines = src.split('\n').length;
      assert.ok(lines <= 460, `${fp} is ${lines} lines (budget <= 460)`);
    }
  }
});
