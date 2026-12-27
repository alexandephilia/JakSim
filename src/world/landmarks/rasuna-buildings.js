import { landmarkBox as box } from './landmark-box.js';
import { runRegionalSlices } from './regional-slices.js';
import * as THREE from 'three';
import { civicKit } from './civic-kit.js';
import { createJakartaUrbanProps } from './jakarta-urban-props.js';
import { mkOfficialLogoMat, mountLogoOnFrame } from './official-logos.js';
import { mk3DChannelMat } from './text-3d.js';
import { PARTS } from './rasuna-epicentrum-plan.js';

/* Buildings of Rasuna Epicentrum and its neighbours.
   VERIFIED against public photographs: Bakrie Tower pinched plan, folded faces, diamond mesh and open sloping crown; Generali bronze fins and lattice crown;
   Masterpiece, Grove and Empyreal cream walls with a sky bridge; Taman Rasuna white and slate walls; Trinity blue glass with a recessed corner; JS Luwansa comb crown and wide podium roof;
   LKPP wedge; MMC white walls and blue cornice; Al-Bakrie brick red domes; Elite Club leaning columns; Usmar Ismail red portal.
   INFERRED: storey heights, roof plant, Harmony and Serenity walls, The H Tower, the data centre, Universitas Bakrie and the two DKI offices. */
export function initRasunaBuildings(ctx) {
  return runRegionalSlices(ctx, emitRasunaBuildings(ctx));
}

