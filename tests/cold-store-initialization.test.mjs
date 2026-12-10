import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createGeometryColdStore } from '../src/world/geometry-cold-store.js';

test('worker constructor failure leaves build-field texture ownership unchanged', t => {
  const previous = globalThis.Worker; globalThis.Worker = class { constructor() { throw Error('worker blocked'); } };
  t.after(() => { if (previous) globalThis.Worker = previous; else delete globalThis.Worker; });
  const placeholder = new THREE.Texture(); placeholder._isPlaceholder = true;
  let disposed = 0; placeholder.addEventListener('dispose', () => disposed++);
  const ctx = { U: { uTileBuildTex: { value: placeholder } } };
  assert.equal(createGeometryColdStore(ctx), null);
  assert.equal(disposed, 0); assert.equal(ctx.U.uTileBuildTex.value, placeholder); assert.equal(ctx.buildField, undefined);
});

test('a newly attached mesh uses its transformed ancestors for residency before the first render', async t => {
  const previous = globalThis.Worker;
  const jobs = []; globalThis.Worker = class { postMessage(msg) { jobs.push(msg.op); } terminate() {} };
  t.after(() => { if (previous) globalThis.Worker = previous; else delete globalThis.Worker; });
  const { attachCpuDropOnUpload } = await import('../src/world/tile-stream-manager.js');
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50,1,1,2000);
  cam.position.z = 100; cam.updateMatrixWorld();
  const root = new THREE.Group(); root.position.x = 5000; scene.add(root);
  const mesh = new THREE.Mesh(attachCpuDropOnUpload(new THREE.BoxGeometry(4,4,4)));
  root.add(mesh);
  const store = createGeometryColdStore({scene,state:{cam}}); t.after(() => store.dispose());
  assert.equal(store.scan(),1); store.update(1);
  assert.deepEqual(jobs,['pack'], 'off-camera child was incorrectly treated as visible at the scene origin');
});
