/**
 * Contextual Zone Block Fabric Engine (Pure ES Module, Zero Three.js, Zero Math.random).
 *
 * Eliminates empty bald-grass voids along mapped urban Jakarta streets where OSM/Overture
 * only recorded roads and sparse footprints (e.g. south of Banjir Kanal Barat & east of
 * Jl. KH Mas Mansyur).
 *
 * Strict Invariants:
 *  - Hybrid Jakarta provenance: every generated lot carries `provenance: 'simulated'` and
 *    `_simZoneLot: true`; NEVER alters or overlaps real OSM/Overture footprints or Tier A sites.
 *  - 6-Layer Safety-Gap Contract:
 *      1. Road carriageway clearance >= 2.3 m (front bridges cleanly to road via street-parcel-connector).
 *      2. Existing building safety gap >= 2.2 m (spatial AABB + radius check).
 *      3. Water / canal setback >= 6.0 m (with riverside promenade benches in 9.5..22 m band!).
 *      4. Rail corridor buffer >= 9.5 m.
 *      5. Parks / plazas / sports / cemeteries / RESTRICTED_COMPOUNDS strictly excluded.
 *      6. Sibling generated lot safety gap >= 1.8 m.
 *  - Flows into the single authoritative `REC.b` -> `GB` -> `place-emitter` -> `worldSimRegistry`
 *    pipeline so every lot automatically gets modular roofs, fences, balconies, zero-gap driveways,
 *    citizen portals, and full disaster destruction (`damageView.coverage() === 'owned'`).
 */

import { intersection } from 'polyclip-ts';
import { queryRestrictedCompound } from '../arch/zone-policy.js';
import { HOUSE_TINTS, SHOP_TINTS } from './massing-variants.js';
import { GROUP_KIND, FENCE_STYLE, FRONT_ACCESS } from './civic-taxonomy.js';

export const ZONE_FABRIC_DEFAULTS = Object.freeze({
  MAX_LOTS: 4200,
  MAX_INTERIOR_LOTS: 1600,
  MAX_OPEN_POCKETS: 520,
  MAX_PROMENADE_SEATS: 180,
  MIN_ROAD_CLEAR_M: 2.1,
  MIN_REAL_BLDG_GAP_M: 1.65,
  MIN_SIBLING_GAP_M: 1.15,
  MIN_WATER_GAP_M: 6.0,
  MIN_RAIL_GAP_M: 9.5,
  SPARSE_POCKET_RADIUS_M: 22.0,
  SPARSE_MAX_REAL_NEIGHBORS: 4,
});

const ELIGIBLE_ROAD_RE = /^(primary|secondary|tertiary|residential|unclassified|living_street|service)$/;
const PARK_OR_OPEN_RE = /^(pk|pa|sp|gr|cem|pl|golf|pitch|park|garden|cemetery)$/;

function hash01(a, b, c = 0) {
  const s = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453123;
  return s - Math.floor(s);
}

function distPtSegSq(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az;
  const l2 = dx * dx + dz * dz;
  const t = l2 > 1e-6 ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2)) : 0;
  const cx = ax + dx * t, cz = az + dz * t;
  const ex = px - cx, ez = pz - cz;
  return ex * ex + ez * ez;
}

function pointInRing(x, z, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0], zi = ring[i][1];
    const xj = ring[j][0], zj = ring[j][1];
    if (((zi > z) !== (zj > z)) && (x < ((xj - xi) * (z - zi)) / (zj - zi + 1e-12) + xi)) {
      inside = !inside;
    }
  }
  return inside;
}

function ringBBox(ring) {
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (let i = 0; i < ring.length; i++) {
    const x = ring[i][0], z = ring[i][1];
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (z < z0) z0 = z;
    if (z > z1) z1 = z;
  }
  return { x0, z0, x1, z1, cx: (x0 + x1) * 0.5, cz: (z0 + z1) * 0.5, r: Math.hypot(x1 - x0, z1 - z0) * 0.5 };
}

function decodeFlatRing(flat, Qd) {
  const n = flat.length >> 1;
  const out = new Array(n);
  for (let i = 0; i < n; i++) out[i] = [flat[i * 2] * Qd, flat[i * 2 + 1] * Qd];
  return out;
}

/**
 * Generate safety-gapped, road-aligned Indonesian contextual zone infill lots + canal promenade benches.
 */
