/**
 * JakSim Authoritative Spatial Zone Policy & Restricted Compound Registry.
 *
 * Pure ES module (zero Three.js dependency, zero Math.random()) shared by BOTH:
 *  - Build-time compiler (`scripts/world-compiler/site-ownership.mjs`, `scripts/compile-parcels.mjs`)
 *  - Runtime extrusion & dressing (`src/world/buildings/osm-buildings.js`, `src/world/buildings/place-emitter.js`)
 *
 * Replaces fragile per-ID blacklists with declarative spatial laws:
 * untyped/generic OSM footprints inside restricted state, monument, religious,
 * parliament, sports, or rail-terminal compounds can NEVER fall back to residential
 * housing (`rumah`, `kampung`, `villa`), commercial strips (`ruko`), village clay roofs (`rf=1`),
 * or simulated retail brands.
 */

// OSM contributors, ODbL. jaksim-20261208.osm.pbf projected with jakpus.json.gz meta.o.
// MA uses the authored ground boundary. Bboxes only reject disjoint candidates.
import { intersection } from 'polyclip-ts';
import { CIVIC_KIND, INFERRED_LU, INFERRED_TYP } from '../buildings/civic-taxonomy.js';
import regionalSuppress from '../buildings/regional-suppress.json' with { type: 'json' };

export const REGIONAL_SUPPRESS_MANIFEST = regionalSuppress;
export const DEV_QUARANTINE_STORAGE_KEY = 'jaksim.regionalSuppressQueue';

let _devQuarantineCache = null;
let _devQuarantineRaw = null;

export function refreshDevQuarantineCache() {
  _devQuarantineCache = null;
  _devQuarantineRaw = null;
  return _readDevQuarantineIds();
}

function _readDevQuarantineIds() {
  const ls = globalThis?.localStorage;
  if (!ls || typeof ls.getItem !== 'function') return null;
  try {
    const raw = ls.getItem(DEV_QUARANTINE_STORAGE_KEY);
    if (!raw) {
      _devQuarantineRaw = null;
      _devQuarantineCache = null;
      return null;
    }
    if (raw === _devQuarantineRaw && _devQuarantineCache) return _devQuarantineCache;
    const parsed = JSON.parse(raw);
    const items = Array.isArray(parsed) ? parsed : (Array.isArray(parsed?.entries) ? parsed.entries : []);
    const next = new Set();
    for (let i = 0; i < items.length; i++) {
      const entry = items[i];
      const id = typeof entry === 'string' ? entry : (entry?.id != null ? String(entry.id) : '');
      if (id) next.add(id);
    }
    _devQuarantineRaw = raw;
    _devQuarantineCache = next.size > 0 ? next : null;
    return _devQuarantineCache;
  } catch {
    return null;
  }
}

export const ZONE_CLASS = Object.freeze({
  STATE_PALACE: 'state_palace',
  JUDICIAL_CIVIC: 'judicial_civic',
  MONUMENT_PARK: 'monument_park',
  RELIGIOUS_COMPOUND: 'religious_compound',
  CIVIC_MINISTRY: 'civic_ministry',
  PARLIAMENT: 'parliament',
  SPORTS_COMPLEX: 'sports_complex',
  RAIL_TERMINAL: 'rail_terminal',
});

const FORBIDDEN_RES_COM = Object.freeze(['rumah', 'kampung', 'villa', 'ruko', 'hotel', 'komersial']);
const FORBIDDEN_RES_ONLY = Object.freeze(['rumah', 'kampung', 'villa', 'ruko']);
const RES_TYP_CODES = new Set([
  INFERRED_TYP.KAMPUNG,
  INFERRED_TYP.RUMAH,
  INFERRED_TYP.VILLA,
  INFERRED_TYP.RUKO,
]);
const RES_COM_TYP_CODES = new Set([
  INFERRED_TYP.KAMPUNG,
  INFERRED_TYP.RUMAH,
  INFERRED_TYP.VILLA,
  INFERRED_TYP.RUKO,
  INFERRED_TYP.HOTEL,
  INFERRED_TYP.KOMERSIAL,
]);

/**
 * Authoritative restricted compound footprints in JakSim world XZ meters.
 * Every bbox `[x0, z0, x1, z1]` is derived from verified OSM landmark & area coordinates
 * in `public/data/jakpus.json.gz` (tight to compound walls, zero bleed into residential streets).
 */
