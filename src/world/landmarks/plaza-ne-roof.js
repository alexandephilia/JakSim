import {
  NE_Y, NE_GARDEN, NE_NORTH_BED, NE_BANDS, NE_ISLANDS, NE_VENTS, NE_BENCHES, NE_ROOFLIGHT, NE_BULKHEADS,
  bandLine, bandRibbon, bandLights, inPoly, distToRing,
} from './plaza-ne-roof-plan.js';
import { buildSpaceframeSkylight, buildResortPoolDeckFurniture } from './tectonic-grammar.js';

const area2 = (r) => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
const ccw = (r) => (area2(r) < 0 ? [...r].reverse() : r);

/* Plaza Indonesia north-east roof garden, roof light and bulkheads; plan and evidence in plaza-ne-roof-plan.js. */
export function buildPlazaNeRoof(ctx, M, fid) {
  const { LMK, LK } = ctx;
  const { frame, box, cyl, ext, hollowParapet } = LK;
  const Y = NE_Y;
  const put = (m, g) => LMK.put(m, g, fid);
  window.__EXTRA_SHRUBS = window.__EXTRA_SHRUBS || [];
  const hsh = (x, z) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); };
  const garden = ccw(NE_GARDEN);

  /* Terracotta field paving on a raised screed, closed by a granite kerb. */
  put(M.paver, ext([garden], Y + 0.02, Y + 0.16));
  put(M.kerb, hollowParapet(garden, Y + 0.02, Y + 0.38, 0, 0.26));

  /* Sinuous pale bands, flush stone inlays slightly proud of the paving so they catch light at grazing angles,
     plus VERIFIED z20 satellite radial zebra-striped travertine paving ribs sweeping off the main wave! */
  for (const b of NE_BANDS) put(M.band, ext([ccw(bandRibbon(b))], Y + 0.14, Y + 0.19));
  {
    const cMain = bandLine(NE_BANDS[0], 1.75);
    for (let i = 2; i < cMain.length - 2; i++) {
      const [px, pz] = cMain[i];
      const [qx, qz] = cMain[i + 1];
      const ang = Math.atan2(qz - pz, qx - px);
      const nx = -Math.sin(ang), nz = Math.cos(ang);
      for (const sgn of [-1, 1]) {
        const rx = px + nx * sgn * 1.35, rz = pz + nz * sgn * 1.35;
        if (!inPoly(rx, rz, NE_GARDEN) || distToRing(rx, rz, NE_GARDEN) < 1.35 || rz <= NE_NORTH_BED.z1 + 0.65) continue;
        if (NE_ISLANDS.some((is) => Math.hypot(rx - is.x, rz - is.z) < is.r + 0.95)) continue;
        if (NE_BENCHES.some((bn) => Math.hypot(rx - bn.cx, rz - bn.cz) < 1.45)) continue;
        put(M.band, box(frame(rx, rz, ang + Math.PI * 0.5), 0, 0, Y + 0.16, 1.35, 0.025, 0.38));
      }
    }
  }

  /* Slim architectural glass & anodized-steel perimeter balustrade seated atop the garden kerb */
  for (let i = 0; i < garden.length; i++) {
    const a = garden[i], b = garden[(i + 1) % garden.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < 1.5) continue;
    const fE = frame(a[0], a[1], Math.atan2(b[1] - a[1], b[0] - a[0]));
    put(M.skylight, box(fE, len * 0.5, 0, Y + 0.38, len - 0.14, 0.92, 0.06));
    put(M.steel, box(fE, len * 0.5, 0, Y + 1.30, len + 0.04, 0.07, 0.10));
    const nP = Math.max(2, Math.round(len / 3.4));
    for (let k = 0; k <= nP; k++) put(M.dark, box(fE, (k / nP) * len, 0, Y + 0.38, 0.08, 0.94, 0.09));
  }

  /* VERIFIED z20 satellite (step_23_shot_1): neat row of dark-steel & stone square vent/planter pedestals along north terrace rim */
  for (let x = -606.0; x <= -560.0; x += 4.6) {
    if (NE_ISLANDS.some((is) => Math.hypot(x - is.x, 1048.3 - is.z) < is.r + 0.7)) continue;
    if (NE_BENCHES.some((bn) => Math.hypot(x - bn.cx, 1048.3 - bn.cz) < 1.4)) continue;
    const fPed = frame(x, 1048.2, 0);
    put(M.kerb, box(fPed, 0, 0, Y + 0.16, 0.95, 0.62, 0.78));
    put(M.dark, box(fPed, 0, 0, Y + 0.78, 0.82, 0.12, 0.65));
  }

  /* VERIFIED z20 satellite (step_23_shot_1): SE glass-and-teak outdoor terrace lounge pergola facing Thamrin */
  {
    const fPerg = frame(-569.5, 1057.2, 0);
    buildResortPoolDeckFurniture(LMK, LK, fPerg, { kind: 'pergola', u: 0, v: 0, yDeck: Y + 0.16, w: 18.0, d: 2.0, h: 2.75 },
      { wood: M.wood, stone: M.kerb }, fid);
    put(M.glow, box(fPerg, 0, 0, Y + 2.72, 17.2, 0.08, 0.14));
  }

  /* North planting strip: kerbed bed, clipped hedge line and a loose layer of taller foliage. */
  {
    const { x0, x1, z0, z1 } = NE_NORTH_BED;
    const bed = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
    put(M.kerb, hollowParapet(ccw(bed), Y + 0.14, Y + 0.52, 0, 0.18));
    put(M.soil, ext([ccw(bed)], Y + 0.16, Y + 0.42));
    for (let x = x0 + 0.7; x < x1 - 0.4; x += 1.25) {
      const h = hsh(x, z0);
      window.__EXTRA_SHRUBS.push([x, Y + 0.44, (z0 + z1) / 2 + (h - 0.5) * 0.5, h * 6.28, 0.95, 0.62, 0.8,
        ...(h > 0.82 ? [0.66, 0.2, 0.32] : [0.2, 0.44, 0.17])]);
    }
    for (let x = x0 + 1.6; x < x1 - 1.0; x += 3.1) {
      const h = hsh(x, z1);
      window.__EXTRA_SHRUBS.push([x, Y + 0.44, z0 + 0.75, h * 6.28, 1.0 + h * 0.4, 1.25 + h * 0.5, 1.0, ...(h > 0.6 ? [0.12, 0.34, 0.14] : [0.32, 0.52, 0.18])]);
    }
  }

  /* Raised round lawn islands: stone ring, turf, a skirt of low shrubs and one small canopy tree. */
  for (const i of NE_ISLANDS) {
    put(M.kerb, cyl(i.x, i.z, Y + 0.14, 0.42, i.r, i.r, 24));
    put(M.lawn, cyl(i.x, i.z, Y + 0.16, 0.41, i.r - 0.16, i.r - 0.16, 24));
    const n = Math.max(5, Math.round(i.r * 4));
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + hsh(i.x, i.z) * 2, rr = i.r - 0.42, h = hsh(i.x + k, i.z - k);
      window.__EXTRA_SHRUBS.push([i.x + Math.cos(a) * rr, Y + 0.57, i.z + Math.sin(a) * rr, h * 6.28, 0.5 + h * 0.2, 0.42 + h * 0.2, 0.5 + h * 0.2,
        ...(h > 0.75 ? [0.86, 0.66, 0.16] : h > 0.4 ? [0.2, 0.46, 0.18] : [0.42, 0.58, 0.22])]);
    }
    ctx.state.EXTRA_TREES.push([i.x, i.z, i.sp, i.sc, 0.35, 3, Y + 0.57]);
  }

  /* Louvred intake housings: plinth, steel body with stacked blade louvres, overhanging cap. */
  for (const v of NE_VENTS) {
    const f = frame(v.cx, v.cz, 0);
    put(M.kerb, box(f, 0, 0, Y + 0.16, v.w + 0.2, 0.18, v.d + 0.2));
    put(M.dark, box(f, 0, 0, Y + 0.34, v.w - 0.1, v.h - 0.2, v.d - 0.1));
    for (let k = 0; k < 5; k++) {
      const y = Y + 0.46 + k * ((v.h - 0.45) / 5);
      for (const s of [-1, 1]) put(M.steel, box(f, 0, s * (v.d / 2 - 0.02), y, v.w - 0.06, 0.05, 0.12));
    }
    put(M.steel, box(f, 0, 0, Y + 0.14 + v.h, v.w + 0.16, 0.08, v.d + 0.16));
  }

  /* Benches: teak slat seat on two stone blocks. */
  for (const bn of NE_BENCHES) {
    const f = frame(bn.cx, bn.cz, bn.a);
    for (const s of [-0.62, 0.62]) put(M.kerb, box(f, s, 0, Y + 0.16, 0.26, 0.3, 0.5));
    for (let k = 0; k < 4; k++) put(M.wood, box(f, 0, -0.21 + k * 0.14, Y + 0.46, 1.9, 0.05, 0.11));
  }

  /* Bollard lights beside the bands. */
  for (const [x, z] of bandLights()) {
    put(M.dark, cyl(x, z, Y + 0.16, 0.72, 0.07, 0.08, 8));
    put(M.glow, cyl(x, z, Y + 0.72, 0.12, 0.09, 0.09, 8));
    put(M.dark, cyl(x, z, Y + 0.84, 0.05, 0.12, 0.12, 8));
  }

  /* East of the garden: low-pitched gridded roof light and two rendered bulkheads with doors and roof caps. */
  buildSpaceframeSkylight(LMK, LK, {
    kind: 'pitched', cx: NE_ROOFLIGHT.cx, cz: NE_ROOFLIGHT.cz, yRoof: Y + 0.06, ang: NE_ROOFLIGHT.a,
    len: NE_ROOFLIGHT.len, span: NE_ROOFLIGHT.span, rise: 0.95, curbH: 0.6, nRibs: 7,
  }, { curb: M.kerb, frame: M.steel, glass: M.skylight, glow: M.glow }, fid);
  for (const b of NE_BULKHEADS) {
    const f = frame(b.cx, b.cz, 0);
    put(M.wall, box(f, 0, 0, Y - 0.1, b.w, b.h + 0.1, b.d));
    put(M.kerb, box(f, 0, 0, Y + b.h, b.w + 0.3, 0.16, b.d + 0.3));
    put(M.dark, box(f, -b.w / 2 - 0.005, 0, Y + 0.06, 0.12, 2.15, 1.0));
    put(M.steel, box(f, -b.w / 2 - 0.36, 0, Y + 2.3, 0.7, 0.06, 1.5));
    for (let k = 0; k < 3; k++) put(M.dark, box(f, (k - 1) * 1.1, b.d / 2 + 0.005, Y + b.h - 0.9, 0.7, 0.45, 0.06));
  }
}
