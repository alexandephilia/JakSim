import assert from 'node:assert/strict';
import test from 'node:test';
import { OrthographicCamera } from 'three';
import { createFacadeRegistrar, nearestCentralTask } from '../src/world/landmark-demand.js';
import { getCentralLandmarkTasks } from '../src/world/landmarks/stage1-central.js';

function cameraAt(x, z) {
  const cam = new OrthographicCamera(-300, 300, 300, -300, 1, 5000);
  cam.up.set(0, 0, -1);
  cam.position.set(x, 1000, z);
  cam.lookAt(x, 0, z);
  cam.updateMatrixWorld();
  return cam;
}

test('Monas idle leaves southern geometry pending, with site exclusions registered before streaming', () => {
  const ctx = { state: { EXTRA_TREES: [] }, REC: { p: [], a: [] }, getB: () => null };
  const pending = [];
  const initial = getCentralLandmarkTasks(ctx, pending);
  assert.ok(initial.some(([id]) => id === 'monasParkBI'));
  assert.ok(ctx.CUSTOM_NO_TREE_RECTS.length);
  const pick = (x, z, zoom) => nearestCentralTask(pending, x, z, zoom, cameraAt(x, z));
  assert.equal(pick(-42, -910, 1.5), -1);
  assert.equal(pick(-300, 2100, 0.3), -1);
  const index = pick(-300, 2100, 1.5);
  assert.equal(pending[index].name, 'dukuhAtasKotaBni');
  pending.splice(index, 1);
  assert.equal(pick(-300, 2100, 1.5), -1);
});

test('nearby facade callbacks run in registration order when their cell is mounted', () => {
  const ctx = {
    addDet: (id, build) => build({ cx: 5, cz: 50, r: { id, _bb: [0, 45, 10, 55] } }),
  };
  const pending = [], built = [];
  const register = createFacadeRegistrar(ctx, pending, 'hotels');
  register('osm', site => built.push(site.r.id + '-shell'));
  register('osm', site => built.push(site.r.id + '-detail'));
  assert.equal(pending.length, 1);
  assert.equal(built.length, 0);
  assert.deepEqual(pending[0].bounds, [0, 10, 45, 55]);
  pending.pop().build();
  assert.deepEqual(built, ['osm-shell', 'osm-detail']);
});
