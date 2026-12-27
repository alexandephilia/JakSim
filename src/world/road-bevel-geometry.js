/**
 * Global Road Bevel, Chamfered Kerb, Rounded Bullnose & Cross-Road Split Geometry Engine
 * (`src/world/road-bevel-geometry.js`).
 *
 * Pure ES Module — Zero Three.js dependency, Zero `Math.random()`, Zero new shader `patch()` keys.
 *
 * Permanently eliminates raw 90-degree square butt-ends (`kotak patahan kasar`), dropped sharp-bend
 * curb gaps, and sidewalk/kanstin slabs poking into intersecting carriageways & TransJakarta Busways:
 *   1. True 45-degree chamfered bevel profile on all 3D kanstin kerbs and embossed sidewalk decks.
 *   2. 5-segment rounded elliptical bullnose + sloped dropped-curb apron end-caps at EVERY
 *      non-collinear road termination and every cross-road / Busway split boundary.
 *   3. Smooth miter clamping on sharp inner bends (zero dropped `continue` curve holes).
 *   4. Per-substep cross-road & Busway keepout splitting so raised decks & kanstin NEVER protrude
 *      into perpendicular intersections, turn mouths, or Busway lanes.
 */

export const ROAD_CURVE_DEFAULTS = Object.freeze({
  desktopMaxSteps: 10,
  desktopMaxStepAngle: 0.085, // ~4.87 deg max chord bend -> silky C1 curves
  mobileMaxSteps: 5,
  mobileMaxStepAngle: 0.16,
  minAngle: 0.08,             // ~4.6 deg
  radiusMul: 1.25,            // preserve exact corridor clearance envelope while 2x smoother
  junctionArcStepsDesktop: 8,
  junctionArcStepsMobile: 3,
  bullnoseSegments: 4,
  bevelWidthM: 0.045,
  bevelHeightM: 0.032,
});

/**
 * Clamp a vertex miter normal `(nx, nz)` smoothly so sharp inner bends never fold or spike,
 * allowing continuous curved kerbs without dropping whole segments (`continue`).
 */
export function clampMiterNormal(nx, nz, maxLen = 1.32) {
  const len = Math.hypot(nx, nz);
  if (len < 1e-6) return [1, 0];
  if (len <= maxLen) return [nx, nz];
  const s = maxLen / len;
  return [nx * s, nz * s];
}

/**
 * Emit one chamfered/beveled curb or embossed sidewalk quad strip between cross-section A and B.
 * Supports geometry-packed profiles while preserving crisp 45-degree specular chamfer normals:
 *   - 'full' (default, 5 quads): flat top + 45-deg inner bevel + inner riser + 45-deg outer bevel + outer riser
 *   - 'kanstin' (4 quads): flat top + 45-deg road-facing bevel + road-facing riser + outer sloped face
 *   - 'sidewalk_behind_kanstin' (3 quads): flat top + 45-deg outer bevel + outer riser (inner buried behind kanstin)
 *   - 'alley' (3 quads): 45-deg chamfered road-facing kerb face + flat crown + 45-deg chamfered outer kerb face
 */
