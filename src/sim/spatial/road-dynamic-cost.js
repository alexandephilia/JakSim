/**
 * Unified Jakarta Road Intelligence: 5-Tier Hierarchy, Gang/Alley Network & Dynamic Edge Cost
 * (Pure ES Module, Zero Three.js, Deterministic, Zero Hot-Loop Allocations).
 *
 * Implements Jakarta's real multimodal road semantics:
 *  1. 5-Tier Road Hierarchy (`arterial` | `collector` | `local` | `gang_alley` | `footpath`)
 *     with explicit vehicle/pedestrian mode permissions (Jakarta `gang` allows motorbikes &
 *     pedestrians while blocking cars & buses!).
 *  2. Unified Dynamic Edge Cost combining base travel time, lane congestion, live rain/puddle
 *     slowdown, Sunday CFD non-bus closure, and disaster debris/structural blockage (`Infinity`
 *     triggers dynamic rerouting).
 */

export const ROAD_TIER = Object.freeze({
  ARTERIAL: 'arterial',
  COLLECTOR: 'collector',
  LOCAL: 'local',
  GANG_ALLEY: 'gang_alley',
  FOOTPATH: 'footpath',
});

/**
 * Classify an OSM road tag + carriageway width into Jakarta's 5-tier hierarchy & mode access matrix.
 */
export function classifyJakartaRoadTier(cls = '', widthM = 5.0) {
  const c = String(cls || '').toLowerCase();
  const w = Number.isFinite(widthM) ? widthM : 5.0;

  if (/^(motorway|trunk|primary)/.test(c)) {
    return {
      tier: ROAD_TIER.ARTERIAL,
      maxSpeedMps: /^motorway/.test(c) ? 22.2 : 13.9,
      access: { car: true, bus: true, moto: !/^motorway/.test(c), ped: false },
    };
  }
  if (c === 'busway') {
    return {
      tier: ROAD_TIER.ARTERIAL,
      maxSpeedMps: 13.9,
      access: { car: false, bus: true, moto: false, ped: false },
    };
  }
  if (/^(secondary|tertiary)/.test(c)) {
    return {
      tier: ROAD_TIER.COLLECTOR,
      maxSpeedMps: 11.1,
      access: { car: true, bus: true, moto: true, ped: true },
    };
  }
  if (/^(footway|steps|path|pedestrian|cycleway)$/.test(c)) {
    return {
      tier: ROAD_TIER.FOOTPATH,
      maxSpeedMps: 1.5,
      access: { car: false, bus: false, moto: false, ped: true },
    };
  }
  // Narrow Indonesian residential / living_street / service lanes (< 3.0 m) = authentic Jakarta Gang!
  if (w < 3.0 || c === 'alley' || c === 'living_street') {
    return {
      tier: ROAD_TIER.GANG_ALLEY,
      maxSpeedMps: 5.5,
      access: { car: false, bus: false, moto: true, ped: true },
    };
  }
  return {
    tier: ROAD_TIER.LOCAL,
    maxSpeedMps: 8.3,
    access: { car: true, bus: false, moto: true, ped: true },
  };
}

/**
 * Compute unified dynamic traversal cost (seconds) for an edge under live city conditions.
 * Returns `Infinity` when mode is forbidden, road is blocked by disaster/debris, or closed for CFD.
 */
export function computeDynamicEdgeCost(edge, mode = 'car', env = {}) {
  if (!edge) return Infinity;
  const profile = edge.profile || classifyJakartaRoadTier(edge.cls, edge.widthM);
  if (!profile.access[mode]) return Infinity;

  // Hard disaster blockage / collapse / severe flood
  if (edge.blocked || (edge.damage || 0) >= 0.85 || (edge.floodDepthM || 0) >= 0.45) {
    return Infinity;
  }
  // Sunday Car-Free Day (CFD) bans private cars & motorbikes on CFD corridor (TransJakarta bus + peds OK!)
  if (env.cfdActive && edge.isCfd && (mode === 'car' || mode === 'moto')) {
    return Infinity;
  }

  const lenM = Math.max(1, Number(edge.lengthM || 10));
  const baseSpeed = mode === 'ped' ? 1.45 : profile.maxSpeedMps;
  const baseSec = lenM / Math.max(0.5, baseSpeed);

  const congestion = Math.max(0, Math.min(1, Number(edge.congestion || 0)));
  const rain = Math.max(0, Math.min(1, Number(env.rainIntensity || 0)));
  const puddle = Math.max(0, Math.min(0.45, Number(edge.floodDepthM || 0)));
  const partialDmg = Math.max(0, Math.min(0.84, Number(edge.damage || 0)));

  // Motorbikes filter through traffic congestion more efficiently than cars/buses
  const congWeight = mode === 'moto' ? 1.15 : mode === 'ped' ? 0.25 : 2.6;
  const rainMul = 1 + rain * (mode === 'moto' ? 0.35 : 0.22) + puddle * 2.2;
  const dmgMul = 1 + partialDmg * 3.0;
  const congMul = 1 + congWeight * congestion * congestion;

  return baseSec * congMul * rainMul * dmgMul;
}

/**
 * Build a lightweight Road Intelligence summary & gang-network index over raw OSM road records (`REC.r`).
 */
export function createRoadIntelligence(roads = [], Qd = 0.5) {
  const counts = { arterial: 0, collector: 0, local: 0, gang_alley: 0, footpath: 0 };
  const gangEdges = [];
  const edgeById = new Map();

  for (let i = 0; i < roads.length; i++) {
    const rd = roads[i];
    if (!rd || !rd.p || rd.p.length < 4) continue;
    const widthM = Number.isFinite(rd.w) ? rd.w : 5.0;
    const profile = classifyJakartaRoadTier(rd.c, widthM);
    counts[profile.tier]++;

    let lengthM = 0;
    for (let j = 0; j + 3 < rd.p.length; j += 2) {
      lengthM += Math.hypot((rd.p[j + 2] - rd.p[j]) * Qd, (rd.p[j + 3] - rd.p[j + 1]) * Qd);
    }
    const edge = {
      id: rd.id || `r_${i}`,
      name: rd.n || '',
      cls: rd.c || '',
      widthM,
      lengthM: +lengthM.toFixed(1),
      profile,
      isCfd: /sudirman|thamrin/i.test(rd.n || ''),
      congestion: 0,
      floodDepthM: 0,
      damage: 0,
      blocked: false,
    };
    edgeById.set(edge.id, edge);
    if (profile.tier === ROAD_TIER.GANG_ALLEY) gangEdges.push(edge);
  }

  return {
    counts,
    gangEdges,
    getEdge: (id) => edgeById.get(id) || null,
    computeCost: (id, mode, env) => computeDynamicEdgeCost(edgeById.get(id), mode, env),
    setEdgeHazard: (id, { blocked, damage, floodDepthM, congestion } = {}) => {
      const e = edgeById.get(id);
      if (!e) return false;
      if (blocked !== undefined) e.blocked = !!blocked;
      if (Number.isFinite(damage)) e.damage = damage;
      if (Number.isFinite(floodDepthM)) e.floodDepthM = floodDepthM;
      if (Number.isFinite(congestion)) e.congestion = congestion;
      return true;
    },
    audit: () => ({ totalEdges: edgeById.size, gangEdges: gangEdges.length, counts: { ...counts } }),
  };
}
