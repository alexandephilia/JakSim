/**
 * Site plan for the Karet Tengsin hotel sites (Shangri-La Jakarta and AYANA Midplaza).
 * Pure data, no THREE: the builder in karet-hotels.js and tests/karet-hotels-plan.test.mjs both read it.
 *
 * World metres (+X east, +Z south). Evidence gathered 2026-12-08:
 *  - SV  = Google Street View (capture month noted), read from the public road.
 *  - SAT = Google satellite top-down at zoom 19 (0.297 m/px), calibrated against Sahid Sudirman Centre
 *          (within ~3-6 m). Roof features of tall towers lean in this imagery; ground features do not.
 * Status per element: VERIFIED (seen in a source), INFERRED (position or size derived from a source),
 * PROPOSED (design fill where the sources are silent).
 *
 * Road offsets are signed along the left normal (-tz, tx) of the polyline as stored in KARET_ROADS.
 */

export const SHANGRI_LA = Object.freeze({
  towerId: 'w506865791',      /* OSM names it "Rosso, Shangri-La Jakarta" [restaurant]; it is the 115 m guest tower */
  podiumId: 'w334982527',     /* OSM "Shangri-La Hotel" [hotel], 11.4 m: the podium under and around the tower */
  towerH: 115,
  floorH: 3.38,
  podiumH: 11.4,
  /* SV May 2025 (Jl. RM Margono, heading 192): gold "SHANGRI-LA" with a square gold emblem on the crown of the
     north face; the crown steps down from a taller central bay. Letter height INFERRED from the window rhythm. */
  crownSign: { text: 'SHANGRI-LA', charH: 3.0, status: 'VERIFIED text and face, INFERRED size' },
  /* SAT: three tennis courts on the podium roof, long axis across the tower axis. */
  courts: { cx: -993, cz: 2114, n: 3, pitch: 16.2, apronW: 15.6, apronL: 32.5, status: 'INFERRED (SAT)' },
  /* SAT: checkerboard lawn on the roof of the podium's south-west wing. */
  checkerLawn: { cx: -1006.5, cz: 2207.5, size: 10, tiles: 5, status: 'INFERRED (SAT)' },
  /* SAT: two-lobed lagoon pool in the south garden. */
  pool: {
    ctrl: [[-989, 2219], [-982, 2215], [-973, 2218], [-970, 2226], [-972, 2233], [-964, 2240], [-962, 2250],
      [-968, 2258], [-978, 2260], [-986, 2254], [-985, 2245], [-982, 2237], [-988, 2231]],
    deckOut: 3.6,
    status: 'INFERRED (SAT)',
  },
  pavilion: { cx: -999.5, cz: 2251, w: 7.2, d: 6.0, status: 'INFERRED (SAT)' },
  pergola: { cx: -990.5, cz: 2265.5, w: 5.0, d: 3.8, status: 'INFERRED (SAT)' },
  /* SV Apr 2015 (east garden, heading 270): curved covered walkway with a terracotta roof on split-stone piers,
     on the outer side of the D-shaped garden drive w454194861 (red pavers). Runs from loop vertex 1 to 6 and
     stops short of the podium. Old capture: INFERRED to still stand. */
  colonnade: { roadId: 'w454194861', from: 1, to: 6, inner: -3.2, outer: -6.8, status: 'VERIFIED (SV 2015) form, INFERRED line' },
  /* SV May 2025 (Jl. Karet Pasar Baru Timur 2 and Jl. Karet H. Abdul Jalil): mauve-grey boundary wall about 2.4 m
     with a black palisade above, razor wire on the south run, yellow tactile strip on the sidewalk outside. */
  westWall: { roadId: 'w1490340166', offset: 5.0, z: [2162, 2284], status: 'VERIFIED (SV) form, INFERRED line' },
  southWall: { roadId: 'w494970759', offset: 4.7, x: [-1004, -909], razor: true, status: 'VERIFIED (SV) form, INFERRED line' },
  tactile: { offset: 3.55, status: 'VERIFIED (SV)' },
  /* SV May 2025 (gate on Jl. RM Margono): two lanes (w762083916, w762083917) with a raised median between them;
     green barrel canopy and guard booth; white masonry gate posts and black steel sliding leaves; black and yellow
     painted kerbs; dark stone name wall with gold letters west of the drive; black palisade on a low wall along
     the frontage; terracotta pots with palms at the kerb. */
  gate: {
    lineZ: 2069.2, postsX: [-917.8, -909.0, -900.6],
    laneIds: ['w762083916', 'w762083917'],
    booth: { cx: -909.0, cz: 2062.6 },
    nameWall: { cx: -925.5, cz: 2066.0, w: 6.4, h: 2.3, text: 'SHANGRI-LA' },
    fence: { roadId: 'w756853101', offset: 9.2, x: [-988, -929] },
    status: 'VERIFIED (SV) elements, INFERRED positions',
  },
});