export const RESTRICTED_COMPOUNDS = Object.freeze([
  Object.freeze({
    id: 'istana_presiden_setneg',
    name: 'Kompleks Istana Kepresidenan & Kemensetneg RI',
    zoneClass: ZONE_CLASS.STATE_PALACE,
    source: 'w499205074',
    bbox: Object.freeze([-700.37, -1784.47, -210.33, -1385.66]),
    ring: Object.freeze([[-700.37,-1714.21],[-661.57,-1535.07],[-655.82,-1513.26],[-649.4,-1495.98],[-635.74,-1472.98],[-613.96,-1444.56],[-598.82,-1426.86],[-581.16,-1415.07],[-552.33,-1400.88],[-532.47,-1393.83],[-511.1,-1390.45],[-474.81,-1388.21],[-463.16,-1387.49],[-457.62,-1387.36],[-403.05,-1386.02],[-391.4,-1385.96],[-266.73,-1385.66],[-210.33,-1388.6],[-220.42,-1505.08],[-234.96,-1637.77],[-247.58,-1772.97],[-259.74,-1784.47],[-411.44,-1773.55],[-451.59,-1769.05],[-496.98,-1763.98],[-505.87,-1762.98],[-612.62,-1755.92],[-634.16,-1754.63],[-679.59,-1752.69],[-687.17,-1743.4],[-698.44,-1726.73],[-700.37,-1714.21]].map(Object.freeze)),
    forbiddenTypologies: FORBIDDEN_RES_COM,
    forbiddenTypCodes: RES_COM_TYP_CODES,
    fallbackTypology: 'ancillary',
    fallbackTypCode: INFERRED_TYP.ANCILLARY,
    fallbackLu: INFERRED_LU.CIVIC_INST,
    fallbackCivicKind: CIVIC_KIND.KEMENTERIAN,
    allowResidential: false,
    allowGenericRoof: false,
    allowSimulatedRetail: false,
    quarantineTinyAreaM2: 18,
  }),
  Object.freeze({
    id: 'mahkamah_agung',
    name: 'Kompleks Mahkamah Agung RI',
    zoneClass: ZONE_CLASS.JUDICIAL_CIVIC,
    source: 'ground.js MA_BOUND',
    bbox: Object.freeze([-209, -1618, -54, -1379.5]),
    ring: Object.freeze([[-196,-1380],[-54,-1379.5],[-56,-1618],[-209,-1618],[-196,-1380]].map(Object.freeze)),
    forbiddenTypologies: FORBIDDEN_RES_COM,
    forbiddenTypCodes: RES_COM_TYP_CODES,
    fallbackTypology: 'ancillary',
    fallbackTypCode: INFERRED_TYP.ANCILLARY,
    fallbackLu: INFERRED_LU.CIVIC_INST,
    fallbackCivicKind: CIVIC_KIND.KEMENTERIAN,
    allowResidential: false,
    allowGenericRoof: false,
    allowSimulatedRetail: false,
    quarantineTinyAreaM2: 18,
  }),
  Object.freeze({
    id: 'monas_medan_merdeka',
    name: 'Kawasan Monumen Nasional (Medan Merdeka)',
    zoneClass: ZONE_CLASS.MONUMENT_PARK,
    source: 'w628537709',
    bbox: Object.freeze([-494.37, -1335.81, 383.23, -380.91]),
    ring: Object.freeze([[-494.37,-445.85],[-493.97,-439.56],[-492.8,-433.1],[-490.88,-422.4],[-486.99,-417.07],[-481.42,-416.89],[-474.1,-421.76],[-455.54,-443.66],[-410.32,-408.81],[-395.45,-427.25],[-344.86,-490.79],[-322.11,-494.21],[-319.39,-496.68],[-317.89,-498.05],[-315.78,-499.97],[-313.79,-501.76],[-311.16,-504.16],[-210.26,-506.23],[-113.89,-508.52],[-113.18,-396.64],[-113.08,-380.91],[-74.27,-381.31],[-72.78,-381.36],[-65.7,-381.58],[-57.88,-381.81],[-57.21,-381.85],[-40.98,-382.52],[-39.75,-382.57],[-32.33,-382.9],[-24.49,-383.3],[-24.1,-383.32],[15.13,-384.5],[35.71,-385.12],[207.16,-390.28],[358.33,-395.74],[371.12,-397.37],[378.14,-402.56],[382.49,-413.23],[383.23,-428.25],[382.6,-436.47],[378.84,-445.93],[369.15,-460.99],[299.98,-533.6],[305.77,-539.19],[309.51,-543.37],[315.72,-549.45],[329.37,-563.6],[330.72,-564.99],[334.65,-569.16],[343.73,-578.35],[268.88,-652.53],[265.26,-661.4],[265.07,-669.45],[265.21,-676.22],[271.32,-864.26],[272.48,-919.98],[285.4,-933.02],[252.39,-1123.89],[240.85,-1124.35],[218.54,-1123.08],[209.97,-1121.02],[202.06,-1118.41],[192.64,-1113.16],[185.18,-1119.53],[178.7,-1124.11],[167.61,-1131.95],[161.76,-1136.07],[146.96,-1146.53],[140.68,-1150.96],[133.24,-1156.22],[129.03,-1159.19],[135.59,-1168.13],[159.57,-1207.22],[183.44,-1281.59],[184.13,-1293.8],[180.51,-1308.42],[173.43,-1317.38],[165.38,-1324.29],[159.73,-1327.23],[153.22,-1328.65],[147.14,-1328.97],[142.01,-1329.45],[-235.2,-1334.27],[-387.96,-1335.67],[-392.86,-1335.81],[-397.75,-1334.89],[-401.88,-1332.03],[-403.68,-1328.2],[-403.47,-1323.62],[-402.3,-1319.36],[-399.58,-1314.45],[-396.53,-1310.29],[-394.38,-1307.59],[-400.19,-1300.53],[-396.5,-1298.34],[-397.78,-1297.03],[-405.17,-1289.43],[-410.99,-1284.02],[-412.43,-1282.54],[-421.87,-1273.02],[-423.28,-1271.59],[-429.15,-1265.45],[-431.26,-1263.15],[-432.47,-1261.94],[-435.92,-1265.22],[-447.81,-1275.23],[-455.72,-1278.19],[-463.67,-1278.47],[-469.52,-1275.84],[-474.71,-1270.85],[-477.31,-1264.17],[-478.28,-1217.82],[-494.37,-445.85]].map(Object.freeze)),
    forbiddenTypologies: FORBIDDEN_RES_COM,
    forbiddenTypCodes: RES_COM_TYP_CODES,
    fallbackTypology: 'ancillary',
    fallbackTypCode: INFERRED_TYP.ANCILLARY,
    fallbackLu: INFERRED_LU.PARK_GREEN,
    fallbackCivicKind: CIVIC_KIND.NONE,
    allowResidential: false,
    allowGenericRoof: false,
    allowSimulatedRetail: false,
    quarantineTinyAreaM2: 16,
  }),
  Object.freeze({
    id: 'masjid_istiqlal',
    name: 'Kompleks Masjid Istiqlal',
    zoneClass: ZONE_CLASS.RELIGIOUS_COMPOUND,
    source: 'w1582428321',
    bbox: Object.freeze([268.37, -1713.09, 517.95, -1327.24]),
    ring: Object.freeze([[268.37,-1394.84],[279.62,-1391.76],[318.49,-1402.9],[323.33,-1378.34],[331.54,-1375.82],[359.85,-1361.91],[387.05,-1348.54],[397.76,-1342.26],[415.25,-1331.95],[429.93,-1327.24],[436.76,-1327.97],[443.89,-1332.03],[453.68,-1344.12],[465.56,-1354.14],[477.73,-1371.39],[491.98,-1388.06],[507.27,-1415.62],[513.06,-1431.84],[517.95,-1457.06],[511.42,-1471.94],[494.51,-1485.06],[483.98,-1504.3],[480.9,-1508.38],[469.39,-1522.0],[465.42,-1527.67],[450.42,-1586.16],[432.47,-1661.4],[428.75,-1697.22],[429.55,-1703.6],[430.81,-1713.09],[415.14,-1712.44],[392.75,-1708.07],[378.79,-1704.28],[363.81,-1701.06],[348.49,-1698.23],[334.27,-1695.57],[329.48,-1649.93],[323.9,-1613.1],[314.71,-1574.24],[301.96,-1524.2],[298.62,-1507.65],[268.37,-1394.84]].map(Object.freeze)),
    forbiddenTypologies: FORBIDDEN_RES_COM,
    forbiddenTypCodes: RES_COM_TYP_CODES,
    fallbackTypology: 'ancillary',
    fallbackTypCode: INFERRED_TYP.ANCILLARY,
    fallbackLu: INFERRED_LU.CIVIC_INST,
    fallbackCivicKind: CIVIC_KIND.MASJID,
    allowResidential: false,
    allowGenericRoof: false,
    allowSimulatedRetail: false,
    quarantineTinyAreaM2: 18,
  }),
  Object.freeze({
    id: 'katedral_jakarta',
    name: 'Kompleks Gereja Katedral Jakarta',
    zoneClass: ZONE_CLASS.RELIGIOUS_COMPOUND,
    source: 'w1553936291',
    bbox: Object.freeze([537.55, -1700.75, 708.25, -1548.17]),
    ring: Object.freeze([[537.55,-1670.83],[584.44,-1564.6],[591.05,-1551.71],[609.23,-1548.17],[708.25,-1594.0],[672.9,-1665.52],[657.62,-1658.74],[654.8,-1665.22],[646.94,-1662.13],[634.49,-1687.22],[612.72,-1676.1],[600.19,-1700.75],[537.55,-1670.83]].map(Object.freeze)),
    forbiddenTypologies: FORBIDDEN_RES_COM,
    forbiddenTypCodes: RES_COM_TYP_CODES,
    fallbackTypology: 'ancillary',
    fallbackTypCode: INFERRED_TYP.ANCILLARY,
    fallbackLu: INFERRED_LU.CIVIC_INST,
    fallbackCivicKind: CIVIC_KIND.GEREJA,
    allowResidential: false,
    allowGenericRoof: false,
    allowSimulatedRetail: false,
    quarantineTinyAreaM2: 18,
  }),
  Object.freeze({
    id: 'lapangan_banteng',
    name: 'Taman Lapangan Banteng',
    zoneClass: ZONE_CLASS.MONUMENT_PARK,
    source: 'w28705164',
    bbox: Object.freeze([610.93, -1694.4, 1022.62, -1270.62]),
    ring: Object.freeze([[610.93,-1515.97],[612.73,-1506.4],[651.83,-1422.82],[656.86,-1411.67],[673.99,-1377.3],[676.2,-1370.74],[682.79,-1356.68],[690.9,-1339.01],[702.09,-1314.4],[704.57,-1308.98],[713.05,-1295.87],[720.28,-1287.16],[727.79,-1278.12],[737.84,-1272.71],[749.32,-1270.62],[764.82,-1271.58],[971.39,-1371.85],[978.4,-1375.97],[984.97,-1378.3],[1000.08,-1389.82],[1006.64,-1396.38],[1012.42,-1404.93],[1014.26,-1409.18],[1021.17,-1425.16],[1022.62,-1441.06],[1021.7,-1447.88],[986.54,-1530.52],[971.85,-1566.37],[958.58,-1598.54],[923.53,-1680.86],[918.81,-1687.16],[912.34,-1694.4],[909.06,-1690.15],[901.48,-1683.6],[806.82,-1634.68],[629.51,-1546.17],[622.4,-1539.34],[613.27,-1528.13],[611.14,-1521.49],[610.93,-1515.97]].map(Object.freeze)),
    forbiddenTypologies: FORBIDDEN_RES_COM,
    forbiddenTypCodes: RES_COM_TYP_CODES,
    fallbackTypology: 'ancillary',
    fallbackTypCode: INFERRED_TYP.ANCILLARY,
    fallbackLu: INFERRED_LU.PARK_GREEN,
    fallbackCivicKind: CIVIC_KIND.NONE,
    allowResidential: false,
    allowGenericRoof: false,
    allowSimulatedRetail: false,
    quarantineTinyAreaM2: 16,
  }),
  Object.freeze({
    id: 'stasiun_gambir',
    name: 'Kompleks Stasiun Gambir',
    zoneClass: ZONE_CLASS.RAIL_TERMINAL,
    source: 'w1574910080',
    bbox: Object.freeze([253.25, -1122.91, 457.98, -502.19]),
    ring: Object.freeze([[253.25,-1122.91],[285.88,-932.67],[272.86,-919.63],[269.78,-799.53],[265.7,-662.56],[269.56,-652.53],[337.58,-585.43],[379.24,-540.51],[409.69,-510.6],[416.7,-505.78],[423.67,-502.98],[428.05,-502.19],[440.32,-506.77],[445.15,-510.46],[453.25,-518.63],[456.97,-525.66],[457.98,-533.6],[456.85,-541.19],[442.98,-588.01],[369.73,-818.34],[328.98,-948.33],[322.66,-961.65],[287.91,-1086.81],[282.96,-1103.01],[277.0,-1110.61],[268.53,-1117.68],[264.32,-1119.5],[253.25,-1122.91]].map(Object.freeze)),
    forbiddenTypologies: FORBIDDEN_RES_ONLY,
    forbiddenTypCodes: RES_TYP_CODES,
    fallbackTypology: 'ancillary',
    fallbackTypCode: INFERRED_TYP.ANCILLARY,
    fallbackLu: INFERRED_LU.TRANSIT_IND,
    fallbackCivicKind: CIVIC_KIND.NONE,
    allowResidential: false,
    allowGenericRoof: false,
    allowSimulatedRetail: false,
    quarantineTinyAreaM2: 16,
  }),
  Object.freeze({
    id: 'kemenlu_pejambon',
    name: 'Kompleks Kementerian Luar Negeri RI & Gedung Pancasila',
    zoneClass: ZONE_CLASS.CIVIC_MINISTRY,
    source: 'w494607320',
    bbox: Object.freeze([574.57, -1175.34, 828.22, -876.34]),
    ring: Object.freeze([[574.57,-880.77],[584.37,-876.34],[602.77,-877.53],[627.71,-886.67],[649.97,-901.41],[731.45,-1005.27],[750.45,-1006.31],[767.67,-1002.47],[780.43,-992.45],[819.77,-1026.5],[803.88,-1050.69],[824.07,-1061.67],[828.22,-1069.04],[804.55,-1107.3],[800.7,-1104.71],[796.84,-1110.68],[800.32,-1112.67],[797.06,-1118.14],[788.15,-1134.64],[775.09,-1157.64],[766.48,-1170.91],[760.25,-1174.45],[748.81,-1175.34],[737.24,-1171.8],[726.86,-1162.07],[590.01,-996.06],[581.99,-971.88],[581.99,-904.65],[574.57,-880.77]].map(Object.freeze)),
    forbiddenTypologies: FORBIDDEN_RES_COM,
    forbiddenTypCodes: RES_COM_TYP_CODES,
    fallbackTypology: 'ancillary',
    fallbackTypCode: INFERRED_TYP.ANCILLARY,
    fallbackLu: INFERRED_LU.CIVIC_INST,
    fallbackCivicKind: CIVIC_KIND.KEMENTERIAN,
    allowResidential: false,
    allowGenericRoof: false,
    allowSimulatedRetail: false,
    quarantineTinyAreaM2: 18,
  }),
  Object.freeze({
    id: 'dpr_mpr_senayan',
    name: 'Kompleks Parlemen DPR/MPR RI',
    zoneClass: ZONE_CLASS.PARLIAMENT,
    source: 'w1376005634',
    bbox: Object.freeze([-3406.46, 2521.54, -2491.25, 3346.57]),
    ring: Object.freeze([[-3406.46,2989.08],[-3401.66,3031.55],[-3398.06,3051.41],[-3384.62,3093.01],[-3352.69,3159.74],[-3259.43,3346.57],[-3243.52,3340.08],[-3223.29,3318.1],[-3249.3,3240.61],[-3224.34,3235.1],[-3235.43,3181.25],[-3207.37,3178.2],[-3178.96,3172.61],[-3151.3,3160.06],[-3108.25,3162.42],[-3103.26,3197.44],[-3102.23,3201.02],[-2933.31,3153.55],[-2930.71,3152.77],[-2927.9,3151.92],[-2824.78,3123.53],[-2817.44,3121.37],[-2815.11,3120.69],[-2810.36,3119.31],[-2798.63,3116.56],[-2787.73,3113.3],[-2790.54,3104.67],[-2788.94,3096.4],[-2787.81,3088.91],[-2789.88,3085.85],[-2777.62,3076.71],[-2765.81,3066.62],[-2742.65,3050.9],[-2677.01,2999.26],[-2619.12,2953.18],[-2664.98,2896.6],[-2640.08,2881.71],[-2620.29,2869.87],[-2579.79,2918.14],[-2566.72,2924.62],[-2548.66,2926.89],[-2529.37,2925.99],[-2504.34,2920.97],[-2491.25,2919.65],[-2533.0,2873.02],[-2590.45,2803.42],[-2628.92,2756.79],[-2671.96,2704.64],[-2823.06,2521.54],[-3071.54,2678.82],[-3132.93,2605.51],[-3208.53,2628.24],[-3238.01,2648.0],[-3290.16,2667.59],[-3317.6,2720.18],[-3324.48,2743.67],[-3384.14,2890.78],[-3393.31,2915.35],[-3406.46,2989.08]].map(Object.freeze)),
    forbiddenTypologies: FORBIDDEN_RES_COM,
    forbiddenTypCodes: RES_COM_TYP_CODES,
    fallbackTypology: 'ancillary',
    fallbackTypCode: INFERRED_TYP.ANCILLARY,
    fallbackLu: INFERRED_LU.CIVIC_INST,
    fallbackCivicKind: CIVIC_KIND.KEMENTERIAN,
    allowResidential: false,
    allowGenericRoof: false,
    allowSimulatedRetail: false,
    quarantineTinyAreaM2: 18,
  }),
  Object.freeze({
    id: 'gbk_senayan',
    name: 'Kompleks Gelora Bung Karno (GBK)',
    zoneClass: ZONE_CLASS.SPORTS_COMPLEX,
    source: 'w653084970',
    bbox: Object.freeze([-3242.86, 3222.99, -2069.5, 4535.48]),
    ring: Object.freeze([[-3242.86,3455.33],[-3242.79,3462.55],[-3238.93,3505.89],[-3237.45,3521.67],[-3229.43,3522.56],[-3228.73,3526.78],[-3228.76,3534.2],[-3228.69,3537.96],[-3234.63,3538.18],[-3236.71,3548.2],[-3222.61,3696.07],[-3215.18,3705.2],[-3214.74,3722.97],[-3214.59,3729.89],[-3212.36,3806.85],[-3210.29,3810.83],[-3203.24,3811.94],[-3195.97,3814.22],[-3190.69,3819.68],[-3185.8,3827.86],[-3185.13,3834.34],[-3184.68,3841.05],[-3184.82,3843.42],[-3185.09,3848.0],[-3184.94,3865.43],[-3185.34,3881.31],[-3185.07,3891.1],[-3187.36,3901.19],[-3191.29,3907.02],[-3196.03,3910.64],[-3202.64,3913.06],[-3213.55,3915.43],[-3222.45,3978.38],[-3231.8,4050.02],[-3231.8,4066.08],[-3229.14,4084.66],[-3223.79,4088.34],[-3160.76,4118.61],[-3158.65,4119.54],[-3154.03,4120.26],[-3144.1,4123.59],[-3008.34,4180.95],[-2997.55,4185.82],[-2985.96,4187.24],[-2902.31,4221.39],[-2877.56,4231.5],[-2851.58,4236.72],[-2815.61,4254.77],[-2774.58,4273.95],[-2771.69,4268.71],[-2762.4,4269.06],[-2750.05,4269.84],[-2745.06,4270.56],[-2743.95,4285.44],[-2741.12,4289.57],[-2704.5,4301.3],[-2644.53,4372.73],[-2640.01,4378.12],[-2635.93,4382.98],[-2630.0,4390.04],[-2626.01,4395.48],[-2621.07,4401.38],[-2523.2,4535.48],[-2448.25,4485.14],[-2348.56,4414.43],[-2257.0,4351.46],[-2079.45,4234.14],[-2069.5,4229.56],[-2111.95,4161.16],[-2094.86,3543.06],[-2101.87,3542.97],[-2353.49,3542.67],[-2357.45,3540.76],[-2351.58,3349.7],[-2351.64,3318.04],[-2351.83,3301.3],[-2352.48,3283.65],[-2351.81,3222.99],[-2357.58,3224.15],[-2562.71,3273.11],[-2646.13,3292.65],[-2723.46,3311.67],[-2724.87,3313.8],[-2727.31,3317.49],[-2731.02,3321.32],[-2737.41,3323.9],[-2741.48,3324.94],[-2744.93,3325.82],[-2755.92,3328.62],[-2763.87,3330.64],[-2769.39,3330.39],[-2771.99,3329.06],[-2774.96,3325.67],[-2776.82,3324.75],[-2781.9,3324.78],[-2802.49,3330.98],[-2845.01,3341.3],[-2982.52,3374.43],[-3145.2,3413.46],[-3167.54,3418.03],[-3204.64,3426.43],[-3223.19,3431.08],[-3231.66,3434.47],[-3238.71,3441.55],[-3241.45,3447.89],[-3242.86,3455.33]].map(Object.freeze)),
    forbiddenTypologies: FORBIDDEN_RES_ONLY,
    forbiddenTypCodes: RES_TYP_CODES,
    fallbackTypology: 'ancillary',
    fallbackTypCode: INFERRED_TYP.ANCILLARY,
    fallbackLu: INFERRED_LU.PARK_GREEN,
    fallbackCivicKind: CIVIC_KIND.NONE,
    allowResidential: false,
    allowGenericRoof: false,
    allowSimulatedRetail: false,
    quarantineTinyAreaM2: 16,
  }),
]);

