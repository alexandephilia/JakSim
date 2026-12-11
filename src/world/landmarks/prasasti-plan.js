/* Museum Taman Prasasti, Kantor Wali Kota Jakarta Pusat and GOR Kebon Jahe: pure data shared by builder and tests.
   VERIFIED (OSM): footprints and roads. VERIFIED (Street View Apr 2025, Aug 2024, Nov 2016): white Doric gable portico,
   PRASASTI pillar with an angel, plaza railing with stone piers, stone paths with brick edging, rows of grey ledger tombs,
   green cast-iron gothic spire, white piers and black fence lined with glodokan, teal glass library with a raked canopy.
   VERIFIED (Google satellite 2026): tree cover, star-patterned plaza north of the mayor's office, maroon hip roofs, car
   parks, two swimming pools, barrel-vault hall. Individual graves, trees and path grid are INFERRED arrangements. */
export const A = Math.atan2(6, 21);
const CA = Math.cos(A), SA = Math.sin(A);
export const ORIGIN = [-883, -1243.75];
export const world = (u, v, o = ORIGIN) => [o[0] + CA * u - SA * v, o[1] + SA * u + CA * v];
export const local = (x, z, o = ORIGIN) => [(x - o[0]) * CA + (z - o[1]) * SA, -(x - o[0]) * SA + (z - o[1]) * CA];

export const MUSEUM_RING = [[-870.5, -1247.5], [-891.5, -1253.5], [-895.5, -1240], [-874.5, -1234]];
/* Fence line; edges 6 to 8 face the junction and carry the plaza railing instead */
export const POLY = [[-1017, -1242.8], [-1024, -1262], [-1014, -1304], [-984, -1313], [-951, -1308], [-869.5, -1282.6], [-872, -1268.5], [-869.5, -1255], [-861.8, -1242.5], [-859.5, -1236], [-858.5, -1217], [-864, -1195.4], [-936.6, -1217.2]];
export const PLAZA = [[-870.4, -1247.4], [-868.9, -1254], [-862.2, -1242.6], [-860, -1236], [-859.2, -1220], [-868, -1220], [-874.4, -1233.8]];
export const RAIL_EDGES = [7, 8, 9], GATE_EDGE = 8;

