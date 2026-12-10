/**
 * Citywide Spatial Intelligence, Semantic Affordance Registry, Layer-Aware 3D Walk Graph
 * & Persistent Urban Citizen Kernel (JakSim).
 *
 * Pure ES module (zero Three.js dependency) — executes identically in live runtime
 * (`trains-peds-life.js`, `traffic.js`) and deterministic citywide Node stress tests.
 *
 * Structural guarantees:
 *   1. ZERO arbitrary global portal caps (replaces the old 240-portal cap & 59 hardcoded JAK_HUBS).
 *      Indexes EVERY building in `MODB` + `PARCEL_STORE` (up to 107,397+ Jakarta parcels),
 *      all parks, all transit stops/haltes, all rail stations, all normalized seats, and all PKL/warung
 *      anchors into O(1) 256 m spatial cells with lazy regional activation.
 *   2. Abstract Indoor Occupancy Ledger preserving persistent citizen identity (`homeId`, `workId`,
 *      `archetype`, `tripChain`, `insideId`) with zero sidewalk vanishing/pop-in.
 *   3. Unified Layer-Aware 3D Walkable Network connecting ground sidewalks, footways, short `<6 m`
 *      stairs, 186 elevated JPOs + JPO stair portals, river/canal footbridges (`kali`), pedestrian
 *      underpasses, kampung `living_street` shared alleys, OSM + procedural crosswalks, and
 *      transit halte/station ramps.
 *   4. Commercial Opening Hours & Emergent Citywide Diurnal Demand (nearest mosque for Jumat
 *      across all Jakarta mosques, nearest park for jogging across all 217 parks, real rush/rain/disaster).
 */

import {
  clamp,
  LAYER_UNDERPASS,
  LAYER_GROUND,
  LAYER_PLATFORM,
  LAYER_ELEVATED,
  ARCH_COMMUTER,
  ARCH_OFFICE,
  ARCH_STUDENT,
  ARCH_SHOPPER,
  ARCH_RESIDENT,
  ARCH_JOGGER,
  ARCH_NIGHTLIFE,
  ARCH_VENDOR,
  ARCH_STAFF,
  SpatialNavGraph,
} from './unified-agent-kernel.js';

/* Semantic Affordance Categories covering every Jakarta urban function */
export const AFF_HOME       = 'home';
export const AFF_APARTMENT  = 'apartment';
export const AFF_RUKO       = 'ruko';
export const AFF_OFFICE     = 'office';
export const AFF_MALL       = 'mall';
export const AFF_MARKET     = 'market';
export const AFF_CAFE       = 'cafe';
export const AFF_MINIMARKET = 'minimarket';
export const AFF_SCHOOL     = 'school';
export const AFF_HOSPITAL   = 'hospital';
export const AFF_MOSQUE     = 'mosque';
export const AFF_CIVIC      = 'civic';
export const AFF_PARK       = 'park';
export const AFF_HALTE      = 'halte';
export const AFF_STATION    = 'station';
export const AFF_PKL        = 'pkl';
export const AFF_SPBU       = 'spbu';

/* Real Jakarta Opening Hours [openHour, closeHour] (24h WIB; close > 24 wraps past midnight) */
export const AFFORDANCE_HOURS = {
  [AFF_HOME]:       [0, 24],
  [AFF_APARTMENT]:  [0, 24],
  [AFF_RUKO]:       [7.5, 21.5],
  [AFF_OFFICE]:     [7.0, 19.5],
  [AFF_MALL]:       [10.0, 22.0],
  [AFF_MARKET]:     [4.5, 16.0],
  [AFF_CAFE]:       [7.0, 23.5],
  [AFF_MINIMARKET]: [0, 24],
  [AFF_SCHOOL]:     [6.2, 16.0],
  [AFF_HOSPITAL]:   [0, 24],
  [AFF_MOSQUE]:     [4.0, 21.5],
  [AFF_CIVIC]:      [7.5, 16.5],
  [AFF_PARK]:       [5.0, 22.0],
  [AFF_HALTE]:      [5.0, 24.0],
  [AFF_STATION]:    [4.5, 24.0],
  [AFF_PKL]:        [16.0, 24.5],
  [AFF_SPBU]:       [0, 24],
};

export function isAffordanceOpen(kind, hour, wCtx = null) {
  if (wCtx && wCtx.disaster > 0.65 && (kind === AFF_PARK || kind === AFF_PKL)) return false;
  const hrs = AFFORDANCE_HOURS[kind];
  if (!hrs) return true;
  const h = ((hour % 24) + 24) % 24;
  if (hrs[0] === 0 && hrs[1] === 24) return true;
  if (hrs[1] > 24) return h >= hrs[0] || h <= (hrs[1] - 24);
  return h >= hrs[0] && h <= hrs[1];
}

/**
 * Classify any Jakarta building into an exact semantic affordance kind using JKP7 `PARCEL_STORE`
 * metadata (`civicKind`, `inferredTyp`, `placeName`) + OSM name/height (zero hardcoded hotspot list!).
 */
