import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import * as THREE from 'three';
import { createGeoAuditSession, auditGeometryTopology } from '../src/world/arch/geo-audit.js';
import {
  OVERRIDDEN_GBK_VENUE_IDS,
  initGbkVenuesDetail,
} from '../src/world/landmarks/gbk-venues-detail.js';
import { SUGBK_SIBLING_EXCLUSION } from '../src/world/landmarks/gbk-precinct-plan.js';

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
      blds.set(d.id, { id: d.id, fid: 1, ring: r, cx: sx / r.length, cz: sz / r.length });
    } else if (d.k === 'r') {
      REC.r.push(d);
    } else if (d.k === 'a') {
      REC.a.push(d);
    }
  }
  return { blds, REC, pts2 };
}

test('gbk-venues-detail: module hygiene, sibling SUGBK preservation, & stage1-south override hook', () => {
  assert.equal(OVERRIDDEN_GBK_VENUE_IDS.size, 4);
  assert.equal(OVERRIDDEN_GBK_VENUE_IDS.has('r9474954'), false, 'SUGBK r9474954 MUST NEVER be overridden (sibling lane!)');
  for (const id of ['r10398135', 'w153303501', 'r20307851', 'w679209750']) {
    assert.equal(OVERRIDDEN_GBK_VENUE_IDS.has(id), true, `Expected ${id} in OVERRIDDEN_GBK_VENUE_IDS`);
  }

  const venueSrc  = fs.readFileSync('src/world/landmarks/gbk-venues-detail.js', 'utf8');
  const stage1Src = fs.readFileSync('src/world/landmarks/stage1-south.js', 'utf8');
  const codeOnly = venueSrc.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  assert.equal(codeOnly.includes('Math.random('), false, 'gbk-venues-detail.js must not call Math.random()');
  assert.equal(/\bpatch\s*\(/.test(codeOnly), false, 'gbk-venues-detail.js must not add new literal patch() keys');
  assert.match(stage1Src, /OVERRIDDEN_GBK_VENUE_IDS/, 'stage1-south.js must suppress legacy overridden GBK venues');
  assert.match(stage1Src, /initGbkVenuesDetail/, 'stage1-south.js must invoke initGbkVenuesDetail');

  assert.doesNotMatch(venueSrc, /put3DText\([^\n]*STADION MADYA GBK/);
  for (const sign of ["'TENNIS INDOOR'", "'TENIS CENTER COURT'", "'STADION BASEBALL GBK'"]) {
    assert.equal(venueSrc.includes(sign), true, `Missing 3D signage ${sign} in gbk-venues-detail.js`);
  }
});

test('initGbkVenuesDetail builds all 4 curved GBK sports venues with 0 topology defects & 0 SUGBK sibling intrusions', () => {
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
    const orient = (rings) => rings.map((rg, idx) => {
      let area = 0;
      for (let i = 0; i < rg.length; i++) {
        const a = rg[i], b = rg[(i + 1) % rg.length];
        area += a[0] * (-b[1]) - b[0] * (-a[1]);
      }
      const wantCCW = idx === 0;
      if ((wantCCW && area < 0) || (!wantCCW && area > 0)) return [...rg].reverse();
      return rg;
    });

    const session = createGeoAuditSession();
    const geometries = [];
    const LMK = {
      put: (_mat, geo, fid) => {
        assert.ok(geo && geo.attributes && geo.attributes.position, 'LMK.put received invalid geometry');
        geometries.push(geo);
        session.record(geo, { id: `gbv_${session.parts.length}`, fid, role: 'building' });
      },
    };
    const ctx = {
      LK: { frame, safeInset },
      LMK,
      REC,
      pts2,
      orient,
      box,
      cyl,
      edges,
      ext,
      getB: (id) => blds.get(id) || null,
      archSolidPBR: (m) => m,
      archGlassPBR: (m) => m,
      state: { EXTRA_TREES: [] },
    };

    initGbkVenuesDetail(ctx);

    assert.ok(geometries.length >= 800, `Expected rich curved GBK venues geometry (>= 800 parts), got ${geometries.length}`);
    const topoDefects = auditGeometryTopology(session.parts);
    assert.equal(topoDefects.length, 0, `Expected 0 topology defects across GBK venues, got ${JSON.stringify(topoDefects.slice(0, 5))}`);

    let siblingIntrusions = 0;
    let baseballInfieldIntrusions = 0;
    let smoothDomeFaces = 0;
    let invertedDomeFaces = 0;
    let crownSeen = false;
    const { cx: scx, cz: scz, rx: srx, rz: srz } = SUGBK_SIBLING_EXCLUSION;
    const v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
    const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), fn = new THREE.Vector3();
    for (let i = 0; i < geometries.length; i++) {
      const geo = geometries[i];
      const pos = geo.attributes.position;
      let yMin = Infinity, yMax = -Infinity, xMin = Infinity, xMax = -Infinity, zMin = Infinity, zMax = -Infinity;
      for (let v = 0; v < pos.count; v++) {
        const vx = pos.getX(v), vy = pos.getY(v), vz = pos.getZ(v);
        const dx = (vx - scx) / srx, dz = (vz - scz) / srz;
        if (dx * dx + dz * dz < 0.98) siblingIntrusions++;
        if (vx > -3072 && vx < -2995 && vz > 4040 && vz < 4105 && vy > 0.6) baseballInfieldIntrusions++;
        if (vy < yMin) yMin = vy; if (vy > yMax) yMax = vy;
        if (vx < xMin) xMin = vx; if (vx > xMax) xMax = vx;
        if (vz < zMin) zMin = vz; if (vz > zMax) zMax = vz;
      }
      if (yMax-yMin<0.001 && Math.abs(yMax-19.77)<0.01 && xMin>-3030 && xMax<-2958 && zMin>3902 && zMax<3983) {
        // The dated image shows a broad east/west rectangular panel, not
        // the old raised 34%-span squircle medallion.
        assert.ok(xMax-xMin>36 && xMax-xMin<45);
        assert.ok(zMax-zMin>27 && zMax-zMin<37);
        crownSeen=true;
      }
      if (geo.index && yMin >= 12.5 && yMax <= 20.2 && xMin < -3010 && xMax > -2975 && zMin < 3925 && zMax > 3955) {
        const idx = geo.index;
        const dcx = (xMin + xMax) * 0.5, dcz = (zMin + zMax) * 0.5;
        for (let t = 0; t + 2 < idx.count; t += 3) {
          v0.fromBufferAttribute(pos, idx.getX(t));
          v1.fromBufferAttribute(pos, idx.getX(t + 1));
          v2.fromBufferAttribute(pos, idx.getX(t + 2));
          e1.subVectors(v1, v0);
          e2.subVectors(v2, v0);
          fn.crossVectors(e1, e2);
          const tx = (v0.x + v1.x + v2.x) / 3 - dcx;
          const ty = (v0.y + v1.y + v2.y) / 3 - (yMin - 1.0);
          const tz = (v0.z + v1.z + v2.z) / 3 - dcz;
          smoothDomeFaces++;
          if (fn.x * tx + fn.y * ty + fn.z * tz <= 0) invertedDomeFaces++;
        }
      }
    }
    assert.equal(siblingIntrusions, 0, `Expected 0 vertices intruding into SUGBK sibling ellipse, got ${siblingIntrusions}`);
    assert.equal(baseballInfieldIntrusions, 0, `Expected 0 Baseball grandstand vertices inside infield diamond, got ${baseballInfieldIntrusions}`);
    assert.ok(smoothDomeFaces >= 600, `Expected smooth lofted Tennis Indoor dome (>= 600 faces), got ${smoothDomeFaces}`);
    assert.ok(crownSeen, "Tennis Indoor broad roof field is attached at the outer roof height");
    assert.equal(invertedDomeFaces, 0, `Expected 0 inverted inward-facing triangles on Tennis Indoor dome, got ${invertedDomeFaces}`);
  } finally {
    if (prevWin === undefined) delete globalThis.window;
    else globalThis.window = prevWin;
  }
});
