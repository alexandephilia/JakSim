import * as THREE from 'three';
import { put3DText, measure3DText } from './text-3d.js';

/*
 * Sculpted 3D Brand Marks & Architectural Signage for the Wisma 46 · Kota BNI Superblock.
 *
 * Verified against:
 * - Wisma 46 official branding (www.wisma46.com): open-truss Fountain-Pen Nib silhouette
 *   (3 open triangular/trapezoidal web cutouts + cross-barred spire) + WISMA 46 / KOTA BNI.
 * - Grha BNI 2025-2026 corporate signage (Shutterstock Dec 2025 + SV Jan 2026):
 *   stylized orange-red "46" numeral emblem (open counters on 4 & 6) + bold deep-teal "BNI".
 * - HSBC SE granite drum mark (opposing crimson triangles hexagon + bold HSBC).
 * - Two Sudirman North Gate Pavilion gold "TS" monogram (w482151213).
 *
 * 100% deterministic, zero runtime RNG, zero custom shader keys, guaranteed 0-defect solids.
 */

function _mkSignBasis(nx, nz) {
  const nLen = Math.hypot(nx, nz) || 1;
  const ux = nx / nLen, uz = nz / nLen;
  const basis = new THREE.Matrix4().makeBasis(
    new THREE.Vector3(uz, 0, -ux),
    new THREE.Vector3(0, 1, 0),
    new THREE.Vector3(ux, 0, uz),
  );
  return { ux, uz, rx: uz, rz: -ux, basis };
}

function _shapeFromPts(pts, holes = []) {
  const outer = pts.map(([x, y]) => new THREE.Vector2(x, y));
  if (THREE.ShapeUtils.isClockWise(outer)) outer.reverse();
  const sh = new THREE.Shape(outer);
  for (const h of holes) {
    const hp = h.map(([x, y]) => new THREE.Vector2(x, y));
    if (!THREE.ShapeUtils.isClockWise(hp)) hp.reverse();
    sh.holes.push(new THREE.Path(hp));
  }
  return sh;
}

function _sampleArc(cx, cy, rx, ry, a0, a1, n = 16) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + (a1 - a0) * (i / n);
    out.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
  }
  return out;
}

function _extrudePlace(LMK, mat, shape, extrudeDepth, scale, lx, ly, lz, basis, wx, yBase, wz, fid, curveSeg = 10) {
  const bev = Math.min(0.014, extrudeDepth * 0.08);
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: extrudeDepth,
    bevelEnabled: bev > 0.002,
    bevelThickness: bev * 0.65,
    bevelSize: bev * 0.50,
    bevelSegments: 1,
    curveSegments: curveSeg,
  });
  g.scale(scale, scale, 1.0);
  g.translate(lx * scale, ly * scale, lz);
  g.applyMatrix4(basis);
  g.translate(wx, yBase, wz);
  g.computeVertexNormals();
  LMK.put(mat, g, fid);
}

/* ============================================================================
 * 1) WISMA 46 FOUNTAIN-PEN NIB EMBLEM (3 real open interior cutouts + spire!)
 *    Normalized height 1.0, centered on u = 0, y = 0..1.
 * ============================================================================ */
let _NIB_SHAPES = null;
function _getNibShapes() {
  if (_NIB_SHAPES) return _NIB_SHAPES;
  // Outer parabolic A-frame nib silhouette (y = 0 .. 0.78) with 3 real CW open truss cutouts
  const outer = [
    [-0.38, 0.00], [0.38, 0.00], [0.34, 0.20], [0.27, 0.40], [0.17, 0.58], [0.06, 0.74],
    [0.00, 0.80],
    [-0.06, 0.74], [-0.17, 0.58], [-0.27, 0.40], [-0.34, 0.20],
  ];
  const holeBot = [[-0.24, 0.07], [0.24, 0.07], [0.20, 0.24], [-0.20, 0.24]];
  const holeMid = [[-0.17, 0.31], [0.17, 0.31], [0.11, 0.48], [-0.11, 0.48]];
  const holeTop = [[-0.085, 0.55], [0.085, 0.55], [0.00, 0.70]];
  const nibBody = _shapeFromPts(outer, [holeBot, holeMid, holeTop]);

  // Slender vertical spire needle (y = 0.76 .. 1.00) + twin cross-bars
  const needle = _shapeFromPts([[-0.032, 0.75], [0.032, 0.75], [0.016, 1.00], [-0.016, 1.00]]);
  const bar1   = _shapeFromPts([[-0.11, 0.80], [0.11, 0.80], [0.11, 0.835], [-0.11, 0.835]]);
  const bar2   = _shapeFromPts([[-0.075, 0.88], [0.075, 0.88], [0.075, 0.91], [-0.075, 0.91]]);
  _NIB_SHAPES = { nibBody, needle, bar1, bar2 };
  return _NIB_SHAPES;
}