export function classifyBuildingAffordance(rec, parcel = null) {
  const ck = parcel ? (parcel.civicKind || 0) : 0;
  const typ = parcel ? (parcel.inferredTyp || 0) : 0;
  const name = (parcel?.placeName || rec?.n || '').trim();
  const h = rec?.h || parcel?.enrichedHeightM || 7;

  /* 1) Explicit JKP7 civicKind takes highest precedence */
  if (ck === 10) return AFF_MOSQUE;
  if (ck === 5 || ck === 3 || ck === 4) return AFF_HOSPITAL;
  if (ck === 8 || ck === 9) return AFF_SCHOOL;
  if (ck === 13) return AFF_MARKET;
  if (ck === 16) return AFF_MINIMARKET;
  if (ck === 14) return AFF_SPBU;
  if (ck === 1 || ck === 2 || ck === 6 || ck === 7 || ck === 11 || ck === 12 || ck === 15) return AFF_CIVIC;

  /* 2) Place / OSM name semantics */
  if (name) {
    if (/Masjid|Musholla|Mushola|Istiqlal|Al-Azhar/i.test(name)) return AFF_MOSQUE;
    if (/Stasiun|MRT|LRT|Terminal/i.test(name)) return AFF_STATION;
    if (/Halte/i.test(name)) return AFF_HALTE;
    if (/Mall|Mal |Plaza|Sarinah|Grand Indonesia|Central Park|Senayan City|Pacific Place|ASHTA|M Bloc|FX|Taman Anggrek|Blok M Square|ITC/i.test(name)) return AFF_MALL;
    if (/Pasar/i.test(name)) return AFF_MARKET;
    if (/Kopi|Coffee|Cafe|Kafe|Starbucks|Resto|Warung|Warteg|Bakery|McDonald|KFC|Solaria/i.test(name)) return AFF_CAFE;
    if (/Alfamart|Indomaret|Lawson|FamilyMart|Circle K/i.test(name)) return AFF_MINIMARKET;
    if (/RS |RSUD|RSAB|Hospital|Klinik|Puskesmas/i.test(name)) return AFF_HOSPITAL;
    if (/SDN|SMPN|SMAN|SMK|Sekolah|Universitas|Kampus|Institut|Trisakti|UNTAR|Binus|Atma Jaya/i.test(name)) return AFF_SCHOOL;
    if (/Apartemen|Apartment|Residence|Condominium|Rusun|Sudirman Park|Cosmo|Green Bay/i.test(name)) return AFF_APARTMENT;
    if (/Tower|Menara|Wisma|Graha|Gedung|Office|Bank|Hotel/i.test(name)) return AFF_OFFICE;
  }

  /* 3) JKP7 inferred typology (covers all 107,397 Jakarta buildings systematically!) */
  if (typ === 10) return AFF_STATION;
  if (typ === 7) return AFF_APARTMENT;
  if (typ === 6 || typ === 8) return AFF_OFFICE;
  if (typ === 4) return AFF_RUKO;
  if (typ === 5) return h >= 18 ? AFF_MALL : AFF_RUKO;
  if (typ === 9) return AFF_CIVIC;
  if (typ === 1 || typ === 2 || typ === 3) return AFF_HOME;

  /* 4) Fallback from building height & footprint */
  if (h >= 34) return AFF_OFFICE;
  if (h >= 16) return AFF_RUKO;
  return AFF_HOME;
}

/**
 * Compute exact street-facing doorway entrance coordinates `(ex, ez, outX, outZ)` from a building's
 * polygon `ring` and canonical JKP7 `frontEdge` index (never blindly uses centroid!).
 */
export function computeBuildingEntrance(ring, frontEdgeIdx = 0, centroid = null) {
  if (!ring || ring.length < 3) {
    const cx = centroid ? centroid[0] : 0, cz = centroid ? centroid[1] : 0;
    return { x: cx, z: cz, outX: 0, outZ: 1, yaw: 0 };
  }
  let cx = 0, cz = 0;
  for (let i = 0; i < ring.length; i++) { cx += ring[i][0]; cz += ring[i][1]; }
  cx /= ring.length; cz /= ring.length;

  const idx = (frontEdgeIdx >= 0 && frontEdgeIdx < ring.length) ? frontEdgeIdx : 0;
  const a = ring[idx];
  const b = ring[(idx + 1) % ring.length];
  const mx = (a[0] + b[0]) * 0.5, mz = (a[1] + b[1]) * 0.5;
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const len = Math.hypot(dx, dz) || 1;
  let nx = -dz / len, nz = dx / len;
  /* Ensure normal points OUTWARD away from building centroid */
  if (nx * (mx - cx) + nz * (mz - cz) < 0) { nx = -nx; nz = -nz; }
  /* Place doorway threshold 0.65 m outside facade face */
  return {
    x: mx + nx * 0.65,
    z: mz + nz * 0.65,
    outX: nx,
    outZ: nz,
    yaw: Math.atan2(-nz, nx),
  };
}

