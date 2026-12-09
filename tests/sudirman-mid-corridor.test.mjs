import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import test from 'node:test';
import * as THREE from 'three';

import {
  SUDIRMAN_MID_CORRIDOR_CURATION,
  SUDIRMAN_MID_SKIP_PART_IDS,
  SUDIRMAN_MID_NO_TREE_RECTS,
  SUDIRMAN_MID_TREES,
} from '../src/world/landmarks/sudirman-mid-corridor-plan.js';
import { initSudirmanMidCorridor } from '../src/world/landmarks/sudirman-mid-corridor.js';
import { DUKUH_ATAS_KOTA_BNI_CURATION } from '../src/world/landmarks/dukuh-atas-kota-bni-plan.js';
import { KOTA_BNI_EXTRA_CURATION } from '../src/world/landmarks/kota-bni-plan.js';
import { KARET_HOTELS_CURATION } from '../src/world/landmarks/karet-hotels.js';
import { GRAND_SAHID_CURATION } from '../src/world/landmarks/grand-sahid.js';
import { SUDIRMAN_KUNINGAN_CURATION } from '../src/world/landmarks/sudirman-kuningan-gatsu.js';
import { JAKARTA_NOTABLE_MALLS_CURATION } from '../src/world/landmarks/jakarta-notable-malls.js';
import { dominantWallAngle, safeInset, safeRoofBox, pointInRing, distToRingBoundary } from '../src/world/arch/tectonic-kernel.js';
import { resolveTreeSpeciesIndex } from '../src/world/vegetation/tree-clearance.js';
import { getRoadCorridorIntel } from '../src/world/road-corridor-intel.js';
import { initMath } from '../src/core/math.js';

function loadExtract() {
  const raw = JSON.parse(zlib.gunzipSync(fs.readFileSync('public/data/jakpus.json.gz')));
  const Q = raw[0].q;
  const pts2 = (a) => {
    const out = [];
    for (let i = 0; i < a.length; i += 2) out.push([a[i] * Q, a[i + 1] * Q]);
    return out;
  };
  const bMap = new Map(), pList = [], aList = [], rList = [];
  for (let i = 1; i < raw.length; i++) {
    const r = raw[i];
    if (r.k === 'b' && r.id) bMap.set(r.id, r);
    else if (r.k === 'p') pList.push(r);
    else if (r.k === 'a') aList.push(r);
    else if (r.k === 'r') rList.push(r);
  }
  return { Q, pts2, bMap, pList, aList, rList };
}

test('Sudirman Mid-Corridor curation owns 53 real footprints with zero collision and verified height fixes', () => {
  const { bMap, pList } = loadExtract();
  const ids = Object.keys(SUDIRMAN_MID_CORRIDOR_CURATION);
  assert.equal(ids.length, 53, `Expected 53 curated IDs, got ${ids.length}`);

  const siblingCurations = [
    ['DUKUH_ATAS_KOTA_BNI_CURATION', DUKUH_ATAS_KOTA_BNI_CURATION],
    ['KOTA_BNI_EXTRA_CURATION', KOTA_BNI_EXTRA_CURATION],
    ['KARET_HOTELS_CURATION', KARET_HOTELS_CURATION],
    ['GRAND_SAHID_CURATION', GRAND_SAHID_CURATION],
    ['SUDIRMAN_KUNINGAN_CURATION', SUDIRMAN_KUNINGAN_CURATION],
    ['JAKARTA_NOTABLE_MALLS_CURATION', JAKARTA_NOTABLE_MALLS_CURATION],
  ];

  for (const id of ids) {
    assert.ok(bMap.has(id), `Curated footprint ${id} missing from jakpus.json.gz`);
    assert.equal(SUDIRMAN_MID_CORRIDOR_CURATION[id].own, true, `${id} must declare own: true`);
    for (const [name, cur] of siblingCurations) {
      assert.equal(id in cur, false, `Duplicate ownership collision for ${id} with ${name}`);
    }
  }

  /* Verify critical real-world height fixes caught from OSM errors */
  assert.ok(SUDIRMAN_MID_CORRIDOR_CURATION.w511887636.h <= 18, 'The Peak podium wrapper w511887636 must be <= 18 m (not 151 m)');
  assert.ok(SUDIRMAN_MID_CORRIDOR_CURATION.w561043953.h >= 140, 'Sudirman Park Tower A Amarilis must be >= 140 m (46F)');
  assert.ok(SUDIRMAN_MID_CORRIDOR_CURATION.w561043954.h >= 140, 'Sudirman Park Tower B Bougenville must be >= 140 m (46F)');

  const partIds = new Set(pList.map((p) => p.id));
  for (const pid of SUDIRMAN_MID_SKIP_PART_IDS) {
    assert.ok(partIds.has(pid), `Suppressed building:part ${pid} missing from jakpus.json.gz`);
  }

  assert.ok(SUDIRMAN_MID_NO_TREE_RECTS.length >= 8, 'Expected tight pool/court/fountain no-tree rects');
  for (const t of SUDIRMAN_MID_TREES) {
    const spIdx = resolveTreeSpeciesIndex(t[2]);
    assert.ok(Number.isInteger(spIdx) && spIdx >= 0, `Invalid tree species '${t[2]}' in SUDIRMAN_MID_TREES`);
  }
});