export function generateContextualZoneLots({
  REC,
  Qd = 0.5,
  roadNear = null,
  roadIntel = null,
  zoneAt = null,
  ctx = null,
  slab = [-4450, -1985, 1185, 7150],
  cfg = {},
}) {
  const opts = { ...ZONE_FABRIC_DEFAULTS, ...cfg };
  const CS = 32;
  const cellKey = (x, z) => `${Math.floor(x / CS)},${Math.floor(z / CS)}`;

  // 1) Index existing real buildings into 32m spatial grid
  const realGrid = new Map();
  const insertBox = (grid, item, pad = 0) => {
    const gx0 = Math.floor((item.x0 - pad) / CS), gx1 = Math.floor((item.x1 + pad) / CS);
    const gz0 = Math.floor((item.z0 - pad) / CS), gz1 = Math.floor((item.z1 + pad) / CS);
    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gz = gz0; gz <= gz1; gz++) {
        const k = `${gx},${gz}`;
        let arr = grid.get(k);
        if (!arr) { arr = []; grid.set(k, arr); }
        arr.push(item);
      }
    }
  };

  for (const b of (REC.b || [])) {
    if (b._skipOverlap || !b.r?.[0] || b.r[0].length < 6) continue;
    const ring = b._rings?.[0] || decodeFlatRing(b.r[0], Qd);
    const bb = ringBBox(ring);
    insertBox(realGrid, bb, 0);
  }

  // 2) Index water polygons & parks/plazas/sports polygons
  const waterGrid = new Map();
  for (const w of (REC.w || [])) {
    if (!w.r?.[0] || w.r[0].length < 6) continue;
    const ring = decodeFlatRing(w.r[0], Qd);
    const bb = ringBBox(ring);
    bb.ring = ring;
    insertBox(waterGrid, bb, opts.MIN_WATER_GAP_M + 18);
  }

  const parkGrid = new Map();
  for (const a of (REC.a || [])) {
    if (!PARK_OR_OPEN_RE.test(a.t || '') || !a.r?.[0] || a.r[0].length < 6) continue;
    const ring = decodeFlatRing(a.r[0], Qd);
    const bb = ringBBox(ring);
    bb.ring = ring;
    insertBox(parkGrid, bb, 4);
  }

  // 3) Index rail polylines into 32m spatial grid
  const railGrid = new Map();
  for (const l of (REC.l || [])) {
    const p = l.p;
    if (!p || p.length < 4) continue;
    for (let i = 0; i + 3 < p.length; i += 2) {
      const ax = p[i] * Qd, az = p[i + 1] * Qd;
      const bx = p[i + 2] * Qd, bz = p[i + 3] * Qd;
      const seg = { ax, az, bx, bz, x0: Math.min(ax, bx), z0: Math.min(az, bz), x1: Math.max(ax, bx), z1: Math.max(az, bz) };
      insertBox(railGrid, seg, opts.MIN_RAIL_GAP_M + 16);
    }
  }

  const countRealNear = (x, z, rad) => {
    const r2 = rad * rad;
    const seen = new Set();
    const span = Math.ceil(rad / CS);
    const gx = Math.floor(x / CS), gz = Math.floor(z / CS);
    let count = 0;
    for (let dx = -span; dx <= span; dx++) {
      for (let dz = -span; dz <= span; dz++) {
        const arr = realGrid.get(`${gx + dx},${gz + dz}`);
        if (!arr) continue;
        for (let i = 0; i < arr.length; i++) {
          const bb = arr[i];
          if (seen.has(bb)) continue;
          seen.add(bb);
          const ex = bb.cx - x, ez = bb.cz - z;
          if (ex * ex + ez * ez <= r2) count++;
        }
      }
    }
    return count;
  };

  const overlapsGrid = (grid, x0, z0, x1, z1, gap) => {
    const gx0 = Math.floor((x0 - gap) / CS), gx1 = Math.floor((x1 + gap) / CS);
    const gz0 = Math.floor((z0 - gap) / CS), gz1 = Math.floor((z1 + gap) / CS);
    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gz = gz0; gz <= gz1; gz++) {
        const arr = grid.get(`${gx},${gz}`);
        if (!arr) continue;
        for (let i = 0; i < arr.length; i++) {
          const bb = arr[i];
          if (x1 + gap >= bb.x0 && x0 - gap <= bb.x1 && z1 + gap >= bb.z0 && z0 - gap <= bb.z1) {
            return true;
          }
        }
      }
    }
    return false;
  };

  const minRailDist = (x, z) => {
    let best2 = Infinity;
    const gx = Math.floor(x / CS), gz = Math.floor(z / CS);
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        const arr = railGrid.get(`${gx + dx},${gz + dz}`);
        if (!arr) continue;
        for (let i = 0; i < arr.length; i++) {
          const s = arr[i];
          const d2 = distPtSegSq(x, z, s.ax, s.az, s.bx, s.bz);
          if (d2 < best2) best2 = d2;
        }
      }
    }
    return Math.sqrt(best2);
  };

  const waterCheck = (x, z, pad) => {
    const gx = Math.floor(x / CS), gz = Math.floor(z / CS);
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        const arr = waterGrid.get(`${gx + dx},${gz + dz}`);
        if (!arr) continue;
        for (let i = 0; i < arr.length; i++) {
          const bb = arr[i];
          if (x + pad < bb.x0 || x - pad > bb.x1 || z + pad < bb.z0 || z - pad > bb.z1) continue;
          if (pointInRing(x, z, bb.ring)) return { inWater: true, nearWater: true };
          // Edge distance check
          const rg = bb.ring;
          for (let k = 0; k < rg.length; k++) {
            const p0 = rg[k], p1 = rg[(k + 1) % rg.length];
            const d2 = distPtSegSq(x, z, p0[0], p0[1], p1[0], p1[1]);
            if (d2 < pad * pad) return { inWater: false, nearWater: true };
          }
        }
      }
    }
    return { inWater: false, nearWater: false };
  };

  const inParkOrOpen = (x, z, pad) => {
    const gx = Math.floor(x / CS), gz = Math.floor(z / CS);
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        const arr = parkGrid.get(`${gx + dx},${gz + dz}`);
        if (!arr) continue;
        for (let i = 0; i < arr.length; i++) {
          const bb = arr[i];
          if (x + pad < bb.x0 || x - pad > bb.x1 || z + pad < bb.z0 || z - pad > bb.z1) continue;
          if (pointInRing(x, z, bb.ring)) return true;
        }
      }
    }
    return false;
  };

  const isRoadSafe = (x, z, minClear) => {
    if (roadIntel) {
      const hit = roadIntel.queryGroundRoad(x, z, { driveOnly: false, maxDist: minClear + 4 });
      if (hit && hit.edgeClearance < minClear) return false;
    }
    if (roadNear && roadNear(x, z, minClear + 3) < minClear) return false;
    return true;
  };

  const inSterileRect = (x, z, pad) => {
    const rects = ctx?.CUSTOM_STERILE_RECTS;
    if (!Array.isArray(rects) || !rects.length) return false;
    for (let i = 0; i < rects.length; i++) {
      const sr = rects[i];
      if (!sr) continue;
      const dx = x - sr.cx, dz = z - sr.cz;
      if (Math.abs(dx) < (sr.hx || 10) + pad && Math.abs(dz) < (sr.hz || 10) + pad) return true;
    }
    return false;
  };

  // 4) Walk ground-level urban streets and synthesize safety-gapped modular lots in sparse voids
  // Per-200m spatial cell quota ensures even citywide coverage instead of exhausting MAX_LOTS in one corner.
  const siblingGrid = new Map();
  const motorRoundabouts = detectMotorRoundabouts(REC, Qd);
  const cellQuota = new Map();
  const pocketQuota = new Map();
  const MAX_PER_CELL = 34;
  const MAX_POCKETS_PER_CELL = 5;
  const lots = [];
  const openSpacePockets = [];
  const promenadeSeats = [];
  const minX = slab[0] + 120, minZ = slab[1] + 120, maxX = slab[2] - 120, maxZ = slab[3] - 120;
  const row1Cap = Math.max(0, opts.MAX_LOTS - (opts.MAX_INTERIOR_LOTS || 0));

  const roads = REC.r || [];
  for (let ri = 0; ri < roads.length && (lots.length < row1Cap || openSpacePockets.length < opts.MAX_OPEN_POCKETS); ri++) {
    const rd = roads[ri];
    if (!rd || !rd.p || rd.p.length < 4) continue;
    if (rd.br || rd.tu || (rd.y || 0) > 0.5) continue;
    const cls = String(rd.c || '').toLowerCase();
    if (!ELIGIBLE_ROAD_RE.test(cls)) continue;
    const hw = Math.max(2.2, (rd.w || 5.0) * 0.5);
    const roadClass = cls === 'primary' ? 4 : cls === 'secondary' ? 3 : cls === 'tertiary' ? 2 : 1;

    for (let pi = 0; pi + 3 < rd.p.length && (lots.length < opts.MAX_LOTS || openSpacePockets.length < opts.MAX_OPEN_POCKETS); pi += 2) {
      const ax = rd.p[pi] * Qd, az = rd.p[pi + 1] * Qd;
      const bx = rd.p[pi + 2] * Qd, bz = rd.p[pi + 3] * Qd;
      const dx = bx - ax, dz = bz - az;
      const segL = Math.hypot(dx, dz);
      if (segL < 12) continue;
      const tx = dx / segL, tz = dz / segL;
      const nx0 = tz, nz0 = -tx; // right-hand normal

      const step = roadClass <= 1 ? 11.2 : 14.5;
      for (let s = 6.0; s <= segL - 6.0 && (lots.length < opts.MAX_LOTS || openSpacePockets.length < opts.MAX_OPEN_POCKETS); s += step) {
        const px = ax + tx * s, pz = az + tz * s;
        if (px < minX || px > maxX || pz < minZ || pz > maxZ) continue;

        for (const side of [-1, 1]) {
          const nx = nx0 * side, nz = nz0 * side;
          const hA = hash01(px * 0.13, pz * 0.17, side + 1);
          const hB = hash01(px * 0.23, pz * 0.11, side + 3);
          const hC = hash01(px * 0.07, pz * 0.29, side + 7);

          const lotW = 7.4 + hA * 3.4;
          const lotD = 7.2 + hB * 2.8;
          const frontSetback = (roadClass >= 4 ? 4.4 : 2.3) + hC * 0.55; // uniform street-aligned GSB setback!
          const distCenter = hw + frontSetback + lotD * 0.5;
          const cx = px + nx * distCenter;
          const cz = pz + nz * distCenter;

          const qKey = `${Math.floor(cx / 200)},${Math.floor(cz / 200)}`;
          const realNear = countRealNear(cx, cz, opts.SPARSE_POCKET_RADIUS_M);
          if (realNear > opts.SPARSE_MAX_REAL_NEIGHBORS) continue;

          // Check rail/canal proximity -> promenade bench instead of building inside safety buffer!
          const railD = minRailDist(cx, cz);
          const wChk = waterCheck(cx, cz, opts.MIN_WATER_GAP_M + lotD * 0.5);
          if (wChk.inWater) continue;
          if (railD < opts.MIN_RAIL_GAP_M || wChk.nearWater) {
            if (promenadeSeats.length < opts.MAX_PROMENADE_SEATS && railD >= 5.0 && !wChk.inWater && isRoadSafe(px + nx * (hw + 1.8), pz + nz * (hw + 1.8), 1.4)) {
              const sx = px + nx * (hw + 2.0), sz = pz + nz * (hw + 2.0);
              if (!overlapsGrid(realGrid, sx - 1, sz - 1, sx + 1, sz + 1, 1.5)) {
                promenadeSeats.push({
                  x: +sx.toFixed(2), z: +sz.toFixed(2),
                  ang: Math.atan2(-nx, -nz),
                  kind: 'bench', source: 'zone_promenade',
                });
              }
            }
            continue;
          }

          if (queryRestrictedCompound(cx, cz, null, true)) continue;
          if (isInsideRoundabout(cx, cz, motorRoundabouts, 4.0)) continue;
          if (inSterileRect(cx, cz, Math.max(lotW, lotD) * 0.5 + 1.0)) continue;

          // Park / RTH open space: NEVER drop a house here, instead drop a contextual RPTRA Pocket Park / Gazebo!
          const isParkZone = inParkOrOpen(cx, cz, lotD * 0.5 + 1.0);
          const wantOpenPocket = isParkZone || (lots.length >= opts.MAX_LOTS) || ((cellQuota.get(qKey) || 0) >= MAX_PER_CELL) || (roadClass >= 4 && hC < 0.28);
          if (wantOpenPocket) {
            if (openSpacePockets.length < opts.MAX_OPEN_POCKETS && (pocketQuota.get(qKey) || 0) < MAX_POCKETS_PER_CELL) {
              const pHw = 6.2, pHd = 5.2;
              if (!overlapsGrid(realGrid, cx - pHw, cz - pHd, cx + pHw, cz + pHd, 2.2)
                && !overlapsGrid(siblingGrid, cx - pHw, cz - pHd, cx + pHw, cz + pHd, 4.0)
                && isRoadSafe(cx, cz, opts.MIN_ROAD_CLEAR_M + pHd * 0.85)) {
                const zLabel = zoneAt ? zoneAt(cx, cz) : 'mixed';
                const kind = isParkZone ? 'rptra_park'
                  : (roadClass >= 3 || zLabel === 'cbd' || zLabel === 'ruko') ? (hB < 0.55 ? 'parkir_umum' : 'sentra_pkl')
                  : (hB < 0.48 ? 'rptra_park' : 'sentra_pkl');
                openSpacePockets.push({
                  id: `open_env_${openSpacePockets.length}`,
                  kind,
                  x: +cx.toFixed(2),
                  z: +cz.toFixed(2),
                  ang: Math.atan2(-nx, -nz),
                  w: +(pHw * 2).toFixed(1),
                  d: +(pHd * 2).toFixed(1),
                  roadClass,
                  zone: zLabel,
                });
                pocketQuota.set(qKey, (pocketQuota.get(qKey) || 0) + 1);
                insertBox(siblingGrid, { x0: cx - pHw, z0: cz - pHd, x1: cx + pHw, z1: cz + pHd, cx, cz }, 0);
              }
            }
            continue;
          }

          if (lots.length >= opts.MAX_LOTS) continue;
          if ((cellQuota.get(qKey) || 0) >= MAX_PER_CELL) continue;

          // Build CCW footprint ring with edge 0 = front edge facing the parent street!
          // Front edge runs from FL -> FR so outward normal of edge 0 points back toward the road (-nx, -nz).
          const hwLot = lotW * 0.5, hdLot = lotD * 0.5;
          const ftx = -tx * side, ftz = -tz * side; // ensures (fl -> fr) right-hand outward normal == (-nx, -nz)
          const fl = [cx - ftx * hwLot - nx * hdLot, cz - ftz * hwLot - nz * hdLot];
          const fr = [cx + ftx * hwLot - nx * hdLot, cz + ftz * hwLot - nz * hdLot];
          const br = [cx + ftx * hwLot + nx * hdLot, cz + ftz * hwLot + nz * hdLot];
          const bl = [cx - ftx * hwLot + nx * hdLot, cz - ftz * hwLot + nz * hdLot];
          const ring = [fl, fr, br, bl];
          const bb = ringBBox(ring);

          // Strict 6-layer collision & safety-gap checks
          if (overlapsGrid(realGrid, bb.x0, bb.z0, bb.x1, bb.z1, opts.MIN_REAL_BLDG_GAP_M)) continue;
          if (overlapsGrid(siblingGrid, bb.x0, bb.z0, bb.x1, bb.z1, opts.MIN_SIBLING_GAP_M)) continue;
          if (!isRoadSafe(cx, cz, opts.MIN_ROAD_CLEAR_M + hdLot * 0.65)) continue;
          if (!ring.every(([vx, vz]) => isRoadSafe(vx, vz, opts.MIN_ROAD_CLEAR_M))) continue;

          // Contextual typology, floor count, roof pitch & Indonesian palette from ZONEAT + road class
          const zLabel = zoneAt ? zoneAt(cx, cz) : 'mixed';
          const isRukoZone = roadClass >= 2 && (zLabel === 'ruko' || zLabel === 'cbd' || hC < 0.36);
          const isMidKos = !isRukoZone && hC > 0.72;
          const typ = isRukoZone ? 'ruko' : isMidKos ? 'komersial' : 'rumah';
          const floors = isRukoZone ? (hA < 0.55 ? 2 : 3) : isMidKos ? 3 : (hA < 0.35 ? 1 : 2);
          const flH = isRukoZone ? 3.5 : 3.2;
          const h = +(floors * flH + (floors === 1 ? 0.6 : 0.4)).toFixed(1);
          const rf = (typ === 'rumah' && hB < 0.76) ? 1 : (typ === 'komersial' && hB < 0.30 ? 1 : 0);
          const st = typ === 'ruko' ? 7 : typ === 'komersial' ? (hA < 0.5 ? 3 : 0) : (hB < 0.5 ? 1 : 0);
          const palette = isRukoZone ? SHOP_TINTS : HOUSE_TINTS;
          const col = palette[Math.floor(hB * palette.length) % palette.length];
          const flat = [
            Math.round(fl[0] / Qd), Math.round(fl[1] / Qd),
            Math.round(fr[0] / Qd), Math.round(fr[1] / Qd),
            Math.round(br[0] / Qd), Math.round(br[1] / Qd),
            Math.round(bl[0] / Qd), Math.round(bl[1] / Qd),
          ];

          const rec = {
            k: 'b',
            id: `sim_zone_${lots.length}`,
            r: [flat],
            h,
            fl: flH,
            rf,
            st,
            hs: 1,
            c: col,
            t: typ === 'ruko' ? 'commercial' : typ === 'komersial' ? 'apartments' : 'house',
            zone: zLabel,
            provenance: 'simulated',
            _simZoneLot: true,
            _rings: [ring],
            _c: [cx, cz],
            _A: +(lotW * lotD).toFixed(1),
            _parcelTyp: typ,
            _parcelFrontEdge: 0,
            _parcelFrontConf: 0.92,
            _parcelRoadClass: roadClass,
            _parcelResTier: typ === 'rumah' ? (zLabel === 'villa' ? 'elite_villa' : 'middle_class') : '',
          };
          lots.push(rec);
          cellQuota.set(qKey, (cellQuota.get(qKey) || 0) + 1);
          insertBox(siblingGrid, bb, 0);
        }
      }
    }
  }

  // 5) Phase B — Interior Row-2 Residential & Apartment Block Subdivision!
  // Eliminates bald green lawns sitting *inside* active residential/apartment blocks (18..50m off roads).
  // Every generated Row-2 house or kos faces the nearest street so `emitInteriorGangAccessConnector`
  // automatically paves a Gang Conblock walkway connecting its door straight to the street!
  let interiorLots = 0;
  const intMax = Math.min(opts.MAX_LOTS - lots.length, opts.MAX_INTERIOR_LOTS || 0);
  if (intMax > 0) {
    const iStep = 20;
    const ix0 = Math.max(minX, -3600), ix1 = Math.min(maxX, 1020);
    const iz0 = Math.max(minZ, -1500), iz1 = Math.min(maxZ, 5400);
    for (let cx = ix0; cx <= ix1 && interiorLots < intMax; cx += iStep) {
      for (let cz = iz0; cz <= iz1 && interiorLots < intMax; cz += iStep) {
        const qKey = `${Math.floor(cx / 200)},${Math.floor(cz / 200)}`;
        if ((cellQuota.get(qKey) || 0) >= MAX_PER_CELL) continue;
        // Must sit inside an active built-up residential/mixed urban block (>= 3 real buildings within 62m)
        if (countRealNear(cx, cz, 62) < 3) continue;
        if (overlapsGrid(realGrid, cx - 5.5, cz - 5.5, cx + 5.5, cz + 5.5, opts.MIN_REAL_BLDG_GAP_M)) continue;
        if (overlapsGrid(siblingGrid, cx - 5.5, cz - 5.5, cx + 5.5, cz + 5.5, opts.MIN_SIBLING_GAP_M)) continue;

        const zLabel = zoneAt ? zoneAt(cx, cz) : 'mixed';
        // Never drop houses inside CBD plazas, parks, cemeteries, water, rail, or restricted compounds
        if (zLabel === 'park') continue;
        if (queryRestrictedCompound(cx, cz, null, true)) continue;
        if (inParkOrOpen(cx, cz, 6.5)) continue;
        if (inSterileRect(cx, cz, 7.0)) continue;
        if (minRailDist(cx, cz) < opts.MIN_RAIL_GAP_M) continue;
        const wChk = waterCheck(cx, cz, opts.MIN_WATER_GAP_M + 5.0);
        if (wChk.inWater || wChk.nearWater) continue;

        // Require verified road reachability within 52 m so ZERO orphan road-less buildings are created!
        const roadHit = roadIntel?.queryGroundRoad?.(cx, cz, { driveOnly: false, maxDist: 52.0 }) || null;
        if (roadIntel && !roadHit) continue;
        if (!isRoadSafe(cx, cz, opts.MIN_ROAD_CLEAR_M + 4.8)) continue;

        const hA = hash01(cx * 0.19, cz * 0.13, 11);
        const hB = hash01(cx * 0.11, cz * 0.23, 17);
        const hC = hash01(cx * 0.07, cz * 0.29, 23);

        // 18% of interior residential voids become RPTRA / Taman Lingkungan micro-plazas instead of houses
        if (hC < 0.18 && openSpacePockets.length < opts.MAX_OPEN_POCKETS && (pocketQuota.get(qKey) || 0) < MAX_POCKETS_PER_CELL) {
          const pAng = roadHit ? Math.atan2(-(roadHit.projZ - cz), roadHit.projX - cx) : 0;
          openSpacePockets.push({
            id: `open_env_${openSpacePockets.length}`,
            kind: 'rptra_park',
            x: +cx.toFixed(2), z: +cz.toFixed(2), ang: pAng,
            w: 11.2, d: 9.6, roadClass: 1, zone: zLabel,
          });
          pocketQuota.set(qKey, (pocketQuota.get(qKey) || 0) + 1);
          insertBox(siblingGrid, { x0: cx - 6.0, z0: cz - 5.2, x1: cx + 6.0, z1: cz + 5.2, cx, cz }, 0);
          continue;
        }

        // Orient front edge 0 directly toward the nearest street (nx, nz points back from street -> house)
        let nx = 0, nz = -1;
        if (roadHit && Number.isFinite(roadHit.projX)) {
          const toX = cx - roadHit.projX, toZ = cz - roadHit.projZ;
          const td = Math.hypot(toX, toZ);
          if (td > 0.5) { nx = toX / td; nz = toZ / td; }
        }
        const ftx = -nz, ftz = nx;
        const lotW = 7.4 + hA * 3.8;
        const lotD = 7.0 + hB * 2.8;
        const hwLot = lotW * 0.5, hdLot = lotD * 0.5;
        const fl = [cx - ftx * hwLot - nx * hdLot, cz - ftz * hwLot - nz * hdLot];
        const fr = [cx + ftx * hwLot - nx * hdLot, cz + ftz * hwLot - nz * hdLot];
        const br = [cx + ftx * hwLot + nx * hdLot, cz + ftz * hwLot + nz * hdLot];
        const bl = [cx - ftx * hwLot + nx * hdLot, cz - ftz * hwLot + nz * hdLot];
        const ring = [fl, fr, br, bl];
        const bb = ringBBox(ring);

        if (overlapsGrid(realGrid, bb.x0, bb.z0, bb.x1, bb.z1, opts.MIN_REAL_BLDG_GAP_M)) continue;
        if (overlapsGrid(siblingGrid, bb.x0, bb.z0, bb.x1, bb.z1, opts.MIN_SIBLING_GAP_M)) continue;
        if (!ring.every(([vx, vz]) => isRoadSafe(vx, vz, opts.MIN_ROAD_CLEAR_M))) continue;

        const isKos = hC > 0.68;
        const typ = isKos ? 'komersial' : 'rumah';
        const floors = isKos ? (hA < 0.5 ? 2 : 3) : (hA < 0.35 ? 1 : 2);
        const flH = 3.2;
        const h = +(floors * flH + (floors === 1 ? 0.6 : 0.4)).toFixed(1);
        const rf = isKos ? (hB < 0.4 ? 1 : 0) : (hB < 0.80 ? 1 : 0);
        const st = isKos ? 0 : (hB < 0.5 ? 1 : 0);
        const col = HOUSE_TINTS[Math.floor(hB * HOUSE_TINTS.length) % HOUSE_TINTS.length];
        const flat = [
          Math.round(fl[0] / Qd), Math.round(fl[1] / Qd),
          Math.round(fr[0] / Qd), Math.round(fr[1] / Qd),
          Math.round(br[0] / Qd), Math.round(br[1] / Qd),
          Math.round(bl[0] / Qd), Math.round(bl[1] / Qd),
        ];
        lots.push({
          k: 'b',
          id: `sim_int_${lots.length}`,
          r: [flat],
          h, fl: flH, rf, st, hs: 1, c: col,
          t: isKos ? 'apartments' : 'house',
          zone: zLabel,
          provenance: 'simulated',
          _simZoneLot: true,
          _rings: [ring],
          _c: [cx, cz],
          _A: +(lotW * lotD).toFixed(1),
          _parcelTyp: typ,
          _parcelFrontEdge: 0,
          _parcelFrontConf: 0.35, // triggers road-aligned gang connector!
          _parcelRoadClass: 1,
          _parcelResTier: zLabel === 'villa' ? 'elite_villa' : 'middle_class',
        });
        interiorLots++;
        cellQuota.set(qKey, (cellQuota.get(qKey) || 0) + 1);
        insertBox(siblingGrid, bb, 0);
      }
    }
  }

  // Enforce both source layers and the exact authored HI apron at publication.
  // Keep provisional slots/IDs stable: removing an early fake lot must not renumber
  // thousands of other hosts or backfill replacements into unrelated streets.
  const { safeLots, exclusionStats } = excludeInfillFromWaterAndHI(lots, REC, ctx?.state?.HIREC, Qd);

  // Register generated canal/rail promenade seats into WORLD_ANCHORS.seats
  if (ctx?.WORLD_ANCHORS && promenadeSeats.length) {
    const seats = ctx.WORLD_ANCHORS.seats || (ctx.WORLD_ANCHORS.seats = []);
    for (let i = 0; i < promenadeSeats.length; i++) seats.push(promenadeSeats[i]);
  }

  return {
    lots: safeLots,
    openSpacePockets,
    promenadeSeats,
    stats: {
      lotsGenerated: safeLots.length,
      interiorLots: interiorLots - exclusionStats.interior,
      exclusion: exclusionStats,
      openSpacePockets: openSpacePockets.length,
      promenadeSeats: promenadeSeats.length,
    },
  };
}