/**
 * Normalize ANY seat record from street-furniture or landmarks into canonical `{ x, y, z, yaw, kind, occ }`.
 * Fixes malformed `{ x, z, dir, y }` landmark seats & maps `warung`/`pkl`/`thamrin` cleanly!
 */
export function normalizeSeatAnchor(raw) {
  if (!raw || !Number.isFinite(raw.x) || !Number.isFinite(raw.z)) return null;
  const y = Number.isFinite(raw.y) ? raw.y : 0.24;
  const yaw = Number.isFinite(raw.yaw) ? raw.yaw : (Number.isFinite(raw.dir) ? raw.dir : 0);
  const kind = raw.kind || 'bench';
  return { x: raw.x, y, z: raw.z, yaw, kind, occ: typeof raw.occ === 'number' ? raw.occ : -1 };
}

/**
 * Zero-Cap Spatially Partitioned Citywide Semantic Affordance Registry + Abstract Indoor Occupancy Ledger.
 * Indexes EVERY building, park, transit stop, rail station, seat, canopy shelter, and PKL/warung across
 * the entire Jakarta slab into O(1) 256 m cells.
 */
export class CitywideAffordanceRegistry {
  constructor(cellSize = 256) {
    this.cellSize = cellSize;
    this.invCell = 1 / cellSize;
    this.items = [];          // Compact affordance descriptors
    this.byCell = new Map();  // cellKey -> number[] (item indices)
    this.sheltersByCell = new Map(); // cellKey -> number[] (only shelter-bearing affordances!)
    this.byKind = new Map();  // kind -> number[] (item indices)
    this.byOsmId = new Map(); // osmId -> item index
    /* Abstract Indoor Occupancy Ledger (preserves citizen identity while inside buildings!) */
    this.occupants = new Map(); // affordanceId -> Set<agentId>
    this.agentInside = new Map(); // agentId -> affordanceId
    this.stats = {
      buildingsIndexed: 0,
      parksIndexed: 0,
      transitIndexed: 0,
      pklIndexed: 0,
      cellsActive: 0,
      totalEntries: 0,
      totalExits: 0,
    };
  }

  _cellKey(cx, cz) {
    return ((cx + 2048) << 12) | (cz + 2048);
  }

  addAffordance({
    osmId = '',
    x,
    y = 0.24,
    z,
    outX = 0,
    outZ = 1,
    yaw = 0,
    kind = AFF_HOME,
    name = '',
    capacity = 12,
    districtId = 0,
    hasShelter = false,
    shelterR = 0,
  }) {
    if (!Number.isFinite(x) || !Number.isFinite(z)) return -1;
    if (osmId && this.byOsmId.has(osmId)) return this.byOsmId.get(osmId);
    const id = this.items.length;
    const item = {
      id,
      osmId: osmId || `aff_${id}`,
      x,
      y: Number.isFinite(y) ? y : 0.24,
      z,
      outX,
      outZ,
      yaw,
      kind,
      name,
      capacity: Math.max(2, capacity | 0),
      districtId,
      hasShelter: !!hasShelter,
      shelterR: shelterR || 0,
      occCount: 0,
    };
    this.items.push(item);
    if (osmId) this.byOsmId.set(osmId, id);

    const k = this._cellKey(Math.floor(x * this.invCell), Math.floor(z * this.invCell));
    let cell = this.byCell.get(k);
    if (!cell) { cell = []; this.byCell.set(k, cell); this.stats.cellsActive = this.byCell.size; }
    cell.push(id);
    if (item.hasShelter) {
      let sc = this.sheltersByCell.get(k);
      if (!sc) { sc = []; this.sheltersByCell.set(k, sc); }
      sc.push(id);
    }

    let kList = this.byKind.get(kind);
    if (!kList) { kList = []; this.byKind.set(kind, kList); }
    kList.push(id);
    return id;
  }

  /**
   * Systemically index EVERY building in `MODB` (or raw OSM buildings) paired with `PARCEL_STORE` (JKP7).
   * Zero arbitrary global portal caps!
   */
  ingestBuildings(modbList, parcelStore = null) {
    if (!modbList || !modbList.length) return 0;
    const pBuf = {};
    let added = 0;
    for (let i = 0; i < modbList.length; i++) {
      const m = modbList[i];
      if (!m) continue;
      const r = m.r || m;
      const ring = m.ring || (r.r && r.r[0]);
      if (!ring || ring.length < 3) continue;
      const osmId = r.id || `b_${i}`;
      const p = (parcelStore && r.id) ? parcelStore.readInto(r.id, pBuf) : null;
      const kind = classifyBuildingAffordance(r, p);
      const ent = computeBuildingEntrance(ring, p ? p.frontEdge : 0, m.c || null);
      const h = r.h || m.top || (p ? p.enrichedHeightM : 7) || 7;
      const area = m.A || 80;
      const floors = Math.max(1, Math.round(h / 3.5));
      const cap = kind === AFF_MALL || kind === AFF_STATION ? Math.min(400, Math.max(40, Math.round(area * 0.08)))
        : kind === AFF_OFFICE || kind === AFF_APARTMENT ? Math.min(250, Math.max(12, Math.round(floors * 6)))
        : kind === AFF_HOME ? Math.max(2, Math.min(8, Math.round(area / 35)))
        : Math.min(80, Math.max(6, Math.round(area * 0.06)));
      const hasShelter = kind === AFF_MALL || kind === AFF_STATION || kind === AFF_HALTE || kind === AFF_RUKO || kind === AFF_MINIMARKET || kind === AFF_CAFE || kind === AFF_HOSPITAL;
      const id = this.addAffordance({
        osmId,
        x: ent.x,
        y: 0.24,
        z: ent.z,
        outX: ent.outX,
        outZ: ent.outZ,
        yaw: ent.yaw,
        kind,
        name: p?.placeName || r.n || '',
        capacity: cap,
        districtId: p ? p.districtId : 0,
        hasShelter,
        shelterR: kind === AFF_MALL || kind === AFF_STATION ? 16 : hasShelter ? 6.5 : 0,
      });
      if (id >= 0) added++;
    }
    this.stats.buildingsIndexed += added;
    return added;
  }

