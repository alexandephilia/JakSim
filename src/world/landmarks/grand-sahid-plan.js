/**
 * Site plan for Grand Sahid Jaya (Jl. Jend. Sudirman Kav. 86, Karet Tengsin).
 * Pure data, no THREE: grand-sahid.js and tests/grand-sahid-plan.test.mjs both read it.
 *
 * World metres (+X east, +Z south). Evidence gathered 2026-12-08:
 *  - SV  = Google Street View, May 2025 captures from Jl. Jend. Sudirman (slow lane and sidewalk).
 *  - SAT = Google satellite top-down, read through a 10 m world grid drawn over the imagery at 6.5 px/m and
 *          registered on the OSM outline of w506869238 (the outline's east lobe traces the Y roof to ~1 m).
 *  - OSM = public/data/jakpus.json.gz.
 * Status per element: VERIFIED (seen in a source), INFERRED (position or size derived from a source),
 * PROPOSED (design fill where the sources are silent), UNKNOWN (left out).
 *
 * Known conflict: OSM gives the Extension Wing part (w655780520) 83.2 m. SAT shows a helipad and a planted roof
 * on that footprint at low height and no second tall slab; SV from Sudirman shows one tall slab. The wing is
 * built at EXT.h (INFERRED, approved at Gate 1) and the OSM height is not edited.
 */

export const SAHID_IDS = Object.freeze({
  podium: 'w506869238',   /* building "Grand Sahid Jaya", OSM h 25.4 over the whole outline */
  slab: 'w482138740',     /* part "Sahid Jaya (Original Wing)", OSM h 70.7 */
  ext: 'w655780520',      /* part "Sahid Jaya (Extension Wing)", OSM h 83.2 (see conflict above) */
  ballroom: 'w655780522', /* unnamed part, OSM h 14: the west block under the dark hip roof (SAT), Google labels it Puri Agung */
});

/** Part rings copied from the extract (the test checks them). */
export const SAHID_RINGS = Object.freeze({
  slab: [[-868.5, 3026.5], [-860.5, 3011], [-834.5, 3024], [-800, 3041.5], [-808.5, 3057.5]],
  ext: [[-858, 3006], [-860.5, 3011], [-868.5, 3026.5], [-882.5, 3053.5], [-904.5, 3043], [-884.5, 3004], [-879.5, 2994], [-863.5, 3001], [-864.5, 3003.5]],
  ballroom: [[-900.5, 2940.5], [-900, 2954], [-887, 2953], [-884.5, 3004], [-916, 3005.5], [-934.5, 3006.5], [-937, 2956], [-934, 2956], [-935, 2942.5]],
});

/** Podium storeys: SV on Sudirman shows two storeys of dark glazing under the tower (INFERRED height). */
export const PODIUM_H = 9.0;

/**
 * Hotel slab on the Original Wing footprint, as a rectangle in its own frame (u along the long axis toward the
 * ESE end, v across toward the SSW face). The OSM quad is a rectangle to within 0.3 m.
 *  - ESE end faces Sudirman: blank white wall (VERIFIED SV May 2025, heading 250 from the slow lane).
 *  - NNE face: punched window grid with framed reveals, top row of round-headed arched windows, flat roof
 *    (VERIFIED SV May 2025, heading 235, and the pool photo).
 *  - SSW face: concave scalloped balcony cells (VERIFIED SV for the cell form; which long face carries it is
 *    INFERRED from the view direction).
 *  - Crown band with GRAND SAHID JAYA lettering (VERIFIED night photo 2020); face INFERRED (NNE); the logo beside
 *    the lettering is UNKNOWN and left out rather than invented.
 *  - Storey count INFERRED: 17 typical floors of 3.2 m over the podium, a 4 m arched top floor, crown to OSM 70.7.
 */
export const SLAB = Object.freeze({
  cx: -834.4, cz: 3034.1, ang: 0.4769, L: 67.6, W: 17.8,
  H: 70.7, floorH: 3.2, nTyp: 17, topH: 4.0, bayW: 3.38,
  sign: { text: 'GRAND SAHID JAYA', charH: 2.1, status: 'VERIFIED text, INFERRED face and size' },
});

/** Extension Wing: five storeys (INFERRED from SAT roof and the 4 to 5 storey wing in the pool photo). */
export const EXT = Object.freeze({
  h: 19.2, floorH: 3.4,
  /* SAT: square helipad deck with a circled H over the north tip of the wing; centre read on the grid at
     (-868.8, 3008) and kept inside the wing outline. Size INFERRED. */
  helipad: { cx: -871.0, cz: 3009.5, size: 14, status: 'VERIFIED (SAT) position, INFERRED size' },
});

/**
 * Y-shaped block in the east lobe of the outline, maroon hipped roofs (SAT; Google pins "Musholla Menara Sahid"
 * inside it). Roof outline read on the grid; SV from Sudirman shows nothing above the street trees in that
 * direction, so the eave stays under ~30 m (INFERRED). The three west vertices follow the OSM outline (the grid
 * read of the inner west corner was 8 m off), the rest the SAT grid. Walls take the roof outline inset by the eave.
 */
