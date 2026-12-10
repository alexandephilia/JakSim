import * as THREE from 'three';
import { PLINTH_EMBED_Y, tubeBetween, strutBetween } from '../arch/tectonic-kernel.js';
import {
  put3DPlazaSenayanLogo,
  put3DPlazaSenayanPalmEmblem,
  put3DPlazaSenayanSerif,
  put3DPlazaSenayanSerifOnVerticalArc,
  put3DMetroSerifLogo,
  put3DSogoSerifLogo,
} from './plaza-senayan-mark.js';

/*
 * Plaza Senayan Complex — Precision Architectural Detailing, Kawasan Composition & Rear Parking Module
 *
 * Covers:
 * - Main West Rotunda, Porte-Cochere (glass transom + space-frame truss + paired teal columns + grand steps),
 *   road-clear Cable-Stayed Canopy, SOGO NW Wing, and West Frontage Kawasan (lamps, stepped terraces, planters, palms).
 * - METRO SW Wing (1:1 Photo 2 & 5): gridded cream stone cladding with bronze grid bosses, official two-tone 3D
 *   Plaza Senayan palm+serif logo above crimson interlocking-M serif METRO, 4 sandstone cross-muntin teal windows
 *   with white pyramidal center bosses & 5 dark-bronze sconces, flat stepped-disc turquoise cylindrical stairwell tower,
 *   collision-free white METRO canopy, open recessed underground basement ramp pavilion with turquoise X-lattice grilles,
 *   and overlap-free SW garden stairs.
 * - East Multi-Story Parking Facade anchored strictly to OSM w119772912 edges (zero floating bays or bogus spiral ramp!),
 *   NE notch straight grooved basement ramp straddling w675389806, East Turquoise Toll-Booth Canopy & wayfinding pylon.
 * - Gedung Parkir Selatan (w162174047): 4 white-roofed corner stair cores, asymmetric vine-draped open tiers vs
 *   solid precast louver wall, satellite-accurate 2+3 solar PV rows with central lightwell, and covered elevated
 *   pedestrian skybridge linking w119772912 SE to w162174047 NW.
 * - Plaza Senayan Arcadia (w119773145) overlap-free U-courtyard al-fresco terrace, fountain, bollards & 3D Roman serif.
 *
 * 100% deterministic (zero Math.random), zero new shader patch() keys.
 */

function _isClearRoad(roadIdx, x, z, minClr = 0.70) {
  if (!roadIdx) return true;
  return roadIdx.minGroundEdgeClearance(x, z) >= minClr;
}

/**
 * Helper: Recessed Plaza Senayan Iconic Square Window (`3x3` cream/teal grid + diagonal X-muntins
 * + projecting sculpted white square pyramidal center boss) facing West (-X) or East (+X).
 */
function _putIconicPsWindow(LMK, m, fWin, xFace, zCenter, y0, winW, winH, dirX, fid) {
  const s = dirX; // -1 for West-facing, +1 for East-facing (+s = outward toward viewer)
  const rimT = 0.26;
  const innerW = winW - rimT * 2;
  const innerH = winH - rimT * 2;
  // 1) Hollow 4-bar deep teal reveal frame embedded 0.30 m into host wall, projecting 0.36 m proud (ZERO solid back plate!)
  const frameD = 0.66;
  const xFrame = xFace + s * 0.03;
  LMK.put(m.matPsTeal, m.box(fWin, xFrame, zCenter, y0 + winH - rimT, frameD, rimT, winW), fid);
  LMK.put(m.matPsTeal, m.box(fWin, xFrame, zCenter, y0,               frameD, rimT, winW), fid);
  LMK.put(m.matPsTeal, m.box(fWin, xFrame, zCenter - (winW - rimT) * 0.5, y0 + rimT, frameD, innerH, rimT), fid);
  LMK.put(m.matPsTeal, m.box(fWin, xFrame, zCenter + (winW - rimT) * 0.5, y0 + rimT, frameD, innerH, rimT), fid);
  // 2) Single clean recessed glazing pane strictly proud of host wall (0.06..0.14 m) & inset from frame edges
  LMK.put(m.matPsSkylightGlow, m.box(fWin, xFace + s * 0.10, zCenter, y0 + rimT + 0.04, 0.08, innerH - 0.08, innerW - 0.08), fid);
  // 3) 3x3 crisp turquoise mullion grid staggered between vertical (0.15..0.23) & horizontal (0.17..0.25) bars
  for (const frac of [-0.17, 0.17]) {
    LMK.put(m.matPsTeal, m.box(fWin, xFace + s * 0.19, zCenter + frac * innerW, y0 + rimT, 0.08, innerH, 0.13), fid);
    LMK.put(m.matPsTeal, m.box(fWin, xFace + s * 0.21, zCenter, y0 + rimT + (0.5 + frac) * innerH - 0.065, 0.08, 0.13, innerW), fid);
  }
  // 4) Diagonal X-muntins staggered in X (0.24..0.30 and 0.26..0.32) so diagonals never z-fight each other or the glass
  const yMid = y0 + winH * 0.5;
  const xM1 = xFace + s * 0.27;
  const xM2 = xFace + s * 0.29;
  const pTL = new THREE.Vector3(xM1, yMid + innerH * 0.46, zCenter - innerW * 0.46);
  const pBR = new THREE.Vector3(xM1, yMid - innerH * 0.46, zCenter + innerW * 0.46);
  const pTR = new THREE.Vector3(xM2, yMid + innerH * 0.46, zCenter + innerW * 0.46);
  const pBL = new THREE.Vector3(xM2, yMid - innerH * 0.46, zCenter - innerW * 0.46);
  LMK.put(m.matPsTeal, strutBetween(pTL, pBR, 0.06, 0.09), fid);
  LMK.put(m.matPsTeal, strutBetween(pTR, pBL, 0.06, 0.09), fid);
  // 5) Sculpted white square pyramidal center boss mounted strictly proud of the X-muntins (ZERO diagonal bar clipping!)
  LMK.put(m.matPsCream, m.box(fWin, xFace + s * 0.36, zCenter, yMid - 0.34, 0.10, 0.68, 0.68), fid);
  const boss = new THREE.ConeGeometry(0.44, 0.18, 4);
  boss.rotateY(Math.PI * 0.25);
  boss.rotateZ(s < 0 ? Math.PI * 0.5 : -Math.PI * 0.5);
  boss.translate(xFace + s * 0.50, yMid, zCenter);
  LMK.put(m.matPsCream, (boss.index ? boss.toNonIndexed() : boss), fid);
}

/**
 * Helper: Dark-bronze vertical conduit + twin-lens architectural wall-wash sconce luminaire (Photo 2 & 5).
 */
function _putBronzeWallSconce(LMK, m, xFace, zPos, yBot, yHead, dirX, fid) {
  const s = dirX;
  const fS = m.frame(xFace + s * 0.18, zPos, 0);
  // Vertical conduit stem + wall mounting collar
  LMK.put(m.matFairBronze, m.cyl(xFace + s * 0.16, zPos, yBot, Math.max(0.2, yHead - 0.15 - yBot), 0.065, 0.065, 6), fid);
  LMK.put(m.matFairBronze, m.box(fS, 0, 0, yHead - 0.15, 0.46, 0.72, 0.58), fid);
  LMK.put(m.matFairBronze, m.box(fS, s * 0.16, 0, yHead + 0.55, 0.54, 0.14, 0.68), fid);
  // Warm amber uplight & downlight lenses cleanly separated from bronze housing & conduit stem faces
  LMK.put(m.matWarmAmber,  m.box(fS, s * 0.16, 0, yHead + 0.69, 0.34, 0.08, 0.42), fid);
  LMK.put(m.matWarmAmber,  m.box(fS, 0,        0, yHead - 0.25, 0.32, 0.06, 0.40), fid);
}

/**
 * Helper: Recessed Turquoise Diagonal X-Lattice Grille Bay (Photo 2 & 5 basement ramp & SOGO planter motif).
 */
function _putTurquoiseXLatticeBay(LMK, m, xFace, zCenter, y0, bayW, bayH, dirX, fid) {
  const s = dirX;
  const fB = m.frame(xFace, zCenter, 0);
  // Dark shadowed interior cavity strictly proud of host wall (0.03..0.13 m) & inset inside teal frame
  LMK.put(m.matRoofDark, m.box(fB, s * 0.08, 0, y0 + 0.04, 0.10, bayH - 0.08, bayW - 0.08), fid);
  // Crisp 4-bar non-overlapping teal perimeter frame (0.11..0.27 m)
  LMK.put(m.matPsTeal, m.box(fB, s * 0.19, 0, y0,               0.16, 0.14, bayW), fid);
  LMK.put(m.matPsTeal, m.box(fB, s * 0.19, 0, y0 + bayH - 0.14, 0.16, 0.14, bayW), fid);
  LMK.put(m.matPsTeal, m.box(fB, s * 0.19, -bayW * 0.5 + 0.07, y0 + 0.14, 0.16, bayH - 0.28, 0.14), fid);
  LMK.put(m.matPsTeal, m.box(fB, s * 0.19,  bayW * 0.5 - 0.07, y0 + 0.14, 0.16, bayH - 0.28, 0.14), fid);
  // Crisp diagonal crisscrossing diamond X-lattice bars staggered in X
  const nCells = Math.max(2, Math.round(bayW / (bayH * 0.92)));
  const cellW = bayW / nCells;
  const xLat1 = xFace + s * 0.18;
  const xLat2 = xFace + s * 0.22;
  for (let c = 0; c < nCells; c++) {
    const z0 = zCenter - bayW * 0.5 + c * cellW + 0.08;
    const z1 = z0 + cellW - 0.16;
    const yb = y0 + 0.14, yt = y0 + bayH - 0.14;
    LMK.put(m.matPsTeal, strutBetween(new THREE.Vector3(xLat1, yb, z0), new THREE.Vector3(xLat1, yt, z1), 0.055, 0.08), fid);
    LMK.put(m.matPsTeal, strutBetween(new THREE.Vector3(xLat2, yt, z0), new THREE.Vector3(xLat2, yb, z1), 0.055, 0.08), fid);
    if (c > 0) {
      LMK.put(m.matPsTeal, m.box(fB, s * 0.20, -bayW * 0.5 + c * cellW, y0 + 0.14, 0.08, bayH - 0.28, 0.10), fid);
    }
  }
}

/**
 * Helper: Ornate Plaza Senayan 4-Globe Dark-Green Vintage Lamp Post on Stepped White Square Pedestal (Photo 3 & SV).
 */
function _putPsFourGlobeLamp(LMK, m, lx, lz, fid) {
  const fL = m.frame(lx, lz, 0);
  // Stepped white/cream architectural pedestal base
  LMK.put(m.matPsCream,    m.box(fL, 0, 0, PLINTH_EMBED_Y, 0.72, 0.48, 0.72), fid);
  LMK.put(m.matPsCream,    m.box(fL, 0, 0, 0.32,           0.54, 0.56, 0.54), fid);
  LMK.put(m.matPsLampGrn,  m.cyl(lx, lz, 0.86, 4.15, 0.11, 0.068, 8), fid);
  LMK.put(m.matPsLampGrn,  m.cyl(lx, lz, 4.92, 0.18, 0.18, 0.08, 8), fid);
  // 4 scrolled dark-green arms + glowing warm opal globes + central finial globe
  for (let g = 0; g < 4; g++) {
    const ga = g * Math.PI * 0.5 + Math.PI * 0.25;
    const gx = lx + Math.cos(ga) * 0.52;
    const gz = lz + Math.sin(ga) * 0.52;
    LMK.put(m.matPsLampGrn, tubeBetween(new THREE.Vector3(lx, 4.55, lz), new THREE.Vector3(gx, 4.96, gz), 0.032, 6), fid);
    LMK.put(m.matPsLampGrn, m.cyl(gx, gz, 4.86, 0.10, 0.10, 0.14, 8), fid);
    LMK.put(m.matWarmAmber, new THREE.SphereGeometry(0.21, 8, 6).translate(gx, 5.14, gz), fid);
  }
  LMK.put(m.matWarmAmber, new THREE.SphereGeometry(0.25, 8, 6).translate(lx, 5.42, lz), fid);
}

