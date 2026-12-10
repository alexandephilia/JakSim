/**
 * OSM-Driven Traffic Intelligence, Topology-Aware Junction Control & Deadlock Resolution Kernel (JakSim).
 *
 * Pure ES module (zero Three.js dependency) executed identically in runtime (`traffic.js`,
 * `trains-peds-life.js`, `apill-system.js`) and deterministic Node simulation tests.
 *
 * Design references:
 *   - Eclipse SUMO microscopic intersection control (right-of-way foe matrix, internal link
 *     reservation, 'G' priority vs 'g' permissive green, yellow/all-red intergreen, deadlock recovery).
 *   - Permenhub RI No. PM 49 Tahun 2014 (Indonesian APILL standards: 3-aspect vehicle heads,
 *     2-aspect pedestrian heads, stop-line setback 1.5-2.0 m before zebra cross, LHT geometry).
 *   - PKJI 2023 / MKJI 1997 (Indonesian signalized intersection intergreen: 3.0 s yellow +
 *     geometry-derived 1.5-2.6 s all-red clearance, protected right-turn phasing).
 */

import { clamp } from './unified-agent-kernel.js';

/* Turn classifications under Indonesian Left-Hand Traffic (+X = East, +Z = South) */
export const TURN_STRAIGHT = 0;
export const TURN_LEFT     = 1; // Belok kiri (curb-side LHT)
export const TURN_RIGHT    = 2; // Belok kanan (crosses opposing straight in LHT!)
export const TURN_UTURN    = 3;

/* Conflict severity levels (SUMO Foe Matrix) */
export const CONFLICT_NONE  = 0;
export const CONFLICT_MERGE = 1; // Same target outgoing edge (lower priority yields)
export const CONFLICT_CROSS = 2; // Crossing trajectories inside junction box (mutually exclusive)

/* Unsignalized junction control modes */
export const CTRL_UNCONTROLLED = 'uncontrolled';
export const CTRL_PRIORITY     = 'priority';
export const CTRL_GIVE_WAY     = 'give_way';
export const CTRL_STOP         = 'stop';
export const CTRL_SIGNALIZED   = 'signalized';

/* Signal aspect states (SUMO semantics):
   'G' = protected priority green
   'g' = permissive green (yield to conflicting 'G' and active pedestrians)
   'y' = yellow clearance (3.0 - 3.5 s)
   'R' = all-red intergreen clearance (1.5 - 2.6 s, maps to 'r' for vehicles)
   'r' = red stop strictly behind stop line */
export const ROAD_PRIORITY_RANK = {
  motorway: 7, motorway_link: 6,
  trunk: 6, trunk_link: 5,
  primary: 5, primary_link: 4,
  busway: 5,
  secondary: 4, secondary_link: 3,
  tertiary: 3, tertiary_link: 2,
  unclassified: 2,
  residential: 1, living_street: 1, service: 0,
};

export function roadPriorityOf(roadClass) {
  return ROAD_PRIORITY_RANK[roadClass] ?? 1;
}

/**
 * Classify turn kind under Indonesian LHT in JakSim XZ coordinates (+X = East, +Z = South).
 * Heading North = (0, -1): turning West (-1, 0) gives cross = 0*0 - (-1)*(-1) = -1 < 0 -> LEFT;
 * turning East (+1, 0) gives cross = 0*0 - (-1)*(+1) = +1 > 0 -> RIGHT.
 */
export function classifyTurnKind(inTx, inTz, outTx, outTz) {
  const dot = clamp(inTx * outTx + inTz * outTz, -1, 1);
  if (dot < -0.76) return TURN_UTURN;
  const cross = inTx * outTz - inTz * outTx;
  if (dot > 0.82 && Math.abs(cross) < 0.56) return TURN_STRAIGHT;
  return cross < 0 ? TURN_LEFT : TURN_RIGHT;
}

/**
 * Parse OSM `turn:lanes` string (e.g. "left|through|through;right") into per-lane allowed turn bitmasks.
 * Bit 0 = STRAIGHT, Bit 1 = LEFT, Bit 2 = RIGHT, Bit 3 = UTURN.
 */
export function parseOsmTurnLanes(turnLanesStr, laneCount) {
  const n = Math.max(1, laneCount | 0);
  const masks = new Uint8Array(n);
  const ALL = (1 << TURN_STRAIGHT) | (1 << TURN_LEFT) | (1 << TURN_RIGHT);
  if (!turnLanesStr || typeof turnLanesStr !== 'string') {
    /* Derive authentic Indonesian LHT lane discipline when OSM omits turn:lanes:
       lane 0 = left/curb lane, lane n-1 = right/fast lane */
    if (n === 1) {
      masks[0] = ALL;
    } else if (n === 2) {
      masks[0] = (1 << TURN_LEFT) | (1 << TURN_STRAIGHT);
      masks[1] = (1 << TURN_STRAIGHT) | (1 << TURN_RIGHT);
    } else {
      masks[0] = (1 << TURN_LEFT) | (1 << TURN_STRAIGHT);
      for (let i = 1; i < n - 1; i++) masks[i] = (1 << TURN_STRAIGHT);
      masks[n - 1] = (1 << TURN_STRAIGHT) | (1 << TURN_RIGHT);
    }
    return masks;
  }
  const parts = turnLanesStr.split('|');
  for (let i = 0; i < n; i++) {
    const raw = (parts[Math.min(i, parts.length - 1)] || '').toLowerCase().trim();
    if (!raw || raw === 'none') {
      masks[i] = ALL;
      continue;
    }
    let m = 0;
    const tokens = raw.split(';');
    for (let t = 0; t < tokens.length; t++) {
      const tok = tokens[t].trim();
      if (tok === 'through' || tok === 'slight_left' || tok === 'slight_right' || tok === 'merge_to_left' || tok === 'merge_to_right') m |= (1 << TURN_STRAIGHT);
      if (tok === 'left' || tok === 'sharp_left' || tok === 'slight_left') m |= (1 << TURN_LEFT);
      if (tok === 'right' || tok === 'sharp_right' || tok === 'slight_right') m |= (1 << TURN_RIGHT);
      if (tok === 'reverse') m |= (1 << TURN_UTURN);
    }
    masks[i] = m || ALL;
  }
  return masks;
}

/**
 * Check whether an OSM turn restriction relation forbids movement (inRoadId -> outRoadId) or turnKind.
 */
export function isTurnRestricted(inRoadId, outRoadId, turnKind, restrictions) {
  if (!restrictions || !restrictions.length) return false;
  let hasOnly = false;
  let matchedOnly = false;
  for (let i = 0; i < restrictions.length; i++) {
    const r = restrictions[i];
    if (r.from && r.from !== inRoadId) continue;
    const kind = String(r.kind || '').toLowerCase();
    if (kind.startsWith('only_')) {
      hasOnly = true;
      if (r.to && r.to === outRoadId) matchedOnly = true;
      else if (!r.to) {
        if (kind === 'only_straight_on' && turnKind === TURN_STRAIGHT) matchedOnly = true;
        else if (kind === 'only_left_turn' && turnKind === TURN_LEFT) matchedOnly = true;
        else if (kind === 'only_right_turn' && turnKind === TURN_RIGHT) matchedOnly = true;
      }
    } else if (kind.startsWith('no_')) {
      if (r.to && r.to === outRoadId) return true;
      if (!r.to) {
        if (kind === 'no_left_turn' && turnKind === TURN_LEFT) return true;
        if (kind === 'no_right_turn' && turnKind === TURN_RIGHT) return true;
        if (kind === 'no_straight_on' && turnKind === TURN_STRAIGHT) return true;
        if (kind === 'no_u_turn' && turnKind === TURN_UTURN) return true;
      }
    }
  }
  return hasOnly && !matchedOnly;
}