export function pushBeveledStrip(
  b, pushQ, sd,
  aIx, aIz, bIx, bIz,
  aOx, aOz, bOx, bOz,
  yTop, yRoadBase, yOuterBase,
  inNx, inNz, outNx, outNz,
  cTop, cGut, cOuter,
  opts = null
) {
  const wA = Math.hypot(aOx - aIx, aOz - aIz);
  const wB = Math.hypot(bOx - bIx, bOz - bIz);
  const minW = Math.min(wA, wB);
  const hIn = Math.max(0.02, yTop - yRoadBase);
  const bevW = Math.min(opts?.bevelW ?? ROAD_CURVE_DEFAULTS.bevelWidthM, minW * 0.28);
  const bevH = Math.min(opts?.bevelH ?? ROAD_CURVE_DEFAULTS.bevelHeightM, hIn * 0.34);
  const yBev = yTop - bevH;
  const profile = opts?.profile || 'full';

  // Unit vectors across cross-section from inner edge toward outer edge
  const uAx = wA > 1e-5 ? (aOx - aIx) / wA : outNx;
  const uAz = wA > 1e-5 ? (aOz - aIz) / wA : outNz;
  const uBx = wB > 1e-5 ? (bOx - bIx) / wB : outNx;
  const uBz = wB > 1e-5 ? (bOz - bIz) / wB : outNz;

  // Inner bevel top edge (inset from road face by bevW)
  const aBIx = profile === 'sidewalk_behind_kanstin' ? aIx : aIx + uAx * bevW;
  const aBIz = profile === 'sidewalk_behind_kanstin' ? aIz : aIz + uAz * bevW;
  const bBIx = profile === 'sidewalk_behind_kanstin' ? bIx : bIx + uBx * bevW;
  const bBIz = profile === 'sidewalk_behind_kanstin' ? bIz : bIz + uBz * bevW;
  // Outer bevel top edge (inset from outer face by bevW * 0.75)
  const bevOut = profile === 'kanstin' ? 0 : bevW * 0.75;
  const aBOx = aOx - uAx * bevOut, aBOz = aOz - uAz * bevOut;
  const bBOx = bOx - uBx * bevOut, bBOz = bOz - uBz * bevOut;

  // Chamfered 45-degree specular-catching normals
  const nIBx = inNx * 0.7071, nIBy = 0.7071, nIBz = inNz * 0.7071;
  const nOBx = outNx * 0.7071, nOBy = 0.7071, nOBz = outNz * 0.7071;
  const cBev = [
    Math.min(1, cTop[0] * 1.04),
    Math.min(1, cTop[1] * 1.04),
    Math.min(1, cTop[2] * 1.04),
  ];

  if (sd > 0) {
    // 1) Flat top crown
    pushQ(b, aBIx, yTop, aBIz, bBIx, yTop, bBIz, bBOx, yTop, bBOz, aBOx, yTop, aBOz, 0, 1, 0, cTop, cTop);
    if (profile === 'alley') {
      // Trapezoidal 45-degree chamfered alley kerb / compact sidewalk (road-side + outer-side)
      pushQ(b, aIx, yRoadBase, aIz, bIx, yRoadBase, bIz, bBIx, yTop, bBIz, aBIx, yTop, aBIz, nIBx, nIBy, nIBz, cGut, cBev);
      pushQ(b, aBOx, yTop, aBOz, bBOx, yTop, bBOz, bOx, yOuterBase, bOz, aOx, yOuterBase, aOz, nOBx, nOBy, nOBz, cBev, cOuter);
    } else if (profile === 'kanstin') {
      // Sculpted 3-quad chamfered Jakarta kanstin (45-deg road-facing bevel + top + outer face)
      pushQ(b, aIx, yRoadBase, aIz, bIx, yRoadBase, bIz, bBIx, yTop, bBIz, aBIx, yTop, aBIz, nIBx, nIBy, nIBz, cGut, cBev);
      pushQ(b, aOx, yTop, aOz, bOx, yTop, bOz, bOx, yOuterBase, bOz, aOx, yOuterBase, aOz, outNx, 0.14, outNz, cTop, cOuter);
    } else {
      if (profile !== 'sidewalk_behind_kanstin') {
        // 2) 45-degree road-facing bevel chamfer
        pushQ(b, aIx, yBev, aIz, bIx, yBev, bIz, bBIx, yTop, bBIz, aBIx, yTop, aBIz, nIBx, nIBy, nIBz, cBev, cTop);
        // 3) Road-facing vertical riser down to gutter
        pushQ(b, bIx, yBev, bIz, aIx, yBev, aIz, aIx, yRoadBase, aIz, bIx, yRoadBase, bIz, inNx, 0.10, inNz, cTop, cGut);
      }
      // 4) 45-degree outer bevel chamfer
      pushQ(b, aBOx, yTop, aBOz, bBOx, yTop, bBOz, bOx, yBev, bOz, aOx, yBev, aOz, nOBx, nOBy, nOBz, cTop, cBev);
      // 5) Outer vertical riser down to verge
      pushQ(b, aOx, yBev, aOz, bOx, yBev, bOz, bOx, yOuterBase, bOz, aOx, yOuterBase, aOz, outNx, 0.12, outNz, cTop, cOuter);
    }
  } else {
    pushQ(b, bBIx, yTop, bBIz, aBIx, yTop, aBIz, aBOx, yTop, aBOz, bBOx, yTop, bBOz, 0, 1, 0, cTop, cTop);
    if (profile === 'alley') {
      pushQ(b, bIx, yRoadBase, bIz, aIx, yRoadBase, aIz, aBIx, yTop, aBIz, bBIx, yTop, bBIz, nIBx, nIBy, nIBz, cGut, cBev);
      pushQ(b, bBOx, yTop, bBOz, aBOx, yTop, aBOz, aOx, yOuterBase, aOz, bOx, yOuterBase, bOz, nOBx, nOBy, nOBz, cBev, cOuter);
    } else if (profile === 'kanstin') {
      pushQ(b, bIx, yRoadBase, bIz, aIx, yRoadBase, aIz, aBIx, yTop, aBIz, bBIx, yTop, bBIz, nIBx, nIBy, nIBz, cGut, cBev);
      pushQ(b, bOx, yTop, bOz, aOx, yTop, aOz, aOx, yOuterBase, aOz, bOx, yOuterBase, bOz, outNx, 0.14, outNz, cTop, cOuter);
    } else {
      if (profile !== 'sidewalk_behind_kanstin') {
        pushQ(b, bIx, yBev, bIz, aIx, yBev, aIz, aBIx, yTop, aBIz, bBIx, yTop, bBIz, nIBx, nIBy, nIBz, cBev, cTop);
        pushQ(b, aIx, yBev, aIz, bIx, yBev, bIz, bIx, yRoadBase, bIz, aIx, yRoadBase, aIz, inNx, 0.10, inNz, cTop, cGut);
      }
      pushQ(b, bBOx, yTop, bBOz, aBOx, yTop, aBOz, aOx, yBev, aOz, bOx, yBev, bOz, nOBx, nOBy, nOBz, cTop, cBev);
      pushQ(b, bOx, yBev, bOz, aOx, yBev, aOz, aOx, yOuterBase, aOz, bOx, yOuterBase, bOz, outNx, 0.12, outNz, cTop, cOuter);
    }
  }
}

