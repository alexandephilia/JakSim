import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { solveCorridorLateralDedupe, getCorridorOwnership } from '../src/world/arch/corridor-ownership.js';

function makePL(pts) {
  const normals = () => pts.map((_, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1;
    return [dz / L, -dx / L];
  });
  return { p: pts, normals };
}

test('parallel overlapping carriageways are asymmetrically clamped to a zero-overlap seam and inner edges muted', () => {
  const roadA = {
    r: { id: 'wA', c: 'primary', w: 6.0 },
    pl: makePL([[0, 0], [0, 20], [0, 40], [0, 60]]),
    yb: false, foot: false,
  };
  const roadB = {
    r: { id: 'wB', c: 'primary', w: 6.0 },
    pl: makePL([[4.0, 0], [4.0, 20], [4.0, 40], [4.0, 60]]),
    yb: false, foot: false,
  };
  const { byIndex, stats } = solveCorridorLateralDedupe([roadA, roadB]);
  assert.equal(stats.roadsClamped, 2);
  const dA = byIndex.get(0);
  const dB = byIndex.get(1);
  assert.ok(dA && dA.asym && dB && dB.asym, 'both parallel ways must receive asymmetric clamp');
  // Middle vertices (i=1,2): inner half-widths sum strictly <= 4.0 m, outer half-widths stay at 3.0 m!
  const innerA = Math.min(dA.asym[0][1], dA.asym[1][1]);
  const outerA = Math.max(dA.asym[0][1], dA.asym[1][1]);
  const innerB = Math.min(dB.asym[0][1], dB.asym[1][1]);
  assert.ok(innerA + innerB <= 4.0, `inner seam must not overlap: ${innerA} + ${innerB}`);
  assert.equal(outerA, 3.0, 'outer free side must keep full 3.0 m half-width');
  assert.ok(dA.mutePos !== dA.muteNeg, 'exactly one inner edge must be muted on roadA');
  assert.ok(dB.mutePos !== dB.muteNeg, 'exactly one inner edge must be muted on roadB');
  assert.ok(dA.suppressSwPos !== dA.suppressSwNeg, 'only inner sidewalk side must be suppressed on roadA');
});

test('perpendicular cross-streets are never falsely clamped or muted', () => {
  const ns = { r: { id: 'wNS', c: 'primary', w: 8.0 }, pl: makePL([[0, -30], [0, 0], [0, 30]]), yb: false, foot: false };
  const ew = { r: { id: 'wEW', c: 'primary', w: 8.0 }, pl: makePL([[-30, 0], [0, 0], [30, 0]]), yb: false, foot: false };
  const { byIndex, stats } = solveCorridorLateralDedupe([ns, ew]);
  assert.equal(stats.roadsClamped, 0);
  assert.equal(byIndex.size, 0);
});

test('real jakpus.json.gz city-wide dedupe runs fast and eliminates parallel overlaps including Podomoro/S. Parman', () => {
  const raw = JSON.parse(zlib.gunzipSync(fs.readFileSync('public/data/jakpus.json.gz')).toString('utf8'));
  const Q = raw[0].q;
  const prep = raw.filter(f => f.k === 'r' && !f.bk && !(f.y > 0.6) && f.c !== 'footway' && f.c !== 'path' && f.c !== 'steps' && f.c !== 'cycleway')
    .map(f => {
      const pts = [];
      for (let i = 0; i < f.p.length; i += 2) pts.push([f.p[i] * Q, f.p[i + 1] * Q]);
      const w = /Podomoro Avenue/i.test(f.n || '') && (f.w || 4) < 5.6 ? 5.8 : (f.w || 4);
      return { r: { id: f.id, c: f.c, w, n: f.n }, pl: makePL(pts), yb: false, foot: false };
    });
  const t0 = performance.now();
  const { stats } = solveCorridorLateralDedupe(prep);
  const dt = performance.now() - t0;
  assert.ok(stats.roadsClamped >= 400, `expected city-wide parallel clamps >= 400, got ${stats.roadsClamped}`);
  assert.ok(stats.edgesMuted >= 300, `expected muted inner edges >= 300, got ${stats.edgesMuted}`);
  assert.ok(stats.sidewalksSuppressed >= 800, `expected suppressed inner sidewalks >= 800, got ${stats.sidewalksSuppressed}`);
  assert.ok(dt < 800, `city-wide dedupe took too long: ${dt.toFixed(1)} ms`);

  // Podomoro precinct declarative ownership suppresses procedural service/unclassified sidewalks
  const own = getCorridorOwnership({ c: 'unclassified', n: 'Jalan Podomoro Avenue' }, [-4150, -760], false);
  assert.equal(own.suppressSidewalk, true);
});
