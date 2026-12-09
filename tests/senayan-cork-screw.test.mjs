import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import * as THREE from 'three';
import { createRoadCorridorIndex } from '../src/world/road-corridor-intel.js';
import { createGeoAuditSession, auditGeometryTopology } from '../src/world/arch/geo-audit.js';
import { put3DCorkScrewMark } from '../src/world/landmarks/text-3d.js';
import { initJakselIconicVenues } from '../src/world/landmarks/jaksel-iconic-venues.js';
import { SENAYAN_GBK_DPR_CURATION } from '../src/world/landmarks/senayan-gbk-dpr.js';

function loadExtract() {
  const raw = JSON.parse(zlib.gunzipSync(fs.readFileSync('public/data/jakpus.json.gz')));
  const Qd = raw[0].q;
  const pts2 = (a) => {
    const o = [];
    for (let i = 0; i < a.length; i += 2) o.push([a[i] * Qd, a[i + 1] * Qd]);
    return o;
  };
  const blds = new Map();
  const roads = [];
  for (const d of raw.slice(1)) {
    if (d.k === 'b') {
      const r = Array.isArray(d.r?.[0]) ? pts2(d.r[0]) : pts2(d.r || []);
      blds.set(d.id, r);
    } else if (d.k === 'r') {
      roads.push({ ...d, pts: pts2(d.p || []) });
    }
  }
  return { blds, roads };
}

test('put3DCorkScrewMark emits beveled 3D polo horse-rider emblem, mirrored Я, COUNTRY CLUB, and framed plaque with 0 topology defects', () => {
  const session = createGeoAuditSession('cork-screw-mark');
  const geos = [];
  const LMK = {
    put: (mat, geo) => {
      geos.push({ mat, geo });
      session.record(geo, 'cork_mark', mat);
    },
  };
  const matGold = new THREE.MeshStandardMaterial({ color: 0xc9a24c });
  const matWhite = new THREE.MeshStandardMaterial({ color: 0xf4f4f4 });
  const matBlack = new THREE.MeshStandardMaterial({ color: 0x222222 });

  // 1) Wall-mounted brass crest (reception dark-brick wall)
  const wWall = put3DCorkScrewMark(LMK, matGold, null, null, -3263.95, 1.72, 4688.0, 1, 0, 0.42, 0.07, 42);
  assert.ok(wWall > 2.5 && wWall < 6.0, `Expected wall wordmark width 2.5..6m, got ${wWall.toFixed(2)}m`);
  const wallCount = geos.length;
  assert.ok(wallCount >= 18, `Expected >=18 meshes (horse+rider+lance+flag+CORK&SCЯEW+COUNTRY CLUB), got ${wallCount}`);

  // 2) Freestanding white-plaque matte-black framed garden monument sign
  const wSign = put3DCorkScrewMark(LMK, matBlack, matWhite, matBlack, -3259.55, 0.48, 4680.5, 1, 0, 0.36, 0.06, 42);
  assert.ok(wSign > 2.0 && wSign < 5.0, `Expected garden sign width 2..5m, got ${wSign.toFixed(2)}m`);
  assert.ok(geos.length >= wallCount + 20, 'Framed monument must emit back plaque + hollow frame + full emblem & lettering');

  const defects = auditGeometryTopology(session.parts);
  assert.equal(defects.length, 0, `put3DCorkScrewMark topology defects: ${JSON.stringify(defects.slice(0, 5))}`);

  let totalTris = 0;
  for (const { geo } of geos) {
    const pos = geo.getAttribute('position');
    totalTris += geo.index ? geo.index.count / 3 : pos.count / 3;
  }
  assert.ok(totalTris > 600, `Expected rich 3D emblem + lettering (>600 tris), got ${totalTris}`);
});

