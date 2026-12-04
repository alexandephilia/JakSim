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
import { initFrameLoop } from './loop/frame-loop.js';

// css-ok: main.css sudah terpasang (import di atas dievaluasi lebih dulu); fonts-ok: font loader siap atau timeout 1,2 dtk
document.documentElement.classList.add('css-ok');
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
  const ctx = {
    state: {},
    worldB: null,
    worldBPromise: null,
    // volCloudMat uses analytic C1 _vn3() and never samples uNoise3D — skip wasted 1M-hash CPU 3D texture build at boot
    cloudNoise3D: null,
  };

  initDom(ctx);
  await initOsmData(ctx);
  initMath(ctx);
  initRenderer(ctx);
  initBuildingMat(ctx);
  initFacadeModules(ctx);
  await initGround(ctx);
  await initRoads(ctx);
  await initOsmBuildings(ctx);
  await initLandmarkToolkit(ctx);
  initIstanaMA(ctx);
  initKatedralIstiqlalHI(ctx);
  initBantengWave1(ctx);
  initTomangCideng(ctx);
  initPodomoroCity(ctx);
  initCentralPark(ctx);
  initHeritageNorthWest(ctx);
  await initTamanAnggrekTrisakti(ctx);
  initMonasHIPlazas(ctx);
  await initVegetationAndBakes(ctx);
  await initTraffic(ctx);
  await initStreetFurniture(ctx);
  await initSurfaceMaps(ctx);
  initTransitDecor(ctx);
  await initTrainsPedsLife(ctx);
  initCloudsAviationPrecip(ctx);
  await initSkyWeather(ctx);
  initPostPipeline(ctx);
  initCameraPickingHud(ctx);
  initShadowsWindAQ(ctx);
  await initFrameLoop(ctx);
}

boot().catch(err => {
  console.error('[JakSim boot failed]', err);
  const el = document.getElementById('err');
  if (el) {
    el.style.display = 'block';
    el.textContent = 'Boot error: ' + (err?.message || String(err));
  }
});
