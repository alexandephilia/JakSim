import { inPoly } from './grogol-campus-plan.js';

/* Simpang Harmoni west blocks. Pure data and planting plan.
   VERIFIED (Google satellite 20z, Dec 2026 tiles, with Google pins as tenant labels): the four big OSM footprints below are
   rows of small flat-roofed shops and offices, not single sheds; mature canopy over the Jl. Sekolah / Petojo Binatu channel,
   a treed lawn between Menara BTN and the Postspaarbank, a planted lawn south of the green-trimmed office with rooftop tanks,
   and a planted traffic island at the Pasar Baru / Monas slip.
   INFERRED: storey heights (from shadows), species, shrub layout. */
export const HARMONI_CURATION = {
  w493644179: { n: 'Deret Ruko & Kantor Harmoni · Jl. Suryopranoto', h: 10.5, st: 0, t: 'commercial', own: true, note: 'Deret ruko/kantor atap datar (Harmoni Plaza, Delta Spa, KJPP, OYO Cosmo Harmoni di ujung selatan), satelit 2026.' },
  w493644149: { n: 'BTN Riverside · Blok Kantor Petojo Binatu', h: 10.5, st: 0, t: 'commercial', note: 'Blok kantor & gudang kecil atap datar (BTN Riverside, Daxtro), satelit 2026.' },
  w493581729: { n: 'Deret Ruko Jl. KH Hasyim Ashari Dalam', h: 9, st: 0, t: 'commercial', note: 'Deret ruko atap datar (Nasi Bakar Ampera, Netstar, Tiga Saudara Arwana), satelit 2026.' },
  w493581728: { n: 'Podium Menara BTN · Masjid Al Ihsan', h: 14, st: 0, t: 'office', note: 'Podium datar di sisi barat Menara BTN, satelit 2026.' },
};

/* [polygon, spacing m, species cycle] in world x/z (satellite pixels to toXZ, ~3 m registration error) */
export const GROVES = {
  btnGarden: [[[-828, -1833.6], [-803.5, -1833.6], [-803.5, -1804.7], [-811.6, -1804.7], [-811.6, -1787.6], [-828, -1787.6]], 6, ['ketapang_tier', 'tabebuya', 'glodokan']],
  gajahMadaStrip: [[[-790.4, -1836.6], [-779.7, -1836.6], [-779.7, -1799.5], [-790.4, -1799.5]], 7, ['glodokan', 'ketapang_tier']],
  harmoniIsland: [[[-782.7, -1782.4], [-770.1, -1782.4], [-770.1, -1766.8], [-782.7, -1766.8]], 5.5, ['palem', 'ketapang_tier']],
  tealSouthLawn: [[[-829.4, -1749.8], [-800.5, -1749.8], [-800.5, -1732.7], [-829.4, -1732.7]], 6.5, ['ketapang_tier', 'tabebuya']],
  merlinLawn: [[[-845.5, -1843.5], [-805.4, -1843.5], [-805.4, -1822], [-845.5, -1822]], 6.5, ['glodokan', 'ketapang_tier', 'tabebuya']],
  hasyimNorth: [[[-999.9, -1886.3], [-951, -1886.3], [-951, -1868.5], [-999.9, -1868.5]], 7, ['trembesi', 'ketapang_tier']],
};
/* Units of the Suryopranoto row, south tip to north end. Names are the Google pins over the footprint; widths, heights and
   sign colours are INFERRED from the satellite roofs. */
export const SURYO_ROW = { id: 'w493644179', face: [0.70, 0.714], units: [
  { n: 'BCA', c: 'white', sign: 'blue', t: 'white', roof: 'flat', h: 10.5, open: 1, k: 1.1 },
  { n: 'OYO COSMO HARMONI', c: 'cream', sign: 'red', t: 'white', roof: 'flat', h: 14, k: 1.3 },
  { n: 'KJPP BILLY ANTHONY', c: 'white', t: 'gold', roof: 'flat', h: 10.5 },
  { c: 'grey', roof: 'flat', h: 7, awn: 'blue' },
  { n: 'ARIA CITRA MULIA', c: 'cream', t: 'gold', roof: 'flat', h: 10.5 },
  { n: 'REDDOORZ', c: 'white', sign: 'red', t: 'white', roof: 'flat', h: 10.5 },
  { n: 'STAI TEKNIKA', c: 'grey', t: 'white', roof: 'flat', h: 14 },
  { n: 'DELTA SPA', c: 'white', sign: 'black', t: 'gold', roof: 'flat', h: 10.5, open: 1 },
  { n: 'GOLDEN CITY GRAHA', c: 'cream', t: 'gold', roof: 'flat', h: 14 },
  { n: 'BROMAXX', c: 'white', sign: 'orange', t: 'white', roof: 'flat', h: 10.5, open: 1 },
  { c: 'yellow', roof: 'flat', h: 7, awn: 'red' },
  { n: 'HARMONI PLAZA', c: 'white', sign: 'blue', t: 'white', roof: 'flat', h: 14, open: 1, k: 1.6 },
] };
/* Kali Krukut under the Jl. Sekolah / Petojo Binatu canopy: shade trees ride both banks, never the water. */
export const KRUKUT = { id: 'w31295276', bankOff: 2.2, step: 7, species: ['trembesi', 'ketapang_tier', 'glodokan'] };
export const ZONE = { x: [-1010, -760], z: [-1900, -1600] };
export const TREE_CLEAR = { road: 2.4, bld: 2.2 }, SHRUB_CLEAR = { road: 1.3, bld: 1.0 };

