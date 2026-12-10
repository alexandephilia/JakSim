import { createFacadeRegistrar } from '../landmark-demand.js';
import { initMonasParkAndBI } from './monas-park-bi.js';
import { initMonasMerdekaCorridors } from './monas-merdeka-corridors.js';
import { initMonasRingOuterBlocks } from './monas-ring-outer-blocks.js';
import { initMonasSouthAndRing } from './monas-south-ring.js';
import { initPejambonRspadKkp } from './pejambon-rspad-kkp.js';
import { initThamrinNineHI } from './thamrin-nine-hi.js';
import { initThamrinCorridor } from './thamrin-corridor.js';
import { initThamrinPrecinctDetail } from './thamrin-precinct-detail.js';
import { initThamrinCfdShowcase } from './thamrin-cfd-showcase.js';
import { initKebonSirihHotels } from './kebon-sirih-hotels.js';
import { initKaretHotels, prepareKaretHotels } from './karet-hotels.js';
import { initGrandSahid, prepareGrandSahid } from './grand-sahid.js';
import { initPlazaIndonesiaSurroundings } from './plaza-indonesia-surroundings.js';
import { initDukuhAtasKotaBni, prepareDukuhAtas } from './dukuh-atas-kota-bni.js';

export function getCentralLandmarkTasks(ctx, deferred) {
  const facades = name => createFacadeRegistrar(ctx, deferred, name);
  // Keep only site-specific part/area records across mobile hydration cleanup.
  const karetPart = prepareKaretHotels(ctx);
  const dukuhRecords = prepareDukuhAtas(ctx);
  prepareGrandSahid(ctx);
  return [
    ['monasParkBI', () => initMonasParkAndBI(ctx)],
    ['monasMerdekaCorridors', () => initMonasMerdekaCorridors(ctx)],
    ['monasRingOuterBlocks', () => initMonasRingOuterBlocks(ctx)],
    ['monasSouthRing', () => initMonasSouthAndRing(ctx)],
    ['pejambonRspadKkp', () => initPejambonRspadKkp(ctx)],
    ['thamrinNineHI', () => initThamrinNineHI(ctx)],
    ['thamrinCorridor', () => initThamrinCorridor(ctx, facades('thamrinCorridor'))],
    ['thamrinPrecinctDetail', () => initThamrinPrecinctDetail(ctx)],
    ['thamrinCfdShowcase', () => initThamrinCfdShowcase(ctx, facades('thamrinCfdShowcase'))],
    ['kebonSirihHotels', () => initKebonSirihHotels(ctx, facades('kebonSirihHotels'))],
    ['karetHotels', () => initKaretHotels(ctx, karetPart), [-1100, -720, 1980, 2890]],
    ['grandSahid', () => initGrandSahid(ctx, true), [-950, -730, 2850, 3100]],
    ['plazaIndonesiaSurroundings', () => initPlazaIndonesiaSurroundings(ctx, facades('plazaIndonesiaSurroundings'))],
    ['dukuhAtasKotaBni', () => initDukuhAtasKotaBni(ctx, dukuhRecords), [-1090, 50, 1740, 2480]],
  ].filter(task => {
    if (!deferred || !task[2]) return true;
    const [name, build, bounds] = task;
    deferred.push({ name, build, bounds });
    return false;
  });
}
