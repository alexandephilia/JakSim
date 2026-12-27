/**
 * Citywide Hierarchical A* Router, Zero-Dependency TypedArray 2.5D ORCA Local Crowd Navigator,
 * Unsignalized Crosswalk Safe Gap Acceptance & Swappable Recast/Detour WASM Adapter for JakSim.
 *
 * Pure ES module (zero Three.js dependency, zero Math.random(), zero hot-loop allocations):
 *   - Runs inside `src/workers/nav-crowd.worker.js` via `createBoundedWorkerPool` in browser
 *     runtimes AND synchronously on the main thread / Node tests with byte-identical results.
 *   - Hierarchical A* (256 m macro clusters + CSR TypedArray fine search) on the stitched
 *     SemanticNavGraph respecting live destruction blockedMask, JPOs, stairs, escalators,
 *     underpasses, and crosswalk signals.
 *   - Backend A (Default): Zero-dependency TypedArray 2.5D ORCA (van den Berg et al.) with exact
 *     avoidance of building footprints/polygons, tree trunks (TREEDATA/EXTRA_TREES), street
 *     furniture/PKL/bollards, live vehicles, and disaster hazards (craters, rifts, fallen trees,
 *     fires, wrecks) + exact unsignalized crosswalk TTC safe gap acceptance (> crossingTime + 1.5s).
 *   - Backend B (Swappable Adapter Hook): `createRecastDetourAdapter` targeting tiled 128 m
 *     `recast-navigation` WASM (`dtNavMesh` + `dtTileCache` + `dtCrowd`) without installing
 *     unapproved npm dependencies.
 */

import { createBoundedWorkerPool } from '../core/world-streamer.js';

/* ============================================================================
   1. CONSTANTS, BITFLAGS & BACKEND REGISTRY
   ============================================================================ */

export const NAV_BACKEND_ORCA   = 'orca-2.5d';
export const NAV_BACKEND_RECAST = 'recast-detour-wasm';

/* SemanticNavGraph edge bitflags */
export const EDGE_FLAG_NONE             = 0;
export const EDGE_FLAG_BLOCKED_DISASTER = 1 << 0;
export const EDGE_FLAG_BLOCKED_FIRE     = 1 << 1;
export const EDGE_FLAG_CROSSWALK_RED    = 1 << 2;
export const EDGE_FLAG_STAIR            = 1 << 3;
export const EDGE_FLAG_ESCALATOR        = 1 << 4;
export const EDGE_FLAG_UNDERPASS        = 1 << 5;
export const EDGE_FLAG_JPO              = 1 << 6;
export const EDGE_FLAG_CROSSWALK        = 1 << 7;
export const EDGE_FLAG_CLOSED           = 1 << 8;
export const EDGE_FLAG_JAYWALK          = 1 << 9;
export const EDGE_BLOCK_ANY_MASK        = EDGE_FLAG_BLOCKED_DISASTER | EDGE_FLAG_BLOCKED_FIRE | EDGE_FLAG_CLOSED;

/* Obstacle classes */
export const OBS_WALL        = 1;
export const OBS_TREE        = 2;
export const OBS_PROP        = 3;
export const OBS_VEHICLE     = 4;
export const OBS_CRATER      = 5;
export const OBS_FIRE        = 6;
export const OBS_WRECK       = 7;
export const OBS_RIFT        = 8;
export const OBS_FALLEN_TREE = 9;
export const OBS_VEGETATION  = 10;
export const OBS_WATER       = 11;

/**
 * Universal Dynamic World Obstacle Bus:
 * Safe to call at ANY boot or late-streaming stage (before or after `trains-peds-life.js`).
 * If `ctx.localCrowdNav` is live, ingests immediately; also queues into `ctx.WORLD_ANCHORS`
 * so boot-time sync or future rebuilds never drop late-streamed landmark/streetscape obstacles!
 */
export function pushDynamicObstacleCircle(ctx, x, z, r, yMin = -0.35, yMax = 2.4, kind = OBS_PROP) {
  if (!ctx || !Number.isFinite(x) || !Number.isFinite(z) || !(r > 0.05)) return;
  const wa = (ctx.WORLD_ANCHORS ||= {});
  const buf = (wa._dynObsCircles ||= []);
  buf.push(x, z, r, yMin, yMax, kind);
  if (ctx.localCrowdNav?.obstacles) {
    ctx.localCrowdNav.obstacles.addStaticCircle(x, z, r, kind, yMin, yMax, 0);
    wa._dynObsCircDrained = buf.length;
  }
}

export function pushDynamicObstacleCapsule(ctx, ax, az, bx, bz, r, yMin = -0.35, yMax = 2.4, kind = OBS_WALL) {
  if (!ctx || !Number.isFinite(ax) || !Number.isFinite(az) || !Number.isFinite(bx) || !Number.isFinite(bz) || !(r > 0.05)) return;
  const wa = (ctx.WORLD_ANCHORS ||= {});
  const buf = (wa._dynObsCaps ||= []);
  buf.push(ax, az, bx, bz, r, yMin, yMax, kind);
  if (ctx.localCrowdNav?.obstacles) {
    ctx.localCrowdNav.obstacles.addStaticCapsule(ax, az, bx, bz, r, kind, yMin, yMax, 0);
    wa._dynObsCapDrained = buf.length;
  }
}

/**
 * Register a walkable elevated/sloped/terraced surface (stairs, ramps, landings, amphitheater decks)
 * so pedestrian elevation & audit checks share the same topology as rendered geometry.
 */
export function registerWalkSurface(ctx, surf) {
  if (!ctx || !surf) return null;
  const { x0, x1, z0, z1 } = surf;
  if (!Number.isFinite(x0) || !Number.isFinite(x1) || !Number.isFinite(z0) || !Number.isFinite(z1)) return null;
  if (!(x1 > x0) || !(z1 > z0)) return null;
  const hasY = typeof surf.yAt === 'function'
    || (Number.isFinite(surf.y0) && Number.isFinite(surf.y1))
    || Number.isFinite(surf.y);
  if (!hasY) return null;
  const wa = (ctx.WORLD_ANCHORS ||= {});
  const arr = (wa.walkSurfaces ||= []);
  arr.push(surf);
  wa._walkSurfVer = (wa._walkSurfVer || 0) + 1;
  return surf;
}

/**
 * Register a semantic 3D walkable corridor (plaza spine, stair aisle, landing, courtyard link)
 * so bespoke landmarks stitch directly into both `WALK_SEGS` and the 3D A* semantic walk graph.
 */
export function registerWalkLink(ctx, link) {
  if (!ctx || !link || !Array.isArray(link.pts) || link.pts.length < 2) return null;
  for (let i = 0; i < link.pts.length; i++) {
    const pt = link.pts[i];
    if (!pt || !Number.isFinite(pt[0]) || !Number.isFinite(pt[1])) return null;
  }
  const wa = (ctx.WORLD_ANCHORS ||= {});
  const arr = (wa.walkLinks ||= []);
  const rec = {
    id: link.id || `wlink_${arr.length}`,
    pts: link.pts,
    y0: Number.isFinite(link.y0) ? link.y0 : (Number.isFinite(link.y) ? link.y : 0.24),
    y1: Number.isFinite(link.y1) ? link.y1 : (Number.isFinite(link.y) ? link.y : 0.24),
    kind: link.kind || 'foot',
    halfW: Number.isFinite(link.halfW) ? link.halfW : 1.1,
    name: link.name || '',
    owner: link.owner || '',
  };
  arr.push(rec);
  wa._walkLinkVer = (wa._walkLinkVer || 0) + 1;
  return rec;
}

/**
 * Register an axis-aligned solid architectural obstacle box into the dynamic obstacle bus
 * without overhanging its AABB ends (capsule end-caps stay flush with the box faces).
 */
export function registerWorldObstacleBox(ctx, x0, z0, x1, z1, yMin = -0.35, yMax = 2.4, kind = OBS_PROP) {
  if (!ctx || !Number.isFinite(x0) || !Number.isFinite(z0) || !Number.isFinite(x1) || !Number.isFinite(z1)) return false;
  if (!Number.isFinite(yMin) || !Number.isFinite(yMax)) return false;
  const ax0 = Math.min(x0, x1), ax1 = Math.max(x0, x1);
  const az0 = Math.min(z0, z1), az1 = Math.max(z0, z1);
  const dx = ax1 - ax0, dz = az1 - az0, h = yMax - yMin;
  if (Math.min(dx, dz) < 0.12 || h < 0.22 || yMin >= 18.0 || yMax <= 0.08) return false;
  const cx = (ax0 + ax1) * 0.5, cz = (az0 + az1) * 0.5;
  if (Math.abs(dx - dz) < 0.08) {
    pushDynamicObstacleCircle(ctx, cx, cz, Math.min(dx, dz) * 0.5, yMin, yMax, kind);
  } else if (dx > dz) {
    const r = dz * 0.5;
    pushDynamicObstacleCapsule(ctx, ax0 + r, cz, ax1 - r, cz, r, yMin, yMax, kind);
  } else {
    const r = dx * 0.5;
    pushDynamicObstacleCapsule(ctx, cx, az0 + r, cx, az1 - r, r, yMin, yMax, kind);
  }
  return true;
}

/* Agent flags */
export const AGENT_FLAG_ACTIVE        = 1 << 0;
export const AGENT_FLAG_ON_CROSSWALK  = 1 << 1;
export const AGENT_FLAG_WAITING_GAP   = 1 << 2;
export const AGENT_FLAG_STATIONARY    = 1 << 3;
export const AGENT_FLAG_INCAPACITATED = 1 << 4;
export const AGENT_FLAG_ELEVATED      = 1 << 5;

/* Shared vertical separation slab (m) matching PBD so stacked levels never collide */
export const PED_VERTICAL_SLAB_M = 1.65;

/* Vehicle flat buffer stride (Float32Array): [id, x, y, z, vx, vz, hx, hz, halfLen, halfWid] */
export const VEH_STRIDE = 10;

/* Default crosswalk safety margin per JakSim spec */
export const CROSSWALK_GAP_MARGIN_S = 1.5;

const EPS = 1e-6;

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function det2(ax, az, bx, bz) {
  return ax * bz - az * bx;
}

function hash2i(cx, cz, mask) {
  return ((Math.imul(cx, 73856093) ^ Math.imul(cz, 19349663)) >>> 0) & mask;
}

function kindNameToCode(kind) {
  if (!kind) return 0;
  if (kind === 'xw' || kind === 'crosswalk') return 1;
  if (kind === 'stair' || kind === 'jpo_stair' || kind === 'steps') return 2;
  if (kind === 'escalator') return 3;
  if (kind === 'ramp') return 4;
  if (kind === 'jpo') return 5;
  if (kind === 'underpass') return 6;
  if (kind === 'alley') return 7;
  return 0;
}

function kindNameToFlags(kind) {
  if (!kind) return 0;
  if (kind === 'xw' || kind === 'crosswalk') return EDGE_FLAG_CROSSWALK;
  if (kind === 'stair' || kind === 'jpo_stair' || kind === 'steps') return EDGE_FLAG_STAIR;
  if (kind === 'escalator') return EDGE_FLAG_ESCALATOR;
  if (kind === 'jpo') return EDGE_FLAG_JPO;
  if (kind === 'underpass') return EDGE_FLAG_UNDERPASS;
  return 0;
}

/* ============================================================================
   2. SERIALIZE SEMANTIC NAV GRAPH -> COMPACT CSR TYPEDARRAYS
   ============================================================================ */

/**
 * Pack a SpatialNavGraph / SemanticNavGraph OR normalize an already-exported
 * `SpatialNavGraph.exportCompactBuffers()` CSR object into canonical CSR TypedArrays
 * suitable for zero-copy Worker transfer and cache-friendly Hierarchical A* routing.
 *
 * Preserves `@world-core`'s exact `nodeBlockedMask`, `nodeCostPenalty`, and `edgeBlockedMask`
 * (`NAV_BLOCK_*` bits 0..15) cleanly separated from topology/signal `edgeFlags` (zero bit collisions!).
 */
export function serializeNavGraphToCSR(navGraph) {
  // Fast path: already a CSR object (including `SpatialNavGraph.exportCompactBuffers()`)
  if (navGraph && navGraph.nodeX && navGraph.edgeHead) {
    const N = (navGraph.nodeCount ?? navGraph.nodeX.length) | 0;
    const E = (navGraph.edgeCount ?? navGraph.edgeTo?.length ?? 0) | 0;
    const edgeFlags = navGraph.edgeFlags instanceof Uint32Array ? navGraph.edgeFlags : new Uint32Array(E);
    const edgeBlockedMask = navGraph.edgeBlockedMask instanceof Uint16Array
      ? navGraph.edgeBlockedMask
      : new Uint16Array(E);
    const nodeBlockedMask = navGraph.nodeBlockedMask instanceof Uint16Array
      ? navGraph.nodeBlockedMask
      : new Uint16Array(N);
    const nodeCostPenalty = navGraph.nodeCostPenalty instanceof Float32Array
      ? navGraph.nodeCostPenalty
      : new Float32Array(N);
    return {
      version: navGraph.version || 1,
      nodeCount: N,
      edgeCount: E,
      nodeX: navGraph.nodeX,
      nodeY: navGraph.nodeY,
      nodeZ: navGraph.nodeZ,
      nodeLayer: navGraph.nodeLayer || new Int8Array(N),
      nodeKind: navGraph.nodeKind || new Uint8Array(N),
      nodeBlockedMask,
      nodeCostPenalty,
      edgeHead: navGraph.edgeHead,
      edgeTo: navGraph.edgeTo,
      edgeCost: navGraph.edgeCost,
      edgeKind: navGraph.edgeKind || new Uint8Array(E),
      edgeFlags,
      edgeBlockedMask,
    };
  }

  const nodes = navGraph?.nodes || [];
  const N = nodes.length;
  let totalEdges = 0;
  for (let i = 0; i < N; i++) {
    totalEdges += (nodes[i]?.edges?.length || 0);
  }

  const nodeX = new Float32Array(N);
  const nodeY = new Float32Array(N);
  const nodeZ = new Float32Array(N);
  const nodeLayer = new Int8Array(N);
  const nodeKind = new Uint8Array(N);
  const nodeBlockedMask = new Uint16Array(N);
  const nodeCostPenalty = new Float32Array(N);
  const edgeHead = new Int32Array(N + 1);
  const edgeTo = new Int32Array(totalEdges);
  const edgeCost = new Float32Array(totalEdges);
  const edgeKind = new Uint8Array(totalEdges);
  const edgeFlags = new Uint32Array(totalEdges);
  const edgeBlockedMask = new Uint16Array(totalEdges);

  const extNodeMask = navGraph?.nodeBlockedMask || navGraph?.nodeBlocked || null;
  const extNodePen = navGraph?.nodeCostPenalty || null;
  const extEdgeMask = navGraph?.blockedMask || navGraph?.edgeBlocked || null;

  let eCursor = 0;
  for (let i = 0; i < N; i++) {
    const nd = nodes[i];
    nodeX[i] = nd ? (nd.x || 0) : 0;
    nodeY[i] = nd ? (nd.y || 0) : 0;
    nodeZ[i] = nd ? (nd.z || 0) : 0;
    nodeLayer[i] = nd ? (nd.layer | 0) : 0;
    nodeKind[i] = nd ? kindNameToCode(nd.kind) : 0;
    nodeBlockedMask[i] = ((extNodeMask ? extNodeMask[i] : 0) | (nd?.blocked ? 1 : 0)) & 0xFFFF;
    nodeCostPenalty[i] = extNodePen ? (extNodePen[i] || 0) : 0;
    edgeHead[i] = eCursor;

    const edges = nd?.edges;
    if (edges) {
      for (let j = 0; j < edges.length; j++) {
        const e = edges[j];
        edgeTo[eCursor] = e.to | 0;
        edgeCost[eCursor] = Math.max(0.25, Number.isFinite(e.cost) ? e.cost : (e.dist || 1));
        edgeKind[eCursor] = kindNameToCode(e.kind);
        let fl = kindNameToFlags(e.kind) | (e.flags | 0);
        let blk = (e.blockedMask | 0) & 0xFFFF;
        if (e.blocked) { fl |= EDGE_FLAG_BLOCKED_DISASTER; blk |= 1; }
        if (extEdgeMask && e.edgeId !== undefined && extEdgeMask[e.edgeId]) {
          blk |= (extEdgeMask[e.edgeId] | 0) & 0xFFFF;
        }
        edgeFlags[eCursor] = fl >>> 0;
        edgeBlockedMask[eCursor] = blk;
        eCursor++;
      }
    }
  }
  edgeHead[N] = eCursor;

  return {
    version: navGraph?.version || 1,
    nodeCount: N,
    edgeCount: eCursor,
    nodeX, nodeY, nodeZ, nodeLayer, nodeKind, nodeBlockedMask, nodeCostPenalty,
    edgeHead, edgeTo, edgeCost, edgeKind, edgeFlags, edgeBlockedMask,
  };
}

/* ============================================================================
   3. CITYWIDE HIERARCHICAL A* ROUTER (256 m MACRO CLUSTERS + CSR FINE A*)
   ============================================================================ */

export class HierarchicalAStarRouter {
  constructor(clusterSizeM = 256) {
    this.clusterSize = clusterSizeM;
    this.invCluster = 1 / clusterSizeM;
    this.nodeCount = 0;
    this.edgeCount = 0;
    this.version = 1;

    // CSR fine graph
    this.nodeX = new Float32Array(0);
    this.nodeY = new Float32Array(0);
    this.nodeZ = new Float32Array(0);
    this.nodeLayer = new Int8Array(0);
    this.nodeKind = new Uint8Array(0);
    this.nodeBlockedMask = new Uint16Array(0);
    this.nodeCostPenalty = new Float32Array(0);
    this.edgeHead = new Int32Array(1);
    this.edgeTo = new Int32Array(0);
    this.edgeCost = new Float32Array(0);
    this.edgeKind = new Uint8Array(0);
    this.edgeFlags = new Uint32Array(0);
    this.edgeBlockedMask = new Uint16Array(0);

    // Spatial node lookup (64 m cells)
    this._nodeCell = 64;
    this._invNodeCell = 1 / 64;
    this._nodeTableSize = 4096;
    this._nodeHead = new Int32Array(this._nodeTableSize).fill(-1);
    this._nodeNext = new Int32Array(0);

    // Macro 256 m cluster graph (HPA*-style corridor pruning)
    this.clusterCount = 0;
    this.nodeCluster = new Int32Array(0);
    this.clusterCx = new Float32Array(0);
    this.clusterCz = new Float32Array(0);
    this.macroHead = new Int32Array(1);
    this.macroTo = new Int32Array(0);
    this.macroCost = new Float32Array(0);

    // Fine A* scratch buffers (zero GC per query)
    this._gScore = new Float32Array(0);
    this._fScore = new Float32Array(0);
    this._cameFrom = new Int32Array(0);
    this._opened = new Uint32Array(0);
    this._closed = new Uint32Array(0);
    this._heap = new Int32Array(0);
    this._stamp = 1;

    // Macro A* scratch buffers
    this._mG = new Float32Array(0);
    this._mF = new Float32Array(0);
    this._mCame = new Int32Array(0);
    this._mOpened = new Uint32Array(0);
    this._mClosed = new Uint32Array(0);
    this._mHeap = new Int32Array(0);
    this._clusterAllowed = new Uint32Array(0);
    this._mStamp = 1;
    this._cStamp = 1;

    // Bounded deterministic route cache (invalidated on graph mutation or density/signal epoch)
    this._cache = new Map();
    this._cacheCap = 256;
    this.edgePenaltyFn = null;
    this.densEpoch = 0;
    this.stats = { queries: 0, cacheHits: 0, hierarchicalUsed: 0, fallbackUsed: 0, lastExpanded: 0 };
  }

  loadCSR(rawCsr) {
    const csr = serializeNavGraphToCSR(rawCsr);
    this.nodeCount = csr.nodeCount | 0;
    this.edgeCount = csr.edgeCount | 0;
    this.nodeX = csr.nodeX;
    this.nodeY = csr.nodeY;
    this.nodeZ = csr.nodeZ;
    this.nodeLayer = csr.nodeLayer;
    this.nodeKind = csr.nodeKind;
    this.nodeBlockedMask = csr.nodeBlockedMask;
    this.nodeCostPenalty = csr.nodeCostPenalty;
    this.edgeHead = csr.edgeHead;
    this.edgeTo = csr.edgeTo;
    this.edgeCost = csr.edgeCost;
    this.edgeKind = csr.edgeKind;
    this.edgeFlags = csr.edgeFlags;
    this.edgeBlockedMask = csr.edgeBlockedMask;

    const N = this.nodeCount;
    this._gScore = new Float32Array(N);
    this._fScore = new Float32Array(N);
    this._cameFrom = new Int32Array(N);
    this._opened = new Uint32Array(N);
    this._closed = new Uint32Array(N);
    this._heap = new Int32Array(Math.max(16, N));
    this._stamp = 1;

    // Rebuild 64 m spatial node lookup
    const tSize = N > 16384 ? 16384 : N > 4096 ? 8192 : 4096;
    this._nodeTableSize = tSize;
    this._nodeHead = new Int32Array(tSize).fill(-1);
    this._nodeNext = new Int32Array(N);
    const mask = tSize - 1;
    for (let i = 0; i < N; i++) {
      const cx = Math.floor(this.nodeX[i] * this._invNodeCell);
      const cz = Math.floor(this.nodeZ[i] * this._invNodeCell);
      const h = hash2i(cx, cz, mask);
      this._nodeNext[i] = this._nodeHead[h];
      this._nodeHead[h] = i;
    }

    this._buildMacroClusters();
    this._cache.clear();
    this.version++;
  }

  _buildMacroClusters() {
    const N = this.nodeCount;
    this.nodeCluster = new Int32Array(N);
    const keyToCid = new Map();
    const sumX = [];
    const sumZ = [];
    const cnt = [];

    for (let i = 0; i < N; i++) {
      const gx = Math.floor(this.nodeX[i] * this.invCluster);
      const gz = Math.floor(this.nodeZ[i] * this.invCluster);
      const key = ((gx + 4096) << 13) | (gz + 4096);
      let cid = keyToCid.get(key);
      if (cid === undefined) {
        cid = sumX.length;
        keyToCid.set(key, cid);
        sumX.push(0); sumZ.push(0); cnt.push(0);
      }
      this.nodeCluster[i] = cid;
      sumX[cid] += this.nodeX[i];
      sumZ[cid] += this.nodeZ[i];
      cnt[cid]++;
    }

    const C = sumX.length;
    this.clusterCount = C;
    this.clusterCx = new Float32Array(C);
    this.clusterCz = new Float32Array(C);
    for (let c = 0; c < C; c++) {
      const inv = 1 / Math.max(1, cnt[c]);
      this.clusterCx[c] = sumX[c] * inv;
      this.clusterCz[c] = sumZ[c] * inv;
    }

    // Build macro cluster adjacency from cross-cluster edges
    const adjMaps = Array.from({ length: C }, () => new Map());
    for (let u = 0; u < N; u++) {
      const cu = this.nodeCluster[u];
      const h0 = this.edgeHead[u], h1 = this.edgeHead[u + 1];
      for (let ei = h0; ei < h1; ei++) {
        const v = this.edgeTo[ei];
        const cv = this.nodeCluster[v];
        if (cv === cu) continue;
        const d = Math.hypot(this.clusterCx[cv] - this.clusterCx[cu], this.clusterCz[cv] - this.clusterCz[cu]);
        const cost = Math.max(10, d);
        const prev = adjMaps[cu].get(cv);
        if (prev === undefined || cost < prev) adjMaps[cu].set(cv, cost);
      }
    }

    let mEdges = 0;
    for (let c = 0; c < C; c++) mEdges += adjMaps[c].size;
    this.macroHead = new Int32Array(C + 1);
    this.macroTo = new Int32Array(mEdges);
    this.macroCost = new Float32Array(mEdges);
    let mCur = 0;
    for (let c = 0; c < C; c++) {
      this.macroHead[c] = mCur;
      for (const [to, cost] of adjMaps[c]) {
        this.macroTo[mCur] = to;
        this.macroCost[mCur] = cost;
        mCur++;
      }
    }
    this.macroHead[C] = mCur;

    this._mG = new Float32Array(C);
    this._mF = new Float32Array(C);
    this._mCame = new Int32Array(C);
    this._mOpened = new Uint32Array(C);
    this._mClosed = new Uint32Array(C);
    this._mHeap = new Int32Array(Math.max(16, C));
    this._clusterAllowed = new Uint32Array(C);
    this._mStamp = 1;
    this._cStamp = 1;
  }

  /** Set optional zero-GC edge penalty hook `(u, v, edgeIdx, flags) => number` (must return >= 0). */
  setEdgePenaltyHook(fn) {
    this.edgePenaltyFn = typeof fn === 'function' ? fn : null;
  }

  /** Set quantized density/signal cache epoch without wiping active cache entries. */
  setDensityEpoch(epoch) {
    this.densEpoch = epoch | 0;
  }

  /** Set or clear edge bitflags directly (live destruction or signal update). Returns true if changed. */
  setEdgeFlags(edgeIdx, mask, enable = true, invalidate = true) {
    if (edgeIdx < 0 || edgeIdx >= this.edgeCount) return false;
    const prev = this.edgeFlags[edgeIdx];
    const next = enable ? ((prev | mask) >>> 0) : ((prev & ~mask) >>> 0);
    if (next !== prev) {
      this.edgeFlags[edgeIdx] = next;
      if (invalidate) {
        this.version++;
        this._cache.clear();
      }
      return true;
    }
    return false;
  }

  /** Block or unblock all edges intersecting a hazard disk `(x, z, radius)` on matching layers. */
  blockEdgesInRadius(x, z, radius, flag = EDGE_FLAG_BLOCKED_DISASTER, layerFilter = null) {
    const r = Math.max(0.5, radius);
    const r2 = r * r;
    const cx0 = Math.floor((x - r - 32) * this._invNodeCell);
    const cx1 = Math.floor((x + r + 32) * this._invNodeCell);
    const cz0 = Math.floor((z - r - 32) * this._invNodeCell);
    const cz1 = Math.floor((z + r + 32) * this._invNodeCell);
    const mask = this._nodeTableSize - 1;
    let affected = 0;

    for (let gx = cx0; gx <= cx1; gx++) {
      for (let gz = cz0; gz <= cz1; gz++) {
        let u = this._nodeHead[hash2i(gx, gz, mask)];
        while (u >= 0) {
          if (layerFilter === null || this.nodeLayer[u] === layerFilter) {
            const ux = this.nodeX[u], uz = this.nodeZ[u];
            const h0 = this.edgeHead[u], h1 = this.edgeHead[u + 1];
            for (let ei = h0; ei < h1; ei++) {
              const v = this.edgeTo[ei];
              const vx = this.nodeX[v], vz = this.nodeZ[v];
              // Point-to-segment distance squared from (x, z) to (u -> v)
              const dx = vx - ux, dz = vz - uz;
              const l2 = dx * dx + dz * dz || 1;
              const t = clamp(((x - ux) * dx + (z - uz) * dz) / l2, 0, 1);
              const px = ux + dx * t - x;
              const pz = uz + dz * t - z;
              if (px * px + pz * pz <= r2) {
                const prev = this.edgeFlags[ei];
                const next = (prev | flag) >>> 0;
                if (next !== prev) {
                  this.edgeFlags[ei] = next;
                  affected++;
                }
              }
            }
          }
          u = this._nodeNext[u];
        }
      }
    }
    if (affected > 0) {
      this.version++;
      this._cache.clear();
    }
    return affected;
  }

  /** Clear all disaster/fire blocks across the graph (called on `sim.reset()`). */
  clearDisasterBlocks() {
    const clearMask = ~(EDGE_FLAG_BLOCKED_DISASTER | EDGE_FLAG_BLOCKED_FIRE);
    for (let i = 0; i < this.edgeCount; i++) {
      this.edgeFlags[i] = (this.edgeFlags[i] & clearMask) >>> 0;
      this.edgeBlockedMask[i] = 0;
    }
    this.nodeBlockedMask.fill(0);
    this.nodeCostPenalty.fill(0);
    this.version++;
    this._cache.clear();
  }

  findNearestNode(x, z, layer = null, maxR = 120) {
    const cr = Math.max(1, Math.ceil(maxR * this._invNodeCell));
    const cx0 = Math.floor(x * this._invNodeCell);
    const cz0 = Math.floor(z * this._invNodeCell);
    const mask = this._nodeTableSize - 1;
    let best = -1, bestD2 = maxR * maxR;
    for (let dx = -cr; dx <= cr; dx++) {
      for (let dz = -cr; dz <= cr; dz++) {
        let u = this._nodeHead[hash2i(cx0 + dx, cz0 + dz, mask)];
        while (u >= 0) {
          if (layer === null || this.nodeLayer[u] === layer) {
            const rx = this.nodeX[u] - x, rz = this.nodeZ[u] - z;
            const d2 = rx * rx + rz * rz;
            if (d2 < bestD2) { bestD2 = d2; best = u; }
          }
          u = this._nodeNext[u];
        }
      }
    }
    return best;
  }

  /** Run Macro A* on 256 m clusters and stamp corridor + 1-ring halo into `_clusterAllowed`. */
  _markMacroCorridor(startC, goalC) {
    const C = this.clusterCount;
    if (startC < 0 || goalC < 0 || startC >= C || goalC >= C) return 0;
    const stamp = ++this._mStamp;
    const cStamp = ++this._cStamp;
    const mG = this._mG, mF = this._mF, mCame = this._mCame;
    const mOp = this._mOpened, mCl = this._mClosed, heap = this._mHeap;
    const cx = this.clusterCx, cz = this.clusterCz;
    const gx = cx[goalC], gz = cz[goalC];

    let hLen = 0;
    const push = (id) => {
      let i = hLen++;
      heap[i] = id;
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (mF[heap[p]] <= mF[heap[i]]) break;
        const t = heap[p]; heap[p] = heap[i]; heap[i] = t;
        i = p;
      }
    };
    const pop = () => {
      const top = heap[0];
      hLen--;
      if (hLen > 0) {
        heap[0] = heap[hLen];
        let i = 0;
        for (;;) {
          const l = (i << 1) + 1, r = l + 1;
          let s = i;
          if (l < hLen && mF[heap[l]] < mF[heap[s]]) s = l;
          if (r < hLen && mF[heap[r]] < mF[heap[s]]) s = r;
          if (s === i) break;
          const t = heap[i]; heap[i] = heap[s]; heap[s] = t;
          i = s;
        }
      }
      return top;
    };

    mG[startC] = 0;
    mF[startC] = Math.hypot(gx - cx[startC], gz - cz[startC]);
    mCame[startC] = -1;
    mOp[startC] = stamp;
    push(startC);

    let found = false;
    while (hLen > 0) {
      const cur = pop();
      if (mCl[cur] === stamp) continue;
      mCl[cur] = stamp;
      if (cur === goalC) { found = true; break; }
      const h0 = this.macroHead[cur], h1 = this.macroHead[cur + 1];
      for (let ei = h0; ei < h1; ei++) {
        const nb = this.macroTo[ei];
        if (mCl[nb] === stamp) continue;
        const tg = mG[cur] + this.macroCost[ei];
        if (mOp[nb] !== stamp || tg < mG[nb]) {
          mCame[nb] = cur;
          mG[nb] = tg;
          mF[nb] = tg + Math.hypot(gx - cx[nb], gz - cz[nb]);
          mOp[nb] = stamp;
          push(nb);
        }
      }
    }
    if (!found) return 0;

