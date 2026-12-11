import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mkOfficialLogoMat } from './official-logos.js';
import { BRIDGE, DECK, EAVE, NORTH, PASS, PASS_EAVE, PECENONGAN_HALTE_ID, SOUTH, STEPS, doors } from './pecenongan-halte-plan.js';
import { mk3DChannelMat, measure3DText, put3DText } from './text-3d.js';

export function initPecenonganHalte(ctx) {
  const { LMK, LK, REC, scene, archSolidPBR, archGlassPBR, lampLM, patch, rep } = ctx, { frame, box, cyl } = LK;
  if (!(REC.b || []).some(b => b.id === PECENONGAN_HALTE_ID)) return;
  const solid = (hex, key, rough = 0.5, metal = 0.1) => archSolidPBR(new THREE.MeshStandardMaterial({ color: hex, roughness: rough, metalness: metal }), key, { scale: 0.4, wetK: 0.25 });
  const white = solid(0xdcdad2, 'hpRoof', 0.5, 0.15), seam = solid(0xb9bab5, 'hpSeam', 0.5, 0.25), alu = solid(0x9ea4a9, 'hjSteel', 0.35, 0.7), clad = solid(0x3b3f45, 'hjClad', 0.38, 0.45), conc = solid(0x9a9890, 'jcRaw', 0.9, 0), floor = solid(0xb9b5ab, 'hpFloor', 0.5, 0.02), tactile = solid(0xd9a91c, 'hjTactile', 0.7, 0.02), blue = solid(0x1b4f8c, 'hpBlue', 0.45, 0.2), soffit = solid(0xe6e4dd, 'hpSoffit', 0.6, 0.02), rust = solid(0x7d544b, 'hpVault', 0.55, 0.25);
  const glass = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0xa9c1cc, roughness: 0.05, metalness: 0.2 }), 'hjGlass', { floorH: 3.4, bayW: 1.8, envBoost: 1.3 });
  const letters = mk3DChannelMat(patch, rep, 'juWhite', 0xf4f4f0, 'vec3(1.2, 1.2, 1.15)'), put = (m, g) => LMK.put(m, g, -1), badges = [];
  const fr = p => frame(p.x, p.z, p.a), H = EAVE - DECK;

  /* Pitched roof along u: two standing-seam slopes, gutters, closed gable ends and a flat ceiling */
  const pitched = (f, L, v0, v1, eave, rise, over, seams) => {
    const c = (v0 + v1) / 2, half = (v1 - v0) / 2 + over, sl = Math.hypot(half, rise), th = Math.atan2(rise, half);
    for (const s of [-1, 1]) {
      const slope = (w, t, u, dv, lift) => { const [x, z] = f.P(u, c + s * half * 0.5 + s * dv); return new THREE.BoxGeometry(w, t, sl).rotateX(s * th).translate(0, eave + rise / 2 + lift, 0).rotateY(f.ry).translate(x, 0, z); };
      put(white, slope(L, 0.14, 0, 0, 0.07)); if (seams) for (let u = -L / 2 + 0.6; u < L / 2; u += 1.2) put(seam, slope(0.06, 0.08, u, 0, 0.18));
      put(alu, box(f, 0, c + s * (half + 0.02), eave - 0.16, L + 0.1, 0.24, 0.22));
    }
    put(seam, box(f, 0, c, eave + rise + 0.04, L + 0.1, 0.16, 0.4)); put(soffit, box(f, 0, c, eave - 0.14, L - 0.1, 0.1, half * 2 - 0.2));
    for (const s of [-1, 1]) { const shape = new THREE.Shape([new THREE.Vector2(-half + 0.1, 0), new THREE.Vector2(half - 0.1, 0), new THREE.Vector2(0, rise - 0.05)]), [x, z] = f.P(s * (L / 2 - 0.2), c); put(white, new THREE.ExtrudeGeometry(shape, { depth: 0.12, bevelEnabled: false }).translate(0, eave, -0.06).rotateY(Math.PI / 2).rotateY(f.ry).translate(x, 0, z)); }
  };
  /* Deck on a beam; piles reach the canal bed along the water side */
  const deck = (f, L, v0, v1, piles) => {
    const c = (v0 + v1) / 2, d = v1 - v0; put(conc, box(f, 0, c, 0.82, L, 0.5, d)); put(floor, box(f, 0, c, 1.32, L - 0.1, DECK - 1.32, d - 0.1));
    for (const v of piles) { put(conc, box(f, 0, v, 0.42, L - 0.6, 0.4, 0.6)); const n = Math.max(2, Math.round(L / 4.6)); for (let i = 0; i <= n; i++) put(conc, cyl(...f.P(-L / 2 + 0.8 + i * (L - 1.6) / n, v), -2.4, 2.85, 0.3, 0.3, 12)); }
  };
  const pane = (f, u, v, w, y, h) => { put(glass, box(f, u, v, y, w, h, 0.06)); };
  const name = (f, u, v, y, ry, w) => {
    const h = 0.5, out = ry; put(blue, box(f, u, v, y, w, 0.95, 0.16)); const [x, z] = f.P(u + 0.55, v + out * 0.09); put3DText(LMK, letters, 'PECENONGAN', x, y + 0.22, z, f.v[0] * out, f.v[1] * out, h, 0.06, -1, 0.1);
    const [lx, lz] = f.P(u - out * (w / 2 - 0.6), v + out * 0.1); badges.push(new THREE.PlaneGeometry(1, 0.66).rotateY(f.ry + (out < 0 ? Math.PI : 0)).translate(lx, y + 0.48, lz));
  };

  for (const p of [NORTH, SOUTH]) {
    const f = fr(p), [v0, v1] = p.v, vb = p.bus < 0 ? v0 : v1, vw = p.bus < 0 ? v1 : v0, inB = -p.bus, c = (v0 + v1) / 2, n = p.doors * 2;
    deck(f, p.L, v0, v1, [vw + p.bus * 0.5]); put(conc, box(f, 0, vb + inB * 0.35, -0.15, p.L, 0.98, 0.5)); put(clad, box(f, 0, vb + p.bus * 0.02, 1.16, p.L, 0.16, 0.06));
    put(tactile, box(f, 0, vb + inB * 0.75, DECK, p.L - 0.6, 0.03, 0.35));
    for (let i = 0; i <= n; i++) { const u = -p.L / 2 + 0.14 + i * (p.L - 0.28) / n; put(alu, box(f, u, vb + inB * 0.14, DECK, 0.2, H, 0.2)); if (Math.abs(u - p.gap[0]) > p.gap[1]) put(alu, box(f, u, vw + p.bus * 0.14, DECK, 0.2, H, 0.2)); }
    for (const v of [vb + inB * 0.14, vw + p.bus * 0.14]) put(alu, box(f, 0, v, EAVE - 0.4, p.L, 0.26, 0.18));
    put(blue, box(f, 0, vb + p.bus * 0.03, 3.72, p.L, 0.24, 0.08));
    /* Bus edge: sliding door leaves between glazed bays */
    const bay = p.L / p.doors;
    for (let i = 0; i < p.doors; i++) {
      const u = -p.L / 2 + (i + 0.5) * bay, w = (bay - 2.6) / 2; for (const s of [-1, 1]) { pane(f, u + s * (1.3 + w / 2), vb + inB * 0.14, w - 0.2, DECK + 0.1, 2.2); put(white, box(f, u + s * (1.3 + w / 2), vb + inB * 0.1, DECK, w - 0.2, 0.5, 0.12)); pane(f, u + s * 0.62, vb + inB * 0.3, 1.2, DECK + 0.04, 2.2); put(clad, box(f, u + s * 1.3, vb + inB * 0.2, DECK, 0.14, 2.4, 0.26)); }
      put(clad, box(f, u, vb + inB * 0.2, DECK + 2.3, 2.9, 0.32, 0.34)); put(lampLM, box(f, u, vb + p.bus * 0.02, DECK + 2.4, 0.8, 0.12, 0.06));
    }
    /* Water edge: low wall, glass and a louvred top, broken by the passage */
    const runs = [[-p.L / 2, p.gap[0] - p.gap[1]], [p.gap[0] + p.gap[1], p.L / 2]];
    for (const [a, b] of runs) { const w = b - a, u = (a + b) / 2; if (w < 0.4) continue; const v = vw + p.bus * 0.14; put(white, box(f, u, v, DECK, w, 0.9, 0.14)); pane(f, u, v, w, DECK + 0.95, 1.2); for (let y = DECK + 2.2; y < EAVE - 0.45; y += 0.18) put(alu, box(f, u, v, y, w, 0.05, 0.16)); }
    for (const s of [-1, 1]) { const open = p === NORTH && s < 0, u = s * (p.L / 2 - 0.14); for (const [a, b] of open ? [[v0, STEPS.v - STEPS.w / 2], [STEPS.v + STEPS.w / 2, v1]] : [[v0, v1]]) { put(white, box(f, u, (a + b) / 2, DECK, 0.14, 0.9, b - a - 0.3)); pane(frame(...f.P(u, (a + b) / 2), p.a + Math.PI / 2), 0, 0, b - a - 0.3, DECK + 0.95, EAVE - DECK - 1.2); } }
    pitched(f, p.L + 1.4, v0, v1, EAVE, 0.85, 0.85, true);
    put(lampLM, box(f, 0, c, EAVE - 0.22, p.L - 3, 0.06, 0.2)); name(f, 0, vb + p.bus * 0.98, EAVE - 0.5, p.bus, 8.2);
    /* Benches, route board and bins stand against the water-side wall */
    for (const u of p === NORTH ? [-7, -1.5, 8] : [-4.6, 4.6]) if (Math.abs(u - p.gap[0]) > p.gap[1] + 1.4) { put(alu, box(f, u, vw + p.bus * 0.7, DECK + 0.42, 2.2, 0.08, 0.5)); for (const s of [-0.9, 0.9]) put(clad, box(f, u + s, vw + p.bus * 0.7, DECK, 0.08, 0.42, 0.4)); put(blue, box(f, u, vw + p.bus * 0.32, DECK + 1.1, 1.8, 1, 0.06)); }
    /* roof plant */
    for (const u of [-p.L * 0.3, p.L * 0.3]) { put(seam, box(f, u, c, EAVE + 0.85, 1.1, 0.5, 0.9)); put(clad, box(f, u, c, EAVE + 1.35, 1.2, 0.1, 1)); }
  }
  /* Turnstiles inside the north entrance */
  { const f = fr(NORTH); for (let k = 0; k < 4; k++) { const v = STEPS.v - 1.35 + k * 0.9; put(alu, box(f, -NORTH.L / 2 + 2.6, v, DECK, 1.2, 0.95, 0.22)); put(lampLM, box(f, -NORTH.L / 2 + 2.1, v, DECK + 0.95, 0.2, 0.05, 0.16)); } }
  /* Passage over the canal */
  {
    const f = fr(PASS), L = PASS.L, h = PASS.w / 2; deck(f, L, -h, h, []); for (const u of [-L * 0.3, 0, L * 0.3]) { put(conc, box(f, u, 0, 0.42, 0.7, 0.4, PASS.w)); for (const v of [-1.5, 1.5]) put(conc, cyl(...f.P(u, v), -2.4, 2.85, 0.3, 0.3, 12)); }
    for (const s of [-1, 1]) { const v = s * (h - 0.12); put(white, box(f, 0, v, DECK, L, 0.9, 0.12)); pane(f, 0, v, L, DECK + 0.95, 0.95); for (let y = DECK + 1.95; y < PASS_EAVE - 0.2; y += 0.16) put(alu, box(f, 0, v, y, L, 0.05, 0.14)); const n = Math.round(L / 2.7); for (let i = 0; i <= n; i++) put(alu, box(f, -L / 2 + 0.1 + i * (L - 0.2) / n, v, DECK, 0.16, PASS_EAVE - DECK, 0.16)); put(lampLM, box(f, 0, s * 1.1, PASS_EAVE - 0.2, L - 1, 0.05, 0.12)); }
    pitched(f, L + 0.3, -h, h, PASS_EAVE, 0.42, 0.4, true);
    for (const s of [-1, 1]) put(clad, box(f, s * L / 2, 0, DECK + 0.01, 0.4, 0.03, PASS.w - 0.5));
  }
  /* Entrance steps with handrails */
  {
    const f = fr(NORTH), { u0, v, w, n, run } = STEPS, rise = (DECK - 0.2) / n; for (let i = 0; i < n; i++) put(conc, box(f, u0 - (i + 0.5) * run, v, -0.15, run, DECK + 0.15 - (i + 1) * rise + rise * 0.4, w));
    const len = n * run, th = Math.atan2(DECK - 0.2, len); for (const s of [-1, 1]) { const [x, z] = f.P(u0 - len / 2, v + s * (w / 2 - 0.08)); for (const y of [0.5, 0.95]) put(alu, new THREE.BoxGeometry(Math.hypot(len, DECK - 0.2), 0.06, 0.06).rotateZ(th).translate(0, (DECK + 0.2) / 2 + y, 0).rotateY(f.ry).translate(x, 0, z)); for (const k of [0.05, 0.5, 0.95]) put(alu, box(f, u0 - len * k, v + s * (w / 2 - 0.08), DECK - (DECK - 0.2) * k, 0.06, 0.98, 0.06)); }
    const t = frame(...f.P(u0 - len - 1.6, v - 1.6), NORTH.a); put(blue, box(t, 0, 0, 0.1, 0.9, 3.4, 0.22)); put(white, box(t, 0, 0, 3.5, 0.9, 0.5, 0.22));
  }
  /* Vaulted roof and rails on the footbridge beside the station */
  {
    const { a, b, w } = BRIDGE, L = Math.hypot(b[0] - a[0], b[1] - a[1]), f = frame((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(b[1] - a[1], b[0] - a[0])), h = w / 2, n = Math.round(L / 2.6), y0 = 0.5, sp = 3, seg = 8;
    put(conc, box(f, 0, 0, 0.05, L, 0.3, w + 0.3)); for (const s of [-1, 1]) { for (const y of [0.45, 0.8, 1.1]) put(alu, box(f, 0, s * h, y0 + y, L, 0.05, 0.05)); for (let i = 0; i <= n; i++) put(clad, box(f, -L / 2 + 0.1 + i * (L - 0.2) / n, s * h, y0, 0.12, sp - y0, 0.12)); put(clad, box(f, 0, s * h, sp, L, 0.14, 0.14)); }
    for (let k = 0; k < seg; k++) { const t = (k + 0.5) / seg * Math.PI, r = h + 0.1, v = Math.cos(t) * r, y = sp + 0.1 + Math.sin(t) * r * 0.75, [x, z] = f.P(0, v), tilt = Math.atan2(Math.cos(t) * 0.75, Math.sin(t)); const strip = (len, d, thick, uu) => { const [px, pz] = f.P(uu, v); return new THREE.BoxGeometry(len, thick, d).rotateX(tilt).translate(0, y, 0).rotateY(f.ry).translate(px, 0, pz); }; put(rust, strip(L + 0.4, r * Math.PI / seg * 1.02, 0.07, 0)); for (let i = 0; i <= n; i++) put(white, strip(0.16, r * Math.PI / seg * 1.05, 0.17, -L / 2 + 0.1 + i * (L - 0.2) / n)); }
  }
  { const m = new THREE.Mesh(mergeGeometries(badges), mkOfficialLogoMat(ctx, 'transjakarta', { mode: 'fascia', bg: '#ffffff', wPx: 192, hPx: 128 })); m.matrixAutoUpdate = false; m.updateMatrix(); m.userData.staticFreeze = true; scene.add(m); }
  if (typeof window !== 'undefined') window.__pecenonganHalte = { doors: doors().length };
}
