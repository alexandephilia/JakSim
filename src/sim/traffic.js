import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CEL_VEHICLE_GLSL } from '../shaders/cel-shaders.js';

export async function initTraffic(ctx) {
  const {
    Buckets, CFG, DX, PL, Qd, R, ROADS, SX0, SX1, SZ0, SZ1, U, chunkKey, colorize, fillAttr, groundMat, hj, loaderSet, ortho, patch, pick, renderer, rep, ribbon, rr, scene, tick0, toXZ
  } = ctx;
loaderSet('Menyusun graf lalu lintas…', 0.72); await tick0();
const DRIVE = new Set(['motorway', 'motorway_link', 'trunk', 'trunk_link', 'primary', 'primary_link', 'secondary', 'secondary_link', 'tertiary', 'tertiary_link', 'residential', 'unclassified', 'busway']);
const CLSW = { motorway: 18, motorway_link: 6.5, trunk: 16, trunk_link: 5.5, primary: 15, primary_link: 5, secondary: 9.0, secondary_link: 3.5, tertiary: 2.2, tertiary_link: 1.0, residential: 0.22, unclassified: 0.22, busway: 1.4 };
/* ================================================================
   CITY SCHEDULE ENGINE (Rutinitas Kota Jakarta: Jam Sibuk Macet, Siang Warung, Malam PKL, Jumat Istiqlal, Minggu Pagi CFD)
   ================================================================ */
const CITY_SCHED = {
  dayMode: 0, /* 0 = Hari Kerja, 1 = Jumat Siang (Istiqlal), 2 = Minggu Pagi CFD (Thamrin-Sudirman) */
  rushAM: 0, rushPM: 0, rush: 0, midday: 0, nightPKL: 0, lateNight: 0, jumat: 0, cfd: 0, jamK: 0.35, ojolK: 0.7, scrubBurst: 0, lastH: -1,
  update(h) {
    const ss = THREE.MathUtils.smoothstep;
    if (this.lastH >= 0 && Math.abs(h - this.lastH) > 0.25) this.scrubBurst = 2.5;
    this.lastH = h;
    const am = ss(h, 5.8, 6.7) * (1 - ss(h, 8.9, 9.9));
    const pm = ss(h, 15.7, 16.8) * (1 - ss(h, 19.4, 20.6));
    this.cfd = this.dayMode === 2 ? ss(h, 5.4, 6.1) * (1 - ss(h, 10.0, 11.0)) : 0;
    this.jumat = this.dayMode === 1 ? ss(h, 10.6, 11.3) * (1 - ss(h, 13.3, 14.3)) : 0;
    this.rushAM = am * (1 - this.cfd);
    this.rushPM = pm;
    this.rush = Math.max(this.rushAM, this.rushPM);
    this.midday = ss(h, 11.0, 12.0) * (1 - ss(h, 13.8, 14.9));
    this.nightPKL = Math.max(ss(h, 17.2, 18.4), 1 - ss(h, 0.4, 2.2));
    this.lateNight = ss(h, 0.2, 1.2) * (1 - ss(h, 4.2, 5.4));
    /* Jakarta terkenal macet: dini hari lengang (0.04), siang moderat (0.34), jam sibuk pagi & sore MACET TOTAL (1.0)! */
    const dayBase = ss(h, 5.3, 6.8) * (1 - ss(h, 21.8, 23.8)) * (1 - this.cfd * 0.65);
    this.jamK = THREE.MathUtils.clamp(dayBase * 0.34 + this.rush * 0.74, 0.04, 1.0);
    this.ojolK = THREE.MathUtils.clamp(0.18 + dayBase * 0.48 + this.rush * 0.45 + this.nightPKL * 0.22 - this.lateNight * 0.25, 0.12, 1.0);
  }
};
CITY_SCHED.update(CFG.hour);
const _TH_A = toXZ(106.8229, -6.1785), _TH_B = toXZ(106.8227, -6.2055);
const _isThamrinSudirman = (x, z, name) => {
  if (/thamrin|sudirman/i.test(name || '')) return true;
  const xMin = Math.min(_TH_A[0], _TH_B[0]) - 85, xMax = Math.max(_TH_A[0], _TH_B[0]) + 85;
  const zMin = Math.min(_TH_A[1], _TH_B[1]) - 60, zMax = Math.max(_TH_A[1], _TH_B[1]) + 80;
  return x >= xMin && x <= xMax && z >= zMin && z <= zMax;
};
const ARTERY_SET = new Set(['motorway', 'trunk', 'primary', 'secondary']);
/* Magnet kepadatan kendaraan nyata Jakarta Pusat + identitas regional (Bundaran HI CBD, Monas/Gambir, Tanah Abang grosir, Dukuh Atas, Harmoni, Tomang/Tol)! */
const TRAFFIC_HOTSPOTS = [
  { p: toXZ(106.82300, -6.19498), r: 460, m: 7.5, zone: 'hi' },    // Bundaran HI & Jl. M.H. Thamrin (CBD, taksi/mobil padat kecuali CFD!)
  { p: toXZ(106.82714, -6.17539), r: 560, m: 5.8, zone: 'monas' }, // Lingkar Monas / Medan Merdeka / Stasiun Gambir / Patung Kuda
  { p: toXZ(106.81350, -6.18620), r: 500, m: 7.2, zone: 'ta' },    // Pasar & Stasiun Tanah Abang (bajaj, mikrolet, mobil box, ojol ngetem!)
  { p: toXZ(106.82290, -6.20070), r: 380, m: 5.6, zone: 'hi' },    // Sudirman / Dukuh Atas
  { p: toXZ(106.82020, -6.16820), r: 360, m: 4.8, zone: 'monas' }, // Simpang Harmoni / Gajah Mada / Hayam Wuruk
  { p: toXZ(106.79480, -6.17820), r: 440, m: 5.4, zone: 'tol' },   // Simpang Susun Tomang / Tol Merak / S. Parman
];
const NODES = new Map(), EDGES = [], CFD_EDGES = [];
const nkey = p => Math.round(p[0] * 2) + ',' + Math.round(p[1] * 2);
for (const rd of ROADS) {
  const r = rd.r; if (!DRIVE.has(r.c)) continue;
  const dirs = r.o ? [rd.pl] : [rd.pl, rd.pl.reversed()];
  const lanesPerDir = r.o ? r.ln : Math.max(1, Math.floor(r.ln / 2));
  dirs.forEach((pl, di) => {
    const lw = r.w / (r.o ? r.ln : Math.max(2, r.ln)), lanes = [];
    for (let k = 0; k < lanesPerDir; k++) lanes.push(r.o ? pl.offset(r.w / 2 - (k + 0.5) * lw) : pl.offset((k + 0.5) * lw));
    const midP = pl.at(pl.L * 0.5);
    const isArtery = ARTERY_SET.has(r.c);
    const isToll = /^motorway/.test(r.c || '');
    const cfdClosed = r.c !== 'busway' && !rd.yfn && _isThamrinSudirman(midP[0], midP[1], r.n);
    let hotM = isToll ? 6.5 : 1.0, zone = isToll ? 'tol' : 'city';
    for (const hs of TRAFFIC_HOTSPOTS) {
      if (Math.hypot(midP[0] - hs.p[0], midP[1] - hs.p[1]) < hs.r) {
        if (hs.m >= hotM) { hotM = hs.m; if (!isToll) zone = hs.zone; }
      }
    }
    const e = { i: EDGES.length, r, rd, pl, lanes, lw, rev: di === 1, a: nkey(pl.p[0]), b: nkey(pl.p[pl.p.length - 1]), veh: lanes.map(() => []), bus: r.c === 'busway', isArtery, isToll, cfdClosed, hotM, zone, w: CLSW[r.c] * pl.L * hotM, light: null, out: [] };
    if (cfdClosed && pl.L > 18) CFD_EDGES.push(e);
    e.yat = s => rd.yfn ? rd.yfn(e.rev ? pl.L - s : s) + 0.02 : rd.y0 + 0.02;
    EDGES.push(e); if (!NODES.has(e.a)) NODES.set(e.a, { out: [], inn: [] }); if (!NODES.has(e.b)) NODES.set(e.b, { out: [], inn: [] });
    NODES.get(e.a).out.push(e); NODES.get(e.b).inn.push(e);
  });
}
// simpang: >= 3 ruas, salah satunya arteri/kolektor -> lampu 2 fase berdasarkan sumbu
const SIGNALS = [], SIGP = []; { const d = DX.sig?.d || []; for (let i = 0; i < d.length; i += 2) SIGP.push([d[i] * Qd, d[i + 1] * Qd]); }
for (const [k, n] of NODES) {
  for (const e of n.inn) e.out = n.out.filter(o => !(o.r === e.r && o.rev !== e.rev));
  const deg = new Set([...n.inn, ...n.out].map(e => e.r)).size, [nx, nz] = k.split(',').map(v => v / 2);
  const realSig = SIGP.some(([x, z]) => Math.hypot(x - nx, z - nz) < 28); // hanya simpang yang punya highway=traffic_signals di OSM
  if (realSig && deg >= 2 && n.inn.length >= 1) {
    const ang = e => { const [, , tx, tz] = e.pl.at(e.pl.L - 1); return Math.atan2(tz, tx); };
    const a0 = ang(n.inn[0]); const sig = { phase: hj(...k.split(',').map(Number)) * 40, cycle: 44, n };
    n.inn.forEach(e => { const d = Math.abs(Math.sin(ang(e) - a0)); e.light = { sig, grp: d > 0.7 ? 1 : 0 }; });
    const [x, z] = k.split(',').map(v => v / 2); SIGNALS.push({ sig, x, z }); }
}
/* [FIX KENDARAAN HILANG v2] Zero-Pop Graph Stitching:
   1) Sambung gap simpang/halte (9 m jalan biasa, 28 m jalur busway TransJakarta!)
   2) Tandai portal tepi slab (atSlab / isEntry) vs jalan buntu interior
   3) Reverse reachability (canLoop) agar kendaraan TIDAK belok ke jalan buntu tengah kota
   4) Fallback U-turn halus (e.uTurn) di ujung buntu interior agar NOL kendaraan mengecil hilang di tengah jalan! */
{ const startGrid = new Map(), sgK = (x, z) => Math.floor(x / 16) + ',' + Math.floor(z / 16);
  const nearSlab = p => (p[0] < SX0 + 26 || p[0] > SX1 - 26 || p[1] < SZ0 + 26 || p[1] > SZ1 - 26);
  for (const e of EDGES) {
    const p0 = e.pl.p[0], p1 = e.pl.p[e.pl.p.length - 1];
    e.isEntry = nearSlab(p0);
    e.atSlab = nearSlab(p1);
    const k = sgK(p0[0], p0[1]); if (!startGrid.has(k)) startGrid.set(k, []); startGrid.get(k).push(e);
  }
  for (const e of EDGES) {
    if (e.out.length > 0) continue;
    const pEnd = e.pl.p[e.pl.p.length - 1], [, , txA, tzA] = e.pl.at(e.pl.L);
    const maxR = e.bus ? 28 : 9.5, radC = e.bus ? 2 : 1, minDot = e.bus ? 0.22 : 0.15;
    const gx = Math.floor(pEnd[0] / 16), gz = Math.floor(pEnd[1] / 16);
    let bestC = null, bestD = maxR;
    for (let dx = -radC; dx <= radC; dx++) for (let dz = -radC; dz <= radC; dz++) {
      for (const cand of startGrid.get((gx + dx) + ',' + (gz + dz)) || []) {
        if (cand.r === e.r) continue;
        /* Busway boleh langsung nyambung ke jalur busway LAIN ATAU keluar mulus ke jalan arteri umum (TransJakarta Non-BRT / keluar separator)! */
        if (e.bus ? (!cand.bus && !cand.isArtery) : cand.bus) continue;
        const pS = cand.pl.p[0], d = Math.hypot(pS[0] - pEnd[0], pS[1] - pEnd[1]);
        if (d <= maxR) {
          const [, , txB, tzB] = cand.pl.at(0);
          if (txA * txB + tzA * tzB > minDot) { e.out.push(cand); if (d < bestD) { bestD = d; bestC = cand; } }
        }
      }
    }
    /* U-turn halus jika mentok di ujung buntu interior (bukan tepi slab!): putar ke lawan arah atau ruas terdekat */
    if (!e.out.length && !e.atSlab) {
      let uBest = null, uDist = 26;
      for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
        for (const cand of startGrid.get((gx + dx) + ',' + (gz + dz)) || []) {
          if (cand === e || (e.bus ? (!cand.bus && !cand.isArtery) : cand.bus)) continue;
          const pS = cand.pl.p[0], d = Math.hypot(pS[0] - pEnd[0], pS[1] - pEnd[1]);
          const sameRev = (cand.r === e.r && cand.rev !== e.rev);
          const score = sameRev ? d * 0.25 : d;
          if (d < 26 && score < uDist) { uDist = score; uBest = cand; }
        }
      }
      if (uBest) { e.uTurn = uBest; e.out.push(uBest); }
    }
  }
  /* Reverse reachability: tandai ruas yang bisa terus jalan/keluar slab tanpa terjebak jalan buntu */
  const revAdj = new Map();
  for (const e of EDGES) { e.canLoop = e.atSlab || e.out.length > 0; for (const o of e.out) { if (!revAdj.has(o)) revAdj.set(o, []); revAdj.get(o).push(e); } }
  let changed = true, iter = 0;
  while (changed && iter++ < 24) {
    changed = false;
    for (const e of EDGES) {
      if (!e.canLoop || e.atSlab) continue;
      if (!e.out.some(o => o.canLoop)) { e.canLoop = false; changed = true; }
    }
  }
}
const sigState = (sig, grp) => { const t = (ctx.state.simT + sig.phase) % sig.cycle; return grp === 0 ? (t < 18 ? 'g' : t < 22 ? 'y' : 'r') : (t >= 22 && t < 40 ? 'g' : t >= 40 && t < 44 ? 'y' : 'r'); };
const VT = {
  car:    { len: 4.4, v0: 11.5, a: 1.6,  b: 2.4, s0: 2.1, T: 1.15 },
  taxi:   { len: 4.5, v0: 12.0, a: 1.7,  b: 2.5, s0: 2.0, T: 1.10 },
  boxvan: { len: 5.0, v0: 9.8,  a: 1.25, b: 2.2, s0: 2.4, T: 1.30 },
  truck:  { len: 8.2, v0: 8.6,  a: 0.85, b: 1.8, s0: 3.1, T: 1.55 },
  moto:   { len: 1.9, v0: 12.5, a: 2.6,  b: 3.2, s0: 1.1, T: 0.80 },
  bus:    { len: 19,  v0: 10.0, a: 0.9,  b: 1.8, s0: 3.0, T: 1.60 },
  bajaj:  { len: 2.8, v0: 8.5,  a: 1.4,  b: 2.6, s0: 1.4, T: 1.00 },
  mikro:  { len: 4.6, v0: 10.5, a: 1.4,  b: 2.4, s0: 2.0, T: 1.20 },
};
/* part kendaraan: [w, h, d, x, y, z, warna, lampu(0 tidak, 1 depan, 2 belakang, 3 papan LED), cat]. cat=1: ikut warna instance (bodi mobil, jaket pengendara);
   cat=0: warna tetap (kaca, ban, livery bus). Dulu warna instance mengalikan SEMUA part, jadi ban & kaca ikut berwarna */