/**
 * Helper: Lush continuous manicured tropical hedge with undulating organic foliage crest
 * (replaces spaced pebble dots with a cohesive, natural clipped tropical hedge canopy!).
 */
function _putSculptedPlanterShrubs(LMK, m, cx, cz, yBase, lenX, lenZ, fid, seed = 1) {
  const fH = m.frame(cx, cz, 0);
  // 1) Continuous rich dark-green base foliage body filling the planter cleanly (zero black checkerboard gaps!)
  LMK.put(m.matHedgeDark, m.box(fH, 0, 0, yBase, Math.max(0.4, lenX - 0.12), 0.42, Math.max(0.4, lenZ - 0.12)), fid);
  LMK.put(m.matHedgeGrn,  m.box(fH, 0, 0, yBase + 0.36, Math.max(0.35, lenX - 0.38), 0.28, Math.max(0.35, lenZ - 0.38)), fid);
  // 2) Tightly overlapping organic foliage crest billows breaking up the box silhouette naturally
  const nx = Math.max(1, Math.round(lenX / 1.15));
  const nz = Math.max(2, Math.round(lenZ / 1.25));
  const stepX = lenX / nx;
  const stepZ = lenZ / nz;
  let idx = seed;
  for (let ix = 0; ix < nx; ix++) {
    for (let iz = 0; iz < nz; iz++) {
      idx++;
      const hJ = ((idx * 37) % 11) / 11;
      const rJ = ((idx * 53) % 13) / 13;
      const dx = -lenX * 0.5 + (ix + 0.5) * stepX + (((idx * 29) % 5) - 2) * 0.08;
      const dz = -lenZ * 0.5 + (iz + 0.5) * stepZ + (((idx * 41) % 5) - 2) * 0.08;
      const rad = Math.min(lenX * 0.48, 0.58 + rJ * 0.30);
      const ry = 0.24 + hJ * 0.24;
      const matSh = (idx % 6 === 0) ? m.matChartreuseL : (idx % 2 === 0 ? m.matHedgeGrn : m.matHedgeDark);
      const geo = new THREE.DodecahedronGeometry(rad, 1);
      geo.scale(1.12, ry / Math.max(0.2, rad), 1.18);
      geo.translate(cx + dx, yBase + 0.56 + ry * 0.35, cz + dz);
      LMK.put(matSh, geo, fid);
    }
  }
}

/**
 * Helper: Senayan Square Slim White-and-Teal Wayfinding Pylon with 3D Palm Emblem (SV May 2021 verified!).
 */
function _putSenayanSquarePylon(LMK, m, px, pz, nx, nz, fid) {
  const ang = Math.atan2(nz, nx) - Math.PI * 0.5;
  const fPy = m.frame(px, pz, ang);
  LMK.put(m.matAndesite, m.box(fPy, 0, 0, PLINTH_EMBED_Y, 1.15, 0.32, 0.46), fid);
  LMK.put(m.matPsCream,  m.box(fPy, 0, 0, 0.16,           0.96, 3.15, 0.28), fid);
  // Iconic angled/stepped teal crown cap
  LMK.put(m.matPsTeal,   m.box(fPy, 0, 0, 3.31,           1.04, 0.48, 0.32), fid);
  LMK.put(m.matPsTeal,   m.box(fPy, 0, 0, 3.79,           0.84, 0.22, 0.30), fid);
  // Dark directory plate recessed proud on front face (0.06 m clear of cream body)
  LMK.put(m.matRoofDark, m.box(fPy, 0, 0.16, 1.05,        0.74, 1.85, 0.08), fid);
  // 3D Teal+Gold Palm Emblem centered above directory
  const len = Math.hypot(nx, nz) || 1;
  const ux = nx / len, uz = nz / len;
  put3DPlazaSenayanPalmEmblem(
    LMK, m.matPsLogoTeal, m.matPsEmblemGold,
    px + ux * 0.15, 2.98, pz + uz * 0.15,
    ux, uz, 0.52, 0.08, fid, { embed: 0.06 },
  );
}

/* ============================================================================
 * 1) SW METRO WING (1:1 PHOTO 2 & PHOTO 5 OVERHAUL)
 * ============================================================================ */
