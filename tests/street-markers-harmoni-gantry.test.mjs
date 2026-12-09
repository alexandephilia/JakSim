import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('road shader suppresses mid-intersection curbs/markings without altering asphalt base color', () => {
  const ground = read('src/world/ground.js');
  assert.match(ground, /noMark\s*=\s*mod\(floor\(fl\/64\.0\),\s*2\.0\)/, 'ground.js must decode noMark bit 64');
  assert.match(ground, /colS\s*=\s*mod\(floor\(fl\/128\.0\),\s*2\.0\)/, 'ground.js must decode colS bit 128');
  assert.match(ground, /colE\s*=\s*mod\(floor\(fl\/256\.0\),\s*2\.0\)/, 'ground.js must decode colE bit 256');
  assert.match(ground, /mk\s*\*=\s*endF\s*\*\s*step\(1\.5,\s*cls\)\s*\*\s*\(1\.0\s*-\s*noMark\)/, 'lane markings must respect noMark');
  assert.match(ground, /if\s*\(cls\s*>\s*2\.5\s*&&\s*isBus\s*<\s*0\.5\s*&&\s*noMark\s*<\s*0\.5\)/, 'kanstin curbs must respect noMark');
  assert.match(ground, /float\s+kEnd\s*=\s*mix\(smoothstep\(2\.8,\s*7\.2,\s*al\)/, 'kanstin curbs must fade before intersections');
  assert.match(ground, /vec3\(0\.27,0\.28,0\.29\),\s*vec3\(0\.34,0\.34,0\.35\)/, 'asphalt base color must remain untouched');
});

test('roads.js deduplicates intersecting DX.xw crosswalks and masks Harmoni/junction connectors', () => {
  const roads = read('src/world/roads.js');
  assert.match(roads, /const isJunctionNode\s*=/, 'roads.js must detect multi-arm junction nodes');
  assert.match(roads, /const isIntConn\s*=/, 'roads.js must detect internal junction connectors');
  assert.match(roads, /inHarmoniX\s*\|\|\s*inTomangX/, 'noZeb must include inHarmoniX');
  assert.match(roads, /const segsIntersect2D\s*=/, 'DX.xw emitter must guard against intersecting X-shaped crosswalks');
  assert.match(roads, /const segDist2D\s*=/, 'DX.xw emitter must enforce minimum segment clearance');
  assert.doesNotMatch(roads, /tx0\s*\*\s*5\.2/, 'DX.xw must no longer blindly extend ends by 5.2 m');
});

test('Tol Dalam Kota gantry w1487818718 uses single right-median cantilever column and Jl. Nasional 1 decal is removed', () => {
  const ta = read('src/world/landmarks/taman-anggrek-trisakti.js');
  assert.match(
    ta,
    /id:\s*'w1487818718'[^}]*cantileverSide:\s*-1/,
    'w1487818718 gantry must use single right-median pillar (cantileverSide: -1)'
  );
  assert.match(ta, /const colSides\s*=\s*isCantilever\s*\?\s*\[sp\.cantileverSide\]\s*:\s*\[-1,\s*1\]/, 'cantilever gantry must emit only one column');

  const sp = read('src/world/landmarks/sparman-central-park-corridor.js');
  assert.doesNotMatch(sp, /placeDecalOnWay\([^)]*Jl\.\s*Nasional\s*1/i, 'Jl. Nasional 1 road decal must be removed');
});

test('Simpang Harmoni keeps junction/Tugu prow clear of trees, populates Juanda canal banks, and details Harmoni Street View props', () => {
  const trees = read('src/world/vegetation/trees-wind-bakes.js');
  assert.doesNotMatch(trees, /HARMONI_WIDS\s*=\s*new Set\([^)]*w1243620241/, 'under-junction canal w1243620241 must not spawn trees');
  assert.match(trees, /Bantaran SELATAN w28706633/, 'south bank of w28706633 must have canal-side shade trees');
  assert.match(trees, /Bantaran UTARA w28706633/, 'north bank of w28706633 must have canal-side shade trees');

  const roads = read('src/world/roads.js');
  assert.match(roads, /CULVERT_WATER_IDS\s*=\s*new Set\(\['w330572240',\s*'w1243620241'\]\)/, 'culverted canal w1243620241 must not expose water behind Tugu Harmoni');
  assert.match(roads, /const skipHarmoniFoot\s*=/, 'raw intersection footways inside Harmoni must not paint floating beige ribbons');

  const osm = read('src/world/buildings/osm-buildings.js');
  assert.match(osm, /w121986318:[^}]*Harmoni Plaza/, 'Harmoni Plaza w121986318 must be curated');
  assert.match(osm, /w493626345:[^}]*Nitour Indo/, 'SW corner w493626345 must be curated');

  const tc = read('src/world/landmarks/tomang-cideng.js');
  assert.match(tc, /addDet\('w121986318'/, 'Harmoni Plaza must have bespoke whole-assembly detailing');
  assert.match(tc, /HARMONI PLAZA/, 'Harmoni Plaza must include architectural signage');
  assert.match(tc, /HALUAN TUGU HARMONI/, 'Tugu Harmoni rounded golden-yellow balustrade prow must be built');
  assert.match(tc, /Putar Balik Di U-Turn Juanda/, 'Jl. Contra Flow overhead truss RPPJ gantry must be built');
  assert.match(tc, /NITOUR INDO/, 'SW corner Nitour Indo building must be detailed');
});
