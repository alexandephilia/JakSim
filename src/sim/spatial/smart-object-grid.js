/**
 * Unified Spatial Awareness Layer: Smart Object Registry + 16m Influence Map & Shelter Grid
 * (Pure ES Module, Zero Three.js, Deterministic, Zero Hot-Loop Allocations).
 *
 * Bridges world geometry (`worldSimRegistry`, `WORLD_ANCHORS`, buildings, canopies, parks)
 * directly to agent decision-making:
 *  1. Smart Objects: advertise real Indonesian urban affordances (`buy_coffee`, `buy_food`,
 *     `shop`, `medical_care`, `emergency_dispatch`, `pray`, `sit`, `park_moto`, `play_sport`),
 *     capacity, open hours, interaction slots, and shelter value.
 *  2. 16m Influence Map (4 typed channels: `shelter`, `hazard`, `crowd`, `noise`): O(1) spatial
 *     queries for rain shelter, danger avoidance, crowd density, and ambient activity.
 */

export const INFLUENCE_CELL_M = 16;

const SMART_ACTION_HOURS = Object.freeze({
  warung: { actions: ['buy_coffee', 'buy_food', 'shelter_rain'], open: [5, 23], cap: 4, shelter: 0.72 },
  retail: { actions: ['shop', 'buy_food', 'shelter_rain'], open: [7, 22], cap: 6, shelter: 0.85 },
  office_lobby: { actions: ['work', 'shelter_rain'], open: [7, 20], cap: 12, shelter: 0.92 },
  apartment_lobby: { actions: ['home', 'shelter_rain'], open: [0, 24], cap: 12, shelter: 0.92 },
  mall_lobby: { actions: ['shop', 'buy_food', 'shelter_rain'], open: [10, 22], cap: 24, shelter: 0.96 },
  damkar: { actions: ['emergency_dispatch', 'shelter_rain'], open: [0, 24], cap: 6, shelter: 0.90 },
  polisi: { actions: ['emergency_dispatch', 'report_crime', 'shelter_rain'], open: [0, 24], cap: 6, shelter: 0.90 },
  kesehatan: { actions: ['medical_care', 'emergency_dispatch', 'shelter_rain'], open: [0, 24], cap: 10, shelter: 0.92 },
  bench: { actions: ['sit', 'rest'], open: [0, 24], cap: 2, shelter: 0.15 },
  school_court: { actions: ['play_sport', 'gather'], open: [6, 18], cap: 12, shelter: 0.10 },
  door: { actions: ['home', 'shelter_rain'], open: [0, 24], cap: 4, shelter: 0.80 },
});

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function isOpenAtHour(open, hour) {
  if (!open || !Number.isFinite(hour)) return true;
  const h = ((hour % 24) + 24) % 24;
  if (open[0] === 0 && open[1] === 24) return true;
  return open[0] <= open[1] ? (h >= open[0] && h <= open[1]) : (h >= open[0] || h <= open[1]);
}

