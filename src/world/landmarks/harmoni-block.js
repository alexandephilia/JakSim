import { clearance } from './grogol-campus-plan.js';
import * as THREE from 'three';
import { FRONTAGE, KRUKUT, SURYO_ROW, ZONE, planCanalBanks, planCanalRail, planFrontage, planHarmoniGreens } from './harmoni-block-plan.js';
import { shopRow } from './shop-row.js';
import { createJakartaUrbanProps } from './jakarta-urban-props.js';

const SCALE = { trembesi: 1.0, ketapang_tier: 1.05, glodokan: 0.95, tabebuya: 0.95, palem: 0.95 };

export function initHarmoniBlock(ctx) {
  const { REC, addDet, pts2 } = ctx;
  const roads = REC.r.map(r => ({ w: r.w || 3, c: r.c, n: r.n, l: pts2(r.p) }));
  const blds = REC.b.map(b => pts2(b.r[0])).filter(l => l.length > 2);
  const K = clearance(roads, blds, ZONE), { trees, shrubs } = planHarmoniGreens(K);
  const krukut = REC.w?.find(w => w.id === KRUKUT.id);
  if (krukut) trees.push(...planCanalBanks(pts2(krukut.p), krukut.w || 14, K));
  if (krukut) {
    const { LMK, LK, archSolidPBR } = ctx, { frame, box } = LK, props = createJakartaUrbanProps(ctx);
    const M = (hex, key, metal) => archSolidPBR(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.55, metalness: metal }), key, { scale: 0.4, wetK: 0.3 });
    const coping = M(0xb9b6ad, 'krukutCoping', 0), rail = M(0x2c4a3a, 'krukutRail', 0.55);
    const { runs, lamps } = planCanalRail(pts2(krukut.p), krukut.w || 14, K);
    for (const pts of runs) for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L > 4) continue;
      const f = frame((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(b[1] - a[1], b[0] - a[0]));
      LMK.put(coping, box(f, 0, 0, 0.05, L + 0.05, 0.4, 0.45), -1);
      for (const y of [0.95, 1.45]) LMK.put(rail, box(f, 0, 0, y, L, 0.06, 0.06), -1);
      LMK.put(rail, box(frame(a[0], a[1], f.a), 0, 0, 0.45, 0.08, 1.05, 0.08), -1);
    }
    for (const [x, z, a] of lamps) props.putHeritageLamp(x, z, 0.2, a);
    if (typeof window !== 'undefined') window.__krukutRail = { runs: runs.length, posts: runs.reduce((s, r) => s + r.length, 0), lamps: lamps.length };
  }
  buildFrontage(ctx, trees, shrubs);
  addDet(SURYO_ROW.id, b => shopRow(ctx, K, SURYO_ROW.face).shops(b, SURYO_ROW.units));
  for (const [x, z, sp] of trees) ctx.state.EXTRA_TREES.push([x, z, sp, SCALE[sp] || 1, 0.22]);
  if (typeof window !== 'undefined' && window.__EXTRA_SHRUBS) {
    shrubs.forEach(([x, z], i) => {
      const q = Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1, red = i % 5 === 0;
      window.__EXTRA_SHRUBS.push([x, 0.22, z, q * 6.28, 1.4 + q * 0.4, 0.7 + q * 0.2, 1.3, red ? 0.42 : 0.17 + q * 0.05, red ? 0.14 : 0.42 + q * 0.08, red ? 0.1 : 0.14]);
    });
    window.__harmoniGreens = { trees: trees.length, shrubs: shrubs.length };
  }
}

/* Suryopranoto frontage: stalls flush with the service lane (y ~0.3), planting strip one kerb up, sidewalk under the
   arterial (0.488) with its own kerb. */