// Park rectangles include adjacent facilities. Resolve specific sites first,
// preserving declaration order within each group without sorting per lookup.
const LOOKUP_ORDER = Object.freeze([
  ...RESTRICTED_COMPOUNDS.filter(c => c.zoneClass !== ZONE_CLASS.MONUMENT_PARK),
  ...RESTRICTED_COMPOUNDS.filter(c => c.zoneClass === ZONE_CLASS.MONUMENT_PARK),
]);

function contains(ring, x, z) {
  let inside = false;
  for (let i=1; i<ring.length; i++) {
    const [a,b] = ring[i-1], [c,d] = ring[i];
    if ((x-a)*(d-b) === (z-b)*(c-a) && (x-a)*(x-c)<=0 && (z-b)*(z-d)<=0) return true;
    if ((b>z)!==(d>z) && x < a+(z-b)*(c-a)/(d-b)) inside = !inside;
  }
  return inside;
}

function area(rings) {
  let result = 0;
  for (let k=0; k<rings.length; k++) {
    const r=rings[k];
    let sum=0;
    for (let i=0,j=r.length-1; i<r.length; j=i++) sum+=r[j][0]*r[i][1]-r[i][0]*r[j][1];
    result += (k ? -1 : 1)*Math.abs(sum)/2;
  }
  return result;
}

