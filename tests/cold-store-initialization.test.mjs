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

test('adoptDelta adopts only a flush delta, is idempotent, and the periodic scan still catches strays', async t => {
  const previous = globalThis.Worker;
  const jobs = []; globalThis.Worker = class { postMessage(msg) { jobs.push(msg.op); } terminate() {} };
  t.after(() => { if (previous) globalThis.Worker = previous; else delete globalThis.Worker; });
  const { attachCpuDropOnUpload } = await import('../src/world/tile-stream-manager.js');
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50,1,1,2000);
  cam.position.z = 100; cam.updateMatrixWorld();
  const store = createGeometryColdStore({ scene, state: { cam } }); t.after(() => store.dispose());

  // A flush mounts one group carrying two merged meshes; the delta is the group, not the whole scene.
  const group = new THREE.Group();
  const a = new THREE.Mesh(attachCpuDropOnUpload(new THREE.BoxGeometry(4,4,4)));
  const b = new THREE.Mesh(attachCpuDropOnUpload(new THREE.BoxGeometry(4,4,4)));
  group.add(a, b); scene.add(group);
  assert.equal(store.adoptDelta([group]), 2);
  assert.equal(store.adoptDelta([group]), 0, 're-adopting an unchanged delta must be a no-op');
  assert.equal(store.scan(), 0, 'scan must not re-adopt meshes adoptDelta already tracked');

  // A mesh no flush ever reported stays unadopted by adoptDelta; the 300-frame safety sweep still finds it.
  const stray = new THREE.Mesh(attachCpuDropOnUpload(new THREE.BoxGeometry(2,2,2)));
  scene.add(stray);
  assert.equal(store.adoptDelta([group]), 0);
  assert.equal(store.scan(), 1);

  // Removing a mesh from the scene still releases its residency.
  group.remove(a);
  store.update(1);
  assert.equal(store.getStats().entries, 2);
  assert.equal(store.getStats().released, 1);
});