    // Stamp macro corridor + 1-ring neighbor clusters for smooth detours around blocked edges
    let c = goalC;
    let guard = 0;
    while (c >= 0 && guard++ <= C) {
      this._clusterAllowed[c] = cStamp;
      const h0 = this.macroHead[c], h1 = this.macroHead[c + 1];
      for (let ei = h0; ei < h1; ei++) this._clusterAllowed[this.macroTo[ei]] = cStamp;
      c = mCame[c];
    }
    return cStamp;
  }

  _runFineAStar(startId, goalId, avoidMask, navBlockMask, redPenalty, maxExpand, clusterStamp, jaywalkPenalty = 0) {
    const stamp = ++this._stamp;
    const gScore = this._gScore, fScore = this._fScore, cameFrom = this._cameFrom;
    const opened = this._opened, closed = this._closed, heap = this._heap;
    const nx = this.nodeX, ny = this.nodeY, nz = this.nodeZ;
    const gx = nx[goalId], gy = ny[goalId], gz = nz[goalId];
    const eHead = this.edgeHead, eTo = this.edgeTo, eCost = this.edgeCost, eFlags = this.edgeFlags;
    const eBlk = this.edgeBlockedMask, nBlk = this.nodeBlockedMask, nPen = this.nodeCostPenalty;
    const nCluster = this.nodeCluster, cAllow = this._clusterAllowed;
    const penFn = this.edgePenaltyFn;

    if (navBlockMask !== 0 && (nBlk[goalId] & navBlockMask) !== 0) return null;

    let hLen = 0;
    const push = (id) => {
      let i = hLen++;
      heap[i] = id;
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (fScore[heap[p]] <= fScore[heap[i]]) break;
        const t = heap[p]; heap[p] = heap[i]; heap[i] = t;
        i = p;
      }
    };
    const pop = () => {
      const top = heap[0];
      hLen--;
      if (hLen > 0) {
        heap[0] = heap[hLen];
        let i = 0;
        for (;;) {
          const l = (i << 1) + 1, r = l + 1;
          let s = i;
          if (l < hLen && fScore[heap[l]] < fScore[heap[s]]) s = l;
          if (r < hLen && fScore[heap[r]] < fScore[heap[s]]) s = r;
          if (s === i) break;
          const t = heap[i]; heap[i] = heap[s]; heap[s] = t;
          i = s;
        }
      }
      return top;
    };

    gScore[startId] = 0;
    fScore[startId] = Math.hypot(gx - nx[startId], gz - nz[startId], (gy - ny[startId]) * 1.4);
    cameFrom[startId] = -1;
    opened[startId] = stamp;
    push(startId);

    let expanded = 0;
    let reached = false;
    while (hLen > 0 && expanded < maxExpand) {
      const u = pop();
      if (closed[u] === stamp) continue;
      closed[u] = stamp;
      expanded++;
      if (u === goalId) { reached = true; break; }

      const h0 = eHead[u], h1 = eHead[u + 1];
      for (let ei = h0; ei < h1; ei++) {
        const fl = eFlags[ei];
        if ((fl & avoidMask) !== 0) continue;
        if (navBlockMask !== 0 && (eBlk[ei] & navBlockMask) !== 0) continue;
        const v = eTo[ei];
        if (closed[v] === stamp) continue;
        if (navBlockMask !== 0 && (nBlk[v] & navBlockMask) !== 0) continue;
        if (clusterStamp !== 0 && cAllow[nCluster[v]] !== clusterStamp) continue;
        let stepCost = eCost[ei] + nPen[v];
        if (redPenalty > 0 && (fl & EDGE_FLAG_CROSSWALK_RED) !== 0) stepCost += redPenalty;
        if (jaywalkPenalty > 0 && (fl & EDGE_FLAG_JAYWALK) !== 0) stepCost += jaywalkPenalty;
        if (penFn) {
          const ep = penFn(u, v, ei, fl);
          if (ep > 0) stepCost += ep;
        }
        const tg = gScore[u] + stepCost;
        if (opened[v] !== stamp || tg < gScore[v]) {
          cameFrom[v] = u;
          gScore[v] = tg;
          fScore[v] = tg + Math.hypot(gx - nx[v], gz - nz[v], (gy - ny[v]) * 1.4);
          opened[v] = stamp;
          push(v);
        }
      }
    }
    this.stats.lastExpanded = expanded;
    if (!reached) return null;

    const path = [];
    let c = goalId;
    while (c >= 0) {
      path.push(c);
      c = cameFrom[c];
      if (path.length > maxExpand + 2) break;
    }
    path.reverse();
    return path;
  }

  /**
   * Find optimal path `[startId, ..., goalId]` on the stitched SemanticNavGraph.
   * Returns `Int32Array` of node IDs (or empty `Int32Array(0)` if unreachable).
   */
  findPath(startId, goalId, opts = {}) {
    this.stats.queries++;
    if (startId < 0 || goalId < 0 || startId >= this.nodeCount || goalId >= this.nodeCount) {
      return new Int32Array(0);
    }
    if (startId === goalId) return new Int32Array([startId]);

    const avoidMask = opts.avoidMask ?? EDGE_BLOCK_ANY_MASK;
    const navBlockMask = opts.navBlockMask ?? 0xFFFF;
    const redPenalty = opts.respectSignals === false ? 0 : (opts.redCrosswalkPenalty ?? 18.0);
    const jaywalkPenalty = opts.avoidJaywalk ? (opts.jaywalkPenalty ?? 42.0) : 0;
    const maxExpand = opts.maxExpand ?? opts.maxExpansions ?? 4096;
    const densEpoch = (opts.densEpoch !== undefined ? opts.densEpoch : this.densEpoch) | 0;

    const cacheKey = `${startId}:${goalId}:${avoidMask}:${navBlockMask}:${redPenalty > 0 ? 1 : 0}:${jaywalkPenalty > 0 ? 1 : 0}:${densEpoch}`;
    const cached = this._cache.get(cacheKey);
    if (cached && cached.ver === this.version) {
      this.stats.cacheHits++;
      return cached.path;
    }

    const straightD = Math.hypot(this.nodeX[goalId] - this.nodeX[startId], this.nodeZ[goalId] - this.nodeZ[startId]);
    let res = null;
    if (straightD >= 360 && this.clusterCount > 4) {
      const cStamp = this._markMacroCorridor(this.nodeCluster[startId], this.nodeCluster[goalId]);
      if (cStamp !== 0) {
        this.stats.hierarchicalUsed++;
        res = this._runFineAStar(startId, goalId, avoidMask, navBlockMask, redPenalty, maxExpand, cStamp, jaywalkPenalty);
      }
    }
    if (!res) {
      if (straightD >= 360) this.stats.fallbackUsed++;
      res = this._runFineAStar(startId, goalId, avoidMask, navBlockMask, redPenalty, maxExpand, 0, jaywalkPenalty);
    }

    const out = res ? Int32Array.from(res) : new Int32Array(0);
    if (this._cache.size >= this._cacheCap) {
      const firstKey = this._cache.keys().next().value;
      this._cache.delete(firstKey);
    }
    this._cache.set(cacheKey, { ver: this.version, path: out });
    return out;
  }
}

/* ============================================================================
   4. EXACT 2.5D OBSTACLE SPATIAL INDEX (WALLS, TREES, PROPS, VEHICLES, HAZARDS)
   ============================================================================ */

/* Hoisted tangent weave candidates for zero-GC steerAroundStaticInto: [fwdW, sideW, sideSign, alignBonus] x 10
   First 6 (±26°, ±52°, ±80°) handle standard static weaves; last 4 (±108°, ±136°) enable full row-following around wide parked-car rows & stopped buses. */
const _STEER_CANDS = new Float32Array([
  0.90, 0.44,  1,  0.14,
  0.90, 0.44, -1,  0.14,
  0.62, 0.79,  1,  0.04,
  0.62, 0.79, -1,  0.04,
  0.17, 0.98,  1, -0.06,
  0.17, 0.98, -1, -0.06,
 -0.31, 0.95,  1, -0.18,
 -0.31, 0.95, -1, -0.18,
 -0.72, 0.69,  1, -0.34,
 -0.72, 0.69, -1, -0.34,
]);
const _VEH_CLR_TMP = { nx: 0, nz: 0, vehId: -1, speed: 0, x: 0, z: 0, hx: 1, hz: 0, hl: 0, hw: 0 };
const _CW_DETOUR_GAP_TMP = {
  safe: true, movingSafe: true, stoppedBlocker: false, stoppedCount: 0,
  minTtc: Infinity, crossingTime: 0, requiredGapSec: 0, blockingVehicleId: -1,
  blockerX: 0, blockerZ: 0, blockerHx: 1, blockerHz: 0, blockerHl: 0, blockerHw: 0,
};
/* Preallocated zero-GC 19x19 local grid detour A* (0.75 m cells = 14.25 m window, <= 128 pops) */
const _LD_N = 19;
const _LD_HALF = 9;
const _LD_CELL = 0.75;
const _LD_SIZE = _LD_N * _LD_N;
const _ldStamp = new Int32Array(_LD_SIZE);
const _ldG = new Float32Array(_LD_SIZE);
const _ldF = new Float32Array(_LD_SIZE);
const _ldParent = new Int16Array(_LD_SIZE);
const _ldState = new Uint8Array(_LD_SIZE); // 0=unseen, 1=open, 2=closed, 3=blocked
const _ldOpen = new Int16Array(_LD_SIZE);
let _ldCurStamp = 0;
const _LD_DX = new Int8Array([1, -1, 0, 0, 1, 1, -1, -1]);
const _LD_DZ = new Int8Array([0, 0, 1, -1, 1, -1, 1, -1]);
const _LD_COST = new Float32Array([1, 1, 1, 1, 1.4142135, 1.4142135, 1.4142135, 1.4142135]);
const _NEAR_VEH_MAX = 32;
const _NEAR_VEH_BUF = new Float32Array(_NEAR_VEH_MAX * 6);
const _NEAR_VEH_IDS = new Float32Array(_NEAR_VEH_MAX);
function _probeNearVeh(nv, qx, qz, rI) {
  let mc = Infinity;
  for (let ni = 0; ni < nv; ni++) {
    const b = ni * 6;
    const rx = qx - _NEAR_VEH_BUF[b], rz = qz - _NEAR_VEH_BUF[b + 1];
    const hx = _NEAR_VEH_BUF[b + 2], hz = _NEAR_VEH_BUF[b + 3];
    const qxL = Math.abs(rx * hx + rz * hz) - _NEAR_VEH_BUF[b + 4];
    const qzL = Math.abs(-rx * hz + rz * hx) - _NEAR_VEH_BUF[b + 5];
    const outD = (qxL > 0 || qzL > 0) ? Math.hypot(qxL > 0 ? qxL : 0, qzL > 0 ? qzL : 0) : 0;
    const inD = (qxL > 0 || qzL > 0) ? 0 : (qxL > qzL ? qxL : qzL);
    const c = (outD + inD) - rI;
    if (c < mc) mc = c;
  }
  return mc;
}
const _SDF_GRAD_TMP = { ready: false, dist: NaN, gx: 0, gz: 0 };
const _STEER_SCRATCH = { bestS: 0, bestNx: 0, bestNz: 0, bestKind: 0, px: 0, pz: 0, ux: 0, uz: 0, lookaheadM: 0, rI: 0, probeMargin: 0.14 };

function _considerSteerPoint(ox, oz, obsR, kind) {
  const st = _STEER_SCRATCH;
  const rx = ox - st.px, rz = oz - st.pz;
  const proj = rx * st.ux + rz * st.uz;
  if (proj < -obsR || proj > st.lookaheadM + obsR) return;
  const clProj = clamp(proj, 0, st.lookaheadM);
  const qx = st.px + st.ux * clProj, qz = st.pz + st.uz * clProj;
  const dx = qx - ox, dz = qz - oz;
  const minD = obsR + st.rI + st.probeMargin;
  const d2 = dx * dx + dz * dz;
  if (d2 < minD * minD && proj < st.bestS) {
    st.bestS = proj;
    const d = Math.sqrt(d2);
    st.bestNx = d > 1e-4 ? (dx / d) : -st.uz;
    st.bestNz = d > 1e-4 ? (dz / d) : st.ux;
    st.bestKind = kind;
  }
}

export class ObstacleWorldIndex {
  constructor(cellSize = 16) {
    this.navSdf = null;
    this.cellSize = cellSize;
    this.invCell = 1 / cellSize;
    this.tableSize = 65536;
    this.tableMask = this.tableSize - 1;

    // 1) Static wall segments (building footprints + permanent base walls)
    this.wallCount = 0;
    this._baseWallCount = 0;
    this._basePolyCount = 0;
    this.wallCap = 2048;
    this.wallAx = new Float32Array(this.wallCap);
    this.wallAz = new Float32Array(this.wallCap);
    this.wallBx = new Float32Array(this.wallCap);
    this.wallBz = new Float32Array(this.wallCap);
    this.wallNx = new Float32Array(this.wallCap);
    this.wallNz = new Float32Array(this.wallCap);
    this.wallYMin = new Float32Array(this.wallCap);
    this.wallYMax = new Float32Array(this.wallCap);
    this._wallGrid = new Map();

    // Building footprint polygons for strict interior-containment rejection
    this.polys = [];
    this._polyGrid = new Map();

    // 2) Static circles (tree trunks, shrubs, street furniture, PKL, bollards)
    this.circleCount = 0;
    this.circleCap = 1024;
    this._maxCircleR = 0.5;
    this._staticRev = 0;
    this.circX = new Float32Array(this.circleCap);
    this.circZ = new Float32Array(this.circleCap);
    this.circR = new Float32Array(this.circleCap);
    this.circYMin = new Float32Array(this.circleCap);
    this.circYMax = new Float32Array(this.circleCap);
    this.circKind = new Uint8Array(this.circleCap);
    this.circTag = new Int32Array(this.circleCap);
    this._circHead = new Int32Array(this.tableSize).fill(-1);
    this._circNext = new Int32Array(this.circleCap);
    this._circTombstones = 0;

    // 2b) Static oriented capsules (planters, hedges, fences, gates, benches, parked cars/motos)
    this.capCount = 0;
    this.capCap = 512;
    this.capAx = new Float32Array(this.capCap);
    this.capAz = new Float32Array(this.capCap);
    this.capBx = new Float32Array(this.capCap);
    this.capBz = new Float32Array(this.capCap);
    this.capR = new Float32Array(this.capCap);
    this.capYMin = new Float32Array(this.capCap);
    this.capYMax = new Float32Array(this.capCap);
    this.capKind = new Uint8Array(this.capCap);
    this.capTag = new Int32Array(this.capCap);
    this._capGrid = new Map();
    this._capTombstones = 0;
    this._activeTags = new Set();

    // 3) Live vehicles (flat buffer stride 10 + 12 m spatial hash for 4x lower cell density in parking lots)
    this.vehCount = 0;
    this.vehData = new Float32Array(0);
    this._vehInvCell = 1 / 12;
    this._vehTableSize = 4096;
    this._vehHead = new Int32Array(this._vehTableSize).fill(-1);
    this._vehNext = new Int32Array(0);

    // 4) Dynamic disaster hazards (circular: craters/fires/wrecks; capsule: rifts/fallen trees)
    this.hazCircCount = 0;
    this.hazCircCap = 128;
    this.hazCX = new Float32Array(this.hazCircCap);
    this.hazCY = new Float32Array(this.hazCircCap);
    this.hazCZ = new Float32Array(this.hazCircCap);
    this.hazCR = new Float32Array(this.hazCircCap);
    this.hazCKind = new Uint8Array(this.hazCircCap);

    this.hazSegCount = 0;
    this.hazSegCap = 128;
    this.hazSAx = new Float32Array(this.hazSegCap);
    this.hazSAz = new Float32Array(this.hazSegCap);
    this.hazSBx = new Float32Array(this.hazSegCap);
    this.hazSBz = new Float32Array(this.hazSegCap);
    this.hazSR = new Float32Array(this.hazSegCap);
    this.hazSY = new Float32Array(this.hazSegCap);
    this.hazSKind = new Uint8Array(this.hazSegCap);

    // 2c) Ground-level open water, linear canals/rivers & fountain basins (y < 1.35 m; bridges/JPOs pass above!)
    this._waterSegs = [];    // [ax, az, bx, bz, halfW]
    this._waterSegGrid = new Map();
    this._waterPolys = [];   // { x0, z0, x1, z1, pts, count, holes }
    this._waterPolyGrid = new Map();
    this._waterCircles = []; // [cx, cz, r] (e.g. Bundaran HI pool)
    this._waterInvCell = 1 / 64;
    this._bridgeDeckAt = null;

    // Optional future-disaster field sampler: sampleHazardField(x, y, z, out)
    this.sampleHazardField = null;
  }

  lockBaseWalls() {
    this._baseWallCount = this.wallCount;
    this._basePolyCount = this.polys.length;
  }

  resetDynamicBuildings() {
    const bw = this._baseWallCount | 0;
    const bp = this._basePolyCount | 0;
    this.wallCount = bw;
    this.polys.length = bp;
    this._wallGrid.clear();
    for (let id = 0; id < bw; id++) {
      const ax = this.wallAx[id], az = this.wallAz[id], bx = this.wallBx[id], bz = this.wallBz[id];
      const x0 = Math.floor((Math.min(ax, bx) - 2) * this.invCell);
      const x1 = Math.floor((Math.max(ax, bx) + 2) * this.invCell);
      const z0 = Math.floor((Math.min(az, bz) - 2) * this.invCell);
      const z1 = Math.floor((Math.max(az, bz) + 2) * this.invCell);
      for (let cx = x0; cx <= x1; cx++) {
        for (let cz = z0; cz <= z1; cz++) {
          const k = this._gridKey(cx, cz);
          let arr = this._wallGrid.get(k);
          if (!arr) { arr = []; this._wallGrid.set(k, arr); }
          arr.push(id);
        }
      }
    }
    this._polyGrid.clear();
    for (let pi = 0; pi < bp; pi++) {
      const poly = this.polys[pi];
      const cx0 = Math.floor((poly.x0 - 1) * this.invCell), cx1 = Math.floor((poly.x1 + 1) * this.invCell);
      const cz0 = Math.floor((poly.z0 - 1) * this.invCell), cz1 = Math.floor((poly.z1 + 1) * this.invCell);
      for (let cx = cx0; cx <= cx1; cx++) {
        for (let cz = cz0; cz <= cz1; cz++) {
          const k = this._gridKey(cx, cz);
          let arr = this._polyGrid.get(k);
          if (!arr) { arr = []; this._polyGrid.set(k, arr); }
          arr.push(poly);
        }
      }
    }
  }

  _pointInFlatPoly(x, z, pts, count) {
    let inside = false;
    for (let i = 0, j = count - 1; i < count; j = i++) {
      const xi = pts[i * 2], zi = pts[i * 2 + 1];
      const xj = pts[j * 2], zj = pts[j * 2 + 1];
      if (((zi > z) !== (zj > z)) && (x < (xj - xi) * (z - zi) / ((zj - zi) || 1e-9) + xi)) {
        inside = !inside;
      }
    }
    return inside;
  }

  /**
   * Ingest linear rivers/canals (`REC.w`), water polygons (`WATERP`), fountain basins (`ctx.fountainBasins`),
   * and circular monumental pools (Bundaran HI `{ c, R }`) as permanent ground-level (`y < 1.35 m`) barriers.
   * Bridges, JPOs, halte decks, and viaducts at `y >= 1.35 m` cross freely!
   */
  ingestWaterAndBasins({ rivers = null, waterPolys = null, fountainBasins = null, hiPool = null, pts2 = null, bridgeDeckAt = null } = {}) {
    if (typeof bridgeDeckAt === 'function') this._bridgeDeckAt = bridgeDeckAt;
    const bridgeFn = this._bridgeDeckAt;
    const CULVERT_IDS = new Set(['w330572240', 'w1243620241']);
    let added = 0;
    const invW = this._waterInvCell;
    const addWaterSeg = (ax, az, bx, bz, hw) => {
      if (!Number.isFinite(ax) || !Number.isFinite(az) || !Number.isFinite(bx) || !Number.isFinite(bz)) return;
      const segLen = Math.hypot(bx - ax, bz - az);
      if (segLen < 0.4) return;
      const halfW = Math.max(0.8, hw);
      const rec = [ax, az, bx, bz, halfW];
      this._waterSegs.push(rec);
      const pad = halfW + 2.0;
      const gx0 = Math.floor((Math.min(ax, bx) - pad) * invW);
      const gx1 = Math.floor((Math.max(ax, bx) + pad) * invW);
      const gz0 = Math.floor((Math.min(az, bz) - pad) * invW);
      const gz1 = Math.floor((Math.max(az, bz) + pad) * invW);
      for (let gx = gx0; gx <= gx1; gx++) {
        for (let gz = gz0; gz <= gz1; gz++) {
          const k = this._gridKey(gx, gz);
          let arr = this._waterSegGrid.get(k);
          if (!arr) { arr = []; this._waterSegGrid.set(k, arr); }
          arr.push(rec);
        }
      }
      /* Emit canal-bank boundary capsules along left/right banks (subdivided every 4.5 m & suppressed under bridge decks just like roads.js turap!) */
      const tx = (bx - ax) / segLen, tz = (bz - az) / segLen;
      const nx = -tz, nz = tx;
      const bankOff = Math.max(0.6, halfW - 0.15);
      const stepN = Math.max(1, Math.ceil(segLen / 4.5));
      for (let s = 0; s < stepN; s++) {
        const u0 = s / stepN, u1 = (s + 1) / stepN;
        const sx0 = ax + (bx - ax) * u0, sz0 = az + (bz - az) * u0;
        const sx1 = ax + (bx - ax) * u1, sz1 = az + (bz - az) * u1;
        const lx0 = sx0 + nx * bankOff, lz0 = sz0 + nz * bankOff;
        const lx1 = sx1 + nx * bankOff, lz1 = sz1 + nz * bankOff;
        const lmx = (lx0 + lx1) * 0.5, lmz = (lz0 + lz1) * 0.5;
        if (!bridgeFn || (!bridgeFn(lmx, lmz) && !bridgeFn(lx0, lz0) && !bridgeFn(lx1, lz1))) {
          this.addStaticCapsule(lx0, lz0, lx1, lz1, 0.35, OBS_WATER, -0.6, 1.30, 0);
        }
        const rx0 = sx0 - nx * bankOff, rz0 = sz0 - nz * bankOff;
        const rx1 = sx1 - nx * bankOff, rz1 = sz1 - nz * bankOff;
        const rmx = (rx0 + rx1) * 0.5, rmz = (rz0 + rz1) * 0.5;
        if (!bridgeFn || (!bridgeFn(rmx, rmz) && !bridgeFn(rx0, rz0) && !bridgeFn(rx1, rz1))) {
          this.addStaticCapsule(rx0, rz0, rx1, rz1, 0.35, OBS_WATER, -0.6, 1.30, 0);
        }
      }
      added++;
    };
    const addWaterRingList = (rings, isFountain = false) => {
      if (!rings || !rings.length) return;
      const outer = Array.isArray(rings[0]?.[0]) ? rings[0] : rings;
      if (!outer || outer.length < 3) return;
      let n = outer.length;
      if (n > 3 && Math.hypot(outer[n - 1][0] - outer[0][0], outer[n - 1][1] - outer[0][1]) < 1e-4) n--;
      if (n < 3) return;
      const pts = new Float32Array(n * 2);
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, area2 = 0;
      for (let i = 0; i < n; i++) {
        const px = outer[i][0], pz = outer[i][1];
        const nx = outer[(i + 1) % n][0], nz = outer[(i + 1) % n][1];
        pts[i * 2] = px; pts[i * 2 + 1] = pz;
        if (px < x0) x0 = px; if (px > x1) x1 = px;
        if (pz < z0) z0 = pz; if (pz > z1) z1 = pz;
        area2 += px * nz - nx * pz;
      }
      const polyArea = Math.abs(area2) * 0.5;
      /* Small closed pools/fountains/park ponds (< 15,000 m², e.g. w48128485 Tosari/HI pool) are NEVER spanned by road bridges! */
      const isBasin = isFountain || polyArea < 15000;
      const holes = [];
      if (Array.isArray(rings[0]?.[0]) && rings.length > 1) {
        for (let hi = 1; hi < rings.length; hi++) {
          const hr = rings[hi];
          if (!hr || hr.length < 3) continue;
          const hn = hr.length;
          const hpts = new Float32Array(hn * 2);
          for (let j = 0; j < hn; j++) { hpts[j * 2] = hr[j][0]; hpts[j * 2 + 1] = hr[j][1]; }
          holes.push({ pts: hpts, count: hn });
        }
      }
      const pRec = { x0, z0, x1, z1, pts, count: n, holes, isFountain: isBasin };
      this._waterPolys.push(pRec);
      const gx0 = Math.floor((x0 - 2) * invW), gx1 = Math.floor((x1 + 2) * invW);
      const gz0 = Math.floor((z0 - 2) * invW), gz1 = Math.floor((z1 + 2) * invW);
      for (let gx = gx0; gx <= gx1; gx++) {
        for (let gz = gz0; gz <= gz1; gz++) {
          const k = this._gridKey(gx, gz);
          let arr = this._waterPolyGrid.get(k);
          if (!arr) { arr = []; this._waterPolyGrid.set(k, arr); }
          arr.push(pRec);
        }
      }
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        const ax = pts[i * 2], az = pts[i * 2 + 1], bx = pts[j * 2], bz = pts[j * 2 + 1];
        const el = Math.hypot(bx - ax, bz - az);
        if (el < 0.25) continue;
        const subN = Math.max(1, Math.ceil(el / 4.5));
        for (let s = 0; s < subN; s++) {
          const u0 = s / subN, u1 = (s + 1) / subN;
          const ex0 = ax + (bx - ax) * u0, ez0 = az + (bz - az) * u0;
          const ex1 = ax + (bx - ax) * u1, ez1 = az + (bz - az) * u1;
          if (!isBasin && bridgeFn && (bridgeFn((ex0 + ex1) * 0.5, (ez0 + ez1) * 0.5) || bridgeFn(ex0, ez0) || bridgeFn(ex1, ez1))) continue;
          this.addStaticCapsule(ex0, ez0, ex1, ez1, 0.35, OBS_WATER, -0.6, 1.30, 0);
        }
      }
      added++;
    };

