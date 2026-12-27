import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

test('Senayan Golf cart paths and OSM footways never clip through ponds or rivers', async () => {
  const golf = await readFile(new URL('../src/world/landmarks/jaksel-iconic-venues.js', import.meta.url), 'utf8');
  const roads = await readFile(new URL('../src/world/roads.js', import.meta.url), 'utf8');

  assert.match(golf, /const isCartInWater = \(x, z\) =>/);
  assert.match(golf, /isNearPondSpot\(x, z, 2\.4\)/);
  assert.match(golf, /if \(isCartInWater\(mx, mz\) \|\| isCartInWater\(ax, az\) \|\| isCartInWater\(bx, bz\)\) continue;/);
  assert.match(roads, /const skipSenayanGolfFoot = foot && !yb &&/);
  assert.match(roads, /const skipSubmergedFoot = foot && !yb && !r\.underpass && ctx\.terrainH/);
});

test('TransJakarta Busway red paint & elevated traffic lane markings stay continuous across bridges', async () => {
  const roads = await readFile(new URL('../src/world/roads.js', import.meta.url), 'utf8');
  const ground = await readFile(new URL('../src/world/ground.js', import.meta.url), 'utf8');

  assert.match(roads, /const paintBus = r\.c === 'busway' && !pkWeaveBus && !pkHideBus && !isKor13Fly/);
  assert.match(roads, /const colStart = !foot && !r\.underpass && !inHarmoniBox/);
  assert.match(roads, /const colEnd = !foot && !r\.underpass && !inHarmoniBox/);
  assert.match(roads, /isElevatedBus = yb > 0 && r\.c === 'busway'/);
  assert.match(ground, /float _busEdgeW = /);
  assert.match(ground, /float _busLine = /);
});

