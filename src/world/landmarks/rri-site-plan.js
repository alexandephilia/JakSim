/* RRI Pusat (wing w122152287) facade, roof and parcel plan: pure data shared by the builder and tests.
   Frame: origin = south end of the east facade, +u north along the facade, +v east toward Jl. Medan Merdeka Barat.
   VERIFIED (OSM): wing footprint, parking aisle w594484406, gate stubs w594484407/w1485778814, road w756109920.
   VERIFIED (Street View Apr 2025): white piers, dark ribbon windows, ivory spandrels, slotted attic with block eaves,
   rri signboard at the south end, south-wall mural, blue south eave and entrance fascia, white ball-capped fence piers,
   orange videotron, gate arch, green-roofed shelter, dark name plaque, palms, sidewalk pots.
   VERIFIED (Google satellite 2026): roof inventory (two large dishes, tanks, three plant rooms, terracotta-coated volume),
   angled parking, solar array and dishes on the north block.
   Fence line, gate pier and videotron are triangulated from two panoramas (about 2 m). Other dimensions INFERRED. */
export const WING_RING = [[-577.5, -1201], [-558.5, -1201], [-560.5, -1141.5], [-578.5, -1142], [-578, -1157], [-585.5, -1157.5], [-584.5, -1178], [-578, -1178]];
export const ORIGIN = [-560.5, -1141.5], YAW = Math.atan2(-59.5, 2), FACE_L = Math.hypot(2, 59.5);
const C = Math.cos(YAW), S = Math.sin(YAW);
export const toWorld = (u, v) => [ORIGIN[0] + C * u - S * v, ORIGIN[1] + S * u + C * v];
export const toLocal = (x, z) => [(x - ORIGIN[0]) * C + (z - ORIGIN[1]) * S, -(x - ORIGIN[0]) * S + (z - ORIGIN[1]) * C];

export const AISLE = [[-551.5, -1199], [-553, -1136]], STUB = [[-524.5, -1135.5], [-538.5, -1136], [-553, -1136]];
export const DRIVE_HW = 1.6, ROAD_POLY = [[-524.5, -1135.5], [-520, -1273]], ROAD_HW = 4.0, SIDEWALK_W = 2.1;

/* Facade levels */
export const BAYS_N = 8, BAY_W = FACE_L / BAYS_N;
export const Y = { gf: 4.6, win0: 7.0, floor: 3.3, winH: 1.7, floors: 5, beam: 23.5, slot: 24.3, eave: 25.6, deck: 26.0, top: 27.6 };
export const SIGN = { u0: 1.2, u1: 22.0, y0: 19.9, y1: 24.9, v0: 0.5, v1: 1.9 };
export const ENTRANCE = { u0: 14.0, u1: 22.0 };

/* Ground: tops stay under the OSM road ribbon (0.302) where they touch it, with >= 2 cm between overlaps */
export const ROAD_Y = 0.302;
export const SLABS = [
  ['base',  'asphalt',  29.7, 8.6, 64.6, 17.4, 0.20],
  ['bays',  'asphalt',  29.0, 3.2, 56.0,  4.5, 0.34],
  ['lot',   'asphalt',  29.7, 13.2, 64.6, 8.4, 0.34],
  ['walk',  'granite',  29.76, 0.45, 59.5, 0.9, 0.46],
  ['brick', 'brick',    30.4, 26.15, 63.2, 7.5, 0.195],
];
export const PLANTER = { u0: -2.2, u1: 61.5, v0: 17.4, v1: 21.4, curb: 0.50, turf: 0.55 };
export const BAY = { v0: 0.95, v1: 5.4, w: 2.5 };
export const BAY_PITCH = BAY.w * Math.SQRT2;
/* u at the walkway kerb; stalls slant 45 degrees north toward the aisle */
export const BAY_U = (() => {
  const out = [];
  for (let u = 3.0; u + BAY_PITCH * 0.5 + (BAY.v1 - BAY.v0) < 57; u += BAY_PITCH) {
    const hi = u + BAY_PITCH * 0.5 + (BAY.v1 - BAY.v0), lo = u - BAY_PITCH * 0.5;
    if (hi > ENTRANCE.u0 && lo < ENTRANCE.u1) continue;
    out.push(+u.toFixed(3));
  }
  return out;
})();
export const bayOccupied = i => ((i * 7 + 3) % 5) < 4;