function vehGeo(parts) { const gs = parts.map(([w, h, d, x, y, z, col, li, pt = 0]) => { const g = new THREE.BoxGeometry(w, h, d).translate(x, y, z).toNonIndexed(); colorize(g, () => col); fillAttr(g, 'aLight', 1, [li]); fillAttr(g, 'aPaint', 1, [pt]); return g; }); return mergeGeometries(gs); }
const wheels = (xs, zw, r = 0.33, wd = 0.22) => xs.flatMap(x => [[r * 2, r * 2, wd, x, r, zw, [0.06, 0.06, 0.07], 0], [r * 2, r * 2, wd, x, r, -zw, [0.06, 0.06, 0.07], 0]]);
const TJW = [0.95, 0.955, 0.95], TJB = [0.07, 0.25, 0.62], DK = [0.07, 0.09, 0.11];
/* bus TransJakarta gandeng (±18 m): livery putih-biru armada utama, lantai tinggi (peron halte ±1 m), papan rute LED jingga di depan.
   Dua badan terpisah: badan belakang mengikuti lintasan sendiri lewat sambungan (bellows), jadi di tikungan bus "menekuk" */
const TJ_FRONT = [[9.4, 2.35, 2.5, 0, 1.95, 0, TJW, 0], [9.42, 0.5, 2.52, 0, 1.0, 0, TJB, 0], [8.9, 1.05, 2.53, -0.1, 2.35, 0, DK, 0], [9.2, 0.16, 2.3, 0, 3.17, 0, [0.86, 0.87, 0.87], 0], [9.2, 0.18, 0.1, 0, 3.12, 1.2, TJB, 0], [9.2, 0.18, 0.1, 0, 3.12, -1.2, TJB, 0],
  [0.06, 1.45, 2.3, 4.71, 2.15, 0, DK, 0], [0.07, 0.26, 1.7, 4.74, 2.98, 0, [1, 0.6, 0.15], 3], [0.6, 0.35, 1.2, 1.5, 3.35, 0, [0.8, 0.82, 0.84], 0],
  [0.08, 0.2, 0.4, 4.71, 0.95, 0.85, [1, 1, 0.9], 1], [0.08, 0.2, 0.4, 4.71, 0.95, -0.85, [1, 1, 0.9], 1], [0.7, 2.25, 2.3, -5.0, 1.85, 0, [0.18, 0.18, 0.2], 0], ...wheels([3.0, -2.8], 1.13, 0.5, 0.3)];
const TJ_REAR = [[9.0, 2.35, 2.5, 0, 1.95, 0, TJW, 0], [9.02, 0.5, 2.52, 0, 1.0, 0, TJB, 0], [8.4, 1.05, 2.53, 0.1, 2.35, 0, DK, 0], [8.8, 0.16, 2.3, 0, 3.17, 0, [0.86, 0.87, 0.87], 0], [8.8, 0.18, 0.1, 0, 3.12, 1.2, TJB, 0], [8.8, 0.18, 0.1, 0, 3.12, -1.2, TJB, 0],
  [0.08, 0.28, 0.5, -4.51, 1.1, 0.9, [0.8, 0.1, 0.1], 2], [0.08, 0.28, 0.5, -4.51, 1.1, -0.9, [0.8, 0.1, 0.1], 2], [0.06, 0.9, 2.2, -4.5, 2.35, 0, DK, 0], ...wheels([-2.6], 1.13, 0.5, 0.3)];
/* mobil MPV (siluet Avanza/Xenia, mobil terbanyak di Jakarta; proporsi interpretasi): profil samping Shape diekstrusi + bevel (bodi membulat),
   kabin kaca terpisah sedikit lebih sempit, lengkung spatbor gelap, ban silinder + pelek terang, lampu depan/belakang tetap membawa aLight */
function carGeo(lite) { const SG = lite ? 7 : 14, BV = lite ? 0 : 1; const prep = (g, col, li, pt) => { g.deleteAttribute('uv'); g = g.index ? g.toNonIndexed() : g; colorize(g, () => col); fillAttr(g, 'aLight', 1, [li]); fillAttr(g, 'aPaint', 1, [pt]); return g; };
  const ext = (pts, depth, bev) => { const sh = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))); const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: bev > 0 && BV > 0, bevelThickness: bev, bevelSize: bev, bevelSegments: 2, curveSegments: 4 }); return g.translate(0, 0, -depth / 2); };
  const body = ext([[-2.08, 0.32], [2.0, 0.32], [2.1, 0.46], [2.08, 0.78], [1.86, 0.92], [1.18, 1.02], [-1.9, 1.06], [-2.1, 0.92], [-2.12, 0.5]], 1.62, 0.07);
  const cabin = ext([[-1.98, 1.0], [1.12, 1.0], [0.42, 1.52], [-1.72, 1.56], [-1.97, 1.36]], 1.5, 0.05), roof = ext([[-1.7, 1.55], [0.4, 1.51], [0.3, 1.6], [-1.62, 1.63]], 1.5, 0.03);
  const parts = [prep(body, [1, 1, 1], 0, 1), prep(cabin, [0.13, 0.17, 0.2], 0, 0), prep(roof, [1, 1, 1], 0, 1)];
  for (const x of [1.32, -1.32]) for (const sd of [-1, 1]) { const arch = new THREE.CylinderGeometry(0.4, 0.4, 0.04, SG).rotateX(Math.PI / 2).translate(x, 0.33, sd * 0.875); /* lubang spatbor gelap di sisi bodi */
    parts.push(prep(arch, [0.07, 0.07, 0.08], 0, 0)); parts.push(prep(new THREE.CylinderGeometry(0.31, 0.31, 0.21, SG).rotateX(Math.PI / 2).translate(x, 0.31, sd * 0.79), [0.05, 0.05, 0.06], 0, 0));
    parts.push(prep(new THREE.CylinderGeometry(0.18, 0.18, 0.02, lite ? 6 : 10).rotateX(Math.PI / 2).translate(x, 0.31, sd * 0.9), [0.62, 0.63, 0.65], 0, 0)); }
  for (const sd of [-1, 1]) { parts.push(prep(new THREE.BoxGeometry(0.06, 0.12, 0.34).translate(2.08, 0.74, sd * 0.56), [1, 1, 0.9], 1, 0)); parts.push(prep(new THREE.BoxGeometry(0.06, 0.2, 0.22).translate(-2.13, 0.84, sd * 0.68), [0.8, 0.1, 0.1], 2, 0));
    parts.push(prep(new THREE.BoxGeometry(0.16, 0.08, 0.1).translate(0.95, 1.02, sd * 0.88), [0.1, 0.1, 0.11], 0, 0)); } // spion
  parts.push(prep(new THREE.BoxGeometry(0.05, 0.16, 1.0).translate(2.11, 0.52, 0), [0.1, 0.1, 0.11], 0, 0)); // gril
  return mergeGeometries(parts); }
/* profil kendaraan lain (dulu tumpukan kotak): Shape samping diekstrusi + bevel, roda silinder + pelek, pengendara kapsul. Lampu tetap membawa aLight */
function vehProf(spec) { const prep = (g, col, li, pt) => { if (g.attributes.uv) g.deleteAttribute('uv'); g = g.index ? g.toNonIndexed() : g; colorize(g, () => col); fillAttr(g, 'aLight', 1, [li]); fillAttr(g, 'aPaint', 1, [pt]); return g; };
  const ext = (pts, depth, bev, z = 0) => new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), { depth, bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelSegments: 2, curveSegments: 3 }).translate(0, 0, -depth / 2 + z);
  const P = []; for (const [kind, a, col, li = 0, pt = 0] of spec) { let g;
    if (kind === 'ext') g = ext(a.pts, a.d, a.bev ?? 0.04, a.z ?? 0); else if (kind === 'wheel') g = new THREE.CylinderGeometry(a.r, a.r, a.w, 12).rotateX(Math.PI / 2).translate(a.x, a.r, a.z);
    else if (kind === 'cap') g = new THREE.CapsuleGeometry(a.r, a.l, 2, 6).rotateZ(a.rz || 0).translate(a.x, a.y, a.z); else if (kind === 'ball') g = new THREE.SphereGeometry(a.r, 10, 8).translate(a.x, a.y, a.z);
    else g = new THREE.BoxGeometry(a[0], a[1], a[2]).translate(a[3], a[4], a[5]); P.push(prep(g, col, li, pt)); } return mergeGeometries(P); }
