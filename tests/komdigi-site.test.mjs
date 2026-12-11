import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as KD from '../src/world/landmarks/komdigi-site-plan.js';
import { effectiveCrownRadius, computeTreeInstanceScale, resolveTreeSpeciesIndex } from '../src/world/vegetation/tree-clearance.js';

const osm = JSON.parse(gunzipSync(fs.readFileSync(new URL('../public/data/jakpus.json.gz', import.meta.url))));
const q = osm[0].q || 0.5;
const byId = id => osm.find(f => f.id === id);
const pts = flat => { const out = []; for (let i = 0; i < flat.length; i += 2) out.push([flat[i] * q, flat[i + 1] * q]); return out; };
const src = fs.readFileSync(new URL('../src/world/landmarks/monas-merdeka-corridors.js', import.meta.url), 'utf8');
const block = src.slice(src.indexOf("addDet('w28717125'"), src.indexOf('/* Komdigi Rear Complex'));

const segDist = ([px, pz], [ax, az], [bx, bz]) => {
  const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz;
  const t = L2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / L2)) : 0;
  return Math.hypot(px - (ax + dx * t), pz - (az + dz * t));
};
const lineDist = (p, line) => { let d = Infinity; for (let i = 0; i < line.length - 1; i++) d = Math.min(d, segDist(p, line[i], line[i + 1])); return d; };
const DRIVES = [KD.DRIVE_LOOP, KD.DRIVE_IN_STUB, KD.DRIVE_OUT_STUB];
const driveDist = p => Math.min(...DRIVES.map(l => lineDist(p, l)));
const rectCorners = (x, z, lx, lz) => [[x - lx / 2, z - lz / 2], [x + lx / 2, z - lz / 2], [x + lx / 2, z + lz / 2], [x - lx / 2, z + lz / 2], [x, z]];

test('Komdigi plan: anchors match the OSM footprint, U-drive, stubs and Medan Merdeka Barat', () => {
  const ring = pts(byId('w28717125').r[0]);
  const xs = ring.map(p => p[0]), zs = ring.map(p => p[1]);
  assert.equal(Math.max(...xs), KD.KOMDIGI_FACE_X);
  assert.equal(KD.faceX(-980.5), -564.5);
  assert.equal(KD.faceX(-911.5), -566.0);
  assert.equal(Math.min(...zs), KD.KOMDIGI_Z0);
  assert.equal(Math.max(...zs), KD.KOMDIGI_Z1);
  assert.deepEqual(pts(byId('w1040131008').p), KD.DRIVE_LOOP);
  assert.deepEqual(pts(byId('w1108804117').p), KD.DRIVE_IN_STUB);
  assert.deepEqual(pts(byId('w1108804116').p), KD.DRIVE_OUT_STUB);
  const road = byId('w764070766');
  assert.deepEqual(pts(road.p).slice(0, 3), KD.ROAD_POLY);
  assert.equal(road.w / 2, KD.ROAD_HW);
  assert.equal(byId('w1040131008').w / 2, KD.DRIVE_HW);
});

test('Komdigi plan: fence sits behind a lawn verge and the verge never runs onto the sidewalk', () => {
  let swBack = Infinity;
  for (let z = KD.KOMDIGI_Z0; z <= KD.GATE_IN.z0; z += 0.5) swBack = Math.min(swBack, KD.roadCenterX(z) - KD.ROAD_HW - KD.SIDEWALK_W);
  assert.ok(KD.SIDEWALK_BACK_X <= swBack + 1e-9 && swBack - KD.SIDEWALK_BACK_X < 0.1, `sidewalk back ${swBack} vs ${KD.SIDEWALK_BACK_X}`);
  assert.ok(KD.VERGE_X1 <= swBack, 'verge overlaps the sidewalk ribbon');
  assert.ok(KD.SIDEWALK_BACK_X - KD.FENCE_X >= 4.5, `verge only ${(KD.SIDEWALK_BACK_X - KD.FENCE_X).toFixed(2)} m`);
});

test('Komdigi plan: both stubs pass through a fence opening with clearance, piers stay off the drive', () => {
  for (const [stub, gate] of [[KD.DRIVE_IN_STUB, KD.GATE_IN], [KD.DRIVE_OUT_STUB, KD.GATE_OUT]]) {
    const [[ax, az], [bx, bz]] = stub;
    const zc = az + (bz - az) * ((KD.FENCE_X - ax) / (bx - ax));
    assert.ok(gate.z0 + 0.4 <= zc - KD.DRIVE_HW - 0.2 && gate.z1 - 0.4 >= zc + KD.DRIVE_HW + 0.2, `gate ${gate.z0}..${gate.z1} vs drive at ${zc.toFixed(2)}`);
    for (const gz of [gate.z0, gate.z1]) assert.ok(driveDist([KD.FENCE_X, gz]) >= KD.DRIVE_HW + 0.4, `pier at ${gz} on the drive`);
  }
});

