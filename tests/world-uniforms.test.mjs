import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector4 } from 'three';
import { cacheWorldUniforms, installWorldUniformCache } from '../src/engine/world-uniforms.js';

test('direct shadow draws discover the linked program without forcing compilation', () => {
  let writes = 0;
  const u = { id: 'uDeckCut', size: 2, type: 0x8b52, setValue() { writes++; } };
  const values = new Float32Array(8);
  const renderer = {
    properties: new WeakMap(),
    renderBufferDirect(camera, scene, geo, material) {
      this.properties.set(material, { uniformsList: [u] });
      u.setValue(null, values);
    },
  };
  installWorldUniformCache(renderer);
  // First draw discovers the uniform, the next actually seeds its snapshot.
  for (const [value, expected] of [[0, 1], [0, 2], [0, 2], [1, 3], [1, 3]]) {
    values[5] = value;
    renderer.renderBufferDirect(null, null, null, {});
    assert.equal(writes, expected);
  }
});

test('world arrays track the last upload per program across materials, in-place edits and relinks', () => {
  const calls = [];
  function location() {
    return {
      type: 0x8b52, size: 2, id: 'uDeckCut',
      setValue(gl, value) { calls.push([this, Array.from(value)]); },
    };
  }
  const a = location(), b = location();
  const renderer = { properties: new WeakMap() }, first = {}, second = {};
  cacheWorldUniforms.call(first, renderer);
  renderer.properties.set(first, { uniformsList: [a] });
  renderer.properties.set(second, { uniformsList: [a] });
  cacheWorldUniforms.call(first, renderer);
  cacheWorldUniforms.call(second, renderer);
  const v = new Float32Array(8);
  a.setValue(null, v);
  a.setValue(null, v.slice());
  v[7] = 2;
  a.setValue(null, v);
  a.setValue(null, v);
  a.setValue(null, new Float32Array(8));
  renderer.properties.set(first, { uniformsList: [b] });
  cacheWorldUniforms.call(first, renderer);
  b.setValue(null, new Float32Array(8));
  b.setValue(null, new Float32Array(8));
  assert.deepEqual(calls.map(([u, data]) => [u === a, data[7]]), [[true, 0], [true, 2], [true, 0], [false, 0]]);
});

test('blast vectors update at float precision and unknown layouts never reuse stale state', () => {
  const calls = [];
  const u = { id: 'uBlastDir', type: 0x8b52, size: 2, setValue(gl, data) { calls.push(data.slice()); } };
  const other = { ...u, id: 'unrelated' };
  cacheWorldUniforms.call({}, { properties: { get: () => ({ uniformsList: [u, other] }) } });
  const v = [new Vector4(), new Vector4()];
  u.setValue(null, v);
  u.setValue(null, v);
  v[1].z = 0.1;
  u.setValue(null, v);
  u.setValue(null, v);
  u.setValue(null, new Float32Array(4));
  u.setValue(null, v);
  assert.equal(calls.length, 4);
  assert.equal(calls[1][6], Math.fround(0.1));
  other.setValue(null, v);
  other.setValue(null, v);
  assert.equal(calls.length, 6);
});
