import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { pickEvictions } from '../src/core/geo-codec.js';
import { createGeometryColdStore, pickSpillCandidates } from '../src/world/geometry-cold-store.js';
import { attachCpuDropOnUpload } from '../src/world/tile-stream-manager.js';

test('bounded spill selection matches the largest eligible blobs and respects camera radius and ownership', () => {
  const blob = (blobBytes, x = 500) => ({ blob: [], blobBytes, world: { center: { x, z: 100 }, radius: 15 } });
  const eligible = Array.from({ length: 1031 }, (_, i) => blob((i * 71) % 113 + 1));
  const blocked = ['busy', 'staged', 'spilling', 'needed', 'gpu', 'arrays', 'pinned', 'dead']
    .map(flag => ({ ...blob(999), [flag]: true }));
  const entries = [...blocked, blob(999, 214), ...eligible, { ...blob(999), blob: null }];
  const sorted = eligible.slice().sort((a, b) => b.blobBytes - a.blobBytes);
  for (const limit of [0, 1, 6, 8, 12]) {
    const picked = pickSpillCandidates(entries, 100, 100, 100, limit);
    assert.equal(picked.length, limit);
    picked.forEach((e, i) => assert.strictEqual(e, sorted[i]));
  }
});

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

test('regional residency respects unsafe aliases without adopting unrelated roots', t => {
  const previous = globalThis.Worker;
  globalThis.Worker = class { postMessage() {} terminate() {} };
  t.after(() => { if (previous) globalThis.Worker = previous; else delete globalThis.Worker; });
  const mesh = () => new THREE.Mesh(attachCpuDropOnUpload(new THREE.BoxGeometry()));
  const scene = new THREE.Scene(), group = new THREE.Group();
  const current = mesh(), other = mesh(), shared = mesh(), detached = mesh();
  const alias = new THREE.Mesh(shared.geometry);
  alias.userData.dyn = true;
  group.add(current, shared, alias);
  scene.add(other, group);
  const store = createGeometryColdStore({ scene, state: {} });
  t.after(() => store.dispose());
  assert.equal(store.scan(new Set([group, detached])), 1);
  assert.ok(store.residency(current));
  assert.equal(store.residency(shared), undefined);
  assert.equal(store.residency(other), undefined);
  assert.equal(store.residency(detached), undefined);
  assert.equal(store.scan(), 1);
  assert.ok(store.residency(other));
});

test('desktop skyline warmup uses bounded hidden-loader batches without pinning or publishing', t => {
  const previous = globalThis.Worker;
  globalThis.Worker = class { postMessage() {} terminate() {} };
  t.after(() => { if (previous) globalThis.Worker = previous; else delete globalThis.Worker; });
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera();
  const skyline = Array.from({length: 7}, () => {
    const mesh = new THREE.Mesh(attachCpuDropOnUpload(new THREE.BoxGeometry()));
    mesh.visible = false;
    mesh.userData.unit = 'bldLod2';
    scene.add(mesh);
    return mesh;
  });
  const state = { cam, presentationReady: false };
  const ctx = {scene, state, OVERVIEW_SKYLINE: skyline};
  const store = createGeometryColdStore(ctx, {maxStageCountPerFrame: 2});
  t.after(() => store.dispose());
  store.scan();
  const uploaded = new Set();
  ctx.uploadArchitecture = mesh => {
    assert.ok(!uploaded.has(mesh) && !mesh.visible);
    uploaded.add(mesh);
    for (const attr of store.residency(mesh).attrs) attr.onUploadCallback();
    return true;
  };
  store.update(1);
  assert.equal(uploaded.size, 2);
  store.update(2);
  assert.equal(uploaded.size, 4);
  state.presentationReady = true;
  store.update(3);
  assert.equal(uploaded.size, 4);
  for (const mesh of uploaded) {
    const e = store.residency(mesh);
    assert.ok(e.gpu && !e.pinned && !mesh.visible);
  }
});

test('loader shares its skyline limit with permanent assets, counting aliases once until disposal', t => {
  const previous = globalThis.Worker;
  globalThis.Worker = class { postMessage() {} terminate() {} };
  t.after(() => { if (previous) globalThis.Worker = previous; else delete globalThis.Worker; });
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(), uploads = [];
  const sky = new THREE.Mesh(attachCpuDropOnUpload(new THREE.BoxGeometry()));
  sky.userData.unit = 'bldLod2';
  const geo = attachCpuDropOnUpload(new THREE.PlaneGeometry(10, 10, 96, 96));
  geo.userData.noCold = true;
  const rail = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial(), 1);
  rail.material.userData.patchKey = 'krl';
  const alias = new THREE.Mesh(geo, rail.material);
  scene.add(sky, rail, alias);
  const store = createGeometryColdStore({scene, state:{cam, presentationReady:false}, OVERVIEW_SKYLINE:[sky],
    uploadArchitecture(m) {
      uploads.push(m);
      for (const a of [...Object.values(m.geometry.attributes), m.geometry.index]) a.onUploadCallback();
      return true;
    }}, {maxStageCountPerFrame:1});
  t.after(() => store.dispose());
  store.scan();
  store.update(1);
  assert.deepEqual(uploads, [sky]);
  store.update(2);
  store.scan();
  store.update(3);
  assert.deepEqual(uploads, [sky, rail]);
  assert.equal(store.getStats().permanentMB, 0.4);
  assert.equal(store.getStats().gpuMB, 0.4);
  assert.equal(geo.attributes.position.array, null);
  geo.dispose();
  assert.equal(store.getStats().gpuMB, 0);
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

test('mobile jump frees the old view before the new draw even across many small buffers', t => {
  const previous = globalThis.Worker;
  globalThis.Worker = class { postMessage() {} terminate() {} };
  t.after(() => { if (previous) globalThis.Worker = previous; else delete globalThis.Worker; });
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-80,80,80,-80,1,1000);
  const make = x => {
    const g = new THREE.BoxGeometry(4,4,4);
    g.setAttribute('payload', new THREE.BufferAttribute(new Uint8Array(1048576), 1));
    const mesh = new THREE.Mesh(attachCpuDropOnUpload(g));
    mesh.position.x = x;
    scene.add(mesh);
    return mesh;
  };
  const old = Array.from({length:26},()=>make(0));
  const next = Array.from({length:20},()=>make(4000));
  const store = createGeometryColdStore({scene,state:{cam},CFG:{mobileLite:true}}, {gpuBudgetBytes:32*1048576});
  t.after(()=>store.dispose());
  store.scan();
  const upload = mesh => {
    const e = store.residency(mesh);
    e.blob = [new ArrayBuffer(8)];
    for (const a of e.attrs) a.onUploadCallback();
  };
  cam.position.z = 100;
  cam.updateMatrixWorld();
  old.forEach(upload);
  assert.ok(store.gpuBytes >= 26*1048576, 'the draw must be counted before the next update');
  cam.position.x = 4000;
  cam.updateMatrixWorld();
  store.update(1);
  next.forEach(upload);
  assert.ok(store.gpuBytes <= store.gpuBudgetBytes);
  assert.ok(next.every(m=>store.residency(m).gpu));
  assert.ok(old.some(m=>store.residency(m).gpu), 'preserve reusable capacity outside the new view');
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
