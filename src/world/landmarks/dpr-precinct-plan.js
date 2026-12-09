/* Kompleks Parlemen DPR/MPR/DPD RI: one plan shared by the fence builder (senayan-gbk-dpr.js), the traffic ban
   (src/sim/traffic.js), the Stage-0 screen planting (trees-wind-bakes.js) and the SW grounds (jaksel-iconic-venues.js).
   Three hand-drawn perimeters used to disagree; the SW one cut across the Taman Bundaran lawn and left its ring road open
   to through traffic. Sources: OSM extract (road and area ids below), Esri World Imagery z18/z19, Google satellite
   2026-12-08. Evidence per run: VERIFIED front (gate photos in senayan-gbk-dpr.js), INFERRED elsewhere, UNKNOWN north. */

/* Gatot Subroto frontage. Street View May 2025 (Jl. Gatot Subroto, -6.20705, 106.80262): the fence stands right behind
   the 3 m paver sidewalk and grass verge, about 9.5 m from the axis of the local carriageway w28799352, with palms inside.
   The main gate keeps its 20 m line, so the fence turns in to meet the outer gate piers (recess INFERRED). */
export const DPR_FRONT_RUNS = Object.freeze([
  Object.freeze([[-2822.3, 2525.6], [-2722.1, 2656.3], [-2727.6, 2666.1]]),
  Object.freeze([[-2685.2, 2715.9], [-2670.1, 2708.3], [-2634.7, 2750.2], [-2628.1, 2757.8], [-2556.1, 2839.3]]),
]);
export const DPR_FRONT_LINE = Object.freeze([[-2822.3, 2525.6], [-2708.3, 2663.6], [-2556.1, 2839.3]]);

/* Forest edge facing SPARK / Danau Sentani down to where OSM wall w-south begins at (-2817.5, 3121.5) */
export const DPR_SE_LINE = Object.freeze([[-2556.1, 2839.3], [-2688, 2948], [-2752, 3042], [-2815, 3119]]);

/* Clockwise ring from the north corner: Gatot Subroto frontage, SE forest edge, OSM south wall, south of the Taman
   Bundaran service road w1032571164, east verge of Jl. Lapangan Tembak, then the Kompleks Parlemen road (w496569525,
   w367725602) that separates the precinct from Manggala Wanabakti. */
export const DPR_PRECINCT = Object.freeze([
  ...DPR_FRONT_LINE,
  ...DPR_SE_LINE.slice(1),
  [-2928, 3152], [-3102, 3201], [-3180, 3187], [-3277, 3189], [-3330, 3203],
  [-3363, 3140], [-3392, 3076], [-3402, 3012], [-3410, 2918], [-3409, 2876],
  [-3398, 2790], [-3343, 2722], [-3306, 2702], [-3252, 2678], [-3196, 2649],
  [-3160, 2648], [-3122, 2700], [-3100, 2745], [-2985, 2655], [-2822, 2520],
]);

export const DPR_GATES = Object.freeze({
  main: Object.freeze({ at: [-2706.6, 2690.8], half: 39.5, status: 'VERIFIED' }),
  /* Gerbang Pancasila on Jl. Gelora / Lapangan Tembak (Google Satellite 2026 + Street View May 2025):
     wide diagonal cantilevered terracotta-roster portal spanning OSM entry w802334799 & exit w765761687
     directly opposite PERBAKIN (w496025648), with black granite wing walls meeting the Jl. Gelora white-pier fence. */
  pancasila: Object.freeze({
    at: [-3322.8, 3207.4],
    canopyAt: [-3309.5, 3201.5],
    a: 0.95,
    half: 18.5,
    status: 'VERIFIED',
    driveways: Object.freeze(['w802334799', 'w765761687']),
  }),
  /* Secondary north service gate on Jl. Gelora at w1032586917 (Street View May 2025 "13 Jl. Gelora") */
  geloraService: Object.freeze({ at: [-3353.6, 3152.9], half: 3.2, status: 'VERIFIED', driveway: 'w1032586917' }),
  /* Sport Centre / Lapangan Tennis MPR driveway opening along south Jl. Gelora (w1103268263) */
  sportCentre: Object.freeze({ at: [-3300.6, 3251.7], half: 4.5, status: 'VERIFIED', driveway: 'w1103268263' }),
});

