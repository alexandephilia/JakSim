import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { clearance } from '../src/world/landmarks/grogol-campus-plan.js';
import * as KP from '../src/world/landmarks/kyai-tapa-plan.js';

const feats = JSON.parse(gunzipSync(fs.readFileSync(new URL('../public/data/jakpus.json.gz', import.meta.url))));
const src = f => fs.readFileSync(new URL(`../src/world/${f}`, import.meta.url), 'utf8');
const pts = r => { const o = []; for (let i = 0; i < r.length; i += 2) o.push([r[i] / 2, r[i + 1] / 2]); return o; };
const K = clearance(feats.filter(f => f.k === 'r').map(f => ({ w: f.w || 3, c: f.c, n: f.n, l: pts(f.p) })), feats.filter(f => f.k === 'b').map(f => pts(f.r[0])));

test('Kyai Tapa: parked cars, walls, beds, carts and trees keep off roads and buildings', () => {
  for (const [x, z, a] of KP.CARS) for (const t of [-2, 0, 2]) { const p = [x + Math.cos(a) * t, z + Math.sin(a) * t]; assert.ok(K.road(...p) > 0.3, `car on road ${p}`); assert.ok(K.bld(...p) > 0.9, `car in building ${p}`); }
  for (const [, a, b] of KP.WALLS) for (let t = 0; t <= 1; t += 0.02) { const p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; assert.ok(K.road(...p) > 0.2, `wall on road ${p}`); assert.ok(K.bld(...p) > 0.5); }
  for (const p of [...KP.CARTS, ...KP.EXTRA, ...KP.SHELTERS]) { assert.ok(K.road(p[0], p[1]) > 0.8, `on road ${p}`); assert.ok(K.bld(p[0], p[1]) > 2, `in building ${p}`); }
  for (const [x, z, a, l] of KP.BEDS) for (const t of [-l / 2, 0, l / 2]) assert.ok(K.road(x + Math.cos(a) * t, z + Math.sin(a) * t) > 0.5, `bed on road ${x},${z}`);
  for (const h of KP.HALLS) for (let v = 0; v <= h.depth; v += 2) for (const s of [-1, 0, 1]) { const p = [h.x + s * h.half, h.z0 - v]; assert.ok(K.road(...p) > 0.3, `hall on road ${p}`); assert.ok(K.bld(...p) > 0, `hall in building ${p}`); }
});

test('Kyai Tapa: refuted station, BNI tower and green gate leaves stay gone', () => {
  assert.doesNotMatch(src('landmarks/spbu-pertamina-sim.js'), /31\.114\.08/);
  assert.doesNotMatch(src('landmarks/roxy-grogol.js'), /addDet\('w1569264(56|83)'/);
  assert.match(src('buildings/osm-buildings.js'), /w156926456: \{ n: 'Plaza Toyota/);
  const gate = src('landmarks/grogol-trisakti-untar.js');
  assert.doesNotMatch(gate, /matUsaCanG, {2}box\(fGateA/); assert.doesNotMatch(gate, /putCoveredWalkway\(\[-4168/);
  assert.doesNotMatch(src('landmarks/kyai-tapa-civic.js'), /Math\.random|[^.\w]patch\(/);
});
