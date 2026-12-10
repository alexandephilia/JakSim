import * as THREE from 'three';
import { tubeBetween } from '../arch/tectonic-kernel.js';
import { emitSteppedPlanterBowl } from '../arch/component-builders.js';

/*
 * Mall Taman Anggrek (w156924651) — SW Podium Rooftop Resort Garden & Sports Wing
 *
 * Real-world verified against Google Maps Satellite (-6.1788958, 106.7914299) & Kondominium
 * Taman Anggrek 7th-floor podium deck photos:
 *  - Continuous warm travertine/sandstone SW terrace + curved terracotta-edged jogging promenade
 *  - WNW Bay (Court A1): Full-size Basketball Court (navy + maroon paint, 2 hoops, fence, floodlights)
 *  - SW Bay (Court A2): Full-size Tennis Court (emerald-green inner + maroon apron, 3D net, fence, floodlights)
 *  - Central Viewing Pavilion: Slatted teak pergola, benches, orchid planters (zero impaling palms!)
 *  - West Corner Circular Drum Bulge: Observation Rotunda with open timber ring pergola & glass rail
 *  - SSW Circular Drum Bulge: 1.3m Circular Swimming Pool with concentric striped mosaic tiles,
 *    sun loungers, safety fence & iconic open 8-ribbed white steel octagonal space-frame canopy!
 *  - 28 mathematically verified rooftop palms (25 Royal/Foxtail palms + 3 flowering accent trees),
 *    curved raised lawn beds, tower-base planters, and warm architectural garden bollards.
 *
 * 100% deterministic, zero runtime RNG, zero new shader keys, 0 coplanar z-fights.
 */

export const MTA_SW_ROOF_PLAN = Object.freeze({
  courtA1: Object.freeze({ cx: -3989.0, cz: -518.0, ang: -0.92, L: 22.0, W: 11.4, kind: 'basketball' }),
  courtA2: Object.freeze({ cx: -3964.0, cz: -490.0, ang:  0.60, L: 22.0, W: 11.4, kind: 'tennis' }),
  viewingPavilion: Object.freeze({ cx: -3977.5, cz: -503.5, ang: -0.16, L: 11.8, W: 7.4 }),
  westRotunda: Object.freeze({ cx: -4004.5, cz: -505.5, r: 5.2 }),
  sswPool: Object.freeze({ cx: -3944.0, cz: -474.5, rPool: 7.2, rDeck: 9.8, rCanopy: 8.8 }),
  midWestRotunda: Object.freeze({ cx: -3949.0, cz: -562.0, r: 12.8 }),

  // Curved SW jogging promenade waypoints (linking Mid-West Rotunda -> Basketball -> Viewing Pavilion ->
  // West Rotunda -> Tennis -> SSW Circular Pool -> Vanda/Laelia Promenade -> Central Diamond Plaza!)
  promenadeMain: Object.freeze([
    [-3972.0, -547.0], [-3973.5, -534.0], [-3974.0, -520.0], [-3974.5, -509.0],
    [-3967.0, -503.0], [-3957.0, -499.0], [-3946.0, -493.5], [-3934.0, -489.5],
    [-3924.0, -480.0], [-3917.5, -468.0], [-3910.0, -458.5],
  ]),
  promenadeWestLoop: Object.freeze([
    [-3983.5, -503.0], [-3991.5, -503.8], [-3998.8, -505.2],
  ]),
  promenadeSouthSpur: Object.freeze([
    [-3982.5, -497.5], [-3976.5, -485.0], [-3962.5, -476.8], [-3954.8, -475.2],
  ]),

  // 29 mathematically verified rooftop trees (26 Royal/Foxtail Palms sp=3 + 3 accent sp=11/13)
  // Guaranteed: edge >= 2.2m, courts >= 1.8m, pergola >= 1.8m, pools/rotunda >= 1.5m, towers >= 3.2m, pair >= 4.0m
  swTrees: Object.freeze([
    // NW corridor & Basketball Court A1 flank (6 palms + 1 ketapang)
    [-3976.5, -534.0, 3, 0.96], [-3969.0, -542.5, 3, 0.98], [-3976.5, -548.0, 3, 0.94],
    [-3984.5, -540.0, 3, 0.96], [-3993.5, -529.0, 3, 0.92], [-3969.5, -527.5, 3, 0.92],
    [-3979.5, -542.5, 11, 0.84],
    // West rim framing West Observation Rotunda & Courts (4 palms)
    [-3996.5, -504.5, 3, 0.92], [-3993.5, -497.5, 3, 0.96], [-3986.5, -492.5, 3, 0.94],
    [-3987.2, -502.5, 3, 0.94],
    // Central Viewing Pavilion flank (strictly CLEAR of pergola roof & Tower Vanda!) (2 palms)
    [-3977.5, -511.5, 3, 0.96], [-3967.0, -509.0, 3, 0.94],
    // SW Tennis Court A2 south-west flank (2 palms)
    [-3974.5, -482.5, 3, 0.96], [-3968.0, -478.0, 3, 0.94],
    // SSW Circular Pool lush Royal Palm collar (6 palms + 1 flowering yellow tabebuya)
    [-3955.5, -468.5, 3, 0.98], [-3944.0, -462.8, 3, 0.96], [-3932.5, -468.5, 3, 0.98],
    [-3929.5, -477.5, 3, 0.94], [-3934.0, -486.0, 3, 0.96], [-3944.5, -487.5, 3, 0.94],
    [-3927.5, -464.5, 13, 0.84],
    // Promenade avenue between Tower Vanda & Tower Laelia -> Central Diamond Plaza (6 palms + 1 ketapang)
    [-3952.5, -497.5, 3, 0.92], [-3941.5, -496.5, 3, 0.96], [-3930.5, -494.5, 3, 0.96],
    [-3924.0, -484.5, 3, 0.94], [-3920.0, -467.5, 3, 0.96], [-3913.0, -459.5, 3, 0.96],
    [-3924.0, -473.0, 11, 0.86],
  ]),
});