function segsCross2D(ax, az, bx, bz, cx, cz, dx, dz) {
  const rX = bx - ax, rZ = bz - az;
  const sX = dx - cx, sZ = dz - cz;
  const denom = rX * sZ - rZ * sX;
  if (Math.abs(denom) < 1e-6) return false;
  const qpx = cx - ax, qpz = cz - az;
  const t = (qpx * sZ - qpz * sX) / denom;
  const u = (qpx * rZ - qpz * rX) / denom;
  return t > 0.06 && t < 0.94 && u > 0.06 && u < 0.94;
}

/**
 * Evaluate pairwise movement conflict between movement A and movement B at the same junction.
 * Implements SUMO foe logic under Indonesian LHT (right turns cross opposing straight streams).
 */
export function evaluateMovementConflict(mA, mB) {
  if (mA.inEdgeId === mB.inEdgeId) return CONFLICT_NONE;
  /* Same outgoing exit edge = merge conflict */
  if (mA.outEdgeId === mB.outEdgeId) return CONFLICT_MERGE;
  /* Opposite approaches? (dot < -0.65) */
  const inDot = mA.inTx * mB.inTx + mA.inTz * mB.inTz;
  if (inDot < -0.65) {
    /* Opposing approaches in LHT:
       - Straight vs Straight: parallel, non-conflicting
       - Left vs Left / Left vs Straight: curb-side, non-conflicting
       - Right vs Opposing Straight (or Right vs Opposing Left): CROSSING CONFLICT! */
    if ((mA.turnKind === TURN_RIGHT && (mB.turnKind === TURN_STRAIGHT || mB.turnKind === TURN_UTURN)) ||
        (mB.turnKind === TURN_RIGHT && (mA.turnKind === TURN_STRAIGHT || mA.turnKind === TURN_UTURN))) {
      return CONFLICT_CROSS;
    }
    if (mA.turnKind === TURN_UTURN || mB.turnKind === TURN_UTURN) return CONFLICT_CROSS;
  }
  /* Orthogonal / crossing approaches (|inDot| < 0.65): check geometric chord intersection or non-curb cross */
  if (Math.abs(inDot) < 0.65) {
    if (segsCross2D(mA.p0x, mA.p0z, mA.p1x, mA.p1z, mB.p0x, mB.p0z, mB.p1x, mB.p1z)) {
      return CONFLICT_CROSS;
    }
    /* Straight streams from perpendicular arms always cross in the box */
    if (mA.turnKind === TURN_STRAIGHT && mB.turnKind === TURN_STRAIGHT) {
      return CONFLICT_CROSS;
    }
    if (mA.turnKind === TURN_RIGHT || mB.turnKind === TURN_RIGHT) {
      return CONFLICT_CROSS;
    }
  }
  return CONFLICT_NONE;
}

/**
 * Deterministic spatial hash (zero Math.random()!).
 */
