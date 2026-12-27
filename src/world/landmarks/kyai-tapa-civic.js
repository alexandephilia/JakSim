import * as THREE from 'three';
import { civicKit } from './civic-kit.js';
import { streetKit } from './grogol-campus.js';
import { inPoly } from './grogol-campus-plan.js';
import { createJakartaUrbanProps } from './jakarta-urban-props.js';
import { mkOfficialLogoMat, mountLogoOnFrame } from './official-logos.js';
import { mk3DChannelMat, put3DBcaLogo } from './text-3d.js';
import * as KP from './kyai-tapa-plan.js';

export function initKyaiTapaCivic(ctx) {
  const { LMK, addDet, box, cyl, edges, ext, lampLM, matAndesite, matSolar, patch, rep, stoneLM } = ctx;
  const { frame, hollowParapet, offR, polyLimasan, safeInset } = ctx.LK;
  const K = civicKit(ctx), { asph, brick, car, civicBlock, deck, glass, hedge, iron, outFrame, outward, pave, porch, solid, teal, text, turf, upright, white } = K;
  const props = createJakartaUrbanProps(ctx), { moto } = streetKit(ctx);
  const concrete = solid(0xb7b4ab, 'ktConcrete', 0.7), taupe = solid(0x73695f, 'ktTaupe', 0.6), metal = solid(0xa7adb1, 'ktMetal', 0.45, 0.35), grey = solid(0x7e8388, 'ktGrey', 0.6), dark = solid(0x3b3f43, 'ktDarkTile', 0.75);
  const orange = solid(0xc9582b, 'ktOrange', 0.5), terracotta = solid(0x9a4a35, 'ktTerra', 0.8), perf = solid(0xdfe2e3, 'ktPerf', 0.42, 0.12), purple = solid(0x54324f, 'ktPurple', 0.6), earth = solid(0x5c554c, 'ktEarth', 0.94), yellow = solid(0xd9a51f, 'ktYellow', 0.55), green = solid(0x3d7a52, 'ktCrown', 0.4, 0.3), blue = solid(0x1f4f8f, 'ktBlue', 0.5), mosaic = solid(0x5f95ad, 'ktMosaic', 0.4), red = solid(0xa8242b, 'ktRed', 0.5);
  const chWhite = mk3DChannelMat(patch, rep, 'ktWhite', 0xf2f1ec), chDark = mk3DChannelMat(patch, rep, 'ktDark', 0x23262a, 'vec3(0.5, 0.55, 0.6)', { dayGlow: 0, nightGlow: 0.5 }), chRed = mk3DChannelMat(patch, rep, 'ktRed', 0x8c2038, 'vec3(0.9, 0.15, 0.25)', { dayGlow: 0.02, nightGlow: 1.2 });
  const site = (m, g) => LMK.put(m, g, -1);
  const slab = (m, [x0, x1, z0, z1], y0, y1, fid = -1) => LMK.put(m, box(frame((x0 + x1) / 2, (z0 + z1) / 2, 0), 0, 0, y0, x1 - x0, y1 - y0, z1 - z0), fid);
  const north = (x, z) => outFrame(x, z, 0, -1);
  const logo = (id, opts = {}) => mkOfficialLogoMat(ctx, id, { mode: 'cutout', wPx: 512, hPx: 512, ...opts });
  const hash = (a, b) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };

  /* Deck, parapet and plant that only ever lands inside the roof ring */
  const roofKit = (ring, H, fid, { keep = () => false, step = 5.5 } = {}) => {
    const put = (m, g) => LMK.put(m, g, fid), inner = safeInset(ring, 2.4), xs = ring.map(p => p[0]), zs = ring.map(p => p[1]);
    put(deck, ext([safeInset(ring, 0.3)], H - 0.1, H + 0.06)); put(white, hollowParapet(ring, H - 0.1, H + 1.1, 0.05, 0.4));
    for (let x = Math.min(...xs) + 3; x < Math.max(...xs); x += step) for (let z = Math.min(...zs) + 3; z < Math.max(...zs); z += step) {
      if (keep(x, z) || ![-1.2, 1.2].every(q => inPoly(inner, x + q, z + q) && inPoly(inner, x + q, z - q))) continue;
      const h = hash(x, z), f = frame(x, z, 0);
      if (h < 0.34) { put(grey, box(f, 0, 0, H + 0.06, 2, 1.1, 1.4)); put(iron, cyl(x, z, H + 1.16, 0.08, 0.5, 0.5, 12)); }
      else if (h < 0.46) { put(blue, cyl(x, z, H + 0.5, 1.7, 0.75, 0.75, 14)); put(metal, box(f, 0, 0, H + 0.06, 1.7, 0.45, 1.7)); }
      else if (h < 0.62) put(matSolar, box(f, 0, 0, H + 0.4, 2.4, 0.1, 1.5));
    }
  };

  /* 1) TRISAKTI SCHOOL OF MANAGEMENT */
  addDet('w518483263', ({ r, fid, ring }) => {
    const H = r.h || 35, put = (m, g) => LMK.put(m, g, fid), fh = 3.5;
    put(matAndesite, ext([ring], -0.15, 0.6)); put(glass, ext([safeInset(ring, 0.8)], 0.6, H - 0.4)); put(concrete, ext([ring], H - 1.5, H));
    for (let y = 4; y < H - 2.5; y += fh) { put(concrete, ext([safeInset(ring, 0.1)], y - 0.9, y + 0.5)); put(concrete, ext([offR(ring, 0.55)], y + 0.5, y + 0.72)); put(concrete, ext([offR(ring, 0.3)], y + 0.2, y + 0.5)); }
    for (const e of edges(ring, 6)) { const f = outward(e, ring), n = Math.max(1, Math.round(e.l / 4.6)); for (let i = 0; i <= n; i++) put(concrete, box(f, -e.l / 2 + i * e.l / n, -0.2, 0, i % 2 ? 0.45 : 1, H - 0.6, 0.9)); }
    const wing = outFrame(-3728.6, -1731.5, -0.066, -0.998), arc = [];
    for (let i = 0; i <= 14; i++) { const a = Math.PI * i / 14; arc.push([Math.cos(a) * 7.2, H + 0.1 + Math.sin(a) * 2.1]); }
    roofKit(ring, H, fid, { keep: (x, z) => z > -1791 });
    put(metal, upright(wing, arc, 57, 0.8));
    for (let v = 5; v < 57; v += 6.5) put(grey, box(wing, 0, v, H + 2.1, 1.2, 0.45, 2));
    const f = north(-3746, -1804.2);
    put(taupe, upright(f, [[-5.4, 0], [5.4, 0], [6.6, H + 4.4], [-6.6, H + 4.4]], 1.4, -0.2));
    mountLogoOnFrame(ctx, f, 0, 1.34, H - 1.6, 6, 5.3, 0, logo('trisakti', { forceMonoColor: '#f4f1ea' }), { fid, label: 'TSM Trisakti' });
    text(chWhite, 'TRISAKTI', f, 0, 1.2, H - 7.2, 1.35, fid, 0.2); text(chWhite, 'SCHOOL OF', f, 0, 1.2, H - 8.9, 0.7, fid, 0.16); text(chWhite, 'MANAGEMENT', f, 0, 1.2, H - 10.1, 0.7, fid, 0.16);
    const d = north(-3731, -1804.6);
    put(taupe, box(d, 0, 3, 4.3, 12, 0.6, 6)); put(lampLM, box(d, 0, 3, 4.2, 8, 0.1, 0.6)); for (const u of [-5.2, 5.2]) put(concrete, cyl(...d.P(u, 5.2), 0, 4.3, 0.32, 0.32, 12));
  });

  /* 2) GLORIA SUITES */
  addDet('w156926483', ({ fid, ring, cx, cz }) => {
    const H = 56, P = 21, put = (m, g) => LMK.put(m, g, fid);
    put(matAndesite, ext([ring], -0.15, 0.5)); put(glass, ext([safeInset(ring, 1.8)], 0.5, 5)); put(teal, ext([safeInset(ring, 0.7)], 5, P - 0.3));
    for (let y = 5; y < P; y += 4) put(white, ext([safeInset(ring, 0.1)], y - 0.6, y + 0.9)); put(white, ext([ring], P - 1.4, P));
    for (const e of edges(ring, 8)) { const f = outward(e, ring), n = Math.round(e.l / 6); for (let i = 0; i <= n; i++) put(white, box(f, -e.l / 2 + i * e.l / n, -0.3, 0, i % n ? 0.6 : 1.8, P - 0.5, 0.9)); }
    const t = frame(cx, cz, -0.02);
    roofKit(ring, P, fid, { keep: (x, z) => Math.hypot(x - cx, z - cz) < 19 });
    for (const [w, d] of [[30, 17], [17, 30], [23.5, 23.5]]) {
      put(glass, box(t, 0, 0, P, w - 0.9, H - P, d - 0.9));
      for (let y = P; y < H; y += 3.5) put(white, box(t, 0, 0, y, w, 1.35, d));
      for (const s of [-1, 1]) {
        for (let u = -w / 2 + 0.6; u <= w / 2 - 0.5; u += (w - 1.2) / Math.round(w / 3.4)) put(white, box(t, u, s * (d / 2 - 0.35), P, 0.7, H - P, 0.8));
        for (let v = -d / 2 + 0.6; v <= d / 2 - 0.5; v += (d - 1.2) / Math.round(d / 3.4)) put(white, box(t, s * (w / 2 - 0.35), v, P, 0.8, H - P, 0.7));
      }
      put(deck, box(t, 0, 0, H, w - 0.6, 0.1, d - 0.6));
      for (const s of [-1, 1]) { put(white, box(t, 0, s * (d / 2 - 0.2), H, w, 1.1, 0.4)); put(white, box(t, s * (w / 2 - 0.2), 0, H, 0.4, 1.1, d)); }
    }
    for (const s of [-1, 1]) for (let y = P + 4.4; y < H - 3; y += 3.5) for (const u of [-4.2, 4.2]) { put(concrete, box(t, u, s * 15.5, y, 3.2, 0.18, 1.2)); put(iron, box(t, u, s * 16, y + 0.18, 3.2, 0.9, 0.06)); }
    put(white, box(t, 0, 0, H, 9, 4.2, 9)); put(deck, box(t, 0, 0, H + 4.2, 9.6, 0.25, 9.6)); for (const [u, v] of [[-9, 0], [9, 0], [0, 10]]) { put(blue, cyl(...t.P(u, v), H + 0.6, 1.8, 0.85, 0.85, 14)); put(grey, box(t, u + 2.2, v, H + 0.1, 1.7, 1.2, 1.4)); }
    const f = north(-3568.8, -1863.4), top = north(cx, cz - 15.3);
    for (const u of [-11, 11]) put(orange, box(f, u, 0.6, 5.2, 1.1, 14.6, 1.3)); put(orange, box(f, 0, 0.6, 19.8, 23.1, 1.1, 1.3)); put(orange, box(f, 0, 0.6, 5.2, 23.1, 0.7, 1.3));
    put(dark, box(f, 0, 2, 4.2, 40, 0.5, 4.2)); put(lampLM, box(f, 0, 2, 4.1, 34, 0.1, 0.4)); for (const u of [-18, -9, 9, 18]) put(white, cyl(...f.P(u, 3.6), 0, 4.2, 0.25, 0.25, 10));
    text(chDark, 'GLORIA', top, 0, 0.1, H - 3.2, 1.7, fid, 0.2); text(chDark, 'GLORIA SUITES', f, 0, 0.35, 17.55, 1.35, fid, 0.22);
    put(blue, box(f, 13.5, 4.1, 4.7, 9.5, 1.7, 0.3)); const [bx, bz] = f.P(13.5, 4.3); put3DBcaLogo(LMK, chWhite, iron, bx, 5.05, bz, f.v[0], f.v[1], 1, 0.18, fid);
    put(blue, box(f, -4.5, 4.1, 4.7, 9, 1.7, 0.3)); mountLogoOnFrame(ctx, f, -1.4, 4.34, 5.55, 1.5, 1.5, 0, logo('dominos'), { fid, label: 'Dominos Gloria' }); text(chWhite, "DOMINO'S", f, -5.4, 4.26, 5.15, 0.8, fid, 0.16);
  });

  /* 3) PLAZA TOYOTA, rooftop parking */
  addDet('w156926456', ({ fid, ring }) => {
    const H = 17, put = (m, g) => LMK.put(m, g, fid), f = north(-3510.5, -1868.3);
    put(matAndesite, ext([ring], -0.15, 0.4)); put(teal, ext([safeInset(ring, 1)], 0.4, 7)); put(perf, ext([safeInset(ring, 0.15)], 8.6, H)); put(white, ext([offR(ring, 0.35)], 6.8, 8.7));
    for (const e of edges(ring, 8)) {
      const o = outward(e, ring), n = Math.round(e.l / 6);
      for (let i = 0; i <= n; i++) put(white, box(o, -e.l / 2 + i * e.l / n, -0.5, 0, 0.6, 7, 0.6));
      for (let u = -e.l / 2 + 0.6; u < e.l / 2; u += 1.2) put(grey, box(o, u, -0.12, 8.7, 0.09, H - 8.8, 0.1));
      put(glass, box(o, 0, -0.1, 11.4, e.l - 6, 1.6, 0.16)); put(white, box(o, 0, 0, 11.1, e.l - 5.4, 0.3, 0.5));
    }
    put(asph, ext([safeInset(ring, 0.3)], H - 0.1, H + 0.06)); put(white, hollowParapet(ring, H - 0.1, H + 1.1, 0.05, 0.4));
    for (let k = 0; k < 13; k++) { const z = -1860 + k * 2.9; for (const x of [-3524.5, -3497.5]) { site(white, box(frame(x, z + 1.45, 0), 0, 0, H + 0.06, 4.6, 0.02, 0.1)); if (hash(x, k) < 0.75) car(x, z, 0, H + 0.06, k + (x > -3510 ? 2 : 0)); } if (k < 10 && hash(k, 7) < 0.7) car(-3511, z, Math.PI, H + 0.06, k * 3); }
    const ramp = frame(-3510, -1825, 0); put(white, box(ramp, 0, 0, H, 9, 3.4, 8)); put(deck, box(ramp, 0, 0, H + 3.4, 9.6, 0.25, 8.6)); put(iron, box(ramp, 0, -4.03, H + 0.2, 5, 2.6, 0.1));
    put(white, box(f, 0, 1.6, 6.6, 35, 2.3, 3.2)); put(red, box(f, 0, 3.22, 6.6, 35, 0.16, 0.06));
    mountLogoOnFrame(ctx, f, -11, 3.3, 7.8, 8, 1.4, 0, logo('toyota', { hPx: 128 }), { fid, label: 'Plaza Toyota' }); text(chDark, 'PLAZA TOYOTA', f, 5.5, 3.2, 7.2, 1.25, fid, 0.2);
    for (const u of [-16, -8, 8, 16]) put(white, cyl(...f.P(u, 2.8), 0, 6.6, 0.28, 0.28, 12));
  });

  /* 4) HKBP PETOJO */
  addDet('w518483332', ({ fid, ring }) => {
    const H = 9.5, put = (m, g) => LMK.put(m, g, fid);
    put(matAndesite, ext([ring], -0.15, 0.6)); put(glass, ext([safeInset(ring, 0.6)], 0.6, H - 1)); put(white, ext([ring], 0.6, 1.6)); put(white, ext([ring], H - 2, H)); put(white, ext([offR(ring, 0.5)], H - 0.3, H + 0.1));
    for (const e of edges(ring, 4)) { const f = outward(e, ring), n = Math.max(1, Math.round(e.l / 3.6)); for (let i = 0; i <= n; i++) put(white, box(f, -e.l / 2 + i * e.l / n, -0.2, 0.6, 2, H - 1, 0.6)); }
    const nave = [[-3476, -1866], [-3452, -1867], [-3450.4, -1836.5], [-3475, -1835.5]];
    put(dark, polyLimasan(nave, H + 0.1, 6.5, 0.9, 10, 4)); put(terracotta, polyLimasan([[-3476.5, -1833.5], [-3448.4, -1835], [-3448, -1826], [-3476.5, -1824]], H + 0.1, 3, 0.6, 4, 4));
    const f = north(-3465, -1866.6), tw = frame(-3455.2, -1868.4, -0.05);
    porch(f, { w: 12, d: 3, h: 6, rise: 3.6, cols: 4, back: 4, tile: dark, fid }); text(chDark, 'HKBP PETOJO', f, 0, 3.02, 6.3, 0.55, fid);
    put(white, box(tw, 0, 0, -0.15, 3.4, 17, 3.4)); for (const y of [6, 11]) put(glass, box(tw, 0, 0, y, 1, 3, 3.5)); put(white, box(tw, 0, 0, 16.6, 4, 0.4, 4)); put(dark, cyl(...tw.P(0, 0), 17, 4.6, 2.7, 0.15, 4));
    put(white, box(tw, 0, 0, 21.3, 0.22, 2.6, 0.22)); put(white, box(tw, 0, 0, 22.8, 1.5, 0.22, 0.22));
  });

  /* 5) FK TRISAKTI and RS GIGI & MULUT */
  addDet('w518483265', ({ r, fid, ring }) => {
    const H = r.h || 28, put = (m, g) => LMK.put(m, g, fid), f = outFrame(-3381.6, -1875, 0.293, -0.956);
    put(matAndesite, ext([ring], -0.15, 0.6)); put(glass, ext([safeInset(ring, 0.7)], 0.6, H - 0.4));
    for (let y = 3.6; y < H - 1; y += 3.5) { put(perf, ext([safeInset(ring, 0.1)], y, y + 1.7)); put(grey, ext([safeInset(ring, 0.05)], y + 0.8, y + 0.86)); } put(white, ext([ring], H - 1.2, H));
    for (const e of edges(ring, 10)) { const o = outward(e, ring), n = Math.max(1, Math.round(e.l / 8)); for (let i = 0; i <= n; i++) put(grey, box(o, -e.l / 2 + i * e.l / n, -0.1, 0, 1, H, 0.7)); }
    roofKit(ring, H, fid, { step: 6 });
    const bay = (u, w, d) => { const R = 1.5, o = []; for (const [su, sv, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= 5; i++) { const a = (a0 + i / 5) * Math.PI / 2; o.push(f.P(u + su * (w / 2 - R) + Math.cos(a) * R, sv * (d / 2 - R) + Math.sin(a) * R)); } return o; };
    for (const u of [-8.6, 8.6]) {
      for (let y = 5; y < 22; y += 4) { put(glass, ext([bay(u, 12, 5.5)], y, y + 4)); put(perf, ext([bay(u, 13, 6.5)], y, y + 2.5)); for (const k of [0.6, 1.2, 1.8]) put(grey, ext([bay(u, 13.06, 6.56)], y + k, y + k + 0.05)); }
      put(perf, ext([bay(u, 13, 6.5)], 25, H + 4)); put(white, ext([bay(u, 13.4, 6.9)], H + 4, H + 4.4));
      for (let y = 25.8; y < H + 3.8; y += 0.9) put(grey, ext([bay(u, 13.06, 6.56)], y, y + 0.05));
    }
    put(grey, box(f, 0, 0.6, 0, 3.6, H + 5.5, 4.4)); put(purple, box(f, 1.95, 0.6, 0, 0.35, H + 5.5, 4.5));
    mountLogoOnFrame(ctx, f, -8.6, 3.42, H + 2.1, 2.8, 2.4, 0, logo('trisakti', { forceMonoColor: '#8c2038' }), { fid, label: 'RSGM Trisakti' });
    text(chRed, 'RS GIGI & MULUT', f, -8.6, 3.29, H - 0.7, 0.72, fid, 0.14); text(chRed, 'FKG UNIVERSITAS TRISAKTI', f, -8.6, 3.29, H - 1.9, 0.44, fid, 0.1);
    put(white, box(f, 0, 0.8, 4.4, 24, 0.5, 5)); for (const u of [-8, 8]) put(white, cyl(...f.P(u, 1.2), 0, 5, 0.3, 0.3, 10));
    const s = north(-3400.6, -1890.6);
    site(matAndesite, box(s, 0, 0, -0.15, 12, 0.7, 1)); site(white, box(s, 0, 0, 0.5, 11.4, 2.5, 0.5)); text(chDark, 'FAKULTAS KEDOKTERAN', s, 0, 0.27, 1.95, 0.62, -1, 0.12); text(chDark, 'UNIVERSITAS TRISAKTI', s, 0, 0.27, 1, 0.62, -1, 0.12);
  });

  /* 6) BANK MANDIRI and PLN */
  addDet('w518483324', b => {
    const put = civicBlock(b, { H: 18, floors: 5, roof: 'flat', wall: white }), f = north(-3797, -1847.2), c = frame(-3797, -1837, -0.05);
    put(glass, box(c, 0, 0, 18, 12, 4, 10)); for (const y of [18, 21.4]) put(white, box(c, 0, 0, y, 12.5, 0.7, 10.5)); put(white, box(c, 0, 0, 22.1, 14, 0.35, 12)); put(iron, cyl(-3797, -1837, 22.4, 9, 0.16, 0.05, 6));
    const fan = [[0, 18]]; for (let i = 0; i <= 10; i++) { const a = Math.PI * 0.5 * i / 10; fan.push([Math.cos(a) * 6, 18 + Math.sin(a) * 5]); }
    put(green, upright(outFrame(-3789, -1839, 1, 0), fan, 0.5, 0));
    put(white, box(f, 0, 2.4, 4.6, 14, 0.7, 5)); for (const u of [-6, 6]) put(white, cyl(...f.P(u, 4.2), 0, 4.6, 0.35, 0.35, 12));
    put(white, box(f, 0, 0.5, 14.9, 13, 3, 0.4)); mountLogoOnFrame(ctx, f, 0, 0.74, 16.4, 10, 2.9, 0, logo('mandiri', { hPx: 150 }), { fid: b.fid, label: 'Bank Mandiri Kyai Tapa' });
    text(chDark, 'BANK MANDIRI', f, 0, 4.92, 4.68, 0.5, b.fid, 0.1);
  });
  addDet('w156926464', b => { civicBlock(b, { H: 14, floors: 4, roof: 'flat', wall: concrete }); const f = north(-3700.8, -1846.9); text(blue, 'PLN', f, 0, 0.35, 12.2, 1.3, b.fid, 0.2); });

  /* 7) Ground, walls, cars */
  for (const R of Object.values(KP.PAVES)) slab(pave, R, -0.15, KP.PAVE_Y);
  for (const R of Object.values(KP.TURFS)) slab(turf, R, -0.15, KP.TURF_Y);
  KP.CARS.forEach(([x, z, a], i) => car(x, z, a, KP.PAVE_Y, i));
  for (const [kind, a, b] of KP.WALLS) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), f = frame((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(b[1] - a[1], b[0] - a[0]));
    if (kind === 'zinc') { site(metal, box(f, 0, 0, 0, l, 2.4, 0.06)); for (let u = -l / 2; u < l / 2; u += 0.6) site(grey, box(f, u, -0.05, 0, 0.12, 2.4, 0.08)); continue; }
    if (kind === 'iron') { K.fenceRun(a, b, -1); continue; }
    site(kind === 'white' ? white : terracotta, box(f, 0, 0, -0.15, l, kind === 'white' ? 0.95 : 1.5, 0.4)); site(stoneLM, box(f, 0, 0, kind === 'white' ? 0.8 : 1.35, l + 0.1, 0.12, 0.6));
    site(hedge, box(f, 0, 0.9, 0.05, l - 0.6, kind === 'white' ? 1.05 : 1.8, 0.9));
    if (kind === 'white') for (let u = -l / 2 + 0.3; u < l / 2; u += 0.5) site(white, box(f, u, 0, 0.9, 0.06, 0.8, 0.06));
  }
  const gs = north(-3566, -1881.85); text(chWhite, 'GLORIA SUITES', gs, 0, 0, 0.35, 0.85, -1, 0.16);
  for (const [x, z, m] of [[-3552, -1879, red], [-3549, -1879, orange], [-3494.5, -1881, red], [-3497, -1881, white], [-3500, -1881, red]]) { site(metal, cyl(x, z, 0, 8, 0.08, 0.05, 8)); site(m, box(frame(x + 0.65, z, 0.15), 0, 0, 5.4, 1.2, 2.4, 0.05)); }
  const totem = north(-3529, -1882); site(white, box(totem, 0, 0, -0.15, 2.4, 7.4, 0.6)); site(red, box(totem, 0, 0, 7.25, 2.4, 0.5, 0.64)); mountLogoOnFrame(ctx, totem, 0, 0.36, 5.4, 2.1, 0.5, 0, logo('toyota', { hPx: 128 }), { fid: -1, label: 'Totem Toyota' });

  /* 8) Kopi Nako, Kore Padel, building site */
  for (const h of KP.HALLS) {
    const f = north(h.x, h.z0), w = h.half;
    site(white, upright(f, [[-w, 0], [w, 0], [w, h.eave], [0, h.ridge], [-w, h.eave]], h.depth, 0)); const sl = Math.hypot(w + 0.5, h.ridge - h.eave), th = Math.atan2(h.ridge - h.eave, w + 0.5);
    for (const s of [-1, 1]) { const [x, z] = f.P(0, h.depth / 2); site(metal, new THREE.BoxGeometry(sl, 0.18, h.depth + 1).rotateZ(-s * th).translate(s * (w + 0.5) / 2, (h.eave + h.ridge) / 2 + 0.12, 0).rotateY(f.ry).translate(x, 0, z)); for (let v = 3; v < h.depth; v += 5) { site(grey, box(f, s * w, v, 0, 0.5, h.eave, 0.5)); site(glass, box(f, s * w, v + 2.4, h.eave - 2.2, 0.3, 1.3, 3.8)); } }
    for (let v = 6; v < h.depth - 4; v += 9) site(grey, box(f, 0, v, h.ridge - 0.1, 1.6, 0.7, 2.6));
    if (h.name) { site(teal, box(f, 0, h.depth + 0.05, 0.1, 9, 3.4, 0.3)); site(blue, box(f, 0, h.depth + 0.15, 4, 17, 2.2, 0.4)); text(chWhite, h.name, f, 0, h.depth + 0.4, 4.45, 1.3, -1, 0.2); }
  }
  {
    const f = north(-3680, -1858);
    site(brick, box(f, 0, 0, -0.15, 12, 0.6, 9)); site(glass, box(f, 0, 0, 0.4, 11, 3.2, 8)); for (const u of [-5.5, -1.8, 1.8, 5.5]) for (const v of [-4, 4]) site(iron, box(f, u, v, 0.4, 0.2, 3.3, 0.2));
    site(iron, box(f, 0, 1, 3.6, 13.4, 0.3, 11.5)); site(iron, box(f, 0, 6.6, 3.5, 8, 1.1, 0.3)); text(chWhite, 'KOPI NAKO', f, 0, 6.76, 3.65, 0.75, -1, 0.14);
    for (const u of [-5, 0, 5]) { const [x, z] = f.P(u, 9.4); site(iron, cyl(x, z, 0.2, 2.5, 0.05, 0.05, 6)); site(u ? orange : white, cyl(x, z, 2.5, 0.6, 1.6, 0.1, 8)); site(brick, cyl(x, z, 0.2, 0.75, 0.5, 0.5, 10)); }
    for (let k = 0; k < 12; k++) site(white, box(frame(-3678, -1844.6 + k * 3.1, 0), 0, 0, KP.PAVE_Y, 10, 0.02, 0.1));
    slab(earth, KP.SITE.soil, -0.1, 0.08);
    { const [sx0, sx1, sz0, sz1] = KP.SITE.soil; for (const [x, z, l, a] of [[(sx0 + sx1) / 2, sz0, sx1 - sx0, 0], [(sx0 + sx1) / 2, sz1, sx1 - sx0, 0], [sx0, (sz0 + sz1) / 2, sz1 - sz0, Math.PI / 2], [sx1, (sz0 + sz1) / 2, sz1 - sz0, Math.PI / 2]]) site(stoneLM, box(frame(x, z, a), 0, 0, -0.1, l + 0.24, 0.24, 0.24)); }
    for (const [x, z, s] of [[-3622, -1866, 3], [-3614, -1843, 3.6], [-3603, -1866, 2.4]]) site(earth, cyl(x, z, 0.1, s * 0.6, s, 0.2, 10));
    const e = frame(-3611, -1864, 0.5); for (const v of [-0.9, 0.9]) site(iron, box(e, 0, v, 0.2, 3.4, 0.8, 0.6)); site(yellow, box(e, -0.2, 0, 1, 2.6, 0.9, 2.1)); site(glass, box(e, 0.5, 0.5, 1.9, 1.2, 1.2, 1)); site(yellow, box(e, 2.4, -0.3, 1.8, 2.8, 0.4, 0.4)); site(yellow, box(e, 3.8, -0.3, 0.5, 0.35, 1.6, 0.35)); site(iron, box(e, 3.9, -0.3, 0.2, 0.9, 0.6, 1));
    const o = frame(-3626, -1841, 0); site(blue, box(o, 0, 0, 0.1, 6, 2.6, 2.4)); site(white, box(o, 0, -1.25, 0.9, 2, 1, 0.1));
  }

  /* Mandiri forecourt and gapura Trisakti beds */
  for (let k = 0; k < 8; k++) site(white, box(frame(-3800.2 + k * 2.6, -1859, 0), 0, 0, KP.PAVE_Y, 0.1, 0.02, 4.8));
  const bed = (x, z, a, l) => { const f = frame(x, z, a); site(stoneLM, box(f, 0, 0, -0.15, l, 0.6, 1.8)); site(hedge, box(f, 0, 0, 0.4, l - 0.4, 0.7, 1.2)); for (let u = -l / 2 + 1; u < l / 2; u += 1.6) site(hash(x, u) < 0.5 ? orange : yellow, box(f, u, 0, 1.05, 0.7, 0.18, 0.8)); };
  for (const b of KP.BEDS) bed(...b);

  /* 9) Street life */
  KP.CARTS.forEach(([x, z], i) => {
    const f = north(x, z), m = [blue, purple, red, green][i % 4];
    site(white, box(f, 0, 0, 0.5, 1.7, 0.7, 0.9)); site(m, box(f, 0, 0.47, 0.5, 1.6, 0.6, 0.05)); for (const u of [-0.6, 0.6]) site(iron, cyl(...f.P(u, 0), 0.2, 0.55, 0.28, 0.28, 10)); site(glass, box(f, 0, -0.1, 1.2, 1.5, 0.55, 0.6));
    site(iron, cyl(...f.P(0.9, 0.6), 0.2, 2.4, 0.04, 0.04, 6)); site(m, cyl(...f.P(0.9, 0.6), 2.4, 0.55, 1.5, 0.1, 8)); for (const u of [-0.8, 0.3, 1.2]) site(red, cyl(...f.P(u, 1.5), 0.2, 0.42, 0.18, 0.18, 8));
  });
  for (const [x, z, kind] of KP.SHELTERS) {
    const f = north(x, z), m = kind === 'yellow' ? yellow : mosaic, w = kind === 'yellow' ? 9 : 17;
    site(brick, box(f, 0, 0.6, 0, w + 2, 0.26, 4)); for (let u = -w / 2 + 0.4; u <= w / 2; u += (w - 0.8) / 4) { site(yellow, cyl(...f.P(u, 0), 0.2, 3, 0.09, 0.09, 8)); site(yellow, box(f, u, 0, 0.4, 0.07, 1.6, 1.2)); }
    if (kind === 'yellow') site(m, box(f, 0, 0.3, 3.2, w + 0.6, 0.2, 2.8));
    else for (const s of [-1, 1]) { const arc = []; for (let i = 0; i <= 10; i++) { const a = Math.PI * i / 10; arc.push([s * 4.3 + Math.cos(a) * 4.4, 3.1 + Math.sin(a) * 1.1]); } site(m, upright(f, arc, 3, -1.2)); }
    props.putBenchAndBins(...f.P(0, -0.2), 0, 0.26); for (let u = -w / 2 - 2; u <= w / 2 + 2; u += 1.9) site(iron, cyl(...f.P(u, 3.4), 0.1, 1, 0.09, 0.09, 8));
  }
  for (const [x, z, a, n] of [[-3537, -1876, Math.PI / 2, 5], [-3484, -1878, 0, 7], [-3403, -1886, 0, 8], [-3767, -1876, 0, 6]]) moto(x, z, a, n);

  /* 10) Dr. Susilo shopfronts, yards and overhead cables */
  for (const [label, x, z, w, cPanel, cText] of KP.SHOPFRONTS) {
    const f = outFrame(x, z, 0.06, 1), key = label.replace(/\W/g, ''), panel = solid(cPanel, `ktP${key}`, 0.5), zf = KP.SUSILO_Z(x) - 5.4, yard = zf - z;
    site(pave, box(f, 0, yard / 2, -0.15, w, KP.PAVE_Y + 0.15, yard)); site(panel, box(f, 0, 2.9, 3.3, w, 1.9, 0.4)); site(panel, box(f, 0, 1.5, 3.1, w + 0.4, 0.22, 3)); for (const u of [-w / 2 + 0.3, w / 2 - 0.3]) site(iron, box(f, u, 2.7, 0, 0.14, 3.1, 0.14));
    text(mk3DChannelMat(patch, rep, `kt${key}`, cText), label, f, 0, 3.12, 3.65, Math.min(1.1, w / label.length), -1, 0.2);
    for (const s of [-1, 1]) { const l = w / 2 - 2, u = s * (w / 2 - l / 2); site(white, box(f, u, yard, -0.15, l, 0.6, 0.2)); for (let q = -l / 2 + 0.1; q < l / 2; q += 0.3) site(iron, box(f, u + q, yard, 0.4, 0.05, 1, 0.05)); site(iron, box(f, u, yard, 1.4, l, 0.06, 0.06)); site(stoneLM, box(f, u, yard - 0.9, -0.15, l, 0.65, 0.8)); site(hedge, box(f, u, yard - 0.9, 0.5, l - 0.3, 0.5, 0.6)); }
    moto(...f.P(-w / 2 + 1.4, yard - 3), 0.06, Math.floor(w / 3)); for (const u of [w / 5, w / 3]) site(brick, cyl(...f.P(u, 3.8), 0.2, 0.75, 0.45, 0.45, 10));
  }
  let last = null;
  for (let x = -3745; x < -3395; x += 29) {
    const z = KP.SUSILO_Z(x) - 4.6;
    site(concrete, cyl(x, z, -0.1, 8.6, 0.16, 0.1, 8)); site(iron, box(frame(x, z, 0.06), 0, 0, 7.9, 0.12, 0.12, 1.6)); site(grey, box(frame(x, z, 0.06), 0, 0.25, 4.2, 0.45, 0.7, 0.3));
    if (last) for (const [y, o] of [[7.95, -0.6], [7.95, 0.6], [6.6, 0], [6.3, 0.1]]) for (let k = 0; k < 4; k++) { const sag = t => y - Math.sin(Math.PI * t) * 0.55, t0 = k / 4, t1 = (k + 1) / 4, l = Math.hypot(29 / 4, sag(t1) - sag(t0)); site(iron, new THREE.BoxGeometry(l, 0.07, 0.07).rotateZ(Math.atan2(sag(t1) - sag(t0), 29 / 4)).rotateY(0.0595).translate(last[0] + 29 * (t0 + t1) / 2, (sag(t0) + sag(t1)) / 2, last[1] + (z - last[1]) * (t0 + t1) / 2 + o)); }
    last = [x, z];
  }

  /* 11) Trees: TSM grove, Sumber Waras lawn and forecourts */
  const T = [];
  for (let x = -3755; x < -3724; x += 7) for (let z = -1866; z < -1812; z += 7.5) if (!(x > -3765 && x < -3735 && z > -1860 && z < -1819)) T.push([x + (hash(x, z) - 0.5) * 2, z, hash(z, x) < 0.6 ? 'mahoni' : 'ketapang_tier', 0.9]);
  for (const [x, z] of [[-3270, -1864], [-3263, -1864], [-3257, -1862], [-3270, -1843], [-3258, -1843], [-3234, -1862], [-3225, -1857], [-3225, -1846], [-3234, -1843]]) T.push([x, z, 'mahoni', 0.95]);
  for (const [x, z, sp, sc] of KP.EXTRA) T.push([x, z, sp, sc]);
  for (const x of [-3586, -3545]) T.push([x, -1879, 'palem', 0.75]); for (const z of [-1869, -1812]) T.push([-3673.5, z, 'ketapang_tier', 0.7]);
  (ctx.state.EXTRA_TREES ||= []).push(...T.map(([x, z, sp, sc]) => [x, z, sp, sc, 1, 2]));
  for (const h of KP.HALLS) ctx.CUSTOM_NO_TREE_RECTS?.push([h.x - h.half - 1, h.x + h.half + 1, h.z0 - h.depth - 1, h.z0 + 1]);
}