export const YWING = Object.freeze({
  roof: [[-825.0, 2963.5], [-807.7, 2958.8], [-801.8, 2976.5], [-782.3, 2971.4], [-778.0, 2983.4],
    [-792.6, 2993.8], [-813.4, 3022.6], [-831.5, 3019.5], [-817.0, 2987.0]],
  /* arm ridges: hub to the middle of each arm's end */
  hub: [-807.5, 2983.0],
  eave: 1.1, eaveH: 22.6, rise: 3.6, floorH: 3.4,
  status: 'VERIFIED (SAT) roof plan and colour, INFERRED height and facade',
});

/** Ballroom block: dark grey hip roof over the main rectangle (SAT), flat roof over the east strip. */
export const BALLROOM = Object.freeze({
  eaveH: 12.6, rise: 4.4,
  hipRect: { x0: -934.0, x1: -901.5, z0: 2944.0, z1: 3005.0 },
  status: 'VERIFIED (SAT) roof form, INFERRED height',
});

/** Terracotta hipped block south of the slab (SAT, bottom of the plate), in the slab frame. */
export const SOUTH_BLOCK = Object.freeze({
  u0: -6, u1: 30, v0: 20, v1: 40, eaveH: 12.4, rise: 3.6,
  status: 'VERIFIED (SAT) roof colour and form, INFERRED extent and height',
});

/**
 * Pool courtyard: the notch between the west outline, the slab and the Y block lies outside the OSM building,
 * so the pool garden stands on a raised terrace at grade (terrace height PROPOSED).
 * SAT: rectangular pool with its long axis across the slab, a white "SJ" monogram on the pool floor, a smaller
 * free-form pool to the south-west, dark-roofed gazebo east of the pool, palms along the north and east sides.
 */
export const COURT = Object.freeze({
  poly: [[-841, 2967.5], [-849.5, 2971.5], [-863.5, 3001], [-864.5, 3003.5], [-858, 3006], [-860.5, 3011],
    [-834.5, 3024], [-832.5, 3020.5], [-817, 2987], [-825.5, 2963]],
  deckY: 1.2,
  pool: { cx: -839.0, cz: 2991.0, L: 15.5, W: 7.2, monogram: 'SJ', status: 'VERIFIED (SAT) shape and monogram, INFERRED size' },
  kidsPool: { cx: -846.5, cz: 3002.5, r: 2.4, status: 'VERIFIED (SAT) presence, INFERRED shape' },
  gazebos: [
    { cx: -828.8, cz: 2989.5, w: 4.6, d: 4.6, status: 'VERIFIED (SAT) dark roof, INFERRED joglo form from the pool photo' },
  ],
  steps: { cx: -832.0, cz: 2966.4, w: 6.0, status: 'PROPOSED (open north edge needs a way down)' },
});

/** Hotel drive along the ESE side (OSM service ways) and the drop-off canopy over it. */
export const SAHID_ROADS = Object.freeze({
  w805519342: { w: 3.5, pts: [[-819, 3095.5], [-769.5, 3001.5], [-767.5, 3002]] },
  w1109133299: { w: 3.5, pts: [[-767.5, 3002], [-765, 3003.5], [-757, 3007.5], [-751.5, 3010.5]] },
  w751491398: { w: 8.9, pts: [[-824, 3154.5], [-809, 3125], [-799, 3105.5], [-758, 3023.5], [-751.5, 3010.5], [-735, 2977.5], [-717.5, 2943.5], [-708, 2925], [-690.5, 2888], [-672.5, 2851], [-660, 2821.5]] },
});

/**
 * Drop-off canopy: SV May 2025 shows a canopy with a red fascia trim in front of dark podium glazing. SAT shows the
 * at-grade forecourt with parked cars along the podium's east face (-782.5, 2997)-(-798.5, 3030.5), south of the
 * Y block's east arm; the verge further south is under dense tree crowns. The canopy stands on that face, its
 * length along it; position and size INFERRED.
 */
const FACE_T = [-0.4313, 0.9022];
export const CANOPY = Object.freeze({
  cx: -785.6, cz: 3016.4, ang: Math.atan2(FACE_T[1], FACE_T[0]), len: 15, depth: 10.4, h: 5.4,
  status: 'VERIFIED (SV) form and trim colour, INFERRED position and size',
});
/** Forecourt paving between the podium face and the hotel drive (SAT: parked cars), bays along the face. */
export const FORECOURT = Object.freeze({
  a: [-782.5, 2997], b: [-798.5, 3030.5], depth: 10.5, bayW: 2.5, status: 'VERIFIED (SAT) use, INFERRED layout',
});

/**
 * Sudirman frontage. SV May 2025: white planter barrier along the hotel side of the sidewalk, large street trees
 * in the verge, a low GRAND SAHID JAYA sign by the drive.
 */
