import test from 'node:test';
import assert from 'node:assert/strict';
import { Mesh, OrthographicCamera, Scene } from 'three';
import { packSkyline, restoreSkyline } from '../src/world/skyline-backing.js';
import { SkyGB } from '../src/world/buildings/overview-skyline.js';
import { createArchitectureLOD } from '../src/world/buildings/architecture-lod.js';
import { createGeometryColdStore } from '../src/world/geometry-cold-store.js';
import { attachCpuDropOnUpload } from '../src/world/tile-stream-manager.js';
import { pickEvictions } from '../src/core/geo-codec.js';

function city() {
  const sky = new SkyGB();
  for (let i = 0; i < 520; i++) {
    const x = (i % 26) * 12, z = Math.floor(i / 26) * 14;
    const ring = [[x,z],[x+9,z],[x+9,z+11],[x,z+11]];
    sky.id(i / 531, i % 8);
    sky.owners.push(sky._cnt, i + 65530);
    sky.addWalls(ring, -0.15, 12, i, 21, 42, 3, 4, 5, 6);
    sky.addFlatCap([ring], 12, 72, 31, 11, 2, 4, 5, 6);
  }
  return sky.build();
}

test('skyline replay is byte exact including float bits, long runs, and damage IDs above 65535', () => {
  const g = city();
  const attrs = Object.values(g.attributes);
  const originals = attrs.map(a => a.array);
  new Uint32Array(originals[0].buffer).set([0x80000000, 0x7fc00001, 0, 0x7fc00002]);
  const backing = packSkyline(attrs, g.attributes.position);
  assert.ok(backing.bytes < originals.reduce((n,a) => n + a.byteLength, 0) / 3);
  for (const a of attrs) a.array = null;
  restoreSkyline(backing, attrs, originals.map(a => a.constructor));
  attrs.forEach((a,i) => assert.deepEqual(new Uint8Array(a.array.buffer), new Uint8Array(originals[i].buffer)));
});

test('mobile jump restores a parked skyline without waiting on codec or retaining its GPU buffers', t => {
  const previous = globalThis.Worker;
  globalThis.Worker = class { postMessage() { assert.fail('unexpected codec job'); } terminate() {} };
  t.after(() => { if (previous) globalThis.Worker = previous; else delete globalThis.Worker; });
  const scene = new Scene(), cam = new OrthographicCamera(-200,200,200,-200,1,2000);
  const ctx = { scene, state:{cam}, SX0:0, SZ0:0, CFG:{mobileLite:true} };
  const store = ctx.coldStore = createGeometryColdStore(ctx);
  t.after(() => store.dispose());
  const lod = createArchitectureLOD(ctx);
  const far = new Mesh(attachCpuDropOnUpload(city()));
  far.userData.unit = 'bldLod2';
  lod.register('0,0', 'far', far);
  scene.add(far);
  store.scan();
  const entry = store.residency(far);
  const draw = (x, frame) => {
    cam.position.set(x,500,210);
    cam.lookAt(x,0,210);
    cam.updateMatrixWorld();
    store.update(frame);
    lod.commit(false,false,x,210,100,()=>true);
  };
  draw(5000, 10);
  assert.ok(!entry.arrays && entry.skyline);
  draw(210, 11);
  assert.ok(entry.arrays && far.visible && lod.canPresent());
  for (const attr of entry.attrs) attr.onUploadCallback();
  draw(210, 12);
  assert.ok(!entry.arrays && entry.gpu);
  assert.equal(pickEvictions([entry],entry.bytes,0,12,0).length, 0);
  draw(5000, 13);
  assert.equal(pickEvictions([entry],entry.bytes,0,500)[0],entry);
  scene.remove(far);
  draw(210, 14);
  assert.equal(store.getStats().cpuMB,0);
  assert.equal(store.getStats().overviewMB,0);
});
