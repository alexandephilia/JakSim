import test from 'node:test';
import assert from 'node:assert/strict';
import { blockFinish, planMassing, sliceRing } from '../src/world/buildings/massing-variants.js';

const area = R => R.reduce((s, p, i) => { const q = R[(i + 1) % R.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
const rectBox = (L, W, a) => { const u = [Math.cos(a), Math.sin(a)], v = [-u[1], u[0]], P = (p, q) => [100 + u[0] * p + v[0] * q, -50 + u[1] * p + v[1] * q]; return { ring: [P(-L / 2, -W / 2), P(L / 2, -W / 2), P(L / 2, W / 2), P(-L / 2, W / 2)], o: { cx: 100, cz: -50, u, v, u0: -L / 2, u1: L / 2, v0: -W / 2, v1: W / 2 }, A: L * W }; };
const rnd = s => q => { const v = Math.sin((s * 17.3 + q * 5.9) * 91.7) * 43758.5453; return v - Math.floor(v); };
const CASES = [['kampung', 9, 7, 4.5, 3], ['rumah', 14, 10, 7.5, 3.3], ['rumah', 34, 14, 8, 3.3], ['institusi', 34, 18, 9, 3.6], ['institusi', 44, 30, 8, 3.6], ['kantor', 46, 24, 30, 3.8], ['apartemen', 50, 22, 48, 3.2]];

test('every planned storey stays inside the footprint, never above the mapped height, and tops out at it', () => {
  const seen = new Set();
  for (const [typ, L, W, h, fl] of CASES) for (const elite of [false, true]) for (let s = 1; s < 200; s++) {
    const b = rectBox(L, W, s * 0.13), m = planMassing({ ...b, h, fl, typ, zone: 'mixed', elite, rnd: rnd(s) }); if (!m) continue;
    seen.add(m.kind); assert.ok(m.base <= h + 1e-9);
    for (const p of m.parts) { assert.ok(p.y1 > m.base && p.y1 <= h + 1e-9, m.kind); assert.ok(area(p.ring) > 0, 'winding'); }
    if (m.parts.length) { assert.ok(Math.abs(m.parts[0].y1 - h) < 1e-9, m.kind); const used = [...m.parts.map(p => p.ring), ...m.terraces].reduce((a, r) => a + area(r), 0); assert.ok(Math.abs(used - b.A) < b.A * 0.01, `${m.kind} covers the footprint exactly once`); }
    assert.deepEqual(m, planMassing({ ...b, h, fl, typ, zone: 'mixed', elite, rnd: rnd(s) }), 'deterministic');
  }
  for (const k of ['dak', 'pelana', 'deret', 'vila', 'sayap', 'undak', 'kembar', 'kotak', 'petak', 'gudang', 'teras', 'undak-menara', 'menara-kembar', 'inti']) assert.ok(seen.has(k), k);
});

test('civic blocks keep their own roof and irregular footprints are left alone', () => {
  const b = rectBox(34, 18, 0);
  for (let s = 1; s < 60; s++) { const m = planMassing({ ...b, h: 9, fl: 3.6, typ: 'institusi', zone: 'civic', elite: false, rnd: rnd(s) }); assert.ok(!m || m.kind === 'teras'); assert.equal(planMassing({ ...b, A: b.A * 0.6, h: 9, fl: 3.6, typ: 'institusi', zone: 'mixed', elite: false, rnd: rnd(s) }), null); }
  assert.ok(Math.abs(area(sliceRing(b.ring, [100, -50], [1, 0], -17, 0)) - b.A / 2) < 1e-6);
});

test('anonymous offices get several wall finishes and houses never do', () => {
  const seen = new Set(); for (let i = 0; i < 100; i++) seen.add(blockFinish('kantor', 24, 500, i / 100, (i * 7 % 100) / 100).c);
  assert.ok(seen.size >= 8); assert.equal(blockFinish('rumah', 9, 500, 0.2, 0.2), null); assert.equal(blockFinish('kantor', 120, 900, 0.2, 0.2), null);
});
