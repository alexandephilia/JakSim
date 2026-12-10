import * as THREE from 'three';
import { tubeBetween } from '../arch/tectonic-kernel.js';
import { initTanahAbangCore } from './tanah-abang-core.js';
import { initTanahAbangDistrict } from './tanah-abang-district.js';

export function initTanahAbangSlipi(ctx) {
  const { frame, hip, tris, quad, offR, safeInset, hollowParapet, polyLimasan, dominantWallAngle } = ctx.LK;
  const { REC, pts2 } = ctx;
  const {
    LMK, OCC, WORLD_ANCHORS, addDet, archGlassPBR, archSolidPBR, box, cyl, edges, ext, goldM, lbGlow, matAndesite, matAplGlass, matBpGrn, matBrassPBR, matCoolGrey, matCourtBlue, matCourtGreen, matCyanGlass, matDarkCharc, matLeafD, matLeafL, matMaroon, matPullmanTeal, matSohoBladeGlass, matTerra, matWhiteClean, mkArchSign, placeSignOnEdge, putArchSign, scene, spbuBlu, spbuRed, spbuYel, spireM, stoneLM, tileM, w1Bronze, w1Champ, w1Green, w1PO, w1Pool, w1SkyGlass, woodLM
  } = ctx;

  /* ---- Material PBR foto-referensi khusus koridor Tanah Abang – Petamburan – Bhayangkara – RS Pelni – Pejompongan – Slipi ---- */
  const matTaCream      = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe8ddc6, roughness: 0.56, metalness: 0.04 }), 'taCream',      { scale: 0.36, wetK: 0.22 });
  const matTaLime       = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x6ea832, roughness: 0.52, metalness: 0.06 }), 'taLime',       { scale: 0.44, wetK: 0.22 });
  const matTaOrange     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe66c1f, roughness: 0.44, metalness: 0.06 }), 'taOrange',     { scale: 0.46, wetK: 0.20 });
  const matTaDarkBronze = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x3b3129, roughness: 0.42, metalness: 0.34 }), 'taBronze',     { scale: 0.42, wetK: 0.18 });
  const matRusunCoral   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xdf827c, roughness: 0.58, metalness: 0.03 }), 'rusunCoral',   { scale: 0.40, wetK: 0.22 });
  const matRusunMint    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x74bca2, roughness: 0.58, metalness: 0.03 }), 'rusunMint',    { scale: 0.40, wetK: 0.22 });
  const matRusunYel     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe5be4e, roughness: 0.56, metalness: 0.03 }), 'rusunYel',     { scale: 0.40, wetK: 0.22 });
  const matRusunBlue    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x79b4e0, roughness: 0.58, metalness: 0.03 }), 'rusunBlue',    { scale: 0.40, wetK: 0.22 });
  const matRoofBlue     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x3f6fa3, roughness: 0.42, metalness: 0.46 }), 'taRoofBlue',   { scale: 0.44, wetK: 0.18 });
  const matCourtBrick   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xa8523f, roughness: 0.80, metalness: 0.02, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 }), 'taCourtBrick', { scale: 0.46, wetK: 0.26 });
  const matVerandaBlu   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x617a8c, roughness: 0.54, metalness: 0.24 }), 'verandaBlu',   { scale: 0.48, wetK: 0.22 });
  const matShutterTeal  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1e5c5a, roughness: 0.60, metalness: 0.06 }), 'shutterTeal',  { scale: 0.48, wetK: 0.24 });
  const matBlackMarble  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1a1c21, roughness: 0.18, metalness: 0.22 }), 'blackMarble',  { scale: 0.30, wetK: 0.12, floodK: 1.05 });
  const matPolriNavy    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x172b4d, roughness: 0.46, metalness: 0.14 }), 'polriNavy',    { scale: 0.42, wetK: 0.20 });
  const matAluSilver    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xcbd1d8, roughness: 0.30, metalness: 0.62 }), 'aluSilver',    { scale: 0.40, wetK: 0.16 });
  const matHarkitTeal   = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x127a72, roughness: 0.07, metalness: 0.14, ...w1PO }), 'harkitTeal', { floorH: 3.8, bayW: 2.2, envBoost: 1.75, nightLit: 1.05 });
  const matPeninPeach   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xdfb99c, roughness: 0.50, metalness: 0.06 }), 'peninPeach',   { scale: 0.36, wetK: 0.22 });
  const matW77DarkG     = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x153545, roughness: 0.07, metalness: 0.16, ...w1PO }), 'w77DarkG',   { floorH: 3.8, bayW: 2.3, envBoost: 1.80, nightLit: 1.15 });
  const matW77Turq      = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x1d8aa3, roughness: 0.06, metalness: 0.14, ...w1PO }), 'w77Turq',    { floorH: 3.8, bayW: 2.2, envBoost: 1.85, nightLit: 1.10 });
  const matCemLawn      = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x3b6e35, roughness: 0.88, metalness: 0.0, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 }), 'cemLawn', { scale: 0.60, wetK: 0.24 });
  const matParadeTurf   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x337039, roughness: 0.84, metalness: 0.0, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 }), 'paradeTurf', { scale: 0.55, wetK: 0.22 });
  const matWaterBasin   = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x1896a8, roughness: 0.06, metalness: 0.12 }), 'waterBasin', { floorH: 10.0, bayW: 10.0, envBoost: 1.55, nightLit: 0.12 });

  const waSeats = WORLD_ANCHORS ? WORLD_ANCHORS.seats : null;
  const pushOccRect = (cx, cz, hw, hd) => {
    OCC.push([[cx - hw, cz - hd], [cx + hw, cz - hd], [cx + hw, cz + hd], [cx - hw, cz + hd]]);
  };
  const fitFont = (c, text, maxW, maxPx, minPx = 20) => {
    let sz = maxPx;
    while (sz > minPx) {
      c.font = `bold ${sz}px sans-serif`;
      if (c.measureText(text).width <= maxW) break;
      sz -= 2;
    }
    return sz;
  };
  const makeLabelSign = (key, title, sub, bg, fg, accent = null, wPx = 1024, hPx = 224) =>
    mkArchSign(wPx, hPx, key, (c, w, h) => {
      c.fillStyle = bg; c.fillRect(0, 0, w, h);
      if (accent) { c.fillStyle = accent; c.fillRect(0, h - 22, w, 22); }
      c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle';
      fitFont(c, title, w - 64, sub ? 66 : 82, 24);
      c.fillText(title, w * 0.5, sub ? h * 0.40 : h * 0.52);
      if (sub) {
        fitFont(c, sub, w - 72, 34, 18);
        c.globalAlpha = 0.88;
        c.fillText(sub, w * 0.5, h * 0.74);
        c.globalAlpha = 1;
      }
    }, 'vec3(1.0, 0.97, 0.90)', 1.35);

  const longestEdges = (ring, minL = 12) => edges(ring, minL).sort((a, b) => b.l - a.l);

  /* ============================================================================
     1. PASAR TANAH ABANG SUPER-COMPLEX (BLOK A, BLOK B, BLOK C, BLOK F, PGMTA,
        MASJID AL-MA'MUR, SKYBRIDGES, UNDERPASS TANAH ABANG & DISTRICT CONTEXT)
     ============================================================================ */
  initTanahAbangCore(ctx, {
    matTaCream, matTaOrange, matTaDarkBronze, matRusunCoral, matBlackMarble,
    matAluSilver, matHarkitTeal, matPeninPeach, matCemLawn, matWaterBasin,
    makeLabelSign, longestEdges, pushOccRect,
  });
  initTanahAbangDistrict(ctx, {
    matTaCream, matTaLime, matTaOrange, matTaDarkBronze, matRusunCoral,
    matRusunMint, matRusunBlue, matBlackMarble, matAluSilver,
    matHarkitTeal, matPeninPeach, matCemLawn, matWaterBasin, matCourtBlue,
    matCourtGreen, makeLabelSign, longestEdges,
  });

  /* Pasar Tanah Abang Blok G (w155110267, 19 m — 1:1 foto pasar_ta_blok_g.jpg: pilar oranye, spandrel biru kobalt, pita kuning, pagar perimeter hijau + fifth-facade articulated roof deck!) */
  addDet('w155110267', ({ r, fid, ring, scaleR, cx, cz, o }) => {
    const H = r.h;
    LMK.put(matAndesite, ext([scaleR(ring, 1.008)], 0, 1.2), fid);
    LMK.put(matTaCream,  ext([scaleR(ring, 0.988)], 1.2, H - 0.6), fid);
    /* Pita lantai kuning cerah bawah + spandrel biru kobalt atas + atap berparapet, skylight ber-mullion, rusuk atap & MEP tersaring! */
    LMK.put(spbuYel,     ext([scaleR(ring, 1.010)], 4.8, 6.2), fid);
    LMK.put(spbuYel,     ext([scaleR(ring, 1.010)], 9.6, 11.0), fid);
    LMK.put(spbuBlu,     ext([scaleR(ring, 1.014)], 14.4, H - 0.5), fid);
    LMK.put(matCoolGrey, ext([scaleR(ring, 0.996)], H - 0.5, H + 0.35), fid);
    LMK.put(matAndesite, ext([scaleR(ring, 0.960)], H + 0.35, H + 0.62), fid);
    LMK.put(matDarkCharc, ext([scaleR(ring, 0.48)], H + 0.35, H + 1.05), fid);
    LMK.put(w1SkyGlass,  ext([scaleR(ring, 0.44)], H + 1.05, H + 2.15), fid);
    LMK.put(matDarkCharc, ext([scaleR(ring, 0.28)], H + 2.15, H + 2.75), fid);
    LMK.put(matAluSilver, ext([scaleR(ring, 0.24)], H + 2.75, H + 3.05), fid);
    /* Fifth-facade standing-seam roof deck ribs, skylight mullion ribs, and twin screened rooftop HVAC chiller yards */
    const fRoofG = frame(cx, cz, o.a);
    const gLen = Math.max(24, (o.u1 - o.u0) * 0.72), gWid = Math.max(16, (o.v1 - o.v0) * 0.68);
    for (let ru = -gLen * 0.46; ru <= gLen * 0.46; ru += 5.2) {
      LMK.put(matCoolGrey, box(fRoofG, ru, 0, H + 0.62, 0.24, 0.24, gWid), fid);
    }
    for (const sgn of [-1, 1]) {
      LMK.put(matDarkCharc, box(fRoofG, sgn * gLen * 0.34, 0, H + 0.62, 11.5, 1.85, 8.6), fid);
      LMK.put(matAluSilver, box(fRoofG, sgn * gLen * 0.34, -2.1, H + 0.75, 8.8, 1.45, 2.8), fid);
      LMK.put(matAluSilver, box(fRoofG, sgn * gLen * 0.34,  2.1, H + 0.75, 8.8, 1.45, 2.8), fid);
    }
    /* Deretan pilar vertikal oranye-jeruk menonjol + pagar atap hijau HANYA di tepi perimeter khas Blok G */
    const es = longestEdges(ring, 14);
    for (const e of es.slice(0, 4)) {
      LMK.put(matBpGrn, box(e.fr, e.l * 0.5, -0.25, H + 0.35, e.l + 0.6, 0.78, 0.42), fid);
      for (let s = 3.5; s < e.l - 2.5; s += 6.2) {
        LMK.put(matTaOrange, box(e.fr, s, -0.52, 1.2, 0.92, H - 1.2, 0.84), fid);
        LMK.put(w1SkyGlass,  box(e.fr, s + 3.1, -0.18, 6.5, 4.4, 2.8, 0.25), fid);
        LMK.put(w1SkyGlass,  box(e.fr, s + 3.1, -0.18, 11.3, 4.4, 2.8, 0.25), fid);
      }
    }
    if (es[0]) {
      const gSign = makeLabelSign('blokGSign', 'PASAR TANAH ABANG · BLOK G', 'PERUMDA PASAR JAYA', '#184e9e', '#ffffff', '#e66c1f');
      for (const eg of es.slice(0, 2)) placeSignOnEdge(eg, cx, cz, H - 1.8, 22, 3.0, gSign, 1.2);
    }
  });

  /* ============================================================================
     2. RUSUNAWA KS TUBUN (w505444563, 16 lantai): 2 bar + tulang tengah = 3 tower. Cat biru-putih-kuning dan
        dinding ujung putih dari Street View Apr 2025; atap beton datar, overrun tangga/lift, tangki dan lapangan
        olahraga dari citra satelit 2026; lantai 1-3 = pengelola + 113 ruang usaha (Kompas 2018).
     ============================================================================ */
  addDet('w505444563', ({ r, fid, ring, cx, cz }) => {
    const H = r.h, FL = H / 16, yPod = 3 * FL, core = safeInset(ring, 0.5);
    let a = dominantWallAngle(ring);
    if (Math.abs(Math.cos(a)) < 0.7) a += Math.PI / 2;
    if (Math.cos(a) < 0) a += Math.PI;
    const f = frame(cx, cz, a); // +u = timur sepanjang bar, +v = selatan
    const pts = ring.map(p => [(p[0] - cx) * f.u[0] + (p[1] - cz) * f.u[1], (p[0] - cx) * f.v[0] + (p[1] - cz) * f.v[1]]);

    LMK.put(matAndesite, ext([offR(ring, 0.12)], -0.15, 0.6), fid);
    LMK.put(matDarkCharc, ext([core], 0.6, yPod), fid);
    for (let k = 1; k <= 3; k++) LMK.put(matWhiteClean, hollowParapet(ring, k * FL - 0.5, k * FL, 0.10, 0.5), fid);
    for (const e of edges(ring, 5)) {
      const n = Math.max(1, Math.round(e.l / 6));
      for (let k = 0; k <= n; k++) LMK.put(matCoolGrey, box(e.fr, k * e.l / n, 0.2, 0.6, 0.6, yPod - 1.1, 0.52), fid);
    }

    /* Menara: inti kaca mundur 0.5 m di balik pita dinding per lantai */
    LMK.put(w1SkyGlass, ext([core], yPod, H - 0.3), fid);
    LMK.put(matCoolGrey, ext([core], H - 0.3, H), fid);
    for (let i = 0; i <= 13; i++) {
      const y0 = i ? yPod + i * FL - 1.35 : yPod, y1 = i === 13 ? H + 1.0 : yPod + i * FL + 0.95;
      LMK.put(matWhiteClean, hollowParapet(ring, y0, y1, 0, 0.42), fid);
    }
    const yTop = H + 0.4 - yPod;
    for (const e of edges(ring, 9)) {
      if (Math.abs(e.t[0] * f.u[0] + e.t[1] * f.u[1]) < 0.5 && e.l < 20) {
        /* Dinding ujung bar: putih masif, dua kolom jendela kecil */
        for (const [s0, s1] of [[0, e.l * 0.3 - 0.7], [e.l * 0.3 + 0.7, e.l * 0.7 - 0.7], [e.l * 0.7 + 0.7, e.l]]) LMK.put(matWhiteClean, box(e.fr, (s0 + s1) / 2, 0.15, yPod, s1 - s0, yTop, 0.42), fid);
        continue;
      }
      const n = Math.max(1, Math.round(e.l / 6)), w = e.l / n;
      for (let k = 0; k < n; k++) {
        LMK.put(matRusunBlue, box(e.fr, (k + 0.5) * w, 0.15, yPod, 2.4, yTop, 0.42), fid);
        LMK.put(matRusunYel,  box(e.fr, (k + 0.5) * w + 1.5, 0.15, yPod, 0.4, yTop, 0.42), fid);
      }
    }

    /* Atap: overrun tangga/lift di pertemuan bar-tulang, tangki di ujung utara tulang tengah */
    const spine = [...pts].sort((p, q) => Math.abs(p[1]) - Math.abs(q[1])).slice(0, 8).sort((p, q) => Math.abs(p[0]) - Math.abs(q[0])).slice(0, 4);
    const su = spine.map(p => p[0]), sv = spine.map(p => p[1]), uS = (Math.min(...su) + Math.max(...su)) / 2, vs0 = Math.min(...sv), vs1 = Math.max(...sv);
    const vN = Math.min(...pts.map(p => p[1])), vS = Math.max(...pts.map(p => p[1])), uE = Math.max(...pts.map(p => p[0]));
    for (const vB of [(vN + vs0) / 2, (vs1 + vS) / 2]) for (const du of [-3.4, 3.4]) LMK.put(matCoolGrey, box(f, uS + du, vB, H, 4.6, 3.4, 5.2), fid);
    LMK.put(matCoolGrey, box(f, uS, vs0 + 5.0, H, 8.6, 0.5, 8.0), fid);
    for (const du of [-2.2, 2.2]) for (const dv of [3.2, 6.8]) LMK.put(matAluSilver, cyl(...f.P(uS + du, vs0 + dv), H + 0.5, 2.4, 1.3, 1.3, 12), fid);

    /* Tapak: halaman parkir di antara dua bar (timur tulang) + lapangan basket/futsal merah bata di timur jalan lingkar */
    LMK.put(stoneLM, box(f, (Math.max(...su) + uE) / 2, (vs0 + vs1) / 2 - 1.75, 0.04, uE - Math.max(...su) - 1.6, 0.08, vs1 - vs0 - 6.5), fid);
    const fc = frame(-1933.2, 331.5, 0);
    LMK.put(matCourtBrick, box(fc, 0, 0, 0.04, 15.2, 0.10, 34.0), fid);
    for (const sg of [-1, 1]) LMK.put(matCourtBlue, box(fc, 0, sg * 13.9, 0.10, 4.9, 0.05, 5.8), fid);
    LMK.put(matWhiteClean, box(fc, 0, 0, 0.10, 15.2, 0.05, 0.12), fid);
  });

  /* ============================================================================
     3. MUSEUM TEKSTIL JAKARTA (w121706048): vila Indies 1 lantai. Atap limasan majemuk, galeri samping beratap seng,
        veranda depan dan planter bundar dari citra satelit 2026; gerbang, palem raja dan fasad dari Street View Mei 2025
        dan foto Commons 2017. Taman depan mengisi loop driveway OSM w557190458. Posisi Pendopo Batik: belum terverifikasi.
     ============================================================================ */
  addDet('w121706048', ({ fid, ring, cx, cz }) => {
    let a = dominantWallAngle(ring);
    if (Math.abs(Math.sin(a)) < 0.7) a += Math.PI / 2;
    if (Math.sin(a) < 0) a += Math.PI;
    const f0 = frame(cx, cz, a);
    const U = ring.map(p => (p[0] - cx) * f0.u[0] + (p[1] - cz) * f0.u[1]), V = ring.map(p => (p[0] - cx) * f0.v[0] + (p[1] - cz) * f0.v[1]);
    const f = frame(...f0.P((Math.min(...U) + Math.max(...U)) / 2, (Math.min(...V) + Math.max(...V)) / 2), a); // +u = selatan (muka), +v = barat
    const hl = (Math.max(...U) - Math.min(...U)) / 2, hw = (Math.max(...V) - Math.min(...V)) / 2;
    const hwc = hw - 4.6, uN = -hl + 0.8, uF = hl - 7.8, Lc = uF - uN, yW = 7.05, yE = 7.45;

    LMK.put(stoneLM,       ext([ring], -0.15, 0.9), fid);
    LMK.put(matWhiteClean, box(f, (uN + uF) / 2, 0, 0.9, Lc, yW - 0.9, hwc * 2), fid);
    LMK.put(matWhiteClean, box(f, (uN + uF) / 2, 0, yW, Lc + 0.5, 0.4, hwc * 2 + 0.5), fid);
    /* Limasan utama searah sumbu, limasan depan lebih rendah, limasan silang + bay menonjol ke timur, lantern seng di utara */
    LMK.put(matTerra, hip(f, uN - 0.4, uF - 7.0, -hwc - 0.5, hwc + 0.5, yE, 11.4), fid);
    LMK.put(matTerra, hip(f, uF - 9.0, uF + 0.4, -hwc - 0.5, hwc + 0.5, yE, 10.3), fid);
    const fE = frame(...f.P(-9, 0), a - Math.PI / 2);
    LMK.put(matWhiteClean, box(fE, hwc + 1.7, 0, 0.9, 3.4, yW - 0.9, 8.4), fid);
    LMK.put(matTerra, hip(fE, 0, hwc + 3.9, -4.6, 4.6, yE, 10.4), fid);
    LMK.put(matVerandaBlu, box(f, uN + 6.5, 0, 10.4, 3.4, 1.5, 2.6), fid);

    /* Galeri samping: lembar seng bertumpu di balok tepi dan tiang */
    const gallery = (u0, u1, sg) => {
      const vPost = sg * (hw - 0.6), n = Math.max(1, Math.round((u1 - u0) / 3.6));
      LMK.put(matVerandaBlu, tris(quad(f.P3(u0, sg * hwc, 6.1), f.P3(u1, sg * hwc, 6.1), f.P3(u1, sg * (hw - 0.35), 5.0), f.P3(u0, sg * (hw - 0.35), 5.0)), true), fid);
      LMK.put(matWhiteClean, box(f, (u0 + u1) / 2, vPost, 4.75, u1 - u0, 0.3, 0.22), fid);
      for (let k = 0; k <= n; k++) LMK.put(matWhiteClean, cyl(...f.P(u0 + 0.2 + k * (u1 - u0 - 0.4) / n, vPost), 0.9, 3.85, 0.13, 0.11, 8), fid);
    };
    gallery(-4, uF - 0.5, 1);
    gallery(-3, 11, -1);

    /* Veranda depan: atap seng, balok + 6 kolom bulat, krepyak toska, parapet bertulisan, anak tangga */
    const uV = hl - 0.6;
    LMK.put(matVerandaBlu, tris(quad(f.P3(uF, -8.6, 6.3), f.P3(uF, 8.6, 6.3), f.P3(uV + 0.5, 8.6, 5.35), f.P3(uV + 0.5, -8.6, 5.35)), true), fid);
    LMK.put(matWhiteClean, box(f, uV, 0, 4.85, 0.3, 0.5, 17.2), fid);
    for (let k = 0; k < 6; k++) {
      const [px, pz] = f.P(uV, -8.4 + k * 3.36);
      LMK.put(matWhiteClean, cyl(px, pz, 0.9, 3.95, 0.22, 0.20, 10), fid);
      LMK.put(matWhiteClean, cyl(px, pz, 0.9, 0.35, 0.30, 0.26, 10), fid);
    }
    for (const dv of [-6.8, -3.4, 0, 3.4, 6.8]) LMK.put(matShutterTeal, box(f, uF + 0.06, dv, 1.6, 0.12, 3.2, 1.55), fid);
    LMK.put(matWhiteClean, box(f, uV, 0, 5.3, 0.4, 1.7, 11.2), fid);
    const mtSign = makeLabelSign('musTekstilSign', 'MUSEUM TEKSTIL', 'JAKARTA · EST. 1976', '#f2efe6', '#1e423d', '#a84b36');
    putArchSign(mtSign, 10.6, 1.25, f, uV + 0.23, 0, 6.25, Math.PI * 0.5);
    for (let k = 0; k < 2; k++) LMK.put(stoneLM, box(f, hl + 0.2 + k * 0.4, 0, -0.15, 0.4, 0.75 - 0.3 * k, 6.0), fid);

    /* Taman depan: rumput di dalam loop driveway, planter bundar di sumbu veranda, palem raja di belakang pagar */
    const drv = REC.r.find(q => q.id === 'w557190458');
    if (drv) {
      const loop = [];
      for (const p of pts2(drv.p)) if (!loop.length || Math.hypot(p[0] - loop.at(-1)[0], p[1] - loop.at(-1)[1]) >= 3.5) loop.push(p);
      let area2 = 0;
      loop.forEach((p, i) => { const q = loop[(i + 1) % loop.length]; area2 += p[0] * q[1] - q[0] * p[1]; });
      if (area2 < 0) loop.reverse();
      LMK.put(matCemLawn, ext([safeInset(loop, drv.w / 2 + 0.9)], 0.04, 0.16), fid);
      const [gx, gz] = f.P(hl + 15.5, 0);
      LMK.put(stoneLM,  cyl(gx, gz, -0.15, 0.6, 3.5, 3.5, 24), fid);
      LMK.put(matLeafD, cyl(gx, gz, 0.45, 0.22, 3.15, 2.6, 24), fid);
      const pA = pts2(drv.p)[0], pB = pts2(drv.p).at(-1), mx = (pA[0] + pB[0]) / 2, mz = (pA[1] + pB[1]) / 2, dn = Math.hypot(gx - mx, gz - mz);
      ctx.state.EXTRA_TREES = ctx.state.EXTRA_TREES || [];
      for (const t of [0.2, 0.4, 0.6, 0.8]) ctx.state.EXTRA_TREES.push([pA[0] + (pB[0] - pA[0]) * t + (gx - mx) / dn * 3.6, pA[1] + (pB[1] - pA[1]) * t + (gz - mz) / dn * 3.6, 'palem', 0.95, 0.8, 2]);
    }
    /* Pendopo Batik di barat driveway */
    {
      const px = -1995.6, pz = 536;
      LMK.put(stoneLM, box(frame(px, pz, 0), 0, 0, 0.08, 9.6, 0.45, 9.6), fid);
      for (const dx of [-3.8, 3.8]) for (const dz of [-3.8, 3.8]) LMK.put(woodLM, cyl(px + dx, pz + dz, 0.5, 3.6, 0.18, 0.16, 8), fid);
      const gJoglo = new THREE.CylinderGeometry(1.1, 6.8, 3.2, 4).rotateY(Math.PI * 0.25).translate(px, 5.65, pz);
      LMK.put(matTerra, gJoglo, fid);
      pushOccRect(px, pz, 5.2, 5.2);
    }
    if (waSeats) {
      for (const [sx, sz, syaw] of [[-1976, 526, Math.PI], [-1976, 538, Math.PI], [-1976, 548, Math.PI]]) {
        LMK.put(woodLM, box(frame(sx, sz, syaw), 0, 0, 0.14, 0.56, 0.46, 2.0), fid);
        waSeats.push({ x: sx, y: 0.16, z: sz, yaw: syaw, kind: 'bench', occ: -1 });
      }
    }
  });

  /* ============================================================================
     4. TPU PETAMBURAN & MAUSOLEUM O.G. KHOUW (x = -2625..-2475, z = 1600..1876)
        1:1 foto mausoleum_og_khouw.jpg: rotunda marmer hitam Italia oktagonal, 8 pasang kolom Korintia,
        pintu kisi kuningan emas, kubah Art Deco bertingkat, patung malaikat marmer putih, & petak makam rindang!
     ============================================================================ */
  {
    /* Petak-petak hijau TPU Petamburan disusun presisi DI ANTARA jalan servis internal TPU (0% menutupi jalan!) */
    const CEM_PLOTS = [
      [-2604, 1630, 36, 36], [-2562, 1630, 22, 36], [-2527, 1630, 26, 36], [-2496, 1630, 16, 36],
      [-2604, 1692, 48, 66], [-2560, 1692, 22, 66], [-2521, 1692, 42, 66], /* Petak Utama Mausoleum O.G. Khouw (bebas jalan x=-2546 & x=-2496)! */
      [-2604, 1785, 52, 74], [-2552, 1785, 24, 74], [-2504, 1785, 34, 74],
      [-2596, 1858, 42, 44], [-2548, 1858, 30, 44], [-2502, 1858, 38, 44],
    ];
    for (const [lx, lz, lw, ld] of CEM_PLOTS) {
      LMK.put(matCemLawn, box(frame(lx, lz, 0), 0, 0, 0.03, lw, 0.10, ld), -1);
      /* Deretan makam heritage granit/marmer putih & pohon kamboja/beringin teduh (kecuali tengah plot Mausoleum) */
      for (let gx = lx - lw * 0.42; gx <= lx + lw * 0.42; gx += 4.8) {
        for (let gz = lz - ld * 0.42; gz <= lz + ld * 0.42; gz += 5.4) {
          if (Math.hypot(gx - (-2521), gz - 1692) < 16.5) continue;
          const h = Math.abs(Math.sin(gx * 0.31 + gz * 0.19));
          if (h < 0.16) {
            /* Pohon peneduh TPU Petamburan */
            LMK.put(woodLM, cyl(gx, gz, 0.1, 3.2 + h * 10, 0.24, 0.18, 6), -1);
            LMK.put(h < 0.08 ? matLeafD : matLeafL, new THREE.IcosahedronGeometry(2.6 + h * 7, 1).scale(1, 0.78, 1).translate(gx, 4.6 + h * 10, gz), -1);
          } else if (h > 0.34) {
            /* Nisan & pusara batu granit / marmer klasik */
            const isTionghoa = h > 0.80;
            LMK.put(isTionghoa ? stoneLM : matWhiteClean, box(frame(gx, gz, 0), 0, 0, 0.10, isTionghoa ? 1.8 : 1.15, isTionghoa ? 0.65 : 0.36, isTionghoa ? 2.4 : 2.1), -1);
            LMK.put(isTionghoa ? matAndesite : stoneLM,   box(frame(gx, gz - 0.85, 0), 0, 0, 0.42, isTionghoa ? 1.3 : 0.65, isTionghoa ? 0.95 : 0.55, 0.24), -1);
          }
        }
      }
    }

    /* MAUSOLEUM O.G. KHOUW (1932, karya G. Racina — Marmer Hitam Italia Art Deco, cx=-2521, cz=1692!) */
    const mx = -2521, mz = 1692;
    /* Plint granit hitam 3 undakan oktagonal */
    LMK.put(matBlackMarble, cyl(mx, mz, 0.05, 0.55, 11.4, 11.8, 8), -1);
    LMK.put(matBlackMarble, cyl(mx, mz, 0.60, 0.55, 10.2, 10.6, 8), -1);
    LMK.put(matBlackMarble, cyl(mx, mz, 1.15, 0.65,  9.0,  9.4, 8), -1);
    /* Pelataran lantai marmer terang di dalam rotunda + patung malaikat marmer putih di pusat */
    LMK.put(matWhiteClean, cyl(mx, mz, 1.80, 0.16, 7.6, 7.6, 8), -1);
    LMK.put(matBlackMarble, cyl(mx, mz, 1.96, 1.4, 1.25, 1.45, 8), -1); // pedestal patung
    LMK.put(matWhiteClean, cyl(mx, mz, 3.36, 2.3, 0.42, 0.58, 10), -1); // tubuh malaikat putih
    LMK.put(matWhiteClean, new THREE.SphereGeometry(0.36, 10, 8).translate(mx, 5.95, mz), -1);
    for (const sd of [-1, 1]) LMK.put(matWhiteClean, box(frame(mx + sd * 0.68, mz - 0.2, sd * 0.35), 0, 0, 4.1, 0.95, 1.65, 0.14), -1); // sayap malaikat
    /* 8 pasang kolom Korintia marmer hitam + pagar kisi kuningan emas Art Deco */
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
      for (const da of [-0.075, 0.075]) {
        const px = mx + Math.cos(a + da) * 7.8, pz = mz + Math.sin(a + da) * 7.8;
        LMK.put(matBlackMarble, cyl(px, pz, 1.8, 6.4, 0.32, 0.36, 10), -1);
        LMK.put(matBrassPBR,    cyl(px, pz, 7.85, 0.38, 0.44, 0.34, 10), -1);
      }
      if (k !== 0) {
        const am = a + Math.PI / 8;
        const gx = mx + Math.cos(am) * 7.75, gz = mz + Math.sin(am) * 7.75;
        LMK.put(matBrassPBR, box(frame(gx, gz, -am + Math.PI * 0.5), 0, 0, 1.85, 3.4, 2.6, 0.14), -1);
      }
    }
    /* Entablatur, tambur oktagonal, kubah bertingkat marmer hitam, & puncak spire emas */
    LMK.put(matBlackMarble, cyl(mx, mz, 8.2, 1.45, 8.6, 8.8, 8), -1);
    LMK.put(matBrassPBR,    cyl(mx, mz, 9.65, 0.32, 8.9, 8.9, 8), -1);
    LMK.put(matBlackMarble, cyl(mx, mz, 9.95, 1.65, 6.8, 7.6, 8), -1);
    LMK.put(matBlackMarble, new THREE.SphereGeometry(6.4, 8, 10, 0, Math.PI * 2, 0, Math.PI * 0.5).scale(1, 0.65, 1).translate(mx, 11.4, mz), -1);
    LMK.put(matBrassPBR,    cyl(mx, mz, 15.2, 2.2, 0.14, 0.35, 8), -1);
    LMK.put(goldM,          new THREE.SphereGeometry(0.32, 10, 8).translate(mx, 17.4, mz), -1);
    /* Jalan setapak seremonial batu granit menuju jalan servis utara (z=1658..1679, bebas memotong jalan!) */
    LMK.put(stoneLM, box(frame(mx, 1669, 0), 0, 0, 0.08, 4.2, 0.10, 22), -1);
    pushOccRect(mx, mz, 12.2, 12.2);
  }

  /* ============================================================================
     5. KOMPLEKS BHAYANGKARA · POLRI, SAT BRIMOB, DIT SABHARA K-9 & LAPANGAN APEL
     ============================================================================ */
  const buildPolriHall = (id, title, sub, roofMat = matTerra) => {
    addDet(id, ({ r, fid, ring, scaleR, cx, cz }) => {
      const H = r.h;
      LMK.put(matAndesite,   ext([scaleR(ring, 1.008)], 0, 1.4), fid);
      LMK.put(matWhiteClean, ext([scaleR(ring, 0.990)], 1.4, H - 2.2), fid);
      LMK.put(matPolriNavy,  ext([scaleR(ring, 1.016)], H - 2.4, H - 0.8), fid);
      LMK.put(goldM,         ext([scaleR(ring, 1.020)], H - 0.8, H - 0.4), fid);
      LMK.put(roofMat,       ext([scaleR(ring, 0.96)], H - 0.4, H + 1.8), fid);
      /* Pita jendela kaca gelap + pilaster putih vertikal agar fasad gedung Polri tajam bertingkat */
      for (let y = 4.2; y < H - 3.2; y += 3.8) LMK.put(matW77DarkG, ext([scaleR(ring, 1.004)], y, y + 1.85), fid);
      const es = longestEdges(ring, 10);
      for (const e of es.slice(0, 4)) {
        for (let s = 2.8; s < e.l - 2.0; s += 5.2) LMK.put(matWhiteClean, box(e.fr, s, -0.36, 1.4, 0.62, H - 3.6, 0.56), fid);
      }
      if (es[0]) {
        const e0 = es[0];
        LMK.put(matPolriNavy, box(e0.fr, e0.l * 0.5, -2.6, 4.0, Math.min(12, e0.l * 0.45), 0.75, 4.8), fid);
        LMK.put(goldM,        box(e0.fr, e0.l * 0.5, -4.9, 4.5, Math.min(12, e0.l * 0.45), 0.24, 0.25), fid);
        const sMat = makeLabelSign('polri_' + id, title, sub, '#172b4d', '#ffffff', '#d8b454');
        for (const eg of es.slice(0, 2)) placeSignOnEdge(eg, cx, cz, H - 1.5, Math.min(18, eg.l * 0.58), 2.6, sMat, 1.15);
      }
    });
  };
  buildPolriHall('w497089940', 'KOMPLEKS BHAYANGKARA', 'KEPOLISIAN NEGARA RI · PETAMBURAN');
  buildPolriHall('w497090175', 'DIT SABHARA · UNIT K-9', 'POLDA METRO JAYA PETAMBURAN');
  buildPolriHall('w497090440', 'SAT BRIMOB POLDA METRO', 'ASRAMA BHAYANGKARA PETAMBURAN', matMaroon);

  /* Lapangan Apel Kompleks Bhayangkara & Sat Brimob (-2609, 1281 — 100% bebas jalan & bangunan!) + Tribun VIP Upacara + Tiang Bendera */
  {
    const lx = -2609, lz = 1281;
    LMK.put(matTerra,      box(frame(lx, lz, 0), 0, 0, 0.03, 66, 0.10, 46), -1); // lintasan lari/apel
    LMK.put(matParadeTurf, box(frame(lx, lz, 0), 0, 0, 0.07, 56, 0.10, 34), -1); // lapangan rumput apel
    /* Garis putih lapangan apel + area latihan K-9 */
    LMK.put(matWhiteClean, box(frame(lx, lz, 0), 0, 0, 0.13, 0.45, 0.05, 32), -1);
    /* Tribun Upacara Bhayangkara di sisi selatan lapangan (-2609, 1301) */
    const tx = -2609, tz = 1301;
    LMK.put(matWhiteClean, box(frame(tx, tz, 0), 0, 0, 0.08, 24, 1.25, 5.6), -1);
    LMK.put(matPolriNavy,  box(frame(tx, tz, 0), 0, 0, 4.4, 25.2, 0.56, 6.4), -1);
    LMK.put(goldM,         box(frame(tx, tz, 0), 0, 0, 4.96, 25.2, 0.22, 6.4), -1);
    for (let dx = -10.5; dx <= 10.5; dx += 5.25) LMK.put(matWhiteClean, cyl(tx + dx, tz - 2.3, 1.25, 3.2, 0.18, 0.18, 8), -1);
    pushOccRect(tx, tz, 12.8, 3.6);
    if (waSeats) {
      for (let dx = -9; dx <= 9; dx += 2.6) waSeats.push({ x: tx + dx, y: 1.32, z: tz - 0.5, yaw: -Math.PI * 0.5, kind: 'amphi', occ: -1 });
    }
    /* Tiang Bendera Merah-Putih di pusat utara lapangan */
    LMK.put(stoneLM, cyl(lx, lz - 19.0, 0.05, 0.85, 1.5, 1.8, 8), -1);
    LMK.put(spireM,  cyl(lx, lz - 19.0, 0.90, 14.0, 0.10, 0.04, 6), -1);
    LMK.put(spbuRed, box(frame(lx + 1.25, lz - 19.0, 0), 0, 0, 13.7, 2.4, 0.72, 0.08), -1);
    LMK.put(matWhiteClean, box(frame(lx + 1.25, lz - 19.0, 0), 0, 0, 12.98, 2.4, 0.72, 0.08), -1);
  }

  /* Gereja Katolik Kristus Salvator Slipi (w504724988, 14 m) */
  addDet('w504724988', ({ fid, o, cx, cz }) => {
    const f = frame(cx, cz, o.a);
    const L = Math.max(16, o.u1 - o.u0), W = Math.max(14, o.v1 - o.v0);
    LMK.put(matWhiteClean, box(f, 0, 0, 0, L * 0.92, 9.2, W * 0.88), fid);
    const gRoof = new THREE.CylinderGeometry(0.4, Math.max(L, W) * 0.66, 6.2, 4).rotateY(Math.PI * 0.25 + f.ry);
    gRoof.scale(L / Math.max(L, W), 1, W / Math.max(L, W)).translate(cx, 12.2, cz);
    LMK.put(matTerra, gRoof, fid);
    /* Menara lonceng & salib putih */
    const [tx, tz] = f.P(L * 0.36, -W * 0.32);
    LMK.put(matWhiteClean, box(frame(tx, tz, f.a), 0, 0, 0, 3.6, 17.5, 3.6), fid);
    LMK.put(goldM, box(frame(tx, tz, f.a), 0, 0, 17.5, 0.36, 4.8, 0.36), fid);
    LMK.put(goldM, box(frame(tx, tz, f.a), 0, 0, 20.6, 2.4, 0.36, 0.36), fid);
  });

  /* ============================================================================
     6. RS PELNI PETAMBURAN (w487378284 MERIAL TOWER + w487378282 HERITAGE 1918 + WINGS)
        1:1 foto rs_pelni_merial.jpg: menara putih 9 lantai dengan kisi egg-crate aluminium penuh & core lift putih "IHC RUMAH SAKIT PELNI"
     ============================================================================ */
  addDet('w487378284', ({ r, fid, ring, scaleR, cx, cz }) => {
    const H = r.h; // 36 m
    LMK.put(matAndesite,   ext([scaleR(ring, 1.006)], 0, 1.6), fid);
    LMK.put(matCyanGlass,  ext([scaleR(ring, 0.975)], 1.6, H - 1.4), fid);
    LMK.put(matWhiteClean, ext([scaleR(ring, 1.018)], H - 1.6, H + 1.4), fid);
    LMK.put(matAluSilver,  ext([scaleR(ring, 0.56)], H + 1.2, H + 4.0), fid);
    /* Full-width brushed aluminum egg-crate brise-soleil screen grid + white side elevator core */
    const es = longestEdges(ring, 14);
    for (const e of es.slice(0, 4)) {
      /* Pelat horizontal egg-crate tiap 3.8 m */
      for (let y = 5.2; y < H - 1.8; y += 3.8) LMK.put(matAluSilver, box(e.fr, e.l * 0.5, -0.58, y, e.l + 0.4, 0.32, 0.95), fid);
      /* Sirip vertikal egg-crate tiap 2.6 m */
      for (let s = 2.0; s < e.l - 1.5; s += 2.6) LMK.put(matAluSilver, box(e.fr, s, -0.56, 5.0, 0.24, H - 6.6, 0.92), fid);
    }
    if (es[0]) {
      const e0 = es[0];
      /* Menara core lift putih menonjol di sisi kanan + kanopi masuk kaca-aluminium kantilever */
      LMK.put(matWhiteClean, box(e0.fr, e0.l * 0.84, -1.1, 0, 9.2, H + 2.6, 3.2), fid);
      LMK.put(matAluSilver,  box(e0.fr, e0.l * 0.44, -3.6, 4.6, 18.0, 0.48, 6.4), fid);
      LMK.put(w1SkyGlass,    box(e0.fr, e0.l * 0.44, -3.6, 5.05, 16.8, 0.18, 5.6), fid);
      const pelniSign = makeLabelSign('rsPelniSign', 'RUMAH SAKIT PELNI', 'IHC · MERIAL TOWER', '#ffffff', '#12647a', '#26a36b');
      for (const eg of es.slice(0, 2)) placeSignOnEdge(eg, cx, cz, H - 0.3, Math.min(22, eg.l * 0.48), 3.2, pelniSign, 1.3);
    }
  });

  /* RS Pelni Paviliun Heritage 1918 (KPM Ziekenhuis: w487378282) */
  addDet('w487378282', ({ r, fid, ring, o, cx, cz, scaleR }) => {
    const H = r.h; // 12 m
    LMK.put(stoneLM,       ext([scaleR(ring, 1.012)], 0, 1.0), fid);
    LMK.put(matWhiteClean, ext([scaleR(ring, 0.992)], 1.0, H - 2.2), fid);
    LMK.put(matTerra,      ext([scaleR(ring, 1.032)], H - 2.2, H + 0.8), fid);
    const L = Math.max(20, o.u1 - o.u0), W = Math.max(10, o.v1 - o.v0);
    const gHip = new THREE.CylinderGeometry(Math.min(L, W) * 0.12, Math.max(L, W) * 0.56, 3.4, 4).rotateY(Math.PI * 0.25 + o.a);
    gHip.scale(L / Math.max(L, W), 1, W / Math.max(L, W)).translate(cx, H + 2.1, cz);
    LMK.put(matTerra, gHip, fid);
    const es = longestEdges(ring, 16);
    for (const e of es.slice(0, 2)) {
      for (let s = 3; s < e.l - 2; s += 4.2) {
        LMK.put(matShutterTeal, box(e.fr, s, -0.22, 2.2, 1.4, 3.2, 0.24), fid);
        LMK.put(matWhiteClean,  box(e.fr, s + 2.1, -0.45, 1.0, 0.42, H - 3.2, 0.52), fid);
      }
    }
  });

  /* RS Pelni Gedung Rawat Inap (w487378302) & Ruang Teratai (w582182388) */
  for (const hid of ['w487378302', 'w582182388']) {
    addDet(hid, ({ r, fid, ring, scaleR }) => {
      const H = r.h, glassCore = safeInset(ring, 0.48) || scaleR(ring, 0.94);
      LMK.put(w1SkyGlass,    ext([glassCore], 1.6, H - 1.4), fid);
      LMK.put(matWhiteClean, ext([ring], 0, 3.6), fid);
      for (let y = 5.15; y < H - 1.8; y += 3.6) LMK.put(matWhiteClean, ext([ring], y, Math.min(H - 1.4, y + 2.05)), fid);
      LMK.put(matHarkitTeal, ext([scaleR(ring, 1.012)], H - 1.8, H - 0.6), fid);
      LMK.put(matWhiteClean, ext([scaleR(ring, 1.016)], H - 0.6, H + 0.8), fid);
    });
  }

  /* ============================================================================
     7. PAM JAYA PEJOMPONGAN IPA I & II (w492962114 + BAK PENGENDAP & CLARIFIER)
     ============================================================================ */
  addDet('w492962114', ({ r, fid, ring, scaleR, cx, cz }) => {
    const H = r.h;
    LMK.put(matWhiteClean, ext([scaleR(ring, 0.994)], 0, H - 1.2), fid);
    LMK.put(spbuBlu,       ext([scaleR(ring, 1.016)], H - 2.4, H - 0.6), fid);
    LMK.put(matAluSilver,  ext([scaleR(ring, 1.020)], H - 0.6, H + 0.8), fid);
    const es = longestEdges(ring, 12);
    if (es[0]) {
      const pSign = makeLabelSign('pamJayaSign', 'PAM JAYA · PEJOMPONGAN', 'INSTALASI PENGOLAHAN AIR', '#124e8c', '#ffffff', '#22b3c2');
      placeSignOnEdge(es[0], cx, cz, H - 1.4, Math.min(20, es[0].l * 0.65), 2.8, pSign, 1.15);
    }
  });

  /* Helper clarifier bundar & bak pengendap air bersih PAM Jaya (air toska terang JELAS di atas lantai beton, tertanam -0.15 m!) */
  const buildClarifier = (cx, cz, rad) => {
    /* Dasar beton bawah tertanam (-0.15..1.72) + permukaan air toska cerah PROUD di atas (y=1.76..2.18!) + 20 segmen dinding bibir luar (y=1.72..2.44) + kolom tengah + jembatan scraper */
    LMK.put(stoneLM,       cyl(cx, cz, -0.15, 1.87, rad + 0.85, rad + 0.95, 28), -1);
    LMK.put(w1Pool,        cyl(cx, cz, 1.76, 0.42, rad - 0.15, rad - 0.15, 28), -1);
    const nSeg = 20;
    for (let k = 0; k < nSeg; k++) {
      const a = (k / nSeg) * Math.PI * 2;
      const sx = cx + Math.cos(a) * (rad + 0.35), sz = cz + Math.sin(a) * (rad + 0.35);
      const segL = (2 * Math.PI * (rad + 0.35)) / nSeg + 0.22;
      LMK.put(matWhiteClean, box(frame(sx, sz, -a + Math.PI * 0.5), 0, 0, 1.72, segL, 0.72, 0.78), -1);
    }
    LMK.put(matWhiteClean, cyl(cx, cz, 1.76, 0.92, 2.1, 2.3, 14), -1);
    /* Jembatan pengeruk baja radial (scraper bridge) melayang di atas air toska */
    LMK.put(matAluSilver,  box(frame(cx, cz, 0.35), 0, 0, 2.44, rad * 2 + 1.4, 0.36, 1.35), -1);
    LMK.put(spbuBlu,       box(frame(cx, cz, 0.35), 0, 0, 2.82, rad * 2 + 1.2, 0.52, 0.14), -1);
    pushOccRect(cx, cz, rad + 1.6, rad + 1.6);
  };
  const buildBasin = (cx, cz, w, d) => {
    /* Dasar beton bawah tertanam (-0.15..1.22) + permukaan air toska cerah PROUD di atas (y=1.22..1.72!) + 4 dinding bibir luar (y=1.18..2.02) + 3 baffle beton melintang */
    LMK.put(stoneLM, box(frame(cx, cz, 0), 0, 0, -0.15, w + 1.4, 1.37, d + 1.4), -1);
    LMK.put(w1Pool,  box(frame(cx, cz, 0), 0, 0, 1.22, w - 0.1, 0.50, d - 0.1), -1);
    for (const sd of [-1, 1]) {
      LMK.put(matWhiteClean, box(frame(cx, cz + sd * (d * 0.5 + 0.32), 0), 0, 0, 1.18, w + 1.4, 0.84, 0.72), -1);
      LMK.put(matWhiteClean, box(frame(cx + sd * (w * 0.5 + 0.32), cz, 0), 0, 0, 1.18, 0.72, 0.84, d + 1.4), -1);
    }
    for (let u = -w * 0.30; u <= w * 0.30; u += w * 0.30) {
      LMK.put(stoneLM, box(frame(cx + u, cz, 0), 0, 0, 1.56, 0.52, 0.42, d - 0.2), -1);
    }
    pushOccRect(cx, cz, w * 0.5 + 1.4, d * 0.5 + 1.4);
  };
  /* PAM Jaya IPA Pejompongan I (plot barat: x=-2622..-2474, z=1896..1968, sebelah Pilot Plant!) */
  buildBasin(-2594, 1916, 40, 22);
  buildBasin(-2594, 1948, 40, 22);
  buildBasin(-2546, 1916, 36, 22);
  buildBasin(-2546, 1948, 36, 22);
  buildClarifier(-2498, 1916, 13.5);
  buildClarifier(-2498, 1950, 13.5);
  /* Menara air beton putih PAM Jaya (-2524, 1933) */
  LMK.put(matWhiteClean, cyl(-2524, 1933, -0.15, 16.7, 2.6, 3.2, 16), -1);
  LMK.put(matWhiteClean, cyl(-2524, 1933, 16.5, 6.2, 5.4, 4.8, 16), -1);
  LMK.put(spbuBlu,       cyl(-2524, 1933, 21.6, 1.1, 5.5, 5.5, 16), -1);
  pushOccRect(-2524, 1933, 5.6, 5.6);

  /* PAM Jaya Penjernihan East (strictly inside south compound: >= 10 m clear of BKB canal turap w762066649 & >= 7 m clear of Jl. Penjernihan 1!) */
  LMK.put(stoneLM, box(frame(-1586, 1906, 0), 0, 0, -0.15, 58, 0.22, 52), -1);
  buildClarifier(-1601, 1889, 9.0);
  buildClarifier(-1576, 1894, 9.0);
  buildBasin(-1580, 1921, 46, 14);
  /* Manifold pipa baja biru & rumah pompa kontrol antar clarifier dan bak pengendap */
  LMK.put(spbuBlu,       tubeBetween([-1601, 1.35, 1898.5], [-1596, 1.35, 1913.5], 0.34, 8), -1);
  LMK.put(spbuBlu,       tubeBetween([-1576, 1.35, 1903.5], [-1576, 1.35, 1913.5], 0.34, 8), -1);
  LMK.put(matWhiteClean, box(frame(-1560, 1907, 0), 0, 0, -0.15, 7.6, 3.8, 5.2), -1);
  LMK.put(spbuBlu,       box(frame(-1560, 1907, 0), 0, 0, 3.55, 8.2, 0.34, 5.8), -1);

  /* ============================================================================
     8. THREE DIAMOND HOSPITALS SLIPI (RSAB HARAPAN KITA, RSJPD HARAPAN KITA, RS KANKER DHARMAIS)
        1:1 foto rsab_harkit.jpg & rs_jantung_harkit.jpg!
     ============================================================================ */
  /* RSAB Harapan Kita (w122159980 Gedung Utama & w496038145 Sayap Poliklinik) */
  const buildRsabWing = (id, withSign) => {
    addDet(id, ({ r, fid, ring, scaleR, cx, cz }) => {
      const H = r.h;
      LMK.put(matAndesite,   ext([scaleR(ring, 1.006)], 0, 1.4), fid);
      const glassCore = safeInset(ring, 0.48) || scaleR(ring, 0.94);
      LMK.put(w1SkyGlass, ext([glassCore], 2.2, H - 2.2), fid);
      LMK.put(w1Champ,    ext([ring], 1.4, 4.6), fid);
      /* Jendela persegi teratur + mahkota atap gelombang kaca zamrud-toska ikonik RSAB Harapan Kita! */
      for (let y = 6.45; y < H - 2.6; y += 3.8) LMK.put(w1Champ, ext([ring], y, Math.min(H - 2.4, y + 1.95)), fid);
      LMK.put(matHarkitTeal, ext([scaleR(ring, 1.022)], H - 2.6, H - 0.6), fid);
      LMK.put(matWhiteClean, ext([scaleR(ring, 1.026)], H - 0.6, H + 0.8), fid);
      LMK.put(matHarkitTeal, ext([scaleR(ring, 0.72)], H + 0.7, H + 3.4), fid);
      const es = longestEdges(ring, 14);
      if (withSign && es[0]) {
        const e0 = es[0];
        LMK.put(matHarkitTeal, box(e0.fr, e0.l * 0.5, -3.2, 4.6, 18.0, 0.72, 5.8), fid);
        const sMat = makeLabelSign('rsabSign', 'RSAB HARAPAN KITA', 'PUSAT KESEHATAN IBU & ANAK NASIONAL', '#0d6e67', '#ffffff', '#e6c24a');
        placeSignOnEdge(e0, cx, cz, H - 1.4, Math.min(26, e0.l * 0.45), 3.4, sMat, 1.3);
      }
    });
  };
  buildRsabWing('w122159980', true);
  buildRsabWing('w496038145', false);

  /* Pusat Jantung Nasional Harapan Kita & Kompleks Dharmais (w495395052, 32 m — 1:1 foto rs_jantung_harkit.jpg: prisma kaca emerald-teal miring di atas panel granit putih!) */
  addDet('w495395052', ({ r, fid, ring, scaleR, cx, cz }) => {
    const H = r.h; // 32 m
    LMK.put(matAndesite,   ext([scaleR(ring, 1.006)], 0, 2.0), fid);
    LMK.put(w1SkyGlass,    ext([safeInset(ring, 0.48) || scaleR(ring, 0.94)], 2.4, 16.2), fid);
    LMK.put(matWhiteClean, ext([ring], 2.0, 5.5), fid);
    LMK.put(matWhiteClean, ext([ring], 7.3, 9.8), fid);
    LMK.put(matWhiteClean, ext([ring], 11.6, 13.6), fid);
    LMK.put(matWhiteClean, ext([ring], 15.4, 16.5), fid);
    /* Prisma kaca emerald-teal bertingkat & miring di bagian atas */
    LMK.put(matHarkitTeal, ext([scaleR(ring, 0.96)], 16.5, 25.0), fid);
    LMK.put(matHarkitTeal, ext([scaleR(ring, 0.84)], 25.0, H), fid);
    LMK.put(matAluSilver,  ext([scaleR(ring, 0.98)], 16.3, 17.1), fid);
    LMK.put(matWhiteClean, ext([scaleR(ring, 0.86)], H - 0.5, H + 0.8), fid);
    /* Detail atap arsitektural: rumah mesin chiller, skylight atrium kaca, & taman atap terapi agar tidak polos */
    LMK.put(matAndesite,   ext([scaleR(ring, 0.42)], H + 0.8, H + 3.6), fid);
    LMK.put(w1SkyGlass,    ext([scaleR(ring, 0.24)], H + 3.5, H + 5.2), fid);
    LMK.put(matLeafL,      box(frame(cx - 18, cz + 38, 0.18), 0, 0, H + 0.8, 22, 0.85, 16), fid);
    LMK.put(matLeafD,      box(frame(cx + 16, cz - 34, 0.18), 0, 0, H + 0.8, 18, 0.85, 14), fid);
    const es = longestEdges(ring, 20);
    if (es[0]) {
      const e0 = es[0];
      LMK.put(matWhiteClean, box(e0.fr, e0.l * 0.5, -3.6, 5.2, 22.0, 0.65, 6.4), fid);
      const jSign = makeLabelSign('rsJantungSign', 'PUSAT JANTUNG NASIONAL', 'RSJPD HARAPAN KITA · SLIPI', '#ffffff', '#0f5c57', '#d92626');
      for (const eg of es.slice(0, 2)) placeSignOnEdge(eg, cx, cz, 17.5, Math.min(30, eg.l * 0.36), 3.8, jSign, 1.4);
    }
  });

  /* RS Kanker Dharmais · Menara Layanan Kanker Baru (w1331301711, 60 m) */
  addDet('w1331301711', ({ r, fid, ring, scaleR, cx, cz }) => {
    const H = r.h; // 60 m
    LMK.put(matAndesite,   ext([scaleR(ring, 1.008)], 0, 2.4), fid);
    LMK.put(matCyanGlass,  ext([scaleR(ring, 0.985)], 2.4, H - 2.0), fid);
    LMK.put(matWhiteClean, ext([scaleR(ring, 1.018)], H - 2.2, H + 1.4), fid);
    LMK.put(matAndesite,   ext([scaleR(ring, 0.68)], H + 1.2, H + 3.6), fid);
    /* Helipad medis atap + sirip vertikal putih ramping */
    LMK.put(matDarkCharc, cyl(cx, cz, H + 3.6, 0.32, 8.8, 8.8, 20), fid);
    LMK.put(spbuYel,      cyl(cx, cz, H + 3.92, 0.08, 7.2, 7.2, 20), fid);
    const es = longestEdges(ring, 12);
    for (const e of es.slice(0, 4)) {
      for (let s = 2.4; s < e.l - 1.5; s += 3.2) LMK.put(matWhiteClean, box(e.fr, s, -0.45, 3.0, 0.32, H - 5.0, 0.72), fid);
    }
    if (es[0]) {
      const dSign = makeLabelSign('dharmaisSign', 'RS KANKER DHARMAIS', 'PUSAT KANKER NASIONAL', '#0d5e6b', '#ffffff', '#e66c1f');
      placeSignOnEdge(es[0], cx, cz, H - 0.4, Math.min(22, es[0].l * 0.60), 3.4, dSign, 1.25);
    }
  });

  /* ============================================================================
     9. SLIPI SKYLINE CORRIDOR (MENARA PENINSULA 84m, WISMA 77 T1 & T2, WISMA 76,
        MENARA BCA WISMA ASIA, PLAZA SLIPI JAYA, WISMA SLIPI, CITICON, BARITO PACIFIC II, KIMAYA SLIPI)
     ============================================================================ */
  /* Hotel Menara Peninsula (w1050185304, 84 m — 1:1 foto menara_peninsula_ext.jpg!) */
  addDet('w1050185304', ({ r, fid, ring, scaleR, cx, cz }) => {
    const H = r.h; // 84 m (koreksi dari OSM 14 m!)
    /* Podium granit terakota (0..12 m) + menara persik-krem 24 lantai + tulang kaca biru-toska tengah + mahkota kaca panorama melebar 4 lantai! */
    LMK.put(matTerra,       ext([safeInset(scaleR(ring, 1.014), 0.50)], 0, 12.0), fid);
    LMK.put(w1SkyGlass,     ext([scaleR(ring, 1.014)], 2.2, 10.2), fid);
    const tRing = scaleR(ring, 0.80);
    LMK.put(matPeninPeach,  ext([safeInset(tRing, 0.50)], 12.0, H - 14.0), fid);
    for (let y = 15.2; y < H - 14.5; y += 3.3) LMK.put(matW77DarkG, ext([scaleR(tRing, 1.006)], y, y + 1.45), fid);
    /* Tulang vertikal kaca biru-toska reflektif di pusat fasad utama */
    const es = longestEdges(tRing, 14);
    for (const e of es.slice(0, 2)) {
      LMK.put(matPullmanTeal, box(e.fr, e.l * 0.5, -0.65, 12.0, Math.min(11.5, e.l * 0.24), H - 25.0, 1.4), fid);
    }
    /* Mahkota kaca panorama 4 lantai melebar (y=70..84 m) + penthouse mekanikal + lis hangat malam */
    LMK.put(matPeninPeach,  ext([scaleR(tRing, 1.06)], H - 14.2, H - 12.6), fid);
    LMK.put(matPullmanTeal, ext([scaleR(tRing, 1.08)], H - 12.6, H - 1.8), fid);
    LMK.put(matPeninPeach,  ext([scaleR(tRing, 1.10)], H - 1.8, H + 0.8), fid);
    LMK.put(lbGlow,         ext([scaleR(tRing, 1.11)], H + 0.8, H + 1.2), fid);
    LMK.put(matAndesite,    ext([scaleR(tRing, 0.62)], H + 0.8, H + 4.8), fid);
    LMK.put(spireM,         cyl(cx, cz, H + 4.8, 9.0, 0.22, 0.08, 6), fid);
    if (es[0]) {
      const mpSign = makeLabelSign('peninsulaSign', 'MENARA PENINSULA', 'HOTEL · JAKARTA SLIPI', '#5c2620', '#f6dfb2', '#d8b454');
      for (const eg of es.slice(0, 2)) placeSignOnEdge(eg, cx, cz, H - 0.5, Math.min(24, eg.l * 0.52), 3.4, mpSign, 2.2);
    }
  });

  /* Wisma 77 Tower 1 (w121240655, 68 m — 1:1 foto wisma_77.webp: sirip perak-putih horizontal & kaca biru-hijau gelap + kanopi segitiga!) */
  addDet('w121240655', ({ r, fid, ring, scaleR, cx, cz }) => {
    const H = r.h; // 68 m
    LMK.put(matAndesite,  ext([scaleR(ring, 1.008)], 0, 2.6), fid);
    LMK.put(matW77DarkG,  ext([scaleR(ring, 0.986)], 2.6, H - 1.6), fid);
    for (let y = 6.2; y < H - 2.0; y += 3.8) LMK.put(matAluSilver, ext([scaleR(ring, 1.018)], y, y + 0.95), fid);
    LMK.put(matAluSilver, ext([scaleR(ring, 1.024)], H - 1.8, H + 1.4), fid);
    LMK.put(matAndesite,  ext([scaleR(ring, 0.60)], H + 1.2, H + 4.2), fid);
    const es = longestEdges(ring, 12);
    if (es[0]) {
      const e0 = es[0];
      /* Kanopi kaca rangka ruang segitiga depan lobi */
      LMK.put(matAluSilver, box(e0.fr, e0.l * 0.5, -3.4, 5.2, 14.0, 0.55, 6.2), fid);
      LMK.put(w1SkyGlass,   box(e0.fr, e0.l * 0.5, -3.4, 5.7, 12.6, 0.22, 5.4), fid);
      const w77Sign = makeLabelSign('wisma77T1Sign', 'WISMA 77', 'TOWER 1 · SLIPI', '#143347', '#ffffff', '#cbd1d8');
      for (const eg of es.slice(0, 2)) placeSignOnEdge(eg, cx, cz, H - 0.2, Math.min(20, eg.l * 0.58), 3.4, w77Sign, 1.25);
    }
  });

  /* Wisma 77 Tower 2 (w501109540, 84 m — rangka struktural putih membungkus tirai kaca biru-toska cerah!) */
  addDet('w501109540', ({ r, fid, ring, scaleR, cx, cz }) => {
    const H = r.h; // 84 m
    LMK.put(matAndesite,   ext([scaleR(ring, 1.008)], 0, 3.0), fid);
    LMK.put(matW77Turq,    ext([scaleR(ring, 0.982)], 3.0, H - 1.8), fid);
    for (let y = 7.2; y < H - 2.2; y += 4.2) LMK.put(matWhiteClean, ext([scaleR(ring, 1.014)], y, y + 0.72), fid);
    LMK.put(matWhiteClean, ext([scaleR(ring, 1.022)], H - 2.2, H + 1.6), fid);
    LMK.put(matDarkCharc,  ext([scaleR(ring, 0.58)], H + 1.4, H + 5.0), fid);
    /* Bingkai pilar sudut putih kokoh */
    const es = longestEdges(ring, 12);
    for (const e of es.slice(0, 4)) {
      for (const s of [1.2, e.l - 1.2]) LMK.put(matWhiteClean, box(e.fr, s, -0.45, 2.8, 1.85, H - 3.6, 1.1), fid);
    }
    if (es[0]) {
      const w772Sign = makeLabelSign('wisma77T2Sign', 'WISMA 77', 'TOWER 2', '#ffffff', '#125a70', '#1d8aa3');
      for (const eg of es.slice(0, 2)) placeSignOnEdge(eg, cx, cz, H - 0.3, Math.min(18, eg.l * 0.52), 3.2, w772Sign, 1.25);
    }
  });

  /* Wisma 76 (w121240654, 76 m — menara kaca sian-biru bertulang vertikal putih bertingkat) */
  addDet('w121240654', ({ r, fid, ring, scaleR, cx, cz }) => {
    const H = r.h;
    LMK.put(matAndesite,   ext([scaleR(ring, 1.006)], 0, 2.8), fid);
    LMK.put(matAplGlass,   ext([scaleR(ring, 0.988)], 2.8, H - 1.6), fid);
    LMK.put(matWhiteClean, ext([scaleR(ring, 1.016)], H - 1.6, H + 1.2), fid);
    LMK.put(matWhiteClean, ext([scaleR(ring, 0.56)], H + 1.0, H + 5.2), fid);
    const es = longestEdges(ring, 14);
    for (const e of es.slice(0, 2)) {
      LMK.put(matWhiteClean, box(e.fr, e.l * 0.5, -0.68, 2.8, 5.2, H + 2.0, 1.4), fid);
    }
    if (es[0]) {
      const w76Sign = makeLabelSign('wisma76Sign', 'WISMA 76', 'SLIPI · JAKARTA', '#11446b', '#ffffff', '#63c5da');
      placeSignOnEdge(es[0], cx, cz, H - 0.4, Math.min(20, es[0].l * 0.48), 3.2, w76Sign, 1.3);
    }
  });

  /* Menara BCA · Wisma Asia (w495395115, 68 m) */
  addDet('w495395115', ({ r, fid, ring, scaleR, cx, cz }) => {
    const H = r.h;
    LMK.put(matAndesite,  ext([scaleR(ring, 1.008)], 0, 2.8), fid);
    LMK.put(w1SkyGlass,   ext([scaleR(ring, 0.988)], 2.8, H - 2.6), fid);
    for (let y = 7.0; y < H - 3.0; y += 4.2) LMK.put(matAluSilver, ext([scaleR(ring, 1.012)], y, y + 0.55), fid);
    LMK.put(spbuBlu,      ext([scaleR(ring, 1.022)], H - 2.8, H + 0.8), fid);
    LMK.put(matAluSilver, ext([scaleR(ring, 0.60)], H + 0.8, H + 3.8), fid);
    const es = longestEdges(ring, 16);
    if (es[0]) {
      const bcaSign = makeLabelSign('wismaAsiaSign', 'BCA · WISMA ASIA', 'KCU SLIPI', '#0e4595', '#ffffff', '#e6b832');
      for (const eg of es.slice(0, 2)) placeSignOnEdge(eg, cx, cz, H - 0.9, Math.min(24, eg.l * 0.42), 3.4, bcaSign, 1.3);
    }
  });

  /* Plaza Slipi Jaya (w120911811, 22 m) */
  addDet('w120911811', ({ r, fid, ring, scaleR, cx, cz }) => {
    const H = r.h;
    LMK.put(matAndesite,   ext([scaleR(ring, 1.008)], 0, 1.6), fid);
    LMK.put(w1SkyGlass,    ext([safeInset(ring, 0.48) || scaleR(ring, 0.94)], 3.4, 12.8), fid);
    LMK.put(matWhiteClean, ext([ring], 1.6, 3.8), fid);
    LMK.put(matWhiteClean, ext([ring], 12.5, H - 2.4), fid);
    LMK.put(spbuBlu,       ext([scaleR(ring, 1.018)], H - 2.8, H - 0.6), fid);
    LMK.put(matAluSilver,  ext([scaleR(ring, 1.022)], H - 0.6, H + 0.9), fid);
    LMK.put(w1SkyGlass,    ext([scaleR(ring, 0.42)], H + 0.8, H + 3.2), fid);
    const es = longestEdges(ring, 16);
    if (es[0]) {
      const sjSign = makeLabelSign('slipiJayaSign', 'PLAZA SLIPI JAYA', 'SHOPPING CENTER', '#144c9e', '#ffffff', '#e66c1f');
      placeSignOnEdge(es[0], cx, cz, H - 1.5, Math.min(24, es[0].l * 0.46), 3.4, sjSign, 1.25);
    }
  });

  /* Wisma Slipi (w121243102, 58 m) & Gedung Citicon (w122160048, 82 m) */
  addDet('w121243102', ({ r, fid, ring, scaleR, cx, cz }) => {
    const H = r.h;
    LMK.put(matAndesite, ext([scaleR(ring, 1.008)], 0, 2.4), fid);
    LMK.put(w1Champ,     ext([scaleR(ring, 0.992)], 2.4, H - 1.4), fid);
    for (let y = 6.0; y < H - 2.2; y += 3.8) LMK.put(matW77DarkG, ext([scaleR(ring, 0.998)], y, y + 1.75), fid);
    LMK.put(w1Champ,     ext([scaleR(ring, 1.018)], H - 1.4, H + 1.0), fid);
    LMK.put(spireM,      cyl(cx, cz, H + 1.0, 12.0, 0.24, 0.08, 6), fid);
  });

  addDet('w122160048', ({ r, fid, ring, scaleR, cx, cz }) => {
    const H = r.h;
    LMK.put(matAndesite,  ext([scaleR(ring, 1.008)], 0, 3.0), fid);
    LMK.put(matW77DarkG,  ext([scaleR(ring, 0.986)], 3.0, H - 2.0), fid);
    for (let y = 7.0; y < H - 2.4; y += 4.0) LMK.put(matAluSilver, ext([scaleR(ring, 1.016)], y, y + 0.65), fid);
    LMK.put(matAluSilver, ext([scaleR(ring, 1.022)], H - 2.0, H + 1.4), fid);
    LMK.put(matDarkCharc, ext([scaleR(ring, 0.56)], H + 1.2, H + 4.8), fid);
    const es = longestEdges(ring, 14);
    if (es[0]) {
      const cSign = makeLabelSign('citiconSign', 'CITICON', 'SLIPI · JAKARTA BARAT', '#182c40', '#ffffff', '#52b8d8');
      placeSignOnEdge(es[0], cx, cz, H - 0.3, Math.min(18, es[0].l * 0.48), 3.2, cSign, 1.25);
    }
  });

  /* Wisma Barito Pacific II (w1331313604, 108 m — menara hijau modern ber-sky-terrace & kisi aluminium!) */
  addDet('w1331313604', ({ r, fid, ring, scaleR, cx, cz }) => {
    const H = r.h; // 108 m
    LMK.put(matAndesite,       ext([scaleR(ring, 1.008)], 0, 4.2), fid);
    LMK.put(matSohoBladeGlass, ext([scaleR(ring, 0.984)], 4.2, H - 3.0), fid);
    for (let y = 8.4; y < H - 3.5; y += 4.2) LMK.put(matAluSilver, ext([scaleR(ring, 1.012)], y, y + 0.48), fid);
    /* 3 sky-terrace taman hijau bertingkat ikonik Barito Pacific II */
    for (const ty of [28, 56, 84]) {
      LMK.put(matWhiteClean, ext([scaleR(ring, 1.028)], ty, ty + 0.95), fid);
      LMK.put(matLeafL,      ext([scaleR(ring, 1.018)], ty + 0.95, ty + 3.2), fid);
      LMK.put(matLeafD,      ext([scaleR(ring, 1.024)], ty + 1.6, ty + 2.8), fid);
    }
    LMK.put(matAluSilver, ext([scaleR(ring, 1.022)], H - 3.0, H + 1.6), fid);
    LMK.put(matDarkCharc, ext([scaleR(ring, 0.62)], H + 1.4, H + 5.8), fid);
    LMK.put(lbGlow,       ext([scaleR(ring, 1.026)], H + 1.4, H + 1.9), fid);
    const es = longestEdges(ring, 16);
    if (es[0]) {
      const bpSign = makeLabelSign('baritoSign', 'BARITO PACIFIC II', 'SLIPI GREEN TOWER', '#123d3b', '#ffffff', '#63c27a');
      placeSignOnEdge(es[0], cx, cz, H - 0.8, Math.min(24, es[0].l * 0.50), 3.6, bpSign, 1.3);
    }
  });

  /* Kimaya Slipi Jakarta by Harris (w120908550, 60 m — putih-abu hangat + pita jingga Harris + kolam podium!) */
  addDet('w120908550', ({ r, fid, ring, scaleR, cx, cz }) => {
    const H = r.h; // 60 m
    LMK.put(matAndesite,   ext([scaleR(ring, 1.008)], 0, 10.5), fid);
    LMK.put(w1Pool,        ext([scaleR(ring, 0.88)], 10.5, 11.1), fid); // kolam podium hotel
    const tRing = scaleR(ring, 0.78);
    LMK.put(matWhiteClean, ext([tRing], 10.5, H - 1.8), fid);
    for (let y = 14.0; y < H - 2.2; y += 3.4) LMK.put(w1SkyGlass, ext([scaleR(tRing, 1.006)], y, y + 1.45), fid);
    LMK.put(matTaOrange,   ext([scaleR(tRing, 1.024)], H - 2.2, H + 0.6), fid);
    LMK.put(matWhiteClean, ext([scaleR(tRing, 0.55)], H + 0.6, H + 3.4), fid);
    const es = longestEdges(tRing, 12);
    for (const e of es.slice(0, 2)) {
      LMK.put(matTaOrange, box(e.fr, e.l * 0.18, -0.52, 10.5, 2.2, H - 11.0, 0.72), fid);
    }
    if (es[0]) {
      const kSign = makeLabelSign('kimayaSign', 'KIMAYA SLIPI', 'BY HARRIS', '#e66c1f', '#ffffff', '#1e2630');
      placeSignOnEdge(es[0], cx, cz, H - 0.6, Math.min(20, es[0].l * 0.56), 3.2, kSign, 1.35);
    }
  });

  /* ============================================================================
     10. REVISIT NOTABLE LANDMARKS JATIPULO – KOTA BAMBU – SLIPI – KEMANGGISAN – PETAMBURAN – PEJOMPONGAN
         (1:1 FOTO REFERENSI: WISMA 81 TOTO, KAPAL API COSMAS GOZALI, DINAS TEKNIS JATIBARU,
          POLRES METRO JAKBAR, PLN PUSENLIS, UPDL PLN, DINAS PERTAMANAN DKI, TWIN PLAZA,
          PASAR SLIPI/PINTU AIR/LONTAR, RUSUN PETAMBURAN + LAPANGAN, STIA LAN, BETHEL, REGINA PACIS)
     ============================================================================ */
  const matPlnCyan  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x0099cc, roughness: 0.36, metalness: 0.16 }), 'plnCyan',  { scale: 0.44, wetK: 0.18 });
  const matRawConc  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xa6a39b, roughness: 0.72, metalness: 0.04 }), 'rawConc',  { scale: 0.38, wetK: 0.26 });
  const matBniTeal  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x006b76, roughness: 0.42, metalness: 0.14 }), 'bniTeal',  { scale: 0.42, wetK: 0.20 });

  /* A) WISMA 81 / TOTO TOWER SLIPI (w505191630, 92 m — 1:1 foto wisma81_toto.webp, PT Airmas Asri, GREENSHIP Platinum!)
        Dua bilah kaca biru-tua reflektif terpisah core perak + podium sirip aluminium bergelombang tema tetesan air + logo TOTO! */
  addDet('w505191630', ({ r, fid, ring, o, cx, cz, scaleR }) => {
    const H = r.h; // 92 m
    const f = frame(cx, cz, o.a);
    const L = Math.max(28, o.u1 - o.u0), W = Math.max(24, o.v1 - o.v0);
    /* Lobi bawah ganda kaca hangat + kanopi putih kantilever */
    LMK.put(matAndesite,   ext([scaleR(ring, 1.006)], 0, 1.6), fid);
    LMK.put(w1Champ,       ext([scaleR(ring, 0.94)], 1.6, 8.2), fid);
    LMK.put(w1SkyGlass,    ext([scaleR(ring, 0.96)], 1.8, 7.6), fid);
    /* Core perak tengah & dua bilah menara kaca biru-tua Low-E vertikal tinggi (y=8.2..92 m) */
    LMK.put(matAluSilver,  box(f, 0, 0, 8.2, L * 0.24, H - 9.8, W * 0.78), fid);
    for (const sd of [-1, 1]) {
      const slW = L * 0.34, slD = W * 0.86, offU = sd * (L * 0.26);
      LMK.put(matW77DarkG,  box(f, offU, 0, 8.2, slW, H - 8.2, slD), fid);
      LMK.put(matAluSilver, box(f, offU, 0, H - 0.8, slW + 0.5, 1.4, slD + 0.5), fid);
      /* Mullion vertikal ramping kaca curtain wall */
      for (let dv = -slD * 0.44; dv <= slD * 0.44; dv += 3.2) {
        LMK.put(matAluSilver, box(f, offU + sd * (slW * 0.5 + 0.14), dv, 8.6, 0.22, H - 9.4, 0.18), fid);
      }
    }
    /* Podium sirip aluminium bergelombang "water-drop wave" menonjol (y=8.2..27 m) di sisi depan + kanopi putih! */
    const es = longestEdges(ring, 18);
    if (es[0]) {
      const e0 = es[0], pW = Math.min(34, e0.l * 0.54);
      LMK.put(matWhiteClean, box(e0.fr, e0.l * 0.5, -4.6, 7.8, pW + 3.0, 0.52, 6.2), fid); // kanopi masuk putih
      LMK.put(matDarkCharc,  box(e0.fr, e0.l * 0.5, -1.8, 8.4, pW, 18.8, 4.4), fid);
      /* 26 sirip vertikal aluminium dengan profil gelombang sinusoidal khas foto Wisma 81 TOTO! */
      const nFin = 26;
      for (let k = 0; k < nFin; k++) {
        const u = e0.l * 0.5 - pW * 0.48 + (k / (nFin - 1)) * (pW * 0.96);
        const wave = Math.sin((k / (nFin - 1)) * Math.PI * 2.0) * 0.85;
        LMK.put(matAluSilver, box(e0.fr, u, -4.2 - wave * 0.45, 8.4, 0.28, 19.0, 1.15 + Math.abs(wave) * 0.5), fid);
      }
      const totoPSign = makeLabelSign('totoPodSign', 'TOTO · WISMA 81', 'PT SURYA TOTO INDONESIA', '#22313f', '#ffffff', '#63c5da');
      placeSignOnEdge(e0, cx, cz, 26.2, Math.min(18, pW * 0.58), 2.8, totoPSign, 4.6);
      const totoCSign = makeLabelSign('totoCrownSign', 'TOTO', 'WISMA 81', '#143248', '#ffffff', '#cbd1d8');
      for (const eg of es.slice(0, 2)) placeSignOnEdge(eg, cx, cz, H - 1.2, Math.min(16, eg.l * 0.34), 3.4, totoCSign, 1.4);
    }
    LMK.put(matDarkCharc, box(f, 0, 0, H, L * 0.46, 3.6, W * 0.48), fid);
  });

  /* B) KAPAL API GROUP GLOBAL HQ (w493636125 Gedung B 28m & w493636133 Gedung A 22m — 1:1 foto kapal_api.jpg, Atelier Cosmas Gozali!)
        Beton ekspos panel geometris miring "biji kopi merekah" + kisi kayu jati horizontal + kanopi kaca toska + pohon atap! */
  const buildKapalApi = (id, isGedungB) => {
    addDet(id, ({ r, fid, ring, scaleR, cx, cz }) => {
      const H = r.h;
      LMK.put(matAndesite,  ext([scaleR(ring, 1.006)], 0, 1.6), fid);
      LMK.put(matRawConc,   ext([scaleR(ring, 0.986)], 1.6, H - 1.2), fid);
      LMK.put(matRawConc,   ext([scaleR(ring, 1.012)], H - 1.2, H + 0.6), fid);
      /* Kanopi kaca biru-toska kantilever & pohon rimbun di atap persis foto Atelier Cosmas Gozali! */
      LMK.put(matPullmanTeal, ext([scaleR(ring, 0.55)], H + 0.6, H + 1.4), fid);
      for (const [dx, dz] of [[-7, -5], [6, 4], [-3, 7], [7, -6]]) {
        LMK.put(woodLM,   cyl(cx + dx, cz + dz, H + 0.6, 2.2, 0.22, 0.16, 6), fid);
        LMK.put(matLeafL, new THREE.IcosahedronGeometry(2.6, 1).scale(1, 0.78, 1).translate(cx + dx, H + 3.6, cz + dz), fid);
      }
      /* Panel beton ekspos menonjol miring (biji kopi merekah) + kisi kayu jati horizontal */
      const es = longestEdges(ring, 14);
      for (const e of es.slice(0, 4)) {
        for (let y = 3.2; y < H - 3.0; y += 4.6) {
          for (let s = 3.5; s < e.l - 3.5; s += 6.2) {
            const tilt = ((Math.round(s + y) % 2 === 0) ? 1 : -1) * 0.18;
            const gPan = new THREE.BoxGeometry(4.8, 3.6, 1.15).rotateX(tilt).rotateY(e.fr.ry);
            const [px, pz] = e.fr.P(s, -0.52);
            gPan.translate(px, y + 1.8, pz);
            LMK.put(matRawConc, gPan, fid);
          }
        }
        /* Kisi bilah kayu jati horizontal di sayap kanan fasad */
        for (let y = 3.0; y < H - 1.8; y += 1.05) {
          LMK.put(woodLM, box(e.fr, e.l * 0.82, -0.48, y, e.l * 0.24, 0.24, 0.55), fid);
        }
      }
      if (isGedungB && es[0]) {
        const kaSign = makeLabelSign('kapalApiSign', 'KAPAL API GROUP', 'PT SANTOS JAYA ABADI · JATIBARU', '#2c1e16', '#f7e3b5', '#c83424');
        for (const eg of es.slice(0, 2)) placeSignOnEdge(eg, cx, cz, H - 0.6, Math.min(20, eg.l * 0.62), 2.8, kaSign, 1.35);
      }
    });
  };
  buildKapalApi('w493636125', true);
  buildKapalApi('w493636133', false);

  /* C) KOMPLEKS DINAS TEKNIS JATIBARU: DCKTRP DKI (w492512037, 62m), GEDUNG PARKIR (w492512013, 36m),
        DINAS PERUMAHAN DKI (w492512057, 34m), & MASJID AL-AMANAH (w492512041) */
  addDet('w492512037', ({ r, fid, ring, scaleR, cx, cz }) => {
    const H = r.h;
    LMK.put(matAndesite,   ext([scaleR(ring, 1.008)], 0, 2.4), fid);
    LMK.put(matWhiteClean, ext([scaleR(ring, 0.990)], 2.4, H - 1.6), fid);
    for (let y = 6.0; y < H - 2.4; y += 3.8) {
      LMK.put(matW77DarkG,  ext([scaleR(ring, 0.998)], y, y + 1.8), fid);
      LMK.put(matAluSilver, ext([scaleR(ring, 1.016)], y + 1.8, y + 2.25), fid);
    }
    LMK.put(spbuBlu,       ext([scaleR(ring, 1.020)], H - 2.0, H - 0.5), fid);
    LMK.put(matWhiteClean, ext([scaleR(ring, 1.022)], H - 0.5, H + 1.2), fid);
    LMK.put(matDarkCharc,  ext([scaleR(ring, 0.56)], H + 1.1, H + 4.4), fid);
    const es = longestEdges(ring, 16);
    if (es[0]) {
      const dtSign = makeLabelSign('dinasTeknisSign', 'DINAS CIPTA KARYA DKI', 'TATA RUANG & PERTANAHAN · JATIBARU', '#123e7a', '#ffffff', '#e6b832');
      for (const eg of es.slice(0, 2)) placeSignOnEdge(eg, cx, cz, H - 0.9, Math.min(24, eg.l * 0.48), 3.2, dtSign, 1.35);
    }
  });
  addDet('w492512013', ({ r, fid, ring, scaleR }) => {
    const H = r.h;
    LMK.put(matAndesite, ext([scaleR(ring, 1.006)], 0, 1.6), fid);
    LMK.put(matCoolGrey, ext([scaleR(ring, 0.992)], 1.6, H - 0.8), fid);
    for (let y = 4.6; y < H - 1.2; y += 3.4) LMK.put(matDarkCharc, ext([scaleR(ring, 0.998)], y, y + 1.35), fid);
    LMK.put(matAluSilver, ext([scaleR(ring, 1.016)], H - 0.8, H + 0.8), fid);
  });
  addDet('w492512057', ({ r, fid, ring, scaleR, cx, cz }) => {
    const H = r.h, glassCore = safeInset(ring, 0.48) || scaleR(ring, 0.94);
    LMK.put(w1SkyGlass,    ext([glassCore], 1.8, H - 1.4), fid);
    LMK.put(matWhiteClean, ext([ring], 0, 4.2), fid);
    for (let y = 5.8; y < H - 1.6; y += 3.6) LMK.put(matWhiteClean, ext([ring], y, Math.min(H - 1.2, y + 2.0)), fid);
    LMK.put(matPolriNavy,  ext([scaleR(ring, 1.018)], H - 1.8, H - 0.4), fid);
    LMK.put(matWhiteClean, ext([scaleR(ring, 1.020)], H - 0.4, H + 0.9), fid);
    const es = longestEdges(ring, 16);
    if (es[0]) {
      const dpSign = makeLabelSign('dinasPerumSign', 'DINAS PERUMAHAN DKI', 'PEMPROV DKI JAKARTA', '#18427a', '#ffffff', '#f0b832');
      placeSignOnEdge(es[0], cx, cz, H - 0.8, Math.min(20, es[0].l * 0.45), 2.8, dpSign, 1.25);
    }
  });
  addDet('w492512041', ({ r, fid, ring, scaleR, cx, cz }) => {
    const H = r.h;
    LMK.put(matWhiteClean, ext([scaleR(ring, 0.994)], 0, H - 0.5), fid);
    LMK.put(matHarkitTeal, ext([scaleR(ring, 1.016)], H - 1.0, H + 0.4), fid);
    /* Kubah hijau zamrud beriga + menara ramping Masjid Al-Amanah */
    LMK.put(matWhiteClean, cyl(cx, cz, H + 0.3, 2.2, 8.8, 9.2, 16), fid);
    LMK.put(matBpGrn,      new THREE.SphereGeometry(8.6, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5).scale(1, 0.82, 1).translate(cx, H + 2.4, cz), fid);
    LMK.put(goldM,         cyl(cx, cz, H + 9.2, 2.8, 0.14, 0.06, 6), fid);
    LMK.put(matWhiteClean, cyl(cx + 16, cz - 14, 0, 22.0, 1.6, 2.0, 10), fid);
    LMK.put(matBpGrn,      new THREE.SphereGeometry(1.8, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5).translate(cx + 16, 22.0, cz - 14), fid);
  });

  /* D) POLRES METRO JAKARTA BARAT (w497089957, 38 m — 1:1 foto polres_jakbar.jpg!)
        Sayap depan Satreskrim 4 lantai krem-putih berplint abu-biru + kanopi putih lengkung + papan kuning SATUAN RESERSE KRIMINAL
        + menara utama Mako 10 lantai perak-biru di belakangnya bertuliskan POLRES METRO JAKARTA BARAT! */
  addDet('w497089957', ({ r, fid, ring, o, cx, cz, scaleR }) => {
    const H = r.h; // 38 m
    const f = frame(cx, cz, o.a);
    const L = Math.max(30, o.u1 - o.u0), W = Math.max(24, o.v1 - o.v0);
    /* Sayap depan Satreskrim 4 lantai (0..15 m) persis foto JPNN: dasar abu-biru + badan krem-putih + jendela gelap */
    LMK.put(matVerandaBlu, ext([scaleR(ring, 1.006)], 0, 4.8), fid);
    LMK.put(matTaCream,    ext([scaleR(ring, 0.992)], 4.8, 15.2), fid);
    for (const y of [6.4, 10.6]) LMK.put(matW77DarkG, ext([scaleR(ring, 1.002)], y, y + 2.1), fid);
    LMK.put(matWhiteClean, ext([scaleR(ring, 1.014)], 15.0, 16.0), fid);
    /* Menara utama Mako 10 lantai (15..38 m) bergaris perak-putih & pita kaca biru cerah */
    const tRing = scaleR(ring, 0.64);
    LMK.put(matAluSilver,  ext([tRing], 15.0, H - 1.2), fid);
    for (let y = 18.0; y < H - 2.0; y += 3.6) LMK.put(matPlnCyan, ext([scaleR(tRing, 1.008)], y, y + 1.6), fid);
    LMK.put(matPolriNavy,  ext([scaleR(tRing, 1.018)], H - 1.8, H + 0.8), fid);
    const es = longestEdges(ring, 16);
    if (es[0]) {
      const e0 = es[0];
      /* Kanopi carport lengkung putih + papan kuning SATUAN RESERSE KRIMINAL POLRES METRO JAKARTA BARAT */
      LMK.put(matWhiteClean, box(e0.fr, e0.l * 0.5, -4.4, 3.6, 18.0, 0.36, 6.2), fid);
      const resSign = makeLabelSign('polresResSign', 'SATUAN RESERSE KRIMINAL', 'POLRES METRO JAKARTA BARAT', '#f2c21a', '#162030', '#162030');
      placeSignOnEdge(e0, cx, cz, 5.4, Math.min(24, e0.l * 0.52), 2.3, resSign, 1.15);
      const makoSign = makeLabelSign('polresMakoSign', 'POLRES METRO JAKARTA BARAT', 'POLDA METRO JAYA', '#283647', '#ffffff', '#f2c21a');
      for (const eg of es.slice(0, 2)) placeSignOnEdge(eg, cx, cz, H - 0.5, Math.min(22, eg.l * 0.42), 3.0, makoSign, 1.35);
    }
    void f; void L; void W;
  });

  /* E) UPDL JAKARTA PLN CORPORATE UNIVERSITY (w121239712, 24 m) */
  const buildPlnCampus = (id, title, sub) => {
    addDet(id, ({ r, fid, ring, scaleR, cx, cz }) => {
      const H = r.h;
      LMK.put(matAndesite,   ext([scaleR(ring, 1.008)], 0, 1.8), fid);
      LMK.put(w1SkyGlass,    ext([safeInset(ring, 0.48) || scaleR(ring, 0.94)], 2.2, H - 1.8), fid);
      LMK.put(matWhiteClean, ext([ring], 1.8, 5.2), fid);
      for (let y = 7.05; y < H - 1.8; y += 3.8) LMK.put(matWhiteClean, ext([ring], y, Math.min(H - 1.4, y + 1.95)), fid);
      /* Pita mahkota khas PLN: biru sian listrik + kuning petir */
      LMK.put(matPlnCyan,    ext([scaleR(ring, 1.018)], H - 2.2, H - 0.6), fid);
      LMK.put(spbuYel,       ext([scaleR(ring, 1.022)], H - 0.6, H - 0.1), fid);
      LMK.put(matWhiteClean, ext([scaleR(ring, 1.022)], H - 0.1, H + 0.8), fid);
      /* Rooftop coworking garden & pergola hijau (khusus PLN Pusenlis / UPDL) */
      LMK.put(matLeafL,      ext([scaleR(ring, 0.52)], H + 0.7, H + 1.6), fid);
      LMK.put(matAluSilver,  ext([scaleR(ring, 0.30)], H + 1.5, H + 4.0), fid);
      const es = longestEdges(ring, 16);
      if (es[0]) {
        const pSign = makeLabelSign('pln_' + id, title, sub, '#0088b8', '#ffffff', '#f4c425');
        for (const eg of es.slice(0, 2)) placeSignOnEdge(eg, cx, cz, H - 1.1, Math.min(24, eg.l * 0.48), 3.0, pSign, 1.3);
      }
    });
  };
  /* E2) PT PLN PUSENLIS (w122152161): 5 lantai (OSM building:levels=5; tender PLN 2018 "Lantai 5 Sayap Barat"), putih
         berpita jendela horizontal (Street View Apr 2025), atap metal biru di sayap utara + siku dan atap datar bermesin
         di sayap barat (citra udara Nov 2024). Bentuk atap metal dan detail bay fasad: belum terverifikasi (tertutup pohon). */
  addDet('w122152161', ({ r, fid, ring }) => {
    const H = r.h - 1.0, FL = (H - 1.2) / 5, core = safeInset(ring, 0.5);
    LMK.put(matAndesite, ext([offR(ring, 0.12)], -0.15, 1.2), fid);
    LMK.put(w1SkyGlass,  ext([core], 1.2, H - 0.3), fid);
    LMK.put(matCoolGrey, ext([core], H - 0.3, H), fid);
    for (let i = 0; i <= 5; i++) LMK.put(matWhiteClean, hollowParapet(ring, i ? 1.2 + i * FL - 1.5 : 1.2, i === 5 ? H + 1.0 : 1.2 + i * FL + 1.0, 0, 0.42), fid);
    /* Sayap barat = 4 titik sudut OSM di barat daya; sisanya sayap utara + siku */
    const at = (x, z) => ring.reduce((b, p) => (Math.hypot(p[0] - x, p[1] - z) < Math.hypot(b[0] - x, b[1] - z) ? p : b));
    const westIds = [at(-2132, 408), at(-2132, 381), at(-2097.5, 381), at(-2070, 407)];
    const westWing = ring.filter(p => westIds.includes(p)), northElbow = ring.filter(p => p !== westIds[0] && p !== westIds[1]);
    LMK.put(matRoofBlue, polyLimasan(safeInset(northElbow, 0.6), H + 0.05, 1.6, 0, 9, 4), fid);
    const eW = longestEdges(westWing, 10)[0];
    if (eW) {
      const fw = frame(westWing.reduce((t, p) => t + p[0], 0) / westWing.length, westWing.reduce((t, p) => t + p[1], 0) / westWing.length, eW.fr.a);
      for (const du of [-12, -4, 4]) LMK.put(matAluSilver, box(fw, du, 0, H, 5.2, 1.9, 3.2), fid);
      LMK.put(matDarkCharc, box(fw, 13, 0, H, 6.0, 2.6, 5.0), fid);
    }
  });
  buildPlnCampus('w121239712', 'UPDL JAKARTA · PLN', 'PLN CORPORATE UNIVERSITY · SLIPI');

  /* F) DINAS PERTAMANAN & HUTAN KOTA PROVINSI DKI JAKARTA (w155112811, 18 m — biofilik rimbun!) */
  addDet('w155112811', ({ r, fid, ring, scaleR, cx, cz }) => {
    const H = r.h;
    LMK.put(w1SkyGlass,    ext([safeInset(ring, 0.48) || scaleR(ring, 0.94)], 1.6, H - 1.6), fid);
    LMK.put(matWhiteClean, ext([ring], 0, 4.2), fid);
    for (let y = 4.2; y < H - 2.4; y += 4.2) {
      LMK.put(matWhiteClean, ext([ring], y + 1.9, Math.min(H - 1.2, y + 4.2)), fid);
      LMK.put(matLeafL,      ext([scaleR(ring, 1.022)], y - 0.4, y + 0.5), fid); // teras tanaman hijau tiap lantai
    }
    LMK.put(matTerra, ext([scaleR(ring, 1.024)], H - 1.2, H + 1.4), fid);
    const es = longestEdges(ring, 14);
    if (es[0]) {
      const thSign = makeLabelSign('dinasTamanSign', 'DINAS PERTAMANAN & HUTAN KOTA', 'PROVINSI DKI JAKARTA · KS TUBUN', '#1f6e3c', '#ffffff', '#e6c24a');
      for (const eg of es.slice(0, 2)) placeSignOnEdge(eg, cx, cz, H - 1.6, Math.min(24, eg.l * 0.62), 2.8, thSign, 1.3);
    }
  });

  /* G) HOTEL TWIN PLAZA TOMANG (w122160058, 88 m) & JAKARTA INTERNATIONAL TOWER (w1331293709, 84 m) */
  addDet('w122160058', ({ r, fid, ring, scaleR, cx, cz }) => {
    const H = r.h;
    LMK.put(matAndesite,  ext([scaleR(ring, 1.008)], 0, 3.5), fid);
    LMK.put(w1Champ,      ext([scaleR(ring, 0.992)], 3.5, H - 2.4), fid);
    for (let y = 7.5; y < H - 3.0; y += 3.6) LMK.put(matW77DarkG, ext([scaleR(ring, 0.999)], y, y + 1.65), fid);
    LMK.put(matTaCream,   ext([scaleR(ring, 1.032)], H - 2.6, H + 1.0), fid);
    LMK.put(matTerra,     ext([scaleR(ring, 0.72)], H + 1.0, H + 5.2), fid);
    const es = longestEdges(ring, 12);
    if (es[0]) {
      const tpSign = makeLabelSign('twinPlazaSign', 'TWIN PLAZA HOTEL', 'TOMANG · JAKARTA', '#6e3426', '#f7e5be', '#d8b454');
      for (const eg of es.slice(0, 2)) placeSignOnEdge(eg, cx, cz, H - 0.8, Math.min(20, eg.l * 0.75), 3.2, tpSign, 1.35);
    }
  });
  addDet('w1331293709', ({ r, fid, ring, scaleR, cx, cz }) => {
    const H = r.h;
    LMK.put(matAndesite,  ext([scaleR(ring, 1.008)], 0, 3.2), fid);
    LMK.put(matAplGlass,  ext([scaleR(ring, 0.986)], 3.2, H - 1.8), fid);
    for (let y = 7.4; y < H - 2.2; y += 4.0) LMK.put(matAluSilver, ext([scaleR(ring, 1.014)], y, y + 0.58), fid);
    LMK.put(matAluSilver, ext([scaleR(ring, 1.022)], H - 1.8, H + 1.6), fid);
    LMK.put(matDarkCharc, ext([scaleR(ring, 0.56)], H + 1.5, H + 5.0), fid);
    const es = longestEdges(ring, 14);
    if (es[0]) {
      const jiSign = makeLabelSign('jitSign', 'JAKARTA INTL TOWER', 'SLIPI · S. PARMAN', '#133859', '#ffffff', '#63c5da');
      for (const eg of es.slice(0, 2)) placeSignOnEdge(eg, cx, cz, H - 0.3, Math.min(22, eg.l * 0.56), 3.4, jiSign, 1.3);
    }
  });

  /* H) PASAR SLIPI (w120910680), PASAR PINTU AIR (w315562271), & PASAR LONTAR KEBON MELATI (w155110132)
        Upgraded from plain stacked boxes into genuine architectural Perumda Pasar Jaya market halls:
        recessed retail ground arcade, rhythmic structural pilasters, upper ventilation louvers, standing-seam roof ribs,
        ventilated clerestory monitor with structural trusses, screened MEP yard, & grounded cantilevered entrance portico! */
  const buildPasarJaya = (id, title, accentMat) => {
    addDet(id, ({ r, fid, ring, scaleR, cx, cz, o }) => {
      const H = Math.max(9.5, r.h);
      const yArcade = 4.2;
      const bDepth = Math.max(8, Math.min(o.u1 - o.u0, o.v1 - o.v0));
      const ribLen = Math.max(6, bDepth - 4.0);
      /* Grounded plinth + recessed dark retail arcade base + upper articulated plaster body */
      LMK.put(matAndesite,  ext([scaleR(ring, 1.008)], -0.15, 0.65), fid);
      LMK.put(matDarkCharc, ext([safeInset(scaleR(ring, 0.974), 0.50)], 0.65, yArcade), fid);
      LMK.put(w1SkyGlass,   ext([scaleR(ring, 0.974)], 0.95, yArcade - 0.55), fid);
      LMK.put(matTaCream,   ext([scaleR(ring, 0.992)], yArcade, H - 1.5), fid);
      /* Accent corporate spandrel fascia + stepped aluminum cornice + perimeter parapet wall */
      LMK.put(accentMat,    ext([scaleR(ring, 1.016)], H - 2.1, H - 0.55), fid);
      LMK.put(matCoolGrey,  ext([scaleR(ring, 1.014)], H - 0.55, H + 0.25), fid);
      LMK.put(matAndesite,  ext([scaleR(ring, 0.985)], H + 0.25, H + 0.85), fid);
      LMK.put(matCoolGrey,  ext([scaleR(ring, 0.945)], H + 0.25, H + 0.52), fid);
      /* Clerestory roof monitor with standing-seam roof cap + continuous glazing + screened MEP unit */
      LMK.put(matDarkCharc, ext([scaleR(ring, 0.58)], H + 0.50, H + 1.05), fid);
      LMK.put(w1SkyGlass,   ext([scaleR(ring, 0.59)], H + 1.05, H + 2.15), fid);
      LMK.put(matAluSilver, ext([scaleR(ring, 0.62)], H + 2.15, H + 2.65), fid);
      LMK.put(matDarkCharc, ext([scaleR(ring, 0.56)], H + 2.65, H + 2.95), fid);
      const es = longestEdges(ring, 12);
      for (let ei = 0; ei < Math.min(4, es.length); ei++) {
        const e = es[ei];
        /* Structural bay pilasters from grounded plinth to cornice + recessed upper louver windows */
        const nBays = Math.max(3, Math.round(e.l / 5.8));
        const bw = e.l / nBays;
        for (let bi = 0; bi <= nBays; bi++) {
          const u = bi * bw;
          LMK.put(matTaCream, box(e.fr, u, -0.34, 0.0, 0.62, H - 0.3, 0.72), fid);
          LMK.put(accentMat,  box(e.fr, u, -0.42, 0.65, 0.68, yArcade - 0.65, 0.16), fid);
          if (bi < nBays) {
            const um = u + bw * 0.5;
            LMK.put(matDarkCharc, box(e.fr, um, -0.14, yArcade + 1.15, bw - 1.1, Math.max(1.4, H - yArcade - 3.6), 0.26), fid);
            LMK.put(matCoolGrey,  box(e.fr, um, -0.26, yArcade + 1.65, bw - 1.3, 0.18, 0.28), fid);
            LMK.put(matCoolGrey,  box(e.fr, um, -0.26, yArcade + 2.45, bw - 1.3, 0.18, 0.28), fid);
            /* Roof transverse standing-seam ribs spanning cleanly inside upper roof slab */
            if (ei === 0) {
              LMK.put(matCoolGrey, box(e.fr, um, ribLen * 0.5 + 1.5, H + 0.54, 0.22, 0.22, ribLen), fid);
            }
          }
        }
        /* Continuous perimeter parapet coping cap + cantilevered front market entrance portico canopy */
        LMK.put(matDarkCharc, box(e.fr, e.l * 0.5, -0.10, H + 0.82, e.l + 0.4, 0.18, 0.42), fid);
        if (ei === 0) {
          const cW = Math.min(18.0, e.l * 0.36);
          LMK.put(matDarkCharc, box(e.fr, e.l * 0.5, -2.1, yArcade + 0.05, cW, 0.38, 3.8), fid);
          LMK.put(accentMat,    box(e.fr, e.l * 0.5, -3.95, yArcade + 0.15, cW + 0.2, 0.54, 0.22), fid);
          for (const du of [-cW * 0.44, 0, cW * 0.44]) {
            const [px, pz] = e.fr.P(e.l * 0.5 + du, -3.55);
            LMK.put(matAndesite, cyl(px, pz, -0.15, 0.65, 0.26, 0.28, 8), fid);
            LMK.put(matCoolGrey, cyl(px, pz,  0.50, yArcade - 0.42, 0.15, 0.16, 8), fid);
          }
        }
      }
      if (es[0]) {
        const psSign = makeLabelSign('pj_' + id, title, 'PERUMDA PASAR JAYA', '#184b85', '#ffffff', '#e66c1f');
        for (const eg of es.slice(0, 2)) placeSignOnEdge(eg, cx, cz, H - 1.25, Math.min(20, eg.l * 0.46), 2.4, psSign, 1.25);
      }
    });
  };
  buildPasarJaya('w120910680', 'PASAR SLIPI', matTaOrange);
  buildPasarJaya('w315562271', 'PASAR PINTU AIR', matHarkitTeal);
  buildPasarJaya('w155110132', 'PASAR LONTAR KEBON MELATI', spbuBlu);

  /* I) RUMAH SUSUN PETAMBURAN (6 blok: w500037697..702 + Lapangan Olahraga w496830040) & RUSUN BENDUNGAN HILIR II (w155115834) */
  const RUSUN_ACC = [matRusunCoral, matRusunMint, matRusunYel, matPlnCyan, matTaOrange, matRusunCoral];
  ['w500037697', 'w500037698', 'w500037699', 'w500037700', 'w500037701', 'w500037702', 'w155115834'].forEach((rid, idx) => {
    addDet(rid, ({ r, fid, ring, scaleR }) => {
      const H = r.h;
      LMK.put(w1SkyGlass,    ext([safeInset(ring, 0.48) || scaleR(ring, 0.94)], 1.4, H - 1.2), fid);
      LMK.put(matWhiteClean, ext([ring], 0, 3.6), fid);
      for (let y = 3.6; y < H - 1.8; y += 3.3) {
        LMK.put(matWhiteClean, ext([ring], y + 1.4, Math.min(H - 0.8, y + 3.3)), fid);
        LMK.put(matCoolGrey,   ext([scaleR(ring, 1.012)], y - 0.35, y), fid);
      }
      LMK.put(RUSUN_ACC[idx % RUSUN_ACC.length], ext([scaleR(ring, 1.018)], H - 1.4, H - 0.2), fid);
      LMK.put(rid === 'w155115834' ? matCoolGrey : matTerra, ext([scaleR(ring, 0.97)], H - 0.2, H + 1.8), fid);
    });
  });
  /* Lapangan Olahraga Rumah Susun Petamburan (w496830040): lapangan basket/futsal komunitas nyata warna biru-hijau! */
  addDet('w496830040', ({ fid, o, cx, cz }) => {
    const f = frame(cx, cz, o.a);
    const L = Math.max(20, o.u1 - o.u0 - 1.5), W = Math.max(16, o.v1 - o.v0 - 1.5);
    LMK.put(matCourtGreen, box(f, 0, 0, 0.04, L, 0.12, W), fid);
    LMK.put(matCourtBlue,  box(f, 0, 0, 0.12, L - 3.2, 0.08, W - 3.2), fid);
    LMK.put(matWhiteClean, box(f, 0, 0, 0.18, 0.32, 0.04, W - 3.4), fid);
    for (const sx of [-L * 0.45, L * 0.45]) for (const sz of [-W * 0.45, W * 0.45]) {
      const [px, pz] = f.P(sx, sz);
      LMK.put(spireM, cyl(px, pz, 0.1, 7.2, 0.10, 0.06, 6), fid);
      LMK.put(lbGlow, box(frame(px, pz, f.a), 0, 0, 7.2, 0.6, 0.28, 0.4), fid);
    }
  });

  /* J) KAMPUS STIA LAN / GRAHA WISESA / BALAI BAHASA PEJOMPONGAN + BETHEL PETAMBURAN + SALTEK + RS PATRIA IKKT + PUSDIKLAT BNI + REGINA PACIS */
  const buildCivicTerra = (id, title, sub, bandMat, roofMat = matTerra) => {
    addDet(id, ({ r, fid, ring, scaleR, cx, cz }) => {
      const H = r.h;
      LMK.put(matAndesite,   ext([scaleR(ring, 1.006)], 0, 1.4), fid);
      LMK.put(w1SkyGlass,    ext([safeInset(ring, 0.48) || scaleR(ring, 0.94)], 2.0, H - 1.8), fid);
      LMK.put(matWhiteClean, ext([ring], 1.4, 4.4), fid);
      for (let y = 6.2; y < H - 1.8; y += 3.8) LMK.put(matWhiteClean, ext([ring], y, Math.min(H - 1.6, y + 2.0)), fid);
      LMK.put(bandMat,       ext([scaleR(ring, 1.018)], H - 2.0, H - 0.5), fid);
      LMK.put(roofMat,       ext([scaleR(ring, 0.96)], H - 0.5, H + 2.2), fid);
      const es = longestEdges(ring, 14);
      if (title && es[0]) {
        const cSign = makeLabelSign('civ_' + id, title, sub, '#19355c', '#ffffff', '#e5be49');
        for (const eg of es.slice(0, 2)) placeSignOnEdge(eg, cx, cz, H - 1.1, Math.min(22, eg.l * 0.52), 2.8, cSign, 1.25);
      }
    });
  };
  buildCivicTerra('w122152099', 'POLITEKNIK STIA LAN', 'LEMBAGA ADMINISTRASI NEGARA RI', matPolriNavy);
  buildCivicTerra('w155112815', 'GRAHA WISESA · LAN RI', 'PEJOMPONGAN · JAKARTA PUSAT', matPolriNavy);
  buildCivicTerra('w496829943', null, null, matVerandaBlu);
  buildCivicTerra('w496829676', 'GBI PETAMBURAN', 'GEREJA BETHEL INDONESIA', matMaroon);
  buildCivicTerra('w496829688', 'STT BETHEL INDONESIA', 'PETAMBURAN · JAKARTA', matPolriNavy);
  buildCivicTerra('w156918903', 'PT SALTEK · KOTA BAMBU', 'KOMPLEKS NIAGA SLIPI I', spbuBlu, matAluSilver);
  buildCivicTerra('w156919180', 'RS PATRIA IKKT', 'RUMAH SAKIT · SLIPI', matHarkitTeal, matCoolGrey);
  buildCivicTerra('w122159982', 'PUSDIKLAT BNI', 'BNI CORPORATE UNIVERSITY', matBniTeal, matTaOrange);
  buildCivicTerra('w487352808', 'SMP & SMA REGINA PACIS', 'JAKARTA BARAT', matPolriNavy);

  /* J) POS DAMKAR KOTA BAMBU SELATAN (w495395080), Street View Apr 2025: 2 lantai, 3 bay truk terbuka menghadap timur
        dengan kolom merah, limasan terakota, tandon hitam di menara baja merah (posisi tandon: perkiraan). */
  addDet('w495395080', ({ r, fid, ring }) => {
    const H = r.h, yF = 3.9, bayD = 9.0;
    const eF = edges(ring, 6).reduce((b, e) => (e.n[0] > b.n[0] ? e : b)), fr = eF.fr, l = eF.l;
    const depth = Math.max(...ring.map(p => (p[0] - fr.cx) * fr.v[0] + (p[1] - fr.cz) * fr.v[1]));
    LMK.put(matWhiteClean, ext([ring], yF, H), fid);
    LMK.put(matWhiteClean, box(fr, l / 2, bayD + (depth - bayD) / 2, -0.15, l - 0.6, yF + 0.15, depth - bayD - 0.3), fid);
    for (const u of [0.45, l - 0.45]) LMK.put(matWhiteClean, box(fr, u, 0.6 + (bayD - 0.6) / 2, -0.15, 0.3, yF + 0.15, bayD - 0.6), fid);
    for (let k = 0; k <= 3; k++) LMK.put(spbuRed, box(fr, 0.45 + k * (l - 0.9) / 3, 0.35, -0.15, 0.5, yF + 0.15, 0.5), fid);
    LMK.put(stoneLM, box(fr, l / 2, -5.5, 0.03, l, 0.08, 11.0), fid);
    const fD = frame(fr.cx, fr.cz, fr.a + Math.PI / 2);
    LMK.put(matTerra, hip(fD, -0.5, depth + 0.5, -l - 0.5, 0.5, H, H + 2.7), fid);
    const uT = eF.b[1] > eF.a[1] ? l - 1.3 : 1.3, [tx, tz] = fr.P(uT, -2.4);
    for (const dx of [-0.8, 0.8]) for (const dz of [-0.8, 0.8]) LMK.put(spbuRed, cyl(tx + dx, tz + dz, -0.15, 7.15, 0.08, 0.08, 6), fid);
    LMK.put(spbuRed, box(frame(tx, tz, 0), 0, 0, 6.85, 2.0, 0.15, 2.0), fid);
    LMK.put(matDarkCharc, cyl(tx, tz, 7.0, 2.2, 1.0, 1.0, 14), fid);
  });

  /* K) HALL FUTSAL (w495395308), Street View Apr 2025: hall terbuka rangka baja beratap metal, dinding bawah rendah,
        kisi metal di bawah teritis. Bentuk atap mengikuti footprint; kelengkungan aslinya belum terukur. */
  addDet('w495395308', ({ r, fid, ring }) => {
    const yE = r.h - 3.0;
    LMK.put(matCourtGreen, ext([safeInset(ring, 0.6)], 0.02, 0.10), fid);
    LMK.put(matDarkCharc,  hollowParapet(ring, -0.15, 1.1, 0, 0.25), fid);
    LMK.put(matAluSilver,  hollowParapet(ring, yE - 1.6, yE, 0, 0.12), fid);
    for (const e of edges(ring, 4)) {
      const n = Math.max(1, Math.round(e.l / 6));
      for (let k = 0; k <= n; k++) LMK.put(matDarkCharc, box(e.fr, k * e.l / n, 0.14, -0.15, 0.26, yE + 0.15, 0.26), fid);
    }
    LMK.put(matAluSilver, polyLimasan(ring, yE, 3.0, 0.45, 9, 4), fid);
  });

  /* L) SUTT 150 kV tepi Kanal Banjir Barat (OSM w966209556): menara rangka baja di node n4871519473, n4871519092,
        n4884963685 (Street View Mei 2025). Tinggi 40 m dan lebar kaki 4 m adalah perkiraan; jalur berlanjut di luar tiga menara ini. */
  const SUTT_TOWERS = [[-1940.7, 257.7], [-1907.7, 555.2], [-2008.2, 828.7]];
  {
    const HT = 40, ARMS = [[0.70, 5.6], [0.80, 4.8], [0.90, 4.0]], V3 = p => new THREE.Vector3(p[0], p[1], p[2]);
    const hwAt = y => (y < HT * 0.62 ? 2.0 - 1.4 * y / (HT * 0.62) : 0.6);
    const heads = SUTT_TOWERS.map(([x, z], i) => {
      const p = SUTT_TOWERS[Math.max(0, i - 1)], n = SUTT_TOWERS[Math.min(SUTT_TOWERS.length - 1, i + 1)];
      const ft = frame(x, z, Math.atan2(n[1] - p[1], n[0] - p[0])); // +u = arah jalur, lengan silang sepanjang v
      const c = (y, su, sv) => V3(ft.P3(su * hwAt(y), sv * hwAt(y), y));
      const lv = [0, 0.14, 0.28, 0.40, 0.51, 0.62, 0.70, 0.80, 0.90, 0.97].map(k => k * HT);
      for (const [su, sv] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) {
        LMK.put(matCoolGrey, box(ft, su * 2.0, sv * 2.0, -0.15, 0.8, 0.6, 0.8), -1);
        for (let k = 0; k + 1 < lv.length; k++) {
          LMK.put(matAluSilver, tubeBetween(c(lv[k], su, sv), c(lv[k + 1], su, sv), 0.09, 4), -1);
          LMK.put(matAluSilver, tubeBetween(c(lv[k + 1], su, sv), c(lv[k + 1], -sv, su), 0.05, 4), -1);
          LMK.put(matAluSilver, tubeBetween(c(lv[k], su, sv), c(lv[k + 1], -sv, su), 0.05, 4), -1);
        }
        LMK.put(matAluSilver, tubeBetween(c(lv.at(-1), su, sv), V3(ft.P3(0, 0, HT)), 0.07, 4), -1);
      }
      const tips = [];
      for (const [k, len] of ARMS) for (const sg of [-1, 1]) {
        const y = k * HT, tip = V3(ft.P3(0, sg * len, y));
        for (const su of [-1, 1]) LMK.put(matAluSilver, tubeBetween(c(y, su, sg), tip, 0.06, 4), -1);
        LMK.put(matAluSilver, tubeBetween(V3(ft.P3(0, sg * hwAt(y), y + 2.2)), tip, 0.05, 4), -1);
        const hang = V3(ft.P3(0, sg * len, y - 1.6));
        LMK.put(matDarkCharc, tubeBetween(tip, hang, 0.07, 5), -1);
        tips.push([hang, 6.0]);
      }
      tips.push([V3(ft.P3(0, 0, HT)), 3.5]);
      return tips;
    });
    for (let i = 0; i + 1 < heads.length; i++) heads[i].forEach(([A, sag], w) => {
      const B = heads[i + 1][w][0], N = 12;
      const at = t => new THREE.Vector3().lerpVectors(A, B, t).setY(A.y + (B.y - A.y) * t - sag * 4 * t * (1 - t));
      for (let k = 0; k < N; k++) LMK.put(matDarkCharc, tubeBetween(at(k / N), at((k + 1) / N), 0.045, 4), -1);
    });
  }

  /* Daftarkan zona steril properti jalan (tenda PKL / mobil parkir liar) & zona bebas pohon acak agar Lapangan Apel, PAM Jaya, TPU Petamburan, Lapangan Rusun, & Museum Tekstil 100% bersih! */
  ctx.CUSTOM_STERILE_RECTS = (ctx.CUSTOM_STERILE_RECTS || []).concat([
    [-2642, -2468, 1595, 1890], // TPU Petamburan & Mausoleum O.G. Khouw
    [-2642, -2464, 1888, 1982], // PAM Jaya Pejompongan IPA I (bak pengendap & clarifier barat)
    [-1620, -1550, 1878, 1934], // PAM Jaya Pejompongan (bak & clarifier timur, bebas turap BKB)
    [-2648, -2568, 1252, 1310], // Lapangan Apel Sat Brimob & Kompleks Bhayangkara
    [-2006, -1956,  505,  560], // Halaman Taman Pewarna Alam Museum Tekstil
    [-2172, -2136, 1620, 1656], // Lapangan Olahraga Rusun Petamburan
    [-1941.5, -1925, 313.5, 349.5], // Lapangan olahraga Rusunawa KS Tubun
  ]);
  ctx.CUSTOM_NO_TREE_RECTS = (ctx.CUSTOM_NO_TREE_RECTS || []).concat([
    [-2648, -2568, 1252, 1310], // Lapangan Apel Sat Brimob & Kompleks Bhayangkara (0 pohon di tengah lapangan upacara!)
    [-2642, -2464, 1888, 1982], // PAM Jaya Pejompongan IPA I (0 pohon menembus bak air & clarifier!)
    [-1620, -1550, 1878, 1934], // PAM Jaya Pejompongan Timur
    [-2538, -2504, 1675, 1709], // Mausoleum O.G. Khouw
    [-1895, -1815, -145,   70], // Kanopi peron Stasiun Tanah Abang Baru
    [-2172, -2136, 1620, 1656], // Lapangan Olahraga Rusun Petamburan
    [-1941.5, -1925, 313.5, 349.5], // Lapangan olahraga Rusunawa KS Tubun
    ...SUTT_TOWERS.map(([x, z]) => [x - 3.4, x + 3.4, z - 3.4, z + 3.4]), // Kaki menara SUTT 150 kV
  ]);

  /* Hindari peringatan unused */
  void w1Bronze; void w1Green; void tileM; void scene; void matWaterBasin;
}
