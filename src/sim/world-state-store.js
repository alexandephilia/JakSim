/**
 * JakSim Unified Living World — Authoritative World State Store & Atomic Transaction Ledger
 *
 * Single source of truth for:
 *   1. Typed 32-bit Entity Handles (`((typeTag & 0xF) << 28) | (index & 0x0FFFFFFF)`) across all
 *      10 simulation domains (Buildings, Seats, Interactions, Parking Bays, Portals, Vehicles,
 *      Citizens, Animals, Transit Services, Procedural Events).
 *   2. Zero-GC SoA `ResourceReservationLedger` enforcing atomic, idempotent
 *      `reserve -> approach -> commit -> release / cancel / expire / invalidateEntity` semantics
 *      across multi-capacity resources (seats, dining tables, guard posts, counters, ojol bays,
 *      parking bays, Mikrotrans/bus/train manifests, building floor zones).
 *   3. Authoritative Failure & Diagnostic Telemetry (reason-code counters + ring buffer for
 *      the dev-only Living World Intelligence Inspector).
 *
 * Hard Invariants:
 *   - Zero `Math.random()`, zero per-tick object allocations in reserve/commit/release/sweep.
 *   - Double-reservation / over-capacity commit is mathematically impossible.
 *   - Destroying or closing an entity atomically invalidates active/reserved leases and returns
 *     affected agent handles for immediate causal replanning.
 */

/* ── 1. Unified 32-bit Entity Handle Space ────────────────────────────────────────── */
export const ENTITY_NONE        = 0;
export const TYPE_BUILDING      = 1;
export const TYPE_SEAT          = 2;
export const TYPE_INTERACTION   = 3;
export const TYPE_PARKING_BAY   = 4;
export const TYPE_PORTAL        = 5;
export const TYPE_VEHICLE       = 6;
export const TYPE_CITIZEN       = 7;
export const TYPE_ANIMAL        = 8;
export const TYPE_TRANSIT       = 9;
export const TYPE_EVENT         = 10;

export const ENTITY_TYPE_NAMES = [
  'none', 'building', 'seat', 'interaction', 'parking_bay',
  'portal', 'vehicle', 'citizen', 'animal', 'transit', 'event',
];

export const HANDLE_INDEX_MASK = 0x0FFFFFFF;

export function makeEntityHandle(typeTag, index) {
  if (index < 0 || index > HANDLE_INDEX_MASK) return ENTITY_NONE;
  return (((typeTag & 0xF) << 28) | (index & HANDLE_INDEX_MASK)) >>> 0;
}

export function getEntityType(handle) {
  return (handle >>> 28) & 0xF;
}

export function getEntityIndex(handle) {
  return handle & HANDLE_INDEX_MASK;
}

export function formatEntityHandle(handle) {
  if (!handle) return 'none';
  const t = getEntityType(handle);
  const idx = getEntityIndex(handle);
  return `${ENTITY_TYPE_NAMES[t] || 'unk'}#${idx}`;
}

/* ── 2. Supported Semantic Action Bitmasks & Access Restrictions ──────────────────── */
export const ACT_NONE           = 0;
export const ACT_SLEEP          = 1 << 0;
export const ACT_WORK           = 1 << 1;
export const ACT_STUDY          = 1 << 2;
export const ACT_DINE           = 1 << 3;
export const ACT_ORDER          = 1 << 4;
export const ACT_SHOP           = 1 << 5;
export const ACT_PRAY           = 1 << 6;
export const ACT_HOTEL_STAY     = 1 << 7;
export const ACT_HOTEL_CHECKIN  = 1 << 8;
export const ACT_GUARD          = 1 << 9;
export const ACT_PARK           = 1 << 10;
export const ACT_BOARD          = 1 << 11;
export const ACT_SHELTER        = 1 << 12;
export const ACT_REST           = 1 << 13;
export const ACT_ATM            = 1 << 14;
export const ACT_DELIVER        = 1 << 15;
export const ACT_LEISURE        = 1 << 16;

export const ACCESS_PUBLIC        = 1 << 0;
export const ACCESS_RESIDENT_ONLY = 1 << 1;
export const ACCESS_EMPLOYEE_ONLY = 1 << 2;
export const ACCESS_STUDENT_ONLY  = 1 << 3;
export const ACCESS_GUEST_ONLY    = 1 << 4;
export const ACCESS_STAFF_DUTY    = 1 << 5;

