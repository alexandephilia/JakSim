import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as GP from '../src/world/landmarks/grogol-campus-plan.js';

const gz = f => JSON.parse(gunzipSync(fs.readFileSync(new URL(`../public/data/${f}`, import.meta.url))));
const feats = gz('jakpus.json.gz');
const src = f => fs.readFileSync(new URL(`../src/world/landmarks/${f}`, import.meta.url), 'utf8');
const pts = r => { const o = []; for (let i = 0; i < r.length; i += 2) o.push([r[i] / 2, r[i + 1] / 2]); return o; };
const roads = feats.filter(f => f.k === 'r').map(f => ({ w: f.w || 3, c: f.c, n: f.n, l: pts(f.p) }));
const blds = feats.filter(f => f.k === 'b').map(f => pts(f.r[0]));
const K = GP.clearance(roads, blds), P = GP.planStreets(roads, blds);

test('Grogol: street trees and hedges are dense and never stand on a road or in a building', t => {
  t.diagnostic(`${P.trees.length} trees, ${P.hedges.length} hedges, ${P.fences.length} fence runs`);
  assert.ok(P.trees.length > 350 && P.trees.length < 1100, String(P.trees.length));
  assert.ok(P.hedges.length > 100);
  for (const [x, z] of P.trees) { assert.ok(K.road(x, z) > 1.2, `${x},${z} road`); assert.ok(K.bld(x, z) >= 3, `${x},${z} building`); }
  for (const [x, z] of P.hedges) assert.ok(K.road(x, z) > 1 && K.bld(x, z) > 1);
});

test('Grogol: campus wall opens for every road, gates straddle their own road', () => {
  const total = P.fences.reduce((s, [a, b]) => s + Math.hypot(a[0] - b[0], a[1] - b[1]), 0);
  assert.ok(total > 450, String(total));
  for (const [a, b] of P.fences) for (let t = 0; t <= 1; t += 0.02) assert.ok(K.road(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t) > 1, `fence on road near ${a}`);
  assert.ok(K.road(...GP.GATES.trisaktiWest) < 0 && K.road(...GP.GATES.untarSouth) < 0);
  const g = src('grogol-trisakti-untar.js');
  assert.doesNotMatch(g, /frame\(-4292\.0, -1738\.0|frame\(-4295\.0, -1618\.0|su \* 23\.2/);
  assert.doesNotMatch(src('roxy-grogol.js'), /railSegs/);
});

test('Grogol: layers stay 2 cm apart under the road ribbon and the module is wired', () => {
  const y = [0.15, GP.TURF_Y, GP.APRON_Y, GP.LANE_Y, 0.302];
  for (let i = 1; i < y.length; i++) assert.ok(y[i] - y[i - 1] >= 0.0249, String(y));
  assert.match(src('stage1-west.js'), /initGrogolCampus\(ctx\)/);
  const bundle = [...src('stage1-west.js').matchAll(/\['(\w+)', \(\)/g)].map(m => m[1]), streamer = fs.readFileSync(new URL('../src/core/world-streamer.js', import.meta.url), 'utf8');
  for (const t of bundle) assert.ok(streamer.includes(`'${t}'`), `${t} is never streamed in`);
  assert.doesNotMatch(src('grogol-campus.js'), /Math\.random|\bpatch\(/);
});
