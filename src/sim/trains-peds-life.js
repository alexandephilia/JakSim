import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export async function initTrainsPedsLife(ctx) {
  const {
    CFD_EDGES, CFG, CITY_SCHED, DRIVE_E, HALTE_OSM, HSTAND, OJOL, PL, R, RAILPL, REC, ROADS, SLAB_CLIP, STOPS, SX0, SX1, SZ0, SZ1, U, VGEO, _isThamrinSudirman, beamGeo, centroid, colorize, fillAttr, inView, loaderSet, nkey, orient, patch, pick, pts2, rainAtSafe, renderer, rep, roadNear, rr, scene, spireM, tick0, toXZ, vehMat, windAt
  } = ctx;
const TRAINS = [];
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
  const findRailRoute = (src, dst) => {
    const dist = new Map(), prev = new Map(), pq = [];
    for (const e of rNodes[src].edges) {
      const k = e.to + ':' + e.si + ':' + (e.rev ? 1 : 0);
      dist.set(k, e.len); prev.set(k, { from: null, e }); pq.push([e.len, k, e.to, e.inD]);
    }
    while (pq.length) {
      let bi = 0; for (let k = 1; k < pq.length; k++) if (pq[k][0] < pq[bi][0]) bi = k;
      const [d, key, u, arrD] = pq.splice(bi, 1)[0];
      if (d > dist.get(key)) continue;
      if (u === dst) { const path = []; let cur = key; while (cur) { const st = prev.get(cur); path.push(st.e); cur = st.from; } return path.reverse(); }
      for (const e of rNodes[u].edges) {
        const dot = arrD[0] * e.outD[0] + arrD[1] * e.outD[1];
        if (dot < 0.55) continue; // cegah putar balik di wesel!
        const nd = d + e.len + (1 - dot) * 400;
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
    const yAt = s => { let lo = 0; while (lo < pl.c.length - 2 && pl.c[lo + 1] < s) lo++; return ys[lo]; };
    return { pl, yAt, isElev: ys[0] > 4 };
  };
  /* Temukan portal tepi slab & pasangkan 6 koridor utama secara unik (2 Viaduk Bogor + 2 Duri-Tanah Abang-Manggarai + 2 Duri-Tanah Abang-Merak) */
  const portals = []; rNodes.forEach((nd, ni) => { if (atEdge([nd.x, nd.z])) portals.push(ni); });
  const nearP = (x, z, yg) => {
    let best = -1, bd = 260;
    for (const ni of portals) { if (rNodes[ni].yg !== yg) continue; const d = Math.hypot(rNodes[ni].x - x, rNodes[ni].z - z); if (d < bd) { bd = d; best = ni; } }
    return best;
  };
  const CORR_SPECS = [
    { name: 'Bogor-A',    a: [1185, 1201],  b: [310, -1985],  yg: 1, kaiMix: true, nTrains: 2 },
    { name: 'Bogor-B',    a: [306, -1985],  b: [1185, 1207],  yg: 1, kaiMix: true, nTrains: 2 },
    { name: 'Cikarang-A', a: [-2831,-1984], b: [-868, 1985],  yg: 0, kaiMix: true, nTrains: 3 },
    { name: 'Cikarang-B', a: [-884, 1985],  b: [-2834,-1984], yg: 0, kaiMix: true, nTrains: 3 },
    { name: 'Rangkas-A',  a: [-2831,-1984], b: [-2356, 1984], yg: 0, kaiMix: true, nTrains: 3 },
    { name: 'Rangkas-B',  a: [-2364, 1984], b: [-2834,-1984], yg: 0, kaiMix: true, nTrains: 3 },
  ];
  const MAIN = [];
  for (const sp of CORR_SPECS) {
    const pA = nearP(sp.a[0], sp.a[1], sp.yg), pB = nearP(sp.b[0], sp.b[1], sp.yg);
    if (pA < 0 || pB < 0 || pA === pB) continue;
    const rt = findRailRoute(pA, pB);
    if (!rt) continue;
    const ch = buildChain(rt);
    ch.corrName = sp.name; ch.kaiMix = sp.kaiMix; ch.nTrains = sp.nTrains || 2; ch.dir = 1;
    MAIN.push(ch);
  }
  /* Daftar stasiun pemberhentian KRL: Gondangdia + Stasiun Tanah Abang Baru + Stasiun Karet! */
  const STN = REC.b.filter(r => r.t === 'train_station' && !/Gambir/i.test(r.n || '')).map(r => [r.n, centroid(orient(r.r.map(pts2))[0])]);
  STN.push(['Stasiun Tanah Abang Baru', [-1858, -10]], ['Stasiun Karet', [-1266, 1916]]);
  for (const c of MAIN) {
    /* gabungkan stasiun dalam jarak 38 m, hindari 2 stop berdekatan < 250 m di stasiun yang sama */
    const rawStops = STN.map(([n, p]) => [n, ...near(c.pl, p[0], p[1])]).filter(s => s[1] < 38).map(s => s[2]).sort((a, b) => a - b);
    const stops = [];
    for (const s of rawStops) if (!stops.length || s - stops[stops.length - 1] > 280) stops.push(s);
    c.stops = stops;
  }
  const CH = MAIN.slice();
  const NCAR = 8, PITCH = 20.5, LEN = NCAR * PITCH, VMAX = 16.5, ACC = 0.75, DEC = 0.9;
  /* ---- model: ex-JR 205 / Tokyo Metro bodi stainless 20 m, livery KAI Commuter (2020-): pita merah + garis putih & abu di bawah jendela,
     garis merah di bawah atap, logo KAI Commuter di panel ujung dekat pintu, logo putih di muka. 4 pintu per sisi, AC atap, pantograf lengan tunggal */
  const W = 1.42, SS = [0.74, 0.76, 0.78], SSD = [0.63, 0.65, 0.67], RED = [0.8, 0.08, 0.09], WHT = [0.94, 0.94, 0.92], DK = [0.15, 0.15, 0.17], DKG = [0.2, 0.21, 0.23],
    GLS = [0.07, 0.09, 0.12], ROOF = [0.5, 0.51, 0.53], UND = [0.12, 0.12, 0.13], ACU = [0.68, 0.69, 0.71];
  const SIDE_Y = [0.95, 1.25, 1.33, 1.6, 1.67, 1.78, 1.85, 2.58, 2.62, 2.78, 2.9, 2.98, 3.05];
  const HALF = SIDE_Y.map(y => [W, y]); for (const a of [25, 50, 75]) { const t = a * Math.PI / 180; HALF.push([W - 0.33 + 0.33 * Math.cos(t), 3.05 + 0.33 * Math.sin(t)]); }
  HALF.push([W - 0.33, 3.38], [0.6, 3.47]); const SEC = [...HALF, [0, 3.5], ...HALF.slice().reverse().map(([z, y]) => [-z, y])]; /* loop tertutup (z,y); tepi bawah menutup sendiri */
  const MK = () => { const P = [], C = [], Lt = [], Mt = [], c3 = new THREE.Color();
    const tri = (a, b, c, col, li, mt, out) => { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      if (out && nx * out[0] + ny * out[1] + nz * out[2] < 0) [b, c] = [c, b]; P.push(...a, ...b, ...c); c3.setRGB(col[0], col[1], col[2], THREE.SRGBColorSpace); for (let k = 0; k < 3; k++) { C.push(c3.r, c3.g, c3.b); Lt.push(li); Mt.push(mt); } };
    const quad = (a, b, c, d, col, li, mt, out) => { tri(a, b, c, col, li, mt, out); tri(a, c, d, col, li, mt, out); };
    const geo = (g, col, li = 0, mt = 0) => { if (g.index) g = g.toNonIndexed(); const p = g.attributes.position.array; c3.setRGB(col[0], col[1], col[2], THREE.SRGBColorSpace); for (let i = 0; i < p.length; i += 3) { P.push(p[i], p[i + 1], p[i + 2]); C.push(c3.r, c3.g, c3.b); Lt.push(li); Mt.push(mt); } };
    const box = (w, h, d, x, y, z, col, li = 0, mt = 0) => geo(new THREE.BoxGeometry(w, h, d).translate(x, y, z), col, li, mt);
    const rod = (x0, y0, x1, y1, z, t, col) => { const l = Math.hypot(x1 - x0, y1 - y0), g = new THREE.BoxGeometry(l, t, t); g.rotateZ(Math.atan2(y1 - y0, x1 - x0)); g.translate((x0 + x1) / 2, (y0 + y1) / 2, z); geo(g, col, 0, 1); };
    const build = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
      g.setAttribute('aLight', new THREE.Float32BufferAttribute(Lt, 1)); g.setAttribute('aMat', new THREE.Float32BufferAttribute(Mt, 1)); g.computeVertexNormals(); return g; };
    return { tri, quad, geo, box, rod, build }; };
  /* mt: 0 cat/vinyl, 1 stainless, 2 kaca */
  const sideCol = (seg, y) => { if (y > 3.05) return [ROOF, 0, 0];
    if (seg === 'g' && y < 2.78) return [DK, 0, 0];
    const b = y < 1.25 ? SS : y < 1.33 ? DK : y < 1.6 ? RED : y < 1.67 ? WHT : (y > 2.9 && y < 2.98) ? RED : null; if (b) return [b, 0, b === SS ? 1 : 0];
    if (seg === 'w' && y > 1.78 && y < 2.62) return [GLS, 4, 2];
    if (seg === 'd' && y < 2.78) return y > 1.85 && y < 2.58 ? [GLS, 4, 2] : [SSD, 0, 1];
    return [SS, 0, 1]; };
  const segs = cab => { const S = [], add = (a, b, t) => S.push([a, b, t]);
    const winRun = (a, b) => { const w = (b - a - 0.6) / 2; add(a, a + 0.2, 'p'); add(a + 0.2, a + 0.2 + w, 'w'); add(a + 0.2 + w, a + 0.4 + w, 'p'); add(a + 0.4 + w, b - 0.2, 'w'); add(b - 0.2, b, 'p'); };
    const door = c => { add(c - 0.65, c - 0.6, 'g'); add(c - 0.6, c + 0.6, 'd'); add(c + 0.6, c + 0.65, 'g'); };
    if (cab) add(-10, -7.55, 'p'); else { add(-10, -9.65, 'p'); add(-9.65, -8.75, 'w'); add(-8.75, -7.55, 'p'); } /* kabin: panel ujung polos untuk logo */ door(-6.9); winRun(-6.25, -2.95); door(-2.3); winRun(-1.65, 1.65); door(2.3); winRun(2.95, 6.25); door(6.9);
    if (cab) { add(7.55, 8.05, 'p'); add(8.05, 9.05, 'w'); add(9.05, 10, 'p'); } else add(7.55, 10, 'p'); return S; };
  const carGeo = (cab, tail, panto) => { const B = MK();
    for (const [x0, x1, t] of segs(cab)) for (let k = 0; k < SEC.length; k++) { const a = SEC[k], b = SEC[(k + 1) % SEC.length], ym = (a[1] + b[1]) / 2, zm = (a[0] + b[0]) / 2;
      const [col, li, mt] = (a[1] === b[1] && a[1] < 1) ? [UND, 0, 0] : sideCol(t, ym); B.quad([x0, a[1], a[0]], [x1, a[1], a[0]], [x1, b[1], b[0]], [x0, b[1], b[0]], col, li, mt, [0, ym - 2.2, zm]); }
    const fan = (x, sgn, colFn) => { for (let k = 0; k < SEC.length; k++) { const a = SEC[k], b = SEC[(k + 1) % SEC.length]; const [col, li, mt] = colFn((a[1] + b[1]) / 2); B.tri([x, 2.2, 0], [x, a[1], a[0]], [x, b[1], b[0]], col, li, mt, [sgn, 0, 0]); } };
    fan(-10, -1, () => [SS, 0, 1]);
    if (!cab) fan(10, 1, () => [SS, 0, 1]);
    else { /* muka kabin: strip horizontal mengikuti level pita samping, jadi livery membungkus ke muka */
      const fc = y => y < 1.25 ? [DKG, 0, 0] : y < 1.33 ? [DK, 0, 0] : y < 1.6 ? [RED, 0, 0] : y < 1.67 ? [WHT, 0, 0] : y < 1.78 ? [DKG, 0, 0] : y < 2.78 ? [GLS, 0, 2] : [DKG, 0, 0];
      for (let k = 0; k < SIDE_Y.length - 1; k++) { const ya = SIDE_Y[k], yb = SIDE_Y[k + 1], [col, li, mt] = fc((ya + yb) / 2); B.quad([10, ya, -W], [10, ya, W], [10, yb, W], [10, yb, -W], col, li, mt, [1, 0, 0]); }
      const RT = SEC.filter(([, y]) => y >= 3.05); for (let k = 0; k < RT.length - 1; k++) B.tri([10, 3.05, 0], [10, RT[k][1], RT[k][0]], [10, RT[k + 1][1], RT[k + 1][0]], ROOF, 0, 0, [1, 0, 0]);
      for (const z of [-0.47, 0.47]) B.box(0.04, 0.98, 0.07, 10.02, 2.28, z, DKG);              /* pilar kaca muka (3 jendela) */
      B.box(0.05, 0.15, 1.15, 10.02, 2.88, 0, [0.9, 0.55, 0.15], 3);                                /* papan tujuan LED oranye */
      for (const z of [-1.05, 1.05]) B.box(0.05, 0.16, 0.34, 10.02, 1.46, z, tail ? [0.75, 0.75, 0.7] : [1, 0.97, 0.88], tail ? 0 : 1, 2); /* lampu utama */
      for (const z of [-0.66, 0.66]) B.box(0.05, 0.12, 0.22, 10.02, 1.46, z, tail ? [0.9, 0.08, 0.06] : [0.35, 0.06, 0.05], tail ? 2 : 0, 2); /* lampu belakang */
      B.box(0.3, 0.42, 2.6, 9.9, 0.62, 0, RED); B.box(0.3, 0.16, 0.3, 10.15, 0.82, 0, DK); }       /* skirt/cowcatcher + kopler */
    for (const e of (cab ? [-1] : [-1, 1])) B.box(0.25, 2.1, 1.75, e * 10.125, 2.05, 0, DK);         /* bellow gangway: 0,25 m tiap ujung = celah 0,5 m */
    B.box(17, 0.4, 2.5, 0, 0.75, 0, UND); for (const x of [-4.2, -1.2, 2.4, 4.8]) B.box(1.6 + (x % 2) * 0.3, 0.32, 2.62, x, 0.72, 0, [0.18, 0.18, 0.2]); /* rangka bawah + kotak peralatan */
    for (const bx of [-7, 7]) { B.box(2.4, 0.22, 2.0, bx, 0.6, 0, UND); for (const z of [-0.97, 0.97]) B.box(2.6, 0.3, 0.14, bx, 0.42, z, [0.1, 0.1, 0.11]);
      for (const ax of [-1.05, 1.05]) for (const z of [-0.74, 0.74]) B.geo(new THREE.CylinderGeometry(0.43, 0.43, 0.1, 12).rotateX(Math.PI / 2).translate(bx + ax, 0.33, z), [0.2, 0.19, 0.18], 0, 1); }
    B.box(4.2, 0.34, 1.9, 0, 3.64, 0, ACU, 0, 1); B.box(3.4, 0.03, 1.4, 0, 3.82, 0, [0.32, 0.33, 0.35]); /* AC atap + kisi */
    for (const x of [-6.5, 6.5]) B.box(0.9, 0.12, 0.7, x, 3.53, 0, ACU, 0, 1);
    if (panto) { const px = 5.6; for (const z of [-0.5, 0.5]) for (const x of [px - 0.6, px + 0.6]) B.box(0.14, 0.22, 0.14, x, 3.6, z, [0.85, 0.85, 0.82]); /* isolator */
      B.box(1.5, 0.08, 1.1, px, 3.74, 0, DK, 0, 1); for (const z of [-0.35, 0.35]) { B.rod(px - 0.5, 3.8, px + 0.9, 4.65, z, 0.07, DK); B.rod(px + 0.9, 4.65, px - 0.1, 5.3, z * 0.3, 0.05, DK); }
      B.box(0.12, 0.06, 1.7, px - 0.1, 5.33, 0, [0.3, 0.3, 0.32], 0, 1); }
    return B.build(); };
  /* ---- logo KAI Commuter: path SVG resmi (Wikimedia Commons "Logo KAI Commuter.svg", public domain), 130,9 × 47,7.
     Atlas: atas = berwarna (biru tua #2d2a70, oranye #ed6b23, merah #ed1c24) untuk sisi; bawah = siluet putih untuk muka */
  const LOGO = [['m 23.054,28.747 h 6.61 l -1.516,-2.492 z m 3.858,-4.52 -6.87,-11.29 L 33.36,0 H 22.84 A 3.16,3.16 0 0 0 20.632,0.898 L 11.302,10.016 12.35,0 H 2.848 L 0.01,27.033 c -0.047,0.438 0.095,0.876 0.4,1.203 0.305,0.327 0.715,0.514 1.156,0.514 H 9.33 l 0.646,-6.07 2.865,-2.777 5.04,7.968 a 1.88,1.88 0 0 0 1.59,0.875 h 3.582 l 1.807,-3.603 z', '#2d2a70'],
    ['m 32.64,28.747 12.87,-7.824 1.638,6.644 c 0.17,0.695 0.794,1.183 1.51,1.183 h 8.33 L 53.268,16.2 67.438,7.58 67.498,7 23.065,28.742 Z M 51.936,11.703 48.462,0 H 40.277 A 4.52,4.52 0 0 0 36.239,2.492 L 24.54,25.774 67.584,6.137 67.651,5.477 Z M 38.1,17.18 40.97,11.107 41.727,9.429 c 0.09,-0.2 0.298,-0.32 0.516,-0.3 0.218,0.02 0.4,0.175 0.454,0.387 l 1.312,5.323 z', '#ed6b23'],
    ['M 62.384,0 A 4.52,4.52 0 0 0 57.892,4.048 L 57.312,9.574 67.654,5.478 68.218,0 Z m -7.082,28.747 h 9.95 l 2.18,-21.164 -10.588,6.443 z', '#2d2a70'],
    ['m 53.257,47.102 q -2.635,0 -4.246,-1.757 -1.6,-1.757 -1.3,-4.598 0.318,-2.824 2.343,-4.598 2.043,-1.774 4.6,-1.774 2.342,0 3.62,1.188 1.296,1.188 1.52,2.86 l -2.318,0.706 q -0.142,-1.033 -0.9,-1.74 -0.745,-0.723 -2.192,-0.723 -1.498,0 -2.755,1.068 -1.24,1.068 -1.46,3.014 -0.2,1.86 0.77,2.945 0.997,1.085 2.565,1.085 1.43,0 2.357,-0.74 0.945,-0.74 1.352,-1.757 l 2.146,0.672 q -0.273,0.74 -0.783,1.447 -0.493,0.706 -1.234,1.326 -0.74,0.62 -1.818,1 -1.06,0.38 -2.282,0.38 z M 62.7,44.38 q 0.565,0.637 1.46,0.637 0.896,0 1.587,-0.637 0.7,-0.637 0.837,-1.774 0.128,-1.137 -0.437,-1.774 -0.548,-0.637 -1.444,-0.637 -0.896,0 -1.605,0.637 -0.692,0.637 -0.82,1.774 -0.128,1.137 0.42,1.774 z m -1.1,-4.994 q 1.418,-1.274 3.33,-1.274 1.912,0 3.025,1.274 1.13,1.274 0.912,3.22 -0.22,1.946 -1.637,3.22 -1.4,1.274 -3.312,1.274 -1.912,0 -3.043,-1.274 -1.114,-1.274 -0.895,-3.22 0.22,-1.946 1.62,-3.22 z', '#ed1c24'],
    ['m 72.175,46.843 h -2.29 l 0.954,-8.473 h 2.187 l -0.116,1.033 q 0.393,-0.586 1.138,-0.93 0.745,-0.344 1.485,-0.344 1.843,0 2.355,1.412 1.072,-1.412 2.846,-1.412 1.292,0 2.08,0.81 0.804,0.81 0.624,2.41 l -0.62,5.494 h -2.222 l 0.566,-5.03 q 0.08,-0.723 -0.25,-1.154 -0.31,-0.448 -1.07,-0.448 -0.706,0 -1.19,0.482 -0.485,0.482 -0.564,1.188 l -0.56,4.96 h -2.273 l 0.566,-5.03 q 0.08,-0.723 -0.25,-1.154 -0.328,-0.448 -1.07,-0.448 -0.723,0 -1.208,0.482 -0.483,0.465 -0.564,1.188 z', '#ed1c24', [0, 14.947]],
    ['m 105.255,46.843 q -0.03,-0.344 0.034,-0.913 -0.4,0.568 -1.08,0.86 -0.668,0.276 -1.392,0.276 -1.498,0 -2.253,-0.947 -0.753,-0.964 -0.592,-2.394 l 0.603,-5.356 h 2.3 l -0.55,4.9 q -0.085,0.758 0.256,1.24 0.344,0.465 1.102,0.465 0.74,0 1.222,-0.448 0.483,-0.465 0.568,-1.223 l 0.555,-4.926 h 2.3 l -0.782,6.94 q -0.1,0.8 -0.087,1.533 z m 8.298,-11.005 -0.285,2.532 h 1.705 l -0.23,2.032 h -1.705 l -0.4,3.548 q -0.06,0.534 0.156,0.758 0.216,0.224 0.733,0.224 0.465,0 0.714,-0.07 l -0.213,1.894 q -0.523,0.207 -1.315,0.207 -1.24,0 -1.886,-0.7 -0.644,-0.706 -0.506,-1.93 l 0.444,-3.944 h -1.533 l 0.23,-2.032 h 0.43 q 0.637,0 1.005,-0.362 0.387,-0.38 0.455,-0.982 l 0.134,-1.188 z m 4.27,5.804 h 3.8 q 0.045,-0.706 -0.383,-1.188 -0.4,-0.482 -1.323,-0.482 -0.827,0 -1.402,0.517 -0.575,0.517 -0.68,1.154 z m 3.765,2.204 1.848,0.568 q -0.476,1.17 -1.578,1.93 -1.084,0.758 -2.583,0.758 -1.826,0 -2.962,-1.223 -1.135,-1.24 -0.902,-3.307 0.22,-1.963 1.6,-3.203 1.382,-1.257 3.07,-1.257 1.963,0 2.934,1.17 0.988,1.17 0.757,3.22 -0.016,0.138 -0.052,0.3 -0.02,0.172 -0.03,0.276 l -0.03,0.12 h -6.062 q -0.06,0.827 0.5,1.378 0.558,0.55 1.42,0.55 1.464,0 2.074,-1.292 z m 9.315,-5.51 -0.26,2.308 q -0.337,-0.07 -0.68,-0.07 -0.982,0 -1.648,0.568 -0.665,0.55 -0.808,1.826 l -0.436,3.875 h -2.3 l 0.954,-8.473 h 2.222 l -0.142,1.257 q 0.77,-1.326 2.56,-1.326 0.2,0 0.53,0.034 z', '#ed1c24']];
  const logoTex = (() => { const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 768; const c = cv.getContext('2d'), s = 1000 / 131;
    for (const half of [0, 1]) for (const [d, col, offs = [0]] of LOGO) for (const ox of offs) { c.save(); c.translate(12 + ox * s, half * 384 + 10); c.scale(s, s); c.fillStyle = half ? '#ffffff' : col; c.fill(new Path2D(d)); c.restore(); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); return t; })();
  const decalGeo = cab => { const gs = [], LW = 1.5, LH = LW * 47.7 / 131, uvRemap = (g, white) => { const uv = g.attributes.uv, v0 = white ? 1 - 758 / 768 : 1 - 374 / 768; for (let i = 0; i < uv.count; i++) uv.setXY(i, (12 + uv.getX(i) * 1000) / 1024, v0 + uv.getY(i) * 364 / 768); return g; };
    for (const sd of [1, -1]) { const g = uvRemap(new THREE.PlaneGeometry(LW, LH), 0); if (sd < 0) g.rotateY(Math.PI); g.translate(cab ? -8.78 : 8.78, 2.2, sd * (W + 0.012)); gs.push(g); }
    if (cab) { const g = uvRemap(new THREE.PlaneGeometry(0.78, 0.78 * 47.7 / 131), 1); g.rotateY(Math.PI / 2); g.translate(10.012, 1.1, 0); gs.push(g); }
    return mergeGeometries(gs); };
  /* ---- logo resmi PT KAI (biru #2d2a70 + oranye #ed6b23) untuk Lokomotif CC206 & Kereta Eksekutif KAI (pakai 3 path SVG resmi dari LOGO[0..2]) ---- */
  const kaiLogoTex = (() => {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 512;
    const c = cv.getContext('2d'), s = 470 / 69;
    for (const half of [0, 1]) {
      for (const [d, col] of LOGO.slice(0, 3)) {
        c.save(); c.translate(20, half * 256 + 26); c.scale(s, s);
        c.fillStyle = half ? '#ffffff' : col; c.fill(new Path2D(d)); c.restore();
      }
    }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); return t;
  })();
  const kaiDecalGeo = isLoco => {
    const gs = [], uvK = (g, white) => {
      const uv = g.attributes.uv, v0 = white ? 1 - 492 / 512 : 1 - 236 / 512;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, (16 + uv.getX(i) * 480) / 512, v0 + uv.getY(i) * 212 / 512);
      return g;
    };
    if (isLoco) {
      /* Sisi kiri-kanan bodi putih CC206: logo KAI besar 2.75 m + hidung depan & belakang 1.15 m */
      const LW = 2.75, LH = LW * 29.5 / 69;
      for (const sd of [1, -1]) { const g = uvK(new THREE.PlaneGeometry(LW, LH), 0); if (sd < 0) g.rotateY(Math.PI); g.translate(0.4, 2.48, sd * 1.392); gs.push(g); }
      const NW = 1.18, NH = NW * 29.5 / 69;
      for (const sd of [1, -1]) { const g = uvK(new THREE.PlaneGeometry(NW, NH), 0); g.rotateY(sd > 0 ? Math.PI / 2 : -Math.PI / 2); g.translate(sd * 8.91, 2.04, 0); gs.push(g); }
    } else {
      /* Gerbong Eksekutif KAI: logo KAI biru-oranye di panel putih bersih dekat kedua ujung pintu (bebas jendela!) */
      const CW = 1.24, CH = CW * 29.5 / 69;
      for (const sd of [1, -1]) for (const xp of [-9.02, 9.02]) {
        const g = uvK(new THREE.PlaneGeometry(CW, CH), 0); if (sd < 0) g.rotateY(Math.PI); g.translate(xp, 2.24, sd * 1.432); gs.push(g);
      }
    }
    return mergeGeometries(gs);
  };
  /* material KRL & KAI: stainless metalik, vinyl livery doff, kaca licin; interior menyala di malam hari; dipotong mulus di tepi slab */
  const CLIP = SLAB_CLIP;
  const krlMat = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.3, clippingPlanes: CLIP, clipShadows: true }), 'krl', sh => {
    sh.vertexShader = rep(sh.vertexShader, '#include <common>', '#include <common>\nattribute float aLight; attribute float aMat; varying float vLight; varying float vMat;');
    sh.vertexShader = rep(sh.vertexShader, '#include <begin_vertex>', '#include <begin_vertex>\nvLight = aLight; vMat = aMat;');
    sh.fragmentShader = rep(sh.fragmentShader, '#include <common>', '#include <common>\nvarying float vLight; varying float vMat;');
    sh.fragmentShader = rep(sh.fragmentShader, '#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = vMat > 1.5 ? 0.06 : vMat > 0.5 ? 0.3 + 0.08 * vnoise(vWPos.xz * 3.0 + vWPos.y) : 0.5; roughnessFactor = mix(roughnessFactor, 0.10, wetAt(vWPos.xz) * 0.78);');
    sh.fragmentShader = rep(sh.fragmentShader, '#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor = vMat > 1.5 ? 0.0 : vMat > 0.5 ? 0.62 : 0.0;');
    sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      if (vLight > 0.5 && vLight < 1.5) totalEmissiveRadiance += vec3(1.0,0.94,0.8) * (0.2 + 9.0*uNight);
      if (vLight > 1.5 && vLight < 2.5) totalEmissiveRadiance += vec3(1.0,0.06,0.03) * (0.3 + 3.5*uNight);
      if (vLight > 2.5 && vLight < 3.5) totalEmissiveRadiance += vec3(1.0,0.5,0.1) * (0.5 + 2.2*uNight) * (0.75 + 0.25*step(0.5, fract(vWPos.y*30.0)));
      if (vLight > 3.5) totalEmissiveRadiance += vec3(0.82,0.9,1.0) * uNight * 0.85; /* lampu TL kabin penumpang lewat jendela */`); });
  const logoMat = patch(new THREE.MeshStandardMaterial({ map: logoTex, alphaTest: 0.45, roughness: 0.45, metalness: 0, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -6, clippingPlanes: CLIP, clipShadows: true }), 'krlLogo');
  const kaiLogoMat = patch(new THREE.MeshStandardMaterial({ map: kaiLogoTex, alphaTest: 0.45, roughness: 0.42, metalness: 0, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -6, clippingPlanes: CLIP, clipShadows: true }), 'kaiLogo');
  /* ---- model KAI Jarak Jauh / Bandara: Lokomotif CC206 (GE CM20EMP) + Gerbong Eksekutif KAI (Putih + Pita Biru Tua #1d3b72 & Oranye #ed6b23) ---- */
  const KAI_BLU = [0.11, 0.23, 0.45], KAI_ORG = [0.92, 0.42, 0.14], KAI_YEL = [0.95, 0.78, 0.12];
  const cc206Geo = () => {
    const B = MK();
    /* badan utama lokomotif CC206 putih-biru-oranye KAI (panjang 17.6 m) */
    B.box(14.4, 2.25, 2.74, 0, 2.18, 0, WHT, 0, 0);
    B.box(14.5, 0.44, 2.78, 0, 1.32, 0, KAI_BLU, 0, 0);
    B.box(14.5, 0.24, 2.79, 0, 1.68, 0, KAI_ORG, 0, 0);
    B.box(14.4, 0.34, 2.66, 0, 3.42, 0, ROOF, 0, 0); // atap lokomotif
    B.box(4.8, 0.30, 1.85, -1.2, 3.68, 0, DKG, 0, 1); // kisi radiator & dynamic brake blister CC206
    B.box(1.1, 0.42, 1.1, 3.4, 3.66, 0, DK, 0, 1);   // cerobong knalpot diesel
    /* hidung kabin miring ikonik GE CC206 (depan +7.2..+9.0 m & belakang -9.0..-7.2 m) */
    for (const sd of [1, -1]) {
      const fHead = sd > 0;
      B.box(1.75, 1.32, 2.68, sd * 8.0, 1.65, 0, WHT, 0, 0);
      B.box(1.80, 0.44, 2.74, sd * 8.02, 1.32, 0, KAI_BLU, 0, 0);
      B.box(1.82, 0.22, 2.75, sd * 8.03, 1.68, 0, KAI_ORG, 0, 0);
      B.box(1.25, 0.96, 2.52, sd * 7.55, 2.72, 0, WHT, 0, 0);
      B.box(0.08, 0.72, 2.15, sd * 8.20, 2.72, 0, GLS, 4, 2); // kaca depan panorama CC206
      B.box(0.32, 0.46, 2.64, sd * 8.82, 0.68, 0, KAI_BLU, 0, 0); // cowcatcher biru KAI
      B.box(0.08, 0.18, 0.34, sd * 8.90, 1.62, 0.78, fHead ? [1, 0.97, 0.86] : [0.9, 0.1, 0.08], fHead ? 1 : 2, 2);
      B.box(0.08, 0.18, 0.34, sd * 8.90, 1.62, -0.78, fHead ? [1, 0.97, 0.86] : [0.9, 0.1, 0.08], fHead ? 1 : 2, 2);
      B.box(0.08, 0.18, 0.46, sd * 8.22, 3.22, 0, fHead ? [1, 0.96, 0.82] : [0.5, 0.1, 0.1], fHead ? 1 : 0, 2); // lampu sorot atas CC206!
      for (const z of [-1.25, 1.25]) B.box(0.10, 1.1, 0.08, sd * 8.86, 1.55, z, KAI_YEL, 0, 0); // handrail kuning CC206
    }
    B.box(16.2, 0.44, 2.55, 0, 0.80, 0, UND);
    for (const bx of [-5.6, 5.6]) {
      B.box(3.4, 0.28, 2.08, bx, 0.62, 0, UND);
      for (const ax of [-1.3, 0, 1.3]) for (const z of [-0.74, 0.74]) B.geo(new THREE.CylinderGeometry(0.45, 0.45, 0.12, 10).rotateX(Math.PI / 2).translate(bx + ax, 0.34, z), [0.2, 0.19, 0.18], 0, 1);
    }
    return B.build();
  };
  const kaiCoachGeo = (isTail) => {
    const B = MK();
    /* gerbong Eksekutif KAI New Generation: bodi putih/stainless + pita biru tua & oranye KAI + jendela panorama hangat */
    B.box(19.6, 2.15, 2.82, 0, 2.05, 0, WHT, 0, 1);
    B.box(19.66, 0.34, 2.86, 0, 1.32, 0, KAI_BLU, 0, 0);
    B.box(19.66, 0.20, 2.87, 0, 1.60, 0, KAI_ORG, 0, 0);
    B.box(19.66, 0.14, 2.84, 0, 2.94, 0, KAI_BLU, 0, 0);
    B.box(19.4, 0.40, 2.66, 0, 3.28, 0, ROOF, 0, 0);
    /* deretan 8 jendela eksekutif lebar di kedua sisi (menyala hangat saat malam!) */
    for (let wi = -3.5; wi <= 3.5; wi += 1.0) {
      for (const z of [-1.42, 1.42]) B.box(1.55, 0.78, 0.05, wi * 2.15, 2.24, z, GLS, 4, 2);
    }
    for (const e of (isTail ? [-1] : [-1, 1])) B.box(0.26, 2.1, 1.75, e * 9.95, 2.05, 0, DK);
    if (isTail) {
      for (const z of [-0.72, 0.72]) B.box(0.08, 0.18, 0.24, 9.84, 1.48, z, [0.92, 0.08, 0.06], 2, 2);
    }
    B.box(17.2, 0.40, 2.52, 0, 0.76, 0, UND);
    for (const bx of [-6.8, 6.8]) {
      B.box(2.4, 0.22, 2.0, bx, 0.60, 0, UND);
      for (const ax of [-1.05, 1.05]) for (const z of [-0.74, 0.74]) B.geo(new THREE.CylinderGeometry(0.43, 0.43, 0.10, 10).rotateX(Math.PI / 2).translate(bx + ax, 0.33, z), [0.2, 0.19, 0.18], 0, 1);
    }
    for (const x of [-4.5, 4.5]) B.box(3.4, 0.30, 1.85, x, 3.58, 0, ACU, 0, 1);
    return B.build();
  };
  const G = {
    head: carGeo(true, false, false), tail: carGeo(true, true, false), mid: carGeo(false, false, false), midP: carGeo(false, false, true),
    dCab: decalGeo(true), dMid: decalGeo(false),
    kaiLoco: cc206Geo(), kaiMid: kaiCoachGeo(false), kaiTail: kaiCoachGeo(true),
    kaiDCab: kaiDecalGeo(true), kaiDMid: kaiDecalGeo(false),
  };
  const IM = (g, m, n, cast = true) => { const im = new THREE.InstancedMesh(g, m, n); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.castShadow = cast; if (cast) im.userData.dyn = true; im.receiveShadow = true; im.frustumCulled = false; im.count = 0; im.visible = false; scene.add(im); return im; };
  let nKRL = 0, nKAI = 0;
  for (const c of MAIN) {
    const nTr = c.nTrains || 2;
    for (let k = 0; k < nTr; k++) {
      /* Pada seluruh 6 koridor aktif: rangkaian KRL Commuter Line (k=0,2) + KA Jarak Jauh / Bandara KAI Lokomotif CC206 Eksekutif (k=1)! */
      const isKAI = Boolean(c.kaiMix && k === 1);
      if (isKAI) nKAI++; else nKRL++;
      const T = { c, dir: c.dir, h: 0, v: 0, dwell: 0, idle: 0, done: new Set(), id: TRAINS.length, isKAI };
      /* Fase tersebar rata & bebas idle awal -> minimal 2-3 rangkaian (KRL + KAI CC206) LANGSUNG tampak melintas & berhenti di Stasiun Tanah Abang! */
      const L = c.pl.L, baseF = /Cikarang-A|Rangkas-A/.test(c.corrName) ? 0.44 : /Cikarang-B|Rangkas-B/.test(c.corrName) ? 0.56 : 0.24;
      const f = (baseF + k / nTr + (R() - 0.5) * 0.05 + 1) % 1;
      const hs = Math.max(LEN + 45, Math.min(L - 40, c.dir > 0 ? L * f : L * (1 - f)));
      T.h = hs; T.v = VMAX;
      for (const s of c.stops) if ((s + c.dir * LEN / 2 - hs) * c.dir < 0) T.done.add(s);
      TRAINS.push(T);
    }
  }
  /* Pool bersama 11 InstancedMesh (6 KRL + 5 KAI) menggantikan 16×6 = 96 draw calls & 64 shadow casters! */
  const krlHead = IM(G.head,    krlMat,     Math.max(1, nKRL),            true);
  const krlTail = IM(G.tail,    krlMat,     Math.max(1, nKRL),            true);
  const krlMid  = IM(G.mid,     krlMat,     Math.max(1, nKRL * 4),        true);
  const krlMidP = IM(G.midP,    krlMat,     Math.max(1, nKRL * 2),        true);
  const krlDCab = IM(G.dCab,    logoMat,    Math.max(1, nKRL * 2),        false);
  const krlDMid = IM(G.dMid,    logoMat,    Math.max(1, nKRL * (NCAR - 2)), false);
  const kaiLoco = IM(G.kaiLoco, krlMat,     Math.max(1, nKAI),            true);
  const kaiTail = IM(G.kaiTail, krlMat,     Math.max(1, nKAI),            true);
  const kaiMid  = IM(G.kaiMid,  krlMat,     Math.max(1, nKAI * (NCAR - 2)), true);
  const kaiDCab = IM(G.kaiDCab, kaiLogoMat, Math.max(1, nKAI),            false);
  const kaiDMid = IM(G.kaiDMid, kaiLogoMat, Math.max(1, nKAI * (NCAR - 1)), false);
  const _krlMs = [krlHead, krlTail, krlMid, krlMidP, krlDCab, krlDMid];
  const _kaiMs = [kaiLoco, kaiTail, kaiMid, kaiDCab, kaiDMid];
  const TRAIN_MESHES = [..._krlMs, ..._kaiMs];
  const TRAIN_POOL = { krlHead, krlTail, krlMid, krlMidP, krlDCab, krlDMid, kaiLoco, kaiTail, kaiMid, kaiDCab, kaiDMid, meshes: TRAIN_MESHES };
  for (let i = 0; i < TRAINS.length; i++) {
    const T = TRAINS[i];
    if (T.isKAI) {
      T.head = kaiLoco; T.tail = kaiTail; T.mid = kaiMid; T.midP = kaiMid; T.dCab = kaiDCab; T.dMid = kaiDMid; T.ms = _kaiMs;
    } else {
      T.head = krlHead; T.tail = krlTail; T.mid = krlMid; T.midP = krlMidP; T.dCab = krlDCab; T.dMid = krlDMid; T.ms = _krlMs;
    }
  }
  /* Rangkaian KAI CC206 & Kereta Eksekutif terparkir di Sepur Stabling Depo Lokomotif Tanah Abang (w1217668324 & w1217668325) + Logo resmi PT KAI! */
  {
    const parkM = new THREE.Matrix4(), parkQ = new THREE.Quaternion(), parkY = new THREE.Vector3(0, 1, 0), parkP = new THREE.Vector3(), park1 = new THREE.Vector3(1, 1, 1);
    const placeDepotCar = (trackId, sOff, geo, dGeo) => {
      const seg = RAILPL.find(x => x.r.id === trackId); if (!seg || sOff < 12 || sOff > seg.pl.L - 12) return;
      const [x, z, tx, tz] = seg.pl.at(sOff);
      parkQ.setFromAxisAngle(parkY, Math.atan2(-tz, tx));
      parkM.compose(parkP.set(x, seg.y + 0.14, z), parkQ, park1);
      const im = new THREE.Mesh(geo, krlMat); im.applyMatrix4(parkM); im.castShadow = true; im.receiveShadow = true; scene.add(im);
      if (dGeo) { const dm = new THREE.Mesh(dGeo, kaiLogoMat); dm.applyMatrix4(parkM); scene.add(dm); }
    };
    /* Sepur 1 Depo (w1217668325): 1 Lokomotif KAI CC206 + 3 Kereta Eksekutif KAI New Generation siap dinas! */
    placeDepotCar('w1217668325', 225, G.kaiLoco, G.kaiDCab);
    placeDepotCar('w1217668325', 246, G.kaiMid,  G.kaiDMid);
    placeDepotCar('w1217668325', 266.5, G.kaiMid, G.kaiDMid);
    placeDepotCar('w1217668325', 287, G.kaiTail, G.kaiDMid);
    /* Sepur 2 Depo (w1217668324): 1 Lokomotif KAI CC206 + 1 Kereta Eksekutif di dekat sepur badug selatan */
    placeDepotCar('w1217668324', 180, G.kaiLoco, G.kaiDCab);
    placeDepotCar('w1217668324', 201, G.kaiTail, G.kaiDMid);
  }
  /* katenari: tiang portal tiap +-48 m, cek clearance terhadap SELURUH rel (baik viaduk y=9 MAUPUN permukaan Tanah Abang y=0!) */
  const KG = []; const bx = (w, h, d, m) => { const g = new THREE.BoxGeometry(w, h, d); g.deleteAttribute('uv'); g.applyMatrix4(m); KG.push(g.toNonIndexed()); };
  const RSEG = []; for (const { pl } of RAILPL) for (let i = 0; i < pl.p.length - 1; i++) RSEG.push([pl.p[i], pl.p[i + 1]]);
  const inClear = (x, z) => RSEG.some(([a, b]) => { const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1, u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2)); return Math.hypot(a[0] + dx * u - x, a[1] + dz * u - z) < 2.25; });
  const KM = new THREE.Matrix4(), KQ = new THREE.Quaternion(), KY = new THREE.Vector3(0, 1, 0), KP = new THREE.Vector3(), K1 = new THREE.Vector3(1, 1, 1);
  for (const c of CH) { let prev = null, zz = 0;
    for (let s = 6; s < c.pl.L - 6; s += 56) { const [x, z, tx, tz] = c.pl.at(s), y = c.yAt(s), nx = tz, nz = -tx; KQ.setFromAxisAngle(KY, Math.atan2(-tz, tx));
      /* skip portal tiang tepat di dalam hall Stasiun Tanah Abang Baru (z=-130..+260, x<-1760) karena sudah pakai kanopi stasiun! */
      const inTAStn = x < -1760 && x > -1910 && z > -135 && z < 265;
      if (!inTAStn) {
        for (const sd of [-1, 1]) { const px = x + nx * sd * 4.1, pz = z + nz * sd * 4.1; if (inClear(px, pz)) continue; KP.set(px, y + 3.4, pz); bx(0.26, 6.8, 0.26, KM.compose(KP, KQ, K1)); }
        KP.set(x, y + 6.7, z); bx(0.22, 0.28, 8.6, KM.compose(KP, KQ, K1));
      }
      zz = zz ? 0 : 1; const o = (zz - 0.5) * 0.35, cx = x + nx * o, cz = z + nz * o;
      if (prev) { const l = Math.hypot(cx - prev[0], cz - prev[1]); KQ.setFromAxisAngle(KY, Math.atan2(-(cz - prev[1]), cx - prev[0])); KP.set((prev[0] + cx) / 2, (prev[2] + y) / 2 + 5.75, (prev[1] + cz) / 2); bx(l, 0.05, 0.05, KM.compose(KP, KQ, K1)); }
      prev = [cx, cz, y]; } }
  if (KG.length) { const km = new THREE.Mesh(mergeGeometries(KG), spireM); km.castShadow = km.receiveShadow = true; scene.add(km); }
  Object.assign(TRAINS, { NCAR, PITCH, LEN, VMAX, ACC, DEC, MAIN, CLIP, pool: TRAIN_POOL, meshes: TRAIN_MESHES });
}
const TRAIN_MESHES = TRAINS.meshes || [];
const _tp = new THREE.Vector3(), _tq = new THREE.Quaternion(), _tm = new THREE.Matrix4(), _tY = new THREE.Vector3(0, 1, 0), _t1 = new THREE.Vector3(1, 1, 1), _tS = new THREE.Vector3();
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
  const { NCAR, PITCH, LEN, VMAX, ACC, DEC, pool } = TRAINS; dt = Math.min(dt, 0.1);
  const writeReal = U.uCel.value <= 0.35;
  const krlFxOn = U.uCel.value > 0.02; let nSp = 0, nSl = 0;
  let nKH = 0, nKT = 0, nKM = 0, nKP = 0, nKDC = 0, nKDM = 0;
  let nAL = 0, nAT = 0, nAM = 0, nADC = 0, nADM = 0;
  for (let ti = 0; ti < TRAINS.length; ti++) {
    const T = TRAINS[ti], c = T.c, pl = c.pl, L = pl.L, dir = T.dir;
    if (T.idle > 0) { T.idle -= dt; if (T.idle > 0) continue;
      /* Mulai 24 m di luar ujung portal (dipotong SLAB_CLIP) -> meluncur masuk halus dari luar tepi slab! */
      T.h = dir > 0 ? -24 : L + 24; T.v = VMAX * 0.88; T.done.clear(); }
    if (T.dwell > 0) { T.dwell -= dt; T.v = 0; }
    else { let vt = VMAX;
      for (let si = 0; si < c.stops.length; si++) { const s = c.stops[si]; if (T.done.has(s)) continue; const ds = (s + dir * LEN / 2 - T.h) * dir; if (ds < -2) { T.done.add(s); continue; }
        vt = Math.min(vt, Math.sqrt(2 * DEC * Math.max(0, ds - 0.3))); if (ds < 0.5 && T.v < 0.5) { T.v = 0; T.dwell = 16 + Math.random() * 10; T.done.add(s); } break; }
      for (let oi = 0; oi < TRAINS.length; oi++) { const o = TRAINS[oi]; if (o !== T && o.c === c && o.idle <= 0) { const gap = (o.h - T.h) * dir - LEN; if (gap > -LEN) vt = Math.min(vt, Math.sqrt(2 * DEC * Math.max(0, gap - 80))); } } /* jaga jarak ±80 m + jarak pengereman */
      T.v = T.v < vt ? Math.min(vt, T.v + ACC * dt) : Math.max(vt, T.v - DEC * 1.4 * dt); T.h += T.v * dir * dt; }
    const kh0 = nKH, kt0 = nKT, km0 = nKM, kp0 = nKP, kdc0 = nKDC, kdm0 = nKDM;
    const al0 = nAL, at0 = nAT, am0 = nAM, adc0 = nADC, adm0 = nADM;
    let anyInSlab = false;
    for (let i = 0; i < NCAR; i++) {
      const sc = T.h - dir * (i * PITCH + PITCH / 2);
      trainAtInto(pl, sc + dir * 7, _trA);
      trainAtInto(pl, sc - dir * 7, _trB);
      const cx0 = (_trA[0] + _trB[0]) * 0.5, cz0 = (_trA[1] + _trB[1]) * 0.5;
      if (cx0 > SX0 - 16 && cx0 < SX1 + 16 && cz0 > SZ0 - 16 && cz0 < SZ1 + 16) anyInSlab = true;
      if (!writeReal && !krlFxOn) continue;
      const yaw = Math.atan2(-(_trA[1] - _trB[1]), _trA[0] - _trB[0]) + (!T.isKAI && i === NCAR - 1 ? Math.PI : 0);
      _tq.setFromAxisAngle(_tY, yaw);
      const yBase = c.yAt(Math.max(0, Math.min(L, sc)));
      const ry0 = yBase + (yBase > 4 ? 0.4 : 0.22);
      if (writeReal) _tm.compose(_tp.set(cx0, ry0, cz0), _tq, _t1);
      if (i === 0) {
        if (writeReal) {
          if (T.isKAI) { pool.kaiLoco.setMatrixAt(nAL++, _tm); pool.kaiDCab.setMatrixAt(nADC++, _tm); }
          else { pool.krlHead.setMatrixAt(nKH++, _tm); pool.krlDCab.setMatrixAt(nKDC++, _tm); }
        }
        if (krlFxOn && T.v > 2.0 && nSl < KRL_SL_MAX) { _tm.compose(_tp.set(cx0, ry0 + 2.4, cz0), _tq, _tS.set(42, 1, 5.2)); krlSlipMesh.setMatrixAt(nSl++, _tm); }
      } else if (i === NCAR - 1) {
        if (writeReal) {
          if (T.isKAI) { pool.kaiTail.setMatrixAt(nAT++, _tm); pool.kaiDMid.setMatrixAt(nADM++, _tm); }
          else { pool.krlTail.setMatrixAt(nKT++, _tm); pool.krlDCab.setMatrixAt(nKDC++, _tm); }
        }
      } else {
        if (i === 2 || i === 5) {
          if (writeReal) {
            if (T.isKAI) { pool.kaiMid.setMatrixAt(nAM++, _tm); pool.kaiDMid.setMatrixAt(nADM++, _tm); }
            else { pool.krlMidP.setMatrixAt(nKP++, _tm); pool.krlDMid.setMatrixAt(nKDM++, _tm); }
          }
          if (!T.isKAI && krlFxOn && T.v > 2.0 && nSp < KRL_SP_MAX) { _tm.compose(_tp.set(cx0, ry0 + 5.75, cz0), _tq, _tS.set(3.4, 3.4, 3.4)); krlSparkMesh.setMatrixAt(nSp++, _tm); }
        } else if (writeReal) {
          if (T.isKAI) { pool.kaiMid.setMatrixAt(nAM++, _tm); pool.kaiDMid.setMatrixAt(nADM++, _tm); }
          else { pool.krlMid.setMatrixAt(nKM++, _tm); pool.krlDMid.setMatrixAt(nKDM++, _tm); }
        }
      }
    }
    /* Hanya istirahat setelah SELURUH 8 gerbong benar-benar keluar dari batas slab diorama -> NOL lenyap mendadak! */
    const pastEnd = (T.h - dir * LEN - (dir > 0 ? L : 0)) * dir > 24;
    if (pastEnd && !anyInSlab) {
      const rushK = 1 - CITY_SCHED.rush * 0.58;
      T.idle = (6 + Math.random() * 16) * rushK;
      nKH = kh0; nKT = kt0; nKM = km0; nKP = kp0; nKDC = kdc0; nKDM = kdm0;
      nAL = al0; nAT = at0; nAM = am0; nADC = adc0; nADM = adm0;
    }
  }
  if (writeReal && pool) {
    _syncTrainPool(pool.krlHead, nKH); _syncTrainPool(pool.krlTail, nKT); _syncTrainPool(pool.krlMid, nKM); _syncTrainPool(pool.krlMidP, nKP);
    _syncTrainPool(pool.krlDCab, nKDC); _syncTrainPool(pool.krlDMid, nKDM);
    _syncTrainPool(pool.kaiLoco, nAL); _syncTrainPool(pool.kaiTail, nAT); _syncTrainPool(pool.kaiMid, nAM);
    _syncTrainPool(pool.kaiDCab, nADC); _syncTrainPool(pool.kaiDMid, nADM);
  }
  krlSparkMesh.visible = krlFxOn && nSp > 0; krlSparkMesh.count = krlFxOn ? nSp : 0; if (krlSparkMesh.visible) _uploadRange(krlSparkMesh.instanceMatrix, nSp);
  krlSlipMesh.visible = krlFxOn && nSl > 0; krlSlipMesh.count = krlFxOn ? nSl : 0; if (krlSlipMesh.visible) _uploadRange(krlSlipMesh.instanceMatrix, nSl);
}

/* ---------- pejalan kaki: graf trotoar/jalur pejalan OSM ---------- */
loaderSet('Pejalan kaki…', 0.82); await tick0();
const WALK = ROADS.filter(rd => ['footway', 'pedestrian', 'path', 'living_street', 'steps', 'primary', 'secondary', 'tertiary', 'residential'].includes(rd.r.c) && !rd.r.y && rd.pl.L > 18);
const _cacheRdMeta = rd => {
  if (rd._k0 !== undefined) return;
  rd._k0 = nkey(rd.pl.p[0]);
  rd._k1 = nkey(rd.pl.p[rd.pl.p.length - 1]);
  rd._isCfd = _isThamrinSudirman(rd.pl.p[0][0], rd.pl.p[0][1], rd.r.n);
  rd.pl.atInto(rd.pl.L * 0.5, _pedAt);
  rd._midX = _pedAt[0]; rd._midZ = _pedAt[1];
};
const WN = new Map();
WALK.forEach(rd => {
  _cacheRdMeta(rd);
  for (const k of [rd._k0, rd._k1]) { if (!WN.has(k)) WN.set(k, []); WN.get(k).push(rd); }
});
CFD_EDGES.forEach(e => _cacheRdMeta(e.rd));
/* pejalan kaki bertulang: 9 bagian (badan, kepala, panggul, paha L/R, betis L/R, lengan L/R) dengan sendi di pinggul (0,92 m), lutut (0,48 m),
   bahu (1,42 m). Rotasi hierarkis di vertex shader: betis menekuk di lutut LALU ikut paha berputar di pinggul. Lutut menekuk saat kaki terayun
   ke depan, lengan berlawanan fase dengan kaki sisi yang sama, badan naik-turun 2× per langkah. Diam: geser berat badan + menoleh */
const pedGeo = (() => { const gs = [], part = (g, id, col, paint) => { g.deleteAttribute('uv'); const n = g.toNonIndexed(); colorize(n, () => col); fillAttr(n, 'aPart', 1, [id]); fillAttr(n, 'aPaint', 1, [paint]); gs.push(n); };
  const SK = [0.62, 0.45, 0.33], PN = [1, 1, 1];
  /* bentuk membulat (dulu 9 kotak): badan = lathe berpinggang & berbahu (dipipihkan depan–belakang), kepala bola + rambut tudung, panggul & tungkai kapsul,
     kaki sepatu kapsul memanjang ke depan. Id part & titik sendi tetap sama → animasi pinggul/lutut/bahu di shader tidak berubah. Segmen rendah (±330 segitiga/orang) */
  const cap = (r, len, x, y, z, sx = 1, sz = 1) => new THREE.CapsuleGeometry(r, len, 2, 6).scale(sx, 1, sz).translate(x, y, z), V2 = (a, b) => new THREE.Vector2(a, b);
  part(new THREE.LatheGeometry([V2(0.01, 0.92), V2(0.15, 0.93), V2(0.16, 1.02), V2(0.14, 1.12), V2(0.17, 1.3), V2(0.19, 1.4), V2(0.13, 1.46), V2(0.05, 1.49)], 8).scale(0.68, 1, 1.05), 0, [1, 1, 1], 1);
  part(new THREE.SphereGeometry(0.105, 10, 8).scale(0.95, 1.1, 0.9).translate(0, 1.6, 0), 1, SK, 0); part(new THREE.SphereGeometry(0.112, 10, 6, 0, Math.PI * 2, 0, 1.6).scale(1.02, 1.05, 0.95).translate(-0.01, 1.62, 0), 1, [0.08, 0.06, 0.05], 0);
  part(new THREE.CylinderGeometry(0.05, 0.05, 0.1, 6).translate(0, 1.5, 0), 1, SK, 0); // leher
  part(cap(0.12, 0.12, 0, 0.9, 0, 0.85, 1.35), 2, PN, 2);
  for (const [sd, th, sn] of [[1, 3, 5], [-1, 4, 6]]) { part(cap(0.075, 0.3, 0, 0.7, 0.09 * sd), th, PN, 2); part(cap(0.058, 0.32, 0, 0.27, 0.09 * sd), sn, PN, 2);
    part(new THREE.CapsuleGeometry(0.048, 0.15, 2, 6).rotateZ(Math.PI / 2).scale(1, 0.9, 1.25).translate(0.05, 0.045, 0.09 * sd), sn, [0.1, 0.1, 0.1], 0); } // sepatu: kapsul rebah ke depan (+x)
  for (const [sd, id] of [[1, 7], [-1, 8]]) { part(cap(0.05, 0.22, 0, 1.27, 0.24 * sd), id, [1, 1, 1], 1); part(cap(0.042, 0.2, 0, 0.98, 0.245 * sd), id, SK, 0); part(new THREE.SphereGeometry(0.045, 6, 5).translate(0, 0.84, 0.245 * sd), id, SK, 0); }
  return mergeGeometries(gs); })();
const pedMat = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.80, clippingPlanes: SLAB_CLIP, clipShadows: true }), 'ped2', sh => {
  sh.vertexShader = rep(sh.vertexShader, '#include <common>', `#include <common>
    attribute vec4 aPed; attribute float aPart; attribute float aPaint; varying float vPedY;
    vec2 rotP(vec2 p, vec2 c, float a){ p -= c; float s = sin(a), co = cos(a); return vec2(co * p.x - s * p.y, s * p.x + co * p.y) + c; }`);
  sh.vertexShader = rep(sh.vertexShader, '#include <begin_vertex>', `#include <begin_vertex>
    vPedY = position.y;
    float _pedZoomK = smoothstep(0.88, 1.36, uZoom);
    /* aPed = (phase, mv, sitK, actMode: 0=normal, 1=ngobrol/gestur, 2=cek HP/foto, 3=jogging) */
    float mv = aPed.y, sitK = aPed.z, actM = aPed.w;
    float isJog = step(2.5, actM) * mv, isChat = step(0.5, actM) * step(actM, 1.5) * (1.0 - mv), isPhone = step(1.5, actM) * step(actM, 2.5) * (1.0 - mv);
    float freq = mix(5.6, 8.6, isJog);
    float ph = uTime * freq + aPed.x, idle = (1.0 - mv) * (1.0 - sitK), sd = (aPart == 3.0 || aPart == 5.0 || aPart == 7.0) ? 1.0 : -1.0;
    float legPh = ph + (sd > 0.0 ? 0.0 : 3.14159);
    float thWalk = mix(0.42, 0.68, isJog) * sin(legPh) * mv;
    float knWalk = mix(0.75, 1.18, isJog) * max(0.0, cos(legPh)) * mv;
    /* Transisi duduk <-> berdiri mulus di vertex shader: paha tekuk ke depan (+1.42 rad di pinggul), betis turun (-1.38 rad di lutut)! */
    float th = mix(thWalk, 1.42, sitK);
    float knee = mix(knWalk, 1.38, sitK);
    if (aPart == 5.0 || aPart == 6.0) { transformed.xy = rotP(transformed.xy, vec2(0.0, 0.48), -knee); transformed.xy = rotP(transformed.xy, vec2(0.0, 0.92), th); }
    else if (aPart == 3.0 || aPart == 4.0) transformed.xy = rotP(transformed.xy, vec2(0.0, 0.92), th);
    else if (aPart == 7.0 || aPart == 8.0) {
      float armW = -mix(0.38, 0.72, isJog) * sin(legPh) * mv + idle * 0.06 * sin(uTime * 1.1 + aPed.x * 3.0 + sd);
      float armChat = (0.48 + 0.32 * sin(uTime * 3.6 + aPed.x * 2.0 + sd * 1.4)) * isChat;
      float armPhone = (sd > 0.0 ? 0.96 : 0.62) * isPhone;
      float armSit = (0.34 + 0.14 * sin(uTime * 1.8 + aPed.x + sd)) * sitK;
      float arm = armW + armChat + armPhone + armSit;
      transformed.xy = rotP(transformed.xy, vec2(0.0, 1.42), arm);
    }
    if (aPart == 1.0) {
      float look = (idle + sitK * 0.5) * 0.68 * sin(uTime * 0.42 + aPed.x * 5.0) * smoothstep(0.25, 0.9, sin(uTime * 0.24 + aPed.x));
      float nod = (isChat * 0.14 * sin(uTime * 3.2 + aPed.x) - isPhone * 0.22);
      vec2 hz = transformed.xz; float s = sin(look), c = cos(look); transformed.xz = vec2(c * hz.x - s * hz.y, s * hz.x + c * hz.y);
      transformed.xy = rotP(transformed.xy, vec2(0.0, 1.50), nod);
    }
    if (aPart != 3.0 && aPart != 4.0 && aPart != 5.0 && aPart != 6.0) {
      transformed.y += abs(cos(ph)) * mix(0.045, 0.085, isJog) * mv;
      transformed.z += (idle + isChat * 0.6) * 0.035 * sin(uTime * 0.65 + aPed.x * 2.0) * (transformed.y / 1.6);
      transformed.x += (mv * mix(0.04, 0.11, isJog) - sitK * 0.04) * (transformed.y - 0.9);
    }
    transformed.y -= sitK * 0.38;
    transformed *= _pedZoomK;`);
  sh.vertexShader = rep(sh.vertexShader, '#include <color_vertex>', `vColor = vec3(1.0); vColor *= color;
    #ifdef USE_INSTANCING_COLOR
    float hp = fract(aPed.x * 0.159), h2 = fract(aPed.x * 0.371), h3 = fract(aPed.x * 0.713);
    /* Variasi celana/rok komuter Jakarta (hitam kantor, navy, khaki chino, denim, abu tua, zaitun, cokelat) */
    vec3 pants = hp < 0.24 ? vec3(0.08, 0.09, 0.12) : hp < 0.44 ? vec3(0.11, 0.15, 0.24) : hp < 0.60 ? vec3(0.32, 0.28, 0.22) : hp < 0.76 ? vec3(0.20, 0.28, 0.40) : hp < 0.88 ? vec3(0.22, 0.23, 0.25) : vec3(0.18, 0.15, 0.12);
    /* Variasi warna kulit Indonesia (sawo matang, tan hangat, kuning langsat, cokelat gelap) */
    float isSkin = step(aPaint, 0.5) * step(0.30, color.r);
    vec3 skinTone = mix(vec3(0.84, 0.76, 0.68), vec3(1.16, 1.08, 0.98), h2);
    /* Hijab / kerudung autentik Jakarta (~38% pejalan kaki pada tudung kepala) */
    float isHairCap = step(0.5, aPart) * step(aPart, 1.5) * step(1.54, position.y) * step(color.r, 0.20);
    vec3 hijabCol = h3 < 0.16 ? vec3(0.72, 0.47, 0.51) : h3 < 0.32 ? vec3(0.85, 0.80, 0.72) : h3 < 0.48 ? vec3(0.15, 0.23, 0.36) : h3 < 0.64 ? vec3(0.42, 0.52, 0.44) : h3 < 0.80 ? vec3(0.46, 0.16, 0.21) : vec3(0.74, 0.58, 0.24);
    float hasHijab = isHairCap * step(h2, 0.38);
    /* Pola aksen batik halus pada ~22% kemeja torso */
    float isShirt = step(0.5, aPaint) * step(aPaint, 1.5);
    float batikPat = step(0.78, h3) * (0.86 + 0.28 * sin(position.y * 36.0 + position.z * 28.0 + aPed.x));
    vec3 shirtCol = instanceColor.xyz * (isShirt * step(0.78, h3) > 0.5 ? mix(vec3(1.0), vec3(0.86, 0.68, 0.48) * batikPat, 0.55) : vec3(1.0));
    vColor = aPaint > 1.5 ? vColor * pants : (hasHijab > 0.5 ? hijabCol : vColor * mix(mix(vec3(1.0), skinTone, isSkin), shirtCol, aPaint));
    #endif`);
  sh.fragmentShader = rep(sh.fragmentShader, '#include <common>', '#include <common>\nvarying float vPedY;');
  sh.fragmentShader = rep(sh.fragmentShader, '#include <aomap_fragment>', `#include <aomap_fragment>
    /* Opsi 1 Pedestrian Micro-Grounding + Sunlit Cloth Backlit Rim Translucency! */
    {
      float _footAO = mix(0.58, 1.0, smoothstep(0.0, 0.38, vPedY));
      reflectedLight.indirectDiffuse *= _footAO;
      float _litP = smoothstep(0.02, 0.22, dot(reflectedLight.directDiffuse, vec3(0.2126, 0.7152, 0.0722)));
      vec3 _Vp = normalize(vViewPosition), _Np = normalize(normal);
      float _clothRim = pow(1.0 - clamp(dot(_Np, _Vp), 0.0, 1.0), 2.2) * smoothstep(0.75, 1.55, vPedY);
      reflectedLight.directDiffuse += diffuseColor.rgb * uSunCol * _clothRim * _litP * 0.58 * (1.0 - uNight * 0.9) * (1.0 - uCel);
    }`); });