/* ── 3. Building 4-Zone Authoritative Occupancy Constants ─────────────────────────── */
export const BLDG_ZONE_GROUND_PUBLIC  = 0; // Lobby, retail, F&B, IGD, public hall
export const BLDG_ZONE_MID_WORK_STUDY = 1; // Office floors, classrooms, wards
export const BLDG_ZONE_UPPER_RES_GUEST = 2; // Residential homes, apartments, hotel guest rooms
export const BLDG_ZONE_STAFF_DUTY     = 3; // On-duty employees, concierge, security, kitchen
export const BLDG_ZONE_COUNT          = 4;

/* ── 4. Reservation States & Failure/Cancel Reason Codes ──────────────────────────── */
export const RES_FREE        = 0;
export const RES_RESERVED    = 1;
export const RES_APPROACHING = 2;
export const RES_COMMITTED   = 3;

export const REASON_OK               = 0;
export const REASON_CAPACITY_FULL    = 1;
export const REASON_CLOSED_HOURS     = 2;
export const REASON_BLACKOUT         = 3;
export const REASON_DAMAGED          = 4;
export const REASON_UNREACHABLE      = 5;
export const REASON_LEASE_EXPIRED    = 6;
export const REASON_DISASTER_ABORT   = 7;
export const REASON_ACCESS_DENIED    = 8;
export const REASON_POOL_EXHAUSTED   = 9;
export const REASON_DUPLICATE_AGENT  = 10;
export const REASON_INVALID_TX       = 11;
export const REASON_OWNER_CANCELLED  = 12;
export const REASON_COUNT            = 16;

export const REASON_NAMES = [
  'OK', 'CAPACITY_FULL', 'CLOSED_HOURS', 'BLACKOUT', 'DAMAGED',
  'UNREACHABLE', 'LEASE_EXPIRED', 'DISASTER_ABORT', 'ACCESS_DENIED',
  'POOL_EXHAUSTED', 'DUPLICATE_AGENT', 'INVALID_TX', 'OWNER_CANCELLED',
  'RESERVED_13', 'RESERVED_14', 'RESERVED_15',
];

/* ── 5. Zero-GC Atomic ResourceReservationLedger ──────────────────────────────────── */
export class ResourceReservationLedger {
  constructor(opts = {}) {
    const maxLeases = Math.max(1024, opts.maxLeases || 65536);
    this.maxLeases = maxLeases;

    /* Per-lease flat SoA */
    this.entityHandle = new Uint32Array(maxLeases);
    this.agentHandle  = new Uint32Array(maxLeases);
    this.actionCode   = new Uint32Array(maxLeases);
    this.state        = new Uint8Array(maxLeases);
    this.generation   = new Uint16Array(maxLeases);
    this.createdAt    = new Float32Array(maxLeases);
    this.expiresAt    = new Float32Array(maxLeases);
    this.nextForEntity = new Int32Array(maxLeases).fill(-1);
    this.prevForEntity = new Int32Array(maxLeases).fill(-1);

    /* Free stack */
    this._freeStack = new Int32Array(maxLeases);
    for (let i = 0; i < maxLeases; i++) this._freeStack[i] = maxLeases - 1 - i;
    this._freeTop = maxLeases;

    /* Per-resource head + slot counts keyed by uint32 EntityHandle */
    this._entityHeads = new Map();     // entityHandle -> head leaseIdx
    this._entityCounts = new Map();    // entityHandle -> packed (reserved << 16) | active
    this._entityCaps = new Map();      // entityHandle -> explicit capacity override
    this._agentActiveTx = new Map();   // agentHandle -> head txPack (most agents hold 1 active lease)

    /* Counters & Failure Ring Buffer (64 entries, zero alloc) */
    this.activeLeaseCount = 0;
    this.committedCount = 0;
    this.totalReserved = 0;
    this.totalCommitted = 0;
    this.totalReleased = 0;
    this.totalCancelled = 0;
    this.totalExpired = 0;
    this.reasonCounts = new Uint32Array(REASON_COUNT);
    this._failRingSize = 64;
    this._failRingCursor = 0;
    this._failRingEntity = new Uint32Array(64);
    this._failRingAgent  = new Uint32Array(64);
    this._failRingReason = new Uint8Array(64);
    this._failRingTime   = new Float32Array(64);
    this._evictedScratch = [];
  }

  _packTxId(slotIdx) {
    return (((this.generation[slotIdx] & 0xFFFF) * 0x10000) + (slotIdx & 0xFFFF)) + 1;
  }

