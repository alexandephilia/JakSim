/* Kementerian BUMN forecourt ground plan (pure data, shared by the builder and tests).
   Local frame: origin = OSM fountain w1244102879, +u along the facade (east), +v toward the ministry (south).
   OSM anchors: ring footway w1244102878 (r ~12), diagonals w1244102876/877, arc w1244102875, loop drive w557162794/w762120148.
   Every overlapping slab pair keeps >= MIN_GAP between tops, and stays under the OSM footway/road ribbons. */
export const ORIGIN = [-218.75, -268.0], YAW = -0.067;
export const MIN_GAP = 0.02, FOOTWAY_Y = 0.262, ROAD_Y = 0.302, LAND_Y = 0.15;

export const toLocal = ([x, z]) => {
  const dx = x - ORIGIN[0], dz = z - ORIGIN[1], c = Math.cos(YAW), s = Math.sin(YAW);
  return [dx * c + dz * s, -dx * s + dz * c];
};
export const toWorld = ([u, v]) => {
  const c = Math.cos(YAW), s = Math.sin(YAW);
  return [+(ORIGIN[0] + u * c - v * s).toFixed(2), +(ORIGIN[1] + u * s + v * c).toFixed(2)];
};
/* Perimeter fence frame along Jl. Medan Merdeka Selatan (matches createEdgeFrame in monas-south-ring.js) */
export const GATE_ORIGIN = [-220.2, -312.0];
export const gateToWorld = (u, o) => [
  +(GATE_ORIGIN[0] + u * (-0.9977) + o * 0.0675).toFixed(2),
  +(GATE_ORIGIN[1] + u * (-0.0675) + o * (-0.9977)).toFixed(2),
];

/* Axis-aligned slabs: [id, material, u, v, width, depth, top] */
export const SLABS = [
  ['base',      'granite',  0,    -6.0, 50.0, 74.0, 0.19],
  ['laneNorth', 'asphalt', -0.1, -37.2, 44.0,  6.2, 0.24],
  ['laneEast',  'asphalt', 25.2, -11.4,  6.4, 58.4, 0.24],
  ['laneWest',  'asphalt', -25.4, -11.4, 6.4, 58.4, 0.24],
  ['lobbyBay',  'asphalt',  0,    21.5, 52.0,  7.2, 0.24],
  ['axisNorth', 'granite',  0,   -22.5,  8.8, 18.8, 0.24],
  ['axisSouth', 'terra',    0,    15.4,  7.4,  4.8, 0.24],
];
/* Fountain discs: [material, radius, top] */
export const DISCS = [['granite', 13.4, 0.215], ['terra', 12.2, 0.24], ['granite', 6.4, 0.265]];
export const STEPS = [[-27.7, 0.9, 0.31], [-28.375, 0.45, 0.385]];
export const TERRACE = { v: -31.0, w: 19.6, d: 4.8, y0: 0.10, top: 0.46 };

export const LAWN = { uMax: 20.7, vMin: -20.4, vMax: 17.3, rIn: 13.8, curbTop: 0.41, grassTop: 0.48 };
/* Garden paths that separate the lawns: a point on the path, outward direction, clear half width */
const unit = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
export const OSM_DIAG_E = [[-208, -273.5], [-195, -283]], OSM_DIAG_W = [[-230, -272.5], [-245, -284.5]];
const diag = seg => { const a = toLocal(seg[0]), b = toLocal(seg[1]); return { p: a, d: unit(a, b), hw: 1.35 }; };
export const PATHS = {
  north: { p: [0, 0], d: [0, -1], hw: 4.7 },
  south: { p: [0, 0], d: [0, 1], hw: 4.0 },
  east: diag(OSM_DIAG_E),
  west: diag(OSM_DIAG_W),
};

const edgePoint = (path, side, exit) => {
  const [dx, dy] = path.d, sx = path.p[0] - dy * path.hw * side, sy = path.p[1] + dx * path.hw * side;
  if (!exit) {
    const b = sx * dx + sy * dy, c = sx * sx + sy * sy - LAWN.rIn * LAWN.rIn;
    const t = -b + Math.sqrt(b * b - c);
    return [sx + dx * t, sy + dy * t];
  }
  let t = Infinity;
  if (dx) t = Math.min(t, ((dx > 0 ? LAWN.uMax : -LAWN.uMax) - sx) / dx);
  if (dy) t = Math.min(t, ((dy > 0 ? LAWN.vMax : LAWN.vMin) - sy) / dy);
  return [sx + dx * t, sy + dy * t];
};
const CORNERS = [[LAWN.uMax, LAWN.vMin], [LAWN.uMax, LAWN.vMax], [-LAWN.uMax, LAWN.vMax], [-LAWN.uMax, LAWN.vMin]];
const TAU = Math.PI * 2, ang = p => Math.atan2(p[1], p[0]), turn = (from, to) => ((to - from) % TAU + TAU) % TAU;

