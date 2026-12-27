/**
 * Pre-Computed Junction Lane-to-Lane Connectors & Bounded Origin->Destination Route Planner
 * (Cities: Skylines / SimCity Agent Mobility Architecture for JakSim).
 *
 * Pure ES module (zero Three.js dependency, zero Math.random(), zero per-frame allocations).
 *
 * 1. Junction Lane Connectors:
 *    Pre-bakes deterministic Hermite/U-turn geometry, arc length, LHT turn classification,
 *    and lateral-acceleration corner speed caps for connected (fromEdge, fromLane) -> (toEdge, toLane)
 *    transitions so vehicles anticipate turns smoothly before entering intersections & toll ramps.
 * 2. Origin -> Destination Multi-Edge Route Planner:
 *    Computes bounded A* edge sequences from a vehicle's current road to its destination
 *    (respecting one-way topology, vehicle class rules, toll profiles, and avoiding raw OSM
 *    service-driveway shortcuts & >130 deg hairpins), feeding early 2-edge turn-lane pre-sorting.
 */

const _atA = [0, 0, 1, 0];
const _atB = [0, 0, 1, 0];
const _atArc = [0, 0, 1, 0];

import {entersUTurn} from './uturn.js';

export function ringContinuation(from,to){
  return !!(from?._isRoundaboutRing && to?._isRoundaboutRing && from!==to &&
    from.lanes.length===to.lanes.length && !entersUTurn(from,to));
}

// LHT: a vehicle leaving from an inner lane sweeps across outer traffic.
// Check both orders of arrival, including transitions earlier in this tick.
export function ringForkBlocker(v,to,dimensions){
  const from=v.e;
  if(!from._isRoundaboutRing || from.lanes.length<2 || from.out.length<2)return null;
  for(const branch of from.out){
    if(!!branch._isRoundaboutRing===!!to._isRoundaboutRing)continue;
    for(const queue of branch.veh){
      for(const other of queue){
        if(other.prevE!==from || other===v)continue;
        const crossing=to._isRoundaboutRing?v.lane<=other.prevLane:other.prevLane<=v.lane;
        if(crossing && other.s<from.lanes.length*from.lw+dimensions[other.type].rear)return other;
      }
    }
  }
  return null;
}

