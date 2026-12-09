import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import * as THREE from 'three';
import { createGeoAuditSession, auditGeometryTopology } from '../src/world/arch/geo-audit.js';
import {
  SENAYAN_PRECINCT_CURATION,
  initSenayanPrecinctDetail,
} from '../src/world/landmarks/senayan-precinct-detail.js';
import {
  SENAYAN_PRECINCT_NO_TREE_RECTS,
  SENAYAN_PRECINCT_NIGHT_LAMPS,
  PINTU_SATU_SPINE,
  CITIUS_GATEWAY_ARCH,
  SENAYAN_INTERNAL_CORRIDORS,
  SENAYAN_PARKING_LOT_ZONES,
  SENAYAN_SURFACE_PARKING_LOTS,
} from '../src/world/landmarks/senayan-precinct-plan.js';
import { SENAYAN_GBK_DPR_CURATION } from '../src/world/landmarks/senayan-gbk-dpr.js';
import { SENAYAN_SUDIRMAN_CURATION } from '../src/world/landmarks/senayan-sudirman-detail.js';
import { SENAYAN_CITY_ZONE_CURATION } from '../src/world/landmarks/senayan-city-zone.js';
import { DPR_SENAYAN_PALMERAH_CURATION } from '../src/world/landmarks/dpr-senayan-palmerah-blocks.js';

function loadExtract() {
  const raw = JSON.parse(zlib.gunzipSync(fs.readFileSync('public/data/jakpus.json.gz')));
  const Qd = raw[0].q;
  const pts2 = (a) => {
    const o = [];
    for (let i = 0; i < a.length; i += 2) o.push([a[i] * Qd, a[i + 1] * Qd]);
    return o;
  };
  const blds = new Map();
  const rawBlds = [];
  const rawRoads = [];
  const roads = [];
  for (const d of raw.slice(1)) {
    if (d.k === 'b') {
      rawBlds.push(d);
      const r = Array.isArray(d.r?.[0]) ? pts2(d.r[0]) : pts2(d.r || []);
      let sx = 0, sz = 0;
      for (const [x, z] of r) { sx += x; sz += z; }
      blds.set(d.id, { id: d.id, ring: r, cx: sx / r.length, cz: sz / r.length });
    } else if (d.k === 'r') {
      rawRoads.push(d);
      roads.push({ ...d, pts: pts2(d.p || []) });
    }
  }
  return { blds, rawBlds, rawRoads, roads, pts2 };
}

test('SENAYAN_PRECINCT_CURATION: all 12 IDs exist in jakpus.json.gz, own: true, zero duplicates, wired cleanly', () => {
  const { blds } = loadExtract();
  const ids = Object.keys(SENAYAN_PRECINCT_CURATION);
  assert.equal(ids.length, 12, `Expected 12 curated Senayan precinct buildings, got ${ids.length}`);
  for (const id of ids) {
    assert.ok(blds.has(id), `Missing OSM extract footprint for ${id}`);
    assert.equal(SENAYAN_PRECINCT_CURATION[id].own, true, `${id} must set own: true`);
    assert.equal(SENAYAN_GBK_DPR_CURATION[id], undefined, `${id} collides with SENAYAN_GBK_DPR_CURATION`);
    assert.equal(SENAYAN_SUDIRMAN_CURATION[id], undefined, `${id} collides with SENAYAN_SUDIRMAN_CURATION`);
    assert.equal(SENAYAN_CITY_ZONE_CURATION[id], undefined, `${id} collides with SENAYAN_CITY_ZONE_CURATION`);
    assert.equal(DPR_SENAYAN_PALMERAH_CURATION[id], undefined, `${id} collides with DPR_SENAYAN_PALMERAH_CURATION`);
  }
  const osmBldSrc = fs.readFileSync('src/world/buildings/osm-buildings.js', 'utf8');
  const stage1Src = fs.readFileSync('src/world/landmarks/stage1-south.js', 'utf8');
  const treesSrc = fs.readFileSync('src/world/vegetation/trees-wind-bakes.js', 'utf8');
  assert.match(osmBldSrc, /SENAYAN_PRECINCT_CURATION/, 'osm-buildings.js must import and spread SENAYAN_PRECINCT_CURATION');
  assert.match(stage1Src, /initSenayanPrecinctDetail/, 'stage1-south.js must invoke initSenayanPrecinctDetail');
  assert.match(treesSrc, /SENAYAN_PRECINCT_NO_TREE_RECTS/, 'trees-wind-bakes.js must enforce Stage-0 SENAYAN_PRECINCT_NO_TREE_RECTS');
  assert.match(treesSrc, /SENAYAN_PRECINCT_NIGHT_LAMPS/, 'trees-wind-bakes.js must bake SENAYAN_PRECINCT_NIGHT_LAMPS into LMAP');
});

