import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as BC from '../src/world/landmarks/bumn-court-plan.js';

const src = fs.readFileSync(new URL('../src/world/landmarks/monas-south-ring.js', import.meta.url), 'utf8');
const treeSrc = fs.readFileSync(new URL('../src/world/vegetation/trees-wind-bakes.js', import.meta.url), 'utf8');
const data = JSON.parse(gunzipSync(fs.readFileSync(new URL('../public/data/jakpus.json.gz', import.meta.url))));
const feats = data.features || data.f || data;
const way = id => { const f = feats.find(f => f.id === id); const a = f.p || f.r[0], o = []; for (let i = 0; i < a.length; i += 2) o.push([a[i] / 2, a[i + 1] / 2]); return o; };
const inPoly = ([x, y], P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
const segDist = ([x, y], [ax, ay], [bx, by]) => { const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - ax - t * dx, y - ay - t * dy); };
const polyInset = (p, P) => { if (!inPoly(p, P)) return -1; let m = Infinity; for (let i = 0, j = P.length - 1; i < P.length; j = i++) m = Math.min(m, segDist(p, P[j], P[i])); return m; };
const inRect = ([u, v], cu, cv, w, d) => Math.abs(u - cu) < w / 2 && Math.abs(v - cv) < d / 2;

const nearWays = feats
  .filter(f => f.k === 'r' && f.p)
  .map(f => { const l = []; for (let i = 0; i < f.p.length; i += 2) l.push([f.p[i] / 2, f.p[i + 1] / 2]); return { id: f.id, w: f.w || 3, l }; })
  .filter(r => r.l.some(([x, z]) => x > -290 && x < -170 && z > -340 && z < -220));
const nearBlds = feats
  .filter(f => f.k === 'b' && f.r?.[0])
  .map(f => { const l = []; for (let i = 0; i < f.r[0].length; i += 2) l.push([f.r[0][i] / 2, f.r[0][i + 1] / 2]); return { id: f.id, l }; })
  .filter(b => b.l.some(([x, z]) => x > -310 && x < -175 && z > -340 && z < -195));
const roadEdgeDist = ([x, z]) => {
  let best = Infinity, id = '';
  for (const r of nearWays) for (let i = 0; i + 1 < r.l.length; i++) {
    const d = segDist([x, z], r.l[i], r.l[i + 1]) - r.w * 0.5;
    if (d < best) { best = d; id = r.id; }
  }
  return [best, id];
};

test('BUMN court: no two overlapping ground surfaces share a height, and none reaches the OSM ribbons', () => {
  for (let u = -29.9; u < 30; u += 0.37) for (let v = -44.9; v < 33; v += 0.37) {
    const tops = BC.SLABS.filter(([, , su, sv, w, d]) => inRect([u, v], su, sv, w, d)).map(s => [s[0], s[6]]);
    for (const [m, r, t] of BC.DISCS) if (Math.hypot(u, v) < r * 0.99) tops.push([m + r, t]);
    if (BC.LAWNS.some(l => inPoly([u, v], l))) tops.push(['lawn', BC.LAWN.curbTop]);
    for (const [id, nu, nv, nw, nd, cTop] of BC.NORTH_BEDS) if (inRect([u, v], nu, nv, nw, nd)) tops.push([id, cTop]);
    const T = BC.TERRACE; if (inRect([u, v], 0, T.v, T.w, T.d)) tops.push(['terrace', T.top]);
    for (const [sv, d, t] of BC.STEPS) if (Math.abs(u) < 6.3 && Math.abs(v - sv) < d / 2) tops.push(['step', t]);
    tops.sort((a, b) => b[1] - a[1]);
    if (tops.length > 1) assert.ok(tops[0][1] - tops[1][1] >= BC.MIN_GAP - 1e-9, `${tops[0]} vs ${tops[1]} at ${u.toFixed(1)},${v.toFixed(1)}`);
  }
  for (const [id, , , , , , top] of BC.SLABS) assert.ok(top >= BC.LAND_Y + BC.MIN_GAP && top <= BC.FOOTWAY_Y - BC.MIN_GAP, id);
});

test('BUMN court: lawns and north beds leave every OSM footway and loop drive open', () => {
  for (const id of ['w1244102873', 'w1244102874', 'w1244102875', 'w1244102876', 'w1244102877', 'w1244102878', 'w557162794', 'w762120148']) {
    const p = way(id);
    for (let i = 0; i + 1 < p.length; i++) for (let k = 0; k <= 20; k++) {
      const q = [0, 1].map(a => p[i][a] + (p[i + 1][a] - p[i][a]) * k / 20);
      const uv = BC.toLocal(q);
      assert.ok(!BC.LAWNS.some(l => inPoly(uv, l)), `${id} buried in lawn at ${q}`);
      assert.ok(!BC.NORTH_BEDS.some(([, nu, nv, nw, nd]) => inRect(uv, nu, nv, nw, nd)), `${id} buried in north bed at ${q}`);
    }
  }
  assert.deepEqual(way('w1244102876'), BC.OSM_DIAG_E);
  assert.deepEqual(way('w1244102877'), BC.OSM_DIAG_W);
});