test('Cork & Screw, The MAJ Clubhouse, Real Roundabout, Parking Islands, and Senayan Avenue Gate clear every live OSM road', () => {
  const { blds, roads } = loadExtract();
  assert.ok(blds.has('w493602953'), 'Cork & Screw Country Club w493602953 must exist in OSM extract');
  assert.ok(blds.has('w228318358'), 'The MAJ Senayan Clubhouse w228318358 must exist in OSM extract');
  assert.equal(SENAYAN_GBK_DPR_CURATION.w493602953.own, true);
  assert.equal(SENAYAN_GBK_DPR_CURATION.w228318358.own, true);

  const roadIdx = createRoadCorridorIndex(roads);
  const groundedAnchors = [
    ['Cork East Coffered Vestibule', -3261.2, 4688.0, 2.0],
    ['Cork Freestanding Garden Sign', -3257.8, 4681.2, 2.0],
    ['Cork NW Pool Island Center', -3299.5, 4662.5, 2.0],
    ['Cork NW Pool Island W-End', -3308.5, 4662.5, 1.5],
    ['Cork NW Pool Island E-End', -3290.5, 4662.5, 1.5],
    ['Cork Black Steel Portal Frame W', -3307.5, 4681.4, 1.0],
    ['Cork Black Steel Portal Frame E', -3290.0, 4681.4, 1.0],
    ['Cork East Valet Court N', -3272.8, 4628.0, 2.0],
    ['Cork East Valet Court S', -3272.8, 4650.0, 2.0],
    ['Cork Valet Podium', -3266.8, 4650.5, 1.5],
    ['MAJ Octagonal Rotunda', -3368.5, 4517.5, 5.0],
    ['MAJ Porte-Cochere North Col', -3359.5, 4533.9, 1.5],
    ['MAJ Porte-Cochere South Col', -3359.5, 4543.1, 1.5],
    ['MAJ Real Roundabout Fountain', -3348.5, 4538.5, 3.0],
    ['MAJ Parking Island W', -3306.5, 4522.0, 2.0],
    ['MAJ Parking Island C', -3289.8, 4522.0, 2.0],
    ['MAJ Parking Island E', -3273.8, 4522.0, 1.5],
    ['Senayan Avenue Gate Monolith', -3261.5, 4555.2, 2.5],
    ['Senayan Avenue Gate North Pier', -3261.5, 4545.2, 1.5],
    ['Senayan Avenue Gate South Pier', -3261.5, 4565.2, 1.5],
    ['Midaz Lakeside Pavilion', -3356.0, 4695.0, 5.0],
    ['Water-Lily Pond Center', -3340.0, 4650.0, 5.0],
  ];

  for (const [label, x, z, minClr] of groundedAnchors) {
    const clr = roadIdx.minGroundEdgeClearance(x, z);
    assert.ok(clr >= minClr, `${label} (${x}, ${z}) clearance ${clr.toFixed(2)}m < required ${minClr}m`);
  }

  // Mutation proof: legacy fabricated pool deck (-3317.8, 4680.8) sat straight on top of OSM road w776648954!
  const legacyPoolClr = roadIdx.minGroundEdgeClearance(-3317.8, 4680.8);
  assert.ok(legacyPoolClr < 2.0, `Expected legacy pool deck (-3317.8, 4680.8) to collide/crowd live road, got ${legacyPoolClr.toFixed(2)}m`);
});

test('Cork & Screw and MAJ precinct ban legacy flat decals, fake bridge, misplaced roundabout, and Math.random()', () => {
  const src = fs.readFileSync('src/world/landmarks/jaksel-iconic-venues.js', 'utf8');
  const codeOnly = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  assert.equal(codeOnly.includes('Math.random('), false, 'jaksel-iconic-venues.js must never call Math.random()');
  assert.equal(codeOnly.includes("'corkScrewSign'"), false, 'Legacy flat corkScrewSign decal must remain deleted');
  assert.equal(codeOnly.includes("'theMajGolfSign'"), false, 'Legacy flat theMajGolfSign decal must remain deleted');
  assert.equal(codeOnly.includes("'senGolfGateSign'"), false, 'Legacy flat senGolfGateSign decal must remain deleted');
  assert.equal(codeOnly.includes('const fBrG ='), false, 'Fabricated pond bridge fBrG must remain deleted');
  assert.equal(codeOnly.includes('cyl(-3316.0, 4522.0'), false, 'Misplaced fake MAJ roundabout (-3316, 4522) must remain deleted');
  assert.equal(codeOnly.includes('put3DCorkScrewMark('), true, 'Cork & Screw must use TRUE 3D sculpted put3DCorkScrewMark');
  assert.equal(codeOnly.includes("'SENAYAN NATIONAL GOLF CLUB'"), true, 'The MAJ Clubhouse must emit TRUE 3D SENAYAN NATIONAL GOLF CLUB text');
  assert.equal(codeOnly.includes("'SENAYAN'"), true, 'Main gate must emit TRUE 3D SENAYAN AVENUE text');
  assert.equal(codeOnly.includes('putStripedParasol('), true, 'Cork & Screw pool must emit 8-sector striped octagonal parasols');
});