  _unpackSlot(txId) {
    if (!txId || txId < 1) return -1;
    const raw = txId - 1;
    const slotIdx = raw & 0xFFFF;
    const gen = (raw >>> 16) & 0xFFFF;
    if (slotIdx >= this.maxLeases) return -1;
    if (this.state[slotIdx] === RES_FREE) return -1;
    if ((this.generation[slotIdx] & 0xFFFF) !== gen) return -1;
    return slotIdx;
  }

  _recordReason(reasonCode, entityHandle, agentHandle, simT) {
    const r = (reasonCode >= 0 && reasonCode < REASON_COUNT) ? reasonCode : REASON_INVALID_TX;
    this.reasonCounts[r]++;
    if (r !== REASON_OK) {
      const i = this._failRingCursor & 63;
      this._failRingEntity[i] = entityHandle >>> 0;
      this._failRingAgent[i] = agentHandle >>> 0;
      this._failRingReason[i] = r;
      this._failRingTime[i] = simT;
      this._failRingCursor = (this._failRingCursor + 1) >>> 0;
    }
  }

  setCapacity(entityHandle, capacity) {
    this._entityCaps.set(entityHandle >>> 0, Math.max(0, capacity | 0));
  }

  getResourceCounts(entityHandle) {
    const packed = this._entityCounts.get(entityHandle >>> 0) || 0;
    return {
      reserved: (packed >>> 16) & 0xFFFF,
      committed: packed & 0xFFFF,
      total: ((packed >>> 16) & 0xFFFF) + (packed & 0xFFFF),
    };
  }

  hasCapacity(entityHandle, defaultCapacity = 1) {
    const h = entityHandle >>> 0;
    const cap = this._entityCaps.has(h) ? this._entityCaps.get(h) : defaultCapacity;
    const packed = this._entityCounts.get(h) || 0;
    const total = ((packed >>> 16) & 0xFFFF) + (packed & 0xFFFF);
    return total < cap;
  }

  /**
   * Atomically reserve 1 slot on `entityHandle` for `agentHandle`.
   * Returns `txId > 0` on success, or `0` on rejection (recording failure reason).
   */
  reserve(entityHandle, agentHandle, actionCode = ACT_NONE, capacity = 1, leaseSec = 45, simT = 0) {
    const eh = entityHandle >>> 0;
    const ah = agentHandle >>> 0;
    if (!eh || !ah) {
      this._recordReason(REASON_INVALID_TX, eh, ah, simT);
      return 0;
    }
    const effCap = this._entityCaps.has(eh) ? this._entityCaps.get(eh) : Math.max(1, capacity | 0);
    const packed = this._entityCounts.get(eh) || 0;
    const resC = (packed >>> 16) & 0xFFFF;
    const actC = packed & 0xFFFF;

    /* Idempotency & duplicate-agent protection on the exact same resource */
    let cur = this._entityHeads.get(eh);
    while (cur !== undefined && cur >= 0) {
      if (this.agentHandle[cur] === ah) {
        this.expiresAt[cur] = simT + Math.max(2, leaseSec);
        return this._packTxId(cur);
      }
      cur = this.nextForEntity[cur];
    }

    if (resC + actC >= effCap) {
      this._recordReason(REASON_CAPACITY_FULL, eh, ah, simT);
      return 0;
    }
    if (this._freeTop <= 0) {
      this._recordReason(REASON_POOL_EXHAUSTED, eh, ah, simT);
      return 0;
    }

    const slot = this._freeStack[--this._freeTop];
    this.generation[slot] = (this.generation[slot] + 1) & 0xFFFF;
    if (this.generation[slot] === 0) this.generation[slot] = 1;
    this.entityHandle[slot] = eh;
    this.agentHandle[slot] = ah;
    this.actionCode[slot] = actionCode >>> 0;
    this.state[slot] = RES_RESERVED;
    this.createdAt[slot] = simT;
    this.expiresAt[slot] = simT + Math.max(2, leaseSec);

    /* Link at head of entity chain */
    const prevHead = this._entityHeads.get(eh);
    this.prevForEntity[slot] = -1;
    this.nextForEntity[slot] = prevHead !== undefined ? prevHead : -1;
    if (prevHead !== undefined && prevHead >= 0) this.prevForEntity[prevHead] = slot;
    this._entityHeads.set(eh, slot);

    this._entityCounts.set(eh, (((resC + 1) & 0xFFFF) << 16) | (actC & 0xFFFF));
    this.activeLeaseCount++;
    this.totalReserved++;
    this._recordReason(REASON_OK, eh, ah, simT);
    const txId = this._packTxId(slot);
    this._agentActiveTx.set(ah, txId);
    return txId;
  }

