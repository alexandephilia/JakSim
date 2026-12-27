import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  shouldPreserveRealBuilding,
  reconstructUrbanParcelFabric,
} from '../src/world/buildings/zone-block-fabric.js';
import { solveParcelFrame } from '../src/world/buildings/parcel-composer.js';
import { isResidentialGrammarHost } from '../src/world/buildings/residential-grammar-context.js';
import { selectHouseGrammar } from '../src/world/buildings/residential-house-grammar.js';
import { isMiniatureMaterialPilot } from '../src/world/arch/miniature-material-pilot.js';
import { isFacadeGrammarPilot } from '../src/world/arch/facade-grammar-pilot.js';
import { planMassing } from '../src/world/buildings/massing-variants.js';

test('1. Photorealistic miniature materials and facade grammar are default ON with explicit opt-out', () => {
  assert.equal(isMiniatureMaterialPilot(''), true);
  assert.equal(isMiniatureMaterialPilot('?materialPilot=0'), false);
  assert.equal(isFacadeGrammarPilot(''), true);
  assert.equal(isFacadeGrammarPilot('?facadeGrammar=0'), false);
});

test('2. Admission gate purges crooked anonymous low-rise merged-kampung OSM blobs and tiny inferred-POI sheds', () => {
  // Crooked 12-vertex anonymous low-rise merged blob (A=420 m^2, h=7.5m) must be purged & replaced
  const jaggedRing = [
    [0, 0], [18, 1], [22, 6], [14, 9], [28, 12], [25, 19],
    [16, 17], [11, 24], [4, 20], [7, 13], [-2, 11], [-1, 5],
  ];
  assert.equal(
    shouldPreserveRealBuilding({ id: 'w_jagged_blob', h: 7.5, _rings: [jaggedRing] }, 420, {}),
    false,
  );
  // Tiny unnamed 22 m^2 shed with weak inferred Overture _parcelPlaceName must NOT bypass sliver purge
  assert.equal(
    shouldPreserveRealBuilding({ id: 'w_tiny_poi', h: 4.5, _parcelPlaceName: 'Warung Kopi' }, 22, {}),
    false,
  );
  // Real named landmark / clean rectangular large complex stays preserved
  assert.equal(
    shouldPreserveRealBuilding({ id: 'w_clean_hall', h: 8, _rings: [[[0, 0], [30, 0], [30, 15], [0, 15]]] }, 450, {}),
    true,
  );
  assert.equal(
    shouldPreserveRealBuilding({ id: 'w_named_shop', n: 'Kopi Tuku', h: 6 }, 55, {}),
    true,
  );
});

test('3. Reconstructed residential parcels get calibrated non-bleached tints, real setbacks, and unlock house grammar', () => {
  const REC = {
    r: [{ id: 'r_res', c: 'residential', w: 6, p: [-60, 0, 60, 0] }],
    w: [],
    a: [],
    l: [],
    b: [],
  };
  const purgedEvidence = [];
  for (let x = -24; x <= 24; x += 8) purgedEvidence.push({ cx: x, cz: 10, h: 6.5, typ: 'rumah' });
  const res = reconstructUrbanParcelFabric({
    keptBuildings: [],
    purgedEvidence,
    REC,
    Qd: 1,
    slab: [-200, -200, 200, 200],
  });
  assert.ok(res.lots.length >= 4, `expected >= 4 reconstructed houses, got ${res.lots.length}`);
  let grammarHits = 0;
  for (const lot of res.lots) {
    // Must stay on the evidence side (z > 0): zero cross-street phantom bleed onto z < 0!
    assert.ok(lot._c[1] > 0, `lot ${lot.id} bled across street onto empty z < 0 side (cz=${lot._c[1]})`);
    // Must carry calibrated cZone tint (no bleached >0.92 luminance plastic white)
    assert.equal(lot.cZone, 1);
    const hex = parseInt(lot.c.slice(1), 16);
    const luma = (((hex >> 16) & 255) * 0.2126 + ((hex >> 8) & 255) * 0.7152 + (hex & 255) * 0.0722) / 255;
    assert.ok(luma <= 0.88, `reconstructed parcel ${lot.id} tint ${lot.c} is bleached (luma=${luma.toFixed(2)})`);
    const B = { r: lot, ring: lot._rings[0], seed: 1, mh: 0 };
    const frame = solveParcelFrame(B, null, null, null);
    assert.equal(frame.trustedStreetFront, true);
    assert.ok(frame.frontClearM >= 1.55, `reconstructed lot ${lot.id} frontClearM=${frame.frontClearM} too tight for fence/porch`);
    assert.equal(isResidentialGrammarHost(B, frame, 'rumah', '', 0, null), true);
    if (selectHouseGrammar({ r: lot, frame, l: frame.l, houseW: frame.l, maxD: Math.min(3.4, frame.frontClearM - 0.35), H: lot.h, mh: 0, eligible: true, allowShallow: true })) {
      grammarHits++;
    }
  }
  assert.ok(grammarHits >= 4, `expected reconstructed houses to trigger house grammar, got ${grammarHits}`);
});

