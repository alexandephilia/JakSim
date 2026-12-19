/**
 * Causal Procedural Jakarta Traffic Event Director (JakSim).
 *
 * Pure ES module (zero Three.js dependency, 100% deterministic seeded, zero Math.random())
 * auto-scaling across all Jakarta regions and any future map expansions without hardcoded bounds:
 *   1. Directional Weekday Commuter Rush Waves:
 *      - Berangkat Kerja (06:30..09:30 weekdays): inbound CBD surge across all tollways & arterials
 *      - Pulang Kerja (16:30..20:00 weekdays/Friday): outbound surge across all tollways & arterials
 *      - Real Jasa Marga e-Toll barrier tap stops (1.8..3.5 s) generating organic shockwave queues
 *   2. Seeded Vehicle Breakdowns (Mogok):
 *      - Stalled vehicle decelerates & pulls partially toward curb/shoulder with 4-way hazard strobes
 *      - Registers O(1) lane obstruction so upstream vehicles brake smoothly & merge around it
 *   3. Rare Minor Collisions (Kecelakaan Ringan) + Real Emergency Dispatch:
 *      - Dispatches real Patwal / Ambulance / Tow responder with active siren preemption
 *      - Triggers upstream lateral yielding + APILL green-wave signal preemption
 *      - Clears cleanly in 90..180 s (never permanently deadlocking corridors)
 *   4. Temporary Single-Lane Roadwork Closures & Localized Rain Puddle Slowdowns
 */

import { clamp, smoothstep, OD_ZONES } from './unified-agent-kernel.js';

export const INC_MOGOK    = 'mogok';
export const INC_ACCIDENT = 'accident';
export const INC_ROADWORK = 'roadwork';

/* 11 Citywide Procedural Event Families (Unified Living World Event Director) */
export const EVT_VEHICLE_BREAKDOWN      = 'VEHICLE_BREAKDOWN';
export const EVT_TRAFFIC_COLLISION      = 'TRAFFIC_COLLISION';
export const EVT_ROADWORKS              = 'ROADWORKS';
export const EVT_GARBAGE_CLEANING       = 'GARBAGE_AND_STREET_CLEANING';
export const EVT_COMMERCIAL_DELIVERY    = 'COMMERCIAL_DELIVERY';
export const EVT_SCHOOL_SURGE           = 'SCHOOL_PICKUP_DROP_SURGE';
export const EVT_PKL_SETUP_CLOSE        = 'PKL_STALL_SETUP_AND_CLOSE';
export const EVT_GBK_NEIGHBORHOOD_SURGE = 'NEIGHBORHOOD_AND_GBK_SURGE';
export const EVT_RAIN_SHELTER_RUSH      = 'RAIN_SHELTER_RUSH';
export const EVT_ANIMAL_ENCOUNTER       = 'ANIMAL_ENCOUNTER';
export const EVT_LOCALIZED_POWER_OUTAGE = 'LOCALIZED_POWER_OUTAGE';

export const CITY_EVENT_FAMILIES = Object.freeze([
  EVT_VEHICLE_BREAKDOWN,
  EVT_TRAFFIC_COLLISION,
  EVT_ROADWORKS,
  EVT_GARBAGE_CLEANING,
  EVT_COMMERCIAL_DELIVERY,
  EVT_SCHOOL_SURGE,
  EVT_PKL_SETUP_CLOSE,
  EVT_GBK_NEIGHBORHOOD_SURGE,
  EVT_RAIN_SHELTER_RUSH,
  EVT_ANIMAL_ENCOUNTER,
  EVT_LOCALIZED_POWER_OUTAGE,
]);