test('Komdigi plan: no prop, column or trunk stands on the drive', () => {
  const need = KD.DRIVE_HW + 0.4;
  for (const g of KD.GUARD_POSTS) for (const c of rectCorners(g.x, g.z, g.lx + 0.9, g.lz + 0.9)) assert.ok(driveDist(c) >= need, `guard post at ${g.x},${g.z}`);
  const V = KD.VIDEOTRON;
  for (const c of rectCorners(V.x, V.z, 1.6, V.width + 0.6)) assert.ok(driveDist(c) >= need, 'videotron on the drive');
  const N = KD.NAME_WALL;
  for (const c of rectCorners(N.x, N.z, 0.72, N.len + 0.2)) assert.ok(driveDist(c) >= need, 'name wall on the drive');
  assert.ok(driveDist([KD.FLAGPOLE.x, KD.FLAGPOLE.z]) >= need + 1.9, 'flagpole base on the drive');
  for (const z of [KD.CANOPY.z0 + 1.0, KD.CANOPY.z1 - 1.0]) assert.ok(driveDist([KD.CANOPY.colX, z]) >= KD.DRIVE_EDGE + 0.3, 'canopy column in the drive');
  for (const [x, z] of KD.PARCEL_TREES) assert.ok(driveDist([x, z]) >= need, `trunk ${x},${z} on the drive`);
  for (const p of KD.PAVILION_RING) assert.ok(driveDist(p) >= KD.DRIVE_HW + KD.KERB_W + KD.PAVILION_OVERHANG + 0.3, `pavilion corner ${p} too close to the drive`);
  for (const c of KD.EXIT_CANOPY.cols) assert.ok(driveDist(c) >= KD.DRIVE_EDGE + 0.3, `exit canopy column ${c} in the drive`);
});

test('Komdigi plan: pavilion sits on the Google Open Buildings footprint, the generic gap-fill house is dropped, canopy spans the exit lane', () => {
  const gap = JSON.parse(gunzipSync(fs.readFileSync(new URL('../public/data/overture-gapfill.json.gz', import.meta.url))));
  const gq = gap.meta?.q || 0.5;
  const gb = gap.buildings.find(b => b.id === 'ov_276fd1e17e');
  assert.ok(gb, 'ov_276fd1e17e missing from gap-fill data');
  const ring = []; for (let i = 0; i < gb.r[0].length; i += 2) ring.push([gb.r[0][i] * gq, gb.r[0][i + 1] * gq]);
  assert.deepEqual(KD.PAVILION_RING, ring);
  const cx = ring.reduce((a, p) => a + p[0], 0) / ring.length, cz = ring.reduce((a, p) => a + p[1], 0) / ring.length;
  const loader = fs.readFileSync(new URL('../src/data/osm-loader.js', import.meta.url), 'utf8');
  const rects = [...loader.matchAll(/\[(-?[\d.]+),\s*(-?[\d.]+),\s*(-?[\d.]+),\s*(-?[\d.]+)\],\s*\/\/ Kemenkomdigi/g)].map(m => m.slice(1, 5).map(Number));
  assert.ok(rects.some(([x0, x1, z0, z1]) => cx >= x0 && cx <= x1 && cz >= z0 && cz <= z1), 'osm-loader must drop the generic gap-fill house under the pavilion');
  const E = KD.EXIT_CANOPY;
  for (let x = E.x0 + 0.5; x <= E.x1 - 0.5; x += 0.5) {
    const zLane = -967.5 + 0.5 * ((x + 553) / 11.5);
    assert.ok(E.z0 <= zLane - KD.DRIVE_HW && E.z1 >= zLane + KD.DRIVE_HW, `canopy misses the exit lane at x=${x}`);
  }
  assert.match(block, /KD\.PAVILION_RING/);
  assert.match(block, /KD\.EXIT_CANOPY/);
});

