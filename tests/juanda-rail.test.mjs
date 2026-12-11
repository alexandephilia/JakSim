import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { filterOvertureGapfill } from '../src/data/osm-loader.js';
import { trackBand, trackNeighbours } from '../src/world/rail-pairs.js';
import { sweep } from '../src/world/landmarks/juanda-station.js';
import * as JP from '../src/world/landmarks/juanda-plan.js';
import { BANTENG_NO_TREE_RECTS, planBanteng, COURTS } from '../src/world/landmarks/banteng-plan.js';

const raw = JSON.parse(gunzipSync(readFileSync(new URL('../public/data/jakpus.json.gz', import.meta.url)))), q = raw[0].q;
const P = f => { const o = []; for (let i = 0; i < f.length; i += 2) o.push([f[i] * q, f[i + 1] * q]); return o; };
const rails = raw.filter(r => r.k === 'l' && r.y >= 8.5 && /Bogor/.test(r.n || '')).map(r => P(r.p));

test('twin tracks see each other symmetrically and share one joint', () => {
  const at = trackNeighbours([[[0, 0], [0, 100]], [[4, 100], [4, 0]]]);
  assert.deepEqual(at(0, 50, 1, 0), [4]); assert.deepEqual(at(4, 50, 1, 0), [-4]); assert.deepEqual(at(0, 50, -1, 0), [-4]);
  assert.deepEqual(trackBand([-30, -5, 4, 9]), [-5, 9]); assert.deepEqual(trackBand([20]), [0, 0]);
});
test('every Bogor viaduct point next to Juanda pairs with exactly one other track', () => {
  const at = trackNeighbours(rails);
  for (const s of JP.SPINE.slice(3, -3)) { const d = at(s.x, s.z, s.nx, s.nz, 6); assert.equal(d.length, 2, `${s.x},${s.z}: ${d}`); for (const v of d) assert.ok(Math.abs(v) + 1.55 < JP.W.edge, `train clips the platform at z ${s.z}: ${v}`); }
});
test('station stays between Jl. Juanda I and Jl. Pintu Air', () => {
  for (const r of raw) { if (r.k !== 'r' || !/Juanda I$|Pintu Air$/.test(r.n || '') || r.c === 'residential') continue;
    const l = P(r.p); for (let i = 1; i < l.length; i++) for (let t = 0; t <= 1; t += 0.1) { const x = l[i - 1][0] + (l[i][0] - l[i - 1][0]) * t, z = l[i - 1][1] + (l[i][1] - l[i - 1][1]) * t; for (const s of JP.SPINE) { const d = Math.hypot(s.x - x, s.z - z); assert.ok(d - (r.w || 3) / 2 > JP.W.rim - 0.4, `${r.n} ${x},${z} ${d}`); } } }
});
test('swept solids face outward', () => {
  for (const sec of [[[4, 9], [11, 9], [11, 10], [4, 10]], [[-4, 9], [-11, 9], [-11, 10], [-4, 10]]]) {
    const p = sweep(sec, 2, 6).attributes.position.array; let v = 0, c = [325, 9.5, -1780];
    for (let i = 0; i < p.length; i += 9) { const [a, b, d] = [0, 3, 6].map(k => [p[i + k] - c[0], p[i + k + 1] - c[1], p[i + k + 2] - c[2]]); v += a[0] * (b[1] * d[2] - b[2] * d[1]) - a[1] * (b[0] * d[2] - b[2] * d[0]) + a[2] * (b[0] * d[1] - b[1] * d[0]); }
    assert.ok(Math.abs(v / 6 - 84) < 3, `signed volume ${v / 6}`);
  }
});
test('no Banteng tree stands on a court or against the club house', () => {
  const roads = raw.filter(r => r.k === 'r').map(r => ({ w: r.w || 3, c: r.c, n: r.n, l: P(r.p) })), blds = raw.filter(r => r.k === 'b').map(r => P(r.r[0])), courts = COURTS.map(id => P(raw.find(r => r.id === id).r[0]));
  const plan = planBanteng(roads, blds, [], courts);
  for (const [x, z] of [...plan.trees, ...plan.shrubs, ...plan.streets.trees]) assert.ok(!BANTENG_NO_TREE_RECTS.some(r => x > r[0] && x < r[1] && z > r[2] && z < r[3]), `${x},${z}`);
});
test('no gap-fill block is extruded over the Juanda tracks', () => {
  const ov = JSON.parse(gunzipSync(readFileSync(new URL('../public/data/overture-gapfill.json.gz', import.meta.url)))), REC = Object.fromEntries(['b', 'r', 'a', 'w', 'l'].map(k => [k, raw.filter(r => r.k === k)]));
  const { kept } = filterOvertureGapfill(ov.buildings, REC, q), inside = (W, x, z) => { let c = false; for (let i = 0, j = W.length - 1; i < W.length; j = i++) if ((W[i][1] > z) !== (W[j][1] > z) && x < (W[j][0] - W[i][0]) * (z - W[i][1]) / (W[j][1] - W[i][1]) + W[i][0]) c = !c; return c; };
  for (const b of kept) { const W = P(b.r[0]); for (const s of JP.SPINE) assert.ok(!inside(W, s.x, s.z), `${b.id} covers ${s.x},${s.z}`); }
});
