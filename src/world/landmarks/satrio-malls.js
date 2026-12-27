import * as THREE from 'three';
import { landmarkBox as box } from './landmark-box.js';
import { runRegionalSlices } from './regional-slices.js';
import { civicKit } from './civic-kit.js';
import { createJakartaUrbanProps } from './jakarta-urban-props.js';
import { mkOfficialLogoMat, mountLogoOnFrame } from './official-logos.js';
import { flowerKit } from './street-lots.js';
import { mk3DChannelMat } from './text-3d.js';
import { PARTS, SATRIO_MALLS_CURATION, planSatrioRegion } from './satrio-malls-plan.js';

export { SATRIO_MALLS_CURATION };
const hash = (a, b) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };

export function initSatrioMalls(ctx) {
  return runRegionalSlices(ctx, emitSatrio(ctx));
}

function* emitSatrio(ctx) {
  const { LMK, LMSKIP, REC, archGlassPBR, cyl, edges, ext, lampLM, orient, patch, pts2, rep, spireM, stoneLM, w1PO } = ctx;
  function* addDet(id, emit) {
    let steps;
    ctx.addDet(id, building => { steps = emit(building); });
    if (steps) yield* steps;
    yield;
  }
  const { frame, hollowParapet, offR, safeInset } = ctx.LK;
  const K = civicKit(ctx), { hedge, iron, outFrame, outward, solid, text, turf, white } = K, props = createJakartaUrbanProps(ctx), { bed, pot } = flowerKit(ctx);
  const glassM = (color, key, floorH, bayW, night = 1.2) => archGlassPBR(new THREE.MeshStandardMaterial({ color, roughness: 0.06, metalness: 0.2, ...w1PO }), key, { floorH, bayW, envBoost: 1.8, nightLit: night });
  const gBlue = glassM(0x3f5f7c, 'smBlue', 4.4, 2.2), gDark = glassM(0x1c252c, 'smDark', 4.6, 3, 1.8), gGreen = glassM(0x1f5a4c, 'smGreen', 2.6, 2), gBel = glassM(0x1b3f86, 'smBel', 3.4, 2.2), gPale = glassM(0x6f8fa0, 'smPale', 3.4, 2.4), gSky = glassM(0x5f9c9c, 'smSky', 3, 2.4);
  const cream = solid(0xd8cbb2, 'smCream', 0.52), terra = solid(0xa8714a, 'smTerra', 0.62), slot = solid(0x2b211c, 'smSlot', 0.8), stone = solid(0x8a7a63, 'smStone', 0.75), silver = solid(0xb9c2c9, 'smSilver', 0.34, 0.5), brown = solid(0x8a4d30, 'smBrown', 0.58), soffit = solid(0x5c3826, 'smSoffit', 0.7);
  const deck = solid(0x5f6663, 'smDeck', 0.9), ivory = solid(0xe2d9c6, 'smIvory', 0.55), blueMet = solid(0x2c4f9a, 'smBlueMet', 0.36, 0.4), timber = solid(0x8a5c36, 'smTimber', 0.7);
  const tRed = mk3DChannelMat(patch, rep, 'smRedT', 0xd42632, 'vec3(1.5, 0.22, 0.24)'), tSilver = mk3DChannelMat(patch, rep, 'smSilT', 0xc3cad0, 'vec3(1.1, 1.15, 1.25)'), tWarm = mk3DChannelMat(patch, rep, 'smWarmT', 0xf6f0e2, 'vec3(1.35, 1.15, 0.8)');
  const logo = (id, bg) => mkOfficialLogoMat(ctx, id, { mode: 'fascia', bg, wPx: 512, hPx: 192 });
  const sign = (id, bg, fr, u, v, y, w, h, fid) => mountLogoOnFrame(ctx, fr, u, v, y, w, h, 0, logo(id, bg), { mat: iron, depth: 0.2, fid, label: id });
  const partRing = id => { const p = REC.p.find(q => q.id === id); return p ? orient(p.r.map(pts2))[0] : null; };
  for (const id of Object.values(PARTS)) LMSKIP.add(id);

  const inR = (W, x, z) => { let c = false; for (let i = 0, j = W.length - 1; i < W.length; j = i++) if ((W[i][1] > z) !== (W[j][1] > z) && x < (W[j][0] - W[i][0]) * (z - W[i][1]) / (W[j][1] - W[i][1]) + W[i][0]) c = !c; return c; };
  const faces = (ring, min = 4) => edges(ring, min).map(e => ({ f: outward(e, ring), l: e.l }));
  const facing = (ring, dx, dz, min = 8) => faces(ring, min).sort((p, q) => (q.f.v[0] * dx + q.f.v[1] * dz) * Math.min(q.l, 24) - (p.f.v[0] * dx + p.f.v[1] * dz) * Math.min(p.l, 24))[0];
  const bay = (l, w) => { const n = Math.max(1, Math.round(l / w)); return [...Array(n + 1)].map((_, i) => -l / 2 + i * l / n); };
  const rod = (put, m, fr, a, b, r) => {
    const [x0, z0] = fr.P(a[0], a[1]), [x1, z1] = fr.P(b[0], b[1]), A = new THREE.Vector3(x0, a[2], z0), B = new THREE.Vector3(x1, b[2], z1), d = B.clone().sub(A);
    put(m, new THREE.CylinderGeometry(r, r, d.length(), 6).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())).translate((x0 + x1) / 2, (a[2] + b[2]) / 2, (z0 + z1) / 2));
  };
  const canopy = (put, fr, u, w, y, d, { rods = true, m = gSky, edge = silver, posts = false } = {}) => {
    put(m, box(fr, u, d / 2, y, w, 0.12, d)); put(edge, box(fr, u, d, y - 0.15, w + 0.3, 0.45, 0.22));
    for (const x of bay(w, 4.4)) { put(edge, box(fr, u + x, d / 2, y - 0.22, 0.14, 0.22, d)); if (rods) rod(put, edge, fr, [u + x, 0.1, y + 4.6], [u + x, d * 0.85, y + 0.1], 0.07); if (posts) put(stone, cyl(...fr.P(u + x, d - 0.8), -0.15, y, 0.42, 0.42, 12)); }
    put(lampLM, box(fr, u, d / 2, y - 0.26, w * 0.9, 0.05, 0.14));
  };
  const greenRun = (put, fr, l, v, y, h = 0.7) => { for (let u = -l / 2 + 0.8; u < l / 2 - 0.5; u += 1.5) { const q = hash(u + y, l); put(hedge, new THREE.IcosahedronGeometry(0.5, 0).scale(1.5, h * (0.8 + q * 0.7), 0.9).rotateY(q * 3).translate(...(([x, z]) => [x, y + h * 0.4, z])(fr.P(u, v)))); } };
  function* roofSet(ring, y, fid, spots, blocked = []) {
    const safe = safeInset(ring, 3), fits = (x, z, w, d) => [[-w, -d], [w, -d], [w, d], [-w, d], [0, 0]].every(([a, b]) => inR(safe, x + a / 2, z + b / 2) && !blocked.some(W => W && inR(W, x + a / 2, z + b / 2)));
    const used = [], clear = (x, z, w, d) => used.every(([ux, uz, uw, ud]) => Math.abs(ux - x) > (uw + w) / 2 + 2 || Math.abs(uz - z) > (ud + d) / 2 + 2);
    const place = (kind, x, z, w, d, a = 0) => {
      const s = Math.abs(Math.sin(a)), c = Math.abs(Math.cos(a)), bw = w * c + d * s + 1, bd = w * s + d * c + 1; if (!fits(x, z, bw, bd) || !clear(x, z, bw, bd)) return; used.push([x, z, bw, bd]);
      if (kind === 'mep') props.putRoofMepYard(x, z, a, y, w, d, { fid }); else if (kind === 'garden') props.putRoofSkyGarden(x, z, a, y, w, d, { fid }); else if (kind === 'solar') props.putRoofSolarArray(x, z, a, y, w, d, { fid });
      else if (kind === 'bed') { LMK.put(stoneLM, box(frame(x, z, a), 0, 0, y, w, 0.45, d), fid); LMK.put(turf, box(frame(x, z, a), 0, 0, y + 0.4, w - 0.4, 0.14, d - 0.4), fid); bed(frame(x, z, a), 0, 0, y + 0.5, w - 1, 0.8, Math.abs(Math.round(x)), false); for (const u of [-1, 1]) LMK.put(hedge, cyl(...frame(x, z, a).P(u * (w / 2 - 1), d / 4), y + 0.5, 1.6, 0.7, 0.25, 8), fid); }
      else props.putRoofSkylightAtrium(x, z, a, y, w, d, { fid });
    };
    for (const q of spots) { place(...q); yield; }
    /* Fill what is left: plant yards, solar rows and planted beds, aligned to the longest wall */
    const L = faces(ring, 5).sort((p, q) => q.l - p.l)[0], base = L ? Math.atan2(L.f.u[1], L.f.u[0]) : 0, xs = ring.map(p => p[0]), zs = ring.map(p => p[1]), G = frame((Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...zs) + Math.max(...zs)) / 2, base), kinds = ['solar', 'bed', 'mep', 'bed', 'solar', 'garden'];
    for (let i = -8; i <= 8; i++) for (let j = -9; j <= 9; j++) {
      const [x, z] = G.P(i * 15, j * 11), k = kinds[(((i * 2 + j) % 6) + 6) % 6];
      if (k === 'bed') place(k, x, z, 9, 3, base); else place(k, x, z, 12, 8, base);
      yield;
    }
    for (const { f, l } of faces(ring, 5)) {
      greenRun((m, g) => LMK.put(m, g, fid), f, l - 1, -1.5, y + 0.1, 0.6);
      yield;
    }
  }
  /* Shop glass behind a colonnade, with lit signs between the columns */
  const arcade = (put, ring, y1, depth, col, step = 7) => {
    put(gDark, ext([safeInset(ring, depth)], 0.1, y1)); put(stoneLM, ext([ring], -0.15, 0.22)); put(soffit, ext([safeInset(ring, 0.3)], y1 - 0.5, y1));
    for (const { f, l } of faces(ring, 5)) for (const u of bay(l, step)) put(col, cyl(...f.P(u, -0.75), 0.2, y1 - 0.3, 0.5, 0.5, 12));
  };

  /* Lotte Mall and Ciputra World 1 */
  yield* addDet('w512873522', function* ({ fid, ring }) {
    const put = (m, g) => LMK.put(m, g, fid), H = 26, top = safeInset(ring, 7), raffles = ['w659613480', 'w512873524', 'w512873523'].map(i => { const b = REC.b.find(q => q.id === i); return b && pts2(b.r[0]); });
    arcade(put, ring, 6.2, 2.2, silver);
    put(gBlue, ext([safeInset(ring, 0.6)], 6, H - 3.6)); put(cream, ext([ring], H - 4.4, H)); put(deck, ext([safeInset(ring, 0.5)], H, H + 0.08)); put(cream, hollowParapet(ring, H - 0.1, H + 1.1, 0, 0.5));
    put(silver, ext([safeInset(ring, 0.1)], 5.9, 6.6)); for (let y = 8.4; y < H - 5; y += 1.8) put(silver, ext([safeInset(ring, 0.46)], y, y + 0.09));
    for (const { f, l } of faces(ring, 4)) {
      yield;
      for (const u of bay(l, 2.6)) put(silver, box(f, u, -0.48, 6.4, 0.1, H - 10.6, 0.2));
      const west = f.v[0] < -0.9, north = f.v[1] < -0.55;
      if (west && l > 12) {
        /* Cream stone with one large window, then planted parking decks stepping back */
        const w = l > 30 ? 20 : 0, side = (l - w) / 2;
        for (const s of w ? [-1, 1] : [0]) { const c = s * (w / 2 + side / 2), pw = w ? side : l; put(cream, box(f, c, -0.3, 6.6, pw, H - 10.8, 0.75)); for (let y = 8; y < H - 5; y += 1.3) put(stone, box(f, c, 0.08, y, pw, 0.05, 0.04)); }
        for (let k = 0; k < 3; k++) { put(cream, box(f, 0, -1.6 - k * 1.9, H + 0.8 + k * 3, l - 1, 1.5, 0.5)); put(iron, box(f, 0, -2.8 - k * 1.9, H + 0.1 + k * 3, l - 1.4, 2.6, 0.3)); greenRun(put, f, l - 2, -1.4 - k * 1.9, H + 2 + k * 3, 1); }
        for (let u = -l / 2 + 2; u < l / 2; u += 3) put(hedge, box(f, u, 2.1, 0.1, 2.6, 1.5, 0.8));
        if (w) canopy(put, f, 0, 24, 6.4, 5.5);
      }
      if (north && l > 7) { canopy(put, f, 0, l - 0.6, 5.9, 3.4); for (let u = -l / 2 + 1.4; u < l / 2 - 1; u += 3.4) put(hedge, box(f, u, 2.6, 0.1, 1.9, 0.7, 0.7)); }
    }
    const N = outFrame(-460.5, 4422, 0.13, -0.99), P = facing(ring, -1, 0.05, 30), S = facing(ring, 0, 1, 30);
    put(cream, box(N, 0, 0.1, H - 4.4, 21, 4.5, 0.9)); text(tRed, 'LOTTE MALL', N, 1.6, 0.62, H - 3.4, 1.9, fid, 0.3); sign('lotte', '#f4efe4', N, -9, 0.62, H - 2.3, 2.6, 2.6, fid); put(lampLM, ext([offR(ring, 0.04)], H - 4.5, H - 4.38));
    text(tRed, 'LOTTE MALL', P.f, 0, 0.12, H - 3.2, 1.9, fid, 0.3); text(tRed, 'LOTTE MALL', S.f, 0, 0.12, H - 3.2, 1.9, fid, 0.3);
    sign('uniqlo', '#d7141a', S.f, -14, 0.2, 10, 6, 4, fid); sign('starbucks', '#16382c', P.f, -15, 0.2, 4.4, 5, 1.6, fid); sign('xxi', '#14171a', S.f, 13, 0.2, 10, 7, 3, fid);
    canopy(put, S.f, 0, 26, 5.9, 4.6);

    put(gBlue, ext([safeInset(top, 0.4)], H, 33)); put(cream, ext([top], 32.4, 34)); put(deck, ext([safeInset(top, 0.4)], 34, 34.08)); put(cream, hollowParapet(top, 33.9, 35, 0, 0.45));
    for (const { f, l } of faces(top, 4)) { for (const u of bay(l, 2.6)) put(silver, box(f, u, -0.3, H, 0.14, 6.6, 0.24)); greenRun(put, f, l, 2.6, H + 0.1, 0.8); }
    const T = outFrame(-459, 4431, 0.13, -0.99); for (const u of bay(22, 4.4)) put(silver, box(T, u, -0.3, 33.5, 0.2, 2, 0.2)); put(silver, box(T, 0, -0.1, 35.1, 25, 0.35, 0.4)); text(tSilver, 'CIPUTRA WORLD 1', T, 0, 0.15, 35.4, 2, fid, 0.35);
    /* Artpreneur hall: dark ellipse with a pale rim in a roof garden; satellite shows the shape, not its height */
    const [ex, ez, rx, rz] = [-482, 4500, 32, 24], oval = (k, n = 44) => orient([[...Array(n)].map((_, i) => [ex + Math.cos(i / n * Math.PI * 2) * rx * k, ez + Math.sin(i / n * Math.PI * 2) * rz * k])])[0];
    if (oval(1.2).every(([x, z]) => inR(top, x, z))) {
      put(turf, ext([oval(1.18)], 34, 34.3)); put(gBlue, ext([oval(0.96)], 34, 39)); put(cream, ext([oval(1)], 38.6, 40)); put(iron, ext([oval(0.94)], 40, 40.3)); put(iron, ext([oval(0.72)], 40.3, 41.2)); put(iron, ext([oval(0.45)], 41.2, 41.8));
      oval(1.1, 40).forEach(([x, z], i) => i % 5 === 4 ? pot(x, z, 34.3, i) : put(hedge, new THREE.IcosahedronGeometry(0.9, 0).scale(1.2, 0.7, 1.2).translate(x, 34.7, z)));
    }
    yield* roofSet(top, 34, fid, [['sky', -484, 4548, 22, 14, 0.62], ['sky', -484, 4560, 16, 10, 0], ['garden', -455, 4540, 16, 10, 0], ['mep', -462, 4452, 20, 10, 0.35], ['mep', -420, 4530, 16, 10, 0.72], ['garden', -520, 4480, 14, 10, 0], ['mep', -470, 4575, 18, 8, 0]], [...raffles, oval(1.2)]);
  });

  /* Feet of the DBS and Raffles towers: lobby glass, stone piers, canopies */
  for (const id of ['w512873524', 'w659613480', 'w660496974']) {
    yield;
    const b = REC.b.find(q => q.id === id); if (!b) continue; const ring = orient(b.r.map(pts2))[0], fid = ctx.BID?.get?.(id) ?? -1, put = (m, g) => LMK.put(m, g, fid);
    for (const { f, l } of faces(ring, 5)) {
      put(gDark, box(f, 0, 0.05, 0.3, l - 0.8, 5.8, 0.5)); put(gBlue, box(f, 0, 0.05, 7.4, l - 0.8, 11.4, 0.5)); put(silver, box(f, 0, 0.2, 6.1, l, 1.2, 0.8)); put(silver, box(f, 0, 0.2, 18.8, l, 1, 0.8));
      for (const u of bay(l, 3)) put(silver, box(f, u, 0.35, 0, 0.35, 19, 0.6)); for (const y of [10.2, 13, 15.9]) put(silver, box(f, 0, 0.32, y, l, 0.25, 0.4));
      for (let u = -l / 2 + 2; u < l / 2 - 1; u += 4.2) put(hedge, box(f, u, 1.5, 0.05, 2.6, 0.8, 0.8));
    }
    for (const [dx, dz] of [[0.35, -0.94], [-1, 0]]) { const F = facing(ring, dx, dz, 8); canopy(put, F.f, 0, Math.min(16, F.l * 0.8), 5.4, 5, { posts: true }); }
  }

  /* Kuningan City */
  yield* addDet('w228763259', function* ({ fid, ring }) {
    const put = (m, g) => LMK.put(m, g, fid), H = 38, B = 16, inner = safeInset(ring, 0.7);
    arcade(put, ring, 6, 2, silver);
    put(gBlue, ext([inner], 5.8, B)); put(gGreen, ext([safeInset(ring, 0.5)], B, 20)); put(silver, ext([ring], 5.6, 6.3)); put(silver, ext([safeInset(ring, 0.2)], B - 0.3, B)); put(silver, ext([safeInset(ring, 0.3)], 18, 18.2));
    put(lampLM, ext([offR(ring, 0.05)], 19.9, 20.02)); put(terra, ext([ring], 20, H)); put(deck, ext([safeInset(ring, 0.5)], H, H + 0.08)); put(terra, hollowParapet(ring, H - 0.1, H + 1.2, 0, 0.5));
    for (let y = 22; y < H; y += 2) put(slot, ext([offR(ring, 0.02)], y, y + 0.07));
    for (const { f, l } of faces(ring, 5)) {
      yield;
      for (const u of bay(l, 2.8)) put(silver, box(f, u, -0.55, 6.2, 0.1, B - 6.4, 0.22));
      for (let k = 0; k < 9; k++) for (let i = 0; i < l / 8; i++) {
        const q = hash(f.P(0, 0)[0] + i * 3.1, k * 7.7 + l), w = 1.6 + q * 3.2, u = -l / 2 + 1 + (i + q) * 8; if (u + w > l / 2 - 0.6 || q < 0.3) continue;
        put(slot, box(f, u + w / 2, 0.02, 20.6 + k * 2 + (q > 0.6 ? 0.5 : 0), w, 0.5, 0.14));
      }
      const south = f.v[1] > 0.55;
      if (south && l > 8) {
        canopy(put, f, 0, l - 0.4, 5.4, 3, { rods: false, m: iron, edge: iron });
        for (const u of bay(l - 2, 5.4)) for (const s of [-1, 1]) rod(put, white, f, [u + s * 2.2, 2.4, 5.6], [u, -0.2, 10.4], 0.11);
        for (const u of bay(l - 2, 5.4)) { const [x, z] = f.P(u, 0); put(white, cyl(x, z, 10.2, 5.6, 0.12, 0.12, 6)); }
        for (let u = -l / 2 + 2; u < l / 2 - 1; u += 4.6) { put(hedge, box(f, u, 3.4, 0.05, 2.4, 0.7, 0.8)); if (Math.round(u) % 2) put(turf, new THREE.TorusGeometry(0.5, 0.16, 6, 14).rotateY(f.ry).translate(...(([x, z]) => [x, 3.4, z])(f.P(u, -1.7)))); }
      }
    }
    const S = facing(ring, 0, 1, 13), E = facing(ring, 0.9, 0.3, 9), N = facing(ring, 0.25, -0.97, 60);
    for (const [F, w] of [[S, 12], [N, 26], [E, 9]]) {
      const ww = Math.min(w, F.l * 0.85); put(slot, box(F.f, 0, 0.12, 27, ww, ww * 0.3, 0.3)); sign('kuningan-city', '#261812', F.f, 0, 0.36, 27 + ww * 0.15, ww * 0.9, ww * 0.26, fid);
    }
    text(tWarm, 'KUNINGAN CITY', S.f, 0, 0.12, 21.4, Math.min(1.2, S.l * 0.07), fid, 0.25);
    const blocked = ['w660496973', 'w660496974'].map(i => { const b = REC.b.find(q => q.id === i); return b && pts2(b.r[0]); }).concat([partRing(PARTS.denpasar)]);
    yield* roofSet(ring, H, fid, [['mep', 200, 4516, 22, 11, 0.26], ['mep', 278, 4560, 14, 8, 0.4], ['sky', 190, 4538, 24, 12, 0.1], ['garden', 320, 4545, 12, 9, -0.6], ['garden', 345, 4505, 12, 9, 0], ['mep', 210, 4556, 16, 9, 0.15], ['garden', 240, 4562, 16, 9, 0], ['mep', 130, 4490, 18, 9, 0.26]], blocked);

    /* Second Denpasar residence, matching its twin */
    const R = partRing(PARTS.denpasar); if (!R) return;
    put(white, ext([R], H - 0.5, H + 5)); put(gPale, ext([safeInset(R, 1)], H + 4, 213));
    for (let y = H + 6; y < 212; y += 3.6) put(white, ext([R], y, y + 1));
    for (const { f, l } of faces(R, 6)) for (const u of bay(l, 7)) put(white, box(f, u, -0.5, H, 1.1, 175, 1));
    put(white, ext([R], 212, 214)); put(white, hollowParapet(safeInset(R, 2), 213, 219, 0, 0.5)); put(deck, ext([safeInset(R, 2.4)], 213.8, 215));
  });

  /* Bellagio Boutique Mall and residence */
  yield* addDet('w788345755', function* ({ fid, ring }) {
    const put = (m, g) => LMK.put(m, g, fid), H = 19, R = partRing(PARTS.bellagio);
    arcade(put, ring, 5.6, 2, stone, 6);
    put(gBel, ext([safeInset(ring, 0.5)], 5.4, H - 0.6)); for (const y of [5.4, 9.8, 14.2, H - 0.8]) put(blueMet, ext([ring], y, y + (y > 18 ? 0.8 : 0.6)));
    put(deck, ext([safeInset(ring, 0.5)], H, H + 0.08)); put(blueMet, hollowParapet(ring, H - 0.1, H + 1.1, 0, 0.45));
    for (const { f, l } of faces(ring, 5)) { for (const u of bay(l, 3.2)) put(blueMet, box(f, u, -0.4, 5.6, 0.14, H - 6, 0.24)); for (let u = -l / 2 + 1.4; u < l / 2 - 1; u += 3.2) put(hedge, box(f, u, 1.1, 0.1, 1.8, 0.6, 0.6)); greenRun(put, f, l - 2, -1.6, H + 0.2, 0.6); }
    /* Portal on the drop-off court */
    const P = outFrame(-338, 4849, 0.85, 0.53);
    put(gBel, box(P, 0, 0.4, 6.2, 17, 18, 4)); for (const u of bay(17, 4.25)) put(blueMet, box(P, u, 2.45, 6, 0.4, 18.4, 0.3)); for (let y = 6; y < 25; y += 4.6) put(blueMet, box(P, 0, 2.45, y, 17.5, 0.5, 0.34));
    put(blueMet, box(P, 0, 0.4, 24, 18, 0.7, 4.8)); canopy(put, P, 0, 22, 6, 6.5, { rods: false, posts: true, m: gSky, edge: blueMet });
    text(tSilver, 'BELLAGIO', P, 0, 2.66, 11.6, 1.5, fid, 0.3); text(tSilver, 'Mall', P, 4, 2.66, 10.2, 0.8, fid, 0.25);
    yield* roofSet(ring, H, fid, [['garden', -300, 4806, 16, 10, 0], ['mep', -395, 4845, 12, 8, 0], ['garden', -340, 4890, 12, 8, 0], ['mep', -360, 4783, 12, 7, -0.5]], [R]);
    if (!R) return;
    /* Cream residence: blue window bays and stacked balconies */
    const top = 124; put(gPale, ext([safeInset(R, 1.1)], H, top)); put(ivory, ext([R], H, H + 2));
    for (let y = H + 3.3; y < top; y += 3.3) put(ivory, ext([safeInset(R, 0.35)], y - 0.5, y + 0.35));
    for (const { f, l } of faces(R, 5)) {
      yield;
      const b = bay(l, 5.4);
      b.forEach((u, i) => {
        put(ivory, box(f, u, -0.5, H, i % 2 ? 0.8 : 1.6, top - H, 1));
        if (i === b.length - 1) return; const c = (u + b[i + 1]) / 2, w = b[i + 1] - u;
        if (i % 2) put(gBel, box(f, c, -0.1, H + 2, w * 0.5, top - H - 4, 0.9));
        else for (let y = H + 3.5; y < top - 3; y += 3.3) { put(ivory, box(f, c, 0.35, y, w * 0.62, 0.16, 1.5)); put(iron, box(f, c, 1.05, y + 0.16, w * 0.62, 0.85, 0.06)); }
      });
    }
    put(ivory, ext([R], top - 0.5, top + 1.4)); put(deck, ext([safeInset(R, 0.6)], top + 1.4, top + 1.5)); put(ivory, hollowParapet(R, top + 1.3, top + 3, 0, 0.5)); for (const m of [3, 5]) put(ivory, hollowParapet(safeInset(R, m), top + 1, top + 3 + m, 0, 0.6));
  });

  /* Epiwalk: ribbed planted terraces around two rounded blocks */
  const terraces = (ring, fid, floors, y0, top, depth) => {
    const put = (m, g) => LMK.put(m, g, fid);
    put(stoneLM, ext([offR(ring, 0.6)], -0.15, 0.3)); put(gDark, ext([safeInset(ring, depth)], 0.2, y0 + floors * 4.8));
    for (let k = 0; k <= floors; k++) {
      const y = y0 + k * 4.8; put(soffit, ext([safeInset(ring, 0.25)], y - 0.5, y - 0.1));
      for (let r = 0; r < 5; r++) put(brown, ext([r % 2 ? safeInset(ring, 0.22) : ring], y - 0.5 + r * 0.26, y - 0.5 + (r + 1) * 0.26));
      put(deck, ext([safeInset(ring, 0.3)], y + 0.7, y + 0.78));
      for (const { f, l } of faces(ring, 2)) greenRun(put, f, l, -0.9, y + 0.8, 0.55);
    }
    for (const { f, l } of faces(ring, 3)) for (const u of bay(l, 9).slice(0, -1)) { const [x, z] = f.P(u, -1.7); put(soffit, cyl(x, z, 0.2, y0 + floors * 4.8, 0.42, 0.42, 10)); for (let k = 0; k <= floors; k++) put(hedge, cyl(x, z, y0 + k * 4.8 - 3.4, 2.4, 0.5, 0.75, 8)); }
    const base = y0 + floors * 4.8 + 0.7, up = safeInset(ring, 2.2);
    put(gPale, ext([safeInset(up, 0.5)], base, top - 1)); put(silver, ext([up], top - 1.6, top)); for (let y = base + 3.8; y < top - 2; y += 3.8) put(silver, ext([up], y, y + 0.7));
    for (const { f, l } of faces(up, 2)) for (const u of bay(l, 2.6)) put(silver, box(f, u, -0.3, base, 0.16, top - base - 0.6, 0.34));
    put(deck, ext([safeInset(up, 0.4)], top, top + 0.08)); put(silver, hollowParapet(up, top - 0.1, top + 1.3, 0, 0.45));
    return up;
  };
  yield* addDet('w485242115', function* ({ fid, ring }) {
    const put = (m, g) => LMK.put(m, g, fid), N = partRing(PARTS.epiNorth), S = partRing(PARTS.epiSouth);
    put(gDark, ext([safeInset(ring, 1.4)], 0.1, 10)); put(brown, ext([safeInset(ring, 0.9)], 9.4, 10.4)); put(deck, ext([safeInset(ring, 1.2)], 10.4, 10.46));
    for (const [R, cx, cz, a] of [[N, 846, 3772, 0.24], [S, 840, 3850, -0.5]]) {
      if (!R) continue; const up = terraces(R, fid, 3, 5.2, 30.4, 3.4);
      yield* roofSet(up, 30.4, fid, [['mep', cx, cz - 8, 16, 9, 0], ['sky', cx - 2, cz + 8, 14, 9, 0], ['garden', cx, cz + 16, 12, 7, 0]]);
      const E = facing(R, 0.95, 0.2, 5), W = facing(R, -1, 0, 5), F = outFrame(...E.f.P(0, 0.5), ...E.f.v);
      put(timber, box(F, 0, 0, 11.4, 11, 2.4, 0.4)); text(tWarm, 'EPIWALK', F, 0, 0.25, 11.8, 1.5, fid, 0.3); sign('solaria', '#ffffff', E.f, -E.l * 0.25, -0.4, 7.6, 4, 1.4, fid);
      put(timber, box(W.f, 0, 0.5, 11.4, 11, 2.4, 0.4)); text(tWarm, 'EPIWALK', W.f, 0, 0.75, 11.8, 1.5, fid, 0.3); sign('xxi', '#14171a', W.f, W.l * 0.28, 0.35, 16.8, 5, 2, fid);
      canopy(put, E.f, 0, Math.min(14, E.l), 4.4, 4.4, { rods: false, m: brown, edge: brown });
    }
  });
  /* Oval hall of The Convergence, pale brim over curved glass */
  {
    const R = partRing(PARTS.oval), fid = ctx.BID?.get?.('w485242117') ?? -1, put = (m, g) => LMK.put(m, g, fid);
    if (R) {
      put(gSky, ext([safeInset(R, 0.8)], 0, 37)); for (let y = 5; y < 36; y += 4.4) put(silver, ext([safeInset(R, 0.5)], y, y + 0.4)); put(ivory, ext([offR(R, 0.5)], 36.4, 38)); put(gGreen, ext([safeInset(R, 4)], 38, 39)); put(gGreen, ext([safeInset(R, 7)], 39, 40.2)); put(ivory, hollowParapet(safeInset(R, 2.4), 38, 38.9, 0, 0.5));
      for (const { f, l } of faces(R, 1)) for (const u of bay(l, 2.4)) put(silver, box(f, u, -0.7, 0.2, 0.14, 36.4, 0.3));
    }
  }

  /* Streets and parcels */
  const site = (m, g) => LMK.put(m, g, -1);
  const plan = yield* planSatrioRegion(ctx);
  for (const [x, z, a, i] of plan.hedges) {
    yield;
    const f = frame(x, z, a);
    site(stoneLM, box(f, 0, 0, -0.15, 4.8, 0.42, 1.3));
    for (let k = 0; k < 3; k++) site(hedge, box(f, (k - 1) * 1.5, 0, 0.25, 1.48, 0.72 + hash(x + k, z) * 0.16, 0.95));
    if (i % 8 === 4) site(spireM, cyl(...f.P(2.3, 0), 0.2, 0.9, 0.08, 0.08, 6));
  }
  for (const [x, z, a, i] of plan.beds) {
    yield;
    const f = frame(x, z, a);
    bed(f, 0, 0, 0.2, 4.2, 1.1, i);
    if (i % 3 === 0) props.putBenchAndBins(...f.P(0, 1.7), a, 0.2);
  }
  for (const [x, z, a, i] of plan.parterres) {
    yield;
    const f = frame(x, z, a); site(stoneLM, cyl(x, z, -0.15, 0.5, 2.6, 2.6, 20)); site(turf, cyl(x, z, 0.3, 0.14, 2.45, 2.45, 20));
    for (const v of [0, 1.2, -1.2]) bed(f, 0, v, 0.42, v ? 2.8 : 3.8, 0.7, i + 1 + Math.round(v), false); if (i % 3 === 0) site(hedge, cyl(x, z, 0.4, 1.5, 0.45, 0.12, 8));
  }
  (ctx.state.EXTRA_TREES ||= []).push(...plan.trees.map(([x, z, sp, sc]) => [x, z, sp, sc, 0.9, 2]));
  /* Mall entrance pylons, set on the nearest open verge */
  for (const [x, z, nx, nz, t, m, b] of [[-470, 4413, 0.3, -0.95, 'LOTTE', tRed, cream], [250, 4582, 0, 1, 'KUNINGAN CITY', tWarm, terra], [-322, 4848, 0.85, 0.53, 'BELLAGIO', tSilver, blueMet], [880, 3765, 0.97, 0.2, 'EPIWALK', tWarm, timber]]) {
    const f = outFrame(x, z, nx, nz); site(stoneLM, box(f, 0, 0, -0.15, 3.6, 0.5, 1.4)); site(b, box(f, 0, 0, 0.35, 3, 4.2, 0.6)); text(m, t, f, 0, 0.32, 3.1, Math.min(0.5, 2.5 / t.length), -1, 0.1); bed(f, 0, 1.2, 0.2, 3.6, 0.8, 3);
  }
}
