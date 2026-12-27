/**
 * Centralized Semantic Global Terrain Material Registry (`src/world/terrain-material-registry.js`).
 *
 * Single authoritative registry unifying visual PBR parameters, real-world texel density,
 * wetness/porosity drying physics, drainage/runoff coefficients, tire/pedestrian friction,
 * vegetation eligibility, weathering rules, and data provenance across terrain shaders
 * (`ground.js`), vegetation (`trees-wind-bakes.js`), road geometry (`roads.js`), and
 * simulation (`traffic.js`, `gait-physics.js`).
 */

import { SURFACE_TAXONOMY, TERRAIN_LAYERS } from './terrain-layers.js';

export const TERRAIN_MATERIALS = Object.freeze({
  tropical_grass: Object.freeze({
    id: 'tropical_grass',
    classification: 'softscape_park_turf',
    taxonomy: SURFACE_TAXONOMY.NATURAL_VOLUMETRIC_GRASS,
    layer: 'L1_OUTER_TURF',
    baseColor: Object.freeze([0.21, 0.33, 0.135]),
    texture: Object.freeze({ array: 'uGndA', dataArray: 'uGndD', layer: 0, texelScaleM: 1.25 }),
    roughness: Object.freeze({ dry: 0.89, damp: 0.78, wet: 0.68 }),
    normalHeight: Object.freeze({ normalScale: 0.84, heightScale: 0.20, pomSteps: 6 }),
    wetness: Object.freeze({ porosity: 0.88, dryingRate: 0.55, puddleHold: 0.08 }),
    drainage: Object.freeze({ infiltrationRate: 0.82, runoffCoeff: 0.18 }),
    friction: Object.freeze({ dryMu: 0.72, wetMu: 0.46 }),
    vegetation: Object.freeze({ allowGrass3D: true, maxDensity: 1.0, weatheringCrackGrass: false }),
    weathering: Object.freeze({ grimeRate: 0.12, tireWearRate: 0.45, mossInShade: 0.52 }),
    provenance: Object.freeze({ tier: 'verified', source: 'osm_landuse_envSdf' }),
  }),

  mowed_turf: Object.freeze({
    id: 'mowed_turf',
    classification: 'softscape_manicured_bermuda',
    taxonomy: SURFACE_TAXONOMY.MANICURED_MOWED_TURF,
    layer: 'L2B_FAIRWAY_STRIPE',
    baseColor: Object.freeze([0.245, 0.365, 0.15]),
    texture: Object.freeze({ array: 'uGndA', dataArray: 'uGndD', layer: 1, texelScaleM: 1.25 }),
    roughness: Object.freeze({ dry: 0.86, damp: 0.75, wet: 0.65 }),
    normalHeight: Object.freeze({ normalScale: 0.78, heightScale: 0.12, pomSteps: 4 }),
    wetness: Object.freeze({ porosity: 0.82, dryingRate: 0.62, puddleHold: 0.12 }),
    drainage: Object.freeze({ infiltrationRate: 0.76, runoffCoeff: 0.24 }),
    friction: Object.freeze({ dryMu: 0.75, wetMu: 0.50 }),
    vegetation: Object.freeze({ allowGrass3D: true, maxDensity: 0.65, weatheringCrackGrass: false }),
    weathering: Object.freeze({ grimeRate: 0.08, tireWearRate: 0.35, mossInShade: 0.22 }),
    provenance: Object.freeze({ tier: 'named', source: 'osm_golf_pitch_curation' }),
  }),

  forest_understory: Object.freeze({
    id: 'forest_understory',
    classification: 'softscape_urban_forest',
    taxonomy: SURFACE_TAXONOMY.NATURAL_VOLUMETRIC_GRASS,
    layer: 'L1B_UNDERSTORY',
    baseColor: Object.freeze([0.175, 0.265, 0.125]),
    texture: Object.freeze({ array: 'uGndA', dataArray: 'uGndD', layer: 2, texelScaleM: 1.35 }),
    roughness: Object.freeze({ dry: 0.92, damp: 0.80, wet: 0.70 }),
    normalHeight: Object.freeze({ normalScale: 0.90, heightScale: 0.22, pomSteps: 6 }),
    wetness: Object.freeze({ porosity: 0.92, dryingRate: 0.42, puddleHold: 0.14 }),
    drainage: Object.freeze({ infiltrationRate: 0.88, runoffCoeff: 0.12 }),
    friction: Object.freeze({ dryMu: 0.68, wetMu: 0.40 }),
    vegetation: Object.freeze({ allowGrass3D: true, maxDensity: 0.90, weatheringCrackGrass: false }),
    weathering: Object.freeze({ grimeRate: 0.25, tireWearRate: 0.20, mossInShade: 0.75 }),
    provenance: Object.freeze({ tier: 'verified', source: 'osm_forest_canopy' }),
  }),

  humus_soil: Object.freeze({
    id: 'humus_soil',
    classification: 'earth_organic_humus',
    taxonomy: SURFACE_TAXONOMY.NATURAL_VOLUMETRIC_GRASS,
    layer: 'L4_POND_BANK',
    baseColor: Object.freeze([0.21, 0.18, 0.135]),
    texture: Object.freeze({ array: 'uGndA', dataArray: 'uGndD', layer: 3, texelScaleM: 2.3 }),
    roughness: Object.freeze({ dry: 0.93, damp: 0.74, wet: 0.56 }),
    normalHeight: Object.freeze({ normalScale: 0.86, heightScale: 0.08, pomSteps: 0 }),
    wetness: Object.freeze({ porosity: 0.90, dryingRate: 0.38, puddleHold: 0.30 }),
    drainage: Object.freeze({ infiltrationRate: 0.72, runoffCoeff: 0.28 }),
    friction: Object.freeze({ dryMu: 0.65, wetMu: 0.34 }),
    vegetation: Object.freeze({ allowGrass3D: true, maxDensity: 0.35, weatheringCrackGrass: true }),
    weathering: Object.freeze({ grimeRate: 0.35, tireWearRate: 0.60, mossInShade: 0.55 }),
    provenance: Object.freeze({ tier: 'simulated', source: 'envSdf_shoreline_margin' }),
  }),

  asphalt_arterial: Object.freeze({
    id: 'asphalt_arterial',
    classification: 'road_hotmix_basalt_arterial',
    taxonomy: SURFACE_TAXONOMY.HARDSCAPE_PLAZA,
    layer: 'L6_SIDEWALK_MIN',
    baseColor: Object.freeze([0.175, 0.180, 0.188]),
    texture: Object.freeze({ array: 'uHardA', dataArray: 'uHardD', layer: 0, photoSource: 'polyhaven/asphalt_02', texelScaleM: 1.65 }),
    roughness: Object.freeze({ dry: 0.84, damp: 0.55, wet: 0.055 }),
    normalHeight: Object.freeze({ normalScale: 0.72, heightScale: 0.04, pomSteps: 0 }),
    wetness: Object.freeze({ porosity: 0.18, dryingRate: 0.76, puddleHold: 0.88 }),
    drainage: Object.freeze({ infiltrationRate: 0.04, runoffCoeff: 0.96 }),
    friction: Object.freeze({ dryMu: 0.92, wetMu: 0.62 }),
    vegetation: Object.freeze({ allowGrass3D: false, maxDensity: 0.0, weatheringCrackGrass: false }),
    weathering: Object.freeze({ grimeRate: 0.42, tireWearRate: 0.90, mossInShade: 0.04 }),
    provenance: Object.freeze({ tier: 'verified', source: 'osm_highway_arterial' }),
  }),

  asphalt_residential: Object.freeze({
    id: 'asphalt_residential',
    classification: 'road_weathered_asphalt_local',
    taxonomy: SURFACE_TAXONOMY.HARDSCAPE_PLAZA,
    layer: 'L6_SIDEWALK_MIN',
    baseColor: Object.freeze([0.205, 0.210, 0.218]),
    texture: Object.freeze({ array: 'uHardA', dataArray: 'uHardD', layer: 0, photoSource: 'polyhaven/asphalt_02', texelScaleM: 1.55 }),
    roughness: Object.freeze({ dry: 0.89, damp: 0.62, wet: 0.085 }),
    normalHeight: Object.freeze({ normalScale: 0.82, heightScale: 0.06, pomSteps: 0 }),
    wetness: Object.freeze({ porosity: 0.28, dryingRate: 0.68, puddleHold: 0.82 }),
    drainage: Object.freeze({ infiltrationRate: 0.08, runoffCoeff: 0.92 }),
    friction: Object.freeze({ dryMu: 0.86, wetMu: 0.56 }),
    vegetation: Object.freeze({ allowGrass3D: false, maxDensity: 0.0, weatheringCrackGrass: true }),
    weathering: Object.freeze({ grimeRate: 0.58, tireWearRate: 0.65, mossInShade: 0.24 }),
    provenance: Object.freeze({ tier: 'verified', source: 'osm_highway_local' }),
  }),

  basalt_concrete: Object.freeze({
    id: 'basalt_concrete',
    classification: 'hardscape_cast_concrete_slab',
    taxonomy: SURFACE_TAXONOMY.HARDSCAPE_PLAZA,
    layer: 'L0_BASE_GROUND',
    baseColor: Object.freeze([0.36, 0.37, 0.382]),
    texture: Object.freeze({ array: 'uHardA', dataArray: 'uHardD', layer: 1, texelScaleM: 2.40 }),
    roughness: Object.freeze({ dry: 0.84, damp: 0.60, wet: 0.19 }),
    normalHeight: Object.freeze({ normalScale: 0.76, heightScale: 0.05, pomSteps: 0 }),
    wetness: Object.freeze({ porosity: 0.48, dryingRate: 0.64, puddleHold: 0.45 }),
    drainage: Object.freeze({ infiltrationRate: 0.14, runoffCoeff: 0.86 }),
    friction: Object.freeze({ dryMu: 0.84, wetMu: 0.58 }),
    vegetation: Object.freeze({ allowGrass3D: false, maxDensity: 0.0, weatheringCrackGrass: true }),
    weathering: Object.freeze({ grimeRate: 0.48, tireWearRate: 0.32, mossInShade: 0.28 }),
    provenance: Object.freeze({ tier: 'simulated', source: 'urban_parcel_slab' }),
  }),

  conblock_paving: Object.freeze({
    id: 'conblock_paving',
    classification: 'hardscape_andesite_conblock_sidewalk',
    taxonomy: SURFACE_TAXONOMY.HARDSCAPE_PLAZA,
    layer: 'L6_SIDEWALK_MIN',
    baseColor: Object.freeze([0.46, 0.455, 0.445]),
    texture: Object.freeze({ array: 'uHardA', dataArray: 'uHardD', layer: 2, photoSource: 'polyhaven/concrete_pavement', texelScaleM: 1.80 }),
    roughness: Object.freeze({ dry: 0.82, damp: 0.58, wet: 0.22 }),
    normalHeight: Object.freeze({ normalScale: 0.72, heightScale: 0.04, pomSteps: 0 }),
    wetness: Object.freeze({ porosity: 0.56, dryingRate: 0.60, puddleHold: 0.36 }),
    drainage: Object.freeze({ infiltrationRate: 0.24, runoffCoeff: 0.76 }),
    friction: Object.freeze({ dryMu: 0.86, wetMu: 0.60 }),
    vegetation: Object.freeze({ allowGrass3D: false, maxDensity: 0.0, weatheringCrackGrass: true }),
    weathering: Object.freeze({ grimeRate: 0.44, tireWearRate: 0.22, mossInShade: 0.34 }),
    provenance: Object.freeze({ tier: 'verified', source: 'osm_sidewalk_conblock' }),
  }),

  granite_plaza: Object.freeze({
    id: 'granite_plaza',
    classification: 'hardscape_civic_granite_plaza',
    taxonomy: SURFACE_TAXONOMY.HARDSCAPE_PLAZA,
    layer: 'L5_CART_PATH',
    baseColor: Object.freeze([0.415, 0.425, 0.438]),
    texture: Object.freeze({ array: 'uHardA', dataArray: 'uHardD', layer: 2, photoSource: 'polyhaven/concrete_pavement', texelScaleM: 2.20 }),
    roughness: Object.freeze({ dry: 0.68, damp: 0.44, wet: 0.14 }),
    normalHeight: Object.freeze({ normalScale: 0.52, heightScale: 0.03, pomSteps: 0 }),
    wetness: Object.freeze({ porosity: 0.24, dryingRate: 0.74, puddleHold: 0.54 }),
    drainage: Object.freeze({ infiltrationRate: 0.08, runoffCoeff: 0.92 }),
    friction: Object.freeze({ dryMu: 0.80, wetMu: 0.50 }),
    vegetation: Object.freeze({ allowGrass3D: false, maxDensity: 0.0, weatheringCrackGrass: false }),
    weathering: Object.freeze({ grimeRate: 0.26, tireWearRate: 0.12, mossInShade: 0.12 }),
    provenance: Object.freeze({ tier: 'verified', source: 'osm_plaza_curation' }),
  }),

  gravel_ballast: Object.freeze({
    id: 'gravel_ballast',
    classification: 'mineral_crushed_gravel_shoulder',
    taxonomy: SURFACE_TAXONOMY.HARDSCAPE_PLAZA,
    layer: 'L0_BASE_GROUND',
    baseColor: Object.freeze([0.39, 0.40, 0.41]),
    texture: Object.freeze({ array: 'uHardA', dataArray: 'uHardD', layer: 3, texelScaleM: 1.40 }),
    roughness: Object.freeze({ dry: 0.94, damp: 0.80, wet: 0.66 }),
    normalHeight: Object.freeze({ normalScale: 0.92, heightScale: 0.09, pomSteps: 0 }),
    wetness: Object.freeze({ porosity: 0.94, dryingRate: 0.70, puddleHold: 0.12 }),
    drainage: Object.freeze({ infiltrationRate: 0.92, runoffCoeff: 0.08 }),
    friction: Object.freeze({ dryMu: 0.66, wetMu: 0.54 }),
    vegetation: Object.freeze({ allowGrass3D: false, maxDensity: 0.08, weatheringCrackGrass: true }),
    weathering: Object.freeze({ grimeRate: 0.30, tireWearRate: 0.50, mossInShade: 0.18 }),
    provenance: Object.freeze({ tier: 'simulated', source: 'rail_shoulder_ballast' }),
  }),

  bunker_sand: Object.freeze({
    id: 'bunker_sand',
    classification: 'mineral_golf_bunker_sand',
    taxonomy: SURFACE_TAXONOMY.HARDSCAPE_PLAZA,
    layer: 'L4_SAND_BUNKER',
    baseColor: Object.freeze([0.84, 0.79, 0.68]),
    texture: Object.freeze({ array: 'uHardA', dataArray: 'uHardD', layer: 3, texelScaleM: 1.20 }),
    roughness: Object.freeze({ dry: 0.94, damp: 0.78, wet: 0.64 }),
    normalHeight: Object.freeze({ normalScale: 0.68, heightScale: 0.06, pomSteps: 0 }),
    wetness: Object.freeze({ porosity: 0.96, dryingRate: 0.72, puddleHold: 0.06 }),
    drainage: Object.freeze({ infiltrationRate: 0.95, runoffCoeff: 0.05 }),
    friction: Object.freeze({ dryMu: 0.52, wetMu: 0.60 }),
    vegetation: Object.freeze({ allowGrass3D: false, maxDensity: 0.0, weatheringCrackGrass: false }),
    weathering: Object.freeze({ grimeRate: 0.05, tireWearRate: 0.05, mossInShade: 0.0 }),
    provenance: Object.freeze({ tier: 'named', source: 'senayan_golf_curation' }),
  }),

  standing_water: Object.freeze({
    id: 'standing_water',
    classification: 'hydro_open_water',
    taxonomy: SURFACE_TAXONOMY.HYDRO_SURFACE,
    layer: 'L4_POND_WATER',
    baseColor: Object.freeze([0.02, 0.055, 0.06]),
    texture: Object.freeze({ array: 'uWaterNormTex', dataArray: 'uWaterNormTex', layer: 0, texelScaleM: 16.0 }),
    roughness: Object.freeze({ dry: 0.04, damp: 0.04, wet: 0.06 }),
    normalHeight: Object.freeze({ normalScale: 0.42, heightScale: 0.03, pomSteps: 0 }),
    wetness: Object.freeze({ porosity: 0.0, dryingRate: 0.0, puddleHold: 1.0 }),
    drainage: Object.freeze({ infiltrationRate: 0.0, runoffCoeff: 1.0 }),
    friction: Object.freeze({ dryMu: 0.08, wetMu: 0.08 }),
    vegetation: Object.freeze({ allowGrass3D: false, maxDensity: 0.0, weatheringCrackGrass: false }),
    weathering: Object.freeze({ grimeRate: 0.0, tireWearRate: 0.0, mossInShade: 0.0 }),
    provenance: Object.freeze({ tier: 'verified', source: 'osm_hydrology' }),
  }),
});

