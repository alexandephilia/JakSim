import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { chromium } from 'playwright';

const options = { skip: !process.env.JAKSIM_WEBGPU_CHROME, timeout: 60000 };

async function gpuPage(t) {
  const browser = await chromium.launch({ executablePath: process.env.JAKSIM_WEBGPU_CHROME });
  t.after(() => browser.close());
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => {
    if (m.type() === 'error' || /INVALID_|WebGPU.*error/i.test(m.text())) errors.push(m.text());
  });
  await page.route('**/*', async route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/') return route.fulfill({ contentType: 'text/html', body:
      `<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js",
        "three/webgpu":"/node_modules/three/build/three.webgpu.js","three/tsl":"/node_modules/three/build/three.tsl.js"}}</script>` });
    if (!/^\/(src|node_modules\/three\/build)\/.*\.js$/.test(path)) return route.abort();
    return route.fulfill({ contentType: 'text/javascript', body: await readFile(new URL('..' + path, import.meta.url)) });
  });
  await page.goto('https://jaksim.invalid/');
  return { browser, page, errors };
}

test('WebGPU motes match GLSL through gravity, slot reuse, reset and real device loss', options, async t => {
  const { browser, page, errors } = await gpuPage(t);
  const report = await page.evaluate(async () => {
    const T = await import('three');
    const { createRenderBackend } = await import('/src/engine/render-backend.js');
    const { createComputeRenderer } = await import('/src/engine/webgpu-motes.js');
    const { createNativeSparks } = await import('/src/engine/webgpu-sparks.js');
    const { RenderTarget } = await import('three/webgpu');
    const { createResourceRegistry } = await import('/src/core/resource-registry.js');
    const { createEffects } = await import('/src/disaster/effects.js');
    const { createSimulation } = await import('/src/disaster/simulation.js');
    const { STEP } = await import('/src/disaster/meteor.js');
    const renderer = new T.WebGLRenderer();
    const size = 384;
    const target = new T.WebGLRenderTarget(size, size);
    const cam = new T.OrthographicCamera(-30, 30, 30, -30, 1, 200);
    cam.position.set(0, 30, 75);
    cam.lookAt(0, 6, 0);
    const adapter = await navigator.gpu.requestAdapter();
    const device = await adapter.requestDevice();
    function setup(query) {
      const renderBackend = createRenderBackend(query, { requestAdapter: () => ({ requestDevice: () => device }) });
      const resources = createResourceRegistry();
      const ctx = { scene: new T.Scene(), state: { cam }, CFG: {}, resources, renderBackend, renderer,
        U: { uPpm: { value: 6.4 } }, SX0: -10000, SZ0: -10000, SX1: 10000, SZ1: 10000,
        analyticalPicker: { setSupportedHeight() {}, buildingsInBox() {} }, getGroundY: () => 0,
        windAt(x, z, time, out) { out[0] = 1; out[1] = 0; return out; } };
      const sim = createSimulation(ctx);
      sim.install('terrain', { waterAt: () => false });
      const fx = createEffects(ctx, sim);
      sim.install('effects', fx);
      const pixels = new Uint8Array(size * size * 4);
      function draw() {
        fx.render();
        renderer.setRenderTarget(target);
        renderer.render(ctx.scene, cam);
      }
      function read() {
        renderer.readRenderTargetPixels(target, 0, 0, size, size, pixels);
        return pixels;
      }
      return { fx, sim, draw, read, pixels, renderBackend, resources };
    }
    const gl = setup(''), gpu = setup('?backend=webgpu');
    await gpu.renderBackend.prepareMotes(gpu.resources.getScope('disaster:effects'));
    if (gpu.renderBackend.state !== 'ready') throw new Error(JSON.stringify(gpu.renderBackend.audit()));
    const native = await createComputeRenderer(device, size, size);
    const nativeTarget = new RenderTarget(size, size);
    native.setRenderTarget(nativeTarget);
    const nativeCam = cam.clone();
    const sparks = createNativeSparks(native, 1280);
    const drawMotes = gpu.renderBackend.drawMotes;
    let capture = true;
    gpu.renderBackend.drawMotes = (motes, tick, camera, ppm) => {
      if (capture) { sparks.seed(motes, tick); capture = false; }
      return drawMotes(motes, tick, camera, ppm);
    };
    const pairs = [gl, gpu], diffs = [], direct = [];
    function frame(steps) {
      for (const { sim, fx } of pairs) {
        for (let j = 0; j < steps; j++) { sim.time += STEP; fx.step(STEP); }
      }
      gl.draw();
      const a = gl.read();
      gpu.draw();
      const b = gpu.read();
      if (JSON.stringify(gl.fx.stats()) !== JSON.stringify(gpu.fx.stats())) throw new Error('ledger mismatch');
      let signal = 0, delta = 0;
      for (let i = 0; i < a.length; i++) if (i % 4 !== 3) {
        signal += a[i]; delta += Math.abs(a[i] - b[i]);
      }
      diffs.push({ signal, error: delta / signal });
    }
    async function compareNative(tick) {
      nativeCam.position.copy(cam.position);
      nativeCam.quaternion.copy(cam.quaternion);
      nativeCam.updateMatrixWorld();
      sparks.draw(tick, nativeCam, 6.4);
      const raw = await native.readRenderTargetPixelsAsync(nativeTarget, 0, 0, size, size);
      const a = gl.pixels;
      let signal = 0, delta = 0;
      for (let i = 0; i < a.length; i++) if (i % 4 !== 3) {
        const row = Math.floor(i / (4 * size));
        const j = i + (size - 1 - row * 2) * 4 * size;
        signal += a[i]; delta += Math.abs(a[i] - raw[j]);
      }
      direct.push({ signal, error: delta / signal });
    }
    for (const { fx } of pairs) fx.emitSparks(0, 3, 0, 10, 22, .93);
    frame(0);
    await compareNative(0);
    frame(11);
    await compareNative(11);
    cam.position.set(48, 30, 60); cam.lookAt(0, 5, 0);
    frame(19);
    await compareNative(30);
    for (const { fx } of pairs) fx.footWaterSplash({ x: -6, y: 1, z: 3, seed: 7, padR: 4 });
    frame(4);
    for (const { fx } of pairs) {
      fx.reset();
      for (let i = 0; i < 128; i++) fx.emitSparks((i % 16) * 3 - 24, 5, (i >> 4) * 5 - 18, 10, 16, i / 128);
    }
    capture = true;
    frame(3);
    await compareNative(3);
    // Rotate order to distribute browser scheduling noise across paths. Each
    // sample includes one RGBA8 readback fence after 20 fixed-state redraws.
    const paths = [...pairs, {
      draw: () => sparks.draw(3, nativeCam, 6.4),
      read: () => native.readRenderTargetPixelsAsync(nativeTarget, 0, 0, size, size),
    }];
    const samples = paths.map(() => []);
    for (let round = 0; round <= 12; round++) {
      for (let k = 0; k < paths.length; k++) {
        const index = (round + k) % paths.length, path = paths[index];
        const start = performance.now();
        for (let i = 0; i < 20; i++) path.draw();
        await path.read();
        if (round) samples[index].push((performance.now() - start) / 20);
      }
    }
    const times = samples.map(values => {
      values.sort((a, b) => a - b);
      return (values[5] + values[6]) / 2;
    });
    sparks.draw(120, nativeCam, 6.4);
    const expired = await native.readRenderTargetPixelsAsync(nativeTarget, 0, 0, size, size);
    const cleared = !expired.some((v, i) => i % 4 !== 3 && v !== 0);
    sparks.dispose(); nativeTarget.dispose(); native.dispose();
    const before = gpu.renderBackend.audit();
    device.destroy();
    await device.lost;
    frame(1);
    const after = gpu.renderBackend.audit();
    const error = renderer.getContext().getError();
    for (const { resources } of pairs) resources.disposeAll();
    target.dispose();
    renderer.dispose();
    return { adapter: [adapter.info.vendor, adapter.info.architecture], diffs, direct, cleared, times, before, after, error };
  });
  console.log(browser.version(), JSON.stringify(report));
  assert.deepEqual(errors, []);
  assert.equal(report.error, 0);
  assert.equal(report.before.state, 'ready');
  assert.ok(report.before.dispatches >= 100);
  assert.equal(report.after.state, 'fallback');
  assert.ok(report.cleared);
  for (const d of report.direct) assert.ok(d.signal > 0 && d.error < .02, JSON.stringify(d));
  for (const d of report.diffs) assert.ok(d.signal > 0 && d.error < .005, JSON.stringify(d));
});