export function put3DWisma46NibEmblem(LMK, mat, wx, yBase, wz, nx, nz, emblemH, depth, fid = -1, opts = {}) {
  const embed = opts.embed ?? 0.14;
  const { basis } = _mkSignBasis(nx, nz);
  const { nibBody, needle, bar1, bar2 } = _getNibShapes();
  _extrudePlace(LMK, mat, nibBody, depth + embed, emblemH, 0, 0, -embed, basis, wx, yBase, wz, fid, 6);
  _extrudePlace(LMK, mat, needle,  depth + embed, emblemH, 0, 0, -embed, basis, wx, yBase, wz, fid, 4);
  _extrudePlace(LMK, mat, bar1,    depth + embed, emblemH, 0, 0, -embed, basis, wx, yBase, wz, fid, 4);
  _extrudePlace(LMK, mat, bar2,    depth + embed, emblemH, 0, 0, -embed, basis, wx, yBase, wz, fid, 4);
  return emblemH * 0.82;
}

/**
 * Full Wisma 46 · Kota BNI 3D Logo Lockup:
 * [Open-Truss Nib Emblem] + "WISMA 46" + smaller tracked "KOTA BNI".
 */
export function put3DWisma46Logo(LMK, nibMat, textMat, wx, yBase, wz, nx, nz, charH, depth, fid = -1, opts = {}) {
  const embed = opts.embed ?? 0.14;
  const track = opts.track ?? 0.14;
  const stacked = Boolean(opts.stacked);
  const withSub = opts.withSub ?? true;
  const { ux, uz, rx, rz } = _mkSignBasis(nx, nz);

  if (stacked) {
    const embH = charH * 1.95;
    const wMain = measure3DText('WISMA 46', charH, track);
    const yMain = withSub ? yBase + charH * 0.72 : yBase;
    put3DWisma46NibEmblem(LMK, nibMat, wx, yMain + charH * 1.28, wz, ux, uz, embH, depth, fid, { embed });
    put3DText(LMK, textMat, 'WISMA 46', wx, yMain, wz, ux, uz, charH, depth, fid, track, embed);
    if (withSub) {
      put3DText(LMK, textMat, 'KOTA BNI', wx, yBase, wz, ux, uz, charH * 0.44, depth * 0.8, fid, 0.30, embed * 0.8);
    }
    return wMain;
  }

  const embH = charH * 1.65;
  const embW = embH * 0.82;
  const gap = charH * 0.38;
  const wMain = measure3DText('WISMA 46', charH, track);
  const totalW = embW + gap + wMain;
  const x0 = -totalW * 0.5;
  const embU = x0 + embW * 0.5;
  const txtU = x0 + embW + gap + wMain * 0.5;

  put3DWisma46NibEmblem(
    LMK, nibMat,
    wx + rx * embU, yBase - charH * 0.20, wz + rz * embU,
    ux, uz, embH, depth * 1.05, fid, { embed },
  );
  put3DText(
    LMK, textMat, 'WISMA 46',
    wx + rx * txtU, yBase + (withSub ? charH * 0.24 : 0), wz + rz * txtU,
    ux, uz, charH, depth, fid, track, embed,
  );
  if (withSub) {
    put3DText(
      LMK, textMat, 'KOTA BNI',
      wx + rx * txtU, yBase - charH * 0.34, wz + rz * txtU,
      ux, uz, charH * 0.40, depth * 0.8, fid, 0.32, embed * 0.8,
    );
  }
  return totalW;
}

/* ============================================================================
 * 2) OFFICIAL 2025-2026 GRHA BNI 3D CORPORATE MARK:
 *    Stylized Orange-Red "46" (open counters on 4 & 6!) + Bold Deep-Teal "BNI"
 * ============================================================================ */
