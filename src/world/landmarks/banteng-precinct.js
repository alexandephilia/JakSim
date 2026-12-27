import * as THREE from 'three';
import { civicKit } from './civic-kit.js';
import { streetKit } from './grogol-campus.js';
import { createJakartaUrbanProps } from './jakarta-urban-props.js';
import { flowerKit, isCleanSlateRoadside } from './street-lots.js';
import { buildFencedTennisCourt } from './tectonic-grammar.js';
import { measure3DText, mk3DChannelMat } from './text-3d.js';
import { initBantengBuildings } from './banteng-buildings.js';
import * as BP from './banteng-plan.js';

export function initBantengPrecinct(ctx) {
  const { LK, LMK, REC, box, cyl, ext, lampLM, patch, pts2, rep, spireM, stoneLM } = ctx, { frame, hollowParapet, offR } = LK;
  const K = civicKit(ctx), { hedge, iron, outFrame, pave, solid, text, turf, white } = K;
  const props = createJakartaUrbanProps(ctx), { bed, pot } = flowerKit(ctx), { moto } = streetKit(ctx);
  const trav = solid(0xb9b1a1, 'lbTrav', 0.7), basalt = solid(0x55585a, 'lbTierDark', 0.8), track = solid(0x9c4636, 'lbClay', 0.9), grassA = solid(0x3f7a30, 'reGrassA', 0.92), grassB = solid(0x4b8a38, 'reGrassB', 0.92), line = solid(0xe9eae4, 'reLine', 0.7);
  const courtM = [solid(0x2f6f93, 'reCourt', 0.8), solid(0x9c4636, 'lbClay', 0.9), solid(0x2f7a52, 'reGreen', 0.8)], steel = solid(0xaab2b8, 'reSteel', 0.4, 0.45), wood = solid(0x8a6140, 'reWood', 0.8), tile = solid(0x9a4a30, 'lbTile', 0.8);
  const tents = [0x1f5f9e, 0xb5302b, 0xd98a1f, 0x2d7a4a].map((c, i) => solid(c, 'reTent' + i, 0.7)), letter = mk3DChannelMat(patch, rep, 'lbName', 0xf1efe8, 'vec3(1.2, 1.1, 0.85)');
  const site = (m, g) => LMK.put(m, g, -1), area = id => { const a = REC.a.find(q => q.id === id); return a && pts2(a.r[0]); };
  const roads = REC.r.map(r => ({ w: r.w || 3, c: r.c, n: r.n, l: pts2(r.p) })), blds = REC.b.map(b => pts2(b.r[0])).filter(l => l.length > 2), lots = REC.a.filter(a => /^(pa|pi|pv|wa)$/.test(a.t)).map(a => pts2(a.r[0]));
  const courts = BP.COURTS.map(area).filter(Boolean), P = BP.planBanteng(roads, blds, lots, courts), A = BP.ARC;
  (ctx.CUSTOM_NO_TREE_RECTS ||= []).push(...noTree([BP.TERRACE, BP.MOON, BP.oval(BP.STADIUM.r + BP.STADIUM.lane + 3), BP.FOOTBALL_W, BP.HOTEL_POOL, ...courts]), ...BP.BANTENG_NO_TREE_RECTS);

  /* Monument terrace: travertine paving with basalt bands, steps on three sides */
  const T = frame(...BP.at(0, -22.9), BP.AXIS.yaw);
  for (const [k, y] of [[0.9, 0.16], [0.45, 0.32]]) site(basalt, ext([offR(BP.TERRACE, k)], -0.15, y));
  site(trav, ext([BP.TERRACE], -0.15, 0.46));
  for (let u = -48; u <= 48; u += 8) site(basalt, box(T, u, 0, 0.36, 0.5, 0.13, 43.6)); for (let v = -19.6; v <= 20; v += 9.8) site(basalt, box(T, 0, v, 0.36, 103.6, 0.12, 0.5));
  for (const u of [-46, -38, -30, 30, 38, 46]) for (const v of [-18.5, 18]) { site(stoneLM, box(T, u, v, 0.3, 3, 0.75, 3)); site(hedge, box(T, u, v, 0.9, 2.5, 0.5, 2.5)); P.trees.push([...T.P(u, v), 'palem', 0.85]); }
  for (let u = -42; u <= 42; u += 12) bed(T, u, -21.4, 0.5, 5, 1.2, Math.round(u) & 7); for (const u of [-26, 26]) for (const v of [-8, 4]) props.putBenchAndBins(...T.P(u, v), BP.AXIS.yaw, 0.46);
  const stage = area('w748910290'); if (stage) { site(basalt, ext([offR(stage, 0.5)], -0.3, 0.42)); site(trav, ext([stage], -0.3, 0.6)); }

  /* Amphitheatre: five stone tiers curved round the half-moon pool, a raised gallery behind them and a ramp at each end */
  site(pave, ext([BP.sector(A.pool + 0.6, A.tier0, 12, 168)], -0.15, 0.22)); site(stoneLM, ext([BP.sector(A.pool, A.pool + 0.6, 8, 172)], -0.4, 0.42));
  for (let k = 0; k < 5; k++) { const r = A.tier0 + k * 1.5, y = 0.45 * (k + 1); site(k & 1 ? basalt : trav, ext([BP.sector(r, r + 1.5, A.from, A.to)], -0.15, y)); site(wood, ext([BP.sector(r + 0.75, r + 1.3, A.from + 1, A.to - 1)], y - 0.05, y + 0.09)); }
  for (const a of [48, 69, 90, 111, 132]) for (let k = 0; k < 5; k++) site(white, ext([BP.sector(A.tier0 + k * 1.5 - 0.5, A.tier0 + k * 1.5 + 0.75, a - 1, a + 1)], 0, 0.45 * k + 0.24));
  site(pave, ext([BP.sector(A.deck, A.out, A.from, A.to)], -0.15, 2.4)); site(white, ext([BP.sector(A.out, A.out + 0.35, A.from, A.to)], -0.15, 3.1));
  for (let a = A.from + 2; a < A.to; a += 4) { const [x, z] = BP.arcAt(a, A.deck + 0.2); site(steel, cyl(x, z, 2.35, 1.05, 0.04, 0.04, 5)); }
  site(steel, ext([BP.sector(A.deck + 0.17, A.deck + 0.23, A.from + 1, A.to - 1)], 3.32, 3.4));
  for (const [dir, start] of [[-1, A.from], [1, A.to]]) for (let k = 0; k < A.ramp; k++) { const a = start + dir * k, b = a + dir, w = BP.sector(A.deck - k * 0.1, A.out - k * 0.1, Math.min(a, b), Math.max(a, b)), y = 2.4 * (1 - (k + 0.5) / A.ramp) + 0.12; site(pave, ext([w], -0.15, y)); site(white, ext([BP.sector(A.out - k * 0.1, A.out + 0.3 - k * 0.1, Math.min(a, b), Math.max(a, b))], -0.15, y + 0.7)); }
  for (let a = A.from + 3; a < A.to; a += 6) { const [x, z] = BP.arcAt(a, A.out + 1.5); site(hedge, box(frame(x, z, BP.AXIS.yaw + a * Math.PI / 180 + Math.PI / 2), 0, 0, 0, 5.2, 1.1, 1)); if (a % 18 === 1) site(lampLM, box(frame(...BP.arcAt(a, A.deck - 0.1), 0), 0, 0, 1.6, 0.25, 0.25, 0.25)); }
  if (ctx.WORLD_ANCHORS) for (let k = 0; k < 5; k++) for (let a = A.from + 4; a < A.to - 3; a += 5 - k * 0.3) { const [x, z] = BP.arcAt(a, A.tier0 + k * 1.5 + 1), [cx, cz] = BP.arcAt(90, 0); ctx.WORLD_ANCHORS.seats.push({ x, y: 0.45 * k + 0.09, z, yaw: Math.atan2(-(cz - z), cx - x), kind: 'amphi', occ: -1 }); }
  const jet = ctx.BANTENG_JET || steel, up = (x, z, h, r = 0.1) => site(jet, cyl(x, z, 0.15, h, r, r * 0.35, 6));
  for (let a = 20; a <= 160; a += 7) up(...BP.arcAt(a, 44), 2.6 + (a % 3) * 0.9); for (let a = 28; a <= 152; a += 10) up(...BP.arcAt(a, 34), 5.2 + (a % 4), 0.14);
  for (const u of [-34, -26, 26, 34]) up(...BP.at(u, 6), 7, 0.16); for (const a of [60, 120]) up(...BP.arcAt(a, 48), 10, 0.22);

  /* Stadion Banteng: running track round a striped football pitch */
  const S = BP.STADIUM, F = frame(S.x, S.z, S.yaw);
  site(stoneLM, ext([BP.oval(S.r + S.lane + 0.4)], -0.15, 0.2)); site(track, ext([BP.oval(S.r + S.lane)], -0.1, 0.32)); site(turf, ext([BP.oval(S.r)], -0.1, 0.44));
  for (let k = 1; k < 5; k++) site(line, hollowParapet(BP.oval(S.r + k * 1.2), 0.3, 0.35, 0, 0.08));
  for (let k = 0; k < 12; k++) site(k & 1 ? grassA : grassB, box(F, -S.l / 2 + (k + 0.5) * S.l / 12, 0, 0.1, S.l / 12, 0.44, S.w));
  const mark = (u, v, l, w) => site(line, box(F, u, v, 0.5, l, 0.07, w)), ring = (u, v, r) => { const [x, z] = F.P(u, v); site(line, hollowParapet([...Array(28)].map((_, i) => [x + Math.cos(i * Math.PI / 14) * r, z + Math.sin(i * Math.PI / 14) * r]), 0.5, 0.57, 0, 0.12)); };
  for (const s of [-1, 1]) { mark(0, s * S.w / 2, S.l, 0.13); mark(s * S.l / 2, 0, 0.13, S.w); for (const [d, w] of [[16.5, 40.3], [5.5, 18.3]]) { mark(s * (S.l / 2 - d), 0, 0.13, w); for (const t of [-1, 1]) mark(s * (S.l / 2 - d / 2), t * w / 2, d, 0.13); }
    for (const v of [-3.66, 3.66]) site(white, cyl(...F.P(s * S.l / 2, v), 0.45, 2.44, 0.08, 0.08, 6)); site(white, box(F, s * S.l / 2, 0, 2.8, 0.14, 0.14, 7.4));
    for (const t of [-1, 1]) { const [x, z] = F.P(s * 48, t * 43), f = outFrame(x, z, S.x - x, S.z - z); if (P.K.road(x, z) < 2) continue; site(stoneLM, box(f, 0, 0, -0.15, 1.6, 0.8, 1.6)); site(steel, cyl(x, z, 0.4, 19, 0.34, 0.18, 8)); site(iron, box(f, 0, 0.3, 18.2, 3.6, 1.8, 0.3)); for (const u of [-1.1, 0, 1.1]) site(lampLM, box(f, u, 0.5, 18.5, 0.8, 1.2, 0.14)); } }
  mark(0, 0, 0.13, S.w); ring(0, 0, 9.15);

  /* Basketball and futsal courts */
  courts.forEach((W, i) => {
    const [a, b, c, d] = W, m = [0, 1].map(k => (a[k] + b[k] + c[k] + d[k]) / 4), l1 = Math.hypot(b[0] - a[0], b[1] - a[1]), l2 = Math.hypot(c[0] - b[0], c[1] - b[1]), [p, q] = l1 > l2 ? [a, b] : [b, c], L = Math.max(l1, l2), w = Math.min(l1, l2), f = frame(m[0], m[1], Math.atan2(q[1] - p[1], q[0] - p[0]));
    site(courtM[(i + 1) % 3], box(f, 0, 0, -0.15, L, 0.33, w)); site(courtM[i % 3], box(f, 0, 0, 0.1, L - 4, 0.14, w - 4));
    const ln = (u, v, x, z) => site(line, box(f, u, v, 0.2, x, 0.07, z)); for (const s of [-1, 1]) { ln(0, s * (w / 2 - 2.2), L - 4.4, 0.1); ln(s * (L / 2 - 2.2), 0, 0.1, w - 4.4);
      site(steel, cyl(...f.P(s * (L / 2 - 1.4), 0), 0.1, 3.2, 0.09, 0.09, 6)); site(white, box(f, s * (L / 2 - 2), 0, 2.7, 0.08, 1.05, 1.8)); site(tents[2], box(f, s * (L / 2 - 2.3), 0, 3, 0.45, 0.05, 0.45));
      for (const t of [-1, 1]) { const [x, z] = f.P(s * (L / 2 + 0.4), t * (w / 2 + 0.4)); site(steel, cyl(x, z, 0, 7, 0.1, 0.07, 6)); site(lampLM, box(frame(x, z, 0), 0, 0, 6.9, 0.9, 0.18, 0.5)); } }
    ln(0, 0, 0.1, w - 4.4);
    for (const s of [-1, 1]) { for (let u = -L / 2; u <= L / 2 + 0.1; u += L / 6) site(iron, cyl(...f.P(u, s * (w / 2 + 0.2)), 0, 2.4, 0.05, 0.05, 5)); for (const y of [0.4, 1.3, 2.3]) site(iron, box(f, 0, s * (w / 2 + 0.2), y, L, 0.05, 0.04)); }
  });

  /* Flower and plant market on the south-east plaza */
  { const M = area('w748910283'); if (M) { const f = frame(879, -1356.5, Math.atan2(23, 44)); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const u = (i - 2) * 9, v = s * 5.2; site(tents[(i + (s > 0 ? 2 : 0)) % 4], new THREE.ConeGeometry(3.6, 1.5, 4).rotateY(Math.PI / 4).applyMatrix4(new THREE.Matrix4().makeRotationY(f.ry)).translate(f.P(u, v)[0], 3.5, f.P(u, v)[1]));
    for (const [a, b] of [[-2.3, -2.3], [2.3, -2.3], [2.3, 2.3], [-2.3, 2.3]]) site(steel, cyl(...f.P(u + a, v + b), 0.1, 2.75, 0.05, 0.05, 5)); site(wood, box(f, u, v, 0.1, 3.6, 0.6, 0.9)); bed(f, u, v, 0.75, 3.4, 0.8, i + 3, false); for (let k = 0; k < 4; k++) pot(...f.P(u - 1.8 + k * 1.2, v + s * 2.6), 0.1, i + k); } } }
  for (const id of ['w748910285', 'w748910284']) { const W = area(id); if (W) { site(stoneLM, hollowParapet(offR(W, 0.9), -0.15, 0.5, 0, 0.9)); W.forEach(([x, z], i) => { if (i % 2) pot(x, z + 1.6, 0, i); }); } }

  /* Park furniture, stalls, names */
  for (const [x, z, a] of P.lamps) props.putHeritageLamp(x, z, 0.1, a); for (const [x, z, a] of P.benches) props.putBenchAndBins(x, z, a, 0.1); for (const [x, z, a, n] of P.beds) bed(frame(x, z, a), 0, 0, 0.22, 4.4, 1.2, n & 7);
  for (const [x, z] of P.gazebos) { site(stoneLM, cyl(x, z, -0.15, 0.5, 3.6, 3.6, 8)); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + Math.PI / 8; site(white, cyl(x + Math.cos(a) * 3, z + Math.sin(a) * 3, 0.3, 2.9, 0.12, 0.12, 8)); } site(tile, new THREE.ConeGeometry(4.3, 1.9, 8).rotateY(Math.PI / 8).translate(x, 4.1, z)); site(wood, cyl(x, z, 0.35, 0.5, 1.2, 1.2, 12)); }
  const cleanRoadside = isCleanSlateRoadside(ctx);
  if (!cleanRoadside) P.kiosks.forEach(([x, z], i) => { const f = frame(x, z, i * 0.7), m = tents[i % 4]; site(pave, box(f, 0, 0, -0.15, 4.2, 0.28, 3.4)); site(white, box(f, 0, -0.5, 0.1, 3, 2.3, 1.8)); site(m, box(f, 0, 0.15, 2.4, 3.8, 0.12, 3)); site(wood, box(f, 0, 0.6, 0.9, 2.6, 0.1, 0.5)); site(lampLM, box(f, 0, 0.42, 2.1, 2.2, 0.12, 0.06)); for (const u of [-1.2, 0.2, 1.3]) site(m, cyl(...f.P(u, 1.3), 0.1, 0.45, 0.17, 0.15, 8)); });
  for (const [x, z, t, nx, nz] of P.names) { const h = Math.min(0.9, 10 / measure3DText(t, 1, 0.12)), w = measure3DText(t, h, 0.12) + 1.4, f = outFrame(x, z, nx, nz); site(stoneLM, box(f, 0, 0, -0.15, w + 0.6, 0.6, 1.8)); site(basalt, box(f, 0, 0, 0.4, w, 1.5, 0.6)); text(letter, t, f, 0, 0.32, 1.12, h, -1); bed(f, 0, 1.5, 0.2, w, 1, 2); }
  for (const [x, z, a] of P.haltes) props.putHalteFeeder(x, z, a);

  /* Streets round the park */
  const hash = (a, b) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };
  if (!cleanRoadside) {
    for (const [x, z, a] of P.streets.hedges) { const f = frame(x, z, a); site(stoneLM, box(f, 0, 0, -0.15, 4.8, 0.42, 1.2)); for (let k = 0; k < 3; k++) site(hedge, box(f, (k - 1) * 1.5, 0, 0.25, 1.48, 0.6 + hash(x + k, z) * 0.25, 0.9)); }
    for (const [x, z, a, i] of P.streets.beds) { bed(frame(x, z, a), 0, 0, 0.2, 4.2, 1.1, i); if (i % 10 === 2) moto(...frame(x, z, a).P(-1.5, 2.6), a, 3); }
    for (const [x, z, a, i] of P.streets.parterres) { const f = frame(x, z, a); if (i % 3) { bed(f, 0, 0, 0.15, 3.4, 1.4, i); continue; } site(stoneLM, cyl(x, z, -0.15, 0.45, 2.3, 2.3, 16)); site(turf, cyl(x, z, 0.25, 0.14, 2.15, 2.15, 16)); for (const v of [0, 1]) bed(f, 0, v - 0.5, 0.4, 2.4, 0.8, i + v, false); }
  }
  initBantengBuildings(ctx, P.K, buildFencedTennisCourt);
  (ctx.state.EXTRA_TREES ||= []).push(...[...P.streets.trees, ...P.trees, ...P.shrubs].map(([x, z, sp, sc]) => [x, z, sp, sc, 0.9, 2]));
}

/* Outlines cut into 6 m strips, so trees planted earlier by other systems do not stand on them */
export function noTree(outlines) {
  return outlines.flatMap(W => { const out = [], Z = W.map(p => p[1]); for (let z = Math.min(...Z); z < Math.max(...Z); z += 6) { const xs = []; for (const q of [z + 0.1, z + 3, z + 5.9]) W.forEach((a, i) => { const b = W[(i + 1) % W.length]; if ((a[1] > q) !== (b[1] > q)) xs.push(a[0] + (b[0] - a[0]) * (q - a[1]) / (b[1] - a[1])); }); if (xs.length) out.push([Math.min(...xs) - 1, Math.max(...xs) + 1, z, z + 6]); } return out; });
}