/* ---- SIMPUL KEPADATAN JAKARTA PUSAT (Monas, Bundaran HI, Tanah Abang, Mal, MRT, Halte TJ, Istiqlal, Stasiun) ---- */
const JAK_HUBS = [
  { name: 'Monas',          p: toXZ(106.82714, -6.17539), r: 220, w: 6.5, stand: 145, plazaR: [24, 96] },
  { name: 'Bundaran HI',    p: toXZ(106.82300, -6.19498), r: 190, w: 7.0, stand: 92,  ringR: [66, 76] },
  { name: 'Grand Indonesia',p: toXZ(106.82065, -6.19520), r: 135, w: 5.5, stand: 48 },
  { name: 'Plaza Indonesia',p: toXZ(106.82195, -6.19320), r: 125, w: 5.2, stand: 42 },
  { name: 'Sarinah',        p: toXZ(106.82365, -6.18745), r: 130, w: 5.4, stand: 50 },
  { name: 'MRT Dukuh Atas', p: toXZ(106.82290, -6.20070), r: 165, w: 6.2, stand: 64 },
  { name: 'Stasiun Gambir', p: toXZ(106.83060, -6.17665), r: 145, w: 4.8, stand: 42 },
  { name: 'Tanah Abang',    p: toXZ(106.81320, -6.18620), r: 240, w: 7.5, stand: 118 },
  { name: 'Gondangdia',     p: toXZ(106.83260, -6.18600), r: 120, w: 4.2, stand: 28 },
  { name: 'Istiqlal',       p: toXZ(106.83135, -6.17020), r: 160, w: 4.5, stand: 44 },
  { name: 'Katedral',       p: toXZ(106.83305, -6.16920), r: 100, w: 3.2, stand: 20 },
  { name: 'Jl Sabang',      p: toXZ(106.82530, -6.18580), r: 120, w: 4.6, stand: 36 },
];
const HALTE_HUBS = HALTE_OSM.map(h => h.c).concat(STOPS.map(s => [s.x, s.z]));
const FOOT_SET = new Set(['footway', 'pedestrian', 'path', 'living_street', 'steps']);
/* Bobot jalan kaki berdasarkan kedekatan ke simpul transportasi/mal/plaza agar kerumunan punya tujuan nyata */
const WALK_W = WALK.map(rd => {
  const [mx, mz] = rd.pl.at(rd.pl.L * 0.5);
  let mult = FOOT_SET.has(rd.r.c) ? 1.85 : 1.0;
  for (const h of JAK_HUBS) { const d = Math.hypot(mx - h.p[0], mz - h.p[1]); if (d < h.r) mult = Math.max(mult, h.w); }
  for (const hc of HALTE_HUBS) { if (Math.hypot(mx - hc[0], mz - hc[1]) < 65) { mult = Math.max(mult, 3.0); break; } }
  return rd.pl.L * mult;
});
const PEDS = [], NP = WALK.length ? CFG.peds : 0, WALKW = WALK_W.reduce((s, w) => s + w, 0);
const pickWalk = () => { let t = R() * WALKW; for (let i = 0; i < WALK.length; i++) { t -= WALK_W[i]; if (t <= 0) return WALK[i]; } return WALK[0]; };
const UMB_PAL = ['#c62828', '#1565c0', '#f9a825', '#00838f', '#6a1b9a', '#cfd8dc', '#2e7d32', '#ad1457'];
const KOKO_PAL = ['#f5f5f2', '#ecebe4', '#e3ebe6', '#f2efe6', '#dde5e8'];
const SPORT_PAL = ['#ff5252', '#2979ff', '#00e676', '#ffab00', '#f5f5f5', '#00bcd4', '#e040fb'];
for (let i = 0; i < NP; i++) {
  const rd = pickWalk(), isFoot = FOOT_SET.has(rd.r.c);
  /* di jalan bermotor, pejalan kaki berjalan rapi di TROTOAR pinggir jalan (bukan di tengah aspal!) */
  const lat = isFoot ? rr(-0.4, 0.4) * Math.max(0.6, rd.r.w) : (rd.r.w * 0.5 + rr(0.9, 1.8)) * (R() < 0.5 ? 1 : -1);
  PEDS.push({ rd, s: R() * rd.pl.L, d: R() < 0.5 ? 1 : -1, v: rr(1.0, 1.55), lat, ph: rr(0, 6.28), wait: 0, col: new THREE.Color().setHSL(R(), rr(0.18, 0.68), rr(0.32, 0.80)), hasUmb: R() < 0.72, umbK: 0, umbCol: new THREE.Color(pick(UMB_PAL, UMB_PAL.map(() => 1))) });
}
/* Jumat Siang Istiqlal: 180 jamaah berbaju koko/putih mengalir dari Juanda/Gambir/Lapangan Banteng menuju Masjid Istiqlal! */
const IST_POS = toXZ(106.83135, -6.17020);
const IST_WALK = WALK.filter(rd => { const [mx, mz] = rd.pl.at(rd.pl.L * 0.5); return Math.hypot(mx - IST_POS[0], mz - IST_POS[1]) < 480; });
if (IST_WALK.length) {
  for (let i = 0; i < 180; i++) {
    const rd = IST_WALK[Math.floor(R() * IST_WALK.length)], isFoot = FOOT_SET.has(rd.r.c);
    const lat = isFoot ? rr(-0.4, 0.4) * Math.max(0.8, rd.r.w) : (rd.r.w * 0.5 + rr(0.8, 1.9)) * (R() < 0.5 ? 1 : -1);
    PEDS.push({ role: 'jumat', rd, s: R() * rd.pl.L, d: R() < 0.5 ? 1 : -1, v: rr(1.05, 1.45), lat, ph: rr(0, 6.28), wait: 0, col: new THREE.Color(pick(KOKO_PAL, KOKO_PAL.map(() => 1))), hasUmb: R() < 0.65, umbK: 0, umbCol: new THREE.Color(pick(UMB_PAL, UMB_PAL.map(() => 1))) });
  }
}
/* Minggu Pagi CFD Thamrin-Sudirman: 220 pelari & pejalan kaki memenuhi badan aspal Thamrin-Sudirman & Bundaran HI! */
if (CFD_EDGES.length) {
  for (let i = 0; i < 220; i++) {
    const e = CFD_EDGES[Math.floor(R() * CFD_EDGES.length)];
    const lat = rr(-0.42, 0.42) * Math.max(2.0, e.r.w);
    PEDS.push({ role: 'cfd', rd: e.rd, s: R() * e.rd.pl.L, d: R() < 0.5 ? 1 : -1, v: rr(1.35, 2.75), lat, ph: rr(0, 6.28), wait: 0, col: new THREE.Color(pick(SPORT_PAL, SPORT_PAL.map(() => 1))), hasUmb: R() < 0.45, umbK: 0, umbCol: new THREE.Color(pick(UMB_PAL, UMB_PAL.map(() => 1))) });
  }
}
/* Pengunjung warung makan siang & PKL malam di sekitar warung/tenda PKL nyata Jakarta Pusat (100% di trotoar/bahu jalan, NOL di aspal!) */
const PKL_DATA = window.__PKL_SPOTS || [];
if (PKL_DATA.length) {
  for (let i = 0, tries = 0; i < 96 && tries < 400; tries++) {
    const sp = PKL_DATA[Math.floor(R() * PKL_DATA.length)];
    const a = R() * 6.283, r = rr(0.8, 2.0), px = sp[0] + Math.cos(a) * r, pz = sp[2] + Math.sin(a) * r;
    if (roadNear(px, pz, -1, 0.65)) continue;
    PEDS.push({ role: sp[3] === 2 ? 'warung' : 'pkl', stand: 1, x: px, y: sp[1] + 0.02, z: pz, yaw: a + Math.PI, ph: rr(0, 62.8), col: new THREE.Color().setHSL(R(), rr(0.2, 0.7), rr(0.35, 0.78)), hasUmb: false, umbK: 0, umbCol: new THREE.Color('#c62828') });
    i++;
  }
}
/* Kerumunan hidup di simpul Jakarta Pusat (berkelompok rapi di plaza & TROTOAR pinggir jalan -> 100% bebas aspal via roadNear!) */
for (const h of JAK_HUBS) {
  const [hx, hz] = h.p;
  if (h.plazaR) {
    for (let k = 0, tries = 0; k < h.stand && tries < 600; tries++) {
      const grp = Math.min(h.stand - k, 2 + Math.floor(R() * 3));
      const a = R() * 6.283, rad = rr(h.plazaR[0], h.plazaR[1]);
      const cx = hx + Math.cos(a) * rad, cz = hz + Math.sin(a) * rad;
      if (roadNear(cx, cz, -1, 1.2)) continue;
      for (let g = 0; g < grp; g++) {
        const ga = (g / grp) * 6.283 + R() * 0.4, gr = rr(0.45, 0.90);
        const px = cx + Math.cos(ga) * gr, pz = cz + Math.sin(ga) * gr;
        if (!roadNear(px, pz, -1, 0.65)) { HSTAND.push([px, 0.22, pz, ga + Math.PI + rr(-0.3, 0.3)]); k++; }
      }
    }
  } else if (h.ringR) {
    /* Trotoar luar Bundaran HI & pintu MRT HI (di luar aspal bundaran!) */
    for (let k = 0, tries = 0; k < h.stand && tries < 600; tries++) {
      const a = R() * 6.283, rad = rr(h.ringR[0], h.ringR[1]);
      const px = hx + Math.cos(a) * rad, pz = hz + Math.sin(a) * rad;
      if (roadNear(px, pz, -1, 0.75)) continue;
      HSTAND.push([px, 0.22, pz, a + Math.PI + rr(-0.7, 0.7)]); k++;
    }
  } else {
    const nearW = WALK.filter(rd => { const [mx, mz] = rd.pl.at(rd.pl.L * 0.5); return Math.hypot(mx - hx, mz - hz) < h.r; });
    if (nearW.length) {
      for (let k = 0, tries = 0; k < h.stand && tries < 700; tries++) {
        const rd = nearW[Math.floor(R() * nearW.length)], isF = FOOT_SET.has(rd.r.c);
        const s0 = R() * rd.pl.L, [wx, wz, tx, tz] = rd.pl.at(s0);
        const side = R() < 0.5 ? 1 : -1;
        const lat = isF ? rr(-0.35, 0.35) * Math.max(0.8, rd.r.w) : (rd.r.w * 0.5 + rr(1.25, 2.15)) * side;
        const cx = wx + tz * lat, cz = wz - tx * lat;
        if (roadNear(cx, cz, -1, 0.85)) continue;
        const grp = Math.min(h.stand - k, 2 + Math.floor(R() * 2));
        for (let g = 0; g < grp; g++) {
          const ga = (g / grp) * 6.283 + R() * 0.5, gr = rr(0.32, 0.65);
          const px = cx + Math.cos(ga) * gr, pz = cz + Math.sin(ga) * gr;
          if (!roadNear(px, pz, -1, 0.60)) { HSTAND.push([px, rd.y0 + 0.04, pz, ga + Math.PI + rr(-0.35, 0.35)]); k++; }
        }
      }
    }
  }
}
/* Penunggu halte & orang nongkrong di spot ramai Jakarta Barat & Petojo (Tribeca Park CP, Taman Anggrek, Petojo Melintang, Jl. Kesehatan, RSUD Tarakan, Trisakti, Tomang) */
const WEST_HANGOUTS = [
  [106.79017, -6.17710, 26, 22], // Tribeca Park Central Park (ramai nongkrong!)
  [106.79230, -6.17820, 14, 16], // Plaza depan Mall Taman Anggrek
  [106.81675, -6.17210, 12, 14], // Koridor Jl. Petojo Melintang (Realta / Kelurahan)
  [106.81540, -6.17360, 10, 14], // Koridor Jl. Kesehatan / Mako Paspampres
  [106.81010, -6.17150, 12, 14], // Depan RSUD Tarakan & Halte Tarakan
  [106.81690, -6.17000, 10, 10], // Halte TransJakarta Petojo / BCA Suryopranoto
  [106.79450, -6.16780, 12, 16], // Kampus Universitas Trisakti / Grogol
  [106.79950, -6.17650, 10, 14], // Koridor Jl. Tomang Raya
];
for (const [lon, lat, cnt, rad] of WEST_HANGOUTS) {
  const [hx, hz] = toXZ(lon, lat);
  for (let k = 0; k < cnt; k++) {
    const a = R() * 6.283, r = Math.sqrt(R()) * rad;
    HSTAND.push([hx + Math.cos(a) * r, 0.25, hz + Math.sin(a) * r, R() * 6.283]);
  }
}
for (const [x, y, z, yaw] of HSTAND) {
  /* Invarian mutlak: orang di tanah (y < 0.75, bukan peron halte/stasiun) DILARANG di tengah aspal jalan!
     Semua orang plaza/hub/halte/warung sekarang PUNYA SIKLUS HIDUP (jalan <-> duduk <-> berdiri <-> ngobrol <-> cek HP), bukan patung mati! */
  if (y < 0.75 && roadNear(x, z, -1, 0.55)) continue;
  const onDeck = y >= 0.75;
  const r0 = R();
  const st0 = onDeck ? (r0 < 0.40 ? 'phone' : r0 < 0.72 ? 'chat' : 'walk') : (r0 < 0.38 ? 'walk' : r0 < 0.64 ? 'sit' : r0 < 0.84 ? 'chat' : 'phone');
  PEDS.push({ stand: 1, onDeck, hx: x, hz: z, x, y, z, tx: x, tz: z, yaw, st: st0, stT: rr(2.5, 11.0), sitK: st0 === 'sit' ? 1 : 0, v: rr(0.95, 1.45), ph: rr(0, 62.8), col: new THREE.Color().setHSL(R(), rr(0.2, 0.7), rr(0.35, 0.8)), hasUmb: y < 0.6 && R() < 0.62, umbK: 0, umbCol: new THREE.Color(pick(UMB_PAL, UMB_PAL.map(() => 1))) });
}
const NPT = PEDS.length;
const pedMesh = new THREE.InstancedMesh(pedGeo, pedMat, Math.max(1, NPT)); pedMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
const pedAttr = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, NPT) * 4), 4); pedAttr.setUsage(THREE.DynamicDrawUsage); pedMesh.geometry.setAttribute('aPed', pedAttr);
PEDS.forEach((p, i) => pedMesh.setColorAt(i, p.col)); if (pedMesh.instanceColor) pedMesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
pedMesh.castShadow = true; pedMesh.userData.dyn = true; pedMesh.receiveShadow = true; pedMesh.frustumCulled = false; pedMesh.layers.set(1); scene.add(pedMesh);