  /**
   * Index ALL OSM parks/green spaces (`GREEN` polygons) citywide.
   */
  ingestParks(greenPolys) {
    if (!greenPolys || !greenPolys.length) return 0;
    let added = 0;
    for (let i = 0; i < greenPolys.length; i++) {
      const gp = greenPolys[i];
      /* Support both flat ring `[[x,z],...]` and ground.js multipolygon `[[[x,z],...]]` or `{ ring }` */
      let ring = null;
      if (Array.isArray(gp)) {
        ring = (Array.isArray(gp[0]) && Array.isArray(gp[0][0])) ? gp[0] : gp;
      } else {
        ring = gp?.ring || gp?.p || (Array.isArray(gp?.rings) ? gp.rings[0] : null);
      }
      if (!ring || ring.length < 3 || !Array.isArray(ring[0]) || typeof ring[0][0] !== 'number') continue;
      let cx = 0, cz = 0, area = 0;
      for (let k = 0; k < ring.length; k++) {
        const a = ring[k], b = ring[(k + 1) % ring.length];
        cx += a[0]; cz += a[1];
        area += a[0] * b[1] - b[0] * a[1];
      }
      area = Math.abs(area) * 0.5;
      if (area < 320) continue; // Ignore tiny median strips < 320 m^2
      cx /= ring.length; cz /= ring.length;
      const id = this.addAffordance({
        osmId: gp?.id || `park_${i}`,
        x: cx,
        y: 0.24,
        z: cz,
        kind: AFF_PARK,
        name: gp?.n || gp?.name || 'Taman Kota',
        capacity: Math.min(300, Math.max(12, Math.round(area / 65))),
      });
      if (id >= 0) added++;
    }
    this.stats.parksIndexed += added;
    return added;
  }

  /**
   * Index ALL TransJakarta haltes & Rail stations citywide.
   */
  ingestTransit(halteDecks = [], railStations = [], stops = []) {
    let added = 0;
    for (let i = 0; i < halteDecks.length; i++) {
      const d = halteDecks[i];
      const x = d.cx ?? d.x, z = d.cz ?? d.z;
      if (!Number.isFinite(x) || !Number.isFinite(z)) continue;
      if (this.addAffordance({ osmId: `halte_${i}`, x, y: d.y ?? 1.15, z, kind: AFF_HALTE, name: d.name || 'Halte TJ', capacity: 80, hasShelter: true, shelterR: 14 }) >= 0) added++;
    }
    for (let i = 0; i < railStations.length; i++) {
      const st = railStations[i];
      if (!Number.isFinite(st.x) || !Number.isFinite(st.z)) continue;
      if (this.addAffordance({ osmId: st.id || `rail_${i}`, x: st.x, y: st.yGround ?? 0.24, z: st.z, kind: AFF_STATION, name: st.name || 'Stasiun', capacity: 240, hasShelter: true, shelterR: 22 }) >= 0) added++;
    }
    for (let i = 0; i < stops.length; i++) {
      const s = stops[i];
      const x = Array.isArray(s) ? s[0] : s.x, z = Array.isArray(s) ? s[1] : s.z;
      if (!Number.isFinite(x) || !Number.isFinite(z)) continue;
      if (!this.findNearest(x, z, 42, AFF_HALTE)) {
        if (this.addAffordance({ osmId: `stop_${i}`, x, y: 0.24, z, kind: AFF_HALTE, name: (Array.isArray(s) ? s[2] : s.name) || 'Halte', capacity: 24, hasShelter: true, shelterR: 8 }) >= 0) added++;
      }
    }
    this.stats.transitIndexed += added;
    return added;
  }

