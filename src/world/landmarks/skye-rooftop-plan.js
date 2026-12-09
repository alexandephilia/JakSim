/* SKYE Rooftop Dining & Lounge, Menara BCA level 56 (w492250605). Pure layout data, no THREE.
   Every coordinate is local to the tower frame fBCA in thamrin-cfd-showcase.js: +u runs SE along Thamrin,
   -v faces Bundaran HI. Heights are metres above the Volume 1 cornice H_FIN.

   Evidence (aerial "SKYE from the sky" on Tripadvisor, terrace photos on deCODE and SKYE's Instagram, viewed 2026-12-08):
   VERIFIED  glass drum with a grey canopy ring at its base, dark terrace floor full of dining tables, a dense hedge band
             along the outer edges, one long rectangular pool on an outer edge, a grey-roofed bar pavilion by the drum,
             loungers along the infinity edge.
   INFERRED  pool on the Bundaran HI edge (the module already put it there), bar on the Sudirman side, sizes scaled
             from the photo against the 30 m slab.
   PROPOSED  table count and grid, SKYE channel letters on the canopy eave, planter trees. */

export const SKYE_DRUM = { uc: -3.2, vc: -1.0, rx: 15.6, rz: 11.8 };
/* Same bowed edges buildBowedFinFacade draws for Volume 1 (u0 -6, u1 24). */
export const SKYE_EDGES = {
  front: { u0: -6, u1: 24, vBase: -16, amp: 2.6, sign: -1 },
  back:  { u0: -6, u1: 24, vBase: 14,  amp: 2.2, sign: 1 },
  uWest: -5.6, uEnd: 23.7,
};
export const SKYE_DIMS = {
  floorTop: 0.22, railInset: 0.22, planterOut: 0.45, planterIn: 2.85, planterH: 0.95,
  canopyY: 3.45, canopyDepth: 3.2, sectorDeg: 95,
};
export const SKYE_POOL = { u0: 8.0, u1: 20.4, vInner: -11.4, edgeGap: 1.1 };
export const SKYE_BAR = { u0: 13.5, u1: 19.5, v0: 6.6, v1: 11.0, eave: 3.2, ridge: 4.25 };

const D2R = Math.PI / 180;
export const edgeV = (e, u) => e.vBase + e.sign * e.amp * Math.sin(Math.PI * (u - e.u0) / (e.u1 - e.u0));
/* Inward (towards the slab centre) is the opposite of each edge's outward sign. */
export const insetV = (e, u, d) => edgeV(e, u) - e.sign * d;

const range = (a, b, step) => { const n = Math.max(1, Math.ceil(Math.abs(b - a) / step)), o = []; for (let i = 0; i <= n; i++) o.push(a + (b - a) * i / n); return o; };

export function drumPoint(th, grow = 0) {
  const { uc, vc, rx, rz } = SKYE_DRUM;
  const u = uc + (rx + grow) * Math.cos(th), v = vc + (rz + grow) * Math.sin(th);
  let nu = Math.cos(th) / rx, nv = Math.sin(th) / rz; const l = Math.hypot(nu, nv); nu /= l; nv /= l;
  return { u, v, nu, nv };
}
export const inDrum = (u, v, m = 0) => {
  const { uc, vc, rx, rz } = SKYE_DRUM;
  return ((u - uc) / (rx + m)) ** 2 + ((v - vc) / (rz + m)) ** 2 < 1;
};

/* Terrace floor: the bowed slab minus the drum, as one simple polygon so the drum may cross the west edge. */
export function floorRing() {
  const { front, back, uWest, uEnd } = SKYE_EDGES, d = SKYE_DIMS.railInset - 0.02;
  const r = [];
  for (const u of range(uWest, uEnd, 1.5)) r.push([u, insetV(front, u, d)]);
  for (const u of range(uEnd, uWest, 1.5)) r.push([u, insetV(back, u, d)]);
  const thW = Math.acos((uWest - SKYE_DRUM.uc) / (SKYE_DRUM.rx - 0.12));
  for (const th of range(thW, -thW, 4 * D2R)) { const p = drumPoint(th, -0.12); r.push([p.u, p.v]); }
  return r;
}

/* Balustrade line along all three open edges, front to end to back. */
export function railLine() {
  const { front, back, uWest, uEnd } = SKYE_EDGES, d = SKYE_DIMS.railInset;
  const pts = [];
  for (const u of range(uWest, uEnd, 1.5)) pts.push([u, insetV(front, u, d)]);
  for (const u of range(uEnd, uWest, 1.5)) pts.push([u, insetV(back, u, d)]);
  return pts;
}

function bandRing(e, uA, uB) {
  const { planterOut: a, planterIn: b } = SKYE_DIMS, us = range(uA, uB, 1.2);
  return [...us.map(u => [u, insetV(e, u, a)]), ...us.slice().reverse().map(u => [u, insetV(e, u, b)])];
}
export function planters() {
  const { front, back } = SKYE_EDGES, { planterOut: a, planterIn: b } = SKYE_DIMS;
  const uE0 = 21.0, uE1 = SKYE_EDGES.uEnd - a + 0.2;
  const end = [[uE0, insetV(front, uE0, a)], [uE1, insetV(front, uE1, a)], [uE1, insetV(back, uE1, b)], [uE0, insetV(back, uE0, b)]];
  return [
    { id: 'front', ring: bandRing(front, -5.4, 5.6), line: range(-5.0, 5.2, 1.05).map(u => [u, insetV(front, u, (a + b) / 2)]) },
    { id: 'back',  ring: bandRing(back, -5.4, 23.45), line: range(-5.0, 23.0, 1.05).map(u => [u, insetV(back, u, (a + b) / 2)]) },
    { id: 'end',   ring: end, line: range(insetV(front, 22.2, 1.0), insetV(back, 22.2, b + 0.4), 1.05).map(v => [22.2, v]) },
  ];
}

