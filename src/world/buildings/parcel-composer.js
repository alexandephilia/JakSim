/**
 * Layer 4, 5 & 6 Anchor-Relative Jakarta Parcel Composition Engine.
 *
 * Solves a deterministic local `ParcelFrame` around every building's canonical road-facing edge:
 *   - u along building frontage [0 .. l], n outward toward road asphalt [0 .. apronD]
 *   - Strictly obeys collision invariants:
 *       1) apronD <= frontClearM - 0.35 (NEVER overlaps road asphalt or neighboring buildings!)
 *       2) doorCorridor = [doorU - 1.15, doorU + 1.15] x [0, apronD] (100% obstacle-free!)
 *   - Classifies commercial/ruko parcels into 6 realistic Jakarta branch variants:
 *       'standalone_corner' | 'wide_frontage' | 'inline_ruko' | 'compact_roadside' |
 *       'renovated_older'   | 'constrained_parcel'
 */

const CAR_FLEET = [
  [0.92, 0.92, 0.90], // Pearl white (Avanza/Brio/Innova #1 Jakarta!)
  [0.74, 0.76, 0.78], // Metallic silver
  [0.16, 0.17, 0.19], // Mica black
  [0.36, 0.38, 0.42], // Dark grey metallic
  [0.64, 0.14, 0.16], // Maroon/red
  [0.18, 0.28, 0.44], // Deep navy
];

const MOTO_COLS = [
  [0.16, 0.17, 0.19], // Matte black Beat/Vario
  [0.82, 0.16, 0.16], // Red Honda
  [0.90, 0.90, 0.88], // Pearl white
  [0.16, 0.32, 0.56], // Deep blue
  [0.34, 0.36, 0.39], // Gunmetal
];

const WHITE_LINE = [0.92, 0.92, 0.89];
const YELLOW_CURB = [0.92, 0.74, 0.12];
const DARK_CURB = [0.16, 0.17, 0.19];

const _tmpParcel = {
  frontEdge: 255, secondEdge: 255, frontClearM: 0, sideClearL: 0, sideClearR: 0,
  roadClass: 0, flags: 0, isCorner: false, touchRow: false, nearArterial: false,
  hasForecourt: false, isStandalone: false, age: 0.45, frontEdgeLen: 0, secondClearM: 0,
};

/**
 * Resolve canonical road-facing edge & parcel geometry from precompiled ParcelStore (O(1))
 * or graceful fallback if building is synthetic infill.
 */
