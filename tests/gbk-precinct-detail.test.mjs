import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import * as THREE from 'three';
import { createGeoAuditSession, auditGeometryTopology } from '../src/world/arch/geo-audit.js';
import {
  GBK_PRECINCT_CURATION,
  initGbkPrecinctDetail,
} from '../src/world/landmarks/gbk-precinct-detail.js';
import {
  GBK_GATES,
  GBK_PRECINCT_NIGHT_LAMPS,
  GBK_PRECINCT_NO_TREE_RECTS,
  GBK_WAYFINDING_TOTEMS,
  SUGBK_SIBLING_EXCLUSION,
} from '../src/world/landmarks/gbk-precinct-plan.js';
import { SENAYAN_GBK_DPR_CURATION } from '../src/world/landmarks/senayan-gbk-dpr.js';
import { SENAYAN_CITY_ZONE_CURATION } from '../src/world/landmarks/senayan-city-zone.js';
import { SENAYAN_PRECINCT_CURATION } from '../src/world/landmarks/senayan-precinct-detail.js';
import { SENAYAN_OUTER_RING_CURATION } from '../src/world/landmarks/senayan-outer-ring.js';
import { SENAYAN_SUDIRMAN_CURATION } from '../src/world/landmarks/senayan-sudirman-detail.js';
import { DPR_SENAYAN_PALMERAH_CURATION } from '../src/world/landmarks/dpr-senayan-palmerah-blocks.js';
import { SEMANGGI_QUADRANT_CURATION } from '../src/world/landmarks/semanggi-quadrant.js';

function loadExtract() {
  const raw = JSON.parse(zlib.gunzipSync(fs.readFileSync('public/data/jakpus.json.gz')));
  const Qd = raw[0].q;
  const pts2 = (a) => {
    const o = [];
    for (let i = 0; i < a.length; i += 2) o.push([a[i] * Qd, a[i + 1] * Qd]);
    return o;
  };
  const blds = new Map();
  const REC = { b: [], r: [], a: [] };
  for (const d of raw.slice(1)) {
    if (d.k === 'b') {
      REC.b.push(d);
      const r = Array.isArray(d.r?.[0]) ? pts2(d.r[0]) : pts2(d.r || []);
      let sx = 0, sz = 0;
      for (const [x, z] of r) { sx += x; sz += z; }
      blds.set(d.id, { id: d.id, ring: r, cx: sx / r.length, cz: sz / r.length });
    } else if (d.k === 'r') {
      REC.r.push(d);
    } else if (d.k === 'a') {
      REC.a.push(d);
    }
  }
  return { blds, REC, pts2 };
}