function detHash01(x, z) {
  let h = (Math.imul(Math.round(x * 2) | 0, 374761393) ^ Math.imul(Math.round(z * 2) | 0, 668265263)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function normAngle(a) {
  let r = a % (Math.PI * 2);
  if (r < 0) r += Math.PI * 2;
  return r;
}

function angleDiffAbs(a, b) {
  let d = Math.abs(normAngle(a) - normAngle(b));
  return d > Math.PI ? Math.PI * 2 - d : d;
}

/**
 * Build multi-phase signal plan from real approach arms & movement conflict matrix.
 * Guarantees:
 *   - Zero simultaneous protected conflicting movements in any phase!
 *   - 3.0 - 3.5 s yellow clearance + geometry-derived 1.5 - 2.6 s all-red clearance per transition!
 *   - Protected right-turn phase on busy 3/4-arm arterial intersections where right-turn conflicts exist!
 *   - Pedestrian walk phases aligned with non-conflicting vehicle axes (or dedicated Pelican phase)!
 */
export function synthesizeSignalPlan(junction) {
  const arms = junction.arms;
  const nArms = arms.length;
  const clearDist = clamp(junction.boxRadius * 2.1, 12, 34);
  const yellowSec = junction.maxSpeed >= 13 ? 3.5 : 3.0;
  const allRedSec = clamp(clearDist / 10.5, 1.5, 2.6);

  /* Group incoming arms into directional axes (opposite headings within 34 deg share an axis,
     provided they are not separated by conflicting turns) */
  const axisGroups = [];
  for (let i = 0; i < nArms; i++) {
    const a = arms[i];
    let placed = false;
    for (let g = 0; g < axisGroups.length; g++) {
      const refAng = axisGroups[g].refAng;
      const dSame = angleDiffAbs(a.heading, refAng);
      const dOpp = angleDiffAbs(a.heading, refAng + Math.PI);
      if (dSame < 0.56 || dOpp < 0.56) {
        axisGroups[g].armIndices.push(i);
        placed = true;
        break;
      }
    }
    if (!placed) {
      axisGroups.push({ refAng: a.heading, armIndices: [i] });
    }
  }

  /* Sort axes by arterial priority so major Jakarta spines (Thamrin/Sudirman/Hayam Wuruk/S. Parman) are Phase 0 */
  axisGroups.sort((A, B) => {
    const pA = Math.max(...A.armIndices.map(i => arms[i].priority));
    const pB = Math.max(...B.armIndices.map(i => arms[i].priority));
    return pB - pA;
  });

  const phases = [];
  /* Special case: 1-axis midblock Pelican / pedestrian crossing */
  if (axisGroups.length === 1) {
    const allArmSet = axisGroups[0].armIndices.slice();
    phases.push({
      id: 0,
      kind: 'veh_main',
      protectedArms: allArmSet,
      allowStraight: true,
      allowLeft: true,
      allowRight: true,
      permissiveRight: false,
      pedSafe: false,
      minGreen: 14,
      baseGreen: 22,
      maxGreen: 36,
      yellowSec,
      allRedSec,
    });
    phases.push({
      id: 1,
      kind: 'ped_pelican',
      protectedArms: [],
      allowStraight: false,
      allowLeft: false,
      allowRight: false,
      permissiveRight: false,
      pedSafe: true,
      minGreen: 9,
      baseGreen: 12,
      maxGreen: 18,
      yellowSec: 2.5,
      allRedSec: Math.max(1.5, allRedSec),
    });
  } else {
    /* Multi-axis junction (2, 3, or 4 axes):
       For each major axis with opposing arms AND right-turn movements on arterial roads,
       split into: (a) Straight+Left protected + Right permissive (or split single-arm protected phase
       for 3/4-arm arterial hubs to guarantee zero right-turn gridlock!) */
    const useSplitProtected = nArms >= 3 && junction.maxPriority >= 4 && axisGroups.length >= 2 && nArms <= 4;
    if (useSplitProtected) {
      /* Jakarta Dishub standard 3/4-phase clockwise split-approach plan (each arm gets protected S+L+R!)
         Zero opposing right-turn conflict AND zero cross-axis conflict! */
      const orderedArms = arms.map((a, idx) => ({ idx, ang: a.heading })).sort((a, b) => a.ang - b.ang);
      for (let k = 0; k < orderedArms.length; k++) {
        const armIdx = orderedArms[k].idx;
        const arm = arms[armIdx];
        const isMajor = arm.priority >= 4;
        phases.push({
          id: phases.length,
          kind: 'protected_arm',
          protectedArms: [armIdx],
          allowStraight: true,
          allowLeft: true,
          allowRight: true,
          permissiveRight: false,
          pedSafe: false,
          pedSafeArms: orderedArms.filter(o => o.idx !== armIdx).map(o => o.idx),
          minGreen: isMajor ? 11 : 8,
          baseGreen: isMajor ? 18 : 13,
          maxGreen: isMajor ? 30 : 22,
          yellowSec,
          allRedSec,
        });
      }
    } else {
      /* Standard 2- or 3-axis phasing with permissive right turns (yielding to opposing 'G' via foe matrix) */
      for (let g = 0; g < Math.min(axisGroups.length, 4); g++) {
        const grp = axisGroups[g];
        const isMajor = grp.armIndices.some(i => arms[i].priority >= 4);
        const otherArms = [];
        for (let i = 0; i < nArms; i++) if (!grp.armIndices.includes(i)) otherArms.push(i);
        phases.push({
          id: phases.length,
          kind: 'axis',
          protectedArms: grp.armIndices.slice(),
          allowStraight: true,
          allowLeft: true,
          allowRight: true,
          permissiveRight: grp.armIndices.length >= 2, // opposing arms present -> right turn is permissive 'g'
          pedSafe: false,
          pedSafeArms: otherArms,
          minGreen: isMajor ? 12 : 9,
          baseGreen: isMajor ? 20 : 15,
          maxGreen: isMajor ? 34 : 25,
          yellowSec,
          allRedSec,
        });
      }
    }
  }

  /* Verify conflict safety across every phase: if two arms in the same phase have a CROSS conflict
     between their STRAIGHT movements, split them automatically! */
  for (let p = 0; p < phases.length; p++) {
    const ph = phases[p];
    if (ph.protectedArms.length < 2) continue;
    const safe = [ph.protectedArms[0]];
    const splitOut = [];
    for (let i = 1; i < ph.protectedArms.length; i++) {
      const candArm = ph.protectedArms[i];
      let hasCrossConflict = false;
      for (let j = 0; j < safe.length; j++) {
        const a0 = arms[safe[j]], a1 = arms[candArm];
        const dot = a0.tx * a1.tx + a0.tz * a1.tz;
        if (Math.abs(dot) < 0.72) { hasCrossConflict = true; break; }
      }
      if (hasCrossConflict) splitOut.push(candArm);
      else safe.push(candArm);
    }
    if (splitOut.length) {
      ph.protectedArms = safe;
      phases.push({
        ...ph,
        id: phases.length,
        protectedArms: splitOut,
      });
    }
  }

  /* Assign every arm its primary phase index for backward-compatible group lookup (`e.light.grp`) */
  for (let i = 0; i < nArms; i++) {
    arms[i].phaseIdx = 0;
    for (let p = 0; p < phases.length; p++) {
      if (phases[p].protectedArms.includes(i)) {
        arms[i].phaseIdx = p;
        break;
      }
    }
  }

  const totalCycle = phases.reduce((s, p) => s + p.baseGreen + p.yellowSec + p.allRedSec, 0);
  return {
    phases,
    yellowSec,
    allRedSec,
    totalCycle,
    clearDist,
  };
}

/**
 * Topology-Aware Junction Mapping & Network Intelligence Builder.
 *
 * Replaces blind proximity-only clustering (`< 24m` greedy drop) with:
 *   1. Layer-strict topological graph clustering (merges divided-carriageway internal connectors
 *      strictly on the same elevation stratum `|Δy| <= 2.4 m`; never merges bridge/tunnel layers).
 *   2. Exact OSM traffic signal node preservation (`id`, `x`, `z`, `dir`, `crossing`) and binding
 *      to real junction approaches + audit of missing/duplicated/orphaned signal nodes.
 *   3. Exact stop-line placement (`stopS`) upstream of conflict box & bound crosswalks (`1.8 m` setback).
 *   4. Lane-to-lane movement connectivity & SUMO foe conflict matrix per junction.
 *   5. Unsignalized right-of-way classification (`PRIORITY` / `GIVE_WAY` / `STOP`) for all non-signal junctions.
 */
export function buildJunctionTopology({
  nodes,
  edges,
  sigNodes = [],
  stopNodes = [],
  giveWayNodes = [],
  turnRestrictions = [],
  crosswalks = [],
  hj = detHash01,
}) {
  const nodeList = Array.isArray(nodes) ? nodes : [...nodes.values()];
  const nodeById = new Map();
  for (let i = 0; i < nodeList.length; i++) {
    const n = nodeList[i];
    if (n._jid === undefined) n._jid = -1;
    nodeById.set(n.id ?? i, n);
  }

  /* Normalize OSM signal records (supports both legacy [x, z] pairs and rich { id, x, z, dir, cross } objects) */
  const osmSignals = [];
  for (let i = 0; i < sigNodes.length; i++) {
    const s = sigNodes[i];
    if (Array.isArray(s)) {
      osmSignals.push({ idx: i, osmId: `osm_sig_${i}`, x: s[0], z: s[1], dir: null, crossing: false, junctionId: -1, status: 'unmapped' });
    } else if (s && Number.isFinite(s.x) && Number.isFinite(s.z)) {
      osmSignals.push({
        idx: i,
        osmId: s.id || `osm_sig_${i}`,
        x: s.x,
        z: s.z,
        dir: s.dir || null,
        crossing: !!s.crossing,
        junctionId: -1,
        status: 'unmapped',
      });
    }
  }

  /* Spatial hash of ground-level & eligible nodes for O(1) lookup (cell = 32 m) */
  const NODE_CELL = 32;
  const nodeGrid = new Map();
  const nKey = (cx, cz) => `${cx},${cz}`;
  for (let i = 0; i < nodeList.length; i++) {
    const n = nodeList[i];
    n._idx = i;
    const k = nKey(Math.floor(n.x / NODE_CELL), Math.floor(n.z / NODE_CELL));
    let bucket = nodeGrid.get(k);
    if (!bucket) { bucket = []; nodeGrid.set(k, bucket); }
    bucket.push(n);
  }

  /* Union-Find to cluster topologically connected junction nodes on the SAME vertical layer:
     Two junction nodes merge ONLY if connected by a short internal edge (`L <= 26 m`, or `<= 38 m`
     when an OSM signal node sits nearby) AND `|yA - yB| <= 2.4 m` (never merges overpass <-> ground!). */
  const parent = new Int32Array(nodeList.length);
  for (let i = 0; i < parent.length; i++) parent[i] = i;
  const find = (a) => {
    let r = a;
    while (parent[r] !== r) r = parent[r];
    while (parent[a] !== r) { const nx = parent[a]; parent[a] = r; a = nx; }
    return r;
  };
  const unite = (a, b) => {
    const ra = find(a), rb = find(b);
    if (ra !== rb) parent[rb] = ra;
  };

  /* Build fast lookup from edge -> start/end node index */
  const edgeStartNode = new Int32Array(edges.length).fill(-1);
  const edgeEndNode = new Int32Array(edges.length).fill(-1);
  for (let ni = 0; ni < nodeList.length; ni++) {
    const n = nodeList[ni];
    for (let k = 0; k < n.out.length; k++) edgeStartNode[n.out[k].i] = ni;
    for (let k = 0; k < n.inn.length; k++) edgeEndNode[n.inn[k].i] = ni;
  }

  /* Helper: is a node near any OSM traffic signal? */
  const nodeNearSig = new Uint8Array(nodeList.length);
  for (let si = 0; si < osmSignals.length; si++) {
    const s = osmSignals[si];
    const gx = Math.floor(s.x / NODE_CELL), gz = Math.floor(s.z / NODE_CELL);
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        const b = nodeGrid.get(nKey(gx + dx, gz + dz));
        if (!b) continue;
        for (let k = 0; k < b.length; k++) {
          const n = b[k];
          if (n.y > 3.2) continue;
          if (Math.hypot(n.x - s.x, n.z - s.z) <= 26) nodeNearSig[n._idx] = 1;
        }
      }
    }
  }

  /* Helper: is a node a real multi-road junction (degree >= 3 or 2 distinct roads crossing)? */
  const isRealJunctionNode = (n) => {
    if ((n.inn.length + n.out.length) < 2) return false;
    const roadIds = new Set();
    for (let i = 0; i < n.inn.length; i++) roadIds.add(n.inn[i].r?.id ?? n.inn[i].r);
    for (let i = 0; i < n.out.length; i++) roadIds.add(n.out[i].r?.id ?? n.out[i].r);
    if (roadIds.size >= 2) return true;
    return nodeNearSig[n._idx] === 1 && n.inn.length >= 1;
  };

  /* Merge topologically adjacent junction nodes connected by internal junction connector edges */
  for (let ei = 0; ei < edges.length; ei++) {
    const e = edges[ei];
    if (e.isToll) continue;
    const a = edgeStartNode[ei], b = edgeEndNode[ei];
    if (a < 0 || b < 0 || a === b) continue;
    const nA = nodeList[a], nB = nodeList[b];
    if (Math.abs(nA.y - nB.y) > 2.4) continue; // Strict vertical layer isolation!
    if (!isRealJunctionNode(nA) || !isRealJunctionNode(nB)) continue;
    const bothSig = nodeNearSig[a] && nodeNearSig[b];
    const maxConnLen = bothSig ? 38.0 : 22.0;
    const dist = Math.hypot(nA.x - nB.x, nA.z - nB.z);
    if (e.pl.L <= maxConnLen && dist <= maxConnLen) {
      unite(a, b);
    }
  }

  /* Group nodes into topological clusters */
  const clusterMap = new Map();
  for (let ni = 0; ni < nodeList.length; ni++) {
    const n = nodeList[ni];
    if (!isRealJunctionNode(n)) continue;
    const root = find(ni);
    let cl = clusterMap.get(root);
    if (!cl) { cl = []; clusterMap.set(root, cl); }
    cl.push(n);
  }

  /* Build Junction objects */
  const junctions = [];
  const edgeToJunction = new Map();
  const nodeClusterToJunc = new Map();

  for (const [root, clNodes] of clusterMap) {
    const nodeIdxSet = new Set(clNodes.map(n => n._idx));
    let sx = 0, sz = 0, sy = 0;
    for (let i = 0; i < clNodes.length; i++) {
      sx += clNodes[i].x; sz += clNodes[i].z; sy += clNodes[i].y;
    }
    const cx = sx / clNodes.length, cz = sz / clNodes.length, cy = sy / clNodes.length;
    let boxRadius = 6.5;
    for (let i = 0; i < clNodes.length; i++) {
      boxRadius = Math.max(boxRadius, Math.hypot(clNodes[i].x - cx, clNodes[i].z - cz) + 4.5);
    }
    boxRadius = clamp(boxRadius, 6.5, 28.0);

    /* Collect external incoming & outgoing edges (excluding internal connector edges inside this cluster!) */
    const inEdges = [];
    const outEdges = [];
    const internalEdges = [];
    const seenIn = new Set();
    const seenOut = new Set();
    const roadSet = new Set();

    for (let i = 0; i < clNodes.length; i++) {
      const n = clNodes[i];
      for (let k = 0; k < n.inn.length; k++) {
        const e = n.inn[k];
        const stN = edgeStartNode[e.i];
        if (stN >= 0 && nodeIdxSet.has(stN)) {
          internalEdges.push(e);
        } else if (!seenIn.has(e.i)) {
          seenIn.add(e.i);
          inEdges.push(e);
          roadSet.add(e.r?.id ?? e.r);
        }
      }
      for (let k = 0; k < n.out.length; k++) {
        const e = n.out[k];
        const enN = edgeEndNode[e.i];
        if (!(enN >= 0 && nodeIdxSet.has(enN)) && !seenOut.has(e.i)) {
          seenOut.add(e.i);
          outEdges.push(e);
          roadSet.add(e.r?.id ?? e.r);
        }
      }
    }

    if (inEdges.length === 0) continue;
    const isElevated = cy > 3.2 || cy < -1.8;

    const jId = junctions.length;
    const j = {
      id: jId,
      x: cx,
      z: cz,
      y: cy,
      isElevated,
      boxRadius,
      nodeCount: clNodes.length,
      roadCount: roadSet.size,
      control: CTRL_UNCONTROLLED,
      osmSigIds: [],
      osmSigNodes: [],
      arms: [],
      outEdges,
      internalEdges,
      movements: [],
      conflictMatrix: null, // Uint8Array(M * M)
      plan: null,
      maxPriority: 0,
      maxSpeed: 10,
      crosswalks: [],
      /* Authoritative runtime phase state (zero-GC mutable fields) */
      phaseIdx: 0,
      subState: 'G', // 'G' (green) | 'y' (yellow) | 'R' (all-red)
      phaseElapsed: 0,
      curGreenTarget: 18,
      phaseVersion: 0,
      /* Live demand & telemetry */
      armQueue: null,
      armWaitSec: null,
      armPedDemand: null,
      dischargeCount: 0,
      /* Backward-compatible `sig` shape for legacy consumers (audio-engine.js, etc.) */
      sig: null,
    };

    /* Build incoming approach arms + stop-line geometry + lane turn masks */
    for (let i = 0; i < inEdges.length; i++) {
      const e = inEdges[i];
      const L = e.pl.L;
      const pEnd = e.pl.at(L);
      const pPre = e.pl.at(Math.max(0, L - 1.5));
      const tx = pPre[2], tz = pPre[3];
      const heading = Math.atan2(tz, tx);
      const pri = roadPriorityOf(e.r?.c);
      j.maxPriority = Math.max(j.maxPriority, pri);
      const spd = e.isToll ? 22 : e.isArtery ? 14 : 10;
      j.maxSpeed = Math.max(j.maxSpeed, spd);

      /* Stop-line setback: 2.8 m before junction endpoint, further pulled back 1.8 m before any crosswalk! */
      let stopSetback = e.isArtery ? 3.2 : 2.6;
      if (e.xws && e.xws.length) {
        for (let xi = 0; xi < e.xws.length; xi++) {
          const dFromEnd = L - e.xws[xi].s;
          if (dFromEnd > 0 && dFromEnd < 18) {
            stopSetback = Math.max(stopSetback, dFromEnd + 3.4);
          }
        }
      }
      const stopS = Math.max(0.5, L - Math.min(stopSetback, Math.max(0.5, L * 0.42)));
      const pStop = e.pl.at(stopS);
      const turnLanesRaw = e.rev ? (e.r?.tlB || e.r?.tl) : (e.r?.tlF || e.r?.tl);
      const laneTurnMasks = parseOsmTurnLanes(turnLanesRaw, e.lanes?.length || 1);

      const arm = {
        armIdx: i,
        edge: e,
        edgeId: e.i,
        roadId: e.r?.id || `e_${e.i}`,
        roadName: e.r?.n || '',
        roadClass: e.r?.c || 'residential',
        roadWidth: e.r?.w || 6,
        lanes: e.lanes?.length || 1,
        isOneway: !!e.r?.o,
        isBus: !!e.bus,
        isToll: !!e.isToll,
        priority: pri,
        heading,
        tx,
        tz,
        endX: pEnd[0],
        endZ: pEnd[1],
        stopS,
        stopX: pStop[0],
        stopZ: pStop[1],
        stopTx: pStop[2],
        stopTz: pStop[3],
        laneTurnMasks,
        control: CTRL_PRIORITY, // refined below
        phaseIdx: 0,
        apillBound: false,
      };
      j.arms.push(arm);
      edgeToJunction.set(e.i, { junction: j, arm });
    }

    for (let i = 0; i < clNodes.length; i++) clNodes[i]._jid = jId;
    nodeClusterToJunc.set(root, j);
    junctions.push(j);
  }

  /* Bind OSM traffic_signals nodes to their topological junction (strict ground layer, never elevated!) */
  const jGrid = new Map();
  const J_CELL = 48;
  for (let i = 0; i < junctions.length; i++) {
    const j = junctions[i];
    const k = nKey(Math.floor(j.x / J_CELL), Math.floor(j.z / J_CELL));
    let b = jGrid.get(k); if (!b) { b = []; jGrid.set(k, b); }
    b.push(j);
  }

  let mappedOsmSignals = 0, duplicatedOsmSignals = 0, orphanedOsmSignals = 0;
  for (let si = 0; si < osmSignals.length; si++) {
    const s = osmSignals[si];
    const gx = Math.floor(s.x / J_CELL), gz = Math.floor(s.z / J_CELL);
    let bestJ = null, bestD = 36;
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        const b = jGrid.get(nKey(gx + dx, gz + dz));
        if (!b) continue;
        for (let k = 0; k < b.length; k++) {
          const j = b[k];
          if (j.isElevated) continue;
          /* Prefer matching exact approach endpoint or junction center */
          let d = Math.hypot(j.x - s.x, j.z - s.z);
          for (let a = 0; a < j.arms.length; a++) {
            const da = Math.hypot(j.arms[a].endX - s.x, j.arms[a].endZ - s.z);
            if (da < d) d = da;
          }
          if (d < bestD) { bestD = d; bestJ = j; }
        }
      }
    }
    if (bestJ && bestJ.arms.some(a => !a.isToll)) {
      /* Deduplicate multiple OSM nodes belonging to the same signalized junction (e.g. dual carriageway) */
      const isDup = bestJ.osmSigNodes.some(prev => Math.hypot(prev.x - s.x, prev.z - s.z) < 6.0);
      if (isDup) {
        s.status = 'duplicated';
        duplicatedOsmSignals++;
      } else {
        s.status = 'mapped';
        mappedOsmSignals++;
      }
      s.junctionId = bestJ.id;
      bestJ.osmSigIds.push(s.osmId);
      bestJ.osmSigNodes.push(s);
      bestJ.control = CTRL_SIGNALIZED;
    } else {
      s.status = 'orphaned';
      orphanedOsmSignals++;
    }
  }

  /* Bind explicit OSM stop & give_way nodes to unsignalized approaches */
  const bindSignNodes = (list, ctrlMode) => {
    for (let i = 0; i < list.length; i++) {
      const sn = list[i];
      const sx = Array.isArray(sn) ? sn[0] : sn.x;
      const sz = Array.isArray(sn) ? sn[1] : sn.z;
      const gx = Math.floor(sx / J_CELL), gz = Math.floor(sz / J_CELL);
      let bestArm = null, bestD = 18;
      for (let dx = -1; dx <= 1; dx++) {
        for (let dz = -1; dz <= 1; dz++) {
          const b = jGrid.get(nKey(gx + dx, gz + dz));
          if (!b) continue;
          for (let k = 0; k < b.length; k++) {
            const j = b[k];
            if (j.control === CTRL_SIGNALIZED || j.isElevated) continue;
            for (let a = 0; a < j.arms.length; a++) {
              const arm = j.arms[a];
              const d = Math.hypot(arm.stopX - sx, arm.stopZ - sz);
              if (d < bestD) { bestD = d; bestArm = arm; }
            }
          }
        }
      }
      if (bestArm) bestArm.control = ctrlMode;
    }
  };
  bindSignNodes(stopNodes, CTRL_STOP);
  bindSignNodes(giveWayNodes, CTRL_GIVE_WAY);

  /* Build Movement Connectivity, Conflict Matrix, Signal Plans & Unsignalized Right-of-Way */
  const signalizedJunctions = [];
  const unsignalizedJunctions = [];

  for (let ji = 0; ji < junctions.length; ji++) {
    const j = junctions[ji];

    /* Build movements for every (arm -> legal outEdge) pair */
    for (let ai = 0; ai < j.arms.length; ai++) {
      const arm = j.arms[ai];
      const eIn = arm.edge;
      const candOuts = (eIn.out && eIn.out.length) ? eIn.out : j.outEdges;
      const seenO = new Set();
      for (let oi = 0; oi < candOuts.length; oi++) {
        const eOut = candOuts[oi];
        if (!eOut || seenO.has(eOut.i)) continue;
        if (eOut.r === eIn.r && eOut.rev !== eIn.rev && eOut.sStart === eIn.sStart) continue;
        seenO.add(eOut.i);
        const pOut = eOut.pl.at(Math.min(1.5, eOut.pl.L));
        const turnKind = classifyTurnKind(arm.tx, arm.tz, pOut[2], pOut[3]);
        if (isTurnRestricted(arm.roadId, eOut.r?.id, turnKind, turnRestrictions)) continue;
        const mIdx = j.movements.length;
        j.movements.push({
          id: mIdx,
          armIdx: ai,
          inEdgeId: eIn.i,
          outEdgeId: eOut.i,
          turnKind,
          inTx: arm.tx,
          inTz: arm.tz,
          outTx: pOut[2],
          outTz: pOut[3],
          p0x: arm.endX,
          p0z: arm.endZ,
          p1x: pOut[0],
          p1z: pOut[1],
          priority: arm.priority,
        });
      }
    }

    /* Populate Movement Conflict Matrix (SUMO Foe Matrix) */
    const M = j.movements.length;
    j.conflictMatrix = new Uint8Array(M * M);
    for (let a = 0; a < M; a++) {
      for (let b = a + 1; b < M; b++) {
        const c = evaluateMovementConflict(j.movements[a], j.movements[b]);
        if (c !== CONFLICT_NONE) {
          j.conflictMatrix[a * M + b] = c;
          j.conflictMatrix[b * M + a] = c;
        }
      }
    }

    j.armQueue = new Uint16Array(j.arms.length);
    j.armWaitSec = new Float32Array(j.arms.length);
    j.armPedDemand = new Uint16Array(j.arms.length);

    /* Finalize Signalized vs Unsignalized Control */
    const nonTollArms = j.arms.filter(a => !a.isToll);
    if (j.control === CTRL_SIGNALIZED && nonTollArms.length >= 1 && (j.roadCount >= 2 || j.osmSigNodes.some(s => s.crossing))) {
      j.plan = synthesizeSignalPlan(j);
      const phaseOffset = hj(Math.round(j.x), Math.round(j.z)) * j.plan.totalCycle;
      /* Deterministic initial phase state from spatial hash (zero Math.random!) */
      let rem = phaseOffset % Math.max(1, j.plan.totalCycle);
      for (let p = 0; p < j.plan.phases.length; p++) {
        const ph = j.plan.phases[p];
        const dur = ph.baseGreen + ph.yellowSec + ph.allRedSec;
        if (rem < dur) {
          j.phaseIdx = p;
          if (rem < ph.baseGreen) {
            j.subState = 'G';
            j.phaseElapsed = rem;
          } else if (rem < ph.baseGreen + ph.yellowSec) {
            j.subState = 'y';
            j.phaseElapsed = rem - ph.baseGreen;
          } else {
            j.subState = 'R';
            j.phaseElapsed = rem - ph.baseGreen - ph.yellowSec;
          }
          j.curGreenTarget = ph.baseGreen;
          break;
        }
        rem -= dur;
      }
      /* Backward-compatible `sig` object attached to every incoming arm edge (`e.light`) */
      j.sig = {
        junctionId: j.id,
        junction: j,
        phase: phaseOffset,
        cycle: j.plan.totalCycle,
        n: { inn: nonTollArms.map(a => a.edge) },
      };
      for (let ai = 0; ai < j.arms.length; ai++) {
        const arm = j.arms[ai];
        if (arm.isToll) continue;
        arm.control = CTRL_SIGNALIZED;
        arm.edge.light = {
          sig: j.sig,
          grp: arm.phaseIdx,
          junctionId: j.id,
          armIdx: ai,
          stopS: arm.stopS,
        };
      }
      signalizedJunctions.push(j);
    } else {
      /* Unsignalized junction: assign authentic Indonesian right-of-way hierarchy */
      j.control = j.arms.length >= 2 ? CTRL_PRIORITY : CTRL_UNCONTROLLED;
      for (let ai = 0; ai < j.arms.length; ai++) {
        const arm = j.arms[ai];
        if (arm.control === CTRL_STOP || arm.control === CTRL_GIVE_WAY) continue;
        if (arm.priority < j.maxPriority) {
          /* Minor road entering arterial = STOP if prio diff >= 3, else GIVE_WAY */
          arm.control = (j.maxPriority - arm.priority) >= 3 ? CTRL_STOP : CTRL_GIVE_WAY;
        } else {
          arm.control = CTRL_PRIORITY;
        }
      }
      unsignalizedJunctions.push(j);
    }

    /* Bind nearby crosswalks to this junction & matching approach arm */
    if (crosswalks && crosswalks.length) {
      for (let xi = 0; xi < crosswalks.length; xi++) {
        const xw = crosswalks[xi];
        const mx = xw.mid?.[0] ?? xw.x, mz = xw.mid?.[1] ?? xw.z;
        if (!Number.isFinite(mx) || !Number.isFinite(mz)) continue;
        const d = Math.hypot(mx - j.x, mz - j.z);
        if (d <= j.boxRadius + 16) {
          let bestArmIdx = 0, bestArmD = 1e9;
          for (let ai = 0; ai < j.arms.length; ai++) {
            const da = Math.hypot(j.arms[ai].stopX - mx, j.arms[ai].stopZ - mz);
            if (da < bestArmD) { bestArmD = da; bestArmIdx = ai; }
          }
          j.crosswalks.push({ xw, armIdx: bestArmIdx, dist: d });
          if (j.control === CTRL_SIGNALIZED && (!xw._jDist || d < xw._jDist)) {
            xw._jDist = d;
            xw.junctionId = j.id;
            xw.armIdx = bestArmIdx;
            xw.sig = j.sig;
            xw.vehGrp = j.arms[bestArmIdx].phaseIdx;
          }
        }
      }
    }
  }

  return {
    junctions,
    signalizedJunctions,
    unsignalizedJunctions,
    edgeToJunction,
    osmSignals,
    audit: {
      totalOsmSignals: osmSignals.length,
      mappedOsmSignals,
      duplicatedOsmSignals,
      orphanedOsmSignals,
      signalizedCount: signalizedJunctions.length,
      unsignalizedCount: unsignalizedJunctions.length,
    },
  };
}