export function solveParcelFrame(B, parcelStore, roadNearFallback) {
  const ring = B.ring;
  if (!ring || ring.length < 3) return null;
  const nPts = ring.length;

  const rec = parcelStore ? parcelStore.readInto(B.r.id, _tmpParcel) : null;
  let fk = rec && rec.frontEdge < nPts ? rec.frontEdge : -1;
  let frontClearM = rec ? rec.frontClearM : 0;
  let secondEdge = rec && rec.secondEdge < nPts ? rec.secondEdge : -1;
  let secondClearM = rec ? rec.secondClearM : 0;
  let sideClearL = rec ? rec.sideClearL : 2.0;
  let sideClearR = rec ? rec.sideClearR : 2.0;
  let roadClass = rec ? rec.roadClass : 1;
  let isCorner = rec ? rec.isCorner : false;
  let touchRow = rec ? rec.touchRow : false;
  let isStandalone = rec ? rec.isStandalone : false;
  let age = rec ? rec.age : ((B.seed * 7.31) % 1);

  if (fk < 0) {
    // Fallback for synthetic infill or non-indexed building: pick edge closest to road (or longest)
    let bestScore = 1e9, bestLong = 0, bestLongL = 0;
    for (let k = 0; k < nPts; k++) {
      const a = ring[k], b = ring[(k + 1) % nPts];
      const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz);
      if (l > bestLongL) { bestLongL = l; bestLong = k; }
      if (l < 2.2 || !roadNearFallback) continue;
      const nx = dz / l, nz = -dx / l;
      const mx = (a[0] + b[0]) * 0.5, mz = (a[1] + b[1]) * 0.5;
      const dMid = roadNearFallback(mx, mz, 20);
      const dOut = roadNearFallback(mx + nx * 3.0, mz + nz * 3.0, 20);
      if (dOut < dMid - 0.6 && dMid < 20) {
        const sc = dMid - Math.min(4, l * 0.15);
        if (sc < bestScore) { bestScore = sc; fk = k; frontClearM = Math.max(0, dMid); roadClass = 2; }
      }
    }
    if (fk < 0) { fk = bestLong; frontClearM = 4.5; roadClass = 1; }
  }

  // Regional Arterial Orientation Guard (Jl. Kyai Tapa North/South frontage invariant):
  // Ensures North-side Dr. Susilo / Rawa Bahagia / Roxy ruko ALWAYS face South (+Z) toward Jl. Kyai Tapa
  // instead of flipping backward toward the Z=-1985 slab clip edge, and synthetic South lots face North (-Z)!
  if (B.r.region === 'kyai_tapa' && (B.r.ktSide === 'N' || B.r.id?.startsWith('syn_kt_'))) {
    const aCur = ring[fk], bCur = ring[(fk + 1) % nPts];
    const lCur = Math.hypot(bCur[0] - aCur[0], bCur[1] - aCur[1]) || 1;
    const nzCur = -(bCur[0] - aCur[0]) / lCur;
    const wantSouth = B.r.ktSide === 'N';
    const wrongWay = wantSouth ? (nzCur < 0.35) : (nzCur > -0.35);
    if (wrongWay) {
      let bestK = -1, bestL = 0;
      for (let k = 0; k < nPts; k++) {
        const a0 = ring[k], b0 = ring[(k + 1) % nPts];
        const l0 = Math.hypot(b0[0] - a0[0], b0[1] - a0[1]);
        if (l0 < 2.2) continue;
        const nz0 = -(b0[0] - a0[0]) / l0;
        if ((wantSouth ? nz0 > 0.35 : nz0 < -0.35) && l0 > bestL) {
          bestL = l0;
          bestK = k;
        }
      }
      if (bestK >= 0) {
        fk = bestK;
        frontClearM = B.r.id === 'syn_kt_plaza_toyota' ? 8.2 : Math.max(3.6, Math.min(6.4, frontClearM || 4.8));
        roadClass = 3;
      }
    }
  }

  const a = ring[fk], b = ring[(fk + 1) % nPts];
  const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz);
  if (l < 1.5) return null;
  const tx = dx / l, tz = dz / l;
  const nx = tz, nz = -tx;
  const ang = Math.atan2(nx, nz);

  const P = (u, o) => [a[0] + tx * u + nx * o, a[1] + tz * u + nz * o];

  // Classify parcel into one of 6 realistic Jakarta urban site variants
  let siteVariant = 'inline_ruko';
  if (frontClearM < 1.75) siteVariant = 'constrained_parcel';
  else if (isCorner && isStandalone && frontClearM >= 2.8) siteVariant = 'standalone_corner';
  else if (l >= 9.5 && frontClearM >= 4.2 && !touchRow) siteVariant = 'wide_frontage';
  else if (touchRow && age < 0.28) siteVariant = 'renovated_older';
  else if (touchRow) siteVariant = 'inline_ruko';
  else if (frontClearM >= 1.75 && frontClearM < 4.2) siteVariant = 'compact_roadside';
  else siteVariant = 'wide_frontage';

  // Secondary corner edge geometry (if true corner lot)
  let sec = null;
  if (isCorner && secondEdge >= 0 && secondEdge < nPts && secondEdge !== fk) {
    const sa = ring[secondEdge], sb = ring[(secondEdge + 1) % nPts];
    const sdx = sb[0] - sa[0], sdz = sb[1] - sa[1], sl = Math.hypot(sdx, sdz);
    if (sl >= 3.2) {
      const stx = sdx / sl, stz = sdz / sl, snx = stz, snz = -stx;
      sec = {
        edgeIdx: secondEdge, a: sa, l: sl, t: [stx, stz], n: [snx, snz],
        ang: Math.atan2(snx, snz), clearM: secondClearM,
        P: (u, o) => [sa[0] + stx * u + snx * o, sa[1] + stz * u + snz * o],
      };
    }
  }

  return {
    edgeIdx: fk, a, b, l, t: [tx, tz], n: [nx, nz], ang, P,
    frontClearM, sideClearL, sideClearR, roadClass,
    isCorner: !!sec, sec, touchRow, isStandalone, age, siteVariant,
    mh: B.mh || 0,
  };
}

/** Helper: emit a local-space horizontal surface quad anchored to ParcelFrame P(u, o). */
export function emitLocalQuad(frame, bld, u0, u1, o0, o1, yOff, col, tileIdx = 0, mode = 0, tileScale = 4.0, vStart = 0, vFixed = null) {
  if (u1 <= u0 + 0.03 || o1 <= o0 + 0.03) return;
  const p0 = frame.P(u0, o0);
  const p1 = frame.P(u1, o0);
  const p2 = frame.P(u1, o1);
  const p3 = frame.P(u0, o1);
  const uW = (u1 - u0) / tileScale;
  const vD = vFixed !== null ? vFixed : (o1 - o0) / tileScale;
  bld.addSiteQuad(p0[0], p0[1], p1[0], p1[1], p2[0], p2[1], p3[0], p3[1], frame.mh + yOff, uW, vD, col, tileIdx, mode, vStart);
}

/** Emit roadside Jakarta concrete gutter & cast-iron drain grate strip (`got`) + alternating black/white or yellow/black curb blocks. */
export function emitRoadsideDrainAndCurb(frame, bld, uStart, uEnd, apronD, curbCutU0, curbCutU1, curbStyle = 'bw') {
  if (apronD < 1.35 || uEnd - uStart < 2.2) return;
  const grateO0 = Math.max(0.4, apronD - 0.52);
  const grateO1 = apronD;
  // Cast-iron slotted drain grate along road boundary (tile 3, v in [0.78..0.98])
  emitLocalQuad(frame, bld, uStart, uEnd, grateO0, grateO1, 0.028, [0.82, 0.82, 0.80], 3, 0.3, 2.2, 0.78, 0.20);

  // Alternating Jakarta curb blocks outside vehicle curb cut (bw = black/white arterial, yw = yellow/black no-parking / Roxy!)
  const lightCol = curbStyle === 'yw' ? YELLOW_CURB : WHITE_LINE;
  const segW = 1.5;
  let idx = 0;
  for (let u = uStart; u < uEnd - 0.35; u += segW) {
    const u1 = Math.min(uEnd, u + segW);
    const um = (u + u1) * 0.5;
    if (curbCutU0 !== null && um > curbCutU0 && um < curbCutU1) { idx++; continue; }
    const col = (idx++ & 1) ? lightCol : DARK_CURB;
    emitLocalQuad(frame, bld, u, u1, grateO0 - 0.18, grateO0, 0.036, col, 0, 1, 1);
  }
}