test('Komdigi plan: every surface top keeps a 3 cm gap from land-use, sidewalk and its neighbours', () => {
  const LAND_MAX = 0.15, SW = [0.222, 0.246], ROAD_SERVICE = 0.302;
  for (const [k, y] of Object.entries({ Y_LAWN: KD.Y_LAWN, Y_PATH: KD.Y_PATH, Y_APRON: KD.Y_APRON, Y_TABLE: KD.Y_TABLE, Y_KERB: KD.Y_KERB, Y_EDGE: KD.Y_EDGE })) {
    assert.ok(y >= LAND_MAX + 0.03, `${k}=${y} shares the land-use band`);
    assert.ok(y <= SW[0] - 0.03 || y >= SW[1] + 0.03, `${k}=${y} shares the sidewalk band`);
  }
  assert.ok(KD.Y_TABLE >= ROAD_SERVICE + 0.03, 'zebra table must clear the service road it sits on');
  assert.ok(KD.Y_PATH - KD.Y_LAWN >= 0.03 && KD.Y_EDGE - KD.Y_LAWN >= 0.03, 'path/edge must clear the lawn they overlap');
  /* apron and path stop at the kerb, so they never overlap the drive ribbon */
  for (const z of [KD.APRON.z0, KD.APRON.z1]) assert.ok(lineDist([KD.driveCenterX(z) - KD.DRIVE_EDGE, z], KD.DRIVE_LOOP) >= KD.DRIVE_HW + KD.KERB_W - 0.05);
  assert.ok(lineDist([KD.driveCenterX(KD.AXIS_Z) + KD.DRIVE_EDGE, KD.AXIS_Z], KD.DRIVE_LOOP) >= KD.DRIVE_HW + KD.KERB_W - 0.05);
  /* the old 28 x 62 m slab at 0.14 over the drive was the flicker source */
  assert.doesNotMatch(block, /eEast\.mx \+ 14\.0/);
  assert.doesNotMatch(block, /-0\.18, 28\.0, 0\.32, 62\.0/);
});

test('Komdigi plan: curated tree crowns clear the drive, the facade and the videotron at every age', () => {
  const V = KD.VIDEOTRON;
  for (const [x, z, sp, sc] of KD.PARCEL_TREES) {
    const si = resolveTreeSpeciesIndex(sp);
    const dDrive = driveDist([x, z]) - KD.DRIVE_HW;
    const dFace = x - KD.faceX(z);
    const dx = Math.max(0, Math.abs(x - V.x) - V.depth / 2), dz = Math.max(0, Math.abs(z - V.z) - V.width / 2);
    const dScreen = Math.hypot(dx, dz);
    for (const inMonas of [false, true]) for (let a = 0; a <= 1.0001; a += 0.05) {
      const reach = effectiveCrownRadius(si, computeTreeInstanceScale(0, a, sc, inMonas));
      assert.ok(reach <= dDrive, `${sp} ${x},${z} age ${a.toFixed(2)}: crown ${reach.toFixed(2)} over drive (${dDrive.toFixed(2)})`);
      assert.ok(reach + 0.42 <= dFace && dFace >= 1.3, `${sp} ${x},${z} crown into facade`);
      assert.ok(reach <= dScreen, `${sp} ${x},${z} crown into videotron`);
      const P = KD.PAVILION_RING, px0 = Math.min(...P.map(p => p[0])) - KD.PAVILION_OVERHANG, px1 = Math.max(...P.map(p => p[0])) + KD.PAVILION_OVERHANG;
      const pz0 = Math.min(...P.map(p => p[1])) - KD.PAVILION_OVERHANG, pz1 = Math.max(...P.map(p => p[1])) + KD.PAVILION_OVERHANG;
      const dPav = Math.hypot(Math.max(0, px0 - x, x - px1), Math.max(0, pz0 - z, z - pz1));
      assert.ok(reach + 0.42 <= dPav, `${sp} ${x},${z} crown into the pavilion`);
    }
  }
});

test('Komdigi plan: no-tree rects leave a hole at every curated trunk and cover the rest of the site', () => {
  const rects = KD.rectsWithHoles(KD.SITE_RECT, KD.PARCEL_TREES.map(t => [t[0], t[1]]));
  const inAny = (x, z) => rects.some(([x0, x1, z0, z1]) => x >= x0 && x <= x1 && z >= z0 && z <= z1);
  for (const [x, z] of KD.PARCEL_TREES) assert.ok(!inAny(x, z), `curated trunk ${x},${z} would be culled`);
  const [x0, x1, z0, z1] = KD.SITE_RECT;
  let holes = 0;
  for (let x = x0 + 0.05; x < x1; x += 0.5) for (let z = z0 + 0.05; z < z1; z += 0.5) {
    const nearTree = KD.PARCEL_TREES.some(([tx, tz]) => Math.max(Math.abs(x - tx), Math.abs(z - tz)) <= 2.5);
    if (!nearTree) assert.ok(inAny(x, z), `site point ${x.toFixed(2)},${z.toFixed(2)} left open to random trees`);
    else if (!inAny(x, z)) holes++;
  }
  assert.ok(holes > 0);
  assert.match(block, /EXTRA_TREES\.push\(\[tx, tz, sp, sc, 1\.1, 2\]\)/, 'curated trees must use protMode 2 (survives the cull)');
});