    if (rivers && rivers.length) {
      for (let i = 0; i < rivers.length; i++) {
        const rw = rivers[i];
        if (!rw || CULVERT_IDS.has(rw.id) || rw.tu || (rw.l !== undefined && rw.l < 0) || (rw.w !== undefined && rw.w < 4.0)) continue;
        const pts = rw.pts || (rw.p && pts2 ? pts2(rw.p) : (Array.isArray(rw.p?.[0]) ? rw.p : null));
        if (!pts || pts.length < 2) continue;
        const hw = Math.max(1.2, (rw.w || (rw.t === 'river' ? 12 : rw.t === 'canal' ? 8 : 4.5)) * 0.5);
        for (let k = 0; k < pts.length - 1; k++) {
          addWaterSeg(pts[k][0], pts[k][1], pts[k + 1][0], pts[k + 1][1], hw);
        }
      }
    }
    if (waterPolys && waterPolys.length) {
      for (let i = 0; i < waterPolys.length; i++) addWaterRingList(waterPolys[i], false);
    }
    const addWaterCircle = (cx, cz, rad) => {
      this._waterCircles.push([cx, cz, rad]);
      if (rad <= 6.0) {
        this.addStaticCircle(cx, cz, rad + 0.30, OBS_WATER, -0.6, 1.30, 0);
      } else {
        /* Large pools (e.g. Bundaran HI Rinn ~40m): emit perimeter capsules so every 16m spatial cell sees the coping! */
        const nSeg = Math.max(16, Math.min(48, Math.ceil((2 * Math.PI * rad) / 7.5)));
        for (let s = 0; s < nSeg; s++) {
          const a0 = (s / nSeg) * Math.PI * 2, a1 = ((s + 1) / nSeg) * Math.PI * 2;
          this.addStaticCapsule(
            cx + Math.cos(a0) * rad, cz + Math.sin(a0) * rad,
            cx + Math.cos(a1) * rad, cz + Math.sin(a1) * rad,
            0.35, OBS_WATER, -0.6, 1.30, 0,
          );
        }
      }
      added++;
    };
    if (fountainBasins && fountainBasins.length) {
      for (let i = 0; i < fountainBasins.length; i++) {
        const fb = fountainBasins[i];
        if (!fb) continue;
        const fbx = Array.isArray(fb.c) ? fb.c[0] : fb.x;
        const fbz = Array.isArray(fb.c) ? fb.c[1] : fb.z;
        const fbr = fb.r ?? fb.R ?? 0;
        if (fb.rings) addWaterRingList(fb.rings, true);
        else if (Number.isFinite(fbx) && Number.isFinite(fbz) && fbr > 0.5) {
          addWaterCircle(fbx, fbz, fbr);
        }
      }
    }
    if (hiPool) {
      const hix = Array.isArray(hiPool.c) ? hiPool.c[0] : hiPool.x;
      const hiz = Array.isArray(hiPool.c) ? hiPool.c[1] : hiPool.z;
      /* Use exact inner water pool radius `Rinn` (not outer dry batik granite promenade `R: Rout`!) */
      const rHi = hiPool.Rinn ?? hiPool.R ?? hiPool.r ?? 0;
      if (Number.isFinite(hix) && Number.isFinite(hiz) && rHi > 1) {
        addWaterCircle(hix, hiz, rHi);
      }
    }
    return added;
  }

  /** Fast O(1) ground water / river / canal / fountain check (`false` on bridges/JPOs with `y >= 1.35 m` or bridge decks!). */
  isInWater(x, y, z, pad = 0.25) {
    if (y >= 1.35) return false;
    for (let i = 0; i < this._waterCircles.length; i++) {
      const c = this._waterCircles[i];
      const lim = c[2] + pad;
      const dx = x - c[0], dz = z - c[1];
      if (dx * dx + dz * dz < lim * lim) return true;
    }
    if (this._bridgeDeckAt && this._bridgeDeckAt(x, z)) return false;
    const gx = Math.floor(x * this._waterInvCell), gz = Math.floor(z * this._waterInvCell);
    for (let ox = -1; ox <= 1; ox++) {
      for (let oz = -1; oz <= 1; oz++) {
        const k = this._gridKey(gx + ox, gz + oz);
        const segs = this._waterSegGrid.get(k);
        if (segs) {
          for (let i = 0; i < segs.length; i++) {
            const s = segs[i];
            const dx = s[2] - s[0], dz = s[3] - s[1], l2 = dx * dx + dz * dz || 1;
            const u = clamp(((x - s[0]) * dx + (z - s[1]) * dz) / l2, 0, 1);
            const rx = s[0] + dx * u - x, rz = s[1] + dz * u - z;
            const lim = s[4] + pad;
            if (rx * rx + rz * rz < lim * lim) return true;
          }
        }
        const polys = this._waterPolyGrid.get(k);
        if (polys) {
          for (let i = 0; i < polys.length; i++) {
            const p = polys[i];
            if (x < p.x0 - pad || x > p.x1 + pad || z < p.z0 - pad || z > p.z1 + pad) continue;
            if (this._pointInFlatPoly(x, z, p.pts, p.count)) {
              let inHole = false;
              for (let hi = 0; hi < p.holes.length; hi++) {
                if (this._pointInFlatPoly(x, z, p.holes[hi].pts, p.holes[hi].count)) { inHole = true; break; }
              }
              if (!inHole) return true;
            }
          }
        }
      }
    }
    return false;
  }

  _gridKey(cx, cz) {
    return ((cx + 4096) << 13) | (cz + 4096);
  }

  _growWalls(minCap) {
    const cap = Math.max(this.wallCap * 2, minCap);
    const grow = (arr) => { const n = new Float32Array(cap); n.set(arr); return n; };
    this.wallAx = grow(this.wallAx); this.wallAz = grow(this.wallAz);
    this.wallBx = grow(this.wallBx); this.wallBz = grow(this.wallBz);
    this.wallNx = grow(this.wallNx); this.wallNz = grow(this.wallNz);
    this.wallYMin = grow(this.wallYMin); this.wallYMax = grow(this.wallYMax);
    this.wallCap = cap;
  }

  _growCircles(minCap) {
    const cap = Math.max(this.circleCap * 2, minCap);
    const growF = (arr) => { const n = new Float32Array(cap); n.set(arr); return n; };
    this.circX = growF(this.circX); this.circZ = growF(this.circZ);
    this.circR = growF(this.circR);
    this.circYMin = growF(this.circYMin); this.circYMax = growF(this.circYMax);
    const nk = new Uint8Array(cap); nk.set(this.circKind); this.circKind = nk;
    const nt = new Int32Array(cap); nt.set(this.circTag); this.circTag = nt;
    const nn = new Int32Array(cap); nn.set(this._circNext); this._circNext = nn;
    this.circleCap = cap;
  }

  _growCapsules(minCap) {
    const cap = Math.max(this.capCap * 2, minCap);
    const growF = (arr) => { const n = new Float32Array(cap); n.set(arr); return n; };
    this.capAx = growF(this.capAx); this.capAz = growF(this.capAz);
    this.capBx = growF(this.capBx); this.capBz = growF(this.capBz);
    this.capR = growF(this.capR);
    this.capYMin = growF(this.capYMin); this.capYMax = growF(this.capYMax);
    const nk = new Uint8Array(cap); nk.set(this.capKind); this.capKind = nk;
    const nt = new Int32Array(cap); nt.set(this.capTag); this.capTag = nt;
    this.capCap = cap;
  }

  _insertCapsuleIntoGrid(id) {
    const ax = this.capAx[id], az = this.capAz[id], bx = this.capBx[id], bz = this.capBz[id];
    const pad = this.capR[id] + 1.2;
    const x0 = Math.floor((Math.min(ax, bx) - pad) * this.invCell);
    const x1 = Math.floor((Math.max(ax, bx) + pad) * this.invCell);
    const z0 = Math.floor((Math.min(az, bz) - pad) * this.invCell);
    const z1 = Math.floor((Math.max(az, bz) + pad) * this.invCell);
    for (let cx = x0; cx <= x1; cx++) {
      for (let cz = z0; cz <= z1; cz++) {
        const k = this._gridKey(cx, cz);
        let arr = this._capGrid.get(k);
        if (!arr) { arr = []; this._capGrid.set(k, arr); }
        arr.push(id);
      }
    }
  }

  _compactCircles() {
    let w = 0;
    this._circHead.fill(-1);
    for (let i = 0; i < this.circleCount; i++) {
      if (this.circR[i] <= 0) continue;
      if (w !== i) {
        this.circX[w] = this.circX[i]; this.circZ[w] = this.circZ[i];
        this.circR[w] = this.circR[i];
        this.circYMin[w] = this.circYMin[i]; this.circYMax[w] = this.circYMax[i];
        this.circKind[w] = this.circKind[i]; this.circTag[w] = this.circTag[i];
      }
      const h = hash2i(Math.floor(this.circX[w] * this.invCell), Math.floor(this.circZ[w] * this.invCell), this.tableMask);
      this._circNext[w] = this._circHead[h];
      this._circHead[h] = w;
      w++;
    }
    this.circleCount = w;
    this._circTombstones = 0;
  }

  _compactCapsules() {
    let w = 0;
    this._capGrid.clear();
    for (let i = 0; i < this.capCount; i++) {
      if (this.capR[i] <= 0) continue;
      if (w !== i) {
        this.capAx[w] = this.capAx[i]; this.capAz[w] = this.capAz[i];
        this.capBx[w] = this.capBx[i]; this.capBz[w] = this.capBz[i];
        this.capR[w] = this.capR[i];
        this.capYMin[w] = this.capYMin[i]; this.capYMax[w] = this.capYMax[i];
        this.capKind[w] = this.capKind[i]; this.capTag[w] = this.capTag[i];
      }
      this._insertCapsuleIntoGrid(w);
      w++;
    }
    this.capCount = w;
    this._capTombstones = 0;
  }

  addWallSegment(ax, az, bx, bz, nx, nz, yMin = -1.0, yMax = 25.0) {
    const dx = bx - ax, dz = bz - az;
    const len = Math.hypot(dx, dz);
    if (len < 0.05) return -1;
    const id = this.wallCount++;
    if (id >= this.wallCap) this._growWalls(id + 256);
    const nLen = Math.hypot(nx, nz) || 1;
    this.wallAx[id] = ax; this.wallAz[id] = az;
    this.wallBx[id] = bx; this.wallBz[id] = bz;
    this.wallNx[id] = nx / nLen; this.wallNz[id] = nz / nLen;
    this.wallYMin[id] = yMin; this.wallYMax[id] = yMax;

    const x0 = Math.floor((Math.min(ax, bx) - 2) * this.invCell);
    const x1 = Math.floor((Math.max(ax, bx) + 2) * this.invCell);
    const z0 = Math.floor((Math.min(az, bz) - 2) * this.invCell);
    const z1 = Math.floor((Math.max(az, bz) + 2) * this.invCell);
    for (let cx = x0; cx <= x1; cx++) {
      for (let cz = z0; cz <= z1; cz++) {
        const k = this._gridKey(cx, cz);
        let arr = this._wallGrid.get(k);
        if (!arr) { arr = []; this._wallGrid.set(k, arr); }
        arr.push(id);
      }
    }
    return id;
  }

  /** Add a closed 2D building footprint ring `[[x, z], ...]` with exact outward wall normals. */
  addBuildingPolygon(ring, yMin = -1.0, yMax = 28.0) {
    if (!ring || ring.length < 3) return -1;
    // Strip duplicate closing vertex if present
    let n = ring.length;
    if (n > 3 && Math.hypot(ring[n - 1][0] - ring[0][0], ring[n - 1][1] - ring[0][1]) < 1e-4) n--;
    if (n < 3) return -1;

    // Signed area determines winding so outward normals always point OUTSIDE the building
    let area2 = 0;
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    const flat = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      const a = ring[i], b = ring[(i + 1) % n];
      const ax = a[0], az = a[1];
      flat[i * 2] = ax; flat[i * 2 + 1] = az;
      area2 += ax * b[1] - b[0] * az;
      if (ax < x0) x0 = ax; if (ax > x1) x1 = ax;
      if (az < z0) z0 = az; if (az > z1) z1 = az;
    }
    if (Math.abs(area2) < 0.5) return -1;
    const sign = area2 > 0 ? 1 : -1;

    const polyIdx = this.polys.length;
    const wallStart = this.wallCount;
    for (let i = 0; i < n; i++) {
      const a = ring[i], b = ring[(i + 1) % n];
      const dx = b[0] - a[0], dz = b[1] - a[1];
      // For area2 > 0 (CCW in XZ), outward right-hand normal is (+dz, -dx)
      const nx = sign * dz;
      const nz = -sign * dx;
      this.addWallSegment(a[0], a[1], b[0], b[1], nx, nz, yMin, yMax);
    }
    const wallEnd = this.wallCount;
    const poly = { id: polyIdx, x0, z0, x1, z1, yMin, yMax, pts: flat, count: n, wallStart, wallEnd };
    this.polys.push(poly);

    const cx0 = Math.floor((x0 - 1) * this.invCell), cx1 = Math.floor((x1 + 1) * this.invCell);
    const cz0 = Math.floor((z0 - 1) * this.invCell), cz1 = Math.floor((z1 + 1) * this.invCell);
    for (let cx = cx0; cx <= cx1; cx++) {
      for (let cz = cz0; cz <= cz1; cz++) {
        const k = this._gridKey(cx, cz);
        let arr = this._polyGrid.get(k);
        if (!arr) { arr = []; this._polyGrid.set(k, arr); }
        arr.push(poly);
      }
    }
    return polyIdx;
  }

  ingestBuildings(buildings = []) {
    let added = 0;
    for (let i = 0; i < buildings.length; i++) {
      const b = buildings[i];
      if (!b) continue;
      const ring = Array.isArray(b) ? b : (b.ring || b.r?.r?.[0] || b.pts);
      if (!ring || ring.length < 3) continue;
      const yMin = Number.isFinite(b.y0) ? b.y0 : -1.0;
      const yMax = Number.isFinite(b.h) ? b.h : (Number.isFinite(b.top) ? b.top : 24.0);
      if (this.addBuildingPolygon(ring, yMin, yMax) >= 0) added++;
    }
    return added;
  }

  /** Ingest flat `[xMin, xMax, zMin, zMax]` building AABBs (directly compatible with `ctx.obstacleIndex.queryBuildings()`). */
  ingestObstacleAabbs(aabbBuf, count = -1, yMin = -1.0, yMax = 24.0) {
    if (!aabbBuf) return 0;
    const n = count >= 0 ? count : ((aabbBuf.length / 4) | 0);
    let added = 0;
    for (let i = 0; i < n; i++) {
      const o = i * 4;
      const x0 = aabbBuf[o], x1 = aabbBuf[o + 1], z0 = aabbBuf[o + 2], z1 = aabbBuf[o + 3];
      if (x1 - x0 < 0.2 || z1 - z0 < 0.2) continue;
      if (this.addBuildingPolygon([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], yMin, yMax) >= 0) added++;
    }
    return added;
  }

  /** Ingest flat `[x0,z0,x1,z1,...]` polygon rings with `offsets` (`Int32Array(polyCount + 1)`). */
  ingestBuildingPolygonFlat(verts, offsets, polyCount, yMin = -1.0, yMax = 28.0) {
    if (!verts || !offsets || !(polyCount > 0)) return 0;
    let added = 0;
    for (let p = 0; p < polyCount; p++) {
      const s0 = offsets[p], s1 = offsets[p + 1];
      const n = s1 - s0;
      if (n < 3) continue;
      let area2 = 0;
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      const flat = new Float32Array(n * 2);
      for (let i = 0; i < n; i++) {
        const ax = verts[(s0 + i) * 2], az = verts[(s0 + i) * 2 + 1];
        const j = (i + 1) % n;
        const bx = verts[(s0 + j) * 2], bz = verts[(s0 + j) * 2 + 1];
        flat[i * 2] = ax; flat[i * 2 + 1] = az;
        area2 += ax * bz - bx * az;
        if (ax < x0) x0 = ax; if (ax > x1) x1 = ax;
        if (az < z0) z0 = az; if (az > z1) z1 = az;
      }
      if (Math.abs(area2) < 0.5) continue;
      const sign = area2 > 0 ? 1 : -1;
      const polyIdx = this.polys.length;
      const wallStart = this.wallCount;
      for (let i = 0; i < n; i++) {
        const ax = flat[i * 2], az = flat[i * 2 + 1];
        const j = (i + 1) % n;
        const bx = flat[j * 2], bz = flat[j * 2 + 1];
        const dx = bx - ax, dz = bz - az;
        this.addWallSegment(ax, az, bx, bz, sign * dz, -sign * dx, yMin, yMax);
      }
      const wallEnd = this.wallCount;
      const poly = { id: polyIdx, x0, z0, x1, z1, yMin, yMax, pts: flat, count: n, wallStart, wallEnd };
      this.polys.push(poly);
      const cx0 = Math.floor((x0 - 1) * this.invCell), cx1 = Math.floor((x1 + 1) * this.invCell);
      const cz0 = Math.floor((z0 - 1) * this.invCell), cz1 = Math.floor((z1 + 1) * this.invCell);
      for (let cx = cx0; cx <= cx1; cx++) {
        for (let cz = cz0; cz <= cz1; cz++) {
          const k = this._gridKey(cx, cz);
          let arr = this._polyGrid.get(k);
          if (!arr) { arr = []; this._polyGrid.set(k, arr); }
          arr.push(poly);
        }
      }
      added++;
    }
    return added;
  }

  addStaticCircle(x, z, r, kind = OBS_PROP, yMin = -0.5, yMax = 4.0, tag = 0) {
    if (!Number.isFinite(x) || !Number.isFinite(z) || !(r > 0.02)) return -1;
    const id = this.circleCount++;
    if (id >= this.circleCap) this._growCircles(id + 256);
    this.circX[id] = x; this.circZ[id] = z; this.circR[id] = r;
    if (r > this._maxCircleR) this._maxCircleR = r;
    this._staticRev++;
    this.circYMin[id] = yMin; this.circYMax[id] = yMax; this.circKind[id] = kind;
    this.circTag[id] = tag | 0;
    const h = hash2i(Math.floor(x * this.invCell), Math.floor(z * this.invCell), this.tableMask);
    this._circNext[id] = this._circHead[h];
    this._circHead[h] = id;
    return id;
  }

  addStaticCapsule(ax, az, bx, bz, r, kind = OBS_PROP, yMin = -0.5, yMax = 3.0, tag = 0) {
    if (!Number.isFinite(ax) || !Number.isFinite(az) || !Number.isFinite(bx) || !Number.isFinite(bz) || !(r > 0.02)) return -1;
    const id = this.capCount++;
    if (id >= this.capCap) this._growCapsules(id + 256);
    this.capAx[id] = ax; this.capAz[id] = az;
    this.capBx[id] = bx; this.capBz[id] = bz;
    this.capR[id] = r;
    if (r > this._maxCircleR) this._maxCircleR = r;
    this._staticRev++;
    this.capYMin[id] = yMin; this.capYMax[id] = yMax;
    this.capKind[id] = kind;
    this.capTag[id] = tag | 0;
    this._insertCapsuleIntoGrid(id);
    return id;
  }

  /**
   * Batch-ingest packed flat TypedArray obstacles (`circles` stride 6: [x,z,r,yMin,yMax,kind],
   * `capsules` stride 8: [ax,az,bx,bz,r,yMin,yMax,kind]) tagged by `tag` (`0` = permanent, `>0` = streamed cell).
   */
  ingestPackedObstacles({ circles = null, circleCount = -1, capsules = null, capsuleCount = -1, tag = 0 } = {}) {
    const t = tag | 0;
    if (t > 0) {
      if (this._activeTags.has(t)) this.evictObstaclesByTag(t);
      this._activeTags.add(t);
    }
    let added = 0;
    if (circles) {
      const nc = circleCount >= 0 ? circleCount : ((circles.length / 6) | 0);
      for (let i = 0; i < nc; i++) {
        const o = i * 6;
        if (this.addStaticCircle(circles[o], circles[o + 1], circles[o + 2], circles[o + 5] || OBS_PROP, circles[o + 3], circles[o + 4], t) >= 0) added++;
      }
    }
    if (capsules) {
      const nk = capsuleCount >= 0 ? capsuleCount : ((capsules.length / 8) | 0);
      for (let i = 0; i < nk; i++) {
        const o = i * 8;
        if (this.addStaticCapsule(capsules[o], capsules[o + 1], capsules[o + 2], capsules[o + 3], capsules[o + 4], capsules[o + 7] || OBS_PROP, capsules[o + 5], capsules[o + 6], t) >= 0) added++;
      }
    }
    return added;
  }

  /**
   * Exact O(1) continuous circle + capsule collision check against ALL static obstacles
   * (poles, signs, nameplates, lamps, APILL posts, tree trunks, cabinets, trafos, fences, walls).
   * Zero allocations; writes outward normal `(nx, nz)` and penetration depth `pen` into `out`.
   */
  queryStaticObstacle(x, z, y = 0.24, pedR = 0.24, out = {}) {
    out.hit = false; out.nx = 0; out.nz = 0; out.pen = 0; out.kind = 0; out.r = 0;
    const gx = Math.floor(x * this.invCell);
    const gz = Math.floor(z * this.invCell);
    const cX = this.circX, cZ = this.circZ, cR = this.circR;
    const cY0 = this.circYMin, cY1 = this.circYMax, cK = this.circKind;
    const cHead = this._circHead, cNext = this._circNext, mask = this.tableMask;
    let bestPen = 0;

    for (let ox = -1; ox <= 1; ox++) {
      for (let oz = -1; oz <= 1; oz++) {
        let id = cHead[hash2i(gx + ox, gz + oz, mask)];
        while (id !== -1) {
          const r = cR[id];
          if (r > 0 && y >= cY0[id] && y <= cY1[id]) {
            const dx = x - cX[id], dz = z - cZ[id];
            const minD = r + pedR;
            const d2 = dx * dx + dz * dz;
            if (d2 < minD * minD) {
              const d = Math.sqrt(d2);
              const pen = minD - d;
              if (pen > bestPen) {
                bestPen = pen;
                out.hit = true;
                out.nx = d > 1e-4 ? dx / d : 1;
                out.nz = d > 1e-4 ? dz / d : 0;
                out.pen = pen;
                out.kind = cK[id];
                out.r = r;
              }
            }
          }
          id = cNext[id];
        }
        const caps = this._capGrid.get(this._gridKey(gx + ox, gz + oz));
        if (caps) {
          for (let i = 0; i < caps.length; i++) {
            const cid = caps[i];
            const r = this.capR[cid];
            if (!(r > 0) || y < this.capYMin[cid] || y > this.capYMax[cid]) continue;
            const ax = this.capAx[cid], az = this.capAz[cid];
            const ex = this.capBx[cid] - ax, ez = this.capBz[cid] - az;
            const l2 = ex * ex + ez * ez;
            let u = l2 > 1e-8 ? ((x - ax) * ex + (z - az) * ez) / l2 : 0;
            if (u < 0) u = 0; else if (u > 1) u = 1;
            const dx = x - (ax + ex * u), dz = z - (az + ez * u);
            const minD = r + pedR;
            const d2 = dx * dx + dz * dz;
            if (d2 < minD * minD) {
              const d = Math.sqrt(d2);
              const pen = minD - d;
              if (pen > bestPen) {
                bestPen = pen;
                out.hit = true;
                out.nx = d > 1e-4 ? dx / d : 1;
                out.nz = d > 1e-4 ? dz / d : 0;
                out.pen = pen;
                out.kind = this.capKind[cid];
                out.r = r;
              }
            }
          }
        }
      }
    }
    return out;
  }

  /**
   * Zero-GC predictive tangential avoidance around poles, signs, nameplates, lamps, trees & fences
   * within `lookAheadM` ahead of `(x, z)` along `(dirX, dirZ)`.
   */
  computeStaticAvoidance(x, z, y, dirX, dirZ, lookAheadM = 2.0, pedR = 0.26, out = {}) {
    out.active = false; out.steerX = 0; out.steerZ = 0; out.minDist = Infinity; out.side = 0;
    const gx = Math.floor(x * this.invCell);
    const gz = Math.floor(z * this.invCell);
    const leftX = dirZ, leftZ = -dirX;
    const cX = this.circX, cZ = this.circZ, cR = this.circR;
    const cY0 = this.circYMin, cY1 = this.circYMax;
    const cHead = this._circHead, cNext = this._circNext, mask = this.tableMask;
    let sumX = 0, sumZ = 0, minD = Infinity, bestSide = 0;

    const _accum = (ox, oz, obsR) => {
      const rx = ox - x, rz = oz - z;
      const fwd = rx * dirX + rz * dirZ;
      if (fwd < -obsR * 0.5 || fwd > lookAheadM + obsR) return;
      const lat = rx * leftX + rz * leftZ;
      const clearNeed = obsR + pedR + 0.18;
      const absLat = Math.abs(lat);
      if (absLat >= clearNeed) return;
      const urgency = clamp(1 - Math.max(0, fwd) / (lookAheadM + 0.25), 0.15, 1.0);
      const latNeed = clamp((clearNeed - absLat) / Math.max(0.25, clearNeed), 0.15, 1.0);
      // Push laterally AWAY from the obstacle's side (if obstacle is on our left `lat >= 0`, step right `-1`)
      const pushSide = lat >= 0 ? -1 : 1;
      const w = urgency * latNeed * 1.15;
      sumX += leftX * pushSide * w;
      sumZ += leftZ * pushSide * w;
      if (fwd < minD) { minD = fwd; bestSide = pushSide; }
    };

    for (let ox = -1; ox <= 1; ox++) {
      for (let oz = -1; oz <= 1; oz++) {
        let id = cHead[hash2i(gx + ox, gz + oz, mask)];
        while (id !== -1) {
          const r = cR[id];
          if (r > 0 && y >= cY0[id] && y <= cY1[id]) _accum(cX[id], cZ[id], r);
          id = cNext[id];
        }
        const caps = this._capGrid.get(this._gridKey(gx + ox, gz + oz));
        if (caps) {
          for (let i = 0; i < caps.length; i++) {
            const cid = caps[i];
            const r = this.capR[cid];
            if (!(r > 0) || y < this.capYMin[cid] || y > this.capYMax[cid]) continue;
            const ax = this.capAx[cid], az = this.capAz[cid];
            const ex = this.capBx[cid] - ax, ez = this.capBz[cid] - az;
            const l2 = ex * ex + ez * ez;
            const px = x + dirX * Math.min(1.1, lookAheadM * 0.55);
            const pz = z + dirZ * Math.min(1.1, lookAheadM * 0.55);
            let u = l2 > 1e-8 ? ((px - ax) * ex + (pz - az) * ez) / l2 : 0;
            if (u < 0) u = 0; else if (u > 1) u = 1;
            _accum(ax + ex * u, az + ez * u, r);
          }
        }
      }
    }

    const sLen = Math.hypot(sumX, sumZ);
    if (sLen > 1e-4) {
      out.active = true;
      out.steerX = sumX;
      out.steerZ = sumZ;
      out.minDist = minD;
      out.side = bestSide;
    }
    return out;
  }
  evictObstaclesByTag(tag) {
    const t = tag | 0;
    if (t <= 0) return 0;
    this._activeTags.delete(t);
    let removed = 0;
    for (let i = 0; i < this.circleCount; i++) {
      if (this.circTag[i] === t && this.circR[i] > 0) {
        this.circR[i] = 0;
        this.circTag[i] = -1;
        this._circTombstones++;
        removed++;
      }
    }
    for (let i = 0; i < this.capCount; i++) {
      if (this.capTag[i] === t && this.capR[i] > 0) {
        this.capR[i] = 0;
        this.capTag[i] = -1;
        this._capTombstones++;
        removed++;
      }
    }
    if (this._circTombstones >= 256) this._compactCircles();
    if (this._capTombstones >= 256) this._compactCapsules();
    return removed;
  }

  // Permanent trees use negative tags below the -1 tombstone. Compaction can
  // move a circle, so look up a culled tree by its spatial bucket and stable id.
  syncTreeSlots({ list, start = 0, culled, removed = [] }) {
    for (const id of removed) {
      const t = list[id];
      if (!t || id >= start) continue;
      const h = hash2i(Math.floor(t[0] * this.invCell), Math.floor(t[1] * this.invCell), this.tableMask);
      for (let i = this._circHead[h]; i >= 0; i = this._circNext[i]) {
        if (this.circTag[i] !== -2 - id || this.circKind[i] !== OBS_TREE) continue;
        this.circR[i] = 0;
        this.circTag[i] = -1;
        this._circTombstones++;
        this._staticRev++;
        break;
      }
    }
    for (let id = start; id < list.length; id++) {
      const t = list[id];
      if (!t || culled?.has(t)) continue;
      const y = Number.isFinite(t[6]) ? t[6] : 0;
      this.addStaticCircle(t[0], t[1], 0.38, OBS_TREE, y - 0.35, y + 3.6, -2 - id);
    }
  }

  /** Ingest JakSim `TREEDATA` (`[x*2, z*2, sp, src]`) and Stage-1 `EXTRA_TREES` (`[[x, z, sp], ...]`). */
  ingestTreeData(treeData = null, extraTrees = null, qd = 0.5) {
    let added = 0;
    if (treeData && treeData.length >= 4) {
      for (let i = 0; i + 3 < treeData.length; i += 4) {
        const x = treeData[i] * qd;
        const z = treeData[i + 1] * qd;
        const sp = treeData[i + 2] | 0;
        const trunkR = (sp === 1 || sp === 6 || sp === 7) ? 0.52 : 0.36;
        if (this.addStaticCircle(x, z, trunkR, OBS_TREE, -0.5, 4.0) >= 0) added++;
      }
    }
    if (extraTrees && extraTrees.length) {
      for (let i = 0; i < extraTrees.length; i++) {
        const t = extraTrees[i];
        if (!t || t._culled) continue;
        const x = Array.isArray(t) ? t[0] : t.x;
        const z = Array.isArray(t) ? t[1] : t.z;
        const yBase = (Array.isArray(t) && Number.isFinite(t[6])) ? t[6] : (Number.isFinite(t.yBase) ? t.yBase : 0);
        const trunkR = Array.isArray(t) ? 0.38 : (t.r || 0.38);
        if (this.addStaticCircle(x, z, trunkR, OBS_TREE, yBase - 0.35, yBase + 3.6) >= 0) added++;
      }
    }
    return added;
  }

  /** Ingest street furniture & parcel elements (`SEATS`, `PKL_SPOTS`, bollards, bridge piers, interactive booths, JPO stair bases). */
  ingestStreetProps({ seats = null, pklSpots = null, bollards = null, piers = null, interactions = null, jpoStairs = null } = {}) {
    let added = 0;
    if (seats) {
      for (let i = 0; i < seats.length; i++) {
        const s = seats[i];
        if (!s || !Number.isFinite(s.x) || !Number.isFinite(s.z)) continue;
        const y = Number.isFinite(s.floorY) ? s.floorY : (Number.isFinite(s.y) ? s.y : 0.24);
        if (this.addStaticCircle(s.x, s.z, s.r || 0.48, OBS_PROP, y - 0.5, y + 1.4) >= 0) added++;
      }
    }
    if (pklSpots) {
      for (let i = 0; i < pklSpots.length; i++) {
        const p = pklSpots[i];
        const x = Array.isArray(p) ? p[0] : p?.x;
        const y = Array.isArray(p) ? p[1] : (p?.y ?? 0.24);
        const z = Array.isArray(p) ? p[2] : p?.z;
        if (this.addStaticCircle(x, z, 1.05, OBS_PROP, y - 0.5, y + 2.2) >= 0) added++;
      }
    }
    if (bollards) {
      for (let i = 0; i < bollards.length; i++) {
        const b = bollards[i];
        const x = Array.isArray(b) ? b[0] : b?.x;
        const z = Array.isArray(b) ? b[1] : b?.z;
        const r = Array.isArray(b) ? (b[2] || 0.22) : (b?.r || 0.22);
        if (this.addStaticCircle(x, z, r, OBS_PROP, -0.5, 1.5) >= 0) added++;
      }
    }
    if (piers) {
      for (let i = 0; i < piers.length; i++) {
        const pr = piers[i];
        if (!pr) continue;
        const x = Array.isArray(pr) ? pr[0] : pr.x;
        const z = Array.isArray(pr) ? pr[1] : pr.z;
        if (!Number.isFinite(x) || !Number.isFinite(z)) continue;
        if (Array.isArray(pr)) {
          /* roads.js PIERS tuple schema: [x, z, yawRad, heightM, widthM] — NEVER treat yawRad as radius! */
          const yaw = Number.isFinite(pr[2]) ? pr[2] : 0;
          const ph = Number.isFinite(pr[3]) ? pr[3] : 6.0;
          const pw = Number.isFinite(pr[4]) ? pr[4] : 2.2;
          const wc = Math.min(Math.max(1.2, pw), 3.6);
          const halfSpan = Math.max(0, (wc + 0.5) * 0.5 - 0.85);
          if (halfSpan > 0.15) {
            const ox = -Math.sin(yaw), oz = -Math.cos(yaw);
            if (this.addStaticCapsule(x - ox * halfSpan, z - oz * halfSpan, x + ox * halfSpan, z + oz * halfSpan, 0.88, OBS_WALL, -0.5, Math.max(2.6, ph), 0) >= 0) added++;
          } else {
            const r = clamp(wc * 0.45, 0.72, 1.25);
            if (this.addStaticCircle(x, z, r, OBS_WALL, -0.5, Math.max(2.6, ph), 0) >= 0) added++;
          }
        } else {
          const r = clamp(pr.r || pr.radius || 0.90, 0.55, 2.2);
          if (this.addStaticCircle(x, z, r, OBS_WALL, -0.5, Math.max(2.6, pr.h || 8.0), 0) >= 0) added++;
        }
      }
    }
    if (interactions) {
      for (let i = 0; i < interactions.length; i++) {
        const it = interactions[i];
        if (!it || !Number.isFinite(it.x) || !Number.isFinite(it.z)) continue;
        if (it.kind === 'guard_post' || it.kind === 'atm' || it.kind === 'pkl_cart') {
          const r = it.kind === 'guard_post' ? 0.78 : (it.kind === 'pkl_cart' ? 0.88 : 0.45);
          const y = Number.isFinite(it.y) ? it.y : 0.24;
          if (this.addStaticCircle(it.x, it.z, r, OBS_PROP, y - 0.5, y + 2.4) >= 0) added++;
        }
      }
    }
    if (jpoStairs) {
      for (let i = 0; i < jpoStairs.length; i++) {
        const js = jpoStairs[i];
        if (!js || !Number.isFinite(js.gx) || !Number.isFinite(js.tx)) continue;
        // Solid underside structural pillar midway under JPO stair (offset from ground entry mouth so climbers enter freely!)
        const mx = js.gx + (js.tx - js.gx) * 0.65;
        const mz = js.gz + (js.tz - js.gz) * 0.65;
        if (this.addStaticCircle(mx, mz, 0.52, OBS_WALL, -0.5, 2.3) >= 0) added++;
      }
    }
    return added;
  }

  /** Update live vehicle snapshot buffer (flat Float32Array, stride `VEH_STRIDE = 10`). */
  setVehicles(vehBuf, count = -1) {
    const n = count >= 0 ? count : ((vehBuf?.length || 0) / VEH_STRIDE) | 0;
    this.vehData = vehBuf || new Float32Array(0);
    this.vehCount = n;
    if (this._vehNext.length < n) this._vehNext = new Int32Array(Math.max(n, 256));
    this._vehHead.fill(-1);
    const mask = this._vehTableSize - 1;
    for (let i = 0; i < n; i++) {
      const o = i * VEH_STRIDE;
      const h = hash2i(Math.floor(vehBuf[o + 1] * this._vehInvCell), Math.floor(vehBuf[o + 3] * this._vehInvCell), mask);
      this._vehNext[i] = this._vehHead[h];
      this._vehHead[h] = i;
    }
  }

  clearDisasterHazards() {
    this.hazCircCount = 0;
    this.hazSegCount = 0;
  }

  addHazardCircle(x, y, z, r, kind = OBS_CRATER) {
    const id = this.hazCircCount++;
    if (id >= this.hazCircCap) {
      const cap = this.hazCircCap * 2;
      const gF = a => { const n = new Float32Array(cap); n.set(a); return n; };
      this.hazCX = gF(this.hazCX); this.hazCY = gF(this.hazCY);
      this.hazCZ = gF(this.hazCZ); this.hazCR = gF(this.hazCR);
      const nk = new Uint8Array(cap); nk.set(this.hazCKind); this.hazCKind = nk;
      this.hazCircCap = cap;
    }
    this.hazCX[id] = x; this.hazCY[id] = y; this.hazCZ[id] = z;
    this.hazCR[id] = Math.max(0.25, r); this.hazCKind[id] = kind;
    return id;
  }

  addHazardSegment(ax, az, bx, bz, halfW, y = 0.24, kind = OBS_RIFT) {
    const id = this.hazSegCount++;
    if (id >= this.hazSegCap) {
      const cap = this.hazSegCap * 2;
      const gF = a => { const n = new Float32Array(cap); n.set(a); return n; };
      this.hazSAx = gF(this.hazSAx); this.hazSAz = gF(this.hazSAz);
      this.hazSBx = gF(this.hazSBx); this.hazSBz = gF(this.hazSBz);
      this.hazSR = gF(this.hazSR); this.hazSY = gF(this.hazSY);
      const nk = new Uint8Array(cap); nk.set(this.hazSKind); this.hazSKind = nk;
      this.hazSegCap = cap;
    }
    this.hazSAx[id] = ax; this.hazSAz[id] = az;
    this.hazSBx[id] = bx; this.hazSBz[id] = bz;
    this.hazSR[id] = Math.max(0.25, halfW); this.hazSY[id] = y; this.hazSKind[id] = kind;
    return id;
  }

  setDisasterHazards({ craters = [], fires = [], wrecks = [], rifts = [], fallenTrees = [] } = {}) {
    this.clearDisasterHazards();
    for (let i = 0; i < craters.length; i++) {
      const c = craters[i];
      if (c && Number.isFinite(c.x) && Number.isFinite(c.z)) this.addHazardCircle(c.x, c.y ?? 0, c.z, c.r || c.radius || 8, OBS_CRATER);
    }
    for (let i = 0; i < fires.length; i++) {
      const f = fires[i];
      if (f && Number.isFinite(f.x) && Number.isFinite(f.z)) this.addHazardCircle(f.x, f.y ?? 0.24, f.z, (f.r || f.radius || 3.5) + 1.2, OBS_FIRE);
    }
    for (let i = 0; i < wrecks.length; i++) {
      const w = wrecks[i];
      if (w && Number.isFinite(w.x) && Number.isFinite(w.z)) this.addHazardCircle(w.x, w.y ?? 0.24, w.z, w.r || w.radius || 2.1, OBS_WRECK);
    }
    for (let i = 0; i < rifts.length; i++) {
      const r = rifts[i];
      if (r && Number.isFinite(r.ax)) this.addHazardSegment(r.ax, r.az, r.bx, r.bz, (r.hw || 1.5) + 0.6, r.y ?? 0, OBS_RIFT);
    }
    for (let i = 0; i < fallenTrees.length; i++) {
      const t = fallenTrees[i];
      if (t && Number.isFinite(t.ax)) this.addHazardSegment(t.ax, t.az, t.bx, t.bz, t.r || 0.65, t.y ?? 0.24, OBS_FALLEN_TREE);
    }
  }

  /** Clear all static walls, building polygons, trees, capsules, and props (for fresh camera-bubble sync). */
  clearStaticObstacles() {
    this.wallCount = 0;
    this._baseWallCount = 0;
    this._basePolyCount = 0;
    this._wallGrid.clear();
    this.polys.length = 0;
    this._polyGrid.clear();
    this.circleCount = 0;
    this._circHead.fill(-1);
    this._circTombstones = 0;
    this.capCount = 0;
    this._capGrid.clear();
    this._capTombstones = 0;
    this._activeTags.clear();
  }

  /**
   * Export 100% structuredClone-safe flat TypedArray snapshot of all static walls, building
   * polygons, trees, capsules, and street props for Worker sync (zero raw JS/Three objects -> zero DataCloneError!).
   */
  exportStaticBuffers() {
    if (this._circTombstones > 0) this._compactCircles();
    if (this._capTombstones > 0) this._compactCapsules();
    const wc = this.wallCount;
    const cc = this.circleCount;
    const kc = this.capCount;
    const pc = this.polys.length;
    let totalPolyPts = 0;
    for (let i = 0; i < pc; i++) totalPolyPts += this.polys[i].count;
    const polyPts = new Float32Array(totalPolyPts * 2);
    const polyHead = new Int32Array(pc + 1);
    const polyYMin = new Float32Array(pc);
    const polyYMax = new Float32Array(pc);
    const polyWallStart = new Int32Array(pc);
    const polyWallEnd = new Int32Array(pc);
    let cur = 0;
    for (let i = 0; i < pc; i++) {
      const p = this.polys[i];
      polyHead[i] = cur;
      polyPts.set(p.pts, cur * 2);
      polyYMin[i] = p.yMin;
      polyYMax[i] = p.yMax;
      polyWallStart[i] = p.wallStart;
      polyWallEnd[i] = p.wallEnd;
      cur += p.count;
    }
    polyHead[pc] = cur;
    return {
      wallCount: wc,
      wallAx: this.wallAx.slice(0, wc), wallAz: this.wallAz.slice(0, wc),
      wallBx: this.wallBx.slice(0, wc), wallBz: this.wallBz.slice(0, wc),
      wallNx: this.wallNx.slice(0, wc), wallNz: this.wallNz.slice(0, wc),
      wallYMin: this.wallYMin.slice(0, wc), wallYMax: this.wallYMax.slice(0, wc),
      polyCount: pc, polyPts, polyHead, polyYMin, polyYMax, polyWallStart, polyWallEnd,
      circleCount: cc,
      circX: this.circX.slice(0, cc), circZ: this.circZ.slice(0, cc), circR: this.circR.slice(0, cc),
      circYMin: this.circYMin.slice(0, cc), circYMax: this.circYMax.slice(0, cc),
      circKind: this.circKind.slice(0, cc), circTag: this.circTag.slice(0, cc),
      capCount: kc,
      capAx: this.capAx.slice(0, kc), capAz: this.capAz.slice(0, kc),
      capBx: this.capBx.slice(0, kc), capBz: this.capBz.slice(0, kc),
      capR: this.capR.slice(0, kc),
      capYMin: this.capYMin.slice(0, kc), capYMax: this.capYMax.slice(0, kc),
      capKind: this.capKind.slice(0, kc), capTag: this.capTag.slice(0, kc),
    };
  }

  /** Replace static walls, building polygons, trees, capsules, and props 1:1 from flat TypedArray snapshot. */
  loadStaticBuffers(snap) {
    this.clearStaticObstacles();
    if (!snap) return;
    const wc = snap.wallCount | 0;
    if (wc > 0) {
      if (wc > this.wallCap) this._growWalls(wc);
      this.wallAx.set(snap.wallAx.subarray(0, wc));
      this.wallAz.set(snap.wallAz.subarray(0, wc));
      this.wallBx.set(snap.wallBx.subarray(0, wc));
      this.wallBz.set(snap.wallBz.subarray(0, wc));
      this.wallNx.set(snap.wallNx.subarray(0, wc));
      this.wallNz.set(snap.wallNz.subarray(0, wc));
      this.wallYMin.set(snap.wallYMin.subarray(0, wc));
      this.wallYMax.set(snap.wallYMax.subarray(0, wc));
      this.wallCount = wc;
      for (let id = 0; id < wc; id++) {
        const ax = this.wallAx[id], az = this.wallAz[id], bx = this.wallBx[id], bz = this.wallBz[id];
        const x0 = Math.floor((Math.min(ax, bx) - 2) * this.invCell);
        const x1 = Math.floor((Math.max(ax, bx) + 2) * this.invCell);
        const z0 = Math.floor((Math.min(az, bz) - 2) * this.invCell);
        const z1 = Math.floor((Math.max(az, bz) + 2) * this.invCell);
        for (let cx = x0; cx <= x1; cx++) {
          for (let cz = z0; cz <= z1; cz++) {
            const k = this._gridKey(cx, cz);
            let arr = this._wallGrid.get(k);
            if (!arr) { arr = []; this._wallGrid.set(k, arr); }
            arr.push(id);
          }
        }
      }
    }
    const pc = snap.polyCount | 0;
    for (let i = 0; i < pc; i++) {
      const s0 = snap.polyHead[i], s1 = snap.polyHead[i + 1];
      const count = s1 - s0;
      if (count < 3) continue;
      const pts = snap.polyPts.subarray(s0 * 2, s1 * 2);
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      for (let k = 0; k < count; k++) {
        const px = pts[k * 2], pz = pts[k * 2 + 1];
        if (px < x0) x0 = px; if (px > x1) x1 = px;
        if (pz < z0) z0 = pz; if (pz > z1) z1 = pz;
      }
      const poly = {
        id: i, x0, z0, x1, z1,
        yMin: snap.polyYMin[i], yMax: snap.polyYMax[i],
        pts, count,
        wallStart: snap.polyWallStart[i], wallEnd: snap.polyWallEnd[i],
      };
      this.polys.push(poly);
      const cx0 = Math.floor((x0 - 1) * this.invCell), cx1 = Math.floor((x1 + 1) * this.invCell);
      const cz0 = Math.floor((z0 - 1) * this.invCell), cz1 = Math.floor((z1 + 1) * this.invCell);
      for (let cx = cx0; cx <= cx1; cx++) {
        for (let cz = cz0; cz <= cz1; cz++) {
          const k = this._gridKey(cx, cz);
          let arr = this._polyGrid.get(k);
          if (!arr) { arr = []; this._polyGrid.set(k, arr); }
          arr.push(poly);
        }
      }
    }
    const cc = snap.circleCount | 0;
    if (cc > 0) {
      if (cc > this.circleCap) this._growCircles(cc);
      this.circX.set(snap.circX.subarray(0, cc));
      this.circZ.set(snap.circZ.subarray(0, cc));
      this.circR.set(snap.circR.subarray(0, cc));
      this.circYMin.set(snap.circYMin.subarray(0, cc));
      this.circYMax.set(snap.circYMax.subarray(0, cc));
      this.circKind.set(snap.circKind.subarray(0, cc));
      if (snap.circTag) this.circTag.set(snap.circTag.subarray(0, cc));
      else this.circTag.fill(0, 0, cc);
      this.circleCount = cc;
      for (let id = 0; id < cc; id++) {
        const cr = this.circR[id];
        if (cr <= 0) continue;
        if (cr > this._maxCircleR) this._maxCircleR = cr;
        if (this.circTag[id] > 0) this._activeTags.add(this.circTag[id]);
        const h = hash2i(Math.floor(this.circX[id] * this.invCell), Math.floor(this.circZ[id] * this.invCell), this.tableMask);
        this._circNext[id] = this._circHead[h];
        this._circHead[h] = id;
      }
      this._staticRev++;
    }
    const kc = snap.capCount | 0;
    if (kc > 0) {
      if (kc > this.capCap) this._growCapsules(kc);
      this.capAx.set(snap.capAx.subarray(0, kc));
      this.capAz.set(snap.capAz.subarray(0, kc));
      this.capBx.set(snap.capBx.subarray(0, kc));
      this.capBz.set(snap.capBz.subarray(0, kc));
      this.capR.set(snap.capR.subarray(0, kc));
      this.capYMin.set(snap.capYMin.subarray(0, kc));
      this.capYMax.set(snap.capYMax.subarray(0, kc));
      this.capKind.set(snap.capKind.subarray(0, kc));
      if (snap.capTag) this.capTag.set(snap.capTag.subarray(0, kc));
      else this.capTag.fill(0, 0, kc);
      this.capCount = kc;
      for (let id = 0; id < kc; id++) {
        if (this.capR[id] <= 0) continue;
        if (this.capTag[id] > 0) this._activeTags.add(this.capTag[id]);
        this._insertCapsuleIntoGrid(id);
      }
    }
  }

  /**
   * Export 100% structuredClone-safe flat TypedArray snapshot of all dynamic disaster hazards
   * (craters, fires, wrecks, rifts, fallen trees) for Worker sync (zero raw ledger objects!).
   */
  exportHazardBuffers() {
    const cc = this.hazCircCount;
    const sc = this.hazSegCount;
    return {
      hazCircCount: cc,
      hazCX: this.hazCX.slice(0, cc), hazCY: this.hazCY.slice(0, cc),
      hazCZ: this.hazCZ.slice(0, cc), hazCR: this.hazCR.slice(0, cc),
      hazCKind: this.hazCKind.slice(0, cc),
      hazSegCount: sc,
      hazSAx: this.hazSAx.slice(0, sc), hazSAz: this.hazSAz.slice(0, sc),
      hazSBx: this.hazSBx.slice(0, sc), hazSBz: this.hazSBz.slice(0, sc),
      hazSR: this.hazSR.slice(0, sc), hazSY: this.hazSY.slice(0, sc),
      hazSKind: this.hazSKind.slice(0, sc),
    };
  }

  /** Replace dynamic disaster hazards 1:1 from flat TypedArray snapshot. */
  loadHazardBuffers(snap) {
    this.clearDisasterHazards();
    if (!snap) return;
    const cc = snap.hazCircCount | 0;
    for (let i = 0; i < cc; i++) {
      this.addHazardCircle(snap.hazCX[i], snap.hazCY[i], snap.hazCZ[i], snap.hazCR[i], snap.hazCKind[i]);
    }
    const sc = snap.hazSegCount | 0;
    for (let i = 0; i < sc; i++) {
      this.addHazardSegment(snap.hazSAx[i], snap.hazSAz[i], snap.hazSBx[i], snap.hazSBz[i], snap.hazSR[i], snap.hazSY[i], snap.hazSKind[i]);
    }
  }

  /** Point-in-polygon ray cast test on flat Float32Array ring (supports optional [yMin, yMax] layer band). */
  isInsideBuilding(x, y, z, yMin = NaN, yMax = NaN) {
    const k = this._gridKey(Math.floor(x * this.invCell), Math.floor(z * this.invCell));
    const list = this._polyGrid.get(k);
    if (!list) return null;
    const qMin = Number.isFinite(yMin) ? yMin : y;
    const qMax = Number.isFinite(yMax) ? yMax : y;
    for (let p = 0; p < list.length; p++) {
      const poly = list[p];
      if (poly.yMax < qMin || poly.yMin > qMax) continue;
      if (x < poly.x0 || x > poly.x1 || z < poly.z0 || z > poly.z1) continue;
      const pts = poly.pts, n = poly.count;
      let inside = false;
      for (let i = 0, j = n - 1; i < n; j = i++) {
        const xi = pts[i * 2], zi = pts[i * 2 + 1];
        const xj = pts[j * 2], zj = pts[j * 2 + 1];
        if (((zi > z) !== (zj > z)) && (x < (xj - xi) * (z - zi) / ((zj - zi) || 1e-9) + xi)) {
          inside = !inside;
        }
      }
      if (inside) return poly;
    }
    return null;
  }

  /**
   * Compute minimum signed clearance (m) from agent `(x, y, z, radius)` to EVERY obstacle class.
   * Negative value means penetration! Used by tests & zero-penetration verifier.
   */
  measureMinClearance(x, y, z, radius = 0.34) {
    let minClear = Infinity;
    let hitKind = 0;

    // 1) Inside building polygon check
    const inPoly = this.isInsideBuilding(x, y, z);
    if (inPoly) {
      let bestWallD = Infinity;
      for (let wi = inPoly.wallStart; wi < inPoly.wallEnd; wi++) {
        const ax = this.wallAx[wi], az = this.wallAz[wi], bx = this.wallBx[wi], bz = this.wallBz[wi];
        const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
        const t = clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1);
        const d = Math.hypot(x - (ax + dx * t), z - (az + dz * t));
        if (d < bestWallD) bestWallD = d;
      }
      minClear = -(bestWallD + radius);
      hitKind = OBS_WALL;
    }

    // 2) Nearby building walls
    const cx0 = Math.floor(x * this.invCell), cz0 = Math.floor(z * this.invCell);
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        const wList = this._wallGrid.get(this._gridKey(cx0 + dx, cz0 + dz));
        if (wList) {
          for (let i = 0; i < wList.length; i++) {
            const wi = wList[i];
            if (y < this.wallYMin[wi] || y > this.wallYMax[wi]) continue;
            const ax = this.wallAx[wi], az = this.wallAz[wi], bx = this.wallBx[wi], bz = this.wallBz[wi];
            const sdx = bx - ax, sdz = bz - az, l2 = sdx * sdx + sdz * sdz || 1;
            const t = clamp(((x - ax) * sdx + (z - az) * sdz) / l2, 0, 1);
            const c = Math.hypot(x - (ax + sdx * t), z - (az + sdz * t)) - radius;
            if (c < minClear) { minClear = c; hitKind = OBS_WALL; }
          }
        }
        // 3) Static circles (trees, shrubs, props)
        let ci = this._circHead[hash2i(cx0 + dx, cz0 + dz, this.tableMask)];
        while (ci >= 0) {
          const cr = this.circR[ci];
          if (cr > 0 && y >= this.circYMin[ci] && y <= this.circYMax[ci]) {
            const c = Math.hypot(x - this.circX[ci], z - this.circZ[ci]) - (cr + radius);
            if (c < minClear) { minClear = c; hitKind = this.circKind[ci]; }
          }
          ci = this._circNext[ci];
        }
        // 3b) Static oriented capsules (planters, hedges, fences, gates, benches, parked cars/motos)
        const capList = this._capGrid.get(this._gridKey(cx0 + dx, cz0 + dz));
        if (capList) {
          for (let i = 0; i < capList.length; i++) {
            const ki = capList[i];
            const kr = this.capR[ki];
            if (kr <= 0 || y < this.capYMin[ki] || y > this.capYMax[ki]) continue;
            const ax = this.capAx[ki], az = this.capAz[ki], bx = this.capBx[ki], bz = this.capBz[ki];
            const sdx = bx - ax, sdz = bz - az, l2 = sdx * sdx + sdz * sdz;
            const t = l2 > 1e-6 ? clamp(((x - ax) * sdx + (z - az) * sdz) / l2, 0, 1) : 0;
            const c = Math.hypot(x - (ax + sdx * t), z - (az + sdz * t)) - (kr + radius);
            if (c < minClear) { minClear = c; hitKind = this.capKind[ki]; }
          }
        }
      }
    }

    // 4) Live vehicles (exact OBB distance)
    const vx0 = Math.floor(x * this._vehInvCell), vz0 = Math.floor(z * this._vehInvCell);
    const vMask = this._vehTableSize - 1;
    const vd = this.vehData;
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        let vi = this._vehHead[hash2i(vx0 + dx, vz0 + dz, vMask)];
        while (vi >= 0) {
          const o = vi * VEH_STRIDE;
          if (Math.abs(vd[o + 2] - y) < PED_VERTICAL_SLAB_M) {
            const rx = x - vd[o + 1], rz = z - vd[o + 3];
            const hx = vd[o + 6], hz = vd[o + 7];
            const hl = vd[o + 8], hw = vd[o + 9];
            // Local coordinates in vehicle OBB frame (fwd = (hx, hz), right = (-hz, hx))
            const lx = rx * hx + rz * hz;
            const lz = -rx * hz + rz * hx;
            const qx = Math.abs(lx) - hl;
            const qz = Math.abs(lz) - hw;
            const outD = Math.hypot(Math.max(qx, 0), Math.max(qz, 0));
            const inD = Math.min(Math.max(qx, qz), 0);
            const c = (outD + inD) - radius;
            if (c < minClear) { minClear = c; hitKind = OBS_VEHICLE; }
          }
          vi = this._vehNext[vi];
        }
      }
    }

    // 5) Disaster hazards (circles + segments)
    for (let i = 0; i < this.hazCircCount; i++) {
      if (Math.abs(this.hazCY[i] - y) > 3.0) continue;
      const c = Math.hypot(x - this.hazCX[i], z - this.hazCZ[i]) - (this.hazCR[i] + radius);
      if (c < minClear) { minClear = c; hitKind = this.hazCKind[i]; }
    }
    for (let i = 0; i < this.hazSegCount; i++) {
      if (Math.abs(this.hazSY[i] - y) > 3.0) continue;
      const ax = this.hazSAx[i], az = this.hazSAz[i], bx = this.hazSBx[i], bz = this.hazSBz[i];
      const sdx = bx - ax, sdz = bz - az, l2 = sdx * sdx + sdz * sdz || 1;
      const t = clamp(((x - ax) * sdx + (z - az) * sdz) / l2, 0, 1);
      const c = Math.hypot(x - (ax + sdx * t), z - (az + sdz * t)) - (this.hazSR[i] + radius);
      if (c < minClear) { minClear = c; hitKind = this.hazSKind[i]; }
    }

    return { clearance: minClear, hitKind };
  }

  /**
   * Zero-GC exact rotated 2D OBB + elevation-slab clearance probe against ALL indexed vehicles
   * (moving traffic, articulated trailers, portal/SPBU vehicles, and occupied parked bays).
   */
  measureVehicleClearance(px, py, pz, rI = 0.34, outMeta = null, ySlab = PED_VERTICAL_SLAB_M) {
    if (this.vehCount <= 0) return Infinity;
    const vInv = this._vehInvCell;
    const vMask = this._vehTableSize - 1;
    const vd = this.vehData;
    const vx0 = Math.floor((px - 9.6) * vInv), vx1 = Math.floor((px + 9.6) * vInv);
    const vz0 = Math.floor((pz - 9.6) * vInv), vz1 = Math.floor((pz + 9.6) * vInv);
    let minClear = Infinity;
    for (let gx = vx0; gx <= vx1; gx++) {
      for (let gz = vz0; gz <= vz1; gz++) {
        let vi = this._vehHead[hash2i(gx, gz, vMask)];
        while (vi >= 0) {
          const o = vi * VEH_STRIDE;
          if (Math.abs(vd[o + 2] - py) < ySlab) {
            const vpx = vd[o + 1], vpz = vd[o + 3];
            const hl = vd[o + 8], hw = vd[o + 9];
            const rx = px - vpx, rz = pz - vpz;
            const bR = hl + hw + rI + 2.0;
            if (rx * rx + rz * rz <= bR * bR) {
              const hx = vd[o + 6], hz = vd[o + 7];
              const lx = rx * hx + rz * hz;
              const lz = -rx * hz + rz * hx;
              const qx = Math.abs(lx) - hl;
              const qz = Math.abs(lz) - hw;
              const outD = Math.hypot(Math.max(qx, 0), Math.max(qz, 0));
              const inD = Math.min(Math.max(qx, qz), 0);
              const c = (outD + inD) - rI;
              if (c < minClear) {
                minClear = c;
                if (outMeta) {
                  outMeta.vehId = vd[o];
                  outMeta.index = vi; outMeta.y = vd[o + 2];
                  outMeta.vx = vd[o + 4]; outMeta.vz = vd[o + 5];
                  outMeta.speed = Math.hypot(outMeta.vx, outMeta.vz);
                  outMeta.x = vpx; outMeta.z = vpz;
                  outMeta.hx = hx; outMeta.hz = hz;
                  outMeta.hl = hl; outMeta.hw = hw;
                  if (outD > 1e-4) {
                    const clx = clamp(lx, -hl, hl), clz = clamp(lz, -hw, hw);
                    const dx = px - (vpx + clx * hx - clz * hz);
                    const dz = pz - (vpz + clx * hz + clz * hx);
                    outMeta.nx = dx / outD;
                    outMeta.nz = dz / outD;
                  } else if ((hw - Math.abs(lz)) <= (hl - Math.abs(lx))) {
                    const s = lz >= 0 ? 1 : -1;
                    outMeta.nx = -s * hz;
                    outMeta.nz = s * hx;
                  } else {
                    const s = lx >= 0 ? 1 : -1;
                    outMeta.nx = s * hx;
                    outMeta.nz = s * hz;
                  }
                }
              }
            }
          }
          vi = this._vehNext[vi];
        }
      }
    }
    return minClear;
  }

  /**
   * Zero-GC 10-angle vehicle-row avoidance pass (supports ±26°..±136° bumper-row following).
   * Called after static steering when `includeVehicles` is enabled so pedestrians route cleanly
   * around parked car rows, crosswalk-blocking buses, and portal vehicles without mobs or clipping.
   */
  _applyVehicleSteerInto(res, px, py, pz, rI, lookaheadM, exemptX, exemptZ, exemptR, preferSide, yMin = NaN, yMax = NaN) {
    if (this.vehCount <= 0 || py >= 28) return res;
    const ux = res.dirX, uz = res.dirZ;
    const la = Math.max(1.8, Math.min(3.4, lookaheadM));
    const margin = 0.18;
    const c0 = this.measureVehicleClearance(px, py, pz, rI, _VEH_CLR_TMP);
    let nx0 = _VEH_CLR_TMP.nx, nz0 = _VEH_CLR_TMP.nz;
    let blocked = c0 < margin;
    if (!blocked) {
      const c1 = this.measureVehicleClearance(px + ux * (la * 0.42), py, pz + uz * (la * 0.42), rI, _VEH_CLR_TMP);
      if (c1 < margin) { blocked = true; nx0 = _VEH_CLR_TMP.nx; nz0 = _VEH_CLR_TMP.nz; }
    }
    if (!blocked) {
      const c2 = this.measureVehicleClearance(px + ux * (la * 0.82), py, pz + uz * (la * 0.82), rI, _VEH_CLR_TMP);
      if (c2 < margin) { blocked = true; nx0 = _VEH_CLR_TMP.nx; nz0 = _VEH_CLR_TMP.nz; }
    }
    if (!blocked) {
      const c3 = this.measureVehicleClearance(px + ux * (la * 1.15), py, pz + uz * (la * 1.15), rI, _VEH_CLR_TMP);
      if (c3 < margin) { blocked = true; nx0 = _VEH_CLR_TMP.nx; nz0 = _VEH_CLR_TMP.nz; }
    }
    if (!blocked) return res;

    /* Collect unique vehicles within 11 m ONCE into hoisted _NEAR_VEH_BUF (zero hash lookups inside 10-angle loop!) */
    const vInv = this._vehInvCell;
    const vMask = this._vehTableSize - 1;
    const vd = this.vehData;
    const vx0 = Math.floor((px - 11.0) * vInv), vx1 = Math.floor((px + 11.0) * vInv);
    const vz0 = Math.floor((pz - 11.0) * vInv), vz1 = Math.floor((pz + 11.0) * vInv);
    let nv = 0;
    for (let gx = vx0; gx <= vx1 && nv < _NEAR_VEH_MAX; gx++) {
      for (let gz = vz0; gz <= vz1 && nv < _NEAR_VEH_MAX; gz++) {
        let vi = this._vehHead[hash2i(gx, gz, vMask)];
        while (vi >= 0 && nv < _NEAR_VEH_MAX) {
          const o = vi * VEH_STRIDE;
          if (Math.abs(vd[o + 2] - py) < PED_VERTICAL_SLAB_M) {
            const vpx = vd[o + 1], vpz = vd[o + 3];
            const hl = vd[o + 8], hw = vd[o + 9];
            const rx = vpx - px, rz = vpz - pz;
            const cut = hl + hw + 5.6;
            if (rx * rx + rz * rz <= cut * cut) {
              const id = vd[o];
              let dup = false;
              for (let di = 0; di < nv; di++) { if (_NEAR_VEH_IDS[di] === id) { dup = true; break; } }
              if (!dup) {
                const b = nv * 6;
                _NEAR_VEH_IDS[nv] = id;
                _NEAR_VEH_BUF[b] = vpx; _NEAR_VEH_BUF[b + 1] = vpz;
                _NEAR_VEH_BUF[b + 2] = vd[o + 6]; _NEAR_VEH_BUF[b + 3] = vd[o + 7];
                _NEAR_VEH_BUF[b + 4] = hl; _NEAR_VEH_BUF[b + 5] = hw;
                nv++;
              }
            }
          }
          vi = this._vehNext[vi];
        }
      }
    }
    const lx = -uz, lz = ux;
    const rx = uz, rz = -ux;
    const dNear = 0.92, dMid = 1.95, dFar = 3.35;
    const normSideBias = (nx0 * lx + nz0 * lz) >= 0 ? 0.10 : -0.10;
    const veryClose = c0 < 0.12;
    let bestScore = -1e9, bestDirX = ux, bestDirZ = uz, bestSide = preferSide || 1, bestClr = -1e9;
    for (let k = 0; k < 40; k += 4) {
      const fw = _STEER_CANDS[k], sw = _STEER_CANDS[k + 1], sgn = _STEER_CANDS[k + 2], aBon = _STEER_CANDS[k + 3];
      const sx = sgn > 0 ? lx : rx, sz = sgn > 0 ? lz : rz;
      const dxC = ux * fw + sx * sw, dzC = uz * fw + sz * sw;
      const dLen = Math.hypot(dxC, dzC) || 1;
      const cx = dxC / dLen, cz = dzC / dLen;
      const vA = _probeNearVeh(nv, px + cx * dNear, pz + cz * dNear, rI);
      const vB = _probeNearVeh(nv, px + cx * dMid, pz + cz * dMid, rI);
      const vC = vB > -0.15 ? _probeNearVeh(nv, px + cx * dFar, pz + cz * dFar, rI) : vB;
      const sA = vA > -0.15 ? this.measureStaticClearance(px + cx * dNear, py, pz + cz * dNear, rI, exemptX, exemptZ, exemptR, yMin, yMax) : vA;
      const sB = (sA > -0.15 && vB > -0.15) ? this.measureStaticClearance(px + cx * dMid, py, pz + cz * dMid, rI, exemptX, exemptZ, exemptR, yMin, yMax) : sA;
      const effNear = vA < sA ? vA : sA;
      const effMid = vB < sB ? vB : sB;
      const effFar = vC < sB + 0.6 ? vC : sB + 0.6;
      const effClr = (effNear < effMid * 0.86 + 0.12 ? effNear : effMid * 0.86 + 0.12) + clamp(effFar, -0.45, 1.4) * 0.30;
      const hystBon = (preferSide !== 0 && sgn === preferSide && effNear > -0.10) ? 0.68 : 0;
      const escBon = veryClose ? (cx * nx0 + cz * nz0) * 0.42 : 0;
      const sc = effClr + aBon + hystBon + escBon + (sgn > 0 ? normSideBias : -normSideBias);
      if (sc > bestScore) {
        bestScore = sc;
        bestDirX = cx; bestDirZ = cz; bestSide = sgn;
        bestClr = effNear < effMid ? effNear : effMid;
      }
    }
    res.blocked = true;
    res.hitKind = OBS_VEHICLE;
    res.clearSide = bestSide;
    res.bestClr = bestClr;
    res.dirX = bestDirX;
    res.dirZ = bestDirZ;
    return res;
  }

  /**
   * Zero-GC exact rotated 2D OBB + elevation-slab ejection of a single pedestrian point `(px, py, pz)`
   * against ALL indexed vehicles (moving vehicles, buses, trailers, SPBU cars, parked vehicles).
   * Guarantees zero ped-vehicle overlap on crosswalks, alleys, pickup lanes, and driveways.
   */
  resolveVehicleObbPoint(px, py, pz, rI = 0.36, out = null, ySlab = PED_VERTICAL_SLAB_M) {
    const res = out || { hit: false, x: px, z: pz, vehSpeed: 0, pushX: 0, pushZ: 0 };
    res.hit = false;
    res.x = px;
    res.z = pz;
    res.vehSpeed = 0;
    res.pushX = 0;
    res.pushZ = 0;
    if (this.vehCount <= 0) return res;
    const vInv = this._vehInvCell;
    const vMask = this._vehTableSize - 1;
    const vd = this.vehData;
    const minD = rI + 0.16;
    const minD2 = minD * minD;
    let curX = px, curZ = pz, maxSpd = 0;
    for (let pass = 0; pass < 3; pass++) {
      let any = false;
      const vx0 = Math.floor((curX - 9.6) * vInv), vx1 = Math.floor((curX + 9.6) * vInv);
      const vz0 = Math.floor((curZ - 9.6) * vInv), vz1 = Math.floor((curZ + 9.6) * vInv);
      for (let gx = vx0; gx <= vx1; gx++) {
        for (let gz = vz0; gz <= vz1; gz++) {
          let vi = this._vehHead[hash2i(gx, gz, vMask)];
          while (vi >= 0) {
            const o = vi * VEH_STRIDE;
            if (Math.abs(vd[o + 2] - py) < ySlab) {
              const vpx = vd[o + 1], vpz = vd[o + 3];
              const hx = vd[o + 6], hz = vd[o + 7];
              const hl = vd[o + 8], hw = vd[o + 9];
              const rx = curX - vpx, rz = curZ - vpz;
              const lx = rx * hx + rz * hz;
              const lz = -rx * hz + rz * hx;
              const clx = clamp(lx, -hl, hl);
              const clz = clamp(lz, -hw, hw);
              const cxW = vpx + clx * hx - clz * hz;
              const czW = vpz + clx * hz + clz * hx;
              const dxC = curX - cxW, dzC = curZ - czW;
              const d2 = dxC * dxC + dzC * dzC;
              if (d2 < minD2) {
                const spd = Math.hypot(vd[o + 4], vd[o + 5]);
                if (spd > maxSpd) maxSpd = spd;
                const d = Math.sqrt(d2);
                const pushD = minD + 0.025;
                if (d > 1e-4) {
                  curX = cxW + (dxC / d) * pushD;
                  curZ = czW + (dzC / d) * pushD;
                } else {
                  const penX = hl - Math.abs(lx), penZ = hw - Math.abs(lz);
                  // Prefer lateral ejection (away from vehicle centerline onto curb/side) unless near bumper
                  if (penZ <= penX + 0.45) {
                    const s = lz >= 0 ? 1 : -1;
                    curX = vpx + lx * hx - (s * (hw + pushD)) * hz;
                    curZ = vpz + lx * hz + (s * (hw + pushD)) * hx;
                  } else {
                    const s = lx >= 0 ? 1 : -1;
                    curX = vpx + (s * (hl + pushD)) * hx - lz * hz;
                    curZ = vpz + (s * (hl + pushD)) * hz + lz * hx;
                  }
                }
                any = true;
              }
            }
            vi = this._vehNext[vi];
          }
        }
      }
      if (!any) break;
      res.hit = true;
    }
    if (res.hit) {
      res.x = curX;
      res.z = curZ;
      res.pushX = curX - px;
      res.pushZ = curZ - pz;
      res.vehSpeed = maxSpd;
    }
    return res;
  }

  /**
   * Zero-GC static clearance probe (walls, trees, shrubs, planters, hedges, fences, props — excluding vehicles).
   * Used by gang lookahead corridor steering and tangential avoidance.
   */
  setNavSdf(sdf) {
    this.navSdf = sdf || null;
  }

  /**
   * Early-exit boolean static obstacle check (`clearance < threshold`).
   * Scans center cell first, prunes out-of-range neighbor cells mathematically, and returns on first hit!
   */
  isStaticBlocked(x, y, z, radius = 0.24, threshold = -0.06, yMin = NaN, yMax = NaN) {
    const hasBand = Number.isFinite(yMin) || Number.isFinite(yMax);
    const qMin = Number.isFinite(yMin) ? yMin : y;
    const qMax = Number.isFinite(yMax) ? yMax : y;
    const sdf = this.navSdf;
    if (sdf && y < 1.35 && (!hasBand || qMin <= 0.45)) {
      const sd = sdf.sampleDist(x, z);
      if (sd >= 0.65 || sd <= -0.65) {
        sdf.stats.fastHits++;
        return (sd - radius) < threshold;
      }
    }
    if (this.isInsideBuilding(x, y, z, qMin, qMax)) return true;
    const wLim = threshold + radius;
    const wLimPos = wLim > 0 ? wLim : 0;
    if (qMin < 1.35 && this._waterCircles.length > 0) {
      for (let i = 0; i < this._waterCircles.length; i++) {
        const c = this._waterCircles[i];
        const b = c[2] + 0.35 + wLim;
        if (b > 0) {
          const ddx = x - c[0], ddz = z - c[1];
          if (ddx * ddx + ddz * ddz < b * b) return true;
        }
      }
    }
    const cs = this.cellSize;
    const cx0 = Math.floor(x * this.invCell), cz0 = Math.floor(z * this.invCell);
    const lx = x - cx0 * cs, lz = z - cz0 * cs;
    const reach = wLimPos + this._maxCircleR + 0.15;
    const reach2 = reach * reach;
    const dxMin = lx < reach ? -1 : 0;
    const dxMax = (cs - lx) < reach ? 1 : 0;
    const dzMin = lz < reach ? -1 : 0;
    const dzMax = (cs - lz) < reach ? 1 : 0;
    const wLim2 = wLimPos * wLimPos;
    const wallAx = this.wallAx, wallAz = this.wallAz, wallBx = this.wallBx, wallBz = this.wallBz;
    const wallYMin = this.wallYMin, wallYMax = this.wallYMax;
    const circX = this.circX, circZ = this.circZ, circR = this.circR;
    const circYMin = this.circYMin, circYMax = this.circYMax;
    const capAx = this.capAx, capAz = this.capAz, capBx = this.capBx, capBz = this.capBz;
    const capR = this.capR, capYMin = this.capYMin, capYMax = this.capYMax;
    const mask = this.tableMask;
    for (let dx = dxMin; dx <= dxMax; dx++) {
      const ex = dx < 0 ? lx : (dx > 0 ? cs - lx : 0);
      const ex2 = ex * ex;
      for (let dz = dzMin; dz <= dzMax; dz++) {
        const ez = dz < 0 ? lz : (dz > 0 ? cs - lz : 0);
        if (dx !== 0 && dz !== 0 && (ex2 + ez * ez) > reach2) continue;
        const gcx = cx0 + dx, gcz = cz0 + dz;
        const gk = this._gridKey(gcx, gcz);
        if (wLim > 0) {
          const wList = this._wallGrid.get(gk);
          if (wList) {
            for (let i = 0; i < wList.length; i++) {
              const wi = wList[i];
              if (wallYMax[wi] < qMin || wallYMin[wi] > qMax) continue;
              const ax = wallAx[wi], az = wallAz[wi], sdx = wallBx[wi] - ax, sdz = wallBz[wi] - az;
              const l2 = sdx * sdx + sdz * sdz || 1;
              let t = ((x - ax) * sdx + (z - az) * sdz) / l2;
              if (t < 0) t = 0; else if (t > 1) t = 1;
              const px = x - (ax + sdx * t), pz = z - (az + sdz * t);
              if (px * px + pz * pz < wLim2) return true;
            }
          }
        }
        let ci = this._circHead[hash2i(gcx, gcz, mask)];
        while (ci >= 0) {
          const cr = circR[ci];
          if (cr > 0 && circYMax[ci] >= qMin && circYMin[ci] <= qMax) {
            const b = cr + wLim;
            if (b > 0) {
              const ddx = x - circX[ci], ddz = z - circZ[ci];
              if (ddx * ddx + ddz * ddz < b * b) return true;
            }
          }
          ci = this._circNext[ci];
        }
        const capList = this._capGrid.get(gk);
        if (capList) {
          for (let i = 0; i < capList.length; i++) {
            const ki = capList[i];
            const kr = capR[ki];
            if (kr <= 0 || capYMax[ki] < qMin || capYMin[ki] > qMax) continue;
            const b = kr + wLim;
            if (b <= 0) continue;
            const ax = capAx[ki], az = capAz[ki], sdx = capBx[ki] - ax, sdz = capBz[ki] - az;
            const l2 = sdx * sdx + sdz * sdz;
            let t = l2 > 1e-6 ? (((x - ax) * sdx + (z - az) * sdz) / l2) : 0;
            if (t < 0) t = 0; else if (t > 1) t = 1;
            const px = x - (ax + sdx * t), pz = z - (az + sdz * t);
            if (px * px + pz * pz < b * b) return true;
          }
        }
      }
    }
    return false;
  }

  measureStaticClearance(x, y, z, radius = 0.32, exemptX = NaN, exemptZ = NaN, exemptR = 0.78, yMin = NaN, yMax = NaN) {
    const hasExempt = Number.isFinite(exemptX) && Number.isFinite(exemptZ);
    const hasBand = Number.isFinite(yMin) || Number.isFinite(yMax);
    const qMin = Number.isFinite(yMin) ? yMin : y;
    const qMax = Number.isFinite(yMax) ? yMax : y;
    const sdf = this.navSdf;
    if (sdf && y < 1.35 && (!hasBand || qMin <= 0.45) && (!hasExempt || ((x - exemptX) * (x - exemptX) + (z - exemptZ) * (z - exemptZ) > (exemptR + 1.5) * (exemptR + 1.5)))) {
      const sd = sdf.sampleDist(x, z);
      if (sd >= 0.65 || sd <= -0.65) {
        sdf.stats.fastHits++;
        return sd - radius;
      }
      if (sdf.ready) sdf.stats.fallbacks++;
    }
    let minClear = Infinity;
    const exR2 = exemptR * exemptR;

    const inPoly = this.isInsideBuilding(x, y, z, qMin, qMax);
    if (inPoly) {
      let bestWallD2 = Infinity;
      const wallAx = this.wallAx, wallAz = this.wallAz, wallBx = this.wallBx, wallBz = this.wallBz;
      for (let wi = inPoly.wallStart; wi < inPoly.wallEnd; wi++) {
        const ax = wallAx[wi], az = wallAz[wi], sdx = wallBx[wi] - ax, sdz = wallBz[wi] - az;
        const l2 = sdx * sdx + sdz * sdz || 1;
        let t = ((x - ax) * sdx + (z - az) * sdz) / l2;
        if (t < 0) t = 0; else if (t > 1) t = 1;
        const px = x - (ax + sdx * t), pz = z - (az + sdz * t);
        const d2 = px * px + pz * pz;
        if (d2 < bestWallD2) bestWallD2 = d2;
      }
      minClear = -(Math.sqrt(bestWallD2) + radius);
      /* Inside building polygon: minClear is already < -radius; only deeper negative overlaps can beat it, skip distant cells below! */
    }
    if (qMin < 1.35 && this._waterCircles.length > 0) {
      for (let i = 0; i < this._waterCircles.length; i++) {
        const c = this._waterCircles[i];
        const pad = c[2] + 0.35 + radius;
        const ddx = x - c[0], ddz = z - c[1];
        const b = minClear + pad;
        if (b > 0) {
          const d2 = ddx * ddx + ddz * ddz;
          if (!Number.isFinite(b) || d2 < b * b) {
            const cl = Math.sqrt(d2) - pad;
            if (cl < minClear) minClear = cl;
          }
        }
      }
    }

    const cs = this.cellSize;
    const cx0 = Math.floor(x * this.invCell), cz0 = Math.floor(z * this.invCell);
    const lx = x - cx0 * cs, lz = z - cz0 * cs;
    const maxR = this._maxCircleR;
    const wallAx = this.wallAx, wallAz = this.wallAz, wallBx = this.wallBx, wallBz = this.wallBz;
    const wallYMin = this.wallYMin, wallYMax = this.wallYMax;
    const circX = this.circX, circZ = this.circZ, circR = this.circR;
    const circYMin = this.circYMin, circYMax = this.circYMax, circKind = this.circKind;
    const capAx = this.capAx, capAz = this.capAz, capBx = this.capBx, capBz = this.capBz;
    const capR = this.capR, capYMin = this.capYMin, capYMax = this.capYMax, capKind = this.capKind;
    const mask = this.tableMask;

    // Scan center cell FIRST (tightens minClear immediately so 6–8 neighbor cells get pruned away!)
    for (let oi = 0; oi < 9; oi++) {
      const dx = oi === 0 ? 0 : (oi <= 4 ? (oi === 1 ? -1 : oi === 2 ? 1 : 0) : (oi === 5 || oi === 7 ? -1 : 1));
      const dz = oi === 0 ? 0 : (oi <= 4 ? (oi === 3 ? -1 : oi === 4 ? 1 : 0) : (oi === 5 || oi === 6 ? -1 : 1));
      if (oi > 0 && Number.isFinite(minClear)) {
        const reach = minClear + radius + maxR;
        if (reach <= 0) break;
        const ex = dx < 0 ? lx : (dx > 0 ? cs - lx : 0);
        const ez = dz < 0 ? lz : (dz > 0 ? cs - lz : 0);
        if (ex * ex + ez * ez >= reach * reach) continue;
      }
      const gcx = cx0 + dx, gcz = cz0 + dz;
      const gk = this._gridKey(gcx, gcz);
      const wBound = minClear + radius;
      if (wBound > 0) {
        const wList = this._wallGrid.get(gk);
        if (wList) {
          let wB2 = Number.isFinite(wBound) ? (wBound * wBound) : Infinity;
          for (let i = 0; i < wList.length; i++) {
            const wi = wList[i];
            if (wallYMax[wi] < qMin || wallYMin[wi] > qMax) continue;
            const ax = wallAx[wi], az = wallAz[wi], sdx = wallBx[wi] - ax, sdz = wallBz[wi] - az;
            const l2 = sdx * sdx + sdz * sdz || 1;
            let t = ((x - ax) * sdx + (z - az) * sdz) / l2;
            if (t < 0) t = 0; else if (t > 1) t = 1;
            const px = x - (ax + sdx * t), pz = z - (az + sdz * t);
            const d2 = px * px + pz * pz;
            if (d2 < wB2) {
              const c = Math.sqrt(d2) - radius;
              if (c < minClear) {
                minClear = c;
                const nb = minClear + radius;
                wB2 = nb > 0 ? nb * nb : 0;
              }
            }
          }
        }
      }
      let ci = this._circHead[hash2i(gcx, gcz, mask)];
      while (ci >= 0) {
        const cr = circR[ci];
        if (cr > 0 && circYMax[ci] >= qMin && circYMin[ci] <= qMax) {
          const pad = cr + radius;
          const b = minClear + pad;
          if (b > 0) {
            const cx = circX[ci], cz = circZ[ci];
            const ddx = x - cx, ddz = z - cz;
            const d2 = ddx * ddx + ddz * ddz;
            if (!Number.isFinite(b) || d2 < b * b) {
              if (!(hasExempt && circKind[ci] === OBS_PROP && ((cx - exemptX) * (cx - exemptX) + (cz - exemptZ) * (cz - exemptZ)) <= exR2)) {
                const c = Math.sqrt(d2) - pad;
                if (c < minClear) minClear = c;
              }
            }
          }
        }
        ci = this._circNext[ci];
      }
      const capList = this._capGrid.get(gk);
      if (capList) {
        for (let i = 0; i < capList.length; i++) {
          const ki = capList[i];
          const kr = capR[ki];
          if (kr <= 0 || capYMax[ki] < qMin || capYMin[ki] > qMax) continue;
          const pad = kr + radius;
          const b = minClear + pad;
          if (b <= 0) continue;
          const ax = capAx[ki], az = capAz[ki], sdx = capBx[ki] - ax, sdz = capBz[ki] - az;
          const l2 = sdx * sdx + sdz * sdz;
          let t = l2 > 1e-6 ? (((x - ax) * sdx + (z - az) * sdz) / l2) : 0;
          if (t < 0) t = 0; else if (t > 1) t = 1;
          const px = x - (ax + sdx * t), pz = z - (az + sdz * t);
          const d2 = px * px + pz * pz;
          if (!Number.isFinite(b) || d2 < b * b) {
            if (hasExempt && capKind[ki] === OBS_PROP) {
              const te = l2 > 1e-6 ? clamp(((exemptX - ax) * sdx + (exemptZ - az) * sdz) / l2, 0, 1) : 0;
              const exDx = (ax + sdx * te) - exemptX, exDz = (az + sdz * te) - exemptZ;
              if (exDx * exDx + exDz * exDz <= exR2) continue;
            }
            const c = Math.sqrt(d2) - pad;
            if (c < minClear) minClear = c;
          }
        }
      }
    }
    return minClear;
  }

  /**
   * Zero-GC proactive lookahead & tangential obstacle steering (walls, trees, shrubs, planters, hedges, props).
   * Evaluates left vs right tangent clearance so walkers in narrow gangs dodge planters AWAY from building walls!
   */
  steerAroundStaticInto(out, px, py, pz, dirX, dirZ, lookaheadM = 2.6, rI = 0.32, exemptX = NaN, exemptZ = NaN, exemptR = 0.78, preferSide = 0, includeVehicles = true, yMin = NaN, yMax = NaN) {
    const res = out || { dirX, dirZ, blocked: false, clearSide: 0, hitKind: 0, bestClr: Infinity };
    const dl = Math.hypot(dirX, dirZ);
    if (dl < 1e-5) {
      res.dirX = 0; res.dirZ = 0; res.blocked = false; res.clearSide = 0; res.hitKind = 0; res.bestClr = Infinity;
      return res;
    }
    const ux = dirX / dl, uz = dirZ / dl;
    res.dirX = ux; res.dirZ = uz; res.blocked = false; res.clearSide = 0; res.hitKind = 0; res.bestClr = Infinity;

    const hasExempt = Number.isFinite(exemptX) && Number.isFinite(exemptZ);
    const hasBand = Number.isFinite(yMin) || Number.isFinite(yMax);
    const qMin = Number.isFinite(yMin) ? yMin : py;
    const qMax = Number.isFinite(yMax) ? yMax : py;
    const exR2 = exemptR * exemptR;
    const sdf = this.navSdf;
    const useSdf = Boolean(sdf && py < 1.35 && (!hasBand || qMin <= 0.45) && (!hasExempt || ((px - exemptX) * (px - exemptX) + (pz - exemptZ) * (pz - exemptZ) > (exemptR + 1.5) * (exemptR + 1.5))) && sdf.isTileReady(px, pz));
    if (useSdf) {
      const d0 = sdf.sampleDist(px, pz);
      const d1 = sdf.sampleDist(px + ux * (lookaheadM * 0.45), pz + uz * (lookaheadM * 0.45));
      const d2 = sdf.sampleDist(px + ux * (lookaheadM * 0.85), pz + uz * (lookaheadM * 0.85));
      const d3 = sdf.sampleDist(px + ux * lookaheadM, pz + uz * lookaheadM);
      if (d0 >= rI + 0.18 && d1 >= rI + 0.18 && d2 >= rI + 0.18 && d3 >= rI + 0.18) {
        sdf.stats.fastHits++;
        return includeVehicles ? this._applyVehicleSteerInto(res, px, py, pz, rI, lookaheadM, exemptX, exemptZ, exemptR, preferSide, yMin, yMax) : res;
      }
      if (d0 >= 0.65 && Number.isFinite(d1) && Number.isFinite(d2) && Number.isFinite(d3)) {
        const hitS = d1 < rI + 0.18 ? lookaheadM * 0.45 : (d2 < rI + 0.18 ? lookaheadM * 0.85 : lookaheadM);
        sdf.sampleSdfAndGradientInto(px + ux * hitS, py, pz + uz * hitS, _SDF_GRAD_TMP);
        const lx = -uz, lz = ux, rx = uz, rz = -ux;
        const probeD = Math.min(0.92, lookaheadM * 0.48);
        const normSideBias = (_SDF_GRAD_TMP.gx * lx + _SDF_GRAD_TMP.gz * lz) >= 0 ? 0.06 : -0.06;
        let bestScore = -1e9, bestDirX = ux, bestDirZ = uz, bestSide = 0, bestClr = -1e9;
        let allFinite = true;
        for (let k = 0; k < 24; k += 4) {
          const fw = _STEER_CANDS[k], sw = _STEER_CANDS[k + 1], sgn = _STEER_CANDS[k + 2], aBon = _STEER_CANDS[k + 3];
          const sx = sgn > 0 ? lx : rx, sz = sgn > 0 ? lz : rz;
          const dxC = ux * fw + sx * sw, dzC = uz * fw + sz * sw;
          const dLen = Math.hypot(dxC, dzC) || 1;
          const cx = dxC / dLen, cz = dzC / dLen;
          const sA = sdf.sampleDist(px + cx * probeD, pz + cz * probeD);
          const sB = sdf.sampleDist(px + cx * (probeD * 1.85), pz + cz * (probeD * 1.85));
          if (!Number.isFinite(sA) || !Number.isFinite(sB)) { allFinite = false; break; }
          const clr = sA - rI;
          const clrFar = sB - rI;
          const effClr = Math.min(clr, clrFar + 0.14);
          const hystBon = (preferSide !== 0 && sgn === preferSide && effClr > -0.05) ? 0.34 : 0;
          const sc = effClr + aBon + hystBon + (sgn > 0 ? normSideBias : -normSideBias);
          if (sc > bestScore) { bestScore = sc; bestDirX = cx; bestDirZ = cz; bestSide = sgn; bestClr = clr < clrFar ? clr : clrFar; }
        }
        if (allFinite) {
          sdf.stats.fastHits++;
          res.blocked = true;
          res.hitKind = OBS_WALL;
          res.clearSide = bestSide;
          res.bestClr = bestClr;
          res.dirX = bestDirX;
          res.dirZ = bestDirZ;
          return includeVehicles ? this._applyVehicleSteerInto(res, px, py, pz, rI, lookaheadM, exemptX, exemptZ, exemptR, preferSide, yMin, yMax) : res;
        }
      }
      sdf.stats.fallbacks++;
    }
    const invC = this.invCell;
    const mask = this.tableMask;
    const ex = px + ux * lookaheadM, ez = pz + uz * lookaheadM;
    const pad = rI + 1.3;
    const gx0 = Math.floor((Math.min(px, ex) - pad) * invC);
    const gx1 = Math.floor((Math.max(px, ex) + pad) * invC);
    const gz0 = Math.floor((Math.min(pz, ez) - pad) * invC);
    const gz1 = Math.floor((Math.max(pz, ez) + pad) * invC);

    const st = _STEER_SCRATCH;
    st.bestS = lookaheadM + 1;
    st.bestNx = 0; st.bestNz = 0; st.bestKind = 0;
    st.px = px; st.pz = pz; st.ux = ux; st.uz = uz;
    st.lookaheadM = lookaheadM; st.rI = rI; st.probeMargin = 0.14;

    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gz = gz0; gz <= gz1; gz++) {
        let ci = this._circHead[hash2i(gx, gz, mask)];
        while (ci >= 0) {
          const cr = this.circR[ci];
          if (cr > 0 && this.circYMax[ci] >= qMin && this.circYMin[ci] <= qMax) {
            const k = this.circKind[ci];
            if (!(hasExempt && k === OBS_PROP && ((this.circX[ci] - exemptX) ** 2 + (this.circZ[ci] - exemptZ) ** 2) <= exR2)) {
              _considerSteerPoint(this.circX[ci], this.circZ[ci], cr, k);
            }
          }
          ci = this._circNext[ci];
        }
        const gk = this._gridKey(gx, gz);
        const capList = this._capGrid.get(gk);
        if (capList) {
          for (let i = 0; i < capList.length; i++) {
            const ki = capList[i];
            const kr = this.capR[ki];
            if (kr <= 0 || this.capYMax[ki] < qMin || this.capYMin[ki] > qMax) continue;
            const ax = this.capAx[ki], az = this.capAz[ki], bx = this.capBx[ki], bz = this.capBz[ki];
            const sdx = bx - ax, sdz = bz - az, l2 = sdx * sdx + sdz * sdz;
            if (hasExempt && this.capKind[ki] === OBS_PROP) {
              const te = l2 > 1e-6 ? clamp(((exemptX - ax) * sdx + (exemptZ - az) * sdz) / l2, 0, 1) : 0;
              if (((ax + sdx * te) - exemptX) ** 2 + ((az + sdz * te) - exemptZ) ** 2 <= exR2) continue;
            }
            const midS = Math.min(lookaheadM * 0.5, 1.15);
            const mx = px + ux * midS, mz = pz + uz * midS;
            const tM = l2 > 1e-6 ? clamp(((mx - ax) * sdx + (mz - az) * sdz) / l2, 0, 1) : 0;
            _considerSteerPoint(ax + sdx * tM, az + sdz * tM, kr, this.capKind[ki]);
            if (l2 > 0.25) {
              _considerSteerPoint(ax, az, kr, this.capKind[ki]);
              _considerSteerPoint(bx, bz, kr, this.capKind[ki]);
            }
          }
        }
        const wList = this._wallGrid.get(gk);
        if (wList) {
          for (let i = 0; i < wList.length; i++) {
            const wi = wList[i];
            if (this.wallYMax[wi] < qMin || this.wallYMin[wi] > qMax) continue;
            const ax = this.wallAx[wi], az = this.wallAz[wi], bx = this.wallBx[wi], bz = this.wallBz[wi];
            const sdx = bx - ax, sdz = bz - az, l2 = sdx * sdx + sdz * sdz || 1;
            const midS = Math.min(lookaheadM * 0.55, 1.25);
            const mx = px + ux * midS, mz = pz + uz * midS;
            const t = clamp(((mx - ax) * sdx + (mz - az) * sdz) / l2, 0, 1);
            _considerSteerPoint(ax + sdx * t, az + sdz * t, 0.04, OBS_WALL);
          }
        }
      }
    }

    const bestKind = st.bestKind;
    if (bestKind === 0) {
      return includeVehicles ? this._applyVehicleSteerInto(res, px, py, pz, rI, lookaheadM, exemptX, exemptZ, exemptR, preferSide, yMin, yMax) : res;
    }

    // Evaluate 6 tangent weaves (±26°, ±52°, ±80°) with per-agent side-lock hysteresis (`preferSide`)
    // so walkers weave smoothly around gang planters AND never ping-pong against wide perpendicular walls!
    const lx = -uz, lz = ux;
    const rx = uz, rz = -ux;
    const probeD = Math.min(0.92, lookaheadM * 0.48);
    const normSideBias = (st.bestNx * lx + st.bestNz * lz) >= 0 ? 0.06 : -0.06;

    let bestScore = -1e9;
    let bestDirX = ux, bestDirZ = uz, bestSide = 0, bestClr = -1e9;
    for (let k = 0; k < 24; k += 4) {
      const fw = _STEER_CANDS[k], sw = _STEER_CANDS[k + 1], sgn = _STEER_CANDS[k + 2], aBon = _STEER_CANDS[k + 3];
      const sx = sgn > 0 ? lx : rx, sz = sgn > 0 ? lz : rz;
      const dxC = ux * fw + sx * sw, dzC = uz * fw + sz * sw;
      const dLen = Math.hypot(dxC, dzC) || 1;
      const cx = dxC / dLen, cz = dzC / dLen;
      const clr = this.measureStaticClearance(px + cx * probeD, py, pz + cz * probeD, rI, exemptX, exemptZ, exemptR, yMin, yMax);
      const clrFar = this.measureStaticClearance(px + cx * (probeD * 1.85), py, pz + cz * (probeD * 1.85), rI, exemptX, exemptZ, exemptR, yMin, yMax);
      const effClr = Math.min(clr, clrFar + 0.14);
      const hystBon = (preferSide !== 0 && sgn === preferSide && effClr > -0.05) ? 0.34 : 0;
      const sc = effClr + aBon + hystBon + (sgn > 0 ? normSideBias : -normSideBias);
      if (sc > bestScore) {
        bestScore = sc;
        bestDirX = cx; bestDirZ = cz; bestSide = sgn;
        bestClr = clr < clrFar ? clr : clrFar;
      }
    }

    res.blocked = true;
    res.hitKind = bestKind;
    res.clearSide = bestSide;
    res.bestClr = bestClr;
    res.dirX = bestDirX;
    res.dirZ = bestDirZ;
    return includeVehicles ? this._applyVehicleSteerInto(res, px, py, pz, rI, lookaheadM, exemptX, exemptZ, exemptR, preferSide, yMin, yMax) : res;
  }

  /**
   * Zero-GC bounded 19x19 local grid A* fallback (14.25 m window @ 0.75 m cells, <= 128 expansions).
   * Invoked only when the 10-angle ray fan is trapped (e.g. 10-14 m parked-car row, stopped traffic
   * + curb planter, tight alley). Queries static obstacles and live vehicles (ySlab = 1.65 m).
   */
  findLocalDetourInto(out, startX, py, startZ, goalX, goalZ, rI = 0.32, avoidFn = null, yMin = NaN, yMax = NaN) {
    const res = out || { found: false, wx: startX, wz: startZ, goalDist: Infinity, expanded: 0 };
    res.found = false;
    res.wx = startX;
    res.wz = startZ;
    res.goalDist = Infinity;
    res.expanded = 0;
    if (!Number.isFinite(startX) || !Number.isFinite(startZ) || !Number.isFinite(goalX) || !Number.isFinite(goalZ)) return res;

    let stamp = (_ldCurStamp + 1) | 0;
    if (stamp <= 0) { _ldStamp.fill(0); stamp = 1; }
    _ldCurStamp = stamp;

    const gGx = clamp(_LD_HALF + Math.round((goalX - startX) / _LD_CELL), 0, _LD_N - 1);
    const gGz = clamp(_LD_HALF + Math.round((goalZ - startZ) / _LD_CELL), 0, _LD_N - 1);
    const startIdx = _LD_HALF * _LD_N + _LD_HALF;
    const goalIdx = gGz * _LD_N + gGx;
    const startGoalD = Math.hypot(goalX - startX, goalZ - startZ);
    if (startIdx === goalIdx || startGoalD < 0.9) return res;

    const checkWalkable = (gx, gz) => {
      const idx = gz * _LD_N + gx;
      if (_ldStamp[idx] === stamp) return _ldState[idx] !== 3;
      const wx = startX + (gx - _LD_HALF) * _LD_CELL;
      const wz = startZ + (gz - _LD_HALF) * _LD_CELL;
      const blocked = (this.measureStaticClearance(wx, py, wz, rI, goalX, goalZ, 0.85, yMin, yMax) < 0.02)
        || (this.vehCount > 0 && this.measureVehicleClearance(wx, py, wz, rI + 0.08) < 0.08)
        || (avoidFn ? !!avoidFn(wx, wz) : false);
      if (blocked) {
        _ldStamp[idx] = stamp;
        _ldState[idx] = 3;
        return false;
      }
      return true;
    };

    _ldStamp[startIdx] = stamp;
    _ldState[startIdx] = 1;
    _ldG[startIdx] = 0;
    _ldF[startIdx] = Math.hypot(gGx - _LD_HALF, gGz - _LD_HALF);
    _ldParent[startIdx] = -1;
    let openN = 1;
    _ldOpen[0] = startIdx;

    let bestIdx = -1;
    let bestScore = startGoalD + 0.85;
    let reachedGoal = false;
    let expanded = 0;

    while (openN > 0 && expanded < 128) {
      let bestOi = 0;
      let bestF = _ldF[_ldOpen[0]];
      for (let oi = 1; oi < openN; oi++) {
        const f = _ldF[_ldOpen[oi]];
        if (f < bestF) { bestF = f; bestOi = oi; }
      }
      const cur = _ldOpen[bestOi];
      _ldOpen[bestOi] = _ldOpen[--openN];
      if (_ldState[cur] === 2) continue;
      _ldState[cur] = 2;
      expanded++;

      const cgx = cur % _LD_N;
      const cgz = (cur / _LD_N) | 0;
      if (cur === goalIdx) {
        bestIdx = cur;
        bestScore = Math.hypot(startX + (cgx - _LD_HALF) * _LD_CELL - goalX, startZ + (cgz - _LD_HALF) * _LD_CELL - goalZ);
        reachedGoal = true;
        break;
      }
      if (cur !== startIdx) {
        const wx = startX + (cgx - _LD_HALF) * _LD_CELL;
        const wz = startZ + (cgz - _LD_HALF) * _LD_CELL;
        const gd = Math.hypot(goalX - wx, goalZ - wz);
        const sd = Math.hypot(wx - startX, wz - startZ);
        if (sd >= 1.5 && gd + _ldG[cur] * 0.08 < bestScore) {
          bestScore = gd + _ldG[cur] * 0.08;
          bestIdx = cur;
        }
      }

      const curG = _ldG[cur];
      for (let d = 0; d < 8; d++) {
        const dx = _LD_DX[d], dz = _LD_DZ[d];
        const ngx = cgx + dx, ngz = cgz + dz;
        if (ngx < 0 || ngx >= _LD_N || ngz < 0 || ngz >= _LD_N) continue;
        if (d >= 4 && (!checkWalkable(cgx + dx, cgz) || !checkWalkable(cgx, cgz + dz))) continue;
        const nIdx = ngz * _LD_N + ngx;
        const seen = _ldStamp[nIdx] === stamp;
        if (seen && (_ldState[nIdx] === 2 || _ldState[nIdx] === 3)) continue;
        if (!seen && !checkWalkable(ngx, ngz)) continue;
        const ng = curG + _LD_COST[d];
        if (!seen || ng < _ldG[nIdx]) {
          _ldStamp[nIdx] = stamp;
          _ldState[nIdx] = 1;
          _ldG[nIdx] = ng;
          _ldF[nIdx] = ng + Math.hypot(gGx - ngx, gGz - ngz) * 1.15;
          _ldParent[nIdx] = cur;
          if (!seen && openN < _LD_SIZE) _ldOpen[openN++] = nIdx;
        }
      }
    }

    res.expanded = expanded;
    if (bestIdx < 0 || (!reachedGoal && bestScore >= startGoalD + 0.85)) return res;

    // Pick a smooth intermediate waypoint ~1.5..4.8 m from start along the reconstructed path
    let pick = bestIdx;
    let cur = bestIdx;
    let guard = 0;
    while (cur !== startIdx && cur >= 0 && guard++ < _LD_SIZE) {
      const gx = cur % _LD_N, gz = (cur / _LD_N) | 0;
      const wx = startX + (gx - _LD_HALF) * _LD_CELL;
      const wz = startZ + (gz - _LD_HALF) * _LD_CELL;
      const sd = Math.hypot(wx - startX, wz - startZ);
      if (sd <= 4.8 && sd >= 1.5) {
        const mx = (startX + wx) * 0.5, mz = (startZ + wz) * 0.5;
        const midOk = this.measureStaticClearance(mx, py, mz, rI, goalX, goalZ, 0.85, yMin, yMax) >= -0.02
          && (this.vehCount <= 0 || this.measureVehicleClearance(mx, py, mz, rI + 0.04) >= 0.0);
        if (midOk) { pick = cur; break; }
      }
      if (sd < 1.5 && _ldParent[cur] === startIdx) { pick = cur; break; }
      pick = cur;
      cur = _ldParent[cur];
    }

    const pgx = pick % _LD_N, pgz = (pick / _LD_N) | 0;
    res.found = true;
    res.wx = startX + (pgx - _LD_HALF) * _LD_CELL;
    res.wz = startZ + (pgz - _LD_HALF) * _LD_CELL;
    res.goalDist = Math.hypot(goalX - res.wx, goalZ - res.wz);
    return res;
  }

  /**
   * Zero-GC crosswalk detour planner around stopped vehicle(s) straddling a zebra crossing.
   * Prefers clearing behind the rear bumper (>= 1.15 m), checks front bumper if rear is blocked,
   * then scans +-3.5..12 m for a >= 0.85 m gap that is also safe from moving cross-traffic.
   */
  findCrosswalkBumperDetourInto(out, startX, startZ, endX, endZ, pedY = 0.24, rI = 0.34, walkSpeed = 1.35, safetyMarginSec = 0.65, gapHint = null) {
    const res = out || { found: false, latOff: 0, wp1X: startX, wp1Z: startZ, wp2X: endX, wp2Z: endZ, isRear: false };
    res.found = false;
    res.latOff = 0;
    res.wp1X = startX; res.wp1Z = startZ;
    res.wp2X = endX; res.wp2Z = endZ;
    res.isRear = false;

    const cwDx = endX - startX, cwDz = endZ - startZ;
    const cwLen = Math.hypot(cwDx, cwDz);
    if (cwLen < 0.8) return res;
    const cwUx = cwDx / cwLen, cwUz = cwDz / cwLen;
    // Matches trains-peds-life.js polyline lateral convention: +lat adds (cwUz, -cwUx)
    const perpX = cwUz, perpZ = -cwUx;
    const midX = (startX + endX) * 0.5, midZ = (startZ + endZ) * 0.5;

    let bestCost = 1e9;
    const tryOffset = (latOff, isRear, bonus = 0) => {
      if (!Number.isFinite(latOff) || Math.abs(latOff) > 12.5) return;
      const sx = startX + perpX * latOff, sz = startZ + perpZ * latOff;
      const ex = endX + perpX * latOff, ez = endZ + perpZ * latOff;
      // Verify curb entry/exit points aren't inside a building wall/planter
      if (this.measureStaticClearance(sx, pedY, sz, rI) < -0.05) return;
      if (this.measureStaticClearance(ex, pedY, ez, rI) < -0.05) return;
      // Verify full shifted crossing has >= 0.85 m vehicle clearance (rI + 0.14 on each side => >= 0.44 from OBB)
      const samples = Math.max(5, Math.min(11, Math.ceil(cwLen / 1.8) + 1));
      const padClr = Math.max(0.18, 0.44 - rI);
      for (let si = 0; si <= samples; si++) {
        const t = si / samples;
        const qx = sx + (ex - sx) * t, qz = sz + (ez - sz) * t;
        if (this.measureVehicleClearance(qx, pedY, qz, rI) < padClr) return;
        if (si > 0 && si < samples && this.measureStaticClearance(qx, pedY, qz, rI * 0.85) < -0.04) return;
      }
      // Ensure shifted crossing is safe against moving vehicles on parallel lanes
      evaluateCrosswalkSafeGapInto(_CW_DETOUR_GAP_TMP, {
        startX: sx, startZ: sz, endX: ex, endZ: ez,
        pedY, walkSpeed, pedRadius: rI, safetyMarginSec,
        vehBuf: this.vehData, vehCount: this.vehCount,
      });
      if (!_CW_DETOUR_GAP_TMP.movingSafe) return;
      const cost = Math.abs(latOff) + bonus;
      if (cost < bestCost) {
        bestCost = cost;
        res.found = true;
        res.latOff = latOff;
        res.wp1X = sx; res.wp1Z = sz;
        res.wp2X = ex; res.wp2Z = ez;
        res.isRear = isRear;
      }
    };

    const g = gapHint && gapHint.stoppedBlocker ? gapHint : null;
    if (g && g.blockerHl > 0.2) {
      const rx = g.blockerX - midX, rz = g.blockerZ - midZ;
      const align = g.blockerHx * perpX + g.blockerHz * perpZ;
      const bCenterLat = rx * perpX + rz * perpZ;
      const span = g.blockerHl * Math.abs(align) + g.blockerHw * Math.sqrt(Math.max(0, 1 - align * align));
      const clr = span + 1.25;
      const fwdSgn = align >= 0 ? 1 : -1;
      tryOffset(bCenterLat - fwdSgn * clr, true, -1.35);
      tryOffset(bCenterLat + fwdSgn * clr, false, -0.35);
    }

    const rearPrefSgn = (g && (g.blockerHx * perpX + g.blockerHz * perpZ) >= 0) ? -1 : 1;
    const scanOffs = _CW_SCAN_OFFS;
    for (let i = 0; i < scanOffs.length; i++) {
      const d = scanOffs[i];
      tryOffset(rearPrefSgn * d, true, -0.45);
      tryOffset(-rearPrefSgn * d, false, 0);
      if (res.found && bestCost <= d - 1.0) break;
    }
    return res;
  }

  /**
   * Zero-GC hard static obstacle ejection (buildings, trees, shrubs, planters, hedges, fences,
   * columns/piers, PKL carts, seats, bollards, disaster hazards) with selective target exemption.
   * NEVER skips OBS_WALL, OBS_TREE, or OBS_VEGETATION!
   */
  resolveStaticPoint(px, py, pz, rI = 0.32, out = null, skipProps = false, exemptX = NaN, exemptZ = NaN, exemptR = 0.78, yMin = NaN, yMax = NaN) {
    const res = out || { hit: false, x: px, z: pz, hitKind: 0 };
    res.hit = false;
    res.x = px;
    res.z = pz;
    res.hitKind = 0;
    let curX = px, curZ = pz;
    const invC = this.invCell;
    const mask = this.tableMask;
    const hasExempt = Number.isFinite(exemptX) && Number.isFinite(exemptZ);
    const hasBand = Number.isFinite(yMin) || Number.isFinite(yMax);
    const qMin = Number.isFinite(yMin) ? yMin : py;
    const qMax = Number.isFinite(yMax) ? yMax : py;
    const sdf = this.navSdf;
    if (sdf && py > -0.65 && py < 1.35 && (!hasBand || qMin <= 0.45) && (!hasExempt || ((px - exemptX) * (px - exemptX) + (pz - exemptZ) * (pz - exemptZ) > (exemptR + 1.5) * (exemptR + 1.5)))) {
      const sd = sdf.sampleDist(px, pz);
      if (sd >= rI + 0.12) {
        sdf.stats.fastHits++;
        return res;
      }
      if (sdf.ready) sdf.stats.fallbacks++;
    }
    const exR2 = exemptR * exemptR;

    for (let pass = 0; pass < 2; pass++) {
      let any = false;

      /* 0) Eject if inside any building polygon — prefer closest NON-PARTY wall whose exit is outside all adjacent buildings! */
      const inPoly = this.polys.length > 0 ? this.isInsideBuilding(curX, py, curZ, qMin, qMax) : null;
      if (inPoly) {
        let bestAnyD = Infinity, bestAnyX = curX, bestAnyZ = curZ;
        let bestExtD = Infinity, bestExtX = curX, bestExtZ = curZ;
        const pushM = rI + 0.03;
        for (let wi = inPoly.wallStart; wi < inPoly.wallEnd; wi++) {
          const ax = this.wallAx[wi], az = this.wallAz[wi], bx = this.wallBx[wi], bz = this.wallBz[wi];
          const sdx = bx - ax, sdz = bz - az, l2 = sdx * sdx + sdz * sdz || 1;
          const t = clamp(((curX - ax) * sdx + (curZ - az) * sdz) / l2, 0, 1);
          const qx = ax + sdx * t, qz = az + sdz * t;
          const d = Math.hypot(curX - qx, curZ - qz);
          const candX = qx + this.wallNx[wi] * pushM;
          const candZ = qz + this.wallNz[wi] * pushM;
          if (d < bestAnyD) { bestAnyD = d; bestAnyX = candX; bestAnyZ = candZ; }
          if (d < bestExtD && !this.isInsideBuilding(candX, py, candZ, qMin, qMax)) {
            bestExtD = d; bestExtX = candX; bestExtZ = candZ;
          }
        }
        curX = bestExtD < Infinity ? bestExtX : bestAnyX;
        curZ = bestExtD < Infinity ? bestExtZ : bestAnyZ;
        res.hitKind = OBS_WALL;
        any = true;
      }

      /* 0b) Eject if spawned or pushed inside a closed water circle (Bundaran HI pool) or fountain/pool basin */
      if (qMin < 1.35 && this._waterCircles.length > 0) {
        for (let i = 0; i < this._waterCircles.length; i++) {
          const c = this._waterCircles[i];
          const lim = c[2] + 0.38 + rI;
          const dx = curX - c[0], dz = curZ - c[1];
          const d2 = dx * dx + dz * dz;
          if (d2 < lim * lim) {
            const d = Math.sqrt(d2);
            const push = lim + 0.05;
            curX = c[0] + (d > 1e-4 ? (dx / d) * push : push);
            curZ = c[1] + (d > 1e-4 ? (dz / d) * push : 0);
            res.hitKind = OBS_WATER;
            any = true;
          }
        }
      }
      if (qMin < 1.35 && this._waterPolyGrid.size > 0 && (!this._bridgeDeckAt || !this._bridgeDeckAt(curX, curZ))) {
        const wgx = Math.floor(curX * this._waterInvCell), wgz = Math.floor(curZ * this._waterInvCell);
        const wPolys = this._waterPolyGrid.get(this._gridKey(wgx, wgz));
        if (wPolys) {
          for (let pi = 0; pi < wPolys.length; pi++) {
            const wp = wPolys[pi];
            if (!wp.isFountain || curX < wp.x0 || curX > wp.x1 || curZ < wp.z0 || curZ > wp.z1) continue;
            if (!this._pointInFlatPoly(curX, curZ, wp.pts, wp.count)) continue;
            let inHole = false;
            for (let hi = 0; hi < wp.holes.length; hi++) {
              if (this._pointInFlatPoly(curX, curZ, wp.holes[hi].pts, wp.holes[hi].count)) { inHole = true; break; }
            }
            if (inHole) continue;
            let bestWD = Infinity, bestWx = curX, bestWz = curZ;
            const n = wp.count, pts = wp.pts;
            for (let ei = 0; ei < n; ei++) {
              const ej = (ei + 1) % n;
              const ax = pts[ei * 2], az = pts[ei * 2 + 1], bx = pts[ej * 2], bz = pts[ej * 2 + 1];
              const sdx = bx - ax, sdz = bz - az, l2 = sdx * sdx + sdz * sdz || 1;
              const t = clamp(((curX - ax) * sdx + (curZ - az) * sdz) / l2, 0, 1);
              const qx = ax + sdx * t, qz = az + sdz * t;
              const d = Math.hypot(curX - qx, curZ - qz);
              if (d < bestWD) { bestWD = d; bestWx = qx; bestWz = qz; }
            }
            if (bestWD < Infinity) {
              const odx = bestWx - curX, odz = bestWz - curZ, ol = Math.hypot(odx, odz) || 1;
              const ext = rI + 0.42;
              curX = bestWx + (odx / ol) * ext;
              curZ = bestWz + (odz / ol) * ext;
              res.hitKind = OBS_WATER;
              any = true;
              break;
            }
          }
        }
      }

      const gx = Math.floor(curX * invC), gz = Math.floor(curZ * invC);

      /* 1) Static circles: tree trunks, shrubs, planters, bridge piers, bollards, PKL carts, benches/tables */
      for (let ox = -1; ox <= 1; ox++) {
        for (let oz = -1; oz <= 1; oz++) {
          let ci = this._circHead[hash2i(gx + ox, gz + oz, mask)];
          while (ci >= 0) {
            const cr = this.circR[ci];
            if (cr > 0 && this.circYMax[ci] >= qMin && this.circYMin[ci] <= qMax) {
              const k = this.circKind[ci];
              const isExemptProp = k === OBS_PROP && (skipProps || (hasExempt && ((this.circX[ci] - exemptX) ** 2 + (this.circZ[ci] - exemptZ) ** 2) <= exR2));
              if (!isExemptProp) {
                const dx = curX - this.circX[ci], dz = curZ - this.circZ[ci];
                const minD = cr + rI;
                const d2 = dx * dx + dz * dz;
                if (d2 < minD * minD) {
                  const d = Math.sqrt(d2);
                  const push = minD + 0.015;
                  if (d > 1e-4) {
                    curX = this.circX[ci] + (dx / d) * push;
                    curZ = this.circZ[ci] + (dz / d) * push;
                  } else {
                    curX += push;
                  }
                  res.hitKind = k;
                  any = true;
                }
              }
            }
            ci = this._circNext[ci];
          }
          /* 1b) Static oriented capsules: flowerPlanter, hedgeStrip, fences, gates, benches, parked cars/motos */
          const capList = this._capGrid.get(this._gridKey(gx + ox, gz + oz));
          if (capList) {
            for (let ki0 = 0; ki0 < capList.length; ki0++) {
              const ki = capList[ki0];
              const kr = this.capR[ki];
              if (kr <= 0 || this.capYMax[ki] < qMin || this.capYMin[ki] > qMax) continue;
              const k = this.capKind[ki];
              if (k === OBS_PROP && skipProps) continue;
              const ax = this.capAx[ki], az = this.capAz[ki], bx = this.capBx[ki], bz = this.capBz[ki];
              const abx = bx - ax, abz = bz - az, l2 = abx * abx + abz * abz;
              if (k === OBS_PROP && hasExempt) {
                const te = l2 > 1e-6 ? clamp(((exemptX - ax) * abx + (exemptZ - az) * abz) / l2, 0, 1) : 0;
                if (((ax + abx * te) - exemptX) ** 2 + ((az + abz * te) - exemptZ) ** 2 <= exR2) continue;
              }
              const t = l2 > 1e-6 ? clamp(((curX - ax) * abx + (curZ - az) * abz) / l2, 0, 1) : 0;
              const cx = ax + abx * t, cz = az + abz * t;
              const dx = curX - cx, dz = curZ - cz;
              const minD = kr + rI;
              const d2 = dx * dx + dz * dz;
              if (d2 < minD * minD) {
                const d = Math.sqrt(d2);
                const push = minD + 0.015;
                if (d > 1e-4) {
                  curX = cx + (dx / d) * push;
                  curZ = cz + (dz / d) * push;
                } else if (l2 > 1e-6) {
                  const invL = 1 / Math.sqrt(l2);
                  curX = cx - abz * invL * push;
                  curZ = cz + abx * invL * push;
                } else {
                  curX += push;
                }
                res.hitKind = k;
                any = true;
              }
            }
          }
        }
      }

      /* 2) Building walls & polygons */
      for (let ox = -1; ox <= 1; ox++) {
        for (let oz = -1; oz <= 1; oz++) {
          const walls = this._wallGrid.get(this._gridKey(gx + ox, gz + oz));
          if (!walls) continue;
          for (let wi = 0; wi < walls.length; wi++) {
            const id = walls[wi];
            if (this.wallYMax[id] < qMin || this.wallYMin[id] > qMax) continue;
            const ax = this.wallAx[id], az = this.wallAz[id];
            const bx = this.wallBx[id], bz = this.wallBz[id];
            const abx = bx - ax, abz = bz - az;
            const l2 = abx * abx + abz * abz;
            if (l2 < 1e-6) continue;
            const t = clamp(((curX - ax) * abx + (curZ - az) * abz) / l2, 0, 1);
            const cx = ax + abx * t, cz = az + abz * t;
            const dx = curX - cx, dz = curZ - cz;
            const d2 = dx * dx + dz * dz;
            if (d2 < rI * rI) {
              const d = Math.sqrt(d2);
              const nx = d > 1e-4 ? dx / d : this.wallNx[id];
              const nz = d > 1e-4 ? dz / d : this.wallNz[id];
              const push = rI + 0.02;
              curX = cx + nx * push;
              curZ = cz + nz * push;
              res.hitKind = OBS_WALL;
              any = true;
            }
          }
        }
      }

      /* 3) Dynamic disaster hazard circles & segments (craters, fires, rifts, fallen trees) */
      for (let i = 0; i < this.hazCircCount; i++) {
        if (Math.abs(py - this.hazCY[i]) > 2.8) continue;
        const dx = curX - this.hazCX[i], dz = curZ - this.hazCZ[i];
        const minD = this.hazCR[i] + rI;
        const d2 = dx * dx + dz * dz;
        if (d2 < minD * minD) {
          const d = Math.sqrt(d2);
          const push = minD + 0.02;
          curX = this.hazCX[i] + (d > 1e-4 ? (dx / d) * push : push);
          curZ = this.hazCZ[i] + (d > 1e-4 ? (dz / d) * push : 0);
          res.hitKind = this.hazCKind[i];
          any = true;
        }
      }
      for (let i = 0; i < this.hazSegCount; i++) {
        if (Math.abs(py - this.hazSY[i]) > 2.8) continue;
        const ax = this.hazSAx[i], az = this.hazSAz[i];
        const bx = this.hazSBx[i], bz = this.hazSBz[i];
        const abx = bx - ax, abz = bz - az;
        const l2 = abx * abx + abz * abz || 1;
        const t = clamp(((curX - ax) * abx + (curZ - az) * abz) / l2, 0, 1);
        const cx = ax + abx * t, cz = az + abz * t;
        const dx = curX - cx, dz = curZ - cz;
        const minD = this.hazSR[i] + rI;
        const d2 = dx * dx + dz * dz;
        if (d2 < minD * minD) {
          const d = Math.sqrt(d2);
          const push = minD + 0.02;
          curX = cx + (d > 1e-4 ? (dx / d) * push : push);
          curZ = cz + (d > 1e-4 ? (dz / d) * push : 0);
          res.hitKind = this.hazSKind[i];
          any = true;
        }
      }

      if (!any) break;
      res.hit = true;
    }
    if (res.hit) {
      res.x = curX;
      res.z = curZ;
    }
    return res;
  }
}