/* Payung pejalan kaki saat hujan lokal (1 InstancedMesh, buka halus saat rainAt > 0.20!) */
const umbGeo = (() => {
  const g1 = new THREE.ConeGeometry(0.58, 0.22, 8, 1, true).translate(0, 0.11, 0).toNonIndexed();
  colorize(g1, () => [1, 1, 1]);
  const g2 = new THREE.CylinderGeometry(0.016, 0.016, 0.68, 5).translate(0, -0.24, 0).toNonIndexed();
  colorize(g2, () => [0.22, 0.22, 0.24]);
  return mergeGeometries([g1, g2]);
})();
const umbMat = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.06, side: THREE.DoubleSide, clippingPlanes: SLAB_CLIP, clipShadows: true }), 'umb', sh => {
  sh.vertexShader = rep(sh.vertexShader, '#include <begin_vertex>', '#include <begin_vertex>\ntransformed *= smoothstep(0.88, 1.36, uZoom);');
});
const umbMesh = new THREE.InstancedMesh(umbGeo, umbMat, Math.max(1, NPT));
umbMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
umbMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, NPT) * 3), 3); umbMesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
umbMesh.frustumCulled = false; umbMesh.castShadow = false; umbMesh.receiveShadow = true; umbMesh.layers.set(1); umbMesh.count = 0; scene.add(umbMesh);

