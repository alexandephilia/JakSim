import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as H from '../src/world/landmarks/pecenongan-halte-plan.js';
import { inPoly } from '../src/world/landmarks/grogol-campus-plan.js';

const raw = JSON.parse(gunzipSync(readFileSync(new URL('../public/data/jakpus.json.gz', import.meta.url)))), q = raw[0].q;
const P = f => { const o = []; for (let i = 0; i < f.length; i += 2) o.push([f[i] * q, f[i + 1] * q]); return o; };
const ring = P(raw.find(r => r.id === H.PECENONGAN_HALTE_ID).r[0]), canal = P(raw.find(r => r.id === 'w28706633').r[0]);
const lanes = raw.filter(r => r.k === 'r' && r.c === 'busway').map(r => P(r.p));
const dist = ([x, z]) => Math.min(...lanes.flatMap(l => l.slice(1).map((b, i) => { const a = l[i], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); })));

test('both platforms sit inside the mapped outline and beside, not in, their bus lane', () => {
  for (const p of [H.NORTH, H.SOUTH]) for (let u = -p.L / 2; u <= p.L / 2; u += 0.5) { const e = p.P(u, p.bus < 0 ? p.v[0] : p.v[1]); const d = dist(e); assert.ok(d > 1.85 && d < 3.2, `${e} is ${d.toFixed(2)} m from the lane`); }
  for (const p of [H.NORTH, H.SOUTH]) assert.ok(inPoly(ring, ...p.P(0, (p.v[0] + p.v[1]) / 2)));
});
test('the passage crosses the canal and joins both platforms', () => {
  assert.ok(inPoly(canal, H.PASS.x, H.PASS.z));
  for (const [p, u] of [[H.NORTH, -H.PASS.L / 2], [H.SOUTH, H.PASS.L / 2]]) { const [x, z] = H.PASS.P(u, 0), dv = -(x - p.x) * Math.sin(p.a) + (z - p.z) * Math.cos(p.a), edge = p.bus < 0 ? p.v[1] : p.v[0]; assert.ok(Math.abs(dv - edge) < 0.35, `${dv} vs ${edge}`); assert.ok(Math.abs(p.gap[0]) + p.gap[1] < p.L / 2); }
});
test('every door opens from the walkable floor towards a lane', () => { for (const d of H.doors()) { const floor = H.FLOORS.filter(f => inPoly(f.ring, d.ix, d.iz)); assert.equal(floor.length, 1); assert.equal(floor[0].p, d.p); assert.ok(dist([d.x + d.outX, d.z + d.outZ]) < dist([d.x, d.z])); } });
