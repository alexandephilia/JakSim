/**
 * Global Tree-vs-Building Trunk & 3D Canopy Clearance Solver.
 *
 * Mechanical Law:
 * 1. No ground tree trunk (`yBase <= 1.0`) may stand inside any solid building footprint
 *    or closer than `MIN_TRUNK_WALL_CLEARANCE_M` (`1.30 m`) to any building wall.
 *    Multipolygon holes (open-air courtyards/inner parks) are treated as exterior space
 *    bounded by their inner courtyard walls.
 * 2. Every ground tree's worst-case 3D outer leaf-card radius on the GPU
 *    (`effCrownR = SPEC_CR[sp] * CROWN_REACH_SAFETY * scGpu`) must satisfy:
 *      `effCrownR + WALL_CLEARANCE_M <= signedDistToBuilding`
 *    so zero branches or leaves ever clip into building facades, parapets, or roofs.
 * 3. When a wide park/jungle tree (`beringin`, `trembesi`, `trembesi_agung`, `flamboyan`,
 *    `angsana`) lands in a tight urban sidewalk or forecourt setback, the solver first tries
 *    natural pruning (`shrink`), then downshifts to an authentic compact Jakarta street-corridor
 *    species (`ketapang_tier`, `tabebuya`, `tabebuya_yel`, `palem`, `semak_tropis`, `glodokan`)
 *    at a natural scale that clears the wall with zero overlap.
 */

export const SPEC_CR = Object.freeze([
  5.0,  // 0: angsana
  7.0,  // 1: trembesi
  1.6,  // 2: glodokan (columnar street spire)
  3.0,  // 3: palem
  3.5,  // 4: tabebuya (pink urban street tree)
  3.8,  // 5: bungur
  8.0,  // 6: beringin (giant park banyan)
  4.5,  // 7: mahoni
  4.5,  // 8: ketapang
  1.8,  // 9: pisang
  10.5, // 10: trembesi_agung (park giant)
  4.2,  // 11: ketapang_tier (Ketapang Kencana pagoda street tree)
  3.4,  // 12: bambu
  3.8,  // 13: tabebuya_yel (yellow urban street tree)
  6.4,  // 14: flamboyan
  2.3,  // 15: semak_tropis (compact ornamental street tree/shrub)
]);

export const SPEC_TH = Object.freeze([
  0.38, 0.30, 0.10, 0.90, 0.40, 0.38, 0.24, 0.42,
  0.10, 0.50, 0.28, 0.36, 0.15, 0.40, 0.34, 0.12,
]);

export const SPEC_H = Object.freeze([
  11.0, 12.5, 13.0, 10.0, 9.0, 9.5, 13.5, 14.0,
  10.0, 3.6, 17.5, 10.8, 7.4, 9.4, 11.4, 3.5,
]);

const SPEC_NAMES = Object.freeze([
  'angsana', 'trembesi', 'glodokan', 'palem', 'tabebuya', 'bungur',
  'beringin', 'mahoni', 'ketapang', 'pisang', 'trembesi_agung',
  'ketapang_tier', 'bambu', 'tabebuya_yel', 'flamboyan', 'semak_tropis',
]);

const RAIL_GROUND_HALF_W = 3.35;
const RAIL_CROWN_MARGIN_M = 0.75;
const RAIL_ELEV_UNDER_CLEAR_H = 5.8;
const RAIL_ELEV_CROWN_MARGIN_M = 0.90;

/**
 * Resolves either a numeric species index or canonical species name string
 * (e.g. `'palem'`, `'ketapang_tier'`, `'tabebuya'`) into a valid `SPEC` index `0..15`.
 */
export function resolveTreeSpeciesIndex(sp, specNames = SPEC_NAMES) {
  if (typeof sp === 'string') {
    const idx = specNames.indexOf(sp);
    if (idx >= 0) return idx;
    const parsed = Number(sp);
    if (Number.isFinite(parsed)) return Math.max(0, Math.min(specNames.length - 1, parsed | 0));
    return 0;
  }
  const n = Number.isFinite(sp) ? (sp | 0) : 0;
  return Math.max(0, Math.min(specNames.length - 1, n));
}

export function effectiveTreeHeight(sp, scGpu, specH = SPEC_H) {
  const idx = resolveTreeSpeciesIndex(sp);
  return (specH[idx] || 11.0) * 1.15 * Math.max(0, scGpu);
}

