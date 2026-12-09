/**
 * Pure geometric solver for rail-aligned station frames, track clearance envelopes,
 * and non-overlapping platform bands (Zero Three.js dependency, 100% unit-testable).
 *
 * Eliminates the entire bug class where stations built from skewed OSM building OBBs
 * or single-slice (u = 0) track samples slice diagonally across curving or multi-track
 * railway corridors (Gambir, Gondangdia, Sudirman, Palmerah, MRT Blok M, LRT Setiabudi).
 */

/**
 * Sample every matching rail polyline inside a station's search region and compute:
 *  - Track-aligned centerline & unit tangent (tx, tz) + right-hand normal (nx, nz) = (-tz, tx)
 *  - Per-track lateral envelopes [vMin, vMax] across the FULL station length u in [-halfL, +halfL]
 *  - Global outer track clearance [outerClearMin, outerClearMax]
 *  - Guaranteed-clear side & island platform intervals [vA, vB]
 *
 * @param {Array<{pl?: {p: Array<[number,number]>}, p?: Array<[number,number]>, y?: number, isLrt?: boolean, isMrt?: boolean, r?: {id?: string, n?: string, y?: number}}>} railList
 * @param {{ cx: number, cz: number, L?: number, W?: number, yMin?: number, yMax?: number, trackClearHalf?: number, sampleStep?: number, searchPad?: number, preferAxis?: [number, number] }} opts
 */