/* ============================================================================
   5. UNSIGNALIZED CROSSWALK SAFE GAP ACCEPTANCE (TTC > crossingTime + 1.5s)
   ============================================================================ */

/**
 * Zero-GC unsignalized crosswalk safe gap evaluator.
 * Computes exact oncoming vehicle Time-To-Collision (TTC) along every approaching lane
 * intersecting crosswalk `(startX, startZ) -> (endX, endZ)` and requires:
 *     `TTC > (crossingDist / walkSpeed) + safetyMarginSec` (default 1.5 s)
 * before stepping off the curb.
 */
const _CW_SCAN_OFFS = new Float32Array([2.2, 3.5, 5.0, 6.5, 8.0, 9.5, 11.0, 12.0]);
export function evaluateCrosswalkSafeGapInto(out, {
  startX, startZ, endX, endZ,
  pedY = 0.24,
  walkSpeed = 1.25,
  pedRadius = 0.34,
  safetyMarginSec = CROSSWALK_GAP_MARGIN_S,
  vehBuf = null,
  vehCount = 0,
  vehicles = null,
}) {
  const cwDx = endX - startX;
  const cwDz = endZ - startZ;
  const crossingDist = Math.hypot(cwDx, cwDz);
  const spd = Math.max(0.75, walkSpeed || 1.25);
  const crossingTime = crossingDist / spd;
  const requiredGapSec = crossingTime + safetyMarginSec;

  const cwLen = Math.max(0.1, crossingDist);
  const cwUx = cwDx / cwLen, cwUz = cwDz / cwLen;
  const midX = (startX + endX) * 0.5, midZ = (startZ + endZ) * 0.5;
  const maxCheckDist = Math.max(85, requiredGapSec * 30 + cwLen);

  let minTtc = Infinity;
  let minMovingTtc = Infinity;
  let blockingVehicleId = -1;
  let stoppedCount = 0;
  let bestStopD = Infinity;
  let blkX = 0, blkZ = 0, blkHx = 1, blkHz = 0, blkHl = 0, blkHw = 0;

  const testVehicle = (vid, vx, vy, vz, velX, velZ, hx, hz, halfLen, halfWid) => {
    if (Math.abs(vy - pedY) > 2.2) return;
    const dMid = Math.hypot(vx - midX, vz - midZ);
    if (dMid > maxCheckDist) return;

    const vSpd = Math.hypot(velX, velZ);
    // Direction of vehicle motion (or heading if slow/stopped on crosswalk)
    const dirX = vSpd > 0.2 ? (velX / vSpd) : hx;
    const dirZ = vSpd > 0.2 ? (velZ / vSpd) : hz;
    const perpX = -dirZ, perpZ = dirX;

    // Project both crosswalk endpoints into vehicle's forward/lateral frame
    const rx0 = startX - vx, rz0 = startZ - vz;
    const rx1 = endX - vx,   rz1 = endZ - vz;
    const a0 = rx0 * dirX + rz0 * dirZ, l0 = rx0 * perpX + rz0 * perpZ;
    const a1 = rx1 * dirX + rz1 * dirZ, l1 = rx1 * perpX + rz1 * perpZ;

    // Swept lane half-width including pedestrian radius + buffer
    const laneHalfW = halfWid + pedRadius + 0.65;
    const minL = Math.min(l0, l1), maxL = Math.max(l0, l1);
    if (maxL < -laneHalfW || minL > laneHalfW) return; // vehicle corridor misses crosswalk completely

    // Find longitudinal intersection span [alongMin, alongMax] where crosswalk crosses [-laneHalfW, +laneHalfW]
    let alongHit;
    if (Math.abs(l1 - l0) < 1e-4) {
      alongHit = Math.min(a0, a1);
    } else {
      const tA = clamp((-laneHalfW - l0) / (l1 - l0), 0, 1);
      const tB = clamp(( laneHalfW - l0) / (l1 - l0), 0, 1);
      alongHit = Math.min(a0 + (a1 - a0) * tA, a0 + (a1 - a0) * tB);
    }

    // Distance from front bumper to crosswalk impact zone
    const dFront = alongHit - (halfLen + pedRadius + 0.5);
    // Vehicle already overlapping the crosswalk right now
    if (alongHit >= -(halfLen + 0.6) && dFront <= 0.6) {
      minTtc = 0;
      blockingVehicleId = vid;
      if (vSpd < 0.4) {
        stoppedCount++;
        if (dMid < bestStopD) {
          bestStopD = dMid;
          blkX = vx; blkZ = vz; blkHx = hx; blkHz = hz; blkHl = halfLen; blkHw = halfWid;
        }
      } else {
        minMovingTtc = 0;
      }
      return;
    }
    // Approaching oncoming vehicle
    if (dFront > 0 && vSpd > 0.25) {
      const ttc = dFront / vSpd;
      if (ttc < minTtc) {
        minTtc = ttc;
        blockingVehicleId = vid;
      }
      if (vSpd >= 0.4 && ttc < minMovingTtc) minMovingTtc = ttc;
    }
    // Crosswalk direction unused warning avoidance (validate perpendicularity)
    void cwUx; void cwUz;
  };

  if (vehBuf && vehCount > 0) {
    for (let i = 0; i < vehCount; i++) {
      const o = i * VEH_STRIDE;
      testVehicle(vehBuf[o], vehBuf[o + 1], vehBuf[o + 2], vehBuf[o + 3],
        vehBuf[o + 4], vehBuf[o + 5], vehBuf[o + 6], vehBuf[o + 7], vehBuf[o + 8], vehBuf[o + 9]);
    }
  } else if (vehicles && vehicles.length) {
    for (let i = 0; i < vehicles.length; i++) {
      const v = vehicles[i];
      if (!v) continue;
      const hx = Number.isFinite(v.hx) ? v.hx : Math.cos(v.yaw || 0);
      const hz = Number.isFinite(v.hz) ? v.hz : -Math.sin(v.yaw || 0);
      testVehicle(v.id ?? v.uid ?? i, v.x, v.y ?? 0.24, v.z, v.vx ?? (hx * (v.v || 0)), v.vz ?? (hz * (v.v || 0)),
        hx, hz, v.halfLen ?? 2.3, v.halfWid ?? 0.95);
    }
  }

  out.safe = minTtc > requiredGapSec;
  out.movingSafe = minMovingTtc > requiredGapSec;
  out.stoppedBlocker = stoppedCount > 0;
  out.stoppedCount = stoppedCount;
  out.minTtc = minTtc;
  out.crossingTime = crossingTime;
  out.requiredGapSec = requiredGapSec;
  out.blockingVehicleId = out.safe ? -1 : blockingVehicleId;
  if (stoppedCount > 0) {
    out.blockerX = blkX; out.blockerZ = blkZ;
    out.blockerHx = blkHx; out.blockerHz = blkHz;
    out.blockerHl = blkHl; out.blockerHw = blkHw;
  } else {
    out.blockerHl = 0; out.blockerHw = 0;
  }
  return out;
}