// A shared wall has zero area. Only a majority may change a building's use.
// Callers reserving space for simulated objects can reject any positive overlap.
export function queryRestrictedCompound(x, z, rings=null, anyOverlap=false) {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return null;
  let x0=x,x1=x,z0=z,z1=z;
  if (rings) {
    if (!rings[0] || rings[0].length<3) return null;
    for (const [u,v] of rings[0]) {
      if (!Number.isFinite(u) || !Number.isFinite(v)) return null;
      x0=Math.min(x0,u); x1=Math.max(x1,u); z0=Math.min(z0,v); z1=Math.max(z1,v);
    }
  }
  for (const c of LOOKUP_ORDER) {
    const b=c.bbox;
    if (x1<b[0] || z1<b[1] || x0>b[2] || z0>b[3]) continue;
    if (!rings) {
      if (contains(c.ring,x,z)) return c;
      continue;
    }
    const total=area(rings);
    if (!(total>0)) return null;
    const overlap=intersection(rings,[c.ring]).reduce((sum,poly)=>sum+area(poly),0);
    if (overlap>(anyOverlap ? 1e-6 : total/2)) return c;
  }
  return null;
}

/**
 * True when `typ` (string typology name or INFERRED_TYP code) is forbidden inside `policy`.
 * @param {object|null} policy
 * @param {string|number} typ
 * @returns {boolean}
 */
