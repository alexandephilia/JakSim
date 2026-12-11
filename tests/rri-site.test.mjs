import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as RP from '../src/world/landmarks/rri-site-plan.js';
import { effectiveCrownRadius, computeTreeInstanceScale, resolveTreeSpeciesIndex } from '../src/world/vegetation/tree-clearance.js';

const data = JSON.parse(gunzipSync(fs.readFileSync(new URL('../public/data/jakpus.json.gz', import.meta.url))));
const feats = data.features || data.f || data;
const ring = id => { const f = feats.find(f => f.id === id); assert.ok(f, `${id} missing`); const r = f.r[0], out = []; for (let i = 0; i < r.length; i += 2) out.push([r[i] * 0.5, r[i + 1] * 0.5]); return out; };
const path = id => { const f = feats.find(f => f.id === id); assert.ok(f, `${id} missing`); const p = f.p, out = []; for (let i = 0; i < p.length; i += 2) out.push([p[i] * 0.5, p[i + 1] * 0.5]); return { pts: out, w: f.w }; };

const read = f => fs.readFileSync(new URL(`../src/world/landmarks/${f}`, import.meta.url), 'utf8');
const corridors = read('monas-merdeka-corridors.js'), builder = read('rri-complex.js');
const detBlock = id => { const i = corridors.indexOf(`addDet('${id}'`); assert.ok(i > 0); return corridors.slice(i, corridors.indexOf('addDet(', i + 20)); };

