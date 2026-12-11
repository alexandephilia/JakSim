import * as THREE from 'three';
import { civicKit } from './civic-kit.js';
import { createJakartaUrbanProps } from './jakarta-urban-props.js';
import { mk3DChannelMat } from './text-3d.js';
import { HOTEL } from './banteng-plan.js';

/* Hotel Borobudur, the Pertamina podium and the plain blocks round Lapangan Banteng.
   VERIFIED: white balcony-banded slab with a heavier crown, low podium and a separate ballroom block to the east, pool garden on the south (photographs and satellite view).
   INFERRED: storey heights, roof plant, the unnamed offices. */
export function initBantengBuildings(ctx, clear, tennis) {
  const { BID, LMK, REC, addDet, box, cyl, edges, ext, lampLM, orient, patch, pts2, rep, spireM, stoneLM } = ctx, { frame, hollowParapet, safeInset } = ctx.LK;
  const K = civicKit(ctx), { civicBlock, colonial, deck, glass, hedge, iron, outFrame, outward, solid, text, turf, white } = K;
  const props = createJakartaUrbanProps(ctx);
  const ivory = solid(0xe0dccf, 'lbIvory', 0.6), shade = solid(0x8c8f8c, 'lbLouver', 0.7), water = solid(0x2f9fb8, 'rePool', 0.14, 0.1), tiles = solid(0xcfd6d4, 'reTile', 0.5), wood = solid(0x8a6140, 'reWood', 0.8), seatM = [solid(0xb5302b, 'reSeat0', 0.6), solid(0x1f5f9e, 'reSeat1', 0.6)], steel = solid(0xaab2b8, 'reSteel', 0.4, 0.45), red = solid(0x9a4a30, 'lbTile', 0.8);
  const gold = mk3DChannelMat(patch, rep, 'lbGold', 0xb98d3e, 'vec3(1.3, 0.95, 0.45)'), dark = mk3DChannelMat(patch, rep, 'lbDark', 0x3a3f45, 'vec3(0.9, 0.9, 0.9)');
  const inR = (W, x, z) => { let c = false; for (let i = 0, j = W.length - 1; i < W.length; j = i++) if ((W[i][1] > z) !== (W[j][1] > z) && x < (W[j][0] - W[i][0]) * (z - W[i][1]) / (W[j][1] - W[i][1]) + W[i][0]) c = !c; return c; };
  const flatRoof = (put, ring, y, wall, yaw, every = 13) => {
    put(deck, ext([safeInset(ring, 0.3)], y - 0.1, y + 0.08)); put(wall, hollowParapet(ring, y - 0.2, y + 1.1, 0, 0.45));
    const safe = safeInset(ring, 1.8), m = [0, 1].map(k => ring.reduce((s, p) => s + p[k], 0) / ring.length), G = frame(m[0], m[1], yaw);
    let n = 0; for (let u = -130; u <= 130; u += every) for (let v = -60; v <= 60; v += every) { if (![[-4, -3], [4, -3], [4, 3], [-4, 3]].every(([a, b]) => inR(safe, ...G.P(u + a, v + b)))) continue; const k = n++ % 4;
      if (k === 0) { put(shade, box(G, u, v, y, 5, 1.8, 3.4)); for (const a of [-1.2, 1.2]) put(iron, cyl(...G.P(u + a, v), y + 1.8, 0.12, 0.8, 0.8, 12)); } else if (k === 1) { put(stoneLM, box(G, u, v, y, 7, 0.5, 4)); put(hedge, box(G, u, v, y + 0.4, 6.5, 0.45, 3.5)); } else if (k === 2) { put(wall, box(G, u, v, y, 4, 2.6, 3)); put(deck, box(G, u, v, y + 2.6, 4.4, 0.18, 3.4)); } else for (const a of [-2, 0, 2]) { put(ivory, box(G, u + a, v, y, 1.5, 1.1, 1.2)); put(iron, cyl(...G.P(u + a, v), y + 1.1, 0.06, 0.42, 0.42, 10)); } }
  };

  addDet('w121706052', ({ fid, ring }) => {
    const put = (m, g) => LMK.put(m, g, fid), F = frame(HOTEL.x, HOTEL.z, HOTEL.yaw), H = 60, u0 = -112, u1 = 84, um = (u0 + u1) / 2, L = u1 - u0, vm = -1.5, D = 24, B = 9;
    /* podium */
    put(stoneLM, ext([ring], -0.15, 0.9)); put(glass, ext([safeInset(ring, 0.8)], 0.9, B - 0.4)); for (const [a, b] of [[4, 5], [B - 1.4, B]]) put(white, ext([ring], a, b));
    for (const e of edges(ring, 5)) { const f = outward(e, ring), n = Math.max(1, Math.round(e.l / 5)); for (let i = 0; i <= n; i++) put(white, box(f, -e.l / 2 + i * e.l / n, -0.1, -0.1, 0.7, B, 0.8)); }
    flatRoof(put, ring, B, white, HOTEL.yaw);
    /* guest slab: recessed glass, balcony ledges, slim walls between rooms */
    put(glass, box(F, um, vm, B, L - 2, H - B, D - 4.4)); const floors = 15, fh = (H - 9 - B) / floors;
    for (const s of [-1, 1]) {
      for (let k = 0; k <= floors; k++) { const y = B + k * fh; put(white, box(F, um, vm + s * (D / 2 - 1.1), y - 0.15, L, 0.3, 2.2)); put(white, box(F, um, vm + s * (D / 2 - 0.1), y, L, 1, 0.2)); }
      for (let u = u0; u <= u1 + 0.1; u += L / 44) put(ivory, box(F, u, vm + s * (D / 2 - 1.2), B, 0.35, H - 9 - B, 2));
      /* crown: three storeys pushed outward behind deep vertical fins */
      put(white, box(F, um, vm + s * (D / 2 + 0.2), H - 9.4, L + 1.6, 1.3, 1.8)); put(white, box(F, um, vm + s * (D / 2 + 0.2), H - 0.9, L + 1.6, 1.5, 1.8));
      for (let u = u0; u <= u1 + 0.1; u += L / 66) put(white, box(F, u, vm + s * (D / 2 + 0.1), H - 8.4, 0.5, 7.8, 1.6));
    }
    put(white, box(F, um, vm, H - 9.4, L - 1, 1.2, D - 1)); put(deck, box(F, um, vm, H - 0.2, L, 0.4, D));
    for (const [u, w] of [[u0, 7], [u1, 7]]) { put(white, box(F, u, vm, 0, w, H + 3.2, D + 1)); put(deck, box(F, u, vm, H + 3.2, w - 0.8, 0.14, D)); for (let y = B + 4; y < H - 4; y += fh) put(iron, box(F, u + Math.sign(u) * (w / 2 + 0.01), vm, y, 0.12, 1.7, 1.6)); for (const t of [-6, 6]) put(ivory, box(F, u + Math.sign(u) * w / 2, vm + t, 2, 0.5, H - 1, 0.8)); }
    for (const s of [-1, 1]) put(white, box(F, um, vm + s * (D / 2 + 0.8), H + 0.3, L + 1.6, 1.1, 0.4));
    /* roof: lift core, long plant spine, cooling towers, tanks, mast */
    put(white, box(F, -6, vm, H, 30, 7.5, 13)); put(shade, box(F, -6, vm, H + 1.4, 30.3, 3.4, 11.8)); put(deck, box(F, -6, vm, H + 7.5, 31, 0.3, 14)); put(spireM, cyl(...F.P(-6, vm), H + 7.7, 13, 0.3, 0.08, 8));
    put(ivory, box(F, 45, vm, H, 46, 3.6, 9)); put(deck, box(F, 45, vm, H + 3.6, 46.6, 0.2, 9.6)); put(ivory, box(F, -62, vm, H, 52, 3.6, 9)); put(deck, box(F, -62, vm, H + 3.6, 52.6, 0.2, 9.6));
    for (let u = -84; u <= -40; u += 7.4) put(shade, box(F, u, vm, H + 0.7, 4, 2, 9.2)); for (let u = 26; u <= 64; u += 7.6) { put(shade, box(F, u, vm, H + 3.8, 4.6, 1.9, 4)); put(iron, cyl(...F.P(u, vm), H + 5.7, 0.14, 1.3, 1.3, 14)); }
    for (const u of [-96, 74]) put(steel, cyl(...F.P(u, vm), H, 3.2, 1.6, 1.6, 14));
    const N = outFrame(...F.P(-30, vm - D / 2 - 1.1), -F.v[0], -F.v[1]), So = outFrame(...F.P(-30, vm + D / 2 + 1.1), F.v[0], F.v[1]); for (const f of [N, So]) text(gold, 'HOTEL BOROBUDUR', f, 0, 0.1, H - 6.6, 4, fid, 0.4);
    /* ballroom block */
    const hall = [[74, -8], [122, -8], [122, 30], [74, 30]].map(([u, v]) => F.P(u, v)); if (hall.every(p => inR(ring, ...p))) { put(white, ext([hall], B - 0.5, 16)); for (const e of edges(hall, 5)) { const f = outward(e, hall); for (let u = -e.l / 2 + 2; u < e.l / 2 - 1; u += 4) put(ivory, box(f, u, 0.1, B + 1, 0.6, 6, 0.5)); } flatRoof(put, hall, 16, white, HOTEL.yaw, 11); }
    /* north arrival: wide canopy on round columns, fountain, flagpoles */
    const C = outFrame(...F.P(43, -42), -F.v[0], -F.v[1]); put(white, box(C, 0, 5, 5.6, 34, 1.2, 12)); put(lampLM, box(C, 0, 5, 5.5, 30, 0.1, 9)); put(deck, box(C, 0, 5, 6.8, 33.4, 0.12, 11.4)); for (const u of [-14, -5, 5, 14]) put(white, cyl(...C.P(u, 9.6), 0, 5.7, 0.55, 0.5, 12)); text(gold, 'BOROBUDUR', C, 0, 11.05, 5.8, 0.8, fid);
    /* south garden: pool, deck, loungers, lawn, courts */
    const site = (m, g) => LMK.put(m, g, -1), q = HOTEL.pool, G = frame(q.x, q.z, HOTEL.yaw + Math.PI / 2); site(turf, ext([HOTEL.lawn], -0.1, 0.17));
    site(tiles, box(G, 0, 0, -0.15, q.l + 8, 0.36, q.w + 8)); site(white, box(G, 0, 0, 0.1, q.l + 1, 0.26, q.w + 1)); site(water, box(G, 0, 0, 0.2, q.l, 0.26, q.w)); for (let k = 1; k < 8; k++) site(white, box(G, 0, -q.w / 2 + k * q.w / 8, 0.36, q.l - 3, 0.12, 0.14));
    for (let u = -18; u <= 18; u += 4) for (const s of [-1, 1]) { site(wood, box(G, u, s * (q.w / 2 + 2.2), 0.2, 0.7, 0.4, 1.9)); if (u % 8 === 2 || u % 8 === -6) { const [x, z] = G.P(u + 1.6, s * (q.w / 2 + 2.4)); site(steel, cyl(x, z, 0.2, 2.4, 0.05, 0.05, 5)); site(white, new THREE.ConeGeometry(1.7, 0.7, 8).translate(x, 2.9, z)); } }
    for (const [x, z] of [[958, -1196], [966, -1160]]) if (clear.bld(x, z) > 12) tennis(LMK, ctx.LK, frame(x, z, HOTEL.yaw), 0.08, { apronW: 16, apronL: 31, fenceH: 3.2 }, { apron: turf, court: seatM[1], line: white, post: steel, wood, light: lampLM }, -1);
    for (const [x, z] of [[892, -1208], [936, -1214], [915, -1196], [950, -1222]]) { site(hedge, cyl(x, z, 0, 0.9, 2.2, 2, 14)); (ctx.state.EXTRA_TREES ||= []).push([x + 3.4, z, 'palem', 0.9, 0.9, 2], [x - 4, z + 3, 'angsana', 0.8, 0.9, 2]); props.putHeritageLamp(x + 2.8, z + 2.8, 0.1, 0); }
  });

  addDet('w1178759822', ({ fid, ring, o }) => {
    const put = (m, g) => LMK.put(m, g, fid), um = (o.u0 + o.u1) / 2, vm = (o.v0 + o.v1) / 2, [x, z] = o.P(um, vm), long = o.L >= o.W, n = long ? o.v : o.u, s = n[0] * (853 - x) + n[1] * (-1592.5 - z) > 0 ? 1 : -1, f = outFrame(x, z, n[0] * s, n[1] * s), L = Math.max(o.L, o.W), D = Math.min(o.L, o.W);
    put(stoneLM, box(f, 0, 0, -0.15, L, 0.5, D)); for (let k = 0; k < 5; k++) { const v = D / 2 - (k + 0.5) * D / 6; put(white, box(f, 0, v, 0.2, L - 1, 0.4 + k * 0.45, D / 6)); for (let u = -L / 2 + 1.2; u < L / 2 - 1; u += 0.9) put(seatM[Math.floor((u + L / 2) / 6) % 2], box(f, u, v, 0.6 + k * 0.45, 0.55, 0.45, 0.5)); }
    put(white, box(f, 0, -D / 2 + 0.3, 0, L, 5.6, 0.5)); for (let i = 0; i <= 6; i++) { const u = -L / 2 + 0.5 + i * (L - 1) / 6; put(steel, box(f, u, -D / 2 + 0.6, 0, 0.4, 7, 0.5)); put(steel, box(f, u, 0.6, 6.6, 0.25, 0.4, D + 1)); } put(white, box(f, 0, 0.6, 6.95, L + 1.4, 0.25, D + 2)); put(red, box(f, 0, D / 2 + 1.5, 6.7, L + 1.4, 0.7, 0.2)); text(dark, 'STADION BANTENG', f, 0, D / 2 + 1.65, 6.78, 0.5, fid);
  });

  const office = (b, H, floors, name, roof = 'hip') => { const put = civicBlock(b, { H, floors, roof, tile: red, rise: 4.5, wall: H > 15 ? white : ivory }); const e = edges(b.ring, 8).sort((p, q) => q.l - p.l)[0]; if (e && name) text(dark, name, outward(e, b.ring), 0, 0.3, H - 1.6, 0.8, b.fid); return put; };
  addDet('w155242951', b => office(b, 18, 5, '', 'flat'));
  addDet('w28705693', b => office(b, 16, 4, ''));
  addDet('w501941669', b => office(b, 14, 4, ''));
  addDet('w1162337667', b => colonial(b, { H: 7, rise: 3.6, tile: red }));
  addDet('w490040115', b => office(b, 12, 3, '', 'flat'));

  /* Pertamina head office podium: the mapped low block under both towers */
  { const b = REC.b.find(r => r.id === 'w314516557'); if (b) {
    const ring = orient(b.r.map(pts2))[0], fid = BID.get(b.id) ?? -1, put = (m, g) => LMK.put(m, g, fid), H = 12.6;
    put(stoneLM, ext([ring], -0.15, 0.9)); put(glass, ext([safeInset(ring, 0.6)], 0.9, H - 0.4)); for (const y of [4.1, 8.1, H - 1.3]) put(white, ext([ring], y, y + 1.3));
    for (const e of edges(ring, 4)) { const f = outward(e, ring), n = Math.max(1, Math.round(e.l / 3.6)); for (let i = 0; i <= n; i++) put(white, box(f, -e.l / 2 + i * e.l / n, -0.05, 0, 0.5, H - 0.2, 0.7)); if (e.l > 14) for (let i = 0; i < n; i++) put(hedge, box(f, -e.l / 2 + (i + 0.5) * e.l / n, 1.2, 0, e.l / n - 0.6, 0.8, 0.9)); }
    flatRoof(put, ring, H, white, Math.atan2(-27, 54), 10);
  } }
}
