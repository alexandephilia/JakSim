import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

export async function initStreetFurniture(ctx) {
  const {
    ARCH, ATLAS_N, BUS_E, Buckets, CELL, DRIVE, DX, GPU, HALTE_OSM, ISTANA_BOUND, JPO_CLEAR, LENGGANG, MA_BOUND, MODB, MODS, OCC, PIERS, PL, Qd, R, RAILPL, REC, ROADCLS, ROADS, SD, SIDEWALK, SIGNALS, SIGP, SW, SX0, SZ0, T3, TOMANG_UP_BUSWAY_ID, TOMANG_UP_GORE_ID, TREES, areaR, centroid, chunkInstanced, chunkKey, colorize, fillAttr, groundMat, hj, inRing, leafAtlas, loaderSet, nearParallelFly3D, orient, patch, pts2, rep, rr, scene, setMeta, sigState, tick0
  } = ctx;
const RSH = new Map(), RSC = 24, rsk = (x, z) => Math.floor(x / RSC) + ',' + Math.floor(z / RSC);
const KERBC = new Set([...DRIVE, 'service', 'living_street']);
ROADS.forEach((rd, ri) => { if (!KERBC.has(rd.r.c) || (rd.y0 < 0.16 && rd.r.c === 'service')) return; const p = rd.pl.p;
  for (let i = 0; i < p.length - 1; i++) { const [ax, az] = p[i], [bx, bz] = p[i + 1], seg = [ax, az, bx, bz, rd.r.w / 2, ri, rd.y0 + (rd.r.y || 0)];
    const x0 = Math.min(ax, bx) - rd.r.w, x1 = Math.max(ax, bx) + rd.r.w, z0 = Math.min(az, bz) - rd.r.w, z1 = Math.max(az, bz) + rd.r.w;
    for (let cx = Math.floor(x0 / RSC); cx <= Math.floor(x1 / RSC); cx++) for (let cz = Math.floor(z0 / RSC); cz <= Math.floor(z1 / RSC); cz++) { const k = cx + ',' + cz; if (!RSH.has(k)) RSH.set(k, []); RSH.get(k).push(seg); } } });
function roadNear(x, z, skip, pad = 0.8, maxY = 1) { for (const s of RSH.get(rsk(x, z)) || []) { if (s[5] === skip || s[6] > maxY) continue; const dx = s[2] - s[0], dz = s[3] - s[1], l2 = dx * dx + dz * dz || 1;
  const u = Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / l2)); if (Math.hypot(s[0] + dx * u - x, s[1] + dz * u - z) < s[4] + pad) return s; } return null; }
