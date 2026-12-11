import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as PP from '../src/world/landmarks/prasasti-plan.js';

const feats = JSON.parse(gunzipSync(fs.readFileSync(new URL('../public/data/jakpus.json.gz', import.meta.url))));
const src = f => fs.readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
const pts = r => { const o = []; for (let i = 0; i < r.length; i += 2) o.push([r[i] / 2, r[i + 1] / 2]); return o; };
const near = l => l.length && l[0][0] > -1300 && l[0][0] < -600 && l[0][1] > -1700 && l[0][1] < -900;
const roads = feats.filter(f => f.k === 'r').map(f => ({ id: f.id, w: f.w, l: pts(f.p) })).filter(r => near(r.l));
const blds = feats.filter(f => f.k === 'b').map(f => ({ id: f.id, l: pts(f.r[0]) })).filter(b => near(b.l));
const seg = (x, z, [ax, az], [bx, bz]) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - t * dx, z - az - t * dz); };
const roadGap = (x, z) => Math.min(...roads.flatMap(r => r.l.slice(1).map((b, i) => seg(x, z, r.l[i], b) - r.w / 2)));
const rect = (q, eu = 0, ev = 0) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => PP.world(a * (q.hu + eu), b * (q.hv + ev), q.o));
const walk = R => R.flatMap((a, i) => { const b = R[(i + 1) % R.length], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])); return Array.from({ length: n }, (_, k) => [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); });

test('Prasasti: museum ring matches OSM and every curated id exists once with its own builder', () => {
  assert.deepEqual(pts(feats.find(f => f.id === 'w199031142').r[0]), PP.MUSEUM_RING);
  const b = src('world/landmarks/prasasti-district.js'), ids = [...b.matchAll(/^ {2}(w\d+): \{ n:/gm)].map(m => m[1]);
  assert.equal(ids.length, 12);
  for (const id of ids) {
    assert.ok(feats.some(f => f.id === id), id);
    assert.ok(b.includes(`addDet('${id}'`), id);
    assert.doesNotMatch(src('world/landmarks/tomang-cideng.js'), new RegExp(`addDet\\('${id}'`), `${id} has a second builder`);
    assert.doesNotMatch(src('world/buildings/osm-buildings.js'), new RegExp(`^  ${id}:`, 'm'), `${id} curation overridden`);
  }
  assert.match(src('world/landmarks/stage1-central.js'), /initPrasastiDistrict\(ctx\)/);
  assert.match(src('world/buildings/osm-buildings.js'), /\.\.\.PRASASTI_CURATION/);
  assert.doesNotMatch(b, /Math\.random|\bpatch\(/);
});

test('Prasasti: fence, batik court, car parks and pool stay off carriageways and buildings', () => {
  const R = { fence: PP.POLY, court: rect({ o: PP.BATIK.o, hu: PP.BATIK.apronU, hv: PP.BATIK.apronV }), lot0: rect(PP.LOTS[0]), lot1: rect(PP.LOTS[1]), strip: rect(PP.NORTH_STRIP), pool: rect(PP.POOL, PP.POOL.deck, PP.POOL.deck) };
  for (const [k, ring] of Object.entries(R)) {
    for (const [x, z] of walk(ring)) assert.ok(roadGap(x, z) > 0.4, `${k} on a road at ${x.toFixed(1)},${z.toFixed(1)}`);
    for (const b of blds) if (b.id !== 'w199031142') for (const [x, z] of walk(b.l)) assert.ok(!PP.insideBy(ring, x, z, 0), `${k} overlaps ${b.id}`);
  }
});

test('Prasasti: grounds are densely filled, graves and trees keep clear of paths, museum and each other', () => {
  assert.ok(PP.GRAVES.length > 300 && PP.TREES.length > 60 && PP.PATHS.length >= 7);
  const H = PP.MUSEUM_RING;
  for (const [x, z] of PP.GRAVES) {
    assert.ok(PP.insideBy(PP.POLY, x, z, 3.9)); assert.ok(!PP.insideBy(H, x, z, 0) && !PP.insideBy(PP.PLAZA, x, z, 0));
    const [u, v] = PP.local(x, z);
    for (const [d, c, w, a, b] of PP.PATHS) { const [t, s] = d === 'u' ? [u, v] : [v, u]; assert.ok(t < a || t > b || Math.abs(s - c) > w / 2 + 1, 'grave on path'); }
    for (const t of PP.TREES) assert.ok(Math.hypot(t[0] - x, t[1] - z) >= 1.9);
  }
  for (const [x, z] of PP.TREES) assert.ok(PP.insideBy(PP.POLY, x, z, 0) && roadGap(x, z) > 1.5);
});

test('Prasasti: ground layers stay at least 2 cm apart', () => {
  const ys = Object.values(PP.Y).sort((a, b) => a - b);
  for (let i = 1; i < ys.length; i++) assert.ok(ys[i] - ys[i - 1] >= 0.0199, String(ys));
  for (const y of [PP.BED_Y, PP.LOT_Y]) assert.ok(y - PP.PAVE_Y >= 0.029, 'parking and beds must clear the compound paving');
  const b = src('world/landmarks/prasasti-district.js');
  assert.equal([...b.matchAll(/-0\.15, l\.hu \* 2, 0\.15 \+ PP\.LOT_Y/g)].length, 2);
  assert.ok(PP.BED_Y - PP.PAVE_Y >= 0.02 && PP.PAVE_Y > 0.15 && PP.BED_Y < 0.222);
});
