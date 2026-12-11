import { clearance, inPoly } from './grogol-campus-plan.js';
import { planMallStreets } from './satrio-malls-plan.js';

/* Tanah Abang, Jatibaru and Cideng Barat: shop rows, two open lots, canopy trees and alley life around the station. Pure data and planting plan.
   VERIFIED (Google satellite, 2026): the bare lot on Jl. Jatibaru 14 ringed by trees, cleared ground north of Dinas Teknis, long olive roofs at Tanah Rendah, dense crowns beside the Cideng flyover. Business names come from map data.
   INFERRED: shop facades, colours and alley furniture; street-level imagery could not be read. */
export const JATIBARU_CURATION = {
  w493636115: { n: 'Ruko Jalan Cideng Barat Dalam', h: 14, st: 2, t: 'commercial', own: true, note: 'Deret Jatibaru dan Cideng; nama dari peta, fasad interpretasi.' },
  w493636119: { n: 'Ruko Jalan Jatibaru Timur', h: 10.5, st: 2, t: 'commercial', own: true, note: 'Deret Jatibaru dan Cideng; nama dari peta, fasad interpretasi.' },
  w493636121: { n: 'Ruko Jalan Jatibaru Timur', h: 10.5, st: 2, t: 'commercial', own: true, note: 'Deret Jatibaru dan Cideng; nama dari peta, fasad interpretasi.' },
  w493636127: { n: 'Ruko Jalan Cideng Barat Dalam', h: 10.5, st: 2, t: 'commercial', own: true, note: 'Deret Jatibaru dan Cideng; nama dari peta, fasad interpretasi.' },
  w493636129: { n: 'First Media', h: 7, st: 2, t: 'commercial', own: true, note: 'Deret Jatibaru dan Cideng; nama dari peta, fasad interpretasi.' },
  w493636135: { n: 'Ruko Jalan Jatibaru Timur', h: 7, st: 2, t: 'commercial', own: true, note: 'Deret Jatibaru dan Cideng; nama dari peta, fasad interpretasi.' },
  w493636137: { n: 'Ruko Jalan Jatibaru Timur', h: 14, st: 2, t: 'commercial', own: true, note: 'Deret Jatibaru dan Cideng; nama dari peta, fasad interpretasi.' },
  w493636138: { n: 'Ruko Jalan Jatibaru Raya', h: 10.5, st: 2, t: 'commercial', own: true, note: 'Deret Jatibaru dan Cideng; nama dari peta, fasad interpretasi.' },
  w493636139: { n: 'Ruko Jalan Jatibaru Timur', h: 10.5, st: 2, t: 'commercial', own: true, note: 'Deret Jatibaru dan Cideng; nama dari peta, fasad interpretasi.' },
  w493636147: { n: 'Ruko Jalan Jatibaru Barat', h: 14, st: 2, t: 'commercial', own: true, note: 'Deret Jatibaru dan Cideng; nama dari peta, fasad interpretasi.' },
  w493636148: { n: 'Ruko Jalan Jatibaru Barat', h: 10.5, st: 2, t: 'commercial', own: true, note: 'Deret Jatibaru dan Cideng; nama dari peta, fasad interpretasi.' },
  w493636155: { n: 'Ruko Jalan Jatibaru Timur', h: 7, st: 2, t: 'commercial', own: true, note: 'Deret Jatibaru dan Cideng; nama dari peta, fasad interpretasi.' },
  w493636156: { n: 'Ruko Jalan Jatibaru Barat', h: 7, st: 2, t: 'commercial', own: true, note: 'Deret Jatibaru dan Cideng; nama dari peta, fasad interpretasi.' },
  w493636158: { n: 'Ayam Pecak Sambal Bu Bejo', h: 7, st: 2, t: 'commercial', own: true, note: 'Deret Jatibaru dan Cideng; nama dari peta, fasad interpretasi.' },
  w493636159: { n: 'Ruko Jalan Jatibaru Barat', h: 7, st: 2, t: 'commercial', own: true, note: 'Deret Jatibaru dan Cideng; nama dari peta, fasad interpretasi.' },
  w493636164: { n: 'Coffee Corner Kapal Api', h: 10.5, st: 2, t: 'commercial', own: true, note: 'Deret Jatibaru dan Cideng; nama dari peta, fasad interpretasi.' },
  w493636165: { n: 'Ruko Jalan Jatibaru Raya', h: 10.5, st: 2, t: 'commercial', own: true, note: 'Deret Jatibaru dan Cideng; nama dari peta, fasad interpretasi.' },
  w493636169: { n: 'Ruko Jalan Jatibaru Raya', h: 10.5, st: 2, t: 'commercial', own: true, note: 'Deret Jatibaru dan Cideng; nama dari peta, fasad interpretasi.' },
  w493636171: { n: 'Ruko Jalan Jatibaru Bengkel', h: 7, st: 2, t: 'commercial', own: true, note: 'Deret Jatibaru dan Cideng; nama dari peta, fasad interpretasi.' },
  w493636184: { n: 'Ruko Jalan Jatibaru Barat', h: 10.5, st: 2, t: 'commercial', own: true, note: 'Deret Jatibaru dan Cideng; nama dari peta, fasad interpretasi.' },
  w493636191: { n: 'Ruko Jalan Jatibaru Barat', h: 7, st: 2, t: 'commercial', own: true, note: 'Deret Jatibaru dan Cideng; nama dari peta, fasad interpretasi.' },
  w493653190: { n: 'Ruko Jalan Cideng Barat Dalam', h: 10.5, st: 2, t: 'commercial', own: true, note: 'Deret Jatibaru dan Cideng; nama dari peta, fasad interpretasi.' },
  w493653191: { n: 'Warung Makan Barokah', h: 14, st: 2, t: 'commercial', own: true, note: 'Deret Jatibaru dan Cideng; nama dari peta, fasad interpretasi.' },
  w493653247: { n: 'Ruko Jalan Cideng Barat Dalam', h: 10.5, st: 2, t: 'commercial', own: true, note: 'Deret Jatibaru dan Cideng; nama dari peta, fasad interpretasi.' },
  w493653248: { n: 'Mie Aceh KAFT', h: 10.5, st: 2, t: 'commercial', own: true, note: 'Deret Jatibaru dan Cideng; nama dari peta, fasad interpretasi.' },
  w493653251: { n: 'Ruko Jalan Cideng Barat Dalam', h: 10.5, st: 2, t: 'commercial', own: true, note: 'Deret Jatibaru dan Cideng; nama dari peta, fasad interpretasi.' },
  w493653252: { n: 'Ruko Jalan Cideng Barat Dalam', h: 10.5, st: 2, t: 'commercial', own: true, note: 'Deret Jatibaru dan Cideng; nama dari peta, fasad interpretasi.' },
  w497105277: { n: 'Warteg Jayabahari', h: 10.5, st: 2, t: 'commercial', own: true, note: 'Deret Jatibaru dan Cideng; nama dari peta, fasad interpretasi.' },
  w497105278: { n: 'Alfamart Jatibaru', h: 14, st: 2, t: 'commercial', own: true, note: 'Deret Jatibaru dan Cideng; nama dari peta, fasad interpretasi.' },
  w501954510: { n: 'Adhimix Precast Indonesia', h: 10.5, st: 2, t: 'commercial', own: true, note: 'Deret Jatibaru dan Cideng; nama dari peta, fasad interpretasi.' },
  w501956153: { n: 'Ruko Jalan Fakhrudin', h: 10.5, st: 2, t: 'commercial', own: true, note: 'Deret Jatibaru dan Cideng; nama dari peta, fasad interpretasi.' },
  w497105276: { n: 'Ruko Jalan Jatibaru', h: 7, st: 2, t: 'commercial', own: true, note: 'Deret Jatibaru dan Cideng; nama dari peta, fasad interpretasi.' },
  w497538157: { n: 'Al Mukaromah', h: 7, st: 2, t: 'commercial', own: true, note: 'Deret Jatibaru dan Cideng; nama dari peta, fasad interpretasi.' },
  w493636116: { n: 'Ruko Jalan Cideng Barat Dalam', h: 7, st: 2, t: 'commercial', own: true, note: 'Deret Jatibaru dan Cideng; nama dari peta, fasad interpretasi.' },
  w493636145: { n: 'Ruko Jalan Jatibaru Timur', h: 7, st: 2, t: 'commercial', own: true, note: 'Deret Jatibaru dan Cideng; nama dari peta, fasad interpretasi.' },
  w493636160: { n: 'Ruko Jalan Taman Jatibaru', h: 10.5, st: 2, t: 'commercial', own: true, note: 'Deret Jatibaru dan Cideng; nama dari peta, fasad interpretasi.' },
  w493636166: { n: 'Ruko Jalan Jatibaru Raya', h: 7, st: 2, t: 'commercial', own: true, note: 'Deret Jatibaru dan Cideng; nama dari peta, fasad interpretasi.' },
  w493636168: { n: 'Ruko Jalan Jatibaru Raya', h: 7, st: 2, t: 'commercial', own: true, note: 'Deret Jatibaru dan Cideng; nama dari peta, fasad interpretasi.' },
  w493636189: { n: 'Ruko Jalan Jatibaru Bengkel', h: 10.5, st: 2, t: 'commercial', own: true, note: 'Deret Jatibaru dan Cideng; nama dari peta, fasad interpretasi.' },
  w493653186: { n: 'Ruko Jalan Cideng Barat', h: 7, st: 2, t: 'commercial', own: true, note: 'Deret Jatibaru dan Cideng; nama dari peta, fasad interpretasi.' },
  w497105281: { n: 'Ruko Jalan Jatibaru', h: 7, st: 2, t: 'commercial', own: true, note: 'Deret Jatibaru dan Cideng; nama dari peta, fasad interpretasi.' },
  w497105284: { n: 'Ruko Jalan Jatibaru', h: 7, st: 2, t: 'commercial', own: true, note: 'Deret Jatibaru dan Cideng; nama dari peta, fasad interpretasi.' },
  w497105296: { n: 'Ruko Jalan Jatibaru', h: 7, st: 2, t: 'commercial', own: true, note: 'Deret Jatibaru dan Cideng; nama dari peta, fasad interpretasi.' },
  w497105259: { n: 'Gudang Tanah Rendah', h: 7, st: 2, t: 'warehouse', own: true, note: 'Atap zaitun panjang terlihat di satelit.' },
};
export const ZONE = { x: [-1870, -1420], z: [-345, 205] };
export const YARD = [[-1562, -66], [-1552, -75], [-1533, -52], [-1533, -20], [-1529, -8], [-1556, -4], [-1558, -20]];
export const CLEARED = [[-1852, -333], [-1790, -331], [-1786, -270], [-1848, -270]];
/* Crown groups seen from above: centre and spread */
const GROVES = [[-1516, -202, 18], [-1557, -158, 10], [-1536, -105, 12], [-1501, -143, 9], [-1598, 77, 13], [-1407, 74, 18], [-1528, 150, 14], [-1578, -73, 8], [-1519, -52, 9], [-1457, -35, 10], [-1545, -75, 8], [-1850, -300, 7], [-1700, -20, 8]];
const KINDS = ['ketapang_tier', 'ketapang_tier', 'tabebuya', 'ketapang_tier', 'palem', 'tabebuya_yel', 'glodokan'];
const r2 = v => +v.toFixed(2);
export function planJatibaru(roads, blds, lots) {
  const K = clearance(roads, blds, ZONE), streets = planMallStreets(roads, blds, [...lots, YARD, CLEARED], [ZONE]), grove = [], alley = [];
  const inLot = (x, z) => inPoly(YARD, x, z) || inPoly(CLEARED, x, z), far = (x, z, d) => grove.every(t => Math.hypot(t[0] - x, t[1] - z) > d);
  GROVES.forEach(([cx, cz, R], g) => { for (let i = 0; i < R * 1.6; i++) { const a = i * 2.39996, r = R * Math.sqrt((i + 0.5) / (R * 1.6)), x = r2(cx + Math.cos(a) * r), z = r2(cz + Math.sin(a) * r); if (K.road(x, z) > 2.3 && K.bld(x, z) > 3.4 && !inLot(x, z) && far(x, z, 4.6)) grove.push([x, z, KINDS[(i + g) % KINDS.length], 0.72 + (i * 37 % 10) / 40]); } });
  /* A ring of trees just outside the bare lot */
  YARD.forEach((a, i) => { const b = YARD[(i + 1) % YARD.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.floor(L / 6); for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, s = 2.2, x = r2(a[0] + (b[0] - a[0]) * t - (b[1] - a[1]) / L * -s), z = r2(a[1] + (b[1] - a[1]) * t - (b[0] - a[0]) / L * s); if (!inLot(x, z) && K.road(x, z) > 2 && K.bld(x, z) > 2.8 && far(x, z, 4)) grove.push([x, z, KINDS[k % 4], 0.8]); } });
  for (const r of roads) {
    if (!/^(living_street|residential|pedestrian|footway)$/.test(r.c || '')) continue;
    for (let s = 1; s < r.l.length; s++) { const a = r.l[s - 1], b = r.l[s], L = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L; for (let d = 3; d < L - 2; d += 6.5) for (const side of [-1, 1]) { const o = r.w / 2 + 0.5, x = r2(a[0] + tx * d - tz * side * o), z = r2(a[1] + tz * d + tx * side * o); if (x < ZONE.x[0] || x > ZONE.x[1] || z < ZONE.z[0] || z > ZONE.z[1] || inLot(x, z)) continue; if (K.road(x, z) > 0.25 && K.bld(x, z) > 0.55) alley.push([x, z, r2(Math.atan2(tz, tx)), alley.length]); } }
  }
  return { K, streets, grove, alley };
}
