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
import { initOsmData } from './data/osm-loader.js';
import { initMath } from './core/math.js';
import { initRenderer } from './engine/renderer.js';
import { initBuildingMat } from './world/buildings/building-mat.js';
import { initFacadeModules } from './world/buildings/facade-modules.js';
import { initGround } from './world/ground.js';
import { initRoads } from './world/roads.js';
import { initOsmBuildings } from './world/buildings/osm-buildings.js';
import { initLandmarkToolkit } from './world/landmarks/toolkit.js';
import { initIstanaMA } from './world/landmarks/istana-ma.js';
import { initKatedralIstiqlalHI } from './world/landmarks/katedral-istiqlal-hi.js';
import { initBantengWave1 } from './world/landmarks/banteng-wave1.js';
import { initTomangCideng } from './world/landmarks/tomang-cideng.js';
import { initPodomoroCity } from './world/landmarks/podomoro-city.js';
import { initCentralPark } from './world/landmarks/central-park.js';
import { initHeritageNorthWest } from './world/landmarks/heritage-north-west.js';
import { initTamanAnggrekTrisakti } from './world/landmarks/taman-anggrek-trisakti.js';
import { initTomangRayaCorridor } from './world/landmarks/tomang-raya-corridor.js';
import { initTomangBridgeCorridor } from './world/landmarks/tomang-bridge-corridor.js';
import { initGrogolTrisaktiUntar } from './world/landmarks/grogol-trisakti-untar.js';
import { initTanahAbangSlipi } from './world/landmarks/tanah-abang-slipi.js';
import { initRoxyGrogol } from './world/landmarks/roxy-grogol.js';
import { initMonasParkAndBI } from './world/landmarks/monas-park-bi.js';
import { initMonasSouthAndRing } from './world/landmarks/monas-south-ring.js';
import { initPejambonRspadKkp } from './world/landmarks/pejambon-rspad-kkp.js';
import { initThamrinNineHI } from './world/landmarks/thamrin-nine-hi.js';
import { initThamrinCorridor } from './world/landmarks/thamrin-corridor.js';
import { initThamrinCfdShowcase } from './world/landmarks/thamrin-cfd-showcase.js';
import { initKebonSirihHotels } from './world/landmarks/kebon-sirih-hotels.js';
import { initSenayanGbkDpr } from './world/landmarks/senayan-gbk-dpr.js';
import { initScbdSemanggi } from './world/landmarks/scbd-semanggi.js';
import { initBlokmCswMbloc } from './world/landmarks/blokm-csw-mbloc.js';
import { initSudirmanKuninganGatsu } from './world/landmarks/sudirman-kuningan-gatsu.js';
import { initSemanggiQuadrant } from './world/landmarks/semanggi-quadrant.js';
import { initJakartaNotableMalls } from './world/landmarks/jakarta-notable-malls.js';
import { initJakselEnvDetails } from './world/streetscape/jaksel-env-details.js';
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

