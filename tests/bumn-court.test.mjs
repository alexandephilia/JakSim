import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as BC from '../src/world/landmarks/bumn-court-plan.js';

const src = fs.readFileSync(new URL('../src/world/landmarks/monas-south-ring.js', import.meta.url), 'utf8');
const data = JSON.parse(gunzipSync(fs.readFileSync(new URL('../public/data/jakpus.json.gz', import.meta.url))));
const way = id => { const f = (data.features || data.f || data).find(f => f.id === id); const a = f.p || f.r[0], o = []; for (let i = 0; i < a.length; i += 2) o.push([a[i] / 2, a[i + 1] / 2]); return o; };
const inPoly = ([x, y], P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };

test('BUMN court: no two overlapping ground surfaces share a height, and none reaches the OSM ribbons', () => {
  for (let u = -29.9; u < 30; u += 0.37) for (let v = -44.9; v < 33; v += 0.37) {
    const tops = BC.SLABS.filter(([, , su, sv, w, d]) => Math.abs(u - su) < w / 2 && Math.abs(v - sv) < d / 2).map(s => [s[0], s[6]]);
    for (const [m, r, t] of BC.DISCS) if (Math.hypot(u, v) < r * 0.99) tops.push([m + r, t]);
    if (BC.LAWNS.some(l => inPoly([u, v], l))) tops.push(['lawn', BC.LAWN.curbTop]);
    const T = BC.TERRACE; if (Math.abs(u) < T.w / 2 && Math.abs(v - T.v) < T.d / 2) tops.push(['terrace', T.top]);
    for (const [sv, d, t] of BC.STEPS) if (Math.abs(u) < 6.3 && Math.abs(v - sv) < d / 2) tops.push(['step', t]);
    tops.sort((a, b) => b[1] - a[1]);
    if (tops.length > 1) assert.ok(tops[0][1] - tops[1][1] >= BC.MIN_GAP - 1e-9, `${tops[0]} vs ${tops[1]} at ${u.toFixed(1)},${v.toFixed(1)}`);
  }
  for (const [id, , , , , , top] of BC.SLABS) assert.ok(top >= BC.LAND_Y + BC.MIN_GAP && top <= BC.FOOTWAY_Y - BC.MIN_GAP, id);
});

test('BUMN court: lawns leave every OSM footway and loop drive open', () => {
  for (const id of ['w1244102873', 'w1244102874', 'w1244102875', 'w1244102876', 'w1244102877', 'w1244102878', 'w557162794', 'w762120148']) {
    const p = way(id);
    for (let i = 0; i + 1 < p.length; i++) for (let k = 0; k <= 20; k++) {
      const q = [0, 1].map(a => p[i][a] + (p[i + 1][a] - p[i][a]) * k / 20);
      assert.ok(!BC.LAWNS.some(l => inPoly(BC.toLocal(q), l)), `${id} buried at ${q}`);
    }
  }
  assert.deepEqual(way('w1244102876'), BC.OSM_DIAG_E);
  assert.deepEqual(way('w1244102877'), BC.OSM_DIAG_W);
});

test('BUMN court: lawn trees stand on lawn, clear of the diagonals', () => {
  for (const [x, z] of BC.DIAG_TREES) assert.ok(BC.LAWNS.some(l => inPoly(BC.toLocal([x, z]), l)), `${x},${z}`);
});

test('BUMN court: builder draws from the plan and keeps the water visible', () => {
  for (const k of ['BC.SLABS', 'BC.LAWNS', 'BC.DISCS', 'BC.STEPS', 'BC.TERRACE', 'BC.DIAG_TREES']) assert.ok(src.includes(k), k);
  assert.doesNotMatch(src, /LMK\.put\(matBlackGran, cyl\(bCx, bCz, 0\.60, 0\.14, 5\.20/, 'solid granite disc buried the fountain water');
});
