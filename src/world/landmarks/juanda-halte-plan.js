/* Halte TransJakarta Juanda (w1233571414), median of Jl. Veteran / Jl. Ir. H. Juanda under the Bogor-line viaduct.
   VERIFIED (en.wikipedia Juanda (Transjakarta); detik 6 Mar 2023; Google photo Jun 2023): at-grade island platform, two levels
   (upper concourse, lower platform), nine gates each side, predominantly white since the 2023 reopening, rounded eastern end,
   rebuilt wider skybridge with lifts to the halte and to Stasiun Juanda; interior white soffit, dark grey clad columns, glass rails.
   INFERRED: storey heights, concourse extent (kept west of the viaduct deck so it meets the OSM skybridge at x 320), gate rhythm. */

export const JUANDA_HALTE_ID = 'w1233571414';
/* Spine through the OSM footprint: it kinks where the Koridor 2/8 lane bends at x 317. */
export const SPINE = [[287.2, -1716.4], [317.0, -1713.6], [350.6, -1716.0]];
/* Half-width of the island, every 2 m of spine: the OSM footprint is lens-shaped and the Koridor 2/8 lanes squeeze its east end,
   so each sample is the tighter of footprint edge and busway clearance (0.25 m off the lane edge), capped at 3.2 m. */
const HW_RAW = [3.4, 3.4, 3.6, 3.9, 4.1, 4.3, 4.6, 4.8, 5.1, 5.3, 5.5, 5.6, 5.7, 5.8, 5.9, 6.0, 5.8, 5.6, 5.3, 5.1, 4.9, 4.6, 4.4, 4.1, 3.9, 3.7, 3.4, 3.2, 3.0, 2.7, 2.5, 2.2];
export const HW_MAX = 3.2;
export const hwAt = s => { const i = Math.max(0, Math.min(HW_RAW.length - 1.001, s / 2)), k = Math.floor(i), t = i - k; return Math.min(HW_MAX, HW_RAW[k] * (1 - t) + HW_RAW[Math.min(k + 1, HW_RAW.length - 1)] * t); };
/* The concourse spans both bus lanes so the north and south skybridge ends land on it. */
export const W = 12.4;
export const Y = { deck: 1.05, roof: 4.55, cFloor: 5.6, cRoof: 9.0, railDeckUnder: 7.7 };
export const CONCOURSE = { s0: 19, s1: 34 };
export const VIADUCT_X = [322.5, 334.5];
export const GATES = 9;

const segLen = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
export const LENGTH = segLen(SPINE[0], SPINE[1]) + segLen(SPINE[1], SPINE[2]);

/* Point, tangent and left normal at arc length s along the spine. */
export function at(s) {
  let acc = 0;
  for (let i = 1; i < SPINE.length; i++) {
    const a = SPINE[i - 1], b = SPINE[i], L = segLen(a, b);
    if (s <= acc + L || i === SPINE.length - 1) {
      const t = Math.max(0, Math.min(1, (s - acc) / L)), tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L;
      return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, tx, tz, nx: -tz, nz: tx, ang: Math.atan2(tz, tx) };
    }
    acc += L;
  }
}

/* Gate centres on both platform edges, evenly spread over the straight run before the rounded end. */
export function gates() {
  const out = [], s0 = 4.5, s1 = LENGTH - hwAt(LENGTH) - 2.5;
  for (const side of [-1, 1]) for (let i = 0; i < GATES; i++) {
    const s = s0 + (s1 - s0) * (i + 0.5) / GATES, p = at(s);
    const h = hwAt(s);
    out.push({ s, side, h, x: p.x + p.nx * side * h, z: p.z + p.nz * side * h, ang: p.ang, n: i + 1 });
  }
  return out;
}

/* The concourse must stay west of the viaduct deck: no upper-level point may sit between the rail deck edges. */
export function concourseClear() {
  for (let s = CONCOURSE.s0; s <= CONCOURSE.s1; s += 0.5) for (const side of [-1, 1]) {
    const p = at(s), x = p.x + p.nx * side * W / 2;
    if (x > VIADUCT_X[0] && x < VIADUCT_X[1]) return false;
  }
  return true;
}