export function isForbiddenTypology(policy, typ) {
  if (!policy) return false;
  if (typeof typ === 'number') return policy.forbiddenTypCodes.has(typ);
  return policy.forbiddenTypologies.includes(String(typ || '').toLowerCase());
}

const EXPLICIT_CIVIC_OR_TRANSIT_RE = /^(train_station|transportation|mosque|church|cathedral|temple|government|government_office|civic|public|stadium|grandstand|museum|monument|roof|canopy|pavilion|school|university|hospital|military)$/i;

/**
 * Enforce authoritative compound zone policy on a building record at `(x, z)`.
 * Pure evaluation (does NOT mutate raw OSM geometry); returns normalized policy decisions
 * that both build-time `site-ownership.mjs` and runtime `osm-buildings.js` apply consistently.
 *
 * @param {object} rec - Building record (`r`)
 * @param {number} x - Centroid X in world meters
 * @param {number} z - Centroid Z in world meters
 * @param {number} areaM2 - Footprint area in m^2
 * @param {string} currentTyp - Current typology name (`rumah`, `kampung`, `institusi`, etc.)
 * @returns {{
 *   policy: object|null,
 *   enforced: boolean,
 *   typ: string,
 *   lu: number|null,
 *   civicKind: number|null,
 *   quarantined: boolean,
 *   roofNormalized: boolean,
 *   styleNormalized: boolean,
 *   reason: string|null,
 * }}
 */