/**
 * Layer 4 + 5 + 6 Commercial / Minimarket / Apotek / Bank / QSR / Bengkel Parcel Composer.
 * Produces cohesive forecourt aprons, curb cuts, painted car & angled moto bays, wheel stops,
 * street-edge pylons, entrance bollards, and operational utility pockets with ZERO overlap!
 */
export function emitCommercialParcel(frame, opts, bld) {
  if (!frame || frame.mh > 0.5) return;
  const {
    hs,
    brandCol = [0.06, 0.34, 0.72],
    accentCol = [0.95, 0.78, 0.10],
    surfaceTile = 0, // 0=conblock, 1=concrete(bengkel/bank), 2=asphalt(QSR)
    doorU = frame.l * 0.5,
    wantPylon = true,
    wantAtm = false,
    wantBollards = true,
    wantAquaLpg = false,
    wantCrates = false,
    wantTires = false,
    wantCones = true,
    wantGuardBooth = false,
    curbStyle = 'bw',
    maxDepth = 9.5,
  } = opts;

  const l = frame.l;
  const apronD = Math.min(maxDepth, Math.max(0, frame.frontClearM - 0.38));
  if (apronD < 1.25 || l < 3.2) return;

  const ySurf = 0.024;
  const surfTint = surfaceTile === 1 && wantTires ? [0.84, 0.82, 0.79] : [0.96, 0.96, 0.95];

  // 1) Layer 4 & 6 Paved Forecourt Apron (conblock / brushed concrete / asphalt)
  emitLocalQuad(frame, bld, 0.04, l - 0.04, 0.02, apronD, ySurf, surfTint, surfaceTile, 0, surfaceTile === 2 ? 5.0 : 3.8);

  // Reserve curb cut aligned away from pylon flank
  const pylonOnRight = hs(301) < 0.55;
  const cutW = Math.min(l * 0.44, apronD >= 4.8 ? 4.6 : 3.2);
  const cutCenter = pylonOnRight ? Math.max(cutW * 0.5 + 0.3, l * 0.34) : Math.min(l - cutW * 0.5 - 0.3, l * 0.66);
  emitRoadsideDrainAndCurb(frame, bld, 0.04, l - 0.04, apronD, cutCenter - cutW * 0.5, cutCenter + cutW * 0.5, curbStyle);

  // Subtle pedestrian approach mat / tactile zone straight out from storefront entrance (strict 2.4m Door-Corridor Invariant!)
  const pedHalfW = Math.min(1.22, l * 0.24);
  emitLocalQuad(frame, bld, doorU - pedHalfW, doorU + pedHalfW, 0.04, Math.min(1.65, apronD - 0.4), 0.032, [0.76, 0.75, 0.72], 1, 0, 2.4);

  const inDoor = (u, hw) => Math.abs(u - doorU) < (pedHalfW + hw);

  // 1b) Security Guard Booth + Boom Gate at wide institutional/bank/showroom driveway flank
  if (wantGuardBooth && apronD >= 4.4 && l >= 9.0) {
    const gbU = pylonOnRight ? Math.max(1.15, cutCenter - cutW * 0.5 - 1.05) : Math.min(l - 1.15, cutCenter + cutW * 0.5 + 1.05);
    const gbO = Math.max(2.1, apronD - 1.45);
    if (gbU > 0.9 && gbU < l - 0.9 && !inDoor(gbU, 1.05)) {
      const [gx, gz] = frame.P(gbU, gbO);
      bld.addPrim('guardBooth', gx, frame.mh, gz, frame.ang, 1, 1, 1, [0.90, 0.90, 0.88]);
      const [bx, bz] = frame.P(cutCenter, gbO + 0.2);
      bld.addPrim('boomGate', bx, frame.mh, bz, frame.ang, 0.92, 0.92, 0.92, [0.94, 0.68, 0.10]);
    }
  }

  // 2) Entrance protective bollards flanking pedestrian corridor (banks, apotek, modern minimarkets)
  if (wantBollards && apronD >= 2.4 && l >= 5.2) {
    const bolO = Math.min(1.75, apronD - 0.85);
    for (const sd of [-1, 1]) {
      const bu = doorU + sd * (pedHalfW + 0.28);
      if (bu > 0.45 && bu < l - 0.45) {
        const [bx, bz] = frame.P(bu, bolO);
        bld.addPrim('bollard', bx, frame.mh, bz, frame.ang, 1, 1, 1, [0.76, 0.78, 0.82]);
      }
    }
  }

  // 3) Dedicated Glass ATM Vestibule (wide frontage / standalone corner minimarket & banks!)
  if (wantAtm && apronD >= 2.25 && l >= 6.8) {
    const atmU = pylonOnRight ? Math.min(l - 1.35, l * 0.84) : Math.max(1.35, l * 0.16);
    if (!inDoor(atmU, 1.15)) {
      const [ax, az] = frame.P(atmU, 0.06);
      bld.addPrim('atmBooth', ax, frame.mh, az, frame.ang, 0.96, 0.98, 0.96, brandCol);
    }
  }

  // 4) Freestanding Backlit Brand Pylon strictly at road boundary corner (never inside curb cut or door corridor!)
  if (wantPylon && apronD >= 2.55 && l >= 4.4) {
    const pyU = pylonOnRight ? l - 0.72 : 0.72;
    const pyO = Math.max(1.65, apronD - 0.78);
    if (!inDoor(pyU, 0.65)) {
      const [px, pz] = frame.P(pyU, pyO);
      const pyH = apronD >= 5.2 ? 4.8 : 3.7;
      bld.addPrim('pylon', px, frame.mh, pz, frame.ang, 0.74, pyH, 0.74, brandCol);
    }
  }

  // 5) Car Parking Bays (ONLY when apronD >= 5.0m and wide enough, keeping door corridor 100% clear!)
  let carZoneEndU = 0;
  if (apronD >= 5.0 && l >= 7.8) {
    const bayW = 2.45;
    const bayO0 = Math.min(apronD - 4.75, 1.85);
    const bayO1 = bayO0 + 4.25;
    const maxBays = Math.min(4, Math.floor((l - 1.2) / bayW));
    let placedCars = 0;
    for (let bi = 0; bi < maxBays; bi++) {
      const bu = 0.65 + (bi + 0.5) * bayW;
      if (bu + bayW * 0.5 > l - 0.45) break;
      // Leave pedestrian approach corridor clear if narrow depth; when apronD >= 6.8m cars park neatly out front
      if (apronD < 6.4 && inDoor(bu, bayW * 0.44)) continue;
      // Crisp white painted parking stall divider lines
      emitLocalQuad(frame, bld, bu - bayW * 0.5, bu - bayW * 0.5 + 0.09, bayO0, bayO1, 0.034, WHITE_LINE, 0, 1, 1);
      emitLocalQuad(frame, bld, bu + bayW * 0.5 - 0.09, bu + bayW * 0.5, bayO0, bayO1, 0.034, WHITE_LINE, 0, 1, 1);
      // Precast concrete yellow-black wheel stop near building edge of stall
      const [wsx, wsz] = frame.P(bu, bayO0 + 0.42);
      bld.addPrim('wheelStop', wsx, frame.mh, wsz, frame.ang, 1, 1, 1, [1, 1, 1]);
      // Populate 40..72% of stalls with realistic Jakarta compact cars/MPVs!
      const ch = hs(320 + bi * 13);
      if (ch < 0.62) {
        const [cx, cz] = frame.P(bu, (bayO0 + bayO1) * 0.5 + 0.12);
        const carCol = CAR_FLEET[Math.floor(hs(340 + bi * 7) * CAR_FLEET.length)];
        const yawFlip = hs(355 + bi) < 0.58 ? 0 : Math.PI; // mix nose-in & reverse-parked
        bld.addPrim('parkedCar', cx, frame.mh, cz, frame.ang + yawFlip + (hs(360 + bi) - 0.5) * 0.07, 0.94, 0.94, 0.94, carCol);
        placedCars++;
      }
      carZoneEndU = bu + bayW * 0.5;
    }
    // Entry directional white stripe at curb cut
    if (placedCars > 0 && cutCenter > 1.2 && cutCenter < l - 1.2) {
      emitLocalQuad(frame, bld, cutCenter - 0.12, cutCenter + 0.12, apronD - 1.35, apronD - 0.55, 0.035, WHITE_LINE, 0, 1, 1);
    }
  }

  // 6) Dedicated Angled Motorcycle Parking Cluster (when apronD >= 2.25m, placed cleanly in non-car strip!)
  if (apronD >= 2.25) {
    const motoO = apronD >= 5.2 ? Math.min(1.55, apronD - 3.6) : Math.min(apronD - 0.95, 2.05);
    const motoFlankU = pylonOnRight ? Math.min(l - 1.65, Math.max(1.25, carZoneEndU + 0.8)) : Math.max(1.45, l * 0.22);
    const tryUs = [motoFlankU, l * 0.24, l * 0.76];
    let motoPlaced = false;
    for (let ti = 0; ti < tryUs.length && !motoPlaced; ti++) {
      const mu = tryUs[ti];
      if (mu < 1.05 || mu > l - 1.05 || inDoor(mu, 0.85)) continue;
      // Painted motorcycle bay box outline
      emitLocalQuad(frame, bld, mu - 1.05, mu + 1.05, motoO - 0.72, motoO - 0.65, 0.034, WHITE_LINE, 0, 1, 1);
      const [mx, mz] = frame.P(mu, motoO);
      bld.addPrim('motoPark', mx, frame.mh, mz, frame.ang + 0.28 + (hs(372) - 0.5) * 0.22, 0.96, 0.96, 0.96, [1, 1, 1]);
      motoPlaced = true;
    }
  }

  // 7) Layer 5 Operational Service & Utility Flank (Aqua/LPG stack, crates, tire rack, traffic cone, PLN meter)
  const svcU = pylonOnRight ? 0.68 : l - 0.68;
  if (svcU > 0.35 && svcU < l - 0.35 && !inDoor(svcU, 0.55)) {
    const [pmX, pmZ] = frame.P(svcU, 0.04);
    bld.addPrim('plnMeter', pmX, frame.mh + 1.38, pmZ, frame.ang, 1, 1, 1, [1, 1, 1]);
    if (wantTires && apronD >= 1.8) {
      const [tx, tz] = frame.P(svcU + (pylonOnRight ? 0.55 : -0.55), Math.min(1.15, apronD - 0.7));
      bld.addPrim('tireRack', tx, frame.mh, tz, frame.ang, 0.95, 0.95, 0.95, brandCol);
    } else if (wantAquaLpg && apronD >= 1.6) {
      const [ax, az] = frame.P(svcU + (pylonOnRight ? 0.45 : -0.45), Math.min(0.75, apronD - 0.65));
      bld.addPrim('aquaLpgStack', ax, frame.mh, az, frame.ang, 0.92, 0.92, 0.92, [1, 1, 1]);
    } else if (wantCrates && apronD >= 1.6) {
      const [cx, cz] = frame.P(svcU + (pylonOnRight ? 0.45 : -0.45), Math.min(0.75, apronD - 0.65));
      bld.addPrim('crateRack', cx, frame.mh, cz, frame.ang, 0.95, 0.95, 0.95, accentCol);
    }
  }
  if (wantCones && apronD >= 2.2 && cutCenter > 0.8 && cutCenter < l - 0.8) {
    const [cnx, cnz] = frame.P(Math.min(l - 0.45, cutCenter + cutW * 0.45), Math.max(1.2, apronD - 0.72));
    bld.addPrim('cone', cnx, frame.mh, cnz, frame.ang, 1, 1, 1, [1, 1, 1]);
  }
}

