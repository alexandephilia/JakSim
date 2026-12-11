import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as JB from '../src/world/landmarks/jatibaru-plan.js';
import { inPoly } from '../src/world/landmarks/grogol-campus-plan.js';

const raw = JSON.parse(gunzipSync(readFileSync(new URL('../public/data/jakpus.json.gz', import.meta.url)))), q = raw[0].q;
const P = f => { const o = []; for (let i = 0; i < f.length; i += 2) o.push([f[i] * q, f[i + 1] * q]); return o; };
const roads = raw.filter(r => r.k === 'r').map(r => ({ w: r.w || 3, c: r.c, n: r.n, l: P(r.p) })), blds = raw.filter(r => r.k === 'b').map(r => P(r.r[0])), lots = raw.filter(r => r.k === 'a' && /^(pa|pi|pv)$/.test(r.t)).map(r => P(r.r[0]));
const plan = JB.planJatibaru(roads, blds, lots);

test('the two open lots hold no mapped building or through road', () => {
  for (const [name, ring] of [['YARD', JB.YARD], ['CLEARED', JB.CLEARED]]) {
    for (const w of blds) for (const p of w) assert.ok(!inPoly(ring, ...p), `${name} building corner ${p}`);
    for (const r of roads) if (r.c !== 'service') for (const p of r.l) assert.ok(!inPoly(ring, ...p), `${name} road point ${p} ${r.n || r.c}`);
  }
});
test('trees and alley furniture stay off carriageways and out of buildings', () => {
  assert.ok(plan.grove.length > 60, `${plan.grove.length} grove trees`); assert.ok(plan.alley.length > 80, `${plan.alley.length} alley props`);
  for (const [x, z] of plan.grove) assert.ok(plan.K.road(x, z) > 1.9 && plan.K.bld(x, z) > 2.7);
  for (const [x, z] of plan.alley) assert.ok(plan.K.road(x, z) > 0.2 && plan.K.bld(x, z) > 0.5);
});
test('every curated building exists on the map', () => { for (const id of Object.keys(JB.JATIBARU_CURATION)) assert.ok(raw.some(r => r.id === id), id); });
test('every lazy west landmark task is listed by the world streamer, or it never runs', () => {
  const read = f => readFileSync(new URL(f, import.meta.url), 'utf8'), west = [...read('../src/world/landmarks/stage1-west.js').matchAll(/\['(\w+)', \(\) =>/g)].map(m => m[1]), streamer = read('../src/core/world-streamer.js');
  assert.ok(west.length > 10); assert.deepEqual(west.filter(t => !streamer.includes(`'${t}'`)), []);
});
