import { clearance, inPoly } from './grogol-campus-plan.js';
import { runRegionalSlices } from './regional-slices.js';
import { regionalInputs } from './regional-inputs.js';

/* Malls around Jl. Prof. Dr. Satrio, Mega Kuningan and Rasuna Epicentrum.
   VERIFIED (Google Street View April and May 2025, Google satellite 2026): Lotte glass wall, cream stone, red sign under the CIPUTRA WORLD 1 letters, planted parking decks on the west side;
   Kuningan City terracotta tiles with dark slots, green ribbon window, strutted glass base; Bellagio blue glass portal on stone columns; Epiwalk brown ribbed planted terraces;
   Plaza Festival blue-grey hip roofs; clipped hedges along Satrio.
   INFERRED: storey heights, roof plant, terrace depths, which shopfront holds which tenant, every hedge, bed and tree position. */
export const IDS = { lotte: 'w512873522', kuncit: 'w228763259', bellagio: 'w788345755', epiwalk: 'w485242115' };
export const PARTS = { bellagio: 'w512182528', denpasar: 'w660496975', epiNorth: 'w885047708', epiSouth: 'w885047707', oval: 'w885047709' };
export const SATRIO_MALLS_CURATION = {
  w788345755: { n: 'Bellagio Boutique Mall', h: 19, st: 2, t: 'mall', own: true, note: 'Mal butik di kaki Apartemen Bellagio, Mega Kuningan: portal kaca biru di atas kolom batu.' },
  w485242115: { n: 'Epiwalk (Epicentrum Walk)', h: 30.4, st: 2, t: 'mall', own: true, note: 'Mal gaya hidup Rasuna Epicentrum: dua massa melengkung berteras cokelat bertanaman di tepi Kali Cideng.' },
};
export const ZONES = [{ x: [-620, 420], z: [4320, 4690] }, { x: [-460, -230], z: [4740, 4995] }, { x: [735, 962], z: [3540, 3910] }, { x: [525, 730], z: [4050, 4240] }];
/* Plaza Festival hips: centre, half sizes along and across the hall, eave lift, rise */
export const FESTIVAL_ROOFS = [[604, 4172, 34, 30, 0, 12], [583, 4118, 18, 17, 0, 8], [626, 4116, 20, 15, 0, 8], [651, 4163, 11, 11, 0, 5.5], [688, 4158, 11, 11, 0, 5.5]];
const hash = (a, b) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };

export function* planSatrioRegion(ctx) {
  const { roads, blds, lots } = yield* regionalInputs(ctx, ZONES);
  return yield* mallStreetSteps(roads, blds, lots, ZONES);
}

/* roads: {w, c, l}; blds: outer rings; lots: rings to leave alone */
export function planMallStreets(roads, blds, lots = [], zones = ZONES, out) {
  return runRegionalSlices({}, mallStreetSteps(roads, blds, lots, zones, out));
}

export function* mallStreetSteps(roads, blds, lots, zones, out = { hedges: [], beds: [], trees: [], parterres: [] }) {
  for (const Z of zones) {
    yield;
    const K = clearance(roads, blds, Z), cells = new Map(), near = roads.filter(r => r.l.some(p => p[0] > Z.x[0] - 200 && p[0] < Z.x[1] + 200 && p[1] > Z.z[0] - 200 && p[1] < Z.z[1] + 200));
    const own = lots.filter(W => W.some(p => p[0] > Z.x[0] && p[0] < Z.x[1] && p[1] > Z.z[0] && p[1] < Z.z[1])), boxes = own.map(W => [Math.min(...W.map(p => p[0])), Math.max(...W.map(p => p[0])), Math.min(...W.map(p => p[1])), Math.max(...W.map(p => p[1])), W]);
    const free = (x, z) => x > Z.x[0] && x < Z.x[1] && z > Z.z[0] && z < Z.z[1] && !boxes.some(q => x >= q[0] && x <= q[1] && z >= q[2] && z <= q[3] && inPoly(q[4], x, z));
    const key = (x, z) => [Math.floor(x / 10), Math.floor(z / 10)];
    const spaced = (x, z, d) => { const [i, j] = key(x, z); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const t of cells.get(`${i + a},${j + b}`) || []) if (Math.hypot(t[0] - x, t[1] - z) < d) return false; return true; };
    const mark = (x, z) => { const k = key(x, z).join(); (cells.get(k) || cells.set(k, []).get(k)).push([x, z]); };
    for (const r of near) {
      if (!/primary|secondary|tertiary|residential|unclassified/.test(r.c || '')) continue;
      yield;
      const main = /primary|secondary/.test(r.c), off = r.w / 2 + (main ? 1.7 : 1.4);
      for (const s of [-1, 1]) { let left = 3, n = 0; for (let i = 1; i < r.l.length; i++) {
        const [a, b] = [r.l[i - 1], r.l[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!L) continue;
        const tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L; let t = left;
        for (; t < L; t += 5.2, n++) {
          const x = a[0] + tx * t - tz * off * s, z = a[1] + tz * t + tx * off * s;
          if (![-2.2, 0, 2.2].every(q => free(x + tx * q, z + tz * q) && K.road(x + tx * q, z + tz * q) > 1.1 && K.bld(x + tx * q, z + tz * q) > 1.4) || !spaced(x, z, 4.9)) continue;
          const row = [+x.toFixed(2), +z.toFixed(2), Math.atan2(tz, tx), n]; mark(x, z);
          if (n % 5 === 2) out.beds.push(row); else out.hedges.push(row);
          const px = x - tz * s * 3.2, pz = z + tx * s * 3.2;
          if (n % 2 === 0 && free(px, pz) && K.road(px, pz) > 2.4 && K.bld(px, pz) > 3.2) out.trees.push([+px.toFixed(2), +pz.toFixed(2), n % 6 === 0 ? 'palem' : n % 4 === 0 ? 'tabebuya' : 'ketapang_tier', +(0.72 + hash(x, z) * 0.3).toFixed(2)]);
        }
        left = t - L;
      } }
    }
    for (let x = Z.x[0]; x < Z.x[1]; x += 10) for (let z = Z.z[0]; z < Z.z[1]; z += 10) {
      if (z === Z.z[0]) yield;
      const h = hash(x, z), px = x + (h - 0.5) * 5, pz = z + (hash(z, x) - 0.5) * 5, rd = K.road(px, pz), bd = K.bld(px, pz);
      if (!free(px, pz) || !spaced(px, pz, 6.5)) continue;
      if (rd > 5 && bd > 4.5 && h < 0.16) { out.parterres.push([+px.toFixed(2), +pz.toFixed(2), h * 20, out.parterres.length]); mark(px, pz); }
      else if (rd > 2.6 && bd > 3.6 && h < 0.45) { out.trees.push([+px.toFixed(2), +pz.toFixed(2), h < 0.24 ? 'ketapang_tier' : h < 0.32 ? 'palem' : h < 0.38 ? 'tabebuya_yel' : bd > 8 ? 'angsana' : 'mahoni', +(0.7 + h * 0.4).toFixed(2)]); mark(px, pz); }
    }
  }
  return out;
}
