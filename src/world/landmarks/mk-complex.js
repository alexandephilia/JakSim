import * as THREE from 'three';
import { put3DText, measure3DText } from './text-3d.js';
import { mkOfficialLogoMat, mountLogoOnFrame } from './official-logos.js';
import { tubeBetween } from '../arch/tectonic-kernel.js';
import { rectsWithHoles } from './komdigi-site-plan.js';
import { emitGateCanopy } from './rri-complex.js';
import * as MP from './mk-site-plan.js';

const _pal = new WeakMap();
function palette(ctx) {
  if (_pal.has(ctx)) return _pal.get(ctx);
  const { archSolidPBR, archGlassPBR, w1PO } = ctx;
  const solid = (color, key, roughness = 0.5, metalness = 0.05) => archSolidPBR(new THREE.MeshStandardMaterial({ color, roughness, metalness }), key, { scale: 0.34, wetK: 0.2 });
  const p = {
    stone: solid(0xd3cbb8, 'mkStone', 0.56), paving: solid(0x8f8c85, 'mkPaving', 0.8), tread: solid(0xa39e92, 'mkTread', 0.72), pale: solid(0xc2c9ce, 'mkPale', 0.48), copper: solid(0x66867a, 'mkDome', 0.46, 0.24),
    bronze: solid(0x2a2622, 'mkBronze', 0.4, 0.3), charcoal: solid(0x35322f, 'mkCharcoal', 0.66), panel: solid(0xe6e8e9, 'mkPanel', 0.38),
    crimson: solid(0xb01c24, 'mkCrimson', 0.42), maroon: solid(0x381a1d, 'mkMaroon', 0.74), deck: solid(0x9a9b96, 'mkDeck', 0.84), turf: solid(0x2f6a3a, 'mkTurf', 0.9),
    glass: archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x22303a, roughness: 0.08, metalness: 0.18, ...w1PO }), 'mkGlass', { floorH: 3.6, bayW: 2.0, envBoost: 1.6, nightLit: 1.2 }),
    green: archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x2f5a4e, roughness: 0.08, metalness: 0.16, ...w1PO }), 'mkGreenGlass', { floorH: 4.6, bayW: 2.2, envBoost: 1.6, nightLit: 1.4 }),
  };
  _pal.set(ctx, p);
  return p;
}

/* Frames with +v pointing out of each side of an axis-aligned rectangle */
const rectFaces = (frame, x0, x1, z0, z1) => [[0, 1, (x0 + x1) / 2, z1, x1 - x0], [0, -1, (x0 + x1) / 2, z0, x1 - x0], [1, 0, x1, (z0 + z1) / 2, z1 - z0], [-1, 0, x0, (z0 + z1) / 2, z1 - z0]]
  .map(([nx, nz, x, z, len]) => ({ fr: frame(x, z, Math.atan2(-nx, nz)), len, nx, nz }));
