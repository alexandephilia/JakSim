import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import * as THREE from 'three';
import { createRoadCorridorIndex } from '../src/world/road-corridor-intel.js';
import { createGeoAuditSession, auditGeometryTopology } from '../src/world/arch/geo-audit.js';
import { SENAYAN_CITY_ZONE_CURATION, initSenayanCityZone } from '../src/world/landmarks/senayan-city-zone.js';
import {
  SENAYAN_CITY_NO_TREE_RECTS,
  SENCY_ROOF_ZONES,
  THE_SPACE_PLAZA,
  KALI_GROGOL_BRIDGES,
  SIMPRUG_MEDIAN_SPINE,
} from '../src/world/landmarks/senayan-city-zone-plan.js';
import { SENAYAN_GBK_DPR_CURATION } from '../src/world/landmarks/senayan-gbk-dpr.js';
import { SENAYAN_SUDIRMAN_CURATION } from '../src/world/landmarks/senayan-sudirman-detail.js';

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
  const waters = [];
  for (const d of raw.slice(1)) {
    if (d.k === 'b') {
      const r = Array.isArray(d.r?.[0]) ? pts2(d.r[0]) : pts2(d.r || []);
      let sx = 0, sz = 0;
      for (const [x, z] of r) { sx += x; sz += z; }
      blds.set(d.id, { id: d.id, ring: r, cx: sx / r.length, cz: sz / r.length });
    } else if (d.k === 'r') {
      roads.push({ ...d, pts: pts2(d.p || []) });
    } else if (d.k === 'w') {
      waters.push(d);
    }
  }
  return { blds, roads, waters, pts2 };
}

test('SENAYAN_CITY_ZONE_CURATION: all 25 IDs exist in jakpus.json.gz, own: true, zero duplicates, wired cleanly', () => {
  const { blds } = loadExtract();
  const ids = Object.keys(SENAYAN_CITY_ZONE_CURATION);
  assert.equal(ids.length, 25, `Expected 25 curated surrounding buildings, got ${ids.length}`);
  for (const id of ids) {
    assert.ok(blds.has(id), `Missing OSM extract footprint for ${id}`);
    assert.equal(SENAYAN_CITY_ZONE_CURATION[id].own, true, `${id} must set own: true`);
    assert.equal(SENAYAN_GBK_DPR_CURATION[id], undefined, `${id} collides with SENAYAN_GBK_DPR_CURATION`);
    assert.equal(SENAYAN_SUDIRMAN_CURATION[id], undefined, `${id} collides with SENAYAN_SUDIRMAN_CURATION`);
  }
  const osmBldSrc = fs.readFileSync('src/world/buildings/osm-buildings.js', 'utf8');
  const stage1Src = fs.readFileSync('src/world/landmarks/stage1-south.js', 'utf8');
  const treesSrc = fs.readFileSync('src/world/vegetation/trees-wind-bakes.js', 'utf8');
  assert.match(osmBldSrc, /SENAYAN_CITY_ZONE_CURATION/, 'osm-buildings.js must import and spread SENAYAN_CITY_ZONE_CURATION');
  assert.match(stage1Src, /initSenayanCityZone/, 'stage1-south.js must invoke initSenayanCityZone');
  assert.match(treesSrc, /SENAYAN_CITY_NO_TREE_RECTS/, 'trees-wind-bakes.js must enforce Stage-0 SENAYAN_CITY_NO_TREE_RECTS');
});