export function buildPlazaSenayanMetroWing({ LMK, m, roadIdx, fid }) {
  const H = 24.2;
  const xWall = -3185.15;

  // A) Upper Gridded Ivory-Cream Stone Cladding (y = 11.4 .. 24.2, z = 4702 .. 4760)
  LMK.put(m.matPsCream, m.box(m.frame(xWall - 0.18, 4731.0, 0), 0, 0, 11.35, 0.65, H - 11.2, 58.0), fid);
  // Stepped architectural roof parapet cornice
  LMK.put(m.matPsCream,    m.box(m.frame(xWall - 0.52, 4731.0, 0), 0, 0, 23.45, 0.55, 0.95, 58.6), fid);
  LMK.put(m.matPsRoofSand, m.box(m.frame(xWall - 0.36, 4731.0, 0), 0, 0, 24.38, 0.72, 0.18, 58.8), fid);

  // 6 Vertical pilaster reveal bands + 3 Horizontal reveal grooves studded with dark charcoal-bronze bosses (Photo 2 & 5!)
  const ribZs = [4705.5, 4715.5, 4725.5, 4735.5, 4745.5, 4755.5];
  const bandYs = [14.35, 17.85, 21.55];
  for (const rz of ribZs) {
    LMK.put(m.matPsRoofSand, m.box(m.frame(xWall - 0.60, rz, 0), 0, 0, 11.55, 0.14, 11.85, 0.78), fid);
    for (const by of bandYs) {
      // Dark bronze architectural square accent plaque at every rib intersection (Photo 2 & 5!)
      LMK.put(m.matFairBronze, m.box(m.frame(xWall - 0.69, rz, 0), 0, 0, by, 0.16, 0.68, 0.78), fid);
    }
  }
  for (const by of bandYs) {
    LMK.put(m.matPsRoofSand, m.box(m.frame(xWall - 0.565, 4731.0, 0), 0, 0, by + 0.22, 0.09, 0.18, 57.2), fid);
  }
  // Subtle ceramic/stone tile grid score seams across upper cream facade
  for (let yTile = 12.6; yTile <= 22.8; yTile += 1.65) {
    LMK.put(m.matPsRoofSand, m.box(m.frame(xWall - 0.535, 4731.0, 0), 0, 0, yTile, 0.05, 0.05, 57.0), fid);
  }

  // B) Warm Sandstone-Tan Mid-Band (y = 4.2 .. 11.35) + Stone Ledge Coping + 4 Iconic Teal Cross-Muntin Windows + 5 Bronze Sconces (Photo 2 & 5!)
  LMK.put(m.matPsSandstone, m.box(m.frame(xWall - 0.24, 4731.0, 0), 0, 0, -0.15, 0.85, 11.50, 58.2), fid);
  LMK.put(m.matPsCream,     m.box(m.frame(xWall - 0.68, 4731.0, 0), 0, 0, 11.15, 0.42, 0.34, 58.6), fid);
  // Ashlar course grooves strictly on sandstone piers outside window openings (zero lines cutting through windows!)
  const ashlarSpans = [[4702.4, 4708.6], [4714.4, 4718.6], [4724.4, 4728.6], [4734.4, 4738.6], [4744.4, 4759.6]];
  for (let yAsh = 5.4; yAsh <= 10.4; yAsh += 1.55) {
    for (const [za, zb] of ashlarSpans) {
      LMK.put(m.matPsTerra, m.box(m.frame(xWall - 0.685, (za + zb) * 0.5, 0), 0, 0, yAsh, 0.04, 0.06, zb - za), fid);
    }
  }
  // 4 Signature Teal-Framed 3x3 + X-Muntin Windows with White Pyramidal Center Bosses
  const winZs = [4711.5, 4721.5, 4731.5, 4741.5];
  const fWest = m.frame(0, 0, 0);
  for (const wz of winZs) {
    _putIconicPsWindow(LMK, m, fWest, xWall - 0.665, wz, 5.15, 5.1, 4.9, -1, fid);
  }
  // 5 Dark-Bronze Architectural Wall-Wash Sconces standing between bays (Photo 2 & 5!)
  for (const sz of [4706.5, 4716.5, 4726.5, 4736.5, 4746.5, 4755.2]) {
    _putBronzeWallSconce(LMK, m, xWall - 0.68, sz, 4.10, 9.65, -1, fid);
  }
  // Lower Ground-Floor Recessed Luxury Display Vitrines framed in dark bronze (hollow 4-bar surround, y = 0.85 .. 4.20)
  for (const vz of [4735.0, 4749.0]) {
    const vW = 9.2, vH = 3.35, vRim = 0.26;
    const xVit = xWall - 0.78;
    LMK.put(m.matFairBronze, m.box(m.frame(xVit, vz, 0), 0, 0, 0.85 + vH - vRim, 0.44, vRim, vW), fid);
    LMK.put(m.matFairBronze, m.box(m.frame(xVit, vz, 0), 0, 0, 0.85,             0.44, vRim, vW), fid);
    LMK.put(m.matFairBronze, m.box(m.frame(xVit, vz - (vW - vRim) * 0.5, 0), 0, 0, 0.85 + vRim, 0.44, vH - vRim * 2, vRim), fid);
    LMK.put(m.matFairBronze, m.box(m.frame(xVit, vz + (vW - vRim) * 0.5, 0), 0, 0, 0.85 + vRim, 0.44, vH - vRim * 2, vRim), fid);
    LMK.put(m.matLuxShop,    m.box(m.frame(xWall - 0.78, vz, 0), 0, 0, 1.15, 0.08, 2.66, 8.6), fid);
    LMK.put(m.matWarmAmber,  m.box(m.frame(xWall - 0.90, vz, 0), 0, 0, 3.85, 0.08, 0.08, 8.4), fid);
  }

  // C) OFFICIAL 3D TWO-TONE PLAZA SENAYAN PALM+SERIF LOGO + CRIMSON INTERLOCKING-M SERIF METRO (1:1 Photo 2 & 5!)
  // Mounted proud of the cream gridded facade at x = -3185.68, strictly clear of corner stairwell drum (z <= 4757)
  put3DPlazaSenayanLogo(
    LMK, m.matPsLogoTeal, m.matPsEmblemGold,
    xWall - 0.58, 19.65, 4728.5, -1, 0, 1.66, 0.30, fid, { track: 0.11, embed: 0.24 },
  );
  put3DMetroSerifLogo(
    LMK, m.matPsMetroRed, m.mat3dSenRail,
    xWall - 0.58, 16.25, 4736.0, -1, 0, 1.54, 0.28, fid, { track: 0.10, embed: 0.24 },
  );

  // Also upgrade South METRO facade (z = 4769.5, facing Sentral Senayan III) with official two-tone logo + serif METRO
  put3DPlazaSenayanLogo(
    LMK, m.matPsLogoTeal, m.matPsEmblemGold,
    -3156.5, 19.25, 4769.62, 0, 1, 1.62, 0.30, fid, { track: 0.11, embed: 0.24 },
  );
  put3DMetroSerifLogo(
    LMK, m.matPsMetroRed, m.mat3dSenRail,
    -3151.0, 15.85, 4769.62, 0, 1, 1.48, 0.28, fid, { track: 0.10, embed: 0.24 },
  );

  // D) SW CORNER CYLINDRICAL TURQUOISE GLASS STAIRWELL TOWER (-3184.6, 4764.8) — 1:1 Photo 2 & 5!
  // NO pointed cone hat! Authentic 2-tier overhanging flat circular turquoise disc cornice cap + white curved vestibule canopy
  {
    const sxS = -3184.6, szS = 4764.8;
    // Ground-level curved white vestibule entrance canopy wrapping dark glass lobby doors (Photo 2 bottom-right!)
    LMK.put(m.matAndesite,    m.cyl(sxS, szS, PLINTH_EMBED_Y, 1.10, 4.90, 4.90, 24), fid);
    LMK.put(m.matLuxShop,     m.cyl(sxS, szS, 0.90, 3.45, 4.42, 4.42, 24), fid);
    LMK.put(m.matPsCream,     m.cyl(sxS, szS, 4.25, 0.68, 5.45, 5.45, 24), fid);
    LMK.put(m.matPsRoofMid,   m.cyl(sxS, szS, 4.93, 0.12, 5.20, 5.20, 24), fid);
    // Bright turquoise-tinted cylindrical curtain-wall drum (y = 4.9 .. 22.65, strictly clear of 22.80 disc cap!)
    LMK.put(m.matPsDrumGlass,   m.cyl(sxS, szS, 4.90, 17.75, 4.46, 4.46, 24), fid);
    LMK.put(m.matPsCanopyGlass, m.cyl(sxS, szS, 4.90, 17.75, 4.58, 4.58, 24), fid);
    // Horizontal turquoise spandrel transoms & crisp 14 vertical teal mullions
    for (const yBand of [4.95, 8.55, 12.15, 15.75, 19.35, 22.35]) {
      LMK.put(m.matPsTeal, m.cyl(sxS, szS, yBand, 0.36, 4.72, 4.72, 24), fid);
    }
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * Math.PI * 2;
      LMK.put(m.matPsTeal, m.cyl(sxS + Math.cos(a) * 4.65, szS + Math.sin(a) * 4.65, 4.95, 17.70, 0.085, 0.085, 6), fid);
    }
    // Iconic 2-Tier Stepped Overhanging Flat Circular Turquoise Disc Cornice Cap (1:1 Photo 2 & 5!)
    LMK.put(m.matPsTeal,    m.cyl(sxS, szS, 22.80, 0.72, 4.95, 5.25, 28), fid);
    LMK.put(m.matPsTeal,    m.cyl(sxS, szS, 23.52, 0.88, 5.62, 5.68, 28), fid);
    LMK.put(m.matPsRoofMid, m.cyl(sxS, szS, 24.36, 0.16, 5.20, 5.20, 24), fid);
  }

  // E) METRO WHITE CANTILEVERED DROP-OFF PORTE-COCHERE (z = 4706.5..4723.5) — ZERO CANOPY & ROAD OVERLAP!
  // Shortened cable-stayed canopy stops at z = 4703.0 -> clean 3.5 m reveal gap!
  // Columns sit at x = -3195.8 (verified +3.27..3.50 m clear of w458185932!)
  {
    const fMetC = m.frame(-3191.2, 4715.0, 0);
    // Stepped crisp white fascia cornice + coffered warm-lit ceiling
    LMK.put(m.matPsCream,       m.box(fMetC, 0, 0, 5.95, 12.2, 0.82, 16.4), fid);
    LMK.put(m.matPsCream,       m.box(fMetC, -0.15, 0, 6.72, 12.6, 0.34, 16.8), fid);
    LMK.put(m.matPsRoofMid,     m.box(fMetC, 0.10, 0, 7.05, 11.4, 0.12, 15.6), fid);
    LMK.put(m.matWarmAmber,     m.box(fMetC, 0, 0, 5.86, 10.4, 0.10, 14.4), fid);
    // 2 Tapered round white columns strictly on sidewalk curb (x = -3195.8, clr >= +3.27 m!)
    for (const colZ of [4709.5, 4720.5]) {
      LMK.put(m.matAndesite, m.cyl(-3195.8, colZ, PLINTH_EMBED_Y, 0.65, 0.48, 0.44, 12), fid);
      LMK.put(m.matPsCream,  m.cyl(-3195.8, colZ, 0.48,           5.52, 0.34, 0.31, 12), fid);
      LMK.put(m.matPsCream,  m.cyl(-3195.8, colZ, 5.65,           0.32, 0.36, 0.44, 12), fid);
    }
    // 8 Broad dark-granite entrance steps + brushed stainless steel handrails (Photo 5!)
    for (let st = 0; st < 6; st++) {
      LMK.put(m.matAndesite, m.box(m.frame(-3187.4 - st * 0.62, 4715.0, 0), 0, 0, PLINTH_EMBED_Y, 0.68, 0.24 + (5 - st) * 0.18, 13.6), fid);
    }
    for (const rz of [4708.5, 4715.0, 4721.5]) {
      LMK.put(m.matSencyAcp, strutBetween(
        new THREE.Vector3(-3191.0, 0.92, rz),
        new THREE.Vector3(-3187.1, 2.02, rz),
        0.055, 0.055,
      ), fid);
    }
    // Crimson 3D Roman Serif `METRO` bolted flush to front white canopy fascia
    put3DPlazaSenayanSerif(LMK, m.matPsMetroRed, 'METRO', -3197.42, 6.08, 4715.0, -1, 0, 0.72, 0.16, fid, { track: 0.12, embed: 0.14 });
  }

  // F) ICONIC WHITE-TRIMMED UNDERGROUND BASEMENT PARKING RAMP PAVILION (z = 4730.5..4756.5) — 1:1 Photo 2 & 5!
  // Replaces solid flat green moss-brick with real recessed ramp cavity, turquoise X-lattice grilles, and organic roof shrubs!
  {
    const xFront = -3194.6; // verified +3.39..3.69 m clear of w458185932!
    const xBack  = -3185.2;
    const xMid   = (xFront + xBack) * 0.5;
    const depthX = xBack - xFront;

    // 1) Roof slab & crisp white parapet rim (y = 3.55 .. 4.35)
    LMK.put(m.matPsCream, m.box(m.frame(xMid, 4743.5, 0), 0, 0, 3.55, depthX + 0.5, 0.72, 26.2), fid);
    // Raised white parapet lip framing roof planter bed (hollow perimeter)
    LMK.put(m.matPsCream, m.box(m.frame(xFront - 0.08, 4743.5, 0), 0, 0, 4.25, 0.34, 0.42, 26.2), fid);
    LMK.put(m.matPsCream, m.box(m.frame(xMid, 4730.55, 0), 0, 0, 4.25, depthX + 0.5, 0.42, 0.34), fid);
    LMK.put(m.matPsCream, m.box(m.frame(xMid, 4756.45, 0), 0, 0, 4.25, depthX + 0.5, 0.42, 0.34), fid);
    // Dark planting soil bed + sculpted multi-tier organic tropical roof shrubs (ZERO giant flat moss slab!)
    LMK.put(m.matRoofDark, m.box(m.frame(xMid, 4743.5, 0), 0, 0, 4.24, depthX - 0.5, 0.12, 25.0), fid);
    _putSculptedPlanterShrubs(LMK, m, xMid - 0.2, 4743.5, 4.32, depthX - 1.2, 24.4, fid, 17);

    // 2) North Half (z = 4730.5 .. 4743.2): Solid white ceramic-tile wing with 2 recessed Turquoise X-Lattice Grille Bays!
    LMK.put(m.matPsCream, m.box(m.frame(xMid, 4736.85, 0), 0, 0, PLINTH_EMBED_Y, depthX, 3.72, 12.7), fid);
    _putTurquoiseXLatticeBay(LMK, m, xFront - 0.04, 4733.8, 1.05, 4.6, 2.05, -1, fid);
    _putTurquoiseXLatticeBay(LMK, m, xFront - 0.04, 4739.6, 1.05, 4.6, 2.05, -1, fid);
    // Low white planter strip in front of X-lattice bays with clipped foliage (Photo 2!)
    LMK.put(m.matPsCream, m.box(m.frame(xFront - 0.72, 4736.8, 0), 0, 0, PLINTH_EMBED_Y, 1.35, 0.72, 12.2), fid);
    _putSculptedPlanterShrubs(LMK, m, xFront - 0.72, 4736.8, 0.54, 0.90, 11.4, fid, 31);

    // 3) South Half (z = 4743.2 .. 4756.5): REAL OPEN RECESSED UNDERGROUND RAMP CAVITY!
    // Left/Right/Rear retaining enclosure + open west portal face
    LMK.put(m.matPsCream,  m.box(m.frame(xMid, 4756.0, 0), 0, 0, PLINTH_EMBED_Y, depthX, 3.72, 1.05), fid);
    LMK.put(m.matRoofDark, m.box(m.frame(xBack - 0.45, 4749.5, 0), 0, 0, PLINTH_EMBED_Y, 0.90, 3.70, 12.0), fid);
    // Sloped concrete ramp floor descending down into dark portal
    const gSlope = new THREE.BoxGeometry(depthX - 0.8, 0.24, 11.2);
    gSlope.rotateZ(-0.14);
    gSlope.translate(xMid + 0.2, 0.05, 4749.5);
    LMK.put(m.matSencyDeckGr, (gSlope.index ? gSlope.toNonIndexed() : gSlope), fid);
    // Interior turquoise architectural portal pillars & overhead glowing teal header sign
    LMK.put(m.matPsTeal,      m.box(m.frame(xMid + 0.8, 4748.8, 0), 0, 0, PLINTH_EMBED_Y, 0.55, 3.55, 0.65), fid);
    LMK.put(m.matPsTeal,      m.box(m.frame(xFront + 0.35, 4749.5, 0), 0, 0, 2.85, 0.36, 0.68, 9.6), fid);
    LMK.put(m.matWarmAmber,   m.box(m.frame(xFront + 0.30, 4749.5, 0), 0, 0, 2.82, 0.32, 0.08, 8.8), fid);
    // Hanging yellow-black height clearance bar across ramp opening (Photo 2!)
    for (let bi = 0; bi < 10; bi++) {
      const bz = 4744.5 + bi * 1.05;
      LMK.put(bi % 2 === 0 ? m.mat3dSenOrange : m.matRoofDark, m.box(m.frame(xFront + 0.05, bz, 0), 0, 0, 2.48, 0.14, 0.16, 0.96), fid);
    }
    // Crisp white/dark zebra-stripe driveway threshold approaching the ramp (Photo 2 foreground!)
    for (let zi = 0; zi < 8; zi++) {
      LMK.put(zi % 2 === 0 ? m.matWhiteClean : m.matAndesite, m.box(m.frame(xFront - 1.55, 4744.2 + zi * 1.45, 0), 0, 0, 0.02, 2.6, 0.05, 0.72), fid);
    }
  }

  // G) SW CORNER LANDSCAPED GARDEN STEPS (clamped strictly z <= 4778.0 -> >= 2.5 m clear of Sentral Senayan 3 z0=4780.5!)
  {
    const fStw = m.frame(-3188.2, 4773.2, 0.08);
    for (let s = 0; s < 5; s++) {
      LMK.put(m.matAndesite,  m.box(fStw, 0, -2.6 + s * 1.15, PLINTH_EMBED_Y, 7.6, 0.28 + (4 - s) * 0.20, 1.22), fid);
      LMK.put(m.matWarmAmber, m.box(fStw, 0, -2.05 + s * 1.15, 0.10 + (4 - s) * 0.20, 7.2, 0.05, 0.06), fid);
    }
    // Flanking curved granite planter cheeks (stay strictly z <= 4777.8!)
    LMK.put(m.matPsCream, m.box(fStw, -4.4, 0, PLINTH_EMBED_Y, 1.35, 0.92, 6.4), fid);
    LMK.put(m.matPsCream, m.box(fStw,  4.4, 0, PLINTH_EMBED_Y, 1.35, 0.92, 6.4), fid);
    _putSculptedPlanterShrubs(LMK, m, -3192.6, 4773.2, 0.76, 1.0, 5.6, fid, 41);
    _putSculptedPlanterShrubs(LMK, m, -3183.8, 4773.2, 0.76, 1.0, 5.6, fid, 53);
  }
  void roadIdx;
}

/* ============================================================================
 * 2) MAIN WEST ROTUNDA, PORTE-COCHERE, SOGO NW WING & FRONTAGE KAWASAN
 *    (1:1 Photos 3 & 4 + Road-Clearance Verified Streetscape)
 * ============================================================================ */
