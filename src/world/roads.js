import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export async function initRoads(ctx) {
  const {
    Buckets, DX, GB, PICK, PL, Qd, REC, SX0, SX1, SZ0, SZ1, addFeat, buildingMat, chunkKey, colorize, groundAttrs, groundMat, loaderSet, patch, pts2, rep, ribbon, scene, tick0, waterMat
  } = ctx;
loaderSet('Jalan dan trotoar…', 0.26); await tick0();
/* tangga elevasi ketat anti z-fighting (jarak vertikal lebar ≥3-5 cm antar kelas + stagger prima 41 tingkat):
   lahan ≤0,15 < bantaran 0,155 < air 0,175 < trotoar disk 0,205 < trotoar 0,222..0,246 < pejalan kaki 0,265 < gang 0,305..0,32 < lokal 0,355..0,425 < sekunder 0,46..0,48 < arteri 0,515..0,54 < busway 0,585 < zebra cross 0,62+ */
const ROADCLS = { motorway: [0.572, 6, 'Jalan Tol'], motorway_link: [0.552, 5, 'Ramp Jalan Tol'], trunk: [0.532, 6, 'Jalan arteri utama'], trunk_link: [0.510, 5, 'Penghubung arteri'], primary: [0.488, 6, 'Jalan arteri'], primary_link: [0.466, 5, 'Penghubung arteri'], secondary: [0.444, 5, 'Jalan kolektor'], secondary_link: [0.422, 5, 'Penghubung kolektor'], tertiary: [0.400, 4, 'Jalan lokal'], tertiary_link: [0.380, 4, 'Penghubung lokal'],
  residential: [0.360, 3, 'Jalan permukiman'], unclassified: [0.340, 3, 'Jalan lingkungan'], living_street: [0.320, 2, 'Gang / jalan lingkungan'], service: [0.302, 2, 'Jalan akses'], busway: [0.592, 5, 'Jalur TransJakarta'],
  pedestrian: [0.286, 0, 'Area pejalan kaki'], cycleway: [0.278, 0, 'Jalur sepeda'], steps: [0.270, 0, 'Tangga'], footway: [0.262, 0, 'Jalur pejalan kaki'], path: [0.252, 0, 'Jalan setapak'] };
const SIDEWALK = new Set(['primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'primary_link', 'secondary_link']);
const ROADS = [], LAMPS = [], PIERS = [], JPO_CLEAR = [], KALI_PARAPETS = [], TOMANG_PARAPETS = [], BUSWAY_MCB = [], FLY_DECKS = [], RAMP = 45;
const TOMANG_UP_IDS = new Set(['w762108343', 'w164123508', 'w560008525', 'w164123498']);
const TOMANG_UP_GORE_ID = 'w164123499';
const TOMANG_UP_BUSWAY_ID = 'w722458805';
const TOMANG_UP_DATA = {};
const TOMANG_BRANDED_PIER_IDS = new Set(['w320149214', 'w320149211', 'w560008527']);
/* 3D elevation-aware parallel-flyover detector (per-segment + |ySelf - yOther| < 2.2m!) */
const nearParallelFly3D = (mx, mz, my, selfId) => {
  for (const fs of FLY_DECKS) {
    if (fs.id === selfId) continue;
    const p = fs.pl.p, c = fs.pl.c;
    for (let j = 0; j < p.length - 1; j++) {
      const dx = p[j + 1][0] - p[j][0], dz = p[j + 1][1] - p[j][1], l2 = dx * dx + dz * dz || 1;
      const u = Math.max(0, Math.min(1, ((mx - p[j][0]) * dx + (mz - p[j][1]) * dz) / l2));
      if (Math.hypot(p[j][0] + dx * u - mx, p[j][1] + dz * u - mz) < fs.hw) {
        const yOther = fs.yfn(c[j] + (c[j + 1] - c[j]) * u);
        if (Math.abs(yOther - my) < 2.2) return true;
      }
    }
  }
  return false;
};
/* Seluruh 4 lajur sejajar Jembatan Tomang Raya (2 lajur utama + 2 lajur busway tengah) menyatu sebagai 1 lengkung cembung seamless TANPA pembatas/dinding di tengah! */
const TOMANG_BRIDGE_IDS = new Set(['w28225267', 'w28225269', 'w1239781890', 'w493606858']);
const TOMANG_OUTER_IDS = new Set(['w28225267', 'w28225269']);
/* Jalan Tol Jakarta–Merak (Tomang – Kemanggisan – Kebon Jeruk): lebar seragam 3 lajur/arah + jembatan datar rendah di atas Kali Grogol (BUKAN flyover tinggi 6.5 m!) */
const TOL_MERAK_IDS = new Set(['w406822995', 'w406822996', 'w406822997', 'w406822998', 'w509530221', 'w509530222']);
const TOL_MERAK_BRIDGE_IDS = new Set(['w406822996', 'w406822998']);
/* Harmonisasi lebar Tol Jakarta–Merak & frontage roads Jl. Arjuna Utara (w30177600) + Jl. Arjuna Selatan (w509530226) SEBELUM solver jembatan & trafik! */
for (const r of REC.r) {
  if (TOL_MERAK_IDS.has(r.id)) { r.w = 9.6; r.ln = 3; }
  else if (r.id === 'w30177600' || r.id === 'w509530226') { r.w = 5.6; r.ln = 2; r.o = 0; }
}
/* Endpoint-preserving Chaikin smoothing untuk kurva flyover/ramp mulus (titik awal & akhir 100% terkunci pada simpul topologi!) */
const smoothCurvePts = (pts, k = 0.20) => {
  if (pts.length < 4) return pts;
  const out = [pts[0]];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    if (i > 0) out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]);
    if (i < pts.length - 2) out.push([a[0] + (b[0] - a[0]) * (1 - k), a[1] + (b[1] - a[1]) * (1 - k)]);
  }
  out.push(pts[pts.length - 1]);
  return out;
};
const subdividePL = (pl, step = 8) => {
  const out = [pl.p[0]];
  for (let i = 0; i < pl.p.length - 1; i++) {
    const a = pl.p[i], b = pl.p[i + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = Math.max(1, Math.ceil(d / step));
    for (let k = 1; k <= n; k++) out.push([a[0] + (b[0] - a[0]) * (k / n), a[1] + (b[1] - a[1]) * (k / n)]);
  }
  return new PL(out);
};
const DRIVE_ANY = c => /^(primary|secondary|tertiary|residential|unclassified|busway|trunk|motorway|living_street|service)/.test(c || '');
{
  /* =========================================================================
     GLOBAL GRAPH-BASED DIJKSTRA-SPLINE FLYOVER & BRIDGE ELEVATION SOLVER
     Menjamin 0.000 m patahan tangga / tebing melayang di seluruh 10.481 ruas!
     ========================================================================= */
  /* Klasifikasi & solver topologi graf elevasi (JPO/Kali/Flyover) + indeks jalan permukaan untuk Oprit/Fondasi Beton sebelum simpang */
  const GND_ROAD_SEGS = new Map(), GRS_C = 32;
  const hasCrossRoadUnder = (x, z, tx, tz, hw) => {
    const gx = Math.floor(x / GRS_C), gz = Math.floor(z / GRS_C), lim = hw + 3.8;
    for (let ox = -1; ox <= 1; ox++) for (let oz = -1; oz <= 1; oz++) {
      for (const s of GND_ROAD_SEGS.get((gx + ox) + ',' + (gz + oz)) || []) {
        const dx = s[2] - s[0], dz = s[3] - s[1], l2 = dx * dx + dz * dz || 1, l = Math.sqrt(l2);
        const dot = Math.abs((dx / l) * tx + (dz / l) * tz);
        if (dot > 0.78) continue; /* jalan sejajar di sebelah kanan/kiri bukan jalan melintang di bawah flyover */
        const u = Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / l2));
        if (Math.hypot(s[0] + dx * u - x, s[1] + dz * u - z) < s[4] + lim) return true;
      }
    }
    return false;
  };
  {
    const G = new Map(), C = 30;
    const addSeg = (a, b) => {
      for (let cx = Math.floor(Math.min(a[0], b[0]) / C); cx <= Math.floor(Math.max(a[0], b[0]) / C); cx++)
        for (let cz = Math.floor(Math.min(a[1], b[1]) / C); cz <= Math.floor(Math.max(a[1], b[1]) / C); cz++) {
          const k = cx + ',' + cz; if (!G.has(k)) G.set(k, []); G.get(k).push([a, b]);
        }
    };
    const gndEP = new Map(), epCell = (x, z) => Math.floor(x / 8) + ',' + Math.floor(z / 8);
    const addGndEP = (pt, w) => { const k = epCell(pt[0], pt[1]); if (!gndEP.has(k)) gndEP.set(k, []); gndEP.get(k).push([pt[0], pt[1], w || 0]); };
    const touchesGround = (pt, tol = 1.8) => {
      const gx = Math.floor(pt[0] / 8), gz = Math.floor(pt[1] / 8);
      for (let ox = -1; ox <= 1; ox++) for (let oz = -1; oz <= 1; oz++) {
        for (const q of gndEP.get((gx + ox) + ',' + (gz + oz)) || []) {
          if (Math.hypot(q[0] - pt[0], q[1] - pt[1]) <= tol) return true;
        }
      }
      return false;
    };
    const groundWidthAt = (pt, tol = 2.0) => {
      const gx = Math.floor(pt.x / 8), gz = Math.floor(pt.z / 8);
      let best = 0, bd = tol;
      for (let ox = -1; ox <= 1; ox++) for (let oz = -1; oz <= 1; oz++) {
        for (const q of gndEP.get((gx + ox) + ',' + (gz + oz)) || []) {
          const d = Math.hypot(q[0] - pt.x, q[1] - pt.z);
          if (d <= bd && q[2] > 2) { bd = d; best = q[2]; }
        }
      }
      return best;
    };
    for (const r of REC.r) {
      if (!r.y && (ROADCLS[r.c] || [0, 0])[1] >= 1 && !TOMANG_UP_IDS.has(r.id)) {
        const p = pts2(r.p), hwR = (r.w || 6) * 0.5;
        for (let i = 0; i < p.length - 1; i++) {
          addSeg(p[i], p[i + 1]);
          const seg = [p[i][0], p[i][1], p[i + 1][0], p[i + 1][1], hwR];
          for (let cx = Math.floor((Math.min(p[i][0], p[i + 1][0]) - hwR) / GRS_C); cx <= Math.floor((Math.max(p[i][0], p[i + 1][0]) + hwR) / GRS_C); cx++)
            for (let cz = Math.floor((Math.min(p[i][1], p[i + 1][1]) - hwR) / GRS_C); cz <= Math.floor((Math.max(p[i][1], p[i + 1][1]) + hwR) / GRS_C); cz++) {
              const k = cx + ',' + cz; if (!GND_ROAD_SEGS.has(k)) GND_ROAD_SEGS.set(k, []); GND_ROAD_SEGS.get(k).push(seg);
            }
        }
        addGndEP(p[0], r.w); addGndEP(p[p.length - 1], r.w);
      }
    }
    for (const r of REC.l) if (!r.y) { const p = pts2(r.p); for (let i = 0; i < p.length - 1; i++) addSeg(p[i], p[i + 1]); }
    const X = (a, b, c, d) => { const o = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])); return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0; };
    const plLen = p => { let s = 0; for (let i = 1; i < p.length; i++) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return s; };
    const vehBr = [], footBr = [];
    for (const r of REC.r) {
      if (!r.y) continue;
      const p = pts2(r.p), L = plLen(p);
      let cross = false;
      for (let i = 0; i < p.length - 1 && !cross; i++) {
        const seen = new Set();
        for (let cx = Math.floor(Math.min(p[i][0], p[i + 1][0]) / C); cx <= Math.floor(Math.max(p[i][0], p[i + 1][0]) / C) && !cross; cx++)
          for (let cz = Math.floor(Math.min(p[i][1], p[i + 1][1]) / C); cz <= Math.floor(Math.max(p[i][1], p[i + 1][1]) / C) && !cross; cz++)
            for (const s of G.get(cx + ',' + cz) || []) { if (seen.has(s)) continue; seen.add(s); if (X(p[i], p[i + 1], s[0], s[1])) { cross = true; break; } }
      }
      const foot = (ROADCLS[r.c] || [0, 0])[1] === 0;
      if (TOMANG_BRIDGE_IDS.has(r.id)) {
        r.arch = true; r.y = 5.6; r.bk = 'arch'; r.rl = 0;
        continue;
      }
      if (TOL_MERAK_BRIDGE_IDS.has(r.id)) {
        /* Jembatan Tol Jakarta–Merak melintasi Kali Grogol: jembatan sungai rendah landai 1.65 m (sesuai asli, bebas tanjakan ekstrem!) */
        r.arch = true; r.y = 1.65; r.bk = 'arch'; r.rl = 0;
        continue;
      }
      r._brPts = p; r._brL = L; r._brCross = cross;
      if (foot) footBr.push(r); else vehBr.push(r);
    }
    /* Helper klaster simpul spasial eksak (tol 1.5 m, bebas batas grid!) */
    const buildGraph = (arr, tol = 1.5) => {
      const nodes = [];
      const addNode = pt => {
        for (let i = 0; i < nodes.length; i++) if (Math.hypot(nodes[i].x - pt[0], nodes[i].z - pt[1]) <= tol) return i;
        nodes.push({ x: pt[0], z: pt[1], inc: [] }); return nodes.length - 1;
      };
      arr.forEach((r, idx) => {
        const p = r._brPts;
        r._nA = addNode(p[0]); r._nB = addNode(p[p.length - 1]);
        nodes[r._nA].inc.push({ idx, end: 0, other: r._nB, L: r._brL });
        nodes[r._nB].inc.push({ idx, end: 1, other: r._nA, L: r._brL });
      });
      return nodes;
    };
    /* 1) Promosi komponen JPO pejalan kaki (hilangkan potongan pendek 0.55 m nyantol di ujung JPO 5.6 m!) */
    {
      const fnodes = buildGraph(footBr, 1.5), seen = new Uint8Array(footBr.length);
      for (let i = 0; i < footBr.length; i++) {
        if (seen[i]) continue;
        const comp = [], q = [i]; seen[i] = 1;
        while (q.length) {
          const cur = q.shift(), r = footBr[cur]; comp.push(r);
          for (const ni of [r._nA, r._nB]) for (const adj of fnodes[ni].inc) if (!seen[adj.idx]) { seen[adj.idx] = 1; q.push(adj.idx); }
        }
        const isJpo = comp.some(r => r._brCross || (r.ly || 1) >= 2);
        for (const r of comp) { r.bk = isJpo ? 'jpo' : 'kali'; r.y = isJpo ? 5.6 : 0.55; r.rl = isJpo ? 0 : 10; }
      }
    }
    /* 2) Promosi komponen flyover kendaraan + Multi-Source Dijkstra 3-Tier C1 Smoothstep Solver! */
    {
      const vnodes = buildGraph(vehBr, 1.5), seen = new Uint8Array(vehBr.length);
      const flyComps = [];
      for (let i = 0; i < vehBr.length; i++) {
        if (seen[i]) continue;
        const comp = [], q = [i]; seen[i] = 1;
        while (q.length) {
          const cur = q.shift(), r = vehBr[cur]; comp.push(r);
          for (const ni of [r._nA, r._nB]) for (const adj of vnodes[ni].inc) if (!seen[adj.idx]) { seen[adj.idx] = 1; q.push(adj.idx); }
        }
        const totL = comp.reduce((s, r) => s + r._brL, 0);
        const isFly = comp.some(r => r._brCross || (r.ly || 1) >= 2) && !(comp.length === 1 && totL < 55 && (comp[0].ly || 1) <= 1);
        if (!isFly) {
          for (const r of comp) { r.bk = 'kali'; r.y = 0.55; r.rl = 10; }
        } else {
          const cid = flyComps.length;
          flyComps.push(comp);
          for (const r of comp) { r.bk = 'fly'; r._cid = cid; }
        }
      }
      /* Deteksi flyover-di-atas-flyover (lyU > lyV) agar Simpang Tomang 3-tier clearance 100% lega & Grogol tetap datar! */
      const flyWays = vehBr.filter(r => r.bk === 'fly');
      const crossesLowerFly = new Set();
      for (let i = 0; i < flyWays.length; i++) {
        const a = flyWays[i], lyA = a.ly || 1; if (lyA < 2) continue;
        const pA = a._brPts;
        for (let j = 0; j < flyWays.length; j++) {
          const b = flyWays[j], lyB = b.ly || 1; if (lyB >= lyA || a._cid === b._cid) continue;
          const pB = b._brPts; let hit = false;
          for (let u = 0; u < pA.length - 1 && !hit; u++)
            for (let v = 0; v < pB.length - 1 && !hit; v++)
              if (X(pA[u], pA[u + 1], pB[v], pB[v + 1])) hit = true;
          if (hit) { crossesLowerFly.add(a.id); break; }
        }
      }
      /* Promosi & elevasi khusus jembatan layang Tanah Abang:
         - Flyover Jatibaru (w776898790, w28799323) & Flyover KS Tubun (w18081192, w492945036) melintasi 6 rel KRL aktif -> puncak 8.6 m (ruang bebas >= 1.45 m di atas kawat listrik aliran atas 5.75 m!)
         - Flyover Fachrudin / Cideng (w28706767, w28799336, w493578195, w493578196, w678368784, w491571570) melintasi Jl. Jatibaru -> puncak 7.2 m */
      const TA_RAIL_FLY = new Set(['w776898790', 'w28799323', 'w18081192', 'w492945036']);
      const TA_CITY_FLY = new Set(['w28706767', 'w28799336', 'w493578195', 'w493578196', 'w678368784', 'w491571570']);
      /* Puncak elevasi per komponen (6.5 m / 7.2 m / 8.6 m / 11.5 m / 16.5 m) */
      const compPeak = flyComps.map(comp => {
        let pk = 6.5;
        for (const r of comp) {
          const ly = r.ly || 1;
          if (TA_RAIL_FLY.has(r.id)) pk = Math.max(pk, 8.6);
          else if (TA_CITY_FLY.has(r.id)) pk = Math.max(pk, 7.2);
          if (ly >= 3) pk = Math.max(pk, 16.5);
          else if (ly === 2 && (crossesLowerFly.has(r.id) || r._brL > 150)) pk = Math.max(pk, 11.5);
        }
        return pk;
      });
      /* Multi-source Dijkstra distGnd[nid] — ujung tepi slab (z=±1984 / x=±slab) tetap melayang datar! */
      const onSlabEdge = nd => nd.x <= SX0 + 8 || nd.x >= SX1 - 8 || nd.z <= SZ0 + 8 || nd.z >= SZ1 - 8;
      const distGnd = new Float64Array(vnodes.length).fill(Infinity);
      const pq = [];
      for (let nid = 0; nid < vnodes.length; nid++) {
        const nd = vnodes[nid];
        const flyInc = nd.inc.filter(e => vehBr[e.idx].bk === 'fly');
        if (flyInc.length !== 1 || onSlabEdge(nd)) continue;
        const e0 = flyInc[0], r0 = vehBr[e0.idx], rp0 = r0.rp || [0, 0];
        if (touchesGround([nd.x, nd.z], 1.8) || rp0[e0.end]) {
          distGnd[nid] = 0; pq.push(nid);
        }
      }
      while (pq.length) {
        let bestI = 0;
        for (let k = 1; k < pq.length; k++) if (distGnd[pq[k]] < distGnd[pq[bestI]]) bestI = k;
        const u = pq.splice(bestI, 1)[0], du = distGnd[u];
        for (const e of vnodes[u].inc) {
          if (vehBr[e.idx].bk !== 'fly') continue;
          const nd = du + e.L;
          if (nd < distGnd[e.other]) { distGnd[e.other] = nd; pq.push(e.other); }
        }
      }
      /* Hitung compRL konstan + harmonisasi lebar kontinu + miter normal simpul -> 0.000 m patahan elevasi & 0.000 m anak tangga lebar! */
      flyComps.forEach((comp, cid) => {
        const pk = compPeak[cid];
        let maxD = 0;
        for (const r of comp) {
          const dA = distGnd[r._nA], dB = distGnd[r._nB], L = r._brL;
          let dm = 0;
          if (isFinite(dA) && isFinite(dB)) dm = Math.min(Math.max(dA, dB), (dA + dB + L) * 0.5);
          else if (isFinite(dA)) dm = dA + L;
          else if (isFinite(dB)) dm = dB + L;
          else dm = 9999;
          if (dm > maxD) maxD = dm;
        }
        /* Kemiringan ramp teknik sipil (~6.5-7.5%): naik mulus di oprit beton SEBELUM simpang, lalu DATAR konsisten melintasi simpang! */
        const RL = Math.min(pk * 11.2, Math.max(36.0, maxD * 0.65));
        /* Harmonisasi lebar per grup (kelas, lajur) dalam 1 komponen -> hapus total lompatan OSM 13m <-> 10.08m <-> 9.43m di Tol Tomang! */
        const wGroups = new Map();
        for (const r of comp) {
          const gk = (r.c || '') + '|' + (r.ln || 0);
          if (!wGroups.has(gk)) wGroups.set(gk, []);
          wGroups.get(gk).push(r);
        }
        for (const [gk, arr] of wGroups) {
          const ws = arr.map(r => r.w || 8).sort((a, b) => a - b);
          let targetW = ws[Math.floor(ws.length * 0.5)];
          if (arr[0].c === 'motorway' && (arr[0].ln || 0) >= 3) targetW = 10.6;
          else if (arr[0].c === 'motorway_link' && (arr[0].ln || 0) === 2) targetW = 7.2;
          else if (arr[0].id === 'w560008527') targetW = 8.8;
          for (const r of arr) r.w = targetW;
        }
        for (const r of comp) {
          r.y = pk; r.rl = RL; r._dA = distGnd[r._nA]; r._dB = distGnd[r._nB];
        }
      });
      /* Simpul sambungan flyover: tandai ujung tersambung (_connA/_connB), lebar bersama (_wA/_wB), & normal miter bersama (_nStart/_nEnd)! */
      for (let nid = 0; nid < vnodes.length; nid++) {
        const nd = vnodes[nid];
        const flyInc = nd.inc.filter(e => vehBr[e.idx].bk === 'fly');
        if (!flyInc.length) continue;
        if (flyInc.length >= 2) {
          const avgW = flyInc.reduce((s, e) => s + (vehBr[e.idx].w || 8), 0) / flyInc.length;
          for (const e of flyInc) {
            const r = vehBr[e.idx];
            if (e.end === 0) { r._connA = true; r._wA = avgW; }
            else { r._connB = true; r._wB = avgW; }
          }
          if (flyInc.length === 2) {
            const [e0, e1] = flyInc, r0 = vehBr[e0.idx], r1 = vehBr[e1.idx];
            const outTan = (r, end) => {
              const p = r._brPts, a = end === 0 ? p[0] : p[p.length - 1], b = end === 0 ? p[1] : p[p.length - 2];
              const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
              return [dx / l, dz / l];
            };
            const u0 = outTan(r0, e0.end), u1 = outTan(r1, e1.end);
            const tIn = [-u0[0], -u0[1]], tOut = [u1[0], u1[1]];
            if (tIn[0] * tOut[0] + tIn[1] * tOut[1] > 0.25) {
              let tx = tIn[0] + tOut[0], tz = tIn[1] + tOut[1];
              const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
              const nx = tz, nz = -tx, dot = nx * tIn[1] - nz * tIn[0], m = 1 / Math.max(0.70, Math.abs(dot));
              const nm = [nx * m, nz * m], nmNeg = [-nx * m, -nz * m];
              if (e0.end === 1) r0._nEnd = nm; else r0._nStart = nmNeg;
              if (e1.end === 0) r1._nStart = nm; else r1._nEnd = nmNeg;
            }
          }
        } else {
          const e0 = flyInc[0], r0 = vehBr[e0.idx], gw = groundWidthAt(nd, 2.2);
          if (gw > 2 && Math.abs(gw - r0.w) <= 3.5) {
            if (e0.end === 0) r0._wA = gw; else r0._wB = gw;
          }
        }
      }
    }
  }
  const ISTANA_DRIVE_IDS = new Set(['w674368509', 'w201190478', 'w201190474', 'w736400261', 'w950115082', 'w916231051',
    'w674361318', 'w674361319', 'w674361320', 'w674361321', 'w674361325', 'w674361326', 'w760195731', 'w760195732', 'w916235621', 'w1057795851']);
  const Bs = new Buckets(), Bw = new Buckets(), Bp = new GB(); var JPOSEG = [];
  /* Pass 1: Bangun PL, kurva halus, profil elevasi yfn(s) (termasuk Tomang Underpass!), dan daftar FLY_DECKS 3D */
  const ROAD_PREP = [];
  for (const r of REC.r) {
    let pts = pts2(r.p);
    /* Underpass Tomang: geser halus +1.35 m ke selatan (+0.60, +1.21) agar bersih dari jalur busway utara w722458805! */
    const UP_DX = 0.60, UP_DZ = 1.21;
    let isUnderpass = false;
    if (r.id === TOMANG_UP_GORE_ID) {
      const n = pts.length;
      pts = pts.map((p, i) => { const f = i / Math.max(1, n - 1); return [p[0] + UP_DX * f, p[1] + UP_DZ * f]; });
      r.w = 6.2;
    } else if (r.id === 'w762108343' || r.id === 'w164123508' || r.id === 'w560008525') {
      pts = pts.map(p => [p[0] + UP_DX, p[1] + UP_DZ]);
      r.w = 6.0; isUnderpass = true;
    } else if (r.id === 'w164123498') {
      const plTmp = new PL(pts);
      pts = pts.map((p, i) => { const f = Math.max(0, 1 - plTmp.c[i] / 68); return [p[0] + UP_DX * f, p[1] + UP_DZ * f]; });
      r.w = 5.6; isUnderpass = true;
    } else if (r.id === TOMANG_UP_BUSWAY_ID) {
      const n = pts.length;
      pts = pts.map((p, i) => { const f = Math.sin(Math.PI * (i / Math.max(1, n - 1))); return [p[0] - 0.16 * f, p[1] - 0.32 * f]; });
      r.w = 3.6;
    } else if (r.id === 'w30177600') {
      /* Jalan Arjuna Utara (jalur samping utara Tol Jakarta–Merak): geser halus -3.2 m ke utara agar bebas dari tol DAN bebas dari bangunan & gang eksisting! */
      const plTmp = new PL(pts), ns = plTmp.normals();
      pts = pts.map((p, i) => {
        const tMask = 1 - THREE.MathUtils.smoothstep(p[0], -3985, -3930);
        if (tMask <= 0.001) return p;
        const ny = ns[i][1] < 0 ? ns[i][1] : -ns[i][1], nx = ns[i][1] < 0 ? ns[i][0] : -ns[i][0];
        return [p[0] + nx * 3.2 * tMask, p[1] + ny * 3.2 * tMask];
      });
      r.w = 5.6; r.ln = 2; r.o = 0;
    } else if (r.id === 'w509530226') {
      /* Jalan Arjuna Selatan (jalur samping selatan Tol Jakarta–Merak): geser halus +3.2 m ke selatan agar bebas dari tol DAN bebas dari Jl. Arjuna I A! */
      const plTmp = new PL(pts), ns = plTmp.normals();
      pts = pts.map((p, i) => {
        const ny = ns[i][1] > 0 ? ns[i][1] : -ns[i][1], nx = ns[i][1] > 0 ? ns[i][0] : -ns[i][0];
        return [p[0] + nx * 3.2, p[1] + ny * 3.2];
      });
      r.w = 5.6; r.ln = 2; r.o = 0;
    }
    if (r.bk === 'fly' && pts.length >= 4) pts = smoothCurvePts(pts, 0.20);
    let pl = new PL(pts); if (pl.L < 1.5) continue;
    const isPalDrive = ISTANA_DRIVE_IDS.has(r.id);
    const [yBase, cls] = isPalDrive ? [0.136, 0] : (ROADCLS[r.c] || [0.30, 1]), foot = cls === 0, yb = r.y || 0;
    if (yb && r.bk !== 'jpo') pl = subdividePL(pl, (r.bk === 'fly' || r.bk === 'arch') ? 5 : 8);
    if (isUnderpass) pl = subdividePL(pl, 4);
    const rSeed = parseInt((r.id || '0').slice(1)) || 0, stagger = r.bk === 'fly' ? ((r._nStart || r._nEnd) ? 0 : ((rSeed % 17) / 17) * 0.012) : (foot ? ((rSeed % 13) / 13) * 0.005 : ((rSeed % 17) / 17) * 0.014), y0 = isPalDrive ? 0.162 : (yBase + stagger);
    const rp = r.bk === 'jpo' ? [0, 0] : (r.rp || [0, 0]);
    let yfn = null, wfn = null, nOvr = null;
    if (isUnderpass) {
      r.underpass = true; r.bk = 'underpass';
      const L = pl.L;
      if (r.id === 'w762108343') {
        yfn = s => { const t = THREE.MathUtils.smoothstep(s, 10, Math.max(20, L - 5)); return THREE.MathUtils.lerp(y0, -4.2, t); };
      } else if (r.id === 'w164123508' || r.id === 'w560008525') {
        yfn = () => -4.2;
      } else if (r.id === 'w164123498') {
        yfn = s => { const t = THREE.MathUtils.smoothstep(s, 4, 68); return THREE.MathUtils.lerp(-4.2, y0, t); };
      }
    } else if (yb) {
      if (r.bk === 'jpo') {
        yfn = () => y0 + yb;
      } else if (r.bk === 'arch') {
        yfn = s => { const t = Math.max(0, Math.min(1, s / Math.max(1, pl.L))); return y0 + yb * Math.pow(Math.sin(Math.PI * t), 0.78); };
      } else if (r.bk === 'fly') {
        const dA = r._dA, dB = r._dB, L = Math.max(1, pl.L), RL = Math.max(1, r.rl || RAMP);
        yfn = s => {
          const d = Math.min(dA + s, dB + (L - s));
          const t = Math.min(1, Math.max(0, d / RL));
          return y0 + yb * (t * t * (3 - 2 * t));
        };
        /* Lebar kontinu wfn(s): transisi mulus di simpul sambungan (0.000 m anak tangga 90°!) */
        const w0 = r._wA || r.w, w1 = r._wB || r.w, wMid = r.w, spanW = Math.min(24, L * 0.45);
        if (Math.abs(w0 - wMid) > 0.05 || Math.abs(w1 - wMid) > 0.05) {
          wfn = s => {
            if (s < spanW && Math.abs(w0 - wMid) > 0.05) return THREE.MathUtils.lerp(w0, wMid, THREE.MathUtils.smoothstep(s, 0, spanW));
            if (L - s < spanW && Math.abs(w1 - wMid) > 0.05) return THREE.MathUtils.lerp(w1, wMid, THREE.MathUtils.smoothstep(L - s, 0, spanW));
            return wMid;
          };
        }
        /* Normal miter bersama di ujung tersambung -> aspal, box-girder, & parapet menyatu rapat 0.000 m celah! */
        if (r._nStart || r._nEnd) {
          nOvr = pl.normals();
          if (r._nStart) nOvr[0] = r._nStart;
          if (r._nEnd) nOvr[nOvr.length - 1] = r._nEnd;
        }
      } else {
        yfn = s => { let f = 1; const RL = r.rl || RAMP; if (rp[0]) f = Math.min(f, THREE.MathUtils.smoothstep(s, 0, RL)); if (rp[1]) f = Math.min(f, THREE.MathUtils.smoothstep(pl.L - s, 0, RL)); return y0 + yb * f; };
      }
    }
    const id = addFeat('r', r, pl.at(pl.L / 2), (yb || 0) + 3);
    const entry = { r, pl, id, y0, yfn, wfn, nOvr, cls, foot, yb, isPalDrive, rSeed };
    ROAD_PREP.push(entry);
    /* Margin parallel deck diperketat (+0.45 m): hanya menyembunyikan parapet bila dua dek benar-benar menempel/merging, BUKAN menghapus parapet median tol! */
    if (r.bk === 'fly') FLY_DECKS.push({ id: r.id, pl, yfn, hw: (r.w || 8) * 0.5 + 0.45 });
    if (r.id === 'w762108343') TOMANG_UP_DATA.east = entry;
    else if (r.id === 'w164123508') TOMANG_UP_DATA.t1 = entry;
    else if (r.id === 'w560008525') TOMANG_UP_DATA.t2 = entry;
    else if (r.id === 'w164123498') TOMANG_UP_DATA.west = entry;
    else if (r.id === TOMANG_UP_GORE_ID) TOMANG_UP_DATA.gore = entry;
    else if (r.id === TOMANG_UP_BUSWAY_ID) TOMANG_UP_DATA.busway = entry;
  }
  /* Global spatial index of ALL elevated 'fly' & 'arch' bridge decks (for zero-piercing lamp/pole/wire clearance map-wide!) */
  const ELEV_GRID = new Map(), EG_CELL = 32;
  for (const { r, pl, yfn } of ROAD_PREP) {
    if (r.bk !== 'fly' && r.bk !== 'arch') continue;
    const hw = (r.w || 8) * 0.5;
    for (let i = 0; i < pl.p.length - 1; i++) {
      const a = pl.p[i], b = pl.p[i + 1], ya = yfn(pl.c[i]), yb2 = yfn(pl.c[i + 1]);
      if (Math.max(ya, yb2) < 1.15) continue;
      const seg = { id: r.id, bk: r.bk, ax: a[0], az: a[1], bx: b[0], bz: b[1], ya, yb: yb2, hw };
      const pad = hw + 4.5;
      const ix0 = Math.floor((Math.min(a[0], b[0]) - pad) / EG_CELL), ix1 = Math.floor((Math.max(a[0], b[0]) + pad) / EG_CELL);
      const iz0 = Math.floor((Math.min(a[1], b[1]) - pad) / EG_CELL), iz1 = Math.floor((Math.max(a[1], b[1]) + pad) / EG_CELL);
      for (let gx = ix0; gx <= ix1; gx++) for (let gz = iz0; gz <= iz1; gz++) {
        const k = gx + ',' + gz;
        if (!ELEV_GRID.has(k)) ELEV_GRID.set(k, []);
        ELEV_GRID.get(k).push(seg);
      }
    }
  }
  window.__elevDeckAt = (x, z, margin = 3.0) => {
    const gx = Math.floor(x / EG_CELL), gz = Math.floor(z / EG_CELL);
    let best = null;
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      const arr = ELEV_GRID.get((gx + dx) + ',' + (gz + dz));
      if (!arr) continue;
      for (const s of arr) {
        const ex = s.bx - s.ax, ez = s.bz - s.az, l2 = ex * ex + ez * ez || 1;
        const u = Math.max(0, Math.min(1, ((x - s.ax) * ex + (z - s.az) * ez) / l2));
        const d = Math.hypot(s.ax + ex * u - x, s.az + ez * u - z);
        if (d < s.hw + margin) {
          const deckY = s.ya + (s.yb - s.ya) * u;
          if (deckY > 1.2 && (!best || deckY < best.deckY)) best = { deckY, bk: s.bk, id: s.id };
        }
      }
    }
    return best;
  };
  window.__elevDeckAbove = (x, z, ySelf, selfId, margin = 2.6) => {
    const gx = Math.floor(x / EG_CELL), gz = Math.floor(z / EG_CELL);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      const arr = ELEV_GRID.get((gx + dx) + ',' + (gz + dz));
      if (!arr) continue;
      for (const s of arr) {
        if (s.id === selfId) continue;
        const ex = s.bx - s.ax, ez = s.bz - s.az, l2 = ex * ex + ez * ez || 1;
        const u = Math.max(0, Math.min(1, ((x - s.ax) * ex + (z - s.az) * ez) / l2));
        if (Math.hypot(s.ax + ex * u - x, s.az + ez * u - z) < s.hw + margin) {
          const deckY = s.ya + (s.yb - s.ya) * u;
          if (deckY > ySelf + 0.6 && deckY < ySelf + 8.5) return true;
        }
      }
    }
    return false;
  };
  window.__segHitsElevDeck = (x0, z0, x1, z1, margin = 2.5) => {
    for (let k = 0; k <= 4; k++) {
      const t = k * 0.25;
      if (window.__elevDeckAt(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, margin)) return true;
    }
    return false;
  };
  /* Builder geometri Continuous 3D Extruded Concrete Box-Girder & Sloped Galvanized Steel Railing */
  const fgP = [], fgN = [], fgC = [], stP = [], stN = [];
  const pushQ = (P, N, C, a, b, c, d, col) => {
    const e1x = b[0] - a[0], e1y = b[1] - a[1], e1z = b[2] - a[2];
    const e2x = c[0] - a[0], e2y = c[1] - a[1], e2z = c[2] - a[2];
    let nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x;
    const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
    for (const q of [a, b, c, a, c, d]) {
      P.push(q[0], q[1], q[2]); N.push(nx, ny, nz);
      if (C) C.push(col[0], col[1], col[2]);
    }
  };
  const pushTubeSeg = (a, b, ya, yb2, hw, hh) => {
    const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); if (l < 0.05) return;
    const nx = dz / l * hw, nz = -dx / l * hw;
    const a0 = [a[0] + nx, ya + hh, a[1] + nz], a1 = [a[0] + nx, ya - hh, a[1] + nz], a2 = [a[0] - nx, ya - hh, a[1] - nz], a3 = [a[0] - nx, ya + hh, a[1] - nz];
    const b0 = [b[0] + nx, yb2 + hh, b[1] + nz], b1 = [b[0] + nx, yb2 - hh, b[1] + nz], b2 = [b[0] - nx, yb2 - hh, b[1] - nz], b3 = [b[0] - nx, yb2 + hh, b[1] - nz];
    pushQ(stP, stN, null, a0, b0, b1, a1);
    pushQ(stP, stN, null, a1, b1, b2, a2);
    pushQ(stP, stN, null, a2, b2, b3, a3);
    pushQ(stP, stN, null, a3, b3, b0, a0);
  };
  const pushPost = (x, z, y0p, y1p, r) => {
    const p0 = [x - r, y0p, z - r], p1 = [x + r, y0p, z - r], p2 = [x + r, y0p, z + r], p3 = [x - r, y0p, z + r];
    const q0 = [x - r, y1p, z - r], q1 = [x + r, y1p, z - r], q2 = [x + r, y1p, z + r], q3 = [x - r, y1p, z + r];
    pushQ(stP, stN, null, p0, q0, q1, p1); pushQ(stP, stN, null, p1, q1, q2, p2);
    pushQ(stP, stN, null, p2, q2, q3, p3); pushQ(stP, stN, null, p3, q3, q0, p0);
  };
  const CON_LIP = [0.73, 0.71, 0.67], CON_WEB = [0.62, 0.60, 0.56], CON_SOF = [0.46, 0.45, 0.42], CON_OPR = [0.60, 0.58, 0.54], CON_ABUT = [0.54, 0.52, 0.48];
  /* Pass 2: Bangun aspal kontinu, oprit/fondasi beton sebelum simpang + kepala jembatan (abutment), box-girder trapesium 3D, parapet + pagar pipa baja miring, & pilar */
  for (const { r, pl, id, y0, yfn, wfn, nOvr, cls, foot, yb, isPalDrive, rSeed } of ROAD_PREP) {
    const midP = pl.at(pl.L / 2);
    const inHarmoniX = midP[0] > -795 && midP[0] < -690 && midP[1] > -1835 && midP[1] < -1720;
    const inTomangX = !yb && midP[0] > -3538 && midP[0] < -3435 && midP[1] > -502 && midP[1] < -418;
    const nearNorthEdge = midP[1] < -1945 && midP[0] > -820 && midP[0] < -680;
    const paintBus = r.c === 'busway' && !inHarmoniX && !inTomangX && !nearNorthEdge && pl.L >= 24;
    const noZeb = (r.bk === 'fly' || r.bk === 'underpass' || r.bk === 'arch' || inTomangX || /^motorway/.test(r.c || '')) ? 8 : 0;
    const flags = (r.o ? 0 : 1) + (paintBus ? 2 : 0) + (foot ? 4 : 0) + noZeb;
    Bs.add(chunkKey(...pl.p[0]), ribbon(pl, isPalDrive ? Math.min(r.w, 4.0) : r.w, y0, [r.w, r.ln, flags], [pl.L, cls], id, yfn, wfn, nOvr));
    if (SIDEWALK.has(r.c) && !yb && !r.underpass && !inTomangX) Bw.add(chunkKey(...pl.p[0]), ribbon(pl, r.w + 4.2, 0.222 + ((rSeed % 37) / 37) * 0.024, [r.w + 4.2, 1, 4], [pl.L, 0], -1));
    if (yb) {
      const NV = nOvr || pl.normals();
      const mkSide = sd => new PL(pl.p.map((p, i) => {
        const wi = wfn ? wfn(pl.c[i]) : r.w, off = wi * 0.5 + 0.16;
        return [p[0] + NV[i][0] * off * sd, p[1] + NV[i][1] * off * sd];
      }));
      const L = mkSide(1), Rr = mkSide(-1);
      if (r.bk === 'kali') {
        if (!foot && r.c !== 'busway') {
          for (const side of [L, Rr]) {
            const p0 = side.p[0], p1 = side.p[side.p.length - 1];
            if (Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) >= 4) KALI_PARAPETS.push({ pts: side.p, yfn, c: pl.c, id, rid: r.id });
          }
        }
      } else if (r.bk === 'arch') {
        if (TOMANG_OUTER_IDS.has(r.id)) {
          for (let i = 0; i < L.p.length - 1; i++) {
            const ya = yfn(pl.c[i]), yb2 = yfn(pl.c[i + 1]);
            if (Math.max(ya, yb2) < y0 + 1.35) continue;
            TOMANG_PARAPETS.push({ a: L.p[i], b: L.p[i + 1], ya, yb: yb2, id, idx: i });
            if (Math.max(ya, yb2) >= y0 + 1.8) {
              Bp.meta = [id, 0, -1, 0];
              Bp.slopedWall(L.p[i], L.p[i + 1], Math.max(0.2, ya - 0.65), ya - 0.04, Math.max(0.2, yb2 - 0.65), yb2 - 0.04, 0.26, [3, 4, 0, 99], 3);
            }
          }
        } else if (TOL_MERAK_BRIDGE_IDS.has(r.id)) {
          /* Jembatan Tol Jakarta–Merak melintasi Kali Grogol: balok beton tebal di bawah dek + parapet beton tepi jembatan (guard panjang segmen >= 0.25 m -> NOL NaN!) */
          for (const side of [L, Rr]) {
            KALI_PARAPETS.push({ pts: side.p, yfn, c: pl.c, id, rid: r.id });
            for (let i = 0; i < side.p.length - 1; i++) {
              if (Math.hypot(side.p[i + 1][0] - side.p[i][0], side.p[i + 1][1] - side.p[i][1]) < 0.25) continue;
              const ya = yfn(pl.c[i]), yb2 = yfn(pl.c[i + 1]);
              if (Math.max(ya, yb2) < y0 + 0.35) continue;
              Bp.meta = [id, 0, -1, 0];
              Bp.slopedWall(side.p[i], side.p[i + 1], Math.max(0.18, ya - 0.95), ya - 0.02, Math.max(0.18, yb2 - 0.95), yb2 - 0.02, 0.36, [3, 4, 0, 99], 3);
            }
          }
        }
      } else if (r.bk === 'fly') {
        /* 1) CONTINUOUS 3D TRAPEZOIDAL BOX-GIRDER + SOLID CONCRETE OPRIT FOUNDATION (FONDASI SEBELUM SIMPANG) + ABUTMENT! */
        const ringsG = [];
        for (let i = 0; i < pl.p.length; i++) {
          const p = pl.p[i], n = NV[i], s = pl.c[i], yt = yfn(s), hA = Math.max(0, yt - y0);
          const wi = wfn ? wfn(s) : r.w;
          const hwTop = wi * 0.5 + 0.26, hwBot = Math.max(0.75, wi * 0.5 - 0.85), hwBase = hwTop + 0.16;
          /* Tangent lokal untuk deteksi jalan melintang di bawah flyover */
          const pPrev = pl.p[Math.max(0, i - 1)], pNext = pl.p[Math.min(pl.p.length - 1, i + 1)];
          const tdx = pNext[0] - pPrev[0], tdz = pNext[1] - pPrev[1], tl = Math.hypot(tdx, tdz) || 1;
          const tx = tdx / tl, tz = tdz / tl;
          /* Oprit / Fondasi beton penuh ke tanah (y=0) saat ramp naik sebelum simpang (0.10m < hA < 4.75m & tidak melintasi jalan melintang!) */
          const oprit = hA > 0.10 && hA < 4.75 && !hasCrossRoadUnder(p[0], p[1], tx, tz, hwTop);
          /* Lengkungan bawah dek (haunched arch girder) khas Simpang Susun Tomang di atas Jl. Tomang Raya (foto Street View 2025!):
             ramping di tengah bentang (1.02m) dan melengkung menebal mulus (2.35m) saat menumpu ke pilar/fondasi abutment utara & selatan! */
          let D = THREE.MathUtils.smoothstep(hA, 0.55, 2.6) * 1.18;
          if (TOMANG_BRANDED_PIER_IDS.has(r.id) && p[1] >= -505 && p[1] <= -426 && hA > 3.2) {
            const zMid = r.id === 'w320149214' ? -468.0 : r.id === 'w320149211' ? -465.0 : -461.0;
            const uSpan = Math.min(1, Math.abs(p[1] - zMid) / 33.5);
            D = 1.02 + Math.pow(uSpan, 2.15) * 1.32;
          }
          const yEdge = yt - 0.04, yLip = yt - Math.min(0.32, Math.max(0.14, D * 0.32)), yBot = yt - Math.max(0.22, D);
          ringsG.push({
            hA, D, oprit, hwTop, hwBase, yEdge, yLip, yBot, p, n,
            pts: [
              [p[0] + n[0] * hwTop, yEdge, p[1] + n[1] * hwTop],
              [p[0] + n[0] * hwTop, yLip,  p[1] + n[1] * hwTop],
              [p[0] + n[0] * hwBot, yBot,  p[1] + n[1] * hwBot],
              [p[0] - n[0] * hwBot, yBot,  p[1] - n[1] * hwBot],
              [p[0] - n[0] * hwTop, yLip,  p[1] - n[1] * hwTop],
              [p[0] - n[0] * hwTop, yEdge, p[1] - n[1] * hwTop],
            ],
            opPts: [
              [p[0] + n[0] * hwTop,  yEdge, p[1] + n[1] * hwTop],
              [p[0] + n[0] * hwTop,  yLip,  p[1] + n[1] * hwTop],
              [p[0] + n[0] * hwBase, 0.0,   p[1] + n[1] * hwBase],
              [p[0] - n[0] * hwBase, 0.0,   p[1] - n[1] * hwBase],
              [p[0] - n[0] * hwTop,  yLip,  p[1] - n[1] * hwTop],
              [p[0] - n[0] * hwTop,  yEdge, p[1] - n[1] * hwTop],
            ]
          });
        }
        /* Simpan penanda oprit per vertex agar pilar tidak menumpuk di dalam fondasi beton padat */
        const opritFlags = ringsG.map(rg => rg.oprit);
        const fCols = [CON_LIP, CON_WEB, CON_SOF, CON_WEB, CON_LIP];
        const opCols = [CON_LIP, CON_OPR, CON_SOF, CON_OPR, CON_LIP];
        for (let i = 0; i < ringsG.length - 1; i++) {
          const rA = ringsG[i], rB = ringsG[i + 1];
          if (Math.max(rA.hA, rB.hA) < 0.12) continue;
          if (rA.oprit && rB.oprit) {
            /* FONDASI BETON PENAHAN TIMBUNAN (OPRIT / MSE RETAINING WALL) solid dari bibir dek sampai y=0! */
            pushQ(fgP, fgN, fgC, rA.opPts[0], rB.opPts[0], rB.opPts[1], rA.opPts[1], opCols[0]);
            pushQ(fgP, fgN, fgC, rA.opPts[1], rB.opPts[1], rB.opPts[2], rA.opPts[2], opCols[1]);
            pushQ(fgP, fgN, fgC, rA.opPts[3], rB.opPts[3], rB.opPts[4], rA.opPts[4], opCols[3]);
            pushQ(fgP, fgN, fgC, rA.opPts[4], rB.opPts[4], rB.opPts[5], rA.opPts[5], opCols[4]);
            /* Pilaster beton vertikal tiap ~10m pada dinding oprit -> detail teknik sipil realistis! */
            if (i % 2 === 1 && Math.min(rA.yLip, rB.yLip) > 0.8) {
              for (const sd of [1, -1]) {
                const px = rA.p[0] + rA.n[0] * (rA.hwTop + 0.08) * sd, pz = rA.p[1] + rA.n[1] * (rA.hwTop + 0.08) * sd;
                const dpx = (rB.p[0] - rA.p[0]) * 0.08, dpz = (rB.p[1] - rA.p[1]) * 0.08;
                const a0 = [px - dpx, rA.yLip, pz - dpz], a1 = [px + dpx, rA.yLip, pz + dpz];
                const b0 = [px - dpx + rA.n[0] * 0.14 * sd, 0.0, pz - dpz + rA.n[1] * 0.14 * sd];
                const b1 = [px + dpx + rA.n[0] * 0.14 * sd, 0.0, pz + dpz + rA.n[1] * 0.14 * sd];
                if (sd > 0) pushQ(fgP, fgN, fgC, a0, a1, b1, b0, CON_ABUT);
                else pushQ(fgP, fgN, fgC, a1, a0, b0, b1, CON_ABUT);
              }
            }
          } else {
            /* BENTANG JEMBATAN BOX-GIRDER TRAPESIUM TERBUKA di atas simpang! */
            for (let k = 0; k < 5; k++) pushQ(fgP, fgN, fgC, rA.pts[k], rB.pts[k], rB.pts[k + 1], rA.pts[k + 1], fCols[k]);
            /* KEPALA JEMBATAN (CONCRETE BRIDGE ABUTMENT HEADWALL) tepat di peralihan oprit -> jembatan terbuka! */
            if (rA.oprit !== rB.oprit) {
              const ab = rA.oprit ? rA : rB;
              const flip = !rA.oprit;
              const q = ab.opPts;
              if (!flip) pushQ(fgP, fgN, fgC, q[1], q[4], q[3], q[2], CON_ABUT);
              else       pushQ(fgP, fgN, fgC, q[4], q[1], q[2], q[3], CON_ABUT);
            }
          }
        }
        /* Tutup ujung potongan box-girder HANYA di ujung bebas tepi slab (bukan di sambungan antar-segmen jalan tol!) */
        for (const [ri, flip, isConn] of [[0, false, !!r._connA], [ringsG.length - 1, true, !!r._connB]]) {
          if (isConn) continue;
          const rg = ringsG[ri];
          if (rg.D > 0.35) {
            const q = rg.oprit ? rg.opPts : rg.pts;
            if (!flip) { pushQ(fgP, fgN, fgC, q[0], q[1], q[4], q[5], CON_WEB); pushQ(fgP, fgN, fgC, q[1], q[2], q[3], q[4], CON_WEB); }
            else       { pushQ(fgP, fgN, fgC, q[5], q[4], q[1], q[0], CON_WEB); pushQ(fgP, fgN, fgC, q[4], q[3], q[2], q[1], CON_WEB); }
          }
        }
        /* 2) OUTER CONCRETE PARAPET + CONTINUOUS SLOPED DOUBLE-BAR STEEL RAILING */
        for (const side of [L, Rr]) {
          let postAcc = 0;
          for (let i = 0; i < side.p.length - 1; i++) {
            const a = side.p[i], b = side.p[i + 1], ya = yfn(pl.c[i]), yb2 = yfn(pl.c[i + 1]);
            if (Math.max(ya, yb2) < y0 + 0.45) continue;
            const mx = (a[0] + b[0]) * 0.5, mz = (a[1] + b[1]) * 0.5, my = (ya + yb2) * 0.5;
            if (nearParallelFly3D(mx, mz, my, r.id)) continue;
            Bp.meta = [id, 0, -1, 0];
            Bp.slopedWall(a, b, Math.max(y0, ya - 0.14), ya + 0.78, Math.max(y0, yb2 - 0.14), yb2 + 0.78, 0.28, [3, 4, 0, 99], 3);
            pushTubeSeg(a, b, ya + 0.96, yb2 + 0.96, 0.035, 0.035);
            pushTubeSeg(a, b, ya + 1.18, yb2 + 1.18, 0.04, 0.04);
            const segL = Math.hypot(b[0] - a[0], b[1] - a[1]);
            for (let t = Math.max(0, 3.0 - postAcc); t <= segL; t += 3.0) {
              const f = t / Math.max(0.01, segL);
              pushPost(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, ya + (yb2 - ya) * f + 0.74, ya + (yb2 - ya) * f + 1.22, 0.038);
            }
            postAcc = (postAcc + segL) % 3.0;
          }
        }
        /* Pilar penumpu: HANYA di bentang jembatan terbuka (bukan di dalam oprit beton padat!), menyentuh rapat dasar box-girder! */
        for (let s = 16; s < pl.L - 12; s += 26) {
          const yy = yfn(s);
          if (yy > 3.8) {
            let vi = 0; while (vi < pl.c.length - 1 && pl.c[vi] < s) vi++;
            if (opritFlags[vi]) continue;
            const [x, z, tx, tz] = pl.at(s);
            if (TOMANG_BRANDED_PIER_IDS.has(r.id) && x >= -3555 && x <= -3445 && z >= -550 && z <= -395) continue;
            const wi = wfn ? wfn(s) : r.w;
            PIERS.push([x, z, Math.atan2(-tz, tx), Math.max(1.8, yy - 1.18), wi * 0.52]);
          }
        }
      } else {
        /* Pilar untuk jembatan non-fly (jpo / kali tinggi) */
        for (let s = 16; s < pl.L - 12; s += 26) {
          const yy = yfn(s);
          if (yy > 3.2) {
            const [x, z, tx, tz] = pl.at(s);
            PIERS.push([x, z, Math.atan2(-tz, tx), Math.max(1.8, yy - 0.8), r.w * 0.52]);
          }
        }
      }
      if (r.bk === 'jpo') {
        for (let i = 0; i < pl.p.length - 1; i++) { const a = pl.p[i], b = pl.p[i + 1], ya = yfn(pl.c[i]), yb2 = yfn(pl.c[i + 1]); JPOSEG.push([a, b, ya, yb2, r.w]); JPO_CLEAR.push([a, b]); }
      }
    }
    if (['footway', 'pedestrian'].includes(r.c) && !yb && !r.underpass && pl.L > 30) for (let s = 20; s < pl.L - 5; s += 60) { const [x, z, tx, tz] = pl.at(s), lx = x + tz * (r.w / 2 + 0.8), lz = z - tx * (r.w / 2 + 0.8); if (!window.__elevDeckAt(lx, lz, 3.0)) LAMPS.push([lx, lz, 5.5]); }
    if (cls >= 4 && !yb && !r.underpass) for (let s = 10; s < pl.L - 4; s += 34) for (const sd of [1, -1]) { const [x, z, tx, tz] = pl.at(s), lx = x + tz * sd * (r.w / 2 + 1.4), lz = z - tx * sd * (r.w / 2 + 1.4); if (!window.__elevDeckAt(lx, lz, 3.0)) LAMPS.push([lx, lz]); }
    ROADS.push({ r, pl, id, y0, yfn });
  }
  if (fgP.length) {
    const fg = new THREE.BufferGeometry();
    fg.setAttribute('position', new THREE.Float32BufferAttribute(fgP, 3));
    fg.setAttribute('normal', new THREE.Float32BufferAttribute(fgN, 3));
    fg.setAttribute('color', new THREE.Float32BufferAttribute(fgC, 3));
    const fm = new THREE.Mesh(fg, patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0.04, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: 2 }), 'flyGirder'));
    fm.castShadow = fm.receiveShadow = true; scene.add(fm);
  }
  if (stP.length) {
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.Float32BufferAttribute(stP, 3));
    sg.setAttribute('normal', new THREE.Float32BufferAttribute(stN, 3));
    const sm = new THREE.Mesh(sg, patch(new THREE.MeshStandardMaterial({ color: 0xbcc4cc, roughness: 0.36, metalness: 0.72, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -2 }), 'flySteel'));
    sm.castShadow = sm.receiveShadow = true; scene.add(sm);
  }
  Bs.flush(groundMat(2)).forEach(m => PICK.push(m)); Bw.flush(groundMat(3));
  // simpang: isi celah miter antar ribbon dengan cakram aspal setinggi ruas tertinggi di simpang minus 8 mm (kecualikan ruas underpass!)
  const JN = new Map(), Bj = new Buckets(), Bjs = new Buckets();
  for (const rd of ROADS) { const r = rd.r; if ((ROADCLS[r.c] || [0, 0])[1] < 2 || r.y || r.underpass || r.id === TOMANG_UP_GORE_ID) continue; for (const e of [0, 1]) { const p = e ? rd.pl.p[rd.pl.p.length - 1] : rd.pl.p[0], k = Math.round(p[0]) + ',' + Math.round(p[1]);
    const j = JN.get(k) || { p, n: 0, w: 0, maxY: 0.28, side: false }; j.n++; j.w = Math.max(j.w, r.w); j.maxY = Math.max(j.maxY, rd.y0); j.side ||= SIDEWALK.has(r.c); JN.set(k, j); } }
  const disk = (x, z, rad, y) => { const g = new THREE.CircleGeometry(rad, 20).rotateX(-Math.PI / 2); g.translate(x, y, z); g.deleteAttribute('uv'); groundAttrs(g); const a = g.attributes.aRoad; for (let i = 0; i < a.count; i++) a.setXYZ(i, rad * 2, 1, 4 * 0); return g; };
  let jIdx = 0;
  for (const j of JN.values()) if (j.n >= 2) { jIdx++;
    const jStag = ((jIdx % 23) / 23) * 0.012;
    Bj.add(chunkKey(...j.p), disk(j.p[0], j.p[1], j.w * 0.52, j.maxY - 0.016 - jStag * 0.4));
    if (j.side) Bjs.add(chunkKey(...j.p), disk(j.p[0], j.p[1], j.w * 0.52 + 2.1, 0.202 + jStag)); }
  /* Disk simpang pakai pure-units polygonOffset sedikit di bawah ruas jalan (-4 vs -6) & trotoar (-1 vs -2) -> NOL z-fighting di persimpangan! */
  Bj.flush(groundMat(2, { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -4 }));
  Bjs.flush(groundMat(3, { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -1 }));
  // zebra cross dari way OSM footway=crossing (dedup anti tumpang-tindih di simpang Harmoni + bebas ujung tepi peta!)
  const Bz = new Buckets(), xwSeen = [];
  let xwIdx = 0;
  for (const a of (DX.xw?.d || [])) {
    const pl = new PL(pts2(a)); if (pl.L < 2.2 || pl.L > 42) continue;
    const m = pl.at(pl.L * 0.5);
    if (m[1] < SZ0 + 25 || m[1] > SZ1 - 25 || m[0] < SX0 + 25 || m[0] > SX1 - 25) continue;
    if (xwSeen.some(q => Math.hypot(q[0] - m[0], q[1] - m[1]) < 5.5)) continue;
    xwSeen.push([m[0], m[1]]); xwIdx++;
    Bz.add(chunkKey(...pl.p[0]), ribbon(pl, 3.2, 0.620 + ((xwIdx % 17) / 17) * 0.016, [3.2, 1, 0], [pl.L, 0], -1));
  }
  Bz.flush(groundMat(10));
  if (Bp.p.length) { const m = new THREE.Mesh(Bp.build(), buildingMat()); m.castShadow = m.receiveShadow = true; scene.add(m); }
  /* JPO JAKARTA MODERN (rangka baja portal lengkung, kanopi atap polikarbonat/alderon PENUH sepanjang bentang, balok girder + fascia putih,
     pagar pengaman kaca/baja berjeruji, & pita lampu LED arsitektural di bawah kanopi) */
  if (JPOSEG.length) {
    const G = [], GLED = [], GCAN = [], M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), Yv = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S1 = new THREE.Vector3(1, 1, 1);
    const pushTo = (arr, g, col, ang, cx, cy, cz, rx = 0, rz = 0, ly = 0, lz = 0) => {
      g.deleteAttribute('uv'); if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); g.translate(0, ly, lz);
      Q.setFromAxisAngle(Yv, ang); M4.compose(P.set(cx, cy, cz), Q, S1); g.applyMatrix4(M4);
      arr.push(colorize(g.toNonIndexed(), () => col));
    };
    const box = (w, h, d, ly, lz, col, ang, cx, cy, cz, arr = G, rx = 0, rz = 0) => pushTo(arr, new THREE.BoxGeometry(w, h, d), col, ang, cx, cy, cz, rx, rz, ly, lz);
    const STL = [0.24, 0.27, 0.31], WHT = [0.88, 0.89, 0.90], GRY = [0.58, 0.60, 0.62], CAN = [0.76, 0.85, 0.91], LEDC = [1.0, 0.88, 0.64];
    for (const [a, b, ya, yb, w] of JPOSEG) {
      const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); if (l < 0.5) continue;
      const ang = Math.atan2(-dz, dx), cx = (a[0] + b[0]) / 2, cz = (a[1] + b[1]) / 2, cy = (ya + yb) / 2, W = Math.max(w, 2.8);
      /* 1) gelagar baja dek + lis fascia putih arsitektural kiri-kanan + lantai dek */
      box(l + 0.3, 0.48, W + 0.16, -0.26, 0, GRY, ang, cx, cy, cz);
      for (const sd of [-1, 1]) {
        box(l + 0.35, 0.56, 0.14, -0.22, sd * (W / 2 + 0.1), WHT, ang, cx, cy, cz); // lis fascia putih modern
        /* 2) pagar pengaman modern (kickplate + 3 palang horizontal baja + rel pegangan atas) */
        box(l + 0.2, 0.18, 0.08, 0.12, sd * (W / 2 + 0.02), STL, ang, cx, cy, cz);
        for (const ry of [0.55, 0.88, 1.22]) box(l + 0.2, 0.06, 0.07, ry, sd * (W / 2 + 0.02), STL, ang, cx, cy, cz);
        /* panel kaca/kisi pengaman samping semi-transparan */
        box(l, 0.95, 0.04, 0.68, sd * (W / 2 + 0.02), CAN, ang, cx, cy, cz, GCAN);
        /* 3) kanopi atap polikarbonat/alderon pelana landai PENUH sepanjang bentang + balok talang samping */
        box(l + 0.4, 0.07, W / 2 + 0.62, 2.98, sd * (W / 4 + 0.24), CAN, ang, cx, cy, cz, GCAN, sd * 0.18, 0);
        box(l + 0.42, 0.14, 0.12, 2.84, sd * (W / 2 + 0.48), WHT, ang, cx, cy, cz);
      }
      /* bubungan baja atap + pita lampu LED hangat di bawah bubungan */
      box(l + 0.44, 0.14, 0.2, 3.12, 0, STL, ang, cx, cy, cz);
      box(l + 0.2, 0.08, 0.16, 2.96, 0, LEDC, ang, cx, cy, cz, GLED);
      /* 4) rusuk portal baja melengkung / rangka truss setiap 3,2 m (ikon JPO Jakarta) */
      const nRib = Math.max(2, Math.round(l / 3.2));
      for (let i = 0; i <= nRib; i++) {
        const f = i / nRib, rx2 = a[0] + dx * f, rz2 = a[1] + dz * f, ry2 = ya + (yb - ya) * f;
        for (const sd of [-1, 1]) {
          box(0.14, 2.95, 0.14, 1.46, sd * (W / 2 + 0.06), STL, ang, rx2, ry2, rz2); // kolom portal
          box(0.12, 0.14, W / 2 + 0.56, 2.96, sd * (W / 4 + 0.22), STL, ang, rx2, ry2, rz2, G, sd * 0.18, 0); // rusuk atap melintang
        }
        /* ikatan diagonal truss antar-portal di sisi kiri & kanan */
        if (i < nRib) {
          const segL = l / nRib, mx2 = rx2 + dx / nRib * 0.5, mz2 = rz2 + dz / nRib * 0.5, diagL = Math.hypot(segL, 1.5), tilt = Math.atan2(1.5, segL) * (i % 2 ? 1 : -1);
          for (const sd of [-1, 1]) box(diagL, 0.06, 0.06, 2.05, sd * (W / 2 + 0.06), STL, ang, mx2, ry2, mz2, G, 0, tilt);
        }
      }
    }
    const jpoMat = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.48, metalness: 0.42 }), 'jpo');
    const m = new THREE.Mesh(mergeGeometries(G), jpoMat); m.castShadow = m.receiveShadow = true; scene.add(m);
    if (GCAN.length) {
      const canMat = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.22, metalness: 0.15, transparent: true, opacity: 0.72, depthWrite: false, side: THREE.DoubleSide }), 'jpoCan');
      const mc = new THREE.Mesh(mergeGeometries(GCAN), canMat); mc.castShadow = true; mc.receiveShadow = true; scene.add(mc);
    }
    if (GLED.length) {
      const ledMat = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, emissive: 0xffd27d, emissiveIntensity: 0.03 }), 'jpoLed', sh => {
        sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(1.8, 1.35, 0.7) * (0.2 + 1.8 * uNight);'); });
      scene.add(new THREE.Mesh(mergeGeometries(GLED), ledMat));
    }
  }
}

