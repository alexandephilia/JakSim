import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import {
  SAHID_IDS, SAHID_RINGS, SLAB, EXT, YWING, BALLROOM, SOUTH_BLOCK, COURT, SAHID_ROADS, CANOPY, FRONTAGE,
  SAHID_TREES, SAHID_NO_TREE_RECTS, FORECOURT, slabBasis, inPoly, signedDist, distToPolyline, rectCorners, canopyColumns,
} from '../src/world/landmarks/grand-sahid-plan.js';

const raw = JSON.parse(gunzipSync(readFileSync(new URL('../public/data/jakpus.json.gz', import.meta.url))));
const q = raw[0].q;
const pairs = a => Array.from({ length: a.length / 2 }, (_, i) => [a[2 * i] * q, a[2 * i + 1] * q]);
const REC = new Map(raw.filter(r => (r.k === 'b' || r.k === 'p') && r.r?.[0]).map(r => [r.id, pairs(r.r[0])]));
const ROADS = new Map(raw.filter(r => r.k === 'r').map(r => [r.id, { w: r.w, pts: pairs(r.p) }]));
const podium = REC.get(SAHID_IDS.podium);
const { P } = slabBasis();
const slabRect = [P(-SLAB.L / 2, -SLAB.W / 2), P(SLAB.L / 2, -SLAB.W / 2), P(SLAB.L / 2, SLAB.W / 2), P(-SLAB.L / 2, SLAB.W / 2)];
const yWalls = YWING.roof; /* walls are inset from this, so clearing the roof outline clears the walls */
const others = [...REC.entries()].filter(([id, rg]) => !Object.values(SAHID_IDS).includes(id) && rg.some(v => Math.abs(v[0] + 840) < 200 && Math.abs(v[1] - 3010) < 200));

test('part rings and road centrelines match the extract', () => {
  for (const [k, id] of [['slab', SAHID_IDS.slab], ['ext', SAHID_IDS.ext], ['ballroom', SAHID_IDS.ballroom]]) {
    const x = REC.get(id), r = SAHID_RINGS[k];
    assert.equal(x.length, r.length, id);
    x.forEach((p, i) => assert.ok(Math.hypot(p[0] - r[i][0], p[1] - r[i][1]) < 0.3, `${id}[${i}]`));
  }
  for (const [id, r] of Object.entries(SAHID_ROADS)) {
    const x = ROADS.get(id);
    assert.ok(x, id);
    assert.equal(x.w, r.w, id);
    x.pts.forEach((p, i) => assert.ok(Math.hypot(p[0] - r.pts[i][0], p[1] - r.pts[i][1]) < 0.3, `${id}[${i}]`));
  }
});

test('slab rectangle reproduces the Original Wing quad', () => {
  for (const v of SAHID_RINGS.slab) {
    const d = Math.min(...slabRect.map(c => Math.hypot(c[0] - v[0], c[1] - v[1])), Math.abs(signedDist(v, slabRect)));
    assert.ok(d < 0.6, `vertex ${v} off the rectangle by ${d.toFixed(2)}`);
  }
});

test('Y block, ballroom hip and south block stand on the podium outline', () => {
  const wallRing = YWING.roof;
  let outside = 0;
  for (const p of wallRing) if (signedDist(p, podium) > 3.2) outside++;
  assert.equal(outside, 0, 'Y roof vertex more than 3.2 m (eave plus lean) outside the outline');
  assert.ok(!yWalls.some(p => inPoly(p, slabRect)), 'Y roof overlaps the slab');
  const { x0, x1, z0, z1 } = BALLROOM.hipRect;
  for (const p of [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]) assert.ok(signedDist(p, SAHID_RINGS.ballroom) < 0.3, `hip corner ${p}`);
  const S = SOUTH_BLOCK;
  for (const [a, b] of [[S.u0, S.v0], [S.u1, S.v0], [S.u1, S.v1], [S.u0, S.v1]]) {
    const p = P(a, b);
    assert.ok(signedDist(p, podium) < -0.5, `south block corner ${p}`);
    assert.ok(!inPoly(p, SAHID_RINGS.ext), `south block corner ${p} in the extension wing`);
  }
  assert.ok(S.v0 > SLAB.W / 2 + 2, 'south block clear of the slab face');
});

test('helipad deck sits inside the extension wing roof, on the SAT grid reading', () => {
  const H = EXT.helipad;
  /* SAT grid read of the circled H: (-868.8, 3008); the deck may shift only to stay inside the wing */
  assert.ok(Math.hypot(H.cx + 868.8, H.cz - 3008) < 3.0, 'pad centre drifted from the satellite reading');
  for (const p of rectCorners(H.cx, H.cz, SLAB.ang, H.size, H.size)) {
    assert.ok(signedDist(p, SAHID_RINGS.ext) < -0.6, `pad corner ${p}`);
    assert.ok(!inPoly(p, slabRect), `pad corner ${p} on the slab`);
  }
});

