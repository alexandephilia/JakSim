import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { SPATIAL_REGIONS } from '../src/core/world-streamer.js';
import { clearance, inPoly } from '../src/world/landmarks/grogol-campus-plan.js';
import * as RP from '../src/world/landmarks/rasuna-epicentrum-plan.js';
import { planGantry } from '../src/world/streetscape/rppj-gantry.js';

const data = JSON.parse(zlib.gunzipSync(fs.readFileSync('public/data/jakpus.json.gz')));
const pts = q => { const o = []; for (let i = 0; i < q.length; i += 2) o.push([q[i] / 2, q[i + 1] / 2]); return o; };
const roads = data.filter(r => r.k === 'r').map(r => ({ id: r.id, n: r.n, c: r.c, w: r.w || 3, o: r.o, ly: r.ly, l: pts(r.p) }));
const blds = data.filter(r => r.k === 'b').map(r => pts(r.r[0])).filter(l => l.length > 2), lots = data.filter(r => r.k === 'a' && /^(pa|pi|pv|wa)$/.test(r.t)).map(r => pts(r.r[0]));
const P = RP.planRasuna(roads, blds, lots), K = clearance(roads, blds, RP.AREA);

test('Rasuna module runs: registered in the bundle and in a streaming region that covers the site', () => {
  const R = SPATIAL_REGIONS.find(r => r.tasks.includes('rasunaEpicentrum')); assert.ok(R);
  for (const [x, z] of RP.CEMETERY) assert.ok(x >= R.bbox[0] && x <= R.bbox[2] && z >= R.bbox[1] && z <= R.bbox[3]);
  assert.match(fs.readFileSync('src/world/landmarks/stage1-south.js', 'utf8'), /'rasunaEpicentrum'/);
});

test('planting and props stay off carriageways, buildings, courts and the school courts', () => {
  for (const k of ['hedges', 'beds', 'trees', 'parterres']) { assert.ok(P.streets[k].length > 80, k); for (const [x, z] of P.streets[k]) { assert.ok(K.road(x, z) > 0.6 && K.bld(x, z) > 1.2, `${k} ${x},${z}`); assert.ok(!RP.BLOCKED.some(W => inPoly(W, x, z)), `${k} in lot ${x},${z}`); } }
  for (const k of ['stalls', 'motos', 'benches', 'haltes', 'names']) for (const [x, z] of P[k]) assert.ok(K.road(x, z) > 1.5 && K.bld(x, z) > 2.3, `${k} ${x},${z}`);
  assert.equal(P.names.length, 6); for (const y of P.yards) assert.ok(y.r > 6, y.name);
});

test('cemetery: thousands of graves, none on a path or in a building', () => {
  assert.ok(P.cemetery.graves.length > 3000);
  for (const [x, z] of P.cemetery.graves) assert.ok(K.road(x, z) > 2 && K.bld(x, z) > 2 && inPoly(RP.CEMETERY, x, z));
});

test('football field fits the mapped infield', () => {
  const { x, z, yaw, l, w } = RP.FOOTBALL, c = Math.cos(yaw), s = Math.sin(yaw);
  for (const u of [-l / 2, l / 2]) for (const v of [-w / 2, w / 2]) assert.ok(inPoly(RP.PITCH, x + u * c - v * s, z + u * s + v * c), `${u},${v}`);
});

test('SCBD gantries: both posts on the shoulders, span crosses the road, every board reads oncoming traffic', () => {
  for (const [x, z] of [[-2052, 4790], [-1872, 4796], [-2280, 4710], [-1720, 4762], [-2320, 5142], [-2194, 4674], [-1738, 4672]]) {
    const g = planGantry(roads, x, z); assert.ok(g, `${x},${z}`); const way = roads.find(r => r.id === g.way);
    for (const [a, b] of g.posts) for (const r of roads) if (!r.ly) for (let i = 1; i < r.l.length; i++) { const [p, q] = [r.l[i - 1], r.l[i]], dx = q[0] - p[0], dz = q[1] - p[1], t = Math.max(0, Math.min(1, ((a - p[0]) * dx + (b - p[1]) * dz) / (dx * dx + dz * dz || 1))); assert.ok(Math.hypot(a - p[0] - dx * t, b - p[1] - dz * t) > (r === way ? r.w / 2 : r.w / 2 + 0.3), `post in ${r.id}`); }
    assert.ok(g.span > way.w + 2); for (const b of g.boards) { assert.ok(b.lines.every(l => '↑←→'.includes(l.arrow) && l.text.length > 2)); } assert.ok(g.boards.some(b => b.lines.length));
  }
});

test('rebuilt towers: every curated building has a literal builder, exists on the map, and its parts are skipped by the generic loop', () => {
  const code = fs.readFileSync('src/world/landmarks/rasuna-buildings.js', 'utf8'), ids = new Set(data.filter(r => r.k === 'b').map(r => r.id)), parts = new Set(data.filter(r => r.k === 'p').map(r => r.id));
  for (const id of Object.keys(RP.RASUNA_CURATION)) { assert.ok(ids.has(id), id); assert.ok(code.includes(`addDet('${id}'`), id); }
  for (const id of Object.values(RP.PARTS)) assert.ok(parts.has(id), id);
  assert.match(fs.readFileSync('src/world/landmarks/monas-hi-plazas.js', 'utf8'), /RASUNA_PARTS\)/);
});