/**
 * Parametric road cross-section specification (crown, crossfall, and recessed gutter troughs).
 * Used identically by `ground.js` (`ribbon()`), `roads.js`, and simulation physics (`traffic.js`).
 */
export const ROAD_CROSS_SECTION = Object.freeze({
  crossfallSlope: 0.020,       // Standard 2.0% urban Indonesian asphalt crossfall
  minCrownM: 0.035,            // Minimum center crown on narrow local streets
  maxCrownM: 0.095,            // Maximum center crown on wide multi-lane arterials
  gutterDropM: 0.026,          // Physical recessed gutter trough right next to kanstin curb
  shoulderFrac: 0.14,          // Fraction of half-width occupied by gutter-to-lane transition
  junctionTaperM: 5.5,         // Longitudinal taper to flat 0.000m before junctions & zebras (zero Z-fighting!)
  drainageGrateSpacingM: 22.0, // Roadside stormwater inlet grate (`tali air`) cadence along arterials
});

/**
 * Compute parametric road crown height offset (meters relative to nominal `y0Road`) at normalized
 * cross-section coordinate `uNorm` in `[-1 .. +1]` (`0 = centerline`, `±1 = curb gutter`).
 * Tapers smoothly to `0` near road endpoints (`s` within `junctionTaperM` of `0` or `length`).
 */
