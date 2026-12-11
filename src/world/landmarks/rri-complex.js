import * as THREE from 'three';
import { put3DText, measure3DText } from './text-3d.js';
import { tubeBetween } from '../arch/tectonic-kernel.js';
import { rectsWithHoles } from './komdigi-site-plan.js';
import * as RP from './rri-site-plan.js';

/* Solid parabolic dish on a pedestal, tilted toward the geostationary arc (north from Jakarta) */
export function emitDish(LMK, M, x, z, y, r, fid, tilt = -0.34) {
  const depth = r * 0.42, pts = [];
  for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push(new THREE.Vector2(Math.max(0.01, r * t), depth * t * t)); }
  for (let i = 8; i >= 0; i--) { const t = i / 8; pts.push(new THREE.Vector2(Math.max(0.01, r * t), depth * t * t + 0.07)); }
  const yc = y + 1.3;
  const place = g => g.rotateX(tilt).translate(x, yc, z);
  LMK.put(M.matCivicAlu, new THREE.CylinderGeometry(0.2, 0.34, 1.4, 8).translate(x, y + 0.7, z), fid);
  LMK.put(M.matCivicWhite, place(new THREE.LatheGeometry(pts, 24)), fid);
  const focus = [0, r * 0.95, 0];
  for (let k = 0; k < 3; k++) {
    const a = k * Math.PI * 2 / 3;
    LMK.put(M.matCivicIron, place(tubeBetween([Math.cos(a) * r * 0.94, depth, Math.sin(a) * r * 0.94], focus, 0.035, 5)), fid);
  }
  LMK.put(M.matCivicIron, place(new THREE.CylinderGeometry(0.16, 0.11, 0.4, 8).translate(0, focus[1], 0)), fid);
}

/* Curved beige canopy on white tube arches over a gate drive running east-west at z */
export function emitGateCanopy(ctx, skin, steel, x0, x1, z, fid, half = 2.55, spring = 3.3, apex = 4.5) {
  const { LMK, cyl } = ctx, N = 10, at = t => [z - half * Math.cos(t), spring + (apex - spring) * Math.sin(t)];
  for (let k = 0; k < N; k++) {
    const [z0, y0] = at(Math.PI * k / N), [z1, y1] = at(Math.PI * (k + 1) / N);
    LMK.put(skin, new THREE.BoxGeometry(x1 - x0, 0.08, Math.hypot(z1 - z0, y1 - y0) + 0.06).rotateX(-Math.atan2(y1 - y0, z1 - z0)).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), fid);
    for (const x of [x0 + 0.2, x1 - 0.2]) LMK.put(steel, tubeBetween([x, y0 - 0.1, z0], [x, y1 - 0.1, z1], 0.055, 6), fid);
  }
  for (const x of [x0 + 0.2, x1 - 0.2]) for (const sd of [-1, 1]) LMK.put(steel, cyl(x, z + sd * half, 0.05, spring, 0.09, 0.07, 8), fid);
}

/* "rri" wordmark as solids: 1 unit = x-height, baseline at 0 */
function rriShapes() {
  const poly = p => { const s = new THREE.Shape(); p.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); return s; };
  const r1 = new THREE.Shape();
  r1.moveTo(0, 0); r1.lineTo(0.38, 0); r1.lineTo(0.38, 0.42); r1.quadraticCurveTo(0.42, 0.68, 0.80, 0.70); r1.lineTo(0.80, 1); r1.lineTo(0, 1); r1.closePath();
  const r2 = new THREE.Shape();
  r2.moveTo(0.87, 0); r2.lineTo(1.25, 0); r2.lineTo(1.25, 0.46); r2.absarc(1.36, 0.73, 0.27, -Math.PI * 0.62, Math.PI * 0.5, false); r2.lineTo(0.87, 1); r2.closePath();
  return [r1, r2, poly([[1.70, 0], [2.08, 0], [2.08, 0.84], [1.70, 0.84]]), poly([[1.70, 0.96], [2.08, 0.96], [2.08, 1.34], [1.70, 1.34]])];
}