export function evaluateCrosswalkSafeGap(params) {
  return evaluateCrosswalkSafeGapInto({
    safe: true, minTtc: Infinity, crossingTime: 0, requiredGapSec: 0, blockingVehicleId: -1,
  }, params);
}

/* ============================================================================
   6. BACKEND A: ZERO-DEPENDENCY TYPEDARRAY 2.5D ORCA SOLVER
   ============================================================================ */

const MAX_ORCA_LINES = 64;
const MAX_NEIGHBORS  = 12;

export class Orca25DBackend {
  constructor(opts = {}) {
    this.id = NAV_BACKEND_ORCA;
    this.maxAgents = Math.max(64, opts.maxAgents ?? 1024);
    this.neighborDist = opts.neighborDist ?? 4.2;
    this.timeHorizon = opts.timeHorizon ?? 2.0;
    this.timeHorizonObs = opts.timeHorizonObs ?? 1.1;
    this.timeHorizonVeh = opts.timeHorizonVeh ?? 1.8;

    // SoA agent state
    this.count = 0;
    this.posX = new Float32Array(this.maxAgents);
    this.posY = new Float32Array(this.maxAgents);
    this.posZ = new Float32Array(this.maxAgents);
    this.velX = new Float32Array(this.maxAgents);
    this.velZ = new Float32Array(this.maxAgents);
    this.prefVx = new Float32Array(this.maxAgents);
    this.prefVz = new Float32Array(this.maxAgents);
    this.radius = new Float32Array(this.maxAgents);
    this.maxSpeed = new Float32Array(this.maxAgents);
    this.flags = new Uint16Array(this.maxAgents);
    this.outVx = new Float32Array(this.maxAgents);
    this.outVz = new Float32Array(this.maxAgents);
    this.outPeerBlock = new Uint8Array(this.maxAgents);
    this.outPeerSide = new Int8Array(this.maxAgents);

    // 4 m spatial hash grid for O(1) neighbor search
    this._invCell = 1 / 4.0;
    this._tableSize = 2048;
    this._tableMask = this._tableSize - 1;
    this._head = new Int32Array(this._tableSize).fill(-1);
    this._next = new Int32Array(this.maxAgents);

    // Pre-allocated ORCA LP scratch arrays (zero GC per tick!)
    this._lines = new Float32Array(MAX_ORCA_LINES * 4);       // [ptX, ptZ, dirX, dirZ]
    this._projLines = new Float32Array(MAX_ORCA_LINES * 4);
    this._nbIdx = new Int32Array(MAX_NEIGHBORS);
    this._nbD2 = new Float32Array(MAX_NEIGHBORS);
    this._lpRes = new Float32Array(2);
    this._nearObs = new Uint8Array(this.maxAgents);
    this._touched = new Uint8Array(this.maxAgents);
    this._wallStamp = new Int32Array(2048);
    this._capStamp = new Int32Array(1024);
    this._vehStamp = new Int32Array(512);
    this._stamp = 0;
    this._hazOut = {
      blocked: false, severity: 0, waterDepth: 0, waterVx: 0, waterVz: 0,
      fireHeat: 0, windX: 0, windZ: 0, sourceX: 0, sourceZ: 0,
    };

    this.obstacles = null;
    this.lastStepMs = 0;
    this.totalSteps = 0;
  }