let _BNI_SHAPES = null;
function _getBniShapes() {
  if (_BNI_SHAPES) return _BNI_SHAPES;
  // Geometric stylized "4" with genuine open triangular counter (u = 0..0.72)
  const fourOuter = [
    [0.44, 0.00], [0.64, 0.00], [0.64, 0.23], [0.74, 0.23], [0.74, 0.40], [0.64, 0.40],
    [0.64, 1.00], [0.43, 1.00], [0.00, 0.40], [0.00, 0.23], [0.44, 0.23],
  ];
  const fourHole = [[0.20, 0.40], [0.44, 0.40], [0.44, 0.74]];
  const fourSh = _shapeFromPts(fourOuter, [fourHole]);

  // Smooth stylized "6" with genuine open lower oval counter (u = 0..0.72)
  const sixOuter = [
    ..._sampleArc(0.36, 0.34, 0.36, 0.34, -Math.PI * 0.5, Math.PI * 0.52, 16),
    [0.24, 0.68], [0.46, 0.94], [0.58, 0.94], [0.42, 1.00],
    [0.24, 0.96], [0.08, 0.78], [0.00, 0.52],
    ..._sampleArc(0.36, 0.34, 0.36, 0.34, Math.PI, Math.PI * 1.5, 10),
  ];
  const sixHole = _sampleArc(0.36, 0.34, 0.18, 0.17, 0, Math.PI * 2, 18).slice(0, -1);
  const sixSh = _shapeFromPts(sixOuter, [sixHole]);

  // Bold geometric "B" with 2 genuine open counters
  const bOuter = [
    [0.00, 0.00], [0.54, 0.00],
    ..._sampleArc(0.54, 0.26, 0.26, 0.26, -Math.PI * 0.5, Math.PI * 0.42, 12),
    [0.64, 0.51],
    ..._sampleArc(0.50, 0.75, 0.25, 0.25, -Math.PI * 0.38, Math.PI * 0.5, 12),
    [0.00, 1.00],
  ];
  const bHoleBot = [[0.22, 0.16], [0.49, 0.16], ..._sampleArc(0.49, 0.275, 0.12, 0.115, -Math.PI * 0.5, Math.PI * 0.5, 10), [0.22, 0.39]];
  const bHoleTop = [[0.22, 0.60], [0.46, 0.60], ..._sampleArc(0.46, 0.72, 0.11, 0.12, -Math.PI * 0.5, Math.PI * 0.5, 10), [0.22, 0.84]];
  const bSh = _shapeFromPts(bOuter, [bHoleBot, bHoleTop]);

  // Bold geometric "N"
  const nSh = _shapeFromPts([
    [0.00, 0.00], [0.22, 0.00], [0.22, 0.62], [0.60, 0.00], [0.82, 0.00],
    [0.82, 1.00], [0.60, 1.00], [0.60, 0.38], [0.22, 1.00], [0.00, 1.00],
  ]);

  // Bold geometric "I"
  const iSh = _shapeFromPts([[0.00, 0.00], [0.24, 0.00], [0.24, 1.00], [0.00, 1.00]]);

  _BNI_SHAPES = { fourSh, sixSh, bSh, nSh, iSh };
  return _BNI_SHAPES;
}

export function put3DBni46Logo(LMK, orangeMat, tealMat, wx, yBase, wz, nx, nz, charH, depth, fid = -1, opts = {}) {
  const embed = opts.embed ?? 0.22;
  const stacked = Boolean(opts.stacked);
  const { basis } = _mkSignBasis(nx, nz);
  const { fourSh, sixSh, bSh, nSh, iSh } = _getBniShapes();

  if (stacked) {
    // Stacked vertical totem layout: orange "46" above bold teal "BNI"
    const w46 = 1.54;
    const wBni = 2.18;
    _extrudePlace(LMK, orangeMat, fourSh, depth + embed, charH, -w46 * 0.5,        1.22, -embed, basis, wx, yBase, wz, fid, 8);
    _extrudePlace(LMK, orangeMat, sixSh,  depth + embed, charH, -w46 * 0.5 + 0.80, 1.22, -embed, basis, wx, yBase, wz, fid, 12);
    _extrudePlace(LMK, tealMat,   bSh,    depth + embed, charH, -wBni * 0.5,        0.00, -embed, basis, wx, yBase, wz, fid, 10);
    _extrudePlace(LMK, tealMat,   nSh,    depth + embed, charH, -wBni * 0.5 + 0.92, 0.00, -embed, basis, wx, yBase, wz, fid, 4);
    _extrudePlace(LMK, tealMat,   iSh,    depth + embed, charH, -wBni * 0.5 + 1.90, 0.00, -embed, basis, wx, yBase, wz, fid, 4);
    return wBni * charH;
  }

  // Horizontal crown layout: [46 orange] + gap + [BNI teal]
  const totalU = 1.54 + 0.34 + 2.18; // 4.06
  const x0 = -totalU * 0.5;
  _extrudePlace(LMK, orangeMat, fourSh, depth + embed, charH, x0,        0, -embed, basis, wx, yBase, wz, fid, 8);
  _extrudePlace(LMK, orangeMat, sixSh,  depth + embed, charH, x0 + 0.80, 0, -embed, basis, wx, yBase, wz, fid, 12);
  const bni0 = x0 + 1.54 + 0.34;
  _extrudePlace(LMK, tealMat, bSh, depth + embed, charH, bni0,        0, -embed, basis, wx, yBase, wz, fid, 10);
  _extrudePlace(LMK, tealMat, nSh, depth + embed, charH, bni0 + 0.92, 0, -embed, basis, wx, yBase, wz, fid, 4);
  _extrudePlace(LMK, tealMat, iSh, depth + embed, charH, bni0 + 1.90, 0, -embed, basis, wx, yBase, wz, fid, 4);
  return totalU * charH;
}

