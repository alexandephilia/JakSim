import { nearestCentralTask } from './world/landmark-demand.js';
import * as THREE from 'three';
import './styles/main.css';

/* Runtime creator signature (0xNihilist) */
export const JAKSIM_META = Object.freeze({
  project: 'JakSim',
  version: '2.0.0',
  creator: '0xNihilist',
  handle: '0xnihilist',
  license: 'MIT',
  repo: 'https://github.com/alexandephilia/JakSim',
});
if (typeof window !== 'undefined') {
  Object.defineProperty(window, '__jaksim', { value: JAKSIM_META, enumerable: true, configurable: false, writable: false });
  if (typeof console !== 'undefined' && console.info) {
    console.info(
      '%c JAKSIM %c Jakarta 3D Diorama · Created by 0xNihilist ',
      'background:#52a67f;color:#0e120f;font-weight:700;padding:2px 6px;border-radius:3px 0 0 3px;',
      'background:#141816;color:#8bc7aa;font-weight:500;padding:2px 8px;border-radius:0 3px 3px 0;'
    );
  }
}
import { initDom } from './core/dom.js';
import { beginBoot, releaseBoot, resetBootGuard, createBootLog, readBootLog, BOOT_LOG_KEY, crashGuardApplies } from './core/boot-guard.js';
import { initOsmData } from './data/osm-loader.js';
import { initMath } from './core/math.js';
import { initRenderer } from './engine/renderer.js';
import { initBuildingMat } from './world/buildings/building-mat.js';
import { initFacadeModules } from './world/buildings/facade-modules.js';
import { loadParcelAssets } from './world/buildings/parcel-loader.js';
import { initGround } from './world/ground.js';
import { initRoads } from './world/roads.js';
import { initOsmBuildings } from './world/buildings/osm-buildings.js';
import { initLandmarkToolkit } from './world/landmarks/toolkit.js';
import { initIstanaMA } from './world/landmarks/istana-ma.js';
import { initKatedralIstiqlalHI } from './world/landmarks/katedral-istiqlal-hi.js';
import { initBantengWave1 } from './world/landmarks/banteng-wave1.js';
import { initSharedLandmarkPalette } from './world/landmarks/shared-palette.js';
import { initMonasHeroCore, initMonasHIPlazas } from './world/landmarks/monas-hi-plazas.js';
import { initVegetationAndBakes } from './world/vegetation/trees-wind-bakes.js';
import { initTraffic } from './sim/traffic.js';
import { initStreetFurniture } from './world/streetscape/street-furniture.js';
import { initSurfaceMaps } from './data/surf-loader.js';
import { initTransitDecor } from './world/streetscape/transit-decor.js';
import { initTrainsPedsLife } from './sim/trains-peds-life.js';
import { initCloudsAviationPrecip } from './atmosphere/clouds-aviation-precip.js';
import { initSkyWeather } from './atmosphere/sky-weather.js';
import { initPostPipeline } from './post/pipeline.js';
import { initCameraPickingHud } from './ui/camera-picking-hud.js';
import { initShadowsWindAQ } from './loop/shadows-wind-aq.js';
import { initAudio } from './audio/audio-engine.js';
import { initFrameLoop } from './loop/frame-loop.js';
import { createTileDecodePool, loadPrebakedAssets } from './core/compiled-loader.js';
import { createResourceRegistry } from './core/resource-registry.js';
import { createTileStreamManager } from './world/tile-stream-manager.js';
import { createGeometryColdStore } from './world/geometry-cold-store.js';
import { createGiantMeshSplitter } from './world/spatial-split.js';