const _pedM = new THREE.Matrix4(), _pedQ = new THREE.Quaternion(), _pedY = new THREE.Vector3(0, 1, 0), _pedS = new THREE.Vector3(1.05, 1.05, 1.05), _pedP = new THREE.Vector3(), _umbS = new THREE.Vector3();
const _nearShelter = (x, z) => { for (let i = 0; i < HALTE_HUBS.length; i++) if (Math.hypot(x - HALTE_HUBS[i][0], z - HALTE_HUBS[i][1]) < 22) return true; return false; };
function stepPeds(dt) {
  const { CAM, ENV } = ctx;
  const writeReal = U.uCel.value <= 0.35;
  const M = _pedM, Q = _pedQ, Y = _pedY, S = _pedS, P = _pedP, US = _umbS; let vis = 0, nUmb = 0;
  const jumatOn = CITY_SCHED.jumat, cfdOn = CITY_SCHED.cfd, midOn = CITY_SCHED.midday, pklOn = CITY_SCHED.nightPKL;
  const jumatOut = ENV.hour > 12.85; /* sebelum 12:51 jamaah menuju Istiqlal, setelahnya bubar mengalir keluar! */
  const hasAnyRain = (ENV.anyRain || 0) > 0.02;
  for (let i = 0; i < PEDS.length; i++) {
    const p = PEDS[i]; let mv = 0, roleScale = 1.0;
    if (p.role === 'jumat') { if (jumatOn < 0.04) continue; roleScale = jumatOn; }
    else if (p.role === 'cfd') { if (cfdOn < 0.04) continue; roleScale = cfdOn; }
    else if (p.role === 'warung') { const wk = Math.max(midOn, pklOn * 0.55); if (wk < 0.08) continue; roleScale = wk; }
    else if (p.role === 'pkl') { if (pklOn < 0.08) continue; roleScale = pklOn; }

    if (p.stand) {
      if (!inView(p.x, p.z, 36)) continue;
      const locR = hasAnyRain ? rainAtSafe(p.x, p.z) : 0;
      const isWarung = p.role === 'warung' || p.role === 'pkl';
      p.stT = (p.stT ?? rr(3, 10)) - dt;
      if (p.st === 'walk') {
        const dx = p.tx - p.x, dz = p.tz - p.z, dist = Math.hypot(dx, dz);
        if (dist < 0.45 || p.stT <= 0) {
          /* Sampai tujuan: pilih aktivitas hidup berikutnya (duduk, ngobrol, cek HP/foto, atau jalan lagi!) */
          const q = R();
          if (isWarung) p.st = q < 0.62 ? 'sit' : q < 0.84 ? 'chat' : 'walk';
          else if (p.onDeck) p.st = q < 0.42 ? 'phone' : q < 0.74 ? 'chat' : 'walk';
          else p.st = q < 0.34 ? 'sit' : q < 0.62 ? 'chat' : q < 0.84 ? 'phone' : 'walk';
          p.stT = p.st === 'sit' ? rr(7, 16) : rr(4, 11);
        } else {
          const spd = (p.v || 1.15) * (locR > 0.22 ? 1.25 : 1.0);
          p.x += (dx / dist) * Math.min(dist, spd * dt); p.z += (dz / dist) * Math.min(dist, spd * dt); mv = 1;
          const ya = Math.atan2(-dz, dx); let dy = ya - p.yaw; dy -= Math.round(dy / 6.2832) * 6.2832; p.yaw += dy * Math.min(1, dt * 6);
        }
      } else if (p.stT <= 0) {
        /* Selesai duduk / ngobrol / cek HP -> bangkit berdiri & cari titik jalan baru yang aman dari aspal! */
        const rad = p.onDeck ? 2.2 : (isWarung ? 4.5 : 11.0);
        let found = false;
        for (let tries = 0; tries < 5; tries++) {
          const a = R() * 6.283, d = rr(rad * 0.28, rad);
          const cx = (p.hx ?? p.x) + Math.cos(a) * d, cz = (p.hz ?? p.z) + Math.sin(a) * d;
          if (p.onDeck || !roadNear(cx, cz, -1, 0.85)) { p.tx = cx; p.tz = cz; found = true; break; }
        }
        if (found) { p.st = 'walk'; p.stT = rr(6, 14); }
        else { p.st = p.st === 'sit' ? 'chat' : 'phone'; p.stT = rr(4, 9); }
      }
      const wantSit = (p.st === 'sit' && !mv && locR < 0.22) ? 1 : 0;
      p.sitK = (p.sitK || 0) + (wantSit - (p.sitK || 0)) * Math.min(1, dt * 2.6);
      const actM = mv ? 0 : (p.st === 'chat' ? 1 : p.st === 'phone' ? 2 : 0);
      const wantUmb = (p.hasUmb && locR > 0.20) ? 1 : 0;
      p.umbK = (p.umbK || 0) + (wantUmb - (p.umbK || 0)) * Math.min(1, dt * 3.5);
      if (writeReal) {
        const k = vis++; Q.setFromAxisAngle(Y, p.yaw); P.set(p.x, p.y, p.z); S.setScalar(1.05 * roleScale);
        M.compose(P, Q, S); pedMesh.setMatrixAt(k, M); pedMesh.setColorAt(k, p.col);
        pedAttr.array[k * 4] = p.ph; pedAttr.array[k * 4 + 1] = mv; pedAttr.array[k * 4 + 2] = p.sitK; pedAttr.array[k * 4 + 3] = actM;
        if (p.umbK > 0.04) {
          const bob = mv ? Math.abs(Math.cos(U.uTime.value * 5.6 + p.ph)) * 0.045 : 0;
          P.set(p.x, p.y + (1.84 - p.sitK * 0.38 + bob) * roleScale, p.z); US.setScalar(p.umbK * roleScale);
          M.compose(P, Q, US); umbMesh.setMatrixAt(nUmb, M); umbMesh.setColorAt(nUmb++, p.umbCol);
        }
      }
      continue;
    }
    p.rd.pl.atInto(p.s, _pedAt);
    const cx0 = _pedAt[0], cz0 = _pedAt[1];
    const locR = hasAnyRain ? rainAtSafe(cx0, cz0) : 0;
    const sheltering = !p.hasUmb && locR > 0.22 && _nearShelter(cx0, cz0);
    if (sheltering) { mv = 0; }
    else if (p.wait > 0) { p.wait -= dt; }
    else {
      const spdMul = locR > 0.22 ? (p.hasUmb ? 1.18 : 1.48) : (p.role === 'cfd' ? 1.25 : 1.0);
      p.s += p.v * spdMul * p.d * dt; mv = 1;
      if (p.s > p.rd.pl.L || p.s < 0) {
        const atEnd = p.s > p.rd.pl.L;
        const endK = atEnd ? p.rd._k1 : p.rd._k0;
        const list = WN.get(endK);
        _pedOpts.length = 0;
        if (list) {
          for (let j = 0; j < list.length; j++) {
            const r = list[j];
            if (r === p.rd) continue;
            if (p.role === 'cfd' && !r._isCfd) continue;
            _pedOpts.push(r);
          }
        }
        if (_pedOpts.length) {
          let n = _pedOpts[Math.floor(R() * _pedOpts.length)];
          /* Jumat Siang: pilih simpang trotoar yang mengarah mendekati (atau menjauhi pasca-salat) Masjid Istiqlal! */
          if (p.role === 'jumat' && _pedOpts.length > 1 && R() < 0.78) {
            let bestScore = -1e9;
            for (let j = 0; j < _pedOpts.length; j++) {
              const o = _pedOpts[j];
              const dIst = Math.hypot(o._midX - IST_POS[0], o._midZ - IST_POS[1]);
              const sc = jumatOut ? dIst : -dIst;
              if (sc > bestScore) { bestScore = sc; n = o; }
            }
          }
          const atStart = n._k0 === endK; p.rd = n; p.s = atStart ? 0 : n.pl.L; p.d = atStart ? 1 : -1;
          /* Rekomputasi offset bahu jalan / trotoar setiap pindah ruas -> pejalan kaki dari gang/footway TIDAK PERNAH nyasar ke tengah jalan raya! */
          if (p.role !== 'cfd') {
            const isF2 = FOOT_SET.has(n.r.c);
            p.lat = isF2 ? rr(-0.35, 0.35) * Math.max(0.6, n.r.w) : (n.r.w * 0.5 + rr(1.15, 1.95)) * (p.lat >= 0 ? 1 : -1);
          }
        } else { p.d *= -1; p.s = Math.max(0, Math.min(p.rd.pl.L, p.s)); }
        if (p.role !== 'cfd' && R() < 0.14) p.wait = rr(1, 5);
      }
    }
    p.rd.pl.atInto(p.s, _pedAt);
    const x = _pedAt[0], z = _pedAt[1], tx = _pedAt[2], tz = _pedAt[3];
    let ya = Math.atan2(-tz * p.d, tx * p.d);
    if (p.yaw === undefined) p.yaw = ya; let dy = ya - p.yaw; dy -= Math.round(dy / 6.2832) * 6.2832; p.yaw += dy * Math.min(1, dt * 6);
    if (!writeReal || !inView(x, z, 36)) continue;
    Q.setFromAxisAngle(Y, p.yaw);
    const px = x + tz * p.lat, pz = z - tx * p.lat, py = p.rd.y0 + 0.02;
    const k = vis++; P.set(px, py, pz); S.setScalar(1.05 * roleScale); M.compose(P, Q, S); pedMesh.setMatrixAt(k, M); pedMesh.setColorAt(k, p.col);
    const walkAct = mv ? (p.role === 'cfd' ? 3 : 0) : (p.ph % 2 > 1 ? 2 : 1);
    pedAttr.array[k * 4] = p.ph; pedAttr.array[k * 4 + 1] = mv; pedAttr.array[k * 4 + 2] = 0; pedAttr.array[k * 4 + 3] = walkAct;
    const wantUmb = (p.hasUmb && locR > 0.20) ? 1 : 0;
    p.umbK = (p.umbK || 0) + (wantUmb - (p.umbK || 0)) * Math.min(1, dt * 3.5);
    if (p.umbK > 0.04) {
      const bob = mv ? Math.abs(Math.cos(U.uTime.value * 5.6 + p.ph)) * 0.045 : 0;
      P.set(px, py + (1.84 + bob) * roleScale, pz); US.setScalar(p.umbK * roleScale);
      M.compose(P, Q, US); umbMesh.setMatrixAt(nUmb, M); umbMesh.setColorAt(nUmb++, p.umbCol);
    }
  }
  if (writeReal) {
    pedMesh.count = vis;
    if (vis > 0) { _uploadRange(pedMesh.instanceMatrix, vis); _uploadRange(pedAttr, vis); if (pedMesh.instanceColor) _uploadRange(pedMesh.instanceColor, vis); }
    umbMesh.visible = nUmb > 0 && CAM.cur.zoom > 0.88; umbMesh.count = nUmb;
    if (umbMesh.visible) { _uploadRange(umbMesh.instanceMatrix, nUmb); if (umbMesh.instanceColor) _uploadRange(umbMesh.instanceColor, nUmb); }
  }
  pedMesh.castShadow = U.uPpm.value > 0.95;
}