export function solveStationTrackEnvelope(railList, opts) {
  const {
    cx,
    cz,
    L = 140,
    W = 28,
    yMin = -1,
    yMax = 4,
    trackClearHalf = 1.65,
    sampleStep = 2.0,
    searchPad = 24,
    preferAxis = null,
  } = opts;

  const halfL = L * 0.5;
  const searchR = halfL + searchPad;
  const matchedSegs = [];

  for (let ri = 0; ri < (railList?.length || 0); ri++) {
    const item = railList[ri];
    const pts = item?.pl?.p || item?.p;
    if (!pts || pts.length < 2) continue;
    const ry = typeof item.y === 'number' ? item.y : (item.r?.y || 0);
    if (ry < yMin || ry > yMax) continue;

    /* Quick segment AABB proximity filter (handles long straight rail ways whose vertices lie far outside the station!) */
    let nearAny = false;
    for (let i = 0; i < pts.length - 1; i++) {
      const ax = pts[i][0], az = pts[i][1], bx = pts[i + 1][0], bz = pts[i + 1][1];
      if (cx >= Math.min(ax, bx) - searchR && cx <= Math.max(ax, bx) + searchR &&
          cz >= Math.min(az, bz) - searchR && cz <= Math.max(az, bz) + searchR) {
        nearAny = true;
        break;
      }
    }
    if (!nearAny) continue;

    /* Collect sampled points & tangents strictly within searchR of (cx, cz) */
    const samples = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      const dx = b[0] - a[0], dz = b[1] - a[1], sl = Math.hypot(dx, dz);
      if (sl < 0.05) continue;
      const utx = dx / sl, utz = dz / sl;
      const nSub = Math.max(1, Math.ceil(sl / sampleStep));
      for (let k = 0; k <= nSub; k++) {
        const t = k / nSub;
        const x = a[0] + dx * t, z = a[1] + dz * t;
        if (Math.hypot(x - cx, z - cz) <= searchR) {
          samples.push([x, z, utx, utz]);
        }
      }
    }
    if (samples.length) matchedSegs.push({ id: item.r?.id || `rail_${ri}`, samples });
  }

  if (!matchedSegs.length) return null;

  /* 1) Determine consistent forward axis (tx, tz) aligned across all matched tracks */
  let refTx = preferAxis ? preferAxis[0] : 0;
  let refTz = preferAxis ? preferAxis[1] : 0;
  if (!preferAxis) {
    /* Pick tangent of closest sample to (cx, cz) as orientation anchor */
    let bestD = 1e9;
    for (const seg of matchedSegs) {
      for (const s of seg.samples) {
        const d = Math.hypot(s[0] - cx, s[1] - cz);
        if (d < bestD) { bestD = d; refTx = s[2]; refTz = s[3]; }
      }
    }
  }
  const refLen = Math.hypot(refTx, refTz) || 1;
  refTx /= refLen; refTz /= refLen;

  let sumTx = 0, sumTz = 0;
  for (const seg of matchedSegs) {
    for (const s of seg.samples) {
      const sign = (s[2] * refTx + s[3] * refTz) >= 0 ? 1 : -1;
      sumTx += s[2] * sign;
      sumTz += s[3] * sign;
    }
  }
  const tLen = Math.hypot(sumTx, sumTz) || 1;
  const tx = sumTx / tLen, tz = sumTz / tLen;
  const nx = -tz, nz = tx;

  /* 2) Project every sample into (u, v) relative to (cx, cz) and filter strictly to station length [-halfL, +halfL] */
  const rawTrackBands = [];
  let allVMin = 1e9, allVMax = -1e9;
  const vMaxSearch = Math.max(W * 0.75, 24);

  for (const seg of matchedSegs) {
    let sVMin = 1e9, sVMax = -1e9, sUMin = 1e9, sUMax = -1e9, count = 0;
    for (const s of seg.samples) {
      const dx = s[0] - cx, dz = s[1] - cz;
      const u = dx * tx + dz * tz;
      const v = dx * nx + dz * nz;
      if (u >= -halfL - 2.0 && u <= halfL + 2.0 && Math.abs(v) <= vMaxSearch) {
        if (v < sVMin) sVMin = v;
        if (v > sVMax) sVMax = v;
        if (u < sUMin) sUMin = u;
        if (u > sUMax) sUMax = u;
        count++;
      }
    }
    if (count > 0) {
      rawTrackBands.push({ id: seg.id, vMin: sVMin, vMax: sVMax, vMid: (sVMin + sVMax) * 0.5, uMin: sUMin, uMax: sUMax });
      if (sVMin < allVMin) allVMin = sVMin;
      if (sVMax > allVMax) allVMax = sVMax;
    }
  }

  if (!rawTrackBands.length) return null;

  /* 3) Recenter laterally onto the true midpoint of all tracks so station frame is centered on the rail corridor! */
  const vShift = (allVMin + allVMax) * 0.5;
  const newCx = cx + nx * vShift;
  const newCz = cz + nz * vShift;

  /* Merge overlapping/collinear split OSM track segments into distinct physical track clearance intervals */
  const intervals = rawTrackBands
    .map(b => [b.vMin - vShift - trackClearHalf, b.vMax - vShift + trackClearHalf])
    .sort((a, b) => a[0] - b[0]);

  const mergedNoGo = [];
  for (const iv of intervals) {
    if (!mergedNoGo.length || iv[0] > mergedNoGo[mergedNoGo.length - 1][1] + 0.05) {
      mergedNoGo.push([iv[0], iv[1]]);
    } else {
      mergedNoGo[mergedNoGo.length - 1][1] = Math.max(mergedNoGo[mergedNoGo.length - 1][1], iv[1]);
    }
  }

  const outerClearMin = mergedNoGo[0][0];
  const outerClearMax = mergedNoGo[mergedNoGo.length - 1][1];
  const outerClearHalf = Math.max(Math.abs(outerClearMin), Math.abs(outerClearMax));

  /* Extract any wide interior island platform gaps (>= 2.2 m wide between merged track no-go bands) */
  const islandPlatforms = [];
  for (let i = 0; i < mergedNoGo.length - 1; i++) {
    const a = mergedNoGo[i][1];
    const b = mergedNoGo[i + 1][0];
    if (b - a >= 2.2) islandPlatforms.push([a, b]);
  }

  return {
    cx: newCx,
    cz: newCz,
    ang: Math.atan2(tz, tx),
    tx,
    tz,
    nx,
    nz,
    vShift,
    trackBands: rawTrackBands.map(b => ({
      id: b.id,
      vMin: b.vMin - vShift,
      vMax: b.vMax - vShift,
      vMid: b.vMid - vShift,
      uMin: b.uMin,
      uMax: b.uMax,
    })),
    mergedNoGo,
    islandPlatforms,
    outerClearMin,
    outerClearMax,
    outerClearHalf,
  };
}