test('Sudirman Mid-Corridor obeys shader, determinism, and batching invariants', () => {
  const src = fs.readFileSync('src/world/landmarks/sudirman-mid-corridor.js', 'utf8');
  const planSrc = fs.readFileSync('src/world/landmarks/sudirman-mid-corridor-plan.js', 'utf8');
  const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
  for (const [name, raw] of [['sudirman-mid-corridor.js', src], ['sudirman-mid-corridor-plan.js', planSrc]]) {
    const text = stripComments(raw);
    assert.equal(/Math\.random\s*\(/.test(text), false, `${name} must not call Math.random()`);
    assert.equal(/\bpatch\s*\(/.test(text), false, `${name} must not introduce new literal patch() shader keys`);
    assert.equal(/new\s+THREE\.CanvasTexture\s*\(/.test(text), false, `${name} must not allocate raw CanvasTexture`);
    assert.equal(/scene\.add\s*\(\s*new\s+THREE\.Mesh/.test(text), false, `${name} must batch through LMK`);
  }
  for (const logo of ['indofood.png', 'maybank.png', 'epson.png', 'byd.png', 'marriott.png', 'starbucks.png', 'xxi.png', 'bca.png', 'mandiri.png', 'bni.png', 'indomaret.png', 'lawson.png', 'familymart.png', 'jco.png', 'astra.png']) {
    assert.ok(fs.existsSync(`public/logos/${logo}`), `Official logo missing: public/logos/${logo}`);
  }
});

test('Sudirman Mid-Corridor Stage-1 runtime proof: all 53 curated footprints build with zero NaN, zero null mat, and LMK_DETAIL array safety', () => {
  const { pts2, bMap, pList, aList, rList } = loadExtract();
  const orient = (rings) => rings.map((rg) => {
    let a = 0;
    for (let i = 0; i < rg.length; i++) {
      const p = rg[i], q = rg[(i + 1) % rg.length];
      a += p[0] * q[1] - q[0] * p[1];
    }
    return a < 0 ? [...rg].reverse() : rg;
  });
  const frameFn = (cx, cz, a) => {
    const u = [Math.cos(a), Math.sin(a)], v = [-u[1], u[0]];
    return {
      cx, cz, a, u, v, ry: -a,
      P: (du, dv) => [cx + u[0] * du + v[0] * dv, cz + u[1] * du + v[1] * dv],
      P3: (du, dv, y) => [cx + u[0] * du + v[0] * dv, y, cz + u[1] * du + v[1] * dv],
    };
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
  const cyl = (x, z, y0, h, rt, rb, seg = 10) => new THREE.CylinderGeometry(rt, rb, h, seg).translate(x, y0 + h * 0.5, z);
  const ext = (rings, y0, y1) => {
    const sh = new THREE.Shape(rings[0].map(([x, z]) => new THREE.Vector2(x, -z)));
    const g = new THREE.ExtrudeGeometry(sh, { depth: Math.max(0.05, y1 - y0), bevelEnabled: false });
    g.rotateX(-Math.PI / 2);
    g.translate(0, y0, 0);
    return g;
  };
  const hollowParapet = (rg, y0, y1) => ext([rg], y0, y1);
  const hip = (fr, u, v, y0, w, d, h) => box(fr, u, v, y0, w, Math.max(0.2, h || 1), d);
  const edges = (rg, minL = 0.5) => {
    const out = [];
    for (let i = 0; i < rg.length; i++) {
      const a = rg[i], b = rg[(i + 1) % rg.length];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (l < minL) continue;
      const t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
      out.push({ a, b, l, t, n: [t[1], -t[0]], fr: frameFn(a[0], a[1], Math.atan2(t[1], t[0])) });
    }
    return out;
  };
  const tris = (pts) => {
    const arr = new Float32Array(pts.length * 3);
    for (let i = 0; i < pts.length; i++) { arr[i * 3] = pts[i][0]; arr[i * 3 + 1] = pts[i][1]; arr[i * 3 + 2] = pts[i][2]; }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    g.computeVertexNormals();
    return g;
  };

  let meshCount = 0;
  let nanVerts = 0;
  const checkPut = (mat, geo) => {
    assert.ok(mat && typeof mat === 'object', 'LMK.put received null/undefined material');
    assert.ok(geo && geo.attributes?.position, 'LMK.put received invalid geometry');
    const pos = geo.attributes.position.array;
    for (let i = 0; i < pos.length; i++) {
      if (!Number.isFinite(pos[i])) nanVerts++;
    }
    meshCount++;
  };

  const LMK = { put: checkPut };
  const LMK_DETAIL = []; /* Real toolkit.js passes an Array here! */
  const LMSKIP = new Set();
  const dets = new Map();
  const EXTRA_TREES = [];
  const mathCtx = {};
  initMath(mathCtx);
  const { PL } = mathCtx;
  const ROADS = rList
    .filter((r) => r.p && r.p.length >= 4)
    .map((r) => ({ r, pl: new PL(pts2(r.p)) }));

  const ctx = {
    LMK,
    LMK_DETAIL,
    LMSKIP,
    REC: { p: pList, a: aList },
    ROADS,
    CUSTOM_STERILE_RECTS: [],
    CUSTOM_NO_TREE_RECTS: [],
    state: { EXTRA_TREES },
    LK: {
      frame: frameFn,
      box, cyl, ext, edges, offR, safeInset, hollowParapet, dominantWallAngle, tris, hip,
    },
    addDet: (id, fn) => dets.set(id, fn),
    addFeat: () => 1,
    archSolidPBR: (mat) => mat,
    archGlassPBR: (mat) => mat,
    patch: (mat) => mat,
    rep: (s) => s,
    orient,
    pts2,
    w1PO: {},
  };

  initSudirmanMidCorridor(ctx);
  assert.equal(dets.size, 53, `Expected all 53 curated footprints to register addDet, got ${dets.size}`);
  for (const pid of SUDIRMAN_MID_SKIP_PART_IDS) {
    assert.ok(LMSKIP.has(pid), `Part ${pid} must be registered in LMSKIP`);
  }

  for (const [id, fn] of dets.entries()) {
    const rec = bMap.get(id);
    assert.ok(rec?.r?.[0], `Missing ring for ${id}`);
    const ring = orient(rec.r.map(pts2))[0];
    let sx = 0, sz = 0;
    for (const p of ring) { sx += p[0]; sz += p[1]; }
    const cx = sx / ring.length, cz = sz / ring.length;
    fn({ fid: 1, cx, cz, ring });
  }

  assert.equal(nanVerts, 0, 'Zero NaN/Infinity vertices allowed');
  assert.ok(meshCount > 5500, `Expected rich architectural, parking, gate, court & site geometry (>5500 sub-parts), got ${meshCount}`);
  assert.ok(EXTRA_TREES.length >= 220, `Expected dense multi-layer urban forest & corridor trees (>=220), got ${EXTRA_TREES.length}`);
});

test('Anandamaya concave tower roofs stay strictly inside parapet via safeRoofBox (>= 2.0 m margin)', () => {
  const { pts2, bMap } = loadExtract();
  const orient = (rings) => rings.map((rg) => {
    let a = 0;
    for (let i = 0; i < rg.length; i++) {
      const p = rg[i], q = rg[(i + 1) % rg.length];
      a += p[0] * q[1] - q[0] * p[1];
    }
    return a < 0 ? [...rg].reverse() : rg;
  });
  for (const id of ['w655783619', 'w655783618']) {
    const rec = bMap.get(id);
    assert.ok(rec?.r?.[0], `Missing OSM ring for ${id}`);
    const ring = orient(rec.r.map(pts2))[0];
    const sb = safeRoofBox(ring, { maxW: 24, maxD: 24, minW: 4.0, minD: 3.2, margin: 2.2 });
    assert.ok(sb, `safeRoofBox must resolve a valid inscribed MEP yard on ${id}`);
    for (const [su, sv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const wx = sb.cx + sb.ux * (su * sb.pw * 0.5) + sb.vx * (sv * sb.pd * 0.5);
      const wz = sb.cz + sb.uz * (su * sb.pw * 0.5) + sb.vz * (sv * sb.pd * 0.5);
      assert.equal(pointInRing(wx, wz, ring), true, `${id} MEP corner must lie inside footprint polygon`);
      const dEdge = distToRingBoundary(wx, wz, ring);
      assert.ok(dEdge >= 2.0, `${id} MEP corner clearance must be >= 2.0 m, got ${dEdge.toFixed(2)} m`);
    }
  }
});

test('Road-encroachment setback pushes w482155871 strictly behind Jalan Setiabudi Barat curb while preserving area', () => {
  const { pts2, bMap, rList } = loadExtract();
  const mathCtx = {};
  initMath(mathCtx);
  const { PL, areaR, centroid } = mathCtx;
  const ROADS = rList
    .filter((r) => r.p && r.p.length >= 4)
    .map((r) => ({ r, pl: new PL(pts2(r.p)) }));
  const roadIntel = getRoadCorridorIntel({ ROADS });
  const rec = bMap.get('w482155871');
  assert.ok(rec?.r?.[0], 'Missing w482155871 in jakpus.json.gz');
  let pts = pts2(rec.r[0]);
  if (areaR(pts) < 0) pts.reverse();
  const cPt = centroid(pts);

  /* Confirm raw OSM polygon originally overlaps Jalan Setiabudi Barat (w487637907) */
  let rawMinClr = Infinity;
  for (const [vx, vz] of pts) {
    const h = roadIntel.queryGroundRoad(vx, vz, { driveOnly: true, excludeService: true, maxDist: 6.0 });
    if (h && h.edgeClearance < rawMinClr) rawMinClr = h.edgeClearance;
  }
  assert.ok(rawMinClr < 0, `Expected raw w482155871 to overlap road asphalt (<0 m), got ${rawMinClr.toFixed(2)} m`);

  /* Run exact 2-pass setback algorithm from osm-buildings.js */
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < pts.length; i++) {
      const [vx, vz] = pts[i];
      const hit = roadIntel.queryGroundRoad(vx, vz, { driveOnly: true, excludeService: true, maxDist: 4.0 });
      if (!hit || hit.hw < 2.4 || hit.edgeClearance >= 1.25) continue;
      let nx = hit.nx, nz = hit.nz;
      if ((cPt[0] - hit.projX) * nx + (cPt[1] - hit.projZ) * nz < 0) { nx = -nx; nz = -nz; }
      pts[i] = [hit.projX + nx * (hit.hw + 1.35), hit.projZ + nz * (hit.hw + 1.35)];
    }
  }
  for (const [vx, vz] of pts) {
    const h = roadIntel.queryGroundRoad(vx, vz, { driveOnly: true, excludeService: true, maxDist: 6.0 });
    if (h && h.hw >= 2.4) {
      assert.ok(h.edgeClearance >= 1.25, `Post-setback vertex must clear road curb by >= 1.25 m, got ${h.edgeClearance.toFixed(2)} m`);
    }
  }
  assert.ok(Math.abs(areaR(pts)) >= 50, `Post-setback house w482155871 must preserve livable footprint (>=50 m²), got ${Math.abs(areaR(pts)).toFixed(1)} m²`);
});