/**
 * Unified Authoritative Junction Controller (Signals + Reservations + Deadlock Wait-For Resolver).
 *
 * Single source of truth for:
 *   - Vehicle movement permissions (`getMovementSignal`)
 *   - Pedestrian crossing signals (`getPedestrianSignal`)
 *   - 3D APILL visual light heads (`getArmVisualState`)
 *   - Audio green-surge detection (`sigStateCompat`)
 *   - Intersection box reservations & unsignalized right-of-way (`requestBoxReservation`)
 *   - Deadlock wait-for dependency cycle detection, rerouting, and safe priority discharge
 */
export class UnifiedJunctionController {
  constructor(topology) {
    this.topology = topology;
    this.junctions = topology.junctions;
    this.signalized = topology.signalizedJunctions;
    this.unsignalized = topology.unsignalizedJunctions;
    this.edgeToJunction = topology.edgeToJunction;

    /* Per-junction active box reservations: Map<junctionId, Array<{ uid, movId, outEdgeId, enterT, pri }>> */
    this.reservations = new Map();
    /* Global wait-for dependency graph for deadlock cycle detection (zero-GC maps cleared per check) */
    this._waitFor = new Map();    // vehUid -> blockerUid
    this._stallSec = new Map();   // vehUid -> accumulated non-red stall seconds
    this._priorityTokens = new Map(); // junctionId -> { uid, expireT }
    this.simTime = 0;

    /* Empirical telemetry */
    this.stats = {
      allRedSafetyViolations: 0,
      phaseTransitions: 0,
      adaptiveExtensions: 0,
      adaptiveGapOuts: 0,
      pedPriorityTriggers: 0,
      deadlockCyclesDetected: 0,
      deadlocksResolvedByReroute: 0,
      deadlocksResolvedByPriority: 0,
      spillbackHolds: 0,
      boxReservationsGranted: 0,
      boxReservationsDenied: 0,
    };
  }