test('BUMN court: lawn trees & circular rings stand deep inside lawns with bilateral symmetry', () => {
  for (const group of [BC.DIAG_TREES, BC.LAWN_TREES]) {
    assert.equal(group.length, 2);
    const [a, b] = group.map(([x, z]) => BC.toLocal([x, z]));
    assert.ok(Math.abs(a[0] + b[0]) < 0.08 && Math.abs(a[1] - b[1]) < 0.08, `asymmetric pair ${a} vs ${b}`);
    for (const [x, z] of group) {
      const uv = BC.toLocal([x, z]);
      const inset = Math.max(...BC.LAWNS.map(l => polyInset(uv, l)));
      assert.ok(inset >= 3.5, `lawn tree too close to edge (${inset.toFixed(2)} m) at ${x},${z}`);
      for (const [ru, rv, rOut] of BC.LAWN_RINGS) {
        assert.ok(Math.hypot(uv[0] - ru, uv[1] - rv) >= rOut + 2.5, `lawn tree collides with circular ring at ${x},${z}`);
      }
    }
  }
  for (const [ru, rv, rOut] of BC.LAWN_RINGS) {
    const inset = Math.max(...BC.LAWNS.map(l => polyInset([ru, rv], l)));
    assert.ok(inset >= rOut + 1.2, `circular ring too close to lawn edge (${inset.toFixed(2)} m) at ${ru},${rv}`);
  }
});

test('BUMN court: all curated trees, planters & benches clear roads, footways, buildings, booths & each other', () => {
  const obstacles = [
    ['posSatpamE', -197.6, -310.5, 4.0],
    ['posSatpamW', -241.8, -310.3, 4.0],
    ['danareksaBooth', -262.5, -310.5, 3.5],
    ['ovAnnex', -256.0, -280.0, 5.5],
  ];
  assert.equal(BC.ALL_BUMN_TREES.length, 18);
  for (let i = 0; i < BC.ALL_BUMN_TREES.length; i++) {
    const [x, z] = BC.ALL_BUMN_TREES[i];
    const [rd, rid] = roadEdgeDist([x, z]);
    assert.ok(rd >= 1.5, `tree ${i} (${x},${z}) too close to ${rid}: ${rd.toFixed(2)} m`);
    for (const b of nearBlds) assert.ok(!inPoly([x, z], b.l), `tree ${i} inside building ${b.id}`);
    for (const [name, ox, oz, minD] of obstacles) {
      assert.ok(Math.hypot(x - ox, z - oz) >= minD, `tree ${i} (${x},${z}) too close to ${name}`);
    }
    const [u, v] = BC.toLocal([x, z]);
    assert.ok(Math.hypot(u, v) >= 14.5, `tree ${i} inside fountain plaza (${u.toFixed(1)},${v.toFixed(1)})`);
    assert.ok(!inRect([u, v], 0, BC.TERRACE.v, BC.TERRACE.w + 1.5, BC.TERRACE.d + 1.5), `tree ${i} on flagpole terrace`);
    for (let j = i + 1; j < BC.ALL_BUMN_TREES.length; j++) {
      const d = Math.hypot(x - BC.ALL_BUMN_TREES[j][0], z - BC.ALL_BUMN_TREES[j][1]);
      assert.ok(d >= 3.3, `trees ${i} & ${j} overlap (${d.toFixed(2)} m)`);
    }
  }
  for (const [x, z] of BC.NORTH_GROVE_TREES) {
    const uv = BC.toLocal([x, z]);
    assert.ok(BC.NORTH_BEDS.some(([, nu, nv, nw, nd]) => inRect(uv, nu, nv, nw - 1.6, nd - 1.6)), `north grove tree outside bed at ${x},${z}`);
  }
  for (const pl of BC.EAST_COURT_PLANTERS) {
    const c = Math.cos(pl.yaw), s = Math.sin(pl.yaw);
    for (const du of [-pl.w / 2, 0, pl.w / 2]) for (const dv of [-pl.d / 2, 0, pl.d / 2]) {
      const px = pl.x + du * c - dv * s, pz = pl.z + du * s + dv * c;
      const [rd, rid] = roadEdgeDist([px, pz]);
      assert.ok(rd >= 2.0, `planter ${pl.id} corner clips ${rid} (${rd.toFixed(2)} m)`);
      assert.ok(Math.hypot(px + 256.0, pz + 280.0) >= 5.0, `planter ${pl.id} overlaps ov_c3732a88ef`);
    }
  }
  for (const bn of BC.EAST_COURT_BENCHES) {
    const [rd, rid] = roadEdgeDist([bn.x, bn.z]);
    assert.ok(rd >= 3.0, `bench overlaps ${rid} (${rd.toFixed(2)} m)`);
  }
});

test('BUMN court: builder uses formal plan, keeps water visible, and purges legacy random/overlapping emitters', () => {
  for (const k of [
    'BC.SLABS', 'BC.LAWNS', 'BC.DISCS', 'BC.STEPS', 'BC.TERRACE', 'BC.DIAG_TREES',
    'BC.LAWN_TREES', 'BC.NORTH_BEDS', 'BC.NORTH_GROVE_TREES', 'BC.LAWN_RINGS',
    'BC.FRONT_PALMS', 'BC.EAST_COURT_PLANTERS', 'BC.EAST_COURT_TREES',
  ]) assert.ok(src.includes(k), k);
  assert.doesNotMatch(src, /LMK\.put\(matBlackGran, cyl\(bCx, bCz, 0\.60, 0\.14, 5\.20/, 'solid granite disc buried the fountain water');
  assert.doesNotMatch(src, /sx \+ 2\.8, 0\.42, sz - 2\.4/, 'legacy random BUMN lawn shrub scatter still present');
  assert.doesNotMatch(src, /emitFramedPlanter\(fEastCourt,\s*9\.5,\s*14\.0/, 'legacy laneWest-slicing planter still present');
  assert.doesNotMatch(src, /\[-228,\s*-310,\s*'palem'/, 'legacy fence-clipping BUMN frontage palms still present');
  assert.match(src, /if \(x >= -256 && x <= -188\) continue;/, 'boulevard loop must skip BUMN ceremonial frontage');
  assert.match(treeSrc, /x > -265 && x < -186 && z > -326 && z < -232/, 'Stage-0 BUMN exclusion must guard full plaza + east court');
});
