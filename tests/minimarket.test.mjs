import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { STREET_LOTS } from '../src/data/street-lots.js';
import { lotLayout } from '../src/world/landmarks/street-lots.js';
import { planMinimarket } from '../src/world/landmarks/minimarket-plan.js';
import { createMinimarketKit } from '../src/world/landmarks/minimarket-kit.js';

const LETTER = /^#(1257c4|d61027)$/;
const MINIS = STREET_LOTS.filter(l => l.kind === 'mini');

const frame = (cx, cz, a) => {
  const u = [Math.cos(a), Math.sin(a)], v = [-u[1], u[0]];
  return { cx, cz, a, u, v, ry: -a, P: (du, dv) => [cx + u[0] * du + v[0] * dv, cz + u[1] * du + v[1] * dv] };
};
const outFrame = (x, z, nx, nz) => frame(x, z, Math.atan2(-nx, nz));
const box = (fr, du, dv, y0, lu, h, lv) => { const [x, z] = fr.P(du, dv); return new THREE.BoxGeometry(lu, h, lv).rotateY(fr.ry).translate(x, y0 + h / 2, z); };
const cyl = (x, z, y0, h, r0, r1, seg = 12) => new THREE.CylinderGeometry(r1, r0, h, seg).translate(x, y0 + h / 2, z);
const upright = (fr, pts, depth, v0) => {
  const [x, z] = fr.P(0, 0);
  return new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), { depth, bevelEnabled: false }).translate(0, 0, v0)
    .applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(fr.u[0], 0, fr.u[1]), new THREE.Vector3(0, 1, 0), new THREE.Vector3(fr.v[0], 0, fr.v[1]))).translate(x, 0, z);
};

function buildLot(l) {
  const parts = [];
  const mat = name => ({ name });
  const LMK = { put: (m, g) => { assert.ok(m, 'null material'); const a = g.attributes.position.array; for (let i = 0; i < a.length; i++) assert.ok(Number.isFinite(a[i]), `NaN in ${l.id}`); g.computeBoundingBox(); parts.push({ m: m.color ? `#${m.color.getHexString()}` : m.name, bb: g.boundingBox.clone() }); } };
  const K = { glass: mat('glass'), iron: mat('iron'), white: mat('white'), outFrame, upright, solid: (_c, key) => mat(key) };
  const ctx = { LMK, box, cyl, lampLM: mat('lamp'), stoneLM: mat('stone'), patch: m => m, rep: s => s };
  const h = { tin: mat('tin'), shop: (fr, L, H, wall, fid) => (m, g) => LMK.put(m, g, fid), yard() {}, umbrella() {}, stringLights() {} };
  const fr = outFrame(l.x, l.z, l.nx, l.nz), L = lotLayout(l);
  const plan = createMinimarketKit(ctx, K, h)(l, fr, L, 7, -1);
  return { parts, plan, fr, L };
}

test('the parcel picks the format and every family shows all three of its variants', () => {
  const seen = { indomaret: new Set(), alfamart: new Set() };
  for (const l of MINIS) { const p = planMinimarket(l, lotLayout(l)); seen[p.family].add(p.variant); if (l.brand === 'alfamidi' && p.variant !== 'compact') assert.equal(p.variant, 'flagship', l.id); }
  for (const f of ['indomaret', 'alfamart']) assert.deepEqual([...seen[f]].sort(), ['compact', 'flagship', 'standar'], `${f} variants ${[...seen[f]]}`);
  const narrow = { ...MINIS[0], w: 9 }; assert.equal(planMinimarket(narrow, lotLayout(narrow)).variant, 'compact');
});

test('the pylon stands in the lot at the street, clear of the driveway, and the blade replaces it on ruko units', () => {
  for (const l of MINIS) {
    const L = lotLayout(l), p = planMinimarket(l, L);
    if (p.variant === 'compact') { assert.equal(p.pylon, null, l.id); assert.ok(p.blade, l.id); continue; }
    assert.ok(Math.abs(p.pylon.u) <= l.w / 2 - 1.2 && p.pylon.v > L.front && p.pylon.v < L.edge, `${l.id} pylon off the lot`);
    assert.ok(p.pylon.u + 0.95 < p.drive[0] || p.pylon.u - 0.95 > p.drive[1], `${l.id} pylon planted in the driveway`);
  }
});

test('sign cabinets face the traffic: their wordmarks run across the street, never along the shopfront', () => {
  for (const id of new Set(MINIS.map(l => planMinimarket(l, lotLayout(l)).variant))) {
    const l = MINIS.find(x => planMinimarket(x, lotLayout(x)).variant === id);
    const { parts, fr, L, plan } = buildLot(l);
    const sign = plan.pylon || plan.blade, [sx, sz] = fr.P(sign.u, sign.v);
    const letters = parts.filter(p => LETTER.test(p.m) && Math.hypot((p.bb.min.x + p.bb.max.x) / 2 - sx, (p.bb.min.z + p.bb.max.z) / 2 - sz) < 2.2 && p.bb.min.y > 2.5);
    assert.ok(letters.length >= 4, `${l.id} ${id}: no 3D letters on the street sign`);
    for (const { bb } of letters) {
      const ext = [bb.max.x - bb.min.x, bb.max.z - bb.min.z];
      const alongV = Math.abs(ext[0] * fr.v[0]) + Math.abs(ext[1] * fr.v[1]), alongU = Math.abs(ext[0] * fr.u[0]) + Math.abs(ext[1] * fr.u[1]);
      assert.ok(alongV >= alongU - 0.05, `${l.id} ${id}: sign letter runs along the shopfront (u ${alongU.toFixed(2)} v ${alongV.toFixed(2)})`);
    }
    const front = parts.filter(p => LETTER.test(p.m) && p.bb.min.y < 6.5 && Math.hypot(...[(p.bb.min.x + p.bb.max.x) / 2 - fr.P(L.su, L.front + 0.9)[0], (p.bb.min.z + p.bb.max.z) / 2 - fr.P(L.su, L.front + 0.9)[1]]) < 3.4);
    assert.ok(front.length >= 4, `${l.id} ${id}: fascia logo is not 3D`);
    assert.ok(parts.some(p => p.m === '#f7f6f1') && parts.some(p => p.m === 'lamp'), `${l.id} ${id}: nothing lights at night`);
  }
});

test('every minimarket builds finite geometry that stays near its lot', () => {
  for (const l of MINIS) {
    const { parts, fr } = buildLot(l), reach = Math.max(l.w, l.d) / 2 + 2.2;
    for (const { bb } of parts) {
      const c = [(bb.min.x + bb.max.x) / 2 - l.x, (bb.min.z + bb.max.z) / 2 - l.z];
      assert.ok(Math.hypot(c[0] * fr.u[0] + c[1] * fr.u[1], 0) <= l.w / 2 + 1.5 && Math.abs(c[0] * fr.v[0] + c[1] * fr.v[1]) <= reach, `${l.id} part strays off the lot`);
      assert.ok(bb.min.y >= -0.16 && bb.max.y < 12, `${l.id} part at y ${bb.min.y}..${bb.max.y}`);
    }
  }
});
