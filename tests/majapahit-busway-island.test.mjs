import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { createRoadCorridorIndex, solveBuswayCarriagewayGaps } from '../src/world/road-corridor-intel.js';
import { planMajapahitIsland, planMajapahitMedians, planMerdekaBaratNorthNose, MAJAPAHIT_ISLAND_SEEDS } from '../src/world/landmarks/majapahit-island-park.js';
import { SPEC_CR, WALL_CLEARANCE_M } from '../src/world/vegetation/tree-clearance.js';

const raw = JSON.parse(zlib.gunzipSync(fs.readFileSync('public/data/jakpus.json.gz')).toString('utf8'));
const Q = raw[0].q;
const ROADS = raw.filter(f => f.k === 'r').map(f => {
  const pts = [];
  for (let i = 0; i < f.p.length; i += 2) pts.push([f.p[i] * Q, f.p[i + 1] * Q]);
  return { id: f.id, c: f.c, w: f.w, y: f.y || 0, bk: f.bk, o: f.o, n: f.n, pts };
});
const DRIVE = /^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street|service)/;
const ground = r => !(r.y > 0.6) && !r.bk;
const carIdx = createRoadCorridorIndex(ROADS.filter(r => r.c !== 'busway' && DRIVE.test(r.c) && ground(r)));
const BUS = ROADS.filter(r => r.c === 'busway' && ground(r)).map(r => ({ id: r.id, pts: r.pts, hw: r.w / 2 }));
const fullIdx = createRoadCorridorIndex(ROADS);

test('Koridor 1 on Jl. Majapahit gets its grass gap to the car lanes paved', () => {
  const runs = solveBuswayCarriagewayGaps(BUS.filter(b => b.id === 'w449670356' || b.id === 'w449670336'), carIdx, { gapMax: 4.0, gapMaxLeft: 8.0 });
  // Northbound Koridor 1 is paved flush to the west carriageway it shares (left of travel), not split by a median.
  const left = runs.filter(r => r.busId === 'w449670336' && r.roadId === 'w497570446');
  assert.ok(left.length && left.every(r => r.side === -1) && Math.max(...left.flatMap(r => r.widths)) > 4.0);
  const pairs = new Set(runs.map(r => `${r.busId}>${r.roadId}`));
  for (const want of ['w449670356>w450695545', 'w449670356>w1098599578', 'w449670336>w497570448']) {
    assert.ok(pairs.has(want), `missing gap fill ${want}`);
  }
});

test('busway gap fill stays strictly between the busway edge and the car lane edge', () => {
  const runs = solveBuswayCarriagewayGaps(BUS, carIdx);
  assert.ok(runs.length > 100);
  const busById = new Map(BUS.map(b => [b.id, b]));
  for (const run of runs) {
    assert.equal(run.mids.length, run.widths.length);
    const bus = createRoadCorridorIndex([{ id: run.busId, c: 'busway', w: busById.get(run.busId).hw * 2, pts: busById.get(run.busId).pts }]);
    for (let k = 0; k < run.mids.length; k++) {
      const [x, z] = run.mids[k], w = run.widths[k];
      assert.ok(w >= 0.12 && w <= 4.0, `gap width ${w}`);
      const car = carIdx.queryGroundRoad(x, z, { includeIds: new Set([run.roadId]), maxDist: 8 });
      const bc = bus.queryGroundRoad(x, z, { maxDist: 8 });
      assert.ok(car && Math.abs(car.edgeClearance - w / 2) < 0.35, `${run.busId}>${run.roadId} car edge off at ${x},${z}`);
      assert.ok(bc && Math.abs(bc.edgeClearance - w / 2) < 0.35, `${run.busId}>${run.roadId} bus edge off at ${x},${z}`);
    }
  }
});