test('native city depth occludes live sparks, follows the damage ledger and releases the split on loss', options, async t => {
  const { page, errors } = await gpuPage(t);
  const report = await page.evaluate(async () => {
    const T = await import('three');
    const { createRenderBackend } = await import('/src/engine/render-backend.js');
    const { createResourceRegistry } = await import('/src/core/resource-registry.js');
    const { createAnalyticalPicker } = await import('/src/core/analytical-picker.js');
    const { createWorldDamage } = await import('/src/disaster/world-damage.js');
    const { SPARK, SPRAY } = await import('/src/disaster/vfx-view.js');
    const device = await (await navigator.gpu.requestAdapter()).requestDevice();
    const backend = createRenderBackend('?backend=webgpu-native', {
      requestAdapter: () => ({ requestDevice: () => device }),
    });
    const cam = new T.OrthographicCamera(-12, 12, 12, -12, 1, 100);
    cam.position.set(0, 5, 30);
    cam._reversedDepth = true;
    cam.updateProjectionMatrix();
    const original = cam.projectionMatrix.clone();
    const ref = document.createElement('canvas');
    ref.width = ref.height = 192;
    document.body.append(ref);
    const FT = [{ kind: 'b', rec: { id: 'one', h: 10, _ring: [[-4,-4], [4,-4], [4,4], [-4,4]] } }];
    const worldDamage = createWorldDamage(new Map());
    const ctx = {
      resources: createResourceRegistry(), CFG: { mobileLite: true }, renderer: { domElement: ref },
      FT, analyticalPicker: createAnalyticalPicker({ FT }), state: { cam }, CAM: { cur: { x: 0, z: 0 } },
      disaster: { worldDamage }, getGroundY: () => 0,
      U: { uPpm: { value: 8 }, uSunDir: { value: new T.Vector3(0, 1, 1) },
        uAmbCol: { value: new T.Color(.2, .2, .2) }, uSunCol: { value: new T.Color(1, 1, 1) },
        uSkyHorCol: { value: new T.Color(.05, .1, .15) } },
    };
    backend.present(ctx);
    while (backend.state === 'loading') await new Promise(r => requestAnimationFrame(r));
    if (backend.state !== 'ready') throw new Error(JSON.stringify(backend.audit()));
    const probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    const spark = { kind: SPARK, slot: 447, seed: .25, vx: 0, vy: 0, vz: 0, x: 0, y: 5, z: -7,
      radius: 1, age: 0, life: 1, intensity: 1 };
    function sample(list) {
      backend.syncMotes(list, 3);
      backend.present(ctx);
      probe.drawImage(document.getElementById('webgpu-native'), 96, 96, 1, 1, 0, 0, 1, 1);
      return Array.from(probe.getImageData(0, 0, 1, 1).data);
    }
    const wall = sample([]), hidden = sample([spark]);
    const record = worldDamage.commitBuilding({ id: 'one', fid: 0, state: 3, cutY: 3 });
    backend.damage(record);
    const exposed = sample([spark]), updates = backend.audit().birthUpdates;
    const retired = sample([{ ...spark, kind: SPRAY }]);
    const replay = sample([spark]);
    ctx.CAM.cur.x = 2048;
    sample([spark]);
    ctx.CAM.cur.x = 0;
    const streamed = sample([spark]);
    worldDamage.reset();
    backend.resetMotes();
    const reset = sample([spark]);
    const unchanged = cam.reversedDepth && cam.projectionMatrix.equals(original) && cam.coordinateSystem === T.WebGLCoordinateSystem;
    const perspective = new T.PerspectiveCamera(40, 1, 1, 100);
    perspective.position.copy(cam.position);
    ctx.state.cam = perspective;
    const alternate = sample([spark]);
    const resized = document.getElementById('webgpu-native');
    ref.width = 256;
    backend.setSplit(1);
    backend.present(ctx);
    const width = resized.width, live = backend.audit();
    device.destroy();
    await device.lost;
    const gone = !resized.isConnected;
    ctx.resources.disposeAll();
    return { wall, hidden, exposed, retired, replay, streamed, reset, unchanged, updates, live, alternate, width, gone };
  });
  assert.deepEqual(errors, []);
  assert.deepEqual(report.hidden, report.wall);
  assert.deepEqual(report.reset, report.wall);
  assert.deepEqual(report.alternate, report.wall);
  assert.ok(report.exposed[0] > report.retired[0] + 50, JSON.stringify(report));
  assert.deepEqual(report.replay, report.exposed);
  assert.deepEqual(report.streamed, report.exposed);
  assert.equal(report.updates, 1);
  assert.equal(report.live.bridgeBytes, 0);
  assert.equal(report.live.buildings, 1);
  assert.equal(report.live.cuts, 0);
  assert.equal(report.live.split, 1);
  assert.equal(report.width, 256);
  assert.ok(report.unchanged && report.gone);
});

