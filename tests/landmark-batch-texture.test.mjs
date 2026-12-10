import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { initLandmarkToolkit } from '../src/world/landmarks/toolkit.js';

test('standalone textured LMK fallback keeps the sampled UV channels through quantization and flush', async t => {
  globalThis.window = {}; t.after(() => { delete globalThis.window; });
  const ctx = { REC: { b: [] }, PICK: [], LATTICE: [], scene: new THREE.Scene(), patch: m => m, sanitizeGeometry() {}, signAtlas: { tryEnqueueLMK: () => false } };
  await initLandmarkToolkit(ctx);
  const map = new THREE.Texture(), lightMap = new THREE.Texture(); lightMap.channel = 1;
  const m = new THREE.MeshStandardMaterial({ lightMap });
  m.userData._signMeta = { repeat: [2, 2] }; m.userData._ensureStandaloneTex = () => { m.map = map; };
  const box = new THREE.BoxGeometry(10, 10, 10);
  box.setAttribute('uv1', box.attributes.uv.clone()); box.attributes.uv1.setXY(0, 0.37, 0.89);
  const expected = box.toNonIndexed();
  ctx.LMK.put(m, box, 1, { keepMacro: true });
  ctx.LMK.flush();
  assert.equal(ctx.scene.children.length, 1);
  const out = ctx.scene.children[0]; assert.equal(out.material, m);
  for (const key of ['uv', 'uv1']) assert.deepEqual(out.geometry.attributes[key]?.array, expected.attributes[key].array, key);
  assert.ok(out.geometry.attributes.normal.array instanceof Int8Array);
});