/**
 * Computes required horizontal trunk clearance radius from a rail centerline sample:
 * - `kind === 1` (ground rail): full 3D crown + catenary envelope clearance (`>= 3.35 + effCrownR + 0.75`).
 * - `kind === 5` (elevated KRL/MRT/LRT viaduct, deck y=8..11.5m):
 *   - Tall canopies (`treeHeightM > 5.8m`) must clear the full viaduct outer girder + 3D crown (`baseHalfW + effCrownR + 0.90`).
 *   - Compact low understory (`treeHeightM <= 5.8m`) stays strictly below the girder and clears the pier/deck footprint (`baseHalfW + 0.85`).
 */
export function computeRailClearanceRadius(kind, baseHalfW, effCrownR, treeHeightM = 12.0) {
  const cr = Math.max(0, Number.isFinite(effCrownR) ? effCrownR : 0);
  const bw = Math.max(2.6, Number.isFinite(baseHalfW) ? baseHalfW : 3.2);
  if (kind === 1) {
    return Math.max(bw, RAIL_GROUND_HALF_W + cr + RAIL_CROWN_MARGIN_M);
  }
  if (kind === 5) {
    if (treeHeightM > RAIL_ELEV_UNDER_CLEAR_H) {
      return Math.max(bw + 0.85, bw + cr + RAIL_ELEV_CROWN_MARGIN_M);
    }
    return bw + 0.85;
  }
  return bw + cr * 0.45;
}

/* Accounts for genTree's up-to-1.15x height/branch variation + leaf-card half-width + wind sway */
const CROWN_REACH_SAFETY = 1.16;
export const WALL_CLEARANCE_M = 0.42;
export const MIN_TRUNK_WALL_CLEARANCE_M = 1.30;

const WIDE_JUNGLE_SPECIES = new Set([1, 6, 10, 14]);
const COMPACT_COLUMN_SPECIES = new Set([2, 9, 15]);

/* Authentic compact Jakarta commercial/boulevard street-tree tiers ordered medium -> narrow */
const URBAN_MED_CANDIDATES = [11, 4, 13, 3];
const URBAN_COMPACT_CANDIDATES = [3, 15, 2];

function minNaturalGpuScale(sp) {
  if (WIDE_JUNGLE_SPECIES.has(sp)) return 0.64;
  if (COMPACT_COLUMN_SPECIES.has(sp)) return 0.46;
  return 0.56;
}

/**
 * Exact GPU horizontal instance scale used by `buildTreeBuffers` in `trees-wind-bakes.js`.
 * Sharing one function guarantees zero drift between pre-bake clearance and GPU rendering.
 */
export function computeTreeInstanceScale(src, hAge, shr = 1, inMonas = false) {
  const s = Number.isFinite(shr) && shr > 0 ? shr : 1;
  const a = Number.isFinite(hAge) ? hAge : 0.5;
  return inMonas
    ? (src === 0 ? 1.05 : 0.95) * (0.75 + 0.5 * a) * s
    : (src === 0 ? 1.04 : 0.94) * (0.62 + 0.74 * a) * s;
}

export function effectiveCrownRadius(sp, scGpu, specCr = SPEC_CR) {
  const idx = Math.max(0, Math.min(specCr.length - 1, sp | 0));
  return specCr[idx] * CROWN_REACH_SAFETY * Math.max(0, scGpu);
}

function pointInRing2D(x, z, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0], zi = ring[i][1];
    const xj = ring[j][0], zj = ring[j][1];
    if (((zi > z) !== (zj > z)) && (x < ((xj - xi) * (z - zi)) / ((zj - zi) || 1e-12) + xi)) {
      inside = !inside;
    }
  }
  return inside;
}

/**
 * Computes exact signed distance from `(x, z)` to a solid building polygon with optional
 * courtyard holes (`holes`).
 * - `sd > 0`: outside solid building mass (including inside an open-air courtyard hole!)
 * - `sd <= 0`: inside solid building roof/footprint
 * - `en`: unit normal at closest wall point `cp` pointing AWAY from solid building mass.
 */
