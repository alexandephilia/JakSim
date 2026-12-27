// One documented curb/edge pilot. This is a leaf shared by geometry, ground, and props.
export function isStreetGrammarPilot(search = '') {
  return new URLSearchParams(search).get('streetGrammar') === '1';
}
export const STREET_GRAMMAR_PILOT = isStreetGrammarPilot(
  typeof window === 'undefined' ? '' : window.location.search,
);
export const STREET_PILOT_BOUNDS = Object.freeze([-1035, 620, -920, 790]);
export function inStreetPilot(x, z) {
  const [x0, z0, x1, z1] = STREET_PILOT_BOUNDS;
  return STREET_GRAMMAR_PILOT && x >= x0 && x <= x1 && z >= z0 && z <= z1;
}

// Source: docs/research/kebon-kacang-ix-precinct.md (Apr–May 2025 Street View;
// existing west selokan beside No. 22/Kilat). Not a surveyed drain cross-section.
// The existing .14 m cover elevation is retained at entrances and yard seam.
const WEST_IX = 'w1250688970';
export const KEBON_IX_SELOKAN = Object.freeze({
  road: WEST_IX, x0: -971.975, x1: -971.025, z0: 683.75, z1: 709.25, y: 0.14,
  access: Object.freeze([[692.2, 697.8], [700.7, 707.5]].map(Object.freeze)),
});
const MIN_CLEARANCE = 0.53;
const SEARCH_W = 0.75;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => { const v = Math.min(1, Math.max(0, t)); return v * v * (3 - 2 * v); };

// Clip the visible cover against the live road/footway corridor index, never
// edit or register a new travel path. Abort if the original cover is no longer
// verifiably on the right frontage (e.g. relocated way, changed width).
export function buildKebonIxSelokan(roadIntel) {
  const road = roadIntel?.getRoad?.(WEST_IX);
  if (!road?.isDrive || !road.widthKnown || road.y !== 0 || road.underpass) return null;
  const { x0, x1, z0, z1, y, access } = KEBON_IX_SELOKAN;
  const outside = { driveOnly: false, maxDist: 8 };
  const ixOnly = { includeIds: new Set([WEST_IX]), maxDist: 8 };
  const clearance = (x, z) => roadIntel.minGroundEdgeClearance(x, z, outside);
  const knots = [z0, z1, z0 + 0.75, z1 - 0.75, ...access.flatMap(([a, b]) => [a - 0.75, a, b, b + 0.75])];
  for (let z = z0 + 0.75; z < z1; z += 0.75) knots.push(z);
  const rows = [];
  for (const z of [...new Set(knots)].sort((a, b) => a - b)) {
    const fromIx = roadIntel.minGroundEdgeClearance(x1, z, ixOnly);
    if (fromIx < MIN_CLEARANCE || fromIx > 2.5 || clearance(x1, z) < MIN_CLEARANCE) return null;
    const distanceToAccess = Math.min(...access.map(([a, b]) => Math.max(a - z, z - b, 0)));
    const relief = smooth(Math.min(distanceToAccess, z - z0, z1 - z) / 0.75);
    let lo = x1, hi = x1 + SEARCH_W;
    for (let i = 0; i < 11; i++) {
      const mid = (lo + hi) * 0.5;
      if (clearance(mid, z) >= MIN_CLEARANCE + 0.12) lo = mid;
      else hi = mid;
    }
    const edgeX = lerp(x1, lo, relief);
    rows.push([[x0, y, z], [lerp(x0, x1, 0.38), y, z], [lerp(x0, x1, 0.88), y - relief * 0.009, z], [edgeX, y - relief * 0.024, z]]);
  }
  const pos = [];
  const pushQuad = (a, b, c, d) => pos.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (let i = 1; i < rows.length; i++) {
    const a = rows[i - 1], b = rows[i];
    // Check every cell including the span and both edges; extra pad above means
    // triangulation between densely sampled rows remains outside the road.
    for (const t of [0, 0.5, 1]) {
      const z = lerp(a[0][2], b[0][2], t);
      for (const u of [0, 0.5, 1]) {
        const x = lerp(x0, lerp(a[3][0], b[3][0], t), u);
        if (clearance(x, z) < MIN_CLEARANCE) return null;
      }
    }
    for (let k = 0; k < 3; k++) pushQuad(a[k], b[k], b[k + 1], a[k + 1]);
    const ae = a[3], be = b[3];
    // Exposed, solid concrete cap face. No invented drain pipe, grate or water.
    pushQuad(ae, be, [be[0], -0.10, be[2]], [ae[0], -0.10, ae[2]]);
  }
  return { positions: pos, rows };
}