const VGEO = {
  car: carGeo(), _carBox: vehGeo([[4.3, 0.62, 1.8, 0, 0.72, 0, [1, 1, 1], 0, 1], [2.3, 0.58, 1.62, -0.25, 1.31, 0, [0.16, 0.2, 0.24], 0], [2.1, 0.06, 1.5, -0.25, 1.62, 0, [1, 1, 1], 0, 1], [0.08, 0.18, 0.35, 2.16, 0.82, 0.55, [1, 1, 0.9], 1], [0.08, 0.18, 0.35, 2.16, 0.82, -0.55, [1, 1, 0.9], 1], [0.08, 0.16, 0.4, -2.16, 0.86, 0.55, [0.8, 0.1, 0.1], 2], [0.08, 0.16, 0.4, -2.16, 0.86, -0.55, [0.8, 0.1, 0.1], 2], ...wheels([1.35, -1.35], 0.78)]),
  /* motor: rangka & ban tetap gelap; jaket & helm pengendara ikut warna instance (ojol = hijau) */
  /* skuter matik (Beat/Vario, motor terbanyak Jakarta): dek kaki rendah di antara jok & perisai depan */
  moto: vehProf([['ext', { pts: [[-0.78, 0.36], [0.72, 0.36], [0.82, 0.62], [0.74, 1.0], [0.6, 1.0], [0.48, 0.52], [0.18, 0.5], [0.1, 0.8], [-0.62, 0.86], [-0.88, 0.7]], d: 0.26, bev: 0.04 }, [0.14, 0.14, 0.16]],
    ['wheel', { r: 0.25, w: 0.11, x: 0.62, z: 0 }, [0.05, 0.05, 0.06]], ['wheel', { r: 0.25, w: 0.11, x: -0.6, z: 0 }, [0.05, 0.05, 0.06]], ['box', [0.06, 0.05, 0.62, 0.62, 1.06, 0], [0.12, 0.12, 0.13]],
    ['cap', { r: 0.15, l: 0.3, x: -0.22, y: 1.22, z: 0, rz: -0.18 }, [1, 1, 1], 0, 1], ['ball', { r: 0.14, x: -0.14, y: 1.68, z: 0 }, [1, 1, 1], 0, 1], ['ball', { r: 0.13, x: -0.13, y: 1.66, z: 0 }, [0.1, 0.1, 0.12]],
    ...[-1, 1].flatMap(sd => [['cap', { r: 0.06, l: 0.3, x: 0.0, y: 0.78, z: sd * 0.14, rz: 1.25 }, [0.12, 0.12, 0.15]], ['cap', { r: 0.045, l: 0.42, x: 0.25, y: 1.2, z: sd * 0.2, rz: 1.1 }, [1, 1, 1], 0, 1]]),
    ['box', [0.06, 0.12, 0.16, 0.8, 0.82, 0], [1, 1, 0.9], 1], ['box', [0.06, 0.1, 0.16, -0.86, 0.72, 0], [0.8, 0.1, 0.1], 2]]),
  _motoBox: vehGeo([[1.6, 0.42, 0.32, 0, 0.62, 0, [0.12, 0.12, 0.13], 0], ...[0.62, -0.62].map(x => [0.56, 0.56, 0.12, x, 0.28, 0, [0.05, 0.05, 0.06], 0]), [0.42, 0.62, 0.42, -0.15, 1.22, 0, [1, 1, 1], 0, 1], [0.5, 0.18, 0.4, 0.05, 0.86, 0, [0.16, 0.17, 0.2], 0], [0.27, 0.27, 0.27, -0.08, 1.72, 0, [1, 1, 1], 0, 1], [0.06, 0.12, 0.14, 0.82, 0.78, 0, [1, 1, 0.9], 1], [0.06, 0.1, 0.16, -0.82, 0.72, 0, [0.8, 0.1, 0.1], 2]]),
  bus: vehGeo(TJ_FRONT), busR: vehGeo(TJ_REAR),
  /* bajaj BBG: roda tiga, biru, atap kanvas gelap, pintu samping terbuka. Mikrotrans: van putih, grafis biru-hijau TransJakarta, papan LED di atap */
  /* bajaj BBG biru: hidung membulat, kabin beratap kanvas, sisi terbuka */
  bajaj: vehProf([['ext', { pts: [[-1.2, 0.28], [1.05, 0.28], [1.32, 0.5], [1.3, 0.95], [1.12, 1.05], [0.9, 0.85], [-1.25, 0.95]], d: 1.12, bev: 0.08 }, [0.1, 0.34, 0.72]],
    ['ext', { pts: [[0.95, 0.95], [1.12, 1.05], [0.95, 1.6], [0.75, 1.72], [0.7, 1.0]], d: 1.05, bev: 0.04 }, [0.12, 0.15, 0.2]], ['ext', { pts: [[-1.25, 1.7], [0.95, 1.7], [0.85, 1.84], [-1.2, 1.86]], d: 1.32, bev: 0.05 }, [0.08, 0.1, 0.14]],
    ...[[-1.18, 0.6], [-1.18, -0.6], [0.62, 0.6], [0.62, -0.6]].map(([x, z]) => ['box', [0.06, 0.85, 0.06, x, 1.3, z], [0.1, 0.34, 0.72]]),
    ['wheel', { r: 0.21, w: 0.13, x: 1.05, z: 0 }, [0.06, 0.06, 0.07]], ['wheel', { r: 0.21, w: 0.13, x: -0.78, z: 0.6 }, [0.06, 0.06, 0.07]], ['wheel', { r: 0.21, w: 0.13, x: -0.78, z: -0.6 }, [0.06, 0.06, 0.07]],
    ['box', [0.06, 0.12, 0.2, 1.36, 0.82, 0], [1, 1, 0.9], 1], ['box', [0.06, 0.1, 0.25, -1.3, 0.8, 0.42], [0.8, 0.1, 0.1], 2], ['box', [0.06, 0.1, 0.25, -1.3, 0.8, -0.42], [0.8, 0.1, 0.1], 2]]),
  _bajajBox: vehGeo([[2.0, 0.85, 1.3, -0.15, 0.85, 0, [0.1, 0.34, 0.72], 0], [1.7, 0.08, 1.36, -0.25, 1.78, 0, [0.08, 0.1, 0.14], 0], [0.1, 0.55, 1.2, 0.8, 1.5, 0, [0.12, 0.15, 0.2], 0], [0.08, 0.9, 0.08, -1.05, 1.32, 0.64, [0.1, 0.34, 0.72], 0], [0.08, 0.9, 0.08, -1.05, 1.32, -0.64, [0.1, 0.34, 0.72], 0], [0.08, 0.9, 0.08, 0.6, 1.32, 0.62, [0.1, 0.34, 0.72], 0], [0.08, 0.9, 0.08, 0.6, 1.32, -0.62, [0.1, 0.34, 0.72], 0], [0.7, 0.45, 0.5, 1.05, 0.62, 0, [0.1, 0.34, 0.72], 0], [0.06, 0.12, 0.2, 1.41, 0.85, 0, [1, 1, 0.9], 1], [0.06, 0.1, 0.25, -1.16, 0.8, 0.45, [0.8, 0.1, 0.1], 2], [0.06, 0.1, 0.25, -1.16, 0.8, -0.45, [0.8, 0.1, 0.1], 2], [0.4, 0.4, 0.12, 1.15, 0.2, 0, [0.06, 0.06, 0.07], 0], ...wheels([-0.75], 0.62, 0.2, 0.12)]),
  /* Mikrotrans (JakLingko): van putih, kap pendek miring, pita biru-hijau, papan LED rute di atap */
  mikro: vehProf([['ext', { pts: [[-2.2, 0.35], [2.12, 0.35], [2.25, 0.55], [2.22, 0.98], [1.75, 1.2], [1.35, 1.95], [-2.12, 2.0], [-2.25, 1.85], [-2.27, 0.6]], d: 1.6, bev: 0.06 }, TJW],
    ['ext', { pts: [[-2.0, 1.22], [1.5, 1.22], [1.25, 1.78], [-2.0, 1.8]], d: 1.74, bev: 0.0 }, DK], ['ext', { pts: [[-2.26, 0.62], [2.24, 0.62], [2.22, 0.82], [-2.27, 0.82]], d: 1.74, bev: 0.0 }, TJB], ['ext', { pts: [[-2.27, 0.84], [2.2, 0.84], [2.18, 0.9], [-2.27, 0.9]], d: 1.75, bev: 0.0 }, [0.12, 0.6, 0.3]],
    ['box', [1.6, 0.2, 0.9, -0.2, 2.1, 0], [0.12, 0.12, 0.13]], ['box', [0.06, 0.16, 0.85, 0.62, 2.1, 0], [1, 0.6, 0.15], 3],
    ...[[1.4, 0.76], [1.4, -0.76], [-1.4, 0.76], [-1.4, -0.76]].map(([x, z]) => ['wheel', { r: 0.32, w: 0.22, x, z }, [0.05, 0.05, 0.06]]),
    ['box', [0.08, 0.16, 0.3, 2.24, 0.9, 0.62], [1, 1, 0.9], 1], ['box', [0.08, 0.16, 0.3, 2.24, 0.9, -0.62], [1, 1, 0.9], 1], ['box', [0.08, 0.16, 0.3, -2.28, 0.95, 0.65], [0.8, 0.1, 0.1], 2], ['box', [0.08, 0.16, 0.3, -2.28, 0.95, -0.65], [0.8, 0.1, 0.1], 2]]),
  _mikroBox: vehGeo([[4.5, 1.25, 1.72, 0, 1.15, 0, TJW, 0], [4.52, 0.22, 1.74, 0, 0.72, 0, TJB, 0], [4.52, 0.07, 1.74, 0, 0.88, 0, [0.12, 0.6, 0.3], 0], [3.6, 0.55, 1.75, -0.3, 1.45, 0, DK, 0], [0.06, 0.6, 1.5, 2.26, 1.45, 0, DK, 0], [1.6, 0.2, 0.9, -0.2, 1.88, 0, [0.12, 0.12, 0.13], 0], [0.06, 0.16, 0.85, 0.62, 1.88, 0, [1, 0.6, 0.15], 3], [0.08, 0.16, 0.3, 2.26, 0.9, 0.62, [1, 1, 0.9], 1], [0.08, 0.16, 0.3, 2.26, 0.9, -0.62, [1, 1, 0.9], 1], [0.08, 0.16, 0.3, -2.26, 0.95, 0.65, [0.8, 0.1, 0.1], 2], [0.08, 0.16, 0.3, -2.26, 0.95, -0.65, [0.8, 0.1, 0.1], 2], ...wheels([1.4, -1.4], 0.74, 0.32)]),
  /* Taksi & Ride-Hailing Ikonik Jakarta: Bluebird Biru, Green SM Cyan-Toska EV, & Silverbird Hitam lengkap mahkota lampu taksi menyala malam! */
  taxi: vehProf([
    ['ext', { pts: [[-2.2, 0.30], [2.15, 0.30], [2.25, 0.48], [2.22, 0.76], [1.45, 0.96], [-1.55, 0.98], [-2.22, 0.86], [-2.25, 0.48]], d: 1.66, bev: 0.06 }, [1, 1, 1], 0, 1],
    ['ext', { pts: [[-1.35, 0.95], [1.05, 0.95], [0.42, 1.46], [-0.95, 1.48]], d: 1.48, bev: 0.04 }, [0.11, 0.15, 0.19], 0, 0],
    ['box', [1.35, 0.08, 1.46, -0.25, 1.50, 0], [1, 1, 1], 0, 1],
    ['box', [0.32, 0.18, 0.56, -0.15, 1.62, 0], [1.0, 0.92, 0.68], 3, 0], /* mahkota lampu taksi atap */
    ...[[1.38, 0.78], [1.38, -0.78], [-1.38, 0.78], [-1.38, -0.78]].map(([x, z]) => ['wheel', { r: 0.31, w: 0.21, x, z }, [0.05, 0.05, 0.06]]),
    ['box', [0.06, 0.14, 0.34, 2.24, 0.72, 0.56], [1, 1, 0.92], 1], ['box', [0.06, 0.14, 0.34, 2.24, 0.72, -0.56], [1, 1, 0.92], 1],
    ['box', [0.06, 0.16, 0.36, -2.26, 0.78, 0.58], [0.88, 0.08, 0.06], 2], ['box', [0.06, 0.16, 0.36, -2.26, 0.78, -0.58], [0.88, 0.08, 0.06], 2]
  ]),
  _taxiBox: vehGeo([[4.4, 0.58, 1.72, 0, 0.68, 0, [1, 1, 1], 0, 1], [2.1, 0.52, 1.52, -0.2, 1.24, 0, [0.14, 0.18, 0.22], 0], [1.7, 0.07, 1.46, -0.2, 1.52, 0, [1, 1, 1], 0, 1], [0.30, 0.18, 0.54, -0.15, 1.63, 0, [1, 0.9, 0.65], 3], [0.08, 0.16, 0.32, 2.22, 0.74, 0.55, [1, 1, 0.9], 1], [0.08, 0.16, 0.32, 2.22, 0.74, -0.55, [1, 1, 0.9], 1], [0.08, 0.16, 0.34, -2.22, 0.78, 0.55, [0.85, 0.08, 0.06], 2], [0.08, 0.16, 0.34, -2.22, 0.78, -0.55, [0.85, 0.08, 0.06], 2], ...wheels([1.35, -1.35], 0.76)]),
  /* Mobil Box Niaga Jakarta (Gran Max / L300 Box Aluminium): kabin pendek + boks kargo putih/perak tinggi! */
  boxvan: vehProf([
    ['box', [1.45, 1.48, 1.76, 1.62, 1.18, 0], [0.94, 0.94, 0.93], 0, 0], /* kabin depan */
    ['box', [0.08, 0.66, 1.58, 2.34, 1.46, 0], [0.10, 0.14, 0.18], 0, 0], /* kaca depan */
    ['box', [3.25, 1.98, 1.92, -0.78, 1.58, 0], [1, 1, 1], 0, 1],         /* boks kargo aluminium (ikut warna armada!) */
    ['box', [3.30, 0.12, 1.96, -0.78, 0.62, 0], [0.16, 0.17, 0.19], 0, 0], /* sasis bawah */
    ...[[1.62, 0.82], [1.62, -0.82], [-1.35, 0.84], [-1.35, -0.84]].map(([x, z]) => ['wheel', { r: 0.34, w: 0.24, x, z }, [0.05, 0.05, 0.06]]),
    ['box', [0.08, 0.18, 0.32, 2.36, 0.78, 0.64], [1, 1, 0.9], 1], ['box', [0.08, 0.18, 0.32, 2.36, 0.78, -0.64], [1, 1, 0.9], 1],
    ['box', [0.08, 0.20, 0.38, -2.42, 0.82, 0.72], [0.88, 0.08, 0.06], 2], ['box', [0.08, 0.20, 0.38, -2.42, 0.82, -0.72], [0.88, 0.08, 0.06], 2]
  ]),
  _boxvanBox: vehGeo([[1.45, 1.45, 1.76, 1.62, 1.18, 0, [0.94, 0.94, 0.93], 0], [3.25, 1.96, 1.92, -0.78, 1.58, 0, [1, 1, 1], 0, 1], [0.08, 0.62, 1.54, 2.35, 1.44, 0, [0.12, 0.16, 0.2], 0], [0.08, 0.18, 0.32, 2.36, 0.78, 0.62, [1, 1, 0.9], 1], [0.08, 0.18, 0.32, 2.36, 0.78, -0.62, [1, 1, 0.9], 1], [0.08, 0.2, 0.36, -2.42, 0.82, 0.7, [0.88, 0.08, 0.06], 2], [0.08, 0.2, 0.36, -2.42, 0.82, -0.7, [0.88, 0.08, 0.06], 2], ...wheels([1.6, -1.35], 0.82, 0.34)]),
  /* Truk Kargo / Engkel / Fuso Tol Jakarta (kabin kuning/oranye/hijau Colt Diesel + boks logistik/kontainer besar 5.8 m + as roda ganda!) */
  truck: vehProf([
    ['box', [2.05, 2.05, 2.28, 2.82, 1.68, 0], [0.95, 0.74, 0.14], 0, 0], /* kabin kuning ikonik Colt Diesel/Hino */
    ['box', [0.10, 0.86, 2.06, 3.86, 2.04, 0], [0.09, 0.13, 0.17], 0, 0], /* kaca depan lebar */
    ['box', [0.12, 0.42, 1.85, 3.86, 1.18, 0], [0.16, 0.17, 0.19], 0, 0], /* gril depan */
    ['box', [0.22, 0.36, 2.34, 3.88, 0.68, 0], [0.22, 0.23, 0.25], 0, 0], /* bumper besi */
    ['box', [5.75, 2.55, 2.42, -1.18, 2.15, 0], [1, 1, 1], 0, 1],         /* kontainer / boks kargo (ikut warna armada!) */
    ['box', [7.40, 0.32, 2.18, -0.30, 0.72, 0], [0.12, 0.13, 0.14], 0, 0], /* rangka sasis baja */
    ...[[2.85, 1.06], [2.85, -1.06], [-1.55, 1.08], [-1.55, -1.08], [-2.75, 1.08], [-2.75, -1.08]].map(([x, z]) => ['wheel', { r: 0.46, w: 0.32, x, z }, [0.05, 0.05, 0.06]]),
    ['box', [0.08, 0.22, 0.42, 3.92, 0.86, 0.84], [1, 0.96, 0.86], 1], ['box', [0.08, 0.22, 0.42, 3.92, 0.86, -0.84], [1, 0.96, 0.86], 1],
    ['box', [0.08, 0.24, 0.46, -4.08, 0.96, 0.88], [0.92, 0.08, 0.05], 2], ['box', [0.08, 0.24, 0.46, -4.08, 0.96, -0.88], [0.92, 0.08, 0.05], 2]
  ]),
  _truckBox: vehGeo([[2.05, 2.0, 2.26, 2.82, 1.66, 0, [0.95, 0.74, 0.14], 0], [5.75, 2.52, 2.42, -1.18, 2.14, 0, [1, 1, 1], 0, 1], [0.1, 0.82, 2.0, 3.86, 2.02, 0, [0.1, 0.14, 0.18], 0], [0.08, 0.22, 0.4, 3.9, 0.86, 0.82, [1, 0.96, 0.86], 1], [0.08, 0.22, 0.4, 3.9, 0.86, -0.82, [1, 0.96, 0.86], 1], [0.08, 0.24, 0.44, -4.08, 0.96, 0.86, [0.92, 0.08, 0.05], 2], [0.08, 0.24, 0.44, -4.08, 0.96, -0.86, [0.92, 0.08, 0.05], 2], ...wheels([2.85, -1.6, -2.75], 1.05, 0.45, 0.3)]),
};
renderer.localClippingEnabled = true;
const SLAB_CLIP = [
  new THREE.Plane(new THREE.Vector3(1, 0, 0), -SX0 - 0.05),
  new THREE.Plane(new THREE.Vector3(-1, 0, 0), SX1 - 0.05),
  new THREE.Plane(new THREE.Vector3(0, 0, 1), -SZ0 - 0.05),
  new THREE.Plane(new THREE.Vector3(0, 0, -1), SZ1 - 0.05)
];
const _trAt = new Float32Array(4), _trAt2 = new Float32Array(4);
const _trWant = { car: 0, taxi: 0, boxvan: 0, truck: 0, moto: 0, bus: 0, bajaj: 0, mikro: 0 };
const _trHave = { car: 0, taxi: 0, boxvan: 0, truck: 0, moto: 0, bus: 0, bajaj: 0, mikro: 0 };
const VEH_TYPES = ['car', 'taxi', 'boxvan', 'truck', 'moto', 'bus', 'bajaj', 'mikro'];
const BOOT_TYPES = ['bus', 'bajaj', 'mikro', 'taxi', 'boxvan', 'truck', 'car', 'moto'];
const VMESH_KEYS = ['car', 'taxi', 'boxvan', 'truck', 'moto', 'bus', 'busR', 'bajaj', 'mikro'];
const _uploadRange = (attr, count) => {
  if (!attr || count <= 0) return;
  attr.clearUpdateRanges();
  attr.addUpdateRange(0, count * attr.itemSize);
  attr.needsUpdate = true;
};
const _rmSwap = (arr, item) => {
  const idx = arr.indexOf(item);
  if (idx < 0) return;
  const last = arr.length - 1;
  if (idx !== last) arr[idx] = arr[last];
  arr.pop();
};
const plAtExtInto = (pl, s, out) => {
  if (s >= 0 && s <= pl.L) return pl.atInto(s, out);
  pl.atInto(s < 0 ? 0 : pl.L, out);
  const d = s < 0 ? s : s - pl.L;
  out[0] += out[2] * d;
  out[1] += out[3] * d;
  return out;
};
const plAtExt = (pl, s) => {
  const o = plAtExtInto(pl, s, _trAt);
  return [o[0], o[1], o[2], o[3]];
};
const vehMat = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.24, metalness: 0.38, clippingPlanes: SLAB_CLIP, clipShadows: true }), 'veh', sh => {
  sh.vertexShader = rep(sh.vertexShader, '#include <common>', '#include <common>\nattribute float aLight; attribute float aBrake; attribute float aPaint; varying float vLight; varying float vBrake; varying float vPaint; varying float vVehY;');
  sh.vertexShader = rep(sh.vertexShader, '#include <begin_vertex>', '#include <begin_vertex>\nvLight = aLight; vBrake = aBrake; vPaint = aPaint; vVehY = position.y;');
  sh.vertexShader = rep(sh.vertexShader, '#include <color_vertex>', `vColor = vec3(1.0); vColor *= color;
    #ifdef USE_INSTANCING_COLOR
    vColor *= mix(vec3(1.0), instanceColor.xyz, aPaint);
    #endif`);
  sh.fragmentShader = rep(sh.fragmentShader, '#include <common>', '#include <common>\nvarying float vLight; varying float vBrake; varying float vPaint; varying float vVehY;');
  sh.fragmentShader = rep(sh.fragmentShader, '#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
    /* Opsi 1 Clearcoat Die-Cast Car Paint + Kaca Depan Licin Pantul Langit + Ban Karet Doff + Grounded Under-Chassis AO! */
    float _vGlass = (1.0 - vPaint) * smoothstep(0.65, 1.15, vVehY) * (1.0 - step(0.5, vLight));
    roughnessFactor = mix(mix(0.80, 0.06, _vGlass), 0.14, vPaint);
    diffuseColor.rgb *= mix(0.62, 1.0, smoothstep(0.06, 0.52, vVehY));`);
  sh.fragmentShader = rep(sh.fragmentShader, '#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
    float _vGlassM = (1.0 - vPaint) * smoothstep(0.65, 1.15, vVehY) * (1.0 - step(0.5, vLight));
    /* Cat mobil metalik realistis 0.28, kaca mobil dielektrik 0.12 (bukan cermin logam 0.62!) */
    metalnessFactor = mix(mix(0.04, 0.12, _vGlassM), 0.28, vPaint);`);
  sh.fragmentShader = rep(sh.fragmentShader, '#include <aomap_fragment>', `#include <aomap_fragment>
    {
      vec3 _Vv = normalize(vViewPosition), _Nv = normalize(normal), _Lv = normalize((viewMatrix * vec4(uSunDir, 0.0)).xyz);
      float _fresV = pow(1.0 - clamp(dot(_Nv, _Vv), 0.0, 1.0), 3.2);
      float _ndHv = max(dot(_Nv, normalize(_Vv + _Lv)), 0.0);
      float _albLv = max(dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)), 0.04);
      float _litV = smoothstep(0.02, 0.22, dot(reflectedLight.directDiffuse, vec3(0.2126, 0.7152, 0.0722)) / _albLv);
      float _coat = (pow(_ndHv, 80.0) * 0.90 + _fresV * 0.16) * max(vPaint, smoothstep(0.65, 1.15, vVehY)) * _litV * (1.0 - uCel);
      reflectedLight.directSpecular = min(reflectedLight.directSpecular + uSunCol * _coat * (1.0 - uNight * 0.78), vec3(1.45));
      reflectedLight.indirectSpecular *= clamp(1.0 + _fresV * (0.28 * vPaint + 0.42 * smoothstep(0.65, 1.15, vVehY)) * (1.0 - uCel), 1.0, 1.45);
    }`);
  sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
    ${CEL_VEHICLE_GLSL}
    float _vRainL = smoothstep(0.14, 0.50, rainAt(vWPos.xz));
    float _vLampOn = max(uNight, _vRainL * 0.88);
    if (vLight > 0.5 && vLight < 1.5) totalEmissiveRadiance += vec3(1.0,0.92,0.75) * (0.05 + 9.0*_vLampOn);
    if (vLight > 1.5 && vLight < 2.5) totalEmissiveRadiance += vec3(1.0,0.05,0.03) * (0.1 + 2.8*_vLampOn + 5.0*vBrake);
    if (vLight > 2.5) totalEmissiveRadiance += vec3(1.0,0.55,0.12) * (0.6 + 3.0*uNight) * (0.75 + 0.25*step(0.5, fract(vWPos.x*0.9 + vWPos.z*0.9)));`);
});
// sorot lampu kendaraan di aspal & kabut (malam/hujan): 2-layer headlight (pool aspal + volumetric fog fan) + wet brake glare berbasis aBrake!
const BEAM_MAX = CFG.traffic.car + CFG.traffic.taxi + CFG.traffic.boxvan + CFG.traffic.truck + CFG.traffic.moto + CFG.traffic.bus + 64;
const beamGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
/* Geometri 2-lapis lampu depan: (1) pool aspal y=0.06, (2) kipas kabut volumetrik miring ke bawah dari bumper ke aspal (aLayer=1) */
const headBeamGeo = (() => {
  const g0 = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).toNonIndexed();
  fillAttr(g0, 'aLayer', 1, [0]);
  const g1 = new THREE.PlaneGeometry(1, 0.86).rotateX(-Math.PI / 2).toNonIndexed();
  const p1 = g1.attributes.position;
  for (let i = 0; i < p1.count; i++) {
    const ux = p1.getX(i) + 0.5; // 0 di bumper -> 1 di ujung sorot
    p1.setY(i, 0.58 * (1 - ux) + 0.08 * ux);
  }
  fillAttr(g1, 'aLayer', 1, [1]);
  return mergeGeometries([g0, g1]);
})();
const tailBeamGeo = beamGeo.clone();
const tailBrakeAttr = new THREE.InstancedBufferAttribute(new Float32Array(BEAM_MAX), 1);
tailBrakeAttr.setUsage(THREE.DynamicDrawUsage);
tailBeamGeo.setAttribute('aBrake', tailBrakeAttr);
const beamMat = (head) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
  uniforms: { uNight: U.uNight, uWet: U.uWet, uOvercast: U.uOvercast, uMapXf: U.uMapXf, uRainOn: U.uRainOn, uRainCell: U.uRainCell },
  vertexShader: head
    ? `attribute float aLayer; varying vec2 vUv; varying vec3 vWPos; varying float vLayer; varying float vHid;
       void main(){
         vUv = uv; vLayer = aLayer; vHid = fract(sin(float(gl_InstanceID) * 12.9898) * 43758.5453);
         vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
         vWPos = wp.xyz;
         gl_Position = projectionMatrix * viewMatrix * wp;
       }`
    : `attribute float aBrake; varying vec2 vUv; varying vec3 vWPos; varying float vBrake;
       void main(){
         vUv = uv; vBrake = aBrake;
         vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
         vWPos = wp.xyz;
         gl_Position = projectionMatrix * viewMatrix * wp;
       }`,
  fragmentShader: head
    ? `uniform float uNight, uWet, uOvercast, uRainOn; uniform vec4 uMapXf; uniform vec4 uRainCell[8];
       varying vec2 vUv; varying vec3 vWPos; varying float vLayer; varying float vHid;
       float locRainB(vec2 xz){ float m = 0.0; for (int i = 0; i < 8; i++) { vec4 c = uRainCell[i]; if (c.w <= 0.01) continue; float d = length(xz - c.xy) / max(c.z, 1.0); m = max(m, (1.0 - smoothstep(0.18, 1.12, d)) * c.w); } return clamp(m, 0.0, 1.2); }
       void main(){
         /* Klip & pudar mulus di tepi slab diorama */
         vec2 dEdge = min(vWPos.xz - uMapXf.xy, (uMapXf.xy + uMapXf.zw) - vWPos.xz);
         float inS = smoothstep(0.0, 5.0, min(dEdge.x, dEdge.y));
         if (inS < 0.005) discard;
         float rLoc = locRainB(vWPos.xz), wLoc = clamp(max(rLoc * 1.15, uWet * 0.25), 0.0, 1.0);
         float u = vUv.x, v = abs(vUv.y - 0.5) * 2.0, wd = 0.22 + 0.78 * u;
         float fwd = smoothstep(0.0, 0.07, u) * pow(max(1.0 - u, 0.0), 1.38);
         float cone = (1.0 - smoothstep(wd * 0.42, wd, v)) * fwd;
         float twin = (1.0 - smoothstep(0.10, 0.36, abs(v - (0.20 + 0.14 * u)))) * smoothstep(0.0, 0.09, u) * pow(max(1.0 - u, 0.0), 1.55) * 0.78;
         /* Kilau mikro aspal basah tepat di bawah sel hujan/badai! */
         float wetSpec = 1.0 + wLoc * (0.78 + 0.35 * sin(vWPos.x * 2.4 + vWPos.z * 2.1));
         float dayRainK = (1.0 - uNight) * smoothstep(0.12, 0.48, rLoc);
         float duskVis = max(uNight, max(smoothstep(0.12, 0.45, rLoc) * 0.92, wLoc * uOvercast * 0.45));
         float dayBoost = mix(1.0, 4.20, dayRainK);
         float a = 0.0;
         if (vLayer < 0.5) {
           /* Pool cahaya jatuh langsung di aspal (terbaca tegas meski hujan siang!) */
           float pool = (cone * 0.88 + twin * 1.15) * wetSpec;
           a = pool * duskVis * dayBoost * (1.08 + 0.75 * wLoc + 0.25 * uOvercast) * inS;
         } else {
           /* Kerucut kabut volumetrik di udara (tegas di malam/hujan lokal!) */
           float airCone = (1.0 - smoothstep(wd * 0.28, wd * 0.92, v)) * smoothstep(0.0, 0.14, u) * pow(max(1.0 - u, 0.0), 1.85);
           a = airCone * duskVis * mix(1.0, 1.85, dayRainK) * (0.24 + 0.44 * uOvercast + 0.62 * max(rLoc, uRainOn) + 0.34 * wLoc) * inS;
         }
         if (a < 0.005) discard;
         /* Variasi warna lampu: halogen hangat (3400K) vs LED putih-dingin (5600K) mobil baru Jakarta */
         vec3 col = mix(vec3(1.0, 0.87, 0.64), vec3(0.88, 0.95, 1.0), smoothstep(0.35, 0.72, vHid));
         gl_FragColor = vec4(col * a, 1.0);
       }`
    : `uniform float uNight, uWet, uOvercast; uniform vec4 uMapXf; uniform vec4 uRainCell[8];
       varying vec2 vUv; varying vec3 vWPos; varying float vBrake;
       float locRainB(vec2 xz){ float m = 0.0; for (int i = 0; i < 8; i++) { vec4 c = uRainCell[i]; if (c.w <= 0.01) continue; float d = length(xz - c.xy) / max(c.z, 1.0); m = max(m, (1.0 - smoothstep(0.18, 1.12, d)) * c.w); } return clamp(m, 0.0, 1.2); }
       void main(){
         vec2 dEdge = min(vWPos.xz - uMapXf.xy, (uMapXf.xy + uMapXf.zw) - vWPos.xz);
         float inS = smoothstep(0.0, 5.0, min(dEdge.x, dEdge.y));
         if (inS < 0.005) discard;
         float rLoc = locRainB(vWPos.xz), wLoc = clamp(max(rLoc * 1.15, uWet * 0.25), 0.0, 1.0);
         float u = 1.0 - vUv.x; /* 0 dekat bumper belakang -> 1 memanjang ke belakang */
         float y = abs(vUv.y - 0.5) * 2.0;
         /* Kembar lampu rem kiri-kanan + pendaran merah memanjang di aspal basah lokal saat mengerem! */
         float twinR = (1.0 - smoothstep(0.12, 0.48, abs(y - 0.36))) * smoothstep(0.0, 0.12, u) * pow(max(1.0 - u, 0.0), 1.45);
         float wetSmear = (1.0 - smoothstep(0.0, 0.82, y)) * pow(max(1.0 - u, 0.0), mix(2.1, 1.10, wLoc)) * (0.45 + 1.05 * wLoc);
         float grain = 0.84 + 0.16 * sin(vWPos.x * 3.1 - vWPos.z * 2.7);
         float brakeBoost = 1.0 + vBrake * (2.35 + 1.55 * wLoc);
         float dayRainK = (1.0 - uNight) * smoothstep(0.12, 0.48, rLoc);
         float vis = max(uNight, max(smoothstep(0.12, 0.45, rLoc) * 0.90, (wLoc * 0.42 + uOvercast * 0.25) * (0.28 + 0.72 * vBrake)));
         float a = (twinR * 0.95 + wetSmear * 0.72) * grain * brakeBoost * vis * mix(1.0, 3.60, dayRainK) * (0.68 + 0.88 * wLoc + 0.22 * uOvercast) * inS;
         if (a < 0.005) discard;
         vec3 col = mix(vec3(1.0, 0.07, 0.03), vec3(1.15, 0.16, 0.04), vBrake * 0.55);
         gl_FragColor = vec4(col * a, 1.0);
       }`
});
const headBeams = new THREE.InstancedMesh(headBeamGeo, beamMat(true), BEAM_MAX), tailBeams = new THREE.InstancedMesh(tailBeamGeo, beamMat(false), BEAM_MAX);
for (const b of [headBeams, tailBeams]) { b.instanceMatrix.setUsage(THREE.DynamicDrawUsage); b.frustumCulled = false; b.layers.set(1); b.count = 0; b.visible = false; b.renderOrder = 2; scene.add(b); }
/* JEJAK KECEPATAN & PITA CAHAYA ANIME (siang = garis angin cyan-putih; malam = pita lampu belakang merah ala Akira!) */
const animeTrailMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
  uniforms: { uNight: U.uNight, uCel: U.uCel },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform float uNight, uCel; varying vec2 vUv;
    void main(){
      /* 2 garis lampu/angin paralel (kiri-kanan bodi kendaraan), meruncing ke belakang (u: 1 di mobil → 0 di ekor) */
      float u = vUv.x, y = abs(vUv.y - 0.5) * 2.0;
      float twin = (1.0 - smoothstep(0.14, 0.30, abs(y - 0.64))) + 0.35 * (1.0 - smoothstep(0.0, 0.35, y));
      float lenF = smoothstep(0.0, 0.72, u) * (1.0 - smoothstep(0.92, 1.0, u));
      float a = twin * lenF * uCel;
      if (a < 0.01) discard;
      vec3 cDay = vec3(0.75, 0.94, 1.05) * 0.42;
      vec3 cNight = mix(vec3(1.9, 0.14, 0.10), vec3(2.4, 0.45, 0.18), u) * 0.92;
      gl_FragColor = vec4(mix(cDay, cNight, uNight) * a, a);
    }`
});
const animeTrails = new THREE.InstancedMesh(beamGeo, animeTrailMat, BEAM_MAX);
animeTrails.instanceMatrix.setUsage(THREE.DynamicDrawUsage); animeTrails.frustumCulled = false; animeTrails.layers.set(1); animeTrails.count = 0; animeTrails.visible = false; animeTrails.renderOrder = 3; scene.add(animeTrails);
const BM = new THREE.Matrix4(), BP = new THREE.Vector3(), BS = new THREE.Vector3();
const _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion(), _qc = new THREE.Quaternion(), _zA = new THREE.Vector3(0, 0, 1), _xA = new THREE.Vector3(1, 0, 0);
const VMESH = {}, PAL = {
  /* Mobil Jakarta realistis: Avanza/Innova/Brio/HR-V/GoCar/GrabCar (putih mutiara, hitam, silver metalik, abu tua, marun, biru tua, champagne) */
  car: ['#f1f0ec', '#191b1f', '#a6adb4', '#444950', '#f1f0ec', '#8f2222', '#1e3c68', '#cdc6b7', '#5a626a', '#f1f0ec', '#4f6354', '#b82722'],
  /* Taksi Jakarta: Bluebird (biru langit), Green SM EV (toska/cyan terang!), Silverbird (hitam elegan), taksi putih */
  taxi: ['#1982d8', '#1982d8', '#1982d8', '#1982d8', '#00c4b4', '#00c4b4', '#00c4b4', '#1c2026', '#e6e9ec'],
  /* Mobil box (Gran Max / L300 / Blind Van): boks aluminium, putih logistik, biru retail, kuning kurir, merah ekspedisi */
  boxvan: ['#e5e7ea', '#f3f4f6', '#d5dce3', '#2665b8', '#eab308', '#c72e26', '#b7d4cc', '#e5e7ea'],
  /* Truk kargo / kontainer (Colt Diesel / Hino Fuso): boks silver, putih, navy, oranye logistik, merah, hijau militer, toska */
  truck: ['#d8dde2', '#efefef', '#23416b', '#e26b1b', '#b62d26', '#3d5940', '#1f7a7a', '#d8dde2'],
  moto: ['#1d1f22', '#b3261e', '#2a4d7a', '#ecebe7', '#3a6b3f', '#c7a23a', '#484d54', '#8e2430'],
  bus: ['#ffffff'], bajaj: ['#ffffff'], mikro: ['#ffffff']
};
/* Ojol Jakarta: Gojek/Grab hijau terang + ShopeeFood oranye + Maxim kuning */
const OJOL = ['#00a54f', '#00b14f', '#00c458', '#00a54f', '#ee4d2d', '#f4b400'];
const PAL_COL = {};
for (const t of VEH_TYPES) PAL_COL[t] = PAL[t].map(c => new THREE.Color(c));
const OJOL_COL = OJOL.map(c => new THREE.Color(c));
const OJOL_RAIN_COL = new THREE.Color('#00d85c');
for (const t of VMESH_KEYS) { const max = CFG.traffic[t === 'busR' ? 'bus' : t], im = new THREE.InstancedMesh(VGEO[t], vehMat, max); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3); im.instanceColor.setUsage(THREE.DynamicDrawUsage);
  const ab = new THREE.InstancedBufferAttribute(new Float32Array(max), 1); ab.setUsage(THREE.DynamicDrawUsage); im.geometry.setAttribute('aBrake', ab);
  /* LOD geometri: zoom < 2,2 (kendaraan beberapa px) pakai versi kotak ringan; profil ekstrusi (±900 segitiga mobil) hanya saat dekat. Atribut rem dibagi */
  const lo = VGEO['_' + t + 'Box']; if (lo) { lo.setAttribute('aBrake', ab); im.userData.geoHi = VGEO[t]; im.userData.geoLo = lo; }
  im.count = 0; im.frustumCulled = false; im.castShadow = true; im.userData.dyn = true; im.receiveShadow = true; scene.add(im); VMESH[t] = im; }