test('initJakselIconicVenues executes cleanly without TDZ/runtime errors and emits valid geometry for Cork & Screw + MAJ + Senayan Avenue Gate', () => {
  const prevWin = globalThis.window;
  globalThis.window = globalThis.window || {};
  try {
    const raw = JSON.parse(zlib.gunzipSync(fs.readFileSync('public/data/jakpus.json.gz')));
    const Qd = raw[0].q;
    const pts2 = (a) => {
      const o = [];
      for (let i = 0; i < a.length; i += 2) o.push([a[i] * Qd, a[i + 1] * Qd]);
      return o;
    };
    const recB = [], recA = [], recR = [];
    for (const d of raw.slice(1)) {
      if (d.k === 'b' && (d.id === 'w493602953' || d.id === 'w228318358' || d.id === 'w1516167271')) recB.push(d);
      else if (d.k === 'a' && (d.id?.startsWith('w403736') || d.id?.startsWith('w475898') || d.id === 'w504950093')) recA.push(d);
      else if (d.k === 'r' && (d.id === 'w403736638' || d.id === 'w403736639')) recR.push(d);
    }
    const frame = (cx, cz, a) => {
      const u = [Math.cos(a), Math.sin(a)], v = [-u[1], u[0]];
      return { cx, cz, a, u, v, ry: -a, P: (du, dv) => [cx + u[0] * du + v[0] * dv, cz + u[1] * du + v[1] * dv] };
    };
    const box = (fr, du, dv, y0, lu, h, lv) => {
      const [x, z] = fr.P(du, dv);
      return new THREE.BoxGeometry(lu, h, lv).rotateY(fr.ry).translate(x, y0 + h * 0.5, z);
    };
    const cyl = (x, z, y0, h, r0, r1, seg = 12) => new THREE.CylinderGeometry(r1, r0, h, seg).translate(x, y0 + h * 0.5, z);
    const ext = (rings, y0, y1) => {
      const sh = new THREE.Shape(rings[0].map((p) => new THREE.Vector2(p[0], -p[1])));
      rings.slice(1).forEach((h) => sh.holes.push(new THREE.Path(h.map((p) => new THREE.Vector2(p[0], -p[1])))));
      return new THREE.ExtrudeGeometry(sh, { depth: y1 - y0, bevelEnabled: false, curveSegments: 1 }).rotateX(-Math.PI * 0.5).translate(0, y0, 0);
    };
    const orient = (rings) => rings.map((r) => {
      let a = 0;
      for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; a += p[0] * (-q[1]) - q[0] * (-p[1]); }
      return a < 0 ? [...r].reverse() : r;
    });
    const edges = (ring, minL = 0) => {
      const out = [];
      for (let i = 0; i < ring.length; i++) {
        const a = ring[i], b = ring[(i + 1) % ring.length];
        const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz);
        if (l < minL) continue;
        out.push({ a, b, l, fr: frame(a[0], a[1], Math.atan2(dz, dx)), n: [dz / l, -dx / l] });
      }
      return out;
    };
    const safeInset = (ring, d) => {
      let sx = 0, sz = 0;
      for (const p of ring) { sx += p[0]; sz += p[1]; }
      sx /= ring.length; sz /= ring.length;
      return ring.map((p) => {
        const dx = p[0] - sx, dz = p[1] - sz, L = Math.hypot(dx, dz) || 1;
        return [p[0] - (dx / L) * Math.min(d, L * 0.4), p[1] - (dz / L) * Math.min(d, L * 0.4)];
      });
    };
    const obbOf = (ring) => {
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      for (const [x, z] of ring) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; }
      return { cx: (x0 + x1) * 0.5, cz: (z0 + z1) * 0.5, L: Math.max(1, x1 - x0), W: Math.max(1, z1 - z0), a: 0 };
    };
    const polyLimasan = (ring, y0, h) => ext([ring], y0, y0 + h);
    const hollowParapet = (ring, y0, y1, _o, t) => ext([ring, [...safeInset(ring, t)].reverse()], y0, y1);
    const session = createGeoAuditSession('cork-maj-runtime');
    let corkParts = 0, majParts = 0;
    const LMK = {
      put: (mat, geo, fid = -1) => {
        if (fid === 493) { corkParts++; session.record(geo, 'cork', mat); }
        else if (fid === 228) { majParts++; session.record(geo, 'maj', mat); }
      },
    };
    const stubMat = new THREE.MeshStandardMaterial({ color: 0x888888 });
    const ctx = {
      LK: { frame, hollowParapet, polyLimasan, safeInset },
      LMK, REC: { b: recB, a: recA, r: recR },
      B_FID: new Map([['w493602953', 493], ['w228318358', 228]]),
      WORLD_ANCHORS: { seats: [] },
      state: { TREEDATA: [], EXTRA_TREES: [] },
      archGlassPBR: (m) => m, archSolidPBR: (m) => m, patch: (m) => m, rep: (s) => s,
      mkArchSign: () => new THREE.MeshStandardMaterial(), putArchSign: () => {},
      box, cyl, edges, ext, obbOf, orient, pts2,
      lbGlow: stubMat, matAndesite: stubMat, matWhiteClean: stubMat, spbuBlu: stubMat,
      spbuYel: stubMat, stoneLM: stubMat, w1Bronze: stubMat, w1Champ: stubMat,
      w1PO: {}, w1Pool: stubMat, w1SkyGlass: stubMat, woodLM: stubMat,
    };
    initJakselIconicVenues(ctx);
    assert.ok(corkParts >= 240, `Expected >=240 Cork & Screw parts, got ${corkParts}`);
    assert.ok(majParts >= 200, `Expected >=200 MAJ + Senayan Avenue Gate parts, got ${majParts}`);
    const defects = auditGeometryTopology(session.parts);
    assert.equal(defects.length, 0, `Cork & Screw / MAJ runtime topology defects: ${JSON.stringify(defects.slice(0, 5))}`);
  } finally {
    if (prevWin === undefined) delete globalThis.window;
  }
});