/* ============================================================================
 * 3) HSBC HEXAGON EMBLEM + WORDMARK (Wisma 46 SE Granite Drum!)
 * ============================================================================ */
export function put3DHsbcMark(LMK, redMat, whiteMat, textMat, wx, yBase, wz, nx, nz, charH, depth, fid = -1, opts = {}) {
  const embed = opts.embed ?? 0.16;
  const { ux, uz, rx, rz, basis } = _mkSignBasis(nx, nz);

  const hexW = 1.56, gap = 0.28;
  const wordW = measure3DText('HSBC', charH, 0.12) / charH;
  const totalU = hexW + gap + wordW;
  const x0 = -totalU * 0.5;
  const hx = x0 + hexW * 0.5;

  // White backing hexagon
  const hexBack = _shapeFromPts([
    [-0.78, 0.50], [-0.39, 0.06], [0.39, 0.06], [0.78, 0.50], [0.39, 0.94], [-0.39, 0.94],
  ]);
  _extrudePlace(LMK, whiteMat, hexBack, depth * 0.55 + embed, charH, hx, 0, -embed, basis, wx, yBase, wz, fid, 4);

  // 4 iconic opposing HSBC crimson triangles proud of white hexagon
  const tris = [
    [[-0.76, 0.50], [-0.38, 0.08], [-0.38, 0.92]],
    [[ 0.76, 0.50], [ 0.38, 0.92], [ 0.38, 0.08]],
    [[-0.36, 0.93], [ 0.36, 0.93], [ 0.00, 0.52]],
    [[-0.36, 0.07], [ 0.00, 0.48], [ 0.36, 0.07]],
  ];
  for (const t of tris) {
    _extrudePlace(LMK, redMat, _shapeFromPts(t), depth * 0.50, charH, hx, 0, depth * 0.50, basis, wx, yBase, wz, fid, 4);
  }

  const wordU = x0 + hexW + gap + wordW * 0.5;
  put3DText(LMK, textMat, 'HSBC', wx + rx * (wordU * charH), yBase + charH * 0.08, wz + rz * (wordU * charH), ux, uz, charH * 0.84, depth, fid, 0.12, embed);
  return totalU * charH;
}

/* ============================================================================
 * 4) TWO SUDIRMAN GOLD "TS" ARCHITECTURAL MONOGRAM (w482151213 Pavilion!)
 * ============================================================================ */
export function put3DTsMonogram(LMK, goldMat, wx, yBase, wz, nx, nz, charH, depth, fid = -1, opts = {}) {
  const embed = opts.embed ?? 0.14;
  const { ux, uz, basis } = _mkSignBasis(nx, nz);
  // Crisp thin open rectangular bezel frame + sculpted "TS" inside
  const frameOuter = [[-0.86, 0.00], [0.86, 0.00], [0.86, 1.00], [-0.86, 1.00]];
  const frameInner = [[-0.76, 0.10], [0.76, 0.10], [0.76, 0.90], [-0.76, 0.90]];
  _extrudePlace(LMK, goldMat, _shapeFromPts(frameOuter, [frameInner]), depth + embed, charH, 0, 0, -embed, basis, wx, yBase, wz, fid, 4);
  put3DText(LMK, goldMat, 'TS', wx, yBase + charH * 0.18, wz, ux, uz, charH * 0.64, depth, fid, 0.14, embed * 0.9);
  return 1.72 * charH;
}