const _manifestSuppressIdCache = new WeakMap();
function _getManifestSuppressIdSet(manifest) {
  if (!manifest || !Array.isArray(manifest.suppressIds) || manifest.suppressIds.length === 0) return null;
  let cached = _manifestSuppressIdCache.get(manifest);
  if (!cached || cached.len !== manifest.suppressIds.length) {
    cached = { len: manifest.suppressIds.length, set: new Set(manifest.suppressIds.map(String)) };
    _manifestSuppressIdCache.set(manifest, cached);
  }
  return cached.set;
}

const _NO_SUPPRESS = Object.freeze({ suppressed: false, reason: null, policyId: null });
const _SYNTH_POLICY_CACHE = new Map();
function _getSynthPolicy(policyId) {
  let p = _SYNTH_POLICY_CACHE.get(policyId);
  if (!p) {
    p = Object.freeze({ id: policyId, name: policyId, zoneClass: 'regional_suppress' });
    _SYNTH_POLICY_CACHE.set(policyId, p);
  }
  return p;
}

function _inBboxAndOptionalRing(x, z, bbox, ring) {
  if (!Array.isArray(bbox) || bbox.length !== 4) return false;
  if (x < bbox[0] || x > bbox[2] || z < bbox[1] || z > bbox[3]) return false;
  if (Array.isArray(ring) && ring.length >= 3) return contains(ring, x, z);
  return true;
}

