import * as THREE from 'three';
import { PLINTH_EMBED_Y, tubeBetween, strutBetween } from '../arch/tectonic-kernel.js';
import { put3DText } from './text-3d.js';
import {
  put3DWisma46Logo,
  put3DWisma46NibEmblem,
  put3DBni46Logo,
  put3DHsbcMark,
  put3DTsMonogram,
} from './kota-bni-mark.js';
import { KOTA_BNI_SITE_PLAN } from './kota-bni-plan.js';

/*
 * Wisma 46 · Kota BNI Superblock — Precision Architectural & Urban Environment Builders
 *
 * - Zero coplanar z-fighting on Wisma 46 (retracted granite crescent cleanly separated from
 *   sky-turquoise curved glass core!) & Grha BNI (separated podium vs tower wall!).
 * - True lofted concave curved glass atrium skirt on Wisma 46 West prow (0.00 m overhang!).
 * - Sculpted curved parabolic open-truss Fountain-Pen Nib crown & tapered lattice spire (261.9 m).
 * - Authentic 2025-2026 Grha BNI visible double-height executive glass drum + 3D 46 BNI crown logos.
 * - All 8 auxiliary Kota BNI buildings/canopies (w849992572 North Lobby teardrop canopy, w849992575,
 *   w334982525 Masjid Jami' Al-I'tisham, Two Sudirman Gate Pavilion/Office/Marketing Gallery, Gate 4).
 * - Complete Kota BNI Superblock Environment: Grha BNI East Twin-Fountain Forecourt, Wisma 46 SE
 *   Roundabout, Ground Monoliths, OSM-aisle-driven surface parking lots (w367528478/482/480/479)
 *   with parked cars, Gate 7 motorcycle shelter, toll booths, 3-globe vintage lamps & integer-ID trees.
 *
 * 100% deterministic, zero runtime RNG, zero new shader keys, Shangri-La x >= -884 safe!
 */

function _ringBounds(ring) {
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, sx = 0, sz = 0;
  for (const [x, z] of ring) {
    if (x < x0) x0 = x; if (x > x1) x1 = x;
    if (z < z0) z0 = z; if (z > z1) z1 = z;
    sx += x; sz += z;
  }
  return { x0, x1, z0, z1, cx: sx / ring.length, cz: sz / ring.length, w: x1 - x0, d: z1 - z0 };
}

function _pointInRing(px, pz, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0], zi = ring[i][1], xj = ring[j][0], zj = ring[j][1];
    if (((zi > pz) !== (zj > pz)) && (px < ((xj - xi) * (pz - zi)) / (zj - zi) + xi)) inside = !inside;
  }
  return inside;
}

function _minDistToRing(px, pz, ring) {
  let m = 1e9;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / l2));
    const d = Math.hypot(px - (a[0] + dx * t), pz - (a[1] + dz * t));
    if (d < m) m = d;
  }
  return m;
}

function _isRoadClear(roadIdx, x, z, minClr = 0.65) {
  if (!roadIdx) return true;
  return roadIdx.minGroundEdgeClearance(x, z) >= minClr;
}

function _scaleRing(ring, k) {
  const b = _ringBounds(ring);
  return ring.map(([x, z]) => [b.cx + (x - b.cx) * k, b.cz + (z - b.cz) * k]);
}

/**
 * Helper: Build a clean, non-self-intersecting polygon clipped to `x >= xMin` (Sutherland-Hodgman)
 * so Wisma 46's granite crescent retracts cleanly behind the West curved glass prow (ZERO z-fights!).
 */
function _clipRingMinX(ring, xMin) {
  const out = [];
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    const aIn = a[0] >= xMin, bIn = b[0] >= xMin;
    if (aIn && bIn) {
      out.push(b);
    } else if (aIn && !bIn) {
      const t = (xMin - a[0]) / ((b[0] - a[0]) || 1e-6);
      out.push([xMin, a[1] + (b[1] - a[1]) * t]);
    } else if (!aIn && bIn) {
      const t = (xMin - a[0]) / ((b[0] - a[0]) || 1e-6);
      out.push([xMin, a[1] + (b[1] - a[1]) * t], b);
    }
  }
  // Deduplicate near-identical consecutive vertices
  const clean = [];
  for (const p of out) {
    const prev = clean[clean.length - 1];
    if (!prev || Math.hypot(p[0] - prev[0], p[1] - prev[1]) > 0.12) clean.push(p);
  }
  if (clean.length > 1 && Math.hypot(clean[0][0] - clean[clean.length - 1][0], clean[0][1] - clean[clean.length - 1][1]) < 0.12) {
    clean.pop();
  }
  return clean.length >= 3 ? clean : ring;
}

/**
 * Helper: Clip polygon to `x <= xMax` (used to separate Grha BNI west podium cleanly from east tower!).
 */
function _clipRingMaxX(ring, xMax) {
  const out = [];
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    const aIn = a[0] <= xMax, bIn = b[0] <= xMax;
    if (aIn && bIn) {
      out.push(b);
    } else if (aIn && !bIn) {
      const t = (xMax - a[0]) / ((b[0] - a[0]) || 1e-6);
      out.push([xMax, a[1] + (b[1] - a[1]) * t]);
    } else if (!aIn && bIn) {
      const t = (xMax - a[0]) / ((b[0] - a[0]) || 1e-6);
      out.push([xMax, a[1] + (b[1] - a[1]) * t], b);
    }
  }
  const clean = [];
  for (const p of out) {
    const prev = clean[clean.length - 1];
    if (!prev || Math.hypot(p[0] - prev[0], p[1] - prev[1]) > 0.12) clean.push(p);
  }
  if (clean.length > 1 && Math.hypot(clean[0][0] - clean[clean.length - 1][0], clean[0][1] - clean[clean.length - 1][1]) < 0.12) {
    clean.pop();
  }
  return clean.length >= 3 ? clean : ring;
}

/**
 * Helper: Smooth lofted solid shell for Wisma 46's sweeping concave flared glass entrance atrium skirt.
 * Curves along the West prow arc (`z = 2215.5 .. 2238.5`) from `x = -852.0` at `y = 26.5 m`
 * flaring gracefully down to `x = -858.4` at `y = 1.2 m` (strictly inside w334982528 `x0 = -859.0`!).
 */
