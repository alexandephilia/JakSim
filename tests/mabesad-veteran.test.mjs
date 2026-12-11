import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as MP from '../src/world/landmarks/mabesad-plan.js';

const raw = JSON.parse(gunzipSync(readFileSync(new URL('../public/data/jakpus.json.gz', import.meta.url)))), q = raw[0].q;
const P = f => { const o = []; for (let i = 0; i < f.length; i += 2) o.push([f[i] * q, f[i + 1] * q]); return o; };
const roads = raw.filter(r => r.k === 'r').map(r => ({ w: r.w || 3, c: r.c, n: r.n, l: P(r.p) })), blds = raw.filter(r => r.k === 'b').map(r => P(r.r[0])), lots = raw.filter(r => r.k === 'a' && /^(pa|pi|pv|wa)$/.test(r.t)).map(r => P(r.r[0]));
const oval = P(raw.find(r => r.k === 'a' && r.id === 'w493611538').r[0]), plan = MP.planMabesad(roads, blds, lots, oval);

test('compound fence is closed except where a road or building crosses it', () => {
  for (const run of plan.fences) {
    assert.ok(run.filter(p => p.ok).length / run.length > 0.6, 'most of the fence stands');
    for (let i = 1; i < run.length; i++) assert.ok(Math.hypot(run[i].x - run[i - 1].x, run[i].z - run[i - 1].z) < 4.6, 'no gap between neighbouring pillars');
    for (const p of run) if (p.ok) assert.ok(plan.K.road(p.x, p.z) > 1.6 && plan.K.bld(p.x, p.z) > 1);
  }
});
test('planting stays off the parade field, roads and buildings', () => {
  assert.ok(plan.trees.length > 10);
  for (const [x, z] of [...plan.trees, ...plan.lamps]) { assert.ok(plan.K.road(x, z) >= 1.8 && plan.K.bld(x, z) >= 2.6, `${x},${z}`); assert.ok(Math.abs(x - 148) > 20 || Math.abs(z + 1556) > 60, `${x},${z} on the field`); }
});
test('every curated id exists in the extract', () => { for (const id of Object.keys(MP.MABESAD_CURATION)) assert.ok(raw.some(r => r.id === id), id); });
test('turf bands cover the field', () => {
  const A = W => Math.abs(W.reduce((s, p, i) => { const n = W[(i + 1) % W.length]; return s + p[0] * n[1] - n[0] * p[1]; }, 0) / 2), d = [0.069, -0.9976], U = oval.map(p => p[0] * d[0] + p[1] * d[1]), lo = Math.min(...U), hi = Math.max(...U); let s = 0;
  for (let k = 0; k < 18; k++) s += A(MP.band(oval, d, lo + (hi - lo) * k / 18, lo + (hi - lo) * (k + 1) / 18));
  assert.ok(Math.abs(s / A(oval) - 1) < 0.03, `${s / A(oval)}`);
});
