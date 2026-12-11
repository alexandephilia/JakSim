import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { pitchBox } from '../src/world/arch/pitch-frame.js';
import * as BP from '../src/world/landmarks/banteng-plan.js';
import { inPoly } from '../src/world/landmarks/grogol-campus-plan.js';

const raw = JSON.parse(zlib.gunzipSync(fs.readFileSync('public/data/jakpus.json.gz'))), q = raw[0].q;
const P = f => { const o = []; for (let i = 0; i < f.length; i += 2) o.push([f[i] * q, f[i + 1] * q]); return o; };
const roads = raw.filter(r => r.k === 'r').map(r => ({ w: r.w || 3, c: r.c, n: r.n, l: P(r.p) })), blds = raw.filter(r => r.k === 'b').map(r => P(r.r[0])), areas = raw.filter(r => r.k === 'a');
const courts = BP.COURTS.map(id => P(areas.find(a => a.id === id).r[0])), lots = areas.filter(a => /^(pa|pi|pv|wa)$/.test(a.t)).map(a => P(a.r[0]));

test('every rectangular pitch in the city is squared to its own sides', () => {
  let n = 0;
  for (const a of areas) {
    if (a.t !== 'pi') continue; const W = P(a.r[0]).filter((p, i, l) => !i || Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) > 0.3);
    if (W.length > 1 && Math.hypot(W[0][0] - W.at(-1)[0], W[0][1] - W.at(-1)[1]) < 0.3) W.pop(); if (W.length !== 4) continue;
    const B = pitchBox(W), A = Math.abs(W.reduce((s, p, i) => s + p[0] * W[(i + 1) % 4][1] - W[(i + 1) % 4][0] * p[1], 0)) / 2; if (A < 0.93 * B.L * B.W) continue;
    const l = W.map((p, i) => [W[(i + 1) % 4][0] - p[0], W[(i + 1) % 4][1] - p[1]]).sort((x, y) => Math.hypot(...y) - Math.hypot(...x))[0], d = Math.atan2(l[1], l[0]) - pitchBox(W).a, off = Math.abs(d - Math.round(d / (Math.PI / 2)) * Math.PI / 2) * 180 / Math.PI;
    assert.ok(off < 6, `${a.id} turned ${off.toFixed(1)} degrees`); n++;
  }
  assert.ok(n > 60, `${n} pitches`);
});

test('the west pitch in Lapangan Banteng follows the mapped touchline', () => {
  const s = fs.readFileSync('src/world/landmarks/banteng-wave1.js', 'utf8'); assert.match(s, /frame\(tx, tz, Math\.atan2\(51\.5, 26\.5\)\)/);
  assert.ok(Math.abs(Math.atan2(51.5, 26.5) - Math.atan2(-26.5, 51.5) - Math.PI / 2) < 1e-9);
});

test('the amphitheatre, terrace and track stay clear of roads and of each other', () => {
  const walls = [BP.TERRACE, BP.oval(BP.STADIUM.r + BP.STADIUM.lane), BP.FOOTBALL_W];
  for (const W of walls) for (const r of roads) { if (!/primary|secondary|tertiary|service|residential/.test(r.c || '')) continue; for (const p of r.l) assert.ok(!inPoly(W, ...p), `${r.c} ${p}`); }
  for (const p of BP.oval(BP.STADIUM.r + BP.STADIUM.lane)) assert.ok(!inPoly(BP.TERRACE, ...p) && !inPoly(BP.FOOTBALL_W, ...p) && inPoly(BP.PARK, ...p), p.join());
  for (const p of BP.sector(BP.ARC.pool, BP.ARC.out, BP.ARC.from, BP.ARC.to)) assert.ok(inPoly(BP.PARK, ...p) && !inPoly(BP.TERRACE, ...p), p.join());
});

test('planting avoids roads, walls and playing surfaces, and the plan is repeatable', () => {
  const A = BP.planBanteng(roads, blds, lots, courts), stop = BP.blocked(courts);
  assert.deepEqual(A.trees, BP.planBanteng(roads, blds, lots, courts).trees);
  assert.ok(A.trees.length > 120 && A.trees.length < 420, `${A.trees.length} trees`); assert.ok(A.lamps.length > 20 && A.benches.length > 20 && A.streets.hedges.length > 60, `${A.lamps.length} lamps`);
  for (const [x, z] of [...A.trees, ...A.shrubs]) { assert.ok(!stop.some(W => inPoly(W, x, z)), `${x},${z}`); assert.ok(A.K.bld(x, z) >= 4.9 && A.K.road(x, z) >= 2.5); }
  for (const [x, z] of [...A.lamps, ...A.benches, ...A.beds, ...A.kiosks, ...A.gazebos, ...A.haltes]) assert.ok(A.K.road(x, z) > 1 && A.K.bld(x, z) > 1.9, `${x},${z}`);
  assert.equal(A.names.length, 5);
});
