import test from 'node:test';
import assert from 'node:assert/strict';
import { createTripTransactionManager, MAX_BUS_CAPACITY, MAX_TRAIN_CAPACITY,
  stepVerticalPathHeadway } from '../src/sim/trip-transactions.js';
import { createWorldContext } from '../src/sim/world-context.js';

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
    for (let i = 1; i < capacity; i++) assert.ok(board(1, i));
    assert.equal(board(1, capacity), false);
    assert.ok(board(1, 0));
    assert.equal(tx.getConservationAudit().ownedTotal, capacity);
  });
}

test('missing train cannot accept a passenger using stale door state', () => {
  const tx = createTripTransactionManager();
  tx.beginRailFrame([{ id: 5, doorOpen: 1 }]);
  assert.ok(tx.beginRailBoard(5, 11));
  tx.beginRailFrame([]);
  assert.equal(tx.canBoardTrain(5), false);
  assert.equal(tx.completeRailBoard(5, 11), false);
  assert.equal(tx.shouldHoldTrainDwell(5), false);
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
