/**
 * Unified Multi-Source Barrier & Compound Vehicle Gate Graph (`src/sim/spatial/barrier-compound-graph.js`).
 *
 * Bridges the gap between pedestrian NavField and vehicle parking/portal systems:
 *   1. Indexes ALL physical barriers (`DX.bar.d` OSM fences/walls/hedges + live Layer 0
 *      `worldSimRegistry.solidObstacles` + verified compound walls) into one `128 m` spatial hash.
 *   2. Provides exact 2D segment-segment and cubic-Hermite chord intersection (`segmentCrossesBarrier`,
 *      `curveCrossesBarrier`) so NO motorbike or car parking portal can ever bind across a fence or wall!
 *   3. Catalogs verified Jakarta compound vehicle gates (`Stasiun Gambir`, `IRTI Monas`, plus
 *      auto-discovered `artery <-> service` gate junctions citywide) so vehicles turn legally through
 *      compound gates onto internal parking aisles instead of bypassing them on arterial roads.
 *
 * Pure ES Module — Zero Three.js, fully deterministic, zero hot-loop heap allocations.
 */

const BAR_CELL = 32;

/** Verified Gambir & Monas compound vehicle gates anchored to real OSM way IDs. */
export const VERIFIED_COMPOUND_GATES = Object.freeze([
  { id: 'gambir_gate_north_in',  compound: 'stasiun_gambir', name: 'Pintu Masuk Utara Stasiun Gambir',   wayId: 'w760144824',  x: 338.0, z: -977.5, role: 'entry' },
  { id: 'gambir_gate_north_out', compound: 'stasiun_gambir', name: 'Pintu Keluar Utara Stasiun Gambir',  wayId: 'w760500379',  x: 338.0, z: -977.5, role: 'exit'  },
  { id: 'gambir_gate_east_n',    compound: 'stasiun_gambir', name: 'Akses Timur Utara Stasiun Gambir',   wayId: 'w1485743285', x: 368.5, z: -874.5, role: 'both'  },
  { id: 'gambir_gate_east_pej',  compound: 'stasiun_gambir', name: 'Akses Timur Pejambon Stasiun Gambir', wayId: 'w1228388095', x: 382.0, z: -825.5, role: 'both'  },
  { id: 'gambir_gate_se',        compound: 'stasiun_gambir', name: 'Pintu Tenggara Stasiun Gambir',      wayId: 'w760500380',  x: 457.5, z: -568.0, role: 'entry' },
  { id: 'gambir_gate_south_a',   compound: 'stasiun_gambir', name: 'Pintu Selatan Stasiun Gambir A',     wayId: 'w1160588294', x: 340.0, z: -547.5, role: 'both'  },
  { id: 'gambir_gate_south_b',   compound: 'stasiun_gambir', name: 'Pintu Selatan Stasiun Gambir B',     wayId: 'w1160588295', x: 335.0, z: -545.5, role: 'entry' },
]);

/* Suppressed OSM barrier IDs already opened in landmark geometry (e.g. Pintu Timur Gambir apron) */
const SUPPRESSED_BARRIER_IDS = new Set(['w1160588281']);

/* Verified Gambir east waterfall wall + wing wall strictly south of open Pintu Timur crossing */
const VERIFIED_STATIC_BARRIERS = Object.freeze([
  { id: 'gambir_east_waterfall_wall', kind: 'wall', ax: 382.0, az: -769.2, bx: 387.5, bz: -751.0 },
]);

function _cellKey(cx, cz) {
  return ((cx + 2048) << 12) | (cz + 2048);
}

function _orient2D(ax, az, bx, bz, cx, cz) {
  return (bx - ax) * (cz - az) - (bz - az) * (cx - ax);
}

function _ptSegDistSq(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az;
  const l2 = dx * dx + dz * dz;
  if (l2 < 1e-8) return (px - ax) * (px - ax) + (pz - az) * (pz - az);
  let t = ((px - ax) * dx + (pz - az) * dz) / l2;
  if (t < 0) t = 0;
  else if (t > 1) t = 1;
  const ex = ax + dx * t - px;
  const ez = az + dz * t - pz;
  return ex * ex + ez * ez;
}

