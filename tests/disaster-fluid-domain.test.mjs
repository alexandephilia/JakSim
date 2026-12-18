import test from 'node:test';
import assert from 'node:assert/strict';
import { createTransport, followWind, observeTransport, transportOpacity } from '../src/disaster/fluid-domain.js';
import { rasterizeObstacles } from '../src/disaster/fluid-boundaries.js';
import { NUCLEAR_PROFILES } from '../src/disaster/nuclear-tuning.js';
import { nuclearVolumePlan } from '../src/disaster/nuclear-volume.js';
import { meteorVolumePlan } from '../src/disaster/meteor-volume.js';
import { PROFILES } from '../src/disaster/meteor.js';

function field(size, windX = 15) {
  const e = { ...(NUCLEAR_PROFILES[size] ?? PROFILES[size]), size, x: 500, z: -80, seed: 17, strength: 1 };
  const plan = (e.nuclear ? nuclearVolumePlan : meteorVolumePlan)(e, { x: windX, z: 0 });
  return { e, plan, windX, windZ: 0, transport: createTransport(plan, 96) };
}

for (const size of ['kecil', 'besar', 'raksasa', 'localized', 'regional']) {
  test(size + ' keeps source anchored, shifts by whole cells and follows wind reversal', () => {
    const f = field(size, 30), t = f.transport;
    const start = { ...f.e };
    for (let n = 0; n < (t.sourceEnd + 10) * 30; n++) {
      const age = n / 30;
      followWind(f, age);
      if (age <= t.release) assert.equal(f.plan.cx, t.initialX);
      if (age <= t.sourceEnd) assert.ok(Math.abs(f.plan.cx - f.e.x) <= f.plan.L * .3);
      assert.equal(f.plan.cx, t.initialX + t.dx * t.cell);
    }
    assert.ok(t.shifts > 0);
    const x = f.plan.cx;
    f.windX = -20;
    f.windZ = 8;
    for (let n = 1; n <= 600; n++) followWind(f, t.last + 1 / 30);
    assert.ok(f.plan.cx < x && f.plan.cz > t.initialZ);
    assert.deepEqual(f.e, start);
  });
}

test('calm air does not translate a domain, active smoke outlives emission and retires on sustained quiet', () => {
  const f = field('kecil', 0), t = f.transport;
  for (let n = 1; n <= 900; n++) followWind(f, n / 30);
  assert.equal(t.shifts, 0);
  for (const age of [0, 1, 2]) observeTransport(t, age, 0);
  assert.equal(t.quiet, 0);
  assert.equal(transportOpacity(t, f.plan.life + 1), 1);
  for (const [age, peak] of [[25,0],[27,0],[29,1],[31,0],[33,0]]) observeTransport(t, age, peak);
  assert.equal(t.stop, 48);
  observeTransport(t, 35, 0);
  assert.equal(transportOpacity(t, 35), 1);
  assert.ok(Math.abs(transportOpacity(t, 35 + t.fade / 2) - .5) < 1e-6);
  assert.equal(transportOpacity(t, 40), 0);
});

test('3D obstacle atlas keeps underpasses, courtyard holes, nested solids and other slots intact', () => {
  const grid = { nx: 8, nz: 8, ny: 8, tx: 4, width: 32, slotHeight: 16 };
  const data = new Uint8Array(1024).fill(11);
  const f = { plan: { cx: 4, cz: 4, L: 8, H: 8 }, base: -1 };
  const ctx = { getGroundY: () => 0, inRing: (x,z,[a,b]) => x > a && x < b && z > a && z < b };
  const deck = { id: 1, x0: 0, x1: 8, z0: 0, z1: 8, y0: 3, y1: 6, rings: [[0,8],[2,6]] };
  const pier = { id: 2, x0: 3, x1: 4, z0: 3, z1: 4, y0: 0, y1: 5 };
  const sim = { query: () => [pier,deck], ledger: { entities: new Map() } };
  const sample = (x,y,z) => data[512 + (Math.floor(y/4)*8 + z)*32 + (y%4)*8 + x];
  rasterizeObstacles(ctx, sim, f, grid, data, 1);
  assert.equal(sample(1,0,1),255);
  assert.equal(sample(1,2,1),0);
  assert.equal(sample(1,5,1),255);
  assert.equal(sample(4,5,4),0);
  assert.equal(sample(3,5,3),255);
  sim.ledger.entities.set(1,{state:2,cutY:4});
  sim.ledger.entities.set(2,{state:4});
  rasterizeObstacles(ctx, sim, f, grid, data, 1);
  assert.equal(sample(1,4,1),255);
  assert.equal(sample(1,5,1),0);
  assert.equal(sample(3,5,3),0);
  assert.ok(data.subarray(0,512).every(v => v === 11));
});