export const FENCE = { v: 22.0, u0: -1.4, u1: 61.5, pier: 4.2 };
export const PLAQUE = { u: 23.8, len: 3.2 };
export const GATE_PIERS = [[-540.1, -1138.85], [-540.1, -1133.15]];
export const GUARD_POST = { x: -540.8, z: -1131.9, lx: 2.2, lz: 2.0 };
export const ARCH = { x0: -546.5, x1: -540.9, z: -1136, half: 2.55, spring: 3.3, apex: 4.5 };
export const VIDEOTRON = { u: 3.2, v: 19.4, yaw: 0.36, w: 5.6, y0: 4.3, y1: 8.1 };
export const SHELTER = { u: 32.5, v: 24.4, len: 8.6, depth: 2.6 };
export const POTS = [[2.5, 28.4], [11.0, 28.4], [20.0, 28.4], [26.0, 28.4], [40.5, 28.4], [49.0, 28.4], [57.0, 28.4]];
/* [u, v, species, scale] */
export const TREES = [
  [8.5, 19.5, 'palem', 1.0], [13.5, 19.5, 'palem', 0.92],
  [19.5, 19.4, 'ketapang_tier', 0.5], [40.0, 19.4, 'ketapang_tier', 0.7], [47.0, 19.4, 'palem', 0.95], [54.0, 19.4, 'ketapang_tier', 0.7],
  [1.0, 25.4, 'ketapang_tier', 0.62], [14.5, 25.4, 'ketapang_tier', 0.62], [44.0, 25.4, 'ketapang_tier', 0.62], [53.0, 25.4, 'ketapang_tier', 0.62],
];
export const FRONTAGE_Z = [-1204.5, -1133];
export const SITE_RECT = [-561.2, -530.6, -1204.0, -1137.8];
/* The strip below the mural and the gate arch stays open (Street View) */
export const MURAL_RECT = [-584, -540.6, -1141.4, -1129.6];

/* Wing roof, world coordinates */
export const ROOF_DISHES = [{ x: -568.4, z: -1178.2, r: 2.2 }, { x: -573.5, z: -1150.7, r: 2.6 }, { x: -567.4, z: -1172.4, r: 1.6 }];
export const ROOF_TANKS = [{ x: -566.8, z: -1167.4, r: 1.5, h: 2.2 }, { x: -567.6, z: -1149.4, r: 1.35, h: 2.0 }, { x: -575.8, z: -1155.4, r: 0.9, h: 1.7 }];
export const ROOF_ROOMS = [
  { x0: -567.2, x1: -562.3, z0: -1198.3, z1: -1195.0, h: 2.8 },
  { x0: -564.4, x1: -562.0, z0: -1190.6, z1: -1186.2, h: 2.4 },
  { x0: -575.2, x1: -571.6, z0: -1186.0, z1: -1181.3, h: 2.8 },
];
export const ROOF_TERRA = { x0: -576.0, x1: -570.8, z0: -1177.4, z1: -1162.4, h: 1.5 };
/* North block w122152251 roof */
export const NORTH_PV = { x0: -606.0, x1: -589.0, z0: -1184.0, z1: -1175.5 };
export const NORTH_DISHES = [{ x: -594.5, z: -1197.2, r: 2.2 }, { x: -587.6, z: -1196.8, r: 2.4 }, { x: -593.8, z: -1190.6, r: 2.1 }];