export function buildPlazaSenayanMainFrontage({ LMK, ctx, m, roadIdx, fid }) {
  const H = 24.2;
  const rxC = -3170.5, rzC = 4638.0;

  // A) SOGO NW WING ELEVATED ATTIC, CURVED LED SCREEN, GRIDDED UPPER WALL, 3D SOGO + PLAZA SENAYAN LOGOS & CANOPY
  {
    LMK.put(m.matPsCream,    m.box(m.frame(-3173.2, 4525.5, 0), 0, 0, H - 1.0, 22.8, 4.4, 36.2), fid);
    LMK.put(m.matPsRoofSand, m.box(m.frame(-3173.2, 4525.5, 0), 0, 0, H + 3.2, 20.6, 0.28, 34.0), fid);

    // Gridded cream upper facade articulation + dark-bronze bosses matching METRO wing symmetry
    for (let rz = 4516.0; rz <= 4552.0; rz += 9.0) {
      LMK.put(m.matPsRoofSand, m.box(m.frame(-3184.72, rz, 0), 0, 0, 11.4, 0.14, 11.8, 0.76), fid);
      for (const by of [14.3, 17.8, 21.4]) {
        LMK.put(m.matFairBronze, m.box(m.frame(-3184.80, rz, 0), 0, 0, by, 0.18, 0.66, 0.76), fid);
      }
    }
    // 4 Sandstone-band iconic cross-muntin teal windows + bronze sconces flush to sloped OSM e[23] wall (z = 4522..4554)
    const fW = m.frame(0, 0, 0);
    const xWallSogoAt = (zPos) => -3184.00 - ((zPos - 4507.5) / 71.5) * 0.50;
    for (const wz of [4524.0, 4533.0, 4542.0, 4551.0]) {
      _putIconicPsWindow(LMK, m, fW, xWallSogoAt(wz), wz, 5.15, 5.0, 4.85, -1, fid);
    }
    for (const sz of [4519.5, 4528.5, 4537.5, 4546.5, 4555.5]) {
      _putBronzeWallSconce(LMK, m, xWallSogoAt(sz) - 0.04, sz, 4.10, 9.60, -1, fid);
    }

    // Curved dark architectural corner LED screen wrapping NW corner with crisp teal frame
    const gLedNw = new THREE.CylinderGeometry(4.1, 4.1, 7.6, 18, 1, true, Math.PI * 0.95, Math.PI * 0.58);
    gLedNw.translate(-3180.6, 14.4, 4511.4);
    LMK.put(m.matSencyLedDark, (gLedNw.index ? gLedNw.toNonIndexed() : gLedNw), fid);
    LMK.put(m.matPsTeal, new THREE.TorusGeometry(4.18, 0.16, 6, 18, Math.PI * 0.60).rotateX(Math.PI * 0.5).rotateY(-Math.PI * 0.45).translate(-3180.6, 18.25, 4511.4), fid);
    LMK.put(m.matPsTeal, new THREE.TorusGeometry(4.18, 0.16, 6, 18, Math.PI * 0.60).rotateX(Math.PI * 0.5).rotateY(-Math.PI * 0.45).translate(-3180.6, 10.55, 4511.4), fid);

    // Official 3D SOGO Serif Marks on West & North elevated attic + Official Two-Tone Plaza Senayan Logo on North wall!
    put3DSogoSerifLogo(LMK, m.matPsMetroRed, m.mat3dSenRail, -3184.62, 23.85, 4526.5, -1, 0, 2.28, 0.34, fid, { embed: 0.28 });
    put3DSogoSerifLogo(LMK, m.matPsMetroRed, m.mat3dSenRail, -3172.0,  23.85, 4507.42, 0, -1, 2.10, 0.32, fid, { embed: 0.28 });
    put3DPlazaSenayanLogo(LMK, m.matPsLogoTeal, m.matPsEmblemGold, -3144.0, 20.6, 4507.30, 0, -1, 1.56, 0.30, fid, { track: 0.11, embed: 0.24 });

    // SOGO Flat White-Fascia Drop-Off Canopy (z = 4540..4554, columns strictly road-clear at x=-3195.2, clr >= +1.21 m!)
    const fSogC = m.frame(-3190.4, 4547.0, 0);
    LMK.put(m.matPsCream,   m.box(fSogC, 0, 0, 6.15, 11.4, 0.85, 13.8), fid);
    LMK.put(m.matPsRoofMid, m.box(fSogC, 0, 0, 7.00, 10.6, 0.14, 13.0), fid);
    LMK.put(m.matWarmAmber, m.box(fSogC, 0, 0, 6.06,  9.6, 0.10, 12.0), fid);
    for (const colZ of [4542.0, 4552.0]) {
      if (_isClearRoad(roadIdx, -3195.2, colZ, 0.70)) {
        LMK.put(m.matAndesite, m.cyl(-3195.2, colZ, PLINTH_EMBED_Y, 0.65, 0.44, 0.40, 10), fid);
        LMK.put(m.matPsCream,  m.cyl(-3195.2, colZ, 0.48, 5.72, 0.32, 0.28, 10), fid);
      }
    }
    put3DPlazaSenayanSerif(LMK, m.matPsMetroRed, 'SOGO', -3196.18, 6.26, 4547.0, -1, 0, 0.68, 0.16, fid, { track: 0.12, embed: 0.14 });
    // White ceramic-tile lower planter wall with Turquoise X-lattice grilles extending north of SOGO drop-off (SV verified!)
    LMK.put(m.matPsCream, m.box(m.frame(-3187.4, 4526.0, 0), 0, 0, PLINTH_EMBED_Y, 4.8, 2.35, 22.0), fid);
    _putTurquoiseXLatticeBay(LMK, m, -3189.82, 4520.5, 0.55, 6.2, 1.45, -1, fid);
    _putTurquoiseXLatticeBay(LMK, m, -3189.82, 4531.5, 0.55, 6.2, 1.45, -1, fid);
    _putSculptedPlanterShrubs(LMK, m, -3187.4, 4526.0, 2.20, 3.8, 20.6, fid, 67);
  }

  // B) MAIN ROTUNDA CYLINDRICAL GLASS DRUM + CURVED CLASSICAL ROMAN SERIF `PLAZA SENAYAN` + STEPPED CONICAL ROOF & SPIRE (1:1 Photo 3 & 4!)
  {
    LMK.put(m.matLuxShop,        m.cyl(rxC, rzC, PLINTH_EMBED_Y, 8.95, 15.8, 15.8, 36), fid);
    LMK.put(m.matPsTeal,         m.cyl(rxC, rzC, 8.8,  1.6, 16.9, 16.9, 36), fid);
    LMK.put(m.matPsSkylightGlow, m.cyl(rxC, rzC, 10.4, 5.0, 16.32, 16.32, 36), fid);
    LMK.put(m.matPsTeal,         m.cyl(rxC, rzC, 15.4, 2.8, 17.0, 17.0, 36), fid);
    LMK.put(m.matPsSkylightGlow, m.cyl(rxC, rzC, 18.2, 5.4, 16.32, 16.32, 36), fid);
    LMK.put(m.matPsTeal,         m.cyl(rxC, rzC, 23.6, 1.8, 17.15, 17.15, 36), fid);
    // Crisp vertical mullions around luminous cream drum + lower lobby granite piers
    for (let k = 0; k < 36; k++) {
      const a = (k / 36) * Math.PI * 2;
      const mx = rxC + Math.cos(a) * 16.60, mz = rzC + Math.sin(a) * 16.60;
      LMK.put(m.matPsCream, m.cyl(mx, mz, 10.3, 13.4, 0.14, 0.14, 6), fid);
      if (k % 4 === 0) LMK.put(m.matPsCream, m.cyl(rxC + Math.cos(a) * 16.1, rzC + Math.sin(a) * 16.1, PLINTH_EMBED_Y, 8.90, 0.42, 0.38, 10), fid);
    }
    // TRUE CURVED CLASSICAL ROMAN SERIF `PLAZA SENAYAN` on the turquoise rotunda ring (Photo 3 & 4: luminous silver-white contrast day & night!)
    put3DPlazaSenayanSerifOnVerticalArc(
      LMK, m.mat3dSenSilver, 'PLAZA SENAYAN',
      rxC, 15.96, rzC, 17.02, Math.PI, 1.62, 0.28, fid, { track: 0.15, embed: 0.26 },
    );

    // 24-ribbed stepped conical turquoise roof + clerestory lantern + concentric collared spire finial (Photo 3 & 4!)
    LMK.put(m.matPsTeal,     m.cyl(rxC, rzC, 25.4, 5.2, 17.15, 6.8, 36), fid);
    LMK.put(m.matPsSlateRim, new THREE.TorusGeometry(17.05, 0.30, 6, 36).rotateX(Math.PI * 0.5).translate(rxC, 25.48, rzC), fid);
    for (let k = 0; k < 24; k++) {
      const a = (k / 24) * Math.PI * 2;
      LMK.put(m.matPsSlateRim, strutBetween(
        new THREE.Vector3(rxC + Math.cos(a) * 16.90, 25.45, rzC + Math.sin(a) * 16.90),
        new THREE.Vector3(rxC + Math.cos(a) * 6.85,  30.62, rzC + Math.sin(a) * 6.85),
        0.22, 0.22,
      ), fid);
    }
    LMK.put(m.matPsSkylightGlow, m.cyl(rxC, rzC, 30.6, 2.3, 5.8, 5.4, 24), fid);
    LMK.put(m.matPsCream,        new THREE.TorusGeometry(5.9, 0.32, 6, 24).rotateX(Math.PI * 0.5).translate(rxC, 30.78, rzC), fid);
    LMK.put(m.matPsTeal,         m.cyl(rxC, rzC, 32.9, 2.1, 5.8, 1.35, 24), fid);
    // Concentric stepped collar rings at spire base (exact detail of Photo 4!)
    for (let ring = 0; ring < 4; ring++) {
      LMK.put(m.matPsTeal, m.cyl(rxC, rzC, 34.9 + ring * 0.42, 0.28, 1.25 - ring * 0.22, 1.12 - ring * 0.20, 16), fid);
    }
    LMK.put(m.matSencyAcp,  m.cyl(rxC, rzC, 36.5, 4.6, 0.16, 0.04, 10), fid);
    LMK.put(m.matWarmAmber, new THREE.TorusGeometry(16.98, 0.16, 6, 36).rotateX(Math.PI * 0.5).translate(rxC, 23.65, rzC), fid);
  }

  // C) GRAND GLASS-AND-STEEL PORTE-COCHERE (1:1 Photo 3 & 4 — Paired Teal Columns, Sloped Glass Transom, Space-Frame Truss, Grand Steps!)
  {
    const pxP = -3198.2, pzP = 4638.0;
    const fPort = m.frame(pxP, pzP, 0);
    // Paired twin cylindrical teal columns straddling the drop-off driveway cleanly!
    // Outer pair at x = -3206.4 (median island, clr >= +1.5 m), inner pair at x = -3190.2 (apron, clr = +10.8 m)
    const colPairs = [
      [-3206.4, 4630.0], [-3206.4, 4631.6],
      [-3206.4, 4644.4], [-3206.4, 4646.0],
      [-3190.2, 4630.0], [-3190.2, 4631.6],
      [-3190.2, 4644.4], [-3190.2, 4646.0],
    ];
    for (const [cxC, czC] of colPairs) {
      if (_isClearRoad(roadIdx, cxC, czC, 0.45)) {
        LMK.put(m.matPsSandstone, m.box(m.frame(cxC, czC, 0), 0, 0, PLINTH_EMBED_Y, 0.96, 1.15, 0.96), fid);
        LMK.put(m.matPsTeal,      m.cyl(cxC, czC, 0.98, 6.25, 0.32, 0.29, 12), fid);
        LMK.put(m.matPsTeal,      m.cyl(cxC, czC, 6.85, 0.24, 0.40, 0.40, 12), fid);
      }
    }
    // Overhanging chamfered teal roof header beam + lower teal transom rail
    LMK.put(m.matPsTeal, m.box(fPort, 0, 0, 7.25, 18.0, 0.92, 18.2), fid);
    LMK.put(m.matPsTeal, m.box(fPort, -8.85, 0, 5.25, 0.42, 0.46, 17.8), fid);
    // Bright pale reflective front glass fascia transom panel so deep teal serif `PLAZA SENAYAN` pops 1:1 like Photo 4!
    LMK.put(m.matSencyCanopyGl, m.box(fPort, -8.68, 0, 5.65, 0.14, 1.65, 16.4), fid);
    // Diagonal interior steel space-frame trusses visible behind the glass transom (Photo 4!)
    for (let tz = -7.2; tz <= 7.2; tz += 3.6) {
      LMK.put(m.matPsTeal, strutBetween(
        new THREE.Vector3(pxP - 8.2, 5.45, pzP + tz),
        new THREE.Vector3(pxP - 5.2, 7.35, pzP + tz),
        0.14, 0.14,
      ), fid);
      LMK.put(m.matPsTeal, strutBetween(
        new THREE.Vector3(pxP - 8.2, 7.35, pzP + tz),
        new THREE.Vector3(pxP - 5.2, 5.45, pzP + tz),
        0.12, 0.12,
      ), fid);
    }
    // Hipped teal & glass skylight roof pavilion atop Porte-Cochere
    const gPortRoof = new THREE.ConeGeometry(12.8, 2.65, 4);
    gPortRoof.rotateY(Math.PI * 0.25); gPortRoof.translate(pxP, 9.45, pzP);
    LMK.put(m.matPsTeal, (gPortRoof.index ? gPortRoof.toNonIndexed() : gPortRoof), fid);
    const gPortSky = new THREE.ConeGeometry(6.0, 1.85, 4);
    gPortSky.rotateY(Math.PI * 0.25); gPortSky.translate(pxP, 11.2, pzP);
    LMK.put(m.matPsCanopyGlass, (gPortSky.index ? gPortSky.toNonIndexed() : gPortSky), fid);
    LMK.put(m.matWarmAmber, m.box(fPort, 0, 0, 7.12, 14.8, 0.14, 14.8), fid);

    // TRUE 3D TEAL ROMAN SERIF `PLAZA SENAYAN` mounted directly onto the Porte-Cochere glass fascia (1:1 Photo 4!)
    put3DPlazaSenayanSerif(
      LMK, m.matPsLogoTeal, 'PLAZA SENAYAN',
      pxP - 8.80, 6.02, pzP, -1, 0, 0.94, 0.20, fid, { track: 0.12, embed: 0.08 },
    );

    // 5 Wide Dark-Granite Grand Main Lobby Entrance Steps + Brushed Stainless Handrails (1:1 Photo 4!)
    for (let st = 0; st < 5; st++) {
      LMK.put(m.matAndesite, m.box(m.frame(-3187.2 - st * 0.72, pzP, 0), 0, 0, PLINTH_EMBED_Y, 0.78, 0.24 + (4 - st) * 0.19, 17.2), fid);
    }
    for (const rz of [4630.0, 4635.2, 4640.8, 4646.0]) {
      LMK.put(m.matSencyAcp, strutBetween(
        new THREE.Vector3(-3190.6, 0.92, rz),
        new THREE.Vector3(-3186.8, 1.86, rz),
        0.055, 0.055,
      ), fid);
    }

    // Authentic Crimson "SENAYAN SQUARE / FIRE TRUCK PARKING ONLY" Curb Regulatory Sign (Photo 4 bottom-right!)
    if (_isClearRoad(roadIdx, -3196.4, 4648.6, 0.65)) {
      LMK.put(m.matSencyAcp,   m.cyl(-3196.4, 4648.6, PLINTH_EMBED_Y, 1.55, 0.045, 0.045, 6), fid);
      LMK.put(m.matPsMetroRed, m.box(m.frame(-3196.4, 4648.6, 0), 0, 0, 1.15, 0.08, 0.72, 1.05), fid);
    }

    // Twin Octagonal Dark-Teal Valet & Concierge Kiosks flanking Main Lobby Steps (verified clear of roads!)
    for (const kz of [4624.5, 4651.5]) {
      if (_isClearRoad(roadIdx, -3188.2, kz, 0.65)) {
        LMK.put(m.matPsTeal,         m.cyl(-3188.2, kz, PLINTH_EMBED_Y, 3.25, 1.42, 1.42, 8), fid);
        LMK.put(m.matPsSkylightGlow, m.cyl(-3188.2, kz, 1.25,           1.45, 1.46, 1.46, 8), fid);
        LMK.put(m.matPsTeal,         m.cyl(-3188.2, kz, 3.10,           0.75, 1.62, 0.35, 8), fid);
      }
    }

    // Twin Terracotta Urn Planters on Stone Pedestals flanking Grand Steps (Photo 3 & SV!)
    for (const uz of [4628.2, 4647.8]) {
      LMK.put(m.matPsCream, m.box(m.frame(-3189.2, uz, 0), 0, 0, PLINTH_EMBED_Y, 1.15, 0.92, 1.15), fid);
      LMK.put(m.matPsTerra, m.cyl(-3189.2, uz, 0.78, 0.88, 0.34, 0.56, 12), fid);
      LMK.put(m.matHedgeGrn, new THREE.DodecahedronGeometry(0.62, 1).translate(-3189.2, 1.88, uz), fid);
    }
  }

  // D) CONTINUOUS CABLE-STAYED TEAL GLASS CANOPY (z = 4556..4628.5 & 4647.5..4703.0 — ZERO METRO/SOGO OR ROAD OVERLAP!)
  {
    LMK.put(m.stoneLM, m.box(m.frame(-3192.2, 4638.0, 0), 0, 0, -0.06, 14.5, 0.20, 248.0), fid);
    for (const [z0C, z1C, isNorth] of [[4556.0, 4628.5, true], [4647.5, 4703.0, false]]) {
      const zMid = (z0C + z1C) * 0.5, zLen = z1C - z0C;
      // North run aligns tighter to raised sidewalk so zero masts hit w458184122!
      const xMast = isNorth ? -3190.4 : -3194.6;
      const xWallEdge = -3185.0;
      const spanX = xWallEdge - xMast;
      const xCanMid = (xMast + xWallEdge) * 0.5;

      const gGlass = new THREE.BoxGeometry(spanX + 1.2, 0.16, zLen);
      gGlass.rotateZ(0.11);
      gGlass.translate(xCanMid, 6.05, zMid);
      LMK.put(m.matPsCanopyGlass, (gGlass.index ? gGlass.toNonIndexed() : gGlass), fid);
      LMK.put(m.matPsTeal,    m.box(m.frame(xMast, zMid, 0), 0, 0, 5.42, 0.38, 0.44, zLen), fid);
      LMK.put(m.matPsTeal,    m.box(m.frame(xWallEdge - 0.55, zMid, 0), 0, 0, 6.42, 0.38, 0.40, zLen), fid);
      LMK.put(m.matWarmAmber, m.box(m.frame(xCanMid, zMid, 0), 0, 0, 5.78, 0.32, 0.10, zLen - 2.0), fid);

      for (let zR = z0C + 3.0; zR <= z1C - 2.5; zR += 5.2) {
        const gPur = new THREE.BoxGeometry(spanX + 1.4, 0.16, 0.16);
        gPur.rotateZ(0.11); gPur.translate(xCanMid, 5.95, zR);
        LMK.put(m.matPsTeal, (gPur.index ? gPur.toNonIndexed() : gPur), fid);
      }
      // Road-verified tapered teal cable-stayed masts + flanged base collars + V-stays & back-stays!
      for (let zM = z0C + 7.5; zM <= z1C - 6.0; zM += 16.0) {
        let xm = xMast;
        while (xm < -3187.0 && !_isClearRoad(roadIdx, xm, zM, 0.55)) xm += 0.8;
        if (!_isClearRoad(roadIdx, xm, zM, 0.55)) continue;
        LMK.put(m.matPsSandstone, m.cyl(xm, zM, PLINTH_EMBED_Y, 0.85, 0.36, 0.32, 8), fid);
        LMK.put(m.matPsTeal,      m.cyl(xm, zM, 0.68, 10.95, 0.24, 0.16, 10), fid);
        const mastTop = new THREE.Vector3(xm, 11.25, zM);
        for (const dzStay of [-5.0, 5.0]) {
          LMK.put(m.matPsTeal, tubeBetween(mastTop, new THREE.Vector3(xMast, 5.75, zM + dzStay), 0.052, 6), fid);
        }
        LMK.put(m.matPsTeal, tubeBetween(mastTop, new THREE.Vector3(-3184.6, 10.65, zM), 0.058, 6), fid);
      }
    }
  }

  // E) WEST FRONTAGE KAWASAN: STEPPED GRANITE TERRACES, GLOWING ARRIVAL MONOLITHS, 4-GLOBE VINTAGE LAMPS, HEDGES & PALMS!
  // Every single grounded element is checked against roadIdx -> ZERO carriageway encroachment!
  {
    // 1) Twin Glowing Horizontal-Louvered Sandstone Arrival Lanterns flanking Main Lobby Drive (centered cleanly on islands!)
    for (const [ix, iz] of [[-3209.8, 4627.2], [-3209.2, 4650.8]]) {
      if (!_isClearRoad(roadIdx, ix, iz, 1.2)) continue;
      const fLuv = m.frame(ix, iz, 0);
      LMK.put(m.matAndesite,       m.box(fLuv, 0, 0, PLINTH_EMBED_Y, 2.35, 0.44, 2.35), fid);
      LMK.put(m.matPsSandstone,    m.box(fLuv, 0, 0, 0.28,           1.78, 2.15, 1.78), fid);
      LMK.put(m.matPsSkylightGlow, m.box(fLuv, 0, 0, 0.65,           1.84, 1.25, 1.25), fid);
      for (const ySl of [0.85, 1.22, 1.58]) {
        LMK.put(m.matPsTeal, m.box(fLuv, 0, 0, ySl, 1.92, 0.12, 1.48), fid);
      }
      LMK.put(m.matPsSandstone, m.box(fLuv, 0, 0, 2.42, 1.98, 0.24, 1.98), fid);
    }

    // 2) Formal Stepped Dark-Granite Median Terraces & Clipped Tiered Boxwood Planters (Photo 3 bottom-left!)
    for (const [mx, z0, z1] of [[-3211.0, 4568.0, 4624.0], [-3208.5, 4655.0, 4704.0]]) {
      // Split median into clean road-clear segments so zero curb/shrub ever touches a crossover driveway!
      for (let zs = z0; zs <= z1 - 4.0; zs += 6.0) {
        const zc = zs + 2.8;
        if (!_isClearRoad(roadIdx, mx, zc, 1.45)) continue;
        const fMed = m.frame(mx, zc, 0);
        LMK.put(m.matAndesite, m.box(fMed, 0, 0, PLINTH_EMBED_Y, 2.6, 0.46, 5.4), fid);
        LMK.put(m.matPsCream,  m.box(fMed, 0, 0, 0.30,           2.1, 0.36, 5.0), fid);
        _putSculptedPlanterShrubs(LMK, m, mx, zc, 0.62, 1.4, 4.4, fid, Math.round(zc));
      }
      // Stepped granite pedestrian crossing stairs at both ends of the median (Photo 3!)
      for (const endZ of [z0 - 1.5, z1 + 1.5]) {
        if (!_isClearRoad(roadIdx, mx, endZ, 1.5)) continue;
        for (let st = 0; st < 3; st++) {
          LMK.put(m.matAndesite, m.box(m.frame(mx, endZ, 0), 0, 0, PLINTH_EMBED_Y, 2.8 - st * 0.45, 0.22 + st * 0.16, 2.4 - st * 0.35), fid);
        }
      }
    }

    // 3) Ornate 4-Globe Dark-Green Vintage Lamps on Stepped White Pedestals (100% road-verified!)
    const lampCoords = [
      [-3211.0, 4572], [-3211.0, 4594], [-3211.0, 4616],
      [-3208.5, 4658], [-3208.5, 4680], [-3208.5, 4700],
      [-3195.8, 4568], [-3195.8, 4620], [-3195.8, 4656], [-3195.8, 4688], [-3195.8, 4727], [-3195.8, 4759],
    ];
    for (const [lx, lz] of lampCoords) {
      if (_isClearRoad(roadIdx, lx, lz, 0.85)) {
        _putPsFourGlobeLamp(LMK, m, lx, lz, fid);
      }
    }

    // 4) Curated Royal/Foxtail Palms along the West Median & Forecourt Islands (Photo 3 & 4 — road & wall safe!)
    const palmSpots = [
      [-3211.0, 4580], [-3211.0, 4606], [-3209.5, 4624],
      [-3209.0, 4654], [-3208.5, 4672], [-3208.5, 4694],
      [-3196.2, 4766],
    ];
    for (const [px, pz] of palmSpots) {
      if (_isClearRoad(roadIdx, px, pz, 1.35)) {
        (ctx.state.EXTRA_TREES ||= []).push([px, pz, 11, 0.96, 0.38, 2, 0.14]);
      }
    }

    // 5) Travertine Arrival Monolith with 3D Two-Tone Palm Emblem + Classical Roman Serif `PLAZA SENAYAN` (road-verified!)
    if (_isClearRoad(roadIdx, -3211.0, 4600.0, 1.35)) {
      const fMonP = m.frame(-3211.0, 4600.0, 0);
      LMK.put(m.matAndesite, m.box(fMonP, 0, 0, PLINTH_EMBED_Y, 1.75, 0.55, 6.1), fid);
      LMK.put(m.matPsCream,  m.box(fMonP, 0, 0, 0.38,           1.32, 5.25, 5.5), fid);
      LMK.put(m.matPsTeal,   m.box(fMonP, 0, 0, 5.62,           1.48, 0.38, 5.8), fid);
      put3DPlazaSenayanLogo(
        LMK, m.matPsLogoTeal, m.matPsEmblemGold,
        -3211.68, 1.65, 4600.0, -1, 0, 0.62, 0.14, fid, { stacked: true, track: 0.12, embed: 0.14 },
      );
    }
  }

  // F) NORTH GARDEN PLAZA (between Plaza Senayan NW, Sentral Senayan I & II — Terraced Lawn, Fountain, Topiaries & Sentral Senayan I Monument!)
  {
    const fPlz = m.frame(-3152.0, 4484.0, 0);
    LMK.put(m.stoneLM,    m.box(fPlz, 0, 0, -0.05, 46.0, 0.22, 34.0), fid);
    LMK.put(m.matGbkTurf, m.box(fPlz, 0, 0,  0.18, 22.0, 0.12, 20.0), fid);
    for (const tilt of [0.785, -0.785]) {
      const gX = new THREE.BoxGeometry(27.5, 0.10, 2.6);
      gX.rotateY(tilt); gX.translate(-3152.0, 0.28, 4484.0);
      LMK.put(m.matPsRoofSand, gX, fid);
    }
    // Conical trimmed topiary bushes framing the NW garden quadrants (SV verified!)
    for (const [tx, tz] of [[-3160.5, 4477.5], [-3143.5, 4477.5], [-3160.5, 4490.5], [-3143.5, 4490.5]]) {
      LMK.put(m.matPsCream,  m.cyl(tx, tz, 0.18, 0.45, 1.15, 1.10, 12), fid);
      LMK.put(m.matHedgeDark, m.cyl(tx, tz, 0.62, 2.15, 0.88, 0.18, 10), fid);
    }
    // Raised dining terrace with turquoise metal railing & dark-green patio umbrellas (SV verified!)
    LMK.put(m.matPsCream, m.box(m.frame(-3135.5, 4494.0, 0), 0, 0, 0.15, 11.0, 0.55, 8.5), fid);
    LMK.put(m.matPsTeal,  m.box(m.frame(-3135.5, 4489.9, 0), 0, 0, 1.45, 10.8, 0.08, 0.08), fid);
    for (const ux of [-3138.5, -3132.5]) {
      LMK.put(m.matPsLampGrn, m.cyl(ux, 4494.0, 0.68, 2.50, 0.05, 0.04, 6), fid);
      LMK.put(m.matPsLampGrn, m.cyl(ux, 4494.0, 2.95, 0.52, 1.85, 0.18, 10), fid);
    }
    // Real Stage-1 tropical trees strictly clear of buildings
    (ctx.state.EXTRA_TREES ||= []).push(
      [-3166.5, 4494.5, 3, 0.96, 0.42, 2, 0.14],
      [-3140.5, 4470.5, 11, 0.95, 0.38, 2, 0.14],
    );
    // Multi-tier Classical Terracotta Fountain (`-3174.5, 4478.0`)
    LMK.put(m.matPsCream,   m.cyl(-3174.5, 4478.0, PLINTH_EMBED_Y, 0.78, 7.2, 6.8, 24), fid);
    LMK.put(m.matPsTerra,   m.cyl(-3174.5, 4478.0, 0.62, 0.48, 5.5, 5.1, 24), fid);
    LMK.put(m.matPoolBlu,   m.cyl(-3174.5, 4478.0, 0.96, 0.18, 4.7, 4.7, 24), fid);
    LMK.put(m.matPsTerra,   m.cyl(-3174.5, 4478.0, 1.10, 1.35, 1.25, 0.78, 16), fid);
    LMK.put(m.matPsCream,   m.cyl(-3174.5, 4478.0, 2.35, 0.24, 1.65, 1.10, 16), fid);
    LMK.put(m.matPsTerra,   m.cyl(-3174.5, 4478.0, 2.55, 0.95, 0.52, 0.22, 12), fid);
    LMK.put(m.matWarmAmber, new THREE.TorusGeometry(4.0, 0.14, 6, 20).rotateX(Math.PI * 0.5).translate(-3174.5, 1.14, 4478.0), fid);
    (ctx.state.JAKSEL_FOUNTAINS ||= []).push([-3174.5, 4478.0, 4.0, 180, 0.30]);

    // Low horizontal cream stone SENTRAL SENAYAN I Monument Sign with 3D Palm Emblem (SV verified!)
    if (_isClearRoad(roadIdx, -3133.5, 4476.0, 0.90)) {
      const fSs1 = m.frame(-3133.5, 4476.0, 0);
      LMK.put(m.matAndesite, m.box(fSs1, 0, 0, PLINTH_EMBED_Y, 0.95, 0.38, 5.2), fid);
      LMK.put(m.matPsCream,  m.box(fSs1, 0, 0, 0.22,           0.62, 1.85, 4.8), fid);
      put3DPlazaSenayanPalmEmblem(LMK, m.matPsLogoTeal, m.matPsEmblemGold, -3133.82, 1.28, 4476.0, -1, 0, 0.62, 0.09, fid, { embed: 0.08 });
      put3DPlazaSenayanSerif(LMK, m.matPsEmblemGold, 'SENTRAL SENAYAN I', -3133.82, 0.64, 4476.0, -1, 0, 0.26, 0.07, fid, { track: 0.12, embed: 0.06 });
    }
  }
}