function* emitRasunaBuildings(ctx) {
  const { LMK, LMSKIP, REC, addDet, archGlassPBR, cyl, edges, ext, lampLM, orient, patch, pts2, rep, spireM, stoneLM, w1PO } = ctx, { frame, hollowParapet, offR, safeInset } = ctx.LK;
  const K = civicKit(ctx), { civicBlock, hedge, iron, outward, solid, text, white } = K;
  const props = createJakartaUrbanProps(ctx);
  const glassM = (color, key, floorH, bayW, night = 1.1) => archGlassPBR(new THREE.MeshStandardMaterial({ color, roughness: 0.07, metalness: 0.2, ...w1PO }), key, { floorH, bayW, envBoost: 1.8, nightLit: night });
  const gBakrie = glassM(0x263b50, 'rbBakrie', 4.1, 1.5), gBlue = glassM(0x3d6888, 'rbBlue', 4.1, 1.5), gDark = glassM(0x1c242b, 'rbDark', 4, 2.2), gApt = glassM(0x333f49, 'rbApt', 3.15, 2.1, 1.4), gLkpp = glassM(0x2f5f8c, 'rbLkpp', 3.6, 1.8), gPale = glassM(0x62808f, 'rbPale', 4, 1.8);
  const mesh = solid(0x8fa0ad, 'rbMesh', 0.36, 0.4), silver = solid(0xbcc4ca, 'rbSilver', 0.34, 0.45), deck = solid(0x676c6a, 'rbDeck', 0.9), offW = solid(0xd9d7d0, 'rbOffW', 0.6), grey = solid(0x9ea3a4, 'rbGrey', 0.65), slate = solid(0x4b535d, 'rbSlate', 0.65), brick = solid(0x8c4b39, 'rbBrick', 0.75);
  const cream = solid(0xd6c5a2, 'rbCream', 0.62), beige = solid(0xa98f68, 'rbBeige', 0.65), bronze = solid(0x6a4a2c, 'rbBronze', 0.42, 0.4), red = solid(0xb9281f, 'rbRed', 0.5), dome = solid(0xb04a3f, 'rbDome', 0.5), navy = solid(0x24508c, 'rbNavy', 0.5), sky = solid(0x6fb1cf, 'rbSky', 0.5), metal = solid(0x7c858b, 'rbMetal', 0.45, 0.4);
  const tW = mk3DChannelMat(patch, rep, 'rbTW', 0xf3f1ea, 'vec3(1.3, 1.25, 1.1)'), tR = mk3DChannelMat(patch, rep, 'rbTR', 0xc9241c, 'vec3(1.5, 0.25, 0.2)'), tB = mk3DChannelMat(patch, rep, 'rbTB', 0x2b62b8, 'vec3(0.3, 0.6, 1.5)'), tD = mk3DChannelMat(patch, rep, 'rbTD', 0x3a3f45, 'vec3(0.8, 0.8, 0.85)');
  for (const id of Object.values(PARTS)) LMSKIP.add(id);
  const partRing = id => { const p = REC.p.find(q => q.id === id); return p ? orient(p.r.map(pts2))[0] : null; };
  const faces = (ring, min = 4) => edges(ring, min).map(e => ({ f: outward(e, ring), l: e.l }));
  const facing = (ring, dx, dz, min = 6) => faces(ring, min).sort((p, q) => (q.f.v[0] * dx + q.f.v[1] * dz) * Math.min(q.l, 24) - (p.f.v[0] * dx + p.f.v[1] * dz) * Math.min(p.l, 24))[0];
  const bay = (l, w) => { const n = Math.max(1, Math.round(l / w)); return [...Array(n + 1)].map((_, i) => -l / 2 + i * l / n); };
  const mid = W => [W.reduce((s, p) => s + p[0], 0) / W.length, W.reduce((s, p) => s + p[1], 0) / W.length];
  const inR = (W, x, z) => { let c = false; for (let i = 0, j = W.length - 1; i < W.length; j = i++) if ((W[i][1] > z) !== (W[j][1] > z) && x < (W[j][0] - W[i][0]) * (z - W[i][1]) / (W[j][1] - W[i][1]) + W[i][0]) c = !c; return c; };
  const soup = v => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(v.length / 3 * 2), 2)); g.computeVertexNormals(); return g; };
  const quad = (v, a, b, c, d) => v.push(...a, ...b, ...c, ...a, ...c, ...d);
  const bar = (put, m, a, b, r, n = 6) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A); put(m, new THREE.CylinderGeometry(r, r, d.length(), n).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2)); };
  /* Flat roof: deck, parapet, plant yards and green trays wherever a whole rectangle fits inside the outline */
  const roof = (put, ring, y, fid, wall, mep = true) => {
    put(deck, ext([safeInset(ring, 0.3)], y - 0.1, y + 0.06)); put(wall, hollowParapet(ring, y - 0.1, y + 1.3, 0, 0.4)); if (!mep) return;
    const L = faces(ring, 3).sort((p, q) => q.l - p.l)[0], a = L ? Math.atan2(L.f.u[1], L.f.u[0]) : 0, [cx, cz] = mid(ring), G = frame(cx, cz, a), safe = safeInset(ring, 1.8);
    let n = 0; for (const [i, j] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const [x, z] = G.P(i * 14, j * 11), q = frame(x, z, a); if (![[-5.5, -4], [5.5, -4], [5.5, 4], [-5.5, 4]].every(([u, v]) => inR(safe, ...q.P(u, v)))) continue; if (n % 3 === 1) props.putRoofSkyGarden(x, z, a, y, 10, 7, { fid }); else if (n % 3 === 2) props.putRoofSolarArray(x, z, a, y, 10, 7, { fid }); else props.putRoofMepYard(x, z, a, y, 10, 7, { fid }); n++; }
  };

  /* Bakrie Tower: the mapped six-lobed outline lofted upward, pinched at the waist, leaning and opening into a sloping glass crown */
  yield;
  addDet('w121129239', ({ fid, ring }) => {
    const put = (m, g) => LMK.put(m, g, fid), [cx, cz] = mid(ring), N = 96, M = 52, H = 208, V0 = 7, D0 = 196;
    const per = []; let total = 0; for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length]; per.push([a, b, total]); total += Math.hypot(b[0] - a[0], b[1] - a[1]); }
    const base = [...Array(N)].map((_, k) => { const s = k / N * total, [a, b, t0] = per.findLast(p => p[2] <= s), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = (s - t0) / l; return [a[0] + (b[0] - a[0]) * t - cx, a[1] + (b[1] - a[1]) * t - cz]; });
    const at = (p, y) => { const t = y / H, w = 1 - 0.115 * Math.sin(Math.PI * Math.min(1, t * 1.06)) + 0.035 * Math.sin(Math.PI * 2 * t), a = 0.1 * Math.sin(Math.PI * (t - 0.28)), c = Math.cos(a), s = Math.sin(a), lean = 3.4 * Math.sin(Math.PI * 1.4 * t - 0.25); return [cx + (p[0] * c - p[1] * s) * w + lean * 0.8, cz + (p[0] * s + p[1] * c) * w - lean * 0.6]; };
    const crown = p => H + 1.5 + 0.34 * (p[0] * 0.86 - p[1] * 0.5), P3 = (k, j) => { const p = base[(k + N) % N], y = V0 + (crown(p) - V0) * j / M, [x, z] = at(p, y); return [x, y, z]; };
    const skin = [], lip = []; let area = 0; for (let k = 0; k < N; k++) { const a = base[k], b = base[(k + 1) % N]; area += a[0] * b[1] - b[0] * a[1]; }
    const flip = area > 0;
    for (let k = 0; k < N; k++) for (let j = 0; j < M; j++) { const a = P3(k, j), b = P3(k + 1, j), c = P3(k + 1, j + 1), d = P3(k, j + 1); flip ? quad(skin, b, a, d, c) : quad(skin, a, b, c, d); }
    for (let k = 0; k < N; k++) { const q = (n, y) => { const p = base[n % N], [x, z] = at([p[0] * 0.985, p[1] * 0.985], y); return [x, y, z]; }, a = q(k, D0), b = q(k + 1, D0), c = q(k + 1, crown(base[(k + 1) % N])), d = q(k, crown(base[k])); flip ? quad(lip, a, b, c, d) : quad(lip, b, a, d, c); }
    put(gBakrie, soup(skin)); put(slate, soup(lip));
    /* Diamond mesh of slim fins standing just off the glass */
    const rib = [], off = ([x, y, z], k) => { const [a, , c] = P3(k - 1, 0), [e, , g] = P3(k + 1, 0); let nx = g - c, nz = -(e - a); const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l; const s = flip ? 0.16 : -0.16; return [x + nx * s, y, z + nz * s]; };
    for (const dir of [1, -1]) for (let k0 = 0; k0 < N; k0 += 2) for (let j = 0; j < M; j++) { const k = k0 + dir * j, a = off(P3(k, j), k), b = off(P3(k + dir, j + 1), k + dir), w = 0.16; quad(rib, [a[0], a[1] - w, a[2]], [b[0], b[1] - w, b[2]], [b[0], b[1] + w, b[2]], [a[0], a[1] + w, a[2]]); quad(rib, [a[0], a[1] + w, a[2]], [b[0], b[1] + w, b[2]], [b[0], b[1] - w, b[2]], [a[0], a[1] - w, a[2]]); }
    put(mesh, soup(rib));
    for (let k = 0; k < N; k++) { const a = P3(k, M), b = P3(k + 1, M); bar(put, silver, a, b, 0.22, 5); }
    const lob = base.map(p => at(p, D0)).filter((_, i) => i % 2 === 0); put(deck, ext([lob], D0 - 0.4, D0));
    const [hx, hz] = at([0, 0], D0); props.putRoofHelipadDeck(hx, hz, 0.5, D0, 17, { fid }); props.putRoofMepYard(...at([12, -14], D0), 1.05, D0, 11, 8, { fid }); props.putRoofMepYard(...at([-12, 14], D0), 1.05, D0, 11, 8, { fid });
    /* Lobby: dark set-back glass, pilotis and the white steel entrance canopy */
    put(gDark, ext([safeInset(ring, 1.6)], -0.15, V0 + 0.3)); put(stoneLM, ext([offR(ring, 1.2)], -0.15, 0.25));
    for (let k = 0; k < N; k += 6) { const [x, z] = at([base[k][0] * 0.975, base[k][1] * 0.975], V0); put(silver, cyl(x, z, 0, V0 + 0.4, 0.5, 0.5, 10)); }
    const F = facing(ring, 0.25, 1, 8); if (F) {
      const f = F.f; for (const u of [-8, 8]) for (const v of [3, 12]) { const [x, z] = f.P(u, v); bar(put, white, [x, 0, z], [...f.P(u * 0.6, v)].flatMap((q, i) => i ? [8.6, q] : [q]), 0.28, 8); }
      put(white, box(f, 0, 7.5, 8.4, 26, 0.5, 13)); for (let u = -12; u <= 12; u += 3) put(white, box(f, u, 7.5, 8.9, 0.25, 1.1, 13)); put(gPale, box(f, 0, 7.5, 8.95, 25, 0.1, 12)); put(lampLM, box(f, 0, 7.5, 8.3, 20, 0.06, 0.3));
      text(tW, 'BAKRIE TOWER', f, 0, 14.1, 8.6, 1.5, fid, 0.25); mountLogoOnFrame(ctx, f, 0, 14.4, 11.6, 4.2, 2, 0, mkOfficialLogoMat(ctx, 'bakrie', { mode: 'fascia', bg: '#ffffff', wPx: 512, hPx: 256 }), { mat: iron, depth: 0.3, fid, label: 'Bakrie' });
    }
  });

  /* Generali Tower: dark glass behind staggered bronze fins, open lattice crown */
  yield;
  addDet('w228912086', ({ fid, ring }) => {
    const put = (m, g) => LMK.put(m, g, fid), H = 88, fh = 3.9;
    put(gDark, ext([safeInset(ring, 1.1)], 8, H)); put(gDark, ext([safeInset(ring, 3)], -0.15, 8.2)); put(stoneLM, ext([ring], -0.15, 0.25)); put(bronze, ext([safeInset(ring, 0.2)], 7.6, 8.5));
    const n = Math.floor((H - 8.5) / fh); for (let k = 1; k <= n; k++) put(bronze, ext([safeInset(ring, 0.5)], 8.5 + k * fh - 0.35, 8.5 + k * fh));
    for (const { f, l } of faces(ring, 5)) {
      bay(l, 1.9).forEach((u, i) => { for (let k = 0; k < n; k++) { const w = Math.sin(i * 0.42 + k * 0.5); if (w < -0.55) continue; put(k % 2 ? bronze : beige, box(f, u + (k % 2 ? 0.45 : 0), -0.2, 8.5 + k * fh, 0.16, fh, 0.55 + w * 0.2)); } put(bronze, box(f, u, -0.1, H, 0.22, 6.5, 0.4)); });
      for (const y of [H + 3, H + 6.3]) put(bronze, box(f, 0, -0.1, y, l, 0.4, 0.5)); for (const u of bay(l, 8)) put(bronze, box(f, u, -0.7, 0, 1, 8, 1));
    }
    roof(put, safeInset(ring, 1), H, fid, bronze);
    const F = facing(ring, 0.2, 1); if (F) { text(tR, 'GENERALI', F.f, -F.l * 0.18, 0.3, H + 3.6, 2.4, fid, 0.3); put(bronze, box(F.f, 0, 6, 6.4, 24, 0.7, 11)); put(beige, box(F.f, 0, 6, 6.2, 23, 0.15, 10)); for (const u of [-9, 9]) put(stoneLM, box(F.f, u, 9.5, 0, 1.4, 6.4, 1.4)); put(lampLM, box(F.f, 0, 6, 6.1, 18, 0.06, 0.4)); text(tW, 'GRAN RUBINA', F.f, 0, 11.6, 6.55, 0.6, fid, 0.1); }
  });

  /* Apartment towers: glass core, floor bands, full-height piers, slate slots, balconies, stepped crown */
  const TAMAN = { wall: offW, slot: slate, accent: brick, rail: grey, crown: slate, pod: 6 }, EPI = { wall: cream, slot: beige, accent: beige, rail: offW, crown: cream, pod: 9 }, SAND = { wall: offW, slot: cream, accent: beige, rail: cream, crown: offW, pod: 8 };
  const apartment = ({ fid, ring }, H, S, seed = 0) => {
    const put = (m, g) => LMK.put(m, g, fid), fh = 3.15, n = Math.floor((H - S.pod) / fh), top = S.pod + n * fh;
    put(gApt, ext([safeInset(ring, 0.6)], 1, top)); put(stoneLM, ext([offR(ring, 0.5)], -0.15, 0.6)); put(S.accent, ext([safeInset(ring, 0.15)], S.pod - 1.6, S.pod)); put(S.wall, ext([offR(ring, 0.25)], S.pod, S.pod + 0.5));
    for (let k = 0; k <= n; k++) put(S.wall, ext([safeInset(ring, 0.12)], S.pod + k * fh - 0.2, S.pod + k * fh + 0.85));
    faces(ring, 1.1).forEach(({ f, l }, i) => {
      if (l < 3.4) { put((i + seed) % 3 ? S.wall : S.slot, box(f, 0, -0.18, 0, l + 0.1, top, 0.5)); return; }
      for (const s of [-1, 1]) put(S.wall, box(f, s * (l / 2 - 0.4), -0.1, 0, 0.8, top, 0.5));
      if (l > 4.2) { put(S.slot, box(f, l * 0.26, -0.02, S.pod, 0.55, top - S.pod - 2, 0.35)); if (l < 11) for (let k = 0; k < n; k++) { const y = S.pod + k * fh; put(S.wall, box(f, -l * 0.12, 0.5, y - 0.1, l * 0.5, 0.18, 1.2)); put(k > 5 ? S.rail : S.accent, box(f, -l * 0.12, 1.06, y + 0.08, l * 0.5, 0.95, 0.08)); } else for (const u of bay(l, 5).slice(1, -1)) { put(S.wall, box(f, u, 0, S.pod, 1.1, top - S.pod, 0.7)); for (let k = 0; k < n; k++) { const y = S.pod + k * fh; put(S.wall, box(f, u + 2.4, 0.35, y - 0.1, 2.6, 0.18, 1)); put(S.rail, box(f, u + 2.4, 0.82, y + 0.08, 2.6, 0.9, 0.07)); } } }
    });
    put(S.crown, ext([safeInset(ring, 0.1)], top, top + 3.2)); put(S.wall, ext([offR(ring, 0.4)], top + 3, top + 3.5)); roof(put, safeInset(ring, 0.4), top + 3.5, fid, S.wall, false);
    const [x, z] = mid(ring), L = faces(ring, 3).sort((p, q) => q.l - p.l)[0], q = frame(x, z, L ? Math.atan2(L.f.u[1], L.f.u[0]) : 0), y = top + 3.5;
    const fit = (w, d) => [[-w, -d], [w, -d], [w, d], [-w, d]].every(([u, v]) => inR(ring, ...q.P(u / 2 + Math.sign(u) * 0.8, v / 2 + Math.sign(v) * 0.8))), k = [1.3, 1.1, 0.9, 0.7, 0.5].find(t => fit(11 * t, 9 * t)) || 0.4;
    put(S.wall, box(q, 0, 0, y - 0.1, 11 * k, 5, 9 * k)); put(S.crown, box(q, 0, 0, y + 4.9, 11 * k + 1, 0.6, 9 * k + 1)); put(S.slot, box(q, 0, 0, y + 1.6, 11 * k + 0.2, 1.2, 9 * k + 0.2)); put(S.wall, box(q, 0, 0, y + 5.4, 6 * k, 3, 5 * k)); put(S.crown, box(q, 0, 0, y + 8.4, 7 * k, 0.4, 6 * k));
    for (const u of [-1, 1]) put(grey, cyl(...q.P(u * 4 * k, 2.6 * k), y + 5.4, 2.2, 1.1 * k + 0.3, 1.1 * k + 0.3, 12)); put(spireM, cyl(x, z, y + 8.7, 7, 0.08, 0.04, 6));
    for (const { f, l } of faces(ring, 4)) for (const u of bay(l, 3).slice(0, -1)) { const p = f.P(u + 1.5, -2.2); if (inR(safeInset(ring, 1.2), ...p) && Math.hypot(p[0] - x, p[1] - z) > 8) { put(grey, box(frame(p[0], p[1], Math.atan2(f.u[1], f.u[0])), 0, 0, y, 1.3, 1, 0.9)); } }
    const F = facing(ring, Math.cos(seed * 2.4), Math.sin(seed * 2.4), 3); if (F) { put(S.wall, box(F.f, 0, 3, 4.4, 8, 0.4, 6)); for (const u of [-3.4, 3.4]) put(S.accent, box(F.f, u, 5.4, 0, 0.5, 4.4, 0.5)); put(lampLM, box(F.f, 0, 3, 4.32, 6, 0.05, 0.2)); }
    return top;
  };
  yield;
  addDet('w121129287', b => apartment(b, 112, TAMAN, 0));
  yield;
  addDet('w180537075', b => apartment(b, 112, TAMAN, 1));
  yield;
  addDet('w121129321', b => apartment(b, 101.5, TAMAN, 2));
  yield;
  addDet('w121129236', b => apartment(b, 112, TAMAN, 3));
  yield;
  addDet('w121129306', b => apartment(b, 112, TAMAN, 4));
  yield;
  addDet('w121129264', b => apartment(b, 98, TAMAN, 5));
  yield;
  addDet('w121129303', b => apartment(b, 105, TAMAN, 6));
  yield;
  addDet('w121129254', b => apartment(b, 105, TAMAN, 7));
  yield;
  addDet('w121129232', b => apartment(b, 105, TAMAN, 8));
  yield;
  addDet('w228952240', b => apartment(b, 112, TAMAN, 9));
  yield;
  addDet('w125586129', b => apartment(b, 101.5, TAMAN, 10));
  yield;
  addDet('w121129307', b => apartment(b, 112, TAMAN, 11));
  yield;
  addDet('w121129282', b => apartment(b, 101.5, TAMAN, 12));
  yield;
  addDet('w176638809', b => apartment(b, 98, TAMAN, 13));
  yield;
  addDet('w176638810', b => apartment(b, 112, TAMAN, 14));
  yield;
  addDet('w121129214', b => apartment(b, 98, TAMAN, 15));
  yield;
  addDet('w121129286', b => apartment(b, 112, TAMAN, 16));
  yield;
  addDet('w161264735', b => apartment(b, 112, EPI, 21));
  yield;
  addDet('w485762767', b => apartment(b, 133, SAND, 22));
  yield;
  addDet('w485762768', b => apartment(b, 112, SAND, 23));
  yield;
  addDet('r17448027', b => { const top = apartment(b, 42, EPI, 24), F = facing(b.ring, 0.7, -0.7); if (F) { text(tD, 'THE GROVE SUITES', F.f, 0, 0.6, top + 0.9, 1.5, b.fid, 0.2); for (let i = 0; i < 9; i++) { const a = Math.PI * (i + 0.5) / 9, u = Math.cos(a) * 13, v = Math.sin(a) * 8; LMK.put(gDark, box(F.f, u, v - 1, 5.2, 3.6, 0.15, 3.4), b.fid); LMK.put(white, cyl(...F.f.P(u, v), 0, 5.4, 0.28, 0.28, 8), b.fid); } LMK.put(white, box(F.f, 0, 4, 5.4, 26, 0.5, 9), b.fid); } });
  yield;
  addDet('r17448026', b => {
    apartment(b, 140, EPI, 20); const other = REC.b.find(q => q.id === 'w161264735'); if (!other) return;
    /* Sky bridge to Empyreal */
    const W = pts2(other.r[0]); let best = null; for (const p of b.ring) for (const q of W) { const d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (!best || d < best[0]) best = [d, p, q]; }
    const [d, p, q] = best, f = frame((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.atan2(q[1] - p[1], q[0] - p[0])), put = (m, g) => LMK.put(m, g, b.fid), l = d + 5;
    for (const y of [84, 88, 92]) put(slate, box(f, 0, 0, y, l, 0.6, 6)); put(gDark, box(f, 0, 0, 84.5, l, 7.5, 5)); for (const u of bay(l, 2.4)) for (const s of [-1, 1]) put(slate, box(f, u, s * 2.8, 84, 0.25, 8, 0.25));
  });

  /* Trinity Tower: eight-sided blue glass, white mullions, deep corner slots, twin glass sails at the top */
  yield;
  addDet('w850317449', ({ fid, ring }) => {
    const put = (m, g) => LMK.put(m, g, fid), H = 232; put(gBlue, ext([safeInset(ring, 0.4)], 12, H)); put(gDark, ext([safeInset(ring, 2.4)], -0.15, 12.2)); put(stoneLM, ext([offR(ring, 1)], -0.15, 0.25)); put(silver, ext([ring], 11.4, 12.4));
    const fs = faces(ring, 3); fs.forEach(({ f, l }, i) => {
      for (const u of bay(l, 2.6)) put(silver, box(f, u, -0.1, 12, 0.16, H - 12, 0.5)); for (const u of bay(l, 9)) put(white, box(f, u, -0.4, 0, 1, 11.6, 1));
      if (l < 13) { put(slate, box(f, 0, 0.05, 12, 2.6, H - 12, 0.5)); for (const s of [-1, 1]) put(white, box(f, s * 1.5, 0.2, 12, 0.3, H - 10, 0.7)); }
      else { put(gBlue, box(f, 0, -0.5, H - 0.1, l - 0.4, i % 2 ? 13 : 9, 0.3)); for (const u of bay(l, 2.6)) put(silver, box(f, u, -0.5, H, 0.16, i % 2 ? 13 : 9, 0.6)); }
    });
    for (const y of [88, 160]) put(slate, ext([safeInset(ring, 0.3)], y, y + 3.4)); roof(put, safeInset(ring, 1), H, fid, silver);
    const F = facing(ring, -1, 0.2, 4); if (F) { put(white, box(F.f, 0, 7, 9.6, 24, 0.6, 13)); put(gPale, box(F.f, 0, 7, 10.2, 22, 0.1, 11)); for (const u of [-9, 9]) put(white, cyl(...F.f.P(u, 11), 0, 9.7, 0.45, 0.45, 10)); text(tW, 'TRINITY TOWER', F.f, 0, 13.6, 9.7, 0.9, fid, 0.15); }
  });
  yield;
  addDet('w850317448', ({ fid, ring }) => {
    const put = (m, g) => LMK.put(m, g, fid), H = 45.5; put(gDark, ext([safeInset(ring, 0.8)], -0.15, H)); for (let y = 6; y < H; y += 3.9) put(offW, ext([safeInset(ring, 0.1)], y, y + 1.7)); put(white, ext([offR(ring, 0.6)], 5, 6)); for (const { f, l } of faces(ring, 5)) for (const u of bay(l, 6)) put(white, box(f, u, -0.4, 0, 0.9, 5.2, 0.9)); roof(put, ring, H, fid, offW);
  });

  /* JS Luwansa: wide convention podium, white slotted tower with a comb on top */
  yield;
  addDet('w180782273', ({ fid, ring }) => {
    const put = (m, g) => LMK.put(m, g, fid), tower = partRing(PARTS.luwansa) || safeInset(ring, 12), H = 72; put(gPale, ext([safeInset(ring, 1.5)], -0.15, 10)); put(stoneLM, ext([ring], -0.15, 0.4)); put(white, ext([offR(ring, 1.5)], 10, 11.2)); put(offW, ext([safeInset(ring, 1)], 9, 10)); roof(put, safeInset(ring, 0.4), 11.2, fid, white, false);
    for (const { f, l } of faces(ring, 5)) for (const u of bay(l, 5.2)) bar(put, white, [...f.P(u, -0.9)].flatMap((q, i) => i ? [0, q] : [q]), [...f.P(u, 0.8)].flatMap((q, i) => i ? [10.1, q] : [q]), 0.28, 8);
    put(gPale, ext([safeInset(tower, 0.5)], 8, H)); for (const { f, l } of faces(tower, 4)) { const b = bay(l, 2.7); b.forEach((u, i) => { put(white, box(f, u, -0.2, 8, 1.5, H - 8, 0.8)); if (i % 2 === 0) put(white, box(f, u, -0.4, H, 1.5, 3.4 + (i % 4) * 0.8, 1.2)); }); put(white, box(f, 0, -0.2, 8, l, 4, 0.8)); put(white, box(f, 0, -0.25, H - 2, l, 2, 0.7)); }
    for (let y = 15; y < H - 3; y += 3.3) put(grey, ext([safeInset(tower, 0.42)], y, y + 0.35)); roof(put, safeInset(tower, 0.6), H, fid, white); const T = facing(tower, -0.2, 1, 6); if (T) text(tB, 'JS LUWANSA', T.f, 0, 0.4, H - 6, 2, fid, 0.25);
    const F = facing(ring, -1, -0.2); if (F) { put(white, box(F.f, 0, 6, 7.4, 26, 0.9, 13)); for (const u of [-11, 11]) put(beige, box(F.f, u, 10.5, 0, 1.6, 7.4, 1.6)); put(lampLM, box(F.f, 0, 6, 7.3, 20, 0.06, 6)); text(tD, 'JS LUWANSA HOTEL', F.f, 0, 12.6, 7.5, 0.75, fid, 0.12); }
  });

  /* LKPP: glass wedge, roof falling to the east, standing on white columns with a stepped terrace bite */
  yield;
  addDet('w485762035', ({ fid, ring }) => {
    const put = (m, g) => LMK.put(m, g, fid), W = offR(ring, -0.1), hAt = ([x, z]) => 46 - Math.max(0, (x - 613) / 65) * 15 - Math.max(0, (z - 3624) / 52) * 4, y0 = 9, v = [], cap = []; let A = 0; W.forEach((p, i) => { const q = W[(i + 1) % W.length]; A += p[0] * q[1] - q[0] * p[1]; });
    const R = A > 0 ? [...W].reverse() : W; R.forEach((p, i) => { const q = R[(i + 1) % R.length]; quad(v, [p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], hAt(q), q[1]], [p[0], hAt(p), p[1]]); bar(put, silver, [p[0], hAt(p), p[1]], [q[0], hAt(q), q[1]], 0.4); });
    for (let i = 1; i < R.length - 1; i++) for (const p of [R[0], R[i], R[i + 1]]) cap.push(p[0], hAt(p), p[1]);
    for (let i = 1; i < R.length - 1; i++) for (const p of [R[0], R[i + 1], R[i]]) cap.push(p[0], hAt(p) - 0.05, p[1]);
    put(gLkpp, soup(v)); put(deck, soup(cap)); put(white, ext([ring], y0 - 0.8, y0)); put(gDark, ext([safeInset(ring, 6)], -0.15, y0)); put(stoneLM, ext([ring], -0.15, 0.35));
    R.forEach((p, i) => { const q = R[(i + 1) % R.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); for (let y = y0 + 1.6; y < 45; y += 1.8) { const a = hAt(p), b = hAt(q); let s = 0, e = 1; if (y > a && y > b) continue; if (y > a) s = (y - a) / (b - a); if (y > b) e = (a - y) / (a - b); bar(put, silver, [p[0] + (q[0] - p[0]) * s, y, p[1] + (q[1] - p[1]) * s], [p[0] + (q[0] - p[0]) * e, y, p[1] + (q[1] - p[1]) * e], 0.09, 4); } for (let t = 4; t < L - 2; t += 7) { const x = p[0] + (q[0] - p[0]) * t / L, z = p[1] + (q[1] - p[1]) * t / L, [cx, cz] = mid(R), k = 0.94; put(white, cyl(cx + (x - cx) * k, cz + (z - cz) * k, 0, y0, 0.5, 0.5, 12)); } });
    const F = faces(ring, 20).sort((a, b) => b.l - a.l)[0]; if (F) { for (let k = 0; k < 4; k++) { put(white, box(F.f, 6 + k * 1.8, 0.2, 14 + k * 3.6, 12 - k * 1.6, 0.5, 1.8)); put(gDark, box(F.f, 6 + k * 1.8, 0.15, 14.5 + k * 3.6, 11 - k * 1.6, 3, 0.4)); put(hedge, box(F.f, 6 + k * 1.8, 0.9, 14.5 + k * 3.6, 10 - k * 1.6, 0.6, 0.4)); } text(tR, 'L', F.f, -5, 2, 5, 2.2, fid, 0.4); text(tD, 'KPP', F.f, -1, 2, 5, 2.2, fid, 0.4); put(white, box(F.f, -3, 1.5, 4.4, 14, 0.5, 4)); }
  });

  /* MMC hospital */
  yield;
  addDet('w121129268', ({ fid, ring }) => {
    const put = (m, g) => LMK.put(m, g, fid), H = 22; put(gDark, ext([safeInset(ring, 0.6)], -0.15, H - 1)); put(offW, ext([ring], 4, 5.2)); for (let y = 7.4; y < H - 4; y += 3.8) { put(offW, ext([safeInset(ring, 0.1)], y, y + 1.5)); put(sky, ext([safeInset(ring, 0.05)], y + 0.2, y + 0.55)); }
    for (const { f, l } of faces(ring, 4)) for (const u of bay(l, 3.2)) put(offW, box(f, u, -0.25, 0, 1.5, H - 3, 0.7)); put(navy, ext([offR(ring, 0.15)], H - 3.4, H)); roof(put, ring, H, fid, navy);
    const F = facing(ring, -0.8, 0.8, 8); if (F) { text(tW, 'RUMAH SAKIT MMC', F.f, 0, 0.3, H - 2.6, 1.5, fid, 0.2); put(offW, box(F.f, 0, 4, 4.4, 16, 0.6, 8)); for (const u of [-7, 7]) put(navy, box(F.f, u, 7, 0, 0.8, 4.4, 0.8)); text(tR, 'IGD', F.f, 0, 8.2, 4.5, 0.9, fid, 0.15); }
  });

  /* Usmar Ismail film centre */
  yield;
  addDet('w169319926', ({ fid, ring, o }) => {
    const put = (m, g) => LMK.put(m, g, fid), H = 13; put(gDark, ext([safeInset(ring, 0.7)], -0.15, H)); for (const y of [0, 4.2, 8, 11.6]) put(y ? offW : stoneLM, ext([ring], y - 0.15, y + 1.4)); for (const { f: g, l } of faces(ring, 5)) for (const u of bay(l, 5)) put(offW, box(g, u, -0.2, 0, 0.8, H, 0.6));
    roof(put, ring, H, fid, offW, false); const G = frame(...o.P((o.u0 + o.u1) / 2, (o.v0 + o.v1) / 2), o.a), L = o.L - 8, W = Math.min(o.W - 10, 26); for (let i = 0; i < 12; i++) { const t = Math.PI * (i + 0.5) / 12, w = W / 2; const g = new THREE.BoxGeometry(L, 0.3, Math.PI * w / 12 + 0.15).rotateX(Math.PI / 2 - t).translate(0, Math.sin(t) * 6.5, Math.cos(t) * w).rotateY(G.ry); put(grey, g.translate(...(([x, z]) => [x, H, z])(G.P(0, 0)))); }
    const F = facing(ring, -1, 0); if (F) { for (const u of [-9, 9]) put(red, box(F.f, u, 3, 0, 2.2, 9, 7)); put(red, box(F.f, 0, 3, 8, 20, 2.4, 7.4)); put(white, box(F.f, 0, 6, 5, 15, 0.6, 5)); text(tW, 'USMAR ISMAIL HALL', F.f, 0, 6.8, 8.6, 1, fid, 0.15); }
  });

  /* Al-Bakrie mosque */
  yield;
  addDet('w157357280', ({ fid, ring }) => {
    const put = (m, g) => LMK.put(m, g, fid), H = 11, C = frame(1122, 3958, 0.53); put(offW, ext([ring], -0.15, H - 5)); put(white, ext([safeInset(ring, 2.5)], H - 5, H)); roof(put, ring, H - 5, fid, white, false); put(white, hollowParapet(safeInset(ring, 2.5), H - 0.1, H + 1, 0, 0.4));
    const domeAt = (x, z, y, r) => { put(white, cyl(x, z, y, r * 0.5, r * 1.06, r * 1.06, 24)); put(dome, new THREE.SphereGeometry(r, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.92, 1).translate(x, y + r * 0.5, z)); put(spireM, cyl(x, z, y + r * 1.4, r * 0.35, 0.12, 0.04, 6)); };
    for (const { f, l } of faces(ring, 6)) { for (const u of bay(l, 4.2)) put(white, box(f, u, 0.05, 0, 0.7, H - 4, 0.6)); for (const u of bay(l, 4.2).slice(0, -1)) { put(gDark, box(f, u + 2.1, 0.05, 1, 1.5, 3.4, 0.12)); put(gDark, new THREE.ConeGeometry(1.06, 1.2, 4).rotateY(Math.PI / 4).scale(1, 1, 0.1).rotateY(f.ry).translate(...(([x, z]) => [x, 5, z])(f.P(u + 2.1, 0.05)))); }
      if (l > 12) { const v = [], h = 5, w = Math.min(9, l * 0.3), y = H - 5, at = (u, yy, d) => { const [x, z] = f.P(u, d); return [x, yy, z]; }; const tri = (a, b, c) => v.push(...a, ...b, ...c, ...a, ...c, ...b); tri(at(-w, y, 0.4), at(w, y, 0.4), at(0, y + h, 0.4)); quad(v, at(-w, y, 0.4), at(0, y + h, 0.4), at(0, y + h, -4), at(-w, y, -4)); quad(v, at(0, y + h, 0.4), at(w, y, 0.4), at(w, y, -4), at(0, y + h, -4)); quad(v, at(-w, y, -4), at(0, y + h, -4), at(0, y + h, 0.4), at(-w, y, 0.4)); quad(v, at(0, y + h, -4), at(w, y, -4), at(w, y, 0.4), at(0, y + h, 0.4)); put(white, soup(v)); } }
    domeAt(1122, 3958, H, 7.5); for (const [u, v] of [[-9, -10], [9, -10], [-9, 10], [9, 10]]) domeAt(...C.P(u, v), H - 1, 2.9); domeAt(1101, 3950, H - 2, 3.4);
    const [mx, mz] = [1094, 3962.5]; put(offW, cyl(mx, mz, 0, 5, 2.8, 2.8, 8)); put(white, cyl(mx, mz, 5, 24, 2, 1.8, 8)); for (const y of [14, 22, 28]) put(white, cyl(mx, mz, y, 0.8, 2.6, 2.6, 8)); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + 0.39; put(white, cyl(mx + Math.cos(a) * 1.7, mz + Math.sin(a) * 1.7, 29, 3.6, 0.22, 0.22, 6)); } put(white, cyl(mx, mz, 32.4, 0.6, 2.4, 2.4, 8)); domeAt(mx, mz, 32.8, 2);
  });

  /* Elite Club */
  yield;
  addDet('w125697203', ({ fid, ring }) => {
    const put = (m, g) => LMK.put(m, g, fid), H = 13; put(gDark, ext([safeInset(ring, 0.6)], -0.15, H - 1)); put(stoneLM, ext([offR(ring, 0.8)], -0.15, 0.9)); put(iron, ext([ring], H - 2.4, H)); put(offW, ext([safeInset(ring, 0.1)], 5.4, 6.4)); roof(put, ring, H, fid, iron);
    faces(ring, 9).forEach(({ f, l }, i) => { if (i % 2) for (const u of bay(l, 5)) put(offW, box(f, u + 1, 0, 0, 2.6, H - 2.4, 0.6)); else for (const u of bay(l, 3.6)) bar(put, silver, [...f.P(u, 4.4)].flatMap((q, n) => n ? [0, q] : [q]), [...f.P(u, 0.1)].flatMap((q, n) => n ? [H - 2, q] : [q]), 0.36, 8); });
    const F = facing(ring, 0, -1); if (F) { put(iron, box(F.f, 0, 1.6, H - 2.8, 12, 2.6, 3)); text(tW, 'ELITECLUB', F.f, 0, 3.2, H - 2.1, 1.1, fid, 0.15); }
  });

  /* Yellowstone Data Center */
  yield;
  addDet('w485764312', ({ fid, ring }) => {
    const put = (m, g) => LMK.put(m, g, fid), H = 38.5; put(metal, ext([ring], -0.15, H)); put(slate, ext([offR(ring, 0.2)], -0.15, 5)); for (const y of [13, 21, 29]) put(slate, ext([offR(ring, 0.12)], y, y + 0.7)); for (const { f, l } of faces(ring, 6)) for (const u of bay(l, 4)) { put(silver, box(f, u, 0.1, 5, 0.25, H - 5, 0.3)); for (const y of [6, 14.5, 22.5, 30.5]) put(gDark, box(f, u + 2, 0.05, y + 1.5, 2.2, 3, 0.2)); } roof(put, ring, H, fid, metal);
  });

  /* The H Tower */
  yield;
  addDet('w176732847', ({ fid, ring }) => {
    const put = (m, g) => LMK.put(m, g, fid), T = partRing(PARTS.hTower) || safeInset(ring, 2), H = 112; put(gDark, ext([safeInset(ring, 0.6)], -0.15, 20)); for (let y = 5; y < 21; y += 5) put(white, ext([ring], y, y + 1)); roof(put, ring, 21, fid, white, false); put(gBlue, ext([safeInset(T, 0.5)], 20, H));
    for (const { f, l } of faces(T, 3)) { for (const s of [-1, 1]) put(white, box(f, s * (l / 2 - 0.5), -0.1, 20, 1, H - 18, 0.7)); for (const u of bay(l, 3)) put(silver, box(f, u, -0.2, 21, 0.18, H - 22, 0.4)); } for (let y = 24; y < H; y += 3.9) put(silver, ext([safeInset(T, 0.35)], y, y + 0.5)); put(white, ext([T], H - 1, H + 1)); roof(put, T, H + 1, fid, white); const F = facing(T, -0.4, 1, 8); if (F) text(tW, 'THE H TOWER', F.f, 0, 0.4, H - 6, 2.2, fid, 0.25);
  });

  yield;
  addDet('w486534447', b => { civicBlock(b, { H: 18, floors: 5, roof: 'flat' }); const F = facing(b.ring, 0.2, -1); if (F) text(tR, 'UNIVERSITAS BAKRIE', F.f, 0, 0.3, 14.4, 1.2, b.fid, 0.15); });
  yield;
  addDet('w484492790', b => { civicBlock(b, { H: 35, floors: 9, roof: 'flat' }); const F = facing(b.ring, 0, -1); if (F) text(tD, 'GEDUNG NYI AGENG SERANG', F.f, 0, 0.4, 31.5, 1.5, b.fid, 0.15); });
  yield;
  addDet('w484502578', b => { civicBlock(b, { H: 42, floors: 10, roof: 'flat' }); const F = facing(b.ring, 0, 1); if (F) text(tR, 'MAL PELAYANAN PUBLIK', F.f, 0, 0.4, 37, 1.3, b.fid, 0.15); });
}
