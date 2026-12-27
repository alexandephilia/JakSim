/**
 * Citywide Road Spatial Awareness & Hierarchical Corridor Graph Engine
 * (`src/sim/spatial/road-spatial-awareness.js`).
 *
 * Pure ES Module — Zero Three.js dependency, Zero `Math.random()`, Zero Hot-Loop GC.
 *
 * Scans EVERY road in JakSim (`ctx.ROADS` or compiled `world.json.gz` road rows)
 * and builds ONE authoritative, sandbox-ready spatial awareness model so citizens (AI),
 * routing, transit transfers, and disaster responders understand the real Jakarta street
 * hierarchy instead of walking blind over raw OSM polylines:
 *   1. Semantic corridor classification (`TOLL_EXPRESS`, `BUSWAY_BRT`, `ARTERIAL`,
 *      `COLLECTOR`, `RESIDENTIAL`, `GANG_ALLEY`, `PEDESTRIAN_ONLY`, `SERVICE_APRON`)
 *      with real sidewalk widths, pedestrian priority scores, and grade layers.
 *   2. Grade-separated topological node & intersection graph (elevated bridges/flyovers
 *      and tunnels NEVER falsely weld to at-grade streets), dead-end flags, and connected
 *      component IDs.
 *   3. Topology-derived uncontrolled intersection crossing synthesis so at-grade
 *      residential/collector/arterial corners lacking explicit OSM `highway=crossing`
 *      tags still link opposite sidewalks legally with vehicle-yield hooks.
 *   4. O(1) 32 m spatial-hashed `queryRoadContext(x, z, refY, out)` returning street name,
 *      corridor role, curb clearance, sidewalk side, tangent, nearest junction, nearest
 *      crossing distance, region, and live disaster/closure block state.
 *   5. Citywide CSR TypedArray A* `planCorridorRoute(sx, sz, gx, gz, outX, outZ, maxPts, opts)`
 *      routing citizens across 100 m .. 5,000+ m of real named streets, alleys, footways,
 *      and crossings while dynamically avoiding blocked/hazard corridors.
 */

import { findRegionAt } from '../pedestrian/spatial/regional-graph.js';

export const CORRIDOR_TOLL_EXPRESS    = 0;
export const CORRIDOR_BUSWAY_BRT      = 1;
export const CORRIDOR_ARTERIAL        = 2;
export const CORRIDOR_COLLECTOR       = 3;
export const CORRIDOR_RESIDENTIAL     = 4;
export const CORRIDOR_GANG_ALLEY      = 5;
export const CORRIDOR_PEDESTRIAN_ONLY = 6;
export const CORRIDOR_SERVICE_APRON   = 7;

export const CORRIDOR_ROLE_NAMES = Object.freeze([
  'toll_express',
  'busway_brt',
  'arterial',
  'collector',
  'residential',
  'gang_alley',
  'pedestrian_only',
  'service_apron',
]);

export const NODE_KIND_INTERIOR   = 0;
export const NODE_KIND_DEAD_END   = 1;
export const NODE_KIND_CORNER     = 2;
export const NODE_KIND_T_JUNCTION = 3;
export const NODE_KIND_CROSSROAD  = 4;
export const NODE_KIND_MULTI_WAY  = 5;

export const CORRIDOR_BLOCK_DISASTER = 1 << 0;
export const CORRIDOR_BLOCK_FLOOD    = 1 << 1;
export const CORRIDOR_BLOCK_OUTAGE   = 1 << 2;
export const CORRIDOR_BLOCK_CLOSED   = 1 << 3;

const CELL_M = 32;
const INV_CELL_M = 1 / CELL_M;
const _packCell = (gx, gz) => ((gx + 8192) << 15) | ((gz + 8192) & 0x7fff);
const _nodeHashKey = (layer, qx, qz) => ((layer + 2) * 4294967296) + (((qx + 32768) << 16) | ((qz + 32768) & 0xffff));

