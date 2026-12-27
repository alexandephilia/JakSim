import { clearance, inPoly } from './grogol-campus-plan.js';
import { runRegionalSlices } from './regional-slices.js';
import { ZONES, mallStreetSteps } from './satrio-malls-plan.js';

/* Rasuna Epicentrum, the Soemantri Brodjonegoro sports centre, Taman Rasuna and TPU Menteng Pulo: pure data and planting plan.
   Shapes come from the map (track, pitches, roads); the pools, tennis rows and cemetery limits were read off satellite view. */
/* Building parts redrawn by rasuna-buildings.js */
export const PARTS = { hLow: 'w180537086', hTower: 'w485762769', luwansa: 'w850317447' };
export const RASUNA_CURATION = {
  w121129287: { n: 'Taman Rasuna North Tower', h: 112, st: 2, t: 'apartments', own: true, note: 'Apartemen Taman Rasuna, Rasuna Epicentrum: dinding putih abu, celah slate vertikal, aksen cokelat bata, mahkota bertingkat.' },
  w180537075: { n: 'Taman Rasuna South Tower', h: 112, st: 2, t: 'apartments', own: true, note: 'Apartemen Taman Rasuna, Rasuna Epicentrum: dinding putih abu, celah slate vertikal, aksen cokelat bata, mahkota bertingkat.' },
  w121129321: { n: 'Apartemen Taman Rasuna Tower 1 - Wisma Turi', h: 101.5, st: 2, t: 'apartments', own: true, note: 'Apartemen Taman Rasuna, Rasuna Epicentrum: dinding putih abu, celah slate vertikal, aksen cokelat bata, mahkota bertingkat.' },
  w121129236: { n: 'Apartemen Taman Rasuna Tower 10 - Wisma Johar', h: 112, st: 2, t: 'apartments', own: true, note: 'Apartemen Taman Rasuna, Rasuna Epicentrum: dinding putih abu, celah slate vertikal, aksen cokelat bata, mahkota bertingkat.' },
  w121129306: { n: 'Apartemen Taman Rasuna Tower 11 - Wisma Mayangsari', h: 112, st: 2, t: 'apartments', own: true, note: 'Apartemen Taman Rasuna, Rasuna Epicentrum: dinding putih abu, celah slate vertikal, aksen cokelat bata, mahkota bertingkat.' },
  w121129264: { n: 'Apartemen Taman Rasuna Tower 12 - Wisma Cempaka', h: 98, st: 2, t: 'apartments', own: true, note: 'Apartemen Taman Rasuna, Rasuna Epicentrum: dinding putih abu, celah slate vertikal, aksen cokelat bata, mahkota bertingkat.' },
  w121129303: { n: 'Apartemen Taman Rasuna Tower 14 - Wisma Tanjung', h: 105, st: 2, t: 'apartments', own: true, note: 'Apartemen Taman Rasuna, Rasuna Epicentrum: dinding putih abu, celah slate vertikal, aksen cokelat bata, mahkota bertingkat.' },
  w121129254: { n: 'Apartemen Taman Rasuna Tower 15 - Wisma Kenari', h: 105, st: 2, t: 'apartments', own: true, note: 'Apartemen Taman Rasuna, Rasuna Epicentrum: dinding putih abu, celah slate vertikal, aksen cokelat bata, mahkota bertingkat.' },
  w121129232: { n: 'Apartemen Taman Rasuna Tower 16 - Wisma Srigading', h: 105, st: 2, t: 'apartments', own: true, note: 'Apartemen Taman Rasuna, Rasuna Epicentrum: dinding putih abu, celah slate vertikal, aksen cokelat bata, mahkota bertingkat.' },
  w228952240: { n: 'Apartemen Taman Rasuna Tower 17 - Wisma Kemuning', h: 112, st: 2, t: 'apartments', own: true, note: 'Apartemen Taman Rasuna, Rasuna Epicentrum: dinding putih abu, celah slate vertikal, aksen cokelat bata, mahkota bertingkat.' },
  w125586129: { n: 'Apartemen Taman Rasuna Tower 2 - Wisma Melati', h: 101.5, st: 2, t: 'apartments', own: true, note: 'Apartemen Taman Rasuna, Rasuna Epicentrum: dinding putih abu, celah slate vertikal, aksen cokelat bata, mahkota bertingkat.' },
  w121129307: { n: 'Apartemen Taman Rasuna Tower 3 - Wisma Palem', h: 112, st: 2, t: 'apartments', own: true, note: 'Apartemen Taman Rasuna, Rasuna Epicentrum: dinding putih abu, celah slate vertikal, aksen cokelat bata, mahkota bertingkat.' },
  w121129282: { n: 'Apartemen Taman Rasuna Tower 4 - Wisma Melur', h: 101.5, st: 2, t: 'apartments', own: true, note: 'Apartemen Taman Rasuna, Rasuna Epicentrum: dinding putih abu, celah slate vertikal, aksen cokelat bata, mahkota bertingkat.' },
  w176638809: { n: 'Apartemen Taman Rasuna Tower 6 - Wisma Teratai', h: 98, st: 2, t: 'apartments', own: true, note: 'Apartemen Taman Rasuna, Rasuna Epicentrum: dinding putih abu, celah slate vertikal, aksen cokelat bata, mahkota bertingkat.' },
  w176638810: { n: 'Apartemen Taman Rasuna Tower 7 - Wisma Kenanga', h: 112, st: 2, t: 'apartments', own: true, note: 'Apartemen Taman Rasuna, Rasuna Epicentrum: dinding putih abu, celah slate vertikal, aksen cokelat bata, mahkota bertingkat.' },
  w121129214: { n: 'Apartemen Taman Rasuna Tower 8 - Wisma Sedap Malam', h: 98, st: 2, t: 'apartments', own: true, note: 'Apartemen Taman Rasuna, Rasuna Epicentrum: dinding putih abu, celah slate vertikal, aksen cokelat bata, mahkota bertingkat.' },
  w121129286: { n: 'Apartemen Taman Rasuna Tower 9 - Wisma Akasia', h: 112, st: 2, t: 'apartments', own: true, note: 'Apartemen Taman Rasuna, Rasuna Epicentrum: dinding putih abu, celah slate vertikal, aksen cokelat bata, mahkota bertingkat.' },
  w228912086: { n: 'Generali Tower (Gran Rubina)', h: 88, st: 2, t: 'office', own: true, note: 'Sirip perunggu gelap rapat, mahkota kisi terbuka, kanopi cokelat.' },
  r17448026: { n: 'The Masterpiece, Rasuna Epicentrum', h: 140, st: 2, t: 'apartments', own: true, note: 'Menara krem dengan jembatan langit ke Empyreal.' },
  r17448027: { n: 'The Grove Suites by GRAND ASTON', h: 42, st: 2, t: 'hotel', own: true, note: 'Hotel krem dengan kanopi lengkung di kaki menara Masterpiece.' },
  w161264735: { n: 'The Empyreal, Rasuna Epicentrum', h: 112, st: 2, t: 'apartments', own: true, note: 'Menara krem kembaran Masterpiece, dihubungkan jembatan langit.' },
  w485762767: { n: 'Harmony Tower, Rasuna Epicentrum', h: 133, st: 2, t: 'apartments', own: true, note: 'Menara apartemen krem dan putih.' },
  w485762768: { n: 'Serenity Tower, Rasuna Epicentrum', h: 112, st: 2, t: 'apartments', own: true, note: 'Menara apartemen krem dan putih.' },
  w850317448: { n: 'Trinity Tower Annex', h: 45.5, st: 2, t: 'office', own: true, note: 'Gedung pita putih abu di kaki Trinity Tower.' },
  w180782273: { n: 'Hotel JS Luwansa', h: 12, st: 2, t: 'hotel', own: true, note: 'Podium kaca beratap lebar, menara putih celah vertikal dengan mahkota gerigi.' },
  w485762035: { n: 'LKPP', h: 44, st: 2, t: 'government_office', own: true, note: 'Baji kaca biru beratap miring di atas pilotis putih, dengan takikan teras.' },
  w121129268: { n: 'Rumah Sakit MMC', h: 22, st: 2, t: 'hospital', own: true, note: 'Dinding putih berjendela kotak, pita biru di puncak.' },
  w169319926: { n: 'Pusat Perfilman H. Usmar Ismail', h: 14, st: 2, t: 'government_office', own: true, note: 'Aula putih beratap lengkung dengan portal merah.' },
  w157357280: { n: 'Masjid Al-Bakrie Taman Rasuna', h: 13, st: 2, t: 'mosque', own: true, note: 'Masjid putih berpedimen, kubah merah bata, menara segi delapan.' },
  w125697203: { n: 'Elite Club Epicentrum', h: 13, st: 2, t: 'sports_centre', own: true, note: 'Klub olahraga: kotak kaca gelap di atas tiang perak miring.' },
  w485764312: { n: 'Yellowstone Data Center', h: 38.5, st: 2, t: 'office', own: true, note: 'Pusat data berdinding panel logam dengan deret pendingin di atap.' },
  w176732847: { n: 'The H Tower', h: 114, st: 2, t: 'office', own: true, note: 'Menara kaca berbingkai putih di atas podium, Jl. H.R. Rasuna Said.' },
  w486534447: { n: 'Universitas Bakrie', h: 18, st: 2, t: 'university', own: true, note: 'Gedung kampus Universitas Bakrie.' },
  w484492790: { n: 'Gedung Nyi Ageng Serang', h: 35, st: 2, t: 'government_office', own: true, note: 'Gedung Pemprov DKI Jakarta sembilan lantai.' },
  w484502578: { n: 'Mal Pelayanan Publik DKI Jakarta', h: 42, st: 2, t: 'government_office', own: true, note: 'Pusat layanan publik DKI Jakarta.' },
};
export const AREA = { x: [480, 1184], z: [3480, 4700] };
export const PITCH = [[753.5, 4146.5], [757, 4131], [764.5, 4121], [774.5, 4112.5], [789.5, 4107], [803, 4109], [818, 4118], [828.5, 4131], [843.5, 4233], [838, 4244.5], [827.5, 4253.5], [808.5, 4263], [791, 4260], [777.5, 4250.5], [770.5, 4237.5]];
export const TRACK_W = 8.5;
export const FOOTBALL = { x: 798, z: 4185, yaw: Math.atan2(0.977, 0.17), l: 98, w: 58 };
export const TENNIS = [[836.5, 4093.5], [871.5, 4087], [898, 4233.5], [863, 4240]];
export const PRACTICE = [[645, 4236], [722, 4224], [727, 4261], [738, 4333], [662, 4344]];
export const BASKET = [[794, 4299], [840, 4290], [848, 4324], [801, 4334]];
export const CLAY = [[745, 4047], [752, 4087], [720, 4092], [712, 4052]];
export const HALL = [[854, 4269], [877, 4265], [882, 4292], [859, 4296]];
export const POOL_DECK = [[658, 4091.5], [693, 4085.5], [702, 4129], [666, 4136]];
export const POOLS = { lap: { x: 679.5, z: 4114, l: 34, w: 21 }, kids: { x: 675, z: 4093, l: 9, w: 9 } };
export const LAGOONS = [{ x: 1054, z: 3797, a: 17, b: 13 }, { x: 1032, z: 3991, a: 11, b: 14 }];
export const RASUNA_COURT = [[1020, 3824], [1025, 3858], [1008, 3861], [1004, 3826]];
export const SCHOOLS = [
  { name: 'SMP NEGERI 145', ring: [[1111.5, 4198.5], [1159.5, 4187], [1147, 4143.5], [1123, 4111.5], [1081, 4111.5], [1065.5, 4120], [1095, 4166]] },
  { name: 'SMA NEGERI 79', ring: [[1148, 4315], [1184, 4298], [1184, 4259], [1176, 4234], [1122, 4244]] },
  { name: 'SDN MENTENG ATAS 21', ring: [[1112, 4198], [1122, 4244], [1176, 4234], [1160, 4187]] },
];
export const CEMETERY = [[955, 4200], [958, 4246], [943, 4316], [934, 4374], [925, 4422], [899, 4490], [896, 4506], [906, 4590], [1024, 4597], [1156, 4580], [1150, 4520], [1140, 4420], [1120, 4370], [1100, 4364], [1072, 4342], [1066, 4320], [1078, 4290], [1110, 4240], [1096, 4196], [1080, 4160], [1060, 4120], [1020, 4100], [960, 4110], [938, 4130]];
/* Open ground that the map leaves bare: gardens and woodland, grassed wherever no road, building or mapped lot is in the way */
export const GREENS = [[[900, 3945], [1070, 3930], [1110, 4000], [1184, 4010], [1184, 4600], [905, 4600], [880, 4510], [960, 4240], [905, 4030]], [[930, 3600], [1108, 3596], [1106, 3890], [960, 3920], [900, 3890], [950, 3800]], [[645, 4086], [760, 4040], [880, 4060], [905, 4240], [890, 4330], [740, 4345], [650, 4350]], [[484, 3490], [740, 3490], [735, 3770], [484, 3800]]];
/* Open blocks and lots the street planting must stay off */
const box = Z => [[Z.x[0], Z.z[0]], [Z.x[1], Z.z[0]], [Z.x[1], Z.z[1]], [Z.x[0], Z.z[1]]];
const grow = (W, d) => { const cx = W.reduce((s, p) => s + p[0], 0) / W.length, cz = W.reduce((s, p) => s + p[1], 0) / W.length; return W.map(([x, z]) => { const l = Math.hypot(x - cx, z - cz); return [x + (x - cx) / l * d, z + (z - cz) / l * d]; }); };
const oval = ({ x, z, a, b }, d) => [...Array(16)].map((_, i) => [x + Math.cos(i * Math.PI / 8) * (a + d), z + Math.sin(i * Math.PI / 8) * (b + d)]);
export const BLOCKED = [...ZONES.map(box), grow(PITCH, 11), grow(TENNIS, 2), grow(PRACTICE, 1), grow(BASKET, 2), grow(CLAY, 2), grow(HALL, 3), grow(POOL_DECK, 2), ...LAGOONS.map(l => oval(l, 5)), grow(RASUNA_COURT, 2), CEMETERY];

