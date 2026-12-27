/**
 * Unified Road Corridor Ownership & Semantic Lateral Deduplication.
 *
 * Eliminates the two systemic causes of road/sidewalk Z-fighting and GPU overdraw city-wide:
 *   1) Parallel OSM ways whose rendered widths overlap laterally (1,223 asphalt pairs + 840 sidewalk pairs):
 *      computes per-vertex asymmetric half-widths [hwPos, hwNeg] so adjacent carriageways meet at a single
 *      clean seam, mutes inner edge stripes & inner kanstin curbs (vRoad.z bits 512 / 1024), and suppresses
 *      redundant inner procedural sidewalks/curb-skirts.
 *   2) Fragmented Stage-0 vs Stage-1 ownership: declarative corridor claims let Stage-0 `roads.js` skip
 *      emitting procedural sidewalks (`Bw`), curb skirts (`emitSkirtPair`), or stray raw footways where
 *      Stage-1 landmark modules own the ground surface.
 *
 * Pure deterministic JS (zero Three.js, zero Math.random).
 */

const CELL_SZ = 40;
const PARALLEL_COS_MIN = 0.85;
const MIN_SEG_LEN = 2.0;

/**
 * Declarative precincts where Stage-1 landmarks own the sidewalks/plazas or curated lawns.
 * Checked in Stage-0 `roads.js` BEFORE emitting `Bw` sidewalks or `emitSkirtPair` curbs.
 */
export const CORRIDOR_OWNERSHIP_RECTS = Object.freeze([
  // Podomoro City / Mall Taman Anggrek / Central Park / Tribeca (custom sidewalks, planters & lawns owned by Stage-1)
  { id: 'podomoro_mta_cp', x0: -4295, x1: -3910, z0: -1020, z1: -505, suppressSidewalk: true, suppressRawFootway: false },
  // Taman Majapahit & Jl. Majapahit raised medians (owned by majapahit-island-park.js)
  { id: 'majapahit_corridor', x0: -780, x1: -485, z0: -1762, z1: -1300, suppressSidewalk: false, suppressInnerMedian: true },
]);

/**
 * Evaluate declarative ownership claims for a road polyline at its midpoint.
 */
export function getCorridorOwnership(r, midPt, foot) {
  let suppressSidewalk = false;
  let suppressFootway = false;
  if (midPt) {
    const mx = midPt[0], mz = midPt[1];
    for (let i = 0; i < CORRIDOR_OWNERSHIP_RECTS.length; i++) {
      const b = CORRIDOR_OWNERSHIP_RECTS[i];
      if (mx >= b.x0 && mx <= b.x1 && mz >= b.z0 && mz <= b.z1) {
        if (b.suppressSidewalk && (r.c === 'service' || r.c === 'unclassified' || r.c === 'residential')) {
          suppressSidewalk = true;
        }
        if (foot && b.suppressRawFootway) suppressFootway = true;
      }
    }
  }
  return { suppressSidewalk, suppressFootway };
}

/**
 * Solve city-wide lateral deduplication for all ground drivable roads in `roadPrep`.
 *
 * Returns a Map<itemIndex, {
 *   asym: [Float32Array, Float32Array] | null,  // [hwPos (+n), hwNeg (-n)] per vertex when clamped
 *   mutePos: boolean,                           // mute +n outer white stripe & kanstin (bit 1024)
 *   muteNeg: boolean,                           // mute -n outer white stripe & kanstin (bit 512)
 *   suppressSwPos: boolean,                     // suppress procedural sidewalk & curb on +n side
 *   suppressSwNeg: boolean,                     // suppress procedural sidewalk & curb on -n side
 *   clampedVerts: number,
 * }> plus aggregate stats.
 */