/* K: clearance lookup { road(x, z), bld(x, z) }. Hex grid inside each grove, kept off carriageways and walls. */
export function planHarmoniGreens(K) {
  const trees = [], shrubs = [];
  for (const [name, [poly, step, sp]] of Object.entries(GROVES)) {
    const xs = poly.map(p => p[0]), zs = poly.map(p => p[1]);
    let row = 0, k = 0;
    for (let z = Math.min(...zs) + step / 2; z < Math.max(...zs); z += step * 0.87, row++) {
      for (let x = Math.min(...xs) + (row & 1 ? step / 2 : step / 4); x < Math.max(...xs); x += step) {
        if (!inPoly(poly, x, z)) continue;
        const jx = x + Math.sin(x * 12.99 + z * 78.23) * step * 0.18, jz = z + Math.sin(x * 39.35 + z * 11.13) * step * 0.18;
        if (K.road(jx, jz) > TREE_CLEAR.road && K.bld(jx, jz) > TREE_CLEAR.bld) trees.push([+jx.toFixed(2), +jz.toFixed(2), sp[k++ % sp.length], name]);
        const sx = x + step * 0.42, sz = z + step * 0.2;
        if (inPoly(poly, sx, sz) && K.road(sx, sz) > SHRUB_CLEAR.road && K.bld(sx, sz) > SHRUB_CLEAR.bld) shrubs.push([+sx.toFixed(2), +sz.toFixed(2), name]);
      }
    }
  }
  return { trees, shrubs };
}

export function planCanalBanks(line, w, K, zone = ZONE) {
  const trees = []; let k = 0, acc = 0;
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1e-3) continue;
    const tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L;
    for (let s = (KRUKUT.step - acc) % KRUKUT.step; s < L; s += KRUKUT.step) {
      const cx = a[0] + tx * s, cz = a[1] + tz * s;
      if (cx < zone.x[0] || cx > zone.x[1] || cz < zone.z[0] || cz > zone.z[1]) continue;
      for (const sd of [-1, 1]) {
        const x = cx + tz * sd * (w / 2 + KRUKUT.bankOff), z = cz - tx * sd * (w / 2 + KRUKUT.bankOff);
        if (K.road(x, z) > TREE_CLEAR.road && K.bld(x, z) > TREE_CLEAR.bld) trees.push([+x.toFixed(2), +z.toFixed(2), KRUKUT.species[k++ % KRUKUT.species.length], 'krukutBank']);
      }
    }
    acc = (acc + L) % KRUKUT.step;
  }
  return trees;
}

/* Kali Krukut bank guard: DKI tubular rail on a concrete coping (INFERRED style, same as the Ciliwung banks this repo draws),
   on open bank only; a road or wall at the edge (bridge heads, buildings built to the water) breaks the run. Lamps ride
   the walk side every ~24 m. */
export const BANK = { off: 0.35, step: 2.5, lampOff: 1.5, lampEvery: 24, minRun: 3 };
export function planCanalRail(line, w, K, zone = ZONE) {
  const runs = [], lamps = [];
  for (const sd of [-1, 1]) {
    let cur = [], acc = 0, lastLamp = -1e9;
    const flush = () => { if (cur.length >= BANK.minRun) runs.push(cur); cur = []; };
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1], b = line[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1e-3) continue;
      const tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L, nx = tz * sd, nz = -tx * sd;
      for (let s = 0; s < L; s += BANK.step) {
        const cx = a[0] + tx * s, cz = a[1] + tz * s; acc += BANK.step;
        if (cx < zone.x[0] || cx > zone.x[1] || cz < zone.z[0] || cz > zone.z[1]) { flush(); continue; }
        const x = cx + nx * (w / 2 + BANK.off), z = cz + nz * (w / 2 + BANK.off);
        if (K.road(x, z) < 0.4 || K.bld(x, z) < 0.5) { flush(); continue; }
        cur.push([+x.toFixed(2), +z.toFixed(2)]);
        const lx = cx + nx * (w / 2 + BANK.lampOff), lz = cz + nz * (w / 2 + BANK.lampOff);
        if (acc - lastLamp >= BANK.lampEvery && K.road(lx, lz) > 0.6 && K.bld(lx, lz) > 1.0) { lamps.push([+lx.toFixed(2), +lz.toFixed(2), Math.atan2(-nz, -nx)]); lastLamp = acc; }
      }
    }
    flush();
  }
  return { runs, lamps };
}

