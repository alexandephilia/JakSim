/**
 * Citizen-Unified Road Incidents (`src/sim/events/traffic-incidents.js`).
 *
 * Registers 3 causal, reusable world-event handlers on `WorldEventDirector`:
 *   1. `mogok_push`: stalled car enables hazard lights & blocks its lane; up to 2 nearby citizens
 *      accept `AFF_HELP_PUSH_CAR`, physically push the vehicle at `1.15 m/s` toward the left LHT
 *      shoulder (`laneSlide >= 0.85 m`), then unblock the lane and return to normal walking.
 *   2. `speed_rollover`: causal wet-curve overspeed rollover (`rain >= 0.35`, curve speed exceeded),
 *      damped roll/pitch slide, blocks lane as Layer 1 obstacle, dispatches a REAL responder vehicle
 *      from border/portal (no teleported sirens), clears after `35..55 s`.
 *   3. `rain_underpass_shelter`: during heavy rain, emits temporary shelter affordances under
 *      real bridges/underpasses/elevated viaducts so nearby pedestrians seek dry cover.
 *
 * Pure ES module (zero Three.js dependency, deterministic).
 */
import { EVENT_ACTIVE, EVENT_RESOLVING, EVENT_CLEARED } from './world-event-director.js';
import { findNearestServiceStation } from '../../data/public-facilities-registry.js';
import { ST_WALK_SURFACE } from '../pedestrian/contracts/states.js';

export const AFF_HELP_PUSH_CAR = 'help_push_car';
export const AFF_RAIN_SHELTER = 'rain_shelter';

export const MOGOK_PUSH_SPEED_MPS = 1.15;
export const MOGOK_SHOULDER_SLIDE_M = 0.92;
export const MOGOK_MAX_HELPERS = 2;

// The obstacle remains stamped at the breakdown point until the lane clears.
// Allow for the entire forward component of the shoulder manoeuvre.
const PUSH_REAR = 2.5 + MOGOK_SHOULDER_SLIDE_M * 0.35 / 0.48 + 0.1;