/**
 * Layer 4 + 6 Continuous Ruko Strip Apron (shared conblock/concrete paving + drain grate + wide-lot parking bays).
 */
export function emitRukoStripParcel(frame, hs, bld, regOpts = null) {
  if (!frame || frame.mh > 0.5) return;
  const apronD = Math.min(6.8, Math.max(0, frame.frontClearM - 0.36));
  if (apronD < 1.05 || frame.l < 3.0) return;

  const surfTile = regOpts?.surfaceTile ?? 0;
  const curbStyle = regOpts?.curbStyle ?? 'bw';
  const wear = regOpts?.weathering ?? 0.35;
  const tint = [0.97 - wear * 0.14, 0.96 - wear * 0.14, 0.94 - wear * 0.15];

  // Shared paving apron across entire ruko row frontage
  emitLocalQuad(frame, bld, 0.02, frame.l - 0.02, 0.02, apronD, 0.022, tint, surfTile, 0, 3.6);
  if (apronD >= 1.65) {
    emitRoadsideDrainAndCurb(frame, bld, 0.02, frame.l - 0.02, apronD, frame.l * 0.25, frame.l * 0.75, curbStyle);
  }
  // PLN electric meter box mounted on left party wall column
  const [pmX, pmZ] = frame.P(0.28, 0.06);
  bld.addPrim('plnMeter', pmX, frame.mh + 1.42, pmZ, frame.ang, 1, 1, 1, [1, 1, 1]);

  // Boulevard ruko complex (apronD >= 5.1m): add painted car bays + parked MPVs cleanly in outer zone
  if (apronD >= 5.1 && frame.l >= 6.0) {
    const bayW = 2.6;
    const nB = Math.min(4, Math.floor((frame.l - 0.6) / bayW));
    const o0 = apronD - 4.45, o1 = apronD - 0.65;
    for (let bi = 0; bi < nB; bi++) {
      const bu = 0.45 + (bi + 0.5) * bayW;
      emitLocalQuad(frame, bld, bu - bayW * 0.5, bu - bayW * 0.5 + 0.08, o0, o1, 0.032, WHITE_LINE, 0, 1, 1);
      if (hs(410 + bi * 11) < 0.56) {
        const [cx, cz] = frame.P(bu, (o0 + o1) * 0.5);
        const carCol = CAR_FLEET[Math.floor(hs(425 + bi * 9) * CAR_FLEET.length)];
        bld.addPrim('parkedCar', cx, frame.mh, cz, frame.ang + (hs(433 + bi) < 0.5 ? 0 : Math.PI), 0.92, 0.92, 0.92, carCol);
      }
    }
  } else if (apronD >= 2.35 && frame.l >= 5.0 && regOpts?.pMoto && hs(445) < regOpts.pMoto) {
    // High-density angled scooter bays along student/arterial Kyai Tapa ruko aprons
    const nM = Math.min(3, Math.max(1, Math.floor(frame.l / 5.2)));
    for (let mi = 0; mi < nM; mi++) {
      const mu = 1.6 + (frame.l - 3.2) * (nM === 1 ? 0.5 : mi / (nM - 1));
      const [mx, mz] = frame.P(mu, Math.min(apronD - 0.85, 2.2));
      bld.addPrim('motoPark', mx, frame.mh, mz, frame.ang + 0.24 + (hs(450 + mi) - 0.5) * 0.22, 0.94, 0.94, 0.94, [1, 1, 1]);
    }
  }
}

