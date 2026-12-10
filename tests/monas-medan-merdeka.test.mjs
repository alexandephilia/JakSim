import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = rel => readFileSync(new URL(rel, new URL('../', import.meta.url)), 'utf8');

test('Monas & Medan Merdeka Corridors: all 30 curated OSM IDs exist, own: true, zero patch()/Math.random()', () => {
  const src = read('src/world/landmarks/monas-merdeka-corridors.js');
  const codeOnly = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  assert.doesNotMatch(codeOnly, /\bMath\.random\s*\(/, 'Determinism violated: Math.random() found');
  assert.doesNotMatch(codeOnly, /\bpatch\s*\(/, 'Shader budget violated: direct patch() call in monas-merdeka-corridors.js');

  const osm = JSON.parse(gunzipSync(readFileSync(new URL('../public/data/jakpus.json.gz', import.meta.url))));
  const osmIds = new Set(osm.filter(x => x.k === 'b').map(x => x.id));

  const curationBlock = src.match(/export const MONAS_MERDEKA_CORRIDOR_CURATION = \{([\s\S]*?)\n\};/);
  assert.ok(curationBlock, 'MONAS_MERDEKA_CORRIDOR_CURATION block missing');
  const keys = [...curationBlock[1].matchAll(/^\s+([wr]\d+):\s*\{[^}]*own:\s*true/gm)].map(m => m[1]);
  assert.ok(keys.length >= 28, `Expected >=28 curated corridor IDs, got ${keys.length}`);

  for (const id of keys) {
    assert.ok(osmIds.has(id), `Curated ID ${id} missing from jakpus.json.gz`);
    assert.match(codeOnly, new RegExp(`['"]${id}['"]`), `Missing builder registration for ${id}`);
  }

  // Verify the 4 misplaced kampung house footprints between Mahkamah Agung & Kemendagri are owned civic gatehouses (<= 4.5 m)
  for (const gateId of ['w1047010270', 'w1047010271', 'w492890848', 'w492890846']) {
    const m = curationBlock[1].match(new RegExp(`${gateId}:\\s*\\{[^}]*h:\\s*([0-9.]+)`));
    assert.ok(m, `Missing gatehouse height for ${gateId}`);
    assert.ok(Number(m[1]) <= 4.5, `${gateId} should be a low civic gatehouse (<=4.5m), got ${m[1]}`);
  }
});

test('Monas & Medan Merdeka Night Illumination & Non-Coplanar Ground Contracts', () => {
  const renderer = read('src/engine/renderer.js');
  assert.match(renderer, /Mahkamah Agung RI/, 'Mahkamah Agung night flood zone missing');
  assert.match(renderer, /Museum Nasional Indonesia/, 'Museum Nasional night flood zone missing');
  assert.match(renderer, /shaftUp\s*=\s*monasCore/, 'Monas 2-stage obelisk shaft uplight missing');

  const bakes = read('src/world/vegetation/trees-wind-bakes.js');
  assert.match(bakes, /KAWASAN MONAS & RING MEDAN MERDEKA/, 'Monas uLampTex night glow pools missing');
  assert.match(bakes, /(inPelataranRing|inInnerRing)[\s\S]*inAxial/, 'Monas ring & diagonal tree clearing missing');

  const istana = read('src/world/landmarks/istana-ma.js');
  assert.doesNotMatch(istana, /new THREE\.PlaneGeometry\(102,\s*44\)/, 'Mahkamah Agung floating PlaneGeometry plaza still present');

  const hnw = read('src/world/landmarks/heritage-north-west.js');
  assert.match(hnw, /DARK SLATE-CHARCOAL upper 2-story crown/, 'Museum Nasional Gedung B dark slate crown missing');
  assert.match(hnw, /Red-and-Yellow Wavy-Canopy City Tour/, 'Museum Nasional wavy City Tour bus shelter missing');

  const corr = read('src/world/landmarks/monas-merdeka-corridors.js');
  assert.doesNotMatch(corr, /viaductUnderpasses/, 'Disconnected floating KRL underpass light/hazard bars must stay removed from Monas NE');
  assert.doesNotMatch(corr, /box\([^)]*\)\.rotate[XYZ]\(/, 'Never call .rotateY/.rotateX/.rotateZ after world-translated box() (orbits ledges around origin into Monas Park)');
  assert.match(corr, /frame\(midX,\s*midZ,\s*Math\.atan2\(p1\[1\] - p0\[1\],\s*p1\[0\] - p0\[0\]\)\)/, 'Monas rounded-square border path must use positive dz in frame() angle to prevent jagged corner curbs');
  assert.doesNotMatch(corr, /Math\.atan2\(-\((z1 - z0|zS1 - zS0|zN1 - zN0)\)/, 'Merdeka Barat & Selatan sidewalk frames must use positive dz so sidewalks do not slice diagonally across roads');
});

test('Monas Outer Ring Superblocks: all 53 curated OSM IDs exist, own: true, zero patch()/Math.random(), zero blinding white roofs', () => {
  const src = read('src/world/landmarks/monas-ring-outer-blocks.js');
  const codeOnly = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  assert.doesNotMatch(codeOnly, /\bMath\.random\s*\(/, 'Determinism violated: Math.random() in monas-ring-outer-blocks.js');
  assert.doesNotMatch(codeOnly, /\bpatch\s*\(/, 'Shader budget violated: direct patch() in monas-ring-outer-blocks.js');

  const osm = JSON.parse(gunzipSync(readFileSync(new URL('../public/data/jakpus.json.gz', import.meta.url))));
  const osmIds = new Set(osm.filter(x => x.k === 'b').map(x => x.id));

  const curationBlock = src.match(/export const MONAS_RING_OUTER_BLOCKS_CURATION = \{([\s\S]*?)\n\};/);
  assert.ok(curationBlock, 'MONAS_RING_OUTER_BLOCKS_CURATION block missing');
  const keys = [...curationBlock[1].matchAll(/^\s+([wr]\d+):\s*\{[^}]*own:\s*true/gm)].map(m => m[1]);
  assert.equal(keys.length, 53, `Expected 53 outer-ring curated IDs, got ${keys.length}`);
  for (const id of keys) {
    assert.ok(osmIds.has(id), `Outer-ring ID ${id} missing from jakpus.json.gz`);
    assert.match(codeOnly, new RegExp(`['"]${id}['"]`), `Missing builder registration for ${id}`);
  }

  // Verify w1160194188 (Lenggang Jakarta–IRTI walkway) replaces the bogus 14m grey OSM wall with a <=5m canopy
  const walkMatch = curationBlock[1].match(/w1160194188:\s*\{[^}]*h:\s*([0-9.]+)/);
  assert.ok(walkMatch && Number(walkMatch[1]) <= 5.2, 'w1160194188 must be low-rise walkway canopy <=5.2m');

  // Verify blinding white flat roof fixes on Pertamina HQ, Kemenag, and ESDM
  const southRing = read('src/world/landmarks/monas-south-ring.js');
  assert.match(southRing, /Recessed dark waterproof roof well \+ crisp hollow white crown parapet/, 'Pertamina HQ dark roof well fix missing');
  assert.doesNotMatch(southRing, /box\(fBsiNorth,\s*0,\s*-3\.5,\s*0\.10,\s*38\.0,\s*0\.06/, 'Coplanar BSI North asphalt slab (y=0.16) must stay removed to prevent terrain Z-fighting');
  assert.doesNotMatch(southRing, /box\(fBsiEast,\s*0,\s*4\.5,\s*0\.11,\s*110\.0,\s*0\.05/, 'Coplanar BSI East paving slab (y=0.16) must stay removed to prevent terrain Z-fighting');
  assert.match(southRing, /CUSTOM_STERILE_RECTS\.push\(\[-472,\s*-316,\s*-346,\s*-195\]\)/, 'BSI Tower + ESDM forecourt sterile rect missing');
  assert.match(southRing, /Articulated Green-Building Podium Roof Garden/, 'BSI Tower podium roof must use articulated roof garden instead of primitive green box');
  const osmLoader = read('src/data/osm-loader.js');
  assert.match(osmLoader, /ov_aea3703cf4/, 'BSI Tower North arrival forecourt must exclude bogus Overture kampung house ov_aea3703cf4');
  const pej = read('src/world/landmarks/pejambon-rspad-kkp.js');
  assert.match(pej, /matDeck:\s*matRoofDeck/, 'Kemenag RI dark waterproof roof deck fix missing');
});
