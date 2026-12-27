import test from 'node:test';
import assert from 'node:assert/strict';
import { OrthographicCamera, Vector3 } from 'three';
import { gambirScene } from '../src/ui/gambir-scene.js';
import { createGambirDrawing, openingView } from '../src/ui/gambir-drawing.js';

const cfg = { yaw: Math.PI / 4, pitch: Math.atan(1 / Math.SQRT2), frustumH: 900, zoom: { start: 1.5 } };
const ring = [20, 40, 40, 40, 40, 60, 20, 60];
const rec = { a: [], r: [{ c: 'primary', p: [20, 40, 40, 60] }], l: [], b: [
  { r: [ring], h: 12, id: 'w1159084257' }, { r: [ring], h: 19, id: 'w201183532' },
  { r: [ring], siteRole: 'held' }, { r: [ring], siteRole: 'roof-child' }, { r: [ring], t: 'roof' }
], p: [{ id: 'w1158742900', r: [ring] }] };

test('opening samples admitted geometry in metres and leaves the source alone', () => {
  const before = structuredClone(rec);
  const s = gambirScene(rec, .5, [10, 20], cfg);
  assert.deepEqual(rec, before);
  assert.equal(s.blocks.length, 2);
  assert.ok(s.blocks.some(b => b.station && b.h === 19));
  assert.ok(s.blocks.some(b => b.monas));
  assert.ok(Math.abs(s.pivot[1] - Math.sqrt(50)) < 1e-8);
  assert.equal(s.paths[4].length, 1);
  assert.notEqual(s.paths[4][0], rec.r[0].p);
});

test('final projection matches the Three.js opening camera, including elevation', () => {
  const s = gambirScene(rec, .5, [10, 20], cfg);
  const v = openingView(s, 1, false);
  assert.ok(openingView(s, .2, false).height > v.height);
  assert.deepEqual(openingView(s, .2, true), v);
  const camera = new OrthographicCamera(-800, 800, 450, -450, 1, 20000);
  camera.zoom = cfg.zoom.start;
  camera.position.set(10 + 5000, 5000, 20 + 5000);
  camera.lookAt(10, 0, 20);
  camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  const projected = new Vector3(20, 19, 20).project(camera);
  const [, , x, z] = s.blocks.find(b => b.station).ring;
  assert.ok(Math.abs(x / (v.height * 8 / 9) - projected.x) < 1e-8);
  assert.ok(Math.abs((19 * v.cos - z * v.sin) / (v.height / 2) - projected.y) < 1e-8);
});

test('dense areas respect the mobile and desktop drawing budgets', () => {
  const dense = { ...rec, b: [...rec.b, ...Array.from({ length: 1300 }, () => ({ r: [ring], h: 6 }))] };
  for (const mobileLite of [true, false]) {
    const s = gambirScene(dense, .5, [10, 20], { ...cfg, mobileLite });
    assert.equal(s.blocks.length, mobileLite ? 420 : 950);
    assert.ok(s.blocks.some(b => b.station) && s.blocks.some(b => b.monas));
  }
});

test('drawing sleeps between progress updates and cancels pending work when hidden or stopped', t => {
  const oldPath = globalThis.Path2D;
  t.after(() => { if (oldPath) globalThis.Path2D = oldPath; else delete globalThis.Path2D; });
  globalThis.Path2D = class { moveTo() {} lineTo() {} closePath() {} };
  const pending = new Set();
  t.mock.method(globalThis, 'setTimeout', cb => { pending.add(cb); return cb; });
  t.mock.method(globalThis, 'clearTimeout', cb => pending.delete(cb));
  const drain = () => {
    let passes = 0;
    for (const fn of pending) { assert.ok(++passes < 100); pending.delete(fn); fn(); }
  };
  let paints = 0;
  const g = new Proxy({ fillRect: () => paints++, createRadialGradient: () => ({ addColorStop() {} }) },
    { get: (obj, key) => obj[key] ?? (() => {}) });
  const canvas = { getContext: () => g };
  const send = createGambirDrawing({ canvas, scene: gambirScene(rec, .5, [10, 20], cfg),
    progress: .4, paused: true, size: [800, 600, 1] }, () => {});
  assert.equal(paints, 0);
  send({ t: 'resume' }); drain();
  assert.ok(paints > 1);
  const count = paints;
  send({ t: 'progress', progress: .7 }); send({ t: 'pause' }); drain();
  assert.equal(paints, count);
  send({ t: 'resume', size: [320, 640, 1] }); drain();
  assert.equal(canvas.width, 320);
  assert.ok(paints > count);
  send({ t: 'finish' });
  assert.equal(pending.size, 0);
  send({ t: 'resize', size: [640, 320, 1] }); send({ t: 'stop' });
  assert.equal(pending.size, 0);
});