export const AYANA = Object.freeze({
  id: 'w655780514',            /* outline, 155 m */
  partIds: ['w120827488'],     /* 155 m part that would otherwise extrude a second shell inside the outline */
  h: 155,
  podiumH: 21.6,               /* PROPOSED: two tall banquet storeys under the copper eave bands seen from the north road */
  /* SV May 2025 + SAT: the curved north-east quadrant between the north and east wings is a blue glass bay. */
  glassBay: { minX: -862, maxZ: 2812, status: 'VERIFIED (SV+SAT)' },
  /* OSM w655780517 (building=roof) is the round porte-cochere over the drive w1055269123; SAT shows a round roof,
     SV stacked copper bands. Footprint VERIFIED (OSM), height and column ring INFERRED. */
  canopy: { id: 'w655780517', cx: -832.6, cz: 2783.4, colR: 4.6, h: 6.4, status: 'VERIFIED (OSM+SV+SAT) form, INFERRED height' },
  /* SV May 2025 (corner Jl. Karet Pasar Baru Timur 5 x Sudirman slow lane, headings 205/232/235): dark granite wall
     with an arched top, round metal emblem, "AYANA" over "MIDPLAZA JAKARTA"; tiered bowl fountain in a half-round
     pool; red and pink groundcover; six flagpoles behind; black bollards at the kerb. Distance from the angular
     height of the wall (about 26 m): INFERRED. */
  monument: { cx: -806, cz: 2786, nx: 0.70, nz: -0.713, w: 6.4, h: 2.6, poolR: 2.1, bedR: 4.6, status: 'VERIFIED (SV) form, INFERRED position' },
  flags: { n: 6, back: 3.8, half: 5.5, h: 11.5, status: 'VERIFIED (SV) count, INFERRED line' },
  /* SV May 2025 (north road, heading 170): beige vertically grooved planter wall behind the sidewalk. */
  northWall: { roadId: 'w28220100', offset: 4.9, x: [-849, -813], status: 'VERIFIED (SV)' },
  /* SV May 2025 (Sudirman slow lane, heading 320): low black railing on sandstone posts, shade trees behind. */
  eastRail: { roadId: 'w48036296', offset: -5.5, z: [2810, 2828], status: 'VERIFIED (SV)' },
});

/** Road centrelines copied from public/data/jakpus.json.gz (the test checks them), width w in metres.
 *  Sidewalk-class roads get a sidewalk out to w/2 + 2.1 m from the centreline. */