test('courtyard lies outside every building and its contents stay on it', () => {
  for (const p of COURT.poly) {
    assert.ok(signedDist(p, podium) > -0.6, `court vertex ${p} inside the podium outline`);
  }
  const C = COURT.pool, pa = SLAB.ang + Math.PI / 2;
  for (const p of rectCorners(C.cx, C.cz, pa, C.L + 2.4, C.W + 2.4)) {
    assert.ok(signedDist(p, COURT.poly) < -0.8, `pool apron corner ${p}`);
  }
  const k = COURT.kidsPool;
  assert.ok(signedDist([k.cx, k.cz], COURT.poly) < -(k.r + 1.2), 'kids pool');
  for (const p of rectCorners(C.cx, C.cz, pa, C.L + 2.4, C.W + 2.4)) assert.ok(Math.hypot(p[0] - k.cx, p[1] - k.cz) > k.r + 0.8, 'pools apart');
  for (const g of COURT.gazebos) {
    for (const p of rectCorners(g.cx, g.cz, SLAB.ang, g.w + 2.2, g.d + 2.2)) assert.ok(signedDist(p, COURT.poly) < -0.3, `gazebo eave ${p}`);
    for (const p of rectCorners(C.cx, C.cz, pa, C.L + 2.4, C.W + 2.4)) assert.ok(!inPoly(p, rectCorners(g.cx, g.cz, SLAB.ang, g.w + 2.2, g.d + 2.2)), 'gazebo off the pool apron');
  }
});

test('trees: ground trunks clear buildings and roads, terrace trees stand on the terrace', () => {
  const allB = [podium, ...others.map(o => o[1])];
  for (const [x, z, sp, , yBase] of SAHID_TREES) {
    if (yBase > 1.0) {
      assert.ok(signedDist([x, z], COURT.poly) < -1.2, `terrace ${sp} at ${x},${z}`);
      const pa = SLAB.ang + Math.PI / 2, C = COURT.pool;
      assert.ok(!inPoly([x, z], rectCorners(C.cx, C.cz, pa, C.L + 2.4, C.W + 2.4)), `${sp} in pool apron`);
      for (const g of COURT.gazebos) assert.ok(!inPoly([x, z], rectCorners(g.cx, g.cz, SLAB.ang, g.w + 2.2, g.d + 2.2)), `${sp} under gazebo`);
      continue;
    }
    const sd = Math.min(...allB.map(rg => signedDist([x, z], rg)));
    assert.ok(sd >= 5.0, `${sp} trunk ${sd.toFixed(2)} m from a building`);
    for (const r of ROADS.values()) {
      if (!r.pts.some(v => Math.abs(v[0] - x) < 150 && Math.abs(v[1] - z) < 150)) continue;
      assert.ok(distToPolyline([x, z], r.pts) - (r.w || 3) / 2 > 1.2, `${sp} at ${x},${z} on a carriageway`);
    }
  }
  for (const [x0, x1, z0, z1] of SAHID_NO_TREE_RECTS) assert.ok(x0 < x1 && z0 < z1);
});

test('drop-off canopy: columns off the drive and outside the podium, roof meets the podium face', () => {
  const drive = SAHID_ROADS.w805519342;
  for (const { p, side } of canopyColumns()) {
    assert.ok(distToPolyline(p, drive.pts) > drive.w / 2 + 0.6, `column ${p} on the drive`);
    assert.ok(signedDist(p, podium) > 0.3, `column ${p} inside the podium`);
    if (side > 0) assert.ok(signedDist(p, podium) < 1.6, `inner column ${p} too far from the podium face`);
  }
  assert.ok(CANOPY.h > 4.6, 'clear height for coaches');
});

test('frontage planter and sign sit between the sidewalk and the drive', () => {
  const foot = ROADS.get('w1263553323'), drive = SAHID_ROADS.w805519342;
  assert.ok(foot, 'sidewalk footway present');
  const F = FRONTAGE;
  for (const p of [F.planter.a, F.planter.b, [F.sign.cx, F.sign.cz]]) {
    assert.ok(distToPolyline(p, foot.pts) > foot.w / 2 + F.planter.w / 2 + 0.1, `${p} on the sidewalk`);
    assert.ok(distToPolyline(p, drive.pts) > drive.w / 2 + 0.5, `${p} on the drive`);
    assert.ok(signedDist(p, podium) > 1.0, `${p} inside the podium`);
  }
});

test('forecourt lies outside the podium, short of the hotel drive, and holds the canopy', () => {
  const F = FORECOURT, L = Math.hypot(F.b[0] - F.a[0], F.b[1] - F.a[1]), t = [(F.b[0] - F.a[0]) / L, (F.b[1] - F.a[1]) / L];
  let n = [t[1], -t[0]];
  const mid = [(F.a[0] + F.b[0]) / 2, (F.a[1] + F.b[1]) / 2];
  if (inPoly([mid[0] + n[0], mid[1] + n[1]], podium)) n = [-n[0], -n[1]];
  const drive = SAHID_ROADS.w805519342;
  for (const s of [0.1, 0.5, 0.9]) for (const d of [0.6, F.depth]) {
    const p = [F.a[0] + t[0] * L * s + n[0] * d, F.a[1] + t[1] * L * s + n[1] * d];
    assert.ok(signedDist(p, podium) > 0.3, `forecourt point ${p} in the podium`);
    assert.ok(distToPolyline(p, drive.pts) > drive.w / 2 - 0.05, `forecourt point ${p} on the drive`);
  }
  const quad = [F.a, F.b, [F.b[0] + n[0] * F.depth, F.b[1] + n[1] * F.depth], [F.a[0] + n[0] * F.depth, F.a[1] + n[1] * F.depth]];
  for (const { p } of canopyColumns()) assert.ok(inPoly(p, quad), `canopy column ${p} off the forecourt`);
  /* SAT: the cars stand along the face between the Y block's east arm and the slab end */
  const c = [CANOPY.cx, CANOPY.cz];
  assert.ok(c[1] > 2997 && c[1] < 3030.5, 'canopy beside the SAT forecourt');
});