  init({ obstacles } = {}) {
    this.obstacles = obstacles || new ObstacleWorldIndex(16);
  }

  /** Copy SoA agent buffers into the solver (supports both direct SoA and flat packed Float32Array). */
  setAgents(soa) {
    const n = Math.min(this.maxAgents, soa.count | 0);
    this.count = n;
    if (n <= 0) return;
    this.posX.set(soa.posX.subarray(0, n));
    this.posY.set(soa.posY.subarray(0, n));
    this.posZ.set(soa.posZ.subarray(0, n));
    this.velX.set(soa.velX.subarray(0, n));
    this.velZ.set(soa.velZ.subarray(0, n));
    this.prefVx.set(soa.prefVx.subarray(0, n));
    this.prefVz.set(soa.prefVz.subarray(0, n));
    if (soa.radius) this.radius.set(soa.radius.subarray(0, n));
    else this.radius.fill(0.34, 0, n);
    if (soa.maxSpeed) this.maxSpeed.set(soa.maxSpeed.subarray(0, n));
    else this.maxSpeed.fill(1.85, 0, n);
    if (soa.flags) this.flags.set(soa.flags.subarray(0, n));
    else this.flags.fill(AGENT_FLAG_ACTIVE, 0, n);
  }

  /* Push a static/immovable half-plane: dot(v, outwardNormal) >= minNormalVel */
  _pushNormalPlane(lines, nLines, nx, nz, minNormalVel) {
    if (nLines >= MAX_ORCA_LINES) return nLines;
    const o = nLines * 4;
    lines[o]     = nx * minNormalVel;
    lines[o + 1] = nz * minNormalVel;
    lines[o + 2] = nz;
    lines[o + 3] = -nx;
    return nLines + 1;
  }

