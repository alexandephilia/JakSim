/**
 * Reusable World Event Director (`src/sim/events/world-event-director.js`).
 *
 * Single decoupled lifecycle state machine for ALL JakSim emergent city events:
 *   STAGING -> ACTIVE -> RESOLVING -> CLEARED
 *
 * Any subsystem (road incidents, sports courts, GBK mega-events, rain shelters, future festivals)
 * registers a handler with `{ id, defaultCooldownS, canTrigger, start, step, resolve, getAffordances }`.
 * Steps strictly on Simulation Time (`sDt`), completely independent of Time-of-Day Pause!
 *
 * Pure ES module (zero Three.js dependency, deterministic).
 */

export const EVENT_STAGING = 'STAGING';
export const EVENT_ACTIVE = 'ACTIVE';
export const EVENT_RESOLVING = 'RESOLVING';
export const EVENT_CLEARED = 'CLEARED';

function createSeededRng(seed = 0x517cc1b7) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createWorldEventDirector({
  ctx = null,
  seed = 0x2026cafe,
  autoRollIntervalS = 24,
  maxActiveEvents = 6,
} = {}) {
  const rng = createSeededRng(seed);
  const handlers = new Map();
  const active = [];
  const cooldowns = new Map();
  const history = [];
  const clearedListeners = new Set();
  let _nextId = 1;
  let _simTimeS = 0;
  let _rollAcc = 0;
  let _totalStarted = 0;
  let _totalCleared = 0;

  function onEventCleared(fn) {
    if (typeof fn !== 'function') return () => {};
    clearedListeners.add(fn);
    return () => clearedListeners.delete(fn);
  }

  function _notifyCleared(ev) {
    for (const fn of clearedListeners) fn(ev);
  }

  function registerEventHandler(handler) {
    if (!handler || !handler.id) {
      throw new Error('World event handler requires a non-empty id');
    }
    handlers.set(handler.id, handler);
    return handler.id;
  }

  function triggerEvent(handlerId, params = {}) {
    const h = handlers.get(handlerId);
    if (!h) return null;
    if (active.length >= maxActiveEvents && !params.force) return null;

    const ev = {
      id: _nextId++,
      type: handlerId,
      state: EVENT_STAGING,
      startedAtS: _simTimeS,
      stateAtS: _simTimeS,
      durationS: params.durationS ?? 45,
      x: params.x ?? 0,
      z: params.z ?? 0,
      radiusM: params.radiusM ?? 35,
      data: {},
      affordances: [],
      log: ['STAGING'],
    };

    const ok = typeof h.start === 'function' ? h.start(ev, { ctx, rng, simTimeS: _simTimeS, params }) : true;
    if (ok === false) return null;

    if (ev.state === EVENT_STAGING) {
      ev.state = EVENT_ACTIVE;
      ev.stateAtS = _simTimeS;
      ev.log.push(EVENT_ACTIVE);
    }
    if (typeof h.getAffordances === 'function') {
      ev.affordances = h.getAffordances(ev, { ctx, simTimeS: _simTimeS }) || [];
    }
    active.push(ev);
    _totalStarted++;
    if (h.defaultCooldownS > 0 && !params.ignoreCooldown) {
      cooldowns.set(handlerId, _simTimeS + h.defaultCooldownS);
    }
    return ev;
  }

  function transitionState(ev, nextState) {
    if (!ev || ev.state === nextState) return;
    ev.state = nextState;
    ev.stateAtS = _simTimeS;
    ev.log.push(nextState);
  }

  function step(sDt, worldContext = null) {
    const dt = Number.isFinite(sDt) && sDt > 0 ? Math.min(0.25, sDt) : 0;
    _simTimeS += dt;
    if (dt <= 0) return;

    const wc = worldContext || ctx?.worldContext || null;

    // 1. Advance active events
    for (let i = active.length - 1; i >= 0; i--) {
      const ev = active[i];
      const h = handlers.get(ev.type);
      const ageS = _simTimeS - ev.startedAtS;
      if (!h) {
        transitionState(ev, EVENT_CLEARED);
      } else {
        const res = typeof h.step === 'function'
          ? h.step(ev, dt, { ctx, rng, simTimeS: _simTimeS, ageS, wCtx: wc, transition: (s) => transitionState(ev, s) })
          : null;
        if (res === EVENT_RESOLVING && ev.state === EVENT_ACTIVE) {
          transitionState(ev, EVENT_RESOLVING);
        } else if (res === EVENT_CLEARED) {
          transitionState(ev, EVENT_CLEARED);
        }
        ev.affordances = typeof h.getAffordances === 'function'
          ? (h.getAffordances(ev, { ctx, simTimeS: _simTimeS }) || [])
          : (ev.affordances || []);
      }

      if (ev.state === EVENT_CLEARED) {
        if (h && typeof h.resolve === 'function') {
          h.resolve(ev, { ctx, simTimeS: _simTimeS });
        }
        _notifyCleared(ev);
        _totalCleared++;
        history.push({ id: ev.id, type: ev.type, startedAtS: +ev.startedAtS.toFixed(1), clearedAtS: +_simTimeS.toFixed(1) });
        if (history.length > 24) history.shift();
        active.splice(i, 1);
      }
    }

    // 2. Periodic autonomous roll across eligible registered handlers
    _rollAcc += dt;
    if (_rollAcc >= autoRollIntervalS) {
      _rollAcc = 0;
      if (active.length < maxActiveEvents) {
        const eligible = [];
        for (const [id, h] of handlers.entries()) {
          if (h.autoRoll === false) continue;
          const cd = cooldowns.get(id) ?? 0;
          if (_simTimeS < cd) continue;
          if (typeof h.canTrigger === 'function' && !h.canTrigger({ ctx, wCtx: wc, simTimeS: _simTimeS, active })) continue;
          eligible.push(id);
        }
        if (eligible.length > 0) {
          const pick = eligible[Math.floor(rng() * eligible.length)];
          triggerEvent(pick);
        }
      }
    }
  }

  function getActiveEventAffordances(x, z, maxRadiusM = 60, out = null) {
    const res = out || [];
    res.length = 0;
    for (let i = 0; i < active.length; i++) {
      const ev = active[i];
      if (ev.state === EVENT_CLEARED || !ev.affordances || !ev.affordances.length) continue;
      for (let j = 0; j < ev.affordances.length; j++) {
        const aff = ev.affordances[j];
        const d = Math.hypot((aff.x ?? ev.x) - x, (aff.z ?? ev.z) - z);
        if (d <= (aff.radiusM ?? maxRadiusM)) {
          res.push(aff);
        }
      }
    }
    return res;
  }

  function getActiveByType(handlerId) {
    const out = [];
    for (let i = 0; i < active.length; i++) {
      if (active[i].type === handlerId) out.push(active[i]);
    }
    return out;
  }

  function clearAll() {
    for (let i = active.length - 1; i >= 0; i--) {
      const ev = active[i];
      ev.state = EVENT_CLEARED;
      const h = handlers.get(ev.type);
      if (h && typeof h.resolve === 'function') h.resolve(ev, { ctx, simTimeS: _simTimeS });
      _notifyCleared(ev);
      active.splice(i, 1);
    }
  }

  function getAuditSnapshot() {
    return {
      simTimeS: +_simTimeS.toFixed(1),
      registeredHandlers: Array.from(handlers.keys()),
      activeCount: active.length,
      totalStarted: _totalStarted,
      totalCleared: _totalCleared,
      active: active.map((ev) => ({
        id: ev.id,
        type: ev.type,
        state: ev.state,
        x: Math.round(ev.x),
        z: Math.round(ev.z),
        ageS: +(_simTimeS - ev.startedAtS).toFixed(1),
        affordanceCount: ev.affordances ? ev.affordances.length : 0,
        data: { ...ev.data },
      })),
      recentHistory: history.slice(-6),
    };
  }

  const director = {
    registerEventHandler,
    onEventCleared,
    triggerEvent,
    step,
    getActiveEventAffordances,
    getActiveByType,
    clearAll,
    getAuditSnapshot,
    get activeEvents() { return active; },
  };

  if (typeof window !== 'undefined') {
    window.__worldEventsAudit = () => director.getAuditSnapshot();
    window.__triggerWorldEvent = (type, params = {}) => director.triggerEvent(type, { force: true, ignoreCooldown: true, ...params });
  }

  return director;
}