const rectRing = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
/* Upright extrusion of a (u, y) shape: local z becomes the frame's outward v */
const upright = (fr, shape, depth, v0) => {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, v0);
  const [x, z] = fr.P(0, 0);
  return g.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(fr.u[0], 0, fr.u[1]), new THREE.Vector3(0, 1, 0), new THREE.Vector3(fr.v[0], 0, fr.v[1]))).translate(x, 0, z);
};
const sloped = pts => {
  const g = new THREE.BufferGeometry();
  const pos = [];
  for (let i = 0; i < pts.length; i += 3) {
    let [a, b, c] = [pts[i], pts[i + 1], pts[i + 2]];
    const ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
    if (ny < 0) [b, c] = [c, b];
    pos.push(...a, ...b, ...c);
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
};
const textOn = (LMK, mat, text, fr, du, v, y, h, depth, fid, track = 0.12) => {
  const [x, z] = fr.P(du, v);
  put3DText(LMK, mat, text, x, y, z, fr.v[0], fr.v[1], h, depth, fid, track, 0.08);
};

/* GEDUNG I: podium, portico, dome and crowned tower */
export function buildMkMain(ctx, M, { fid, ring, cx, cz }) {
  const { LMK, box, cyl, ext, edges, goldM, matAndesite } = ctx;
  const { frame, hollowParapet, safeInset } = ctx.LK;
  const C = palette(ctx), put = (m, g) => LMK.put(m, g, fid), H = MP.PODIUM_H;
  const F = frame(MP.FACE.x, MP.FACE.z, -Math.PI / 2);

  put(matAndesite, ext([ring], -0.15, 1.0));
  put(C.glass, ext([safeInset(ring, 0.6)], 1.0, H - 2.4));
  put(C.stone, ext([ring], H - 2.4, H));
  put(C.deck, ext([safeInset(ring, 0.5)], H - 0.3, H + 0.04));
  put(C.stone, hollowParapet(ring, H, H + 1.1, 0.1, 0.7));
  for (const e of edges(ring, 6)) {
    const out = ((e.a[0] + e.b[0]) / 2 - cx) * e.n[0] + ((e.a[1] + e.b[1]) / 2 - cz) * e.n[1] >= 0 ? 1 : -1;
    const fr = frame((e.a[0] + e.b[0]) / 2, (e.a[1] + e.b[1]) / 2, Math.atan2(-e.n[0] * out, e.n[1] * out));
    if (fr.v[0] > 0.9) continue;
    const n = Math.max(1, Math.round(e.l / 4.4)), sp = e.l / n;
    for (let i = 0; i <= n; i++) put(C.stone, box(fr, -e.l / 2 + i * sp, -0.1, 1.0, 1.3, H - 3.4, 0.9));
    for (const y of [1.0, 5.2, 9.0, 12.8]) put(C.stone, box(fr, 0, -0.32, y, e.l, y < 2 ? 1.6 : 1.25, 0.6));
    put(C.stone, box(fr, 0, 0.15, H - 2.6, e.l + 0.4, 0.5, 0.8));
  }

  { const P = MP.PORTICO, hw = P.w / 2, colTop = 14.8;
    for (const s of [-1, 1]) put(C.stone, box(F, s * (MP.FACE.w / 2 - 1.5), -0.4, 1.0, 3.0, H - 3.4, 1.2));
    put(C.stone, box(F, 0, P.depth / 2, -0.15, P.w, P.base + 0.15, P.depth));
    put(C.glass, box(F, 0, 0.02, P.base, P.w - 3, colTop - P.base + 0.4, 0.3));
    for (let i = 0; i < P.cols; i++) {
      const u = (i - (P.cols - 1) / 2) * P.colStep, [x, z] = F.P(u, P.colV);
      put(C.stone, box(F, u, P.colV, P.base, 1.7, 0.5, 1.7));
      put(C.stone, cyl(x, z, P.base + 0.5, 0.35, 0.8, 0.68, 16));
      put(C.stone, cyl(x, z, P.base + 0.85, colTop - P.base - 1.35, 0.62, 0.53, 16));
      for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5; put(C.stone, cyl(x + Math.cos(a) * 0.56, z + Math.sin(a) * 0.56, P.base + 0.95, colTop - P.base - 1.6, 0.1, 0.07, 5)); }
      put(C.stone, cyl(x, z, colTop - 0.5, 0.3, 0.55, 0.78, 16)); put(C.stone, box(F, u, P.colV, colTop - 0.2, 1.6, 0.25, 1.6));
      put(C.stone, box(F, u, 0.35, P.base, 0.9, colTop - P.base, 0.5));
    }
    put(C.stone, box(F, 0, P.depth / 2, colTop, P.w + 0.6, 2.9, P.depth + 0.4));
    put(C.stone, box(F, 0, P.depth / 2 + 0.1, colTop + 2.9, P.w + 1.6, 0.4, P.depth + 1.2));
    for (let u = -hw; u <= hw; u += 0.9) put(C.stone, box(F, u, P.depth + 0.36, colTop + 2.6, 0.4, 0.3, 0.4));
    put(C.stone, box(F, 0, P.depth / 2 - 0.2, colTop + 3.3, P.w - 0.6, 1.5, P.depth - 0.6));
    const track = 0.3, hText = Math.min(1.35, 18.5 / measure3DText('MAHKAMAH KONSTITUSI', 1, track));
    textOn(LMK, C.bronze, 'MAHKAMAH KONSTITUSI', F, 0, P.depth + 0.2, colTop + 0.85, hText, 0.2, fid, track);
    const S = MP.STAIR;
    for (let i = 0; i < S.steps; i++) put(i % 2 ? C.tread : C.paving, box(F, 0, P.depth + (i + 0.5) * S.tread, -0.15, S.w, P.base * (1 - (i + 1) / (S.steps + 1)) + 0.15, S.tread));
    for (const s of [-1, 1]) {
      const u = s * (S.w / 2 + 0.9);
      put(C.charcoal, box(F, u, P.depth + 2.2, -0.15, 1.8, P.base + 0.75, 4.4)); put(C.charcoal, box(F, u, P.depth + 6.2, -0.15, 1.8, 2.0, 3.6));
      put(M.grass, box(F, u, P.depth + 2.2, P.base + 0.5, 1.4, 0.22, 4.0)); put(M.grass, box(F, u, P.depth + 6.2, 1.8, 1.4, 0.18, 3.2));
    }
  }

  { const { x, z, drumR, r } = MP.DOME;
    put(C.stone, box(frame(x, z, 0), 0, 0, H - 0.05, drumR * 2 + 2, 0.9, drumR * 2 + 2));
    put(C.stone, cyl(x, z, H + 0.85, 1.1, drumR + 0.3, drumR + 0.1, 40));
    put(C.glass, cyl(x, z, H + 1.95, 2.2, drumR - 1.5, drumR - 1.5, 32));
    for (let k = 0; k < 24; k++) { const a = k * Math.PI / 12; put(C.stone, cyl(x + Math.cos(a) * (drumR - 0.7), z + Math.sin(a) * (drumR - 0.7), H + 1.95, 2.2, 0.26, 0.22, 8)); }
    put(C.stone, cyl(x, z, H + 4.15, 0.7, drumR, drumR + 0.2, 40)); put(C.stone, cyl(x, z, H + 4.85, 0.7, r + 0.8, r + 0.5, 40));
    const y0 = H + 5.5, sy = 0.82;
    put(C.copper, new THREE.SphereGeometry(r, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, sy, 1).translate(x, y0, z));
    for (let k = 0; k < 24; k++) {
      const a = k * Math.PI / 12, at = t => [x + Math.cos(a) * Math.cos(t) * (r + 0.03), y0 + Math.sin(t) * r * sy, z + Math.sin(a) * Math.cos(t) * (r + 0.03)];
      for (let j = 0; j < 5; j++) put(C.copper, tubeBetween(at(j * 0.28), at((j + 1) * 0.28), 0.07, 4));
    }
    const yL = y0 + r * sy - 0.1;
    put(C.stone, cyl(x, z, yL, 0.5, 1.5, 1.4, 16));
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; put(C.stone, cyl(x + Math.cos(a) * 1.05, z + Math.sin(a) * 1.05, yL + 0.5, 1.2, 0.14, 0.12, 6)); }
    put(C.stone, cyl(x, z, yL + 1.7, 0.25, 1.35, 1.35, 16));
    put(C.copper, new THREE.SphereGeometry(1.2, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).translate(x, yL + 1.95, z));
    put(goldM, cyl(x, z, yL + 3.1, 1.2, 0.08, 0.03, 6));
  }
  { const A = MP.ATRIUM, fr = frame((A.x0 + A.x1) / 2, (A.z0 + A.z1) / 2, 0), w = A.x1 - A.x0, d = A.z1 - A.z0;
    put(C.stone, box(fr, 0, 0, H - 0.05, w + 0.6, 0.75, d + 0.6)); put(C.glass, box(fr, 0, 0, H + 0.7, w, 0.5, d));
    for (let v = -d / 2; v <= d / 2 + 0.01; v += d / 6) put(M.silver, box(fr, 0, v, H + 1.2, w, 0.1, 0.12)); }

  const T = MP.TOWER;
  MP.TOWER_TIERS.forEach(([inset, y0, y1], i) => {
    const [x0, x1, z0, z1] = [T.x0 + inset, T.x1 - inset, T.z0 + inset, T.z1 - inset], cornice = i < 2 ? 1.4 : 1.0;
    put(C.glass, ext([rectRing(x0 + 0.55, x1 - 0.55, z0 + 0.55, z1 - 0.55)], y0, y1));
    put(C.pale, ext([rectRing(x0 - 0.35, x1 + 0.35, z0 - 0.35, z1 + 0.35)], y1, y1 + cornice));
    for (const { fr, len } of rectFaces(frame, x0, x1, z0, z1)) {
      const cw = Math.min(3.2, len * 0.16);
      for (const s of [-1, 1]) put(C.pale, box(fr, s * (len / 2 - cw / 2), -0.4, y0, cw, y1 - y0, 0.8));
      const inner = len - cw * 2, n = Math.round(inner / 1.5);
      for (let k = 1; k < n; k++) { const wide = k % 4 === 0; put(C.pale, box(fr, -inner / 2 + k * inner / n, wide ? -0.15 : -0.32, y0, wide ? 1.15 : 0.5, y1 - y0, wide ? 0.95 : 0.6)); }
      for (let y = y0 + 2.5; y < y1 - 1; y += 3.6) put(C.pale, box(fr, 0, -0.42, y, inner, 1.0, 0.3));
      if (i < 2) for (let u = -len / 2 + 0.4; u <= len / 2; u += (len - 0.8) / Math.round(len / 2.4)) {
        put(C.pale, box(fr, u, 0.05, y1 + cornice, 0.6, 1.2, 0.6)); put(C.pale, cyl(...fr.P(u, 0.05), y1 + cornice + 1.2, 0.7, 0.34, 0.06, 4));
      }
    }
  });
  { const x = (T.x0 + T.x1) / 2, z = (T.z0 + T.z1) / 2;
    put(C.pale, cyl(x, z, 69.9, 1.0, 4.2, 4.0, 8)); put(C.glass, cyl(x, z, 70.9, 1.8, 2.5, 2.5, 8));
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; put(C.pale, cyl(x + Math.cos(a) * 3, z + Math.sin(a) * 3, 70.9, 1.8, 0.28, 0.24, 8)); }
    put(C.pale, cyl(x, z, 72.7, 0.5, 3.6, 3.6, 8)); put(C.copper, cyl(x, z, 73.2, 2.1, 3.0, 0.3, 8)); put(M.silver, cyl(x, z, 75.2, 6.5, 0.2, 0.04, 6)); }

  { const fW = frame(MP.MK_RING[4][0] - 0.3, -1115.6, Math.PI / 2);
    put(C.stone, box(fW, 0, 1.8, 4.6, 12, 0.6, 4.2));
    for (const u of [-5, 0, 5]) put(C.stone, cyl(...fW.P(u, 3.2), -0.15, 4.75, 0.34, 0.3, 10)); }
}

