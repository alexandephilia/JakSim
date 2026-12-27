import * as THREE from 'three';
import { civicKit } from './civic-kit.js';
import { streetKit } from './grogol-campus.js';
import { createJakartaUrbanProps } from './jakarta-urban-props.js';
import { noTree } from './banteng-precinct.js';
import { shopRow } from './shop-row.js';
import { flowerKit, isCleanSlateRoadside } from './street-lots.js';
import * as JB from './jatibaru-plan.js';
import { regionalInputs } from './regional-inputs.js';
import { runRegionalSlices } from './regional-slices.js';

export function initJatibaru(ctx) {
  return runRegionalSlices(ctx, emitJatibaru(ctx));
}

function* emitJatibaru(ctx) {
  const { LMK, LK, addDet, box, cyl, edges, ext, orient, stoneLM } = ctx, { frame } = LK;
  const K = civicKit(ctx), { asph, car, colonial, hedge, iron, outward, pave, solid, white } = K, { bed, pot } = flowerKit(ctx), { moto } = streetKit(ctx), props = createJakartaUrbanProps(ctx), site = (m, g) => LMK.put(m, g, -1);
  const mud = solid(0x5a554e, 'jcMud', 0.94), hoard = solid(0x3c6f8f, 'jcHoard', 0.6, 0.2), steel = solid(0xaab2b8, 'reSteel', 0.4, 0.45), olive = solid(0x6b6a4a, 'jbOlive', 0.8), tarp = solid(0x2f6f9f, 'jbTarp', 0.7), wood = solid(0x6f4a30, 'jbWood', 0.8), raw = solid(0x9a9890, 'jcRaw', 0.9), red = solid(0xb32227, 'maRed', 0.6);
  const { roads, blds, lots } = yield* regionalInputs(ctx, [JB.ZONE], { lotTypes: /^(pa|pi|pv)$/ });
  const P = JB.planJatibaru(roads, blds, lots), C = P.K;
  yield;
  (ctx.CUSTOM_NO_TREE_RECTS ||= []).push(...noTree([JB.YARD, JB.CLEARED]));

  addDet('w493636115', b => shopRow(ctx, C, [0.58, -0.81]).shops(b, [{ c: 'green', h: 14.5, roof: 'flat' }, { c: 'white', h: 13.7, awn: 'tile', open: 1 }, { c: 'cream', h: 14, roof: 'zinc', awn: 'green' }]));
  addDet('w493636119', b => shopRow(ctx, C, [-0.73, 0.69]).shops(b, [{ c: 'yellow', h: 9.8, roof: 'zinc', awn: 'tile', open: 1 }, { c: 'grey', h: 11.0, roof: 'dark', awn: 'green' }]));
  addDet('w493636121', b => shopRow(ctx, C, [-0.71, 0.71]).shops(b, [{ c: 'yellow', h: 11.0, roof: 'flat', awn: 'blue', open: 1 }, { c: 'grey', h: 10.2, roof: 'zinc', awn: 'yellow' }, { c: 'white', h: 10.5, roof: 'dark' }, { c: 'white', h: 9.8, roof: 'flat', awn: 'tile', open: 1 }, { c: 'turq', h: 11.0, roof: 'flat', awn: 'green' }]));
  addDet('w493636127', b => shopRow(ctx, C, [0.0, -1.0]).shops(b, [{ c: 'cream', h: 10.2, awn: 'red' }, { c: 'yellow', h: 10.5, roof: 'zinc', awn: 'blue', open: 1 }]));
  addDet('w493636129', b => shopRow(ctx, C, [-0.68, 0.73]).shops(b, [{ c: 'cream', h: 7.2, roof: 'flat' }, { c: 'yellow', h: 7.2, awn: 'tile', open: 1, n: 'FIRST MEDIA', sign: 'blue' }, { c: 'grey', h: 7.5, roof: 'zinc', awn: 'green' }]));
  addDet('w493636135', b => shopRow(ctx, C, [-0.73, 0.69]).shops(b, [{ c: 'cream', h: 7.2, roof: 'flat', awn: 'yellow' }, { c: 'cream', h: 7.5 }, { c: 'yellow', h: 7.2, roof: 'flat', awn: 'tile', open: 1 }]));
  addDet('w493636137', b => shopRow(ctx, C, [-0.02, 1.0]).shops(b, [{ c: 'cream', h: 14.5, roof: 'flat', awn: 'green' }, { c: 'cream', h: 13.7, roof: 'flat', awn: 'red' }, { c: 'yellow', h: 14, awn: 'blue', open: 1 }]));
  addDet('w493636138', b => shopRow(ctx, C, [0.67, 0.74]).shops(b, [{ c: 'green', h: 11.0, roof: 'dark' }, { c: 'white', h: 10.2, roof: 'flat', awn: 'tile', open: 1 }, { c: 'cream', h: 10.5, roof: 'flat', awn: 'green' }]));
  addDet('w493636139', b => shopRow(ctx, C, [0.74, -0.68]).shops(b, [{ c: 'white', h: 11.0, roof: 'zinc', awn: 'blue', open: 1 }, { c: 'turq', h: 10.2, roof: 'flat', awn: 'yellow' }]));
  addDet('w493636147', b => shopRow(ctx, C, [-0.71, 0.71]).shops(b, [{ c: 'white', h: 13.3, roof: 'zinc', awn: 'tile', open: 1 }, { c: 'cream', h: 14.5, roof: 'dark', awn: 'green' }, { c: 'cream', h: 13.7, roof: 'flat', awn: 'red' }]));
  yield;
  addDet('w493636148', b => shopRow(ctx, C, [-0.71, 0.71]).shops(b, [{ c: 'turq', h: 9.8, awn: 'yellow' }, { c: 'green', h: 11.0, roof: 'zinc' }]));
  addDet('w493636155', b => shopRow(ctx, C, [0.73, -0.68]).shops(b, [{ c: 'green', h: 7.2, awn: 'red' }, { c: 'white', h: 7.2, roof: 'zinc', awn: 'blue', open: 1 }]));
  addDet('w493636156', b => shopRow(ctx, C, [-0.7, 0.71]).shops(b, [{ c: 'white', h: 7.2, roof: 'flat', awn: 'tile', open: 1 }, { c: 'turq', h: 7.2, awn: 'green' }]));
  addDet('w493636158', b => shopRow(ctx, C, [-0.68, 0.73]).shops(b, [{ c: 'white', h: 7.2, roof: 'flat', awn: 'blue', open: 1 }, { c: 'turq', h: 7.2, roof: 'flat', awn: 'yellow', n: 'PECAK BU BEJO', sign: 'red', t: 'gold' }]));
  addDet('w493636159', b => shopRow(ctx, C, [-0.69, 0.73]).shops(b, [{ c: 'grey', h: 7.2, roof: 'dark', awn: 'green' }, { c: 'white', h: 7.2, roof: 'flat', awn: 'red' }]));
  addDet('w493636164', b => shopRow(ctx, C, [0.7, 0.72]).shops(b, [{ c: 'cream', h: 10.5, roof: 'flat', awn: 'green' }, { c: 'cream', h: 9.8, awn: 'red', n: 'KAPAL API', sign: 'black', t: 'gold' }]));
  addDet('w493636165', b => shopRow(ctx, C, [0.71, 0.71]).shops(b, [{ c: 'green', h: 10.5, roof: 'flat' }, { c: 'white', h: 9.8, roof: 'flat', awn: 'tile', open: 1 }, { c: 'cream', h: 11.0, awn: 'green' }]));
  addDet('w493636169', b => shopRow(ctx, C, [0.69, 0.73]).shops(b, [{ c: 'yellow', h: 10.2, awn: 'tile', open: 1 }, { c: 'grey', h: 10.5, roof: 'zinc', awn: 'green' }, { c: 'white', h: 9.8, roof: 'flat', awn: 'red' }]));
  addDet('w493636171', b => shopRow(ctx, C, [-0.64, -0.77]).shops(b, [{ c: 'yellow', h: 7.2, roof: 'flat', awn: 'blue', open: 1 }, { c: 'grey', h: 7.2, awn: 'yellow' }]));
  addDet('w493636184', b => shopRow(ctx, C, [0.71, -0.71]).shops(b, [{ c: 'turq', h: 10.5, roof: 'flat', awn: 'green' }, { c: 'green', h: 9.8, roof: 'zinc', awn: 'red' }]));
  addDet('w493636191', b => shopRow(ctx, C, [0.73, -0.68]).shops(b, [{ c: 'green', h: 7.5, roof: 'flat' }, { c: 'white', h: 7.2, roof: 'zinc', awn: 'tile', open: 1 }]));
  yield;
  addDet('w493653190', b => shopRow(ctx, C, [0.03, 1.0]).shops(b, [{ c: 'cream', h: 10.5, roof: 'flat' }, { c: 'yellow', h: 9.8, roof: 'dark', awn: 'tile', open: 1 }]));
  addDet('w493653191', b => shopRow(ctx, C, [-0.01, 1.0]).shops(b, [{ c: 'white', h: 14, roof: 'flat', awn: 'blue', open: 1 }, { c: 'cream', h: 13.3, roof: 'zinc', awn: 'yellow', n: 'WARUNG BAROKAH', sign: 'green', t: 'gold' }, { c: 'cream', h: 14.5, roof: 'dark' }]));
  addDet('w493653247', b => shopRow(ctx, C, [0.0, 1.0]).shops(b, [{ c: 'turq', h: 10.2, roof: 'zinc', awn: 'yellow' }, { c: 'green', h: 10.5, roof: 'dark' }, { c: 'white', h: 9.8, roof: 'flat', awn: 'tile', open: 1 }, { c: 'cream', h: 11.0, roof: 'flat', awn: 'green' }]));
  addDet('w493653248', b => shopRow(ctx, C, [0.0, 1.0]).shops(b, [{ c: 'white', h: 10.2, awn: 'red' }, { c: 'white', h: 10.5, roof: 'zinc', awn: 'blue', open: 1, n: 'MIE ACEH KAFT', sign: 'green', t: 'gold' }, { c: 'turq', h: 9.8, roof: 'flat', awn: 'yellow' }]));
  addDet('w493653251', b => shopRow(ctx, C, [0.0, -1.0]).shops(b, [{ c: 'turq', h: 9.8, roof: 'flat', awn: 'yellow' }, { c: 'green', h: 11.0, roof: 'flat' }, { c: 'white', h: 10.2, roof: 'zinc', awn: 'tile', open: 1 }, { c: 'cream', h: 10.5, roof: 'dark', awn: 'green' }]));
  addDet('w493653252', b => shopRow(ctx, C, [-0.02, -1.0]).shops(b, [{ c: 'white', h: 9.8, roof: 'flat', awn: 'red' }, { c: 'white', h: 11.0, roof: 'flat', awn: 'blue', open: 1 }]));
  addDet('w497105277', b => shopRow(ctx, C, [-0.7, -0.72]).shops(b, [{ c: 'white', h: 9.8, roof: 'flat', awn: 'tile', open: 1, n: 'WARTEG JAYABAHARI', sign: 'blue', t: 'gold' }]));
  addDet('w497105278', b => shopRow(ctx, C, [-0.68, -0.74]).shops(b, [{ c: 'grey', h: 13.3, roof: 'flat', awn: 'yellow' }, { c: 'white', h: 14.5, roof: 'flat', n: 'ALFAMART', sign: 'red' }, { c: 'white', h: 13.7, roof: 'dark', awn: 'tile', open: 1 }]));
  addDet('w501954510', b => shopRow(ctx, C, [-0.96, 0.29]).shops(b, [{ c: 'grey', h: 10.2, roof: 'flat', awn: 'yellow' }, { c: 'white', h: 10.5, roof: 'flat', n: 'ADHIMIX', sign: 'blue' }, { c: 'white', h: 9.8, awn: 'tile', open: 1 }]));
  addDet('w501956153', b => shopRow(ctx, C, [0.05, -1.0]).shops(b, [{ c: 'white', h: 9.8, roof: 'dark', awn: 'red' }, { c: 'white', h: 11.0, roof: 'flat', awn: 'blue', open: 1 }]));
  yield;
  addDet('w497105276', b => shopRow(ctx, C, [-0.72, -0.69]).shops(b, [{ c: 'cream', h: 7.2, awn: 'red' }]));
  addDet('w497538157', b => shopRow(ctx, C, [-0.07, -1.0]).shops(b, [{ c: 'cream', h: 7.5, roof: 'flat', awn: 'green' }, { c: 'cream', h: 7.2, awn: 'red', n: 'AL MUKAROMAH', sign: 'green', t: 'gold' }]));
  addDet('w493636116', b => shopRow(ctx, C, [0.14, -0.99]).shops(b, [{ c: 'white', h: 7.5, roof: 'flat', awn: 'blue', open: 1 }]));
  addDet('w493636145', b => shopRow(ctx, C, [0.72, -0.69]).shops(b, [{ c: 'cream', h: 7.2, roof: 'flat', awn: 'red' }, { c: 'yellow', h: 7.5, roof: 'flat', awn: 'blue', open: 1 }]));
  addDet('w493636160', b => shopRow(ctx, C, [-0.73, -0.68]).shops(b, [{ c: 'turq', h: 10.5, roof: 'zinc', awn: 'green' }, { c: 'green', h: 9.8, roof: 'flat', awn: 'red' }, { c: 'white', h: 11.0, roof: 'flat', awn: 'blue', open: 1 }]));
  addDet('w493636166', b => shopRow(ctx, C, [0.68, 0.73]).shops(b, [{ c: 'white', h: 7.2, roof: 'flat', awn: 'tile', open: 1 }, { c: 'turq', h: 7.5, roof: 'flat', awn: 'green' }]));
  addDet('w493636168', b => shopRow(ctx, C, [0.67, 0.74]).shops(b, [{ c: 'cream', h: 7.2, roof: 'zinc', awn: 'red' }]));
  addDet('w493636189', b => shopRow(ctx, C, [-0.98, -0.17]).shops(b, [{ c: 'grey', h: 9.8, roof: 'zinc', awn: 'yellow' }, { c: 'white', h: 11.0, roof: 'dark' }]));
  addDet('w493653186', b => shopRow(ctx, C, [0.96, -0.29]).shops(b, [{ c: 'green', h: 7.2, roof: 'flat' }, { c: 'white', h: 7.2, roof: 'flat', awn: 'tile', open: 1 }]));
  addDet('w497105281', b => shopRow(ctx, C, [-0.03, -1.0]).shops(b, [{ c: 'green', h: 7.2, roof: 'dark', awn: 'red' }]));
  addDet('w497105284', b => shopRow(ctx, C, [0.0, -1.0]).shops(b, [{ c: 'cream', h: 7.2, roof: 'flat', awn: 'yellow' }, { c: 'cream', h: 7.2 }]));
  addDet('w497105296', b => shopRow(ctx, C, [-0.3, -0.96]).shops(b, [{ c: 'yellow', h: 7.5, awn: 'blue', open: 1 }, { c: 'grey', h: 7.2, roof: 'flat', awn: 'yellow' }]));
  addDet('w497105258', b => colonial(b, { H: 7, rise: 2.6, tile: olive }));
  addDet('w497105259', b => colonial(b, { H: 6.4, rise: 2.4, tile: olive }));

  /* Commercial parking & tent-hire yard on Jl. Jatibaru 14: weathered asphalt lot with 3D stone perimeter kerb, wheel-stops, and side-tucked canopy depot (zero flat brown mud slab!) */
  yield;
  {
    const S = orient([JB.YARD])[0];
    site(asph, ext([S], -0.15, 0.06));
    /* Continuous weathered andesite/concrete perimeter kerb (zero harsh white outline!) + subtle perimeter shrubs along clear yard edges */
    for (const e of edges(S, 3)) {
      const g = outward(e, S);
      const mid = g.P(0, 0);
      if (C.road(...mid) > 1.2 && C.bld(...mid) > 0.8) {
        site(pave, box(g, 0, -0.10, -0.15, e.l + 0.12, 0.27, 0.28));
      }
    }
    const f = frame(-1548, -38, 1.35);
    for (let i = 0; i < 9; i++) {
      const u = -20 + (i % 5) * 5.4, v = i < 5 ? 8 : -7;
      const [x, z] = f.P(u, v);
      if (C.bld(x, z) > 3 && C.road(x, z) > 3) {
        const yaw = f.ry + (i % 3) * 0.06;
        car(x, z, yaw, 0.08, i);
        /* Low concrete parking wheel-stop bar grounded in front of each stall */
        const [wx, wz] = f.P(u, v + (i < 5 ? 1.9 : -1.9));
        if (C.bld(wx, wz) > 1.8 && C.road(wx, wz) > 1.8) site(raw, box(frame(wx, wz, f.ry), 0, 0, 0.05, 1.85, 0.14, 0.22));
      }
    }
    for (const [u, v] of [[14, -4], [20, 2]]) {
      const [x, z] = f.P(u, v);
      if (C.bld(x, z) < 4 || C.road(x, z) < 4) continue;
      for (const a of [-2.4, 2.4]) for (const c of [-2.4, 2.4]) site(steel, cyl(x + a, z + c, 0.06, 2.5, 0.05, 0.05, 5));
      site(tarp, new THREE.ConeGeometry(4.1, 1.4, 4).rotateY(Math.PI / 4).translate(x, 3.26, z));
      /* Stacked folded tent pallets tucked cleanly beneath canopy (never blocking central drive aisle!) */
      site(wood, box(frame(x, z, f.ry), 0, 0, 0.06, 1.8, 0.45, 1.2));
    }
  }
  /* Cleared ground north of Dinas Teknis: dark compacted gravel fill with kerb toe, hoarding, rubble and site cabins */
  {
    const S = orient([JB.CLEARED])[0]; site(mud, ext([S], -0.15, 0.08));
    for (const e of edges(S, 3)) { const g = outward(e, S), n = Math.round(e.l / 4); site(stoneLM, box(g, 0, -0.08, -0.15, e.l + 0.1, 0.28, 0.24)); for (let i = 0; i < n; i++) { const u = -e.l / 2 + (i + 0.5) * e.l / n, p = g.P(u, 0); if (C.road(...p) < 0.6 || C.bld(...p) < 0.6) continue; site(i % 4 ? hoard : white, box(g, u, 0, 0, e.l / n - 0.04, 2.2, 0.08)); site(steel, box(g, u, -0.1, 0, 0.08, 2.3, 0.08)); } }
    const ok = (x, z, r) => C.road(x, z) > r && C.bld(x, z) > r;
    for (let i = 0; i < 12; i++) { const x = -1842 + (i * 37 % 46), z = -324 + (i * 23 % 48), r = 1.1 + (i % 4) * 0.5; if (ok(x, z, r + 1)) site(i % 3 ? mud : raw, new THREE.ConeGeometry(r, r * 0.6, 9).translate(x, 0.1 + r * 0.3, z)); }
    for (let i = 0; i < 5; i++) { const x = -1841, z = -322 + i * 9; if (ok(x, z, 4)) { const h = frame(x, z, Math.PI / 2); site(i & 1 ? white : hoard, box(h, 0, 0, 0.16, 6, 2.5, 2.5)); site(iron, box(h, 1.4, 1.27, 0.2, 0.9, 2, 0.04)); } }
    if (ok(-1814, -300, 6)) { const h = frame(-1814, -300, 0.5); for (const v of [-1.1, 1.1]) site(iron, box(h, 0, v, 0.16, 4, 0.9, 0.6)); site(red, box(h, 0.2, 0, 1.06, 2.8, 1.6, 2.2)); site(iron, box(h, 3.2, 0, 2.4, 4.2, 0.35, 0.35)); site(iron, box(h, 5.2, 0, 0.8, 0.3, 1.8, 0.3)); site(raw, box(h, 5.4, 0, 0.4, 1, 0.6, 1)); }
  }
  /* Streets and alleys */
  if (!isCleanSlateRoadside(ctx)) {
    for (const [x, z, a] of P.streets.hedges) {
      yield;
      const f = frame(x, z, a);
      site(stoneLM, box(f, 0, 0, -0.15, 4.8, 0.42, 1.2));
      for (let k = 0; k < 3; k++) site(hedge, box(f, (k - 1) * 1.5, 0, 0.25, 1.48, 0.55 + (k & 1) * 0.12, 0.95));
    }
    for (const [x, z, a, i] of P.streets.beds) {
      yield;
      bed(frame(x, z, a), 0, 0, 0.2, 4.2, 1.1, i);
    }
    for (const [x, z, a, i] of P.streets.parterres) {
      yield;
      const f = frame(x, z, a);
      bed(f, 0, 0, 0.15, 3.4, 1.4, i);
      if (i % 4 === 1) props.putBenchAndBins(...f.P(0, -2), a, 0.1);
    }
    for (const [x, z, a, i] of P.alley) {
      yield;
      const f = frame(x, z, a);
      switch (i % 5) {
        case 0: pot(x, z, 0.15, i); pot(...f.P(0.8, 0), 0.15, i + 2); break;
        case 1: moto(x, z, a, i % 3); break;
        case 2: site(tarp, cyl(x, z, 0.1, 0.85, 0.28, 0.3, 10)); pot(...f.P(-0.8, 0), 0.15, i); break;
        case 3: site(wood, box(f, 0, 0, 0.1, 1.5, 0.42, 0.4)); break;
        default: site(wood, box(f, 0, 0, 0.5, 1.3, 0.7, 0.6)); for (const u of [-0.55, 0.55]) site(iron, box(f, u, 0, 0.1, 0.06, 2, 0.06)); site(i % 2 ? tarp : red, box(f, 0, 0, 2.05, 1.7, 0.07, 1));
      }
    }
  }
  (ctx.state.EXTRA_TREES ||= []).push(...[...P.streets.trees, ...P.grove].map(([x, z, sp, sc]) => [x, z, sp, sc, 0.9, 2]));
}