function makeSeededRng(seed = 0x4A4B5431) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash01(a, b) {
  let h = (Math.imul(a | 0, 2654435761) ^ Math.imul(b | 0, 2246822519)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function createTrafficEventDirector({
  edges = [],
  junctionController = null,
  junctionTopology = null,
  seed = 0x4A4B5431,
  enabled = true,
  callbacks = null,
} = {}) {
  const rng = makeSeededRng(seed);
  const rr = (a, b) => a + rng() * (b - a);
  const cb = callbacks || {};

  let _enabled = Boolean(enabled);
  let _simTime = 0;
  let _lastExtSimT = NaN;
  let _nextIncidentId = 1;

  /* Derive CBD attraction centroid dynamically from actual road network hotspots (scales to any map!) */
  let cbdX = 0, cbdZ = 0, cbdW = 0;
  for (let i = 0; i < edges.length; i++) {
    const e = edges[i];
    if (!e || e.bus) continue;
    if ((e.hotM || 1) >= 4.0) {
      const w = (e.hotM || 1) * (e.pl?.L || 10);
      cbdX += (e.midX || 0) * w;
      cbdZ += (e.midZ || 0) * w;
      cbdW += w;
    }
  }
  if (cbdW > 0) {
    cbdX /= cbdW;
    cbdZ /= cbdW;
  } else {
    let nC = 0;
    for (let i = 0; i < OD_ZONES.length; i++) {
      if (OD_ZONES[i].kind === 'cbd') { cbdX += OD_ZONES[i].x; cbdZ += OD_ZONES[i].z; nC++; }
    }
    if (nC > 0) { cbdX /= nC; cbdZ /= nC; }
  }

  /* Pre-classify candidate edges & directional CBD alignment across ALL regions (O(1) hot lookup!) */
  const mogokEdges = [];
  const accidentEdges = [];
  const roadworkEdges = [];
  const puddleEdges = [];

  for (let i = 0; i < edges.length; i++) {
    const e = edges[i];
    if (!e || !e.pl) continue;
    const L = e.pl.L;
    const nL = e.lanes ? e.lanes.length : 1;
    /* Directional CBD alignment: +1 = heading toward CBD (inbound), -1 = heading away (outbound) */
    const p0 = e.pl.p[0];
    const p1 = e.pl.p[e.pl.p.length - 1];
    const edx = p1[0] - p0[0], edz = p1[1] - p0[1];
    const eLen = Math.hypot(edx, edz) || 1;
    const toCbdX = cbdX - (e.midX || 0), toCbdZ = cbdZ - (e.midZ || 0);
    const dCbd = Math.hypot(toCbdX, toCbdZ);
    e._cbdAlign = dCbd > 120 ? ((edx / eLen) * (toCbdX / dCbd) + (edz / eLen) * (toCbdZ / dCbd)) : 0;

    if (e.bus || e.isAlley || e.isTinyAlley) continue;
    if (nL >= 2 && L >= 42 && (e.isArtery || e.isToll)) {
      mogokEdges.push(e);
    }
    if (nL >= 2 && L >= 48 && (e.isArtery || e.isToll || (e.r?.c && /link/.test(e.r.c)))) {
      accidentEdges.push(e);
    }
    if (nL >= 2 && L >= 65 && e.isArtery && !e.isToll) {
      roadworkEdges.push(e);
    }
    if (!e.isToll && L >= 35 && (e.isArtery || e.r?.c === 'tertiary') && (e.yA ?? 0.3) < 0.55) {
      puddleEdges.push(e);
    }
  }

  /* O(1) active incident & puddle spatial indexes (zero per-tick array allocation!) */
  const activeIncidents = [];
  const edgeIncidents = new Map(); // edgeId -> Incident[]
  const edgePuddles = new Map();   // edgeId -> { edgeId, s0, s1, speedMul }
  const activeSirens = [];         // { uid, role, edgeId, lane, s, x, z, tx, tz }
  const _sirenPool = Array.from({ length: 8 }, () => ({
    uid: -1, role: 'patwal', edgeId: -1, lane: 0, s: 0, x: 0, z: 0, tx: 1, tz: 0,
  }));
  const _obsScratch = { found: false, dist: 1e9, kind: '', s: 0, lane: 0, id: -1, speedMul: 1.0 };

  /* Directional rush wave live state */
  const waveState = {
    mode: 'normal', // 'berangkat' | 'pulang' | 'midday' | 'cfd' | 'night' | 'normal'
    inboundWave: 0,
    outboundWave: 0,
    stress: 0,
  };

  /* Scheduler cooldowns (realistic subtle cadence: never overwhelms the city!) */
  let _mogokCd = 18.0;
  let _accidentCd = 75.0;
  let _roadworkCd = 32.0;
  let _puddleRainActive = false;

  const stats = {
    totalMogok: 0,
    totalAccidents: 0,
    totalRoadwork: 0,
    totalCleared: 0,
    tollTapStops: 0,
    sirenPreemptions: 0,
    respondersDispatched: 0,
  };

  function _indexEdgeIncident(inc) {
    let list = edgeIncidents.get(inc.edgeId);
    if (!list) { list = []; edgeIncidents.set(inc.edgeId, list); }
    list.push(inc);
  }

  function _unindexEdgeIncident(inc) {
    const list = edgeIncidents.get(inc.edgeId);
    if (!list) return;
    const idx = list.indexOf(inc);
    if (idx >= 0) list.splice(idx, 1);
    if (list.length === 0) edgeIncidents.delete(inc.edgeId);
  }

  function _countKind(kind) {
    let n = 0;
    for (let i = 0; i < activeIncidents.length; i++) {
      if (activeIncidents[i].kind === kind) n++;
    }
    return n;
  }

  function _updateCommuterWaves(wCtx) {
    const h = wCtx?.hour ?? 12;
    const isWeekend = Boolean(wCtx?.isWeekend || wCtx?.dayMode === 'cfd' || wCtx?.dayMode === 'weekend' || wCtx?.dayMode === 2);
    const isFriday = Boolean(wCtx?.isFriday || wCtx?.dayMode === 'friday' || wCtx?.dayMode === 1);
    const rain = clamp(wCtx?.rainIntensity ?? wCtx?.rain ?? 0, 0, 1);

    /* Berangkat Kerja: weekday 06:30..09:30 inbound CBD wave */
    const amIn = isWeekend ? 0 : smoothstep(h, 6.25, 6.85) * (1 - smoothstep(h, 9.05, 9.65));
    /* Pulang Kerja: weekday & Friday 16:30..20:00 outbound wave */
    const pmOut = isWeekend
      ? smoothstep(h, 16.5, 17.5) * (1 - smoothstep(h, 19.2, 20.3)) * 0.35
      : clamp(smoothstep(h, 16.25, 16.95) * (1 - smoothstep(h, 19.35, 20.25)) * (isFriday ? 1.08 : 1.0), 0, 1);

    waveState.inboundWave = clamp(amIn, 0, 1);
    waveState.outboundWave = clamp(pmOut, 0, 1);
    if (isWeekend && h >= 6 && h <= 10.5) waveState.mode = 'cfd';
    else if (waveState.inboundWave > 0.25) waveState.mode = 'berangkat';
    else if (waveState.outboundWave > 0.25) waveState.mode = 'pulang';
    else if (h >= 11.2 && h <= 14.2) waveState.mode = 'midday';
    else if (h >= 22.0 || h < 5.0) waveState.mode = 'night';
    else waveState.mode = 'normal';

    const incStress = clamp(activeIncidents.length * 0.14 + (edgePuddles.size > 0 ? 0.12 : 0), 0, 0.55);
    waveState.stress = clamp(Math.max(waveState.inboundWave, waveState.outboundWave) * 0.65 + rain * 0.28 + incStress, 0, 1);
  }

  /**
   * Directional demand multiplier for any edge (scales automatically with network expansion).
   */
  function getEdgeDemandMultiplier(e) {
    if (!e || !_enabled) return 1.0;
    const align = e._cbdAlign || 0;
    let mul = 1.0;
    if (waveState.inboundWave > 0.02) {
      if (align > 0.15) mul += waveState.inboundWave * 0.85 * align;
      else if (align < -0.25) mul -= waveState.inboundWave * 0.18 * (-align);
    }
    if (waveState.outboundWave > 0.02) {
      if (align < -0.15) mul += waveState.outboundWave * 0.95 * (-align);
      else if (align > 0.25) mul -= waveState.outboundWave * 0.16 * align;
    }
    return clamp(mul, 0.72, 2.0);
  }

  /**
   * Deterministic Jasa Marga e-Toll barrier tap stop duration (1.8..3.5 s).
   */
  function getTollTapDuration(vehUid, vehType, gateIdx = 0, rushFactor = 0, rainFactor = 0) {
    const h = hash01(vehUid + 17, gateIdx + 31);
    const isHeavy = vehType === 'truck' || vehType === 'container' || vehType === 'bus' || vehType === 'coach';
    const base = isHeavy ? (2.45 + h * 0.85) : (1.80 + h * 0.80);
    const extra = clamp(rushFactor * 0.18 + rainFactor * 0.15, 0, 0.30);
    return clamp(base + extra, 1.80, 3.50);
  }

  function recordTollTapStop() {
    stats.tollTapStops++;
  }

  /**
   * Trigger a vehicle breakdown (mogok) on an explicit vehicle or multi-lane edge.
   * Vehicle pulls partially toward shoulder/curb with 4-way hazard blinkers; clears after 75..140 s.
   */
  function triggerBreakdown(vehOrEdge = null, opts = {}) {
    let v = null;
    let e = null;
    if (vehOrEdge && vehOrEdge.uid !== undefined && vehOrEdge.e) {
      v = vehOrEdge;
      e = v.e;
    } else if (vehOrEdge && vehOrEdge.pl) {
      e = vehOrEdge;
    } else if (cb.pickBreakdownVehicle) {
      v = cb.pickBreakdownVehicle(mogokEdges, rng);
      if (v && v._incCooldownUntil && _simTime < v._incCooldownUntil) v = null;
      e = v ? v.e : null;
    }

    if (!e && mogokEdges.length) {
      e = mogokEdges[Math.floor(rng() * mogokEdges.length)];
    }
    if (!e || (e.lanes?.length || 1) < 2 || e.pl.L < 28) return null;
    if (edgeIncidents.has(e.i)) return null;

    const optObj = typeof opts === 'number' ? { duration: opts } : (opts || {});
    const lane = v ? v.lane : (optObj.lane ?? 0);
    const s = v ? clamp(v.s, 8, Math.max(8, e.pl.L - 10)) : clamp(optObj.s ?? (e.pl.L * rr(0.32, 0.68)), 10, Math.max(10, e.pl.L - 12));
    const nL = e.lanes.length;
    /* Pull partially toward curb (lane 0 -> +offset) or inner shoulder (fast lane -> -offset) */
    const pullTarget = lane === 0 ? 0.68 : (lane === nL - 1 ? -0.45 : 0.42);
    const duration = clamp(optObj.duration ?? rr(75, 135), 10, 240);

    const inc = {
      id: _nextIncidentId++,
      kind: INC_MOGOK,
      edge: e,
      edgeId: e.i,
      lane,
      s,
      len: 7.5,
      pullTarget,
      elapsed: 0,
      duration,
      phase: 'stalled',
      veh: v,
      vehUid: v ? v.uid : -1,
      responder: null,
      responderUid: -1,
      sirenRole: null,
    };

    if (v) {
      v._incident = inc;
      v._turnSig = 2.0;
      v._turnT = duration;
    }
    activeIncidents.push(inc);
    _indexEdgeIncident(inc);
    stats.totalMogok++;
    return inc;
  }

  /**
   * Trigger a minor collision (kecelakaan ringan) on a multi-lane arterial/merge edge and dispatch
   * a real Patwal / Ambulance / Tow responder with active siren preemption. Clears in 90..180 s.
   */
  function triggerCollision(edgeOrVeh = null, opts = {}) {
    let v = null;
    let e = null;
    if (edgeOrVeh && edgeOrVeh.uid !== undefined && edgeOrVeh.e) {
      v = edgeOrVeh;
      e = v.e;
    } else if (edgeOrVeh && edgeOrVeh.pl) {
      e = edgeOrVeh;
    } else if (cb.pickAccidentVehicle) {
      v = cb.pickAccidentVehicle(accidentEdges, rng);
      e = v ? v.e : null;
    }

    if (!e && accidentEdges.length) {
      e = accidentEdges[Math.floor(rng() * accidentEdges.length)];
    }
    if (!e || (e.lanes?.length || 1) < 2 || e.pl.L < 34) return null;
    if (edgeIncidents.has(e.i)) return null;

    const optObj = typeof opts === 'number' ? { duration: opts } : (opts || {});
    const lane = v ? v.lane : (optObj.lane ?? 0);
    const s = v ? clamp(v.s, 12, Math.max(12, e.pl.L - 12)) : clamp(optObj.s ?? (e.pl.L * rr(0.35, 0.65)), 12, Math.max(12, e.pl.L - 14));
    const duration = clamp(optObj.duration ?? rr(90, 175), 15, 240);
    const roleRoll = rng();
    const sirenRole = optObj.sirenRole || (roleRoll < 0.45 ? 'patwal' : roleRoll < 0.80 ? 'ambulance' : 'tow');

    const pAt = e.lanes[Math.min(lane, e.lanes.length - 1)].at(s);
    const inc = {
      id: _nextIncidentId++,
      kind: INC_ACCIDENT,
      edge: e,
      edgeId: e.i,
      lane,
      s,
      x: pAt[0],
      z: pAt[1],
      len: 11.5,
      pullTarget: lane === 0 ? 0.55 : -0.35,
      elapsed: 0,
      duration,
      phase: 'responding',
      veh: v,
      vehUid: v ? v.uid : -1,
      responder: null,
      responderUid: -1,
      sirenRole,
      onSceneElapsed: 0,
    };

    if (v) {
      v._incident = inc;
      v._turnSig = 2.0;
      v._turnT = duration;
    }

    /* Dispatch a real Patwal / Ambulance / Tow vehicle upstream on the corridor! */
    if (cb.dispatchResponder) {
      const resp = cb.dispatchResponder(inc, sirenRole);
      if (resp) {
        inc.responder = resp;
        inc.responderUid = resp.uid;
        resp._emergency = {
          incidentId: inc.id,
          role: sirenRole,
          targetEdge: e,
          targetEdgeId: e.i,
          targetS: Math.max(2, s - 8.5),
          targetX: inc.x,
          targetZ: inc.z,
          phase: 'enroute',
          sirenActive: true,
        };
        stats.respondersDispatched++;
      }
    }

    activeIncidents.push(inc);
    _indexEdgeIncident(inc);
    stats.totalAccidents++;
    return inc;
  }

  /**
   * Trigger a temporary single-lane roadwork closure on a multi-lane non-toll arterial.
   */
  function triggerRoadwork(edge = null, opts = {}) {
    let e = edge;
    if (!e && roadworkEdges.length) {
      e = roadworkEdges[Math.floor(rng() * roadworkEdges.length)];
    }
    if (!e || (e.lanes?.length || 1) < 2 || e.pl.L < 50) return null;
    if (edgeIncidents.has(e.i)) return null;

    const optObj = typeof opts === 'number' ? { duration: opts } : (opts || {});
    const s = clamp(optObj.s ?? (e.pl.L * rr(0.30, 0.65)), 16, Math.max(16, e.pl.L - 22));
    const duration = clamp(optObj.duration ?? rr(160, 230), 20, 360);
    const inc = {
      id: _nextIncidentId++,
      kind: INC_ROADWORK,
      edge: e,
      edgeId: e.i,
      lane: optObj.lane ?? 0,
      s,
      len: clamp(optObj.len ?? 20.0, 12, 32),
      pullTarget: 0,
      elapsed: 0,
      duration,
      phase: 'active',
      veh: null,
      vehUid: -1,
      responder: null,
      responderUid: -1,
      sirenRole: null,
    };

    activeIncidents.push(inc);
    _indexEdgeIncident(inc);
    stats.totalRoadwork++;
    return inc;
  }

  function _clearIncidentAt(idx, simT = _simTime) {
    const inc = activeIncidents[idx];
    if (!inc) return;
    _unindexEdgeIncident(inc);
    if (inc.veh && inc.veh._incident === inc) {
      inc.veh._incident = null;
      inc.veh._incCooldownUntil = (Number.isFinite(simT) ? simT : _simTime) + 300;
      inc.veh._turnSig = 0;
      inc.veh._turnT = 0;
    }
    if (inc.responder && inc.responder._emergency?.incidentId === inc.id) {
      inc.responder._emergency = null;
      inc.responder._turnSig = 0;
      inc.responder._turnT = 0;
      if (cb.releaseResponder) cb.releaseResponder(inc.responder, inc);
    }
    activeIncidents.splice(idx, 1);
    stats.totalCleared++;
  }

  function clearAll() {
    while (activeIncidents.length > 0) _clearIncidentAt(activeIncidents.length - 1);
    edgeIncidents.clear();
    edgePuddles.clear();
    activeSirens.length = 0;
    _clearCityEvents();
    _familyCooldownUntil.clear();
    _puddleRainActive = false;
  }

  function _syncRainPuddles(rainIntensity) {
    if (!_enabled || rainIntensity < 0.12) {
      if (_puddleRainActive) {
        edgePuddles.clear();
        _puddleRainActive = false;
      }
      return;
    }
    if (rainIntensity >= 0.22 && !_puddleRainActive && puddleEdges.length > 0) {
      _puddleRainActive = true;
      const targetN = Math.min(4, puddleEdges.length);
      for (let k = 0; k < targetN; k++) {
        const pe = puddleEdges[Math.floor(rng() * puddleEdges.length)];
        if (!pe || edgePuddles.has(pe.i)) continue;
        const s0 = pe.pl.L * 0.20;
        const s1 = Math.min(pe.pl.L - 4, s0 + Math.min(42, pe.pl.L * 0.55));
        edgePuddles.set(pe.i, {
          edgeId: pe.i,
          s0,
          s1,
          speedMul: clamp(0.68 - rainIntensity * 0.20, 0.45, 0.72),
        });
      }
    }
  }

  /**
   * Preempt upcoming signalized junctions along an active emergency responder's corridor (up to 2 hops / 130 m).
   */
  function _applySirenSignalPreemption(resp) {
    if (!junctionController || !resp || !resp.e) return;
    let curE = resp.e;
    let distRem = curE.pl.L - resp.s;
    for (let hop = 0; hop < 3 && curE && distRem <= 135; hop++) {
      if (curE.light) {
        const ok = junctionController.requestEmergencyPreemption(
          curE.light.junctionId,
          curE.light.armIdx,
          resp.uid,
          6.0,
        );
        if (ok) stats.sirenPreemptions++;
      } else if (junctionTopology?.edgeToJunction) {
        const ji = junctionTopology.edgeToJunction.get(curE.i);
        if (ji && ji.junction.control === 'signalized') {
          const ok = junctionController.requestEmergencyPreemption(
            ji.junction.id,
            ji.arm.armIdx,
            resp.uid,
            6.0,
          );
          if (ok) stats.sirenPreemptions++;
        }
      }
      const nextE = hop === 0 ? resp.nx : (curE.out && curE.out.length ? curE.out[0] : null);
      if (!nextE || nextE === curE) break;
      distRem += nextE.pl.L;
      curE = nextE;
    }
  }

  const activeCityEvents = [];
  const cityRng = makeSeededRng((seed ^ 0x9E3779B9) >>> 0);
  const crr = (a, b) => a + cityRng() * (b - a);
  let _nextCityEvtId = 1;
  let _cityEvtCd = 6.0;
  let _totalCityEvents = 0;
  const _familyCooldownUntil = new Map();
  const CITY_EVT_LIMITS = {
    [EVT_SCHOOL_SURGE]:           { cd: 180, maxConc: 2 },
    [EVT_GARBAGE_CLEANING]:       { cd: 180, maxConc: 2 },
    [EVT_PKL_SETUP_CLOSE]:        { cd: 120, maxConc: 2 },
    [EVT_GBK_NEIGHBORHOOD_SURGE]: { cd: 180, maxConc: 2 },
    [EVT_RAIN_SHELTER_RUSH]:      { cd: 120, maxConc: 2 },
    [EVT_LOCALIZED_POWER_OUTAGE]: { cd: 300, maxConc: 1 },
    [EVT_COMMERCIAL_DELIVERY]:    { cd: 60,  maxConc: 3 },
    [EVT_ANIMAL_ENCOUNTER]:       { cd: 75,  maxConc: 3 },
  };
  const _candFams = new Array(8);
  const _candWeights = new Float64Array(8);

  function _canAutoSpawnFamily(family, nowT) {
    const lim = CITY_EVT_LIMITS[family];
    if (!lim) return true;
    const until = _familyCooldownUntil.get(family) || 0;
    if (nowT < until) return false;
    let conc = 0;
    for (let i = 0; i < activeCityEvents.length; i++) {
      if (activeCityEvents[i].family === family) conc++;
    }
    return conc < lim.maxConc;
  }

  function _clearCityEvents(wCtx = null) {
    for (let i = activeCityEvents.length - 1; i >= 0; i--) {
      const ev = activeCityEvents[i];
      ev.active = false;
      if (ev.outageId && wCtx && Array.isArray(wCtx.outageZones)) {
        const idxO = wCtx.outageZones.findIndex(z => z && z.id === ev.outageId);
        if (idxO >= 0) wCtx.outageZones.splice(idxO, 1);
      }
    }
    activeCityEvents.length = 0;
  }

  function triggerCityEvent(family, opts = {}) {
    if (!_enabled) return null;
    const x = Number.isFinite(opts.x) ? opts.x : (cbdX + (cityRng() - 0.5) * 2600);
    const z = Number.isFinite(opts.z) ? opts.z : (cbdZ + (cityRng() - 0.5) * 2600);
    const radius = opts.radius ?? (family === EVT_LOCALIZED_POWER_OUTAGE ? 240 : family === EVT_GBK_NEIGHBORHOOD_SURGE ? 320 : 85);
    const duration = opts.duration ?? (family === EVT_LOCALIZED_POWER_OUTAGE ? 95 : family === EVT_SCHOOL_SURGE ? 110 : 75);
    const ev = {
      id: _nextCityEvtId++,
      family,
      x, z,
      radius,
      elapsed: 0,
      duration,
      active: true,
      outageId: null,
      detail: opts.detail || family.toLowerCase(),
    };
    if (family === EVT_LOCALIZED_POWER_OUTAGE && opts.wCtx && typeof opts.wCtx.addOutageZone === 'function') {
      ev.outageId = `evt_outage_${ev.id}`;
      opts.wCtx.addOutageZone({ id: ev.outageId, x, z, radius, strength: 1.0 });
    }
    activeCityEvents.push(ev);
    _totalCityEvents++;
    const lim = CITY_EVT_LIMITS[family];
    if (lim) _familyCooldownUntil.set(family, _simTime + lim.cd);
    return ev;
  }

  function _stepCityEvents(dt, wCtx) {
    const h = wCtx?.hour ?? 10;
    const rain = clamp(wCtx?.rainIntensity ?? wCtx?.rain ?? 0, 0, 1);
    for (let i = activeCityEvents.length - 1; i >= 0; i--) {
      const ev = activeCityEvents[i];
      ev.elapsed += dt;
      if (ev.elapsed >= ev.duration) {
        ev.active = false;
        if (ev.outageId && wCtx && Array.isArray(wCtx.outageZones)) {
          const idxO = wCtx.outageZones.findIndex(z => z && z.id === ev.outageId);
          if (idxO >= 0) wCtx.outageZones.splice(idxO, 1);
        }
        activeCityEvents.splice(i, 1);
      }
    }
    _cityEvtCd -= dt;
    if (_cityEvtCd <= 0 && activeCityEvents.length < 10) {
      _cityEvtCd = crr(14, 28);
      const isWeekend = wCtx?.dayModeCode === 2 || wCtx?.dayMode === 'cfd' || wCtx?.dayMode === 2;
      let candN = 0;
      let totalW = 0;
      const addCand = (fam, w) => {
        if (w <= 0 || !_canAutoSpawnFamily(fam, _simTime)) return;
        _candFams[candN] = fam;
        _candWeights[candN] = w;
        candN++;
        totalW += w;
      };
      if (rain > 0.25) addCand(EVT_RAIN_SHELTER_RUSH, 0.95);
      if (h >= 4.0 && h < 6.5) addCand(EVT_GARBAGE_CLEANING, 0.85);
      if (!isWeekend && ((h >= 6.4 && h <= 7.8) || (h >= 12.2 && h <= 14.5))) addCand(EVT_SCHOOL_SURGE, 0.90);
      if (h >= 16.5 && h <= 20.5) addCand(EVT_PKL_SETUP_CLOSE, 0.62);
      if (wCtx?.eventMode === 'gbk_match' || wCtx?.eventMode === 'gbk_concert') {
        addCand(EVT_GBK_NEIGHBORHOOD_SURGE, 0.95);
      } else if (h >= 17.5 && h <= 21.0) {
        addCand(EVT_GBK_NEIGHBORHOOD_SURGE, 0.36);
      }
      addCand(EVT_COMMERCIAL_DELIVERY, 0.42);
      addCand(EVT_ANIMAL_ENCOUNTER, 0.28);
      if (cityRng() < 0.02 && !activeCityEvents.some(e => e.family === EVT_LOCALIZED_POWER_OUTAGE)) {
        addCand(EVT_LOCALIZED_POWER_OUTAGE, 0.15);
      }
      if (candN > 0 && totalW > 0) {
        let pickR = cityRng() * totalW;
        let family = _candFams[candN - 1];
        for (let i = 0; i < candN; i++) {
          pickR -= _candWeights[i];
          if (pickR <= 0) { family = _candFams[i]; break; }
        }
        const pickE = edges.length ? edges[Math.floor(cityRng() * edges.length)] : null;
        triggerCityEvent(family, {
          x: pickE?.midX ?? cbdX,
          z: pickE?.midZ ?? cbdZ,
          duration: family === EVT_LOCALIZED_POWER_OUTAGE ? 45 : undefined,
          wCtx,
        });
      }
    }
  }

  /**
   * Advance procedural Jakarta traffic events & active emergency responders by `dt` seconds.
   */
  function step(dt, wCtx = null) {
    if (dt <= 0) return;
    if (Number.isFinite(wCtx?.simTimeSec) && wCtx.simTimeSec !== _lastExtSimT) {
      _lastExtSimT = wCtx.simTimeSec;
      _simTime = wCtx.simTimeSec;
    } else {
      _simTime += dt;
    }
    _updateCommuterWaves(wCtx);
    activeSirens.length = 0;

    if (!_enabled) {
      if (activeIncidents.length > 0 || edgePuddles.size > 0 || activeCityEvents.length > 0) {
        _clearCityEvents(wCtx);
        clearAll();
      }
      return;
    }

    const rain = clamp(wCtx?.rainIntensity ?? wCtx?.rain ?? 0, 0, 1);
    const rush = Math.max(waveState.inboundWave, waveState.outboundWave, wCtx?.rush ?? 0);
    _syncRainPuddles(rain);
    _stepCityEvents(dt, wCtx);

    /* 1) Step active incidents, responder arrival, siren preemption & clean clearance */
    let sirenIdx = 0;
    for (let i = activeIncidents.length - 1; i >= 0; i--) {
      const inc = activeIncidents[i];
      inc.elapsed += dt;

      /* Keep incident position synced to real stalled vehicle if still rolling to shoulder */
      if (inc.veh) {
        if (inc.veh._wreck || inc.veh._vehIdx < 0) {
          inc.veh = null;
        } else {
          if (inc.veh.e && inc.veh.e.i === inc.edgeId) {
            inc.s = inc.veh.s;
            inc.lane = inc.veh.lane;
          }
          inc.veh._turnSig = 2.0;
          inc.veh._turnT = 1.5;
        }
      }

      /* Track emergency responder arrival & active siren preemption */
      const resp = inc.responder;
      if (resp) {
        if (resp._wreck || resp._vehIdx < 0 || !resp._emergency) {
          inc.responder = null;
          inc.responderUid = -1;
        } else {
          const em = resp._emergency;
          if (em.phase === 'enroute' && resp.e) {
            const onSameEdge = resp.e.i === inc.edgeId;
            const dS = onSameEdge ? (inc.s - resp.s) : 999;
            if ((onSameEdge && dS <= 16 && dS >= -6) || inc.elapsed >= inc.duration * 0.65) {
              em.phase = 'onscene';
              inc.phase = 'onscene';
            }
          }
          if (em.phase === 'onscene') {
            inc.onSceneElapsed += dt;
            resp._turnSig = 2.0;
            resp._turnT = 1.5;
          }
          if (em.sirenActive && resp.e && sirenIdx < _sirenPool.length) {
            const sRec = _sirenPool[sirenIdx++];
            const lanePl = resp.e.lanes[Math.min(resp.lane, resp.e.lanes.length - 1)];
            const pR = lanePl.at(clamp(resp.s, 0, resp.e.pl.L));
            sRec.uid = resp.uid;
            sRec.role = em.role;
            sRec.edgeId = resp.e.i;
            sRec.lane = resp.lane;
            sRec.s = resp.s;
            sRec.x = pR[0];
            sRec.z = pR[1];
            sRec.tx = pR[2];
            sRec.tz = pR[3];
            activeSirens.push(sRec);
            if (em.phase === 'enroute') _applySirenSignalPreemption(resp);
          }
        }
      }

      if (inc.elapsed >= inc.duration) {
        _clearIncidentAt(i, Number.isFinite(wCtx?.simTimeSec) ? wCtx.simTimeSec : _simTime);
      }
    }

    /* 2) Cadence scheduler (subtle authentic Jakarta realism: 1-2 mogok, rare 1 accident, 1 roadwork) */
    const cadenceMul = 1.0 + rush * 0.55 + rain * 0.65;
    const maxMogok = (rush > 0.35 || rain > 0.30) ? 2 : 1;
    _mogokCd -= dt * cadenceMul;
    if (_mogokCd <= 0) {
      if (_countKind(INC_MOGOK) < maxMogok) {
        triggerBreakdown(null);
      }
      _mogokCd = rr(42, 85);
    }

    _accidentCd -= dt * cadenceMul;
    if (_accidentCd <= 0) {
      if (_countKind(INC_ACCIDENT) < 1) {
        triggerCollision(null);
      }
      _accidentCd = rr(150, 250);
    }

    _roadworkCd -= dt;
    if (_roadworkCd <= 0) {
      if (_countKind(INC_ROADWORK) < 1) {
        triggerRoadwork(null);
      }
      _roadworkCd = rr(170, 240);
    }
  }

  /**
   * O(1) query for upstream lane obstruction ahead of `(edgeId, lane, s)`.
   * Writes into pre-allocated `out` (zero GC in stepTraffic hot loop!).
   */
  function queryLaneObstructionInto(out, edgeId, lane, s, vehUid = -1) {
    out.found = false;
    out.dist = 1e9;
    out.kind = '';
    out.s = 0;
    out.lane = lane;
    out.id = -1;
    out.speedMul = 1.0;
    if (!_enabled) return out;

    const list = edgeIncidents.get(edgeId);
    if (list && list.length) {
      for (let i = 0; i < list.length; i++) {
        const inc = list[i];
        if (vehUid >= 0 && (inc.vehUid === vehUid || inc.responderUid === vehUid)) continue;
        if (inc.lane !== lane) continue;
        const startS = inc.kind === INC_ROADWORK ? inc.s : (inc.s - inc.len * 0.5);
        const endS = inc.kind === INC_ROADWORK ? (inc.s + inc.len) : (inc.s + inc.len * 0.5);
        if (s > endS + 1.0) continue;
        const dist = startS - s;
        if (dist < 62 && dist < out.dist) {
          out.found = true;
          out.dist = dist;
          out.kind = inc.kind;
          out.s = startS;
          out.lane = inc.lane;
          out.id = inc.id;
        }
      }
    }

    const pud = edgePuddles.get(edgeId);
    if (pud && s >= pud.s0 - 14 && s <= pud.s1) {
      out.speedMul = pud.speedMul;
    }
    return out;
  }

  /**
   * O(k_sirens) check whether an active siren is approaching behind vehicle `(edgeId, s)`.
   * Returns lateral yield offset (+curbward meters) or 0 if no siren nearby.
   */
  function getSirenYieldOffset(edgeId, s, vehUid) {
    if (!_enabled || activeSirens.length === 0) return 0;
    for (let i = 0; i < activeSirens.length; i++) {
      const sr = activeSirens[i];
      if (sr.uid === vehUid || sr.edgeId !== edgeId) continue;
      const aheadDist = s - sr.s;
      if (aheadDist > -4.0 && aheadDist < 58.0) {
        return 0.72; // Pull left/curbward smoothly in Indonesian LHT to clear right fast lane!
      }
    }
    return 0;
  }

  function queryCityEventSlowdown(x, z) {
    if (!_enabled || activeCityEvents.length === 0) return 1.0;
    let mul = 1.0;
    for (let i = 0; i < activeCityEvents.length; i++) {
      const ev = activeCityEvents[i];
      if (!ev || !ev.active) continue;
      const dx = x - ev.x, dz = z - ev.z;
      if (dx * dx + dz * dz > ev.radius * ev.radius) continue;
      const fam = ev.family;
      if (fam === EVT_SCHOOL_SURGE || fam === EVT_GARBAGE_CLEANING || fam === EVT_COMMERCIAL_DELIVERY || fam === EVT_PKL_SETUP_CLOSE) {
        if (0.68 < mul) mul = 0.68;
      } else if (fam === EVT_GBK_NEIGHBORHOOD_SURGE || fam === EVT_RAIN_SHELTER_RUSH) {
        if (0.75 < mul) mul = 0.75;
      }
    }
    return mul;
  }

  function getEdgeIncidents(edgeId) {
    return edgeIncidents.get(edgeId) || null;
  }

  function getEdgePuddle(edgeId) {
    return edgePuddles.get(edgeId) || null;
  }

  function getAuditSnapshot() {
    let activeMogok = 0, activeAccidents = 0, activeRoadwork = 0;
    for (let i = 0; i < activeIncidents.length; i++) {
      const k = activeIncidents[i].kind;
      if (k === INC_MOGOK) activeMogok++;
      else if (k === INC_ACCIDENT) activeAccidents++;
      else if (k === INC_ROADWORK) activeRoadwork++;
    }
    return {
      enabled: _enabled,
      waveMode: waveState.mode,
      inboundWave: +waveState.inboundWave.toFixed(2),
      outboundWave: +waveState.outboundWave.toFixed(2),
      stress: +waveState.stress.toFixed(2),
      activeMogok,
      activeAccidents,
      activeRoadwork,
      activePuddles: edgePuddles.size,
      activeSirens: activeSirens.length,
      activeCityEvents: activeCityEvents.length,
      totalCityEvents: _totalCityEvents,
      eventFamilies: CITY_EVENT_FAMILIES.length,
      totalMogok: stats.totalMogok,
      totalAccidents: stats.totalAccidents,
      totalRoadwork: stats.totalRoadwork,
      totalCleared: stats.totalCleared,
      tollTapStops: stats.tollTapStops,
      sirenPreemptions: stats.sirenPreemptions,
      respondersDispatched: stats.respondersDispatched,
    };
  }

  return {
    step,
    isEnabled: () => _enabled,
    setEnabled(flag) {
      const next = Boolean(flag);
      if (!next && _enabled) clearAll();
      _enabled = next;
      return _enabled;
    },
    toggle() { return this.setEnabled(!_enabled); },
    getWaveState: () => waveState,
    getEdgeDemandMultiplier,
    getTollTapDuration,
    recordTollTapStop,
    triggerBreakdown,
    triggerCollision,
    triggerRoadwork,
    triggerCityEvent,
    clearAll,
    queryLaneObstructionInto,
    getSirenYieldOffset,
    queryCityEventSlowdown,
    getEdgeIncidents,
    getEdgePuddle,
    getActiveSirens: () => activeSirens,
    getActiveIncidents: () => activeIncidents,
    getActiveCityEvents: () => activeCityEvents,
    getActiveSirenCount: () => activeSirens.length,
    getActiveIncidentCount: () => activeIncidents.length,
    hasActiveSirens: () => activeSirens.length > 0,
    hasActiveIncidents: () => activeIncidents.length > 0,
    getAuditSnapshot,
    _obsScratch,
  };
}
