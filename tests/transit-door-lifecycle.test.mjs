import test from 'node:test';
import assert from 'node:assert/strict';
import { createTripTransactionManager, MAX_BUS_CAPACITY, MAX_TRAIN_CAPACITY,
  stepVerticalPathHeadway } from '../src/sim/trip-transactions.js';
import { createWorldContext } from '../src/sim/world-context.js';
import { createTransitHandoff } from '../src/sim/pedestrian/mobility/transit-handoff.js';
import { ST_IN_VEHICLE, ST_WALK_SURFACE } from '../src/sim/pedestrian/contracts/states.js';

for (const mode of ['Bus', 'Rail']) {
  test(`${mode}: demotion releases both door phases without losing other riders`, () => {
    const tx = createTripTransactionManager();
    tx.beginBusFrame([{ id: 1, dwell: 4 }]);
    tx.beginRailFrame([{ id: 1, doorOpen: 1 }]);
    const begin = tx[`begin${mode}Board`], board = tx[`complete${mode}Board`];
    const hold = mode === 'Bus' ? tx.shouldHoldBusDwell : tx.shouldHoldTrainDwell;
    const other = mode === 'Bus' ? tx.beginRailBoard : tx.beginBusBoard;
    assert.ok(begin(1, 7));
    assert.equal(other(1, 7), false);
    assert.ok(hold(1));
    tx.releaseCitizen(7);
    assert.equal(hold(1), false);
    assert.ok(begin(1, 7));
    assert.ok(board(1, 7));
    const original = tx.passengerOwners.get(7);
    assert.ok(board(1, 7));
    assert.equal(tx.passengerOwners.get(7), original);
    assert.ok(tx.getConservationAudit().conserved);
    assert.ok(begin(1, 8));
    assert.ok(board(1, 8));
    tx[`begin${mode}Alight`](1, 7);
    assert.equal(begin(1, 9), false);
    assert.equal(board(1, 9), false);
    tx.releaseCitizen(7);
    assert.equal(hold(1), false);
    assert.ok(other(1, 7));
    assert.equal(tx.getConservationAudit().totalInVehicles, 1);
    assert.ok(tx.passengerOwners.has(8));
  });

  test(`${mode}: a walk-up cannot steal the final reserved seat`, () => {
    const tx = createTripTransactionManager();
    tx.beginBusFrame([{ id: 1, dwell: 4 }]);
    tx.beginRailFrame([{ id: 1, doorOpen: 1 }]);
    const capacity = mode === 'Bus' ? MAX_BUS_CAPACITY : MAX_TRAIN_CAPACITY;
    const board = tx[`complete${mode}Board`];
    assert.ok(tx[`begin${mode}Board`](1, 0));
    for (let i = 1; i < capacity; i++) {
      assert.ok(tx[`begin${mode}Board`](1, i));
      assert.ok(board(1, i));
    }
    assert.equal(tx[`begin${mode}Board`](1, capacity), false);
    assert.equal(board(1, capacity), false);
    assert.ok(board(1, 0));
    assert.equal(tx.getConservationAudit().ownedTotal, capacity);
  });
}

test('stale door records, canceled crossings and swapped manifests cannot produce a valid trip', () => {
  const tx = createTripTransactionManager();
  const veh = { uid: 4, v: 0, dwell: 4, doorOpen: true };
  const record = { id: 4, veh, dwell: 4, doorOpen: true };
  tx.beginBusFrame([record]);
  assert.equal(tx.completeBusBoard(4, 11), false);
  for (const [k,v] of [['v', 2], ['dwell', 0], ['doorOpen', false], ['_wreck', {}], ['uid', 8]]) {
    assert.ok(tx.beginBusBoard(4, 11));
    const previous = veh[k];
    veh[k] = v;
    assert.equal(tx.completeBusBoard(4, 11), false, k);
    assert.equal(tx.shouldHoldBusDwell(4), false);
    veh[k] = previous;
  }
  assert.ok(tx.beginBusBoard(4, 11));
  tx.beginBusFrame([]);
  tx.beginBusFrame([record]);
  assert.equal(tx.completeBusBoard(4, 11), false);
  assert.ok(tx.beginBusBoard(4, 11));
  assert.ok(tx.completeBusBoard(4, 11));
  veh.passengers.delete(11);
  veh.passengers.add(42);
  const audit = tx.getConservationAudit();
  assert.equal(audit.ownedTotal, audit.totalInVehicles);
  assert.equal(audit.conserved, false, 'equal counts must not conceal a different passenger');
});