/* ---------- MINGGU PAGI CFD: 150 PESEPEDA GOWES DI THAMRIN-SUDIRMAN + LAMPU PKL MALAM + OJOL NGETEM STASIUN ---------- */
const bikeGeo = (() => {
  const gs = [], addG = (g, col, pt = 0) => { g.deleteAttribute('uv'); const n = g.index ? g.toNonIndexed() : g; colorize(n, () => col); fillAttr(n, 'aLight', 1, [0]); fillAttr(n, 'aPaint', 1, [pt]); gs.push(n); };
  /* 2 roda tipis, rangka sepeda, stang, & pesepeda berhelm warna-warni! */
  for (const x of [-0.55, 0.55]) addG(new THREE.TorusGeometry(0.32, 0.04, 5, 10).translate(x, 0.34, 0), [0.08, 0.08, 0.09]);
  addG(new THREE.BoxGeometry(1.05, 0.06, 0.06).translate(0, 0.62, 0), [0.85, 0.85, 0.88], 1);
  addG(new THREE.BoxGeometry(0.06, 0.52, 0.06).translate(0.42, 0.66, 0), [0.22, 0.22, 0.24]);
  addG(new THREE.BoxGeometry(0.06, 0.06, 0.48).translate(0.45, 0.92, 0), [0.15, 0.15, 0.16]);
  addG(new THREE.CapsuleGeometry(0.14, 0.42, 2, 6).rotateZ(-0.35).translate(-0.08, 1.24, 0), [1, 1, 1], 1); /* jersey gowes */
  addG(new THREE.SphereGeometry(0.12, 8, 6).translate(0.08, 1.62, 0), [0.95, 0.95, 0.95], 1); /* helm sepeda */
  return mergeGeometries(gs);
})();
const CFD_BIKES = [];
if (CFD_EDGES.length) {
  for (let i = 0; i < 150; i++) {
    const e = CFD_EDGES[Math.floor(R() * CFD_EDGES.length)];
    CFD_BIKES.push({ e, s: R() * e.pl.L, v: rr(4.2, 7.6), lat: rr(-0.42, 0.42) * Math.max(2.0, e.r.w), col: new THREE.Color(pick(SPORT_PAL, SPORT_PAL.map(() => 1))) });
  }
}
const cfdBikeMesh = new THREE.InstancedMesh(bikeGeo, vehMat, Math.max(1, CFD_BIKES.length));
cfdBikeMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
cfdBikeMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, CFD_BIKES.length) * 3), 3); cfdBikeMesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
const cfdBikeBrake = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, CFD_BIKES.length)), 1);
cfdBikeMesh.geometry.setAttribute('aBrake', cfdBikeBrake);
cfdBikeMesh.frustumCulled = false; cfdBikeMesh.castShadow = true; cfdBikeMesh.userData.dyn = true; cfdBikeMesh.receiveShadow = true; cfdBikeMesh.layers.set(1); cfdBikeMesh.count = 0; scene.add(cfdBikeMesh);