/* ---------- sungai & kanal (Ciliwung, Cideng, Krukut) + dinding turap beton 3D tepi kali ---------- */
{
  const Bwat = new Buckets(), Bbank = new Buckets(), Bturap = [];
  /* indeks jalan & rel kereta perlintasan kali + indeks perairan lain agar turap beton berhenti rapi di jembatan jalan, jembatan rel, & pertigaan sungai (NOL turap memotong jalan/rel/air!) */
  const RDG = new Map(); for (const rd of ROADS) { const p = rd.pl.p, hw = (rd.r.w || 5) / 2 + 2.6;
    for (let i = 0; i < p.length - 1; i++) { const [ax, az] = p[i], [bx, bz] = p[i + 1];
      for (let gx = Math.floor((Math.min(ax, bx) - hw) / 24); gx <= Math.floor((Math.max(ax, bx) + hw) / 24); gx++)
        for (let gz = Math.floor((Math.min(az, bz) - hw) / 24); gz <= Math.floor((Math.max(az, bz) + hw) / 24); gz++) {
          const k = gx + ',' + gz; if (!RDG.has(k)) RDG.set(k, []); RDG.get(k).push([ax, az, bx, bz, hw]); } } }
  for (const rl of REC.l) { if ((rl.y || 0) >= 8.5 || !rl.p) continue; const p = pts2(rl.p), hw = 3.2;
    for (let i = 0; i < p.length - 1; i++) { const [ax, az] = p[i], [bx, bz] = p[i + 1];
      for (let gx = Math.floor((Math.min(ax, bx) - hw) / 24); gx <= Math.floor((Math.max(ax, bx) + hw) / 24); gx++)
        for (let gz = Math.floor((Math.min(az, bz) - hw) / 24); gz <= Math.floor((Math.max(az, bz) + hw) / 24); gz++) {
          const k = gx + ',' + gz; if (!RDG.has(k)) RDG.set(k, []); RDG.get(k).push([ax, az, bx, bz, hw]); } } }
  const WTG = new Map(); for (const wr of REC.w) { const p = pts2(wr.p), hw = (wr.w || 6) / 2 + 1.6;
    for (let i = 0; i < p.length - 1; i++) { const [ax, az] = p[i], [bx, bz] = p[i + 1];
      for (let gx = Math.floor((Math.min(ax, bx) - hw) / 24); gx <= Math.floor((Math.max(ax, bx) + hw) / 24); gx++)
        for (let gz = Math.floor((Math.min(az, bz) - hw) / 24); gz <= Math.floor((Math.max(az, bz) + hw) / 24); gz++) {
          const k = gx + ',' + gz; if (!WTG.has(k)) WTG.set(k, []); WTG.get(k).push([ax, az, bx, bz, hw, wr.id]); } } }
  const hitRoadW = (x, z) => { for (const [ax, az, bx, bz, hw] of RDG.get(Math.floor(x / 24) + ',' + Math.floor(z / 24)) || []) {
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1, u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
    if (Math.hypot(ax + dx * u - x, az + dz * u - z) < hw) return true; } return false; };
  const hitOtherWater = (x, z, selfId) => { for (const [ax, az, bx, bz, hw, wid] of WTG.get(Math.floor(x / 24) + ',' + Math.floor(z / 24)) || []) {
    if (wid === selfId) continue;
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1, u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
    if (Math.hypot(ax + dx * u - x, az + dz * u - z) < hw) return true; } return false; };
  const twP = [], twN = [], twC = [];
  const addQuadW = (a, b, y0, y1, nx, nz, c0, c1) => {
    const q = [[a[0], y0, a[1], c0], [b[0], y0, b[1], c0], [b[0], y1, b[1], c1], [a[0], y1, a[1], c1]];
    for (const i of [0, 1, 2, 0, 2, 3]) { twP.push(q[i][0], q[i][1], q[i][2]); twN.push(nx, 0, nz); twC.push(...q[i][3]); }
  };
  const addTopW = (a0, b0, a1, b1, y, c) => {
    const q = [[a0[0], y, a0[1]], [b0[0], y, b0[1]], [b1[0], y, b1[1]], [a1[0], y, a1[1]]];
    for (const i of [0, 1, 2, 0, 2, 3]) { twP.push(q[i][0], q[i][1], q[i][2]); twN.push(0, 1, 0); twC.push(...c); }
  };
  const cWet = [0.22, 0.24, 0.22], cDry = [0.56, 0.55, 0.52], cCap = [0.64, 0.63, 0.60];
  /* Helper cakram penutup sambungan/tikungan sungai agar TIDAK ada celah segitiga lancip (pie-slice gap) saat 2 segmen kanal bertemu menyudut! */
  const waterDisk = (cx, cz, rad, y, id, seg = 16) => {
    const pos = [], nrm = [], uvw = [], rd = [], rd2 = [], mt = [], idx = [];
    pos.push(cx, y, cz); nrm.push(0, 1, 0); uvw.push(0, 0.5); rd.push(rad * 2, 1, 0); rd2.push(rad * 2, 0); mt.push(id, 0, -1, 0);
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * Math.PI * 2, px = cx + Math.cos(a) * rad, pz = cz + Math.sin(a) * rad;
      pos.push(px, y, pz); nrm.push(0, 1, 0); uvw.push(0, 0.5); rd.push(rad * 2, 1, 0); rd2.push(rad * 2, 0); mt.push(id, 0, -1, 0);
      if (i > 0) idx.push(0, i + 1, i);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
    g.setAttribute('aUvW', new THREE.Float32BufferAttribute(uvw, 2));
    g.setAttribute('aRoad', new THREE.Float32BufferAttribute(rd, 3));
    g.setAttribute('aRoad2', new THREE.Float32BufferAttribute(rd2, 2));
    g.setAttribute('aMeta', new THREE.Float32BufferAttribute(mt, 4));
    g.setIndex(idx);
    return g;
  };
  for (const r of REC.w) { const pl = new PL(pts2(r.p)); if (pl.L < 2) continue; const id = addFeat('w', r, pl.at(pl.L / 2), 2);
    Bwat.add(chunkKey(...pl.p[0]), ribbon(pl, r.w, 0.175, [r.w, 1, 0], [pl.L, 0], id)); Bbank.add(chunkKey(...pl.p[0]), ribbon(pl, r.w + 3.2, 0.155, [r.w + 3.2, 1, 4], [pl.L, 0], -1));
    /* Tutup mulus ujung & tikungan tajam sungai lebar (r.w >= 4.5) HANYA di dalam batas slab agar tepi kanal utara rata bersih! */
    if (r.w >= 4.5) {
      const ck = chunkKey(...pl.p[0]), inSlabW = ([px, pz]) => px > SX0 + 6 && px < SX1 - 6 && pz > SZ0 + 6 && pz < SZ1 - 6;
      if (inSlabW(pl.p[0])) Bwat.add(ck, waterDisk(pl.p[0][0], pl.p[0][1], r.w * 0.5, 0.175, id));
      if (inSlabW(pl.p[pl.p.length - 1])) Bwat.add(ck, waterDisk(pl.p[pl.p.length - 1][0], pl.p[pl.p.length - 1][1], r.w * 0.5, 0.175, id));
      for (let i = 1; i < pl.p.length - 1; i++) if (inSlabW(pl.p[i])) Bwat.add(ck, waterDisk(pl.p[i][0], pl.p[i][1], r.w * 0.5, 0.175, id, 12));
    }
    if (r.w >= 4.5 && pl.L >= 8) {
      const hw = r.w / 2 + 0.18, th = 0.42;
      /* Bangun turap beton PER SEGMEN dengan normal miter ter-clamp (maks 1.25x) -> NOL segitiga putih tajam melompati tikungan kanal! */
      const N = pl.normals().map(([nx, nz]) => {
        const ml = Math.hypot(nx, nz) || 1;
        return ml > 1.25 ? [nx * (1.25 / ml), nz * (1.25 / ml)] : [nx, nz];
      });
      for (let i = 0; i < pl.p.length - 1; i++) {
        const p0 = pl.p[i], p1 = pl.p[i + 1], dx = p1[0] - p0[0], dz = p1[1] - p0[1], segL = Math.hypot(dx, dz);
        if (segL < 1.0) continue;
        const tx = dx / segL, tz = dz / segL;
        for (const sd of [-1, 1]) {
          const aIn0 = [p0[0] + N[i][0] * sd * hw, p0[1] + N[i][1] * sd * hw];
          const bIn0 = [p1[0] + N[i + 1][0] * sd * hw, p1[1] + N[i + 1][1] * sd * hw];
          /* Buang segmen lipatan dalam (inner miter fold-back) yang bikin paku segitiga tajam! */
          const eDx = bIn0[0] - aIn0[0], eDz = bIn0[1] - aIn0[1], eLen = Math.hypot(eDx, eDz);
          if (eLen < 0.8 || eDx * tx + eDz * tz <= 0.4 * eLen) continue;
          const nSub = Math.max(1, Math.ceil(eLen / 4.5));
          for (let k = 0; k < nSub; k++) {
            const f0 = k / nSub, f1 = (k + 1) / nSub;
            const aIn = [aIn0[0] + eDx * f0, aIn0[1] + eDz * f0], bIn = [aIn0[0] + eDx * f1, aIn0[1] + eDz * f1];
            const mx = (aIn[0] + bIn[0]) * 0.5, mz = (aIn[1] + bIn[1]) * 0.5;
            if (hitRoadW(mx, mz) || hitOtherWater(mx, mz, r.id) || hitOtherWater(aIn[0], aIn[1], r.id) || hitOtherWater(bIn[0], bIn[1], r.id)) continue;
            const aOut = [aIn[0] + tz * sd * th, aIn[1] - tx * sd * th], bOut = [bIn[0] + tz * sd * th, bIn[1] - tx * sd * th];
            if (sd > 0) { addQuadW(bIn, aIn, 0.10, 0.58, -tz, tx, cWet, cDry); addQuadW(aOut, bOut, 0.10, 0.58, tz, -tx, cDry, cCap); addTopW(aIn, bIn, aOut, bOut, 0.58, cCap); }
            else { addQuadW(aIn, bIn, 0.10, 0.58, tz, -tx, cWet, cDry); addQuadW(bOut, aOut, 0.10, 0.58, -tz, tx, cDry, cCap); addTopW(bIn, aIn, bOut, aOut, 0.58, cCap); }
          }
        }
      }
    }
  }
  Bwat.flush(waterMat).forEach(m => PICK.push(m)); Bbank.flush(groundMat(3, { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: 3 }));
  if (twP.length) {
    const tg = new THREE.BufferGeometry();
    tg.setAttribute('position', new THREE.Float32BufferAttribute(twP, 3));
    tg.setAttribute('normal', new THREE.Float32BufferAttribute(twN, 3));
    tg.setAttribute('color', new THREE.Float32BufferAttribute(twC, 3));
    const tm = new THREE.Mesh(tg, patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0.02 }), 'turap'));
    tm.castShadow = true; tm.receiveShadow = true; scene.add(tm);
  }
}

