import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import {
  TERRAIN_MATERIALS,
  ROAD_CROSS_SECTION,
  roadCrownOffset,
  getTerrainMaterial,
  getTerrainFriction,
  validateMaterialRegistry,
} from '../src/world/terrain-material-registry.js';
import { buildHardscapePBRBuffers } from '../src/world/hardscape-pbr-tex.js';
import { ENV_BENCH_SLICES, ENV_BENCH_CONDITIONS, ENV_BENCH_VIEWS } from '../src/core/env-benchmark.js';

test('Global Terrain Material Registry defines all 10 semantic dimensions across all surfaces', () => {
  const res = validateMaterialRegistry();
  assert.equal(res.ok, true, `Material registry errors: ${res.errors.join('; ')}`);
  assert.ok(res.count >= 12, `expected >= 12 semantic terrain materials, got ${res.count}`);

  // Physical friction sanity: dry asphalt > wet asphalt > humus wet mud > standing water
  const dryAsph = getTerrainFriction('asphalt_arterial', 0);
  const wetAsph = getTerrainFriction('asphalt_arterial', 1);
  const wetMud = getTerrainFriction('humus_soil', 1);
  assert.ok(dryAsph > wetAsph && wetAsph > wetMud, `expected friction order dryAsph(${dryAsph}) > wetAsph(${wetAsph}) > wetMud(${wetMud})`);
  assert.equal(getTerrainMaterial('basalt_concrete').vegetation.allowGrass3D, false);
  assert.equal(getTerrainMaterial('tropical_grass').vegetation.allowGrass3D, true);
});

test('Hardscape Micro-PBR Synthesizer produces deterministic, non-degenerate 4-layer asphalt/concrete/conblock/gravel buffers', () => {
  const src = fs.readFileSync('src/world/hardscape-pbr-tex.js', 'utf8');
  assert.equal(/\bMath\.random\s*\(/.test(src), false, 'hardscape-pbr-tex.js must be 100% deterministic');

  const a = buildHardscapePBRBuffers(64);
  const b = buildHardscapePBRBuffers(64);
  assert.equal(a.layers, 4);
  assert.deepEqual(a.albedo, b.albedo, 'albedo synthesis must be byte-identical across runs');
  assert.deepEqual(a.data, b.data, 'data synthesis must be byte-identical across runs');

  const layerBytes = 64 * 64 * 4;
  for (let L = 0; L < 4; L++) {
    let minH = 255, maxH = 0, minR = 255, maxR = 0;
    for (let i = 0; i < layerBytes; i += 4) {
      const h = a.data[L * layerBytes + i];
      const r = a.data[L * layerBytes + i + 1];
      if (h < minH) minH = h; if (h > maxH) maxH = h;
      if (r < minR) minR = r; if (r > maxR) maxR = r;
    }
    assert.ok(maxH - minH >= 40, `layer ${L} height range too flat (${minH}..${maxH})`);
    assert.ok(maxR - minR >= 15, `layer ${L} roughness variation too flat (${minR}..${maxR})`);
  }
});

test('Parametric road cross-section produces physical crown dome, recessed gutters, and 0.000m junction taper', () => {
  const centerMid = roadCrownOffset(0.0, 10.0, 4, 20, 60);
  const shoulderMid = roadCrownOffset(0.72, 10.0, 4, 20, 60);
  const gutterMid = roadCrownOffset(1.0, 10.0, 4, 20, 60);
  const endCenter = roadCrownOffset(0.0, 10.0, 4, 0.0, 60);
  const endGutter = roadCrownOffset(1.0, 10.0, 4, 60.0, 60);

  assert.ok(centerMid >= ROAD_CROSS_SECTION.minCrownM && centerMid <= ROAD_CROSS_SECTION.maxCrownM, `expected crown in [${ROAD_CROSS_SECTION.minCrownM}..${ROAD_CROSS_SECTION.maxCrownM}], got ${centerMid}`);
  assert.ok(centerMid > shoulderMid && shoulderMid > gutterMid, `expected center(${centerMid}) > shoulder(${shoulderMid}) > gutter(${gutterMid})`);
  assert.ok(gutterMid < -0.015, `expected recessed gutter trough < -1.5cm, got ${gutterMid}`);
  assert.equal(endCenter, 0, 'road crown must taper to 0.000m at junctions');
  assert.equal(endGutter, 0, 'road gutter must taper to 0.000m at junctions');
});

test('GRASS v3 GPU vegetation upgrades existing nested quadtree with pointed tips, RG exact DEM height, shadow map, translucency & IGN dither LOD', () => {
  const src = fs.readFileSync('src/world/vegetation/trees-wind-bakes.js', 'utf8');
  assert.ok(src.includes('THREE.RGFormat'), 'uGreenTex must pack RG8 (mask + exact terrainH)');
  assert.ok(src.includes('ctx.punchGreenMask ='), 'uGreenTex must expose live punchGreenMask for lazy-loaded ponds/bunkers');
  assert.ok(src.includes('float ign = fract(52.9829189'), 'GRASS v3 must use IGN screen-space dithered LOD transitions');
  assert.ok(src.includes('vec3 sss = srgb(vCol)'), 'GRASS v3 must compute backlit foliage translucency');
  assert.ok(src.includes('uShadowMat * vec4(transformed.x'), 'GRASS v3 must sample directional shadow map');
  assert.ok(src.includes('createUnifiedGroundPBRTextures'), 'trees-wind-bakes.js must bind unified 8-layer Ground+Hardscape Micro-PBR DataArrayTextures');
});

test('ground.js and roads.js integrate 5-point road ribbons, gutter drainage grates, meso potholes & micro-PBR maps', () => {
  const gnd = fs.readFileSync('src/world/ground.js', 'utf8');
  const rds = fs.readFileSync('src/world/roads.js', 'utf8');
  assert.ok(gnd.includes('const useCrown = !!(crownCfg'), 'ground.js ribbon() must support 5-point parametric crowned cross-sections');
  assert.ok(gnd.includes('hardS(0.0, _rRot / 1.65'), 'ground.js asphalt shader must sample Hardscape Micro-PBR texture array');
  assert.ok(gnd.includes('roadBasin += _phMask * 0.42'), 'ground.js must synthesize meso asphalt potholes that collect rainwater');
  assert.ok(gnd.includes('_creviceMoss'), 'ground.js must implement weathering-rule crevice moss along shaded seams');
  assert.ok(rds.includes('const isDrainSlot ='), 'roads.js must emit physical gutter drainage inlet grates');
  assert.ok(rds.includes('roadCrownCfg'), 'roads.js must enable parametric crowned cross-sections on ground motor roads');
});

test('Environmental benchmark covers all 8 mandatory elements across 5 weather/lighting regimes and 2 camera scales', () => {
  const condKeys = Object.keys(ENV_BENCH_CONDITIONS);
  assert.deepEqual(condKeys, ['midday', 'golden_hour', 'rainfall', 'post_rain', 'blue_hour']);
  assert.deepEqual(Object.keys(ENV_BENCH_VIEWS), ['closeup', 'isometric']);
  for (const slice of Object.values(ENV_BENCH_SLICES)) {
    for (const el of ['tropical_grass', 'exposed_soil', 'asphalt_road', 'concrete_sidewalk', 'curbs_and_drainage', 'building_foundations', 'trees', 'dry_and_wet_pavement']) {
      assert.ok(slice.elements.includes(el), `${slice.id} missing benchmark element ${el}`);
    }
  }
});
