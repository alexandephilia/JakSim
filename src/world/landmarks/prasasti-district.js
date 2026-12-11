import * as THREE from 'three';
import { put3DText, measure3DText } from './text-3d.js';
import { mkOfficialLogoMat, mountLogoOnFrame } from './official-logos.js';
import { tubeBetween } from '../arch/tectonic-kernel.js';
import * as PP from './prasasti-plan.js';

export const PRASASTI_CURATION = {
  w199031142: { n: 'Museum Taman Prasasti', h: 8.5, st: 1, t: 'museum', own: true, note: 'Museum Taman Prasasti, bekas pemakaman Kebon Jahe Kober (dibuka sebagai museum 1977): portiko Doria putih berpedimen di Jl. Tanah Abang I, pilar PRASASTI bermahkota patung malaikat, taman nisan kolonial rindang.' },
  w28934614: { n: 'Kantor Wali Kota Administrasi Jakarta Pusat', h: 28, st: 3, t: 'townhall', own: true, note: 'Kantor Wali Kota Jakarta Pusat: atap limasan marun bertepi dak putih, porte-cochere marun, plaza bermotif bintang batik di utara (citra satelit 2026).' },
  w28934615: { n: 'PTSP Jakarta Pusat · Bank DKI', h: 9, st: 2, t: 'government_office', own: true, note: 'Gedung pelayanan PTSP Kota Jakarta Pusat beratap limasan marun di sisi parkir timur.' },
  w155115575: { n: 'Masjid Jami Manarotul Islam', h: 10.5, st: 1, t: 'mosque', own: true, note: 'Masjid dan kantor suku dinas kompleks Wali Kota: limasan marun bertepi dak putih (citra satelit 2026).' },
  w496643335: { n: 'Gedung Suku Dinas Kota Administrasi Jakarta Pusat', h: 17.5, st: 3, t: 'government_office', own: true, note: 'Sayap barat kompleks Wali Kota beratap limasan marun memanjang.' },
  w496804898: { n: 'Suku Dinas Pendidikan Jakarta Pusat', h: 21, st: 3, t: 'government_office', own: true, note: 'Blok selatan kompleks Wali Kota beratap dak beton abu.' },
  w496804897: { n: 'Suku Dinas Perumahan Rakyat Jakarta Pusat', h: 21, st: 3, t: 'government_office', own: true, note: 'Blok tenggara kompleks Wali Kota beratap dak beton.' },
  w496643318: { n: 'Kantor Perpustakaan dan Arsip Jakarta Pusat', h: 20, st: 3, t: 'government_office', own: true, note: 'Perpustakaan Jakarta Pusat, Jl. Tanah Abang I: dinding tirai kaca teal, kanopi miring bertali baja, tangga granit, panel surya.' },
  w493649864: { n: 'KONI DKI Jakarta · GOR Kebon Jahe', h: 10.5, st: 2, t: 'government_office', own: true, note: 'Hall beratap lengkung putih dan kantor KONI di tepi utara Taman Prasasti.' },
  w493649866: { n: 'GOR Kebon Jahe · Sayap Kolam Renang', h: 9, st: 2, t: 'government_office', own: true, note: 'Sayap panjang beratap gelap di sisi timur kolam renang.' },
  w493649865: { n: 'Gedung Tenis Meja Kebon Jahe', h: 9.5, st: 2, t: 'government_office', own: true, note: 'Hall olahraga beratap limasan marun.' },
  w501954780: { n: 'Kolam Renang Anak GOR Kebon Jahe', h: 1, st: 1, t: 'government_office', own: true, note: 'OSM menandai bangunan; citra satelit 2026 memperlihatkan kolam renang.' },
};