export const FRONTAGE = Object.freeze({
  /* planter barrier between the sidewalk footway and the hotel drive */
  planter: { a: [-792.6, 3052.0], b: [-776.4, 3020.0], w: 1.1, h: 0.75, status: 'VERIFIED (SV) form, INFERRED line' },
  sign: { cx: -772.9, cz: 3013.2, len: 6.2, text: 'GRAND SAHID JAYA', status: 'VERIFIED (SV) presence and text, INFERRED size and position' },
});

/** Planting [x, z, species, scale, yBase]. Verge trees PROPOSED species from SV leaf form; courtyard palms SAT. */
export const SAHID_TREES = Object.freeze([
  /* Sudirman verge: mid-strip between the cycleway (w1263553275) and the sidewalk (w1263553323), 9 m apart */
  [-769.2, 3021.9, 'ketapang_tier', 0.9, 0.08], [-774.2, 3031.9, 'angsana', 1.0, 0.08], [-779.6, 3042.8, 'mahoni', 0.95, 0.08],
  [-784.6, 3052.8, 'angsana', 0.95, 0.08],
  /* courtyard terrace (deck at 1.2 m): palms on the north and east edges, frangipani-scale shade tree at the corner */
  [-836.5, 2973.5, 'palem', 1.0, 1.2], [-830.5, 2976.5, 'palem', 0.9, 1.2], [-843.5, 2975.0, 'palem', 1.05, 1.2],
  [-825.0, 2981.0, 'palem', 0.95, 1.2], [-827.5, 3006.5, 'palem', 0.9, 1.2], [-855.0, 2994.5, 'tabebuya', 0.8, 1.2],
  [-853.5, 3006.0, 'semak_tropis', 0.9, 1.2], [-832.0, 2970.5, 'palem', 0.95, 1.2], [-826.5, 2969.0, 'palem', 1.05, 1.2],
  [-822.5, 2976.0, 'palem', 0.85, 1.2], [-847.0, 2982.0, 'semak_tropis', 0.85, 1.2], [-830.5, 3013.0, 'palem', 0.9, 1.2],
]);

/** Rectangles [x0, x1, z0, z1] cleared of procedural trees: the courtyard and the drive canopy. */
export const SAHID_NO_TREE_RECTS = Object.freeze([
  [-866, -816, 2962, 3026],
  [-800, -778, 2998, 3034],
]);

/* ---------------- pure helpers ---------------- */
export const slabBasis = () => {
  const u = [Math.cos(SLAB.ang), Math.sin(SLAB.ang)], v = [-u[1], u[0]];
  return { u, v, P: (a, b) => [SLAB.cx + u[0] * a + v[0] * b, SLAB.cz + u[1] * a + v[1] * b] };
};

export function inPoly(p, rg) {
  let c = false;
  for (let i = 0, j = rg.length - 1; i < rg.length; j = i++) {
    const [xi, zi] = rg[i], [xj, zj] = rg[j];
    if ((zi > p[1]) !== (zj > p[1]) && p[0] < (xj - xi) * (p[1] - zi) / (zj - zi) + xi) c = !c;
  }
  return c;
}

export function distToRing(p, rg) {
  let d = Infinity;
  for (let i = 0; i < rg.length; i++) {
    const a = rg[i], b = rg[(i + 1) % rg.length], dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz;
    const t = L2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / L2)) : 0;
    d = Math.min(d, Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dz));
  }
  return d;
}
export const signedDist = (p, rg) => (inPoly(p, rg) ? -1 : 1) * distToRing(p, rg);

export function distToPolyline(p, pts) {
  let d = Infinity;
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz;
    const t = L2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / L2)) : 0;
    d = Math.min(d, Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dz));
  }
  return d;
}

/** Corners of a box of size (lu, lv) centred at (cx, cz) and turned by ang. */
export function rectCorners(cx, cz, ang, lu, lv) {
  const c = Math.cos(ang), s = Math.sin(ang), out = [];
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const du = a * lu / 2, dv = b * lv / 2;
    out.push([cx + c * du - s * dv, cz + s * du + c * dv]);
  }
  return out;
}

/** Y arms: for each outer end edge of the roof outline, the ridge runs from the hub to that edge's midpoint. */
export function yArmEnds() {
  const r = YWING.roof;
  return [[0, 1], [3, 4], [6, 7]].map(([i, j]) => ({ a: r[i], b: r[j], mid: [(r[i][0] + r[j][0]) / 2, (r[i][1] + r[j][1]) / 2] }));
}

/** Drive canopy column feet: outer row along the far side of the drive, inner row against the podium. */
export function canopyColumns() {
  const { cx, cz, ang, len, depth } = CANOPY, u = [Math.cos(ang), Math.sin(ang)], v = [-u[1], u[0]];
  const out = [];
  for (const su of [-1, 0, 1]) for (const sv of [-1, 1]) {
    const a = su * (len / 2 - 0.8), b = sv * (depth / 2 - 0.6);
    out.push({ p: [cx + u[0] * a + v[0] * b, cz + u[1] * a + v[1] * b], side: sv });
  }
  return out;
}