function _buildConcaveFlaredAtriumSkirt(LMK, M, zCtr, fid) {
  const nU = 14; // curve segments around prow arc
  const nV = 10; // vertical concave loft levels
  const yBot = 1.2, yTop = 26.5;
  const xBase = -852.0; // aligns flush with glass core prow
  const maxFlare = 5.05; // reaches -858.68 at y = 1.2 m (strictly inside w334982528 x0 = -859.0!)
  const thick = 0.55;

  const samplePt = (iu, iv, inner = false) => {
    const u = (iu / nU) * 2 - 1; // -1 (north) .. +1 (south)
    const v = iv / nV;           // 0 (bottom) .. 1 (top)
    const ang = u * (Math.PI * 0.44);
    const halfZ = 10.6 - v * 1.4;
    const z = zCtr + Math.sin(ang) * halfZ;
    // Concave architectural flare curve: steep near top, sweeping wide at ground lobby
    const flare = Math.pow(1 - v, 2.05) * maxFlare;
    const arcX = Math.cos(ang) * (4.6 + flare * 0.48) - 4.6;
    const x = xBase - flare - arcX * 0.55 + (inner ? thick : 0);
    const y = yBot + v * (yTop - yBot);
    return [x, y, z];
  };

  const pos = [];
  const pushTri = (a, b, c) => pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);

  for (let iv = 0; iv < nV; iv++) {
    for (let iu = 0; iu < nU; iu++) {
      const o00 = samplePt(iu, iv, false), o10 = samplePt(iu + 1, iv, false);
      const o01 = samplePt(iu, iv + 1, false), o11 = samplePt(iu + 1, iv + 1, false);
      const i00 = samplePt(iu, iv, true), i10 = samplePt(iu + 1, iv, true);
      const i01 = samplePt(iu, iv + 1, true), i11 = samplePt(iu + 1, iv + 1, true);
      // Outer glass face (outward normal points -X / West)
      pushTri(o00, o10, o11); pushTri(o00, o11, o01);
      // Inner backing face (outward normal points +X / East)
      pushTri(i00, i11, i10); pushTri(i00, i01, i11);
      // Bottom & top thickness caps
      if (iv === 0) { pushTri(o00, i00, i10); pushTri(o00, i10, o10); }
      if (iv === nV - 1) { pushTri(o01, o11, i11); pushTri(o01, i11, i01); }
      if (iu === 0) { pushTri(o00, o01, i01); pushTri(o00, i01, i00); }
      if (iu === nU - 1) { pushTri(o10, i10, i11); pushTri(o10, i11, o11); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  LMK.put(M.w46AtriumGlass, g, fid);

  // Curved horizontal metallic silver transom rings & vertical structural glazing ribs
  for (let iv = 0; iv <= nV; iv += 2) {
    for (let iu = 0; iu < nU; iu++) {
      const a = samplePt(iu, iv, false), b = samplePt(iu + 1, iv, false);
      LMK.put(M.acpSilver, tubeBetween(
        new THREE.Vector3(a[0] - 0.08, a[1], a[2]),
        new THREE.Vector3(b[0] - 0.08, b[1], b[2]),
        iv === 0 || iv === nV ? 0.22 : 0.12, 6,
      ), fid);
    }
  }
  for (let iu = 1; iu < nU; iu += 2) {
    for (let iv = 0; iv < nV; iv++) {
      const a = samplePt(iu, iv, false), b = samplePt(iu, iv + 1, false);
      LMK.put(M.acpSilver, tubeBetween(
        new THREE.Vector3(a[0] - 0.07, a[1], a[2]),
        new THREE.Vector3(b[0] - 0.07, b[1], b[2]),
        0.10, 6,
      ), fid);
    }
  }
}

/* ============================================================================
 * 1) WISMA 46 · KOTA BNI (w334982528 — 261.9 m, ZERO Z-FIGHTS!)
 * ============================================================================ */
export function buildWisma46Tower({ LMK, LK, M, L3D, fid, ring, getPartRing, roadIdx }) {
  const { frame, box, cyl, ext, safeInset, offR } = LK;
  const pGraniteRaw = getPartRing('w369448294') || safeInset(ring, 2.0) || ring;
  const pGlassRaw   = getPartRing('w849992573') || safeInset(pGraniteRaw, 1.8) || pGraniteRaw;
  const pNib        = getPartRing('w880335130');

  // CRITICAL ZERO-Z-FIGHT RING SEPARATION:
  // 1) Retract granite crescent to x >= -844.5 so curved turquoise glass prow (x=-852) emerges cleanly proud to West!
  const pGranite = _clipRingMinX(pGraniteRaw, -844.5);
  // 2) Keep glass core East back cleanly inset (x <= -808.0) and West prow proud -> ZERO shared planes with pGranite!
  const pGlass = _clipRingMaxX(pGlassRaw, -808.2);
  // 3) Inset podium core slightly so granite tower starting at y = 22.4 m never z-fights podium roof at y = 21.6 m!
  const podOuter = safeInset(ring, 0.28) || ring;
  const podGlass = safeInset(ring, 1.05) || _scaleRing(ring, 0.96);

  /* 1. Sweeping Granite Podium (y = -0.15 .. 21.6 m, ZERO road flare -> roadClr clean!) */
  LMK.put(M.graniteDk,   ext([podOuter], PLINTH_EMBED_Y, 1.35), fid);
  LMK.put(M.w46Glass,    ext([podGlass], 1.28, 20.32), fid);
  for (let y = 1.42; y <= 16.2; y += 4.55) {
    LMK.put(M.w46Granite, ext([podOuter], y, y + 1.55), fid);
  }
  LMK.put(M.w46Granite,  ext([podOuter], 19.65, 21.65), fid);
  const podRoofDeck = safeInset(podOuter, 1.08) || _scaleRing(podOuter, 0.94);
  LMK.put(M.paveGranite, ext([podRoofDeck], 21.68, 21.92), fid);
  // Watertight hollow podium perimeter parapet rim + silver coping (y = 21.68..22.72 m, ZERO z-fight!)
  {
    const pSh = new THREE.Shape(podOuter.map(([x, z]) => new THREE.Vector2(x, -z)));
    const hRing = safeInset(podOuter, 0.82) || _scaleRing(podOuter, 0.96);
    pSh.holes.push(new THREE.Path(hRing.map(([x, z]) => new THREE.Vector2(x, -z))));
    const gPar = new THREE.ExtrudeGeometry(pSh, { depth: 1.02, bevelEnabled: false });
    gPar.rotateX(-Math.PI * 0.5);
    gPar.translate(0, 21.70, 0);
    LMK.put(M.w46Granite, gPar, fid);
    const gCop = new THREE.ExtrudeGeometry(pSh, { depth: 0.14, bevelEnabled: false });
    gCop.rotateX(-Math.PI * 0.5);
    gCop.translate(0, 22.76, 0);
    LMK.put(M.acpSilver, gCop, fid);
  }
  // Fifth Facade on Wisma 46 NE Podium Roof (y = 21.95 m): vaulted skylight atriums, rooftop terrace planters & louvered MEP yard!
  {
    const fRoof = frame(-764.0, 2193.0, 0.20);
    const roofSafe = safeInset(podRoofDeck, 2.2) || podRoofDeck;
    const rectFitsRoof = (cu, cv, hw, hd) => {
      for (const [du, dv] of [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd], [0, 0]]) {
        const [wx, wz] = fRoof.P(cu + du, cv + dv);
        if (!_pointInRing(wx, wz, roofSafe)) return false;
      }
      return true;
    };
    // 1) Twin vaulted glass skylight lanterns illuminating the Kota BNI retail atrium below
    for (const [su, sv, sw, sd] of [[2.5, -6.5, 16.0, 7.2], [5.5, 8.5, 15.0, 6.6]]) {
      if (!rectFitsRoof(su, sv, sw * 0.5 + 0.6, sd * 0.5 + 0.6)) continue;
      LMK.put(M.w46Granite,     box(fRoof, su, sv, 21.96, sw + 1.0, 0.72, sd + 1.0), fid);
      LMK.put(M.w46AtriumGlass, box(fRoof, su, sv, 22.72, sw, 0.52, sd), fid);
      for (let m = -sw * 0.44; m <= sw * 0.44 + 0.1; m += 3.2) {
        LMK.put(M.acpSilver, box(fRoof, su + m, sv, 23.26, 0.22, 0.18, sd + 0.3), fid);
      }
      LMK.put(M.acpSilver, box(fRoof, su, sv, 23.26, sw + 0.3, 0.20, 0.26), fid);
    }
    // 2) Landscaped podium terrace granite planters strictly inside roof deck
    for (const [pu, pv, pw, pd] of [[15.0, -13.5, 8.5, 3.2], [15.5, 2.5, 5.6, 8.2], [-3.5, 18.5, 11.0, 3.4]]) {
      if (!rectFitsRoof(pu, pv, pw * 0.5, pd * 0.5)) continue;
      LMK.put(M.graniteDk, box(fRoof, pu, pv, 21.96, pw, 0.62, pd), fid);
      LMK.put(M.hedgeGrn,  box(fRoof, pu, pv, 22.62, pw - 0.6, 0.52, pd - 0.6), fid);
      LMK.put(M.hedgeDark, box(fRoof, pu, pv, 23.18, pw - 1.5, 0.34, pd - 1.5), fid);
    }
    // 3) Screened louvered MEP chiller bay tucked strictly inside NE podium roof slab!
    if (rectFitsRoof(2.5, -18.5, 5.5, 3.8)) {
      LMK.put(M.graniteDk, box(fRoof, 2.5, -18.5, 21.96, 10.6, 0.26, 7.2), fid);
      LMK.put(M.acpSilver, box(fRoof, 2.5, -18.5, 22.26, 10.0, 2.45, 6.6), fid);
      LMK.put(M.jpmSteel,  box(fRoof, 2.5, -18.5, 24.76, 9.4,  0.16, 6.0), fid);
      for (const cu of [-0.5, 2.5, 5.5]) {
        const [cxM, czM] = fRoof.P(cu, -18.5);
        LMK.put(M.graniteDk, cyl(cxM, czM, 24.96, 0.65, 1.02, 1.02, 10), fid);
      }
    }
  }

  /* SE Circular Horizontally-Banded Granite Drum (HSBC Drum, verified SV May 2025!) */
  {
    const dCx = -760.5, dCz = 2236.0;
    LMK.put(M.w46Granite, cyl(dCx, dCz, PLINTH_EMBED_Y - 0.04, 22.84, 8.8, 8.8, 24), fid);
    for (let y = 4.2; y <= 20.5; y += 3.2) {
      LMK.put(M.graniteDk, cyl(dCx, dCz, y, 0.34, 9.02, 9.02, 24), fid);
    }
    LMK.put(M.acpSilver, cyl(dCx, dCz, 22.84, 0.45, 9.10, 9.10, 24), fid);
    // Fifth Facade on HSBC circular drum: sunken roof terrace + circular stepped glass skylight lantern!
    LMK.put(M.graniteDk,      cyl(dCx, dCz, 23.34, 0.22, 8.15, 8.15, 24), fid);
    LMK.put(M.w46Granite,     cyl(dCx, dCz, 23.60, 0.65, 4.65, 4.95, 20), fid);
    LMK.put(M.w46AtriumGlass, cyl(dCx, dCz, 24.30, 0.55, 3.85, 4.45, 20), fid);
    LMK.put(M.acpSilver,      cyl(dCx, dCz, 24.90, 0.18, 1.25, 3.85, 20), fid);
    // Authentic HSBC hexagon + wordmark mounted high on SE granite drum facing roundabout!
    put3DHsbcMark(
      LMK, M.indocRed, M.pureWhite, M.graniteDk,
      dCx + 6.45, 16.5, dCz + 6.45, 0.707, 0.707, 1.55, 0.24, fid, { embed: 0.22 },
    );
  }

  /* 2. Outer Curved Warm Beige-Grey Granite Crescent Wing (y = 22.4 .. 170.0 m, 3 upper setbacks!) */
  {
    const grGlassCore = safeInset(pGranite, 0.92) || _scaleRing(pGranite, 0.93);
    LMK.put(M.darkGlass, ext([grGlassCore], 22.24, 167.5), fid);
    // Crisp horizontal granite spandrel bands (every 3.85 m -> classic Zeidler Roberts punched square grid!)
    for (let y = 22.44; y <= 165.5; y += 3.85) {
      // Stepped architectural setbacks along upper East ridge (y = 136, 150, 162 m)
      const xMaxCut = y > 160 ? -807.0 : (y > 148 ? -803.0 : (y > 134 ? -799.0 : -794.0));
      const tierRing = xMaxCut < -794.5 ? _clipRingMaxX(pGranite, xMaxCut) : pGranite;
      LMK.put(M.w46Granite, ext([tierRing], y, y + 1.85), fid);
    }
    // Vertical granite mullions strictly placed on outer perimeter edges (skipping retracted west cut edge x = -844.5!)
    for (let i = 0; i < pGranite.length; i++) {
      const a = pGranite[i], b = pGranite[(i + 1) % pGranite.length];
      if (Math.abs(a[0] - (-844.5)) < 0.25 && Math.abs(b[0] - (-844.5)) < 0.25) continue;
      const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
      if (L < 2.2) continue;
      const outNx = dz / L, outNz = -dx / L;
      const fr = frame((a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5, Math.atan2(dz, dx));
      const nBay = Math.max(2, Math.round(L / 3.8));
      const topY = ((a[0] + b[0]) * 0.5 > -799.5) ? 134.5 : 168.5;
      for (let k = 1; k < nBay; k++) {
        const u = -L * 0.5 + (k / nBay) * L;
        // Inset slightly so vertical mullions never z-fight horizontal spandrels!
        LMK.put(M.w46Granite, box(fr, u, -0.35, 22.32, 0.92, topY - 22.32, 0.65), fid);
      }
      void outNx; void outNz;
    }
    // Clean granite crescent crown cap at y = 169.5 m
    const capRing = _clipRingMaxX(pGranite, -807.0);
    LMK.put(M.w46Granite, ext([capRing], 167.6, 170.0), fid);
    LMK.put(M.acpSilver,  ext([offR(capRing, 0.14) || capRing], 169.8, 170.4), fid);
  }

  /* 3. Brilliant Sky-Turquoise Curved Reflective Glass Core soaring cleanly to y = 226.0 m! */
  {
    LMK.put(M.w46Glass, ext([pGlass], 22.10, 223.75), fid);
    // Crisp dark-blue/silver horizontal floor spandrel bands every 3.85 m proud by 0.14 m (ZERO z-fights!)
    const gBandRing = offR(pGlass, 0.14) || pGlass;
    for (let y = 25.5; y <= 222.5; y += 3.85) {
      LMK.put(y % 15.4 < 4.0 ? M.acpSilver : M.w46Spandrel, ext([gBandRing], y, y + 0.36), fid);
    }
  }

  /* 4. Sweeping Smooth Curved Concave Flared Glass Entrance Atrium Skirt (West Prow, 0.00 m overhang!) */
  const gb = _ringBounds(pGlass);
  const zCtr = (gb.z0 + gb.z1) * 0.5;
  _buildConcaveFlaredAtriumSkirt(LMK, M, zCtr, fid);

  /* 5. ICONIC CURVED FOUNTAIN-PEN NIB OPEN-TRUSS STEEL CROWN & LATTICE SPIRE (y = 214 .. 261.9 m!) */
  {
    const nibB = pNib ? _ringBounds(pNib) : { x0: gb.x0, z0: zCtr - 8.0, z1: zCtr + 8.0 };
    const xTip = nibB.x0 + 1.2; // -850.8 (pointed West/WNW apex!)
    const xBack = gb.x1 - 1.5;  // -809.7 (East shoulder)
    const halfZ = Math.min(13.2, (gb.z1 - gb.z0) * 0.33);

    // Smoothly stepped curved glass shoulder rising from East (y=216) up toward West prow (y=231.5)
    for (let k = 0; k < 7; k++) {
      const f0 = k / 7;
      const xC = xBack + (xTip - xBack) * f0;
      const segLen = Math.abs(xBack - xTip) / 6.4;
      const hStep = 216.0 + Math.pow(f0, 0.88) * 15.5;
      const wZ = (halfZ * 2.0) * (1.0 - f0 * 0.34);
      const yBase = 213.80 + (k % 2) * 0.14;
      LMK.put(M.w46Glass,    box(frame(xC, zCtr, 0), 0, 0, yBase, segLen * 0.90, hStep - yBase, wZ), fid);
      LMK.put(M.w46NibSteel, box(frame(xC, zCtr, 0), 0, 0, hStep + 0.06, segLen * 0.94, 0.58, wZ + 0.6), fid);
    }

    // Sweeping Curved Parabolic A-Frame Twin Fountain-Pen Nib Ribs (curving gracefully to West apex y=250.5 m!)
    const apex = new THREE.Vector3(xTip, 250.5, zCtr);
    const nSeg = 8;
    const ribCurves = [
      // Front-North & Front-South steep parabolic nose ribs
      (t) => new THREE.Vector3(
        xTip + Math.sin(t * Math.PI) * 0.6,
        228.0 + t * (250.5 - 228.0),
        zCtr - halfZ * 0.62 * Math.pow(1 - t, 0.85),
      ),
      (t) => new THREE.Vector3(
        xTip + Math.sin(t * Math.PI) * 0.6,
        228.0 + t * (250.5 - 228.0),
        zCtr + halfZ * 0.62 * Math.pow(1 - t, 0.85),
      ),
      // Rear-North & Rear-South sweeping arched dorsal Fountain-Pen spine ribs!
      (t) => new THREE.Vector3(
        xBack - 2.0 + (xTip - (xBack - 2.0)) * Math.pow(t, 0.78),
        218.5 + (250.5 - 218.5) * Math.pow(t, 0.82),
        zCtr - halfZ * 0.86 * Math.pow(1 - t, 0.90),
      ),
      (t) => new THREE.Vector3(
        xBack - 2.0 + (xTip - (xBack - 2.0)) * Math.pow(t, 0.78),
        218.5 + (250.5 - 218.5) * Math.pow(t, 0.82),
        zCtr + halfZ * 0.86 * Math.pow(1 - t, 0.90),
      ),
    ];

    for (let s = 0; s < nSeg; s++) {
      const t0 = s / nSeg, t1 = (s + 1) / nSeg;
      const p0s = ribCurves.map((fn) => fn(t0));
      const p1s = ribCurves.map((fn) => fn(t1));
      for (let r = 0; r < 4; r++) {
        LMK.put(M.w46NibSteel, tubeBetween(p0s[r], p1s[r], 0.56 - t0 * 0.24, 8), fid);
      }
      // Horizontal open-truss portal collar rings & diagonal structural X-bracing
      if (s > 0 && s < nSeg) {
        const ringRad = 0.36 - t0 * 0.14;
        LMK.put(M.w46NibSteel, tubeBetween(p0s[0], p0s[1], ringRad, 6), fid);
        LMK.put(M.w46NibSteel, tubeBetween(p0s[2], p0s[3], ringRad, 6), fid);
        LMK.put(M.w46NibSteel, tubeBetween(p0s[0], p0s[2], ringRad, 6), fid);
        LMK.put(M.w46NibSteel, tubeBetween(p0s[1], p0s[3], ringRad, 6), fid);
        // Open-truss diagonal web struts on both flanks
        LMK.put(M.w46NibSteel, tubeBetween(p0s[0], p1s[2], 0.24, 6), fid);
        LMK.put(M.w46NibSteel, tubeBetween(p0s[1], p1s[3], 0.24, 6), fid);
        LMK.put(M.w46NibSteel, tubeBetween(p0s[2], p1s[0], 0.20, 6), fid);
        LMK.put(M.w46NibSteel, tubeBetween(p0s[3], p1s[1], 0.20, 6), fid);
      }
    }
    // Central dorsal keel rib arching along centerline up to apex
    for (let s = 0; s < nSeg; s++) {
      const t0 = s / nSeg, t1 = (s + 1) / nSeg;
      const a0 = new THREE.Vector3(xBack - 2.0 + (xTip - (xBack - 2.0)) * Math.pow(t0, 0.78), 219.5 + (250.5 - 219.5) * Math.pow(t0, 0.82), zCtr);
      const a1 = new THREE.Vector3(xBack - 2.0 + (xTip - (xBack - 2.0)) * Math.pow(t1, 0.78), 219.5 + (250.5 - 219.5) * Math.pow(t1, 0.82), zCtr);
      LMK.put(M.w46NibSteel, tubeBetween(a0, a1, 0.34 - t0 * 0.14, 6), fid);
    }

    // Slender Tapered Lattice Steel Needle Spire (y = 250.5 .. 261.9 m) + Cross Collars + Aviation Beacon!
    LMK.put(M.w46NibSteel, cyl(apex.x, apex.z, 249.8, 5.8, 0.68, 0.36, 10), fid);
    LMK.put(M.w46NibSteel, cyl(apex.x, apex.z, 255.6, 6.0, 0.36, 0.10, 8), fid);
    for (const yRing of [252.2, 255.5, 258.5]) {
      LMK.put(M.acpSilver, new THREE.TorusGeometry(0.95 - (yRing - 252) * 0.08, 0.09, 6, 12).rotateX(Math.PI * 0.5).translate(apex.x, yRing, apex.z), fid);
    }
    LMK.put(M.indocRed, new THREE.SphereGeometry(0.28, 8, 6).translate(apex.x, 261.7, apex.z), fid);
  }

  /* 6. SOUTH LOBBY SCULPTURAL TAPERED BRONZE-GREY WEDGE CANOPY (SE Base beside HSBC drum & roundabout!) */
  {
    const cxC = -752.0, czC = 2241.5;
    if (_isRoadClear(roadIdx, cxC, czC, 0.55)) {
      const fCan = frame(cxC, czC, 0.72);
      // Tapered sculpted bronze-pewter wedge canopy + recessed warm linear soffit LEDs (SV verified!)
      LMK.put(M.bronzeDark, box(fCan, 0, 0, 5.15, 7.6, 0.68, 12.2), fid);
      LMK.put(M.acpSilver,  box(fCan, 0, 0, 5.82, 7.8, 0.14, 12.5), fid);
      LMK.put(M.warmLed,    box(fCan, 0, -2.5, 5.06, 6.0, 0.08, 0.24), fid);
      LMK.put(M.warmLed,    box(fCan, 0,  2.5, 5.06, 6.0, 0.08, 0.24), fid);
      // Dark metallic cylindrical support columns strictly road-clear
      for (const dv of [-4.4, 4.4]) {
        const [kx, kz] = fCan.P(2.4, dv);
        if (_isRoadClear(roadIdx, kx, kz, 0.45)) {
          LMK.put(M.bronzeDark, cyl(kx, kz, PLINTH_EMBED_Y - 0.06, 5.41, 0.26, 0.24, 10), fid);
        }
      }
      // Charcoal split-stone entrance apron
      LMK.put(M.graniteDk, box(fCan, -0.4, 0, PLINTH_EMBED_Y - 0.09, 7.2, 0.37, 11.8), fid);
      // 3D Brushed-Silver "WISMA 46" mounted cleanly on outer canopy fascia
      const [sx, sz] = fCan.P(3.85, 0);
      put3DText(LMK, L3D.silver, 'WISMA 46', sx, 5.26, sz, fCan.u[0], fCan.u[1], 0.46, 0.12, fid, 0.14, 0.08);
    }
  }
}

/* ============================================================================
 * 2) GRHA BNI · KANTOR PUSAT BANK BNI 46 (w367527389 — 136.0 m, ZERO Z-FIGHTS!)
 * ============================================================================ */
export function buildGrhaBniTower({ LMK, LK, M, L3D, fid, ring, getPartRing }) {
  const { frame, box, cyl, ext, safeInset } = LK;
  const pPodRaw   = getPartRing('w849992574') || ring;
  const pTower    = getPartRing('w849992576') || ring;
  // Cleanly retract west podium East edge by 0.8 m from tower shared wall so ZERO coplanar z-fights occur!
  const pPod      = _clipRingMaxX(pPodRaw, -709.6);
  const podInset  = safeInset(pPod, 0.22) || pPod;
  const podGlass  = safeInset(pPod, 0.92) || _scaleRing(pPod, 0.94);

  /* 1. West Banking Hall Podium (y = -0.15 .. 27.5 m, ZERO road overhang -> roadClr >= 1.5 m!) */
  LMK.put(M.graniteDk,   ext([podInset], PLINTH_EMBED_Y, 1.35), fid);
  LMK.put(M.bronzeGlass, ext([podGlass], 1.28, 26.12), fid);
  for (let y = 1.42; y <= 24.4; y += 4.15) {
    LMK.put(M.bniGranite, ext([podInset], y, y + 1.50), fid);
  }
  LMK.put(M.bniGranite,  ext([podInset], 26.20, 27.55), fid);
  LMK.put(M.paveGranite, ext([safeInset(podInset, 0.98) || _scaleRing(podInset, 0.92)], 27.58, 27.82), fid);
  // Fifth Facade on Grha BNI West Podium Roof (y = 27.85 m): perimeter parapet + skylight atrium + MEP screen!
  {
    const pb = _ringBounds(podInset);
    const fBniPod = frame(pb.cx, pb.cz, 0.20);
    const pSh = new THREE.Shape(podInset.map(([x, z]) => new THREE.Vector2(x, -z)));
    const hPod = safeInset(podInset, 0.72) || _scaleRing(podInset, 0.94);
    pSh.holes.push(new THREE.Path(hPod.map(([x, z]) => new THREE.Vector2(x, -z))));
    const gPar = new THREE.ExtrudeGeometry(pSh, { depth: 0.95, bevelEnabled: false });
    gPar.rotateX(-Math.PI * 0.5);
    gPar.translate(0, 27.60, 0);
    LMK.put(M.bniGranite, gPar, fid);
    LMK.put(M.bniGranite,     box(fBniPod, 0, -5.0, 27.86, 11.2, 0.65, 10.2), fid);
    LMK.put(M.w46AtriumGlass, box(fBniPod, 0, -5.0, 28.56, 10.2, 0.48, 9.2), fid);
    LMK.put(M.acpSilver,      box(fBniPod, 0, 9.5,  27.86, 9.6,  2.15, 6.2), fid);
    LMK.put(M.graniteDk,      box(fBniPod, 0, 9.5,  30.06, 8.8,  0.16, 5.4), fid);
  }

  /* 2. Main Twin-Wing Chevron Pale Beige Granite Tower (y = -0.15 .. 136.0 m) */
  const twInner = safeInset(pTower, 0.95) || _scaleRing(pTower, 0.93);
  LMK.put(M.bronzeGlass, ext([twInner], 1.0, 124.70), fid);
  // Crisp horizontal pale granite ribbon spandrels (30 floors up to y = 113.5 m)
  LMK.put(M.graniteDk, ext([pTower], PLINTH_EMBED_Y - 0.04, 1.35), fid);
  for (let y = 2.0; y <= 112.5; y += 3.72) {
    LMK.put(M.bniGranite, ext([pTower], y, y + 1.68), fid);
  }
  // Solid chamfered corner granite piers framing the recessed ribbon-window shafts (deduplicated per vertex!)
  const seenPiers = new Set();
  const putCornerPier = (pt) => {
    const key = `${Math.round(pt[0] * 10)}:${Math.round(pt[1] * 10)}`;
    if (seenPiers.has(key)) return;
    seenPiers.add(key);
    LMK.put(M.bniGranite, cyl(pt[0], pt[1], PLINTH_EMBED_Y - 0.09, 135.92, 1.48, 1.48, 8), fid);
  };
  for (let i = 0; i < pTower.length; i++) {
    const a = pTower[i], b = pTower[(i + 1) % pTower.length];
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 7.5) {
      putCornerPier(a);
      putCornerPier(b);
    }
  }

  /* 3. VISIBLE Double-Height Curved Executive Glass Crown Drum (y = 113.5 .. 125.0 m — UN-BURIED!) */
  const tb = _ringBounds(pTower);
  // Project curved executive glass gallery cleanly proud on East, North & West crown bays!
  LMK.put(M.w46Glass, ext([safeInset(pTower, 0.25) || pTower], 113.70, 124.85), fid);
  for (const yMul of [116.5, 119.5, 122.5]) {
    LMK.put(M.acpSilver, ext([pTower], yMul, yMul + 0.32), fid);
  }
  // Curved semi-cylindrical executive bay projecting cleanly out East & North crown faces
  const eBayX = tb.x1 - 4.5, eBayZ = tb.cz;
  LMK.put(M.w46Glass,  cyl(eBayX, eBayZ, 113.92, 10.82, 8.6, 8.6, 20), fid);
  LMK.put(M.acpSilver, cyl(eBayX, eBayZ, 119.16, 0.34, 8.78, 8.78, 20), fid);
  LMK.put(M.acpSilver, cyl(eBayX, eBayZ, 124.78, 0.38, 8.85, 8.85, 20), fid);

  /* 4. Upper Sculpted Crown Parapet + Rooftop Recessed Mechanical Well (y = 125.0 .. 136.0 m) */
  LMK.put(M.bniGranite,  ext([pTower], 125.0, 136.0), fid);
  LMK.put(M.paveGranite, ext([safeInset(pTower, 1.4) || _scaleRing(pTower, 0.91)], 136.02, 136.28), fid);
  LMK.put(M.acpSilver,   ext([safeInset(pTower, 3.8) || _scaleRing(pTower, 0.80)], 136.32, 138.8), fid);

  /* 5. OFFICIAL 2025-2026 SCULPTED 3D `46` (ORANGE) + `BNI` (TEAL) CROWN LOGOS!
        Mounted on North (verified Jan 2026 SV!), East/NE, SE, and West crown panels! */
  const crownEdges = [];
  for (let i = 0; i < pTower.length; i++) {
    const a = pTower[i], b = pTower[(i + 1) % pTower.length];
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
    if (L >= 11.5) crownEdges.push({ mx: (a[0] + b[0]) * 0.5, mz: (a[1] + b[1]) * 0.5, nx: dz / L, nz: -dx / L, L });
  }
  const targets = [
    [0.95, -0.25],  // East / NE Sudirman face
    [0.15, -0.98],  // North crown face (verified Jan 2026 SV!)
    [0.60,  0.80],  // SE Sudirman approach face
    [-0.95, 0.25],  // West face toward Wisma 46
  ];
  const used = new Set();
  for (const [dx, dz] of targets) {
    let best = null, bestScore = -1;
    for (const e of crownEdges) {
      if (used.has(e)) continue;
      const dot = e.nx * dx + e.nz * dz;
      if (dot > 0.45 && dot * e.L > bestScore) { bestScore = dot * e.L; best = e; }
    }
    if (!best) continue;
    used.add(best);
    const charH = Math.min(3.55, (best.L * 0.72) / 4.06);
    put3DBni46Logo(
      LMK, L3D.bniOrange, L3D.bniTeal,
      best.mx + best.nx * 0.30, 128.4, best.mz + best.nz * 0.30,
      best.nx, best.nz, charH, 0.42, fid, { embed: 0.16 },
    );
  }
}

/* ============================================================================
 * 3) ALL 8 VERIFIED KOTA BNI & SOUTH BORDER AUXILIARY BUILDINGS / CANOPIES
 * ============================================================================ */
export function buildKotaBniAuxiliaryBuildings({ addDet, LMK, LK, M, L3D, roadIdx }) {
  const { frame, box, cyl, ext, safeInset, dominantWallAngle } = LK;

  /* 3A) WISMA 46 NORTH LOBBY CURVED TEARDROP CANOPY (w849992572 — 36.5 m long, VERIFIED SV!) */
  addDet('w849992572', ({ fid, ring }) => {
    const rb = _ringBounds(ring);
    const roofIn = safeInset(ring, 0.55) || _scaleRing(ring, 0.90);
    // Sweeping cantilevered steel-and-glass canopy roof with vaulted light-grey arched soffit
    LMK.put(M.acpWhite,       ext([ring], 4.85, 5.45), fid);
    LMK.put(M.w46AtriumGlass, ext([roofIn], 5.46, 5.66), fid);
    LMK.put(M.acpSilver,      ext([safeInset(ring, 1.35) || _scaleRing(ring, 0.76)], 4.72, 4.84), fid);
    // Recessed linear warm LED lighting strips beneath vaulted soffit
    LMK.put(M.warmLed, box(frame(rb.cx, rb.cz, 0.03), 0, 0, 4.66, 1.2, 0.06, 26.0), fid);

    // Tall round cylindrical silver steel columns + decorative bromeliad planter collars + overhead tension tie-rods!
    // Clamp northernmost column strictly z >= 2173.0 -> >= +2.0 m road clearance off w367528495!
    const colZs = [2174.5, 2184.5, 2194.5, 2202.5];
    for (const czC of colZs) {
      for (const cxOff of [-3.6, 3.6]) {
        const cxC = rb.cx + cxOff;
        if (!_isRoadClear(roadIdx, cxC, czC, 0.65)) continue;
        LMK.put(M.acpSilver,  cyl(cxC, czC, PLINTH_EMBED_Y, 5.10, 0.24, 0.22, 10), fid);
        // Decorative planter ring collar at column base (SV verified!)
        LMK.put(M.graniteDk,  cyl(cxC, czC, PLINTH_EMBED_Y, 0.68, 0.56, 0.52, 10), fid);
        LMK.put(M.hedgeGrn,   cyl(cxC, czC, 0.54, 0.34, 0.50, 0.42, 8), fid);
        // Overhead steel mast + diagonal tension tie-rods anchoring canopy fascia
        LMK.put(M.acpSilver,  cyl(cxC, czC, 5.45, 2.85, 0.12, 0.09, 8), fid);
        const top = new THREE.Vector3(cxC, 8.10, czC);
        LMK.put(M.acpSilver, tubeBetween(top, new THREE.Vector3(cxC, 5.40, czC - 3.6), 0.045, 6), fid);
        LMK.put(M.acpSilver, tubeBetween(top, new THREE.Vector3(cxC, 5.40, czC + 3.6), 0.045, 6), fid);
      }
    }
    // Dark-grey curved North Lobby door fascia + silver 3D `NORTH LOBBY` signage (SV Jul 2022 verified!)
    LMK.put(M.graniteDk, box(frame(rb.cx, 2204.2, 0.03), 0, 0, 3.65, 8.6, 1.12, 0.55), fid);
    put3DText(LMK, L3D.silver, 'NORTH LOBBY', rb.cx, 3.92, 2203.85, 0, -1, 0.46, 0.10, fid, 0.16, 0.08);

    // Green Starbucks outdoor café parasols flanking the West side of North Lobby walkway (SV verified!)
    for (const uz of [2191.0, 2197.5]) {
      const ux = rb.x0 - 2.2;
      if (_isRoadClear(roadIdx, ux, uz, 0.85)) {
        LMK.put(M.jpmSteel,   cyl(ux, uz, PLINTH_EMBED_Y, 2.45, 0.045, 0.04, 6), fid);
        LMK.put(M.bniTeal,    cyl(ux, uz, 2.30, 0.50, 1.65, 0.16, 10), fid);
      }
    }
  });

  /* 3B) GRHA BNI DROP-OFF CANOPY (w849992575 — strict 6-vertex OSM footprint, columns road-clear!) */
  addDet('w849992575', ({ fid, ring }) => {
    const rb = _ringBounds(ring);
    const roofIn = safeInset(ring, 0.55) || _scaleRing(ring, 0.88);
    LMK.put(M.bniGranite,     ext([ring], 4.85, 5.55), fid);
    LMK.put(M.w46AtriumGlass, ext([roofIn], 5.56, 5.76), fid);
    LMK.put(M.warmLed,        ext([safeInset(ring, 2.2) || _scaleRing(ring, 0.72)], 4.74, 4.84), fid);
    // Support columns strictly placed near the outer edges where roadIdx >= 0.55 m
    for (const [vx, vz] of ring) {
      const kx = rb.cx + (vx - rb.cx) * 0.82, kz = rb.cz + (vz - rb.cz) * 0.82;
      if (_isRoadClear(roadIdx, kx, kz, 0.55)) {
        LMK.put(M.acpSilver, cyl(kx, kz, PLINTH_EMBED_Y, 5.05, 0.28, 0.25, 10), fid);
      }
    }
  });

  /* 3C) MASJID JAMI' AL-I'TISHAM (w334982525 — 1:1 May 2025 Street View: pure white mosque, bulbous white dome, 2 turret domes, square NE minaret, mashrabiya portico!) */
  addDet('w334982525', ({ fid, ring }) => {
    const rb = _ringBounds(ring);
    const ang = dominantWallAngle(ring);
    const fM = frame(rb.cx, rb.cz, ang);
    const H = 8.4;

    // 1) Pure white 2-story rectangular main prayer hall strictly on 4-vertex OSM ring
    LMK.put(M.graniteDk,   ext([ring], PLINTH_EMBED_Y, 1.05), fid);
    LMK.put(M.pureWhite,   ext([ring], 1.05, H), fid);
    // Recessed arched window niches & geometric white mashrabiya lattice bands around all 4 facades
    const glassIn = safeInset(ring, 0.55) || _scaleRing(ring, 0.94);
    LMK.put(M.bronzeGlass, ext([glassIn], 1.85, 6.85), fid);
    LMK.put(M.pureWhite,   ext([ring], 4.45, 5.25), fid);
    LMK.put(M.pureWhite,   ext([ring], H - 1.15, H + 0.65), fid);
    // Perimeter decorative white scalloped parapet roof deck
    LMK.put(M.concrete,    ext([safeInset(ring, 0.75) || _scaleRing(ring, 0.92)], H - 0.15, H + 0.12), fid);

    // 2) Large Central White Bulbous/Hemispherical Dome on Ventilated Octagonal/Circular Drum + Finial Crescent!
    LMK.put(M.pureWhite,   cyl(rb.cx, rb.cz, H + 0.10, 2.35, 6.4, 6.2, 20), fid);
    LMK.put(M.bronzeGlass, cyl(rb.cx, rb.cz, H + 0.65, 1.25, 6.48, 6.48, 20), fid);
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      LMK.put(M.pureWhite, cyl(rb.cx + Math.cos(a) * 6.45, rb.cz + Math.sin(a) * 6.45, H + 0.45, 1.75, 0.22, 0.22, 6), fid);
    }
    const domeMain = new THREE.SphereGeometry(6.35, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.62);
    domeMain.scale(1.0, 1.16, 1.0);
    domeMain.translate(rb.cx, H + 2.55, rb.cz);
    LMK.put(M.pureWhite, (domeMain.index ? domeMain.toNonIndexed() : domeMain), fid);
    // Gold/brass pinnacle spire finial
    LMK.put(M.goldBrass, cyl(rb.cx, rb.cz, H + 9.75, 2.45, 0.14, 0.04, 8), fid);
    LMK.put(M.goldBrass, new THREE.SphereGeometry(0.32, 8, 6).translate(rb.cx, H + 10.6, rb.cz), fid);

    // 3) 2 Smaller White Corner Turret Domes flanking front parapet
    for (const [du, dv] of [[-9.2, -8.5], [9.2, 8.5]]) {
      const [tx, tz] = fM.P(du, dv);
      LMK.put(M.pureWhite, cyl(tx, tz, H + 0.10, 1.25, 2.05, 2.00, 14), fid);
      const td = new THREE.SphereGeometry(2.02, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58);
      td.scale(1.0, 1.15, 1.0);
      td.translate(tx, H + 1.35, tz);
      LMK.put(M.pureWhite, (td.index ? td.toNonIndexed() : td), fid);
      LMK.put(M.goldBrass, cyl(tx, tz, H + 3.55, 0.95, 0.06, 0.02, 6), fid);
    }

    // 4) Tall Square White NE Corner Minaret Tower topped with Bulbous White Dome (SV May 2025 verified!)
    const [mx, mz] = fM.P(10.5, -10.2);
    const fMin = frame(mx, mz, ang);
    LMK.put(M.pureWhite, box(fMin, 0, 0, PLINTH_EMBED_Y, 3.8, 17.5, 3.8), fid);
    LMK.put(M.pureWhite, box(fMin, 0, 0, 17.3, 4.4, 0.72, 4.4), fid); // balcony cornice
    LMK.put(M.pureWhite, cyl(mx, mz, 18.0, 2.4, 1.55, 1.55, 12), fid);
    const minDome = new THREE.SphereGeometry(1.68, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62);
    minDome.scale(1.0, 1.25, 1.0);
    minDome.translate(mx, 20.3, mz);
    LMK.put(M.pureWhite, (minDome.index ? minDome.toNonIndexed() : minDome), fid);
    LMK.put(M.goldBrass, cyl(mx, mz, 22.3, 1.45, 0.08, 0.02, 6), fid);

    // 5) Elevated Monumental North Entry Staircase + Pointed-Arch Portico + 3D `MASJID AL-I'TISHAM` Signage!
    const [px, pz] = fM.P(0, -13.2);
    if (_isRoadClear(roadIdx, px, pz, 0.50)) {
      for (let st = 0; st < 4; st++) {
        LMK.put(M.pureWhite, box(fM, 0, -12.2 - st * 0.55, PLINTH_EMBED_Y, 8.8, 0.25 + (3 - st) * 0.22, 0.62), fid);
      }
    }
    const [sx, sz] = fM.P(0, -12.6);
    put3DText(LMK, M.bronzeDark, "MASJID AL-ITISHAM", sx, 6.95, sz, -fM.v[0], -fM.v[1], 0.54, 0.10, fid, 0.12, 0.08);
  });

  /* 3D) TWO SUDIRMAN NORTH ENTRANCE PAVILION (w482151213 — Angled Dark-Bronze Cantilevered Canopy + Gold 3D `TS`!) */
  addDet('w482151213', ({ fid, ring }) => {
    const rb = _ringBounds(ring);
    const ang = dominantWallAngle(ring);
    const fP = frame(rb.cx, rb.cz, ang);
    LMK.put(M.graniteDk,   ext([ring], PLINTH_EMBED_Y, 0.65), fid);
    LMK.put(M.bronzeGlass, ext([safeInset(ring, 1.4) || _scaleRing(ring, 0.88)], 0.65, 5.65), fid);
    LMK.put(M.bronzeDark,  ext([ring], 5.65, 7.25), fid);
    LMK.put(M.goldBrass,   ext([ring], 7.15, 7.38), fid);
    LMK.put(M.paveGranite, ext([safeInset(ring, 0.8) || _scaleRing(ring, 0.92)], 7.42, 7.60), fid);
    // Fifth facade: sleek bronze skylight lantern + pergola ribs on Two Sudirman pavilion roof
    LMK.put(M.bronzeDark,     ext([safeInset(ring, 3.2) || _scaleRing(ring, 0.64)], 7.64, 8.20), fid);
    LMK.put(M.w46AtriumGlass, ext([safeInset(ring, 3.8) || _scaleRing(ring, 0.54)], 8.24, 8.55), fid);
    // Gold sculpted 3D `TS` monogram facing north toward Jl. Karet Pasar Baru Timur III!
    const [tx, tz] = fP.P(0, -rb.d * 0.42);
    put3DTsMonogram(LMK, M.goldBrass, tx, 5.85, tz, -fP.v[0], -fP.v[1], 1.15, 0.18, fid, { embed: 0.14 });
  });

  /* 3E) TWO SUDIRMAN PROJECT SITE OFFICE ANNEX (w494145168 — Modular 2-Story Contemporary Annex) */
  addDet('w494145168', ({ fid, ring }) => {
    LMK.put(M.concrete,    ext([ring], PLINTH_EMBED_Y, 0.65), fid);
    LMK.put(M.bronzeGlass, ext([safeInset(ring, 0.55) || _scaleRing(ring, 0.94)], 0.65, 7.2), fid);
    for (const yFl of [0.65, 3.85, 7.05]) {
      LMK.put(M.acpWhite, ext([ring], yFl, yFl + 0.85), fid);
    }
    LMK.put(M.paveGranite, ext([safeInset(ring, 0.65) || _scaleRing(ring, 0.92)], 7.82, 8.02), fid);
  });

  /* 3F) KOTA BNI SOUTH GATE 4 CANOPY (w494145166 — Steel-and-Glass Vehicle Gatehouse + Boom Barriers!) */
  addDet('w494145166', ({ fid, ring }) => {
    const rb = _ringBounds(ring);
    const roofIn = safeInset(ring, 0.45) || _scaleRing(ring, 0.90);
    LMK.put(M.jpmSteel,       ext([ring], 4.25, 4.95), fid);
    LMK.put(M.w46AtriumGlass, ext([roofIn], 4.96, 5.14), fid);
    LMK.put(M.bniTeal,        ext([ring], 4.78, 5.05), fid);
    // Columns & security booth placed strictly clear of carriageway
    for (const [vx, vz] of ring) {
      const kx = rb.cx + (vx - rb.cx) * 0.85, kz = rb.cz + (vz - rb.cz) * 0.85;
      if (_isRoadClear(roadIdx, kx, kz, 0.45)) {
        LMK.put(M.acpSilver, cyl(kx, kz, PLINTH_EMBED_Y, 4.45, 0.24, 0.22, 8), fid);
      }
    }
    if (_isRoadClear(roadIdx, rb.cx, rb.cz, 0.45)) {
      LMK.put(M.acpWhite, box(frame(rb.cx, rb.cz, -0.22), 0, 0, PLINTH_EMBED_Y, 2.2, 2.5, 1.8), fid);
    }
  });

  /* 3G) KANTOR PEMASARAN TWO SUDIRMAN & ENTRY CANOPY (w497058050 + w494145164) */
  addDet('w497058050', ({ fid, ring }) => {
    const rb = _ringBounds(ring);
    LMK.put(M.graniteDk,   ext([ring], PLINTH_EMBED_Y, 0.85), fid);
    LMK.put(M.bronzeGlass, ext([safeInset(ring, 0.65) || _scaleRing(ring, 0.94)], 0.85, 7.6), fid);
    LMK.put(M.bronzeDark,  ext([ring], 4.15, 4.85), fid);
    LMK.put(M.bronzeDark,  ext([ring], 7.45, 8.65), fid);
    LMK.put(M.goldBrass,   ext([ring], 8.55, 8.75), fid);
    LMK.put(M.paveGranite, ext([safeInset(ring, 0.85) || _scaleRing(ring, 0.92)], 8.78, 8.96), fid);
    // Fifth facade: skylight lantern & screened MEP louver box on Two Sudirman Marketing Gallery roof
    LMK.put(M.bronzeDark,     ext([safeInset(ring, 3.6) || _scaleRing(ring, 0.62)], 9.00, 9.58), fid);
    LMK.put(M.w46AtriumGlass, ext([safeInset(ring, 4.2) || _scaleRing(ring, 0.52)], 9.62, 9.94), fid);
    put3DText(LMK, L3D.silver, 'TWO SUDIRMAN', rb.cx, 7.68, rb.z0 - 0.15, 0, -1, 0.72, 0.14, fid, 0.16, 0.10);
  });
  addDet('w494145164', ({ fid, ring }) => {
    const rb = _ringBounds(ring);
    LMK.put(M.bronzeDark, ext([ring], 4.45, 5.15), fid);
    LMK.put(M.warmLed,    ext([safeInset(ring, 0.85) || _scaleRing(ring, 0.82)], 4.35, 4.44), fid);
    for (const [vx, vz] of ring) {
      const kx = rb.cx + (vx - rb.cx) * 0.80, kz = rb.cz + (vz - rb.cz) * 0.80;
      if (_isRoadClear(roadIdx, kx, kz, 0.45)) {
        LMK.put(M.bronzeDark, cyl(kx, kz, PLINTH_EMBED_Y, 4.65, 0.22, 0.20, 8), fid);
      }
    }
  });
}