/* Shared street frontage of Gedung I and II */
export function buildMkSite(ctx, M, fid) {
  const { LMK, box, cyl, matAndesite, goldM } = ctx, { frame } = ctx.LK, C = palette(ctx), put = (m, g) => LMK.put(m, g, fid);
  const slab = (m, x0, x1, z0, z1, y0, y1) => put(m, box(frame((x0 + x1) / 2, (z0 + z1) / 2, 0), 0, 0, y0, x1 - x0, y1 - y0, z1 - z0));
  const gm = { granite: C.paving, asphalt: M.asphalt, brick: M.brick };
  const shrub = (x, y, z, r, g, b) => (window.__EXTRA_SHRUBS ||= []).push([x, y, z, (x * 1.3 + z * 1.7) % 6.28, 0.95, 0.66, 0.85, r, g, b]);
  for (const [, m, x0, x1, z0, z1, top] of MP.SLABS) slab(gm[m], x0, x1, z0, z1, -0.15, top);
  for (const [x0, x1, z0, z1] of MP.LAWNS) {
    slab(matAndesite, x0, x1, z0, z1, 0.1, 0.30); slab(M.grass, x0 + 0.2, x1 - 0.2, z0 + 0.2, z1 - 0.2, 0.2, 0.36);
    for (let z = z0 + 0.7; z < z1 - 0.4; z += 1.4) shrub(x0 + 0.7, 0.36, z, 0.20, 0.46, 0.17);
  }
  for (const [z0, z1] of MP.WALLS) {
    const [x0, x1] = MP.WALL_X;
    slab(C.charcoal, x0, x1, z0, z1, -0.15, MP.WALL_H); slab(M.grass, x0 + 0.2, x1 - 0.2, z0 + 0.2, z1 - 0.2, MP.WALL_H - 0.1, MP.WALL_H + 0.04);
    let k = 0;
    for (let z = z0 + 0.8; z < z1 - 0.5; z += 1.15) shrub((x0 + x1) / 2, MP.WALL_H + 0.04, z, ...(k++ % 3 ? [0.24, 0.48, 0.16] : [0.56, 0.30, 0.24]));
  }
  for (const z of MP.POLES) { put(M.silver, cyl(MP.POLE_X, z, 0.1, 8.2, 0.07, 0.05, 8)); put(M.silver, cyl(MP.POLE_X, z, 8.3, 0.14, 0.12, 0.05, 8)); }
  for (const z of [-1106.6, -1104.2]) slab(M.silver, MP.POLE_X - 0.06, MP.POLE_X + 0.06, z - 2.6, z + 2.6, 3.3, 3.38);
  M.addFlagpole(MP.FLAGPOLE.x, MP.FLAGPOLE.z, 0.36, MP.FLAGPOLE.h, fid, -Math.PI / 2);
  { const N = MP.NAME_WALL, fr = frame(N.x, N.z, -Math.PI / 2);
    put(C.bronze, box(fr, 0, 0, -0.15, N.len, 2.55, 0.7));
    textOn(LMK, goldM, 'MAHKAMAH KONSTITUSI', fr, 0, 0.35, 1.62, 0.3, 0.04, fid); textOn(LMK, goldM, 'REPUBLIK INDONESIA', fr, 0, 0.35, 1.1, 0.3, 0.04, fid); }
  MP.FLAGS2.forEach((z, i) => {
    const fr = frame(-543, z, -0.3), tone = [C.bronze, C.crimson, M.silver, C.turf, C.crimson][i];
    put(M.silver, cyl(-543, z, 0.1, 9, 0.07, 0.05, 8)); put(tone, box(fr, 0.95, 0, 7.6, 1.8, 1.2, 0.06));
  });
  for (const c of MP.CANOPIES) emitGateCanopy(ctx, M.beige, M.white, c.x0, c.x1, c.z, fid);
  { const b = MP.BOOTH, fr = frame(b.x, b.z, 0);
    put(C.charcoal, box(fr, 0, 0, -0.15, b.lx + 0.2, 0.5, b.lz + 0.2)); put(M.white, box(fr, 0, 0, 0.35, b.lx, 0.9, b.lz)); put(C.glass, box(fr, 0, 0, 1.25, b.lx - 0.1, 1.1, b.lz - 0.1)); put(C.charcoal, box(fr, 0, 0, 2.35, b.lx + 0.6, 0.28, b.lz + 0.6)); }
  for (const [x, z] of MP.POTS) { put(M.white, cyl(x, z, 0.1, 0.8, 0.45, 0.65, 12)); put(M.grass, cyl(x, z, 0.84, 0.1, 0.55, 0.5, 10)); shrub(x, 0.92, z, 0.26, 0.46, 0.17); }
  ctx.state.EXTRA_TREES = ctx.state.EXTRA_TREES || [];
  for (const t of MP.TREES) ctx.state.EXTRA_TREES.push([...t, 1.1, 2]);
  const holes = MP.TREES.map(t => [t[0], t[1]]);
  for (const r of MP.SITE_RECTS) {
    (ctx.CUSTOM_NO_TREE_RECTS ||= []).push(...rectsWithHoles(r, holes.filter(([x, z]) => x > r[0] && x < r[1] && z > r[2] && z < r[3])));
    (ctx.CUSTOM_STERILE_RECTS ||= []).push(r);
  }
}

