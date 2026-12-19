/**
 * Jakarta Traffic Demand Waves & e-Toll Gate Director (JakSim).
 *
 * Pure ES module (zero Three.js dependency, 100% deterministic seeded, zero Math.random()).
 * Focused strictly on core urban traffic causality (Cities: Skylines / SimCity model):
 *   1. Directional Weekday Commuter Rush Waves:
 *      - Berangkat Kerja (06:30..09:30 weekdays): inbound CBD surge across tollways & arterials
 *      - Pulang Kerja (16:30..20:00 weekdays/Friday): outbound surge across tollways & arterials
 *   2. Real Jasa Marga e-Toll barrier tap stops (1.8..3.5 s) generating organic toll queues
 *   3. World-context localized power outage event bridge (explicit triggers only)
 *
 * Retired gimmicks (random vehicle breakdowns/mogok, random collisions/accidents,
 * roadwork cones, rain-puddle traps & fake ambulance siren overrides) are removed from
 * runtime traffic flow so vehicles focus 100% on road topology, turns, intersections & tolls.
 */

import { clamp, smoothstep, OD_ZONES } from './unified-agent-kernel.js';

export const INC_MOGOK    = 'mogok';
export const INC_ACCIDENT = 'accident';
export const INC_ROADWORK = 'roadwork';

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

const EMPTY_LIST = Object.freeze([]);

function hash01(a, b) {
  let h = (Math.imul(a | 0, 2654435761) ^ Math.imul(b | 0, 2246822519)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function createTrafficEventDirector({
  edges = [],
  enabled = true,
} = {}) {
  let _enabled = Boolean(enabled);
  let _simTime = 0;
  let _nextCityEvtId = 1;
  let _totalCityEvents = 0;

  /* Derive CBD attraction centroid dynamically from actual road network hotspots */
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

  for (let i = 0; i < edges.length; i++) {
    const e = edges[i];
    if (!e || !e.pl) continue;
    const p0 = e.pl.p[0];
    const p1 = e.pl.p[e.pl.p.length - 1];
    const edx = p1[0] - p0[0], edz = p1[1] - p0[1];
    const eLen = Math.hypot(edx, edz) || 1;
    const toCbdX = cbdX - (e.midX || 0), toCbdZ = cbdZ - (e.midZ || 0);
    const dCbd = Math.hypot(toCbdX, toCbdZ);
    e._cbdAlign = dCbd > 120 ? ((edx / eLen) * (toCbdX / dCbd) + (edz / eLen) * (toCbdZ / dCbd)) : 0;
  }

  const activeCityEvents = [];
  const _obsScratch = { found: false, dist: 1e9, kind: '', s: 0, lane: 0, id: -1, speedMul: 1.0 };

  const waveState = {
    mode: 'normal',
    inboundWave: 0,
    outboundWave: 0,
    stress: 0,
  };

  const stats = {
    tollTapStops: 0,
  };

  function _updateCommuterWaves(wCtx) {
    const h = wCtx?.hour ?? 12;
    const isWeekend = Boolean(wCtx?.isWeekend || wCtx?.dayMode === 'cfd' || wCtx?.dayMode === 'weekend' || wCtx?.dayMode === 2);
    const isFriday = Boolean(wCtx?.isFriday || wCtx?.dayMode === 'friday' || wCtx?.dayMode === 1);
    const rain = clamp(wCtx?.rainIntensity ?? wCtx?.rain ?? 0, 0, 1);

    const amIn = isWeekend ? 0 : smoothstep(h, 6.25, 6.85) * (1 - smoothstep(h, 9.05, 9.65));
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
    waveState.stress = clamp(Math.max(waveState.inboundWave, waveState.outboundWave) * 0.65 + rain * 0.28, 0, 1);
  }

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

  function triggerCityEvent(family, opts = {}) {
    if (!CITY_EVENT_FAMILIES.includes(family)) return null;
    if (family === EVT_VEHICLE_BREAKDOWN || family === EVT_TRAFFIC_COLLISION || family === EVT_ROADWORKS) return null;
    const x = Number.isFinite(opts.x) ? opts.x : cbdX;
    const z = Number.isFinite(opts.z) ? opts.z : cbdZ;
    const radius = opts.radius ?? (family === EVT_LOCALIZED_POWER_OUTAGE ? 240 : 85);
    const duration = opts.duration ?? 75;
    const ev = { id: _nextCityEvtId++, family, x, z, radius, elapsed: 0, duration, active: true };
    activeCityEvents.push(ev);
    _totalCityEvents++;
    if (family === EVT_LOCALIZED_POWER_OUTAGE && opts.wCtx && typeof opts.wCtx.addOutageZone === 'function') {
      opts.wCtx.addOutageZone({ x, z, radius, untilSimT: (opts.wCtx.simTimeSec || _simTime) + duration });
    }
    return ev;
  }

  function clearAll() {
    activeCityEvents.length = 0;
  }

  function step(dt, wCtx = null) {
    _updateCommuterWaves(wCtx);
    if (!_enabled || !(dt > 0)) return;
    _simTime += dt;
    for (let i = activeCityEvents.length - 1; i >= 0; i--) {
      const ev = activeCityEvents[i];
      ev.elapsed += dt;
      if (ev.elapsed >= ev.duration) {
        ev.active = false;
        activeCityEvents.splice(i, 1);
      }
    }
  }

  function queryLaneObstructionInto(out, _edgeId, lane) {
    out.found = false;
    out.dist = 1e9;
    out.kind = '';
    out.s = 0;
    out.lane = lane;
    out.id = -1;
    out.speedMul = 1.0;
    return out;
  }

  function getAuditSnapshot() {
    return {
      enabled: _enabled,
      waveMode: waveState.mode,
      inboundWave: +waveState.inboundWave.toFixed(2),
      outboundWave: +waveState.outboundWave.toFixed(2),
      stress: +waveState.stress.toFixed(2),
      activeMogok: 0,
      activeAccidents: 0,
      activeRoadwork: 0,
      activePuddles: 0,
      activeSirens: 0,
      activeCityEvents: activeCityEvents.length,
      totalCityEvents: _totalCityEvents,
      eventFamilies: CITY_EVENT_FAMILIES.length,
      totalMogok: 0,
      totalAccidents: 0,
      totalRoadwork: 0,
      totalCleared: 0,
      tollTapStops: stats.tollTapStops,
      sirenPreemptions: 0,
      respondersDispatched: 0,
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
    triggerBreakdown: () => null,
    triggerCollision: () => null,
    triggerRoadwork: () => null,
    triggerCityEvent,
    clearAll,
    queryLaneObstructionInto,
    getSirenYieldOffset: () => 0,
    queryCityEventSlowdown: () => 1.0,
    getEdgeIncidents: () => null,
    getEdgePuddle: () => null,
    getActiveSirens: () => EMPTY_LIST,
    getActiveIncidents: () => EMPTY_LIST,
    getActiveCityEvents: () => activeCityEvents,
    getActiveSirenCount: () => 0,
    getActiveIncidentCount: () => 0,
    hasActiveSirens: () => false,
    hasActiveIncidents: () => false,
    getAuditSnapshot,
    _obsScratch,
  };
}