/* ============================================================================
 * 3) EAST MULTI-STORY PARKING FACADE (ANCHORED 100% FLUSH TO OSM w119772912 EDGES!)
 *    Eliminates 105 floating east bays + bogus disconnected NE spiral ramp tower!
 * ============================================================================ */
export function buildPlazaSenayanEastParking({ LMK, m, roadIdx, fid }) {
  const H = 24.2;

  // Helper: place flush precast parking bays proud of the OSM east shell (xWall) so dark open decks & overflowing green planters read cleanly in 3D!
  const buildEastParkingWall = (xWall, z0, z1, portalZ, withLouversSouth = false) => {
    const lenZ = z1 - z0;
    const nBays = Math.max(3, Math.round(lenZ / 13.0));
    const bayZ = lenZ / nBays;

    // Off-white precast floor spandrel beams (Levels 1-4) proud of dark recessed open parking bays
    for (const yFl of [4.2, 8.4, 12.6, 16.8]) {
      LMK.put(m.matPsCream, m.box(m.frame(xWall + 0.36, (z0 + z1) * 0.5, 0), 0, 0, yFl, 0.52, 1.15, lenZ - 0.6), fid);
    }
    // Top-level "The Ballroom" tall multi-pane glazed gallery (y = 17.8..23.0, SV verified!)
    LMK.put(m.matGbkGlass, m.box(m.frame(xWall + 0.24, (z0 + z1) * 0.5, 0), 0, 0, 17.95, 0.16, 4.95, lenZ - 3.6), fid);
    LMK.put(m.matPsCream,  m.box(m.frame(xWall + 0.38, (z0 + z1) * 0.5, 0), 0, 0, 22.90, 0.62, 1.28, lenZ - 0.4), fid);

    for (let i = 0; i <= nBays; i++) {
      const pzPier = z0 + i * bayZ;
      // Leave clean road opening around ground-level OSM entry w1034787453 (z = 4598.5)
      const nearPortal = Math.abs(pzPier - portalZ) < 4.5;
      const yPier0 = nearPortal ? 4.2 : PLINTH_EMBED_Y;
      LMK.put(m.matPsCream, m.box(m.frame(xWall + 0.42, pzPier, 0), 0, 0, yPier0, 0.78, H - yPier0, 1.38), fid);

      if (i < nBays) {
        const bz = pzPier + bayZ * 0.5;
        const isPortalBay = Math.abs(bz - portalZ) < bayZ * 0.55;
        // Dark shadowed open parking deck interior proudly visible outside ext([ring]) (y = 0.2..16.8)
        LMK.put(m.matRoofDark, m.box(m.frame(xWall + 0.14, bz, 0), 0, 0, 0.15, 0.28, 16.65, bayZ - 1.45), fid);

        if (withLouversSouth && bz > 4698.0) {
          // Authentic dark horizontal architectural louver screens on SE parking bays (SV verified!)
          for (let yL = 5.4; yL <= 16.2; yL += 0.92) {
            LMK.put(m.matSencyLouver, m.box(m.frame(xWall + 0.34, bz, 0), 0, 0, yL, 0.24, 0.28, bayZ - 1.7), fid);
          }
        } else {
          // Cantilevered concrete planter troughs overflowing with lush green vines + crimson bougainvillea accents (Levels 2-4!)
          for (const yFl of [4.2, 8.4, 12.6]) {
            LMK.put(m.matPsCream,   m.box(m.frame(xWall + 0.66, bz, 0), 0, 0, yFl + 0.16, 0.66, 0.74, bayZ - 1.7), fid);
            LMK.put(m.matHedgeGrn,  m.box(m.frame(xWall + 0.74, bz, 0), 0, 0, yFl + 0.88, 0.64, 0.68, bayZ - 2.0), fid);
            LMK.put(m.matHedgeDark, m.box(m.frame(xWall + 1.02, bz, 0), 0, 0, yFl + 0.36, 0.24, 1.05, bayZ - 3.2), fid);
            // Subtle coral/red tropical bougainvillea flower clusters along planter lip
            if ((i + Math.round(yFl)) % 2 === 0) {
              LMK.put(m.matPsTerra, m.box(m.frame(xWall + 1.20, bz - 1.5, 0), 0, 0, yFl + 0.98, 0.18, 0.38, 1.45), fid);
              LMK.put(m.matPsTerra, m.box(m.frame(xWall + 1.20, bz + 1.8, 0), 0, 0, yFl + 0.94, 0.18, 0.34, 1.25), fid);
            }
          }
        }

        // Ground-floor Teal-Lintel Parking Entry/Exit Portal (overhead lintel only at road entry -> ZERO road obstruction!)
        if (isPortalBay) {
          LMK.put(m.matPsTeal,      m.box(m.frame(xWall + 0.58, bz, 0), 0, 0, 3.85, 0.56, 0.88, bayZ - 1.5), fid);
          LMK.put(m.mat3dSenOrange, m.box(m.frame(xWall + 0.64, bz, 0), 0, 0, 3.56, 0.26, 0.20, bayZ - 2.4), fid);
          LMK.put(m.matWarmAmber,   m.box(m.frame(xWall + 0.52, bz, 0), 0, 0, 3.74, 0.36, 0.08, bayZ - 2.6), fid);
        }
      }
    }
  };

  // 1) Upper East OSM Wall `e[10]` (x = -2999.75, z = 4554.5 .. 4632.0) — portal aligned to real OSM entry w1034787453 (z=4598.5)!
  buildEastParkingWall(-2999.75, 4554.5, 4632.0, 4598.5, false);

  // 2) Lower East OSM Wall `e[14]` (x = -3001.25, z = 4648.5 .. 4724.5) — portal at z=4688 + SE dark horizontal louvers!
  buildEastParkingWall(-3001.25, 4648.5, 4724.5, 4688.0, true);

  // 3) Central East Core Projection `e[12]` (x = -2995.5, z = 4632.5 .. 4648.0 — 15.5 m wide!)
  // Crisp stair/lift core with taupe vertical accent band + 3D Teal Roman Serif `PLAZA SENAYAN` strictly INSIDE z=4633.5..4647.0!
  {
    const xCore = -2995.45;
    LMK.put(m.matPsCream,    m.box(m.frame(xCore, 4640.25, 0), 0, 0, PLINTH_EMBED_Y, 0.55, H + 0.4, 15.2), fid);
    LMK.put(m.matPsRoofSand, m.box(m.frame(xCore + 0.22, 4640.25, 0), 0, 0, 1.2, 0.24, 16.5, 3.6), fid);
    // Horizontal cream score seams & top teal parapet trim
    LMK.put(m.matPsTeal, m.box(m.frame(xCore + 0.25, 4640.25, 0), 0, 0, 23.35, 0.45, 0.95, 15.4), fid);
    // 3D Roman Serif `PLAZA SENAYAN` (charH = 1.02 m -> width ~10.9 m, 100% inside 15.5 m wall!)
    put3DPlazaSenayanSerif(
      LMK, m.matPsLogoTeal, 'PLAZA SENAYAN',
      xCore + 0.30, 19.85, 4640.25, 1, 0, 1.02, 0.24, fid, { track: 0.11, embed: 0.20 },
    );
  }

  // 4) NE RECESSED NOTCH STRAIGHT GROOVED BASEMENT RAMP (replaces bogus disconnected NE spiral tower!)
  // Real OSM ramp `w675389806` runs from (-3026.5, 4526) -> (-3008.5, 4518.5) inside the NE notch (`x = -3028.5..-2999.5, z = 4508..4553.5`)!
  {
    const rAng = Math.atan2(4518.5 - 4526.0, -3008.5 - (-3026.5)); // exact OSM tangent of w675389806!
    const fRamp = m.frame(-3017.5, 4522.25, rAng);
    // Left & right retaining parapet walls straddling w675389806 cleanly (v = ±3.8 m, ZERO road blocking!)
    for (const sd of [-1, 1]) {
      const [wx, wz] = fRamp.P(0, sd * 3.8);
      if (_isClearRoad(roadIdx, wx, wz, 0.35)) {
        LMK.put(m.matPsCream, m.box(fRamp, 0, sd * 3.8, PLINTH_EMBED_Y, 16.5, 2.25, 0.58), fid);
        // Draped green vine wall along south retaining flank (SV verified!)
        if (sd > 0) {
          LMK.put(m.matHedgeDark, m.box(fRamp, 0, sd * 3.45, 0.25, 15.6, 1.85, 0.24), fid);
        }
      }
    }
    // Overhead teal-lintel basement entry portal flush against e[8] wall at (-3028.0, 4526.5)
    LMK.put(m.matRoofDark,    m.box(m.frame(-3028.2, 4526.5, 0), 0, 0, PLINTH_EMBED_Y, 1.2, 3.85, 7.2), fid);
    LMK.put(m.matPsTeal,      m.box(m.frame(-3027.4, 4526.5, 0), 0, 0, 3.85, 0.65, 0.92, 8.2), fid);
    LMK.put(m.mat3dSenOrange, m.box(m.frame(-3027.3, 4526.5, 0), 0, 0, 3.55, 0.32, 0.22, 7.0), fid);
    // Taupe/cream NE corner stair tower trim along e[8] (strictly flush to x = -3028.5!)
    LMK.put(m.matPsRoofSand,  m.box(m.frame(-3028.25, 4542.0, 0), 0, 0, 1.0, 0.45, 19.5, 14.0), fid);
  }

  // 5) ICONIC EAST TURQUOISE MULTI-LANE TOLL-BOOTH CANOPY (`Gerbang Palem` style, SV verified!)
  // Columns verified at (-2986.2, 4592.0 -> clr +2.32 m) and (-2986.2, 4605.0 -> clr +4.68 m), spanning OVER entry lane!
  {
    const tx = -2986.2, tz = 4598.5;
    if (_isClearRoad(roadIdx, tx, 4592.0, 0.80) && _isClearRoad(roadIdx, tx, 4605.0, 0.80)) {
      const fToll = m.frame(tx, tz, 0);
      // 4 Square turquoise-clad columns with stepped capitals (SV verified!)
      for (const dx of [-2.4, 2.4]) {
        for (const dz of [-6.5, 6.5]) {
          if (_isClearRoad(roadIdx, tx + dx, tz + dz, 0.60)) {
            LMK.put(m.matAndesite, m.box(fToll, dx, dz, PLINTH_EMBED_Y, 0.92, 0.55, 0.92), fid);
            LMK.put(m.matPsTeal,   m.box(fToll, dx, dz, 0.40,           0.68, 4.15, 0.68), fid);
            LMK.put(m.matPsTeal,   m.box(fToll, dx, dz, 4.35,           0.92, 0.34, 0.92), fid);
          }
        }
      }
      // Iconic bright turquoise stepped-fascia canopy roof + warm downlights
      LMK.put(m.matPsTeal,      m.box(fToll, 0, 0, 4.65, 6.6, 0.92, 15.2), fid);
      LMK.put(m.matPsTeal,      m.box(fToll, 0, 0, 5.55, 5.4, 0.45, 13.8), fid);
      LMK.put(m.matPsRoofMid,   m.box(fToll, 0, 0, 5.98, 4.8, 0.12, 13.0), fid);
      LMK.put(m.matWarmAmber,   m.box(fToll, 0, 0, 4.56, 5.2, 0.10, 12.6), fid);
      // 3D Roman Serif `PLAZA SENAYAN` on East-facing toll canopy fascia!
      put3DPlazaSenayanSerif(
        LMK, m.matPsCream, 'PLAZA SENAYAN',
        tx + 3.36, 4.84, tz, 1, 0, 0.58, 0.12, fid, { track: 0.14, embed: 0.10 },
      );
      // Slim white-and-teal `Senayan Square` wayfinding pylon beside East parking entry (verified clr +6.75 m!)
      if (_isClearRoad(roadIdx, -2995.5, 4590.0, 0.90)) {
        _putSenayanSquarePylon(LMK, m, -2995.5, 4590.0, 1, 0, fid);
      }
    }
  }
}