/* Ojol ngetem di depan stasiun KRL & MRT (Tanah Abang, Gondangdia, Karet, Dukuh Atas, Bundaran HI, Gambir, Sarinah) */
const OJOL_STANDS = [];
const OJOL_HUB_COORDS = [
  [106.81085, -6.18555, 10], // Stasiun Tanah Abang
  [106.83255, -6.18605, 8],  // Stasiun Gondangdia
  [106.81595, -6.20235, 8],  // Stasiun Karet / BNI City
  [106.82290, -6.20070, 9],  // MRT Dukuh Atas
  [106.82325, -6.19450, 7],  // MRT Bundaran HI
  [106.83055, -6.17660, 8],  // Stasiun Gambir
  [106.82375, -6.18750, 6],  // Sarinah
];
for (const [lon, lat, cnt] of OJOL_HUB_COORDS) {
  const [hx, hz] = toXZ(lon, lat);
  const nearE = DRIVE_E.filter(e => { const [mx, mz] = e.pl.at(e.pl.L * 0.5); return !e.rd.yfn && Math.hypot(mx - hx, mz - hz) < 110; });
  if (!nearE.length) continue;
  for (let k = 0; k < cnt; k++) {
    const e = nearE[k % nearE.length], s = e.pl.L * (0.2 + 0.6 * ((k * 0.37) % 1));
    const [px, pz, tx, tz] = e.pl.at(s), side = (k % 2 ? 1 : -1) * (e.r.w * 0.5 + 0.55);
    OJOL_STANDS.push({ x: px + tz * side, y: e.rd.y0 + 0.03, z: pz - tx * side, yaw: Math.atan2(-tz, tx) + rr(-0.25, 0.25), col: new THREE.Color(pick(OJOL, [1, 1, 1])), rainCol: new THREE.Color('#00e060'), _wet: false });
  }
}
const ojolQueueMesh = new THREE.InstancedMesh(VGEO.moto.clone(), vehMat, Math.max(1, OJOL_STANDS.length));
const ojolBrake = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, OJOL_STANDS.length)), 1);
ojolQueueMesh.geometry.setAttribute('aBrake', ojolBrake);
ojolQueueMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, OJOL_STANDS.length) * 3), 3);
ojolQueueMesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
/* Matriks statis ojol ngetem di-bake SEKALI saat init (0 upload instanceMatrix per frame!) */
{ const om = new THREE.Matrix4(), oq = new THREE.Quaternion(), op = new THREE.Vector3(), os = new THREE.Vector3(1, 1, 1);
  for (let i = 0; i < OJOL_STANDS.length; i++) {
    const o = OJOL_STANDS[i];
    oq.setFromAxisAngle(_pedY, o.yaw); op.set(o.x, o.y, o.z); om.compose(op, oq, os);
    ojolQueueMesh.setMatrixAt(i, om); ojolQueueMesh.setColorAt(i, o.col);
  }
  if (OJOL_STANDS.length > 0) { ojolQueueMesh.instanceMatrix.needsUpdate = true; ojolQueueMesh.instanceColor.needsUpdate = true; } }
