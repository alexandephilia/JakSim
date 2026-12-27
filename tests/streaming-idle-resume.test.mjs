import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { createPredictiveWorldStreamer, REGION_STATE } from '../src/core/world-streamer.js';
import { createGeometryColdStore } from '../src/world/geometry-cold-store.js';
import { attachCpuDropOnUpload } from '../src/world/tile-stream-manager.js';

const drain = () => new Promise(resolve => setImmediate(resolve));
const regions = [
  { id: 'a', bundle: 'one', cx: 0, cz: 0, r: 20, tasks: ['a1', 'a2'] },
  { id: 'b', bundle: 'two', cx: 4000, cz: 0, r: 20, tasks: ['b1'] },
];

function fixture(options = {}) {
  const built = [], loads = [], flushed = [], released = [];
  const s = createPredictiveWorldStreamer({
    regions,
    loadBundle: async key => {
      loads.push(key);
      return regions.find(r => r.bundle === key).tasks.map(t => [t, () => built.push(t)]);
    },
    getBuildField: () => ({ holdRegionBox() {}, releaseRegionBox: x => released.push(x) }),
    buildTask: async (_, name, fn) => fn(),
    flushSubzone: async (id, last) => flushed.push([id, last]),
    ...options,
  });
  s.armPendingRegions();
  return { s, built, loads, flushed, released };
}

test('idle waits out zoom, fetches only JS; explicit requests still complete exactly once', async () => {
  const { s, built, loads, flushed } = fixture({ idlePrefetch: true });
  s.update(2000, 0, 3, 1000);
  s.update(2000, 0, 2, 1700);
  s.update(2000, 0, 2, 1800);
  assert.deepEqual(loads, []);
  for (let i = 0; i < 40; i++) {
    s.update(2000, 0, 2, 1900 + i * 100);
    await drain();
  }
  assert.deepEqual(loads, ['one', 'two']);
  assert.deepEqual(built, []);
  s.requestRegion('one', true);
  s.requestRegion('one', true);
  await drain();
  assert.deepEqual(built, ['a1', 'a2']);
  assert.deepEqual(flushed, [['a', false]]);
  assert.equal(s.allDone(), false);
});

test('memLean cannot build early on async bundle resolution or zoom settle', async () => {
  const { s, built } = fixture({ memLean: true });
  s.update(0, 0, 2, 1000);
  await drain();
  s.update(0, 0, 3, 1650);
  s.update(0, 0, 3, 2299);
  await drain();
  assert.deepEqual(built, []);
  s.update(0, 0, 3, 2300);
  await drain();
  assert.deepEqual(built, ['a1', 'a2']);
});

for (const pauseAt of ['before emission', 'after emission']) {
  test('reversal ' + pauseAt + ': checkpoint, pivot and resume without duplicate emit/flush', async () => {
    let resume, completed = 0;
    const gate = new Promise(resolve => { resume = resolve; });
    const { s, built, flushed, released } = fixture({
      buildTask: async (_, name, fn) => {
        if (name === 'a1' && pauseAt === 'before emission') await gate;
        fn();
        if (name === 'a1' && pauseAt === 'after emission') await gate;
      },
      onAllResident: () => { completed++; },
    });
    s.update(0, 0, 3, 1000);
    await drain();
    s.update(4000, 0, 3, 1100);
    resume();
    await drain();
    assert.deepEqual(built, pauseAt === 'before emission' ? ['b1'] : ['a1', 'b1']);
    assert.deepEqual(released, [3980]);
    assert.equal(s.getRegionState('a'), REGION_STATE.BUNDLE_READY);
    assert.equal(completed, 0);
    s.update(0, 0, 3, 1200);
    await drain();
    assert.deepEqual([...built].sort(), ['a1', 'a2', 'b1']);
    assert.deepEqual(flushed, [['b', false], ['a', true]]);
    assert.deepEqual(released, [3980, -20]);
    assert.equal(completed, 1);
  });
}

test('reversing the camera during a disk spill cannot detach the pending file or leak it on removal', async t => {
  const prevWorker = globalThis.Worker;
  const storage = Object.getOwnPropertyDescriptor(navigator, 'storage');
  const pending = Promise.withResolvers();
  const files = new Map();
  const dir = {
    getFileHandle: async key => ({
      createWritable: async () => ({
        write: async data => files.set(key, await new Blob([data]).arrayBuffer()),
        close: async () => {},
      }),
    }),
    removeEntry: async key => files.delete(key),
  };
  Object.defineProperty(navigator, 'storage', { configurable: true, value: { getDirectory: () => pending.promise } });
  globalThis.Worker = class { postMessage() {} terminate() {} };
  t.after(() => {
    if (prevWorker) globalThis.Worker = prevWorker; else delete globalThis.Worker;
    if (storage) Object.defineProperty(navigator, 'storage', storage); else delete navigator.storage;
  });
  const scene = new T.Scene();
  const store = createGeometryColdStore({ scene, state: {} });
  t.after(() => store.dispose());
  const meshes = [0, 1].map(() => new T.Mesh(attachCpuDropOnUpload(new T.BoxGeometry())));
  for (const mesh of meshes) { mesh.position.x = 10000; scene.add(mesh); }
  store.scan();
  for (const mesh of meshes) {
    const e = store.residency(mesh);
    e.arrays = false;
    e.blob = [Uint8Array.of(7, 8).buffer, Uint8Array.of(9).buffer];
    e.blobBytes = 3;
  }
  assert.equal(store.spillColdBlobsToOpfs(), 6);
  const e = store.residency(meshes[0]);
  structuredClone(e.blob, { transfer: e.blob });
  e.blob = null;
  meshes[1].geometry.dispose();
  pending.resolve({ getDirectoryHandle: async () => dir });
  await drain();
  assert.equal(files.size, 1);
  assert.deepEqual([...new Uint8Array(files.get(e.opfsKey))], [2,0,0,0,2,0,0,0,1,0,0,0,7,8,9]);
});