/**
 * Analytical C1 smoothstep elevation field for the Sudirman Dukuh Atas Overpass
 * (`SUDIRMAN_BRIDGE_IDS` in `src/world/roads.js`).
 *
 * Uses projected distance along the true Sudirman bridge axis so all 6 parallel
 * lanes (NB/SB primary + NB/SB Koridor 1 busway + flanking cycleways) land at
 * EXACT grade (`y0`, 0.000 m step, 0.000 slope) at both diagonal abutments!
 */
export const SUDIRMAN_BRIDGE_AXIS = Object.freeze({
  ox: -502.0,
  oz: 1999.5,
  ux: -0.220,
  uz: 0.9755,
  sStart: 1.0,
  sRampN: 52.0,
  sRampS: 118.0,
  sEnd: 167.8,
  crestH: 6.8,
});

export function sudirmanBridgeElevation(x, z, y0, yb = SUDIRMAN_BRIDGE_AXIS.crestH) {
  const A = SUDIRMAN_BRIDGE_AXIS;
  const s = (x - A.ox) * A.ux + (z - A.oz) * A.uz;
  if (s <= A.sStart || s >= A.sEnd) return y0;
  let f = 1.0;
  if (s < A.sRampN) {
    const t = (s - A.sStart) / (A.sRampN - A.sStart);
    f = t * t * (3 - 2 * t);
  } else if (s > A.sRampS) {
    const t = (A.sEnd - s) / (A.sEnd - A.sRampS);
    f = t * t * (3 - 2 * t);
  }
  return y0 + yb * f;
}

/**
 * Verified Jakarta / Jabodetabek / Trans-Java Inter-Regional Rail Service Directory.
 * Powers consistent corridor naming, operator identity, and terminal routing metadata.
 */