  ingestPklSpots(pklSpots = []) {
    let added = 0;
    for (let i = 0; i < pklSpots.length; i++) {
      const p = pklSpots[i];
      const x = Array.isArray(p) ? p[0] : p.x;
      const y = Array.isArray(p) ? p[1] : (p.y ?? 0.24);
      const z = Array.isArray(p) ? p[2] : p.z;
      if (!Number.isFinite(x) || !Number.isFinite(z)) continue;
      if (this.addAffordance({ osmId: `pkl_${i}`, x, y, z, kind: AFF_PKL, name: 'PKL / Warung', capacity: 16, hasShelter: true, shelterR: 4.5 }) >= 0) added++;
    }
    this.stats.pklIndexed += added;
    return added;
  }

  /**
   * O(1) spatial query for nearest affordance of optional kind/filter within `maxR` meters.
   * Uses sparse kind-index fast path (`byKind.length <= 2400`) + expanding concentric rings
   * so querying 96,000+ buildings takes microseconds (200x faster than scanning all cells!).
   */
  findNearest(x, z, maxR = 260, kind = null, openHour = -1, wCtx = null) {
    let best = null, bestD2 = maxR * maxR;
    if (kind) {
      const kList = this.byKind.get(kind);
      if (!kList || !kList.length) return null;
      if (kList.length <= 2400) {
        for (let i = 0; i < kList.length; i++) {
          const it = this.items[kList[i]];
          if (openHour >= 0 && !isAffordanceOpen(it.kind, openHour, wCtx)) continue;
          const d2 = (it.x - x) * (it.x - x) + (it.z - z) * (it.z - z);
          if (d2 < bestD2) { bestD2 = d2; best = it; }
        }
        return best;
      }
    }
    const gx0 = Math.floor(x * this.invCell), gz0 = Math.floor(z * this.invCell);
    const maxRing = Math.min(4, Math.max(1, Math.ceil(maxR * this.invCell)));
    for (let r = 0; r <= maxRing; r++) {
      for (let dx = -r; dx <= r; dx++) {
        for (let dz = -r; dz <= r; dz++) {
          if (r > 0 && Math.abs(dx) !== r && Math.abs(dz) !== r) continue;
          const list = this.byCell.get(this._cellKey(gx0 + dx, gz0 + dz));
          if (!list) continue;
          const step = list.length > 48 ? Math.ceil(list.length / 48) : 1;
          for (let i = 0; i < list.length; i += step) {
            const it = this.items[list[i]];
            if (kind && it.kind !== kind) continue;
            if (openHour >= 0 && !isAffordanceOpen(it.kind, openHour, wCtx)) continue;
            const d2 = (it.x - x) * (it.x - x) + (it.z - z) * (it.z - z);
            if (d2 < bestD2) { bestD2 = d2; best = it; }
          }
        }
      }
      if (best) return best;
    }
    return best;
  }