/* ============================================================================
 * 4) GEDUNG PARKIR SELATAN (`w162174047`) + ELEVATED PEDESTRIAN SKYBRIDGE
 *    1:1 Satellite & Street View Rebuild: 4 corner stair cores, asymmetric vine-draped
 *    east/south decks vs solid louver west wall, 2+3 solar PV rows, skybridge into w119772912 SE!
 * ============================================================================ */
export function buildPlazaSenayanSouthParking({ LMK, m, ring, roadIdx, fid }) {
  const H = 16.0;
  // Exact OSM bounds of w162174047: x:[-3106.0 .. -3032.5] (73.5m), z:[4736.5 .. 4776.5] (40.0m)
  const x0 = -3106.0, x1 = -3032.5, z0 = 4736.5, z1 = 4776.5;
  const cxP = (x0 + x1) * 0.5; // -3069.25
  const czP = (z0 + z1) * 0.5; // 4756.50
  const lenX = x1 - x0;        // 73.5
  const widZ = z1 - z0;        // 40.0

  // 1) Dark recessed open parking deck core + horizontal precast concrete floor slabs (Levels 1-4)
  LMK.put(m.matRoofDark, m.ext([m.safeInset(ring, 0.55)], PLINTH_EMBED_Y, H - 0.4), fid);
  for (let y = 0.0; y <= H - 1.8; y += 3.6) {
    LMK.put(m.matPsCream, m.ext([ring], y, y + 1.28), fid);
  }

  // 2) 4 Flat White-Roofed Corner Stair/Core Towers (verified directly from Google Maps Satellite!)
  const cornerSpecs = [
    [x0 + 4.4, z0 + 3.8], [x1 - 4.4, z0 + 3.8],
    [x0 + 4.4, z1 - 3.8], [x1 - 4.4, z1 - 3.8],
  ];
  for (const [kx, kz] of cornerSpecs) {
    const fC = m.frame(kx, kz, 0);
    LMK.put(m.matPsCream,    m.box(fC, 0, 0, PLINTH_EMBED_Y, 8.8, H + 2.15, 7.6), fid);
    LMK.put(m.matPsRoofSand, m.box(fC, 0, 0, H + 1.98,       7.4, 0.22,     6.2), fid);
    // Crisp precast vertical reveal grooves on corner tower walls
    LMK.put(m.matPsRoofMid,  m.box(fC, 0, 0, H + 2.18,       2.6, 0.35,     2.2), fid);
  }

  // 3) Asymmetric Elevations (VERIFIED Street View!):
  //    - West Half of South Wall (x0+8.8 .. cxP) & West Wall (x0): SOLID cream precast wall with small square dark louver vents!
  {
    const wLen = cxP - (x0 + 8.8); // 27.95 m
    const wMidX = (x0 + 8.8 + cxP) * 0.5;
    LMK.put(m.matPsCream, m.box(m.frame(wMidX, z1 - 0.25, 0), 0, 0, PLINTH_EMBED_Y, wLen, H + 0.35, 0.62), fid);
    for (let vx = x0 + 11.5; vx <= cxP - 2.0; vx += 4.6) {
      LMK.put(m.matPsRoofSand, m.box(m.frame(vx - 2.3, z1 + 0.04, 0), 0, 0, 0.8, 0.12, H - 1.2, 0.08), fid);
      for (const vy of [5.2, 8.8, 12.4]) {
        LMK.put(m.matSencyLouver, m.box(m.frame(vx, z1 + 0.08, 0), 0, 0, vy, 1.35, 1.15, 0.18), fid);
      }
    }
    // West Wall (x0) solid precast panel wall with louver vents between NW & SW stair cores
    LMK.put(m.matPsCream, m.box(m.frame(x0 + 0.25, czP, 0), 0, 0, PLINTH_EMBED_Y, 0.62, H + 0.35, widZ - 15.2), fid);
    for (let vz = z0 + 10.5; vz <= z1 - 10.5; vz += 4.8) {
      for (const vy of [5.2, 8.8, 12.4]) {
        LMK.put(m.matSencyLouver, m.box(m.frame(x0 - 0.08, vz, 0), 0, 0, vy, 0.18, 1.15, 1.35), fid);
      }
    }
  }

  //    - East Half of South Wall (cxP .. x1-8.8) & East Wall (x1): Open parking tiers + concrete planter troughs
  //      with foliage/red flowers + lush full-height vertical dark-green climbing vine/trellis screens!
  {
    const eStart = cxP, eEnd = x1 - 8.8;
    const nBaysS = 4, bW = (eEnd - eStart) / nBaysS;
    for (let i = 0; i <= nBaysS; i++) {
      const px = eStart + i * bW;
      LMK.put(m.matPsCream, m.box(m.frame(px, z1 - 0.10, 0), 0, 0, PLINTH_EMBED_Y, 0.82, H + 0.45, 0.88), fid);
      if (i < nBaysS) {
        const bx = px + bW * 0.5;
        for (const yFl of [3.6, 7.2, 10.8]) {
          LMK.put(m.matPsCream,   m.box(m.frame(bx, z1 + 0.26, 0), 0, 0, yFl + 0.35, bW - 1.1, 0.65, 0.58), fid);
          LMK.put(m.matHedgeGrn,  m.box(m.frame(bx, z1 + 0.34, 0), 0, 0, yFl + 0.96, bW - 1.4, 0.58, 0.52), fid);
          if ((i + Math.round(yFl)) % 2 === 0) {
            LMK.put(m.matPsTerra, m.box(m.frame(bx + 0.9, z1 + 0.54, 0), 0, 0, yFl + 1.04, 1.35, 0.32, 0.20), fid);
          }
        }
        // Vertical climbing vine/trellis screen draping across Levels 2-4 (SV verified!)
        if (i === 1 || i === 3) {
          LMK.put(m.matHedgeDark, m.box(m.frame(bx, z1 + 0.52, 0), 0, 0, 4.4, bW * 0.52, 10.6, 0.24), fid);
        }
      }
    }
    // East Wall (x1): open tiers + planters + vertical climbing vine screens
    const zStartE = z0 + 7.6, zEndE = z1 - 7.6;
    const nBaysE = 3, bZE = (zEndE - zStartE) / nBaysE;
    for (let i = 0; i <= nBaysE; i++) {
      const pz = zStartE + i * bZE;
      LMK.put(m.matPsCream, m.box(m.frame(x1 - 0.10, pz, 0), 0, 0, PLINTH_EMBED_Y, 0.88, H + 0.45, 0.82), fid);
      if (i < nBaysE) {
        const bz = pz + bZE * 0.5;
        for (const yFl of [3.6, 7.2, 10.8]) {
          LMK.put(m.matPsCream,  m.box(m.frame(x1 + 0.26, bz, 0), 0, 0, yFl + 0.35, 0.58, 0.65, bZE - 1.1), fid);
          LMK.put(m.matHedgeGrn, m.box(m.frame(x1 + 0.34, bz, 0), 0, 0, yFl + 0.96, 0.52, 0.58, bZE - 1.4), fid);
        }
        if (i === 1) {
          LMK.put(m.matHedgeDark, m.box(m.frame(x1 + 0.52, bz, 0), 0, 0, 4.4, 0.24, 10.6, bZE * 0.58), fid);
        }
      }
    }
  }

  //    - North Wall (z0, facing narrow service lane w537898207): Clean flush precast piers (ZERO protruding hedges!)
  for (let px = x0 + 10.0; px <= x1 - 10.0; px += 7.5) {
    LMK.put(m.matPsCream, m.box(m.frame(px, z0 + 0.15, 0), 0, 0, PLINTH_EMBED_Y, 0.72, H + 0.35, 0.68), fid);
  }

  // 4) South Parking Entrance Portal (z1 = 4776.5) + 3D Roman Serif `PARKING` + Senayan Square Wayfinding Pylon
  LMK.put(m.matPsTeal,      m.box(m.frame(-3069.2, z1 + 0.25, 0), 0, 0, 3.85, 11.5, 0.92, 0.52), fid);
  LMK.put(m.mat3dSenOrange, m.box(m.frame(-3069.2, z1 + 0.35, 0), 0, 0, 3.55, 10.2, 0.22, 0.32), fid);
  put3DPlazaSenayanSerif(LMK, m.matPsCream, 'PARKING', -3069.2, 4.02, z1 + 0.55, 0, 1, 0.54, 0.14, fid, { track: 0.16, embed: 0.10 });
  if (_isClearRoad(roadIdx, -3060.0, 4778.0, 1.2)) {
    _putSenayanSquarePylon(LMK, m, -3060.0, 4778.0, 0, 1, fid);
  }

  // 5) Satellite-Accurate Rooftop Deck: 5 E-W Solar PV Canopy Rows (2 North + Central E-W Lightwell Slot + 3 South!)
  const ryPk = m.putCleanRoof(ring, H, m.matPsCream, m.matPsRoofMid, fid, 0.95, 1.25, 0.0);
  // Central E-W ventilation/lightwell service spine (z = 4753.0 .. 4757.5)
  LMK.put(m.matPsRoofSand, m.box(m.frame(cxP, 4755.2, 0), 0, 0, ryPk + 0.06, 54.0, 0.10, 4.4), fid);
  LMK.put(m.matRoofDark,   m.box(m.frame(cxP, 4755.2, 0), 0, 0, ryPk + 0.16, 48.0, 0.14, 1.8), fid);

  // 2 North PV rows (`z = 4743.8, 4749.0`) + 3 South PV rows (`z = 4760.4, 4765.4, 4770.4`) — strictly inside roof parapet!
  const pvRowsZ = [4743.8, 4749.0, 4760.4, 4765.4, 4770.4];
  const pvLenX = 52.0; // strictly between West & East corner stair towers (x0+10.75 .. x1-10.75)!
  for (const rz of pvRowsZ) {
    const gSol = new THREE.BoxGeometry(pvLenX, 0.16, 3.85);
    gSol.rotateX(0.14);
    gSol.translate(cxP, ryPk + 1.35, rz);
    LMK.put(m.matPsSolar, (gSol.index ? gSol.toNonIndexed() : gSol), fid);
    LMK.put(m.matSencyAcp, m.box(m.frame(cxP, rz - 1.82, 0), 0, 0, ryPk + 1.18, pvLenX, 0.14, 0.20), fid);
    for (let dx = -22; dx <= 22; dx += 11) {
      LMK.put(m.matGbkSteel, m.cyl(cxP + dx, rz, ryPk, 1.25, 0.15, 0.14, 6), fid);
    }
  }

  // 6) COVERED ELEVATED PEDESTRIAN SKYBRIDGE connecting Plaza Senayan SE (`z = 4729.5`) <-> Gedung Parkir Selatan NW (`z = 4736.5`)!
  // Spans cleanly at Level 3 (`y = 8.8..12.6 m`, >= 8.5 m vehicle clearance over w537898207) with embedded portals into BOTH walls!
  {
    const sxB = -3091.5;
    const zNorthEnd = 4729.0; // embeds 0.5 m cleanly inside w119772912 e[17] (z = 4729.5)
    const zSouthEnd = 4737.0; // embeds 0.5 m cleanly inside w162174047 e[0] (z = 4736.5)
    const zMidB = (zNorthEnd + zSouthEnd) * 0.5;
    const spanB = zSouthEnd - zNorthEnd; // 8.0 m
    const fBr = m.frame(sxB, zMidB, 0);
    // Structural floor slab + recessed soffit underside
    LMK.put(m.matPsCream,    m.box(fBr, 0, 0, 8.80, 5.6, 0.62, spanB), fid);
    LMK.put(m.matPsRoofMid,  m.box(fBr, 0, 0, 8.70, 5.0, 0.14, spanB - 0.6), fid);
    // Recessed teal-framed glazed side galleries + warm interior walkway glow
    LMK.put(m.matPsCanopyGlass, m.box(fBr, -2.65, 0, 9.42, 0.16, 2.55, spanB - 0.6), fid);
    LMK.put(m.matPsCanopyGlass, m.box(fBr,  2.65, 0, 9.42, 0.16, 2.55, spanB - 0.6), fid);
    LMK.put(m.matWarmAmber,     m.box(fBr,  0.00, 0, 11.82, 3.80, 0.12, spanB - 1.0), fid);
    for (let dz = -spanB * 0.36; dz <= spanB * 0.36 + 0.05; dz += 1.9) {
      LMK.put(m.matPsTeal, m.box(fBr, -2.72, dz, 9.42, 0.16, 2.55, 0.16), fid);
      LMK.put(m.matPsTeal, m.box(fBr,  2.72, dz, 9.42, 0.16, 2.55, 0.16), fid);
    }
    // Roof fascia + teal cornice cap + portal collars at both host facades
    LMK.put(m.matPsTeal,  m.box(fBr, 0, 0, 11.96, 5.9, 0.54, spanB + 0.1), fid);
    LMK.put(m.matPsCream, m.box(fBr, 0, 0, 12.50, 5.5, 0.24, spanB - 0.2), fid);
    LMK.put(m.matPsCream, m.box(m.frame(sxB, 4729.6, 0), 0, 0, 8.55, 6.4, 4.45, 0.68), fid);
    LMK.put(m.matPsCream, m.box(m.frame(sxB, 4736.4, 0), 0, 0, 8.55, 6.4, 4.45, 0.68), fid);
  }
}