/* Suryopranoto frontage of the Harmoni row. VERIFIED (Google satellite 20z): no lawn here. Cars park in a row along the service
   lane, a band of mature shade trees with a closed canopy separates them from Jl. Suryopranoto, and the shopfront side is a
   hard apron. INFERRED: stall angle and depth, species, sidewalk width, motorbike rows. */
export const FRONTAGE = { service: 'w1194186733', mains: ['w497546913', 'w630134595', 'w723020736', 'w1239781892'], serviceW: 3.2,
  stallD: 5.2, stallW: 2.6, kerb: 0.2, walk: 2.6, treeStep: 8, step: 1, apronMax: 9 };

const sd = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
const onRoad = (roads, x, z, pad = 0) => roads.some(r => r.l.some((p, j) => j > 0 && sd(x, z, r.l[j - 1], p) < r.w / 2 + pad));

/* service: [[x,z]...]; mains: [{w,l}]; others: every other road [{w,l}]; ring: the row footprint. Cross-sections every metre. */
export function planFrontage(service, mains, others, ring) {
  const F = FRONTAGE, hs = F.serviceW / 2, out = { verge: [], walk: [], stalls: [], trees: [], shrubs: [], apron: [], motos: [] };
  const [a, b] = [service[0], service[service.length - 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L;
  const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  let nx = tz, nz = -tx;
  if (!mains.some(r => r.l.some(p => (p[0] - mid[0]) * nx + (p[1] - mid[1]) * nz > 0 && sd(...p, a, b) < 40))) { nx = -nx; nz = -nz; }
  const P = (s, d) => [a[0] + tx * s + nx * d, a[1] + tz * s + nz * d];
  let lastTree = -1e9, k = 0;
  for (let s = 3; s <= L - 3; s += F.step) {
    let dMain = null;
    for (let d = hs + 0.5; d < 40; d += 0.25) if (onRoad(mains, ...P(s, d))) { dMain = d - 0.25; break; }
    if (dMain == null || dMain - hs < F.walk + 3) continue;
    const v0 = hs + F.kerb, v1 = dMain;
    out.verge.push([s, v0, v1]);
    out.walk.push([s, v1 - F.walk, v1]);
    const parkOk = v1 - v0 >= F.stallD + F.walk + 2;
    const plantA = parkOk ? v0 + F.stallD + F.kerb : v0, plantB = v1 - F.walk;
    if (parkOk && Math.round(s) % Math.round(F.stallW) === 0 && !onRoad(others, ...P(s, v0 + F.stallD / 2), 0.2)) out.stalls.push([...P(s, v0 + F.stallD / 2), Math.atan2(nz, nx), s]);
    if (plantB - plantA >= 1.6 && s - lastTree >= F.treeStep) {
      const t = P(s, (plantA + plantB) / 2);
      if (!onRoad([...mains, ...others], ...t, 2.2)) { out.trees.push([+t[0].toFixed(2), +t[1].toFixed(2), ['trembesi', 'angsana', 'ketapang_tier'][k++ % 3]]); lastTree = s; }
    }
    if (plantB - plantA >= 1.2 && Math.round(s) % 3 === 1) { const p = P(s, (plantA + plantB) / 2 + ((Math.round(s) % 2) - 0.5) * 0.6); if (!onRoad([...mains, ...others], ...p, 1.2)) out.shrubs.push(p); }
    /* apron: service lane edge back to the shopfront, measured against the row footprint */
    let dRow = null;
    for (let d = hs + 0.25; d < F.apronMax + hs; d += 0.25) if (inPolyLocal(ring, ...P(s, -d))) { dRow = d - 0.1; break; }
    if (dRow != null && dRow - hs > 1.2) {
      out.apron.push([s, -(hs + F.kerb), -dRow]);
      if (Math.round(s) % 5 === 0 && dRow - hs > 2.6) out.motos.push([...P(s, -(dRow - 1.1)), Math.atan2(nz, nx)]);
    }
  }
  out.frame = { a, tx, tz, nx, nz, L };
  return out;
}
const inPolyLocal = (poly, x, z) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, zi] = poly[i], [xj, zj] = poly[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