/* GEDUNG II podium: white panel front, Garuda panel, LED wall and roof court */
export function buildMk2Podium(ctx, M, { fid, ring }) {
  const { LMK, box, cyl, ext, matAndesite, matTerra } = ctx, { frame, hollowParapet, safeInset } = ctx.LK;
  const C = palette(ctx), put = (m, g) => LMK.put(m, g, fid), { gf, roof, front: f } = MP.MK2;
  put(matAndesite, ext([ring], -0.15, 0.4));
  put(C.green, ext([safeInset(ring, 1.4)], 0.4, gf));
  put(C.panel, ext([ring], gf, gf + 1.5));
  put(C.glass, ext([safeInset(ring, 0.6)], gf + 1.5, roof - 1.0));
  for (const y of [gf + 4.4]) put(C.panel, ext([ring], y, y + 1.5));
  put(C.panel, ext([ring], roof - 1.0, roof - 0.1));
  put(C.deck, ext([safeInset(ring, 0.3)], roof - 0.3, roof));
  put(C.panel, hollowParapet(ring, roof - 0.1, roof + 1.0, 0.05, 0.5));
  const F = frame(f.x, (f.z0 + f.z1) / 2, -Math.PI / 2), w = f.z1 - f.z0;
  put(C.panel, box(F, 0, -3.8, gf, w + 0.5, f.top - gf, 8.6));
  for (let y = gf + 2.1; y < f.top - 0.5; y += 2.1) put(C.deck, box(F, 0, 0.5, y, w + 0.52, 0.05, 0.06));
  for (let u = -w / 2 + 2.6; u < w / 2; u += 2.6) put(C.deck, box(F, u, 0.5, gf, 0.05, f.top - gf, 0.06));
  for (const u of [-w / 2 + 0.8, -2.6, 2.6, w / 2 - 0.8]) put(C.charcoal, box(F, u, -0.6, -0.15, 1.5, gf + 0.15, 1.5));
  put(C.charcoal, box(F, 0, 2.2, gf - 0.55, w + 1, 0.5, 4.4));
  for (const u of [-6.2, 6.2]) put(M.matCivicAlu, cyl(...F.P(u, 3.9), 0, gf - 0.5, 0.18, 0.18, 10));
  const uOf = z => (f.z0 + f.z1) / 2 - z;
  { const G = MP.GARUDA, u = uOf(G.z), yM = G.y1 - 3.6;
    put(C.crimson, box(F, u, 0.55, G.y0, G.w, G.y1 - G.y0, 0.6));
    mountLogoOnFrame(ctx, F, u, 0.9, yM, 4.0, 4.0, 0, mkOfficialLogoMat(ctx, 'garuda-pancasila', { mode: 'cutout', wPx: 512, hPx: 512, nightGain: 1.5 }));
    textOn(LMK, M.matCivicWhite, 'MAHKAMAH KONSTITUSI', F, u, 0.85, yM - 3.0, 0.3, 0.06, fid, 0.08); textOn(LMK, M.matCivicWhite, 'REPUBLIK INDONESIA', F, u, 0.85, yM - 3.55, 0.3, 0.06, fid, 0.08); }
  { const L = MP.LED, u = uOf(L.z), h = L.y1 - L.y0;
    put(C.bronze, box(F, u, 0.62, L.y0, L.w, h, 0.4));
    ctx.putArchSign(ctx.mkCanvasPBR(384, 288, 'mk2Led', (c, W, Hh) => {
      const g = c.createLinearGradient(0, 0, W, Hh); g.addColorStop(0, '#0f57a8'); g.addColorStop(1, '#2d8fd6');
      c.fillStyle = g; c.fillRect(0, 0, W, Hh);
      c.fillStyle = '#e9d7a6'; c.fillRect(W * 0.08, Hh * 0.2, W * 0.34, Hh * 0.56);
      c.fillStyle = '#7a5a2a'; for (let i = 0; i < 6; i++) c.fillRect(W * 0.12, Hh * (0.27 + i * 0.075), W * (i === 5 ? 0.16 : 0.26), Hh * 0.022);
      c.fillStyle = '#ffffff'; c.font = '700 29px sans-serif'; c.textBaseline = 'middle'; c.fillText('MAHKAMAH', W * 0.47, Hh * 0.36); c.fillText('KONSTITUSI', W * 0.47, Hh * 0.52);
      c.fillStyle = '#e2c230'; c.fillRect(0, Hh * 0.88, W, Hh * 0.12);
    }, { emissive: 0xffffff, emissiveIntensity: 0.55, roughness: 0.3 }), L.w - 0.3, h - 0.3, F, u, 0.86, (L.y0 + L.y1) / 2); }
  for (const [x, z] of MP.CARS2) M.putParkedCar(x, z, 0, z < -1083 ? M.matCarBlack : M.matCarSilver, 0.2, false);

  { const A = MP.COURT_SKIRT, B = MP.COURT, yo = roof + 0.35, yi = roof + 2.5;
    const O = [[A.x0, A.z0], [A.x1, A.z0], [A.x1, A.z1], [A.x0, A.z1]], I = [[B.x0, B.z0], [B.x1, B.z0], [B.x1, B.z1], [B.x0, B.z1]];
    put(C.panel, ext([O, [...I].reverse()], roof - 0.05, yo));
    const pts = [];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, a = [O[i][0], yo, O[i][1]], b = [O[j][0], yo, O[j][1]], c = [I[j][0], yi, I[j][1]], d = [I[i][0], yi, I[i][1]]; pts.push(a, b, c, a, c, d); }
    put(C.maroon, sloped(pts));
    put(C.panel, hollowParapet(I, roof, yi + 0.2, 0, 0.35));
    put(C.turf, ext([rectRing(B.x0 + 0.35, B.x1 - 0.35, B.z0 + 0.35, B.z1 - 0.35)], roof, roof + 0.08));
    const p = MP.COURT_PAVILION, fp = frame((p.x0 + p.x1) / 2, (p.z0 + p.z1) / 2, 0), pw = p.x1 - p.x0, pd = p.z1 - p.z0;
    for (const su of [-1, 0, 1]) for (const sv of [-1, 1]) put(M.matCivicWhite, cyl(...fp.P(su * (pw / 2 - 0.5), sv * (pd / 2 - 0.5)), roof, 3.1, 0.16, 0.16, 8));
    put(M.matCivicSand, box(fp, 0, 0, roof + 3.1, pw, 0.35, pd)); put(matTerra, box(fp, 0, 0, roof + 0.08, pw - 0.6, 0.06, pd - 0.6));
    for (let x = B.x0 + 8; x < B.x1 - 2; x += 3) { put(M.matCivicWhite, cyl(x, B.z0 + 1.6, roof + 0.08, 0.72, 0.08, 0.08, 6)); put(M.matCivicWhite, cyl(x, B.z0 + 1.6, roof + 0.8, 0.06, 0.6, 0.6, 12)); } }
}

