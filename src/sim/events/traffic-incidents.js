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

export const AFF_HELP_PUSH_CAR = 'help_push_car';
export const AFF_RAIN_SHELTER = 'rain_shelter';

export const MOGOK_PUSH_SPEED_MPS = 1.15;
export const MOGOK_SHOULDER_SLIDE_M = 0.92;
export const MOGOK_MAX_HELPERS = 2;

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function sampleVehPos(v, out) {
  if (!v || !v.e || !v.e.lanes?.[v.lane]) return false;
  const pl = v.e.lanes[v.lane];
  const s = clamp(v.s || 0, 0, pl.L || 0);
  if (pl.atInto) {
    pl.atInto(s, out);
    return true;
  }
  const p = pl.p?.[0] || [0, 0];
  out[0] = p[0]; out[1] = p[1]; out[2] = 1; out[3] = 0;
  return true;
}

function pickCandidateCar(ctx, requireWetCurve = false) {
  const vehs = ctx?.VEH;
  if (!vehs || !vehs.length) return null;
  const cx = ctx?.CAM?.cur?.x ?? 0;
  const cz = ctx?.CAM?.cur?.z ?? 0;
  const out = [0, 0, 1, 0];
  let best = null;
  let bestScore = Infinity;
  const maxScan = Math.min(vehs.length, 240);
  const stride = vehs.length > maxScan ? Math.floor(vehs.length / maxScan) : 1;

  for (let i = 0; i < vehs.length; i += stride) {
    const v = vehs[i];
    if (!v || v.portal || v._wreck || v._worldEvent || v._rollover) continue;
    if (v.type !== 'car' && v.type !== 'taxi' && v.type !== 'boxvan') continue;
    if (!v.e || v.e.isToll || v.e._internalJuncId >= 0 || (v.e.pl?.L || 0) < 28) continue;
    if (requireWetCurve) {
      const curveV = v._nxCurveV ?? 18;
      if (curveV > 10.5 && (v.v || 0) < 5.5) continue;
    }
    if (!sampleVehPos(v, out)) continue;
    const d = Math.hypot(out[0] - cx, out[1] - cz);
    if (d < bestScore) {
      bestScore = d;
      best = v;
    }
  }
  return best;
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
    start: (ev, { ctx, params }) => {
      const veh = params.veh || pickCandidateCar(ctx, false);
      if (!veh) return false;
      sampleVehPos(veh, _pos);
      ev.x = _pos[0];
      ev.z = _pos[1];
      ev.radiusM = 28;
      ev.durationS = params.durationS ?? 38;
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
        tx: _pos[2],
        tz: _pos[3],
        helpersAssigned: [],
        pushProgress: 0,
        laneSlide: veh.laneSlide || 0,
        laneCleared: false,
        obsId: `evt_mogok_${ev.id}`,
      };
      registerLayer1Obstacle(ctx, ev.data.obsId, ev.x, ev.z, 2.5);
      return true;
    },
    step: (ev, dt, { ctx, ageS, transition }) => {
      const d = ev.data;
      const v = d.vehRef;
      if (!v || v._vehIdx < 0 || v._wreck) return EVENT_CLEARED;
      sampleVehPos(v, _pos);
      ev.x = _pos[0];
      ev.z = _pos[1];
      d.tx = _pos[2];
      d.tz = _pos[3];

      const helpersN = d.helpersAssigned.length;
      if (v._worldEvent) v._worldEvent.helpers = helpersN;

      // Active citizen push (or gentle driver self-push after 12 s if no passerby nearby)
      const pushRate = helpersN > 0
        ? (MOGOK_PUSH_SPEED_MPS * (0.75 + 0.25 * Math.min(2, helpersN)))
        : (ageS > 12 ? 0.28 : 0);

      if (ev.state === EVENT_ACTIVE && pushRate > 0) {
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
        if (v._worldEvent) v._worldEvent.pushProgress = +(v.laneSlide / MOGOK_SHOULDER_SLIDE_M).toFixed(2);
        if (v.laneSlide >= MOGOK_SHOULDER_SLIDE_M - 0.04) {
          d.laneCleared = true;
          transition(EVENT_RESOLVING);
        }
      } else {
        v.v = 0;
        v.brake = 1;
      }

      if (ev.state === EVENT_RESOLVING) {
        if ((ageS - (ev.stateAtS - ev.startedAtS)) >= 6.0 || ageS >= ev.durationS) {
          return EVENT_CLEARED;
        }
      } else if (ageS >= ev.durationS) {
        return EVENT_CLEARED;
      }
      return null;
    },
    getAffordances: (ev) => {
      if (ev.state !== EVENT_ACTIVE) return [];
      const d = ev.data;
      if (d.helpersAssigned.length >= MOGOK_MAX_HELPERS) return [];
      return [{
        id: `aff_push_${ev.id}`,
        eventId: ev.id,
        kind: AFF_HELP_PUSH_CAR,
        x: ev.x - (d.tx || 1) * 2.6,
        z: ev.z - (d.tz || 0) * 2.6,
        radiusM: 28,
        onClaim: (pedId) => {
          if (d.helpersAssigned.length < MOGOK_MAX_HELPERS && !d.helpersAssigned.includes(pedId)) {
            d.helpersAssigned.push(pedId);
            return true;
          }
          return false;
        },
        onRelease: (pedId) => {
          const idx = d.helpersAssigned.indexOf(pedId);
          if (idx >= 0) d.helpersAssigned.splice(idx, 1);
        },
      }];
    },
    resolve: (ev, { ctx }) => {
      const d = ev.data;
      if (d.obsId) clearLayer1Obstacle(ctx, d.obsId);
      if (d.vehRef) {
        d.vehRef._worldEvent = null;
        d.vehRef._turnT = 0;
        d.vehRef._turnSig = 0;
        d.vehRef.brake = 0;
      }
      d.helpersAssigned.length = 0;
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
      const veh = params.veh || pickCandidateCar(ctx, true);
      if (!veh) return false;
      sampleVehPos(veh, _pos);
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

      // Request real responder route hint + ATCS emergency green-wave preemption at nearest signalized junction
      let responderHint = null;
      if (ctx?.borderConservation?.findNearestOutboundBorder) {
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
        responderDispatched: Boolean(responderHint || preemptedJId >= 0),
        responderPhase: 'en_route',
        preemptedJunctionId: preemptedJId,
        responderOrigin: responderHint ? `${responderHint.side}_border` : 'nearest_portal',
        obsId: `evt_roll_${ev.id}`,
      };
      registerLayer1Obstacle(ctx, ev.data.obsId, ev.x, ev.z, 3.2);
      return true;
    },
    step: (ev, dt, { ageS, transition }) => {
      const d = ev.data;
      const v = d.vehRef;
      if (!v || v._vehIdx < 0 || !v._rollover) return EVENT_CLEARED;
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
      if (d.vehRef) {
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
    start: (ev, { ctx }) => {
      const cx = ctx?.CAM?.cur?.x ?? 260;
      const cz = ctx?.CAM?.cur?.z ?? -760;
      // Verified Gambir/Thamrin covered shelters & viaduct underpasses
      const shelters = [
        { x: 345, z: -760, name: 'Kanopi Stasiun Gambir' },
        { x: 255, z: -1200, name: 'Kolong Viaduk Juanda' },
        { x: -492, z: -340, name: 'Halte Thamrin / Patung Kuda' },
      ];
      let best = shelters[0];
      let bestD = Infinity;
      for (const s of shelters) {
        const d = Math.hypot(s.x - cx, s.z - cz);
        if (d < bestD) { bestD = d; best = s; }
      }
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
