import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SKYE_EDGES, SKYE_BAR, SKYE_POOL, floorRing, planters, poolRing, barRing, canopy, daybeds, tables, planterTrees,
  inPoly, distToRing, inDrum, insetV, uplights,
} from '../src/world/landmarks/skye-rooftop-plan.js';

const fl = floorRing();
const onFloor = (u, v, m = 0) => inPoly(fl, u, v) && distToRing(fl, u, v) >= m;
const ringIn = (ring, m) => ring.every(([u, v]) => inPoly(fl, u, v) || distToRing(fl, u, v) < 1e-6 + m);

test('pool, bar and planters sit on the terrace floor, off the drum', () => {
  assert.ok(ringIn(poolRing(), 0.01));
  for (const [u, v] of poolRing()) assert.ok(!inDrum(u, v, 0.8), `pool vertex ${u},${v} in drum`);
  for (const [u, v] of barRing()) { assert.ok(onFloor(u, v, 0.5)); assert.ok(!inDrum(u, v, 0.8)); }
  for (const p of planters()) for (const [u, v] of p.ring) assert.ok(!inDrum(u, v, 0.3), `${p.id} planter in drum at ${u},${v}`);
});

test('pool keeps an infinity-edge gap to the facade line and its trough', () => {
  for (const [u, v] of poolRing()) if (v < SKYE_POOL.vInner - 0.01) {
    assert.ok(Math.abs(v - insetV(SKYE_EDGES.front, u, SKYE_POOL.edgeGap)) < 1e-6);
  }
});

test('planters, pool and bar do not overlap each other', () => {
  const pls = planters(), pool = poolRing(), bar = barRing();
  for (const p of pls) {
    for (const [u, v] of pool) assert.ok(!inPoly(p.ring, u, v) && distToRing(p.ring, u, v) > 0.4, `pool touches ${p.id}`);
    for (const [u, v] of bar) assert.ok(!inPoly(p.ring, u, v) && distToRing(p.ring, u, v) > 0.6, `bar touches ${p.id}`);
  }
  for (const [u, v] of bar) assert.ok(!inPoly(pool, u, v));
});

test('canopy never overhangs the pool and its posts stand on clear floor', () => {
  const c = canopy(), pool = poolRing(), bar = barRing();
  assert.ok(c.cols.length >= 6);
  for (const [u, v] of c.outer) assert.ok(!inPoly(pool, u, v) && distToRing(pool, u, v) >= 0.3, `canopy over pool at ${u},${v}`);
  for (const [u, v] of c.cols) {
    assert.ok(onFloor(u, v, 0.3), `post off floor ${u},${v}`);
    assert.ok(!inPoly(bar, u, v));
    for (const p of planters()) assert.ok(!inPoly(p.ring, u, v), `post in ${p.id}`);
  }
});

test('tables and daybeds have room around them and leave the drum aisle open', () => {
  const ts = tables(), beds = daybeds(), c = canopy(), pool = poolRing();
  assert.ok(ts.length >= 10, `only ${ts.length} tables`);
  for (const t of ts) {
    assert.ok(onFloor(t.u, t.v, 1.0));
    assert.ok(!inDrum(t.u, t.v, 1.3));
    assert.ok(!(t.u > 9.5 && t.v > -2.3 && t.v < 0.3), 'table in aisle');
    for (const [cu, cv] of c.cols) assert.ok(Math.hypot(t.u - cu, t.v - cv) >= 1.1);
  }
  for (let i = 0; i < ts.length; i++) for (let j = i + 1; j < ts.length; j++) {
    assert.ok(Math.hypot(ts[i].u - ts[j].u, ts[i].v - ts[j].v) >= 2.4);
  }
  for (const b of beds) {
    for (const dv of [-b.len / 2, b.len / 2]) for (const du of [-b.w / 2, b.w / 2]) {
      const u = b.u + du, v = b.v + dv;
      assert.ok(onFloor(u, v, 0.2) && !inDrum(u, v, 0.4) && !inPoly(pool, u, v), `daybed corner ${u},${v}`);
      for (const [cu, cv] of c.cols) assert.ok(Math.hypot(u - cu, v - cv) > 0.3);
    }
  }
});

test('planter trees stand inside planter soil', () => {
  const pls = planters();
  for (const t of planterTrees()) assert.ok(pls.some(p => inPoly(p.ring, t.u, t.v) && distToRing(p.ring, t.u, t.v) > 0.5), `tree ${t.u},${t.v}`);
  assert.ok(SKYE_BAR.ridge > SKYE_BAR.eave);
});

test('uplights sit on a planter face, clear of the drum and bar', () => {
  const ls = uplights(), pls = planters();
  assert.ok(ls.length >= 8);
  for (const l of ls) assert.ok(pls.some(p => distToRing(p.ring, l.u, l.v) < 0.05), `uplight ${l.u},${l.v} off planter face`);
});
