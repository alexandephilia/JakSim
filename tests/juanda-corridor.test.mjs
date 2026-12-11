import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as JC from '../src/world/landmarks/juanda-corridor-plan.js';
import { inPoly } from '../src/world/landmarks/grogol-campus-plan.js';

const raw = JSON.parse(gunzipSync(readFileSync(new URL('../public/data/jakpus.json.gz', import.meta.url)))), q = raw[0].q;
const P = f => { const o = []; for (let i = 0; i < f.length; i += 2) o.push([f[i] * q, f[i + 1] * q]); return o; };
const roads = raw.filter(r => r.k === 'r').map(r => ({ w: r.w || 3, c: r.c, n: r.n, l: P(r.p) })), blds = raw.filter(r => r.k === 'b').map(r => P(r.r[0])), lots = raw.filter(r => r.k === 'a' && /^(pa|pi|pv)$/.test(r.t)).map(r => P(r.r[0]));
const canal = P(raw.find(r => r.id === 'w28706633').r[0]), plan = JC.planCorridor(roads, blds, lots, canal);

test('both canal banks are planted and nothing stands in the water or the carriageway', () => {
  assert.ok(plan.hedges.length > 120 && plan.rails.length > 160 && plan.trees.length > 50, [plan.hedges.length, plan.rails.length, plan.trees.length].join());
  const north = plan.hedges.filter(([x, z]) => plan.hedges.some(h => Math.abs(h[0] - x) < 6 && h[1] - z > 12)).length; assert.ok(north > 30, `north bank ${north}`);
  for (const l of [plan.rails, plan.hedges, plan.beds, plan.trees, plan.lamps]) for (const [x, z] of l) { assert.ok(!inPoly(canal, x, z), `${x},${z} in water`); assert.ok(plan.K.road(x, z) > 0.4, `${x},${z} on road`); }
});
test('curated corridor buildings are unique and mapped', () => { const ids = Object.keys(JC.JUANDA_CORRIDOR_CURATION); assert.ok(ids.length > 50); for (const id of ids) assert.ok(raw.some(r => r.id === id), id); });
test('the building site covers no mapped building', () => { for (const W of blds) { const x = W.reduce((s, p) => s + p[0], 0) / W.length, z = W.reduce((s, p) => s + p[1], 0) / W.length; assert.ok(!inPoly(JC.SITE, x, z), `${x},${z}`); } });
test('the Harmoni yellow box is flat paint: no thickness, no shadow, off the Tugu garden', () => {
  const s = readFileSync(new URL('../src/world/landmarks/tomang-cideng.js', import.meta.url), 'utf8'), m = s.match(/const C = (\[\[.*?\]\]), Y = ([\d.]+)/);
  for (const [x, z] of JSON.parse(m[1])) assert.ok(Math.hypot(x + 707.5, z + 1786.5) > 9.5);
  assert.ok(+m[2] < 0.65); assert.match(s, /ybj\.castShadow = false/); assert.doesNotMatch(s, /LMK\.put\(matYelDKI, box\(fYbj/);
});