test('unowned arrivals never take a transit rider and a blocked private exit retries by exact owner', () => {
  let blocked = true;
  const queue = [];
  const ctx = { tripBridge: { drainBayArrivals: () => queue.splice(0) } };
  const stats = { parkingArrivals: 0 };
  const navWorld = { isInCertifiedRegion: () => true, findNearestWalkable: () => ({found:false}),
    sample(x,z,y,out) { out.walkable = !blocked; out.y = 0.24; } };
  const mob = createTransitHandoff({ctx, navWorld, stats, rng: () => 0.5});
  const train = { id: 0, active: true, st: ST_IN_VEHICLE, railTrainId: 5 };
  const driver = { id: 1, citizenId: 12, active: true, st: ST_IN_VEHICLE, goalType: 'driving_private', drivenVehUid: 9 };
  const peds = [train, driver];
  const arrival = { x: 10, z: 35, driver: { pedId: 1, citizenId: 12 }, vehicleId: 9 };
  assert.equal(mob.completeVehicleOrRegionalTrip(driver), false);
  blocked = false;
  queue.push({ x: 10, z: 35, isDisasterEgress: true }, { ...arrival, vehicleId: 8 },
    { ...arrival, driver: {pedId: 1, citizenId: 7} }, { x: 10, z: 35, isDropoff: true });
  assert.equal(mob.consumeBayArrivals(peds, 0), 0);
  blocked = true;
  queue.push(arrival);
  assert.equal(mob.consumeBayArrivals(peds, 1), 0);
  blocked = false;
  assert.equal(mob.consumeBayArrivals(peds, 2), 1);
  assert.equal(driver.st, ST_WALK_SURFACE);
  assert.equal(train.st, ST_IN_VEHICLE);
  assert.equal(stats.parkingArrivals, 1);
  assert.equal(mob.consumeBayArrivals(peds, 3), 0);
});

test('missing train cannot accept a passenger using stale door state', () => {
  const tx = createTripTransactionManager();
  tx.beginRailFrame([{ id: 5, doorOpen: 1 }]);
  assert.ok(tx.beginRailBoard(5, 11));
  tx.beginRailFrame([]);
  assert.equal(tx.shouldHoldTrainDwell(5), false);
  assert.ok(!tx.getTrainState(5).boardingPeds.size);
  assert.equal(tx.canBoardTrain(5), false);
  assert.equal(tx.completeRailBoard(5, 11), false);
  assert.equal(tx.shouldHoldTrainDwell(5), false);
});

test('live train motion, emergency and bounded door holds govern both sides of the crossing', () => {
  const tx = createTripTransactionManager();
  const train = { id: 12, doorOpen: 1, dwell: 10, v: 0 };
  const frame = () => tx.beginRailFrame([train], 0.1);
  frame();
  assert.equal(tx.beginRailAlight(12, 8), null);
  for (const [key, value] of [['v', 2], ['dwell', 0], ['_braking', true], ['_wreck', {}], ['doorOpen', 0]]) {
    assert.ok(tx.beginRailBoard(12, 8));
    const previous = train[key];
    train[key] = value;
    assert.equal(tx.completeRailBoard(12, 8), false, key);
    assert.equal(train.passengersCrossing, 0);
    train[key] = previous;
  }
  assert.ok(tx.beginRailBoard(12, 8));
  assert.equal(train.passengersCrossing, 1);
  for (let i = 0; i < 90; i++) frame();
  assert.ok(tx.shouldHoldTrainDwell(12), 'regular dwell is not extra hold time');
  train.dwell = 1.3;
  for (let i = 0; i < 72; i++) frame();
  assert.equal(tx.shouldHoldTrainDwell(12), false);
  assert.equal(train.passengersCrossing, 0);
  assert.equal(tx.completeRailBoard(12, 8), false);
  train.doorOpen = 0; frame();
  train.doorOpen = 1; frame();
  assert.equal(tx.completeRailBoard(12, 8), false, 'old reservation cannot survive reopening');
  assert.ok(tx.beginRailBoard(12, 8));
  assert.ok(tx.completeRailBoard(12, 8));
  assert.ok(tx.beginRailBoard(12, 9));
  assert.ok(tx.completeRailBoard(12, 9));
  assert.ok(tx.beginRailAlight(12, 8));
  assert.equal(train.passengersCrossing, 1);
  assert.deepEqual(tx.triggerTrainEmergencyEgress(12).map(p=>p.pedId), [8, 9]);
  assert.equal(train.passengersCrossing, 0);
  assert.equal(tx.passengerOwners.size, 0);
  assert.ok(tx.getConservationAudit().conserved);
});

