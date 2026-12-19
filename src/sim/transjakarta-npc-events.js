/**
 * Unified TransJakarta BRT Halte Boarding, Alighting, Skydeck & Turnstile Choreography Controller.
 *
 * ZERO independent decorative NPCs, ZERO trapped terminal statues, ZERO scale shrinking,
 * ZERO timer-based halte teleports!
 * Every human on a TransJakarta halte deck (including Halte Bundaran HI ASTRA, Tosari & Pecenongan)
 * is a persistent destination-driven citizen who:
 *   1. Walks from the city sidewalk/crosswalk/JPO up the actual `deck.access` ramp geometry onto the deck
 *   2. Taps through a real JakLingko turnstile (`to_gate` -> `tap_gate`)
 *   3. Either visits the panoramic Bundaran HI / Tosari skydeck (`to_skydeck` -> `skydeck_view`)
 *      OR forms an ordered flanking queue at a Platform Screen Door (`to_door` -> `queue_door`)
 *   4. Waits for alighting commuters to exit FIRST (strict alight-before-board via TripTransactionManager),
 *      then walks into an open stopped TransJakarta bus (`board_bus` -> `riding_tj`) with bus dwell interlock
 *   5. Tracks the live bus `(x, y, z)` every tick (including offscreen!) across Jakarta until reaching
 *      the halte closest to their actual destination (`destAffId` / `goalX, goalZ`), alights (`alight_bus` ->
 *      `tap_exit_gate`), and descends the real exit ramp back onto the city walk graph!
 *   6. Responds to disasters via knockdown/emergency egress at exact live pose (zero teleports!).
 */
import { stepDampedYaw, clamp } from './unified-agent-kernel.js';
import {
  MAX_BUS_CAPACITY,
  createTripTransactionManager,
  buildMultiSegmentVerticalPath,
  sampleVerticalPathInto,
  stepVerticalPathHeadway,
  removeVerticalPathHeadway,
} from './trip-transactions.js';
import {
  GOAL_WORK_SHIFT,
  GOAL_STUDY_CLASS,
  GOAL_PRAY_MOSQUE,
  GOAL_ESCORT_SD,
  GOAL_EVACUATE,
  GOAL_SHELTER_RAIN,
} from './citizen-ledger.js';

const _pathSample = { x: 0, y: 0, z: 0, dx: 0, dz: 0, slope: 0, done: false };
const _hwTmp = { nextS: 0, speed: 0, slowed: false };
const _qPosTmp = [0, 0];
const _stepRes = { handled: true, mv: 0, actM: 0, visible: true, slope: 0 };
const _waitEstTmp = { expectedWaitSec: 85, hasApproachingBus: false, hasActiveBus: false, nearestBusDistM: Infinity, sinceLastBusSec: 0, severelyDelayed: false };
const _planOrigTmp = { deckId: -1, x: 0, z: 0, dist: Infinity };
const _planGoalTmp = { deckId: -1, x: 0, z: 0, dist: Infinity };
const _macroPlanTmp = { boardDeckId: -1, alightDeckId: -1, boardX: 0, boardZ: 0, alightX: 0, alightZ: 0, isCurbOrigin: false, walkM: 0, savedM: 0 };
const _Q_BACK_FALLBACKS = [0.55, 1.22, 0.28];
const RAMP_APPROACH_CAP = 14;
const RAMP_TIMEOUT_MAX_SNAP_M = 6.0;

function _setStepRes(mv, actM, visible, slope = 0) {
  _stepRes.mv = mv;
  _stepRes.actM = actM;
  _stepRes.visible = visible;
  _stepRes.slope = slope;
  return _stepRes;
}

function _isTjState(st) {
  return (
    st === 'tj_ramp_in' || st === 'tj_ramp_out' ||
    st === 'to_gate' || st === 'tap_gate' || st === 'tap_exit_gate' ||
    st === 'to_skydeck' || st === 'skydeck_view' ||
    st === 'to_door' || st === 'queue_door' ||
    st === 'board_bus' || st === 'riding_tj' || st === 'alight_bus'
  );
}

const _rampHwKey = (deckId, isExit) => ((deckId | 0) << 1) | (isExit ? 1 : 0);
const _rampRecHwKey = (rp, deckId, isExit) => (((rp && Number.isFinite(rp.rampId) ? rp.rampId : ((deckId | 0) + 1)) | 0) << 1) | (isExit ? 1 : 0);
const _pedHwId = (p) => (typeof p.id === 'number' && Number.isFinite(p.id) ? p.id : (typeof p.citizenId === 'number' && Number.isFinite(p.citizenId) ? p.citizenId : -1));

function _normalizeAccessSpec(ac, deckY) {
  if (!ac) return null;
  // A named access point can carry a physical route as well as its 2D
  // ground node. Keep the flat x/z contract for the city walk graph.
  if (Array.isArray(ac)) {
    if (ac.length >= 2 && typeof ac[0] === 'number' && typeof ac[1] === 'number') {
      return { x: ac[0], y: typeof ac[2] === 'number' ? ac[2] : null, z: typeof ac[2] === 'number' ? ac[2] : ac[1], waypoints: null };
    }
    if (ac.length >= 2 && Array.isArray(ac[0])) {
      /* Explicit multi-point ramp geometry [[x, y, z], ...] or [[x, z], ...] */
      const norm = [];
      for (let i = 0; i < ac.length; i++) {
        const pt = ac[i];
        if (!pt || pt.length < 2) continue;
        if (pt.length >= 3) norm.push([pt[0], pt[1], pt[2]]);
        else norm.push([pt[0], deckY, pt[1]]);
      }
      if (norm.length >= 2) {
        return { x: norm[0][0], y: norm[0][1], z: norm[0][2], waypoints: norm };
      }
    }
  } else if (typeof ac === 'object') {
    if (Number.isFinite(ac.x) && Number.isFinite(ac.z)) {
      return { x: ac.x, y: Number.isFinite(ac.y) ? ac.y : null, z: ac.z, waypoints: Array.isArray(ac.waypoints) ? ac.waypoints : null };
    }
    if (Array.isArray(ac.ground) && Array.isArray(ac.deck)) {
      return {
        x: ac.ground[0],
        y: null,
        z: ac.ground[1],
        deckPt: ac.deck,
        waypoints: null,
      };
    }
  }
  return null;
}

function _resolveAccessPoints(dk) {
  const out = [];
  if (!dk) return out;
  const deckY = dk.y ?? 1.15;
  const pushUnique = (spec) => {
    const parsed = _normalizeAccessSpec(spec, deckY);
    if (!parsed) return;
    for (let i = 0; i < out.length; i++) {
      const prev = out[i];
      if (Math.hypot(prev.x - parsed.x, prev.z - parsed.z) < 0.5 && !parsed.waypoints && !prev.waypoints) return;
      if (Math.hypot(prev.x - parsed.x, prev.z - parsed.z) < 0.1 && parsed.waypoints && prev.waypoints && parsed.waypoints.length === prev.waypoints.length) return;
    }
    out.push(parsed);
  };
  if (dk.access) {
    if (Array.isArray(dk.access) && dk.access.length >= 1 && dk.access[0] && typeof dk.access[0] === 'object' && !Array.isArray(dk.access[0])) {
      for (let i = 0; i < dk.access.length; i++) pushUnique(dk.access[i]);
    } else {
      pushUnique(dk.access);
    }
  }
  if (Array.isArray(dk.accesses)) {
    for (let i = 0; i < dk.accesses.length; i++) pushUnique(dk.accesses[i]);
  }
  if (Array.isArray(dk.ramps)) {
    for (let i = 0; i < dk.ramps.length; i++) pushUnique(dk.ramps[i]);
  }
  return out;
}