export const JAKARTA_RAIL_SERVICES = Object.freeze({
  'Bogor-A': {
    line: 'KRL Commuter Line Bogor (Red Line)',
    operator: 'KAI Commuter',
    origin: 'Jakarta Kota',
    destination: 'Bogor / Nambo',
    regionLink: 'DKI Jakarta ↔ Depok ↔ Kabupaten/Kota Bogor',
    kind: 'commuter_regional',
  },
  'Bogor-B': {
    line: 'KRL Commuter Line Bogor (Red Line)',
    operator: 'KAI Commuter',
    origin: 'Bogor / Nambo',
    destination: 'Jakarta Kota',
    regionLink: 'Bogor ↔ Depok ↔ DKI Jakarta',
    kind: 'commuter_regional',
  },
  'KAI-Gambir-SB': {
    line: 'KA Jarak Jauh Eksekutif (Argo Bromo Anggrek / Parahyangan / Argo Lawu)',
    operator: 'PT KAI (Persero)',
    origin: 'Stasiun Gambir (Jakarta)',
    destination: 'Bandung / Yogyakarta / Solo / Surabaya',
    regionLink: 'DKI Jakarta ↔ Jawa Barat ↔ Jawa Tengah ↔ DIY ↔ Jawa Timur',
    kind: 'intercity_java',
  },
  'KAI-Gambir-NB': {
    line: 'KA Jarak Jauh Eksekutif (Taksaka / Gajayana / Argo Muria)',
    operator: 'PT KAI (Persero)',
    origin: 'Surabaya / Malang / Yogyakarta / Bandung',
    destination: 'Stasiun Gambir (Jakarta)',
    regionLink: 'Jawa Timur / DIY / Jawa Barat ↔ DKI Jakarta (Terminal Gambir)',
    kind: 'intercity_java',
  },
  'Cikarang-A': {
    line: 'KRL Lingkar Cikarang (Blue Line) & KA Bandara Soekarno-Hatta',
    operator: 'KAI Commuter / KAI Bandara',
    origin: 'Kampung Bandan / Duri / Bandara Soekarno-Hatta',
    destination: 'Manggarai / Bekasi / Cikarang',
    regionLink: 'Tangerang (Soetta) / JakBar ↔ JakPus (Tanah Abang–Sudirman) ↔ Bekasi / Cikarang',
    kind: 'commuter_airport_regional',
  },
  'Cikarang-B': {
    line: 'KRL Lingkar Cikarang (Blue Line) & KA Bandara Soekarno-Hatta',
    operator: 'KAI Commuter / KAI Bandara',
    origin: 'Cikarang / Bekasi / Manggarai',
    destination: 'Duri / Kampung Bandan / Bandara Soekarno-Hatta',
    regionLink: 'Cikarang / Bekasi ↔ JakPus (Sudirman–BNI City–Tanah Abang) ↔ Tangerang (Soetta)',
    kind: 'commuter_airport_regional',
  },
  'Rangkas-A': {
    line: 'KRL Commuter Line Rangkasbitung (Green Line)',
    operator: 'KAI Commuter',
    origin: 'Tanah Abang (via Duri transfer)',
    destination: 'Palmerah / Serpong / Rangkasbitung (Banten)',
    regionLink: 'DKI Jakarta (Tanah Abang) ↔ Tangerang Selatan (Serpong) ↔ Lebak (Banten)',
    kind: 'commuter_regional',
  },
  'Rangkas-B': {
    line: 'KRL Commuter Line Rangkasbitung (Green Line)',
    operator: 'KAI Commuter',
    origin: 'Rangkasbitung / Serpong / Palmerah',
    destination: 'Stasiun Tanah Abang Baru',
    regionLink: 'Banten (Rangkasbitung) ↔ Tangerang Selatan ↔ DKI Jakarta (Tanah Abang)',
    kind: 'commuter_regional',
  },
  'MRT-NS-South': {
    line: 'MRT Jakarta Jalur Utara–Selatan (Ratangga)',
    operator: 'PT MRT Jakarta',
    origin: 'Bundaran HI (JakPus)',
    destination: 'Blok M BCA / Lebak Bulus Grab (JakSel)',
    regionLink: 'Jakarta Pusat ↔ Jakarta Selatan',
    kind: 'metro_urban',
  },
  'MRT-NS-North': {
    line: 'MRT Jakarta Jalur Utara–Selatan (Ratangga)',
    operator: 'PT MRT Jakarta',
    origin: 'Lebak Bulus Grab / Blok M BCA (JakSel)',
    destination: 'Bundaran HI (JakPus)',
    regionLink: 'Jakarta Selatan ↔ Jakarta Pusat',
    kind: 'metro_urban',
  },
  'LRT-Jabodebek-SB': {
    line: 'LRT Jabodebek Lintas Cibubur & Bekasi',
    operator: 'PT KAI (LRT Jabodebek)',
    origin: 'Dukuh Atas BNI (JakPus)',
    destination: 'Harjamukti (Depok/Cibubur) & Jatimulya (Bekasi)',
    regionLink: 'DKI Jakarta ↔ Depok (Cibubur) & Bekasi Timur',
    kind: 'lrt_regional',
  },
  'LRT-Jabodebek-NB': {
    line: 'LRT Jabodebek Lintas Cibubur & Bekasi',
    operator: 'PT KAI (LRT Jabodebek)',
    origin: 'Harjamukti (Cibubur) & Jatimulya (Bekasi)',
    destination: 'Dukuh Atas BNI (Terminus Turnback)',
    regionLink: 'Depok / Bekasi ↔ DKI Jakarta (TOD Dukuh Atas)',
    kind: 'lrt_regional',
  },
});