test('native WebGPU desktop graph compiles all WGSL pipelines, culls/sorts on GPU and benchmarks 16k/32k scaling', options, async t => {
  const { browser, page, errors } = await gpuPage(t);
  const report = await page.evaluate(async () => {
    const T = await import('three');
    const W = await import('three/webgpu');
    const { Fn, If, atomicAdd, atomicStore, instanceIndex, instancedArray, positionLocal, storage, uniform,
      cameraProjectionMatrix, cameraViewMatrix, vec3, vec4 } = await import('three/tsl');
    const { createRenderBackend } = await import('/src/engine/render-backend.js');
    const { createComputeRenderer } = await import('/src/engine/webgpu-motes.js');
    const { createResourceRegistry } = await import('/src/core/resource-registry.js');
    const { createAnalyticalPicker } = await import('/src/core/analytical-picker.js');
    const { createWorldDamage } = await import('/src/disaster/world-damage.js');
    const { SMOKE, FLAME, SPARK, SPRAY } = await import('/src/disaster/vfx-view.js');

    const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
    const device = await adapter.requestDevice();
    const validationErrors = [];
    device.addEventListener('uncapturederror', e => validationErrors.push(e.error?.message || String(e.error)));

    const backend = createRenderBackend('?backend=webgpu-native&split=1', {
      requestAdapter: () => ({ requestDevice: () => device }),
    });

    const cam = new T.PerspectiveCamera(45, 1, 1, 800);
    cam.position.set(0, 28, 95);
    cam.lookAt(0, 12, 0);
    cam.updateMatrixWorld();

    const ref = document.createElement('canvas');
    ref.width = ref.height = 256;
    document.body.append(ref);

    // Tall office tower + low ruko + 200 trees (100 in front, 100 behind camera for GPU frustum cull verification).
    const FT = [
      { kind: 'b', rec: { id: 'tower', h: 48, t: 'office', _ring: [[-10, -10], [10, -10], [10, 10], [-10, 10]] } },
      { kind: 'b', rec: { id: 'ruko', h: 8, t: 'house', _ring: [[16, -6], [28, -6], [28, 6], [16, 6]] } },
    ];
    const TREES = [];
    for (let i = 0; i < 100; i++) TREES.push([(i % 10) * 6 - 27, -25 - Math.floor(i / 10) * 5, 0, 1, 0, 0, 0]);
    for (let i = 0; i < 100; i++) TREES.push([(i % 10) * 6 - 27, 250 + Math.floor(i / 10) * 5, 0, 1, 0, 0, 0]);

    // Mock top-level InstancedMeshes for vehicles, citizens, and Rapier debris (same attribute signatures as traffic/peds/debris).
    const scene = new T.Scene();
    const dummyM = new T.Matrix4();
    const dummyC = new T.Color();
    const vehGeo = new T.BoxGeometry(1.8, 1.4, 4.2); vehGeo.computeBoundingBox();
    vehGeo.setAttribute('aVehId', new T.InstancedBufferAttribute(new Float32Array(20), 1));
    vehGeo.setAttribute('aBrake', new T.InstancedBufferAttribute(new Float32Array(20).fill(0.9), 1));
    const vehMesh = new T.InstancedMesh(vehGeo, new T.MeshBasicMaterial(), 20);
    vehMesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(60), 3);
    vehMesh.count = 16;
    for (let i = 0; i < 16; i++) {
      dummyM.makeTranslation(-30 + i * 4, 0, i < 10 ? 22 : 300);
      vehMesh.setMatrixAt(i, dummyM);
      vehMesh.setColorAt(i, dummyC.setHex(0xcc3322));
    }
    scene.add(vehMesh);

    const pedGeo = new T.BoxGeometry(0.45, 1.7, 0.35);
    pedGeo.setAttribute('aAnim0', new T.InstancedBufferAttribute(new Float32Array(40), 4));
    const pedMesh = new T.InstancedMesh(pedGeo, new T.MeshBasicMaterial(), 10);
    pedMesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(30), 3);
    pedMesh.count = 10;
    for (let i = 0; i < 10; i++) {
      dummyM.makeTranslation(-12 + i * 2.5, 0, 18);
      pedMesh.setMatrixAt(i, dummyM);
      pedMesh.setColorAt(i, dummyC.setHex(0x2266cc));
    }
    scene.add(pedMesh);

    const debMesh = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial(), 8);
    debMesh.name = 'disaster-debris-41';
    debMesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(24), 3);
    debMesh.count = 6;
    for (let i = 0; i < 6; i++) {
      dummyM.makeTranslation(-5 + i * 2, 4, 15);
      debMesh.setMatrixAt(i, dummyM);
      debMesh.setColorAt(i, dummyC.setHex(0x887766));
    }
    scene.add(debMesh);

    const worldDamage = createWorldDamage(new Map());
    const envData = new Uint8Array(4 * 4 * 4).fill(180);
    const luData = new Uint8Array(4 * 4 * 4).fill(110);
    backend.captureSurface({ env: { data: envData, width: 4, height: 4 }, lu: { data: luData, width: 4, height: 4 } });

    const U = {
      uPpm: { value: 6 },
      uSunDir: { value: new T.Vector3(0.4, 0.75, 0.52).normalize() },
      uSunCol: { value: new T.Color(1, 0.95, 0.88) },
      uAmbCol: { value: new T.Color(0.28, 0.34, 0.45) },
      uSkyZenCol: { value: new T.Color(0.18, 0.45, 0.84) },
      uSkyHorCol: { value: new T.Color(0.62, 0.72, 0.84) },
      uNight: { value: 0 },
      uWet: { value: 0.4 },
      uOvercast: { value: 0 },
      uTime: { value: 1.0 },
      uMapXf: { value: new T.Vector4(-256, -256, 512, 512) },
    };
    const ctx = {
      resources: createResourceRegistry(),
      CFG: { mobileLite: false },
      renderer: { domElement: ref },
      scene,
      FT,
      TREES,
      SPEC: [{ h: 10, r: 0.7 }],
      analyticalPicker: createAnalyticalPicker({ FT }),
      state: { cam },
      CAM: { cur: { x: 0, z: 0 } },
      disaster: { time: 1.0, worldDamage, ledger: { craters: [], trees: new Map(), entities: new Map() } },
      getGroundY: () => 0,
      U,
    };

    backend.present(ctx);
    while (backend.state === 'loading') await new Promise(r => requestAnimationFrame(r));
    if (backend.state !== 'ready') throw new Error(JSON.stringify(backend.audit()));

    const probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    const luma = (x, y) => {
      probe.drawImage(document.getElementById('webgpu-native'), x, y, 1, 1, 0, 0, 1, 1);
      const d = probe.getImageData(0, 0, 1, 1).data;
      return d[0] + d[1] + d[2];
    };

    // Frame 1: daylight + all world entities + sorted VFX + projectiles + shockwave + GPU ballistic debris + crater.
    backend.emitDebris({ x: 0, y: 18, z: 12, span: 10, top: 32, state: 3, pressure: 0.8, seed: 11 });
    backend.syncVfx({
      motes: [
        { kind: SPARK, slot: 0, seed: 1, vx: 0, vy: 2, vz: 0, x: -4, y: 14, z: 18, radius: 0.8, age: 0, life: 2, intensity: 1 },
        { kind: SPRAY, slot: 1, seed: 2, vx: 1, vy: 4, vz: 0, x: 4, y: 14, z: 18, radius: 1.2, age: 0, life: 2, intensity: 1 },
      ],
      clouds: [
        { kind: SMOKE, x: -6, y: 10, z: 16, radius: 5, vx: 1, vy: 2, vz: 0, age: 1, life: 10, intensity: 0.9, seed: 0.3 },
      ],
      fires: [
        { kind: FLAME, x: 0, y: 2, z: 18, radius: 3.5, wx: 0.5, wz: 0, age: 0.5, life: 8, intensity: 1.2, seed: 0.7 },
      ],
      fronts: [{ event: { x: 0, z: 10, reach: 120, nuclear: false }, radius: 22 }],
      projectiles: [{ x: 18, y: 36, z: 5, px: 19, py: 38, pz: 5, vx: -1, vy: -2, vz: 0, radius: 2.2, heat: 1, seed: 3 }],
      craters: [{ x: 0, z: 22, radius: 14, depth: 4, rim: 1.2, water: false, time: 0.5, seed: 9 }],
      hideWake: false,
      alpha: 1,
      simTime: 1.0,
      tick: 60,
    });
    backend.present(ctx);
    const counts = await backend.readIndirectCounts();
    const dayAudit = backend.audit();

    // Frame 2: pitch-dark night -> tower emits windows; damage cuts tower -> blackout/sky.
    U.uSunCol.value.setRGB(0, 0, 0);
    U.uAmbCol.value.setRGB(0.01, 0.01, 0.02);
    U.uSkyHorCol.value.setRGB(0, 0, 0);
    U.uSkyZenCol.value.setRGB(0, 0, 0);
    U.uNight.value = 1.0;
    backend.resetMotes();
    ctx.TREES.length = 0;
    vehMesh.count = 0; pedMesh.count = 0; debMesh.count = 0;
    await new Promise(r => requestAnimationFrame(r));
    backend.present(ctx);
    let nightSum = 0;
    for (let py = 80; py <= 160; py += 4) for (let px = 110; px <= 146; px += 4) nightSum += luma(px, py);
    await new Promise(r => requestAnimationFrame(r));
    backend.damage({ fid: 0, state: 3, cutY: 6, pressure: 0.9, seed: 4 });
    backend.present(ctx);
    let damagedSum = 0;
    for (let py = 80; py <= 160; py += 4) for (let px = 110; px <= 146; px += 4) damagedSum += luma(px, py);

    // ---- High-Scale Benchmark: 16,384 & 32,768 entities ----
    // Compare CPU JS frustum-check + 256-bin depth sort + Float32Array pack + WebGL2 bufferSubData/draw
    // vs GPU-resident Native WebGPU compute frustum-cull + atomic compaction + drawIndexedIndirect (0 B/frame upload).
    const gl = new T.WebGLRenderer();
    const bSize = 384;
    const glRT = new T.WebGLRenderTarget(bSize, bSize);
    const wgpu = await createComputeRenderer(device, bSize, bSize, false);
    const wgpuRT = new W.RenderTarget(bSize, bSize);
    wgpu.setRenderTarget(wgpuRT);
    const bCam = new T.PerspectiveCamera(50, 1, 1, 2000);
    bCam.position.set(0, 40, 220);
    bCam.lookAt(0, 0, 0);
    bCam.updateMatrixWorld();
    const bCamW = bCam.clone();
    bCamW.coordinateSystem = W.WebGPUCoordinateSystem;
    bCamW.updateProjectionMatrix();
    bCamW.updateMatrixWorld();

    const scaling = [];
    for (const N of [16384, 32768, 65536]) {
      const px = new Float32Array(N), py = new Float32Array(N), pz = new Float32Array(N);
      const pv = new Float32Array(N);
      for (let i = 0; i < N; i++) {
        // Half inside camera view, half behind camera (z = +500) to measure real frustum-culling advantage.
        px[i] = ((i * 73) % 400) - 200;
        py[i] = ((i * 41) % 80);
        pz[i] = (i & 1) ? 500 : (((i * 97) % 300) - 220);
        pv[i] = 1 + (i & 7) * 0.5;
      }
      // WebGL2 path: CPU integrate + 256-bucket sort + upload packed Float32Array(N * 4)
      const glScene = new T.Scene();
      const glGeo = new T.InstancedBufferGeometry();
      const baseQ = new T.PlaneGeometry(1.5, 1.5);
      glGeo.index = baseQ.index;
      glGeo.setAttribute('position', baseQ.attributes.position);
      const instArr = new Float32Array(N * 4);
      const instAttr = new T.InstancedBufferAttribute(instArr, 4);
      instAttr.setUsage(T.DynamicDrawUsage);
      glGeo.setAttribute('aPos', instAttr);
      const glMat = new T.ShaderMaterial({
        vertexShader: `attribute vec4 aPos; void main(){ vec4 e = viewMatrix * vec4(aPos.xyz, 1.0); e.xy += position.xy * aPos.w; gl_Position = projectionMatrix * e; }`,
        fragmentShader: `void main(){ gl_FragColor = vec4(0.9, 0.4, 0.1, 1.0); }`,
        depthTest: false, depthWrite: false,
      });
      const glMesh = new T.Mesh(glGeo, glMat);
      glMesh.frustumCulled = false;
      glScene.add(glMesh);
      const heads = new Int32Array(256), next = new Int32Array(N), depths = new Float32Array(N);
      const glBuf = new Uint8Array(bSize * bSize * 4);

      function runGl(stepIdx) {
        const t = stepIdx * 0.016;
        const m = bCam.matrixWorldInverse.elements;
        let near = 1e9, far = -1e9;
        let vis = 0;
        for (let i = 0; i < N; i++) {
          if (pz[i] >= 200) { depths[i] = -1e9; continue; }
          const y = py[i] + pv[i] * t - 4.9 * t * t;
          const d = -(m[2] * px[i] + m[6] * y + m[10] * pz[i] + m[14]);
          depths[i] = d;
          if (d < near) near = d;
          if (d > far) far = d;
          vis++;
        }
        heads.fill(-1);
        const sc = 255 / Math.max(1, far - near);
        for (let i = 0; i < N; i++) {
          if (depths[i] <= -1e8) continue;
          const b = Math.min(255, Math.max(0, ((far - depths[i]) * sc) | 0));
          next[i] = heads[b]; heads[b] = i;
        }
        let out = 0;
        for (let b = 0; b < 256; b++) {
          for (let i = heads[b]; i >= 0; i = next[i]) {
            const j = out++ * 4;
            instArr[j] = px[i]; instArr[j + 1] = py[i] + pv[i] * t; instArr[j + 2] = pz[i]; instArr[j + 3] = 0.8;
          }
        }
        glGeo.instanceCount = out;
        instAttr.needsUpdate = true;
        gl.setRenderTarget(glRT);
        gl.render(glScene, bCam);
      }

      // Native WebGPU path: persistent GPU buffer (0 B/frame CPU->GPU upload!) + compute integrate/compaction + drawIndexedIndirect.
      const src = instancedArray(N, 'vec4').toReadOnly();
      for (let i = 0; i < N; i++) {
        src.value.array[i * 4] = px[i]; src.value.array[i * 4 + 1] = py[i];
        src.value.array[i * 4 + 2] = pz[i]; src.value.array[i * 4 + 3] = pv[i];
      }
      src.value.needsUpdate = true;
      const dst = instancedArray(N, 'vec4');
      const dstRead = storage(dst.value, 'vec4', N).toReadOnly();
      const args = new W.IndirectStorageBufferAttribute(new Uint32Array([6, 0, 0, 0, 0]), 1);
      const cmd = storage(args, 'uint', 5).toAtomic();
      const tU = uniform(0);
      const cClr = Fn(() => { atomicStore(cmd.element(1), 0); })().compute(1);
      const cUpd = Fn(() => {
        const p = src.element(instanceIndex);
        If(p.z.lessThan(200), () => {
          const y = p.y.add(p.w.mul(tU)).sub(tU.mul(tU).mul(4.9));
          const j = atomicAdd(cmd.element(1), 1);
          dst.element(j).assign(vec4(p.x, y, p.z, 0.8));
        });
      })().compute(N);
      const cBatch = [cClr, cUpd];
      const wGeo = new W.PlaneGeometry(1.5, 1.5);
      wGeo.setIndirect(args);
      const wMat = new W.NodeMaterial();
      wMat.depthTest = wMat.depthWrite = false;
      const wp = dstRead.element(instanceIndex);
      const we = cameraViewMatrix.mul(vec4(wp.xyz, 1)).xyz.add(vec3(positionLocal.xy.mul(wp.w), 0));
      wMat.vertexNode = cameraProjectionMatrix.mul(vec4(we, 1));
      wMat.fragmentNode = vec4(0.9, 0.4, 0.1, 1.0);
      const wMesh = new W.Mesh(wGeo, wMat);
      wMesh.frustumCulled = false;

      function runWgpu(stepIdx) {
        tU.value = stepIdx * 0.016;
        wgpu.compute(cBatch);
        wgpu.render(wMesh, bCamW);
      }

      const glTimes = [], wgTimes = [];
      for (let round = 0; round <= 12; round++) {
        const t0 = performance.now();
        for (let k = 0; k < 20; k++) runGl(k);
        gl.readRenderTargetPixels(glRT, 0, 0, 1, 1, glBuf);
        const dtGl = (performance.now() - t0) / 20;

        const t1 = performance.now();
        for (let k = 0; k < 20; k++) runWgpu(k);
        await device.queue.onSubmittedWorkDone();
        const dtWg = (performance.now() - t1) / 20;
        if (round) { glTimes.push(dtGl); wgTimes.push(dtWg); }
      }
      const med = a => { a.sort((x, y) => x - y); return +(((a[5] + a[6]) * 0.5).toFixed(4)); };
      scaling.push({
        N,
        visible: N / 2,
        webgl2Ms: med(glTimes),
        webgpuNativeMs: med(wgTimes),
        webgl2UploadBytesPerFrame: (N / 2) * 16,
        webgpuUploadBytesPerFrame: 0,
      });
      cClr.dispose(); cUpd.dispose(); wGeo.dispose(); wMat.dispose();
      baseQ.dispose(); glGeo.dispose(); glMat.dispose();
    }

    wgpuRT.dispose(); wgpu.dispose();
    glRT.dispose(); gl.dispose();
    ctx.resources.disposeAll();
    ref.remove();
    return { adapter: [adapter.info.vendor, adapter.info.architecture], validationErrors, dayAudit, counts, nightSum, damagedSum, scaling };
  });
  console.log('SCALE_BENCH', browser.version(), JSON.stringify(report));
  assert.deepEqual(errors, []);
  assert.deepEqual(report.validationErrors, []);
  assert.equal(report.dayAudit.bridgeBytes, 0);
  assert.equal(report.dayAudit.exclusive, true);
  assert.equal(report.dayAudit.postProcessing, true);
  assert.equal(report.dayAudit.computeBatches, 1);
  assert.equal(report.dayAudit.trees, 200);
  assert.ok(report.counts.trees > 0 && report.counts.trees <= 100, `Expected GPU frustum culling of behind-camera trees, got ${report.counts.trees}`);
  assert.ok(report.counts.vehicles > 0 && report.counts.vehicles <= 10, `Expected GPU culling of behind-camera vehicles, got ${report.counts.vehicles}`);
  assert.equal(report.counts.citizens, 10);
  assert.ok(report.counts.debris >= 6, `Expected debris >= 6, got ${report.counts.debris}`);
  assert.ok(report.counts.alphaVfx >= 3, `Expected sorted alpha VFX >= 3, got ${report.counts.alphaVfx}`);
  assert.ok(report.nightSum > report.damagedSum, `Expected intact night tower windows (${report.nightSum}) brighter than damaged cut tower (${report.damagedSum})`);
});

