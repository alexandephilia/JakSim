import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { DEALERS, FENCE, KESEHATAN, SURYO_HARMONI_BOX, frontEdge, planBuswayFences, planFloristRow, spineDist } from '../src/world/landmarks/suryopranoto-plan.js';

const raw = JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL('../public/data/jakpus.json.gz', import.meta.url))));
const Q = raw[0].q;
const P = a => { const o = []; for (let i = 0; i < a.length; i += 2) o.push([a[i] * Q, a[i + 1] * Q]); return o; };
const roads = raw.filter(v => v.k === 'r' && v.p && !v.y).map(v => ({ id: v.id, c: v.c, w: v.w || 3, l: P(v.p) }));
const DX = Object.fromEntries(raw.filter(v => v.d).map(v => [v.k, v]));
const xw = DX.xw.d.map(P), sig = P(DX.sig.d), stops = DX.stop.d.map(s => [s[0] * Q, s[1] * Q]);
const haltes = raw.filter(v => v.k === 'b' && v.t === 'transportation').map(v => P(v.r[0])).filter(r => r.some(([x, z]) => spineDist(x, z) < 30));
const runs = planBuswayFences({ roads, xw, sig, stops, haltes });
const pts = runs.flatMap(r => r.pts);

test('a through street cuts the fence even with distant endpoints, as does a wide parallel lane', () => {
  const bus = { id: 'bus', c: 'busway', w: 6, l: [[-1800, -1400], [-1700, -1417]] };
  const fence = (...others) => planBuswayFences({ roads: [bus, ...others] }).flatMap(r => r.pts);
  const baseline = fence();
  assert.ok(baseline.some(([x]) => Math.abs(x + 1750) < 5));
  const cut = fence({ c: 'service', w: 4, l: [[-1750, -3000], [-1750, 1000]] });
  assert.ok(cut.length && cut.every(([x]) => Math.abs(x + 1750) > 7));
  const wide = fence({ c: 'primary', w: 30, l: [[-1800, -1386], [-1700, -1403]] });
  assert.ok(wide.length > 0 && wide.length < baseline.length);
});
const segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
const near = (x, z, cls) => roads.filter(r => cls(r.c)).some(r => r.l.some((p, j) => j > 0 && segD(x, z, r.l[j - 1], p) < r.w / 2 - 0.2));

test('the Suryopranoto/Balikpapan busway is fenced along most of its 1.1 km, on the median and nowhere else', () => {
  let len = 0;
  for (const r of runs) for (let i = 1; i < r.pts.length; i++) len += Math.hypot(r.pts[i][0] - r.pts[i - 1][0], r.pts[i][1] - r.pts[i - 1][1]);
  assert.ok(len > 1800, `only ${len.toFixed(0)} m of fence`);
  for (const [x, z] of pts) assert.ok(spineDist(x, z) < 16, `fence post at ${x},${z} strays off the corridor`);
});

test('fence posts never stand in a busway lane, the Harmoni junction, a zebra crossing or a signal head', () => {
  for (const [x, z] of pts) {
    assert.ok(!near(x, z, c => c === 'busway'), `post ${x},${z} blocks a busway lane`);
    assert.ok(!(x > SURYO_HARMONI_BOX[0] && x < SURYO_HARMONI_BOX[1] && z > SURYO_HARMONI_BOX[2] && z < SURYO_HARMONI_BOX[3]), 'Harmoni stays open');
    for (const p of sig) assert.ok(Math.hypot(x - p[0], z - p[1]) >= FENCE.gapSig - 1e-6, `post ${x},${z} at a signal`);
    for (const zz of xw) for (let j = 1; j < zz.length; j++) assert.ok(segD(x, z, zz[j - 1], zz[j]) > FENCE.gapXw - FENCE.post, `post ${x},${z} on a zebra`);
  }
});

test('runs are continuous: no bay longer than a post spacing and a half', () => {
  for (const r of runs) for (let i = 1; i < r.pts.length; i++) {
    const d = Math.hypot(r.pts[i][0] - r.pts[i - 1][0], r.pts[i][1] - r.pts[i - 1][1]);
    assert.ok(d <= FENCE.post * 1.6 + 1e-6, `${r.road} bay of ${d.toFixed(2)} m`);
  }
});

test('Jl. Kesehatan florist racks sit on the walk beside the road, never inside a building, and face the carriageway', () => {
  const kes = roads.find(r => r.id === KESEHATAN.road);
  const rings = raw.filter(v => v.k === 'b').map(v => P(v.r[0])).filter(r => r.some(([x, z]) => spineDist(x, z) < 160));
  const st = planFloristRow(kes.l, kes.w, rings);
  assert.ok(st.length >= 20, `only ${st.length} stalls`);
  for (const s of st) {
    const d = kes.l.reduce((m, p, j) => j ? Math.min(m, segD(s.x, s.z, kes.l[j - 1], p)) : m, Infinity);
    assert.ok(d > kes.w / 2 + 0.5 && d < kes.w / 2 + 3, `stall ${s.x},${s.z} is ${d.toFixed(2)} m off the centreline`);
    const toRoad = kes.l.reduce((b, p, j) => { if (!j) return b; const dd = segD(s.x + s.face[0], s.z + s.face[1], kes.l[j - 1], p); return Math.min(b, dd); }, Infinity);
    assert.ok(toRoad < d, `stall ${s.x},${s.z} faces away from the road`);
  }
});

test('dealer showrooms dress the footprint edge that looks onto Balikpapan Raya', () => {
  for (const d of DEALERS) {
    const b = raw.find(v => v.id === d.id);
    assert.ok(b, `${d.id} missing`);
    const e = frontEdge(P(b.r[0]));
    assert.ok(e && e.L > 8, `${d.brand} has no usable frontage`);
    assert.ok(spineDist(e.m[0] + e.n[0] * 5, e.m[1] + e.n[1] * 5) < spineDist(e.m[0], e.m[1]), `${d.brand} showroom faces away from the street`);
  }
});

test('no fence post stands on a car carriageway: where traffic runs right up to the busway the separator is a kerb', () => {
  const CAR = /^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|service|living_street)(_link)?$/;
  for (const [x, z] of pts) assert.ok(!roads.some(r => CAR.test(r.c || '') && r.l.some((p, j) => j > 0 && segD(x, z, r.l[j - 1], p) < r.w / 2 + FENCE.carClear - 1e-6)), `post ${x},${z} stands in traffic`);
});