export function roadCrownOffset(uNorm, roadW, cls = 3, s = 10, length = 40) {
  if (cls < 2 || roadW < 3.0) return 0;
  const taperLen = Math.min(ROAD_CROSS_SECTION.junctionTaperM, length * 0.25);
  const edgeD = Math.min(s, Math.max(0, length - s));
  const tLong = taperLen > 1e-3 ? Math.max(0, Math.min(1, edgeD / taperLen)) : 1;
  const longFade = tLong * tLong * (3 - 2 * tLong);
  if (longFade <= 1e-4) return 0;

  const crownH = Math.max(
    ROAD_CROSS_SECTION.minCrownM,
    Math.min(ROAD_CROSS_SECTION.maxCrownM, roadW * 0.5 * ROAD_CROSS_SECTION.crossfallSlope),
  );
  const gutterDrop = cls >= 3 ? ROAD_CROSS_SECTION.gutterDropM : ROAD_CROSS_SECTION.gutterDropM * 0.65;
  const a = Math.min(1, Math.abs(uNorm));
  const sh = 1.0 - ROAD_CROSS_SECTION.shoulderFrac;
  let dy;
  if (a <= sh) {
    const t = a / sh;
    // Smooth parabolic road dome from centerline (+crownH) down to shoulder edge (0)
    dy = crownH * (1.0 - t * t);
  } else {
    const t = (a - sh) / Math.max(1e-4, 1.0 - sh);
    // Physical recessed gutter trough sloping into the curb channel (-gutterDrop)
    dy = -gutterDrop * t * t;
  }
  return dy * longFade;
}

