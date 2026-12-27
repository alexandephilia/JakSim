import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createFaceStream, runFlush } from '../src/world/arch/face-stream.js';
import { computeFaceMask } from '../src/workers/face-mask.js';
import { cleanCoplanarAndInternalFaces as reference } from './fixtures/face-dedup-reference.mjs';

test('an interrupted flush releases its generator on frame and worker rejection', async () => {
  for (const source of ['frame', 'worker']) {
    let closed = false;
    const fail = () => Promise.reject(new Error(source));
    function* flush() {
      try {
        yield source === 'worker' ? fail() : undefined;
        assert.fail('must not publish a partial batch');
      } finally {
        closed = true;
      }
    }
    await assert.rejects(runFlush(flush(), fail, 0), { message: source });
    assert.ok(closed);
  }
});

function fixture() {
  const groups = new Map();
  for (let id = 0; id < 12; id++) {
    const parts = [];
    for (let i = 0; i < 32; i++) {
      const geo = new THREE.BoxGeometry().translate(i % 13, i % 2, 0).toNonIndexed();
      geo.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(108).fill(i), 3, true));
      parts.push({ fid: id, geo, roleRank: (i + id) % 6 });
    }
    groups.set(id, parts);
  }
  return groups;
}

function run(stream) {
  const groups = fixture(), parts = [...groups.values()].flat();
  const expected = [...fixture().values()].flat();
  const ref = reference(expected);
  return runFlush(stream.clean(groups), () => {}, 0).then(stats => {
    assert.deepEqual(stats, ref);
    assert.ok(stats.trisRemoved > 0);
    for (let i = 0; i < parts.length; i++) {
      const attrs = parts[i].geo.attributes;
      for (const [key, attr] of Object.entries(expected[i].geo.attributes)) {
        assert.deepEqual(attrs[key].array, attr.array);
        assert.equal(attrs[key].normalized, attr.normalized);
      }
    }
  });
}

test('worker transfer preserves feature isolation, triangle order and non-position attributes', async () => {
  let terminated = 0;
  const ctx = { _bootCleanups: [] };
  const stream = createFaceStream(ctx, () => ({
    postMessage(data, transfer) {
      const packet = structuredClone(data, { transfer });
      assert.equal(data.positions.byteLength, 0);
      const result = computeFaceMask(packet);
      queueMicrotask(() => this.onmessage({ data: { ...result, id: data.id } }));
    },
    terminate() { terminated++; },
  }));
  await run(stream);
  assert.equal(stream.stats.batches, 1);
  assert.equal(stream.stats.fallbacks, 0);
  ctx._bootCleanups[0]();
  stream.dispose();
  assert.equal(terminated, 1);
});

test('worker loss after transfer, startup failure and disposal fall back on the original geometry', async () => {
  for (const mode of ['startup', 'post', 'crash', 'dispose', 'short', 'corrupt']) {
    const stream = createFaceStream({}, () => {
      if (mode === 'startup') throw new Error('no worker');
      return {
        postMessage(data, transfer) {
          if (mode === 'post') throw new Error('transfer failed');
          const packet = structuredClone(data, { transfer });
          queueMicrotask(() => {
            if (mode === 'dispose') stream.dispose();
            else if (mode === 'short') this.onmessage({ data: { id: data.id, mask: new Uint8Array(1) } });
            else if (mode === 'corrupt') {
              const result = computeFaceMask(packet);
              result.mask[0] = 2;
              this.onmessage({ data: { ...result, id: data.id } });
            }
            else this.onerror(new Error('lost worker'));
          });
        },
        terminate() {},
      };
    });
    await run(stream);
    assert.equal(stream.stats.fallbacks, 1, mode);
    assert.equal(stream.stats.batches, 0, mode);
  }
});