ojolQueueMesh.frustumCulled = false; ojolQueueMesh.castShadow = true; ojolQueueMesh.userData.dyn = true; ojolQueueMesh.receiveShadow = true; ojolQueueMesh.layers.set(1); ojolQueueMesh.count = 0; scene.add(ojolQueueMesh);
let _ojolAnyWet = false;

/* Lampu hangat tungsten PKL & Warung malam (2700K glow di bawah tenda PKL & gerobak seluruh Jakarta Pusat!) */
const pklGlowU = { uPklK: { value: 0 } };
const pklGlowMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  uniforms: { uTime: U.uTime, uWet: U.uWet, uPklK: pklGlowU.uPklK },
  vertexShader: `varying vec2 vUv; varying float vId; void main(){ vUv = uv; vId = float(gl_InstanceID); gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0); }`,
  fragmentShader: `uniform float uTime, uWet, uPklK; varying vec2 vUv; varying float vId;
    void main(){
      float r = length((vUv - 0.5) * 2.0);
      float pool = pow(max(1.0 - r, 0.0), 1.85);
      float bulb = exp(-r * r * 14.0) * 0.75;
      float flick = 0.92 + 0.08 * sin(uTime * 3.1 + vId * 7.7);
      float a = (pool * 0.72 + bulb) * flick * uPklK * (0.85 + 0.45 * uWet);
      if (a < 0.005) discard;
      gl_FragColor = vec4(vec3(1.05, 0.62, 0.22) * a, 1.0);
    }`
});
const pklGlowMesh = new THREE.InstancedMesh(beamGeo, pklGlowMat, Math.max(1, PKL_DATA.length));
{ const pm = new THREE.Matrix4(), pq = new THREE.Quaternion(), pp = new THREE.Vector3(), ps = new THREE.Vector3();
  PKL_DATA.forEach((sp, i) => { const sz = sp[3] === 1 ? 6.2 : sp[3] === 2 ? 5.2 : 4.0; pm.compose(pp.set(sp[0], sp[1] + 0.16, sp[2]), pq, ps.set(sz, 1, sz)); pklGlowMesh.setMatrixAt(i, pm); });
  pklGlowMesh.instanceMatrix.needsUpdate = true; }
