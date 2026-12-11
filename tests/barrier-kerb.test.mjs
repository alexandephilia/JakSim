import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { CAR_CLASS, KERB, fitBarrierToKerb } from '../src/world/vegetation/barrier-kerb-plan.js';

const raw = JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL('../public/data/jakpus.json.gz', import.meta.url))));
const Q = raw[0].q, P = a => { const o = []; for (let i = 0; i < a.length; i += 2) o.push([a[i] * Q, a[i + 1] * Q]); return o; };
const cars = raw.filter(v => v.k === 'r' && !v.y && CAR_CLASS.test(v.c || '')).map(v => { const l = P(v.p); return { id: v.id, w: v.w || 3, l, bb: [Math.min(...l.map(p => p[0])), Math.max(...l.map(p => p[0])), Math.min(...l.map(p => p[1])), Math.max(...l.map(p => p[1]))] }; });
const segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
const inCar = (x, z, slack = 0) => cars.find(r => r.l.some((p, j) => j > 0 && segD(x, z, r.l[j - 1], p) < r.w / 2 + KERB.clear - 0.05 - slack));
const bars = raw.find(v => v.k === 'bar').d;

test('Jl. Majapahit fence (Image #14): the chord through the carriageway lands on the kerb line', () => {
  const b = bars.find(b => { const l = P(b.p); return l.some((p, j) => j > 0 && segD(-672, -1588, l[j - 1], p) < 2); });
  assert.ok(b, 'OSM fence way near -672,-1588 missing');
  const before = P(b.p), samples = [];
  for (let j = 1; j < before.length; j++) for (let t = 0; t <= 1; t += 0.02) samples.push([before[j - 1][0] + (before[j][0] - before[j - 1][0]) * t, before[j - 1][1] + (before[j][1] - before[j - 1][1]) * t]);
  assert.ok(samples.some(([x, z]) => inCar(x, z, 0.5)?.id === 'w450695545'), 'raw OSM chord no longer crosses Majapahit; test premise stale');
  const runs = fitBarrierToKerb(before, cars);
  for (const run of runs) for (const [x, z] of run) assert.ok(!inCar(x, z), `post at ${x.toFixed(1)},${z.toFixed(1)} on ${inCar(x, z)?.id}`);
  const len = runs.reduce((s, r) => s + r.slice(1).reduce((t, p, i) => t + Math.hypot(p[0] - r[i][0], p[1] - r[i][1]), 0), 0);
  assert.ok(len > 150, `fence kept only ${len.toFixed(0)} m`);
});

test('no OSM barrier anywhere stands on a car carriageway after fitting, and untouched ways come back as-is', () => {
  let bad = 0, same = 0; const ex = [];
  for (const b of bars) {
    const l = P(b.p), runs = fitBarrierToKerb(l, cars);
    if (runs[0] === l) { same++; continue; }
    for (const run of runs) for (const [x, z] of run) { const r = inCar(x, z); if (r) { bad++; if (ex.length < 3) ex.push([x.toFixed(1), z.toFixed(1), r.id]); } }
  }
  assert.equal(bad, 0, JSON.stringify(ex));
  assert.ok(same > bars.length / 2, `${same}/${bars.length} untouched`);
});
