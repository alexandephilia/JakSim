/**
 * Authoritative Terrain Z-Index Elevation & Surface Taxonomy Standard (`src/world/terrain-layers.js`).
 *
 * Single source of truth preventing terrain z-fighting, chord slicing on hills, and
 * flat plastic-green overlays across both core terrain (`ground.js`) and bespoke
 * landmark landscapes (`jaksel-iconic-venues.js`, etc.).
 *
 * Invariants:
 *   1. Every draped terrain surface MUST clip against the shared `groundLattice()` triangles
 *      via `ctx.drapeOnLattice(rings, layer.y, id, wType)` -> 0.000 mm chord error on slopes.
 *   2. Physical vertical separation (`y`) strictly increases from L0 to L6 (>= 14 mm step)
 *      while pure-units `polygonOffsetUnits` monotonically decreases (`polygonOffsetFactor === 0`).
 *   3. Natural grass (parks, golf rough, fairways, forest floors) MUST use true 3D volumetric
 *      POM turf (`groundMat(1)` / `groundMat(9)` / `groundMat(7)`), NEVER untextured flat
 *      single-color plastic `MeshStandardMaterial` sheets. Artificial/synthetic green (driving
 *      range mats, rooftop astroturf, stadium decks) stays on engineered flat terraces only.
 */

export const SURFACE_TAXONOMY = Object.freeze({
  NATURAL_VOLUMETRIC_GRASS: 'natural_volumetric_grass', // gnd0 wGrass, gnd1 parks/rough/fairways, gnd9 forests (6-step POM + velvet SSS + curb 3D fringe)
  MANICURED_MOWED_TURF: 'manicured_mowed_turf',         // gnd7 mowed Bermuda stripes, putting greens, sports turf
  ARTIFICIAL_ENGINEERED_GREEN: 'artificial_engineered_green', // synthetic driving range mats, rooftop astroturf, engineered courts on flat slabs
  HYDRO_SURFACE: 'hydro_surface',                       // water4 animated Fresnel rivers, lakes, golf ponds, fountains
  HARDSCAPE_PLAZA: 'hardscape_plaza',                   // cool-mineral concrete, granite plazas, bunker sand, cart paths, sidewalks
});

export const TERRAIN_LAYERS = Object.freeze({
  L0_BASE_GROUND:     Object.freeze({ y: 0.000, po: 12, kind: 0, taxonomy: SURFACE_TAXONOMY.HARDSCAPE_PLAZA }),
  L1_OUTER_TURF:      Object.freeze({ y: 0.036, po: 10, kind: 1, taxonomy: SURFACE_TAXONOMY.NATURAL_VOLUMETRIC_GRASS }),
  L1B_UNDERSTORY:     Object.freeze({ y: 0.056, po: 8,  kind: 9, taxonomy: SURFACE_TAXONOMY.NATURAL_VOLUMETRIC_GRASS }),
  L2_FAIRWAY_TURF:    Object.freeze({ y: 0.088, po: 6,  kind: 1, taxonomy: SURFACE_TAXONOMY.NATURAL_VOLUMETRIC_GRASS }),
  L2B_FAIRWAY_STRIPE: Object.freeze({ y: 0.108, po: 4,  kind: 7, taxonomy: SURFACE_TAXONOMY.MANICURED_MOWED_TURF }),
  L3_PUTTING_GREEN:   Object.freeze({ y: 0.128, po: 2,  kind: 7, taxonomy: SURFACE_TAXONOMY.MANICURED_MOWED_TURF }),
  L4_POND_BANK:       Object.freeze({ y: 0.146, po: 1,  kind: 1, taxonomy: SURFACE_TAXONOMY.NATURAL_VOLUMETRIC_GRASS }),
  L4_POND_WATER:      Object.freeze({ y: 0.168, po: -1, kind: -1, taxonomy: SURFACE_TAXONOMY.HYDRO_SURFACE }),
  L4_SAND_BUNKER:     Object.freeze({ y: 0.186, po: -3, kind: 3, taxonomy: SURFACE_TAXONOMY.HARDSCAPE_PLAZA }),
  L5_CART_PATH:       Object.freeze({ y: 0.204, po: -5, kind: 3, taxonomy: SURFACE_TAXONOMY.HARDSCAPE_PLAZA }),
  L6_SIDEWALK_MIN:    Object.freeze({ y: 0.222, po: -2, kind: 3, taxonomy: SURFACE_TAXONOMY.HARDSCAPE_PLAZA }),
});

/** Ordered list of terrain layers for monotonic contract verification. */
export const TERRAIN_LAYER_ORDER = Object.freeze([
  'L0_BASE_GROUND',
  'L1_OUTER_TURF',
  'L1B_UNDERSTORY',
  'L2_FAIRWAY_TURF',
  'L2B_FAIRWAY_STRIPE',
  'L3_PUTTING_GREEN',
  'L4_POND_BANK',
  'L4_POND_WATER',
  'L4_SAND_BUNKER',
  'L5_CART_PATH',
  'L6_SIDEWALK_MIN',
]);