test('native WebGPU renders full-res non-pixelated cumulus and 2-layer C2 quintic cirrostratus occluded by tall towers', options, async t => {
  const { page, errors } = await gpuPage(t);
  const report = await page.evaluate(async () => {
    const T = await import('three');
    const { createRenderBackend } = await import('/src/engine/render-backend.js');
    const { createResourceRegistry } = await import('/src/core/resource-registry.js');
    const { createAnalyticalPicker } = await import('/src/core/analytical-picker.js');
    const { createWorldDamage } = await import('/src/disaster/world-damage.js');
    const device = await (await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' })).requestDevice();
    const validationErrors = [];
    device.addEventListener('uncapturederror', e => validationErrors.push(e.error?.message || String(e.error)));

    const backend = createRenderBackend('?backend=webgpu-native&split=1', {
      requestAdapter: () => ({ requestDevice: () => device }),
    });
    const cam = new T.OrthographicCamera(-200, 200, 200, -200, 1, 1000);
    cam.position.set(0, 420, 0.01);
    cam.lookAt(0, 0, 0);
    cam.updateMatrixWorld();

    const ref = document.createElement('canvas');
    ref.width = ref.height = 256;
    document.body.append(ref);

    // Tall dark tower (h = 260m) poking ABOVE cloud deck (uClY = 100m), centered at (0, 0).
    const FT = [
      { kind: 'b', rec: { id: 'spire', h: 260, c: '#111111', rc: '#111111', _ring: [[-18, -18], [18, -18], [18, 18], [-18, 18]] } },
    ];
    const uCl = Array.from({ length: 12 }, (_, i) => i === 0 ? new T.Vector4(0, 0, 160, 0.65) : new T.Vector4(0, 0, 0, 0));
    const uClMeta = Array.from({ length: 12 }, () => new T.Vector4(100, 2.5, 1, 0));
    const uClState = Array.from({ length: 12 }, (_, i) => new T.Vector4(0, 0, i === 0 ? 1.0 : 0, 1));
    const U = {
      uPpm: { value: 1 },
      uSunDir: { value: new T.Vector3(0.3, 0.9, 0.3).normalize() },
      uSunCol: { value: new T.Color(1, 0.98, 0.95) },
      uAmbCol: { value: new T.Color(0.35, 0.4, 0.48) },
      uSkyZenCol: { value: new T.Color(0.18, 0.45, 0.84) },
      uSkyHorCol: { value: new T.Color(0.62, 0.72, 0.84) },
      uNight: { value: 0 },
      uWet: { value: 0 },
      uOvercast: { value: 0 },
      uTime: { value: 12.0 },
      uCl: { value: uCl },
      uClY: { value: 100 },
      uMapXf: { value: new T.Vector4(-2000, -2000, 4000, 4000) },
    };
    const cloudU = {
      uClMeta: { value: uClMeta },
      uClState: { value: uClState },
      uCloudCol: { value: new T.Color(1, 0.99, 0.98) },
      uShadeCol: { value: new T.Color(0.55, 0.62, 0.72) },
      uSunTrue: { value: U.uSunDir.value },
      uTodPhase: { value: new T.Vector4(0.2, 0, 0, 0) },
      uOpacity: { value: 0.0 },
    };
    const cloudVeilU = {
      uVeilK: { value: 0.0 },
      uVeilAdv: { value: new T.Vector2(0, 0) },
      uVeilDiurnal: { value: 1.0 },
      uCirP1: { value: new T.Vector4(1, 1.0, 1.0, 1.0) },
      uCirP2: { value: new T.Vector4(1, 0.85, 0.9, 0) },
    };
    const ctx = {
      resources: createResourceRegistry(),
      CFG: { mobileLite: false, cirrusLayers: 2 },
      renderer: { domElement: ref },
      scene: new T.Scene(),
      FT,
      analyticalPicker: createAnalyticalPicker({ FT }),
      state: { cam },
      CAM: { cur: { x: 0, z: 0 } },
      disaster: { worldDamage: createWorldDamage(new Map()) },
      getGroundY: () => 0,
      U,
      cloudU,
      cloudVeilU,
      cloudMesh: { visible: true },
      cloudVeilMesh: { visible: true },
    };

    backend.present(ctx);
    while (backend.state === 'loading') await new Promise(r => requestAnimationFrame(r));
    const probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    const readLuma = (x, y) => {
      probe.drawImage(document.getElementById('webgpu-native'), x, y, 1, 1, 0, 0, 1, 1);
      const d = probe.getImageData(0, 0, 1, 1).data;
      return d[0] + d[1] + d[2];
    };

    // Frame 1: clouds off -> record dark tower roof (center 128,128) and open cloud-zone ground (175,128).
    await new Promise(r => requestAnimationFrame(r));
    backend.present(ctx);
    const roofClear = readLuma(128, 128);
    const groundClear = readLuma(175, 128);

    // Frame 2: enable full-res cumulus (at y=100m..195m) + 2-layer cirrostratus (y=196m, 254m).
    cloudU.uOpacity.value = 1.0;
    cloudVeilU.uVeilK.value = 0.9;
    await new Promise(r => requestAnimationFrame(r));
    backend.present(ctx);
    const roofCloudy = readLuma(128, 128);
    let cloudPeak = 0, maxJump = 0, prev = readLuma(150, 128);
    for (let x = 151; x <= 215; x++) {
      const v = readLuma(x, 128);
      if (v > cloudPeak) cloudPeak = v;
      const jump = Math.abs(v - prev);
      if (jump > maxJump) maxJump = jump;
      prev = v;
    }
    const audit = backend.audit();
    ctx.resources.disposeAll();
    ref.remove();
    return { validationErrors, audit, roofClear, roofCloudy, groundClear, cloudPeak, maxJump };
  });
  console.log('CLOUD_TEST', JSON.stringify(report));
  assert.deepEqual(errors, []);
  assert.deepEqual(report.validationErrors, []);
  assert.equal(report.audit.bridgeBytes, 0);
  assert.equal(report.audit.cloudsActive, true);
  assert.ok(report.audit.clouds >= 1);
  assert.ok(report.cloudPeak > report.groundClear + 80, `Expected bright cumulus over ground (${report.cloudPeak} vs ${report.groundClear})`);
  assert.ok(report.roofCloudy < report.cloudPeak - 100, `Expected tall 260m tower roof (${report.roofCloudy}) to poke cleanly above 100m cloud deck (${report.cloudPeak})`);
  assert.ok(report.roofCloudy >= report.roofClear - 1, `Expected tower roof above cloud deck not to be shadowed by clouds below (${report.roofCloudy} vs ${report.roofClear})`);
  assert.ok(report.maxJump < 60, `Expected smooth non-pixelated adjacent-pixel cloud gradient (maxJump=${report.maxJump})`);
});
