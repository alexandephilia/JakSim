import * as THREE from 'three';

export function initTanahAbangSlipi(ctx) {
  const { frame } = ctx.LK;
  const {
    LMK, OCC, WORLD_ANCHORS, addDet, archGlassPBR, archSolidPBR, box, cyl, edges, ext, goldM, lbGlow, matAndesite, matAplGlass, matBpGrn, matBrassPBR, matCoolGrey, matCourtBlue, matCourtGreen, matCyanGlass, matDarkCharc, matLeafD, matLeafL, matMaroon, matPullmanTeal, matSohoBladeGlass, matTerra, matWhiteClean, mkArchSign, obbOf, placeSignOnEdge, putArchSign, scene, spbuBlu, spbuRed, spbuYel, spireM, stoneLM, tileM, w1Bronze, w1Champ, w1Green, w1PO, w1Pool, w1SkyGlass, woodLM
  } = ctx;

  /* ---- Material PBR foto-referensi khusus koridor Tanah Abang – Petamburan – Bhayangkara – RS Pelni – Pejompongan – Slipi ---- */
  const matTaCream      = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe8ddc6, roughness: 0.56, metalness: 0.04 }), 'taCream',      { scale: 0.36, wetK: 0.22 });
  const matTaLime       = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x6ea832, roughness: 0.52, metalness: 0.06 }), 'taLime',       { scale: 0.44, wetK: 0.22 });
  const matTaOrange     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe66c1f, roughness: 0.44, metalness: 0.06 }), 'taOrange',     { scale: 0.46, wetK: 0.20 });
  const matTaDarkBronze = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x3b3129, roughness: 0.42, metalness: 0.34 }), 'taBronze',     { scale: 0.42, wetK: 0.18 });
  const matRusunCoral   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xdf827c, roughness: 0.58, metalness: 0.03 }), 'rusunCoral',   { scale: 0.40, wetK: 0.22 });
  const matRusunMint    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x74bca2, roughness: 0.58, metalness: 0.03 }), 'rusunMint',    { scale: 0.40, wetK: 0.22 });
  const matRusunYel     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe5be4e, roughness: 0.56, metalness: 0.03 }), 'rusunYel',     { scale: 0.40, wetK: 0.22 });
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
  const makeLabelSign = (key, title, sub, bg, fg, accent = null, wPx = 1024, hPx = 224) =>
    mkArchSign(wPx, hPx, key, (c, w, h) => {
      c.fillStyle = bg; c.fillRect(0, 0, w, h);
      if (accent) { c.fillStyle = accent; c.fillRect(0, h - 22, w, 22); }
      c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = `bold ${sub ? 66 : 82}px sans-serif`;
      c.fillText(title, w * 0.5, sub ? h * 0.40 : h * 0.52);
      if (sub) {
        c.font = 'bold 34px sans-serif';
        c.globalAlpha = 0.88;
        c.fillText(sub, w * 0.5, h * 0.74);
        c.globalAlpha = 1;
      }
    }, 'vec3(1.0, 0.97, 0.90)', 1.35);

  const longestEdges = (ring, minL = 12) => edges(ring, minL).sort((a, b) => b.l - a.l);

  /* ============================================================================
     1. PASAR TANAH ABANG SUPER-COMPLEX (BLOK A, BLOK B, METRO, BLOK F, BLOK G + SKYBRIDGES)
     ============================================================================ */
  const buildPasarBlokAB = (id, label, isBlokB) => {
    addDet(id, ({ r, fid, ring, scaleR, cx, cz }) => {
      const H = r.h; // 46 m
      const rCore = scaleR(ring, 0.992), rTrim = scaleR(ring, 1.012);
      /* Podium ritel bawah + badan krem-beige modern Islami + lantai parkir gelap ber-louver di atas */
      LMK.put(matAndesite,     ext([scaleR(ring, 1.006)], 0, 1.8), fid);
      LMK.put(matTaCream,      ext([rCore], 1.8, H - 10.5), fid);
      LMK.put(matTaDarkBronze, ext([scaleR(ring, 0.986)], H - 10.5, H - 1.6), fid);
      LMK.put(matTaCream,      ext([rTrim], H - 1.6, H + 1.2), fid);
      /* Pita lantai & cornice horizontal keliling */
      for (const y of [7.5, 16.5, 25.5, 34.5]) LMK.put(w1Champ, ext([rTrim], y, y + 0.72), fid);
      /* Panel relief arabesk hijau limau khas Pasar Tanah Abang Blok A & B + pilaster vertikal & kisi parkir */
      const es = longestEdges(ring, 18);
      for (const e of es.slice(0, 4)) {
        const nBay = Math.max(3, Math.floor(e.l / 14));
        for (let k = 0; k < nBay; k++) {
          const s = (k + 0.5) * (e.l / nBay);
          const isMid = Math.abs(k - (nBay - 1) * 0.5) < 0.75;
          /* Panel arabesk hijau limau di bagian tengah/samping fasad */
          if (k % 2 === 0 || isMid) {
            LMK.put(matTaLime, box(e.fr, s, -0.35, 17.5, Math.min(8.2, e.l / nBay * 0.62), 15.8, 0.52), fid);
            LMK.put(matTaCream, box(e.fr, s, -0.58, 17.5, 0.55, 15.8, 0.30), fid);
          }
          /* Jendela lengkung Moorish beraksen merah-putih di zona bawah */
          LMK.put(w1SkyGlass, box(e.fr, s, -0.22, 8.2, Math.min(6.4, e.l / nBay * 0.48), 7.4, 0.36), fid);
          LMK.put(spbuRed,    box(e.fr, s, -0.44, 15.4, Math.min(6.8, e.l / nBay * 0.52), 0.72, 0.42), fid);
          /* Pilaster krem vertikal */
          LMK.put(matTaCream, box(e.fr, k * (e.l / nBay), -0.42, 1.8, 1.15, H - 2.6, 0.72), fid);
        }
        /* Kisi louver parkir lantai atas */
        for (let s = 3; s < e.l - 2; s += 3.4) {
          LMK.put(matTaCream, box(e.fr, s, -0.38, H - 10.2, 0.26, 8.4, 0.56), fid);
        }
      }
      /* Gerbang utama ikonik: Blok A berkanopi merah menyala; Blok B berbusur runcing kaca Islami tinggi! */
      if (es[0]) {
        const e0 = es[0];
        if (!isBlokB) {
          LMK.put(spbuRed, box(e0.fr, e0.l * 0.5, -3.4, 5.2, 24.0, 1.45, 6.2), fid);
          LMK.put(matTaCream, box(e0.fr, e0.l * 0.5, -0.8, 6.6, 26.0, 29.0, 1.2), fid);
          LMK.put(matTaLime, box(e0.fr, e0.l * 0.5, -1.2, 18.0, 18.0, 14.0, 0.7), fid);
          for (const sd of [-1, 1]) LMK.put(matTaCream, cyl(...e0.fr.P(e0.l * 0.5 + sd * 9.5, -5.6), 0, 5.4, 0.48, 0.48, 8), fid);
        } else {
          /* Busur kaca runcing monumental Blok B */
          LMK.put(matTaCream, box(e0.fr, e0.l * 0.5, -1.5, 1.8, 28.0, 34.0, 2.4), fid);
          LMK.put(w1SkyGlass, box(e0.fr, e0.l * 0.5, -2.5, 4.2, 16.5, 25.5, 0.65), fid);
          LMK.put(matTaLime,  box(e0.fr, e0.l * 0.5, -2.8, 30.2, 22.0, 4.2, 0.85), fid);
          LMK.put(matTaDarkBronze, box(e0.fr, e0.l * 0.5, -4.6, 4.8, 22.0, 0.72, 5.4), fid);
        }
        const sMat = makeLabelSign(isBlokB ? 'taBlokBSign' : 'taBlokASign', `PASAR TANAH ABANG · ${label}`, 'PUSAT GROSIR TEKSTIL ASIA TENGGARA', isBlokB ? '#2a5f26' : '#a8221e', '#ffffff', '#e6c24a');
        for (const eg of es.slice(0, 2)) placeSignOnEdge(eg, cx, cz, H - 0.6, Math.min(28, eg.l * 0.34), 4.2, sMat, 1.35);
      }
      /* Paviliun mesin & skylight atap */
      LMK.put(matAndesite, ext([scaleR(ring, 0.62)], H + 0.8, H + 4.2), fid);
      LMK.put(w1SkyGlass,  ext([scaleR(ring, 0.34)], H + 4.0, H + 5.8), fid);
    });
  };
  buildPasarBlokAB('w497048673', 'BLOK A', false);
  buildPasarBlokAB('w497048672', 'BLOK B', true);

  /* Jembatan udara penghubung antar-blok Pasar Tanah Abang (Blok A <-> Blok B & Blok A/B <-> Blok F) */
  {
    const putBridge = (x, z, yaw, len, w, y0, h, colMat) => {
      const f = frame(x, z, yaw);
      LMK.put(colMat,     box(f, 0, 0, y0, len, 0.75, w), -1);
      LMK.put(w1SkyGlass, box(f, 0, 0, y0 + 0.75, len - 0.4, h - 1.3, w - 0.5), -1);
      LMK.put(colMat,     box(f, 0, 0, y0 + h - 0.55, len + 0.6, 0.65, w + 0.8), -1);
      LMK.put(matTaLime,  box(f, 0, 0, y0 + h + 0.08, len + 0.4, 0.34, w + 0.9), -1);
    };
    /* Blok A (-1447, 419) <-> Blok B (-1442, 468) */
    putBridge(-1445, 444, Math.PI * 0.5, 22, 7.6, 12.0, 4.4, matTaCream);
    putBridge(-1445, 444, Math.PI * 0.5, 22, 7.6, 22.0, 4.4, matTaCream);
    /* Blok A/B <-> Blok F (-1572, 425) */
    putBridge(-1535, 430, 0.05, 34, 6.8, 10.5, 4.2, matTaCream);
  }

  /* Pusat Grosir Metro Tanah Abang (w155106922, 44 m) */
  addDet('w155106922', ({ r, fid, ring, scaleR, cx, cz }) => {
    const H = r.h;
    LMK.put(matAndesite,  ext([scaleR(ring, 1.006)], 0, 2.0), fid);
    LMK.put(matAplGlass,  ext([scaleR(ring, 0.988)], 2.0, H - 1.8), fid);
    for (let y = 6.5; y < H - 2; y += 4.6) LMK.put(matWhiteClean, ext([scaleR(ring, 1.012)], y, y + 0.85), fid);
    LMK.put(matTaOrange,  ext([scaleR(ring, 1.022)], H - 2.4, H - 0.4), fid);
    LMK.put(matWhiteClean, ext([scaleR(ring, 1.024)], H - 0.4, H + 1.4), fid);
    LMK.put(matAndesite,  ext([scaleR(ring, 0.66)], H + 1.2, H + 4.4), fid);
    const es = longestEdges(ring, 18);
    if (es[0]) {
      const mSign = makeLabelSign('metroTaSign', 'METRO TANAH ABANG', 'PUSAT GROSIR MODERN', '#133a6e', '#ffffff', '#e66c1f');
      placeSignOnEdge(es[0], cx, cz, H - 1.2, Math.min(26, es[0].l * 0.42), 3.8, mSign, 1.25);
    }
  });

  /* Pasar Tanah Abang Blok F (w155111940, 24 m — terhubung langsung Skybridge JPM!) */
  addDet('w155111940', ({ r, fid, ring, scaleR, cx, cz }) => {
    const H = r.h;
    LMK.put(matAndesite,  ext([scaleR(ring, 1.006)], 0, 1.4), fid);
    LMK.put(matTaCream,   ext([scaleR(ring, 0.992)], 1.4, H - 1.4), fid);
    LMK.put(spbuBlu,      ext([scaleR(ring, 1.014)], H - 2.6, H - 0.8), fid);
    LMK.put(matTaCream,   ext([scaleR(ring, 1.018)], H - 0.8, H + 0.9), fid);
    for (const y of [6.0, 11.5, 17.0]) LMK.put(w1SkyGlass, ext([scaleR(ring, 0.998)], y, y + 2.4), fid);
    const es = longestEdges(ring, 20);
    for (const e of es.slice(0, 2)) {
      for (let s = 6; s < e.l - 4; s += 10) LMK.put(matTaCream, box(e.fr, s, -0.42, 1.4, 0.85, H - 2.2, 0.68), fid);
    }
    if (es[0]) {
      const fSign = makeLabelSign('blokFSign', 'PASAR TANAH ABANG · BLOK F', 'TERINTEGRASI SKYBRIDGE JPM', '#1a4c8a', '#ffffff', '#40c2b0');
      placeSignOnEdge(es[0], cx, cz, H - 1.6, 24, 3.2, fSign, 1.15);
    }
  });

  /* Pasar Tanah Abang Blok G (w155110267, 19 m — 1:1 foto pasar_ta_blok_g.jpg: pilar oranye, spandrel biru kobalt, pita kuning, pagar perimeter hijau + atap perak-beton!) */
  addDet('w155110267', ({ r, fid, ring, scaleR, cx, cz }) => {
    const H = r.h;
    LMK.put(matAndesite, ext([scaleR(ring, 1.008)], 0, 1.2), fid);
    LMK.put(matTaCream,  ext([scaleR(ring, 0.988)], 1.2, H - 0.6), fid);
    /* Pita lantai kuning cerah bawah + spandrel biru kobalt atas + atap perak-beton berskylight (bukan hijau penuh!) */
    LMK.put(spbuYel,     ext([scaleR(ring, 1.010)], 4.8, 6.2), fid);
    LMK.put(spbuYel,     ext([scaleR(ring, 1.010)], 9.6, 11.0), fid);
    LMK.put(spbuBlu,     ext([scaleR(ring, 1.014)], 14.4, H - 0.5), fid);
    LMK.put(matCoolGrey, ext([scaleR(ring, 0.996)], H - 0.5, H + 0.35), fid);
    LMK.put(w1SkyGlass,  ext([scaleR(ring, 0.45)], H + 0.35, H + 1.85), fid);
    LMK.put(matAndesite, ext([scaleR(ring, 0.28)], H + 0.35, H + 2.45), fid);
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
     2. RUSUNAWA KS TUBUN (w505444563, 56 m — 1:1 foto latar Skybridge: abu terang + strip vertikal pastel koral, mint, kuning!)
     ============================================================================ */
  addDet('w505444563', ({ r, fid, ring, scaleR }) => {
    const H = r.h;
    LMK.put(matAndesite,  ext([scaleR(ring, 1.008)], 0, 3.8), fid);
    LMK.put(matCoolGrey,  ext([scaleR(ring, 0.992)], 3.8, H - 1.2), fid);
    LMK.put(matWhiteClean, ext([scaleR(ring, 1.016)], H - 1.2, H + 1.0), fid);
    LMK.put(matDarkCharc, ext([scaleR(ring, 0.58)], H + 0.9, H + 4.4), fid);
    for (let y = 7.4; y < H - 2.2; y += 3.4) LMK.put(w1SkyGlass, ext([scaleR(ring, 0.998)], y, y + 1.35), fid);
    const PASTELS = [matRusunCoral, matRusunMint, matRusunYel];
    const es = longestEdges(ring, 12);
    let si = 0;
    for (const e of es.slice(0, 6)) {
      const nS = Math.max(2, Math.floor(e.l / 9.5));
      for (let k = 0; k < nS; k++) {
        const s = (k + 0.5) * (e.l / nS);
        LMK.put(PASTELS[(si++) % 3], box(e.fr, s, -0.45, 4.2, 2.35, H - 5.4, 0.65), fid);
      }
    }
  });

  /* ============================================================================
     3. MUSEUM TEKSTIL JAKARTA (w121706048 — 1:1 foto museum_tekstil.jpg + Taman Pewarna Alam & Pendopo Batik)
     ============================================================================ */
  addDet('w121706048', ({ fid, ring, o, cx, cz }) => {
    const f = frame(cx, cz, o.a);
    const L = Math.max(18, o.u1 - o.u0), W = Math.max(16, o.v1 - o.v0);
    /* Vila Indies abad ke-19 putih murni + podium batu + atap limasan terakota cerah */
    LMK.put(stoneLM,       box(f, 0, 0, 0, L * 0.94, 0.95, W * 0.86), fid);
    LMK.put(matWhiteClean, box(f, 0, 0, 0.95, L * 0.88, 6.2, W * 0.78), fid);
    LMK.put(matWhiteClean, box(f, 0, 0, 7.05, L * 0.92, 0.45, W * 0.84), fid);
    /* Atap limasan terakota bertingkat (hip roof) */
    const yE = 7.45, yR = 11.4;
    const gHip = new THREE.CylinderGeometry(Math.min(L, W) * 0.14, Math.max(L, W) * 0.62, yR - yE, 4);
    gHip.rotateY(Math.PI * 0.25 + f.ry);
    gHip.scale(L / Math.max(L, W) * 1.02, 1, W / Math.max(L, W) * 0.92);
    gHip.translate(cx, (yE + yR) * 0.5, cz);
    LMK.put(matTerra, gHip, fid);
    LMK.put(spireM, cyl(cx, cz, yR - 0.1, 1.8, 0.08, 0.03, 6), fid);
    LMK.put(goldM, new THREE.SphereGeometry(0.20, 8, 6).translate(cx, yR + 1.1, cz), fid);

    /* Beranda depan menghadap selatan (+Z ke Jl. KS Tubun): atap seng biru-abu + lisplang gigi balang putih + kolom Doria kembar + krepyak toska gelap */
    const fS = frame(cx, cz, Math.PI * 0.5); // +u = selatan (+Z)
    const vU = (Math.abs(Math.sin(o.a)) > 0.7 ? L : W) * 0.44;
    LMK.put(stoneLM,       box(fS, vU + 2.4, 0, 0, 5.4, 0.88, 19.5), fid);
    LMK.put(matVerandaBlu, box(fS, vU + 2.6, 0, 5.15, 5.8, 0.36, 20.4), fid);
    LMK.put(matWhiteClean, box(fS, vU + 5.4, 0, 4.78, 0.16, 0.58, 20.4), fid); // lisplang gigi balang Betawi
    for (let k = 0; k < 6; k++) {
      const dv = -8.4 + k * 3.36;
      const [px, pz] = fS.P(vU + 4.8, dv);
      LMK.put(matWhiteClean, cyl(px, pz, 0.88, 4.25, 0.22, 0.20, 10), fid);
      LMK.put(matWhiteClean, cyl(px, pz, 0.88, 0.35, 0.30, 0.26, 10), fid);
    }
    /* Jendela daun krepyak toska gelap di dinding serambi */
    for (const dv of [-6.8, -3.4, 0, 3.4, 6.8]) {
      LMK.put(matShutterTeal, box(fS, vU - 0.2, dv, 1.6, 0.35, 3.2, 1.55), fid);
      LMK.put(matWhiteClean,  box(fS, vU - 0.08, dv, 4.85, 0.42, 0.22, 1.95), fid);
    }
    /* Pediment depan & papan nama MUSEUM TEKSTIL */
    LMK.put(matWhiteClean, box(fS, vU + 5.2, 0, 5.5, 0.45, 1.8, 11.2), fid);
    const mtSign = makeLabelSign('musTekstilSign', 'MUSEUM TEKSTIL', 'JAKARTA · EST. 1976', '#f2efe6', '#1e423d', '#a84b36');
    putArchSign(mtSign, 10.6, 1.65, fS, vU + 5.55, 0, 6.4, Math.PI * 0.5);

    /* Halaman depan Taman Pewarna Alam (antara beranda villa z=510 & Jl. KS Tubun z=562) + jalan setapak + bangku + Pendopo Batik! */
    LMK.put(matCemLawn, box(frame(-1982, 536, 0), 0, 0, 0.04, 34, 0.12, 44), fid);
    LMK.put(stoneLM,    box(frame(-1982, 536, 0), 0, 0, 0.12, 4.2, 0.10, 44), fid);
    /* Pendopo Batik di sisi barat-depan taman (-1994, 536) */
    {
      const px = -1994, pz = 536;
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
      const H = r.h;
      LMK.put(matWhiteClean, ext([scaleR(ring, 0.995)], 0, H - 0.8), fid);
      LMK.put(matHarkitTeal, ext([scaleR(ring, 1.012)], H - 1.8, H - 0.6), fid);
      LMK.put(matWhiteClean, ext([scaleR(ring, 1.016)], H - 0.6, H + 0.8), fid);
      for (let y = 3.6; y < H - 2.2; y += 3.6) LMK.put(w1SkyGlass, ext([scaleR(ring, 1.002)], y, y + 1.55), fid);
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

  /* Helper clarifier bundar & bak pengendap air bersih PAM Jaya (air toska terang JELAS di atas lantai beton, dikelilingi bibir beton tipis!) */
  const buildClarifier = (cx, cz, rad) => {
    /* Dasar beton bawah (y=0..1.75) + permukaan air toska cerah PROUD di atas (y=1.75..2.18!) + 16 segmen dinding bibir luar (y=1.75..2.42) + kolom tengah + jembatan scraper */
    LMK.put(stoneLM,       cyl(cx, cz, 0.04, 1.72, rad + 0.85, rad + 0.95, 28), -1);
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
    /* Dasar beton bawah (y=0..1.20) + permukaan air toska cerah PROUD di atas (y=1.20..1.72!) + 4 dinding bibir luar (y=1.20..2.02) + 3 baffle beton melintang */
    LMK.put(stoneLM, box(frame(cx, cz, 0), 0, 0, 0.04, w + 1.4, 1.18, d + 1.4), -1);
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
  LMK.put(matWhiteClean, cyl(-2524, 1933, 0.05, 16.5, 2.6, 3.2, 16), -1);
  LMK.put(matWhiteClean, cyl(-2524, 1933, 16.5, 6.2, 5.4, 4.8, 16), -1);
  LMK.put(spbuBlu,       cyl(-2524, 1933, 21.6, 1.1, 5.5, 5.5, 16), -1);
  pushOccRect(-2524, 1933, 5.6, 5.6);

  /* PAM Jaya Penjernihan East (x=-1612..-1548, z=1864..1924, sebelah Kantor Pusat Logistik PAM Jaya!) */
  buildClarifier(-1594, 1882, 11.5);
  buildClarifier(-1564, 1882, 11.5);
  buildBasin(-1579, 1911, 50, 18);

  /* ============================================================================
     8. THREE DIAMOND HOSPITALS SLIPI (RSAB HARAPAN KITA, RSJPD HARAPAN KITA, RS KANKER DHARMAIS)
        1:1 foto rsab_harkit.jpg & rs_jantung_harkit.jpg!
     ============================================================================ */
  /* RSAB Harapan Kita (w122159980 Gedung Utama & w496038145 Sayap Poliklinik) */
  const buildRsabWing = (id, withSign) => {
    addDet(id, ({ r, fid, ring, scaleR, cx, cz }) => {
      const H = r.h;
      LMK.put(matAndesite,   ext([scaleR(ring, 1.006)], 0, 1.4), fid);
      LMK.put(w1Champ,       ext([scaleR(ring, 0.992)], 1.4, H - 2.6), fid);
      /* Jendela persegi teratur + mahkota atap gelombang kaca zamrud-toska ikonik RSAB Harapan Kita! */
      for (let y = 4.6; y < H - 3.4; y += 3.8) LMK.put(w1SkyGlass, ext([scaleR(ring, 0.998)], y, y + 1.85), fid);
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
    LMK.put(matWhiteClean, ext([scaleR(ring, 0.994)], 2.0, 16.5), fid);
    for (const y of [5.5, 9.8, 13.6]) LMK.put(w1SkyGlass, ext([scaleR(ring, 0.999)], y, y + 1.8), fid);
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
    LMK.put(matTerra,       ext([scaleR(ring, 1.010)], 0, 12.0), fid);
    LMK.put(w1SkyGlass,     ext([scaleR(ring, 1.014)], 2.2, 10.2), fid);
    const tRing = scaleR(ring, 0.80);
    LMK.put(matPeninPeach,  ext([tRing], 12.0, H - 14.0), fid);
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
    LMK.put(matWhiteClean, ext([scaleR(ring, 0.994)], 1.6, H - 2.4), fid);
    LMK.put(w1SkyGlass,    ext([scaleR(ring, 1.002)], 3.8, 12.5), fid);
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
    const H = r.h;
    LMK.put(matWhiteClean, ext([scaleR(ring, 0.992)], 0, H - 1.2), fid);
    for (let y = 4.2; y < H - 2.0; y += 3.6) LMK.put(w1SkyGlass, ext([scaleR(ring, 1.002)], y, y + 1.6), fid);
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

  /* E) PT PLN PUSENLIS (w122152161, 28 m) & UPDL JAKARTA PLN CORPORATE UNIVERSITY (w121239712, 24 m) */
  const buildPlnCampus = (id, title, sub) => {
    addDet(id, ({ r, fid, ring, scaleR, cx, cz }) => {
      const H = r.h;
      LMK.put(matAndesite,   ext([scaleR(ring, 1.008)], 0, 1.8), fid);
      LMK.put(matWhiteClean, ext([scaleR(ring, 0.992)], 1.8, H - 1.4), fid);
      for (let y = 5.2; y < H - 2.4; y += 3.8) LMK.put(w1SkyGlass, ext([scaleR(ring, 1.002)], y, y + 1.85), fid);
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
  buildPlnCampus('w122152161', 'PLN PUSENLIS', 'PUSAT ENJINIRING KETENAGALISTRIKAN');
  buildPlnCampus('w121239712', 'UPDL JAKARTA · PLN', 'PLN CORPORATE UNIVERSITY · SLIPI');

  /* F) DINAS PERTAMANAN & HUTAN KOTA PROVINSI DKI JAKARTA (w155112811, 18 m — biofilik rimbun!) */
  addDet('w155112811', ({ r, fid, ring, scaleR, cx, cz }) => {
    const H = r.h;
    LMK.put(matWhiteClean, ext([scaleR(ring, 0.992)], 0, H - 1.2), fid);
    for (let y = 4.2; y < H - 2.4; y += 4.2) {
      LMK.put(w1SkyGlass, ext([scaleR(ring, 1.002)], y, y + 1.9), fid);
      LMK.put(matLeafL,   ext([scaleR(ring, 1.022)], y - 0.4, y + 0.5), fid); // teras tanaman hijau tiap lantai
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

  /* H) PASAR SLIPI (w120910680), PASAR PINTU AIR (w315562271), & PASAR LONTAR KEBON MELATI (w155110132) */
  const buildPasarJaya = (id, title, accentMat) => {
    addDet(id, ({ r, fid, ring, scaleR, cx, cz }) => {
      const H = r.h;
      LMK.put(matAndesite,  ext([scaleR(ring, 1.006)], 0, 1.2), fid);
      LMK.put(matTaCream,   ext([scaleR(ring, 0.992)], 1.2, H - 1.4), fid);
      LMK.put(accentMat,    ext([scaleR(ring, 1.018)], H - 2.0, H - 0.5), fid);
      LMK.put(matCoolGrey,  ext([scaleR(ring, 1.012)], H - 0.5, H + 0.4), fid);
      /* Atap clerestory monitor ventilasi khas gedung pasar Jakarta */
      LMK.put(matAluSilver, ext([scaleR(ring, 0.62)], H + 0.4, H + 2.4), fid);
      LMK.put(w1SkyGlass,   ext([scaleR(ring, 0.64)], H + 0.9, H + 1.8), fid);
      const es = longestEdges(ring, 16);
      if (es[0]) {
        const psSign = makeLabelSign('pj_' + id, title, 'PERUMDA PASAR JAYA', '#184b85', '#ffffff', '#e66c1f');
        for (const eg of es.slice(0, 2)) placeSignOnEdge(eg, cx, cz, H - 1.1, Math.min(22, eg.l * 0.48), 2.8, psSign, 1.25);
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
      LMK.put(matWhiteClean, ext([scaleR(ring, 0.992)], 0, H - 0.8), fid);
      for (let y = 3.6; y < H - 1.8; y += 3.3) {
        LMK.put(w1SkyGlass,  ext([scaleR(ring, 0.998)], y, y + 1.4), fid);
        LMK.put(matCoolGrey, ext([scaleR(ring, 1.012)], y - 0.35, y), fid);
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
      LMK.put(matWhiteClean, ext([scaleR(ring, 0.992)], 1.4, H - 1.6), fid);
      for (let y = 4.4; y < H - 2.4; y += 3.8) LMK.put(w1SkyGlass, ext([scaleR(ring, 1.002)], y, y + 1.8), fid);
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

  /* Daftarkan zona steril properti jalan (tenda PKL / mobil parkir liar) & zona bebas pohon acak agar Lapangan Apel, PAM Jaya, TPU Petamburan, Lapangan Rusun, & Museum Tekstil 100% bersih! */
  ctx.CUSTOM_STERILE_RECTS = (ctx.CUSTOM_STERILE_RECTS || []).concat([
    [-2642, -2468, 1595, 1890], // TPU Petamburan & Mausoleum O.G. Khouw
    [-2642, -2464, 1888, 1982], // PAM Jaya Pejompongan IPA I (bak pengendap & clarifier barat)
    [-1624, -1536, 1852, 1936], // PAM Jaya Pejompongan (bak & clarifier timur)
    [-2648, -2568, 1252, 1310], // Lapangan Apel Sat Brimob & Kompleks Bhayangkara
    [-2006, -1956,  505,  560], // Halaman Taman Pewarna Alam Museum Tekstil
    [-2172, -2136, 1620, 1656], // Lapangan Olahraga Rusun Petamburan
  ]);
  ctx.CUSTOM_NO_TREE_RECTS = (ctx.CUSTOM_NO_TREE_RECTS || []).concat([
    [-2648, -2568, 1252, 1310], // Lapangan Apel Sat Brimob & Kompleks Bhayangkara (0 pohon di tengah lapangan upacara!)
    [-2642, -2464, 1888, 1982], // PAM Jaya Pejompongan IPA I (0 pohon menembus bak air & clarifier!)
    [-1624, -1536, 1852, 1936], // PAM Jaya Pejompongan Timur
    [-2538, -2504, 1675, 1709], // Mausoleum O.G. Khouw
    [-1895, -1815, -145,   70], // Kanopi peron Stasiun Tanah Abang Baru
    [-2172, -2136, 1620, 1656], // Lapangan Olahraga Rusun Petamburan
  ]);

  /* Hindari peringatan unused */
  void w1Bronze; void w1Green; void tileM; void scene; void matWaterBasin;
}