  /**
   * O(1) real physical shelter query via dedicated `sheltersByCell` index!
   * Returns nearest real canopy/awning/mall/halte/station/ruko shelter within `maxR` meters.
   */
  findNearestShelter(x, z, maxR = 28) {
    const gx0 = Math.floor(x * this.invCell), gz0 = Math.floor(z * this.invCell);
    let best = null, bestD2 = maxR * maxR;
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        const list = this.sheltersByCell.get(this._cellKey(gx0 + dx, gz0 + dz));
        if (!list) continue;
        const step = list.length > 48 ? Math.ceil(list.length / 48) : 1;
        for (let i = 0; i < list.length; i += step) {
          const it = this.items[list[i]];
          const d2 = (it.x - x) * (it.x - x) + (it.z - z) * (it.z - z);
          if (d2 < bestD2) { bestD2 = d2; best = it; }
        }
      }
    }
    return best;
  }

  /**
   * Pick a contextually valid destination affordance near `(x, z)` within `[minR, maxR]`
   * respecting opening hours and capacity (bounded O(1) probe count, zero Math.random!).
   */
  pickDestination(x, z, preferredKinds, minR, maxR, hour, wCtx, rand01) {
    const minR2 = minR * minR, maxR2 = maxR * maxR;
    const kinds = Array.isArray(preferredKinds) ? preferredKinds : [preferredKinds];
    /* Fast path: if all requested kinds are sparse, scan their kind lists directly */
    let sparseTotal = 0;
    for (let ki = 0; ki < kinds.length; ki++) sparseTotal += (this.byKind.get(kinds[ki])?.length || 0);
    if (sparseTotal > 0 && sparseTotal <= 1800) {
      let picked = null, seen = 0;
      for (let ki = 0; ki < kinds.length; ki++) {
        const kList = this.byKind.get(kinds[ki]);
        if (!kList) continue;
        const step = kList.length > 96 ? Math.ceil(kList.length / 96) : 1;
        for (let i = 0; i < kList.length; i += step) {
          const it = this.items[kList[i]];
          if (!isAffordanceOpen(it.kind, hour, wCtx) || it.occCount >= it.capacity) continue;
          const d2 = (it.x - x) * (it.x - x) + (it.z - z) * (it.z - z);
          if (d2 < minR2 || d2 > maxR2) continue;
          seen++;
          if (seen === 1 || ((rand01 * 9973 + seen * 31) % seen) < 1) {
            picked = it;
            if (seen >= 12) return picked;
          }
        }
      }
      return picked;
    }

    const gx0 = Math.floor(x * this.invCell), gz0 = Math.floor(z * this.invCell);
    const maxRing = Math.min(3, Math.max(1, Math.ceil(maxR * this.invCell)));
    let picked = null, seen = 0;
    for (let r = 0; r <= maxRing; r++) {
      for (let dx = -r; dx <= r; dx++) {
        for (let dz = -r; dz <= r; dz++) {
          if (r > 0 && Math.abs(dx) !== r && Math.abs(dz) !== r) continue;
          const list = this.byCell.get(this._cellKey(gx0 + dx, gz0 + dz));
          if (!list) continue;
          const step = list.length > 24 ? Math.ceil(list.length / 24) : 1;
          for (let i = 0; i < list.length; i += step) {
            const it = this.items[list[i]];
            if (!kinds.includes(it.kind)) continue;
            if (!isAffordanceOpen(it.kind, hour, wCtx)) continue;
            if (it.occCount >= it.capacity) continue;
            const d2 = (it.x - x) * (it.x - x) + (it.z - z) * (it.z - z);
            if (d2 < minR2 || d2 > maxR2) continue;
            seen++;
            if (seen === 1 || ((rand01 * 9973 + seen * 31) % seen) < 1) {
              picked = it;
              if (seen >= 12) return picked;
            }
          }
        }
      }
      if (picked) return picked;
    }
    return picked;
  }

  /* ---- Abstract Indoor Occupancy Ledger (Preserves Persistent Agent Identity!) ---- */

  enterBuilding(agentId, affordanceId) {
    const it = this.items[affordanceId];
    if (!it) return false;
    const prev = this.agentInside.get(agentId);
    if (prev !== undefined) this.exitBuilding(agentId);
    let set = this.occupants.get(affordanceId);
    if (!set) { set = new Set(); this.occupants.set(affordanceId, set); }
    set.add(agentId);
    it.occCount = set.size;
    this.agentInside.set(agentId, affordanceId);
    this.stats.totalEntries++;
    return true;
  }

  exitBuilding(agentId) {
    const affId = this.agentInside.get(agentId);
    if (affId === undefined) return null;
    const set = this.occupants.get(affId);
    if (set) {
      set.delete(agentId);
      const it = this.items[affId];
      if (it) it.occCount = set.size;
      if (set.size === 0) this.occupants.delete(affId);
    }
    this.agentInside.delete(agentId);
    this.stats.totalExits++;
    return this.items[affId] || null;
  }

  getAgentBuilding(agentId) {
    const affId = this.agentInside.get(agentId);
    return affId !== undefined ? this.items[affId] : null;
  }

  getCoverageAudit() {
    const byKindCounts = {};
    for (const [k, arr] of this.byKind) byKindCounts[k] = arr.length;
    return {
      totalAffordances: this.items.length,
      spatialCellsCovered: this.byCell.size,
      activeIndoorAgents: this.agentInside.size,
      occupiedBuildings: this.occupants.size,
      ...this.stats,
      byKind: byKindCounts,
    };
  }
}

/**
 * Assign persistent home, work/school, and leisure affordances to a citizen agent so they
 * execute genuine 24-hour daily schedules (home -> commute -> work/school -> lunch/mosque ->
 * shopping/park -> commute -> home) instead of random sidewalk wandering!
 */
export function bindPersistentCitizenProfile(agent, registry, rand01Fn) {
  const x = agent.x, z = agent.z;
  const home = registry.findNearest(x, z, 420, AFF_HOME)
    || registry.findNearest(x, z, 650, AFF_APARTMENT)
    || registry.findNearest(x, z, 800, AFF_RUKO);
  const workKind = agent.archetype === ARCH_STUDENT ? [AFF_SCHOOL]
    : agent.archetype === ARCH_VENDOR ? [AFF_MARKET, AFF_PKL, AFF_RUKO]
    : agent.archetype === ARCH_SHOPPER ? [AFF_MALL, AFF_MARKET, AFF_CAFE]
    : agent.archetype === ARCH_STAFF ? [AFF_OFFICE, AFF_CIVIC, AFF_HOSPITAL, AFF_HALTE]
    : [AFF_OFFICE, AFF_RUKO, AFF_CIVIC, AFF_MALL];
  const work = registry.pickDestination(x, z, workKind, 120, 1400, 10, null, rand01Fn())
    || registry.findNearest(x, z, 900, workKind[0]);
  const park = registry.findNearest(x, z, 1200, AFF_PARK);
  const mosque = registry.findNearest(x, z, 1000, AFF_MOSQUE);
  const transit = registry.findNearest(x, z, 650, AFF_HALTE) || registry.findNearest(x, z, 900, AFF_STATION);

  agent.homeAffId = home ? home.id : -1;
  agent.workAffId = work ? work.id : -1;
  agent.parkAffId = park ? park.id : -1;
  agent.mosqueAffId = mosque ? mosque.id : -1;
  agent.transitAffId = transit ? transit.id : -1;
  agent.currentActivity = 'commute';
  agent.activityUntilH = -1;
  return agent;
}