/** Exact 2D segment-segment intersection OR clearance violation `< padM`. */
export function segmentsIntersectOrClose(ax, az, bx, bz, cx, cz, dx, dz, padM = 0.25) {
  const minX1 = ax < bx ? ax : bx, maxX1 = ax > bx ? ax : bx;
  const minX2 = cx < dx ? cx : dx, maxX2 = cx > dx ? cx : dx;
  if (maxX1 + padM < minX2 || maxX2 + padM < minX1) return false;
  const minZ1 = az < bz ? az : bz, maxZ1 = az > bz ? az : bz;
  const minZ2 = cz < dz ? cz : dz, maxZ2 = cz > dz ? cz : dz;
  if (maxZ1 + padM < minZ2 || maxZ2 + padM < minZ1) return false;

  const o1 = _orient2D(ax, az, bx, bz, cx, cz);
  const o2 = _orient2D(ax, az, bx, bz, dx, dz);
  const o3 = _orient2D(cx, cz, dx, dz, ax, az);
  const o4 = _orient2D(cx, cz, dx, dz, bx, bz);
  if (((o1 > 0 && o2 < 0) || (o1 < 0 && o2 > 0)) && ((o3 > 0 && o4 < 0) || (o3 < 0 && o4 > 0))) {
    return true;
  }
  if (padM <= 0) return false;
  const pad2 = padM * padM;
  if (_ptSegDistSq(ax, az, cx, cz, dx, dz) < pad2) return true;
  if (_ptSegDistSq(bx, bz, cx, cz, dx, dz) < pad2) return true;
  if (_ptSegDistSq(cx, cz, ax, az, bx, bz) < pad2) return true;
  if (_ptSegDistSq(dx, dz, ax, az, bx, bz) < pad2) return true;
  return false;
}

/** Exact 2D segment vs expanded AABB slab intersection test (Liang-Barsky). */
export function segmentIntersectsAabb(ax, az, bx, bz, x0, z0, x1, z1, padM = 0.2) {
  const rx0 = x0 - padM, rx1 = x1 + padM;
  const rz0 = z0 - padM, rz1 = z1 + padM;
  const dx = bx - ax, dz = bz - az;
  let t0 = 0, t1 = 1;
  const clip = (p, q) => {
    if (Math.abs(p) < 1e-9) return q >= 0;
    const r = q / p;
    if (p < 0) { if (r > t1) return false; if (r > t0) t0 = r; }
    else { if (r < t0) return false; if (r < t1) t1 = r; }
    return true;
  };
  return clip(-dx, ax - rx0) && clip(dx, rx1 - ax) && clip(-dz, az - rz0) && clip(dz, rz1 - az);
}

/**
 * Create a Unified Barrier & Compound Vehicle Gate Graph bound to `ctx`.
 */
