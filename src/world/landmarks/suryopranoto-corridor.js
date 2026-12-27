import * as THREE from 'three';
import { DEALERS, FENCE, KESEHATAN, SURYO_SPINE, frontEdge, fenceSteps, planFloristRow, spineDist } from './suryopranoto-plan.js';
import { collectLocalFootprints } from './regional-inputs.js';
import { mk3DChannelMat, put3DText } from './text-3d.js';
import { getFloralMats, makeFloristBucketGeo, putKaranganBunga } from '../vegetation/floral-props.js';

export function* initSuryopranotoCorridor(ctx) {
  const { LMK, LK, REC, DX, Qd, pts2, archSolidPBR, archGlassPBR, patch, rep } = ctx;
  const { frame, box } = LK;
  const steel = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x8d9296, roughness: 0.42, metalness: 0.6 }), 'suryoFence', { scale: 0.3, wetK: 0.3 });
  const capRed = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xb8322a, roughness: 0.5, metalness: 0.3 }), 'suryoFenceCap', { scale: 0.3, wetK: 0.3 });

  const roads = [];
  for (const r of REC.r || []) {
    if (!r.p || r.y) continue;
    if ((roads.length & 511) === 0) yield;
    roads.push({ id: r.id, c: r.c, w: r.w || 3, l: pts2(r.p) });
  }
  const xw = (DX?.xw?.d || []).map(a => pts2(a));
  const sig = [];
  for (let i = 0, d = DX?.sig?.d || []; i < d.length; i += 2) sig.push([d[i] * Qd, d[i + 1] * Qd]);
  const stops = (DX?.stop?.d || []).map(s => [s[0] * Qd, s[1] * Qd]);
  const haltes = (REC.b || []).filter(b => b.t === 'transportation' && b.r?.[0]).map(b => pts2(b.r[0])).filter(r => r.some(([x, z]) => spineDist(x, z) < 30));
  const runs = yield* fenceSteps({ roads, xw, sig, stops, haltes });

  const y0 = 0.18, H = FENCE.h;
  for (const run of runs) {
    const p = run.pts;
    for (let i = 0; i < p.length; i++) {
      if ((i & 15) === 0) yield;
      const [x, z] = p[i];
      const b = p[Math.min(i + 1, p.length - 1)], a = p[Math.max(i - 1, 0)];
      const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
      /* end posts are the red-capped terminals Dishub uses at every median opening */
      const end = i === 0 || i === p.length - 1;
      LMK.put(steel, box(frame(x, z, ang), 0, 0, y0 - 0.12, end ? 0.12 : 0.08, H + 0.12, end ? 0.12 : 0.08), -1);
      if (end) LMK.put(capRed, box(frame(x, z, ang), 0, 0, y0 + H - 0.25, 0.14, 0.25, 0.14), -1);
      if (i === p.length - 1) continue;
      const L = Math.hypot(b[0] - x, b[1] - z), a2 = Math.atan2(b[1] - z, b[0] - x), f = frame((x + b[0]) / 2, (z + b[1]) / 2, a2);
      LMK.put(steel, box(f, 0, 0, y0 + H - 0.06, L, 0.06, 0.05), -1);
      LMK.put(steel, box(f, 0, 0, y0 + 0.1, L, 0.05, 0.05), -1);
      for (let s = FENCE.picket; s < L - 0.1; s += FENCE.picket) LMK.put(steel, box(f, s - L / 2, 0, y0 + 0.1, 0.03, H - 0.16, 0.03), -1);
    }
  }
  const solid = (hex, key, rough = 0.6, metal = 0.05) => archSolidPBR(new THREE.MeshStandardMaterial({ color: hex, roughness: rough, metalness: metal }), key, { scale: 0.4, wetK: 0.25 });

  /* Balikpapan Raya auto row: double-height glass showroom, white fascia and lit 3D brand letters on the street face. */
  const showGlass = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x9fb4bf, roughness: 0.06, metalness: 0.2 }), 'suryoShowGlass', { floorH: 5.2, bayW: 2.4, envBoost: 1.3 });
  const fasciaW = solid(0xf3f2ee, 'suryoFascia', 0.5), mullion = solid(0x3a3d41, 'suryoMullion', 0.4, 0.5), tile = solid(0xd9d6cf, 'suryoShowFloor', 0.35);
  let dealers = 0;
  for (const d of DEALERS) {
    yield;
    const b = (REC.b || []).find(v => v.id === d.id);
    const e = b?.r?.[0] && frontEdge(pts2(b.r[0]));
    if (!e) continue;
    dealers++;
    const L = e.L - 1.2, ang = Math.atan2(e.t[1], e.t[0]);
    const at = o => frame(e.m[0] + e.n[0] * o, e.m[1] + e.n[1] * o, ang);
    LMK.put(tile, box(at(1.6), 0, 0, 0.0, L, 0.22, 3.2), -1);
    LMK.put(showGlass, box(at(0.12), 0, 0, 0.2, L, 5.0, 0.24), -1);
    for (let u = -L / 2; u <= L / 2 + 1e-6; u += L / Math.max(2, Math.round(L / 2.4))) LMK.put(mullion, box(at(0.28), u, 0, 0.2, 0.1, 5.0, 0.1), -1);
    LMK.put(fasciaW, box(at(0.3), 0, 0, 5.2, L + 0.4, 1.5, 0.5), -1);
    const red = mk3DChannelMat(patch, rep, 'suryoBrand', d.fg, 'vec3(1.2, 0.18, 0.16)', { dayGlow: 0.05, nightGlow: 0.9 });
    const grey = mk3DChannelMat(patch, rep, 'suryoBrandSub', 0x4a4e54, 'vec3(0.5, 0.52, 0.55)', { dayGlow: 0, nightGlow: 0.45 });
    const fx = e.m[0] + e.n[0] * 0.56, fz = e.m[1] + e.n[1] * 0.56;
    put3DText(LMK, red, d.brand, fx, 5.62, fz, e.n[0], e.n[1], 0.78, 0.12, -1, 0.16);
    put3DText(LMK, grey, d.sub, fx, 5.3, fz, e.n[0], e.n[1], 0.28, 0.06, -1, 0.12);
  }

  /* Jl. Kesehatan florist row: stepped bucket racks with Nano Banana 3 bouquets + authentic standing Karangan Bunga boards. */
  const rack = solid(0x4b3a2a, 'suryoRack', 0.75), shade = solid(0x2f6b3e, 'suryoShade', 0.85), pail = solid(0x2f4f6f, 'suryoPail', 0.5, 0.1);
  const { bushMat } = getFloralMats(ctx);
  const kes = (REC.r || []).find(r => r.id === KESEHATAN.road);
  const xs = SURYO_SPINE.map(p => p[0]), zs = SURYO_SPINE.map(p => p[1]), rings = [];
  yield* collectLocalFootprints(ctx, Math.min(...xs) - 160, Math.min(...zs) - 160,
    Math.max(...xs) + 160, Math.max(...zs) + 160, (b, ring) => {
      if (ring.some(([x, z]) => spineDist(x, z) < 160)) rings.push(ring);
    });
  const stalls = kes ? planFloristRow(pts2(kes.p), kes.w || 6, rings) : [];
  for (let si = 0; si < stalls.length; si++) {
    yield;
    const st = stalls[si];
    const f = frame(st.x, st.z, st.ang), fv = st.face[0] * f.v[0] + st.face[1] * f.v[1] > 0 ? 1 : -1;
    for (let k = 0; k < 3; k++) {
      const dv = fv * (0.5 - k * 0.42), y = 0.2 + k * 0.32;
      LMK.put(rack, box(f, 0, dv, y, 2.7, 0.06, 0.4), -1);
      for (let j = 0; j < 5; j++) {
        const u = -1.08 + j * 0.54, bIdx = 12 + ((Math.floor(st.seed * 7) + k + j) % 3);
        LMK.put(pail, box(f, u, dv, y + 0.06, 0.3, 0.26, 0.3), -1);
        LMK.put(bushMat, makeFloristBucketGeo(f, u, dv, y + 0.24, bIdx, si * 53 + k * 11 + j * 3), -1);
      }
    }
    for (const u of [-1.35, 1.35]) LMK.put(rack, box(f, u, fv * -0.2, 0.2, 0.06, 2.2, 0.06), -1);
    LMK.put(shade, box(f, 0, fv * 0.15, 2.4, 3.0, 0.05, 1.9), -1);
    // Authentic Jakarta standing Papan Bunga / Karangan Bunga leaning next to each florist stall
    putKaranganBunga(ctx, LMK, f, (si & 1) ? 2.65 : -2.65, fv * 0.15, 0.12, si & 3, -1, { width: 1.85, height: 1.18, legH: 0.62, yawOffset: fv > 0 ? 0 : Math.PI });
  }

  if (typeof window !== 'undefined') window.__suryoFence = { runs: runs.length, posts: runs.reduce((n, r) => n + r.pts.length, 0), dealers, stalls: stalls.length };
}