test('Senayan precinct enforces zero Math.random, zero new patch() keys, zero primitive Fairmont spheres, and TRUE 3D signage across all landmarks', () => {
  const detSrc = fs.readFileSync('src/world/landmarks/senayan-precinct-detail.js', 'utf8');
  const planSrc = fs.readFileSync('src/world/landmarks/senayan-precinct-plan.js', 'utf8');
  const gbkSrc = fs.readFileSync('src/world/landmarks/senayan-gbk-dpr.js', 'utf8');
  const jakselSrc = fs.readFileSync('src/world/landmarks/jaksel-iconic-venues.js', 'utf8');
  const sudSrc = fs.readFileSync('src/world/landmarks/senayan-sudirman-detail.js', 'utf8');

  for (const [name, src] of [['senayan-precinct-detail.js', detSrc], ['senayan-precinct-plan.js', planSrc]]) {
    const codeOnly = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    assert.equal(codeOnly.includes('Math.random('), false, `${name} must not call Math.random()`);
    assert.equal(/\bpatch\s*\(/.test(codeOnly), false, `${name} must not introduce new literal patch() shader keys`);
  }

  // Zero flat PNG logos left on SPARK, Mulia, Fairmont, Arcadia, Panin, FX Sudirman!
  for (const deadVar of ['logoMulia', 'logoFairmont', 'logoFairmontLight', 'logoPanin', 'logoSpark', 'logoFx', 'signArcadia']) {
    assert.equal(gbkSrc.includes(deadVar), false, `Flat logo texture ${deadVar} must be purged from senayan-gbk-dpr.js`);
  }
  // Zero primitive Fairmont Dodecahedron lollipop trees!
  assert.equal(gbkSrc.includes('new THREE.DodecahedronGeometry(1.75'), false, 'Fairmont primitive lollipop Dodecahedron trees must remain deleted');
  // Zero duplicate unowned wrappers left in jaksel-iconic-venues.js!
  assert.equal(jakselSrc.includes("id === 'w119772921'"), false, 'Duplicate w119772921 wrapper in jaksel-iconic-venues.js must stay removed');
  assert.equal(jakselSrc.includes("id === 'w119772934'"), false, 'Duplicate w119772934 wrapper in jaksel-iconic-venues.js must stay removed');
  assert.equal(jakselSrc.includes("id === 'w155110240'"), false, 'Duplicate w155110240 wrapper in jaksel-iconic-venues.js must stay removed');

  // Verify TRUE 3D lettering & signature landmarks across modules
  assert.equal(detSrc.includes("'CITIUS ALTIUS FORTIUS'"), true, 'Jl. Pintu Satu CITIUS ALTIUS FORTIUS arch must use 3D lettering');
  assert.equal(detSrc.includes("'ARTOTEL GELORA SENAYAN'"), true, 'ARTOTEL Gelora Senayan must use 3D lettering');
  assert.equal(detSrc.includes("'MASJID AL-BINA'"), true, 'Masjid Al-Bina must use 3D lettering');
  assert.equal(detSrc.includes("'PPK GBK'"), true, 'PPK GBK must use 3D lettering');
  assert.equal(gbkSrc.includes("'SENAYAN PARK'"), true, 'SPARK must use 3D SENAYAN PARK lettering');
  assert.equal(gbkSrc.includes("'MULIA'"), true, 'Hotel Mulia must use 3D MULIA lettering');
  assert.equal(gbkSrc.includes("'FAIRMONT JAKARTA'"), true, 'Fairmont Jakarta must use 3D FAIRMONT JAKARTA lettering');
  assert.equal(gbkSrc.includes("'ARCADIA'"), true, 'Plaza Senayan Arcadia must use 3D ARCADIA lettering');
  assert.equal(gbkSrc.includes("'PANIN BANK'"), true, 'Panin Bank Senayan / Center must use 3D PANIN BANK lettering');
  assert.equal(gbkSrc.includes('put3DFxSudirmanMark('), true, 'FX Sudirman must use sculpted 3D put3DFxSudirmanMark brand emblem proud of columns');
  assert.equal(detSrc.includes('hitsPublicRoad('), true, 'Senayan parking lots must enforce systemic public carriageway & busway clearance');
  assert.equal(detSrc.includes('SPARK_EAST_LOT_POLY'), true, 'SPARK East lot must clip stalls inside real OSM polygon w839639781');
  assert.equal(sudSrc.includes("'GEDUNG SERBAGUNA'"), true, 'Gedung Serbaguna must use 3D GEDUNG SERBAGUNA lettering');

  assert.equal(SENAYAN_PRECINCT_NO_TREE_RECTS.length, 11);
  assert.ok(SENAYAN_PRECINCT_NIGHT_LAMPS.length >= 130, `Expected >=130 night LMAP lamps, got ${SENAYAN_PRECINCT_NIGHT_LAMPS.length}`);
  assert.equal(SENAYAN_PARKING_LOT_ZONES.length, 5);
  assert.ok(PINTU_SATU_SPINE && CITIUS_GATEWAY_ARCH);
  assert.ok(Object.keys(SENAYAN_INTERNAL_CORRIDORS).length >= 6);
  assert.ok(SENAYAN_SURFACE_PARKING_LOTS.length >= 4);
});

test('initSenayanPrecinctDetail builds all 12 buildings + CITIUS arch + Jl. Pintu Satu + 4 parking lots + night lighting with 0 topology defects & safe tree species', () => {
  const prevWin = globalThis.window;
  globalThis.window = globalThis.window || {};
  try {
    const { blds, rawBlds, rawRoads, roads, pts2 } = loadExtract();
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
          session.record(g, { id: `sp_${session.parts.length}`, fid, role: 'building' });
        },
      },
      ROADS: roads,
      REC: { b: rawBlds, r: rawRoads },
      pts2,
      addDet: (id, cb) => detCbs.set(id, cb),
      addFeat: () => 1,
      archGlassPBR: (m) => m, archSolidPBR: (m) => m,
      box, cyl, edges, ext,
      goldM: dummyMat(), matAndesite: dummyMat(), matCoolGrey: dummyMat(), matCourtBlue: dummyMat(),
      matCourtGreen: dummyMat(), matCyanGlass: dummyMat(), matDarkCharc: dummyMat(), matLeafD: dummyMat(),
      matLeafL: dummyMat(), matPadel: dummyMat(), matSolar: dummyMat(), matTerra: dummyMat(),
      matWhiteClean: dummyMat(), spbuBlu: dummyMat(), spbuRed: dummyMat(), spbuYel: dummyMat(),
      spireM: dummyMat(), stoneLM: dummyMat(), tileM: dummyMat(), w1SkyGlass: dummyMat(), woodLM: dummyMat(),
      state: {},
    };

    initSenayanPrecinctDetail(ctx);
    assert.equal(detCbs.size, 12, 'All 12 curated Senayan precinct buildings must register addDet callbacks');
    for (const [id, cb] of detCbs) {
      const b = blds.get(id);
      assert.ok(b, `Missing footprint for ${id}`);
      cb({ fid: 1, cx: b.cx, cz: b.cz, ring: b.ring });
    }
    assert.ok(session.parts.length >= 1800, `Expected >=1800 audited parts in Senayan precinct detail, got ${session.parts.length}`);
    const defects = auditGeometryTopology(session.parts);
    assert.equal(defects.length, 0, `Senayan precinct topology defects: ${JSON.stringify(defects.slice(0, 5))}`);

    const bannedSidewalkSp = new Set([1, 6, 10, 14]);
    const stage1No = ctx.CUSTOM_NO_TREE_RECTS || [];
    let liveTrees = 0;
    for (const t of (ctx.state.EXTRA_TREES || [])) {
      assert.equal(bannedSidewalkSp.has(t[2]), false, `Banned wide jungle species ${t[2]} placed at (${t[0]}, ${t[1]})`);
      const blocked = stage1No.some(([x0, x1, z0, z1]) => t[0] >= x0 && t[0] <= x1 && t[1] >= z0 && t[1] <= z1);
      if (!blocked) liveTrees++;
    }
    assert.ok(liveTrees >= 25, `Curated Stage-1 Senayan precinct trees must NOT be suppressed (live=${liveTrees})`);
  } finally {
    globalThis.window = prevWin;
  }
});