export function createTransJakartaNpcController(ctx, deps) {
  const { R, rr, WORLD_ANCHORS } = ctx;
  const { inHalteDeck, reserveNearestSeat, releaseSeat, SEATS, findNearestWalkSeg, projectOnSeg } = deps;

  const txMgr = ctx.tripTransactions || createTripTransactionManager(ctx);
  const HALTE_BENCH_KINDS = new Set(['halte', 'skydeck']);

  /* Indexed deck, door, gate, ramp & skydeck registries — dynamically refreshed on late West/South streaming! */
  const doorsByDeck = new Map();
  const gatesByDeck = new Map();
  const rampByDeck = new Map();
  const rampsByDeck = new Map(); // deckId -> rampRec[] (all ramps belonging to a halte deck)
  const skySpotsByDeck = new Map();
  const skyByDeck = new Set();
  const noGateDecks = new Set();
  const curbDecks = new Set();
  const deckCentroid = new Map();
  const deckNameByDeck = new Map();
  const deckSurfaceIdByDeck = new Map();
  const rampSurfaceIdByDeck = new Map();
  const doorQueues = new Map(); // door -> ordered array of pedIds waiting at this PSD
  const rampHeadway = new Map(); // (deckId << 1 | isExit) -> flat headway bucket
  /* Per-deck causal arrival/headway tracking for expectedWaitSec & delay-aware patience */
  const lastBusSeenByDeck = new Map();
  const lastBusArrivalByDeck = new Map();
  const lastBusIdByDeck = new Map();
  const avgHeadwayByDeck = new Map();
  const deckWaitCache = new Map();
  let _simT = 0;
  let _frameTick = 0;
  /* O(1) 64 m spatial hash for regional BRT + non-BRT curb stop doors & entry ramps (zero linear scan!) */
  const DOOR_CELL = 64;
  const doorGrid = new Map();
  const rampGrid = new Map();
  const _doorKey = (cx, cz) => ((cx + 2048) << 12) | ((cz + 2048) & 0xfff);
  const _regOf = (x, z) => (z > 2050 ? 'jaksel' : (x < -1250 ? 'jakbar' : 'jakpus'));
  const decksByRegion = { jakpus: 0, jakbar: 0, jaksel: 0 };
  const doorsByRegion = { jakpus: 0, jakbar: 0, jaksel: 0 };

  let _indexedDecks = 0;
  let _indexedDoors = 0;
  let _indexedGates = 0;
  let _indexedSky = 0;
  let _nextRampId = 1;

  function _getEvents() {
    return WORLD_ANCHORS?.halteEvents || { doors: [], gates: [], skydeck: [], attendants: [] };
  }

  function _getDecks() {
    return WORLD_ANCHORS?.halteDecks || [];
  }

  function _isDeckUsable(deckId) {
    if (!Number.isFinite(deckId) || deckId < 0) return false;
    const dk = _getDecks()[deckId];
    return !!(dk && !dk.destroyed);
  }

  function _deckName(deckId) {
    const cached = deckNameByDeck.get(deckId);
    if (cached) return cached;
    const dk = _getDecks()[deckId];
    if (dk?.name) return dk.name;
    if (typeof dk?.id === 'string' && dk.id) return dk.id;
    return curbDecks.has(deckId) ? 'Curb Bus Stop' : 'Halte TransJakarta';
  }

  function _deckSurfaceId(deckId) {
    return deckSurfaceIdByDeck.get(deckId) || (curbDecks.has(deckId) ? 'curb_stop' : 'halte_deck');
  }

  function _rampSurfaceId(deckId) {
    return rampSurfaceIdByDeck.get(deckId) || 'ramp';
  }

  function _sampleRain(x, z) {
    if (typeof ctx.rainAtSafe === 'function') return clamp(ctx.rainAtSafe(x, z) || 0, 0, 1);
    if (typeof ctx.rainAtJS === 'function') return clamp(ctx.rainAtJS(x, z) || 0, 0, 1);
    const r = ctx.worldContext?.rainIntensity ?? ctx.ENV?.rainT ?? ctx.ENV?.rain ?? ctx.ENV?.anyRain ?? 0;
    return clamp(r, 0, 1);
  }

  function _currentLedgerSimT() {
    return Number.isFinite(ctx.state?.simT) ? ctx.state.simT : _simT;
  }

  function _deckAnchor(dk, di) {
    const gates = gatesByDeck.get(di);
    const doors = doorsByDeck.get(di);
    const sky = skySpotsByDeck.get(di);
    let ax = dk.cx ?? dk.x;
    let az = dk.cz ?? dk.z;
    let ay = dk.y ?? 1.15;
    if (gates && gates.length) {
      ax = gates[0].x; az = gates[0].z; ay = gates[0].y ?? ay;
    } else if (doors && doors.length) {
      ax = doors[0].x; az = doors[0].z; ay = doors[0].y ?? ay;
    } else if (sky && sky.length) {
      ax = sky[0].x; az = sky[0].z; ay = sky[0].y ?? ay;
    } else if (dk.ring && dk.ring.length) {
      let sx = 0, sz = 0;
      for (let k = 0; k < dk.ring.length; k++) { sx += dk.ring[k][0]; sz += dk.ring[k][1]; }
      ax = sx / dk.ring.length; az = sz / dk.ring.length;
    }
    return { ax, ay, az };
  }

  /**
   * Incrementally index all halte decks, doors, turnstiles, skydecks & actual `deck.access` ramp paths.
   * Safe to call repeatedly whenever West/South/future sub-zones stream in!
   */
  function refreshHalteRegistry(force = false) {
    const events = _getEvents();
    const HALTE_DECKS = _getDecks();
    const nDecks = HALTE_DECKS.length;
    const nDoors = events.doors?.length || 0;
    const nGates = events.gates?.length || 0;
    const nSky = events.skydeck?.length || 0;

    if (!force && nDecks === _indexedDecks && nDoors === _indexedDoors && nGates === _indexedGates && nSky === _indexedSky) {
      return false;
    }

    if (force) {
      doorsByDeck.clear();
      gatesByDeck.clear();
      rampByDeck.clear();
      rampsByDeck.clear();
      _nextRampId = 1;
      skySpotsByDeck.clear();
      skyByDeck.clear();
      noGateDecks.clear();
      curbDecks.clear();
      deckCentroid.clear();
      deckNameByDeck.clear();
      deckSurfaceIdByDeck.clear();
      rampSurfaceIdByDeck.clear();
      doorGrid.clear();
      rampGrid.clear();
      deckWaitCache.clear();
      decksByRegion.jakpus = decksByRegion.jakbar = decksByRegion.jaksel = 0;
      doorsByRegion.jakpus = doorsByRegion.jakbar = doorsByRegion.jaksel = 0;
      _indexedDecks = _indexedDoors = _indexedGates = _indexedSky = 0;
    }

    for (let i = _indexedDoors; i < nDoors; i++) {
      const d = events.doors[i];
      if (!d || d.deckId < 0) continue;
      let arr = doorsByDeck.get(d.deckId);
      if (!arr) { arr = []; doorsByDeck.set(d.deckId, arr); }
      arr.push(d);
      const gk = _doorKey(Math.floor(d.x / DOOR_CELL), Math.floor(d.z / DOOR_CELL));
      let gArr = doorGrid.get(gk);
      if (!gArr) { gArr = []; doorGrid.set(gk, gArr); }
      gArr.push(d);
      doorsByRegion[_regOf(d.x, d.z)]++;
    }
    for (let i = _indexedGates; i < nGates; i++) {
      const g = events.gates[i];
      if (!g || g.deckId < 0) continue;
      let arr = gatesByDeck.get(g.deckId);
      if (!arr) { arr = []; gatesByDeck.set(g.deckId, arr); }
      arr.push(g);
    }
    for (let i = _indexedSky; i < nSky; i++) {
      const sk = events.skydeck[i];
      if (!sk || sk.deckId < 0) continue;
      skyByDeck.add(sk.deckId);
      let arr = skySpotsByDeck.get(sk.deckId);
      if (!arr) { arr = []; skySpotsByDeck.set(sk.deckId, arr); }
      arr.push(sk);
    }

    /* Rebuild missing or newly added deck ramps using ALL explicit deck access points (or nearest JPO/crosswalk!) */
    for (let di = 0; di < nDecks; di++) {
      const dk = HALTE_DECKS[di];
      if (!dk || dk.deckRole === 'rail_platform' || dk.deckRole === 'skybridge') continue;
      const existingRamps = rampsByDeck.get(di);
      const rawAccCount = (Array.isArray(dk.accesses) ? dk.accesses.length : 0)
        + (Array.isArray(dk.ramps) ? dk.ramps.length : 0)
        + (dk.access ? (Array.isArray(dk.access) && dk.access[0] && typeof dk.access[0] === 'object' && !Array.isArray(dk.access[0]) ? dk.access.length : 1) : 0);
      if (existingRamps && existingRamps.length >= Math.max(1, rawAccCount) && di < _indexedDecks) continue;
      if (dk.noGate || dk.isCurbStop) noGateDecks.add(di);
      if (dk.isCurbStop) curbDecks.add(di);
      deckNameByDeck.set(di, dk.name || (typeof dk.id === 'string' && dk.id ? dk.id : (dk.isCurbStop ? `Curb Bus Stop ${di}` : `Halte TransJakarta ${di}`)));
      deckSurfaceIdByDeck.set(di, dk.isCurbStop ? `curb:${di}` : `halte:${di}`);
      rampSurfaceIdByDeck.set(di, `ramp:${di}`);
      const { ax: baseAx, ay: baseAy, az: baseAz } = _deckAnchor(dk, di);
      if (!Number.isFinite(baseAx) || !Number.isFinite(baseAz)) continue;
      if (!deckCentroid.has(di)) decksByRegion[_regOf(baseAx, baseAz)]++;
      deckCentroid.set(di, { x: baseAx, y: baseAy, z: baseAz });

      const accList = _resolveAccessPoints(dk);
      if (Array.isArray(events.ramps)) {
        for (let ri = 0; ri < events.ramps.length; ri++) {
          const er = events.ramps[ri];
          if (er && er.deckId === di) {
            const parsed = _normalizeAccessSpec(er, dk.y ?? 1.15);
            if (parsed) accList.push(parsed);
          }
        }
      }
      const totalEntries = accList.length > 0 ? accList.length : 1;
      const deckGates = gatesByDeck.get(di);
      let deckRampList = existingRamps || null;

      for (let ai = 0; ai < totalEntries; ai++) {
        const acc = accList.length > 0 ? accList[ai] : null;
        let ax = baseAx, ay = baseAy, az = baseAz;
        if (ai > 0 && acc && acc.deckPt && acc.deckPt.length >= 2) {
          ax = acc.deckPt[0]; az = acc.deckPt[1];
        } else if (ai > 0 && acc?.waypoints && acc.waypoints.length >= 2) {
          const lastWp = acc.waypoints[acc.waypoints.length - 1];
          ax = lastWp[0]; ay = lastWp[1] ?? baseAy; az = lastWp[2];
        } else if (ai > 0 && acc && deckGates && deckGates.length > 1) {
          let bestG = deckGates[0], bestGD = Infinity;
          for (let gi = 0; gi < deckGates.length; gi++) {
            const gd = Math.hypot(deckGates[gi].x - acc.x, deckGates[gi].z - acc.z);
            if (gd < bestGD) { bestGD = gd; bestG = deckGates[gi]; }
          }
          ax = bestG.x; ay = bestG.y ?? baseAy; az = bestG.z;
        }
        const qx = acc ? acc.x : ax;
        const qz = acc ? acc.z : az;
        /* Prefer explicit JPO stair/deck or crosswalk access for median haltes instead of straight-line road cuts! */
        const swSeg = findNearestWalkSeg
          ? (acc ? findNearestWalkSeg(qx, qz, null, 85) : (findNearestWalkSeg(qx, qz, null, 45, { allowJpo: true, allowXw: true, checkRoad: false }) || findNearestWalkSeg(qx, qz, null, 85, { checkRoad: false })))
          : null;
        if (!swSeg || !projectOnSeg) continue;
        const pr = projectOnSeg(swSeg, qx, qz);
        if (deckRampList) {
          let dup = false;
          for (let ei = 0; ei < deckRampList.length; ei++) {
            const prev = deckRampList[ei];
            if (Math.hypot(prev.groundX - pr.x, prev.groundZ - pr.z) < 0.5 && Math.hypot(prev.deckX - ax, prev.deckZ - az) < 0.5) {
              dup = true;
              break;
            }
          }
          if (dup) continue;
        }
        const groundY = swSeg.y ?? 0.235;
        let rampPath;
        if (acc?.waypoints && acc.waypoints.length >= 2) {
          const pts = [[pr.x, groundY, pr.z], ...acc.waypoints];
          const last = pts[pts.length - 1];
          if (Math.hypot(last[0] - ax, last[2] - az) > 0.6) pts.push([ax, ay, az]);
          rampPath = buildMultiSegmentVerticalPath(pr.x, groundY, pr.z, ax, ay, az, { waypoints: pts });
        } else if (acc && Math.hypot(acc.x - pr.x, acc.z - pr.z) > 0.6 && Math.hypot(acc.x - ax, acc.z - az) > 0.6) {
          /* Two-stage geometry: sidewalk -> explicit deck.access threshold (e.g. Pecenongan steps) -> deck gate */
          const midY = groundY + (ay - groundY) * 0.22;
          const deckTargetX = acc.deckPt ? acc.deckPt[0] : ax;
          const deckTargetZ = acc.deckPt ? acc.deckPt[1] : az;
          rampPath = buildMultiSegmentVerticalPath(pr.x, groundY, pr.z, deckTargetX, ay, deckTargetZ, {
            waypoints: [
              [pr.x, groundY, pr.z],
              [acc.x, midY, acc.z],
              [deckTargetX, ay, deckTargetZ],
            ],
          });
        } else {
          rampPath = buildMultiSegmentVerticalPath(pr.x, groundY, pr.z, ax, ay, az);
        }
        const hTargetX = (acc?.waypoints && acc.waypoints.length >= 2) ? acc.waypoints[1][0] : (acc ? acc.x : ax);
        const hTargetZ = (acc?.waypoints && acc.waypoints.length >= 2) ? acc.waypoints[1][2] : (acc ? acc.z : az);
        let hdx = hTargetX - pr.x, hdz = hTargetZ - pr.z;
        let hLen = Math.hypot(hdx, hdz);
        if (hLen < 0.2) { hdx = ax - pr.x; hdz = az - pr.z; hLen = Math.hypot(hdx, hdz); }
        const rampRec = {
          rampId: _nextRampId++,
          deckId: di,
          deckX: ax,
          deckY: ay,
          deckZ: az,
          groundX: pr.x,
          groundY,
          groundZ: pr.z,
          accessX: acc ? acc.x : pr.x,
          accessZ: acc ? acc.z : pr.z,
          dirX: hLen > 0.05 ? hdx / hLen : 0,
          dirZ: hLen > 0.05 ? hdz / hLen : 0,
          seg: swSeg,
          segS: pr.s,
          path: rampPath,
          _appTick: -1,
          _appPrev: 0,
          _appCur: 0,
        };
        if (!rampByDeck.has(di)) rampByDeck.set(di, rampRec);
        if (!deckRampList) { deckRampList = []; rampsByDeck.set(di, deckRampList); }
        deckRampList.push(rampRec);
        const rk = _doorKey(Math.floor(pr.x / DOOR_CELL), Math.floor(pr.z / DOOR_CELL));
        let rArr = rampGrid.get(rk);
        if (!rArr) { rArr = []; rampGrid.set(rk, rArr); }
        rArr.push(rampRec);
      }
    }

    _indexedDecks = nDecks;
    _indexedDoors = nDoors;
    _indexedGates = nGates;
    _indexedSky = nSky;
    return true;
  }

  refreshHalteRegistry(true);

  /* Live event telemetry + zero-alloc ring buffer for spatial JakLingko turnstile audio */
  const stats = {
    activeDwellDoors: 0,
    boardings: 0,
    alightings: 0,
    gateTaps: 0,
    ridingNow: 0,
    rampEntries: 0,
    rampExits: 0,
    rampCapRejects: 0,
    skydeckVisits: 0,
    emergencyEgresses: 0,
    abortedBoards: 0,
    causalAbandons: 0,
    fullBusWaits: 0,
    petugas: 0, // zero static decorative petugas statues
  };
  ctx.state.TJ_EVENT_STATS = stats;
  const tapBuf = { seq: 0, ring: Array.from({ length: 16 }, () => ({ seq: 0, x: 0, y: 0, z: 0 })) };
  ctx.state.TJ_TAP_EVENTS = tapBuf;
  const recordGateTap = (x, y, z) => {
    stats.gateTaps++;
    const seq = ++tapBuf.seq;
    const slot = tapBuf.ring[seq & 15];
    slot.seq = seq; slot.x = x; slot.y = y; slot.z = z;
  };

  /* Active dwelling buses mapped by deckId & busId (pooled entries/lists for zero-GC ticks) */
  const activeDoorByDeck = new Map();
  const activeBusById = new Map();
  const pendingAlightByBus = new Map(); // busId -> count of riders intending to alight at current stop
  const _activeEntryPool = [];
  const _activeListPool = [];
  let _activeEntryUsed = 0;
  let _activeListUsed = 0;

  function _leaveDoorQueue(p) {
    if (!p.doorRef) {
      p.tjQueueRank = -1;
      return;
    }
    const q = doorQueues.get(p.doorRef);
    if (q) {
      const idx = q.indexOf(p.id);
      if (idx >= 0) q.splice(idx, 1);
    }
    p.tjQueueRank = -1;
  }

  function _computeQueuePositionInto(dr, deckId, pedId, out) {
    let q = doorQueues.get(dr);
    if (!q) { q = []; doorQueues.set(dr, q); }
    let qIdx = q.indexOf(pedId);
    if (qIdx < 0) {
      qIdx = q.length;
      q.push(pedId);
    }
    const rawOx = Number.isFinite(dr.outX) ? dr.outX : 1;
    const rawOz = Number.isFinite(dr.outZ) ? dr.outZ : 0;
    const oLen = Math.hypot(rawOx, rawOz) || 1;
    const ox = rawOx / oLen;
    const oz = rawOz / oLen;
    const tx = -oz;
    const tz = ox;
    /* Authentic TransJakarta etiquette: split waiting line left/right of PSD leaving center clear for alighting! */
    const side = (qIdx & 1) ? 1 : -1;
    const rank = qIdx >> 1;
    const latOff = side * (0.68 + (rank > 3 ? 0.12 : 0));
    const backOff = 0.78 + Math.min(rank, 6) * 0.72;
    const qx = dr.x - ox * backOff + tx * latOff;
    const qz = dr.z - oz * backOff + tz * latOff;
    /* Keep 0.22 m rear clearance from narrow-deck / shelter back walls so queued peds stay clear of side walls */
    const fitsPrimary = !inHalteDeck || (inHalteDeck(deckId, qx, qz) && inHalteDeck(deckId, qx - ox * 0.22, qz - oz * 0.22));
    if (fitsPrimary) {
      out[0] = qx;
      out[1] = qz;
      return qIdx;
    }
    /* Narrow regional deck / curb stop overflow: spread longitudinally along PSD tangent (-outZ, outX)
       at backOff = 0.55 m inside the deck instead of collapsing overflow ranks onto [dr.x, dr.z]. */
    const longStep = 0.72 * (rank + 1);
    for (let bi = 0; bi < _Q_BACK_FALLBACKS.length; bi++) {
      const bk = _Q_BACK_FALLBACKS[bi];
      const cx = dr.x - ox * bk + tx * (side * longStep);
      const cz = dr.z - oz * bk + tz * (side * longStep);
      if (inHalteDeck(deckId, cx, cz)) {
        out[0] = cx;
        out[1] = cz;
        return qIdx;
      }
    }
    /* Near a longitudinal deck end: extend past already-used ranks on the open opposite side without colliding */
    const oppStep = 0.72 * (qIdx + 1);
    for (let bi = 0; bi < _Q_BACK_FALLBACKS.length; bi++) {
      const bk = _Q_BACK_FALLBACKS[bi];
      const cx = dr.x - ox * bk - tx * (side * oppStep);
      const cz = dr.z - oz * bk - tz * (side * oppStep);
      if (inHalteDeck(deckId, cx, cz)) {
        out[0] = cx;
        out[1] = cz;
        return qIdx;
      }
    }
    /* Secondary deeper row on opposite side (0.67 m behind 0.55 m row) for tight corner bays */
    const oppRowX = dr.x - ox * 1.22 - tx * (side * longStep);
    const oppRowZ = dr.z - oz * 1.22 - tz * (side * longStep);
    if (inHalteDeck(deckId, oppRowX, oppRowZ)) {
      out[0] = oppRowX;
      out[1] = oppRowZ;
      return qIdx;
    }
    /* Tight-span fallback: walk inward while staggering row depth by parity to avoid point collapse */
    const prefBk = (qIdx & 1) ? 0.55 : 1.12;
    const altBk = (qIdx & 1) ? 1.12 : 0.55;
    for (let k = rank; k >= 0; k--) {
      const off = k === 0 ? 0.34 : 0.72 * k;
      const ax = dr.x - ox * prefBk + tx * (side * off);
      const az = dr.z - oz * prefBk + tz * (side * off);
      if (inHalteDeck(deckId, ax, az)) { out[0] = ax; out[1] = az; return qIdx; }
      const bx = dr.x - ox * altBk - tx * (side * off);
      const bz = dr.z - oz * altBk - tz * (side * off);
      if (inHalteDeck(deckId, bx, bz)) { out[0] = bx; out[1] = bz; return qIdx; }
      const cx = dr.x - ox * 0.28 + tx * (side * off);
      const cz = dr.z - oz * 0.28 + tz * (side * off);
      if (inHalteDeck(deckId, cx, cz)) { out[0] = cx; out[1] = cz; return qIdx; }
    }
    out[0] = dr.x - ox * 0.55 + tx * (side * longStep);
    out[1] = dr.z - oz * 0.55 + tz * (side * longStep);
    return qIdx;
  }

  /**
   * Pick the best destination halte deck for a citizen's real destination (goalX, goalZ).
   * Returns -1 if no specific destination is set (unit-test or free-roam mode -> alight at next different halte).
   */
  function _resolveDestDeck(originDeckId, goalX, goalZ) {
    if (!Number.isFinite(goalX) || !Number.isFinite(goalZ)) return -1;
    let bestDeck = -1;
    let bestD = Infinity;
    const originC = deckCentroid.get(originDeckId);
    const curGoalD = originC ? Math.hypot(originC.x - goalX, originC.z - goalZ) : Infinity;
    for (const [di, c] of deckCentroid.entries()) {
      if (di === originDeckId || skyByDeck.has(di) || !_isDeckUsable(di)) continue;
      const doors = doorsByDeck.get(di);
      if (!doors || !doors.length) continue;
      const d = Math.hypot(c.x - goalX, c.z - goalZ);
      if (d < bestD && d < curGoalD - 60) {
        bestD = d;
        bestDeck = di;
      }
    }
    return bestDeck;
  }

  function _busServesDirection(bus, originDeckId, destDeckId, goalX, goalZ) {
    if (destDeckId < 0 || !Number.isFinite(goalX) || !Number.isFinite(goalZ)) return true;
    const tx = bus.tx, tz = bus.tz;
    if (!Number.isFinite(tx) || !Number.isFinite(tz) || (tx === 0 && tz === 0)) return true;
    const destC = deckCentroid.get(destDeckId);
    const ox = bus.x, oz = bus.z;
    const gx = destC ? destC.x : goalX;
    const gz = destC ? destC.z : goalZ;
    const dx = gx - ox, dz = gz - oz;
    const dist = Math.hypot(dx, dz);
    if (dist < 40) return true;
    /* Accept bus if its corridor heading has positive or lateral component toward destination (dot > -0.35) */
    const dot = (dx * tx + dz * tz) / dist;
    return dot > -0.35;
  }

  /* Zero static decorative attendants spawned! Kept as no-op for API compatibility. */
  function spawnAttendants() {
    stats.petugas = 0;
  }

  /**
   * Called once per simulation tick at the top of stepPeds() to sync live TransJakarta bus positions,
   * bind dwelling buses to PSD doors, and enforce alight-before-board + dwell interlocks.
   */
  function _estimateDeckWaitInto(deckId, px, pz, out) {
    let cached = deckWaitCache.get(deckId);
    if (cached && cached.tick === _frameTick) {
      out.expectedWaitSec = cached.expectedWaitSec;
      out.hasApproachingBus = cached.hasApproachingBus;
      out.hasActiveBus = cached.hasActiveBus;
      out.nearestBusDistM = cached.nearestBusDistM;
      out.sinceLastBusSec = cached.sinceLastBusSec;
      out.severelyDelayed = cached.severelyDelayed;
      return out;
    }

    const isCurb = curbDecks.has(deckId);
    const cent = deckCentroid.get(deckId);
    const cx = cent ? cent.x : (Number.isFinite(px) ? px : 0);
    const cz = cent ? cent.z : (Number.isFinite(pz) ? pz : 0);
    const actList = activeDoorByDeck.get(deckId);
    const hasActiveBus = !!(actList && actList.length > 0);
    let minApproachDist = hasActiveBus ? 0 : Infinity;

    if (!hasActiveBus) {
      const dwells = ctx.state?.BUS_DWELLS;
      if (dwells && dwells.length) {
        for (let i = 0; i < dwells.length; i++) {
          const b = dwells[i];
          if (!b || b.wrecked) continue;
          if (b.vehType === 'mikro' && !isCurb) continue;
          const dx = cx - b.x, dz = cz - b.z;
          const d = Math.hypot(dx, dz);
          if (d >= 280 || d >= minApproachDist) continue;
          if (d > 40 && Number.isFinite(b.tx) && Number.isFinite(b.tz) && (b.tx !== 0 || b.tz !== 0)) {
            const dot = (dx * b.tx + dz * b.tz) / d;
            if (dot < -0.25) continue;
          }
          minApproachDist = d;
        }
      }
    }

    const hasApproachingBus = hasActiveBus || minApproachDist < 280;
    const lastSeen = lastBusSeenByDeck.get(deckId);
    const avgHw = avgHeadwayByDeck.get(deckId);
    const sinceLastBusSec = lastSeen !== undefined ? Math.max(0, _simT - lastSeen) : _simT;
    const severelyDelayed = lastSeen !== undefined ? (sinceLastBusSec >= 180) : (_simT >= 180);

    let expectedWaitSec;
    if (hasActiveBus) {
      expectedWaitSec = 0;
    } else if (hasApproachingBus) {
      expectedWaitSec = Math.max(5, Math.round(minApproachDist / 6.5));
    } else if (avgHw !== undefined) {
      expectedWaitSec = sinceLastBusSec < avgHw
        ? Math.max(10, Math.round(avgHw - sinceLastBusSec))
        : Math.min(300, Math.round(avgHw * 0.5 + (sinceLastBusSec - avgHw) * 0.2));
    } else {
      expectedWaitSec = isCurb ? 105 : 85;
    }

    if (!cached) {
      cached = { tick: -1, expectedWaitSec: 85, hasApproachingBus: false, hasActiveBus: false, nearestBusDistM: Infinity, sinceLastBusSec: 0, severelyDelayed: false };
      if (deckId >= 0) deckWaitCache.set(deckId, cached);
    }
    cached.tick = _frameTick;
    cached.expectedWaitSec = expectedWaitSec;
    cached.hasApproachingBus = hasApproachingBus;
    cached.hasActiveBus = hasActiveBus;
    cached.nearestBusDistM = minApproachDist;
    cached.sinceLastBusSec = sinceLastBusSec;
    cached.severelyDelayed = severelyDelayed;

    out.expectedWaitSec = expectedWaitSec;
    out.hasApproachingBus = hasApproachingBus;
    out.hasActiveBus = hasActiveBus;
    out.nearestBusDistM = minApproachDist;
    out.sinceLastBusSec = sinceLastBusSec;
    out.severelyDelayed = severelyDelayed;
    return out;
  }

  function _computePatienceSec(p, deckId, est) {
    const g = p.goalCode;
    const isUrgent = (
      g === GOAL_WORK_SHIFT || g === GOAL_STUDY_CLASS || g === GOAL_ESCORT_SD || g === GOAL_PRAY_MOSQUE ||
      g === 'work' || g === 'study'
    );
    const rainK = _sampleRain(p.x, p.z);
    const isCurb = curbDecks.has(deckId);
    const isShelterGoal = g === GOAL_SHELTER_RAIN || g === 'shelter_rain';
    const rainBonus = (rainK > 0.15 || isShelterGoal)
      ? ((isCurb ? 55 : 100) * Math.max(rainK, isShelterGoal ? 0.8 : 0))
      : 0;
    const urgentBonus = isUrgent ? 60 : 0;
    let patienceSec = 120 + urgentBonus + rainBonus; // 120 s sunny leisure -> 280 s rainy urgent BRT commute

    const lastSeen = lastBusSeenByDeck.get(deckId);
    /* Only trigger fast 90 s delay-abandon when the corridor is verified dead for 180+ s before/during waiting */
    const corridorDead = (lastSeen !== undefined && (_simT - lastSeen) >= 180)
      || (lastSeen === undefined && _simT >= 180 && (p._tjWaitSec || 0) < _simT - 5);
    if (corridorDead && !est.hasApproachingBus) {
      patienceSec = (rainK > 0.25 && !isCurb) ? Math.max(150, patienceSec * 0.65) : 90;
    } else if (lastSeen !== undefined && (_simT - lastSeen) <= 90) {
      patienceSec = Math.min(280, patienceSec + 20);
    }
    return clamp(patienceSec, 90, 280);
  }

  function beginFrame(dt = 0.05) {
    const safeDt = (Number.isFinite(dt) && dt > 0) ? dt : 0;
    _simT += safeDt;
    _frameTick++;
    refreshHalteRegistry(false);
    activeDoorByDeck.clear();
    activeBusById.clear();
    pendingAlightByBus.clear();
    _activeEntryUsed = 0;
    _activeListUsed = 0;

    const events = _getEvents();
    const dwells = ctx.state.BUS_DWELLS;
    txMgr.beginBusFrame(dwells, ctx.tripBridge ? null : (ctx.VEH || null), safeDt);

    if (!dwells || !dwells.length || !events.doors || !events.doors.length) {
      stats.activeDwellDoors = 0;
      return;
    }

    for (let bi = 0; bi < dwells.length; bi++) {
      const b = dwells[bi];
      if (!b || b.wrecked || b.doorOpen === false || ctx.disasterMobility?.danger(b.x, b.z)) continue;
      const curBusState = txMgr.getBusState(b.id);
      const isCrossingHeld = !!(curBusState && (curBusState.boardingPeds.size > 0 || curBusState.alightingPeds.size > 0) && b.dwell >= 0.30);
      if (b.dwell <= 0.4 && !isCrossingHeld) continue;
      const isCurbBus = Boolean(b.isCurb);
      let bestDoor = null, bestDist = isCurbBus ? 20.5 : 18.5;
      const cx0 = Math.floor(b.x / DOOR_CELL), cz0 = Math.floor(b.z / DOOR_CELL);
      for (let gx = cx0 - 1; gx <= cx0 + 1; gx++) {
        for (let gz = cz0 - 1; gz <= cz0 + 1; gz++) {
          const bucket = doorGrid.get(_doorKey(gx, gz));
          if (!bucket) continue;
          for (let di = 0; di < bucket.length; di++) {
            const d = bucket[di];
            if (!d || d.deckId < 0 || !_isDeckUsable(d.deckId)) continue;
            /* Curbside Mikrotrans/Metrotrans prefer curb stop doors; BRT corridor buses prefer BRT platform doors (with cross-fallback if nearby) */
            if (b.vehType === 'mikro' && !d.isCurbStop) continue;
            const dist = Math.hypot(d.x - b.x, d.z - b.z);
            const effDist = (Boolean(d.isCurbStop) === isCurbBus) ? dist : (dist + 4.5);
            if (effDist < bestDist) {
              bestDist = effDist;
              bestDoor = d;
            }
          }
        }
      }
      if (bestDoor) {
        const did = bestDoor.deckId;
        const busState = txMgr.bindBusToDeck(b.id, did);
        const prevId = lastBusIdByDeck.get(did);
        const prevSeen = lastBusSeenByDeck.get(did);
        if (prevId !== b.id || prevSeen === undefined || (_simT - prevSeen) > 12.0) {
          const prevArr = lastBusArrivalByDeck.get(did);
          if (prevArr !== undefined) {
            const gap = _simT - prevArr;
            if (gap >= 10.0 && gap <= 900.0) {
              const prevAvg = avgHeadwayByDeck.get(did);
              avgHeadwayByDeck.set(did, prevAvg === undefined ? gap : (prevAvg * 0.7 + gap * 0.3));
            }
          }
          lastBusArrivalByDeck.set(did, _simT);
          lastBusIdByDeck.set(did, b.id);
        }
        lastBusSeenByDeck.set(did, _simT);

        let entry;
        if (_activeEntryUsed < _activeEntryPool.length) {
          entry = _activeEntryPool[_activeEntryUsed++];
          entry.door = bestDoor; entry.bus = b; entry.busState = busState; entry.dist = bestDist;
        } else {
          entry = { door: bestDoor, bus: b, busState, dist: bestDist };
          _activeEntryPool.push(entry);
          _activeEntryUsed++;
        }
        let list = activeDoorByDeck.get(did);
        if (!list) {
          if (_activeListUsed < _activeListPool.length) {
            list = _activeListPool[_activeListUsed++];
            list.length = 0;
          } else {
            list = [];
            _activeListPool.push(list);
            _activeListUsed++;
          }
          activeDoorByDeck.set(did, list);
        }
        list.push(entry);
        activeBusById.set(b.id, entry);
      }
    }
    stats.activeDwellDoors = activeBusById.size;
    stats.brtDecks = deckCentroid.size - curbDecks.size;
    stats.curbDecks = curbDecks.size;
    stats.decksByRegion = decksByRegion;
    stats.doorsByRegion = doorsByRegion;
  }

  function findHalteSeat(p) {
    if (!reserveNearestSeat || !SEATS) return -1;
    const idx = reserveNearestSeat(p.id, p.x, p.z, 11.5, HALTE_BENCH_KINDS, true);
    if (idx < 0) return -1;
    const st = SEATS[idx];
    if (Math.abs(st.y - p.y) > 0.65) {
      if (st.occ === p.id) st.occ = -1;
      return -1;
    }
    return idx;
  }

  /**
   * Try to route a sidewalk pedestrian onto a nearby TransJakarta halte deck via its real ramp portal
   * (including skydecks!). Walks to ground ramp foot FIRST before ascending!
   */
  function _getRampApproachCount(rp) {
    if (!rp) return 0;
    if (rp._appTick === _frameTick) return Math.max(rp._appPrev, rp._appCur);
    if (rp._appTick === _frameTick - 1) return rp._appCur;
    return 0;
  }

  function _markRampApproach(rp, p) {
    if (!rp || !p) return;
    const rid = rp.rampId ?? -1;
    if (p._tjAppTick === _frameTick && p._tjAppRampId === rid) return;
    p._tjAppTick = _frameTick;
    p._tjAppRampId = rid;
    if (rp._appTick !== _frameTick) {
      rp._appPrev = (rp._appTick === _frameTick - 1) ? rp._appCur : 0;
      rp._appCur = 0;
      rp._appTick = _frameTick;
    }
    rp._appCur++;
  }

  function _unmarkRampApproach(rp, p) {
    if (!rp || !p) return;
    const rid = rp.rampId ?? -1;
    if (rp._appTick === _frameTick) {
      if (p._tjAppTick === _frameTick && p._tjAppRampId === rid) {
        rp._appCur = Math.max(0, rp._appCur - 1);
      }
      rp._appPrev = Math.max(0, rp._appPrev - 1);
    } else if (rp._appTick === _frameTick - 1) {
      rp._appCur = Math.max(0, rp._appCur - 1);
    }
    p._tjAppTick = -1;
    p._tjAppRampId = -1;
  }

  function _isDeckOvercrowded(deckId) {
    if (skyByDeck.has(deckId)) {
      const list = rampsByDeck.get(deckId);
      if (!list || !list.length) return false;
      let total = 0;
      for (let i = 0; i < list.length; i++) total += _getRampApproachCount(list[i]);
      return total >= Math.max(20, list.length * RAMP_APPROACH_CAP);
    }
    const doors = doorsByDeck.get(deckId);
    if (!doors || !doors.length) return false;
    let queued = 0;
    for (let i = 0; i < doors.length; i++) queued += (doorQueues.get(doors[i])?.length || 0);
    const cap = Math.min(48, Math.max(10, doors.length * 10));
    return queued >= cap;
  }

  function _pickExitRampForDeck(deckId, px, pz) {
    const list = rampsByDeck.get(deckId);
    if (!list || !list.length) return rampByDeck.get(deckId) || null;
    if (list.length === 1) return list[0];
    let best = list[0], bestD = Infinity;
    for (let i = 0; i < list.length; i++) {
      const rp = list[i];
      const d = Math.hypot(rp.deckX - px, rp.deckZ - pz);
      if (d < bestD) { bestD = d; best = rp; }
    }
    return best;
  }

  function _releaseFromRampToWalk(p, rp, isExit, maxFarDist) {
    const swNear = findNearestWalkSeg ? findNearestWalkSeg(p.x, p.z, p.seg, RAMP_TIMEOUT_MAX_SNAP_M) : p.seg;
    const prNear = (swNear && projectOnSeg) ? projectOnSeg(swNear, p.x, p.z) : null;
    const nearD = prNear ? Math.hypot(prNear.x - p.x, prNear.z - p.z) : Infinity;
    const nearDy = swNear ? Math.abs((swNear.y ?? 0.24) - (p.y ?? 0.24)) : Infinity;
    if (nearD <= RAMP_TIMEOUT_MAX_SNAP_M && nearDy <= 2.5) {
      p.seg = swNear; p.s = prNear.s; p.x = prNear.x; p.z = prNear.z; p.y = swNear.y ?? (rp?.groundY ?? 0.24);
    } else if (rp?.seg && Math.hypot(rp.groundX - p.x, rp.groundZ - p.z) <= RAMP_TIMEOUT_MAX_SNAP_M) {
      p.seg = rp.seg; p.s = rp.segS ?? p.s; p.x = rp.groundX; p.z = rp.groundZ; p.y = rp.groundY ?? 0.24;
    } else if (typeof ctx.inView === 'function' && !ctx.inView(p.x, p.z, 24)) {
      /* Off-camera only: reconnect to nearest sidewalk up to maxFarDist and reset interpolation */
      const swFar = findNearestWalkSeg ? findNearestWalkSeg(p.x, p.z, p.seg, maxFarDist) : p.seg;
      if (swFar && projectOnSeg) {
        const prFar = projectOnSeg(swFar, p.x, p.z);
        p.seg = swFar; p.s = prFar.s; p.x = prFar.x; p.z = prFar.z; p.y = swFar.y ?? 0.24;
        p._visSnap = false;
      }
    }
    p.onDeck = false;
    p.deckId = -1;
    p.tjRamp = null;
    p.tjRampStage = 0;
    p.tjRampS = 0;
    p._tjStuckT = 0;
    p._tjLastX = NaN;
    p._tjBoardCd = Math.max(p._tjBoardCd || 0, 20.0);
    p.surfaceKind = 'sidewalk';
    p.surfaceId = '';
    p.waitReason = '';
    p.st = 'walk';
    p.stT = rr(isExit ? 14 : 12, isExit ? 28 : 24);
    return null;
  }

  function _findNearestBoardableDeckInto(qx, qz, maxR, out) {
    out.deckId = -1;
    out.x = 0;
    out.z = 0;
    out.dist = maxR;
    const hazard = ctx.disasterMobility;
    const cellR = Math.max(1, Math.ceil(maxR / DOOR_CELL));
    if (cellR > 24) {
      for (const list of rampsByDeck.values()) {
        for (let ri = 0; ri < list.length; ri++) {
          const rp = list[ri];
          if (!_isDeckUsable(rp.deckId) || skyByDeck.has(rp.deckId)) continue;
          const doors = doorsByDeck.get(rp.deckId);
          if (!doors || !doors.length) continue;
          if (hazard?.danger?.(rp.groundX, rp.groundZ)) continue;
          const d = Math.hypot(rp.groundX - qx, rp.groundZ - qz);
          if (d < out.dist - 1e-6 || (Math.abs(d - out.dist) <= 1e-6 && (out.deckId < 0 || rp.deckId < out.deckId))) {
            out.deckId = rp.deckId; out.x = rp.groundX; out.z = rp.groundZ; out.dist = d;
          }
        }
      }
      if (out.deckId >= 0) return true;
      for (const [did, doors] of doorsByDeck.entries()) {
        if (!_isDeckUsable(did) || skyByDeck.has(did) || !doors.length) continue;
        for (let bi = 0; bi < doors.length; bi++) {
          const dr = doors[bi];
          if (!dr || hazard?.danger?.(dr.x, dr.z)) continue;
          const d = Math.hypot(dr.x - qx, dr.z - qz);
          if (d < out.dist - 1e-6 || (Math.abs(d - out.dist) <= 1e-6 && (out.deckId < 0 || did < out.deckId))) {
            out.deckId = did; out.x = dr.x; out.z = dr.z; out.dist = d;
          }
        }
      }
      return out.deckId >= 0;
    }

    const cx0 = Math.floor(qx / DOOR_CELL), cz0 = Math.floor(qz / DOOR_CELL);
    for (let gx = cx0 - cellR; gx <= cx0 + cellR; gx++) {
      for (let gz = cz0 - cellR; gz <= cz0 + cellR; gz++) {
        const bucket = rampGrid.get(_doorKey(gx, gz));
        if (!bucket) continue;
        for (let bi = 0; bi < bucket.length; bi++) {
          const rp = bucket[bi];
          if (!_isDeckUsable(rp.deckId) || skyByDeck.has(rp.deckId)) continue;
          const doors = doorsByDeck.get(rp.deckId);
          if (!doors || !doors.length) continue;
          if (hazard?.danger?.(rp.groundX, rp.groundZ)) continue;
          const d = Math.hypot(rp.groundX - qx, rp.groundZ - qz);
          if (d < out.dist - 1e-6 || (Math.abs(d - out.dist) <= 1e-6 && (out.deckId < 0 || rp.deckId < out.deckId))) {
            out.deckId = rp.deckId; out.x = rp.groundX; out.z = rp.groundZ; out.dist = d;
          }
        }
      }
    }
    if (out.deckId >= 0) return true;

    /* Fallback to doorGrid for decks without an indexed sidewalk ramp */
    for (let gx = cx0 - cellR; gx <= cx0 + cellR; gx++) {
      for (let gz = cz0 - cellR; gz <= cz0 + cellR; gz++) {
        const bucket = doorGrid.get(_doorKey(gx, gz));
        if (!bucket) continue;
        for (let bi = 0; bi < bucket.length; bi++) {
          const dr = bucket[bi];
          if (!dr || !_isDeckUsable(dr.deckId) || skyByDeck.has(dr.deckId)) continue;
          if (hazard?.danger?.(dr.x, dr.z)) continue;
          const d = Math.hypot(dr.x - qx, dr.z - qz);
          if (d < out.dist - 1e-6 || (Math.abs(d - out.dist) <= 1e-6 && (out.deckId < 0 || dr.deckId < out.deckId))) {
            out.deckId = dr.deckId; out.x = dr.x; out.z = dr.z; out.dist = d;
          }
        }
      }
    }
    return out.deckId >= 0;
  }

  /**
   * Deterministic O(1) spatial-grid planned multimodal transit trip lookup.
   * Returns a plan only when distinct usable board/alight decks save >= 140 m of walking.
   */
  function findBestTransitPlan(originX, originZ, goalX, goalZ, maxWalkM = 480, out = null) {
    if (!Number.isFinite(originX) || !Number.isFinite(originZ) || !Number.isFinite(goalX) || !Number.isFinite(goalZ)) return null;
    if (!Number.isFinite(maxWalkM) || maxWalkM <= 0) return null;
    const directDist = Math.hypot(goalX - originX, goalZ - originZ);
    if (directDist < 140) return null;
    refreshHalteRegistry(false);
    if (!_findNearestBoardableDeckInto(originX, originZ, maxWalkM, _planOrigTmp)) return null;
    if (!_findNearestBoardableDeckInto(goalX, goalZ, maxWalkM, _planGoalTmp)) return null;
    if (_planOrigTmp.deckId === _planGoalTmp.deckId) return null;
    const walkM = _planOrigTmp.dist + _planGoalTmp.dist;
    const savedM = directDist - walkM;
    if (savedM < 140) return null;
    const res = out || {};
    res.boardDeckId = _planOrigTmp.deckId;
    res.alightDeckId = _planGoalTmp.deckId;
    res.boardX = _planOrigTmp.x;
    res.boardZ = _planOrigTmp.z;
    res.alightX = _planGoalTmp.x;
    res.alightZ = _planGoalTmp.z;
    res.isCurbOrigin = curbDecks.has(_planOrigTmp.deckId);
    res.walkM = walkM;
    res.savedM = savedM;
    return res;
  }

  function tryEnterHalteFromSidewalk(p, maxDist = 28) {
    refreshHalteRegistry(false);
    const hazard = ctx.disasterMobility;
    const skipAbandoned = (p._tjAbandonUntilT || 0) > _simT ? (p._lastAbandonedDeckId ?? -1) : -1;
    let bestRamp = null, bestD = maxDist;
    let sawSaturated = false;

    const plan = p.transitPlan;
    if (plan && Number.isFinite(plan.boardDeckId) && plan.boardDeckId >= 0 && plan.boardDeckId !== skipAbandoned) {
      const planList = rampsByDeck.get(plan.boardDeckId);
      if (planList && planList.length && _isDeckUsable(plan.boardDeckId)) {
        const overcrowded = _isDeckOvercrowded(plan.boardDeckId);
        if (overcrowded) {
          sawSaturated = true;
        } else {
          for (let ri = 0; ri < planList.length; ri++) {
            const planRp = planList[ri];
            if (!planRp || (hazard && hazard.danger(planRp.groundX, planRp.groundZ))) continue;
            const pd = Math.hypot(planRp.groundX - p.x, planRp.groundZ - p.z);
            if (pd > maxDist) continue;
            if (_getRampApproachCount(planRp) >= RAMP_APPROACH_CAP) { sawSaturated = true; continue; }
            if (pd < bestD) { bestRamp = planRp; bestD = pd; }
          }
        }
      }
    }

    if (!bestRamp) {
      const cx0 = Math.floor(p.x / DOOR_CELL), cz0 = Math.floor(p.z / DOOR_CELL);
      const cellR = Math.max(1, Math.ceil(maxDist / DOOR_CELL));
      for (let gx = cx0 - cellR; gx <= cx0 + cellR; gx++) {
        for (let gz = cz0 - cellR; gz <= cz0 + cellR; gz++) {
          const bucket = rampGrid.get(_doorKey(gx, gz));
          if (!bucket) continue;
          for (let bi = 0; bi < bucket.length; bi++) {
            const rp = bucket[bi];
            if (rp.deckId === skipAbandoned || !_isDeckUsable(rp.deckId)) continue;
            const doors = doorsByDeck.get(rp.deckId);
            const isSky = skyByDeck.has(rp.deckId);
            if (!isSky && (!doors || !doors.length)) continue;
            if (hazard && hazard.danger(rp.groundX, rp.groundZ)) continue;
            const d = Math.hypot(rp.groundX - p.x, rp.groundZ - p.z);
            if (d >= bestD) continue;
            if (_getRampApproachCount(rp) >= RAMP_APPROACH_CAP || _isDeckOvercrowded(rp.deckId)) {
              sawSaturated = true;
              continue;
            }
            bestD = d; bestRamp = rp;
          }
        }
      }
    }
    if (!bestRamp) {
      if (sawSaturated) stats.rampCapRejects++;
      return false;
    }
    _markRampApproach(bestRamp, p);
    p.tjRamp = bestRamp;
    p.tjRampStage = 0; // 0 = ground approach to ramp foot, 1 = continuous multi-segment 3D ramp ascent
    p.tjRampS = 0;
    p.deckId = bestRamp.deckId;
    const plannedAlight = (plan && Number.isFinite(plan.alightDeckId) && plan.alightDeckId >= 0 && plan.alightDeckId !== bestRamp.deckId && _isDeckUsable(plan.alightDeckId))
      ? plan.alightDeckId
      : -1;
    p.tjDestDeckId = plannedAlight >= 0 ? plannedAlight : _resolveDestDeck(bestRamp.deckId, p.goalX, p.goalZ);
    p._tjWaitSec = 0;
    p.tjWaitStartedT = NaN;
    p.tjQueueRank = -1;
    p._tjFullBusId = -1;
    p._tjSkipBusId = -1;
    p._tjSkipBusUntilT = 0;
    p._tjLastBoardBusId = -1;
    p.onDeck = false;
    p.tx = bestRamp.groundX;
    p.tz = bestRamp.groundZ;
    p.st = 'tj_ramp_in';
    p.stT = Math.max(24.0, (bestRamp.path?.totalLen || 16) / 0.85 + 10.0);
    p.surfaceKind = 'ramp';
    p.surfaceId = _rampSurfaceId(bestRamp.deckId);
    p.waitReason = curbDecks.has(bestRamp.deckId) ? 'Entering bus stop' : 'Entering halte';
    stats.rampEntries++;
    return true;
  }

  function _beginExitRamp(p, reason = null) {
    const prevDeck = p.deckId;
    if (p.tjRamp) _unmarkRampApproach(p.tjRamp, p);
    removeVerticalPathHeadway(rampHeadway, _rampRecHwKey(p.tjRamp, prevDeck, false), _pedHwId(p));
    p._tjBoardCd = 28.0;
    _leaveDoorQueue(p);
    p.doorRef = null;
    p._tjFullBusId = -1;
    p._tjLastBoardBusId = -1;
    if (p.seatIdx >= 0 && releaseSeat) {
      releaseSeat(p);
      p.seatIdx = -1;
    }
    const rp = _pickExitRampForDeck(prevDeck, p.x, p.z);
    if (rp) {
      p.tjRamp = rp;
      p.tjRampS = 0;
      p.tx = rp.groundX;
      p.tz = rp.groundZ;
      p.st = 'tj_ramp_out';
      p.stT = Math.max(16.0, (rp.path?.totalLen || 14) / 0.9 + 8.0);
      p.surfaceKind = 'ramp';
      p.surfaceId = _rampSurfaceId(prevDeck);
      if (reason) p.waitReason = reason;
      else if (typeof p.waitReason !== 'string' || !p.waitReason.startsWith('Evacuating') && !p.waitReason.startsWith('Abandoned')) {
        p.waitReason = curbDecks.has(prevDeck) ? 'Exiting bus stop' : 'Exiting halte';
      }
      stats.rampExits++;
      return true;
    }
    /* Fallback: reconnect to nearest sidewalk cleanly without teleporting */
    const sw = findNearestWalkSeg ? findNearestWalkSeg(p.x, p.z, p.seg, 72) : p.seg;
    if (sw && projectOnSeg) {
      const pr = projectOnSeg(sw, p.x, p.z);
      p.seg = sw; p.s = pr.s;
      p.onDeck = false; p.deckId = -1; p.tjRamp = null;
      p.surfaceKind = 'sidewalk'; p.surfaceId = ''; p.waitReason = '';
      p.st = 'walk'; p.stT = rr(14, 28);
      return true;
    }
    return false;
  }

  function _emergencyEgressFromBus(p, busState, hazard) {
    const busId = p.tjBusId;
    const ex = busState?.x ?? p.x;
    const ey = busState?.y ?? 0.24;
    const ez = busState?.z ?? p.z;
    txMgr.triggerBusEmergencyEgress(busId, { x: ex, y: ey, z: ez });
    stats.ridingNow = Math.max(0, stats.ridingNow - 1);
    stats.emergencyEgresses++;
    p.x = ex;
    p.y = ey;
    p.z = ez;
    p.onDeck = false;
    p.deckId = -1;
    p.tjBusId = -1;
    p.tjQueueRank = -1;
    p.transitPlan = null;
    p._visSnap = false;
    if (hazard?.resolveTransitHazard) {
      hazard.resolveTransitHazard(p, busState, hazard);
    }
    const sw = findNearestWalkSeg ? findNearestWalkSeg(ex, ez, p.seg, 85) : p.seg;
    if (sw && projectOnSeg) {
      const pr = projectOnSeg(sw, ex, ez);
      p.seg = sw;
      p.s = pr.s;
    }
    p.surfaceKind = 'sidewalk';
    p.surfaceId = '';
    p.waitReason = 'Emergency egress from bus';
    p.st = 'walk';
    p.stT = 12.0;
    return _setStepRes(1.0, 3, true, 0);
  }

  function _abortBusBoardingToQueue(p, reason) {
    const busId = p.tjBusId;
    if (busId >= 0) {
      txMgr.abortBusBoard(busId, p.id);
      p._tjSkipBusId = busId;
      p._tjSkipBusUntilT = _simT + 12.0;
    }
    stats.abortedBoards++;
    p.tjBusId = -1;
    p._tjLastBoardBusId = -1;
    p.onDeck = true;
    const isCurb = curbDecks.has(p.deckId);
    p.surfaceKind = isCurb ? 'curb_stop' : 'halte_deck';
    p.surfaceId = _deckSurfaceId(p.deckId);
    p.waitReason = reason || 'Missed bus, waiting for next bus';
    let dr = p.doorRef;
    if (!dr || dr.deckId !== p.deckId) {
      const doors = doorsByDeck.get(p.deckId);
      dr = (doors && doors.length) ? doors[0] : null;
      p.doorRef = dr;
    }
    if (!Number.isFinite(p._tjWaitSec)) p._tjWaitSec = 0;
    if (!Number.isFinite(p.tjWaitStartedT)) p.tjWaitStartedT = _currentLedgerSimT();
    if (dr) {
      p.tjQueueRank = _computeQueuePositionInto(dr, p.deckId, p.id, _qPosTmp);
      p.tx = _qPosTmp[0];
      p.tz = _qPosTmp[1];
      const qDist = Math.hypot(p.tx - p.x, p.tz - p.z);
      p.st = qDist > 0.65 ? 'to_door' : 'queue_door';
      p.stT = p.st === 'to_door' ? 10.0 : rr(75, 135);
    } else {
      p.tjQueueRank = -1;
      p.st = 'queue_door';
      p.stT = rr(75, 135);
    }
  }

  /**
   * Step any unified pedestrian currently executing a TransJakarta multimodal transit or skydeck leg:
   *   tj_ramp_in -> to_gate -> tap_gate -> (to_skydeck -> skydeck_view -> tj_ramp_out)
   *     OR (to_door -> queue_door -> board_bus -> riding_tj -> alight_bus -> tap_exit_gate -> tj_ramp_out) -> walk!
   */
  const _tjSteerTmp = { dirX: 1, dirZ: 0, blocked: false, clearSide: 0 };
  function stepHalteNpc(p, dt) {
    let st = p.st;
    if (!_isTjState(st)) return null;

    const hazard = ctx.disasterMobility;
    const dk = p.deckId >= 0 ? _getDecks()[p.deckId] : null;
    const deckDestroyed = Boolean(dk && dk.destroyed);
    const inDanger = Boolean(hazard && hazard.danger(p.x, p.z));
    if (st !== 'riding_tj' && st !== 'tj_ramp_out' && (deckDestroyed || inDanger)) {
      if (st === 'board_bus' && p.tjBusId >= 0) {
        txMgr.abortBusBoard(p.tjBusId, p.id);
        stats.abortedBoards++;
        p.tjBusId = -1;
      }
      if (st === 'alight_bus' && p.tjBusId >= 0) {
        txMgr.finishBusAlight(p.tjBusId, p.id);
        p.tjBusId = -1;
      }
      _leaveDoorQueue(p);
      /* Apply blast/quake shock pose if hazard exposes knockdown hook */
      if (inDanger && hazard.sampleHazard) {
        const hz = hazard.sampleHazard(p.x, p.y ?? 1.15, p.z);
        if (hz && hz.overpressure > 0.45) p.disasterPose = hz.overpressure > 0.9 ? 'fall_prone' : 'duck_cover';
      }
      _beginExitRamp(p, deckDestroyed ? 'Evacuating damaged halte' : 'Evacuating hazard');
      if (p.st === 'walk') return null;
      st = p.st;
    }

    const isCurb = curbDecks.has(p.deckId);

    /* 1) Ground approach to ramp foot -> climbing explicit deck.access ramp/stairs onto halte deck */
    if (st === 'tj_ramp_in') {
      const rp = p.tjRamp;
      p.stT -= dt;
      p.surfaceKind = 'ramp';
      p.surfaceId = _rampSurfaceId(p.deckId);
      const hwKey = _rampRecHwKey(rp, p.deckId, false);
      const hwId = _pedHwId(p);
      if (rp) _markRampApproach(rp, p);
      if (!rp || p.stT <= 0) {
        if (rp) _unmarkRampApproach(rp, p);
        removeVerticalPathHeadway(rampHeadway, hwKey, hwId);
        return _releaseFromRampToWalk(p, rp, false, 45);
      }
      if (!p.tjRampStage) {
        p.waitReason = isCurb ? 'Entering bus stop' : 'Entering halte';
        const gdx0 = rp.groundX - p.x, gdz0 = rp.groundZ - p.z, gDist = Math.hypot(gdx0, gdz0);
        const moved = Number.isFinite(p._tjLastX) ? Math.hypot(p.x - p._tjLastX, p.z - p._tjLastZ) : 1.0;
        p._tjLastX = p.x; p._tjLastZ = p.z;
        if (moved < 0.015 && gDist > 1.65) p._tjStuckT = (p._tjStuckT || 0) + dt;
        else p._tjStuckT = Math.max(0, (p._tjStuckT || 0) - dt * 2.0);
        p.y = rp.groundY;
        if (gDist >= 4.5 && (p._tjStuckT || 0) > 3.8) {
          _unmarkRampApproach(rp, p);
          p.onDeck = false; p.deckId = -1; p.tjRamp = null;
          p._tjStuckT = 0; p._tjLastX = NaN;
          p.surfaceKind = 'sidewalk'; p.surfaceId = ''; p.waitReason = '';
          p.st = 'walk'; p.stT = rr(10, 18);
          return null;
        }
        if (gDist < 1.65 || (gDist < 4.5 && (p._tjStuckT || 0) > 2.2)) {
          p.tjRampStage = 1;
          p.tjRampS = 0;
          p._tjStuckT = 0; p._tjLastX = NaN;
          p.tx = rp.deckX; p.tz = rp.deckZ;
        } else {
          const spd = Math.max(1.15, p.v || 1.25);
          /* Gentle deterministic lateral approach spread (+-0.45 m when gDist > 2.2 m, tapering to 0 at <= 1.2 m) */
          const invG = 1.0 / Math.max(0.01, gDist);
          const laneIdx = hwId >= 0 ? ((Math.abs(hwId) % 5) - 2) : 0;
          const latTaper = clamp(gDist - 1.2, 0, 1);
          let latOff = laneIdx * 0.225 * latTaper;
          const hasRampDir = Number.isFinite(rp.dirX) && Number.isFinite(rp.dirZ) && (rp.dirX * rp.dirX + rp.dirZ * rp.dirZ) > 0.04;
          const hx = hasRampDir ? rp.dirX : (gdx0 * invG);
          const hz = hasRampDir ? rp.dirZ : (gdz0 * invG);
          let tgtX = rp.groundX + (-hz) * latOff;
          let tgtZ = rp.groundZ + hx * latOff;
          if (latOff !== 0 && ctx.localCrowdNav?.measureStaticClearance
            && ctx.localCrowdNav.measureStaticClearance(tgtX, p.y, tgtZ, 0.28) < -0.05) {
            latOff = 0;
            tgtX = rp.groundX;
            tgtZ = rp.groundZ;
          }
          const gdx = tgtX - p.x, gdz = tgtZ - p.z, tDist = Math.hypot(gdx, gdz) || gDist;
          let ux = gdx / Math.max(0.01, tDist), uz = gdz / Math.max(0.01, tDist);
          if (gDist > 1.8 && ctx.localCrowdNav?.steerAroundStaticInto) {
            if ((p._steerHoldT || 0) > 0) p._steerHoldT = Math.max(0, p._steerHoldT - dt);
            const pref = (p._steerHoldT || 0) > 0 ? (p._steerSide || 0) : 0;
            ctx.localCrowdNav.steerAroundStaticInto(_tjSteerTmp, p.x, p.y, p.z, gdx, gdz, Math.min(2.5, tDist), 0.30, tgtX, tgtZ, 1.85, pref);
            ux = _tjSteerTmp.dirX; uz = _tjSteerTmp.dirZ;
            if (_tjSteerTmp.blocked && _tjSteerTmp.clearSide) { p._steerSide = _tjSteerTmp.clearSide; p._steerHoldT = 0.85; }
          }
          const stepM = Math.min(tDist, spd * dt);
          p.x += ux * stepM;
          p.z += uz * stepM;
          p.yaw = stepDampedYaw(p.yaw, Math.atan2(-uz, ux), dt, 7.0, 5.2);
          return _setStepRes(1.0, 0, true, 0);
        }
      }
      const spd = Math.max(1.08, (p.v || 1.2) * 0.95);
      p.tjRampS = stepVerticalPathHeadway(rampHeadway, hwKey, hwId, p.tjRampS || 0, spd, dt, _frameTick, _hwTmp, 0.75);
      if (_hwTmp.slowed) {
        p.waitReason = 'Following crowd on ramp';
        p.stT += dt * clamp(1 - _hwTmp.speed / spd, 0, 0.55);
      } else {
        p.waitReason = isCurb ? 'Entering bus stop' : 'Entering halte';
      }
      const mvNorm = clamp(_hwTmp.speed / spd, 0, 1);
      if (rp.path) {
        sampleVerticalPathInto(rp.path, p.tjRampS, false, _pathSample);
        p.x = _pathSample.x;
        p.y = _pathSample.y;
        p.z = _pathSample.z;
        if (_pathSample.dx !== 0 || _pathSample.dz !== 0) {
          p.yaw = stepDampedYaw(p.yaw, Math.atan2(-_pathSample.dz, _pathSample.dx), dt, 7.0, 5.2);
        }
        if (_pathSample.done) {
          _unmarkRampApproach(rp, p);
          removeVerticalPathHeadway(rampHeadway, hwKey, hwId);
          p.x = rp.deckX; p.z = rp.deckZ; p.y = rp.deckY;
          p.onDeck = true;
          p.surfaceKind = isCurb ? 'curb_stop' : 'halte_deck';
          p.surfaceId = _deckSurfaceId(p.deckId);
          const gates = gatesByDeck.get(p.deckId);
          if (noGateDecks.has(p.deckId)) {
            /* Non-BRT roadside bus stop (Metrotrans / JakLingko): no turnstile, queue directly at curb bay! */
            const doors = doorsByDeck.get(p.deckId);
            if (doors && doors.length) {
              const bestDr = doors[0];
              p.tjQueueRank = _computeQueuePositionInto(bestDr, p.deckId, p.id, _qPosTmp);
              p.tx = _qPosTmp[0]; p.tz = _qPosTmp[1]; p.doorRef = bestDr;
              p._tjWaitSec = 0; p.tjWaitStartedT = NaN; p._tjFullBusId = -1;
              p.waitReason = 'Walking to boarding door';
              p.st = 'to_door'; p.stT = 9.0;
            } else {
              _beginExitRamp(p);
            }
          } else if (gates && gates.length) {
            const gt = gates[Math.floor(R() * gates.length)];
            p.tx = gt.x - (gt.tx || 0) * 0.45;
            p.tz = gt.z - (gt.tz || 0) * 0.45;
            p.waitReason = 'Walking to turnstile';
            p.st = 'to_gate'; p.stT = 10.0;
          } else if (skyByDeck.has(p.deckId)) {
            _enterSkydeck(p);
          } else {
            p.waitReason = 'Tapping in at turnstile';
            p.st = 'tap_gate'; p.stT = 1.1;
            recordGateTap(p.x, p.y, p.z);
          }
          return _setStepRes(0.4, 0, true, 0);
        }
        return _setStepRes(mvNorm, 0, true, _pathSample.slope);
      }
      /* Fallback linear ramp if path missing */
      const dx = rp.deckX - p.x, dz = rp.deckZ - p.z, dist = Math.hypot(dx, dz);
      const totalD = Math.max(1.0, Math.hypot(rp.deckX - rp.groundX, rp.deckZ - rp.groundZ));
      p.y = rp.groundY + (rp.deckY - rp.groundY) * clamp(1 - dist / totalD, 0, 1);
      if (dist < 0.45) {
        _unmarkRampApproach(rp, p);
        removeVerticalPathHeadway(rampHeadway, hwKey, hwId);
        p.x = rp.deckX; p.z = rp.deckZ; p.y = rp.deckY;
        p.onDeck = true;
        p.surfaceKind = isCurb ? 'curb_stop' : 'halte_deck';
        p.surfaceId = _deckSurfaceId(p.deckId);
        p.waitReason = 'Tapping in at turnstile';
        p.st = 'tap_gate'; p.stT = 1.0;
        recordGateTap(p.x, p.y, p.z);
        return _setStepRes(0.4, 0, true, 0);
      }
      p.x += (dx / dist) * Math.min(dist, _hwTmp.speed * dt);
      p.z += (dz / dist) * Math.min(dist, _hwTmp.speed * dt);
      p.yaw = stepDampedYaw(p.yaw, Math.atan2(-dz, dx), dt, 7.0, 5.2);
      return _setStepRes(mvNorm, 0, true, (rp.deckY - rp.groundY) / totalD);
    }

    /* 2) Walking down explicit exit ramp from halte deck back to ground sidewalk */
    if (st === 'tj_ramp_out') {
      const rp = p.tjRamp;
      const hwKey = _rampRecHwKey(rp, p.deckId, true);
      const hwId = _pedHwId(p);
      p.surfaceKind = 'ramp';
      p.surfaceId = _rampSurfaceId(p.deckId);
      if (hazard && rp && !hazard.clearPath(p.x, p.z, rp.groundX, rp.groundZ, 0.4)) {
        stepVerticalPathHeadway(rampHeadway, hwKey, hwId, p.tjRampS || 0, 0, dt, _frameTick, _hwTmp, 0.75);
        p.waitReason = 'Exit blocked by hazard';
        return _setStepRes(0, 4, true, 0);
      }
      p.stT -= dt;
      if (!rp || p.stT <= 0) {
        removeVerticalPathHeadway(rampHeadway, hwKey, hwId);
        return _releaseFromRampToWalk(p, rp, true, 55);
      }
      const spd = Math.max(1.15, p.v || 1.25);
      p.tjRampS = stepVerticalPathHeadway(rampHeadway, hwKey, hwId, p.tjRampS || 0, spd, dt, _frameTick, _hwTmp, 0.75);
      if (_hwTmp.slowed) {
        p.stT += dt * clamp(1 - _hwTmp.speed / spd, 0, 0.55);
        if (typeof p.waitReason !== 'string' || (!p.waitReason.startsWith('Evacuating') && !p.waitReason.startsWith('Abandoned'))) {
          p.waitReason = 'Following crowd on ramp';
        }
      } else if (typeof p.waitReason !== 'string' || (!p.waitReason.startsWith('Evacuating') && !p.waitReason.startsWith('Abandoned'))) {
        p.waitReason = isCurb ? 'Exiting bus stop' : 'Exiting halte';
      }
      const mvNorm = clamp(_hwTmp.speed / spd, 0, 1);
      if (rp.path) {
        sampleVerticalPathInto(rp.path, p.tjRampS, true, _pathSample);
        p.x = _pathSample.x;
        p.y = _pathSample.y;
        p.z = _pathSample.z;
        if (_pathSample.dx !== 0 || _pathSample.dz !== 0) {
          p.yaw = stepDampedYaw(p.yaw, Math.atan2(-_pathSample.dz, _pathSample.dx), dt, 7.0, 5.2);
        }
        if (_pathSample.done) {
          _unmarkRampApproach(rp, p);
          removeVerticalPathHeadway(rampHeadway, hwKey, hwId);
          p.x = rp.groundX; p.z = rp.groundZ; p.y = rp.groundY;
          p.seg = rp.seg || p.seg;
          p.s = rp.segS ?? p.s;
          p.onDeck = false; p.deckId = -1; p.tjRamp = null;
          p.surfaceKind = 'sidewalk'; p.surfaceId = ''; p.waitReason = '';
          p.st = 'walk'; p.stT = rr(18, 36);
          return null;
        }
        return _setStepRes(mvNorm, 0, true, _pathSample.slope);
      }
      const dx = rp.groundX - p.x, dz = rp.groundZ - p.z, dist = Math.hypot(dx, dz);
      const totalD = Math.max(1.0, Math.hypot(rp.deckX - rp.groundX, rp.deckZ - rp.groundZ));
      p.y = rp.deckY + (rp.groundY - rp.deckY) * clamp(1 - dist / totalD, 0, 1);
      if (dist < 0.55) {
        removeVerticalPathHeadway(rampHeadway, hwKey, hwId);
        p.x = rp.groundX; p.z = rp.groundZ; p.y = rp.groundY;
        p.seg = rp.seg || p.seg;
        p.s = rp.segS ?? p.s;
        p.onDeck = false; p.deckId = -1; p.tjRamp = null;
        p.surfaceKind = 'sidewalk'; p.surfaceId = ''; p.waitReason = '';
        p.st = 'walk'; p.stT = rr(18, 36);
        return null;
      }
      p.x += (dx / dist) * Math.min(dist, _hwTmp.speed * dt);
      p.z += (dz / dist) * Math.min(dist, _hwTmp.speed * dt);
      p.yaw = stepDampedYaw(p.yaw, Math.atan2(-dz, dx), dt, 7.0, 5.2);
      return _setStepRes(mvNorm, 0, true, 0);
    }

    /* 3) JakLingko E-Money Turnstile Tap-In */
    if (st === 'to_gate') {
      p.stT -= dt;
      p.surfaceKind = isCurb ? 'curb_stop' : 'halte_deck';
      p.surfaceId = _deckSurfaceId(p.deckId);
      p.waitReason = 'Walking to turnstile';
      const dx = p.tx - p.x, dz = p.tz - p.z, dist = Math.hypot(dx, dz);
      if (dist < 0.35 || p.stT <= 0) {
        p.waitReason = 'Tapping in at turnstile';
        p.st = 'tap_gate'; p.stT = rr(0.85, 1.35);
        recordGateTap(p.x, p.y, p.z);
        return _setStepRes(0, 2, true, 0);
      }
      const spd = 1.28;
      p.x += (dx / dist) * Math.min(dist, spd * dt);
      p.z += (dz / dist) * Math.min(dist, spd * dt);
      p.yaw = stepDampedYaw(p.yaw, Math.atan2(-dz, dx), dt, 7.0, 5.2);
      return _setStepRes(1.0, 0, true, 0);
    }

    if (st === 'tap_gate') {
      p.stT -= dt;
      p.surfaceKind = isCurb ? 'curb_stop' : 'halte_deck';
      p.surfaceId = _deckSurfaceId(p.deckId);
      p.waitReason = 'Tapping in at turnstile';
      if (p.stT <= 0) {
        /* Skydeck visitors admire Bundaran HI / sit on amphitheater benches instead of being kicked off! */
        if (skyByDeck.has(p.deckId)) {
          _enterSkydeck(p);
          return _setStepRes(1.0, 0, true, 0);
        }
        const doors = doorsByDeck.get(p.deckId);
        if (doors && doors.length) {
          /* Pick door with shortest current queue to spread commuters naturally across PSD bays */
          let bestDr = doors[Math.floor(R() * doors.length)];
          let bestLen = (doorQueues.get(bestDr)?.length) || 0;
          for (let i = 0; i < doors.length; i++) {
            const len = (doorQueues.get(doors[i])?.length) || 0;
            if (len < bestLen) { bestLen = len; bestDr = doors[i]; }
          }
          p.tjQueueRank = _computeQueuePositionInto(bestDr, p.deckId, p.id, _qPosTmp);
          p.tx = _qPosTmp[0];
          p.tz = _qPosTmp[1];
          p.doorRef = bestDr;
          p._tjWaitSec = 0;
          p.tjWaitStartedT = NaN;
          p._tjFullBusId = -1;
          p.waitReason = 'Walking to boarding door';
          p.st = 'to_door'; p.stT = 11.0;
          return _setStepRes(1.0, 0, true, 0);
        }
        _beginExitRamp(p);
      }
      return _setStepRes(0, 2, true, 0);
    }

    /* 3B) Bundaran HI ASTRA & Tosari Skydeck Sightseeing / Amphitheater Seating */
    if (st === 'to_skydeck') {
      p.stT -= dt;
      p.surfaceKind = 'halte_deck';
      p.surfaceId = _deckSurfaceId(p.deckId);
      p.waitReason = 'Walking to skydeck';
      const dx = p.tx - p.x, dz = p.tz - p.z, dist = Math.hypot(dx, dz);
      if (dist < 0.45 || p.stT <= 0) {
        p.waitReason = 'Visiting skydeck';
        p.st = 'skydeck_view';
        p.stT = rr(10.0, 22.0);
        stats.skydeckVisits++;
        return _setStepRes(0, 2, true, 0);
      }
      const spd = 1.15;
      p.x += (dx / dist) * Math.min(dist, spd * dt);
      p.z += (dz / dist) * Math.min(dist, spd * dt);
      p.yaw = stepDampedYaw(p.yaw, Math.atan2(-dz, dx), dt, 6.8, 5.0);
      return _setStepRes(1.0, 0, true, 0);
    }

    if (st === 'skydeck_view') {
      p.stT -= dt;
      p.surfaceKind = 'halte_deck';
      p.surfaceId = _deckSurfaceId(p.deckId);
      p.waitReason = 'Visiting skydeck';
      if (Number.isFinite(p.skyLookX) && Number.isFinite(p.skyLookZ)) {
        p.yaw = stepDampedYaw(p.yaw, Math.atan2(-(p.skyLookZ - p.z), p.skyLookX - p.x), dt, 4.5, 3.6);
      }
      if (p.stT <= 0) {
        _beginExitRamp(p);
      }
      return _setStepRes(0, 2, true, 0);
    }

    /* 4) Walk to Ordered PSD Boarding Queue & Wait (Strict Alight-Before-Board + Causal Patience!) */
    if (st === 'to_door') {
      p.stT -= dt;
      p.surfaceKind = isCurb ? 'curb_stop' : 'halte_deck';
      p.surfaceId = _deckSurfaceId(p.deckId);
      if (typeof p.waitReason !== 'string' || !p.waitReason) p.waitReason = 'Walking to boarding door';
      const dx = p.tx - p.x, dz = p.tz - p.z, dist = Math.hypot(dx, dz);
      if (dist < 0.38 || p.stT <= 0) {
        p.st = 'queue_door';
        p.stT = rr(75, 135);
        if (!Number.isFinite(p._tjWaitSec)) p._tjWaitSec = 0;
        if (!Number.isFinite(p.tjWaitStartedT)) p.tjWaitStartedT = _currentLedgerSimT();
        return _setStepRes(0, 4, true, 0);
      }
      const spd = 1.24;
      p.x += (dx / dist) * Math.min(dist, spd * dt);
      p.z += (dz / dist) * Math.min(dist, spd * dt);
      p.yaw = stepDampedYaw(p.yaw, Math.atan2(-dz, dx), dt, 7.0, 5.2);
      return _setStepRes(1.0, 0, true, 0);
    }

    if (st === 'queue_door') {
      if (gIsEvac(p)) {
        _beginExitRamp(p, 'Evacuating hazard');
        return _setStepRes(p.st === 'tj_ramp_out' ? 0.9 : 0, p.st === 'tj_ramp_out' ? 0 : 4, true, 0);
      }
      if (!Number.isFinite(p.tjWaitStartedT)) p.tjWaitStartedT = _currentLedgerSimT();
      p._tjWaitSec = (Number.isFinite(p._tjWaitSec) ? p._tjWaitSec : 0) + (dt > 0 ? dt : 0);
      p.stT = Number.isFinite(p.stT) ? (p.stT - dt) : 0; // diagnostic only; abandonment is strictly causal below
      p.surfaceKind = isCurb ? 'curb_stop' : 'halte_deck';
      p.surfaceId = _deckSurfaceId(p.deckId);
      if (p.doorRef) {
        /* Smoothly step forward in queue as earlier commuters board */
        p.tjQueueRank = _computeQueuePositionInto(p.doorRef, p.deckId, p.id, _qPosTmp);
        const qdx = _qPosTmp[0] - p.x, qdz = _qPosTmp[1] - p.z, qd = Math.hypot(qdx, qdz);
        if (qd > 0.25) {
          const step = Math.min(qd, 0.9 * dt);
          p.x += (qdx / qd) * step;
          p.z += (qdz / qd) * step;
        }
        p.yaw = stepDampedYaw(p.yaw, Math.atan2(-p.doorRef.outZ, p.doorRef.outX), dt, 4.5, 3.8);
      } else {
        p.tjQueueRank = -1;
      }

      if (p._tjLastBoardBusId >= 0) {
        /* Guard against immediate re-boarding thrash when external stall recovery bounces board_bus -> queue_door */
        p._tjSkipBusId = p._tjLastBoardBusId;
        p._tjSkipBusUntilT = _simT + 12.0;
        p._tjLastBoardBusId = -1;
      }

      const activeList = activeDoorByDeck.get(p.deckId);
      let sawFullBus = false;
      let fullBusId = -1;
      let sawAlightingBus = false;
      let sawWrongDirBus = false;
      let sawUnreachableBus = false;
      let bestActive = null;
      let bestDist = Infinity;
      let bestTx = 0;
      let bestTz = 0;
      const skipBusId = (_simT < (p._tjSkipBusUntilT || 0)) ? (p._tjSkipBusId ?? -1) : -1;
      if (activeList && activeList.length) {
        for (let ai = 0; ai < activeList.length; ai++) {
          const active = activeList[ai];
          const busId = active.bus.id;
          if (busId === skipBusId) continue;
          const bSt = active.busState || txMgr.getBusState(busId);
          if (!bSt || !bSt.doorOpen || bSt.wrecked) continue;
          const pendingAlight = pendingAlightByBus.get(busId) || 0;
          const routeMatch = _busServesDirection(active.bus, p.deckId, p.tjDestDeckId ?? -1, p.goalX, p.goalZ);
          if (!routeMatch) { sawWrongDirBus = true; continue; }
          if (bSt.alightingPeds.size > 0 || pendingAlight > 0) { sawAlightingBus = true; continue; }
          if (bSt.passengers.size + bSt.boardingPeds.size >= MAX_BUS_CAPACITY) {
            sawFullBus = true;
            fullBusId = busId;
            continue;
          }
          const dr = active.door;
          const rawOx = Number.isFinite(dr.outX) ? dr.outX : 1;
          const rawOz = Number.isFinite(dr.outZ) ? dr.outZ : 0;
          const oLen = Math.hypot(rawOx, rawOz) || 1;
          /* Place boarding target on the open PSD threshold (0.45 m past door anchor) so post-PBD deck
             clamping cannot trap multi-ped boarders >= 0.55 m outside the deck edge */
          const btx = dr.x + (rawOx / oLen) * 0.45;
          const btz = dr.z + (rawOz / oLen) * 0.45;
          const dist = Math.hypot(btx - p.x, btz - p.z);
          if (dist > 11.5 || active.bus.dwell < (dist / 1.45 + 0.9)) {
            sawUnreachableBus = true;
            continue;
          }
          if (dist < bestDist && txMgr.canBoardBus(busId, pendingAlight)) {
            bestDist = dist;
            bestActive = active;
            bestTx = btx;
            bestTz = btz;
          }
        }
        /* STRICT ALIGHT-BEFORE-BOARD: board the closest reachable bus whose doors remain open long enough */
        if (bestActive && txMgr.beginBusBoard(bestActive.bus.id, p.id)) {
          _leaveDoorQueue(p);
          if (p.seatIdx >= 0 && releaseSeat) releaseSeat(p);
          p.doorRef = bestActive.door;
          p.tx = bestTx;
          p.tz = bestTz;
          p.tjBusId = bestActive.bus.id;
          p._tjLastBoardBusId = bestActive.bus.id;
          p.tjOriginDeck = p.deckId;
          p.tjStopsPassed = 0;
          p.tjLastDeckSeen = p.deckId;
          p._tjFullBusId = -1;
          p.waitReason = 'Boarding TransJakarta';
          p.st = 'board_bus';
          p.stT = Math.max(9.0, bestDist / 1.25 + 3.5);
          return _setStepRes(1.0, 6, true, 0);
        }
      } else {
        p._tjFullBusId = -1;
      }

      if (sawFullBus) {
        p.waitReason = 'Bus full, waiting for next bus';
        if (p._tjFullBusId !== fullBusId) {
          p._tjFullBusId = fullBusId;
          stats.fullBusWaits++;
        }
        return _setStepRes(0, 4, true, 0);
      }
      if (sawAlightingBus) {
        p.waitReason = 'Yielding to alighting passengers';
      } else if (sawWrongDirBus) {
        p.waitReason = 'Waiting for right-direction bus';
      } else if (sawUnreachableBus) {
        p.waitReason = 'Bus closing or too far, waiting for next bus';
      } else if (typeof p.waitReason !== 'string' || !p.waitReason || p.waitReason === 'Walking to boarding door' || p.waitReason === 'Bus full, waiting for next bus' || p.waitReason === 'Yielding to alighting passengers' || p.waitReason === 'Waiting for right-direction bus' || p.waitReason === 'Bus closing or too far, waiting for next bus') {
        p.waitReason = isCurb ? 'Waiting for bus' : 'Waiting for TransJakarta';
      }

      const est = _estimateDeckWaitInto(p.deckId, p.x, p.z, _waitEstTmp);
      const patienceSec = _computePatienceSec(p, p.deckId, est);
      if (p._tjWaitSec > patienceSec && !est.hasApproachingBus) {
        p._lastAbandonedDeckId = p.deckId;
        p._tjAbandonUntilT = _simT + 180.0;
        p.transitPlan = null;
        stats.causalAbandons++;
        const ledger = ctx.citizenLedger;
        if (ledger?.recordDelayMemory && typeof p.citizenId === 'number' && p.citizenId >= 0) {
          const affId = Number.isFinite(dk?.affId) ? dk.affId
            : ((p.destKind === 'halte' && Number.isFinite(p.destAffId)) ? p.destAffId
              : (Number.isFinite(p.transitAffId) ? p.transitAffId : -1));
          ledger.recordDelayMemory(p.citizenId, affId, Math.round(p._tjWaitSec), _currentLedgerSimT());
        }
        _beginExitRamp(p, 'Abandoned queue: corridor delayed');
      }
      return _setStepRes(0, 4, true, 0);
    }

    /* 5) Physical Boarding Across Open PSD Threshold (ZERO timer-forced ghost boarding!) */
    if (st === 'board_bus') {
      p.stT -= dt;
      p.surfaceKind = isCurb ? 'curb_stop' : 'halte_deck';
      p.surfaceId = _deckSurfaceId(p.deckId);
      p.waitReason = 'Boarding TransJakarta';
      const activeEntry = p.tjBusId >= 0 ? activeBusById.get(p.tjBusId) : null;
      const busState = p.tjBusId >= 0 ? txMgr.getBusState(p.tjBusId) : null;
      const doorStillOpen = !!(activeEntry && busState && busState.doorOpen && !busState.wrecked && activeEntry.door.deckId === p.deckId);
      if (!doorStillOpen) {
        _abortBusBoardingToQueue(p, busState?.wrecked ? 'Bus wrecked, waiting for next bus' : 'Bus doors closed, waiting for next bus');
        return _setStepRes(p.st === 'to_door' ? 0.9 : 0, p.st === 'to_door' ? 0 : 4, true, 0);
      }
      const dx = p.tx - p.x, dz = p.tz - p.z, dist = Math.hypot(dx, dz);
      if (dist < 0.55) {
        const ok = txMgr.completeBusBoard(p.tjBusId, p.id, p.destAffId ?? -1, p.goalX, p.goalZ);
        if (!ok) {
          _abortBusBoardingToQueue(p, 'Bus full, waiting for next bus');
          return _setStepRes(p.st === 'to_door' ? 0.9 : 0, p.st === 'to_door' ? 0 : 4, true, 0);
        }
        stats.boardings++;
        stats.ridingNow++;
        p.st = 'riding_tj';
        p.stT = 0; // tracks ride elapsed time purely for diagnostics (ZERO random timer teleport!)
        p._tjWaitSec = 0;
        p.tjWaitStartedT = NaN;
        p.tjQueueRank = -1;
        p._tjFullBusId = -1;
        p._tjSkipBusId = -1;
        p._tjSkipBusUntilT = 0;
        p._tjLastBoardBusId = -1;
        p.onDeck = false;
        p.surfaceKind = 'vehicle';
        p.surfaceId = `bus:${p.tjBusId}`;
        p.waitReason = 'Riding TransJakarta';
        return _setStepRes(0, 0, false, 0);
      }
      if (p.stT <= 0) {
        _abortBusBoardingToQueue(p, 'Boarding timed out, waiting for next bus');
        return _setStepRes(p.st === 'to_door' ? 0.9 : 0, p.st === 'to_door' ? 0 : 4, true, 0);
      }
      const spd = 1.55;
      p.x += (dx / dist) * Math.min(dist, spd * dt);
      p.z += (dz / dist) * Math.min(dist, spd * dt);
      p.yaw = stepDampedYaw(p.yaw, Math.atan2(-dz, dx), dt, 8.0, 5.6);
      return _setStepRes(1.0, 6, true, 0);
    }

    /* 6) Riding Inside Live TransJakarta Bus — Tracks Live Bus Position Every Tick (Even Offscreen!) */
    if (st === 'riding_tj') {
      p.stT = (p.stT || 0) + dt;
      if (p.surfaceKind !== 'vehicle') {
        p.surfaceKind = 'vehicle';
        p.surfaceId = `bus:${p.tjBusId}`;
      }
      p.waitReason = 'Riding TransJakarta';
      const busState = txMgr.getBusState(p.tjBusId);

      /* Sync citizen position 1:1 with live bus pose every tick (including offscreen!) */
      if (busState) {
        p.x = busState.x;
        p.y = busState.y;
        p.z = busState.z;
      }

      /* Disaster wreck emergency egress at ACTUAL wreck pose (ZERO origin teleport!) */
      if (busState && busState.wrecked) {
        return _emergencyEgressFromBus(p, busState, hazard);
      }
      if (hazard && ctx.trafficHazards?.byUid?.has(p.tjBusId)) {
        return _emergencyEgressFromBus(p, busState, hazard);
      }

      /* Check if our real boarded bus has opened doors at a halte */
      const busStop = activeBusById.get(p.tjBusId);
      if (busStop && busStop.door.deckId !== p.tjOriginDeck) {
        const curDeck = busStop.door.deckId;
        if (curDeck !== p.tjLastDeckSeen) {
          p.tjLastDeckSeen = curDeck;
          p.tjStopsPassed = (p.tjStopsPassed || 0) + 1;
        }
        const wantsHere = _shouldAlightAtDeck(p, curDeck, busStop.door);
        if (wantsHere) {
          /* Signal pending alighting so queued boarders wait for us to step off first! */
          pendingAlightByBus.set(p.tjBusId, (pendingAlightByBus.get(p.tjBusId) || 0) + 1);
          const dr = busStop.door;
          txMgr.beginBusAlight(p.tjBusId, p.id);
          stats.ridingNow = Math.max(0, stats.ridingNow - 1);
          stats.alightings++;
          p.deckId = dr.deckId;
          p.onDeck = true;
          p.transitPlan = null;
          p.x = dr.x + dr.outX * 0.95;
          p.z = dr.z + dr.outZ * 0.95;
          p.y = dr.y;
          p._alightDoorX = dr.x;
          p._alightDoorZ = dr.z;
          p.yaw = Math.atan2(dr.outZ, -dr.outX);
          const gates = gatesByDeck.get(p.deckId);
          const gt = gates && gates.length ? gates[Math.floor(R() * gates.length)] : null;
          p.tx = gt ? (gt.x + (gt.tx || 0) * 0.55) : (dr.x - dr.outX * 1.6);
          p.tz = gt ? (gt.z + (gt.tz || 0) * 0.55) : (dr.z - dr.outZ * 1.6);
          p.surfaceKind = curbDecks.has(p.deckId) ? 'curb_stop' : 'halte_deck';
          p.surfaceId = _deckSurfaceId(p.deckId);
          p.waitReason = 'Alighting from bus';
          p.st = 'alight_bus';
          p.stT = 9.0;
          p._visSnap = false;
          return _setStepRes(1.0, 6, true, 0);
        }
      }

      /* If the bus was physically despawned/recycled off the map slab (and NOT in a unit test lacking ctx.VEH),
         exit cleanly at the closest halte to the bus's last known position instead of stranding invisible! */
      let busMissing = false;
      if (ctx.tripBridge) {
        const bv = ctx.tripBridge.getBusByUid(p.tjBusId);
        const mv = (!bv && ctx.tripBridge.getVehicleByUid) ? ctx.tripBridge.getVehicleByUid(p.tjBusId) : null;
        busMissing = !bv && !(mv && mv.type === 'mikro');
      } else {
        busMissing = Boolean(ctx.VEH && ctx.VEH.length > 0 && !txMgr.isBusAlive(p.tjBusId));
      }
      if (busMissing) {
        let nearDeck = -1, nearD = Infinity;
        for (const [di, c] of deckCentroid.entries()) {
          if (skyByDeck.has(di) || !_isDeckUsable(di)) continue;
          const d = Math.hypot(c.x - p.x, c.z - p.z);
          if (d < nearD) { nearD = d; nearDeck = di; }
        }
        txMgr.beginBusAlight(p.tjBusId, p.id);
        txMgr.finishBusAlight(p.tjBusId, p.id);
        stats.ridingNow = Math.max(0, stats.ridingNow - 1);
        stats.alightings++;
        p.tjBusId = -1;
        p.transitPlan = null;
        if (nearDeck >= 0) {
          const c = deckCentroid.get(nearDeck);
          p.deckId = nearDeck;
          p.onDeck = true;
          p.x = c.x; p.y = c.y; p.z = c.z;
          p._visSnap = false;
          _beginExitRamp(p);
          return _setStepRes(1.0, 0, true, 0);
        }
        p.onDeck = false; p.deckId = -1;
        p.surfaceKind = 'sidewalk'; p.surfaceId = ''; p.waitReason = '';
        p.st = 'walk'; p.stT = 15;
        return null;
      }

      return _setStepRes(0, 0, false, 0);
    }

    /* 7) Alighting Commuter Walking Out of Bus Doorway -> Tap-Out Gate -> Exit Ramp to City! */
    if (st === 'alight_bus') {
      p.stT -= dt;
      p.surfaceKind = isCurb ? 'curb_stop' : 'halte_deck';
      p.surfaceId = _deckSurfaceId(p.deckId);
      p.waitReason = 'Alighting from bus';
      /* Release door interlock once commuter clears doorway threshold (>2.4 m), unblocking queued boarders in the SAME dwell! */
      if (p.tjBusId >= 0 && Number.isFinite(p._alightDoorX)) {
        if (Math.hypot(p.x - p._alightDoorX, p.z - p._alightDoorZ) >= 2.4) {
          txMgr.finishBusAlight(p.tjBusId, p.id);
          p.tjBusId = -1;
        }
      }
      const dx = p.tx - p.x, dz = p.tz - p.z, dist = Math.hypot(dx, dz);
      if (dist < 0.45 || p.stT <= 0) {
        if (p.tjBusId >= 0) {
          txMgr.finishBusAlight(p.tjBusId, p.id);
          p.tjBusId = -1;
        }
        if (noGateDecks.has(p.deckId)) {
          _beginExitRamp(p);
          return _setStepRes(1.0, 0, true, 0);
        }
        p.waitReason = 'Tapping out at turnstile';
        p.st = 'tap_exit_gate'; p.stT = rr(0.65, 1.15);
        recordGateTap(p.x, p.y, p.z);
        return _setStepRes(0, 2, true, 0);
      }
      const spd = 1.44;
      p.x += (dx / dist) * Math.min(dist, spd * dt);
      p.z += (dz / dist) * Math.min(dist, spd * dt);
      p.yaw = stepDampedYaw(p.yaw, Math.atan2(-dz, dx), dt, 7.5, 5.4);
      return _setStepRes(1.0, 0, true, 0);
    }

    if (st === 'tap_exit_gate') {
      p.stT -= dt;
      p.surfaceKind = isCurb ? 'curb_stop' : 'halte_deck';
      p.surfaceId = _deckSurfaceId(p.deckId);
      p.waitReason = 'Tapping out at turnstile';
      if (p.stT <= 0) {
        _beginExitRamp(p);
      }
      return _setStepRes(0, 2, true, 0);
    }

    return null;
  }

  function gIsEvac(p) {
    return p.goalCode === GOAL_EVACUATE || p.goalCode === 'evacuate';
  }

  function _enterSkydeck(p) {
    const spots = skySpotsByDeck.get(p.deckId);
    if (spots && spots.length) {
      const sp = spots[Math.floor(R() * spots.length)];
      p.tx = sp.x;
      p.tz = sp.z;
      p.y = sp.y ?? p.y;
      p.skyLookX = sp.lookX;
      p.skyLookZ = sp.lookZ;
      p.surfaceKind = 'halte_deck';
      p.surfaceId = _deckSurfaceId(p.deckId);
      p.waitReason = 'Walking to skydeck';
      p.st = 'to_skydeck';
      p.stT = 12.0;
    } else {
      _beginExitRamp(p);
    }
  }

  function _shouldAlightAtDeck(p, curDeck, door) {
    /* Exact destination halte match */
    if (p.tjDestDeckId >= 0 && curDeck === p.tjDestDeckId) return true;
    /* No specific destination set (free-roam or unit test): alight at first different halte */
    if (p.tjDestDeckId < 0 && (!Number.isFinite(p.goalX) || !Number.isFinite(p.goalZ))) return true;
    /* Close enough to real destination POI (<= 220 m walk from halte) */
    if (Number.isFinite(p.goalX) && Number.isFinite(p.goalZ)) {
      const dGoal = Math.hypot(door.x - p.goalX, door.z - p.goalZ);
      if (dGoal <= 220) return true;
      /* If bus already passed 3+ stops without getting closer, alight here to transfer/walk */
      if ((p.tjStopsPassed || 0) >= 3) return true;
    }
    return false;
  }

  function placeQueuedCommuterOnDeck(p, deckId, door) {
    if (!p || !door) return false;
    p.deckId = deckId;
    p.onDeck = true;
    p.doorRef = door;
    const plan = p.transitPlan;
    const plannedAlight = (plan && Number.isFinite(plan.alightDeckId) && plan.alightDeckId >= 0 && plan.alightDeckId !== deckId && _isDeckUsable(plan.alightDeckId))
      ? plan.alightDeckId
      : -1;
    p.tjDestDeckId = plannedAlight >= 0 ? plannedAlight : _resolveDestDeck(deckId, p.goalX, p.goalZ);
    p.tjQueueRank = _computeQueuePositionInto(door, deckId, p.id, _qPosTmp);
    p.x = _qPosTmp[0]; p.z = _qPosTmp[1]; p.y = door.y;
    p.tx = _qPosTmp[0]; p.tz = _qPosTmp[1];
    p.yaw = Math.atan2(-door.outZ, door.outX);
    p._tjWaitSec = 0;
    p.tjWaitStartedT = _currentLedgerSimT();
    p._tjFullBusId = -1;
    p._tjSkipBusId = -1;
    p._tjSkipBusUntilT = 0;
    p._tjLastBoardBusId = -1;
    const isCurb = curbDecks.has(deckId);
    p.surfaceKind = isCurb ? 'curb_stop' : 'halte_deck';
    p.surfaceId = _deckSurfaceId(deckId);
    p.waitReason = isCurb ? 'Waiting for bus' : 'Waiting for TransJakarta';
    p.st = 'queue_door';
    p.stT = rr(75, 135);
    p._visSnap = false;
    return true;
  }

  function placeAlightingCommuterFromBus(p, activeEntry) {
    if (!p || !activeEntry || !activeEntry.door || !activeEntry.bus) return false;
    const dr = activeEntry.door;
    const busId = activeEntry.bus.id;
    pendingAlightByBus.set(busId, (pendingAlightByBus.get(busId) || 0) + 1);
    txMgr.beginBusAlight(busId, p.id);
    stats.alightings++;
    p.tjBusId = busId;
    p.deckId = dr.deckId;
    p.onDeck = true;
    p.tjQueueRank = -1;
    p.transitPlan = null;
    p.x = dr.x + dr.outX * 0.95;
    p.z = dr.z + dr.outZ * 0.95;
    p.y = dr.y;
    p._alightDoorX = dr.x;
    p._alightDoorZ = dr.z;
    p.yaw = Math.atan2(dr.outZ, -dr.outX);
    const gates = gatesByDeck.get(dr.deckId);
    const gt = gates && gates.length ? gates[Math.floor(R() * gates.length)] : null;
    p.tx = gt ? (gt.x + (gt.tx || 0) * 0.55) : (dr.x - dr.outX * 1.8);
    p.tz = gt ? (gt.z + (gt.tz || 0) * 0.55) : (dr.z - dr.outZ * 1.8);
    p.surfaceKind = curbDecks.has(dr.deckId) ? 'curb_stop' : 'halte_deck';
    p.surfaceId = _deckSurfaceId(dr.deckId);
    p.waitReason = 'Alighting from bus';
    p.st = 'alight_bus';
    p.stT = 9.0;
    p._visSnap = false;
    return true;
  }

  /**
   * Hydrate a promoted persistent `LOC_TRANSIT_TJ` ledger citizen directly into a nearby halte / curb bus stop
   * queue (or alighting from a live dwelling bus) so regional halts & stops stay authentically populated
   * across camera jumps with 100% ledger conservation (zero decorative fake NPCs!).
   */
  function hydrateTransitCommuter(p, maxDist = 85, roll01 = 0.5, isInInnerView = null) {
    refreshHalteRegistry(false);
    const innerViewFn = typeof isInInnerView === 'function' ? isInInnerView : null;
    const innerViewAll = isInInnerView === true;
    const cx0 = Math.floor(p.x / DOOR_CELL), cz0 = Math.floor(p.z / DOOR_CELL);
    const cellR = Math.max(1, Math.ceil(maxDist / DOOR_CELL));
    let bestDoor = null, bestDist = maxDist;
    let bestActive = null, bestActiveDist = maxDist;
    for (let gx = cx0 - cellR; gx <= cx0 + cellR; gx++) {
      for (let gz = cz0 - cellR; gz <= cz0 + cellR; gz++) {
        const bucket = doorGrid.get(_doorKey(gx, gz));
        if (!bucket) continue;
        for (let bi = 0; bi < bucket.length; bi++) {
          const d = bucket[bi];
          if (!d || d.deckId < 0 || !_isDeckUsable(d.deckId)) continue;
          const dist = Math.hypot(d.x - p.x, d.z - p.z);
          if (dist >= bestDist && dist >= bestActiveDist) continue;
          const actList = activeDoorByDeck.get(d.deckId);
          if (actList && actList.length && dist < bestActiveDist) {
            bestActiveDist = dist;
            bestActive = actList[0];
          }
          const qLen = doorQueues.get(d)?.length || 0;
          if (qLen < 6 && dist < bestDist) {
            const qx = d.x - (d.outX || 0) * 0.78;
            const qz = d.z - (d.outZ || 0) * 0.78;
            const visibleQueue = innerViewAll || (innerViewFn ? Boolean(innerViewFn(qx, qz)) : false);
            if (visibleQueue && (qLen >= 4 || dist > 45)) continue;
            if (_isDeckOvercrowded(d.deckId)) continue;
            bestDist = dist;
            bestDoor = d;
          }
        }
      }
    }
    if (bestActive && roll01 < 0.35 && bestActive.bus?.dwell > 1.2) {
      if (bestActive.bus.veh && bestActive.bus.veh._macroRiders > 0) bestActive.bus.veh._macroRiders--;
      return placeAlightingCommuterFromBus(p, bestActive);
    }
    if (bestDoor) {
      return placeQueuedCommuterOnDeck(p, bestDoor.deckId, bestDoor);
    }
    return false;
  }

  function _defaultReasonForState(st, isCurbStop) {
    if (st === 'tj_ramp_in') return isCurbStop ? 'Entering bus stop' : 'Entering halte';
    if (st === 'tj_ramp_out') return isCurbStop ? 'Exiting bus stop' : 'Exiting halte';
    if (st === 'to_gate') return 'Walking to turnstile';
    if (st === 'tap_gate') return 'Tapping in at turnstile';
    if (st === 'to_skydeck') return 'Walking to skydeck';
    if (st === 'skydeck_view') return 'Visiting skydeck';
    if (st === 'to_door') return 'Walking to boarding door';
    if (st === 'queue_door') return isCurbStop ? 'Waiting for bus' : 'Waiting for TransJakarta';
    if (st === 'board_bus') return 'Boarding TransJakarta';
    if (st === 'riding_tj') return 'Riding TransJakarta';
    if (st === 'alight_bus') return 'Alighting from bus';
    if (st === 'tap_exit_gate') return 'Tapping out at turnstile';
    return '';
  }

  /**
   * Inspector-facing causal diagnostics for a TransJakarta / curb-stop commuter.
   * `queueRank` is 1-based (`1..queueLen`) when queued, `0` when not in a door queue.
   * Pass a reusable `out` object for zero-allocation queries.
   */
  function getCommuterDiagnostics(p, out = null) {
    if (!p || !_isTjState(p.st)) return null;
    const deckId = Number.isFinite(p.deckId) ? p.deckId : -1;
    const isCurbStop = curbDecks.has(deckId);
    const halteName = deckId >= 0 ? _deckName(deckId) : 'TransJakarta';
    const q = p.doorRef ? doorQueues.get(p.doorRef) : null;
    const queueLen = q ? q.length : 0;
    const qIdx = (q && p.id !== undefined) ? q.indexOf(p.id) : (Number.isFinite(p.tjQueueRank) ? p.tjQueueRank : -1);
    const queueRank = (qIdx >= 0 && queueLen > 0) ? (qIdx + 1) : 0;
    const waitingSec = Math.max(0, Number.isFinite(p._tjWaitSec) ? p._tjWaitSec : 0);

    const isWaitingState = (p.st === 'queue_door' || p.st === 'to_door' || p.st === 'to_gate' || p.st === 'tap_gate' || p.st === 'tj_ramp_in');
    const est = (isWaitingState && deckId >= 0) ? _estimateDeckWaitInto(deckId, p.x, p.z, _waitEstTmp) : null;
    const expectedWaitSec = est ? est.expectedWaitSec : 0;

    let nextAction;
    if (p.st === 'tj_ramp_in') nextAction = p.tjRampStage ? 'Ascend ramp to platform' : (isCurbStop ? 'Walk to bus stop' : 'Walk to halte ramp');
    else if (p.st === 'to_gate') nextAction = 'Walk to turnstile';
    else if (p.st === 'tap_gate') nextAction = 'Tap card to enter';
    else if (p.st === 'to_skydeck') nextAction = 'Walk to skydeck';
    else if (p.st === 'skydeck_view') nextAction = 'Exit after viewing';
    else if (p.st === 'to_door') nextAction = 'Join boarding queue';
    else if (p.st === 'queue_door') {
      if (est?.hasActiveBus) nextAction = 'Board dwelling bus';
      else if (est?.hasApproachingBus) nextAction = 'Wait for approaching bus';
      else nextAction = 'Wait for next bus';
    } else if (p.st === 'board_bus') nextAction = 'Step inside bus';
    else if (p.st === 'riding_tj') {
      nextAction = (Number.isFinite(p.tjDestDeckId) && p.tjDestDeckId >= 0)
        ? `Alight at ${_deckName(p.tjDestDeckId)}`
        : 'Alight at destination halte';
    } else if (p.st === 'alight_bus') nextAction = noGateDecks.has(deckId) ? 'Exit to sidewalk' : 'Walk to exit turnstile';
    else if (p.st === 'tap_exit_gate') nextAction = 'Tap card to exit';
    else nextAction = 'Descend ramp to sidewalk';

    const reason = (typeof p.waitReason === 'string' && p.waitReason) ? p.waitReason : _defaultReasonForState(p.st, isCurbStop);
    const res = out || {};
    res.state = p.st;
    res.halteName = halteName;
    res.deckId = deckId;
    res.isCurbStop = isCurbStop;
    res.queueRank = queueRank;
    res.queueLen = queueLen;
    res.waitingSec = waitingSec;
    res.expectedWaitSec = expectedWaitSec;
    res.nextAction = nextAction;
    res.reason = reason;
    return res;
  }

  const controller = {
    spawnAttendants,
    beginFrame,
    stepHalteNpc,
    tryEnterHalteFromSidewalk,
    findBestTransitPlan,
    getCommuterDiagnostics,
    hydrateTransitCommuter,
    findHalteSeat,
    refreshHalteRegistry,
    placeQueuedCommuterOnDeck,
    placeAlightingCommuterFromBus,
    rampByDeck,
    rampsByDeck,
    doorsByDeck,
    gatesByDeck,
    skySpotsByDeck,
    deckCentroid,
    activeDoorByDeck,
    doorQueues,
    lastBusSeenByDeck,
    avgHeadwayByDeck,
    stats,
    txMgr,
  };
  if (ctx) {
    ctx.tjNpcCtrl = controller;
    if (ctx.worldStore) ctx.worldStore.tjNpcCtrl = controller;
    if (typeof ctx.citizenLedger?.setTransitPlanner === 'function') {
      ctx.citizenLedger.setTransitPlanner((ox, oz, gx, gz, maxWalk) => findBestTransitPlan(ox, oz, gx, gz, maxWalk, _macroPlanTmp));
    }
  }
  return controller;
}
