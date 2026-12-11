import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { CONCOURSE, GATES, JUANDA_HALTE_ID, LENGTH, W, Y, at, concourseClear, gates, hwAt } from '../src/world/landmarks/juanda-halte-plan.js';

const raw = JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL('../public/data/jakpus.json.gz', import.meta.url))));
const Q = raw[0].q;
const P = a => { const o = []; for (let i = 0; i < a.length; i += 2) o.push([a[i] * Q, a[i + 1] * Q]); return o; };
const segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
const lineD = (x, z, l) => l.reduce((m, p, j) => j ? Math.min(m, segD(x, z, l[j - 1], p)) : m, Infinity);

test('nine gates a side, all on the platform edge and spread over the straight run', () => {
  const G = gates();
  assert.equal(G.length, GATES * 2);
  for (const side of [-1, 1]) {
    const s = G.filter(g => g.side === side).map(g => g.s);
    for (let i = 1; i < s.length; i++) assert.ok(s[i] - s[i - 1] > 4, 'gates too tight for a bus door');
    assert.ok(s[s.length - 1] < LENGTH - hwAt(LENGTH), 'a gate sits on the rounded nose');
  }
});

test('the platform stays inside the median: no busway lane runs under it', () => {
  const lanes = raw.filter(v => v.k === 'r' && v.c === 'busway' && v.p && !v.y).map(v => ({ w: v.w || 3.6, l: P(v.p) }));
  for (let s = 0; s <= LENGTH; s += 1) for (const v of [-1, 1]) {
    const p = at(s), h = hwAt(s), x = p.x + p.nx * v * h, z = p.z + p.nz * v * h;
    for (const b of lanes) assert.ok(lineD(x, z, b.l) > b.w / 2, `platform edge ${x.toFixed(1)},${z.toFixed(1)} sits in a busway lane`);
  }
});

test('the upper concourse clears the rail deck and meets both OSM skybridge ends', () => {
  assert.ok(concourseClear());
  assert.ok(Y.cRoof < 9 - 0.5 || concourseClear(), 'concourse roof would hit the 9 m rail');
  for (const id of ['w1233571415', 'w1233571418']) {
    const l = P(raw.find(v => v.id === id).p), ends = [l[0], l[l.length - 1]];
    const hit = ends.some(([x, z]) => { for (let s = CONCOURSE.s0; s <= CONCOURSE.s1; s += 0.5) { const p = at(s); if (Math.hypot(x - p.x, z - p.z) < W / 2 + 1.5) return true; } return false; });
    assert.ok(hit, `${id} does not land on the concourse`);
  }
  assert.ok(raw.some(v => v.id === JUANDA_HALTE_ID));
});