/* LED Videotron inside Gerbang Utama NW grass verge (aerial photo + Google satellite 2026):
   strictly OUTSIDE the NW exit carriageway on the grassy verge in front of the diagonal Royal Palm belt. */
export const DPR_MAIN_VIDEOTRON_UV = Object.freeze([-40.5, 22.0]);

/* Main gate on Jl. Gatot Subroto. Frame: origin DPR_GATES.main.at, axis angle DPR_MAIN_GATE.a (+u toward SE along the
   road, +v into the precinct). The gate line is the OSM fence (h 1.9) mapped at u -27.8..32.9, 26 m from the road
   centreline; the two vehicle openings sit on OSM driveways w765761689 (u -21.4) and w765761688 (u 19.7), VERIFIED.
   Pier grammar from Street View Nov 2024 (-6.20780, 106.80324); the order pair, lane gate, pair, low median screen
   fronting the central lawn, pair, lane gate, pair and the kerbed island in front come from an aerial photo of the
   axis (supplied by the user, 2026-12-08), VERIFIED; widths are scaled from that photo, INFERRED. */
export const DPR_MAIN_GATE = Object.freeze({
  a: Math.atan2(2833.0 - 2519.5, -2549.0 + 2815.0),
  pairs: Object.freeze([[29.8, 26.6], [12.8, 9.6], [-11.3, -14.5], [-28.3, -31.5]]),
  pierW: 1.8,
  openings: Object.freeze([
    Object.freeze({ kind: 'gate', u0: 13.7, u1: 25.7, osm: 'w765761688' }),
    Object.freeze({ kind: 'median', u0: -10.4, u1: 8.7 }),
    Object.freeze({ kind: 'gate', u0: -27.4, u1: -15.4, osm: 'w765761689' }),
  ]),
  walls: Object.freeze([[30.7, 33.0]]),
  u0: -32.4, u1: 33.0,
});

/* Gate-frame coordinates of a world point */
export function dprMainGateUV(x, z) {
  const [cx, cz] = DPR_GATES.main.at, c = Math.cos(DPR_MAIN_GATE.a), s = Math.sin(DPR_MAIN_GATE.a);
  const dx = x - cx, dz = z - cz;
  return [dx * c + dz * s, -dx * s + dz * c];
}

/* The OSM fence traced along the main gate line is the gate itself; the gate builder replaces it */
export function isDprMainGateBarrier(pts) {
  return pts.length >= 2 && pts.every(([x, z]) => { const [u, v] = dprMainGateUV(x, z); return Math.abs(v) < 3.5 && u > DPR_MAIN_GATE.u0 - 4 && u < DPR_MAIN_GATE.u1 + 4; });
}

/* Jl. Lapangan Tembak carriageway w18565981 is 6 m; fence runs 6.5 m east of its axis on the precinct side,
   continuing past Gerbang Pancasila (z~3207) along Sport Centre DPR & Lapangan Tennis MPR down to z=3305 (Street View May 2025). */
export const DPR_WEST_ROAD_ID = 'w18565981';
export const DPR_WEST_FENCE_OFFSET = 6.5;
export const DPR_WEST_FENCE_Z = Object.freeze([2884, 3305]);

export const DPR_SW_GROUNDS = Object.freeze({
  field: 'w119919344',
  parterres: Object.freeze(['w367725574', 'w367725572']),
  garden: 'w367725565',
  roundabout: Object.freeze({ c: [-3254.4, 3146.3], island: 14.2 }),
});

export function inPoly(x, z, poly) {
  let ins = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if (((zi > z) !== (zj > z)) && (x < (xj - xi) * (z - zi) / ((zj - zi) || 1e-9) + xi)) ins = !ins;
  }
  return ins;
}

export const inDprPrecinct = (x, z) => x > -3420 && x < -2550 && z > 2510 && z < 3210 && inPoly(x, z, DPR_PRECINCT);

/* Offset an open polyline by d along its left normal (+v of each segment's frame), mitred at joints */
export function offsetPolyline(pts, d) {
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1;
    out.push([pts[i][0] - dz / L * d, pts[i][1] + dx / L * d]);
  }
  return out;
}

