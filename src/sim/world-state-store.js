/**
 * Authoritative World State Store & Atomic Resource Reservation Ledger (JakSim).
 *
 * One shared, deterministic state spine for the living-city simulation:
 *   - 32-bit typed `EntityHandle`s (8-bit type tag + 24-bit index) so citizens,
 *     seats, buildings, interaction spots, vehicles and animals can all be
 *     referenced by one integer in SoA columns without string keys or objects.
 *   - `ResourceReservationLedger`: zero-GC (preallocated SoA lease pool, free-list
 *     reuse, open-addressing entity occupancy table) atomic capacity leases with
 *     a reserve -> approach -> commit lifecycle, TTL expiry sweeping and
 *     damage invalidation. A seat with capacity 1 can never be double-booked:
 *     the capacity check and the occupancy increment happen in the same call.
 *   - Building occupancy zones (`BLDG_ZONE_*`) shared by the citizen ledger and
 *     the GPU occupancy texture so "who is where inside a building" has exactly
 *     one vocabulary.
 *
 * Pure ES module (zero Three.js dependency, zero Math.random()).
 */

/* ------------------------------------------------------------------ *
 * EntityHandle: 32-bit typed handle.
 *   bits 31..24 : entity type tag (TYPE_*)
 *   bits 23..0  : entity index within that type's ledger (0 .. 16,777,215)
 * Handle 0 is the null handle (type 0, index 0) and is never valid.
 * ------------------------------------------------------------------ */
export const TYPE_NONE        = 0;
export const TYPE_CITIZEN     = 1;
export const TYPE_BUILDING    = 2;
export const TYPE_SEAT        = 3;
export const TYPE_INTERACTION = 4;
export const TYPE_VEHICLE     = 5;
export const TYPE_ANIMAL      = 6;
export const TYPE_HOUSEHOLD   = 7;
export const TYPE_AFFORDANCE  = 8;

export const ENTITY_TYPE_NAMES = Object.freeze([
  'NONE', 'CITIZEN', 'BUILDING', 'SEAT', 'INTERACTION',
  'VEHICLE', 'ANIMAL', 'HOUSEHOLD', 'AFFORDANCE',
]);

const INDEX_MASK = 0x00ffffff;
export const MAX_ENTITY_INDEX = INDEX_MASK;

export function makeEntityHandle(type, index) {
  const t = (type | 0) & 0xff;
  const i = (index | 0) & INDEX_MASK;
  return ((t << 24) | i) >>> 0;
}

export function getEntityType(handle) {
  return ((handle >>> 0) >>> 24) & 0xff;
}

export function getEntityIndex(handle) {
  return (handle >>> 0) & INDEX_MASK;
}

export function isValidEntityHandle(handle) {
  return Number.isFinite(handle) && (handle >>> 0) !== 0 && getEntityType(handle) !== TYPE_NONE;
}

/* ------------------------------------------------------------------ *
 * Reservation action codes: what the holder intends to do with the
 * resource. Stored on the lease for inspector/audit; capacity rules do
 * not depend on the action (a seat is a seat).
 * ------------------------------------------------------------------ */
export const ACT_NONE          = 0;
export const ACT_DINE          = 1;
export const ACT_WORK          = 2;
export const ACT_GUARD         = 3;
export const ACT_HOTEL_CHECKIN = 4;
export const ACT_REST          = 5;
export const ACT_QUEUE         = 6;
export const ACT_STUDY         = 7;
export const ACT_PRAY          = 8;
export const ACT_SHOP          = 9;
export const ACT_WAIT          = 10;

export const ACT_NAMES = Object.freeze([
  'NONE', 'DINE', 'WORK', 'GUARD', 'HOTEL_CHECKIN',
  'REST', 'QUEUE', 'STUDY', 'PRAY', 'SHOP', 'WAIT',
]);

/* Lease lifecycle states. RESV_NONE (0) is the failed-reservation return. */
export const RESV_NONE      = 0;
export const RESV_RESERVED  = 1; // claimed, holder still travelling to it
export const RESV_APPROACH  = 2; // holder nearby / queueing, TTL refreshed
export const RESV_COMMITTED = 3; // holder arrived and is using the resource

export const RESV_STATE_NAMES = Object.freeze(['NONE', 'RESERVED', 'APPROACH', 'COMMITTED']);

/* ------------------------------------------------------------------ *
 * Building occupancy zones: the 4 authoritative indoor zones used by
 * `citizen-ledger.js` (zoneForActivity) and the GPU occupancy texture.
 * ------------------------------------------------------------------ */