test('GBK_PRECINCT_CURATION: all 22 IDs exist, own: true, zero ownership collisions, wired & regression-locked', () => {
  const { blds } = loadExtract();
  const ids = Object.keys(GBK_PRECINCT_CURATION);
  assert.equal(ids.length, 22, `Expected 22 GBK precinct buildings, got ${ids.length}`);

  const siblingMaps = [
    ['SENAYAN_GBK_DPR_CURATION', SENAYAN_GBK_DPR_CURATION],
    ['SENAYAN_CITY_ZONE_CURATION', SENAYAN_CITY_ZONE_CURATION],
    ['SENAYAN_PRECINCT_CURATION', SENAYAN_PRECINCT_CURATION],
    ['SENAYAN_OUTER_RING_CURATION', SENAYAN_OUTER_RING_CURATION],
    ['SENAYAN_SUDIRMAN_CURATION', SENAYAN_SUDIRMAN_CURATION],
    ['DPR_SENAYAN_PALMERAH_CURATION', DPR_SENAYAN_PALMERAH_CURATION],
    ['SEMANGGI_QUADRANT_CURATION', SEMANGGI_QUADRANT_CURATION],
  ];

  const gbkSrc = fs.readFileSync('src/world/landmarks/gbk-precinct-detail.js', 'utf8');
  for (const id of ids) {
    assert.ok(blds.has(id), `Missing OSM extract footprint for ${id}`);
    assert.equal(GBK_PRECINCT_CURATION[id].own, true, `${id} must set own: true`);
    for (const [mapName, mapObj] of siblingMaps) {
      assert.equal(mapObj[id], undefined, `${id} collides with ${mapName}`);
    }
    assert.ok(
      gbkSrc.includes(`'${id}'`) || gbkSrc.includes(`"${id}"`),
      `gbk-precinct-detail.js must register addDet builder for ${id}`,
    );
  }

  // Determinism & zero new literal patch() keys
  const codeOnly = gbkSrc.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  assert.equal(codeOnly.includes('Math.random('), false, 'gbk-precinct-detail.js must not call Math.random()');
  assert.equal(/\bpatch\s*\(/.test(codeOnly), false, 'gbk-precinct-detail.js must not introduce new literal patch() keys');

  // Plan sanity
  assert.equal(GBK_GATES.length, 12, 'Must define all 12 GBK gates (Pintu 1-12)');
  assert.equal(GBK_WAYFINDING_TOTEMS.length, 14, 'Must define 14 GBK wayfinding totems');
  assert.ok(GBK_PRECINCT_NO_TREE_RECTS.length >= 16, 'Must define GBK Stage-0 no-tree rects');
  assert.ok(GBK_PRECINCT_NIGHT_LAMPS.length >= 65, 'Must define GBK night LMAP pools');

  // True 3D architectural signage presence
  for (const sign of [
    "'ON YOUR RIGHT'",
    "'LOCKER PLAZA TENGGARA'",
    "'PINTU 10'",
    // Pintu 6 is identified on its separate entrance blade, not by lettering on the stone towers.
    // The photographed portal and public walk are tested geometrically in gbk-pintu6.test.mjs.
    "'FOOD COURT GBK'",
    "'LANGIT SENAYAN'",
    "'LAPANGAN PANAHAN GBK'",
    "'LAPANGAN HOKI GBK'",
    "'TOKO KOPI TUKU'",
    "'MUSHOLA'",
    "'GBK'",
  ]) {
    assert.equal(gbkSrc.includes(sign), true, `Missing 3D signage ${sign} in gbk-precinct-detail.js`);
  }

  // Wiring & 4 Forensic Bug Regression Locks
  const groundSrc   = fs.readFileSync('src/world/ground.js', 'utf8');
  const envDetSrc   = fs.readFileSync('src/world/streetscape/jaksel-env-details.js', 'utf8');
  const venuesSrc   = fs.readFileSync('src/world/landmarks/jaksel-iconic-venues.js', 'utf8');
  const osmBldSrc   = fs.readFileSync('src/world/buildings/osm-buildings.js', 'utf8');
  const stage1Src   = fs.readFileSync('src/world/landmarks/stage1-south.js', 'utf8');
  const treesSrc    = fs.readFileSync('src/world/vegetation/trees-wind-bakes.js', 'utf8');

  assert.match(groundSrc, /\[\s*-3240,\s*4010,\s*-2080,\s*4440\s*\]/, 'ground.js FLAT_BOXES must flatten GBK South');
  assert.match(groundSrc, /\[\s*-2300,\s*3520,\s*-2080,\s*4030\s*\]/, 'ground.js FLAT_BOXES must flatten GBK East');
  assert.doesNotMatch(envDetSrc, /cx:\s*-2410,\s*cz:\s*3745/, 'jaksel-env-details.js must not place Parkir Timur inside Stadion Akuatik');
  assert.doesNotMatch(envDetSrc, /\[\s*-2552,\s*3762\b/, 'jaksel-env-details.js must not dump fake rotated gbkCourts on Plaza Timur');
  assert.doesNotMatch(venuesSrc, /frame\(-2568\.0,\s*4052\.0/, 'jaksel-iconic-venues.js must not place floating Toko Kopi Tuku on Plaza Tenggara lawn');
  assert.match(osmBldSrc, /GBK_PRECINCT_CURATION/, 'osm-buildings.js must spread GBK_PRECINCT_CURATION');
  assert.match(stage1Src, /initGbkPrecinctDetail/, 'stage1-south.js must invoke initGbkPrecinctDetail');
  assert.match(treesSrc, /GBK_PRECINCT_NO_TREE_RECTS/, 'trees-wind-bakes.js must wire GBK_PRECINCT_NO_TREE_RECTS');
  assert.match(treesSrc, /GBK_PRECINCT_NIGHT_LAMPS/, 'trees-wind-bakes.js must wire GBK_PRECINCT_NIGHT_LAMPS');
});

test('initGbkPrecinctDetail builds all 22 buildings + precinct with 0 topology defects, 0 SUGBK sibling intrusions & safe tree species', () => {
  const prevWin = globalThis.window;
  globalThis.window = globalThis.window || {};
  try {
    const { blds, REC, pts2 } = loadExtract();
    const frame = (cx, cz, a) => {
      const u = [Math.cos(a), Math.sin(a)], v = [-u[1], u[0]];
      return { cx, cz, a, u, v, ry: -a, P: (du, dv) => [cx + u[0] * du + v[0] * dv, cz + u[1] * du + v[1] * dv] };
    };
    const box = (fr, du, dv, y0, lu, h, lv) => {
      const [x, z] = fr.P(du, dv);
      return new THREE.BoxGeometry(lu, h, lv).rotateY(fr.ry).translate(x, y0 + h * 0.5, z);
    };
    const cyl = (x, z, y0, h, r0, r1, seg = 12) => new THREE.CylinderGeometry(r1, r0, h, seg).translate(x, y0 + h * 0.5, z);
    const hip = (fr, u0, u1, v0, v1, ye, yr) => {
      const du = (u0 + u1) * 0.5, dv = (v0 + v1) * 0.5, wU = Math.max(0.2, u1 - u0), wV = Math.max(0.2, v1 - v0);
      const h = Math.max(0.2, yr - ye);
      const g = new THREE.ConeGeometry(Math.hypot(wU, wV) * 0.5, h, 4);
      g.rotateY(Math.PI * 0.25 + fr.ry);
      const [x, z] = fr.P(du, dv);
      g.translate(x, ye + h * 0.5, z);
      return g;
    };
    const orient = (rings) => rings;
    const safeInset = (ring, d) => ring;
    const hollowParapet = () => new THREE.BoxGeometry(1, 1, 1);

    const session = createGeoAuditSession();
    const geometries = [];
    const LMK = {
      put: (_mat, geo, fid) => {
        assert.ok(geo && geo.attributes && geo.attributes.position, 'LMK.put received invalid geometry');
        geometries.push(geo);
        session.record(geo, { id: `gbk_${session.parts.length}`, fid, role: 'building' });
      },
    };
    const registered = new Set();
    const callbacks = [];
    const ctx = {
      LK: { frame, hip, safeInset, hollowParapet },
      LMK,
      LMK_DETAIL: [],
      REC,
      pts2,
      orient,
      box,
      cyl,
      edges: () => [],
      ext: (rings, y0, y1) => {
        const sh = new THREE.Shape(rings[0].map((p) => new THREE.Vector2(p[0], -p[1])));
        rings.slice(1).forEach((h) => sh.holes.push(new THREE.Path(h.map((p) => new THREE.Vector2(p[0], -p[1])))));
        return new THREE.ExtrudeGeometry(sh, { depth: y1 - y0, bevelEnabled: false, curveSegments: 1 }).rotateX(-Math.PI * 0.5).translate(0, y0, 0);
      },
      addFeat: () => 1,
      addDet: (id, fn) => {
        assert.equal(registered.has(id), false, `Duplicate addDet registration for ${id}`);
        registered.add(id);
        callbacks.push([id, fn]);
      },
      archSolidPBR: (m) => m,
      archGlassPBR: (m) => m,
      matAndesite: new THREE.MeshStandardMaterial(),
      matTerra: new THREE.MeshStandardMaterial(),
      matWhiteClean: new THREE.MeshStandardMaterial(),
      spireM: new THREE.MeshStandardMaterial(),
      stoneLM: new THREE.MeshStandardMaterial(),
      woodLM: new THREE.MeshStandardMaterial(),
      state: { EXTRA_TREES: [] },
    };

    initGbkPrecinctDetail(ctx);

    // Every curated ID must be registered 1:1 with addDet
    const curatedIds = Object.keys(GBK_PRECINCT_CURATION);
    assert.equal(registered.size, curatedIds.length, `Expected ${curatedIds.length} addDet builders, got ${registered.size}`);
    for (const id of curatedIds) {
      assert.ok(registered.has(id), `Curated ID ${id} missing addDet callback`);
    }

    // Invoke every building builder against real OSM polygons
    for (const [id, fn] of callbacks) {
      const b = blds.get(id);
      assert.ok(b, `Missing OSM record for ${id}`);
      fn({ fid: 1, cx: b.cx, cz: b.cz, ring: b.ring });
    }

    assert.ok(geometries.length >= 600, `Expected rich GBK precinct geometry (>= 600 parts), got ${geometries.length}`);

    // Zero topology defects + zero SUGBK sibling ellipse intrusions across EVERY emitted vertex
    const topoDefects = auditGeometryTopology(session.parts);
    assert.equal(topoDefects.length, 0, `Expected 0 topology defects across all GBK precinct meshes, got ${JSON.stringify(topoDefects.slice(0, 5))}`);
    let siblingIntrusions = 0;
    const { cx: scx, cz: scz, rx: srx, rz: srz } = SUGBK_SIBLING_EXCLUSION;
    for (let i = 0; i < geometries.length; i++) {
      const g = geometries[i];
      const pos = g.attributes.position;
      for (let v = 0; v < pos.count; v++) {
        const vx = pos.getX(v), vz = pos.getZ(v);
        const dx = (vx - scx) / srx, dz = (vz - scz) / srz;
        if (dx * dx + dz * dz < 0.98) siblingIntrusions++;
      }
    }
    assert.equal(siblingIntrusions, 0, `Expected 0 vertices intruding into SUGBK sibling ellipse, got ${siblingIntrusions}`);

    // Safe compact Stage-1 tree species only (3=glodokan, 8=palem, 11=ketapang_tier, 13=tabebuya)
    const allowedSpecies = new Set([3, 8, 11, 13]);
    assert.ok(ctx.state.EXTRA_TREES.length > 0, 'Expected curated compact Stage-1 GBK trees');
    for (const tr of ctx.state.EXTRA_TREES) {
      assert.ok(allowedSpecies.has(tr[2]), `Unsafe wide tree species ${tr[2]} placed at (${tr[0]}, ${tr[1]})`);
    }
  } finally {
    if (prevWin === undefined) delete globalThis.window;
    else globalThis.window = prevWin;
  }
});
