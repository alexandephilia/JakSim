/* Mahkamah Konstitusi compound: Gedung I (w497570492), Gedung II podium (w496843542) and Gedung II tower (w121716538,
   OSM name still "Kementerian Desa"). Pure data shared by the builder and tests, world coordinates (+x east, +z south).
   VERIFIED (Street View Apr 2025, Jl. Medan Merdeka Barat 6-7 and Jl. Abdul Muis 24): fluted portico under dark MAHKAMAH
   KONSTITUSI letters, broad stair, grey-green ribbed dome on a colonnaded drum right behind the portico, ribbed pale tower
   with crowned setbacks; low stone planter wall with bare poles on the street; Gedung II white panel front with red Garuda
   panel and LED wall, dark street name wall, flag row; Gedung II tower carrying MAHKAMAH KONSTITUSI over a dark inverted
   triangle between white wings, and red letters on the Jl. Abdul Muis side.
   VERIFIED (Google satellite 2026): dome and tower positions, two front lawns, green roof court, maroon octagon roof.
   Heights: Gedung I tower 75.3 m and 16 floors, published; everything else INFERRED from photos. */
export const MK_RING = [[-606.5, -1128], [-568, -1127.5], [-568.5, -1101], [-637.5, -1102.5], [-636.5, -1129]];
export const MK2_RING = [[-568, -1084], [-559.5, -1084], [-560, -1068.5], [-568.5, -1069], [-569, -1058], [-602, -1059], [-602, -1063.5], [-610.5, -1064], [-610.5, -1086], [-601, -1085.5], [-601, -1090.5], [-567.5, -1089]];
export const ROAD_EDGE_X = -529;

export const FACE = { x: -568.25, z: -1114.25, w: 26.5 };
export const PODIUM_H = 19.6;
export const PORTICO = { w: 25, depth: 5.4, base: 3.2, cols: 9, colStep: 2.8, colV: 4.2 };
export const STAIR = { w: 21.6, steps: 16, tread: 0.55 };
export const STAIR_X1 = FACE.x + PORTICO.depth + STAIR.steps * STAIR.tread;
export const DOME = { x: -579.5, z: -1114.4, drumR: 8.4, r: 6.7 };
export const ATRIUM = { x0: -600, x1: -592, z0: -1120.5, z1: -1108.5 };
/* Gedung I tower: footprint, then setbacks [inset, y0, y1] */
export const TOWER = { x0: -635.8, x1: -602.6, z0: -1127.4, z1: -1103.0 };
export const TOWER_TIERS = [[0, 19.6, 55.4], [2.6, 56.8, 63.6], [7.0, 65.0, 69.0]];

export const MK2 = { gf: 4.8, roof: 14.0, front: { x: -559.5, z0: -1084, z1: -1068.5, top: 15.4 } };
export const GARUDA = { z: -1073.4, w: 5.2, y0: 5.0, y1: 16.6 };
export const LED = { z: -1080.0, w: 7.2, y0: 5.5, y1: 11.4 };
export const COURT = { x0: -600, x1: -575, z0: -1085.4, z1: -1063.6 };
export const COURT_SKIRT = { x0: -601.0, x1: -569.8, z0: -1088.4, z1: -1060.2 };
export const COURT_PAVILION = { x0: -599.0, x1: -588.5, z0: -1075.5, z1: -1066.0 };
export const TOWER2 = { h: 39, top: 3.2, wingV: 0.45, cb: 3.6, octR: 7.6 };

/* Ground slabs [name, material, x0, x1, z0, z1, top]; road ribbons are 0.302, sidewalk ribbons 0.222 to 0.246 */
export const SLABS = [
  ['plaza', 'granite', -568.0, -541.2, -1126.0, -1097.5, 0.20],
  ['garden', 'granite', -556.0, -541.2, -1097.5, -1094.6, 0.20],
  ['lot2', 'asphalt', -559.4, -541.2, -1090.2, -1062.4, 0.20],
  ['brick', 'brick', -539.4, -530.7, -1126.2, -1062.0, 0.195],
];
export const LAWNS = [[-552.4, -542.4, -1125.2, -1116.4], [-552.4, -542.4, -1112.1, -1095.6]];
export const WALLS = [[-1126.0, -1116.5], [-1112.0, -1094.7], [-1090.2, -1062.5]];
export const WALL_X = [-541.2, -539.6], WALL_H = 0.85;
export const NAME_WALL = { x: -540.1, z: -1076.2, len: 5.4 };
export const FLAGS2 = [-1072.0, -1070.4, -1068.8, -1067.2, -1065.6];
export const POLES = [-1124.5, -1121.8, -1119.1, -1109.4, -1106.7, -1104.0, -1101.3, -1098.6];
export const POLE_X = -542.0, FLAGPOLE = { x: -545.2, z: -1104.6, h: 15 };
export const CANOPIES = [{ x0: -547.0, x1: -541.4, z: -1128 }, { x0: -547.4, x1: -541.8, z: -1060.6 }];
export const BOOTH = { x: -544.0, z: -1065.0, lx: 2.2, lz: 2.0 };
export const CARS2 = [[-546.6, -1086.6], [-546.6, -1083.4], [-546.6, -1080.2]];
export const POTS = [[-537.8, -1122], [-537.8, -1107], [-537.8, -1099], [-537.8, -1086], [-537.8, -1071], [-537.8, -1066]];
export const TREES = [
  [-546.4, -1119.6, 'ketapang_tier', 0.6], [-545.2, -1109.4, 'tabebuya', 0.5], [-546.0, -1099.2, 'ketapang_tier', 0.62],
  [-543.2, -1088.0, 'ketapang_tier', 0.5], [-543.2, -1069.8, 'ketapang_tier', 0.5],
];
/* Jl. Abdul Muis side of the Gedung II tower */
export const REAR = { wallX: -650.2, z: -1069.5, len: 13, canopyX: -646.0 };
export const SITE_RECTS = [[-568, -530.7, -1126.2, -1094.6], [-559.4, -530.7, -1090.2, -1062.4]];
export const FRONTAGE_Z = [-1133, -1060];