/* West fence: Lapangan Tembak axis shifted toward the precinct (east), clipped to the precinct's west edge span */
/* Clip a polyline to z0..z1, interpolating the crossing points so a run ends on the limit, not the last vertex inside it */
export function clipPolylineZ(pts, z0, z1) {
  const out = [];
  const lerp = (a, b, z) => { const t = (z - a[1]) / (b[1] - a[1]); return [a[0] + (b[0] - a[0]) * t, z]; };
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], inside = p[1] >= z0 && p[1] <= z1;
    if (i > 0) {
      const q = pts[i - 1];
      for (const zc of [z0, z1]) if ((q[1] - zc) * (p[1] - zc) < 0) out.push(lerp(q, p, zc));
    }
    if (inside) out.push(p);
  }
  return out;
}

export function dprWestFenceLine(roadPts) {
  if (!roadPts || roadPts.length < 2) return [];
  const [z0, z1] = DPR_WEST_FENCE_Z;
  for (const sgn of [1, -1]) {
    const off = offsetPolyline(roadPts, sgn * DPR_WEST_FENCE_OFFSET);
    const mid = off[Math.floor(off.length / 2)], rmid = roadPts[Math.floor(roadPts.length / 2)];
    if (mid[0] > rmid[0]) return clipPolylineZ(off, z0, z1);
  }
  return [];
}

/* Fence runs with their evidence status (style: Street View May 2025 + Nov 2022, white plinth wall, white square
   posts about 5 m apart, black bar panels, about 2.7 m overall); the north edge toward Manggala Wanabakti has no run (UNKNOWN) */
/* North edge toward Manggala Wanabakti: the internal perimeter road w367725602 ("Kompleks Parlemen", 3.5 m) runs along
   the boundary in satellite imagery (Esri z18), so the fence sits 4.5 m off its centreline on the side away from the
   precinct. No street-level view exists from either compound: position INFERRED, style PROPOSED (DPR standard). */
export const DPR_NORTH_ROAD_ID = 'w367725602';
export const DPR_NORTH_FENCE_OFFSET = 4.5;
export function dprNorthFenceLine(roadPts) {
  if (!roadPts || roadPts.length < 2) return [];
  const cx = -3000, cz = 2900;
  let best = [], bd = -1;
  for (const sgn of [1, -1]) {
    const off = offsetPolyline(roadPts, sgn * DPR_NORTH_FENCE_OFFSET);
    const m = off[Math.floor(off.length / 2)], d = Math.hypot(m[0] - cx, m[1] - cz);
    if (d > bd) { bd = d; best = off; }
  }
  return best;
}

export function dprFenceRuns(roadPts, northPts = null) {
  return [
    ...DPR_FRONT_RUNS.map((p, i) => ({ id: 'front' + i, p, status: 'VERIFIED' })),
    { id: 'west', p: dprWestFenceLine(roadPts), status: 'INFERRED' },
    { id: 'se', p: DPR_SE_LINE, status: 'INFERRED' },
    { id: 'north', p: dprNorthFenceLine(northPts), status: 'INFERRED' },
  ].filter(r => r.p.length >= 2);
}

/* Oriented rectangle of a 4-corner OSM ring: long axis u, short axis v */
export function rectFrameOf(ring) {
  const n = ring.length;
  let best = 0, bi = 0;
  for (let i = 0; i < n; i++) {
    const [ax, az] = ring[i], [bx, bz] = ring[(i + 1) % n];
    const L = Math.hypot(bx - ax, bz - az);
    if (L > best) { best = L; bi = i; }
  }
  const [ax, az] = ring[bi], [bx, bz] = ring[(bi + 1) % n];
  const a = Math.atan2(bz - az, bx - ax), ca = Math.cos(a), sa = Math.sin(a);
  let cx = 0, cz = 0; for (const [x, z] of ring) { cx += x; cz += z; } cx /= n; cz /= n;
  let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
  for (const [x, z] of ring) {
    const u = (x - cx) * ca + (z - cz) * sa, v = -(x - cx) * sa + (z - cz) * ca;
    u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v);
  }
  return { cx: cx + ca * (u0 + u1) / 2 - sa * (v0 + v1) / 2, cz: cz + sa * (u0 + u1) / 2 + ca * (v0 + v1) / 2, a, L: u1 - u0, W: v1 - v0 };
}
