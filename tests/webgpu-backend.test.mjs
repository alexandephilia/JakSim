import assert from 'node:assert/strict';
import test from 'node:test';
import { createRenderBackend } from '../src/engine/render-backend.js';
import { createResourceRegistry } from '../src/core/resource-registry.js';

const scope = () => createResourceRegistry().createScope('effects');
const optIn = '?backend=webgpu';

test('WebGL2 and unknown backend names never request a device or load WebGPU', () => {
  for (const query of ['', '?backend=auto', '?backend=webgl2', '?debug=webgpu']) {
    let calls = 0;
    const backend = createRenderBackend(query, { requestAdapter: () => calls++ }, () => calls++);
    assert.equal(backend.prepareMotes(scope()), null);
    assert.equal(backend.drawMotes([{}]), null);
    assert.equal(calls, 0);
    assert.equal(backend.audit().state, 'default');
  }
});

test('adapter denied, device denied and shader rejection preserve the original draw path', async () => {
  for (const failure of ['adapter', 'device', 'shader']) {
    let destroyed = 0;
    const gpu = { requestAdapter: () => failure === 'adapter' ? null : {
      requestDevice() {
        if (failure === 'device') throw new Error('device denied');
        return { lost: new Promise(() => {}), addEventListener() {}, destroy() { destroyed++; } };
      },
    } };
    const backend = createRenderBackend(optIn, gpu, () => ({
      createMotePass() { throw new Error('shader rejected'); },
    }));
    const owner = scope();
    await backend.prepareMotes(owner);
    assert.equal(backend.audit().state, 'fallback');
    assert.match(backend.audit().reason, new RegExp(failure));
    assert.equal(backend.drawMotes([{}]), null);
    owner.dispose();
    assert.equal(destroyed, failure === 'shader' ? 1 : 0);
  }
});

test('scope disposal racing initialization cannot resurrect an orphan renderer', async () => {
  let start, finish;
  const started = new Promise(resolve => { start = resolve; });
  const ready = new Promise(resolve => { finish = resolve; });
  let destroyed = 0, disposed = 0;
  const device = { lost: new Promise(() => {}), addEventListener() {}, destroy() { destroyed++; } };
  const backend = createRenderBackend(optIn, { requestAdapter: () => ({ requestDevice: () => device }) },
    () => ({ createMotePass() { start(); return ready; } }));
  const owner = scope();
  const init = backend.prepareMotes(owner);
  assert.equal(backend.prepareMotes(owner), init);
  await started;
  owner.dispose();
  finish({ dispose() { disposed++; } });
  await init;
  assert.equal(backend.audit().state, 'disposed');
  assert.deepEqual([destroyed, disposed], [1, 1]);
});

test('idle frames skip dispatch; failed submission falls back synchronously and only releases once', async () => {
  let draws = 0, disposed = 0, destroyed = 0;
  const device = { lost: new Promise(() => {}), addEventListener() {}, destroy() { destroyed++; } };
  const backend = createRenderBackend(optIn, { requestAdapter: () => ({ requestDevice: () => device }) },
    () => ({ createMotePass: () => ({
      draw() { draws++; throw new Error('submit'); }, dispose() { disposed++; },
    }) }));
  const owner = scope();
  await backend.prepareMotes(owner);
  assert.equal(backend.drawMotes([]), null);
  assert.equal(backend.audit().state, 'ready');
  assert.equal(backend.drawMotes([{}]), null);
  assert.equal(backend.audit().motes, 'webgl2');
  assert.equal(backend.drawMotes([{}]), null);
  owner.dispose();
  assert.deepEqual([draws, disposed, destroyed], [1, 1, 1]);
});

test('native mode exclusive lifecycle, multi-bake capture handoff and zero bridgeBytes on fallback', async () => {
  let loseDevice, captured = null, disposed = 0, destroyed = 0, failPresent = false;
  const device = {
    lost: new Promise(resolve => { loseDevice = resolve; }),
    addEventListener() {},
    destroy() { destroyed++; },
  };
  const gpu = { requestAdapter: () => ({ requestDevice: () => device }) };
  const backend = createRenderBackend('?backend=webgpu-native&split=1', gpu, () => ({
    createNativeCity(_dev, _owner, surface) {
      captured = surface;
      return {
        present() {
          if (failPresent) throw new Error('boom');
          return 2;
        },
        damage() {},
        emitDebris() {},
        reset() {},
        dispose() { disposed++; },
        audit: () => ({ frames: 1 }),
      };
    },
  }));
  assert.equal(backend.native, true);
  assert.equal(backend.enabled, false);
  assert.equal(backend.isExclusive(), false);
  const envData = new Uint8Array(16), luData = new Uint8Array(16);
  backend.captureSurface({
    env: { data: envData, width: 2, height: 2 },
    lu: { data: luData, width: 2, height: 2 },
    dem: { data: new Uint8Array(4), width: 1, height: 1 }, // placeholder ignored
  });
  const resources = createResourceRegistry();
  backend.present({ resources });
  assert.equal(backend.isExclusive(), false); // still loading
  await new Promise(r => setImmediate(r));
  assert.equal(backend.state, 'ready');
  assert.equal(backend.isExclusive(), true);
  assert.equal(backend.audit().scene, 'webgpu-native');
  assert.equal(captured?.env?.data, envData);
  assert.equal(captured?.lu?.data, luData);
  assert.equal(captured?.dem, null);

  backend.setSplit(0.5);
  assert.equal(backend.isExclusive(), false);
  assert.equal(backend.audit().scene, 'split');

  backend.setSplit(1);
  backend.present({ resources });
  assert.equal(backend.audit().dispatches, 2);
  assert.equal(backend.audit().bridgeBytes, 0);
  assert.equal(backend.isExclusive(), true);

  // Device loss immediately drops exclusive mode so WebGL2 resumes rendering.
  loseDevice({ message: 'simulated loss' });
  await new Promise(r => setImmediate(r));
  assert.equal(backend.state, 'fallback');
  assert.equal(backend.isExclusive(), false);
  assert.equal(backend.audit().scene, 'webgl2');
  assert.equal(backend.audit().bridgeBytes, 0);
  assert.deepEqual([disposed, destroyed], [1, 1]);

  // Synchronous present throw also falls back cleanly and releases once.
  const b2 = createRenderBackend('?backend=webgpu-native&split=1', {
    requestAdapter: () => ({ requestDevice: () => ({ lost: new Promise(() => {}), addEventListener() {}, destroy() {} }) }),
  }, () => ({
    createNativeCity: () => ({ present() { throw new Error('present fail'); }, dispose() {}, reset() {} }),
  }));
  const r2 = createResourceRegistry();
  b2.present({ resources: r2 });
  await new Promise(r => setImmediate(r));
  assert.equal(b2.isExclusive(), true);
  b2.present({ resources: r2 });
  assert.equal(b2.state, 'fallback');
  assert.equal(b2.isExclusive(), false);
});