function pushPositions(ev, pos) {
  const d = ev.data;
  ev.x = pos[0]; ev.z = pos[1];
  d.tx = pos[2]; d.tz = pos[3];
  let contacts = 0;
  for (const slot of d.pushSlots) {
    slot.x = ev.x - d.tx * PUSH_REAR - d.tz * slot.side;
    slot.z = ev.z - d.tz * PUSH_REAR + d.tx * slot.side;
    const h = slot.helper;
    if (h?.active && h.st === ST_WALK_SURFACE && !h._physActive && !h._disintegrated && !h._absorbedByVoid && !h._inVoidPull &&
        h.id === slot.id && h._eventTask === AFF_HELP_PUSH_CAR &&
        Math.hypot(h.x - slot.x, h.z - slot.z) <= 0.18) contacts++;
  }
  return contacts;
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function sampleVehPos(v, out) {
  if (!v || !v.e || !v.e.lanes?.[v.lane]) return false;
  const pl = v.e.lanes[v.lane];
  const s = clamp(v.s || 0, 0, pl.L || 0);
  if (pl.atInto) {
    pl.atInto(s, out);
    const lat = (v.lat || 0) + (v.laneSlide || 0) + (v._physLat || 0);
    out[0] += out[3] * lat;
    out[1] -= out[2] * lat;
    return Number.isFinite(out[0]) && Number.isFinite(out[1]);
  }
  return false;
}

function ownsVehicle(ev) {
  const v = ev.data.vehRef;
  return v && v.uid === ev.data.vehUid && v._worldEvent?.eventId === ev.id;
}

function reachablePush(ctx, pos) {
  const hash = ctx.humanSim?.spatialHash, nav = ctx.navWorld;
  if (!hash || !nav) return true;
  const x = pos[0] - pos[2] * PUSH_REAR, z = pos[1] - pos[3] * PUSH_REAR;
  if (!nav.isInCertifiedRegion(x, z)) return false;
  let reachable = false;
  hash.forEachNeighbor(x, z, 28, h => {
    if (!reachable && h.active && h.st === ST_WALK_SURFACE && !h._eventTask &&
        nav.isSegmentWalkable(h.x, h.z, x, z, false)) reachable = true;
  });
  return reachable;
}

function pickCandidateCar(ctx, rng, requireWetCurve = false) {
  const vehs = ctx?.VEH;
  if (!vehs || !vehs.length) return null;
  const start = Math.floor(rng() * vehs.length);
  const maxScan = Math.min(vehs.length, 240), pos = [0, 0, 1, 0];
  for (let i = 0; i < maxScan; i++) {
    const v = vehs[(start + i) % vehs.length];
    if (!v || v.portal || v._wreck || v._worldEvent || v._rollover || v.lcState?.active || v._vehIdx < 0) continue;
    if (v.type !== 'car' && v.type !== 'taxi' && v.type !== 'boxvan') continue;
    if (!v.e || v.e.isToll || v.e._internalJuncId >= 0 || (v.e.pl?.L || 0) < 28) continue;
    if (requireWetCurve) {
      const curveV = v._nxCurveV;
      if (!(curveV > 0 && curveV <= 10.5 && v.v > curveV)) continue;
    }
    if (v.e.bus || v.s < PUSH_REAR || v.s > v.e.pl.L - 4 || v.s < v._turnArc?.landingS) continue;
    if (sampleVehPos(v, pos) && (requireWetCurve || reachablePush(ctx, pos))) return v;
  }
  return null;
}

function registerLayer1Obstacle(ctx, id, x, z, radiusM = 2.6) {
  const reg = ctx?.worldSimRegistry;
  if (!reg || typeof reg.emitSolidObstacle !== 'function') return;
  reg.emitSolidObstacle({
    id,
    owner: 'world_event',
    kind: 'incident',
    x0: x - radiusM,
    x1: x + radiusM,
    z0: z - radiusM,
    z1: z + radiusM,
    y0: 0,
    y1: 2.2,
  });
}

function clearLayer1Obstacle(ctx, id) {
  const reg = ctx?.worldSimRegistry;
  if (reg && typeof reg.removeSolidObstacle === 'function') {
    reg.removeSolidObstacle(id);
  }
}

export function registerTrafficIncidentHandlers(director) {
  const _pos = [0, 0, 1, 0];

  /* 1) Mogok + Citizen Push to Shoulder */
  director.registerEventHandler({
    id: 'mogok_push',
    defaultCooldownS: 65,
    canTrigger: ({ ctx, active }) => {
      if (active.some((e) => e.type === 'mogok_push')) return false;
      return Boolean(ctx?.VEH?.length >= 8);
    },
    start: (ev, { ctx, rng, params }) => {
      const veh = params.veh || pickCandidateCar(ctx, rng);
      if (!veh || veh._worldEvent || veh._wreck || veh.lcState?.active) return false;
      if (!sampleVehPos(veh, _pos)) return false;
      ev.radiusM = 28;
      ev.durationS = null;
      veh._worldEvent = {
        eventId: ev.id,
        kind: 'mogok_push',
        hazardOn: true,
        pushProgress: 0,
        helpers: 0,
      };
      veh._turnSig = 2.0; // Hazard blinkers on
      veh._turnT = 999;
      veh.v = 0;
      veh.brake = 1;
      ev.data = {
        vehUid: veh.uid,
        vehRef: veh,
        pushSlots: Array.from({ length: MOGOK_MAX_HELPERS }, (_, i) => ({ side: i ? 0.4 : -0.4, id: null, helper: null, x: 0, z: 0 })),
        pushProgress: 0,
        laneSlide: veh.laneSlide || 0,
        laneCleared: false,
        obsId: `evt_mogok_${ev.id}`,
      };
      pushPositions(ev, _pos);
      registerLayer1Obstacle(ctx, ev.data.obsId, ev.x, ev.z, 2.5);
      return true;
    },
    step: (ev, dt, { simTimeS, transition }) => {
      const d = ev.data;
      const v = d.vehRef;
      if (!ownsVehicle(ev) || v._vehIdx < 0 || v._wreck) return EVENT_CLEARED;
      if (!sampleVehPos(v, _pos)) return EVENT_CLEARED;
      const helpersN = pushPositions(ev, _pos);
      v._worldEvent.helpers = helpersN;

      if (ev.state === EVENT_ACTIVE && helpersN > 0) {
        const pushRate = MOGOK_PUSH_SPEED_MPS * (0.75 + 0.25 * helpersN);
        const pushStep = pushRate * dt;
        d.pushProgress += pushStep;
        // Slide strictly left toward Indonesian LHT shoulder (+laneSlide)
        v.laneSlide = Math.min(MOGOK_SHOULDER_SLIDE_M, (v.laneSlide || 0) + pushStep * 0.48);
        if (v.e?.pl?.L) {
          v.s = Math.min(Math.max(0.5, v.e.pl.L - 3.0), v.s + pushStep * 0.35);
        }
        v.v = Math.min(MOGOK_PUSH_SPEED_MPS, pushRate);
        v._turnSig = 2.0;
        v._turnT = 5.0;
        d.laneSlide = v.laneSlide;
        v._worldEvent.pushProgress = +(v.laneSlide / MOGOK_SHOULDER_SLIDE_M).toFixed(2);
        sampleVehPos(v, _pos);
        pushPositions(ev, _pos);
        if (v.laneSlide >= MOGOK_SHOULDER_SLIDE_M) {
          d.laneCleared = true;
          v.v = 0;
          transition(EVENT_RESOLVING);
        }
      } else {
        v.v = 0;
        v.brake = 1;
      }

      if (ev.state === EVENT_RESOLVING && simTimeS - ev.stateAtS >= 6) return EVENT_CLEARED;
      return null;
    },
    getAffordances: (ev) => {
      if (ev.state !== EVENT_ACTIVE) return [];
      const d = ev.data;
      const slots = d.pushSlots;
      if (slots.every(s => s.id != null)) return [];
      return [{
        id: `aff_push_${ev.id}`,
        eventId: ev.id,
        kind: AFF_HELP_PUSH_CAR,
        x: ev.x - d.tx * PUSH_REAR,
        z: ev.z - d.tz * PUSH_REAR,
        radiusM: 28,
        onClaim: (pedId, helper) => {
          if (ev.state !== EVENT_ACTIVE || pedId == null || helper?.id !== pedId || slots.some(s => s.id === pedId)) return false;
          const slot = slots.find(s => s.id == null);
          if (!slot) return false;
          slot.id = pedId;
          slot.helper = helper;
          return true;
        },
        onRelease: (pedId) => {
          for (const slot of slots) if (slot.id === pedId) slot.helper = slot.id = null;
        },
      }];
    },
    resolve: (ev, { ctx }) => {
      const d = ev.data;
      if (d.obsId) clearLayer1Obstacle(ctx, d.obsId);
      if (ownsVehicle(ev)) {
        d.vehRef._worldEvent = null;
        d.vehRef._turnT = 0;
        d.vehRef._turnSig = 0;
        d.vehRef.brake = 0;
      }
      d.pushSlots.length = 0;
    },
  });

  /* 2) Causal Wet-Curve Overspeed Rollover */
  director.registerEventHandler({
    id: 'speed_rollover',
    defaultCooldownS: 95,
    canTrigger: ({ ctx, wCtx, active }) => {
      if (active.some((e) => e.type === 'speed_rollover')) return false;
      const rain = wCtx?.rainIntensity ?? (ctx?.ENV?.anyRain ?? 0);
      return rain >= 0.35 && Boolean(ctx?.VEH?.length >= 8);
    },
    start: (ev, { ctx, rng, params }) => {
      const veh = params.veh || pickCandidateCar(ctx, rng, true);
      if (!veh || veh._worldEvent || veh._wreck || veh.lcState?.active || !sampleVehPos(veh, _pos)) return false;
      ev.x = _pos[0];
      ev.z = _pos[1];
      ev.radiusM = 32;
      ev.durationS = params.durationS ?? (35 + rng() * 20);
      const rollSign = rng() < 0.5 ? 1 : -1;
      veh._rollover = {
        eventId: ev.id,
        targetRoll: rollSign * 1.48, // ~85 deg side/roof rest
        roll: 0,
        pitch: 0.08,
        slideVel: Math.min(4.2, Math.max(1.8, (veh.v || 6) * 0.45)),
        elapsed: 0,
      };
      veh._worldEvent = { eventId: ev.id, kind: 'speed_rollover', hazardOn: true };
      veh._turnSig = 2.0;
      veh._turnT = 999;

      // Request real responder origin from nearest registered Jakarta service station (Polsek / Puskesmas / RSUD / Damkar)
      // before falling back to highway border portal, plus ATCS emergency green-wave preemption at nearest junction.
      const stationHit = findNearestServiceStation(ctx, ev.x, ev.z, ['polisi', 'kesehatan', 'damkar'], 3500);
      let responderHint = null;
      if (!stationHit && ctx?.borderConservation?.findNearestOutboundBorder) {
        responderHint = ctx.borderConservation.findNearestOutboundBorder(ev.x, ev.z, 'truck');
      }
      let preemptedJId = -1;
      const jc = ctx?.junctionController;
      if (jc && Array.isArray(jc.signalized) && typeof jc.requestEmergencyPreemption === 'function') {
        let bestJ = null, bestD2 = 160 * 160;
        for (let ji = 0; ji < jc.signalized.length; ji++) {
          const j = jc.signalized[ji];
          const dx = j.x - ev.x, dz = j.z - ev.z;
          const d2 = dx * dx + dz * dz;
          if (d2 < bestD2) { bestD2 = d2; bestJ = j; }
        }
        if (bestJ && bestJ.arms?.length) {
          if (jc.requestEmergencyPreemption(bestJ.id, 0, 900000 + ev.id, 12.0)) {
            preemptedJId = bestJ.id;
          }
        }
      }

      ev.data = {
        vehUid: veh.uid,
        vehRef: veh,
        rollAngleRad: 0,
        responderDispatched: Boolean(stationHit || responderHint || preemptedJId >= 0),
        responderPhase: 'en_route',
        preemptedJunctionId: preemptedJId,
        responderOrigin: stationHit
          ? stationHit.station.name
          : (responderHint ? `${responderHint.side}_border` : 'nearest_portal'),
        responderStationId: stationHit ? stationHit.station.id : null,
        responderStationKind: stationHit ? stationHit.station.kind : null,
        responderDistM: stationHit ? Math.round(stationHit.distM) : null,
        responderOriginXZ: stationHit ? [stationHit.station.outX, stationHit.station.outZ] : null,
        obsId: `evt_roll_${ev.id}`,
      };
      registerLayer1Obstacle(ctx, ev.data.obsId, ev.x, ev.z, 3.2);
      return true;
    },
    step: (ev, dt, { ageS, transition }) => {
      const d = ev.data;
      const v = d.vehRef;
      if (!ownsVehicle(ev) || v._vehIdx < 0 || !v._rollover) return EVENT_CLEARED;
      const ro = v._rollover;
      ro.elapsed += dt;
      if (ev.state === EVENT_ACTIVE && ageS >= Math.max(1.2, ev.durationS * 0.72)) {
        d.responderPhase = 'clearing';
        transition(EVENT_RESOLVING);
      }
      if (ev.state === EVENT_RESOLVING) {
        // Smooth responder winching & shoulder clearing (ZERO instant magic snap-unflip!)
        const kRec = 1 - Math.exp(-2.8 * dt);
        ro.roll += (0 - ro.roll) * kRec;
        ro.pitch += (0 - ro.pitch) * kRec;
        v.laneSlide = Math.min(MOGOK_SHOULDER_SLIDE_M, (v.laneSlide || 0) + 0.35 * dt);
        v.v = 0;
        v.brake = 1;
        v.rol = ro.roll;
        v.pit = ro.pitch;
        d.rollAngleRad = +ro.roll.toFixed(3);
      } else {
        // Damped physical roll settle + friction slide deceleration
        const k = 1 - Math.exp(-3.4 * dt);
        ro.roll += (ro.targetRoll - ro.roll) * k;
        ro.pitch += (0.04 * Math.sin(ro.elapsed * 3.0) * Math.exp(-ro.elapsed * 0.8) - ro.pitch) * k;
        if (ro.slideVel > 0.05 && v.e?.pl?.L) {
          const ds = ro.slideVel * dt;
          v.s = Math.min(Math.max(0.5, v.e.pl.L - 2.5), v.s + ds);
          ro.slideVel *= Math.exp(-2.2 * dt);
        } else {
          ro.slideVel = 0;
        }
        v.v = ro.slideVel;
        v.brake = 1;
        v.rol = ro.roll;
        v.pit = ro.pitch;
        d.rollAngleRad = +ro.roll.toFixed(3);
      }
      if (ageS >= ev.durationS) return EVENT_CLEARED;
      return null;
    },
    getAffordances: () => [],
    resolve: (ev, { ctx }) => {
      const d = ev.data;
      if (d.obsId) clearLayer1Obstacle(ctx, d.obsId);
      if (d.preemptedJunctionId >= 0) {
        ctx?.junctionController?.clearEmergencyPreemption?.(d.preemptedJunctionId, 900000 + ev.id);
      }
      if (ownsVehicle(ev)) {
        d.vehRef._rollover = null;
        d.vehRef._worldEvent = null;
        d.vehRef.rol = 0;
        d.vehRef.pit = 0;
        d.vehRef._turnT = 0;
        d.vehRef._turnSig = 0;
        d.vehRef.brake = 0;
      }
    },
  });

  /* 3) Rain Underpass / Canopy Shelter Affordances */
  director.registerEventHandler({
    id: 'rain_underpass_shelter',
    defaultCooldownS: 45,
    canTrigger: ({ ctx, wCtx, active }) => {
      if (active.some((e) => e.type === 'rain_underpass_shelter')) return false;
      const rain = wCtx?.rainIntensity ?? (ctx?.ENV?.anyRain ?? 0);
      return rain >= 0.45;
    },
    start: (ev, { rng }) => {
      // Verified Gambir/Thamrin covered shelters & viaduct underpasses
      const shelters = [
        { x: 345, z: -760, name: 'Kanopi Stasiun Gambir' },
        { x: 255, z: -1200, name: 'Kolong Viaduk Juanda' },
        { x: -492, z: -340, name: 'Halte Thamrin / Patung Kuda' },
      ];
      const best = shelters[Math.floor(rng() * shelters.length)];
      ev.x = best.x;
      ev.z = best.z;
      ev.radiusM = 60;
      ev.durationS = 75;
      ev.data = { shelterName: best.name };
      return true;
    },
    step: (ev, _dt, { ctx, wCtx, ageS }) => {
      const rain = wCtx?.rainIntensity ?? (ctx?.ENV?.anyRain ?? 0);
      if (rain < 0.25 || ageS >= ev.durationS) return EVENT_CLEARED;
      return null;
    },
    getAffordances: (ev) => [{
      id: `aff_shelter_${ev.id}`,
      eventId: ev.id,
      kind: AFF_RAIN_SHELTER,
      x: ev.x,
      z: ev.z,
      radiusM: 60,
    }],
    resolve: () => {},
  });
}
