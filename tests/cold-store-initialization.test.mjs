import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { pickEvictions } from '../src/core/geo-codec.js';
import { createGeometryColdStore } from '../src/world/geometry-cold-store.js';
import { attachCpuDropOnUpload } from '../src/world/tile-stream-manager.js';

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
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50,1,1,2000);
  cam.position.z = 100; cam.updateMatrixWorld();
  const root = new THREE.Group(); root.position.x = 5000; scene.add(root);
  const mesh = new THREE.Mesh(attachCpuDropOnUpload(new THREE.BoxGeometry(4,4,4)));
  root.add(mesh);
  const store = createGeometryColdStore({scene,state:{cam}}); t.after(() => store.dispose());
  assert.equal(store.scan(),1); store.update(1);
  assert.deepEqual(jobs,['pack'], 'off-camera child was incorrectly treated as visible at the scene origin');
});

test('drag prefetch never enables shader growth', t => {
  const previous = globalThis.Worker;
  globalThis.Worker = class { postMessage() {} terminate() {} };
  t.after(() => { globalThis.Worker = previous; });
  let now = 1;
  t.mock.method(performance, 'now', () => now);
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-80,80,80,-80,1,2000);
  const mesh = new THREE.Mesh(attachCpuDropOnUpload(new THREE.BoxGeometry(10,20,10)));
  mesh.position.set(850,10,50);
  scene.add(mesh);
  const kin = { leadActive:true, leadX:850, leadZ:50, leadR:400, hysteresisR:800, epoch:1 };
  const ctx = { scene, state:{cam,hydrationDone:true}, SX0:0, SZ0:0, SW:6400, SD:6400,
    ptrs:new Set([1]), worldStreamer:{getKinematics:()=>kin}, U:{uBuildAnimOn:{value:0}} };
  const store = createGeometryColdStore(ctx);
  t.after(() => store.dispose());
  store.scan();
  const field = ctx.buildField, idx = field.centerCell(850,50);
  field.markColdOffscreen([8,0,8,0]);
  const tick = x => {
    cam.position.set(x,400,50);
    cam.lookAt(x,0,50);
    cam.updateMatrixWorld();
    now += 50;
    store.update(now);
  };
  tick(50);
  assert.ok(field.frameNeeded[idx], 'lead must actually prefetch this mesh');
  assert.equal(field.data[idx],0);
  tick(830);
  assert.equal(ctx.U.uBuildAnimOn.value,0);
  kin.epoch++;
  tick(850);
  assert.equal(ctx.U.uBuildAnimOn.value,0);
  for (let i=0; i<14; i++) tick(850);
  tick(50);
  tick(850);
  assert.equal(field.data[idx],255);
  assert.equal(ctx.U.uBuildAnimOn.value,0);
});

test('overview CPU fallback allows GPU eviction and releases its reservation on removal', t => {
  const previous = globalThis.Worker;
  globalThis.Worker = class { postMessage() {} terminate() {} };
  t.after(() => { if (previous) globalThis.Worker = previous; else delete globalThis.Worker; });
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50,1,1,2000);
  cam.updateMatrixWorld();
  const mesh = new THREE.Mesh(attachCpuDropOnUpload(new THREE.PlaneGeometry(10,10,64,64)));
  mesh.position.x = 5000;
  mesh.userData.unit = 'bldLod2';
  scene.add(mesh);
  const store = createGeometryColdStore({scene,state:{cam}});
  t.after(() => store.dispose());
  store.scan();
  const entry = store.residency(mesh);
  store.update(1);
  assert.ok(entry.overviewBacking && entry.arrays && store.getStats().overviewMB > 0);
  for (const attr of entry.attrs) attr.onUploadCallback();
  store.update(2);
  assert.ok(entry.gpu && entry.arrays);
  assert.equal(pickEvictions([entry],entry.bytes,0,500)[0],entry);
  scene.remove(mesh);
  store.update(3);
  assert.equal(store.getStats().overviewMB,0);
});

test('hidden in-frustum GPU meshes age out for eviction and OPFS-backed entries remain evictable', t => {
  const previous = globalThis.Worker;
  globalThis.Worker = class { postMessage() {} terminate() {} };
  t.after(() => { if (previous) globalThis.Worker = previous; else delete globalThis.Worker; });
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50,1,1,2000);
  cam.position.set(0, 100, 100);
  cam.lookAt(0, 0, 0);
  cam.updateMatrixWorld();
  const g = new THREE.BufferGeometry();
  const pos = new Float32Array(9000000); // 36 MB (> 32 MB effectiveGpuBudget floor)
  pos[0] = -10; pos[3] = 10; pos[4] = 10; pos[6] = 0; pos[8] = 10;
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 20);
  g.boundingBox = new THREE.Box3(new THREE.Vector3(-10, 0, -10), new THREE.Vector3(10, 10, 10));
  const mesh = new THREE.Mesh(attachCpuDropOnUpload(g));
  mesh.position.set(0, 0, 0);
  scene.add(mesh);
  const store = createGeometryColdStore({ scene, state: { cam } }, { gpuBudgetBytes: 32 * 1048576 });
  t.after(() => store.dispose());
  store.scan();
  const entry = store.residency(mesh);
  // Pre-seed cold backing so mock worker does not leave entry.busy === 'pack'
  entry.blob = [new ArrayBuffer(8)];
  // Simulate GPU upload while visible
  for (const attr of entry.attrs) attr.onUploadCallback();
  store.update(1);
  assert.equal(entry.gpu, true);
  // Hide mesh (e.g. near REAL_BLDG replaced by overview skyline) while still inside frustum
  mesh.visible = false;
  mesh.userData.lodWanted = false;
  for (let f = 2; f <= 8; f++) store.update(f);
  assert.equal(entry.gpu, false, 'hidden in-frustum GPU mesh must age out and be evicted under budget pressure');
  assert.equal(mesh.geometry.boundingSphere.center.y, -1e9, 'evicted mesh must stay parked against shadow-pass re-upload thrash');
  // Re-activating arrays via ensureBounds restores true sphere immediately
  entry.arrays = true;
  store.ensureBounds(mesh);
  assert.equal(mesh.geometry.boundingSphere, entry.sphere);
  // OPFS-only backed entry (blob dropped, opfsKey set) must stay evictable by pickEvictions
  const opfsEntry = { gpu: true, blob: null, opfsKey: 's1_99.bin', arrays: false, busy: null, pinned: false, last: 1, bytes: 1024 };
  assert.equal(pickEvictions([opfsEntry], 2048, 512, 200, 10)[0], opfsEntry);
});
