/*
 * Plaza Indonesia north-east podium roof (w538319726, y = 27.5 m), between the Keraton block (w120691324,
 * east edge x -611.5) and The Plaza tower (w483368939, x >= -582.5, z >= 1060.5). Pure data in world metres.
 *
 * Registration: same Google satellite frame and +9.5 m roof-lean correction as club-olympus-plan.js; that
 * correction is cross-checked against the OSM-mapped roof pavilions (w1507033899/900/901/902), which land
 * within 3 m of the traced ones.
 * VERIFIED (satellite plan): a terracotta-paved roof garden crossed east-west by sinuous pale bands, with round
 *   green islands and a green strip on its north side; a row of dark boxes along its south edge; east of it a
 *   gridded glass roof light and two pale roof bulkheads.
 * INFERRED: exact garden outline. The Plaza tower lean hides part of this roof and the traced garden overlaps the
 *   OSM tower footprint by about 9 m, so the garden is clipped 2 m clear of that footprint. The dark boxes are
 *   read as louvred air-intake housings, the pale blocks as stair/lift bulkheads.
 * PROPOSED: species, benches, bollard lights, kerb height.
 * UNKNOWN: roof between this garden and the chiller yard (z 1013..1045), hidden by the tower in the imagery.
 */

export const NE_Y = 27.5;

/* Garden outline: west lobe runs south past the tower's west face; east arm stops 2 m short of its north face. */
export const NE_GARDEN = Object.freeze([
  [-609.5, 1045.0], [-557.0, 1045.0], [-557.0, 1058.5], [-584.5, 1058.5], [-584.5, 1069.0], [-609.5, 1069.0],
]);
export const NE_NORTH_BED = Object.freeze({ z0: 1045.6, z1: 1047.8, x0: -608.9, x1: -557.6 });

/* Sinuous bands: centreline z = zc + amp * sin(2pi (x - x0) / wave + phase), clipped to the garden. */
export const NE_BANDS = Object.freeze([
  { zc: 1053.0, amp: 1.8, wave: 17.0, phase: 0.0, x0: -608.4, x1: -558.2, w: 1.1 },
  { zc: 1063.2, amp: 1.3, wave: 13.0, phase: 0.0, x0: -608.4, x1: -585.6, w: 1.1 },
]);

/* Round raised lawn islands, each with one small canopy tree (SPEC index sp). */
/* Islands sit in the bays of the waves, alternating north and south of the main band as in the imagery. */
export const NE_ISLANDS = Object.freeze([
  { x: -604.2, z: 1050.5, r: 1.4, sp: 5, sc: 0.44 },
  { x: -587.2, z: 1050.5, r: 1.4, sp: 13, sc: 0.42 },
  { x: -570.2, z: 1050.5, r: 1.4, sp: 11, sc: 0.40 },
  { x: -595.7, z: 1055.5, r: 1.4, sp: 4, sc: 0.44 },
  { x: -578.7, z: 1055.5, r: 1.4, sp: 5, sc: 0.42 },
  { x: -561.7, z: 1055.5, r: 1.4, sp: 13, sc: 0.40 },
  { x: -605.2, z: 1059.6, r: 1.4, sp: 11, sc: 0.40 },
  { x: -592.2, z: 1059.4, r: 1.4, sp: 4, sc: 0.42 },
  { x: -598.7, z: 1066.2, r: 1.3, sp: 15, sc: 0.62 },
]);

/* Louvred intake housings on the south edge of the west lobe (u along x). */
export const NE_VENTS = Object.freeze([
  { cx: -606.2, cz: 1067.6, w: 3.4, d: 1.5, h: 1.3 },
  { cx: -602.6, cz: 1067.6, w: 3.0, d: 1.5, h: 1.3 },
  { cx: -589.6, cz: 1067.6, w: 3.4, d: 1.5, h: 1.3 },
]);

/* Teak-on-stone benches beside the bands, a = plan angle of the seat's long axis. */
export const NE_BENCHES = Object.freeze([
  { cx: -595.7, cz: 1049.3, a: 0 }, { cx: -578.7, cz: 1049.3, a: 0 }, { cx: -561.7, cz: 1049.3, a: 0 },
  { cx: -604.2, cz: 1056.9, a: 0 }, { cx: -570.2, cz: 1056.9, a: 0 },
]);