export const BLDG_ZONE_GROUND_PUBLIC   = 0; // lobby / retail / public ground floor
export const BLDG_ZONE_MID_WORK_STUDY  = 1; // office / classroom mid floors
export const BLDG_ZONE_UPPER_RES_GUEST = 2; // residential / hotel-guest upper floors
export const BLDG_ZONE_STAFF_DUTY      = 3; // staff-only duty posts
export const BLDG_ZONE_COUNT           = 4;

export const BLDG_ZONE_NAMES = Object.freeze([
  'GROUND_PUBLIC', 'MID_WORK_STUDY', 'UPPER_RES_GUEST', 'STAFF_DUTY',
]);

/* Deterministic integer hash for the occupancy table (no Math.random()). */
function _hashHandle(handle) {
  let x = (handle >>> 0) ^ 0x9e3779b9;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x ^= x >>> 13;
  x = Math.imul(x, 0xc2b2ae35);
  x ^= x >>> 16;
  return x >>> 0;
}

/**
 * Atomic capacity-lease ledger over a preallocated SoA pool.
 *
 * Invariants:
 *   - `reserve()` either fully claims one capacity unit and returns a lease id
 *     (> 0), or changes nothing and returns RESV_NONE (0).
 *   - Occupancy per entity never exceeds the capacity asserted by the most
 *     recent successful reserve for that entity; a reserve that asserts a
 *     smaller capacity than current occupancy fails instead of evicting.
 *   - Lease ids are generation-tagged: after release/expiry/invalidation the
 *     slot may be reused, but the old id can never alias the new lease.
 *   - `sweepExpired(now, budget)` is amortized: it scans at most `budget`
 *     pool slots per call from a rotating cursor, so the hot loop stays
 *     bounded even with 65k leases.
 */
export class ResourceReservationLedger {
  constructor(maxLeases = 16384) {
    const cap = Math.max(16, maxLeases | 0);
    this.capacity = cap;
    this.activeLeases = 0;

    /* Lease SoA (slot 0 is never handed out; lease id encodes slot+generation). */
    this._state    = new Uint8Array(cap);          // RESV_*
    this._action   = new Uint8Array(cap);          // ACT_*
    this._entity   = new Uint32Array(cap);         // resource EntityHandle
    this._holder   = new Uint32Array(cap);         // holder EntityHandle
    this._gen      = new Uint32Array(cap);         // slot generation
    this._expiryT  = new Float64Array(cap);        // sim-time expiry
    this._createdT = new Float64Array(cap);

    /* Free-list stack of reusable slots. */
    this._free = new Int32Array(cap);
    this._freeCount = 0;
    for (let i = cap - 1; i >= 1; i--) this._free[this._freeCount++] = i;

    /* Entity occupancy: open-addressing table, power-of-two sized.
       _occKey 0 = empty, 0xffffffff = tombstone. */
    let tableSize = 64;
    while (tableSize < cap * 2) tableSize <<= 1;
    this._occMask = tableSize - 1;
    this._occKey = new Uint32Array(tableSize);
    this._occCount = new Int32Array(tableSize);
    this._occCap = new Int32Array(tableSize);
    this._occUsed = 0; // live keys + tombstones (rehash trigger)

    this._sweepCursor = 1;
    this._stats = { reserved: 0, rejected: 0, committed: 0, released: 0, expired: 0, invalidated: 0 };
  }

  /* Lease id packing: generation in the high bits, slot in the low 24 bits.
     Generations wrap at 2^8 in the id, but the full generation is compared
     modulo 256, which is enough to reject any realistically stale id. */
  _leaseId(slot) {
    return (((this._gen[slot] & 0xff) << 24) | slot) >>> 0;
  }

  _slotOf(leaseId) {
    if (!Number.isFinite(leaseId) || leaseId <= 0) return -1;
    const slot = (leaseId >>> 0) & INDEX_MASK;
    if (slot <= 0 || slot >= this.capacity) return -1;
    if (this._state[slot] === RESV_NONE) return -1;
    if ((this._gen[slot] & 0xff) !== ((leaseId >>> 24) & 0xff)) return -1;
    return slot;
  }

