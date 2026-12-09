import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { localBox, localCyl, mergeParts, cachedBoxGeometry, cachedCylinderGeometry } from '../src/world/arch/tectonic-kernel.js';

// localBox/localCyl copy cached templates instead of building Box/CylinderGeometry each call (mobile GC churn).
// They must stay bit-identical to the direct construction, including index, groups and vertex colors.

function reference(g0, rx, ry, rz, x, y, z) {
  const g = g0; g.deleteAttribute('uv');
  if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); if (rz) g.rotateZ(rz);
  if (x || y || z) g.translate(x, y, z);
  return g;
}

function same(a, b, label) {
  assert.deepEqual(Object.keys(a.attributes).sort(), Object.keys(b.attributes).sort(), label);
  for (const k of Object.keys(a.attributes)) {
    assert.equal(a.attributes[k].array.constructor, b.attributes[k].array.constructor, `${label} ${k} type`);
    assert.deepEqual(Array.from(a.attributes[k].array), Array.from(b.attributes[k].array), `${label} ${k}`);
  }
  assert.deepEqual(Array.from(a.index.array), Array.from(b.index.array), `${label} index`);
  assert.equal(a.index.array.constructor, b.index.array.constructor, `${label} index type`);
  assert.deepEqual(a.groups, b.groups, `${label} groups`);
}

let seed = 7;
const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);

test('localBox is bit-identical to BoxGeometry construction', () => {
  for (let i = 0; i < 300; i++) {
    const w = 0.01 + rnd() * 40, h = 0.01 + rnd() * 25, d = 0.01 + rnd() * 9;
    const r = [rnd() < 0.5 ? 0 : rnd() * 6, rnd() < 0.3 ? 0 : rnd() * 6, rnd() < 0.7 ? 0 : rnd() * 6];
    const t = [rnd() * 900 - 450, rnd() * 60, rnd() * 900 - 450];
    same(localBox(w, h, d, ...t, ...r), reference(new THREE.BoxGeometry(w, h, d), ...r, ...t), `box ${i}`);
  }
  const col = localBox(2, 3, 4, 1, 2, 3, 0, 0.4, 0, [0.5, 0.25, 0.75]);
  assert.ok(col.attributes.color && col.attributes.color.count === col.attributes.position.count);
});

test('localCyl is bit-identical to CylinderGeometry construction, cached or not', () => {
  for (let i = 0; i < 200; i++) {
    const rt = 0.01 + rnd() * 3, rb = rnd() < 0.5 ? rt : 0.01 + rnd() * 3, h = 0.05 + rnd() * 20, segs = 3 + Math.floor(rnd() * 14);
    const r = [rnd() < 0.6 ? 0 : rnd() * 6, rnd() < 0.5 ? 0 : rnd() * 6, 0];
    const t = [rnd() * 100, rnd() * 10, rnd() * 100];
    for (let rep = 0; rep < 2; rep++) {
      same(localCyl(rt, rb, h, segs, ...t, ...r), reference(new THREE.CylinderGeometry(rt, rb, h, segs), ...r, ...t), `cyl ${i}.${rep}`);
    }
  }
});

test('template copies are independent (mutating one never leaks into the next)', () => {
  const a = localBox(1, 1, 1);
  a.attributes.position.array.fill(99); a.index.array.fill(0); a.attributes.normal.array.fill(5);
  same(localBox(1, 1, 1), reference(new THREE.BoxGeometry(1, 1, 1), 0, 0, 0, 0, 0, 0), 'box after mutation');
  const c = localCyl(1, 1, 2, 8);
  c.attributes.position.array.fill(7);
  same(localCyl(1, 1, 2, 8), reference(new THREE.CylinderGeometry(1, 1, 2, 8), 0, 0, 0, 0, 0, 0), 'cyl after mutation');
  assert.ok(mergeParts([localBox(1, 2, 3), localCyl(1, 1, 2, 6)]).attributes.position.count > 0);
});

test('cached Box/Cylinder geometry keeps uv and equals the three.js constructors (landmark toolkit path)', () => {
  for (let i = 0; i < 150; i++) {
    const w = 0.05 + rnd() * 30, h = 0.05 + rnd() * 30, d = 0.05 + rnd() * 30, ry = rnd() * 6, ty = rnd() * 40;
    same(cachedBoxGeometry(w, h, d).rotateY(ry).translate(5, ty, -3), new THREE.BoxGeometry(w, h, d).rotateY(ry).translate(5, ty, -3), `cbox ${i}`);
    const r0 = 0.02 + rnd() * 4, r1 = rnd() < 0.5 ? r0 : 0.02 + rnd() * 4, seg = 4 + Math.floor(rnd() * 20);
    for (let rep = 0; rep < 2; rep++) {
      same(cachedCylinderGeometry(r1, r0, h, seg).translate(1, ty, 2), new THREE.CylinderGeometry(r1, r0, h, seg).translate(1, ty, 2), `ccyl ${i}.${rep}`);
    }
  }
  assert.ok(cachedBoxGeometry(1, 2, 3).attributes.uv, 'uv dropped');
});