export const KARET_ROADS = Object.freeze({
  w494970759: { w: 4, pts: [[-915.5, 2304.5], [-963.5, 2309.5], [-965.5, 2309.5], [-1007.5, 2314]] },
  w756853101: { w: 6.8, pts: [[-1064.5, 2017.5], [-1019, 2028.5], [-1006, 2031], [-992.5, 2033.5], [-986, 2035], [-911, 2052], [-900.5, 2054.5], [-866.5, 2062]] },
  w1490340166: { w: 5, pts: [[-1007.5, 2314], [-1008.5, 2310], [-1011.5, 2298], [-1012.5, 2293], [-1014, 2287.5], [-1037, 2190.5], [-1054.5, 2098]] },
  w454194861: { w: 3.5, pts: [[-893, 2233], [-903, 2225], [-908.5, 2220], [-911.5, 2213.5], [-912.5, 2207.5], [-911, 2201], [-906.5, 2195], [-901, 2191.5], [-894, 2191], [-890.5, 2190.5]] },
  w762083916: { w: 3.5, pts: [[-916.5, 2078], [-914, 2068], [-913.5, 2066], [-912, 2057.5]] },
  w762083917: { w: 3.5, pts: [[-899, 2046], [-900.5, 2054.5], [-902, 2060], [-904, 2068.5], [-904, 2070], [-907, 2080.5]] },
  w913012344: { w: 3.5, pts: [[-987, 2040.5], [-915.5, 2056.5], [-912, 2057.5]] },
  w28220100: { w: 4, pts: [[-850, 2749], [-834.5, 2751], [-819.5, 2754.5], [-801, 2761.5], [-784.5, 2767]] },
  w48036296: { w: 6, pts: [[-826, 2860], [-823.5, 2854], [-816.5, 2839], [-802, 2807], [-784.5, 2767]] },
  w1055269123: { w: 3.5, pts: [[-832, 2791.5], [-841.5, 2780]] },
  w1055269124: { w: 3.5, pts: [[-815.5, 2802.5], [-820.5, 2797.5], [-832, 2791.5]] },
  w455445333: { w: 3.5, pts: [[-841.5, 2780], [-847.5, 2772], [-860.5, 2770], [-873, 2769.5], [-882, 2769], [-885, 2757.5]] },
});

/** Garden planting [x, z, species, scale]; species are the engine's names. Positions are PROPOSED inside
 *  grounds where SV shows these kinds of plants (palms and bamboo at the Shangri-La gate, phoenix and fishtail
 *  palms plus shade trees at AYANA). */
export const KARET_TREES = Object.freeze([
  /* palms flank the ends of the name wall, never in front of its letters */
  [-930.4, 2067.2, 'palem', 1.05], [-920.6, 2066.6, 'palem', 0.95], [-941, 2063.5, 'flamboyan', 0.85],
  [-982, 2050.5, 'bambu', 0.9], [-970, 2053, 'bambu', 0.85], [-958, 2055.5, 'bambu', 0.9], [-946, 2058.5, 'bambu', 0.85],
  [-994, 2214, 'palem', 1.0], [-958, 2234, 'palem', 1.05], [-957, 2257, 'palem', 0.95], [-993, 2238, 'palem', 0.9],
  [-972, 2268, 'tabebuya_yel', 0.9], [-1006, 2236, 'ketapang_tier', 0.95], [-948, 2214, 'tabebuya', 0.9], [-951, 2191, 'tabebuya_yel', 0.75],
  [-939, 2276, 'beringin', 0.85], [-925, 2252, 'trembesi', 0.8], [-1000, 2284, 'ketapang_tier', 0.9],
  [-814, 2778, 'palem', 1.05], [-818, 2792, 'palem', 0.95], [-806, 2797, 'palem', 1.0], [-812, 2768, 'tabebuya', 0.85],
  [-842, 2758.5, 'glodokan', 0.9], [-828, 2761, 'glodokan', 0.85], [-813.8, 2817, 'ketapang_tier', 1.0], [-822, 2829, 'ketapang_tier', 0.95],
  [-826, 2841, 'angsana', 0.85], [-806, 2774, 'semak_tropis', 0.9], [-812, 2796, 'semak_tropis', 0.85],
]);

/** Rectangles [x0, x1, z0, z1] cleared of procedural trees: hardscape, canopies and the garden this module plants itself. */
export const KARET_NO_TREE_RECTS = Object.freeze([
  [-998, -955, 2205, 2272],   /* Shangri-La lagoon pool and deck */
  [-1008, -982, 2242, 2274],  /* pavilion and pergola */
  [-922, -888, 2186, 2238],   /* garden colonnade around the east loop */
  [-934, -893, 2055, 2077],   /* north gate, booth and name wall */
  [-964, -944, 2176, 2200],   /* podium's south re-entrant court: a wide crown was brushing the 11 m facade */
  [-846, -820, 2771, 2796],   /* AYANA copper porte-cochere */
  [-818, -794, 2776, 2800],   /* AYANA monument, fountain and flagpoles */
]);

