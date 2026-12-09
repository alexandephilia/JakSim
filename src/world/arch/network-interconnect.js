/**
 * Cross-Region Road, Tollway, Rail & Transit Interconnectivity Engine (Pure ES Module, Zero Three.js).
 *
 * Derives 100% of its spatial intelligence directly from raw OSM road (`k:'r'`), rail (`k:'l'`),
 * and station (`t:'train_station'`) polylines/footprints with ZERO hardcoded coordinate bounds,
 * so expanding JakSim to new Jakarta/Jabodetabek regions automatically inherits:
 *   1. Road Cross-Section Decomposition (carriageway, lanes, sidewalk, drain/curb, busway, setback).
 *   2. Toll & Elevated Viaduct Awareness (`motorway`/`motorway_link`/flyover overhang & clearance).
 *   3. Rail Corridor & TOD Awareness (KRL / MRT / LRT at-grade vs elevated tracks + station radius).
 *   4. Cross-Region Corridor Connectivity (which arterials, tolls, and rail lines link adjacent zones).
 */

import { SIDEWALK_ROAD_CLASSES, SIDEWALK_STRIP_M } from '../buildings/civic-taxonomy.js';

const SIDEWALK_SET = new Set(SIDEWALK_ROAD_CLASSES);
const TOLL_RE = /^(motorway|motorway_link)$/;
const ARTERIAL_RE = /^(motorway|motorway_link|trunk|trunk_link|primary|primary_link|secondary|secondary_link|busway)$/;

function distPtSeg2D(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az;
  const l2 = dx * dx + dz * dz;
  const t = l2 > 1e-8 ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2)) : 0;
  const cx = ax + dx * t, cz = az + dz * t;
  return { d: Math.hypot(px - cx, pz - cz), cx, cz, t };
}

function classifyRailKind(name = '', elevY = 0) {
  const s = String(name || '');
  if (/\bmrt\b/i.test(s)) return 'mrt';
  if (/\blrt\b/i.test(s)) return 'lrt';
  if (/kereta\s*api|krl|commuter|bogor|bekasi|rangkas|tangerang|bandara|lingkar|cikarang/i.test(s)) return 'krl';
  return elevY >= 4 ? 'elevated_rail' : 'krl';
}

function classifyRoadHierarchy(cls = '') {
  if (/^motorway/.test(cls)) return 'tollway';
  if (/^busway/.test(cls)) return 'transjakarta_busway';
  if (/^trunk/.test(cls)) return 'urban_arterial_trunk';
  if (/^primary/.test(cls)) return 'primary_arterial';
  if (/^secondary/.test(cls)) return 'secondary_collector';
  if (/^tertiary/.test(cls)) return 'tertiary_collector';
  if (/^(residential|unclassified|living_street)/.test(cls)) return 'neighborhood_street';
  if (/^service/.test(cls)) return 'service_access';
  return 'pedestrian_gang';
}

/**
 * Decompose the real-world street cross-section facing a building parcel.
 */
export function solveRoadCrossSection(road = {}, parcel = {}) {
  const cls = String(road.cls || road.nearestGroundClass || '').toLowerCase();
  const carriagewayW = Number.isFinite(road.widthM) ? road.widthM
    : (Number.isFinite(road.nearestGroundWidthM) ? road.nearestGroundWidthM : 5.0);
  const hasSidewalk = SIDEWALK_SET.has(cls);
  const sidewalkW = hasSidewalk ? SIDEWALK_STRIP_M : 0;
  const privateSetbackM = Math.max(0, Number(parcel.privateSetbackM ?? 0));
  const roadClass = Number(road.roadClass ?? 0);
  const isTollAdjacent = !!road.isTollAdjacent;
  const hasBusway = cls === 'busway' || !!road.hasBuswayNearby;
  const curbStyle = (roadClass >= 4 || isTollAdjacent) ? 'yw' : 'bw';
  const medianRole = isTollAdjacent ? 'toll_separator'
    : (roadClass >= 4 ? 'arterial_divider' : 'none');

  return {
    roadHierarchy: classifyRoadHierarchy(cls),
    roadClass,
    carriagewayW: Number(carriagewayW.toFixed(1)),
    estimatedLanes: Math.max(1, Math.round(carriagewayW / 3.2)),
    hasSidewalk,
    sidewalkW,
    drainGrateW: hasSidewalk || roadClass >= 2 ? 0.42 : 0,
    curbStyle,
    medianRole,
    hasBusway,
    privateSetbackM: Number(privateSetbackM.toFixed(2)),
    totalCorridorHalfW: Number((carriagewayW * 0.5 + sidewalkW + privateSetbackM).toFixed(2)),
  };
}

