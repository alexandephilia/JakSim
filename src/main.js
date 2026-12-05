import './styles/main.css';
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
import { initTanahAbangSlipi } from './world/landmarks/tanah-abang-slipi.js';
import { initRoxyGrogol } from './world/landmarks/roxy-grogol.js';
import { initMonasParkAndBI } from './world/landmarks/monas-park-bi.js';
import { initMonasSouthAndRing } from './world/landmarks/monas-south-ring.js';
import { initThamrinNineHI } from './world/landmarks/thamrin-nine-hi.js';
import { initThamrinCorridor } from './world/landmarks/thamrin-corridor.js';
import { initKebonSirihHotels } from './world/landmarks/kebon-sirih-hotels.js';
import { initSenayanGbkDpr } from './world/landmarks/senayan-gbk-dpr.js';
import { initScbdSemanggi } from './world/landmarks/scbd-semanggi.js';
import { initBlokmCswMbloc } from './world/landmarks/blokm-csw-mbloc.js';
import { initSudirmanKuninganGatsu } from './world/landmarks/sudirman-kuningan-gatsu.js';
import { initSemanggiQuadrant } from './world/landmarks/semanggi-quadrant.js';
import { initJakselEnvDetails } from './world/streetscape/jaksel-env-details.js';
import { initMonasHIPlazas } from './world/landmarks/monas-hi-plazas.js';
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
  const step = async (name, fn) => {
    const t0 = performance.now();
    const res = await fn();
    _prof.push([name, Math.round(performance.now() - t0)]);
    return res;
  };
  const ctx = {
    state: {},
    worldB: null,
    worldBPromise: null,
    // volCloudMat uses analytic C1 _vn3() and never samples uNoise3D — skip wasted 1M-hash CPU 3D texture build at boot
    cloudNoise3D: null,
    WORLD_ANCHORS: { seats: [], crosswalks: [], sidewalks: [], halteDecks: [], pklSpots: [] },
  };

  await step('dom', () => initDom(ctx));
  await step('osmData', () => initOsmData(ctx));
  await step('math', () => initMath(ctx));
  await step('renderer', () => initRenderer(ctx));
  await step('buildingMat', () => initBuildingMat(ctx));
  await step('facadeModules', () => initFacadeModules(ctx));
  await step('ground', () => initGround(ctx));
  await step('roads', () => initRoads(ctx));
  await step('osmBuildings', () => initOsmBuildings(ctx));
  await step('landmarkToolkit', () => initLandmarkToolkit(ctx));
  await step('landmarks', () => {
    initIstanaMA(ctx);
    initKatedralIstiqlalHI(ctx);
    initBantengWave1(ctx);
    initTomangCideng(ctx);
    initPodomoroCity(ctx);
    initCentralPark(ctx);
    initHeritageNorthWest(ctx);
  });
  await step('tamanAnggrek', () => initTamanAnggrekTrisakti(ctx));
  await step('landmarks2', async () => {
    initTanahAbangSlipi(ctx);
    initRoxyGrogol(ctx);
    initMonasParkAndBI(ctx);
    initMonasSouthAndRing(ctx);
    initThamrinNineHI(ctx);
    initThamrinCorridor(ctx);
    initKebonSirihHotels(ctx);
    initSenayanGbkDpr(ctx);
    initScbdSemanggi(ctx);
    initBlokmCswMbloc(ctx);
    initSudirmanKuninganGatsu(ctx);
    initSemanggiQuadrant(ctx);
    initJakselEnvDetails(ctx);
    await initMonasHIPlazas(ctx);
  });
  await step('vegAndBakes', () => initVegetationAndBakes(ctx));
  await step('traffic', () => initTraffic(ctx));
  await step('streetFurniture', () => initStreetFurniture(ctx));
  await step('surfaceMaps', () => initSurfaceMaps(ctx));
  await step('transitDecor', () => initTransitDecor(ctx));
  await step('trainsPedsLife', () => initTrainsPedsLife(ctx));
  await step('cloudsAviation', () => initCloudsAviationPrecip(ctx));
  await step('skyWeather', () => initSkyWeather(ctx));
  await step('postPipeline', () => initPostPipeline(ctx));
  await step('cameraHud', () => initCameraPickingHud(ctx));
  await step('shadowsWindAQ', () => initShadowsWindAQ(ctx));
  await step('audio', () => initAudio(ctx));
  await step('frameLoop', () => initFrameLoop(ctx));

  const totalMs = Math.round(performance.now() - _tBoot0);
  window.__bootProfile = { totalMs, steps: _prof, top: _prof.slice().sort((a, b) => b[1] - a[1]).slice(0, 12), vegProf: window.__vegProf, flProf: window.__flProf };
}

boot().catch(err => {
  console.error('[JakSim boot failed]', err);
  const el = document.getElementById('err');
  if (el) {
    el.style.display = 'block';
    el.textContent = 'Boot error: ' + (err?.message || String(err));
  }
});