/**
 * Emit a sculpted 5-segment rounded elliptical bullnose + sloped dropped-curb apron end-cap
 * closing the termination of a sidewalk deck or kanstin kerb so ZERO 90-degree square butt-ends exist.
 *
 * `endDir`: +1 for the END of a run (extends forward along +tangent), -1 for the START (extends backward along -tangent).
 */
export function emitRoundedBullnoseEndCap(
  b, pushQ, sd,
  ix, iz, ox, oz,
  tx, tz, endDir,
  yTop, yRoadBase, yOuterBase,
  cTop, cBot,
  opts = null
) {
  const width = Math.hypot(ox - ix, oz - iz);
  if (width < 0.08) return;
  const ux = (ox - ix) / width;
  const uz = (oz - iz) / width;
  const cx = (ix + ox) * 0.5;
  const cz = (iz + oz) * 0.5;
  const halfW = width * 0.5;

  // Forward direction extending OUTWARD from the open end of the curb/sidewalk
  const fx = tx * endDir;
  const fz = tz * endDir;
  const isWideSidewalk = width >= 0.55;
  const capLen = opts?.capLen ?? (isWideSidewalk
    ? Math.min(0.82, Math.max(0.45, width * 0.40))
    : Math.min(0.38, Math.max(0.20, width * 1.05)));
  const yTip = Math.max(yRoadBase + 0.015, yTop - Math.min(0.14, (yTop - yRoadBase) * (isWideSidewalk ? 0.78 : 0.65)));
  const ySkirtBot = Math.min(yRoadBase, yOuterBase);
  const segs = opts?.segments ?? (isWideSidewalk ? ROAD_CURVE_DEFAULTS.bullnoseSegments : 3);

  // Exact handedness of (u, f): determines CCW upward (+Y) and outward perimeter winding for ALL k=1..segs
  const ccw = (uz * fx - ux * fz) >= 0;

  // Fan/strip from baseline center (cx, yTop, cz) to elliptical rounded outer rim sloping gently to yTip
  let prevX = 0, prevZ = 0, prevY = 0, prevNx = 0, prevNz = 0;
  for (let k = 0; k <= segs; k++) {
    // theta goes from -PI/2 (inner road edge) -> 0 (nose tip along +f) -> +PI/2 (outer edge)
    const theta = -Math.PI * 0.5 + (k / segs) * Math.PI;
    const sinT = Math.sin(theta); // -1 at inner, +1 at outer
    const cosT = Math.cos(theta); //  0 at edges, +1 at forward tip
    const rx = cx + ux * (sinT * halfW) + fx * (cosT * capLen);
    const rz = cz + uz * (sinT * halfW) + fz * (cosT * capLen);
    // Smooth eased nose slope from yTop at baseline edges down to yTip at rounded nose tip
    const slopeT = cosT * cosT;
    const ry = yTop + (yTip - yTop) * slopeT;

    // Outward normal on elliptical rim
    let rnx = ux * (sinT / Math.max(0.12, halfW)) + fx * (cosT / Math.max(0.12, capLen));
    let rnz = uz * (sinT / Math.max(0.12, halfW)) + fz * (cosT / Math.max(0.12, capLen));
    const rnl = Math.hypot(rnx, rnz) || 1;
    rnx /= rnl; rnz /= rnl;

    if (k > 0) {
      // Base segment along the back edge (connecting cleanly to the straight bevel run)
      const prevSin = Math.sin(-Math.PI * 0.5 + ((k - 1) / segs) * Math.PI);
      const b0x = cx + ux * (prevSin * halfW);
      const b0z = cz + uz * (prevSin * halfW);
      const b1x = cx + ux * (sinT * halfW);
      const b1z = cz + uz * (sinT * halfW);

      // Sloped top apron normal tilted smoothly forward
      const slopeAng = Math.atan2(yTop - yTip, Math.max(0.15, capLen));
      const topNy = Math.cos(slopeAng);
      const topNf = Math.sin(slopeAng);
      const tnx = (prevNx + rnx) * 0.5 * topNf;
      const tnz = (prevNz + rnz) * 0.5 * topNf;
      const snx = (prevNx + rnx) * 0.5;
      const snz = (prevNz + rnz) * 0.5;

      if (ccw) {
        pushQ(b, b0x, yTop, b0z, b1x, yTop, b1z, rx, ry, rz, prevX, prevY, prevZ, tnx, topNy, tnz, cTop, cTop);
        // Rounded perimeter vertical lip closing down to road/verge base (outward normal)
        pushQ(b, rx, ry, rz, prevX, prevY, prevZ, prevX, ySkirtBot, prevZ, rx, ySkirtBot, rz, snx, 0.16, snz, cTop, cBot);
      } else {
        pushQ(b, b1x, yTop, b1z, b0x, yTop, b0z, prevX, prevY, prevZ, rx, ry, rz, tnx, topNy, tnz, cTop, cTop);
        pushQ(b, prevX, prevY, prevZ, rx, ry, rz, rx, ySkirtBot, rz, prevX, ySkirtBot, prevZ, snx, 0.16, snz, cTop, cBot);
      }
    }

    prevX = rx; prevZ = rz; prevY = ry; prevNx = rnx; prevNz = rnz;
  }
}

