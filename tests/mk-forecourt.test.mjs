import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as MP from '../src/world/landmarks/mk-site-plan.js';
import { effectiveCrownRadius, computeTreeInstanceScale, resolveTreeSpeciesIndex } from '../src/world/vegetation/tree-clearance.js';

const data = JSON.parse(gunzipSync(fs.readFileSync(new URL('../public/data/jakpus.json.gz', import.meta.url))));
const feats = data.features || data.f || data;
const pairs = a => { const o = []; for (let i = 0; i < a.length; i += 2) o.push([a[i] * 0.5, a[i + 1] * 0.5]); return o; };
const feat = id => { const f = feats.find(f => f.id === id); assert.ok(f, id); return f; };
const read = f => fs.readFileSync(new URL(`../src/world/landmarks/${f}`, import.meta.url), 'utf8');
const inside = (W, x, z) => { let c = false; for (let i = 0, j = W.length - 1; i < W.length; j = i++) { const [xi, zi] = W[i], [xj, zj] = W[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
const segDist = ([px, pz], [ax, az], [bx, bz]) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(px - ax - t * dx, pz - az - t * dz); };
const DRIVES = ['w974304928', 'w1108804111', 'w1040109435', 'w1108804113', 'w1040109434', 'w1108804114', 'w1485778815', 'w774931338', 'w1040471295'].map(id => { const f = feat(id); return { pts: pairs(f.p), hw: f.w / 2 }; });
const driveGap = p => Math.min(...DRIVES.flatMap(d => d.pts.slice(1).map((q, i) => segDist(p, d.pts[i], q) - d.hw)));
const corners = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

test('MK plan: footprints match OSM', () => {
  assert.deepEqual(MP.MK_RING, pairs(feat('w497570492').r[0]));
  assert.deepEqual(MP.MK2_RING, pairs(feat('w496843542').r[0]));
});

test('MK plan: dome sits right behind the portico, tower at the rear, and none of them overlap', () => {
  const { x, z, drumR } = MP.DOME, T = MP.TOWER;
  for (let k = 0; k < 8; k++) assert.ok(inside(MP.MK_RING, x + Math.cos(k * Math.PI / 4) * (drumR + 1), z + Math.sin(k * Math.PI / 4) * (drumR + 1)), 'drum off the podium');
  for (const [cx, cz] of corners(T.x0, T.x1, T.z0, T.z1)) assert.ok(inside(MP.MK_RING, cx, cz), `tower corner ${cx},${cz} off the podium`);
  assert.ok(x > -585 && T.x1 < MP.ATRIUM.x0 && MP.ATRIUM.x1 < x - drumR - 1);
  MP.TOWER_TIERS.forEach((t, i, a) => { if (i) assert.ok(t[0] > a[i - 1][0] && t[1] > a[i - 1][2]); });
  assert.equal(MP.PORTICO.cols, 9);
  assert.ok((MP.PORTICO.cols - 1) * MP.PORTICO.colStep + 1.7 <= MP.PORTICO.w);
});

test('MK plan: ground slabs never overlap each other and stay 2 cm off every ribbon height', () => {
  MP.SLABS.forEach(([n, , x0, x1, z0, z1, top], i) => {
    for (const t of [0.15, 0.222, 0.246, 0.302]) assert.ok(Math.abs(top - t) >= 0.0199, `${n} fights ${t}`);
    for (const [m, , a0, a1, b0, b1] of MP.SLABS.slice(i + 1)) assert.ok(Math.min(x1, a1) <= Math.max(x0, a0) || Math.min(z1, b1) <= Math.max(z0, b0), `${n} overlaps ${m}`);
    assert.ok(x1 <= MP.ROAD_EDGE_X - 1.5, `${n} reaches the carriageway`);
  });
  for (const [x0, x1, z0, z1] of MP.LAWNS) {
    assert.ok(x0 > MP.STAIR_X1, 'lawn under the portico stair');
    for (const [x, z] of corners(x0, x1, z0, z1)) assert.ok(MP.SLABS.some(s => s[1] === 'granite' && x >= s[2] && x <= s[3] && z >= s[4] && z <= s[5]), 'lawn off the plaza');
  }
});

test('MK plan: walls, booth, canopies, poles, cars and the rear wall stay off every drive', () => {
  const pts = [];
  for (const [z0, z1] of MP.WALLS) for (const p of corners(...MP.WALL_X, z0, z1)) pts.push(['wall', p, 0]);
  const b = MP.BOOTH;
  for (const p of corners(b.x - b.lx / 2, b.x + b.lx / 2, b.z - b.lz / 2, b.z + b.lz / 2)) pts.push(['booth', p, 0.4]);
  for (const c of MP.CANOPIES) for (const x of [c.x0 + 0.2, c.x1 - 0.2]) for (const s of [-1, 1]) pts.push(['canopy', [x, c.z + s * 2.55], 0.4]);
  for (const z of MP.POLES) pts.push(['pole', [MP.POLE_X, z], 0.5]);
  for (const z of MP.FLAGS2) pts.push(['flag', [-543, z], 0.5]);
  for (const [x, z] of MP.CARS2) for (const p of corners(x - 2.3, x + 2.3, z - 0.95, z + 0.95)) pts.push(['car', p, 0.2]);
  pts.push(['rear wall', [MP.REAR.wallX, MP.REAR.z - MP.REAR.len / 2], 0.5], ['rear wall', [MP.REAR.wallX, MP.REAR.z + MP.REAR.len / 2], 0.5]);
  for (const [n, p, m] of pts) assert.ok(driveGap(p) >= m, `${n} ${p}: ${driveGap(p).toFixed(2)} m from a drive`);
  const inWall = z => MP.WALLS.some(([a, c]) => z > a && z < c);
  assert.ok(inWall(MP.NAME_WALL.z - MP.NAME_WALL.len / 2) && inWall(MP.NAME_WALL.z + MP.NAME_WALL.len / 2));
  for (const z of MP.POLES) assert.ok(inWall(z), `pole ${z} blocks the opening`);
});

test('MK plan: curated crowns never overhang the carriageway at any age', () => {
  for (const [x, , sp, sc] of MP.TREES) for (const m of [false, true]) for (let a = 0; a <= 1.0001; a += 0.1) {
    assert.ok(effectiveCrownRadius(resolveTreeSpeciesIndex(sp), computeTreeInstanceScale(0, a, sc, m)) <= MP.ROAD_EDGE_X - x, `${sp} at ${x}`);
  }
});

test('MK2 plan: roof court, skirt and pavilion stay on the podium roof; Garuda and LED stay on the front', () => {
  const S = MP.COURT_SKIRT, C = MP.COURT, P = MP.COURT_PAVILION, f = MP.MK2.front;
  for (const [x, z] of corners(S.x0, S.x1, S.z0, S.z1)) assert.ok(inside(MP.MK2_RING, x, z), `skirt corner ${x},${z} off the roof`);
  assert.ok(C.x0 > S.x0 && C.x1 < S.x1 && C.z0 > S.z0 && C.z1 < S.z1 && P.x0 > C.x0 && P.x1 < C.x1 && P.z0 > C.z0 && P.z1 < C.z1);
  for (const b of [MP.GARUDA, MP.LED]) assert.ok(b.z - b.w / 2 > f.z0 && b.z + b.w / 2 < f.z1);
  assert.ok(Math.abs(MP.GARUDA.z - MP.LED.z) >= (MP.GARUDA.w + MP.LED.w) / 2, 'Garuda panel and LED overlap');
});

test('MK builders: wired once each, deterministic, old shells gone', () => {
  const ring = read('monas-south-ring.js'), corr = read('monas-merdeka-corridors.js'), b = read('mk-complex.js');
  assert.match(ring, /addDet\('w497570492'[\s\S]{0,160}buildMkMain\(ctx[\s\S]{0,120}buildMkSite\(ctx/);
  assert.match(corr, /addDet\('w496843542'[^\n]*buildMk2Podium/);
  assert.match(corr, /addDet\('w121716538'[^\n]*buildMk2Tower/);
  assert.doesNotMatch(corr, /KEMENDES PDTT/);
  assert.doesNotMatch(ring, /E3b\) MK FORECOURT/);
  for (const k of ['SLABS', 'LAWNS', 'WALLS', 'TREES', 'SITE_RECTS', 'DOME', 'TOWER_TIERS', 'GARUDA', 'LED', 'COURT_SKIRT', 'TOWER2', 'REAR']) assert.ok(b.includes(`MP.${k}`), `${k} unused`);
  assert.doesNotMatch(b, /Math\.random|CanvasTexture/);
});
