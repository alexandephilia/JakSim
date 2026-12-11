import { initTomangCideng } from './tomang-cideng.js';
import { initPodomoroCity } from './podomoro-city.js';
import { initCentralPark } from './central-park.js';
import { initTamanAnggrekTrisakti } from './taman-anggrek-trisakti.js';
import { initTomangRayaCorridor } from './tomang-raya-corridor.js';
import { initTomangMidCorridor } from './tomang-mid-corridor.js';
import { initTomangBridgeCorridor } from './tomang-bridge-corridor.js';
import { initGrogolTrisaktiUntar } from './grogol-trisakti-untar.js';
import { initGrogolCampus } from './grogol-campus.js';
import { initKyaiTapaCivic } from './kyai-tapa-civic.js';
import { initJatibaru } from './jatibaru.js';
import { initTanahAbangSlipi } from './tanah-abang-slipi.js';
import { initRoxyGrogol } from './roxy-grogol.js';
import { initPetojoSchoolCluster } from './petojo-school-cluster.js';

export function getWestLandmarkTasks(ctx) {
  return [
    ['tomangCideng', () => initTomangCideng(ctx)],
    ['podomoroCity', () => initPodomoroCity(ctx)],
    ['centralPark', () => initCentralPark(ctx)],
    ['tamanAnggrek', () => initTamanAnggrekTrisakti(ctx)],
    ['tomangRayaCorridor', () => initTomangRayaCorridor(ctx)],
    ['tomangMidCorridor', () => initTomangMidCorridor(ctx)],
    ['tomangBridgeCorridor', () => initTomangBridgeCorridor(ctx)],
    ['grogolTrisaktiUntar', () => initGrogolTrisaktiUntar(ctx)],
    ['grogolCampus', () => initGrogolCampus(ctx)],
    ['kyaiTapaCivic', () => initKyaiTapaCivic(ctx)],
    ['tanahAbangSlipi', () => initTanahAbangSlipi(ctx)],
    ['jatibaru', () => initJatibaru(ctx)],
    ['roxyGrogol', () => initRoxyGrogol(ctx)],
    ['petojoSchoolCluster', () => initPetojoSchoolCluster(ctx)],
  ];
}