test('Slipi & Harapan Kita landmark roofs never stack coplanar solid slabs on top of emitRoofMEP decks', async () => {
  const parcels = await readFile(new URL('../src/world/landmarks/slipi-harapan-kita-parcels.js', import.meta.url), 'utf8');

  assert.doesNotMatch(parcels, /matHarkitTeal,\s*ext\(\[scaleR\(ring,\s*1\.012\)\],\s*wH - 1\.1,\s*wH \+ 0\.15\)/);
  assert.doesNotMatch(parcels, /spbuBlu,\s*ext\(\[scaleR\(ring,\s*1\.020\)\],\s*H - 2\.4,\s*H \+ 0\.15\)/);
  assert.match(parcels, /skipDeck:\s*true,\s*skipParapet:\s*true/);
  assert.match(parcels, /LMK\.put\(matAluSilver,\s*hollowParapet\(ring,\s*H \+ 1\.25,\s*H \+ 1\.44/);
});

test('Generic & landmark buildings include overhanging cornice bevels and dual-band ground-to-wall contact shadows', async () => {
  const renderer = await readFile(new URL('../src/engine/renderer.js', import.meta.url), 'utf8');
  const bldMat = await readFile(new URL('../src/world/buildings/building-mat.js', import.meta.url), 'utf8');
  const fgPilot = await readFile(new URL('../src/world/arch/facade-grammar-pilot.js', import.meta.url), 'utf8');
  const toolkit = await readFile(new URL('../src/world/landmarks/toolkit.js', import.meta.url), 'utf8');
  const ground = await readFile(new URL('../src/world/ground.js', import.meta.url), 'utf8');
  const emitter = await readFile(new URL('../src/world/buildings/place-emitter.js', import.meta.url), 'utf8');

  assert.match(renderer, /smoothstep\(0\.75,\s*1\.85,\s*zoomK\)/);
  assert.match(bldMat, /float copingLip = /);
  assert.match(bldMat, /float _baseGroove = /);
  assert.match(fgPilot, /float plinthCrevice = grounded/);
  assert.match(fgPilot, /float plinthSoft = grounded/);
  assert.match(toolkit, /float _asCrevice = mix\(0\.58,\s*1\.0,\s*smoothstep\(0\.0,\s*0\.52,\s*_asBaseY\)\)/);
  assert.match(ground, /float _wallSeamAO = /);
  assert.match(ground, /float _wallApronAO = /);
  assert.match(emitter, /if \(r\.rf === 0 && H >= 6\.2 && top && !r\.civRoof && !r\.hasPitch && !r\.hasMeditCrown\)/);
  assert.match(emitter, /const parTopY = H \+ 0\.84;/);
  assert.match(emitter, /const crestH = H >= 24 \? 1\.15 : 0\.68;/);
});

test('Urban concrete ground eliminates 4.6m waffle tile grid and pitched roofs emit full-span ridges, jurai ribs & lisplang', async () => {
  const ground = await readFile(new URL('../src/world/ground.js', import.meta.url), 'utf8');
  const toolkit = await readFile(new URL('../src/world/landmarks/toolkit.js', import.meta.url), 'utf8');
  const kernel = await readFile(new URL('../src/world/arch/tectonic-kernel.js', import.meta.url), 'utf8');

  assert.doesNotMatch(ground, /float slabSz = 4\.6;/);
  assert.doesNotMatch(ground, /float _slabTileVar = 0\.94 \+ 0\.12 \* hash12\(floor\(Pr \/ slabSz\)\);/);
  assert.doesNotMatch(ground, /smoothstep\(0\.0, 0\.028, _jnc\)/);
  assert.match(ground, /float _hairCrack = /);
  assert.match(toolkit, /const useTwoTier = /);
  assert.match(toolkit, /const pushRib = /);
  assert.match(toolkit, /const nokR = offR\(topR, 0\.14\)/);
  assert.match(toolkit, /reflectedLight\.indirectDiffuse \+= diffuseColor\.rgb \* mix\(uSkyHorCol, uSkyZenCol, 0\.45\)/);
  assert.match(kernel, /const nokRing = offR\((?:upperIns|ridgeIns), 0\.14\)/);
});

test('Clean-Slate mode invalidates stale placeCellCache and purges all ground-level roadside clutter primitives', async () => {
  const fm = await readFile(new URL('../src/world/buildings/facade-modules.js', import.meta.url), 'utf8');
  const ps = await readFile(new URL('../src/world/buildings/place-streamer.js', import.meta.url), 'utf8');
  const sf = await readFile(new URL('../src/world/streetscape/street-furniture.js', import.meta.url), 'utf8');

  assert.match(fm, /sandbox27_cleanslate_zero_roadside_clutter/);
  assert.match(fm, /_csModeKey/);
  assert.match(ps, /u === 'hedgeStrip' \|\| u === 'flowerPlanter' \|\| u === 'cart' \|\| u === 'bin'/);
  assert.match(sf, /'planter',\s*'bench',\s*'bollard',\s*'convexMirror'/);
  assert.match(sf, /'shrub',\s*'shrubBloom',\s*'shrubGrass',\s*'shrubPucuk',\s*'shrubPalm'/);
});

test('Landmark modules gate roadside hedge boxes, flower troughs, alley gerobak, bins, pots, benches & stray motos via isCleanSlateRoadside', async () => {
  const { isCleanSlateRoadside } = await import('../src/world/landmarks/street-lots.js');
  assert.equal(isCleanSlateRoadside({ _cleanSlateClutter: true }), true);
  assert.equal(isCleanSlateRoadside({ _cleanSlateClutter: false }), false);
  assert.equal(isCleanSlateRoadside({}), false); // Node headless default without browser location

  const landmarkFiles = [
    '../src/world/landmarks/street-lots.js',
    '../src/world/landmarks/grogol-campus.js',
    '../src/world/landmarks/jakarta-urban-props.js',
    '../src/world/landmarks/sabang.js',
    '../src/world/landmarks/jatibaru.js',
    '../src/world/landmarks/mabesad-veteran.js',
    '../src/world/landmarks/banteng-precinct.js',
    '../src/world/landmarks/juanda-corridor.js',
    '../src/world/landmarks/rasuna-epicentrum.js',
    '../src/world/landmarks/kemanggisan-jaya-overhaul.js',
    '../src/world/landmarks/arjuna-residential-overhaul.js',
    '../src/world/landmarks/tanah-abang-core.js',
  ];
  for (const rel of landmarkFiles) {
    const src = await readFile(new URL(rel, import.meta.url), 'utf8');
    assert.match(src, /isCleanSlateRoadside\(/, `${rel} must gate roadside clutter with isCleanSlateRoadside(ctx)`);
  }
});
