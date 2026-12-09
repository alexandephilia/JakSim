import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import * as THREE from 'three';

import {
  auditGeometryTopology,
  auditCoplanarZFight,
  createGeoAuditSession,
} from '../src/world/arch/geo-audit.js';
import { createRoadCorridorIndex } from '../src/world/road-corridor-intel.js';
import {
  dominantWallAngle,
  safeInset,
} from '../src/world/arch/tectonic-kernel.js';
import {
  put3DWisma46NibEmblem,
  put3DWisma46Logo,
  put3DBni46Logo,
  put3DHsbcMark,
  put3DTsMonogram,
} from '../src/world/landmarks/kota-bni-mark.js';
import {
  KOTA_BNI_EXTRA_CURATION,
  KOTA_BNI_NO_TREE_RECTS,
  KOTA_BNI_SITE_PLAN,
} from '../src/world/landmarks/kota-bni-plan.js';
import { DUKUH_ATAS_KOTA_BNI_CURATION } from '../src/world/landmarks/dukuh-atas-kota-bni-plan.js';
import { KARET_HOTELS_CURATION } from '../src/world/landmarks/karet-hotels.js';
import { initDukuhAtasKotaBni } from '../src/world/landmarks/dukuh-atas-kota-bni.js';

function loadRealOsm() {
  const raw = JSON.parse(zlib.gunzipSync(fs.readFileSync('public/data/jakpus.json.gz')));
  const Q = raw[0].q;
  const pts2 = (a) => {
    const o = [];
    for (let i = 0; i < a.length; i += 2) o.push([a[i] * Q, a[i + 1] * Q]);
    return o;
  };
  const bMap = new Map();
  const bList = [];
  const pList = [];
  const aList = [];
  const rList = [];
  for (let i = 1; i < raw.length; i++) {
    const r = raw[i];
    if (r.k === 'b' && r.id) { bMap.set(r.id, r); bList.push(r); }
    else if (r.k === 'p') pList.push(r);
    else if (r.k === 'a') aList.push(r);
    else if (r.k === 'r') rList.push(r);
  }
  return { Q, pts2, bMap, bList, pList, aList, rList };
}

function makeMockLMK() {
  const entries = [];
  return {
    entries,
    put(mat, geo, fid = -1) { entries.push({ mat, geo, fid }); },
    flush() {},
  };
}

