import * as THREE from 'three';
import { civicKit } from './civic-kit.js';
import { streetKit } from './grogol-campus.js';
import { flowerKit } from './street-lots.js';
import { measure3DText, mk3DChannelMat } from './text-3d.js';

/* A row of shophouses on one footprint: every plot gets its own width, height, colour, roof, shutters and sign.
   `face` is the street direction, `K` the clearance lookup so pots and scooters stay off the carriageway. */
export function shopRow(ctx, KC, face = [1, 0]) {
  const { LMK, box, cyl, edges, lampLM, patch, rep } = ctx;
  const K = civicKit(ctx), { deck, glass, outward, solid, text, white } = K, { pot } = flowerKit(ctx), { moto } = streetKit(ctx);
  const slate = solid(0x34373b, 'maSlate', 0.72), terra = solid(0x8c4a35, 'juTile', 0.82), dark = solid(0x2a2725, 'maDark', 0.4, 0.2), shade = solid(0x8c8f8c, 'lbLouver', 0.7), shutter = solid(0x6f7274, 'maShutter', 0.55, 0.3), zinc = solid(0x8d9294, 'juZinc', 0.5, 0.35);
  const paint = { white: solid(0xd8d5cc, 'maWhite', 0.65), yellow: solid(0xb8923f, 'maYellow', 0.7), turq: solid(0x2f9bc0, 'maTurq', 0.6), grey: solid(0x8d8f8e, 'maGrey', 0.75), cream: solid(0xcbbfa3, 'maCream', 0.7), green: solid(0x4d7f3a, 'maGreen', 0.7), blue: solid(0x264488, 'maBlue', 0.5), red: solid(0xb32227, 'maRed', 0.6), black: solid(0x202225, 'slBlack', 0.55), orange: solid(0xd9692a, 'maOrange', 0.6) };
  const tGold = mk3DChannelMat(patch, rep, 'juGold', 0xd2a132, 'vec3(1.3, 0.95, 0.4)'), tWhite = mk3DChannelMat(patch, rep, 'juWhite', 0xf4f4f0, 'vec3(1.2, 1.2, 1.15)'), tRed = mk3DChannelMat(patch, rep, 'maRedT', 0xc22a2a, 'vec3(1.2, 0.35, 0.3)'), tDark = mk3DChannelMat(patch, rep, 'lbDark', 0x3a3f45, 'vec3(0.9, 0.9, 0.9)');
  const gable = (put, f, u, v, w, d, y, rise, m, wallM) => {
    // Always run ridge along the longer horizontal dimension so narrow deep ruko plots never get diagonal ramp strips!
    const alongD = d > w * 1.15;
    const span = alongD ? w : d;
    const len = alongD ? d : w;
    const effRise = Math.min(rise, Math.max(0.75, span * 0.26));
    const halfSpan = span * 0.5 + 0.22;
    const sl = Math.hypot(halfSpan, effRise), th = Math.atan2(effRise, halfSpan);
    const [x, z] = f.P(u, v);
    if (alongD) {
      // Ridge runs front-to-back (along local Z / depth), slopes left & right across unit width `w`
      for (const s of [-1, 1]) {
        put(m, new THREE.BoxGeometry(sl, 0.18, len).rotateZ(-s * th).translate(s * halfSpan * 0.5, y + effRise * 0.5 + 0.09, 0).rotateY(f.ry).translate(x, 0, z));
      }
      put(m, box(f, u, v, y + effRise - 0.04, 0.32, 0.26, len + 0.08));
      // Close front/rear gable wall plinth so no hollow air gap peeks beneath pitched slopes
      put(wallM || m, box(f, u, v, y - 0.12, w - 0.18, effRise * 0.52, d - 0.30));
    } else {
      for (const s of [-1, 1]) {
        put(m, new THREE.BoxGeometry(w, 0.18, sl).rotateX(s * th).translate(0, y + effRise * 0.5 + 0.09, s * halfSpan * 0.5).rotateY(f.ry).translate(x, 0, z));
      }
      put(m, box(f, u, v, y + effRise - 0.04, w + 0.08, 0.26, 0.32));
      put(wallM || m, box(f, u, v, y - 0.12, w - 0.30, effRise * 0.52, d - 0.18));
    }
  };
  const shops = (b, units) => {
    const { fid, ring } = b, put = (m, g) => LMK.put(m, g, fid), e = edges(ring, 5).map(q => ({ q, f: outward(q, ring) })).sort((p, q) => q.q.l * (q.f.v[0] * face[0] + q.f.v[1] * face[1]) - p.q.l * (p.f.v[0] * face[0] + p.f.v[1] * face[1]))[0], f = e.f, L = e.q.l, D = Math.max(...ring.map(p => -((p[0] - f.P(0, 0)[0]) * f.v[0] + (p[1] - f.P(0, 0)[1]) * f.v[1]))), tot = units.reduce((s, q) => s + (q.k || 1), 0), flip = f.u[1] > 0 ? 1 : -1; let at = -L / 2;
    let ui = 0;
    for (const q of units) {
      const w = L * (q.k || 1) / tot, u = flip * (at + w / 2), H = q.h || 8, m = paint[q.c || 'white'], trim = paint[q.trim || 'white']; at += w; ui++;
      put(m, box(f, u, -D / 2 - 0.4, -0.15, w - 0.06, H, D - 0.8)); for (const s of [-1, 1]) put(m, box(f, u + s * (w / 2 - 0.25), -0.5, -0.15, 0.5, H, 1));
      put(m, box(f, u, -0.35, 3.4, w - 0.1, 1.5, 0.7)); put(m, box(f, u, -0.35, H - 1.3, w - 0.1, 1.3, 0.7)); put(glass, box(f, u, -0.72, 4.8, w - 1, H - 6, 0.12)); for (let k = -1; k <= 1; k++) put(trim, box(f, u + k * (w - 1.4) / 3, -0.45, 4.8, 0.3, H - 6, 0.5));
      const door = Math.max(1, Math.round(w / 3.4)); for (let k = 0; k < door; k++) { const du = u - w / 2 + (k + 0.5) * w / door; if (q.open && k % 2 === 0) { put(glass, box(f, du, -0.74, 0.2, w / door - 0.6, 3, 0.1)); put(lampLM, box(f, du, -0.6, 3.2, w / door - 1, 0.1, 0.2)); } else { put(q.door ? paint[q.door] : shutter, box(f, du, -0.72, 0.1, w / door - 0.6, 3.2, 0.12)); for (let y = 0.5; y < 3; y += 0.4) put(shutter, box(f, du, -0.62, y, w / door - 0.6, 0.06, 0.08)); } }
      if (q.awn) { const [x, z] = f.P(u, 0.9); put(q.awn === 'tile' ? terra : paint[q.awn], new THREE.BoxGeometry(w - 0.3, 0.16, 2.2).rotateX(0.35).translate(0, 3.55, 0).rotateY(f.ry).translate(x, 0, z)); }
      if (q.roof === 'flat') {
        put(deck, box(f, u, -D / 2, H - 0.2, w - 0.5, 0.25, D - 0.5));
        for (const s of [-1, 1]) put(m, box(f, u + s * (w / 2 - 0.12), -D / 2, H - 0.3, 0.22, 0.95, D));
        for (const v of [-0.15, -D + 0.15]) put(m, box(f, u, v, H - 0.3, w, 0.95, 0.3));
        const rv = (ui + Math.round(Math.abs(u))) % 3;
        if (rv === 0) {
          put(shade, box(f, u, -D * 0.55, H, Math.min(2.2, w * 0.55), 1.35, Math.min(2.6, D * 0.28)));
          put(terra, cyl(...f.P(u, -D * 0.28), H, 1.35, 0.62, 0.62, 10));
        } else if (rv === 1) {
          put(zinc, box(f, u, -D * 0.45, H + 1.45, Math.max(1.2, w - 0.9), 0.12, Math.min(5.0, D * 0.42)));
          for (const sv of [-0.30, -0.60]) put(dark, box(f, u, D * sv, H, 0.12, 1.45, 0.12));
        } else {
          put(shade, box(f, u, -D * 0.48, H + 0.05, Math.min(1.6, w * 0.45), 0.85, 1.1));
        }
      }
      else if (q.roof === 'deco') { put(deck, box(f, u, -D / 2, H - 0.2, w - 0.4, 0.25, D - 0.4)); put(m, box(f, u, -0.2, H, w, 1, 0.5)); put(m, box(f, u, -0.2, H + 1, w * 0.6, 0.9, 0.5)); put(m, cyl(...f.P(u, -4), H, 2.2, 2.8, 2.8, 18)); put(slate, new THREE.SphereGeometry(2.8, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2).translate(...[f.P(u, -4)].flatMap(p => [p[0], H + 2.2, p[1]]))); }
      else gable(put, f, u, -D / 2, w - 0.04, D - 0.4, H - 0.1, Math.min(2.2, Math.min(w, D) * 0.26), q.roof === 'dark' ? slate : q.roof === 'zinc' ? zinc : terra, m);
      if (q.n) { const h = Math.min(0.75, (w - 1.4) / measure3DText(q.n, 1, 0.1)); put(q.sign ? paint[q.sign] : dark, box(f, u, 0.12, 3.65, w - 0.8, 1.15, 0.25)); text(q.t === 'gold' ? tGold : q.t === 'red' ? tRed : q.t === 'dark' ? tDark : tWhite, q.n, f, u, 0.25, 4.25 - h / 2, h, fid, 0.1, 0.1); }
      put(shade, box(f, u + w / 3, 0.15, 5.2, 0.9, 0.6, 0.45)); if (KC.road(...f.P(u, 1.5)) > 0.5) { pot(...f.P(u - w / 3, 0.9), 0.15, Math.round(u) & 3); if (KC.road(...f.P(u + 1, 2)) > 1) moto(...f.P(u, 1.6), f.ry ? Math.atan2(f.u[1], f.u[0]) : 0, 2); }
    }
    /* Side and rear openings, so a row that stands alone is not a blank box */
    const win = (u, v, y, side) => { put(white, side ? box(f, u, v, y - 0.1, 0.1, 1.5, 1.3) : box(f, u, v, y - 0.1, 1.3, 1.5, 0.1)); put(glass, side ? box(f, u, v, y, 0.16, 1.3, 1.1) : box(f, u, v, y, 1.1, 1.3, 0.16)); };
    const ends = [[-1, flip > 0 ? units[0] : units[units.length - 1]], [1, flip > 0 ? units[units.length - 1] : units[0]]];
    for (const [s, q] of ends) for (let y = 4.4; y < (q.h || 8) - 2.4; y += 3.2) for (let v = -D + 2; v < -2; v += 3.4) win(s * (L / 2 + 0.01), v, y, true);
    for (let y = 1.4; y < Math.min(...units.map(q => q.h || 8)) - 2; y += 3.2) for (let u = -L / 2 + 1.6; u < L / 2 - 1; u += 3) win(u, -D + 0.02, y, false);
    return { f, L, D, put };
  };
  return { shops, paint, t: { tGold, tWhite, tRed, tDark } };
}