  /* 1D linear program along constraint line `lineNo` subject to lines `0..lineNo-1` and `|v| <= maxSpd` */
  _linearProgram1(lines, lineNo, maxSpd, optX, optZ, dirOpt, res) {
    const o = lineNo * 4;
    const pX = lines[o], pZ = lines[o + 1], dX = lines[o + 2], dZ = lines[o + 3];
    const dotP = pX * dX + pZ * dZ;
    const disc = dotP * dotP + maxSpd * maxSpd - (pX * pX + pZ * pZ);
    if (disc < 0) return false;

    const sqrtDisc = Math.sqrt(disc);
    let tLeft = -dotP - sqrtDisc;
    let tRight = -dotP + sqrtDisc;

    for (let i = 0; i < lineNo; i++) {
      const oi = i * 4;
      const num = det2(lines[oi + 2], lines[oi + 3], pX - lines[oi], pZ - lines[oi + 1]);
      const den = det2(dX, dZ, lines[oi + 2], lines[oi + 3]);
      if (Math.abs(den) <= EPS) {
        if (num < 0) return false;
        continue;
      }
      const t = num / den;
      if (den >= 0) tRight = Math.min(tRight, t);
      else tLeft = Math.max(tLeft, t);
      if (tLeft > tRight) return false;
    }

    let t;
    if (dirOpt) {
      t = (optX * dX + optZ * dZ) > 0 ? tRight : tLeft;
    } else {
      t = clamp((optX - pX) * dX + (optZ - pZ) * dZ, tLeft, tRight);
    }
    res[0] = pX + t * dX;
    res[1] = pZ + t * dZ;
    return true;
  }

  /* 2D linear program minimizing |v - opt|^2 subject to `lines[0..nLines-1]` and `|v| <= maxSpd` */
  _linearProgram2(lines, nLines, maxSpd, optX, optZ, dirOpt, res) {
    if (dirOpt) {
      res[0] = optX * maxSpd;
      res[1] = optZ * maxSpd;
    } else if (optX * optX + optZ * optZ > maxSpd * maxSpd) {
      const inv = maxSpd / Math.sqrt(optX * optX + optZ * optZ);
      res[0] = optX * inv;
      res[1] = optZ * inv;
    } else {
      res[0] = optX;
      res[1] = optZ;
    }

    for (let i = 0; i < nLines; i++) {
      const o = i * 4;
      if (det2(lines[o + 2], lines[o + 3], res[0] - lines[o], res[1] - lines[o + 1]) < 0) {
        const tmpX = res[0], tmpZ = res[1];
        if (!this._linearProgram1(lines, i, maxSpd, optX, optZ, dirOpt, res)) {
          res[0] = tmpX; res[1] = tmpZ;
          return i;
        }
      }
    }
    return nLines;
  }

  /* Infeasible-LP fallback: strictly preserves `0..numObsLines-1` obstacles, minimizes peer penetration */
  _linearProgram3(lines, nLines, numObsLines, beginLine, maxSpd, res) {
    let distance = 0;
    const proj = this._projLines;

    for (let i = beginLine; i < nLines; i++) {
      const oi = i * 4;
      const violation = det2(lines[oi + 2], lines[oi + 3], lines[oi] - res[0], lines[oi + 1] - res[1]);
      if (violation > distance) {
        // Copy immutable obstacle half-planes first
        for (let k = 0; k < numObsLines * 4; k++) proj[k] = lines[k];
        let pCount = numObsLines;

        for (let j = numObsLines; j < i && pCount < MAX_ORCA_LINES; j++) {
          const oj = j * 4;
          const d = det2(lines[oi + 2], lines[oi + 3], lines[oj + 2], lines[oj + 3]);
          let lpX, lpZ;
          if (Math.abs(d) <= EPS) {
            if (lines[oi + 2] * lines[oj + 2] + lines[oi + 3] * lines[oj + 3] > 0) continue;
            lpX = 0.5 * (lines[oi] + lines[oj]);
            lpZ = 0.5 * (lines[oi + 1] + lines[oj + 1]);
          } else {
            const s = det2(lines[oj + 2], lines[oj + 3], lines[oi] - lines[oj], lines[oi + 1] - lines[oj + 1]) / d;
            lpX = lines[oi] + s * lines[oi + 2];
            lpZ = lines[oi + 1] + s * lines[oi + 3];
          }
          const dx = lines[oj + 2] - lines[oi + 2];
          const dz = lines[oj + 3] - lines[oi + 3];
          const dl = Math.hypot(dx, dz);
          if (dl <= EPS) continue;
          const po = pCount * 4;
          proj[po] = lpX; proj[po + 1] = lpZ;
          proj[po + 2] = dx / dl; proj[po + 3] = dz / dl;
          pCount++;
        }

        const prevX = res[0], prevZ = res[1];
        if (this._linearProgram2(proj, pCount, maxSpd, -lines[oi + 3], lines[oi + 2], true, res) < pCount) {
          res[0] = prevX; res[1] = prevZ;
        }
        distance = det2(lines[oi + 2], lines[oi + 3], lines[oi] - res[0], lines[oi + 1] - res[1]);
      }
    }
  }

  /**
   * Run one complete 2.5D ORCA velocity solve + optional position integration with exact
   * zero-penetration obstacle projection. Returns `{ stepMs, penetrationsResolved }`.
   */
  step(dt, integrate = true) {
    const t0 = performance.now();
    const safeDt = clamp(dt || 0.05, 1e-3, 0.25);
    const invDt = 1 / safeDt;
    const invTau = 1 / this.timeHorizon;
    const invTauObs = 1 / this.timeHorizonObs;
    const invTauVeh = 1 / this.timeHorizonVeh;
    const N = this.count;
    const obs = this.obstacles;

    const posX = this.posX, posY = this.posY, posZ = this.posZ;
    const velX = this.velX, velZ = this.velZ;
    const prefVx = this.prefVx, prefVz = this.prefVz;
    const radius = this.radius, maxSpeed = this.maxSpeed, flags = this.flags;
    const outVx = this.outVx, outVz = this.outVz;
    const outPeerBlock = this.outPeerBlock, outPeerSide = this.outPeerSide;
    const head = this._head, next = this._next;
    const invCell = this._invCell;

    // 1) Rebuild 4 m agent spatial hash grid
    head.fill(-1);
    const mask = this._tableMask;
    for (let i = 0; i < N; i++) {
      if ((flags[i] & AGENT_FLAG_ACTIVE) === 0) continue;
      const h = hash2i(Math.floor(posX[i] * invCell), Math.floor(posZ[i] * invCell), mask);
      next[i] = head[h];
      head[h] = i;
    }

    const lines = this._lines;
    const nbIdx = this._nbIdx;
    const nbD2 = this._nbD2;
    const res = this._lpRes;
    const nearObs = this._nearObs;
    const nbDist = this.neighborDist;
    const nbDist2 = nbDist * nbDist;

    let wallStamp = this._wallStamp;
    let capStamp = this._capStamp;
    let vehStamp = this._vehStamp;
    if (obs) {
      if (obs.wallCount > wallStamp.length) {
        wallStamp = new Int32Array(Math.max(wallStamp.length * 2, obs.wallCount));
        this._wallStamp = wallStamp;
      }
      if (obs.capCount > capStamp.length) {
        capStamp = new Int32Array(Math.max(capStamp.length * 2, obs.capCount));
        this._capStamp = capStamp;
      }
      if (obs.vehCount > vehStamp.length) {
        vehStamp = new Int32Array(Math.max(vehStamp.length * 2, obs.vehCount));
        this._vehStamp = vehStamp;
      }
    }
    const wallAx = obs?.wallAx, wallAz = obs?.wallAz, wallBx = obs?.wallBx, wallBz = obs?.wallBz;
    const wallNx = obs?.wallNx, wallNz = obs?.wallNz, wallYMin = obs?.wallYMin, wallYMax = obs?.wallYMax;
    const circX = obs?.circX, circZ = obs?.circZ, circR = obs?.circR, circYMin = obs?.circYMin, circYMax = obs?.circYMax;
    const circHead = obs?._circHead, circNext = obs?._circNext;
    const capAx = obs?.capAx, capAz = obs?.capAz, capBx = obs?.capBx, capBz = obs?.capBz, capR = obs?.capR;
    const capYMin = obs?.capYMin, capYMax = obs?.capYMax, capGrid = obs?._capGrid;
    const wallGrid = obs?._wallGrid;

    // 2) Solve 2.5D ORCA for each active agent
    for (let i = 0; i < N; i++) {
      const fl = flags[i];
      if ((fl & AGENT_FLAG_ACTIVE) === 0 || (fl & (AGENT_FLAG_INCAPACITATED | AGENT_FLAG_WAITING_GAP)) !== 0) {
        outVx[i] = 0;
        outVz[i] = 0;
        outPeerBlock[i] = 0;
        outPeerSide[i] = 0;
        nearObs[i] = 0;
        continue;
      }

      const px = posX[i], py = posY[i], pz = posZ[i];
      const vx = velX[i], vz = velZ[i];
      const rI = radius[i] || 0.34;
      const mSpd = maxSpeed[i] || 1.85;
      const isElev = (fl & AGENT_FLAG_ELEVATED) !== 0;
      let nLines = 0;
      let hasNearObs = 0;

      // 2a) Static & Disaster Obstacle Half-Planes (tight AABB cell ranges + per-agent stamp dedup)
      if (obs) {
        let stamp = (this._stamp + 1) | 0;
        if (stamp <= 0) { wallStamp.fill(0); capStamp.fill(0); vehStamp.fill(0); stamp = 1; }
        this._stamp = stamp;

        if (obs.polys.length > 0 && obs.isInsideBuilding(px, py, pz)) hasNearObs = 1;
        const obsHorizon = 3.0;
        const obsHorizon2 = obsHorizon * obsHorizon;
        const oInv = obs.invCell;
        const wx0 = Math.floor((px - obsHorizon) * oInv);
        const wx1 = Math.floor((px + obsHorizon) * oInv);
        const wz0 = Math.floor((pz - obsHorizon) * oInv);
        const wz1 = Math.floor((pz + obsHorizon) * oInv);

        // Wall segments (building footprints) & tree trunks/props
        const oMask = obs.tableMask;
        for (let gx = wx0; gx <= wx1; gx++) {
          for (let gz = wz0; gz <= wz1; gz++) {
            const wList = wallGrid.get(((gx + 4096) << 13) | (gz + 4096));
            if (wList) {
              for (let k = 0; k < wList.length && nLines < 24; k++) {
                const wi = wList[k];
                if (wallStamp[wi] === stamp) continue;
                wallStamp[wi] = stamp;
                if (py < wallYMin[wi] || py > wallYMax[wi]) continue;
                const ax = wallAx[wi], az = wallAz[wi], bx = wallBx[wi], bz = wallBz[wi];
                const sdx = bx - ax, sdz = bz - az, l2 = sdx * sdx + sdz * sdz || 1;
                const t = clamp(((px - ax) * sdx + (pz - az) * sdz) / l2, 0, 1);
                const rx = px - (ax + sdx * t), rz = pz - (az + sdz * t);
                const d2 = rx * rx + rz * rz;
                if (d2 > obsHorizon2) continue;
                const d = Math.sqrt(d2);
                if (d < rI + 1.0) hasNearObs = 1;
                const nx = d > 1e-4 ? (rx / d) : wallNx[wi];
                const nz = d > 1e-4 ? (rz / d) : wallNz[wi];
                const gap = d - (rI + 0.03);
                const minVn = gap <= 0.01 ? ((0.02 - gap) * invDt) : (-gap * invTauObs);
                nLines = this._pushNormalPlane(lines, nLines, nx, nz, minVn);
              }
            }
            let ci = circHead[hash2i(gx, gz, oMask)];
            while (ci >= 0 && nLines < 32) {
              const cr = circR[ci];
              if (cr > 0 && py >= circYMin[ci] && py <= circYMax[ci] && !(isElev && circYMin[ci] < -0.05 && circYMax[ci] <= py + 0.65 && py >= 1.0)) {
                const rx = px - circX[ci], rz = pz - circZ[ci];
                const combR = rI + cr + 0.03;
                const maxD = combR + 2.2;
                const d2 = rx * rx + rz * rz;
                if (d2 < maxD * maxD) {
                  const d = Math.sqrt(d2);
                  if (d < combR + 0.9) hasNearObs = 1;
                  const nx = d > 1e-4 ? (rx / d) : Math.cos(i * 2.39996);
                  const nz = d > 1e-4 ? (rz / d) : Math.sin(i * 2.39996);
                  const gap = d - combR;
                  const minVn = gap <= 0.01 ? ((0.02 - gap) * invDt) : (-gap * invTauObs);
                  nLines = this._pushNormalPlane(lines, nLines, nx, nz, minVn);
                }
              }
              ci = circNext[ci];
            }
            const cList = capGrid?.get(((gx + 4096) << 13) | (gz + 4096));
            if (cList) {
              for (let k = 0; k < cList.length && nLines < 38; k++) {
                const ki = cList[k];
                if (capStamp[ki] === stamp) continue;
                capStamp[ki] = stamp;
                const kr = capR[ki];
                if (kr <= 0 || py < capYMin[ki] || py > capYMax[ki] || (isElev && capYMin[ki] < -0.05 && capYMax[ki] <= py + 0.65 && py >= 1.0)) continue;
                const ax = capAx[ki], az = capAz[ki], bx = capBx[ki], bz = capBz[ki];
                const sdx = bx - ax, sdz = bz - az, l2 = sdx * sdx + sdz * sdz;
                const t = l2 > 1e-6 ? clamp(((px - ax) * sdx + (pz - az) * sdz) / l2, 0, 1) : 0;
                const rx = px - (ax + sdx * t), rz = pz - (az + sdz * t);
                const combR = rI + kr + 0.03;
                const maxD = combR + 2.2;
                const d2 = rx * rx + rz * rz;
                if (d2 < maxD * maxD) {
                  const d = Math.sqrt(d2);
                  if (d < combR + 0.9) hasNearObs = 1;
                  const nx = d > 1e-4 ? (rx / d) : (l2 > 1e-6 ? -sdz / Math.sqrt(l2) : 1);
                  const nz = d > 1e-4 ? (rz / d) : (l2 > 1e-6 ? sdx / Math.sqrt(l2) : 0);
                  const gap = d - combR;
                  const minVn = gap <= 0.01 ? ((0.02 - gap) * invDt) : (-gap * invTauObs);
                  nLines = this._pushNormalPlane(lines, nLines, nx, nz, minVn);
                }
              }
            }
          }
        }

        // Disaster hazards: craters, fires, wrecks (circles)
        for (let hi = 0; hi < obs.hazCircCount && nLines < 40; hi++) {
          if (Math.abs(obs.hazCY[hi] - py) > 3.0) continue;
          const rx = px - obs.hazCX[hi], rz = pz - obs.hazCZ[hi];
          const combR = rI + obs.hazCR[hi] + 0.08;
          const maxD = combR + 3.6;
          const d2 = rx * rx + rz * rz;
          if (d2 >= maxD * maxD) continue;
          const d = Math.sqrt(d2);
          if (d < combR + 1.0) hasNearObs = 1;
          const nx = d > 1e-4 ? (rx / d) : 1;
          const nz = d > 1e-4 ? (rz / d) : 0;
          const gap = d - combR;
          const minVn = gap <= 0.02 ? ((0.04 - gap) * invDt) : (-gap * invTauObs);
          nLines = this._pushNormalPlane(lines, nLines, nx, nz, minVn);
        }

        // Disaster hazards: rifts & fallen trees (capsules)
        for (let hi = 0; hi < obs.hazSegCount && nLines < 44; hi++) {
          if (Math.abs(obs.hazSY[hi] - py) > 3.0) continue;
          const ax = obs.hazSAx[hi], az = obs.hazSAz[hi], bx = obs.hazSBx[hi], bz = obs.hazSBz[hi];
          const sdx = bx - ax, sdz = bz - az, l2 = sdx * sdx + sdz * sdz || 1;
          const t = clamp(((px - ax) * sdx + (pz - az) * sdz) / l2, 0, 1);
          const rx = px - (ax + sdx * t), rz = pz - (az + sdz * t);
          const combR = rI + obs.hazSR[hi] + 0.06;
          const maxD = combR + 3.2;
          const d2 = rx * rx + rz * rz;
          if (d2 >= maxD * maxD) continue;
          const d = Math.sqrt(d2);
          if (d < combR + 1.0) hasNearObs = 1;
          const nx = d > 1e-4 ? (rx / d) : -sdz / Math.sqrt(l2);
          const nz = d > 1e-4 ? (rz / d) : sdx / Math.sqrt(l2);
          const gap = d - combR;
          const minVn = gap <= 0.02 ? ((0.04 - gap) * invDt) : (-gap * invTauObs);
          nLines = this._pushNormalPlane(lines, nLines, nx, nz, minVn);
        }

        // Dynamic live vehicles (full pedestrian responsibility = 1.0, tight cell range + stamp dedup)
        if (obs.vehCount > 0) {
          const vInv = obs._vehInvCell;
          const vx0 = Math.floor((px - 10.5) * vInv), vx1 = Math.floor((px + 10.5) * vInv);
          const vz0 = Math.floor((pz - 10.5) * vInv), vz1 = Math.floor((pz + 10.5) * vInv);
          const vMask = obs._vehTableSize - 1;
          const vd = obs.vehData;
          const vHead = obs._vehHead, vNext = obs._vehNext;
          for (let gx = vx0; gx <= vx1; gx++) {
            for (let gz = vz0; gz <= vz1; gz++) {
              let vi = vHead[hash2i(gx, gz, vMask)];
              while (vi >= 0 && nLines < 50) {
                if (vehStamp[vi] !== stamp) {
                  vehStamp[vi] = stamp;
                  const o = vi * VEH_STRIDE;
                  const vdy = py - vd[o + 2];
                  if (Math.abs(vdy) < PED_VERTICAL_SLAB_M && !(isElev && vdy >= 0.45)) {
                    const vpx = vd[o + 1], vpz = vd[o + 3];
                    const hl = vd[o + 8], hw = vd[o + 9];
                    const rx = px - vpx, rz = pz - vpz;
                    const cutR = hl + 7.5;
                    if (rx * rx + rz * rz < cutR * cutR) {
                      const vvx = vd[o + 4], vvz = vd[o + 5];
                      const hx = vd[o + 6], hz = vd[o + 7];
                      const lx = rx * hx + rz * hz;
                      const lz = -rx * hz + rz * hx;
                      const clx = clamp(lx, -hl, hl);
                      const clz = clamp(lz, -hw, hw);
                      const cxW = vpx + clx * hx - clz * hz;
                      const czW = vpz + clx * hz + clz * hx;
                      const dxC = px - cxW, dzC = pz - czW;
                      const d = Math.sqrt(dxC * dxC + dzC * dzC);
                      if (d < rI + 1.2) hasNearObs = 1;
                      const nx = d > 1e-4 ? (dxC / d) : (-hz);
                      const nz = d > 1e-4 ? (dzC / d) : hx;
                      const gap = d - (rI + 0.14);
                      const vehVn = vvx * nx + vvz * nz;
                      const minVn = gap <= 0.02
                        ? Math.max(vehVn, 0) + (0.04 - gap) * invDt
                        : vehVn - gap * invTauVeh;
                      nLines = this._pushNormalPlane(lines, nLines, nx, nz, minVn);
                    }
                  }
                }
                vi = vNext[vi];
              }
            }
          }
        }
      }
      nearObs[i] = hasNearObs;

      const numObsLines = nLines;

      // 2b) Gather up to MAX_NEIGHBORS closest same-layer peer pedestrians (tight AABB cell span!)
      let nbCount = 0;
      const nx0 = Math.floor((px - nbDist) * invCell);
      const nx1 = Math.floor((px + nbDist) * invCell);
      const nz0 = Math.floor((pz - nbDist) * invCell);
      const nz1 = Math.floor((pz + nbDist) * invCell);
      for (let gx = nx0; gx <= nx1; gx++) {
        for (let gz = nz0; gz <= nz1; gz++) {
          let j = head[hash2i(gx, gz, mask)];
          while (j >= 0) {
            if (j !== i && Math.abs(posY[j] - py) < PED_VERTICAL_SLAB_M) {
              const rx = posX[j] - px, rz = posZ[j] - pz;
              const d2 = rx * rx + rz * rz;
              if (d2 < nbDist2) {
                if (nbCount < MAX_NEIGHBORS) {
                  nbIdx[nbCount] = j;
                  nbD2[nbCount] = d2;
                  nbCount++;
                } else {
                  let worst = 0;
                  for (let k = 1; k < MAX_NEIGHBORS; k++) if (nbD2[k] > nbD2[worst]) worst = k;
                  if (d2 < nbD2[worst]) { nbIdx[worst] = j; nbD2[worst] = d2; }
                }
              }
            }
            j = next[j];
          }
        }
      }

      // 2c) Construct Reciprocal ORCA half-planes + detect ahead/head-on peers for keep-left symmetry breaking
      let pVx = prefVx[i], pVz = prefVz[i];
      const pSpd = Math.hypot(pVx, pVz);
      const pUx = pSpd > 0.15 ? (pVx / pSpd) : 0;
      const pUz = pSpd > 0.15 ? (pVz / pSpd) : 0;
      let peerBlock = 0;
      let peerSide = 0;
      let peerBiasW = 0;
      for (let k = 0; k < nbCount && nLines < MAX_ORCA_LINES; k++) {
        const j = nbIdx[k];
        const rpX = posX[j] - px, rpZ = posZ[j] - pz;
        const rvX = vx - velX[j], rvZ = vz - velZ[j];
        const distSq = rpX * rpX + rpZ * rpZ;
        const combR = rI + (radius[j] || 0.34);
        const combR2 = combR * combR;
        const peerStatic = (flags[j] & (AGENT_FLAG_STATIONARY | AGENT_FLAG_INCAPACITATED | AGENT_FLAG_WAITING_GAP)) !== 0;
        const resp = peerStatic ? 1.0 : 0.5;
        let isHeadOn = false;
        if (pSpd > 0.15 && distSq < 12.25) {
          const fwd = rpX * pUx + rpZ * pUz;
          if (fwd > 0.05) {
            // In +X East / +Z South, agent-left is (pUz, -pUx)
            const leftDot = rpX * pUz - rpZ * pUx;
            if (Math.abs(leftDot) < combR + 0.45) {
              const dotV = pUx * velX[j] + pUz * velZ[j];
              const dotPref = pUx * prefVx[j] + pUz * prefVz[j];
              isHeadOn = dotV < -0.15 || dotPref < -0.15;
              const isSlowerAhead = !isHeadOn && dotV < pSpd * 0.65 && fwd < 2.6;
              if (isHeadOn || isSlowerAhead) {
                const prox = 1.0 - clamp((fwd - combR) / (3.5 - combR), 0, 1);
                const wCand = isHeadOn ? (0.18 + prox * 0.28) : (0.14 + prox * 0.18);
                if (wCand > peerBiasW) {
                  peerBiasW = wCand;
                  peerBlock = (isHeadOn && fwd < 2.2) ? 2 : 1;
                  // Indonesian keep-left (+1) for head-on; pass right (-1) only when overtaking a slower/static peer already on our left
                  peerSide = isHeadOn ? 1 : (leftDot > 0.12 ? -1 : 1);
                }
              }
            }
          }
        }

        let uX, uZ, dX, dZ;
        if (distSq > combR2) {
          const wX = rvX - rpX * invTau;
          const wZ = rvZ - rpZ * invTau;
          const wLenSq = wX * wX + wZ * wZ;
          const dot1 = wX * rpX + wZ * rpZ;
          if (dot1 < 0 && dot1 * dot1 > combR2 * wLenSq) {
            const wLen = Math.sqrt(Math.max(wLenSq, 1e-10));
            const uwX = wX / wLen, uwZ = wZ / wLen;
            dX = uwZ; dZ = -uwX;
            const scale = combR * invTau - wLen;
            uX = uwX * scale; uZ = uwZ * scale;
          } else {
            const leg = Math.sqrt(Math.max(distSq - combR2, 1e-10));
            let legDet = det2(rpX, rpZ, wX, wZ);
            if (isHeadOn && Math.abs(legDet) < 0.10) legDet = -1;
            if (legDet > 0) {
              dX = (rpX * leg - rpZ * combR) / distSq;
              dZ = (rpX * combR + rpZ * leg) / distSq;
            } else {
              dX = -(rpX * leg + rpZ * combR) / distSq;
              dZ = -(-rpX * combR + rpZ * leg) / distSq;
            }
            const dot2 = rvX * dX + rvZ * dZ;
            uX = dot2 * dX - rvX;
            uZ = dot2 * dZ - rvZ;
          }
        } else {
          const wX = rvX - rpX * invDt;
          const wZ = rvZ - rpZ * invDt;
          const wLen = Math.hypot(wX, wZ);
          let uwX, uwZ;
          if (wLen > 1e-5) {
            uwX = wX / wLen; uwZ = wZ / wLen;
          } else if (distSq > 1e-8) {
            const d = Math.sqrt(distSq);
            uwX = -rpX / d; uwZ = -rpZ / d;
          } else {
            const a = ((i * 2654435761) >>> 0) * (Math.PI * 2 / 4294967296);
            uwX = Math.cos(a); uwZ = Math.sin(a);
          }
          dX = uwZ; dZ = -uwX;
          const scale = combR * invDt - wLen;
          uX = uwX * scale; uZ = uwZ * scale;
        }

        const o = nLines * 4;
        lines[o]     = vx + resp * uX;
        lines[o + 1] = vz + resp * uZ;
        lines[o + 2] = dX;
        lines[o + 3] = dZ;
        nLines++;
      }

      // 2d) Solve 2D Linear Program for optimal collision-free velocity (with keep-left head-on bias)
      outPeerBlock[i] = peerBlock;
      outPeerSide[i] = peerSide;
      if (peerBlock > 0 && pSpd > 0.15) {
        const latMag = pSpd * peerBiasW * peerSide;
        pVx += pUz * latMag;
        pVz -= pUx * latMag;
      }
      if (obs?.sampleHazardField) {
        obs.sampleHazardField(px, py, pz, this._hazOut);
        const h = this._hazOut;
        if (h.blocked || h.waterDepth > 0.6 || h.fireHeat > 0.4 || h.severity > 0.6) {
          const ax = px - (h.sourceX || 0), az = pz - (h.sourceZ || 0);
          const al = Math.hypot(ax, az);
          if (al > 0.1) {
            pVx += (ax / al) * mSpd * 0.85;
            pVz += (az / al) * mSpd * 0.85;
          }
          pVx += (h.waterVx || h.windX || 0) * 0.35;
          pVz += (h.waterVz || h.windZ || 0) * 0.35;
        }
      }
      const failLine = this._linearProgram2(lines, nLines, mSpd, pVx, pVz, false, res);
      if (failLine < nLines) {
        this._linearProgram3(lines, nLines, numObsLines, Math.max(failLine, numObsLines), mSpd, res);
      }

      outVx[i] = Number.isFinite(res[0]) ? res[0] : 0;
      outVz[i] = Number.isFinite(res[1]) ? res[1] : 0;
    }

    // 3) Integrate positions + exact hard zero-penetration obstacle clamp
    let penetrationsResolved = 0;
    if (integrate) {
      for (let i = 0; i < N; i++) {
        if ((flags[i] & AGENT_FLAG_ACTIVE) === 0) continue;
        velX[i] = outVx[i];
        velZ[i] = outVz[i];
        posX[i] += outVx[i] * safeDt;
        posZ[i] += outVz[i] * safeDt;
      }
      if (obs) {
        penetrationsResolved = this._resolveHardPenetrations(obs);
      }
    }

    this.lastStepMs = performance.now() - t0;
    this.totalSteps++;
    return { stepMs: this.lastStepMs, penetrationsResolved };
  }