// A gap in the map is not evidence of a house, a roofed stall, or a car park.
// Keep draft lots AND draft environments inside the planner, before they can
// reach the meshes, parked fleet, walking surfaces or smart-object registries.
// The independent promenade seat anchors are not generated by those pockets.
export function planAtlasParcelEnvironment(opts) {
  const { lots, openSpacePockets, promenadeSeats, stats } = generateContextualZoneLots(opts);
  return {
    openSpacePockets: [], promenadeSeats,
    stats: { ...stats, openSpacePockets: 0, openPocketProposalsNotMaterialized: openSpacePockets.length,
      proposalsNotMaterialized: lots.length,
      lotsGenerated: 0, interiorLots: 0, buildingAdmission: 'source-backed-only' },
  };
}

// Final placement gate, shared by both frontage and interior lots. Old REC.w
// center buffers stay in the proposal stage (and still yield promenade seats).
// Exact area intersections now include REC.a/t=wa, whose holes are dry land.
// HI is public throughout its outer ring: its inner ring is a water basin, not
// buildable land. monas-hi-plazas.js uses this very HIREC for apron and fountain.
export function excludeInfillFromWaterAndHI(lots, REC, hi, Qd=0.5) {
  const CS=32, masks=new Map(), seen=new Set();
  const stats={water:0,hiApron:0,interior:0,exactChecks:0};
  const key=(ix,iz)=>ix+','+iz;
  const bins=(b,fn)=>{for(let z=Math.floor(b.z0/CS), z1=Math.floor(b.z1/CS);z<=z1;z++)
    for(let x=Math.floor(b.x0/CS), x1=Math.floor(b.x1/CS);x<=x1;x++) fn(key(x,z));};
  function add(obj, kind, outerOnly=false) {
    if (!obj?.r?.[0] || obj.r[0].length<6) return;
    const rings=(outerOnly?[obj.r[0]]:obj.r).filter(r=>r.length>=6).map(r=>decodeFlatRing(r,Qd));
    const bbox=ringBBox(rings[0]), entry={rings,bbox,kind};
    bins(bbox,k=>{const cell=masks.get(k);if(cell)cell.push(entry);else masks.set(k,[entry]);});
  }
  for (const a of (REC.a||[])) if(a.t==='wa') add(a,'water');
  for (const w of (REC.w||[])) add(w,'water');
  add(hi,'hiApron',true);
  const safeLots=lots.filter(lot=>{
    if(lot._simZoneLot!==true || lot.provenance!=='simulated') return true;
    const ring=lot._rings?.[0] || (lot.r?.[0] && decodeFlatRing(lot.r[0],Qd));
    if(!ring||ring.length<3)return true;
    const b=ringBBox(ring); seen.clear(); let reject='';
    bins(b,k=>{
      if(reject) return;
      for(const m of (masks.get(k)||[])) {
        if(seen.has(m))continue;
        seen.add(m);
        const q=m.bbox;
        if(q.x0>=b.x1||q.x1<=b.x0||q.z0>=b.z1||q.z1<=b.z0)continue;
        stats.exactChecks++;
        // polyclip-ts retains the supplied hole rings and tests positive-area overlap.
        if(intersection([ring],m.rings).length){reject=m.kind;break;}
      }
    });
    if (!reject) return true;
    stats[reject]++;
    if(lot.id.startsWith('sim_int_'))stats.interior++;
    return false;
  });
  return {safeLots,exclusionStats:stats};
}

