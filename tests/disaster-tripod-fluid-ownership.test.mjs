import assert from 'node:assert/strict';
import test from 'node:test';
import { createResourceRegistry } from '../src/core/resource-registry.js';
import { createMeteorField } from '../src/disaster/meteor-field.js';
import { createAlienIncursion } from '../src/disaster/alien-incursion.js';
import { ALIEN_PROFILES } from '../src/disaster/alien-profiles.js';

function harness(mobileLite = false) {
  const resources = createResourceRegistry();
  const ctx = {
    resources, CFG: { mobileLite }, getGroundY: () => 0,
    renderer: { capabilities: { isWebGL2: true }, extensions: { has: () => true } },
    GRADE: { uniforms: { tMeteorVol: { value: null }, uMeteorFieldCount: { value: 0 } } },
  };
  const sim = { time: 10, query: () => [], ledger: { entities: new Map() } };
  const scope = resources.createScope('tripod-atlas');
  const field = createMeteorField(ctx, sim, scope, () => {});
  return { ctx, sim, field, close: scope.dispose };
}

const burst = (unitId, x) => ({
  unitId, x, y: 4, z: 0, r: 19, fine: 3, coarse: 1, soot: .6, dur: 2,
  emergence: true, priority: true, material: 'soil', H: 200, domainL: 340, domainH: 58,
});
const rift = (id, x) => ({ id, x, z: 0, groundY: 0, Rx: 40, Rz: 40, Ry: 24,
  targetRx: 44, targetRy: 26, strength: 1, spinSign: 1, spec: ALIEN_PROFILES.colossus, seed: 5 });

for (const spacing of [80, 800]) test(`tripods keep independent stride slices with ${spacing} m separation`, () => {
  const { field, sim, close } = harness();
  assert.equal(field.injectBurst(burst(1, 0)), true);
  const first = field.debug().slots.find(Boolean);
  assert.equal(first.unitId, 1, 'live emergence itself must claim an owner');
  first.reset = false;
  const old = { cx: first.plan.cx, L: first.plan.L, H: first.plan.H };
  assert.equal(field.injectBurst({ ...burst(2, spacing), domainL: 460 }), true);
  const second = field.debug().slots.find(f => f?.unitId === 2);
  assert.ok(second && second !== first);
  assert.deepEqual({ cx: first.plan.cx, L: first.plan.L, H: first.plan.H }, old);
  assert.equal(first.reset, false, 'second breach must not zero the first atlas slice');
  assert.equal(field.footContact({ ...burst(1, 10), padR: 10, loadK: .8, vy: -8 }), true);
  assert.equal(field.startAlien(rift(1, 30)), true);
  const third = field.debug().slots.find(f => f?.alienId === 1);
  assert.equal(field.startAlien(rift(1, 30)), true, 'Rift admission must be idempotent');
  assert.equal(field.debug().slots.find(f => f?.alienId === 1), third);
  assert.equal(field.startAlien(rift(2, 130)), true);
  assert.equal(field.injectBurst(burst(3, 1100)), false, 'saturation uses fallback rather than evicting');
  assert.equal(field.debug().slots.filter(Boolean).length, 4);
  assert.equal(field.footContact({ ...burst(1, 14), padR: 12, aftermath: true, emergence: false, loadK: .8 }), true);
  assert.equal(first.reset, false, 'same-owner fall must not clear airborne wake');
  assert.equal(first.aftermath, true);
  field.detachStride(2);
  assert.equal(second.detached, true);
  assert.ok(field.debug().slots.includes(second), 'removal leaves the already-emitted smoke to fade');
  assert.equal(first.detached, undefined);
  sim.time += 15; field.step();
  assert.equal(field.debug().slots.some(f => f?.unitId === 2), false);
  assert.ok(field.debug().slots.includes(first));
  field.reset();
  assert.equal(field.debug().slots.filter(Boolean).length, 0);
  close();
});

test('one-slot mobile refuses a competing plume without dropping the first', () => {
  const { field, close } = harness(true);
  assert.equal(field.injectBurst(burst(1, 0)), true);
  const first = field.debug().slots[0];
  assert.equal(field.startAlien(rift(1, 70)), false);
  assert.equal(field.footContact({ ...burst(2, 800), padR: 12, loadK: .8 }), false);
  assert.equal(field.debug().slots[0], first);
  close();
});

test('the real two-tripod emergence producers tag fluids with the rig owner', () => {
  const { field, sim, ctx, close } = harness();
  sim.gravityWells = [];
  const emissions = [];
  sim.effects = {
    injectFluidBurst(e) { if (e.emergence) emissions.push(['burst', e.unitId, e.x]); return field.injectBurst(e); },
    footContactFluid(e) { if (e.emergence) emissions.push(['leg', e.unitId, e.x]); return field.footContact(e); },
  };
  const incursion = createAlienIncursion(ctx, sim);
  incursion.trigger(ALIEN_PROFILES.colossus, { x: -510, z: 0 }, 123, sim.time);
  incursion.trigger(ALIEN_PROFILES.colossus, { x: 510, z: 0 }, 925, sim.time + 2.5);
  for (let j = 0; j < 1150; ++j) { sim.time += 1 / 60; incursion.step(1 / 60); field.step(); }
  for (const kind of ['burst', 'leg']) {
    const channel = emissions.filter(e => e[0] === kind);
    assert.deepEqual(new Set(channel.map(e => e[1])), new Set(incursion.units.map(unit => unit.id)), kind);
  }
  assert.equal(field.debug().slots.filter(f => f?.plan?.stride && !f.aftermath).length, 2);
  close();
});