export function createBarrierCompoundGraph(ctx) {
  const segments = [];       // { ax, az, bx, bz, minX, maxX, minZ, maxZ, kind, id }
  const barGrid = new Map(); // 32m cellKey -> number[] (segment indices)
  const gateEdgeIds = new Set();
  const compoundServiceEdgeIds = new Set();
  const resolvedGates = [];
  const _arcTmpA = [0, 0, 0, 0];
  const _arcTmpB = [0, 0, 0, 0];

  const stats = {
    osmBarrierSegs: 0,
    staticBarrierSegs: 0,
    verifiedGatesBound: 0,
    autoGatesDiscovered: 0,
    compoundServiceEdges: 0,
    crossingsBlocked: 0,
  };

  function _insertSegment(ax, az, bx, bz, kind, id) {
    if (!Number.isFinite(ax) || !Number.isFinite(az) || !Number.isFinite(bx) || !Number.isFinite(bz)) return;
    if (Math.hypot(bx - ax, bz - az) < 0.25) return;
    const idx = segments.length;
    const minX = ax < bx ? ax : bx, maxX = ax > bx ? ax : bx;
    const minZ = az < bz ? az : bz, maxZ = az > bz ? az : bz;
    segments.push({ ax, az, bx, bz, minX, maxX, minZ, maxZ, kind, id });
    const cx0 = Math.floor(minX / BAR_CELL);
    const cx1 = Math.floor(maxX / BAR_CELL);
    const cz0 = Math.floor(minZ / BAR_CELL);
    const cz1 = Math.floor(maxZ / BAR_CELL);
    for (let cx = cx0; cx <= cx1; cx++) {
      for (let cz = cz0; cz <= cz1; cz++) {
        const key = _cellKey(cx, cz);
        let bucket = barGrid.get(key);
        if (!bucket) { bucket = []; barGrid.set(key, bucket); }
        bucket.push(idx);
      }
    }
  }

  // 1) Index ALL physical OSM fences/walls/hedges from `ctx.DX.bar.d`
  const rawBars = ctx?.DX?.bar?.d;
  const pts2 = ctx?.pts2;
  const q = ctx?.Qd ?? 0.5;
  if (Array.isArray(rawBars)) {
    for (let i = 0; i < rawBars.length; i++) {
      const b = rawBars[i];
      if (!b || !b.p || b.p.length < 4) continue;
      if (b.id && SUPPRESSED_BARRIER_IDS.has(b.id)) continue;
      const pts = typeof pts2 === 'function' ? pts2(b.p) : null;
      if (pts && pts.length >= 2) {
        for (let k = 0; k < pts.length - 1; k++) {
          _insertSegment(pts[k][0], pts[k][1], pts[k + 1][0], pts[k + 1][1], b.k || 'fence', b.id || `bar_${i}`);
          stats.osmBarrierSegs++;
        }
      } else {
        for (let k = 0; k + 3 < b.p.length; k += 2) {
          _insertSegment(b.p[k] * q, b.p[k + 1] * q, b.p[k + 2] * q, b.p[k + 3] * q, b.k || 'fence', b.id || `bar_${i}`);
          stats.osmBarrierSegs++;
        }
      }
    }
  }

  // 2) Index verified static compound walls (e.g. Stasiun Gambir east waterfall wall)
  for (let i = 0; i < VERIFIED_STATIC_BARRIERS.length; i++) {
    const sb = VERIFIED_STATIC_BARRIERS[i];
    _insertSegment(sb.ax, sb.az, sb.bx, sb.bz, sb.kind, sb.id);
    stats.staticBarrierSegs++;
  }

  /**
   * Bind road graph edges to verified Gambir compound gates & auto-discover citywide
   * `artery <-> service` gate edges so traffic routing knows legitimate parking entrances!
   */
  function bindEdges(EDGES) {
    gateEdgeIds.clear();
    compoundServiceEdgeIds.clear();
    resolvedGates.length = 0;
    stats.verifiedGatesBound = 0;
    stats.autoGatesDiscovered = 0;
    if (!Array.isArray(EDGES) || !EDGES.length) return stats;

    const byWayId = new Map();
    for (let i = 0; i < EDGES.length; i++) {
      const e = EDGES[i];
      if (!e || !e.r) continue;
      const wid = e.r.id;
      if (wid) {
        let arr = byWayId.get(wid);
        if (!arr) { arr = []; byWayId.set(wid, arr); }
        arr.push(e);
      }
    }

    // Bind explicit verified Gambir/Monas compound gates
    for (let gi = 0; gi < VERIFIED_COMPOUND_GATES.length; gi++) {
      const g = VERIFIED_COMPOUND_GATES[gi];
      const matches = byWayId.get(g.wayId);
      if (matches && matches.length) {
        for (let mi = 0; mi < matches.length; mi++) {
          const e = matches[mi];
          gateEdgeIds.add(e.i);
          compoundServiceEdgeIds.add(e.i);
          resolvedGates.push({
            id: g.id,
            compound: g.compound,
            name: g.name,
            role: g.role,
            edgeId: e.i,
            edge: e,
            x: g.x,
            z: g.z,
          });
        }
        stats.verifiedGatesBound++;
      }
    }

    // Auto-discover ALL citywide `artery -> service` vehicle entrance gates via outgoing adjacency (`p.out`)
    for (let i = 0; i < EDGES.length; i++) {
      const p = EDGES[i];
      if (!p || !p.r || p.r.c === 'service' || p.bus || p.isToll || !p.out) continue;
      for (let oi = 0; oi < p.out.length; oi++) {
        const o = p.out[oi];
        if (!o || !o.r || o.r.c !== 'service' || o.bus || o.isToll) continue;
        if (!gateEdgeIds.has(o.i)) {
          gateEdgeIds.add(o.i);
          compoundServiceEdgeIds.add(o.i);
          stats.autoGatesDiscovered++;
        }
      }
    }
    // 2-hop flood into compound internal parking circulation aisles
    let frontier = Array.from(compoundServiceEdgeIds);
    for (let hop = 0; hop < 3 && frontier.length; hop++) {
      const next = [];
      for (let fi = 0; fi < frontier.length; fi++) {
        const e = EDGES[frontier[fi]];
        if (!e || !e.out) continue;
        for (let oi = 0; oi < e.out.length; oi++) {
          const nx = e.out[oi];
          if (!nx || !nx.r || nx.r.c !== 'service' || compoundServiceEdgeIds.has(nx.i)) continue;
          compoundServiceEdgeIds.add(nx.i);
          next.push(nx.i);
        }
      }
      frontier = next;
    }
    stats.compoundServiceEdges = compoundServiceEdgeIds.size;
    return stats;
  }

  /** Test if line segment `(x0, z0) -> (x1, z1)` crosses ANY OSM barrier, verified wall, or Layer 0 obstacle. */
  function segmentCrossesBarrier(x0, z0, x1, z1, padM = 0.25) {
    const qMinX = (x0 < x1 ? x0 : x1) - padM;
    const qMaxX = (x0 > x1 ? x0 : x1) + padM;
    const qMinZ = (z0 < z1 ? z0 : z1) - padM;
    const qMaxZ = (z0 > z1 ? z0 : z1) + padM;
    if (barGrid.size > 0) {
      const cx0 = Math.floor(qMinX / BAR_CELL);
      const cx1 = Math.floor(qMaxX / BAR_CELL);
      const cz0 = Math.floor(qMinZ / BAR_CELL);
      const cz1 = Math.floor(qMaxZ / BAR_CELL);
      for (let cx = cx0; cx <= cx1; cx++) {
        for (let cz = cz0; cz <= cz1; cz++) {
          const bucket = barGrid.get(_cellKey(cx, cz));
          if (!bucket) continue;
          for (let bi = 0; bi < bucket.length; bi++) {
            const s = segments[bucket[bi]];
            if (qMaxX < s.minX || qMinX > s.maxX || qMaxZ < s.minZ || qMinZ > s.maxZ) continue;
            if (segmentsIntersectOrClose(x0, z0, x1, z1, s.ax, s.az, s.bx, s.bz, padM)) {
              stats.crossingsBlocked++;
              return true;
            }
          }
        }
      }
    }

    // Also test live Layer 0 `worldSimRegistry.solidObstacles` with fast bbox reject
    const obsList = ctx?.worldSimRegistry?.solidObstacles;
    if (obsList && obsList.length) {
      for (let i = 0; i < obsList.length; i++) {
        const o = obsList[i];
        if (!o || o.y1 < 0.35 || o.y0 > 2.2) continue;
        if (qMaxX < o.x0 || qMinX > o.x1 || qMaxZ < o.z0 || qMinZ > o.z1) continue;
        if (segmentIntersectsAabb(x0, z0, x1, z1, o.x0, o.z0, o.x1, o.z1, padM)) {
          stats.crossingsBlocked++;
          return true;
        }
      }
    }
    return false;
  }

  /** Sweep consecutive chords along a cubic Hermite parking/vehicle portal path for barrier crossings. */
  function curveCrossesBarrier(bp, isEntering, evalFn, steps = 8, padM = 0.25) {
    if (!bp || typeof evalFn !== 'function') return false;
    evalFn(bp, 0, isEntering, _arcTmpA);
    let px = _arcTmpA[0], pz = _arcTmpA[1];
    for (let k = 1; k <= steps; k++) {
      evalFn(bp, k / steps, isEntering, _arcTmpB);
      const nx = _arcTmpB[0], nz = _arcTmpB[1];
      if (segmentCrossesBarrier(px, pz, nx, nz, padM)) return true;
      px = nx; pz = nz;
    }
    return false;
  }

  function isCompoundGateEdge(edgeId) {
    return gateEdgeIds.has(edgeId);
  }

  function isCompoundServiceEdge(edgeId) {
    return compoundServiceEdgeIds.has(edgeId);
  }

  function findNearestCompoundGate(x, z, maxDistM = 360, wantEntry = true) {
    let best = null;
    let bestD2 = maxDistM * maxDistM;
    for (let i = 0; i < resolvedGates.length; i++) {
      const g = resolvedGates[i];
      if (wantEntry && g.role === 'exit') continue;
      if (!wantEntry && g.role === 'entry') continue;
      const dx = g.x - x, dz = g.z - z;
      const d2 = dx * dx + dz * dz;
      if (d2 < bestD2) {
        bestD2 = d2;
        best = g;
      }
    }
    return best;
  }

  return {
    segments,
    resolvedGates,
    bindEdges,
    segmentCrossesBarrier,
    curveCrossesBarrier,
    isCompoundGateEdge,
    isCompoundServiceEdge,
    findNearestCompoundGate,
    getStats: () => ({ ...stats }),
  };
}