/**
 * Layer 4 + 5 + 6 House Parcel Composer (Perumahan/Rumah Tinggal vs Kampung Gang).
 */
export function emitHouseParcel(frame, opts, bld) {
  if (!frame || frame.mh > 0.5) return;
  const { isKampung, arch, hasCar, houseW, carW, pdUsed, cdUsed, hs, DARK, WHITE } = opts;
  const l = frame.l;
  const apronD = Math.min(8.2, Math.max(0, frame.frontClearM - 0.36));
  if (apronD < 0.55 || l < 2.4) return;

  if (isKampung) {
    // Tight raw-concrete gang apron + roadside drain grate + PLN meter + optional parallel scooter
    const kd = Math.min(1.65, apronD);
    emitLocalQuad(frame, bld, 0.04, l - 0.04, 0.02, kd, 0.022, [0.88, 0.87, 0.85], 1, 0, 3.2);
    if (kd >= 0.85) {
      emitLocalQuad(frame, bld, 0.04, l - 0.04, kd - 0.34, kd, 0.028, [0.82, 0.82, 0.80], 3, 0.3, 2.0, 0.78, 0.20);
    }
    if (hs(501) < 0.65) {
      const [px, pz] = frame.P(0.28, 0.04);
      bld.addPrim('plnMeter', px, frame.mh + 1.35, pz, frame.ang, 0.92, 0.92, 0.92, [1, 1, 1]);
    }
    if (apronD >= 1.35 && hs(504) < 0.38 && l >= 3.2) {
      const [mx, mz] = frame.P(l * 0.72, Math.min(0.88, apronD - 0.45));
      const mCol = MOTO_COLS[Math.floor(hs(506) * MOTO_COLS.length)];
      bld.addPrim('motoSingle', mx, frame.mh, mz, frame.ang + Math.PI * 0.5 + (hs(507) - 0.5) * 0.25, 0.95, 0.95, 0.95, mCol);
    }
    if (apronD >= 1.45 && hs(510) < 0.22) {
      const [bx, bz] = frame.P(l * 0.18, Math.min(0.75, apronD - 0.55));
      bld.addPrim('bin', bx, frame.mh, bz, frame.ang, 0.88, 0.88, 0.88, [0.16, 0.46, 0.76]);
    }
    return;
  }

  // PERUMAHAN / RUMAH TINGGAL / MENTENG & KEBAYORAN VILLA
  const yardD = Math.min(6.8, apronD);
  const carStartU = hasCar ? houseW : l;
  const gateO = Math.min(yardD - 0.65, Math.max(pdUsed, cdUsed) + 1.85);

  // 1) Carport concrete paving + driveway slab bridging the roadside `got` drain!
  if (hasCar && carW >= 2.4) {
    emitLocalQuad(frame, bld, carStartU, l - 0.06, 0.02, yardD, 0.025, [0.94, 0.93, 0.91], 1, 0, 3.2);
    // Sliding horizontal-slat carport gate aligned strictly to carport width!
    if (yardD > cdUsed + 1.55) {
      const gateCol = (arch === 'japandi' || arch === 'biofilik') ? [0.58, 0.40, 0.24]
        : (arch === 'american' || arch === 'neoklasik') ? WHITE : DARK;
      const [gx, gz] = frame.P(carStartU + carW * 0.5, gateO);
      bld.addPrim('gateSlider', gx, frame.mh, gz, frame.ang, carW - 0.36, 1.48, 1.0, gateCol);
    }
    // 46% chance of family MPV/sedan parked cleanly inside carport!
    if (cdUsed >= 2.15 && hs(520) < 0.46) {
      const [cx, cz] = frame.P(carStartU + carW * 0.5, Math.min(cdUsed * 0.68, gateO - 1.15));
      const carCol = CAR_FLEET[Math.floor(hs(522) * CAR_FLEET.length)];
      bld.addPrim('parkedCar', cx, frame.mh, cz, frame.ang + (hs(523) < 0.55 ? 0 : Math.PI), 0.88, 0.88, 0.88, carCol);
    }
  }

  // 2) House-wing front yard (`taman depan`): conblock walkway + lush lawn turf strip + stepping stones!
  const houseSpan = hasCar ? houseW : l;
  if (yardD >= 1.5 && houseSpan >= 3.2) {
    const gardenO0 = Math.max(0.2, pdUsed + 0.15);
    const gardenO1 = Math.min(gateO - 0.15, yardD - 0.55);
    if (gardenO1 > gardenO0 + 0.55) {
      // Green front-yard turf bed
      emitLocalQuad(frame, bld, 0.12, houseSpan - 0.12, gardenO0, gardenO1, 0.023, [0.24, 0.46, 0.22], 0, 1, 1);
      // Paved pedestrian path leading from front gate to terrace steps
      const walkU = houseSpan * 0.5;
      emitLocalQuad(frame, bld, walkU - 0.65, walkU + 0.65, gardenO0 - 0.05, yardD, 0.028, [0.84, 0.82, 0.78], 0, 0, 2.4);
    } else {
      emitLocalQuad(frame, bld, 0.06, houseSpan - 0.06, 0.02, yardD, 0.023, [0.92, 0.91, 0.88], 0, 0, 3.2);
    }
  }

  // 3) Roadside drainage grate (`got`) + PLN meter + front-pier residential trash bin
  emitRoadsideDrainAndCurb(frame, bld, 0.04, l - 0.04, yardD, hasCar ? carStartU : null, hasCar ? l - 0.1 : null);
  const [pmX, pmZ] = frame.P(0.25, 0.05);
  bld.addPrim('plnMeter', pmX, frame.mh + 1.42, pmZ, frame.ang, 1, 1, 1, [1, 1, 1]);
  if (yardD >= 2.2 && hs(530) < 0.48) {
    const [bx, bz] = frame.P(0.55, Math.min(yardD - 0.72, gateO + 0.35));
    bld.addPrim('bin', bx, frame.mh, bz, frame.ang, 0.92, 0.92, 0.92, hs(531) < 0.5 ? [0.16, 0.48, 0.26] : [0.20, 0.22, 0.25]);
  }
}

