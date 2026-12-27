import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createLandmarkBatches, mergeLandmarkParts } from '../src/world/landmarks/landmark-batches.js';
import { localBox, localCyl, mergeParts, cachedBoxGeometry, cachedCylinderGeometry } from '../src/world/arch/tectonic-kernel.js';
import { landmarkBox } from '../src/world/landmarks/landmark-box.js';
import { attributePages } from '../src/world/attribute-pages.js';
import { createLandmarkInputs } from '../src/world/landmarks/landmark-inputs.js';
import { quantizeMobileGeometry } from '../src/world/tile-stream-manager.js';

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
  if (b.index) {
    assert.deepEqual(Array.from(a.index.array), Array.from(b.index.array), `${label} index`);
    assert.equal(a.index.array.constructor, b.index.array.constructor, `${label} index type`);
  } else assert.equal(a.index, null);
  assert.deepEqual(a.groups, b.groups, `${label} groups`);
}

let seed = 7;
const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);

test('LMK expansion matches Three across page rollover, UV channels and packed normals', () => {
  const inputs = createLandmarkInputs(), parts = [], refs = [];
  for (let i = 0; i < 800; i++) {
    const g = (i % 3 ? new THREE.BoxGeometry() : new THREE.CylinderGeometry(1, 2, 3, 12))
      .rotateY(i * 0.31).translate(i, -i, -1000);
    if (i === 1) g.setAttribute('uv1', g.attributes.uv.clone());
    const mask = i === 1 ? 3 : i % 2;
    const ref = quantizeMobileGeometry(g.toNonIndexed());
    if (!mask) ref.deleteAttribute('uv');
    refs.push(ref);
    parts.push(quantizeMobileGeometry(inputs.expand(g, mask), inputs.quantize));
  }
  for (let i = 0; i < refs.length; i++) {
    same(parts[i], refs[i], `packed part ${i}`);
    assert.equal(parts[i].attributes.normal.normalized, true);
  }
});

test('large interactive batches yield and preserve every typed attribute and damage owner', () => {
  const fr = { ry: -0.5, P: (x, z) => [x, z] };
  const colors = attributePages(Uint8Array);
  const parts = Array.from({ length: 1031 }, (_, i) => {
    const g = landmarkBox(fr, i / 10, 0, 2, 1, 2, 3);
    g.setAttribute('color', new THREE.BufferAttribute(colors(108).fill(i), 3, true));
    g.userData.fid = i;
    return g;
  });
  const stream = mergeLandmarkParts(parts, true);
  let item = stream.next(), yields = 0;
  while (!item.done) { yields++; item = stream.next(); }
  assert.ok(yields >= 2);
  same(item.value, mergeGeometries(parts), 'streamed attributes');
  assert.ok(item.value.attributes.color.normalized);
  assert.notEqual(item.value.attributes.color.array.buffer, parts[0].attributes.color.array.buffer);
  for (let i = 0; i < parts.length; i++) assert.equal(item.value.attributes.color.array[i * 108], i & 255);
  const ctx = { scene: new THREE.Scene(), PICK: [], sanitizeGeometry() {} };
  const details = [], cells = new Map([['-1,2', parts]]);
  const batches = createLandmarkBatches(ctx, details, null, null, true);
  const flush = batches.signs(cells, new THREE.MeshBasicMaterial());
  while (!flush.next().done) assert.equal(ctx.scene.children.length, 0);
  const [{ m, cx, cz, cellR }] = details;
  assert.deepEqual([cx, cz, cellR, m.visible, ctx.PICK.length], [-210, 1050, 340, false, 0]);
  const owners = m.geometry.attributes.aDamageId.array;
  for (let i = 0; i < 1031; i++) assert.equal(owners[72 * i] + 256 * owners[72 * i + 1], i + 1);
});

test('LMK boxes match expanded indexed triangles, groups, UVs and normals', () => {
  for (let i = 0; i < 128; i++) {
    const fr = { ry: i * 0.13, P: (u, v) => [u - 3840, v + 4650] };
    const [w, h, d] = [i / 17, 0.05 + i / 3, 0.2 + i / 11];
    const ref = cachedBoxGeometry(w, h, d).rotateY(fr.ry).translate(i - 3840, -0.15 + h / 2, 4650 - i).toNonIndexed();
    same(landmarkBox(fr, i, -i, -0.15, w, h, d), ref, `LMK ${i}`);
  }
});

test('LMK boxes never share feature ownership, semantic role or LOD flags', () => {
  const fr = { ry: 0, P: (x, z) => [x, z] };
  const a = landmarkBox(fr, 0, 0, 0, 1, 1, 1);
  Object.assign(a.userData, { fid: 12, _semRole: 5, keepMacro: true });
  const b = landmarkBox(fr, 2, 3, 4, 5, 6, 7);
  assert.deepEqual(b.userData, {});
  Object.assign(b.userData, { fid: 14, _semRole: 2 });
  assert.deepEqual(a.userData, { fid: 12, _semRole: 5, keepMacro: true });
});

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
