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

import { CIVIC_KIND, INFERRED_LU, INFERRED_TYP } from '../buildings/civic-taxonomy.js';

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
    bbox: Object.freeze([-630, -1765, -240, -1385]),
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
    bbox: Object.freeze([-235, -1660, -60, -1405]),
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
    bbox: Object.freeze([-494, -1336, 383, -381]),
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
    bbox: Object.freeze([255, -1625, 555, -1245]),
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
    bbox: Object.freeze([565, -1580, 695, -1410]),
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
    bbox: Object.freeze([611, -1694, 1023, -1270]),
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
    bbox: Object.freeze([290, -1020, 440, -650]),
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
    bbox: Object.freeze([578, -1140, 816, -890]),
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
    bbox: Object.freeze([-3350, 2640, -2820, 3300]),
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
    bbox: Object.freeze([-3220, 3530, -2085, 4410]),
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

/**
 * Fast zero-allocation lookup for whether `(x, z)` lies inside an authoritative restricted compound.
 * @param {number} x
 * @param {number} z
 * @returns {object|null}
 */
export function queryRestrictedCompound(x, z) {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return null;
  for (let i = 0; i < RESTRICTED_COMPOUNDS.length; i++) {
    const c = RESTRICTED_COMPOUNDS[i];
    const b = c.bbox;
    if (x >= b[0] && x <= b[2] && z >= b[1] && z <= b[3]) return c;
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
export function enforceZonePolicyOnRecord(rec, x, z, areaM2, currentTyp) {
  const policy = queryRestrictedCompound(x, z);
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