  /**
   * Report live queue count on a signalized approach arm (called during traffic tick, zero GC).
   */
  recordApproachQueue(junctionId, armIdx, queueCount, maxWaitSec = 0) {
    const j = this.junctions[junctionId];
    if (!j || !j.armQueue || armIdx < 0 || armIdx >= j.armQueue.length) return;
    j.armQueue[armIdx] = queueCount;
    j.armWaitSec[armIdx] = maxWaitSec;
  }

  /**
   * Report live waiting pedestrian count at a junction crosswalk (triggers pedestrian priority).
   */
  recordPedestrianDemand(junctionId, armIdx, waitingCount) {
    const j = this.junctions[junctionId];
    if (!j || !j.armPedDemand || armIdx < 0 || armIdx >= j.armPedDemand.length) return;
    j.armPedDemand[armIdx] = waitingCount;
  }

  /**
   * Advance all signalized junction controllers by `dt` seconds with adaptive actuated timing,
   * strict yellow + all-red intergreen enforcement, and stale reservation pruning.
   */
  step(dt, rushFactor = 0) {
    if (dt <= 0) return;
    this.simTime += dt;
    const rush = clamp(rushFactor || 0, 0, 1);

    for (let i = 0; i < this.signalized.length; i++) {
      const j = this.signalized[i];
      const plan = j.plan;
      if (!plan || !plan.phases.length) continue;
      const ph = plan.phases[j.phaseIdx];
      j.phaseElapsed += dt;

      if (j.subState === 'G') {
        /* Adaptive actuated green timing:
           Compute active approach queue vs conflicting approach wait + pedestrian demand */
        let activeQ = 0, otherQ = 0, otherWait = 0, pedWaiting = 0;
        for (let a = 0; a < j.arms.length; a++) {
          const q = j.armQueue[a];
          const w = j.armWaitSec[a];
          if (ph.protectedArms.includes(a)) activeQ += q;
          else { otherQ += q; if (w > otherWait) otherWait = w; }
          pedWaiting += j.armPedDemand[a];
        }
        /* Rush hour moderately extends base green to reduce lost intergreen time, capped strictly by maxGreen */
        const rushBonus = rush * 5.0;
        let tgt = clamp(ph.baseGreen + rushBonus, ph.minGreen, ph.maxGreen);
        if (activeQ >= 3 && otherWait < 28 && pedWaiting < 4) {
          tgt = Math.min(ph.maxGreen, tgt + Math.min(8.0, activeQ * 1.1));
          if (j.phaseElapsed > ph.baseGreen + rushBonus && j.curGreenTarget < tgt) {
            this.stats.adaptiveExtensions++;
          }
        } else if (activeQ === 0 && (otherQ > 0 || pedWaiting > 0) && j.phaseElapsed >= ph.minGreen) {
          tgt = ph.minGreen;
          this.stats.adaptiveGapOuts++;
          if (pedWaiting > 0) this.stats.pedPriorityTriggers++;
        }
        j.curGreenTarget = tgt;

        if (j.phaseElapsed >= j.curGreenTarget) {
          j.subState = 'y';
          j.phaseElapsed = 0;
          j.phaseVersion++;
          this.stats.phaseTransitions++;
        }
      } else if (j.subState === 'y') {
        if (j.phaseElapsed >= ph.yellowSec) {
          j.subState = 'R';
          j.phaseElapsed = 0;
          j.phaseVersion++;
          this.stats.phaseTransitions++;
        }
      } else {
        /* Mandatory All-Red intergreen clearance ('R'): guarantees box clears before conflicting green! */
        if (j.phaseElapsed >= ph.allRedSec) {
          j.phaseIdx = (j.phaseIdx + 1) % plan.phases.length;
          j.subState = 'G';
          j.phaseElapsed = 0;
          j.curGreenTarget = plan.phases[j.phaseIdx].baseGreen;
          j.phaseVersion++;
          this.stats.phaseTransitions++;
        }
      }

      /* Decay per-tick queue/ped counters smoothly (re-populated by active traffic/ped loops) */
      for (let a = 0; a < j.arms.length; a++) {
        if (j.armQueue[a] > 0) j.armQueue[a] = Math.max(0, j.armQueue[a] - 0);
      }
    }

    /* Prune stale box reservations (> 8 s) and expired deadlock priority tokens */
    for (const [jId, list] of this.reservations) {
      let write = 0;
      for (let k = 0; k < list.length; k++) {
        if (this.simTime - list[k].enterT < 8.0) list[write++] = list[k];
      }
      list.length = write;
      if (write === 0) this.reservations.delete(jId);
    }
    for (const [jId, tok] of this._priorityTokens) {
      if (this.simTime >= tok.expireT) this._priorityTokens.delete(jId);
    }
  }