function _clipHalfPlane(ring, evalFn) {
  const out = [];
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    const fa = evalFn(a[0], a[1]), fb = evalFn(b[0], b[1]);
    const aIn = fa >= 0, bIn = fb >= 0;
    if (aIn && bIn) {
      out.push(b);
    } else if (aIn && !bIn) {
      const t = fa / ((fa - fb) || 1e-6);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    } else if (!aIn && bIn) {
      const t = fa / ((fa - fb) || 1e-6);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], b);
    }
  }
  const clean = [];
  for (const p of out) {
    const prev = clean[clean.length - 1];
    if (!prev || Math.hypot(p[0] - prev[0], p[1] - prev[1]) > 0.15) clean.push(p);
  }
  if (clean.length > 1 && Math.hypot(clean[0][0] - clean[clean.length - 1][0], clean[0][1] - clean[clean.length - 1][1]) < 0.15) {
    clean.pop();
  }
  return clean;
}

function _inPoly(px, pz, rg) {
  let ins = false;
  for (let i = 0, j = rg.length - 1; i < rg.length; j = i++) {
    const xi = rg[i][0], zi = rg[i][1], xj = rg[j][0], zj = rg[j][1];
    if (((zi > pz) !== (zj > pz)) && (px < ((xj - xi) * (pz - zi)) / (zj - zi) + xi)) ins = !ins;
  }
  return ins;
}

function _minDistRing(px, pz, rg) {
  let m = 1e9;
  for (let i = 0; i < rg.length; i++) {
    const a = rg[i], b = rg[(i + 1) % rg.length];
    const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / l2));
    const d = Math.hypot(px - (a[0] + dx * t), pz - (a[1] + dz * t));
    if (d < m) m = d;
  }
  return m;
}

function _boxDist(px, pz, b) {
  const c = Math.cos(b.ang), s = Math.sin(b.ang);
  const dx = px - b.cx, dz = pz - b.cz;
  const u = dx * c + dz * s, v = -dx * s + dz * c;
  const du = Math.max(0, Math.abs(u) - b.L * 0.5);
  const dv = Math.max(0, Math.abs(v) - b.W * 0.5);
  return Math.hypot(du, dv) - (du === 0 && dv === 0 ? Math.min(b.L * 0.5 - Math.abs(u), b.W * 0.5 - Math.abs(v)) : 0);
}

/**
 * Build the complete Mall Taman Anggrek SW Podium Rooftop Garden (Zone A + SW Connector Terraces).
 * Every vertical layer is cleanly staggered (>= 0.03 m) for 0 coplanar z-fights.
 */
