import { initTomangCideng } from './tomang-cideng.js';
import { initPodomoroCity } from './podomoro-city.js';
import { initCentralPark } from './central-park.js';
import { initHeritageNorthWest } from './heritage-north-west.js';
import { initTamanAnggrekTrisakti } from './taman-anggrek-trisakti.js';
import { initTomangRayaCorridor } from './tomang-raya-corridor.js';
import { initTomangMidCorridor } from './tomang-mid-corridor.js';
import { initTomangBridgeCorridor } from './tomang-bridge-corridor.js';
import { initGrogolTrisaktiUntar } from './grogol-trisakti-untar.js';
import { initTanahAbangSlipi } from './tanah-abang-slipi.js';
import { initRoxyGrogol } from './roxy-grogol.js';

export function getWestLandmarkTasks(ctx) {
  return [
    ['tomangCideng', () => initTomangCideng(ctx)],
    ['podomoroCity', () => initPodomoroCity(ctx)],
    ['centralPark', () => initCentralPark(ctx)],
    ['heritageNW', () => initHeritageNorthWest(ctx)],
    ['tamanAnggrek', () => initTamanAnggrekTrisakti(ctx)],
    ['tomangRayaCorridor', () => initTomangRayaCorridor(ctx)],
    ['tomangMidCorridor', () => initTomangMidCorridor(ctx)],
    ['tomangBridgeCorridor', () => initTomangBridgeCorridor(ctx)],
    ['grogolTrisaktiUntar', () => initGrogolTrisaktiUntar(ctx)],
    ['tanahAbangSlipi', () => initTanahAbangSlipi(ctx)],
    ['roxyGrogol', () => initRoxyGrogol(ctx)],
  ];
}