const hash = (a, b) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };
const r2 = v => +v.toFixed(2);
/* Clip a convex ring to lo <= p.n < hi */
export function band(ring, nx, nz, lo, hi) {
  let out = ring;
  for (const [s, k] of [[1, lo], [-1, -hi]]) { const src = out; out = []; for (let i = 0; i < src.length; i++) { const a = src[i], b = src[(i + 1) % src.length], da = s * (a[0] * nx + a[1] * nz) - k, db = s * (b[0] * nx + b[1] * nz) - k; if (da >= 0) out.push(a); if (da * db < 0) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } }
  return out.length > 2 ? out : null;
}

export function planCemetery(K, lots = []) {
  return runRegionalSlices({}, cemeterySteps(K, lots));
}

function* cemeterySteps(K, lots) {
  const out = { lawn: [], green: [], graves: [], trees: [], belt: [] }, xs = CEMETERY.map(p => p[0]), zs = CEMETERY.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), D = 2;
  function* rows(W, list, ok) {
    const X = W.map(p => p[0]), Z = W.map(p => p[1]), lo = Math.min(...X), hi = Math.max(...X), end = Math.max(...Z);
    for (let z = Math.ceil(Math.min(...Z) / D) * D; z < end; z += D) {
      yield;
      const mid = z + D / 2;
      let from = null;
      for (let x = Math.ceil(lo / D) * D; x <= hi + D; x += D) {
        const y = x <= hi && inPoly(W, x, mid) && K.road(x, mid) > 1.4 && K.bld(x, mid) > 1.6 && ok(x, mid);
        if (y && from === null) from = x;
        if (!y && from !== null) { list.push([from - D / 2, x - D / 2, z, z + D]); from = null; }
      }
    }
  }
  yield* rows(CEMETERY, out.lawn, () => true);
  const stay = [...lots.filter(W => W.some(p => p[0] > 600 && p[1] > 3500 && p[1] < 4700)), ...BLOCKED.slice(ZONES.length)], bb = stay.map(W => [Math.min(...W.map(p => p[0])), Math.max(...W.map(p => p[0])), Math.min(...W.map(p => p[1])), Math.max(...W.map(p => p[1])), W]);
  const open = (x, z) => !bb.some(q => x > q[0] - 2 && x < q[1] + 2 && z > q[2] - 2 && z < q[3] + 2 &&
    (inPoly(q[4], x - 1, z - 1) || inPoly(q[4], x + 1, z + 1)));
  for (const W of GREENS) yield* rows(W, out.green, open);
  /* Graves stand in blocks with walking strips between them, long side north to south with the lean of the qibla */
  const a = 0.44, c = Math.cos(a), s = Math.sin(a), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  for (let i = -110; i <= 110; i++) for (let j = -85; j <= 85; j++) {
    if (j === -85) yield;
    const u = i * 2.3 + Math.floor(i / 9) * 2.2, v = j * 3.5 + Math.floor(j / 6) * 2.4, x = cx + u * c - v * s, z = cz + u * s + v * c, h = hash(i * 3.1, j * 7.7);
    if (h < 0.2 || hash(Math.floor(i / 9), Math.floor(j / 6)) < 0.08 || !inPoly(CEMETERY, x, z) || K.road(x, z) < 2.6 || K.bld(x, z) < 3 || beltSide(x, z)) continue;
    out.graves.push([r2(x), r2(z), a + (h - 0.6) * 0.08, Math.floor(h * 997) % 4]);
  }
  for (let x = x0; x < x1; x += 13) for (let z = z0; z < z1; z += 13) {
    const h = hash(x, z), px = x + (h - 0.5) * 9, pz = z + (hash(z, x) - 0.5) * 9; if (!inPoly(CEMETERY, px, pz) || K.road(px, pz) < 3 || K.bld(px, pz) < 4.5) continue;
    if (beltSide(px, pz)) out.belt.push([r2(px), r2(pz), h < 0.5 ? 'angsana' : 'mahoni', r2(0.95 + h * 0.25)]);
    else if (h < 0.36) out.trees.push([r2(px), r2(pz), h < 0.17 ? 'bungur' : h < 0.27 ? 'angsana' : 'ketapang', r2(0.7 + h * 0.6)]);
  }
  return out;
}
/* The dense tree wall along Jl. H. Achmad Bakrie Timur and along Jl. Casablanca */
const beltEdge = CEMETERY.slice(0, 8);
const beltSide = (x, z) => z > 4568 || segs(beltEdge, x, z) < 13;
const segs = (l, x, z) => { let d = 1e9; for (let i = 1; i < l.length; i++) { const [a, b] = [l[i - 1], l[i]], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); d = Math.min(d, Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t)); } return d; };