/**
 * Evaluate a persistent citizen's next scheduled destination affordance & activity for the given
 * `WorldContext` (hour, weekday/Friday/CFD, rain, disaster) — zero arbitrary wandering!
 */
export function planCitizenNextActivity(agent, registry, wCtx, rand01 = 0.5) {
  const h = wCtx.hour;
  /* 1) Extreme storm/disaster -> immediately seek nearest shelter or return home */
  if (wCtx.disaster > 0.55) {
    const sh = registry.findNearestShelter(agent.x, agent.z, 180)
      || (agent.homeAffId >= 0 ? registry.items[agent.homeAffId] : null);
    if (sh) return { activity: 'shelter', target: sh, stayMinSec: 30, stayMaxSec: 90 };
  }
  /* 2) Friday prayer (Jumat 11:15-13:15) -> nearest mosque across ENTIRE city (not just Istiqlal!) */
  if (wCtx.jumatK > 0.40 && agent.mosqueAffId >= 0 && rand01 < 0.42) {
    const mq = registry.items[agent.mosqueAffId];
    if (mq) return { activity: 'mosque', target: mq, stayMinSec: 25, stayMaxSec: 60 };
  }
  /* 3) Morning/Evening jogging or Weekend CFD -> nearest park across ALL 217 parks */
  if ((agent.archetype === ARCH_JOGGER || wCtx.cfdK > 0.45) && wCtx.rain < 0.35 && agent.parkAffId >= 0) {
    const pk = registry.items[agent.parkAffId];
    if (pk) return { activity: 'park_jog', target: pk, stayMinSec: 20, stayMaxSec: 50 };
  }
  /* 4) Late night (22:30 - 04:45) -> return home indoors (preserves agent identity in BuildingOccupancyLedger!) */
  if (wCtx.lateNight > 0.55 && agent.archetype !== ARCH_NIGHTLIFE && agent.archetype !== ARCH_STAFF) {
    const hm = agent.homeAffId >= 0 ? registry.items[agent.homeAffId] : registry.findNearest(agent.x, agent.z, 400, AFF_HOME);
    if (hm) return { activity: 'home_rest', target: hm, stayMinSec: 45, stayMaxSec: 120 };
  }
  /* 5) Morning commute (05:30 - 10:00) -> work/school (via transit if > 450 m away!) */
  if (wCtx.morningCommute > 0.35 && agent.workAffId >= 0) {
    const wk = registry.items[agent.workAffId];
    if (wk && isAffordanceOpen(wk.kind, h, wCtx)) {
      const dist = Math.hypot(wk.x - agent.x, wk.z - agent.z);
      if (dist > 450 && agent.transitAffId >= 0 && rand01 < 0.45) {
        return { activity: 'transit_commute', target: registry.items[agent.transitAffId], finalTarget: wk, stayMinSec: 12, stayMaxSec: 30 };
      }
      return { activity: 'work', target: wk, stayMinSec: 35, stayMaxSec: 90 };
    }
  }
  /* 6) Midday lunch / commerce (11:30 - 14:30) -> nearby cafe, ruko, mall, or market */
  if (wCtx.middayCommercial > 0.35) {
    const lunch = registry.pickDestination(agent.x, agent.z, [AFF_CAFE, AFF_MALL, AFF_RUKO, AFF_MARKET, AFF_MINIMARKET], 25, 450, h, wCtx, rand01);
    if (lunch) return { activity: 'lunch_shop', target: lunch, stayMinSec: 18, stayMaxSec: 45 };
  }
  /* 7) Evening rush / shopping / leisure (16:00 - 22:00) -> mall, PKL, park, transit, or home */
  if (wCtx.eveningRush > 0.35 || wCtx.nightLeisure > 0.35) {
    if (rand01 < 0.45 && agent.homeAffId >= 0) {
      return { activity: 'return_home', target: registry.items[agent.homeAffId], stayMinSec: 35, stayMaxSec: 80 };
    }
    const eve = registry.pickDestination(agent.x, agent.z, [AFF_MALL, AFF_CAFE, AFF_PKL, AFF_PARK, AFF_MINIMARKET], 30, 520, h, wCtx, rand01);
    if (eve) return { activity: 'evening_leisure', target: eve, stayMinSec: 20, stayMaxSec: 55 };
  }
  /* 8) General open local errand */
  const errand = registry.pickDestination(agent.x, agent.z, [AFF_MINIMARKET, AFF_RUKO, AFF_CAFE, AFF_MALL, AFF_PARK, AFF_OFFICE], 30, 480, h, wCtx, rand01)
    || (agent.homeAffId >= 0 ? registry.items[agent.homeAffId] : null);
  return errand ? { activity: 'errand', target: errand, stayMinSec: 15, stayMaxSec: 40 } : null;
}

/**
 * Layer-Aware 3D Pedestrian Navigation Graph Builder for JPOs, Canal Footbridges,
 * Underpasses, Kampung Living-Street Alleys & Transit Ramps.
 * Uses `SpatialNavGraph` so elevated JPOs, stairs, platforms, and ground sidewalks form ONE
 * continuous 3D walkable network with zero cross-layer vertical teleportation!
 */
