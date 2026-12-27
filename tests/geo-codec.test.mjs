import assert from 'node:assert/strict';
import test from 'node:test';
import { packBuffer, pickEvictions, unpackBuffer } from '../src/core/geo-codec.js';

test('a GPU burst releases one large hidden mesh without evicting active or irreplaceable buffers', () => {
  const entries = Array.from({ length: 40 }, (_, i) => ({ gpu: true, arrays: true, bytes: 1, last: i }));
  const large = { gpu: true, skyline: {}, bytes: 100, last: 100 };
  entries.push(large, ...[{ needed: true }, { pinned: true }, { busy: 'pack' }, { skyline: null }]
    .map(flags => ({ ...large, last: 0, bytes: 200, ...flags })));
  assert.deepEqual(pickEvictions(entries, 940, 850, 100, 0), [large]);
});

test('vertex data survives the at-rest codec byte for byte and repetitive attributes shrink', async () => {
  // 3000 box-like vertices: a constant per-material tuple (as aArchM is) next to varying positions.
  const pos = new Float32Array(9000), mat = new Float32Array(12000);
  for (let i = 0; i < 9000; i++) pos[i] = Math.fround(Math.sin(i * 12.9898) * 437.5);
  for (let i = 0; i < 3000; i++) mat.set([0.36, 0.24, 0.62, 170.95], i * 4);
  for (const src of [pos, mat]) {
    const packed = await packBuffer(src.buffer.slice(0));
    const back = new Float32Array(await unpackBuffer(packed));
    assert.deepEqual(back, src);
  }
  const packedMat = await packBuffer(mat.buffer.slice(0));
  assert.ok(packedMat.byteLength * 20 < mat.byteLength, `constant tuples must compress hard, got ${mat.byteLength} -> ${packedMat.byteLength}`);
  // Mutation proof: a truncated blob must not silently decode into a shorter mesh.
  await assert.rejects(unpackBuffer(packedMat.slice(0, packedMat.byteLength - 6)));
});

test('eviction frees the longest-unused restorable meshes first and never one that is on screen', () => {
  const MB = 1048576;
  const mk = (id, last, over = {}) => ({ id, gpu: true, blob: [new ArrayBuffer(8)], busy: null, pinned: false, bytes: 40 * MB, last, ...over });
  const frame = 1000;
  const entries = [mk('seen-now', 1000), mk('old', 100), mk('older', 50), mk('recent', 950), mk('no-copy', 10, { blob: null }), mk('restoring', 20, { busy: 'warm' }), mk('shared', 5, { pinned: true }), mk('cpu-only', 1, { gpu: false })];
  const total = 7 * 40 * MB;
  assert.deepEqual(pickEvictions(entries, total, total, frame), [], 'at budget: nothing to do');
  // 60 MB over budget: two 40 MB meshes go, oldest first.
  assert.deepEqual(pickEvictions(entries, total, total - 60 * MB, frame).map(e => e.id), ['older', 'old']);
  // However far over budget, only idle restorable GPU meshes are candidates.
  const all = pickEvictions(entries, total, 0, frame).map(e => e.id);
  assert.deepEqual(all, ['older', 'old']);
  for (const id of ['seen-now', 'recent', 'no-copy', 'restoring', 'shared', 'cpu-only']) assert.ok(!all.includes(id), `${id} must stay`);
  // Mutation proof: once 'recent' has been off screen long enough it becomes a candidate too.
  assert.deepEqual(pickEvictions(entries, total, 0, frame + 200).map(e => e.id), ['older', 'old', 'recent', 'seen-now']);
});