function buildFrontage(ctx, trees, shrubs) {
  const { REC, LMK, LK, pts2, archSolidPBR } = ctx, { frame, box } = LK;
  const byId = new Map((REC.r || []).filter(r => r.p).map(r => [r.id, r]));
  const svc = byId.get(FRONTAGE.service), row = (REC.b || []).find(b => b.id === SURYO_ROW.id);
  if (!svc || !row) return;
  const mains = FRONTAGE.mains.map(id => byId.get(id)).filter(Boolean).map(r => ({ w: r.w || 3, l: pts2(r.p) }));
  const others = (REC.r || []).filter(r => r.p && !r.y && r.id !== FRONTAGE.service && !FRONTAGE.mains.includes(r.id)).map(r => ({ w: r.w || 3, l: pts2(r.p) }))
    .filter(r => r.l.some(p => Math.hypot(p[0] + 845, p[1] + 1695) < 120));
  const o = planFrontage(pts2(svc.p), mains, others, pts2(row.r[0]));
  const M = (hex, key, rough = 0.8, metal = 0) => archSolidPBR(new THREE.MeshStandardMaterial({ color: hex, roughness: rough, metalness: metal }), key, { scale: 0.4, wetK: 0.35 });
  const asph = M(0x45484c, 'suryoStallAsph', 0.9), line = M(0xe9e9e2, 'suryoStallLine', 0.6), kerb = M(0xc9c5bb, 'suryoKerb', 0.8), soil = M(0x4f6b35, 'suryoVerge', 0.95);
  const walk = M(0xb3aca0, 'suryoWalk', 0.85), apron = M(0xa7a39b, 'suryoApron', 0.9), glass = M(0x1d2a33, 'suryoCarGlass', 0.15, 0.3);
  const cars = [0xe6e6e3, 0xb8bcc0, 0x1e1f22, 0x6d7177, 0x8e1b1b, 0x22406e, 0xe6e6e3, 0xb8bcc0].map((h, i) => M(h, 'suryoCar' + i, 0.35, 0.4));
  const moto = M(0x2a2c30, 'suryoMoto', 0.5, 0.3);
  const { a, tx, tz, nx, nz } = o.frame, ang = Math.atan2(tz, tx);
  const F = (s, d) => frame(a[0] + tx * s + nx * d, a[1] + tz * s + nz * d, ang);
  const band = (m, s, d0, d1, y0, h) => { const lo = Math.min(d0, d1), hi = Math.max(d0, d1); LMK.put(m, box(F(s, (lo + hi) / 2), 0, 0, y0, 1.02, h, hi - lo), -1); };
  const sgn = Math.sign(nx * -tz + nz * tx) || 1;
  for (const [s, v0, v1] of o.verge) {
    const park = v1 - v0 >= FRONTAGE.stallD + FRONTAGE.walk + 2, pA = park ? v0 + FRONTAGE.stallD : v0, wB = v1 - FRONTAGE.walk;
    if (park) band(asph, s, v0, pA, 0.1, 0.24);
    band(kerb, s, pA, pA + FRONTAGE.kerb, 0.1, 0.36);
    band(soil, s, pA + FRONTAGE.kerb, wB, 0.1, 0.32);
    band(kerb, s, wB - FRONTAGE.kerb, wB, 0.1, 0.38);
    band(walk, s, wB, v1, 0.1, 0.36);
    band(kerb, s, v1 - 0.18, v1, 0.1, 0.42);
  }
  for (const [s, d0, d1] of o.apron) band(apron, s, d0, d1, 0.1, 0.25);
  for (const [x, z, , s] of o.stalls) {
    const f = frame(x, z, ang);
    LMK.put(line, box(f, -FRONTAGE.stallW / 2, 0, 0.34, 0.1, 0.02, FRONTAGE.stallD - 0.4), -1);
    const h = Math.abs(Math.sin(s * 12.9898 + x * 0.17) * 43758.5453) % 1;
    if (h < 0.72) {
      const cm = cars[Math.floor(h * 97) % cars.length];
      LMK.put(cm, box(f, 0, 0, 0.42, 1.78, 0.72, 4.3), -1);
      LMK.put(glass, box(f, 0, 0.15 * sgn, 1.12, 1.6, 0.5, 2.3), -1);
      LMK.put(cm, box(f, 0, 0.15 * sgn, 1.6, 1.52, 0.1, 2.1), -1);
    }
  }
  for (const [x, z] of o.motos) for (let i = -2; i <= 2; i++) {
    const f = frame(x + tx * i * 0.75, z + tz * i * 0.75, ang);
    LMK.put(moto, box(f, 0, 0, 0.42, 0.3, 0.7, 1.8), -1);
    LMK.put(cars[(i + 9) % cars.length], box(f, 0, -0.1, 0.95, 0.34, 0.3, 0.9), -1);
  }
  ctx.state.EXTRA_TREES.push(...o.trees.map(([x, z, sp]) => [x, z, sp, 1.15, 0.42]));
  if (typeof window !== 'undefined' && window.__EXTRA_SHRUBS) for (const [x, z] of o.shrubs) window.__EXTRA_SHRUBS.push([x, 0.42, z, (x * 7.1) % 6.28, 1.3, 0.8, 1.2, 0.18, 0.44, 0.15]);
  if (typeof window !== 'undefined') window.__suryoFrontage = { verge: o.verge.length, stalls: o.stalls.length, trees: o.trees.length, apron: o.apron.length, motos: o.motos.length };
}