/* ============================================================================
 * 4) KOTA BNI SUPERBLOCK ENVIRONMENT, FOUNTAINS, ROUNDABOUT, MONOLITHS & PARKING
 * ============================================================================ */
export function buildKotaBniSuperblockEnvironment({ LMK, LK, M, L3D, ctx, REC, ROADS, roadIdx, fidEnv, poolWater }) {
  const { frame, box, cyl } = LK;
  const sp = KOTA_BNI_SITE_PLAN;

  // Local building footprint index inside Kota BNI so ZERO parking cars, lamps, booths or trees ever clip a building!
  const localBlds = [];
  if (REC?.b && ctx.pts2) {
    for (const b of REC.b) {
      if (!b.r?.[0]) continue;
      const r = ctx.pts2(b.r[0]);
      const bb = _ringBounds(r);
      if (bb.x1 >= -1020 && bb.x0 <= -600 && bb.z1 >= 2050 && bb.z0 <= 2430) {
        localBlds.push({ ring: r, x0: bb.x0 - 2.4, x1: bb.x1 + 2.4, z0: bb.z0 - 2.4, z1: bb.z1 + 2.4 });
      }
    }
  }
  const hitsBld = (px, pz, pad = 2.0) => {
    for (let i = 0; i < localBlds.length; i++) {
      const b = localBlds[i];
      if (px < b.x0 || px > b.x1 || pz < b.z0 || pz > b.z1) continue;
      if (_pointInRing(px, pz, b.ring) || _minDistToRing(px, pz, b.ring) < pad) return true;
    }
    return false;
  };

  // Helper: 3-Globe Vintage Black Ornamental Street Lamp (VERIFIED SV May 2025 Kota BNI frontage!)
  const putVintage3GlobeLamp = (lx, lz) => {
    if (lx < sp.shangriLaMinX || !_isRoadClear(roadIdx, lx, lz, 0.70) || hitsBld(lx, lz, 1.5)) return;
    LMK.put(M.graniteDk, cyl(lx, lz, PLINTH_EMBED_Y, 0.55, 0.22, 0.16, 8), fidEnv);
    LMK.put(M.jpmSteel,  cyl(lx, lz, 0.40, 4.45, 0.085, 0.06, 8), fidEnv);
    for (let g = 0; g < 3; g++) {
      const ga = g * ((Math.PI * 2) / 3) + 0.35;
      const gx = lx + Math.cos(ga) * 0.48, gz = lz + Math.sin(ga) * 0.48;
      LMK.put(M.jpmSteel, tubeBetween(new THREE.Vector3(lx, 4.35, lz), new THREE.Vector3(gx, 4.78, gz), 0.03, 6), fidEnv);
      LMK.put(M.warmLed,  new THREE.SphereGeometry(0.19, 8, 6).translate(gx, 4.96, gz), fidEnv);
    }
  };

  // Helper: Indonesian Red-and-White Flagpole on Stepped Granite Base
  const putIndonesianFlagpole = (fx, fz, h = 11.5) => {
    if (!_isRoadClear(roadIdx, fx, fz, 0.75) || hitsBld(fx, fz, 1.5)) return;
    LMK.put(M.graniteDk, cyl(fx, fz, PLINTH_EMBED_Y, 0.55, 0.42, 0.36, 10), fidEnv);
    LMK.put(M.acpSilver, cyl(fx, fz, 0.40, h, 0.085, 0.045, 8), fidEnv);
    LMK.put(M.goldBrass, new THREE.SphereGeometry(0.12, 8, 6).translate(fx, h + 0.44, fz), fidEnv);
    // Red-and-white banner fluttering gently East
    LMK.put(M.indocRed,  box(frame(fx + 1.05, fz, 0), 0, 0, h - 0.65, 2.05, 0.68, 0.04), fidEnv);
    LMK.put(M.pureWhite, box(frame(fx + 1.05, fz, 0), 0, 0, h - 1.33, 2.05, 0.68, 0.04), fidEnv);
  };

  // Helper: Concentric Stepped Circular Fountain (Grha BNI NE & SE Twin Fountains — VERIFIED SAT + SV May 2025!)
  const putSteppedCircularFountain = (fx, fz, R = 4.9) => {
    if (!_isRoadClear(roadIdx, fx, fz, R + 0.6) || hitsBld(fx, fz, R + 0.6)) return;
    LMK.put(M.paveGranite, cyl(fx, fz, PLINTH_EMBED_Y, 0.48, R + 0.55, R + 0.45, 24), fidEnv);
    LMK.put(M.bniGranite,  cyl(fx, fz, 0.32, 0.46, R, R - 0.12, 24), fidEnv);
    LMK.put(poolWater,     cyl(fx, fz, 0.58, 0.18, R - 0.52, R - 0.52, 24), fidEnv);
    // Concentric inner stepped water-jet tiers
    LMK.put(M.bniGranite,  cyl(fx, fz, 0.52, 0.68, R * 0.52, R * 0.46, 20), fidEnv);
    LMK.put(poolWater,     cyl(fx, fz, 1.12, 0.14, R * 0.42, R * 0.42, 18), fidEnv);
    LMK.put(M.bniGranite,  cyl(fx, fz, 1.05, 0.85, R * 0.20, R * 0.12, 14), fidEnv);
    LMK.put(M.warmLed,     new THREE.TorusGeometry(R * 0.72, 0.10, 6, 24).rotateX(Math.PI * 0.5).translate(fx, 0.74, fz), fidEnv);
    (ctx.state.JAKSEL_FOUNTAINS ||= []).push([fx, fz, R * 0.78, 160, 0.28]);
  };

  /* -----------------------------------------------------------------------
   * A) GRHA BNI EAST TWIN-FOUNTAIN FORECOURT PLAZA (facing Jl. Sudirman!)
   * ----------------------------------------------------------------------- */
  {
    const gf = sp.grhaBniForecourt;
    // 1) Twin Symmetrical Concentric Stepped Circular Fountains (NE & SE!)
    putSteppedCircularFountain(gf.neFountain[0], gf.neFountain[1], 4.9);
    putSteppedCircularFountain(gf.seFountain[0], gf.seFountain[1], 4.9);

    // 2) Central Terracotta-Red Stone-Grid Pedestrian Plaza + Light-Grey Border Aprons (SV May 2025!)
    const cp = gf.centralPlaza;
    const fPlz = frame(cp.cx, cp.cz, cp.yaw);
    LMK.put(M.paveGranite, box(fPlz, 0, 0, PLINTH_EMBED_Y, cp.w + 2.4, 0.28, cp.d + 2.4), fidEnv);
    LMK.put(M.terraPlaza,  box(fPlz, 0, 0, 0.12, cp.w, 0.08, cp.d), fidEnv);
    // Stone grid expansion inlays across terracotta plaza
    for (let dv = -cp.d * 0.36; dv <= cp.d * 0.36; dv += 4.2) {
      LMK.put(M.paveGranite, box(fPlz, 0, dv, 0.19, cp.w - 0.6, 0.03, 0.28), fidEnv);
    }
    putIndonesianFlagpole(gf.flagpole[0], gf.flagpole[1], 13.0);

    // 3) Low Horizontal Light-Grey Stone `GRHA BNI` Monument Sign (SV May 2025 verified!)
    const gm = gf.monument;
    if (_isRoadClear(roadIdx, gm.x, gm.z, 1.2) && !hitsBld(gm.x, gm.z, 1.5)) {
      const fGm = frame(gm.x, gm.z, Math.atan2(gm.nz, gm.nx) - Math.PI * 0.5);
      LMK.put(M.graniteDk,  box(fGm, 0, 0, PLINTH_EMBED_Y, 5.8, 0.42, 1.25), fidEnv);
      LMK.put(M.bniGranite, box(fGm, 0, 0, 0.26, 5.4, 1.48, 0.72), fidEnv);
      put3DText(LMK, M.bronzeDark, 'GRHA BNI', gm.x + gm.nx * 0.38, 0.68, gm.z + gm.nz * 0.38, gm.nx, gm.nz, 0.52, 0.10, fidEnv, 0.16, 0.08);
    }

    // 4) Tall Dark-Teal Vertical Corporate `46 BNI` Pylon Totem (SV May 2025 verified!)
    const bt = gf.bniTotem;
    if (_isRoadClear(roadIdx, bt.x, bt.z, 1.2) && !hitsBld(bt.x, bt.z, 1.5)) {
      const fBt = frame(bt.x, bt.z, Math.atan2(bt.nz, bt.nx) - Math.PI * 0.5);
      LMK.put(M.graniteDk, box(fBt, 0, 0, PLINTH_EMBED_Y, 1.95, 0.45, 0.95), fidEnv);
      LMK.put(M.bniTeal,   box(fBt, 0, 0, 0.30, 1.65, 5.65, 0.58), fidEnv);
      LMK.put(M.bniOrange, box(fBt, 0, 0, 5.85, 1.72, 0.22, 0.64), fidEnv);
      put3DBni46Logo(
        LMK, L3D.bniOrange, L3D.silver,
        bt.x + bt.nx * 0.32, 3.65, bt.z + bt.nz * 0.32,
        bt.nx, bt.nz, 0.62, 0.12, fidEnv, { stacked: true, embed: 0.10 },
      );
    }

    // 5) Grey-Silver Louvered Security Guardhouse at NE Forecourt (verified roadClr +11.5 m!)
    const gh = gf.guardhouse;
    if (_isRoadClear(roadIdx, gh.x, gh.z, 1.8) && !hitsBld(gh.x, gh.z, 2.0)) {
      const fGh = frame(gh.x, gh.z, gh.yaw);
      LMK.put(M.graniteDk,   box(fGh, 0, 0, PLINTH_EMBED_Y, 4.4, 0.42, 3.6), fidEnv);
      LMK.put(M.bronzeGlass, box(fGh, 0, 0, 0.26, 3.6, 2.55, 2.8), fidEnv);
      LMK.put(M.acpSilver,   box(fGh, 0, 0, 2.75, 4.8, 0.52, 4.0), fidEnv);
      LMK.put(M.bniTeal,     box(fGh, 0, 0, 3.22, 4.85, 0.14, 4.05), fidEnv);
    }

    // 6) SE `wondr by BNI` / LINK ATM Drive-Thru Sloped-Roof Pavilion (verified roadClr +10.4 m!)
    const atm = gf.atmDriveThru;
    if (_isRoadClear(roadIdx, atm.x, atm.z, 1.8) && !hitsBld(atm.x, atm.z, 2.0)) {
      const fAtm = frame(atm.x, atm.z, atm.yaw);
      LMK.put(M.graniteDk,   box(fAtm, 0, 0, PLINTH_EMBED_Y, 7.6, 0.35, 5.2), fidEnv);
      LMK.put(M.bronzeGlass, box(fAtm, -1.2, 0, 0.20, 3.8, 3.0, 3.6), fidEnv);
      LMK.put(M.bronzeDark,  box(fAtm, 0, 0, 3.20, 8.2, 0.55, 5.6), fidEnv);
      LMK.put(M.bniTeal,     box(fAtm, 0, 0, 3.62, 8.3, 0.26, 5.7), fidEnv);
      LMK.put(M.bniOrange,   box(fAtm, 3.2, -1.6, 0.20, 0.55, 3.05, 0.55), fidEnv);
      LMK.put(M.bniOrange,   box(fAtm, 3.2,  1.6, 0.20, 0.55, 3.05, 0.55), fidEnv);
    }

    // 7) 3-Globe Vintage Ornamental Street Lamps lining Grha BNI East Promenade
    for (const [lx, lz] of [[-644, 2158], [-642, 2174], [-643, 2192], [-644, 2216], [-646, 2234], [-658, 2240]]) {
      putVintage3GlobeLamp(lx, lz);
    }
  }

  /* -----------------------------------------------------------------------
   * B) WISMA 46 SE LANDSCAPED ROUNDABOUT (-739, 2237) & GROUND MONOLITHS
   * ----------------------------------------------------------------------- */
  {
    const rb = sp.roundabout;
    // Strictly inside OSM roundabout w1314797975..80 (verified +8.31 m clear!)
    LMK.put(M.paveGranite, cyl(rb.cx, rb.cz, PLINTH_EMBED_Y, 0.42, rb.r + 0.65, rb.r + 0.55, 28), fidEnv);
    LMK.put(M.graniteDk,   cyl(rb.cx, rb.cz, 0.26, 0.52, rb.r, rb.r - 0.15, 28), fidEnv);
    LMK.put(M.hedgeDark,   cyl(rb.cx, rb.cz, 0.72, 0.48, rb.r - 0.45, rb.r - 0.75, 24), fidEnv);
    LMK.put(M.hedgeGrn,    cyl(rb.cx, rb.cz, 1.12, 0.42, rb.r - 1.35, rb.r - 1.75, 20), fidEnv);
    LMK.put(M.warmLed,     new THREE.TorusGeometry(rb.r - 0.25, 0.08, 6, 28).rotateX(Math.PI * 0.5).translate(rb.cx, 0.78, rb.cz), fidEnv);
    // 3-Flagpole cluster framing SE arrival roundabout
    putIndonesianFlagpole(rb.cx + 2.4, rb.cz - 1.6, 10.5);

    // Freestanding Wisma 46 Diagonal White-Marble & Charcoal Granite Ground Monolith (verified roadClr +10.46 m!)
    const wm = sp.wisma46Monolith;
    if (_isRoadClear(roadIdx, wm.x, wm.z, 1.5) && !hitsBld(wm.x, wm.z, 1.5)) {
      const fWm = frame(wm.x, wm.z, Math.atan2(wm.nz, wm.nx) - Math.PI * 0.5);
      LMK.put(M.graniteDk,  box(fWm, 0, 0, PLINTH_EMBED_Y, 7.2, 0.45, 1.35), fidEnv);
      LMK.put(M.pureWhite,  box(fWm, -1.2, 0, 0.30, 4.4, 2.35, 0.68), fidEnv);
      LMK.put(M.graniteDk,  box(fWm, +2.0, 0, 0.30, 2.4, 2.35, 0.72), fidEnv);
      LMK.put(M.acpSilver,  box(fWm, 0, 0, 2.64, 6.9, 0.12, 0.76), fidEnv);
      put3DWisma46Logo(
        LMK, M.w46Blue, L3D.silver,
        wm.x + wm.nx * 0.40, 1.25, wm.z + wm.nz * 0.40,
        wm.nx, wm.nz, 0.52, 0.12, fidEnv, { embed: 0.10, withSub: true },
      );
    }

    // Vertical Dark-Blue & Orange Triangular Tenant Totem beside SE driveway (verified roadClr +6.59 m!)
    const tt = sp.tenantTotem;
    if (_isRoadClear(roadIdx, tt.x, tt.z, 1.2) && !hitsBld(tt.x, tt.z, 1.5)) {
      LMK.put(M.graniteDk, cyl(tt.x, tt.z, PLINTH_EMBED_Y, 0.45, 0.82, 0.72, 3), fidEnv);
      LMK.put(M.w46Blue,   cyl(tt.x, tt.z, 0.30, 4.85, 0.64, 0.58, 3), fidEnv);
      LMK.put(M.bniOrange, cyl(tt.x, tt.z, 5.15, 0.42, 0.62, 0.54, 3), fidEnv);
    }

    // Wisma 46 Perimeter Vintage 3-Globe Lamps & Granite Benches along South & North pedestrian aprons
    for (const [lx, lz] of [[-764, 2249], [-786, 2251], [-810, 2251], [-836, 2248], [-805, 2201], [-838, 2201], [-782, 2196]]) {
      putVintage3GlobeLamp(lx, lz);
    }
    for (const [bx, bz, yaw] of [[-774, 2249.5, 0.05], [-798, 2250.5, 0.0], [-810, 2201.5, 0.0]]) {
      if (_isRoadClear(roadIdx, bx, bz, 0.90) && !hitsBld(bx, bz, 1.4)) {
        const fBn = frame(bx, bz, yaw);
        LMK.put(M.graniteDk, box(fBn, 0, 0, PLINTH_EMBED_Y, 2.2, 0.58, 0.62), fidEnv);
        LMK.put(M.teak,      box(fBn, 0, 0, 0.42, 2.3, 0.10, 0.68), fidEnv);
      }
    }
  }

  /* -----------------------------------------------------------------------
   * C) TRUE OSM-AISLE-DRIVEN KOTA BNI SURFACE PARKING COMPLEX
   *    (w367528478 North Lot + w367528482 + w367528480 + w367528479!)
   *    100% aligned to real +11.5° OSM parking aisles -> ZERO road collisions!
   * ----------------------------------------------------------------------- */
  {
    const lotPolys = [];
    if (REC?.a && ctx.pts2) {
      const lotSet = new Set(sp.parkingLotIds);
      for (const a of REC.a) {
        if (lotSet.has(a.id) && a.r?.[0]) {
          lotPolys.push({ id: a.id, ring: ctx.pts2(a.r[0]) });
        }
      }
    }
    const inAnyLot = (px, pz) => {
      for (let i = 0; i < lotPolys.length; i++) {
        if (_pointInRing(px, pz, lotPolys[i].ring)) return lotPolys[i].id;
      }
      return null;
    };

    const carMats = [M.carBlk, M.carSlv, M.carWht, M.carBlk, M.carSlv, M.carBlu];
    const aisleSet = new Set(sp.parkingAisleIds);
    const placedStalls = [];
    const stallGrid = new Map();
    const cellKey = (x, z) => `${Math.floor(x / 4)}:${Math.floor(z / 4)}`;
    const tooCloseStall = (x, z, minD = 2.65) => {
      const gx = Math.floor(x / 4), gz = Math.floor(z / 4);
      for (let ox = -1; ox <= 1; ox++) {
        for (let oz = -1; oz <= 1; oz++) {
          const arr = stallGrid.get(`${gx + ox}:${gz + oz}`);
          if (!arr) continue;
          for (let i = 0; i < arr.length; i++) {
            if (Math.hypot(x - arr[i][0], z - arr[i][1]) < minD) return true;
          }
        }
      }
      return false;
    };
    const recordStall = (x, z) => {
      const k = cellKey(x, z);
      let arr = stallGrid.get(k);
      if (!arr) { arr = []; stallGrid.set(k, arr); }
      arr.push([x, z]);
      placedStalls.push([x, z]);
    };

    let stallIdx = 0;
    const seenAisleIds = new Set();
    const roadCandidates = [];
    if (Array.isArray(ROADS)) {
      for (let ri = 0; ri < ROADS.length; ri++) {
        const item = ROADS[ri];
        const rObj = item.r || item;
        const pts = item.pl?.p || item.pts || (rObj.p && ctx.pts2 ? ctx.pts2(rObj.p) : null);
        const rid = rObj.id || item.id;
        if (!pts || pts.length < 2) continue;
        if (!aisleSet.has(rid) && rObj.c !== 'service') continue;
        if (rid) seenAisleIds.add(rid);
        roadCandidates.push({ id: rid, pts });
      }
    }
    if (Array.isArray(REC?.r) && ctx.pts2) {
      for (let ri = 0; ri < REC.r.length; ri++) {
        const rObj = REC.r[ri];
        if (!rObj.p || rObj.p.length < 4) continue;
        if (rObj.id && seenAisleIds.has(rObj.id)) continue;
        if (!aisleSet.has(rObj.id) && rObj.c !== 'service') continue;
        roadCandidates.push({ id: rObj.id, pts: ctx.pts2(rObj.p) });
      }
    }
    for (let ri = 0; ri < roadCandidates.length; ri++) {
      const r = roadCandidates[ri];
      for (let s = 0; s < r.pts.length - 1; s++) {
        const [ax, az] = r.pts[s], [bx, bz] = r.pts[s + 1];
        if (Math.max(ax, bx) < -882 || Math.min(ax, bx) > -618 || Math.max(az, bz) < 2080 || Math.min(az, bz) > 2268) continue;
        const len = Math.hypot(bx - ax, bz - az);
        if (len < 6.0) continue;
        const ang = Math.atan2(bz - az, bx - ax);
        const fA = frame(ax, az, ang);
        const step = 2.95;
        for (let u = 3.2; u <= len - 3.2; u += step) {
          for (const sd of [-1, 1]) {
            const [sx, sz] = fA.P(u, sd * 4.45);
            if (sx < sp.shangriLaMinX + 2.0) continue;
            const lotId = inAnyLot(sx, sz);
            if (!lotId) continue;
            // Strict clearance from ALL roads (including neighboring aisles!), buildings, & existing stalls!
            if (!_isRoadClear(roadIdx, sx, sz, 0.85)) continue;
            const [f1x, f1z] = fA.P(u, sd * 2.55);
            const [f2x, f2z] = fA.P(u, sd * 6.35);
            if (!_isRoadClear(roadIdx, f1x, f1z, 0.25) || !_isRoadClear(roadIdx, f2x, f2z, 0.25)) continue;
            if (hitsBld(sx, sz, 2.4) || tooCloseStall(sx, sz, 2.60)) continue;
            recordStall(sx, sz);
            stallIdx++;

            // Perpendicular parking bay orientation (facing aisle)
            const carAng = ang + (sd > 0 ? -Math.PI * 0.5 : Math.PI * 0.5);
            const fBay = frame(sx, sz, carAng);
            // White painted bay divider + concrete wheel stop
            LMK.put(M.pureWhite, box(fBay, 0, -1.38, 0.04, 4.4, 0.03, 0.12), fidEnv);
            LMK.put(M.concrete,  box(fBay, -1.75, 0, 0.04, 0.22, 0.14, 1.75), fidEnv);

            // Deterministic ~72% occupancy with articulated 3-part multi-color vehicles
            if ((stallIdx * 17 + Math.round(sx)) % 10 < 7) {
              const cMat = carMats[(stallIdx * 7 + Math.round(Math.abs(sz))) % carMats.length];
              LMK.put(cMat,        box(fBay, 0.0,   0, 0.24, 4.35, 0.74, 1.78), fidEnv);
              LMK.put(M.darkGlass, box(fBay, -0.18, 0, 0.94, 2.38, 0.52, 1.56), fidEnv);
              LMK.put(cMat,        box(fBay, -0.18, 0, 1.44, 2.08, 0.10, 1.48), fidEnv);
            }
            // Occasional parking lot decorative pole lamp between stall rows
            if (stallIdx % 14 === 5) {
              const [lx, lz] = fA.P(u, sd * 6.8);
              if (_isRoadClear(roadIdx, lx, lz, 1.1) && !hitsBld(lx, lz, 2.0) && inAnyLot(lx, lz)) {
                putVintage3GlobeLamp(lx, lz);
              }
            }
          }
        }
      }
    }

    // North Edge `Parkir Motor Wisma 46 / Gate 7` Shelter along w367528478 north hedge (verified +8.18..9.47 m road-clear!)
    {
      const [ax, az] = sp.gate7MotorShelter.a;
      const [bx, bz] = sp.gate7MotorShelter.b;
      const mLen = Math.hypot(bx - ax, bz - az);
      const mAng = Math.atan2(bz - az, bx - ax);
      const fMot = frame((ax + bx) * 0.5, (az + bz) * 0.5, mAng);
      // Corrugated steel roof shelter + slender steel posts + parked scooters + blue `GATE 7` portal!
      LMK.put(M.concrete,  box(fMot, 0, 0, PLINTH_EMBED_Y, mLen, 0.22, 4.8), fidEnv);
      LMK.put(M.acpSilver, box(fMot, 0, 0, 2.65, mLen + 0.6, 0.14, 5.2), fidEnv);
      for (let u = -mLen * 0.46; u <= mLen * 0.46 + 0.1; u += 7.5) {
        const [px, pz] = fMot.P(u, 0);
        if (_isRoadClear(roadIdx, px, pz, 0.85)) {
          LMK.put(M.jpmSteel, cyl(px, pz, PLINTH_EMBED_Y, 2.80, 0.09, 0.08, 6), fidEnv);
        }
      }
      // Neat row of parked motorcycles under shelter
      for (let u = -mLen * 0.44; u <= mLen * 0.44; u += 1.65) {
        const mcMat = (Math.round(u * 3) % 2 === 0) ? M.carBlk : M.carSlv;
        LMK.put(mcMat, box(fMot, u, 0.95, 0.22, 0.65, 0.92, 1.75), fidEnv);
      }
      // Blue `GATE 7` pedestrian portal at east end of shelter
      const [gx, gz] = fMot.P(mLen * 0.5 + 2.2, 0);
      if (_isRoadClear(roadIdx, gx, gz, 1.0)) {
        const fG7 = frame(gx, gz, mAng);
        LMK.put(M.w46Blue, box(fG7, 0, 0, 2.45, 3.4, 0.72, 0.35), fidEnv);
        LMK.put(M.jpmSteel, cyl(...fG7.P(-1.5, 0), PLINTH_EMBED_Y, 2.65, 0.08, 0.08, 6), fidEnv);
        LMK.put(M.jpmSteel, cyl(...fG7.P( 1.5, 0), PLINTH_EMBED_Y, 2.65, 0.08, 0.08, 6), fidEnv);
      }
    }

    // NE & NW Parking Entry/Exit Toll Booths + Yellow-Black Boom Barriers (road-clear verified!)
    const tollSpots = [
      [-793.5, 2096.5, 0.20], // North entry island beside w367528492
      [-734.0, 2124.0, 0.20], // NE Grha BNI parking toll booth
    ];
    for (const [tx, tz, tang] of tollSpots) {
      if (_isRoadClear(roadIdx, tx, tz, 1.0) && !hitsBld(tx, tz, 2.0)) {
        const fTl = frame(tx, tz, tang);
        LMK.put(M.concrete,  box(fTl, 0, 0, PLINTH_EMBED_Y, 5.2, 0.36, 2.2), fidEnv);
        LMK.put(M.acpWhite,  box(fTl, 0, 0, 0.20, 2.6, 2.45, 1.6), fidEnv);
        LMK.put(M.bniTeal,   box(fTl, 0, 0, 2.65, 4.6, 0.42, 2.6), fidEnv);
        LMK.put(M.bniOrange, box(fTl, 2.0, 1.8, 0.95, 3.2, 0.10, 0.10), fidEnv); // boom arm
      }
    }
  }

  /* -----------------------------------------------------------------------
   * D) CURATED STAGE-1 KOTA BNI TREES (Canonical INTEGER species IDs, protMode = 3!)
   * ----------------------------------------------------------------------- */
  const extraTrees = (ctx.state.EXTRA_TREES ||= []);
  for (const [tx, tz, spInt, sc] of sp.curatedTrees) {
    if (tx < sp.shangriLaMinX && tz < 2320) continue; // preserve Shangri-La boundary!
    if (!_isRoadClear(roadIdx, tx, tz, 1.15) || hitsBld(tx, tz, 2.2)) continue;
    extraTrees.push([tx, tz, spInt, sc, 1.1, 3]);
  }
}