export function getTerrainMaterial(id) {
  return TERRAIN_MATERIALS[id] || TERRAIN_MATERIALS.basalt_concrete;
}

/** Resolve physical Coulomb friction coefficient (`mu`) for vehicles/pedestrians given surface & wetness `[0..1]`. */
export function getTerrainFriction(id, wetness = 0) {
  const m = getTerrainMaterial(id);
  const w = Math.max(0, Math.min(1, wetness));
  return m.friction.dryMu + (m.friction.wetMu - m.friction.dryMu) * w;
}

/** Validate registry completeness across all 10 required semantic material dimensions. */
export function validateMaterialRegistry() {
  const errors = [];
  for (const [key, mat] of Object.entries(TERRAIN_MATERIALS)) {
    if (mat.id !== key) errors.push(`${key}: id mismatch`);
    if (!TERRAIN_LAYERS[mat.layer]) errors.push(`${key}: invalid TERRAIN_LAYERS ref ${mat.layer}`);
    if (!(mat.texture.texelScaleM > 0)) errors.push(`${key}: texelScaleM must be > 0`);
    if (mat.taxonomy === SURFACE_TAXONOMY.HYDRO_SURFACE) {
      if (!(mat.roughness.wet >= mat.roughness.dry)) errors.push(`${key}: rain-rippled water roughness must be >= calm roughness`);
    } else if (!(mat.roughness.dry >= mat.roughness.wet)) {
      errors.push(`${key}: dry roughness must be >= wet`);
    }
    if (!(mat.friction.dryMu > 0 && mat.friction.wetMu > 0)) errors.push(`${key}: friction must be > 0`);
    if (mat.drainage.infiltrationRate + mat.drainage.runoffCoeff < 0.99 || mat.drainage.infiltrationRate + mat.drainage.runoffCoeff > 1.01) {
      errors.push(`${key}: drainage infiltration + runoff must sum to 1.0`);
    }
    if (!['verified', 'named', 'simulated'].includes(mat.provenance.tier)) {
      errors.push(`${key}: invalid provenance tier ${mat.provenance.tier}`);
    }
  }
  return { ok: errors.length === 0, count: Object.keys(TERRAIN_MATERIALS).length, errors };
}


// Sample the longitudinal crown even on a two-point road. Insertions reference
// source spans so the renderer can interpolate the *finished* parcel edges.
export function crownStations(chainage,length) {
  const taper=Math.min(ROAD_CROSS_SECTION.junctionTaperM,length*.25);
  const rows=[];
  for(let i=0;i<chainage.length;i++){
    const a=chainage[i],b=chainage[i+1];
    rows.push({i,j:i,t:0,s:a});
    for(const s of [taper,length-taper]){
      if(s>a+.01 && s<b-.01) rows.push({i,j:i+1,t:(s-a)/(b-a),s});
    }
  }
  return rows;
}
