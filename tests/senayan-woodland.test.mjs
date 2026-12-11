import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { planWoodland, inRing, WOODLAND, SHAFTS } from '../src/world/landmarks/senayan-woodland-plan.js';
import { FIGURE, PEMUDA, sweep } from '../src/world/landmarks/patung-pemuda.js';

test('the Sudirman woodland is dense, inside its lot, and not inside a no-tree rectangle', () => {
  const trees = planWoodland(), src = fs.readFileSync('src/world/landmarks/senayan-sudirman-detail.js', 'utf8');
  assert.ok(trees.length > 350, `only ${trees.length} trees`);
  const block = src.slice(src.indexOf('CUSTOM_NO_TREE_RECTS ||= []).push('), src.indexOf('CUSTOM_STERILE_RECTS ||='));
  const rects = [...block.matchAll(/\[(-\d+), (-\d+), (\d+), (\d+)\]/g)].map(m => m.slice(1).map(Number)); assert.ok(rects.length);
  for (const [x, z, , , , mode] of trees) {
    assert.ok(inRing(WOODLAND, x, z)); assert.equal(mode, 2);
    assert.ok(!rects.some(r => x > r[0] && x < r[1] && z > r[2] && z < r[3]), `tree ${x},${z} would be culled`);
    assert.ok(SHAFTS.every(s => Math.hypot(x - s.c[0], z - s.c[1]) > s.l / 2 + 4));
  }
});
test('no slab shares the woodland floor', () => assert.doesNotMatch(fs.readFileSync('src/world/landmarks/senayan-outer-ring.js', 'utf8'), /-2815\.0, 4935\.0/));
test('Patung Pemuda stands inside its pool on a low pedestal', () => {
  const [a, b] = PEMUDA.statue, [c, d] = PEMUDA.pool;
  assert.ok(Math.hypot(a - c, b - d) + PEMUDA.baseR <= PEMUDA.poolR); assert.ok(PEMUDA.plinthTop / PEMUDA.top < 0.3);
  for (const s of FIGURE) assert.ok(sweep(s).attributes.position.array.every(Number.isFinite));
});

test('park furniture never stands in a pond', async () => {
  const { solveResidentialAmenities } = await import('../src/world/streetscape/residential-amenities.js');
  const sq = (r) => [[-r, -r], [r, -r], [r, r], [-r, r]], area = [{ id: 'a', t: 'pk', n: '', ring: sq(30) }], inPond = p => Math.abs(p.x) < 20 && Math.abs(p.z) < 20;
  assert.ok(solveResidentialAmenities(area, null, {}).props.some(inPond));
  assert.ok(!solveResidentialAmenities(area, null, {}, { ponds: [sq(20)] }).props.some(inPond));
});