export function signedDistToPolygonWithHoles(x, z, outerRing, holes = null, inRingFn = pointInRing2D) {
  const inOuter = inRingFn(x, z, outerRing);
  let inHole = false;
  if (inOuter && holes && holes.length) {
    for (let h = 0; h < holes.length; h++) {
      if (inRingFn(x, z, holes[h])) {
        inHole = true;
        break;
      }
    }
  }
  const insideSolid = inOuter && !inHole;

  let dm2 = 1e18;
  let cpx = 0, cpz = 0, enx = 0, enz = 0, bestL2 = 1;
  let bestRing = outerRing;
  let bestIsHole = false;

  const scanRing = (rg, isHole) => {
    const n = rg.length;
    for (let k = 0; k < n; k++) {
      const p0 = rg[k], p1 = rg[(k + 1) % n];
      const dx = p1[0] - p0[0], dz = p1[1] - p0[1];
      const l2 = dx * dx + dz * dz || 1;
      const u = Math.max(0, Math.min(1, ((x - p0[0]) * dx + (z - p0[1]) * dz) / l2));
      const qx = p0[0] + dx * u, qz = p0[1] + dz * u;
      const ex = qx - x, ez = qz - z;
      const d2 = ex * ex + ez * ez;
      if (d2 < dm2) {
        dm2 = d2;
        cpx = qx;
        cpz = qz;
        enx = dz;
        enz = -dx;
        bestL2 = l2;
        bestRing = rg;
        bestIsHole = isHole;
      }
    }
  };

  scanRing(outerRing, false);
  if (holes && holes.length) {
    for (let h = 0; h < holes.length; h++) scanRing(holes[h], true);
  }

  const dm = Math.sqrt(dm2);
  const sd = insideSolid ? -dm : dm;
  const invL = 1 / Math.sqrt(bestL2);
  let nx = enx * invL, nz = enz * invL;
  /* Normal must point AWAY from solid building mass:
     - For outerRing: away means `!inRingFn(cp + n*eps, outerRing)`
     - For courtyard hole: away from solid means INTO the hole (`inRingFn(cp + n*eps, holeRing)`) */
  const probeIn = inRingFn(cpx + nx * 0.2, cpz + nz * 0.2, bestRing);
  if (bestIsHole ? !probeIn : probeIn) {
    nx = -nx;
    nz = -nz;
  }
  return { sd, cp: [cpx, cpz], en: [nx, nz] };
}

/**
 * Enforces hard zero-penetration trunk & 3D crown clearance for a single tree against its
 * nearest building wall (`signedDist` in meters).
 */
export function resolveTreeBuildingClearance({
  sp = 0,
  src = 0,
  shr = 1,
  hAge = 0.5,
  inMonas = false,
  signedDist = Infinity,
  seed = 0,
  allowSpeciesDownshift = true,
  specCr = SPEC_CR,
}) {
  const sp0 = Math.max(0, Math.min(specCr.length - 1, sp | 0));
  const baseUnit = computeTreeInstanceScale(src, hAge, 1, inMonas);
  const scGpu0 = baseUnit * (Number.isFinite(shr) && shr > 0 ? shr : 1);
  const eff0 = effectiveCrownRadius(sp0, scGpu0, specCr);

  if (!Number.isFinite(signedDist)) {
    return { action: 'keep', sp: sp0, shr: shr || 1, effCrownR: eff0 };
  }

  /* Invariant 1: Never allow trunk inside solid building or closer than MIN_TRUNK_WALL_CLEARANCE_M */
  if (signedDist < MIN_TRUNK_WALL_CLEARANCE_M) {
    return { action: 'drop', sp: sp0, shr: 0, effCrownR: 0 };
  }

  const maxEffR = signedDist - WALL_CLEARANCE_M;
  if (eff0 <= maxEffR + 1e-6) {
    return { action: 'keep', sp: sp0, shr: shr || 1, effCrownR: eff0 };
  }

  /* Try modest natural pruning of the existing species first */
  const maxGpuSame = maxEffR / (specCr[sp0] * CROWN_REACH_SAFETY);
  if (maxGpuSame >= minNaturalGpuScale(sp0)) {
    const clampedGpu = Math.min(scGpu0, maxGpuSame);
    return {
      action: 'shrink',
      sp: sp0,
      shr: clampedGpu / baseUnit,
      effCrownR: effectiveCrownRadius(sp0, clampedGpu, specCr),
    };
  }

  if (!allowSpeciesDownshift) {
    return { action: 'drop', sp: sp0, shr: 0, effCrownR: 0 };
  }

  /* Downshift wide park/jungle crowns to compact urban Jakarta street-corridor species */
  const pickIdx = Math.abs(Math.floor(seed * 9973 + hAge * 313)) | 0;
  const pool = maxEffR >= 2.55 ? URBAN_MED_CANDIDATES : URBAN_COMPACT_CANDIDATES;
  let chosenSp = -1;
  for (let i = 0; i < pool.length; i++) {
    const cand = pool[(pickIdx + i) % pool.length];
    const minEff = effectiveCrownRadius(cand, minNaturalGpuScale(cand), specCr);
    if (minEff <= maxEffR + 1e-6) {
      chosenSp = cand;
      break;
    }
  }
  /* Final fallback for very narrow 1.30..1.90 m urban ruko sidewalks: slender Glodokan Tiang (sp=2) */
  if (chosenSp < 0) {
    const minGlodokanEff = effectiveCrownRadius(2, minNaturalGpuScale(2), specCr);
    if (minGlodokanEff <= maxEffR + 1e-6) {
      chosenSp = 2;
    } else {
      return { action: 'drop', sp: sp0, shr: 0, effCrownR: 0 };
    }
  }

  const maxGpuCand = maxEffR / (specCr[chosenSp] * CROWN_REACH_SAFETY);
  /* Cap downshifted street trees to natural urban scale (0.52..0.92) */
  const naturalTarget = Math.min(0.90, Math.max(minNaturalGpuScale(chosenSp), scGpu0 * 0.85));
  const finalGpu = Math.min(naturalTarget, maxGpuCand);
  return {
    action: 'downshift',
    sp: chosenSp,
    shr: finalGpu / baseUnit,
    effCrownR: effectiveCrownRadius(chosenSp, finalGpu, specCr),
  };
}