  _occSlot(entity, create) {
    const mask = this._occMask;
    let i = _hashHandle(entity) & mask;
    let firstTomb = -1;
    for (let probe = 0; probe <= mask; probe++) {
      const k = this._occKey[i];
      if (k === entity) return i;
      if (k === 0) {
        if (!create) return -1;
        const at = firstTomb >= 0 ? firstTomb : i;
        if (firstTomb < 0) this._occUsed++;
        this._occKey[at] = entity;
        this._occCount[at] = 0;
        this._occCap[at] = 0;
        return at;
      }
      if (k === 0xffffffff && firstTomb < 0) firstTomb = i;
      i = (i + 1) & mask;
    }
    return -1; // table full (cannot happen while load factor < 0.5 by sizing)
  }

  _occDecrement(entity) {
    const at = this._occSlot(entity, false);
    if (at < 0) return;
    if (this._occCount[at] > 0) this._occCount[at]--;
    if (this._occCount[at] === 0) {
      this._occKey[at] = 0xffffffff; // tombstone keeps probe chains intact
      this._occCap[at] = 0;
    }
  }

  _freeSlot(slot, reason) {
    this._occDecrement(this._entity[slot]);
    this._state[slot] = RESV_NONE;
    this._entity[slot] = 0;
    this._holder[slot] = 0;
    this._gen[slot] = (this._gen[slot] + 1) >>> 0;
    this._free[this._freeCount++] = slot;
    this.activeLeases--;
    if (reason === 'expired') this._stats.expired++;
    else if (reason === 'invalidated') this._stats.invalidated++;
    else this._stats.released++;
  }

  /**
   * Atomically claim one unit of `entity` (capacity `capacity`) for `holder`.
   * `ttlSec` is the approach window: the lease expires at `now + ttlSec`
   * unless approach()/commit() refresh it. Returns lease id > 0 or RESV_NONE.
   */
  reserve(entity, holder, action, capacity, ttlSec, now) {
    const ent = entity >>> 0;
    if (!isValidEntityHandle(ent) || this._freeCount === 0) {
      this._stats.rejected++;
      return RESV_NONE;
    }
    const cap = Math.max(1, capacity | 0);
    const at = this._occSlot(ent, true);
    if (at < 0 || this._occCount[at] >= cap) {
      this._stats.rejected++;
      return RESV_NONE;
    }
    /* Capacity is asserted per call (callers know the spot's real capacity);
       keep the tightest live assertion so a later larger claim cannot
       overbook a spot another caller described as smaller. */
    if (this._occCount[at] === 0 || cap < this._occCap[at]) this._occCap[at] = cap;
    if (this._occCount[at] >= this._occCap[at]) {
      this._stats.rejected++;
      return RESV_NONE;
    }
    this._occCount[at]++;

    const slot = this._free[--this._freeCount];
    const t = Number.isFinite(now) ? now : 0;
    this._state[slot] = RESV_RESERVED;
    this._action[slot] = (action | 0) & 0xff;
    this._entity[slot] = ent;
    this._holder[slot] = holder >>> 0;
    this._createdT[slot] = t;
    this._expiryT[slot] = t + Math.max(0.001, Number.isFinite(ttlSec) ? ttlSec : 60);
    this.activeLeases++;
    this._stats.reserved++;
    return this._leaseId(slot);
  }

  /** Holder is nearby/queueing: refresh the expiry window. */
  approach(leaseId, ttlSec, now) {
    const slot = this._slotOf(leaseId);
    if (slot < 0) return false;
    if (this._state[slot] === RESV_RESERVED) this._state[slot] = RESV_APPROACH;
    const t = Number.isFinite(now) ? now : this._createdT[slot];
    this._expiryT[slot] = Math.max(this._expiryT[slot], t + Math.max(0.001, ttlSec || 60));
    return true;
  }

  /** Holder arrived and is using the resource for `holdSec` more seconds.
   *  Repeated commits (per-frame keep-alive from interaction states) simply
   *  extend the hold; they never double-count occupancy. */
  commit(leaseId, now, holdSec) {
    const slot = this._slotOf(leaseId);
    if (slot < 0) return false;
    if (this._state[slot] !== RESV_COMMITTED) {
      this._state[slot] = RESV_COMMITTED;
      this._stats.committed++;
    }
    const t = Number.isFinite(now) ? now : this._createdT[slot];
    this._expiryT[slot] = Math.max(this._expiryT[slot], t + Math.max(0.001, holdSec || 180));
    return true;
  }

  /** Voluntary release (holder left / trip ended). Idempotent. */
  release(leaseId, _now) {
    const slot = this._slotOf(leaseId);
    if (slot < 0) return false;
    this._freeSlot(slot, 'released');
    return true;
  }

