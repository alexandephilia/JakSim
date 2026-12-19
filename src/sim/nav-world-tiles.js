/**
 * Rendered-World-First 2.5D/3D Tiled Pedestrian NavField & Semantic Portal Engine
 * (Pure ES Module — Zero Three.js, Deterministic PRNG, Zero Hot-Loop GC).
 *
 * Replaces raw OSM polyline walking with a strict-precedence spatial raster compiled
 * directly from JakSim's rendered geometry:
 *   Layer 0 (Hard Exclusion Masks): FORBIDDEN_BUSWAY, CARRIAGEWAY, SOLID (buildings,
 *     Monas perimeter fence, walls, planters, railings, water, at-grade rail tracks).
 *   Layer 1 (Rendered Walkable Surfaces): SIDEWALK, PLAZA, PARK, GANG_ALLEY,
 *     PARKING_WALKWAY, official CROSSWALK (only verified crossings punch carriageways).
 *   Layer 2 (Multi-Level Stack): STAIR_FLIGHT, JPO_DECK, HALTE_DECK, STATION_PLATFORM.
 *   Layer 3 (Exact 2-Pass Chamfer SDF): O(1) ~10ns clearanceDm + analytical repulsion gradient.
 *
 * Same 128 m tile engine spans all of Jakarta (`CERTIFIED_REGIONS` activates Gambir Slice #1
 * first, connected to outer Jakarta via 6 verified Cross-Region Border Portals + TransJakarta
 * + KAI/KRL rail + persistent parked vehicles).
 */
import {
  MONAS_CENTRE,
  MONAS_GATES,
  PELATARAN_RING,
  CENTRAL_BLOCK,
  WEST_ARM_PLAZA,
  TAMAN_PANDANG_RING,
  monasFenceSet,
  inPelataranRing,
  inCentralBlock,
  inWestArmPlaza,
  inTamanPandang,
} from '../world/landmarks/monas-park-plan.js';
import { gambirFrame, GAMBIR_COACH } from '../world/streetscape/gambir-station.js';
import { gambirTransfers } from '../world/streetscape/gambir-station-cuts.js';
import { gambirPejambonLanding, GAMBIR_PJ_ID } from '../world/streetscape/gambir-public-plan.js';

import {
  TILE_SIZE_M,
  TILE_CELL_M,
  TILE_DIM,
  TILE_CELLS,
  INV_TILE_SIZE,
  INV_CELL_M,
  SURF_VOID,
  SURF_SOLID,
  SURF_FORBIDDEN_BUSWAY,
  SURF_CARRIAGEWAY,
  SURF_SIDEWALK,
  SURF_PLAZA,
  SURF_PARK,
  SURF_GANG_ALLEY,
  SURF_CROSSWALK,
  SURF_PARKING_WALKWAY,
  SURF_STAIR_FLIGHT,
  SURF_JPO_DECK,
  SURF_HALTE_DECK,
  SURF_STATION_PLATFORM,
  SURF_NAMES,
  isSurfWalkable,
  isSurfHardBlocked,
} from './pedestrian/contracts/states.js';
import {
  CERTIFIED_REGIONS,
  GAMBIR_BOUNDS,
  GAMBIR_BORDER_PORTALS,
  REGIONAL_CONNECTIVITY_GRAPH,
} from './pedestrian/spatial/regional-graph.js';

export {
  TILE_SIZE_M,
  TILE_CELL_M,
  TILE_DIM,
  TILE_CELLS,
  INV_TILE_SIZE,
  INV_CELL_M,
  SURF_VOID,
  SURF_SOLID,
  SURF_FORBIDDEN_BUSWAY,
  SURF_CARRIAGEWAY,
  SURF_SIDEWALK,
  SURF_PLAZA,
  SURF_PARK,
  SURF_GANG_ALLEY,
  SURF_CROSSWALK,
  SURF_PARKING_WALKWAY,
  SURF_STAIR_FLIGHT,
  SURF_JPO_DECK,
  SURF_HALTE_DECK,
  SURF_STATION_PLATFORM,
  SURF_NAMES,
  isSurfWalkable,
  isSurfHardBlocked,
  CERTIFIED_REGIONS,
  GAMBIR_BOUNDS,
  GAMBIR_BORDER_PORTALS,
  REGIONAL_CONNECTIVITY_GRAPH,
};

const DRIVE_RE = /^(motorway|motorway_link|trunk|trunk_link|primary|primary_link|secondary|secondary_link|tertiary|tertiary_link|residential|unclassified|service)$/;
const FOOT_RE  = /^(footway|pedestrian|path|steps)$/;

function _tileKey(tx, tz) {
  return ((tx + 1024) << 11) | ((tz + 1024) & 0x7ff);
}

function _pointInRing(px, pz, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0], zi = ring[i][1];
    const xj = ring[j][0], zj = ring[j][1];
    if (((zi > pz) !== (zj > pz)) && (px < ((xj - xi) * (pz - zi)) / ((zj - zi) || 1e-9) + xi)) {
      inside = !inside;
    }
  }
  return inside;
}

function _ringBbox(ring) {
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (let i = 0; i < ring.length; i++) {
    const x = ring[i][0], z = ring[i][1];
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (z < z0) z0 = z;
    if (z > z1) z1 = z;
  }
  return { x0, z0, x1, z1 };
}

/**
 * Rasterize a 2D line capsule `(ax, az)-(bx, bz)` of half-width `hw` into a tile array.
 */
function _stampCapsule(surf, hCm, tx0, tz0, ax, az, bx, bz, hw, surfVal, yCm, onlyIf = null) {
  const minX = Math.min(ax, bx) - hw;
  const maxX = Math.max(ax, bx) + hw;
  const minZ = Math.min(az, bz) - hw;
  const maxZ = Math.max(az, bz) + hw;
  const c0 = Math.max(0, Math.floor((minX - tx0) * INV_CELL_M));
  const c1 = Math.min(TILE_DIM - 1, Math.ceil((maxX - tx0) * INV_CELL_M));
  const r0 = Math.max(0, Math.floor((minZ - tz0) * INV_CELL_M));
  const r1 = Math.min(TILE_DIM - 1, Math.ceil((maxZ - tz0) * INV_CELL_M));
  if (c0 > c1 || r0 > r1) return;
  const dx = bx - ax, dz = bz - az;
  const l2 = dx * dx + dz * dz;
  const invL2 = l2 > 1e-8 ? 1 / l2 : 0;
  const hw2 = hw * hw;
  for (let r = r0; r <= r1; r++) {
    const wz = tz0 + (r + 0.5) * TILE_CELL_M;
    const row = r * TILE_DIM;
    for (let c = c0; c <= c1; c++) {
      const wx = tx0 + (c + 0.5) * TILE_CELL_M;
      let u = invL2 > 0 ? ((wx - ax) * dx + (wz - az) * dz) * invL2 : 0;
      if (u < 0) u = 0; else if (u > 1) u = 1;
      const rx = ax + dx * u - wx;
      const rz = az + dz * u - wz;
      if (rx * rx + rz * rz <= hw2) {
        const idx = row + c;
        if (onlyIf && !onlyIf(surf[idx])) continue;
        surf[idx] = surfVal;
        if (yCm !== null) hCm[idx] = yCm;
      }
    }
  }
}

/**
 * Rasterize a 2D circle `(cx, cz, rad)` into a tile array.
 */
function _stampCircle(surf, hCm, tx0, tz0, cx, cz, rad, surfVal, yCm, onlyIf = null) {
  const c0 = Math.max(0, Math.floor((cx - rad - tx0) * INV_CELL_M));
  const c1 = Math.min(TILE_DIM - 1, Math.ceil((cx + rad - tx0) * INV_CELL_M));
  const r0 = Math.max(0, Math.floor((cz - rad - tz0) * INV_CELL_M));
  const r1 = Math.min(TILE_DIM - 1, Math.ceil((cz + rad - tz0) * INV_CELL_M));
  if (c0 > c1 || r0 > r1) return;
  const rad2 = rad * rad;
  for (let r = r0; r <= r1; r++) {
    const wz = tz0 + (r + 0.5) * TILE_CELL_M;
    const dz = wz - cz;
    const dz2 = dz * dz;
    const row = r * TILE_DIM;
    for (let c = c0; c <= c1; c++) {
      const wx = tx0 + (c + 0.5) * TILE_CELL_M;
      const dx = wx - cx;
      if (dx * dx + dz2 <= rad2) {
        const idx = row + c;
        if (onlyIf && !onlyIf(surf[idx])) continue;
        surf[idx] = surfVal;
        if (yCm !== null) hCm[idx] = yCm;
      }
    }
  }
}

/**
 * Rasterize an axis-aligned rectangle `[x0, x1] x [z0, z1]` into a tile array.
 */
function _stampRect(surf, hCm, tx0, tz0, x0, z0, x1, z1, surfVal, yCm, onlyIf = null) {
  const c0 = Math.max(0, Math.floor((x0 - tx0) * INV_CELL_M));
  const c1 = Math.min(TILE_DIM - 1, Math.ceil((x1 - tx0) * INV_CELL_M));
  const r0 = Math.max(0, Math.floor((z0 - tz0) * INV_CELL_M));
  const r1 = Math.min(TILE_DIM - 1, Math.ceil((z1 - tz0) * INV_CELL_M));
  if (c0 > c1 || r0 > r1) return;
  for (let r = r0; r <= r1; r++) {
    const row = r * TILE_DIM;
    for (let c = c0; c <= c1; c++) {
      const idx = row + c;
      if (onlyIf && !onlyIf(surf[idx])) continue;
      surf[idx] = surfVal;
      if (yCm !== null) hCm[idx] = yCm;
    }
  }
}

/**
 * Rasterize an oriented bounding box `(cx, cz, tx, tz, hl, hw)` into a tile array.
 */