const VEH = [];
const DRIVE_ALL = EDGES.filter(e => !e.bus), BUS_ALL = EDGES.filter(e => e.bus);
const DRIVE_E = DRIVE_ALL.filter(e => e.canLoop); if (!DRIVE_E.length) DRIVE_E.push(...DRIVE_ALL);
const BUS_E = BUS_ALL.filter(e => e.canLoop); if (!BUS_E.length) BUS_E.push(...BUS_ALL);
const ENTRY_E = DRIVE_E.filter(e => e.isEntry), BUS_ENTRY_E = BUS_E.filter(e => e.isEntry);
/* Pool khusus Tol vs Non-Tol, Regional Jakarta (Bundaran HI, Tanah Abang, Monas, Tol) & Busway Campuran:
   MOTOR, BAJAJ, MIKRO DILARANG KERAS MASUK TOL (e.isToll)!
   TransJakarta BOLEH masuk jalan arteri/tol umum (tidak lenyap di ujung jalur busway)! */
const NO_TOLL_TYPES = new Set(['moto', 'bajaj', 'mikro']);
const TOLL_E = DRIVE_E.filter(e => e.isToll);
const NO_TOLL_E = DRIVE_E.filter(e => !e.isToll);
const ARTERY_E = DRIVE_E.filter(e => e.isArtery);
const ARTERY_NOTOLL_E = NO_TOLL_E.filter(e => e.isArtery);
const ENTRY_NOTOLL_E = NO_TOLL_E.filter(e => e.isEntry);
const HOT_4W_E = DRIVE_E.filter(e => e.hotM >= 2.2);
const HOT_NOTOLL_E = NO_TOLL_E.filter(e => e.hotM >= 2.2);
const HI_4W_E = DRIVE_E.filter(e => e.zone === 'hi');
const MONAS_4W_E = DRIVE_E.filter(e => e.zone === 'monas');
const TA_NOTOLL_E = NO_TOLL_E.filter(e => e.zone === 'ta');
const BUS_MIX_E = [...BUS_E, ...ARTERY_E.filter(e => e.hotM >= 2.2 || e.isToll)];
const wsum = a => a.reduce((s, e) => s + e.w, 0);
const DW = wsum(DRIVE_E), BW = wsum(BUS_E), BMW = wsum(BUS_MIX_E), EW = wsum(ENTRY_E), BEW = wsum(BUS_ENTRY_E);
const TW = wsum(TOLL_E), NTW = wsum(NO_TOLL_E), AW = wsum(ARTERY_E), ANTW = wsum(ARTERY_NOTOLL_E), ENTW = wsum(ENTRY_NOTOLL_E);
const H4W = wsum(HOT_4W_E), HNTW = wsum(HOT_NOTOLL_E), HIW = wsum(HI_4W_E), MONW = wsum(MONAS_4W_E), TAW = wsum(TA_NOTOLL_E);
const pickEdge = (arr, tot) => { let t = R() * tot; for (const e of arr) { t -= e.w; if (t <= 0) return e; } return arr[arr.length - 1]; };
/* Cipratan ban air hujan (tire spray): 1 InstancedMesh semprotan kabut halus di belakang roda mobil/bus saat aspal basah/hujan! */
const SPRAY_MAX = 420;
const sprayMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide,
  uniforms: { uTime: U.uTime, uSunCol: U.uSunCol, uAmbCol: U.uAmbCol, uNight: U.uNight, uMapXf: U.uMapXf },
  vertexShader: `varying vec2 vUv; varying vec3 vWPos; varying float vSid;
    void main(){
      vUv = uv; vSid = float(gl_InstanceID);
      vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
      vWPos = wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }`,
  fragmentShader: `uniform float uTime, uNight; uniform vec3 uSunCol, uAmbCol; uniform vec4 uMapXf;
    varying vec2 vUv; varying vec3 vWPos; varying float vSid;
    void main(){
      vec2 dEdge = min(vWPos.xz - uMapXf.xy, (uMapXf.xy + uMapXf.zw) - vWPos.xz);
      float inS = smoothstep(0.0, 4.0, min(dEdge.x, dEdge.y));
      if (inS < 0.01) discard;
      float u = 1.0 - vUv.x; /* 0 di roda -> 1 memanjang ke belakang */
      float y = abs(vUv.y - 0.5) * 2.0;
      float twin = (1.0 - smoothstep(0.08, 0.44, abs(y - (0.48 + 0.16 * u)))) + 0.35 * (1.0 - smoothstep(0.0, 0.72, y));
      float puff = 0.65 + 0.35 * sin(u * 14.0 - uTime * 22.0 + vSid * 3.7) * cos(y * 9.0 + vSid);
      float a = twin * smoothstep(0.0, 0.14, u) * pow(max(1.0 - u, 0.0), 1.45) * puff * inS * mix(0.46, 0.30, uNight);
      if (a < 0.01) discard;
      vec3 c = mix(vec3(0.76, 0.82, 0.88) * (0.45 + 0.65 * length(uAmbCol + uSunCol * 0.4)), vec3(0.42, 0.48, 0.58), uNight);
      gl_FragColor = vec4(c, a);
    }`
});
const sprayMesh = new THREE.InstancedMesh(beamGeo, sprayMat, SPRAY_MAX);
sprayMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); sprayMesh.frustumCulled = false; sprayMesh.layers.set(1); sprayMesh.count = 0; sprayMesh.visible = false; sprayMesh.renderOrder = 3; scene.add(sprayMesh);
const RAINCOAT_PAL = ['#00d25b', '#00c853', '#1e88e5', '#f9a825', '#d6ecfa', '#26a69a'];
const RAINCOAT_COL = RAINCOAT_PAL.map(c => new THREE.Color(c));
const rainAtSafe = (x, z) => (typeof ctx.rainAtJS === 'function' ? ctx.rainAtJS(x, z) : 0);
function spawn(type, preferArtery = false, fastScrub = false, maxCount = Infinity) {
  if (maxCount <= 0) return 0;
  const isBus = type === 'bus', noToll = NO_TOLL_TYPES.has(type), cfdOn = CITY_SCHED.cfd > 0.35 && !isBus;
  let arr, tot;
  if (isBus) {
    /* TransJakarta: 55% jalur khusus busway + 45% jalan arteri/tol/Bundaran HI/Monas/Tanah Abang (Non-BRT / Metrotrans / Tol Dalam Kota!) */
    if (BUS_E.length && R() < 0.55) { arr = BUS_E; tot = BW; }
    else if (BUS_MIX_E.length) { arr = BUS_MIX_E; tot = BMW; }
    else { arr = DRIVE_E; tot = DW; }
  } else if (type === 'bajaj' || type === 'mikro') {
    /* Identitas Regional: Bajaj & Mikrolet/JakLingko SANGAT kental di Tanah Abang, Cideng, Gambir, Pasar Baru (BUKAN di Tol!) */
    if (TA_NOTOLL_E.length && R() < 0.54) { arr = TA_NOTOLL_E; tot = TAW; }
    else if (HOT_NOTOLL_E.length && R() < 0.36) { arr = HOT_NOTOLL_E; tot = HNTW; }
    else { arr = NO_TOLL_E; tot = NTW; }
  } else if (type === 'moto') {
    /* Motor + Ojol: 100% HARAM masuk tol! Padat di Tanah Abang, Bundaran HI (non-CFD), Monas, dan arteri utama */
    if (TA_NOTOLL_E.length && R() < 0.28) { arr = TA_NOTOLL_E; tot = TAW; }
    else if (HOT_NOTOLL_E.length && R() < 0.52) { arr = HOT_NOTOLL_E; tot = HNTW; }
    else if (preferArtery && ARTERY_NOTOLL_E.length) { arr = ARTERY_NOTOLL_E; tot = ANTW; }
    else { arr = NO_TOLL_E; tot = NTW; }
  } else if (type === 'truck') {
    /* Truk logistik kuat di Tol Dalam Kota, Tol Merak, Tomang & arteri utama */
    if (TOLL_E.length && R() < 0.56) { arr = TOLL_E; tot = TW; }
    else if (ARTERY_E.length) { arr = ARTERY_E; tot = AW; }
    else { arr = DRIVE_E; tot = DW; }
  } else if (type === 'boxvan') {
    /* Mobil box ekspedisi: Tol + Pasar Tanah Abang + arteri */
    if (TOLL_E.length && R() < 0.34) { arr = TOLL_E; tot = TW; }
    else if (TA_NOTOLL_E.length && R() < 0.34) { arr = TA_NOTOLL_E; tot = TAW; }
    else if (HOT_4W_E.length && R() < 0.50) { arr = HOT_4W_E; tot = H4W; }
    else { arr = ARTERY_E.length ? ARTERY_E : DRIVE_E; tot = ARTERY_E.length ? AW : DW; }
  } else if (type === 'taxi') {
    /* Bluebird & Green SM EV & Silverbird: padat di CBD Bundaran HI / Thamrin / Sudirman, Stasiun Gambir / Monas, & Tol */
    if (HI_4W_E.length && R() < 0.44) { arr = HI_4W_E; tot = HIW; }
    else if (MONAS_4W_E.length && R() < 0.24) { arr = MONAS_4W_E; tot = MONW; }
    else if (HOT_4W_E.length && R() < 0.65) { arr = HOT_4W_E; tot = H4W; }
    else { arr = ARTERY_E.length ? ARTERY_E : DRIVE_E; tot = ARTERY_E.length ? AW : DW; }
  } else {
    /* Mobil pribadi & GoCar: konsentrasikan di Tol, Bundaran HI, Monas, Tanah Abang, & arteri agar macet BENAR-BENAR PADAT! */
    if (TOLL_E.length && R() < 0.28) { arr = TOLL_E; tot = TW; }
    else if (HOT_4W_E.length && R() < 0.46) { arr = HOT_4W_E; tot = H4W; }
    else if (preferArtery && ARTERY_E.length) { arr = ARTERY_E; tot = AW; }
    else { arr = DRIVE_E; tot = DW; }
  }
  if (!arr.length) return 0;
  const entArr = isBus ? BUS_ENTRY_E : (noToll ? ENTRY_NOTOLL_E : ENTRY_E);
  const entW = isBus ? BEW : (noToll ? ENTW : EW);
  const usePortal = !fastScrub && !preferArtery && ctx.state.simT > 1 && entArr.length > 0 && R() < 0.25;
  const e = usePortal ? pickEdge(entArr, entW) : pickEdge(arr, tot);
  if (!e || (noToll && e.isToll)) return 0; /* Invarian mutlak: nol motor/bajaj/mikro di tol! */
  if (cfdOn && e.cfdClosed) return 0; /* CFD Minggu Pagi: Thamrin-Sudirman tutup untuk mobil/motor/bajaj/mikro! */
  /* Disiplin lajur realistis: truk & mobil box di lajur kiri/lambat (lane 0), mobil/taksi condong lajur cepat! */
  let lane = Math.floor(R() * e.lanes.length);
  if (e.lanes.length >= 2) {
    if ((type === 'truck' || type === 'boxvan' || type === 'bajaj' || type === 'mikro') && R() < 0.82) lane = 0;
    else if ((type === 'car' || type === 'taxi') && e.isToll && R() < 0.68) lane = e.lanes.length - 1;
  }
  const s0 = usePortal ? -6 : R() * e.pl.L, L = e.veh[lane];
  const minSp = type === 'moto' ? 2.8 : type === 'bus' ? 20 : type === 'truck' ? 12.0 : type === 'boxvan' ? 7.6 : 5.8;
  /* Konvoi / Platoon Spawning di hotspot & tol: bangun antrean 2-4 kendaraan rapat bumper-to-bumper agar macet TERLIHAT PADAT NYATA! */
  const rawConvoy = (!usePortal && (e.hotM >= 2.2 || e.isToll) && (type === 'car' || type === 'taxi' || type === 'moto'))
    ? (type === 'moto' ? (2 + Math.floor(R() * 4)) : (CITY_SCHED.rush > 0.35 || e.hotM >= 5.0 ? (2 + Math.floor(R() * 3)) : 1))
    : 1;
  const convoyN = Math.min(rawConvoy, maxCount);
  const palCols = PAL_COL[type];
  let spawned = 0;
  for (let c = 0; c < convoyN; c++) {
    const s = s0 - c * (minSp + rr(0.4, 2.0));
    if (s < (usePortal ? -12 : 2) || s > e.pl.L - 2) continue;
    let blocked = false;
    for (let li = 0; li < L.length; li++) { if (Math.abs(L[li].s - s) < minSp) { blocked = true; break; } }
    if (blocked) continue;
    if (!usePortal && ctx.state.simT > 1 && VIEW.ok) { e.pl.atInto(s, _trAt); if (inView(_trAt[0], _trAt[1], fastScrub ? 18 : 60)) continue; }
    const P = VT[type], isOjol = type === 'moto' && R() < 0.44;
    const baseCol = isOjol ? OJOL_COL[Math.floor(R() * OJOL_COL.length)] : palCols[Math.floor(R() * palCols.length)];
    const rainCol = type === 'moto' ? (isOjol ? OJOL_RAIN_COL : RAINCOAT_COL[Math.floor(R() * RAINCOAT_COL.length)]) : null;
    const v = { type, e, lane, s, v: P.v0 * rr(0.45, 0.85), v0: P.v0 * rr(0.86, 1.14), lat: type === 'moto' ? rr(-1, 1) * Math.max(0, e.lw / 2 - 0.6) : 0, col: baseCol, baseCol, rainCol, isOjol, brake: 0, sc: 1, acc: 0, yaw: null, pit: 0, pv: 0, rol: 0, rv: 0, pauseT: 0, pauseCd: rr(6, 22), servedE: -1, servedS: -1 };
    if (type === 'moto') { v.split = R() < 0.72; v.latK = v.split ? (R() < 0.5 ? -1 : 1) : rr(-0.4, 0.4); v.lat = motoLat(v); } /* 72% motor menyelip di garis lajur! */
    v.nx = chooseNext(v); L.push(v); VEH.push(v);
    spawned++;
  }
  return spawned;
}
function motoLat(v) { return v.split ? Math.sign(v.latK) * Math.max(0, v.e.lw / 2 - 0.15) : v.latK * Math.max(0, v.e.lw / 2 - 0.6); }
function chooseNext(v) {
  const isBus = v.type === 'bus', cfdOn = CITY_SCHED.cfd > 0.35 && !isBus, noToll = NO_TOLL_TYPES.has(v.type);
  const outs = v.e.out;
  if (!outs.length) {
    const ut = v.e.uTurn;
    return (ut && (isBus || (!ut.bus && (!noToll || !ut.isToll)))) ? ut : null;
  }
  v.e.pl.atInto(v.e.pl.L - 0.5, _trAt);
  const tx = _trAt[2], tz = _trAt[3];
  let best = null, bestTier = -1, bestScore = -1e9;
  for (let i = 0; i < outs.length; i++) {
    const o = outs[i];
    /* TransJakarta BOLEH keluar jalur busway masuk ke jalan arteri/tol umum (tidak terputus/hilang!); kendaraan lain tetap hindari jalur busway */
    if (isBus ? !(o.bus || o.isArtery || o.isToll) : (o.bus || (noToll && o.isToll))) continue;
    const tier = (cfdOn && !o.cfdClosed ? 2 : 0) + (o.canLoop ? 1 : 0);
    if (tier < bestTier) continue;
    o.pl.atInto(0.5, _trAt2);
    const sc = (tx * _trAt2[2] + tz * _trAt2[3]) + (isBus && o.bus ? 1.8 : 0) + R() * 1.15;
    if (tier > bestTier || sc > bestScore) { bestTier = tier; bestScore = sc; best = o; }
  }
  if (!best) {
    const ut = v.e.uTurn;
    return (ut && (isBus || (!ut.bus && (!noToll || !ut.isToll)))) ? ut : null;
  }
  return best;
}
const idm = (v, gap, dv, P, v0) => { const ss = P.s0 + Math.max(0, v * P.T + v * dv / (2 * Math.sqrt(P.a * P.b))); return P.a * (1 - Math.pow(v / v0, 4) - (ss / Math.max(gap, 0.2)) ** 2); };
ctx.state.simT = 0;
/* Kuota adil per jenis kendaraan: bus, bajaj, mikro, taksi terisi penuh sebelum mobil/motor, bebas kelaparan cap 14k! */
for (const t of BOOT_TYPES) {
  const target = Math.ceil(CFG.traffic[t] * 1.35);
  let made = 0, tries = 0;
  while (made < target && tries < target * 2 && VEH.length < 14000) {
    tries++;
    made += spawn(t, false, false, target - made);
  }
}
/* culling manual untuk instance dinamis: Ortho (kotak terorientasi cepat) + Perspektif (THREE.Frustum + jarak maks -> nol upload 100% kendaraan & pohon di belakang kamera!) */
const VIEW = { cx: 0, cz: 0, rx: 1, rz: 1, sx: 0, sz: 1, ok: false, persp: false, maxD: 2200, camX: 0, camZ: 0 };
const _cFrust = new THREE.Frustum(), _cPM = new THREE.Matrix4(), _cSph = new THREE.Sphere(new THREE.Vector3(), 20);
function updView() {
  const { CAM, PITCH, viewH } = ctx;
  const vh = viewH(CAM.cur.zoom), y = CAM.cur.yaw;
  VIEW.cx = CAM.cur.x; VIEW.cz = CAM.cur.z; VIEW.sx = Math.sin(y); VIEW.sz = Math.cos(y);
  if (ctx.state.cam === ortho) {
    VIEW.rx = vh * Math.max(1, innerWidth) / Math.max(1, innerHeight) * 0.5 + 40; VIEW.rz = vh * 0.5 / Math.sin(PITCH) + 60;
    VIEW.persp = false; VIEW.ok = true;
  } else {
    ctx.state.cam.updateMatrixWorld();
    _cPM.multiplyMatrices(ctx.state.cam.projectionMatrix, ctx.state.cam.matrixWorldInverse);
    _cFrust.setFromProjectionMatrix(_cPM, ctx.state.cam.coordinateSystem, ctx.state.cam.reversedDepth);
    VIEW.camX = ctx.state.cam.position.x; VIEW.camZ = ctx.state.cam.position.z;
    VIEW.maxD = Math.min(2800, vh * 2.4 + 480);
    VIEW.persp = true; VIEW.ok = true;
  }
}
const inView = (x, z, pad = 0) => {
  if (!VIEW.ok) return true;
  if (VIEW.persp) {
    const dx = x - VIEW.camX, dz = z - VIEW.camZ, lim = VIEW.maxD + pad;
    if (dx * dx + dz * dz > lim * lim) return false;
    _cSph.center.set(x, 8, z); _cSph.radius = 22 + pad;
    return _cFrust.intersectsSphere(_cSph);
  }
  const dx = x - VIEW.cx, dz = z - VIEW.cz, f = dx * VIEW.sx + dz * VIEW.sz, l = dx * VIEW.sz - dz * VIEW.sx;
  return Math.abs(l) < VIEW.rx + pad && f < VIEW.rz + pad + 40 && f > -VIEW.rz - pad - 260;
}; /* sisi jauh (atas layar) diberi margin lebih: gedung tinggi */
const _trCounts = { car: 0, taxi: 0, boxvan: 0, truck: 0, moto: 0, bus: 0, busR: 0, bajaj: 0, mikro: 0 }, _trM = new THREE.Matrix4(), _trQ = new THREE.Quaternion(), _trY = new THREE.Vector3(0, 1, 0), _trP = new THREE.Vector3(), _trS = new THREE.Vector3();
function stepTraffic(dt) {
  const { CAM, ENV } = ctx;
  /* Volume Jakarta sesuai CITY_SCHED (reaktif 100% saat geser jam manual TANPA perlu klik LIVE!):
     Tol, Bundaran HI (kecuali CFD), Monas & Tanah Abang SELALU hidup; truk logistik justru makin ramai di malam/dini hari! */
  if (CITY_SCHED.scrubBurst > 0) CITY_SCHED.scrubBurst = Math.max(0, CITY_SCHED.scrubBurst - dt);
  const cRush = CITY_SCHED.rush, cMid = CITY_SCHED.midday, cNight = CITY_SCHED.nightPKL, cLate = CITY_SCHED.lateNight, cCfd = CITY_SCHED.cfd, cJam = CITY_SCHED.jamK;
  const carMul   = THREE.MathUtils.clamp(0.64 + cRush * 0.36 - cMid * 0.04 - cLate * 0.36 - cCfd * 0.14, 0.24, 1.0);
  const taxiMul  = THREE.MathUtils.clamp(0.68 + cRush * 0.32 + cNight * 0.12 - cLate * 0.34 - cCfd * 0.18, 0.28, 1.0);
  const boxMul   = THREE.MathUtils.clamp(0.68 + cMid * 0.22 + cRush * 0.14 - cLate * 0.20, 0.38, 1.0);
  const truckMul = THREE.MathUtils.clamp(0.54 + cLate * 0.42 + cNight * 0.28 + cMid * 0.12 - cRush * 0.10, 0.40, 1.0);
  const motoMul  = THREE.MathUtils.clamp(0.68 + cRush * 0.32 + cNight * 0.16 - cLate * 0.42 - cCfd * 0.16, 0.26, 1.0);
  const busMul   = THREE.MathUtils.clamp(0.64 + cRush * 0.36 - cLate * 0.42, 0.26, 1.0);
  _trWant.car = Math.round(CFG.traffic.car * carMul);
  _trWant.taxi = Math.round(CFG.traffic.taxi * taxiMul);
  _trWant.boxvan = Math.round(CFG.traffic.boxvan * boxMul);
  _trWant.truck = Math.round(CFG.traffic.truck * truckMul);
  _trWant.moto = Math.round(CFG.traffic.moto * motoMul);
  _trWant.bus = Math.round(CFG.traffic.bus * busMul);
  _trWant.bajaj = Math.round(CFG.traffic.bajaj * (0.58 + cRush * 0.42 - cLate * 0.35));
  _trWant.mikro = Math.round(CFG.traffic.mikro * (0.58 + cRush * 0.42 - cLate * 0.35));
  _trHave.car = _trHave.taxi = _trHave.boxvan = _trHave.truck = _trHave.moto = _trHave.bus = _trHave.bajaj = _trHave.mikro = 0;
  const want = _trWant, have = _trHave;
  for (let i = 0; i < VEH.length; i++) have[VEH[i].type]++;
  const fastS = CITY_SCHED.scrubBurst > 0;
  const maxAdd = fastS ? 115 : 42;
  for (let ti = 0; ti < VEH_TYPES.length; ti++) {
    const t = VEH_TYPES[ti], need = want[t] - have[t];
    if (need > 0 && VEH.length < 14000) {
      let budget = Math.min(maxAdd, need), tries = 0;
      while (budget > 0 && tries < maxAdd && VEH.length < 14000) {
        tries++;
        const added = spawn(t, t !== 'bus' && (cRush > 0.30 || R() < 0.78), fastS, budget);
        budget -= added;
        have[t] += added;
      }
    }
  }
  /* Saat user geser jam dari macet -> dini hari/siang, pangkas kelebihan kendaraan DI LUAR LAYAR agar kepadatan langsung berubah nyata! */
  let nTrim = 0, maxTrim = fastS ? 95 : 24;
  for (let i = VEH.length - 1; i >= 0 && nTrim < maxTrim; i--) {
    const v = VEH[i];
    if (have[v.type] > want[v.type] + 6) {
      plAtExtInto(v.e.lanes[v.lane], v.s, _trAt);
      if (!inView(_trAt[0], _trAt[1], 45)) {
        _rmSwap(v.e.veh[v.lane], v);
        const last = VEH.length - 1; if (i !== last) VEH[i] = VEH[last]; VEH.pop();
        have[v.type]--; nTrim++;
      }
    }
  }
  const wetGlobal = U.uWet.value, hasAnyRain = (ENV.anyRain || 0) > 0.02;
  const offTick = (ctx.state.frame & 3) === 0; /* Kendaraan di luar layar disimulasi 15 Hz (dt*4) -> potong beban CPU stepTraffic hingga 70% tanpa 1% pun beda visual! */
  for (let ei = 0; ei < EDGES.length; ei++) {
    const e = EDGES[ei];
    let hasVeh = false; for (let li = 0; li < e.veh.length; li++) if (e.veh[li].length) { hasVeh = true; break; }
    if (!hasVeh) continue;
    const pMid = e.pl.p[e.pl.p.length >> 1];
    const eVis = inView(pMid[0], pMid[1], 140);
    if (!eVis && !offTick) continue;
    const eDt = eVis ? dt : dt * 4;
    for (let li = 0; li < e.veh.length; li++) {
      const laneArr = e.veh[li];
      for (let a = 1; a < laneArr.length; a++) {
        const cur = laneArr[a], cs = cur.s;
        let b = a - 1;
        while (b >= 0 && laneArr[b].s > cs) { laneArr[b + 1] = laneArr[b]; b--; }
        laneArr[b + 1] = cur;
      }
    }
    /* Hotspot abadi Jakarta (Tol Dalam Kota, Tol Merak, Bundaran HI, Tanah Abang, Lingkar Monas, Tomang):
       tetap punya kepadatan & gelombang merayap kapan pun (bukan hanya jam sibuk!), kecuali koridor Thamrin saat CFD */
    const hotBoost = e.hotM >= 2.2 ? THREE.MathUtils.clamp((e.hotM - 1.8) * 0.16, 0, 0.58) : 0;
    const jamBase = e.bus ? cJam * 0.30 : Math.min(1.0, (e.isArtery ? cJam : cJam * 0.42) + hotBoost * (1 - cLate * 0.72));
    const isCfdBlock = cCfd > 0.35 && e.cfdClosed;
    for (let li = 0; li < e.veh.length; li++) { const L = e.veh[li];
      const lanePacked = L.length >= 3;
      for (let i = 0; i < L.length; i++) { const me = L[i], P = VT[me.type];
        let gap = 1e4, dv = 0;
        /* pemimpin: motor penyelip melewati antrean mobil macet dengan laju +2.8..4.5 m/s di garis lajur! */
        let ld = null, capV = me.v0;
        /* Disiplin kecepatan lajur tol: lajur kanan/cepat +22% lebih kencang, truk/boxvan di lajur kiri */
        if (e.isToll && e.lanes.length >= 2 && li === e.lanes.length - 1 && me.type !== 'truck' && me.type !== 'boxvan') capV *= 1.22;
        for (let j = i + 1; j < L.length && j < i + 9; j++) { const o = L[j]; if (me.split) { if (o.split && o.latK * me.latK > 0) { ld = o; break; } if (!o.split && o.s - me.s < 18) capV = Math.min(capV, o.v + (cJam > 0.5 ? 2.8 : 4.5)); } else if (!o.split) { ld = o; break; } }
        if (ld) { gap = ld.s - me.s - VT[ld.type].len; dv = me.v - ld.v; }
        else if (me.nx) { const nl = me.nx.veh[Math.min(li, me.nx.veh.length - 1)]; if (nl.length) { const ld = nl[0]; gap = e.pl.L - me.s + ld.s - VT[ld.type].len; dv = me.v - ld.v; } }
        if (e.light) { const st = sigState(e.light.sig, e.light.grp); if (st !== 'g') { const g2 = e.pl.L - (me.split ? 1.0 : 2.6) - me.s; if (g2 > -0.5 && g2 < gap && (st === 'r' || g2 > me.v * 1.2)) { gap = Math.max(0.1, g2); dv = me.v; } } }
        if (me.nx && me.e.uTurn && me.nx === me.e.uTurn && e.pl.L - me.s < 16) capV = Math.min(capV, 4.2);
        if (me.type === 'bus' && e.stops) { if (me.dwell > 0) { me.dwell -= eDt; gap = 0.05; dv = me.v; if (me.dwell <= 0) { me.servedE = e.i; me.servedS = me.stopS; } }
          else for (let si = 0; si < e.stops.length; si++) { const s = e.stops[si]; if ((me.servedE === e.i && me.servedS === s) || s < me.s - 0.5) continue; const g4 = s - me.s; if (g4 < gap) { gap = Math.max(0.05, g4); dv = me.v; } if (g4 < 1.2 && me.v < 0.4) { me.dwell = 6 + cRush * 4; me.stopS = s; } break; } }
        /* INTERAKSI REGIONAL JAKARTA (bukan robot seragam!):
           1) Tanah Abang: bajaj & mikrolet ngetem di lajur pinggir -> antrean di belakang ngerem, motor nyelip!
           2) Bundaran HI / GI / PI / Sarinah: taksi Bluebird/Green SM & mobil drop-off singkat di lajur pinggir!
           3) Monas / Pasar / CBD: beri jalan singkat saat pejalan kaki menyeberang di dekat simpang! */
        if (!e.isToll && !isCfdBlock) {
          if (me.pauseT > 0) {
            me.pauseT -= eDt;
            gap = Math.min(gap, 0.35); dv = me.v;
          } else {
            me.pauseCd = (me.pauseCd || 10) - eDt;
            if (me.pauseCd <= 0 && me.s > 8 && me.s < e.pl.L - 10) {
              const isNgetem = e.zone === 'ta' && li === 0 && (me.type === 'bajaj' || me.type === 'mikro') && R() < 0.32;
              const isDropoff = e.zone === 'hi' && li === 0 && (me.type === 'taxi' || me.type === 'car') && R() < 0.14;
              const isPedYield = (e.zone === 'ta' || e.zone === 'hi' || e.zone === 'monas') && !me.split && me.s > e.pl.L * 0.72 && R() < 0.08;
              if (isNgetem) { me.pauseT = rr(2.6, 4.8); me.pauseCd = rr(14, 28); }
              else if (isDropoff) { me.pauseT = rr(2.0, 3.6); me.pauseCd = rr(18, 34); }
              else if (isPedYield) { me.pauseT = rr(1.3, 2.3); me.pauseCd = rr(16, 30); }
              else me.pauseCd = rr(8, 18);
            }
          }
        }
        /* GELOMBANG KEMACETAN BERBASIS KEPADATAN NYATA:
           Hanya melambat/stop-and-go saat lajur MEMANG PADAT (lanePacked atau gap < 22 m)!
           Di jalan lengang kendaraan tetap melaju mulus menuju antrean -> NOL kejadian 2-3 mobil berhenti aneh di jalan kosong! */
        if (jamBase > 0.18 && !isCfdBlock && (lanePacked || gap < 22)) {
          const densK = lanePacked ? 1.0 : THREE.MathUtils.clamp((22 - gap) / 14, 0.25, 1.0);
          const wave = 0.5 + 0.5 * Math.sin(ctx.state.simT * 0.32 + e.i * 0.87 + me.s * 0.026);
          const crawl = me.type === 'moto' ? (0.40 + 0.42 * wave) : (0.14 + 0.44 * wave);
          capV *= THREE.MathUtils.lerp(1.0, crawl, jamBase * densK);
          if (cRush > 0.55 && lanePacked && gap < 9 && !me.split && wave < 0.20) capV = Math.min(capV, 0.55);
        }
        /* Reaksi cuaca lokal: HANYA cek rainAtSafe jika sedang ada hujan aktif (0 alokasi saat Cerah!) */
        let locR = 0;
        if (hasAnyRain && eVis) {
          e.pl.atInto(Math.max(0, Math.min(e.pl.L, me.s)), _trAt);
          locR = rainAtSafe(_trAt[0], _trAt[1]);
        }
        me.locR = locR;
        const wetSlow = Math.max(locR, wetGlobal * 0.65);
        if (wetSlow > 0.18) capV *= (1 - 0.28 * Math.min(1, wetSlow));
        if (isCfdBlock && me.type !== 'bus') capV = 15.0; /* segera kosongkan koridor Thamrin-Sudirman saat CFD aktif */
        const a = Math.max(-2.5 * P.b, idm(me.v, gap, dv, P, Math.max(0.4, capV)));
        me.brake += ((a < -0.35 || (jamBase > 0.5 && me.v < 1.8) ? 1 : 0) - me.brake) * Math.min(1, eDt * 8);
        me.acc = me.v <= 0 && a < 0 ? 0 : a; me.v = Math.max(0, me.v + a * eDt); me.s += me.v * eDt;
        me.sc = 1;
      } }
  }
  // pindah ruas / keluar mulus menembus tepi slab (dipotong SLAB_CLIP -> NOL menciut di tengah jalan!)
  for (let i = VEH.length - 1; i >= 0; i--) { const v = VEH[i];
    if (cCfd > 0.55 && v.type !== 'bus' && v.e.cfdClosed) {
      plAtExtInto(v.e.lanes[v.lane], v.s, _trAt);
      if (!inView(_trAt[0], _trAt[1], 40) || v.s >= v.e.pl.L - 2) { _rmSwap(v.e.veh[v.lane], v); const last = VEH.length - 1; if (i !== last) VEH[i] = VEH[last]; VEH.pop(); continue; }
    }
    if (v.s >= v.e.pl.L) {
      if (!v.nx) {
        plAtExtInto(v.e.lanes[v.lane], v.s, _trAt);
        const pastSlab = _trAt[0] < SX0 - 16 || _trAt[0] > SX1 + 16 || _trAt[1] < SZ0 - 16 || _trAt[1] > SZ1 + 16;
        if (pastSlab || v.s >= v.e.pl.L + 26) { _rmSwap(v.e.veh[v.lane], v); const last = VEH.length - 1; if (i !== last) VEH[i] = VEH[last]; VEH.pop(); }
        continue;
      }
      _rmSwap(v.e.veh[v.lane], v);
      v.s -= v.e.pl.L; v.e = v.nx; v.lane = Math.min(v.lane, v.e.lanes.length - 1); if (v.type === 'moto') v.lat = motoLat(v); v.jump = 1; v.e.veh[v.lane].push(v); v.nx = chooseNext(v); } }
  const writeReal = U.uCel.value <= 0.35;
  const beamsOn = U.uNight.value > 0.02 || (ENV.anyRain || 0) > 0.20 || (U.uWet.value > 0.25 && U.uOvercast.value > 0.25), trailsOn = U.uCel.value > 0.02;
  const sprayOn = writeReal && (wetGlobal > 0.22 || U.uRainOn.value > 0.08);
  let nb = 0, nt = 0, nsp = 0;
  _trCounts.car = _trCounts.taxi = _trCounts.boxvan = _trCounts.truck = _trCounts.moto = _trCounts.bus = _trCounts.busR = _trCounts.bajaj = _trCounts.mikro = 0;
  const counts = _trCounts, M = _trM, Q = _trQ, Y = _trY, Pv = _trP, S = _trS;
  const near = CAM.cur.zoom > 1.2 && dt > 0; /* dinamika bodi hanya terlihat dari dekat */
  if (writeReal) {
    for (let i = 0; i < VMESH_KEYS.length; i++) {
      const m = VMESH[VMESH_KEYS[i]], ud = m.userData;
      if (ud.geoLo) { const g = CAM.cur.zoom < 2.2 ? ud.geoLo : ud.geoHi; if (m.geometry !== g) m.geometry = g; }
    }
  }
  for (let vi = 0; vi < VEH.length; vi++) {
    const v = VEH[vi];
    plAtExtInto(v.e.lanes[v.lane], v.s, _trAt);
    const x = _trAt[0], z = _trAt[1], tx = _trAt[2], tz = _trAt[3];
    if (!inView(x, z, 65)) { v.yaw = null; v.hasRp = false; v.ry = null; v.ox = v.oz = 0; v.jump = 0; continue; }
    const yaw = Math.atan2(-tz, tx);
    /* pindah ruas: ujung lajur lama & awal lajur baru tidak bertemu (offset lajur beda, sudut simpang) -> dulu posisi & arah MELOMPAT di tiap simpang.
       Selisih posisi saat pindah disimpan sebagai offset yang meluruh menurut jarak tempuh, arah diputar bertahap -> kendaraan membelok dalam busur */
    let px = x + tz * v.lat, pz = z - tx * v.lat;
    if (v.jump && v.hasRp) { v.ox = (v.ox || 0) + v.rpx - (px + (v.ox || 0)); v.oz = (v.oz || 0) + v.rpz - (pz + (v.oz || 0)); if (Math.hypot(v.ox, v.oz) > 22) v.ox = v.oz = 0; } v.jump = 0;
    if (v.ox || v.oz) { const kd = Math.exp(-(v.v * 0.28 + 0.35) * dt); v.ox *= kd; v.oz *= kd; if (Math.abs(v.ox) + Math.abs(v.oz) < 0.01) v.ox = v.oz = 0; px += v.ox; pz += v.oz; }
    v.rpx = px; v.rpz = pz; v.hasRp = true;
    if (v.ry == null) v.ry = yaw; else { let dy = yaw - v.ry; dy -= Math.round(dy / 6.2832) * 6.2832; v.ry += dy * Math.min(1, dt * (2.2 + v.v * 0.55)); }
    /* gerak sekunder: pegas teredam per kendaraan. Pitch dari akselerasi (rem = hidung menukik, gas = jongkok belakang),
       roll dari laju belok × kecepatan (mobil/bus oleng keluar, motor miring ke dalam). Inersia pegas = bodi tidak kaku menempel ke jalur */
    if (near) { let yr = 0; if (v.yaw !== null) { let d = yaw - v.yaw; d -= Math.round(d / 6.2832) * 6.2832; yr = THREE.MathUtils.clamp(d / dt, -1.5, 1.5); } v.yaw = yaw;
      const moto = v.type === 'moto', pT = THREE.MathUtils.clamp(-v.acc * (moto ? 0.006 : v.type === 'bus' ? 0.008 : 0.016), -0.05, 0.05), rT = THREE.MathUtils.clamp(yr * v.v * (moto ? -0.09 : 0.012), moto ? -0.5 : -0.06, moto ? 0.5 : 0.06);
      const kS = moto ? 40 : 22, kD = moto ? 11 : 6.5; v.pv += (kS * (pT - v.pit) - kD * v.pv) * dt; v.pit += v.pv * dt; v.rv += (kS * (rT - v.rol) - kD * v.rv) * dt; v.rol += v.rv * dt; }
    const needTrail = trailsOn && v.v > 2.0 && nt < BEAM_MAX;
    const needBeam = beamsOn && nb < BEAM_MAX;
    if (!writeReal && !needBeam && !needTrail) continue;
    const im = VMESH[v.type];
    let k = -1;
    if (writeReal) {
      if (counts[v.type] >= im.instanceMatrix.count) continue;
      k = counts[v.type]++;
    }
    const sClamp = Math.max(0, Math.min(v.e.pl.L, v.s));
    const roadSlope = v.e.rd.yfn ? THREE.MathUtils.clamp(Math.atan2(v.e.yat(Math.min(v.e.pl.L, sClamp + 1.5)) - v.e.yat(Math.max(0, sClamp - 1.5)), 3.0), -0.22, 0.22) : 0;
    _qa.setFromAxisAngle(Y, v.ry); _qb.setFromAxisAngle(_zA, v.pit + roadSlope); _qc.setFromAxisAngle(_xA, v.rol); Q.copy(_qa).multiply(_qb).multiply(_qc);
    const fy = v.e.yat(sClamp);
    const vLocR = (hasAnyRain && (writeReal || needBeam)) ? rainAtSafe(px, pz) : 0;
    if (writeReal) {
      Pv.set(px, fy, pz); S.setScalar(1);
      const drawCol = (v.type === 'moto' && vLocR > 0.16 && v.rainCol) ? v.rainCol : v.col;
      M.compose(Pv, Q, S); im.setMatrixAt(k, M); im.setColorAt(k, drawCol); im.geometry.attributes.aBrake.array[k] = v.brake;
    }
    let tailX = px, tailY = fy, tailZ = pz, tailTx = tx, tailTz = tz;
    if (v.type === 'bus') { /* badan belakang: titik sambungan 4,95 m di belakang pusat depan, pusat belakang 4,6 m lagi di lintasan */
      const L = v.e.lanes[v.lane], s2 = v.s - 9.8;
      plAtExtInto(L, s2, _trAt2);
      const rx = _trAt2[0], rz = _trAt2[1], rtx = _trAt2[2], rtz = _trAt2[3];
      const ry2 = v.e.yat(Math.max(0, Math.min(v.e.pl.L, s2)));
      if (writeReal && counts.busR < VMESH.busR.instanceMatrix.count) {
        const kr = counts.busR++, imR = VMESH.busR;
        _qa.setFromAxisAngle(Y, Math.atan2(-rtz, rtx)); _qa.multiply(_qb); Pv.set(rx, ry2, rz); S.setScalar(1); M.compose(Pv, _qa, S); imR.setMatrixAt(kr, M); imR.setColorAt(kr, v.col); imR.geometry.attributes.aBrake.array[kr] = v.brake;
      }
      tailX = rx; tailY = ry2; tailZ = rz; tailTx = rtx; tailTz = rtz; }
    if (sprayOn && nsp < SPRAY_MAX && v.type !== 'moto' && v.v > 3.0 && (vLocR > 0.14 || wetGlobal > 0.30)) {
      const spLen = THREE.MathUtils.clamp(v.v * 0.62, 2.2, 7.2);
      const spWid = (v.type === 'bus' || v.type === 'truck') ? 2.9 : v.type === 'boxvan' ? 2.3 : 2.1;
      const spOff = v.type === 'bus' ? 4.4 : v.type === 'truck' ? 4.0 : v.type === 'boxvan' ? 2.5 : 2.0;
      _qa.setFromAxisAngle(Y, Math.atan2(-tailTz, tailTx));
      BP.set(tailX - tailTx * (spOff + spLen * 0.45), tailY + 0.34, tailZ - tailTz * (spOff + spLen * 0.45));
      BS.set(spLen, 1, spWid); BM.compose(BP, _qa, BS); sprayMesh.setMatrixAt(nsp++, BM);
    }
    if (needBeam && (U.uNight.value > 0.02 || vLocR > 0.16 || (U.uWet.value > 0.25 && U.uOvercast.value > 0.25))) {
      const fTx = Math.cos(v.ry), fTz = -Math.sin(v.ry);
      const isHeavy = v.type === 'bus' || v.type === 'truck';
      const bLen = (isHeavy ? 21 : v.type === 'moto' ? 11.5 : 17.5);
      const bWid = (isHeavy ? 7.6 : v.type === 'moto' ? 3.8 : 6.6);
      const hOff = (v.type === 'bus' ? 4.8 : v.type === 'truck' ? 3.6 : v.type === 'boxvan' ? 2.4 : v.type === 'moto' ? 0.9 : 2.1);
      BP.set(px + fTx * (hOff + bLen * 0.5), fy + 0.08, pz + fTz * (hOff + bLen * 0.5)); BS.set(bLen, 1, bWid); BM.compose(BP, Q, BS); headBeams.setMatrixAt(nb, BM);
      const tOff = (v.type === 'bus' ? 4.6 : v.type === 'truck' ? 3.9 : v.type === 'boxvan' ? 2.5 : v.type === 'moto' ? 0.9 : 2.1);
      const tLen = (isHeavy ? 6.2 : v.type === 'moto' ? 3.8 : 5.2) * (1 + v.brake * 0.65 + U.uWet.value * 0.55);
      const tWid = (isHeavy ? 3.8 : v.type === 'moto' ? 2.1 : 3.2) * (1 + v.brake * 0.35);
      _qa.setFromAxisAngle(Y, Math.atan2(-tailTz, tailTx)); _qa.multiply(_qb);
      BP.set(tailX - tailTx * (tOff + tLen * 0.5), tailY + 0.07, tailZ - tailTz * (tOff + tLen * 0.5)); BS.set(tLen, 1, tWid); BM.compose(BP, _qa, BS); tailBeams.setMatrixAt(nb, BM);
      tailBrakeAttr.array[nb++] = v.brake;
    }
    if (needTrail) {
      const tLen = Math.min(18, Math.max(3.0, v.v * (U.uNight.value > 0.35 ? 1.45 : 1.05)));
      const tWid = ((v.type === 'bus' || v.type === 'truck') ? 2.4 : v.type === 'moto' ? 0.85 : 1.65);
      const hOff = (v.type === 'bus' ? 5.2 : v.type === 'truck' ? 4.0 : v.type === 'boxvan' ? 2.5 : v.type === 'moto' ? 1.0 : 2.2);
      BP.set(tailX - tailTx * (hOff + tLen * 0.5), tailY + (v.type === 'moto' ? 0.55 : 0.72), tailZ - tailTz * (hOff + tLen * 0.5));
      BS.set(tLen, 1, tWid); BM.compose(BP, Q, BS); animeTrails.setMatrixAt(nt++, BM);
    } }
  const bCnt = beamsOn ? nb : 0;
  headBeams.count = tailBeams.count = bCnt;
  headBeams.visible = tailBeams.visible = bCnt > 0;
  if (bCnt > 0) { _uploadRange(headBeams.instanceMatrix, bCnt); _uploadRange(tailBeams.instanceMatrix, bCnt); _uploadRange(tailBrakeAttr, bCnt); }
  sprayMesh.visible = sprayOn && nsp > 0; sprayMesh.count = sprayOn ? nsp : 0; if (sprayMesh.visible) _uploadRange(sprayMesh.instanceMatrix, nsp);
  animeTrails.visible = trailsOn && nt > 0; animeTrails.count = trailsOn ? nt : 0; if (animeTrails.visible) _uploadRange(animeTrails.instanceMatrix, nt);
  if (writeReal) {
    for (let i = 0; i < VMESH_KEYS.length; i++) {
      const t = VMESH_KEYS[i], im = VMESH[t], c = counts[t] || 0;
      im.count = c;
      if (c > 0) {
        _uploadRange(im.instanceMatrix, c);
        if (im.instanceColor) _uploadRange(im.instanceColor, c);
        _uploadRange(im.geometry.attributes.aBrake, c);
      }
    }
  }
  return VEH.length;
}
// garis henti di depan lampu
{ const Bs = new Buckets(); for (const e of EDGES) { if (!e.light || e.pl.L < 12) continue; const two = !e.r.o, half = two ? e.r.w / 2 : e.r.w, off = two ? e.r.w / 4 : 0;
    const a = e.pl.at(e.pl.L - 3.6), b = e.pl.at(e.pl.L - 3.1); const pl = new PL([[a[0] + a[3] * off, a[1] - a[2] * off], [b[0] + b[3] * off, b[1] - b[2] * off]]);
    Bs.add(chunkKey(a[0], a[1]), ribbon(pl, half - 0.4, e.rd.y0 + 0.07, [half, 1, 0], [pl.L, 0], -1)); }
  Bs.flush(groundMat(11)); }

  Object.assign(ctx, {
    BUS_E, CFD_EDGES, CITY_SCHED, DRIVE, DRIVE_E, OJOL, SIGNALS, SIGP, SLAB_CLIP, VEH, VGEO, VIEW, VMESH, _isThamrinSudirman, _xA, beamGeo, inView, nkey, rainAtSafe, sigState, sprayMesh, stepTraffic, updView, vehMat
  });
}
