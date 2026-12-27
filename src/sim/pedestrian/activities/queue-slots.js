/**
 * Real Spatial Queue Slot Manager (`src/sim/pedestrian/activities/queue-slots.js`).
 *
 * Replaces disorganized curb/gate bunching with genuine 1D/2D ordered queues at:
 *   - Halte TransJakarta doors & turnstiles
 *   - Stasiun Gambir / Juanda boarding portals
 *   - Signalized APILL red-light crosswalk curbs
 *
 * Every queue slot is verified walkable against `navWorld` (zero road/solid/busway bleed)
 * and automatically collapses forward when slot 0 boards or enters the crosswalk.
 *
 * Pure ES Module — Zero Three.js, deterministic, zero hot-loop heap allocations.
 */
import { SURF_SOLID, MIN_HUMAN_SEP_M } from '../contracts/states.js';
import { WAIT_CROSSWALK_SIGNAL, WAIT_TRANSIT_ARRIVAL } from '../../citizen-ledger.js';

const MAX_SLOTS_PER_QUEUE = 8;
const SLOT_SPACING_M = 0.86;
const _qSmp = { walkable: false, surf: 0, y: 0.24, isBusway: false, isRoad: false };

export function createSpatialQueueManager(navWorld) {
  const _queues = new Map(); // key -> { ax, az, dirX, dirZ, slots: number[] (pedIds) }

  function _getQueue(key, ax, az, faceDirX, faceDirZ) {
    let q = _queues.get(key);
    if (!q) {
      const len = Math.hypot(faceDirX, faceDirZ) || 1;
      q = {
        key,
        ax,
        az,
        fx: faceDirX / len,
        fz: faceDirZ / len,
        members: [], // ordered pedIds: index 0 = front of queue
      };
      _queues.set(key, q);
    }
    return q;
  }

  /**
   * Claim or look up a citizen's ordered spatial slot in queue `key`.
   * Returns `{ index, x, z, y, yaw, total }` or `null` if no walkable slot fits.
   */
  function claimQueueSlot(key, pedId, ax, az, faceDirX, faceDirZ, out = null, level = 0.24) {
    const q = _getQueue(key, ax, az, faceDirX, faceDirZ);
    let idx = q.members.indexOf(pedId);
    if (idx < 0) {
      if (q.members.length >= MAX_SLOTS_PER_QUEUE) return null;
      idx = q.members.length;
      q.members.push(pedId);
    }
    // Place slots behind the anchor along (-fx, -fz) with subtle 2-column stagger on wider platforms
    const row = idx;
    const lat = (idx & 1) === 0 ? -0.18 : 0.18;
    const lx = q.fz, lz = -q.fx;
    const candX = q.ax - q.fx * (row * SLOT_SPACING_M) + lx * lat;
    const candZ = q.az - q.fz * (row * SLOT_SPACING_M) + lz * lat;

    let sx = candX, sz = candZ, sy = level;
    if (navWorld) {
      navWorld.sample(candX, candZ, level, _qSmp);
      if (_qSmp.walkable && !_qSmp.isBusway && !_qSmp.isRoad && _qSmp.surf !== SURF_SOLID) {
        sy = _qSmp.y;
      } else {
        navWorld.sample(q.ax, q.az, level, _qSmp);
        if (!_qSmp.walkable || _qSmp.isBusway || _qSmp.isRoad || _qSmp.surf === SURF_SOLID) return null;
        sx = q.ax; sz = q.az; sy = _qSmp.y;
      }
    }
    const res = out || { index: 0, x: 0, z: 0, y: 0.24, yaw: 0, total: 0 };
    res.index = idx;
    res.x = sx;
    res.z = sz;
    res.y = sy;
    res.yaw = Math.atan2(-q.fz, q.fx);
    res.total = q.members.length;
    return res;
  }

  function releaseFromQueue(key, pedId) {
    const q = _queues.get(key);
    if (!q) return false;
    const idx = q.members.indexOf(pedId);
    if (idx < 0) return false;
    q.members.splice(idx, 1);
    if (q.members.length === 0) _queues.delete(key);
    return true;
  }

  function releasePedFromAllQueues(pedId) {
    for (const [k, q] of _queues.entries()) {
      const idx = q.members.indexOf(pedId);
      if (idx >= 0) {
        q.members.splice(idx, 1);
        if (q.members.length === 0) _queues.delete(k);
      }
    }
  }

  function getQueueCount(key) {
    return _queues.get(key)?.members.length || 0;
  }

  function getStats() {
    let queuedPeds = 0;
    for (const q of _queues.values()) queuedPeds += q.members.length;
    return { activeQueues: _queues.size, queuedPeds };
  }

  function releasePed(h) {
    if (!h) return;
    if (h._queueKey) {
      releaseFromQueue(h._queueKey, h.id);
      h._queueKey = null;
    } else {
      releasePedFromAllQueues(h.id);
    }
    h.queueSlotIdx = -1;
    h.queueTotal = 0;
  }

  const _stepSlot = { index: 0, x: 0, z: 0, y: 0.24, yaw: 0, total: 0 };

  function stepQueuedPed(h, dt, spatialHash = null) {
    if (!h) return false;
    let key = h._queueKey;
    let ax = h.x, az = h.z, fx = Math.cos(h.yaw || 0), fz = -Math.sin(h.yaw || 0);
    if (h.waitReasonCode === WAIT_TRANSIT_ARRIVAL && h.goalObj) {
      const g = h.goalObj;
      key = key || `tr_${g.id || g.name || `${Math.round(g.x)}_${Math.round(g.z)}`}`;
      ax = g.entryX ?? g.x;
      az = g.entryZ ?? g.z;
      const dx = (g.platX ?? g.x) - ax, dz = (g.platZ ?? g.z) - az;
      if (Math.hypot(dx, dz) > 0.25) { fx = dx; fz = dz; }
    } else if (h.waitReasonCode === WAIT_CROSSWALK_SIGNAL) {
      key = key || `xw_${Math.round(h.x / 6)}_${Math.round(h.z / 6)}`;
      const dx = (h.waitTargetX ?? h.x) - h.x, dz = (h.waitTargetZ ?? h.z) - h.z;
      if (Math.hypot(dx, dz) > 0.25) { fx = dx; fz = dz; }
    } else {
      return false;
    }

    const slot = claimQueueSlot(key, h.id, ax, az, fx, fz, _stepSlot, h.y);
    if (!slot) return false;
    h._queueKey = key;
    h.queueSlotIdx = slot.index;
    h.queueTotal = slot.total;

    const dx = slot.x - h.x, dz = slot.z - h.z;
    const dist = Math.hypot(dx, dz);
    if (dist > 0.14 && dist < 5.5 && dt > 0) {
      const step = Math.min(dist, 0.95 * dt);
      const nx = h.x + (dx / dist) * step;
      const nz = h.z + (dz / dist) * step;
      if (navWorld) navWorld.sample(nx, nz, h.y, _qSmp);
      const floor = navWorld ? _qSmp.y : slot.y;
      const clear = !navWorld || (_qSmp.walkable && !_qSmp.isRoad && !_qSmp.isBusway && _qSmp.surf !== SURF_SOLID);
      if (clear && Math.abs(floor - h.y) <= 0.35 && !spatialHash?.hasBodyCollision(h, nx, nz, floor, MIN_HUMAN_SEP_M)) {
        h.x = nx; h.z = nz; h.y = floor;
        h._lastStepDist = step;
        h.speed = step / Math.max(dt, 1e-3);
      }
    }
    h.yaw = slot.yaw;
    return true;
  }

  return {
    claimQueueSlot,
    releaseFromQueue,
    releasePedFromAllQueues,
    releasePed,
    stepQueuedPed,
    getQueueCount,
    getStats,
  };
}
