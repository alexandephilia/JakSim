/**
 * Strict Border Conservation Spawner & Lifecycle Ledger (`src/sim/traffic/spawner/border-conservation.js`).
 *
 * Implements the SimCity / Cities: Skylines world conservation law for JakSim:
 *   - Cold-boot warm seeding (`simTick === 0`) and explicit `fastScrub` clock jumps may seed inside the city.
 *   - During steady runtime, ZERO vehicles spawn or despawn mid-city. Every vehicle entering the world
 *     arrives through an explicit N/S/E/W perimeter slab cut, a building/garage portal, or a vacated
 *     surface parking bay; every vehicle leaving exits through an outbound slab cut, garage portal,
 *     or surface parking bay.
 *
 * Pure ES module (zero Three.js dependency, zero unseeded randomness).
 */

export const BORDER_INBOUND_PAD_M = 85;
export const BORDER_OUTBOUND_PAD_M = 55;
export const BORDER_DIR_EPS = 0.12;

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function edgeHeadingInto(e, atEnd, out) {
  const pl = e?.pl;
  if (!pl || !pl.p || pl.p.length < 2) {
    out[0] = 0; out[1] = 0; out[2] = 1; out[3] = 0;
    return out;
  }
  const s = atEnd ? pl.L : 0;
  if (pl.atInto) {
    pl.atInto(s, out);
    return out;
  }
  const a = pl.p[atEnd ? pl.p.length - 2 : 0];
  const b = pl.p[atEnd ? pl.p.length - 1 : 1];
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const len = Math.hypot(dx, dz) || 1;
  out[0] = atEnd ? b[0] : a[0];
  out[1] = atEnd ? b[1] : a[1];
  out[2] = dx / len;
  out[3] = dz / len;
  return out;
}

function classifySide(x, z, sx0, sx1, sz0, sz1) {
  const dW = Math.abs(x - sx0);
  const dE = Math.abs(sx1 - x);
  const dN = Math.abs(z - sz0);
  const dS = Math.abs(sz1 - z);
  const m = Math.min(dW, dE, dN, dS);
  if (m === dW) return 'W';
  if (m === dE) return 'E';
  if (m === dN) return 'N';
  return 'S';
}

function isHeadingInward(x, z, tx, tz, sx0, sx1, sz0, sz1, pad) {
  if (x <= sx0 + pad && tx > BORDER_DIR_EPS) return true;
  if (x >= sx1 - pad && tx < -BORDER_DIR_EPS) return true;
  if (z <= sz0 + pad && tz > BORDER_DIR_EPS) return true;
  if (z >= sz1 - pad && tz < -BORDER_DIR_EPS) return true;
  return false;
}

function isHeadingOutward(x, z, tx, tz, sx0, sx1, sz0, sz1, pad) {
  if (x <= sx0 + pad && tx < -BORDER_DIR_EPS) return true;
  if (x >= sx1 - pad && tx > BORDER_DIR_EPS) return true;
  if (z <= sz0 + pad && tz < -BORDER_DIR_EPS) return true;
  if (z >= sz1 - pad && tz > BORDER_DIR_EPS) return true;
  return false;
}

function edgeWeight(e) {
  return Math.max(0.1, e?.w || (e?.pl?.L ? Math.min(40, e.pl.L * 0.25) : 1));
}