/* GEDUNG II tower: stepped white wings around a dark inverted triangle, maroon octagon roof */
export function buildMk2Tower(ctx, M, { fid, o }) {
  const { LMK, box, cyl, ext, matAndesite } = ctx, { frame } = ctx.LK, C = palette(ctx), put = (m, g) => LMK.put(m, g, fid);
  const T = MP.TOWER2, H = T.h, um = (o.u0 + o.u1) / 2, vm = (o.v0 + o.v1) / 2;
  const rect = d => [o.P(o.u0 - d, o.v0 - d), o.P(o.u1 + d, o.v0 - d), o.P(o.u1 + d, o.v1 + d), o.P(o.u0 - d, o.v1 + d)];
  put(matAndesite, ext([rect(0)], -0.15, 0.6)); put(C.green, ext([rect(-1.2)], 0.6, 5)); put(C.panel, ext([rect(0)], 4.2, 5));
  put(C.glass, ext([rect(-1.1)], 5, H)); put(C.bronze, ext([rect(-0.15)], H - T.top, H));
  const faces = [[um, o.v1, o.v, o.L], [um, o.v0, [-o.v[0], -o.v[1]], o.L], [o.u1, vm, o.u, o.W], [o.u0, vm, [-o.u[0], -o.u[1]], o.W]];
  const yB = 5, yT = H - T.top, yV = yB + (yT - yB) * T.wingV;
  for (const [fu, fv, n, len] of faces) {
    const [x, z] = o.P(fu, fv), fr = frame(x, z, Math.atan2(-n[0], n[1])), hw = len / 2;
    const uIn = y => y <= yV ? T.cb : T.cb + (hw - 1.2 - T.cb) * (y - yV) / (yT - yV);
    for (const s of [-1, 1]) {
      const sh = new THREE.Shape([[hw, yB], [hw, yT], [hw - 1.2, yT], [T.cb, yV], [T.cb, yB]].map(([u, y]) => new THREE.Vector2(u * s, y)));
      for (let y = yB + 1.1; y + 1.8 < yT - 0.6; y += 3.4) {
        const a = uIn(y + 1.8) + (y + 1.8 > yV ? 1.1 : 0.6), b = hw - 0.9, n2 = Math.floor((b - a + 0.35) / 2.35);
        for (let k = 0; k < n2; k++) {
          const w0 = b - k * 2.35, w1 = w0 - 2.0;
          sh.holes.push(new THREE.Path([[w0 * s, y], [w1 * s, y], [w1 * s, y + 1.8], [w0 * s, y + 1.8]].map(p => new THREE.Vector2(p[0], p[1]))));
        }
      }
      put(C.panel, upright(fr, sh, 1.0, -1.0));
    }
    for (let y = yB; y < yT - 1; y += 3.4) {
      const [bx, bz] = fr.P(0, -1.1);
      put(C.panel, cyl(bx, bz, y, 1.0, 2.5, 2.5, 20)); put(C.glass, cyl(bx, bz, y + 1.0, 2.4, 2.1, 2.1, 16));
    }
    for (let y = yV + 3; y < yT; y += 3.4) put(C.charcoal, box(fr, 0, -1.0, y, (uIn(y) - 0.4) * 2, 0.35, 0.3));
    for (const s of [-1, 1]) put(C.panel, box(fr, s * 2.9, -0.9, yB, 0.5, yT - yB, 0.5));
    const hT = Math.min(1.5, (len * 0.62) / measure3DText('MAHKAMAH KONSTITUSI', 1, 0.2));
    if (n[0] > 0.7) textOn(LMK, M.matCivicWhite, 'MAHKAMAH KONSTITUSI', fr, 0, -0.12, H - T.top + 0.8, hT, 0.2, fid, 0.2);
  }
  put(C.deck, ext([rect(1.1)], H, H + 0.6));
  { const yo = H + 0.6, yi = H + 5.4, Oc = [], pts = [], k8 = k => Math.PI / 8 + k * Math.PI / 4;
    for (let k = 0; k < 8; k++) { const [x, z] = o.P(um + Math.cos(k8(k)) * T.octR, vm + Math.sin(k8(k)) * T.octR); Oc.push([x, yi, z]); }
    const R = (u, v) => { const [x, z] = o.P(u, v); return [x, yo, z]; };
    const [U0, U1, V0, V1] = [o.u0 - 0.8, o.u1 + 0.8, o.v0 - 0.8, o.v1 + 0.8], e = T.octR * Math.sin(Math.PI / 8);
    const corner = [R(U1, V1), R(U0, V1), R(U0, V0), R(U1, V0)];
    const side = [[R(um + e, V1), R(um - e, V1)], [R(U0, vm + e), R(U0, vm - e)], [R(um - e, V0), R(um + e, V0)], [R(U1, vm - e), R(U1, vm + e)]];
    for (let q = 0; q < 4; q++) {
      const a = Oc[(q * 2 + 1) % 8], b = Oc[(q * 2 + 2) % 8], cPrev = Oc[(q * 2) % 8], [sa, sb] = side[q], prev = side[(q + 3) % 4][1];
      pts.push(sa, sb, b, sa, b, a, corner[q], sa, a, corner[q], a, cPrev, corner[q], cPrev, prev);
      for (const p of [a, cPrev]) put(M.matCivicWhite, tubeBetween([corner[q][0], corner[q][1] + 0.1, corner[q][2]], [p[0], p[1] + 0.1, p[2]], 0.16, 5));
    }
    put(C.maroon, sloped(pts));
    const oct = r => Array.from({ length: 8 }, (_, k) => o.P(um + Math.cos(k8(k)) * r, vm + Math.sin(k8(k)) * r));
    put(C.panel, ext([oct(T.octR), oct(T.octR - 0.7).reverse()], H + 0.6, yi + 0.5)); put(C.deck, ext([oct(T.octR - 0.5)], H + 0.5, H + 2.6));
    for (const [du, dv] of [[-3, -2.4], [-3, 2.4]]) { put(M.matCivicWhite, box(o, um + du, vm + dv, H + 2.6, 4.2, 2.2, 3.8)); put(C.charcoal, cyl(...o.P(um + du, vm + dv), H + 4.8, 0.2, 1.3, 1.3, 16)); }
    put(M.matCivicAlu, box(o, um + 2.6, vm - 2.6, H + 2.6, 3.6, 1.6, 2.6)); put(M.matCivicSlate, box(o, um + 2.6, vm + 2.4, H + 2.6, 3.2, 1.9, 3));
    const [ax, az] = o.P(um, vm);
    for (const p of Oc.filter((_, i) => i % 2)) put(M.matCivicWhite, tubeBetween(p, [ax, H + 10.6, az], 0.12, 6));
    put(M.matCivicWhite, cyl(ax, az, H + 10.2, 5, 0.12, 0.03, 6)); }
  { const B = MP.REAR, fW = frame(o.P(o.u0, vm)[0], B.z, Math.PI / 2), fN = frame(B.wallX, B.z, Math.PI / 2);
    put(C.panel, box(fW, 0, 1.6, 4.6, 15, 1.9, 4.0)); for (const u of [-6.6, -2.2, 2.2, 6.6]) put(C.panel, box(fW, u, 3.0, -0.15, 0.8, 4.8, 0.8));
    textOn(LMK, C.crimson, 'MAHKAMAH KONSTITUSI', fW, 0, 3.6, 5.1, 0.8, 0.14, fid);
    put(C.bronze, box(fN, 0, 0, -0.15, B.len, 2.0, 0.5));
    textOn(LMK, C.crimson, 'KEPANITERAAN DAN SEKRETARIAT JENDERAL', fN, 0, 0.25, 1.15, 0.36, 0.06, fid, 0.08); textOn(LMK, C.crimson, 'MAHKAMAH KONSTITUSI', fN, 0, 0.25, 0.55, 0.36, 0.06, fid, 0.08); }
}
