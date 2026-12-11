import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as SP from '../src/world/landmarks/merdeka-selatan-plan.js';

const feats = JSON.parse(gunzipSync(fs.readFileSync(new URL('../public/data/jakpus.json.gz', import.meta.url))));
const LM = new URL('../src/world/landmarks/', import.meta.url);
const civic = fs.readFileSync(new URL('merdeka-selatan-civic.js', LM), 'utf8');
const pts = r => { const o = []; for (let i = 0; i < r.length; i += 2) o.push([r[i] / 2, r[i + 1] / 2]); return o; };
const near = l => l.some(([x, z]) => x > 40 && x < 440 && z > -360 && z < -100);
const roads = feats.filter(f => f.k === 'r').map(f => ({ id: f.id, w: f.w, l: pts(f.p) })).filter(r => near(r.l));
const blds = feats.filter(f => f.k === 'b' && f.t !== 'roof').map(f => ({ id: f.id, l: pts(f.r[0]) })).filter(b => near(b.l));
const seg = (x, z, [ax, az], [bx, bz]) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - t * dx, z - az - t * dz); };
const roadGap = (x, z) => Math.min(...roads.flatMap(r => r.l.slice(1).map((b, i) => seg(x, z, r.l[i], b) - r.w / 2)));
const inside = (W, x, z) => { let c = false; for (let i = 0, j = W.length - 1; i < W.length; j = i++) { const [xi, zi] = W[i], [xj, zj] = W[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
const owner = (x, z) => blds.find(b => inside(b.l, x, z))?.id;

test('Merdeka Selatan: each building has exactly one builder on a real OSM footprint', () => {
  const ids = [...civic.matchAll(/addDet\('(w\d+)'/g)].map(m => m[1]);
  ids.push(...civic.match(/for \(const id of \[(.*?)\]\) addDet\(id/)[1].match(/w\d+/g));
  assert.ok(ids.length >= 20);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) assert.ok(feats.some(f => f.k === 'b' && f.id === id), id);
  for (const f of fs.readdirSync(LM)) if (/^(monas|kebon|thamrin|stage1).*\.js$/.test(f)) {
    const s = fs.readFileSync(new URL(f, LM), 'utf8');
    for (const id of ids) assert.doesNotMatch(s, new RegExp(`(addDet|buildColonialHeritage|buildCivicModern)\\('${id}'|\\['${id}', *\\d`), `${id} also built in ${f}`);
  }
  assert.doesNotMatch(civic, /Math\.random|\bpatch\(/);
});

test('Merdeka Selatan: embassy massing matches the OSM building parts that the loader drops', () => {
  for (const [k, id] of [['base', 'w1193274377'], ['mid', 'w1193274378'], ['pent', 'w1193274379']]) {
    assert.deepEqual(pts(feats.find(f => f.id === id).r[0]), SP.EMB_PARTS[k]);
    assert.ok(!civic.includes(`addDet('${id}'`), `${id} never reaches addDet`);
  }
});

test('Merdeka Selatan: lots, parked cars, fences and court clear carriageways and buildings', () => {
  const lots = { balai: SP.BALAI_LOT, staff: SP.STAFF_LOT, wapres: SP.PAVED.find(p => p.k === 'kendaraan') };
  for (const [k, { x, z }] of Object.entries(lots)) for (let u = x[0]; u <= x[1]; u += 0.5) for (let w = z[0]; w <= z[1]; w += 0.5) {
    assert.ok(roadGap(u, w) > 0.2, `${k} on a road at ${u},${w}`); assert.equal(owner(u, w), undefined, `${k} in a building at ${u},${w}`);
  }
  for (const [x, z] of SP.EMB_CARS) for (const d of [-2.3, 0, 2.3]) { assert.ok(roadGap(x, z + d) > 0.3, `car on road ${x},${z}`); assert.equal(owner(x, z + d), undefined); }
  for (const [a, b] of SP.STREET_FENCE.runs) for (let x = a; x <= b; x += 0.5) assert.ok(roadGap(x, SP.STREET_FENCE.z) > 0.3, `fence on a road at ${x}`);
  for (const { x, z, r } of SP.FOUNTAINS) for (let k = 0; k < 16; k++) assert.ok(roadGap(x + Math.cos(k * Math.PI / 8) * r, z + Math.sin(k * Math.PI / 8) * r) > 0.4, 'fountain on a road');
  for (const [x, z] of [...SP.COURT, ...SP.GATEHOUSES]) { assert.ok(roadGap(x, z) > 2, `${x},${z}`); assert.equal(owner(x, z), undefined); }
});

test('Merdeka Selatan: trees stay off buildings and roads, ground layers stay 2 cm apart', () => {
  assert.ok(SP.TREES.length > 60);
  for (const [x, z] of SP.TREES) { assert.equal(owner(x, z), undefined, `tree in a building ${x},${z}`); assert.ok(roadGap(x, z) > 0.8, `tree on a road ${x},${z}`); }
  const y = [0.15, SP.COURT_Y, SP.BASE_Y, SP.SLAB_Y, SP.LAWN_Y];
  for (let i = 1; i < y.length; i++) assert.ok(y[i] - y[i - 1] >= 0.0199, String(y));
});