export function poolRing() {
  const { u0, u1, vInner, edgeGap } = SKYE_POOL, us = range(u0, u1, 1.4);
  return [...us.map(u => [u, insetV(SKYE_EDGES.front, u, edgeGap)]), [u1, vInner], [u0, vInner]];
}
export function inPoly(ring, u, v) {
  let s = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ui, vi] = ring[i], [uj, vj] = ring[j];
    if ((vi > v) !== (vj > v) && u < (uj - ui) * (v - vi) / (vj - vi) + ui) s = !s;
  }
  return s;
}
export function distToRing(ring, u, v) {
  let best = Infinity;
  for (let i = 0; i < ring.length; i++) {
    const [ax, az] = ring[i], [bx, bz] = ring[(i + 1) % ring.length], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((u - ax) * dx + (v - az) * dz) / l2));
    best = Math.min(best, Math.hypot(u - ax - t * dx, v - az - t * dz));
  }
  return best;
}
const clearOf = (ring, u, v, m) => !inPoly(ring, u, v) && distToRing(ring, u, v) >= m;
export const barRing = () => { const b = SKYE_BAR; return [[b.u0, b.v0], [b.u1, b.v0], [b.u1, b.v1], [b.u0, b.v1]]; };

/* Canopy ring around the drum base; its depth shrinks where the full overhang would reach over the pool. */
export function canopy() {
  const pool = poolRing(), pls = planters(), bar = barRing(), S = SKYE_DIMS.sectorDeg * D2R, inner = [], outer = [], cols = [];
  const ths = range(-S, S, 6 * D2R);
  const raw = ths.map(th => {
    const p = drumPoint(th, 0.05);
    let d = SKYE_DIMS.canopyDepth;
    while (d > 0.6 && !clearOf(pool, p.u + p.nu * d, p.v + p.nv * d, 0.35)) d -= 0.1;
    return d;
  });
  /* Slope-limited envelope: the eave eases in over neighbouring facets instead of stepping at the pool. */
  const depth = raw.map((_, i) => Math.min(...raw.map((r, j) => r + Math.abs(i - j) * 0.4)));
  ths.forEach((th, i) => {
    const p = drumPoint(th, 0.05), d = depth[i];
    inner.push([p.u, p.v]); outer.push([p.u + p.nu * d, p.v + p.nv * d]);
    const cu = p.u + p.nu * (d - 0.4), cv = p.v + p.nv * (d - 0.4);
    if (i % 2 === 0 && d >= 2.2 && clearOf(bar, cu, cv, 0.5) && pls.every(q => clearOf(q.ring, cu, cv, 0.3))) cols.push([cu, cv]);
  });
  return { inner, outer, ring: [...inner, ...outer.slice().reverse()], cols, ths };
}

const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

/* Daybeds along the pool's inner edge, long axis across the pool edge. */
export function daybeds() {
  const o = [];
  for (let u = 10.6; u <= 19.8; u += 1.55) o.push({ u, v: SKYE_POOL.vInner + 1.55, len: 1.95, w: 0.82 });
  return o;
}

/* Dining tables on a 2.45 m grid, kept off the drum, the pool and its daybeds, the bar, the planters, the canopy posts
   and the axial aisle from the drum door to the SE end. */
export function tables() {
  const fl = floorRing(), pool = poolRing(), bar = barRing(), cn = canopy(), beds = daybeds(), pl = planters();
  const o = [];
  for (let u = -4.4; u <= 22.0; u += 2.45) for (let v = -14.6; v <= 13.4; v += 2.45) {
    if (v > -2.3 && v < 0.3 && u > 9.5) continue;
    if (!inPoly(fl, u, v) || distToRing(fl, u, v) < 1.1) continue;
    if (inDrum(u, v, 1.35)) continue;
    if (!clearOf(pool, u, v, 1.3) || !clearOf(bar, u, v, 1.4)) continue;
    if (pl.some(p => !clearOf(p.ring, u, v, 1.0))) continue;
    if (cn.cols.some(([cu, cv]) => Math.hypot(u - cu, v - cv) < 1.1)) continue;
    if (beds.some(b => Math.abs(u - b.u) < 1.3 && Math.abs(v - b.v) < 2.1)) continue;
    const h = hash(u, v);
    o.push({ u, v, seats: h < 0.35 ? 2 : 4, rot: h * Math.PI });
  }
  return o;
}

/* Small rooftop trees standing in the planter soil. */
export function planterTrees() {
  const { front, back } = SKYE_EDGES, m = (SKYE_DIMS.planterOut + SKYE_DIMS.planterIn) / 2;
  return [[-2.0, insetV(front, -2.0, m)], [3.2, insetV(front, 3.2, m)], [-3.0, insetV(back, -3.0, m)],
    [4.6, insetV(back, 4.6, m)], [11.2, insetV(back, 11.2, m)], [22.2, -4.0], [22.2, 4.5]]
    .map(([u, v], i) => ({ u, v, s: 0.85 + 0.3 * hash(i, 7) }));
}

/* Recessed warm uplights set into the inner face of the front and back planters, about every 3.4 m. */
export function uplights() {
  const { front, back } = SKYE_EDGES, f = SKYE_DIMS.planterIn, o = [];
  for (const u of range(-4.6, 5.0, 3.4)) o.push({ u, v: insetV(front, u, f), side: 1 });
  for (const u of range(-4.6, 22.6, 3.4)) o.push({ u, v: insetV(back, u, f), side: -1 });
  return o.filter(p => !inDrum(p.u, p.v, 0.6) && !inPoly(barRing(), p.u, p.v + p.side * 0.5));
}