export function createSmartObjectAndInfluenceSystem(opts = {}) {
  const slab = opts.slab || [-4450, -1985, 1185, 7150];
  const x0 = Math.floor(slab[0] / INFLUENCE_CELL_M) * INFLUENCE_CELL_M;
  const z0 = Math.floor(slab[1] / INFLUENCE_CELL_M) * INFLUENCE_CELL_M;
  const nx = Math.max(16, Math.ceil((slab[2] - x0) / INFLUENCE_CELL_M) + 1);
  const nz = Math.max(16, Math.ceil((slab[3] - z0) / INFLUENCE_CELL_M) + 1);
  const totalCells = nx * nz;

  // Compact typed influence arrays (4 channels: shelter, hazard, crowd, noise)
  const shelterArr = new Float32Array(totalCells);
  const hazardArr = new Float32Array(totalCells);
  const crowdArr = new Float32Array(totalCells);
  const noiseArr = new Float32Array(totalCells);

  const OBJECT_CELL_M = 48;
  const objectsById = new Map();
  const objectGrid = new Map();
  const allObjects = [];

  function cellIdx(x, z) {
    const ix = Math.floor((x - x0) / INFLUENCE_CELL_M);
    const iz = Math.floor((z - z0) / INFLUENCE_CELL_M);
    if (ix < 0 || ix >= nx || iz < 0 || iz >= nz) return -1;
    return iz * nx + ix;
  }

  function stampChannel(arr, x, z, radiusM, value, mode = 'max') {
    const radCells = Math.max(0, Math.ceil(radiusM / INFLUENCE_CELL_M));
    const cx = Math.floor((x - x0) / INFLUENCE_CELL_M);
    const cz = Math.floor((z - z0) / INFLUENCE_CELL_M);
    const r2 = Math.max(1, radiusM * radiusM);
    for (let dz = -radCells; dz <= radCells; dz++) {
      const iz = cz + dz;
      if (iz < 0 || iz >= nz) continue;
      for (let dx = -radCells; dx <= radCells; dx++) {
        const ix = cx + dx;
        if (ix < 0 || ix >= nx) continue;
        const wx = x0 + (ix + 0.5) * INFLUENCE_CELL_M;
        const wz = z0 + (iz + 0.5) * INFLUENCE_CELL_M;
        const d2 = (wx - x) * (wx - x) + (wz - z) * (wz - z);
        if (radCells > 0 && d2 > r2) continue;
        const falloff = radCells === 0 ? 1 : Math.max(0, 1 - Math.sqrt(d2) / Math.max(1, radiusM));
        const v = clamp01(value * (0.35 + 0.65 * falloff));
        const idx = iz * nx + ix;
        arr[idx] = mode === 'add' ? clamp01(arr[idx] + v) : Math.max(arr[idx], v);
      }
    }
  }

  function registerSmartObject(spec) {
    if (!spec || !spec.id || !Number.isFinite(spec.x) || !Number.isFinite(spec.z)) return null;
    if (objectsById.has(spec.id)) return objectsById.get(spec.id);
    const preset = SMART_ACTION_HOURS[spec.kind] || SMART_ACTION_HOURS.door;
    const obj = {
      id: spec.id,
      kind: spec.kind || 'door',
      name: spec.name || spec.kind || 'venue',
      x: +spec.x,
      z: +spec.z,
      actions: Array.isArray(spec.actions) ? spec.actions : preset.actions,
      capacity: Math.max(1, spec.capacity | 0 || preset.cap),
      occupied: 0,
      open: spec.open || preset.open,
      shelterValue: Number.isFinite(spec.shelterValue) ? clamp01(spec.shelterValue) : preset.shelter,
      provenance: spec.provenance || 'verified',
    };
    objectsById.set(obj.id, obj);
    allObjects.push(obj);
    const gx = Math.floor(obj.x / OBJECT_CELL_M);
    const gz = Math.floor(obj.z / OBJECT_CELL_M);
    const k = `${gx},${gz}`;
    let bucket = objectGrid.get(k);
    if (!bucket) { bucket = []; objectGrid.set(k, bucket); }
    bucket.push(obj);

    if (obj.shelterValue > 0.25) {
      stampChannel(shelterArr, obj.x, obj.z, 14, obj.shelterValue, 'max');
    }
    return obj;
  }

  function queryNearestSmartObject(x, z, action, hour = 12, maxDistM = 140) {
    const span = Math.max(1, Math.ceil(maxDistM / OBJECT_CELL_M));
    const gx = Math.floor(x / OBJECT_CELL_M);
    const gz = Math.floor(z / OBJECT_CELL_M);
    let best = null;
    let bestD2 = maxDistM * maxDistM;
    for (let dx = -span; dx <= span; dx++) {
      for (let dz = -span; dz <= span; dz++) {
        const bucket = objectGrid.get(`${gx + dx},${gz + dz}`);
        if (!bucket) continue;
        for (let i = 0; i < bucket.length; i++) {
          const obj = bucket[i];
          if (obj.occupied >= obj.capacity) continue;
          if (action && !obj.actions.includes(action)) continue;
          if (!isOpenAtHour(obj.open, hour)) continue;
          const ex = obj.x - x, ez = obj.z - z;
          const d2 = ex * ex + ez * ez;
          if (d2 < bestD2) { bestD2 = d2; best = obj; }
        }
      }
    }
    return best ? { object: best, distM: Math.sqrt(bestD2) } : null;
  }

  function reserveSlot(id) {
    const obj = objectsById.get(id);
    if (!obj || obj.occupied >= obj.capacity) return false;
    obj.occupied++;
    return true;
  }

  function releaseSlot(id) {
    const obj = objectsById.get(id);
    if (!obj || obj.occupied <= 0) return false;
    obj.occupied--;
    return true;
  }

  function sampleInfluence(x, z, out = null) {
    const idx = cellIdx(x, z);
    const res = out || { shelter: 0, hazard: 0, crowd: 0, noise: 0 };
    if (idx < 0) {
      res.shelter = 0; res.hazard = 0; res.crowd = 0; res.noise = 0;
      return res;
    }
    res.shelter = shelterArr[idx];
    res.hazard = hazardArr[idx];
    res.crowd = crowdArr[idx];
    res.noise = noiseArr[idx];
    return res;
  }

  function findBestShelter(x, z, maxDistM = 96) {
    const radCells = Math.max(1, Math.ceil(maxDistM / INFLUENCE_CELL_M));
    const cx = Math.floor((x - x0) / INFLUENCE_CELL_M);
    const cz = Math.floor((z - z0) / INFLUENCE_CELL_M);
    let bestScore = 0;
    let bestX = x, bestZ = z, bestShelter = 0;
    for (let dz = -radCells; dz <= radCells; dz++) {
      const iz = cz + dz;
      if (iz < 0 || iz >= nz) continue;
      for (let dx = -radCells; dx <= radCells; dx++) {
        const ix = cx + dx;
        if (ix < 0 || ix >= nx) continue;
        const idx = iz * nx + ix;
        const sh = shelterArr[idx];
        if (sh < 0.35) continue;
        const hz = hazardArr[idx];
        const wx = x0 + (ix + 0.5) * INFLUENCE_CELL_M;
        const wz = z0 + (iz + 0.5) * INFLUENCE_CELL_M;
        const d = Math.hypot(wx - x, wz - z);
        if (d > maxDistM) continue;
        const score = (sh - hz * 1.4) / (1 + d * 0.035);
        if (score > bestScore) {
          bestScore = score;
          bestX = wx; bestZ = wz; bestShelter = sh;
        }
      }
    }
    return bestScore > 0 ? { x: bestX, z: bestZ, shelter: bestShelter, score: bestScore } : null;
  }

  /** Hydrate Smart Objects + Shelter/Crowd/Noise Fields from live world state (`WORLD_ANCHORS` + `worldSimRegistry`). */
  function hydrateFromWorld(ctx) {
    const wa = ctx?.WORLD_ANCHORS;
    if (wa?.serviceStations) {
      for (let i = 0; i < wa.serviceStations.length; i++) {
        const s = wa.serviceStations[i];
        registerSmartObject({
          id: `so_svc_${s.id}`,
          kind: s.kind,
          name: s.name,
          x: s.outX ?? s.x,
          z: s.outZ ?? s.z,
          provenance: s.provenance || 'verified',
        });
      }
    }
    if (wa?.parkingSlots) {
      for (let i = 0; i < wa.parkingSlots.length && i < 1500; i++) {
        const ps = wa.parkingSlots[i];
        if (!Number.isFinite(ps.x) || !Number.isFinite(ps.z)) continue;
        registerSmartObject({
          id: `so_park_${i}`,
          kind: 'retail',
          name: ps.source || 'Parkir',
          x: ps.x,
          z: ps.z,
          actions: ps.kind === 'moto' ? ['park_moto'] : ['park_vehicle', 'park_moto'],
          open: [0, 24],
          capacity: 4,
          shelterValue: 0.25,
          provenance: 'named',
        });
      }
    }
    if (wa?.seats) {
      for (let i = 0; i < wa.seats.length && i < 3000; i++) {
        const st = wa.seats[i];
        if (!Number.isFinite(st.x) || !Number.isFinite(st.z)) continue;
        registerSmartObject({
          id: `so_seat_${i}`,
          kind: 'bench',
          name: st.source || 'Bangku',
          x: st.x,
          z: st.z,
          provenance: 'named',
        });
      }
    }
    const portals = ctx?.worldSimRegistry?.portals;
    if (Array.isArray(portals)) {
      for (let i = 0; i < portals.length; i++) {
        const p = portals[i];
        if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.z)) continue;
        registerSmartObject({
          id: `so_p_${p.id}`,
          kind: p.kind || 'door',
          name: p.owner || p.id,
          x: p.outX ?? p.x,
          z: p.outZ ?? p.z,
          provenance: 'named',
        });
      }
    }
    // Hydrate compiled citywide building portals (all retail, malls, offices, civic, transit + 1 home door per 48m cell)
    const bp = ctx?.worldSimRegistry?.getPackedBuildingPortals?.() || ctx?.worldSimRegistry?.buildingPortals;
    if (bp && bp.count > 0) {
      const KIND_MAP = ['door', 'retail', 'mall_lobby', 'office_lobby', 'kesehatan', 'retail', 'door'];
      const MAX_BP_OBJECTS = 22000;
      const seenHomeCell = new Set();
      let added = 0;
      for (let i = 0; i < bp.count && added < MAX_BP_OBJECTS; i++) {
        const k = bp.kind[i] | 0;
        const x = bp.outX[i], z = bp.outZ[i];
        if (!Number.isFinite(x) || !Number.isFinite(z)) continue;
        if (k === 0 || k === 6) {
          // Ensure every 48m residential cell has at least one shelter/home Smart Object without flooding memory
          const ck = `${Math.floor(x / 48)},${Math.floor(z / 48)}`;
          if (seenHomeCell.has(ck)) continue;
          seenHomeCell.add(ck);
        }
        const soKind = KIND_MAP[k] || 'door';
        const obj = registerSmartObject({
          id: `so_bp_${i}`,
          kind: soKind,
          name: soKind,
          x,
          z,
          provenance: bp.source[i] === 1 ? 'verified' : 'named',
        });
        if (obj) {
          added++;
          if (k === 2 || k === 5) stampChannel(crowdArr, x, z, 28, 0.55, 'max');
          if (k === 1 || k === 2 || k === 5) stampChannel(noiseArr, x, z, 22, 0.42, 'max');
        }
      }
    }
    return audit();
  }

  function audit() {
    let shelteredCells = 0;
    for (let i = 0; i < totalCells; i++) if (shelterArr[i] >= 0.4) shelteredCells++;
    return {
      smartObjects: allObjects.length,
      gridDims: [nx, nz],
      cellSizeM: INFLUENCE_CELL_M,
      shelteredCells,
    };
  }

  return {
    registerSmartObject,
    queryNearestSmartObject,
    reserveSlot,
    releaseSlot,
    stampShelter: (x, z, r, v) => stampChannel(shelterArr, x, z, r, v, 'max'),
    stampHazard: (x, z, r, v) => stampChannel(hazardArr, x, z, r, v, 'max'),
    stampCrowd: (x, z, r, v) => stampChannel(crowdArr, x, z, r, v, 'add'),
    stampNoise: (x, z, r, v) => stampChannel(noiseArr, x, z, r, v, 'max'),
    clearDynamicInfluence: () => { hazardArr.fill(0); crowdArr.fill(0); },
    sampleInfluence,
    findBestShelter,
    hydrateFromWorld,
    audit,
  };
}