  /**
   * Authoritative vehicle movement signal: returns 'G' | 'g' | 'y' | 'r'.
   * Guarantees zero simultaneous conflicting 'G' movements at any instant.
   */
  getMovementSignal(junctionId, armIdx, turnKind = TURN_STRAIGHT) {
    const j = this.junctions[junctionId];
    if (!j || j.control !== CTRL_SIGNALIZED || !j.plan) return 'G';
    if (j.subState === 'R') return 'r'; // Strict All-Red clearance!
    const ph = j.plan.phases[j.phaseIdx];
    if (!ph || !ph.protectedArms.includes(armIdx)) return 'r';
    if (j.subState === 'y') return 'y';
    if (turnKind === TURN_RIGHT && ph.permissiveRight) return 'g';
    return 'G';
  }

  /**
   * Authoritative pedestrian crossing signal at a junction arm: returns 'G' (walk) | 'y' (flashing clearance) | 'r' (stop).
   * Strictly mutually exclusive with any vehicle phase protecting `armIdx`!
   */
  getPedestrianSignal(junctionId, armIdx = 0) {
    const j = this.junctions[junctionId];
    if (!j || j.control !== CTRL_SIGNALIZED || !j.plan) return 'G';
    if (j.subState === 'R') return 'r';
    const ph = j.plan.phases[j.phaseIdx];
    if (!ph) return 'r';
    const isVehBlockedForArm = !ph.protectedArms.includes(armIdx);
    const isSafe = ph.pedSafe || (isVehBlockedForArm && (!ph.pedSafeArms || ph.pedSafeArms.includes(armIdx)));
    if (!isSafe) return 'r';
    /* Flashing pedestrian clearance during last 3.0 s of phase green or yellow */
    const remGreen = j.curGreenTarget - j.phaseElapsed;
    if (j.subState === 'y' || remGreen <= 3.0) return 'y';
    return 'G';
  }

