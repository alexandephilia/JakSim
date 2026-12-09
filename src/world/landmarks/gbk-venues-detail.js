import * as THREE from 'three';
import {
  PLINTH_EMBED_Y,
  dominantWallAngle,
  tubeBetween,
} from '../arch/tectonic-kernel.js';
import { put3DText } from './text-3d.js';
import { isOutsideSugbkSibling } from './gbk-precinct-plan.js';

/**
 * GELORA BUNG KARNO (GBK) MAJOR WEST/SW SPORTS VENUES — CURVED ARCHITECTURAL UPGRADE
 * ----------------------------------------------------------------------------------
 * Replaces ONLY the 4 primitive legacy venue shells via stage1-south.js override hook
 * without modifying sibling-owned `senayan-gbk-dpr.js`, `sugbk-plan.js`, or `r9474954`:
 *   1) Stadion Madya GBK (`r10398135`): true stadium-oval 8-lane 400 m track + white lane lines,
 *      NW sprint chute, striped FIFA pitch + 3D goals, twin upward-curving ribbed cantilevered
 *      truss roofs over white colonnade + dark louver facade, 10-tier crimson/charcoal/white
 *      mosaic seating bowl, west VIP skybox, 4 steel lattice floodlight towers & maroon monument sign.
 *   2) Tennis Indoor Stadium GBK (`w153303501`): smooth 36-pt squircle plan (ZERO cube corners!),
 *      curved granite entry steps, recessed dark curtain-wall lobby, cantilevered vertical fluted
 *      Utomodeck metal drum (72 ribs), multi-tier curved squircle standing-seam ribbed dome +
 *      raised squircle acoustic lantern & green GBK monument sign.
 *   3) Stadion Tenis Outdoor / Center Court (`r20307851`): 4-sided modernist concrete colonnade
 *      open bowl with chamfered open corner gaps, monumental exterior concrete staircases,
 *      8-tier dark-green/charcoal seating bowl, west VIP commentary gallery, olive-green apron
 *      + 2 sky-blue hard courts + umpire chairs, 4 corner lattice floodlights & green monument sign.
 *   4) Stadion Baseball GBK (`w679209750`): angled L/V-shaped cantilevered ribbed steel roof
 *      with 16 exposed truss ribs, dark recessed rear concourse + white structural piers,
 *      stepped concrete grandstand, elevated glass press box, 1st/3rd baseline dugouts,
 *      dark-green outfield wall + digital scoreboard, 2 bullpen/batting cages & 6 floodlights.
 *
 * Zero `Math.random()`; zero new literal `patch()` keys; strictly outside SUGBK sibling ellipse.
 */

export const OVERRIDDEN_GBK_VENUE_IDS = new Set([
  'r10398135',
  'w153303501',
  'r20307851',
  'w679209750',
]);

function rectFromRing(ring, frameFn) {
  let ang = dominantWallAngle(ring);
  let cx = 0, cz = 0;
  for (let i = 0; i < ring.length; i++) { cx += ring[i][0]; cz += ring[i][1]; }
  cx /= ring.length; cz /= ring.length;
  const project = (a) => {
    const ux = Math.cos(a), uz = Math.sin(a), vx = -uz, vz = ux;
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (let i = 0; i < ring.length; i++) {
      const dx = ring[i][0] - cx, dz = ring[i][1] - cz;
      const u = dx * ux + dz * uz, v = dx * vx + dz * vz;
      if (u < u0) u0 = u; if (u > u1) u1 = u;
      if (v < v0) v0 = v; if (v > v1) v1 = v;
    }
    return { ux, uz, vx, vz, u0, u1, v0, v1, L: u1 - u0, W: v1 - v0 };
  };
  let p = project(ang);
  if (p.W > p.L) {
    ang += Math.PI * 0.5;
    p = project(ang);
  }
  const midU = (p.u0 + p.u1) * 0.5, midV = (p.v0 + p.v1) * 0.5;
  const ox = cx + p.ux * midU + p.vx * midV;
  const oz = cz + p.uz * midU + p.vz * midV;
  return { fr: frameFn(ox, oz, ang), ang, cx: ox, cz: oz, L: p.L, W: p.W, hL: p.L * 0.5, hW: p.W * 0.5 };
}

/** Generate a smooth closed rounded stadium-oval ring (straight halfS + semicircular ends of radius r). */
function stadiumOvalRing(fr, halfS, r, endSegs = 20) {
  const pts = [];
  for (let i = 0; i <= endSegs; i++) {
    const th = -Math.PI * 0.5 + (i / endSegs) * Math.PI;
    pts.push(fr.P(halfS + Math.cos(th) * r, Math.sin(th) * r));
  }
  for (let i = 0; i <= endSegs; i++) {
    const th = Math.PI * 0.5 + (i / endSegs) * Math.PI;
    pts.push(fr.P(-halfS + Math.cos(th) * r, Math.sin(th) * r));
  }
  return pts;
}

/** Generate a smooth squircle (superellipse |u/a|^n + |v/b|^n = 1) ring in world coords. */
function squircleRing(fr, a, b, n = 4.4, segs = 36) {
  const pts = [];
  const exp = 2 / n;
  for (let i = 0; i < segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    const ct = Math.cos(th), st = Math.sin(th);
    const u = Math.sign(ct) * Math.pow(Math.abs(ct), exp) * a;
    const v = Math.sign(st) * Math.pow(Math.abs(st), exp) * b;
    pts.push(fr.P(u, v));
  }
  return pts;
}

/**
 * Smooth lofted double-curved squircle dome BufferGeometry (zero wedding-cake steps!).
 * Generates outward-facing CCW triangles with smooth vertex normals + UVs compatible with LMK.flush().
 */