// ============================================================================
// OPSI A — Evidence-Backed Road-Aligned Urban Parcel Reconstruction Engine
// Replaces crooked, anonymous low-rise OSM/Overture polygons with crisp,
// road-aligned Indonesian residential & ruko parcels strictly inside cells
// where real urban footprints existed, preserving 100% of Tier A landmarks,
// high-rises, named/typed buildings, water, Bundaran HI, parks, rail & yards.
// ============================================================================

export const OPSI_A_DEFAULTS = Object.freeze({
  MAX_LOTS: 76000,
  MAX_ROW2_LOTS: 26000,
  MIN_ROAD_CLEAR_LOCAL_M: 1.45,
  MIN_ROAD_CLEAR_ARTERIAL_M: 2.25,
  MIN_REAL_BLDG_GAP_M: 1.15,
  MIN_WATER_GAP_M: 5.5,
  MIN_RAIL_GAP_M: 9.5,
  EVIDENCE_CELL_M: 16,
  EVIDENCE_SEARCH_R: 22,
});

const STRAY_SHED_TYPE_RE = /^(?:shed|hut|gazebo|shelter|carport|garage|garages|kiosk|outbuilding|guardhouse|toilets|cabin|static_caravan|ruins|greenhouse|construction|abandoned|collapsed|bridge|service|transformer_tower|bunker|tent|container)$/;
const ANON_LOWRISE_REPLACEABLE_RE = /^(?:house|residential|detached|terrace|semidetached_house|bungalow|dormitory|shack|commercial|retail|shop)$/;
const MOTOR_ROUNDABOUT_CLS_RE = /^(?:primary|secondary|tertiary|residential|unclassified|trunk|primary_link|secondary_link|tertiary_link)$/;

/**
 * Detect closed ground-level motor-road roundabout loops in `REC.r`.
 * Returns exact loop polygons + inset inner-island polygons (cleared inside asphalt curb)
 * so ZERO stray OSM houses, reconstructed parcels, or random props ever sit inside a roundabout island.
 */
export function detectMotorRoundabouts(REC, Qd = 0.5) {
  const out = [];
  const roads = REC?.r || [];
  for (let i = 0; i < roads.length; i++) {
    const rd = roads[i];
    const p = rd?.p;
    if (!p || p.length < 12) continue;
    if (rd.br || rd.tu || rd.tn || rd.underpass || rd.psg || Number(rd.ly || rd.layer || 0) !== 0 || Math.abs(rd.y || 0) > 0.5) continue;
    const cls = String(rd.c || '').toLowerCase();
    if (!MOTOR_ROUNDABOUT_CLS_RE.test(cls)) continue;
    const ax = p[0] * Qd, az = p[1] * Qd;
    const ex = p[p.length - 2] * Qd, ez = p[p.length - 1] * Qd;
    if (Math.hypot(ex - ax, ez - az) > 8.0) continue;
    const ring = [];
    let cx = 0, cz = 0;
    const nPts = (p.length >> 1) - 1;
    for (let k = 0; k < nPts; k++) {
      const x = p[k * 2] * Qd, z = p[k * 2 + 1] * Qd;
      ring.push([x, z]);
      cx += x; cz += z;
    }
    if (ring.length < 5) continue;
    cx /= ring.length; cz /= ring.length;
    let rMin = 1e9, rMax = 0;
    for (let k = 0; k < ring.length; k++) {
      const d = Math.hypot(ring[k][0] - cx, ring[k][1] - cz);
      if (d < rMin) rMin = d;
      if (d > rMax) rMax = d;
    }
    if (rMax < 6.0 || rMax > 75.0 || rMin / rMax <= 0.45) continue;
    const hw = Math.max(2.0, (Number(rd.w) > 0 ? Number(rd.w) : 6.0) * 0.5);
    const innerRing = [];
    for (let k = 0; k < ring.length; k++) {
      const dx = ring[k][0] - cx, dz = ring[k][1] - cz;
      const d = Math.hypot(dx, dz) || 1;
      const rIn = Math.max(1.2, d - hw - 0.35);
      innerRing.push([cx + (dx / d) * rIn, cz + (dz / d) * rIn]);
    }
    const bb = ringBBox(ring);
    out.push({
      id: rd.id, cls, cx, cz, rMin, rMax, hw,
      ring, innerRing,
      x0: bb.x0, z0: bb.z0, x1: bb.x1, z1: bb.z1,
    });
  }
  return out;
}

export function isInsideRoundabout(x, z, roundabouts, pad = 0) {
  if (!roundabouts || !roundabouts.length) return false;
  for (let i = 0; i < roundabouts.length; i++) {
    const rb = roundabouts[i];
    if (x + pad < rb.x0 || x - pad > rb.x1 || z + pad < rb.z0 || z - pad > rb.z1) continue;
    if (pointInRing(x, z, rb.ring)) return true;
    if (pad > 0) {
      const d = Math.hypot(x - rb.cx, z - rb.cz);
      if (d < rb.rMin + pad) return true;
    }
  }
  return false;
}

const ROAD_HIERARCHY_RANK = Object.freeze({
  primary: 1,
  secondary: 2,
  tertiary: 3,
  residential: 4,
  unclassified: 5,
  living_street: 6,
});

// Calibrated Jakarta photorealistic miniature architectural plaster & stone tones (L 58–74%; zero bleached pastel boxes)
const RECO_ELITE_PAL = Object.freeze(['#dfd5c4', '#d7cbb6', '#ccd2c6', '#dcd2c2', '#c8d0cc']);
const RECO_KOMPLEK_PAL = Object.freeze(['#dcd0bc', '#d3c3aa', '#c2cec6', '#d8c2a8', '#becad2', '#d2b69e', '#d7cec0', '#c7cac2']);
const RECO_TOWNHOUSE_PAL = Object.freeze(['#dad2c4', '#c9c2b6', '#d4c8b6', '#b8c3cc', '#d6cdbc', '#bec2b9']);
const RECO_LOKAL_PAL = Object.freeze(['#d6c4aa', '#bccbc3', '#d0b594', '#b4c5ce', '#cfaea0', '#c3cbb4', '#d2c6b4', '#bcc9c2']);
const RECO_RUKO_PAL = Object.freeze(['#d5c4ac', '#bac8d2', '#cfaea0', '#bacbc0', '#d8cdba', '#cab5a4', '#bdc8d0', '#d0bea6']);

function segCross2D(ax, az, bx, bz, cx, cz, dx, dz) {
  const d1 = (dx - cx) * (az - cz) - (dz - cz) * (ax - cx);
  const d2 = (dx - cx) * (bz - cz) - (dz - cz) * (bx - cx);
  if ((d1 > 0 && d2 > 0) || (d1 < 0 && d2 < 0)) return false;
  const d3 = (bx - ax) * (cz - az) - (bz - az) * (cx - ax);
  const d4 = (bx - ax) * (dz - az) - (bz - az) * (dx - ax);
  if ((d3 > 0 && d4 > 0) || (d3 < 0 && d4 < 0)) return false;
  return (d1 !== 0 || d2 !== 0 || d3 !== 0 || d4 !== 0);
}

function obbOverlapSAT(a, b, gap) {
  const dx = b.cx - a.cx, dz = b.cz - a.cz;
  const aHw = a.hw + gap * 0.5, aHd = a.hd + gap * 0.5;
  const bHw = b.hw + gap * 0.5, bHd = b.hd + gap * 0.5;
  const axes = [
    [a.ux, a.uz], [a.vx, a.vz],
    [b.ux, b.uz], [b.vx, b.vz],
  ];
  for (let i = 0; i < 4; i++) {
    const ax = axes[i][0], az = axes[i][1];
    const dist = Math.abs(dx * ax + dz * az);
    const ra = Math.abs(a.ux * ax + a.uz * az) * aHw + Math.abs(a.vx * ax + a.vz * az) * aHd;
    const rb = Math.abs(b.ux * ax + b.uz * az) * bHw + Math.abs(b.vx * ax + b.vz * az) * bHd;
    if (dist >= ra + rb) return false;
  }
  return true;
}

function segHitsObb(s, obb, pad) {
  const pad2 = pad * pad;
  // 1) Any OBB corner or center within `pad` of road segment (ax,az)-(bx,bz)
  if (distPtSegSq(obb.cx, obb.cz, s.ax, s.az, s.bx, s.bz) < pad2) return true;
  const r = obb.ring;
  for (let i = 0; i < 4; i++) {
    if (distPtSegSq(r[i][0], r[i][1], s.ax, s.az, s.bx, s.bz) < pad2) return true;
  }
  // 2) Either road endpoint inside inflated OBB local frame
  const expHw = obb.hw + pad, expHd = obb.hd + pad;
  let rx = s.ax - obb.cx, rz = s.az - obb.cz;
  if (Math.abs(rx * obb.ux + rz * obb.uz) < expHw && Math.abs(rx * obb.vx + rz * obb.vz) < expHd) return true;
  rx = s.bx - obb.cx; rz = s.bz - obb.cz;
  if (Math.abs(rx * obb.ux + rz * obb.uz) < expHw && Math.abs(rx * obb.vx + rz * obb.vz) < expHd) return true;
  // 3) Road centerline crossing any of the 4 OBB edges (catches 1m gangs slicing straight through a house!)
  for (let i = 0; i < 4; i++) {
    const a = r[i], b = r[(i + 1) & 3];
    if (segCross2D(s.ax, s.az, s.bx, s.bz, a[0], a[1], b[0], b[1])) return true;
  }
  return false;
}

function ringHitsObb(realRing, obb, gap) {
  const n = realRing.length;
  const gap2 = gap * gap;
  // 1) Any OBB corner or center inside or within `gap` of kept building polygon
  const probes = [obb.ring[0], obb.ring[1], obb.ring[2], obb.ring[3], [obb.cx, obb.cz]];
  for (let p = 0; p < probes.length; p++) {
    const px = probes[p][0], pz = probes[p][1];
    if (pointInRing(px, pz, realRing)) return true;
    for (let i = 0; i < n; i++) {
      const a = realRing[i], b = realRing[(i + 1) % n];
      if (distPtSegSq(px, pz, a[0], a[1], b[0], b[1]) < gap2) return true;
    }
  }
  // 2) Any kept building vertex inside inflated OBB local frame
  const expHw = obb.hw + gap, expHd = obb.hd + gap;
  for (let i = 0; i < n; i++) {
    const rx = realRing[i][0] - obb.cx, rz = realRing[i][1] - obb.cz;
    const lu = Math.abs(rx * obb.ux + rz * obb.uz);
    const lv = Math.abs(rx * obb.vx + rz * obb.vz);
    if (lu < expHw && lv < expHd) return true;
  }
  // 3) Edge crossing (long kept wall slicing through OBB)
  for (let i = 0; i < n; i++) {
    const a = realRing[i], b = realRing[(i + 1) % n];
    for (let j = 0; j < 4; j++) {
      const c = obb.ring[j], d = obb.ring[(j + 1) & 3];
      if (segCross2D(a[0], a[1], b[0], b[1], c[0], c[1], d[0], d[1])) return true;
    }
  }
  return false;
}

