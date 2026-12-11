import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { inPoly, clearance } from '../src/world/landmarks/grogol-campus-plan.js';
import * as SP from '../src/world/landmarks/scbd-garden-plan.js';

const REC = JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL('../public/data/jakpus.json.gz', import.meta.url))));
const pts = a => { const o = []; for (let i = 0; i < a.length; i += 2) o.push([a[i] / 2, a[i + 1] / 2]); return o; };
const rings = new Map(REC.filter(r => r.k === 'b').map(r => [r.id, pts(r.r[0])]));
const roads = REC.filter(r => r.k === 'r').map(r => ({ w: r.w || 3, c: r.c, l: pts(r.p) }));
const lots = REC.filter(r => r.k === 'a' && /^(pa|pi|pv|wa)$/.test(r.t)).map(r => pts(r.r[0]));
const plan = SP.planGarden(roads, [...rings.values()], lots, id => rings.get(id));

test('SCBD gets a dense planting of beds, trees and parterres', () => {
  assert.ok(plan.beds.length > 60 && plan.trees.length > 80 && plan.parterres.length > 10 && plan.monuments.length > 8);
});

test('nothing planted stands on a road, in a building or in a parking lot', () => {
  const K = clearance(roads, [...rings.values()], SP.ZONE);
  for (const [x, z] of [...plan.beds, ...plan.trees, ...plan.parterres, ...plan.monuments]) {
    assert.ok(K.road(x, z) > 2.9, `road ${x},${z}`); assert.ok(K.bld(x, z) > 1.4, `building ${x},${z}`);
    assert.ok(!lots.some(W => inPoly(W, x, z)), `lot ${x},${z}`);
  }
});

test('every signed venue is a real building and the task streams with SCBD', () => {
  for (const id of [SP.SOL_ID, ...SP.PAVILIONS.map(p => p[0]), ...SP.MONUMENTS.map(m => m[0]).filter(i => rings.has(i))]) assert.ok(rings.has(id), id);
  assert.match(fs.readFileSync(new URL('../src/core/world-streamer.js', import.meta.url), 'utf8'), /south_semanggi_scbd[\s\S]{0,400}'scbdGarden'/);
});