async function boot() {
  const _tBoot0 = performance.now();
  const _prof = [];
  const _heapDeltas = [];
  const step = async (name, fn) => {
    const h0 = performance.memory?.usedJSHeapSize || 0;
    const t0 = performance.now();
    const res = await fn();
    const h1 = performance.memory?.usedJSHeapSize || 0;
    _prof.push([name, Math.round(performance.now() - t0)]);
    if (h0 && h1) _heapDeltas.push([name, +((h1 - h0) / 1048576).toFixed(1), +(h1 / 1048576).toFixed(1)]);
    return res;
  };
  const ctx = {
    state: { hydrationDone: false, _loopFaultCount: 0 },
    resources: createResourceRegistry(),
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
  } else {
    const prebakedPromise = loadPrebakedAssets(import.meta.env?.BASE_URL || './', ctx.tileDecodePool, prebakedOpts);
    await step('osmData', () => initOsmData(ctx));
    ctx.PREBAKED = await prebakedPromise;
  }
  await step('math', () => initMath(ctx));
  await step('renderer', () => initRenderer(ctx));
  ctx.tileStream = createTileStreamManager(ctx);
  await step('buildingMat', () => initBuildingMat(ctx));
  await step('facadeModules', () => initFacadeModules(ctx));
  await step('ground', () => initGround(ctx));
  await step('roads', () => initRoads(ctx));
  await step('osmBuildings', () => initOsmBuildings(ctx));
  await step('landmarkToolkit', () => initLandmarkToolkit(ctx));
  await step('coreLandmarks', () => {
    /* Build 100% of Monas Hero Core + Istana + Katedral + Istiqlal + Banteng + Bundaran HI Plaza in Stage 0
       so Tugu Monas 132m, Silang Monas, Reflecting Pools, Istiqlal Minaret/Dome & HI appear INSTANTLY on Frame 1! */
    initIstanaMA(ctx);
    initBantengWave1(ctx);
    initKatedralIstiqlalHI(ctx);
    initMonasHeroCore(ctx);
    if (ctx.LMK?.bins?.size) ctx.LMK.flush();
  });
  await step('vegAndBakes', () => initVegetationAndBakes(ctx));
  await step('traffic', () => initTraffic(ctx));
  await step('surfaceMaps', () => initSurfaceMaps(ctx));
  await step('cloudsAviation', () => initCloudsAviationPrecip(ctx));
  await step('skyWeather', () => initSkyWeather(ctx));
  await step('postPipeline', () => initPostPipeline(ctx));
  await step('cameraHud', () => initCameraPickingHud(ctx));
  await step('audio', () => initAudio(ctx));
  await step('shadowsWindAQ', () => initShadowsWindAQ(ctx));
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

  // Stage 1: Budgeted post-reveal hydration (yields between modules so user can pan/zoom immediately)
  const yieldFrame = () => new Promise(r => requestAnimationFrame(r));
  const flushChunk = (withShadows = false) => () => {
    if (ctx.LMK?.bins?.size) ctx.LMK.flush();
    ctx.rebuildPickIndex?.();
    window.__modKey = '';
    if (withShadows) {
      ctx.shadowRegistry?.markDirty?.();
      if (ctx.SH) ctx.SH.needStatic = true;
    }
  };
  const stage1Tasks = [
    ['tomangCideng', () => initTomangCideng(ctx)],
    ['podomoroCity', () => initPodomoroCity(ctx)],
    ['monasParkBI', () => initMonasParkAndBI(ctx)],
    ['monasSouthRing', () => initMonasSouthAndRing(ctx)],
    ['pejambonRspadKkp', () => initPejambonRspadKkp(ctx)],
    ['thamrinNineHI', () => initThamrinNineHI(ctx)],
    ['thamrinCorridor', () => initThamrinCorridor(ctx)],
    ['thamrinCfdShowcase', () => initThamrinCfdShowcase(ctx)],
    ['kebonSirihHotels', () => initKebonSirihHotels(ctx)],
    ['lmkFlushCentral', flushChunk(true)],
    ['centralPark', () => initCentralPark(ctx)],
    ['heritageNW', () => initHeritageNorthWest(ctx)],
    ['tamanAnggrek', () => initTamanAnggrekTrisakti(ctx)],
    ['tomangRayaCorridor', () => initTomangRayaCorridor(ctx)],
    ['tomangBridgeCorridor', () => initTomangBridgeCorridor(ctx)],
    ['grogolTrisaktiUntar', () => initGrogolTrisaktiUntar(ctx)],
    ['tanahAbangSlipi', () => initTanahAbangSlipi(ctx)],
    ['roxyGrogol', () => initRoxyGrogol(ctx)],
    ...(mLite ? [['lmkFlushWest', flushChunk(false)]] : []),
    ['senayanGbkDpr', () => initSenayanGbkDpr(ctx)],
    ['scbdSemanggi', () => initScbdSemanggi(ctx)],
    ['blokmCswMbloc', () => initBlokmCswMbloc(ctx)],
    ['sudirmanKuninganGatsu', () => initSudirmanKuninganGatsu(ctx)],
    ['semanggiQuadrant', () => initSemanggiQuadrant(ctx)],
    ['jakartaNotableMalls', () => initJakartaNotableMalls(ctx)],
    ['jakselEnvDetails', () => initJakselEnvDetails(ctx)],
    ['monasHIPlazas', () => initMonasHIPlazas(ctx)],
    ['lmkFlushStage1', () => {
      if (ctx.LMK?.bins?.size) ctx.LMK.flush();
      ctx.flushStage1Trees?.();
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
    for (const [name, fn] of stage1Tasks) {
      await yieldFrame();
      if (mLite && name.startsWith('lmkFlush')) await yieldFrame();
      try {
        await step(name, fn);
      } catch (e) {
        console.error(`[Stage1 ${name}]`, e);
      }
    }
    const spEl = ctx.$?.('#sp');
    if (spEl) spEl.textContent = (ctx.PEDS?.length || 0).toLocaleString('id-ID');
    ctx.freezeStaticMatrices?.();
    ctx.state.hydrationDone = true;
    ctx.state._rescanShadows = true;
    window.__modKey = '';
    ctx.applyWorldModeVisibility?.((ctx.CEL?.cur || 0) > 0.35, true);
    if (ctx.SH) ctx.SH.needStatic = true;
    if (ctx.DYN) ctx.DYN.scanF = -999;
    window.__bootProfile.hydratedMs = Math.round(performance.now() - _tBoot0);
    window.__bootProfile.top = _prof.slice().sort((a, b) => b[1] - a[1]).slice(0, 12);
    _publishBootDataset(true);
  })();
}

boot().catch(err => {
  console.error('[JakSim boot failed]', err);
  const el = document.getElementById('err');
  if (el) {
    el.style.display = 'block';
    el.textContent = 'Boot error: ' + (err?.message || String(err));
  }
});
