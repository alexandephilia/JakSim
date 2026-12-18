import * as THREE from 'three';
import { pointInRing } from '../arch/tectonic-kernel.js';
import { put3DText } from './text-3d.js';
import { TC_NORTH_FORECOURT, TC_SE_FORECOURT } from './thamrin-city-arrival.js';

// Public frontage opposite / in front of Thamrin City: SDN Kebon Kacang 01
// (Jl. Kebon Kacang Raya No. 48, NPSN 20104586) and the pedestrian
// thresholds of the north drop-off, the southeast rotunda planter and the
// south ruko row. Identity, sign board and the two emblems follow the
// June 2026 public documentation noted in the showcase curation; exact
// placement on the mapped footprint is interpretation, not a survey.
export const TC_SCHOOL_ID = 'w155106895';

const EMBED = -0.15; // PLINTH_EMBED_Y convention

export function buildTcSchoolExterior(ctx, b, m, logoMat) {
  const { LK, LMK } = ctx, { fid, ring, cx, cz } = b;
  const put = (mat, g) => LMK.put(mat, g, fid, { keepMacro: true });
  const inset = d => LK.safeInset(ring, d);
  const H = 8.6; // two teaching floors under the tile roof (curation h 10)

  put(m.stone, LK.ext([inset(0.10)], EMBED, 0.55));            // plinth
  put(m.schoolWall, LK.ext([inset(0.30)], 0.55, H));           // stucco mass
  put(m.schoolTrim, LK.ext([inset(0.20)], 4.32, 4.62));        // floor band
  put(m.schoolTrim, LK.ext([inset(0.16)], H - 0.34, H));       // eaves band
  put(m.clay, LK.polyLimasan(inset(0.18), H, 1.85, 0.42, 4.6, 4));

  // Classroom windows on every mapped elevation: cream reveal frame,
  // recessed school glass, teal sill. Offsets keep faces non-coplanar
  // with the inset wall (same convention as buildTcOppositeHouse).
  let front = null;
  for (const e of LK.edges(ring, 4.8)) {
    const p = e.fr.P(e.l / 2, 0.26), side = pointInRing(p[0], p[1], ring) ? -1 : 1;
    const nx = -side * e.fr.v[0], nz = -side * e.fr.v[1]; // outward normal
    if (nz > 0.55 && (!front || e.l > front.e.l)) front = { e, side, nx, nz };
    const n = Math.max(1, Math.round(e.l / 4.4));
    for (let j = 0; j < n; j++) for (const yF of [1.35, 5.15]) {
      const u = e.l * (j + 0.5) / n, w = Math.min(2.6, e.l / n * 0.62);
      put(m.cream, LK.box(e.fr, u, -side * 0.235, yF - 0.16, w + 0.28, 1.86, 0.17));
      put(m.schoolGlass, LK.box(e.fr, u, -side * 0.145, yF, w, 1.54, 0.08));
      for (const t of [-0.33, 0, 0.33])
        put(m.cream, LK.box(e.fr, u + w * t, -side * 0.095, yF, 0.05, 1.54, 0.06));
      put(m.schoolTrim, LK.box(e.fr, u, -side * 0.20, yF - 0.30, w + 0.34, 0.14, 0.30));
    }
  }
  if (!front) return;
  const { e, side, nx, nz } = front, mid = e.l / 2;

  // Entrance porch on the street elevation: steps, paired teal piers,
  // flat canopy, glazed double door set into the wall face.
  put(m.lightG, LK.box(e.fr, mid, -side * 1.05, EMBED, 5.6, 0.32, 2.1));
  put(m.lightG, LK.box(e.fr, mid, -side * 0.78, 0.17, 4.6, 0.30, 1.55));
  put(m.schoolGlass, LK.box(e.fr, mid, -side * 0.16, 0.47, 2.9, 2.85, 0.10));
  for (const du of [-1.45, 0, 1.45])
    put(m.schoolTrim, LK.box(e.fr, mid + du, -side * 0.10, 0.47, 0.10, 2.85, 0.08));
  for (const du of [-2.35, 2.35])
    put(m.schoolTrim, LK.box(e.fr, mid + du, -side * 1.28, 0.47, 0.34, 3.05, 0.34));
  put(m.cream, LK.box(e.fr, mid, -side * 0.85, 3.52, 5.9, 0.30, 2.15));
  put(m.schoolTrim, LK.box(e.fr, mid, -side * 1.86, 3.52, 5.9, 0.42, 0.14));

  // Sign board above the porch with raised lettering, flanked by the two
  // documented emblems (Tut Wuri Handayani + DKI Jakarta) on cream plaques.
  const boardY = 6.55, boardW = Math.min(12.5, e.l * 0.72);
  put(m.cream, LK.box(e.fr, mid, -side * 0.34, boardY, boardW, 1.55, 0.22));
  put(m.schoolTrim, LK.box(e.fr, mid, -side * 0.40, boardY + 1.55, boardW, 0.14, 0.30));
  const [tx, tz] = e.fr.P(mid, -side * 0.47);
  put3DText(LMK, m.schoolInk, 'SDN KEBON KACANG 01', tx, boardY + 0.34, tz,
    nx, nz, 0.86, 0.10, fid, 0.10, 0.05);
  if (typeof logoMat === 'function') {
    const yaw = Math.atan2(nx, nz);
    [['tut-wuri-handayani', -1], ['dki-jakarta', 1]].forEach(([id, sgn]) => {
      const u = mid + sgn * (boardW / 2 + 1.15);
      if (u < 1.0 || u > e.l - 1.0) return;
      put(m.cream, LK.box(e.fr, u, -side * 0.30, boardY - 0.05, 1.7, 1.7, 0.18));
      const [px, pz] = e.fr.P(u, -side * 0.42);
      const g = new THREE.PlaneGeometry(1.45, 1.45).rotateY(yaw)
        .translate(px, boardY + 0.80, pz);
      put(logoMat(id), g);
    });
  }

  // Low front fence with a gate gap at the porch axis, teal-capped piers,
  // and the upacara flagpole just inside the gate.
  for (const [u0, u1] of [[0.4, mid - 2.6], [mid + 2.6, e.l - 0.4]]) {
    if (u1 - u0 < 1.2) continue;
    put(m.stone, LK.box(e.fr, (u0 + u1) / 2, -side * 0.55, EMBED, u1 - u0, 0.55, 0.28));
    put(m.iron, LK.box(e.fr, (u0 + u1) / 2, -side * 0.55, 1.42, u1 - u0, 0.07, 0.07));
    for (let u = u0 + 0.3; u < u1; u += 0.55)
      put(m.iron, LK.box(e.fr, u, -side * 0.55, 0.40, 0.045, 1.05, 0.045));
  }
  for (const du of [-2.6, 2.6]) {
    put(m.schoolWall, LK.box(e.fr, mid + du, -side * 0.55, EMBED, 0.52, 1.95, 0.52));
    put(m.schoolTrim, LK.box(e.fr, mid + du, -side * 0.55, 1.80, 0.66, 0.16, 0.66));
  }
  const [fx, fz] = e.fr.P(mid + 3.6, side * 2.6);
  if (pointInRing(fx, fz, ring)) {
    put(m.stone, LK.cyl(fx, fz, EMBED, 0.55, 0.42, 0.34, 8));
    put(m.iron, LK.cyl(fx, fz, 0.40, 7.6, 0.055, 0.04, 6));
    const ff = LK.frame(fx, fz, Math.atan2(nz, nx));
    put(m.red, LK.box(ff, 0.62, 0, 7.28, 1.24, 0.34, 0.03));
    put(m.tm, LK.box(ff, 0.62, 0, 6.94, 1.24, 0.34, 0.03));
  }
  if (ctx.FT?.[fid]) Object.assign(ctx.FT[fid], {
    top: H + 1.9, hTxt: '10 m (SDN Kebon Kacang 01)',
    hSrc: 'SDN Kebon Kacang 01 (NPSN 20104586), Jl. Kebon Kacang Raya No. 48. Papan nama dan dua lambang dari dokumentasi publik Juni 2026; penempatan tampak interpretasi.',
  });
}