export function initPrasastiDistrict(ctx) {
  const { LMK, addDet, archGlassPBR, archSolidPBR, box, cyl, edges, ext, goldM, lampLM, matAndesite, matSolar, spireM, stoneLM, w1PO, w1Pool } = ctx;
  const { frame, hollowParapet, offR, polyLimasan, safeInset } = ctx.LK;
  const solid = (color, key, roughness = 0.6, metalness = 0.04) => archSolidPBR(new THREE.MeshStandardMaterial({ color, roughness, metalness }), key, { scale: 0.36, wetK: 0.22 });
  const white = solid(0xd9d8d2, 'prWhite', 0.5), cream = solid(0xc9c1ae, 'prCream'), maroon = solid(0x3f1a1e, 'prMaroon', 0.82), deck = solid(0x83857f, 'prDeck', 0.86);
  const hedge = solid(0x2b5424, 'prHedge', 0.92), turf = solid(0x38602c, 'prTurf', 0.92), soil = solid(0x5f4a38, 'prSoil', 0.95), path = solid(0x77695c, 'prPath', 0.9), kerb = solid(0x7d4a3a, 'prKerb', 0.86), pave = solid(0x86817a, 'prPave', 0.84);
  const asph = solid(0x34373c, 'prAsph', 0.86), iron = solid(0x17191b, 'prIron', 0.44, 0.5), gothic = solid(0x1f5c44, 'prGothic', 0.5, 0.3), brick = solid(0x8d4f40, 'prBrick', 0.8);
  const tones = [solid(0x9a9b98, 'prTombA', 0.72), solid(0x7b7d7c, 'prTombB', 0.8), solid(0xb9b7b0, 'prTombC', 0.62)], marble = solid(0xd6d3ca, 'prMarble', 0.5);
  const glass = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x23323c, roughness: 0.08, metalness: 0.16, ...w1PO }), 'prGlass', { floorH: 3.5, bayW: 2, envBoost: 1.6, nightLit: 1.1 });
  const teal = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x2c6468, roughness: 0.07, metalness: 0.18, ...w1PO }), 'prTeal', { floorH: 3.8, bayW: 2.2, envBoost: 1.9, nightLit: 1.2 });
  const carMats = [solid(0xb9bfc5, 'prCarA', 0.3, 0.5), solid(0x1f2328, 'prCarB', 0.3, 0.5), solid(0xdfe1e2, 'prCarC', 0.3, 0.4), solid(0x7a1f22, 'prCarD', 0.3, 0.4)];
  const G = (o = PP.ORIGIN, a = PP.A) => frame(o[0], o[1], a);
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
  const civicBlock = ({ fid, ring, o, cx, cz }, { H, floors, roof, rise = 5 }) => {
    const gf = Math.min(4.2, H / floors + 0.5), fh = (H - gf) / Math.max(1, floors - 1), put = (m, g) => LMK.put(m, g, fid);
    put(turf, ext([offR(ring, 1.8)], -0.15, PP.BED_Y));
    put(matAndesite, ext([ring], -0.15, 0.5)); put(glass, ext([safeInset(ring, 0.65)], 0.5, H - 0.4));
    for (let k = 0; k < floors; k++) { const y = k ? gf + (k - 1) * fh : 0.5; put(white, ext([safeInset(ring, 0.08)], y, y + (k ? fh * 0.42 : 0.9))); }
    put(white, ext([ring], H - 0.9, H));
    for (const e of edges(ring, 5)) {
      const s = ((e.a[0] + e.b[0]) / 2 - cx) * e.n[0] + ((e.a[1] + e.b[1]) / 2 - cz) * e.n[1] >= 0 ? 1 : -1, n = Math.max(1, Math.round(e.l / 4.4));
      const f = outFrame((e.a[0] + e.b[0]) / 2, (e.a[1] + e.b[1]) / 2, e.n[0] * s, e.n[1] * s);
      for (let i = 0; i < n; i++) if (i !== n >> 1) put(hedge, box(f, -e.l / 2 + (i + 0.5) * e.l / n, 1, 0.1, e.l / n - 1.2, 0.75, 0.8));
      for (let i = 0; i <= n; i++) put(white, box(f, -e.l / 2 + i * e.l / n, -0.1, 0, i % n ? 0.5 : 1.1, H - 0.2, 0.75));
      if (H > 14) for (let i = 0; i < n; i += 3) for (let k = 1; k < floors - 1; k += 2) put(cream, box(f, -e.l / 2 + (i + 0.5) * e.l / n, 0.25, gf + k * fh + 0.2, 0.9, 0.6, 0.4));
    }
    if (roof === 'hip') {
      put(white, ext([offR(ring, 1.3)], H, H + 0.45)); put(maroon, polyLimasan(safeInset(ring, 1), H + 0.45, rise, 0.2, Math.min(9, (Math.min(o.L, o.W) / 2 - 1) * 0.8), 4));
    } else {
      put(deck, ext([safeInset(ring, 0.3)], H - 0.1, H + 0.06)); put(white, hollowParapet(ring, H - 0.1, H + 1.1, 0.05, 0.45));
      const um = (o.u0 + o.u1) / 2, vm = (o.v0 + o.v1) / 2, hit = (u, v, m) => { const r = safeInset(ring, m), [x, z] = o.P(u, v); return PP.insideBy(r, x, z, 0); };
      if (hit(um, vm, 3)) { put(white, box(o, um, vm, H, 6, 3, 4.6)); put(deck, box(o, um, vm, H + 3, 6.5, 0.2, 5.1)); }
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

  /* 1) MUSEUM: Doric gable portico and hall */
  addDet('w199031142', ({ fid, ring }) => {
    const put = (m, g) => LMK.put(m, g, fid), F = G(), hl = 10.9, hw = 7.05, P = 6.2, yB = 0.5, yC = 4.9, yE = 6.1, yR = 9.2;
    put(matAndesite, ext([ring], -0.15, yB)); put(stoneLM, box(F, hl + P / 2, 0, -0.15, P, yB + 0.15, hw * 2 + 0.6));
    put(white, box(F, -1.5, hw - 0.2, yB, hl * 2 - 3, yE - yB, 0.4)); put(white, box(F, -1.5, -hw + 0.2, yB, hl * 2 - 3, yE - yB, 0.4)); put(white, box(F, -hl + 0.2, 0, yB, 0.4, yE - yB, hw * 2 - 0.6));
    for (const s of [-1, 1]) { put(white, box(F, hl - 3.2, s * 4.9, yB, 0.4, yC - yB + 0.5, 4.2)); for (const u of [-6, -2, 2]) { put(glass, box(F, u, s * (hw - 0.02), yB + 1.2, 1.6, 2.4, 0.08)); put(cream, box(F, u, s * (hw + 0.06), yB + 3.65, 2, 0.18, 0.16)); } }
    for (const u of [hl + P - 0.8, hl + 0.6]) for (const v of [-6.3, -4.5, 4.5, 6.3]) {
      const [x, z] = F.P(u, v);
      put(iron, cyl(x, z, yB, 0.35, 0.6, 0.58, 14)); put(white, cyl(x, z, yB + 0.35, yC - yB - 0.65, 0.54, 0.42, 14));
      for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; put(white, cyl(x + Math.cos(a) * 0.47, z + Math.sin(a) * 0.47, yB + 0.4, yC - yB - 0.75, 0.07, 0.05, 4)); }
      put(white, cyl(x, z, yC - 0.3, 0.18, 0.44, 0.62, 14)); put(white, box(F, u, v, yC - 0.12, 1.3, 0.14, 1.3));
    }
    const uF = hl + P - 0.3;
    for (const v of [-hw + 0.5, hw - 0.5]) put(white, box(F, (uF + hl - 3) / 2, v, yC, uF - hl + 3, yE - yC, 0.9));
    put(white, box(F, uF - 0.5, 0, yC, 1, yE - yC, hw * 2)); put(white, box(F, uF - 0.35, 0, yE, 1.6, 0.25, hw * 2 + 0.9));
    for (let v = -hw + 0.4; v < hw; v += 0.95) put(white, box(F, uF + 0.06, v, yC + 0.5, 0.12, 0.5, 0.42));
    const tri = new THREE.Shape([[-hw - 0.2, 0], [hw + 0.2, 0], [0, yR - yE - 0.25]].map(p => new THREE.Vector2(...p)));
    const [ex, ez] = F.P(uF, 0), ef = outFrame(ex, ez, F.u[0], F.u[1]);
    put(white, new THREE.ExtrudeGeometry(tri, { depth: 0.6, bevelEnabled: false }).translate(0, yE + 0.25, -0.75).applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(ef.u[0], 0, ef.u[1]), new THREE.Vector3(0, 1, 0), new THREE.Vector3(ef.v[0], 0, ef.v[1]))).translate(ex, 0, ez));
    const L = uF + 0.4 + hl, uc = (uF + 0.4 - hl) / 2, sl = Math.hypot(hw + 0.7, yR - yE), th = Math.atan2(yR - yE, hw + 0.7), [rx, rz] = F.P(uc, 0);
    for (const s of [-1, 1]) {
      put(deck, new THREE.BoxGeometry(L, 0.22, sl).rotateX(s * th).translate(0, (yE + yR) / 2 + 0.22, s * (hw + 0.7) / 2).rotateY(F.ry).translate(rx, 0, rz));
      put(white, new THREE.BoxGeometry(0.5, 0.4, sl + 0.2).rotateX(s * th).translate(uF + 0.2 - uc, (yE + yR) / 2 + 0.3, s * (hw + 0.7) / 2).rotateY(F.ry).translate(rx, 0, rz));
    }
    const [pw, ph] = [G().P(hl + P + 6.2, 8.2), 5.4];
    put(stoneLM, box(frame(...pw, PP.A), 0, 0, -0.15, 1.9, 0.5, 1.9)); put(tones[1], box(frame(...pw, PP.A), 0, 0, 0.35, 1.05, ph, 1.05)); put(matAndesite, box(frame(...pw, PP.A), 0, 0, 0.35 + ph, 1.5, 0.3, 1.5)); put(matAndesite, box(frame(...pw, PP.A), 0, 0, 0.65 + ph, 1.15, 0.25, 1.15));
    angel(...pw, 0.9 + ph, 1.1, Math.PI / 2 - PP.A, fid);
    const pf = outFrame(...pw, F.u[0], F.u[1]);
    [...'PRASASTI'].forEach((ch, i) => text(goldM, ch, pf, 0, 0.54, 0.35 + ph - 0.85 - i * 0.56, 0.4, fid, 0.06));
    const D = PP.OFFICE, fo = frame(...PP.world(D.u, D.v), PP.A);
    put(white, box(fo, 0, 0, -0.15, D.lu, D.h + 0.15, D.lv)); put(maroon, polyLimasan(rectRing(fo, D.lu / 2, D.lv / 2), D.h, 2.6, 0.8, 5, 3));
    for (let u = -D.lu / 2 + 2; u < D.lu / 2; u += 3) for (const s of [-1, 1]) { put(glass, box(fo, u, s * (D.lv / 2 + 0.02), 1.1, 1.4, 1.7, 0.08)); put(cream, box(fo, u, s * (D.lv / 2 + 0.08), 2.85, 1.8, 0.14, 0.2)); }
    const V = PP.PAVILION, fv = frame(...PP.world(V.u, V.v), PP.A);
    put(stoneLM, box(fv, 0, 0, -0.15, V.w, 0.55, V.w)); for (const a of [-1, 1]) for (const b of [-1, 1]) put(white, cyl(...fv.P(a * 2.9, b * 2.9), 0.4, 3, 0.2, 0.18, 10));
    put(maroon, polyLimasan(rectRing(fv, V.w / 2, V.w / 2), 3.4, 2.4, 0.5, 3.4, 3)); put(iron, box(fv, 0, 0, 1.1, 3.2, 1.3, 1.5)); put(goldM, box(fv, 0, 0, 2.4, 3.4, 0.12, 1.7));
    for (const a of [-1.2, 1.2]) for (const b of [-0.85, 0.85]) put(iron, new THREE.TorusGeometry(0.5, 0.07, 6, 14).rotateY(fv.ry).translate(...(([x, z]) => [x, 0.95, z])(fv.P(a, b))));

    /* forecourt, railing, garden ground */
    put(turf, ext([PP.POLY], -0.15, PP.Y.lawn)); put(pave, ext([PP.PLAZA], 0, 0.24)); put(brick, ext([PP.KERBSIDE], -0.15, 0.205));
    for (const W of [PP.SOUTH, PP.NORTH]) put(pave, ext([W], -0.15, PP.PAVE_Y));
    put(turf, ext([PP.GARDEN], -0.15, PP.BED_Y));
    for (const [u, v] of [[16, 11], [18.6, 13]]) lantern(...PP.world(u, v), 0.24);
    for (const v of [-5.4, 0, 5.4]) put(lampLM, box(F, hl + P / 2, v, yC - 0.1, 0.5, 0.1, 0.5));
    PP.POLY.forEach((a, i) => {
      const b = PP.POLY[(i + 1) % PP.POLY.length];
      if (i !== PP.GATE_EDGE) return fenceRun(a, b, fid);
      for (const p of [a, b]) put(tones[1], box(frame(p[0], p[1], PP.A), 0, 0, -0.15, 0.8, 1.9, 0.8));
    });
    for (const [u, v] of [[12, 12], [15, 14]]) { const [x, z] = PP.world(u, v); put(white, cyl(x, z, 0.2, 0.7, 0.42, 0.6, 10)); put(hedge, new THREE.SphereGeometry(0.62, 9, 7).translate(x, 1.25, z)); }
    { const f = frame(...PP.world(10, 11.5), PP.A + 0.3); put(iron, new THREE.CylinderGeometry(0.17, 0.26, 2.6, 10).rotateZ(Math.PI / 2 - 0.1).rotateY(f.ry).translate(f.cx, 1.05, f.cz)); put(stoneLM, box(f, 0, 0, 0.2, 1.4, 0.55, 0.9)); }
    for (const [dir, c, w, a, b] of PP.PATHS) {
      const u = dir === 'u', f = frame(...(u ? PP.world((a + b) / 2, c) : PP.world(c, (a + b) / 2)), PP.A), l = b - a, yk = u ? PP.Y.kerbU : PP.Y.kerbV, yp = u ? PP.Y.pathU : PP.Y.pathV;
      put(kerb, box(f, 0, 0, 0, u ? l : w + 0.5, yk, u ? w + 0.5 : l)); put(path, box(f, 0, 0, 0, u ? l : w, yp, u ? w : l));
      for (let t = a + 7; t < b - 3; t += 16) lantern(...(u ? PP.world(t, c + w / 2 + 0.7) : PP.world(c + w / 2 + 0.7, t)), PP.Y.lawn);
      for (let t = a + 13; t < b - 3; t += 22) { const q = u ? PP.world(t, c - w / 2 - 0.8) : PP.world(c - w / 2 - 0.8, t), fb = frame(...q, PP.A + (u ? 0 : Math.PI / 2)); put(stoneLM, box(fb, 0, 0, 0.1, 1.8, 0.5, 0.5)); }
    }
    for (const d of PP.DISCS) {
      const [x, z] = PP.world(d.u, d.v), y = PP.Y.disc;
      put(path, cyl(x, z, 0, y, d.r, d.r, 36)); put(stoneLM, cyl(x, z, y, 0.4, 2.3, 2.2, 8)); put(stoneLM, cyl(x, z, y + 0.4, 0.35, 1.8, 1.7, 8));
      if (d.kind === 'gothic') {
        const f = frame(x, z, PP.A); let yy = y + 0.75;
        for (const [w, h] of [[2, 2.4], [1.5, 1.8], [1, 1.5]]) {
          put(gothic, box(f, 0, 0, yy, w, h, w));
          for (const a of [-1, 1]) for (const b of [-1, 1]) { const [px, pz] = f.P(a * w / 2, b * w / 2); put(gothic, cyl(px, pz, yy, h + 0.3, 0.16, 0.14, 6)); put(gothic, cyl(px, pz, yy + h + 0.3, 0.9, 0.2, 0.02, 4)); }
          for (const r of [0, Math.PI / 2]) put(gothic, new THREE.ConeGeometry(w * 0.42, 1, 4).rotateY(Math.PI / 4 + f.ry + r).translate(x, yy + h + 0.4, z));
          yy += h;
        }
        put(gothic, cyl(x, z, yy, 3, 0.5, 0.04, 8)); put(gothic, box(f, 0, 0, yy + 2.9, 0.1, 0.8, 0.1)); put(gothic, box(f, 0, 0, yy + 3.3, 0.5, 0.1, 0.1));
      } else if (d.kind === 'obelisk') { put(marble, cyl(x, z, y + 0.75, 1, 1.1, 1, 4)); put(marble, cyl(x, z, y + 1.75, 4.8, 0.75, 0.42, 4)); put(marble, cyl(x, z, y + 6.55, 0.7, 0.42, 0.02, 4)); }
      else { put(marble, cyl(x, z, y + 0.75, 1.3, 0.75, 0.65, 8)); angel(x, z, y + 2.05, 1.5, 0.5, fid); }
      for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 + 0.31; put(hedge, new THREE.SphereGeometry(0.42, 8, 6).translate(x + Math.cos(a) * 3, y + 0.3, z + Math.sin(a) * 3)); }
    }
    for (const [x, z, k, s, tone] of PP.GRAVES) {
      const f = frame(x, z, PP.A + (k === 1 ? 0.06 : 0)), m = tones[tone], y = PP.Y.lawn, [px, pz] = [x, z];
      if (k === 0) { put(tones[1], box(f, 0, 0, 0.05, 2.5 * s, 0.35, 1.25 * s)); put(m, box(f, 0, 0, 0.4, 2.2 * s, 0.38, 0.95 * s)); put(m, box(f, 0, 0, 0.78, 2.35 * s, 0.09, 1.1 * s)); }
      else if (k === 1) { put(m, box(f, 0, 0, 0.05, 2.2 * s, 0.3, 1.1 * s)); put(m, new THREE.BoxGeometry(2 * s, 0.16, 0.95 * s).rotateZ(0.16).rotateY(f.ry).translate(px, 0.6, pz)); }
      else if (k === 2) { put(tones[1], box(f, 0, 0, 0.05, 0.5, 0.3, 1.2 * s)); put(m, box(f, 0, 0, 0.35, 0.2, 1.25 * s, 0.9 * s)); put(m, new THREE.CylinderGeometry(0.45 * s, 0.45 * s, 0.2, 14).rotateZ(Math.PI / 2).rotateY(f.ry).translate(px, 0.35 + 1.25 * s, pz)); }
      else if (k === 3) { put(m, box(f, 0, 0, 0.05, 0.9, 0.7, 0.9)); put(marble, cyl(px, pz, 0.75, 1.3 * s, 0.26, 0.2, 10)); put(marble, cyl(px, pz, 0.75 + 1.3 * s, 0.4, 0.16, 0.34, 10)); }
      else if (k === 4) { put(m, box(f, 0, 0, 0.05, 1, 0.5, 1)); put(marble, box(f, 0, 0, 0.55, 0.2, 1.7 * s, 0.24)); put(marble, box(f, 0, 0, 0.55 + 1.1 * s, 0.18, 0.2, 0.95 * s)); }
      else if (k === 5) { put(m, box(f, 0, 0, y, 0.95, 0.9, 0.95)); angel(px, pz, y + 0.9, 0.85 * s, PP.A, fid); }
      else { put(m, box(f, 0, 0, 0.05, 2.6, 0.4, 2)); for (const a of [-1, 1]) for (const b of [-1, 1]) put(marble, cyl(...f.P(a * 0.95, b * 0.7), 0.45, 1.8, 0.14, 0.12, 8)); put(marble, box(f, 0, 0, 2.25, 2.6, 0.25, 2)); put(tones[1], cyl(px, pz, 2.5, 0.8, 1.5, 0.1, 4)); put(m, box(f, 0, 0, 0.45, 1.5, 0.5, 0.8)); }
    }
    ctx.state.EXTRA_TREES = ctx.state.EXTRA_TREES || [];
    for (const t of [...PP.TREES, ...PP.COURT_TREES]) ctx.state.EXTRA_TREES.push([...t, 1.1, 2]);
    (ctx.CUSTOM_NO_TREE_RECTS ||= []).push(...PP.NO_TREE);
    (ctx.CUSTOM_STERILE_RECTS ||= []).push([-1016, -872, -1300, -1222]);
  });

  /* 2) MAYOR'S OFFICE: hip roof, porte-cochere, star plaza, car parks */
  addDet('w28934614', b => {
    const put = civicBlock(b, { H: 28, floors: 8, roof: 'hip', rise: 5.5 }), fid = b.fid, { fr } = faceFrame(b.o, 0.27, -0.96), P = PP.PORTE;
    put(white, box(fr, 0, 1.2, 4.6, 30, 0.5, 2.6));
    const pr = rectRing(frame(...fr.P(0, P.v), fr.a), P.lu / 2, P.lv / 2);
    for (const u of [-11.5, 11.5]) for (const v of [P.v - P.lv / 2 + 0.8, P.v + P.lv / 2 - 0.8]) { const [x, z] = fr.P(u, v); put(white, cyl(x, z, -0.15, P.h + 0.15, 0.55, 0.5, 14)); }
    put(white, ext([pr], P.h, P.h + 0.9)); put(maroon, polyLimasan(pr, P.h + 0.9, 3, 0.9, 6, 3));
    text(goldM, 'KANTOR WALI KOTA JAKARTA PUSAT', fr, 0, P.v + P.lv / 2, P.h + 0.2, Math.min(0.6, 20 / measure3DText('KANTOR WALI KOTA JAKARTA PUSAT', 1, 0.12)), fid, 0.1);
    mountLogoOnFrame(ctx, fr, 0, 0.5, 23, 4.4, 4.4, 0, mkOfficialLogoMat(ctx, 'dki-jakarta', { mode: 'cutout', wPx: 512, hPx: 512, nightGain: 1.4 }), { mat: white, depth: 0.2, fid });

    const B = PP.BATIK, f = G(B.o), star = (r0, r1) => Array.from({ length: 16 }, (_, k) => { const a = k * Math.PI / 8, r = k % 2 ? r1 : r0; return f.P(Math.cos(a) * r, Math.sin(a) * r); });
    const gold = solid(0xb58a3a, 'prBatikGold', 0.7), navy = solid(0x26303f, 'prBatikNavy', 0.74);
    put(brick, box(f, 0, 0, -0.15, B.apronU * 2, 0.35, B.apronV * 2));
    put(gold, box(f, 0, 0, 0, B.hu * 2, 0.23, B.hv * 2)); put(asph, box(f, 0, 0, 0, B.hu * 2 - 1.6, 0.26, B.hv * 2 - 1.6));
    put(gold, ext([rectRing(f, B.hu - 2, B.hv - 2), [...rectRing(f, B.hu - 2.5, B.hv - 2.5)].reverse()], 0.2, 0.29));
    put(gold, ext([star(9, 6.4)], 0.2, 0.3)); put(navy, ext([star(7.8, 5.2)], 0.2, 0.335)); put(gold, ext([star(6, 3.4)], 0.2, 0.37)); put(white, ext([star(3.6, 1.9)], 0.2, 0.405)); put(gold, cyl(...f.P(0, 0), 0.2, 0.235, 1.2, 1.2, 24));
    for (const su of [-1, 1]) for (const sv of [-1, 1]) { const [x, z] = f.P(su * 7.6, sv * 10.8); put(gold, cyl(x, z, 0.2, 0.135, 1.3, 1.3, 16)); put(navy, cyl(x, z, 0.2, 0.16, 0.8, 0.8, 16)); }
    for (const s of [-1, 1]) for (let v = -B.apronV + 1.5; v < B.apronV - 1; v += 2) { const [x, z] = f.P(s * (B.apronU - 1), v); put(stoneLM, box(frame(x, z, PP.A), 0, 0, 0, 1.2, 0.6, 1.9)); put(hedge, box(frame(x, z, PP.A), 0, 0, 0.55, 0.95, 0.65, 1.65)); }
    { const [x, z] = f.P(0, B.hv + 1.4); put(stoneLM, cyl(x, z, 0.1, 0.6, 1.4, 1.2, 8)); put(white, cyl(x, z, 0.7, 13, 0.11, 0.06, 8)); const ff = frame(x, z, PP.A); put(carMats[3], box(ff, 1.3, 0, 12.6, 2.5, 0.8, 0.07)); put(white, box(ff, 1.3, 0, 11.8, 2.5, 0.8, 0.07)); }
    for (const su of [-1, 1]) for (const v of [-16, -5, 6, 16]) lantern(...f.P(su * (B.apronU - 2.6), v), 0.2);
    PP.LOTS.forEach((l, li) => {
      const g = G(l.o); put(asph, box(g, 0, 0, -0.15, l.hu * 2, 0.35, l.hv * 2));
      for (const s of [-1, 1]) for (let v = -l.hv + 1.5, i = li * 5; v < l.hv - 1; v += 2.7, i++) {
        put(white, box(g, s * (l.hu - 2.4), v - 1.35, 0.1, 4.6, 0.125, 0.1));
        if ((i * 7 + (s > 0 ? 3 : 0)) % 6 !== 4) car(...g.P(s * (l.hu - 2.5), v), PP.A + (s > 0 ? 0 : Math.PI), 0.2, i * 3 + s);
      }
      for (let v = -l.hv + 4; v < l.hv - 2; v += 8) (ctx.state.EXTRA_TREES ||= []).push([...g.P(l.hu < 8 ? -l.hu - 0.2 : 0, v), 'ketapang_tier', 0.6, 1.1, 2]);
    });
    { const l = PP.NORTH_STRIP, g = G(l.o); put(soil, box(g, 0, 0, -0.15, l.hu * 2, 0.33, l.hv * 2));
      for (let u = -l.hu + 2, i = 0; u < l.hu - 1; u += 2.8, i++) { if (i % 5 !== 3) car(...g.P(u, 1), PP.A + Math.PI / 2, 0.18, i); if (i % 4 === 1) (ctx.state.EXTRA_TREES ||= []).push([...g.P(u + 1.4, -2.8), i % 8 === 1 ? 'mahoni' : 'angsana', 0.8, 1.1, 2]); } }
  });
  addDet('w28934615', b => civicBlock(b, { H: 9, floors: 2, roof: 'hip', rise: 4 }));
  addDet('w496643335', b => civicBlock(b, { H: 17.5, floors: 5, roof: 'hip', rise: 4.5 }));
  addDet('w496804898', b => civicBlock(b, { H: 21, floors: 6, roof: 'flat' }));
  addDet('w496804897', b => civicBlock(b, { H: 21, floors: 6, roof: 'flat' }));
  addDet('w155115575', b => {
    const put = civicBlock(b, { H: 10.5, floors: 3, roof: 'hip', rise: 4.6 }), { fr } = faceFrame(b.o, 0.27, -0.96);
    put(white, box(frame(b.cx, b.cz, PP.A), 0, 0, 14.2, 3.4, 1.5, 3.4)); put(goldM, cyl(b.cx, b.cz, 15.7, 1.8, 0.1, 0.03, 6));
    put(white, box(fr, 0, 1.6, 3.8, 9, 0.5, 3.4)); for (const u of [-4, 4]) put(white, cyl(...fr.P(u, 2.9), 0, 3.8, 0.25, 0.22, 10));
    text(goldM, 'MASJID JAMI', fr, 0, 3.3, 4.35, 0.6, b.fid, 0.1);
  });

  /* 3) GOR KEBON JAHE */
  addDet('w493649865', b => civicBlock(b, { H: 9.5, floors: 2, roof: 'hip', rise: 4.5 }));
  addDet('w493649866', b => civicBlock(b, { H: 9, floors: 2, roof: 'hip', rise: 2.2 }));
  addDet('w493649864', b => {
    const put = civicBlock(b, { H: 9, floors: 2, roof: 'flat' }), { o } = b, w = o.u[0] >= 0 ? -1 : 1, um = (o.u0 + o.u1) / 2, vm = (o.v0 + o.v1) / 2, uc = um + w * (o.L / 2 - 11), R = o.W / 2 - 0.6;
    const g = new THREE.CylinderGeometry(R, R, 20, 24, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(Math.PI / 2 * 0);
    g.computeBoundingBox(); if (g.boundingBox.max.y < R * 0.5) g.rotateX(g.boundingBox.max.z > R * 0.5 ? -Math.PI / 2 : Math.PI / 2);
    const [x, z] = o.P(uc, vm);
    put(white, g.scale(1, 0.5, 1).rotateY(o.ry).translate(x, 9, z));
  });
  const poolAt = (ring, inset, lanes, f, hu, hv, put) => {
    const inner = safeInset(ring, inset);
    put(stoneLM, ext([ring, [...inner].reverse()], -0.15, 0.55)); put(w1Pool, ext([inner], 0, 0.36));
    for (let i = 1; i < lanes; i++) put(i % 2 ? white : carMats[3], box(f, -hu + i * 2 * hu / lanes, 0, 0.3, 0.14, 0.09, hv * 2 - 0.6));
  };
  addDet('w501954780', ({ fid, ring, o }) => {
    const put = (m, g) => LMK.put(m, g, fid);
    poolAt(ring, 1.6, 0, o, 0, 0, put);
    for (let u = o.u0 + 3; u < o.u1 - 2; u += 5) { const [x, z] = o.P(u, (o.v0 + o.v1) / 2 + o.W / 2 - 0.8); put(white, cyl(x, z, 0.5, 2.4, 0.06, 0.06, 6)); put(carMats[Math.round(u) & 1 ? 3 : 2], cyl(x, z, 2.7, 0.5, 1.4, 0.08, 8)); }
  });
  { const P = PP.POOL, f = G(P.o), fid = -1, put = (m, g) => LMK.put(m, g, fid);
    poolAt(rectRing(f, P.hu + P.deck, P.hv + P.deck), P.deck, 10, f, P.hu, P.hv, put);
    for (let i = 0; i < 8; i++) put(white, box(f, -P.hu + (i + 1.5) * 2 * P.hu / 10, P.hv + 0.9, 0.55, 0.6, 0.6, 0.8)); }

  /* 4) LIBRARY: teal curtain wall, raked canopy on tie rods, granite steps, solar roof */
  addDet('w496643318', ({ fid, ring, o }) => {
    const put = (m, g) => LMK.put(m, g, fid), H = 20, { fr, w } = faceFrame(o, 0.957, -0.29), um = (o.u0 + o.u1) / 2, vm = (o.v0 + o.v1) / 2;
    put(matAndesite, ext([ring], -0.15, 5.2)); put(teal, ext([safeInset(ring, 0.35)], 5.2, H - 1)); put(stoneLM, ext([ring], H - 1, H)); put(deck, ext([safeInset(ring, 0.3)], H - 0.1, H + 0.06)); put(stoneLM, hollowParapet(ring, H - 0.1, H + 0.9, 0.05, 0.4));
    for (let u = -w / 2 + 1.1; u < w / 2; u += 2.2) put(iron, box(fr, u, -0.26, 5.2, 0.12, H - 6.2, 0.24));
    for (let y = 5.2; y < H - 1; y += 3.6) { put(white, ext([safeInset(ring, 0.18)], y, y + 0.3)); put(iron, ext([safeInset(ring, 0.25)], y + 1.8, y + 1.88)); }
    put(glass, box(fr, 0, -0.1, 0.9, 16, 3.8, 0.5));
    { const [x, z] = fr.P(0, 2.4); put(cream, new THREE.BoxGeometry(20, 0.5, 5.4).rotateX(-0.14).rotateY(fr.ry).translate(x, 5.5, z)); }
    for (const u of [-8, -4, 0, 4, 8]) put(iron, tubeBetween(fr.P3(u, -0.1, 10), fr.P3(u, 4.6, 6), 0.06, 5));
    for (let i = 0; i < 5; i++) put(stoneLM, box(fr, 0, 1 + i * 0.5, -0.15, 16, 0.95 - i * 0.16, 0.5));
    text(white, 'PERPUSTAKAAN JAKARTA PUSAT', fr, 0, 0.05, 4.5, 0.5, fid, 0.1);
    for (let u = o.u0 + 4; u < o.u1 - 4; u += 3.4) { const [x, z] = o.P(u, vm); if (Math.abs(u - um) > 4) put(matSolar, new THREE.BoxGeometry(2.8, 0.1, 7).rotateZ(0.12).rotateY(o.ry).translate(x, H + 0.7, z)); else put(cream, box(o, u, vm, H, 3, 2.6, 5)); }
  });
}