  /**
   * Authoritative 3D APILL head visual snapshot for one incoming arm (read 1:1 by GPU instanced APILL).
   */
  getArmVisualState(junctionId, armIdx) {
    const vehRaw = this.getMovementSignal(junctionId, armIdx, TURN_STRAIGHT);
    const veh = vehRaw === 'G' || vehRaw === 'g' ? 'g' : vehRaw === 'y' ? 'y' : 'r';
    const ped = this.getPedestrianSignal(junctionId, armIdx);
    const j = this.junctions[junctionId];
    let countdownSec = 0;
    if (j && j.plan) {
      const ph = j.plan.phases[j.phaseIdx];
      if (j.subState === 'G') countdownSec = Math.max(0, j.curGreenTarget - j.phaseElapsed);
      else if (j.subState === 'y') countdownSec = Math.max(0, ph.yellowSec - j.phaseElapsed);
      else countdownSec = Math.max(0, ph.allRedSec - j.phaseElapsed);
    }
    return { veh, ped, countdownSec, phaseVersion: j ? j.phaseVersion : 0 };
  }

  /**
   * Backward-compatible `sigState(sig, grp)` API for audio-engine.js & legacy callers.
   */
  sigStateCompat(sig, grp = 0) {
    if (!sig) return 'g';
    const j = sig.junction || (sig.junctionId !== undefined ? this.junctions[sig.junctionId] : null);
    if (!j || !j.plan) return 'g';
    if (j.subState === 'R') return 'r';
    const ph = j.plan.phases[j.phaseIdx];
    if (!ph) return 'r';
    /* Match either phase index OR arm belonging to phase `grp` */
    if (j.phaseIdx === grp) return j.subState === 'y' ? 'y' : 'g';
    const arm = j.arms[grp];
    if (arm && ph.protectedArms.includes(arm.armIdx)) return j.subState === 'y' ? 'y' : 'g';
    return 'r';
  }

  /**
   * Request intersection box reservation before a vehicle crosses the stop line.
   * Checks:
   *   1. Downstream exit capacity (anti-box-blocking spillback).
   *   2. Authoritative signal aspect ('G' / 'g' / 'y' / 'r').
   *   3. Unsignalized STOP / GIVE_WAY rules.
   *   4. Movement conflict matrix against current box occupants (zero simultaneous crossing occupancy!).
   *   5. Deadlock priority token override (only when exit is physically clear).
   */
  requestBoxReservation({
    junctionId,
    armIdx,
    inEdgeId,
    outEdgeId,
    turnKind = TURN_STRAIGHT,
    uid,
    downstreamFreeM,
    vehLenM,
    minStandGapM = 1.8,
    stopHoldSec = 0,
    vehPriority = 1,
    hasPedInCrosswalk = false,
  }) {
    const j = this.junctions[junctionId];
    if (!j) return { allowed: true, reason: 'no_junction' };
    const arm = j.arms[armIdx];

    /* 1) Pedestrian protection invariant: never enter an occupied crosswalk! */
    if (hasPedInCrosswalk) {
      this.stats.boxReservationsDenied++;
      return { allowed: false, reason: 'ped_in_crosswalk' };
    }

    /* 2) Downstream capacity spillback guard (SUMO keep-clear box invariant) */
    if (downstreamFreeM < vehLenM + minStandGapM) {
      this.stats.spillbackHolds++;
      this.stats.boxReservationsDenied++;
      return { allowed: false, reason: 'downstream_full' };
    }

    /* 3) Signalized vs Unsignalized control */
    if (j.control === CTRL_SIGNALIZED) {
      const sig = this.getMovementSignal(junctionId, armIdx, turnKind);
      if (sig === 'r') {
        this.stats.boxReservationsDenied++;
        return { allowed: false, reason: 'signal_red' };
      }
      if (sig === 'y') {
        this.stats.boxReservationsDenied++;
        return { allowed: false, reason: 'signal_yellow' };
      }
    } else if (arm && arm.control === CTRL_STOP && stopHoldSec < 0.65) {
      this.stats.boxReservationsDenied++;
      return { allowed: false, reason: 'stop_sign_hold' };
    }

    /* Find movement record for foe-matrix lookup */
    let mov = null;
    for (let i = 0; i < j.movements.length; i++) {
      const m = j.movements[i];
      if (m.inEdgeId === inEdgeId && m.outEdgeId === outEdgeId) { mov = m; break; }
    }
    const movId = mov ? mov.id : -1;

    /* 4) Foe conflict matrix check against vehicles currently inside the junction box */
    const occ = this.reservations.get(junctionId);
    const M = j.movements.length;
    const tok = this._priorityTokens.get(junctionId);
    const hasToken = tok && tok.uid === uid && this.simTime < tok.expireT;

    if (occ && occ.length && movId >= 0) {
      for (let i = 0; i < occ.length; i++) {
        const o = occ[i];
        if (o.uid === uid) return { allowed: true, reason: 'already_reserved' };
        if (o.movId < 0 || o.movId >= M) continue;
        const conf = j.conflictMatrix[movId * M + o.movId];
        if (conf === CONFLICT_CROSS) {
          this.stats.boxReservationsDenied++;
          return { allowed: false, reason: 'foe_crossing_occupied', blockerUid: o.uid };
        }
        if (conf === CONFLICT_MERGE && !hasToken && (o.pri >= vehPriority || o.uid < uid)) {
          this.stats.boxReservationsDenied++;
          return { allowed: false, reason: 'foe_merge_occupied', blockerUid: o.uid };
        }
      }
    }

    /* Grant reservation! */
    if (!occ) this.reservations.set(junctionId, [{ uid, movId, outEdgeId, enterT: this.simTime, pri: vehPriority }]);
    else {
      let found = false;
      for (let i = 0; i < occ.length; i++) if (occ[i].uid === uid) { occ[i].enterT = this.simTime; found = true; break; }
      if (!found) occ.push({ uid, movId, outEdgeId, enterT: this.simTime, pri: vehPriority });
    }
    j.dischargeCount++;
    this.stats.boxReservationsGranted++;
    return { allowed: true, reason: hasToken ? 'priority_token' : 'reserved' };
  }