export function solveCorridorLateralDedupe(roadPrep, opts = {}) {
  const swExtra = opts.swExtra ?? 4.2;
  const seamGap = opts.seamGap ?? 0.02;
  const minKeepRatio = opts.minKeepRatio ?? 0.48;
  const grid = new Map();
  const segs = [];

  // 1. Index all ground drivable road segments into a 40 m spatial hash.
  for (let ri = 0; ri < roadPrep.length; ri++) {
    const it = roadPrep[ri];
    if (!it || it.yb || it.foot || it.r?.underpass || it.yfn) continue;
    const pts = it.pl?.p;
    if (!pts || pts.length < 2) continue;
    const hw = (it.r?.w || 4) * 0.5;
    const id = it.r?.id || String(ri);
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
      if (L < MIN_SEG_LEN) continue;
      const idx = segs.length;
      segs.push({
        ri, id, hw,
        ax: a[0], az: a[1], bx: b[0], bz: b[1],
        tx: dx / L, tz: dz / L, l2: L * L,
      });
      const pad = hw + swExtra * 0.5 + 2.0;
      const gx0 = Math.floor((Math.min(a[0], b[0]) - pad) / CELL_SZ);
      const gx1 = Math.floor((Math.max(a[0], b[0]) + pad) / CELL_SZ);
      const gz0 = Math.floor((Math.min(a[1], b[1]) - pad) / CELL_SZ);
      const gz1 = Math.floor((Math.max(a[1], b[1]) + pad) / CELL_SZ);
      for (let gx = gx0; gx <= gx1; gx++) {
        for (let gz = gz0; gz <= gz1; gz++) {
          const k = (gx << 16) ^ (gz & 0xffff);
          let arr = grid.get(k);
          if (!arr) { arr = []; grid.set(k, arr); }
          arr.push(idx);
        }
      }
    }
  }

  const results = new Map();
  let roadsClamped = 0;
  let totalClampedVerts = 0;
  let edgesMuted = 0;
  let sidewalksSuppressed = 0;

  // 2. For every vertex of every ground drivable road, measure lateral distance to parallel neighbor ways.
  for (let ri = 0; ri < roadPrep.length; ri++) {
    const it = roadPrep[ri];
    if (!it || it.yb || it.foot || it.r?.underpass || it.yfn) continue;
    const pl = it.pl;
    const pts = pl?.p;
    if (!pts || pts.length < 2) continue;
    const np = pts.length;
    const N = it.nOvr || pl.normals();
    const hwBase = (it.r?.w || 4) * 0.5;
    const idA = it.r?.id || String(ri);
    const swHalf = hwBase + swExtra * 0.5;

    let hwPos = null;
    let hwNeg = null;
    let clampPosCnt = 0;
    let clampNegCnt = 0;
    let swHitPosCnt = 0;
    let swHitNegCnt = 0;

    for (let i = 0; i < np; i++) {
      const p = pts[i];
      const px = p[0], pz = p[1];
      const n = N[i];
      const nLen = Math.hypot(n[0], n[1]) || 1;
      const nx = n[0] / nLen, nz = n[1] / nLen;
      // Local tangent perpendicular to vertex normal
      const txA = -nz, tzA = nx;

      const gx = Math.floor(px / CELL_SZ), gz = Math.floor(pz / CELL_SZ);
      const cand = grid.get((gx << 16) ^ (gz & 0xffff));
      if (!cand) continue;

      let bestPos = hwBase;
      let bestNeg = hwBase;
      let hitPos = false;
      let hitNeg = false;
      let swPos = false;
      let swNeg = false;

      for (let ci = 0; ci < cand.length; ci++) {
        const s = segs[cand[ci]];
        if (s.ri === ri || s.id === idA) continue;
        // Must be parallel (exclude perpendicular cross-streets & T-junctions)
        const dot = Math.abs(txA * s.tx + tzA * s.tz);
        if (dot < PARALLEL_COS_MIN) continue;

        const vx = s.bx - s.ax, vz = s.bz - s.az;
        const uRaw = ((px - s.ax) * vx + (pz - s.az) * vz) / s.l2;
        if (uRaw < -0.05 || uRaw > 1.05) continue;
        const u = Math.max(0, Math.min(1, uRaw));

        const qx = s.ax + vx * u, qz = s.az + vz * u;
        const rx = qx - px, rz = qz - pz;
        const d = Math.hypot(rx, rz);
        if (d < 0.25) continue; // coincident duplicate centerline; handled separately

        const sideProj = rx * nx + rz * nz;
        if (Math.abs(sideProj) < d * 0.65) continue;

        const sumHw = hwBase + s.hw;
        if (d < sumHw - 0.05) {
          // Proportional seam split so both carriageways meet cleanly with zero overlap!
          const share = d * (hwBase / sumHw) - seamGap;
          const clamped = Math.max(hwBase * minKeepRatio, share);
          if (sideProj > 0) {
            if (clamped < bestPos) { bestPos = clamped; hitPos = true; }
            swPos = true;
          } else {
            if (clamped < bestNeg) { bestNeg = clamped; hitNeg = true; }
            swNeg = true;
          }
        } else if (d < swHalf + s.hw - 0.15) {
          if (sideProj > 0) swPos = true;
          else swNeg = true;
        }
      }

      if (hitPos || hitNeg) {
        if (!hwPos) {
          hwPos = new Float32Array(np).fill(hwBase);
          hwNeg = new Float32Array(np).fill(hwBase);
        }
        if (hitPos) { hwPos[i] = bestPos; clampPosCnt++; }
        if (hitNeg) { hwNeg[i] = bestNeg; clampNegCnt++; }
      }
      if (swPos) swHitPosCnt++;
      if (swNeg) swHitNegCnt++;
    }

    const mutePos = clampPosCnt > 0 && clampPosCnt >= Math.max(1, Math.floor(np * 0.30));
    const muteNeg = clampNegCnt > 0 && clampNegCnt >= Math.max(1, Math.floor(np * 0.30));
    const suppressSwPos = swHitPosCnt >= Math.max(1, Math.floor(np * 0.35));
    const suppressSwNeg = swHitNegCnt >= Math.max(1, Math.floor(np * 0.35));

    if (hwPos || mutePos || muteNeg || suppressSwPos || suppressSwNeg) {
      if (hwPos) {
        /* Smooth per-vertex lateral clamp along the polyline & fix split-node endpoint cliffs so parallel busway/arterial borders (e.g. Jl. MH Thamrin) stay straight instead of waving! */
        const smoothClamp = (arr) => {
          if (!arr || arr.length < 3) return;
          const n = arr.length;
          if (arr[0] >= hwBase - 0.02 && arr[1] < hwBase - 0.15) arr[0] = arr[1];
          if (arr[n - 1] >= hwBase - 0.02 && arr[n - 2] < hwBase - 0.15) arr[n - 1] = arr[n - 2];
          const tmp = new Float32Array(n);
          for (let pass = 0; pass < 6; pass++) {
            tmp[0] = arr[0];
            tmp[n - 1] = arr[n - 1];
            for (let k = 1; k < n - 1; k++) tmp[k] = arr[k - 1] * 0.25 + arr[k] * 0.50 + arr[k + 1] * 0.25;
            arr.set(tmp);
          }
        };
        if (clampPosCnt > 0) smoothClamp(hwPos);
        if (clampNegCnt > 0) smoothClamp(hwNeg);
        roadsClamped++;
        totalClampedVerts += clampPosCnt + clampNegCnt;
      }
      if (mutePos) edgesMuted++;
      if (muteNeg) edgesMuted++;
      if (suppressSwPos) sidewalksSuppressed++;
      if (suppressSwNeg) sidewalksSuppressed++;
      results.set(ri, {
        asym: hwPos ? [hwPos, hwNeg] : null,
        mutePos,
        muteNeg,
        suppressSwPos,
        suppressSwNeg,
        clampedVerts: clampPosCnt + clampNegCnt,
      });
    }
  }

  return {
    byIndex: results,
    stats: {
      roadsClamped,
      totalClampedVerts,
      edgesMuted,
      sidewalksSuppressed,
    },
  };
}

