// A migrated pass can switch independently. Default boot stays WebGL2 with zero
// WebGPU imports or adapter requests until explicitly opted in via ?backend=.
function pickImage(image) {
  if (!image?.data || !(image.width > 0) || !(image.height > 0)) return null;
  if (image.width === 1 && image.height === 1) return null;
  return { data: image.data, width: image.width, height: image.height };
}

function clampSplit(value, fallback) {
  if (value === null || value === '' || value === undefined) return fallback;
  const n = Number(value);
  return Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : fallback;
}

export function createRenderBackend(search, gpu = globalThis.navigator?.gpu, load) {
  const params = new URLSearchParams(search);
  const mode = params.get('backend');
  const enabled = mode === 'webgpu';
  const native = mode === 'webgpu-native';
  let split = native ? clampSplit(params.get('split'), 0.5) : 0.5;
  const status = {
    requested: enabled || native ? mode : 'webgl2',
    scene: 'webgl2',
    motes: 'webgl2',
    state: enabled || native ? 'idle' : 'default',
    reason: '',
    dispatches: 0,
    bridgeBytes: 0,
  };
  let pass = null, pending = null, device = null;
  let particles = null, particleTick = 0, vfxFrame = null, surface = null;

  function syncSceneLabel() {
    if (native && status.state === 'ready') {
      status.scene = split >= 1 ? 'webgpu-native' : 'split';
      status.motes = 'native-compute';
    }
  }

  function close(reason) {
    if (status.state === 'disposed' || (reason && status.state === 'fallback')) return;
    status.state = reason ? 'fallback' : 'disposed';
    status.reason = reason ? String(reason.message || reason) : '';
    status.scene = 'webgl2';
    status.motes = 'webgl2';
    particles = null;
    vfxFrame = null;
    surface = null;
    try { pass?.dispose(); } finally {
      pass = null;
      device?.destroy();
      device = null;
    }
  }

  function prepare(scope, owner, capacity) {
    if (scope.disposed || status.state !== 'idle') return pending;
    scope.trackCleanup(() => close());
    status.state = 'loading';
    pending = (async () => {
      const adapter = await gpu?.requestAdapter?.({ powerPreference: 'high-performance' });
      if (scope.disposed) return;
      if (!adapter) throw new Error('WebGPU adapter unavailable');
      const module = await (load ? load() : native ? import('./webgpu-city.js') : import('./webgpu-motes.js'));
      if (scope.disposed) return;
      const candidate = await adapter.requestDevice();
      if (scope.disposed) { candidate.destroy(); return; }
      device = candidate;
      candidate.lost.then(info => close(info.message || 'WebGPU device lost'));
      candidate.addEventListener('uncapturederror', e => close(e.error));
      const payload = surface;
      surface = null;
      const ready = native ? await module.createNativeCity(candidate, owner, payload)
        : await module.createMotePass(candidate, owner, capacity);
      if (status.state !== 'loading') { ready.dispose(); return; }
      pass = ready;
      status.state = 'ready';
      if (native) syncSceneLabel();
      else {
        status.scene = 'webgl2';
        status.motes = 'webgpu';
      }
    })().catch(close);
    return pending;
  }

  function prepareMotes(scope, renderer, capacity) {
    return enabled ? prepare(scope, renderer, capacity) : null;
  }

  function isExclusive() {
    return Boolean(native && status.state === 'ready' && split >= 1);
  }

  function present(ctx) {
    if (!native) return;
    if (status.state === 'idle') {
      prepare(ctx.resources.createScope('native-city'), ctx);
    }
    if (!pass) return;
    try {
      const submitted = pass.present(particles, particleTick, split, vfxFrame);
      if (submitted) status.dispatches += typeof submitted === 'number' ? submitted : 1;
    } catch (error) {
      close(error);
    }
  }

  function drawMotes(motes, tick, camera, ppm) {
    if (!pass || !motes.length) return null;
    try {
      const texture = pass.draw(motes, tick, camera, ppm);
      status.dispatches++;
      status.bridgeBytes += pass.bytes;
      return texture;
    } catch (error) {
      close(error);
      return null;
    }
  }

  function captureSurface(bakes) {
    // WebGL drops the CPU view on upload. Retain only typed-array views until
    // createNativeCity uploads them, then drop all CPU references.
    if (!native || !bakes || status.state === 'fallback' || status.state === 'disposed') return;
    if (bakes.data) {
      const single = pickImage(bakes);
      if (single) surface = single;
      return;
    }
    const env = pickImage(bakes.env);
    const lu = pickImage(bakes.lu);
    const dem = pickImage(bakes.dem);
    if (env || lu || dem) surface = { env, lu, dem };
  }

  function setSplit(value) {
    if (Number.isFinite(value)) {
      split = Math.max(0, Math.min(1, value));
      syncSceneLabel();
    }
  }

  function syncMotes(list, tick) {
    if (status.state === 'fallback' || status.state === 'disposed') return;
    particles = list;
    particleTick = tick;
    vfxFrame = null;
  }

  function syncVfx(frame) {
    if (status.state === 'fallback' || status.state === 'disposed') return;
    vfxFrame = frame || null;
    particles = frame?.motes ?? null;
    particleTick = frame?.tick ?? 0;
  }

  function emitDebris(burst) {
    if (native && pass?.emitDebris) pass.emitDebris(burst);
  }

  function damage(record) {
    pass?.damage?.(record);
  }

  function resetMotes() {
    particles = null;
    vfxFrame = null;
    pass?.reset?.();
  }

  return {
    enabled,
    native,
    prepareMotes,
    drawMotes,
    present,
    isExclusive,
    captureSurface,
    setSplit,
    syncMotes,
    syncVfx,
    emitDebris,
    damage,
    resetMotes,
    get state() { return status.state; },
    readIndirectCounts: () => pass?.readIndirectCounts?.() ?? null,
    audit: () => ({ ...status, split, exclusive: isExclusive(), ...pass?.audit?.() }),
  };
}