// Pedestrian thresholds where the public realm meets the superblock.
// Ground pieces sit at staggered heights (0.05..0.20) so no two paved
// surfaces are coplanar; all are keepMacro ground, fid -1.
export function buildTcPublicThresholds(ctx, m) {
  const { LK, LMK } = ctx;
  const put = (mat, g) => LMK.put(mat, g, -1, { keepMacro: true });
  const shrubs = [];

  // North drop-off threshold in front of the skylight arcade: granite
  // apron, two shallow steps up toward the lobby axis, tactile strip,
  // bollard row with a centre drive gap, planter cheeks on both flanks.
  {
    const q = TC_NORTH_FORECOURT, f = LK.frame(q.x, q.z, q.a);
    put(m.lightG, LK.box(f, 0, -24.5, 0.045, 47, 0.13, 11.5));
    put(m.paver, LK.box(f, 0, -24.5, 0.175, 45.4, 0.035, 10.1));
    put(m.ochre, LK.box(f, 0, -27.6, 0.21, 30, 0.03, 0.42)); // tactile line
    for (let i = 0; i < 2; i++)
      put(m.lightG, LK.box(f, 0, -19.6 + i * 0.85, 0.175 + i * 0.16, 17 - i * 1.6, 0.16, 0.85));
    for (let u = -22; u <= 22.01; u += 2.75) {
      if (Math.abs(u) < 5.6) continue; // keep the porte-cochère mouth open
      const [bx, bz] = f.P(u, -29.6);
      put(m.iron, LK.cyl(bx, bz, 0.17, 0.82, 0.11, 0.11, 8));
      put(m.tm, LK.cyl(bx, bz, 0.88, 0.10, 0.115, 0.115, 8));
    }
    for (const sgn of [-1, 1]) {
      put(m.stone, LK.box(f, sgn * 19.5, -21.5, 0.17, 7.5, 0.52, 1.7));
      put(m.leaf, LK.box(f, sgn * 19.5, -21.5, 0.69, 7.3, 0.10, 1.5));
      for (let i = 0; i < 7; i++) {
        const [sx, sz] = f.P(sgn * 19.5 - 3 + i, -21.5);
        shrubs.push([sx, 0.79, sz, i * 0.7, 0.95, 0.6 + (i % 3) * 0.07, 0.9,
          0.20, 0.48, 0.16, i % 4 ? 'shrub' : 'shrubPucuk']);
      }
      const [lx, lz] = f.P(sgn * 13.5, -28.8);
      put(m.iron, LK.cyl(lx, lz, 0.17, 5.6, 0.09, 0.06, 7));
      put(m.tm, LK.box(f, sgn * 13.5, -28.8, 5.77, 0.85, 0.16, 0.34));
    }
  }

  // Southeast rotunda threshold: bollards and lamps on the existing
  // planter apron arc (no new slab toward Jl. Teluk Betung), centre gap
  // aligned with the wordmark / entrance axis.
  {
    const q = TC_SE_FORECOURT, f = LK.frame(q.x, q.z, q.a);
    for (let i = -8; i <= 8; i++) {
      if (Math.abs(i) < 2) continue;
      const t = i * 0.062, [bx, bz] = f.P(Math.sin(t) * 24.55, Math.cos(t) * 24.55);
      put(m.iron, LK.cyl(bx, bz, 0.18, 0.82, 0.11, 0.11, 8));
      put(m.tm, LK.cyl(bx, bz, 0.89, 0.10, 0.115, 0.115, 8));
    }
    for (const sgn of [-1, 1]) {
      const t = sgn * 0.34, [lx, lz] = f.P(Math.sin(t) * 23.9, Math.cos(t) * 23.9);
      put(m.iron, LK.cyl(lx, lz, 0.18, 5.4, 0.09, 0.06, 7));
      const lf = LK.frame(lx, lz, q.a + t);
      put(m.tm, LK.box(lf, 0, 0, 5.58, 0.85, 0.16, 0.34));
    }
  }

  // South ruko-row threshold: narrow granite walkway and tactile strip
  // between the shopfronts and Jl. Teluk Betung, sparse bollards.
  {
    const f = LK.frame(-1202, 1325.6, 0.012);
    put(m.lightG, LK.box(f, 0, 0, 0.05, 68, 0.12, 1.7));
    put(m.ochre, LK.box(f, 0, 0.42, 0.17, 66, 0.03, 0.38));
    for (let u = -32; u <= 32.01; u += 8) {
      const [bx, bz] = f.P(u, 0.78);
      put(m.iron, LK.cyl(bx, bz, 0.16, 0.78, 0.10, 0.10, 8));
    }
  }

  if (shrubs.length) {
    if (ctx.streetStreamer?.enqueueShrubs) ctx.streetStreamer.enqueueShrubs('tc-threshold-hedge', shrubs);
    else ((globalThis.window ?? globalThis).__EXTRA_SHRUBS ??= []).push(...shrubs);
  }
}
