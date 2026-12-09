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
import { safeInset } from '../src/world/arch/tectonic-kernel.js';
import {
  MTA_SW_ROOF_PLAN,
  buildMtaSwRooftopGarden,
} from '../src/world/landmarks/taman-anggrek-sw-roof.js';

function loadMtaOsm() {
  const raw = JSON.parse(zlib.gunzipSync(fs.readFileSync('public/data/jakpus.json.gz')));
  const Q = raw[0].q;
  const pts2 = (a) => {
    const o = [];
    for (let i = 0; i < a.length; i += 2) o.push([a[i] * Q, a[i + 1] * Q]);
    return o;
  };
  const orient = (rg) => {
    let area = 0;
    for (let i = 0; i < rg.length; i++) {
      const p = rg[i], q = rg[(i + 1) % rg.length];
      area += p[0] * q[1] - q[0] * p[1];
    }
    return area < 0 ? [...rg].reverse() : rg;
  };
  const mtaRec = raw.find((r) => r.id === 'w156924651');
  const ring = orient(pts2(mtaRec.r[0]));
  const towerIds = [
    'w368051202', 'w368051203', 'w368051204', 'w368051205',
    'w368051206', 'w368051207', 'w368051210', 'w368051215',
  ];
  const towers = towerIds.map((id) => {
    const r = raw.find((b) => b.id === id);
    return { id, n: r.n, ring: orient(pts2(r.r[0])) };
  });
  return { ring, towers };
}

function inPoly(px, pz, rg) {
  let ins = false;
  for (let i = 0, j = rg.length - 1; i < rg.length; j = i++) {
    const [xi, zi] = rg[i], [xj, zj] = rg[j];
    if (((zi > pz) !== (zj > pz)) && (px < ((xj - xi) * (pz - zi)) / (zj - zi) + xi)) ins = !ins;
  }
  return ins;
}

function minDist(px, pz, rg) {
  let m = 1e9;
  for (let i = 0; i < rg.length; i++) {
    const a = rg[i], b = rg[(i + 1) % rg.length];
    const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / l2));
    m = Math.min(m, Math.hypot(px - (a[0] + dx * t), pz - (a[1] + dz * t)));
  }
  return m;
}

function boxDist(px, pz, b) {
  const c = Math.cos(b.ang), s = Math.sin(b.ang);
  const dx = px - b.cx, dz = pz - b.cz;
  const u = dx * c + dz * s, v = -dx * s + dz * c;
  const du = Math.max(0, Math.abs(u) - b.L * 0.5), dv = Math.max(0, Math.abs(v) - b.W * 0.5);
  return Math.hypot(du, dv) - (du === 0 && dv === 0 ? Math.min(b.L * 0.5 - Math.abs(u), b.W * 0.5 - Math.abs(v)) : 0);
}