const segDist = ([px, pz], [ax, az], [bx, bz]) => {
  const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(px - ax - t * dx, pz - az - t * dz);
};
const polyDist = (p, poly) => { let d = Infinity; for (let i = 0; i + 1 < poly.length; i++) d = Math.min(d, segDist(p, poly[i], poly[i + 1])); return d; };
const inside = (W, x, z) => { let c = false; for (let i = 0, j = W.length - 1; i < W.length; j = i++) { const [xi, zi] = W[i], [xj, zj] = W[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
const MK_DRIVE = path('w1108804111').pts;
const driveGap = p => Math.min(polyDist(p, RP.AISLE), polyDist(p, RP.STUB), polyDist(p, MK_DRIVE)) - RP.DRIVE_HW;

test('RRI plan: anchors match OSM', () => {
  assert.deepEqual(RP.WING_RING, ring('w122152287'));
  const a = path('w594484406');
  for (const q of RP.AISLE) assert.ok(a.pts.some(p => p[0] === q[0] && p[1] === q[1]));
  assert.equal(a.w / 2, RP.DRIVE_HW);
  assert.deepEqual(path('w594484407').pts, [RP.STUB[1], RP.STUB[2]]);
  assert.deepEqual(path('w1485778814').pts, [RP.STUB[0], RP.STUB[1]]);
  assert.equal(path('w756109920').w / 2, RP.ROAD_HW);
  const [x, z] = RP.toWorld(...RP.toLocal(-540, -1170));
  assert.ok(Math.hypot(x + 540, z + 1170) < 1e-9);
  assert.ok(Math.hypot(RP.toWorld(RP.FACE_L, 0)[0] + 558.5, RP.toWorld(RP.FACE_L, 0)[1] + 1201) < 1e-9);
});

test('RRI plan: stalls keep the aisle and the entrance clear', () => {
  assert.ok(RP.BAY_U.length >= 8, `only ${RP.BAY_U.length} stalls`);
  const dv = RP.BAY.v1 - RP.BAY.v0, q = Math.SQRT1_2;
  for (const u of RP.BAY_U) {
    const cu = u + dv / 2, cv = (RP.BAY.v0 + RP.BAY.v1) / 2;
    for (const [l, w] of [[2.2, 0.9], [2.2, -0.9], [-2.2, 0.9], [-2.2, -0.9]]) {
      const lu = cu + (l - w) * q, lv = cv + (l + w) * q, p = RP.toWorld(lu, lv);
      assert.ok(driveGap(p) >= -0.02, `stall ${u}: car ${driveGap(p).toFixed(2)} m into the aisle`);
      assert.ok(lv > 0.9, `stall ${u}: car on the walkway`);
      assert.ok(lu < RP.ENTRANCE.u0 || lu > RP.ENTRANCE.u1 || lv < 0, `stall ${u} blocks the entrance`);
    }
  }
});

test('RRI plan: overlapping ground tops stay at least 2 cm apart, also from road and land bands', () => {
  const S = RP.SLABS;
  const slabs = S.map(([n, , u, v, lu, lv, top]) => ({ n, top, r: [u - lu / 2, u + lu / 2, v - lv / 2, v + lv / 2] }));
  for (let i = 0; i < slabs.length; i++) {
    const a = slabs[i];
    for (const t of [0.15, 0.222, 0.246, RP.ROAD_Y]) assert.ok(Math.abs(a.top - t) >= 0.0199, `${a.n} top ${a.top} fights ${t}`);
    for (let j = i + 1; j < slabs.length; j++) {
      const b = slabs[j], ov = Math.min(a.r[1], b.r[1]) - Math.max(a.r[0], b.r[0]) > 0 && Math.min(a.r[3], b.r[3]) - Math.max(a.r[2], b.r[2]) > 0;
      if (ov) assert.ok(Math.abs(a.top - b.top) >= 0.0199, `${a.n} and ${b.n} fight`);
    }
  }
});

test('RRI plan: gate, arch, guard post, shelter and wall stay off the drives and the carriageway', () => {
  const G = RP.GUARD_POST, A = RP.ARCH;
  const pts = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) pts.push(['guard', [G.x + sx * G.lx / 2, G.z + sz * G.lz / 2], 0.2]);
  for (const [x, z] of RP.GATE_PIERS) pts.push(['pier', [x, z], 0.45 + 0.2]);
  for (const x of [A.x0 + 0.2, A.x1 - 0.2]) for (const sd of [-1, 1]) pts.push(['arch', [x, A.z + sd * A.half], 0.4]);
  for (const u of [RP.FENCE.u0, RP.FENCE.u1]) pts.push(['fence', RP.toWorld(u, RP.FENCE.v), 0.5]);
  for (const [u, v] of RP.POTS) pts.push(['pot', RP.toWorld(u, v), 1]);
  for (const su of [-1, 1]) for (const sv of [-1, 1]) pts.push(['shelter', RP.toWorld(RP.SHELTER.u + su * (RP.SHELTER.len / 2 + 0.45), RP.SHELTER.v + sv * (RP.SHELTER.depth / 2 + 0.45)), 0]);
  for (const [n, p, m] of pts) {
    assert.ok(driveGap(p) >= m, `${n} ${p.map(q => q.toFixed(1))}: ${driveGap(p).toFixed(2)} m from a drive, needs ${m}`);
    assert.ok(polyDist(p, RP.ROAD_POLY) >= RP.ROAD_HW + 1, `${n} on the carriageway`);
  }
  assert.ok(RP.PLANTER.v1 < RP.FENCE.v - 0.36 && RP.SHELTER.v - RP.SHELTER.depth / 2 - 0.45 > RP.FENCE.v + 0.1);
});

test('RRI plan: trees stand on the planter or the sidewalk and their crowns clear wing, videotron and shelter', () => {
  const W = [...RP.WING_RING, RP.WING_RING[0]];
  for (const [u, v, sp, sc] of RP.TREES) {
    assert.ok((v > RP.PLANTER.v0 + 0.4 && v < RP.PLANTER.v1 - 0.4) || (v > RP.FENCE.v + 1 && v < 29), `${sp} ${u},${v} has no ground`);
    const reach = effectiveCrownRadius(resolveTreeSpeciesIndex(sp), computeTreeInstanceScale(0, 1, sc, true));
    assert.ok(reach > 0 && polyDist(RP.toWorld(u, v), W) >= reach + 0.42);
    assert.ok(Math.abs(u - RP.SHELTER.u) >= RP.SHELTER.len / 2 + 0.9 || v < RP.FENCE.v, `${sp} inside the shelter`);
    assert.ok(Math.hypot(u - RP.VIDEOTRON.u, v - RP.VIDEOTRON.v) >= RP.VIDEOTRON.w / 2 + 1, `${sp} inside the videotron`);
  }
});

test('RRI plan: roof plant stays inside the parapets and does not overlap', () => {
  const circ = (c, r) => Array.from({ length: 8 }, (_, k) => [c.x + Math.cos(k * Math.PI / 4) * r, c.z + Math.sin(k * Math.PI / 4) * r]);
  const rect = b => [[b.x0, b.z0], [b.x1, b.z0], [b.x1, b.z1], [b.x0, b.z1]];
  const check = (W, pts, m) => { for (const [x, z] of pts) assert.ok(inside(W, x, z) && polyDist([x, z], [...W, W[0]]) >= m, `${x},${z} outside the roof margin`); };
  for (const d of RP.ROOF_DISHES) check(RP.WING_RING, circ(d, d.r), 1.0);
  for (const t of RP.ROOF_TANKS) check(RP.WING_RING, circ(t, t.r), 1.0);
  for (const b of [...RP.ROOF_ROOMS, RP.ROOF_TERRA]) check(RP.WING_RING, rect(b), 1.4);
  const N = ring('w122152251');
  for (const d of RP.NORTH_DISHES) check(N, circ(d, d.r), 1.0);
  check(N, rect(RP.NORTH_PV), 1.0);
  const round = [...RP.ROOF_DISHES, ...RP.ROOF_TANKS];
  round.forEach((a, i) => {
    round.slice(i + 1).forEach(b => assert.ok(Math.hypot(a.x - b.x, a.z - b.z) >= a.r + b.r));
    for (const b of [...RP.ROOF_ROOMS, RP.ROOF_TERRA]) assert.ok(Math.hypot(a.x - Math.max(b.x0, Math.min(b.x1, a.x)), a.z - Math.max(b.z0, Math.min(b.z1, a.z))) >= a.r, 'roof plant overlap');
  });
});

test('RRI builders: wired to the plan, old placeholder site removed, deterministic', () => {
  const wing = detBlock('w122152287');
  assert.match(wing, /buildRriWing\(ctx/);
  assert.doesNotMatch(wing, /BoxGeometry\(20\.0, 0\.295, 56\.0\)|frame\(-546\.2, fz|SphereGeometry/);
  assert.match(detBlock('w122152251'), /buildRriNorthRoof\(ctx/);
  for (const k of ['SLABS', 'BAY_U', 'GUARD_POST', 'ROOF_DISHES', 'ROOF_TERRA', 'TREES', 'SITE_RECT', 'VIDEOTRON', 'SHELTER', 'PLAQUE', 'NORTH_PV']) assert.ok(builder.includes(`RP.${k}`), `${k} unused`);
  assert.match(builder, /CUSTOM_NO_TREE_RECTS/);
  assert.match(builder, /CUSTOM_STERILE_RECTS/);
  assert.doesNotMatch(builder, /Math\.random|CanvasTexture/);
});