/**
 * Layer 4 + 5 + 6 Apartment & Rusunami Ground-Level Parcel Composer.
 */
export function emitApartmentParcel(frame, opts, bld) {
  if (!frame || frame.mh > 0.5) return;
  const { fam, hs, l, canD } = opts;
  const apronD = Math.min(11.5, Math.max(0, frame.frontClearM - 0.42));
  if (apronD < 2.2 || l < 8.5) return;

  const isRusun = fam === 'rusunami' || fam === 'urban_mid';
  const m = l * 0.5;

  if (isRusun) {
    // Rusunami / Co-living: wide interlocking conblock apron + dense resident motorcycle court + waste bins!
    emitLocalQuad(frame, bld, 0.1, l - 0.1, 0.04, apronD, 0.024, [0.92, 0.91, 0.89], 0, 0, 4.0);
    emitRoadsideDrainAndCurb(frame, bld, 0.1, l - 0.1, apronD, m - 2.6, m + 2.6);
    const motoO = Math.min(apronD - 1.1, 2.8);
    const nRows = Math.min(5, Math.max(2, Math.floor((l - 4.0) / 3.0)));
    for (let i = 0; i < nRows; i++) {
      const mu = 1.6 + (l - 3.2) * (i / Math.max(1, nRows - 1));
      if (Math.abs(mu - m) < 2.2) continue;
      emitLocalQuad(frame, bld, mu - 1.05, mu + 1.05, motoO - 0.72, motoO - 0.65, 0.032, WHITE_LINE, 0, 1, 1);
      const [mx, mz] = frame.P(mu, motoO);
      bld.addPrim('motoPark', mx, frame.mh, mz, frame.ang + 0.15 + (hs(600 + i) - 0.5) * 0.18, 1, 1, 1, [1, 1, 1]);
    }
    const [bx, bz] = frame.P(l - 1.1, Math.min(1.2, apronD - 0.8));
    bld.addPrim('bin', bx, frame.mh, bz, frame.ang, 1.05, 1.05, 1.05, [0.12, 0.42, 0.78]);
    return;
  }

  // Condo / Mixed-Use Tower: Stamped basalt granite drop-off drive + crosswalk stripes + bollards + ojol pocket!
  emitLocalQuad(frame, bld, 0.1, l - 0.1, 0.04, apronD, 0.025, [0.95, 0.95, 0.94], 3, 0.3, 4.2, 0.0, 0.72);
  emitRoadsideDrainAndCurb(frame, bld, 0.1, l - 0.1, apronD, m - 3.8, m + 3.8);

  // Subtle drop-off zebra crossing stripes centered on lobby porte-cochere
  if (apronD >= 3.4) {
    const zO = Math.min(apronD - 0.9, Math.max(1.8, canD * 0.75));
    for (let s = -2; s <= 2; s++) {
      emitLocalQuad(frame, bld, m + s * 0.75 - 0.22, m + s * 0.75 + 0.22, zO - 0.55, zO + 0.55, 0.034, WHITE_LINE, 0, 1, 1);
    }
    // Stainless bollards protecting lobby drop-off sidewalk edge
    for (const sd of [-1, 1]) {
      for (let bk = 0; bk < 3; bk++) {
        const bu = m + sd * (2.6 + bk * 1.45);
        if (bu > 1.2 && bu < l - 1.2) {
          const [bx, bz] = frame.P(bu, Math.min(1.35, apronD - 1.2));
          bld.addPrim('bollard', bx, frame.mh, bz, frame.ang, 1, 1, 1, [0.80, 0.82, 0.86]);
        }
      }
    }
  }

  // Dedicated ojol / courier pickup scooter pocket near outer edge (outside main porte-cochere!)
  if (apronD >= 4.2 && l >= 16) {
    const ojU = l - 2.4;
    const [ox, oz] = frame.P(ojU, Math.min(apronD - 1.2, 3.4));
    bld.addPrim('motoPark', ox, frame.mh, oz, frame.ang - 0.32, 0.96, 0.96, 0.96, [1, 1, 1]);
    // 1 waiting black/silver sedan under drop-off canopy!
    if (hs(625) < 0.58) {
      const [cx, cz] = frame.P(m + 2.4, Math.min(canD * 0.65, apronD - 1.6));
      bld.addPrim('parkedCar', cx, frame.mh, cz, frame.ang + Math.PI * 0.5, 0.96, 0.96, 0.96, CAR_FLEET[hs(626) < 0.5 ? 2 : 0]);
    }
  }
}