pklGlowMesh.frustumCulled = false; pklGlowMesh.layers.set(1); pklGlowMesh.renderOrder = 2; pklGlowMesh.count = PKL_DATA.length; scene.add(pklGlowMesh);

function stepLivingCity(dt) {
  const { CAM, ENV } = ctx;
  const M = _pedM, Q = _pedQ, Y = _pedY, P = _pedP, S = _pedS;
  const writeReal = U.uCel.value <= 0.35;
  /* 1. Lampu PKL & Warung malam (menyala hangat jam 17:30 - 01:00) */
  pklGlowU.uPklK.value = CITY_SCHED.nightPKL * (0.25 + 0.75 * U.uNight.value);
  pklGlowMesh.visible = writeReal && pklGlowU.uPklK.value > 0.02 && PKL_DATA.length > 0;
  /* 2. Ojol ngetem di pintu stasiun & MRT: matriks statis dibekukan pasca-init, hanya update count/vis & warna jas hujan saat status hujan berubah! */
  const nOjolWant = (writeReal && CAM.cur.zoom > 0.85) ? Math.min(OJOL_STANDS.length, Math.round(OJOL_STANDS.length * CITY_SCHED.ojolK)) : 0;
  ojolQueueMesh.count = nOjolWant;
  ojolQueueMesh.visible = nOjolWant > 0;
  const hasAnyRain = (ENV.anyRain || 0) > 0.02;
  if (nOjolWant > 0 && (hasAnyRain || _ojolAnyWet)) {
    let dirty = false, anyWet = false, maxDirty = 0;
    for (let i = 0; i < OJOL_STANDS.length; i++) {
      const o = OJOL_STANDS[i];
      const wet = hasAnyRain && rainAtSafe(o.x, o.z) > 0.20;
      if (wet) anyWet = true;
      if (wet !== o._wet) { o._wet = wet; ojolQueueMesh.setColorAt(i, wet ? o.rainCol : o.col); dirty = true; maxDirty = i + 1; }
    }
    _ojolAnyWet = anyWet;
    if (dirty && ojolQueueMesh.instanceColor) _uploadRange(ojolQueueMesh.instanceColor, maxDirty);
  }
  /* 3. Minggu Pagi CFD: 150 pesepeda gowes memenuhi Thamrin-Sudirman! */
  const cfdK = CITY_SCHED.cfd;
  let nbk = 0;
  if (writeReal && cfdK > 0.04 && CFD_BIKES.length) {
    for (let i = 0; i < CFD_BIKES.length; i++) {
      const b = CFD_BIKES[i];
      b.s += b.v * dt;
      if (b.s >= b.e.pl.L) {
        let nexts = b.e._cfdOut;
        if (!nexts) nexts = b.e._cfdOut = b.e.out.filter(o => o.cfdClosed);
        if (nexts.length) { b.s -= b.e.pl.L; b.e = nexts[Math.floor(R() * nexts.length)]; }
        else b.s = 0;
      }
      b.e.pl.atInto(b.s, _pedAt);
      const x = _pedAt[0], z = _pedAt[1], tx = _pedAt[2], tz = _pedAt[3];
      const px = x + tz * b.lat, pz = z - tx * b.lat;
      if (!inView(px, pz, 45)) continue;
      Q.setFromAxisAngle(Y, Math.atan2(-tz, tx)); P.set(px, b.e.yat(b.s), pz); S.setScalar(cfdK); M.compose(P, Q, S);
      cfdBikeMesh.setMatrixAt(nbk, M); cfdBikeMesh.setColorAt(nbk++, b.col);
    }
  }
  cfdBikeMesh.visible = nbk > 0; cfdBikeMesh.count = nbk;
  if (nbk > 0) { _uploadRange(cfdBikeMesh.instanceMatrix, nbk); if (cfdBikeMesh.instanceColor) _uploadRange(cfdBikeMesh.instanceColor, nbk); }
}

/* ---------- burung: merpati (boids di atas Monas) + elang bondol (fauna maskot Jakarta) melayang di termal.
   Sayap 2 segmen (bahu + siku) dikepak di vertex shader dengan fase berbeda; tubuh miring (banking) mengikuti belokan ---------- */
const NPG = CFG.birds, NKITE = 3, NB = NPG + NKITE;
const birdGeo = (() => { const P = [], PT = []; const tri = (a, b, c, pt) => { P.push(...a, ...b, ...c); PT.push(pt, pt, pt); };
  const N = [0, 0, 0.5], T = [0, 0, -0.42], U1 = [0, 0.085, 0.02], D1 = [0, -0.075, 0.06], Lx = [-0.075, 0, 0.02], Rx = [0.075, 0, 0.02];
  for (const [a, b] of [[U1, Rx], [Rx, D1], [D1, Lx], [Lx, U1]]) { tri(N, a, b, 3); tri(T, b, a, 0); } // kepala (3) & badan (0)
  for (const sd of [-1, 1]) { const S0 = [sd * 0.07, 0.02, 0.13], S1 = [sd * 0.07, 0.02, -0.12], E0 = [sd * 0.45, 0.03, 0.07], E1 = [sd * 0.45, 0.03, -0.17], T0 = [sd * 0.92, 0.0, -0.06], T1 = [sd * 0.78, 0.0, -0.24];
    tri(S0, E0, S1, 1); tri(S1, E0, E1, 1); tri(E0, T0, E1, 2); tri(E1, T0, T1, 2); }
  tri([0, 0.01, -0.36], [-0.15, 0.0, -0.64], [0.15, 0.0, -0.64], 4); // ekor
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aPart', new THREE.Float32BufferAttribute(PT, 1)); g.computeVertexNormals();
  const ab = new Float32Array(NB * 4); for (let i = 0; i < NB; i++) { const kite = i >= NPG; ab.set([R() * 6.28, kite ? 0.15 : 1, kite ? 4.2 : 13 + R() * 3, kite ? 1 : 0], i * 4); }
  g.setAttribute('aB', new THREE.InstancedBufferAttribute(ab, 4)); return g; })();
const birdMat = patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, side: THREE.DoubleSide }), 'bird2', sh => {
  sh.vertexShader = rep(sh.vertexShader, '#include <common>', '#include <common>\nattribute float aPart; attribute vec4 aB; varying float vPart; varying float vSp; varying float vSide;');
  sh.vertexShader = rep(sh.vertexShader, '#include <begin_vertex>', `#include <begin_vertex>
    vPart = aPart; vSp = aB.w; vSide = sign(position.x);
    float fl = aB.y * (0.55 + 0.45 * smoothstep(-0.4, 0.4, sin(uTime * 0.35 + aB.x * 3.0))); // fase luncur: amplitudo turun berkala
    float a1 = sin(uTime * aB.z + aB.x) * 0.8 * fl + 0.14, a2 = sin(uTime * aB.z + aB.x - 0.9) * 0.6 * fl + 0.06 - (1.0 - fl) * 0.1;
    if (aPart > 0.5 && aPart < 2.5) { float sd = sign(position.x); vec2 r = vec2(abs(position.x) - 0.07, position.y - 0.02);
      if (aPart > 1.5) { vec2 e = vec2(0.38, 0.01), d = r - e; d = vec2(d.x * cos(a2) - d.y * sin(a2), d.x * sin(a2) + d.y * cos(a2)); r = e + d; }
      r = vec2(r.x * cos(a1) - r.y * sin(a1), r.x * sin(a1) + r.y * cos(a1)); transformed.x = sd * (0.07 + r.x); transformed.y = 0.02 + r.y; }
    transformed.y += aPart < 0.5 ? -sin(uTime * aB.z + aB.x) * 0.02 * fl : 0.0;`);
  sh.fragmentShader = rep(sh.fragmentShader, '#include <common>', '#include <common>\nvarying float vPart; varying float vSp; varying float vSide;');
  sh.fragmentShader = rep(sh.fragmentShader, '#include <color_fragment>', `#include <color_fragment>
    vec3 pg = vPart < 0.5 ? vec3(0.50, 0.52, 0.56) : vPart < 1.5 ? vec3(0.62, 0.64, 0.67) : vPart < 2.5 ? vec3(0.30, 0.31, 0.34) : vPart < 3.5 ? vec3(0.36, 0.40, 0.42) : vec3(0.34, 0.35, 0.38);
    vec3 kt = vPart < 0.5 ? vec3(0.50, 0.24, 0.12) : vPart < 1.5 ? vec3(0.56, 0.27, 0.13) : vPart < 2.5 ? vec3(0.14, 0.09, 0.07) : vPart < 3.5 ? vec3(0.93, 0.91, 0.86) : vec3(0.58, 0.31, 0.16);
    diffuseColor.rgb = pow(mix(pg, kt, vSp), vec3(2.2)) * (gl_FrontFacing ? 1.0 : 0.82);`); });
const birdMesh = new THREE.InstancedMesh(birdGeo, birdMat, NB); birdMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); birdMesh.frustumCulled = false; birdMesh.castShadow = birdMesh.receiveShadow = true; birdMesh.userData.dyn = true; scene.add(birdMesh);
const BC = new THREE.Vector3(ctx.state.MONAS ? ctx.state.MONAS.c[0] : 0, 100, ctx.state.MONAS ? ctx.state.MONAS.c[1] : 0);
const BIRDS = [];
for (let i = 0; i < NB; i++) { const kite = i >= NPG; BIRDS.push(kite ? { kite, a: R() * 6.28, rad: rr(55, 95), w: rr(0.16, 0.22) * (R() < 0.5 ? -1 : 1), y: rr(85, 130), cx: BC.x + rr(-80, 80), cz: BC.z + rr(-80, 80), p: new THREE.Vector3(), v: new THREE.Vector3(1, 0, 0), roll: 0 }
  : { p: new THREE.Vector3(BC.x + rr(-120, 120), rr(55, 140), BC.z + rr(-120, 120)), v: new THREE.Vector3(rr(-1, 1), rr(-0.2, 0.2), rr(-1, 1)).setLength(rr(8, 12)), roll: 0 }); }
const BTMP = { M: new THREE.Matrix4(), Q: new THREE.Quaternion(), Qr: new THREE.Quaternion(), F: new THREE.Vector3(), A: new THREE.Vector3(), C: new THREE.Vector3(), S: new THREE.Vector3(), t: new THREE.Vector3(), Z: new THREE.Vector3(0, 0, 1), sc: new THREE.Vector3(), pv: new THREE.Vector3() };
function stepBirds(dt, t) { const { M, Q, Qr, F, A, C, S, t: tmp, Z, sc, pv } = BTMP;
  for (let i = 0; i < NB; i++) { const b = BIRDS[i]; pv.copy(b.v);
    if (b.kite) { // termal: lingkaran yang pusatnya hanyut ikut angin, ketinggian naik turun pelan
      const w = windAt(b.cx, b.cz, t); b.cx += w[0] * dt * 1.5; b.cz += w[1] * dt * 1.5; if (Math.hypot(b.cx - BC.x, b.cz - BC.z) > 260) { b.cx += (BC.x - b.cx) * dt * 0.05; b.cz += (BC.z - b.cz) * dt * 0.05; }
      b.a += b.w * dt; const np = tmp.set(b.cx + Math.cos(b.a) * b.rad, b.y + Math.sin(t * 0.07 + i) * 14, b.cz + Math.sin(b.a) * b.rad); b.v.subVectors(np, b.p).divideScalar(Math.max(dt, 1e-3)); if (b.p.lengthSq() === 0) b.v.set(-Math.sin(b.a), 0, Math.cos(b.a)); b.p.copy(np);
      if (b.v.lengthSq() < 1e-4) b.v.set(1, 0, 0); }
    else { A.set(0, 0, 0); C.set(0, 0, 0); S.set(0, 0, 0); let n = 0;
      for (let k = 0; k < NPG; k++) { const o = BIRDS[k]; if (o === b) continue; const d = b.p.distanceTo(o.p); if (d < 26) { n++; A.add(o.v); C.add(o.p); if (d < 6) S.add(tmp.subVectors(b.p, o.p).divideScalar(d * d + 0.1)); } }
      F.set(0, 0, 0); if (n) { F.add(A.divideScalar(n).sub(b.v).multiplyScalar(0.6)); F.add(C.divideScalar(n).sub(b.p).multiplyScalar(0.12)); }
      F.add(S.multiplyScalar(28)); tmp.subVectors(BC, b.p); const dc = tmp.length(); if (dc > 160) F.add(tmp.multiplyScalar(0.02 * (dc - 160) / dc));
      if (b.p.y < 55) F.y += (55 - b.p.y) * 0.3; if (b.p.y > 150) F.y -= (b.p.y - 150) * 0.3;
      for (let k = NPG; k < NB; k++) { const kp = BIRDS[k].p, d = b.p.distanceTo(kp); if (d < 45) F.add(tmp.subVectors(b.p, kp).multiplyScalar(30 / (d * d + 1))); } // menghindari elang
      const w = windAt(b.p.x, b.p.z, t); F.x += w[0] * 0.5; F.z += w[1] * 0.5;
      b.v.addScaledVector(F, dt); b.v.setLength(Math.min(15, Math.max(7, b.v.length()))); b.p.addScaledVector(b.v, dt); }
    // banking: kecepatan belok (yaw rate) → roll, diperhalus
    const turn = (pv.x * b.v.z - pv.z * b.v.x) / Math.max(1e-3, pv.length() * b.v.length() * Math.max(dt, 1e-3)); b.roll += (THREE.MathUtils.clamp(-turn * (b.kite ? 1.6 : 0.5), -0.85, 0.85) - b.roll) * Math.min(1, dt * 3);
    Q.setFromUnitVectors(Z, tmp.copy(b.v).normalize()); Qr.setFromAxisAngle(Z, b.roll); Q.multiply(Qr); const s0 = b.kite ? 4.4 : 2.5; /* skala diorama: ukuran asli cuma 1–2 px */ sc.set(s0, s0, s0); M.compose(b.p, Q, sc); birdMesh.setMatrixAt(i, M); }
  birdMesh.instanceMatrix.needsUpdate = true;
}

  Object.assign(ctx, {
    PEDS, TRAINS, TRAIN_MESHES, _pedY, cfdBikeMesh, ojolQueueMesh, pedMesh, pklGlowMesh, stepBirds, stepLivingCity, stepPeds, stepTrain, trainAt, trainAtInto, umbMesh
  });
}