/**
 * Build a spatial interconnectivity index over ALL roads, tollways, rail lines, and transit stations.
 * Works identically for any map size or future expansion with zero hardcoded coordinates.
 */
export function createNetworkInterconnectIndex(roads = [], rails = [], stations = [], opts = {}) {
  const CS = opts.cellSize || 64;
  const tollGrid = new Map();
  const railGrid = new Map();
  const buswayGrid = new Map();
  const tollSegs = [];
  const railSegs = [];
  const arterialWays = [];

  const insertSeg = (grid, seg, pad) => {
    const gx0 = Math.floor((Math.min(seg.ax, seg.bx) - pad) / CS);
    const gx1 = Math.floor((Math.max(seg.ax, seg.bx) + pad) / CS);
    const gz0 = Math.floor((Math.min(seg.az, seg.bz) - pad) / CS);
    const gz1 = Math.floor((Math.max(seg.az, seg.bz) + pad) / CS);
    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gz = gz0; gz <= gz1; gz++) {
        const k = `${gx},${gz}`;
        let arr = grid.get(k);
        if (!arr) { arr = []; grid.set(k, arr); }
        arr.push(seg);
      }
    }
  };

  for (let i = 0; i < roads.length; i++) {
    const rd = roads[i];
    const pts = rd?.pts || rd?.p;
    if (!pts || pts.length < 2) continue;
    const isPairs = Array.isArray(pts[0]);
    const cls = String(rd.c || rd.cls || '').toLowerCase();
    const hw = Math.max(2.0, Number(rd.w || 6) * 0.5);
    const elevY = Number(rd.y || 0);
    const isElevated = elevY > 0.6 || rd.bk === 'fly' || rd.bk === 'tol_merak';
    const isToll = TOLL_RE.test(cls) || rd.bk === 'tol_merak' || /\btol\b|toll/i.test(rd.n || '');
    const isBusway = cls === 'busway';
    const name = String(rd.n || '').trim();

    if (ARTERIAL_RE.test(cls) || isToll) {
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
      const nPts = isPairs ? pts.length : (pts.length >> 1);
      for (let k = 0; k < nPts; k++) {
        const x = isPairs ? pts[k][0] : pts[k * 2];
        const z = isPairs ? pts[k][1] : pts[k * 2 + 1];
        if (x < x0) x0 = x; if (x > x1) x1 = x;
        if (z < z0) z0 = z; if (z > z1) z1 = z;
      }
      arterialWays.push({ id: rd.id || '', name, cls, isToll, isBusway, isElevated, x0, x1, z0, z1 });
    }

    if (!isToll && !isElevated && !isBusway) continue;
    const nPts = isPairs ? pts.length : (pts.length >> 1);
    for (let k = 0; k + 1 < nPts; k++) {
      const ax = isPairs ? pts[k][0] : pts[k * 2];
      const az = isPairs ? pts[k][1] : pts[k * 2 + 1];
      const bx = isPairs ? pts[k + 1][0] : pts[(k + 1) * 2];
      const bz = isPairs ? pts[k + 1][1] : pts[(k + 1) * 2 + 1];
      if (Math.hypot(bx - ax, bz - az) < 0.25) continue;
      const seg = { ax, az, bx, bz, hw, cls, name, isToll, isElevated, elevY };
      if (isToll || isElevated) {
        tollSegs.push(seg);
        insertSeg(tollGrid, seg, hw + 12);
      }
      if (isBusway) {
        insertSeg(buswayGrid, seg, hw + 12);
      }
    }
  }

  const railWays = [];
  for (let i = 0; i < rails.length; i++) {
    const rl = rails[i];
    const pts = rl?.pts || rl?.p;
    if (!pts || pts.length < 2) continue;
    const isPairs = Array.isArray(pts[0]);
    const elevY = Number(rl.y || 0);
    const isElevated = elevY >= 3.5;
    const name = String(rl.n || '').trim();
    const railKind = classifyRailKind(name, elevY);
    const nPts = isPairs ? pts.length : (pts.length >> 1);
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let k = 0; k < nPts; k++) {
      const x = isPairs ? pts[k][0] : pts[k * 2];
      const z = isPairs ? pts[k][1] : pts[k * 2 + 1];
      if (x < x0) x0 = x; if (x > x1) x1 = x;
      if (z < z0) z0 = z; if (z > z1) z1 = z;
    }
    railWays.push({ id: rl.id || '', name, railKind, isElevated, elevY, x0, x1, z0, z1 });
    for (let k = 0; k + 1 < nPts; k++) {
      const ax = isPairs ? pts[k][0] : pts[k * 2];
      const az = isPairs ? pts[k][1] : pts[k * 2 + 1];
      const bx = isPairs ? pts[k + 1][0] : pts[(k + 1) * 2];
      const bz = isPairs ? pts[k + 1][1] : pts[(k + 1) * 2 + 1];
      if (Math.hypot(bx - ax, bz - az) < 0.25) continue;
      const seg = { ax, az, bx, bz, hw: 3.6, name, railKind, isElevated, elevY };
      railSegs.push(seg);
      insertSeg(railGrid, seg, 16);
    }
  }

  const normStations = [];
  for (let i = 0; i < stations.length; i++) {
    const s = stations[i];
    if (!s || !Number.isFinite(s.cx) || !Number.isFinite(s.cz)) continue;
    normStations.push({ id: String(s.id || ''), name: String(s.n || s.name || 'Stasiun').trim(), cx: s.cx, cz: s.cz });
  }

  function queryGrid(grid, x, z, maxDist) {
    const r = Math.ceil(maxDist / CS);
    const gx0 = Math.floor(x / CS), gz0 = Math.floor(z / CS);
    let best = null;
    let bestEdge = maxDist;
    for (let dx = -r; dx <= r; dx++) {
      for (let dz = -r; dz <= r; dz++) {
        const arr = grid.get(`${gx0 + dx},${gz0 + dz}`);
        if (!arr) continue;
        for (let i = 0; i < arr.length; i++) {
          const seg = arr[i];
          const res = distPtSeg2D(x, z, seg.ax, seg.az, seg.bx, seg.bz);
          const edgeD = Math.max(0, res.d - seg.hw);
          if (edgeD < bestEdge) {
            bestEdge = edgeD;
            best = { ...seg, centerDistM: Number(res.d.toFixed(1)), edgeClearM: Number(edgeD.toFixed(1)) };
          }
        }
      }
    }
    return best;
  }

  function queryTollCorridor(x, z, maxDist = 90) {
    const hit = queryGrid(tollGrid, x, z, maxDist);
    if (!hit) return null;
    return {
      name: hit.name || (hit.isToll ? 'Jalan Tol' : 'Flyover'),
      cls: hit.cls,
      isToll: hit.isToll,
      isElevated: hit.isElevated,
      elevY: hit.elevY,
      centerDistM: hit.centerDistM,
      edgeClearM: hit.edgeClearM,
      isUnderViaduct: hit.isElevated && hit.edgeClearM <= 1.5,
    };
  }

  function queryRailCorridor(x, z, maxDist = 140) {
    const hit = queryGrid(railGrid, x, z, maxDist);
    if (!hit) return null;
    return {
      name: hit.name || 'Jalur Rel Kereta',
      railKind: hit.railKind,
      isElevated: hit.isElevated,
      elevY: hit.elevY,
      centerDistM: hit.centerDistM,
      edgeClearM: hit.edgeClearM,
      isUnderRailViaduct: hit.isElevated && hit.edgeClearM <= 2.0,
    };
  }

  function hasBuswayNearby(x, z, maxDist = 28) {
    return !!queryGrid(buswayGrid, x, z, maxDist);
  }

  function queryNearestStation(x, z, maxDist = 450) {
    let best = null;
    let bestD = maxDist;
    for (let i = 0; i < normStations.length; i++) {
      const st = normStations[i];
      const d = Math.hypot(x - st.cx, z - st.cz);
      if (d < bestD) {
        bestD = d;
        best = st;
      }
    }
    if (!best) return null;
    return {
      id: best.id,
      name: best.name,
      distM: Number(bestD.toFixed(1)),
      isTodZone: bestD <= 250,
    };
  }

  /**
   * Trace cross-region connectivity for any arbitrary bounding box `{ x0, z0, x1, z1 }`:
   * lists tollways, arterial spines, busways, rail lines, transit stations, and which
   * compass edges (`N`/`S`/`E`/`W`) they cross into neighboring zones.
   */
  function summarizeZoneInterconnectivity(bounds) {
    if (!bounds) return null;
    const { x0, z0, x1, z1 } = bounds;
    const pad = 35;
    const overlaps = (w) => !(w.x1 < x0 - pad || w.x0 > x1 + pad || w.z1 < z0 - pad || w.z0 > z1 + pad);
    const exits = (w) => {
      const dirs = [];
      if (w.z0 < z0 - 20) dirs.push('N');
      if (w.z1 > z1 + 20) dirs.push('S');
      if (w.x1 > x1 + 20) dirs.push('E');
      if (w.x0 < x0 - 20) dirs.push('W');
      return dirs;
    };

    const tollNames = new Map();
    const arterialNames = new Map();
    const railNames = new Map();
    let hasBuswayCorridor = false;

    const mergeLink = (map, name, dirs, meta) => {
      if (!name) return;
      let ent = map.get(name);
      if (!ent) { ent = { name, ...meta, connects: new Set() }; map.set(name, ent); }
      for (const d of dirs) ent.connects.add(d);
    };

    for (let i = 0; i < arterialWays.length; i++) {
      const w = arterialWays[i];
      if (!overlaps(w)) continue;
      if (w.isBusway) hasBuswayCorridor = true;
      const dirs = exits(w);
      if (w.isToll) mergeLink(tollNames, w.name || 'Jalan Tol', dirs, { elevated: w.isElevated });
      else if (w.name && /^(trunk|primary|secondary)/.test(w.cls)) mergeLink(arterialNames, w.name, dirs, { cls: w.cls });
    }
    for (let i = 0; i < railWays.length; i++) {
      const w = railWays[i];
      if (!overlaps(w)) continue;
      mergeLink(railNames, w.name || `${w.railKind.toUpperCase()} Corridor`, exits(w), { kind: w.railKind, elevated: w.isElevated });
    }
    const zoneStations = normStations
      .filter(s => s.cx >= x0 - 150 && s.cx <= x1 + 150 && s.cz >= z0 - 150 && s.cz <= z1 + 150)
      .map(s => s.name);

    const finalize = (m, limit = 8) => [...m.values()]
      .sort((a, b) => b.connects.size - a.connects.size || a.name.localeCompare(b.name))
      .slice(0, limit)
      .map(e => ({ ...e, connects: [...e.connects].sort() }));

    return {
      tollways: finalize(tollNames, 6),
      arterialCorridors: finalize(arterialNames, 10),
      railCorridors: finalize(railNames, 6),
      hasBuswayCorridor,
      stations: [...new Set(zoneStations)].slice(0, 8),
    };
  }

  return {
    queryTollCorridor,
    queryRailCorridor,
    hasBuswayNearby,
    queryNearestStation,
    solveRoadCrossSection,
    summarizeZoneInterconnectivity,
    counts: {
      tollSegments: tollSegs.length,
      railSegments: railSegs.length,
      stations: normStations.length,
    },
  };
}

/** Lazy-cached runtime accessor bound onto `ctx.networkIntel`. */
export function getNetworkInterconnectIntel(ctx) {
  if (!ctx) return null;
  if (ctx.networkIntel) return ctx.networkIntel;
  const roads = ctx.ROADS || [];
  const rails = ctx.RAILS || ctx.state?.RAILS || [];
  const stations = (ctx.MODB || [])
    .filter(b => b?.typ === 'stasiun' || b?.r?.t === 'train_station')
    .map(b => ({ id: b.r?.id, name: b.r?.n || b.r?._parcelPlaceName || 'Stasiun', cx: b.c?.[0], cz: b.c?.[1] }));
  ctx.networkIntel = createNetworkInterconnectIndex(roads, rails, stations);
  return ctx.networkIntel;
}