/* kepala lampu lalu lintas (diposisikan SETELAH roadNear -> geser otomatis keluar dari aspal ke sudut trotoar terdekat & bebas Bundaran Kolong Simpang Susun Tomang!) */
const sigMesh = new THREE.InstancedMesh(mergeGeometries([new THREE.CylinderGeometry(0.1, 0.1, 5.4, 5).translate(0, 2.7, 0), new THREE.BoxGeometry(0.5, 1.2, 0.5).translate(0, 5.6, 0)].map(g => { g.deleteAttribute('uv'); return g.toNonIndexed(); })),
  patch(new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.5 }), 'sig', sh => { sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
    #ifdef USE_INSTANCING_COLOR
    totalEmissiveRadiance += step(5.0, vWPos.y) * vColor * (1.2 + 3.0*uNight);
    #endif`); }), Math.max(1, SIGP.length));
const SIGPOLE = [];
for (const [x0, z0] of SIGP) {
  /* Bebaskan total bundaran & Pulau Rambu Tol Kolong Simpang Susun Tomang (-3485, -456) radius 52 m dari tiang lampu merah nyasar di jalan! */
  if (Math.hypot(x0 + 3485, z0 + 456) < 52) continue;
  let px = x0, pz = z0, ok = !roadNear(px, pz, -1, -0.15);
  if (!ok) {
    /* Node OSM traffic_signals selalu di tengah aspal -> dorong keluar ke tepi trotoar/sudut simpang terdekat yang 100% aman dari lajur kendaraan */
    outerSig: for (const rad of [4.2, 6.8, 9.5, 12.2]) {
      for (let k = 0; k < 8; k++) {
        const a = k * Math.PI * 0.25 + 0.39, cx = x0 + Math.cos(a) * rad, cz = z0 + Math.sin(a) * rad;
        if (Math.hypot(cx + 3485, cz + 456) < 52) continue;
        if (!roadNear(cx, cz, -1, 0.25)) {
          const ed2 = window.__elevDeckAt?.(cx, cz, 3.0);
          if (!(ed2 && ed2.deckY < 7.2)) { px = cx; pz = cz; ok = true; break outerSig; }
        }
      }
    }
  } else {
    const ed = window.__elevDeckAt?.(px, pz, 3.0);
    if (ed && ed.deckY < 7.2) ok = false;
  }
  if (!ok) continue;
  let best = null, bd = 1e9;
  for (const s of SIGNALS) { const d = Math.hypot(s.x - px, s.z - pz); if (d < bd) { bd = d; best = s; } }
  SIGPOLE.push({ x: px, z: pz, s: bd < 42 ? best : null });
}
sigMesh.count = 0;
{ const M = new THREE.Matrix4(); SIGPOLE.forEach((p, k) => { M.makeTranslation(p.x, 0.3, p.z); sigMesh.setMatrixAt(k, M); sigMesh.setColorAt(k, new THREE.Color(1, 0, 0)); }); sigMesh.count = SIGPOLE.length; }
sigMesh.castShadow = sigMesh.receiveShadow = true; sigMesh.computeBoundingSphere(); scene.add(sigMesh);
function updateSignals() { const c = new THREE.Color(); SIGPOLE.forEach((p, k) => { const st = p.s ? sigState(p.s.sig, k % 2) : 'y'; sigMesh.setColorAt(k, c.setRGB(st === 'g' ? 0.1 : 1, st === 'g' ? 1 : st === 'y' ? 0.6 : 0.05, st === 'g' ? 0.35 : 0.02)); }); if (sigMesh.instanceColor) sigMesh.instanceColor.needsUpdate = true; }

/* ---------- kerb: bibir beton di tepi jalan, terputus otomatis di simpang & jalan akses (titik sampel yang jatuh di badan jalan lain dibuang).
   Dicat hitam-putih 8 m sebelum putus (kebiasaan kerb simpang di Jakarta) ---------- */
loaderSet('Kerb & halte…', 0.74); await tick0();
{ const Bk = new Buckets(), ST = 2.4;
  ROADS.forEach((rd, ri) => { const r = rd.r, cls = (ROADCLS[r.c] || [0, 0])[1]; if (!DRIVE.has(r.c) || r.y || cls < 2) return;
    for (const sd of [1, -1]) { const pts = []; for (let s = 0; s <= rd.pl.L + 0.01; s += Math.min(ST, rd.pl.L)) { const [x, z, tx, tz] = rd.pl.at(s), nx = tz * sd, nz = -tx * sd, o = r.w / 2 + 0.12;
        const px = x + nx * o, pz = z + nz * o; pts.push(roadNear(px, pz, ri) ? null : [px, pz, nx, nz, s]); }
      let run = []; const flush = () => { if (run.length >= 2) { const P = [], UV = [], I = [], RD = []; const yb = 0.1, yt = rd.y0 + 0.13, L0 = run[0][4], L1 = run[run.length - 1][4];
          run.forEach(([x, z, nx, nz, s], k) => { const ix = x - nx * 0.13, iz = z - nz * 0.13, ox = x + nx * 0.13, oz = z + nz * 0.13, paint = (s - L0 < 8 || L1 - s < 8) ? 1 : 0;
            for (const v of [[ix, yb, iz], [ix, yt, iz], [ix, yt, iz], [ox, yt, oz], [ox, yt, oz], [ox, yb, oz]]) { P.push(...v); UV.push(s, 0); RD.push(0.26, 1, paint); }
            if (k) { const b = (k - 1) * 6, c = k * 6; for (const f of [0, 2, 4]) I.push(b + f, c + f, b + f + 1, b + f + 1, c + f, c + f + 1); } });
          const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
          g.setAttribute('aUvW', new THREE.Float32BufferAttribute(UV, 2)); g.setAttribute('aRoad', new THREE.Float32BufferAttribute(RD, 3)); fillAttr(g, 'aRoad2', 2, [0, 0]); setMeta(g, -1);
          Bk.add(chunkKey(run[0][0], run[0][1]), g); } run = []; };
      for (const q of pts) { if (q) run.push(q); else flush(); } flush(); } });
  Bk.flush(groundMat(12, { side: THREE.DoubleSide })); }

// halte: diikat ke ruas busway terdekat, bus berhenti 7 detik
const STOPS = [];
for (const [x2, z2, n] of (DX.stop?.d || [])) { const x = x2 * Qd, z = z2 * Qd; let best = null, bd = 16, bs = 0;
  for (const e of BUS_E.length ? BUS_E : []) { const p = e.pl.p; for (let i = 0; i < p.length - 1; i++) { const ax = p[i][0], az = p[i][1], dx = p[i + 1][0] - ax, dz = p[i + 1][1] - az, l2 = dx * dx + dz * dz || 1; let t = ((x - ax) * dx + (z - az) * dz) / l2; t = Math.max(0, Math.min(1, t));
    const d = Math.hypot(ax + dx * t - x, az + dz * t - z); if (d < bd) { bd = d; best = e; bs = e.pl.c[i] + Math.sqrt(l2) * t; } } }
  if (best) (best.stops ||= []).push(bs);
  STOPS.push({ x, z, n, e: best }); }

/* ---------- halte: TJ (titik OSM dalam 16 m dari busway) = peron tinggi ±1 m, kaca, atap ber-list biru, garis taktil kuning, JPO;
   halte Bundaran HI, Sarinah, Tosari, Dukuh Atas = dua lantai, tanpa JPO (sumber: dibangun ulang 2 lantai; JPO diganti penyeberangan sebidang).
   Halte biasa = shelter kecil di tepi jalan. Posisi persis dari OSM; bentuk & panjang JPO = interpretasi ---------- */
const HSTAND = [];
{ const HG = [], GG = []; const HM = new THREE.Matrix4(), HQ = new THREE.Quaternion(), HE = new THREE.Euler(), HP = new THREE.Vector3(), HS = new THREE.Vector3(1, 1, 1);
  const box = (arr, w, h, d, lx, ly, lz, fr, col, rx = 0) => { const g = new THREE.BoxGeometry(w, h, d); g.deleteAttribute('uv'); if (rx) g.rotateZ(rx); g.translate(lx, ly, lz); g.applyMatrix4(fr); colorize(g, () => col); arr.push(g.toNonIndexed()); };
  const CON = [0.6, 0.6, 0.58], DKG = [0.24, 0.26, 0.29], WH = [0.9, 0.9, 0.88], BLU = [0.07, 0.27, 0.62], YEL = [0.88, 0.72, 0.12], GLC = [0.55, 0.7, 0.76];
  const BIG = /Bundaran HI|Sarinah|Tosari|Dukuh Atas/i;
  /* halte OSM sering menimpa lajur: Monas tepi barat ±2 m di atas busway, Tosari 96 m², Kebon Sirih Arah Selatan seluruhnya di badan Jl. Thamrin.
     Tepi diresampel tiap 1,5 m, titik yang jatuh di lajur (busway/jalan, bukan layang) didorong tegak lurus ke tepi lajur + 0,25 m, titik segaris dibuang.
     Sisa < 60 % luas asli → footprint asli dipertahankan */
  { const CLR = 0.25, segsAt = (x, z) => { const o = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const s of RSH.get((Math.floor(x / RSC) + a) + ',' + (Math.floor(z / RSC) + b)) || []) if (s[6] <= 1 && DRIVE.has(ROADS[s[5]].r.c)) o.push(s); return o; };
    const LOG = []; for (let i = HALTE_OSM.length - 1; i >= 0; i--) { const h = HALTE_OSM[i], src = h.rings[0], A0 = Math.abs(areaR(src)); let P = [];
      for (let k = 0; k < src.length; k++) { const a = src[k], b = src[(k + 1) % src.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.5)); for (let q = 0; q < n; q++) P.push([a[0] + (b[0] - a[0]) * q / n, a[1] + (b[1] - a[1]) * q / n]); }
      let moved = 0; P = P.map(([x, z]) => { for (let it = 0; it < 4; it++) { let hit = false; for (const s of segsAt(x, z)) { const dx = s[2] - s[0], dz = s[3] - s[1], l2 = dx * dx + dz * dz || 1, u = Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / l2));
            const qx = s[0] + dx * u, qz = s[1] + dz * u, d = Math.hypot(x - qx, z - qz), need = s[4] + CLR; if (d >= need) continue; let nx, nz;
            if (d > 1e-3) { nx = (x - qx) / d; nz = (z - qz) / d; } else { const l = Math.sqrt(l2); nx = dz / l; nz = -dx / l; if ((h.c[0] - qx) * nx + (h.c[1] - qz) * nz < 0) { nx = -nx; nz = -nz; } }
            x = qx + nx * need; z = qz + nz * need; hit = true; moved++; } if (!hit) break; } return [x, z]; });
      for (let pass = 0; pass < 3; pass++) P = P.filter((p, k) => { const a = P[(k + P.length - 1) % P.length], b = P[(k + 1) % P.length], ex = b[0] - a[0], ez = b[1] - a[1], l = Math.hypot(ex, ez);
        return l > 1e-6 && Math.abs((p[0] - a[0]) * ez - (p[1] - a[1]) * ex) / l > 0.12 && Math.hypot(p[0] - a[0], p[1] - a[1]) > 0.05; });
      const A1 = P.length >= 3 ? Math.abs(areaR(P)) : 0; LOG.push([h.r.n, Math.round(A0), Math.round(A1), moved]);
      if (A1 < A0 * 0.6 || P.length < 3) continue; /* pangkasan terlalu rakus (busway OSM menembus halte 2 lantai) → footprint asli dipertahankan */
      h.rings = orient([P]); h.c = centroid(h.rings[0]); }
    window.__halteClip = LOG; }
  for (const st of STOPS) { let fx, fz, tx, tz, nx, nz, y0, tj = !!st.e, rd;
    if (tj) { const e = st.e; let bs = 0, bd = 1e9; for (let s = 0; s <= e.pl.L; s += 1) { const [x, z] = e.pl.at(s), d = Math.hypot(x - st.x, z - st.z); if (d < bd) { bd = d; bs = s; } }
      const [x, z, ttx, ttz] = e.pl.at(bs); tx = ttx; tz = ttz; nx = tz; nz = -tx; const sd = ((st.x - x) * nx + (st.z - z) * nz) >= 0 ? 1 : -1; nx *= sd; nz *= sd;
      const o = e.r.w / 2 + 1.95; fx = x + nx * o; fz = z + nz * o; y0 = e.rd.y0; }
    else { /* ruas TERDEKAT (dulu roadNear = ruas pertama yang kena dalam sel hash → shelter bisa menempel ke jalan yang salah & jatuh di badan jalan lain) */
      let s = null, sbd = 14; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const q of RSH.get((Math.floor(st.x / RSC) + a) + ',' + (Math.floor(st.z / RSC) + b)) || []) { if (q[6] > 1) continue; const dx = q[2] - q[0], dz = q[3] - q[1], l2 = dx * dx + dz * dz || 1, u = Math.max(0, Math.min(1, ((st.x - q[0]) * dx + (st.z - q[1]) * dz) / l2)), d = Math.hypot(q[0] + dx * u - st.x, q[1] + dz * u - st.z) - q[4]; if (d < sbd) { sbd = d; s = q; } }
      if (!s) continue; const dx = s[2] - s[0], dz = s[3] - s[1], l = Math.hypot(dx, dz) || 1; tx = dx / l; tz = dz / l;
      const u = Math.max(0, Math.min(1, ((st.x - s[0]) * dx + (st.z - s[1]) * dz) / (l * l))), x = s[0] + dx * u, z = s[1] + dz * u; nx = tz; nz = -tx; const sd = ((st.x - x) * nx + (st.z - z) * nz) >= 0 ? 1 : -1; nx *= sd; nz *= sd;
      let ok = false; for (let o = s[4] + 1.6; o < s[4] + 4.5 && !ok; o += 0.7) { fx = x + nx * o; fz = z + nz * o; ok = true; for (const a of [-3.3, 0, 3.3]) for (const b of [-1.15, 0, 1.35]) if (roadNear(fx + tx * a + nx * b, fz + tz * a + nz * b, -1, 0.05)) ok = false; }
      if (!ok) continue; /* tapak shelter (6,6 × 2,5 m) harus bersih dari semua badan jalan; digeser keluar sampai 3 m, kalau tetap kena → tidak dipasang */ y0 = 0.205; }
    /* frame lokal: x = sepanjang jalan, z = menjauh dari jalur bus. x dihitung ulang = up × z supaya basis selalu tangan-kanan:
       dulu halte di sisi kiri jalan memakai basis tercermin → kuaternion salah → shelter miring & tidak menghadap jalan */
    tx = nz; tz = -nx;
    HQ.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(tx, 0, tz), new THREE.Vector3(0, 1, 0), new THREE.Vector3(nx, 0, nz))); HP.set(fx, y0, fz); let F = HM.clone().compose(HP, HQ, HS);
    if (!tj) { box(HG, 6, 0.2, 2.2, 0, 0.1, 0, F, CON); box(HG, 6.6, 0.12, 2.5, 0, 2.7, 0.1, F, BLU); box(GG, 6, 2.0, 0.05, 0, 1.3, 1.05, F, GLC); for (const lx of [-2.8, 2.8]) box(HG, 0.1, 2.5, 0.1, lx, 1.45, 1.0, F, DKG); box(HG, 3.5, 0.08, 0.45, 0, 0.62, 0.7, F, DKG);
      for (let k = 0; k < 2 + Math.floor(R() * 2); k++) HSTAND.push([fx + tx * rr(-2.4, 2.4) + nx * rr(-0.2, 0.6), y0 + 0.2, fz + tz * rr(-2.4, 2.4) + nz * rr(-0.2, 0.6), Math.atan2(nz, -nx) + rr(-0.5, 0.5)]); continue; }
    if (HALTE_OSM.some(h => Math.hypot(h.c[0] - st.x, h.c[1] - st.z) < 55)) continue; /* sudah ada footprint OSM: pakai itu */
    const big = BIG.test(st.n || ''), L = big ? 34 : 26, PH = 1.0;
    { /* peron + atap (±2,3 m dari as peron, panjang L+2) tidak boleh menyentuh lajur mana pun selain busway-nya sendiri. Coba lebar penuh, lalu peron ramping 0,62×;
         kalau tetap kena → halte tidak dipasang (lebih baik kosong daripada berdiri di jalan) */
      const ri = ROADS.indexOf(st.e.rd), o0 = st.e.r.w / 2 + 1.95, bx0 = fx - nx * o0, bz0 = fz - nz * o0; let done = false;
      for (const zs of [1, 0.62]) { const o = st.e.r.w / 2 + 0.3 + 2.3 * zs, cx = bx0 + nx * o, cz = bz0 + nz * o; let clash = false;
        for (let a = -L / 2 - 1; a <= L / 2 + 1 && !clash; a += 3) for (const b of [-2.3 * zs, 0, 2.3 * zs]) if (roadNear(cx + tx * a + nx * b, cz + tz * a + nz * b, ri, 0.0)) { clash = true; break; }
        if (!clash) { fx = cx; fz = cz; HP.set(fx, y0, fz); HS.set(1, 1, zs); F = HM.clone().compose(HP, HQ, HS); HS.set(1, 1, 1); done = true; break; } }
      if (!done) continue; }
    box(HG, L, PH, 3.4, 0, PH / 2, 0, F, CON); box(HG, L, 0.02, 0.3, 0, PH + 0.01, -1.5, F, YEL);
    for (let lx = -L / 2 + 1; lx <= L / 2 - 1; lx += 4) for (const lz of [-1.55, 1.55]) box(HG, 0.16, 2.9, 0.16, lx, PH + 1.45, lz, F, DKG);
    box(GG, L - 0.4, 2.3, 0.05, 0, PH + 1.2, 1.6, F, GLC);
    for (let lx = -L / 2 + 2.5; lx < L / 2 - 2; lx += 5.2) box(GG, 2.6, 2.3, 0.05, lx + 1.3, PH + 1.2, -1.6, F, GLC); /* sisi bus: kaca berselang pintu */
    let roofY = PH + 3.05; if (big) { box(HG, L - 2, 0.3, 4.2, 0, roofY, 0, F, WH); box(GG, L - 2.4, 2.8, 3.9, 0, roofY + 1.55, 0, F, GLC); roofY += 3.2; }
    box(HG, L + 2, 0.25, 4.6, 0, roofY, 0, F, WH); for (const lz of [-2.32, 2.32]) box(HG, L + 2.1, 0.38, 0.08, 0, roofY, lz, F, BLU);
    for (let k = 0; k < (big ? 18 : 10); k++) HSTAND.push([fx + tx * rr(-L / 2 + 1.5, L / 2 - 1.5) + nx * rr(-0.8, 1.0), y0 + PH, fz + tz * rr(-L / 2 + 1.5, L / 2 - 1.5) + nz * rr(-0.8, 1.0), Math.atan2(nz, -nx) + Math.PI + rr(-0.7, 0.7)]);
  }
  /* halte dari footprint OSM: peron beton 1 m mengikuti poligon (sudah dipangkas dari lajur), offset tepi = miter sejati (bukan skala radial dari centroid:
     di poligon 100 m memanjang skala radial membuat atap di ujung menjorok 0,1 m tapi di sisi panjang 0,55 m). Sisi yang menghadap lajur bus = dermaga:
     pintu geser tiap 6 m (2,4 m) + list kuning taktil di bibir peron; sisi lain = kaca utuh. Tiang tiap ±4,5 m, atap seng putih + skylight memanjang.
     Halte dua lantai (Tosari, Bundaran HI, Sarinah, Dukuh Atas) dapat lantai kaca kedua */
  const offR = (ring, d) => ring.map((p, i) => { const a = ring[(i + ring.length - 1) % ring.length], b = ring[(i + 1) % ring.length];
      let e1x = p[0] - a[0], e1z = p[1] - a[1], e2x = b[0] - p[0], e2z = b[1] - p[1]; const l1 = Math.hypot(e1x, e1z) || 1, l2 = Math.hypot(e2x, e2z) || 1;
      const n1x = e1z / l1, n1z = -e1x / l1, n2x = e2z / l2, n2z = -e2x / l2; let mx = n1x + n2x, mz = n1z + n2z; const ml = Math.hypot(mx, mz) || 1; mx /= ml; mz /= ml;
      const k = Math.min(3, 1 / Math.max(0.33, mx * n1x + mz * n1z)); return [p[0] + mx * d * k, p[1] + mz * d * k]; });
  const laneAt = (x, z) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const s of RSH.get((Math.floor(x / RSC) + a) + ',' + (Math.floor(z / RSC) + b)) || []) { if (s[6] > 1 || !DRIVE.has(ROADS[s[5]].r.c)) continue;
      const dx = s[2] - s[0], dz = s[3] - s[1], l2 = dx * dx + dz * dz || 1, u = Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / l2)); if (Math.hypot(s[0] + dx * u - x, s[1] + dz * u - z) < s[4] + 0.6) return s; } return null; };
  for (const { r, rings, c } of HALTE_OSM) { const ring = rings[0], big = BIG.test(r.n || ''), PH = 1.0, y0 = 0.4;
    const shp = (rg) => new THREE.Shape(rg.map(([x, z]) => new THREE.Vector2(x, -z)));
    const ext = (h, col, dy, d = 0, arr = HG) => { const g = new THREE.ExtrudeGeometry(shp(d ? offR(ring, d) : ring), { depth: h, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(0, dy, 0); g.deleteAttribute('uv'); arr.push(colorize(g.index ? g.toNonIndexed() : g, () => col)); };
    ext(PH, CON, y0);
    let roofY = y0 + PH + 2.9; const top = y0 + PH, colH = roofY - top;
    for (let k = 0; k < ring.length; k++) { const a = ring[k], b = ring[(k + 1) % ring.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.5) continue;
      const ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l, nx = uz, nz = -ux, bus = l > 4 && laneAt((a[0] + b[0]) / 2 + nx * 1.4, (a[1] + b[1]) / 2 + nz * 1.4);
      const F = new THREE.Matrix4().compose(new THREE.Vector3((a[0] + b[0]) / 2 - nx * 0.15, top, (a[1] + b[1]) / 2 - nz * 0.15), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(-uz, ux)), new THREE.Vector3(1, 1, 1));
      const nP = Math.max(1, Math.round(l / 4.5)); for (let q = 0; q <= nP; q++) box(HG, 0.16, colH, 0.16, -l / 2 + l * q / nP, colH / 2, 0, F, DKG);
      box(HG, l, 0.14, 0.12, 0, 2.42, 0, F, DKG); /* ambang atas kaca */
      if (bus) { box(HG, l - 0.3, 0.025, 0.4, 0, 0.012, 0.1, F, YEL); /* list taktil di bibir peron dermaga */
        const nD = Math.max(1, Math.floor((l - 1) / 6)), sp = l / nD; for (let q = 0; q < nD; q++) { const x0 = -l / 2 + q * sp, dc = x0 + sp / 2;
          const gw = (sp - 2.4) / 2; if (gw > 0.3) for (const gx of [x0 + gw / 2, x0 + sp - gw / 2]) box(GG, gw - 0.08, 2.3, 0.05, gx, 1.2, 0, F, GLC);
          box(GG, 1.15, 2.1, 0.04, dc - 0.6, 1.1, 0.12, F, [0.42, 0.5, 0.56]); box(GG, 1.15, 2.1, 0.04, dc + 0.6, 1.1, 0.12, F, [0.42, 0.5, 0.56]); /* pintu geser dermaga (kaca gelap) */
          box(HG, 2.5, 0.22, 0.06, dc, 2.62, 0.04, F, [0.86, 0.36, 0.1]); } } /* papan nomor pintu jingga */
      else box(GG, l - 0.3, 2.3, 0.05, 0, 1.2, 0, F, GLC); }
    if (r.id === 'w1226072557') {
      /* ===== HALTE TRANSJAKARTA BUNDARAN HI ASTRA (Kuncara Wicaksana, 2022):
         ikon arsitektur kapal pesiar 2 lantai dengan anjungan pandang (skydeck) kayu jati membulat menghadap selatan ke Monumen Selamat Datang,
         pita fasia putih-sampanye bertingkat, kisi vertikal perunggu, pagar kaca tanpa bingkai, dan kanopi sayap melengkung ber-LED ===== */
      const CHAMP = [0.82, 0.71, 0.52], TEAK = [0.56, 0.39, 0.24], LEDW = [0.98, 0.93, 0.78];
      /* lantai 2 dek kapal pesiar (kayu jati + pita lambung putih-sampanye + pagar kaca keliling) */
      ext(0.45, WH, roofY - 0.1, 0.55);
      ext(0.24, CHAMP, roofY + 0.35, 0.75);
      ext(0.14, TEAK, roofY + 0.48, 0.35);
      /* anjungan haluan kapal membulat di ujung selatan (menghadap langsung ke Bundaran HI!) */
      const bowX = -495.2, bowZ = 1172.5, deckY = roofY + 0.56;
      const putC = (g, col, arr = HG) => { g.deleteAttribute('uv'); arr.push(colorize(g.index ? g.toNonIndexed() : g, () => col)); };
      putC(new THREE.CylinderGeometry(7.2, 6.2, 0.55, 28).translate(bowX, deckY - 0.28, bowZ), WH);
      putC(new THREE.CylinderGeometry(7.45, 7.25, 0.28, 28).translate(bowX, deckY - 0.02, bowZ), CHAMP);
      putC(new THREE.CylinderGeometry(6.85, 6.85, 0.08, 28).translate(bowX, deckY + 0.12, bowZ), TEAK);
      /* pagar kaca melengkung tanpa bingkai + pegangan sampanye di seluruh anjungan haluan */
      putC(new THREE.CylinderGeometry(6.95, 6.95, 1.25, 28, 1, true, -Math.PI * 0.65, Math.PI * 1.3).translate(bowX, deckY + 0.72, bowZ), GLC, GG);
      putC(new THREE.TorusGeometry(6.95, 0.08, 6, 28, Math.PI * 1.3).rotateX(Math.PI / 2).rotateZ(-Math.PI * 0.15).translate(bowX, deckY + 1.34, bowZ), CHAMP);
      /* bangku amfiteater kayu jati 2 undakan di anjungan menghadap Monumen Selamat Datang */
      for (const [rr0, dy0] of [[4.2, 0.42], [2.6, 0.84]]) putC(new THREE.TorusGeometry(rr0, 0.32, 6, 20, Math.PI * 0.9).rotateX(Math.PI / 2).rotateZ(Math.PI * 0.05).translate(bowX, deckY + dy0, bowZ - 1.2), TEAK);
      /* pilar melengkung + kisi vertikal sampanye di lantai 2 sepanjang badan halte + atap sayap kapal pesiar ber-LED */
      const upH = 3.45;
      ext(upH - 0.3, GLC, deckY + 0.1, -0.35, GG);
      for (let zf = 1032; zf <= 1164; zf += 4.2) {
        for (const sd of [-1, 1]) {
          const sx = -496.0 + (zf - 1098) * 0.02 + sd * 4.4;
          putC(new THREE.BoxGeometry(0.18, upH, 0.38).translate(sx, deckY + upH / 2, zf), CHAMP);
        }
        /* rusuk kanopi melengkung melintang */
        putC(new THREE.BoxGeometry(12.2, 0.22, 0.24).translate(-496.0 + (zf - 1098) * 0.02, deckY + upH + 0.25, zf), WH);
      }
      /* atap kanopi utama memanjang + sayap kantilever melengkung di atas anjungan haluan */
      ext(0.32, WH, deckY + upH + 0.2, 1.35);
      ext(0.18, CHAMP, deckY + upH + 0.48, 1.5);
      putC(new THREE.CylinderGeometry(8.2, 7.6, 0.28, 28, 1, false, -Math.PI * 0.72, Math.PI * 1.44).translate(bowX, deckY + upH + 0.45, bowZ - 1.6), WH);
      putC(new THREE.TorusGeometry(7.9, 0.12, 6, 28, Math.PI * 1.4).rotateX(Math.PI / 2).rotateZ(-Math.PI * 0.2).translate(bowX, deckY + upH + 0.34, bowZ - 1.6), LEDW);
      /* pengunjung berdiri berfoto di skydeck Bundaran HI Astra! */
      for (let k = 0; k < 14; k++) { const a = -Math.PI * 0.45 + (k / 13) * Math.PI * 0.9; HSTAND.push([bowX + Math.sin(a) * 5.6, deckY + 0.12, bowZ + Math.cos(a) * 5.6, a]); }
      continue;
    }
    if (big) { ext(3.0, GLC, roofY, -0.3, GG); ext(0.3, WH, roofY - 0.3, 0.2); roofY += 3.1; }
    ext(0.26, WH, roofY, 0.6); ext(0.3, BLU, roofY - 0.05, 0.64); /* list biru di bawah tepi atap putih, tidak menutup atap */
    { /* skylight memanjang di sumbu utama (PCA footprint) */ let sxx = 0, szz = 0, sxz = 0; ring.forEach(([x, z]) => { sxx += (x - c[0]) ** 2; szz += (z - c[1]) ** 2; sxz += (x - c[0]) * (z - c[1]); });
      const th = 0.5 * Math.atan2(2 * sxz, sxx - szz), ax = Math.cos(th), az = Math.sin(th); let s0 = 1e9, s1 = -1e9, w0 = 1e9, w1 = -1e9;
      ring.forEach(([x, z]) => { const s = (x - c[0]) * ax + (z - c[1]) * az, w = -(x - c[0]) * az + (z - c[1]) * ax; s0 = Math.min(s0, s); s1 = Math.max(s1, s); w0 = Math.min(w0, w); w1 = Math.max(w1, w); });
      const Ls = s1 - s0 - 3, W = w1 - w0; if (Ls > 10 && W > 5) { const sc = (s0 + s1) / 2, F = new THREE.Matrix4().compose(new THREE.Vector3(c[0] + ax * sc, roofY + 0.26, c[1] + az * sc), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -th), new THREE.Vector3(1, 1, 1));
        box(HG, Ls, 0.32, 0.12, 0, 0.16, -0.85, F, [0.72, 0.74, 0.76]); box(HG, Ls, 0.32, 0.12, 0, 0.16, 0.85, F, [0.72, 0.74, 0.76]); box(GG, Ls, 0.05, 1.6, 0, 0.32, 0, F, GLC); } }
    const A = Math.abs(areaR(ring)), nPpl = Math.min(26, Math.max(4, Math.round(A / 14))); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; ring.forEach(([x, z]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); });
    for (let k = 0, tries = 0; k < nPpl && tries < 400; tries++) { const x = rr(x0 + 0.8, x1 - 0.8), z = rr(z0 + 0.8, z1 - 0.8); if (inRing(x, z, offR(ring, -0.8))) { HSTAND.push([x, y0 + PH, z, rr(0, 6.28)]); k++; } } }
  const hm = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.05 }), 'halte', sh => {
    /* malam: plafon (bidang menghadap bawah) menyala putih-hangat seperti lampu LED halte, sisanya pantulan tipis */
    sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n { vec3 Nw = normalize((vec4(normal, 0.0) * viewMatrix).xyz); totalEmissiveRadiance += diffuseColor.rgb * uNight * (Nw.y < -0.5 ? 2.6 : 0.22) * vec3(1.0, 0.95, 0.86); }'); });
  const gm = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.06, metalness: 0.10, transparent: true, opacity: 0.44, depthWrite: false }), 'halteG', sh => {
    sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(1.0, 0.9, 0.75) * uNight * 0.35;'); });
  if (HG.length) { const m = new THREE.Mesh(mergeGeometries(HG), hm); m.castShadow = m.receiveShadow = true; scene.add(m); }
  if (GG.length) { const m = new THREE.Mesh(mergeGeometries(GG), gm); m.receiveShadow = true; m.renderOrder = 1; scene.add(m); } }