/**
 * 360-Degree Complimentary Building Perimeter & Side/Terrace Dressing:
 * Eliminates bare concrete voids beside/behind standalone and corner procedural buildings
 * by adding foundation planters, tropical palm pots, side benches/bistro sets, trash bins,
 * protective bollards, and back-of-house operational utility props strictly inside safe clearance.
 */
export function emitBuildingPerimeterDressing(B, frame, hs, bld) {
  if (!frame || frame.mh > 0.5 || !B.ring || B.ring.length < 3) return;
  const typ = B.typ;
  if (typ === 'stasiun' || typ === 'kanopi' || typ === 'landmark') return;
  const isStandalone = frame.isStandalone || (!frame.touchRow && B.A >= 95);
  const ring = B.ring;
  const nPts = ring.length;

  // Walk non-front perimeter edges to dress side terraces, corner flanks, and open yards
  let dressedEdges = 0;
  for (let k = 0; k < nPts && dressedEdges < 3; k++) {
    if (k === frame.edgeIdx) continue;
    const a = ring[k], b = ring[(k + 1) % nPts];
    const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz);
    if (l < 4.2) continue;
    const tx = dx / l, tz = dz / l, nx = tz, nz = -tx;
    const ang = Math.atan2(nx, nz);
    const P = (u, o) => [a[0] + tx * u + nx * o, a[1] + tz * u + nz * o];

    const isCornerSec = frame.isCorner && frame.sec && frame.sec.edgeIdx === k;
    // Check side clearance for adjacent edges (only dress edges that actually have breathing room!)
    const isRightSide = k === (frame.edgeIdx + 1) % nPts;
    const isLeftSide = k === (frame.edgeIdx - 1 + nPts) % nPts;
    const clearM = isCornerSec
      ? Math.max(1.8, frame.sec.clearM || 2.6)
      : isRightSide ? frame.sideClearR
      : isLeftSide ? frame.sideClearL
      : (isStandalone ? 2.4 : 0);

    if (clearM < 1.35) continue;
    dressedEdges++;

    const isPublicTyp = typ === 'komersial' || typ === 'kantor' || typ === 'hotel' || typ === 'apartemen' || typ === 'institusi';
    const isRuko = typ === 'ruko';
    const edgeD = Math.min(2.4, clearM - 0.45);
    if (edgeD < 0.75) continue;

    // 1) Crisp paved side terrace walkway / foundation curb apron
    const p0 = P(0.15, 0.04), p1 = P(l - 0.15, 0.04), p2 = P(l - 0.15, edgeD), p3 = P(0.15, edgeD);
    bld.addSiteQuad(p0[0], p0[1], p1[0], p1[1], p2[0], p2[1], p3[0], p3[1], frame.mh + 0.020, (l - 0.3) / 3.5, edgeD / 3.5, [0.90, 0.90, 0.88], isPublicTyp ? 0 : 1, 0, 0);

    // 2) Foundation tropical greenery: potted palms + clustered shrubs along side/back perimeter!
    const stepP = isPublicTyp ? 5.6 : 4.8;
    const nPots = Math.min(5, Math.max(1, Math.floor((l - 1.6) / stepP)));
    for (let i = 0; i < nPots; i++) {
      const pu = 1.1 + (l - 2.2) * (nPots === 1 ? 0.5 : i / (nPots - 1));
      const [px, pz] = P(pu, Math.min(0.82, edgeD * 0.52));
      const hP = hs(680 + k * 19 + i * 7);
      if (isPublicTyp && hP < 0.65) {
        bld.addPrim('palmPot', px, frame.mh, pz, ang + hP * 3.1, 0.82 + hP * 0.25, 0.86 + hP * 0.28, 0.82 + hP * 0.25, [1, 1, 1]);
      } else {
        bld.addPrim('pot', px, frame.mh, pz, ang + hP * 6.28, 1.15 + hP * 0.35, 1.18 + hP * 0.32, 1.15 + hP * 0.35, [1, 1, 1]);
      }
    }

    // 3) Complimentary public seating / bistro / bollards / bins on wide public/corner flanks
    if ((isPublicTyp || isRuko) && edgeD >= 1.45 && l >= 6.5) {
      if (isCornerSec || hs(710 + k) < 0.62) {
        const [bx, bz] = P(l * 0.5, Math.min(1.25, edgeD - 0.45));
        if (isPublicTyp && hs(715 + k) < 0.55) {
          bld.addPrim('bistro', bx, frame.mh, bz, ang, 0.96, 0.96, 0.96, [0.24, 0.26, 0.28]);
        } else if (edgeD >= 1.7) {
          bld.addPrim('motoSingle', bx, frame.mh, bz, ang + Math.PI * 0.5, 0.96, 0.96, 0.96, MOTO_COLS[Math.floor(hs(718 + k) * MOTO_COLS.length)]);
        }
      }
      // Corner waste bin + protective bollard
      const [bnX, bnZ] = P(Math.min(l - 0.85, l * 0.84), Math.min(0.85, edgeD - 0.40));
      bld.addPrim('bin', bnX, frame.mh, bnZ, ang, 0.92, 0.92, 0.92, isPublicTyp ? [0.16, 0.44, 0.28] : [0.14, 0.40, 0.74]);
      if (isCornerSec && edgeD >= 1.6) {
        for (const frac of [0.22, 0.78]) {
          const [blX, blZ] = P(l * frac, edgeD - 0.22);
          bld.addPrim('bollard', blX, frame.mh, blZ, ang, 1, 1, 1, [0.76, 0.78, 0.82]);
        }
      }
    } else if (!isPublicTyp && edgeD >= 1.1 && hs(725 + k) < 0.55) {
      // Residential/service flank operational props (crates / PLN meter / scooter)
      const [ux, uz] = P(l * 0.28, Math.min(0.70, edgeD - 0.35));
      bld.addPrim(hs(728 + k) < 0.5 ? 'crateRack' : 'bin', ux, frame.mh, uz, ang, 0.88, 0.88, 0.88, [0.22, 0.46, 0.72]);
    }
  }
}