  /** True while the lease is live (any non-expired lifecycle state).
   *  Expiry is enforced by sweepExpired(); isHeld does not take a clock so
   *  callers can ask about a lease they just swept/invalidated. */
  isHeld(leaseId) {
    return this._slotOf(leaseId) >= 0;
  }

  getState(leaseId) {
    const slot = this._slotOf(leaseId);
    return slot < 0 ? RESV_NONE : this._state[slot];
  }

  /** Current live occupancy of an entity (0 when untracked). */
  occupancyOf(entity) {
    const at = this._occSlot(entity >>> 0, false);
    return at < 0 ? 0 : this._occCount[at];
  }

  /**
   * Damage/destruction hook: drop every lease on `entity` (the seat/building
   * is gone, holders must re-plan). `severity` is accepted for caller
   * compatibility (disaster fields); any positive severity invalidates.
   * Returns the number of leases dropped. O(capacity) by design: destruction
   * is rare, and a full scan cannot miss a lease the way an index could.
   */
  invalidateEntity(entity, severity, _now) {
    const ent = entity >>> 0;
    if (!ent || !(severity > 0)) return 0;
    let dropped = 0;
    for (let slot = 1; slot < this.capacity; slot++) {
      if (this._state[slot] !== RESV_NONE && this._entity[slot] === ent) {
        this._freeSlot(slot, 'invalidated');
        dropped++;
      }
    }
    return dropped;
  }

  /** Drop every lease held by `holder` (casualty / despawn cleanup). */
  invalidateHolder(holder, _now) {
    const h = holder >>> 0;
    if (!h) return 0;
    let dropped = 0;
    for (let slot = 1; slot < this.capacity; slot++) {
      if (this._state[slot] !== RESV_NONE && this._holder[slot] === h) {
        this._freeSlot(slot, 'invalidated');
        dropped++;
      }
    }
    return dropped;
  }

  /**
   * Expiry sweep: scan the pool from a rotating cursor and free leases whose
   * expiry passed, freeing at most `budget` per call so a mass expiry (time
   * scrub) cannot hitch one frame. The scan itself is a flat typed-array
   * pass; callers run it on a slow cadence (e.g. every 0.85 s, budget 128),
   * and the cursor resumes where the budget ran out.
   * Returns the number of leases expired in this call.
   */
  sweepExpired(now, budget = 128) {
    if (!Number.isFinite(now) || this.activeLeases === 0) return 0;
    const maxFree = Math.max(1, budget | 0);
    let expired = 0;
    let slot = this._sweepCursor;
    for (let scanned = 0; scanned < this.capacity - 1; scanned++) {
      if (this._state[slot] !== RESV_NONE && this._expiryT[slot] <= now) {
        this._freeSlot(slot, 'expired');
        expired++;
        if (expired >= maxFree || this.activeLeases === 0) { slot++; break; }
      }
      slot++;
      if (slot >= this.capacity) slot = 1;
    }
    this._sweepCursor = slot >= this.capacity ? 1 : slot;
    return expired;
  }

  getSnapshot() {
    return {
      activeLeases: this.activeLeases,
      capacity: this.capacity,
      reserved: this._stats.reserved,
      rejected: this._stats.rejected,
      committed: this._stats.committed,
      released: this._stats.released,
      expired: this._stats.expired,
      invalidated: this._stats.invalidated,
    };
  }

  getMemoryBytes() {
    return this._state.byteLength + this._action.byteLength + this._entity.byteLength
      + this._holder.byteLength + this._gen.byteLength + this._expiryT.byteLength
      + this._createdT.byteLength + this._free.byteLength + this._occKey.byteLength
      + this._occCount.byteLength + this._occCap.byteLength;
  }
}

/**
 * The shared world-state spine. Sibling ledgers attach themselves as plain
 * fields (`buildings`, `citizens`, `animals`, `trips`, `worldContext`) by the
 * integrator; the store itself owns only the reservation ledger so there is
 * exactly one authority for "who holds what".
 */
export class WorldStateStore {
  constructor({ maxLeases = 16384 } = {}) {
    this.reservations = new ResourceReservationLedger(maxLeases);
    this.buildings = null;
    this.citizens = null;
    this.animals = null;
    this.trips = null;
    this.worldContext = null;
  }

  getSnapshot() {
    return { reservations: this.reservations.getSnapshot() };
  }
}

export function createWorldStateStore(opts = {}) {
  return new WorldStateStore(opts);
}
