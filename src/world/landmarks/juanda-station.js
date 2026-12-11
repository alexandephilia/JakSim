import * as THREE from 'three';
import { civicKit } from './civic-kit.js';
import { clearance } from './grogol-campus-plan.js';
import { streetKit } from './grogol-campus.js';
import { createJakartaUrbanProps } from './jakarta-urban-props.js';
import { flowerKit } from './street-lots.js';
import { measure3DText, mk3DChannelMat } from './text-3d.js';
import * as JP from './juanda-plan.js';

/* Solid swept along the station centre line; section is a closed [offset, height] outline */
export function sweep(section, i0, i1) {
  const n = section.length, pos = [], at = (i, k) => { const [w, y] = section[k], [x, z] = JP.P(i, w); return [x, y, z]; };
  let area = 0; for (let k = 0; k < n; k++) { const a = section[k], b = section[(k + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
  const tri = (a, b, c) => area > 0 ? pos.push(...a, ...b, ...c) : pos.push(...a, ...c, ...b);
  for (let i = i0; i < i1; i++) for (let k = 0; k < n; k++) { const m = (k + 1) % n, a = at(i, k), b = at(i, m), c = at(i + 1, m), d = at(i + 1, k); tri(a, c, b); tri(a, d, c); }
  for (const [p, q, r] of THREE.ShapeUtils.triangulateShape(section.map(v => new THREE.Vector2(...v)), [])) {
    const [A, B, C] = [section[p], section[q], section[r]], ccw = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]) > 0, [u, v] = ccw ? [q, r] : [r, q];
    pos.push(...at(i0, p), ...at(i0, u), ...at(i0, v), ...at(i1, p), ...at(i1, v), ...at(i1, u));
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}

export function initJuandaStation(ctx) {
  const { LMK, LK, REC, BID, box, cyl, edges, ext, lampLM, orient, patch, pts2, rep, stoneLM } = ctx, { frame, hollowParapet, safeInset } = LK;
  const K = civicKit(ctx), { glass, hedge, iron, outFrame, outward, pave, solid, text, white, cream, deck } = K;
  const props = createJakartaUrbanProps(ctx), { pot } = flowerKit(ctx), { moto } = streetKit(ctx);
  const blue = solid(0x4f7fc0, 'juBlue', 0.45, 0.15), navy = solid(0x274a7e, 'juNavy', 0.5, 0.15), sand = solid(0xd9c69a, 'juSand', 0.6), tile = solid(0x8f4a36, 'juTile', 0.82), timber = solid(0x9a6f3f, 'juTimber', 0.8), zinc = solid(0x8d9294, 'juZinc', 0.5, 0.35), louvre = solid(0x2a2724, 'juLouvre', 0.8), green = solid(0x1f6b4c, 'juGreen', 0.5, 0.3), brass = solid(0xc9a145, 'juBrass', 0.4, 0.5), yellow = solid(0xe0b020, 'juYellow', 0.7), steel = solid(0xaab2b8, 'reSteel', 0.4, 0.45), black = solid(0x202224, 'juKerb', 0.85), orange = solid(0xd9601f, 'juOrange', 0.5);
  const gold = mk3DChannelMat(patch, rep, 'juGold', 0xd2a132, 'vec3(1.3, 0.95, 0.4)'), lit = mk3DChannelMat(patch, rep, 'juWhite', 0xf4f4f0, 'vec3(1.2, 1.2, 1.15)'), kai = mk3DChannelMat(patch, rep, 'juKai', 0xe8641b, 'vec3(1.4, 0.6, 0.2)');
  const fid = ctx.state.JUANDA?.id ?? -1, put = (m, g) => LMK.put(m, g, fid), site = (m, g) => LMK.put(m, g, -1);
  const roads = REC.r.map(r => ({ w: r.w || 3, c: r.c, l: pts2(r.p) })), drive = roads.filter(r => !/footway|steps|path/.test(r.c || '')), blds = REC.b.filter(b => b.id !== 'w1233571414').map(b => pts2(b.r[0])).filter(l => l.length > 2), C = clearance(drive, blds, { x: [240, 420], z: [-1985, -1700] });
  const L = JP.LAST, R0 = JP.idx(JP.ROOF_S), { W, Y } = JP;
  const both = (m, sec, a = 0, b = L, f = put) => { for (const s of [-1, 1]) f(m, sweep(sec.map(([w, y]) => [s * w, y]), a, b)); };
  const bay = (i, s, w) => { const q = JP.SPINE[i], [x, z] = JP.P(i, s * w); return outFrame(x, z, s * q.nx, s * q.nz); };

  /* Platforms over the viaduct shoulders, with edge line and tactile strip */
  both(stoneLM, [[W.edge, 9.9], [W.plat, 9.9], [W.plat, Y.top], [W.edge, Y.top]]); both(deck, [[5, 9.25], [W.plat, 9.25], [W.plat, 9.9], [5, 9.9]]);
  both(white, [[W.edge, Y.top - 0.02], [W.edge + 0.16, Y.top - 0.02], [W.edge + 0.16, Y.top + 0.03], [W.edge, Y.top + 0.03]]); both(yellow, [[4.75, Y.top - 0.02], [5.15, Y.top - 0.02], [5.15, Y.top + 0.035], [4.75, Y.top + 0.035]]);
  both(sand, [[W.plat, 9.1], [W.rim, 9.1], [W.rim, 11], [W.plat, 11]]); both(navy, [[W.plat - 0.05, 11], [W.rim + 0.05, 11], [W.rim + 0.05, 11.14], [W.plat - 0.05, 11.14]]);
  for (const s of [-1, 1]) put(sand, box(bay(0, s, 8), 0, 0, 9.1, 7, 1.9, 0.5));

  /* Concourse: canted blue skirt, recessed wall of glass and louvre, vertical fins, deep soffit */
  both(deck, [[0, 4.45], [W.wall, 4.45], [W.wall, 4.75], [0, 4.75]], R0); both(navy, [[W.wall - 0.4, 4.1], [11, 4.1], [11, 4.45], [W.wall - 0.4, 4.45]], R0);
  both(blue, [[W.wall, 4.45], [11.75, 4.45], [11.75, 4.95], [10.3, 6.5], [W.wall, 6.5]], R0); both(glass, [[W.wall - 0.25, 6.4], [W.wall, 6.4], [W.wall, 9.1], [W.wall - 0.25, 9.1]], R0);
  both(blue, [[W.wall - 0.3, 8.85], [W.rim, 8.85], [W.rim, 9.12], [W.wall - 0.3, 9.12]], R0);
  for (let i = R0; i <= L; i++) for (const s of [-1, 1]) {
    const f = bay(i, s, W.wall); put(blue, box(f, 0, 0.75, 5.9, 0.4, 3, 1.5));
    if (i < L) { const h = JP.SPINE[i], k = JP.SPINE[i + 1], [x, z] = [(h.x + k.x) / 2, (h.z + k.z) / 2], g = outFrame(x + s * h.nx * W.wall, z + s * h.nz * W.wall, s * h.nx, s * h.nz); if (i % 3 === 0) for (let y = 6.6; y < 8.8; y += 0.34) put(louvre, box(g, 0, 0.12, y, 2.5, 0.2, 0.2)); else if (i % 3 === 1) put(blue, box(g, 0, 0.1, 6.5, 2.6, 2.4, 0.25)); }
  }
  for (const s of [-1, 1]) { const f = outFrame(...JP.P(R0, s * 4.8), 0, 1); put(blue, box(f, 0, -0.2, 4.45, 9.2, 4.5, 0.5)); }
  { const f = frame(...JP.P(L, 0), Math.atan2(JP.SPINE[L].nz, JP.SPINE[L].nx)); for (const s of [-1, 1]) { put(blue, box(f, s * 8, 0, -0.1, 3.4, 9.2, 0.5)); put(sand, box(f, s * 8, 0, 9.1, 7.4, 1.9, 0.5)); } }

  /* Street level: paved hall, round blue columns, shop glazing */
  site(pave, sweep([[-11.8, -0.15], [11.8, -0.15], [11.8, 0.24], [-11.8, 0.24]], R0, L)); both(glass, [[7.3, 0.2], [7.5, 0.2], [7.5, 4.5], [7.3, 4.5]], R0 + 3, L); both(sand, [[7.2, 3.2], [7.8, 3.2], [7.8, 4.1], [7.2, 4.1]], R0 + 3, L);
  for (let i = 1; i <= L; i += 3) for (const s of [-1, 1]) {
    const [x, z] = JP.P(i, s * 9.6); if (C.road(x, z) < 1.1) continue; put(blue, cyl(x, z, -0.15, i < R0 ? 9.5 : 4.4, 0.55, 0.48, 12)); put(navy, cyl(x, z, -0.15, 0.9, 0.7, 0.7, 12));
    if (i > R0) { put(lampLM, box(bay(i, s, 8.6), 0, 0, 4.3, 1.4, 0.1, 0.35)); }
  }
  [['LAWSON', blue], ['TOMORO COFFEE', orange], ['ROTI\'O', yellow], ['ALFA EXPRESS', orange], ['ATM CENTER', navy], ['LOKET', navy], ['CFC', orange], ['KOPI KENANGAN', louvre], ['INDOMARET POINT', blue], ['MUSHOLA', green]].forEach(([t, m], k) => {
    const i = R0 + 7 + (k >> 1) * 9, s = k & 1 ? 1 : -1; if (i >= L - 1) return; const f = bay(i, s, 7.85); put(m, box(f, 0, 0.1, 3.15, 6.6, 1, 0.3)); text(lit, t, f, 0, 0.26, 3.4, Math.min(0.5, 5.6 / measure3DText(t, 1, 0.12)), fid, 0.06); for (const u of [-2, 2]) put(white, box(f, u, 0.4, 0.2, 1.4, 1, 0.5));
  });

  /* South front: hall, turnstiles, stairs to the platforms, KAI sign on a truss */
  { const f = outFrame(...JP.P(R0, 0), -JP.SPINE[R0].tx, -JP.SPINE[R0].tz); for (let u = -6; u <= 6; u += 1.5) { put(steel, box(f, u, -5, 0.2, 0.35, 1.05, 1.5)); put(lampLM, box(f, u, -4.3, 1.2, 0.2, 0.06, 0.2)); }
    for (const y of [5.2, 6.8]) put(iron, box(f, 0, 0.7, y, 19, 0.16, 0.2)); for (let u = -9; u < 9; u += 1.5) put(iron, box(f, u, 0.7, 5.2, 0.1, 1.7, 0.1)); text(kai, 'KAI', f, -4, 0.9, 5.45, 1.15, fid); text(lit, 'Juanda', f, 1.7, 0.9, 5.45, 1.05, fid);
    for (const s of [-1, 1]) { for (let k = 0; k < 14; k++) put(k & 1 ? stoneLM : deck, box(f, s * 7.3, 5.4 - k * 0.42, -0.1 + k * 0.33, 2.6, 0.42, 0.46)); for (const t of [-1.4, 1.4]) for (const [v, y] of [[5.3, 1.2], [2.6, 3.4], [-0.1, 5.5]]) put(steel, cyl(...f.P(s * 7.3 + t, v), y - 1.1, 1.1, 0.05, 0.05, 6)); } }

  /* Roof: terracotta gable with timber soffit, open ridge under a grey monitor, steel frames on blue columns */
  both(tile, [[W.eave, Y.eave], [2.4, Y.ridge], [2.4, Y.ridge + 0.32], [W.eave, Y.eave + 0.28]], R0); both(timber, [[W.eave - 0.1, Y.eave - 0.16], [2.4, Y.ridge - 0.2], [2.4, Y.ridge], [W.eave - 0.1, Y.eave]], R0); both(sand, [[W.eave, Y.eave - 0.25], [W.eave + 0.3, Y.eave - 0.25], [W.eave + 0.3, Y.eave + 0.4], [W.eave, Y.eave + 0.4]], R0);
  for (const m of [5.2, 7.8, 10.4]) { const y = Y.eave + (W.eave - m) * (Y.ridge - Y.eave) / (W.eave - 2.4) + 0.3; both(tile, [[m - 0.12, y], [m + 0.12, y - 0.06], [m + 0.12, y + 0.1], [m - 0.12, y + 0.14]], R0); }
  put(zinc, sweep([[-3.1, 19], [0, 19.9], [3.1, 19], [3.1, 19.22], [0, 20.15], [-3.1, 19.22]], R0, L)); both(navy, [[2.3, Y.ridge - 0.3], [2.6, Y.ridge - 0.3], [2.6, Y.ridge + 0.1], [2.3, Y.ridge + 0.1]], R0);
  const bar = (i, w0, y0, w1, y1, t, m) => { const a = JP.P(i, w0), b = JP.P(i, w1), A = new THREE.Vector3(a[0], y0, a[1]), B = new THREE.Vector3(b[0], y1, b[1]), l = A.distanceTo(B); put(m, new THREE.BoxGeometry(t, l, t).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize())).translate((A.x + B.x) / 2, (y0 + y1) / 2, (A.z + B.z) / 2)); };
  for (let i = R0; i <= L; i += 3) for (const s of [-1, 1]) {
    put(navy, cyl(...JP.P(i, s * 8.4), Y.top, 5.1, 0.24, 0.2, 10)); bar(i, s * 12.9, Y.eave - 0.3, s * 2.4, Y.ridge - 0.35, 0.26, navy); bar(i, s * 8.4, 12.2, s * 12.2, Y.eave - 0.2, 0.18, blue); bar(i, s * 8.4, 12.2, s * 5.4, Y.ridge - 1.8, 0.18, blue); bar(i, s * 2.4, Y.ridge, s * 2.6, 19.1, 0.16, navy);
    if (s > 0) bar(i, -2.4, Y.ridge - 0.2, 2.4, Y.ridge - 0.2, 0.2, navy);
  }
  /* cross roof with louvred lift bays on both streets */
  { const i = JP.SPINE.reduce((b, q, k) => Math.abs(q.z - JP.CROSS_Z) < Math.abs(JP.SPINE[b].z - JP.CROSS_Z) ? k : b, 0), q = JP.SPINE[i], f = frame(q.x, q.z, Math.atan2(q.nz, q.nx)), th = Math.atan2(5.2, 8.5), sl = Math.hypot(5.2, 8.5) + 0.4;
    for (const a of [-1, 1]) put(tile, new THREE.BoxGeometry(32, 0.34, sl).rotateX(a * th).translate(0, 17.1, a * 4.25).rotateY(f.ry).translate(q.x, 0, q.z)); put(sand, box(f, 0, 0, 19.75, 32.4, 0.35, 0.6));
    for (const s of [-1, 1]) { const g = bay(i, s, 13.2); put(louvre, box(g, 0, 0, 10, 10, 4.5, 2.6)); for (let y = 10.2; y < 14.4; y += 0.5) put(timber, box(g, 0, 0.05, y, 10.2, 0.22, 2.7)); put(sand, box(g, 0, 0, 14.4, 10.6, 0.4, 3)); put(blue, box(g, 0, 0, 0, 3.2, 10, 2.4)); put(sand, box(g, 0, 1.7, 14.8, 9, 1.6, 0.3)); }
  }

  /* Platform furniture */
  for (let i = 3; i < L; i += 5) for (const s of [-1, 1]) {
    const f = bay(i, s, 9.4); put(navy, box(f, 0, 0.6, Y.top + 0.42, 2.6, 0.1, 0.5)); for (const u of [-1, 1]) put(steel, box(f, u, 0.6, Y.top, 0.1, 0.42, 0.4));
    if (i > R0 && i % 10 === 3) { const g = outFrame(...JP.P(i, s * 7), -s * JP.SPINE[i].nx, -s * JP.SPINE[i].nz); put(navy, box(g, 0, 0, 13.1, 3.4, 0.8, 0.16)); text(lit, 'JUANDA', g, 0, 0.1, 13.3, 0.42, fid, 0.05); for (const u of [-1.4, 1.4]) put(iron, box(g, u, 0, 13.9, 0.06, 1.6, 0.06)); }
    if (i < R0) { const [x, z] = JP.P(i, s * 10.6); put(navy, cyl(x, z, Y.top, 4.2, 0.08, 0.06, 6)); put(lampLM, box(f, 0, -0.1, Y.top + 4.1, 0.4, 0.14, 1.4)); }
  }
  for (let i = R0 + 1; i < L; i += 4) for (const s of [-1, 1]) put(lampLM, box(bay(i, s, 8.4), 0, -1.2, 15, 0.2, 0.1, 1.6));

  /* Gold letters on the skirt, both streets */
  for (const s of [-1, 1]) for (const i of [R0 + 5, L - 9]) text(gold, 'STASIUN JUANDA', bay(i, s, 11.85), 0, 0, 4.98, 1.05, fid, 0.16);

  /* Street edge: railing, footway, black and white kerb, pots, trees, motorbike taxis */
  for (let i = 0; i < L; i++) for (const s of [-1, 1]) {
    const q = JP.SPINE[i], f = bay(i, s, W.fence), kb = bay(i, s, W.walk), [x, z] = kb.P(0, 0.6); if (C.road(x, z) < 0.15 || C.road(...JP.P(i, s * 11.5)) < 1.2 || C.road(...JP.P(i, s * W.fence)) < 1.2) continue;
    site(pave, box(bay(i, s, 13.1), 0, 0, -0.15, 3.1, 0.36, 2)); for (const u of [-0.75, 0.75]) site(u < 0 ? black : white, box(kb, u, 0, -0.15, 1.5, 0.42, 0.28));
    if (i >= R0 && !(i > R0 + 11 && i < R0 + 15)) { for (const y of [0.5, 1.25]) site(green, box(f, 0, 0, y, 3.1, 0.07, 0.06)); for (let u = -1.4; u < 1.5; u += 0.28) site(green, box(f, u, 0, 0.2, 0.035, 1.3, 0.035)); if (i % 2) { site(green, box(f, 1.5, 0, 0, 0.16, 1.5, 0.16)); site(brass, new THREE.SphereGeometry(0.13, 8, 6).translate(...f.P(1.5, 0).flatMap((v, k) => k ? [1.6, v] : [v]))); } }
    if (i % 4 === 1) pot(...JP.P(i, s * 13.2), 0.2, i); if (i % 11 === 6 && i > R0) moto(...JP.P(i, s * 11.2), Math.atan2(q.tz, q.tx), 4);
    if (i % 12 === 9) props.putBenchAndBins(...JP.P(i, s * 10.9), Math.atan2(q.tz, q.tx), 0.24);
  }

  /* Neighbours */
  const shell = id => { const b = REC.b.find(r => r.id === id); if (!b) return null; const ring = orient(b.r.map(pts2))[0], bf = BID.get(id) ?? -1; return { ring, fid: bf, put: (m, g) => LMK.put(m, g, bf), h: b.h, ed: edges(ring, 3).sort((p, q) => q.l - p.l) }; };
  const fins = (b, H, m, gap = 3.6) => { for (const e of b.ed) { const f = outward(e, b.ring), n = Math.max(1, Math.round(e.l / gap)); for (let i = 0; i <= n; i++) b.put(m, box(f, -e.l / 2 + i * e.l / n, 0.12, 0, 0.35, H, 0.4)); } };
  const roofGear = (b, H, wall) => { b.put(wall, hollowParapet(b.ring, H - 0.2, H + 1, 0, 0.4)); const safe = safeInset(b.ring, 2.2), X = safe.map(p => p[0]), Z = safe.map(p => p[1]); for (let x = Math.min(...X); x < Math.max(...X); x += 7) for (let z = Math.min(...Z); z < Math.max(...Z); z += 7) { let c = true; for (const [p, q] of [[-2, -2], [2, -2], [2, 2], [-2, 2]]) { let ins = false; for (let i = 0, j = safe.length - 1; i < safe.length; j = i++) if ((safe[i][1] > z + q) !== (safe[j][1] > z + q) && x + p < (safe[j][0] - safe[i][0]) * (z + q - safe[i][1]) / (safe[j][1] - safe[i][1]) + safe[i][0]) ins = !ins; c &&= ins; } if (!c) continue; const f = frame(x, z, 0); if (Math.round(x + z) % 2) { b.put(zinc, box(f, 0, 0, H, 2.2, 1.2, 1.6)); b.put(iron, cyl(x, z, H + 1.2, 0.1, 0.6, 0.6, 10)); } else b.put(stoneLM, cyl(x, z, H, 1.8, 0.8, 0.8, 12)); } };
  const A = shell('w498186162'); if (A) { const H = A.h; fins(A, H, white, 4.4); for (let y = 3.6; y < H; y += 3.5) A.put(white, ext([LK.offR(A.ring, 0.18)], y, y + 0.7)); roofGear(A, H, white); const f = outward(A.ed[0], A.ring); A.put(orange, box(f, 0, 0.3, H - 2.6, 9, 2.4, 0.3)); text(lit, 'AMARIS HOTEL', f, 0, 0.48, H - 1.9, 1, A.fid); }
  const S = shell('w155106588'); if (S) { roofGear(S, S.h, sand); for (let y = 3.4; y < S.h; y += 3.5) S.put(sand, ext([LK.offR(S.ring, 0.15)], y, y + 0.6)); fins(S, S.h, sand); const f = outward(S.ed[0], S.ring); S.put(white, box(f, 0, 0.2, S.h - 1.7, 13, 1.3, 0.2)); text(navy, 'BPK PENABUR', f, 0, 0.32, S.h - 1.45, 0.85, S.fid); }
  const J = shell('w155110856'); if (J) { roofGear(J, J.h, white); fins(J, J.h, navy, 5); const f = outward(J.ed[0], J.ring); J.put(white, box(f, 0, 0.35, J.h - 2.2, 22, 1.8, 0.25)); text(kai, 'KAI', f, -8, 0.5, J.h - 1.8, 1, J.fid); text(navy, 'JAKARTA RAILWAY CENTER', f, 2.2, 0.5, J.h - 1.7, 0.75, J.fid); }
  for (const id of ['w503076453', 'w503076468']) { const b = shell(id); if (!b) continue; for (let y = 4; y < b.h; y += 3.5) b.put(white, ext([LK.offR(b.ring, 0.16)], y, y + 0.55)); fins(b, b.h, white, 5); roofGear(b, b.h, white); for (const e of b.ed.slice(0, 2)) { const f = outward(e, b.ring); b.put(hedge, box(f, 0, 1, 0.1, e.l * 0.5, 0.7, 0.8)); } }
}
