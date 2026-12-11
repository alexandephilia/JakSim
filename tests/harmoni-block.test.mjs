import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { HARMONI_CURATION, GROVES, ZONE, TREE_CLEAR, KRUKUT, SURYO_ROW, planHarmoniGreens, planCanalBanks, planCanalRail, planFrontage, FRONTAGE } from '../src/world/landmarks/harmoni-block-plan.js';
import { clearance, inPoly } from '../src/world/landmarks/grogol-campus-plan.js';

const raw = JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL('../public/data/jakpus.json.gz', import.meta.url))));
const Q = raw[0].q, P = a => { const o = []; for (let i = 0; i < a.length; i += 2) o.push([a[i] * Q, a[i + 1] * Q]); return o; };
const roads = raw.filter(v => v.k === 'r').map(v => ({ w: v.w || 3, c: v.c, n: v.n, l: P(v.p) }));
const blds = raw.filter(v => v.k === 'b').map(v => P(v.r[0]));
const K = clearance(roads, blds, ZONE), G = planHarmoniGreens(K);

test('the curated Harmoni blocks exist, are flat-roofed, and no other landmark file claims them', () => {
  const src = fs.readdirSync(new URL('../src/world/landmarks/', import.meta.url)).filter(f => f.endsWith('.js') && f !== 'harmoni-block-plan.js')
    .map(f => fs.readFileSync(new URL('../src/world/landmarks/' + f, import.meta.url), 'utf8')).join('\n');
  for (const [id, c] of Object.entries(HARMONI_CURATION)) {
    assert.ok(raw.some(v => v.k === 'b' && v.id === id), `${id} not in the map`);
    assert.equal(c.st, 0); assert.equal(!!c.own, id === SURYO_ROW.id, `${id} ownership`);
    assert.ok(!src.includes(`'${id}'`) && !src.includes(`${id}:`), `${id} is curated elsewhere too`);
  }
});

test('every verified grove gets trees, all on open ground off carriageways and walls', () => {
  for (const name of Object.keys(GROVES)) assert.ok(G.trees.some(t => t[3] === name), `${name} got no trees`);
  for (const [x, z, , name] of G.trees) {
    assert.ok(inPoly(GROVES[name][0], x, z) || K.bld(x, z) > 0, `${name} tree strays`);
    assert.ok(K.road(x, z) > TREE_CLEAR.road && K.bld(x, z) > TREE_CLEAR.bld, `${name} tree at ${x},${z} on a road or building`);
  }
  assert.ok(G.trees.length >= 25 && G.shrubs.length >= 15, `${G.trees.length} trees, ${G.shrubs.length} shrubs`);
});

test('Kali Krukut gets shade trees on both banks, none over the water, and the Suryopranoto row faces the street', () => {
  const w = raw.find(v => v.k === 'w' && v.id === KRUKUT.id), line = P(w.p), half = (w.w || 14) / 2;
  const segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
  const T = planCanalBanks(line, w.w || 14, K);
  assert.ok(T.length >= 12, `${T.length} bank trees`);
  for (const [x, z] of T) assert.ok(line.every((p, j) => j === 0 || segD(x, z, line[j - 1], p) > half + 1), `tree ${x},${z} over the water`);
  const b = raw.find(v => v.k === 'b' && v.id === SURYO_ROW.id), ring = P(b.r[0]);
  const road = roads.find(r => r.n === 'Jalan Suryopranoto' && r.l.some(p => Math.hypot(p[0] + 860, p[1] + 1700) < 80));
  const mid = ring.reduce((s, p) => [s[0] + p[0] / ring.length, s[1] + p[1] / ring.length], [0, 0]);
  const near = road.l.reduce((q, p) => Math.hypot(p[0] - mid[0], p[1] - mid[1]) < Math.hypot(q[0] - mid[0], q[1] - mid[1]) ? p : q);
  assert.ok((near[0] - mid[0]) * SURYO_ROW.face[0] + (near[1] - mid[1]) * SURYO_ROW.face[1] > 0, 'shopfronts face away from Jl. Suryopranoto');
  assert.ok(SURYO_ROW.units.every(u => u.roof === 'flat'), 'satellite shows flat roofs only');
});

test('Kali Krukut bank rail stays on open bank: never on a road, inside a building or over the water', () => {
  const w = raw.find(v => v.k === 'w' && v.id === KRUKUT.id), line = P(w.p), half = (w.w || 14) / 2;
  const segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
  const { runs, lamps } = planCanalRail(line, w.w || 14, K);
  const posts = runs.flat();
  assert.ok(posts.length >= 30, `${posts.length} posts`);
  for (const [x, z] of posts) {
    assert.ok(K.road(x, z) >= 0.4 && K.bld(x, z) >= 0.5, `post ${x},${z} on road or wall`);
    assert.ok(line.every((p, j) => j === 0 || segD(x, z, line[j - 1], p) > half), `post ${x},${z} over the water`);
  }
  for (const [x, z] of lamps) assert.ok(K.road(x, z) > 0.6 && K.bld(x, z) > 1, `lamp ${x},${z}`);
});

test('Suryopranoto frontage (Image #17): parking, shade trees and sidewalk fill the strip without touching any carriageway', () => {
  const R = id => { const v = raw.find(x => x.id === id); return { w: v.w || 3, l: P(v.p) }; };
  const mains = FRONTAGE.mains.map(R);
  const others = raw.filter(v => v.k === 'r' && v.id !== FRONTAGE.service && !FRONTAGE.mains.includes(v.id)).map(v => ({ w: v.w || 3, l: P(v.p) })).filter(r => r.l.some(p => Math.hypot(p[0] + 845, p[1] + 1695) < 120));
  const ring = P(raw.find(v => v.id === SURYO_ROW.id).r[0]);
  const o = planFrontage(R(FRONTAGE.service).l, mains, others, ring);
  assert.ok(o.verge.length >= 80 && o.stalls.length >= 25 && o.trees.length >= 10 && o.apron.length >= 60, JSON.stringify({ v: o.verge.length, s: o.stalls.length, t: o.trees.length, a: o.apron.length }));
  const all = [...mains, ...others, R(FRONTAGE.service)];
  const segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
  const onRoad = (x, z, pad) => all.some(r => r.l.some((p, j) => j > 0 && segD(x, z, r.l[j - 1], p) < r.w / 2 + pad));
  for (const [x, z] of o.stalls) assert.ok(!onRoad(x, z, 0), `stall ${x},${z} on a road`);
  for (const [x, z] of o.trees) assert.ok(!onRoad(x, z, 2), `tree ${x},${z} too close to a road`);
  for (const [x, z] of o.motos) assert.ok(!onRoad(x, z, 0.3) && !inPoly(ring, x, z), `moto ${x},${z}`);
});