test('Taman Majapahit is a closed island with trees clear of every carriageway', () => {
  const plan = planMajapahitIsland(fullIdx, MAJAPAHIT_ISLAND_SEEDS[0]);
  assert.ok(plan, 'island did not close');
  assert.ok(plan.island.area > 3000 && plan.island.area < 4200, `area ${plan.island.area}`);
  assert.ok(plan.trees.length >= 15);
  assert.ok(plan.hedge.length >= 150);
  for (const [x, z, sp, sc, , tag] of plan.trees) {
    if (tag === 'tail') { assert.ok(fullIdx.minGroundEdgeClearance(x, z) >= 1.1 + 0.3 - 1e-6, `tail tree at ${x},${z} on a road`); continue; }
    const reach = Math.min(SPEC_CR[sp] * sc, sp === 3 || sp === 15 ? 2.4 : Infinity);
    assert.ok(fullIdx.minGroundEdgeClearance(x, z) >= reach + WALL_CLEARANCE_M + 0.3 - 1e-6, `tree ${sp} at ${x},${z} overhangs a road`);
  }
  for (const [x, z] of plan.hedge) assert.ok(fullIdx.minGroundEdgeClearance(x, z) > 0.3 + 0.6, `hedge at ${x},${z} on the road`);
});

test('a seed in open ground that is not walled in by roads is rejected', () => {
  assert.equal(fullIdx.traceRoadIsland(-560, -1200, { maxR: 40 }), null);
});

test('Jl. Majapahit keeps one central median of rain trees running from the island tip to Simpang Harmoni, off the asphalt', () => {
  const isl = planMajapahitIsland(fullIdx, MAJAPAHIT_ISLAND_SEEDS[0]);
  const med = planMajapahitMedians(ROADS, undefined, (x, z) => isl.fAt(x, z) > -1);
  const zs = med.trees.map(t => t[1]).filter(z => z < -1440).sort((a, b) => a - b);
  assert.ok(zs.length >= 28, `only ${zs.length} median trees`);
  // One median down the middle: every strip sits on the busway's right (the opposing-traffic side), never between it and its own lanes.
  assert.ok(med.runs.every(r => r.mids.length > 0) && med.runs.length > 0);
  assert.ok(zs[0] < -1720 && zs[zs.length - 1] > -1500, `median trees span ${zs[0]}..${zs[zs.length - 1]}`);
  for (let i = 1; i < zs.length; i++) assert.ok(zs[i] - zs[i - 1] < 16, `tree gap ${zs[i - 1]}..${zs[i]}`);
  for (const [x, z] of med.trees) assert.ok(fullIdx.minGroundEdgeClearance(x, z) >= 1.1, `median tree on a carriageway at ${x},${z}`);
  for (const [x, z] of med.hedge) assert.ok(fullIdx.minGroundEdgeClearance(x, z) >= 0.55, `hedge on a carriageway at ${x},${z}`);
  // Every raised green median strip vertex must clear ALL carriageways AND ALL red busways (zero grass overlapping Suryopranoto busways!).
  for (const run of med.runs) {
    for (let k = 0; k < run.mids.length; k++) {
      const [x, z] = run.mids[k], hw = run.widths[k] * 0.5;
      const clr = fullIdx.minGroundEdgeClearance(x, z);
      assert.ok(clr >= 0.75 && hw <= clr + 0.05, `median strip ${run.busId}>${run.roadId} overlaps carriageway/busway at (${x.toFixed(1)},${z.toFixed(1)}): clr=${clr.toFixed(2)}, hw=${hw.toFixed(2)}`);
    }
  }
});

test('Jl. Medan Merdeka Barat north teardrop nose is planted with road-clear Monas-stock trees and shrubs', () => {
  const nose = planMerdekaBaratNorthNose(fullIdx);
  assert.ok(nose.trees.length >= 6, `expected >= 6 trees on north median nose, got ${nose.trees.length}`);
  assert.ok(nose.shrubs.length >= 8, `expected >= 8 shrubs on north median nose, got ${nose.shrubs.length}`);
  for (let i = 0; i < nose.trees.length; i++) {
    const [x, z] = nose.trees[i];
    assert.ok(x >= -510 && x <= -495 && z >= -1356 && z <= -1332, `tree out of north nose pocket: ${x},${z}`);
    assert.ok(fullIdx.minGroundEdgeClearance(x, z) >= 2.0, `north nose tree too close to road at ${x},${z}`);
    for (let j = i + 1; j < nose.trees.length; j++) {
      const [x2, z2] = nose.trees[j];
      assert.ok(Math.hypot(x - x2, z - z2) >= 3.8, `north nose trees too crowded: (${x},${z}) vs (${x2},${z2})`);
    }
  }
  for (const [x, z] of nose.shrubs) {
    assert.ok(fullIdx.minGroundEdgeClearance(x, z) >= 1.2, `north nose shrub too close to road at ${x},${z}`);
  }
});
