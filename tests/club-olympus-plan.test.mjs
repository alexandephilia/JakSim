import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import {
  OLY_DECK, OLY_PAVILIONS, OLY_COURTS, OLY_BEDS, OLY_PATH, OLY_LOUNGERS, OLY_PITS, OLY_ROUND_POOL, OLY_COPING,
  poolRing, laneLines, bedTrees, pathLights, pavilionBox, courtBox, loungerBox, obbCorners, obbOverlap, obbDist,
  inPoly, distToRing, distToPolyline, crownOf,
} from '../src/world/landmarks/club-olympus-plan.js';

const raw = JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL('../public/data/jakpus.json.gz', import.meta.url))));
const q = raw[0].q;
const ringOf = (id) => { const r = raw.find((b) => b.id === id && b.k === 'b'); const g = r.r[0]; return Array.from({ length: g.length / 2 }, (_, i) => [g[2 * i] * q, g[2 * i + 1] * q]); };
const PI_RING = ringOf('w538319726');
const POOL = poolRing();
const KERATON_TOWER = { cx: -640, cz: 1015, u: [1, 0], v: [0, 1], hu: 19, hv: 15 };
const KERATON_WING = { cx: -666.5, cz: 1016, u: [1, 0], v: [0, 1], hu: 8, hv: 11.5 };

test('deck, pool, pavilions and courts sit on the Plaza Indonesia podium, clear of the Keraton tower', () => {
  for (const [x, z] of OLY_DECK) assert.ok(inPoly(x, z, PI_RING) && distToRing(x, z, PI_RING) >= 1.9, `deck vertex ${x},${z}`);
  for (const [x, z] of POOL) assert.ok(inPoly(x, z, OLY_DECK) && distToRing(x, z, OLY_DECK) > 2, `pool ${x},${z}`);
  for (const p of OLY_PAVILIONS) for (const [x, z] of obbCorners(pavilionBox(p, 'roof'))) assert.ok(inPoly(x, z, OLY_DECK), `${p.id} roof off deck`);
  for (const c of OLY_COURTS) {
    for (const [x, z] of obbCorners(courtBox(c))) assert.ok(inPoly(x, z, PI_RING), `${c.id} off podium`);
    assert.ok(!obbOverlap(courtBox(c), KERATON_TOWER) && !obbOverlap(courtBox(c), KERATON_WING), `${c.id} hits Keraton`);
  }
});

test('no two solids share plan space', () => {
  const solids = [
    ...OLY_PAVILIONS.map((p) => [p.id, pavilionBox(p, 'plinth')]),
    ...OLY_COURTS.map((c) => [c.id, courtBox(c)]),
    ...OLY_LOUNGERS.map((l, i) => [`L${i}`, loungerBox(l)]),
  ];
  for (let i = 0; i < solids.length; i++) for (let j = i + 1; j < solids.length; j++) {
    assert.ok(!obbOverlap(solids[i][1], solids[j][1]), `${solids[i][0]} overlaps ${solids[j][0]}`);
  }
  for (const [id, o] of solids) {
    for (const [x, z] of obbCorners(o)) assert.ok(!inPoly(x, z, POOL), `${id} corner in pool`);
    assert.ok(POOL.every(([x, z]) => obbDist(x, z, o) > OLY_COPING + 0.3), `${id} hits pool coping`);
    const rp = OLY_ROUND_POOL;
    assert.ok(obbDist(rp.cx, rp.cz, o) > rp.r + OLY_COPING + 0.2, `${id} hits round pool`);
  }
  for (const l of OLY_LOUNGERS) for (const b of OLY_BEDS) {
    for (const [x, z] of obbCorners(loungerBox(l))) assert.ok(!inPoly(x, z, b.ring), `lounger in bed ${b.id}`);
  }
});

test('beds keep off pools, courts and pavilion plinths except gazebos standing in the garden', () => {
  for (const b of OLY_BEDS) {
    for (const [x, z] of b.ring) {
      assert.ok(distToRing(x, z, POOL) > OLY_COPING + 0.5 && !inPoly(x, z, POOL), `bed ${b.id} vertex in pool`);
      assert.ok(inPoly(x, z, OLY_DECK) || distToRing(x, z, OLY_DECK) < 0.01, `bed ${b.id} vertex off deck`);
    }
    assert.ok(POOL.every(([x, z]) => !inPoly(x, z, b.ring)), `pool inside bed ${b.id}`);
    for (const p of OLY_PAVILIONS.filter((p) => p.kind !== 'gazebo')) {
      assert.ok(obbCorners(pavilionBox(p, 'plinth')).every(([x, z]) => !inPoly(x, z, b.ring)), `${p.id} inside bed ${b.id}`);
    }
  }
});

test('lane lines stay in the water', () => {
  const lanes = laneLines();
  assert.equal(lanes.length, 3);
  for (const { a, b } of lanes) for (const [x, z] of [a, b]) assert.ok(inPoly(x, z, POOL) && distToRing(x, z, POOL) > 0.8);
});

test('trees: varied, rooted in soil, crowns off roofs, pools and the path', () => {
  const trees = bedTrees();
  assert.ok(trees.length >= 40, `only ${trees.length} bed trees`);
  assert.ok(new Set(trees.map((t) => t.sp)).size >= 7, 'species mix too narrow');
  for (const t of trees) {
    const bed = OLY_BEDS.find((b) => b.id === t.bed);
    assert.ok(inPoly(t.x, t.z, bed.ring) && distToRing(t.x, t.z, bed.ring) >= 1.0);
    assert.ok(distToPolyline(t.x, t.z, OLY_PATH.pts) > OLY_PATH.width / 2 + 0.8);
    for (const p of OLY_PAVILIONS) assert.ok(obbDist(t.x, t.z, pavilionBox(p, 'roof')) > t.r * 0.7, `tree crowds ${p.id}`);
    assert.ok(distToRing(t.x, t.z, POOL) > t.r + OLY_COPING);
  }
  for (const t of OLY_PITS) {
    const r = crownOf(t.sp, t.sc);
    assert.ok(inPoly(t.x, t.z, OLY_DECK));
    for (const p of OLY_PAVILIONS) assert.ok(obbDist(t.x, t.z, pavilionBox(p, 'roof')) > r * 0.6, `pit crowds ${p.id}`);
    for (const c of OLY_COURTS) assert.ok(obbDist(t.x, t.z, courtBox(c)) > r * 0.6, `pit crowds ${c.id}`);
    assert.ok(distToRing(t.x, t.z, POOL) > 1.6 && !inPoly(t.x, t.z, POOL));
  }
  for (const [x, z] of pathLights()) assert.ok(inPoly(x, z, OLY_DECK) && !inPoly(x, z, POOL) && distToRing(x, z, POOL) > 1, `path light ${x},${z}`);
});