/**
 * Pull back the start/end of a straight sidewalk/kerb run INWARD by `capLen` so its sculpted
 * rounded elliptical bullnose end-cap sweeps *inside* the exact run envelope without ever
 * protruding past a cross-road or Busway split boundary (ZERO crushed flat cuts!).
 * Returns `{ startCapLen, endCapLen }`.
 */
export function recessRunEndsForBullnose(run, hwIn, hwOut) {
  const segs = run?.segs;
  if (!segs || !segs.length) return { startCapLen: 0, endCapLen: 0 };
  const width = Math.max(0.1, hwOut - hwIn);
  const isWide = width >= 0.55;
  const targetLen = isWide
    ? Math.min(0.78, Math.max(0.42, width * 0.38))
    : Math.min(0.32, Math.max(0.18, width * 0.95));
  let startCapLen = 0;
  let endCapLen = 0;

  if (run.capStart) {
    const s0 = segs[0];
    const len0 = Math.hypot((s0.bIx + s0.bOx - s0.aIx - s0.aOx) * 0.5, (s0.bIz + s0.bOz - s0.aIz - s0.aOz) * 0.5);
    const maxPull = segs.length === 1 && run.capEnd ? len0 * 0.32 : len0 * 0.45;
    const pull = Math.min(targetLen, maxPull);
    if (pull > 0.08 && len0 > 0.16) {
      const f = pull / len0;
      s0.aIx += (s0.bIx - s0.aIx) * f;
      s0.aIz += (s0.bIz - s0.aIz) * f;
      s0.aOx += (s0.bOx - s0.aOx) * f;
      s0.aOz += (s0.bOz - s0.aOz) * f;
      startCapLen = pull;
    } else {
      startCapLen = Math.min(targetLen, 0.28);
    }
  }

  if (run.capEnd) {
    const s1 = segs[segs.length - 1];
    const len1 = Math.hypot((s1.bIx + s1.bOx - s1.aIx - s1.aOx) * 0.5, (s1.bIz + s1.bOz - s1.aIz - s1.aOz) * 0.5);
    const maxPull = len1 * 0.45;
    const pull = Math.min(targetLen, maxPull);
    if (pull > 0.08 && len1 > 0.16) {
      const f = pull / len1;
      s1.bIx -= (s1.bIx - s1.aIx) * f;
      s1.bIz -= (s1.bIz - s1.aIz) * f;
      s1.bOx -= (s1.bOx - s1.aOx) * f;
      s1.bOz -= (s1.bOz - s1.aOz) * f;
      endCapLen = pull;
    } else {
      endCapLen = Math.min(targetLen, 0.28);
    }
  }

  return { startCapLen, endCapLen };
}

