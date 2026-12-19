/**
 * Modular Indonesian Rail & Rapid Transit Simulation Engine (`src/sim/rail/rail-engine.js`).
 *
 * Extracted cleanly out of `trains-peds-life.js` as Layer 4 Rail Domain:
 * KRL Commuter Line (Bogor, Cikarang, Rangkasbitung), KAI Eksekutif (Stasiun Gambir),
 * KA Bandara Soekarno-Hatta, MRT Jakarta Ratangga, LRT Jabodebek, level crossings & doors.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { trackBand, trackNeighbours } from '../../world/rail-pairs.js';
import { createRailCrossingSystem } from '../rail-crossings.js';
import { buildIndonesianTrainAssets } from '../train-models.js';
import { attachCpuDropOnUpload } from '../../world/tile-stream-manager.js';
import { JAKARTA_RAIL_SERVICES } from '../../world/arch/rail-station-frame.js';
import { stepRailKinematics } from '../unified-agent-kernel.js';

export async function initRailEngine(ctx, { wCtx = ctx.worldContext, txMgr = ctx.tripTransactions } = {}) {
  const {
    CFG, CITY_SCHED, PL, R, RAILPL, REC, ROADS, SLAB_CLIP, STOPS, SX0, SX1, SZ0, SZ1, U,
    WORLD_ANCHORS, beamGeo, centroid, inView, loaderSet, orient, patch, pts2, renderer, rep, rr, scene, spireM, tick0, toXZ,
  } = ctx;
const TRAINS = [];
const RAIL_STATIONS = [];
{
  const near = (pl, x, z) => { let b = 1e9, bs = 0, bp = null; for (let i = 0; i < pl.p.length - 1; i++) { const a = pl.p[i], c = pl.p[i + 1], dx = c[0] - a[0], dz = c[1] - a[1], l2 = dx * dx + dz * dz || 1, u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2)), px = a[0] + dx * u, pz = a[1] + dz * u, d = Math.hypot(px - x, pz - z); if (d < b) { b = d; bs = pl.c[i] + u * Math.sqrt(l2); bp = [px, pz]; } } return [b, bs, bp]; };
  const atEdge = p => Math.min(p[0] - SX0, SX1 - p[0], p[1] - SZ0, SZ1 - p[1]) < 8;
  /* 1) Bangun graf rel berklaster 2.2 m (anti putus di sambungan 0.5 m & wesel Tanah Abang!) */
  const rNodes = [];
  const addRN = (pt, y) => {
    const yg = y > 4 ? 1 : 0; let best = -1, bd = 2.2;
    for (let i = 0; i < rNodes.length; i++) {
      if (rNodes[i].yg !== yg) continue;
      const d = Math.hypot(rNodes[i].x - pt[0], rNodes[i].z - pt[1]);
      if (d < bd) { bd = d; best = i; }
    }
    if (best >= 0) return best;
    rNodes.push({ x: pt[0], z: pt[1], yg, edges: [] }); return rNodes.length - 1;
  };
  const segDir = (p, fromEnd) => {
    const a = fromEnd ? p[p.length - 1] : p[0], b = fromEnd ? p[p.length - 2] : p[1];
    const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
    return [dx / l, dz / l];
  };
  RAILPL.forEach((seg, si) => {
    if (seg.pl.p.length < 2) return;
    const n0 = addRN(seg.pl.p[0], seg.y), n1 = addRN(seg.pl.p[seg.pl.p.length - 1], seg.y);
    if (n0 === n1) return;
    const d0 = segDir(seg.pl.p, 0), d1 = segDir(seg.pl.p, 1);
    rNodes[n0].edges.push({ to: n1, si, rev: false, len: seg.pl.L, outD: d0, inD: [-d1[0], -d1[1]] });
    rNodes[n1].edges.push({ to: n0, si, rev: true,  len: seg.pl.L, outD: d1, inD: [-d0[0], -d0[1]] });
  });
  const findRailRoute = (src, dst, avoidIds = null) => {
    const dist = new Map(), prev = new Map(), pq = [];
    for (const e of rNodes[src].edges) {
      const k = e.to + ':' + e.si + ':' + (e.rev ? 1 : 0);
      const pen = avoidIds?.has(RAILPL[e.si]?.r?.id) ? 6000 : 0;
      dist.set(k, e.len + pen); prev.set(k, { from: null, e }); pq.push([e.len + pen, k, e.to, e.inD]);
    }
    while (pq.length) {
      let bi = 0; for (let k = 1; k < pq.length; k++) if (pq[k][0] < pq[bi][0]) bi = k;
      const [d, key, u, arrD] = pq.splice(bi, 1)[0];
      if (d > dist.get(key)) continue;
      if (u === dst) { const path = []; let cur = key; while (cur) { const st = prev.get(cur); path.push(st.e); cur = st.from; } return path.reverse(); }
      for (const e of rNodes[u].edges) {
        const dot = arrD[0] * e.outD[0] + arrD[1] * e.outD[1];
        if (dot < 0.55) continue; // cegah putar balik di wesel!
        const pen = avoidIds?.has(RAILPL[e.si]?.r?.id) ? 6000 : 0;
        const nd = d + e.len + (1 - dot) * 400 + pen;
        const nk = e.to + ':' + e.si + ':' + (e.rev ? 1 : 0);
        if (nd < (dist.get(nk) ?? 1e12)) { dist.set(nk, nd); prev.set(nk, { from: key, e }); pq.push([nd, nk, e.to, e.inD]); }
      }
    }
    return null;
  };
  const buildChain = path => {
    let pts = [], ys = [];
    for (const e of path) {
      let q = RAILPL[e.si].pl.p.slice(); if (e.rev) q.reverse();
      const qy = q.map(() => RAILPL[e.si].y);
      if (!pts.length) { pts = q; ys = qy; } else { pts = pts.concat(q.slice(1)); ys = ys.concat(qy.slice(1)); }
    }
    const pl = new PL(pts);
    const yAt = s => {
      let lo = 0;
      while (lo < pl.c.length - 2 && pl.c[lo + 1] < s) lo++;
      const s0 = pl.c[lo], s1 = pl.c[lo + 1];
      const u = s1 > s0 ? Math.max(0, Math.min(1, (s - s0) / (s1 - s0))) : 0;
      return ys[lo] + (ys[Math.min(ys.length - 1, lo + 1)] - ys[lo]) * u;
    };
    return { pl, yAt, isElev: ys[0] > 4 };
  };
  /* Temukan portal tepi slab & pasangkan 6 koridor utama secara unik (2 Viaduk Bogor + 2 Duri-Tanah Abang-Manggarai + 2 Duri-Tanah Abang-Merak) */
  const portals = []; rNodes.forEach((nd, ni) => { if (atEdge([nd.x, nd.z])) portals.push(ni); });
  const nearP = (x, z, yg) => {
    let best = -1, bd = 260;
    for (const ni of portals) { if (rNodes[ni].yg !== yg) continue; const d = Math.hypot(rNodes[ni].x - x, rNodes[ni].z - z); if (d < bd) { bd = d; best = ni; } }
    return best;
  };
  const GAMBIR_THROUGH_TRACKS = new Set(['w1311268015', 'w1311268016']);
  const CORR_SPECS = [
    /* Viaduk Layang Utara-Selatan: KRL Bogor (Jalur 2 & 3 sepur lurus ekspres Gambir) + KAI Jarak Jauh Eksekutif (Jalur 1 & 4 peron Terminal Gambir!) */
    { name: 'Bogor-A',       a: [1185, 1201],  b: [310, -1985],  yg: 1, kaiMix: false, kaiOnly: false, nTrains: 2 },
    { name: 'Bogor-B',       a: [306, -1985],  b: [1185, 1207],  yg: 1, kaiMix: false, kaiOnly: false, nTrains: 2 },
    { name: 'KAI-Gambir-NB', a: [1185, 1201],  b: [310, -1985],  yg: 1, kaiMix: true,  kaiOnly: true,  nTrains: 1, avoidIds: GAMBIR_THROUGH_TRACKS },
    { name: 'KAI-Gambir-SB', a: [306, -1985],  b: [1185, 1207],  yg: 1, kaiMix: true,  kaiOnly: true,  nTrains: 1, avoidIds: GAMBIR_THROUGH_TRACKS },
    /* Koridor Permukaan Lintas Lingkar Cikarang (Duri–Tanah Abang–Karet–BNI City–Sudirman–Manggarai) + KA Bandara Soekarno-Hatta */
    { name: 'Cikarang-A',    a: [-2831,-1984], b: [1185, 2409],  yg: 0, kaiMix: true,  kaiOnly: false, nTrains: 3 },
    { name: 'Cikarang-B',    a: [1185, 2415],  b: [-2834,-1984], yg: 0, kaiMix: true,  kaiOnly: false, nTrains: 3 },
    /* Koridor Lintas Rangkasbitung / Green Line (Tanah Abang–Palmerah–Serpong–Rangkasbitung Banten) */
    { name: 'Rangkas-A',     a: [-2831,-1984], b: [-4450, 4947], yg: 0, kaiMix: false, kaiOnly: false, nTrains: 3 },
    { name: 'Rangkas-B',     a: [-4450, 4937], b: [-2834,-1984], yg: 0, kaiMix: false, kaiOnly: false, nTrains: 3 },
  ];
  const MAIN = [];
  for (const sp of CORR_SPECS) {
    const pA = nearP(sp.a[0], sp.a[1], sp.yg), pB = nearP(sp.b[0], sp.b[1], sp.yg);
    if (pA < 0 || pB < 0 || pA === pB) continue;
    const rt = findRailRoute(pA, pB, sp.avoidIds || null);
    if (!rt) continue;
    const ch = buildChain(rt);
    ch.corrName = sp.name; ch.kaiMix = sp.kaiMix; ch.kaiOnly = !!sp.kaiOnly; ch.nTrains = sp.nTrains || 2; ch.dir = 1;
    ch.serviceMeta = JAKARTA_RAIL_SERVICES[sp.name] || null;
    MAIN.push(ch);
  }
  /* Koridor Layang MRT Jakarta Jalur Utara-Selatan (Ratangga): Portal Sisingamangaraja -> Stasiun MRT ASEAN -> Stasiun MRT Blok M BCA -> Selatan!
     Perpanjang 26 m ke utara masuk ke ruang gelap terowongan (z=5508..5534) agar moncong Ratangga meluncur keluar-masuk mulus tanpa pop-in! */
  for (const [mrtId, mrtName] of [['w898547116', 'MRT-NS-South'], ['w898547118', 'MRT-NS-North']]) {
    const seg = RAILPL.find(x => x.r?.id === mrtId);
    if (!seg || seg.pl.L < 200) continue;
    const rawPts = seg.pl.p.slice();
    const isSB = mrtId === 'w898547116';
    const extPts = isSB
      ? [[rawPts[0][0], 5508.0], [rawPts[0][0], 5521.0], ...rawPts]
      : [...rawPts, [rawPts[rawPts.length - 1][0], 5521.0], [rawPts[rawPts.length - 1][0], 5508.0]];
    const mrtPl = new PL(extPts);
    const yAtMrt = s => {
      const z = mrtPl.at(Math.max(0, Math.min(mrtPl.L, s)))[1];
      const t = Math.max(0, Math.min(1, (z - 5534) / 196));
      return 0.25 + (11.5 - 0.25) * (t * t * (3 - 2 * t));
    };
    MAIN.push({
      pl: mrtPl, yAt: yAtMrt, isElev: true, isMRT: true,
      corrName: mrtName, kaiMix: false, nTrains: 2, dir: 1,
      serviceMeta: JAKARTA_RAIL_SERVICES[mrtName] || null,
    });
  }
  /* Koridor Layang LRT Jabodebek (Lintas Bekasi & Cibubur: Dukuh Atas BSI <-> Setiabudi <-> Rasuna Said <-> Kuningan <-> Longspan +15.8 m <-> Pancoran) */
  const yOfLrt = ctx.yOfLrt || (() => 10.5);
  const buildOrderedRailChain = (idList, yOfFn) => {
    const segs = idList.map(id => RAILPL.find(x => x.r?.id === id)).filter(Boolean);
    if (segs.length < 2) return null;
    const d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
    let pts = segs[0].pl.p.slice();
    const s1a = segs[1].pl.p[0], s1b = segs[1].pl.p[segs[1].pl.p.length - 1];
    const startMin = Math.min(d2(pts[0], s1a), d2(pts[0], s1b));
    const endMin = Math.min(d2(pts[pts.length - 1], s1a), d2(pts[pts.length - 1], s1b));
    if (startMin < endMin) pts.reverse();
    for (let i = 1; i < segs.length; i++) {
      let q = segs[i].pl.p.slice();
      const tail = pts[pts.length - 1];
      if (d2(q[q.length - 1], tail) < d2(q[0], tail)) q.reverse();
      if (Math.hypot(q[0][0] - tail[0], q[0][1] - tail[1]) < 0.8) pts = pts.concat(q.slice(1));
      else pts = pts.concat(q);
    }
    const pl = new PL(pts);
    const yAt = s => {
      const p = pl.at(Math.max(0, Math.min(pl.L, s)));
      return yOfFn(p[0], p[1]);
    };
    return { pl, yAt, isElev: true, isLRT: true };
  };
  let lrtSB = null, lrtNB = null, lrtNB_raw = null, lrtDukuhNB = 0, lrtDukuhSB = 0;
  {
    const LRT_SB_IDS = ['w1422433005', 'w1553689669', 'w1553689670', 'w1553689671', 'w1553689672', 'w1553689673', 'w1553689674', 'w1553689675', 'w1361642970', 'w1361642973', 'w1553689676'];
    const LRT_NB_IDS = ['w1553689686', 'w497958415', 'w1361642972', 'w1553689687', 'w1553689688', 'w1553689689', 'w1553689690', 'w1361642971', 'w1553689692', 'w1553689691', 'w1422433004'];
    const rawSB = buildOrderedRailChain(LRT_SB_IDS, yOfLrt);
    const rawNB = buildOrderedRailChain(LRT_NB_IDS, yOfLrt);
    if (rawSB && rawNB && rawSB.pl.L > 1500 && rawNB.pl.L > 1500) {
      lrtSB = rawSB;
      lrtNB_raw = rawNB;
      lrtDukuhSB = near(lrtSB.pl, -209, 2348)[1];
      lrtDukuhNB = near(rawNB.pl, -209, 2348)[1];
      /* Bangun wesel gunting (scissors crossover) mulus dari jalur LRT-NB barat Stasiun Dukuh Atas BSI
         masuk ke sepur badug pembalik LRT-SB (berhenti 26 m sebelum buffer stop, lalu berbalik arah tanpa teleport!) */
      const sCrossStart = Math.min(rawNB.pl.L - 120, lrtDukuhNB + 72);
      const sCrossEndSB = Math.max(138, lrtDukuhSB - 152);
      const sTailStopSB = 26;
      const nbPts = [];
      for (let i = 0; i < rawNB.pl.p.length; i++) {
        if (rawNB.pl.c[i] < sCrossStart - 1) nbPts.push(rawNB.pl.p[i]);
        else break;
      }
      const pA = rawNB.pl.at(sCrossStart), pB = lrtSB.pl.at(sCrossEndSB);
      const pA0 = [pA[0], pA[1]], pB0 = [pB[0], pB[1]];
      nbPts.push(pA0);
      for (let k = 1; k <= 8; k++) {
        const u = k / 9;
        const sm = u * u * (3 - 2 * u);
        /* Interpolasi lurus sepanjang track + pergeseran lateral S-curve mulus */
        const pNbU = rawNB.pl.at(Math.min(rawNB.pl.L, sCrossStart + u * 82));
        const pSbU = lrtSB.pl.at(Math.max(sTailStopSB + 10, sCrossEndSB + (1 - u) * 82));
        nbPts.push([pNbU[0] * (1 - sm) + pSbU[0] * sm, pNbU[1] * (1 - sm) + pSbU[1] * sm]);
      }
      nbPts.push(pB0);
      for (let s = sCrossEndSB - 12; s > sTailStopSB + 2; s -= 12) {
        const q = lrtSB.pl.at(s); nbPts.push([q[0], q[1]]);
      }
      const pEnd = lrtSB.pl.at(sTailStopSB); nbPts.push([pEnd[0], pEnd[1]]);
      const nbPl = new PL(nbPts);
      lrtNB = {
        pl: nbPl,
        yAt: s => { const p = nbPl.at(Math.max(0, Math.min(nbPl.L, s))); return yOfLrt(p[0], p[1]); },
        isElev: true, isLRT: true, isLrtNB: true, lrtTailStopSB: sTailStopSB,
        corrName: 'LRT-Jabodebek-NB', kaiMix: false, nTrains: 2, dir: 1,
        serviceMeta: JAKARTA_RAIL_SERVICES['LRT-Jabodebek-NB'] || null,
      };
      lrtSB.isLrtSB = true;
      lrtSB.lrtTailStopSB = sTailStopSB;
      lrtSB.corrName = 'LRT-Jabodebek-SB';
      lrtSB.serviceMeta = JAKARTA_RAIL_SERVICES['LRT-Jabodebek-SB'] || null;
      lrtSB.kaiMix = false;
      lrtSB.nTrains = 2;
      lrtSB.dir = 1;
      lrtNB.pairCorr = lrtSB;
      lrtSB.pairCorr = lrtNB;
      lrtNB.dukuhS = lrtDukuhNB;
      lrtSB.dukuhS = lrtDukuhSB;
      MAIN.push(lrtNB, lrtSB);
    }
  }
  /* Hubungkan koridor yang berbagi rel fisik sama di ruas Duri <-> Tanah Abang agar dispatch & pacing anti-tabrakan bekerja lintas koridor! */
  {
    const byN = Object.fromEntries(MAIN.map(c => [c.corrName, c]));
    if (byN['Cikarang-A'] && byN['Rangkas-A']) {
      byN['Cikarang-A'].sharedTrunkCorr = byN['Rangkas-A']; byN['Cikarang-A'].sharedTrunkMode = 'start';
      byN['Rangkas-A'].sharedTrunkCorr  = byN['Cikarang-A']; byN['Rangkas-A'].sharedTrunkMode  = 'start';
    }
    if (byN['Cikarang-B'] && byN['Rangkas-B']) {
      byN['Cikarang-B'].sharedTrunkCorr = byN['Rangkas-B']; byN['Cikarang-B'].sharedTrunkMode = 'end';
      byN['Rangkas-B'].sharedTrunkCorr  = byN['Cikarang-B']; byN['Rangkas-B'].sharedTrunkMode  = 'end';
    }
    /* Interlocking Viaduk Bogor <-> KAI Jarak Jauh Gambir (KRL menyalip bersih saat KAI berhenti di sepur belok Jalur 1 & 4 Gambir!) */
    if (byN['Bogor-A'] && byN['KAI-Gambir-NB']) {
      byN['Bogor-A'].sharedTrunkCorr = byN['KAI-Gambir-NB']; byN['Bogor-A'].sharedTrunkMode = 'gambir_bypass';
      byN['KAI-Gambir-NB'].sharedTrunkCorr = byN['Bogor-A']; byN['KAI-Gambir-NB'].sharedTrunkMode = 'gambir_bypass';
    }
    if (byN['Bogor-B'] && byN['KAI-Gambir-SB']) {
      byN['Bogor-B'].sharedTrunkCorr = byN['KAI-Gambir-SB']; byN['Bogor-B'].sharedTrunkMode = 'gambir_bypass';
      byN['KAI-Gambir-SB'].sharedTrunkCorr = byN['Bogor-B']; byN['KAI-Gambir-SB'].sharedTrunkMode = 'gambir_bypass';
    }
  }
  /* Daftar stasiun pemberhentian presisi 1:1 dengan geometri gedung/kanopi stasiun 3D aktual!
     (KAI Eksekutif HANYA Gambir, KA Bandara ARS HANYA Tanah Abang & BNI City, KRL skip Gambir, MRT & LRT khusus jalurnya!) */
  const gambirXZ = ctx.state.GAMBIR?.c || [341.9, -778.3];
  const juandaXZ = ctx.state.JUANDA?.c || [325.3, -1842.0];
  const STN = [];
  const addStn = (name, pt, services, kind, y, extra = null) => {
    if (STN.some(s => Math.hypot(s[1][0] - pt[0], s[1][1] - pt[1]) < 95 && s[2].some(sv => services.includes(sv)))) return;
    STN.push([name, pt, services]);
    RAIL_STATIONS.push({ name: name || 'Stasiun', x: pt[0], y, z: pt[1], kind, services, ...(extra || {}) });
  };
  /* Stasiun resmi dengan koordinat pusat peron/kanopi 3D terverifikasi! */
  addStn('Stasiun Juanda', juandaXZ, ['krl'], 'krl', 10.2);
  addStn('Stasiun Gambir', gambirXZ, ['kai'], 'kai', 10.2, { capacity: 520, area: 6500 });
  addStn('Stasiun Gondangdia', [570.5, 271.4], ['krl'], 'krl', 10.2);
  addStn('Stasiun Tanah Abang Baru', [-1861.5, -30.0], ['krl'], 'krl', 1.5, { portalX: -1811.5, portalZ: -25.5, capacity: 900, area: 9200 }); /* tepat di tengah Hall Utama Baru 188 m + portal Rotunda Timur */
  addStn('Stasiun Karet', [-1265.8, 1909.5], ['krl'], 'krl', 1.5);
  addStn('Stasiun BNI City (Sudirman Baru)', [-794.3, 2001.6], ['krl', 'ars'], 'ars', 1.5);
  addStn('Stasiun Sudirman', [-400.1, 2086.7], ['krl'], 'krl', 1.5);
  addStn('Stasiun Palmerah', [-3338.2, 2634.4], ['krl'], 'krl', 1.5);
  addStn('Stasiun MRT ASEAN', [-3217.8, 6079.1], ['mrt'], 'mrt', 11.5);
  addStn('Stasiun MRT Blok M BCA', [-3256.9, 6719.5], ['mrt'], 'mrt', 11.5);
  addStn('Stasiun LRT Dukuh Atas BSI', [-209.1, 2347.8], ['lrt'], 'lrt', 10.5);
  addStn('Stasiun LRT Setiabudi', [296.6, 2838.0], ['lrt'], 'lrt', 10.5);
  addStn('Stasiun LRT Rasuna Said', [525.2, 4207.6], ['lrt'], 'lrt', 10.5);
  addStn('Stasiun LRT Kuningan', [630.1, 5001.5], ['lrt'], 'lrt', 10.5);
  /* Tambahkan HANYA stasiun KRL OSM bernama lain (Cikini/Sawah Besar bila masuk slab); abaikan poligon tanpa nama agar nol stop hantu di tengah rel! */
  for (const r of REC.b) {
    if (r.t !== 'train_station' || !r.n || /Gambir|MRT|LRT|BNI|Sudirman|Karet|Tanah Abang|Palmerah|Juanda|Gondangdia/i.test(r.n)) continue;
    const pt = centroid(orient(r.r.map(pts2))[0]);
    const isElevStn = /Gondangdia|Juanda|Sawah Besar|Cikini/i.test(r.n);
    addStn(r.n, pt, ['krl'], 'krl', isElevStn ? 10.2 : 1.5);
  }
  for (const c of MAIN) {
    c.stopsBySvc = {};
    c.stopMetaBySvc = {};
    for (const svc of ['krl', 'kai', 'ars', 'mrt', 'lrt']) {
      const snapR = svc === 'lrt' ? 46 : 58; /* 58 m memastikan seluruh 6 jalur Stasiun Tanah Abang Baru & multi-jalur lain terikat 100%! */
      const raw = STN.filter(st => st[2].includes(svc))
        .map(([n, p]) => { const [d, s, bp] = near(c.pl, p[0], p[1]); return { name: n, d, s, x: bp ? bp[0] : p[0], z: bp ? bp[1] : p[1] }; })
        .filter(item => item.d < snapR)
        .sort((a, b) => a.s - b.s);
      const dedup = [], meta = [];
      for (const item of raw) {
        if (!dedup.length || item.s - dedup[dedup.length - 1] > 240) {
          dedup.push(item.s);
          meta.push(item);
        }
      }
      c.stopsBySvc[svc] = dedup;
      c.stopMetaBySvc[svc] = meta;
    }
    c.stops = c.isLRT ? c.stopsBySvc.lrt : c.isMRT ? c.stopsBySvc.mrt : c.stopsBySvc.krl;
  }
  const CH = MAIN.slice();
  const NCAR = 8, PITCH = 20.5, LEN = NCAR * PITCH, VMAX = 16.5, ACC = 0.75, DEC = 0.9;
  /* material KRL & KAI: stainless metalik, vinyl livery doff, kaca licin; interior menyala di malam hari; dipotong mulus di tepi slab */
  const CLIP = SLAB_CLIP;
  const krlMat = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.3, clippingPlanes: CLIP, clipShadows: true }), 'krl', sh => {
    sh.vertexShader = rep(sh.vertexShader, '#include <common>', '#include <common>\nattribute float aLight; attribute float aMat; varying float vLight; varying float vMat;');
    sh.vertexShader = rep(sh.vertexShader, '#include <begin_vertex>', '#include <begin_vertex>\nvLight = aLight; vMat = aMat;');
    sh.fragmentShader = rep(sh.fragmentShader, '#include <common>', '#include <common>\nvarying float vLight; varying float vMat;');
    sh.fragmentShader = rep(sh.fragmentShader, '#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      float _kWet = wetAt(vWPos.xz);
      float _kRain = rainAt(vWPos.xz);
      roughnessFactor = vMat > 1.5 ? 0.06 : vMat > 0.5 ? 0.3 + 0.08 * vnoise(vWPos.xz * 3.0 + vWPos.y) : 0.5;
      roughnessFactor = mix(roughnessFactor, min(roughnessFactor, mix(0.14, 0.22, clamp(_kRain, 0.0, 1.0))), _kWet * 0.72);
      diffuseColor.rgb *= (1.0 - 0.14 * _kWet * (1.0 - step(1.5, vMat)));`);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor = vMat > 1.5 ? 0.0 : vMat > 0.5 ? 0.62 : 0.0;');
    sh.fragmentShader = rep(sh.fragmentShader, '#include <aomap_fragment>', `#include <aomap_fragment>
      {
        vec3 _Vk = normalize(vViewPosition), _Nk = normalize(normal), _Lk = normalize((viewMatrix * vec4(uSunDir, 0.0)).xyz);
        float _fresK = pow(1.0 - clamp(dot(_Nk, _Vk), 0.0, 1.0), 3.4);
        float _ndHk = max(dot(_Nk, normalize(_Vk + _Lk)), 0.0);
        float _kOv = max(uOvercast, overcastAt(vWPos.xz));
        float _lowSunK = (1.0 - smoothstep(0.16, 0.56, uSunDir.y)) * smoothstep(0.01, 0.08, uSunDir.y) * (1.0 - uMoonK) * (1.0 - _kOv * 0.85) * _sunTrans;
        float _kGloss = vMat > 0.5 ? 1.0 : 0.35;
        vec3 _skyK = mix(uSkyZenCol, uSkyHorCol, 0.56 + 0.24 * _fresK) * skyOccAt(vWPos.xz) * (1.0 - _kOv * 0.50);
        reflectedLight.directSpecular += uSunCol * (pow(_ndHk, 72.0) * (0.65 + 0.55 * _lowSunK)) * _kGloss * _sunTrans * (1.0 - uNight * 0.7) * (1.0 - uCel);
        reflectedLight.indirectSpecular += _skyK * _fresK * _kGloss * (0.14 + 0.20 * _lowSunK + 0.08 * wetAt(vWPos.xz)) * (1.0 - uNight * 0.7) * (1.0 - uCel);
        if (uNight > 0.01) {
          float _kLamp = texture2D(uLampTex, mapUV(vWPos)).r;
          vec3 _klC = vec3(1.10, 0.76, 0.42) * _kLamp * uNight;
          reflectedLight.indirectDiffuse += diffuseColor.rgb * _klC * 0.48;
          reflectedLight.indirectSpecular += _klC * _kGloss * (0.18 + 0.45 * _fresK);
        }
      }`);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      if (vLight > 0.5 && vLight < 1.5) totalEmissiveRadiance += vec3(1.0,0.94,0.8) * (0.2 + 9.0*uNight);
      if (vLight > 1.5 && vLight < 2.5) totalEmissiveRadiance += vec3(1.0,0.06,0.03) * (0.3 + 3.5*uNight);
      if (vLight > 2.5 && vLight < 3.5) totalEmissiveRadiance += vec3(1.0,0.5,0.1) * (0.5 + 2.2*uNight) * (0.75 + 0.25*step(0.5, fract(vWPos.y*30.0)));
      if (vLight > 3.5) totalEmissiveRadiance += vec3(0.86,0.91,1.0) * uNight * 0.90; /* lampu kabin penumpang & skylight Panoramic */`); });
  /* Geometri kereta api Indonesia pahatan tektonik (CC206, CC203, SSNG+Panoramic+Pembangkit, KRL JR205/CLI-125/TM6000, ARS EA203, MRT Ratangga, LRT Jabodebek) + Atlas Logo Resmi + Jembatan Kopler Dinamis! */
  const { G, CAR_DIMS, railLogoMat } = buildIndonesianTrainAssets({ renderer, patch, SLAB_CLIP: CLIP });
  const IM = (g, m, n, cast = true) => { g.userData = g.userData || {}; g.userData.noCold = true; attachCpuDropOnUpload(g, false); const im = new THREE.InstancedMesh(g, m, n); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.castShadow = cast; if (cast) im.userData.dyn = true; im.receiveShadow = true; im.frustumCulled = false; im.count = 0; im.visible = false; im._n = 0; im._n0 = 0; scene.add(im); return im; };
  /* Helper hitung offset kumulatif presisi tiap gerbong berdasarkan dimensi fisik CAR_DIMS -> NOL celah kosong antara lokomotif & gerbong maupun antar-gerbong! */
  const buildConsistLayout = (series, nCars) => {
    const cars = [];
    for (let i = 0; i < nCars; i++) {
      let d;
      if (series === 'cc206_ssng') d = i === 0 ? CAR_DIMS.cc206 : CAR_DIMS.kai;
      else if (series === 'cc203_argo') d = i === 0 ? CAR_DIMS.cc203 : CAR_DIMS.kai;
      else if (series === 'lrt_inka') d = (i === 0 || i === nCars - 1) ? CAR_DIMS.lrtCab : CAR_DIMS.lrtMid;
      else if (series === 'mrt_ratangga') d = (i === 0 || i === nCars - 1) ? CAR_DIMS.mrtCab : CAR_DIMS.mrtMid;
      else if (series === 'ars_ea203') d = (i === 0 || i === nCars - 1) ? CAR_DIMS.arsCab : CAR_DIMS.arsMid;
      else d = (i === 0 || i === nCars - 1) ? CAR_DIMS.krlCab : CAR_DIMS.krlMid;
      const isTailFlipped = (series !== 'cc206_ssng' && series !== 'cc203_argo') && i === nCars - 1;
      const fLen = isTailFlipped ? d.rear : d.front;
      const rLen = isTailFlipped ? d.front : d.rear;
      cars.push({ fLen, rLen, sOff: 0, gapBefore: 0 });
    }
    let cursor = 0;
    for (let i = 0; i < nCars; i++) {
      if (i === 0) {
        cars[i].sOff = cars[i].fLen;
        cursor = cars[i].fLen + cars[i].rLen;
      } else {
        const isLocoJoint = (series === 'cc206_ssng' || series === 'cc203_argo') && i === 1;
        const gap = isLocoJoint ? CAR_DIMS.locoGap : CAR_DIMS.gangGap;
        cars[i].gapBefore = gap;
        cars[i].sOff = cursor + gap + cars[i].fLen;
        cursor = cars[i].sOff + cars[i].rLen;
      }
    }
    return { cars, tLen: cursor };
  };
  let nKRL = 0, nCLI = 0, nTM = 0, nKAI = 0, nKAI203 = 0, nMRT = 0, nLRT = 0, nARS = 0;
  let krlCycle = 0, kaiCycle = 0;
  await tick0();
  for (const c of MAIN) {
    const nTr = c.nTrains || 2;
    let anchorHs = null;
    for (let k = 0; k < nTr; k++) {
      /* 8 Varian Sarana Rail Nyata Indonesia di Jakarta:
         - LRT-Jabodebek-NB/SB: PT INKA GoA-3 6-gerbong (pitch 18.5 m) + logo KAI & LRT Jabodebek
         - MRT-NS-South/North: Ratangga 6-gerbong (pitch 20.5 m) + logo MRT Jakarta
         - Cikarang-A/B (k=1): KA Bandara Soekarno-Hatta ARS EA203 6-gerbong + logo KAI Bandara
         - Bogor-A/B (k=1): KAI Jarak Jauh bergantian CC206 + SSNG (Pembangkit P + Eksekutif + Panoramic!) & CC203 + Eksekutif Argo!
         - KRL Commuter Line: rotasi nyata CLI-125 (CRRC 2025+), Ex-JR 205, dan Tokyo Metro 6000! */
      const isLRT = Boolean(c.isLRT);
      const isMRT = Boolean(c.isMRT);
      const isARS = Boolean(!isLRT && !isMRT && /Cikarang/i.test(c.corrName || '') && k === 1);
      const isKAI = Boolean(!isLRT && !isMRT && !isARS && (c.kaiOnly || (c.kaiMix && k === 1)));
      const service = isLRT ? 'lrt' : isMRT ? 'mrt' : isARS ? 'ars' : isKAI ? 'kai' : 'krl';
      let series = 'jr205';
      if (isLRT) { nLRT++; series = 'lrt_inka'; }
      else if (isMRT) { nMRT++; series = 'mrt_ratangga'; }
      else if (isARS) { nARS++; series = 'ars_ea203'; }
      else if (isKAI) {
        if ((kaiCycle++ & 1) === 0) { nKAI++; series = 'cc206_ssng'; }
        else { nKAI203++; series = 'cc203_argo'; }
      } else {
        const mod = krlCycle++ % 3;
        if (mod === 0) { nCLI++; series = 'cli125'; }
        else if (mod === 1) { nKRL++; series = 'jr205'; }
        else { nTM++; series = 'tm6000'; }
      }
      const nCars = (isLRT || isMRT || isARS) ? 6 : NCAR;
      const carPitch = isLRT ? 18.5 : PITCH;
      const layout = buildConsistLayout(series, nCars);
      const T = { c, dir: c.dir, h: 0, v: 0, dwell: 0, dwellTotal: 0, doorOpen: 0, stopInfo: null, doorSpots: [], idle: 0, done: new Set(), id: TRAINS.length, isKAI, isMRT, isLRT, isARS, service, series, nCars, carPitch, carLayout: layout.cars, tLen: layout.tLen, turnPause: 0 };
      const L = c.pl.L, tLen = layout.tLen;
      let hs;
      if (c.isLrtSB) {
        /* Start LRT-SB evenly along Dukuh Atas BSI -> Kuningan -> Longspan -> East Slab (never past buffer stop!) */
        const sMin = Math.max(tLen + 45, (c.dukuhS || 305) + tLen * 0.5);
        const f = (0.14 + k * 0.48) % 0.92;
        hs = sMin + (L - sMin - 80) * f;
      } else if (c.isLrtNB) {
        /* Start LRT-NB evenly along East Slab -> Longspan -> Rasuna Said -> Dukuh Atas BSI */
        const sMax = Math.max(tLen + 120, (c.dukuhS || (L - 305)) - 60);
        const f = (0.18 + k * 0.46) % 0.92;
        hs = tLen + 40 + (sMax - tLen - 60) * f;
      } else {
        if (k === 0) {
          const baseF = isMRT ? 0.36 : c.corrName === 'Rangkas-B' ? 0.32 : /Cikarang-A|Rangkas-A/.test(c.corrName) ? 0.44 : /Cikarang-B/.test(c.corrName) ? 0.56 : 0.24;
          hs = Math.max(tLen + 25, Math.min(L - 40, L * baseF));
          /* Kereta perdana tiba lembut di stasiun hero (Cikarang-A dipisah ke BNI City agar tidak bentrok dengan Rangkas-A di Tanah Abang!) */
          if (c.corrName === 'Rangkas-A') {
            const m = (c.stopMetaBySvc?.[service] || []).find(st => /Tanah Abang/i.test(st.name));
            if (m) { hs = Math.max(tLen + 15, m.s + c.dir * (tLen * 0.5) - 22 * c.dir); T.v = 4.2; }
          } else if (c.corrName === 'Cikarang-A') {
            const m = (c.stopMetaBySvc?.[service] || []).find(st => /BNI City/i.test(st.name));
            if (m) { hs = Math.max(tLen + 15, m.s + c.dir * (tLen * 0.5) - 28 * c.dir); T.v = 4.8; }
          } else if (c.corrName === 'Cikarang-B') {
            const m = (c.stopMetaBySvc?.[service] || []).find(st => /Sudirman/i.test(st.name));
            if (m) { hs = Math.max(tLen + 15, m.s + c.dir * (tLen * 0.5) - 22 * c.dir); T.v = 4.2; }
          } else if (c.corrName === 'Bogor-A') {
            const m = (c.stopMetaBySvc?.[service] || []).find(st => /Gondangdia/i.test(st.name));
            if (m) { hs = Math.max(tLen + 15, m.s + c.dir * (tLen * 0.5) - 22 * c.dir); T.v = 4.2; }
          } else if (c.corrName === 'Bogor-B') {
            const m = (c.stopMetaBySvc?.[service] || []).find(st => /Juanda/i.test(st.name));
            if (m) { hs = Math.max(tLen + 15, m.s + c.dir * (tLen * 0.5) - 22 * c.dir); T.v = 4.2; }
          } else if (c.corrName === 'KAI-Gambir-SB' || c.corrName === 'KAI-Gambir-NB') {
            const m = (c.stopMetaBySvc?.[service] || []).find(st => /Gambir/i.test(st.name));
            if (m) { hs = Math.max(tLen + 15, m.s + c.dir * (tLen * 0.5) - (c.corrName === 'KAI-Gambir-SB' ? 18 : 160) * c.dir); T.v = 4.6; }
          } else if (c.corrName === 'MRT-NS-South') {
            const m = (c.stopMetaBySvc?.[service] || []).find(st => /ASEAN/i.test(st.name));
            if (m) { hs = Math.max(tLen + 15, m.s + c.dir * (tLen * 0.5) - 20 * c.dir); T.v = 4.0; }
          }
          anchorHs = hs;
        } else {
          /* Turunkan posisi kereta k>=1 berjarak seragam L/nTr dari k=0 -> DIJAMIN zero spawn bunching! */
          const span = Math.max(200, L - tLen - 70);
          hs = tLen + 30 + (((anchorHs - tLen - 30) + k * (span / nTr)) % span + span) % span;
        }
      }
      T.h = hs; if (!T.v) T.v = isLRT ? 14.5 : VMAX;
      const svcStops = c.stopsBySvc?.[service] || c.stops || [];
      for (const s of svcStops) if ((s + c.dir * tLen / 2 - hs) * c.dir < -4.0) T.done.add(s);
      TRAINS.push(T);
    }
  }
  /* Pool bersama InstancedMesh (8 Varian Kereta Indonesia + 1 Shared railLogoMat Resmi!) */
  const nKrlTot = Math.max(1, nKRL + nCLI + nTM);
  const nKaiTot = Math.max(1, nKAI + nKAI203);
  const krlHead = IM(G.head,         krlMat,      Math.max(1, nKRL),            true);
  const krlTail = IM(G.tail,         krlMat,      Math.max(1, nKRL),            true);
  const krlMid  = IM(G.mid,          krlMat,      Math.max(1, nKRL * 4),        true);
  const krlMidP = IM(G.midP,         krlMat,      Math.max(1, nKRL * 2),        true);
  const krlDCab = IM(G.dCab,         railLogoMat, Math.max(1, nKRL * 2),        false);

  const cliHead = IM(G.cliHead,      krlMat,      Math.max(1, nCLI),            true);
  const cliTail = IM(G.cliTail,      krlMat,      Math.max(1, nCLI),            true);
  const cliMid  = IM(G.cliMid,       krlMat,      Math.max(1, nCLI * 4),        true);
  const cliMidP = IM(G.cliMidP,      krlMat,      Math.max(1, nCLI * 2),        true);
  const cliDCab = IM(G.cliDCab,      railLogoMat, Math.max(1, nCLI * 2),        false);

  const tmHead  = IM(G.tmHead,       krlMat,      Math.max(1, nTM),             true);
  const tmTail  = IM(G.tmTail,       krlMat,      Math.max(1, nTM),             true);
  const tmMid   = IM(G.tmMid,        krlMat,      Math.max(1, nTM * 4),         true);
  const tmMidP  = IM(G.tmMidP,       krlMat,      Math.max(1, nTM * 2),         true);
  const tmDCab  = IM(G.tmDCab,       railLogoMat, Math.max(1, nTM * 2),         false);
  const krlDMid = IM(G.dMid,         railLogoMat, Math.max(1, nKrlTot * (NCAR - 2)), false);

  const kaiLoco    = IM(G.kaiLoco,       krlMat,      Math.max(1, nKAI),        true);
  const kaiDCab    = IM(G.kaiDCab,       railLogoMat, Math.max(1, nKAI),        false);
  const kaiLoco203 = IM(G.kaiLoco203,    krlMat,      Math.max(1, nKAI203),     true);
  const kaiD203    = IM(G.kaiD203,       railLogoMat, Math.max(1, nKAI203),     false);
  const kaiSsngMid = IM(G.kaiSsngMid,    krlMat,      Math.max(1, nKAI * 5),    true);
  const kaiSsngTail= IM(G.kaiSsngTail,   krlMat,      Math.max(1, nKAI),        true);
  const kaiPembangkit = IM(G.kaiPembangkit, krlMat,   Math.max(1, nKaiTot),     true);
  const kaiPanoramic  = IM(G.kaiPanoramic,  krlMat,   Math.max(1, nKAI),        true);
  const kaiMid     = IM(G.kaiMid,        krlMat,      Math.max(1, nKAI203 * 6), true);
  const kaiTail    = IM(G.kaiTail,       krlMat,      Math.max(1, nKAI203),     true);
  const kaiDMid    = IM(G.kaiDMid,       railLogoMat, Math.max(1, nKaiTot * (NCAR - 1)), false);
  const kaiDPemb   = IM(G.kaiDPemb,      railLogoMat, Math.max(1, nKaiTot),     false);
  const kaiDPano   = IM(G.kaiDPano,      railLogoMat, Math.max(1, nKAI),        false);

  /* Pool bersama Jembatan Sambungan Antar-Gerbong & Kopler Lokomotif Dinamis (NOL celah bahkan di tikungan tajam!) */
  const maxGangways = Math.max(16, TRAINS.reduce((s, t) => s + Math.max(0, (t.nCars || NCAR) - 1), 0));
  const trainGangway     = IM(G.gangway,     krlMat, maxGangways, true);
  const trainLocoCoupler = IM(G.locoCoupler, krlMat, Math.max(4, nKaiTot * 2), true);

  const mrtHead = IM(G.mrtHead,      krlMat,      Math.max(1, nMRT),            true);
  const mrtTail = IM(G.mrtTail,      krlMat,      Math.max(1, nMRT),            true);
  const mrtMid  = IM(G.mrtMid,       krlMat,      Math.max(1, nMRT * 2),        true);
  const mrtMidP = IM(G.mrtMidP,      krlMat,      Math.max(1, nMRT * 2),        true);
  const mrtDCab = IM(G.mrtDCab,      railLogoMat, Math.max(1, nMRT * 2),        false);
  const mrtDMid = IM(G.mrtDMid,      railLogoMat, Math.max(1, nMRT * 4),        false);

  const lrtHead = IM(G.lrtHead,      krlMat,      Math.max(1, nLRT),            true);
  const lrtTail = IM(G.lrtTail,      krlMat,      Math.max(1, nLRT),            true);
  const lrtMid  = IM(G.lrtMid,       krlMat,      Math.max(1, nLRT * 4),        true);
  const lrtDCab = IM(G.lrtDCab,      railLogoMat, Math.max(1, nLRT * 2),        false);
  const lrtDMid = IM(G.lrtDMid,      railLogoMat, Math.max(1, nLRT * 4),        false);

  const arsHead = IM(G.arsHead,      krlMat,      Math.max(1, nARS),            true);
  const arsTail = IM(G.arsTail,      krlMat,      Math.max(1, nARS),            true);
  const arsMid  = IM(G.arsMid,       krlMat,      Math.max(1, nARS * 2),        true);
  const arsMidP = IM(G.arsMidP,      krlMat,      Math.max(1, nARS * 2),        true);
  const arsDCab = IM(G.arsDCab,      railLogoMat, Math.max(1, nARS * 2),        false);
  const arsDMid = IM(G.arsDMid,      railLogoMat, Math.max(1, nARS * 4),        false);

  const _jrMs  = [krlHead, krlTail, krlMid, krlMidP, krlDCab, krlDMid, trainGangway];
  const _cliMs = [cliHead, cliTail, cliMid, cliMidP, cliDCab, krlDMid, trainGangway];
  const _tmMs  = [tmHead, tmTail, tmMid, tmMidP, tmDCab, krlDMid, trainGangway];
  const _kaiSsngMs = [kaiLoco, kaiDCab, kaiPembangkit, kaiPanoramic, kaiSsngMid, kaiSsngTail, kaiDMid, kaiDPemb, kaiDPano, trainGangway, trainLocoCoupler];
  const _kai203Ms  = [kaiLoco203, kaiD203, kaiPembangkit, kaiMid, kaiTail, kaiDMid, kaiDPemb, trainGangway, trainLocoCoupler];
  const _mrtMs = [mrtHead, mrtTail, mrtMid, mrtMidP, mrtDCab, mrtDMid, trainGangway];
  const _lrtMs = [lrtHead, lrtTail, lrtMid, lrtDCab, lrtDMid, trainGangway];
  const _arsMs = [arsHead, arsTail, arsMid, arsMidP, arsDCab, arsDMid, trainGangway];
  const TRAIN_MESHES = [
    krlHead, krlTail, krlMid, krlMidP, krlDCab,
    cliHead, cliTail, cliMid, cliMidP, cliDCab,
    tmHead, tmTail, tmMid, tmMidP, tmDCab, krlDMid,
    kaiLoco, kaiDCab, kaiLoco203, kaiD203, kaiSsngMid, kaiSsngTail, kaiPembangkit, kaiPanoramic, kaiMid, kaiTail, kaiDMid, kaiDPemb, kaiDPano,
    mrtHead, mrtTail, mrtMid, mrtMidP, mrtDCab, mrtDMid,
    lrtHead, lrtTail, lrtMid, lrtDCab, lrtDMid,
    arsHead, arsTail, arsMid, arsMidP, arsDCab, arsDMid,
    trainGangway, trainLocoCoupler,
  ];
  const TRAIN_POOL = { meshes: TRAIN_MESHES, gangway: trainGangway, locoCoupler: trainLocoCoupler };
  for (let i = 0; i < TRAINS.length; i++) {
    const T = TRAINS[i];
    if (T.isLRT) {
      T.head = lrtHead; T.tail = lrtTail; T.mid = lrtMid; T.midP = lrtMid; T.dCab = lrtDCab; T.dMid = lrtDMid; T.ms = _lrtMs;
    } else if (T.isMRT) {
      T.head = mrtHead; T.tail = mrtTail; T.mid = mrtMid; T.midP = mrtMidP; T.dCab = mrtDCab; T.dMid = mrtDMid; T.ms = _mrtMs;
    } else if (T.isARS) {
      T.head = arsHead; T.tail = arsTail; T.mid = arsMid; T.midP = arsMidP; T.dCab = arsDCab; T.dMid = arsDMid; T.ms = _arsMs;
    } else if (T.isKAI) {
      if (T.series === 'cc206_ssng') {
        T.head = kaiLoco; T.car1 = kaiPembangkit; T.carPano = kaiPanoramic; T.mid = kaiSsngMid; T.midP = kaiSsngMid; T.tail = kaiSsngTail; T.dCab = kaiDCab; T.dCar1 = kaiDPemb; T.dPano = kaiDPano; T.dMid = kaiDMid; T.ms = _kaiSsngMs;
      } else {
        T.head = kaiLoco203; T.car1 = kaiPembangkit; T.mid = kaiMid; T.midP = kaiMid; T.tail = kaiTail; T.dCab = kaiD203; T.dCar1 = kaiDPemb; T.dMid = kaiDMid; T.ms = _kai203Ms;
      }
    } else if (T.series === 'cli125') {
      T.head = cliHead; T.tail = cliTail; T.mid = cliMid; T.midP = cliMidP; T.dCab = cliDCab; T.dMid = krlDMid; T.ms = _cliMs;
    } else if (T.series === 'tm6000') {
      T.head = tmHead; T.tail = tmTail; T.mid = tmMid; T.midP = tmMidP; T.dCab = tmDCab; T.dMid = krlDMid; T.ms = _tmMs;
    } else {
      T.head = krlHead; T.tail = krlTail; T.mid = krlMid; T.midP = krlMidP; T.dCab = krlDCab; T.dMid = krlDMid; T.ms = _jrMs;
    }
  }
  /* Rangkaian KAI CC206+SSNG+Panoramic & CC203+Argo terparkir di Depo Tanah Abang + 1 Ratangga cadangan berlogo MRT Jakarta di Blok M BCA — 100% TERSAMBUNG FISIK TANPA CELAH! */
  {
    const parkM = new THREE.Matrix4(), parkQ = new THREE.Quaternion(), parkY = new THREE.Vector3(0, 1, 0), parkP = new THREE.Vector3(), parkS = new THREE.Vector3(1, 1, 1);
    const placeDepotConsist = (trackId, sHead, dirSign, carsSpec, yPad = 0.14) => {
      const seg = RAILPL.find(x => x.r?.id === trackId); if (!seg) return;
      let cursor = sHead;
      let prevRear = null;
      for (let i = 0; i < carsSpec.length; i++) {
        const sp = carsSpec[i];
        const fLen = sp.flipRear ? sp.dim.rear : sp.dim.front;
        const rLen = sp.flipRear ? sp.dim.front : sp.dim.rear;
        if (i === 0) cursor = sHead;
        else cursor = cursor + dirSign * (sp.gap + fLen);
        const sc = cursor;
        if (sc >= 10 && sc <= seg.pl.L - 10) {
          const [x, z, tx, tz] = seg.pl.at(sc);
          const yawBase = Math.atan2(-tz, tx);
          const yaw = yawBase + (sp.flipMesh ? Math.PI : 0);
          parkQ.setFromAxisAngle(parkY, yaw);
          const cy = seg.y + yPad;
          parkM.compose(parkP.set(x, cy, z), parkQ, parkS.set(1, 1, 1));
          const im = new THREE.Mesh(sp.geo, krlMat); im.applyMatrix4(parkM); im.castShadow = true; im.receiveShadow = true; scene.add(im);
          if (sp.dGeo) { const dm = new THREE.Mesh(sp.dGeo, railLogoMat); dm.applyMatrix4(parkM); scene.add(dm); }
          /* Hitung titik ujung depan & belakang gerbong dalam ruang dunia untuk menyambung jembatan kopler/gangway! */
          const hx = tx * dirSign, hz = tz * dirSign; // arah dari kepala menuju ekor (dirSign)
          const curFront = [x - hx * fLen, cy, z - hz * fLen];
          const curRear  = [x + hx * rLen, cy, z + hz * rLen];
          if (prevRear) {
            const dx = prevRear[0] - curFront[0], dz = prevRear[2] - curFront[2];
            const dist = Math.hypot(dx, dz);
            if (dist > 0.05 && dist < 3.0) {
              parkQ.setFromAxisAngle(parkY, Math.atan2(-dz, dx));
              parkM.compose(
                parkP.set((prevRear[0] + curFront[0]) * 0.5, (prevRear[1] + curFront[1]) * 0.5, (prevRear[2] + curFront[2]) * 0.5),
                parkQ,
                parkS.set(dist + 0.28, 1, 1)
              );
              const cm = new THREE.Mesh(sp.isLocoJoint ? G.locoCoupler : G.gangway, krlMat);
              cm.applyMatrix4(parkM); cm.castShadow = true; cm.receiveShadow = true; scene.add(cm);
            }
          }
          prevRear = curRear;
        }
        cursor = sc + dirSign * rLen;
      }
    };
    /* Sepur 1 Depo (w1217668325): CC206 + Kopler Berat + Pembangkit (P) + SSNG Eksekutif + Kereta Panoramic Skylight + SSNG Tail (100% tersambung!) */
    placeDepotConsist('w1217668325', 215, +1, [
      { geo: G.kaiLoco,       dGeo: G.kaiDCab,  dim: CAR_DIMS.cc206, flipMesh: true,  gap: 0 },
      { geo: G.kaiPembangkit, dGeo: G.kaiDPemb, dim: CAR_DIMS.kai,   flipMesh: false, gap: CAR_DIMS.locoGap, isLocoJoint: true },
      { geo: G.kaiSsngMid,    dGeo: G.kaiDMid,  dim: CAR_DIMS.kai,   flipMesh: false, gap: CAR_DIMS.gangGap },
      { geo: G.kaiPanoramic,  dGeo: G.kaiDPano, dim: CAR_DIMS.kai,   flipMesh: false, gap: CAR_DIMS.gangGap },
      { geo: G.kaiSsngTail,   dGeo: G.kaiDMid,  dim: CAR_DIMS.kai,   flipMesh: false, gap: CAR_DIMS.gangGap },
    ], 0.14);
    /* Sepur 2 Depo (w1217668324): CC203 Hidung Miring (menghadap utara) + Kopler Berat + Pembangkit (P) + Eksekutif Argo + Tail (100% tersambung!) */
    placeDepotConsist('w1217668324', 176, +1, [
      { geo: G.kaiLoco203,    dGeo: G.kaiD203,  dim: CAR_DIMS.cc203, flipMesh: true,  gap: 0 },
      { geo: G.kaiPembangkit, dGeo: G.kaiDPemb, dim: CAR_DIMS.kai,   flipMesh: false, gap: CAR_DIMS.locoGap, isLocoJoint: true },
      { geo: G.kaiMid,        dGeo: G.kaiDMid,  dim: CAR_DIMS.kai,   flipMesh: false, gap: CAR_DIMS.gangGap },
      { geo: G.kaiTail,       dGeo: G.kaiDMid,  dim: CAR_DIMS.kai,   flipMesh: false, gap: CAR_DIMS.gangGap },
    ], 0.14);
    /* Sepur Tengah Cadangan MRT Blok M BCA (w512998830, 252 m): 1 rangkaian 6-gerbong Ratangga tersambung penuh! */
    const pkSeg = RAILPL.find(x => x.r?.id === 'w512998830');
    if (pkSeg && pkSeg.pl.L > 140) {
      const mrtLay = buildConsistLayout('mrt_ratangga', 6);
      const sHeadMrt = pkSeg.pl.L * 0.5 + mrtLay.tLen * 0.5 - CAR_DIMS.mrtCab.front;
      placeDepotConsist('w512998830', sHeadMrt, -1, [
        { geo: G.mrtHead, dGeo: G.mrtDCab, dim: CAR_DIMS.mrtCab, flipMesh: false, gap: 0 },
        { geo: G.mrtMidP, dGeo: G.mrtDMid, dim: CAR_DIMS.mrtMid, flipMesh: false, gap: CAR_DIMS.gangGap },
        { geo: G.mrtMid,  dGeo: G.mrtDMid, dim: CAR_DIMS.mrtMid, flipMesh: false, gap: CAR_DIMS.gangGap },
        { geo: G.mrtMid,  dGeo: G.mrtDMid, dim: CAR_DIMS.mrtMid, flipMesh: false, gap: CAR_DIMS.gangGap },
        { geo: G.mrtMidP, dGeo: G.mrtDMid, dim: CAR_DIMS.mrtMid, flipMesh: false, gap: CAR_DIMS.gangGap },
        { geo: G.mrtTail, dGeo: G.mrtDCab, dim: CAR_DIMS.mrtCab, flipMesh: true,  flipRear: true, gap: CAR_DIMS.gangGap },
      ], 0.40);
    }
    for (const [dId, dS] of [['w1217668325', 225], ['w1217668324', 180]]) {
      const seg = RAILPL.find(x => x.r.id === dId);
      if (seg && dS > 12 && dS < seg.pl.L - 12) {
        const [dx, dz] = seg.pl.at(dS);
        RAIL_STATIONS.push({ name: 'Depo Lokomotif Tanah Abang', x: dx, y: seg.y + 1.8, z: dz, kind: 'depot' });
      }
    }
  }
  /* katenari: tiang portal tiap +-56 m pada KRL/MRT (NOL tiang di dalam atap SEMUA stasiun!),
     dan LRT Jabodebek TIDAK pakai katenari atas melainkan rel ketiga 750V DC (kuning-baja) di samping rel! */
  const KG = [], THIRD_RAIL = [];
  const bx = (w, h, d, m, dst = KG) => { const g = new THREE.BoxGeometry(w, h, d); g.deleteAttribute('uv'); g.applyMatrix4(m); dst.push((g.index ? g.toNonIndexed() : g)); };
  const RSEG = []; for (const { pl, isTunnel } of RAILPL) { if (isTunnel) continue; for (let i = 0; i < pl.p.length - 1; i++) RSEG.push([pl.p[i], pl.p[i + 1]]); }
  const inClear = (x, z) => RSEG.some(([a, b]) => { const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1, u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2)); return Math.hypot(a[0] + dx * u - x, a[1] + dz * u - z) < 2.25; });
  const inAnyStationRoof = (x, z) => {
    if (x < -1760 && x > -1910 && z > -135 && z < 265) return true; /* Stasiun Tanah Abang Baru hall */
    for (let i = 0; i < RAIL_STATIONS.length; i++) {
      const st = RAIL_STATIONS[i];
      if (st.kind === 'depot' || st.kind === 'lrt') continue;
      const rad = st.kind === 'mrt' ? 92 : st.kind === 'ars' ? 115 : st.kind === 'kai' ? 110 : 88;
      if (Math.hypot(x - st.x, z - st.z) < rad) return true;
    }
    return false;
  };
  const KM = new THREE.Matrix4(), KQ = new THREE.Quaternion(), KY = new THREE.Vector3(0, 1, 0), KP = new THREE.Vector3(), K1 = new THREE.Vector3(1, 1, 1);
  const portals3 = [], elevTracks = trackNeighbours(RAILPL.filter(t => t.y >= 8.5 && !t.isMrt && !t.isLrt).map(t => t.pl.p));
  for (const c of CH) {
    if (c.isLRT) continue; /* LRT Jabodebek pakai 750V DC Third-Rail, NOL kabel LAA atas! */
    const krlElev = c.isElev && !c.isMRT;
    let prev = null, zz = 0;
    for (let s = 6; s < c.pl.L - 6; s += krlElev ? 28 : 56) {
      const [x, z, tx, tz] = c.pl.at(s), y = c.yAt(s), nx = tz, nz = -tx;
      if (c.isMRT && z < 5562) { prev = null; continue; }
      KQ.setFromAxisAngle(KY, Math.atan2(-tz, tx));
      if (!inAnyStationRoof(x, z)) {
        if (c.isMRT) {
          /* Tiang LAA MRT Jakarta dipasang RAPI di atas bibir parapet beton luar viaduk (persis foto mrtsis_2.jpg — NOL tiang melenceng ke busway/jalan!) */
          const outDirX = x < -3216.5 ? -1 : 1;
          const postX = x + outDirX * 2.02;
          KP.set(postX, y + 3.45, z); bx(0.22, 6.6, 0.22, KM.compose(KP, KQ, K1));
          KP.set(x + outDirX * 0.92, y + 6.45, z); bx(0.16, 0.20, 2.45, KM.compose(KP, KQ, K1));
          KP.set(x + outDirX * 1.15, y + 5.95, z); bx(0.10, 0.10, 2.05, KM.compose(KP, KQ, K1));
        } else {
          const _edCat = window.__elevDeckAt?.(x, z, 3.8);
          if (krlElev) {
            /* one portal across the whole band of parallel tracks, masts on the outer parapets */
            const [lo, hi] = trackBand(elevTracks(x, z, nx, nz, 30)), px = x + nx * (lo + hi) / 2, pz = z + nz * (lo + hi) / 2;
            const underJuandaRoof = x > 295 && x < 345 && z < -1806;
            if (!underJuandaRoof && !(_edCat && _edCat.deckY < y + 8.5) && !portals3.some(q => Math.hypot(q[0] - px, q[1] - pz) < 26)) {
              portals3.push([px, pz]);
              for (const d of [lo - 2.67, hi + 2.67]) { KP.set(x + nx * d, y + 3.7, z + nz * d); bx(0.26, 7.2, 0.26, KM.compose(KP, KQ, K1)); }
              KP.set(px, y + 6.9, pz); bx(0.2, 0.28, hi - lo + 5.6, KM.compose(KP, KQ, K1)); KP.set(px, y + 6.3, pz); bx(0.12, 0.12, hi - lo + 5.4, KM.compose(KP, KQ, K1));
            }
          } else if (!(_edCat && _edCat.deckY < y + 8.5)) {
            for (const sd of [-1, 1]) { const px = x + nx * sd * 4.1, pz = z + nz * sd * 4.1; if (inClear(px, pz)) continue; KP.set(px, y + 3.4, pz); bx(0.26, 6.8, 0.26, KM.compose(KP, KQ, K1)); }
            KP.set(x, y + 6.7, z); bx(0.22, 0.28, 8.6, KM.compose(KP, KQ, K1));
          }
        }
      }
      zz = zz ? 0 : 1; const o = (zz - 0.5) * 0.35, cx = x + nx * o, cz = z + nz * o;
      if (prev) { const l = Math.hypot(cx - prev[0], cz - prev[1]); KQ.setFromAxisAngle(KY, Math.atan2(-(cz - prev[1]), cx - prev[0])); KP.set((prev[0] + cx) / 2, (prev[2] + y) / 2 + 5.75, (prev[1] + cz) / 2); bx(l, 0.05, 0.05, KM.compose(KP, KQ, K1)); }
      prev = [cx, cz, y];
    }
  }
  /* Rel Ketiga 750V DC LRT Jabodebek (pelindung kuning-baja sepanjang jalur LRT-NB & LRT-SB!) */
  for (const lrtTrk of [lrtNB_raw, lrtSB].filter(Boolean)) {
    const step = 18;
    for (let s = 8; s < lrtTrk.pl.L - step; s += step) {
      const [x0, z0, tx0, tz0] = lrtTrk.pl.at(s);
      const [x1, z1] = lrtTrk.pl.at(Math.min(lrtTrk.pl.L, s + step));
      const y0 = lrtTrk.yAt(s), y1 = lrtTrk.yAt(Math.min(lrtTrk.pl.L, s + step));
      const nx = tz0, nz = -tx0;
      const mx = (x0 + x1) * 0.5 + nx * 1.18, mz = (z0 + z1) * 0.5 + nz * 1.18, my = (y0 + y1) * 0.5 + 0.42;
      const segL = Math.hypot(x1 - x0, z1 - z0);
      if (segL < 1) continue;
      KQ.setFromAxisAngle(KY, Math.atan2(-(z1 - z0), x1 - x0));
      bx(segL, 0.20, 0.18, KM.compose(KP.set(mx, my, mz), KQ, K1), THIRD_RAIL);
    }
  }
  if (KG.length) { const km = new THREE.Mesh(mergeGeometries(KG), spireM); km.castShadow = km.receiveShadow = true; scene.add(km); }
  if (THIRD_RAIL.length) {
    const trMat = patch(new THREE.MeshStandardMaterial({ color: 0xe6b41c, roughness: 0.44, metalness: 0.35, clippingPlanes: CLIP }), 'lrt3rd');
    const trm = new THREE.Mesh(mergeGeometries(THIRD_RAIL), trMat);
    trm.receiveShadow = true;
    scene.add(trm);
  }
  Object.assign(TRAINS, { NCAR, PITCH, LEN, VMAX, ACC, DEC, MAIN, CLIP, pool: TRAIN_POOL, meshes: TRAIN_MESHES });
  window.__railNetworkAudit = () => ({
    corridors: MAIN.map(c => ({
      name: c.corrName,
      lengthM: Math.round(c.pl.L),
      isElev: !!c.isElev,
      stops: (c.stopMetaBySvc?.[c.kaiOnly ? 'kai' : c.isLRT ? 'lrt' : c.isMRT ? 'mrt' : 'krl'] || []).map(s => s.name),
      interRegional: c.serviceMeta || null,
    })),
    stations: RAIL_STATIONS.map(s => ({ name: s.name, kind: s.kind, x: +s.x.toFixed(1), y: +s.y.toFixed(1), z: +s.z.toFixed(1), services: s.services || [] })),
    trains: TRAINS.map(t => ({
      id: t.id, corr: t.c.corrName, service: t.service, series: t.series,
      h: +t.h.toFixed(1), v: +t.v.toFixed(1), dwell: +t.dwell.toFixed(1),
      atStop: t.stopInfo?.name || null, regionLink: t.c.serviceMeta?.regionLink || null,
    })),
  });
}
const TRAIN_MESHES = TRAINS.meshes || [];
const railCrossings = createRailCrossingSystem(ctx);
railCrossings.setOutageQuery?.((x, z) => wCtx.isOutageAt(x, z));
const _tp = new THREE.Vector3(), _tq = new THREE.Quaternion(), _tqP = new THREE.Quaternion(), _tqG = new THREE.Quaternion(), _tm = new THREE.Matrix4(), _tY = new THREE.Vector3(0, 1, 0), _tZ = new THREE.Vector3(0, 0, 1), _t1 = new THREE.Vector3(1, 1, 1), _tS = new THREE.Vector3();
const _tX = new THREE.Vector3(1, 0, 0);
/* Lampu Sorot Rel Malam/Hujan (Dual-Beam Smooth Optical Headlights — additive layer 1, zero hard cone seam!) */
const trainBeamGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0.5, 0, 0);
const trainBeamMesh = new THREE.InstancedMesh(trainBeamGeo, new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
  polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -6,
  uniforms: { uNight: U.uNight, uCel: U.uCel, uWet: U.uWet, uOvercast: U.uOvercast, uRainOn: U.uRainOn },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform float uNight, uCel, uWet, uOvercast, uRainOn; varying vec2 vUv;
    void main(){
      float u = vUv.x, sv = (vUv.y - 0.5) * 2.0;
      float sig = mix(0.11, 0.44, pow(max(u, 0.0), 0.76));
      float sep = 0.16 * (1.0 - 0.25 * u);
      float d1 = (sv - sep) / sig, d2 = (sv + sep) / sig;
      float dual = exp(-0.5 * d1 * d1) + exp(-0.5 * d2 * d2);
      float sideEnv = (1.0 - smoothstep(0.52, 1.0, abs(sv)));
      float lenF = smoothstep(0.0, 0.04, u) * pow((1.0 - smoothstep(0.10, 1.0, u)), 1.65) / (1.0 + 3.6 * u);
      float vis = max(smoothstep(0.05, 0.55, uNight), max(smoothstep(0.55, 0.88, uOvercast) * 0.55, smoothstep(0.12, 0.48, uRainOn) * 0.72));
      float a = (dual / (1.0 + dual * 0.45)) * sideEnv * lenF * vis * (1.0 + uWet * 0.35) * (1.0 - uCel * 0.65) * 0.58;
      if (a < 0.005) discard;
      vec3 col = mix(vec3(1.12, 0.94, 0.68), vec3(1.0, 0.98, 0.94), smoothstep(0.35, 0.85, dual) * 0.45);
      gl_FragColor = vec4(col * a, a);
    }`,
  clippingPlanes: TRAINS.CLIP || SLAB_CLIP,
}), Math.max(4, TRAINS.length));
trainBeamMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
trainBeamMesh.frustumCulled = false;
trainBeamMesh.layers.set(1);
trainBeamMesh.count = 0;
trainBeamMesh.visible = false;
trainBeamMesh.renderOrder = 3;
scene.add(trainBeamMesh);
/* ============================================================================
   SISTEM PINTU KERETA GESER 3D TERANIMASI (SEMUA STASIUN: KRL, MRT, LRT, ARS, KAI!)
   Saat kereta berhenti (T.dwell > 0):
   1) trainDoorOpenMesh: bukaan pintu kabin bercahaya hangat interior (melebar 0..1.28 m)
   2) trainDoorLeafMesh: sepasang daun pintu baja-kaca bergeser fisik ke kiri & kanan!
   ============================================================================ */
const MAX_DOOR_APERTURES = 512;
const trainDoorOpenMat = patch(new THREE.MeshStandardMaterial({
  color: 0x202632, roughness: 0.48, metalness: 0.08,
  emissive: 0xffd284, emissiveIntensity: 0.26,
  polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -2,
  clippingPlanes: TRAINS.CLIP || SLAB_CLIP,
}), 'trnDoorOpen', sh => {
  sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
    totalEmissiveRadiance += vec3(1.22, 0.94, 0.56) * (0.20 + 1.85 * smoothstep(0.05, 0.58, uNight));`);
});
const trainDoorLeafGeo = (() => {
  const parts = [];
  const addP = (w, h, d, y, hex) => {
    const g = new THREE.BoxGeometry(w, h, d).translate(0, y, 0).toNonIndexed();
    const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    parts.push(g);
  };
  addP(0.62, 1.90, 0.07, 0.0, 0xbec5ce);    // daun pintu stainless metalik
  addP(0.44, 0.78, 0.085, 0.30, 0x161c26);  // kaca jendela pintu gelap
  addP(0.63, 0.26, 0.08, -0.44, 0xcc1f24);  // strip livery merah KAI Commuter pada daun pintu
  return mergeGeometries(parts);
})();
const trainDoorLeafMat = patch(new THREE.MeshStandardMaterial({
  vertexColors: true, roughness: 0.30, metalness: 0.48,
  clippingPlanes: TRAINS.CLIP || SLAB_CLIP,
}), 'trnDoorLeaf');
const trainDoorOpenMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1.0, 1.90, 0.08), trainDoorOpenMat, MAX_DOOR_APERTURES);
const trainDoorLeafMesh = new THREE.InstancedMesh(trainDoorLeafGeo, trainDoorLeafMat, MAX_DOOR_APERTURES * 2);
for (const dm of [trainDoorOpenMesh, trainDoorLeafMesh]) {
  dm.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  dm.frustumCulled = false;
  dm.count = 0;
  dm.visible = false;
  dm.renderOrder = 2;
  scene.add(dm);
}
const _doorOff = new THREE.Vector3(), _doorPos = new THREE.Vector3();
const _krlDoorXs = [-6.9, -2.3, 2.3, 6.9];
const _lrtDoorXs = [-5.8, -1.9, 1.9, 5.8];
const _arsDoorXs = [-4.9, 4.9];
/* EFEK ANIME KHUSUS KRL: percikan listrik biru-putih di pantograf (4-point cross-spark 12 fps) + pita angin slipstream di samping gerbong! */
const KRL_SP_MAX = Math.max(4, TRAINS.length * 2), KRL_SL_MAX = Math.max(4, TRAINS.length * 2);
const krlSparkMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
  uniforms: { uCel: U.uCel, uCelT: U.uCelT },
  vertexShader: `varying vec2 vUv; varying float vId;
    void main(){
      vUv = uv; vId = float(gl_InstanceID);
      vec3 ctr = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
      float sz = length(vec3(instanceMatrix[0][0], instanceMatrix[0][1], instanceMatrix[0][2]));
      vec3 rt = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
      gl_Position = projectionMatrix * viewMatrix * vec4(ctr + (rt * position.x + up * position.y) * sz, 1.0);
    }`,
  fragmentShader: `uniform float uCel, uCelT; varying vec2 vUv; varying float vId;
    void main(){
      vec2 q = vUv * 2.0 - 1.0;
      float pulse = step(0.76, fract(sin(floor(uCelT * 12.0) * 19.37 + vId * 41.7) * 43758.5453));
      float star = max(exp(-abs(q.x) * 14.0) * exp(-abs(q.y) * 2.4), exp(-abs(q.y) * 14.0) * exp(-abs(q.x) * 2.4));
      float core = exp(-dot(q, q) * 16.0);
      float a = clamp(star + core, 0.0, 1.0) * pulse * uCel;
      if (a < 0.02) discard;
      gl_FragColor = vec4(mix(vec3(0.45, 0.88, 1.35), vec3(1.4, 1.45, 1.55), core) * a * 1.4, a);
    }`
}), KRL_SP_MAX);
krlSparkMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); krlSparkMesh.frustumCulled = false; krlSparkMesh.layers.set(1); krlSparkMesh.count = 0; krlSparkMesh.renderOrder = 5; scene.add(krlSparkMesh);
const krlSlipMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
  uniforms: { uCel: U.uCel, uNight: U.uNight },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform float uCel, uNight; varying vec2 vUv;
    void main(){
      float u = vUv.x, y = abs(vUv.y - 0.5) * 2.0;
      float line = (1.0 - smoothstep(0.08, 0.24, abs(y - 0.78)));
      float fade = smoothstep(0.0, 0.65, u) * (1.0 - smoothstep(0.90, 1.0, u));
      float a = line * fade * uCel * mix(0.55, 0.42, uNight);
      if (a < 0.01) discard;
      gl_FragColor = vec4(mix(vec3(0.88, 0.97, 1.12), vec3(0.55, 0.85, 1.25), uNight) * a, a);
    }`
}), KRL_SL_MAX);
krlSlipMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); krlSlipMesh.frustumCulled = false; krlSlipMesh.layers.set(1); krlSlipMesh.count = 0; krlSlipMesh.renderOrder = 4; scene.add(krlSlipMesh);
const _uploadRange = (attr, count) => {
  if (!attr || count <= 0) return;
  attr.clearUpdateRanges();
  attr.addUpdateRange(0, count * attr.itemSize);
  attr.needsUpdate = true;
};
const _trA = new Float32Array(4), _trB = new Float32Array(4), _pedAt = new Float32Array(4), _pedOpts = [];
function trainAtInto(pl, s, out) {
  if (s >= 0 && s <= pl.L) return pl.atInto(s, out);
  pl.atInto(s < 0 ? 0 : pl.L, out);
  const d = s < 0 ? s : s - pl.L;
  out[0] += out[2] * d;
  out[1] += out[3] * d;
  return out;
} /* lewat ujung: lurus searah tangen (dipotong clipping) */
function trainAt(pl, s, out) { return trainAtInto(pl, s, out || [0, 0, 0, 0]); }
const _syncTrainPool = (im, cnt) => {
  im.count = cnt;
  im.visible = cnt > 0;
  if (cnt > 0) _uploadRange(im.instanceMatrix, cnt);
};
function stepTrain(dt) {
  const hazard = ctx.disasterMobility;
  const { NCAR, PITCH, VMAX, ACC, DEC, pool } = TRAINS; dt = Math.min(dt, 0.1);
  const writeReal = U.uCel.value <= 0.35;
  const krlFxOn = U.uCel.value > 0.02;
  const beamOn = writeReal && ((U.uNight?.value || 0) > 0.05 || (U.uOvercast?.value || 0) > 0.55 || (U.uRainOn?.value || 0) > 0.14);
  let nSp = 0, nSl = 0, nBm = 0, nDO = 0, nDL = 0;
  const poolMeshes = pool ? pool.meshes : [];
  for (let i = 0; i < poolMeshes.length; i++) poolMeshes[i]._n = 0;
  const pushCar = (im, mat) => {
    if (im && im._n < im.instanceMatrix.count) im.setMatrixAt(im._n++, mat);
  };
  for (let ti = 0; ti < TRAINS.length; ti++) {
    const T = TRAINS[ti];
    let c = T.c, pl = c.pl, L = pl.L, dir = T.dir;
    const nCars = T.nCars || NCAR, carPitch = T.carPitch || PITCH, tLen = T.tLen || (nCars * carPitch);
    if (T.doorSpots) T.doorSpots.length = 0;
    if (T.idle > 0) {
      T.idle -= dt;
      T.doorOpen = 0;
      T.stopInfo = null;
      if (T.idle > 0) continue;
      /* LRT yang baru keluar slab timur masuk kembali dari timur lewat jalur LRT-NB (lingkar penuh Dukuh Atas <-> Timur)! */
      const nextC = (T.isLRT && c.isLrtSB && c.pairCorr) ? c.pairCorr : c;
      /* Portal Dispatch Headway Gate: tahan lepas kereta di luar slab sampai jalur depan & ruas bersama bersih -> NOL berhenti macet di tengah rel! */
      const minHeadway = T.isMRT ? 760 : T.isLRT ? 1600 : /Bogor/.test(nextC.corrName || '') ? 1550 : 1850;
      const portalBlocked = TRAINS.some(o => {
        if (o === T || o.idle > 0) return false;
        if (o.c === nextC) return o.h < minHeadway;
        if (nextC.sharedTrunkMode === 'start' && o.c === nextC.sharedTrunkCorr) return o.h < Math.min(minHeadway, 2450);
        if (nextC.sharedTrunkMode === 'gambir_bypass' && o.c === nextC.sharedTrunkCorr) return o.h < Math.min(minHeadway, 1100);
        return false;
      });
      if (portalBlocked) { T.idle = 2.0; continue; }
      T.c = c = nextC; pl = c.pl; L = pl.L;
      T.h = dir > 0 ? -24 : L + 24;
      T.v = (T.isLRT ? 14.5 : VMAX) * 0.88;
      T.done.clear();
    }
    const safeRun = hazard ? hazard.railGap(T, tLen) : Infinity;
    if (safeRun === 0) {
      T.v = T.acc = T.doorOpen = 0;
    } else if (T.turnPause > 0) {
      T.turnPause -= dt;
      T.v = 0;
      T.doorOpen = 0;
      if (T.turnPause <= 0 && c.isLrtNB && c.pairCorr) {
        /* Handoff fisik 0.00 m ke jalur LRT-SB tepat di sepur badug pembalik Dukuh Atas BSI (lampu depan-belakang bertukar!) */
        const sb = c.pairCorr;
        T.c = c = sb; pl = c.pl; L = pl.L;
        T.h = (sb.lrtTailStopSB || 26) + tLen;
        T.v = 0;
        T.done.clear();
      }
    } else if (T.dwell > 0) {
      T.dwell -= dt; T.v = 0;
      /* Authoritative Door-Interlock & Anti-Chatter Holds: ALWAYS pin T.dwell >= 1.30 BEFORE close ramp (0.35..1.20) so 3D sliding doors never chatter! */
      if (T.dwell < 1.30 && ((T.passengersCrossing || 0) > 0 || txMgr.shouldHoldTrainDwell(T.id))) {
        T.dwell = 1.30;
      }
      /* Tahan LRT-NB DI PERON Stasiun Dukuh Atas BSI (bukan di tengah viaduk!) jika wesel gunting/badug masih dipakai LRT-SB */
      if (c.isLrtNB && c.pairCorr && T.stopInfo && /Dukuh Atas/i.test(T.stopInfo.name) && T.dwell <= 1.30) {
        const sbBusy = TRAINS.some(o => o !== T && o.c === c.pairCorr && o.idle <= 0 && o.h < (c.pairCorr.dukuhS || 305) + 125);
        if (sbBusy) T.dwell = 1.30;
      }
      /* Electric rail blackout hold at station: KRL/MRT/LRT cannot depart during grid power outage! */
      if (!T.isKAI && T.dwell <= 1.30 && (hazard?.isRailBlackout?.(T) || (Number.isFinite(T._headX) && wCtx.isOutageAt(T._headX, T._headZ)))) {
        T.dwell = 1.30;
      }
      /* Buka pintu geser mulus 0.85s setelah berhenti penuh, tahan terbuka selama penumpang turun-naik, tutup mulus 0.85s sebelum jalan! */
      const elapsed = Math.max(0, (T.dwellTotal || 14) - T.dwell);
      const openK = Math.min(1, Math.max(0, (elapsed - 0.35) / 0.85));
      const closeK = Math.min(1, Math.max(0, (T.dwell - 0.35) / 0.85));
      const rawK = Math.min(openK, closeK);
      T.doorOpen = rawK * rawK * (3 - 2 * rawK);
      if (T.dwell <= 0) { T.dwell = 0; T.doorOpen = 0; T.stopInfo = null; }
    } else {
      T.doorOpen = 0;
      T.stopInfo = null;
      const svcVmax = T.isLRT ? 15.2 : (T.isARS || T.isKAI) ? 16.8 : VMAX;
      let vt = svcVmax;
      let stopCapRun = safeRun;
      let pendingLrtEnd = false;
      let pendingStop = null;
      const decSafe = DEC * 0.84;
      /* Perlambat halus saat LRT-NB memasuki wesel gunting & sepur pembalik Dukuh Atas BSI (0 backward teleport!) */
      if (c.isLrtNB && T.h > (c.dukuhS || L) + 12) {
        vt = Math.min(vt, 7.2);
        const dEnd = Math.max(0, L - T.h);
        vt = Math.min(vt, dEnd > 0.16 ? Math.max(0.28, Math.sqrt(2 * decSafe * dEnd)) : Math.sqrt(2 * decSafe * dEnd));
        if (dEnd <= safeRun) {
          stopCapRun = Math.min(stopCapRun, dEnd);
          pendingLrtEnd = true;
        }
        if (dEnd <= 0.14 && T.v < 1.15 && dEnd <= safeRun) {
          T.h = L; T.v = 0; T.acc = 0; T.turnPause = 1.8;
          pendingLrtEnd = false;
        }
      }
      const svcStops = c.stopsBySvc?.[T.service] || c.stops || [];
      const svcMeta = c.stopMetaBySvc?.[T.service] || [];
      for (let si = 0; si < svcStops.length; si++) {
        const s = svcStops[si];
        if (T.done.has(s)) continue;
        const sTarget = s + dir * tLen / 2;
        const ds = (sTarget - T.h) * dir;
        if (ds < -4.5) { T.done.add(s); continue; }
        const vBrake = ds > 0 ? Math.sqrt(2 * decSafe * ds) : 0;
        vt = Math.min(vt, ds > 0.20 ? Math.max(0.28, vBrake) : vBrake);
        if (ds > 0 && ds <= safeRun) {
          stopCapRun = Math.min(stopCapRun, ds);
          pendingStop = { s, sTarget, meta: svcMeta[si] || { name: 'Stasiun', s, x: 0, z: 0 } };
        }
        if (ds <= 0.14 && ds > -4.0 && T.v < 1.25 && ds <= safeRun) {
          T.h = sTarget;
          T.v = 0;
          T.acc = 0;
          T.dwellTotal = (T.isLRT || T.isMRT ? 12 : 14) + R() * 4;
          T.dwell = T.dwellTotal;
          T.stopInfo = svcMeta[si] || { name: 'Stasiun', s, x: 0, z: 0 };
          T.done.add(s);
          pendingStop = null;
        }
        break;
      }
      /* Green-wave moving-block pacing (lintas koridor tunggal + ruas bersama Duri-Tanah Abang -> melambat halus tanpa pernah berhenti di tengah rel!) */
      for (let oi = 0; oi < TRAINS.length; oi++) {
        const o = TRAINS[oi];
        if (o === T || o.idle > 0) continue;
        const oLen = (o.nCars || NCAR) * (o.carPitch || PITCH);
        let gap = 1e9;
        if (o.c === c) {
          gap = (o.h - T.h) * dir - oLen;
        } else if (c.sharedTrunkCorr && o.c === c.sharedTrunkCorr) {
          if (c.sharedTrunkMode === 'start' && T.h < 2520 && o.h < 2520) {
            gap = (o.h - T.h) - oLen;
          } else if (c.sharedTrunkMode === 'end') {
            const rT = L - T.h, rO = o.c.pl.L - o.h;
            if (rT < 3400 && rO < 3400) gap = (rT - rO) - oLen;
          } else if (c.sharedTrunkMode === 'gambir_bypass') {
            /* Saat KAI Jarak Jauh sudah masuk sepur belok peron Gambir (Jalur 1/4, dwell > 0), KRL Bogor di sepur lurus (Jalur 2/3) menyalip mulus! */
            if (!(o.isKAI && o.dwell > 0) && !(T.isKAI && T.dwell > 0)) {
              gap = (o.h - T.h) - oLen;
            }
          }
        }
        if (gap > -oLen && gap < 850) {
          if (gap > 165) vt = Math.min(vt, Math.max(4.5, (gap - 60) / 42));
          else vt = Math.min(vt, Math.sqrt(2 * DEC * Math.max(0, gap - 65)));
        }
      }
      if (hazard) vt = hazard.shocked(T) ? 0 : Math.min(vt, Math.sqrt(1.6 * safeRun));
      /* Grid blackout traction halt: electric KRL/MRT/LRT/ARS trains brake smoothly to a stop inside power outage zones */
      if (!T.isKAI && (hazard?.isRailBlackout?.(T) || (Number.isFinite(T._headX) && wCtx.isOutageAt(T._headX, T._headZ)))) {
        vt = 0;
      }
      if (T.dwell <= 0 && T.turnPause <= 0) {
        stepRailKinematics(T, vt, dt, T.doorOpen, T.passengersCrossing || 0);
        const adv = Math.min(T.v * dt, stopCapRun);
        T.h += adv * dir;
        if (pendingStop && (pendingStop.sTarget - T.h) * dir <= 0.08) {
          T.h = pendingStop.sTarget;
          T.v = 0;
          T.acc = 0;
          T.dwellTotal = (T.isLRT || T.isMRT ? 12 : 14) + R() * 4;
          T.dwell = T.dwellTotal;
          T.stopInfo = pendingStop.meta;
          T.done.add(pendingStop.s);
        } else if (pendingLrtEnd && (L - T.h) <= 0.08) {
          T.h = L; T.v = 0; T.acc = 0; T.turnPause = 1.8;
        } else if (T.v * dt >= safeRun) {
          T.v = T.acc = 0;
        }
      }
    }
    const tMs = T.ms || [];
    for (let mi = 0; mi < tMs.length; mi++) tMs[mi]._n0 = tMs[mi]._n;
    const bm0 = nBm;
    let anyInSlab = false;
    const bogieHalf = T.isLRT ? 6.0 : 6.8;
    const cLay = T.carLayout;
    let prevRearX = 0, prevRearY = 0, prevRearZ = 0, hasPrevRear = false;
    for (let i = 0; i < nCars; i++) {
      const cSpec = cLay ? cLay[i] : null;
      const sc = T.h - dir * (cSpec ? cSpec.sOff : (i * carPitch + carPitch * 0.5));
      const sF = sc + dir * bogieHalf, sB = sc - dir * bogieHalf;
      trainAtInto(pl, sF, _trA);
      trainAtInto(pl, sB, _trB);
      let cx0 = (_trA[0] + _trB[0]) * 0.5, cz0 = (_trA[1] + _trB[1]) * 0.5;
      // The first car owns the live simulation pose even when no mesh is drawn.
      // Camera/caster culling must not change disaster or rider input state.
      const tunnelHidden = T.isMRT && (cz0 < 5518 || sc < -4 || sc > L + 18);
      const doorActive = !tunnelHidden && T.doorOpen > 0.35 && !(T.isKAI && i === 0);
      if (!tunnelHidden && cx0 > SX0 - 16 && cx0 < SX1 + 16 && cz0 > SZ0 - 16 && cz0 < SZ1 + 16) anyInSlab = true;
      const carVis = !tunnelHidden && inView(cx0, cz0, 95);
      if (i !== 0 && ((!carVis || (!writeReal && !krlFxOn)) && !doorActive)) { hasPrevRear = false; continue; }
      const drawCar = carVis && writeReal;
      const drawFx = carVis && krlFxOn;
      const isTailFlipped = !T.isKAI && i === nCars - 1;
      const fwdDx = _trA[0] - _trB[0], fwdDz = _trA[1] - _trB[1];
      const dHoriz = Math.hypot(fwdDx, fwdDz) || (bogieHalf * 2);
      const fwdUx = fwdDx / dHoriz, fwdUz = fwdDz / dHoriz;
      const yawFwd = Math.atan2(-fwdDz, fwdDx);
      const yaw = yawFwd + (isTailFlipped ? Math.PI : 0);
      const yF = c.yAt(Math.max(0, Math.min(L, sF)));
      const yB = c.yAt(Math.max(0, Math.min(L, sB)));
      const rawPitch = Math.atan2(yF - yB, dHoriz);
      const pitch = isTailFlipped ? -rawPitch : rawPitch;
      _tq.setFromAxisAngle(_tY, yaw);
      if (Math.abs(pitch) > 1e-4) {
        _tqP.setFromAxisAngle(_tZ, pitch);
        _tq.multiply(_tqP);
      }
      const yBase = (yF + yB) * 0.5;
      /* Smooth ramp deck clearance transition across elevated viaduct approaches (kills +18cm step pop at yBase=4m!) */
      let ry0 = yBase + 0.22 + 0.18 * THREE.MathUtils.smoothstep(yBase, 2.4, 5.4);
      if (T._wreck) {
        if (!T._evacEmitted && !T.isMRT && ctx.tripBridge?.pushDisasterEgress) {
          T._evacEmitted = true;
          for (let ei = 0; ei < 3; ei++) {
            ctx.tripBridge.pushDisasterEgress({ x: cx0 + (ei - 1) * 3.0, z: cz0, doorX: cx0 + (ei - 1) * 3.0, doorZ: cz0, isDisasterEgress: true });
          }
        }
        // Keep eased wreck motion on simulation time so an offscreen train
        // is already at the correct pose when the camera comes back.
        const W = T._wreck, cars = W.cars ||= [];
        let k = cars[i];
        if (k?.absorbed) { hasPrevRear = false; continue; }
        if (k?.pulled) {
          cx0 = k.x; ry0 = k.y; cz0 = k.z;
          _tq.setFromAxisAngle(_tY, k.yaw || 0);
          _tqP.setFromAxisAngle(_tZ, k.pitch || 0); _tq.multiply(_tqP);
          _tqG.setFromAxisAngle(_tX, k.roll || 0); _tq.multiply(_tqG);
          hasPrevRear = false;
        } else {
        const nx = fwdUz, nz = -fwdUx;
        if (!k) {
          const e = W.event;
          const p = Math.min(1.4, e.quake ? W.power : (ctx.disaster?.pressure?.(e, cx0, cz0) ?? W.power));
          const side = (cx0 - e.x) * nx + (cz0 - e.z) * nz >= 0 ? 1 : -1;
          const hv = Math.sin(ti * 12.9898 + i * 78.233) * 43758.5453, r = hv - Math.floor(hv);
          const tip = Math.min(1, Math.max(0, (p - 0.12) / 0.38));
          const floorAt = (x, z) => ctx.disaster?.terrain?.heightAt?.(x, z) ?? ctx.getGroundY?.(x, z) ?? 0;
          const fling = e.nuclear ? 18 * Math.max(0, p - 0.6) : 0;
          const sunk = floorAt(cx0, cz0) < yBase - 2;
          const fall = (yBase > 4 && p > 0.35) || sunk || fling > 0;
          const lat = side * (0.6 + 3.2 * tip + (fall ? 2.5 : 0) + fling);
          const land = fall ? floorAt(cx0 + nx * lat, cz0 + nz * lat) + 1.5 : null;
          const duration = land == null ? 0.75 : Math.max(0.75, Math.sqrt(Math.max(0, ry0 - land) * 2 / 9.81));
          k = cars[i] = { lat, roll: -side * tip * (1.15 + 0.42 * r) * (isTailFlipped ? -1 : 1),
            yaw: (r - 0.5) * 0.6 * tip, y: land, duration };
        }
        const u = Math.max(0, Math.min(1, ((ctx.disaster?.time ?? W.time) - W.time - i*0.035) / k.duration));
        const drift = u * (2 - u);
        cx0 += nx * k.lat * drift; cz0 += nz * k.lat * drift;
        if (k.y != null) ry0 += (k.y - ry0) * u*u;
        _tqP.setFromAxisAngle(_tY, k.yaw * drift); _tq.premultiply(_tqP);
        _tqG.setFromAxisAngle(_tX, k.roll * drift); _tq.multiply(_tqG);
        hasPrevRear = false;
        }
      }
      if (i === 0) { T._headX = cx0; T._headY = ry0; T._headZ = cz0; }
      if ((!carVis || (!writeReal && !krlFxOn)) && !doorActive) { hasPrevRear = false; continue; }
      /* Pasang jembatan kopler/gangway dinamis antar-gerbong pada titik tengah presisi (menutup 100% celah di jalan lurus MAUPUN tikungan!) */
      const fLen = cSpec ? cSpec.fLen : (carPitch * 0.48);
      const rLen = cSpec ? cSpec.rLen : (carPitch * 0.48);
      const sinP = Math.sin(rawPitch), cosP = Math.cos(rawPitch);
      const curFrontX = cx0 + fwdUx * cosP * fLen, curFrontY = ry0 + sinP * fLen, curFrontZ = cz0 + fwdUz * cosP * fLen;
      const curRearX  = cx0 - fwdUx * cosP * rLen, curRearY  = ry0 - sinP * rLen, curRearZ  = cz0 - fwdUz * cosP * rLen;
      if (drawCar && hasPrevRear && pool) {
        const gDx = prevRearX - curFrontX, gDy = prevRearY - curFrontY, gDz = prevRearZ - curFrontZ;
        const gHor = Math.hypot(gDx, gDz);
        const gLen = Math.hypot(gHor, gDy);
        if (gLen > 0.05 && gLen < 3.5) {
          _tqP.setFromAxisAngle(_tY, Math.atan2(-gDz, gDx));
          if (Math.abs(gDy) > 1e-4 && gHor > 1e-3) {
            _tqG.setFromAxisAngle(_tZ, Math.atan2(gDy, gHor));
            _tqP.multiply(_tqG);
          }
          _tm.compose(
            _tp.set((prevRearX + curFrontX) * 0.5, (prevRearY + curFrontY) * 0.5, (prevRearZ + curFrontZ) * 0.5),
            _tqP,
            _tS.set(gLen + 0.28, 1, 1)
          );
          pushCar((T.isKAI && i === 1) ? pool.locoCoupler : pool.gangway, _tm);
        }
      }
      prevRearX = curRearX; prevRearY = curRearY; prevRearZ = curRearZ; hasPrevRear = carVis;
      if (drawCar) _tm.compose(_tp.set(cx0, ry0, cz0), _tq, _t1);
      /* PINTU GESER TERANIMASI & REKAM KOORDINAT PINTU TERBUKA UNTUK BOARDING/ALIGHTING PENUMPANG! */
      if (T.doorOpen > 0.02 && !(T.isKAI && i === 0)) {
        const dXs = T.isLRT ? _lrtDoorXs : (T.isARS || T.isKAI) ? _arsDoorXs : _krlDoorXs;
        const halfW = T.isLRT ? 1.35 : 1.44;
        const doorY = T.isLRT ? 1.98 : 1.94;
        const openW = Math.max(0.08, 1.24 * T.doorOpen);
        const leafSlide = 0.31 + 0.58 * T.doorOpen;
        for (let di = 0; di < dXs.length; di++) {
          const dxLocal = dXs[di];
          for (const sd of [-1, 1]) {
            if (drawCar && nDO < MAX_DOOR_APERTURES) {
              _doorOff.set(dxLocal, doorY, sd * (halfW + 0.015)).applyQuaternion(_tq);
              _doorPos.set(cx0 + _doorOff.x, ry0 + _doorOff.y, cz0 + _doorOff.z);
              _tm.compose(_doorPos, _tq, _tS.set(openW, 1, 1));
              trainDoorOpenMesh.setMatrixAt(nDO++, _tm);
              if (nDL + 2 <= MAX_DOOR_APERTURES * 2) {
                for (const lsd of [-1, 1]) {
                  _doorOff.set(dxLocal + lsd * leafSlide, doorY, sd * (halfW + 0.065)).applyQuaternion(_tq);
                  _doorPos.set(cx0 + _doorOff.x, ry0 + _doorOff.y, cz0 + _doorOff.z);
                  _tm.compose(_doorPos, _tq, _t1);
                  trainDoorLeafMesh.setMatrixAt(nDL++, _tm);
                }
              }
            }
            /* Ekspor posisi dunia pintu kereta HANYA pada sisi peron stasiun (bukan rel sebelah atau tepi viaduk!) */
            if (T.doorOpen > 0.35 && (di === 1 || di === 2 || dXs.length <= 2) && T.doorSpots) {
              _doorOff.set(dxLocal, 0, sd * (halfW + 0.15)).applyQuaternion(_tq);
              const dWx = cx0 + _doorOff.x, dWz = cz0 + _doorOff.z;
              const nx = Math.sin(yaw) * sd, nz = Math.cos(yaw) * sd;
              const stInfo = T.stopInfo;
              let platOk = true;
              if (stInfo && Number.isFinite(stInfo.x) && Number.isFinite(stInfo.z)) {
                const toStX = stInfo.x - cx0, toStZ = stInfo.z - cz0;
                const dSt = Math.hypot(toStX, toStZ);
                if (dSt > 2.0 && (nx * toStX + nz * toStZ) < 0) platOk = false;
              }
              if (platOk) T.doorSpots.push([dWx, yBase + 1.15, dWz, nx, nz]);
            }
          }
        }
        if (drawCar) _tm.compose(_tp.set(cx0, ry0, cz0), _tq, _t1);
      }
      if (i === 0) {
        if (drawCar) {
          pushCar(T.head, _tm);
          pushCar(T.dCab, _tm);
          if (beamOn && !T._wreck && nBm < trainBeamMesh.instanceMatrix.count && anyInSlab) {
            const bx = _trA[0], bz = _trA[1];
            _tm.compose(_tp.set(bx, yF + (yF > 4 ? 0.65 : 0.45), bz), _tq, _tS.set(36, 1, 5.4));
            trainBeamMesh.setMatrixAt(nBm++, _tm);
          }
        }
        if (drawFx && T.v > 2.0 && nSl < KRL_SL_MAX) { _tm.compose(_tp.set(cx0, ry0 + 2.4, cz0), _tq, _tS.set(42, 1, 5.2)); krlSlipMesh.setMatrixAt(nSl++, _tm); }
      } else if (i === nCars - 1) {
        if (drawCar) {
          pushCar(T.tail, _tm);
          pushCar(T.isKAI ? T.dMid : T.dCab, _tm);
        }
      } else {
        const isPanto = T.isLRT ? false : (T.isMRT || T.isARS) ? (i === 1 || i === 4) : (!T.isKAI && (i === 2 || i === 5));
        if (drawCar) {
          if (i === 1 && T.car1) { pushCar(T.car1, _tm); pushCar(T.dCar1 || T.dMid, _tm); }
          else if (i === 4 && T.carPano) { pushCar(T.carPano, _tm); pushCar(T.dPano || T.dMid, _tm); }
          else if (isPanto) { pushCar(T.midP, _tm); pushCar(T.dMid, _tm); }
          else { pushCar(T.mid, _tm); pushCar(T.dMid, _tm); }
        }
        if (isPanto && !T.isKAI && !T.isLRT && drawFx && T.v > 2.0 && nSp < KRL_SP_MAX) {
          _tm.compose(_tp.set(cx0, ry0 + 5.75, cz0), _tq, _tS.set(3.4, 3.4, 3.4));
          krlSparkMesh.setMatrixAt(nSp++, _tm);
        }
      }
    }
    /* LRT-NB TIDAK pernah masuk idle (selalu berbalik fisik di Dukuh Atas BSI ke LRT-SB!);
       koridor lain istirahat hanya setelah SELURUH gerbong keluar batas slab / masuk terowongan MRT! */
    const pastEnd = !c.isLrtNB && (T.h - dir * tLen - (dir > 0 ? L : 0)) * dir > 24;
    if (pastEnd && (!anyInSlab || T.isMRT)) {
      const rushK = 1 - CITY_SCHED.rush * 0.58;
      T.idle = (6 + R() * 14) * rushK;
      for (let mi = 0; mi < tMs.length; mi++) tMs[mi]._n = tMs[mi]._n0;
      nBm = bm0;
    }
  }
  if (writeReal && pool) {
    for (let i = 0; i < poolMeshes.length; i++) _syncTrainPool(poolMeshes[i], poolMeshes[i]._n);
  }
  trainBeamMesh.visible = beamOn && nBm > 0;
  trainBeamMesh.count = beamOn ? nBm : 0;
  if (trainBeamMesh.visible) _uploadRange(trainBeamMesh.instanceMatrix, nBm);
  _syncTrainPool(trainDoorOpenMesh, nDO);
  _syncTrainPool(trainDoorLeafMesh, nDL);
  krlSparkMesh.visible = krlFxOn && nSp > 0; krlSparkMesh.count = krlFxOn ? nSp : 0; if (krlSparkMesh.visible) _uploadRange(krlSparkMesh.instanceMatrix, nSp);
  krlSlipMesh.visible = krlFxOn && nSl > 0; krlSlipMesh.count = krlFxOn ? nSl : 0; if (krlSlipMesh.visible) _uploadRange(krlSlipMesh.instanceMatrix, nSl);
  railCrossings.update(dt, TRAINS);
}
  return {
    TRAINS,
    RAIL_STATIONS,
    TRAIN_MESHES,
    railCrossings,
    stepTrain,
    trainAt,
    trainAtInto,
  };
}
