import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import test from 'node:test';
import * as THREE from 'three';

import { initMegaKuningan } from '../src/world/landmarks/mega-kuningan.js';
import { MK, MEGA_KUNINGAN_CURATION, MK_RING_ROAD, facadeStations, outwardEdges, planRingVerges } from '../src/world/landmarks/mega-kuningan-plan.js';
import { SUDIRMAN_KUNINGAN_CURATION } from '../src/world/landmarks/sudirman-kuningan-gatsu.js';
import { ZONES as SATRIO_ZONES } from '../src/world/landmarks/satrio-malls-plan.js';
import { offR, safeInset, PLINTH_EMBED_Y } from '../src/world/arch/tectonic-kernel.js';

const raw = JSON.parse(zlib.gunzipSync(fs.readFileSync('public/data/jakpus.json.gz')));
const Q = raw[0].q;
const REC = { b: raw.filter(v => v.k === 'b'), p: raw.filter(v => v.k === 'p'), r: raw.filter(v => v.k === 'r') };
const pts2 = a => { const o = []; for (let i = 0; i < a.length; i += 2) o.push([a[i] * Q, a[i + 1] * Q]); return o; };
const ringOf = v => { const a = v.r[0], o = []; for (let i = 0; i < a.length; i += 2) o.push([a[i] * Q, a[i + 1] * Q]); return o; };
const inPoly = (x, z, rg) => { let c = false; for (let i = 0, j = rg.length - 1; i < rg.length; j = i++) { const a = rg[i], b = rg[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };

const frame = (cx, cz, a) => {
  const u = [Math.cos(a), Math.sin(a)], v = [-u[1], u[0]];
  return { cx, cz, a, u, v, ry: -a, P: (du, dv) => [cx + u[0] * du + v[0] * dv, cz + u[1] * du + v[1] * dv] };
};
const box = (fr, du, dv, y0, lu, h, lv) => { const [x, z] = fr.P(du, dv); return new THREE.BoxGeometry(lu, h, lv).rotateY(fr.ry).translate(x, y0 + h / 2, z); };
const cyl = (x, z, y0, h, r0, r1, seg = 12) => new THREE.CylinderGeometry(r1, r0, h, seg).translate(x, y0 + h / 2, z);
const ext = (rings, y0, y1) => {
  const sh = new THREE.Shape(rings[0].map(p => new THREE.Vector2(p[0], -p[1])));
  rings.slice(1).forEach(h => sh.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(p[0], -p[1])))));
  return new THREE.ExtrudeGeometry(sh, { depth: y1 - y0, bevelEnabled: false, curveSegments: 1 }).rotateX(-Math.PI / 2).translate(0, y0, 0);
};
const hollowParapet = (rg, y0, y1, outerOff = 0, thick = 1.35) => {
  const outR = Math.abs(outerOff) > 1e-4 ? (outerOff > 0 ? offR(rg, outerOff) : safeInset(rg, -outerOff)) : rg;
  return ext([outR, [...safeInset(outR, thick)].reverse()], y0, y1);
};
const LK = { frame, box, cyl, ext, hollowParapet, safeInset };

function build() {
  const byId = new Map(REC.b.map(v => [v.id, v])), parts = new Map();
  const LMK = {
    put: (mat, geo, fid) => {
      assert.ok(mat, 'null material');
      const pos = geo.attributes.position.array;
      for (let i = 0; i < pos.length; i++) assert.ok(Number.isFinite(pos[i]), `NaN vertex in ${fid}`);
      geo.computeBoundingBox();
      (parts.get(fid) || parts.set(fid, []).get(fid)).push(geo.boundingBox.clone());
    },
  };
  const ctx = {
    LMK, LK, REC, Qd: Q, pts2, state: {},
    archSolidPBR: m => m, archGlassPBR: m => m,
    addDet: (id, fn) => { const v = byId.get(id); assert.ok(v, `${id} missing from OSM`); fn({ fid: id, ring: ringOf(v) }); },
  };
  initMegaKuningan(ctx);
  return parts;
}

test('Mega Kuningan towers build finite, grounded geometry that reaches the sourced heights', () => {
  const parts = build();
  const want = { [MK.ritz]: MK.ritzTowerH, [MK.noble]: MK.nobleH, [MK.east]: MK.eastH, [MK.anugrah]: MK.anugrahH };
  for (const [id, H] of Object.entries(want)) {
    const bbs = parts.get(id);
    assert.ok(bbs && bbs.length > 40, `${id} built only ${bbs?.length || 0} parts`);
    const top = Math.max(...bbs.map(b => b.max.y)), low = Math.min(...bbs.map(b => b.min.y));
    assert.ok(Math.abs(top - H) < 0.6, `${id} tops out at ${top.toFixed(1)} m, source says ${H}`);
    assert.ok(low >= PLINTH_EMBED_Y - 1e-6, `${id} sinks to ${low}`);
    assert.equal(MEGA_KUNINGAN_CURATION[id].h, H);
  }
});