test('taman-anggrek-sw-roof.js enforces zero Math.random() and zero literal patch() shader keys', () => {
  const src = fs.readFileSync('src/world/landmarks/taman-anggrek-sw-roof.js', 'utf8');
  assert.equal(/Math\.random\s*\(/.test(src), false, 'Zero Math.random() allowed');
  assert.equal(/\bpatch\s*\(/.test(src), false, 'Zero literal patch() shader keys allowed');
});

test('MTA SW roof plan guarantees 29 palms/trees + courts + circular pool + pergola sit strictly inside w156924651 with zero overlaps', () => {
  const { ring, towers } = loadMtaOsm();
  const P = MTA_SW_ROOF_PLAN;

  // 1) Verify Court A1 (Basketball), Court A2 (Tennis), Viewing Pavilion, West Rotunda, and SSW Circular Pool
  for (const [name, b] of [['courtA1', P.courtA1], ['courtA2', P.courtA2], ['viewingPavilion', P.viewingPavilion]]) {
    for (const [su, sv] of [[-b.L / 2, -b.W / 2], [b.L / 2, -b.W / 2], [b.L / 2, b.W / 2], [-b.L / 2, b.W / 2]]) {
      const wx = b.cx + Math.cos(b.ang) * su - Math.sin(b.ang) * sv;
      const wz = b.cz + Math.sin(b.ang) * su + Math.cos(b.ang) * sv;
      assert.equal(inPoly(wx, wz, ring), true, `${name} corner (${wx.toFixed(1)},${wz.toFixed(1)}) escaped podium`);
      assert.ok(minDist(wx, wz, ring) >= 3.0, `${name} corner too close to parapet (${minDist(wx, wz, ring).toFixed(2)}m)`);
      for (const tw of towers) {
        assert.equal(inPoly(wx, wz, tw.ring), false, `${name} collided with ${tw.n}`);
        assert.ok(minDist(wx, wz, tw.ring) >= 3.5, `${name} too close to ${tw.n}`);
      }
    }
  }

  // SSW Circular Pool & West Corner Observation Rotunda inside circular OSM bulges & clear of courts
  assert.equal(inPoly(P.sswPool.cx, P.sswPool.cz, ring), true);
  assert.ok(minDist(P.sswPool.cx, P.sswPool.cz, ring) >= P.sswPool.rDeck + 3.0, 'SSW Circular Pool must clear parapet by >= 3m');
  assert.ok(boxDist(P.sswPool.cx, P.sswPool.cz, P.courtA2) >= P.sswPool.rDeck + 3.5, 'SSW Pool must clear Tennis Court A2 by >= 3.5m');

  assert.equal(inPoly(P.westRotunda.cx, P.westRotunda.cz, ring), true);
  assert.ok(minDist(P.westRotunda.cx, P.westRotunda.cz, ring) >= P.westRotunda.r + 1.2, 'West Rotunda must clear parapet');
  assert.ok(boxDist(P.westRotunda.cx, P.westRotunda.cz, P.courtA1) >= P.westRotunda.r + 2.5, 'West Rotunda must clear Basketball Court A1');

  // 2) Verify ALL 29 SW rooftop trees (at least 25 Royal Palms sp=3) clear EVERY court, pergola, pool, rotunda, tower & each other!
  const palms = P.swTrees.filter((t) => t[2] === 3);
  assert.ok(palms.length >= 25, `Expected >= 25 Royal Palms on SW roof, got ${palms.length}`);
  const cA1Pad = { ...P.courtA1, L: P.courtA1.L + 0.8, W: P.courtA1.W + 0.8 };
  const cA2Pad = { ...P.courtA2, L: P.courtA2.L + 0.8, W: P.courtA2.W + 0.8 };
  const pavPad = { ...P.viewingPavilion, L: 13.0, W: 8.6 };

  for (let i = 0; i < P.swTrees.length; i++) {
    const [tx, tz, sp, sc] = P.swTrees[i];
    assert.ok(Number.isInteger(sp) && sc >= 0.8 && sc <= 1.1);
    assert.equal(inPoly(tx, tz, ring), true, `SW tree #${i} outside podium`);
    assert.ok(minDist(tx, tz, ring) >= 2.1, `SW tree #${i} too close to parapet`);
    assert.ok(boxDist(tx, tz, cA1Pad) >= 1.8, `SW tree #${i} clipped Basketball Court A1`);
    assert.ok(boxDist(tx, tz, cA2Pad) >= 1.8, `SW tree #${i} clipped Tennis Court A2`);
    assert.ok(boxDist(tx, tz, pavPad) >= 1.7, `SW tree #${i} impaled Viewing Pavilion`);
    assert.ok(Math.hypot(tx - P.westRotunda.cx, tz - P.westRotunda.cz) >= P.westRotunda.r + 1.4, `SW tree #${i} clipped West Rotunda`);
    assert.ok(Math.hypot(tx - P.sswPool.cx, tz - P.sswPool.cz) >= P.sswPool.rDeck + 1.6, `SW tree #${i} clipped SSW Pool deck`);
    assert.ok(Math.hypot(tx - P.midWestRotunda.cx, tz - P.midWestRotunda.cz) >= P.midWestRotunda.r + 1.5, `SW tree #${i} clipped Mid-West Rotunda`);
    for (const tw of towers) {
      assert.equal(inPoly(tx, tz, tw.ring), false, `SW tree #${i} inside ${tw.n}`);
      assert.ok(minDist(tx, tz, tw.ring) >= 3.2, `SW tree #${i} too close to ${tw.n}`);
    }
    for (let j = i + 1; j < P.swTrees.length; j++) {
      assert.ok(Math.hypot(tx - P.swTrees[j][0], tz - P.swTrees[j][1]) >= 4.0, `SW trees #${i} & #${j} bunched (<4.0m)`);
    }
  }
});

test('buildMtaSwRooftopGarden emits 0 topology defects and 0 coplanar z-fights against real w156924651 OSM geometry', () => {
  const { ring, towers } = loadMtaOsm();
  const frame = (cx, cz, a) => {
    const u = [Math.cos(a), Math.sin(a)], v = [-u[1], u[0]];
    return {
      cx, cz, a, u, v, ry: -a,
      P: (du, dv) => [cx + u[0] * du + v[0] * dv, cz + u[1] * du + v[1] * dv],
    };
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
    const g = new THREE.ExtrudeGeometry(sh, { depth: Math.max(0.03, y1 - y0), bevelEnabled: false });
    g.rotateX(-Math.PI / 2);
    g.translate(0, y0, 0);
    return g;
  };

  const session = createGeoAuditSession();
  const mats = new Proxy({}, { get: (_, k) => ({ id: String(k) }) });
  let partIdx = 0;
  const LMK = {
    put(mat, geo) {
      assert.ok(mat && typeof mat === 'object', 'Invalid material passed to LMK.put');
      assert.ok(geo && geo.attributes?.position, 'Invalid geometry passed to LMK.put');
      session.record(geo, { id: `sw_${partIdx++}_${mat.id}` });
    },
  };
  const roofTrees = [];
  const roofShrubs = [];
  const yR = 28.16;

  buildMtaSwRooftopGarden({
    LMK,
    LK: { frame, box, cyl, ext, safeInset },
    M: mats,
    yR,
    fid: 1,
    ring,
    towerRings: towers.map((t) => t.ring),
    roofTrees,
    roofShrubs,
    putSlattedPergola: (fr, u0, v0, len, wid, hPost, yBase) => {
      LMK.put(mats.andesite, box(fr, u0 - len * 0.44, v0 - wid * 0.44, yBase, 0.24, hPost, 0.24));
      LMK.put(mats.timber, box(fr, u0, v0, yBase + hPost + 0.04, len, 0.12, wid));
    },
    putSunLounger: (fr, u, v, yawOff, yBase) => {
      const [lx, lz] = fr.P(u, v);
      const fL = frame(lx, lz, fr.a + yawOff);
      LMK.put(mats.timber, box(fL, 0, 0, yBase, 0.84, 0.18, 1.98));
    },
    putRoofBollard: (wx, wz, yBase) => {
      LMK.put(mats.andesite, cyl(wx, wz, yBase, 0.86, 0.09, 0.10, 7));
    },
  });

  assert.ok(session.parts.length >= 250, `Expected rich SW rooftop assembly (>=250 parts), got ${session.parts.length}`);
  assert.equal(roofTrees.length, MTA_SW_ROOF_PLAN.swTrees.length, 'Every planned SW tree must be pushed to roofTrees');
  assert.ok(roofShrubs.length >= 30, `Expected lush rooftop shrubs (>=30), got ${roofShrubs.length}`);

  const topo = auditGeometryTopology(session.parts);
  assert.equal(topo.length, 0, `SW roof topology defects: ${JSON.stringify(topo.slice(0, 5))}`);

  const zf = auditCoplanarZFight(session.parts);
  assert.equal(zf.length, 0, `SW roof coplanar z-fights (${zf.length}): ${JSON.stringify(zf.slice(0, 8))}`);
});