test('runtime bus trip survives a pooled dwell reuse, offscreen travel and a blocked destination', () => {
  const tx = createTripTransactionManager();
  const portals = [0, 300].map((z, deckId) => ({
    deckId, entryX: 6, entryZ: z, doors: [{ deckId, x: 2, z }],
  }));
  let blocked = false;
  const navWorld = { haltePortals: portals, isInCertifiedRegion: () => true,
    sample(x,z,y,out) { Object.assign(out, { walkable: !blocked, y: 0.24 }); },
    findNearestWalkable: () => ({ found: false }) };
  const d = { id: 0, dwell: 4, x: 0, z: 0, doorOpen: false };
  const ctx = { tripTransactions: tx, state: { BUS_DWELLS: [d] } };
  const stats = { transitBoardings: 0, transitAlightings: 0 };
  const mob = createTransitHandoff({ ctx, navWorld, stats, rng: () => 0.5 });
  const h = { id: 0, active: true, x: 6, z: 0, goalType: 'halte_tj', goalObj: portals[0] };
  const frame = () => { tx.beginBusFrame([d]); mob.prepareArrivals([h]); };
  frame();
  assert.equal(mob.tryBoardWaitingTransit(h), false);
  d.doorOpen = true;
  frame();
  assert.ok(mob.tryBoardWaitingTransit(h));
  d.id = 1;
  frame();
  mob.finishBoarding(h);
  assert.equal(tx.passengerOwners.size, 0);
  assert.equal(tx.shouldHoldBusDwell(0), false);
  assert.ok(mob.tryBoardWaitingTransit(h));
  mob.finishBoarding(h);
  assert.equal(tx.passengerOwners.get(0).vehicleId, 1);
  frame();
  assert.ok(!h.transitExit);
  tx.beginBusFrame([], [{ type: 'bus', uid: 1, x: 2, z: 150 }]);
  mob.stepRider(h, 60);
  assert.equal(h.z, 150);
  assert.equal(mob.completeVehicleOrRegionalTrip(h), false);
  d.z = 300;
  frame();
  mob.stepRider(h, 1.66);
  assert.ok(tx.shouldHoldBusDwell(1));
  assert.ok(tx.passengerOwners.has(0));
  mob.stepRider(h, 0.05);
  assert.ok(tx.canBoardBus(1));
  assert.equal(tx.passengerOwners.size, 0);
  blocked = true;
  assert.equal(mob.stepRider(h, 1), false);
  blocked = false;
  assert.equal(mob.stepRider(h, 0.05), true);
  assert.deepEqual([h.x,h.z], [6,300]);
  assert.deepEqual(stats, { transitBoardings: 1, transitAlightings: 1 });
  assert.equal(tx.getConservationAudit().completedTrips.transjakarta, 1);
});

test('a delayed ride keeps its passenger until a slow stop on the actual curb', () => {
  const tx = createTripTransactionManager();
  const curb = { pl: { L: 100 } };
  const start = { pl: { L: 100 }, out: [curb] };
  const driver = { uid: 17, e: start, v: 8 };
  const req = tx.requestRideHail({ pedId: 7, pickupEdge: start, x: 0, z: 0,
    dropEdge: curb, dropS: 50, destX: 250, destZ: 0 });
  assert.ok(tx.claimRideHail(req, driver));
  tx.markDriverArrivedPickup(req, driver, 0, 0, 0, 0);
  assert.ok(tx.boardRideHail(req, driver));
  const step = (edge, s, x) => tx.stepRideHailVehicle(req, driver, edge, s, x, 0, 0, 0, 0.1);
  for (let i = 0; i < 1900; i++) assert.equal(step(start, 20, 20), 'continue');
  assert.equal(step(curb, 35, 235), 'begin_drop');
  driver.v = 0;
  for (let i = 0; i < 120; i++) assert.equal(step(curb, 35, 235), 'continue');
  driver.v = 8;
  assert.equal(step(curb, 50, 250), 'continue');
  assert.equal(step(start, 50, 50), 'continue');
  assert.equal(req.state, 'riding');
  assert.ok(driver.carryingPax);
  assert.equal(step(curb, 35, 235), 'begin_drop');
  driver.v = 0;
  assert.equal(step(curb, 49, 249), 'alighted');
  assert.ok(tx.getConservationAudit().conserved);
  tx.completeRideHailAlight(req);
  tx.completeRideHailAlight(req);
  assert.equal(tx.getConservationAudit().completedTrips.rideHail, 1);
});