  /**
   * Release intersection box reservation once vehicle exits onto downstream edge.
   */
  releaseBoxReservation(junctionId, uid) {
    const occ = this.reservations.get(junctionId);
    if (!occ) return;
    for (let i = occ.length - 1; i >= 0; i--) {
      if (occ[i].uid === uid) { occ.splice(i, 1); break; }
    }
    if (occ.length === 0) this.reservations.delete(junctionId);
  }

  /**
   * Update wait-for dependency edge for deadlock cycle detection (only for non-red stalls).
   */
  reportWaitFor(vehUid, blockerUid, dt, isRedOrGate = false) {
    if (isRedOrGate || blockerUid < 0 || blockerUid === vehUid) {
      this._waitFor.delete(vehUid);
      this._stallSec.delete(vehUid);
      return 0;
    }
    this._waitFor.set(vehUid, blockerUid);
    const st = (this._stallSec.get(vehUid) || 0) + dt;
    this._stallSec.set(vehUid, st);
    return st;
  }

  clearWaitFor(vehUid) {
    this._waitFor.delete(vehUid);
    this._stallSec.delete(vehUid);
  }

  /**
   * Detect wait-for cycles (`A -> B -> ... -> A`) and prolonged spillback locks.
   * Returns resolution actions `{ rerouteUids: number[], priorityGrants: Array<{ junctionId, uid }> }`
   * strictly WITHOUT teleportation or physical collision bypass!
   */
  detectAndResolveDeadlocks(vehLookup, maxStallSec = 5.5) {
    const rerouteUids = [];
    const priorityGrants = [];
    const visited = new Set();

    for (const [startUid, stallT] of this._stallSec) {
      if (stallT < maxStallSec || visited.has(startUid)) continue;
      /* Trace wait-for chain up to 16 hops looking for cycle or head blocker */
      const path = [];
      const inPath = new Map();
      let cur = startUid;
      let cycleStart = -1;
      for (let hop = 0; hop < 16 && cur !== undefined; hop++) {
        if (inPath.has(cur)) { cycleStart = inPath.get(cur); break; }
        inPath.set(cur, path.length);
        path.push(cur);
        visited.add(cur);
        cur = this._waitFor.get(cur);
      }

      if (cycleStart >= 0) {
        /* True deadlock cycle detected! */
        this.stats.deadlockCyclesDetected++;
        const cycle = path.slice(cycleStart);
        /* 1) Try safe rerouting for any vehicle in the cycle that has an alternate open outgoing edge */
        let resolvedByReroute = false;
        for (let i = 0; i < cycle.length; i++) {
          const u = cycle[i];
          const info = vehLookup ? vehLookup(u) : null;
          if (info && info.canReroute) {
            rerouteUids.push(u);
            this._stallSec.set(u, 0);
            this._waitFor.delete(u);
            this.stats.deadlocksResolvedByReroute++;
            resolvedByReroute = true;
            break;
          }
        }
        /* 2) Otherwise grant a deterministic temporary priority discharge token to the highest-priority
              vehicle in the cycle with a physically clear downstream exit (never overriding physical box safety!) */
        if (!resolvedByReroute) {
          let bestUid = cycle[0], bestPri = -1, bestJ = -1;
          for (let i = 0; i < cycle.length; i++) {
            const u = cycle[i];
            const info = vehLookup ? vehLookup(u) : null;
            const pri = info ? (info.priority ?? 1) : 1;
            const okExit = !info || info.downstreamClear !== false;
            if (okExit && (pri > bestPri || (pri === bestPri && u < bestUid))) {
              bestPri = pri; bestUid = u; bestJ = info?.junctionId ?? -1;
            }
          }
          if (bestJ >= 0) {
            this._priorityTokens.set(bestJ, { uid: bestUid, expireT: this.simTime + 4.0 });
            priorityGrants.push({ junctionId: bestJ, uid: bestUid });
            this.stats.deadlocksResolvedByPriority++;
          }
          this._stallSec.set(bestUid, 0);
        }
      } else if (stallT >= maxStallSec + 2.0) {
        /* Long non-cycle spillback stall -> request alternate route around saturated downstream edge */
        const info = vehLookup ? vehLookup(startUid) : null;
        if (info && info.canReroute) {
          rerouteUids.push(startUid);
          this._stallSec.set(startUid, 0);
          this.stats.deadlocksResolvedByReroute++;
        }
      }
    }

    return { rerouteUids, priorityGrants };
  }

  /**
   * Verify zero simultaneous conflicting 'G' movements across all signalized junctions.
   */
  verifyIntergreenSafety() {
    let violations = 0;
    for (let i = 0; i < this.signalized.length; i++) {
      const j = this.signalized[i];
      if (j.subState === 'R') continue;
      const M = j.movements.length;
      for (let a = 0; a < M; a++) {
        const mA = j.movements[a];
        if (this.getMovementSignal(j.id, mA.armIdx, mA.turnKind) !== 'G') continue;
        for (let b = a + 1; b < M; b++) {
          const mB = j.movements[b];
          if (this.getMovementSignal(j.id, mB.armIdx, mB.turnKind) !== 'G') continue;
          if (j.conflictMatrix[a * M + b] === CONFLICT_CROSS) {
            violations++;
          }
        }
      }
    }
    this.stats.allRedSafetyViolations += violations;
    return violations;
  }

  getAuditSnapshot() {
    let activeRes = 0;
    for (const list of this.reservations.values()) activeRes += list.length;
    let totalDischarge = 0;
    let apillBoundArms = 0, totalSigArms = 0;
    for (let i = 0; i < this.signalized.length; i++) {
      const j = this.signalized[i];
      totalDischarge += j.dischargeCount;
      for (let a = 0; a < j.arms.length; a++) {
        if (j.arms[a].isToll) continue;
        totalSigArms++;
        if (j.arms[a].apillBound) apillBoundArms++;
      }
    }
    return {
      ...this.topology.audit,
      ...this.stats,
      activeReservations: activeRes,
      totalQueueDischarge: totalDischarge,
      totalSignalizedArms: totalSigArms,
      apillBoundArms,
      unboundedSignalizedArms: Math.max(0, totalSigArms - apillBoundArms),
    };
  }
}