function buildSmoothSquircleDomeGeo(fr, a, b, yBase, domeH, nPow = 4.2, segs = 40, rings = 10) {
  const cols = segs + 1;
  const rows = rings + 1;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let r = 0; r < rows; r++) {
    const t = r / rings;
    const sc = 0.28 + 0.72 * Math.cos(t * Math.PI * 0.5);
    const y = yBase + domeH * Math.pow(Math.sin(t * Math.PI * 0.5), 0.82);
    const curPow = nPow - t * 0.45;
    const exp = 2 / curPow;
    for (let i = 0; i < cols; i++) {
      const th = (i / segs) * Math.PI * 2;
      const ct = Math.cos(th), st = Math.sin(th);
      const u = Math.sign(ct) * Math.pow(Math.abs(ct), exp) * a * sc;
      const v = Math.sign(st) * Math.pow(Math.abs(st), exp) * b * sc;
      const [wx, wz] = fr.P(u, v);
      positions.push(wx, y, wz);
      uvs.push(i / segs, t);
    }
  }
  for (let r = 0; r < rings; r++) {
    for (let i = 0; i < segs; i++) {
      const i00 = r * cols + i;
      const i01 = r * cols + (i + 1);
      const i10 = (r + 1) * cols + i;
      const i11 = (r + 1) * cols + (i + 1);
      // Outward (+radial, +Y) CCW winding verified via (p10 - p00) x (p01 - p00)
      indices.push(i00, i10, i01);
      indices.push(i10, i11, i01);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function initGbkVenuesDetail(ctx) {
  const { frame, safeInset } = ctx.LK;
  const {
    LMK, REC, archGlassPBR, archSolidPBR, box, cyl, edges, ext, getB, orient, pts2,
  } = ctx;
  const EXTRA_TREES = (ctx.state ||= {}).EXTRA_TREES ||= [];
  const EXTRA_SHRUBS = typeof window !== 'undefined' ? (window.__EXTRA_SHRUBS ||= []) : [];

  /* Shared PBR Materials (ZERO new literal patch() keys!) */
  const matWhite      = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xf3f2ec, roughness: 0.40, metalness: 0.05 }), 'gbvWht',  { scale: 0.34, wetK: 0.16 });
  const matOffWhite   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe7e5dc, roughness: 0.46, metalness: 0.05 }), 'gbvOWht', { scale: 0.36, wetK: 0.18 });
  const matMetalRib   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xd0d4d8, roughness: 0.32, metalness: 0.54 }), 'gbvMtl',  { scale: 0.32, wetK: 0.14 });
  const matSilverDome = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xdde1e5, roughness: 0.30, metalness: 0.42 }), 'gbvSlv',  { scale: 0.30, wetK: 0.14 });
  const matGraniteLt  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xc5c6c2, roughness: 0.66, metalness: 0.04 }), 'gbvGrL',  { scale: 0.44, wetK: 0.24 });
  const matGraniteDk  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x565b62, roughness: 0.70, metalness: 0.05 }), 'gbvGrD',  { scale: 0.46, wetK: 0.26 });
  const matCharcoal   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x22262d, roughness: 0.42, metalness: 0.48 }), 'gbvChr',  { scale: 0.36, wetK: 0.18 });
  const matSteelDark  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x39404a, roughness: 0.44, metalness: 0.52 }), 'gbvStl',  { scale: 0.38, wetK: 0.18 });
  const matTrackRed   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xa44a38, roughness: 0.74, metalness: 0.02 }), 'gbvTrk',  { scale: 0.40, wetK: 0.24 });
  const matSandPit    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xd8c398, roughness: 0.86, metalness: 0.01 }), 'gbvSnd',  { scale: 0.44, wetK: 0.26 });
  const matTurfA      = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x377935, roughness: 0.86, metalness: 0.01 }), 'gbvTfA',  { scale: 0.38, wetK: 0.24 });
  const matTurfB      = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x2c682c, roughness: 0.86, metalness: 0.01 }), 'gbvTfB',  { scale: 0.38, wetK: 0.24 });
  const matSeatRed    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xc22a2e, roughness: 0.52, metalness: 0.06 }), 'gbvStR',  { scale: 0.40, wetK: 0.20 });
  const matSeatWhite  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe6e8eb, roughness: 0.52, metalness: 0.05 }), 'gbvStW',  { scale: 0.40, wetK: 0.20 });
  const matBowlGreen  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1b3a2c, roughness: 0.62, metalness: 0.08 }), 'gbvBlG',  { scale: 0.42, wetK: 0.22 });
  const matOliveCourt = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x456b4d, roughness: 0.72, metalness: 0.02 }), 'gbvOlv',  { scale: 0.42, wetK: 0.24 });
  const matSkyCourt   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x2467a6, roughness: 0.70, metalness: 0.02 }), 'gbvSky',  { scale: 0.42, wetK: 0.24 });
  const matOutfieldW  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1c4a32, roughness: 0.68, metalness: 0.06 }), 'gbvOfW',  { scale: 0.40, wetK: 0.22 });
  const matMaroon     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x6e1e2b, roughness: 0.42, metalness: 0.14 }), 'gbvMrn',  { scale: 0.36, wetK: 0.18 });
  const matGbkGreen   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x237a3b, roughness: 0.40, metalness: 0.14 }), 'gbvGrn',  { scale: 0.36, wetK: 0.18 });
  const matHedge      = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x225a27, roughness: 0.84, metalness: 0.01 }), 'gbvHdg',  { scale: 0.48, wetK: 0.24 });
  const matTeak       = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x7d5536, roughness: 0.62, metalness: 0.05 }), 'gbvTek',  { scale: 0.36, wetK: 0.24 });
  const matDarkGlass  = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x20313d, roughness: 0.10, metalness: 0.46 }), 'gbvDGl',  { tint: 0.18 });
  const matWarmLed    = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0xfff0c8, emissive: new THREE.Color(0xffc15a), emissiveIntensity: 1.18, roughness: 0.24, metalness: 0.06,
  }), 'gbvWLd', { scale: 0.30, wetK: 0.08 });
  const matFloodLed   = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0xf4f8ff, emissive: new THREE.Color(0xe6f1ff), emissiveIntensity: 1.30, roughness: 0.22, metalness: 0.08,
  }), 'gbvFLd', { scale: 0.30, wetK: 0.08 });
  const matScoreLed   = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0x1a2836, emissive: new THREE.Color(0x52c2ff), emissiveIntensity: 0.55, roughness: 0.26, metalness: 0.18,
  }), 'gbvSLd', { scale: 0.32, wetK: 0.10 });

  const putSafeTree = (x, z, sp = 8, sc = 0.86) => {
    if (!isOutsideSugbkSibling(x, z, 4.0)) return;
    EXTRA_TREES.push([x, z, sp, sc, 1.0, 2]);
  };
  const putShrub = (x, z, sc = 0.85, y0 = 0.20) => {
    if (!isOutsideSugbkSibling(x, z, 2.5)) return;
    EXTRA_SHRUBS.push([x, y0, z, ((x * 0.29 + z * 0.19) % 6.28), sc, sc * 0.78, sc, 0.15, 0.46, 0.17]);
  };

  /** Sculpted 4-leg tapered steel lattice stadium floodlight tower + multi-lamp head bank. */
  const putLatticeFloodTower = (x, z, baseY, h, aimYaw, headW = 4.6, fid = -1) => {
    if (!isOutsideSugbkSibling(x, z, 3.0)) return;
    const ft = frame(x, z, aimYaw);
    // Grounded concrete footing
    LMK.put(matGraniteDk, box(ft, 0, 0, Math.min(PLINTH_EMBED_Y, baseY), 2.4, Math.max(0.55, baseY + 0.55), 2.4), fid);
    const r0 = 0.85, r1 = 0.34, topY = baseY + h;
    const legs = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (const [su, sv] of legs) {
      const [bx, bz] = ft.P(su * r0, sv * r0);
      const [tx, tz] = ft.P(su * r1, sv * r1);
      LMK.put(matSteelDark, tubeBetween(new THREE.Vector3(bx, baseY, bz), new THREE.Vector3(tx, topY, tz), 0.10, 6), fid);
    }
    // Horizontal collar rings & cross-bracing every ~6.5 m
    const tiers = Math.max(3, Math.round(h / 6.5));
    for (let t = 1; t <= tiers; t++) {
      const f = t / tiers;
      const y = baseY + f * h;
      const rr = r0 + (r1 - r0) * f;
      LMK.put(matSteelDark, box(ft, 0, 0, y - 0.08, rr * 2.1, 0.14, rr * 2.1), fid);
    }
    // Multi-lamp angled rectangular LED stadium floodlight head
    LMK.put(matCharcoal, box(ft, 0.45, 0, topY - 1.2, 0.72, 2.25, headW + 0.45), fid);
    LMK.put(matFloodLed, box(ft, 0.84, 0, topY - 1.05, 0.16, 1.85, headW), fid);
  };

  /** GBK Monument Sign (maroon for Stadion Madya, grass-green for Tennis Indoor/Outdoor). */
  const putGbkVenueMonument = (x, z, yaw, title, panelMat, fid) => {
    if (!isOutsideSugbkSibling(x, z, 3.0)) return;
    const fm = frame(x, z, yaw);
    LMK.put(matGraniteLt, box(fm, 0, 0, PLINTH_EMBED_Y, 7.6, 0.52 - PLINTH_EMBED_Y, 1.15), fid);
    LMK.put(panelMat,     box(fm, 0, 0, 0.50, 7.1, 1.95, 0.58), fid);
    LMK.put(matWhite,     box(fm, -2.55, 0, 0.92, 1.25, 1.15, 0.64), fid);
    LMK.put(matWarmLed,   box(fm, 0, 0.34, 0.54, 6.6, 0.08, 0.10), fid);
    const [gx, gz] = fm.P(-2.55, 0.34);
    put3DText(LMK, panelMat, 'GBK', gx, 1.28, gz, fm.v[0], fm.v[1], 0.38, 0.08, fid, 0.06, 0.03);
    const [tx, tz] = fm.P(0.95, 0.34);
    put3DText(LMK, matWhite, title, tx, 1.38, tz, fm.v[0], fm.v[1], 0.42, 0.10, fid, 0.08, 0.03);
  };

  /* ============================================================================
     1) STADION MADYA GBK (`r10398135` — Curved Cantilevered Roofs, 8-Lane Track,
        Striped FIFA Pitch, Mosaic Seating Bowl & 4 Lattice Floodlight Towers!)
     ============================================================================ */
  {
    const b = getB('r10398135');
    if (b && b.ring) {
      const fid = b.fid;
      const { fr, cx, cz } = rectFromRing(b.ring, frame);
      const halfS = 42.2;

      // 1) True Rounded Stadium-Oval Granite Promenade, 8-Lane Terracotta Track & NW Sprint Chute
      const outerProm = stadiumOvalRing(fr, halfS, 57.5, 22);
      const trackOut  = stadiumOvalRing(fr, halfS, 46.8, 22);
      const infieldD  = stadiumOvalRing(fr, halfS, 36.2, 20);
      LMK.put(matGraniteLt, ext(orient([outerProm]), PLINTH_EMBED_Y, 0.20), fid);
      LMK.put(matTrackRed,  ext(orient([trackOut]), 0.18, 0.32), fid);
      // NW Sprint / Hurdle Straight Extension Chute (VERIFIED satellite!)
      LMK.put(matTrackRed,  box(fr, -(halfS + 11.5), -41.6, 0.18, 24.0, 0.14, 10.4), fid);
      // Terracotta D-zone apron + north long-jump runway & sand pit
      LMK.put(matTrackRed,  ext(orient([infieldD]), 0.22, 0.33), fid);
      LMK.put(matSandPit,   box(fr, -60.5, 0, 0.335, 9.5, 0.05, 3.2), fid);
      LMK.put(matWhite,     box(fr, -60.5, 0, 0.33, 10.1, 0.04, 3.8), fid);

      // 8 Crisp Concentric White Track Lane Lines (`r = 36.4..46.4 m`, strictly above track y = 0.325..0.355 m!)
      for (let ln = 0; ln <= 8; ln++) {
        const rLn = 36.4 + ln * 1.24;
        const pts = stadiumOvalRing(fr, halfS, rLn, 18);
        for (let i = 0; i < pts.length; i++) {
          const p0 = pts[i], p1 = pts[(i + 1) % pts.length];
          const dx = p1[0] - p0[0], dz = p1[1] - p0[1], len = Math.hypot(dx, dz);
          if (len < 0.2) continue;
          LMK.put(matWhite, box(frame((p0[0] + p1[0]) * 0.5, (p0[1] + p1[1]) * 0.5, Math.atan2(dz, dx)), 0, 0, 0.328, len + 0.08, 0.025, 0.14), fid);
        }
      }
      // Crisp Finish Line across west straightaway
      LMK.put(matWhite, box(fr, 0, -41.6, 0.335, 0.28, 0.028, 10.2), fid);

      // 2) Striped E-W Zoysia Green FIFA Soccer Pitch + Full White Field Markings + Twin 3D Goals!
      const pL = 104.0, pW = 65.0;
      LMK.put(matTurfA, box(fr, 0, 0, 0.35, pL + 3.0, 0.07, pW + 3.0), fid);
      const nStripes = 11, stW = pL / nStripes;
      for (let s = 0; s < nStripes; s += 2) {
        LMK.put(matTurfB, box(fr, -pL * 0.5 + (s + 0.5) * stW, 0, 0.42, stW, 0.03, pW + 1.4), fid);
      }
      LMK.put(matWhite, box(fr, 0, 0, 0.455, 0.30, 0.03, pW), fid);
      LMK.put(matWhite, new THREE.TorusGeometry(9.0, 0.16, 6, 28).rotateX(Math.PI * 0.5).translate(cx, 0.47, cz), fid);
      for (const sd of [-1, 1]) {
        LMK.put(matWhite, box(fr, sd * (pL * 0.5), 0, 0.455, 0.30, 0.03, pW + 0.3), fid);
        LMK.put(matWhite, box(fr, 0, sd * (pW * 0.5), 0.455, pL + 0.3, 0.03, 0.30), fid);
        LMK.put(matWhite, box(fr, sd * (pL * 0.5 - 16.0), 0, 0.455, 0.26, 0.03, 38.0), fid);
        LMK.put(matWhite, box(fr, sd * (pL * 0.5 - 5.5),  0, 0.455, 0.24, 0.03, 18.0), fid);
        for (const sv of [-1, 1]) {
          LMK.put(matWhite, box(fr, sd * (pL * 0.5 - 8.0), sv * 19.0, 0.455, 16.0, 0.03, 0.26), fid);
          LMK.put(matWhite, box(fr, sd * (pL * 0.5 - 2.75), sv * 9.0, 0.455, 5.5, 0.03, 0.24), fid);
        }
        // 3D White Soccer Goal with Rear Net Frame
        const gU = sd * (pL * 0.5), gBack = sd * (pL * 0.5 + 2.1);
        for (const sv of [-3.66, 3.66]) {
          const [px0, pz0] = fr.P(gU, sv), [px1, pz1] = fr.P(gBack, sv);
          LMK.put(matWhite, cyl(px0, pz0, 0.44, 2.44, 0.07, 0.07, 6), fid);
          LMK.put(matWhite, cyl(px1, pz1, 0.44, 1.85, 0.05, 0.05, 5), fid);
          LMK.put(matWhite, box(fr, (gU + gBack) * 0.5, sv, 2.58, 2.2, 0.07, 0.07), fid);
        }
        LMK.put(matWhite, box(fr, gU, 0, 2.82, 0.14, 0.14, 7.45), fid);
        LMK.put(matWhite, box(fr, gBack, 0, 2.24, 0.09, 0.09, 7.40), fid);
      }

      // 3) Twin Monumental Straight-Plan Curved-Section Cantilevered Grandstands (East & West Straightaways!)
      const standLen = 112.0;
      for (const sd of [-1, 1]) {
        // Grounded rear concourse plinth & concrete end retaining walls
        LMK.put(matGraniteLt, box(fr, 0, sd * 56.8, PLINTH_EMBED_Y, standLen + 4.0, 1.2 - PLINTH_EMBED_Y, 17.6), fid);
        for (const eu of [-1, 1]) {
          LMK.put(matOffWhite, box(fr, eu * (standLen * 0.5 + 0.4), sd * 56.2, 0.8, 1.2, 11.4, 16.4), fid);
        }
        // Recessed dark-grey horizontal slatted louver rear wall (recess = 1.0 m behind white piers!)
        LMK.put(matCharcoal, box(fr, 0, sd * 63.4, 0.8, standLen - 0.6, 11.6, 1.1), fid);
        for (let lv = 0; lv < 9; lv++) {
          LMK.put(matSteelDark, box(fr, 0, sd * 64.05, 1.8 + lv * 1.12, standLen - 1.4, 0.24, 0.28), fid);
        }
        // 15 Monumental White Rectangular Concrete Rear Colonnade Piers + Concourse Entry Portals
        const nBays = 14;
        for (let i = 0; i <= nBays; i++) {
          const pu = -standLen * 0.5 + (i / nBays) * standLen;
          LMK.put(matWhite, box(fr, pu, sd * 64.5, PLINTH_EMBED_Y, 0.92, 13.0 - PLINTH_EMBED_Y, 1.45), fid);
        }
        LMK.put(matWhite, box(fr, 0, sd * 64.5, 12.1, standLen + 1.4, 1.15, 1.65), fid);
        LMK.put(matWarmLed, box(fr, 0, sd * 64.6, 4.1, standLen - 4.0, 0.14, 0.22), fid);

        // 10 Stepped Concrete Seating Tiers with Authentic Crimson-Red / Charcoal / White Mosaic Blocks!
        const nTiers = 10;
        for (let t = 0; t < nTiers; t++) {
          const tv = sd * (48.8 + t * 1.38);
          const ty = 1.20 + t * 0.88;
          const seatMat = t < 5 ? matSeatRed : (t === 5 ? matCharcoal : matSeatWhite);
          LMK.put(matGraniteLt, box(fr, 0, tv, 0.4, standLen - 1.2, ty - 0.4, 1.42), fid);
          LMK.put(seatMat,      box(fr, 0, tv - sd * 0.14, ty, standLen - 1.6, 0.52, 0.92), fid);
        }
        // 7 Stepped Concrete Radial Aisles + Front Safety Guardrail
        for (let a = -3; a <= 3; a++) {
          const au = a * 16.0;
          for (let t = 0; t < nTiers; t++) {
            LMK.put(matOffWhite, box(fr, au, sd * (48.8 + t * 1.38), 1.20 + t * 0.88 + 0.04, 1.55, 0.54, 1.38), fid);
          }
        }
        LMK.put(matSteelDark, box(fr, 0, sd * 47.9, 1.95, standLen - 1.2, 0.12, 0.12), fid);

        // West Stand Recessed VIP Skybox & Press Glass Enclosure under Roof Soffit
        if (sd < 0) {
          LMK.put(matCharcoal,  box(fr, 0, sd * 61.6, 9.8, 38.0, 2.8, 3.6), fid);
          LMK.put(matDarkGlass, box(fr, 0, sd * 59.75, 10.2, 36.2, 2.1, 0.24), fid);
          LMK.put(matWarmLed,   box(fr, 0, sd * 60.2, 12.2, 34.0, 0.12, 0.24), fid);
        }

        // TRUE 4-SEGMENT UPWARD-CURVING CANTILEVERED RIBBED WHITE TRUSS ROOF!
        // Curves gracefully upward from rear spine (v = sd*66.5, y = 12.8 m) to inner track lip (v = sd*43.5, y = 17.4 m)!
        const roofPts = [
          [sd * 66.8, 12.8],
          [sd * 61.0, 14.3],
          [sd * 55.2, 15.6],
          [sd * 49.4, 16.6],
          [sd * 43.6, 17.3],
        ];
        for (let s = 0; s < roofPts.length - 1; s++) {
          const [v0, y0] = roofPts[s], [v1, y1] = roofPts[s + 1];
          const midV = (v0 + v1) * 0.5, midY = (y0 + y1) * 0.5;
          const dv = v1 - v0, dy = y1 - y0, segW = Math.hypot(dv, dy);
          const tiltX = sd * Math.atan2(dy, Math.abs(dv));
          const gSeg = new THREE.BoxGeometry(standLen + 4.4, 0.42, segW + 0.22);
          gSeg.rotateX(tiltX);
          gSeg.rotateY(fr.ry);
          const [sx, sz] = fr.P(0, midV);
          gSeg.translate(sx, midY, sz);
          LMK.put(matWhite, gSeg, fid);
        }
        // Raised rear spine fascia + 15 exposed arched/raker structural truss ribs underneath!
        LMK.put(matOffWhite, box(fr, 0, sd * 66.8, 12.6, standLen + 4.6, 1.05, 0.65), fid);
        for (let i = 0; i <= nBays; i++) {
          const pu = -standLen * 0.5 + (i / nBays) * standLen;
          for (let s = 0; s < roofPts.length - 1; s++) {
            const [x0, z0] = fr.P(pu, roofPts[s][0]);
            const [x1, z1] = fr.P(pu, roofPts[s + 1][0]);
            LMK.put(matSteelDark, tubeBetween(new THREE.Vector3(x0, roofPts[s][1] - 0.35, z0), new THREE.Vector3(x1, roofPts[s + 1][1] - 0.35, z1), 0.16, 6), fid);
          }
          // Diagonal rear raker strut tying concrete pier top to cantilevered mid-roof
          const [px0, pz0] = fr.P(pu, sd * 64.5);
          const [px1, pz1] = fr.P(pu, sd * 55.2);
          LMK.put(matWhite, tubeBetween(new THREE.Vector3(px0, 11.4, pz0), new THREE.Vector3(px1, 15.1, pz1), 0.18, 6), fid);
        }
        // Warm linear under-roof stadium lighting strip
        LMK.put(matWarmLed, box(fr, 0, sd * 51.0, 15.65, standLen - 6.0, 0.14, 0.26), fid);
      }

      // 4) 4 Tall Steel Lattice Floodlight Towers Outside the 4 Curved Track Corners (h = 34 m!)
      for (const su of [-1, 1]) for (const sv of [-1, 1]) {
        const [fx, fz] = fr.P(su * 66.0, sv * 50.5);
        putLatticeFloodTower(fx, fz, 0.20, 34.0, Math.atan2(cz - fz, cx - fx), 5.2, fid);
      }

      // 5) Curved Open-End Perimeter Wall, Hedges & Maroon `GBK | STADION MADYA` Monument Sign!
      for (const su of [-1, 1]) {
        for (let k = -5; k <= 5; k++) {
          const th = (k / 5) * 1.15;
          const [wx, wz] = fr.P(su * (halfS + Math.cos(th) * 58.6), Math.sin(th) * 58.6);
          const fw = frame(wx, wz, fr.a + su * th);
          LMK.put(matGraniteLt, box(fw, 0, 0, PLINTH_EMBED_Y, 0.45, 0.95 - PLINTH_EMBED_Y, 6.2), fid);
          LMK.put(matHedge,     box(fw, su * 0.85, 0, 0.15, 1.0, 0.85, 5.8), fid);
        }
      }
      const [mx, mz] = fr.P(96.0, 32.0);
      putGbkVenueMonument(mx, mz, fr.a + Math.PI * 0.5, 'STADION MADYA', matMaroon, fid);
      const [sxM, szM] = fr.P(0, 65.4);
      put3DText(LMK, matMaroon, 'STADION MADYA GBK', sxM, 12.35, szM, fr.v[0], fr.v[1], 0.82, 0.16, fid, 0.12, 0.04);
    }
  }

  /* ============================================================================
     2) TENNIS INDOOR STADIUM GBK (`w153303501` — Smooth 36-pt Squircle Plan,
        Fluted Utomodeck Metal Drum, Recessed Lobby & Ribbed Squircle Dome!)
     ============================================================================ */
  {
    const b = getB('w153303501');
    if (b && b.ring) {
      const fid = b.fid;
      const { fr, cx, cz, L, W } = rectFromRing(b.ring, frame);
      const a = Math.min(34.0, Math.max(29.0, L * 0.48));
      const bRad = Math.min(32.5, Math.max(27.5, W * 0.48));

      // 1) Stepped Curved Squircle Granite Plinth & Wide Curved Monumental Entrance Steps
      LMK.put(matGraniteLt, ext(orient([squircleRing(fr, a + 2.8, bRad + 2.8, 4.2, 36)]), PLINTH_EMBED_Y, 0.48), fid);
      LMK.put(matGraniteDk, ext(orient([squircleRing(fr, a + 1.4, bRad + 1.4, 4.2, 36)]), 0.44, 0.95), fid);
      // Curved entrance stairs descending east/north toward Plaza Barat
      for (let st = 0; st < 4; st++) {
        const sr = a + 3.0 + st * 0.65;
        LMK.put(matGraniteLt, box(fr, 0, -(bRad + 2.6 + st * 0.65), PLINTH_EMBED_Y, 24.0 - st * 1.4, (0.95 - st * 0.20) - PLINTH_EMBED_Y, 0.72), fid);
        void sr;
      }

      // 2) Deeply Recessed Ground-Floor Dark-Charcoal Curtain-Wall Lobby (recess = 1.85 m!)
      const lobRing = squircleRing(fr, a - 1.85, bRad - 1.85, 4.4, 36);
      LMK.put(matDarkGlass, ext(orient([lobRing]), 0.95, 5.65), fid);
      LMK.put(matWarmLed,   ext(orient([squircleRing(fr, a - 3.6, bRad - 3.6, 4.4, 24)]), 1.2, 4.8), fid);
      // 36 Matte-black vertical lobby curtain-wall mullions
      const lobMul = squircleRing(fr, a - 1.72, bRad - 1.72, 4.4, 36);
      for (let i = 0; i < lobMul.length; i++) {
        LMK.put(matCharcoal, cyl(lobMul[i][0], lobMul[i][1], 0.95, 4.75, 0.14, 0.14, 6), fid);
      }
      // Sculpted Cantilevered Entrance Lobby Canopy facing Plaza Barat
      LMK.put(matCharcoal, box(fr, 0, -(bRad + 1.4), 4.85, 19.5, 0.36, 4.8), fid);
      LMK.put(matWarmLed,  box(fr, 0, -(bRad + 1.2), 4.76, 17.5, 0.08, 2.8), fid);

      // 3) Cantilevered Upper Fluted Metal Drum (Utomodeck Vertical Standing-Seam Ribbed Cladding — 72 Ribs!)
      const drumRing = squircleRing(fr, a + 0.35, bRad + 0.35, 4.4, 36);
      LMK.put(matCharcoal, ext(orient([squircleRing(fr, a + 0.20, bRad + 0.20, 4.4, 36)]), 5.42, 5.75), fid);
      LMK.put(matMetalRib, ext(orient([drumRing]), 5.72, 12.45), fid);
      // 72 Crisp Vertical Standing-Seam Fluted Ribs wrapping the entire rounded squircle perimeter!
      const ribPts = squircleRing(fr, a + 0.56, bRad + 0.56, 4.4, 72);
      for (let i = 0; i < ribPts.length; i++) {
        const p = ribPts[i], nxt = ribPts[(i + 1) % ribPts.length];
        const ang = Math.atan2(nxt[1] - p[1], nxt[0] - p[0]);
        LMK.put(i % 2 === 0 ? matWhite : matSteelDark, box(frame(p[0], p[1], ang), 0, 0, 5.78, 0.20, 6.62, 0.32), fid);
      }
      // Crisp white upper fascia cornice band + warm under-cantilever accent glow
      LMK.put(matWhite,   ext(orient([squircleRing(fr, a + 0.65, bRad + 0.65, 4.4, 36)]), 12.25, 12.85), fid);
      LMK.put(matWarmLed, ext(orient([squircleRing(fr, a - 0.65, bRad - 0.65, 4.4, 36)]), 5.34, 5.46), fid);

      // 4) True Smooth Double-Curved Squircle Standing-Seam Dome Roof + 24 Conformal Curved Radial Ribs + Crown Lantern!
      const domeY0 = 12.80, domeH = 6.95;
      LMK.put(matSilverDome, buildSmoothSquircleDomeGeo(fr, a * 1.01, bRad * 1.01, domeY0, domeH, 4.2, 40, 10), fid);
      // 24 Conformal Curved Radial Standing-Seam Ribs hugging the smooth dome profile from eave to acoustic lantern!
      const ribSamples = [0.0, 0.25, 0.52, 0.78, 1.0];
      const ribRings = ribSamples.map((t) => {
        const sc = 0.28 + 0.72 * Math.cos(t * Math.PI * 0.5);
        const ry = domeY0 + domeH * Math.pow(Math.sin(t * Math.PI * 0.5), 0.82) + 0.08;
        return { pts: squircleRing(fr, a * 1.015 * sc, bRad * 1.015 * sc, 4.2 - t * 0.45, 24), y: ry };
      });
      for (let i = 0; i < 24; i++) {
        for (let s = 0; s < ribRings.length - 1; s++) {
          const p0 = ribRings[s].pts[i], p1 = ribRings[s + 1].pts[i];
          LMK.put(matSteelDark, tubeBetween(new THREE.Vector3(p0[0], ribRings[s].y, p0[1]), new THREE.Vector3(p1[0], ribRings[s + 1].y, p1[1]), 0.11, 5), fid);
        }
      }
      // Raised Central Squircle Architectural Acoustic Crown / Lantern (VERIFIED satellite!)
      LMK.put(matCharcoal, ext(orient([squircleRing(fr, a * 0.30, bRad * 0.30, 3.8, 28)]), 19.55, 20.85), fid);
      LMK.put(matWhite,    ext(orient([squircleRing(fr, a * 0.34, bRad * 0.34, 3.8, 28)]), 20.80, 21.45), fid);

      // 5) Royal Palms in Curved Planter Aprons + GBK Green Monument Sign + 3D TENNIS INDOOR Signage!
      for (const du of [-14.0, 14.0]) {
        const [px, pz] = fr.P(du, -(bRad + 4.8));
        LMK.put(matGraniteLt, cyl(px, pz, PLINTH_EMBED_Y, 0.52 - PLINTH_EMBED_Y, 2.2, 2.2, 14), fid);
        putSafeTree(px, pz, 8, 0.92);
        putShrub(px + 1.0, pz, 0.72, 0.48);
      }
      const [mx, mz] = fr.P(-22.0, -(bRad + 5.6));
      putGbkVenueMonument(mx, mz, fr.a, 'TENNIS INDOOR', matGbkGreen, fid);
      const [sx, sz] = fr.P(0, -(bRad + 0.95));
      put3DText(LMK, matCharcoal, 'TENNIS INDOOR', sx, 12.25, sz, -fr.v[0], -fr.v[1], 0.95, 0.18, fid, 0.12, 0.05);
      void cx; void cz;
    }
  }

  /* ============================================================================
     3) STADION TENIS OUTDOOR / CENTER COURT GBK (`r20307851` — Open 4-Sided
        Modernist Concrete Colonnade Bowl, Chamfered Corners & Dark-Green Seats!)
     ============================================================================ */
  {
    const b = getB('r20307851');
    if (b && b.ring) {
      const fid = b.fid;
      const fC = frame(-3097.5, 3944.6, 0);
      const W = 68.5, D = 69.5, stT = 13.5, H = 10.8;

      // 1) Elevated Grounded Stone Podium + Raised Olive-Green Hard-Court Apron (cleanly clears low OSM auto-courts!) + Exact OSM Sky-Blue Courts!
      LMK.put(matGraniteLt,  box(fC, 0, 0, PLINTH_EMBED_Y, W + 4.4, 0.36 - PLINTH_EMBED_Y, D + 4.4), fid);
      LMK.put(matOliveCourt, box(fC, 0, 0, 0.34, W - stT * 1.85, 0.10, D - stT * 1.85), fid);
      // Exact OSM centers: w403720857 (-3105.5, 3944.8 -> du = -8.0) & w403720853 (-3086.3, 3945.0 -> du = +11.2)
      for (const dx of [-8.0, 11.2]) {
        LMK.put(matSkyCourt, box(fC, dx, 0.3, 0.445, 11.4, 0.055, 24.0), fid);
        // Crisp White Court Lines (outer baselines, sidelines, service lines & center line)
        LMK.put(matWhite, box(fC, dx, -11.5, 0.505, 11.0, 0.025, 0.16), fid);
        LMK.put(matWhite, box(fC, dx,  12.1, 0.505, 11.0, 0.025, 0.16), fid);
        LMK.put(matWhite, box(fC, dx - 5.45, 0.3, 0.505, 0.16, 0.025, 23.8), fid);
        LMK.put(matWhite, box(fC, dx + 5.45, 0.3, 0.505, 0.16, 0.025, 23.8), fid);
        LMK.put(matWhite, box(fC, dx, -6.1, 0.505, 8.2, 0.025, 0.14), fid);
        LMK.put(matWhite, box(fC, dx,  6.7, 0.505, 8.2, 0.025, 0.14), fid);
        LMK.put(matWhite, box(fC, dx,  0.3, 0.505, 0.14, 0.025, 12.8), fid);
        // Dark-green court backdrop boards behind both baselines
        for (const bv of [-16.2, 16.8]) {
          LMK.put(matBowlGreen, box(fC, dx, bv, 0.44, 12.4, 1.15, 0.18), fid);
        }
        // 3D Center Net, Posts & Elevated Umpire Chair
        for (const sv of [-6.0, 6.0]) {
          const [nx, nz] = fC.P(dx + sv, 0.3);
          LMK.put(matCharcoal, cyl(nx, nz, 0.48, 1.07, 0.05, 0.05, 6), fid);
        }
        LMK.put(matWhite,     box(fC, dx, 0.3, 1.46, 12.1, 0.08, 0.06), fid);
        LMK.put(matSteelDark, box(fC, dx, 0.3, 0.54, 11.9, 0.92, 0.04), fid);
        LMK.put(matWhite,     box(fC, dx - 6.6, 0.3, 0.46, 0.82, 2.05, 0.82), fid);
        LMK.put(matTeak,      box(fC, dx - 6.6, 3.5, 0.46, 0.62, 0.48, 3.0), fid);
      }

      // 2) 4-Sided Articulated Modernist Concrete Colonnade Bowl with Chamfered Open Corner Gaps!
      const sideSpecs = [
        { du: -W * 0.5 + stT * 0.5, dv: 0, len: D - 16.5, isEW: true,  inSign:  1 }, // West Stand (with VIP box)
        { du:  W * 0.5 - stT * 0.5, dv: 0, len: D - 16.5, isEW: true,  inSign: -1 }, // East Stand
        { du: 0, dv: -D * 0.5 + stT * 0.5, len: W - 16.5, isEW: false, inSign:  1 }, // North Stand
        { du: 0, dv:  D * 0.5 - stT * 0.5, len: W - 16.5, isEW: false, inSign: -1 }, // South Stand (main entry)
      ];
      for (const st of sideSpecs) {
        const fs = frame(...fC.P(st.du, st.dv), st.isEW ? Math.PI * 0.5 : 0);
        const outDir = st.isEW ? -st.inSign : -st.inSign;
        const outSign = st.isEW ? (st.du > 0 ? -1 : 1) : (st.dv > 0 ? 1 : -1);
        const inDir = -outSign;
        void outDir;
        // Grounded rear structural frame + recessed dark-grey horizontal louvered ground enclosure (recess = 0.9 m!)
        LMK.put(matCharcoal, box(fs, 0, outSign * (stT * 0.5 - 1.05), 0.34, st.len - 0.8, 6.8, 1.4), fid);
        for (let lv = 0; lv < 6; lv++) {
          LMK.put(matSteelDark, box(fs, 0, outSign * (stT * 0.5 - 0.32), 1.1 + lv * 0.92, st.len - 1.6, 0.18, 0.22), fid);
        }
        // Crisp White Modernist Exterior Concrete Colonnade Piers + Upper Open Concourse Gallery!
        const nPiers = Math.max(8, Math.round(st.len / 4.4));
        for (let i = 0; i <= nPiers; i++) {
          const pu = -st.len * 0.5 + (i / nPiers) * st.len;
          LMK.put(matWhite, box(fs, pu, outSign * (stT * 0.5 - 0.22), 0.34, 0.62, H - 0.34, 0.86), fid);
        }
        // 2nd-level concourse balcony slab + cantilevered white modernist upper gallery cornice!
        LMK.put(matOffWhite, box(fs, 0, outSign * (stT * 0.5 - 1.1), 6.95, st.len + 0.6, 0.58, 3.2), fid);
        LMK.put(matWhite,    box(fs, 0, outSign * (stT * 0.5 - 0.5), H - 0.35, st.len + 1.4, 0.82, 4.6), fid);
        LMK.put(matWarmLed,  box(fs, 0, outSign * (stT * 0.5 - 0.4), H - 0.45, st.len - 2.0, 0.10, 0.22), fid);
        // End retaining walls flanking chamfered open corners
        for (const eu of [-1, 1]) {
          LMK.put(matOffWhite, box(fs, eu * (st.len * 0.5 + 0.15), 0, 0.34, 0.72, H - 0.34, stT - 0.4), fid);
        }
        // 8 Authentic Dark-Green / Charcoal Stepped Seating Tiers facing the Center Court!
        const nTiers = 8;
        for (let t = 0; t < nTiers; t++) {
          const tv = inDir * (stT * 0.5 - 0.8 - t * 1.42);
          const ty = 1.25 + t * 0.98;
          LMK.put(matGraniteLt, box(fs, 0, tv, 0.34, st.len - 0.8, ty - 0.34, 1.44), fid);
          LMK.put(t % 2 === 0 ? matBowlGreen : matCharcoal, box(fs, 0, tv + inDir * 0.14, ty, st.len - 1.2, 0.46, 0.98), fid);
        }
        // 3 Stepped Radial Concrete Aisles
        for (const au of [-st.len * 0.28, 0, st.len * 0.28]) {
          for (let t = 0; t < nTiers; t++) {
            LMK.put(matOffWhite, box(fs, au, inDir * (stT * 0.5 - 0.8 - t * 1.42), 1.28 + t * 0.98, 1.4, 0.48, 1.38), fid);
          }
        }
        // West Stand Recessed VIP Commentary Glass Pavilion
        if (st.isEW && st.du < 0) {
          LMK.put(matCharcoal,  box(fs, 0, outSign * (stT * 0.5 - 2.2), H + 0.42, 18.0, 3.1, 4.4), fid);
          LMK.put(matDarkGlass, box(fs, 0, inDir * (stT * 0.5 - 11.4), H + 0.78, 16.4, 2.2, 0.24), fid);
          LMK.put(matWhite,     box(fs, 0, outSign * (stT * 0.5 - 2.2), H + 3.52, 19.6, 0.36, 5.2), fid);
        }
      }

      // 3) Protruding South Entry Pavilion Block + Wide Monumental Exterior Concrete Staircases!
      LMK.put(matWhite,     box(fC, 0, D * 0.5 + 3.2, 0.34, 16.5, 6.8, 5.8), fid);
      LMK.put(matDarkGlass, box(fC, 0, D * 0.5 + 5.9, 1.2,  13.2, 4.2, 0.24), fid);
      LMK.put(matOffWhite,  box(fC, 0, D * 0.5 + 3.6, 7.1,  18.4, 0.48, 7.2), fid);
      for (const sd of [-1, 1]) {
        // Wide monumental exterior staircases rising from ground to 2nd-level concourse balcony (south & east!)
        for (let step = 0; step < 12; step++) {
          const sy = 0.34 + step * 0.55;
          const su = sd * (11.5 + step * 0.72);
          LMK.put(matGraniteLt, box(fC, su, D * 0.5 + 2.4, 0.34, 0.78, sy - 0.14, 3.6), fid);
        }
        LMK.put(matCharcoal, box(fC, sd * 15.6, D * 0.5 + 4.1, 4.2, 8.8, 0.12, 0.10), fid);
      }

      // 4) 4 Tall Steel Lattice Floodlight Towers Anchored Cleanly Inside the 4 Chamfered Open Corners!
      for (const sx of [-W * 0.46, W * 0.46]) for (const sz of [-D * 0.46, D * 0.46]) {
        const [lx, lz] = fC.P(sx, sz);
        putLatticeFloodTower(lx, lz, 0.34, 26.5, Math.atan2(-sz, -sx), 4.2, fid);
      }

      // 5) GBK Green Monument Sign (`TENIS CENTER COURT`) + 3D Fascia Lettering
      putGbkVenueMonument(-3064.0, 3982.5, 0, 'TENIS CENTER COURT', matGbkGreen, fid);
      const [sxT, szT] = fC.P(0, D * 0.5 + 6.95);
      put3DText(LMK, matCharcoal, 'TENIS CENTER COURT', sxT, 7.25, szT, 0, 1, 0.65, 0.14, fid, 0.10, 0.04);
    }
  }

  /* ============================================================================
     4) STADION BASEBALL GBK (`w679209750` — Angled Cantilevered Ribbed Steel Roof,
        Dark Recessed Rear Concourse, Stepped Bowl, Outfield Wall & Scoreboard!)
     ============================================================================ */
  {
    const b = getB('w679209750');
    if (b && b.ring) {
      const fid = b.fid;
      const ring = b.ring;
      const H = 13.6;

      // 1) Grounded Plinth + Dark-Charcoal Recessed Enclosed Rear Concourse (recess = 0.95 m!)
      LMK.put(matGraniteLt, ext(orient([ring]), PLINTH_EMBED_Y, 0.45), fid);
      LMK.put(matCharcoal,  ext(orient([safeInset(ring, 0.95)]), 0.45, 9.6), fid);
      LMK.put(matDarkGlass, ext(orient([safeInset(ring, 0.82)]), 4.2, 8.8), fid);
      LMK.put(matOffWhite,  ext(orient([safeInset(ring, 0.35)]), 9.6, 11.2), fid);

      // Rhythmic White Exterior Structural Colonnade Piers + Exposed Raker Beams around Back Facade (~8 bays/leg)
      const fieldX = -3029.3, fieldZ = 4070.0;
      for (const e of edges(ring, 12)) {
        const nP = Math.max(3, Math.floor(e.l / 8.5));
        const [emx, emz] = e.fr.P(e.l * 0.5, 0);
        // Only cant ribs from outer street-facing rear edges inward over the roof (never jut past the inner roof lip into the infield!)
        const isOuterEdge = Math.hypot(emx - fieldX, emz - fieldZ) > 74.0;
        const toFieldSign = (e.fr.v[0] * (fieldX - emx) + e.fr.v[1] * (fieldZ - emz)) >= 0 ? 1 : -1;
        for (let k = 0; k <= nP; k++) {
          const u = (k / nP) * e.l;
          LMK.put(matWhite, box(e.fr, u, -0.35, PLINTH_EMBED_Y, 0.92, 11.8 - PLINTH_EMBED_Y, 1.15), fid);
          if (isOuterEdge) {
            const [bx0, bz0] = e.fr.P(u, -0.35);
            const [bx1, bz1] = e.fr.P(u, toFieldSign * 9.5);
            LMK.put(matSteelDark, tubeBetween(new THREE.Vector3(bx0, 11.4, bz0), new THREE.Vector3(bx1, 14.5, bz1), 0.16, 6), fid);
          }
        }
        LMK.put(matWarmLed, box(e.fr, e.l * 0.5, -0.45, 4.0, e.l - 4.0, 0.12, 0.20), fid);
      }

      // 2) Upward-Canting Ribbed White Standing-Seam Cantilevered Roof + Stepped Grandstand Seating STRICTLY Inside L-Wings!
      LMK.put(matSteelDark,  ext(orient([safeInset(ring, 0.65)]), 11.2, 12.2), fid);
      LMK.put(matWhite,      ext(orient([ring]), 12.2, H + 0.65), fid);
      LMK.put(matSilverDome, ext(orient([safeInset(ring, 3.0)]), H + 0.60, H + 1.45), fid);

      // Exact OSM inner field-facing edges of w679209750: seating steps BACKWARD under the roof away from field (-3029, 4070)!
      const wingEdges = [
        { p0: [-3072.5, 4033.0], p1: [-3098.0, 4092.5], len: 56.0 }, // NW / 3rd-Base Wing
        { p0: [-3091.0, 4110.0], p1: [-3030.5, 4135.0], len: 56.0 }, // SE / 1st-Base Wing
      ];
      for (const wg of wingEdges) {
        const mx = (wg.p0[0] + wg.p1[0]) * 0.5, mz = (wg.p0[1] + wg.p1[1]) * 0.5;
        const ang = Math.atan2(wg.p1[1] - wg.p0[1], wg.p1[0] - wg.p0[0]);
        const fW = frame(mx, mz, ang);
        // Push tiers STRICTLY into the grandstand away from the infield center!
        const backSign = (fW.v[0] * (mx - fieldX) + fW.v[1] * (mz - fieldZ)) >= 0 ? 1 : -1;
        for (let t = 0; t < 6; t++) {
          const dv = backSign * (1.4 + t * 1.45);
          const th = 0.75 + t * 0.68;
          LMK.put(t % 2 === 0 ? matGraniteLt : matSeatWhite, box(fW, 0, dv, 0.45, wg.len, th, 1.38), fid);
        }
        // Covered team dugout tucked flush along the inner grandstand wall outside the dirt diamond!
        const ddv = -backSign * 1.65;
        LMK.put(matCharcoal, box(fW, 0, ddv, 0.22, 13.5, 2.55, 2.8), fid);
        LMK.put(matOffWhite, box(fW, 0, ddv, 2.75, 14.4, 0.28, 3.3), fid);
      }

      // 3) Elevated Dark-Glass Press & Broadcast Control Box Perched Cleanly on the SW L-Apex Roof!
      const apexYaw = Math.atan2(fieldZ - 4108.5, fieldX - (-3108.0)) + Math.PI * 0.5;
      const fPress = frame(-3108.0, 4108.5, apexYaw);
      LMK.put(matCharcoal,  box(fPress, 0, 0, H + 0.65, 20.0, 3.3, 8.2), fid);
      LMK.put(matDarkGlass, box(fPress, 0, -4.05, H + 1.15, 17.8, 2.1, 0.35), fid);
      LMK.put(matWhite,     box(fPress, 0, -0.35, H + 3.95, 22.4, 0.48, 10.0), fid);
      LMK.put(matWarmLed,   box(fPress, 0, -4.15, H + 3.88, 18.0, 0.10, 0.20), fid);

      // 4) Tall Dark-Steel Curved Home-Plate Backstop Cage Tight Behind Home Plate (-3089, 4099)!
      const fHome = frame(-3089.0, 4099.0, Math.atan2(fieldZ - 4099.0, fieldX - (-3089.0)));
      for (let k = -4; k <= 4; k++) {
        const [bx, bz] = fHome.P(-3.8 + Math.abs(k) * 0.40, k * 1.9);
        LMK.put(matCharcoal, cyl(bx, bz, 0.20, 6.2, 0.08, 0.07, 6), fid);
      }
      LMK.put(matCharcoal, box(fHome, -2.8, 0, 6.25, 0.16, 0.16, 15.6), fid);

      // 5) Outfield Dark-Green Perimeter Wall (`w679209748` outer arc) + Digital Outfield Scoreboard + 2 Bullpen Batting Cages!
      const fieldRec = (REC && Array.isArray(REC.a)) ? REC.a.find((a) => a && a.id === 'w679209748') : null;
      if (fieldRec && fieldRec.r && typeof pts2 === 'function') {
        const rgF = orient([pts2(fieldRec.r[0])])[0];
        for (const e of edges(rgF, 8.0)) {
          // Only put outfield fence along the NE/E/N arc away from the SW grandstand!
          const [mx, mz] = e.fr.P(e.l * 0.5, 0);
          if (mx > -3062 || mz < 4050) {
            LMK.put(matOutfieldW, box(e.fr, e.l * 0.5, 0, 0.14, e.l, 2.55, 0.32), fid);
            LMK.put(matWhite,     box(e.fr, e.l * 0.5, 0, 2.66, e.l, 0.16, 0.36), fid);
          }
        }
      }
      // Outfield Digital Scoreboard on NE Outfield Berm (-2968, 4058)
      const fSc = frame(-2968.0, 4058.0, -0.36 + Math.PI * 0.5);
      LMK.put(matCharcoal, box(fSc, -5.2, 0, PLINTH_EMBED_Y, 0.55, 11.2 - PLINTH_EMBED_Y, 0.55), fid);
      LMK.put(matCharcoal, box(fSc,  5.2, 0, PLINTH_EMBED_Y, 0.55, 11.2 - PLINTH_EMBED_Y, 0.55), fid);
      LMK.put(matCharcoal, box(fSc, 0, 0, 5.2, 13.8, 6.2, 0.85), fid);
      LMK.put(matScoreLed, box(fSc, 0, 0.45, 5.65, 12.6, 5.2, 0.12), fid);

      // 2 Fenced Bullpen / Batting Cages South of RF Foul Line (-3005, 4148)
      const fCage = frame(-3008.0, 4146.0, -0.42);
      LMK.put(matTurfB, box(fCage, 0, 0, 0.14, 18.0, 0.08, 8.4), fid);
      for (const sv of [-3.6, 0, 3.6]) {
        for (const su of [-8.4, -2.8, 2.8, 8.4]) {
          const [cxC, czC] = fCage.P(su, sv);
          LMK.put(matCharcoal, cyl(cxC, czC, 0.18, 3.4, 0.06, 0.06, 6), fid);
        }
        LMK.put(matCharcoal, box(fCage, 0, sv, 3.52, 17.0, 0.09, 0.09), fid);
      }

      // 6) 4 Tall Steel Lattice Floodlight Towers Backing the Baseball Grandstand + 3D Signage!
      for (const [lx, lz] of [[-3094, 4034], [-3126, 4112], [-3042, 4148], [-3062, 4002]]) {
        putLatticeFloodTower(lx, lz, H + 0.4, 18.5, Math.atan2(4070 - lz, -3025 - lx), 4.6, fid);
      }
      const [sxB, szB] = fPress.P(0, 4.25);
      put3DText(LMK, matCharcoal, 'STADION BASEBALL GBK', sxB, H + 2.2, szB, fPress.v[0], fPress.v[1], 0.82, 0.16, fid, 0.10, 0.04);
    }
  }
}