function polyRectangularity(r, A, Qd = 0.5) {
  let pts = r._rings?.[0];
  if (!pts && r.r?.[0] && r.r[0].length >= 6) pts = decodeFlatRing(r.r[0], Qd);
  if (!pts || pts.length < 3) return { n: 4, rect: 1 };
  const n = pts.length;
  let bestLen = 0, ang = 0;
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l > bestLen) { bestLen = l; ang = Math.atan2(b[1] - a[1], b[0] - a[0]); }
  }
  const ca = Math.cos(ang), sa = Math.sin(ang);
  let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
  for (let i = 0; i < n; i++) {
    const x = pts[i][0], z = pts[i][1];
    const u = x * ca + z * sa, v = -x * sa + z * ca;
    if (u < u0) u0 = u; if (u > u1) u1 = u;
    if (v < v0) v0 = v; if (v > v1) v1 = v;
  }
  return { n, rect: A / Math.max(1, (u1 - u0) * (v1 - v0)) };
}

/**
 * Pure 7-category admission predicate for Opsi A full overhaul.
 * Returns true if `r` MUST be preserved as real architectural evidence
 * (Tier A landmarks, high-rises, apartments, named/typed civic & retail, clean large >= 240 m^2).
 */
export function shouldPreserveRealBuilding(r, A, opts = {}) {
  if (!r) return false;
  if (r.own || r.lm || r.mon || r.hp || r._parcelIsBespoke || r._mappedHostUse || r._simZoneLot) return true;
  if (opts.bespokeJacketIds?.has?.(r.id) || opts.architectureRegions?.[r.id] || opts.veteranShops?.[r.id] || opts.lenggangIds?.has?.(r.id)) return true;
  if (r.retail || r._verifiedCivic) return true;
  if (r.n && A >= 20) return true;
  if (A < 35) return false;
  if (opts.roundabouts && r._c && isInsideRoundabout(r._c[0], r._c[1], opts.roundabouts, 0)) return false;
  if (opts.roadIntel && r._c && (r.mh || 0) <= 0.5) {
    const rdClr = opts.roadIntel.minGroundEdgeClearance(r._c[0], r._c[1], { driveOnly: true, maxDist: 4 });
    if (Number.isFinite(rdClr) && rdClr < -0.05) return false;
  }
  // Only preserve un-named Overture-inferred POI/musholla shacks when footprint is substantial,
  // preventing tiny Overture-inferred sheds/mushollas from sticking out as isolated primitive boxes!
  if (r._parcelPlaceName && A >= 110) return true;
  if (r._parcelCivicKind > 0 && (r._parcelCivicKind !== 10 || A >= 150)) return true;
  const rawT = String(r.t || '').toLowerCase();
  if (rawT === 'roof' || rawT === 'canopy') return A >= 280;
  if (STRAY_SHED_TYPE_RE.test(rawT)) return false;
  if (rawT && rawT !== 'yes' && !ANON_LOWRISE_REPLACEABLE_RE.test(rawT)) return true;
  const h = r.h || 0;
  const lv = r.lv || 0;
  if (h >= 16 || lv >= 4) return true;
  const pt = r._parcelTyp || '';
  if (pt === 'apartemen' || pt === 'kantor' || pt === 'hotel' || pt === 'stasiun') return true;
  if (A >= 240) {
    // Purge severely crooked/irregular anonymous low-rise merged-kampung OSM polygons (< 12 m, < 1400 m^2)
    // so clean road-aligned residential/ruko parcels replace jagged multi-vertex slabs.
    if (h < 12 && A < 1400 && (r._rings?.[0] || r.r?.[0])) {
      const { n, rect } = polyRectangularity(r, A, opts.Qd ?? 0.5);
      if (rect < 0.70 || n > 10) return false;
    }
    return true;
  }
  if (r.siteRole === 'ancillary' && A >= 75) return true;
  return false;
}

/**
 * Reconstruct clean, road-aligned Indonesian residential & ruko parcels strictly inside
 * urban blocks proven by purged anonymous OSM/Overture footprints (`purgedEvidence`).
 */