const inPoly = (W, x, z) => { let c = false; for (let i = 0, j = W.length - 1; i < W.length; j = i++) { const [xi, zi] = W[i], [xj, zj] = W[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
const segDist = (px, pz, [ax, az], [bx, bz]) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(px - ax - t * dx, pz - az - t * dz); };
export const edgeDist = (W, x, z) => { let d = Infinity; for (let i = 0; i < W.length; i++) d = Math.min(d, segDist(x, z, W[i], W[(i + 1) % W.length])); return d; };
export const insideBy = (W, x, z, m) => inPoly(W, x, z) && edgeDist(W, x, z) >= m;
const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

/* Paths in the museum frame: [centre line, width]; east-west run along u, north-south along v */
export const PATH_U = [[-24, 2.2], [0, 3.2], [22, 2.2]], PATH_V = [[-26, 2.2], [-52, 2.2], [-78, 2.2], [-104, 2.2]];
export const Y = { lawn: 0.19, kerbV: 0.215, pathV: 0.24, kerbU: 0.262, pathU: 0.285, disc: 0.31 };
export const DISCS = [{ u: -52, v: 0, r: 6, kind: 'obelisk' }, { u: -104, v: -24, r: 5.5, kind: 'gothic' }, { u: -78, v: 22, r: 4, kind: 'angel' }];
export const PAVILION = { u: -8, v: -19, w: 7.2 };
export const OFFICE = { u: 3, v: 32, lu: 21, lv: 10, h: 4.4 };

const blockAt = (u, v, m) => {
  if (u > -13 - m && u < 18 && v > -8.5 - m && v < 8.5 + m) return true;
  if (Math.abs(u - OFFICE.u) < OFFICE.lu / 2 + m + 1 && Math.abs(v - OFFICE.v) < OFFICE.lv / 2 + m + 1) return true;
  if (Math.hypot(u - PAVILION.u, v - PAVILION.v) < PAVILION.w * 0.75 + m) return true;
  if (DISCS.some(d => Math.hypot(u - d.u, v - d.v) < d.r + m)) return true;
  return PATH_U.some(([c, w]) => Math.abs(v - c) < w / 2 + 0.3 + m) || PATH_V.some(([c, w]) => Math.abs(u - c) < w / 2 + 0.3 + m);
};
const scan = (line, along) => {
  const out = [];
  let a = null;
  for (let t = -150; t <= 80; t += 1) {
    const [c, w] = line, ok = [-1, 1].every(s => { const p = along === 'u' ? [t, c + s * w * 0.6] : [c + s * w * 0.6, t]; return insideBy(POLY, ...world(...p), 1.6) && !(p[0] > -14 && Math.abs(p[1]) < 9) && !(Math.abs(p[0] - OFFICE.u) < OFFICE.lu / 2 + 1 && Math.abs(p[1] - OFFICE.v) < OFFICE.lv / 2 + 1); });
    if (ok && a === null) a = t;
    if (!ok && a !== null) { if (t - 1 - a > 4) out.push([a, t - 1]); a = null; }
  }
  return out;
};
export const PATHS = [...PATH_U.flatMap(l => scan(l, 'u').map(([a, b]) => ['u', l[0], l[1], a, b])), ...PATH_V.flatMap(l => scan(l, 'v').map(([a, b]) => ['v', l[0], l[1], a, b]))];

/* Trees first, graves fill what is left */
export const TREES = [];
for (let u = -140; u < 22; u += 9.5) for (let v = -62; v < 56; v += 9.5) {
  const h = hash(u, v), tu = u + (h - 0.5) * 5, tv = v + (hash(v, u) - 0.5) * 5, [x, z] = world(tu, tv);
  if (!insideBy(POLY, x, z, 4.5) || blockAt(tu, tv, 1.4) || h < 0.08) continue;
  TREES.push([+x.toFixed(2), +z.toFixed(2), h < 0.3 ? 'mahoni' : h < 0.52 ? 'angsana' : h < 0.68 ? 'ketapang_tier' : h < 0.8 ? 'tabebuya' : h < 0.9 ? 'palem' : 'bungur', +(0.78 + hash(u + 3, v) * 0.22).toFixed(2)]);
}
for (const i of [12, 4]) {
  const [ax, az] = POLY[i], [bx, bz] = POLY[(i + 1) % POLY.length], l = Math.hypot(bx - ax, bz - az);
  for (let s = 4; s < l - 4; s += 4.6) {
    const x = ax + (bx - ax) * s / l, z = az + (bz - az) * s / l, n = [(bz - az) / l, -(bx - ax) / l], k = insideBy(POLY, x + n[0] * 1.8, z + n[1] * 1.8, 1) ? 1.8 : -1.8, p = [x + n[0] * k, z + n[1] * k];
    if (!blockAt(...local(...p), 0.8)) TREES.push([+p[0].toFixed(2), +p[1].toFixed(2), 'glodokan', 0.78]);
  }
}
for (let i = TREES.length - 1; i >= 0; i--) for (let j = 0; j < i; j++) if (Math.hypot(TREES[i][0] - TREES[j][0], TREES[i][1] - TREES[j][1]) < 3.2) { TREES.splice(i, 1); break; }
/* [x, z, kind 0..6, scale, tone 0..2] */
export const GRAVES = [];
for (let u = -138; u < 18; u += 4.1) for (let v = -60; v < 54; v += 2.7) {
  const h = hash(u * 1.7, v * 2.3), [x, z] = world(u, v);
  if (h < 0.18 || !insideBy(POLY, x, z, 4) || insideBy(PLAZA, x, z, 0) || edgeDist(PLAZA, x, z) < 2 || blockAt(u, v, 1.5) || TREES.some(t => Math.hypot(t[0] - x, t[1] - z) < 1.9)) continue;
  const k = hash(v, u * 3.1);
  GRAVES.push([x, z, k < 0.52 ? 0 : k < 0.72 ? 1 : k < 0.82 ? 2 : k < 0.89 ? 3 : k < 0.94 ? 4 : k < 0.97 ? 5 : 6, 0.85 + h * 0.3, Math.floor(hash(u + 9, v + 4) * 3)]);
}

/* Mayor's office forecourt */
export const BATIK = { o: [-962.5, -1196], hu: 12, hv: 15.5, apronU: 15.5, apronV: 18.5 };
export const PORTE = { v: 8.6, lu: 26, lv: 13, h: 5 };
export const LOTS = [{ o: [-930.7, -1188], hu: 9.6, hv: 15 }, { o: [-908.5, -1191], hu: 5.2, hv: 8 }];
export const NORTH_STRIP = { o: [-908, -1304.6], hu: 31, hv: 3.4 };
/* GOR Kebon Jahe: the big pool has no OSM footprint, the small one is drawn in OSM as building w501954780 */
export const POOL = { o: [-968.5, -1396], hu: 12.5, hv: 15.5, deck: 2.4 };
export const POOL2_RING = [[-986.5, -1380.5], [-962.5, -1372.5], [-967, -1358.5], [-991.5, -1366.5]];
export const NO_TREE = [[-899, -858, -1256, -1216], [-991, -947, -1418, -1358], [-982, -943, -1216, -1176]];
/* Paved compound floors sit below the road sidewalk ribbons, so drives and kerbs stay on top */
export const PAVE_Y = 0.17, BED_Y = 0.205, LOT_Y = 0.2;
export const SOUTH = [[-1018, -1236], [-862, -1187], [-871, -1168], [-882, -1140], [-900, -1090], [-918, -1066], [-1076, -1113], [-1060, -1160]];
export const NORTH = [[-1003, -1318], [-951, -1311.5], [-874, -1287], [-866, -1290], [-846, -1370], [-850, -1388], [-936, -1412], [-990, -1424], [-1006, -1360]];
export const GARDEN = [[-877.5, -1189], [-864.5, -1187.5], [-871, -1168], [-882, -1140], [-895, -1140]];
export const KERBSIDE = [[-869.5, -1255], [-861.8, -1242.5], [-859.5, -1236], [-858.5, -1217], [-853.5, -1214], [-853.5, -1231], [-858.5, -1242.5], [-867, -1257]];
const inBox = (x, z, q, m) => { const [u, v] = local(x, z, q.o); return Math.abs(u) < q.hu + m && Math.abs(v) < q.hv + m; };
export const COURT_TREES = [];
for (const W of [SOUTH, NORTH]) for (let u = -260; u < 160; u += 8) for (let v = -190; v < 190; v += 8) {
  const [x, z] = world(u + (hash(u, v) - 0.5) * 3, v + (hash(v, u) - 0.5) * 3);
  if (!insideBy(W, x, z, 2) || NO_TREE.some(r => x > r[0] && x < r[1] && z > r[2] && z < r[3]) || [...LOTS, NORTH_STRIP, POOL].some(q => inBox(x, z, q, 1.5)) || inBox(x, z, { o: [-968, -1166], hu: 15, hv: 9 }, 0)) continue;
  const h = hash(u + 5, v + 2);
  COURT_TREES.push([+x.toFixed(2), +z.toFixed(2), h < 0.45 ? 'ketapang_tier' : h < 0.7 ? 'tabebuya' : h < 0.85 ? 'palem' : 'tabebuya_yel', 0.62]);
}