  approach(txId, extendSec = 30, simT = 0) {
    const slot = this._unpackSlot(txId);
    if (slot < 0) return false;
    if (this.state[slot] === RES_RESERVED) {
      this.state[slot] = RES_APPROACHING;
    }
    if (extendSec > 0) this.expiresAt[slot] = Math.max(this.expiresAt[slot], simT + extendSec);
    return true;
  }

  isHeld(txId) {
    const slot = this._unpackSlot(txId);
    if (slot < 0) return false;
    const st = this.state[slot];
    return st === RES_RESERVED || st === RES_APPROACHING || st === RES_COMMITTED;
  }

  commit(txId, simT = 0, staySec = 3600) {
    const slot = this._unpackSlot(txId);
    if (slot < 0) {
      this._recordReason(REASON_INVALID_TX, 0, 0, simT);
      return false;
    }
    if (this.state[slot] === RES_COMMITTED) {
      if (staySec === Infinity) this.expiresAt[slot] = Infinity;
      else if (staySec > 0) this.expiresAt[slot] = simT + staySec;
      return true;
    }
    const eh = this.entityHandle[slot];
    const packed = this._entityCounts.get(eh) || 0;
    const resC = Math.max(0, ((packed >>> 16) & 0xFFFF) - 1);
    const actC = (packed & 0xFFFF) + 1;
    this._entityCounts.set(eh, ((resC & 0xFFFF) << 16) | (actC & 0xFFFF));
    this.state[slot] = RES_COMMITTED;
    this.expiresAt[slot] = staySec === Infinity ? Infinity : (staySec > 0 ? (simT + staySec) : (simT + 1800));
    this.committedCount++;
    this.totalCommitted++;
    return true;
  }

  _unlinkSlot(slot) {
    const eh = this.entityHandle[slot];
    const ah = this.agentHandle[slot];
    const st = this.state[slot];
    const prev = this.prevForEntity[slot];
    const next = this.nextForEntity[slot];
    if (prev >= 0) this.nextForEntity[prev] = next;
    else if (next >= 0) this._entityHeads.set(eh, next);
    else this._entityHeads.delete(eh);
    if (next >= 0) this.prevForEntity[next] = prev;
    this.prevForEntity[slot] = -1;
    this.nextForEntity[slot] = -1;

    const packed = this._entityCounts.get(eh) || 0;
    let resC = (packed >>> 16) & 0xFFFF;
    let actC = packed & 0xFFFF;
    if (st === RES_COMMITTED) {
      actC = Math.max(0, actC - 1);
      this.committedCount = Math.max(0, this.committedCount - 1);
    } else if (st === RES_RESERVED || st === RES_APPROACHING) {
      resC = Math.max(0, resC - 1);
    }
    if (resC === 0 && actC === 0) this._entityCounts.delete(eh);
    else this._entityCounts.set(eh, ((resC & 0xFFFF) << 16) | (actC & 0xFFFF));

    if (this._agentActiveTx.get(ah) === this._packTxId(slot)) {
      this._agentActiveTx.delete(ah);
    }

    this.state[slot] = RES_FREE;
    this.entityHandle[slot] = 0;
    this.agentHandle[slot] = 0;
    this.actionCode[slot] = 0;
    this.activeLeaseCount = Math.max(0, this.activeLeaseCount - 1);
    this._freeStack[this._freeTop++] = slot;
  }

  release(txId, simT = 0) {
    const slot = this._unpackSlot(txId);
    if (slot < 0) return false;
    this._unlinkSlot(slot);
    this.totalReleased++;
    return true;
  }

  cancel(txId, reasonCode = REASON_OWNER_CANCELLED, simT = 0) {
    const slot = this._unpackSlot(txId);
    if (slot < 0) return false;
    const eh = this.entityHandle[slot];
    const ah = this.agentHandle[slot];
    this._unlinkSlot(slot);
    this.totalCancelled++;
    this._recordReason(reasonCode, eh, ah, simT);
    return true;
  }