/* ---------- RUANG JALAN & PENGISI LAHAN: semua InstancedMesh per petak, LOD lewat MODS (zoom + jarak di perspektif).
   1) Flyover/viaduk: pilar = pile cap + kolom + hammerhead + bantalan + pipa talang; dek = pelat + 2 gelagar + sambungan muai tiap 36 m,
      W-beam di atas parapet, scupper. Kolong flyover: pot tanaman & tiang pembatas di sela pilar.
   2) JPO: anak tangga + stringer + pegangan di ujung ramp.
   3) Trotoar: grill inlet di kerb, tutup saluran beton di tepi luar, bollard (arteri), bangku, tong sampah, rambu, papan nama jalan.
   4) Busway: separator beton belang + tiang delineator.
   5) Lahan kosong (grid 5 m, sel yang tidak kena gedung/jalan/area/pohon): halaman parkir berisi mobil dekat gedung besar,
      pekarangan (semak, pot, motor, gudang kecil) dekat rumah/ruko/kampung, pagar tembok di sisi yang menghadap jalan, semak liar di lahan lepas.
   6) Pedagang kaki lima (gerobak + payung) & motor parkir di depan ruko ---------- */
loaderSet('Ruang jalan & lahan…', 0.76); await tick0();
{
  const h1 = x => { x = Math.sin(x * 127.1) * 43758.5453; return x - Math.floor(x); };
  const vn = (x, z) => { const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), w = g * g * (3 - 2 * g), a = hj(i, j), b = hj(i + 1, j), c = hj(i, j + 1), d = hj(i + 1, j + 1); return a + (b - a) * u + (c - a) * w + (a - b - c + d) * u * w; }; // value noise halus
  const bx = (w, h, d, x = 0, y = 0, z = 0) => { const g = new THREE.BoxGeometry(w, h, d).translate(x, y, z); g.deleteAttribute('uv'); return g.toNonIndexed(); };
  const cy = (r0, r1, h, seg, x = 0, y = 0, z = 0) => { const g = new THREE.CylinderGeometry(r1, r0, h, seg).translate(x, y + h / 2, z); g.deleteAttribute('uv'); return g.toNonIndexed(); };
  const col = (g, c) => colorize(g, () => c), M = (parts) => mergeGeometries(parts);
  const W = [1, 1, 1], DK = [0.16, 0.17, 0.18], GL = [0.2, 0.26, 0.3];
  const U = {
    box: col(bx(1, 1, 1, 0, 0.5, 0), W), cyl: col(cy(0.5, 0.5, 1, 10), W), oct: col(cy(0.5, 0.5, 1, 8), W),
    /* mobil parkir statis: siluet maket ramping 5x lebih hemat segitiga daripada carGeo(true) -> pangkas 3.4M tris jadi ~600K tris! */
    car: M([col(bx(4.2, 0.62, 1.76, 0, 0.52, 0), W), col(bx(2.15, 0.52, 1.56, -0.18, 1.06, 0), [0.18, 0.22, 0.28]), col(bx(1.9, 0.06, 1.44, -0.18, 1.34, 0), W)]),
    roadCar: M([col(bx(4.2, 0.62, 1.76, 0, 0.52, 0), W), col(bx(2.15, 0.52, 1.56, -0.18, 1.06, 0), [0.18, 0.22, 0.28]), col(bx(1.9, 0.06, 1.44, -0.18, 1.34, 0), W)]),
    /* motor matic khas Indonesia (dek pijakan, tebeng depan ber-lampu, jok hitam kontur, setang + spion, lampu belakang merah, 2 ban) */
    moto: M([col(bx(1.18, 0.34, 0.36, -0.08, 0.56, 0), W), col(bx(0.42, 0.64, 0.42, 0.52, 0.68, 0), W), col(bx(0.86, 0.18, 0.34, -0.22, 0.82, 0), DK),
      col(bx(0.14, 0.22, 0.68, 0.58, 1.04, 0), DK), col(bx(0.08, 0.14, 0.24, 0.74, 0.86, 0), [0.98, 0.96, 0.86]), col(bx(0.08, 0.12, 0.22, -0.7, 0.76, 0), [0.88, 0.14, 0.12]),
      ...[-0.58, 0.62].map(x => col(new THREE.CylinderGeometry(0.29, 0.29, 0.13, 10).rotateX(Math.PI / 2).translate(x, 0.29, 0).toNonIndexed(), DK))]),
    roadMoto: M([col(bx(1.18, 0.34, 0.36, -0.08, 0.56, 0), W), col(bx(0.42, 0.64, 0.42, 0.52, 0.68, 0), W), col(bx(0.86, 0.18, 0.34, -0.22, 0.82, 0), DK),
      col(bx(0.14, 0.22, 0.68, 0.58, 1.04, 0), DK), col(bx(0.08, 0.14, 0.24, 0.74, 0.86, 0), [0.98, 0.96, 0.86]), col(bx(0.08, 0.12, 0.22, -0.7, 0.76, 0), [0.88, 0.14, 0.12]),
      ...[-0.58, 0.62].map(x => col(new THREE.CylinderGeometry(0.29, 0.29, 0.13, 10).rotateX(Math.PI / 2).translate(x, 0.29, 0).toNonIndexed(), DK))]),
    /* tenda warung PKL Kebon Kacang (terpal warna-warni + spanduk depan krem + meja kayu + bangku plastik + 4 tiang besi) */
    pklTent: M([
      ...[[-1.55, -1.05], [1.55, -1.05], [-1.55, 1.05], [1.55, 1.05]].map(([x, z]) => col(cy(0.035, 0.035, 2.25, 6, x, 0, z), DK)),
      (() => { const g = new THREE.BoxGeometry(3.45, 0.08, 1.35).rotateX(0.24).translate(0, 2.38, -0.58); g.deleteAttribute('uv'); return colorize(g.toNonIndexed(), () => W); })(),
      (() => { const g = new THREE.BoxGeometry(3.45, 0.08, 1.35).rotateX(-0.24).translate(0, 2.38, 0.58); g.deleteAttribute('uv'); return colorize(g.toNonIndexed(), () => W); })(),
      col(bx(3.35, 0.52, 0.05, 0, 1.98, 1.12), [0.96, 0.92, 0.76]), // spanduk kuliner depan
      col(bx(2.7, 0.08, 0.72, 0, 0.76, 0.05), [0.58, 0.4, 0.24]),   // meja makan panjang
      col(bx(2.5, 0.44, 0.34, 0, 0.22, 0.74), [0.22, 0.44, 0.74]),  // bangku panjang depan
      col(bx(2.5, 0.44, 0.34, 0, 0.22, -0.68), [0.22, 0.44, 0.74]), // bangku panjang belakang
    ]),
    /* pangkalan ojol (tenda payung hijau khas Gojek/Grab + tiang + bangku tunggu kayu) */
    ojolHub: M([
      ...[[-1.3, -1.05], [1.3, -1.05], [-1.3, 1.05], [1.3, 1.05]].map(([x, z]) => col(cy(0.035, 0.035, 2.2, 6, x, 0, z), DK)),
      (() => { const g = new THREE.ConeGeometry(2.15, 0.75, 4, 1, false).rotateY(Math.PI / 4).translate(0, 2.52, 0); g.deleteAttribute('uv'); return colorize(g.toNonIndexed(), () => W); })(),
      col(bx(2.0, 0.08, 0.48, 0, 0.46, 0), [0.56, 0.38, 0.22]),
      ...[-0.8, 0.8].map(x => col(bx(0.08, 0.46, 0.42, x, 0.23, 0), DK)),
    ]),
    /* SEMAK DAUN FISIK BOTANI (9 piringan ranting-daun leafAtlas bersilangan & melengkung + normal bola + self-AO interior -> NOL bola/icosahedron brokoli!) */
    shrub: (() => {
      const pos = [], nrm = [], uv = [], colA = [], idx = [];
      const addCard = (cx, cy, cz, yaw, tilt, w, h, cell, ao) => {
        const u0 = cell / ATLAS_N + 2 / (CELL * ATLAS_N), u1 = (cell + 1) / ATLAS_N - 2 / (CELL * ATLAS_N);
        const cyw = Math.cos(yaw), syw = Math.sin(yaw), ct = Math.cos(tilt), st = Math.sin(tilt);
        const rx = cyw, rz = -syw;
        const ux = syw * st, uy = ct, uz = cyw * st;
        const b = pos.length / 3;
        const corners = [[-w * 0.5, -h * 0.5, u0, 0], [w * 0.5, -h * 0.5, u1, 0], [w * 0.5, h * 0.5, u1, 1], [-w * 0.5, h * 0.5, u0, 1]];
        for (const [lx, ly, cu, cv] of corners) {
          const px = cx + rx * lx + ux * ly, py = Math.max(0.02, cy + uy * ly), pz = cz + rz * lx + uz * ly;
          pos.push(px, py, pz);
          /* Normal melengkung keluar seperti tajuk bulat agar pencahayaan matahari & SSS terasa 3D organik */
          let nx = px, ny = Math.max(0.18, py - 0.12), nz = pz;
          const nl = Math.hypot(nx, ny, nz) || 1;
          nrm.push(nx / nl, ny / nl, nz / nl);
          uv.push(cu, cv);
          const tipK = ao * (0.82 + 0.30 * Math.min(1, py / 0.85));
          colA.push(tipK, tipK, tipK);
        }
        idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
      };
      /* 3 piringan skirt luar rendah miring 42° memeluk tanah */
      for (let i = 0; i < 3; i++) {
        const a = i * 2.0944 + 0.35;
        addCard(Math.cos(a) * 0.24, 0.26, Math.sin(a) * 0.24, a + Math.PI * 0.5, 0.72, 0.86, 0.72, i % 2, 0.86);
      }
      /* 4 piringan daun silang vertikal-miring (membentuk siluet daun bergerigi nyata dari segala sudut!) */
      for (let i = 0; i < 4; i++) {
        const a = i * 0.7854 + 0.22;
        addCard(Math.cos(a) * 0.12, 0.44, Math.sin(a) * 0.12, a, 0.28 * (i % 2 ? 1 : -1), 0.96, 0.82, (i + 1) % 2, 0.96);
      }
      /* 2 piringan mahkota kubah atas miring lembut (tertutup penuh di pandangan isometrik 35°!) */
      addCard(0.05, 0.68, -0.04, 0.4, 1.24, 0.92, 0.88, 0, 1.06);
      addCard(-0.06, 0.62, 0.06, 2.0, 1.18, 0.86, 0.82, 1, 1.02);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(colA, 3));
      g.setIndex(idx);
      return g;
    })(),
    planter: M([col(bx(1, 0.5, 1, 0, 0.25, 0), [0.62, 0.6, 0.56]), col(bx(0.9, 0.05, 0.9, 0, 0.5, 0), [0.32, 0.24, 0.16])]),
    bench: M([col(bx(1.8, 0.06, 0.45, 0, 0.45, 0), W), col(bx(1.8, 0.4, 0.05, 0, 0.72, -0.22), W), ...[-0.75, 0.75].map(x => col(bx(0.06, 0.45, 0.45, x, 0.22, 0), DK))]),
    bin: M([col(cy(0.24, 0.27, 0.85, 10), W), col(cy(0.29, 0.29, 0.06, 10, 0, 0.85), DK)]),
    sign: M([col(cy(0.04, 0.04, 2.6, 6), [0.65, 0.66, 0.68]), col(new THREE.CylinderGeometry(0.32, 0.32, 0.03, 16).rotateX(Math.PI / 2).translate(0, 2.4, 0.05).toNonIndexed(), W)]),
    nameplate: M([col(cy(0.05, 0.05, 3.0, 6), [0.65, 0.66, 0.68]), col(bx(1.3, 0.3, 0.04, 0.55, 2.85, 0), W)]),
    bollard: col(cy(0.075, 0.075, 0.86, 6), W),
    grate: col(bx(1, 1, 1, 0, 0.5, 0), W),
    /* gerobak kaki lima khas Indonesia (bakso/mie ayam/siomay): gerobak kayu/biru + etalase kaca cyan + panci stainless + 2 roda jari + payung tenda + 2 kursi plastik merah/biru */
    cart: M([
      col(bx(1.58, 0.68, 0.78, 0, 0.72, 0), W),
      col(bx(1.68, 0.06, 0.88, 0, 1.08, 0), [0.88, 0.87, 0.84]),
      col(bx(0.86, 0.62, 0.64, -0.26, 1.42, 0), [0.68, 0.86, 0.92]), // etalase kaca depan
      col(bx(0.92, 0.05, 0.7, -0.26, 1.74, 0), W),                    // atap kecil etalase
      col(cy(0.19, 0.19, 0.28, 10, 0.45, 1.11, 0), [0.76, 0.78, 0.8]), // panci kuah bakso
      ...[-0.44, 0.44].map(z => col(new THREE.CylinderGeometry(0.38, 0.38, 0.06, 12).rotateX(Math.PI / 2).translate(0.32, 0.38, z).toNonIndexed(), DK)),
      col(bx(0.1, 0.56, 0.08, -0.68, 0.28, -0.32), DK), col(bx(0.1, 0.56, 0.08, -0.68, 0.28, 0.32), DK),
      col(cy(0.03, 0.03, 1.55, 6, -0.15, 1.12, 0), DK),
      (() => { const g = new THREE.ConeGeometry(1.28, 0.46, 10, 1, false).translate(-0.15, 2.75, 0); g.deleteAttribute('uv'); return colorize(g.toNonIndexed(), () => W); })(),
      col(bx(0.36, 0.42, 0.36, -0.55, 0.21, 0.92), [0.85, 0.18, 0.16]), // kursi plastik merah
      col(bx(0.36, 0.42, 0.36, 0.25, 0.21, 0.96), [0.16, 0.42, 0.8]),   // kursi plastik biru
    ]),
    /* gapura gang kampung Jakarta (2 pilar dicat + balok atas RT/RW + ornamen bendera merah-putih di puncak) */
    gapura: M([
      ...[-2.15, 2.15].map(z => col(bx(0.42, 3.65, 0.42, 0, 1.825, z), W)),
      ...[-2.15, 2.15].map(z => col(bx(0.56, 0.55, 0.56, 0, 0.275, z), [0.34, 0.35, 0.36])),
      col(bx(0.36, 0.56, 4.85, 0, 3.85, 0), W),
      col(bx(0.42, 0.14, 5.05, 0, 4.18, 0), [0.86, 0.14, 0.14]),
      col(bx(0.42, 0.14, 5.05, 0, 3.52, 0), [0.95, 0.95, 0.93]),
      ...[-1.6, -0.8, 0, 0.8, 1.6].map(z => col(bx(0.05, 0.28, 0.26, 0, 4.4, z), [0.88, 0.12, 0.12])),
      ...[-1.6, -0.8, 0, 0.8, 1.6].map(z => col(bx(0.05, 0.14, 0.26, 0, 4.26, z), [0.96, 0.96, 0.94])),
    ]),
    /* pos kamling / gardu ronda sudut kampung (lantai panggung kayu + dinding setengah bata + 4 tiang + atap miring seng/genteng) */
    poskam: M([
      col(bx(2.35, 0.48, 2.15, 0, 0.24, 0), [0.46, 0.34, 0.24]),
      col(bx(2.25, 0.65, 0.14, 0, 0.8, -0.98), W),
      col(bx(0.14, 0.65, 1.9, -1.04, 0.8, 0), W), col(bx(0.14, 0.65, 1.9, 1.04, 0.8, 0), W),
      ...[[-1.04, -0.98], [1.04, -0.98], [-1.04, 0.98], [1.04, 0.98]].map(([x, z]) => col(bx(0.12, 2.35, 0.12, x, 1.18, z), [0.36, 0.25, 0.16])),
      (() => { const g = new THREE.ConeGeometry(2.05, 0.82, 4, 1, false).rotateY(Math.PI / 4).translate(0, 2.75, 0); g.deleteAttribute('uv'); return colorize(g.toNonIndexed(), () => [0.62, 0.29, 0.18]); })(),
      col(cy(0.07, 0.07, 0.52, 6, 0.92, 1.65, 0.82), [0.55, 0.36, 0.2]), // kentongan kayu
    ]),
    /* gerobak sampah & tong sampah kembar RT/RW */
    trash: M([
      col(bx(1.32, 0.72, 0.84, 0, 0.72, 0), W),
      col(bx(1.38, 0.07, 0.9, 0, 1.1, 0), [0.22, 0.24, 0.26]),
      ...[-0.46, 0.46].map(z => col(new THREE.CylinderGeometry(0.32, 0.32, 0.06, 10).rotateX(Math.PI / 2).translate(0.12, 0.32, z).toNonIndexed(), DK)),
      col(cy(0.22, 0.25, 0.72, 8, -0.98, 0, 0), [0.16, 0.48, 0.28]),
      col(cy(0.22, 0.25, 0.72, 8, -1.48, 0, 0), [0.88, 0.66, 0.14]),
    ]),
    shed: M([col(bx(2.4, 2.1, 2.0, 0, 1.05, 0), W), (() => { const g = new THREE.BoxGeometry(2.8, 0.05, 2.5).rotateZ(0.12).translate(0, 2.25, 0); g.deleteAttribute('uv'); return colorize(g.toNonIndexed(), () => [0.62, 0.64, 0.65]); })(), col(bx(0.8, 1.8, 0.04, 0.6, 0.9, 1.01), DK)]),
    fence: M([col(bx(1, 1.5, 0.2, 0, 0.75, 0), W), col(bx(0.34, 1.9, 0.34, -0.5, 0.95, 0), W), col(bx(0.42, 0.1, 0.42, -0.5, 1.95, 0), W)]),
    rail: M([col(bx(1, 0.32, 0.08, 0, 1.08, 0), [0.75, 0.77, 0.78]), col(bx(0.1, 1.0, 0.1, -0.5, 0.5, -0.06), [0.5, 0.52, 0.54])]),
    stair: col(bx(1, 1, 1, 0, 0.5, 0), W), sep: col(bx(1, 1, 1, 0, 0.5, 0), W), turf: col(bx(1, 1, 1, 0, 0.5, 0), W),
  };
  /* Shadow hanya untuk struktur besar (box/cyl/oct/shed/tent/pklTent/warung/gapura/poskam/car/roadCar/fence/stair/dirsign/cart/ojolHub); prop mikro pakai kontak GTAO (pangkas ~13.5M shadow tris!) */
  const idNum = id => {
    const s = String(id ?? '');
    let n = parseInt(s.slice(1), 10);
    if (!Number.isFinite(n)) {
      let h = 2166136261 >>> 0;
      for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
      n = h;
    }
    return Math.abs(n);
  };
  const LOD = { box: [1.2, 420, true], cyl: [1.4, 420, true], oct: [1.2, 420, true], car: [1.3, 420, true], roadCar: [1.2, 420, true], moto: [1.8, 420, false], roadMoto: [1.6, 420, false], pklTent: [1.0, 420, true], ojolHub: [1.3, 420, true], shrub: [0.95, 420, false], planter: [1.8, 420, false],
    bench: [1.8, 420, false], bin: [2.0, 420, false], sign: [1.8, 420, false], nameplate: [2.0, 420, false], bollard: [2.2, 420, false], grate: [2.5, 420, false], cart: [1.2, 420, true], gapura: [0.85, 420, true], poskam: [0.95, 420, true], trash: [1.8, 420, false], shed: [1.1, 420, true], fence: [1.3, 420, true], rail: [1.8, 420, false], stair: [1.5, 420, true], sep: [2.0, 420, false], turf: [0, 840, false] };
  const CAP = { car: T3(3600, 8400, 14000), roadCar: T3(2400, 5200, 8400), moto: T3(3600, 8400, 13600), roadMoto: T3(4400, 9600, 15200), shrub: T3(7000, 16000, 26000), grate: T3(4000, 10000, 16000), bollard: T3(3000, 7000, 12000), fence: T3(6000, 14000, 24000), box: T3(24000, 56000, 92000) };
  const I = {}; for (const k in U) I[k] = [];
  const add = (u, x, y, z, ang, sx, sy, sz, c) => I[u].push([x, y, z, ang, sx, sy, sz, c[0], c[1], c[2]]); // cap diterapkan saat render dengan penipisan merata (bukan potong urutan → bias wilayah)
  const CON = [0.74, 0.72, 0.68], STEEL = [0.6, 0.62, 0.64], CARC = [[0.92, 0.92, 0.9], [0.12, 0.13, 0.14], [0.62, 0.64, 0.66], [0.55, 0.08, 0.08], [0.15, 0.25, 0.45], [0.75, 0.72, 0.66], [0.3, 0.32, 0.34]];

  /* ---- 1) pilar rinci (menggantikan balok polos): pile cap, kolom oktagonal, hammerhead, bantalan, talang ---- */
  for (const [x, z, a, h, w] of PIERS) { const wc = Math.min(w, 3.2), cw = Math.max(wc * 1.9, w * 1.25), c = Math.cos(a), s = Math.sin(a), ox = -s, oz = -c; // (ox,oz) = arah melintang
    add('box', x, 0, z, a, 3.0, 0.45, wc + 1.8, [0.66, 0.65, 0.62]); add('oct', x, 0.45, z, a, 1.5, h - 2.05, wc * 0.62, CON);
    add('box', x, h - 1.6, z, a, 1.7, 0.6, cw * 0.7, CON); add('box', x, h - 1.0, z, a, 1.9, 1.0, cw, CON);
    for (const sd of [-1, 1]) add('box', x + ox * sd * cw * 0.32, h, z + oz * sd * cw * 0.32, a, 0.6, 0.12, 0.6, DK);
    add('cyl', x + ox * (wc * 0.31 + 0.12), 0.3, z + oz * (wc * 0.31 + 0.12), 0, 0.16, h - 1.3, 0.16, [0.3, 0.32, 0.34]); }

  /* ---- dek flyover & JPO (kanopi tangga mulus, bordes atas berkolom, hindari halte, lampu flyover) ---- */
  const JPO_SG = [], JPO_SCAN = [], JM4 = new THREE.Matrix4(), JQ = new THREE.Quaternion(), JYv = new THREE.Vector3(0, 1, 0), JP = new THREE.Vector3(), JS1 = new THREE.Vector3(1, 1, 1);
  const jpoBox = (arr, w, h, d, cx, cy, cz, ang, rz = 0, rx = 0, col = [0.24, 0.27, 0.31]) => {
    const g = new THREE.BoxGeometry(w, h, d); g.deleteAttribute('uv'); if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz);
    JQ.setFromAxisAngle(JYv, ang); JM4.compose(JP.set(cx, cy, cz), JQ, JS1); g.applyMatrix4(JM4);
    arr.push(colorize(g.toNonIndexed(), () => col));
  };
  for (const rd of ROADS) { const r = rd.r; if (!r.y) continue; const pl = rd.pl, L = pl.L, w = r.w, fly = r.bk === 'fly', jpo = r.bk === 'jpo';
    /* Dek box-girder trapesium, parapet, & pagar pipa baja miring kini 100% diekstrusi kontinu (nol tangga kotak 3 m!).
       Di sini hanya lampu PJU kobra di sisi luar parapet flyover & pot kolong di area kosong (bukan di kolong Simpang Tomang!) */
    if (fly) {
      for (let s = 14; s < L - 12; s += 26) {
        const [x, z, tx, tz] = pl.at(s), y = rd.yfn(s), a = Math.atan2(-tz, tx), nx = tz, nz = -tx;
        if (y > 3.5 + rd.y0) {
          for (const sd of [-1, 1]) {
            const lx = x + nx * sd * (w / 2 + 0.16), lz = z + nz * sd * (w / 2 + 0.16);
            if (nearParallelFly3D(lx, lz, y, r.id) || window.__elevDeckAbove?.(lx, lz, y, r.id, 2.6)) continue;
            add('cyl', lx, y + 0.82, lz, 0, 0.10, 6.1, 0.10, STEEL);
            add('box', lx - nx * sd * 0.85, y + 6.82, lz - nz * sd * 0.85, a, 0.16, 0.12, 1.75, STEEL);
          }
        }
        const inTomangX = x > -3610 && x < -3390 && z > -565 && z < -375;
        if (!inTomangX && y > 4.8 + rd.y0 && !roadNear(x, z, -1, 1.2)) {
          add('planter', x, 0.02, z, a, 2.2, 1, 1.1, [1, 1, 1]); add('shrub', x, 0.5, z, h1(s) * 6, 1.8, 0.9, 0.9, [0.3, 0.5, 0.22]);
        }
      }
    }
    /* TANGGA JPO JAKARTA MODERN: bordes atas datar + kolom ganda penyangga + tangga dengan KANOPI MIRING MULUS (bukan bergerigi!)
       + hindari badan jalan, gedung, DAN shelter halte biru (STOPS) */
    if (jpo) { const ri = ROADS.indexOf(rd), W = Math.max(w, 2.8);
      const onB2 = (x, z) => MODB.some(B => Math.abs(B.c[0] - x) < 60 && Math.abs(B.c[1] - z) < 60 && inRing(x, z, B.ring));
      const nearStop = (x, z) => STOPS.some(st => Math.hypot(st.x - x, st.z - z) < 7.8) || HALTE_OSM.some(h => Math.hypot(h.c[0] - x, h.c[1] - z) < 9.0);
      const STL = [0.24, 0.27, 0.31], WHT = [0.88, 0.89, 0.90], CAN = [0.76, 0.85, 0.91], GRY = [0.58, 0.60, 0.62];
      for (const end of [0, 1]) {
        const sTop = end ? L : 0, yTop = rd.yfn(sTop);
        if (yTop < 2.5) continue;
        const [x0, z0, tx0, tz0] = pl.at(sTop), dir = end ? 1 : -1, ax = tx0 * dir, az = tz0 * dir, angSpan = Math.atan2(-az, ax);
        /* 1) bordes atas datar (2,4 m) + kolom baja ganda di atas umpak beton + atap bordes menyatu ke kanopi utama */
        const bx = x0 + ax * 1.0, bz = z0 + az * 1.0;
        jpoBox(JPO_SG, 2.4, 0.48, W + 0.25, bx, yTop - 0.26, bz, angSpan, 0, 0, GRY);
        jpoBox(JPO_SG, 2.48, 0.56, W + 0.35, bx, yTop - 0.22, bz, angSpan, 0, 0, WHT);
        jpoBox(JPO_SCAN, 2.6, 0.08, W + 1.15, bx, yTop + 2.98, bz, angSpan, 0, 0, CAN);
        jpoBox(JPO_SG, 2.64, 0.14, 0.2, bx, yTop + 3.08, bz, angSpan, 0, 0, STL);
        for (const sd of [-1, 1]) {
          const px = bx - az * sd * (W / 2 - 0.15), pz = bz + ax * sd * (W / 2 - 0.15);
          if (!roadNear(px, pz, ri, 0.35)) {
            add('cyl', px, 0.2, pz, 0, 0.36, yTop - 0.5, 0.36, STL);
            add('box', px, 0.2, pz, angSpan, 0.72, 0.42, 0.72, CON);
          }
          jpoBox(JPO_SG, 0.14, 2.95, 0.14, bx - az * sd * (W / 2 + 0.06), yTop + 1.46, bz + ax * sd * (W / 2 + 0.06), angSpan, 0, 0, STL);
        }
        /* 2) cari titik pendaratan tangga yang bebas jalan, gedung, & halte biru (utamakan samping sejajar trotoar) */
        const sx0 = x0 + ax * 2.0, sz0 = z0 + az * 2.0, run = yTop * 1.65;
        let land = null;
        for (const lat of [5, -5, 7, -7, 3, -3, 0, 9, -9, 11, -11]) {
          for (let d = lat ? 1.5 : run * 0.85; d <= run + 10 && !land; d += 1.5) {
            const lx = sx0 + ax * d - az * lat, lz = sz0 + az * d + ax * lat;
            if (!roadNear(lx, lz, ri, 1.1) && !roadNear(lx + ax * 1.4, lz + az * 1.4, ri, 0.7) && !onB2(lx, lz) && !nearStop(lx, lz)) land = [lx, lz];
          }
          if (land) break;
        }
        if (!land) continue;
        const dx = land[0] - sx0, dz = land[1] - sz0, len = Math.hypot(dx, dz); if (len < 2.2) continue;
        const ang = Math.atan2(-dz, dx), nsx = dz / len, nsz = -dx / len, slopeL = Math.hypot(len, yTop - 0.2), pitch = -Math.atan2(yTop - 0.2, len);
        const mx = (sx0 + land[0]) / 2, mz = (sz0 + land[1]) / 2, my = (yTop + 0.2) / 2, sW = Math.min(W, 2.5);
        /* 3) anak tangga massif rapi */
        const N = Math.max(10, Math.round((yTop - 0.2) / 0.18));
        for (let k = 0; k < N; k++) { const f = (k + 0.5) / N, x = sx0 + dx * f, z = sz0 + dz * f, y = 0.2 + (yTop - 0.2) * (1 - (k + 1) / N);
          add('stair', x, y, z, ang, len / N + 0.04, (yTop - 0.2) / N + 0.04, sW, [0.62, 0.63, 0.63]); }
        /* 4) SATU bidang kanopi miring mulus + stringer baja + pegangan miring kontinu + tiang portal (TIDAK BERGERIGI!) */
        jpoBox(JPO_SCAN, slopeL + 0.6, 0.08, sW + 0.95, mx, my + 2.75, mz, ang, pitch, 0, CAN);
        jpoBox(JPO_SG, slopeL + 0.65, 0.12, 0.16, mx, my + 2.84, mz, ang, pitch, 0, STL);
        for (const sd of [-1, 1]) {
          const ox = nsx * sd * (sW / 2 + 0.06), oz = nsz * sd * (sW / 2 + 0.06);
          jpoBox(JPO_SG, slopeL + 0.3, 0.34, 0.12, mx + ox, my - 0.12, mz + oz, ang, pitch, 0, WHT); // stringer putih rapi
          jpoBox(JPO_SG, slopeL + 0.2, 0.07, 0.07, mx + ox, my + 1.05, mz + oz, ang, pitch, 0, STL); // handrail miring mulus
          jpoBox(JPO_SCAN, slopeL + 0.1, 0.85, 0.04, mx + ox, my + 0.58, mz + oz, ang, pitch, 0, CAN); // panel pengaman tangga
          jpoBox(JPO_SG, slopeL + 0.6, 0.12, 0.1, mx + nsx * sd * (sW / 2 + 0.45), my + 2.72, mz + nsz * sd * (sW / 2 + 0.45), ang, pitch, 0, WHT); // lis talang kanopi
          for (const f of [0.25, 0.5, 0.75, 0.96]) {
            const px = sx0 + dx * f + ox, pz = sz0 + dz * f + oz, py = 0.2 + (yTop - 0.2) * (1 - f);
            add('cyl', px, py, pz, 0, 0.07, 2.72 * Math.cos(pitch) - 0.1, 0.07, STL);
            if (f === 0.5 && !roadNear(px, pz, ri, 0.35)) add('cyl', px, 0.2, pz, 0, 0.24, py - 0.2, 0.24, STL);
          }
        }
        /* plat pendaratan bawah rapi di atas trotoar */
        add('box', land[0] + dx / len * 0.75, 0.2, land[1] + dz / len * 0.75, ang, 1.7, 0.14, sW + 0.7, [0.7, 0.69, 0.66]);
      }
    }
  }
  if (JPO_SG.length) { const m = new THREE.Mesh(mergeGeometries(JPO_SG), patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.48, metalness: 0.42 }), 'jpoStair')); m.castShadow = m.receiveShadow = true; scene.add(m); }
  if (JPO_SCAN.length) { const m = new THREE.Mesh(mergeGeometries(JPO_SCAN), patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.22, metalness: 0.15, transparent: true, opacity: 0.72, depthWrite: false, side: THREE.DoubleSide }), 'jpoStairCan')); m.castShadow = true; m.receiveShadow = true; scene.add(m); }
  /* ---- 3,4) trotoar & busway (SMART JUNCTION-AWARE SEPARATOR ENGINE SE-JAKARTA!) ---- */
  const SIGNC = [[0.85, 0.12, 0.1], [0.1, 0.3, 0.72], [0.95, 0.78, 0.1]];
  /* Indeks pemutus separator busway: lampu merah (DX.sig), zebra cross (DX.xw), halte TJ (HALTE_OSM + STOPS), & semua persimpangan/pertigaan (RSH)! */
  const BUS_SIGS = []; { const sd = DX.sig?.d || []; for (let i = 0; i < sd.length; i += 2) BUS_SIGS.push([sd[i] * Qd, sd[i + 1] * Qd]); }
  const BUS_XWS = [];
  for (const a of (DX.xw?.d || [])) { const p = pts2(a); for (let i = 0; i < p.length - 1; i++) BUS_XWS.push([p[i][0], p[i][1], p[i + 1][0], p[i + 1][1]]); }
  const BUS_HALTES = [];
  for (const h of HALTE_OSM) if (h.rings?.[0]) BUS_HALTES.push(h.rings[0]);
  const cutBusSep = (px, pz, selfRi, btx, btz) => {
    /* 1) Putus di kotak perempatan Harmoni & dekat tepi utara peta */
    if (px > -795 && px < -690 && pz > -1835 && pz < -1720) return true;
    /* 2) Putus otomatis dalam 14 m dari lampu merah (perempatan / pertigaan berlampu!) */
    for (const [sx, sz] of BUS_SIGS) if (Math.abs(sx - px) < 14 && Math.abs(sz - pz) < 14 && Math.hypot(sx - px, sz - pz) < 13.5) return true;
    /* 3) Putus otomatis di semua zebra cross (radius 4,5 m) agar pejalan kaki bebas menyeberang! */
    for (const [ax, az, bx, bz] of BUS_XWS) {
      if (px < Math.min(ax, bx) - 5 || px > Math.max(ax, bx) + 5 || pz < Math.min(az, bz) - 5 || pz > Math.max(az, bz) + 5) continue;
      const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1, u = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2));
      if (Math.hypot(ax + dx * u - px, az + dz * u - pz) < 4.5) return true;
    }
    /* 4) Putus otomatis di depan peron Halte TransJakarta (agar pintu bus bebas naik-turun penumpang!) */
    for (const st of STOPS) if (Math.abs(st.x - px) < 18 && Math.abs(st.z - pz) < 18 && Math.hypot(st.x - px, st.z - pz) < 14) return true;
    for (const rg of BUS_HALTES) if (inRing(px, pz, rg)) return true;
    /* 5) Putus otomatis di SEMUA pertigaan, perempatan, & jalan melintang / menempel (cek grid RSH 3x3) -> mobil & motor TIDAK PERNAH nembus separator! */
    const cx0 = Math.floor(px / RSC), cz0 = Math.floor(pz / RSC);
    for (let ox = -1; ox <= 1; ox++) for (let oz = -1; oz <= 1; oz++) {
      for (const s of RSH.get((cx0 + ox) + ',' + (cz0 + oz)) || []) {
        if (s[5] === selfRi || s[6] > 1.2) continue;
        const dx = s[2] - s[0], dz = s[3] - s[1], l2 = dx * dx + dz * dz || 1, len = Math.sqrt(l2);
        const u = Math.max(0, Math.min(1, ((px - s[0]) * dx + (pz - s[1]) * dz) / l2));
        const d = Math.hypot(s[0] + dx * u - px, s[1] + dz * u - pz);
        const crossAng = Math.abs((btx * dx + btz * dz) / len);
        /* Jalan melintang / menyudut (pertigaan, perempatan, U-turn, mulut gang): putus dengan margin lebar +4,5 m! */
        if (crossAng < 0.84 && d < s[4] + 4.5) return true;
        /* Jalan sejajar: putus bila separator masuk ke dalam aspal jalan lain! */
        if (d < s[4] + 0.15) return true;
      }
    }
    return false;
  };
  for (let rdIdx = 0; rdIdx < ROADS.length; rdIdx++) { const rd = ROADS[rdIdx], r = rd.r, pl = rd.pl, L = pl.L, w = r.w; if (r.y || r.underpass || r.id === TOMANG_UP_GORE_ID) continue; const side = SIDEWALK.has(r.c), main = /primary|secondary/.test(r.c), bus = r.c === 'busway', seed = idNum(r.id) % 9973;
    if (bus) {
      /* Segmen busway pendek belokan simpang (<22 m) & tepi Underpass Tomang: tanpa separator (dibatasi dinding penahan beton underpass!) */
      if (L < 22 || r.id === TOMANG_UP_BUSWAY_ID) continue;
      for (let s = 6.5; s < L - 6.5; s += 1.45) {
        const [x, z, tx, tz] = pl.at(s), a = Math.atan2(-tz, tx);
        for (const sd of [-1, 1]) {
          const px = x + tz * sd * (w / 2 + 0.14), pz = z - tx * sd * (w / 2 + 0.14);
          if (cutBusSep(px, pz, rdIdx, tx, tz)) continue;
          const c = Math.round(s / 1.45) % 2 ? [0.92, 0.76, 0.12] : [0.14, 0.14, 0.15];
          add('sep', px, rd.y0, pz, a, 1.25, 0.18, 0.24, c);
        }
      }
      continue;
    }
    if (!DRIVE.has(r.c)) continue;
    for (let s = 6; s < L - 6; s += 15) for (const sd of [-1, 1]) { const [x, z, tx, tz] = pl.at(s), a = Math.atan2(-tz, tx), o = w / 2 - 0.35; if (roadNear(x + tz * sd * (o + 1.5), z - tx * sd * (o + 1.5), rd.ri ?? -2, 0.2)) continue;
      add('grate', x + tz * sd * o, rd.y0 - 0.02, z - tx * sd * o, a, 0.9, 0.05, 0.45, [0.12, 0.12, 0.13]); }
    if (!side) continue;
    for (let s = 2; s < L - 2; s += 2.05) for (const sd of [-1, 1]) { const [x, z, tx, tz] = pl.at(s), a = Math.atan2(-tz, tx), o = w / 2 + 1.75, px = x + tz * sd * o, pz = z - tx * sd * o; // tutup saluran
      if (roadNear(px, pz, -1, -0.2)) continue; add('grate', px, 0.205, pz, a, 1.95, 0.05, 0.55, [0.6, 0.59, 0.56]); }
    if (main) for (let s = 3; s < L - 3; s += 2.6) for (const sd of [-1, 1]) { if (h1(seed + Math.floor(s / 40) * 7 + sd) > 0.55) continue; const [x, z, tx, tz] = pl.at(s), o = w / 2 + 0.35, px = x + tz * sd * o, pz = z - tx * sd * o;
      if (!roadNear(px, pz, -1, 0.05)) add('bollard', px, 0.205, pz, 0, 1, 1, 1, [0.78, 0.79, 0.8]); }
    for (let s = 25 + h1(seed) * 30; s < L - 10; s += main ? 55 : 90) for (const sd of [-1, 1]) { const [x, z, tx, tz] = pl.at(s), a = Math.atan2(-tz, tx), o = w / 2 + 1.25, px = x + tz * sd * o, pz = z - tx * sd * o, q = h1(seed + s * 0.13 + sd);
      if (roadNear(px, pz, -1, 0.1)) continue;
      if (q < 0.35) { add('bench', px, 0.205, pz, a + (sd > 0 ? Math.PI : 0), 1, 1, 1, [0.55, 0.4, 0.26]); add('bin', px + tx * 1.6, 0.205, pz + tz * 1.6, 0, 1, 1, 1, h1(s) < 0.5 ? [0.92, 0.45, 0.1] : [0.15, 0.45, 0.25]); }
      else if (q < 0.6) add('sign', px, 0.205, pz, a + (sd > 0 ? -Math.PI / 2 : Math.PI / 2), 1, 1, 1, SIGNC[Math.floor(h1(s * 3) * 3)]);
      else if (q < 0.72) add('bin', px, 0.205, pz, 0, 1, 1, 1, [0.92, 0.45, 0.1]); }
    for (const e of [0, 1]) { const s = e ? L - 4 : 4; if (L < 30 || h1(seed + e) > 0.6) continue; const [x, z, tx, tz] = pl.at(s), o = w / 2 + 1.6; add('nameplate', x + tz * o, 0.205, z - tx * o, Math.atan2(-tz, tx), 1, 1, 1, [0.08, 0.42, 0.24]); } }

  /* ---- 5) lahan kosong: grid okupansi 5 m ---- */
  const G = 5, NX = Math.ceil(SW / G), NZ = Math.ceil(SD / G), OC = new Uint8Array(NX * NZ), ix = x => Math.floor((x - SX0) / G), iz = z => Math.floor((z - SZ0) / G);
  const mark = (x, z, v = 1) => { const i = ix(x), j = iz(z); if (i >= 0 && j >= 0 && i < NX && j < NZ) OC[j * NX + i] = Math.max(OC[j * NX + i], v); };
  const fillRing = (ring, v) => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of ring) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    for (let i = Math.max(0, ix(x0)); i <= Math.min(NX - 1, ix(x1)); i++) for (let j = Math.max(0, iz(z0)); j <= Math.min(NZ - 1, iz(z1)); j++) { const cx = SX0 + (i + 0.5) * G, cz = SZ0 + (j + 0.5) * G;
      if (inRing(cx, cz, ring) || inRing(cx - 2, cz - 2, ring) || inRing(cx + 2, cz + 2, ring) || inRing(cx - 2, cz + 2, ring) || inRing(cx + 2, cz - 2, ring)) OC[j * NX + i] = Math.max(OC[j * NX + i], v); } };
  const BTY = new Map(); // sel 20 m → gedung (tipe) untuk konteks
  for (const B of MODB) { fillRing(B.ring, 2); const k = Math.floor(B.c[0] / 20) + ',' + Math.floor(B.c[1] / 20); if (!BTY.has(k)) BTY.set(k, []); BTY.get(k).push(B); }
  for (const r of REC.b) if (r.lm || r.hp || r.mon) fillRing(orient(r.r.map(pts2))[0], 2);
  for (const r of REC.a) fillRing(orient(r.r.map(pts2))[0], 3);
  if (ctx.state.HIREC) fillRing(orient(ctx.state.HIREC.r.map(pts2))[0], 3);
  for (const h of HALTE_OSM) fillRing(h.rings[0], 4);
  for (const L of LENGGANG) fillRing(L.rings[0], 4);
  if (ctx.state.MONAS) { const [mx, mz] = ctx.state.MONAS.c;
    const fillBox = (x0, x1, z0, z1) => { for (let x = x0; x <= x1; x += G) for (let z = z0; z <= z1; z += G) mark(x, z, 4); };
    fillBox(mx - 78, mx + 78, mz - 78, mz + 78); fillBox(mx - 12, mx + 12, mz - 266, mz + 266); fillBox(mx - 266, mx + 266, mz - 12, mz + 12); }
  fillRing(orient([ISTANA_BOUND])[0], 4); // sterilkan seluruh Kompleks Istana Kepresidenan dari mobil/semak/properti generik acak
  fillRing(orient([MA_BOUND])[0], 4); // sterilkan Kompleks Mahkamah Agung RI dari semak/mobil acak
  /* Sterilkan koridor Tol Jakarta–Merak / Kali Grogol / Tanjung Duren Selatan dari tenda & mobil acak di lahan kosong! */
  for (let x = -4450; x <= -3840; x += G) for (let z = -205; z <= 225; z += G) mark(x, z, 3);
  /* Sterilkan Simpang Susun Tomang, Taman Sudut NE, & koridor Underpass Tomang dari parkir liar/tenda PKL generik! */
  for (let x = -3605; x <= -3340; x += G) for (let z = -545; z <= -385; z += G) mark(x, z, 4);
  for (const [a, b] of JPO_CLEAR) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let s = 0; s <= l; s += 2) { const t = l ? s / l : 0; mark(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 4); } }
  for (const rd of ROADS) { const hw = rd.r.w / 2 + (SIDEWALK.has(rd.r.c) && !rd.r.y ? 3.2 : 1.4); if (rd.r.y && rd.yfn(rd.pl.L / 2) > 4) continue;
    for (let s = 0; s <= rd.pl.L; s += 2) { const [x, z, tx, tz] = rd.pl.at(s); for (let o = -hw; o <= hw; o += 2) mark(x + tz * o, z - tx * o, 4); } }
  for (const R of RAILPL) for (let s = 0; s <= R.pl.L; s += 2) { const [x, z, tx, tz] = R.pl.at(s); for (let o = -6; o <= 6; o += 2) mark(x + tz * o, z - tx * o, 4); }
  const WAT = new Uint8Array(NX * NZ);
  for (const r of REC.w) { const p = pts2(r.p), pl = new PL(p); for (let s = 0; s <= pl.L; s += 2) { const [x, z, tx, tz] = pl.at(s); for (let o = -(r.w || 6) / 2 - 2.4; o <= (r.w || 6) / 2 + 2.4; o += 1.5) { const wx = x + tz * o, wz = z - tx * o; mark(wx, wz, 4); const wi = ix(wx), wj = iz(wz); if (wi >= 0 && wj >= 0 && wi < NX && wj < NZ) WAT[wj * NX + wi] = 1; } } }
  const onWater = (x, z) => { const wi = ix(x), wj = iz(z); return wi >= 0 && wj >= 0 && wi < NX && wj < NZ && WAT[wj * NX + wi] === 1; };
  for (const [x, z] of TREES) mark(x, z, 1);
  const near = (x, z, R) => { let best = null, bd = R; for (let a = Math.floor((x - R) / 20); a <= Math.floor((x + R) / 20); a++) for (let b = Math.floor((z - R) / 20); b <= Math.floor((z + R) / 20); b++) for (const B of BTY.get(a + ',' + b) || []) { const d = Math.hypot(B.c[0] - x, B.c[1] - z) - Math.sqrt(B.A) / 2; if (d < bd) { bd = d; best = B; } } return best ? [best, bd] : null; };
  let nEmpty = 0;
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const oc = OC[j * NX + i]; if (oc > 1) continue; nEmpty++; const x = SX0 + (i + 0.5) * G, z = SZ0 + (j + 0.5) * G, q = h1(i * 131.7 + j * 71.3), q2 = h1(i * 17.1 + j * 191.3);
    const nb = near(x, z, 40), B = nb && nb[0], d = nb ? nb[1] : 99, typ = B ? B.typ : '';
    const rs = roadNear(x, z, -1, 4.5); // sisi jalan → pagar
    const ang = rs ? Math.atan2(-(rs[3] - rs[1]), rs[2] - rs[0]) : (B ? -ARCH.obb(B.ring).a : q * 6.28);
    const park = B && d < 30 && d > 6 && /kantor|hotel|komersial|apartemen/.test(typ), yard = B && d < 14, nz = vn(x * 0.031, z * 0.027), v = 0.07 * (nz - 0.5) + 0.012 * (q2 - 0.5);
    if (0) add('turf', x, 0.0, z, 0, G + 0.02, 0.05, G + 0.02, park ? [0.34 + v, 0.34 + v, 0.35 + v] : yard ? (vn(x * 0.09, z * 0.08) < 0.5 ? [0.66 + v, 0.64 + v, 0.6 + v] : [0.4 + v, 0.52 + v, 0.27]) : [0.42 + v, 0.5 + v * 1.5, 0.28 + v]);
    if (oc) continue; // sel berpohon: hanya permukaan tanah
    if (park && q2 > 0.3) add('sep', x, 0.05, z, ang + Math.PI / 2, 4.6, 0.012, 0.1, [0.92, 0.92, 0.9]); // garis parkir
    if (false && rs && B && d < 18 && typ !== 'kampung' && q2 < 0.9) { /* potongan pagar per sel 5 m dimatikan: terputus-putus & tidak mengikuti batas persil → berantakan. Pagar yang ada = barrier OSM */ for (let k = -2; k <= 2; k += 1) { const c = Math.cos(-ang), s = Math.sin(-ang); add('fence', x + c * k, 0, z + s * k, ang, 1, 1, 1, typ === 'ruko' || typ === 'rumah' ? [0.86, 0.84, 0.78] : [0.75, 0.75, 0.72]); } continue; }
    if (park) { // halaman parkir aspal: 2 mobil per sel searah jalan/gedung (tanpa semak hijau tumbuh di atas aspal parkir!)
      for (const k of [-1.25, 1.25]) { if (h1(q * 9 + k) > 0.72) continue; const c = Math.cos(-ang), s = Math.sin(-ang); add('car', x + c * k, 0.02, z + s * k, ang + Math.PI / 2, 1, 1, 1, CARC[Math.floor(h1(q * 31 + k) * CARC.length)]); }
      continue; }
    if (B && d < 14) { // pekarangan: semak hanya di halaman rumah tinggal (Menteng/permukiman), bukan di halaman beton kantor/stasiun/ruko/komersial
      if (typ === 'rumah' && !rs && d >= 2.2 && q < 0.34) for (let k = 0; k < 2; k++) add('shrub', x + (h1(q + k) - 0.5) * 3.2, 0, z + (h1(q * 3 + k) - 0.5) * 3.2, h1(k + q) * 6, 0.85 + h1(q * 7 + k) * 0.7, 0.7 + h1(q * 5 + k) * 0.6, 0.85 + h1(q * 2 + k) * 0.7, [0.20 + 0.09 * h1(k), 0.33 + 0.10 * h1(q + k), 0.13]);
      continue; }
    /* lahan kosong urban di zona kampung/ruko/mixed: isi jadi kantong parkir liar (mobil + motor + tenda pos karcis) agar tidak ada petak tanah kosong steril! */
    const znE = ctx.state.ZONEAT(x, z);
    if ((znE === 'kampung' || znE === 'ruko' || znE === 'mixed') && d >= 4 && !onWater(x, z)) {
      const c = Math.cos(-ang), s = Math.sin(-ang);
      if (q < 0.38) {
        add('car', x, 0.02, z, ang + Math.PI / 2, 1, 1, 1, CARC[Math.floor(h1(q * 29) * CARC.length)]);
      } else if (q < 0.66) {
        for (let m0 = -1; m0 <= 1; m0++) if (h1(q * 13 + m0) < 0.75) add('moto', x + c * m0 * 1.15, 0.02, z + s * m0 * 1.15, ang + Math.PI / 2, 1, 1, 1, CARC[Math.floor(h1(q * 19 + m0) * CARC.length)]);
      } else if (q < 0.73) {
        add('pklTent', x, 0.02, z, ang, 1, 1, 1, [[0.14, 0.38, 0.78], [0.84, 0.44, 0.16], [0.14, 0.50, 0.30]][Math.floor(q * 37) % 3]);
      } else if (q < 0.82) {
        add('shrub', x + (h1(q) - 0.5) * 2.4, 0, z + (h1(q * 5) - 0.5) * 2.4, q * 6, 1.0, 0.75, 1.0, [0.22, 0.34, 0.14]);
      }
      continue;
    }
    if (typ === 'rumah' && !rs && q < 0.28) { for (let k = 0; k < 2; k++) add('shrub', x + (h1(q + k) - 0.5) * 3.0, 0, z + (h1(q * 3 + k) - 0.5) * 3.0, h1(k + q) * 6, 1.1 + h1(q * 7 + k) * 0.9, 0.65 + h1(q * 5 + k) * 0.6, 1.1 + h1(q * 2 + k) * 0.9, [0.23, 0.35 + 0.08 * h1(k + q), 0.14]); } }

  /* ---- 5B) HAMPARAN SEMAK RENDAH RIMBUN TAMAN RAWA KEPA (w28931539) MENGAPIT JL. TOMANG RAYA (1.3–2.3 m, 100% bebas badan jalan & EZ Padel!) ---- */
  {
    const rkAr = REC.a.find(a => a.id === 'w28931539');
    if (rkAr) {
      const rg = orient(rkAr.r.map(pts2))[0];
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
      for (const [x, z] of rg) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
      for (let gx = x0 + 2; gx < x1 - 2; gx += 2.6) {
        for (let gz = z0 + 2; gz < z1 - 2; gz += 2.6) {
          const px = gx + (h1(gx * 0.37 + gz * 0.19) - 0.5) * 1.8;
          const pz = gz + (h1(gz * 0.43 + gx * 0.23) - 0.5) * 1.8;
          if (!inRing(px, pz, rg) || onWater(px, pz) || roadNear(px, pz, -1, 2.0)) continue;
          if (Math.hypot(px + 2608.7, pz + 966.4) < 17 || Math.hypot(px + 2686.2, pz + 1034.9) < 17) continue;
          const q = h1(px * 0.71 + pz * 0.53);
          const sw = 2.55 + q * 1.45, sh = 1.65 + h1(px * 1.1 - pz * 0.3) * 0.95;
          const colS = [0.14 + 0.11 * h1(q * 7), 0.28 + 0.15 * h1(q * 11), 0.10 + 0.06 * h1(q * 13)];
          add('shrub', px, 0, pz, q * 6.28, sw, sh, sw * (0.85 + 0.28 * h1(q * 5)), colS);
        }
      }
    }
  }

  /* ---- 6) depan ruko: motor berjajar & gerobak PKL (muka depan = sisi yang menghadap jalan) ---- */
  for (const B of MODB) { if (B.typ !== 'ruko') continue; const ring = B.ring; for (let k = 0; k < ring.length; k++) { const a = ring[k], b = ring[(k + 1) % ring.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 3) continue;
    const t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [t[1], -t[0]], m = [(a[0] + b[0]) / 2 + n[0] * 3.2, (a[1] + b[1]) / 2 + n[1] * 3.2]; if (!roadNear(m[0] + n[0] * 3, m[1] + n[1] * 3, -1, 2)) continue;
    const ang = Math.atan2(n[0], n[1]) - Math.PI / 2;
    for (let u = 0.8; u < l - 0.8; u += 0.85) if (h1(B.seed + u * 3) < 0.5 && !roadNear(a[0] + t[0] * u + n[0] * 2.6, a[1] + t[1] * u + n[1] * 2.6, -1, 0.4)) add('moto', a[0] + t[0] * u + n[0] * 2.6, 0.02, a[1] + t[1] * u + n[1] * 2.6, ang + Math.PI / 2, 1, 1, 1, CARC[Math.floor(h1(B.seed * 2 + u) * CARC.length)]);
    if (h1(B.seed * 5.3) < 0.22 && !roadNear(m[0] + t[0] * (l * 0.2), m[1] + t[1] * (l * 0.2), -1, 0.6)) add('cart', m[0] + t[0] * (l * 0.2), 0.02, m[1] + t[1] * (l * 0.2), Math.atan2(-t[1], t[0]), 1, 1, 1, SIGNC[Math.floor(h1(B.seed) * 3)]); } }

  /* ---- 6B) PARKIR TEPI JALAN ALA INDONESIA (motor berjajar serong & mobil parkir paralel di pinggir jalan luar / bahu jalan / sekitar mall & ruko):
     Hadir natural di Jl. Teluk Betung, Jl. H.M. Saleh Ishak (sekeliling Grand Indonesia & Plaza Indonesia), jalan sekunder/tersier/lokal & ruko;
     steril dari Kompleks Istana, Mahkamah Agung, pelataran Monas, Bundaran HI, halte TJ, jalur busway, & tidak pernah menabrak dinding gedung! ---- */
  {
    const OCC_G = new Map(), ogk = (x, z) => Math.floor(x / 40) + ',' + Math.floor(z / 40);
    for (const rg of OCC) {
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
      for (const [x, z] of rg) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; }
      for (let i = Math.floor(x0 / 40); i <= Math.floor(x1 / 40); i++) for (let j = Math.floor(z0 / 40); j <= Math.floor(z1 / 40); j++) {
        const k = i + ',' + j; if (!OCC_G.has(k)) OCC_G.set(k, []); OCC_G.get(k).push(rg);
      }
    }
    const inBld = (x, z, pad = 0.8) => {
      const arr = OCC_G.get(ogk(x, z)); if (!arr) return false;
      for (const rg of arr) {
        if (inRing(x, z, rg) || inRing(x + pad, z, rg) || inRing(x - pad, z, rg) || inRing(x, z + pad, rg) || inRing(x, z - pad, rg)) return true;
      }
      return false;
    };
    const isSterile = (x, z) => inRing(x, z, ISTANA_BOUND) || inRing(x, z, MA_BOUND) || (ctx.state.MONAS && Math.abs(x - ctx.state.MONAS.c[0]) < 275 && Math.abs(z - ctx.state.MONAS.c[1]) < 275)
      || (ctx.state.HIREC && Math.hypot(x - ctx.state.HI.c[0], z - ctx.state.HI.c[1]) < 66)
      || STOPS.some(st => Math.hypot(st.x - x, st.z - z) < 10) || HALTE_OSM.some(h => Math.hypot(h.c[0] - x, h.c[1] - z) < 14);
    const MOTOC = [[0.11, 0.12, 0.13], [0.92, 0.92, 0.9], [0.68, 0.12, 0.12], [0.14, 0.24, 0.46], [0.42, 0.44, 0.47], [0.16, 0.17, 0.19], [0.09, 0.56, 0.3], [0.82, 0.84, 0.85]];
    const TAXIC = [0.16, 0.44, 0.82];
    const PARK_ROAD = /^(secondary|tertiary|residential|unclassified|service)$/;
    for (let ri = 0; ri < ROADS.length; ri++) {
      const rd = ROADS[ri], r = rd.r;
      if (r.y || !PARK_ROAD.test(r.c || '')) continue;
      const pl = rd.pl, L = pl.L, w = r.w || 5;
      if (L < 22) continue;
      const nm = r.n || '', nearGI = /Teluk Betung|Saleh Ishak|Kebon Kacang|Mashabi|Imam Bonjol|Sutan Syahrir/i.test(nm) || (pl.p[0][0] > -980 && pl.p[0][0] < -470 && pl.p[0][1] > 1140 && pl.p[0][1] < 1480);
      const rSeed = (idNum(r.id) % 9973) || (ri * 17 + 3);
      const hasSW = SIDEWALK.has(r.c);
      for (const sd of [-1, 1]) {
        /* pilih kantong parkir per ruas supaya organik, bukan penuh membosankan sepanjang kota */
        let s = 10 + h1(rSeed + sd * 3.1) * 9;
        while (s < L - 11) {
          const roll = h1(rSeed * 1.3 + s * 0.19 + sd * 7.7);
          const pMoto = nearGI ? 0.52 : 0.32;
          const pCar = nearGI ? 0.86 : 0.62;
          if (roll < pMoto) {
            /* DERET MOTOR PARKIR TEPI JALAN (5–11 unit serong ~72° khas parkir pinggir jalan & mangkal ojol Indonesia) */
            const cnt = (nearGI ? 6 : 4) + Math.floor(h1(rSeed + s * 0.71) * 6);
            const oM = hasSW ? (w / 2 + 1.15) : (w / 2 + 0.55);
            const yM = hasSW ? 0.21 : (rd.y0 + 0.01);
            for (let m = 0; m < cnt && s < L - 10; m++, s += 1.02) {
              const [x, z, tx, tz] = pl.at(s);
              const px = x + tz * sd * oM, pz = z - tx * sd * oM;
              if (isSterile(px, pz) || inBld(px, pz, 0.9) || roadNear(px, pz, ri, 0.15)) continue;
              const a = Math.atan2(-tz, tx) + (sd > 0 ? -1.24 : 1.90) + (h1(s * 9.3 + m) - 0.5) * 0.16;
              const isOjol = h1(rSeed + s * 2.1 + m) < (nearGI ? 0.26 : 0.14);
              const cM = isOjol ? [0.09, 0.56, 0.3] : MOTOC[Math.floor(h1(rSeed + s * 4.7 + m) * MOTOC.length)];
              add('roadMoto', px, yM, pz, a, 1, 1, 1, cM);
            }
            s += 9 + h1(rSeed + s * 0.43) * 18;
          } else if (roll < pCar && w >= 5.0) {
            /* DERET MOBIL PARKIR PARALEL DI BAHU / APRON TEPI JALAN (2–5 unit, termasuk antrean taksi biru di sekitar GI/HI) */
            const cnt = (nearGI ? 3 : 2) + Math.floor(h1(rSeed + s * 0.53) * 3);
            const onEdge = (w >= 7.2 && !hasSW) || (nearGI && w >= 6.0);
            const oC = onEdge ? (w / 2 - 0.65) : (w / 2 + 1.35);
            const yC = onEdge ? (rd.y0 + 0.01) : 0.205;
            for (let m = 0; m < cnt && s < L - 12; m++, s += 5.9 + h1(s * 1.7) * 0.9) {
              const [x, z, tx, tz] = pl.at(s);
              const px = x + tz * sd * oC, pz = z - tx * sd * oC;
              if (isSterile(px, pz) || inBld(px, pz, 1.5) || roadNear(px, pz, ri, 0.35)) continue;
              const a = Math.atan2(-tz, tx) + (sd < 0 ? Math.PI : 0) + (h1(s * 3.7 + m) - 0.5) * 0.06;
              const isTaxi = nearGI && h1(rSeed + s * 6.1 + m) < 0.28;
              const cC = isTaxi ? TAXIC : CARC[Math.floor(h1(rSeed + s * 5.3 + m) * CARC.length)];
              add('roadCar', px, yC, pz, a, 1, 1, 1, cC);
            }
            s += 12 + h1(rSeed + s * 0.61) * 22;
          } else {
            s += 14 + h1(rSeed + s * 0.89) * 20;
          }
        }
      }
    }
    /* klaster tambahan khusus drop-off / kantong parkir luar Grand Indonesia West Mall, East Mall & Jl. Teluk Betung (di tepi luar jalan, bebas gedung) */
    const giBays = [
      /* sepanjang Jl. Teluk Betung bawah Skybridge & tepi East/West Mall */
      [-757.5, 1236, 0, 1, 10, 'moto'], [-739.5, 1236, 0, 1, 8, 'moto'],
      [-760.5, 1306, -0.32, 0.95, 9, 'moto'], [-704.0, 1318, 0.42, 0.91, 9, 'moto'],
      /* tepi utara Jl. H.M. Saleh Ishak di depan East Mall & West Mall (antrean ojol & mobil drop-off) */
      [-648, 1205, 1, 0.14, 11, 'moto'], [-828, 1213, 1, 0.08, 10, 'moto'], [-888, 1216, 1, 0, 9, 'moto'],
      [-618, 1207, 1, 0.14, 3, 'car'], [-865, 1214, 1, 0.05, 4, 'car'], [-930, 1206, 1, 0, 3, 'car'],
      /* sisi Thamrin / Sudirman apron luar East Mall (antrean taksi & mobil jemputan) */
      [-517.5, 1412, -0.08, 0.996, 4, 'car'], [-519.2, 1444, -0.03, 0.999, 8, 'moto'],
      /* apron luar Plaza Indonesia (Jl. H.M. Saleh Ishak & sisi belakang Kebon Kacang) */
      [-645, 1172, -0.99, -0.14, 9, 'moto'], [-695, 1164, -0.99, -0.14, 4, 'car'],
    ];
    for (const [bx0, bz0, tx, tz, cnt, kind] of giBays) {
      const ang = Math.atan2(-tz, tx), step = kind === 'moto' ? 1.05 : 5.7;
      for (let k = 0; k < cnt; k++) {
        const px = bx0 + tx * k * step, pz = bz0 + tz * k * step;
        if (inBld(px, pz, kind === 'moto' ? 0.85 : 1.45) || roadNear(px, pz, -1, 0.15)) continue;
        if (kind === 'moto') {
          const isOjol = k % 3 === 0;
          add('roadMoto', px, 0.21, pz, ang + Math.PI / 2 - 0.25 + (h1(k * 7.1 + bx0) - 0.5) * 0.15, 1, 1, 1, isOjol ? [0.09, 0.56, 0.3] : MOTOC[k % MOTOC.length]);
        } else {
          const isTaxi = k % 2 === 0;
          add('roadCar', px, 0.205, pz, ang, 1, 1, 1, isTaxi ? TAXIC : CARC[k % CARC.length]);
        }
      }
    }

    /* ---- 6C) KEHIDUPAN JALANAN JAKARTA PUSAT SE-KOTA:
       Koridor kuliner Kebon Kacang & seluruh zona kampung/ruko/mixed/hub (Petojo, Cideng, Tanah Abang, Kwitang, Senen, Kramat, Kebon Sirih, Cikini):
       tenda PKL, gerobak bakso/mie ayam berpayung & lampu hangat, pangkalan ojol, gerobak sampah RT, plus parkir motor tepi gang rapat! ---- */
    const PKLC = [[0.14, 0.38, 0.78], [0.9, 0.44, 0.14], [0.12, 0.58, 0.3], [0.82, 0.2, 0.18]];
    const CARTC = [[0.14, 0.44, 0.78], [0.58, 0.38, 0.22], [0.84, 0.22, 0.18], [0.18, 0.56, 0.34], [0.88, 0.62, 0.14]];
    const PKL_BULBS = [], usedPKL = [];
    const freePKL = (x, z, r = 3.8) => !usedPKL.some(p => Math.hypot(p[0] - x, p[1] - z) < r);
    for (let ri = 0; ri < ROADS.length; ri++) {
      const rd = ROADS[ri], r = rd.r;
      if (r.y || !/^(tertiary|residential|living_street|unclassified|service)$/.test(r.c || '')) continue;
      const pl = rd.pl, L = pl.L, w = r.w || 3.5;
      if (L < 18) continue;
      const pMid = pl.at(L * 0.5), znR = ctx.state.ZONEAT(pMid[0], pMid[1]);
      const inKK = pMid[0] >= -1110 && pMid[0] <= -725 && pMid[1] >= 920 && pMid[1] <= 1450;
      const isKampOrRuko = inKK || znR === 'kampung' || znR === 'ruko' || znR === 'mixed' || znR === 'hub';
      if (!isKampOrRuko) continue;
      const rSeed = (idNum(r.id) % 9973) || (ri * 29 + 7);
      const isLiving = r.c === 'living_street' || r.c === 'service';
      const dens = inKK ? 1.0 : znR === 'kampung' ? 0.92 : znR === 'ruko' ? 0.78 : 0.55;
      for (const sd of [-1, 1]) {
        let s = 6 + h1(rSeed + sd * 5.1) * 7;
        while (s < L - 7) {
          const [x, z, tx, tz] = pl.at(s), a = Math.atan2(-tz, tx);
          const roll = h1(rSeed * 2.1 + s * 0.23 + sd * 11.3);
          if (!isLiving && roll < 0.22 * dens) {
            /* DERET TENDA PKL / WARUNG KULINER (2–3 tenda + lampu bohlam hangat malam + motor pembeli!) */
            const nT = inKK ? (2 + Math.floor(h1(rSeed + s * 0.41) * 2)) : (1 + Math.floor(h1(rSeed + s * 0.41) * 2));
            const oT = w / 2 + 1.55;
            for (let k = 0; k < nT && s < L - 8; k++, s += 3.9) {
              const [tx0, tz0, dtx, dtz] = pl.at(s);
              const px = tx0 + dtz * sd * oT, pz = tz0 - dtx * sd * oT;
              if (isSterile(px, pz) || inBld(px, pz, 1.55) || roadNear(px, pz, ri, 0.12) || !freePKL(px, pz, 3.4)) continue;
              const ta = Math.atan2(-dtz, dtx) + (sd > 0 ? Math.PI : 0);
              add('pklTent', px, 0.12, pz, ta, 1, 1, 1, PKLC[Math.floor(h1(rSeed + s + k * 3.7) * PKLC.length)]);
              PKL_BULBS.push([px, 2.08, pz]);
              usedPKL.push([px, pz]);
              for (let m = 0; m < 3; m++) {
                const mx = px + dtx * (2.2 + m * 0.92) - dtz * sd * 0.45, mz = pz + dtz * (2.2 + m * 0.92) + dtx * sd * 0.45;
                if (!inBld(mx, mz, 0.85) && !roadNear(mx, mz, ri, 0.08)) add('roadMoto', mx, 0.12, mz, ta + 1.25 + (h1(mx + m) - 0.5) * 0.2, 1, 1, 1, MOTOC[Math.floor(h1(mx * 3 + m) * MOTOC.length)]);
              }
            }
            s += 13 + h1(rSeed + s) * 16;
          } else if (roll < 0.48 * dens) {
            /* GEROBAK JUALAN KAKI LIMA (bakso / mie ayam / siomay / martabak + payung + kursi plastik + bohlam malam!) */
            const oC = w / 2 + (isLiving ? 0.92 : 1.18);
            const px = x + tz * sd * oC, pz = z - tx * sd * oC;
            if (!isSterile(px, pz) && !inBld(px, pz, 1.05) && !roadNear(px, pz, ri, 0.08) && freePKL(px, pz, 5.2)) {
              const ca = a + (sd > 0 ? Math.PI : 0);
              add('cart', px, 0.08, pz, ca, 1, 1, 1, CARTC[Math.floor(h1(rSeed + s * 1.9) * CARTC.length)]);
              PKL_BULBS.push([px, 1.55, pz]);
              usedPKL.push([px, pz]);
              s += 14 + h1(rSeed + s * 0.6) * 16;
            } else s += 9;
          } else if (roll < 0.60 * dens) {
            /* PANGKALAN OJOL (tenda hijau ojol + barisan motor ojol!) */
            const oO = w / 2 + 1.35;
            const px = x + tz * sd * oO, pz = z - tx * sd * oO;
            if (!isSterile(px, pz) && !inBld(px, pz, 1.45) && !roadNear(px, pz, ri, 0.12) && freePKL(px, pz, 11.0)) {
              add('ojolHub', px, 0.12, pz, a + (sd > 0 ? Math.PI : 0), 1, 1, 1, [0.08, 0.58, 0.3]);
              PKL_BULBS.push([px, 2.15, pz]);
              usedPKL.push([px, pz]);
              for (let m = 0; m < 6; m++) {
                const ms = s + 2.2 + m * 0.96; if (ms >= L - 6) break;
                const [mx0, mz0, mtx, mtz] = pl.at(ms);
                const mx = mx0 + mtz * sd * (w / 2 + 0.72), mz = mz0 - mtx * sd * (w / 2 + 0.72);
                if (inBld(mx, mz, 0.8) || roadNear(mx, mz, ri, 0.08)) continue;
                const isOj = h1(rSeed + ms * 3.1 + m) < 0.58;
                add('roadMoto', mx, 0.12, mz, Math.atan2(-mtz, mtx) + (sd > 0 ? -1.25 : 1.9) + (h1(ms * 7) - 0.5) * 0.18, 1, 1, 1, isOj ? [0.09, 0.58, 0.3] : MOTOC[m % MOTOC.length]);
              }
              s += 22 + h1(rSeed + s * 0.7) * 20;
            } else s += 11;
          } else if (isLiving && roll < 0.84) {
            /* PARKIR MOTOR RAPAT KHAS GANG KAMPUNG JAKARTA (3–6 motor sejajar tepi gang + sesekali gerobak sampah RT!) */
            if (h1(rSeed + s * 4.3) < 0.18) {
              const gx = x + tz * sd * (w / 2 + 0.85), gz = z - tx * sd * (w / 2 + 0.85);
              if (!isSterile(gx, gz) && !inBld(gx, gz, 0.95) && !roadNear(gx, gz, ri, 0.08) && freePKL(gx, gz, 8)) {
                add('trash', gx, 0.06, gz, a + (sd > 0 ? Math.PI : 0), 1, 1, 1, [0.18, 0.44, 0.28]);
                usedPKL.push([gx, gz]);
              }
            }
            const nM = 2 + Math.floor(h1(rSeed + s * 0.5) * 5);
            for (let m = 0; m < nM && s < L - 6; m++, s += 1.08) {
              const [mx0, mz0, mtx, mtz] = pl.at(s);
              const mx = mx0 + mtz * sd * (w / 2 + 0.45), mz = mz0 - mtx * sd * (w / 2 + 0.45);
              if (inBld(mx, mz, 0.78) || roadNear(mx, mz, ri, 0.05)) continue;
              const isOj = h1(rSeed + s * 2.7 + m) < 0.25;
              add('roadMoto', mx, 0.06, mz, Math.atan2(-mtz, mtx) + (sd > 0 ? -1.32 : 1.82) + (h1(s * 5.3) - 0.5) * 0.2, 1, 1, 1, isOj ? [0.09, 0.56, 0.3] : MOTOC[Math.floor(h1(s * 3.9 + m) * MOTOC.length)]);
            }
            s += 9 + h1(rSeed + s * 0.33) * 12;
          } else {
            s += 12 + h1(rSeed + s * 0.77) * 14;
          }
        }
      }
    }
    window.__pklBulbs = PKL_BULBS;
  }

  /* ---- 7) UTILITAS & AKTIVITAS JALAN JAKARTA (TIANG PLN + GULUNGAN KABEL SEMRAWUT + TRAFO + GAPURA GANG + POS KAMLING + WARUNG SIMPANG):
     Semua LOD diturunkan agar langsung terlihat di zoom jalan/lingkungan, bukan tersembunyi! ---- */
  {
    const W1 = [1, 1, 1], ZC = [0.72, 0.72, 0.7], PKL_BULBS = window.__pklBulbs || [];
    /* tiang listrik beton PLN + 2 palang isolator + gulungan kabel fiber hitam melingkar khas Jakarta + lengan lampu gang! */
    U.pole = M([
      col(cy(0.16, 0.10, 9.4, 8), W1),
      col(bx(1.8, 0.1, 0.1, 0, 8.75, 0), [0.46, 0.48, 0.5]),
      col(bx(1.3, 0.09, 0.09, 0, 7.85, 0), [0.46, 0.48, 0.5]),
      ...[-0.75, 0, 0.75].map(x => col(cy(0.05, 0.035, 0.22, 6, x, 8.82, 0), [0.75, 0.55, 0.45])),
      (() => { const g = new THREE.TorusGeometry(0.42, 0.065, 6, 14).rotateY(Math.PI / 2).translate(0.18, 6.25, 0); g.deleteAttribute('uv'); return colorize(g.toNonIndexed(), () => [0.11, 0.12, 0.14]); })(), // gulungan kabel fiber hitam!
      col(bx(0.08, 0.08, 1.35, 0, 7.35, 0.65), [0.5, 0.52, 0.54]), col(bx(0.24, 0.12, 0.42, 0, 7.3, 1.28), [0.85, 0.86, 0.84]), // lampu gang
    ]);
    U.trafo = M([col(bx(1.35, 0.09, 0.75, 0, 5.2, 0.35), [0.45, 0.47, 0.5]), ...[-0.32, 0.32].map(x => col(cy(0.26, 0.26, 0.82, 10, x, 5.28, 0.38), [0.60, 0.62, 0.64])), col(bx(0.54, 0.68, 0.32, 0, 1.25, 0.22), [0.58, 0.60, 0.62])]);
    U.cabinet = col(bx(0.9, 1.25, 0.45, 0, 0.625, 0), W1);
    U.manhole = col(cy(0.36, 0.36, 0.03, 12), W1);
    /* warung kelontong / warkop / warteg lengkap spanduk, deret sachet gantung, meja etalase, & kursi plastik */
    U.warung = M([
      col(bx(2.65, 1.0, 1.5, 0, 0.5, 0), W1), col(bx(2.65, 2.35, 0.08, 0, 1.18, -0.72), W1),
      ...[-1.26, 1.26].map(x => col(bx(0.08, 2.42, 0.08, x, 1.21, 0.74), [0.28, 0.28, 0.3])),
      (() => { const g = new THREE.BoxGeometry(3.3, 0.06, 2.75).rotateX(0.14).translate(0, 2.48, 0.12); g.deleteAttribute('uv'); return colorize(g.toNonIndexed(), () => ZC); })(),
      col(bx(2.55, 0.48, 0.05, 0, 2.16, 1.02), [0.96, 0.86, 0.18]), // spanduk kuning cerah
      ...[-0.9, -0.45, 0, 0.45, 0.9].map((x, k) => col(bx(0.22, 0.44, 0.08, x, 1.56, 0.76), [[0.88,0.2,0.16],[0.18,0.48,0.82],[0.94,0.78,0.12],[0.2,0.62,0.34],[0.9,0.46,0.12]][k])), // rentengan sachet warung
      ...[-0.82, 0, 0.82].map(x => col(cy(0.17, 0.17, 0.44, 8, x, 0, 1.32), [0.18, 0.44, 0.76])),
    ]);
    U.tent = M([...[[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]].map(([x, z]) => col(cy(0.03, 0.03, 2.2, 5, x, 0, z), [0.3, 0.3, 0.3])),
      (() => { const g = new THREE.ConeGeometry(2.1, 0.8, 4, 1, false).rotateY(Math.PI / 4).translate(0, 2.6, 0); g.deleteAttribute('uv'); return colorize(g.toNonIndexed(), () => [1, 1, 1]); })()]);
    U.dirsign = M([col(cy(0.12, 0.12, 6.4, 8), [0.6, 0.62, 0.64]), col(bx(0.1, 0.1, 3.6, 0, 6.1, 1.7), [0.6, 0.62, 0.64]), col(bx(0.08, 1.4, 3.0, 0.08, 5.2, 2.0), [0.05, 0.42, 0.24]), col(bx(0.09, 1.2, 2.8, 0.1, 5.2, 2.0), [0.08, 0.5, 0.3])]);
    for (const k of ['pole', 'trafo', 'cabinet', 'manhole', 'warung', 'tent', 'dirsign']) I[k] = [];
    Object.assign(LOD, { pole: [1.6, 420, false], trafo: [1.6, 420, false], cabinet: [1.8, 420, false], manhole: [2.6, 420, false], warung: [1.0, 420, true], tent: [1.1, 420, true], dirsign: [1.5, 420, true] });
    const onB = (x, z) => { const i = ix(x), j = iz(z); return i >= 0 && j >= 0 && i < NX && j < NZ && OC[j * NX + i] === 2; };
    const POLEZ = new Set(['kampung', 'ruko', 'mixed', 'inst', 'hub']) /* civic & Menteng utama: kabel bawah tanah → tanpa tiang */, LOCAL = /^(residential|tertiary|unclassified|living_street|service)/;
    const CAB = [], DROP = []; let nPole = 0, nGap = 0, nPos = 0;
    for (const rd of ROADS) { const r = rd.r; if (r.y || !LOCAL.test(r.c || '')) continue; const pl = rd.pl, L = pl.L; if (L < 18) continue; const rN = idNum(r.id), sd = rN % 2 ? 1 : -1; let prev = null, k = 0;
      const isGang = r.c === 'living_street' || r.c === 'service';
      const stepP = isGang ? 22 : 28;
      for (let s = 5 + h1(rN) * 8; s < L - 3; s += stepP + h1(s) * 5) { const [x, z, tx, tz] = pl.at(s), o = r.w / 2 + (SIDEWALK.has(r.c) ? 2.4 : 0.48), px = x + tz * sd * o, pz = z - tx * sd * o, zn = ctx.state.ZONEAT(px, pz);
        if (!POLEZ.has(zn) || onB(px, pz) || roadNear(px, pz, -1, -0.18) || window.__elevDeckAt?.(px, pz, 3.0)) { prev = null; continue; } const a = Math.atan2(-tz, tx);
        add('pole', px, 0, pz, a, 1, 1, 1, [0.76, 0.75, 0.72]); nPole++; const top = [px, 8.78, pz], arm = [tx, tz];
        if (prev && Math.hypot(prev[0][0] - px, prev[0][2] - pz) < 42 && !window.__segHitsElevDeck?.(prev[0][0], prev[0][2], top[0], top[2], 2.5)) {
          /* 3 kabel listrik atas + 2 kabel fiber/telkom semrawut menggantung lebih rendah khas Jakarta! */
          for (const off of [-0.72, 0, 0.72]) CAB.push([prev[0][0] + prev[1][0] * off, prev[0][1], prev[0][2] + prev[1][1] * off, top[0] + arm[0] * off, top[1], top[2] + arm[1] * off, 0.55 + h1(s + off) * 0.25]);
          for (const dy of [1.1, 1.9]) CAB.push([prev[0][0] + prev[1][0] * 0.2, prev[0][1] - dy, prev[0][2] + prev[1][1] * 0.2, top[0] + arm[0] * 0.2, top[1] - dy, top[2] + arm[1] * 0.2, 0.95 + h1(s + dy) * 0.45]);
        }
        if (++k % 5 === 2) add('trafo', px, 0, pz, a + (sd > 0 ? 0 : Math.PI), 1, 1, 1, [1, 1, 1]);
        if (zn === 'kampung' || zn === 'ruko' || zn === 'mixed') for (const d2 of [-1, 1]) { if (h1(s * 3 + d2) > 0.72) continue; const bx2 = px + tz * sd * 4.5 + tx * d2 * 3, bz2 = pz - tx * sd * 4.5 + tz * d2 * 3; if (onB(bx2, bz2) && !window.__segHitsElevDeck?.(top[0], top[2], bx2, bz2, 2.0)) DROP.push([top[0], 7.4, top[2], bx2 - tz * sd * 0.8, 3.6 + h1(s + d2) * 1.6, bz2 + tx * sd * 0.8, 0.35]); }
        prev = [top, arm]; }
      for (let s = 20; s < L - 10; s += 45) { const [x, z, tx, tz] = pl.at(s); add('manhole', x + tz * r.w * 0.18, rd.y0 + 0.005, z - tx * r.w * 0.18, 0, 1, 1, 1, [0.22, 0.22, 0.23]); } }
    /* simpang: titik ujung ruas yang dipakai ≥ 3 ruas → warung/gerobak, POS KAMLING, & GAPURA GANG KAMPUNG! */
    const NODE = new Map(), nk = (x, z) => Math.round(x / 3) + ',' + Math.round(z / 3);
    for (const rd of ROADS) { if (rd.r.y) continue; for (const e of [0, 1]) { const [x, z, tx, tz] = rd.pl.at(e ? rd.pl.L : 0), k = nk(x, z); if (!NODE.has(k)) NODE.set(k, { x, z, ro: [] }); NODE.get(k).ro.push({ rd, e, tx: e ? -tx : tx, tz: e ? -tz : tz }); } }
    let nW = 0, nSign = 0;
    const usedGap = [], usedPos = [];
    for (const nd of NODE.values()) { if (nd.ro.length < 3) continue; const zn = ctx.state.ZONEAT(nd.x, nd.z), q = h1(nd.x * 0.37 + nd.z * 0.11);
      if ((zn === 'kampung' || zn === 'ruko' || zn === 'mixed') && q < 0.72) { const A0 = nd.ro[0], A1 = nd.ro[1], bis = [A0.tx + A1.tx, A0.tz + A1.tz], bl = Math.hypot(...bis) || 1, w = Math.max(A0.rd.r.w, A1.rd.r.w) / 2 + 2.8;
        const cx = nd.x + bis[0] / bl * w * 1.35, cz = nd.z + bis[1] / bl * w * 1.35; /* sudut di antara dua ruas, di luar badan jalan */
        if (!onB(cx, cz) && !roadNear(cx, cz, -1, 0.35)) { const a = Math.atan2(-A0.tz, A0.tx);
          if ((zn === 'kampung' || zn === 'mixed') && q < 0.32 && !usedPos.some(p => Math.hypot(p[0] - cx, p[1] - cz) < 42)) {
            /* POS KAMLING / GARDU RONDA di sudut gang kampung! */
            add('poskam', cx, 0.02, cz, a, 1, 1, 1, [0.92, 0.90, 0.84]);
            PKL_BULBS.push([cx, 2.25, cz]); usedPos.push([cx, cz]); nPos++;
          } else {
            add(q < 0.42 ? 'warung' : 'cart', cx, 0.02, cz, a, 1, 1, 1, SIGNC[Math.floor(q * 9) % 3]);
            PKL_BULBS.push([cx, 1.95, cz]);
            if (q < 0.5) add('tent', cx + A0.tx * 3.2, 0.02, cz + A0.tz * 3.2, a, 1, 1, 1, [[0.2, 0.4, 0.75], [0.9, 0.5, 0.15], [0.92, 0.92, 0.9]][Math.floor(q * 30) % 3]);
          }
          for (let m2 = 0; m2 < 3 + Math.floor(q * 6); m2++) { const mx = cx - A1.tx * (2.8 + m2 * 0.85), mz = cz - A1.tz * (2.8 + m2 * 0.85); if (!onB(mx, mz) && !roadNear(mx, mz, -1, 0.2)) add('moto', mx, 0.02, mz, Math.atan2(-A1.tz, A1.tx) + Math.PI / 2, 1, 1, 1, CARC[Math.floor(h1(mx) * CARC.length)]); }
          nW++; } }
      /* GAPURA GANG KAMPUNG melengkung di mulut gang sempit (living_street/service/residential w ≤ 6,2 m) yang masuk ke kampung! */
      if (zn === 'kampung' || zn === 'mixed' || zn === 'ruko') {
        const hasWide = nd.ro.some(R0 => (R0.rd.r.w || 4) >= 5.0);
        for (const R0 of nd.ro) {
          const rw = R0.rd.r.w || 4, isNarrow = /^(living_street|service)$/.test(R0.rd.r.c || '') || (R0.rd.r.c === 'residential' && rw <= 6.2 && hasWide);
          if (!isNarrow || rw > 6.2 || R0.rd.pl.L < 14) continue;
          const sg = R0.e ? R0.rd.pl.L - 4.8 : 4.8;
          const [gx, gz, tx, tz] = R0.rd.pl.at(sg);
          if (onWater(gx, gz) || usedGap.some(p => Math.hypot(p[0] - gx, p[1] - gz) < 26)) continue;
          const span = Math.max(0.84, Math.min(1.26, (rw + 0.8) / 4.3));
          const p1x = gx + tz * 2.15 * span, p1z = gz - tx * 2.15 * span, p2x = gx - tz * 2.15 * span, p2z = gz + tx * 2.15 * span;
          if (!onB(p1x, p1z) && !onB(p2x, p2z)) {
            const ga = Math.atan2(-tz, tx);
            const gCol = h1(gx + gz) < 0.62 ? [0.94, 0.94, 0.92] : [0.16, 0.56, 0.32]; // putih-merah atau hijau-kuning khas RW Jakarta
            add('gapura', gx, 0.02, gz, ga, 1, 1, span, gCol);
            usedGap.push([gx, gz]); nGap++; break;
          }
        }
      }
      for (const R0 of nd.ro) { if (!/^(primary|secondary)/.test(R0.rd.r.c || '') || R0.rd.pl.L < 70 || h1(nd.x + R0.tx) > 0.5) continue; /* rambu arah: 35 m sebelum simpang, sisi kiri lajur (lalu lintas kiri) */
        const s = R0.e ? R0.rd.pl.L - 35 : 35, [x, z, tx, tz] = R0.rd.pl.at(s), dir = R0.e ? 1 : -1, o = R0.rd.r.w / 2 + 1.2, px = x - tz * dir * o, pz = z + tx * dir * o;
        if (!onB(px, pz) && !roadNear(px, pz, -1, 0.1) && !window.__elevDeckAt?.(px, pz, 3.0)) { add('dirsign', px, 0, pz, Math.atan2(-tz * dir, tx * dir) + Math.PI / 2, 1, 1, 1, [1, 1, 1]); nSign++; } } }
    /* pangkalan ojek di zona hub: 2 deret motor + tenda di trotoar terdekat stasiun */
    for (const st of REC.b.filter(r => r.t === 'train_station')) { const c = centroid(orient(st.r.map(pts2))[0]); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.4, x = c[0] + Math.cos(a) * 45, z = c[1] + Math.sin(a) * 45, rs = roadNear(x, z, -1, 14); if (!rs || onB(x, z) || roadNear(x, z, -1, 0.3)) continue;
      const ang = Math.atan2(-(rs[3] - rs[1]), rs[2] - rs[0]), tx = Math.cos(-ang), tz = Math.sin(-ang); add('tent', x, 0.02, z, ang, 1, 1, 1, [0.1, 0.55, 0.3]); for (let m2 = -5; m2 <= 5; m2++) for (const rw of [-1.2, 1.2]) if (h1(m2 * 3 + rw + k) < 0.8) add('moto', x + tx * m2 * 0.85 - tz * rw, 0.02, z + tz * m2 * 0.85 + tx * rw, ang + Math.PI / 2, 1, 1, 1, h1(m2 + k) < 0.5 ? [0.1, 0.55, 0.3] : CARC[Math.floor(h1(m2 * 7 + k) * CARC.length)]); } }
    /* bohlam pijar hangat ringan (Icosahedron 20 tris + chunk 420m -> pangkas 130K tris & frustum-culled!) */
    if (PKL_BULBS.length) {
      const bg = new THREE.IcosahedronGeometry(0.15, 0); bg.deleteAttribute('uv');
      const bmPkl = patch(new THREE.MeshStandardMaterial({ color: 0xffe4a8, roughness: 0.2, emissive: 0xffa838, emissiveIntensity: 0.03 }), 'pklBulb', sh => {
        sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(3.2, 1.95, 0.68) * (0.12 + 2.6 * uNight);'); });
      const bim = new THREE.InstancedMesh(bg, bmPkl, PKL_BULBS.length), bm4 = new THREE.Matrix4();
      PKL_BULBS.forEach(([bx, by, bz], i) => { bm4.makeTranslation(bx, by, bz); bim.setMatrixAt(i, bm4); });
      bim.layers.set(1); scene.add(bim);
      const bChunks = chunkInstanced(bim, 420);
      bChunks.forEach(c => { const p0 = new THREE.Vector3(); c.getMatrixAt(0, bm4); p0.setFromMatrixPosition(bm4); c.userData = { minZ: 2.2, c: [(Math.floor(p0.x / 420) + 0.5) * 420, (Math.floor(p0.z / 420) + 0.5) * 420], cell: 420, unit: 'pklBulb' }; MODS.push(c); });
    }
    /* kabel: garis bersag (katenari 6 ruas) — LineSegments per petak 420 m, gelap, langsung terlihat dari zoom 1,15 sebagai jalinan kabel semrawut khas Jakarta! */
    const byC = new Map(); for (const c of [...CAB, ...DROP]) { const k = Math.floor(c[0] / 420) + ',' + Math.floor(c[2] / 420); if (!byC.has(k)) byC.set(k, []); byC.get(k).push(c); }
    const lm = new THREE.LineBasicMaterial({ color: 0x121417, transparent: true, opacity: 0.88, depthWrite: false });
    for (const [k, arr] of byC) { const P = []; for (const [x0, y0, z0, x1, y1, z1, sag] of arr) { const N = 6, L = Math.hypot(x1 - x0, z1 - z0); for (let i = 0; i < N; i++) for (const t of [i / N, (i + 1) / N]) P.push(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - 4 * sag * Math.min(1.5, L / 30) * t * (1 - t), z0 + (z1 - z0) * t); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeBoundingSphere(); const ln = new THREE.LineSegments(g, lm); const [ax, az] = k.split(',').map(Number); ln.userData = { minZ: 1.15, c: [(ax + 0.5) * 420, (az + 0.5) * 420], cell: 420, unit: 'cable' }; scene.add(ln); MODS.push(ln); }
    window.__util = { poles: nPole, cables: CAB.length, drops: DROP.length, warung: nW, gapura: nGap, poskam: nPos, signs: nSign };
  }
  const streetFadeV = sh => {
    sh.vertexShader = rep(sh.vertexShader, '#include <common>', '#include <common>\nattribute float aStrMinZ;');
    sh.vertexShader = rep(sh.vertexShader, '#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
      vec2 _sXZ = (modelMatrix * vec4(instanceMatrix[3].xyz, 1.0)).xz;
      float _srf = 1.0;
      if (instanceMatrix[3].y < 1.5) {
        _srf *= smoothstep(uCullR * 1.04, uCullR * 0.78, length(_sXZ - uCamXZ));
      }
      if (aStrMinZ > 0.05) {
        _srf *= smoothstep(aStrMinZ * 0.88, aStrMinZ * 1.48, uPpm);
      }
      if (_srf < 0.025) transformed = vec3(0.0);
      else if (_srf < 0.999) transformed *= _srf;
      #endif`);
    sh.vertexShader = rep(sh.vertexShader, '#include <logdepthbuf_vertex>', `#ifdef USE_INSTANCING
      if (_srf < 0.025) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }
      #endif
      #include <logdepthbuf_vertex>`);
  };
  const mat = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.56, metalness: 0.14 }), 'street', sh => {
    /* Smooth radial fade pada instanced street props -> NOL pop kotak 420m saat pan/zoom! */
    streetFadeV(sh);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      roughnessFactor = mix(roughnessFactor, max(roughnessFactor, 0.74), (1.0 - smoothstep(0.45, 1.35, uZoom)) * 0.70);`);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <aomap_fragment>', `#include <aomap_fragment>
      /* Opsi 1 Street Props & Tenda/Kanopi Backlit Translucency (strictly shadow-gated!) */
      {
        float _satS = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)) - min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b));
        float _canopyM = smoothstep(0.14, 0.38, _satS) * smoothstep(1.2, 2.4, vWPos.y) * (1.0 - uNight * 0.92) * (1.0 - uCel);
        float _litS = smoothstep(0.02, 0.25, dot(reflectedLight.directDiffuse, vec3(0.2126, 0.7152, 0.0722)));
        vec3 _Vs = normalize(vViewPosition), _Ns = normalize(normal);
        float _rimS = pow(1.0 - clamp(dot(_Ns, _Vs), 0.0, 1.0), 2.4);
        reflectedLight.directDiffuse += diffuseColor.rgb * uSunCol * _canopyM * _litS * (0.42 + 0.58 * _rimS);
      }`);
  }), Mx = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
  const streetDepthMat = patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), 'streetD', streetFadeV);
  { /* permukaan lahan: quad atas saja (2 segitiga), digabung per petak 840 m, bukan kotak 12 segitiga per sel (terukur 1 jt segitiga → ±170 rb) */
    const byC = new Map(); for (const q of I.turf) { const k = Math.floor(q[0] / 840) + ',' + Math.floor(q[2] / 840); if (!byC.has(k)) byC.set(k, []); byC.get(k).push(q); }
    for (const part of byC.values()) { const pos = new Float32Array(part.length * 18), col = new Float32Array(part.length * 18), nor = new Float32Array(part.length * 18);
      part.forEach((q, i) => { const h = q[4] / 2, y = q[5], C2 = C.setRGB(q[7], q[8], q[9], THREE.SRGBColorSpace);
        [[-h, -h], [-h, h], [h, h], [-h, -h], [h, h], [h, -h]].forEach(([dx, dz], j) => { pos.set([q[0] + dx, y, q[2] + dz], i * 18 + j * 3); col.set([C2.r, C2.g, C2.b], i * 18 + j * 3); nor.set([0, 1, 0], i * 18 + j * 3); }); });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aStrMinZ', new THREE.BufferAttribute(new Float32Array(part.length * 6), 1)); g.computeBoundingSphere();
      const m = new THREE.Mesh(g, mat); m.receiveShadow = true; scene.add(m); } I.turf.length = 0; }
  /* Material khusus semak daun fisik botani (leafAtlas alphaTest + goyang angin halus + shadow-gated chlorophyll SSS + bayangan daun berbintik!) */
  const shrubMat = patch(new THREE.MeshStandardMaterial({ map: leafAtlas, alphaTest: 0.40, side: THREE.DoubleSide, vertexColors: true, roughness: 0.64, metalness: 0.0 }), 'shrubLeaf', sh => {
    sh.vertexShader = rep(sh.vertexShader, '#include <common>', '#include <common>\nattribute float aStrMinZ;');
    sh.vertexShader = rep(sh.vertexShader, '#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
      vec2 _bXZ = (modelMatrix * vec4(instanceMatrix[3].xyz, 1.0)).xz;
      float _brf = 1.0;
      if (instanceMatrix[3].y < 1.5) {
        _brf *= smoothstep(uCullR * 1.04, uCullR * 0.78, length(_bXZ - uCamXZ));
      }
      if (aStrMinZ > 0.05) {
        _brf *= smoothstep(aStrMinZ * 0.88, aStrMinZ * 1.48, uPpm);
      }
      transformed *= mix(0.01, 1.0, _brf);
      float _bPh = dot(_bXZ, vec2(0.37, 0.53));
      float _bSw = max(transformed.y, 0.0) * (0.045 + 0.055 * uWind.z);
      transformed.x += sin(uTime * 2.4 + _bPh) * _bSw * uWind.x;
      transformed.z += cos(uTime * 2.1 + _bPh * 1.3) * _bSw * uWind.y;
      #endif`);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <aomap_fragment>', `#include <aomap_fragment>
      /* Shadow-gated backlit chlorophyll translucency pada daun semak fisik (seragam 1 bahasa dengan tajuk pohon!) */
      {
        float _bLit = smoothstep(0.03, 0.25, dot(reflectedLight.directDiffuse, vec3(0.2126, 0.7152, 0.0722)));
        float _bSunG = max(_bLit, _stylSh * 0.55) * (1.0 - uNight * 0.95) * (1.0 - uCel);
        vec3 _bN = normalize(normal), _bV = normalize(vViewPosition);
        float _bRim = pow(1.0 - clamp(dot(_bN, _bV), 0.0, 1.0), 2.2);
        reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1.12, 1.36, 0.42) * uSunCol * (0.28 + 0.52 * _bRim) * _bSunG;
      }`);
  });
  const shrubDepthMat = patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: leafAtlas, alphaTest: 0.40, side: THREE.DoubleSide }), 'shrubD', streetFadeV);
  const RPAD = { bench: 0.25, bin: 0.2, sign: 0.05, nameplate: 0.05, bollard: 0, pole: 0.1, trafo: 0.1, cabinet: 0.3, warung: 1.1, cart: 0.65, pklTent: 1.1, ojolHub: 1.1, poskam: 0.7, trash: 0.4, tent: 1.4, moto: 0.45, car: 1.1, shrub: 0.4, planter: 0.5, shed: 1.2, fence: 0.2, dirsign: 0.05 }; let nRoadDrop = 0;
  const nCurShrub = window.__EXTRA_SHRUBS ? window.__EXTRA_SHRUBS.length : 0;
  if (nCurShrub) I.shrub.push(...window.__EXTRA_SHRUBS);
  /* Indeks semua geometri unit instanced & sematkan aStrMinZ agar SEMUA street prop pudar mulus terhadap uPpm (nol 1-frame hard-pop!) */
  for (const u in U) if (U[u]) {
    if (!U[u].index) { const ig = mergeVertices(U[u]); U[u].dispose(); U[u] = ig; }
    const mZ = (u === 'box' || u === 'oct' || u === 'turf') ? 0 : ((LOD[u] && LOD[u][0]) || 0) * (GPU.tier ? 1 : 1.25);
    const nV = U[u].attributes.position.count;
    U[u].setAttribute('aStrMinZ', new THREE.BufferAttribute(new Float32Array(nV).fill(mZ), 1));
  }
  const PKL_SPOTS_LOC = [];
  for (const u in I) { if (!I[u].length) continue; const [minZ, cell, cast] = LOD[u], byC = new Map(), keep = Math.min(1, (CAP[u] ?? 1e9) / I[u].length);
    const cell2 = cell === 420 ? 420 : 840; /* petak 420m optimal: culling frustum close-up rapat + draw call tetap minim! */
    const curCut = u === 'shrub' ? I[u].length - nCurShrub : 1e9;
    const isPklUnit = u === 'pklTent' || u === 'warung' || u === 'cart';
    for (const [n, q] of I[u].entries()) { if (n < curCut && keep < 1 && h1(n * 0.618 + 0.13) > keep) continue;
      if (q[1] < 1 && ((RPAD[u] !== undefined && roadNear(q[0], q[2], -1, RPAD[u])) || ((RPAD[u] !== undefined || u === 'roadMoto' || u === 'roadCar') && onWater(q[0], q[2])))) { nRoadDrop++; continue; }
      if (isPklUnit && PKL_SPOTS_LOC.length < 720) PKL_SPOTS_LOC.push([q[0], q[1], q[2], u === 'pklTent' ? 1 : u === 'warung' ? 2 : 0]);
      const k = Math.floor(q[0] / cell2) + ',' + Math.floor(q[2] / cell2); if (!byC.has(k)) byC.set(k, []); byC.get(k).push(q); }
    const bigCast = ['box', 'oct', 'cyl', 'shed', 'tent', 'pklTent', 'warung', 'gapura', 'poskam', 'car', 'roadCar', 'fence', 'stair', 'dirsign', 'cart', 'ojolHub'].includes(u);
    const isShrub = u === 'shrub';
    for (const [k, part] of byC) { const im = new THREE.InstancedMesh(U[u], isShrub ? shrubMat : mat, part.length);
      im.customDepthMaterial = isShrub ? shrubDepthMat : streetDepthMat;
      part.forEach((q, i) => { Q.setFromAxisAngle(Y, q[3]); Mx.compose(P.set(q[0], q[1], q[2]), Q, S.set(q[4], q[5], q[6])); im.setMatrixAt(i, Mx);
        if (isShrub) {
          /* Normalisasi warna dasar semak jadi pengali tint cerah di atas leafAtlas (agar hijau x hijau tidak jadi gelap kusam!) */
          const gMax = Math.max(0.18, q[8]);
          C.setRGB(THREE.MathUtils.clamp(0.76 + (q[7] / gMax) * 0.42, 0.72, 1.16), THREE.MathUtils.clamp(0.88 + (q[8] - 0.25) * 0.85, 0.84, 1.18), THREE.MathUtils.clamp(0.72 + (q[9] / gMax) * 0.45, 0.68, 1.08));
          im.setColorAt(i, C);
        } else {
          im.setColorAt(i, C.setRGB(q[7], q[8], q[9], THREE.SRGBColorSpace));
        }
      });
      const [ax, az] = k.split(',').map(Number); im.castShadow = cast; im.receiveShadow = true; im.layers.set(['box', 'oct', 'cyl', 'stair', 'fence', 'shed', 'car', 'roadCar', 'turf', 'warung', 'tent', 'pklTent', 'gapura', 'poskam'].includes(u) ? 0 : 1); im.computeBoundingSphere();
      im.userData = { minZ: u === 'box' || u === 'oct' || u === 'turf' ? 0 : minZ, c: [(ax + 0.5) * cell2, (az + 0.5) * cell2], cell: cell2, unit: u, cast, castZ: bigCast ? 0 : 1.5 }; scene.add(im); MODS.push(im); } }
  window.__PKL_SPOTS = PKL_SPOTS_LOC;
  window.__roadDrop = nRoadDrop;
  window.__street = { counts: Object.fromEntries(Object.entries(I).map(([k, v]) => [k, v.length])), nEmpty, cells: NX * NZ };
}

  Object.assign(ctx, {
    HSTAND, STOPS, roadNear, updateSignals
  });
}