test('camera reversal drops outstanding disk reads before dispatch and keeps a single disk backup', async t => {
  const prevWorker = globalThis.Worker;
  const storage = Object.getOwnPropertyDescriptor(navigator, 'storage');
  const pending = Promise.withResolvers();
  let reads = 0, unpacks = 0, epoch = 1;
  const dir = {
    getFileHandle: async () => ({
      getFile: async () => ({ arrayBuffer: () => {
        reads++;
        return reads === 1 ? pending.promise : new Uint32Array([1,4,42]).buffer;
      } }),
    }),
    removeEntry: async () => {},
  };
  Object.defineProperty(navigator, 'storage', { configurable: true, value: { getDirectory: async () => ({ getDirectoryHandle: async () => dir }) } });
  globalThis.Worker = class {
    postMessage(msg) {
      unpacks++;
      queueMicrotask(() => this.onmessage({ data: { id: msg.id, ok: true, bufs: [new ArrayBuffer(36)], srcBufs: msg.bufs } }));
    }
    terminate() {}
  };
  t.after(() => {
    if (prevWorker) globalThis.Worker = prevWorker; else delete globalThis.Worker;
    if (storage) Object.defineProperty(navigator, 'storage', storage); else delete navigator.storage;
  });
  const scene = new T.Scene(), cam = new T.OrthographicCamera(-50,50,50,-50,0.1,500);
  const store = createGeometryColdStore({ scene, state: { cam },
    worldStreamer: { getKinematics: () => ({ epoch, leadR: 0, hysteresisR: 50 }) } },
    { ramBlobBudgetBytes: 8 * 1048576 });
  t.after(() => store.dispose());
  const geo = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute([0,0,0, 0,1,0, 1,0,0],3));
  const mesh = new T.Mesh(attachCpuDropOnUpload(geo, false));
  scene.add(mesh);
  store.scan();
  const e = store.residency(mesh);
  Object.assign(e, { arrays: false, opfsKey: 'disk', blobBytes: 9 * 1048576 });
  const visit = x => {
    cam.position.set(x,0,100); cam.updateMatrixWorld(true);
    store.update(++epoch);
  };
  visit(0);
  await drain();
  assert.equal(reads, 1);
  visit(4000);
  pending.resolve(new Uint32Array([1,4,42]).buffer);
  await drain();
  assert.equal(unpacks, 0);
  assert.equal(store.getStats().codecBytes, 0);
  assert.equal(store.getStats().staleDropped, 1);
  visit(0);
  await drain();
  assert.equal(unpacks, 1);
  assert.equal(e.blob, null);
  assert.equal(e.opfsKey, 'disk');
  assert.ok(e.staged);
});

test('offscreen codec jobs plateau; revisit warms from the same immutable blob', async t => {
  const original = globalThis.Worker;
  t.after(() => { if (original) globalThis.Worker = original; else delete globalThis.Worker; });
  globalThis.Worker = class {
    postMessage(msg, transfer) {
      const data = structuredClone(msg, { transfer });
      queueMicrotask(() => this.onmessage({ data: { id: data.id, ok: true, bufs: data.bufs, srcBufs: data.op === 'unpack' ? data.bufs.map(b=>b.slice(0)) : null } }));
    }
    terminate() {}
  };
  const scene = new T.Scene();
  const cam = new T.OrthographicCamera(-100, 100, 100, -100, 0.1, 500);
  const w = createPredictiveWorldStreamer();
  const cur = { x: 0, z: 0, zoom: 3 };
  const store = createGeometryColdStore({ scene, state: { cam }, CAM: { cur }, worldStreamer: w });
  t.after(() => store.dispose());
  for (const x of [900, 1500]) {
    const geo = new T.BoxGeometry(10, 10, 10);
    attachCpuDropOnUpload(geo, false);
    const m = new T.Mesh(geo);
    m.position.x = x;
    scene.add(m);
  }
  store.scan();
  let frame = 0;
  async function visit(x, n) {
    cam.position.set(x, 0, 100);
    cam.updateMatrixWorld(true);
    cur.x = x;
    for (let i = 0; i < n; i++) {
      w.updateKinematics(x, 0, 3, ++frame * 16);
      store.update(frame);
      await drain();
    }
  }
  await visit(0, 120);
  assert.equal(store.getStats().packs, 2);
  assert.equal(store.getStats().warms, 0);
  await visit(900, 3);
  assert.equal(store.getStats().staged, 1);
  await visit(0, 20);
  assert.equal(store.getStats().cold, 2);
  await visit(900, 3);
  assert.equal(store.getStats().staged, 2);
  assert.equal(store.getStats().packs, 2);
});
