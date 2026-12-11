import { clearance, inPoly } from './grogol-campus-plan.js';
import { inHalte } from './pecenongan-halte-plan.js';
import { planMallStreets } from './satrio-malls-plan.js';

/* Canal corridor: Jl. Veteran, Jl. Ir. H. Juanda, Pecenongan and Hayam Wuruk, from the Juanda viaduct to Harmoni. Pure data and planting plan.
   VERIFIED: footprints and business names (map data); hedged and tree-lined canal banks, the Jl. Juanda IV building site with its tower crane, the gold dome of Masjid Jami' Syuhada and the flat or tiled roofs (satellite).
   INFERRED: facades, storey counts, colours, paving and furniture. Street-level imagery could not be read. */
export const JUANDA_CORRIDOR_CURATION = {
  w155097985: { n: 'Dana Pensiun Jiwasraya', h: 14, st: 2, t: 'office', own: true, note: 'Koridor Jl. Juanda, Veteran, Pecenongan; nama dari peta, fasad interpretasi dari citra satelit.' },
  w497574308: { n: 'Kantor Jl. Ir. H. Juanda', h: 10.5, st: 2, t: 'office', own: true, note: 'Koridor Jl. Juanda, Veteran, Pecenongan; nama dari peta, fasad interpretasi dari citra satelit.' },
  w497574338: { n: 'PT Pioneer', h: 7, st: 2, t: 'office', own: true, note: 'Koridor Jl. Juanda, Veteran, Pecenongan; nama dari peta, fasad interpretasi dari citra satelit.' },
  w497574311: { n: 'Komisi Pengawas Persaingan Usaha (KPPU)', h: 14, st: 2, t: 'government_office', own: true, note: 'Koridor Jl. Juanda, Veteran, Pecenongan; nama dari peta, fasad interpretasi dari citra satelit.' },
  w497574336: { n: 'Kantor Jl. Ir. H. Juanda', h: 7, st: 2, t: 'office', own: true, note: 'Koridor Jl. Juanda, Veteran, Pecenongan; nama dari peta, fasad interpretasi dari citra satelit.' },
  w497574309: { n: 'Kantor Jl. Ir. H. Juanda IV', h: 10.5, st: 2, t: 'office', own: true, note: 'Koridor Jl. Juanda, Veteran, Pecenongan; nama dari peta, fasad interpretasi dari citra satelit.' },
  w497575124: { n: 'PPATK · Gedung Depan', h: 10.5, st: 2, t: 'government_office', own: true, note: 'Koridor Jl. Juanda, Veteran, Pecenongan; nama dari peta, fasad interpretasi dari citra satelit.' },
  w497574340: { n: 'PPATK · Gedung Utama', h: 17.5, st: 2, t: 'government_office', own: true, note: 'Koridor Jl. Juanda, Veteran, Pecenongan; nama dari peta, fasad interpretasi dari citra satelit.' },
  w508353756: { n: 'Kantor Jl. Ir. H. Juanda', h: 7, st: 2, t: 'office', own: true, note: 'Koridor Jl. Juanda, Veteran, Pecenongan; nama dari peta, fasad interpretasi dari citra satelit.' },
  w497575130: { n: 'Asuransi Jiwasraya · Sayap Barat', h: 7, st: 2, t: 'office', own: true, note: 'Koridor Jl. Juanda, Veteran, Pecenongan; nama dari peta, fasad interpretasi dari citra satelit.' },
  w497575134: { n: 'PT Asuransi Jiwasraya', h: 7, st: 2, t: 'office', own: true, note: 'Koridor Jl. Juanda, Veteran, Pecenongan; nama dari peta, fasad interpretasi dari citra satelit.' },
  w497575132: { n: 'Asuransi Jiwasraya · Sayap Belakang', h: 10.5, st: 2, t: 'office', own: true, note: 'Koridor Jl. Juanda, Veteran, Pecenongan; nama dari peta, fasad interpretasi dari citra satelit.' },
  w497575135: { n: 'Kantor Jl. Ir. H. Juanda III', h: 7, st: 2, t: 'office', own: true, note: 'Koridor Jl. Juanda, Veteran, Pecenongan; nama dari peta, fasad interpretasi dari citra satelit.' },
  w492968959: { n: 'Bayu Buana Travel', h: 7, st: 2, t: 'office', own: true, note: 'Koridor Jl. Juanda, Veteran, Pecenongan; nama dari peta, fasad interpretasi dari citra satelit.' },
  w153742388: { n: 'Butik Emas ANTAM Juanda', h: 10.5, st: 2, t: 'commercial', own: true, note: 'Koridor Jl. Juanda, Veteran, Pecenongan; nama dari peta, fasad interpretasi dari citra satelit.' },
  w498186177: { n: 'Sekolah Santa Maria Jakarta', h: 10.5, st: 2, t: 'school', own: true, note: 'Koridor Jl. Juanda, Veteran, Pecenongan; nama dari peta, fasad interpretasi dari citra satelit.' },
  w496626545: { n: 'SD Santa Maria', h: 8, st: 2, t: 'school', own: true, note: 'Koridor Jl. Juanda, Veteran, Pecenongan; nama dari peta, fasad interpretasi dari citra satelit.' },
  w496626624: { n: 'RM Sari Bundo', h: 8, st: 2, t: 'restaurant', own: true, note: 'Koridor Jl. Juanda, Veteran, Pecenongan; nama dari peta, fasad interpretasi dari citra satelit.' },
  w492968908: { n: 'KFC Juanda', h: 14, st: 2, t: 'commercial', own: true, note: 'Koridor Jl. Juanda, Veteran, Pecenongan; nama dari peta, fasad interpretasi dari citra satelit.' },
  w492968941: { n: 'BTN Syariah Juanda', h: 10.5, st: 2, t: 'bank', own: true, note: 'Koridor Jl. Juanda, Veteran, Pecenongan; nama dari peta, fasad interpretasi dari citra satelit.' },
  w492968950: { n: 'Bank Mandiri KCP Jakarta Juanda', h: 9, st: 2, t: 'bank', own: true, note: 'Koridor Jl. Juanda, Veteran, Pecenongan; nama dari peta, fasad interpretasi dari citra satelit.' },
  w496626539: { n: 'Bank DBS Indonesia Juanda', h: 10.5, st: 2, t: 'bank', own: true, note: 'Koridor Jl. Juanda, Veteran, Pecenongan; nama dari peta, fasad interpretasi dari citra satelit.' },
  w1395678431: { n: 'Toyota Juanda', h: 9, st: 2, t: 'commercial', own: true, note: 'Koridor Jl. Juanda, Veteran, Pecenongan; nama dari peta, fasad interpretasi dari citra satelit.' },
  w1395678439: { n: 'Gedung Perkantoran Pecenongan', h: 10.5, st: 2, t: 'office', own: true, note: 'Koridor Jl. Juanda, Veteran, Pecenongan; nama dari peta, fasad interpretasi dari citra satelit.' },
  w497610983: { n: 'Deret Ruko Pecenongan', h: 10.5, st: 2, t: 'commercial', own: true, note: 'Koridor Jl. Juanda, Veteran, Pecenongan; nama dari peta, fasad interpretasi dari citra satelit.' },
  w497611207: { n: 'Sinar Matahari Photo', h: 7, st: 2, t: 'commercial', own: true, note: 'Koridor Jl. Juanda, Veteran, Pecenongan; nama dari peta, fasad interpretasi dari citra satelit.' },
  w497611028: { n: 'Deret Ruko Pecenongan', h: 7, st: 2, t: 'commercial', own: true, note: 'Koridor Jl. Juanda, Veteran, Pecenongan; nama dari peta, fasad interpretasi dari citra satelit.' },
  w497611081: { n: 'Kawasan Wisata Kuliner Pecenongan', h: 10.5, st: 2, t: 'commercial', own: true, note: 'Koridor Jl. Juanda, Veteran, Pecenongan; nama dari peta, fasad interpretasi dari citra satelit.' },
  w1395678441: { n: 'Deret Ruko Pecenongan', h: 7, st: 2, t: 'commercial', own: true, note: 'Koridor Jl. Juanda, Veteran, Pecenongan; nama dari peta, fasad interpretasi dari citra satelit.' },
  w497611189: { n: 'Deret Ruko Pecenongan', h: 10.5, st: 2, t: 'commercial', own: true, note: 'Koridor Jl. Juanda, Veteran, Pecenongan; nama dari peta, fasad interpretasi dari citra satelit.' },
  w497611015: { n: 'Promec', h: 7, st: 2, t: 'commercial', own: true, note: 'Koridor Jl. Juanda, Veteran, Pecenongan; nama dari peta, fasad interpretasi dari citra satelit.' },
  w497611126: { n: 'Deret Ruko Pecenongan', h: 10.5, st: 2, t: 'commercial', own: true, note: 'Koridor Jl. Juanda, Veteran, Pecenongan; nama dari peta, fasad interpretasi dari citra satelit.' },
  w1395678433: { n: 'Diesel One Group', h: 7, st: 2, t: 'commercial', own: true, note: 'Koridor Jl. Juanda, Veteran, Pecenongan; nama dari peta, fasad interpretasi dari citra satelit.' },
  w1395678435: { n: 'Bank Syariah Indonesia KCP Pecenongan', h: 14, st: 2, t: 'bank', own: true, note: 'Koridor Jl. Juanda, Veteran, Pecenongan; nama dari peta, fasad interpretasi dari citra satelit.' },
  w498186168: { n: 'Bank Danamon Pecenongan', h: 10.5, st: 2, t: 'bank', own: true, note: 'Koridor Jl. Juanda, Veteran, Pecenongan; nama dari peta, fasad interpretasi dari citra satelit.' },
  w497611222: { n: 'Kantor Pecenongan', h: 14, st: 2, t: 'office', own: true, note: 'Koridor Jl. Juanda, Veteran, Pecenongan; nama dari peta, fasad interpretasi dari citra satelit.' },
  w497611007: { n: 'Happy Day Restaurant', h: 8, st: 2, t: 'office', own: true, note: 'Koridor Jl. Juanda, Veteran, Pecenongan; nama dari peta, fasad interpretasi dari citra satelit.' },
  w153748552: { n: 'KPPN Jakarta I · Kementerian Keuangan', h: 17.5, st: 2, t: 'government_office', own: true, note: 'Koridor Jl. Juanda, Veteran, Pecenongan; nama dari peta, fasad interpretasi dari citra satelit.' },
  w497611041: { n: 'Masjid Jami\' Syuhada', h: 10.5, st: 2, t: 'mosque', own: true, note: 'Koridor Jl. Juanda, Veteran, Pecenongan; nama dari peta, fasad interpretasi dari citra satelit.' },
  w497575122: { n: 'Masjid Baiturrahim', h: 8, st: 2, t: 'mosque', own: true, note: 'Koridor Jl. Juanda, Veteran, Pecenongan; nama dari peta, fasad interpretasi dari citra satelit.' },
  w496626590: { n: 'Bank Mandiri KC Jakarta Gambir', h: 14, st: 2, t: 'bank', own: true, note: 'Koridor Jl. Juanda, Veteran, Pecenongan; nama dari peta, fasad interpretasi dari citra satelit.' },
  w497611228: { n: 'Bank UOB KC Juanda', h: 8, st: 2, t: 'bank', own: true, note: 'Koridor Jl. Juanda, Veteran, Pecenongan; nama dari peta, fasad interpretasi dari citra satelit.' },
  w497610997: { n: 'Deret Ruko Jl. Ir. H. Juanda', h: 7, st: 2, t: 'commercial', own: true, note: 'Koridor Jl. Juanda, Veteran, Pecenongan; nama dari peta, fasad interpretasi dari citra satelit.' },
  w497611240: { n: 'Royal Permai Tours', h: 7, st: 2, t: 'commercial', own: true, note: 'Koridor Jl. Juanda, Veteran, Pecenongan; nama dari peta, fasad interpretasi dari citra satelit.' },
  w497611156: { n: 'Resto Ajag Ijig', h: 7, st: 2, t: 'restaurant', own: true, note: 'Koridor Jl. Juanda, Veteran, Pecenongan; nama dari peta, fasad interpretasi dari citra satelit.' },
  w497611074: { n: 'Deret Ruko Jl. Ir. H. Juanda', h: 7, st: 2, t: 'commercial', own: true, note: 'Koridor Jl. Juanda, Veteran, Pecenongan; nama dari peta, fasad interpretasi dari citra satelit.' },
  w497610995: { n: 'Pizza Hut Juanda', h: 10.5, st: 2, t: 'commercial', own: true, note: 'Koridor Jl. Juanda, Veteran, Pecenongan; nama dari peta, fasad interpretasi dari citra satelit.' },
  w502240940: { n: 'OK Bank Indonesia Juanda', h: 14, st: 2, t: 'bank', own: true, note: 'Koridor Jl. Juanda, Veteran, Pecenongan; nama dari peta, fasad interpretasi dari citra satelit.' },
  w502240933: { n: 'Deret Kantor Jl. Ir. H. Juanda', h: 8, st: 2, t: 'commercial', own: true, note: 'Koridor Jl. Juanda, Veteran, Pecenongan; nama dari peta, fasad interpretasi dari citra satelit.' },
  w502240931: { n: 'Kantor Jl. Ir. H. Juanda II', h: 10.5, st: 2, t: 'office', own: true, note: 'Koridor Jl. Juanda, Veteran, Pecenongan; nama dari peta, fasad interpretasi dari citra satelit.' },
  w502240929: { n: 'Gedung Aneka Sakti Bakti (Asaba)', h: 17, st: 2, t: 'office', own: true, note: 'Koridor Jl. Juanda, Veteran, Pecenongan; nama dari peta, fasad interpretasi dari citra satelit.' },
  w502240926: { n: 'Samafitro Juanda', h: 10.5, st: 2, t: 'office', own: true, note: 'Koridor Jl. Juanda, Veteran, Pecenongan; nama dari peta, fasad interpretasi dari citra satelit.' },
  w153748547: { n: 'Soto Ambengan Pak Sadi', h: 8, st: 2, t: 'restaurant', own: true, note: 'Koridor Jl. Juanda, Veteran, Pecenongan; nama dari peta, fasad interpretasi dari citra satelit.' },
  w502240906: { n: 'RM Sari Minang', h: 9, st: 2, t: 'restaurant', own: true, note: 'Koridor Jl. Juanda, Veteran, Pecenongan; nama dari peta, fasad interpretasi dari citra satelit.' },
  w121706046: { n: 'Klinik Bengkel Rohani', h: 7, st: 2, t: 'office', own: true, note: 'Koridor Jl. Juanda, Veteran, Pecenongan; nama dari peta, fasad interpretasi dari citra satelit.' },
  w493608162: { n: 'Kantor Pemerintah Jl. Veteran', h: 10.5, st: 2, t: 'office', own: true, note: 'Koridor Jl. Juanda, Veteran, Pecenongan; nama dari peta, fasad interpretasi dari citra satelit.' },
  w493608157: { n: 'BRI Veteran', h: 21, st: 2, t: 'bank', own: true, note: 'Koridor Jl. Juanda, Veteran, Pecenongan; nama dari peta, fasad interpretasi dari citra satelit.' },
  w493608158: { n: 'Deret Rumah Makan Jl. Veteran · Coto Makassar', h: 9, st: 2, t: 'commercial', own: true, note: 'Koridor Jl. Juanda, Veteran, Pecenongan; nama dari peta, fasad interpretasi dari citra satelit.' },
  w497574305: { n: 'Deret Ruko Jl. Hayam Wuruk', h: 14, st: 2, t: 'commercial', own: true, note: 'Koridor Jl. Juanda, Veteran, Pecenongan; nama dari peta, fasad interpretasi dari citra satelit.' },
  w497574347: { n: 'KJPP Toto Suharto & Rekan', h: 14, st: 2, t: 'commercial', own: true, note: 'Koridor Jl. Juanda, Veteran, Pecenongan; nama dari peta, fasad interpretasi dari citra satelit.' },
  w497574313: { n: 'Kantor Jl. Hayam Wuruk', h: 14, st: 2, t: 'office', own: true, note: 'Koridor Jl. Juanda, Veteran, Pecenongan; nama dari peta, fasad interpretasi dari citra satelit.' },
  w497574314: { n: 'Best Inn Hotel', h: 8, st: 2, t: 'office', own: true, note: 'Koridor Jl. Juanda, Veteran, Pecenongan; nama dari peta, fasad interpretasi dari citra satelit.' },
  w155097984: { n: 'Kantor Jl. Ir. H. Juanda III', h: 14, st: 2, t: 'office', own: true, note: 'Koridor Jl. Juanda, Veteran, Pecenongan; nama dari peta, fasad interpretasi dari citra satelit.' },
};
export const ZONE = { x: [-760, 312], z: [-1985, -1690] };
export const SITE = [[-617, -1938], [-582, -1938], [-585, -1822], [-614, -1820]];
export const CRANE = [-612, -1869];
const r2 = v => +v.toFixed(2);
/* Outward frames along the two long banks of the canal, every `step` metres */
export function canalBanks(ring, step = 4.4) {
  const out = [], A = ring.reduce((s, p, i) => { const n = ring[(i + 1) % ring.length]; return s + p[0] * n[1] - n[0] * p[1]; }, 0);
  ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 24) return; const tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L, s = A > 0 ? 1 : -1; for (let t = step / 2; t < L; t += step) out.push({ x: r2(a[0] + tx * t), z: r2(a[1] + tz * t), tx, tz, nx: tz * s, nz: -tx * s, i: out.length }); });
  return out;
}
export function planCorridor(roads, blds, lots, canal) {
  const K = clearance(roads, blds, ZONE), streets = planMallStreets(roads, blds, [...lots, canal, SITE], [ZONE]), rails = [], hedges = [], beds = [], trees = [], lamps = [];
  for (const q of canalBanks(canal)) {
    const at = d => [r2(q.x + q.nx * d), r2(q.z + q.nz * d)], yaw = Math.atan2(q.tz, q.tx), ok = (d, r) => { const p = at(d); return K.road(...p) >= r && K.bld(...p) > 1.5 && [-2.1, 2.1].every(t => K.road(p[0] + q.tx * t, p[1] + q.tz * t) >= r * 0.7); };
    if (inHalte(q.x, q.z, 1.2) || inHalte(...at(1.9), 2.6)) continue;
    if (ok(0.9, 0.5)) rails.push([...at(0.9), yaw]);
    if (!ok(1.9, 1.1)) continue;
    (q.i % 4 === 3 ? beds : hedges).push([...at(1.9), yaw, q.i]);
    if (q.i % 2 === 0 && q.x > -535 && ok(2, 1.7)) trees.push([...at(1.9), ['ketapang_tier', 'tabebuya', 'ketapang_tier', 'tabebuya_yel'][(q.i >> 1) % 4], 0.66 + (q.i * 37 % 10) / 50]);
    if (q.i % 9 === 4 && ok(2.4, 0.9)) lamps.push([...at(2.5), yaw]);
  }
  for (const k of Object.keys(streets)) streets[k] = streets[k].filter(([x, z]) => !inPoly(canal, x, z) && !inHalte(x, z, 3) && !hedges.some(h => Math.hypot(h[0] - x, h[1] - z) < 3.4));
  return { K, streets, rails, hedges, beds, trees, lamps };
}
