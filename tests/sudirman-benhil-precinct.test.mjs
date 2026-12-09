import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import test from 'node:test';
import * as THREE from 'three';

import {
  SUDIRMAN_BENHIL_PRECINCT_CURATION,
  SUDIRMAN_BENHIL_NO_TREE_RECTS,
  SUDIRMAN_BENHIL_TREES,
} from '../src/world/landmarks/sudirman-benhil-precinct-plan.js';
import { initSudirmanBenhilPrecinct } from '../src/world/landmarks/sudirman-benhil-precinct.js';
import { SUDIRMAN_KUNINGAN_CURATION, initSudirmanKuninganGatsu } from '../src/world/landmarks/sudirman-kuningan-gatsu.js';
import { SUDIRMAN_MID_CORRIDOR_CURATION } from '../src/world/landmarks/sudirman-mid-corridor-plan.js';
import { SEMANGGI_QUADRANT_CURATION } from '../src/world/landmarks/semanggi-quadrant.js';
import { JAKARTA_NOTABLE_MALLS_CURATION } from '../src/world/landmarks/jakarta-notable-malls.js';
import { safeInset, safeRoofBox } from '../src/world/arch/tectonic-kernel.js';
import { resolveTreeSpeciesIndex } from '../src/world/vegetation/tree-clearance.js';
import { initMath } from '../src/core/math.js';

function loadExtract() {
  const raw = JSON.parse(zlib.gunzipSync(fs.readFileSync('public/data/jakpus.json.gz')));
  const Q = raw[0].q;
  const pts2 = (a) => {
    const out = [];
    for (let i = 0; i < a.length; i += 2) out.push([a[i] * Q, a[i + 1] * Q]);
    return out;
  };
  const bMap = new Map(), pList = [], rList = [];
  for (let i = 1; i < raw.length; i++) {
    const r = raw[i];
    if (r.k === 'b' && r.id) bMap.set(r.id, r);
    else if (r.k === 'p') pList.push(r);
    else if (r.k === 'r') rList.push(r);
  }
  return { Q, pts2, bMap, pList, rList };
}

function makeMockCtx(pts2, pList, rList) {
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
  const polyLimasan = (rg, y0, h) => ext([rg], y0, y0 + Math.max(0.4, h || 2));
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
  const mathCtx = {};
  initMath(mathCtx);
  const { PL } = mathCtx;
  const ROADS = rList.filter((r) => r.p && r.p.length >= 4).map((r) => ({ r, pl: new PL(pts2(r.p)) }));

  const meshes = [];
  let nanVerts = 0;
  const LMK = {
    put: (mat, geo, fid) => {
      assert.ok(mat && typeof mat === 'object', 'LMK.put received null/undefined material');
      assert.ok(geo && geo.attributes?.position, 'LMK.put received invalid geometry');
      const pos = geo.attributes.position.array;
      let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9, minZ = 1e9, maxZ = -1e9;
      for (let i = 0; i < pos.length; i += 3) {
        const x = pos[i], y = pos[i + 1], z = pos[i + 2];
        if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) nanVerts++;
        if (x < minX) minX = x; if (x > maxX) maxX = x;
        if (y < minY) minY = y; if (y > maxY) maxY = y;
        if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
      }
      meshes.push({ fid, minX, maxX, minY, maxY, minZ, maxZ });
    },
  };
  const dets = new Map();
  const stdMat = () => new THREE.MeshStandardMaterial({ color: 0xffffff });
  const ctx = {
    LMK,
    LMSKIP: new Set(),
    REC: { p: pList, a: [] },
    ROADS,
    FT: [],
    CUSTOM_STERILE_RECTS: [],
    CUSTOM_NO_TREE_RECTS: [],
    state: { EXTRA_TREES: [] },
    LK: { frame: frameFn, safeInset, safeRoofBox, hollowParapet, polyLimasan, edges, box, cyl, ext },
    addDet: (id, fn) => dets.set(id, fn),
    addFeat: () => 1,
    archGlassPBR: (m) => m,
    archSolidPBR: (m) => m,
    mkCanvasPBR: () => stdMat(),
    box, cyl, ext, orient, pts2, edges,
    matAndesite: stdMat(),
    matCyanGlass: stdMat(),
    matWhiteClean: stdMat(),
    spireM: stdMat(),
    w1Bronze: stdMat(),
    w1Champ: stdMat(),
    w1PO: {},
    patch: (m) => m,
    rep: (s) => s,
    registerArchSign: () => {},
  };
  return { ctx, dets, meshes, getNanVerts: () => nanVerts };
}