/* ---------- rel KRL & KAI: viaduk layang Gambir (y=9 m) + koridor permukaan Duri–Tanah Abang–Manggarai & Tanah Abang–Merak ---------- */
loaderSet('Rel & Viaduk KAI/KRL…', 0.32); await tick0();
const RAILPL = [];
{
  /* 1) Jahit 7 celah putus OSM di koridor Tanah Abang (termasuk celah 42.5 m sepur 2 Merak, 2 wesel emplasemen utara Duri–Tanah Abang, & celah 0.5 m slab x=-1185) */
  const qInv = 1 / Qd;
  const railStitches = [
    { id: 'ta_stitch_merak2', n: 'Jalur Kereta Api Tanah Abang–Merak', y: 0, p: [-1834.0 * qInv, 387.0 * qInv, -1834.0 * qInv, 344.5 * qInv] },
    { id: 'ta_stitch_mri',    n: 'Jalur Kereta Api Tanah Abang–Manggarai', y: 0, p: [-1185.0 * qInv, 1919.5 * qInv, -1185.0 * qInv, 1920.0 * qInv] },
    { id: 'ta_stitch_yardN',  n: 'Jalur Kereta Api Duri–Tanah Abang', y: 0, p: [-1882.5 * qInv, -142.0 * qInv, -1884.0 * qInv, -151.0 * qInv] },
    { id: 'ta_stitch_yardW',  n: 'Jalur Kereta Api Duri–Tanah Abang', y: 0, p: [-1886.0 * qInv, -98.5 * qInv, -1882.5 * qInv, -99.0 * qInv] },
    { id: 'ta_stitch_north1', n: 'Jalur Kereta Api Duri–Tanah Abang', y: 0, p: [-1928.0 * qInv, -444.0 * qInv, -1923.0 * qInv, -417.0 * qInv] },
    { id: 'ta_stitch_north2', n: 'Jalur Kereta Api Duri–Tanah Abang', y: 0, p: [-1919.5 * qInv, -406.0 * qInv, -1916.0 * qInv, -376.5 * qInv] },
    { id: 'ta_stitch_depo',   n: 'Sepur Depo Lokomotif Tanah Abang', y: 0, p: [-1908.5 * qInv, 998.5 * qInv, -1923.5 * qInv, 985.5 * qInv] },
  ];
  for (const st of railStitches) REC.l.push(st);

  const gb = new GB(), BbGnd = new Buckets(), BbElev = new Buckets();
  const STEEL_BR = patch(new THREE.MeshStandardMaterial({ color: 0x3b424a, roughness: 0.48, metalness: 0.58 }), 'railSteelBr');
  const BUF_RED = patch(new THREE.MeshStandardMaterial({ color: 0xc62828, roughness: 0.55, metalness: 0.18 }), 'railBufRed');
  const BUF_WHT = patch(new THREE.MeshStandardMaterial({ color: 0xe6e4dc, roughness: 0.65, metalness: 0.1 }), 'railBufWht');
  const steelParts = [], bufRedP = [], bufWhtP = [];
  /* Indeks sungai/kanal (r.w >= 4.5) untuk otomatis membangun jembatan baja pelat + dek menerus di SEMUA perlintasan rel-kali (termasuk koridor Tomang / BKB!) */
  const WRG = new Map();
  for (const wr of REC.w) {
    if ((wr.w || 0) < 4.5 || !wr.p) continue;
    const wp = pts2(wr.p), hw = (wr.w || 6) * 0.5 + 1.2;
    for (let i = 0; i < wp.length - 1; i++) {
      const [ax, az] = wp[i], [bx, bz] = wp[i + 1];
      for (let gx = Math.floor((Math.min(ax, bx) - hw) / 32); gx <= Math.floor((Math.max(ax, bx) + hw) / 32); gx++)
        for (let gz = Math.floor((Math.min(az, bz) - hw) / 32); gz <= Math.floor((Math.max(az, bz) + hw) / 32); gz++) {
          const k = gx + ',' + gz; if (!WRG.has(k)) WRG.set(k, []); WRG.get(k).push([ax, az, bx, bz, hw]);
        }
    }
  }
  const overWaterR = (x, z) => {
    for (const [ax, az, bx, bz, hw] of WRG.get(Math.floor(x / 32) + ',' + Math.floor(z / 32)) || []) {
      const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1, u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
      if (Math.hypot(ax + dx * u - x, az + dz * u - z) < hw) return true;
    }
    return false;
  };
  let ri = 0;
  for (const r of REC.l) {
    const pl = new PL(pts2(r.p)); if (pl.L < 0.4) continue;
    /* 4 jembatan kanal pendek di Tanah Abang (y=8 di OSM, tersambung ke rel y=0!) JANGAN melayang 8 m -> ubah jadi jembatan baja rendah rata rel! */
    const isLowCanalBr = (r.y || 0) > 0 && (r.y || 0) < 8.5;
    if (isLowCanalBr) r.y = 0;
    const y = r.y || 0, id = addFeat('l', r, pl.at(pl.L / 2), y + 4);
    const rw = y >= 8.5 ? 5.2 : 3.45;
    /* Naikkan yRib rel permukaan ke 0.275+ m (di atas permukaan air 0.175 m & bank 0.155 m -> NOL rel tenggelam terputus di perlintasan kanal Tomang!) */
    const yRib = y >= 8.5 ? (y + 0.3) : (isLowCanalBr ? 0.30 : 0.275 + (ri++ % 5) * 0.004);
    (y >= 8.5 ? BbElev : BbGnd).add(chunkKey(...pl.p[0]), ribbon(pl, rw, yRib, [rw, 1, 0], [pl.L, 0], id));
    if (y >= 8.5) {
      gb.meta = [id, 0, -1, 0];
      for (const side of [pl.offset(2.8), pl.offset(-2.8)]) for (let i = 0; i < side.p.length - 1; i++) { const a = side.p[i], b = side.p[i + 1]; gb.walls([a, b, [b[0] + 0.01, b[1]], [a[0] + 0.01, a[1]]], y - 1.4, y + 1.0, [7, 4, 0, 99], 3); }
      for (let s = 10; s < pl.L - 6; s += 22) { const [x, z, tx, tz] = pl.at(s); PIERS.push([x, z, Math.atan2(-tz, tx), y - 1.4, 5.5]); }
    } else if (isLowCanalBr) {
      /* gelagar pelat baja sisi kiri-kanan jembatan kereta Banjir Kanal Barat / Kali Krukut (rata permukaan rel, nol tebing 8 m!) */
      for (let i = 0; i < pl.p.length - 1; i++) {
        const a = pl.p[i], b = pl.p[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], sl = Math.hypot(dx, dz); if (sl < 0.5) continue;
        const ang = Math.atan2(-dz, dx), mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, nx = dz / sl, nz = -dx / sl;
        for (const sd of [-2.05, 2.05]) {
          const g = new THREE.BoxGeometry(sl + 0.4, 1.45, 0.34).rotateY(ang).translate(mx + nx * sd, 0.85, mz + nz * sd);
          g.deleteAttribute('uv'); steelParts.push(g.toNonIndexed());
        }
        const deck = new THREE.BoxGeometry(sl + 0.4, 0.42, 4.3).rotateY(ang).translate(mx, 0.06, mz);
        deck.deleteAttribute('uv'); steelParts.push(deck.toNonIndexed());
      }
    } else {
      /* Deteksi otomatis SEMUA perlintasan rel permukaan menyeberangi kanal/sungai (mis. w494047093 & w497608688 di Tomang):
         bangun dek beton-baja + gelagar pelat baja sisi kiri-kanan agar jembatan kereta nyambung mulus persis jalan sebelah! */
      let inSpan = false, s0 = 0;
      const emitRailBridge = (aS, bS) => {
        const sa = Math.max(0, aS - 1.4), sb = Math.min(pl.L, bS + 1.4), sl = sb - sa;
        if (sl < 3.5) return;
        const [x0, z0] = pl.at(sa), [x1, z1] = pl.at(sb);
        const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz); if (L < 3.0) return;
        const ang = Math.atan2(-dz, dx), mx = (x0 + x1) * 0.5, mz = (z0 + z1) * 0.5, nx = dz / L, nz = -dx / L;
        const deck = new THREE.BoxGeometry(L + 0.6, 0.24, 3.85).rotateY(ang).translate(mx, 0.14, mz);
        deck.deleteAttribute('uv'); steelParts.push(deck.toNonIndexed());
        for (const sd of [-1.98, 1.98]) {
          const gr = new THREE.BoxGeometry(L + 0.8, 0.92, 0.28).rotateY(ang).translate(mx + nx * sd, 0.62, mz + nz * sd);
          gr.deleteAttribute('uv'); steelParts.push(gr.toNonIndexed());
        }
      };
      for (let s = 0; s <= pl.L; s += 2.0) {
        const [rx, rz] = pl.at(s), ov = overWaterR(rx, rz);
        if (ov && !inSpan) { inSpan = true; s0 = s; }
        else if (!ov && inSpan) { inSpan = false; emitRailBridge(s0, s); }
      }
      if (inSpan) emitRailBridge(s0, pl.L);
    }
    RAILPL.push({ pl, y, r });
  }
  /* Sepur badug (buffer stop merah-putih) di ujung buntu rel Depo Lokomotif Tanah Abang agar rel buntu tampak rapi tuntas! */
  const BADUG_ENDS = [
    ['w1217668324', 1], ['w1217668325', 1],
  ];
  for (const [bid, end] of BADUG_ENDS) {
    const it = RAILPL.find(x => x.r.id === bid); if (!it) continue;
    const p = it.pl.p, a = end ? p[p.length - 1] : p[0], b = end ? p[p.length - 2] : p[1];
    const ang = Math.atan2(-(a[1] - b[1]), a[0] - b[0]);
    const gR = new THREE.BoxGeometry(0.55, 1.15, 2.55).rotateY(ang).translate(a[0], 0.72, a[1]); gR.deleteAttribute('uv'); bufRedP.push(gR.toNonIndexed());
    const gW = new THREE.BoxGeometry(0.62, 0.28, 2.60).rotateY(ang).translate(a[0], 0.92, a[1]); gW.deleteAttribute('uv'); bufWhtP.push(gW.toNonIndexed());
  }
  /* Rel permukaan datar castShadow = false; dek viaduk KRL layang tetap castShadow = true agar matahari TIDAK tembus viaduk! */
  const railMat = groundMat(4);
  BbGnd.flush(railMat, { cast: false }).forEach(m => PICK.push(m));
  BbElev.flush(railMat, { cast: true }).forEach(m => PICK.push(m));
  if (gb.p.length) { const m = new THREE.Mesh(gb.build(), buildingMat()); m.castShadow = m.receiveShadow = true; scene.add(m); }
  if (steelParts.length) { const m = new THREE.Mesh(mergeGeometries(steelParts), STEEL_BR); m.castShadow = m.receiveShadow = true; scene.add(m); }
  if (bufRedP.length) { const m = new THREE.Mesh(mergeGeometries(bufRedP), BUF_RED); m.castShadow = true; scene.add(m); }
  if (bufWhtP.length) { const m = new THREE.Mesh(mergeGeometries(bufWhtP), BUF_WHT); scene.add(m); }
}
/* pilar tidak boleh berdiri di badan jalan permukaan atau di rel: dulu pilar ditanam tiap 24 m tanpa melihat apa yang ada di bawah */
{ const G = new Map(), C = 25, add = (a, b, hw) => { for (let cx = Math.floor((Math.min(a[0], b[0]) - hw) / C); cx <= Math.floor((Math.max(a[0], b[0]) + hw) / C); cx++) for (let cz = Math.floor((Math.min(a[1], b[1]) - hw) / C); cz <= Math.floor((Math.max(a[1], b[1]) + hw) / C); cz++) { const k = cx + ',' + cz; if (!G.has(k)) G.set(k, []); G.get(k).push([a, b, hw]); } };
  for (const rd of ROADS) if ((!rd.r.y || rd.r.underpass) && (ROADCLS[rd.r.c] || [0, 0])[1] >= 1) { const p = rd.pl.p; for (let i = 0; i < p.length - 1; i++) add(p[i], p[i + 1], rd.r.w / 2 + (rd.r.underpass ? 2.4 : 1.0)); }
  for (const r of REC.l) if (!r.y) { const p = pts2(r.p); for (let i = 0; i < p.length - 1; i++) add(p[i], p[i + 1], 3.5); }
  const hit = (x, z) => (G.get(Math.floor(x / C) + ',' + Math.floor(z / C)) || []).some(([a, b, hw]) => { const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1, u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2)); return Math.hypot(a[0] + dx * u - x, a[1] + dz * u - z) < hw; });
  const before = PIERS.length; for (let i = PIERS.length - 1; i >= 0; i--) if (hit(PIERS[i][0], PIERS[i][1])) PIERS.splice(i, 1); window.__piersDropped = before - PIERS.length; }

  Object.assign(ctx, {
    DRIVE_ANY, FLY_DECKS, JPO_CLEAR, KALI_PARAPETS, LAMPS, PIERS, RAILPL, ROADCLS, ROADS, SIDEWALK, TOMANG_PARAPETS, TOMANG_UP_BUSWAY_ID, TOMANG_UP_DATA, TOMANG_UP_GORE_ID, nearParallelFly3D
  });
}
