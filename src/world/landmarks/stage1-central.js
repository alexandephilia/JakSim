import { initMonasParkAndBI } from './monas-park-bi.js';
import { initMonasMerdekaCorridors } from './monas-merdeka-corridors.js';
import { initMonasRingOuterBlocks } from './monas-ring-outer-blocks.js';
import { initMajapahitIslandPark } from './majapahit-island-park.js';
import { initMonasSouthAndRing } from './monas-south-ring.js';
import { initPejambonRspadKkp } from './pejambon-rspad-kkp.js';
import { initThamrinNineHI } from './thamrin-nine-hi.js';
import { initThamrinCorridor } from './thamrin-corridor.js';
import { initThamrinPrecinctDetail } from './thamrin-precinct-detail.js';
import { initThamrinCfdShowcase } from './thamrin-cfd-showcase.js';
import { initKebonSirihHotels } from './kebon-sirih-hotels.js';
import { initKaretHotels } from './karet-hotels.js';
import { initGrandSahid } from './grand-sahid.js';
import { initPlazaIndonesiaSurroundings } from './plaza-indonesia-surroundings.js';
import { initDukuhAtasKotaBni } from './dukuh-atas-kota-bni.js';
import { initHeritageNorthWest } from './heritage-north-west.js';
import { initPasarBaruDistrict } from './pasar-baru-district.js';
import { initMerdekaSelatanCivic } from './merdeka-selatan-civic.js';
import { initPrasastiDistrict } from './prasasti-district.js';
import { initJuandaCorridor } from './juanda-corridor.js';
import { initMabesadVeteran } from './mabesad-veteran.js';
import { initJuandaStation } from './juanda-station.js';
import { initBantengPrecinct } from './banteng-precinct.js';
import { initSabang } from './sabang.js';
import { initStreetLots } from './street-lots.js';

export function getCentralLandmarkTasks(ctx) {
  return [
    ['monasParkBI', () => initMonasParkAndBI(ctx)],
    ['monasMerdekaCorridors', () => initMonasMerdekaCorridors(ctx)],
    ['monasRingOuterBlocks', () => initMonasRingOuterBlocks(ctx)],
    ['majapahitIslandPark', () => initMajapahitIslandPark(ctx)],
    ['monasSouthRing', () => initMonasSouthAndRing(ctx)],
    ['merdekaSelatanCivic', () => initMerdekaSelatanCivic(ctx)],
    ['pejambonRspadKkp', () => initPejambonRspadKkp(ctx)],
    ['heritageNW', () => initHeritageNorthWest(ctx)],
    ['pasarBaruDistrict', () => initPasarBaruDistrict(ctx)],
    ['prasastiDistrict', () => initPrasastiDistrict(ctx)],
    ['thamrinNineHI', () => initThamrinNineHI(ctx)],
    ['thamrinCorridor', () => initThamrinCorridor(ctx)],
    ['thamrinPrecinctDetail', () => initThamrinPrecinctDetail(ctx)],
    ['thamrinCfdShowcase', () => initThamrinCfdShowcase(ctx)],
    ['kebonSirihHotels', () => initKebonSirihHotels(ctx)],
    ['karetHotels', () => initKaretHotels(ctx)],
    ['grandSahid', () => initGrandSahid(ctx)],
    ['plazaIndonesiaSurroundings', () => initPlazaIndonesiaSurroundings(ctx)],
    ['dukuhAtasKotaBni', () => initDukuhAtasKotaBni(ctx)],
    ['sabang', () => initSabang(ctx)],
    ['juandaCorridor', () => initJuandaCorridor(ctx)],
    ['mabesadVeteran', () => initMabesadVeteran(ctx)],
    ['juandaStation', () => initJuandaStation(ctx)],
    ['bantengPrecinct', () => initBantengPrecinct(ctx)],
    ['streetLots', () => initStreetLots(ctx)],
  ];
}
