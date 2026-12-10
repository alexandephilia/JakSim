import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { attachCpuDropOnUpload } from '../src/world/tile-stream-manager.js';
import { isGiantSplitCandidate } from '../src/world/spatial-split.js';

// Boot packing: meshes far from the opening view are compressed while the city is still being built (the
// iPhone boot peak), meshes near it keep their arrays for the first frame, and it stops once update() runs.

class FakeWorker {
  static last = null;
  constructor() { this.q = []; FakeWorker.last = this; }
  postMessage(msg) { this.q.push(msg); }
  flush() {
    const q = this.q; this.q = [];
    for (const m of q) this.onmessage({ data: { id: m.id, ok: true, bufs: m.bufs.map(b => b.slice(0)) } });
  }
  terminate() {}
}

async function makeStore(opts = {}) {
  globalThis.Worker = FakeWorker;
  const { createGeometryColdStore } = await import('../src/world/geometry-cold-store.js');
  const scene = new THREE.Scene();
  const ctx = { scene, state: {}, U: {}, CFG: {} };
  const store = createGeometryColdStore(ctx, opts);
  assert.ok(store, 'cold store unavailable in this Node (needs CompressionStream)');
  return { store, scene, ctx, worker: FakeWorker.last };
}

const meshAt = (x, z, seg = 8) => {
  const g = new THREE.BoxGeometry(10, 10, 10, seg, seg, seg);
  attachCpuDropOnUpload(g, false);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial());
  m.position.set(x, 0, z); m.updateMatrixWorld();
  return m;
};

test('boot packing compresses far meshes and keeps the opening view raw', async () => {
  const { store, scene, worker } = await makeStore();
  const near = meshAt(100, 0), far = meshAt(5000, 0), far2 = meshAt(-4000, 3000);
  scene.add(near, far, far2);
  store.scan();
  assert.equal(store.bootPack(0, 0, 1500), 2);
  worker.flush();
  assert.ok(near.geometry.attributes.position.array, 'mesh in the opening view lost its arrays');
  assert.equal(far.geometry.attributes.position.array, null);
  assert.equal(far2.geometry.attributes.position.array, null);
  assert.equal(store.getStats().packs, 2);
});

test('boot packing refills from worker replies within the in-flight cap, and stops when update() runs', async () => {
  const { store, scene, ctx, worker } = await makeStore({ maxInFlightBytes: 1 });
  const far = [meshAt(5000, 0), meshAt(5200, 0), meshAt(5400, 0), meshAt(9000, 0)];
  scene.add(...far);
  store.scan();
  assert.equal(store.bootPack(0, 0, 1500), 1, 'cap of one job in flight');
  worker.flush(); // reply dispatches the next pack on its own
  assert.equal(worker.q.length, 1);
  worker.flush();
  assert.equal(store.getStats().packs, 2);
  const cam = new THREE.PerspectiveCamera(50, 1, 1, 5000);
  cam.position.set(0, 400, 0); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
  ctx.state.cam = cam; ctx.CAM = { cur: { x: 0, z: 0, zoom: 1 } };
  store.update(1); // frame loop started: boot anchor is dropped
  const queued = worker.q.length;
  worker.flush();
  assert.ok(worker.q.length <= queued, 'boot pump kept dispatching after the frame loop took over');
});

test('scan(skip) leaves giant split candidates raw for the splitter', async () => {
  const { store, scene } = await makeStore({ maxRadius: 1e9 });
  const tris = 16000, pos = new Float32Array(tris * 9);
  for (let t = 0; t < tris; t++) { const x = (t % 400) * 10 - 2000, z = Math.floor(t / 400) * 60 - 1200; pos.set([x, 0, z, x + 5, 0, z, x, 0, z + 5], t * 9); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  attachCpuDropOnUpload(g, false);
  const giant = new THREE.Mesh(g, new THREE.MeshBasicMaterial());
  scene.add(giant);
  assert.ok(isGiantSplitCandidate(giant));
  assert.equal(store.scan(isGiantSplitCandidate), 0);
  assert.equal(store.scan(), 1, 'skipped mesh must still be adoptable by a later plain scan');
});
