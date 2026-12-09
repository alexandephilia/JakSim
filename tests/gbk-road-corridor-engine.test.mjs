import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import * as THREE from 'three';
import { createGeoAuditSession, auditGeometryTopology } from '../src/world/arch/geo-audit.js';
import {
  smoothAndResamplePolyline,
  buildCurvedStripGeo,
  initGbkRoadCorridorEngine,
} from '../src/world/landmarks/gbk-road-corridor-engine.js';
import { SUGBK_SIBLING_EXCLUSION } from '../src/world/landmarks/gbk-precinct-plan.js';
import { SENAYAN_PRECINCT_NO_TREE_RECTS } from '../src/world/landmarks/senayan-precinct-plan.js';
import { initGbkPrecinctDetail } from '../src/world/landmarks/gbk-precinct-detail.js';

function loadExtract() {
  const raw = JSON.parse(zlib.gunzipSync(fs.readFileSync('public/data/jakpus.json.gz')));
  const Qd = raw[0].q;
  const pts2 = (a) => {
    const o = [];
    for (let i = 0; i < a.length; i += 2) o.push([a[i] * Qd, a[i + 1] * Qd]);
    return o;
  };
  const REC = { b: [], r: [], a: [] };
  const blds = new Map();
  for (const d of raw.slice(1)) {
    if (d.k === 'b') {
      REC.b.push(d);
      const r = Array.isArray(d.r?.[0]) ? pts2(d.r[0]) : pts2(d.r || []);
      let sx = 0, sz = 0;
      for (const [x, z] of r) { sx += x; sz += z; }
      blds.set(d.id, { id: d.id, fid: 1, ring: r, cx: sx / r.length, cz: sz / r.length });
    } else if (d.k === 'r') {
      REC.r.push(d);
    } else if (d.k === 'a') {
      REC.a.push(d);
    }
  }
  return { REC, blds, pts2 };
}