/* Nearest free place to (x, z) with the given gaps */
export function spot(K, taken, x, z, r, road, bld) {
  for (let d = 0; d <= r; d += 1.5) for (let i = 0; i < (d ? 16 : 1); i++) { const px = x + Math.cos(i * Math.PI / 8) * d, pz = z + Math.sin(i * Math.PI / 8) * d; if (K.road(px, pz) >= road && K.bld(px, pz) >= bld && !taken.some(W => Array.isArray(W[0]) ? inPoly(W, px, pz) : Math.hypot(W[0] - px, W[1] - pz) < W[2] + bld)) { taken.push([px, pz, bld]); return [r2(px), r2(pz)]; } }
  return null;
}

export function planRasuna(roads, blds, lots = []) {
  return runRegionalSlices({}, rasunaSteps(roads, blds, lots));
}

export function* rasunaSteps(roads, blds, lots = []) {
  const K = clearance(roads, blds, AREA), taken = BLOCKED.slice(0);
  const streets = yield* mallStreetSteps(roads, blds, [...lots, ...BLOCKED], [AREA]);
  const cemetery = yield* cemeterySteps(K, lots);
  yield;
  /* Promenade: lamps and benches beside the mapped riverside walk */
  const promenade = [];
  for (const r of roads) if (/Riverside Rasuna/.test(r.n || '')) for (let i = 1, left = 6; i < r.l.length; i++) { const [p, q] = [r.l[i - 1], r.l[i]], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (!L) continue; let t = left; for (; t < L; t += 14) for (const s of [-1, 1]) { const x = p[0] + (q[0] - p[0]) * t / L - (q[1] - p[1]) / L * s * 2.9, z = p[1] + (q[1] - p[1]) * t / L + (q[0] - p[0]) / L * s * 2.9; if (K.road(x, z) > 0.6 && K.bld(x, z) > 1) { promenade.push([r2(x), r2(z), Math.atan2(q[1] - p[1], q[0] - p[0]), promenade.length]); break; } } left = t - L; }
  const at = (list, road, bld, r = 22) => list.map(([x, z, ...rest]) => { const p = spot(K, taken, x, z, r, road, bld); return p && [...p, ...rest]; }).filter(Boolean);
  const stalls = at([[742, 4275], [752, 4282], [802, 4350], [818, 4342], [556, 4236], [566, 4240], [912, 3692], [922, 3690], [1120, 4104], [1150, 4130], [1176, 4198], [1108, 4312], [1114, 4310], [1120, 4307], [1088, 4330], [700, 4030], [640, 4052], [1128, 3870], [1105, 3600]], 1.8, 2.6);
  const motos = at([[735, 4282], [790, 4352], [1104, 4330], [1140, 4126], [588, 4250], [1090, 3948], [1122, 3820], [905, 3650]], 1.6, 3.4);
  const benches = at([[712, 4100], [722, 4112], [704, 4150], [746, 4268], [758, 4090], [782, 4086], [980, 3960], [1000, 3900], [1010, 4010], [1060, 3850], [1084, 3800], [960, 3990]], 2, 2.4);
  const haltes = at([[640, 4052, -0.3], [924, 4300, 1.75], [1104, 3700, 1.57]], 1.8, 2.6);
  const names = at([[744, 4030, 'RASUNA EPICENTRUM', 0.31, 0.95], [752, 4292, 'GOR SOEMANTRI BRODJONEGORO', 0, 1], [952, 3940, 'TAMAN RASUNA', -0.9, 0.2], [1072, 4346, 'TPU MENTENG PULO', 1, 0.2], [1128, 4108, 'SMP NEGERI 145', 0.6, -0.8], [1170, 4236, 'SMA NEGERI 79', 1, 0]], 1.9, 4.4, 26);
  const yards = SCHOOLS.map(s => { let best = [0]; const xs = s.ring.map(p => p[0]), zs = s.ring.map(p => p[1]); for (let x = Math.min(...xs); x < Math.max(...xs); x += 2) for (let z = Math.min(...zs); z < Math.max(...zs); z += 2) { if (!inPoly(s.ring, x, z)) continue; const d = Math.min(K.road(x, z), K.bld(x, z), segs([...s.ring, s.ring[0]], x, z)); if (d > best[0]) best = [d, x, z]; } return { ...s, r: best[0], x: best[1], z: best[2] }; });
  const inYard = (x, z) => yards.some(y => Math.hypot(x - y.x, z - y.z) < y.r + 1);
  for (const k of ['hedges', 'beds', 'trees', 'parterres']) streets[k] = streets[k].filter(p => !inYard(p[0], p[1]) && !taken.some(t => !Array.isArray(t[0]) && Math.hypot(t[0] - p[0], t[1] - p[1]) < t[2] + (k === 'trees' ? 1.5 : 2.6)));
  return { K, streets, cemetery, promenade, stalls, motos, benches, haltes, names, yards };
}

/* Sports surfaces and pools cut into 6 m strips, so trees planted earlier by other systems do not stand on them */
export const CLEAR_RECTS = [grow(PITCH, 10), TENNIS, PRACTICE, BASKET, CLAY, HALL, POOL_DECK, RASUNA_COURT].flatMap(W => { const out = [], Z = W.map(p => p[1]); for (let z = Math.min(...Z); z < Math.max(...Z); z += 6) { const xs = []; for (const q of [z + 0.1, z + 3, z + 5.9]) W.forEach((a, i) => { const b = W[(i + 1) % W.length]; if ((a[1] > q) !== (b[1] > q)) xs.push(a[0] + (b[0] - a[0]) * (q - a[1]) / (b[1] - a[1])); }); if (xs.length) out.push([Math.min(...xs) - 1, Math.max(...xs) + 1, z, z + 6]); } return out; });