// A busway cutting across a ring shares a node with it. The conflict starts
// at the outer curb, well before either centreline reaches that node.
export function ringCrossingHold(v,dimensions){
  const e=v.e, target=v.nx;
  if(!target || !(e.bus || e._isRoundaboutRing) || !target._inEdges)return null;
  for(const other of target._inEdges){
    if(other===e || other.b!==e.b || !(e.bus?other._isRoundaboutRing:other.bus))continue;
    const a=e.pl.p,b=other.pl.p;
    const dx=a.at(-1)[0]-a.at(-2)[0],dz=a.at(-1)[1]-a.at(-2)[1];
    const ux=b.at(-1)[0]-b.at(-2)[0],uz=b.at(-1)[1]-b.at(-2)[1];
    const sin=Math.abs(dx*uz-dz*ux)/(Math.hypot(dx,dz)*Math.hypot(ux,uz));
    if(!(sin>.25))continue;
    const extent=(other.r.w+e.r.w*Math.sqrt(1-sin*sin))*.5/sin+.7;
    const stop=e.pl.L-extent-dimensions[v.type].front;
    if(stop<0 || v.s>stop)continue;
    const crossExtent=(e.r.w+other.r.w*Math.sqrt(1-sin*sin))*.5/sin+.7;
    // Do not let a following bus inherit its leader's crossing while the
    // ring waits at the curb. A stopped ring queue needs room to restart.
    let queued=null;
    for(const lane of other.veh)for(const o of lane){
      const remaining=other.pl.L-o.s-dimensions[o.type].front-crossExtent;
      if(remaining<0 || (e.bus && remaining<=o.v*1.5 && o.v>.5))return {stop,blocker:o.uid};
      if(e.bus && remaining<4 && !o._wreck && o.nx?._isRoundaboutRing)queued=o;
    }
    if(queued){
      for(const lane of e.veh)for(const lead of lane){
        if(lead!==v && lead.s>stop)return {stop,blocker:queued.uid};
      }
      for(const out of e.out)for(const lane of out.veh)for(const lead of lane){
        if(lead.prevE===e && lead.s<extent+dimensions[lead.type].rear+6)return {stop,blocker:queued.uid};
      }
    }
    for(const out of other.out)for(const lane of out.veh)for(const o of lane){
      if(o.prevE===other && o.s<crossExtent+dimensions[o.type].rear)return {stop,blocker:o.uid};
    }
  }
  return null;
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

/**
 * Create the authoritative Junction Lane-to-Lane Connector table + OD Route Planner.
 */
export function createJunctionLaneConnectorSystem({
  edges = [],
  laneAtPropInto,
  classifyTurnKind,
  evalHermiteTurnInto,
  evalUTurnBulbInto,
  canUseEdge,
  plannedTurn,
  TURN_STRAIGHT = 0,
  TURN_LEFT = 1,
  TURN_RIGHT = 2,
  TURN_UTURN = 3,
} = {}) {
  const _cache = new Map(); // string key `${fromI}:${fromL}>${toI}:${toL}` -> connector
  let _builtCount = 0;
  let _cacheHits = 0;
  let _odPlansBuilt = 0;

  /* Reusable A* scratch buffers (zero GC per route plan!) */
  const _openEdge = new Float64Array(256);
  const _openF = new Float64Array(256);
  const _gScore = new Map();
  const _cameFrom = new Map();

  function _connectorKey(fromI, fromL, toI, toL) {
    return ((fromI * 4 + fromL) * 262144) + (toI * 4 + toL);
  }

  /**
   * Compute Indonesian LHT legal destination lane for a turn connector.
   */
  function getLegalTargetLane(fromE, fromLane, toE, turnKind) {
    const toN = toE?.lanes?.length || 1;
    if (toN <= 1) return 0;
    const fromN = fromE?.lanes?.length || 1;
    if(ringContinuation(fromE,toE))return fromLane;
    if (turnKind === TURN_LEFT) return 0;
    if (turnKind === TURN_RIGHT || turnKind === TURN_UTURN) return toN - 1;
    if (fromN <= 1) return 0;
    return clamp(Math.round((fromLane * (toN - 1)) / (fromN - 1)), 0, toN - 1);
  }

  /**
   * Build (or retrieve cached) deterministic lane-to-lane spline connector.
   */
  function getConnector(fromE, fromLane, toE, toLane, forceUTurn = false) {
    if (!fromE || !toE || !fromE.lanes?.[fromLane] || !toE.lanes?.[toLane]) return null;
    const key = _connectorKey(fromE.i, fromLane, toE.i, toLane);
    const cached = _cache.get(key);
    if (cached && (!forceUTurn || cached.isUTurn)) {
      _cacheHits++;
      return cached;
    }

    laneAtPropInto(fromE, fromLane, fromE.pl.L, _atA);
    laneAtPropInto(toE, toLane, 0, _atB);
    const p0x = _atA[0], p0z = _atA[1], t0x = _atA[2], t0z = _atA[3];
    const p0y = fromE.yat ? fromE.yat(fromE.pl.L) : (fromE.yB || 0.16);
    const s0x = _atB[0], s0z = _atB[1], stx = _atB[2], stz = _atB[3];
    const s0y = toE.yat ? toE.yat(0) : (toE.yA || 0.16);

    const turnDot = clamp(t0x * stx + t0z * stz, -1, 1);
    const turnChord = Math.hypot(s0x - p0x, s0z - p0z);
    const dyStart = Math.abs(s0y - p0y);
    const isUTurn = Boolean(forceUTurn || turnDot < -0.72 || entersUTurn(fromE,toE) || (fromE._isUTurnLink && !fromE._uTurnApproaches));
    const turnKind = isUTurn ? TURN_UTURN : classifyTurnKind(t0x, t0z, stx, stz);
    const needArc = (turnDot < 0.94 || isUTurn || turnChord > 0.72 || dyStart > 0.14) && turnChord < 64.0 && toE.pl.L >= 0.45;

    let landingS = 0, p1x = s0x, p1z = s0z, p1y = s0y, t1x = stx, t1z = stz;
    let chord = 3.0, arcLen = Math.max(0.35, turnChord), bulbForward = 4.5;

    if (needArc) {
      const wantLand = isUTurn
        ? Math.max(6.2, turnChord * 1.05)
        : (turnDot > 0.78
          ? Math.max(5.5, turnChord * 3.8, 5.2)
          : Math.max(4.5, turnChord * 1.25, (1.0 - Math.max(-1, turnDot)) * 5.2));
      landingS = toE.pl.L >= 3.2
        ? Math.min(toE.pl.L * 0.85, wantLand)
        : Math.max(0.35, toE.pl.L * 0.88);
      laneAtPropInto(toE, toLane, landingS, _atB);
      p1x = _atB[0]; p1z = _atB[1]; t1x = _atB[2]; t1z = _atB[3];
      p1y = toE.yat ? toE.yat(landingS) : (toE.yA || 0.16);
      let spanChord = Math.hypot(p1x - p0x, p1z - p0z);
      if (!isUTurn && spanChord > 0.25 && ((t0x * (p1x - p0x) + t0z * (p1z - p0z)) / spanChord) < 0.25 && toE.pl.L > landingS + 1.5) {
        landingS = Math.min(toE.pl.L * 0.92, landingS + Math.max(3.5, turnChord + 2.0));
        laneAtPropInto(toE, toLane, landingS, _atB);
        p1x = _atB[0]; p1z = _atB[1]; t1x = _atB[2]; t1z = _atB[3];
        p1y = toE.yat ? toE.yat(landingS) : (toE.yA || 0.16);
        spanChord = Math.hypot(p1x - p0x, p1z - p0z);
      }
      const maxChordScale = turnDot < 0.20 ? 0.58 : (turnDot < 0.65 ? 0.64 : 0.72);
      chord = clamp(spanChord * (turnDot < 0.15 ? 0.50 : 0.62), 0.9, Math.max(1.8, spanChord * maxChordScale));
      bulbForward = clamp(Math.max(3.6, (toE.r?.w || 6.0) * 0.72), 3.4, 6.2);
      arcLen = 0;
      let lx = p0x, lz = p0z;
      for (let si = 1; si <= 8; si++) {
        const u = si * 0.125;
        if (isUTurn) evalUTurnBulbInto(p0x, p0z, t0x, t0z, p1x, p1z, t1x, t1z, bulbForward, u, _atArc);
        else evalHermiteTurnInto(p0x, p0z, t0x, t0z, p1x, p1z, t1x, t1z, chord, u, _atArc);
        arcLen += Math.hypot(_atArc[0] - lx, _atArc[1] - lz);
        lx = _atArc[0]; lz = _atArc[1];
      }
      arcLen = Math.max(landingS, Math.max(0.35, arcLen));
    }

    /* Pre-baked lateral acceleration corner speed limit (m/s) */
    const turnAngle = Math.acos(turnDot);
    let maxCurveSpeed = 18.0;
    if (isUTurn) {
      maxCurveSpeed = 4.2;
    } else if (turnAngle > 0.22) {
      const effR = Math.max(5.5, arcLen / Math.max(0.25, turnAngle));
      const aLatComfort = (fromE.isToll || toE.isToll) ? 3.4 : 2.85;
      maxCurveSpeed = clamp(Math.sqrt(aLatComfort * effR), 4.0, 16.5);
    }

    const conn = {
      fromEdgeId: fromE.i,
      toEdgeId: toE.i,
      fromLane,
      toLane,
      p0x, p0z, p0y, t0x, t0z,
      p1x, p1z, p1y, t1x, t1z,
      chord, landingS, arcLen, turnDot, turnKind,
      isUTurn, bulbForward, maxCurveSpeed, needArc,
    };
    _cache.set(key, conn);
    _builtCount++;
    return conn;
  }

  /**
   * Eagerly pre-bake primary lane-to-lane connectors across all multi-way intersections & toll ramps.
   */
  function prebakeAllJunctions() {
    for (let i = 0; i < edges.length; i++) {
      const e = edges[i];
      if (!e || !e.out || !e.out.length || !e.lanes?.length) continue;
      if (e.out.length < 2 && !e.isToll && !e._isLink) continue;
      const fromN = e.lanes.length;
      for (let oi = 0; oi < e.out.length; oi++) {
        const toE = e.out[oi];
        if (!toE || !toE.lanes?.length) continue;
        laneAtPropInto(e, 0, e.pl.L, _atA);
        laneAtPropInto(toE, 0, 0, _atB);
        const tk = entersUTurn(e,toE)
          ? TURN_UTURN
          : classifyTurnKind(_atA[2], _atA[3], _atB[2], _atB[3]);
        const fromL = tk === TURN_LEFT ? 0 : (tk === TURN_RIGHT || tk === TURN_UTURN ? fromN - 1 : 0);
        const toL = getLegalTargetLane(e, fromL, toE, tk);
        getConnector(e, fromL, toE, toL, tk === TURN_UTURN);
      }
    }
    return _builtCount;
  }

  /**
   * Bounded Origin -> Destination Multi-Edge A* Route Planner (zero Math.random()).
   * Populates `plan.ids` with up to `maxHops` consecutive edge IDs starting AFTER `startEdge`.
   */
  function planOdRoute(startEdge, destX, destZ, vehType, plan, opts = {}) {
    if (!startEdge || !Number.isFinite(destX) || !Number.isFinite(destZ)) return false;
    const maxHops = opts.maxHops ?? 18;
    const maxExpanded = opts.maxExpanded ?? 72;
    const goalRadiusM = opts.goalRadiusM ?? 65;
    const preferServiceGoal = Boolean(opts.preferServiceGoal);
    const vehicleLedger = opts.vehicleLedger || null;

    _gScore.clear();
    _cameFrom.clear();

    let openN = 1;
    const stride=edges.length;
    const startKey=startEdge.i+stride*(plannedTurn?.initial?.(opts.driver,startEdge)??0);
    _openEdge[0] = startKey;
    _openF[0] = Math.hypot(destX - startEdge.midX, destZ - startEdge.midZ) / 14.0;
    _gScore.set(startKey, 0);

    let bestKey = startKey;
    let bestDist = Math.hypot(destX - startEdge.midX, destZ - startEdge.midZ);
    let expanded = 0;

    while (openN > 0 && expanded < maxExpanded) {
      let bestSlot = 0;
      let bestF = _openF[0];
      for (let k = 1; k < openN; k++) {
        if (_openF[k] < bestF) { bestF = _openF[k]; bestSlot = k; }
      }
      const curKey = _openEdge[bestSlot];
      const curId=curKey%stride,token=Math.floor(curKey/stride);
      openN--;
      if (bestSlot < openN) {
        _openEdge[bestSlot] = _openEdge[openN];
        _openF[bestSlot] = _openF[openN];
      }
      const curE = edges[curId];
      if (!curE) continue;
      expanded++;

      const curG = _gScore.get(curKey) ?? 0;
      const dCur = Math.hypot(destX - curE.midX, destZ - curE.midZ);
      if (curE.out?.length && dCur < bestDist && curId !== startEdge.i) {
        bestDist = dCur;
        bestKey = curKey;
      }
      if (dCur <= goalRadiusM && curId !== startEdge.i) {
        bestKey = curKey;
        break;
      }

      if (!curE.out?.length) continue;
      const hubHint = (vehicleLedger && dCur > 220 && vehType !== 'bus')
        ? vehicleLedger.getDirectedNextEdge(curId, destX, destZ, vehType)
        : -1;

      curE.pl.atInto(Math.max(0, curE.pl.L - 0.5), _atA);
      const tx = _atA[2], tz = _atA[3];

      for (let oi = 0; oi < curE.out.length; oi++) {
        const nx = curE.out[oi];
        if (!nx || nx._cut || !canUseEdge(vehType,nx,opts.purpose,curE)) continue;
        if (plannedTurn && !plannedTurn(opts.driver,vehType,curE,nx,_cameFrom,edges,token)) continue;
        nx.pl.atInto(Math.min(0.5, nx.pl.L), _atB);
        const dot = tx * _atB[2] + tz * _atB[3];
        if (dot < -0.65 && !entersUTurn(curE,nx) && !curE.isAlley && !nx.isAlley && curE.out.length > 1) continue;

        const dNx = Math.hypot(destX - nx.midX, destZ - nx.midZ);
        const spdPrior = nx.isToll ? 16.5 : nx.isArtery ? 11.5 : nx.bus ? 11.0 : nx.r?.c === 'service' ? 4.5 : 8.2;
        let stepCost = Math.max(1.2, nx.pl.L / spdPrior);
        if (dot < 0.35) stepCost += 2.2;
        if (nx.r?.c === 'service' && curE.r?.c !== 'service' && (!preferServiceGoal || dNx > 140)) {
          if (vehType === 'bus' || vehType === 'coach' || vehType === 'truck' || vehType === 'container') continue;
          stepCost += 48.0;
        }
        if (opts.wantExitWorld && (nx.atSlab || nx.atSlabExit)) stepCost *= 0.25;
        if (hubHint >= 0 && nx.i === hubHint) stepCost *= 0.55;
        if (vehType === 'bus' && !nx.bus && curE.bus) stepCost += 35.0;

        const candG = curG + stepCost;
        const nextKey=nx.i+stride*(plannedTurn?.advance?.(token,curE,nx)??0);
        const prevG = _gScore.get(nextKey);
        if (prevG === undefined || candG < prevG) {
          if(openN>=_openEdge.length)continue;
          _gScore.set(nextKey, candG);
          _cameFrom.set(nextKey, curKey);
          const f = candG + dNx / 13.5;
          _openEdge[openN] = nextKey;
          _openF[openN] = f;
          openN++;
        }
      }
    }

    if (bestKey === startKey) return false;

    const rev = [];
    let walk = bestKey;
    let guard = 0;
    while (walk !== undefined && walk !== startKey && guard < _cameFrom.size) {
      rev.push(walk);
      walk = _cameFrom.get(walk);
      guard++;
    }
    if (!rev.length || walk!==startKey) return false;
    rev.reverse();
    if (rev.length > maxHops) rev.length = maxHops;

    plan.ids.length = 0;
    let from=startEdge,fromKey=startKey;
    for (const key of rev) {
      const id=key%stride;
      const to=edges[id];
      if(plannedTurn && !plannedTurn(opts.driver,vehType,from,to,_cameFrom,edges,Math.floor(fromKey/stride))){
        plan.ids.length=0;
        return false;
      }
      plan.ids.push(id);
      from=to;
      fromKey=key;
    }
    plan.idx = 0;
    plan.destX = destX;
    plan.destZ = destZ;
    plan.goalEdgeId = bestKey%stride;
    _odPlansBuilt++;
    return true;
  }

  function getStats() {
    return {
      prebakedConnectors: _builtCount,
      connectorCacheHits: _cacheHits,
      odPlansBuilt: _odPlansBuilt,
    };
  }

  // On a bend shorter than the articulated vehicle, the cab can change edges
  // while its trailer still sweeps the neighbouring lane. Use the live queues,
  // not the camera-dependent pose snapshots or a separate reservation timer.
  function articulatedBlocker(v, link, lane, dimensions) {
    if (!link._isLink || link.veh.length < 2 || (v.type !== 'container' && v.type !== 'bus') ||
        link.pl.L >= dimensions[v.type].len) return null;
    const turn = getConnector(v.e, v.lane, link, lane);
    if (!turn || turn.turnDot >= 0.94) return null;
    for (const queue of link.veh) {
      for (const other of queue) {
        if (other !== v && (other.type === 'container' || other.type === 'bus')) return other;
      }
    }
    for (const next of link.out) {
      for (const queue of next.veh) {
        for (const other of queue) {
          if (other.prevE === link && other !== v && (other.type === 'container' || other.type === 'bus') &&
              other.s < dimensions[other.type].rear) return other;
        }
      }
    }
    return null;
  }

  return {
    articulatedBlocker,
    getLegalTargetLane,
    getConnector,
    prebakeAllJunctions,
    planOdRoute,
    getStats,
  };
}