export function classifyRoadCorridor(road) {
  const c = String(road?.c || '').toLowerCase();
  const bk = String(road?.bk || '').toLowerCase();
  const y = Number(road?.y || 0);
  const ly = Number(road?.ly || 0);
  const underpass = !!road?.underpass || y < -1.5 || ly < 0;
  const elevated = !underpass && (y > 1.5 || ly > 0 || bk === 'fly' || bk === 'tol_merak');
  const isJpo = bk === 'jpo' || (elevated && (c === 'footway' || c === 'pedestrian' || c === 'steps'));

  if (c === 'busway' || bk === 'brt' || road?.b) {
    return {
      role: CORRIDOR_BUSWAY_BRT,
      pedAllowed: false,
      pedPriority: 0.0,
      sidewalkW: 0.0,
      crossable: false,
      layer: underpass ? -1 : (elevated ? 1 : 0),
    };
  }
  if (c === 'motorway' || c === 'motorway_link' || c === 'trunk' || c === 'trunk_link' || bk === 'tol_merak') {
    return {
      role: CORRIDOR_TOLL_EXPRESS,
      pedAllowed: false,
      pedPriority: 0.0,
      sidewalkW: 0.0,
      crossable: false,
      layer: underpass ? -1 : (elevated ? 1 : 0),
    };
  }
  if (c === 'footway' || c === 'pedestrian' || c === 'path' || c === 'steps' || c === 'cycleway') {
    return {
      role: CORRIDOR_PEDESTRIAN_ONLY,
      pedAllowed: true,
      pedPriority: 1.0,
      sidewalkW: Math.max(1.8, Math.min(4.5, (road?.w || 2.4) * 0.5)),
      crossable: false,
      layer: isJpo ? 1 : (underpass ? -1 : (elevated ? 1 : 0)),
    };
  }
  if (c === 'living_street') {
    return {
      role: CORRIDOR_GANG_ALLEY,
      pedAllowed: !elevated && !underpass,
      pedPriority: elevated || underpass ? 0.0 : 0.94,
      sidewalkW: 1.25,
      crossable: !elevated && !underpass,
      layer: underpass ? -1 : (elevated ? 1 : 0),
    };
  }
  if (c === 'residential') {
    return {
      role: CORRIDOR_RESIDENTIAL,
      pedAllowed: !elevated && !underpass,
      pedPriority: elevated || underpass ? 0.0 : 0.84,
      sidewalkW: 1.55,
      crossable: !elevated && !underpass,
      layer: underpass ? -1 : (elevated ? 1 : 0),
    };
  }
  if (c === 'service') {
    return {
      role: CORRIDOR_SERVICE_APRON,
      pedAllowed: !elevated && !underpass,
      pedPriority: elevated || underpass ? 0.0 : 0.72,
      sidewalkW: 1.20,
      crossable: !elevated && !underpass,
      layer: underpass ? -1 : (elevated ? 1 : 0),
    };
  }
  if (c === 'tertiary' || c === 'tertiary_link' || c === 'unclassified') {
    return {
      role: CORRIDOR_COLLECTOR,
      pedAllowed: !elevated && !underpass,
      pedPriority: elevated || underpass ? 0.0 : 0.68,
      sidewalkW: 2.15,
      crossable: !elevated && !underpass,
      layer: underpass ? -1 : (elevated ? 1 : 0),
    };
  }
  if (c === 'primary' || c === 'primary_link' || c === 'secondary' || c === 'secondary_link') {
    return {
      role: CORRIDOR_ARTERIAL,
      pedAllowed: !elevated && !underpass,
      pedPriority: elevated || underpass ? 0.0 : 0.56,
      sidewalkW: 2.75,
      crossable: !elevated && !underpass,
      layer: underpass ? -1 : (elevated ? 1 : 0),
    };
  }
  return {
    role: CORRIDOR_SERVICE_APRON,
    pedAllowed: false,
    pedPriority: 0.0,
    sidewalkW: 0.0,
    crossable: false,
    layer: underpass ? -1 : (elevated ? 1 : 0),
  };
}

function _extractRoadPts(item, q = 0.5) {
  if (item?.pl?.p && item.pl.p.length >= 2) return item.pl.p;
  if (Array.isArray(item?.pts) && item.pts.length >= 2) return item.pts;
  const flat = item?.p || item?.r?.p;
  if (Array.isArray(flat) && flat.length >= 4) {
    const out = new Array(flat.length >> 1);
    for (let i = 0, k = 0; i + 1 < flat.length; i += 2, k++) {
      out[k] = [flat[i] * q, flat[i + 1] * q];
    }
    return out;
  }
  return null;
}

/**
 * Scan every road in JakSim and compile a unified spatial awareness & corridor routing engine.
 *
 * Accepts either runtime `ctx` (`{ ROADS, WORLD_ANCHORS, REC }`) or raw `{ roads, crosswalks, q }`.
 */