/**
 * Evaluate declarative regional building suppression rules (`regional-suppress.json`
 * plus optional browser dev Click-to-Quarantine queue). Pure and deterministic.
 *
 * @param {object} rec - Building record (`r`)
 * @param {number} x - Centroid X in world meters
 * @param {number} z - Centroid Z in world meters
 * @param {number} areaM2 - Footprint area in m^2
 * @param {object} [opts]
 * @returns {{ suppressed: boolean, reason: string|null, policyId: string|null }}
 */
export function evaluateRegionalSuppression(rec, x, z, areaM2, opts = {}) {
  if (!rec) return _NO_SUPPRESS;
  const manifest = opts.manifest || regionalSuppress;
  const id = rec.id != null ? String(rec.id) : '';
  const allowLandmark = Boolean(opts.allowLandmark);

  // 1) Explicit ID suppress (manifest suppressIds or browser dev click-to-quarantine queue)
  if (id && (allowLandmark || !rec.mon)) {
    const devIds = opts.devIds !== undefined ? opts.devIds : _readDevQuarantineIds();
    if (devIds && devIds.has(id)) {
      return { suppressed: true, reason: 'dev_click_quarantine', policyId: 'dev_quarantine_queue' };
    }
    const idSet = _getManifestSuppressIdSet(manifest);
    if (idSet && idSet.has(id)) {
      return { suppressed: true, reason: 'manual_regional_suppress', policyId: 'regional_suppress_ids' };
    }
  }

  // Safety shield: automatic spatial cleanup rules NEVER suppress verified landmarks, monuments, or verified retail.
  const verifiedRetail = Boolean(opts.hasVerifiedRetail || (rec.retail?.verified && rec.retail?.name));
  if (opts.verified || rec.lm || rec.mon || verifiedRetail) return _NO_SUPPRESS;
  if (!Number.isFinite(x) || !Number.isFinite(z)) return _NO_SUPPRESS;

  const isOverture = Boolean(rec.ovId) || id.startsWith('ov_');
  const rawT = String(rec.t || '').toLowerCase();
  const untyped = !rawT || rawT === 'yes';
  const hasName = Boolean(rec.n && String(rec.n).trim());
  const corroborated = Boolean(opts.corroborated || hasName || rec.retail?.name);

  // 2) Declarative clearBoxes
  const clearBoxes = Array.isArray(manifest?.clearBoxes) ? manifest.clearBoxes : null;
  if (clearBoxes) {
    for (let i = 0; i < clearBoxes.length; i++) {
      const box = clearBoxes[i];
      if (!box || box.enabled === false) continue;
      if (box.keepNamed !== false && hasName) continue;
      if (_inBboxAndOptionalRing(x, z, box.bbox, box.ring)) {
        return { suppressed: true, reason: 'regional_clear_box', policyId: box.id || 'regional_clear_box' };
      }
    }
  }

  // 3) Declarative regionalPolicies
  const policies = Array.isArray(manifest?.regionalPolicies) ? manifest.regionalPolicies : null;
  if (policies) {
    let resolvedCompound = opts.compoundPolicy;
    for (let i = 0; i < policies.length; i++) {
      const p = policies[i];
      if (!p || p.enabled === false) continue;
      let matched = false;
      if (p.scope === 'restricted_compounds') {
        if (resolvedCompound === undefined) {
          resolvedCompound = queryRestrictedCompound(x, z, opts.rings || rec._rings || null);
        }
        matched = Boolean(resolvedCompound);
      } else {
        matched = _inBboxAndOptionalRing(x, z, p.bbox, p.ring);
      }
      if (!matched) continue;
      if (p.suppressOvertureGapfill === true && isOverture && !hasName) {
        return { suppressed: true, reason: 'regional_overture_purge', policyId: p.id || 'regional_overture_purge' };
      }
      if (p.suppressOvertureGapfill === 'low_confidence' && isOverture && rec.cf === 'low' && untyped && !hasName) {
        return { suppressed: true, reason: 'regional_overture_low_conf', policyId: p.id || 'regional_overture_low_conf' };
      }
      if (p.suppressUnverified === true && !corroborated && !hasName && untyped) {
        return { suppressed: true, reason: 'regional_evidence_only', policyId: p.id || 'regional_evidence_only' };
      }
    }
  }

  return _NO_SUPPRESS;
}

