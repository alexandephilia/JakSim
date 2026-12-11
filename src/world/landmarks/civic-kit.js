import * as THREE from 'three';
import { put3DText } from './text-3d.js';

const inRing = (W, x, z) => { let c = false; for (let i = 0, j = W.length - 1; i < W.length; j = i++) { const [xi, zi] = W[i], [xj, zj] = W[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
const cache = new WeakMap(), BED_Y = 0.205;

/* Shared materials and builders for Jakarta Pusat civic compounds */
export function civicKit(ctx) {
  if (!cache.has(ctx)) cache.set(ctx, build(ctx));
  return cache.get(ctx);
}

function build(ctx) {
  const { LMK, archGlassPBR, archSolidPBR, box, cyl, edges, ext, lampLM, matAndesite, spireM, stoneLM, w1PO } = ctx;
  const { frame, hollowParapet, offR, polyLimasan, safeInset } = ctx.LK;
  const solid = (color, key, roughness = 0.6, metalness = 0.04) => archSolidPBR(new THREE.MeshStandardMaterial({ color, roughness, metalness }), key, { scale: 0.36, wetK: 0.22 });
  const white = solid(0xd9d8d2, 'prWhite', 0.5), cream = solid(0xc9c1ae, 'prCream'), maroon = solid(0x3f1a1e, 'prMaroon', 0.82), deck = solid(0x83857f, 'prDeck', 0.86);
  const hedge = solid(0x2b5424, 'prHedge', 0.92), turf = solid(0x38602c, 'prTurf', 0.92), soil = solid(0x5f4a38, 'prSoil', 0.95), path = solid(0x77695c, 'prPath', 0.9), kerb = solid(0x7d4a3a, 'prKerb', 0.86), pave = solid(0x86817a, 'prPave', 0.84);
  const asph = solid(0x34373c, 'prAsph', 0.86), iron = solid(0x17191b, 'prIron', 0.44, 0.5), gothic = solid(0x1f5c44, 'prGothic', 0.5, 0.3), brick = solid(0x8d4f40, 'prBrick', 0.8);
  const tones = [solid(0x9a9b98, 'prTombA', 0.72), solid(0x7b7d7c, 'prTombB', 0.8), solid(0xb9b7b0, 'prTombC', 0.62)], marble = solid(0xd6d3ca, 'prMarble', 0.5);
  const glass = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x23323c, roughness: 0.08, metalness: 0.16, ...w1PO }), 'prGlass', { floorH: 3.5, bayW: 2, envBoost: 1.6, nightLit: 1.1 });
  const teal = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x2c6468, roughness: 0.07, metalness: 0.18, ...w1PO }), 'prTeal', { floorH: 3.8, bayW: 2.2, envBoost: 1.9, nightLit: 1.2 });
  const carMats = [solid(0xb9bfc5, 'prCarA', 0.3, 0.5), solid(0x1f2328, 'prCarB', 0.3, 0.5), solid(0xdfe1e2, 'prCarC', 0.3, 0.4), solid(0x7a1f22, 'prCarD', 0.3, 0.4)];
  const outFrame = (x, z, nx, nz) => frame(x, z, Math.atan2(-nx, nz));
  const rectRing = (fr, hu, hv) => [[-hu, -hv], [hu, -hv], [hu, hv], [-hu, hv]].map(([u, v]) => fr.P(u, v));
  const text = (mat, t, fr, u, v, y, h, fid, depth = 0.12, track = 0.12) => { const [x, z] = fr.P(u, v); put3DText(LMK, mat, t, x, y, z, fr.v[0], fr.v[1], h, depth, fid, track, 0.06); };
  const car = (x, z, yaw, y0, i) => {
    const f = frame(x, z, yaw), m = carMats[((i % 4) + 4) % 4];
    LMK.put(m, box(f, 0, 0, y0 + 0.25, 4.3, 0.62, 1.75), -1); LMK.put(iron, box(f, -0.15, 0, y0 + 0.87, 2.4, 0.48, 1.55), -1); LMK.put(m, box(f, -0.15, 0, y0 + 1.35, 2.1, 0.07, 1.5), -1);
    LMK.put(iron, box(f, 0, 0, y0 + 0.02, 3.4, 0.3, 1.6), -1);
  };
  const lantern = (x, z, y0) => { LMK.put(spireM, cyl(x, z, y0 - 0.1, 3.6, 0.1, 0.06, 6), -1); LMK.put(lampLM, new THREE.SphereGeometry(0.22, 8, 6).translate(x, y0 + 3.65, z), -1); };
  const angel = (x, z, y0, s, yaw, fid) => {
    const f = frame(x, z, yaw);
    LMK.put(marble, cyl(x, z, y0, 1.5 * s, 0.42 * s, 0.22 * s, 10), fid); LMK.put(marble, new THREE.SphereGeometry(0.19 * s, 10, 8).translate(x, y0 + 1.72 * s, z), fid);
    for (const k of [-1, 1]) {
      LMK.put(marble, new THREE.BoxGeometry(0.62 * s, 1.25 * s, 0.1 * s).rotateZ(-k * 0.35).translate(k * 0.42 * s, 1.15 * s, -0.2 * s).rotateY(f.ry).translate(x, y0, z), fid);
      LMK.put(marble, new THREE.BoxGeometry(0.13 * s, 0.7 * s, 0.13 * s).rotateX(-0.5).translate(k * 0.24 * s, 1.05 * s, 0.2 * s).rotateY(f.ry).translate(x, y0, z), fid);
    }
  };
  const fenceRun = (a, b, fid) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), f = frame((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(b[1] - a[1], b[0] - a[0])), n = Math.max(1, Math.round(l / 5)), sp = l / n;
    LMK.put(white, box(f, 0, 0, -0.15, l, 0.75, 0.3), fid);
    for (const y of [0.75, 1.9]) LMK.put(iron, box(f, 0, 0, y, l, 0.06, 0.05), fid);
    for (let u = -l / 2 + 0.2; u < l / 2; u += 0.34) LMK.put(iron, box(f, u, 0, 0.6, 0.04, 1.6, 0.04), fid);
    for (let i = 0; i < n; i++) { const u = -l / 2 + i * sp; LMK.put(white, box(f, u, 0, -0.15, 0.55, 2.55, 0.55), fid); LMK.put(white, box(f, u, 0, 2.4, 0.75, 0.16, 0.75), fid); }
  };

  /* Civic slab block: glazed floors, spandrels, piers; maroon hip roof with a white flat rim, or a flat plant roof */
  const civicBlock = ({ fid, ring, o }, { H, floors, roof, rise = 5, wall = white, tile = maroon, inset = 9 }) => {
    const gf = Math.min(4.2, H / floors + 0.5), fh = (H - gf) / Math.max(1, floors - 1), put = (m, g) => LMK.put(m, g, fid);
    put(turf, ext([offR(ring, 1.8)], -0.15, BED_Y));
    put(matAndesite, ext([ring], -0.15, 0.5)); put(glass, ext([safeInset(ring, 0.65)], 0.5, H - 0.4));
    for (let k = 0; k < floors; k++) { const y = k ? gf + (k - 1) * fh : 0.5; put(wall, ext([safeInset(ring, 0.08)], y, y + (k ? fh * 0.42 : 0.9))); }
    put(wall, ext([ring], H - 0.9, H));
    for (const e of edges(ring, 5)) {
      const n = Math.max(1, Math.round(e.l / 4.4));
      const f = outward(e, ring);
      for (let i = 0; i < n; i++) if (i !== n >> 1) put(hedge, box(f, -e.l / 2 + (i + 0.5) * e.l / n, 1, 0.1, e.l / n - 1.2, 0.75, 0.8));
      for (let i = 0; i <= n; i++) put(wall, box(f, -e.l / 2 + i * e.l / n, -0.1, 0, i % n ? 0.5 : 1.1, H - 0.2, 0.75));
      if (H > 14) for (let i = 0; i < n; i += 3) for (let k = 1; k < floors - 1; k += 2) put(cream, box(f, -e.l / 2 + (i + 0.5) * e.l / n, 0.25, gf + k * fh + 0.2, 0.9, 0.6, 0.4));
    }
    if (roof === 'hip') {
      put(wall, ext([offR(ring, 1.3)], H, H + 0.45)); put(tile, polyLimasan(safeInset(ring, 1), H + 0.45, rise, 0.2, Math.min(inset, (Math.min(o.L, o.W) / 2 - 1) * 0.8), 4));
    } else {
      put(deck, ext([safeInset(ring, 0.3)], H - 0.1, H + 0.06)); put(wall, hollowParapet(ring, H - 0.1, H + 1.1, 0.05, 0.45));
      const um = (o.u0 + o.u1) / 2, vm = (o.v0 + o.v1) / 2, hit = (u, v, m) => { const r = safeInset(ring, m), [x, z] = o.P(u, v); return inRing(r, x, z); };
      if (hit(um, vm, 3)) { put(wall, box(o, um, vm, H, 6, 3, 4.6)); put(deck, box(o, um, vm, H + 3, 6.5, 0.2, 5.1)); }
      for (let u = o.u0 + 4; u < o.u1 - 3; u += 5.5) for (const v of [vm - 3.4, vm + 3.4]) if (Math.abs(u - um) > 6 && hit(u, v, 2)) {
        if (Math.round(u) % 3) { put(cream, box(o, u, v, H + 0.06, 1.8, 1.1, 1.3)); put(iron, cyl(...o.P(u, v), H + 1.16, 0.08, 0.5, 0.5, 12)); } else put(stoneLM, cyl(...o.P(u, v), H + 0.06, 1.9, 0.85, 0.85, 14));
      }
    }
    return put;
  };
  const faceFrame = (o, dx, dz) => {
    const um = (o.u0 + o.u1) / 2, vm = (o.v0 + o.v1) / 2, all = [[o.u, um + o.L / 2, vm, o.W], [[-o.u[0], -o.u[1]], um - o.L / 2, vm, o.W], [o.v, um, vm + o.W / 2, o.L], [[-o.v[0], -o.v[1]], um, vm - o.W / 2, o.L]];
    const [n, u, v, w] = all.sort((p, q) => (q[0][0] * dx + q[0][1] * dz) - (p[0][0] * dx + p[0][1] * dz))[0];
    return { fr: outFrame(...o.P(u, v), n[0], n[1]), w };
  };


  /* Upright extrusion of a (u, y) outline; the extrusion runs along the frame's outward v */
  const upright = (fr, pts, depth, v0) => {
    const [x, z] = fr.P(0, 0);
    return new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), { depth, bevelEnabled: false }).translate(0, 0, v0)
      .applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(fr.u[0], 0, fr.u[1]), new THREE.Vector3(0, 1, 0), new THREE.Vector3(fr.v[0], 0, fr.v[1]))).translate(x, 0, z);
  };
  const outward = (e, ring) => {
    const x = (e.a[0] + e.b[0]) / 2, z = (e.a[1] + e.b[1]) / 2, s = inRing(ring, x + e.n[0] * 0.4, z + e.n[1] * 0.4) ? -1 : 1;
    return outFrame(x, z, e.n[0] * s, e.n[1] * s);
  };
  /* White colonial villa or wing: plinth, deep piers, recessed glazing, tiled hip roof */
  const colonial = ({ fid, ring, o }, { H = 7, rise = 4, tile = maroon, wall = white, roofs = null } = {}) => {
    const put = (m, g) => LMK.put(m, g, fid);
    put(matAndesite, ext([ring], -0.15, 0.6)); put(glass, ext([safeInset(ring, 0.6)], 0.6, H - 0.4));
    put(wall, ext([ring], 0.6, 1.5)); put(wall, ext([ring], H - 1.3, H)); put(wall, ext([offR(ring, 0.5)], H - 0.35, H + 0.05));
    if (H > 9) put(wall, ext([safeInset(ring, 0.05)], H / 2 - 0.5, H / 2 + 0.7));
    for (const e of edges(ring, 2.5)) {
      const f = outward(e, ring), n = Math.max(1, Math.round(e.l / 3.4));
      for (let i = 0; i <= n; i++) put(wall, box(f, -e.l / 2 + i * e.l / n, -0.22, 0.6, i % n ? 1.5 : 0.9, H - 0.8, 0.6));
      for (let i = 0; i < n; i++) put(white, box(f, -e.l / 2 + (i + 0.5) * e.l / n, -0.52, 1.5, 0.1, H - 2.8, 0.12));
      if (e.l > 9) for (let i = 0; i < n; i++) if (i !== n >> 1) put(hedge, box(f, -e.l / 2 + (i + 0.5) * e.l / n, 1, 0.1, e.l / n - 1.3, 0.7, 0.8));
    }
    for (const r of roofs || []) put(tile, polyLimasan(r.ring, H + 0.05, r.rise, 1, r.inset, 4));
    if (!roofs) put(tile, polyLimasan(ring, H + 0.05, rise, 1, Math.min(9, (Math.min(o.L, o.W) / 2 - 1) * 0.85), 4));
    return put;
  };
  /* Classical porch: steps, columns, entablature, pediment and a gable running back into the roof */
  const porch = (fr, { w, d, h, rise, cols = 6, back = 5, tile = maroon, fid }) => {
    const put = (m, g) => LMK.put(m, g, fid);
    put(stoneLM, box(fr, 0, d / 2, -0.15, w + 0.8, 0.75, d)); put(stoneLM, box(fr, 0, d + 0.4, -0.15, w + 0.8, 0.5, 0.8)); put(stoneLM, box(fr, 0, d + 1, -0.15, w + 0.8, 0.3, 0.7));
    for (let i = 0; i < cols; i++) {
      const [x, z] = fr.P(-w / 2 + 0.7 + i * (w - 1.4) / (cols - 1), d - 0.9);
      put(white, cyl(x, z, 0.6, 0.3, 0.6, 0.56, 14)); put(white, cyl(x, z, 0.9, h - 1.3, 0.42, 0.34, 14)); put(white, cyl(x, z, h - 0.4, 0.4, 0.4, 0.6, 14));
    }
    put(white, box(fr, 0, d / 2, h, w, 1, d)); put(white, box(fr, 0, d / 2 + 0.2, h + 1, w + 0.9, 0.25, d + 0.5)); put(lampLM, box(fr, 0, d / 2, h - 0.1, 0.6, 0.1, 0.6));
    put(white, upright(fr, [[-w / 2, h + 1.25], [w / 2, h + 1.25], [0, h + 1.25 + rise]], 0.5, d - 0.5));
    const sl = Math.hypot(w / 2 + 0.5, rise), th = Math.atan2(rise, w / 2 + 0.5), [x, z] = fr.P(0, (d - back) / 2);
    for (const s of [-1, 1]) put(tile, new THREE.BoxGeometry(sl, 0.2, d + back + 0.6).rotateZ(-s * th).translate(s * (w / 2 + 0.5) / 2, h + 1.3 + rise / 2, 0).rotateY(fr.ry).translate(x, 0, z));
  };
  /* High-rise with white spandrel bands, recessed strip windows and a stepped crown */
  const bandTower = ({ fid, ring, cx, cz }, { H, base = 9, step = 3.7, band = 1.9 }) => {
    const put = (m, g) => LMK.put(m, g, fid);
    put(matAndesite, ext([ring], -0.15, 0.7)); put(glass, ext([safeInset(ring, 1.4)], 0.7, base)); put(glass, ext([safeInset(ring, 0.6)], base, H - 0.5));
    put(white, ext([ring], base - 1.2, base + 3));
    for (let y = base + 3 + step - band; y + band < H - 1; y += step) put(white, ext([ring], y, y + band));
    put(white, ext([ring], H - 2.2, H)); put(deck, ext([safeInset(ring, 0.4)], H, H + 0.08)); put(white, hollowParapet(ring, H - 0.1, H + 1.1, 0.05, 0.45));
    for (const e of edges(ring, 3)) {
      const f = outward(e, ring), n = Math.max(1, Math.round(e.l / 7.5));
      for (let i = 0; i <= n; i++) put(white, box(f, -e.l / 2 + i * e.l / n, -0.4, 0, i % n ? 0.9 : 1.6, i % n ? base : H, 0.9));
      for (let u = -e.l / 2 + 0.6; u < e.l / 2; u += 1.2) put(white, box(f, u, 0.05, base - 1, 0.2, 3.8, 0.16));
    }
    let y = H;
    for (const [m, h] of [[3, 4], [5.5, 3.2]]) { const r = safeInset(ring, m); put(glass, ext([safeInset(r, 0.4)], y, y + h)); for (const k of [0, 0.36, 0.72]) put(white, ext([r], y + h * k, y + h * (k + 0.2))); y += h; put(white, ext([r], y - 0.5, y + 0.3)); y += 0.3; }
    for (const [dx, dz, h] of [[-2, 0, 9], [2, 1, 6]]) put(iron, cyl(cx + dx, cz + dz, y, h, 0.12, 0.05, 6));
    return put;
  };

  return { angel, asph, bandTower, box, brick, car, carMats, civicBlock, colonial, cream, deck, faceFrame, fenceRun, glass, gothic, hedge, iron, kerb, lantern, marble, maroon, outFrame, outward, path, pave, porch, rectRing, soil, solid, teal, text, tones, turf, upright, white };
}