// css-ok: main.css sudah terpasang (import di atas dievaluasi lebih dulu); fonts-ok: font loader siap atau timeout 1,2 dtk
document.documentElement.classList.add('css-ok');
{
  const lt = window.__longTasks = {
    count: 0, totalMs: 0, maxMs: 0,
    duringBootCount: 0, duringBootMaxMs: 0,
    afterBootCount: 0, afterBootMaxMs: 0,
    bootDoneAt: 0,
  };
  try {
    if (typeof PerformanceObserver !== 'undefined') {
      const po = new PerformanceObserver(list => {
        for (const e of list.getEntries()) {
          const d = e.duration || 0;
          lt.count++;
          lt.totalMs += d;
          if (d > lt.maxMs) lt.maxMs = +d.toFixed(1);
          if (!lt.bootDoneAt || e.startTime <= lt.bootDoneAt) {
            lt.duringBootCount++;
            if (d > lt.duringBootMaxMs) lt.duringBootMaxMs = +d.toFixed(1);
          } else {
            lt.afterBootCount++;
            if (d > lt.afterBootMaxMs) lt.afterBootMaxMs = +d.toFixed(1);
          }
        }
      });
      po.observe({ type: 'longtask', buffered: true });
    }
  } catch (_) {}
}
{
  const root = document.documentElement, ok = () => root.classList.add('fonts-ok');
  const t = setTimeout(ok, 1200);
  const gate = () => {
    const f = document.fonts;
    (f && f.load ? Promise.all([f.load('400 48px "Bricolage Grotesque"'), f.load('780 48px "Bricolage Grotesque"')]) : Promise.resolve())
      .catch(() => {}).then(() => { clearTimeout(t); ok(); });
  };
  // aktifkan stylesheet Google Fonts (non-blocking, tanpa inline onload karena CSP), baru tunggu fontnya
  const g = document.getElementById('gfonts');
  if (!g) gate();
  else if (g.sheet) { g.media = 'all'; gate(); }
  else g.addEventListener('load', () => { g.media = 'all'; gate(); }, { once: true });
}

function _bootGuardGate() {
  const qs = new URLSearchParams(location.search);
  let store = null;
  try { store = window.localStorage; } catch (_) {}
  if (!store) return true;
  if (qs.has('diag')) {
    document.getElementById('loader')?.remove();
    const el = document.getElementById('err');
    if (el) {
      el.style.display = 'block';
      el.style.whiteSpace = 'pre-wrap';
      el.style.top = 'calc(16px + env(safe-area-inset-top,0px))';
      el.style.overflow = 'auto';
      const now = Date.now();
      const rows = readBootLog(store).map(e => `${Math.round((now - e.t) / 60000)} min lalu  ${e.q || '/'}  ${e.action}\n  profil ${e.prof}  step terakhir: ${e.step} @${Math.round((e.ms || 0) / 1000)}s${e.active ? '\n  sedang: ' + e.active + ' @' + Math.round(e.startedMs / 1000) + 's' : ''}${e.graphics?.length ? '\n  ' + e.graphics.join('\n  ') : ''}\n  ${(e.ev || []).join(' ') || '(tanpa event: tab mati tanpa pagehide)'}`);
      el.textContent = 'JakSim diag (screenshot ini)\n' + navigator.userAgent + '\nguard: ' + (store.getItem('jaksim_boot_guard') || '-') + '\n\n' + (rows.join('\n\n') || 'belum ada log boot');
    }
    if (qs.get('diag') === 'clear') { try { store.removeItem(BOOT_LOG_KEY); resetBootGuard(store); } catch (_) {} }
    return false;
  }
  if (qs.has('bootguard')) {
    resetBootGuard(store);
    const u = new URL(location.href); u.searchParams.delete('bootguard');
    history.replaceState(null, '', u);
  }
  const guarded = crashGuardApplies({ ua: navigator.userAgent, platform: navigator.platform, maxTouchPoints: navigator.maxTouchPoints });
  if (!guarded) resetBootGuard(store);
  const g = guarded ? beginBoot(store, Date.now(), { alreadyLite: (qs.get('mobile') || '').toLowerCase() === 'lite' }) : { action: 'boot', crashes: 0 };
  if (g.action === 'lite') {
    const u = new URL(location.href); u.searchParams.set('mobile', 'lite');
    location.replace(u.toString());
    return false;
  }
  if (g.action === 'stop') {
    document.getElementById('loader')?.remove();
    const el = document.getElementById('err');
    if (el) {
      el.style.display = 'block';
      el.textContent = 'JakSim berhenti otomatis: tab ini kehabisan memori dan ditutup browser ' + g.crashes + 'x berturut-turut, jadi kami tidak memuat ulang terus. ';
      const a = document.createElement('a');
      const u = new URL(location.href); u.searchParams.set('bootguard', 'reset'); u.searchParams.set('mobile', 'lite');
      a.href = u.toString(); a.textContent = 'Coba lagi (mode ringan)'; a.style.color = 'inherit';
      el.appendChild(a);
    }
    return false;
  }
  const t0 = performance.now();
  const log = createBootLog(store, { t: Date.now(), q: location.search, action: g.action + (g.crashes ? ` (crash sebelumnya ${g.crashes})` : ''), prof: '' });
  window.__bootLog = log;
  /* Leaving the page (reload, navigation, closing) is never a crash, before or after hydration. A jetsam/OOM kill
     fires no pagehide, so this listener stays for the whole session without hiding real crashes. */
  const onHide = () => { log.event('pagehide', performance.now() - t0); if (guarded) releaseBoot(store, Date.now()); };
  addEventListener('pagehide', onHide);
  document.addEventListener('webglcontextlost', () => log.event('ctxlost', performance.now() - t0), true);
  document.addEventListener('visibilitychange', () => { if (document.hidden) log.event('hidden', performance.now() - t0); }, true);
  window.__bootGuardDone = () => {
    log.event('hydrated', performance.now() - t0);
    /* Crashes shortly after hydration (lazy regions, first frames) still count; only a stable session clears them. */
    if (guarded) setTimeout(() => resetBootGuard(store), 60000);
  };
  window.__bootGuardFail = () => { removeEventListener('pagehide', onHide); if (guarded) releaseBoot(store, Date.now()); };
  return true;
}