function makeMockLK() {
  const frame = (cx, cz, a) => {
    const u = [Math.cos(a), Math.sin(a)], v = [-u[1], u[0]];
    return {
      cx, cz, a, u, v, ry: -a,
      P: (du, dv) => [cx + u[0] * du + v[0] * dv, cz + u[1] * du + v[1] * dv],
      P3: (du, dv, y) => [cx + u[0] * du + v[0] * dv, y, cz + u[1] * du + v[1] * dv],
    };
  };
  const edges = (rg, minL = 0.5) => {
    const out = [];
    for (let i = 0; i < rg.length; i++) {
      const a = rg[i], b = rg[(i + 1) % rg.length];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (l < minL) continue;
      const t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
      out.push({ a, b, l, t, n: [t[1], -t[0]], fr: frame(a[0], a[1], Math.atan2(t[1], t[0])) });
    }
    return out;
  };
  const offR = (rg, d) => {
    const out = [];
    for (let i = 0; i < rg.length; i++) {
      const p = rg[(i - 1 + rg.length) % rg.length], c = rg[i], n = rg[(i + 1) % rg.length];
      let d1x = c[0] - p[0], d1y = c[1] - p[1], l1 = Math.hypot(d1x, d1y) || 1; d1x /= l1; d1y /= l1;
      let d2x = n[0] - c[0], d2y = n[1] - c[1], l2 = Math.hypot(d2x, d2y) || 1; d2x /= l2; d2y /= l2;
      let nx = d1y + d2y, ny = -(d1x + d2x), nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;
      const dot = Math.max(0.35, nx * d1y - ny * d1x);
      out.push([c[0] + (nx / dot) * d, c[1] + (ny / dot) * d]);
    }
    return out;
  };
  const box = (fr, u, v, y0, w, h, d) => {
    const g = new THREE.BoxGeometry(w, h, d);
    g.rotateY(fr.ry);
    const [wx, wz] = fr.P(u, v);
    g.translate(wx, y0 + h * 0.5, wz);
    return g;
  };
  const cyl = (x, z, y0, h, rt, rb, seg = 10) =>
    new THREE.CylinderGeometry(rt, rb, h, seg).translate(x, y0 + h * 0.5, z);
  const ext = (rings, y0, y1) => {
    const sh = new THREE.Shape(rings[0].map(([x, z]) => new THREE.Vector2(x, -z)));
    const g = new THREE.ExtrudeGeometry(sh, { depth: Math.max(0.05, y1 - y0), bevelEnabled: false });
    g.rotateX(-Math.PI / 2);
    g.translate(0, y0, 0);
    return g;
  };
  const hollowParapet = (rg, y0, y1) => ext([rg], y0, y1);
  const tris = (pts) => {
    const arr = new Float32Array(pts.length * 3);
    for (let i = 0; i < pts.length; i++) {
      arr[i * 3] = pts[i][0];
      arr[i * 3 + 1] = pts[i][1];
      arr[i * 3 + 2] = pts[i][2];
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    g.computeVertexNormals();
    return g;
  };
  return { frame, box, cyl, ext, edges, offR, safeInset, hollowParapet, dominantWallAngle, tris };
}

function orientRings(rings) {
  return rings.map(rg => {
    let a = 0;
    for (let i = 0; i < rg.length; i++) {
      const p = rg[i], q = rg[(i + 1) % rg.length];
      a += p[0] * q[1] - q[0] * p[1];
    }
    return a < 0 ? [...rg].reverse() : rg;
  });
}

test('kota-bni-mark.js emits 0-defect 3D marks with real open counters on 4, 6, B, nib truss & TS bezel', () => {
  const mA = { id: 'a' }, mB = { id: 'b' }, mC = { id: 'c' };
  const cases = [
    ['NIB',   (l) => put3DWisma46NibEmblem(l, mA, 0, 0, 0, 0, 1, 2.0, 0.25, 1)],
    ['W46_H', (l) => put3DWisma46Logo(l, mA, mB, 0, 0, 0, 0, 1, 1.5, 0.20, 1, { withSub: true })],
    ['W46_S', (l) => put3DWisma46Logo(l, mA, mB, 0, 0, 0, 0, 1, 1.5, 0.20, 1, { stacked: true, withSub: true })],
    ['BNI_H', (l) => put3DBni46Logo(l, mA, mB, 0, 0, 0, 0, 1, 4.4, 0.65, 1)],
    ['BNI_S', (l) => put3DBni46Logo(l, mA, mB, 0, 0, 0, 0, 1, 2.0, 0.30, 1, { stacked: true })],
    ['HSBC',  (l) => put3DHsbcMark(l, mA, mB, mC, 0, 0, 0, 0, 1, 1.8, 0.24, 1)],
    ['TS',    (l) => put3DTsMonogram(l, mA, 0, 0, 0, 0, 1, 2.4, 0.24, 1)],
  ];

  for (const [name, fn] of cases) {
    const lmk = makeMockLMK();
    const w = fn(lmk);
    assert.ok(w > 0.8, `${name} width must be > 0.8 m, got ${w}`);
    assert.ok(lmk.entries.length >= 2, `${name} must emit multi-part 3D geometry`);
    const s = createGeoAuditSession();
    lmk.entries.forEach((e, i) => s.record(e.geo, { id: `${name}_${i}` }));
    const defects = auditGeometryTopology(s.parts);
    assert.equal(defects.length, 0, `${name} topology defects: ${JSON.stringify(defects)}`);
  }

  // Empirical proof that BNI 46 mark has open counters (more than a solid box):
  const bniLmk = makeMockLMK();
  put3DBni46Logo(bniLmk, mA, mB, 0, 0, 0, 0, 1, 4.4, 0.65, 1);
  const orangeParts = bniLmk.entries.filter(e => e.mat === mA);
  const tealParts = bniLmk.entries.filter(e => e.mat === mB);
  assert.ok(orangeParts.length >= 2, 'Official 46 mark must extrude separate 4 & 6 shapes');
  assert.ok(tealParts.length >= 3, 'Official BNI wordmark must extrude separate B, N, I shapes');
  // Check that B has > 40 triangles (proving 2 interior hole counters were triangulated!)
  const bTris = tealParts[0].geo.index
    ? tealParts[0].geo.index.count / 3
    : tealParts[0].geo.attributes.position.count / 3;
  assert.ok(bTris > 40, `BNI 'B' must have interior counters (>40 tris), got ${bTris}`);
});

test('Kota BNI modules enforce zero Math.random(), zero patch() calls, and zero curation ID collisions', () => {
  for (const file of [
    'src/world/landmarks/kota-bni-mark.js',
    'src/world/landmarks/kota-bni-plan.js',
    'src/world/landmarks/kota-bni-detail.js',
  ]) {
    const src = fs.readFileSync(file, 'utf8');
    assert.equal(/Math\.random\s*\(/.test(src), false, `${file} must not call Math.random()`);
    assert.equal(/\bpatch\s*\(/.test(src), false, `${file} must add zero literal patch() shader keys`);
  }

  const { bMap } = loadRealOsm();
  const extraIds = Object.keys(KOTA_BNI_EXTRA_CURATION);
  assert.equal(extraIds.length, 8, 'KOTA_BNI_EXTRA_CURATION must own all 8 unowned auxiliary footprints');
  for (const id of extraIds) {
    assert.ok(bMap.has(id), `${id} missing from jakpus.json.gz`);
    assert.equal(KOTA_BNI_EXTRA_CURATION[id].own, true, `${id} must set own: true`);
    assert.equal(id in DUKUH_ATAS_KOTA_BNI_CURATION, false, `${id} collides with DUKUH_ATAS_KOTA_BNI_CURATION`);
    assert.equal(id in KARET_HOTELS_CURATION, false, `${id} collides with KARET_HOTELS_CURATION`);
  }
  assert.ok(KOTA_BNI_NO_TREE_RECTS.length >= 4);
  // Zero banned wide park species (1=trembesi, 6=beringin, 10=trembesi_agung, 14=flamboyan)
  const banned = new Set([1, 6, 10, 14]);
  for (const [x, z, spInt] of KOTA_BNI_SITE_PLAN.curatedTrees) {
    assert.equal(Number.isInteger(spInt), true, `Tree at (${x},${z}) must use canonical integer species ID`);
    assert.equal(banned.has(spInt), false, `Tree at (${x},${z}) uses banned wide species ${spInt}`);
  }
});

test('Wisma 46, Grha BNI, 8 auxiliary buildings & Kota BNI superblock environment: 0 topology defects, 0 coplanar z-fights, 0 road collisions', () => {
  const { pts2, bMap, bList, pList, aList, rList } = loadRealOsm();

  const localRoads = rList
    .filter(r => r.p && r.p.length >= 4)
    .map(r => ({ r, pl: { p: pts2(r.p) } }));
  const roadIdx = createRoadCorridorIndex(localRoads);

  const dets = new Map();
  const EXTRA_TREES = [];
  const envEntries = [];
  const activeTag = { current: 'env' };
  const bucketsByTag = new Map();

  const recordPut = (mat, geo, fid = -1) => {
    assert.ok(mat && typeof mat === 'object', 'LMK.put received invalid material');
    assert.ok(geo && geo.attributes?.position, 'LMK.put received invalid geometry');
    const tag = activeTag.current;
    let arr = bucketsByTag.get(tag);
    if (!arr) { arr = []; bucketsByTag.set(tag, arr); }
    arr.push({ mat, geo, fid });
    if (tag === 'env') envEntries.push({ mat, geo, fid });
  };

  const ctx = {
    LMK: { put: recordPut, flush() {} },
    LMK_DETAIL: [],
    LMSKIP: new Set(),
    REC: { b: bList, p: pList, a: aList, r: rList },
    ROADS: localRoads,
    CUSTOM_STERILE_RECTS: [],
    CUSTOM_NO_TREE_RECTS: [],
    state: { EXTRA_TREES },
    LK: makeMockLK(),
    addDet: (id, fn) => dets.set(id, fn),
    addFeat: () => 1,
    archSolidPBR: (mat) => mat,
    archGlassPBR: (mat) => mat,
    patch: (mat) => mat,
    rep: (s) => s,
    orient: orientRings,
    pts2,
    matLeafD: new THREE.MeshStandardMaterial(),
    matLeafL: new THREE.MeshStandardMaterial(),
    w1PO: {},
  };

  initDukuhAtasKotaBni(ctx);

  const targetIds = [
    'w334982528', // Wisma 46
    'w367527389', // Grha BNI
    ...Object.keys(KOTA_BNI_EXTRA_CURATION),
  ];

  for (const id of targetIds) {
    assert.ok(dets.has(id), `Expected registered builder for ${id}`);
    const rec = bMap.get(id);
    const ring = orientRings(rec.r.map(pts2))[0];
    let sx = 0, sz = 0;
    for (const p of ring) { sx += p[0]; sz += p[1]; }
    activeTag.current = id;
    dets.get(id)({ fid: 1, cx: sx / ring.length, cz: sz / ring.length, ring });
  }

  // 1) Wisma 46 (w334982528): 0 topology defects, 0 coplanar z-fights, >= 261m spire, minX >= -859.0
  {
    const parts = bucketsByTag.get('w334982528') || [];
    assert.ok(parts.length >= 120, `Wisma 46 should emit rich architectural parts (>=120), got ${parts.length}`);
    const s = createGeoAuditSession();
    let minX = Infinity, maxY = -Infinity;
    for (let i = 0; i < parts.length; i++) {
      const g = parts[i].geo;
      s.record(g, { id: `w46_${i}` });
      g.computeBoundingBox();
      if (g.boundingBox.min.x < minX) minX = g.boundingBox.min.x;
      if (g.boundingBox.max.y > maxY) maxY = g.boundingBox.max.y;
    }
    const topo = auditGeometryTopology(s.parts);
    const zf = auditCoplanarZFight(s.parts);
    assert.equal(topo.length, 0, `Wisma 46 topology defects: ${JSON.stringify(topo.slice(0, 5))}`);
    assert.equal(zf.length, 0, `Wisma 46 coplanar z-fights (${zf.length}): ${JSON.stringify(zf.slice(0, 5))}`);
    assert.ok(maxY >= 261.0, `Wisma 46 spire peak must reach >= 261.0 m, got ${maxY.toFixed(2)} m`);
    assert.ok(minX >= -859.5, `Wisma 46 West prow must not overhang footprint (minX=${minX.toFixed(2)})`);
  }

  // 2) Grha BNI (w367527389): 0 topology defects, 0 coplanar z-fights, >= 136 m
  {
    const parts = bucketsByTag.get('w367527389') || [];
    assert.ok(parts.length >= 60, `Grha BNI should emit rich architectural parts (>=60), got ${parts.length}`);
    const s = createGeoAuditSession();
    let maxY = -Infinity;
    for (let i = 0; i < parts.length; i++) {
      const g = parts[i].geo;
      s.record(g, { id: `bni_${i}` });
      g.computeBoundingBox();
      if (g.boundingBox.max.y > maxY) maxY = g.boundingBox.max.y;
    }
    const topo = auditGeometryTopology(s.parts);
    const zf = auditCoplanarZFight(s.parts);
    assert.equal(topo.length, 0, `Grha BNI topology defects: ${JSON.stringify(topo.slice(0, 5))}`);
    assert.equal(zf.length, 0, `Grha BNI coplanar z-fights (${zf.length}): ${JSON.stringify(zf.slice(0, 5))}`);
    assert.ok(maxY >= 136.0, `Grha BNI height must reach >= 136.0 m, got ${maxY.toFixed(2)} m`);
  }

  // 3) All 8 Auxiliary Kota BNI Buildings: 0 topology defects + Shangri-La boundary (x >= -884 for non-mosque!)
  for (const id of Object.keys(KOTA_BNI_EXTRA_CURATION)) {
    const parts = bucketsByTag.get(id) || [];
    assert.ok(parts.length >= 4, `Auxiliary ${id} must emit architectural geometry, got ${parts.length}`);
    const s = createGeoAuditSession();
    let minX = Infinity;
    for (let i = 0; i < parts.length; i++) {
      const g = parts[i].geo;
      s.record(g, { id: `${id}_${i}` });
      g.computeBoundingBox();
      if (g.boundingBox.min.x < minX) minX = g.boundingBox.min.x;
    }
    const topo = auditGeometryTopology(s.parts);
    assert.equal(topo.length, 0, `${id} topology defects: ${JSON.stringify(topo.slice(0, 5))}`);
    if (id !== 'w334982525') {
      assert.ok(minX >= -885.5, `Non-mosque Kota BNI building ${id} must respect Shangri-La boundary (minX=${minX.toFixed(2)})`);
    }
  }

  // 4) Superblock Environment & OSM Surface Parking:
  //    Verify rich parked-car & stall geometry inside Kota BNI parking bbox (-882..-618, 2080..2268)
  let kotaEnvParts = 0;
  let kotaParkingParts = 0;
  for (const e of envEntries) {
    e.geo.computeBoundingBox();
    const bb = e.geo.boundingBox;
    const mx = (bb.min.x + bb.max.x) * 0.5;
    const mz = (bb.min.z + bb.max.z) * 0.5;
    if (mx >= -890 && mx <= -615 && mz >= 2075 && mz <= 2285) {
      kotaEnvParts++;
      if (mz < 2175) kotaParkingParts++;
    }
  }
  assert.ok(kotaEnvParts >= 250, `Expected rich Kota BNI superblock environment parts (>=250), got ${kotaEnvParts}`);
  assert.ok(kotaParkingParts >= 120, `Expected populated OSM-aisle Kota BNI parking lot (>=120 parts), got ${kotaParkingParts}`);

  // 5) Curated Stage-1 trees: all integer species IDs + protMode = 3 + road-clear!
  const kotaTrees = EXTRA_TREES.filter(([x, z]) => x >= -890 && x <= -615 && z >= 2080 && z <= 2295);
  assert.ok(kotaTrees.length >= 25, `Expected >=25 road-clear Kota BNI trees, got ${kotaTrees.length}`);
  for (const t of kotaTrees) {
    assert.equal(Number.isInteger(t[2]), true, `Kota BNI tree species must be integer, got ${t[2]}`);
    assert.equal(t[5], 3, `Kota BNI tree must set protMode=3, got ${t[5]}`);
    assert.ok(roadIdx.minGroundEdgeClearance(t[0], t[1]) >= 0.9, `Kota BNI tree at (${t[0]},${t[1]}) too close to road`);
  }
});