test('gbk-road-corridor-engine: hygiene, wiring, curved strip math & Taman Kota Stage-0 tree preservation', () => {
  const src = fs.readFileSync('src/world/landmarks/gbk-road-corridor-engine.js', 'utf8');
  const stage1Src = fs.readFileSync('src/world/landmarks/stage1-south.js', 'utf8');
  const codeOnly = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  assert.equal(codeOnly.includes('Math.random('), false, 'gbk-road-corridor-engine.js must not call Math.random()');
  assert.equal(/\bpatch\s*\(/.test(codeOnly), false, 'gbk-road-corridor-engine.js must not add new literal patch() keys');
  assert.match(stage1Src, /initGbkRoadCorridorEngine/, 'stage1-south.js must invoke initGbkRoadCorridorEngine');

  // Verify Taman Kota GBK center (-2620, 4202) & South circular plaza (-2630, 4304) are NOT nuked by SENAYAN_PRECINCT_NO_TREE_RECTS!
  for (const [tx, tz] of [[-2620, 4202], [-2630, 4304], [-2580, 4355], [-2920, 4155]]) {
    const nuked = SENAYAN_PRECINCT_NO_TREE_RECTS.some(([x0, x1, z0, z1]) => tx >= x0 && tx <= x1 && tz >= z0 && tz <= z1);
    assert.equal(nuked, false, `Taman Kota / GBK park point (${tx}, ${tz}) must NOT be suppressed by SENAYAN_PRECINCT_NO_TREE_RECTS`);
  }

  // Unit-verify Chaikin smoother & outward-normal curved ribbon builder
  const sm = smoothAndResamplePolyline([[0, 0], [10, 0], [10, 10]], 2.0);
  assert.ok(sm.length >= 10, `Expected smooth resampled corner (>= 10 pts), got ${sm.length}`);
  const gStrip = buildCurvedStripGeo(sm, 1.0, 2.5, 0.0, 0.30);
  assert.ok(gStrip && gStrip.attributes.position.count >= 120, 'Curved strip geometry must emit watertight mesh');
  const nrm = gStrip.attributes.normal;
  let upNormals = 0;
  for (let i = 0; i < nrm.count; i++) {
    if (nrm.getY(i) > 0.9) upNormals++;
  }
  assert.ok(upNormals >= 20, `Curved strip top faces must point strictly upward (+Y), got ${upNormals}`);
});

test('initGbkRoadCorridorEngine follows curved OSM GBK roads with 0 topology defects, 0 SUGBK intrusions & 0 carriageway overlaps on Pintu Satu S-bend', () => {
  const prevWin = globalThis.window;
  globalThis.window = globalThis.window || {};
  try {
    const { REC, blds, pts2 } = loadExtract();
    const frame = (cx, cz, a) => {
      const u = [Math.cos(a), Math.sin(a)], v = [-u[1], u[0]];
      return { cx, cz, a, u, v, ry: -a, P: (du, dv) => [cx + u[0] * du + v[0] * dv, cz + u[1] * du + v[1] * dv] };
    };
    const box = (fr, du, dv, y0, lu, h, lv) => {
      const [x, z] = fr.P(du, dv);
      return new THREE.BoxGeometry(lu, h, lv).rotateY(fr.ry).translate(x, y0 + h * 0.5, z);
    };
    const cyl = (x, z, y0, h, r0, r1, seg = 12) => new THREE.CylinderGeometry(r1, r0, h, seg).translate(x, y0 + h * 0.5, z);

    const session = createGeoAuditSession();
    const geos = [];
    const LMK = {
      put: (_mat, geo, fid) => {
        assert.ok(geo && geo.attributes && geo.attributes.position, 'LMK.put received invalid geometry');
        geos.push(geo);
        session.record(geo, { id: `grc_${session.parts.length}`, fid, role: 'streetscape' });
      },
    };
    const ctx = {
      LK: { frame },
      LMK,
      REC,
      pts2,
      box,
      cyl,
      archSolidPBR: (m) => m,
      archGlassPBR: (m) => m,
      state: { EXTRA_TREES: [] },
    };

    initGbkRoadCorridorEngine(ctx);

    assert.ok(geos.length >= 600, `Expected rich whole-GBK curved streetscape (>= 600 parts), got ${geos.length}`);
    const defects = auditGeometryTopology(session.parts);
    assert.equal(defects.length, 0, `Expected 0 topology defects in curved road engine, got ${JSON.stringify(defects.slice(0, 5))}`);

    // Build exact segment checker for the critical Jl. Pintu Satu S-bend (w1109613970, w652304278) & ARTOTEL service lane (w403720913)!
    const criticalIds = new Set(['w1109613970', 'w652304278', 'w403720913']);
    const critSegs = [];
    for (const r of REC.r) {
      if (!criticalIds.has(r.id) || !r.p) continue;
      const pts = pts2(r.p);
      const hw = ((r.w || 4.5) * 0.5) - 0.35; // strict inner carriageway core (leaves gutter drain grate outside!)
      for (let i = 0; i + 1 < pts.length; i++) {
        critSegs.push([pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], hw]);
      }
    }
    assert.ok(critSegs.length >= 15, 'Expected Jl. Pintu Satu S-bend & ARTOTEL service lane segments');

    let siblingIntrusions = 0;
    let sBendCarriagewayIntrusions = 0;
    const { cx: scx, cz: scz, rx: srx, rz: srz } = SUGBK_SIBLING_EXCLUSION;
    for (const geo of geos) {
      const pos = geo.attributes.position;
      for (let v = 0; v < pos.count; v++) {
        const vx = pos.getX(v), vy = pos.getY(v), vz = pos.getZ(v);
        const dxS = (vx - scx) / srx, dzS = (vz - scz) / srz;
        if (dxS * dxS + dzS * dzS < 0.98) siblingIntrusions++;
        // Check vehicle-envelope streetscape parts (curbs/fences/shelters/sidewalks/poles, 0.25 < y < 5.5 m) never intrude into S-bend or ARTOTEL driveway asphalt!
        // (Overhead PJU luminaire arms at y >= 7.3 m intentionally cantilever over the lane above vehicle clearance.)
        if (vy > 0.25 && vy < 5.5 && vx > -2780 && vx < -2620 && vz > 4280 && vz < 4430) {
          for (let s = 0; s < critSegs.length; s++) {
            const [ax, az, bx, bz, hw] = critSegs[s];
            const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
            const t = Math.max(0, Math.min(1, ((vx - ax) * dx + (vz - az) * dz) / l2));
            const d = Math.hypot(vx - (ax + dx * t), vz - (az + dz * t));
            if (d < hw) { sBendCarriagewayIntrusions++; break; }
          }
        }
      }
    }
    assert.equal(siblingIntrusions, 0, `Expected 0 SUGBK sibling intrusions, got ${siblingIntrusions}`);
    assert.equal(sBendCarriagewayIntrusions, 0, `Expected 0 curved streetscape vertices intruding into Jl. Pintu Satu S-bend / ARTOTEL driveway asphalt, got ${sBendCarriagewayIntrusions}`);

    // Verify Taman Kota GBK (`w403720826`) receives dense road-cleared urban forest groves from initGbkPrecinctDetail!
    const ext = (rings, y0, y1) => {
      const sh = new THREE.Shape(rings[0].map((p) => new THREE.Vector2(p[0], -p[1])));
      rings.slice(1).forEach((h) => sh.holes.push(new THREE.Path(h.map((p) => new THREE.Vector2(p[0], -p[1])))));
      return new THREE.ExtrudeGeometry(sh, { depth: y1 - y0, bevelEnabled: false, curveSegments: 1 }).rotateX(-Math.PI * 0.5).translate(0, y0, 0);
    };
    const orient = (rings) => rings;
    const edges = (ring, minL = 0) => {
      const out = [];
      for (let i = 0; i < ring.length; i++) {
        const a = ring[i], b = ring[(i + 1) % ring.length], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz);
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
    const hip = (fr, u0, u1, v0, v1, y0, y1) => box(fr, (u0 + u1) * 0.5, (v0 + v1) * 0.5, y0, u1 - u0, y1 - y0, v1 - v0);
    const hollowParapet = (ring, y0, y1, _o, wallT) => ext([ring, [...safeInset(ring, wallT)].reverse()], y0, y1);
    const dummyMat = () => new THREE.MeshStandardMaterial();
    const pCtx = {
      LK: { frame, hip, safeInset, hollowParapet },
      LMK: { put: () => {} },
      LMK_DETAIL: [],
      REC,
      addDet: () => {},
      addFeat: () => {},
      archGlassPBR: (m) => m,
      archSolidPBR: (m) => m,
      box, cyl, edges, ext, orient, pts2,
      matAndesite: dummyMat(), matTerra: dummyMat(), matWhiteClean: dummyMat(),
      spireM: dummyMat(), stoneLM: dummyMat(), woodLM: dummyMat(),
      state: { EXTRA_TREES: [] },
    };
    initGbkPrecinctDetail(pCtx);
    const tamanTrees = pCtx.state.EXTRA_TREES.filter(([x, z]) => x > -2745 && x < -2480 && z > 4050 && z < 4395);
    assert.ok(tamanTrees.length >= 100, `Expected >= 100 curated urban forest trees in Taman Kota GBK, got ${tamanTrees.length}`);
    void blds;
  } finally {
    if (prevWin === undefined) delete globalThis.window;
    else globalThis.window = prevWin;
  }
});