  _resolveHardPenetrations(obs) {
    const N = this.count;
    const nearObs = this._nearObs;
    const touchedArr = this._touched;
    const oInv = obs.invCell;
    const oMask = obs.tableMask;
    const vInv = obs._vehInvCell;
    const vMask = obs._vehTableSize - 1;
    let resolved = 0;

    for (let pass = 0; pass < 2; pass++) {
      let passAny = false;
      for (let i = 0; i < N; i++) {
        if ((this.flags[i] & AGENT_FLAG_ACTIVE) === 0) continue;
        if (pass === 0 ? nearObs[i] === 0 : touchedArr[i] === 0) continue;
        let px = this.posX[i], pz = this.posZ[i];
        const py = this.posY[i], rI = this.radius[i] || 0.34;
        let touched = false;

        // 1) Eject if inside any building polygon
        const inPoly = obs.isInsideBuilding(px, py, pz);
        if (inPoly) {
          let bestD = Infinity, bestX = px, bestZ = pz, bestNx = 1, bestNz = 0;
          for (let wi = inPoly.wallStart; wi < inPoly.wallEnd; wi++) {
            const ax = obs.wallAx[wi], az = obs.wallAz[wi], bx = obs.wallBx[wi], bz = obs.wallBz[wi];
            const sdx = bx - ax, sdz = bz - az, l2 = sdx * sdx + sdz * sdz || 1;
            const t = clamp(((px - ax) * sdx + (pz - az) * sdz) / l2, 0, 1);
            const qx = ax + sdx * t, qz = az + sdz * t;
            const d = Math.sqrt((px - qx) * (px - qx) + (pz - qz) * (pz - qz));
            if (d < bestD) { bestD = d; bestX = qx; bestZ = qz; bestNx = obs.wallNx[wi]; bestNz = obs.wallNz[wi]; }
          }
          px = bestX + bestNx * (rI + 0.02);
          pz = bestZ + bestNz * (rI + 0.02);
          touched = true;
        }

        // 2) Push out of walls & static circles (tight AABB cell span!)
        const padR = rI + 1.4;
        const gx0 = Math.floor((px - padR) * oInv), gx1 = Math.floor((px + padR) * oInv);
        const gz0 = Math.floor((pz - padR) * oInv), gz1 = Math.floor((pz + padR) * oInv);
        for (let gx = gx0; gx <= gx1; gx++) {
          for (let gz = gz0; gz <= gz1; gz++) {
            const wList = obs._wallGrid.get(obs._gridKey(gx, gz));
            if (wList) {
              const minD = rI + 0.008;
              const minD2 = minD * minD;
              for (let k = 0; k < wList.length; k++) {
                const wi = wList[k];
                if (py < obs.wallYMin[wi] || py > obs.wallYMax[wi]) continue;
                const ax = obs.wallAx[wi], az = obs.wallAz[wi], bx = obs.wallBx[wi], bz = obs.wallBz[wi];
                const sdx = bx - ax, sdz = bz - az, l2 = sdx * sdx + sdz * sdz || 1;
                const t = clamp(((px - ax) * sdx + (pz - az) * sdz) / l2, 0, 1);
                const rx = px - (ax + sdx * t), rz = pz - (az + sdz * t);
                const d2 = rx * rx + rz * rz;
                if (d2 < minD2) {
                  const d = Math.sqrt(d2);
                  const nx = d > 1e-4 ? (rx / d) : obs.wallNx[wi];
                  const nz = d > 1e-4 ? (rz / d) : obs.wallNz[wi];
                  px += nx * (minD - d);
                  pz += nz * (minD - d);
                  touched = true;
                }
              }
            }
            let ci = obs._circHead[hash2i(gx, gz, oMask)];
            while (ci >= 0) {
              const cr = obs.circR[ci];
              if (cr > 0 && py >= obs.circYMin[ci] && py <= obs.circYMax[ci]) {
                const rx = px - obs.circX[ci], rz = pz - obs.circZ[ci];
                const minD = rI + cr + 0.008;
                const d2 = rx * rx + rz * rz;
                if (d2 < minD * minD) {
                  const d = Math.sqrt(d2);
                  const nx = d > 1e-4 ? (rx / d) : Math.cos(i * 2.39996);
                  const nz = d > 1e-4 ? (rz / d) : Math.sin(i * 2.39996);
                  px = obs.circX[ci] + nx * minD;
                  pz = obs.circZ[ci] + nz * minD;
                  touched = true;
                }
              }
              ci = obs._circNext[ci];
            }
            const cList = obs._capGrid.get(obs._gridKey(gx, gz));
            if (cList) {
              for (let k = 0; k < cList.length; k++) {
                const ki = cList[k];
                const kr = obs.capR[ki];
                if (kr <= 0 || py < obs.capYMin[ki] || py > obs.capYMax[ki]) continue;
                const ax = obs.capAx[ki], az = obs.capAz[ki], bx = obs.capBx[ki], bz = obs.capBz[ki];
                const sdx = bx - ax, sdz = bz - az, l2 = sdx * sdx + sdz * sdz;
                const t = l2 > 1e-6 ? clamp(((px - ax) * sdx + (pz - az) * sdz) / l2, 0, 1) : 0;
                const qx = ax + sdx * t, qz = az + sdz * t;
                const rx = px - qx, rz = pz - qz;
                const minD = rI + kr + 0.008;
                const d2 = rx * rx + rz * rz;
                if (d2 < minD * minD) {
                  const d = Math.sqrt(d2);
                  const nx = d > 1e-4 ? (rx / d) : (l2 > 1e-6 ? -sdz / Math.sqrt(l2) : 1);
                  const nz = d > 1e-4 ? (rz / d) : (l2 > 1e-6 ? sdx / Math.sqrt(l2) : 0);
                  px = qx + nx * minD;
                  pz = qz + nz * minD;
                  touched = true;
                }
              }
            }
          }
        }

        // 3) Push out of live vehicles (tight AABB cell span)
        if (obs.vehCount > 0) {
          const vx0 = Math.floor((px - 5.5) * vInv), vx1 = Math.floor((px + 5.5) * vInv);
          const vz0 = Math.floor((pz - 5.5) * vInv), vz1 = Math.floor((pz + 5.5) * vInv);
          const vd = obs.vehData;
          for (let gx = vx0; gx <= vx1; gx++) {
            for (let gz = vz0; gz <= vz1; gz++) {
              let vi = obs._vehHead[hash2i(gx, gz, vMask)];
              while (vi >= 0) {
                const o = vi * VEH_STRIDE;
                const vdy = py - vd[o + 2];
                if (Math.abs(vdy) < PED_VERTICAL_SLAB_M && !(((this.flags[i] & AGENT_FLAG_ELEVATED) !== 0) && vdy >= 0.45)) {
                  const vpx = vd[o + 1], vpz = vd[o + 3];
                  const hx = vd[o + 6], hz = vd[o + 7];
                  const hl = vd[o + 8], hw = vd[o + 9];
                  const rx = px - vpx, rz = pz - vpz;
                  const lx = rx * hx + rz * hz;
                  const lz = -rx * hz + rz * hx;
                  const clx = clamp(lx, -hl, hl);
                  const clz = clamp(lz, -hw, hw);
                  const cxW = vpx + clx * hx - clz * hz;
                  const czW = vpz + clx * hz + clz * hx;
                  const dxC = px - cxW, dzC = pz - czW;
                  const minD = rI + 0.015;
                  const d2 = dxC * dxC + dzC * dzC;
                  if (d2 < minD * minD) {
                    const d = Math.sqrt(d2);
                    if (d > 1e-4) {
                      px = cxW + (dxC / d) * minD;
                      pz = czW + (dzC / d) * minD;
                    } else {
                      const penX = hl - Math.abs(lx), penZ = hw - Math.abs(lz);
                      if (penZ <= penX) {
                        const s = lz >= 0 ? 1 : -1;
                        px = vpx + lx * hx - (s * (hw + minD)) * hz;
                        pz = vpz + lx * hz + (s * (hw + minD)) * hx;
                      } else {
                        const s = lx >= 0 ? 1 : -1;
                        px = vpx + (s * (hl + minD)) * hx - lz * hz;
                        pz = vpz + (s * (hl + minD)) * hz + lz * hx;
                      }
                    }
                    touched = true;
                  }
                }
                vi = obs._vehNext[vi];
              }
            }
          }
        }

        // 4) Push out of disaster hazards (craters, fires, wrecks, rifts, fallen trees)
        for (let hi = 0; hi < obs.hazCircCount; hi++) {
          if (Math.abs(obs.hazCY[hi] - py) > 3.0) continue;
          const rx = px - obs.hazCX[hi], rz = pz - obs.hazCZ[hi];
          const minD = rI + obs.hazCR[hi] + 0.015;
          const d2 = rx * rx + rz * rz;
          if (d2 < minD * minD) {
            const d = Math.sqrt(d2);
            const nx = d > 1e-4 ? (rx / d) : 1;
            const nz = d > 1e-4 ? (rz / d) : 0;
            px = obs.hazCX[hi] + nx * minD;
            pz = obs.hazCZ[hi] + nz * minD;
            touched = true;
          }
        }
        for (let hi = 0; hi < obs.hazSegCount; hi++) {
          if (Math.abs(obs.hazSY[hi] - py) > 3.0) continue;
          const ax = obs.hazSAx[hi], az = obs.hazSAz[hi], bx = obs.hazSBx[hi], bz = obs.hazSBz[hi];
          const sdx = bx - ax, sdz = bz - az, l2 = sdx * sdx + sdz * sdz || 1;
          const t = clamp(((px - ax) * sdx + (pz - az) * sdz) / l2, 0, 1);
          const qx = ax + sdx * t, qz = az + sdz * t;
          const rx = px - qx, rz = pz - qz;
          const minD = rI + obs.hazSR[hi] + 0.015;
          const d2 = rx * rx + rz * rz;
          if (d2 < minD * minD) {
            const d = Math.sqrt(d2);
            const nx = d > 1e-4 ? (rx / d) : -sdz / Math.sqrt(l2);
            const nz = d > 1e-4 ? (rz / d) : sdx / Math.sqrt(l2);
            px = qx + nx * minD;
            pz = qz + nz * minD;
            touched = true;
          }
        }

        touchedArr[i] = touched ? 1 : 0;
        if (touched) {
          this.posX[i] = px;
          this.posZ[i] = pz;
          resolved++;
          passAny = true;
        }
      }
      if (!passAny) break;
    }
    return resolved;
  }

  getEstimatedHeapBytes() {
    const N = this.maxAgents;
    // 11 Float32Arrays + 1 Uint16Array + 1 Int32Array + spatial hash + scratch
    return N * (11 * 4 + 2 + 4) + this._tableSize * 4 + MAX_ORCA_LINES * 4 * 4 * 2;
  }

  getStats() {
    return {
      backend: this.id,
      count: this.count,
      maxAgents: this.maxAgents,
      lastStepMs: +this.lastStepMs.toFixed(3),
      totalSteps: this.totalSteps,
      heapBytes: this.getEstimatedHeapBytes(),
    };
  }

  dispose() {
    this.count = 0;
  }
}

/* ============================================================================
   7. BACKEND B: SWAPPABLE RECAST/DETOUR WASM ADAPTER HOOK & EVALUATION MATRIX
   ============================================================================ */

const BACKEND_REGISTRY = new Map();
BACKEND_REGISTRY.set(NAV_BACKEND_ORCA, (opts) => new Orca25DBackend(opts));

export function registerNavBackend(id, factory) {
  BACKEND_REGISTRY.set(id, factory);
}

/**
 * Clean adapter hook implementing the exact `ILocalCrowdBackend` contract for
 * `recast-navigation` WASM (`128 m` tiled `dtNavMesh` + `dtTileCache` + `dtCrowd`).
 * If `opts.recastModule` is not installed/provided, `init()` returns `{ ready: false }`
 * and `CrowdNavEngine` falls back seamlessly to Backend A (`orca-2.5d`) with zero crash!
 */
export function createRecastDetourAdapter(opts = {}) {
  const tileSizeM = opts.tileSizeM ?? 128;
  const maxTiles = opts.maxTiles ?? 64;
  const maxAgents = opts.maxAgents ?? 700;
  const recastMod = opts.recastModule || null;
  let navMesh = null;
  let tileCache = null;
  let crowd = null;
  let ready = false;
  let fallbackReason = recastMod ? null : 'recast-navigation WASM not installed; using orca-2.5d baseline';

  const outVx = new Float32Array(maxAgents);
  const outVz = new Float32Array(maxAgents);
  const posX = new Float32Array(maxAgents);
  const posY = new Float32Array(maxAgents);
  const posZ = new Float32Array(maxAgents);
  let count = 0;

  return {
    id: NAV_BACKEND_RECAST,
    tileSizeM,
    maxTiles,
    maxAgents,
    get ready() { return ready; },
    get fallbackReason() { return fallbackReason; },
    posX, posY, posZ, outVx, outVz,
    get count() { return count; },
    async init(cfg = {}) {
      if (!recastMod || typeof recastMod.init !== 'function') {
        ready = false;
        fallbackReason = 'recast-navigation WASM not installed; using orca-2.5d baseline';
        return { ready: false, reason: fallbackReason };
      }
      await recastMod.init();
      if (recastMod.Crowd && recastMod.NavMesh) {
        navMesh = cfg.navMesh || new recastMod.NavMesh();
        tileCache = cfg.tileCache || (recastMod.TileCache ? new recastMod.TileCache() : null);
        crowd = new recastMod.Crowd(navMesh, { maxAgents, maxAgentRadius: 0.6 });
        ready = true;
        fallbackReason = null;
      }
      return { ready, reason: fallbackReason };
    },
    setAgents(soa) {
      count = Math.min(maxAgents, soa.count | 0);
      if (count > 0) {
        posX.set(soa.posX.subarray(0, count));
        posY.set(soa.posY.subarray(0, count));
        posZ.set(soa.posZ.subarray(0, count));
      }
    },
    updateTileObstacles(x, z, r) {
      if (!ready || !tileCache || typeof tileCache.addCylinderObstacle !== 'function') return null;
      return tileCache.addCylinderObstacle({ x, y: 0, z }, r, 3.0);
    },
    step(dt) {
      if (!ready || !crowd) return { stepMs: 0, penetrationsResolved: 0 };
      const t0 = performance.now();
      crowd.update(dt);
      const agents = crowd.getAgents?.() || [];
      for (let i = 0; i < Math.min(count, agents.length); i++) {
        const vel = agents[i].velocity();
        const pos = agents[i].position();
        outVx[i] = vel.x; outVz[i] = vel.z;
        posX[i] = pos.x; posY[i] = pos.y; posZ[i] = pos.z;
      }
      return { stepMs: performance.now() - t0, penetrationsResolved: 0 };
    },
    getStats() {
      return {
        backend: NAV_BACKEND_RECAST,
        ready,
        tileSizeM,
        maxTiles,
        maxAgents,
        fallbackReason,
      };
    },
    dispose() {
      try { crowd?.destroy?.(); } catch (_) {}
      try { tileCache?.destroy?.(); } catch (_) {}
      try { navMesh?.destroy?.(); } catch (_) {}
      crowd = tileCache = navMesh = null;
      ready = false;
    },
  };
}

BACKEND_REGISTRY.set(NAV_BACKEND_RECAST, (opts) => createRecastDetourAdapter(opts));

/** Empirical & architectural trade-off matrix for Coordinator / User decision gate. */
export const RECAST_VS_ORCA_EVALUATION = Object.freeze({
  baselineBackend: NAV_BACKEND_ORCA,
  challengerBackend: NAV_BACKEND_RECAST,
  recastWasmBundleKB: 800,
  recastTileSizeM: 128,
  recastEstimatedHeapMB: { desktop64Tiles: 18.0, mobile16Tiles: 6.5 },
  recastTileRebakeMs: { single128mTile: 4.5, burstDisaster4Tiles: 18.0 },
  orcaEstimatedHeapMB: { desktop1024Agents: 0.42, mobile320Agents: 0.14 },
  whereOrcaWins: [
    'Zero npm/WASM bundle weight (+0 KB vs ~800 KB WASM + JS glue)',
    'Sub-0.05 ms dynamic disaster updates (craters/rifts/fires/fallen trees/wrecks require zero dtTileCache rebakes)',
    'Direct native 2.5D integration with JakSim SemanticNavGraph (JPO stairs, MRT escalators, crosswalk signals, TREEDATA)',
    'Deterministic cross-platform TypedArray math (zero WASM heap fragmentation on iOS/mobile Safari)',
  ],
  whereRecastWins: [
    'Arbitrary free-roaming multi-story open concourses/malls lacking walkable sidewalk polylines',
    'Automatic polygon mesh erosion over complex concave plaza islands without explicit centerline graphs',
  ],
  recommendation: 'Keep zero-dep TypedArray 2.5D ORCA + SemanticNavGraph as production default; enable Recast/Detour WASM adapter only if future interior mall/concourse free-roaming is added.',
});

/* ============================================================================
   8. UNIFIED CROWD NAV ENGINE (SHARED BY WORKER & SYNC MAIN-THREAD FALLBACK)
   ============================================================================ */

export class CrowdNavEngine {
  constructor(opts = {}) {
    this.router = new HierarchicalAStarRouter(opts.clusterSizeM ?? 256);
    this.obstacles = new ObstacleWorldIndex(opts.obstacleCellM ?? 16);
    this.requestedBackend = opts.backend || NAV_BACKEND_ORCA;

    const factory = BACKEND_REGISTRY.get(this.requestedBackend) || BACKEND_REGISTRY.get(NAV_BACKEND_ORCA);
    let backend = factory(opts);
    if (backend.id === NAV_BACKEND_RECAST && !opts.recastModule) {
      // Graceful fallback to production Backend A when WASM is not installed
      backend = new Orca25DBackend(opts);
      this.backendFallbackReason = 'recast-navigation WASM not installed; using orca-2.5d baseline';
    } else {
      this.backendFallbackReason = null;
    }
    this.backend = backend;
    this.backend.init({ obstacles: this.obstacles });
  }

  loadNavGraph(navGraphOrCsr) {
    const csr = navGraphOrCsr?.nodeX ? navGraphOrCsr : serializeNavGraphToCSR(navGraphOrCsr);
    this.router.loadCSR(csr);
    return { nodeCount: csr.nodeCount, edgeCount: csr.edgeCount, clusters: this.router.clusterCount };
  }

  findPath(startId, goalId, opts) {
    return this.router.findPath(startId, goalId, opts);
  }

  findNearestNode(x, z, layer = null, maxR = 120) {
    return this.router.findNearestNode(x, z, layer, maxR);
  }

  setEdgeFlags(edgeIdx, mask, enable = true, invalidate = true) {
    return this.router.setEdgeFlags(edgeIdx, mask, enable, invalidate);
  }

  setEdgePenaltyHook(fn) {
    this.router.setEdgePenaltyHook(fn);
  }

  setDensityEpoch(epoch) {
    this.router.setDensityEpoch(epoch);
  }

  blockDisasterRadius(x, z, radius, flag = EDGE_FLAG_BLOCKED_DISASTER, layerFilter = null) {
    const edgesBlocked = this.router.blockEdgesInRadius(x, z, radius, flag, layerFilter);
    const obsKind = (flag & EDGE_FLAG_BLOCKED_FIRE) ? OBS_FIRE : OBS_CRATER;
    this.obstacles.addHazardCircle(x, 0.24, z, radius, obsKind);
    return edgesBlocked;
  }

  clearDisasterState() {
    this.router.clearDisasterBlocks();
    this.obstacles.clearDisasterHazards();
  }

  setVehicles(vehBuf, count) {
    this.obstacles.setVehicles(vehBuf, count);
  }

  evaluateCrosswalkGap(params, out = null) {
    if (out) {
      params.vehBuf = params.vehBuf ?? this.obstacles.vehData;
      params.vehCount = params.vehCount ?? this.obstacles.vehCount;
      return evaluateCrosswalkSafeGapInto(out, params);
    }
    return evaluateCrosswalkSafeGap({
      ...params,
      vehBuf: params.vehBuf ?? this.obstacles.vehData,
      vehCount: params.vehCount ?? this.obstacles.vehCount,
    });
  }

  stepCrowd(soa, dt, integrate = true) {
    this.backend.setAgents(soa);
    const res = this.backend.step(dt, integrate);
    return {
      count: this.backend.count,
      posX: this.backend.posX,
      posY: this.backend.posY,
      posZ: this.backend.posZ,
      outVx: this.backend.outVx,
      outVz: this.backend.outVz,
      outPeerBlock: this.backend.outPeerBlock,
      outPeerSide: this.backend.outPeerSide,
      stepMs: res.stepMs,
      penetrationsResolved: res.penetrationsResolved,
    };
  }

  getStats() {
    return {
      backend: this.backend.id,
      requestedBackend: this.requestedBackend,
      fallbackReason: this.backendFallbackReason,
      router: { ...this.router.stats, nodes: this.router.nodeCount, edges: this.router.edgeCount, clusters: this.router.clusterCount },
      obstacles: {
        walls: this.obstacles.wallCount,
        polys: this.obstacles.polys.length,
        circles: Math.max(0, this.obstacles.circleCount - this.obstacles._circTombstones),
        capsules: Math.max(0, this.obstacles.capCount - this.obstacles._capTombstones),
        waterSegs: this.obstacles._waterSegs.length,
        waterPolys: this.obstacles._waterPolys.length,
        waterCircles: this.obstacles._waterCircles.length,
        vehicles: this.obstacles.vehCount,
        hazardCircles: this.obstacles.hazCircCount,
        hazardSegments: this.obstacles.hazSegCount,
      },
      crowd: this.backend.getStats(),
    };
  }

  dispose() {
    this.backend.dispose();
  }
}

/* ============================================================================
   9. BOUNDED WORKER POOL FRONTEND WITH AUTOMATIC SYNC FALLBACK (NODE & BROWSER)
   ============================================================================ */

/**
 * Create the main-thread LocalCrowdNavigator facade backed by a bounded Web Worker
 * (`src/workers/nav-crowd.worker.js`) using `createBoundedWorkerPool`, with automatic
 * synchronous fallback (`CrowdNavEngine`) when running in Node tests or without Workers.
 */
export function createLocalCrowdNavigator(opts = {}) {
  const wantWorker = opts.useWorker !== false && typeof Worker !== 'undefined';
  const syncEngine = new CrowdNavEngine(opts);
  let pool = null;

  if (wantWorker) {
    try {
      pool = createBoundedWorkerPool(
        () => new Worker(new URL('../workers/nav-crowd.worker.js', import.meta.url), { type: 'module' }),
        { size: 1, maxQueue: opts.maxQueue ?? 64 }
      );
      if (!pool.size) {
        pool.dispose();
        pool = null;
      } else {
        pool.broadcast({ op: 'init', config: { maxAgents: opts.maxAgents ?? 1024, backend: opts.backend || NAV_BACKEND_ORCA } });
      }
    } catch (_) {
      pool = null;
    }
  }

  const useWorker = !!pool;
  let epoch = 1;

  function loadNavGraph(navGraphOrCsr) {
    const csr = serializeNavGraphToCSR(navGraphOrCsr);
    const info = syncEngine.loadNavGraph(csr);
    if (useWorker) {
      // Send structured clones (keep syncEngine intact for immediate local queries)
      pool.broadcast({
        op: 'loadGraph',
        csr: {
          version: csr.version,
          nodeCount: csr.nodeCount,
          edgeCount: csr.edgeCount,
          nodeX: csr.nodeX.slice(),
          nodeY: csr.nodeY.slice(),
          nodeZ: csr.nodeZ.slice(),
          nodeLayer: csr.nodeLayer.slice(),
          nodeKind: csr.nodeKind.slice(),
          nodeBlockedMask: csr.nodeBlockedMask.slice(),
          nodeCostPenalty: csr.nodeCostPenalty.slice(),
          edgeHead: csr.edgeHead.slice(),
          edgeTo: csr.edgeTo.slice(),
          edgeCost: csr.edgeCost.slice(),
          edgeKind: csr.edgeKind.slice(),
          edgeFlags: csr.edgeFlags.slice(),
          edgeBlockedMask: csr.edgeBlockedMask.slice(),
        },
      });
    }
    return info;
  }

  function syncObstacles({ buildings, polyVerts, polyOffsets, polyCount, aabbBuf, aabbCount, trees, treeData, extraTrees, props, packed, replace = false } = {}) {
    if (replace) syncEngine.obstacles.clearStaticObstacles();
    if (buildings) syncEngine.obstacles.ingestBuildings(buildings);
    if (polyVerts && polyOffsets && polyCount > 0) syncEngine.obstacles.ingestBuildingPolygonFlat(polyVerts, polyOffsets, polyCount);
    if (aabbBuf) syncEngine.obstacles.ingestObstacleAabbs(aabbBuf, aabbCount ?? -1);
    if (trees) syncEngine.obstacles.syncTreeSlots(trees);
    else if (treeData || extraTrees) syncEngine.obstacles.ingestTreeData(treeData, extraTrees);
    if (props) syncEngine.obstacles.ingestStreetProps(props);
    if (packed) syncEngine.obstacles.ingestPackedObstacles(packed);
    if (useWorker) {
      // Broadcast strictly structuredClone-safe flat TypedArrays (never raw MODB/SEATS objects -> 0 DataCloneError!)
      pool.broadcast({ op: 'loadStaticObstacles', snap: syncEngine.obstacles.exportStaticBuffers() });
    }
  }

  function ingestPackedObstacles(payload) {
    if (!payload) return 0;
    const n = syncEngine.obstacles.ingestPackedObstacles(payload);
    if (useWorker && n > 0) {
      pool.broadcast({ op: 'loadStaticObstacles', snap: syncEngine.obstacles.exportStaticBuffers() });
    }
    return n;
  }

  function replaceDynamicBuildings({ polyVerts, polyOffsets, polyCount, aabbBuf, aabbCount, yMin = -1.5, yMax = 32.0 } = {}) {
    syncEngine.obstacles.resetDynamicBuildings();
    let added = 0;
    if (polyVerts && polyOffsets && polyCount > 0) added += syncEngine.obstacles.ingestBuildingPolygonFlat(polyVerts, polyOffsets, polyCount, yMin, yMax);
    else if (aabbBuf) added += syncEngine.obstacles.ingestObstacleAabbs(aabbBuf, aabbCount ?? -1, yMin, yMax);
    if (useWorker) {
      pool.broadcast({ op: 'loadStaticObstacles', snap: syncEngine.obstacles.exportStaticBuffers() });
    }
    return added;
  }

  function ingestWaterAndBasins(opts) {
    const n = syncEngine.obstacles.ingestWaterAndBasins(opts);
    if (useWorker && n > 0) {
      pool.broadcast({ op: 'loadStaticObstacles', snap: syncEngine.obstacles.exportStaticBuffers() });
    }
    return n;
  }

  function evictObstaclesByTag(tag) {
    const n = syncEngine.obstacles.evictObstaclesByTag(tag);
    if (useWorker && n > 0) {
      pool.broadcast({ op: 'loadStaticObstacles', snap: syncEngine.obstacles.exportStaticBuffers() });
    }
    return n;
  }

  function setDisasterHazards(hazards) {
    syncEngine.obstacles.setDisasterHazards(hazards);
    if (useWorker) {
      // Broadcast strictly structuredClone-safe flat TypedArrays (never raw sim.ledger event/Three objects!)
      pool.broadcast({ op: 'loadHazardBuffers', snap: syncEngine.obstacles.exportHazardBuffers() });
    }
  }

  function blockDisasterRadius(x, z, radius, flag = EDGE_FLAG_BLOCKED_DISASTER, layerFilter = null) {
    const n = syncEngine.blockDisasterRadius(x, z, radius, flag, layerFilter);
    if (useWorker) pool.broadcast({ op: 'blockRadius', x, z, radius, flag, layerFilter });
    return n;
  }

  function clearDisasterState() {
    syncEngine.clearDisasterState();
    if (useWorker) pool.broadcast({ op: 'clearDisaster' });
  }

  function setVehicles(vehBuf, count) {
    syncEngine.setVehicles(vehBuf, count);
    if (useWorker && vehBuf) {
      const n = count >= 0 ? count : ((vehBuf.length / VEH_STRIDE) | 0);
      const copy = vehBuf.slice(0, n * VEH_STRIDE);
      pool.broadcast({ op: 'setVehicles', vehBuf: copy, count: n });
    }
  }

  function requestPathAsync(startId, goalId, routeOpts = {}, priority = 10) {
    if (!useWorker) {
      return Promise.resolve(syncEngine.findPath(startId, goalId, routeOpts));
    }
    return new Promise((resolve) => {
      pool.submit(
        { op: 'findPath', startId, goalId, opts: routeOpts },
        {
          priority,
          tag: 'route',
          epoch,
          onDone: (res, err) => {
            if (err || !res?.ok) resolve(syncEngine.findPath(startId, goalId, routeOpts));
            else resolve(new Int32Array(res.pathBuf));
          },
        }
      );
    });
  }

  function stepCrowdAsync(soa, dt, integrate = true) {
    if (!useWorker) {
      return Promise.resolve(syncEngine.stepCrowd(soa, dt, integrate));
    }
    const n = soa.count | 0;
    const pX = soa.posX.slice(0, n), pY = soa.posY.slice(0, n), pZ = soa.posZ.slice(0, n);
    const vX = soa.velX.slice(0, n), vZ = soa.velZ.slice(0, n);
    const pfX = soa.prefVx.slice(0, n), pfZ = soa.prefVz.slice(0, n);
    const rad = soa.radius ? soa.radius.slice(0, n) : new Float32Array(n).fill(0.34);
    const mSp = soa.maxSpeed ? soa.maxSpeed.slice(0, n) : new Float32Array(n).fill(1.85);
    const flg = soa.flags ? soa.flags.slice(0, n) : new Uint16Array(n).fill(AGENT_FLAG_ACTIVE);
    const transfer = [pX.buffer, pY.buffer, pZ.buffer, vX.buffer, vZ.buffer, pfX.buffer, pfZ.buffer, rad.buffer, mSp.buffer, flg.buffer];
    // Cancel stale queued crowd ticks before submitting fresh frame
    pool.cancelWhere(item => item.tag === 'crowd');
    return new Promise((resolve) => {
      pool.submit(
        { op: 'stepCrowd', count: n, dt, integrate, pX: pX.buffer, pY: pY.buffer, pZ: pZ.buffer, vX: vX.buffer, vZ: vZ.buffer, pfX: pfX.buffer, pfZ: pfZ.buffer, rad: rad.buffer, mSp: mSp.buffer, flg: flg.buffer },
        {
          priority: 0,
          transfer,
          bytes: n * 42,
          tag: 'crowd',
          epoch,
          onDone: (res, err) => {
            if (err || !res?.ok) {
              resolve(syncEngine.stepCrowd(soa, dt, integrate));
            } else {
              resolve({
                count: res.count,
                posX: new Float32Array(res.posX),
                posY: new Float32Array(res.posY),
                posZ: new Float32Array(res.posZ),
                outVx: new Float32Array(res.outVx),
                outVz: new Float32Array(res.outVz),
                stepMs: res.stepMs,
                penetrationsResolved: res.penetrationsResolved,
              });
            }
          },
        }
      );
    });
  }

  return {
    get isWorkerBacked() { return useWorker; },
    engine: syncEngine,
    obstacles: syncEngine.obstacles,
    router: syncEngine.router,
    loadNavGraph,
    syncObstacles,
    replaceDynamicBuildings,
    setNavSdf: (sdf) => syncEngine.obstacles.setNavSdf(sdf),
    lockBaseWalls: () => syncEngine.obstacles.lockBaseWalls(),
    ingestWaterAndBasins,
    isInWater: (x, y, z, pad) => syncEngine.obstacles.isInWater(x, y, z, pad),
    ingestPackedObstacles,
    evictObstaclesByTag,
    setDisasterHazards,
    blockDisasterRadius,
    clearDisasterState,
    setVehicles,
    findPath: (s, g, o) => syncEngine.findPath(s, g, o),
    findNearestNode: (x, z, l, r) => syncEngine.findNearestNode(x, z, l, r),
    setEdgeFlags: (ei, mask, enable = true, invalidate = true) => syncEngine.setEdgeFlags(ei, mask, enable, invalidate),
    setEdgePenaltyHook: (fn) => syncEngine.setEdgePenaltyHook(fn),
    setDensityEpoch: (ep) => syncEngine.setDensityEpoch(ep),
    evaluateCrosswalkGap: (p, out = null) => syncEngine.evaluateCrosswalkGap(p, out),
    resolveVehicleObbPoint: (px, py, pz, rI, out, ySlab) => syncEngine.obstacles.resolveVehicleObbPoint(px, py, pz, rI, out, ySlab),
    resolveStaticPoint: (px, py, pz, rI, out, skipProps, exX, exZ, exR, yMin, yMax) => syncEngine.obstacles.resolveStaticPoint(px, py, pz, rI, out, skipProps, exX, exZ, exR, yMin, yMax),
    steerAroundStaticInto: (out, px, py, pz, dx, dz, la, rI, exX, exZ, exR, prefSide, incVeh = true, yMin, yMax) => syncEngine.obstacles.steerAroundStaticInto(out, px, py, pz, dx, dz, la, rI, exX, exZ, exR, prefSide, incVeh, yMin, yMax),
    isStaticBlocked: (x, y, z, rI, th, yMin, yMax) => syncEngine.obstacles.isStaticBlocked(x, y, z, rI, th, yMin, yMax),
    measureStaticClearance: (x, y, z, rI, exX, exZ, exR, yMin, yMax) => syncEngine.obstacles.measureStaticClearance(x, y, z, rI, exX, exZ, exR, yMin, yMax),
    // Pedestrian routing uses XZ + deck height. Keep the same OBB data and
    // vertical clearance as the live crowd solver, including stopped cars.
    queryVehicleBlock(x, z, y, radius, out = {}) {
      const gap = syncEngine.obstacles.measureVehicleClearance(x, y, z, radius, out);
      out.hit = gap < 0;
      out.vehSpeed = out.hit ? out.speed : 0;
      out.pushX = out.hit ? -gap * out.nx : 0;
      out.pushZ = out.hit ? -gap * out.nz : 0;
      return out;
    },
    queryStaticObstacle: (x, z, y, pedR, out) => syncEngine.obstacles.queryStaticObstacle(x, z, y, pedR, out),
    computeStaticAvoidance: (x, z, y, dirX, dirZ, lookAheadM, pedR, out) => syncEngine.obstacles.computeStaticAvoidance(x, z, y, dirX, dirZ, lookAheadM, pedR, out),
    measureVehicleClearance: (x, y, z, rI, outMeta, ySlab) => syncEngine.obstacles.measureVehicleClearance(x, y, z, rI, outMeta, ySlab),
    findLocalDetourInto: (out, sx, py, sz, gx, gz, rI, avoidFn, yMin, yMax) => syncEngine.obstacles.findLocalDetourInto(out, sx, py, sz, gx, gz, rI, avoidFn, yMin, yMax),
    findCrosswalkBumperDetourInto: (out, sx, sz, ex, ez, py, rI, spd, margin, gapHint) => syncEngine.obstacles.findCrosswalkBumperDetourInto(out, sx, sz, ex, ez, py, rI, spd, margin, gapHint),
    stepCrowd: (soa, dt, integrate = true) => syncEngine.stepCrowd(soa, dt, integrate),
    requestPathAsync,
    stepCrowdAsync,
    cancelPendingRoutes() { epoch++; pool?.cancelWhere(item => item.tag === 'route'); },
    getStats() {
      return {
        workerBacked: useWorker,
        pool: pool ? pool.getStats() : null,
        ...syncEngine.getStats(),
      };
    },
    dispose() {
      pool?.dispose();
      syncEngine.dispose();
    },
  };
}