function _stampObb(surf, hCm, tx0, tz0, cx, cz, dirX, dirZ, hl, hw, surfVal, yCm, onlyIf = null) {
  const extX = Math.abs(dirX) * hl + Math.abs(dirZ) * hw;
  const extZ = Math.abs(dirZ) * hl + Math.abs(dirX) * hw;
  const c0 = Math.max(0, Math.floor((cx - extX - tx0) * INV_CELL_M));
  const c1 = Math.min(TILE_DIM - 1, Math.ceil((cx + extX - tx0) * INV_CELL_M));
  const r0 = Math.max(0, Math.floor((cz - extZ - tz0) * INV_CELL_M));
  const r1 = Math.min(TILE_DIM - 1, Math.ceil((cz + extZ - tz0) * INV_CELL_M));
  if (c0 > c1 || r0 > r1) return;
  const nx = -dirZ, nz = dirX;
  for (let r = r0; r <= r1; r++) {
    const wz = tz0 + (r + 0.5) * TILE_CELL_M;
    const dz = wz - cz;
    const row = r * TILE_DIM;
    for (let c = c0; c <= c1; c++) {
      const wx = tx0 + (c + 0.5) * TILE_CELL_M;
      const dx = wx - cx;
      const u = dx * dirX + dz * dirZ;
      const v = dx * nx + dz * nz;
      if (u >= -hl && u <= hl && v >= -hw && v <= hw) {
        const idx = row + c;
        if (onlyIf && !onlyIf(surf[idx])) continue;
        surf[idx] = surfVal;
        if (yCm !== null) hCm[idx] = yCm;
      }
    }
  }
}

const _scanXs = new Float64Array(256);

/**
 * Scanline polygon rasterizer (zero heap alloc per scanline), optional `padM` border inflation.
 */
function _stampPolygon(surf, hCm, tx0, tz0, ring, bbox, surfVal, yCm, padM = 0, onlyIf = null) {
  if (!ring || ring.length < 3) return;
  const n = ring.length;
  const r0 = Math.max(0, Math.floor((bbox.z0 - tz0) * INV_CELL_M));
  const r1 = Math.min(TILE_DIM - 1, Math.ceil((bbox.z1 - tz0) * INV_CELL_M));
  for (let r = r0; r <= r1; r++) {
    const wz = tz0 + (r + 0.5) * TILE_CELL_M;
    let cnt = 0;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const zi = ring[i][1], zj = ring[j][1];
      if ((zi > wz) !== (zj > wz)) {
        const xi = ring[i][0], xj = ring[j][0];
        if (cnt < _scanXs.length) _scanXs[cnt++] = xi + ((wz - zi) * (xj - xi)) / (zj - zi);
      }
    }
    if (cnt < 2) continue;
    // Insertion sort tiny crossing list (typically 2-6 crossings)
    for (let i = 1; i < cnt; i++) {
      const v = _scanXs[i];
      let k = i - 1;
      while (k >= 0 && _scanXs[k] > v) { _scanXs[k + 1] = _scanXs[k]; k--; }
      _scanXs[k + 1] = v;
    }
    const row = r * TILE_DIM;
    for (let i = 0; i + 1 < cnt; i += 2) {
      const c0 = Math.max(0, Math.floor((_scanXs[i] - tx0) * INV_CELL_M));
      const c1 = Math.min(TILE_DIM - 1, Math.floor((_scanXs[i + 1] - tx0) * INV_CELL_M));
      for (let c = c0; c <= c1; c++) {
        const idx = row + c;
        if (onlyIf && !onlyIf(surf[idx])) continue;
        surf[idx] = surfVal;
        if (yCm !== null) hCm[idx] = yCm;
      }
    }
  }
  if (padM > 0.05) {
    for (let i = 0; i < n; i++) {
      const a = ring[i], b = ring[(i + 1) % n];
      _stampCapsule(surf, hCm, tx0, tz0, a[0], a[1], b[0], b[1], padM, surfVal, yCm, onlyIf);
    }
  }
}

/**
 * Exact 2-pass (5, 7) Chamfer Distance Transform in decimeters (0..255 = 0.0..25.5 m).
 * Runs in ~0.18 ms per 256x256 tile. Tile outer edges stay open (zero fake border walls).
 */
function _computeClearanceSdf(surf, clearanceDm) {
  for (let i = 0; i < TILE_CELLS; i++) {
    clearanceDm[i] = surf[i] >= SURF_SIDEWALK ? 255 : 0;
  }
  // Forward pass (top-left -> bottom-right)
  for (let r = 0; r < TILE_DIM; r++) {
    const row = r * TILE_DIM;
    const prevRow = row - TILE_DIM;
    for (let c = 0; c < TILE_DIM; c++) {
      const idx = row + c;
      let d = clearanceDm[idx];
      if (d === 0) continue;
      if (c > 0) {
        const v = clearanceDm[idx - 1] + 5;
        if (v < d) d = v;
      }
      if (r > 0) {
        const v = clearanceDm[prevRow + c] + 5;
        if (v < d) d = v;
        if (c > 0) {
          const vd = clearanceDm[prevRow + c - 1] + 7;
          if (vd < d) d = vd;
        }
        if (c + 1 < TILE_DIM) {
          const vd = clearanceDm[prevRow + c + 1] + 7;
          if (vd < d) d = vd;
        }
      }
      clearanceDm[idx] = d > 255 ? 255 : d;
    }
  }
  // Backward pass (bottom-right -> top-left)
  for (let r = TILE_DIM - 1; r >= 0; r--) {
    const row = r * TILE_DIM;
    const nextRow = row + TILE_DIM;
    for (let c = TILE_DIM - 1; c >= 0; c--) {
      const idx = row + c;
      let d = clearanceDm[idx];
      if (d === 0) continue;
      if (c + 1 < TILE_DIM) {
        const v = clearanceDm[idx + 1] + 5;
        if (v < d) d = v;
      }
      if (r + 1 < TILE_DIM) {
        const v = clearanceDm[nextRow + c] + 5;
        if (v < d) d = v;
        if (c + 1 < TILE_DIM) {
          const vd = clearanceDm[nextRow + c + 1] + 7;
          if (vd < d) d = vd;
        }
        if (c > 0) {
          const vd = clearanceDm[nextRow + c - 1] + 7;
          if (vd < d) d = vd;
        }
      }
      clearanceDm[idx] = d > 255 ? 255 : d;
    }
  }
}

/* Pre-allocated zero-GC binary min-heap + visited stamps for tile-grid A* */
const _ASTAR_MAX_NODES = 4096;
const _heapKey = new Int32Array(_ASTAR_MAX_NODES);
const _heapF   = new Float32Array(_ASTAR_MAX_NODES);
const _nodeGX  = new Int32Array(_ASTAR_MAX_NODES);
const _nodeGZ  = new Int32Array(_ASTAR_MAX_NODES);
const _nodeG   = new Float32Array(_ASTAR_MAX_NODES);
const _nodePar = new Int32Array(_ASTAR_MAX_NODES);
const _nodeMap = new Map();
const _rawPathX = new Float64Array(1024);
const _rawPathZ = new Float64Array(1024);
const _smPathX  = new Float64Array(512);
const _smPathZ  = new Float64Array(512);

const _DIRS8 = [
  [1, 0, 1.0], [-1, 0, 1.0], [0, 1, 1.0], [0, -1, 1.0],
  [1, 1, 1.4142], [-1, 1, 1.4142], [1, -1, 1.4142], [-1, -1, 1.4142],
];

/**
 * Create the citywide Rendered-World-First 2.5D/3D Tile NavField.
 */
