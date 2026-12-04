import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

export function initFacadeModules(ctx) {
  const {
    GPU, Qd, REC, T3, areaR, centroid, colorize, inRing, patch, renderer, rep, scene
  } = ctx;
const MODS = [], BEACON = { m: null };
/* Guard tambahan pada sanitizeGeometry agar atribut aInfo & aFloor bebas NaN tanpa mengubah src/core/math.js */
if (typeof ctx.sanitizeGeometry === 'function' && !ctx.sanitizeGeometry._aInfoGuarded) {
  const _origSanitize = ctx.sanitizeGeometry;
  const _wrappedSanitize = g => {
    const out = _origSanitize(g);
    if (g && g.attributes) {
      const aInfo = g.attributes.aInfo;
      if (aInfo && aInfo.array) {
        let fixed = false;
        const arr = aInfo.array;
        for (let i = 0; i < arr.length; i++) { if (!Number.isFinite(arr[i])) { arr[i] = 0; fixed = true; } }
        if (fixed) aInfo.needsUpdate = true;
      }
      const aFloor = g.attributes.aFloor;
      if (aFloor && aFloor.array) {
        let fixed = false;
        const arr = aFloor.array;
        for (let i = 0; i < arr.length; i++) { if (!Number.isFinite(arr[i]) || arr[i] <= 0) { arr[i] = 3.5; fixed = true; } }
        if (fixed) aFloor.needsUpdate = true;
      }
    }
    return out;
  };
  _wrappedSanitize._aInfoGuarded = true;
  ctx.sanitizeGeometry = _wrappedSanitize;
}
let _cachedRG = null;
function buildModules(LIST = ctx.MODB) {
  /* grid jendela SAMA dengan shader fasad (styleOf: lebar sel, lebar & tinggi jendela relatif), keliling mulai (seed·37) mod 11 per ring */
  const WIN = { 0: [3.2, 0.55, 0.5], 1: [3.0, 0.45, 0.55], 2: [1.6, 0.9, 0.78], 3: [4.2, 0.32, 0.62], 4: [1, 0, 0], 5: [5.0, 0.45, 0.7], 6: [3.4, 0.34, 0.42], 7: [3.4, 0.34, 0.42] };
  const h1 = x => { x = Math.sin(x * 127.1) * 43758.5453; return x - Math.floor(x); };
  const I = { box: [], rbox: [], heli: [], frame: [], balc: [], ac: [], awn: [], col: [], tank: [], roll: [], win: [], grille: [], corn: [], blade: [], dish: [], stand: [], pot: [], cloth: [] };
  const cap = { box: T3(180000, 460000, 880000), rbox: T3(36000, 96000, 180000), heli: 320, frame: T3(120000, 320000, 640000), balc: T3(20000, 60000, 112000), ac: T3(18000, 48000, 96000), awn: T3(10000, 26000, 48000), col: T3(12000, 32000, 56000), tank: T3(5000, 14000, 24000),
    roll: T3(7000, 20000, 32000), win: T3(24000, 64000, 124000), grille: T3(16000, 44000, 88000), corn: T3(14000, 38000, 68000), blade: T3(2000, 6000, 10000), dish: T3(2000, 6000, 11000), stand: T3(4000, 11000, 19000), pot: T3(5000, 17000, 30000), cloth: T3(1600, 5000, 9000) };
  const add = (u, x, y, z, ang, sx, sy, sz, col) => { if (I[u].length < cap[u]) I[u].push([x, y, z, ang, sx, sy, sz, col[0], col[1], col[2]]); };
  const CONC = [0.72, 0.69, 0.64], DARK = [0.22, 0.24, 0.27], WOOD = [0.48, 0.34, 0.22], WHITE = [0.78, 0.75, 0.70], ZINC = [0.54, 0.57, 0.60];
  const SIGN = [[0.78, 0.12, 0.1], [0.05, 0.32, 0.68], [0.95, 0.78, 0.1], [0.92, 0.92, 0.9], [0.1, 0.5, 0.25], [0.9, 0.42, 0.08]], TANK = [[0.9, 0.5, 0.14], [0.2, 0.38, 0.66], [0.88, 0.88, 0.85]];
  const MAST = [];
  const BRAND_SIGNS = []; /* [x, y, z, ang, w, h, brandIdx] -> 1 single InstancedMesh 12-brand Jakarta atlas! */
  /* 12 Brand Ruko Ikonik Jakarta 2026: [nama, warnaFasad1, warnaFasad2, warnaFasad3, style('mini'|'cafe'|'red'|'green'|'navy'|'pharm')] */
  const JKT_BRANDS = [
    { id: 0, re: /indomaret/i, c1: [0.06, 0.34, 0.72], c2: [0.95, 0.78, 0.10], c3: [0.82, 0.14, 0.14], kind: 'mini' },  // Indomaret (Biru-Kuning-Merah)
    { id: 1, re: /alfamart/i,  c1: [0.84, 0.12, 0.14], c2: [0.96, 0.80, 0.10], c3: [0.06, 0.32, 0.70], kind: 'mini' },  // Alfamart (Merah-Kuning-Biru)
    { id: 2, re: /alfamidi/i,  c1: [0.80, 0.10, 0.14], c2: [0.95, 0.95, 0.94], c3: [0.95, 0.76, 0.12], kind: 'mini' },  // Alfamidi (Merah-Putih-Kuning)
    { id: 3, re: /kenangan/i,  c1: [0.13, 0.13, 0.15], c2: [0.88, 0.68, 0.22], c3: [0.76, 0.16, 0.18], kind: 'cafe' },  // Kopi Kenangan (Hitam-Emas-Merah)
    { id: 4, re: /janji jiwa|jiwa|kopi/i, c1: [0.15, 0.13, 0.12], c2: [0.86, 0.72, 0.36], c3: [0.46, 0.30, 0.18], kind: 'cafe' }, // Janji Jiwa (Hitam-Krem-Kayu)
    { id: 5, re: /mixue/i,     c1: [0.88, 0.12, 0.14], c2: [0.96, 0.96, 0.96], c3: [0.88, 0.12, 0.14], kind: 'red' },   // Mixue (Merah Menyala-Putih)
    { id: 6, re: /fore/i,      c1: [0.08, 0.36, 0.22], c2: [0.95, 0.95, 0.92], c3: [0.48, 0.33, 0.20], kind: 'cafe' },  // Fore Coffee (Forest Green-Putih-Kayu)
    { id: 7, re: /lawson/i,    c1: [0.07, 0.30, 0.68], c2: [0.95, 0.96, 0.98], c3: [0.84, 0.18, 0.24], kind: 'navy' },  // Lawson (Navy-Putih)
    { id: 8, re: /familymart/i,c1: [0.08, 0.56, 0.30], c2: [0.96, 0.96, 0.96], c3: [0.08, 0.48, 0.80], kind: 'mini' },  // FamilyMart (Hijau-Putih-Biru)
    { id: 9, re: /apotek|kimia farma|guardian|century/i, c1: [0.10, 0.56, 0.26], c2: [0.96, 0.96, 0.94], c3: [0.92, 0.52, 0.10], kind: 'pharm' }, // Apotek K-24 / Kimia Farma
    { id: 10, re: /holland|bakery/i, c1: [0.10, 0.26, 0.58], c2: [0.90, 0.72, 0.22], c3: [0.94, 0.90, 0.82], kind: 'cafe' }, // Holland Bakery (Navy-Emas)
    { id: 11, re: /jne|tiki|j&t|pos/i, c1: [0.08, 0.28, 0.64], c2: [0.84, 0.14, 0.16], c3: [0.95, 0.95, 0.96], kind: 'navy' }, // JNE Express (Biru-Merah)
  ];
  const pickRukoBrand = (rName, hVal) => {
    if (rName) { const hit = JKT_BRANDS.find(b => b.re.test(rName)); if (hit) return hit; }
    if (hVal > 0.34) return null; // ~34% ruko pinggir jalan pakai tenant brand ikonik Jakarta, 66% ruko lokal/kantor/rolling door klasik!
    const w = [0.22, 0.21, 0.06, 0.11, 0.09, 0.07, 0.05, 0.04, 0.04, 0.05, 0.03, 0.03]; // bobot realistis jalanan Jakarta 2026
    let acc = 0, p = hVal / 0.34;
    for (let i = 0; i < w.length; i++) { acc += w[i]; if (p <= acc) return JKT_BRANDS[i]; }
    return JKT_BRANDS[0];
  };
  /* palet grammar ruko/kampung (interpretasi dari foto umum ruko & kampung kota Jakarta) */
  const PAINT = [[0.92, 0.88, 0.78], [0.93, 0.93, 0.91], [0.72, 0.82, 0.88], [0.74, 0.86, 0.78], [0.92, 0.76, 0.68], [0.74, 0.74, 0.73], [0.94, 0.86, 0.58], [0.66, 0.5, 0.4], [0.86, 0.8, 0.9]];
  const ROLLC = [[0.62, 0.64, 0.66], [0.3, 0.45, 0.62], [0.36, 0.55, 0.42], [0.72, 0.7, 0.62], [0.55, 0.3, 0.26]], GOODS = [[0.85, 0.3, 0.2], [0.2, 0.45, 0.75], [0.95, 0.8, 0.2], [0.3, 0.65, 0.35], [0.85, 0.85, 0.8], [0.55, 0.4, 0.28]];
  const AWNC = [[0.2, 0.42, 0.7], [0.62, 0.64, 0.65], [0.3, 0.6, 0.4], [0.8, 0.3, 0.2], [0.85, 0.85, 0.8]], GRC = [[0.2, 0.21, 0.22], [0.9, 0.9, 0.88], [0.25, 0.4, 0.3], [0.45, 0.25, 0.2]], DOORC = [[0.45, 0.3, 0.2], [0.3, 0.42, 0.55], [0.55, 0.52, 0.45], [0.3, 0.5, 0.35]];
  /* muka depan = tepi yang menghadap jalan OSM: titik 6 m di depan tepi diuji ke grid segmen jalan 12 m.
     Kanopi kaki lima, papan nama, fasad semu ruko & teras hanya di muka depan; samping/belakang polos (dulu semua tepi pendek) */
  const RC = 12;
  if (!_cachedRG) {
    _cachedRG = new Map();
    for (const rd of REC.r) { if (!rd.p || rd.p.length < 4) continue; const w = (rd.w || 4) / 2;
      for (let i = 0; i + 3 < rd.p.length; i += 2) { const ax = rd.p[i] * Qd, az = rd.p[i + 1] * Qd, bx2 = rd.p[i + 2] * Qd, bz = rd.p[i + 3] * Qd, sg = [ax, az, bx2, bz, w];
        for (let x = Math.floor((Math.min(ax, bx2) - w) / RC); x <= Math.floor((Math.max(ax, bx2) + w) / RC); x++) for (let z = Math.floor((Math.min(az, bz) - w) / RC); z <= Math.floor((Math.max(az, bz) + w) / RC); z++) { const k = x + ',' + z; if (!_cachedRG.has(k)) _cachedRG.set(k, []); _cachedRG.get(k).push(sg); } } }
  }
  const RG = _cachedRG;
  const roadNear = (x, z, m) => { let best = 1e9; for (let gx = Math.floor((x - m) / RC); gx <= Math.floor((x + m) / RC); gx++) for (let gz = Math.floor((z - m) / RC); gz <= Math.floor((z + m) / RC); gz++) for (const [ax, az, bx2, bz, w] of RG.get(gx + ',' + gz) || []) {
      const dx = bx2 - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1, tt = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)); best = Math.min(best, Math.hypot(x - ax - dx * tt, z - az - dz * tt) - w); } return best; };
  /* prioritas cap: menara & gedung besar dulu, lalu dekat pusat (Monas) → keluar; jadi bila GPU lemah, pinggiran yang kehilangan detail halus */
  const order = LIST.slice().sort((a, b) => (b.major - a.major) || (Math.hypot(a.c[0], a.c[1] + 900) - Math.hypot(b.c[0], b.c[1] + 900)));
  for (const B of order) { const { r, c, seed, mh, fac, top, typ, A, holes = [], machRing = null, machH = 0 } = B, st = r.st, [cw, wy, wz] = WIN[st] ?? WIN[Math.floor(st)] ?? WIN[0], fl = r.fl || 3.5, H = r.h, hs = k => h1(seed * 13.7 + k * 3.3);
    const inSafeRoof = (x, z, pad = 0.8) => {
      if (!top) return false;
      const pts = pad > 0 ? [[x, z], [x + pad, z], [x - pad, z], [x, z + pad], [x, z - pad]] : [[x, z]];
      return pts.every(([qx, qz]) => inRing(qx, qz, top) && !holes.some(hl => inRing(qx, qz, hl)));
    };
    const glass = st === 2, frameC = typ === 'kantor' || typ === 'hotel' || glass ? DARK : hs(1) < 0.55 ? WHITE : WOOD, tint = 0.88 + 0.14 * hs(2);
    /* Sinkronkan warna modul fasad (balkon/bingkai/lis) dengan warna asli gedung r.c -> NOL gedung memutih/kehilangan warna saat zoom-in! */
    let bRgb = CONC;
    if (r.c && /^#?[0-9a-f]{6}$/i.test(r.c)) {
      const hex = parseInt(r.c.replace('#', ''), 16);
      const cr = ((hex >> 16) & 255) / 255, cg = ((hex >> 8) & 255) / 255, cb = (hex & 255) / 255;
      bRgb = [CONC[0] * 0.35 + cr * 0.60, CONC[1] * 0.35 + cg * 0.60, CONC[2] * 0.35 + cb * 0.60];
    } else if (st === 1) { bRgb = [0.64, 0.42, 0.32]; }
    else if (st === 2) { bRgb = [0.36, 0.44, 0.52]; }
    else if (st === 5) { bRgb = [0.58, 0.61, 0.65]; }
    const conc = bRgb.map(v => Math.min(0.76, v * tint));
    const signC = SIGN[Math.floor(hs(3) * SIGN.length)], ww = cw * wy, wh = fl * wz; let longest = null;
    for (const [ring, y0, y1] of fac) { let per = (seed * 37) % 11; const lowB = y1 <= 8; const start = (y1 > 9 ? (y1 > 18 ? 4.6 : 3.0) : (lowB ? 0.65 : 1.0)) + (st === 7 ? 0.4 : 0), ground = Math.abs(y0 - mh) < 0.01;
      /* untuk rumah Indonesia: pilih SATU sisi muka depan kanonik (menghadap jalan terdekat hingga 36 m — jadi rumah Menteng berhalaman luas tetap punya teras depan & carport, dan rumah sudut tidak dobel teras) */
      let rumahFrontK = -1;
      if (typ === 'rumah' && ground) {
        let bestScore = 1e9, bestLongK = -1, bestLongL = 0;
        for (let k0 = 0; k0 < ring.length; k0++) {
          const a0 = ring[k0], b0 = ring[(k0 + 1) % ring.length], dx0 = b0[0] - a0[0], dz0 = b0[1] - a0[1], l0 = Math.hypot(dx0, dz0);
          if (l0 < 4.0) continue;
          if (l0 > bestLongL) { bestLongL = l0; bestLongK = k0; }
          const n0 = [dz0 / l0, -dx0 / l0], mx0 = (a0[0] + b0[0]) * 0.5, mz0 = (a0[1] + b0[1]) * 0.5;
          const dOut = roadNear(mx0 + n0[0] * 4.5, mz0 + n0[1] * 4.5, 36);
          const dIn = roadNear(mx0 - n0[0] * 2.5, mz0 - n0[1] * 2.5, 36);
          if (dOut < 34 && dOut < dIn + 1.2) {
            const sc = dOut - Math.min(8, l0 * 0.25);
            if (sc < bestScore) { bestScore = sc; rumahFrontK = k0; }
          }
        }
        if (rumahFrontK < 0) rumahFrontK = bestLongK;
      }
      for (let k = 0; k < ring.length; k++) { const a = ring[k], b = ring[(k + 1) % ring.length], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); if (l < 0.05) continue;
        if (l < 1.6) { per += l; continue; }
        const t = [dx / l, dz / l], n = [t[1], -t[0]], ang = Math.atan2(n[0], n[1]), P = (u, o) => [a[0] + t[0] * u + n[0] * o, a[1] + t[1] * u + n[1] * o];
        const at = (unit, u, o, y, sx, sy, sz, col) => { const [x, z] = P(u, o); add(unit, x, y, z, ang, sx, sy, sz, col); };
        const mid = P(l / 2, 0), front = typ === 'rumah' ? (ground && k === rumahFrontK)
          : typ === 'kampung' ? (l > 2 && Math.min(roadNear(mid[0] + n[0] * 2.2, mid[1] + n[1] * 2.2, 10), roadNear(mid[0] + n[0] * 5, mid[1] + n[1] * 5, 14)) < 10.5)
          : (l > 2 && roadNear(mid[0] + n[0] * 5, mid[1] + n[1] * 5, 14) < 12.2);
        if (ground && (!longest || (front && !longest.front) || (front === longest.front && l > longest.l))) longest = { a, t, n, l, ang, P, at, front };
        const cells = []; if (wy > 0) for (let col = Math.ceil(per / cw - 0.5); (col + 0.5) * cw < per + l; col++) { const u = (col + 0.5) * cw - per; if (u > 0.75 && u < l - 0.75) cells.push([u, col]); }
        const rows = []; if (wy > 0) for (let j = Math.max(0, Math.floor(y0 / fl)); (j + 0.5) * fl < y1; j++) { const yc = (j + 0.5) * fl; if (yc - wh / 2 >= Math.max(y0, mh + start) && yc + wh / 2 <= y1 - (lowB ? 0.35 : 0.9)) rows.push([yc, j]); }
        const frames = (skip) => { for (const [u, ci] of cells) for (const [yc, j] of rows) if (!skip || !skip(ci, j)) at('frame', u, 0, yc - wh / 2 - 0.12, ww + 0.24, wh + 0.24, 0.16, frameC); };
        const bounds = step => { const o = []; for (let i = 0; i < cells.length; i += step) o.push(cells[i][0] - cw / 2); if (cells.length) o.push(cells[cells.length - 1][0] + cw / 2); return o.filter(u => u > 0.3 && u < l - 0.3); };
        const floorsY = () => { const o = []; for (let j = Math.ceil((y0 + 0.1) / fl); j * fl < y1 - 0.6; j++) if (j * fl > mh + 3) o.push(j * fl); return o; };
        switch (typ) {
          case 'ruko': {
            if (ground && front && l > 3.2 && y1 - y0 > 4.2) {
              /* GRAMMAR RUKO JAKARTA 2026 — 5 ARSITEKTUR & 5 POSISI LOGO BERBEDA + COMPLIMENTARY STREETSCAPE!
                 0 = Minimarket Modern (Indomaret/Alfamart/Lawson/FamilyMart: kanopi fascia terpadu + kolom + bangku/bollard/totem)
                 1 = Kafe & Boutique Modern 2026 (Kopi Kenangan/Janji Jiwa/Fore: kaca penuh + kisi kayu WPC + box cantilever + dek kafe + logo flush dinding/atas!)
                 2 = Kontemporer Industrial 2026 (Mixue/Apotek/Bakery/JNE: sirip menara asimetris + panel roster lantai 2 + logo di mahkota/fin atas!)
                 3 = Heritage Kaki-Lima Art-Deco (arkade kolom klasik berumpak batu + kanopi lipat + parapet bertingkat Art-Deco + logo di pediment atap!)
                 4 = Ruko Klasik 90an (rolling door + kerangkeng besi balkon + seng miring + tandon atap + logo di dinding antar-lantai!) */
              const nU = Math.max(1, Math.round(l / (4.3 + hs(90) * 1.2))), uw = l / nU, GF = r.grp ? r.grp.gf : Math.min(4.2, Math.max(3.4, fl + 0.4)), roof = Math.abs(y1 - H) < 0.01;
              const nF = Math.max(0, Math.floor((y1 - (mh + GF) - 0.3) / fl)), deep = A / l;
              const R_TEAK = [0.44, 0.28, 0.16], R_SLATE = [0.28, 0.30, 0.34], R_TRAV = [0.85, 0.80, 0.72], R_ROST = [0.68, 0.36, 0.24];
              for (let i = 0; i <= nU; i++) at('box', i * uw, 0, mh, 0.36, y1 - mh + (roof ? 0.5 : 0), 0.30, conc);
              for (let i = 0; i < nU; i++) {
                const um = (i + 0.5) * uw, q = k => hs(100 + i * 17 + k), w = uw - 0.38;
                const paint = PAINT[r.grp ? r.grp.pal[Math.floor(q(0) * 3)] : Math.floor(q(0) * PAINT.length)].map(v => v * (0.94 + 0.08 * q(60)));
                const brand = pickRukoBrand(i === 0 ? r.n : '', q(88));
                const [uX, uZ] = P(um, 0.4);
                const rClrR = roadNear(uX, uZ, 12);
                const maxCan = Math.max(0.85, Math.min(1.85, rClrR - 0.55));
                /* Tentukan gaya arsitektur unit (selaras dengan tipe brand bila ber-brand, atau acak terstruktur 5 gaya!) */
                const rStyle = brand
                  ? (brand.kind === 'mini' || brand.kind === 'navy' ? 0 : brand.kind === 'cafe' ? 1 : 2)
                  : (q(77) < 0.22 ? 1 : q(77) < 0.44 ? 2 : q(77) < 0.68 ? 3 : 4);
                const signW = Math.max(1.75, Math.min(w - 0.34, 3.8));
                const signH = Math.min(0.96, Math.max(0.68, signW * 0.29));
                const putBrandAt = (uPos, zOut, yBot, sw, sh2, cabCol) => {
                  at('box', uPos, zOut - 0.16, yBot, sw + 0.14, sh2 + 0.08, 0.20, cabCol);
                  if (BRAND_SIGNS.length < 7000) {
                    const [bx, bz] = P(uPos, zOut + 0.09);
                    BRAND_SIGNS.push([bx, yBot + (sh2 + 0.08) * 0.5, bz, ang, sw, sh2, brand.id]);
                  }
                };
                if (rStyle === 0) {
                  /* GAYA 0: RUKO MINIMARKET MODERN (fascia overhang terpadu + kolom sudut + etalase kaca terang + ATM + bangku + bollard!) */
                  const cd = maxCan, cy = mh + GF - 0.18;
                  at('box', um, 0.02, mh, w - 0.02, 0.22, 0.48, R_TRAV); // undakan masuk keramik
                  at('win', um, 0.04, mh + 0.22, w * 0.94, GF - 0.52, 1, WHITE);
                  if (w > 3.4) at('box', um + w * 0.36, 0.06, mh + 0.22, 0.78, 1.95, 0.18, brand ? brand.c2 : DARK); // sudut ATM / poster promo
                  /* Overhang fascia tebal — papan logo terintegrasi menyatu di muka fascia, BUKAN kotak terpisah nempel di atas! */
                  at('box', um, 0.02, cy, w - 0.02, 0.20, cd, WHITE);
                  for (const sd of [-1, 1]) at('col', um + sd * (w * 0.44), cd - 0.16, mh, 0.18, cy - mh, 0.18, brand ? brand.c1 : DARK);
                  if (brand) putBrandAt(um, cd + 0.02, cy + 0.14, signW, signH, brand.c1);
                  else at('box', um, cd - 0.04, cy + 0.16, w * 0.88, 0.82, 0.14, SIGN[Math.floor(q(6) * SIGN.length)]);
                  /* Complimentary trotoar: bangku duduk + bollard pengaman + pot tanaman (hanya bila trotoar lapang!) */
                  if (rClrR > 1.75) {
                    at('box', um - w * 0.24, Math.min(1.05, rClrR - 0.7), mh, Math.min(1.45, w * 0.40), 0.46, 0.40, brand ? brand.c1 : WOOD);
                    for (const sd of [-1, 1]) at('col', um + sd * (w * 0.38), Math.min(cd + 0.15, rClrR - 0.5), mh, 0.12, 0.75, 0.12, brand ? brand.c2 : DARK);
                    if (rClrR > 2.2) at('pot', um + w * 0.40, 0.65, mh, 1.0, 1.15, 1.0, [1, 1, 1]);
                  }
                  if (nF) {
                    at('box', um, 0.03, mh + GF, w - 0.02, y1 - mh - GF, 0.16, WHITE);
                    for (let f = 0; f < nF; f++) {
                      const yb = mh + GF + f * fl;
                      at('win', um, 0.23, yb + 0.65, w * 0.82, fl * 0.54, 1, DARK);
                      if (q(34 + f) < 0.6) at('ac', um + w * 0.34, 0.22, yb + 0.45, 1, 1, 1, WHITE);
                    }
                  }
                } else if (rStyle === 1) {
                  /* GAYA 1: RUKO KAFE & BOUTIQUE MODERN 2026 (kaca hitam penuh + kisi kayu WPC + box cantilever + dek kafe + logo flush dinding/kotak atas!) */
                  at('box', um, 0.03, mh, w - 0.02, GF, 0.16, R_SLATE);
                  at('win', um, 0.23, mh + 0.12, w * 0.82, GF - 0.42, 1, DARK);
                  for (const sd of [-1, 1]) for (let ks = 0; ks < 3; ks++) at('box', um + sd * (w * 0.42 - ks * 0.14), 0.20, mh + 0.1, 0.07, GF - 0.2, 0.14, R_TEAK);
                  /* TIDAK pakai kanopi beton generik -> pakai portal lis tipis gelap + dek kayu kafe & meja kursi! */
                  at('box', um, 0.04, mh + GF - 0.22, w - 0.02, 0.22, 0.55, R_SLATE);
                  if (rClrR > 1.7) {
                    const dkD = Math.min(1.35, rClrR - 0.55);
                    at('box', um, 0.04, mh, w * 0.92, 0.14, dkD, R_TEAK);
                    for (const sd of [-1, 1]) {
                      at('box', um + sd * (w * 0.24), dkD * 0.62, mh + 0.14, 0.62, 0.72, 0.62, WOOD); // meja kafe bistro
                      at('col', um + sd * (w * 0.24), dkD * 0.62, mh + 0.14, 0.10, 0.70, 0.10, DARK);
                    }
                    at('pot', um - w * 0.42, dkD * 0.75, mh + 0.14, 0.95, 1.05, 0.95, [1, 1, 1]);
                    at('box', um + w * 0.40, dkD * 0.82, mh + 0.14, 0.42, 0.95, 0.24, DARK); // papan menu A-frame!
                  }
                  if (nF) {
                    /* Kotak cantilever gelap modern lantai 2 dengan plafon kayu hangat + kisi vertikal WPC (layer depth terpisah -> nol coplanar!) */
                    const bw2 = w * 0.94, h2 = y1 - mh - GF;
                    at('box', um, 0.03, mh + GF, bw2, h2, 0.16, R_SLATE);
                    at('box', um, 0.05, mh + GF + 0.01, bw2, 0.22, 0.70, R_SLATE);
                    at('box', um, 0.05, mh + GF + fl - 0.24, bw2, 0.24, 0.74, R_SLATE);
                    at('box', um, 0.07, mh + GF + fl - 0.31, bw2 - 0.2, 0.06, 0.62, R_TEAK);
                    for (let f = 0; f < nF; f++) {
                      const yb = mh + GF + f * fl;
                      at('win', um - w * 0.08, 0.23, yb + 0.30, w * 0.62, fl - 0.62, 1, DARK);
                      for (let ks = 0; ks < 4; ks++) at('box', um + w * 0.26 + ks * 0.16, 0.22, yb + 0.24, 0.08, fl - 0.48, 0.22, R_TEAK);
                    }
                    /* POSISI LOGO #2: Nempel flush di frieze atas dinding atau tinggi di bibir kotak cantilever lantai 2 (BERBEDA dari minimarket!) */
                    if (brand) {
                      if (q(62) < 0.5) putBrandAt(um, 0.36, mh + GF + 0.12, signW * 0.92, signH * 0.92, DARK);
                      else putBrandAt(um, 0.82, mh + GF + fl - 0.20, signW * 0.92, signH * 0.90, DARK);
                    } else if (q(8) < 0.8) at('box', um, 0.24, mh + GF + 0.18, w * 0.72, 0.72, 0.14, DARK);
                  } else if (brand) {
                    putBrandAt(um, 0.62, mh + GF - 0.18, signW * 0.92, signH * 0.90, DARK);
                  }
                  if (q(10) < 0.55 && nF) at('blade', i * uw + 0.42, 0.38, mh + GF + 0.9, 1, 1.15, 1, brand ? brand.c1 : R_TEAK);
                } else if (rStyle === 2) {
                  /* GAYA 2: RUKO KONTEMPORER 2026 (sirip menara vertikal asimetris + panel ROSTER secondary-skin + visor kaca + logo di MAHKOTA/FIN ATAS!) */
                  const finSide = q(65) < 0.5 ? -1 : 1;
                  at('box', um + finSide * (w * 0.39), 0.04, mh, w * 0.21, (y1 - mh) + (roof ? 1.85 : 0.4), 0.58, brand ? brand.c1 : R_SLATE); // sirip menara vertikal!
                  at('win', um - finSide * (w * 0.11), 0.05, mh + 0.12, w * 0.74, GF - 0.45, 1, DARK);
                  at('awn', um - finSide * (w * 0.11), 0.05, mh + GF - 0.08, w * 0.74, 1, Math.min(1.1, maxCan), brand ? brand.c2 : R_SLATE);
                  if (rClrR > 1.55) {
                    at('pot', um + finSide * (w * 0.38), 0.72, mh, 1.05, 1.2, 1.05, [1, 1, 1]);
                    at('box', um - finSide * (w * 0.25), 0.75, mh, 0.85, 0.48, 0.45, brand ? brand.c1 : R_TRAV);
                  }
                  if (nF) {
                    /* pelat dinding lantai atas berhenti persis sebelum sirip menara -> NOL tumpang tindih coplanar! */
                    at('box', um - finSide * (w * 0.11), 0.03, mh + GF, w * 0.75, y1 - mh - GF, 0.16, R_TRAV);
                    for (let f = 0; f < nF; f++) {
                      const yb = mh + GF + f * fl;
                      at('win', um - finSide * (w * 0.16), 0.23, yb + 0.45, w * 0.48, fl * 0.62, 1, DARK);
                      /* Panel ROSTER breeze-block terakota/batu di samping jendela lantai atas! */
                      at('box', um + finSide * (w * 0.14), 0.21, yb + 0.35, w * 0.24, fl * 0.70, 0.18, R_ROST);
                      at('grille', um + finSide * (w * 0.14), 0.40, yb + 0.35, w * 0.22, fl * 0.68, 1, R_SLATE);
                    }
                  }
                  /* POSISI LOGO #3: Tinggi di mahkota parapet atap tepat di samping sirip menara (NOL tabrakan sirip!) */
                  if (brand) {
                    const yBr = roof ? y1 + 0.18 : mh + GF + 0.25;
                    putBrandAt(um - finSide * (w * 0.11), 0.38, yBr, signW * 0.76, signH * 0.90, brand.c1);
                  } else if (q(8) < 0.85) at('box', um - finSide * (w * 0.11), 0.26, y1 + 0.25, w * 0.64, 0.78, 0.16, SIGN[Math.floor(q(6) * SIGN.length)]);
                } else if (rStyle === 3) {
                  /* GAYA 3: RUKO HERITAGE KAKI-LIMA ART-DECO (arkade berkolom umpak batu + kanopi lipat garis + balkon Juliet + pediment atap bertingkat!) */
                  const cd = Math.min(1.55, maxCan), cy = mh + GF - 0.12;
                  at('box', um, 0.02, cy, w - 0.02, 0.20, cd, WHITE);
                  for (const sd of [-1, 1]) {
                    at('box', um + sd * (w * 0.44), cd - 0.28, mh, 0.34, 0.85, 0.34, R_SLATE); // umpak batu klasik
                    at('col', um + sd * (w * 0.44), cd - 0.14, mh + 0.85, 0.24, cy - mh - 0.85, 0.24, WHITE);
                  }
                  at('awn', um, cd - 0.08, cy + 0.02, w * 0.96, 1, Math.min(0.85, Math.max(0.45, rClrR - cd - 0.3)), AWNC[Math.floor(q(13) * AWNC.length)]);
                  at('box', um, 0.03, mh, w - 0.04, GF - 0.35, 0.08, [0.07, 0.07, 0.08]);
                  for (let k = 0; k < 3; k++) at('box', um + (k - 1) * w * 0.30, 0.22 + q(12 + k) * 0.35, mh, w * 0.25, 0.55 + q(k + 5) * 0.65, 0.52, GOODS[Math.floor(q(18 + k) * GOODS.length)]);
                  if (rClrR > cd + 0.7) at('pot', um + w * 0.36, cd + 0.15, mh, 0.95, 1.05, 0.95, [1, 1, 1]);
                  if (nF) {
                    at('box', um, 0.03, mh + GF, w - 0.02, y1 - mh - GF, 0.16, paint);
                    for (let f = 0; f < nF; f++) {
                      const yb = mh + GF + f * fl;
                      for (const sd of [-1, 1]) {
                        at('win', um + sd * w * 0.24, 0.23, yb + 0.55, w * 0.32, fl * 0.56, 1, WOOD);
                        at('box', um + sd * w * 0.24, 0.21, yb + 0.55 + fl * 0.56, w * 0.38, 0.14, 0.42, WHITE); // luifel jendela heritage
                      }
                      at('balc', um, 0.20, yb, w * 0.86, 0.85, 0.62, WHITE);
                    }
                  }
                  /* POSISI LOGO #4: Pediment Art-Deco bertingkat di puncak atap! */
                  if (roof) {
                    at('box', um, 0.03, y1, uw - 0.04, 0.94, 0.26, paint);
                    at('box', um, 0.03, y1 + 0.96, uw * 0.68, 0.70, 0.28, paint);
                    at('box', um, 0.03, y1 + 1.68, uw * 0.36, 0.48, 0.30, WHITE);
                    at('corn', um, 0.03, y1 + 0.94, uw + 0.04, 0.9, 0.9, WHITE);
                    if (brand) putBrandAt(um, 0.34, y1 + 0.18, signW * 0.90, signH * 0.88, WHITE);
                    else if (q(8) < 0.85) at('box', um, 0.31, y1 + 0.22, w * 0.75, 0.65, 0.12, SIGN[Math.floor(q(6) * SIGN.length)]);
                  }
                } else {
                  /* GAYA 4: RUKO KLASIK JAKARTA 90AN (rolling door seng + kerangkeng besi balkon lantai 2 + seng miring + tandon atap + logo di dinding tengah!) */
                  const cd = Math.min(1.35, maxCan), cy = mh + GF - 0.08 + (q(3) - 0.5) * 0.35;
                  if (q(1) < 0.52) at('roll', um, 0.03, mh, w - 0.02, GF - 0.35, 1, ROLLC[Math.floor(q(11) * ROLLC.length)]);
                  else {
                    at('box', um, 0.03, mh, w - 0.04, GF - 0.35, 0.08, [0.07, 0.07, 0.08]);
                    for (let k = 0; k < 3; k++) at('box', um + (k - 1) * w * 0.31, 0.18 + q(12 + k) * 0.42, mh, w * 0.26, 0.48 + q(k + 5) * 0.72, 0.58, GOODS[Math.floor(q(18 + k) * GOODS.length)]);
                  }
                  at('awn', um, 0.02, cy + 0.22, w - 0.02, 1, cd, AWNC[Math.floor(q(13) * AWNC.length)]);
                  if (rClrR > 1.5) at('box', um - w * 0.25, 0.82, mh, 1.35, 0.42, 0.36, WOOD); // bangku kayu warteg/toko
                  if (nF) {
                    at('box', um, 0.03, mh + GF, w - 0.02, y1 - mh - GF, 0.16, paint);
                    /* POSISI LOGO #5: Menempel langsung di dinding antara lantai 1 & lantai 2 di atas seng miring! */
                    if (brand) putBrandAt(um, 0.26, mh + GF + 0.28, signW * 0.88, signH * 0.86, brand.c1);
                    else if (q(8) < 0.82) at('box', um, 0.21, mh + GF + 0.32, w * 0.78, 0.68, 0.12, SIGN[Math.floor(q(6) * SIGN.length)]);
                    for (let f = 0; f < nF; f++) {
                      const yb = mh + GF + f * fl, gc = GRC[Math.floor(q(30) * GRC.length)];
                      if (f === 0 && brand) { at('win', um, 0.23, yb + 1.35, w * 0.72, Math.max(0.8, fl - 1.65), 1, frameC); continue; }
                      at('balc', um, 0.20, yb, w * 0.90, 1, 0.82, conc);
                      at('win', um, 0.23, yb + 0.25, w * 0.64, fl - 0.75, 1, frameC);
                      at('grille', um, 1.10, yb + 0.12, w * 0.90, fl - 0.45, 1, gc); // kerangkeng besi balkon khas Jakarta!
                      if (q(34 + f) < 0.6) at('ac', um + w * 0.35, 0.21, yb + 0.45, 1, 1, 1, WHITE);
                    }
                  }
                  if (q(10) < 0.35 && nF) at('blade', i * uw + 0.55, 0.34, mh + GF + 0.8, 1, 0.95, 1, SIGN[Math.floor(q(16) * SIGN.length)]);
                }
                if (roof && rStyle !== 3) {
                  const ph = 0.55 + q(40) * 1.15;
                  at('box', um, 0.02, y1, w - 0.02, ph, 0.24, rStyle === 1 ? R_SLATE : rStyle === 0 ? WHITE : paint);
                  at('corn', um, 0.02, y1 + ph, uw + 0.06, 1, 1, rStyle === 1 ? R_TEAK : WHITE);
                  /* cek batas atap poligon dulu sebelum taruh tandon/parabola ruko agar 0% melayang di sudut miring/L-shape! */
                  if (q(50) < 0.42 && deep > 6) { const [tx, tz] = P(um + (q(52) - 0.5) * w * 0.4, -2.5); if (inSafeRoof(tx, tz, 1.0)) { add('stand', tx, y1, tz, ang, 1.25, 1.4, 1.25, [0.4, 0.42, 0.44]); add('tank', tx, y1 + 1.4, tz, ang, 1.05, 1.25 + q(53) * 0.35, 1.05, TANK[Math.floor(q(54) * 3)]); } }
                  if (q(51) < 0.18) { const [dx0, dz0] = P(um - w * 0.28, -1.4); if (inSafeRoof(dx0, dz0, 0.7)) add('dish', dx0, y1, dz0, ang, 1, 1, 1, WHITE); }
                } else if (!roof) at('corn', um, 0, y1 - 0.4, uw, 0.8, 0.8, WHITE);
              }
              break; }
            if (ground && front && l > 2.5) { at('box', l / 2, 0, mh + 3.25, l, 0.18, 1.7, conc); at('box', l / 2, 1.58, mh + 3.43, l - 0.1, 0.75, 0.14, signC);
              for (let u = 0.25; u < l; u += Math.max(2.8, l / Math.max(1, Math.round(l / 4.2)))) at('col', u, 1.45, mh, 0.28, 3.25, 0.28, conc); }
            frames(); for (const [u, ci] of cells) for (const [yc, j] of rows) { const q = hs(ci * 7 + j); if (q < 0.3) at('awn', u, 0, yc + wh / 2 + 0.2, cw * 0.9, 1, 0.8, signC); else if (q > 0.82) at('ac', u + cw * 0.3, 0, yc - wh / 2 - 0.1, 1, 1, 1, WHITE); }
            for (const y of floorsY()) at('corn', l / 2, 0, y - 0.15, l + 0.12, 0.7, 0.7, WHITE);
            if (Math.abs(y1 - H) < 0.01 && front && l < 14) { at('box', l / 2, 0, H, l, 1.5 + hs(4) * 0.8, 0.28, conc); at('box', l / 2, 0, H + 1.5 + hs(4) * 0.8, l + 0.2, 0.2, 0.4, WHITE); }
            at('box', l / 2, 0, y1 - 0.45, l + 0.2, 0.25, 0.32, WHITE); break; }
          case 'rumah': {
            /* 11 ARKETIPE RUMAH INDONESIA 2025-2026 (sinkron penuh dengan warna dinding, tekstur shader, bentuk & warna atap r.indoArch!):
               1) tropis_mod : Modern Tropis Indonesia (andesit gelap, kanopi melayang plafon jati, kisi WPC vertikal, atap beton flat charcoal)
               2) japandi    : Japandi Kontemporer (oatmeal/greige hangat, layar kisi kayu oak vertikal, teras zen rendah, atap abu slate)
               3) warm_min   : Warm Minimalism (travertine sand-beige, kanopi asimetris melayang, loggia lantai 2, kusen bronze)
               4) industrial : Industrial Urban (bata/beton ekspos, rangka kolom & balok baja I-beam hitam, jendela grid pabrik, balkon besi)
               5) american   : American Classic Modern (papan siding horizontal, beranda kolom putih simetris, kornis pediment, jendela berdaun shutter)
               6) scandi     : Skandinavia Open-Plan (plester putih terang, kaca open-plan tinggi, pintu pinus alami, atap pelana curam abu/charcoal)
               7) kontemp    : Modern Kontemporer / Villa Mewah (pilar travertine tinggi, foyer kaca double-height, plafon kayu melayang, atap datar)
               8) biofilik   : Biofilik Kontemporer (bak tanaman beton + jalur dedaunan hijau menyatu lantai 1 & 2, sirip cedar, batu kali)
               9) neoklasik  : Neo-Klasik Tropis / Kolonial Menteng (kolonade putih formal, balustrade rendah, pintu ganda + luifel, atap limasan tinggi)
              10) trop_ind   : Tropis Industrial (secondary skin ROSTER terakota/beton lantai 2, batu andesit, baja hollow hitam, atap spandek)
              11) tropis     : Tropis Indonesia Klasik (teras 2 tiang ber-umpak batu alam, jendela berteralis + luifel putih, genteng tanah liat) */
            const isVilla = r.zone === 'villa' || A >= 170;
            const arch = r.indoArch || (isVilla ? (hs(14) < 0.5 ? 'kontemp' : 'neoklasik') : (H >= 5.2 ? 'tropis_mod' : 'tropis'));
            const STONE_D = [0.32, 0.33, 0.35], CONC_D = [0.42, 0.43, 0.44], TEAK = [0.44, 0.28, 0.16], CEDAR = [0.64, 0.46, 0.28], PINE = [0.72, 0.57, 0.38];
            const COL_GRN = [0.20, 0.35, 0.25], MIN_GRY = [0.29, 0.31, 0.35], SLATE_L = [0.68, 0.70, 0.72], TRAV = [0.85, 0.80, 0.71], SAND = [0.78, 0.71, 0.60];
            const ROST_T = [0.68, 0.36, 0.24], BRONZE = [0.30, 0.24, 0.19], NAVY_D = [0.16, 0.24, 0.36], LEAF = [0.22, 0.44, 0.21], OAT = [0.82, 0.78, 0.70];
            const isDarkFrame = /tropis_mod|japandi|warm_min|industrial|scandi|kontemp|biofilik|trop_ind/.test(arch);
            const fCol = isDarkFrame ? (arch === 'warm_min' ? BRONZE : DARK) : arch === 'american' ? DARK : arch === 'neoklasik' ? (hs(15) < 0.55 ? WHITE : COL_GRN) : TEAK;
            const dCol = arch === 'japandi' || arch === 'biofilik' ? CEDAR : arch === 'scandi' ? PINE : arch === 'american' ? NAVY_D : arch === 'industrial' ? DARK : arch === 'neoklasik' ? (hs(16) < 0.5 ? TEAK : COL_GRN) : TEAK;
            /* 1) kaki dinding (plint) & lisplang atap per arketipe */
            const plintCol = (arch === 'kontemp' || arch === 'warm_min') ? TRAV : (arch === 'industrial' || arch === 'trop_ind') ? CONC_D : arch === 'japandi' ? OAT : arch === 'scandi' ? SLATE_L : STONE_D;
            const plintH = (arch === 'kontemp' || arch === 'neoklasik' || arch === 'american') ? 0.66 : 0.48;
            at('box', l / 2, 0, mh, l + 0.14, plintH, 0.14, plintCol);
            if (Math.abs(y1 - H) < 0.01) {
              const cornCol = (arch === 'industrial' || arch === 'trop_ind' || arch === 'scandi') ? DARK
                : (arch === 'tropis_mod' || arch === 'japandi') ? MIN_GRY
                : (arch === 'kontemp' || arch === 'biofilik') ? TEAK
                : arch === 'warm_min' ? SAND : WHITE;
              at('corn', l / 2, 0, y1 - 0.16, l + 0.2, 0.78, 0.78, cornCol);
            }
            if (ground && front && l >= 4.0) {
              /* cek jarak bersih ke jalan di 3 titik tepi depan -> 0% teras/carport/pagar menabrak aspal! */
              const qL = P(l * 0.22, 0), qR = P(l * 0.78, 0);
              const rClr = Math.min(roadNear(mid[0], mid[1], 16), roadNear(qL[0], qL[1], 16), roadNear(qR[0], qR[1], 16));
              const maxD = Math.max(0.95, Math.min(3.4, rClr - 0.75));
              /* 2) KOMPOSISI MUKA DEPAN PER ARKETIPE */
              const hasCar = l >= 7.6 && maxD >= 1.75;
              const houseW = hasCar ? l * 0.62 : l, carW = hasCar ? l * 0.38 : 0;
              const hm = houseW * 0.5;
              let pdUsed = 1.6;
              if (arch === 'kontemp') {
                /* 7) MODERN KONTEMPORER / VILLA MEWAH: 2 pilar travertine tinggi, foyer kaca double-height, plafon kayu melayang */
                const pw = Math.min(houseW * 0.88, 10.5), pd = Math.min(maxD, 2.75), py = mh + Math.min(3.8, H - 0.5);
                pdUsed = pd;
                at('box', hm, 0, mh, pw + 0.5, 0.42, pd + 0.35, TRAV);
                at('box', hm, 0, py, pw + 0.8, 0.34, pd + 0.65, MIN_GRY);
                at('box', hm, 0.04, py - 0.11, pw + 0.4, 0.09, pd + 0.35, TEAK);
                for (const sd of [-1, 1]) at('box', hm + sd * (pw * 0.46), 0.04, mh, 1.12, Math.min(H - 0.4, py - mh + 3.2), 0.66, TRAV);
                at('box', hm, 0.12, mh + 0.42, 1.75, 2.65, 0.12, TEAK);
                at('win', hm, 0.04, mh + 0.42, Math.min(pw * 0.66, 5.4), Math.min(H - 1.2, 5.2), 1, DARK);
                if (rClr > pd + 1.2) for (const sd of [-1, 1]) at('pot', hm + sd * (pw * 0.48), pd + 0.35, mh, 1.35, 1.45, 1.35, [1, 1, 1]);
              } else if (arch === 'neoklasik') {
                /* 9) NEO-KLASIK TROPIS / KOLONIAL MENTENG: teras simetris kolonade putih + balustrade + pintu ganda + jendela ber-luifel */
                const pw = Math.min(houseW * 0.82, 9.4), pd = Math.min(maxD, Math.min(2.8, Math.max(1.85, l * 0.2)));
                pdUsed = pd;
                const py = mh + Math.min(3.45, H - 0.5);
                at('box', hm, 0, mh, pw + 0.4, 0.38, pd + 0.3, [0.84, 0.82, 0.78]);
                at('box', hm, 0, py, pw + 0.65, 0.28, pd + 0.45, WHITE);
                at('corn', hm, pd + 0.35, py + 0.20, pw + 0.7, 0.72, 0.72, WHITE);
                const nCol = pw > 6 ? 4 : 2;
                for (let ci = 0; ci < nCol; ci++) {
                  const cx0 = hm - pw / 2 + 0.35 + (pw - 0.7) * (ci / (nCol - 1));
                  at('col', cx0, pd - 0.15, mh + 0.36, 0.34, py - mh - 0.36, 0.34, WHITE);
                }
                for (const sd of [-1, 1]) at('box', hm + sd * (pw * 0.33), pd - 0.18, mh + 0.36, pw * 0.28, 0.74, 0.16, WHITE);
                at('box', hm, 0.02, mh + 0.38, 1.55, 2.30, 0.09, dCol);
                at('box', hm, 0.04, mh + 2.70, 1.75, 0.26, 0.15, WHITE);
                if (houseW >= 5.2) for (const sd of [-1, 1]) {
                  const wx = hm + sd * Math.min(2.4, houseW * 0.29);
                  at('win', wx, 0.02, mh + 0.95, 1.18, 1.65, 1, fCol);
                  at('box', wx, 0.02, mh + 2.66, 1.44, 0.12, 0.48, WHITE);
                }
                if (rClr > pd + 1.1) for (const sd of [-1, 1]) at('pot', hm + sd * (pw * 0.48), pd + 0.3, mh, 1.15, 1.25, 1.15, [1, 1, 1]);
              } else if (arch === 'american') {
                /* 5) AMERICAN CLASSIC MODERN: beranda dek putih, kolom klasik, kornis pediment, pintu navy + jendela bershutter gelap simetris */
                const pw = Math.min(houseW * 0.86, 8.6), pd = Math.min(maxD, 2.35), py = mh + Math.min(3.25, H - 0.5);
                pdUsed = pd;
                at('box', hm, 0, mh, pw + 0.3, 0.36, pd + 0.2, WHITE);
                at('box', hm, 0, py, pw + 0.5, 0.24, pd + 0.38, WHITE);
                at('box', hm, pd + 0.18, py + 0.24, pw * 0.44, 0.42, 0.20, WHITE); // mahkota pediment teras
                at('corn', hm, pd + 0.28, py + 0.16, pw + 0.55, 0.65, 0.65, WHITE);
                const nCol = pw > 5.8 ? 4 : 2;
                for (let ci = 0; ci < nCol; ci++) {
                  const cx0 = hm - pw / 2 + 0.32 + (pw - 0.64) * (ci / (nCol - 1));
                  at('box', cx0, pd - 0.22, mh + 0.36, 0.26, py - mh - 0.36, 0.26, WHITE);
                }
                for (const sd of [-1, 1]) {
                  at('box', hm + sd * (pw * 0.34), pd - 0.16, mh + 0.36, pw * 0.28, 0.10, 0.12, WHITE);
                  at('box', hm + sd * (pw * 0.34), pd - 0.16, mh + 1.02, pw * 0.28, 0.08, 0.12, WHITE);
                  at('grille', hm + sd * (pw * 0.34), pd - 0.12, mh + 0.44, pw * 0.26, 0.58, 1, WHITE);
                }
                at('box', hm, 0.02, mh + 0.36, 1.32, 2.28, 0.09, NAVY_D);
                at('box', hm, 0.04, mh + 2.66, 1.56, 0.18, 0.14, WHITE);
                if (houseW >= 5.0) for (const sd of [-1, 1]) {
                  const wx = hm + sd * Math.min(2.2, houseW * 0.29);
                  at('win', wx, 0.02, mh + 0.92, 1.08, 1.55, 1, DARK);
                  for (const sh of [-1, 1]) at('box', wx + sh * 0.68, 0.03, mh + 0.92, 0.26, 1.55, 0.07, MIN_GRY); // daun shutter Amerika!
                }
                if (rClr > pd + 1.0) at('pot', hm + pw * 0.44, pd + 0.22, mh, 1.05, 1.15, 1.05, [1, 1, 1]);
              } else if (arch === 'japandi') {
                /* 2) JAPANDI KONTEMPORER: dek kayu oak rendah, layar kisi vertikal kayu cedar, pintu kaca geser minimalis, bak tanaman zen */
                const py = mh + Math.min(3.15, H - 0.5), pd = Math.min(maxD, 1.95);
                pdUsed = pd;
                at('box', hm, 0, mh, houseW * 0.88, 0.24, pd * 0.85, OAT);
                at('box', hm, 0, py, houseW * 0.94, 0.20, pd, MIN_GRY);
                at('box', hm, 0.04, py - 0.08, houseW * 0.88, 0.07, pd * 0.88, CEDAR); // plafon kayu oak terang (bebas tumpang tindih slab py!)
                at('box', hm - houseW * 0.16, 0.02, mh + 0.24, 1.24, 2.26, 0.08, CEDAR);
                at('win', hm + houseW * 0.16, 0.03, mh + 0.36, Math.min(2.15, houseW * 0.36), 2.22, 1, DARK);
                /* layar kisi kayu vertikal khas Japandi di sisi kiri beranda */
                const nSl = Math.min(6, Math.max(3, Math.floor(houseW * 0.55)));
                for (let ks = 0; ks < nSl; ks++) at('box', hm - houseW * 0.42 + ks * 0.20, pd * 0.72, mh + 0.24, 0.08, py - mh - 0.28, 0.16, CEDAR);
                if (rClr > 1.6) {
                  at('box', hm + houseW * 0.28, pd * 0.72, mh, Math.min(1.8, houseW * 0.32), 0.36, 0.46, OAT);
                  at('box', hm + houseW * 0.28, pd * 0.76, mh + 0.34, Math.min(1.66, houseW * 0.29), 0.22, 0.36, LEAF);
                }
              } else if (arch === 'warm_min') {
                /* 3) WARM MINIMALISM: kanopi slab sandstone asimetris melayang, portal bronze gelap, dinding travertine lembut */
                const py = mh + Math.min(3.25, H - 0.5), pd = Math.min(maxD, 2.05);
                pdUsed = pd;
                at('box', hm, 0, mh, houseW * 0.86, 0.28, pd * 0.9, TRAV);
                at('box', hm + houseW * 0.04, 0, py, houseW * 0.96, 0.32, pd + 0.15, SAND);
                at('box', hm - houseW * 0.36, 0.03, mh + 0.28, 0.88, py - mh - 0.28, 0.52, TRAV);
                at('box', hm - houseW * 0.04, 0.02, mh + 0.28, 1.32, 2.38, 0.09, BRONZE);
                at('win', hm + houseW * 0.24, 0.03, mh + 0.42, Math.min(1.9, houseW * 0.32), 2.24, 1, BRONZE);
                if (rClr > 1.7) at('pot', hm - houseW * 0.36, 0.75, mh, 1.15, 1.25, 1.15, [1, 1, 1]);
              } else if (arch === 'industrial') {
                /* 4) INDUSTRIAL URBAN: rangka baja I-beam hitam ekspos, jendela grid kaca pabrik, pintu metal gelap */
                const py = mh + Math.min(3.3, H - 0.5), pd = Math.min(maxD, 1.95);
                pdUsed = pd;
                at('box', hm, 0, py, houseW * 0.96, 0.22, pd, DARK); // balok baja I-beam kantilever hitam
                for (const sd of [-1, 1]) at('box', hm + sd * (houseW * 0.44), pd - 0.24, mh, 0.22, py - mh, 0.22, DARK); // 2 tiang baja H-beam
                at('box', hm - houseW * 0.18, 0.02, mh + 0.12, 1.18, 2.32, 0.09, DARK);
                const gw = Math.min(2.35, houseW * 0.42);
                at('win', hm + houseW * 0.18, 0.03, mh + 0.45, gw, 2.25, 1, DARK);
                at('grille', hm + houseW * 0.18, 0.24, mh + 0.45, gw, 2.25, 1, DARK); // grid besi kaca industrial!
                if (rClr > 1.6) at('box', hm - houseW * 0.36, 0.55, mh, 1.0, 0.45, 0.48, CONC_D);
              } else if (arch === 'scandi') {
                /* 6) SKANDINAVIA OPEN-PLAN: teras ramping minimalis, pintu kayu pinus terang, kaca open-plan super tinggi */
                const py = mh + Math.min(3.1, H - 0.5), pd = Math.min(maxD, 1.65);
                pdUsed = pd;
                at('box', hm, 0, mh, houseW * 0.84, 0.22, pd * 0.85, SLATE_L);
                at('box', hm - houseW * 0.14, 0, py, houseW * 0.54, 0.14, pd, DARK); // kanopi baja tipis pintu masuk
                at('box', hm - houseW * 0.20, 0.02, mh + 0.22, 1.14, 2.26, 0.08, PINE);
                at('win', hm + houseW * 0.18, 0.03, mh + 0.34, Math.min(2.25, houseW * 0.42), Math.min(2.55, py - mh - 0.45), 1, DARK);
                if (rClr > 1.5) at('pot', hm - houseW * 0.40, 0.62, mh, 1.0, 1.15, 1.0, [1, 1, 1]);
              } else if (arch === 'biofilik') {
                /* 8) BIOFILIK KONTEMPORER: kanopi kayu cedar, bak tanaman beton + deret foliage hijau di depan teras, batu kali */
                const py = mh + Math.min(3.25, H - 0.5), pd = Math.min(maxD, 2.15);
                pdUsed = pd;
                at('box', hm, 0, py, houseW * 0.94, 0.24, pd, CONC_D);
                at('box', hm, 0, py - 0.06, houseW * 0.88, 0.08, pd * 0.9, CEDAR);
                for (const sd of [-1, 1]) at('box', hm + sd * (houseW * 0.42), pd - 0.22, mh, 0.22, py - mh, 0.22, CEDAR);
                at('box', hm - houseW * 0.12, 0.02, mh + 0.16, 1.24, 2.28, 0.08, CEDAR);
                at('win', hm + houseW * 0.20, 0.03, mh + 0.42, Math.min(1.95, houseW * 0.36), 2.18, 1, DARK);
                /* bak tanaman biofilik menyatu teras + daun rimbun */
                at('box', hm + houseW * 0.18, pd - 0.38, mh, houseW * 0.52, 0.46, 0.52, TRAV);
                at('box', hm + houseW * 0.18, pd - 0.32, mh + 0.44, houseW * 0.48, 0.34, 0.42, LEAF);
                if (rClr > pd + 0.9) for (const sd of [-1, 1]) at('pot', hm + sd * (houseW * 0.42), pd + 0.18, mh, 1.2, 1.35, 1.2, [1, 1, 1]);
              } else if (arch === 'tropis_mod' || arch === 'trop_ind') {
                /* 1) MODERN TROPIS & 10) TROPIS INDUSTRIAL: pilar batu andesit gelap, kanopi melayang plafon jati, pintu jati & kaca hitam */
                const py = mh + Math.min(3.3, H - 0.5), pd = Math.min(maxD, 2.05);
                pdUsed = pd;
                at('box', hm, 0, py, houseW * 0.94, 0.28, pd, arch === 'trop_ind' ? DARK : MIN_GRY);
                at('box', hm, 0, py - 0.06, houseW * 0.86, 0.08, pd * 0.86, TEAK);
                at('box', hm - houseW * 0.38, 0.03, mh, 0.95, Math.min(H - 0.4, py - mh + 2.6), 0.48, STONE_D);
                at('box', hm - houseW * 0.06, 0.02, mh + 0.1, 1.22, 2.30, 0.09, TEAK);
                at('win', hm + houseW * 0.22, 0.03, mh + 0.55, Math.min(1.95, houseW * 0.34), 2.15, 1, DARK);
                if (rClr > 1.7) at('pot', hm - houseW * 0.38, 0.72, mh, 1.1, 1.2, 1.1, [1, 1, 1]);
              } else {
                /* 11) TROPIS INDONESIA KLASIK: teras 2 tiang ber-umpak batu alam + pintu & jendela berteralis + pot */
                const pw = Math.min(houseW * 0.82, 6.4), pd = Math.min(maxD, 2.05), py = mh + Math.min(3.05, H - 0.5);
                pdUsed = pd;
                at('box', hm, 0, mh, pw + 0.3, 0.24, pd + 0.2, [0.8, 0.78, 0.74]);
                at('box', hm, 0, py, pw + 0.45, 0.22, pd + 0.35, WHITE);
                for (const sd of [-1, 1]) {
                  at('box', hm + sd * (pw / 2 - 0.22), pd - 0.2, mh + 0.24, 0.36, 1.15, 0.36, STONE_D);
                  at('col', hm + sd * (pw / 2 - 0.22), pd - 0.04, mh + 1.35, 0.24, Math.max(0.5, py - mh - 1.35), 0.24, WHITE);
                }
                at('box', hm - pw * 0.16, 0.02, mh + 0.24, 1.12, 2.15, 0.08, dCol);
                at('win', hm + pw * 0.2, 0.02, mh + 0.9, Math.min(1.45, pw * 0.34), 1.35, 1, fCol);
                at('grille', hm + pw * 0.2, 0.24, mh + 0.9, Math.min(1.48, pw * 0.35), 1.35, 1, DARK);
                if (rClr > pd + 1.0) at('pot', hm + pw * 0.46, pd + 0.15, mh, 1.05, 1.1, 1.05, [1, 1, 1]);
              }
              /* Carport samping terpadu (warna & material disesuaikan arketipe) */
              let cdUsed = 0;
              if (hasCar) {
                const cm = houseW + carW * 0.5, cd = Math.min(maxD, Math.min(3.15, Math.max(2.15, carW * 0.72))), cy = mh + Math.min(2.95, H - 0.4);
                cdUsed = cd;
                const carRoofC = (arch === 'industrial' || arch === 'trop_ind' || arch === 'scandi') ? DARK : (arch === 'japandi' || arch === 'biofilik') ? CEDAR : arch === 'warm_min' ? SAND : [0.28, 0.32, 0.36];
                at('box', cm, 0, cy, carW - 0.25, 0.13, cd, carRoofC);
                for (const sd of [-1, 1]) at('col', cm + sd * (carW * 0.42), cd - 0.15, mh, 0.13, cy - mh, 0.13, arch === 'american' || arch === 'neoklasik' ? WHITE : DARK);
              }
              /* Pagar halaman depan khas rumah Indonesia (diselaraskan dengan arketipe: travertine, kayu cedar, baja hitam, atau putih klasik) */
              if (rClr < 22 && rClr > Math.max(pdUsed, cdUsed) + 2.35 && l >= 6.5) {
                const fgO = Math.min(rClr - 1.15, Math.max(pdUsed, cdUsed) + 2.0);
                const wWall = hasCar ? houseW - 0.35 : l * 0.62, wMid = wWall * 0.5;
                const wallCol = (arch === 'kontemp' || arch === 'warm_min') ? TRAV : (arch === 'industrial' || arch === 'trop_ind') ? CONC_D : arch === 'japandi' ? OAT : WHITE;
                const gateGrilleC = (arch === 'japandi' || arch === 'biofilik') ? CEDAR : (arch === 'american' || arch === 'neoklasik') ? WHITE : DARK;
                const wallH = arch === 'kontemp' ? 1.25 : 0.88;
                at('box', wMid, fgO, mh, wWall, wallH, 0.18, wallCol);
                at('box', wMid, fgO, mh + wallH, wWall + 0.08, 0.09, 0.24, STONE_D);
                at('grille', wMid, fgO + 0.09, mh + wallH + 0.08, wWall - 0.2, 0.58, 1, gateGrilleC);
                for (const gx of [0.22, wWall + 0.12, l - 0.22]) {
                  const pierC = (arch === 'neoklasik' || arch === 'american') ? WHITE : (arch === 'kontemp' || arch === 'warm_min') ? TRAV : STONE_D;
                  at('box', gx, fgO - 0.05, mh, 0.42, wallH + 0.74, 0.42, pierC);
                  at('box', gx, fgO - 0.09, mh + wallH + 0.74, 0.5, 0.1, 0.5, STONE_D);
                }
              }
              /* 3) LANTAI 2 (bila bertingkat H >= 5,4 m): setiap arketipe punya massa atas ikonik! */
              if (H >= 5.4) {
                const y2 = mh + fl, h2 = Math.min(fl - 0.42, H - y2 - 0.32);
                if (h2 > 1.25) {
                  const bw = l * 0.84, bm = l * 0.5;
                  if (arch === 'kontemp') {
                    at('box', bm, 0, y2 + h2 - 0.04, bw + 0.4, 0.32, 1.35, MIN_GRY);
                    at('box', bm, 0, y2 + h2 - 0.12, bw + 0.2, 0.09, 1.15, TEAK);
                    at('balc', bm - bw * 0.12, 0, y2, bw * 0.64, 1.0, 1.18, DARK);
                    at('win', bm - bw * 0.12, 0.05, y2 + 0.25, bw * 0.58, h2 - 0.42, 1, DARK);
                    for (let ks = 0; ks < 6; ks++) at('box', bm + bw * 0.22 + ks * 0.26, 0.08, y2 + 0.18, 0.11, h2 - 0.24, 0.24, TEAK);
                  } else if (arch === 'trop_ind') {
                    /* SECONDARY SKIN ROSTER BREEZE-BLOCK terakota/beton khas Tropis Industrial 2026! */
                    at('box', bm, 0, y2 + h2 - 0.06, bw + 0.2, 0.26, 1.05, DARK);
                    at('balc', bm - bw * 0.15, 0, y2, bw * 0.56, 1.0, 0.95, DARK);
                    at('win', bm - bw * 0.15, 0.04, y2 + 0.30, bw * 0.48, h2 - 0.48, 1, DARK);
                    const rx = bm + bw * 0.28, rw = Math.max(1.25, bw * 0.30);
                    at('box', rx, 0.10, y2 + 0.15, rw, h2 - 0.24, 0.20, hs(18) < 0.58 ? ROST_T : TRAV);
                    at('grille', rx, 0.32, y2 + 0.15, rw * 0.96, h2 - 0.26, 1, STONE_D);
                  } else if (arch === 'tropis_mod') {
                    /* Modern Tropis: bingkai kantilever abu gelap + balkon + 5 kisi WPC jati vertikal */
                    at('box', bm, 0, y2 + h2 - 0.08, bw, 0.28, 1.08, MIN_GRY);
                    at('box', bm, 0, y2, bw, 0.24, 0.96, MIN_GRY);
                    for (const sd of [-1, 1]) at('box', bm + sd * (bw / 2 - 0.13), 0, y2 + 0.24, 0.26, Math.max(0.2, h2 - 0.32), 0.94, MIN_GRY);
                    at('balc', bm - bw * 0.10, 0, y2, bw * 0.60, 1, 0.92, DARK);
                    at('win', bm - bw * 0.10, 0.04, y2 + 0.32, bw * 0.52, h2 - 0.54, 1, DARK);
                    for (let ks = 0; ks < 5; ks++) at('box', bm + bw * 0.23 + ks * 0.23, 0.06, y2 + 0.22, 0.09, h2 - 0.30, 0.18, TEAK);
                  } else if (arch === 'japandi') {
                    /* Japandi: balkon kayu oak hangat + kisi horizontal cedar tenang */
                    at('box', bm, 0, y2 + h2 - 0.06, bw * 0.92, 0.22, 0.98, OAT);
                    at('box', bm, 0, y2 + h2 - 0.12, bw * 0.88, 0.07, 0.90, CEDAR);
                    at('balc', bm - bw * 0.08, 0, y2, bw * 0.62, 0.96, 0.90, CEDAR);
                    at('win', bm - bw * 0.08, 0.04, y2 + 0.28, bw * 0.54, h2 - 0.48, 1, DARK);
                    for (let ks = 0; ks < 5; ks++) at('box', bm + bw * 0.26 + ks * 0.18, 0.06, y2 + 0.20, 0.07, h2 - 0.28, 0.14, CEDAR);
                  } else if (arch === 'warm_min') {
                    /* Warm Minimalism: loggia menjorok berbingkai sandstone-travertine + railing bronze */
                    at('box', bm, 0, y2 + h2 - 0.06, bw * 0.94, 0.30, 1.12, SAND);
                    at('box', bm, 0, y2, bw * 0.94, 0.24, 1.05, SAND);
                    for (const sd of [-1, 1]) at('box', bm + sd * (bw * 0.47 - 0.15), 0, y2 + 0.24, 0.30, Math.max(0.2, h2 - 0.30), 1.02, SAND);
                    at('balc', bm, 0, y2, bw * 0.72, 0.95, 0.92, BRONZE);
                    at('win', bm, 0.04, y2 + 0.28, bw * 0.62, h2 - 0.48, 1, BRONZE);
                  } else if (arch === 'industrial') {
                    /* Industrial Urban: balkon kerangka baja hitam + kanopi seng gelap + jendela grid besar */
                    at('box', bm, 0, y2 + h2 - 0.04, bw * 0.96, 0.16, 1.05, DARK);
                    at('balc', bm, 0, y2, bw * 0.78, 1.0, 0.96, DARK);
                    at('grille', bm, 1.18, y2 + 0.16, bw * 0.76, 0.84, 1, DARK);
                    at('win', bm, 0.04, y2 + 0.25, bw * 0.66, h2 - 0.42, 1, DARK);
                    at('grille', bm, 0.26, y2 + 0.25, bw * 0.66, h2 - 0.42, 1, DARK);
                  } else if (arch === 'biofilik') {
                    /* Biofilik: balkon hijau terintegrasi (bak planter travertine + jalur foliage hijau sepanjang balkon + sirip cedar) */
                    at('box', bm, 0, y2 + h2 - 0.06, bw * 0.94, 0.24, 1.12, CONC_D);
                    at('box', bm, 0, y2 + h2 - 0.12, bw * 0.90, 0.07, 1.02, CEDAR);
                    at('balc', bm, 0, y2, bw * 0.80, 0.95, 1.02, DARK);
                    at('box', bm, 0.86, y2 + 0.14, bw * 0.76, 0.44, 0.36, TRAV); // planter box di bibir balkon lantai 2!
                    at('box', bm, 0.90, y2 + 0.56, bw * 0.72, 0.34, 0.30, LEAF); // semak hijau gantung biofilik!
                    at('win', bm - bw * 0.08, 0.04, y2 + 0.28, bw * 0.52, h2 - 0.48, 1, DARK);
                    for (let ks = 0; ks < 4; ks++) at('box', bm + bw * 0.24 + ks * 0.22, 0.06, y2 + 0.18, 0.09, h2 - 0.26, 0.20, CEDAR);
                  } else if (arch === 'american' || arch === 'scandi') {
                    /* American Classic & Skandinavia: jendela lantai 2 simetris berbingkai tegas + balkon bersih */
                    const trimC = arch === 'american' ? WHITE : DARK;
                    at('balc', hm, 0, y2, Math.min(4.6, houseW * 0.72), 0.95, 0.85, trimC);
                    at('win', hm, 0.04, y2 + 0.30, Math.min(2.4, houseW * 0.46), h2 - 0.52, 1, DARK);
                    if (arch === 'american') {
                      at('box', hm, 0.04, y2 + h2 - 0.16, Math.min(2.8, houseW * 0.52), 0.18, 0.26, WHITE);
                      if (hasCar) {
                        const cm = houseW + carW * 0.5;
                        at('win', cm, 0.04, y2 + 0.55, Math.min(1.5, carW * 0.44), Math.min(1.45, h2 - 0.72), 1, DARK);
                        for (const sh of [-1, 1]) at('box', cm + sh * (Math.min(0.75, carW * 0.22) + 0.16), 0.04, y2 + 0.55, 0.24, Math.min(1.45, h2 - 0.72), 0.07, MIN_GRY);
                      }
                    } else if (hasCar) {
                      const cm = houseW + carW * 0.5;
                      at('win', cm, 0.04, y2 + 0.42, Math.min(1.75, carW * 0.52), Math.min(1.75, h2 - 0.62), 1, DARK);
                    }
                  } else {
                    /* Neo-Klasik & Tropis Klasik: balkon putih + luifel pelindung hujan */
                    at('balc', hm, 0, y2, Math.min(4.8, houseW * 0.68), 1, 0.9, WHITE);
                    at('win', hm, 0.04, y2 + 0.35, Math.min(2.2, houseW * 0.38), h2 - 0.65, 1, fCol);
                    at('box', hm, 0.04, y2 + h2 - 0.18, Math.min(2.6, houseW * 0.44), 0.14, 0.52, WHITE);
                    if (hasCar) {
                      const cm = houseW + carW * 0.5;
                      at('win', cm, 0.04, y2 + 0.65, Math.min(1.6, carW * 0.45), Math.min(1.35, h2 - 0.8), 1, fCol);
                      at('box', cm, 0.04, y2 + 0.65 + Math.min(1.35, h2 - 0.8), Math.min(1.9, carW * 0.52), 0.14, 0.48, WHITE);
                    }
                  }
                  at('ac', l - 0.9, 0.02, y2 + 0.35, 1, 1, 1, WHITE);
                }
              }
            } else {
              /* sisi samping / belakang rumah: jendela seragam ber-luifel tipis sesuai arketipe */
              frames();
              const sideCol = /tropis_mod|industrial|trop_ind|scandi/.test(arch) ? MIN_GRY : arch === 'warm_min' ? SAND : WHITE;
              for (const [u, ci] of cells) for (const [yc, j] of rows) {
                if ((ci + j) % 2 === 0) at('box', u, 0, yc + wh / 2 + 0.14, ww + 0.35, 0.1, 0.36, sideCol);
              }
              if (rows.length && hs(19) < 0.45) at('ac', l * 0.25, 0, rows[0][0] - wh / 2 - 0.12, 1, 1, 1, WHITE);
            }
            break; }
          case 'kampung': {
            /* GRAMMAR KAMPUNG KOTA / PEMUKIMAN PADAT WARGA MISKIN JAKARTA:
               plint semen lembap + teras seng/terpal menerus + ±28% warung kelontong depan rumah (spanduk, etalase, jajanan gantung, bangku) + jemuran lantai 2 + pot/AC/parabola */
            const DAMP = [0.38, 0.39, 0.40], RUST_Z = [0.54, 0.48, 0.44], TARP_B = [0.10, 0.36, 0.74], TARP_O = [0.88, 0.44, 0.12];
            at('box', l / 2, 0, mh, l + 0.08, 0.46, 0.1, DAMP);
            if (Math.abs(y1 - H) < 0.01) at('corn', l / 2, 0, y1 - 0.14, l + 0.14, 0.48, 0.48, r.slum ? RUST_Z : WHITE);
            if (ground && front && l > 2.4) {
              const rClrK = roadNear(mid[0], mid[1], 10);
              const nD = Math.max(1, Math.round(l / 4.4)), dw = l / nD;
              const isWarung = hs(204) < (r.slum ? 0.34 : 0.24) && rClrK > 1.45;
              const kAwnC = isWarung ? (hs(205) < 0.5 ? TARP_B : hs(205) < 0.82 ? TARP_O : AWNC[2])
                                     : (hs(205) < 0.52 ? ZINC : hs(205) < 0.72 ? RUST_Z : hs(205) < 0.88 ? TARP_B : AWNC[Math.floor(hs(206) * AWNC.length)]);
              const kPostC = hs(207) < 0.55 ? DARK : ZINC;
              const hasTeras = isWarung || hs(208) < 0.82, td = Math.min(Math.max(0.85, rClrK - 0.35), isWarung ? 1.85 : (1.25 + hs(209) * 0.55));
              if (hasTeras && td >= 0.85) {
                at('awn', l / 2, 0, mh + 2.48, l * 0.96, 1, td, kAwnC);
                for (let i = 0; i <= nD; i++) at('col', Math.max(0.16, Math.min(l - 0.16, i * dw)), td * 0.88, mh, 0.09, 2.2, 0.09, kPostC);
              }
              if (isWarung) {
                /* WARUNG KELONTONG / WARKOP DEPAN RUMAH: spanduk warna terang, etalase kayu, deret sachet gantung, & bangku kayu */
                const wm = l * 0.5, ww0 = Math.min(l * 0.86, 4.2);
                at('box', wm, td * 0.88, mh + 1.98, ww0, 0.44, 0.06, SIGN[Math.floor(hs(211) * SIGN.length)]);
                at('box', wm, 0.42, mh, ww0 * 0.76, 0.92, 0.56, WOOD);
                at('box', wm, 0.48, mh + 0.92, ww0 * 0.78, 0.07, 0.62, WHITE);
                for (let g0 = 0; g0 < 4; g0++) at('box', wm + (g0 - 1.5) * (ww0 * 0.18), td * 0.72, mh + 1.38, 0.32, 0.42, 0.14, GOODS[(g0 + Math.floor(seed)) % GOODS.length]);
                if (td > 1.25) at('box', wm, td * 0.92, mh, Math.min(2.1, ww0 * 0.65), 0.42, 0.34, [0.46, 0.31, 0.19]);
              }
              for (let i = 0; i < nD; i++) {
                const q = k => hs(200 + i * 13 + k), u0 = i * dw, dx = u0 + dw * 0.28, wx = u0 + dw * 0.7;
                if (!isWarung || i > 0) {
                  at('box', dx, 0.01, mh, 0.86, 2.0, 0.07, DOORC[Math.floor(q(2) * DOORC.length)]);
                  at('box', dx, 0.01, mh + 2.02, 1.02, 0.16, 0.1, WHITE);
                  if (dw > 2.4) {
                    at('win', wx, 0.02, mh + 0.95, Math.min(1.2, dw * 0.3), 1.0, 1, WOOD);
                    at('grille', wx, 0.15, mh + 0.95, Math.min(1.24, dw * 0.31), 1.0, 1, DARK);
                  }
                }
                if (q(10) < 0.52 && rClrK > 1.1) at('pot', u0 + dw * 0.88, 0.4, mh, 0.95, 0.95, 0.95, [1, 1, 1]);
                if (q(16) < 0.24) at('ac', wx, 0.02, mh + 2.12, 1, 1, 1, WHITE);
              }
              /* lantai 2 kontrakan/petakan kampung: balkon sempit bertralis + jemuran baju menjuntai ke gang! */
              if (H >= 5.2) {
                const y2 = mh + 3.0;
                at('balc', l * 0.5, 0, y2, Math.min(l * 0.82, 4.6), 0.9, 0.68, RUST_Z);
                if (hs(214) < 0.58) at('cloth', l * 0.5, 0.55, y2 + 0.12, Math.min(l * 0.7, 2.8), 1, 1, [1, 1, 1]);
                if (hs(215) < 0.35) at('ac', l * 0.82, 0.02, y2 + 0.3, 1, 1, 1, WHITE);
              }
              if (r.rf === 0 && H > 8 && Math.abs(y1 - H) < 0.01 && hs(210) < 0.16) { const [dx0, dz0] = P(l * 0.35, -0.9); if (inSafeRoof(dx0, dz0, 0.6)) add('dish', dx0, y1, dz0, ang, 0.8, 0.8, 0.8, WHITE); }
              break;
            }
            if (ground && l > 3.0) { const nS = Math.max(1, Math.floor(l / 4.8)); for (let i = 0; i < nS; i++) {
              const ux = (i + 0.5) * (l / nS);
              at('win', ux, 0.02, mh + 1.0, Math.min(1.08, l * 0.26), 0.95, 1, WOOD);
              at('grille', ux, 0.14, mh + 1.0, Math.min(1.12, l * 0.28), 0.95, 1, DARK);
            } }
            break; }
          case 'apartemen': {
            /* 5 ARKETIPE APARTEMEN JAKARTA 2025-2026 (sinkron dengan palet warna, mahkota Mediterania, & sky-pool/pergola atap!):
               1) lux_glass  : Luxury Serviced Residence (sabuk sky-terrace sampanye tiap 4 lantai + mullion gelap + mahkota emas)
               2) trop_bio   : Tropical Biophilic Green Condo (balkon zig-zag 2 lantai + sirip WPC jati + jalur sky-garden hijau tiap 3 lantai!)
               3) monochrome : Modern Minimalist Monochrome (bingkai balkon kantilever interlocking hitam-putih bergantian + sirip grafit)
               4) medit      : Jakarta Classic / Podomoro Mediterania (pilaster krem + pita balkon menerus + kornis klasik tiap 5 lantai + atap paviliun!)
               5) urban_mid  : Mid-Rise / Rusunami & Co-Living Modern (strip aksen warna sage/terakota/teal/ochre + kisi jemur + kluster AC) */
            const aptArch = r.aptArch || (H >= 44 && hs(81) < 0.45 ? 'lux_glass' : hs(82) < 0.35 ? 'trop_bio' : hs(82) < 0.62 ? 'monochrome' : hs(82) < 0.82 ? 'medit' : 'urban_mid');
            const CHAMP_A = [0.78, 0.70, 0.54], TEAK_A = [0.46, 0.30, 0.18], CHARC_A = [0.24, 0.26, 0.30], TRAV_A = [0.84, 0.79, 0.70], LEAF_A = [0.22, 0.44, 0.21];
            const IVORY_A = [0.86, 0.81, 0.72], BRONZ_A = [0.36, 0.28, 0.22];
            if (aptArch === 'lux_glass') {
              const colH = Math.max(0.5, y1 - y0 - 1.62);
              for (const u of bounds(2)) at('box', u, 0.04, y0, 0.38, colH, 0.48, DARK);
              for (const y of floorsY()) {
                if (y > y1 - 1.75) continue;
                const sky = Math.round(y / fl) % 4 === 0;
                at('box', l / 2, 0.04, y - 0.14, l + (sky ? 0.60 : 0.18), sky ? 0.50 : 0.22, sky ? 1.18 : 0.34, sky ? CHAMP_A : conc);
              }
              for (const [u, ci] of cells) for (const [yc, j] of rows) if ((ci + j) % 2 === 0) at('balc', u, 0.04, yc - wh / 2 - 0.3, cw * 0.94, 1, 1.15, DARK);
              at('box', l / 2, 0.04, y1 - 1.60, l + 0.60, 1.60, 0.68, CHAMP_A);
            } else if (aptArch === 'trop_bio') {
              /* Tropical Biophilic Condo: balkon 2 lantai zig-zag + sirip WPC jati + sabuk hanging sky-garden hijau tiap 3 lantai! */
              const colH = Math.max(0.5, y1 - y0 - 1.54);
              for (const u of bounds(2)) at('box', u, 0.04, y0, 0.44, colH, 0.56, TRAV_A);
              for (const y of floorsY()) {
                if (y > y1 - 1.65) continue;
                const flIdx = Math.round((y - y0) / fl);
                if (flIdx > 0 && flIdx % 3 === 0) {
                  at('box', l / 2, 0.04, y - 0.18, l + 0.48, 0.36, 1.18, TRAV_A);
                  at('box', l / 2, 0.74, y + 0.19, l * 0.92, 0.42, 0.42, LEAF_A); // sabuk taman gantung biofilik!
                } else {
                  at('box', l / 2, 0.04, y - 0.10, l + 0.18, 0.20, 0.36, conc);
                }
              }
              for (const [u, ci] of cells) for (const [yc, j] of rows) {
                if ((ci + Math.floor(j / 2)) % 2 === 0) {
                  at('balc', u, 0.04, yc - wh / 2 - 0.3, cw * 0.96, 1, 1.16, WHITE);
                  at('box', u, 0.04, yc + wh / 2 + 0.18, cw * 0.98, 0.22, 1.18, TRAV_A);
                } else {
                  at('box', u + cw * 0.36, 0.06, yc - wh / 2 - 0.25, 0.18, fl * 0.92, 0.38, TEAK_A);
                  if (hs(ci * 4 + j) < 0.14) at('ac', u - cw * 0.24, 0.04, yc - wh / 2 - 0.15, 1, 1, 1, WHITE);
                }
              }
              at('box', l / 2, 0.04, y1 - 1.52, l + 0.36, 0.15, 0.52, TEAK_A);
              at('box', l / 2, 0.04, y1 - 1.35, l + 0.50, 1.35, 0.64, TRAV_A);
            } else if (aptArch === 'monochrome') {
              /* Modern Minimalist Monochrome: modul bingkai interlocking hitam-charcoal & putih bergantian (mahkota terpisah bersih tanpa overlap!) */
              const colH = Math.max(0.5, y1 - y0 - 1.28);
              for (const u of bounds(2)) at('box', u, 0.04, y0, 0.42, colH, 0.54, CHARC_A);
              for (const [u, ci] of cells) for (const [yc, j] of rows) {
                const pair = (ci + Math.floor(j / 2)) % 2 === 0;
                const frC = pair ? WHITE : CHARC_A;
                at('balc', u, 0.04, yc - wh / 2 - 0.3, cw * 0.95, 1, pair ? 1.18 : 0.88, frC);
                if (j % 2 === 1 && pair) at('box', u, 0.04, yc + wh / 2 + 0.18, cw * 1.0, 0.28, 1.24, WHITE);
                else if (j % 2 === 0 && !pair) at('box', u + cw * 0.42, 0.06, yc - wh / 2 - 0.25, 0.16, fl * 0.94, 0.46, CHARC_A);
              }
              at('box', l / 2, 0.04, y1 - 1.25, l + 0.62, 0.98, 0.72, CHARC_A);
              at('box', l / 2, 0.04, y1 - 0.25, l + 0.72, 0.26, 0.88, WHITE);
            } else if (aptArch === 'medit') {
              /* Jakarta Classic / Podomoro Mediterania: pilaster krem + kornis horizontal tiap 5 lantai + balkon klasik */
              const colH = Math.max(0.5, y1 - y0 - 1.18);
              for (const u of bounds(2)) at('box', u, 0.04, y0, 0.52, colH, 0.54, IVORY_A);
              for (const y of floorsY()) {
                if (y > y1 - 1.35) continue;
                const band = Math.round((y - y0) / fl) % 5 === 0;
                at('box', l / 2, 0.04, y - 0.14, l + (band ? 0.50 : 0.24), band ? 0.38 : 0.22, band ? 0.78 : 0.38, IVORY_A);
                if (band) at('corn', l / 2, 0.45, y + 0.25, l + 0.55, 0.78, 0.78, IVORY_A);
              }
              for (const [u, ci] of cells) for (const [yc, j] of rows) {
                if (ci % 2 === 0 || hs(ci * 2.1 + 3) < 0.62) at('balc', u, 0.04, yc - wh / 2 - 0.3, cw * 0.90, 1, 1.02, BRONZ_A);
                else if (hs(ci * 3 + j) < 0.22) at('ac', u + cw * 0.26, 0.04, yc - wh / 2 - 0.14, 1, 1, 1, WHITE);
              }
              frames();
              at('box', l / 2, 0.04, y1 - 1.15, l + 0.48, 1.15, 0.64, IVORY_A);
              at('corn', l / 2, 0.32, y1 - 0.02, l + 0.58, 0.88, 0.88, IVORY_A);
            } else {
              /* Urban Mid-Rise / Rusunami & Co-Living Modern: strip aksen warna arsitektural + kisi jemur + kluster AC */
              const URB_ACC = [[0.34, 0.50, 0.41], [0.76, 0.42, 0.30], [0.24, 0.42, 0.54], [0.78, 0.60, 0.26]];
              const accC = URB_ACC[Math.floor(hs(86) * URB_ACC.length)];
              const balCol = ci => hs(ci * 1.7 + 9) < 0.56;
              let bIdx = 0;
              const colH = Math.max(0.5, y1 - y0 - 1.18);
              for (const u of bounds(2)) { at('box', u, 0.04, y0, 0.46, colH, 0.56, (bIdx++ % 3 === 0) ? accC : conc); }
              for (const y of floorsY()) if (y <= y1 - 1.35) at('box', l / 2, 0.04, y - 0.12, l + 0.22, 0.24, 0.38, conc);
              for (const [u, ci] of cells) for (const [yc, j] of rows) {
                if (balCol(ci)) at('balc', u, 0.04, yc - wh / 2 - 0.3, cw * 0.92, 1, 1, conc);
                else { at('grille', u, 0.18, yc - wh / 2 - 0.1, cw * 0.55, wh * 0.72, 1, DARK); if (hs(ci * 4 + j) < 0.28) at('ac', u + cw * 0.28, 0.04, yc - wh / 2 - 0.15, 1, 1, 1, WHITE); }
              }
              frames(ci => balCol(ci));
              at('box', l / 2, 0.04, y1 - 1.15, l + 0.42, 1.15, 0.64, accC);
            }
            break; }
          case 'hotel': for (const u of bounds(1)) at('box', u, 0.04, y0 + 0.5, 0.22, Math.max(0.5, y1 - y0 - 2.12), 0.88, conc);
            for (const [u, ci] of cells) for (const [yc, j] of rows) if (r.n === 'Hotel Indonesia Kempinski' ? n[1] > 0.55 && yc > 10 : hs(ci * 2.3 + j * 0.7) < 0.3) at('balc', u, 0.04, yc - wh / 2 - 0.3, cw * (r.n === 'Hotel Indonesia Kempinski' ? 1.02 : 0.85), 1, r.n === 'Hotel Indonesia Kempinski' ? 1.65 : 1, r.n === 'Hotel Indonesia Kempinski' ? [0.9, 0.85, 0.72] : WHITE); /* HI Ramayana: balkon 2 m + peneduh krem di sisi selatan (Wikipedia) */
            frames(); at('box', l / 2, 0.04, y1 - 1.6, l + 0.5, 1.6, 0.6, conc); break;
          case 'kantor': if (glass) { /* curtain wall: mullion tegak tiap sel + transom tiap lantai, tiap 4 lantai pita lebih dalam (kedalaman terpisah bersih!) */
              const colH = Math.max(0.5, y1 - y0 - 0.78);
              for (const u of bounds(1)) at('box', u, 0.04, y0, 0.14, colH, 0.42, DARK);
              for (const y of floorsY()) { if (y > y1 - 0.95) continue; const big = Math.round(y / fl) % 4 === 0; at('box', l / 2, 0.04, y - (big ? 0.25 : 0.08), l + 0.1, big ? 0.5 : 0.16, big ? 0.54 : 0.26, DARK); } }
            else { /* modernis tropis Jakarta (era Thamrin/Merdeka/Cikini): sirip beton vertikal dalam + peneduh matahari horizontal (brise-soleil) */
              const tropic = H >= 14 && hs(12) < 0.65, colH = Math.max(0.5, y1 - y0 - 0.78);
              for (const u of bounds(1)) at('box', u, 0.04, y0, tropic ? 0.44 : 0.5, colH, tropic ? 0.74 : 0.52, conc);
              for (const [yc] of rows) if (yc + wh / 2 < y1 - 0.85) at('box', l / 2, 0.04, yc + wh / 2, l + 0.16, Math.max(0.28, fl - wh), tropic ? 0.56 : 0.34, conc); }
            at('box', l / 2, 0.04, y1 - 0.75, l + 0.35, 0.75, glass ? 0.64 : 0.80, glass ? DARK : conc); break;
          case 'komersial': {
            const cBr = (ground && front && l >= 4.5 && H <= 18) ? pickRukoBrand(r.n, hs(88) * 1.35) : null;
            if (cBr && BRAND_SIGNS.length < 7000) {
              const hasCan = l > 10;
              const cyC = hasCan ? mh + 4.52 : mh + Math.min(3.8, H - 1.5);
              const czC = hasCan ? 3.36 : 1.02;
              const sW = Math.min(l * 0.56, 5.2), sH = Math.min(1.26, sW * 0.30);
              at('box', l * 0.5, czC, cyC, sW + 0.18, sH + 0.12, 0.24, cBr.kind === 'cafe' ? DARK : cBr.c1);
              const [bx, bz] = P(l * 0.5, czC + 0.30);
              BRAND_SIGNS.push([bx, cyC + (sH + 0.12) * 0.5, bz, ang, sW, sH, cBr.id]);
            }
            const colH = Math.max(0.5, y1 - y0 - 1.22);
            for (const y of floorsY()) if (y <= y1 - 1.35) at('box', l / 2, 0.04, y - 0.35, l + 0.4, 0.18, 1.15, conc);
            for (const u of bounds(2)) at('box', u, 0.04, y0, 0.42, colH, 0.48, conc);
            at('box', l / 2, 0.04, y1 - 1.2, l + 0.3, 1.2, 0.56, conc); frames(); break; }
          case 'institusi': frames(); for (const [u] of cells) for (const [yc] of rows) at('box', u, 0, yc + wh / 2 + 0.16, ww + 0.6, 0.1, 0.62, conc); // luifel di atas jendela
            at('box', l / 2, 0, y1 - 0.35, l + 0.6, 0.35, 0.75, WHITE); break;
          case 'stasiun': for (let u = 0.5; u < l; u += 6) at('col', u, 1.4, y0, 0.6, y1 - y0, 0.6, conc); at('box', l / 2, -0.4, y1 - 0.1, l + 3, 0.45, 3.6, [0.42, 0.45, 0.48]); break;
          case 'kanopi': { /* kanopi terbuka (building=roof, mis. Parkir IRTI / Lenggang Monas): tiang baja/beton keliling + balok lis keliling agar tidak melayang */
            at('box', l / 2, -0.02, y0 - 0.08, l + 0.16, y1 - y0 + 0.18, 0.22, [0.32, 0.35, 0.38]);
            if (l > 2.4 && y0 > 0.8) { const nP = Math.max(2, Math.round(l / 7.5) + 1);
              for (let i = 0; i < nP; i++) { const u = 0.6 + (l - 1.2) * (nP === 1 ? 0.5 : i / (nP - 1)); at('col', u, -0.55, 0, 0.34, y0 + 0.05, 0.34, [0.36, 0.39, 0.42]); } }
            break; }
        }
        per += l; } }
    /* tiang penyangga interior untuk kanopi lebar (> 180 m²) agar bentang besar tampak kokoh secara struktural */
    if (typ === 'kanopi' && A > 180 && mh > 0.8 && top) {
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of top) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
      for (let gx = x0 + 6; gx <= x1 - 6; gx += 9.5) for (let gz = z0 + 6; gz <= z1 - 6; gz += 9.5) {
        if (inRing(gx, gz, top) && [[2.2, 0], [-2.2, 0], [0, 2.2], [0, -2.2]].every(([ox, oz]) => inRing(gx + ox, gz + oz, top)))
          add('col', gx, 0, gz, 0, 0.34, mh + 0.05, 0.34, [0.36, 0.39, 0.42]); } }
    /* pintu masuk di tepi terpanjang lantai dasar: porte-cochère hotel, kanopi lobi, serambi institusi, teras rumah */
    if (longest) { const { l, at } = longest, m = l / 2;
      if (typ === 'hotel' && l > 14) { at('box', m, 0, mh + 4.6, Math.min(16, l * 0.5), 0.45, 7.5, conc); for (const s of [-1, 1]) at('col', m + s * Math.min(7, l * 0.22), 6.8, mh, 0.55, 4.6, 0.55, WHITE); }
      else if ((typ === 'kantor' || typ === 'apartemen') && l > 10) { at('box', m, 0, mh + 4.3, Math.min(14, l * 0.5), 0.35, 4.2, glass ? DARK : conc); for (const s of [-1, 1]) at('col', m + s * Math.min(6, l * 0.2), 3.8, mh, 0.35, 4.3, 0.35, DARK); }
      else if (typ === 'komersial' && l > 10) { at('box', m, 0, mh + 4.2, Math.min(12, l * 0.5), 0.3, 3.6, conc); if (H > 18) at('box', m, 0.2, Math.min(H - 3.5, mh + 7), Math.min(l * 0.55, 18), 2.6, 0.35, signC); }
      else if (typ === 'institusi' && l > 12) { const nC = Math.max(3, Math.round(l * 0.7 / 3.6)), w = l * 0.7; at('box', m, 0, mh + Math.min(fl, H - 0.5), w + 0.8, 0.28, 3.0, WHITE);
        for (let i = 0; i < nC; i++) at('col', m - w / 2 + w * i / (nC - 1), 2.6, mh, 0.42, Math.min(fl, H - 0.5), 0.42, WHITE); } }
    /* atap datar: SELURUH elemen disejajarkan ke sumbu OBB gedung, memakai pivot tengah (rbox), uji 4 sudut terputar + lubang courtyard + ruang mesin -> 0% melayang! */
    if (r.rf === 0 && H > 5 && top && !r.civRoof && !r.hasPitch && !r.hasMeditCrown) {
      const ob = ctx.ARCH.obb(top), ct = [ob.cx, ob.cz], At = Math.abs(areaR(top)), oa = -ob.a, ca = Math.cos(oa), sa = Math.sin(oa);
      const uLen = ob.u1 - ob.u0, vLen = ob.v1 - ob.v0, usedR = [];
      const inMach = (x, z) => machRing && inRing(x, z, machRing);
      const fitRect = (x, z, hw, hd, avoidMach = true) => {
        /* cek pusat + 4 sudut terputar (local X = [ca, -sa], local Z = [sa, ca]) terhadap ring luar, lubang courtyard, ruang mesin, & prop lain */
        const pts = [[0, 0], [hw, hd], [-hw, hd], [hw, -hd], [-hw, -hd]];
        for (const [lx, lz] of pts) {
          const qx = x + ca * lx + sa * lz, qz = z - sa * lx + ca * lz;
          if (!inRing(qx, qz, top) || holes.some(hl => inRing(qx, qz, hl))) return false;
          if (avoidMach && inMach(qx, qz)) return false;
        }
        const rad = Math.hypot(hw, hd);
        if (usedR.some(([ux, uz, ur]) => Math.hypot(ux - x, uz - z) < ur + rad * 0.78)) return false;
        return true;
      };
      const pick = (k, hw, hd, avoidMach = true) => {
        for (let i = 0; i < 10; i++) {
          const du = (hs(k + i * 2) - 0.5) * Math.max(0.5, uLen - hw * 2.4);
          const dv = (hs(k + i * 2 + 1) - 0.5) * Math.max(0.5, vLen - hd * 2.4);
          const [x, z] = ob.P((ob.u0 + ob.u1) / 2 + du, (ob.v0 + ob.v1) / 2 + dv);
          if (fitRect(x, z, hw + 0.55, hd + 0.55, avoidMach)) { usedR.push([x, z, Math.hypot(hw, hd) + 0.4]); return [x, z]; }
        }
        return null;
      };
      /* 1) HELIPAD H (menara tinggi CBD >= 75 m berluas atap lapang) — diletakkan rapi di dek atap utama */
      let placedHeli = false;
      if (H >= 75 && At >= 340 && /kantor|hotel|apartemen/.test(typ) && hs(15) < 0.55) {
        const hp = pick(16, 6.0, 6.0, true);
        if (hp) { add('heli', hp[0], H + 0.04, hp[1], oa, 11.4, 1, 11.4, [1, 1, 1]); placedHeli = true; }
      }
      /* 1b) AMENITAS ROOFTOP APARTEMEN & RUMAH MODERN ATAP DATAR: Sky-Pool turquoise, Sky-Garden Pergola, & Green Roof Deck! */
      if (typ === 'apartemen' && At >= 145 && !placedHeli && (r.aptArch === 'lux_glass' || r.aptArch === 'monochrome') && hs(112) < 0.72) {
        const pw = Math.min(10.5, Math.max(5.5, uLen * 0.46)), pd = Math.min(5.2, Math.max(3.2, vLen * 0.34));
        const pp = pick(114, pw / 2 + 0.4, pd / 2 + 0.4, true);
        if (pp) {
          add('rbox', pp[0], H, pp[1], oa, pw + 1.4, 0.24, pd + 1.4, [0.54, 0.38, 0.24]); // dek kayu ulin/jati keliling kolam
          add('rbox', pp[0], H + 0.24, pp[1], oa, pw + 0.4, 0.14, pd + 0.4, [0.84, 0.82, 0.78]); // bibir batu alam kolam
          add('rbox', pp[0], H + 0.30, pp[1], oa, pw - 0.2, 0.12, pd - 0.2, [0.16, 0.66, 0.78]); // air sky-pool biru-toska!
        }
      } else if (typ === 'apartemen' && At >= 100 && r.aptArch === 'trop_bio') {
        const pw = Math.min(7.5, Math.max(4.0, uLen * 0.36)), pd = Math.min(4.6, Math.max(2.8, vLen * 0.32));
        const pp = pick(118, pw / 2 + 0.3, pd / 2 + 0.3, true);
        if (pp) {
          add('rbox', pp[0], H, pp[1], oa, pw + 0.8, 0.22, pd + 0.8, [0.56, 0.40, 0.24]);
          add('rbox', pp[0], H + 2.55, pp[1], oa, pw + 0.4, 0.14, pd + 0.4, [0.46, 0.30, 0.18]); // pergola kayu jati sky-garden
          for (const [lu, lv] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
            const lx = lu * (pw / 2 - 0.12), lz = lv * (pd / 2 - 0.12);
            add('col', pp[0] + ca * lx + sa * lz, H + 0.22, pp[1] - sa * lx + ca * lz, 0, 0.16, 2.34, 0.16, DARK);
          }
          for (let g = 0; g < 3; g++) { const gp = pick(122 + g * 3, 1.1, 0.6, true); if (gp) add('rbox', gp[0], H, gp[1], oa, 2.1, 0.42, 1.0, [0.24, 0.48, 0.22]); }
        }
      } else if (typ === 'rumah' && At >= 42) {
        if (r.indoArch === 'biofilik') {
          for (let g = 0; g < 3; g++) {
            const gp = pick(130 + g * 3, 1.1, 0.7, true);
            if (gp) {
              add('rbox', gp[0], H, gp[1], oa, 2.0, 0.30, 1.2, [0.80, 0.76, 0.68]);
              add('rbox', gp[0], H + 0.28, gp[1], oa, 1.8, 0.28, 1.0, [0.24, 0.48, 0.22]); // green roof bed!
            }
          }
          for (let k = 0; k < 2; k++) { const kp2 = pick(140 + k * 3, 0.55, 0.55, true); if (kp2) add('pot', kp2[0], H, kp2[1], hs(144 + k) * 6.28, 1.2, 1.3, 1.2, [1, 1, 1]); }
        } else if ((r.indoArch === 'kontemp' || r.indoArch === 'warm_min' || r.indoArch === 'tropis_mod') && hs(135) < 0.55) {
          const pw = Math.min(4.6, Math.max(2.6, uLen * 0.36)), pd = Math.min(3.4, Math.max(2.2, vLen * 0.34));
          const pp = pick(136, pw / 2 + 0.2, pd / 2 + 0.2, true);
          if (pp) {
            add('rbox', pp[0], H, pp[1], oa, pw + 0.4, 0.16, pd + 0.4, [0.56, 0.40, 0.24]); // dek rooftop kayu
            add('rbox', pp[0], H + 2.35, pp[1], oa, pw + 0.2, 0.12, pd + 0.2, [0.46, 0.30, 0.18]); // pergola kayu modern
            for (const [lu, lv] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
              const lx = lu * (pw / 2 - 0.12), lz = lv * (pd / 2 - 0.12);
              add('col', pp[0] + ca * lx + sa * lz, H + 0.16, pp[1] - sa * lx + ca * lz, 0, 0.12, 2.20, 0.12, DARK);
            }
          }
          const kp2 = pick(146, 0.55, 0.55, true); if (kp2) add('pot', kp2[0], H, kp2[1], 1.1, 1.2, 1.25, 1.2, [1, 1, 1]);
        }
      }
      /* 2) UNIT CHILLER / HVAC SEJAJAR SUMBU GEDUNG (rapi, berpasangan, tutup kipas gelap tepat di tengah) */
      const nM = typ === 'kampung' || typ === 'rumah' ? 0 : typ === 'ruko' ? (hs(19) < 0.3 ? 1 : 0) : Math.min(4, 1 + Math.floor(At / 360));
      for (let i = 0; i < nM; i++) {
        const w = 1.8 + hs(30 + i) * 2.4, d = 1.4 + hs(31 + i) * 1.8, h = 1.15 + hs(32 + i) * 1.35;
        const p = pick(20 + i * 13, w / 2, d / 2, true); if (!p) continue;
        add('rbox', p[0], H, p[1], oa, w, h, d, [0.7, 0.72, 0.73]);
        add('rbox', p[0], H + h, p[1], oa, w * 0.76, 0.24, d * 0.76, DARK);
      }
      /* 3) TANDON AIR KONSENTRIS (dudukan rbox pusat 0,0 + silinder tank tepat di tengah — tidak pernah melayang keluar dudukannya!) */
      const nT = typ === 'ruko' || typ === 'kampung' || typ === 'rumah' || typ === 'apartemen' ? 1 + (hs(40) < 0.3 ? 1 : 0) : 0;
      for (let i = 0; i < nT; i++) {
        const rr = 0.55 + hs(51 + i) * 0.35, p = pick(50 + i * 7, rr + 0.3, rr + 0.3, true); if (!p) continue;
        add('rbox', p[0], H, p[1], oa, rr * 2.1, 0.85, rr * 2.1, [0.42, 0.43, 0.45]);
        add('tank', p[0], H + 0.85, p[1], oa, rr * 1.9, 1.15 + hs(52) * 0.5, rr * 1.9, TANK[Math.floor(hs(53 + i) * 3)]);
      }
      /* 4) BULKHEAD TANGGA / ATAP SENG RAPI SEJAJAR SUMBU (4 tiang terverifikasi di dalam atap, nol melayang!) */
      if (/ruko|kampung|komersial|institusi|apartemen/.test(typ) && At > 55) {
        if (hs(90) < (typ === 'ruko' || typ === 'kampung' ? 0.34 : 0.16)) {
          const w = 2.8 + hs(91) * 2.6, dd = 2.4 + hs(92) * 1.6, p = pick(93, w / 2 + 0.2, dd / 2 + 0.2, true);
          if (p) {
            const hy = 2.25 + hs(94) * 0.35, rc = hs(95) < 0.72 ? ZINC : AWNC[Math.floor(hs(96) * AWNC.length)];
            add('rbox', p[0], H + hy, p[1], oa, w + 0.2, 0.12, dd + 0.2, rc);
            for (const [lu, lv] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
              const lx = lu * (w / 2 - 0.16), lz = lv * (dd / 2 - 0.16);
              add('col', p[0] + ca * lx + sa * lz, H, p[1] - sa * lx + ca * lz, 0, 0.1, hy, 0.1, ZINC);
            }
          }
        }
        if ((typ === 'kampung' || (typ === 'ruko' && H < 14)) && hs(97) < 0.26) { const p = pick(98, 1.4, 0.6, true); if (p) add('cloth', p[0], H, p[1], oa + (hs(99) < 0.5 ? 0 : Math.PI / 2), 2.4 + hs(100) * 1.4, 1, 1, [1, 1, 1]); }
        if (hs(101) < 0.25) for (let k = 0; k < 2 + Math.floor(hs(102) * 3); k++) { const p = pick(103 + k * 3, 0.55, 0.55, true); if (p) add('pot', p[0], H, p[1], hs(104 + k) * 6.28, 1.15, 1 + hs(105 + k) * 0.7, 1.15, [1, 1, 1]); }
        if ((typ === 'ruko' || typ === 'apartemen' || typ === 'institusi' || typ === 'komersial') && hs(60) < 0.4) {
          const p = pick(70, 1.4, 1.5, true); if (p) { add('rbox', p[0], H, p[1], oa, 2.5, 2.45, 2.7, conc); add('rbox', p[0], H + 2.45, p[1], oa, 2.7, 0.14, 2.9, DARK); }
        }
      }
      if (typ === 'kampung' && hs(61) < 0.16) { const p = pick(80, 0.8, 0.8, true); if (p) { add('stand', p[0], H, p[1], oa, 1.1, 1.75, 1.1, [0.4, 0.42, 0.44]); add('tank', p[0], H + 1.75, p[1], oa, 0.95, 1.2, 0.95, TANK[Math.floor(hs(82) * 3)]); } }
    }
    /* ANTENA MENARA > 110 m: PASTI menapak di ruang mesin (bila ada & titik valid) atau tepat di dek atap teratas — NOL melayang! */
    if (H > 110 && r.rf === 0 && top && !r.hasMeditCrown) {
      const ctM = centroid(top);
      if (machRing && inRing(ctM[0], ctM[1], machRing)) MAST.push([ctM[0], H + machH, ctM[1], 10 + (seed % 4) * 3.5]);
      else if (inSafeRoof(ctM[0], ctM[1], 0.8)) MAST.push([ctM[0], H, ctM[1], 10 + (seed % 4) * 3.5]);
    } }
  /* ---- geometri satuan: asal di garis dinding, +x sepanjang dinding, +y naik, +z keluar. Semua putih, warna dari instanceColor ---- */
  const bx = (w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d).translate(x, y, z); g.deleteAttribute('uv'); return g.toNonIndexed(); };
  const white = g => colorize(g, () => [1, 1, 1]), mg = parts => white(mergeGeometries(parts));
  const UG = {
    box: white(bx(1, 1, 1, 0, 0.5, 0.5)),
    rbox: white(bx(1, 1, 1, 0, 0.5, 0)), // pivot tepat di tengah X/Z khusus objek rooftop (0% geser/melayang!)
    /* helipad bundar menara CBD Jakarta: pelat gelap + cincin kuning + huruf H putih */
    heli: mergeGeometries([
      colorize((() => { const g = new THREE.CylinderGeometry(0.5, 0.5, 0.16, 20).translate(0, 0.08, 0); g.deleteAttribute('uv'); return g.toNonIndexed(); })(), () => [0.22, 0.24, 0.26]),
      colorize((() => { const g = new THREE.TorusGeometry(0.41, 0.025, 5, 24).rotateX(Math.PI / 2).translate(0, 0.17, 0); g.deleteAttribute('uv'); return g.toNonIndexed(); })(), () => [0.95, 0.78, 0.14]),
      ...[-0.14, 0.14].map(x => colorize(bx(0.065, 0.03, 0.36, x, 0.175, 0), () => [0.95, 0.95, 0.92])),
      colorize(bx(0.215, 0.03, 0.065, 0, 0.175, 0), () => [0.95, 0.95, 0.92]),
    ]),
    /* kusen ringan (2 kotak sill + lintel: 60% lebih hemat segitiga karena dinding sudah punya reveal shader!) */
    frame: mg([bx(1.08, 0.09, 1.4, 0, 0.0, 0.7), bx(1.02, 0.08, 0.85, 0, 0.96, 0.42)]),
    /* balkon ringan: pelat + railing depan + 2 dinding samping (4x lebih hemat segitiga, nol aliasing jeruji!) */
    balc: mg([bx(1, 0.16, 1.2, 0, 0.08, 0.6), bx(1, 0.92, 0.06, 0, 0.64, 1.17), bx(0.06, 1.08, 1.2, -0.5, 0.62, 0.6), bx(0.06, 1.08, 1.2, 0.5, 0.62, 0.6)]),
    ac: mg([bx(0.8, 0.56, 0.3, 0, 0.28, 0.2), bx(0.9, 0.04, 0.4, 0, -0.02, 0.2)]),
    awn: (() => { const g = new THREE.BoxGeometry(1, 0.05, 1).translate(0, 0, 0.5).rotateX(0.32); g.deleteAttribute('uv'); return mg([g.toNonIndexed(), bx(1, 0.28, 0.04, 0, -0.42, 0.95)]); })(),
    col: mg([(() => { const g = new THREE.CylinderGeometry(0.5, 0.5, 1, 6).translate(0, 0.5, 0); g.deleteAttribute('uv'); return g.toNonIndexed(); })(), bx(1.22, 0.05, 1.22, 0, 0.025, 0)]),
    /* rolling door ringan (3 kotak, 5.5x lebih hemat segitiga!) */
    roll: mg([bx(1, 1, 0.05, 0, 0.5, 0.025), bx(1.04, 0.12, 0.24, 0, 1.0, 0.12), bx(1, 0.05, 0.08, 0, 0.025, 0.05)]),
    /* jendela ringan: kaca + bingkai sill/lintel (2.5x lebih hemat segitiga) */
    /* [FIX FLICKER HITAM + NO DETACH/COLLISION] frame/sill tetap menapak flush dari z=0 (nol celah mengambang di cladding ruko & nol tabrak grille kampung z=0.14!),
       sementara kaca duduk bersih di z=0.055 (5.5 cm di depan dinding/cladding) dengan mullion di z=0.055..0.095! */
    win: mergeGeometries([colorize((() => { const g = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0.055); g.deleteAttribute('uv'); return g.toNonIndexed(); })(), () => [0.02, 0.04, 0.08]), white(mergeGeometries([bx(1, 0.06, 0.12, 0, 0.97, 0.06), bx(1.08, 0.06, 0.16, 0, 0.0, 0.08), bx(0.05, 0.94, 0.045, 0, 0.5, 0.085)]))]),
    /* teralis besi ringan (4 batang, 3.5x lebih hemat segitiga!) */
    grille: mg([bx(1, 0.03, 0.03, 0, 0.02, 0.015), bx(1, 0.03, 0.03, 0, 0.98, 0.015), bx(0.025, 1, 0.025, -0.28, 0.5, 0.015), bx(0.025, 1, 0.025, 0.28, 0.5, 0.015)]),
    /* kornis ringan: curveSegments 1 -> identik di skala diorama, 4x lebih hemat segitiga (~380K tris terpotong!) */
    corn: (() => { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(0.06, 0); sh.bezierCurveTo(0.2, 0.02, 0.12, 0.16, 0.26, 0.2); sh.lineTo(0.3, 0.2); sh.lineTo(0.3, 0.27); sh.lineTo(0, 0.27); sh.lineTo(0, 0);
      const g = new THREE.ExtrudeGeometry(sh, { depth: 1, bevelEnabled: false, curveSegments: 1 }).rotateY(-Math.PI / 2).translate(0.5, 0, 0); g.deleteAttribute('uv'); return white(g.toNonIndexed()); })(),
    blade: mg([bx(0.1, 1, 0.85, 0, 0.5, 0.55), bx(0.04, 0.05, 0.2, 0, 0.9, 0.1), bx(0.04, 0.05, 0.2, 0, 0.1, 0.1)]),
    /* parabola: piringan lathe ringan + lengan + tiang */
    dish: mg([new THREE.LatheGeometry([0, 0.16, 0.32, 0.45].map(r => new THREE.Vector2(r, r * r * 0.9)), 8).rotateX(-1.0).translate(0, 1.1, 0.25).toNonIndexed(), bx(0.04, 1.0, 0.04, 0, 0.5, 0), bx(0.03, 0.03, 0.45, 0, 1.0, 0.25), bx(0.3, 0.04, 0.3, 0, 0.02, 0)].map(g => { g.deleteAttribute('uv'); g.deleteAttribute('normal'); g.computeVertexNormals(); return g; })),
    /* dudukan toren: 4 kaki baja siku + 2 cincin pengaku + pelat atas */
    stand: mg([...[[-0.42, -0.42], [0.42, -0.42], [-0.42, 0.42], [0.42, 0.42]].map(([x, z]) => bx(0.06, 1, 0.06, x, 0.5, z)), bx(0.9, 0.04, 0.9, 0, 0.98, 0), ...[0.35, 0.7].flatMap(y => [bx(0.9, 0.03, 0.03, 0, y, -0.42), bx(0.9, 0.03, 0.03, 0, y, 0.42), bx(0.03, 0.03, 0.9, -0.42, y, 0), bx(0.03, 0.03, 0.9, 0.42, y, 0)])]),
    /* pot tanaman: pot terakota + rumpun daun (warna verteks) */
    pot: mergeGeometries([colorize((() => { const g = new THREE.CylinderGeometry(0.17, 0.12, 0.3, 6).translate(0, 0.15, 0); g.deleteAttribute('uv'); return g.toNonIndexed(); })(), () => [0.62, 0.32, 0.2]),
      colorize((() => { const g = new THREE.IcosahedronGeometry(0.26, 0).scale(1, 1.3, 1).translate(0, 0.55, 0); g.deleteAttribute('uv'); return g.toNonIndexed(); })(), () => [0.22, 0.48, 0.2])]),
    /* jemuran: 2 tiang + tali + 6 pakaian warna-warni (warna verteks) */
    cloth: mergeGeometries([white(mergeGeometries([bx(0.05, 1.9, 0.05, -0.5, 0.95, 0), bx(0.05, 1.9, 0.05, 0.5, 0.95, 0), bx(1, 0.015, 0.015, 0, 1.82, 0)])),
      ...[[0.85, 0.2, 0.2], [0.2, 0.4, 0.8], [0.95, 0.9, 0.85], [0.95, 0.75, 0.2], [0.3, 0.65, 0.4], [0.8, 0.45, 0.7]].map((c, k) => colorize(bx(0.11, 0.42 + (k % 3) * 0.12, 0.012, -0.38 + k * 0.15, 1.8 - (0.42 + (k % 3) * 0.12) / 2, 0), () => c))]),
    tank: mg([(() => { const g = new THREE.CylinderGeometry(0.5, 0.5, 1, 7).translate(0, 0.5, 0); g.deleteAttribute('uv'); return g.toNonIndexed(); })(), (() => { const g = new THREE.SphereGeometry(0.5, 7, 3, 0, 6.283, 0, 1.0).scale(1, 0.35, 1).translate(0, 0.86, 0); g.deleteAttribute('uv'); return g.toNonIndexed(); })()]),
  };
  /* LOD: [zoom minimal, ukuran petak, bayangan jauh/dekat, layer].
     Material dipecah per sifat fisik (beton/plester bertekstur PBR, logam/seng metalik, kaca jendela reflektif+nyala malam, prop organik)
     supaya modul 3D tidak lagi terlihat seperti plastik doff satu bahan saat zoom in */
  /* Universal micro-casters: balkon, awning, AC, blade, cornice, rbox, col, tank, stand SEMUA castShadow -> fasad & atap berdimensi nyata!
     Detail atap makro (rbox, heli) tetap aktif sampai zoom-out 0.30 agar siluet & bayangan overview tetap kaya! */
  /* [PIXEL-FOOTPRINT HANDOFF (px/m -> ppm)]:
     - Struktur makro (rbox, heli, tank, col, box tebal >=0.35m): SELALU aktif & castShadow hingga overview 500m!
     - Elemen tipis (thinBox/thinCol <0.35m seperti kisi WPC 7cm, lis fascia 14cm, kaki meja) & modul fasad (corn, balc, awn, blade, win, roll, stand):
       otomatis collapse mulus via modFadeV SEBELUM turun ke zona sub-piksel (<0.5 px) -> NOL blink in/out rangka/kaca di overview! */
  const LODC = {
    rbox:    [0,    840, true, 0],
    medRbox: [0.62, 840, true, 0],
    heli:    [0,    840, false, 0],
    tank:    [0,    420, true, 0],
    col:     [0,    420, true, 0],
    medCol:  [0.65, 420, true, 0],
    thinCol: [1.05, 420, false, 0],
    box:     [0,    420, true, 0],
    medBox:  [0.65, 420, GPU.tier >= 1, 0],
    thinBox: [1.05, 420, false, 0],
    corn:    [0.62, 420, GPU.tier >= 1, 0],
    balc:    [0.58, 420, GPU.tier >= 1, 0],
    awn:     [0.68, 420, GPU.tier >= 1, 1],
    blade:   [0.72, 420, GPU.tier >= 1, 0],
    win:     [0.72, 420, false, 1],
    roll:    [0.72, 420, false, 0],
    stand:   [0.75, 420, GPU.tier >= 1, 0],
    dish:    [0.95, 420, false, 1],
    ac:      [1.05, 420, false, 1],
    frame:   [1.10, 420, false, 1],
    cloth:   [1.20, 420, false, 1],
    pot:     [1.25, 420, false, 1],
    grille:  [1.20, 420, false, 1],
  };
  UG.medBox = UG.box.clone();
  UG.thinBox = UG.box.clone();
  UG.medCol = UG.col.clone();
  UG.thinCol = UG.col.clone();
  UG.medRbox = UG.rbox.clone();
  const MACRO_MOD = new Set(['box', 'rbox', 'heli', 'col']);
  const ROOF_UNITS = new Set(['rbox', 'medRbox', 'heli', 'col', 'medCol', 'thinCol', 'tank', 'stand', 'dish', 'pot', 'cloth']);
  for (const u in UG) {
    if (!UG[u].index) { const ig = mergeVertices(UG[u]); UG[u].dispose(); UG[u] = ig; }
    const g = UG[u], n = g.attributes.position.count, arr = new Float32Array(n * 2);
    const mz = LODC[u][0] * (GPU.tier ? 1 : 1.25), ry = ROOF_UNITS.has(u) ? 1 : 0;
    for (let i = 0; i < n; i++) { arr[i * 2] = mz; arr[i * 2 + 1] = ry; }
    g.setAttribute('aModFade', new THREE.BufferAttribute(arr, 2));
  }
  const modFadeV = sh => {
    sh.vertexShader = rep(sh.vertexShader, '#include <common>', '#include <common>\nattribute vec2 aModFade;');
    sh.vertexShader = rep(sh.vertexShader, '#include <begin_vertex>', `#include <begin_vertex>
      float _modF = 1.0;
      bool _modCulled = false;
      if (aModFade.x > 0.05) {
        /* ZERO-PISTON OPAQUE HANDOFF: ratakan modul tepat di DEPAN bidang dinding/cladding (tidak pernah mundur menembus z < 0!) */
        float _mf = smoothstep(aModFade.x * 0.88, aModFade.x * 1.52, uPpm);
        #ifdef USE_INSTANCING
        vec2 _iXZ = (modelMatrix * vec4(instanceMatrix[3].xyz, 1.0)).xz;
        _mf *= smoothstep(uCullR * 1.04, uCullR * 0.78, length(_iXZ - uCamXZ));
        #endif
        _modF = _mf;
        _modCulled = (_mf < 0.03);
        if (_mf < 0.999) {
          if (aModFade.y > 0.5) {
            transformed *= _mf;
          } else {
            float _zAnchor = min(transformed.z, 0.02);
            transformed.z = mix(_zAnchor, transformed.z, _mf);
            float _xyf = smoothstep(0.0, 0.45, _mf);
            transformed.x *= _xyf;
            transformed.y = mix(0.5, transformed.y, _xyf);
          }
        }
      }`);
    sh.vertexShader = rep(sh.vertexShader, '#include <logdepthbuf_vertex>', `if (_modCulled) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }
      #include <logdepthbuf_vertex>`);
  };
  /* Constant view-space meter bias while visible (explicit _modCulled flag avoids Ortho right-edge x > 1.5 false skip!) */
  const modBiasV = (sh, m) => {
    sh.vertexShader = rep(sh.vertexShader, '#include <fog_vertex>', `if (!_modCulled) { vec4 _mvB = mvPosition;
      _mvB.xyz += (isPerspectiveMatrix(projectionMatrix) ? normalize(-_mvB.xyz) : vec3(0.0, 0.0, 1.0)) * ${m.toFixed(3)};
      vec4 _cB = projectionMatrix * _mvB; gl_Position.z = _cB.z / _cB.w * gl_Position.w; }
      #include <fog_vertex>`);
  };
  /* Shared customDepthMaterial dengan modFadeV agar bayangan modul 3D ikut mengecil mulus seiring visual saat zoom-out -> NOL ghost shadow / blink! */
  const modFadeDepthMat = patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), 'archD', modFadeV);
  /* Strict monotonic depth & view-bias hierarchy: BRAND (-7/0.072m) > prop (-6/0.060m) > metal (-5.5/0.052m) > win (-4.5/0.042m) > conc cladding (-3.5/0.030m) > REAL_BLDG (+0.6/+4) */
  const matConc = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.84, metalness: 0.02, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -3.5 }), 'archC', sh => {
    modFadeV(sh);
    modBiasV(sh, 0.030);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <color_fragment>', `#include <color_fragment>
      vec2 wuvM = vec2(vWPos.x + vWPos.z, vWPos.y);
      float closeM = smoothstep(1.6, 6.5, uZoom);
      float detM = smoothstep(0.55, 1.55, uPpm);
      vec4 mp1 = texture2D(uWallPBR, wuvM * 0.24);
      vec4 mp2 = texture2D(uWallPBR, wuvM * 1.35);
      float mAO = mix(0.78, 1.0, 1.0 - exp(-max(vWPos.y, 0.0) / 4.2)) * mix(1.0, mp1.b * 0.65 + mp2.b * 0.35, (0.35 + 0.45 * closeM) * detM);
      float mGrime = smoothstep(0.55, 0.9, fbm(wuvM * 0.14)) * 0.14 * detM;
      float mBump = mp1.r * 0.5 + mp2.g * (0.25 + 0.45 * closeM);
      float mR = mix(mp1.a, mp2.a, 0.45 * closeM);
      diffuseColor.rgb *= 0.94 * mAO * (1.0 - mGrime) * (1.0 - 0.22 * wetAt(vWPos.xz));`);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { float bkM = 0.040 * (0.35 + 0.65 * closeM) * smoothstep(0.65, 1.65, uZoom) * (1.0 - smoothstep(0.04, 0.22, fwidth(wuvM.x)));
        vec2 dBM = clamp(vec2(dFdx(mBump), dFdy(mBump)), vec2(-0.16), vec2(0.16));
        normal = bumpN(-vViewPosition, normal, dBM * bkM * 14.0, faceDirection); }`);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      float _farC = 1.0 - smoothstep(0.45, 1.45, uPpm);
      roughnessFactor = mix(mix(0.76, 0.94, mR), 0.22, wetAt(vWPos.xz) * 0.74);
      roughnessFactor = mix(roughnessFactor, max(roughnessFactor, 0.86), _farC * 0.72);`);
  });
  const matMetal = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.46, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -5.5 }), 'archM', sh => {
    modFadeV(sh);
    modBiasV(sh, 0.052);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <color_fragment>', `#include <color_fragment>
      vec2 wuvM = vec2(vWPos.x + vWPos.z, vWPos.y);
      float closeM = smoothstep(1.6, 6.5, uZoom);
      float detM = smoothstep(0.55, 1.55, uPpm);
      vec4 mp1 = texture2D(uWallPBR, wuvM * 0.55);
      float mBump = mp1.g * (0.25 + 0.45 * closeM);
      float mWeath = smoothstep(0.58, 0.88, fbm(vWPos.xz * 0.35 + vWPos.y * 0.2)) * detM;
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.78, 0.60, 0.48), mWeath * 0.22) * mix(1.0, 0.92 + 0.10 * mp1.b, detM) * (1.0 - 0.16 * wetAt(vWPos.xz));`);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { float bkM = 0.038 * (0.35 + 0.65 * closeM) * smoothstep(0.75, 1.75, uZoom) * (1.0 - smoothstep(0.04, 0.22, fwidth(wuvM.x)));
        vec2 dBM = clamp(vec2(dFdx(mBump), dFdy(mBump)), vec2(-0.16), vec2(0.16));
        normal = bumpN(-vViewPosition, normal, dBM * bkM * 16.0, faceDirection); }`);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      float _farM = 1.0 - smoothstep(0.45, 1.45, uPpm);
      roughnessFactor = mix(mix(0.32, 0.58, mp1.a) + mWeath * 0.20, 0.16, wetAt(vWPos.xz) * 0.70);
      roughnessFactor = mix(roughnessFactor, max(roughnessFactor, 0.58), _farM * 0.78);`);
  });
  /* Window sits physically in front of Ruko cladding (o=0.23 > 0.19) with matching monotonic bias (0.042m > matConc 0.030m) */
  const matWin = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.08, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -4.5 }), 'archW', sh => {
    modFadeV(sh);
    modBiasV(sh, 0.042);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <color_fragment>', `#include <color_fragment>
      float isG = 1.0 - smoothstep(0.004, 0.015, diffuseColor.r);
      vec2 wId = floor(vec2((vWPos.x + vWPos.z) * 0.55, vWPos.y * 0.35));
      /* [FIX FLICKER HITAM] warna instance (kusen) dipulihkan dari warna verteks kaca (0.02,0.04,0.08) atau putih kusen */
      vec3 _mInst = isG > 0.5 ? clamp(diffuseColor.rgb / vec3(0.02, 0.04, 0.08), 0.0, 1.0) : diffuseColor.rgb;
      if (isG > 0.5) diffuseColor.rgb = vec3(0.028, 0.046, 0.072);
      else diffuseColor.rgb *= 0.92 + 0.12 * texture2D(uWallPBR, vec2(vWPos.x + vWPos.z, vWPos.y) * 0.8).b;
      /* NYQUIST GEOMETRI: mullion 4 cm & sill 6 cm jauh di bawah 1 px saat zoom out -> pola kaca hitam / kusen putih bergantian per piksel
         (TAA tak bisa menstabilkan geometri sub-piksel). Saat jejak piksel (m/px) melebihi detail kusen, kaca & kusen menyatu mulus ke warna
         rata-rata bobot luasnya (≈78% kaca, 22% kusen), termasuk kilap & nyala malam -> tak ada lagi kedip, tampilan dekat tidak berubah. */
      float _mFw = max(length(dFdx(vWPos)), length(dFdy(vWPos)));
      float _mAA = smoothstep(0.025, 0.14, _mFw);
      diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.028, 0.046, 0.072), _mInst * 0.92, 0.22), _mAA);
      isG = mix(isG, 0.78, _mAA);`);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      float _farW = 1.0 - smoothstep(0.60, 1.55, uPpm);
      roughnessFactor = mix(mix(0.56, 0.22, wetAt(vWPos.xz) * 0.65), mix(0.08, 0.42, _farW), isG);`);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
      metalnessFactor = mix(0.06, 0.10, isG);`);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <lights_fragment_maps>', `#include <lights_fragment_maps>
      #if defined( RE_IndirectSpecular )
      { float _ndvW = clamp(dot(geometryNormal, geometryViewDir), 0.0, 1.0);
        float _frW = 0.10 + 0.90 * pow(1.0 - _ndvW, 3.0);
        float _zW = smoothstep(0.45, 1.15, uZoom);
        radiance *= clamp(1.0 + isG * (0.30 + 0.85 * _frW) * (0.28 + 0.72 * _zW), 1.0, 1.85); }
      #endif`);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      float wLit = mix(step(0.42, hash12(wId * 3.17 + 1.3)), 0.48, _mAA);
      vec3 wGlow = mix(mix(vec3(1.0, 0.72, 0.40), vec3(0.82, 0.92, 1.0), step(0.75, hash12(wId * 7.1))), vec3(0.96, 0.78, 0.50), _mAA * 0.7);
      totalEmissiveRadiance += isG * mix(vec3(0.018, 0.022, 0.028), wGlow * 1.45 * wLit, uNight);`);
  });
  const matProp = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.84, metalness: 0.02, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -6 }), 'archP', sh => {
    modFadeV(sh);
    modBiasV(sh, 0.060);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      roughnessFactor = mix(roughnessFactor, max(roughnessFactor, 0.86), (1.0 - smoothstep(0.45, 1.35, uPpm)) * 0.75);`);
  });
  const MAT_OF = { box: matConc, medBox: matConc, thinBox: matConc, rbox: matConc, medRbox: matConc, heli: matProp, col: matConc, medCol: matConc, thinCol: matConc, balc: matConc, corn: matConc, frame: matConc,
    ac: matMetal, awn: matMetal, roll: matMetal, grille: matMetal, blade: matMetal, dish: matMetal, stand: matMetal, tank: matMetal,
    win: matWin, pot: matProp, cloth: matProp };
  /* Axis-aware facade strip classification (sx = along wall, sy = height, sz = outward depth):
     Wide cladding walls, porte-cocheres, and macro crowns stay permanent (minZ=0); thin/med mullions, bands, fins, and luifels retract cleanly into the wall! */
  if (I.box) {
    const keep = [], med = [], thin = [];
    for (const q of I.box) {
      const sx = q[4], sy = q[5], sz = q[6];
      const isMacro = (sx >= 1.6 && sy >= 1.6) || (sx >= 2.6 && sz >= 1.85) || (sx >= 2.4 && sy >= 0.72 && sz >= 0.55);
      if (isMacro) { keep.push(q); continue; }
      const faceMin = Math.min(sx, sy);
      if (faceMin < 0.16 || sz < 0.14 || (sx < 0.28 && sz < 0.50) || (sy < 0.17 && sz < 0.55)) thin.push(q);
      else med.push(q);
    }
    I.box = keep;
    if (med.length) I.medBox = (I.medBox || []).concat(med);
    if (thin.length) I.thinBox = (I.thinBox || []).concat(thin);
  }
  if (I.col) {
    const keep = [], med = [], thin = [];
    for (const q of I.col) {
      const d = Math.min(q[4], q[6]);
      if (d < 0.26) thin.push(q);
      else if (d < 0.68) med.push(q);
      else keep.push(q);
    }
    I.col = keep;
    if (med.length) I.medCol = (I.medCol || []).concat(med);
    if (thin.length) I.thinCol = (I.thinCol || []).concat(thin);
  }
  if (I.rbox) {
    const keep = [], med = [];
    for (const q of I.rbox) (Math.max(q[4], q[6]) < 2.25 ? med : keep).push(q);
    I.rbox = keep;
    if (med.length) I.medRbox = (I.medRbox || []).concat(med);
  }
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), Pv = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
  for (const u in I) { const [minZ, cell0, cast, layer] = LODC[u], cell = cell0 === 420 ? 420 : 840, byC = new Map(), um = MAT_OF[u] || matConc;
    for (const q of I[u]) { const k = Math.floor(q[0] / cell) + ',' + Math.floor(q[2] / cell); if (!byC.has(k)) byC.set(k, []); byC.get(k).push(q); }
    for (const [k, part] of byC) { const im = new THREE.InstancedMesh(UG[u], um, part.length);
      part.forEach((q, i) => { Q.setFromAxisAngle(Y, q[3]); M.compose(Pv.set(q[0], q[1], q[2]), Q, S.set(q[4], q[5], q[6])); im.setMatrixAt(i, M); im.setColorAt(i, C.setRGB(q[7], q[8], q[9], THREE.SRGBColorSpace)); });
      const [ix, iz] = k.split(',').map(Number); im.castShadow = cast; im.receiveShadow = true; im.layers.set(layer); im.computeBoundingSphere();
      /* [UNIFIED SHADOW CONSISTENCY] Struktur makro (rbox, col, tank, box, heli) SELALU aktif & castShadow di semua skala.
         Modul 3D fasad (corn, balc, awn, blade, stand, ac) memakai modFadeDepthMat -> bayangan ikut menyusut mulus 1:1 dengan geometri sebelum dimatikan di minZ (NOL blink/pop bayangan!). */
      if (!MACRO_MOD.has(u) && cast) im.customDepthMaterial = modFadeDepthMat;
      const castZ = MACRO_MOD.has(u) ? 0 : minZ;
      im.userData = { minZ, c: [(ix + 0.5) * cell, (iz + 0.5) * cell], cell, unit: u, cast, bldgMod: LIST === ctx.MODB, castZ, closeCast: false }; scene.add(im); MODS.push(im); } }
  /* antena menara >120 m + lampu suar penerbangan merah (berkedip ±1 Hz malam) */
  if (MAST.length) { const mg2 = mergeGeometries([colorize(new THREE.CylinderGeometry(0.25, 0.45, 1, 6).translate(0, 0.5, 0).toNonIndexed(), () => [0.75, 0.76, 0.78])]);
    const mm = new THREE.InstancedMesh(mg2, patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.6 }), 'mast'), MAST.length);
    const bl = new THREE.InstancedMesh(new THREE.SphereGeometry(0.55, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff2a1a, toneMapped: false }), MAST.length);
    MAST.forEach(([x, y, z, h], i) => { mm.setMatrixAt(i, M.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(1, h, 1))); bl.setMatrixAt(i, M.makeTranslation(x, y + h + 0.3, z)); });
    mm.castShadow = mm.receiveShadow = true; mm.computeBoundingSphere(); bl.computeBoundingSphere(); scene.add(mm, bl); BEACON.m = bl; }
  /* 1-DRAW-CALL 2048x1536 (4x3 exact 512x512 cells + 16px gutter pad) ATLAS PAPAN BRAND RUKO JAKARTA 2026 */
  if (BRAND_SIGNS.length) {
    const cv = document.createElement('canvas'); cv.width = 2048; cv.height = 1536;
    const c = cv.getContext('2d'), cw0 = 512, ch0 = 512, padB = 16;
    const drawCell = (idx, fn) => {
      const col = idx % 4, row = Math.floor(idx / 4);
      const x0 = col * cw0, y0 = row * ch0;
      c.save(); c.beginPath(); c.rect(x0, y0, cw0, ch0); c.clip(); c.translate(x0, y0);
      fn(cw0, ch0);
      c.restore();
      /* Edge bleed copy into outer pad strip so high mip levels stay locked inside each brand's palette */
      c.save();
      c.drawImage(cv, x0 + padB, y0 + padB, cw0 - padB * 2, 2, x0, y0, cw0, padB);
      c.drawImage(cv, x0 + padB, y0 + ch0 - padB - 2, cw0 - padB * 2, 2, x0, y0 + ch0 - padB, cw0, padB);
      c.restore();
    };
    const txt = (s, x, y, font, col, align = 'center') => { c.fillStyle = col; c.font = font; c.textAlign = align; c.textBaseline = 'middle'; c.fillText(s, x, y); };
    // 0: Indomaret
    drawCell(0, (w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); c.fillStyle = '#0f56b8'; c.fillRect(0, 0, w, h * 0.16); c.fillStyle = '#f5c71a'; c.fillRect(0, h * 0.16, w, h * 0.10); c.fillStyle = '#d92323'; c.fillRect(0, h * 0.84, w, h * 0.16); txt('Indomaret', w * 0.5, h * 0.55, '900 84px sans-serif', '#0f56b8'); });
    // 1: Alfamart
    drawCell(1, (w, h) => { c.fillStyle = '#d91e24'; c.fillRect(0, 0, w, h); c.fillStyle = '#f7cb15'; c.fillRect(0, h * 0.76, w, h * 0.11); c.fillStyle = '#0f4fa8'; c.fillRect(0, h * 0.87, w, h * 0.13); txt('Alfamart', w * 0.5, h * 0.42, '900 92px sans-serif', '#ffffff'); });
    // 2: Alfamidi
    drawCell(2, (w, h) => { c.fillStyle = '#c8161d'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffffff'; c.fillRect(0, h * 0.72, w, h * 0.12); c.fillStyle = '#f4c41c'; c.fillRect(0, h * 0.84, w, h * 0.16); txt('Alfamidi', w * 0.5, h * 0.40, '900 90px sans-serif', '#ffffff'); });
    // 3: Kopi Kenangan
    drawCell(3, (w, h) => { c.fillStyle = '#18181b'; c.fillRect(0, 0, w, h); c.fillStyle = '#e5a938'; c.fillRect(0, h * 0.86, w, h * 0.14); c.fillStyle = '#d9262e'; c.beginPath(); c.arc(w * 0.14, h * 0.44, 34, 0, Math.PI * 2); c.fill(); txt('♥', w * 0.14, h * 0.47, '900 42px sans-serif', '#ffffff'); txt('KOPI KENANGAN', w * 0.56, h * 0.46, '800 46px sans-serif', '#ffffff'); });
    // 4: Janji Jiwa
    drawCell(4, (w, h) => { c.fillStyle = '#1e1a18'; c.fillRect(0, 0, w, h); c.strokeStyle = '#d8b25a'; c.lineWidth = 8; c.strokeRect(18, 18, w - 36, h - 36); txt('KOPI JANJI JIWA', w * 0.5, h * 0.42, '800 48px Georgia, serif', '#f2d388'); txt('JIWA TOAST', w * 0.5, h * 0.72, '700 30px sans-serif', '#d6c8b4'); });
    // 5: Mixue
    drawCell(5, (w, h) => { c.fillStyle = '#e61c24'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(w * 0.17, h * 0.50, 56, 0, Math.PI * 2); c.fill(); txt('⛄', w * 0.17, h * 0.54, '700 66px sans-serif', '#e61c24'); txt('MIXUE', w * 0.60, h * 0.44, '900 84px sans-serif', '#ffffff'); txt('ICE CREAM & TEA', w * 0.60, h * 0.76, '700 26px sans-serif', '#ffe6e6'); });
    // 6: Fore Coffee
    drawCell(6, (w, h) => { c.fillStyle = '#0e5232'; c.fillRect(0, 0, w, h); txt('fore', w * 0.5, h * 0.42, '900 112px Georgia, serif', '#ffffff'); txt('C O F F E E', w * 0.5, h * 0.78, '700 32px sans-serif', '#c9ebd9'); });
    // 7: Lawson
    drawCell(7, (w, h) => { c.fillStyle = '#0e4c9c'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffffff'; c.fillRect(0, h * 0.74, w, h * 0.12); c.fillStyle = '#e02840'; c.fillRect(0, h * 0.86, w, h * 0.14); txt('LAWSON', w * 0.5, h * 0.42, '900 88px sans-serif', '#ffffff'); });
    // 8: FamilyMart
    drawCell(8, (w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); c.fillStyle = '#149448'; c.fillRect(0, 0, w, h * 0.20); c.fillStyle = '#1282cc'; c.fillRect(0, h * 0.80, w, h * 0.20); txt('FamilyMart', w * 0.5, h * 0.52, '900 76px sans-serif', '#1282cc'); });
    // 9: Apotek K-24
    drawCell(9, (w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); c.fillStyle = '#188e42'; c.fillRect(0, 0, w, h * 0.16); c.fillRect(0, h * 0.84, w, h * 0.16); c.fillRect(w * 0.08, h * 0.42, 68, 22); c.fillRect(w * 0.08 + 23, h * 0.42 - 23, 22, 68); txt('APOTEK K-24', w * 0.58, h * 0.52, '900 54px sans-serif', '#188e42'); });
    // 10: Holland Bakery
    drawCell(10, (w, h) => { c.fillStyle = '#163a78'; c.fillRect(0, 0, w, h); c.strokeStyle = '#e8b93a'; c.lineWidth = 10; c.strokeRect(14, 14, w - 28, h - 28); txt('Holland Bakery', w * 0.5, h * 0.52, '800 58px Georgia, serif', '#f5cf58'); });
    // 11: JNE Express
    drawCell(11, (w, h) => { c.fillStyle = '#104494'; c.fillRect(0, 0, w, h); c.fillStyle = '#d92228'; c.fillRect(0, h * 0.78, w, h * 0.22); txt('JNE', w * 0.30, h * 0.44, '900 96px sans-serif', '#ffffff'); txt('EXPRESS', w * 0.70, h * 0.46, '800 44px sans-serif', '#f5c71a'); });

    const bTex = new THREE.CanvasTexture(cv);
    bTex.colorSpace = THREE.SRGBColorSpace;
    bTex.anisotropy = Math.min(16, renderer.capabilities.getMaxAnisotropy());
    const bGeo = new THREE.PlaneGeometry(1, 1);
    const bCell = new Float32Array(BRAND_SIGNS.length * 2);
    for (let i = 0; i < BRAND_SIGNS.length; i++) {
      const idx = BRAND_SIGNS[i][6];
      bCell[i * 2] = idx % 4;
      bCell[i * 2 + 1] = 2 - Math.floor(idx / 4);
    }
    bGeo.setAttribute('aBrandCell', new THREE.InstancedBufferAttribute(bCell, 2));
    const bMat = patch(new THREE.MeshStandardMaterial({ map: bTex, roughness: 0.32, metalness: 0.06, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -7 }), 'jktBrandSign', sh => {
      sh.vertexShader = rep(sh.vertexShader, '#include <common>', '#include <common>\nattribute vec2 aBrandCell;');
      sh.vertexShader = rep(sh.vertexShader, '#include <begin_vertex>', `#include <begin_vertex>
        float _bf = smoothstep(0.62, 1.12, uPpm);
        bool _modCulled = (_bf < 0.03);
        if (_modCulled) transformed = vec3(0.0);
        else transformed.xy *= _bf;`);
      sh.vertexShader = rep(sh.vertexShader, '#include <logdepthbuf_vertex>', `if (_modCulled) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }
        #include <logdepthbuf_vertex>`);
      modBiasV(sh, 0.072);
      sh.vertexShader = rep(sh.vertexShader, '#include <uv_vertex>', `#include <uv_vertex>
        #ifdef USE_MAP
        vMapUv = vec2((0.045 + vMapUv.x * 0.91 + aBrandCell.x) * 0.25, (0.045 + vMapUv.y * 0.91 + aBrandCell.y) * 0.33333333);
        #endif`);
      sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += diffuseColor.rgb * mix(0.14, 1.55, smoothstep(0.06, 0.72, uNight));`);
    });
    const bMesh = new THREE.InstancedMesh(bGeo, bMat, BRAND_SIGNS.length);
    BRAND_SIGNS.forEach(([x, y, z, ang, sw, sh2], i) => {
      Q.setFromAxisAngle(Y, ang);
      M.compose(Pv.set(x, y, z), Q, S.set(sw, sh2, 1));
      bMesh.setMatrixAt(i, M);
    });
    bMesh.computeBoundingSphere(); bMesh.castShadow = false; bMesh.receiveShadow = true;
    scene.add(bMesh);
    window.__brandSigns = bMesh;
  }
  MODS.counts = Object.fromEntries(Object.entries(I).map(([k, v]) => [k, v.length])); }

/* pecah InstancedMesh statis se-kota menjadi per petak, supaya frustum culling bekerja. Mengembalikan daftar mesh pengganti */
function chunkInstanced(im, cell = 840) { const g = new Map(), m = new THREE.Matrix4(), p = new THREE.Vector3(), c = new THREE.Color();
  for (let i = 0; i < im.count; i++) { im.getMatrixAt(i, m); p.setFromMatrixPosition(m); const k = Math.floor(p.x / cell) + ',' + Math.floor(p.z / cell); if (!g.has(k)) g.set(k, []); g.get(k).push(i); }
  const out = []; for (const ids of g.values()) { const n = new THREE.InstancedMesh(im.geometry, im.material, ids.length);
    ids.forEach((i, j) => { im.getMatrixAt(i, m); n.setMatrixAt(j, m); if (im.instanceColor) { im.getColorAt(i, c); n.setColorAt(j, c); } });
    n.castShadow = im.castShadow; n.receiveShadow = im.receiveShadow; n.layers.mask = im.layers.mask; n.customDepthMaterial = im.customDepthMaterial; n.computeBoundingSphere(); scene.add(n); out.push(n); }
  scene.remove(im); return out; }
/* builder geometri prosedural */
class GB {
  constructor() { this.p = []; this.n = []; this.uv = []; this.t = []; this.i = []; this.f = []; this.m = []; this.meta = [0, 0, -1, 0]; }
  v(x, y, z, n, u, w, t, info, fl) { this.p.push(x, y, z); this.n.push(...n); this.uv.push(u, w); this.t.push(...t); this.i.push(...info); this.f.push(fl); this.m.push(...this.meta); }
  walls(ring, y0, y1, info, fl) {
    let per = (info[0] * 37) % 11;
    for (let k = 0; k < ring.length; k++) {
      const a = ring[k], b = ring[(k + 1) % ring.length], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); if (l < 0.05) continue;
      const tx = dx / l, tz = dz / l, n = [tz, 0, -tx], t = [tx, 0, tz];
      const A0 = [a[0], y0, a[1], per, y0], A1 = [a[0], y1, a[1], per, y1], B0 = [b[0], y0, b[1], per + l, y0], B1 = [b[0], y1, b[1], per + l, y1];
      for (const q of [A0, A1, B1, A0, B1, B0]) this.v(q[0], q[1], q[2], n, q[3], q[4], t, info, fl);
      per += l;
    }
  }
  /* dinding parapet miring mulus mengikuti profil jalan jembatan (anti kotak anak tangga!) */
  slopedWall(a, b, ya0, ya1, yb0, yb1, w, info, fl) {
    const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); if (l < 0.05) return;
    const tx = dx / l, tz = dz / l, nx = tz, nz = -tx, hw = w * 0.5, t = [tx, 0, tz];
    const ax1 = a[0] + nx * hw, az1 = a[1] + nz * hw, bx1 = b[0] + nx * hw, bz1 = b[1] + nz * hw;
    const ax2 = a[0] - nx * hw, az2 = a[1] - nz * hw, bx2 = b[0] - nx * hw, bz2 = b[1] - nz * hw;
    const quad4 = (p0, p1, p2, p3, n) => { for (const q of [p0, p1, p2, p0, p2, p3]) this.v(q[0], q[1], q[2], n, q[3], q[4], t, info, fl); };
    quad4([ax1, ya0, az1, 0, ya0], [ax1, ya1, az1, 0, ya1], [bx1, yb1, bz1, l, yb1], [bx1, yb0, bz1, l, yb0], [nx, 0, nz]);
    quad4([bx2, yb0, bz2, 0, yb0], [bx2, yb1, bz2, 0, yb1], [ax2, ya1, az2, l, ya1], [ax2, ya0, az2, l, ya0], [-nx, 0, -nz]);
    quad4([ax1, ya1, az1, 0, 0], [ax2, ya1, az2, 0, w], [bx2, yb1, bz2, l, w], [bx1, yb1, bz1, l, 0], [0, 1, 0]);
  }
  cap(rings, y, info, fl) {
    const c = rings[0].map(p => new THREE.Vector2(p[0], p[1])), holes = rings.slice(1).map(r => r.map(p => new THREE.Vector2(p[0], p[1])));
    const all = c.concat(...holes), tris = THREE.ShapeUtils.triangulateShape(c, holes);
    for (let [a, b, d] of tris) { const A = all[a], Bp = all[b], D = all[d];
      if ((Bp.y - A.y) * (D.x - A.x) - (Bp.x - A.x) * (D.y - A.y) < 0) [b, d] = [d, b];
      for (const k of [a, b, d]) { const P = all[k]; this.v(P.x, y, P.y, [0, 1, 0], P.x, P.y, [1, 0, 0], info, fl); } }
  }
  capDown(rings, y, info, fl) {
    const c = rings[0].map(p => new THREE.Vector2(p[0], p[1])), holes = rings.slice(1).map(r => r.map(p => new THREE.Vector2(p[0], p[1])));
    const all = c.concat(...holes), tris = THREE.ShapeUtils.triangulateShape(c, holes);
    for (let [a, b, d] of tris) { const A = all[a], Bp = all[b], D = all[d];
      if ((Bp.y - A.y) * (D.x - A.x) - (Bp.x - A.x) * (D.y - A.y) < 0) [b, d] = [d, b];
      for (const k of [a, d, b]) { const P = all[k]; this.v(P.x, y, P.y, [0, -1, 0], P.x, P.y, [1, 0, 0], info, fl); } }
  }
  tri(P, info, fl) {
    const v1 = new THREE.Vector3().subVectors(P[1], P[0]), v2 = new THREE.Vector3().subVectors(P[2], P[0]), n = v1.cross(v2);
    if (n.lengthSq() < 1e-10) return;
    n.normalize();
    if (n.y < 0) { P = [P[0], P[2], P[1]]; n.negate(); }
    for (const q of P) this.v(q.x, q.y, q.z, [n.x, n.y, n.z], q.x, q.z, [1, 0, 0], info, fl);
  }
  prism(rings, y0, y1, style, seed, fl) { const info = [seed, style, 0, y1]; rings.forEach(r => this.walls(r, y0, y1, info, fl)); this.cap(rings, y1, [seed, style, 1, y1], fl); }
  pyramid(ring, y, rh, seed, style, fl) { const [cx, cz] = centroid(ring), ap = new THREE.Vector3(cx, y + rh, cz), info = [seed, style, 2, y + rh];
    for (let k = 0; k < ring.length; k++) { const a = ring[k], b = ring[(k + 1) % ring.length]; this.tri([new THREE.Vector3(a[0], y, a[1]), new THREE.Vector3(b[0], y, b[1]), ap], info, fl); } }
  /* atap perisai untuk poligon apa pun (L, T, tak beraturan): ring teritis = footprint digeser keluar ov, ring bubungan = footprint diinset d
     (mendekati straight skeleton selama d < setengah lebar tersempit; divalidasi: titik di dalam, arah tiap tepi tidak terbalik, luas > 0,6 m²).
     Bidang miring per tepi + tutup bubungan datar sempit. Dulu poligon non-persegi = kerucut ke satu titik */
  insetRoof(ring, y, rise, ov, seed, style, fl) { const off = (rg, d) => { const n = rg.length; return rg.map((p, i) => { const a = rg[(i - 1 + n) % n], b = rg[(i + 1) % n], l1 = Math.hypot(p[0] - a[0], p[1] - a[1]) || 1, l2 = Math.hypot(b[0] - p[0], b[1] - p[1]) || 1;
      const n1 = [(p[1] - a[1]) / l1, -(p[0] - a[0]) / l1], n2 = [(b[1] - p[1]) / l2, -(b[0] - p[0]) / l2]; let m = [n1[0] + n2[0], n1[1] + n2[1]]; const ml = Math.hypot(...m) || 1; m = [m[0] / ml, m[1] / ml];
      const k = d / Math.max(0.45, m[0] * n1[0] + m[1] * n1[1]); return [p[0] - m[0] * k, p[1] - m[1] * k]; }); };
    const A = Math.abs(areaR(ring)); let inner = null, d = Math.min(4.5, Math.sqrt(A) * 0.3);
    for (let t = 0; t < 5 && !inner; t++, d *= 0.72) { const q = off(ring, d); if (!q.every(p => inRing(p[0], p[1], ring))) continue; let okD = true;
      for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length], c = q[i], e = q[(i + 1) % ring.length]; if ((b[0] - a[0]) * (e[0] - c[0]) + (b[1] - a[1]) * (e[1] - c[1]) <= 0) { okD = false; break; } }
      if (okD && Math.abs(areaR(q)) > 0.6) inner = q; }
    if (!inner) return false; d /= 0.72;
    const outer = off(ring, -ov), yr = y + rise, ye = y - rise * ov / Math.max(0.5, d), info = [seed, style, 2, yr], V = (p, h) => new THREE.Vector3(p[0], h, p[1]);
    for (let k = 0; k < ring.length; k++) { const k2 = (k + 1) % ring.length, A0 = V(outer[k], ye), B0 = V(outer[k2], ye), A1 = V(inner[k], yr), B1 = V(inner[k2], yr);
      this.tri([A0, B0, B1], info, fl); this.tri([A0, B1, A1], info, fl); }
    this.cap([inner], yr, info, fl); return true; }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('aUvW', new THREE.Float32BufferAttribute(this.uv, 2)); g.setAttribute('aTan', new THREE.Float32BufferAttribute(this.t, 3));
    g.setAttribute('aInfo', new THREE.Float32BufferAttribute(this.i, 4)); g.setAttribute('aFloor', new THREE.Float32BufferAttribute(this.f, 1));
    g.setAttribute('aMeta', new THREE.Float32BufferAttribute(this.m, 4)); ctx.sanitizeGeometry(g); g.computeBoundingSphere(); return g;
  }
}

  Object.assign(ctx, {
    BEACON, GB, MODS, buildModules, chunkInstanced
  });
}