test('4. Shaders preserve miniature roof tile texture, landmark roofs, road hierarchy markings, and reconstructed typology', () => {
  const albedo = fs.readFileSync('src/world/buildings/building-albedo.js', 'utf8');
  const mat = fs.readFileSync('src/world/buildings/building-mat.js', 'utf8');
  const toolkit = fs.readFileSync('src/world/landmarks/toolkit.js', 'utf8');
  const ground = fs.readFileSync('src/world/ground.js', 'utf8');
  const roads = fs.readFileSync('src/world/roads.js', 'utf8');
  const osmB = fs.readFileSync('src/world/buildings/osm-buildings.js', 'utf8');

  assert.match(albedo, /float keep = 1\.0 - smoothstep\(0\.18, 0\.62, rate\);/, 'roof tile PBR filter must survive 10m miniature zoom');
  assert.match(albedo, /float _courseStep = bldBoxPulse\(roofUv\.y \* 1\.45/, 'roofs must retain analytical meso tile course relief');
  assert.match(mat, /float ribAA = 1\.0 - smoothstep\(0\.08, 0\.30, fwW\);/, 'roof ribAA must remain active at miniature zoom');
  assert.match(toolkit, /smoothstep\(0\.18, 0\.62, _asRRate\)/, 'landmark archSurf roofs must retain tile texture at miniature zoom');
  assert.match(toolkit, /smoothstep\(0\.18, 0\.62, _tRate\)/, 'landmark tileLM roofs must retain tile texture at miniature zoom');
  assert.match(ground, /float _markEdge = step\(4\.5, cls\) \* smoothstep\(6\.8, 7\.6, wR\);/, 'solid highway edge lines must only appear on wide collectors/arterials');
  assert.match(ground, /float _markLane = max\(step\(4\.5, cls\) \* smoothstep\(5\.8, 6\.6, wR\), step\(3\.5, cls\) \* smoothstep\(6\.8, 7\.6, wR\)\);/, 'narrow residential lanes must not receive highway centerline dashes');
  assert.match(roads, /w453439711.*w453439713.*w453439707.*w453439708.*r\.w = 10\.4/, 'Thamrin west 3-lane carriageway must be harmonized to 10.4 m');
  assert.match(osmB, /if \(r\._reconstructedParcel && r\._parcelTyp\) return r\._parcelTyp;/, 'reconstructed houses must never be downgraded to bare kampung by area cutoff');
});

test('5. Articulated house/ruko massing, embossed sidewalks/kerbs, parcel boundary walls, and tree soil collars', () => {
  const mkBox = (L, W) => ({
    ring: [[-L / 2, -W / 2], [L / 2, -W / 2], [L / 2, W / 2], [-L / 2, W / 2]],
    o: { cx: 0, cz: 0, u: [1, 0], v: [0, 1], u0: -L / 2, u1: L / 2, v0: -W / 2, v1: W / 2 },
    A: L * W,
  });
  const area = R => R.reduce((s, p, i) => { const q = R[(i + 1) % R.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
  const seen = new Set();
  for (let s = 1; s <= 120; s++) {
    const rnd = q => { const v = Math.sin((s * 17.3 + q * 5.9) * 91.7) * 43758.5453; return v - Math.floor(v); };
    for (const [typ, L, W, h, fl] of [['rumah', 8.5, 7.6, 6.8, 3.2], ['rumah', 7.4, 6.8, 3.7, 3.15], ['ruko', 5.5, 9.6, 10.5, 3.5]]) {
      const b = mkBox(L, W);
      const m = planMassing({ ...b, h, fl, typ, zone: 'mixed', elite: false, rnd, frontDir: [1, 0], frontOut: [0, -1] });
      if (!m) continue;
      seen.add(m.kind);
      const used = [...m.parts.map(p => p.ring), ...m.terraces].reduce((acc, r) => acc + area(r), 0);
      assert.ok(Math.abs(used - b.A) < b.A * 0.01, `${m.kind} must partition footprint exactly`);
    }
  }
  for (const k of ['sayap-L', 'teras-depan', 'paviliun-teras', 'split-atap', 'ruko-balkon']) {
    assert.ok(seen.has(k), `expected articulated massing kind ${k}`);
  }
  const roads = fs.readFileSync('src/world/roads.js', 'utf8');
  const ground = fs.readFileSync('src/world/ground.js', 'utf8');
  const parcel = fs.readFileSync('src/world/buildings/parcel-composer.js', 'utf8');
  const trees = fs.readFileSync('src/world/vegetation/trees-wind-bakes.js', 'utf8');
  assert.ok(roads.includes('emitEmbossedSidewalkDeck('), 'roads.js must emit embossed 3D sidewalk decks & alley kerbs');
  assert.ok(ground.includes('_eTrough'), 'ground.js must apply embossed recessed road trough shading');
  assert.ok(parcel.includes('Complete 1-Set Parcel Side Boundary Walls'), 'parcel-composer.js must enclose house lots with side/rear boundary walls');
  assert.ok(trees.includes('Grounded dark-soil root mound collar'), 'trees-wind-bakes.js must ground urban trees with soil/kerb collars');
  const sf = fs.readFileSync('src/world/streetscape/street-furniture.js', 'utf8');
  const civic = fs.readFileSync('src/world/buildings/jakarta-civic-kits.js', 'utf8');
  const tpu = fs.readFileSync('src/world/buildings/tpu-rth-kits.js', 'utf8');
  const taDist = fs.readFileSync('src/world/landmarks/tanah-abang-district.js', 'utf8');
  assert.ok(!sf.includes("add('poskam'"), 'street-furniture.js must not randomly scatter poskam huts at intersections');
  assert.ok(!civic.includes('Compact Neighborhood Musholla Cupola'), 'small mushollas must use refined Tajug roofs, not primitive cartoon cupolas');
  assert.ok(!tpu.includes("pk.kind === 'parkir_umum'"), 'tpu-rth-kits.js must not dump floating parkir_umum car patches on bare concrete');
  assert.ok(!taDist.includes('putOffStreetParkingBay(-1510.0, -290.0'), 'tanah-abang-district.js must not stamp floating parking bays in empty concrete wedges');
});