/**
 * Register ground drivable carriageways & sidewalks from `roadPrep` into the
 * Unified `WorldSurfaceOwnershipIndex` (zero-cost when `surfaceIndex` is absent).
 * Gives the World Geometry Integrity Gate full visibility into road/sidewalk/junction
 * surface ownership so Stage-1 corridors, decals, aprons, and verges are validated
 * against real carriageway elevations and widths.
 */
export function registerRoadCorridorSurfaces(roadPrep, corridorDedupe, surfaceIndex, opts = {}) {
  if (!surfaceIndex || !Array.isArray(roadPrep)) return { registered: 0, conflicts: [] };
  const swExtra = opts.swExtra ?? 4.2;
  const conflicts = [];
  let registered = 0;

  for (let ri = 0; ri < roadPrep.length; ri++) {
    const it = roadPrep[ri];
    if (!it || it.yb || it.r?.underpass) continue;
    const pts = it.pl?.p;
    if (!pts || pts.length < 2) continue;
    const hw = (it.r?.w || 4) * 0.5;
    const yTop = Number.isFinite(it.y0) ? it.y0 : 0.40;
    const dedupe = corridorDedupe?.byIndex?.get(ri);
    const id = it.r?.id || `road_${ri}`;

    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i < pts.length; i++) {
      const px = pts[i][0], pz = pts[i][1];
      if (px < x0) x0 = px;
      if (px > x1) x1 = px;
      if (pz < z0) z0 = pz;
      if (pz > z1) z1 = pz;
    }
    const domain = it.foot ? 'sidewalk' : 'road_carriageway';
    const res = surfaceIndex.claim({
      domain,
      featureId: id,
      role: it.r?.c || domain,
      owner: 'roads.js',
      sourceFile: 'src/world/roads.js',
      x0: x0 - hw, x1: x1 + hw,
      z0: z0 - hw, z1: z1 + hw,
      yMin: yTop - 0.04, yMax: yTop,
      // Adjacent road ways connect at shared endpoints; only flag same-height overlaps > 0.25 m^2
      minClearanceM: 0.015,
    });
    registered++;
    if (res.conflicts.length) {
      for (const c of res.conflicts) {
        if (c.otherOwner !== 'roads.js') conflicts.push(c);
      }
    }
    if (!it.foot && !(dedupe?.suppressSwPos && dedupe?.suppressSwNeg)) {
      const swPad = hw + swExtra * 0.5;
      surfaceIndex.claim({
        domain: 'sidewalk',
        featureId: `${id}_sw`,
        role: 'sidewalk',
        owner: 'roads.js',
        sourceFile: 'src/world/roads.js',
        x0: x0 - swPad, x1: x1 + swPad,
        z0: z0 - swPad, z1: z1 + swPad,
        yMin: 0.20, yMax: 0.246,
        minClearanceM: 0.02,
      });
      registered++;
    }
  }
  return { registered, conflicts };
}
