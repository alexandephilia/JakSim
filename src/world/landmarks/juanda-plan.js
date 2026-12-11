/* Stasiun Juanda: centre line and cross-section limits. Pure data.
   VERIFIED on satellite and Street View (2025): two side platforms on the viaduct following its curve, terracotta gable roof about 165 m long with a grey ridge monitor and a cross roof, blue canted skirt with fins and louvres, cream parapet, timber eave soffit, gold STASIUN JUANDA letters, green railing along both streets.
   INFERRED: storey heights, stairs, shop units, furniture. */
const KNOTS = [[328, -1776], [328.5, -1810], [327.9, -1843], [325, -1891], [319, -1935], [310.3, -1977]];
export const STEP = 3, W = { edge: 4.05, wall: 9.4, plat: 11.5, rim: 12.1, eave: 13, fence: 12.5, walk: 14.2 };
export const Y = { floor: 4.6, top: 10.15, eave: 13.4, ridge: 18.3 };
export const ROOF_S = 36, CROSS_Z = -1879;

export const SPINE = (() => {
  const raw = [], K = [KNOTS[0], ...KNOTS, KNOTS[KNOTS.length - 1]];
  for (let i = 1; i < K.length - 2; i++) for (let k = 0; k < 40; k++) { const t = k / 40, c = j => 0.5 * (2 * K[i][j] + (K[i + 1][j] - K[i - 1][j]) * t + (2 * K[i - 1][j] - 5 * K[i][j] + 4 * K[i + 1][j] - K[i + 2][j]) * t * t + (3 * K[i][j] - K[i - 1][j] - 3 * K[i + 1][j] + K[i + 2][j]) * t ** 3); raw.push([c(0), c(1)]); }
  raw.push(KNOTS[KNOTS.length - 1]);
  const pts = []; let acc = 0, next = 0;
  for (let i = 1; i < raw.length; i++) { const [a, b] = [raw[i - 1], raw[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); while (next <= acc + l) { const t = (next - acc) / l; pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); next += STEP; } acc += l; }
  return pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / l, tz = (b[1] - a[1]) / l; return { x: p[0], z: p[1], tx, tz, nx: -tz, nz: tx, s: i * STEP }; });
})();
export const LAST = SPINE.length - 1, idx = s => Math.max(0, Math.min(LAST, Math.round(s / STEP)));
export const P = (i, w) => { const q = SPINE[i]; return [q.x + q.nx * w, q.z + q.nz * w]; };
export const outline = w => [...SPINE.map((_, i) => P(i, w)), ...SPINE.map((_, i) => P(LAST - i, -w))];
