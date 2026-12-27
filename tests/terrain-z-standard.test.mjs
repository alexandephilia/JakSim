import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import { SURFACE_TAXONOMY, TERRAIN_LAYERS, TERRAIN_LAYER_ORDER } from '../src/world/terrain-layers.js';

test('TERRAIN_LAYERS enforces strictly monotonic physical Z separation (>= 14 mm) and pure-units polygonOffset', () => {
  for (let i = 1; i < TERRAIN_LAYER_ORDER.length; i++) {
    const prevKey = TERRAIN_LAYER_ORDER[i - 1];
    const curKey = TERRAIN_LAYER_ORDER[i];
    const prev = TERRAIN_LAYERS[prevKey];
    const cur = TERRAIN_LAYERS[curKey];
    assert.ok(prev && cur, `missing terrain layer ${prevKey} or ${curKey}`);
    const dy = cur.y - prev.y;
    assert.ok(
      dy >= 0.014,
      `terrain layers ${prevKey} (${prev.y}m) -> ${curKey} (${cur.y}m) must separate by >= 14mm (got ${(dy * 1000).toFixed(1)}mm)`,
    );
    if (curKey !== 'L6_SIDEWALK_MIN') {
      assert.ok(
        cur.po <= prev.po,
        `terrain polygonOffsetUnits must monotonically decrease: ${prevKey} (${prev.po}) -> ${curKey} (${cur.po})`,
      );
    }
  }
  assert.ok(
    TERRAIN_LAYERS.L4_POND_WATER.y > TERRAIN_LAYERS.L2_FAIRWAY_TURF.y + 0.06,
    'golf pond water must sit cleanly above fairway turf',
  );
  assert.ok(
    TERRAIN_LAYERS.L4_SAND_BUNKER.y > TERRAIN_LAYERS.L3_PUTTING_GREEN.y + 0.04,
    'golf sand bunkers must sit cleanly above putting greens',
  );
  assert.equal(TERRAIN_LAYERS.L1_OUTER_TURF.taxonomy, SURFACE_TAXONOMY.NATURAL_VOLUMETRIC_GRASS);
  assert.equal(TERRAIN_LAYERS.L4_POND_WATER.taxonomy, SURFACE_TAXONOMY.HYDRO_SURFACE);
});

test('ground.js unifies volTurfPOM across base, park, and forest shaders and honors material tint & pond wType', () => {
  const src = fs.readFileSync('src/world/ground.js', 'utf8');
  const pomCalls = src.match(/volTurfPOM\(/g) || [];
  assert.ok(pomCalls.length >= 4, `expected volTurfPOM definition + 3 call sites (gnd0, gnd1, gnd9), got ${pomCalls.length}`);
  assert.ok(src.includes('drapeOnLattice: subdividedFlatPoly'), 'ground.js must export drapeOnLattice for landmark landscapes');
  assert.ok(src.includes('c *= diffuseColor.rgb;'), 'groundMat must honor material.color tint for shared volumetric grass variants');
  assert.ok(
    src.includes('float _wType = (vWRoad.z > 0.5) ? floor(vWRoad.z + 0.5) : (vWPos.y > 0.28 ? 3.0 : 0.0);'),
    'waterMat must preserve explicit wType=2 ponds on elevated terrain hills',
  );
});

test('jaksel-iconic-venues.js eliminates rogue non-lattice drapePoly/drapeDisk and uses unified TERRAIN_LAYERS + true POM grass', () => {
  const src = fs.readFileSync('src/world/landmarks/jaksel-iconic-venues.js', 'utf8');
  assert.equal(/function\*\s+drapePoly\b/.test(src), false, 'jaksel-iconic-venues.js must not define rogue non-lattice drapePoly');
  assert.equal(/const\s+drapeDisk\s*=/.test(src), false, 'jaksel-iconic-venues.js must not define rogue non-lattice drapeDisk');
  assert.ok(src.includes("from '../terrain-layers.js'"), 'jaksel-iconic-venues.js must import canonical TERRAIN_LAYERS');
  assert.ok(src.includes('golfBuckets.pondWater.flush(waterMat)'), 'Senayan Golf ponds must render with real animated waterMat');
  assert.ok(src.includes('golfBuckets.fairway.flush(matVolFairway)'), 'Senayan Golf fairways must render with true POM volumetric grass');
});
