import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as THREE from 'three';
import { initMath } from '../src/core/math.js';
import { initRoads } from '../src/world/roads.js';
import { PEJAMBON_RSPAD_KKP_CURATION as PEJAMBON_RSPAD_CURATION } from '../src/world/landmarks/pejambon-rspad-kkp.js';
import { createRoadCorridorIndex } from '../src/world/road-corridor-intel.js';

test('PEJAMBON_RSPAD_CURATION reflects verified Asrama Putri RSPAD / SMK Farmasi Puskesad & Mess Perwira Denma Mabesad', () => {
  assert.equal(PEJAMBON_RSPAD_CURATION.w490035263.n, 'Asrama Putri RSPAD & SMK Farmasi Puskesad');
  assert.equal(PEJAMBON_RSPAD_CURATION.w490035263.h, 26.8);
  assert.equal(PEJAMBON_RSPAD_CURATION.r7319359.n, 'Mess Perwira Denma Mabesad');

  const src = readFileSync(new URL('../src/world/landmarks/pejambon-rspad-kkp.js', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /\[776,\s*-982,\s*0\.08/, 'Z-fighting flat pad [776,-982] must stay removed');
  assert.doesNotMatch(src, /\[770,\s*-948,\s*0\.08/, 'Z-fighting flat pad [770,-948] must stay removed');
  assert.doesNotMatch(src, /frame\(782,\s*-974,\s*0\.05\)/, 'overlapping flat pad [782,-974] must stay removed');
  assert.match(src, /SMK FARMASI PUSKESAD/, 'blue gold SMK Farmasi Puskesad signboard required');
  assert.match(src, /AKADEMI KESEHATAN GIGI/, 'maroon gold Akademi Kesehatan Gigi signboard required');
  assert.match(src, /ASRAM 16/, 'verified gate pillar lettering required');
});

for (const suffix of ['', '-canonical']) {
  test(`w427813408 Koridor 2 busway normalized to 3.6m 1-lane (${suffix || 'legacy'})`, async () => {
    const raw = JSON.parse(gunzipSync(readFileSync(new URL(`../public/compiled/world${suffix}.json.gz`, import.meta.url))));
    const q = raw[0].q;
    const pts2 = a => Array.from({ length: a.length / 2 }, (_, i) => [a[2 * i] * q, a[2 * i + 1] * q]);
    const local = raw.filter(r => r.k === 'r' && r.id === 'w427813408');
    assert.equal(local.length, 1, 'w427813408 missing');
    const DX = Object.fromEntries(raw.filter(r => ['sigMeta', 'xw', 'xwMeta', 'stop'].includes(r.k)).map(r => [r.k, r]));
    const ctx = {
      Qd: q, pts2, REC: { b: [], l: [], w: [], a: [], r: local }, DX,
      SX0: 400, SX1: 1300, SZ0: -1200, SZ1: -800,
      loaderSet() {}, tick0() {}, scene: new THREE.Scene(), CFG: {}, state: {}, PICK: [],
      patch: m => m, groundMat: k => k, WORLD_ANCHORS: { crosswalks: [] },
    };
    initMath(ctx);
    const win = globalThis.window;
    globalThis.window = {};
    const end = Symbol('zebra-flush');
    const captured = [];
    ctx.addFeat = (k, r) => r.id ?? '';
    ctx.Buckets = class { add() {} flush(k) { if (k === 10) throw end; return []; } };
    ctx.GB = class { add() {} put() {} slopedWall() {} box() {} cyl() {} beam() {} };
    ctx.groundAttrs = g => { g.setAttribute('aRoad', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)); return g; };
    ctx.ribbon = (pl, w, y, road, rd2, id) => {
      const r = local.find(it => it.id === id);
      if (r) captured.push({ r, pl, y0: y });
      return new THREE.BufferGeometry();
    };
    try {
      await assert.rejects(initRoads(ctx), err => err === end);
    } finally {
      globalThis.window = win;
    }
    const bw = captured.find(d => d.r.id === 'w427813408');
    assert.ok(bw, 'w427813408 was not emitted');
    assert.deepEqual([bw.r.w, bw.r.ln], [3.6, 1], 'w427813408 must render at 3.6m 1-lane');
  });
}

test('w490035263 footprint geometry stays clear of adjacent service roads', () => {
  const raw = JSON.parse(gunzipSync(readFileSync(new URL('../public/compiled/world-canonical.json.gz', import.meta.url))));
  const q = raw[0].q;
  const pts2 = a => Array.from({ length: a.length / 2 }, (_, i) => [a[2 * i] * q, a[2 * i + 1] * q]);
  const roads = raw.filter(x => x.k === 'r' && !x.y && !x.underpass && x.p).map(r => ({ ...r, pts: pts2(r.p) }));
  const roadIdx = createRoadCorridorIndex(roads);
  const ux = 864 - 805.5, uz = -973 - (-926);
  const ang = Math.atan2(uz, ux);
  const cx = 830, cz = -970;
  const u = [Math.cos(ang), Math.sin(ang)], v = [-u[1], u[0]];
  const P = (du, dv) => [cx + u[0] * du + v[0] * dv, cz + u[1] * du + v[1] * dv];
  // Check front fence line & SW basketball court remain clear of public roads
  for (const dv of [-18, -10.5, -3.5, 4]) {
    const [fx, fz] = P(29.8, dv);
    const clr = roadIdx.minGroundEdgeClearance(fx, fz, { maxDist: 10, driveOnly: true });
    assert.ok(clr >= 0.0, `Fence pillar dv=${dv} overlaps road at (${fx.toFixed(1)}, ${fz.toFixed(1)}), clr=${clr.toFixed(2)}`);
  }
  for (const [cu, cv] of [[-37.5, -7.0], [-28.0, -7.0], [-18.5, -7.0]]) {
    const [bx, bz] = P(cu, cv);
    const clr = roadIdx.minGroundEdgeClearance(bx, bz, { maxDist: 10, driveOnly: true });
    assert.ok(clr >= 0.0, `Court point (${cu},${cv}) overlaps road, clr=${clr.toFixed(2)}`);
  }
});