  /**
   * Atomically evict every active/reserved lease on a damaged, closed, or evacuated entity.
   * Returns a reused scratch array of evicted `agentHandle`s for immediate causal replanning.
   */
  invalidateEntity(entityHandle, reasonCode = REASON_DAMAGED, simT = 0) {
    const eh = entityHandle >>> 0;
    const out = this._evictedScratch;
    out.length = 0;
    let cur = this._entityHeads.get(eh);
    while (cur !== undefined && cur >= 0) {
      const nxt = this.nextForEntity[cur];
      const ah = this.agentHandle[cur];
      if (ah) out.push(ah);
      this._unlinkSlot(cur);
      this.totalCancelled++;
      this._recordReason(reasonCode, eh, ah, simT);
      cur = nxt;
    }
    return out;
  }

  /**
   * Bounded O(budget) lease expiry sweeper (runs incrementally at low cadence, zero full-pool stall).
   */
  sweepExpired(simT, maxCheck = 256) {
    if (this.activeLeaseCount === 0) return 0;
    let expired = 0;
    const cap = this.maxLeases;
    let cursor = this._sweepCursor || 0;
    for (let k = 0; k < maxCheck; k++) {
      const slot = cursor;
      cursor = (cursor + 1 >= cap) ? 0 : cursor + 1;
      const st = this.state[slot];
      if (st === RES_FREE) continue;
      if (simT >= this.expiresAt[slot]) {
        const eh = this.entityHandle[slot];
        const ah = this.agentHandle[slot];
        this._unlinkSlot(slot);
        this.totalExpired++;
        this._recordReason(REASON_LEASE_EXPIRED, eh, ah, simT);
        expired++;
      }
    }
    this._sweepCursor = cursor;
    return expired;
  }

  getAgentLease(agentHandle) {
    const txId = this._agentActiveTx.get(agentHandle >>> 0) || 0;
    const slot = this._unpackSlot(txId);
    if (slot < 0) return null;
    return {
      txId,
      entityHandle: this.entityHandle[slot],
      actionCode: this.actionCode[slot],
      state: this.state[slot],
      createdAt: this.createdAt[slot],
      expiresAt: this.expiresAt[slot],
    };
  }

  getStats() {
    return this.getSnapshot();
  }

  getSnapshot() {
    const recentFailures = [];
    const n = Math.min(16, this._failRingCursor);
    for (let i = 0; i < n; i++) {
      const idx = (this._failRingCursor - 1 - i) & 63;
      recentFailures.push({
        entity: formatEntityHandle(this._failRingEntity[idx]),
        agent: formatEntityHandle(this._failRingAgent[idx]),
        reason: REASON_NAMES[this._failRingReason[idx]] || 'UNKNOWN',
        t: +this._failRingTime[idx].toFixed(1),
      });
    }
    const reasonSummary = {};
    for (let r = 1; r < REASON_COUNT; r++) {
      if (this.reasonCounts[r] > 0) reasonSummary[REASON_NAMES[r]] = this.reasonCounts[r];
    }
    return {
      activeLeases: this.activeLeaseCount,
      committed: this.committedCount,
      totalReserved: this.totalReserved,
      totalCommitted: this.totalCommitted,
      totalReleased: this.totalReleased,
      totalCancelled: this.totalCancelled,
      totalExpired: this.totalExpired,
      trackedEntities: this._entityCounts.size,
      reasons: reasonSummary,
      recentFailures,
    };
  }
}

/* ── 6. Unified Living World State Store Container ────────────────────────────────── */
export function createWorldStateStore(opts = {}) {
  const reservations = new ResourceReservationLedger(opts);
  const store = {
    reservations,
    citizens: null,
    households: null,
    vehicles: null,
    animals: null,
    buildings: null,     // CITY_INTEL
    trips: null,         // tripTransactionManager
    events: null,        // CitywideProceduralEventDirector
    worldContext: null,
    /* Authoritative cross-system audit & conservation verification */
    getAuditSnapshot() {
      const cit = store.citizens?.getStats?.() || null;
      const veh = store.vehicles?.getStats?.() || null;
      const ani = store.animals?.getStats?.() || null;
      const ev = store.events?.getAuditSnapshot?.() || null;
      const tx = store.trips?.getStats?.() || null;
      const res = reservations.getSnapshot();
      const popDelta = cit ? (cit.totalCitizens - (cit.indoorCount + cit.inTripCount + cit.casualtyCount)) : 0;
      const vehDelta = veh ? (veh.totalVehicles - (veh.parkedCount + veh.drivingMesoCount + veh.drivingMicroCount + veh.wreckedCount)) : 0;
      return {
        citizens: cit,
        vehicles: veh,
        animals: ani,
        events: ev,
        trips: tx,
        reservations: res,
        popConservationDelta: popDelta,
        vehConservationDelta: vehDelta,
      };
    },
  };
  return store;
}