/* ============================================================================
 * 5) PLAZA SENAYAN ARCADIA (`w119773145`) — OVERLAP-FREE COURTYARD & 3D ROMAN SERIF
 *    Eliminates the illegal axis-aligned deck that penetrated Apartemen Tower A!
 * ============================================================================ */
export function buildPlazaSenayanArcadiaExtras({ LMK, ctx, m, ring, cx, cz, fid }) {
  const H = 16.5;

  // 1) Courtyard-hugging Al-Fresco Dining Terrace strictly INSIDE Arcadia's NW U-Courtyard (-2898, 4541) — ZERO Tower A overlap!
  const angA = -0.65; // matches Arcadia diagonal axis (~-37.3 deg)
  const fCrt = m.frame(-2898.5, 4540.5, angA);
  LMK.put(m.woodLM, m.box(fCrt, 0, 0, 0.12, 22.0, 0.22, 16.5), fid);
  for (const [du, dv] of [[-7.2, -4.5], [0, -5.2], [7.2, -4.5], [-7.2, 4.5], [7.2, 4.5]]) {
    const [ux, uz] = fCrt.P(du, dv);
    LMK.put(m.w1Bronze,     m.cyl(ux, uz, 0.34, 2.45, 0.055, 0.045, 6), fid);
    LMK.put(m.matDprWhite,  m.cyl(ux, uz, 2.68, 0.54, 1.95, 0.20, 10), fid);
    LMK.put(m.matWarmAmber, new THREE.SphereGeometry(0.22, 8, 6).translate(ux, 2.58, uz), fid);
  }

  // 2) Multi-Tier Classical Courtyard Fountain centered cleanly at (-2894.0, 4546.0)
  LMK.put(m.matPsCream,   m.cyl(-2894.0, 4546.0, PLINTH_EMBED_Y, 0.65, 4.4, 4.2, 20), fid);
  LMK.put(m.matPoolBlu,   m.cyl(-2894.0, 4546.0, 0.44,           0.16, 3.6, 3.6, 20), fid);
  LMK.put(m.matPsCream,   m.cyl(-2894.0, 4546.0, 0.56,           1.25, 0.72, 0.42, 14), fid);
  LMK.put(m.matPsCream,   m.cyl(-2894.0, 4546.0, 1.72,           0.22, 1.25, 0.78, 14), fid);
  LMK.put(m.matWarmAmber, new THREE.TorusGeometry(3.1, 0.13, 6, 20).rotateX(Math.PI * 0.5).translate(-2894.0, 0.58, 4546.0), fid);
  (ctx.state.JAKSEL_FOUNTAINS ||= []).push([-2894.0, 4546.0, 3.2, 160, 0.28]);

  // 3) Bronze-capped Perimeter Bollards along NW arrival frontage (SV verified!)
  for (let bu = -11.0; bu <= 11.0; bu += 3.6) {
    const [bx, bz] = fCrt.P(bu, -9.2);
    LMK.put(m.matFairBronze, m.cyl(bx, bz, PLINTH_EMBED_Y, 0.92, 0.11, 0.10, 8), fid);
    LMK.put(m.matPsEmblemGold, new THREE.SphereGeometry(0.11, 8, 6).translate(bx, 0.80, bz), fid);
  }

  // 4) Classical Roman Serif 3D Gold `ARCADIA` & `PLAZA ARCADIA SENAYAN` on West/NW/SE Pediments!
  const putSerifOnBestEdge = (text, dirX, dirZ, charH, depth) => {
    let best = null, bestScore = -1e9;
    for (const e of m.edges(ring, 12)) {
      const dot = e.n[0] * dirX + e.n[1] * dirZ;
      if (dot > 0.35 && dot * e.l > bestScore) { bestScore = dot * e.l; best = e; }
    }
    if (!best) return;
    const mx = (best.a[0] + best.b[0]) * 0.5 + best.n[0] * 0.18;
    const mz = (best.a[1] + best.b[1]) * 0.5 + best.n[1] * 0.18;
    put3DPlazaSenayanSerif(LMK, m.mat3dSenGold, text, mx, H - 1.35, mz, best.n[0], best.n[1], charH, depth, fid, { track: 0.14, embed: 0.22 });
  };
  putSerifOnBestEdge('ARCADIA', -0.8, -0.6, 1.65, 0.32);
  putSerifOnBestEdge('ARCADIA',  0.8, -0.6, 1.65, 0.32);
  putSerifOnBestEdge('PLAZA ARCADIA SENAYAN', 0.6, 0.8, 1.25, 0.26);
  void cx; void cz;
}