/* Lawn between two paths, walking with increasing atan2(v, u) from `A` to `B` */
const lawnBetween = (A, B) => {
  const i0 = edgePoint(A, 1, false), o0 = edgePoint(A, 1, true), i1 = edgePoint(B, -1, false), o1 = edgePoint(B, -1, true);
  const span = turn(ang(o0), ang(o1));
  const outer = CORNERS.map(c => [turn(ang(o0), ang(c)), c]).filter(([t]) => t > 1e-6 && t < span - 1e-6).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  const a1 = ang(i1), sweep = turn(ang(i0), a1), inner = [];
  for (let k = 0; k <= 12; k++) { const a = a1 - sweep * (k / 12); inner.push([Math.cos(a) * LAWN.rIn, Math.sin(a) * LAWN.rIn]); }
  return [o0, ...outer, o1, ...inner];
};
export const LAWNS = [
  lawnBetween(PATHS.north, PATHS.east),
  lawnBetween(PATHS.east, PATHS.south),
  lawnBetween(PATHS.south, PATHS.west),
  lawnBetween(PATHS.west, PATHS.north),
];

/* Symmetrical North Grove stepped planter beds flanking the flagpole terrace (clear of w1244102875 arc & lanes)
   [id, uCenter, vCenter, width, depth, curbTop, grassTop] */
export const NORTH_BEDS = [
  ['northBedW', -17.4, -27.1, 5.6, 10.2, LAWN.curbTop, LAWN.grassTop],
  ['northBedE',  17.7, -27.1, 5.0, 10.2, LAWN.curbTop, LAWN.grassTop],
];

/* Four symmetrical white-coped circular ornamental planter rings on the SE & SW crescent lawns (20z Satellite 1:1) */
export const LAWN_RINGS = [
  [ 16.8, -1.2, 1.48],
  [ 16.8,  5.2, 1.48],
  [-16.8, -1.2, 1.48],
  [-16.8,  5.2, 1.48],
];

/* Danareksa-BUMN shared west courtyard framed planters & benches (strictly clear of laneWest, w1387200176 & ov_c3732a88ef) */
export const EAST_COURT_PLANTERS = [
  { id: 'eastCourtN', x: -257.5, z: -296.0, w: 6.4, d: 2.4, yaw: 0.045 },
  { id: 'eastCourtS', x: -256.8, z: -264.5, w: 6.8, d: 2.4, yaw: 0.045 },
];
export const EAST_COURT_BENCHES = [
  { x: -253.8, z: -291.5, yaw: 0.045 },
  { x: -253.8, z: -269.5, yaw: 0.045 },
];

/* Mirror-symmetrical lawn specimen trees [x, z, speciesIndex, scaleXZ, scaleY], deep inside BC.LAWNS (inset >= 4.0 m) */
export const DIAG_TREES = [
  [...toWorld([-13.2, -15.2]), 11, 0.78, 0.88], // Ketapang Kencana NW lawn center
  [...toWorld([ 13.2, -15.2]), 11, 0.78, 0.88], // Ketapang Kencana NE lawn center
];
export const LAWN_TREES = [
  [...toWorld([-14.8,  11.6]), 13, 0.78, 0.88], // Golden Tabebuya SW lawn center
  [...toWorld([ 14.8,  11.6]), 13, 0.78, 0.88], // Golden Tabebuya SE lawn center
];
/* Symmetrical North Grove trees rooted strictly inside NORTH_BEDS */
export const NORTH_GROVE_TREES = [
  [...toWorld([-17.4, -24.5]), 11, 0.72, 0.84],
  [...toWorld([-17.4, -29.8]), 11, 0.72, 0.84],
  [...toWorld([ 17.7, -24.5]), 11, 0.72, 0.84],
  [...toWorld([ 17.7, -29.8]), 11, 0.72, 0.84],
];
/* Symmetrical Royal Palm frontage colonnade rooted inside wing beds flanking Garuda + BU/MN (May 2025 Street View 1:1) */
export const FRONT_PALMS = [-17.5, -14.0, -10.5, 10.5, 14.0, 17.5].map(u => [
  ...gateToWorld(u, 1.50), 3, 0.90, 1.04,
]);
/* Planter-rooted trees in the Danareksa-BUMN shared courtyard + outer gate flanking shade trees */
export const EAST_COURT_TREES = [
  [-257.5, -296.0, 11, 0.78, 0.88], // Ketapang Kencana centered inside eastCourtN granite planter
  [-256.8, -264.5, 11, 0.80, 0.90], // Ketapang Kencana centered inside eastCourtS granite planter
  [-258.5, -309.5, 11, 0.86, 0.96], // Shade tree flanking West Exit (clear of Pos Satpam & w1387200176)
  [-185.0, -311.0, 11, 0.88, 0.98], // Shade tree flanking East Entrance (clear of East Pos Satpam & Telkom drive)
];
/* Complete curated BUMN vegetation list for deterministic auditing */
export const ALL_BUMN_TREES = [
  ...DIAG_TREES,
  ...LAWN_TREES,
  ...NORTH_GROVE_TREES,
  ...FRONT_PALMS,
  ...EAST_COURT_TREES,
];