/** Point offset d along the left normal of a polyline, with mitred joins (no THREE). */
export function offsetPolyline(pts, d) {
  const n = pts.length, out = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[Math.min(n - 1, i + 1)];
    const t0 = norm2(b[0] - a[0], b[1] - a[1]) || norm2(c[0] - b[0], c[1] - b[1]);
    const t1 = norm2(c[0] - b[0], c[1] - b[1]) || t0;
    const mx = -(t0[1] + t1[1]), mz = t0[0] + t1[0], ml = Math.hypot(mx, mz) || 1;
    const k = d / Math.max(0.35, (mx / ml) * -t1[1] + (mz / ml) * t1[0]);
    out.push([b[0] + (mx / ml) * k, b[1] + (mz / ml) * k]);
  }
  return out;
}
function norm2(x, z) { const l = Math.hypot(x, z); return l > 1e-9 ? [x / l, z / l] : null; }

/** Samples a polyline by arc length, about every `step` metres (endpoints included): [x, z, tx, tz]. */
export function samplePolyline(pts, step) {
  const segs = [];
  let total = 0;
  for (let i = 0; i + 1 < pts.length; i++) {
    const L = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
    if (L > 1e-6) { segs.push([pts[i], pts[i + 1], total, L]); total += L; }
  }
  if (!segs.length) return [];
  const n = Math.max(1, Math.round(total / step)), out = [];
  for (let k = 0, j = 0; k <= n; k++) {
    const s = (k / n) * total;
    while (j < segs.length - 1 && s > segs[j][2] + segs[j][3]) j++;
    const [a, b, s0, L] = segs[j], t = Math.min(1, Math.max(0, (s - s0) / L));
    out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (b[0] - a[0]) / L, (b[1] - a[1]) / L]);
  }
  return out;
}

/** The part of a road's offset line whose x (axis 0) or z (axis 1) lies in [lo, hi], sampled every `step` m. */
export function roadEdgeRun(roadId, offset, axis, lo, hi, step) {
  const pts = offsetPolyline(KARET_ROADS[roadId].pts, offset);
  return samplePolyline(pts, step).filter(p => p[axis] >= lo && p[axis] <= hi);
}

export function distToPolyline(p, pts) {
  let d = Infinity;
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz;
    const t = L2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / L2)) : 0;
    d = Math.min(d, Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dz));
  }
  return d;
}

/** Porte-cochere columns: a ring of eight, dropping any that would stand on a drive lane (keeps 0.6 m to the lane edge). */
export function ayanaCanopyColumns() {
  const { cx, cz, colR } = AYANA.canopy, out = [];
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2 + Math.PI / 8, p = [cx + Math.cos(a) * colR, cz + Math.sin(a) * colR];
    const clear = ['w1055269123', 'w1055269124', 'w455445333'].every(id => distToPolyline(p, KARET_ROADS[id].pts) >= KARET_ROADS[id].w / 2 + 1.0);
    if (clear) out.push(p);
  }
  return out;
}

/** Colonnade cross-sections along the garden drive: inner and outer edge points every ~3.6 m. */
export function colonnadeSections() {
  const c = SHANGRI_LA.colonnade, pts = KARET_ROADS[c.roadId].pts.slice(c.from, c.to + 1);
  const mid = offsetPolyline(pts, (c.inner + c.outer) / 2);
  const hw = Math.abs(c.outer - c.inner) / 2, s = Math.sign(c.inner - c.outer);
  return samplePolyline(mid, 3.6).map(([x, z, tx, tz]) => {
    return { mid: [x, z], inner: [x - tz * hw * s, z + tx * hw * s], outer: [x + tz * hw * s, z - tx * hw * s], t: [tx, tz] };
  });
}