export function createRoadSpatialAwareness(input = {}, opts = {}) {
  const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
  const q = opts.q ?? input?.Qd ?? 0.5;
  const rawRoads = Array.isArray(input?.ROADS) && input.ROADS.length
    ? input.ROADS
    : (Array.isArray(input?.roads) ? input.roads : (input?.REC?.r || []));
  const existingCrosswalks = opts.crosswalks
    || input?.WORLD_ANCHORS?.crosswalks
    || input?.crosswalks
    || [];
  const synthesizeCrosswalks = opts.synthesizeCrosswalks !== false;

  // Spatial bucket of existing official crosswalks so we never duplicate an OSM crossing
  const xwGrid = new Map();
  const _addXwGrid = (x, z) => {
    const k = _packCell(Math.floor(x * INV_CELL_M), Math.floor(z * INV_CELL_M));
    let b = xwGrid.get(k);
    if (!b) { b = []; xwGrid.set(k, b); }
    b.push(x, z);
  };
  const _hasXwNear = (x, z, rM) => {
    const r2 = rM * rM;
    const gx = Math.floor(x * INV_CELL_M);
    const gz = Math.floor(z * INV_CELL_M);
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        const b = xwGrid.get(_packCell(gx + dx, gz + dz));
        if (!b) continue;
        for (let i = 0; i < b.length; i += 2) {
          const rx = b[i] - x, rz = b[i + 1] - z;
          if (rx * rx + rz * rz <= r2) return true;
        }
      }
    }
    return false;
  };
  for (let i = 0; i < existingCrosswalks.length; i++) {
    const xw = existingCrosswalks[i];
    if (!xw) continue;
    const mx = xw.mid ? xw.mid[0] : (xw.p0 && xw.p1 ? (xw.p0[0] + xw.p1[0]) * 0.5 : NaN);
    const mz = xw.mid ? xw.mid[1] : (xw.p0 && xw.p1 ? (xw.p0[1] + xw.p1[1]) * 0.5 : NaN);
    if (Number.isFinite(mx) && Number.isFinite(mz)) _addXwGrid(mx, mz);
  }

  /* ---- 1. Scan all roads, segments & topological nodes ---- */
  const roadRecords = [];
  const segGrid = new Map();   // 32 m cell -> Int32 array of segment indices
  const segRoadId = [];
  const segAx = [];
  const segAz = [];
  const segBx = [];
  const segBz = [];
  const segTx = [];
  const segTz = [];
  const segLen = [];

  const nodeLookup = new Map(); // _nodeHashKey(layer, qx, qz) -> nodeId
  const nodeXArr = [];
  const nodeZArr = [];
  const nodeLayerArr = [];
  const nodeDegArr = [];
  const nodeDriveDegArr = [];
  const nodePedDegArr = [];
  const nodeArmMeta = [];       // nodeId -> [{ roadId, edgeDir, tx, tz, w, role, crossable, osmId }]

  const graphEdges = [];        // Directed or undirected walkable corridor edges { a, b, roadId, lenM, cost, role, crossPenalty }

  const roleCounts = new Int32Array(CORRIDOR_ROLE_NAMES.length);
  const regionCounts = Object.create(null);
  let uncoveredRoadCount = 0;
  let totalLengthM = 0;
  let elevatedCount = 0;
  let tunnelCount = 0;
  let onewayCount = 0;
  let namedCount = 0;

  const _getOrCreateNode = (x, z, layer) => {
    // Quantize to 0.5 m grid within identical grade layer (elevated never merges with ground!)
    const qx = Math.round(x * 2);
    const qz = Math.round(z * 2);
    const key = _nodeHashKey(layer, qx, qz);
    let id = nodeLookup.get(key);
    if (id === undefined) {
      id = nodeXArr.length;
      nodeLookup.set(key, id);
      nodeXArr.push(x);
      nodeZArr.push(z);
      nodeLayerArr.push(layer);
      nodeDegArr.push(0);
      nodeDriveDegArr.push(0);
      nodePedDegArr.push(0);
      nodeArmMeta.push([]);
    }
    return id;
  };

  for (let ri = 0; ri < rawRoads.length; ri++) {
    const item = rawRoads[ri];
    if (!item) continue;
    const r = item.r || item;
    const pts = _extractRoadPts(item, q);
    if (!pts || pts.length < 2) continue;

    const cls = classifyRoadCorridor(r);
    const w = Number.isFinite(r.w) && r.w > 0 ? r.w : (cls.role === CORRIDOR_PEDESTRIAN_ONLY ? 2.4 : 5.5);
    const hw = w * 0.5;
    const roadId = roadRecords.length;
    const osmId = String(r.id || `r_${ri}`);
    const streetName = String(r.n || '');
    const oneway = Boolean(r.o);

    roleCounts[cls.role]++;
    if (cls.layer > 0) elevatedCount++;
    else if (cls.layer < 0) tunnelCount++;
    if (oneway) onewayCount++;
    if (streetName) namedCount++;

    let rLen = 0;
    let sumX = 0, sumZ = 0;
    const firstSeg = segAx.length;

    // Track topological chain along polyline vertices
    let prevNodeId = _getOrCreateNode(pts[0][0], pts[0][1], cls.layer);
    let chainLen = 0;
    const isDriveMotorized = cls.role !== CORRIDOR_PEDESTRIAN_ONLY;

    for (let k = 0; k < pts.length - 1; k++) {
      const ax = pts[k][0], az = pts[k][1];
      const bx = pts[k + 1][0], bz = pts[k + 1][1];
      const dx = bx - ax, dz = bz - az;
      const l = Math.hypot(dx, dz);
      if (l < 0.05) continue;
      const tx = dx / l, tz = dz / l;
      rLen += l;
      chainLen += l;
      sumX += (ax + bx) * 0.5 * l;
      sumZ += (az + bz) * 0.5 * l;

      const segIdx = segAx.length;
      segRoadId.push(roadId);
      segAx.push(ax); segAz.push(az);
      segBx.push(bx); segBz.push(bz);
      segTx.push(tx); segTz.push(tz);
      segLen.push(l);

      const pad = hw + cls.sidewalkW + 2.5;
      const gx0 = Math.floor((Math.min(ax, bx) - pad) * INV_CELL_M);
      const gx1 = Math.floor((Math.max(ax, bx) + pad) * INV_CELL_M);
      const gz0 = Math.floor((Math.min(az, bz) - pad) * INV_CELL_M);
      const gz1 = Math.floor((Math.max(az, bz) + pad) * INV_CELL_M);
      for (let gx = gx0; gx <= gx1; gx++) {
        for (let gz = gz0; gz <= gz1; gz++) {
          const ck = _packCell(gx, gz);
          let arr = segGrid.get(ck);
          if (!arr) { arr = []; segGrid.set(ck, arr); }
          arr.push(segIdx);
        }
      }

      const nextNodeId = _getOrCreateNode(bx, bz, cls.layer);
      if (nextNodeId !== prevNodeId) {
        nodeDegArr[prevNodeId]++;
        nodeDegArr[nextNodeId]++;
        if (isDriveMotorized) {
          nodeDriveDegArr[prevNodeId]++;
          nodeDriveDegArr[nextNodeId]++;
        } else {
          nodePedDegArr[prevNodeId]++;
          nodePedDegArr[nextNodeId]++;
        }
        nodeArmMeta[prevNodeId].push({ roadId, osmId, tx, tz, w, hw, role: cls.role, crossable: cls.crossable, segLen: l, ax, az, bx, bz });
        nodeArmMeta[nextNodeId].push({ roadId, osmId, tx: -tx, tz: -tz, w, hw, role: cls.role, crossable: cls.crossable, segLen: l, ax: bx, az: bz, bx: ax, bz: az });

        if (cls.pedAllowed) {
          // Cost multiplier prefers dedicated footways/gangs/residential over busy arterials
          const roleMult = cls.role === CORRIDOR_PEDESTRIAN_ONLY ? 0.90
            : cls.role === CORRIDOR_GANG_ALLEY ? 0.96
            : cls.role === CORRIDOR_RESIDENTIAL ? 1.02
            : cls.role === CORRIDOR_SERVICE_APRON ? 1.08
            : cls.role === CORRIDOR_COLLECTOR ? 1.12
            : 1.24;
          graphEdges.push({
            a: prevNodeId,
            b: nextNodeId,
            roadId,
            lenM: l,
            cost: l * roleMult,
            role: cls.role,
          });
        }
        prevNodeId = nextNodeId;
        chainLen = 0;
      }
    }

    const midX = rLen > 0 ? sumX / rLen : pts[0][0];
    const midZ = rLen > 0 ? sumZ / rLen : pts[0][1];
    const reg = findRegionAt(midX, midZ);
    const regionId = reg ? reg.id : 'uncovered';
    if (!reg) uncoveredRoadCount++;
    regionCounts[regionId] = (regionCounts[regionId] || 0) + 1;
    totalLengthM += rLen;

    roadRecords.push({
      id: roadId,
      osmId,
      streetName,
      roadClass: String(r.c || ''),
      role: cls.role,
      roleName: CORRIDOR_ROLE_NAMES[cls.role],
      w,
      hw,
      sidewalkW: cls.sidewalkW,
      pedAllowed: cls.pedAllowed,
      pedPriority: cls.pedPriority,
      crossable: cls.crossable,
      layer: cls.layer,
      oneway,
      lenM: rLen,
      midX,
      midZ,
      regionId,
      firstSeg,
      segCount: segAx.length - firstSeg,
    });
  }

  /* ---- 2. Classify nodes, build CSR TypedArray adjacency & synthesize intersection crossings ---- */
  const nodeCount = nodeXArr.length;
  const nodeX = Float32Array.from(nodeXArr);
  const nodeZ = Float32Array.from(nodeZArr);
  const nodeLayer = Int8Array.from(nodeLayerArr);
  const nodeDeg = Uint16Array.from(nodeDegArr);
  const nodeKind = new Uint8Array(nodeCount);
  const nodeHasCrossing = new Uint8Array(nodeCount);
  const synthesizedCrosswalks = [];

  let deadEndCount = 0;
  let junctionCount = 0;
  let driveJunctionCount = 0;
  const junctionGrid = new Map();

  for (let ni = 0; ni < nodeCount; ni++) {
    const deg = nodeDeg[ni];
    const dDeg = nodeDriveDegArr[ni];
    if (deg === 1) {
      nodeKind[ni] = NODE_KIND_DEAD_END;
      deadEndCount++;
    } else if (deg === 2) {
      nodeKind[ni] = NODE_KIND_CORNER;
    } else if (deg === 3) {
      nodeKind[ni] = NODE_KIND_T_JUNCTION;
      junctionCount++;
    } else if (deg === 4) {
      nodeKind[ni] = NODE_KIND_CROSSROAD;
      junctionCount++;
    } else if (deg >= 5) {
      nodeKind[ni] = NODE_KIND_MULTI_WAY;
      junctionCount++;
    }
    if (deg >= 3) {
      const ck = _packCell(Math.floor(nodeX[ni] * INV_CELL_M), Math.floor(nodeZ[ni] * INV_CELL_M));
      let arr = junctionGrid.get(ck);
      if (!arr) { arr = []; junctionGrid.set(ck, arr); }
      arr.push(ni);
      if (dDeg >= 2) driveJunctionCount++;
    }

    // Topology-derived semantic intersection crossings on at-grade walkable street junctions
    if (synthesizeCrosswalks && nodeLayer[ni] === 0 && deg >= 3 && dDeg >= 2) {
      const nx = nodeX[ni], nz = nodeZ[ni];
      if (_hasXwNear(nx, nz, 12.0)) {
        nodeHasCrossing[ni] = 1;
        continue;
      }
      const arms = nodeArmMeta[ni];
      // Skip motorway/trunk/busway junctions completely
      let hasForbiddenArm = false;
      for (let ai = 0; ai < arms.length; ai++) {
        const rl = arms[ai].role;
        if (rl === CORRIDOR_TOLL_EXPRESS || rl === CORRIDOR_BUSWAY_BRT) { hasForbiddenArm = true; break; }
      }
      if (hasForbiddenArm) continue;

      // Pick up to 2 widest crossable arms meeting at this intersection and anchor crossings cleanly back from center
      let addedHere = 0;
      for (let ai = 0; ai < arms.length && addedHere < 2; ai++) {
        const arm = arms[ai];
        if (!arm.crossable || arm.segLen < 4.5 || arm.w < 2.8) continue;
        // Back off from intersection center along arm so crossing clears turning radii cleanly
        const backoff = Math.min(arm.segLen * 0.45, Math.max(2.6, arm.hw * 0.65 + 1.4));
        const mx = nx + arm.tx * backoff;
        const mz = nz + arm.tz * backoff;
        if (_hasXwNear(mx, mz, 9.5)) continue;
        // Perpendicular crossing spanning curb-to-curb (+1.4 m sidewalk landings on both sides)
        const px = -arm.tz, pz = arm.tx;
        const halfSpan = arm.hw + 1.45;
        const p0 = [mx - px * halfSpan, mz - pz * halfSpan];
        const p1 = [mx + px * halfSpan, mz + pz * halfSpan];
        synthesizedCrosswalks.push({
          kind: 'topology_crossing',
          p0,
          p1,
          mid: [mx, mz],
          w: Math.min(3.2, Math.max(2.4, arm.w * 0.48)),
          y: 0.25,
          activePeds: 0,
          uncontrolled: true,
          nodeId: ni,
          rdId: arm.osmId,
          trafficHits: [{ id: arm.osmId, point: [mx, mz] }],
        });
        _addXwGrid(mx, mz);
        nodeHasCrossing[ni] = 1;
        addedHere++;
      }
    }
  }

  /* ---- 3. Build CSR TypedArray Graph for Fast Zero-GC Corridor A* & Connected Components ---- */
  const adjCounts = new Int32Array(nodeCount);
  for (let ei = 0; ei < graphEdges.length; ei++) {
    const e = graphEdges[ei];
    adjCounts[e.a]++;
    adjCounts[e.b]++;
  }
  const adjOff = new Int32Array(nodeCount + 1);
  for (let i = 0; i < nodeCount; i++) adjOff[i + 1] = adjOff[i] + adjCounts[i];
  const totalHalfEdges = adjOff[nodeCount];
  const adjTo = new Int32Array(totalHalfEdges);
  const adjRoad = new Int32Array(totalHalfEdges);
  const adjCost = new Float32Array(totalHalfEdges);
  const adjLen = new Float32Array(totalHalfEdges);
  const adjRole = new Uint8Array(totalHalfEdges);
  const cursor = adjOff.slice(0, nodeCount);

  for (let ei = 0; ei < graphEdges.length; ei++) {
    const e = graphEdges[ei];
    const ia = cursor[e.a]++;
    adjTo[ia] = e.b; adjRoad[ia] = e.roadId; adjCost[ia] = e.cost; adjLen[ia] = e.lenM; adjRole[ia] = e.role;
    const ib = cursor[e.b]++;
    adjTo[ib] = e.a; adjRoad[ib] = e.roadId; adjCost[ib] = e.cost; adjLen[ib] = e.lenM; adjRole[ib] = e.role;
  }

  // Live dynamic block mask per road edge (updated by disaster/outage/CFD events)
  const roadBlockedMask = new Uint8Array(roadRecords.length);

  // Connected components via deterministic BFS (lets AI avoid dead disconnected islands!)
  const nodeComp = new Int32Array(nodeCount).fill(-1);
  const bfsQueue = new Int32Array(Math.max(1, nodeCount));
  let compCount = 0;
  let giantCompId = -1;
  let giantCompSize = 0;
  let walkableNodeCount = 0;

  // Spatial grid of walkable graph nodes for O(1) nearest-node snap
  const walkNodeGrid = new Map();
  for (let ni = 0; ni < nodeCount; ni++) {
    if (adjOff[ni] === adjOff[ni + 1]) continue;
    walkableNodeCount++;
    const ck = _packCell(Math.floor(nodeX[ni] * INV_CELL_M), Math.floor(nodeZ[ni] * INV_CELL_M));
    let arr = walkNodeGrid.get(ck);
    if (!arr) { arr = []; walkNodeGrid.set(ck, arr); }
    arr.push(ni);

    if (nodeComp[ni] !== -1) continue;
    const cid = compCount++;
    let head = 0, tail = 0;
    bfsQueue[tail++] = ni;
    nodeComp[ni] = cid;
    while (head < tail) {
      const u = bfsQueue[head++];
      const s0 = adjOff[u], s1 = adjOff[u + 1];
      for (let k = s0; k < s1; k++) {
        const v = adjTo[k];
        if (nodeComp[v] === -1) {
          nodeComp[v] = cid;
          bfsQueue[tail++] = v;
        }
      }
    }
    if (tail > giantCompSize) {
      giantCompSize = tail;
      giantCompId = cid;
    }
  }

  // Convert segment arrays to flat TypedArrays for cache-hot O(1) queries
  const segCount = segAx.length;
  const fSegRoad = Int32Array.from(segRoadId);
  const fSegAx = Float32Array.from(segAx);
  const fSegAz = Float32Array.from(segAz);
  const fSegBx = Float32Array.from(segBx);
  const fSegBz = Float32Array.from(segBz);
  const fSegTx = Float32Array.from(segTx);
  const fSegTz = Float32Array.from(segTz);
  const fSegLen = Float32Array.from(segLen);

  /* ---- 4. O(1) Zero-GC Spatial Awareness Queries ---- */
  function _findNearestCrossingDist(x, z, maxR = 45) {
    const gx = Math.floor(x * INV_CELL_M);
    const gz = Math.floor(z * INV_CELL_M);
    const span = Math.ceil(maxR * INV_CELL_M);
    let bestD2 = maxR * maxR;
    let bestX = NaN, bestZ = NaN;
    for (let dx = -span; dx <= span; dx++) {
      for (let dz = -span; dz <= span; dz++) {
        const b = xwGrid.get(_packCell(gx + dx, gz + dz));
        if (!b) continue;
        for (let i = 0; i < b.length; i += 2) {
          const rx = b[i] - x, rz = b[i + 1] - z;
          const d2 = rx * rx + rz * rz;
          if (d2 < bestD2) { bestD2 = d2; bestX = b[i]; bestZ = b[i + 1]; }
        }
      }
    }
    return bestD2 < maxR * maxR ? { dist: Math.sqrt(bestD2), x: bestX, z: bestZ } : null;
  }

  function queryRoadContext(x, z, refY = 0.24, out = null) {
    const res = out || {};
    res.found = false;
    res.roadId = -1;
    res.osmId = '';
    res.streetName = '';
    res.roadClass = '';
    res.corridorRole = -1;
    res.corridorRoleName = 'none';
    res.pedAllowed = false;
    res.pedPriorityScore = 0;
    res.distToCenterM = Infinity;
    res.distToCurbM = Infinity;
    res.onCarriageway = false;
    res.onSidewalkBand = false;
    res.sidewalkSide = 0;
    res.tangentX = 1;
    res.tangentZ = 0;
    res.nearestJunctionId = -1;
    res.distToJunctionM = Infinity;
    res.nearestCrossingDistM = Infinity;
    res.nearestCrossingX = NaN;
    res.nearestCrossingZ = NaN;
    res.blockedMask = 0;
    const reg = findRegionAt(x, z);
    res.regionId = reg ? reg.id : 'uncovered';

    const wantLayer = refY > 2.2 ? 1 : (refY < -1.5 ? -1 : 0);
    const gx = Math.floor(x * INV_CELL_M);
    const gz = Math.floor(z * INV_CELL_M);

    let bestScore = Infinity;
    let bestSeg = -1;
    let bestD = Infinity;
    let bestCross = 0;

    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        const arr = segGrid.get(_packCell(gx + dx, gz + dz));
        if (!arr) continue;
        for (let i = 0; i < arr.length; i++) {
          const si = arr[i];
          const rd = roadRecords[fSegRoad[si]];
          if (rd.layer !== wantLayer) continue;
          const ax = fSegAx[si], az = fSegAz[si];
          const tx = fSegTx[si], tz = fSegTz[si];
          const len = fSegLen[si];
          let proj = (x - ax) * tx + (z - az) * tz;
          if (proj < 0) proj = 0; else if (proj > len) proj = len;
          const px = ax + tx * proj, pz = az + tz * proj;
          const rx = x - px, rz = z - pz;
          const d = Math.hypot(rx, rz);
          const edgeDist = Math.max(0, d - rd.hw);
          if (edgeDist > 26) continue;
          const score = edgeDist + (d < rd.hw ? -0.25 : 0);
          if (score < bestScore) {
            bestScore = score;
            bestSeg = si;
            bestD = d;
            bestCross = rx * (-tz) + rz * tx;
          }
        }
      }
    }

    if (bestSeg >= 0) {
      const rd = roadRecords[fSegRoad[bestSeg]];
      res.found = true;
      res.roadId = rd.id;
      res.osmId = rd.osmId;
      res.streetName = rd.streetName;
      res.roadClass = rd.roadClass;
      res.corridorRole = rd.role;
      res.corridorRoleName = rd.roleName;
      res.pedAllowed = rd.pedAllowed && roadBlockedMask[rd.id] === 0;
      res.pedPriorityScore = roadBlockedMask[rd.id] === 0 ? rd.pedPriority : 0;
      res.distToCenterM = bestD;
      res.distToCurbM = bestD - rd.hw;
      res.onCarriageway = bestD <= rd.hw;
      res.onSidewalkBand = rd.pedAllowed && bestD > rd.hw && bestD <= rd.hw + rd.sidewalkW + 1.2;
      res.sidewalkSide = bestCross >= 0 ? 1 : -1;
      res.tangentX = fSegTx[bestSeg];
      res.tangentZ = fSegTz[bestSeg];
      res.blockedMask = roadBlockedMask[rd.id];
    }

    // Nearest topological intersection
    let bestJ = -1, bestJD2 = 64 * 64;
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        const jArr = junctionGrid.get(_packCell(gx + dx, gz + dz));
        if (!jArr) continue;
        for (let i = 0; i < jArr.length; i++) {
          const ni = jArr[i];
          if (nodeLayer[ni] !== wantLayer) continue;
          const rx = nodeX[ni] - x, rz = nodeZ[ni] - z;
          const d2 = rx * rx + rz * rz;
          if (d2 < bestJD2) { bestJD2 = d2; bestJ = ni; }
        }
      }
    }
    if (bestJ >= 0) {
      res.nearestJunctionId = bestJ;
      res.distToJunctionM = Math.sqrt(bestJD2);
    }

    const nearXw = _findNearestCrossingDist(x, z, 80);
    if (nearXw) {
      res.nearestCrossingDistM = nearXw.dist;
      res.nearestCrossingX = nearXw.x;
      res.nearestCrossingZ = nearXw.z;
    }

    return res;
  }

  /* ---- 5. Dynamic Disaster / Hazard Corridor Blocking ---- */
  function blockRadius(cx, cz, radiusM, maskBits = CORRIDOR_BLOCK_DISASTER, unblock = false) {
    const r = Math.max(1, radiusM);
    const r2 = r * r;
    const gx0 = Math.floor((cx - r) * INV_CELL_M);
    const gx1 = Math.floor((cx + r) * INV_CELL_M);
    const gz0 = Math.floor((cz - r) * INV_CELL_M);
    const gz1 = Math.floor((cz + r) * INV_CELL_M);
    const touched = new Set();
    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gz = gz0; gz <= gz1; gz++) {
        const arr = segGrid.get(_packCell(gx, gz));
        if (!arr) continue;
        for (let i = 0; i < arr.length; i++) {
          const si = arr[i];
          const ax = fSegAx[si], az = fSegAz[si];
          const tx = fSegTx[si], tz = fSegTz[si];
          const len = fSegLen[si];
          let proj = (cx - ax) * tx + (cz - az) * tz;
          if (proj < 0) proj = 0; else if (proj > len) proj = len;
          const rx = cx - (ax + tx * proj), rz = cz - (az + tz * proj);
          if (rx * rx + rz * rz <= r2) {
            const rid = fSegRoad[si];
            if (!touched.has(rid)) {
              touched.add(rid);
              if (unblock) roadBlockedMask[rid] &= ~maskBits;
              else roadBlockedMask[rid] |= maskBits;
            }
          }
        }
      }
    }
    return touched.size;
  }

  function clearBlocks() {
    roadBlockedMask.fill(0);
  }

  /* ---- 6. Citywide Zero-GC CSR TypedArray Corridor A* Router ---- */
  function findNearestWalkNode(x, z, maxR = 96, requireComp = -1) {
    const gx = Math.floor(x * INV_CELL_M);
    const gz = Math.floor(z * INV_CELL_M);
    const span = Math.max(1, Math.ceil(maxR * INV_CELL_M));
    let best = -1;
    let bestD2 = maxR * maxR;
    for (let dx = -span; dx <= span; dx++) {
      for (let dz = -span; dz <= span; dz++) {
        const arr = walkNodeGrid.get(_packCell(gx + dx, gz + dz));
        if (!arr) continue;
        for (let i = 0; i < arr.length; i++) {
          const ni = arr[i];
          if (requireComp >= 0 && nodeComp[ni] !== requireComp) continue;
          const rx = nodeX[ni] - x, rz = nodeZ[ni] - z;
          const d2 = rx * rx + rz * rz;
          if (d2 < bestD2) { bestD2 = d2; best = ni; }
        }
      }
    }
    return best;
  }

  // Pre-allocated A* scratch arrays (zero per-call GC!)
  const _gScore = new Float32Array(Math.max(1, nodeCount));
  const _parent = new Int32Array(Math.max(1, nodeCount));
  const _parentRoad = new Int32Array(Math.max(1, nodeCount));
  const _seenStamp = new Uint32Array(Math.max(1, nodeCount));
  const _closedStamp = new Uint32Array(Math.max(1, nodeCount));
  let _curStamp = 1;
  const _heapNode = new Int32Array(Math.min(65536, Math.max(256, nodeCount)));
  const _heapF = new Float32Array(_heapNode.length);
  const _revNodes = new Int32Array(1024);
  const _revRoads = new Int32Array(1024);

  function planCorridorRoute(sx, sz, gx, gz, outX, outZ, maxPts = 48, optsPlan = null) {
    const startNode = findNearestWalkNode(sx, sz, optsPlan?.snapRadiusM ?? 110);
    if (startNode < 0) return 0;
    const goalNode = findNearestWalkNode(gx, gz, optsPlan?.snapRadiusM ?? 110, nodeComp[startNode]);
    if (goalNode < 0) return 0;

    if (startNode === goalNode) {
      outX[0] = gx; outZ[0] = gz;
      if (optsPlan?.outMeta) {
        optsPlan.outMeta.totalDistM = Math.hypot(gx - sx, gz - sz);
        optsPlan.outMeta.streets = [];
        optsPlan.outMeta.crossingCount = 0;
        optsPlan.outMeta.nodesExpanded = 1;
      }
      return 1;
    }

    _curStamp = (_curStamp + 1) >>> 0;
    if (_curStamp === 0) { _seenStamp.fill(0); _closedStamp.fill(0); _curStamp = 1; }
    const stamp = _curStamp;

    const goalX = nodeX[goalNode], goalZ = nodeZ[goalNode];
    const maxExp = optsPlan?.maxExpansions ?? 14000;
    const heuristicWeight = optsPlan?.heuristicWeight ?? 1.12;
    const maxHeap = _heapNode.length - 2;

    let heapLen = 0;
    const _push = (nId, fVal) => {
      if (heapLen >= maxHeap) return;
      let i = heapLen++;
      _heapNode[i] = nId;
      _heapF[i] = fVal;
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (_heapF[p] <= _heapF[i]) break;
        const tn = _heapNode[p]; _heapNode[p] = _heapNode[i]; _heapNode[i] = tn;
        const tf = _heapF[p]; _heapF[p] = _heapF[i]; _heapF[i] = tf;
        i = p;
      }
    };
    const _pop = () => {
      const top = _heapNode[0];
      heapLen--;
      if (heapLen > 0) {
        _heapNode[0] = _heapNode[heapLen];
        _heapF[0] = _heapF[heapLen];
        let i = 0;
        for (;;) {
          const l = (i << 1) + 1, r = l + 1;
          let s = i;
          if (l < heapLen && _heapF[l] < _heapF[s]) s = l;
          if (r < heapLen && _heapF[r] < _heapF[s]) s = r;
          if (s === i) break;
          const tn = _heapNode[i]; _heapNode[i] = _heapNode[s]; _heapNode[s] = tn;
          const tf = _heapF[i]; _heapF[i] = _heapF[s]; _heapF[s] = tf;
          i = s;
        }
      }
      return top;
    };

    _seenStamp[startNode] = stamp;
    _gScore[startNode] = 0;
    _parent[startNode] = -1;
    _parentRoad[startNode] = -1;
    _push(startNode, Math.hypot(goalX - nodeX[startNode], goalZ - nodeZ[startNode]) * heuristicWeight);

    let found = false;
    let expansions = 0;
    while (heapLen > 0 && expansions < maxExp) {
      const u = _pop();
      if (_closedStamp[u] === stamp) continue;
      _closedStamp[u] = stamp;
      expansions++;
      if (u === goalNode) { found = true; break; }

      const gu = _gScore[u];
      const s0 = adjOff[u], s1 = adjOff[u + 1];
      for (let k = s0; k < s1; k++) {
        const rid = adjRoad[k];
        if (roadBlockedMask[rid] !== 0) continue;
        const v = adjTo[k];
        if (_closedStamp[v] === stamp) continue;
        const ng = gu + adjCost[k];
        if (_seenStamp[v] !== stamp || ng + 0.01 < _gScore[v]) {
          _seenStamp[v] = stamp;
          _gScore[v] = ng;
          _parent[v] = u;
          _parentRoad[v] = rid;
          const h = Math.hypot(goalX - nodeX[v], goalZ - nodeZ[v]);
          _push(v, ng + h * heuristicWeight);
        }
      }
    }

    if (!found) return 0;

    // Backtrack node sequence
    let rawN = 0;
    let cur = goalNode;
    while (cur >= 0 && rawN < _revNodes.length) {
      _revNodes[rawN] = cur;
      _revRoads[rawN] = _parentRoad[cur];
      rawN++;
      cur = _parent[cur];
    }
    // Reverse in-place
    for (let i = 0, j = rawN - 1; i < j; i++, j--) {
      const tn = _revNodes[i]; _revNodes[i] = _revNodes[j]; _revNodes[j] = tn;
      const tr = _revRoads[i]; _revRoads[i] = _revRoads[j]; _revRoads[j] = tr;
    }

    // Collect street names, crossing count, total length, and downsample cleanly to maxPts
    let totalDistM = 0;
    let crossingCount = 0;
    const streets = optsPlan?.outMeta ? [] : null;
    let lastStreet = '';
    for (let i = 1; i < rawN; i++) {
      const a = _revNodes[i - 1], b = _revNodes[i];
      totalDistM += Math.hypot(nodeX[b] - nodeX[a], nodeZ[b] - nodeZ[a]);
      if (nodeHasCrossing[b]) crossingCount++;
      if (streets) {
        const rid = _revRoads[i];
        const nm = rid >= 0 ? roadRecords[rid]?.streetName : '';
        if (nm && nm !== lastStreet) {
          streets.push(nm);
          lastStreet = nm;
        }
      }
    }

    // Keep key turn / junction / spaced corridor waypoints up to maxPts
    const limit = Math.max(2, maxPts);
    let outN = 0;
    let accDist = 0;
    const minStepM = Math.max(12, totalDistM / Math.max(4, limit - 2));
    for (let i = 1; i < rawN; i++) {
      const prev = _revNodes[i - 1];
      const ni = _revNodes[i];
      const segD = Math.hypot(nodeX[ni] - nodeX[prev], nodeZ[ni] - nodeZ[prev]);
      accDist += segD;
      const isLast = (i === rawN - 1);
      const isJunc = nodeDeg[ni] >= 3;
      if ((isLast || accDist >= minStepM || (isJunc && accDist >= 8)) && outN < limit - 1) {
        outX[outN] = nodeX[ni];
        outZ[outN] = nodeZ[ni];
        outN++;
        accDist = 0;
      }
    }
    // Append exact destination if distinct from last waypoint
    if (outN === 0 || Math.hypot(outX[outN - 1] - gx, outZ[outN - 1] - gz) > 1.0) {
      if (outN < limit) {
        outX[outN] = gx; outZ[outN] = gz; outN++;
      } else {
        outX[limit - 1] = gx; outZ[limit - 1] = gz;
      }
    }

    if (optsPlan?.outMeta) {
      optsPlan.outMeta.totalDistM = totalDistM;
      optsPlan.outMeta.streets = streets;
      optsPlan.outMeta.crossingCount = crossingCount;
      optsPlan.outMeta.nodesExpanded = expansions;
      optsPlan.outMeta.rawNodes = rawN;
    }
    return outN;
  }

  const buildMs = typeof performance !== 'undefined' ? +(performance.now() - t0).toFixed(2) : 0;

  function getAudit() {
    const byRole = {};
    for (let i = 0; i < CORRIDOR_ROLE_NAMES.length; i++) byRole[CORRIDOR_ROLE_NAMES[i]] = roleCounts[i];
    let blockedCount = 0;
    for (let i = 0; i < roadBlockedMask.length; i++) if (roadBlockedMask[i]) blockedCount++;
    return {
      buildMs,
      totalRoads: roadRecords.length,
      totalSegments: segCount,
      totalLengthKm: +(totalLengthM / 1000).toFixed(2),
      namedRoads: namedCount,
      onewayRoads: onewayCount,
      elevatedRoads: elevatedCount,
      tunnelRoads: tunnelCount,
      byRole,
      topologyNodes: nodeCount,
      walkableNodes: walkableNodeCount,
      walkableEdges: graphEdges.length,
      junctions3Plus: junctionCount,
      driveJunctions: driveJunctionCount,
      deadEnds: deadEndCount,
      connectedComponents: compCount,
      giantComponentNodes: giantCompSize,
      giantComponentSharePct: walkableNodeCount > 0 ? +((giantCompSize / walkableNodeCount) * 100).toFixed(1) : 0,
      existingCrosswalks: existingCrosswalks.length,
      synthesizedCrosswalks: synthesizedCrosswalks.length,
      uncoveredRoads: uncoveredRoadCount,
      blockedRoads: blockedCount,
      byRegion: { ...regionCounts },
    };
  }

  /**
   * Read-only spatial query returning corridor segments near `(cx, cz)` for debug overlay rendering.
   */
  function collectDebugCorridorsNear(cx, cz, radiusM = 110, maxSegs = 600) {
    const out = [];
    const seen = new Set();
    const gx0 = Math.floor((cx - radiusM) * INV_CELL_M);
    const gx1 = Math.floor((cx + radiusM) * INV_CELL_M);
    const gz0 = Math.floor((cz - radiusM) * INV_CELL_M);
    const gz1 = Math.floor((cz + radiusM) * INV_CELL_M);
    const r2 = radiusM * radiusM;
    for (let gx = gx0; gx <= gx1 && out.length < maxSegs; gx++) {
      for (let gz = gz0; gz <= gz1 && out.length < maxSegs; gz++) {
        const arr = segGrid.get(_packCell(gx, gz));
        if (!arr) continue;
        for (let i = 0; i < arr.length && out.length < maxSegs; i++) {
          const si = arr[i];
          if (seen.has(si)) continue;
          seen.add(si);
          const ax = fSegAx[si], az = fSegAz[si], bx = fSegBx[si], bz = fSegBz[si];
          const mx = (ax + bx) * 0.5, mz = (az + bz) * 0.5;
          if ((mx - cx) ** 2 + (mz - cz) ** 2 > r2) continue;
          const rd = roadRecords[fSegRoad[si]];
          if (rd.layer !== 0) continue;
          out.push({ ax, az, bx, bz, role: rd.role, blocked: roadBlockedMask[rd.id] !== 0, hw: rd.hw });
        }
      }
    }
    return out;
  }

  return {
    roads: roadRecords,
    synthesizedCrosswalks,
    nodeCount,
    nodeX,
    nodeZ,
    nodeLayer,
    nodeDeg,
    nodeKind,
    nodeHasCrossing,
    nodeComp,
    giantCompId,
    queryRoadContext,
    planCorridorRoute,
    findNearestWalkNode,
    blockRadius,
    clearBlocks,
    collectDebugCorridorsNear,
    getAudit,
  };
}