/* Stylised nusantara crowd under a red-white ribbon: echoes the real mural's subject, not a copy of the artwork */
function drawMural(c, w, h) {
  c.fillStyle = '#b9bcc0'; c.fillRect(0, 0, w, h);
  let seed = 17;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (const [y0, a] of [[0.16, 0.05], [0.07, 0.04]]) {
    for (const [k, col] of [[0, '#c4272c'], [1, '#f2efe8']]) {
      c.fillStyle = col; c.beginPath();
      for (let i = 0; i <= 24; i++) { const x = w * i / 24, y = h * (y0 + k * 0.045 + a * Math.sin(i * 0.55)); i ? c.lineTo(x, y) : c.moveTo(x, y); }
      for (let i = 24; i >= 0; i--) c.lineTo(w * i / 24, h * (y0 + (k + 1) * 0.045 + a * Math.sin(i * 0.55)));
      c.fill();
    }
  }
  const skin = ['#8a5a3c', '#a8734f', '#6f4630', '#c08a62'], wear = ['#7c2f2b', '#d8a53a', '#2f5c86', '#3c6b45', '#e7dfcf', '#20252d', '#b5532f', '#5a3f73'];
  for (let row = 0; row < 6; row++) {
    const s = w * 0.105 * (1 + row * 0.05), n = 3 + Math.min(row, 3);
    for (let i = 0; i < n; i++) {
      const spread = 0.30 + row * 0.06, x = w * (0.5 + ((i + 0.5) / n - 0.5) * spread * 2.0) + (rnd() - 0.5) * s * 0.5, y = h * (0.36 + row * 0.098) + (rnd() - 0.5) * s * 0.4;
      c.fillStyle = wear[Math.floor(rnd() * wear.length)];
      c.beginPath(); c.moveTo(x - s * 0.62, y + s * 2.3); c.quadraticCurveTo(x - s * 0.66, y + s * 0.45, x, y + s * 0.42); c.quadraticCurveTo(x + s * 0.66, y + s * 0.45, x + s * 0.62, y + s * 2.3); c.fill();
      c.fillStyle = skin[Math.floor(rnd() * skin.length)];
      c.beginPath(); c.ellipse(x, y, s * 0.34, s * 0.42, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = wear[Math.floor(rnd() * wear.length)];
      c.beginPath();
      if (rnd() < 0.4) { c.moveTo(x - s * 0.5, y - s * 0.12); c.lineTo(x, y - s * 0.8); c.lineTo(x + s * 0.5, y - s * 0.12); }
      else c.ellipse(x, y - s * 0.2, s * 0.38, s * 0.26, 0, Math.PI, Math.PI * 2);
      c.fill();
    }
  }
  c.fillStyle = '#b3262b'; c.fillRect(0, h * 0.945, w, h * 0.055);
}

const drawVideo = (c, w, h) => {
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#3b4a86'); g.addColorStop(0.55, '#c98a86'); g.addColorStop(0.68, '#f0b27a'); g.addColorStop(0.7, '#2c3f63'); g.addColorStop(1, '#16233c');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.fillStyle = '#f3efe6'; c.beginPath(); c.moveTo(w * 0.56, h * 0.18); c.lineTo(w * 0.56, h * 0.66); c.lineTo(w * 0.36, h * 0.66); c.fill();
  c.beginPath(); c.moveTo(w * 0.59, h * 0.26); c.lineTo(w * 0.76, h * 0.66); c.lineTo(w * 0.59, h * 0.66); c.fill();
  c.fillStyle = '#2b2430'; c.beginPath(); c.moveTo(w * 0.32, h * 0.69); c.lineTo(w * 0.80, h * 0.69); c.lineTo(w * 0.70, h * 0.78); c.lineTo(w * 0.40, h * 0.78); c.fill();
};

export function buildRriWing(ctx, M, { fid, ring }) {
  const { LMK, archSolidPBR, box, cyl, ext, goldM, lbGlow, matAndesite, matTerra, stoneLM } = ctx;
  const { frame, hollowParapet, offR, safeInset } = ctx.LK;
  const { matCivicWhite: white, matCivicIron: iron, matCivicAlu: alu, matCivicSlate: slate, matDarkGlass: glass, matCivicBrick, matCivicGrass, matAsphDark, matCivicRed } = M;
  const solid = (color, key, roughness = 0.5) => archSolidPBR(new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.06 }), key, { scale: 0.34, wetK: 0.18 });
  const ivory = solid(0xd9cfb6, 'rriIvory'), blue = solid(0x2d72c4, 'rriBlue', 0.36), ink = solid(0x24305c, 'rriInk', 0.4);
  const deck = solid(0x84887f, 'rriDeck', 0.86), orange = solid(0xc0682f, 'rriOrange'), beige = solid(0xc9b48f, 'rriBeige', 0.62), maroon = solid(0x6d2a24, 'rriMaroon'), green = solid(0x2c5a42, 'rriGreen');
  const fe = frame(RP.ORIGIN[0], RP.ORIGIN[1], RP.YAW), Y = RP.Y, L = RP.FACE_L;
  const put = (m, g) => LMK.put(m, g, fid);

  /* 1) Mass: recessed ground floor, ribbon windows between ivory spandrels, attic slot under block eaves */
  put(matAndesite, ext([ring], -0.15, 0.44));
  put(glass, ext([safeInset(ring, 2.2) || safeInset(ring, 1.2)], 0.44, Y.gf));
  put(white, ext([ring], Y.gf, Y.win0));
  put(lbGlow, ext([safeInset(ring, 0.9)], Y.gf - 0.05, Y.gf));
  put(glass, ext([safeInset(ring, 0.62)], Y.win0, Y.beam));
  for (let k = 0; k < Y.floors; k++) {
    const y = Y.win0 + k * Y.floor + Y.winH, y1 = Y.win0 + (k + 1) * Y.floor;
    put(ivory, ext([safeInset(ring, 0.1)], y, y1));
    put(white, ext([ring], y + (y1 - y) * 0.48, y + (y1 - y) * 0.48 + 0.12));
  }
  put(white, ext([offR(ring, 0.15)], Y.beam, Y.slot));
  put(slate, ext([safeInset(ring, 1.1)], Y.slot, Y.eave));
  put(deck, ext([safeInset(ring, 0.2)], Y.eave - 0.1, Y.deck));
  put(white, hollowParapet(ring, Y.eave, Y.top - 0.3, 0, 0.55));
  for (let i = 0; i <= RP.BAYS_N; i++) {
    const end = i === 0 || i === RP.BAYS_N, u = i === 0 ? 0.8 : i === RP.BAYS_N ? L - 0.8 : i * RP.BAY_W;
    put(white, box(fe, u, 0.25, -0.1, end ? 1.6 : 0.95, Y.slot + 0.1, 1.5));
  }
  for (let u = 0.6; u < L; u += 1.06) put(white, box(fe, u, -0.35, Y.slot, 0.2, Y.eave - Y.slot, 1.2));
  for (let i = 0; i < RP.BAYS_N; i++) {
    const u = (i + 0.5) * RP.BAY_W;
    put(white, box(fe, u, -0.1, Y.eave, RP.BAY_W - 0.4, 0.85, 2.7));
    put(white, box(fe, u, -0.35, Y.eave + 0.85, RP.BAY_W - 0.4, Y.top - Y.eave - 0.85, 2.0));
  }

  /* 2) Blank gable walls; the south one carries the mural under a blue eave */
  const gable = (a, b) => {
    const fr = frame((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(b[1] - a[1], b[0] - a[0])), w = Math.hypot(b[0] - a[0], b[1] - a[1]);
    put(white, box(fr, 0, -0.35, 0.44, w + 0.1, Y.slot - 0.44, 1.1));
    return { fr, w };
  };
  gable([-558.5, -1201], [-577.5, -1201]);
  const south = gable([-578.5, -1142], [-560.5, -1141.5]);
  put(blue, box(south.fr, 0, -0.1, Y.slot + 0.2, south.w + 0.6, Y.top - Y.slot - 0.1, 2.2));
  ctx.putArchSign(ctx.mkCanvasPBR(512, 768, 'rriMural', drawMural, { roughness: 0.7, metalness: 0.02 }), 14.4, 20.8, south.fr, 0.9, 0.24, 12.6);

  /* 3) rri signboard, wordmark and three-line name */
  { const B = RP.SIGN, uM = (B.u0 + B.u1) / 2, unit = 2.7, h = B.y1 - B.y0;
    put(white, box(fe, uM, (B.v0 + B.v1) / 2, B.y0, B.u1 - B.u0, h, B.v1 - B.v0));
    const [nx, nz] = [RP.toWorld(0, 1)[0] - RP.toWorld(0, 0)[0], RP.toWorld(0, 1)[1] - RP.toWorld(0, 0)[1]];
    const basis = new THREE.Matrix4().makeBasis(new THREE.Vector3(nz, 0, -nx), new THREE.Vector3(0, 1, 0), new THREE.Vector3(nx, 0, nz));
    const uL = B.u0 + 3.6, [bx, bz] = RP.toWorld(uL, B.v1 - 0.06);
    for (const sh of rriShapes()) put(blue, new THREE.ExtrudeGeometry(sh, { depth: 0.38, bevelEnabled: false, curveSegments: 8 }).scale(unit, unit, 1).applyMatrix4(basis).translate(bx, B.y0 + 0.7, bz));
    const uT = uL + 2.08 * unit + 0.8;
    ['RADIO', 'REPUBLIK', 'INDONESIA'].forEach((t, i) => {
      const [tx, tz] = RP.toWorld(uT + measure3DText(t, 0.92, 0.16) / 2, B.v1);
      put3DText(LMK, ink, t, tx, B.y0 + 2.94 - i * 1.12, tz, nx, nz, 0.92, 0.14, fid, 0.16, 0.06);
    });
    /* 4) Entrance canopy with the blue fascia */
    const E = RP.ENTRANCE, uE = (E.u0 + E.u1) / 2, [ex, ez] = RP.toWorld(uE, 3.46);
    put(white, box(fe, uE, 1.6, 3.5, E.u1 - E.u0 + 4, 0.3, 3.6));
    put(blue, box(fe, uE, 3.38, 3.4, E.u1 - E.u0 + 4, 0.95, 0.16));
    put3DText(LMK, white, 'RADIO REPUBLIK INDONESIA', ex, 3.62, ez, nx, nz, 0.5, 0.06, fid, 0.1, 0.05);
    for (const u of [E.u0 - 1, E.u1 + 1]) put(alu, cyl(...RP.toWorld(u, 2.9), 0.3, 3.2, 0.16, 0.16, 10));
    /* fence plaque */
    const P = RP.PLAQUE, [px, pz] = RP.toWorld(P.u, RP.FENCE.v + 0.32);
    put(matAndesite, box(fe, P.u, RP.FENCE.v, -0.15, P.len, 2.05, 0.6));
    ['RADIO', 'REPUBLIK', 'INDONESIA'].forEach((t, i) => put3DText(LMK, goldM, t, px, 1.38 - i * 0.42, pz, nx, nz, 0.28, 0.04, fid, 0.12, 0.04));
  }

  /* 5) Roof plant */
  for (const d of RP.ROOF_DISHES) emitDish(LMK, M, d.x, d.z, Y.deck, d.r, fid);
  for (const t of RP.ROOF_TANKS) { put(iron, cyl(t.x, t.z, Y.deck, 0.5, t.r * 0.9, t.r * 0.9, 12)); put(white, cyl(t.x, t.z, Y.deck + 0.5, t.h, t.r, t.r, 16)); put(alu, cyl(t.x, t.z, Y.deck + 0.5 + t.h, 0.3, t.r * 0.96, t.r * 0.25, 16)); }
  for (const b of RP.ROOF_ROOMS) {
    const fr = frame((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2, 0), w = b.x1 - b.x0, d = b.z1 - b.z0;
    put(white, box(fr, 0, 0, Y.deck, w, b.h, d)); put(slate, box(fr, 0, 0, Y.deck + b.h, w + 0.5, 0.2, d + 0.5));
    put(iron, box(fr, w / 2 + 0.02, 0, Y.deck + 0.7, 0.08, 1.1, d * 0.6));
  }
  { const b = RP.ROOF_TERRA, fr = frame((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2, 0), w = b.x1 - b.x0, d = b.z1 - b.z0;
    put(white, box(fr, 0, 0, Y.deck, w, b.h, d)); put(matTerra, box(fr, 0, 0, Y.deck + b.h, w + 0.4, 0.22, d + 0.4));
    for (const v of [-d * 0.28, d * 0.2]) put(iron, box(fr, 0, v, Y.deck + b.h + 0.22, 1.3, 0.5, 1.6)); }
  for (const [u, h] of [[34, 6.5], [38, 4.2], [50, 5.4]]) {
    const [ax, az] = RP.toWorld(u, -2.2);
    put(iron, cyl(ax, az, Y.deck, h, 0.09, 0.05, 6));
    for (let k = 0; k < 3; k++) { const a = k * Math.PI * 2 / 3; put(white, cyl(ax + Math.cos(a) * 0.35, az + Math.sin(a) * 0.35, Y.deck + h - 2.1, 1.8, 0.12, 0.12, 6)); }
  }

  /* 6) Ground, angled parking and raised crossing */
  const gm = { asphalt: matAsphDark, granite: stoneLM, brick: matCivicBrick };
  for (const [, m, u, v, lu, lv, top] of RP.SLABS) put(gm[m], box(fe, u, v, -0.15, lu, top + 0.15, lv));
  { const B = RP.BAY, dv = B.v1 - B.v0, vM = (B.v0 + B.v1) / 2, q = Math.PI / 4;
    const marks = new Set();
    RP.BAY_U.forEach((u, i) => {
      for (const ub of [u - RP.BAY_PITCH / 2, u + RP.BAY_PITCH / 2]) marks.add(ub.toFixed(2));
      const [cx, cz] = RP.toWorld(u + dv / 2, vM);
      if (RP.bayOccupied(i)) M.putParkedCar(cx, cz, RP.YAW + q, [M.matCarSilver, M.matCarBlack, white, matCivicRed][(i * 5 + 1) % 4], 0.34, false);
      const [wx, wz] = RP.toWorld(u + 0.35, B.v0 + 0.35);
      put(white, box(frame(wx, wz, RP.YAW - q), 0, 0, 0.34, 1.6, 0.12, 0.16));
    });
    for (const s of marks) { const [mx, mz] = RP.toWorld(+s + dv / 2, vM); put(white, box(frame(mx, mz, RP.YAW + q), 0, 0, 0.33, dv * Math.SQRT2, 0.03, 0.1)); }
    const uE = (RP.ENTRANCE.u0 + RP.ENTRANCE.u1) / 2;
    put(matAsphDark, box(fe, uE, 7.1, 0.2, 4.6, 0.18, 3.9));
    for (let k = -2; k <= 2; k++) put(white, box(fe, uE + k * 0.9, 7.1, 0.36, 0.45, 0.045, 3.6));
  }

  /* 7) Planter, street wall with ball-capped piers, gate, arch, booth */
  { const P = RP.PLANTER, uM = (P.u0 + P.u1) / 2, vM = (P.v0 + P.v1) / 2;
    put(stoneLM, box(fe, uM, vM, -0.15, P.u1 - P.u0, P.curb + 0.15, P.v1 - P.v0));
    put(matCivicGrass, box(fe, uM, vM, P.curb - 0.1, P.u1 - P.u0 - 0.5, P.turf - P.curb + 0.1, P.v1 - P.v0 - 0.5));
    window.__EXTRA_SHRUBS = window.__EXTRA_SHRUBS || [];
    for (let u = P.u0 + 1; u < P.u1 - 0.6; u += 1.5) { const [x, z] = RP.toWorld(u, P.v1 - 0.7); window.__EXTRA_SHRUBS.push([x, P.turf, z, (u * 1.7) % 6.28, 0.95, 0.62, 0.80, 0.20, 0.46, 0.17]); }
    for (const [u, v] of RP.POTS) {
      const [x, z] = RP.toWorld(u, v);
      put(white, cyl(x, z, 0.1, 0.75, 0.42, 0.62, 10)); put(matCivicGrass, cyl(x, z, 0.78, 0.1, 0.52, 0.5, 10));
      window.__EXTRA_SHRUBS.push([x, 0.86, z, u % 6.28, 0.9, 0.7, 0.9, 0.62, 0.22, 0.14]);
    }
    const F = RP.FENCE;
    const run = (u0, u1) => {
      const len = u1 - u0, n = Math.max(1, Math.round(len / F.pier)), sp = len / n;
      put(white, box(fe, (u0 + u1) / 2, F.v, -0.15, len, 0.9, 0.36));
      for (const y of [0.95, 1.9]) put(iron, box(fe, (u0 + u1) / 2, F.v, y, len, 0.06, 0.06));
      for (let u = u0 + 0.3; u < u1 - 0.2; u += 0.22) put(iron, box(fe, u, F.v, 0.75, 0.035, 1.35, 0.035));
      for (let i = 0; i <= n; i++) pier(...RP.toWorld(u0 + i * sp, F.v), 0.72);
    };
    const pier = (x, z, s) => {
      const fr = frame(x, z, RP.YAW);
      put(white, box(fr, 0, 0, -0.15, s, 2.25, s)); put(white, box(fr, 0, 0, 2.1, s + 0.2, 0.14, s + 0.2));
      put(white, new THREE.SphereGeometry(s * 0.36, 10, 8).translate(x, 2.24 + s * 0.3, z));
    };
    run(F.u0, RP.PLAQUE.u - RP.PLAQUE.len / 2 - 0.1); run(RP.PLAQUE.u + RP.PLAQUE.len / 2 + 0.1, F.u1);
    for (const [x, z] of RP.GATE_PIERS) pier(x, z, 0.9);
    emitGateCanopy(ctx, beige, white, RP.ARCH.x0, RP.ARCH.x1, RP.ARCH.z, fid);
    const g = RP.GUARD_POST, fg = frame(g.x, g.z, 0);
    put(matAndesite, box(fg, 0, 0, -0.15, g.lx + 0.3, 0.5, g.lz + 0.3)); put(white, box(fg, 0, 0, 0.35, g.lx, 0.95, g.lz));
    put(glass, box(fg, 0, 0, 1.3, g.lx - 0.08, 1.05, g.lz - 0.08)); put(white, box(fg, 0, 0, 2.35, g.lx, 0.25, g.lz)); put(slate, box(fg, 0, 0, 2.6, g.lx + 0.7, 0.18, g.lz + 0.7));
  }

  /* 8) Orange videotron and the green-roofed street shelter */
  { const V = RP.VIDEOTRON, [vx, vz] = RP.toWorld(V.u, V.v), fv = frame(vx, vz, V.yaw), h = V.y1 - V.y0;
    put(orange, cyl(vx, vz, 0.2, V.y0 - 0.1, 0.34, 0.3, 12));
    put(orange, box(fv, 0, 0, V.y0, 0.7, h, V.w));
    put(iron, box(fv, 0.33, 0, V.y0 + 0.35, 0.1, h - 0.7, V.w - 0.7));
    ctx.putArchSign(ctx.mkCanvasPBR(384, 224, 'rriVideo', drawVideo, { emissive: 0xffffff, emissiveIntensity: 0.6, roughness: 0.3 }), V.w - 0.8, h - 0.8, fv, 0.42, 0, (V.y0 + V.y1) / 2, Math.PI / 2);
    const H = RP.SHELTER, hl = H.len / 2, hd = H.depth / 2;
    put(maroon, box(fe, H.u, H.v, -0.1, H.len, 0.55, H.depth));
    put(maroon, box(fe, H.u, H.v - hd + 0.35, 0.45, H.len - 1.6, 0.45, 0.5));
    for (const su of [-1, -0.33, 0.33, 1]) for (const sv of [-1, 1]) put(maroon, cyl(...RP.toWorld(H.u + su * (hl - 0.3), H.v + sv * (hd - 0.25)), 0.45, 2.25, 0.1, 0.1, 8));
    put(green, box(fe, H.u, H.v, 2.7, H.len + 0.9, 0.22, H.depth + 0.9));
    put(white, box(fe, H.u, H.v, 2.62, H.len + 0.94, 0.08, H.depth + 0.94));
    put(green, ctx.LK.polyLimasan([[-hl, -hd], [hl, -hd], [hl, hd], [-hl, hd]].map(([a, b]) => RP.toWorld(H.u + a, H.v + b)), 2.92, 0.75, 0.3, 1.4, 2));
  }

  /* 9) Planting; every curated trunk sits in a hole of the no-tree rects */
  const trees = RP.TREES.map(([u, v, sp, sc]) => [...RP.toWorld(u, v), sp, sc]);
  ctx.state.EXTRA_TREES = ctx.state.EXTRA_TREES || [];
  for (const t of trees) ctx.state.EXTRA_TREES.push([...t, 1.1, 2]);
  (ctx.CUSTOM_NO_TREE_RECTS ||= []).push(...rectsWithHoles(RP.SITE_RECT, trees.map(t => [t[0], t[1]])), RP.MURAL_RECT);
  (ctx.CUSTOM_STERILE_RECTS ||= []).push(RP.SITE_RECT);
}

/* Satellite-verified roof plant of the north studio block */
export function buildRriNorthRoof(ctx, M, fid, H) {
  const { LMK, box, matSolar } = ctx, { frame } = ctx.LK, P = RP.NORTH_PV;
  for (let z = P.z0 + 1; z < P.z1; z += 2.1) {
    const fr = frame((P.x0 + P.x1) / 2, z, 0);
    LMK.put(M.matCivicAlu, box(fr, 0, 0, H + 0.08, P.x1 - P.x0, 0.35, 0.16), fid);
    LMK.put(matSolar || M.matCivicNavy, new THREE.BoxGeometry(P.x1 - P.x0, 0.1, 1.8).rotateX(-0.17).translate((P.x0 + P.x1) / 2, H + 0.62, z), fid);
  }
  for (const d of RP.NORTH_DISHES) emitDish(LMK, M, d.x, d.z, H + 0.08, d.r, fid);
}