/* East of the garden: glass roof light and two bulkheads. */
export const NE_ROOFLIGHT = Object.freeze({ cx: -538.6, cz: 1049.0, len: 13.0, span: 7.6, a: Math.PI / 2 });
export const NE_BULKHEADS = Object.freeze([
  { cx: -549.8, cz: 1047.6, w: 4.2, d: 4.4, h: 3.1 },
  { cx: -549.8, cz: 1055.0, w: 4.2, d: 4.4, h: 2.6 },
]);

/* Retired: generic dome and barrel lights the satellite does not show on this roof. */
export const NE_RETIRED = Object.freeze(['octagonal -592,1038', 'barrel -564,1036', 'barrel -544,1034']);

/* ---------------- pure helpers ---------------- */
export function inPoly(x, z, r) {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, zi] = r[i], [xj, zj] = r[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
}
export function distToRing(x, z, r) {
  let d = Infinity;
  for (let i = 0; i < r.length; i++) {
    const [ax, az] = r[i], [bx, bz] = r[(i + 1) % r.length];
    const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    d = Math.min(d, Math.hypot(x - ax - t * dx, z - az - t * dz));
  }
  return d;
}
export function bandLine(b, step = 0.5) {
  const pts = [];
  for (let x = b.x0; x <= b.x1 + 1e-6; x += step) {
    pts.push([x, b.zc + b.amp * Math.sin((2 * Math.PI * (x - b.x0)) / b.wave + b.phase)]);
  }
  return pts;
}
/* Closed ribbon outline (left edge out, right edge back) around a band centreline. */
export function bandRibbon(b) {
  const c = bandLine(b);
  const L = [], R = [];
  for (let i = 0; i < c.length; i++) {
    const p = c[Math.max(0, i - 1)], q = c[Math.min(c.length - 1, i + 1)];
    const tx = q[0] - p[0], tz = q[1] - p[1], tl = Math.hypot(tx, tz);
    const nx = -tz / tl, nz = tx / tl;
    L.push([c[i][0] + nx * b.w / 2, c[i][1] + nz * b.w / 2]);
    R.push([c[i][0] - nx * b.w / 2, c[i][1] - nz * b.w / 2]);
  }
  return [...L, ...R.reverse()];
}
export function distToBands(x, z) {
  let d = Infinity;
  for (const b of NE_BANDS) for (const [px, pz] of bandLine(b, 0.25)) d = Math.min(d, Math.hypot(x - px, z - pz) - b.w / 2);
  return d;
}
export const SPEC_CR = Object.freeze({ 3: 3.0, 4: 3.5, 5: 3.8, 11: 4.2, 13: 3.8, 15: 2.3 });
export const crownOf = (t) => SPEC_CR[t.sp] * t.sc;
export function benchBox(b) {
  const c = Math.cos(b.a), s = Math.sin(b.a);
  return { cx: b.cx, cz: b.cz, u: [c, s], v: [-s, c], hu: 0.95, hv: 0.3 };
}
export function boxCorners(o) {
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [
    o.cx + o.u[0] * a * o.hu + o.v[0] * b * o.hv, o.cz + o.u[1] * a * o.hu + o.v[1] * b * o.hv]);
}
export const rectBox = (r) => ({ cx: r.cx, cz: r.cz, u: [1, 0], v: [0, 1], hu: r.w / 2, hv: r.d / 2 });
/* Bollard lights every ~6 m along each band, offset 1.1 m to the band's north side. */
export function bandLights() {
  const out = [];
  for (const b of NE_BANDS) {
    const c = bandLine(b, 0.5);
    for (let i = 6; i < c.length - 6; i += 12) {
      const [x, z] = c[i], [qx, qz] = c[i + 1], tl = Math.hypot(qx - x, qz - z);
      out.push([x + ((qz - z) / tl) * 1.15, z - ((qx - x) / tl) * 1.15]);
    }
  }
  return out;
}