test('live traffic owns curb placement and elapsed time, even if it publishes poses first', () => {
  const edge = { pl: { L: 100 } };
  const driver = { uid: 1, e: edge, v: 0 };
  const tx = createTripTransactionManager({ tripBridge: { getVehicleByUid: () => driver } });
  const req = tx.requestRideHail({ pedId: 4, pickupEdge: edge, x: 0, z: 0, destX: 50, destZ: 0 });
  tx.claimRideHail(req, driver);
  tx.markDriverArrivedPickup(req, driver, 0, 0, 0, 0);
  assert.ok(tx.boardRideHail(req, driver));
  req.vehX = 40;
  req.timer = 7;
  assert.equal(tx.stepRideHailVehicle(req, driver, edge, 40, 40, 0, 0, 0, 0.05), 'begin_drop');
  assert.equal(req.travelDistM, 40);
  req.timer = 1;
  assert.equal(tx.stepRideHailVehicle(req, driver, edge, 50, 50, 0, 0, 0, 0.05), 'continue');
  assert.equal(req.timer, 1);
  tx.releaseCitizen(4);
  assert.equal(driver.hailReq, null);
  assert.equal(driver.carryingPax, false);
  assert.equal(driver.passengerId, -1);
  assert.ok(tx.getConservationAudit().conserved);
});

test('stair queue never borrows unconfirmed motion from a braking leader', () => {
  for (const dt of [0.025, 0.05, 0.1, 0.25]) {
    const b = new Map();
    const leader = stepVerticalPathHeadway(b, 0, 1, 1, 2, 0.1, 1);
    const follower = stepVerticalPathHeadway(b, 0, 2, leader - 0.55, 2, dt, 2);
    stepVerticalPathHeadway(b, 0, 1, leader, 0, dt, 2);
    assert.ok(leader - follower >= 0.54 - 1e-9);
    assert.ok(follower >= leader - 0.55);
  }
});

test('one simulated hour at 17:30 preserves rush context without freezing door cycles', () => {
  const world = createWorldContext({ hour: 17.5, todPaused: true });
  const tx = createTripTransactionManager();
  const rush = world.eveningRush;
  assert.ok(rush > 0);
  const frame = { dt: 0.05, hour: 17.5, todPaused: true };
  const dwell = [{ id: 5, dwell: 4 }];
  for (let i = 0; i < 72000; i++) {
    world.update(frame);
    tx.beginBusFrame(dwell, null, frame.dt);
    if (i % 200 === 0) assert.ok(tx.beginBusBoard(5, 1));
    if (i % 200 === 10) assert.ok(tx.completeBusBoard(5, 1));
    if (i % 200 === 150) tx.beginBusAlight(5, 1);
    if (i % 200 === 160) tx.finishBusAlight(5, 1);
  }
  assert.ok(Math.abs(world.simTimeSec - 3600) < 1e-6);
  assert.equal(world.hour, 17.5);
  assert.equal(world.eveningRush, rush);
  assert.equal(world.scrubBurst, 0);
  assert.equal(tx.getConservationAudit().completedTrips.transjakarta, 360);
  assert.equal(tx.shouldHoldBusDwell(5), false);
  world.update({ dt: 0.05, hour: 17.5 + 0.05 / 6, todPaused: false });
  assert.equal(world.scrubBurst, 0);
  assert.ok(Math.abs(world.simTimeSec - 3600.05) < 1e-6);
});