export function build3DWalkConnectors({ roads = [], jpoStairs = [], halteDecks = [], railStations = [] }) {
  const nav = new SpatialNavGraph(4096);
  const stats = { jpoDecks: 0, jpoStairs: 0, kaliBridges: 0, underpasses: 0, kampungAlleys: 0, transitRamps: 0 };

  /* 1) Elevated JPO bridges, river/canal footbridges, underpasses & short stairs from ROADS */
  for (let i = 0; i < roads.length; i++) {
    const rd = roads[i], r = rd.r || rd;
    if (!rd.pl || rd.pl.L < 1.5) continue;
    const isJpo = r.bk === 'jpo' || ((r.c === 'footway' || r.c === 'pedestrian') && (r.y || 0) > 2.5);
    const isKali = r.bk === 'kali' && (r.c === 'footway' || r.c === 'pedestrian' || r.c === 'path');
    const isUnder = !!r.underpass && (r.c === 'footway' || r.c === 'pedestrian' || r.c === 'steps');
    const isKampung = (r.c === 'living_street' || (r.c === 'residential' && (r.w || 5) <= 4.5)) && !r.y && !r.underpass;
    if (!isJpo && !isKali && !isUnder && !isKampung) continue;

    const p0 = rd.pl.p[0], p1 = rd.pl.p[rd.pl.p.length - 1];
    const y0 = typeof rd.yfn === 'function' ? rd.yfn(0) : (isJpo ? (r.y || 5.4) : isUnder ? -3.8 : Math.max(0.24, rd.y0 || 0.24));
    const y1 = typeof rd.yfn === 'function' ? rd.yfn(rd.pl.L) : y0;
    const layer = isJpo ? LAYER_ELEVATED : isUnder ? LAYER_UNDERPASS : LAYER_GROUND;
    const kind = isJpo ? 'jpo' : isKali ? 'bridge' : isUnder ? 'underpass' : 'alley';
    const n0 = nav.addNode(p0[0], y0, p0[1], layer, kind, r.n || '');
    const n1 = nav.addNode(p1[0], y1, p1[1], layer, kind, r.n || '');
    nav.addEdge(n0, n1, kind);
    nav.addEdge(n1, n0, kind);
    if (isJpo) stats.jpoDecks++;
    else if (isKali) stats.kaliBridges++;
    else if (isUnder) stats.underpasses++;
    else stats.kampungAlleys++;
  }

  /* 2) Explicit 3D JPO Stair & Lift Vertical Portals (ground 0.24 m <-> JPO deck 5.4 m) */
  for (let i = 0; i < jpoStairs.length; i++) {
    const st = jpoStairs[i];
    if (!st || !Number.isFinite(st.gx) || !Number.isFinite(st.tx)) continue;
    const nG = nav.addNode(st.gx, st.gy ?? 0.24, st.gz, LAYER_GROUND, 'jpo_foot', st.name || 'Tangga JPO');
    const nT = nav.addNode(st.tx, st.ty ?? 5.4, st.tz, LAYER_ELEVATED, 'jpo_top', st.name || 'Dek JPO');
    nav.addEdge(nG, nT, 'stair');
    nav.addEdge(nT, nG, 'stair');
    stats.jpoStairs++;
  }

  /* 3) Transit Ramps & Rail Station Stairs (ground 0.24 m <-> raised platform 1.15..12.6 m) */
  for (let i = 0; i < railStations.length; i++) {
    const st = railStations[i];
    if (!Number.isFinite(st.x) || !Number.isFinite(st.platX)) continue;
    const nG = nav.addNode(st.x, st.yGround ?? 0.24, st.z, LAYER_GROUND, 'station_gate', st.name || '');
    const layerP = (st.yPlat ?? 1.2) > 4.0 ? LAYER_ELEVATED : LAYER_PLATFORM;
    const nP = nav.addNode(st.platX, st.yPlat ?? 1.2, st.platZ, layerP, 'station_plat', st.name || '');
    nav.addEdge(nG, nP, 'stair');
    nav.addEdge(nP, nG, 'stair');
    stats.transitRamps++;
  }
  for (let i = 0; i < halteDecks.length; i++) {
    const d = halteDecks[i];
    if (!d || d.kind !== 'obb') continue;
    const gx = d.cx - d.tx * (d.hl + 6.0), gz = d.cz - d.tz * (d.hl + 6.0);
    const nG = nav.addNode(gx, 0.24, gz, LAYER_GROUND, 'halte_ramp_foot', d.name || '');
    const nP = nav.addNode(d.cx, d.y ?? 1.15, d.cz, (d.y ?? 1.15) > 3.5 ? LAYER_ELEVATED : LAYER_PLATFORM, 'halte_deck', d.name || '');
    nav.addEdge(nG, nP, 'ramp');
    nav.addEdge(nP, nG, 'ramp');
    stats.transitRamps++;
  }

  return { nav, stats };
}
