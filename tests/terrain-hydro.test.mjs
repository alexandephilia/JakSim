import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { createTerrainEngine, TERRAIN_CONSTANTS } from '../src/world/terrain-engine.js';
import { decodeJKBK } from '../src/core/jkbk-format.js';

const demJson = JSON.parse(fs.readFileSync('public/data/jakarta-dem.json', 'utf8'));
const coreBuf = zlib.gunzipSync(fs.readFileSync('public/compiled/core-bakes.bin.gz'));
const coreBakes = decodeJKBK(coreBuf.buffer.slice(coreBuf.byteOffset, coreBuf.byteOffset + coreBuf.byteLength)).entries;

test('Real Copernicus bare-earth Jakarta DEM exhibits authentic N->S fluvial fan elevation gradient', () => {
  const ter = createTerrainEngine({ slab: demJson.slab, demJson, mode: 'dem', demScale: 1.0 });
  const hMonas = ter.getDemASL(-36, -908);
  const hHI = ter.getDemASL(-580, 1260);
  const hSenayan = ter.getDemASL(-2700, 3800);
  const hBlokM = ter.getDemASL(-3200, 6700);

  assert.ok(hMonas >= 4.0 && hMonas <= 9.0, `Expected Monas 4..9m ASL, got ${hMonas}`);
  assert.ok(hHI >= 4.5 && hHI <= 11.0, `Expected HI 4.5..11m ASL, got ${hHI}`);
  assert.ok(hSenayan > hMonas + 6.0, `Senayan (${hSenayan}m) must sit significantly higher than Monas (${hMonas}m)`);
  assert.ok(hBlokM > hSenayan + 4.0, `Blok M (${hBlokM}m) must sit higher than Senayan (${hSenayan}m)`);
  assert.ok(ter.getDemSlope(-2700, 3800) > 0, 'DEM slope must be non-zero on Jakarta fluvial slope');
});

test('Compiled core-bakes.bin.gz contains valid terrainDem with carved rivers and non-carved architectural fountains', () => {
  assert.ok(coreBakes.terrainDem, 'core-bakes.bin.gz must include terrainDem entry');
  assert.ok(coreBakes.envSdf, 'core-bakes.bin.gz must include envSdf entry');
  const td = coreBakes.terrainDem;
  assert.ok(td.w > 1000 && td.h > 1500, `Unexpected terrainDem resolution ${td.w}x${td.h}`);
  assert.equal(td.data.length, td.w * td.h * 4);

  const ter = createTerrainEngine({
    slab: demJson.slab,
    demJson,
    terrainTex: td,
    envSdf: coreBakes.envSdf,
    mode: 'diorama',
  });

  // Count carved channel pixels across Jakarta (proves rivers/canals/waduk were actually carved!)
  let carvedPixels = 0;
  for (let k = 0; k < td.w * td.h; k++) {
    if (td.data[k * 4 + 2] > 180) carvedPixels++;
  }
  assert.ok(carvedPixels > 8000, `Expected > 8000 deeply carved hydro pixels across Jakarta canals/waduk, got ${carvedPixels}`);

  // Waduk Melati (-1044, 1435) must be carved below grade; Monas monument core (-36, -908) must NOT be carved!
  assert.ok(ter.getHydroCarve(-1044, 1435) <= -1.0, `Waduk Melati must be carved <= -1.0m, got ${ter.getHydroCarve(-1044, 1435)}`);
  assert.equal(ter.getHydroCarve(-36, -908), 0, 'Monas dry plaza must have 0 hydro carve');
  // Architectural fountain at Bundaran HI (-582, 1265) must stay uncarved!
  assert.equal(ter.getHydroCarve(-582, 1265), 0, 'Bundaran HI architectural fountain must NOT be carved into terrain');
});

test('Hydro-recession hierarchy: open rivers/lakes/ponds sit strictly BELOW street grade, above riverbed, inside turap bounds', () => {
  const ter = createTerrainEngine({ slab: demJson.slab, demJson, mode: 'diorama' });
  const c = TERRAIN_CONSTANTS;
  const streetY = 0.20;

  assert.ok(c.RIVER_BED_Y < c.RIVER_WATER_Y - 0.5, 'Riverbed must sit at least 0.5m below river water surface');
  assert.ok(ter.getWaterY(0, 0, true) < streetY - 1.1, 'River ribbon must sit > 1.1m below street level');
  assert.ok(ter.getWaterY(0, 0, false) < streetY - 1.1, 'River polygon must sit > 1.1m below street level');
  assert.ok(ter.getWaterY(1, 0, false) < 0, 'Waduk/lake must sit below city grade');
  assert.ok(ter.getWaterY(2, 0, false) < 0, 'Park pond/situ must sit below city grade');
  assert.ok(ter.getWaterY(3, 0, false) > 0, 'Architectural fountain must remain elevated above plaza');

  assert.ok(c.TURAP_BASE_Y < c.RIVER_WATER_Y - 0.4, 'Concrete turap retaining wall must extend below waterline into bed');
  assert.ok(c.TURAP_TOP_Y > streetY, 'Turap coping lip must rise cleanly above street grade');
  assert.ok(c.RIVER_BOAT_Y >= c.RIVER_WATER_Y && c.RIVER_BOAT_Y <= c.RIVER_WATER_Y + 0.1, 'Riverboats must float on carved waterline');
  assert.ok(c.TRASH_BOOM_Y >= c.RIVER_WATER_Y && c.TRASH_BOOM_Y <= c.RIVER_WATER_Y + 0.1, 'Trash booms must float on carved waterline');

  // Mutation / mode control proof: flat mode preserves legacy > 0 waterline
  const flatTer = createTerrainEngine({ slab: demJson.slab, demJson, mode: 'flat' });
  assert.ok(flatTer.getWaterY(0, 0, true) > 0);
});

test('Building footprints & flat plaza boxes suppress park relief mounds (zero floating or buried buildings)', () => {
  const bGrid = new Map();
  bGrid.set('0,0', [[0, 0, 20, 20]]);
  const ter = createTerrainEngine({
    slab: demJson.slab,
    demJson,
    terrainTex: coreBakes.terrainDem,
    envSdf: coreBakes.envSdf,
    bGrid,
    flatBoxes: [[-510, -1355, 405, -360]],
    mode: 'diorama',
  });

  // Inside building box & Monas flat box -> strictly 0 park mound
  assert.equal(ter.getParkRelief(10, 10), 0);
  assert.equal(ter.getParkRelief(-36, -908), 0);
});

test('Heightfield raycastHeight converges within < 0.03m on sloped Copernicus DEM terrain', () => {
  const ter = createTerrainEngine({ slab: demJson.slab, demJson, mode: 'dem', demScale: 1.0 });
  // Cast oblique ray from high above Senayan/Blok M downward
  const hit = ter.raycastHeight(-2600, 400, 5000, -0.25, -0.92, 0.25);
  assert.ok(Array.isArray(hit) && hit.length === 3);
  const expectedY = ter.getGroundY(hit[0], hit[2]);
  assert.ok(Math.abs(hit[1] - expectedY) < 0.03, `Raycast Y=${hit[1]} diverged from terrain Y=${expectedY}`);
});