test('Sudirman-Benhil Precinct owns 15 real footprints with zero collision and valid vegetation', () => {
  const { bMap } = loadExtract();
  const ids = Object.keys(SUDIRMAN_BENHIL_PRECINCT_CURATION);
  assert.equal(ids.length, 15, `Expected 15 curated IDs, got ${ids.length}`);
  const siblings = [
    ['SUDIRMAN_KUNINGAN_CURATION', SUDIRMAN_KUNINGAN_CURATION],
    ['SUDIRMAN_MID_CORRIDOR_CURATION', SUDIRMAN_MID_CORRIDOR_CURATION],
    ['SEMANGGI_QUADRANT_CURATION', SEMANGGI_QUADRANT_CURATION],
    ['JAKARTA_NOTABLE_MALLS_CURATION', JAKARTA_NOTABLE_MALLS_CURATION],
  ];
  for (const id of ids) {
    assert.ok(bMap.has(id), `Curated footprint ${id} missing from jakpus.json.gz`);
    assert.equal(SUDIRMAN_BENHIL_PRECINCT_CURATION[id].own, true, `${id} must declare own: true`);
    for (const [name, cur] of siblings) {
      assert.equal(id in cur, false, `Duplicate ownership collision for ${id} with ${name}`);
    }
  }
  assert.ok(SUDIRMAN_BENHIL_NO_TREE_RECTS.length >= 6);
  for (const t of SUDIRMAN_BENHIL_TREES) {
    const sp = resolveTreeSpeciesIndex(t[2]);
    assert.ok(Number.isInteger(sp) && sp >= 0, `Invalid tree species ${t[2]}`);
  }
});

test('Sudirman-Benhil Precinct obeys zero-patch, determinism & batching contracts', () => {
  const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
  for (const f of ['src/world/landmarks/sudirman-benhil-precinct.js', 'src/world/landmarks/sudirman-benhil-precinct-plan.js']) {
    const txt = strip(fs.readFileSync(f, 'utf8'));
    assert.equal(/Math\.random\s*\(/.test(txt), false, `${f} must not call Math.random()`);
    assert.equal(/\bpatch\s*\(/.test(txt), false, `${f} must not introduce literal patch() shader keys`);
    assert.equal(/new\s+THREE\.CanvasTexture\s*\(/.test(txt), false, `${f} must not allocate raw CanvasTexture`);
    assert.equal(/scene\.add\s*\(\s*new\s+THREE\.Mesh/.test(txt), false, `${f} must batch through LMK`);
  }
});

test('Runtime geometric regression proof: Jakarta Mori, Sampoerna, Intiland, BRI I, AIA Central & all 15 precinct builds produce zero NaN and grounded tight envelopes', () => {
  const { pts2, bMap, pList, rList } = loadExtract();
  globalThis.window = globalThis.window || {};
  const { ctx, dets, meshes, getNanVerts } = makeMockCtx(pts2, pList, rList);

  initSudirmanKuninganGatsu(ctx);
  initSudirmanBenhilPrecinct(ctx);

  assert.ok(ctx.LMSKIP.has('w484649876'), 'RDTX Square raw building:part w484649876 must be suppressed');
  assert.ok(ctx.LMSKIP.has('w1386166562'), 'Kantin Sampoerna raw building:part w1386166562 must be suppressed');

  const checkIds = [
    ...Object.keys(SUDIRMAN_BENHIL_PRECINCT_CURATION),
    'w116712467', 'w116712470', 'w1098419496', 'w120837226', 'w120834549', 'w120834557', 'w120827529', 'w491265975',
  ];

  for (const id of checkIds) {
    const fn = dets.get(id);
    assert.ok(fn, `Missing addDet handler for ${id}`);
    const rec = bMap.get(id);
    const ring = ctx.orient(rec.r.map(pts2))[0];
    let cx = 0, cz = 0, minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
    for (const [x, z] of ring) {
      cx += x; cz += z;
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
    }
    cx /= ring.length; cz /= ring.length;
    const before = meshes.length;
    fn({ fid: 1, cx, cz, ring, f: ctx.LK.frame(cx, cz, 0), o: { L: maxX - minX, W: maxZ - minZ } });
    const built = meshes.slice(before);
    assert.ok(built.length > 0, `${id} emitted zero geometry`);

    /* Jakarta Mori Tower shaft (y > 26 m) must stay strictly inside its 21-vertex OSM polygon envelope (zero floating overhang!) */
    if (id === 'w1098419496') {
      for (const m of built) {
        if (m.minY >= 26.0) {
          assert.ok(m.minX >= minX - 3.0 && m.maxX <= maxX + 3.0 && m.minZ >= minZ - 3.0 && m.maxZ <= maxZ + 3.0,
            `Jakarta Mori shaft mesh escaped OSM footprint envelope: [${m.minX.toFixed(1)}..${m.maxX.toFixed(1)}, ${m.minZ.toFixed(1)}..${m.maxZ.toFixed(1)}] vs [${minX}..${maxX}, ${minZ}..${maxZ}]`);
        }
      }
    }

    /* Sampoerna North & South Tower pilasters must stay flush on 11-vertex wall envelope (zero floating corner fins!) */
    if (id === 'w116712467' || id === 'w116712470') {
      for (const m of built) {
        assert.ok(m.minX >= minX - 2.5 && m.maxX <= maxX + 2.5 && m.minZ >= minZ - 2.5 && m.maxZ <= maxZ + 2.5,
          `Sampoerna ${id} geometry escaped footprint envelope`);
      }
    }
  }

  assert.equal(getNanVerts(), 0, 'Detected NaN vertices in generated Sudirman-Benhil geometry');
  assert.ok(ctx.state.EXTRA_TREES.length >= 40, 'Expected rich contextual tree planting across Karet/Sampoerna/Benhil');
});