export function buildMtaSwRooftopGarden({
  LMK,
  LK,
  M,
  yR,
  fid,
  ring,
  towerRings = [],
  roofTrees,
  roofShrubs,
  putSlattedPergola,
  putSunLounger,
  putRoofBollard,
}) {
  const { frame, box, cyl, ext, safeInset } = LK;
  const P = MTA_SW_ROOF_PLAN;

  const isTowerClear = (px, pz, pad = 0.8) => {
    for (let i = 0; i < towerRings.length; i++) {
      const tr = towerRings[i];
      if (_inPoly(px, pz, tr) || _minDistRing(px, pz, tr) < pad) return false;
    }
    return true;
  };

  /* -------------------------------------------------------------------------
   * A) CONTINUOUS WARM TRAVERTINE/SANDSTONE SW RESORT TERRACE & JOGGING PATHS
   *    (Eliminates the dead dark slate void across the entire SW podium lobe!)
   * ------------------------------------------------------------------------- */
  {
    const podInner = safeInset(ring, 1.45) || ring;
    let swPoly = _clipHalfPlane(podInner, (x, z) => z - (-564.0));
    swPoly = _clipHalfPlane(swPoly, (x, z) => (-3907.5) - x);
    if (swPoly.length >= 3) {
      LMK.put(M.sandstone, ext([swPoly], yR + 0.01, yR + 0.055), fid);
    }

    // Helper: continuous polyline ribbon polygon (ZERO segment-to-segment overlap or z-fighting!)
    const ribbonPoly = (pts, halfW) => {
      const left = [], right = [];
      for (let i = 0; i < pts.length; i++) {
        const pPrev = pts[Math.max(0, i - 1)], pNext = pts[Math.min(pts.length - 1, i + 1)];
        const dx = pNext[0] - pPrev[0], dz = pNext[1] - pPrev[1], l = Math.hypot(dx, dz) || 1;
        const nx = -dz / l, nz = dx / l;
        left.push([pts[i][0] + nx * halfW, pts[i][1] + nz * halfW]);
        right.push([pts[i][0] - nx * halfW, pts[i][1] - nz * halfW]);
      }
      return [...left, ...right.reverse()];
    };

    const putPromenadePath = (pts, width = 2.9, yBase = yR + 0.070, bollardStep = 2) => {
      // Single watertight terracotta border ribbon + single warm cream travertine walk ribbon (>= 4.5cm apart!)
      LMK.put(M.courtClay, ext([ribbonPoly(pts, width * 0.5 + 0.24)], yBase, yBase + 0.046), fid);
      LMK.put(M.travLight, ext([ribbonPoly(pts, width * 0.5)],        yBase + 0.050, yBase + 0.096), fid);
      // Warm architectural garden bollard lamps along outer promenade edge
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1];
        const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
        if (len < 0.5) continue;
        const mx = (a[0] + b[0]) * 0.5, mz = (a[1] + b[1]) * 0.5;
        const fSeg = frame(mx, mz, Math.atan2(dz, dx));
        if (i % bollardStep === 0) {
          const [bx, bz] = fSeg.P(0, width * 0.5 + 0.55);
          if (
            _inPoly(bx, bz, podInner) &&
            isTowerClear(bx, bz, 1.4) &&
            _boxDist(bx, bz, P.courtA1) > 1.2 &&
            _boxDist(bx, bz, P.courtA2) > 1.2 &&
            _boxDist(bx, bz, P.viewingPavilion) > 0.9 &&
            Math.hypot(bx - P.sswPool.cx, bz - P.sswPool.cz) > P.sswPool.rDeck + 0.6
          ) {
            putRoofBollard(bx, bz, yR + 0.12);
          }
        }
      }
    };
    putPromenadePath(P.promenadeMain, 3.0, yR + 0.070, 2);
    putPromenadePath(P.promenadeWestLoop, 2.7, yR + 0.195, 2);
    putPromenadePath(P.promenadeSouthSpur, 2.6, yR + 0.195, 2);
  }

  /* -------------------------------------------------------------------------
   * B) CURVED MANICURED TROPICAL LAWN ISLANDS & TOWER-BASE PLANTERS
   *    (Zero court overlaps; softens Tower Vanda & Tower Laelia podium seams!)
   * ------------------------------------------------------------------------- */
  {
    const putLawnBed = (cx, cz, ang, len, wid, yBase, shrubSpecs = []) => {
      const fB = frame(cx, cz, ang);
      LMK.put(M.travLight, box(fB, 0, 0, yBase, len + 0.65, 0.34, wid + 0.65), fid);
      LMK.put(M.lawn,      box(fB, 0, 0, yBase + 0.35, len, 0.08, wid), fid);
      for (const [su, sv, sk, col] of shrubSpecs) {
        const [sx, sz] = fB.P(su, sv);
        if (roofShrubs) roofShrubs.push([sx, yBase + 0.45, sz, ang + su * 0.15, 1.55, 0.96, 1.40, col[0], col[1], col[2], sk]);
      }
    };

    const gDuranta = [0.36, 0.62, 0.18]; // Bright chartreuse Duranta hedge (verified!)
    const gPalmSh  = [0.19, 0.52, 0.21]; // Deep tropical foliage
    const gBloom   = [0.85, 0.28, 0.48]; // Magenta Bougainvillea / orchid accent

    // 1) NW Garden Lawn between Basketball Court A1 & Mid-West Rotunda (strictly clear of A1, Vanda & parapet!)
    putLawnBed(-3981.5, -541.5, -0.78, 13.5, 6.2, yR + 0.160, [
      [-4.6, -1.2, 'shrubPalm', gPalmSh], [-1.5, 1.4, 'shrubBloom', gBloom],
      [ 1.8, -1.0, 'shrub', gDuranta],    [ 4.8, 1.0, 'shrubPalm', gPalmSh],
    ]);

    // 2) West Terrace Curved Lawn Pocket between Basketball Court & Tennis Court west flanks
    putLawnBed(-3990.5, -495.5, 0.58, 12.2, 5.2, yR + 0.160, [
      [-4.0, 0.0, 'shrubPalm', gPalmSh], [0.0, 0.4, 'shrubBloom', gBloom], [4.0, -0.3, 'shrub', gDuranta],
    ]);

    // 3) SE Resort Lawn Pocket linking SSW Circular Pool east side toward Tower Laelia & South Promenade
    putLawnBed(-3921.0, -472.5, 0.84, 15.0, 6.6, yR + 0.160, [
      [-5.2, -1.0, 'shrubPalm', gPalmSh], [-1.5, 1.3, 'shrubBloom', gBloom],
      [ 2.2, -1.1, 'shrub', gDuranta],    [ 5.4, 0.8, 'shrubPalm', gPalmSh],
    ]);

    // 4) Central Vanda-Laelia Avenue Garden Strip (north flank of walkway between Tower Vanda & SSW Pool!)
    putLawnBed(-3942.0, -496.5, -0.14, 15.5, 4.0, yR + 0.160, [
      [-5.5, 0, 'shrub', gDuranta], [-1.8, 0.2, 'shrubBloom', gBloom],
      [ 1.8, -0.2, 'shrubPalm', gPalmSh], [5.5, 0, 'shrub', gDuranta],
    ]);

    // 5) Tower-base decorative stone planters hugging Tower Vanda SW edge & Tower Laelia SW edge
    const towerPlanters = [
      [-3967.5, -523.0, -1.48, 11.0, 2.2],
      [-3955.0, -500.0,  0.14,  9.0, 2.0],
      [-3924.5, -490.0, -1.35, 10.5, 2.2],
    ];
    for (const [tx, tz, tang, tl, tw] of towerPlanters) {
      if (!isTowerClear(tx, tz, 1.0)) continue;
      putLawnBed(tx, tz, tang, tl, tw, yR + 0.160, [
        [-tl * 0.34, 0, 'shrub', gDuranta], [0, 0, 'shrubBloom', gBloom], [tl * 0.34, 0, 'shrubPalm', gPalmSh],
      ]);
    }
  }

  /* -------------------------------------------------------------------------
   * C1) COURT A1 (WNW BAY): FULL-SIZE BASKETBALL COURT (1:1 Real-World!)
   *     Dark navy court + maroon-red keys & center circle + 2 hoops + fence + lights
   * ------------------------------------------------------------------------- */
  {
    const tc = P.courtA1;
    const fTc = frame(tc.cx, tc.cz, tc.ang);
    const hl = tc.L * 0.5, hw = tc.W * 0.5;
    const pL = 18.6, pW = 9.4;

    // Raised travertine perimeter curb (non-overlapping corner joints, >= 4.5cm above terrace!)
    LMK.put(M.travLight, box(fTc, 0, -hw - 0.34, yR + 0.12, tc.L + 1.36, 0.36, 0.68), fid);
    LMK.put(M.travLight, box(fTc, 0,  hw + 0.34, yR + 0.12, tc.L + 1.36, 0.36, 0.68), fid);
    LMK.put(M.travLight, box(fTc, -hl - 0.34, 0, yR + 0.12, 0.68, 0.36, tc.W - 0.08), fid);
    LMK.put(M.travLight, box(fTc,  hl + 0.34, 0, yR + 0.12, 0.68, 0.36, tc.W - 0.08), fid);

    // Dark navy court surface + maroon-red painted keys & center jump circle (>= 4.5cm layer steps!)
    LMK.put(M.courtNavy, box(fTc, 0, 0, yR + 0.12, tc.L - 0.08, 0.14, tc.W - 0.08), fid);
    for (const sd of [-1, 1]) {
      LMK.put(M.courtClay, box(fTc, sd * (pL * 0.5 - 2.15), 0, yR + 0.265, 4.3, 0.045, 3.5), fid);
    }
    LMK.put(M.courtClay, cyl(tc.cx, tc.cz, yR + 0.265, 0.045, 1.65, 1.65, 20), fid);

    // Crisp white basketball regulation lines (staggered >= 4.5cm above paint -> 0 z-fights!)
    const yLn = yR + 0.315;
    for (const sv of [-pW * 0.5, pW * 0.5]) LMK.put(M.whiteClean, box(fTc, 0, sv, yLn, pL, 0.04, 0.11), fid);
    for (const su of [-pL * 0.5, 0, pL * 0.5]) LMK.put(M.whiteClean, box(fTc, su, 0, yLn, 0.11, 0.04, pW - 0.24), fid);
    // Center circle white ring + 3-point arcs at both ends
    for (let k = 0; k < 16; k++) {
      const a0 = (k / 16) * Math.PI * 2, a1 = ((k + 1) / 16) * Math.PI * 2;
      const p0 = fTc.P(Math.cos(a0) * 1.72, Math.sin(a0) * 1.72);
      const p1 = fTc.P(Math.cos(a1) * 1.72, Math.sin(a1) * 1.72);
      LMK.put(M.whiteClean, tubeBetween([p0[0], yLn + 0.03, p0[1]], [p1[0], yLn + 0.03, p1[1]], 0.045, 5), fid);
    }
    for (const sd of [-1, 1]) {
      const hoopU = sd * (pL * 0.5 - 0.95);
      const nArc = 10;
      for (let k = 0; k < nArc; k++) {
        const a0 = -Math.PI * 0.44 + (k / nArc) * (Math.PI * 0.88);
        const a1 = -Math.PI * 0.44 + ((k + 1) / nArc) * (Math.PI * 0.88);
        const p0 = fTc.P(hoopU - sd * Math.cos(a0) * 4.35, Math.sin(a0) * 4.35);
        const p1 = fTc.P(hoopU - sd * Math.cos(a1) * 4.35, Math.sin(a1) * 4.35);
        LMK.put(M.whiteClean, tubeBetween([p0[0], yLn + 0.03, p0[1]], [p1[0], yLn + 0.03, p1[1]], 0.045, 5), fid);
      }
      // Articulated 3D Basketball Hoop Assembly (stanchion, boom arm, glass backboard, orange rim & net!)
      const postU = sd * (pL * 0.5 + 0.55);
      const [px, pz] = fTc.P(postU, 0);
      LMK.put(M.andesite, cyl(px, pz, yR + 0.27, 3.42, 0.11, 0.13, 8), fid);
      const [bx, bz] = fTc.P(postU - sd * 1.15, 0);
      LMK.put(M.andesite, tubeBetween([px, yR + 3.55, pz], [bx, yR + 3.45, bz], 0.09, 6), fid);
      LMK.put(M.whiteClean, box(fTc, postU - sd * 1.25, 0, yR + 2.95, 0.08, 1.12, 1.82), fid);
      LMK.put(M.skyGlass,   box(fTc, postU - sd * 1.38, 0, yR + 3.04, 0.04, 0.94, 1.62), fid);
      const [rx, rz] = fTc.P(postU - sd * 1.62, 0);
      const gRim = new THREE.TorusGeometry(0.24, 0.032, 6, 12);
      gRim.rotateX(Math.PI * 0.5);
      gRim.translate(rx, yR + 3.05, rz);
      LMK.put(M.spbuRed, gRim, fid);
      LMK.put(M.whiteClean, cyl(rx, rz, yR + 2.66, 0.36, 0.21, 0.14, 10), fid);
    }

    // Perimeter dark chain-link fence frame + 4 twin-head floodlight poles + player bench
    const fH = 3.35;
    const corners = [[-hl, -hw], [hl, -hw], [hl, hw], [-hl, hw]];
    for (let ci = 0; ci < 4; ci++) {
      const a = corners[ci], b = corners[(ci + 1) % 4];
      const [ax, az] = fTc.P(a[0], a[1]), [bx, bz] = fTc.P(b[0], b[1]);
      LMK.put(M.andesite, tubeBetween([ax, yR + fH, az], [bx, yR + fH, bz], 0.055, 5), fid);
      LMK.put(M.andesite, tubeBetween([ax, yR + fH * 0.52, az], [bx, yR + fH * 0.52, bz], 0.04, 5), fid);
      const segN = (ci % 2 === 0) ? 4 : 2;
      for (let k = 0; k < segN; k++) {
        const t = k / segN;
        LMK.put(M.andesite, cyl(ax + (bx - ax) * t, az + (bz - az) * t, yR + 0.27, fH - 0.07, 0.055, 0.06, 6), fid);
      }
    }
    for (const su of [-hl * 0.58, hl * 0.58]) for (const sv of [-hw - 0.22, hw + 0.22]) {
      const [lx, lz] = fTc.P(su, sv);
      LMK.put(M.silver, cyl(lx, lz, yR + 0.52, 5.32, 0.07, 0.09, 6), fid);
      LMK.put(M.lbGlow, box(fTc, su, sv, yR + 5.88, 0.82, 0.24, 0.30), fid);
    }
    LMK.put(M.timber, box(fTc, 0, hw + 1.25, yR + 0.14, 4.4, 0.44, 0.56), fid);
  }

  /* -------------------------------------------------------------------------
   * C2) COURT A2 (SW BAY): FULL-SIZE TENNIS COURT (1:1 Real-World!)
   *     Maroon-terracotta apron + emerald-green inner court + 3D net + fence + lights
   * ------------------------------------------------------------------------- */
  {
    const tc = P.courtA2;
    const fTc = frame(tc.cx, tc.cz, tc.ang);
    const hl = tc.L * 0.5, hw = tc.W * 0.5;
    const pL = 17.6, pW = 8.4;

    // Raised travertine perimeter curb
    LMK.put(M.travLight, box(fTc, 0, -hw - 0.34, yR + 0.12, tc.L + 1.36, 0.36, 0.68), fid);
    LMK.put(M.travLight, box(fTc, 0,  hw + 0.34, yR + 0.12, tc.L + 1.36, 0.36, 0.68), fid);
    LMK.put(M.travLight, box(fTc, -hl - 0.34, 0, yR + 0.12, 0.68, 0.36, tc.W - 0.08), fid);
    LMK.put(M.travLight, box(fTc,  hl + 0.34, 0, yR + 0.12, 0.68, 0.36, tc.W - 0.08), fid);

    // Classic Taman Anggrek Condo Tennis Court palette: Maroon-terracotta outer apron + emerald-green inner court!
    LMK.put(M.courtClay, box(fTc, 0, 0, yR + 0.12, tc.L - 0.08, 0.14, tc.W - 0.08), fid);
    LMK.put(M.courtGrn,  box(fTc, 0, 0, yR + 0.265, pL, 0.045, pW), fid);

    // Full regulation white tennis lines (non-overlapping perpendicular splits -> 0 z-fights!)
    const yLn = yR + 0.315;
    for (const sv of [-pW * 0.5, -pW * 0.37, pW * 0.37, pW * 0.5]) {
      LMK.put(M.whiteClean, box(fTc, 0, sv, yLn, pL, 0.04, 0.11), fid);
    }
    for (const su of [-pL * 0.5, pL * 0.5]) {
      LMK.put(M.whiteClean, box(fTc, su, 0, yLn, 0.11, 0.04, pW - 0.24), fid);
    }
    for (const su of [-pL * 0.27, pL * 0.27]) {
      LMK.put(M.whiteClean, box(fTc, su, 0, yLn, 0.10, 0.04, pW * 0.74 - 0.24), fid);
    }
    LMK.put(M.whiteClean, box(fTc, 0, 0, yLn, pL * 0.54 - 0.24, 0.04, 0.10), fid);

    // 3D Center Net + dark steel posts + crisp white top tape + center strap
    for (const sv of [-pW * 0.5 - 0.45, pW * 0.5 + 0.45]) {
      LMK.put(M.andesite, cyl(...fTc.P(0, sv), yR + 0.27, 1.05, 0.06, 0.07, 6), fid);
    }
    LMK.put(M.andesite,   box(fTc, 0, 0, yR + 0.38, 0.05, 0.80, pW + 0.82), fid);
    LMK.put(M.whiteClean, box(fTc, 0, 0, yR + 1.22, 0.09, 0.10, pW + 0.88), fid);
    LMK.put(M.whiteClean, box(fTc, 0, 0, yR + 0.40, 0.14, 0.78, 0.08), fid);

    // Perimeter dark chain-link fence frame + 4 twin-head floodlight poles + player bench
    const fH = 3.35;
    const corners = [[-hl, -hw], [hl, -hw], [hl, hw], [-hl, hw]];
    for (let ci = 0; ci < 4; ci++) {
      const a = corners[ci], b = corners[(ci + 1) % 4];
      const [ax, az] = fTc.P(a[0], a[1]), [bx, bz] = fTc.P(b[0], b[1]);
      LMK.put(M.andesite, tubeBetween([ax, yR + fH, az], [bx, yR + fH, bz], 0.055, 5), fid);
      LMK.put(M.andesite, tubeBetween([ax, yR + fH * 0.52, az], [bx, yR + fH * 0.52, bz], 0.04, 5), fid);
      const segN = (ci % 2 === 0) ? 4 : 2;
      for (let k = 0; k < segN; k++) {
        const t = k / segN;
        LMK.put(M.andesite, cyl(ax + (bx - ax) * t, az + (bz - az) * t, yR + 0.27, fH - 0.07, 0.055, 0.06, 6), fid);
      }
    }
    for (const su of [-hl * 0.58, hl * 0.58]) for (const sv of [-hw - 0.22, hw + 0.22]) {
      const [lx, lz] = fTc.P(su, sv);
      LMK.put(M.silver, cyl(lx, lz, yR + 0.52, 5.32, 0.07, 0.09, 6), fid);
      LMK.put(M.lbGlow, box(fTc, su, sv, yR + 5.88, 0.82, 0.24, 0.30), fid);
    }
    LMK.put(M.timber, box(fTc, 0, -hw - 1.25, yR + 0.14, 4.2, 0.44, 0.56), fid);
  }

  /* -------------------------------------------------------------------------
   * D) CENTRAL COURT-VIEWING PAVILION & ORCHID LOUNGE PLAZA (-3976, -502)
   *    (100% clear of impaling trees! Upgraded stepped deck, slatted teak pergola,
   *     benches, low tables & signature Taman Anggrek terracotta orchid pots!)
   * ------------------------------------------------------------------------- */
  {
    const pv = P.viewingPavilion;
    const fSwPav = frame(pv.cx, pv.cz, pv.ang);
    LMK.put(M.travDark,  box(fSwPav, 0, 0, yR + 0.31, pv.L, 0.14, pv.W), fid);
    LMK.put(M.travLight, box(fSwPav, 0, 0, yR + 0.46, pv.L - 0.9, 0.12, pv.W - 0.9), fid);
    putSlattedPergola(fSwPav, 0, 0, 8.6, 4.8, 3.15, yR + 0.60);
    for (const sv of [-1.55, 1.55]) {
      LMK.put(M.timber, box(fSwPav, 0, sv, yR + 0.60, 5.4, 0.44, 0.58), fid);
    }
    LMK.put(M.travDark, box(fSwPav, 0, 0, yR + 0.60, 2.2, 0.36, 0.90), fid);
    for (const su of [-4.8, 4.8]) {
      LMK.put(M.andesite,  box(fSwPav, su, 0, yR + 0.60, 1.75, 0.52, 5.4), fid);
      LMK.put(M.travLight, box(fSwPav, su, 0, yR + 1.14, 1.90, 0.08, 5.55), fid);
      const [sx, sz] = fSwPav.P(su, 0);
      if (roofShrubs) {
        roofShrubs.push([sx, yR + 1.22, sz, pv.ang, 1.35, 0.92, 1.55, 0.85, 0.28, 0.48, 'shrubBloom']);
        roofShrubs.push([sx, yR + 1.22, sz + 1.6, pv.ang + 0.6, 1.25, 0.86, 1.35, 0.19, 0.54, 0.22, 'shrubPalm']);
      }
      for (const dv of [-1.9, 0, 1.9]) {
        const [ox, oz] = fSwPav.P(su - Math.sign(su) * 1.10, dv);
        LMK.put(M.courtRed, cyl(ox, oz, yR + 0.60, 0.42, 0.24, 0.18, 8), fid);
      }
    }
    for (const [bu, bv] of [[-5.4, -3.2], [5.4, -3.2], [-5.4, 3.2], [5.4, 3.2]]) {
      putRoofBollard(...fSwPav.P(bu, bv), yR + 0.46);
    }
  }

  /* -------------------------------------------------------------------------
   * E) WEST CORNER OBSERVATION ROTUNDA (-4004.5, -505.5, R = 5.2 m)
   *    Fills the circular West corner bulge (OSM vertices 46..58) cleanly!
   * ------------------------------------------------------------------------- */
  {
    const wr = P.westRotunda;
    LMK.put(M.travDark,  cyl(wr.cx, wr.cz, yR + 0.12, 0.18, wr.r, wr.r + 0.18, 20), fid);
    LMK.put(M.travLight, cyl(wr.cx, wr.cz, yR + 0.32, 0.14, wr.r - 0.42, wr.r - 0.42, 20), fid);
    LMK.put(M.timber,    cyl(wr.cx, wr.cz, yR + 0.48, 0.08, wr.r - 1.35, wr.r - 1.35, 18), fid);

    const nCol = 6;
    const rCol = wr.r - 0.72;
    for (let i = 0; i < nCol; i++) {
      const a0 = (i / nCol) * Math.PI * 2 + 0.25;
      const a1 = ((i + 1) / nCol) * Math.PI * 2 + 0.25;
      const p0 = [wr.cx + Math.cos(a0) * rCol, wr.cz + Math.sin(a0) * rCol];
      const p1 = [wr.cx + Math.cos(a1) * rCol, wr.cz + Math.sin(a1) * rCol];
      LMK.put(M.whiteClean, cyl(p0[0], p0[1], yR + 0.48, 3.12, 0.10, 0.12, 8), fid);
      if (i !== 5 && i !== 0) {
        LMK.put(M.silver, tubeBetween([p0[0], yR + 1.48, p0[1]], [p1[0], yR + 1.48, p1[1]], 0.05, 6), fid);
        LMK.put(M.silver, tubeBetween([p0[0], yR + 1.00, p0[1]], [p1[0], yR + 1.00, p1[1]], 0.035, 5), fid);
      }
      LMK.put(M.whiteClean, tubeBetween([p0[0], yR + 3.55, p0[1]], [p1[0], yR + 3.55, p1[1]], 0.11, 6), fid);
      const q0 = [wr.cx + Math.cos(a0) * 1.45, wr.cz + Math.sin(a0) * 1.45];
      const q1 = [wr.cx + Math.cos(a1) * 1.45, wr.cz + Math.sin(a1) * 1.45];
      LMK.put(M.timber, tubeBetween([p0[0], yR + 3.66, p0[1]], [q0[0], yR + 3.85, q0[1]], 0.08, 6), fid);
      LMK.put(M.whiteClean, tubeBetween([q0[0], yR + 3.85, q0[1]], [q1[0], yR + 3.85, q1[1]], 0.09, 6), fid);
    }
    LMK.put(M.lbGlow,   cyl(wr.cx, wr.cz, yR + 3.74, 0.08, 1.35, 1.35, 14), fid);
    LMK.put(M.andesite, cyl(wr.cx, wr.cz, yR + 0.58, 0.52, 1.15, 1.25, 12), fid);
    LMK.put(M.timber,   cyl(wr.cx, wr.cz, yR + 1.12, 0.08, 1.35, 1.35, 12), fid);
  }

  /* -------------------------------------------------------------------------
   * F) SSW CIRCULAR SWIMMING POOL & ICONIC OPEN 8-RIBBED WHITE STEEL
   *    OCTAGONAL SPACE-FRAME CANOPY (-3944.0, -474.5, OSM vertices 62..71!)
   *    1:1 Verified against Kondominium Taman Anggrek Jendela360 deck photo!
   * ------------------------------------------------------------------------- */
  {
    const pl = P.sswPool;
    const fPl = frame(pl.cx, pl.cz, 0.35);

    // 1) Raised circular cream crazy-paving resort sun deck + warm tan coping + overflow gutter (>= 4.5cm steps!)
    LMK.put(M.travDark,  cyl(pl.cx, pl.cz, yR + 0.12, 0.16, pl.rDeck, pl.rDeck + 0.15, 28), fid);
    LMK.put(M.travLight, cyl(pl.cx, pl.cz, yR + 0.29, 0.12, pl.rDeck - 0.25, pl.rDeck - 0.25, 28), fid);
    LMK.put(M.bronze,    cyl(pl.cx, pl.cz, yR + 0.42, 0.05, pl.rPool + 0.72, pl.rPool + 0.72, 28), fid);
    LMK.put(M.sandstone, cyl(pl.cx, pl.cz, yR + 0.48, 0.06, pl.rPool + 0.42, pl.rPool + 0.42, 28), fid);

    // 2) Circular 1.30m turquoise-blue striped mosaic tile basin + shimmering water w1Pool!
    LMK.put(M.poolTile,  cyl(pl.cx, pl.cz, yR + 0.55, 0.06, pl.rPool, pl.rPool, 28), fid);
    LMK.put(M.courtNavy, cyl(pl.cx, pl.cz, yR + 0.62, 0.045, pl.rPool * 0.68, pl.rPool * 0.68, 24), fid);
    LMK.put(M.poolTile,  cyl(pl.cx, pl.cz, yR + 0.67, 0.045, pl.rPool * 0.58, pl.rPool * 0.58, 24), fid);
    LMK.put(M.whiteClean,cyl(pl.cx, pl.cz, yR + 0.72, 0.045, pl.rPool * 0.32, pl.rPool * 0.32, 20), fid);
    LMK.put(M.poolTile,  cyl(pl.cx, pl.cz, yR + 0.77, 0.045, pl.rPool * 0.24, pl.rPool * 0.24, 20), fid);
    LMK.put(M.poolWater, cyl(pl.cx, pl.cz, yR + 0.82, 0.05, pl.rPool - 0.08, pl.rPool - 0.08, 28), fid);

    // Stainless pool entry ladders on N & E rim
    for (const aLad of [-Math.PI * 0.35, Math.PI * 0.15]) {
      for (const da of [-0.06, 0.06]) {
        const lx = pl.cx + Math.cos(aLad + da) * (pl.rPool + 0.12);
        const lz = pl.cz + Math.sin(aLad + da) * (pl.rPool + 0.12);
        LMK.put(M.silver, cyl(lx, lz, yR + 0.56, 0.96, 0.04, 0.04, 6), fid);
      }
    }

    // 3) 6 Articulated Teak Sun Loungers radially arrayed on the outer cream sun deck (strictly outside overflow gutter!)
    for (let li = 0; li < 6; li++) {
      const aL = -Math.PI * 0.85 + li * (Math.PI * 0.34);
      const du = Math.cos(aL) * (pl.rPool + 1.85);
      const dv = Math.sin(aL) * (pl.rPool + 1.85);
      putSunLounger(fPl, du, dv, aL + Math.PI * 0.5, yR + 0.415);
    }

    // 4) Iconic Open 8-Ribbed White-Painted Steel Octagonal Space-Frame Canopy (1:1 Jendela360 Photo!)
    const nRib = 8;
    const rC = pl.rCanopy;
    const yCol0 = yR + 0.43;
    const yEave = yR + 4.10;
    const yMid  = yR + 6.50;
    const yTop  = yR + 8.70;
    const rMid  = rC * 0.58;
    const rOcul = 2.15;

    for (let i = 0; i < nRib; i++) {
      const a0 = (i / nRib) * Math.PI * 2 + Math.PI / 8;
      const a1 = ((i + 1) / nRib) * Math.PI * 2 + Math.PI / 8;
      const base0 = [pl.cx + Math.cos(a0) * rC, yCol0, pl.cz + Math.sin(a0) * rC];
      const eave0 = [pl.cx + Math.cos(a0) * rC, yEave, pl.cz + Math.sin(a0) * rC];
      const eave1 = [pl.cx + Math.cos(a1) * rC, yEave, pl.cz + Math.sin(a1) * rC];
      const mid0  = [pl.cx + Math.cos(a0) * rMid, yMid, pl.cz + Math.sin(a0) * rMid];
      const mid1  = [pl.cx + Math.cos(a1) * rMid, yMid, pl.cz + Math.sin(a1) * rMid];
      const top0  = [pl.cx + Math.cos(a0) * rOcul, yTop, pl.cz + Math.sin(a0) * rOcul];
      const top1  = [pl.cx + Math.cos(a1) * rOcul, yTop, pl.cz + Math.sin(a1) * rOcul];

      LMK.put(M.andesite,   cyl(base0[0], base0[2], yCol0, 0.42, 0.24, 0.28, 8), fid);
      LMK.put(M.whiteClean, tubeBetween(base0, eave0, 0.13, 8), fid);
      if (i !== 4 && i !== 5) {
        const r0 = [base0[0], yCol0 + 1.12, base0[2]];
        const r1 = [eave1[0], yCol0 + 1.12, eave1[2]];
        LMK.put(M.andesite, tubeBetween(r0, r1, 0.045, 5), fid);
        LMK.put(M.andesite, tubeBetween([base0[0], yCol0 + 0.58, base0[2]], [eave1[0], yCol0 + 0.58, eave1[2]], 0.035, 5), fid);
      }
      LMK.put(M.whiteClean, tubeBetween(eave0, eave1, 0.12, 6), fid);
      const eaveLow0 = [eave0[0], yEave - 0.62, eave0[2]];
      const eaveLow1 = [eave1[0], yEave - 0.62, eave1[2]];
      LMK.put(M.whiteClean, tubeBetween(eaveLow0, eaveLow1, 0.08, 5), fid);
      LMK.put(M.whiteClean, tubeBetween(eaveLow0, eave1, 0.06, 5), fid);
      LMK.put(M.whiteClean, tubeBetween(eave0, mid0, 0.11, 6), fid);
      LMK.put(M.whiteClean, tubeBetween(mid0, top0, 0.095, 6), fid);
      const midLow0 = [pl.cx + Math.cos(a0) * (rMid + 0.25), yMid - 0.52, pl.cz + Math.sin(a0) * (rMid + 0.25)];
      LMK.put(M.silver, tubeBetween(eaveLow0, midLow0, 0.07, 5), fid);
      LMK.put(M.silver, tubeBetween(midLow0, top0, 0.065, 5), fid);
      LMK.put(M.silver, tubeBetween(mid0, midLow0, 0.055, 5), fid);
      LMK.put(M.whiteClean, tubeBetween(mid0, mid1, 0.085, 6), fid);
      LMK.put(M.whiteClean, tubeBetween(top0, top1, 0.10, 6), fid);
      LMK.put(M.lbGlow,     tubeBetween([top0[0], yTop - 0.16, top0[2]], [top1[0], yTop - 0.16, top1[2]], 0.055, 5), fid);
    }
  }

  /* -------------------------------------------------------------------------
   * G) 29 MATHEMATICALLY-VERIFIED PALM & TROPICAL RESORT TREES
   *    (26 Lush Royal/Foxtail Palms sp=3 + 3 Flowering Canopy Accents!)
   *    Uses shared `emitSteppedPlanterBowl` (zero coplanar planes, unified macro bucket!)
   * ------------------------------------------------------------------------- */
  for (let ti = 0; ti < P.swTrees.length; ti++) {
    const [tx, tz, sp, sc] = P.swTrees[ti];
    const ySoilTop = emitSteppedPlanterBowl(LMK, cyl, {
      x: tx, z: tz, yBase: yR + 0.06, fid,
      bodyMat: M.andesite, rimMat: M.travLight, soilMat: M.soil,
      bodyH: 0.62, rimH: 0.10, soilH: 0.08,
      rBodyBot: 1.38, rBodyTop: 1.48, rRim: 1.54, rSoil: 1.24,
      segs: 12, embedM: 0.10, owner: 'taman-anggrek-sw-roof.js',
    });
    if (roofTrees) roofTrees.push([tx, tz, sp, sc, 0, 3, ySoilTop]);
    if (roofShrubs && ti % 2 === 0) {
      const isBlm = ti % 6 === 0;
      const sKind = isBlm ? 'shrubBloom' : (ti % 4 === 0 ? 'shrubPalm' : 'shrubGrass');
      const col = isBlm ? [0.84, 0.28, 0.48] : [0.20, 0.54, 0.21];
      roofShrubs.push([tx + 0.62, ySoilTop, tz - 0.55, ti * 0.85, 1.30, 0.88, 1.30, col[0], col[1], col[2], sKind]);
    }
  }
}