export function createBorderConservationManager({
  edges = [],
  sx0 = -4450,
  sx1 = 1185,
  sz0 = -1985,
  sz1 = 7150,
  canUseEdge = () => true,
  rng = () => 0.5,
} = {}) {
  const inbound = [];
  const outbound = [];
  const inboundToll = [];
  const inboundArtery = [];
  const inboundBus = [];
  const bySideIn = { N: [], S: [], E: [], W: [] };
  const bySideOut = { N: [], S: [], E: [], W: [] };
  const _seenIn = new Set();
  const _seenOut = new Set();
  const _tmp = [0, 0, 1, 0];

  for (let i = 0; i < edges.length; i++) {
    const e = edges[i];
    if (!e || !e.pl || !e.pl.p || e.pl.p.length < 2 || e._isUTurnLink || e._internalJuncId >= 0) continue;

    edgeHeadingInto(e, false, _tmp);
    const sx = _tmp[0], sz = _tmp[1], stx = _tmp[2], stz = _tmp[3];
    const nearIn = sx <= sx0 + BORDER_INBOUND_PAD_M || sx >= sx1 - BORDER_INBOUND_PAD_M
      || sz <= sz0 + BORDER_INBOUND_PAD_M || sz >= sz1 - BORDER_INBOUND_PAD_M;
    const inward = nearIn && isHeadingInward(sx, sz, stx, stz, sx0, sx1, sz0, sz1, BORDER_INBOUND_PAD_M);
    if (inward || e.isEntry) {
      if (!_seenIn.has(e.i)) {
        _seenIn.add(e.i);
        e._borderInSide = classifySide(sx, sz, sx0, sx1, sz0, sz1);
        inbound.push(e);
        bySideIn[e._borderInSide].push(e);
        if (e.isToll) inboundToll.push(e);
        if (e.isArtery && !e.isToll) inboundArtery.push(e);
        if (e.bus) inboundBus.push(e);
      }
    }

    edgeHeadingInto(e, true, _tmp);
    const ex = _tmp[0], ez = _tmp[1], etx = _tmp[2], etz = _tmp[3];
    const nearOut = ex <= sx0 + BORDER_OUTBOUND_PAD_M || ex >= sx1 - BORDER_OUTBOUND_PAD_M
      || ez <= sz0 + BORDER_OUTBOUND_PAD_M || ez >= sz1 - BORDER_OUTBOUND_PAD_M;
    const outward = nearOut && isHeadingOutward(ex, ez, etx, etz, sx0, sx1, sz0, sz1, BORDER_OUTBOUND_PAD_M);
    if (outward || e.atSlab) {
      e.atSlabExit = true;
      if (!_seenOut.has(e.i)) {
        _seenOut.add(e.i);
        e._borderOutSide = classifySide(ex, ez, sx0, sx1, sz0, sz1);
        e._borderOutX = ex;
        e._borderOutZ = ez;
        outbound.push(e);
        bySideOut[e._borderOutSide].push(e);
      }
    }
  }

  const counters = {
    coldBootSeeded: 0,
    scrubSeeded: 0,
    borderEntries: 0,
    borderExits: 0,
    portalEntries: 0,
    portalExits: 0,
    bayDepartures: 0,
    bayArrivals: 0,
    midCitySpawns: 0,
    midCityDespawns: 0,
  };

  // Pre-build compact representative outbound buckets (<= 16 per side, <= 64 total) for O(1) lookup
  const outboundFastBySide = { N: [], S: [], E: [], W: [] };
  const outboundFast = [];
  const _sides = ['N', 'S', 'E', 'W'];
  for (let si = 0; si < _sides.length; si++) {
    const sKey = _sides[si];
    const src = bySideOut[sKey];
    const dst = outboundFastBySide[sKey];
    if (!src.length) continue;
    const major = [];
    for (let i = 0; i < src.length; i++) {
      if (src[i].isToll || src[i].isArtery || src[i].bus) major.push(src[i]);
    }
    const pickFrom = major.length >= 4 ? major : src;
    const step = pickFrom.length > 16 ? Math.ceil(pickFrom.length / 16) : 1;
    for (let i = 0; i < pickFrom.length && dst.length < 16; i += step) {
      dst.push(pickFrom[i]);
      outboundFast.push(pickFrom[i]);
    }
  }

  function isOutboundCutEdge(e) {
    return Boolean(e && (e.atSlab || e.atSlabExit));
  }

  function isPastSlab(x, z, pad = 16) {
    return x < sx0 - pad || x > sx1 + pad || z < sz0 - pad || z > sz1 + pad;
  }

  function recordColdBootSeed(n = 1) { counters.coldBootSeeded += n; }
  function recordScrubSeed(n = 1) { counters.scrubSeeded += n; }
  function recordBorderEntry(n = 1) { counters.borderEntries += n; }
  function recordBorderExit(n = 1) { counters.borderExits += n; }
  function recordPortalEntry(n = 1) { counters.portalEntries += n; }
  function recordPortalExit(n = 1) { counters.portalExits += n; }
  function recordBayDeparture(n = 1) { counters.bayDepartures += n; }
  function recordBayArrival(n = 1) { counters.bayArrivals += n; }
  function recordMidCitySpawn(n = 1) { counters.midCitySpawns += n; }
  function recordMidCityDespawn(n = 1) { counters.midCityDespawns += n; }

  /**
   * Pick a legal inbound perimeter cut weighted by road weight and optional wave demand callback.
   */
  function pickBorderEntryEdge(vehType, waveDemandFn = null, preferKind = 'any') {
    const pool = preferKind === 'toll' && inboundToll.length
      ? inboundToll
      : preferKind === 'bus' && inboundBus.length
        ? inboundBus
        : preferKind === 'artery' && inboundArtery.length
          ? inboundArtery
          : inbound;
    if (!pool.length) return null;

    let total = 0;
    const stride = pool.length > 96 ? Math.ceil(pool.length / 48) : 1;
    const offset = stride > 1 ? Math.floor(rng() * stride) : 0;
    for (let i = offset; i < pool.length; i += stride) {
      const e = pool[i];
      if (!canUseEdge(vehType, e)) continue;
      const mult = waveDemandFn ? clamp(waveDemandFn(e) || 1, 0.05, 4.0) : 1.0;
      total += edgeWeight(e) * mult;
    }
    if (total <= 0) {
      // Full fallback scan when strided sample misses rare vehicle type
      for (let i = 0; i < pool.length; i++) {
        const e = pool[i];
        if (!canUseEdge(vehType, e)) continue;
        const mult = waveDemandFn ? clamp(waveDemandFn(e) || 1, 0.05, 4.0) : 1.0;
        total += edgeWeight(e) * mult;
      }
      if (total <= 0) return null;
      let target = rng() * total;
      for (let i = 0; i < pool.length; i++) {
        const e = pool[i];
        if (!canUseEdge(vehType, e)) continue;
        const mult = waveDemandFn ? clamp(waveDemandFn(e) || 1, 0.05, 4.0) : 1.0;
        target -= edgeWeight(e) * mult;
        if (target <= 0) return e;
      }
      return pool[0];
    }
    let target = rng() * total;
    for (let i = offset; i < pool.length; i += stride) {
      const e = pool[i];
      if (!canUseEdge(vehType, e)) continue;
      const mult = waveDemandFn ? clamp(waveDemandFn(e) || 1, 0.05, 4.0) : 1.0;
      target -= edgeWeight(e) * mult;
      if (target <= 0) return e;
    }
    for (let i = 0; i < pool.length; i++) {
      if (canUseEdge(vehType, pool[i])) return pool[i];
    }
    return null;
  }

  function _scanBestOut(list, x, z, vehType) {
    let best = null;
    let bestD2 = Infinity;
    for (let i = 0; i < list.length; i++) {
      const e = list[i];
      if (!canUseEdge(vehType, e)) continue;
      const dx = e._borderOutX - x;
      const dz = e._borderOutZ - z;
      const d2 = dx * dx + dz * dz;
      if (d2 < bestD2) {
        bestD2 = d2;
        best = e;
      }
    }
    return best ? { best, bestD2 } : null;
  }

  /**
   * Find the nearest outbound perimeter slab cut suitable for `vehType` in O(1) bounded work.
   */
  function findNearestOutboundBorder(x, z, vehType) {
    const side = classifySide(x, z, sx0, sx1, sz0, sz1);
    const hit = _scanBestOut(outboundFastBySide[side], x, z, vehType)
      || _scanBestOut(outboundFast, x, z, vehType)
      || _scanBestOut(outbound, x, z, vehType);
    if (!hit) return null;
    const best = hit.best;
    return {
      edge: best,
      edgeId: best.i,
      x: best._borderOutX,
      z: best._borderOutZ,
      side: best._borderOutSide,
      distM: Math.sqrt(hit.bestD2),
    };
  }

  function getSnapshot() {
    return {
      inboundCount: inbound.length,
      outboundCount: outbound.length,
      inboundTollCount: inboundToll.length,
      inboundArteryCount: inboundArtery.length,
      inboundBusCount: inboundBus.length,
      bySideIn: {
        N: bySideIn.N.length, S: bySideIn.S.length, E: bySideIn.E.length, W: bySideIn.W.length,
      },
      bySideOut: {
        N: bySideOut.N.length, S: bySideOut.S.length, E: bySideOut.E.length, W: bySideOut.W.length,
      },
      ...counters,
      conservationViolations: counters.midCitySpawns + counters.midCityDespawns,
    };
  }

  return {
    inbound,
    outbound,
    inboundToll,
    inboundArtery,
    inboundBus,
    isOutboundCutEdge,
    isPastSlab,
    pickBorderEntryEdge,
    findNearestOutboundBorder,
    recordColdBootSeed,
    recordScrubSeed,
    recordBorderEntry,
    recordBorderExit,
    recordPortalEntry,
    recordPortalExit,
    recordBayDeparture,
    recordBayArrival,
    recordMidCitySpawn,
    recordMidCityDespawn,
    getSnapshot,
  };
}
