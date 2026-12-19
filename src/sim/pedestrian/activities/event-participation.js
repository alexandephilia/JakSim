/**
 * Pedestrian World Event Participation Hook (`src/sim/pedestrian/activities/event-participation.js`).
 * Bridges walking citizens cleanly into `mogok_push` and pluggable SimCity citizen social events.
 */
import { ST_WALK_SURFACE, SURF_SOLID, MIN_HUMAN_SEP_M } from '../contracts/states.js';
import { AFF_HELP_PUSH_CAR } from '../../events/traffic-incidents.js';
import { AFF_CITIZEN_EVENT_ROLE } from '../../events/citizen-random-events.js';

const _candAff = [];
const _curbSnap = { found: false, x: 0, z: 0, y: 0.24, surf: 0, clearanceM: 0 };
const _curbSmp  = { walkable: false, surf: 0, y: 0.24, isRoad: false, isBusway: false };

export function createEventParticipationHook({ ctx, navWorld, spatialHash } = {}) {
  const _activeByPed = new Map();
  const _pedRefById = new Map();
  let _subscribedDir = null;

  function _startCurbReturn(h) {
    if (!h) return;
    h._eventAction = null;
    if (navWorld) {
      navWorld.sample(h.x, h.z, h.y, _curbSmp);
      if (_curbSmp.walkable && !_curbSmp.isRoad && !_curbSmp.isBusway) {
        h._eventTask = null; h.needsReplan = true; return;
      }
      if (navWorld.findNearestWalkable(h.x, h.z, 20, 0.45, _curbSnap).found) {
        h._eventTask = 'return_to_curb';
        h._curbReturnX = _curbSnap.x; h._curbReturnZ = _curbSnap.z; h._curbReturnY = _curbSnap.y;
        h.currentActivity = 'Kembali ke trotoar setelah event';
        return;
      }
    }
    h._eventTask = null; h.needsReplan = true;
  }

  function releasePed(h) {
    if (!h) return;
    const rec = _activeByPed.get(h.id);
    if (rec) {
      if (typeof rec.onRelease === 'function') rec.onRelease(h.id);
      _activeByPed.delete(h.id); _pedRefById.delete(h.id);
    }
    _startCurbReturn(h);
  }

  function _ensureSubscribed(dir) {
    if (_subscribedDir === dir || !dir || typeof dir.onEventCleared !== 'function') return;
    _subscribedDir = dir;
    dir.onEventCleared((ev) => {
      for (const [pedId, aff] of _activeByPed.entries()) {
        if (aff.eventId !== ev.id) continue;
        const ped = _pedRefById.get(pedId);
        _activeByPed.delete(pedId); _pedRefById.delete(pedId);
        if (ped) _startCurbReturn(ped);
      }
    });
  }

  function _stepToward(h, tx, tz, ty, maxSpd, minSpd, dt, checkWalk) {
    const dx = tx - h.x, dz = tz - h.z, dist = Math.hypot(dx, dz);
    if (dist <= 0.42) return 0;
    const inv = 1 / dist, spd = Math.min(maxSpd, Math.max(minSpd, dist * 1.4));
    const step = Math.min(dist, spd * Math.max(dt, 1e-3));
    const nx = h.x + dx * inv * step, nz = h.z + dz * inv * step;
    if (checkWalk && navWorld) {
      navWorld.sample(nx, nz, h.y, _curbSmp);
      if (!_curbSmp.walkable || _curbSmp.isRoad || _curbSmp.isBusway || _curbSmp.surf === SURF_SOLID) return -1;
      if (spatialHash?.hasBodyCollision(h, nx, nz, _curbSmp.y, MIN_HUMAN_SEP_M * 0.96)) { h.vx = h.vz = h.speed = 0; return 1; }
      h.y += (_curbSmp.y - h.y) * Math.min(1, dt * 10);
    } else if (Number.isFinite(ty)) h.y += (ty - h.y) * Math.min(1, dt * 10);
    h.x = nx; h.z = nz; h.vx = dx * inv * spd; h.vz = dz * inv * spd; h.speed = spd;
    h.yaw = Math.atan2(-h.vz, h.vx);
    return 1;
  }

  function evaluatePedEventStep(h, dt, inDisaster = false) {
    if (!h || h.st !== ST_WALK_SURFACE) return false;
    if (inDisaster && (_activeByPed.has(h.id) || h._eventAction)) { releasePed(h); return false; }

    if (h._eventTask === 'return_to_curb') {
      const tx = h._curbReturnX ?? h.x, tz = h._curbReturnZ ?? h.z;
      if (_stepToward(h, tx, tz, h._curbReturnY, 2.15, 1.15, dt, false) === 0) {
        h.x = tx; h.z = tz;
        if (Number.isFinite(h._curbReturnY)) h.y = h._curbReturnY;
        h.vx = 0; h.vz = 0; h.speed = 0; h._eventTask = null; h.needsReplan = true;
        return false;
      }
      return true;
    }

    const dir = ctx?.worldEvents;
    if (!dir || inDisaster) return false;
    _ensureSubscribed(dir);

    const cur = _activeByPed.get(h.id);
    if (cur) {
      const ev = dir.activeEvents.find((e) => e.id === cur.eventId);
      if (!ev || ev.state !== 'ACTIVE') { releasePed(h); return h._eventTask === 'return_to_curb'; }
      if (cur.kind === AFF_CITIZEN_EVENT_ROLE) {
        const mv = _stepToward(h, cur.x, cur.z, cur.y, 1.65, 0.85, dt, true);
        if (mv < 0) { releasePed(h); return false; }
        if (mv === 0) {
          h.x = cur.x; h.z = cur.z; if (Number.isFinite(cur.y)) h.y = cur.y;
          h.vx = 0; h.vz = 0; h.speed = 0; h.yaw = cur.faceYaw ?? h.yaw;
          h._eventAction = cur.action || 'chat';
        } else { h._eventAction = null; }
        h.currentActivity = cur.activity || 'Mengikuti event warga';
        return true;
      }
      const d = ev.data || {};
      const tx = ev.x - (d.tx || 1) * 2.4, tz = ev.z - (d.tz || 0) * 2.4;
      if (_stepToward(h, tx, tz, NaN, 2.1, 0.8, dt, false) === 0) {
        h.x = tx; h.z = tz; h.vx = 0; h.vz = 0; h.speed = 0.85;
        h.yaw = Math.atan2(-(d.tz || 0), d.tx || 1);
      }
      h.currentActivity = 'Membantu dorong mobil mogok';
      return true;
    }

    if (_activeByPed.size >= 16) return false;
    dir.getActiveEventAffordances(h.x, h.z, 34, _candAff);
    for (let i = 0; i < _candAff.length; i++) {
      const aff = _candAff[i];
      if ((aff.kind !== AFF_HELP_PUSH_CAR && aff.kind !== AFF_CITIZEN_EVENT_ROLE) || typeof aff.onClaim !== 'function') continue;
      if (aff.onClaim(h.id)) {
        _activeByPed.set(h.id, aff); _pedRefById.set(h.id, h);
        h._eventTask = aff.kind; h.currentActivity = aff.activity || 'Menuju mobil mogok';
        return true;
      }
    }
    return false;
  }

  return { evaluatePedEventStep, releasePed, getActiveCount: () => _activeByPed.size };
}
