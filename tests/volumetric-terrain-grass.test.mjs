import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import { buildVolumetricGrassTuftGeo } from '../src/world/vegetation/volumetric-terrain-grass.js';
import { createTerrainEngine } from '../src/world/terrain-engine.js';

test('volumetric terrain grass: deterministic source with zero Math.random() and zero new patch() keys', () => {
  const src = fs.readFileSync('src/world/vegetation/volumetric-terrain-grass.js', 'utf8');
  assert.equal(/\bMath\.random\s*\(/.test(src), false, 'volumetric-terrain-grass.js must not call Math.random()');
  assert.equal(/\bpatch\s*\(/.test(src), false, 'volumetric-terrain-grass.js must reuse existing patched materials');
});

test('volumetric terrain grass: all 3 solid 3D blade tuft archetypes compile with valid attributes & root-to-tip gradient', () => {
  for (const v of [0, 1, 2]) {
    const g = buildVolumetricGrassTuftGeo(v);
    const pos = g.attributes.position;
    const nor = g.attributes.normal;
    const col = g.attributes.color;
    const fade = g.attributes.aModFade;
    const role = g.attributes.aMatRole;
    assert.ok(pos && pos.count >= 150, `variant ${v}: expected rich 3D multi-blade geometry`);
    assert.equal(nor.count, pos.count);
    assert.equal(col.count, pos.count);
    assert.equal(fade.count, pos.count);
    assert.equal(role.count, pos.count);
    for (let i = 0; i < pos.array.length; i++) {
      assert.ok(Number.isFinite(pos.array[i]), `variant ${v}: NaN/Inf in position`);
      assert.ok(Number.isFinite(nor.array[i]), `variant ${v}: NaN/Inf in normal`);
      assert.ok(Number.isFinite(col.array[i]), `variant ${v}: NaN/Inf in color`);
    }
    assert.ok(g.boundingBox.max.y >= 0.22 && g.boundingBox.max.y <= 0.60, `variant ${v}: blade height should be miniature-scale 0.22..0.60m`);
    assert.ok(fade.array[0] >= 0.45 && fade.array[1] === 1.0, `variant ${v}: aModFade must fade smoothly at overview`);
  }
});

test('ground.js removes giant West Jakarta pitch-black rectangular putUrbanPad asphalt overlay', () => {
  const src = fs.readFileSync('src/world/ground.js', 'utf8');
  assert.equal(src.includes('putUrbanPad('), false, 'ground.js must not paint giant rectangular black asphalt pads over Slipi/Kemanggisan');
});

test('terrain-engine: sculpted park relief rises visibly inside green parks while staying 0 under roads & kept buildings', () => {
  // Synthetic 16x16 envSdf: park interior everywhere (sGreen = -16m -> g=0.17, dRoad=16m -> r=0.5, dWater=16m -> b=0.5)
  const w = 16, h = 16;
  const envData = new Uint8Array(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    envData[i * 4 + 0] = 128; // dRoad = 16m
    envData[i * 4 + 1] = 40;  // sGreen = -16.5m (deep inside park)
    envData[i * 4 + 2] = 128; // dWater = 16m
    envData[i * 4 + 3] = 0;
  }
  const terrain = createTerrainEngine({
    slab: [-100, -100, 100, 100],
    envSdf: { w, h, data: envData },
    flatBoxes: [[-10, -10, 10, 10]],
    mode: 'diorama',
  });
  const parkY = terrain.getGroundY(50, 50);
  const flatY = terrain.getGroundY(0, 0);
  assert.ok(parkY >= 0.45, `expected sculpted park relief >= 0.45m, got ${parkY}`);
  assert.equal(flatY, 0, 'flattened landmark/building footprint must remain strictly 0');
});

test('z-fighting & Monas plaza regression: ADEPTH nesting preserved, Ortho POM band-limited, curbs/decks separated', () => {
  const gndSrc = fs.readFileSync('src/world/ground.js', 'utf8');
  assert.equal(
    /if\s*\(\s*k\s*===\s*1\s*\|\|\s*k\s*===\s*9\s*\)\s*y\s*=\s*Math\.max/.test(gndSrc),
    false,
    'ground.js must NEVER clamp nested park/forest ADEPTH to a single Y plane (causes Monas plaza burial & park z-flickering)',
  );
  assert.ok(
    gndSrc.includes('isOrthographic ? uCamBack : normalize(cameraPosition - vWPos)'),
    'volTurfPOM must use Ortho-safe uCamBack view ray so panning never warps or shimmers',
  );
  assert.ok(
    gndSrc.includes('float _turfHeight(vec2 p, float fw)'),
    '_turfHeight must band-limit high-frequency grass octaves against fw to prevent aliasing shimmer',
  );
  const vtgSrc = fs.readFileSync('src/world/vegetation/volumetric-terrain-grass.js', 'utf8');
  assert.ok(vtgSrc.includes('isInCuratedCivicPlaza'), 'volumetric-terrain-grass must skip curated Monas/Istana civic plazas');
  assert.ok(vtgSrc.includes('isInsideOtherGreen'), 'volumetric-terrain-grass must skip nested inner green boundaries');
  assert.ok(vtgSrc.includes('isInNonGreen'), 'volumetric-terrain-grass must skip NON_GREEN plazas');
  const rdSrc = fs.readFileSync('src/world/roads.js', 'utf8');
  assert.ok(
    rdSrc.includes('hasKan ? 0.245 : -0.02') && rdSrc.includes('y0Road + 0.172 + deckStag'),
    'roads.js embossed sidewalk deck must stay strictly outside kanstin (+0.245) and 15mm below kanstin top',
  );
});
