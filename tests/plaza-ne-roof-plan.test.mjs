import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import {
  NE_GARDEN, NE_NORTH_BED, NE_BANDS, NE_ISLANDS, NE_VENTS, NE_BENCHES, NE_ROOFLIGHT, NE_BULKHEADS,
  inPoly, distToRing, bandLine, bandRibbon, distToBands, crownOf, benchBox, boxCorners, rectBox, bandLights,
} from '../src/world/landmarks/plaza-ne-roof-plan.js';

const raw = JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL('../public/data/jakpus.json.gz', import.meta.url))));
const q = raw[0].q;
const ringOf = (id) => { const r = raw.find((b) => b.id === id && b.k === 'b'); const g = r.r[0]; return Array.from({ length: g.length / 2 }, (_, i) => [g[2 * i] * q, g[2 * i + 1] * q]); };
const PODIUM = ringOf('w538319726');
const PLAZA_TOWER = ringOf('w483368939');
const KERATON = ringOf('w120691324');
const outside = (x, z, ring, gap) => !inPoly(x, z, ring) && distToRing(x, z, ring) >= gap;

test('garden sits on the podium roof, clear of the Keraton block and The Plaza tower', () => {
  for (const [x, z] of NE_GARDEN) {
    assert.ok(inPoly(x, z, PODIUM) && distToRing(x, z, PODIUM) >= 1.9, `garden vertex ${x},${z} off podium`);
    assert.ok(outside(x, z, PLAZA_TOWER, 1.9) && outside(x, z, KERATON, 1.9), `garden vertex ${x},${z} hits a tower`);
  }
  for (const [x, z] of PLAZA_TOWER) assert.ok(!inPoly(x, z, NE_GARDEN), 'tower corner inside garden');
});

test('bands, islands, benches and vents stay inside the garden and off each other', () => {
  for (const b of NE_BANDS) for (const [x, z] of bandRibbon(b)) {
    assert.ok(inPoly(x, z, NE_GARDEN) && distToRing(x, z, NE_GARDEN) >= 0.3, `band ${b.zc} leaves garden at ${x},${z}`);
    assert.ok(z > NE_NORTH_BED.z1 + 0.2, `band ${b.zc} runs into north bed`);
  }
  for (const i of NE_ISLANDS) {
    assert.ok(inPoly(i.x, i.z, NE_GARDEN) && distToRing(i.x, i.z, NE_GARDEN) >= i.r + 0.4, `island ${i.x} at edge`);
    assert.ok(i.z - i.r > NE_NORTH_BED.z1 + 0.3, `island ${i.x} in north bed`);
    assert.ok(distToBands(i.x, i.z) >= i.r + 0.3, `island ${i.x} on a band`);
  }
  for (let a = 0; a < NE_ISLANDS.length; a++) for (let b = a + 1; b < NE_ISLANDS.length; b++) {
    const A = NE_ISLANDS[a], B = NE_ISLANDS[b];
    assert.ok(Math.hypot(A.x - B.x, A.z - B.z) >= A.r + B.r + 1.2, `islands ${a},${b} merge`);
  }
  for (const bn of NE_BENCHES) for (const [x, z] of boxCorners(benchBox(bn))) {
    assert.ok(inPoly(x, z, NE_GARDEN) && distToRing(x, z, NE_GARDEN) >= 0.3, `bench ${bn.cx} off garden`);
    assert.ok(distToBands(x, z) >= 0.15, `bench ${bn.cx} on a band`);
    for (const i of NE_ISLANDS) assert.ok(Math.hypot(x - i.x, z - i.z) >= i.r + 0.3, `bench ${bn.cx} in island`);
  }
  for (const v of NE_VENTS) for (const [x, z] of boxCorners(rectBox(v))) {
    assert.ok(inPoly(x, z, NE_GARDEN), `vent ${v.cx} off garden`);
    assert.ok(distToBands(x, z) >= 0.4, `vent ${v.cx} on a band`);
    for (const i of NE_ISLANDS) assert.ok(Math.hypot(x - i.x, z - i.z) >= i.r + 0.4, `vent ${v.cx} in island`);
  }
  for (const [x, z] of bandLights()) {
    assert.ok(inPoly(x, z, NE_GARDEN) && z > NE_NORTH_BED.z1, `light ${x},${z} off garden`);
    for (const i of NE_ISLANDS) assert.ok(Math.hypot(x - i.x, z - i.z) >= i.r + 0.2, `light in island ${i.x}`);
  }
});

test('island trees keep their crowns over the garden and off The Plaza tower', () => {
  const species = new Set(NE_ISLANDS.map((i) => i.sp));
  assert.ok(species.size >= 4, 'island trees should mix at least four species');
  for (const i of NE_ISLANDS) {
    const cr = crownOf(i);
    assert.ok(cr <= 2.2, `island ${i.x} crown too wide for the garden`);
    assert.ok(distToRing(i.x, i.z, PLAZA_TOWER) >= cr + 1.0, `island ${i.x} crown hits The Plaza`);
    assert.ok(distToRing(i.x, i.z, KERATON) >= cr + 1.0, `island ${i.x} crown hits the Keraton block`);
  }
});

test('roof light and bulkheads stand on the podium east of the garden', () => {
  const rl = { cx: NE_ROOFLIGHT.cx, cz: NE_ROOFLIGHT.cz, u: [0, 1], v: [-1, 0], hu: NE_ROOFLIGHT.len / 2 + 0.7, hv: NE_ROOFLIGHT.span / 2 + 0.7 };
  for (const o of [rl, ...NE_BULKHEADS.map(rectBox)]) for (const [x, z] of boxCorners(o)) {
    assert.ok(inPoly(x, z, PODIUM) && distToRing(x, z, PODIUM) >= 1.5, `east element off podium at ${x},${z}`);
    assert.ok(outside(x, z, PLAZA_TOWER, 1.5), `east element hits The Plaza at ${x},${z}`);
    assert.ok(!inPoly(x, z, NE_GARDEN), `east element inside garden at ${x},${z}`);
  }
  const [a, b] = NE_BULKHEADS.map(rectBox);
  assert.ok(Math.abs(a.cz - b.cz) >= a.hv + b.hv + 0.4, 'bulkheads touch');
  assert.ok(bandLine(NE_BANDS[0]).length > 50);
});