function minDistSqToRingEdges(x, z, ring) {
  let minD2 = Infinity;
  const n = ring.length;
  for (let i = 0; i < n; i++) {
    const a = ring[i], b = ring[(i + 1) % n];
    const dx = b[0] - a[0], dz = b[1] - a[1];
    const l2 = dx * dx + dz * dz || 1;
    const u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2));
    const ex = a[0] + dx * u - x, ez = a[1] + dz * u - z;
    const d2 = ex * ex + ez * ez;
    if (d2 < minD2) minD2 = d2;
  }
  return minD2;
}

/**
 * Spatial-grid O(1) 2D water-polygon guard over all `WATERP` rings (`[outer, ...islandHoles]`).
 * Rejects points inside open water (outside dry island holes) or within `pad` meters of
 * the water shoreline coping, preventing trees and ground shrubs from spawning in waduks,
 * ponds, lakes, or 2D river channels city-wide.
 */
export function createWaterPolyGuard(waterPolys, cellSize = 64, maxPad = 6.0, inRingFn = pointInRing2D) {
  const grid = new Map();
  const entries = [];
  const list = Array.isArray(waterPolys) ? waterPolys : [];
  for (let i = 0; i < list.length; i++) {
    const rings = list[i];
    if (!rings || !rings[0] || rings[0].length < 3) continue;
    const outer = rings[0];
    const holes = rings.length > 1 ? rings.slice(1).filter(h => h && h.length >= 3) : null;
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let k = 0; k < outer.length; k++) {
      const px = outer[k][0], pz = outer[k][1];
      if (px < x0) x0 = px;
      if (px > x1) x1 = px;
      if (pz < z0) z0 = pz;
      if (pz > z1) z1 = pz;
    }
    const entry = { outer, holes, x0, x1, z0, z1 };
    entries.push(entry);
    const gx0 = Math.floor((x0 - maxPad) / cellSize);
    const gx1 = Math.floor((x1 + maxPad) / cellSize);
    const gz0 = Math.floor((z0 - maxPad) / cellSize);
    const gz1 = Math.floor((z1 + maxPad) / cellSize);
    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gz = gz0; gz <= gz1; gz++) {
        const key = gx * 8192 + gz;
        let bucket = grid.get(key);
        if (!bucket) { bucket = []; grid.set(key, bucket); }
        bucket.push(entry);
      }
    }
  }
  return function isInWaterPoly(x, z, pad = 0.85) {
    if (!entries.length) return false;
    const p = Math.max(0, Number.isFinite(pad) ? pad : 0);
    const cand = p <= maxPad
      ? grid.get(Math.floor(x / cellSize) * 8192 + Math.floor(z / cellSize))
      : entries;
    if (!cand) return false;
    const p2 = p * p;
    for (let i = 0; i < cand.length; i++) {
      const e = cand[i];
      if (x < e.x0 - p || x > e.x1 + p || z < e.z0 - p || z > e.z1 + p) continue;
      if (inRingFn(x, z, e.outer)) {
        if (e.holes) {
          let islandHole = null;
          for (let h = 0; h < e.holes.length; h++) {
            if (inRingFn(x, z, e.holes[h])) { islandHole = e.holes[h]; break; }
          }
          if (islandHole) {
            if (p > 0 && minDistSqToRingEdges(x, z, islandHole) < p2) return true;
            continue;
          }
        }
        return true;
      }
      if (p > 0 && minDistSqToRingEdges(x, z, e.outer) < p2) return true;
    }
    return false;
  };
}