test('Senayan City precinct enforces zero Math.random, zero new patch() keys, zero duplicate medians, and TRUE 3D signage', () => {
  const zoneSrc = fs.readFileSync('src/world/landmarks/senayan-city-zone.js', 'utf8');
  const planSrc = fs.readFileSync('src/world/landmarks/senayan-city-zone-plan.js', 'utf8');
  const jakselSrc = fs.readFileSync('src/world/landmarks/jaksel-iconic-venues.js', 'utf8');
  const gbkSrc = fs.readFileSync('src/world/landmarks/senayan-gbk-dpr.js', 'utf8');

  for (const [name, src] of [['senayan-city-zone.js', zoneSrc], ['senayan-city-zone-plan.js', planSrc]]) {
    const codeOnly = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    assert.equal(codeOnly.includes('Math.random('), false, `${name} must not call Math.random()`);
    assert.equal(/\bpatch\s*\(/.test(codeOnly), false, `${name} must not introduce new literal patch() shader keys`);
  }
  assert.equal(jakselSrc.includes('2A-EXT) CORK&SCREW / PANIN TOWER EXECUTIVE VALET'), false, 'Fabricated valet lot over The Space must remain deleted');
  assert.equal(jakselSrc.includes('mS0 = [-3468.0, 4951.5]'), false, 'Duplicate Jl. Simprug Golf II median in jaksel-iconic-venues.js must remain deleted');
  assert.equal(gbkSrc.includes("put3DText(LMK, mat3dSenSilver, 'BINUS UNIVERSITY'"), true, 'BINUS JWC must use TRUE 3D channel lettering');
  assert.equal(gbkSrc.includes("put3DText(LMK, mat3dSenGold, 'UNIVERSITAS MOESTOPO'"), true, 'Universitas Moestopo must use TRUE 3D channel lettering');
  assert.equal(zoneSrc.includes("put3DText(LMK, matWhite, 'PINTAR'"), true, 'Pintar Campus must use TRUE 3D channel lettering');
  assert.equal(SENAYAN_CITY_NO_TREE_RECTS.length, 5);
  assert.equal(THE_SPACE_PLAZA.sails.length, 3);
  assert.equal(KALI_GROGOL_BRIDGES.length, 2);
  assert.ok(SENCY_ROOF_ZONES.cinemaXxi && SENCY_ROOF_ZONES.ovalDome && SENCY_ROOF_ZONES.chillerYard);
});

test('Jl. Simprug Golf II median spine clears every live OSM carriageway (with mutation proof against legacy inverted slope)', () => {
  const { roads } = loadExtract();
  const roadIdx = createRoadCorridorIndex(roads);
  let minCurClr = Infinity;
  let minLegacyClr = Infinity;
  for (let x = SIMPRUG_MEDIAN_SPINE.xStart + 3; x <= SIMPRUG_MEDIAN_SPINE.xEnd - 3; x += 4.0) {
    const zCur = SIMPRUG_MEDIAN_SPINE.zAt(x);
    const clr = roadIdx.minGroundEdgeClearance(x, zCur);
    if (clr < minCurClr) minCurClr = clr;
    assert.ok(clr >= 2.5, `Simprug median spine at (${x.toFixed(1)}, ${zCur.toFixed(1)}) too close to road: clr=${clr.toFixed(2)} m`);
    const zLegacy = 4954.2 - ((x + 3452) / 156) * 2.2;
    const lClr = roadIdx.minGroundEdgeClearance(x, zLegacy);
    if (lClr < minLegacyClr) minLegacyClr = lClr;
  }
  assert.ok(minCurClr > minLegacyClr + 3.0, `True OSM median centerline (${minCurClr.toFixed(2)}m) must vastly outperform legacy inverted slope (${minLegacyClr.toFixed(2)}m)`);
});

test('initSenayanCityZone builds all 25 buildings + The Space + Kali Grogol bridges + streetscape with 0 topology defects & safe tree species', () => {
  const prevWin = globalThis.window;
  globalThis.window = globalThis.window || {};
  try {
    const { blds, roads, waters, pts2 } = loadExtract();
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
    const hollowParapet = (ring, y0, y1, _o, wallT) => ext([ring, [...safeInset(ring, wallT)].reverse()], y0, y1);
    const polyLimasan = (ring, y0, h) => ext([ring], y0, y0 + h);
    const hip = (fr, u0, u1, v0, v1, y0, y1) => box(fr, (u0 + u1) * 0.5, (v0 + v1) * 0.5, y0, u1 - u0, y1 - y0, v1 - v0);
    const dummyMat = () => new THREE.MeshStandardMaterial();
    const session = createGeoAuditSession();
    const detCbs = new Map();
    const ctx = {
      LK: { frame, hip, safeInset, hollowParapet, polyLimasan },
      LMK: {
        put(_mat, g, fid) {
          session.record(g, { id: `scz_${session.parts.length}`, fid, role: 'building' });
        },
      },
      REC: { w: waters }, ROADS: roads, pts2,
      addDet: (id, cb) => detCbs.set(id, cb),
      addFeat: () => 1,
      archGlassPBR: (m) => m, archSolidPBR: (m) => m,
      box, cyl, edges, ext,
      goldM: dummyMat(), matAndesite: dummyMat(), matCoolGrey: dummyMat(), matCourtBlue: dummyMat(),
      matCourtGreen: dummyMat(), matCyanGlass: dummyMat(), matDarkCharc: dummyMat(), matLeafD: dummyMat(),
      matLeafL: dummyMat(), matPadel: dummyMat(), matSolar: dummyMat(), matTerra: dummyMat(),
      matWhiteClean: dummyMat(), spbuBlu: dummyMat(), spbuRed: dummyMat(), spbuYel: dummyMat(),
      stoneLM: dummyMat(), tileM: dummyMat(), w1SkyGlass: dummyMat(), woodLM: dummyMat(),
      state: {},
    };

    initSenayanCityZone(ctx);
    assert.equal(detCbs.size, 25, 'All 25 curated surrounding buildings must register addDet callbacks');
    for (const [id, cb] of detCbs) {
      const b = blds.get(id);
      assert.ok(b, `Missing footprint for ${id}`);
      cb({ fid: 1, cx: b.cx, cz: b.cz, ring: b.ring });
    }
    assert.ok(session.parts.length >= 1200, `Expected >=1200 audited parts in Senayan City zone, got ${session.parts.length}`);
    const defects = auditGeometryTopology(session.parts);
    assert.equal(defects.length, 0, `Senayan City zone topology defects: ${JSON.stringify(defects.slice(0, 5))}`);

    // Banned wide jungle species (trembesi=1, beringin=6, trembesi_agung=10, flamboyan=14) must NEVER appear on narrow Senayan City side streets!
    const bannedSidewalkSp = new Set([1, 6, 10, 14]);
    const stage1No = ctx.CUSTOM_NO_TREE_RECTS || [];
    let liveTrees = 0;
    for (const t of (ctx.state.EXTRA_TREES || [])) {
      assert.equal(bannedSidewalkSp.has(t[2]), false, `Banned wide jungle species ${t[2]} placed at (${t[0]}, ${t[1]})`);
      const blocked = stage1No.some(([x0, x1, z0, z1]) => t[0] >= x0 && t[0] <= x1 && t[1] >= z0 && t[1] <= z1);
      if (!blocked) liveTrees++;
    }
    assert.ok(liveTrees >= 20, `Curated Stage-1 street/riparian trees must NOT be suppressed by ctx.CUSTOM_NO_TREE_RECTS (live=${liveTrees})`);
  } finally {
    globalThis.window = prevWin;
  }
});