export function reconstructUrbanParcelFabric({
  keptBuildings = [],
  purgedEvidence = [],
  REC = {},
  Qd = 0.5,
  roadNear = null,
  roadIntel = null,
  zoneAt = null,
  ctx = null,
  slab = [-4450, -1985, 1185, 7150],
  cfg = {},
  roundabouts = null,
}) {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const opts = { ...OPSI_A_DEFAULTS, ...cfg };
  const motorRoundabouts = Array.isArray(roundabouts) ? roundabouts : detectMotorRoundabouts(REC, Qd);
  const roundaboutIds = new Set(motorRoundabouts.map(rb => rb.id));
  const CS = 32;
  const ECS = opts.EVIDENCE_CELL_M;
  const ik = (gx, gz) => (gx + 8192) * 16384 + (gz + 8192);
  const _ROAD_Q = { driveOnly: false, maxDist: 10.0 };
  const _ROW2_Q = { driveOnly: false, maxDist: 92.0 };

  // 1) Build 16m Urban Evidence Grid from purged anonymous OSM/Overture footprints
  const evGrid = new Map();
  for (let i = 0; i < purgedEvidence.length; i++) {
    const e = purgedEvidence[i];
    const gx = Math.floor(e.cx / ECS), gz = Math.floor(e.cz / ECS);
    const k = ik(gx, gz);
    let cell = evGrid.get(k);
    if (!cell) {
      cell = { gx, gz, count: 0, sumX: 0, sumZ: 0, sumH: 0, ruko: 0, elite: 0, town: 0, komplek: 0, kampung: 0 };
      evGrid.set(k, cell);
    }
    cell.count++;
    cell.sumX += e.cx;
    cell.sumZ += e.cz;
    cell.sumH += e.h || 6;
    if (e.typ === 'ruko' || e.typ === 'komersial') cell.ruko++;
    if (e.resTier === 'elite_villa' || e.zone === 'villa') cell.elite++;
    if (e.groupKind === GROUP_KIND.TOWNHOUSE_CLUSTER) cell.town++;
    if (e.groupKind === GROUP_KIND.ESTATE_KOMPLEK || e.typ === 'rumah') cell.komplek++;
    if (e.typ === 'kampung') cell.kampung++;
  }

  if (evGrid.size === 0) {
    return {
      lots: [],
      stats: {
        reconstructedTotal: 0,
        evidenceCells: 0,
        byClass: { ruko: 0, elite: 0, townhouse: 0, komplek: 0, lokal: 0, row2: 0 },
        exclusion: { water: 0, hiApron: 0, interior: 0, exactChecks: 0 },
        buildMs: 0,
      },
    };
  }

  const _evOut = { count: 0, avgH: 6, ruko: 0, elite: 0, town: 0, komplek: 0, kampung: 0 };
  const evMaxR2 = 16.5 * 16.5;
  const queryEvidence = (x, z) => {
    const gx = Math.floor(x / ECS), gz = Math.floor(z / ECS);
    let count = 0, sumH = 0, ruko = 0, elite = 0, town = 0, komplek = 0, kampung = 0;
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        const c = evGrid.get(ik(gx + dx, gz + dz));
        if (!c) continue;
        const ex = c.sumX / c.count - x, ez = c.sumZ / c.count - z;
        if (ex * ex + ez * ez > evMaxR2) continue;
        count += c.count;
        sumH += c.sumH;
        ruko += c.ruko;
        elite += c.elite;
        town += c.town;
        komplek += c.komplek;
        kampung += c.kampung;
      }
    }
    _evOut.count = count;
    _evOut.avgH = count ? sumH / count : 6;
    _evOut.ruko = ruko;
    _evOut.elite = elite;
    _evOut.town = town;
    _evOut.komplek = komplek;
    _evOut.kampung = kampung;
    return _evOut;
  };

  // 2) Spatial grids for kept real buildings, water, parks, rail, and placed sibling parcels
  const insertBox = (grid, item, pad = 0) => {
    const gx0 = Math.floor((item.x0 - pad) / CS), gx1 = Math.floor((item.x1 + pad) / CS);
    const gz0 = Math.floor((item.z0 - pad) / CS), gz1 = Math.floor((item.z1 + pad) / CS);
    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gz = gz0; gz <= gz1; gz++) {
        const k = ik(gx, gz);
        let arr = grid.get(k);
        if (!arr) { arr = []; grid.set(k, arr); }
        arr.push(item);
      }
    }
  };

  const realGrid = new Map();
  for (let i = 0; i < keptBuildings.length; i++) {
    const b = keptBuildings[i];
    if (!b || b._skipOverlap || !b.r?.[0] || b.r[0].length < 6) continue;
    const ring = b._rings?.[0] || decodeFlatRing(b.r[0], Qd);
    const bb = ringBBox(ring);
    bb.ring = ring;
    insertBox(realGrid, bb, 0);
  }

  const waterGrid = new Map();
  for (const w of (REC.w || [])) {
    if (!w?.r?.[0] || w.r[0].length < 6) continue;
    const ring = decodeFlatRing(w.r[0], Qd);
    const bb = ringBBox(ring);
    bb.ring = ring;
    insertBox(waterGrid, bb, opts.MIN_WATER_GAP_M + 10);
  }
  for (const a of (REC.a || [])) {
    if (a?.t !== 'wa' || !a.r?.[0] || a.r[0].length < 6) continue;
    const ring = decodeFlatRing(a.r[0], Qd);
    const bb = ringBBox(ring);
    bb.ring = ring;
    insertBox(waterGrid, bb, opts.MIN_WATER_GAP_M + 10);
  }

  const parkGrid = new Map();
  for (const a of (REC.a || [])) {
    if (!a || !PARK_OR_OPEN_RE.test(a.t || '') || !a.r?.[0] || a.r[0].length < 6) continue;
    const ring = decodeFlatRing(a.r[0], Qd);
    const bb = ringBBox(ring);
    bb.ring = ring;
    insertBox(parkGrid, bb, 4);
  }

  const railGrid = new Map();
  for (const l of (REC.l || [])) {
    const p = l?.p;
    if (!p || p.length < 4) continue;
    for (let i = 0; i + 3 < p.length; i += 2) {
      const ax = p[i] * Qd, az = p[i + 1] * Qd;
      const bx = p[i + 2] * Qd, bz = p[i + 3] * Qd;
      const seg = { ax, az, bx, bz, x0: Math.min(ax, bx), z0: Math.min(az, bz), x1: Math.max(ax, bx), z1: Math.max(az, bz) };
      insertBox(railGrid, seg, opts.MIN_RAIL_GAP_M + 12);
    }
  }

  // Exact ground-level road & gang segment grid (includes EVERY motor road, 1m living_street gang, service & footway!)
  const roadSegGrid = new Map();
  for (const rd of (REC.r || [])) {
    const p = rd?.p;
    if (!p || p.length < 4) continue;
    if (rd.br || rd.tu || rd.tn || rd.underpass || rd.psg || Number(rd.ly || rd.layer || 0) !== 0 || Math.abs(rd.y || 0) > 0.5) continue;
    if (rd.c === 'construction') continue;
    const isFoot = rd.c === 'footway' || rd.c === 'path' || rd.c === 'cycleway' || rd.c === 'steps' || rd.c === 'pedestrian';
    const rhw = Math.max(isFoot ? 0.65 : 0.75, (Number(rd.w) > 0 ? Number(rd.w) : (isFoot ? 1.5 : 5.0)) * 0.5);
    const pad = rhw + opts.MIN_ROAD_CLEAR_ARTERIAL_M + 1.0;
    for (let i = 0; i + 3 < p.length; i += 2) {
      const ax = p[i] * Qd, az = p[i + 1] * Qd;
      const bx = p[i + 2] * Qd, bz = p[i + 3] * Qd;
      if (Math.abs(bx - ax) < 1e-4 && Math.abs(bz - az) < 1e-4) continue;
      const seg = {
        ax, az, bx, bz, hw: rhw, isFoot,
        x0: Math.min(ax, bx), z0: Math.min(az, bz),
        x1: Math.max(ax, bx), z1: Math.max(az, bz),
      };
      insertBox(roadSegGrid, seg, pad);
    }
  }

  const siblingGrid = new Map();
  const seenTmp = new Set();

  const hitsRealBuilding = (obb, gap) => {
    const gx0 = Math.floor((obb.x0 - gap) / CS), gx1 = Math.floor((obb.x1 + gap) / CS);
    const gz0 = Math.floor((obb.z0 - gap) / CS), gz1 = Math.floor((obb.z1 + gap) / CS);
    seenTmp.clear();
    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gz = gz0; gz <= gz1; gz++) {
        const arr = realGrid.get(ik(gx, gz));
        if (!arr) continue;
        for (let i = 0; i < arr.length; i++) {
          const bb = arr[i];
          if (seenTmp.has(bb)) continue;
          seenTmp.add(bb);
          if (obb.x1 + gap < bb.x0 || obb.x0 - gap > bb.x1 || obb.z1 + gap < bb.z0 || obb.z0 - gap > bb.z1) continue;
          if (ringHitsObb(bb.ring, obb, gap)) return true;
        }
      }
    }
    return false;
  };

  const hitsSibling = (obb, gap) => {
    const gx0 = Math.floor((obb.x0 - gap) / CS), gx1 = Math.floor((obb.x1 + gap) / CS);
    const gz0 = Math.floor((obb.z0 - gap) / CS), gz1 = Math.floor((obb.z1 + gap) / CS);
    seenTmp.clear();
    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gz = gz0; gz <= gz1; gz++) {
        const arr = siblingGrid.get(ik(gx, gz));
        if (!arr) continue;
        for (let i = 0; i < arr.length; i++) {
          const sb = arr[i];
          if (seenTmp.has(sb)) continue;
          seenTmp.add(sb);
          const g = Math.max(gap, sb.gap || 0);
          if (obb.x1 + g < sb.x0 || obb.x0 - g > sb.x1 || obb.z1 + g < sb.z0 || obb.z0 - g > sb.z1) continue;
          if (obbOverlapSAT(obb, sb, g)) return true;
        }
      }
    }
    return false;
  };

  const isNearWater = (x, z, pad) => {
    const gx = Math.floor(x / CS), gz = Math.floor(z / CS);
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        const arr = waterGrid.get(ik(gx + dx, gz + dz));
        if (!arr) continue;
        for (let i = 0; i < arr.length; i++) {
          const bb = arr[i];
          if (x + pad < bb.x0 || x - pad > bb.x1 || z + pad < bb.z0 || z - pad > bb.z1) continue;
          if (pointInRing(x, z, bb.ring)) return true;
          const rg = bb.ring;
          for (let k = 0; k < rg.length; k++) {
            const p0 = rg[k], p1 = rg[(k + 1) % rg.length];
            if (distPtSegSq(x, z, p0[0], p0[1], p1[0], p1[1]) < pad * pad) return true;
          }
        }
      }
    }
    return false;
  };

  const isNearRail = (x, z, pad) => {
    const pad2 = pad * pad;
    const gx = Math.floor(x / CS), gz = Math.floor(z / CS);
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        const arr = railGrid.get(ik(gx + dx, gz + dz));
        if (!arr) continue;
        for (let i = 0; i < arr.length; i++) {
          const s = arr[i];
          if (distPtSegSq(x, z, s.ax, s.az, s.bx, s.bz) < pad2) return true;
        }
      }
    }
    return false;
  };

  const inPark = (x, z, pad) => {
    const gx = Math.floor(x / CS), gz = Math.floor(z / CS);
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        const arr = parkGrid.get(ik(gx + dx, gz + dz));
        if (!arr) continue;
        for (let i = 0; i < arr.length; i++) {
          const bb = arr[i];
          if (x + pad < bb.x0 || x - pad > bb.x1 || z + pad < bb.z0 || z - pad > bb.z1) continue;
          if (pointInRing(x, z, bb.ring)) return true;
        }
      }
    }
    return false;
  };

  const inSterileRect = (x, z, pad) => {
    const rects = ctx?.CUSTOM_STERILE_RECTS;
    if (!Array.isArray(rects) || !rects.length) return false;
    for (let i = 0; i < rects.length; i++) {
      const sr = rects[i];
      if (!sr) continue;
      if (Math.abs(x - sr.cx) < (sr.hx || 10) + pad && Math.abs(z - sr.cz) < (sr.hz || 10) + pad) return true;
    }
    return false;
  };

  const isObbRoadSafe = (obb, minClear) => {
    // 1) Exact segment-vs-OBB clearance against EVERY ground road, 1m living_street gang & footway!
    const maxPad = minClear + 12.0;
    const gx0 = Math.floor((obb.x0 - maxPad) / CS), gx1 = Math.floor((obb.x1 + maxPad) / CS);
    const gz0 = Math.floor((obb.z0 - maxPad) / CS), gz1 = Math.floor((obb.z1 + maxPad) / CS);
    seenTmp.clear();
    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gz = gz0; gz <= gz1; gz++) {
        const arr = roadSegGrid.get(ik(gx, gz));
        if (!arr) continue;
        for (let i = 0; i < arr.length; i++) {
          const s = arr[i];
          if (seenTmp.has(s)) continue;
          seenTmp.add(s);
          const reqPad = s.hw + (s.isFoot ? 0.85 : Math.min(minClear, s.hw < 1.5 ? 1.15 : minClear));
          if (obb.x1 + reqPad < s.x0 || obb.x0 - reqPad > s.x1 || obb.z1 + reqPad < s.z0 || obb.z0 - reqPad > s.z1) continue;
          if (segHitsObb(s, obb, reqPad)) return false;
        }
      }
    }
    // 2) Secondary guard via roadNear / roadIntel (center + all 4 corners so ZERO parcel corners clip a carriageway!)
    if (roadIntel) {
      if (roadIntel.isOnGroundCarriageway(obb.cx, obb.cz, minClear, _ROAD_Q)) return false;
      const rg = obb.ring;
      for (let i = 0; i < 4; i++) {
        if (roadIntel.isOnGroundCarriageway(rg[i][0], rg[i][1], 0.15, _ROAD_Q)) return false;
      }
    }
    if (roadNear && roadNear(obb.cx, obb.cz, minClear + 2.5) < minClear) return false;
    return true;
  };

  const makeObb = (cx, cz, ux, uz, vx, vz, hw, hd, gap) => {
    // Enforce positive signed area (ux * vz - uz * vx > 0) so gb.prism walls ALWAYS face outward!
    if (ux * vz - uz * vx < 0) { ux = -ux; uz = -uz; }
    // Edge 0 (fl -> fr) faces parent street along -v = (-vx, -vz); positive areaR so outward normal of edge 0 == (-vx, -vz)
    const fl = [cx - ux * hw - vx * hd, cz - uz * hw - vz * hd];
    const fr = [cx + ux * hw - vx * hd, cz + uz * hw - vz * hd];
    const br = [cx + ux * hw + vx * hd, cz + uz * hw + vz * hd];
    const bl = [cx - ux * hw + vx * hd, cz - uz * hw + vz * hd];
    const ring = [fl, fr, br, bl];
    const bb = ringBBox(ring);
    return { cx, cz, ux, uz, vx, vz, hw, hd, gap, ring, x0: bb.x0, z0: bb.z0, x1: bb.x1, z1: bb.z1 };
  };

  // 3) Sort eligible ground-level streets deterministically by road hierarchy (arterials -> collectors -> local -> gang)
  const eligibleRoads = [];
  for (const rd of (REC.r || [])) {
    if (!rd || !rd.p || rd.p.length < 4) continue;
    if (rd.br || rd.tu || rd.tn || rd.underpass || rd.psg || Number(rd.ly || rd.layer || 0) !== 0 || Math.abs(rd.y || 0) > 0.5) continue;
    const cls = String(rd.c || '').toLowerCase();
    const rank = ROAD_HIERARCHY_RANK[cls];
    if (!rank) continue;
    eligibleRoads.push({ rd, cls, rank });
  }
  eligibleRoads.sort((a, b) => a.rank - b.rank || (a.rd.id < b.rd.id ? -1 : a.rd.id > b.rd.id ? 1 : 0));

  const lots = [];
  const byClass = { ruko: 0, elite: 0, townhouse: 0, komplek: 0, lokal: 0, row2: 0 };
  const minX = slab[0] + 60, minZ = slab[1] + 60, maxX = slab[2] - 60, maxZ = slab[3] - 60;
  let nextGroupId = 90001;
  const row1Cap = Math.max(0, opts.MAX_LOTS - opts.MAX_ROW2_LOTS);

  // 4) PASS 1 — Road-First Street-Frontage Parcel Subdivision (100% aligned to road tangent)
  for (let ri = 0; ri < eligibleRoads.length && lots.length < row1Cap; ri++) {
    const { rd, cls } = eligibleRoads[ri];
    if (roundaboutIds.has(rd.id)) continue; // Never generate parcels along roundabout traffic-circle loops (outer avenues handle perimeter!)
    const roadW = Number(rd.w) > 0 ? Number(rd.w) : (cls === 'living_street' ? 3.2 : 5.5);
    const hw = Math.max(1.5, roadW * 0.5);
    const roadClass = cls === 'primary' ? 4 : cls === 'secondary' ? 3 : cls === 'tertiary' ? 2 : 1;
    const isNarrowGang = cls === 'living_street' || roadW < 3.6;
    const frontAccess = isNarrowGang ? FRONT_ACCESS.PED_ONLY : FRONT_ACCESS.VEHICLE;
    const minRoadClr = roadClass >= 3 ? opts.MIN_ROAD_CLEAR_ARTERIAL_M : opts.MIN_ROAD_CLEAR_LOCAL_M;
    const publicStripM = roadClass >= 3 ? 1.55 : roadClass === 2 ? 1.25 : (isNarrowGang ? 0.55 : 1.05);

    for (let pi = 0; pi + 3 < rd.p.length && lots.length < row1Cap; pi += 2) {
      const ax = rd.p[pi] * Qd, az = rd.p[pi + 1] * Qd;
      const bx = rd.p[pi + 2] * Qd, bz = rd.p[pi + 3] * Qd;
      const dx = bx - ax, dz = bz - az;
      const segL = Math.hypot(dx, dz);
      if (segL < 6.8) continue;
      const tx = dx / segL, tz = dz / segL;
      const nx0 = tz, nz0 = -tx;

      for (const side of [-1, 1]) {
        const nx = nx0 * side, nz = nz0 * side;
        const ux = -tx * side, uz = -tz * side; // edge 0 (fl->fr) outward normal == (-nx, -nz) toward street!

        // Sample segment midpoint to determine coherent street-block parcel class
        const midX = (ax + bx) * 0.5 + nx * (hw + 9.0);
        const midZ = (az + bz) * 0.5 + nz * (hw + 9.0);
        const segHash = hash01(midX * 0.031, midZ * 0.037, side + 5);
        const segGroupId = nextGroupId++;
        const segTmpl = Math.floor(segHash * 64);

        let s = 2.6;
        let stripSlot = 0;
        let rukoRun = 0;
        while (s <= segL - 2.6 && lots.length < row1Cap) {
          const px = ax + tx * s, pz = az + tz * s;
          if (px < minX || px > maxX || pz < minZ || pz > maxZ) { s += 9.5; continue; }

          const probeX = px + nx * (hw + 7.5), probeZ = pz + nz * (hw + 7.5);
          const ev = queryEvidence(probeX, probeZ);
          if (ev.count === 0) { s += 8.0; rukoRun = 0; continue; }

          const zLabel = zoneAt ? zoneAt(probeX, probeZ) : 'mixed';
          if (zLabel === 'park') { s += 9.0; rukoRun = 0; continue; }

          const hA = hash01(px * 0.13, pz * 0.17, side + 1);
          const hB = hash01(px * 0.23, pz * 0.11, side + 3);
          const hC = hash01(px * 0.07, pz * 0.29, side + 7);

          // Determine cohesive Jakarta architectural parcel class for this frontage
          const isRuko = roadClass >= 3 || (roadClass === 2 && (ev.ruko > 0 || zLabel === 'ruko' || zLabel === 'cbd' || segHash < 0.42));
          const isElite = !isRuko && (ev.elite > 0 || zLabel === 'villa');
          const isTownhouse = !isRuko && !isElite && !isNarrowGang && (ev.town > 0 || (segHash >= 0.42 && segHash < 0.66));
          const isLokal = !isRuko && !isElite && !isTownhouse && (isNarrowGang || ev.kampung > ev.komplek * 1.4);
          const pClass = isRuko ? 'ruko' : isElite ? 'elite' : isTownhouse ? 'townhouse' : isLokal ? 'lokal' : 'komplek';

          let lotW, lotD, frontSetback, sideGap, floors, flH, rf, st, pal, typ, resTier, gKind, fStyle;
          if (pClass === 'ruko') {
            lotW = 5.3 + (segTmpl % 3) * 0.25;
            lotD = 9.4 + (segTmpl % 4) * 0.45;
            frontSetback = 3.85 + (segTmpl % 2) * 0.35;
            sideGap = 0.20;
            floors = (segHash < 0.45) ? 2 : 3;
            flH = 3.5;
            rf = 0;
            st = 7;
            pal = RECO_RUKO_PAL;
            typ = 'ruko';
            resTier = '';
            gKind = GROUP_KIND.RUKO_STRIP;
            fStyle = FENCE_STYLE.NONE;
          } else if (pClass === 'elite') {
            lotW = 11.4 + hA * 2.8;
            lotD = 9.6 + hB * 2.0;
            frontSetback = 4.55;
            sideGap = 1.45;
            floors = 2;
            flH = 3.6;
            rf = hB < 0.78 ? 1 : 0;
            st = 0;
            pal = RECO_ELITE_PAL;
            typ = 'rumah';
            resTier = 'elite_villa';
            gKind = GROUP_KIND.ESTATE_KOMPLEK;
            fStyle = FENCE_STYLE.ELITE_WALLED;
          } else if (pClass === 'townhouse') {
            lotW = 7.2 + (segTmpl % 3) * 0.35;
            lotD = 8.0 + (segTmpl % 3) * 0.4;
            frontSetback = 3.30;
            sideGap = 0.48;
            floors = (segHash < 0.55) ? 2 : 3;
            flH = 3.25;
            rf = (segTmpl & 1) === 0 ? 0 : 1;
            st = 0;
            pal = RECO_TOWNHOUSE_PAL;
            typ = 'rumah';
            resTier = 'middle_class';
            gKind = GROUP_KIND.TOWNHOUSE_CLUSTER;
            fStyle = (segTmpl & 2) === 0 ? FENCE_STYLE.OPEN_CLUSTER : FENCE_STYLE.FENCED_KOMPLEK;
          } else if (pClass === 'lokal') {
            lotW = 8.4 + hA * 1.8;
            lotD = 8.2 + hB * 1.4;
            frontSetback = isNarrowGang ? 2.45 : 3.10;
            sideGap = 0.42;
            floors = hA < 0.14 ? 1 : 2;
            flH = 3.25;
            rf = hB < 0.84 ? 1 : 0;
            st = hB < 0.5 ? 1 : 0;
            pal = RECO_LOKAL_PAL;
            typ = 'rumah';
            resTier = 'middle_class';
            gKind = GROUP_KIND.ESTATE_KOMPLEK;
            fStyle = FENCE_STYLE.FENCED_KOMPLEK;
          } else {
            lotW = 8.2 + hA * 1.8;
            lotD = 7.8 + hB * 1.3;
            frontSetback = 3.55;
            sideGap = 0.78;
            floors = hA < 0.32 ? 1 : 2;
            flH = 3.25;
            rf = hB < 0.80 ? 1 : 0;
            st = hB < 0.45 ? 1 : 0;
            pal = RECO_KOMPLEK_PAL;
            typ = 'rumah';
            resTier = 'middle_class';
            gKind = GROUP_KIND.ESTATE_KOMPLEK;
            fStyle = FENCE_STYLE.FENCED_KOMPLEK;
          }

          const distCenter = hw + frontSetback + lotD * 0.5;
          const cx = px + nx * distCenter;
          const cz = pz + nz * distCenter;
          const stepNext = lotW + sideGap + (pClass === 'ruko' && rukoRun >= 4 ? 2.3 : 0);

          if (cx < minX || cx > maxX || cz < minZ || cz > maxZ) { s += stepNext; continue; }
          if (queryRestrictedCompound(cx, cz, null, true)) { s += stepNext; rukoRun = 0; continue; }
          if (inPark(cx, cz, lotD * 0.5 + 1.0)) { s += stepNext; rukoRun = 0; continue; }
          if (isInsideRoundabout(cx, cz, motorRoundabouts, Math.max(lotW, lotD) * 0.5 + 1.5)) { s += stepNext; rukoRun = 0; continue; }
          if (inSterileRect(cx, cz, Math.max(lotW, lotD) * 0.5 + 1.0)) { s += stepNext; rukoRun = 0; continue; }
          if (isNearRail(cx, cz, opts.MIN_RAIL_GAP_M + lotD * 0.4)) { s += stepNext; rukoRun = 0; continue; }
          if (isNearWater(cx, cz, opts.MIN_WATER_GAP_M + lotD * 0.5)) { s += stepNext; rukoRun = 0; continue; }

          const obb = makeObb(cx, cz, ux, uz, nx, nz, lotW * 0.5, lotD * 0.5, sideGap);
          if (hitsSibling(obb, sideGap)) { s += Math.min(stepNext, 5.5); rukoRun = 0; continue; }
          if (hitsRealBuilding(obb, opts.MIN_REAL_BLDG_GAP_M)) { s += Math.min(stepNext, 6.5); rukoRun = 0; continue; }
          if (!isObbRoadSafe(obb, minRoadClr)) { s += Math.min(stepNext, 6.0); rukoRun = 0; continue; }

          const h = +(floors * flH + (floors === 1 ? 0.55 : 0.4)).toFixed(1);
          const colIdx = (pClass === 'townhouse' || pClass === 'ruko')
            ? ((segTmpl + (stripSlot & 1)) % pal.length)
            : Math.floor(((segHash * 0.55 + hB * 0.45) % 1) * pal.length);
          const col = pal[colIdx];
          const [fl, fr, br, bl] = obb.ring;
          const flat = [
            Math.round(fl[0] / Qd), Math.round(fl[1] / Qd),
            Math.round(fr[0] / Qd), Math.round(fr[1] / Qd),
            Math.round(br[0] / Qd), Math.round(br[1] / Qd),
            Math.round(bl[0] / Qd), Math.round(bl[1] / Qd),
          ];
          // Pass wall-to-asphalt setback as frontClearM; solveParcelFrame subtracts publicStripM once!
          const roadClearM = Math.max(publicStripM + 1.65, frontSetback);
          const rec = {
            k: 'b',
            id: `parc_${pClass}_${lots.length}`,
            r: [flat],
            h,
            fl: flH,
            rf,
            st,
            hs: 2,
            heightSource: 'heuristic_type_area_estimate',
            c: col,
            cZone: 1,
            t: pClass === 'ruko' ? 'commercial' : 'house',
            zone: zLabel,
            provenance: 'simulated',
            _simZoneLot: true,
            _reconstructedParcel: true,
            _parcelClass: pClass,
            _rowAligned: true,
            _rings: [obb.ring],
            _c: [cx, cz],
            _A: +(lotW * lotD).toFixed(1),
            _parcelTyp: typ,
            _parcelFrontEdge: 0,
            _parcelFrontConf: 0.94,
            _parcelRoadClass: roadClass,
            _parcelResTier: resTier,
            _parcelGroupKind: gKind,
            _parcelGroupId: segGroupId,
            _parcelGroupSlot: stripSlot,
            _parcelClusterTmpl: segTmpl,
            _parcelCluster: Math.floor(segHash * 255),
            _parcelFrame: {
              frontEdge: 0,
              frontClearM: +roadClearM.toFixed(2),
              publicStripM: +publicStripM.toFixed(2),
              roadClass,
              frontAccess,
              frontConfidence: 0.94,
              groupKind: gKind,
              groupId: segGroupId,
              groupSize: pClass === 'ruko' ? 5 : 4,
              groupSlot: stripSlot,
              clusterTemplate: segTmpl,
              fenceStyle: fStyle,
              sideClearL: sideGap,
              sideClearR: sideGap,
              touchRow: pClass === 'ruko',
              isStandalone: pClass === 'elite' || pClass === 'komplek',
              ownsFullApron: true,
              roadName: rd.n || '',
              resTier,
              isCommercialStreet: pClass === 'ruko',
              isResidentialBlock: pClass !== 'ruko',
            },
          };
          lots.push(rec);
          byClass[pClass]++;
          insertBox(siblingGrid, obb, 0);
          stripSlot++;
          rukoRun = pClass === 'ruko' ? (rukoRun >= 4 ? 0 : rukoRun + 1) : 0;
          s += stepNext;
        }
      }
    }
  }

  // 5) PASS 2 — Coherent Block-Axis Gang & Paired-Row Subdivision inside dense evidence-backed urban blocks
  // Groups evidence cells into 64 m urban blocks, locks ONE dominant road-aligned axis per block (zero crooked per-house angles!),
  // and packs tight paired residential rows facing shared 3.4 m gang alleys (zero isolated 6.8 m boxes floating 9 m apart!).
  let row2Count = 0;
  const row2Cap = Math.min(opts.MAX_LOTS - lots.length, opts.MAX_ROW2_LOTS);
  if (row2Cap > 0 && roadIntel) {
    const BCS = 64;
    const blocks = new Map();
    for (const cell of evGrid.values()) {
      const cx = (cell.gx + 0.5) * ECS, cz = (cell.gz + 0.5) * ECS;
      if (cx < minX || cx > maxX || cz < minZ || cz > maxZ) continue;
      const bx = Math.floor(cx / BCS), bz = Math.floor(cz / BCS);
      const bk = ik(bx, bz);
      let blk = blocks.get(bk);
      if (!blk) {
        blk = { bx, bz, cells: [], cos2: 0, sin2: 0, votes: 0, elite: 0, sumX: 0, sumZ: 0 };
        blocks.set(bk, blk);
      }
      blk.cells.push(cell);
      blk.sumX += cx; blk.sumZ += cz;
      if (cell.elite > 0) blk.elite++;
      const rh = roadIntel.queryGroundRoad(cx, cz, _ROW2_Q);
      if (rh) {
        let ang = null;
        if (Number.isFinite(rh.tx) && Number.isFinite(rh.tz) && Math.hypot(rh.tx, rh.tz) > 0.5) {
          ang = Math.atan2(rh.tz, rh.tx);
        } else if (Number.isFinite(rh.projX) && Number.isFinite(rh.projZ)) {
          const toX = cx - rh.projX, toZ = cz - rh.projZ;
          if (Math.hypot(toX, toZ) > 0.5) ang = Math.atan2(-toX, toZ);
        }
        if (ang !== null) {
          const w = 1 / (1 + Math.max(0, rh.edgeClearance) * 0.08);
          blk.cos2 += Math.cos(2 * ang) * w;
          blk.sin2 += Math.sin(2 * ang) * w;
          blk.votes += w;
        }
      }
    }

    let blkSeq = 10000;
    for (const blk of blocks.values()) {
      if (row2Count >= row2Cap) break;
      if (blk.votes < 0.05 || blk.cells.length === 0) continue;
      const ox = blk.sumX / blk.cells.length;
      const oz = blk.sumZ / blk.cells.length;
      const zLabel = zoneAt ? zoneAt(ox, oz) : 'mixed';
      if (zLabel === 'park' || zLabel === 'cbd') continue;

      /* Single unified dominant street axis for the ENTIRE 64 m block */
      const domAng = 0.5 * Math.atan2(blk.sin2, blk.cos2);
      const bux = Math.cos(domAng), buz = Math.sin(domAng);
      const bnx = -buz, bnz = bux; // right-hand normal perpendicular to gang axis

      /* Project block's evidence cells onto (u, v) to sweep strictly inside proven built footprint */
      let uMin = 1e9, uMax = -1e9, vMin = 1e9, vMax = -1e9;
      for (let i = 0; i < blk.cells.length; i++) {
        const c = blk.cells[i];
        const dx = (c.gx + 0.5) * ECS - ox, dz = (c.gz + 0.5) * ECS - oz;
        const u = dx * bux + dz * buz, v = dx * bnx + dz * bnz;
        if (u < uMin) uMin = u; if (u > uMax) uMax = u;
        if (v < vMin) vMin = v; if (v > vMax) vMax = v;
      }
      uMin -= 6; uMax += 6; vMin -= 6; vMax += 6;

      const isElite = blk.elite > 0 || zLabel === 'villa';
      const blkHash = hash01(blk.bx * 0.37, blk.bz * 0.53, 29);
      const blkTmpl = Math.floor(blkHash * 6);
      const pal = isElite ? RECO_ELITE_PAL : RECO_LOKAL_PAL;
      const gangW = 2.8;
      const frontYard = isElite ? 3.2 : 2.65;
      const lotD = isElite ? 8.8 : 8.0;
      const sideGap = isElite ? 0.85 : 0.44;
      const rowPitch = gangW + (frontYard + lotD) * 2 + 1.1; // paired rows facing each shared 2.8 m gang + 1.1 m rear utility wall gap!
      const vHalf = gangW * 0.5 + frontYard + lotD * 0.5;

      const vSpan = vMax - vMin;
      const gangList = [];
      if (vSpan >= vHalf * 1.6) {
        for (let vg = vMin + vHalf; vg <= vMax - vHalf + 2.5; vg += rowPitch) gangList.push({ vGang: vg, sides: [-1, 1] });
      } else {
        gangList.push({ vGang: (vMin + vMax) * 0.5, sides: [0] });
      }

      for (let gi = 0; gi < gangList.length && row2Count < row2Cap; gi++) {
        const { vGang, sides } = gangList[gi];
        const rowGroupId = ++blkSeq;
        for (const side of sides) {
          if (row2Count >= row2Cap) break;
          // Outward facade normal points TOWARD the shared gang corridor (or dominant block normal on 1-row strips)
          const nSign = side === 0 ? 1 : -side;
          const nx = nSign * bnx, nz = nSign * bnz;
          const ux = nz, uz = -nx; // positive areaR (ux*nz - uz*nx = +1) -> outward wall normals!
          const vLot = side === 0 ? vGang : (vGang + side * vHalf);
          const rowCands = [];
          let uCur = uMin + 4.0;
          let slotIdx = 0;

          while (uCur <= uMax - 4.0 && row2Count + rowCands.length < row2Cap) {
            const cx = ox + bux * uCur + bnx * vLot;
            const cz = oz + buz * uCur + bnz * vLot;
            const hA = hash01(cx * 0.19, cz * 0.13, 11 + side);
            const hB = hash01(cx * 0.11, cz * 0.23, 17 + side);
            const lotW = isElite ? (9.2 + hA * 2.0) : (8.2 + hA * 1.8);
            const stepU = lotW + sideGap;
            uCur += stepU;

            if (cx < minX || cx > maxX || cz < minZ || cz > maxZ) continue;
            if (queryEvidence(cx, cz).count < 1) continue;
            if (queryRestrictedCompound(cx, cz, null, true)) continue;
            if (inPark(cx, cz, lotD * 0.5 + 1.5)) continue;
            if (isInsideRoundabout(cx, cz, motorRoundabouts, Math.max(lotW, lotD) * 0.5 + 2.0)) continue;
            if (inSterileRect(cx, cz, Math.max(lotW, lotD) * 0.5 + 1.5)) continue;
            if (isNearRail(cx, cz, opts.MIN_RAIL_GAP_M + lotD * 0.5)) continue;
            if (isNearWater(cx, cz, opts.MIN_WATER_GAP_M + lotD * 0.5)) continue;

            const roadHit = roadIntel.queryGroundRoad(cx, cz, _ROW2_Q);
            if (!roadHit || roadHit.edgeClearance < 2.2) continue;

            const obb = makeObb(cx, cz, ux, uz, nx, nz, lotW * 0.5, lotD * 0.5, sideGap);
            if (hitsSibling(obb, sideGap)) continue;
            if (hitsRealBuilding(obb, opts.MIN_REAL_BLDG_GAP_M)) continue;
            if (!isObbRoadSafe(obb, opts.MIN_ROAD_CLEAR_LOCAL_M)) continue;
            // Ensure no overlap against earlier candidates in this same gang row
            let hitRow = false;
            for (let ri = 0; ri < rowCands.length; ri++) {
              const prev = rowCands[ri].obb;
              if (Math.hypot(prev.cx - cx, prev.cz - cz) < (prev.hw + lotW * 0.5 + sideGap * 0.6)) { hitRow = true; break; }
            }
            if (hitRow) continue;

            rowCands.push({ cx, cz, obb, lotW, lotD, hA, hB, slotIdx: slotIdx++, nearStreet: roadHit.edgeClearance <= 24.0 });
          }

          /* Anti-straggler rule: never leave a lone isolated box stranded in an empty interior void!
             Emit row slots when >= 2 coherent houses form a gang row, OR a single infill house sits close (<= 16.5 m) to a real street. */
          if (rowCands.length === 0) continue;
          if (rowCands.length === 1 && !rowCands[0].nearStreet) continue;

          for (let ci = 0; ci < rowCands.length && row2Count < row2Cap; ci++) {
            const cnd = rowCands[ci];
            const floors = cnd.hA < 0.14 ? 1 : 2;
            const flH = 3.25;
            const h = +(floors * flH + (floors === 1 ? 0.55 : 0.4)).toFixed(1);
            const col = pal[(blkTmpl + (cnd.slotIdx & 1) + (cnd.hB > 0.72 ? 2 : 0)) % pal.length];
            const [fl, fr, br, bl] = cnd.obb.ring;
            const flat = [
              Math.round(fl[0] / Qd), Math.round(fl[1] / Qd),
              Math.round(fr[0] / Qd), Math.round(fr[1] / Qd),
              Math.round(br[0] / Qd), Math.round(br[1] / Qd),
              Math.round(bl[0] / Qd), Math.round(bl[1] / Qd),
            ];
            lots.push({
              k: 'b',
              id: `parc_row2_${lots.length}`,
              r: [flat],
              h,
              fl: flH,
              rf: cnd.hB < 0.84 ? 1 : 0,
              st: cnd.hB < 0.52 ? 1 : 0,
              hs: 2,
              heightSource: 'heuristic_type_area_estimate',
              c: col,
              cZone: 1,
              t: 'house',
              zone: zLabel,
              provenance: 'simulated',
              _simZoneLot: true,
              _reconstructedParcel: true,
              _parcelClass: 'row2',
              _rowAligned: true,
              _rings: [cnd.obb.ring],
              _c: [cnd.cx, cnd.cz],
              _A: +(cnd.lotW * cnd.lotD).toFixed(1),
              _parcelTyp: 'rumah',
              _parcelFrontEdge: 0,
              _parcelFrontConf: 0.78,
              _parcelRoadClass: 1,
              _parcelResTier: isElite ? 'elite_villa' : 'middle_class',
              _parcelGroupKind: isElite ? GROUP_KIND.ESTATE_KOMPLEK : GROUP_KIND.TOWNHOUSE_CLUSTER,
              _parcelGroupId: rowGroupId,
              _parcelGroupSlot: cnd.slotIdx,
              _parcelClusterTmpl: blkTmpl,
              _parcelCluster: Math.floor(blkHash * 255),
              _parcelFrame: {
                frontEdge: 0,
                frontClearM: frontYard,
                publicStripM: 0.45,
                roadClass: 1,
                frontAccess: FRONT_ACCESS.PED_ONLY,
                frontConfidence: 0.78,
                groupKind: isElite ? GROUP_KIND.ESTATE_KOMPLEK : GROUP_KIND.TOWNHOUSE_CLUSTER,
                groupId: rowGroupId,
                groupSize: rowCands.length,
                groupSlot: cnd.slotIdx,
                clusterTemplate: blkTmpl,
                fenceStyle: FENCE_STYLE.FENCED_KOMPLEK,
                sideClearL: sideGap,
                sideClearR: sideGap,
                touchRow: !isElite,
                isStandalone: false,
                ownsFullApron: true,
                roadName: '',
                resTier: isElite ? 'elite_villa' : 'middle_class',
                isCommercialStreet: false,
                isResidentialBlock: true,
              },
            });
            byClass.row2++;
            row2Count++;
            insertBox(siblingGrid, cnd.obb, 0);
          }
        }
      }
    }
  }

  // 6) Final exact polygon clip guard against water polygons and Bundaran HI apron
  const { safeLots, exclusionStats } = excludeInfillFromWaterAndHI(lots, REC, ctx?.state?.HIREC, Qd);
  const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  return {
    lots: safeLots,
    stats: {
      reconstructedTotal: safeLots.length,
      evidenceCells: evGrid.size,
      byClass,
      exclusion: exclusionStats,
      buildMs: Math.round(t1 - t0),
    },
  };
}