async function boot() {
  if (!_bootGuardGate()) return;
  const _tBoot0 = performance.now();
  const _prof = [];
  const _heapDeltas = [];
  const step = async (name, fn) => {
    const h0 = performance.memory?.usedJSHeapSize || 0;
    const t0 = performance.now();
    window.__bootLog?.begin(name, t0 - _tBoot0);
    const res = await fn();
    const h1 = performance.memory?.usedJSHeapSize || 0;
    _prof.push([name, Math.round(performance.now() - t0)]);
    window.__bootLog?.step(name, performance.now() - _tBoot0);
    if (h0 && h1) _heapDeltas.push([name, +((h1 - h0) / 1048576).toFixed(1), +(h1 / 1048576).toFixed(1)]);
    return res;
  };
  const ctx = {
    logBootGraphics(phase) {
      const info = ctx.renderer.info;
      const rt = ctx.getRtSummary?.();
      const shadow = ctx.sun?.shadow;
      const fields = [phase, 'sun=' + (ctx.renderer.shadowMap.enabled ? shadow?.mapSize.x ?? '?' : 'off'),
        'geo=' + info.memory.geometries, 'tex=' + info.memory.textures];
      if (rt) fields.push('rtEstMB=' + rt.totalRtMB);
      window.__bootLog?.graphics(fields.join(' '), performance.now() - _tBoot0);
    },
    state: { hydrationDone: false, _loopFaultCount: 0 },
    resources: createResourceRegistry(),
    _bootCleanups: [],
    /* Boot scratch no deferred (west/south) region reads: mobile frees it at hydration instead of waiting for both regions. */
    _bootCleanupsEarly: [],
    worldB: null,
    worldBPromise: null,
    // volCloudMat uses analytic C1 _vn3() and never samples uNoise3D — skip wasted 1M-hash CPU 3D texture build at boot
    cloudNoise3D: null,
    WORLD_ANCHORS: { seats: [], crosswalks: [], sidewalks: [], halteDecks: [], pklSpots: [] },
    _pedY: new THREE.Vector3(0, 1, 0),
    VEH: [], PEDS: [], EDGES: [], TRAINS: [], STOPS: [], VMESH: {}, TRAIN_MESHES: [],
    AVIATION_MESHES: [], REAL_JETS: [],
  };

  await step('dom', () => initDom(ctx));
  const mLite = !!ctx.CFG?.mobileLite;
  { const C = ctx.CFG || {}; window.__bootLog?.event(`cfg:${C.profile || '?'} ${C.memLean ? 'lean' : 'std'} dpr${(C.dpr || 0).toFixed(2)} msaa${C.msaa}`, performance.now() - _tBoot0); }
  ctx.tileDecodePool = createTileDecodePool(mLite ? 1 : 2);
  ctx.resources.createScope('core').trackCleanup(() => ctx.tileDecodePool?.dispose?.());
  const prebakedOpts = {
    mobileLite: mLite,
    mobileShader: !!ctx.CFG?.mobileShader,
    bakeDownsample: ctx.CFG?.bakeDownsample || 1,
  };
  if (mLite) {
    // Sequential mobile boot: never overlap 16MB jakpus.json decode with 37MB core-bakes gunzip!
    await step('osmData', () => initOsmData(ctx));
    ctx.PREBAKED = await step('prebaked', () => loadPrebakedAssets(import.meta.env?.BASE_URL || './', ctx.tileDecodePool, prebakedOpts));
    ctx.PARCEL_ASSETS_PROMISE = loadParcelAssets(import.meta.env?.BASE_URL || './');
  } else {
    const baseUrl = import.meta.env?.BASE_URL || './';
    const prebakedPromise = loadPrebakedAssets(baseUrl, ctx.tileDecodePool, prebakedOpts);
    ctx.PARCEL_ASSETS_PROMISE = loadParcelAssets(baseUrl);
    await step('osmData', () => initOsmData(ctx));
    ctx.PREBAKED = await prebakedPromise;
  }
  await step('math', () => initMath(ctx));
  await step('renderer', () => initRenderer(ctx));
  ctx.tileStream = createTileStreamManager(ctx);
  {
    // Bounded residency for static merged geometry (`?cold=0` keeps everything resident, for comparison).
    if (new URLSearchParams(location.search).get('cold') !== '0') {
      ctx.coldStore = createGeometryColdStore(ctx, { gpuBudgetBytes: (ctx.CFG.memLean ? 96 : ctx.CFG.mobileLite ? 140 : 896) * 1048576 });
      if (ctx.coldStore) { ctx.resources.createScope('cold-store').trackCleanup(() => ctx.coldStore.dispose()); window.__coldStore = ctx.coldStore; }
    }
  }
  await step('buildingMat', () => initBuildingMat(ctx));
  await step('facadeModules', () => initFacadeModules(ctx));
  await step('ground', () => initGround(ctx));
  await step('roads', () => initRoads(ctx));
  await step('parcelStore', async () => {
    const pa = await ctx.PARCEL_ASSETS_PROMISE;
    if (pa?.store) ctx.PARCEL_STORE = pa.store;
    ctx.PARCEL_ASSETS = pa || null;
  });
  await step('osmBuildings', () => initOsmBuildings(ctx));
  await step('landmarkToolkit', () => initLandmarkToolkit(ctx));
  await step('coreLandmarks', () => {
    /* Build 100% of Monas Hero Core + Istana + Katedral + Istiqlal + Banteng + Bundaran HI Plaza in Stage 0
       so Tugu Monas 132m, Silang Monas, Reflecting Pools, Istiqlal Minaret/Dome & HI appear INSTANTLY on Frame 1! */
    initIstanaMA(ctx);
    initBantengWave1(ctx);
    initSharedLandmarkPalette(ctx);
    initKatedralIstiqlalHI(ctx);
    initMonasHeroCore(ctx);
    if (ctx.LMK?.bins?.size) ctx.LMK.flush();
    ctx.flushSignAtlas?.();
  });
  await step('vegAndBakes', () => initVegetationAndBakes(ctx));
  if (ctx.PREBAKED) {
    ctx.PREBAKED.cityBakes = null;
    ctx.PREBAKED.pbr = null;
    ctx.PREBAKED.wind = null;
  }
  await step('traffic', () => initTraffic(ctx));
  await step('surfaceMaps', () => initSurfaceMaps(ctx));
  ctx.PREBAKED = null;
  await step('cloudsAviation', () => initCloudsAviationPrecip(ctx));
  await step('skyWeather', () => initSkyWeather(ctx));
  await step('postPipeline', () => initPostPipeline(ctx));
  await step('cameraHud', () => initCameraPickingHud(ctx));
  await step('audio', () => initAudio(ctx));
  await step('shadowsWindAQ', () => initShadowsWindAQ(ctx));
  // Split city-spanning merged meshes into cullable cells while their vertex data is still on the CPU (`?nosplit` disables).
  if (!/[?&]nosplit/.test(location.search)) ctx.giantSplitter = createGiantMeshSplitter(ctx);
  ctx.giantSplitter?.run();
  ctx.coldStore?.scan();
  await step('frameLoop', () => initFrameLoop(ctx));

  const totalMs = Math.round(performance.now() - _tBoot0);
  window.__bootProfile = {
    totalMs,
    hydratedMs: null,
    steps: _prof,
    top: _prof.slice().sort((a, b) => b[1] - a[1]).slice(0, 12),
    heapDeltas: _heapDeltas,
    vegProf: window.__vegProf,
    flProf: window.__flProf,
  };
  const _publishBootDataset = (withTriAudit = false) => {
    try {
      const mem = performance.memory;
      const topTime = _prof.slice().sort((a, b) => b[1] - a[1]).slice(0, 10);
      const topHeap = _heapDeltas.slice().sort((a, b) => b[1] - a[1]).slice(0, 12);
      let triTop = null, cpuGeoTop = null;
      if (withTriAudit && ctx.scene) {
        const byKey = new Map();
        const byCpu = new Map();
        const seenGeo = new Set();
        let cpuGeoBytes = 0;
        ctx.scene.traverse(o => {
          if (!o.isMesh || !o.geometry) return;
          const g = o.geometry;
          const mat = Array.isArray(o.material) ? o.material[0] : o.material;
          const key = (o.userData?.unit || o.userData?.kind || mat?.userData?.patchKey || mat?.customProgramCacheKey?.() || o.name || mat?.type || 'mesh');
          if (!seenGeo.has(g.uuid)) {
            seenGeo.add(g.uuid);
            let gb = 0;
            for (const k in g.attributes) { const a = g.attributes[k]; if (a?.array?.byteLength) gb += a.array.byteLength; }
            if (g.index?.array?.byteLength) gb += g.index.array.byteLength;
            if (gb > 0) { cpuGeoBytes += gb; byCpu.set(key, (byCpu.get(key) || 0) + gb); }
          }
          if (!o.visible) return;
          const baseTris = g.index ? (g.index.count / 3) : ((g.attributes.position?.count || 0) / 3);
          const mult = o.isInstancedMesh ? (o.count || 0) : 1;
          const t = Math.round(baseTris * mult);
          if (t < 1000) return;
          byKey.set(key, (byKey.get(key) || 0) + t);
        });
        triTop = [...byKey.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10);
        cpuGeoTop = [...byCpu.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => [k, +(v / 1048576).toFixed(1)]);
        cpuGeoTop.push(['_uniqueCpuGeoMB', +(cpuGeoBytes / 1048576).toFixed(1)]);
      }
      document.documentElement.dataset.boot = JSON.stringify({
        totalMs,
        hydratedMs: window.__bootProfile.hydratedMs,
        heapStartMB: _heapDeltas[0] ? +(_heapDeltas[0][2] - _heapDeltas[0][1]).toFixed(1) : null,
        heapUsedMB: mem ? +(mem.usedJSHeapSize / 1048576).toFixed(1) : null,
        heapTotalMB: mem ? +(mem.totalJSHeapSize / 1048576).toFixed(1) : null,
        heapLimitMB: mem ? +(mem.jsHeapSizeLimit / 1048576).toFixed(1) : null,
        topTime,
        topHeap,
        triTop,
        cpuGeoTop,
      });
    } catch (_) {}
  };
  _publishBootDataset(false);

  // Stage 1: Budgeted post-reveal hydration (yields to rAF between slices so user can pan/zoom smoothly immediately)
  const yieldFrame = () => new Promise(r => requestAnimationFrame(() => {
    const ptrBusy = !!(ctx.ptrs && ctx.ptrs.size > 0);
    const cam = ctx.CAM;
    const velBusy = !!(cam && (Math.hypot(cam.vel.x, cam.vel.z) > 12 || Math.abs(cam.vel.lz) > 0.08));
    if (ptrBusy || velBusy) requestAnimationFrame(r);
    else r();
  }));
  let _sliceYieldCnt = 0;
  const yieldSlice = () => {
    const ptrBusy = !!(ctx.ptrs && ctx.ptrs.size > 0);
    const cam = ctx.CAM;
    const velBusy = !!(cam && (Math.hypot(cam.vel.x, cam.vel.z) > 12 || Math.abs(cam.vel.lz) > 0.08));
    if (ptrBusy || velBusy || ((++_sliceYieldCnt & 3) === 0)) return yieldFrame();
    return new Promise(r => setTimeout(r, 0));
  };
  const flushChunk = (withShadows = false) => async () => {
    if (ctx.LMK?.bins?.size) {
      if (ctx.LMK.flushAsync) await ctx.LMK.flushAsync(yieldSlice);
      else ctx.LMK.flush();
    }
    ctx.flushSignAtlas?.();
    await yieldSlice();
    ctx.giantSplitter?.run();
    ctx.coldStore?.scan();
    ctx.freezeStaticMatrices?.();
    ctx.rebuildPickIndex?.();
    window.__modKey = '';
    if (withShadows) {
      ctx.shadowRegistry?.markDirty?.();
      if (ctx.SH) ctx.SH.needStatic = true;
    }
  };

  /* Batch landmark flushes (3 modules on Mobile to cap unified RAM; 6 on Desktop to avoid fragmenting 1024m cells). */
  const runLandmarkBatch = async (regionLabel, tasks, withShadows = false) => {
    const _BUDGET_MS = mLite ? 10 : 24;
    const flushEvery = mLite ? 3 : 6;
    let _sliceStart = performance.now();
    let sinceFlush = 0;
    for (let i = 0; i < tasks.length; i++) {
      const [name, fn] = tasks[i];
      if ((performance.now() - _sliceStart) >= _BUDGET_MS) {
        await yieldSlice();
        _sliceStart = performance.now();
      }
      try {
        await step(name, fn);
      } catch (e) {
        console.error(`[Stage1 ${name}]`, e);
      }
      sinceFlush++;
      const isLast = i === tasks.length - 1;
      if (sinceFlush >= flushEvery || isLast) {
        await yieldSlice();
        if (mLite) await yieldFrame();
        await step(`lmkFlush_${regionLabel}_${Math.ceil((i + 1) / flushEvery)}`, flushChunk(isLast && withShadows));
        sinceFlush = 0;
        _sliceStart = performance.now();
      }
    }
  };

  const pendingCentral = [];
  let districtBusy = false;
  const allDistrictsMounted = () => !pendingCentral.some(task => !task.facadeOnly) &&
    _districtState.west === 'done' && _districtState.south === 'done';
  const _districtState = { west: 'idle', south: 'idle' };
  let _fullBootCleaned = false;
  const _runEarlyBootCleanup = () => {
    const list = ctx._bootCleanupsEarly;
    if (!list?.length) return;
    for (const cleanup of list) {
      try { cleanup(); } catch (_) {}
    }
    list.length = 0;
  };
  const _runFullBootCleanup = () => {
    if (_fullBootCleaned) return;
    _fullBootCleaned = true;
    _runEarlyBootCleanup();
    if (ctx._bootCleanups?.length) {
      for (const cleanup of ctx._bootCleanups) {
        try { cleanup(); } catch (_) {}
      }
      ctx._bootCleanups.length = 0;
    }
    ctx.flushStage1Trees = null;
    ctx.isInOpenWater = null;
    // Keep ctx.roadIntel alive for lazy PlaceStreamer cells & synthetic parcel solving!
    ctx.roadNear = null;
    ctx.inBld = null;
    ctx.nearParallelFly3D = null;
    if (Array.isArray(ctx.HSTAND)) ctx.HSTAND.length = 0;
    if (Array.isArray(ctx.FT)) {
      /* Assign undefined, never `delete`: one delete drops a ~40-field OSM record into V8 dictionary mode (~2 KB each, ~100 MB city-wide). */
      for (let i = 0; i < ctx.FT.length; i++) {
        const r = ctx.FT[i]?.rec;
        if (r) r._rings = r._ring = r._c = undefined;
      }
    }
    if (ctx.REC) {
      if (Array.isArray(ctx.REC.b)) ctx.REC.b.length = 0;
      if (Array.isArray(ctx.REC.r)) ctx.REC.r.length = 0;
      if (Array.isArray(ctx.REC.a)) ctx.REC.a.length = 0;
      if (Array.isArray(ctx.REC.w)) ctx.REC.w.length = 0;
      if (Array.isArray(ctx.REC.p)) ctx.REC.p.length = 0;
      if (Array.isArray(ctx.REC.l)) ctx.REC.l.length = 0;
    }
    if (ctx.DX) ctx.DX = null;
    if (Array.isArray(ctx.OCC)) ctx.OCC.length = 0;
  };

  const _mountDistrictRegion = async (region, centralTask) => {
    if (districtBusy) return;
    districtBusy = true;
    try {
      let tasks;
      if (centralTask) {
        tasks = [[centralTask.name, centralTask.build]];
      } else if (region === 'west') {
        const mod = await import('./world/landmarks/stage1-west.js');
        tasks = mod.getWestLandmarkTasks(ctx);
      } else {
        const mod = await import('./world/landmarks/stage1-south.js');
        tasks = mod.getSouthLandmarkTasks(ctx);
      }
      await runLandmarkBatch(region, tasks, true);
      if (!centralTask) _districtState[region] = 'done';
      const allMounted = allDistrictsMounted();
      if (!centralTask?.facadeOnly || allMounted) ctx.flushStage1Trees?.(allMounted);
      await yieldFrame();
      if (!centralTask?.facadeOnly) {
        ctx.giantSplitter?.run();
        ctx.coldStore?.scan();
        ctx.freezeStaticMatrices?.();
      }
      await ctx.precompileStage1Shaders?.();
      ctx.state._rescanShadows = true;
      ctx.applyWorldModeVisibility?.((ctx.CEL?.cur || 0) > 0.35, true);
      if (ctx.SH) ctx.SH.needStatic = true;
      if (allMounted && ctx.state.hydrationDone) {
        _runFullBootCleanup();
      }
    } catch (e) {
      console.error(`[OnDemand ${region}]`, e);
    } finally {
      districtBusy = false;
    }
  };

  if (mLite) {
    /* memLean: a region mount is the largest allocation burst after boot. Start it only once the camera has rested
       for ~1.2 s, so it never stacks on top of the building/place/street streaming a pan triggers. */
    let _restX = NaN, _restZ = NaN, _restT = 0;
    ctx.ensureDistrictLandmarks = (camX, camZ) => {
      if (!ctx.state.hydrationDone || districtBusy) return;
      if (ctx.CFG?.memLean) {
        const now = performance.now();
        if (!(Math.abs(camX - _restX) < 2 && Math.abs(camZ - _restZ) < 2)) { _restX = camX; _restZ = camZ; _restT = now; return; }
        if (now - _restT < 1200) return;
      }
      const index = nearestCentralTask(pendingCentral, camX, camZ, ctx.CAM.cur.zoom, ctx.state.cam);
      if (index >= 0) {
        const [task] = pendingCentral.splice(index, 1);
        _mountDistrictRegion(task.name, task);
        return;
      }
      if (camX < -950 && _districtState.west === 'idle') _mountDistrictRegion('west');
      else if (camZ > 1550 && _districtState.south === 'idle') _mountDistrictRegion('south');
    };
    window.__ensureDistrictLandmarks = ctx.ensureDistrictLandmarks;
  }

  const tailStage1Tasks = [
    ['monasHIPlazas', () => initMonasHIPlazas(ctx)],
    ['lmkFlushStage1', async () => {
      if (ctx.LMK?.bins?.size) {
        if (ctx.LMK.flushAsync) await ctx.LMK.flushAsync(yieldFrame);
        else ctx.LMK.flush();
      }
      ctx.flushSignAtlas?.();
      await yieldFrame();
      ctx.flushStage1Trees?.(!mLite);
      await yieldFrame();
      ctx.rebuildPickIndex?.();
      window.__modKey = '';
      if (mLite && ctx.PREBAKED) {
        ctx.PREBAKED.pbr = null;
        ctx.PREBAKED.surfHeightPromise = null;
      }
    }],
    ['streetFurniture', async () => {
      await initStreetFurniture(ctx);
      window.__modKey = '';
      ctx.audio?.refreshDynamicAnchors?.();
    }],
    ['transitDecor', () => initTransitDecor(ctx)],
    ['trainsPedsLife', () => initTrainsPedsLife(ctx)],
  ];

  (async () => {
    const _MESH_TASKS = new Set(['lmkFlushStage1', 'monasHIPlazas', 'streetFurniture', 'transitDecor', 'trainsPedsLife']);
    const _BUDGET_MS = mLite ? 10 : 12;
    ctx.state.stage1Active = true;
    await yieldFrame();

    // 1. Central Jakarta (loaded dynamically on both Desktop and Mobile)
    try {
      const centralMod = await step('loadCentralChunk', () => import('./world/landmarks/stage1-central.js'));
      await runLandmarkBatch('central', centralMod.getCentralLandmarkTasks(ctx, mLite ? pendingCentral : null), true);
    } catch (e) {
      console.error('[Stage1 central]', e);
    }

    // 2. Desktop progressively loads West + South; Mobile defers West & South on-demand until camera pans there.
    if (!mLite) {
      try {
        const westMod = await step('loadWestChunk', () => import('./world/landmarks/stage1-west.js'));
        await runLandmarkBatch('west', westMod.getWestLandmarkTasks(ctx), false);
        _districtState.west = 'done';
      } catch (e) {
        console.error('[Stage1 west]', e);
      }
      try {
        const southMod = await step('loadSouthChunk', () => import('./world/landmarks/stage1-south.js'));
        await runLandmarkBatch('south', southMod.getSouthLandmarkTasks(ctx), false);
        _districtState.south = 'done';
      } catch (e) {
        console.error('[Stage1 south]', e);
      }
    }

    let _sliceStart = performance.now();
    for (const [name, fn] of tailStage1Tasks) {
      const isMeshEmit = _MESH_TASKS.has(name);
      if (isMeshEmit || (performance.now() - _sliceStart) >= _BUDGET_MS) {
        await yieldFrame();
        if (mLite && name.startsWith('lmkFlush')) await yieldFrame();
        _sliceStart = performance.now();
      }
      try {
        await step(name, fn);
      } catch (e) {
        console.error(`[Stage1 ${name}]`, e);
      }
      if (isMeshEmit) {
        await yieldFrame();
        await step(name + '/split', () => ctx.giantSplitter?.run());
        await yieldFrame();
        await step(name + '/scan', () => { ctx.coldStore?.scan(); ctx.freezeStaticMatrices?.(); });
        _sliceStart = performance.now();
      }
    }
    await yieldFrame();
    ctx.giantSplitter?.run();
    await yieldFrame();
    ctx.coldStore?.scan();
    await ctx.precompileStage1Shaders?.();

    if (!mLite || allDistrictsMounted()) {
      _runFullBootCleanup();
    } else {
      _runEarlyBootCleanup();
      // Mobile: immediately purge Central/North/East polygon rings & non-building raw arrays,
      // retaining only West/South building records needed if user pans there later.
      if (Array.isArray(ctx.FT)) {
        for (let i = 0; i < ctx.FT.length; i++) {
          const f = ctx.FT[i], r = f?.rec;
          if (!r) continue;
          const keepForDeferred = (f.cx < -800) || (f.cz > 1300);
          if (!keepForDeferred) r._rings = r._ring = r._c = undefined;
        }
      }
      if (ctx.REC) {
        if (Array.isArray(ctx.REC.a)) ctx.REC.a.length = 0;
        if (Array.isArray(ctx.REC.p)) ctx.REC.p.length = 0;
        if (Array.isArray(ctx.REC.l)) ctx.REC.l.length = 0;
      }
    }
    const spEl = ctx.$?.('#sp');
    if (spEl) spEl.textContent = (ctx.PEDS?.length || 0).toLocaleString('id-ID');
    ctx.state.stage1Active = false;
    ctx.state.hydrationDone = true;
    ctx.freezeStaticMatrices?.();
    ctx.state._rescanShadows = true;
    window.__modKey = '';
    ctx.applyWorldModeVisibility?.((ctx.CEL?.cur || 0) > 0.35, true);
    if (ctx.SH) ctx.SH.needStatic = true;
    if (ctx.DYN) ctx.DYN.scanF = -999;
    window.__bootProfile.hydratedMs = Math.round(performance.now() - _tBoot0);
    window.__bootGuardDone?.();
    window.__bootProfile.top = _prof.slice().sort((a, b) => b[1] - a[1]).slice(0, 12);
    _publishBootDataset(true);
  })();
}

boot().catch(err => {
  console.error('[JakSim boot failed]', err);
  window.__bootGuardFail?.();
  const el = document.getElementById('err');
  if (el) {
    el.style.display = 'block';
    el.textContent = 'Boot error: ' + (err?.message || String(err));
  }
});
