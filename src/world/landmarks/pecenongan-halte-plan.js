/* Halte TransJakarta Pecenongan (w1233820853): two platforms facing each other across the Ciliwung canal, joined by a passage over the water.
   VERIFIED (OSM footprint; Google satellite, 2026): Z-shaped plan, white roofs on both platforms, narrow white passage, vaulted covered footbridge w1497160583 to the west, steps w1287064034 into the north platform.
   INFERRED: heights, gate rhythm, glazing, interior fittings and the pile layout. */
export const PECENONGAN_HALTE_ID = 'w1233820853';
export const DECK = 1.4, EAVE = 4.35, PASS_EAVE = 3.75;
const frame = (x, z, a) => { const c = Math.cos(a), s = Math.sin(a); return { x, z, a, P: (u, v) => [x + c * u - s * v, z + s * u + c * v] }; };
/* v grows south. `bus` is the lane side, `v` the platform depth, inset from the mapped outline so the Koridor 2/8 lanes stay clear. */
export const NORTH = { ...frame(77, -1769.5, 0.1932), L: 23.4, v: [-2, 2.8], bus: -1, doors: 4 };
export const SOUTH = { ...frame(75.75, -1747.4, 0.205), L: 13.8, v: [-2.9, 2.2], bus: 1, doors: 2 };
const A = [78.25, -1766.55], B = [74.82, -1750.55];
export const PASS = { ...frame((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, Math.atan2(B[1] - A[1], B[0] - A[0])), L: Math.hypot(B[0] - A[0], B[1] - A[1]), w: 4.2 };
/* Opening of the passage in each platform's water-side wall, as [u, half-width] */
const localU = (f, [x, z]) => (x - f.x) * Math.cos(f.a) + (z - f.z) * Math.sin(f.a);
NORTH.gap = [localU(NORTH, A), PASS.w / 2]; SOUTH.gap = [localU(SOUTH, B), PASS.w / 2];
/* Stepped entrance at the west end of the north platform, rising from the canal-side footway */
export const STEPS = { u0: -NORTH.L / 2, v: 0.3, w: 2.4, n: 7, run: 0.36 };
export const BRIDGE = { a: [56.5, -1750.5], b: [61, -1771.5], w: 2.6 };
export function doors() {
  return [NORTH, SOUTH].flatMap(p => Array.from({ length: p.doors }, (_, i) => { const u = -p.L / 2 + (i + 0.5) * p.L / p.doors, v = p.bus < 0 ? p.v[0] : p.v[1], [x, z] = p.P(u, v), [ix, iz] = p.P(u, v - p.bus * 1.15); return { p, u, x, z, ix, iz, outX: -Math.sin(p.a) * p.bus, outZ: Math.cos(p.a) * p.bus }; }));
}
/* One walkable floor per platform, entered from `access` on its own bank: a shared one lets passengers cut straight across the water */
export const FLOORS = [NORTH, SOUTH].map(p => { const u = p.L / 2 - 0.7, a = p.v[0] + 0.7, b = p.v[1] - 0.7; return { p, ring: [p.P(-u, a), p.P(u, a), p.P(u, b), p.P(-u, b)], gate: p.P(-p.L / 2 + 2.6, (p.v[0] + p.v[1]) / 2), access: p === NORTH ? p.P(-p.L / 2 - 4, STEPS.v) : [57.5, -1750.2] }; });
/* Anything planted here would stand inside the station, its steps or the covered bridge */
export function inHalte(x, z, pad = 0) {
  for (const f of [NORTH, SOUTH, PASS]) { const dx = x - f.x, dz = z - f.z, u = dx * Math.cos(f.a) + dz * Math.sin(f.a), v = -dx * Math.sin(f.a) + dz * Math.cos(f.a), [v0, v1] = f.v || [-f.w / 2, f.w / 2], lo = f === NORTH ? -f.L / 2 - 4.2 : -f.L / 2; if (u > lo - pad && u < f.L / 2 + pad && v > v0 - pad && v < v1 + pad) return true; }
  const { a, b, w } = BRIDGE, dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) < w / 2 + pad;
}