/**
 * Sample a road side cleanly into contiguous, cross-road-free runs so kanstin kerbs & embossed
 * sidewalks NEVER protrude into intersecting carriageways or Busways, and NEVER drop curved bends.
 *
 * Returns array of runs; each run is `{ pts: [{ ix, iz, ox, oz, tx, tz, inNx, inNz, outNx, outNz, sMid }], capStart, capEnd }`.
 */
export function extractBeveledSideRuns(pl, hwIn, hwOut, trimS, trimE, sdi, nOvr, edge, pavedHalfWidthFn, stepM, isBlockedFn = null, colS = false, colE = false, opts = null) {
  const runs = [];
  if (!pl || pl.p.length < 2 || hwOut <= hwIn + 0.04) return runs;
  const sMax = pl.L - trimE;
  if (sMax - trimS < 1.2) return runs;

  const mergeCollinear = opts?.mergeCollinear !== false;
  const bucketFn = opts?.bucketFn || null;
  const minRunLenM = opts?.minRunLenM ?? 1.0;

  const sd = sdi === 0 ? 1 : -1;
  const rawN = nOvr || pl.normals();
  let curPts = null;
  let curLen = 0;
  let curStartClipped = false;
  let accS = 0;

  const flushRun = (capEndFlag) => {
    if (curPts && curPts.length >= 1 && curLen >= minRunLenM) {
      runs.push({ segs: curPts, capStart: curStartClipped || !colS, capEnd: capEndFlag });
    }
    curPts = null;
    curLen = 0;
  };

  for (let i = 0; i < pl.p.length - 1; i++) {
    const p0 = pl.p[i], p1 = pl.p[i + 1];
    const sdx = p1[0] - p0[0], sdz = p1[1] - p0[1];
    const segL = Math.hypot(sdx, sdz);
    const segS0 = accS, segS1 = accS + segL;
    accS = segS1;
    if (segL < 0.15 || segS1 <= trimS || segS0 >= sMax) continue;

    const tA = Math.max(0, (trimS - segS0) / segL);
    const tB = Math.min(1, (sMax - segS0) / segL);
    if (tB - tA < 0.01) continue;

    const tx = sdx / segL, tz = sdz / segL;
    const [n0x, n0z] = clampMiterNormal(rawN[i][0], rawN[i][1], 1.32);
    const [n1x, n1z] = clampMiterNormal(rawN[i + 1][0], rawN[i + 1][1], 1.32);
    const da = edge && pavedHalfWidthFn ? pavedHalfWidthFn(edge, pl, i, sdi) - edge.half : 0;
    const db = edge && pavedHalfWidthFn ? pavedHalfWidthFn(edge, pl, i + 1, sdi) - edge.half : 0;
    const edx = sd * (n1x * db - n0x * da);
    const edz = sd * (n1z * db - n0z * da);
    const inNx = -tz * sd, inNz = tx * sd;
    const outNx = tz * sd, outNz = -tx * sd;

    const spanL = (tB - tA) * segL;
    const nSteps = Math.max(1, Math.min(40, Math.ceil(spanL / stepM)));

    for (let k = 0; k < nSteps; k++) {
      const u0 = tA + (tB - tA) * (k / nSteps);
      const u1 = tA + (tB - tA) * ((k + 1) / nSteps);
      const sMid = segS0 + (u0 + u1) * 0.5 * segL;

      const x0 = p0[0] + n0x * sd * da + (sdx + edx) * u0;
      const z0 = p0[1] + n0z * sd * da + (sdz + edz) * u0;
      const x1 = p0[0] + n0x * sd * da + (sdx + edx) * u1;
      const z1 = p0[1] + n0z * sd * da + (sdz + edz) * u1;

      const nxA = n0x + (n1x - n0x) * u0, nzA = n0z + (n1z - n0z) * u0;
      const nxB = n0x + (n1x - n0x) * u1, nzB = n0z + (n1z - n0z) * u1;

      const aIx = x0 + nxA * sd * hwIn, aIz = z0 + nzA * sd * hwIn;
      const bIx = x1 + nxB * sd * hwIn, bIz = z1 + nzB * sd * hwIn;
      const aOx = x0 + nxA * sd * hwOut, aOz = z0 + nzA * sd * hwOut;
      const bOx = x1 + nxB * sd * hwOut, bOz = z1 + nzB * sd * hwOut;

      // Guard against inverted micro-sliver on extreme hairpin bends
      const stepDx = bIx - aIx, stepDz = bIz - aIz;
      const innerAdv = stepDx * tx + stepDz * tz;
      if (innerAdv <= 0.04) continue;

      const midX = (aIx + bIx + aOx + bOx) * 0.25;
      const midZ = (aIz + bIz + aOz + bOz) * 0.25;
      const blocked = isBlockedFn ? isBlockedFn(midX, midZ, aIx, aIz, bIx, bIz, aOx, aOz, bOx, bOz) : false;

      if (blocked) {
        flushRun(true);
        curStartClipped = true;
        continue;
      }

      const bkt = bucketFn ? bucketFn(sMid) : 0;
      const segStepL = (u1 - u0) * segL;
      curLen += segStepL;
      if (!curPts) curPts = [];
      const prev = curPts.length ? curPts[curPts.length - 1] : null;
      if (
        mergeCollinear && prev && prev.bkt === bkt &&
        (prev.tx * tx + prev.tz * tz) >= 0.9992 &&
        Math.abs(prev.bIx - aIx) < 0.04 && Math.abs(prev.bIz - aIz) < 0.04 &&
        Math.abs(prev.bOx - aOx) < 0.04 && Math.abs(prev.bOz - aOz) < 0.04
      ) {
        prev.bIx = bIx; prev.bIz = bIz;
        prev.bOx = bOx; prev.bOz = bOz;
      } else {
        curPts.push({
          aIx, aIz, bIx, bIz, aOx, aOz, bOx, bOz,
          tx, tz, inNx, inNz, outNx, outNz, sMid, bkt,
        });
      }
    }
  }

  flushRun(!colE);
  return runs;
}
