import {
  OLY_Y, OLY_DECK, OLY_LAP, OLY_ROUND_POOL, OLY_ISLAND, OLY_COPING, OLY_PAVILIONS, OLY_COURTS, OLY_BEDS, OLY_PATH, OLY_LOUNGERS, OLY_PITS,
  poolRing, roundPoolRing, laneLines, bedTrees, pathLights,
} from './club-olympus-plan.js';
import { buildFencedTennisCourt, buildBalineseResortPavilion, buildResortPoolDeckFurniture } from './tectonic-grammar.js';
import { tubeBetween } from '../arch/tectonic-kernel.js';

/* THREE.Shape treats a hole correctly only when it winds opposite to its contour. */
const area2 = (r) => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
const ccw = (r) => (area2(r) < 0 ? [...r].reverse() : r);
const cw = (r) => (area2(r) > 0 ? [...r].reverse() : r);

/* Coping-outer rings of both pools, wound opposite to `outer`, to cut the podium mass and roof slab below the basins. */
export function olympusPoolHoles(outer, offR) {
  const flip = area2(outer) > 0 ? cw : ccw;
  return [flip(offR(ccw(poolRing()), OLY_COPING)), flip(offR(ccw(roundPoolRing()), OLY_COPING))];
}

export function buildClubOlympus(ctx, M, fid) {
  const { LMK, LK } = ctx;
  const { frame, box, cyl, ext, hollowParapet, offR, hip } = LK;
  const Y = OLY_Y;
  const pool = ccw(poolRing());
  const round = ccw(roundPoolRing());
  const poolOut = offR(pool, OLY_COPING);
  const roundOut = offR(round, OLY_COPING);

  /* Paving with the two pool cut-outs; the coping fills the gap between cut and water. */
  LMK.put(M.paver, ext([ccw(OLY_DECK), cw(poolOut), cw(roundOut)], Y + 0.02, Y + 0.12), fid);
  for (const [ring, out, depth] of [[pool, poolOut, 1.45], [round, roundOut, 0.75]]) {
    LMK.put(M.coping, ext([out, cw(ring)], Y + 0.02, Y + 0.26), fid);
    LMK.put(M.basin, hollowParapet(ring, Y - depth, Y + 0.02, 0, 0.24), fid);
    LMK.put(M.basin, ext([ring], Y - depth - 0.1, Y - depth), fid);
    /* Submerged underwater turquoise perimeter cove LED lip for authentic resort night glow */
    LMK.put(M.cool, hollowParapet(LK.safeInset(ring, 0.16) || ring, Y - 0.22, Y - 0.10, 0, 0.12), fid);
    LMK.put(M.water, ext([ring], Y + 0.08, Y + 0.15), fid);
  }
  /* Submerged shallow entry steps on the NW lap pool corner + whirlpool jet & teak seat bench at round spa pool */
  {
    const { A, B } = OLY_LAP;
    const ang = Math.atan2(B[1] - A[1], B[0] - A[0]);
    const fSt = frame((A[0] + B[0]) * 0.5, (A[1] + B[1]) * 0.5, ang);
    for (let st = 0; st < 3; st++) {
      LMK.put(M.coping, box(fSt, 0, 0.48 + st * 0.42, Y - 0.28 - st * 0.28, 4.2, 0.24, 0.44), fid);
    }
    const rp = OLY_ROUND_POOL;
    LMK.put(M.steel, cyl(rp.cx, rp.cz, Y - 0.72, 0.88, 0.16, 0.22, 10), fid);
    LMK.put(M.cool, cyl(rp.cx, rp.cz, Y + 0.15, 0.22, 0.34, 0.12, 10), fid);
    /* Sculpted in-pool tropical planter island (VERIFIED z20 satellite step_25_shot_1) */
    const isl = OLY_ISLAND;
    LMK.put(M.basin, cyl(isl.cx, isl.cz, Y - 1.45, 1.72, isl.r + 0.32, isl.r + 0.46, 18), fid);
    LMK.put(M.coping, cyl(isl.cx, isl.cz, Y + 0.22, 0.26, isl.r + 0.12, isl.r + 0.22, 18), fid);
    LMK.put(M.soil, cyl(isl.cx, isl.cz, Y + 0.38, 0.16, isl.r - 0.16, isl.r - 0.16, 16), fid);
    window.__EXTRA_SHRUBS = window.__EXTRA_SHRUBS || [];
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * Math.PI * 2 + 0.4, rr = isl.r * 0.54;
      const isFl = k % 3 === 0;
      window.__EXTRA_SHRUBS.push([
        isl.cx + Math.cos(a) * rr, Y + 0.54, isl.cz + Math.sin(a) * rr,
        a, 0.92, isFl ? 0.78 : 0.95, 0.88,
        ...(isFl ? [0.84, 0.22, 0.26] : [0.14, 0.44, 0.16]),
      ]);
    }
    ctx.state.EXTRA_TREES.push([isl.cx, isl.cz, 3, 0.56, 0.25, 3, Y + 0.54]);
  }
  /* Lap lanes: dark tile strips on the floor with a T at each end. */
  for (const { a, b } of laneLines()) {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const fL = frame((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, ang);
    LMK.put(M.lane, box(fL, 0, 0, Y - 1.45, len, 0.02, 0.26), fid);
    for (const s of [-1, 1]) LMK.put(M.lane, box(fL, s * (len / 2 - 0.13), 0, Y - 1.45, 0.26, 0.02, 1.0), fid);
  }
  /* Steel grab-rail ladders on the lap pool's short edge and at the round pool. */
  {
    const { A, B } = OLY_LAP;
    const ang = Math.atan2(B[1] - A[1], B[0] - A[0]);
    for (const f of [0.22, 0.78]) {
      const x = A[0] + (B[0] - A[0]) * f, z = A[1] + (B[1] - A[1]) * f;
      const fr = frame(x, z, ang);
      for (const s of [-0.3, 0.3]) {
        LMK.put(M.steel, tubeBetween(fr.P3(s, -0.35, Y + 0.26), fr.P3(s, -0.35, Y + 1.05), 0.03, 6), fid);
        LMK.put(M.steel, tubeBetween(fr.P3(s, -0.35, Y + 1.05), fr.P3(s, 0.35, Y + 0.95), 0.03, 6), fid);
        LMK.put(M.steel, tubeBetween(fr.P3(s, 0.35, Y + 0.95), fr.P3(s, 0.35, Y - 0.9), 0.03, 6), fid);
      }
      for (let k = 0; k < 3; k++) LMK.put(M.steel, box(fr, 0, 0.36, Y - 0.2 - k * 0.3, 0.6, 0.04, 0.12), fid);
    }
  }

  /* Planting beds: stone edge, mulch, edge shrubs, layered trees. */
  window.__EXTRA_SHRUBS = window.__EXTRA_SHRUBS || [];
  const hsh = (x, z) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); };
  for (const bed of OLY_BEDS) {
    const ring = ccw(bed.ring);
    LMK.put(M.curb, hollowParapet(ring, Y + 0.08, Y + 0.42, 0, 0.18), fid);
    LMK.put(M.soil, ext([ring], Y + 0.10, Y + 0.30), fid);
    for (const [inset, step, kind] of [[0.7, 1.35, 'edge'], [1.9, 2.2, 'mid']]) {
      const r2 = LK.safeInset(ring, inset);
      for (let i = 0; i < r2.length; i++) {
        const [ax, az] = r2[i], [bx, bz] = r2[(i + 1) % r2.length];
        const L = Math.hypot(bx - ax, bz - az);
        for (let s = step * 0.5; s < L; s += step) {
          const x = ax + (bx - ax) * (s / L), z = az + (bz - az) * (s / L);
          let nearPath = false;
          for (let k = 0; k + 1 < OLY_PATH.pts.length && !nearPath; k++) {
            const [px, pz] = OLY_PATH.pts[k], [qx, qz] = OLY_PATH.pts[k + 1];
            const dx = qx - px, dz = qz - pz, t = Math.max(0, Math.min(1, ((x - px) * dx + (z - pz) * dz) / (dx * dx + dz * dz)));
            nearPath = Math.hypot(x - px - t * dx, z - pz - t * dz) < OLY_PATH.width / 2 + 0.5;
          }
          if (nearPath) continue;
          const h = hsh(x, z);
          const sc = kind === 'edge' ? 0.62 + h * 0.3 : 0.9 + h * 0.5;
          /* Edge: clipped mondo/ophiopogon greens with sparse red ginger; mid: taller heliconia/philodendron mass. */
          const col = kind === 'edge'
            ? (h > 0.86 ? [0.72, 0.14, 0.18] : h > 0.5 ? [0.16, 0.42, 0.15] : [0.22, 0.5, 0.17])
            : (h > 0.8 ? [0.86, 0.46, 0.12] : h > 0.4 ? [0.12, 0.36, 0.13] : [0.3, 0.56, 0.2]);
          window.__EXTRA_SHRUBS.push([x, Y + 0.32, z, h * 6.28, sc * 1.15, sc * (kind === 'edge' ? 0.7 : 1.15), sc * 1.1, ...col]);
        }
      }
    }
  }
  for (const t of bedTrees()) ctx.state.EXTRA_TREES.push([t.x, t.z, t.sp, t.sc, 0.35, 3, Y + 0.3]);
  for (const t of OLY_PITS) {
    LMK.put(M.curb, cyl(t.x, t.z, Y + 0.1, 0.42, 1.25, 1.25, 16), fid);
    LMK.put(M.soil, cyl(t.x, t.z, Y + 0.12, 0.33, 1.05, 1.05, 16), fid);
    ctx.state.EXTRA_TREES.push([t.x, t.z, t.sp, t.sc, 0.35, 3, Y + 0.45]);
  }

  /* Garden path: mitred dark-stone strip on the beds, plus low bollard lights. */
  {
    const P = OLY_PATH.pts, w = OLY_PATH.width / 2;
    const nrm = (i) => {
      const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)];
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      return [-(b[1] - a[1]) / L, (b[0] - a[0]) / L];
    };
    for (let i = 0; i + 1 < P.length; i++) {
      const n0 = nrm(i), n1 = nrm(i + 1);
      const seg = [
        [P[i][0] + n0[0] * w, P[i][1] + n0[1] * w], [P[i + 1][0] + n1[0] * w, P[i + 1][1] + n1[1] * w],
        [P[i + 1][0] - n1[0] * w, P[i + 1][1] - n1[1] * w], [P[i][0] - n0[0] * w, P[i][1] - n0[1] * w],
      ];
      LMK.put(M.path, ext([ccw(seg)], Y + 0.12, Y + 0.34), fid);
    }
    for (const [x, z] of pathLights()) {
      LMK.put(M.dark, cyl(x, z, Y + 0.3, 0.62, 0.08, 0.07, 8), fid);
      LMK.put(M.glow, cyl(x, z, Y + 0.92, 0.1, 0.11, 0.11, 8), fid);
    }
  }

    /* Pavilions (positions and roof colours from the satellite) + warm architectural under-eave resort lighting. */
  for (const p of OLY_PAVILIONS) {
    const fr = frame(p.cx, p.cz, p.a);
    if (p.kind === 'pavilion') {
      buildBalineseResortPavilion(LMK, LK, fr, Y + 0.12, { w: p.w, d: p.d, wallH: 3.5, roofH: p.w > 11 ? 2.9 : 2.4, eaveOver: p.eave },
        { plinth: M.coping, wood: M.wood, glass: M.glass, tile: p.roof === 'beige' ? M.beige : M.terra, ridge: M.ridge }, fid);
      for (const sv of [-1, 1]) LMK.put(M.glow, box(fr, 0, sv * (p.d * 0.5 + 0.35), Y + 3.68, p.w - 1.2, 0.10, 0.14), fid);
      for (const su of [-1, 1]) LMK.put(M.glow, box(fr, su * (p.w * 0.5 + 0.35), 0, Y + 3.68, 0.14, 0.10, p.d - 1.2), fid);
    } else if (p.kind === 'annex') {
      LMK.put(M.coping, box(fr, 0, 0, Y - 0.03, p.w + 1.1, 0.52, p.d + 1.1), fid);
      LMK.put(M.glass, box(fr, 0, 0, Y + 0.48, p.w - 0.8, 3.1, p.d - 0.8), fid);
      for (const su of [-1, 1]) for (const sv of [-1, 1]) LMK.put(M.coping, box(fr, su * (p.w / 2 - 0.3), sv * (p.d / 2 - 0.3), Y + 0.48, 0.6, 3.1, 0.6), fid);
      LMK.put(M.roofDark, box(fr, 0, 0, Y + 3.58, p.w + 0.8, 0.32, p.d + 0.8), fid);
      LMK.put(M.coping, hollowParapet(LK.rect(fr, -p.w / 2 - 0.4, p.w / 2 + 0.4, -p.d / 2 - 0.4, p.d / 2 + 0.4), Y + 3.6, Y + 4.15, 0, 0.22), fid);
    } else {
      /* Open gazebo: stone plinth, four teak posts on stone bases, ring beam, pyramid terracotta roof. */
      const hw = p.w / 2, hd = p.d / 2, yP = Y + 0.12;
      LMK.put(M.coping, box(fr, 0, 0, yP - 0.15, p.w + 1.1, 0.5, p.d + 1.1), fid);
      LMK.put(M.wood, box(fr, 0, 0, yP + 0.35, p.w - 0.4, 0.08, p.d - 0.4), fid);
      for (const su of [-1, 1]) for (const sv of [-1, 1]) {
        LMK.put(M.coping, box(fr, su * (hw - 0.3), sv * (hd - 0.3), yP + 0.35, 0.42, 0.4, 0.42), fid);
        LMK.put(M.wood, box(fr, su * (hw - 0.3), sv * (hd - 0.3), yP + 0.75, 0.24, 2.35, 0.24), fid);
      }
      const yE = yP + 3.1;
      LMK.put(M.wood, hollowParapet(LK.rect(fr, -hw - 0.1, hw + 0.1, -hd - 0.1, hd + 0.1), yE - 0.3, yE, 0, 0.28), fid);
      const e = p.eave;
      LMK.put(M.wood, box(fr, 0, 0, yE - 0.06, p.w + e * 2, 0.08, p.d + e * 2), fid);
      LMK.put(M.terra, hip(fr, -hw - e, hw + e, -hd - e, hd + e, yE, yE + Math.min(p.w, p.d) * 0.48), fid);
      LMK.put(M.ridge, cyl(...fr.P(0, 0), yE + Math.min(p.w, p.d) * 0.48 - 0.05, 0.5, 0.12, 0.05, 8), fid);
      LMK.put(M.cushion, box(fr, 0, 0, yP + 0.43, p.w - 1.4, 0.22, p.d - 1.4), fid);
    }
  }

  /* Courts sit 6 cm proud of the paving so their apron never shares its plane. */
  for (const c of OLY_COURTS) {
    buildFencedTennisCourt(LMK, LK, frame(c.cx, c.cz, c.a), Y + 0.08, { apronW: c.apronW, apronL: c.apronL, fenceH: 3.6, withLights: true },
      { apron: c.surface === 'blue' ? M.courtApron : M.courtGreenApron, court: c.surface === 'blue' ? M.courtBlue : M.courtGreen,
        line: M.line, post: M.dark, mesh: M.mesh, light: M.cool, wood: M.wood }, fid);
  }

  for (const l of OLY_LOUNGERS) {
    const fL = frame(l.cx, l.cz, l.a);
    /* Raised slatted teak deck mat grounding every poolside lounger cluster cleanly */
    LMK.put(M.wood, box(fL, 0, -0.35, Y + 0.12, 3.35, 0.055, 2.75), fid);
    buildResortPoolDeckFurniture(LMK, LK, fL, { kind: 'loungerPair', yDeck: Y + 0.175 },
      { wood: M.wood, cushion: M.cushion, canopy: M.cushion, stone: M.coping, dark: M.dark }, fid);
  }

  /* Poolside resort architectural details: towel/bar cabana pergola beside C1a, outdoor shower columns,
     warm resort bollard lanterns around the pool rim, and slim glass-and-steel safety balustrades. */
  {
    /* Poolside teak towel & refreshment pavilion counter tucked cleanly north-west of C1a */
    const fBar = frame(-652.0, 1085.5, -0.24);
    buildResortPoolDeckFurniture(LMK, LK, fBar, { kind: 'pergola', u: 0, v: 0, yDeck: Y + 0.12, w: 5.8, d: 3.4, h: 2.85 },
      { wood: M.wood, stone: M.coping }, fid);
    LMK.put(M.coping, box(fBar, 0, -0.25, Y + 0.16, 4.4, 1.04, 0.82), fid);
    LMK.put(M.wood, box(fBar, 0, -0.25, Y + 1.20, 4.6, 0.08, 0.96), fid);
    LMK.put(M.glow, box(fBar, 0, 0.15, Y + 1.12, 4.1, 0.07, 0.10), fid);
    for (const su of [-1.5, -0.5, 0.5, 1.5]) {
      LMK.put(M.wood, cyl(...fBar.P(su, 0.72), Y + 0.16, 0.72, 0.18, 0.14, 8), fid);
      LMK.put(M.cushion, cyl(...fBar.P(su, 0.72), Y + 0.88, 0.08, 0.22, 0.22, 8), fid);
    }

    /* Warm architectural resort lanterns illuminating pool deck & pavilion entries at night */
    const deckLanterns = [
      [-682.5, 1100.5], [-673.2, 1094.0], [-662.2, 1094.8], [-648.0, 1102.0],
      [-642.5, 1112.5], [-645.2, 1122.0], [-675.2, 1131.0], [-686.5, 1128.0],
      [-695.2, 1117.0], [-694.0, 1104.0], [-688.5, 1097.2], [-664.0, 1081.0],
      [-646.5, 1084.5], [-636.0, 1097.0], [-623.5, 1088.0], [-623.5, 1075.0],
    ];
    for (const [lx, lz] of deckLanterns) {
      LMK.put(M.coping, cyl(lx, lz, Y + 0.12, 0.24, 0.22, 0.26, 8), fid);
      LMK.put(M.dark, cyl(lx, lz, Y + 0.36, 0.62, 0.10, 0.12, 8), fid);
      LMK.put(M.glow, cyl(lx, lz, Y + 0.96, 0.26, 0.14, 0.14, 8), fid);
      LMK.put(M.dark, cyl(lx, lz, Y + 1.22, 0.08, 0.22, 0.06, 8), fid);
    }

    /* Stainless-steel poolside shower columns near NW lap entry & spa pool */
    for (const [sx, sz, sa] of [[-690.5, 1106.5, 0.4], [-687.2, 1135.2, -0.8]]) {
      const fSh = frame(sx, sz, sa);
      LMK.put(M.coping, box(fSh, 0, 0, Y + 0.12, 1.15, 0.10, 1.15), fid);
      LMK.put(M.steel, cyl(sx, sz, Y + 0.22, 2.25, 0.06, 0.08, 8), fid);
      LMK.put(M.steel, box(fSh, 0, 0.22, Y + 2.38, 0.10, 0.08, 0.48), fid);
      LMK.put(M.steel, cyl(...fSh.P(0, 0.42), Y + 2.28, 0.08, 0.15, 0.06, 10), fid);
    }

    /* Slim dark-steel & laminated glass perimeter balustrade along Club Olympus east/north court edge */
    const balRuns = [
      [[-620.4, 1068.2], [-620.4, 1098.5]],
      [[-664.0, 1068.2], [-648.5, 1068.2]],
      [[-706.8, 1068.2], [-682.5, 1068.2]],
    ];
    for (const [a, b] of balRuns) {
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const fR = frame(a[0], a[1], Math.atan2(b[1] - a[1], b[0] - a[0]));
      LMK.put(M.coping, box(fR, len * 0.5, 0, Y + 0.12, len, 0.18, 0.28), fid);
      LMK.put(M.glass, box(fR, len * 0.5, 0, Y + 0.30, len - 0.12, 1.02, 0.06), fid);
      LMK.put(M.steel, box(fR, len * 0.5, 0, Y + 1.32, len + 0.06, 0.07, 0.11), fid);
      const nP = Math.max(2, Math.round(len / 3.2));
      for (let i = 0; i <= nP; i++) {
        LMK.put(M.dark, box(fR, (i / nP) * len, 0, Y + 0.30, 0.08, 1.04, 0.10), fid);
      }
    }
  }
}