export function enforceZonePolicyOnRecord(rec, x, z, areaM2, currentTyp) {
  const policy = queryRestrictedCompound(x, z, rec?._rings);
  const regSup = evaluateRegionalSuppression(rec, x, z, areaM2, {
    verified: Boolean(rec?.lm || rec?.mon),
    corroborated: Boolean(rec?.n || rec?.retail?.name),
    hasVerifiedRetail: Boolean(rec?.retail?.verified && rec?.retail?.name),
    rings: rec?._rings || null,
    compoundPolicy: policy,
    devIds: _readDevQuarantineIds(),
  });
  if (regSup.suppressed) {
    return {
      policy: policy || _getSynthPolicy(regSup.policyId),
      enforced: true,
      typ: policy ? policy.fallbackTypology : 'ancillary',
      lu: policy ? policy.fallbackLu : null,
      civicKind: policy ? policy.fallbackCivicKind : null,
      quarantined: true,
      roofNormalized: false,
      styleNormalized: false,
      reason: regSup.reason,
    };
  }
  if (!policy || !rec || rec.lm || rec.mon) {
    return {
      policy,
      enforced: false,
      typ: currentTyp,
      lu: null,
      civicKind: null,
      quarantined: false,
      roofNormalized: false,
      styleNormalized: false,
      reason: null,
    };
  }

  const rawT = String(rec.t || '').toLowerCase();
  const untyped = !rawT || rawT === 'yes';
  const hasExplicitCivic = EXPLICIT_CIVIC_OR_TRANSIT_RE.test(rawT);
  const hasVerifiedRetail = Boolean(rec.retail?.verified && rec.retail?.name);
  const forbidden = isForbiddenTypology(policy, currentTyp);

  // 1) Quarantine tiny untyped, unnamed micro-polygons inside restricted compounds
  //    (eliminates random 6-17 m^2 OSM shack/artifact noise without deleting raw OSM records).
  const quarantined = Boolean(
    untyped &&
    !rec.n &&
    !hasVerifiedRetail &&
    rec.rf !== 2 &&
    Number.isFinite(areaM2) &&
    areaM2 > 0 &&
    areaM2 < policy.quarantineTinyAreaM2
  );

  // 2) Reclassify forbidden typologies (rumah/kampung/villa/ruko/etc.) on non-verified-retail buildings
  let nextTyp = currentTyp;
  let reclassified = false;
  if (!hasVerifiedRetail && !hasExplicitCivic && (forbidden || (untyped && !rec.n && currentTyp !== 'kanopi'))) {
    nextTyp = policy.fallbackTypology;
    reclassified = nextTyp !== currentTyp;
  }

  // 3) Normalize village residential roofs (`rf=1`) and kampung/ruko wall styles (`st=6`, `st=7`)
  const roofNormalized = Boolean(!policy.allowGenericRoof && !hasExplicitCivic && rec.rf === 1);
  const styleNormalized = Boolean(
    !hasVerifiedRetail &&
    !hasExplicitCivic &&
    (rec.st === 6 || rec.st === 7 || (rec.st >= 6.0 && rec.st < 7.0))
  );

  const enforced = quarantined || reclassified || roofNormalized || styleNormalized;
  return {
    policy,
    enforced,
    typ: nextTyp,
    lu: policy.fallbackLu,
    civicKind: policy.fallbackCivicKind,
    quarantined,
    roofNormalized,
    styleNormalized,
    reason: quarantined
      ? 'compound_micro_quarantine'
      : reclassified
        ? 'compound_typology_veto'
        : (roofNormalized || styleNormalized)
          ? 'compound_envelope_normalize'
          : null,
  };
}