export function createNavWorldTiles(ctx = {}, opts = {}) {
  const maxCachedTiles = opts.maxTiles ?? 96;
  const tileCache = new Map();
  const dynamicBlockZones = new Map();
  const primByTile = new Map();
  let lruClock = 0;
  let totalBakes = 0;
  let totalBakeMs = 0;
  let navRevision = 1;

  const _bucket = (tx, tz) => {
    const k = _tileKey(tx, tz);
    let b = primByTile.get(k);
    if (!b) {
      b = {
        parks: [],
        plazas: [],
        sidewalks: [],
        driveSegs: [],
        buswaySegs: [],
        gangSegs: [],
        footSegs: [],
        buildings: [],
        fences: [],
        waters: [],
        rails: [],
        solidCircles: [],
        solidCaps: [],
        crosswalks: [],
        walkSurfs: [],
        elevSurfs: [],
        gateOpenings: [],
        halteDecks: [],
        stairLinks: [],
      };
      primByTile.set(k, b);
    }
    return b;
  };

  const _forTilesBbox = (x0, z0, x1, z1, pad, fn) => {
    const tx0 = Math.floor((x0 - pad) * INV_TILE_SIZE);
    const tx1 = Math.floor((x1 + pad) * INV_TILE_SIZE);
    const tz0 = Math.floor((z0 - pad) * INV_TILE_SIZE);
    const tz1 = Math.floor((z1 + pad) * INV_TILE_SIZE);
    for (let tx = tx0; tx <= tx1; tx++) {
      for (let tz = tz0; tz <= tz1; tz++) fn(_bucket(tx, tz), tx, tz);
    }
  };

  /* ---- 1) Index Roads, Busways, Alleys, Footways & Bespoke Gambir Transfers ---- */
  const roads = ctx.ROADS || [];
  const gambirTransferCrossings = [];
  for (let i = 0; i < roads.length; i++) {
    const rd = roads[i], r = rd?.r;
    const pts = rd?.pl?.p || rd?.pts;
    if (!r || !pts || pts.length < 2) continue;
    const isJpo = r.bk === 'jpo' || ((r.c === 'footway' || r.c === 'pedestrian') && (r.y || 0) > 2.5);
    if (isJpo) {
      const y0 = rd.yfn ? rd.yfn(0) : (r.y || 5.4);
      const y1 = rd.yfn ? rd.yfn(rd.pl?.L || 1) : y0;
      const hw = Math.max(1.2, (r.w || 2.8) * 0.5);
      for (let k = 0; k < pts.length - 1; k++) {
        const a = pts[k], b = pts[k + 1];
        const rec = { ax: a[0], az: a[1], bx: b[0], bz: b[1], hw, y0, y1, surf: SURF_JPO_DECK };
        _forTilesBbox(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1]), hw + 1, bk => bk.elevSurfs.push(rec));
      }
      continue;
    }
    if (r.underpass || (r.y || 0) > 1.5 || r.bk === 'fly' || r.bk === 'tol_merak') continue;
    const cls = r.c || '';
    const w = Number.isFinite(r.w) && r.w > 0 ? r.w : 6.0;
    const hw = w * 0.5;
    const isBusway = cls === 'busway';
    const isGang = cls === 'living_street' || (cls === 'residential' && w <= 4.2);
    const isFoot = FOOT_RE.test(cls);
    const isDrive = DRIVE_RE.test(cls) && !isBusway && !isGang;

    // Curated Gambir service-lane transfers (Monas <-> Stasiun Gambir)
    if (rd.pl && cls === 'service' && w <= 4.0) {
      const xfers = gambirTransfers(rd);
      for (let xi = 0; xi < xfers.length; xi++) {
        const xf = xfers[xi];
        const [x, z, tx, tz] = rd.pl.at(xf.at);
        const sign = Math.sign((xf.end[1] - z) * tx - (xf.end[0] - x) * tz) || 1;
        const pA = [x - tz * sign * (hw + 1.4), z + tx * sign * (hw + 1.4)];
        const pB = [xf.end[0], xf.end[1]];
        gambirTransferCrossings.push({ p0: pA, p1: pB, hw: 1.7, kind: 'gambir_transfer', y: (rd.y0 || 0.24) + 0.04 });
      }
    }
    // Curated Pejambon signalized crossing
    if (r.id === GAMBIR_PJ_ID && rd.pl && ctx.roadIntel) {
      const pj = gambirPejambonLanding(rd, ctx.roadIntel);
      if (pj && pj.start && pj.end) {
        gambirTransferCrossings.push({ p0: pj.start, p1: pj.end, hw: 1.9, kind: 'gambir_pejambon', y: 0.26 });
      }
    }

    for (let k = 0; k < pts.length - 1; k++) {
      const a = pts[k], b = pts[k + 1];
      const seg = { ax: a[0], az: a[1], bx: b[0], bz: b[1], hw, cls, id: r.id || '' };
      const pad = isDrive ? hw + 5.2 : hw + 1.5;
      _forTilesBbox(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1]), pad, bk => {
        if (isBusway) bk.buswaySegs.push(seg);
        else if (isGang) bk.gangSegs.push(seg);
        else if (isFoot) bk.footSegs.push(seg);
        else if (isDrive) bk.driveSegs.push(seg);
      });
    }
  }

  /* ---- 2) Index Parks, Plazas & Monas Rendered Site Plan ---- */
  const rawAreas = ctx.REC?.a || [];
  const pts2 = ctx.pts2;
  const PARK_T = new Set(['pk', 'rg', 'gd', 'gr']);
  const PLAZA_T = new Set(['pv', 'pi', 'pl']);
  for (let i = 0; i < rawAreas.length; i++) {
    const a = rawAreas[i];
    if (!a || !Array.isArray(a.r) || !a.r.length) continue;
    const isPark = PARK_T.has(a.t);
    const isPlaza = PLAZA_T.has(a.t);
    if (!isPark && !isPlaza) continue;
    const ring = pts2 ? pts2(a.r[0]) : a.r[0];
    if (!ring || ring.length < 3) continue;
    const bbox = _ringBbox(ring);
    const rec = { ring, bbox, surf: isPlaza ? SURF_PLAZA : SURF_PARK, yCm: 24 };
    _forTilesBbox(bbox.x0, bbox.z0, bbox.x1, bbox.z1, 1, bk => {
      if (isPlaza) bk.plazas.push(rec);
      else bk.parks.push(rec);
    });
  }
  // Explicitly index Monas paved plazas from monas-park-plan.js
  {
    const westBbox = _ringBbox(WEST_ARM_PLAZA);
    const westRec = { ring: WEST_ARM_PLAZA, bbox: westBbox, surf: SURF_PLAZA, yCm: 25 };
    _forTilesBbox(westBbox.x0, westBbox.z0, westBbox.x1, westBbox.z1, 1, bk => bk.plazas.push(westRec));
    const tpBbox = _ringBbox(TAMAN_PANDANG_RING);
    const tpRec = { ring: TAMAN_PANDANG_RING, bbox: tpBbox, surf: SURF_PLAZA, yCm: 25 };
    _forTilesBbox(tpBbox.x0, tpBbox.z0, tpBbox.x1, tpBbox.z1, 1, bk => bk.plazas.push(tpRec));
    // Monas Pelataran Octagon
    const h = PELATARAN_RING.half, k = PELATARAN_RING.chamfer;
    const [mx, mz] = MONAS_CENTRE;
    const oct = [
      [mx - h + k, mz - h], [mx + h - k, mz - h], [mx + h, mz - h + k], [mx + h, mz + h - k],
      [mx + h - k, mz + h], [mx - h + k, mz + h], [mx - h, mz + h - k], [mx - h, mz - h + k],
    ];
    const octBbox = _ringBbox(oct);
    const octRec = { ring: oct, bbox: octBbox, surf: SURF_PLAZA, yCm: 25 };
    _forTilesBbox(octBbox.x0, octBbox.z0, octBbox.x1, octBbox.z1, 1, bk => bk.plazas.push(octRec));
  }
  // Explicitly index Stasiun Gambir concourse portico aprons + eastern public footway + DAMRI concourse
  if (ctx.state?.GAMBIR?.rings?.[0]) {
    const F = gambirFrame(ctx.state.GAMBIR.rings[0]);
    const vergePts = [F.P(-75, -32.2), F.P(75, -32.2), F.P(75, -29.0), F.P(-75, -29.0)];
    const vb = _ringBbox(vergePts);
    _forTilesBbox(vb.x0, vb.z0, vb.x1, vb.z1, 2, bk => bk.plazas.push({ ring: vergePts, bbox: vb, surf: SURF_SIDEWALK, yCm: 34 }));
    for (const side of [1, -1]) {
      const v0 = side > 0 ? 15.5 : -24.5;
      const v1 = side > 0 ? 22.5 : -15.5;
      const apron = [F.P(-72, v0), F.P(72, v0), F.P(72, v1), F.P(-72, v1)];
      const ab = _ringBbox(apron);
      _forTilesBbox(ab.x0, ab.z0, ab.x1, ab.z1, 2, bk => bk.plazas.push({ ring: apron, bbox: ab, surf: SURF_PLAZA, yCm: 36 }));
    }
  }
  if (ctx.REC?.b && pts2) {
    const coach = ctx.REC.b.find(r => r && r.id === GAMBIR_COACH);
    if (coach?.r?.[0]) {
      const cr = pts2(coach.r[0]);
      if (cr && cr.length >= 3) {
        const cb = _ringBbox(cr);
        _forTilesBbox(cb.x0, cb.z0, cb.x1, cb.z1, 2, bk => bk.plazas.push({ ring: cr, bbox: cb, surf: SURF_PLAZA, yCm: 36 }));
      }
    }
  }

  /* ---- 3) Index Building Footprints (Solid Hard Exclusion) ---- */
  const _seenBld = new Set();
  const _addBuildingRing = (ring, osmId = '') => {
    if (!ring || ring.length < 3) return;
    if (osmId === GAMBIR_COACH) return; // Open-sided DAMRI shelter concourse is walkable under roof
    if (osmId && _seenBld.has(osmId)) return;
    if (osmId) _seenBld.add(osmId);
    const bbox = _ringBbox(ring);
    const rec = { ring, bbox };
    _forTilesBbox(bbox.x0, bbox.z0, bbox.x1, bbox.z1, 1.0, bk => bk.buildings.push(rec));
  };
  const modb = ctx.MODB || [];
  for (let i = 0; i < modb.length; i++) {
    const b = modb[i];
    if (b?.ring) _addBuildingRing(b.ring, b.r?.id || '');
  }
  const extraB = ctx.WORLD_B_EXTRA_BLDG || [];
  for (let i = 0; i < extraB.length; i++) {
    const b = extraB[i];
    if (b?.ring) _addBuildingRing(b.ring, b.r?.id || '');
  }
  const rawB = ctx.REC?.b || [];
  if (pts2) {
    for (let i = 0; i < rawB.length; i++) {
      const b = rawB[i];
      if (!b || !b.r?.[0] || b.hp) continue;
      if (b.id && _seenBld.has(b.id)) continue;
      const ring = pts2(b.r[0]);
      _addBuildingRing(ring, b.id || '');
    }
  }

  /* ---- 4) Index Monas Perimeter Fence, ALL Rendered DX.bar Fences/Walls & Verified Gates ---- */
  {
    const fencePolys = [];
    if (ctx.state?.MONAS_FENCES) {
      const mf = ctx.state.MONAS_FENCES;
      for (const f of [...(mf.perimeter || []), ...(mf.tugu || [])]) if (f?.p) fencePolys.push(f.p);
    } else if (ctx.DX?.bar && ctx.REC?.a && ctx.state) {
      const mf = monasFenceSet(ctx);
      for (const f of [...(mf.perimeter || []), ...(mf.tugu || [])]) if (f?.p) fencePolys.push(f.p);
    }
    if (ctx.DX?.bar?.d && typeof pts2 === 'function') {
      for (let i = 0; i < ctx.DX.bar.d.length; i++) {
        const b = ctx.DX.bar.d[i];
        if (!b || !b.p || (b.k !== 'fence' && b.k !== 'wall' && b.k !== 'retaining_wall')) continue;
        const pts = pts2(b.p);
        if (pts && pts.length >= 2) fencePolys.push(pts);
      }
    } else if (Array.isArray(ctx.REC?.f)) {
      for (let i = 0; i < ctx.REC.f.length; i++) {
        const f = ctx.REC.f[i];
        if (f?.p && f.p.length >= 2) fencePolys.push(f.p);
      }
    }
    for (let i = 0; i < fencePolys.length; i++) {
      const pts = fencePolys[i];
      for (let k = 0; k < pts.length - 1; k++) {
        const a = pts[k], b = pts[k + 1];
        const seg = { ax: a[0], az: a[1], bx: b[0], bz: b[1], hw: 0.48 };
        _forTilesBbox(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1]), 1.0, bk => bk.fences.push(seg));
      }
    }
  }
  const verifiedGates = [
    ...MONAS_GATES.map(g => ({ name: g.n, x: g.at[0], z: g.at[1], r: 3.4 })),
    { name: 'Pintu Timur Stasiun Gambir (Monas)', x: 277.45, z: -771.8, r: 3.2 },
    { name: 'Pintu Timur Stasiun Gambir (Medan Merdeka Timur)', x: 396.9, z: -720.55, r: 2.8 },
  ];
  for (let i = 0; i < verifiedGates.length; i++) {
    const g = verifiedGates[i];
    _forTilesBbox(g.x - g.r, g.z - g.r, g.x + g.r, g.z + g.r, 1, bk => bk.gateOpenings.push(g));
  }

  /* ---- 5) Index Water Canals, Ponds & At-Grade Rail Tracks ---- */
  const rawW = ctx.REC?.w || [];
  for (let i = 0; i < rawW.length; i++) {
    const w = rawW[i];
    if (!w || w.tu || (w.l !== undefined && w.l < 0)) continue;
    if (w.r?.[0] && pts2) {
      const ring = pts2(w.r[0]);
      if (ring && ring.length >= 3) {
        const bbox = _ringBbox(ring);
        _forTilesBbox(bbox.x0, bbox.z0, bbox.x1, bbox.z1, 1, bk => bk.waters.push({ kind: 'poly', ring, bbox }));
      }
    } else if (w.p && pts2) {
      const pts = pts2(w.p);
      if (pts && pts.length >= 2) {
        const hw = Math.max(1.8, (w.w || 6) * 0.5);
        for (let k = 0; k < pts.length - 1; k++) {
          const a = pts[k], b = pts[k + 1];
          _forTilesBbox(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1]), hw + 1, bk => bk.waters.push({ kind: 'seg', ax: a[0], az: a[1], bx: b[0], bz: b[1], hw }));
        }
      }
    }
  }
  const waterP = ctx.WATERP || [];
  for (let i = 0; i < waterP.length; i++) {
    const ring = waterP[i]?.ring || waterP[i];
    if (Array.isArray(ring) && ring.length >= 3 && Array.isArray(ring[0])) {
      const bbox = _ringBbox(ring);
      _forTilesBbox(bbox.x0, bbox.z0, bbox.x1, bbox.z1, 1, bk => bk.waters.push({ kind: 'poly', ring, bbox }));
    }
  }
  const rails = ctx.RAILPL || [];
  for (let i = 0; i < rails.length; i++) {
    const rl = rails[i];
    if (!rl || (rl.y || 0) > 1.2 || (rl.y || 0) < -0.5 || rl.isTunnel || !rl.pl?.p) continue;
    const pts = rl.pl.p;
    for (let k = 0; k < pts.length - 1; k++) {
      const a = pts[k], b = pts[k + 1];
      _forTilesBbox(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1]), 3.0, bk => bk.rails.push({ ax: a[0], az: a[1], bx: b[0], bz: b[1], hw: 2.2 }));
    }
  }

  /* ---- 6) Index Verified Rendered Crosswalks (ONLY Official Crossings Punch Roads/Busways) ---- */
  const crosswalkList = [];
  const rawXws = ctx.WORLD_ANCHORS?.crosswalks || [];
  for (let i = 0; i < rawXws.length; i++) {
    const xw = rawXws[i];
    if (!xw) continue;
    const pts = xw.pl?.p || (xw.p0 && xw.p1 ? [xw.p0, xw.p1] : null);
    if (!pts || pts.length < 2) continue;
    const rec = {
      id: crosswalkList.length,
      p0: pts[0],
      p1: pts[pts.length - 1],
      pts,
      hw: Math.max(1.5, Math.min(2.4, (xw.w || 3.2) * 0.5)),
      y: 0.25,
      raw: xw,
    };
    crosswalkList.push(rec);
    for (let k = 0; k < pts.length - 1; k++) {
      const a = pts[k], b = pts[k + 1];
      _forTilesBbox(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1]), rec.hw + 2.5, bk => bk.crosswalks.push({ ax: a[0], az: a[1], bx: b[0], bz: b[1], hw: rec.hw, yCm: 25, ref: rec }));
    }
  }
  for (let i = 0; i < gambirTransferCrossings.length; i++) {
    const g = gambirTransferCrossings[i];
    const rec = { id: crosswalkList.length, p0: g.p0, p1: g.p1, pts: [g.p0, g.p1], hw: g.hw, y: g.y, raw: g };
    crosswalkList.push(rec);
    _forTilesBbox(Math.min(g.p0[0], g.p1[0]), Math.min(g.p0[1], g.p1[1]), Math.max(g.p0[0], g.p1[0]), Math.max(g.p0[1], g.p1[1]), g.hw + 2.5, bk => bk.crosswalks.push({ ax: g.p0[0], az: g.p0[1], bx: g.p1[0], bz: g.p1[1], hw: g.hw, yCm: Math.round(g.y * 100), ref: rec }));
  }

  /* ---- 7) Index Verified Halte Decks, JPO Stairs, Walk Surfaces & Static Solid Props ---- */
  const halteDecks = ctx.WORLD_ANCHORS?.halteDecks || [];
  for (let i = 0; i < halteDecks.length; i++) {
    const hd = halteDecks[i];
    if (!hd) continue;
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    if (hd.kind === 'poly' && hd.ring?.length >= 3) {
      const bb = _ringBbox(hd.ring);
      x0 = bb.x0; z0 = bb.z0; x1 = bb.x1; z1 = bb.z1;
    } else if (hd.kind === 'obb') {
      const ex = Math.abs(hd.tx || 1) * (hd.hl || 4) + Math.abs(hd.tz || 0) * (hd.hw || 2);
      const ez = Math.abs(hd.tz || 0) * (hd.hl || 4) + Math.abs(hd.tx || 1) * (hd.hw || 2);
      x0 = hd.cx - ex; x1 = hd.cx + ex; z0 = hd.cz - ez; z1 = hd.cz + ez;
    } else if (hd.kind === 'disc') {
      x0 = hd.cx - hd.r; x1 = hd.cx + hd.r; z0 = hd.cz - hd.r; z1 = hd.cz + hd.r;
    } else continue;
    const rec = { ...hd, deckId: i, x0, z0, x1, z1 };
    _forTilesBbox(x0, z0, x1, z1, 2, bk => bk.halteDecks.push(rec));
  }

  const jpoStairs = ctx.WORLD_ANCHORS?.jpoStairs || [];
  for (let i = 0; i < jpoStairs.length; i++) {
    const js = jpoStairs[i];
    if (!js || !Number.isFinite(js.gx) || !Number.isFinite(js.tx)) continue;
    const hw = Math.max(1.0, (js.w || js.width || 2.1) * 0.5);
    const rec = {
      ax: js.gx, az: js.gz, bx: js.tx, bz: js.tz,
      y0: js.gy ?? 0.24, y1: js.ty ?? 5.4, hw, surf: SURF_STAIR_FLIGHT, name: js.name || 'Tangga JPO',
    };
    _forTilesBbox(Math.min(js.gx, js.tx), Math.min(js.gz, js.tz), Math.max(js.gx, js.tx), Math.max(js.gz, js.tz), hw + 1.5, bk => bk.stairLinks.push(rec));
  }

  const walkSurfs = ctx.WORLD_ANCHORS?.walkSurfaces || [];
  const _ingestWalkSurface = (sf) => {
    if (!sf || !Number.isFinite(sf.x0) || !Number.isFinite(sf.x1)) return;
    _forTilesBbox(sf.x0, sf.z0, sf.x1, sf.z1, 1, bk => {
      const yTop = Number.isFinite(sf.y1) ? Math.max(sf.y0 ?? 0, sf.y1) : (sf.y ?? 0.24);
      if (yTop > 1.35 && !sf.solidBelow) bk.elevSurfs.push(sf);
      else bk.walkSurfs.push(sf);
    });
  };
  for (let i = 0; i < walkSurfs.length; i++) _ingestWalkSurface(walkSurfs[i]);

  // Solid streetscape obstacles + tree trunks (only ground-level blocking ones)
  const stObs = ctx.WORLD_ANCHORS?.streetObstacles;
  if (stObs?.circles && stObs.circleCount > 0) {
    const c = stObs.circles;
    for (let i = 0; i < stObs.circleCount; i++) {
      const o = i * 6;
      const x = c[o], z = c[o + 1], r = Math.min(1.6, Math.max(0.22, c[o + 2]));
      const yMin = c[o + 3], yMax = c[o + 4];
      if (yMin > 1.8 || yMax < 0.35) continue;
      _forTilesBbox(x - r, z - r, x + r, z + r, 0.5, bk => bk.solidCircles.push({ x, z, r }));
    }
  }
  if (stObs?.capsules && stObs.capsuleCount > 0) {
    const cp = stObs.capsules;
    for (let i = 0; i < stObs.capsuleCount; i++) {
      const o = i * 8;
      const ax = cp[o], az = cp[o + 1], bx = cp[o + 2], bz = cp[o + 3], r = Math.min(1.6, Math.max(0.2, cp[o + 4]));
      const yMin = cp[o + 5], yMax = cp[o + 6];
      if (yMin > 1.8 || yMax < 0.35) continue;
      _forTilesBbox(Math.min(ax, bx), Math.min(az, bz), Math.max(ax, bx), Math.max(az, bz), r + 0.5, bk => bk.solidCaps.push({ ax, az, bx, bz, r }));
    }
  }
  const treeData = ctx.TREEDATA;
  if (Array.isArray(treeData)) {
    for (let i = 0; i < treeData.length; i++) {
      const t = treeData[i];
      if (!t || !Number.isFinite(t[0])) continue;
      const x = t[0], z = t[1], r = 0.36;
      _forTilesBbox(x - r, z - r, x + r, z + r, 0.5, bk => bk.solidCircles.push({ x, z, r }));
    }
  }

  /* ---- Tile Baking (Strict Precedence Rasterizer + Exact Chamfer SDF) ---- */
  const _onlyIfNotRoadOrBusway = (cur) => cur !== SURF_FORBIDDEN_BUSWAY && cur !== SURF_CARRIAGEWAY;
  const _onlyIfNotBusway = (cur) => cur !== SURF_FORBIDDEN_BUSWAY;
  const _onlyIfNotSolid = (cur) => cur !== SURF_SOLID;
  const _onlyIfVoid = (cur) => cur === SURF_VOID;

  function _bakeTile(tx, tz) {
    const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
    const tx0 = tx * TILE_SIZE_M;
    const tz0 = tz * TILE_SIZE_M;
    const surf = new Uint8Array(TILE_CELLS);
    const hCm = new Int16Array(TILE_CELLS);
    const clearanceDm = new Uint8Array(TILE_CELLS);
    const elevSpans = new Map();
    hCm.fill(24);

    // Optional terrain DEM ground height (sampled coarsely every 8m and filled)
    const gFn = ctx.terrain?.getGroundY || ctx.getGroundY;
    if (typeof gFn === 'function') {
      for (let br = 0; br < TILE_DIM; br += 16) {
        for (let bc = 0; bc < TILE_DIM; bc += 16) {
          const gy = gFn(tx0 + (bc + 8) * TILE_CELL_M, tz0 + (br + 8) * TILE_CELL_M);
          if (Number.isFinite(gy) && gy > 0.04 && gy < 12.0) {
            const vCm = Math.round((gy + 0.04) * 100);
            for (let r = br; r < br + 16; r++) {
              const row = r * TILE_DIM;
              for (let c = bc; c < bc + 16; c++) hCm[row + c] = vCm;
            }
          }
        }
      }
    }

    const bk = primByTile.get(_tileKey(tx, tz));
    if (bk) {
      // PASS 1: Base Walkable Canvas (Parks, Plazas, Road Sidewalk Envelopes, Gangs, Footways, Walk Surfaces)
      for (let i = 0; i < bk.parks.length; i++) {
        const p = bk.parks[i];
        _stampPolygon(surf, hCm, tx0, tz0, p.ring, p.bbox, SURF_PARK, p.yCm, 0);
      }
      for (let i = 0; i < bk.plazas.length; i++) {
        const p = bk.plazas[i];
        _stampPolygon(surf, hCm, tx0, tz0, p.ring, p.bbox, p.surf, p.yCm, 0);
      }
      for (let i = 0; i < bk.driveSegs.length; i++) {
        const s = bk.driveSegs[i];
        // Outer pedestrian sidewalk apron along motorized roads (carriageway itself gets punched out in Pass 2)
        const apronW = s.hw + (s.cls === 'service' ? 2.4 : 4.2);
        _stampCapsule(surf, hCm, tx0, tz0, s.ax, s.az, s.bx, s.bz, apronW, SURF_SIDEWALK, 24, _onlyIfVoid);
      }
      for (let i = 0; i < bk.gangSegs.length; i++) {
        const s = bk.gangSegs[i];
        _stampCapsule(surf, hCm, tx0, tz0, s.ax, s.az, s.bx, s.bz, s.hw + 0.55, SURF_GANG_ALLEY, 24);
      }
      for (let i = 0; i < bk.footSegs.length; i++) {
        const s = bk.footSegs[i];
        _stampCapsule(surf, hCm, tx0, tz0, s.ax, s.az, s.bx, s.bz, Math.max(1.4, s.hw), SURF_SIDEWALK, 24);
      }
      for (let i = 0; i < bk.walkSurfs.length; i++) {
        const sf = bk.walkSurfs[i];
        const yCm = Math.round((Number.isFinite(sf.y) ? sf.y : (sf.y0 ?? 0.24)) * 100);
        const st = (sf.kind === 'stair' || sf.kind === 'stairs' || sf.solidBelow) ? SURF_STAIR_FLIGHT : SURF_PLAZA;
        _stampRect(surf, hCm, tx0, tz0, sf.x0, sf.z0, sf.x1, sf.z1, st, yCm);
      }

      // PASS 2: HARD EXCLUSION — Motorized Carriageways & TransJakarta Busways (OVERWRITES ALL SIDEWALKS/FOOTWAYS/PARKS!)
      for (let i = 0; i < bk.driveSegs.length; i++) {
        const s = bk.driveSegs[i];
        _stampCapsule(surf, hCm, tx0, tz0, s.ax, s.az, s.bx, s.bz, s.hw + 0.25, SURF_CARRIAGEWAY, null);
      }
      for (let i = 0; i < bk.buswaySegs.length; i++) {
        const s = bk.buswaySegs[i];
        // Full busway width + 0.55 m MCB separator buffer: ZERO pedestrians allowed on busway lanes!
        _stampCapsule(surf, hCm, tx0, tz0, s.ax, s.az, s.bx, s.bz, s.hw + 0.55, SURF_FORBIDDEN_BUSWAY, null);
      }

      // PASS 3: HARD EXCLUSION — Buildings, Monas Cawan/Pools, Perimeter Fences, Water, Rail Tracks, Street Obstacles
      for (let i = 0; i < bk.buildings.length; i++) {
        const b = bk.buildings[i];
        _stampPolygon(surf, hCm, tx0, tz0, b.ring, b.bbox, SURF_SOLID, null, 0.32);
      }
      // Monas central cawan + 4 reflecting pools
      if (tx0 <= MONAS_CENTRE[0] + 80 && tx0 + TILE_SIZE_M >= MONAS_CENTRE[0] - 80 &&
          tz0 <= MONAS_CENTRE[1] + 80 && tz0 + TILE_SIZE_M >= MONAS_CENTRE[1] - 80) {
        const [mcx, mcz] = MONAS_CENTRE;
        _stampRect(surf, hCm, tx0, tz0, mcx - 45.0, mcz - 45.0, mcx + 45.0, mcz + 45.0, SURF_SOLID, null);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
          _stampRect(surf, hCm, tx0, tz0, mcx + sx * 57 - 14.0, mcz + sz * 57 - 10.0, mcx + sx * 57 + 14.0, mcz + sz * 57 + 10.0, SURF_SOLID, null);
        }
      }
      for (let i = 0; i < bk.fences.length; i++) {
        const f = bk.fences[i];
        _stampCapsule(surf, hCm, tx0, tz0, f.ax, f.az, f.bx, f.bz, f.hw, SURF_SOLID, null);
      }
      // Explicitly open the verified Monas & Gambir Gates (NEVER punching into busways or carriageways!)
      for (let i = 0; i < bk.gateOpenings.length; i++) {
        const g = bk.gateOpenings[i];
        _stampCircle(surf, hCm, tx0, tz0, g.x, g.z, g.r, SURF_PLAZA, 25, _onlyIfNotRoadOrBusway);
      }
      for (let i = 0; i < bk.waters.length; i++) {
        const w = bk.waters[i];
        if (w.kind === 'poly') _stampPolygon(surf, hCm, tx0, tz0, w.ring, w.bbox, SURF_SOLID, null, 0.25);
        else _stampCapsule(surf, hCm, tx0, tz0, w.ax, w.az, w.bx, w.bz, w.hw + 0.3, SURF_SOLID, null);
      }
      for (let i = 0; i < bk.rails.length; i++) {
        const rl = bk.rails[i];
        _stampCapsule(surf, hCm, tx0, tz0, rl.ax, rl.az, rl.bx, rl.bz, rl.hw, SURF_SOLID, null);
      }
      for (let i = 0; i < bk.solidCaps.length; i++) {
        const cp = bk.solidCaps[i];
        _stampCapsule(surf, hCm, tx0, tz0, cp.ax, cp.az, cp.bx, cp.bz, cp.r, SURF_SOLID, null, _onlyIfNotBusway);
      }
      for (let i = 0; i < bk.solidCircles.length; i++) {
        const sc = bk.solidCircles[i];
        _stampCircle(surf, hCm, tx0, tz0, sc.x, sc.z, sc.r, SURF_SOLID, null, _onlyIfNotBusway);
      }

      // PASS 4: AUTHORITATIVE OFFICIAL CROSSWALKS — ONLY verified crosswalks punch carriageways/busways!
      for (let i = 0; i < bk.crosswalks.length; i++) {
        const xw = bk.crosswalks[i];
        _stampCapsule(surf, hCm, tx0, tz0, xw.ax, xw.az, xw.bx, xw.bz, xw.hw, SURF_CROSSWALK, xw.yCm, _onlyIfNotSolid);
        // Guarantee flush curb landings at both ends of each verified crosswalk
        _stampCircle(surf, hCm, tx0, tz0, xw.ax, xw.az, 1.5, SURF_SIDEWALK, 24, cur => cur === SURF_VOID || cur === SURF_CARRIAGEWAY);
        _stampCircle(surf, hCm, tx0, tz0, xw.bx, xw.bz, 1.5, SURF_SIDEWALK, 24, cur => cur === SURF_VOID || cur === SURF_CARRIAGEWAY);
      }

      // PASS 5: HALTE DECKS (Ground-level decks stamp directly with true deck height; elevated decks stamp into elevSpans)
      for (let i = 0; i < bk.halteDecks.length; i++) {
        const hd = bk.halteDecks[i];
        const yCm = Math.round((hd.y ?? 0.95) * 100);
        if ((hd.y ?? 0.95) <= 1.45) {
          if (hd.kind === 'poly') _stampPolygon(surf, hCm, tx0, tz0, hd.ring, hd, SURF_HALTE_DECK, yCm, 0);
          else if (hd.kind === 'obb') _stampObb(surf, hCm, tx0, tz0, hd.cx, hd.cz, hd.tx || 1, hd.tz || 0, hd.hl || 4, hd.hw || 2, SURF_HALTE_DECK, yCm);
          else if (hd.kind === 'disc') _stampCircle(surf, hCm, tx0, tz0, hd.cx, hd.cz, hd.r, SURF_HALTE_DECK, yCm);
        } else {
          // Record elevated halte / skydeck into sparse multi-level span map
          const c0 = Math.max(0, Math.floor((hd.x0 - tx0) * INV_CELL_M));
          const c1 = Math.min(TILE_DIM - 1, Math.ceil((hd.x1 - tx0) * INV_CELL_M));
          const r0 = Math.max(0, Math.floor((hd.z0 - tz0) * INV_CELL_M));
          const r1 = Math.min(TILE_DIM - 1, Math.ceil((hd.z1 - tz0) * INV_CELL_M));
          for (let r = r0; r <= r1; r++) {
            const wz = tz0 + (r + 0.5) * TILE_CELL_M;
            for (let c = c0; c <= c1; c++) {
              const wx = tx0 + (c + 0.5) * TILE_CELL_M;
              const hit = hd.kind === 'disc'
                ? ((wx - hd.cx) ** 2 + (wz - hd.cz) ** 2 <= hd.r * hd.r)
                : hd.kind === 'poly' ? _pointInRing(wx, wz, hd.ring) : true;
              if (!hit) continue;
              const idx = r * TILE_DIM + c;
              let arr = elevSpans.get(idx);
              if (!arr) { arr = []; elevSpans.set(idx, arr); }
              arr.push({ y: hd.y, surf: SURF_HALTE_DECK, ownerId: hd.deckId });
            }
          }
        }
      }

      // Stamp JPO decks & stair flights into sparse multi-level span map
      const _stampElevSeg = (seg) => {
        const minX = Math.min(seg.ax, seg.bx) - seg.hw;
        const maxX = Math.max(seg.ax, seg.bx) + seg.hw;
        const minZ = Math.min(seg.az, seg.bz) - seg.hw;
        const maxZ = Math.max(seg.az, seg.bz) + seg.hw;
        const c0 = Math.max(0, Math.floor((minX - tx0) * INV_CELL_M));
        const c1 = Math.min(TILE_DIM - 1, Math.ceil((maxX - tx0) * INV_CELL_M));
        const r0 = Math.max(0, Math.floor((minZ - tz0) * INV_CELL_M));
        const r1 = Math.min(TILE_DIM - 1, Math.ceil((maxZ - tz0) * INV_CELL_M));
        const dx = seg.bx - seg.ax, dz = seg.bz - seg.az;
        const l2 = dx * dx + dz * dz || 1;
        const hw2 = seg.hw * seg.hw;
        for (let r = r0; r <= r1; r++) {
          const wz = tz0 + (r + 0.5) * TILE_CELL_M;
          for (let c = c0; c <= c1; c++) {
            const wx = tx0 + (c + 0.5) * TILE_CELL_M;
            const u = Math.max(0, Math.min(1, ((wx - seg.ax) * dx + (wz - seg.az) * dz) / l2));
            const rx = seg.ax + dx * u - wx, rz = seg.az + dz * u - wz;
            if (rx * rx + rz * rz <= hw2) {
              const idx = r * TILE_DIM + c;
              let arr = elevSpans.get(idx);
              if (!arr) { arr = []; elevSpans.set(idx, arr); }
              arr.push({ y: seg.y0 + (seg.y1 - seg.y0) * u, surf: seg.surf, ownerId: -1 });
            }
          }
        }
      };
      for (let i = 0; i < bk.elevSurfs.length; i++) {
        const es = bk.elevSurfs[i];
        if (Number.isFinite(es.ax)) _stampElevSeg(es);
      }
      for (let i = 0; i < bk.stairLinks.length; i++) _stampElevSeg(bk.stairLinks[i]);
    }

    // PASS 5B: Layer 0 WorldSimRegistry late-streamed surfaces/obstacles + Layer 1 dynamic disaster block zones
    const reg = ctx.worldSimRegistry;
    if (reg) {
      const tx1 = tx0 + TILE_SIZE_M, tz1 = tz0 + TILE_SIZE_M;
      for (let i = 0; i < reg.walkSurfaces.length; i++) {
        const ws = reg.walkSurfaces[i];
        if (ws.x1 < tx0 || ws.x0 > tx1 || ws.z1 < tz0 || ws.z0 > tz1) continue;
        _stampRect(surf, hCm, tx0, tz0, ws.x0, ws.z0, ws.x1, ws.z1, SURF_PLAZA, Math.round(ws.y * 100), _onlyIfNotRoadOrBusway);
      }
      for (let i = 0; i < reg.solidObstacles.length; i++) {
        const ob = reg.solidObstacles[i];
        if (ob.x1 < tx0 || ob.x0 > tx1 || ob.z1 < tz0 || ob.z0 > tz1) continue;
        if (ob.y0 <= 1.8 && ob.y1 >= 0.25) {
          _stampRect(surf, hCm, tx0, tz0, ob.x0, ob.z0, ob.x1, ob.z1, SURF_SOLID, null, _onlyIfNotBusway);
        }
      }
    }
    if (dynamicBlockZones.size > 0) {
      const tx1 = tx0 + TILE_SIZE_M, tz1 = tz0 + TILE_SIZE_M;
      for (const zb of dynamicBlockZones.values()) {
        if (zb.x1 < tx0 || zb.x0 > tx1 || zb.z1 < tz0 || zb.z0 > tz1) continue;
        _stampRect(surf, hCm, tx0, tz0, zb.x0, zb.z0, zb.x1, zb.z1, SURF_SOLID, null, null);
      }
    }

    // PASS 6: Exact 2-Pass Chamfer Clearance SDF (~0.18 ms)
    _computeClearanceSdf(surf, clearanceDm);

    const dtMs = (typeof performance !== 'undefined' ? performance.now() : 0) - t0;
    totalBakes++;
    totalBakeMs += dtMs;

    const tile = {
      tx, tz, tx0, tz0,
      key: _tileKey(tx, tz),
      surf, hCm, clearanceDm, elevSpans,
      lastUsed: ++lruClock,
      rev: navRevision,
    };

    // LRU eviction when cache exceeds maxCachedTiles
    if (tileCache.size >= maxCachedTiles) {
      let oldestK = -1, oldestT = Infinity;
      for (const [k, v] of tileCache) {
        if (v.lastUsed < oldestT) { oldestT = v.lastUsed; oldestK = k; }
      }
      if (oldestK !== -1) tileCache.delete(oldestK);
    }
    tileCache.set(tile.key, tile);
    return tile;
  }

  function getTile(tx, tz) {
    const k = _tileKey(tx, tz);
    let tile = tileCache.get(k);
    if (tile && tile.rev === navRevision) {
      tile.lastUsed = ++lruClock;
      return tile;
    }
    return _bakeTile(tx, tz);
  }

  /**
   * O(1) ~10ns spatial sample at world `(x, z)` and optional `refY`.
   * Writes into pre-allocated `out` object (zero GC!).
   */
  function sample(x, z, refY = 0.24, out = null) {
    const res = out || {
      walkable: false, surf: SURF_VOID, y: 0.24, clearanceM: 0,
      gradX: 0, gradZ: 0, isBusway: false, isRoad: false, isCrosswalk: false, isElevated: false,
    };
    const tx = Math.floor(x * INV_TILE_SIZE);
    const tz = Math.floor(z * INV_TILE_SIZE);
    const tile = getTile(tx, tz);
    const c = Math.max(0, Math.min(TILE_DIM - 1, Math.floor((x - tile.tx0) * INV_CELL_M)));
    const r = Math.max(0, Math.min(TILE_DIM - 1, Math.floor((z - tile.tz0) * INV_CELL_M)));
    const idx = r * TILE_DIM + c;

    // Check sparse elevated stack first when agent is elevated (> 1.15 m)
    if (refY > 1.15 && tile.elevSpans.size > 0) {
      const spans = tile.elevSpans.get(idx);
      if (spans) {
        let best = null, bestDy = 1.4;
        for (let i = 0; i < spans.length; i++) {
          const dy = Math.abs(spans[i].y - refY);
          if (dy < bestDy) { bestDy = dy; best = spans[i]; }
        }
        if (best) {
          res.walkable = true;
          res.surf = best.surf;
          res.y = best.y;
          res.clearanceM = 1.2;
          res.gradX = 0;
          res.gradZ = 0;
          res.isBusway = false;
          res.isRoad = false;
          res.isCrosswalk = false;
          res.isElevated = true;
          return res;
        }
      }
    }

    const s = tile.surf[idx];
    const dm = tile.clearanceDm[idx];
    res.surf = s;
    res.walkable = s >= SURF_SIDEWALK;
    res.y = tile.hCm[idx] * 0.01;
    res.clearanceM = dm * 0.1;
    res.isBusway = s === SURF_FORBIDDEN_BUSWAY;
    res.isRoad = s === SURF_CARRIAGEWAY;
    res.isCrosswalk = s === SURF_CROSSWALK;
    res.isElevated = s >= SURF_STAIR_FLIGHT;

    // Analytical SDF repulsion gradient pointing AWAY from nearest wall/busway/curb
    const dL = c > 0 ? tile.clearanceDm[idx - 1] : dm;
    const dR = c + 1 < TILE_DIM ? tile.clearanceDm[idx + 1] : dm;
    const dU = r > 0 ? tile.clearanceDm[idx - TILE_DIM] : dm;
    const dD = r + 1 < TILE_DIM ? tile.clearanceDm[idx + TILE_DIM] : dm;
    const gx = dR - dL;
    const gz = dD - dU;
    const gl = Math.hypot(gx, gz);
    if (gl > 1e-4) { res.gradX = gx / gl; res.gradZ = gz / gl; }
    else { res.gradX = 0; res.gradZ = 0; }
    return res;
  }

  function sampleSurf(x, z) {
    const tx = Math.floor(x * INV_TILE_SIZE);
    const tz = Math.floor(z * INV_TILE_SIZE);
    const tile = getTile(tx, tz);
    const c = Math.max(0, Math.min(TILE_DIM - 1, Math.floor((x - tile.tx0) * INV_CELL_M)));
    const r = Math.max(0, Math.min(TILE_DIM - 1, Math.floor((z - tile.tz0) * INV_CELL_M)));
    return tile.surf[r * TILE_DIM + c];
  }

  function sampleClearanceM(x, z) {
    const tx = Math.floor(x * INV_TILE_SIZE);
    const tz = Math.floor(z * INV_TILE_SIZE);
    const tile = getTile(tx, tz);
    const c = Math.max(0, Math.min(TILE_DIM - 1, Math.floor((x - tile.tx0) * INV_CELL_M)));
    const r = Math.max(0, Math.min(TILE_DIM - 1, Math.floor((z - tile.tz0) * INV_CELL_M)));
    return tile.clearanceDm[r * TILE_DIM + c] * 0.1;
  }

  /**
   * Verify every 0.5 m sample along segment `(x0, z0) -> (x1, z1)` is strictly walkable
   * (zero busway cutting, zero fence jumping, zero wall clipping).
   */
  function isSegmentWalkable(x0, z0, x1, z1, allowCrosswalk = true, minClearM = 0.0) {
    const dx = x1 - x0, dz = z1 - z0;
    const dist = Math.hypot(dx, dz);
    const steps = Math.max(1, Math.ceil(dist * 2.0));
    const minDm = Math.round(minClearM * 10);
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const wx = x0 + dx * u, wz = z0 + dz * u;
      const tx = Math.floor(wx * INV_TILE_SIZE);
      const tz = Math.floor(wz * INV_TILE_SIZE);
      const tile = getTile(tx, tz);
      const c = Math.max(0, Math.min(TILE_DIM - 1, Math.floor((wx - tile.tx0) * INV_CELL_M)));
      const r = Math.max(0, Math.min(TILE_DIM - 1, Math.floor((wz - tile.tz0) * INV_CELL_M)));
      const idx = r * TILE_DIM + c;
      const s = tile.surf[idx];
      if (s < SURF_SIDEWALK) return false;
      if (!allowCrosswalk && s === SURF_CROSSWALK) return false;
      if (minDm > 0 && tile.clearanceDm[idx] < minDm) return false;
    }
    return true;
  }

  /**
   * Find the nearest strictly walkable ground point `(x, z)` around `(qx, qz)` within `maxR` m,
   * preferring high-clearance sidewalk/plaza cells (`clearance >= minClearM`), NEVER busways/roads/walls.
   */
  function findNearestWalkable(qx, qz, maxR = 14, minClearM = 0.5, out = null) {
    const res = out || { found: false, x: qx, z: qz, y: 0.24, surf: SURF_VOID, clearanceM: 0 };
    res.found = false;
    const stepsR = Math.ceil(maxR / 0.5);
    const minDm = Math.round(minClearM * 10);
    let bestScore = Infinity;
    for (let ring = 0; ring <= stepsR; ring++) {
      const rad = ring * 0.5;
      const nAng = ring === 0 ? 1 : Math.min(32, Math.max(8, ring * 6));
      for (let k = 0; k < nAng; k++) {
        const ang = (k / nAng) * Math.PI * 2;
        const wx = qx + Math.cos(ang) * rad;
        const wz = qz + Math.sin(ang) * rad;
        const tx = Math.floor(wx * INV_TILE_SIZE);
        const tz = Math.floor(wz * INV_TILE_SIZE);
        const tile = getTile(tx, tz);
        const c = Math.max(0, Math.min(TILE_DIM - 1, Math.floor((wx - tile.tx0) * INV_CELL_M)));
        const r = Math.max(0, Math.min(TILE_DIM - 1, Math.floor((wz - tile.tz0) * INV_CELL_M)));
        const idx = r * TILE_DIM + c;
        const s = tile.surf[idx];
        if (s < SURF_SIDEWALK || s === SURF_CROSSWALK) continue;
        const dm = tile.clearanceDm[idx];
        const score = rad + (dm < minDm ? (minDm - dm) * 0.6 : 0);
        if (score < bestScore) {
          bestScore = score;
          res.found = true;
          res.x = tile.tx0 + (c + 0.5) * TILE_CELL_M;
          res.z = tile.tz0 + (r + 0.5) * TILE_CELL_M;
          res.y = tile.hCm[idx] * 0.01;
          res.surf = s;
          res.clearanceM = dm * 0.1;
          if (dm >= minDm && rad <= 1.0) return res;
        }
      }
      if (res.found && res.clearanceM >= minClearM) return res;
    }
    return res;
  }

  /**
   * Zero-GC weighted A* over the rendered Tile NavField with step-level 0.5 m wall/busway verification
   * (mathematically cannot jump across thin Monas fences or busway lanes!) + funnel string-pulling.
   */
  const _snapStart = { found: false, x: 0, z: 0, y: 0.24, surf: 0, clearanceM: 0 };
  const _snapGoal  = { found: false, x: 0, z: 0, y: 0.24, surf: 0, clearanceM: 0 };

  function findPath(sx, sz, gx, gz, outX, outZ, maxPts = 64, opts = null) {
    const startOk = sampleSurf(sx, sz) >= SURF_SIDEWALK;
    const x0 = startOk ? sx : (findNearestWalkable(sx, sz, 10, 0.4, _snapStart).found ? _snapStart.x : sx);
    const z0 = startOk ? sz : (_snapStart.found ? _snapStart.z : sz);
    const goalOk = sampleSurf(gx, gz) >= SURF_SIDEWALK;
    const x1 = goalOk ? gx : (findNearestWalkable(gx, gz, 12, 0.4, _snapGoal).found ? _snapGoal.x : gx);
    const z1 = goalOk ? gz : (_snapGoal.found ? _snapGoal.z : gz);
    if (sampleSurf(x0, z0) < SURF_SIDEWALK || sampleSurf(x1, z1) < SURF_SIDEWALK) return 0;

    const totalD = Math.hypot(x1 - x0, z1 - z0);
    if (totalD < 0.8) {
      outX[0] = x1; outZ[0] = z1;
      return 1;
    }
    // Fast direct line-of-sight shortcut when unobstructed
    if (totalD <= 95 && isSegmentWalkable(x0, z0, x1, z1, true, 0.3)) {
      outX[0] = x1; outZ[0] = z1;
      return 1;
    }

    // Adaptive search stride: 1.0 m for short/mid walks, 2.0 m for longer walks (never skips a 2 m sidewalk!).
    // Every edge transition verifies 0.5 m sub-cells via isSegmentWalkable -> zero fence/busway jumps!
    const stride = opts?.strideM ?? (totalD <= 160 ? 1.0 : 2.0);
    const invS = 1 / stride;
    const maxExp = Math.min(_ASTAR_MAX_NODES - 16, opts?.maxExpansions ?? (totalD <= 160 ? 1400 : 2200));
    const sgx = Math.round(x0 * invS), sgz = Math.round(z0 * invS);
    const ggx = Math.round(x1 * invS), ggz = Math.round(z1 * invS);

    _nodeMap.clear();
    let heapLen = 0;
    let nodeCnt = 0;
    const _push = (idx, fVal) => {
      let i = heapLen++;
      _heapKey[i] = idx;
      _heapF[i] = fVal;
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (_heapF[p] <= _heapF[i]) break;
        const tk = _heapKey[p]; _heapKey[p] = _heapKey[i]; _heapKey[i] = tk;
        const tf = _heapF[p];   _heapF[p] = _heapF[i];     _heapF[i] = tf;
        i = p;
      }
    };
    const _pop = () => {
      const top = _heapKey[0];
      heapLen--;
      if (heapLen > 0) {
        _heapKey[0] = _heapKey[heapLen];
        _heapF[0] = _heapF[heapLen];
        let i = 0;
        for (;;) {
          const l = (i << 1) + 1, r = l + 1;
          let s = i;
          if (l < heapLen && _heapF[l] < _heapF[s]) s = l;
          if (r < heapLen && _heapF[r] < _heapF[s]) s = r;
          if (s === i) break;
          const tk = _heapKey[i]; _heapKey[i] = _heapKey[s]; _heapKey[s] = tk;
          const tf = _heapF[i];   _heapF[i] = _heapF[s];     _heapF[s] = tf;
          i = s;
        }
      }
      return top;
    };
    const _gKey = (ix, iz) => ((ix + 8192) << 14) | ((iz + 8192) & 0x3fff);

    _nodeGX[0] = sgx; _nodeGZ[0] = sgz; _nodeG[0] = 0; _nodePar[0] = -1;
    nodeCnt = 1;
    _nodeMap.set(_gKey(sgx, sgz), 0);
    _push(0, Math.hypot(ggx - sgx, ggz - sgz) * stride * 1.15);

    let bestNode = 0;
    let bestH = Math.hypot(ggx - sgx, ggz - sgz) * stride;
    let goalNode = -1;
    let expansions = 0;

    while (heapLen > 0 && expansions < maxExp && nodeCnt < _ASTAR_MAX_NODES - 10) {
      const cur = _pop();
      expansions++;
      const cx = _nodeGX[cur], cz = _nodeGZ[cur];
      const wx = cx === sgx && cz === sgz ? x0 : cx * stride;
      const wz = cx === sgx && cz === sgz ? z0 : cz * stride;
      const distGoal = Math.hypot(x1 - wx, z1 - wz);
      if (distGoal <= stride * 1.45 && isSegmentWalkable(wx, wz, x1, z1, true, 0.0)) {
        goalNode = cur;
        break;
      }
      if (distGoal < bestH) { bestH = distGoal; bestNode = cur; }

      const gCur = _nodeG[cur];
      for (let d = 0; d < 8; d++) {
        const nx = cx + _DIRS8[d][0], nz = cz + _DIRS8[d][1];
        const nwx = nx * stride, nwz = nz * stride;
        const ns = sampleSurf(nwx, nwz);
        if (ns < SURF_SIDEWALK) continue;
        // Strict 0.5 m intermediate check prevents leaping across thin fences or busway strips
        if (!isSegmentWalkable(wx, wz, nwx, nwz, true, 0.0)) continue;
        const clr = sampleClearanceM(nwx, nwz);
        const clearPen = clr < 0.7 ? (0.7 - clr) * 2.2 : 0;
        const xwPen = ns === SURF_CROSSWALK ? 0.45 : 0;
        const memPen = opts?.penaltyFn ? opts.penaltyFn(nwx, nwz) : 0;
        const stepCost = _DIRS8[d][2] * stride + clearPen + xwPen + memPen;
        const ng = gCur + stepCost;
        const nk = _gKey(nx, nz);
        const ex = _nodeMap.get(nk);
        if (ex === undefined) {
          const id = nodeCnt++;
          _nodeGX[id] = nx; _nodeGZ[id] = nz; _nodeG[id] = ng; _nodePar[id] = cur;
          _nodeMap.set(nk, id);
          const h = Math.hypot(x1 - nwx, z1 - nwz);
          _push(id, ng + h * 1.18);
        } else if (ng + 0.05 < _nodeG[ex]) {
          _nodeG[ex] = ng;
          _nodePar[ex] = cur;
          const h = Math.hypot(x1 - nwx, z1 - nwz);
          _push(ex, ng + h * 1.18);
        }
      }
    }

    const endIdx = goalNode >= 0 ? goalNode : (bestH < totalD * 0.72 ? bestNode : -1);
    if (endIdx < 0) return 0;

    // Backtrack raw path
    let rawLen = 0;
    let p = endIdx;
    while (p >= 0 && rawLen < _rawPathX.length - 2) {
      const gxP = _nodeGX[p], gzP = _nodeGZ[p];
      _rawPathX[rawLen] = (p === 0) ? x0 : gxP * stride;
      _rawPathZ[rawLen] = (p === 0) ? z0 : gzP * stride;
      rawLen++;
      p = _nodePar[p];
    }
    // Reverse in-place
    for (let i = 0, j = rawLen - 1; i < j; i++, j--) {
      const tx = _rawPathX[i]; _rawPathX[i] = _rawPathX[j]; _rawPathX[j] = tx;
      const tz = _rawPathZ[i]; _rawPathZ[i] = _rawPathZ[j]; _rawPathZ[j] = tz;
    }
    if (goalNode >= 0 && rawLen < _rawPathX.length) {
      _rawPathX[rawLen] = x1;
      _rawPathZ[rawLen] = z1;
      rawLen++;
    }
    if (rawLen < 2) return 0;

    // Greedy line-of-sight funnel smoothing (removes jagged grid staircase while keeping 0.5m safety!)
    let smLen = 0;
    let anchor = 0;
    while (anchor < rawLen - 1 && smLen < _smPathX.length) {
      let far = anchor + 1;
      const maxLook = Math.min(rawLen - 1, anchor + 18);
      for (let cand = maxLook; cand > anchor + 1; cand--) {
        if (isSegmentWalkable(_rawPathX[anchor], _rawPathZ[anchor], _rawPathX[cand], _rawPathZ[cand], true, 0.3)) {
          far = cand;
          break;
        }
      }
      _smPathX[smLen] = _rawPathX[far];
      _smPathZ[smLen] = _rawPathZ[far];
      smLen++;
      anchor = far;
    }

    const nOut = Math.min(smLen, maxPts);
    for (let i = 0; i < nOut; i++) {
      outX[i] = _smPathX[i];
      outZ[i] = _smPathZ[i];
    }
    return nOut;
  }

  /* ---- Certified Regions & Cross-Region Border Portals ---- */
  function isInCertifiedRegion(x, z) {
    for (let i = 0; i < CERTIFIED_REGIONS.length; i++) {
      const rg = CERTIFIED_REGIONS[i];
      if (!rg.active) continue;
      if (x >= rg.minX && x <= rg.maxX && z >= rg.minZ && z <= rg.maxZ) return true;
    }
    return false;
  }

  // Snap each cross-region border portal onto a verified walkable sidewalk cell
  const borderPortals = [];
  const _bpSnap = { found: false, x: 0, z: 0, y: 0.24, surf: 0, clearanceM: 0 };
  for (let i = 0; i < GAMBIR_BORDER_PORTALS.length; i++) {
    const bp = GAMBIR_BORDER_PORTALS[i];
    const ok = findNearestWalkable(bp.x, bp.z, 26, 0.6, _bpSnap);
    borderPortals.push({
      ...bp,
      x: ok.found ? _bpSnap.x : bp.x,
      z: ok.found ? _bpSnap.z : bp.z,
      y: ok.found ? _bpSnap.y : 0.24,
      verified: ok.found,
    });
  }

  // Verified Gambir TransJakarta halte portals (from rendered halteDecks + halteEvents.gates)
  const haltePortals = [];
  const halteGates = ctx.WORLD_ANCHORS?.halteEvents?.gates || [];
  const halteDoors = ctx.WORLD_ANCHORS?.halteEvents?.doors || [];
  for (let i = 0; i < halteDecks.length; i++) {
    const hd = halteDecks[i];
    if (!hd) continue;
    let cx = hd.cx, cz = hd.cz;
    if (!Number.isFinite(cx) && hd.kind === 'poly' && hd.ring?.length) {
      let sx = 0, sz = 0;
      for (let k = 0; k < hd.ring.length; k++) { sx += hd.ring[k][0]; sz += hd.ring[k][1]; }
      cx = sx / hd.ring.length; cz = sz / hd.ring.length;
    }
    if (!Number.isFinite(cx) || !isInCertifiedRegion(cx, cz)) continue;
    let gate = null, bestG = 32;
    for (let g = 0; g < halteGates.length; g++) {
      const hg = halteGates[g];
      if (!hg) continue;
      const d = Math.hypot(hg.x - cx, hg.z - cz);
      if (d < bestG) { bestG = d; gate = hg; }
    }
    const doors = [];
    for (let d = 0; d < halteDoors.length; d++) {
      const hdDoor = halteDoors[d];
      if (hdDoor && Math.hypot(hdDoor.x - cx, hdDoor.z - cz) < 32) doors.push(hdDoor);
    }
    const entrySnap = findNearestWalkable(gate ? gate.x : cx, gate ? gate.z : cz, 16, 0.45, _bpSnap);
    if (!entrySnap.found || !isInCertifiedRegion(entrySnap.x, entrySnap.z)) continue;
    haltePortals.push({
      id: `halte_${i}`,
      deckId: i,
      name: hd.name || gate?.name || `Halte #${i}`,
      x: cx, y: hd.y ?? 0.95, z: cz,
      entryX: entrySnap.x,
      entryZ: entrySnap.z,
      entryY: entrySnap.y,
      gate,
      doors,
      deck: hd,
    });
  }

  // Verified Gambir rail station portals (Stasiun Gambir KAI & Stasiun Juanda KRL)
  const railPortals = [];
  const rawRailStations = [
    { id: 'gambir_west', name: 'Stasiun Gambir (Pintu Barat Monas)', x: 312.5, z: -772.0, platX: 342.0, platZ: -778.0, yPlat: 7.4, svc: 'kai' },
    { id: 'gambir_east', name: 'Stasiun Gambir (Pintu Timur Merdeka Timur)', x: 394.5, z: -721.5, platX: 342.0, platZ: -778.0, yPlat: 7.4, svc: 'kai' },
    { id: 'juanda_krl',  name: 'Stasiun KRL Juanda', x: 332.0, z: -1856.0, platX: 330.0, platZ: -1859.0, yPlat: 6.4, svc: 'krl' },
  ];
  for (let i = 0; i < rawRailStations.length; i++) {
    const rs = rawRailStations[i];
    if (!isInCertifiedRegion(rs.x, rs.z)) continue;
    const snap = findNearestWalkable(rs.x, rs.z, 18, 0.5, _bpSnap);
    if (snap.found) {
      railPortals.push({ ...rs, x: snap.x, z: snap.z, y: snap.y, verified: true });
    }
  }

  // Verified Gambir walkable seats (strictly inside certified region & reachable without busway/wall clip)
  const verifiedSeats = [];
  const rawSeats = ctx.WORLD_ANCHORS?.seats || [];
  for (let i = 0; i < rawSeats.length; i++) {
    const st = rawSeats[i];
    if (!st || !Number.isFinite(st.x) || !Number.isFinite(st.z)) continue;
    if (!isInCertifiedRegion(st.x, st.z)) continue;
    if ((st.y ?? 0.24) > 1.35) continue;
    const approach = findNearestWalkable(st.x, st.z, 2.5, 0.3, _bpSnap);
    if (!approach.found) continue;
    verifiedSeats.push({
      seatIdx: i,
      x: st.x,
      y: st.y ?? approach.y,
      z: st.z,
      yaw: st.yaw ?? 0,
      appX: approach.x,
      appZ: approach.z,
      kind: st.kind || 'bench',
      occ: -1,
    });
  }

  function findNearestBorderPortal(x, z) {
    let best = null, bestD2 = Infinity;
    for (let i = 0; i < borderPortals.length; i++) {
      const bp = borderPortals[i];
      if (!bp.verified) continue;
      const d2 = (bp.x - x) ** 2 + (bp.z - z) ** 2;
      if (d2 < bestD2) { bestD2 = d2; best = bp; }
    }
    return best;
  }

  function findBorderPortalToward(targetX, targetZ) {
    // Choose the Gambir border portal closest to the outer-Jakarta destination
    return findNearestBorderPortal(targetX, targetZ);
  }

  function findCrosswalkAt(x, z, maxR = 4.5) {
    let best = null, bestD2 = maxR * maxR;
    for (let i = 0; i < crosswalkList.length; i++) {
      const xw = crosswalkList[i];
      const a = xw.p0, b = xw.p1;
      const dx = b[0] - a[0], dz = b[1] - a[1];
      const l2 = dx * dx + dz * dz || 1;
      const u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2));
      const d2 = (a[0] + dx * u - x) ** 2 + (a[1] + dz * u - z) ** 2;
      if (d2 < bestD2) { bestD2 = d2; best = xw; }
    }
    return best;
  }

  function invalidateBounds(x0, z0, x1, z1) {
    const tMinX = Math.floor(Math.min(x0, x1) * INV_TILE_SIZE);
    const tMaxX = Math.floor(Math.max(x0, x1) * INV_TILE_SIZE);
    const tMinZ = Math.floor(Math.min(z0, z1) * INV_TILE_SIZE);
    const tMaxZ = Math.floor(Math.max(z0, z1) * INV_TILE_SIZE);
    let evicted = 0;
    for (let tx = tMinX; tx <= tMaxX; tx++) {
      for (let tz = tMinZ; tz <= tMaxZ; tz++) {
        if (tileCache.delete(_tileKey(tx, tz))) evicted++;
      }
    }
    return evicted;
  }

  function addDynamicBlockZone(id, x0, z0, x1, z1) {
    const rec = { id: String(id), x0: Math.min(x0, x1), z0: Math.min(z0, z1), x1: Math.max(x0, x1), z1: Math.max(z0, z1) };
    dynamicBlockZones.set(rec.id, rec);
    return invalidateBounds(rec.x0 - 1, rec.z0 - 1, rec.x1 + 1, rec.z1 + 1);
  }

  function removeDynamicBlockZone(id) {
    const rec = dynamicBlockZones.get(String(id));
    if (!rec) return 0;
    dynamicBlockZones.delete(rec.id);
    return invalidateBounds(rec.x0 - 1, rec.z0 - 1, rec.x1 + 1, rec.z1 + 1);
  }

  function clearDynamicBlockZones() {
    if (!dynamicBlockZones.size) return 0;
    let total = 0;
    for (const rec of dynamicBlockZones.values()) {
      total += invalidateBounds(rec.x0 - 1, rec.z0 - 1, rec.x1 + 1, rec.z1 + 1);
    }
    dynamicBlockZones.clear();
    return total;
  }

  function invalidateAll() {
    navRevision++;
    tileCache.clear();
  }

  function getStats() {
    return {
      tileSizeM: TILE_SIZE_M,
      cellSizeM: TILE_CELL_M,
      cachedTiles: tileCache.size,
      totalBakes,
      avgBakeMs: totalBakes ? +(totalBakeMs / totalBakes).toFixed(2) : 0,
      crosswalksIndexed: crosswalkList.length,
      verifiedGates: verifiedGates.length,
      borderPortalsVerified: borderPortals.filter(b => b.verified).length,
      haltePortalsVerified: haltePortals.length,
      railPortalsVerified: railPortals.length,
      verifiedSeats: verifiedSeats.length,
      certifiedRegions: CERTIFIED_REGIONS.filter(r => r.active).map(r => r.id),
      revision: navRevision,
    };
  }

  return {
    TILE_SIZE_M,
    TILE_CELL_M,
    TILE_DIM,
    getTile,
    sample,
    sampleSurf,
    sampleClearanceM,
    isSegmentWalkable,
    findNearestWalkable,
    findPath,
    isInCertifiedRegion,
    borderPortals,
    haltePortals,
    railPortals,
    verifiedSeats,
    verifiedGates,
    crosswalkList,
    halteDecks,
    findNearestBorderPortal,
    findBorderPortalToward,
    findCrosswalkAt,
    invalidateAll,
    invalidateBounds,
    addDynamicBlockZone,
    removeDynamicBlockZone,
    clearDynamicBlockZones,
    getStats,
    get cachedTilesMap() { return tileCache; },
  };
}