test('every Mega Kuningan part stays on its own lot', () => {
  const parts = build();
  for (const id of [MK.ritz, MK.noble, MK.east, MK.anugrah]) {
    const ring = ringOf(REC.b.find(v => v.id === id)), slack = id === MK.anugrah ? 6.5 : 1.6;
    const xs = ring.map(p => p[0]), zs = ring.map(p => p[1]);
    for (const b of parts.get(id)) {
      assert.ok(b.min.x > Math.min(...xs) - slack && b.max.x < Math.max(...xs) + slack && b.min.z > Math.min(...zs) - slack && b.max.z < Math.max(...zs) + slack,
        `${id} part spills off the lot: x ${b.min.x.toFixed(1)}..${b.max.x.toFixed(1)}, z ${b.min.z.toFixed(1)}..${b.max.z.toFixed(1)}`);
    }
  }
});

test('Ritz-Carlton twin towers come from the OSM building:parts and stand inside the podium', () => {
  const podium = ringOf(REC.b.find(v => v.id === MK.ritz));
  for (const id of MK.ritzTowers) {
    const p = REC.p.find(v => v.id === id);
    assert.ok(p, `${id} part missing`);
    assert.equal(p.h, MK.ritzTowerH);
    for (const [x, z] of ringOf(p)) assert.ok(inPoly(x, z, safeInset(podium, -0.5) || podium) || inPoly(x, z, podium), `${id} vertex (${x}, ${z}) outside the podium`);
  }
  assert.ok(!SUDIRMAN_KUNINGAN_CURATION[MK.ritz], 'Ritz-Carlton is curated twice');
});

test('facade stations are spaced evenly and point outward for either ring winding', () => {
  const sq = [[0, 0], [20, 0], [20, 10], [0, 10]];
  for (const rg of [sq, [...sq].reverse()]) {
    const st = facadeStations(rg, 2.5, 1);
    assert.equal(st.length, 8 + 4 + 8 + 4);
    for (const s of st) assert.ok(!inPoly(s.x, s.z, rg), `station (${s.x}, ${s.z}) pushed inward`);
    for (const e of outwardEdges(rg)) assert.ok(Math.abs(Math.hypot(...e.n) - 1) < 1e-9);
  }
});

test('ring-road verges hug w18570808 and stay off carriageways, buildings and the satrio-malls zones', () => {
  const roads = REC.r.filter(r => r.p).map(r => ({ id: r.id, w: r.w || 3, c: r.c, l: pts2(r.p) }));
  const ring = roads.find(r => r.id === MK_RING_ROAD);
  assert.ok(ring && ring.l.length > 30, 'ring road missing from OSM');
  const blds = REC.b.map(b => ringOf(b));
  const plan = planRingVerges(roads, blds, SATRIO_ZONES);
  assert.ok(plan.trees.length >= 40 && plan.hedges.length >= 60 && plan.walks.length >= 120, `thin verge plan ${plan.trees.length}/${plan.hedges.length}/${plan.walks.length}`);
  const seg = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2)); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
  const ringDist = (x, z) => Math.min(...ring.l.slice(1).map((b, i) => seg(x, z, ring.l[i], b)));
  for (const [x, z, , , gap] of [...plan.trees.map(t => [...t.slice(0, 4), 3.5]), ...plan.hedges.map(t => [...t, 2.5]), ...plan.walks.map(t => [...t, 1.0])]) {
    assert.ok(ringDist(x, z) < 12, `verge item (${x}, ${z}) wandered off the ring verge`);
    for (const b of blds) assert.ok(!inPoly(x, z, b), `verge item (${x}, ${z}) inside a building`);
    for (const r of roads) if (/primary|secondary|tertiary|residential/.test(r.c)) for (let i = 1; i < r.l.length; i++) assert.ok(seg(x, z, r.l[i - 1], r.l[i]) > r.w / 2 + gap, `verge item (${x}, ${z}) on ${r.id}`);
    for (const Zn of SATRIO_ZONES) assert.ok(!(x > Zn.x[0] && x < Zn.x[1] && z > Zn.z[0] && z < Zn.z[1]), `verge item (${x}, ${z}) inside a satrio-malls zone`);
  }
});
