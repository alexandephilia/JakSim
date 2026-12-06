import * as THREE from 'three';

export function initRoxyGrogol(ctx) {
  const { frame, hollowParapet, polyLimasan, safeInset } = ctx.LK;
  const {
    LMK, OCC, WORLD_ANCHORS, addDet, archGlassPBR, archSolidPBR, box, cyl, edges, ext, goldM, lbGlow,
    matAndesite, matBpGrn, matCoolGrey, matCyanGlass, matDarkCharc, matLeafD, matLeafL, matMaroon,
    matPullmanTeal, matTerra, matWhiteClean, mkArchSign, placeSignOnEdge, putArchSign,
    spbuBlu, spbuRed, spbuYel, spireM, stoneLM, tileM, w1Bronze, w1Champ, w1Green, w1PO, w1Pool, w1SkyGlass, woodLM
  } = ctx;

  /* ---- Material PBR foto-referensi khusus koridor Roxy – ITC Roxy Mas – Roxy Square – RS Sumber Waras – UNTAR – Grogol Reformasi – Grand Tropic ---- */
  const matRoxySand     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe3d3b6, roughness: 0.56, metalness: 0.04 }), 'roxySand',     { scale: 0.36, wetK: 0.22 });
  const matRoxyCobalt   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1b5299, roughness: 0.40, metalness: 0.16 }), 'roxyCobalt',   { scale: 0.42, wetK: 0.18 });
  const matRoxySkyRing  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x4b8fd6, roughness: 0.34, metalness: 0.26 }), 'roxySkyRing',  { scale: 0.40, wetK: 0.18 });
  const matRoxyTeal     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x157a8c, roughness: 0.36, metalness: 0.28 }), 'roxyTeal',     { scale: 0.40, wetK: 0.18 });
  const matRoxyRed      = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xb92b27, roughness: 0.44, metalness: 0.10 }), 'roxyRed',      { scale: 0.44, wetK: 0.20 });
  const matRoxyGlass    = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x174f82, roughness: 0.06, metalness: 0.18, ...w1PO }), 'roxyGlass', { floorH: 4.0, bayW: 2.2, envBoost: 1.92, nightLit: 1.15 });
  const matRoxySqCream  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xdfd3be, roughness: 0.48, metalness: 0.08 }), 'roxySqCream',  { scale: 0.34, wetK: 0.20 });
  const matRoxySqLouver = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x7b8691, roughness: 0.36, metalness: 0.46 }), 'roxySqLouver', { scale: 0.42, wetK: 0.18 });
  const matSwYellow     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xead7a4, roughness: 0.56, metalness: 0.04 }), 'swYellow',     { scale: 0.38, wetK: 0.22 });
  const matSwEmerald    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x157a47, roughness: 0.44, metalness: 0.10 }), 'swEmerald',    { scale: 0.44, wetK: 0.20 });
  const matUntarBlueG   = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x1162a8, roughness: 0.05, metalness: 0.16, ...w1PO }), 'untarBlueG', { floorH: 3.8, bayW: 2.0, envBoost: 1.98, nightLit: 1.20 });
  const matUntarTrav    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe9e6df, roughness: 0.48, metalness: 0.06 }), 'untarTrav',    { scale: 0.36, wetK: 0.20 });
  const matBrtCharc     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1e2126, roughness: 0.38, metalness: 0.28 }), 'brtCharc',     { scale: 0.42, wetK: 0.18 });
  const matBrtSage      = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xd4d6c4, roughness: 0.46, metalness: 0.10 }), 'brtSage',      { scale: 0.38, wetK: 0.20 });
  const matBniTeal      = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x006570, roughness: 0.36, metalness: 0.20 }), 'bniTeal',      { scale: 0.40, wetK: 0.18 });
  const matBniOrange    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xf15a22, roughness: 0.42, metalness: 0.10 }), 'bniOrange',    { scale: 0.42, wetK: 0.20 });
  const matGtRedRim     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xa62626, roughness: 0.44, metalness: 0.08 }), 'gtRedRim',     { scale: 0.42, wetK: 0.20 });
  const matSdaBlue      = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1c6fa8, roughness: 0.40, metalness: 0.26 }), 'sdaBlue',      { scale: 0.40, wetK: 0.20 });
  const matPlazaStone   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xc8c3b8, roughness: 0.72, metalness: 0.04, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 }), 'roxyPlazaSt', { scale: 0.46, wetK: 0.24 });
  const matPalmTrunk    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x705d4a, roughness: 0.86, metalness: 0.02 }), 'roxyPalmTrk',  { scale: 0.50, wetK: 0.24 });
  const matPalmFrond    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x2e6e32, roughness: 0.72, metalness: 0.02 }), 'roxyPalmFrd',  { scale: 0.50, wetK: 0.22 });

  const waSeats = WORLD_ANCHORS ? WORLD_ANCHORS.seats : null;
  const waHalte = WORLD_ANCHORS ? WORLD_ANCHORS.halteDecks : null;
  if (!ctx.CUSTOM_STERILE_RECTS) ctx.CUSTOM_STERILE_RECTS = [];
  if (!ctx.CUSTOM_NO_TREE_RECTS) ctx.CUSTOM_NO_TREE_RECTS = [];

  const pushOccRect = (cx, cz, hw, hd) => {
    OCC.push([[cx - hw, cz - hd], [cx + hw, cz - hd], [cx + hw, cz + hd], [cx - hw, cz + hd]]);
  };
  const longestEdges = (ring, minL = 10) => edges(ring, minL).sort((a, b) => b.l - a.l);

  const makeLabelSign = (key, title, sub, bg, fg, accent = null, wPx = 1024, hPx = 224, glow = 'vec3(1.0, 0.98, 0.92)', glowK = 1.45) =>
    mkArchSign(wPx, hPx, key, (c, w, h) => {
      c.fillStyle = bg; c.fillRect(0, 0, w, h);
      if (accent) { c.fillStyle = accent; c.fillRect(0, h - 22, w, 22); }
      c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = `800 ${sub ? 64 : 84}px sans-serif`;
      c.fillText(title, w * 0.5, sub ? h * 0.40 : h * 0.52);
      if (sub) {
        c.font = '700 34px sans-serif';
        c.globalAlpha = 0.90;
        c.fillText(sub, w * 0.5, h * 0.74);
        c.globalAlpha = 1;
      }
    }, glow, glowK);

  /* Helper: pohon palem tropis Jakarta (batang beruas + tajuk bintang 6 pelepah miring) */
  const putPalm = (x, z, y0 = 0, h = 8.2, crownR = 2.6, fid = -1) => {
    LMK.put(matPalmTrunk, cyl(x, z, y0, h, 0.24, 0.16, 7), fid);
    const fTop = frame(x, z, (x * 0.37 + z * 0.19) % 6.28);
    LMK.put(matPalmFrond, cyl(x, z, y0 + h - 0.3, 0.9, 0.55, 0.32, 7), fid);
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const fx = x + Math.cos(a) * crownR * 0.55;
      const fz = z + Math.sin(a) * crownR * 0.55;
      const fk = frame(fx, fz, a);
      LMK.put(k % 2 ? matLeafD : matPalmFrond, box(fk, 0, 0, y0 + h + 0.15, crownR, 0.24, 0.78), fid);
      LMK.put(matLeafL, box(fk, crownR * 0.32, 0, y0 + h - 0.18, crownR * 0.48, 0.18, 0.52), fid);
    }
    void fTop;
  };

  /* Helper: bangku taman / plaza publik + registrasi otomatis ke WORLD_ANCHORS.seats agar NPC duduk rapi */
  const putBench = (x, z, yaw, y0 = 0.22, fid = -1) => {
    const fb = frame(x, z, yaw);
    LMK.put(matDarkCharc, box(fb, -0.82, 0, y0, 0.12, 0.48, 0.52), fid);
    LMK.put(matDarkCharc, box(fb,  0.82, 0, y0, 0.12, 0.48, 0.52), fid);
    LMK.put(woodLM,       box(fb, 0,  0.02, y0 + 0.45, 2.0, 0.09, 0.50), fid);
    LMK.put(woodLM,       box(fb, 0, -0.22, y0 + 0.72, 2.0, 0.34, 0.08), fid);
    if (waSeats) waSeats.push({ x, z, dir: yaw + Math.PI * 0.5, y: y0 + 0.46 });
  };

  /* ============================================================================
     1. ITC ROXY MAS (w121716529) — 1:1 FOTO SINAR MAS LAND & STREET VIEW:
        - Menara sudut silinder kaca biru raksasa (NW) + drum skylight putih & antena
        - Podium ritel 5 lantai krem-pasir + pilaster biru kobalt & aksen merah terakota
        - Kanopi lengkung merah di pangkal rotunda + kanopi barrel-vault biru-putih pintu utama
        - Twin L-wing upper towers 11 lantai (46 m) + bay silinder kaca biru + menara BTS merah-putih
        - Billboard smartphone raksasa menyala (vivo / OPPO / SAMSUNG / ITC ROXY MAS)
        - Plaza drop-off berpalem, pylon totem, bangku, & JPO kaca biru melintasi Jl. KH Hasyim Ashari
     ============================================================================ */
  addDet('w121716529', ({ r, fid, ring, scaleR, cx, cz }) => {
    const H_POD = 24.0;
    const H_TOW = r.h || 46.0;
    const rCore = scaleR(ring, 0.992), rTrim = scaleR(ring, 1.012);

    /* A. Podium Ritel 5 Lantai (0..24 m) mengikuti tepat poligon 5 titik OSM */
    LMK.put(matAndesite,   ext([scaleR(ring, 1.008)], 0, 1.4), fid);
    LMK.put(matRoxySand,   ext([rCore], 1.4, H_POD), fid);
    /* Pita jendela kaca biru reflektif keliling per lantai + sabuk spandrel */
    for (const y of [4.2, 8.8, 13.4, 18.0]) {
      LMK.put(matRoxyGlass, ext([scaleR(ring, 0.998)], y, y + 2.35), fid);
      LMK.put(w1Champ,      ext([rTrim], y + 2.35, y + 2.85), fid);
    }
    /* Parapet mahkota toska-biru podium + dek atap */
    LMK.put(matRoxyTeal,   ext([scaleR(ring, 1.018)], H_POD, H_POD + 1.45), fid);
    LMK.put(matWhiteClean, ext([scaleR(ring, 1.022)], H_POD + 1.45, H_POD + 1.95), fid);

    /* Pilaster vertikal biru kobalt & merah bata di seluruh fasad podium (khas ITC Roxy Mas!) */
    for (const e of edges(ring, 20)) {
      const nBay = Math.max(4, Math.floor(e.l / 11.5));
      for (let k = 0; k <= nBay; k++) {
        const s = (k / nBay) * e.l;
        const pMat = (k % 3 === 0) ? matRoxyCobalt : (k % 3 === 1 ? matRoxyRed : matRoxySand);
        LMK.put(pMat, box(e.fr, s, -0.45, 1.4, 1.35, H_POD - 1.2, 0.85), fid);
      }
      /* Lampu lis fascia malam di puncak podium */
      LMK.put(lbGlow, box(e.fr, e.l * 0.5, -0.55, H_POD + 0.9, e.l * 0.88, 0.32, 0.25), fid);
    }

    /* B. MENARA SUDUT SILINDER KACA BIRU RAKSASA NW (-2757, -1901) — ikon #1 ITC Roxy Mas! */
    const rxNW = -2756.5, rzNW = -1901.5;
    LMK.put(matAndesite,  cyl(rxNW, rzNW, 0, 1.4, 13.2, 13.2, 24), fid);
    LMK.put(matRoxyGlass, cyl(rxNW, rzNW, 1.4, 26.2, 12.2, 12.2, 24), fid);
    /* Cincin spandrel biru-langit & krem bergantian mengelilingi silinder rotunda */
    for (const y of [4.8, 9.2, 13.6, 18.0, 22.4, 26.6]) {
      LMK.put(y > 25 ? matWhiteClean : matRoxySkyRing, cyl(rxNW, rzNW, y, 0.95, 12.75, 12.75, 24), fid);
    }
    /* Kolom mullion putih vertikal melingkari silinder kaca */
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      const fx = rxNW + Math.cos(a) * 12.35, fz = rzNW + Math.sin(a) * 12.35;
      LMK.put(matWhiteClean, cyl(fx, fz, 1.4, 26.0, 0.26, 0.26, 6), fid);
    }
    /* Drum Skylight Kaca Putih Bertingkat + Sangkar Kubah Toska + Antena Mast */
    LMK.put(matWhiteClean, cyl(rxNW, rzNW, 27.55, 1.1, 10.6, 10.6, 20), fid);
    LMK.put(matRoxyGlass,  cyl(rxNW, rzNW, 28.65, 3.2, 8.6, 8.6, 20), fid);
    LMK.put(matRoxyTeal,   cyl(rxNW, rzNW, 31.85, 0.75, 9.2, 9.2, 20), fid);
    LMK.put(matCyanGlass,  cyl(rxNW, rzNW, 32.6, 2.2, 7.6, 2.2, 16), fid);
    LMK.put(spireM,        cyl(rxNW, rzNW, 34.6, 8.5, 0.26, 0.08, 8), fid);
    LMK.put(spbuRed,       cyl(rxNW, rzNW, 43.0, 0.55, 0.35, 0.35, 8), fid);
    /* Kanopi Lengkung Merah-Putih di Pangkal Rotunda (persis foto Street View!) */
    LMK.put(matRoxyRed,    cyl(rxNW, rzNW, 4.7, 1.15, 15.6, 15.6, 20), fid);
    LMK.put(matWhiteClean, cyl(rxNW, rzNW, 5.85, 0.38, 15.8, 15.8, 20), fid);
    for (let k = 0; k < 8; k++) {
      const a = Math.PI * 0.9 + (k / 7) * Math.PI * 1.15;
      LMK.put(matWhiteClean, cyl(rxNW + Math.cos(a) * 14.4, rzNW + Math.sin(a) * 14.4, 0, 4.8, 0.36, 0.36, 8), fid);
    }

    /* C. Bay Sudut Kaca Biru NE (-2662.5, -1903.5) */
    LMK.put(matRoxyGlass,   cyl(-2662.5, -1903.5, 1.4, 24.4, 7.2, 7.2, 18), fid);
    for (const y of [5.2, 10.4, 15.6, 20.8, 25.0]) {
      LMK.put(matRoxySkyRing, cyl(-2662.5, -1903.5, y, 0.78, 7.6, 7.6, 18), fid);
    }

    /* D. Pintu Masuk Utama Utara & Kanopi Barrel-Vault Putih-Biru menghadap Jl. KH Hasyim Ashari */
    const fNorth = frame(-2710.0, -1907.2, 0.015); // -v menghadap Utara (-z) ke Jl. KH Hasyim Ashari
    LMK.put(matRoxyCobalt, box(fNorth, 0, -0.8, 1.4, 24.0, 9.2, 2.2), fid);
    LMK.put(matRoxyGlass,  box(fNorth, 0, -1.6, 1.4, 18.0, 5.6, 0.8), fid);
    /* Kanopi lengkung barrel-vault 3-lapis */
    LMK.put(matWhiteClean, box(fNorth, 0, -5.2, 5.4, 22.0, 0.85, 7.8), fid);
    LMK.put(matRoxyCobalt, box(fNorth, 0, -5.2, 6.25, 18.4, 0.95, 7.2), fid);
    LMK.put(matCyanGlass,  box(fNorth, 0, -5.2, 7.2, 12.6, 0.75, 6.8), fid);
    for (const sx of [-9.2, -3.4, 3.4, 9.2]) {
      LMK.put(matWhiteClean, cyl(...fNorth.P(sx, -8.4), 0, 5.5, 0.42, 0.42, 8), fid);
    }

    /* E. TWIN L-WING 11-STORY BEIGE UPPER TOWERS (y = 25..46 m) + Bay Silinder Biru + Menara BTS Merah-Putih */
    const fTow = frame(-2714.0, -1846.0, 0.015);
    const buildUpperWing = (u, v, L, D, H) => {
      const y0 = H_POD + 1.4;
      const dh = H - y0;
      LMK.put(matRoxySand, box(fTow, u, v, y0, L, dh, D), fid);
      for (let y = y0 + 2.0; y < H - 1.2; y += 3.4) {
        LMK.put(matRoxyGlass, box(fTow, u, v, y, L + 0.35, 1.55, D + 0.35), fid);
        LMK.put(w1Champ,      box(fTow, u, v, y + 1.55, L + 0.55, 0.42, D + 0.55), fid);
      }
      /* Pilaster vertikal tiap 7 m */
      const nU = Math.max(3, Math.round(L / 7.5));
      for (let k = 0; k <= nU; k++) {
        const pu = u - L * 0.5 + (k / nU) * L;
        LMK.put(matRoxySand, box(fTow, pu, v, y0, 0.85, dh + 0.4, D + 0.85), fid);
      }
      LMK.put(matRoxyTeal,   box(fTow, u, v, H, L + 1.0, 1.25, D + 1.0), fid);
      LMK.put(matWhiteClean, box(fTow, u, v, H + 1.25, L + 1.2, 0.45, D + 1.2), fid);
      LMK.put(matAndesite,   box(fTow, u, v, H + 1.7, L * 0.42, 2.8, D * 0.42), fid);
    };
    /* Sayap Timur-Barat (tengah belakang podium) + Sayap Utara-Selatan (sisi barat) */
    buildUpperWing(6.0,   4.0, 74.0, 22.0, H_TOW);
    buildUpperWing(-27.0, 0.0, 24.0, 72.0, H_TOW - 2.0);
    /* Menara Bay Silinder Biru di Sudut Luar Upper Tower */
    for (const [bu, bv, bh] of [[42.5, -6.5, H_TOW + 0.8], [-38.5, 34.5, H_TOW - 1.2]]) {
      const [bx, bz] = fTow.P(bu, bv);
      LMK.put(matRoxyGlass,   cyl(bx, bz, H_POD + 1.4, bh - H_POD - 1.4, 4.8, 4.8, 14), fid);
      LMK.put(matRoxyTeal,    cyl(bx, bz, bh, 0.85, 5.1, 5.1, 14), fid);
    }
    /* Menara Telekomunikasi Kisi Merah-Putih Ikonik di Atap Tower Barat */
    const [tx, tz] = fTow.P(-26.0, -14.0);
    for (let seg = 0; seg < 6; seg++) {
      const sy = H_TOW - 0.5 + seg * 3.1;
      const r0 = 2.2 - seg * 0.28, r1 = 2.2 - (seg + 1) * 0.28;
      LMK.put(seg % 2 === 0 ? spbuRed : matWhiteClean, cyl(tx, tz, sy, 3.1, r0, r1, 4), fid);
    }
    LMK.put(spireM,  cyl(tx, tz, H_TOW + 18.1, 4.2, 0.14, 0.05, 6), fid);
    LMK.put(spbuRed, cyl(tx, tz, H_TOW + 22.2, 0.45, 0.28, 0.28, 8), fid);

    /* F. BILLBOARD SMARTPHONE RAKSASA MENYALA (Signature ITC Roxy Mas: ITC ROXY MAS, vivo, OPPO, SAMSUNG!) */
    const matItcMain = mkArchSign(1280, 256, 'itcRoxyMainSign', (c, w, h) => {
      const g = c.createLinearGradient(0, 0, w, 0);
      g.addColorStop(0, '#0d3f7a'); g.addColorStop(0.5, '#175ca8'); g.addColorStop(1, '#0c3568');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.fillStyle = '#f2c94c'; c.fillRect(0, 0, w, 18); c.fillRect(0, h - 18, w, 18);
      c.fillStyle = '#d62828'; c.fillRect(28, 36, 172, h - 72);
      c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = '900 84px sans-serif'; c.fillText('ITC', 114, h * 0.52);
      c.font = '900 104px sans-serif'; c.fillText('ROXY MAS', w * 0.55, h * 0.44);
      c.fillStyle = '#fde68a'; c.font = '700 38px sans-serif';
      c.fillText('PUSAT PONSEL & ELEKTRONIK TERBESAR JAKARTA', w * 0.55, h * 0.78);
    }, 'vec3(0.95, 0.98, 1.0)', 1.85);

    const matAdVivo = mkArchSign(768, 384, 'roxyAdVivo', (c, w, h) => {
      const g = c.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#1e50ff'); g.addColorStop(1, '#0b2580');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.fillStyle = 'rgba(255,255,255,0.14)'; c.beginPath(); c.arc(w * 0.78, h * 0.5, 135, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#ffffff'; c.textAlign = 'left'; c.textBaseline = 'middle';
      c.font = '900 116px sans-serif'; c.fillText('vivo', 58, h * 0.40);
      c.font = '700 44px sans-serif'; c.fillStyle = '#bfdbfe'; c.fillText('V40 5G · ZEISS PORTRAIT', 62, h * 0.72);
    }, 'vec3(0.75, 0.90, 1.0)', 1.75);

    const matAdOppo = mkArchSign(768, 384, 'roxyAdOppo', (c, w, h) => {
      const g = c.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#057a4b'); g.addColorStop(1, '#0a4d34');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.fillStyle = '#a7f3d0'; c.fillRect(0, h - 22, w, 22);
      c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = '900 112px sans-serif'; c.fillText('OPPO', w * 0.5, h * 0.40);
      c.font = '700 42px sans-serif'; c.fillStyle = '#d1fae5'; c.fillText('Reno12 Series · AI Phone', w * 0.5, h * 0.72);
    }, 'vec3(0.78, 1.0, 0.88)', 1.70);

    const matAdSamsung = mkArchSign(768, 384, 'roxyAdSamsung', (c, w, h) => {
      const g = c.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#1428a0'); g.addColorStop(1, '#070f42');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = '900 94px sans-serif'; c.fillText('SAMSUNG', w * 0.5, h * 0.40);
      c.font = '700 44px sans-serif'; c.fillStyle = '#93c5fd'; c.fillText('Galaxy S25 Ultra · Galaxy AI', w * 0.5, h * 0.72);
    }, 'vec3(0.80, 0.90, 1.0)', 1.75);

    /* Rangka baja billboard atap depan menghadap Jl. KH Hasyim Ashari (Utara) */
    LMK.put(matDarkCharc, box(fNorth, 0, -1.35, H_POD + 1.8, 54.0, 6.2, 0.75), fid);
    putArchSign(matItcMain,   28.0, 5.4, fNorth,   0.0, -1.85, H_POD + 4.9, Math.PI);
    putArchSign(matAdVivo,    13.2, 6.2, fNorth, -21.5, -1.75, 16.5, Math.PI);
    putArchSign(matAdOppo,    13.2, 6.2, fNorth,  22.5, -1.75, 16.5, Math.PI);
    putArchSign(matAdSamsung, 14.5, 6.6, fNorth,  35.5, -1.75, H_POD + 5.2, Math.PI);
    /* Papan besar ITC ROXY MAS di mahkota upper tower (terlihat jauh dari Flyover Roxy & BKB!) */
    putArchSign(matItcMain, 34.0, 6.0, fTow, 6.0, -11.8, H_TOW - 1.5, Math.PI);
    putArchSign(matItcMain, 30.0, 5.4, fTow, 6.0,  11.8, H_TOW - 1.5, 0);

    /* G. ENVIRONMENTAL DETAILING: Plaza Palem Depan, Pylon Totem, Bangku, & JPO Kaca Biru Jl. KH Hasyim Ashari! */
    const fPlaza = frame(-2710.0, -1918.5, 0.015);
    LMK.put(matPlazaStone, box(fPlaza, 0, 0, 0.06, 108.0, 0.16, 19.5), -1);
    /* Planter granit & 10 pohon palem tropis berjajar rapi sepanjang trotoar depan ITC Roxy Mas */
    for (const px of [-48, -36, -24, -14, 14, 24, 36, 48]) {
      const [wx, wz] = fPlaza.P(px, -7.8);
      LMK.put(matWhiteClean, box(fPlaza, px, -7.8, 0.22, 3.6, 0.55, 2.4), -1);
      LMK.put(w1Green,       box(fPlaza, px, -7.8, 0.77, 3.1, 0.35, 1.9), -1);
      putPalm(wx, wz, 0.9, 8.6 + (Math.abs(px) % 3) * 0.5, 2.65);
    }
    /* Bangku plaza publik (terdaftar di WORLD_ANCHORS.seats!) */
    for (const bx of [-30, -19, 19, 30, 42]) {
      const [wx, wz] = fPlaza.P(bx, -3.6);
      putBench(wx, wz, 0.015, 0.22);
    }
    /* Pylon Totem Monolitik ITC Roxy Mas di Sudut Barat-Laut menghadap Flyover Roxy */
    const fPyl = frame(-2771.0, -1921.0, -0.35);
    LMK.put(matAndesite,   box(fPyl, 0, 0, 0.0, 3.8, 1.4, 2.2), -1);
    LMK.put(matRoxyCobalt, box(fPyl, 0, 0, 1.4, 2.6, 13.8, 1.25), -1);
    LMK.put(matRoxyRed,    box(fPyl, 0, 0, 15.2, 2.8, 2.2, 1.35), -1);
    const matPylSign = mkArchSign(256, 768, 'roxyPylonSign', (c, w, h) => {
      c.fillStyle = '#0f4180'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#d62828'; c.fillRect(0, 0, w, 150);
      c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = '900 84px sans-serif'; c.fillText('ITC', w * 0.5, 78);
      c.font = '900 66px sans-serif'; c.fillText('ROXY', w * 0.5, 270);
      c.fillText('MAS', w * 0.5, 355);
      c.fillStyle = '#facc15'; c.font = '700 32px sans-serif';
      c.fillText('PONSEL', w * 0.5, 495); c.fillText('& GADGET', w * 0.5, 545);
      c.fillStyle = '#bfdbfe'; c.font = '700 28px sans-serif'; c.fillText('SINAR MAS', w * 0.5, 690);
    }, 'vec3(0.95, 0.98, 1.0)', 1.75);
    putArchSign(matPylSign, 2.4, 13.2, fPyl, 0, -0.68, 8.8, Math.PI);
    putArchSign(matPylSign, 2.4, 13.2, fPyl, 0,  0.68, 8.8, 0);

    /* JPO ITC ROXY MAS melintasi kedua jalur Jl. KH Hasyim Ashari (z = -1924..-1964, clear y = 6.2 m!) */
    const fJpo = frame(-2722.0, -1944.0, Math.PI * 0.5);
    LMK.put(matRoxyCobalt, box(fJpo, 0, 0, 6.2, 38.0, 0.65, 3.8), -1);
    LMK.put(matCyanGlass,  box(fJpo, 0, 0, 6.85, 37.2, 2.4, 3.2), -1);
    LMK.put(matRoxyCobalt, box(fJpo, 0, 0, 9.25, 38.6, 0.55, 4.4), -1);
    LMK.put(matWhiteClean, box(fJpo, 0, 0, 9.8, 38.6, 0.25, 2.6), -1);
    /* Pilar penopang & tangga JPO di sisi selatan (plaza) dan utara (seberang Jl. KH Hasyim Ashari) */
    for (const su of [-17.5, 17.5]) {
      LMK.put(matRoxyCobalt, box(fJpo, su, 0, 0.0, 3.4, 6.4, 3.8), -1);
      LMK.put(matWhiteClean, box(fJpo, su, 3.6, 0.0, 3.2, 6.2, 5.2), -1);
      LMK.put(matRoxyTeal,   box(fJpo, su, 3.6, 6.2, 3.6, 0.45, 5.6), -1);
    }
    /* Papan neon melintang JPO menghadap pengendara Jl. KH Hasyim Ashari */
    putArchSign(matItcMain, 18.0, 2.8, fJpo, 0, -2.15, 8.1, Math.PI);
    putArchSign(matItcMain, 18.0, 2.8, fJpo, 0,  2.15, 8.1, 0);

    ctx.CUSTOM_STERILE_RECTS.push([-2774, -2652, -1929, -1905]);
    ctx.CUSTOM_NO_TREE_RECTS.push([-2774, -2652, -1929, -1905]);
    void cx; void cz;
  });

  /* ============================================================================
     2. KOMPLEKS RUKO NIAGA ROXY MAS (9 blok ruko niaga ponsel & bank sekeliling ITC Roxy Mas)
     ============================================================================ */
  const RUKO_BRANDS = [
    ['ERAFONE · ROXY MAS', '#c81e1e', '#ffffff', '#fbbf24'],
    ['TELKOMSEL GRAPARI',  '#b91c1c', '#ffffff', '#f8fafc'],
    ['XIAOMI STORE ROXY',  '#ea580c', '#ffffff', '#fef08a'],
    ['XL CENTER · GADGET', '#1d4ed8', '#ffffff', '#38bdf8'],
    ['APPLE & ANDROID SVC','#0f172a', '#ffffff', '#38bdf8'],
    ['BCA KCP ROXY MAS',   '#003d8f', '#ffffff', '#f59e0b'],
  ];
  ['w498780229', 'w498780255', 'w498780228', 'w498780358', 'w498780394', 'w498735825', 'w498735821', 'w498735818', 'w498735793'].forEach((rid, idx) => {
    addDet(rid, ({ r, fid, ring, scaleR, cx, cz }) => {
      const H = r.h || 14;
      const isOffice = rid === 'w498735793';
      LMK.put(matAndesite, ext([scaleR(ring, 1.006)], 0, 1.1), fid);
      LMK.put(isOffice ? matUntarTrav : matRoxySand, ext([scaleR(ring, 0.992)], 1.1, H), fid);
      /* Selasar ruko lantai dasar gelap kaca + kanopi biru/merah */
      LMK.put(matRoxyGlass, ext([scaleR(ring, 0.998)], 1.1, 4.0), fid);
      LMK.put(idx % 2 === 0 ? matRoxyCobalt : matRoxyRed, ext([scaleR(ring, 1.045)], 4.0, 4.75), fid);
      /* Jendela ruko 3–4 lantai + pilaster pemisah antar unit ruko */
      for (let y = 5.4; y < H - 1.2; y += 3.4) {
        LMK.put(w1SkyGlass, ext([scaleR(ring, 1.002)], y, y + 1.85), fid);
        LMK.put(w1Champ,    ext([scaleR(ring, 1.018)], y + 1.85, y + 2.25), fid);
      }
      LMK.put(isOffice ? matRoxyCobalt : matRoxyTeal, ext([scaleR(ring, 1.028)], H - 0.5, H + 0.95), fid);
      LMK.put(matAndesite, ext([scaleR(ring, 0.55)], H + 0.95, H + 2.2), fid);
      const es = longestEdges(ring, 12);
      for (const e of es.slice(0, 2)) {
        const nU = Math.max(2, Math.floor(e.l / 5.5));
        for (let k = 0; k <= nU; k++) LMK.put(matWhiteClean, box(e.fr, (k / nU) * e.l, -0.35, 1.1, 0.42, H - 1.0, 0.52), fid);
      }
      if (es[0]) {
        const [title, bg, fg, acc] = RUKO_BRANDS[idx % RUKO_BRANDS.length];
        const sMat = makeLabelSign(`roxyRukoSign_${idx}`, title, null, bg, fg, acc, 768, 160);
        placeSignOnEdge(es[0], cx, cz, 5.2, Math.min(18, es[0].l * 0.52), 2.1, sMat, 1.25);
      }
    });
  });

  /* ============================================================================
     3. ROXY SQUARE (w494066797) — 1:1 FOTO STREET VIEW (roxy_square.jpg):
        - Teras penahan batu andesit gelap + ramp & pagar perak di sepanjang Jl. Kyai Tapa
        - Fasad lengkung panel ACP krem (46 titik poligon OSM!) + 2 bay louver abu miring
        - Drum sudut kaca biru barat (-3176, -1893) bermahkota cincin pergola baja putih melayang!
        - Atrium spider-glass tengah + kanopi lengkung besar + huruf merah ROXY SQUARE
        - Menara sirip abu bertingkat (6 sirip horizontal) + teras putih bertingkat di atas!
     ============================================================================ */
  addDet('w494066797', ({ r, fid, ring, scaleR, cx, cz }) => {
    const H = r.h || 26;
    /* Teras penahan andesit gelap + pagar tepi perak (persis foto Jl. Kyai Tapa!) */
    LMK.put(matAndesite,    ext([scaleR(ring, 1.016)], 0, 3.4), fid);
    LMK.put(matWhiteClean,  ext([scaleR(ring, 1.022)], 3.4, 3.85), fid);
    /* Badan utama panel ACP krem melengkung (3.8..18.5 m) */
    LMK.put(matRoxySqCream, ext([scaleR(ring, 0.996)], 3.85, 18.6), fid);
    /* Pita jendela kaca dasar di atas teras + sabuk kaca gelap lantai tengah */
    LMK.put(matRoxyGlass,   ext([scaleR(ring, 1.004)], 4.0, 6.8), fid);
    LMK.put(matDarkCharc,   ext([scaleR(ring, 1.006)], 8.6, 10.2), fid);
    LMK.put(matDarkCharc,   ext([scaleR(ring, 1.006)], 13.8, 15.1), fid);
    LMK.put(w1Champ,        ext([scaleR(ring, 1.018)], 18.4, 19.2), fid);
    /* Teras Lengkung Atas Putih Bertingkat (Lantai 5–7 mundur rapi + mahkota miring!) */
    LMK.put(matWhiteClean,  ext([scaleR(ring, 0.88)], 19.2, 22.8), fid);
    LMK.put(matDarkCharc,   ext([scaleR(ring, 0.886)], 20.2, 21.8), fid);
    LMK.put(matWhiteClean,  ext([scaleR(ring, 0.76)], 22.8, H), fid);
    LMK.put(matDarkCharc,   ext([scaleR(ring, 0.766)], 23.6, 25.0), fid);
    LMK.put(matRoxySqLouver,ext([scaleR(ring, 0.56)], H, H + 2.6), fid);

    /* DRUM SUDUT KACA BIRU BARAT + CINCIN PERGOLA BAJA PUTIH MELAYANG (ciri khas kanan foto roxy_square.jpg!) */
    const dxW = -3176.0, dzW = -1893.5;
    LMK.put(matRoxySqLouver, cyl(dxW, dzW, 3.8, 3.6, 11.8, 11.8, 20), fid);
    LMK.put(matRoxyGlass,    cyl(dxW, dzW, 7.4, 14.4, 11.4, 11.4, 20), fid);
    for (const y of [10.8, 14.4, 18.0, 21.6]) {
      LMK.put(matWhiteClean, cyl(dxW, dzW, y, 0.42, 11.75, 11.75, 20), fid);
    }
    /* Cincin pergola putih melingkar lebar + 8 jari-jari baja di atas drum kaca */
    LMK.put(matWhiteClean,   cyl(dxW, dzW, 22.8, 0.65, 14.2, 14.2, 22), fid);
    LMK.put(matDarkCharc,    cyl(dxW, dzW, 22.85, 0.68, 10.6, 10.6, 20), fid);
    const fDrum = frame(dxW, dzW, 0);
    for (let k = 0; k < 8; k++) {
      const fk = frame(dxW, dzW, (k / 8) * Math.PI);
      LMK.put(matWhiteClean, box(fk, 0, 0, 22.9, 27.6, 0.52, 0.48), fid);
    }
    void fDrum;

    /* ATRIUM SPIDER-GLASS TENGAH + KANOPI LENGKUNG BESAR + MENARA SIRIP ABU BERTINGKAT (tengah foto!) */
    const fSq = frame(-3114.0, -1912.5, 0.14); // menghadap Utara (-v) ke Jl. Kyai Tapa
    /* Dinding kaca spider-curtain dengan grid rangka perak */
    LMK.put(w1SkyGlass,    box(fSq,  8.0, -0.8, 3.8, 22.0, 15.8, 2.6), fid);
    for (let u = -2.0; u <= 18.0; u += 4.0) LMK.put(matWhiteClean, box(fSq, u, -2.15, 3.8, 0.28, 15.8, 0.26), fid);
    for (let y = 6.5; y <= 18.5; y += 3.0)  LMK.put(matWhiteClean, box(fSq, 8.0, -2.15, y, 22.0, 0.26, 0.26), fid);
    /* Kanopi Lengkung Lebar di atas Pintu Utama */
    LMK.put(w1Champ,       box(fSq, 10.0, -5.2, 6.8, 26.0, 0.72, 7.6), fid);
    LMK.put(matCyanGlass,  box(fSq, 10.0, -5.2, 7.52, 24.4, 0.24, 6.8), fid);
    for (const sx of [0, 8, 16, 22]) LMK.put(matRoxySqCream, cyl(...fSq.P(sx, -7.8), 3.4, 3.6, 0.45, 0.45, 8), fid);
    /* Menara Sirip Vertikal Abu Bertingkat (6 sirip horizontal khas Roxy Square!) + Penangkal Petir */
    LMK.put(matRoxySqLouver, box(fSq, -4.5, -1.6, 16.0, 2.2, 16.5, 3.6), fid);
    for (let k = 0; k < 6; k++) {
      LMK.put(matRoxySqLouver, box(fSq, -4.5, -2.0, 19.6 + k * 2.15, 8.2, 0.75, 2.4), fid);
    }
    LMK.put(spireM, cyl(...fSq.P(-4.5, -1.6), 32.5, 6.5, 0.14, 0.05, 6), fid);
    /* Dua Bay Louver Abu Miring di Sisi Barat Atrium */
    for (const lu of [-19.5, -35.5]) {
      LMK.put(matRoxySqLouver, box(fSq, lu, -1.25, 8.2, 8.8, 9.4, 1.4), fid);
      for (let ly = 9.0; ly < 17.2; ly += 1.15) LMK.put(matDarkCharc, box(fSq, lu, -2.0, ly, 8.6, 0.22, 0.28), fid);
    }
    /* Papan Nama Merah ROXY SQUARE & PINTU UTAMA */
    const matRoxySqSign = mkArchSign(1024, 224, 'roxySqSign', (c, w, h) => {
      c.fillStyle = '#dfd3be'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#b91c1c'; c.fillRect(0, h - 18, w, 18);
      c.fillStyle = '#b91c1c'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = '900 104px sans-serif'; c.fillText('ROXY SQUARE', w * 0.5, h * 0.44);
      c.fillStyle = '#1e293b'; c.font = '700 36px sans-serif'; c.fillText('PINTU UTAMA · JL. KYAI TAPA', w * 0.5, h * 0.78);
    }, 'vec3(1.0, 0.85, 0.80)', 1.55);
    putArchSign(matRoxySqSign, 16.5, 3.4, fSq, 10.0, -9.1, 8.2, Math.PI);
    putArchSign(matRoxySqSign, 24.0, 4.4, fSq, -24.0, -1.3, 21.8, Math.PI);
    /* Palem & bangku sepanjang ramp depan Roxy Square */
    for (const px of [-44, -26, -8, 26, 40]) {
      const [wx, wz] = fSq.P(px, -6.2);
      putPalm(wx, wz, 0.2, 7.6, 2.35);
    }
    for (const bx of [-16, 2, 18]) {
      const [wx, wz] = fSq.P(bx, -5.2);
      putBench(wx, wz, 0.14, 0.2);
    }

    /* UPGRADE FOTO ROXY SQUARE (roxysq_wm_1.jpg):
       1) Pylon Tenant Bertumpuk 3-Lapis sisi kanan/barat (OLXmobbi / A&W / bank sinarmas)
       2) Teras & Fasad KFC Roxy Square sisi timur-laut (Overpass n6201230688)
       3) Barrier Beton Kuning-Hitam + Guardrail Pipa Ganda + Semak Lereng Ramp depan Jl. Kyai Tapa! */
    const fPylSq = frame(...fSq.P(-50.0, -7.8), 0.14);
    for (const sx of [-1.15, 1.15]) {
      LMK.put(matRoxySqLouver, cyl(...fPylSq.P(sx, 0), 0.15, 11.8, 0.20, 0.22, 8), -1);
    }
    const matSqTen1 = makeLabelSign('sqTenOlx', 'OLXmobbi', 'MOBIL BEKAS BERGARANSI', '#0f2b5b', '#ffffff', '#38bdf8', 512, 192);
    const matSqTen2 = makeLabelSign('sqTenAw',  'A&W', 'RESTAURANT · ROOT BEER', '#6b2d14', '#ffffff', '#f59e0b', 512, 192);
    const matSqTen3 = makeLabelSign('sqTenSinar','bank sinarmas', 'KCP ROXY SQUARE', '#f8fafc', '#b91c1c', '#b91c1c', 512, 192);
    for (const [py, matT, bgM] of [[9.8, matSqTen1, matRoxyCobalt], [7.4, matSqTen2, matMaroon], [5.0, matSqTen3, matWhiteClean]]) {
      LMK.put(bgM, box(fPylSq, 0, 0, py - 0.9, 3.6, 1.85, 0.48), -1);
      putArchSign(matT, 3.4, 1.65, fPylSq, 0, -0.28, py, Math.PI);
      putArchSign(matT, 3.4, 1.65, fPylSq, 0,  0.28, py, 0);
    }
    /* KFC Roxy Square Frontage Bay (sisi timur teras depan, verified Overpass n6201230688!) */
    const matSqKfc = makeLabelSign('sqKfcSign', 'KFC', 'ROXY SQUARE · JAGONNYA AYAM', '#c8102e', '#ffffff', '#ffffff', 640, 192);
    LMK.put(spbuRed,       box(fSq, 33.5, -2.4, 3.85, 14.5, 4.4, 3.2), fid);
    LMK.put(w1SkyGlass,    box(fSq, 33.5, -4.05, 4.1, 11.8, 2.8, 0.25), fid);
    LMK.put(matWhiteClean, box(fSq, 33.5, -4.4, 7.2, 14.8, 0.28, 1.8), fid);
    putArchSign(matSqKfc, 9.2, 1.85, fSq, 33.5, -4.25, 7.65, Math.PI);
    /* Payung teras merah KFC */
    for (const ux of [29.5, 37.5]) {
      const [uxW, uzW] = fSq.P(ux, -6.0);
      LMK.put(matDarkCharc, cyl(uxW, uzW, 3.4, 2.4, 0.06, 0.06, 6), -1);
      LMK.put(spbuRed,      cyl(uxW, uzW, 5.65, 0.42, 0.15, 1.45, 8), -1);
    }
    /* Barrier beton kuning-hitam + guardrail pipa baja ganda + semak lereng depan Roxy Square (terkunci rapi di tepi teras!) */
    for (let bu = -36; bu <= 36; bu += 3.0) {
      const isYel = ((Math.round(bu / 3) & 1) === 0);
      LMK.put(isYel ? spbuYel : matDarkCharc, box(fSq, bu, -9.6, 0.08, 2.95, 0.62, 0.48), -1);
      if (bu % 6 === 0) {
        LMK.put(matRoxySqLouver, cyl(...fSq.P(bu, -9.6), 0.70, 0.72, 0.05, 0.05, 6), -1);
      }
      if (bu % 9 === 0) {
        const [sx, sz] = fSq.P(bu, -7.8);
        const gSh = new THREE.IcosahedronGeometry(0.85, 1); gSh.scale(1.4, 0.65, 0.9); gSh.translate(sx, 1.25, sz);
        LMK.put(isYel ? matLeafL : matLeafD, gSh, -1);
      }
    }
    LMK.put(matRoxySqLouver, box(fSq, 0.0, -9.6, 1.04, 74.0, 0.08, 0.08), -1);
    LMK.put(matRoxySqLouver, box(fSq, 0.0, -9.6, 1.32, 74.0, 0.08, 0.08), -1);

    void cx; void cz;
  });

  /* ============================================================================
     4. RUMAH SAKIT SUMBER WARAS COMPLEX (8 gedung) — 1:1 FOTO (rs_sumber_waras.jpg):
        - Kanopi kantilever putih lebar di atas deretan pilar bundar kuning-krem hangat
        - Atap limasan terakota cerah di paviliun & sayap rawat inap
        - Papan atap hijau zamrud ikonik: RUMAH SAKIT SUMBER WARAS HOSPITAL
        - IGD 24 Jam merah-putih, selasar penghubung teduh, & taman penyembuhan tengah!
     ============================================================================ */
  const matSwRoofSign = mkArchSign(1280, 224, 'rsSumberWarasSign', (c, w, h) => {
    c.fillStyle = '#0f6b3d'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffffff'; c.fillRect(42, 48, 44, 128); c.fillRect(0, 90, 128, 44);
    c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '900 72px sans-serif'; c.fillText('RUMAH SAKIT SUMBER WARAS', w * 0.54, h * 0.42);
    c.fillStyle = '#bbf7d0'; c.font = '800 40px sans-serif'; c.fillText('HOSPITAL  ·  IGD 24 JAM', w * 0.54, h * 0.78);
  }, 'vec3(0.75, 1.0, 0.85)', 1.75);

  const buildSumberWarasWing = (id, isMain, isLobby, isIgd) => {
    addDet(id, ({ r, fid, ring, scaleR, cx, cz }) => {
      const H = r.h || 14;
      LMK.put(matAndesite,   ext([scaleR(ring, 1.008)], 0, 1.0), fid);
      LMK.put(matWhiteClean, ext([scaleR(ring, 0.992)], 1.0, H), fid);
      /* Pita jendela rumah sakit tenang dengan spandrel krem-kuning lembut */
      for (let y = 3.8; y < H - 1.2; y += 3.5) {
        LMK.put(w1SkyGlass,  ext([scaleR(ring, 1.000)], y, y + 1.85), fid);
        LMK.put(matSwYellow, ext([scaleR(ring, 1.018)], y + 1.85, y + 2.35), fid);
      }
      /* Atap limasan terakota bertingkat (persis foto RS Sumber Waras!) */
      LMK.put(matWhiteClean, ext([scaleR(ring, 1.032)], H - 0.4, H + 0.6), fid);
      LMK.put(matTerra,      ext([scaleR(ring, 1.055)], H + 0.6, H + 1.5), fid);
      LMK.put(matTerra,      ext([scaleR(ring, 0.86)],  H + 1.5, H + 3.0), fid);
      LMK.put(matTerra,      ext([scaleR(ring, 0.62)],  H + 3.0, H + 4.3), fid);

      const es = longestEdges(ring, 14);
      if (isLobby && es[0]) {
        /* Kanopi kantilever putih panjang di atas deretan pilar bundar krem-kuning! */
        const e0 = es[0];
        LMK.put(matWhiteClean, box(e0.fr, e0.l * 0.5, -4.2, 4.4, e0.l * 0.76, 0.95, 7.2), fid);
        LMK.put(matSwEmerald,  box(e0.fr, e0.l * 0.5, -7.75, 4.65, e0.l * 0.76, 0.35, 0.35), fid);
        const nCol = Math.max(4, Math.floor(e0.l / 8.5));
        for (let k = 0; k <= nCol; k++) {
          const [px, pz] = e0.fr.P(e0.l * 0.14 + (k / nCol) * e0.l * 0.72, -6.6);
          LMK.put(matSwYellow, cyl(px, pz, 0, 4.45, 0.44, 0.44, 10), fid);
        }
        placeSignOnEdge(e0, cx, cz, H + 2.5, Math.min(28, e0.l * 0.52), 4.0, matSwRoofSign, 1.4);
      }
      if (isMain && es[0]) {
        LMK.put(matSwEmerald, ext([scaleR(ring, 1.04)], H - 0.8, H + 0.3), fid);
        placeSignOnEdge(es[0], cx, cz, H + 2.4, Math.min(30, es[0].l * 0.48), 4.2, matSwRoofSign, 1.45);
      }
      if (isIgd && es[0]) {
        const e0 = es[0];
        LMK.put(spbuRed,       box(e0.fr, e0.l * 0.5, -3.5, 4.2, 16.0, 0.85, 6.0), fid);
        LMK.put(matWhiteClean, box(e0.fr, e0.l * 0.5, -3.5, 5.05, 16.2, 0.25, 6.2), fid);
        const matIgdSign = makeLabelSign('swIgdSign', 'IGD 24 JAM · RS SUMBER WARAS', null, '#b91c1c', '#ffffff', '#ffffff', 768, 160);
        placeSignOnEdge(e0, cx, cz, 5.6, 14.5, 2.2, matIgdSign, 4.2);
      }
    });
  };
  buildSumberWarasWing('w121716531', true,  false, false);
  buildSumberWarasWing('w519523081', false, true,  false);
  buildSumberWarasWing('w519523080', false, false, true);
  for (const wid of ['w519523085', 'w518483334', 'w519523090', 'w519523105', 'w518483335']) {
    buildSumberWarasWing(wid, false, false, false);
  }
  /* Taman penyembuhan tengah RS Sumber Waras + bangku tunggu */
  {
    const fSwYard = frame(-3268.0, -1664.0, 0);
    LMK.put(matPlazaStone, box(fSwYard, 0, 0, 0.06, 26.0, 0.14, 22.0), -1);
    LMK.put(w1Green,       box(fSwYard, 0, 0, 0.20, 12.0, 0.35, 10.0), -1);
    putPalm(-3268, -1664, 0.4, 7.5, 2.2);
    putBench(-3276, -1664, Math.PI * 0.5, 0.2);
    putBench(-3260, -1664, -Math.PI * 0.5, 0.2);
    putBench(-3268, -1673, 0, 0.2);
  }

  /* ============================================================================
     5. UNIVERSITAS TARUMANAGARA (UNTAR KAMPUS 1 — 5 MENARA) — 1:1 FOTO (untar_1.jpg & untar_2.jpg):
        - Curtain-wall kaca biru kobalt cemerlang dengan sky-box reses berbingkai putih bertingkat!
        - Sayap samping travertine putih beriga vertikal beremblem segilima UNTAR
        - Gedung J & L bergabel pediment segitiga klasik putih + logo segilima UNTAR (untar_2.jpg)
        - Jembatan udara penghubung antar gedung + plaza bendera mahasiswa!
     ============================================================================ */
  const drawUntarCrest = (c, cx, cy, R) => {
    c.save(); c.translate(cx, cy);
    c.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI * 0.5 + (i / 5) * Math.PI * 2;
      const px = Math.cos(a) * R, py = Math.sin(a) * R;
      if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
    }
    c.closePath();
    c.fillStyle = '#f8fafc'; c.fill();
    c.lineWidth = Math.max(4, R * 0.08); c.strokeStyle = '#1e293b'; c.stroke();
    c.fillStyle = '#1e293b';
    c.beginPath(); c.arc(0, R * 0.06, R * 0.42, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#f8fafc';
    c.beginPath(); c.arc(0, R * 0.06, R * 0.20, 0, Math.PI * 2); c.fill();
    c.restore();
  };

  const matUntarMainSign = mkArchSign(1024, 224, 'untarMainSign', (c, w, h) => {
    c.fillStyle = '#11589c'; c.fillRect(0, 0, w, h);
    drawUntarCrest(c, 132, h * 0.5, 76);
    c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '900 108px sans-serif'; c.fillText('UNTAR', w * 0.56, h * 0.44);
    c.fillStyle = '#dbeafe'; c.font = '700 32px sans-serif'; c.fillText('UNIVERSITAS TARUMANAGARA · KAMPUS 1', w * 0.56, h * 0.80);
  }, 'vec3(0.88, 0.95, 1.0)', 1.75);

  const matUntarCrestPanel = mkArchSign(512, 512, 'untarCrestPanel', (c, w, h) => {
    c.fillStyle = '#e9e6df'; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(30,41,59,0.12)'; c.lineWidth = 4;
    for (let x = 0; x < w; x += 32) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
    drawUntarCrest(c, w * 0.5, h * 0.46, 170);
  });

  const buildUntarTower = (id, style) => {
    addDet(id, ({ r, fid, ring, scaleR, cx, cz }) => {
      const H = r.h || 66;
      /* Podium dasar putih bersih + badan curtain-wall kaca biru kobalt */
      LMK.put(matUntarTrav,  ext([scaleR(ring, 1.015)], 0, 5.2), fid);
      LMK.put(matUntarBlueG, ext([scaleR(ring, 0.996)], 5.2, H), fid);
      /* Grid spandrel halus per 2 lantai */
      for (let y = 9.0; y < H - 1.5; y += 7.6) {
        LMK.put(w1Champ, ext([scaleR(ring, 1.006)], y, y + 0.45), fid);
      }
      const es = longestEdges(ring, 16);
      for (let ei = 0; ei < Math.min(2, es.length); ei++) {
        const e = es[ei];
        /* Sayap travertine putih vertikal di ujung sisi menara (persis untar_1.jpg!) */
        LMK.put(matUntarTrav, box(e.fr, e.l * 0.88, -0.7, 5.0, Math.min(14, e.l * 0.22), H - 1.0, 2.2), fid);
        /* Menara tangga louver kaca di samping sayap putih */
        LMK.put(matRoxySqLouver, box(e.fr, e.l * 0.72, -0.95, 5.2, 6.2, H - 5.5, 2.0), fid);
        for (let ly = 8.0; ly < H - 2.0; ly += 3.8) {
          LMK.put(matUntarTrav, box(e.fr, e.l * 0.72, -1.95, ly, 6.6, 0.42, 0.65), fid);
        }
        /* 4 Kotak Sky-Box Reses Berbingkai Putih Bertingkat (ciri khas arsitektur Gedung Utama UNTAR!) */
        if (style === 'skybox') {
          const slots = [
            [0.14, 14.0], [0.42, 24.0], [0.24, 38.0], [0.54, 48.0]
          ];
          for (const [frac, sy] of slots) {
            if (sy + 11 > H) continue;
            const su = e.l * frac;
            LMK.put(matUntarTrav, box(e.fr, su, -0.55, sy, 5.2, 10.6, 1.2), fid);
            LMK.put(matDarkCharc, box(e.fr, su, -0.95, sy + 0.6, 4.0, 9.4, 0.65), fid);
          }
        }
      }
      /* Mahkota Atap: gaya pediment segitiga klasik (untar_2.jpg) untuk Gedung J&L, atau parapet modern untuk lainnya */
      LMK.put(matUntarTrav, ext([scaleR(ring, 1.018)], H - 0.8, H + 1.4), fid);
      if (style === 'pediment') {
        /* Gable segitiga putih klasik beremblem UNTAR di atap! */
        LMK.put(matUntarTrav, ext([scaleR(ring, 0.58)], H + 1.4, H + 5.2), fid);
        LMK.put(matUntarTrav, ext([scaleR(ring, 0.42)], H + 5.2, H + 8.4), fid);
        LMK.put(matUntarTrav, ext([scaleR(ring, 0.24)], H + 8.4, H + 11.2), fid);
        if (es[0]) placeSignOnEdge(es[0], cx, cz, H + 4.8, 8.8, 8.8, matUntarCrestPanel, 2.2);
      } else {
        LMK.put(matAndesite,  ext([scaleR(ring, 0.44)], H + 1.4, H + 4.6), fid);
        if (es[0]) {
          /* Fix total logo overlap: papan utama UNTAR di sisi depan (es[0]), lambang terpisah bersih di sisi samping (es[1])! */
          placeSignOnEdge(es[0], cx, cz, H - 3.2, Math.min(22, es[0].l * 0.42), 4.2, matUntarMainSign, 0.85);
        }
        if (es[1] && es[1].l >= 18) {
          placeSignOnEdge(es[1], cx, cz, H - 5.2, 7.6, 7.6, matUntarCrestPanel, 0.92);
        }
      }
    });
  };
  buildUntarTower('w518483241', 'skybox');   // Gedung M / Utama
  buildUntarTower('w518483242', 'skybox');   // Gedung I (muka S. Parman)
  buildUntarTower('w518483239', 'pediment'); // Gedung J & L (pediment klasik untar_2.jpg)
  buildUntarTower('w518483240', 'modern');   // Gedung P
  buildUntarTower('w518483234', 'modern');   // Gedung R

  /* Jembatan udara kampus UNTAR (Gedung M <-> P, M <-> J/L, I <-> M) + Plaza Kampus */
  {
    const putSkybridge = (x, z, yaw, len, y0) => {
      const fs = frame(x, z, yaw);
      LMK.put(matUntarTrav,  box(fs, 0, 0, y0, len, 0.65, 4.6), -1);
      LMK.put(matUntarBlueG, box(fs, 0, 0, y0 + 0.65, len, 3.2, 4.2), -1);
      LMK.put(matUntarTrav,  box(fs, 0, 0, y0 + 3.85, len, 0.55, 4.8), -1);
    };
    putSkybridge(-4177.0, -1602.0, Math.PI * 0.5, 18.0, 14.0);
    putSkybridge(-4177.0, -1602.0, Math.PI * 0.5, 18.0, 28.0);
    putSkybridge(-4120.5, -1622.0, 0.0,           22.0, 18.0);
    putSkybridge(-4224.0, -1604.0, 0.0,           14.0, 16.0);
    /* Plaza mahasiswa UNTAR dengan tiang bendera, palem, & bangku */
    const fUPlaza = frame(-4155.0, -1602.0, 0);
    LMK.put(matPlazaStone, box(fUPlaza, 0, 0, 0.06, 36.0, 0.14, 15.0), -1);
    LMK.put(spireM, cyl(-4155.0, -1602.0, 0.2, 13.5, 0.14, 0.07, 8), -1);
    LMK.put(spbuRed, box(fUPlaza, 1.3, 0, 12.1, 2.6, 0.9, 0.08), -1);
    LMK.put(matWhiteClean, box(fUPlaza, 1.3, 0, 11.2, 2.6, 0.9, 0.08), -1);
    for (const ux of [-13, -6, 6, 13]) {
      putPalm(-4155 + ux, -1596.5, 0.2, 8.0, 2.3);
      putBench(-4155 + ux, -1606.0, 0, 0.2);
    }
  }

  /* ============================================================================
     6. GRAND TROPIC SUITES HOTEL (w121716554, 88 m) — 1:1 FOTO (grand_tropic.jpg & grand_tropic_pool.jpg):
        - Menara kembar putih murni bertingkat (88 m & 76 m) berprofil oktagonal
        - Teras sky-garden kantilever tiap 3 lantai berlis merah marun + kolom abu + palem tropis rimbun!
        - Pergola atap baja putih miring + kolam renang laguna resort toska di podium + papan emas GRAND TROPIC!
     ============================================================================ */
  addDet('w121716554', ({ r, fid, ring, scaleR, cx, cz }) => {
    const H = r.h || 88;
    /* Podium resort tropis berlapis batu & taman */
    LMK.put(matAndesite,   ext([scaleR(ring, 1.03)], 0, 4.5), fid);
    LMK.put(matWhiteClean, ext([scaleR(ring, 1.01)], 4.5, 10.5), fid);
    LMK.put(matGtRedRim,   ext([scaleR(ring, 1.025)], 10.1, 10.8), fid);

    /* Helper menara oktagonal putih Grand Tropic + teras sky-garden kantilever berlis merah + palem! */
    const buildGtTower = (tx, tz, rad, topY, yaw) => {
      const ft = frame(tx, tz, yaw);
      LMK.put(matWhiteClean, cyl(tx, tz, 10.5, topY - 10.5, rad, rad, 8), fid);
      /* Core lift abu vertikal menonjol */
      LMK.put(matRoxySqLouver, box(ft, 0, rad * 0.72, 10.5, 5.2, topY - 8.5, 4.6), fid);
      /* Pita jendela hunian gelap tiap lantai */
      for (let y = 13.0; y < topY - 2.0; y += 3.2) {
        LMK.put(matDarkCharc, cyl(tx, tz, y, 1.45, rad + 0.16, rad + 0.16, 8), fid);
      }
      /* Teras sky-garden kantilever putih berlis merah-marun & penuh palem tropis setiap 3 lantai! */
      for (let tier = 0; tier < 6; tier++) {
        const ty = 16.0 + tier * 10.8;
        if (ty + 4 > topY) break;
        for (let c = 0; c < 4; c++) {
          const a = yaw + (c * 0.5 + (tier % 2) * 0.25) * Math.PI;
          const bx = tx + Math.cos(a) * (rad + 2.4), bz = tz + Math.sin(a) * (rad + 2.4);
          const fc = frame(bx, bz, a);
          LMK.put(matWhiteClean, box(fc, 0, 0, ty, 6.2, 0.95, 7.2), fid);
          LMK.put(matGtRedRim,   box(fc, 0, 0, ty - 0.35, 6.45, 0.42, 7.45), fid);
          LMK.put(w1Green,       box(fc, 0.4, 0, ty + 0.95, 4.6, 0.95, 5.6), fid);
          /* Kolom penopang abu & palem tropis rimbun di dalam sky-garden */
          LMK.put(matRoxySqLouver, cyl(bx + Math.cos(a) * 1.8, bz + Math.sin(a) * 1.8, ty + 0.9, 9.6, 0.38, 0.38, 6), fid);
          putPalm(bx, bz, ty + 1.4, 4.8, 2.05, fid);
          LMK.put(lbGlow, box(fc, -1.2, 0, ty + 1.2, 0.6, 0.35, 2.4), fid);
        }
      }
      /* Mahkota Pergola Baja Putih Miring di Atap */
      LMK.put(matWhiteClean, cyl(tx, tz, topY, 1.4, rad + 0.8, rad + 0.8, 8), fid);
      LMK.put(matGtRedRim,   cyl(tx, tz, topY + 1.4, 0.45, rad + 0.95, rad + 0.95, 8), fid);
      for (let k = 0; k < 4; k++) {
        const fk = frame(tx, tz, yaw + (k / 4) * Math.PI);
        LMK.put(matWhiteClean, box(fk, 0, 0, topY + 3.2, rad * 1.9, 0.42, 0.55), fid);
      }
      LMK.put(matAndesite, cyl(tx, tz, topY + 1.8, 3.2, rad * 0.45, rad * 0.35, 8), fid);
    };

    /* Menara Kembar Grand Tropic tepat di atas footprint 50x50 m */
    buildGtTower(cx - 10.5, cz - 9.5, 13.8, H,      0.22);
    buildGtTower(cx + 11.5, cz + 9.5, 12.6, H - 11, 0.22);

    /* Kolam Renang Laguna Resort Toska di dek podium (w1Pool bangga di atas coping putih!) */
    const fPool = frame(cx + 10.0, cz - 12.0, 0.22);
    LMK.put(matWhiteClean, box(fPool, 0, 0, 10.5, 16.5, 0.55, 11.5), fid);
    LMK.put(w1Pool,        box(fPool, 0, 0, 10.85, 14.5, 0.45, 9.5), fid);
    putPalm(cx + 18.0, cz - 16.0, 10.6, 6.2, 2.1, fid);
    putPalm(cx + 2.0,  cz - 17.5, 10.6, 5.8, 2.0, fid);

    /* Papan Emas Ikonik GRAND TROPIC Suites' Hotel menghadap Jl. S. Parman! */
    const matGtSign = mkArchSign(768, 256, 'grandTropicSign', (c, w, h) => {
      c.fillStyle = '#1b1410'; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#fbbf24'; c.lineWidth = 10; c.strokeRect(10, 10, w - 20, h - 20);
      c.fillStyle = '#fde047'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = '900 88px Georgia, serif'; c.fillText('GRAND TROPIC', w * 0.5, h * 0.40);
      c.fillStyle = '#fef08a'; c.font = '700 44px sans-serif'; c.fillText("Suites' Hotel", w * 0.5, h * 0.76);
    }, 'vec3(1.0, 0.88, 0.42)', 1.95);
    const fGtPyl = frame(cx + 27.5, cz + 2.0, Math.PI * 0.5);
    LMK.put(matDarkCharc, box(fGtPyl, 0, 0, 0, 1.4, 9.2, 1.4), -1);
    putArchSign(matGtSign, 10.5, 3.6, fGtPyl, 0, -0.85, 7.6, Math.PI);
    putArchSign(matGtSign, 10.5, 3.6, fGtPyl, 0,  0.85, 7.6, 0);
  });

  /* ============================================================================
     7. HALTE TRANSJAKARTA GROGOL REFORMASI (w1284871161) — SPLIT TWIN PLATFORMS:
        - Dipecah jadi 2 peron permukaan terpisah (Peron Barat di atas dek beton Kali Sekretaris & Peron Timur sisi Trisakti/UNTAR)
        - NOL dinding/papan melintang memotong 4 dek Tol Dalam Kota!
        - JPO transfer (w762956782, y = 5.1 m) melintas rapi di kolong 4 viaduk tol (+10.8 m)
        - Papan nama FrontSide-only di lis atap masing-masing peron + totem JakLingko, planter, & bangku!
     ============================================================================ */
  addDet('w1284871161', ({ r, fid }) => {
    const matGrogolSign = mkArchSign(1536, 224, 'halteGrogolRefSign', (c, w, h) => {
      c.fillStyle = '#181c22'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#0ea5e9'; c.beginPath(); c.arc(96, h * 0.5, 58, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#ffffff'; c.font = '800 30px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('Jak', 96, h * 0.40); c.fillText('Lingko', 96, h * 0.64);
      c.fillStyle = '#1d4ed8'; c.beginPath(); c.arc(230, h * 0.5, 58, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#ffffff'; c.font = '900 44px sans-serif'; c.fillText('9/20', 230, h * 0.52);
      c.textAlign = 'left'; c.font = '800 100px sans-serif';
      c.fillText('Grogol Reformasi', 325, h * 0.54);
    }, 'vec3(0.95, 0.98, 1.0)', 1.75);
    matGrogolSign.side = THREE.FrontSide;

    const buildPlatform = (cx, cz, ang, len, wid, overCanal) => {
      const fP = frame(cx, cz, ang);
      /* Dek pondasi beton bertulang (khusus Peron Barat menumpu di atas dek box-culvert Kali Sekretaris!) */
      if (overCanal) {
        LMK.put(matPlazaStone, box(fP, 0, 0, 0.16, len + 2.4, 0.54, wid + 2.0), fid);
        for (const uPier of [-len * 0.38, 0, len * 0.38]) {
          for (const sd of [-1, 1]) {
            LMK.put(matAndesite, box(fP, uPier, sd * (wid * 0.38), 0.0, 1.15, 0.72, 1.15), fid);
          }
        }
      } else {
        LMK.put(matPlazaStone, box(fP, 0, 0, 0.18, len + 3.2, 0.16, wid + 2.8), fid);
      }
      /* Badan peron revitalisasi TransJakarta (plinth arang + ACP krem-sage + kaca PSD + atap overhang datar y = 5.45 m!) */
      LMK.put(matBrtCharc,   box(fP, 0, 0, 0.68, len, 0.58, wid), fid);
      LMK.put(matBrtSage,    box(fP, 0, 0, 1.26, len - 0.15, 1.24, wid - 0.10), fid);
      LMK.put(w1SkyGlass,    box(fP, 0, 0, 2.50, len - 0.35, 1.88, wid - 0.28), fid);
      LMK.put(matBrtSage,    box(fP, 0, 0, 4.38, len + 0.35, 0.42, wid + 0.42), fid);
      LMK.put(matBrtCharc,   box(fP, 0, 0, 4.80, len + 1.10, 0.76, wid + 1.15), fid);
      LMK.put(matWhiteClean, box(fP, 0, 0, 5.56, len + 0.90, 0.18, wid + 0.95), fid);

      /* Pilar baja gelap, bumper dermaga bus kuning, & strip LED plafon di kedua sisi */
      const nBay = Math.max(4, Math.floor(len / 5.2));
      for (const sd of [-1, 1]) {
        const vWall = sd * (wid * 0.5 + 0.04);
        for (let k = 0; k <= nBay; k++) {
          const uP = -len * 0.48 + (k / nBay) * (len * 0.96);
          LMK.put(matBrtCharc, box(fP, uP, vWall, 1.20, 0.28, 3.62, 0.28), fid);
        }
        for (let uD = -len * 0.34; uD <= len * 0.34 + 0.1; uD += 7.2) {
          LMK.put(spbuYel, box(fP, uD, sd * (wid * 0.5 + 0.16), 1.32, 2.5, 0.24, 0.28), fid);
        }
        LMK.put(lbGlow, box(fP, 0, sd * (wid * 0.5 + 0.18), 4.74, len * 0.90, 0.16, 0.16), fid);
      }

      /* Papan nama "JakLingko · 9/20 · Grogol Reformasi" terpasang rata di lis atap luar (+v & -v), FrontSide-only! */
      const signW = Math.min(14.6, len * 0.50);
      const vSign = wid * 0.5 + 0.62;
      putArchSign(matGrogolSign, signW, 1.05, fP, 0,  vSign, 5.18, 0);
      putArchSign(matGrogolSign, signW, 1.05, fP, 0, -vSign, 5.18, Math.PI);

      /* Totem pylon JakLingko biru-sian + planter pot komuter di kedua ujung peron */
      for (const uEnd of [-len * 0.5 - 1.35, len * 0.5 + 1.35]) {
        const [tx, tz] = fP.P(uEnd, 0);
        LMK.put(matBrtCharc, box(fP, uEnd, 0, 0.24, 0.52, 3.65, 0.85), -1);
        LMK.put(spbuBlu,     box(fP, uEnd, 0, 2.65, 0.56, 1.15, 0.90), -1);
        LMK.put(lbGlow,      box(fP, uEnd, 0, 3.82, 0.42, 0.14, 0.72), -1);
        /* Pot planter beton + semak hijau di sisi luar totem */
        for (const sd of [-1, 1]) {
          const [px, pz] = fP.P(uEnd, sd * (wid * 0.36));
          LMK.put(matAndesite, box(fP, uEnd, sd * (wid * 0.36), 0.24, 1.15, 0.58, 1.15), -1);
          const gBush = new THREE.IcosahedronGeometry(0.68, 1); gBush.scale(1.1, 0.72, 1.1); gBush.translate(px, 1.08, pz);
          LMK.put(sd > 0 ? matLeafL : matLeafD, gBush, -1);
        }
        void tx; void tz;
      }

      /* 2 Bangku komuter rapi di sisi dalam peron terdaftar di WORLD_ANCHORS.seats */
      for (const uB of [-len * 0.24, len * 0.24]) {
        const [bx, bz] = fP.P(uB, 0);
        putBench(bx, bz, ang, 0.72, -1);
      }
      if (waHalte) waHalte.push({ x: cx, z: cz, r: len * 0.55 });
    };

    /* Peron Barat (di atas pertemuan Kali Grogol & Kali Sekretaris, sejajar sisi barat Tol Dalam Kota) */
    buildPlatform(-4395.0, -1811.6, 1.803, 29.8, 5.6, true);
    /* Peron Timur (sisi Trisakti / UNTAR, sejajar sisi timur Tol Dalam Kota) */
    buildPlatform(-4311.4, -1792.2, 1.791, 30.6, 7.2, false);

    /* Menara BTS Baja Tinggi di Sisi Barat Peron Barat (persis belakang halte di foto!) */
    const fBts = frame(-4401.5, -1822.5, 0);
    LMK.put(matRoxySqLouver, cyl(-4401.5, -1822.5, 0, 22.0, 0.82, 0.26, 6), -1);
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2;
      LMK.put(matWhiteClean, box(fBts, Math.cos(a) * 0.92, Math.sin(a) * 0.92, 19.2, 0.34, 2.4, 0.40), -1);
    }

    /* Elemen lingkungan pelengkap sudut Simpang Grogol (plaza pejalan kaki + pot tropis di setback sisi timur UNTAR/Trisakti agar nol zona kosong!) */
    const fCor = frame(-4296.0, -1795.0, 1.79);
    LMK.put(matPlazaStone, box(fCor, 0, 0, 0.22, 22.0, 0.14, 7.5), -1);
    for (const uPl of [-7.5, 0, 7.5]) {
      LMK.put(matAndesite, box(fCor, uPl, -2.4, 0.34, 3.2, 0.56, 1.5), -1);
      const [sx, sz] = fCor.P(uPl, -2.4);
      const gSh = new THREE.IcosahedronGeometry(0.95, 1); gSh.scale(1.45, 0.65, 0.85); gSh.translate(sx, 1.15, sz);
      LMK.put(uPl === 0 ? matLeafL : matLeafD, gSh, -1);
    }
    putBench(...fCor.P(-3.6, 1.2), 1.79, 0.34, -1);
    putBench(...fCor.P( 3.6, 1.2), 1.79, 0.34, -1);
    void r;
  });

  /* ============================================================================
     8. NOTABLE SURROUNDING NW LANDMARKS (Non-Generic, Photo-Accurate Detailing)
     ============================================================================ */

  /* A. Bank BNI 46 KC Kyai Tapa (w156926456, 24 m) — fasad kaca toska + pita korporat BNI + Galeri ATM & Pos Satpam! */
  addDet('w156926456', ({ r, fid, ring, scaleR, cx, cz }) => {
    const H = r.h || 24;
    LMK.put(matWhiteClean, ext([scaleR(ring, 1.012)], 0, 4.4), fid);
    LMK.put(matPullmanTeal, ext([scaleR(ring, 0.996)], 4.4, H - 1.6), fid);
    for (let y = 8.0; y < H - 2.0; y += 3.8) LMK.put(matWhiteClean, ext([scaleR(ring, 1.016)], y, y + 0.52), fid);
    LMK.put(matBniTeal,   hollowParapet(ring, H - 1.8, H + 0.85, 0.24, 1.25), fid);
    LMK.put(matBniOrange, hollowParapet(ring, H + 0.85, H + 1.48, 0.28, 0.85), fid);
    LMK.put(matDarkCharc, ext([safeInset(ring, 1.1)], H - 1.6, H - 0.25), fid);
    LMK.put(matAndesite,  ext([scaleR(ring, 0.46)], H - 0.25, H + 2.4), fid);
    const matBniSign = makeLabelSign('bniKyaiTapaSign', 'BNI  46', 'KC KYAI TAPA · GROGOL', '#005e6a', '#ffffff', '#f15a22', 768, 224);
    const allE = edges(ring, 10);
    const northE = allE.find(e => e.n[1] < -0.55) || longestEdges(ring, 14)[0];
    if (northE) {
      LMK.put(matBniTeal, box(northE.fr, northE.l * 0.5, -2.8, 4.2, 14.0, 0.72, 4.8), fid);
      placeSignOnEdge(northE, cx, cz, H - 0.1, 16.0, 3.4, matBniSign, 1.45);
    }
    /* Forecourt BNI 46 menghadap Utara ke Jl. Kyai Tapa: bilik Galeri ATM 24 Jam, Pos Satpam & Pylon BNI! */
    const fBniF = frame(cx, cz - 28.5, -0.068);
    LMK.put(matPlazaStone, box(fBniF, 0, 0, 0.04, 34.0, 0.10, 12.0), -1);
    /* Bilik ATM 24 Jam BNI sudut timur-laut */
    LMK.put(matWhiteClean, box(fBniF,  12.0, -3.2, 0.14, 3.4, 2.75, 2.4), -1);
    LMK.put(w1SkyGlass,    box(fBniF,  12.0, -4.42, 0.45, 2.6, 2.0, 0.14), -1);
    LMK.put(matBniTeal,    box(fBniF,  12.0, -3.3, 2.89, 3.6, 0.42, 2.7), -1);
    LMK.put(matBniOrange,  box(fBniF,  12.0, -3.3, 3.31, 3.65, 0.22, 2.75), -1);
    /* Pos Satpam + palang parkir barat-laut */
    LMK.put(matWhiteClean, box(fBniF, -12.5, -3.5, 0.14, 1.8, 2.35, 1.6), -1);
    LMK.put(matDarkCharc,  box(fBniF, -12.5, -3.5, 1.35, 1.86, 0.85, 1.66), -1);
    LMK.put(matBniTeal,    box(fBniF, -12.5, -3.5, 2.48, 2.3, 0.20, 2.1), -1);
    LMK.put(spbuYel,       box(fBniF, -9.2, -3.5, 0.95, 4.4, 0.10, 0.10), -1);
    /* Pylon Totem BNI 46 tepi jalan */
    LMK.put(matBniTeal,    box(fBniF,  15.5, -5.0, 0.14, 1.5, 5.6, 0.48), -1);
    LMK.put(matBniOrange,  box(fBniF,  15.5, -5.0, 5.74, 1.56, 0.72, 0.52), -1);
  });

  /* B. Apartemen Gloria / Menara Gloria (w156926483, 56 m) — menara residensial 16 lantai + podium Domino's Pizza (Overpass n6210486386)! */
  addDet('w156926483', ({ r, fid, ring, scaleR, cx, cz }) => {
    const H = r.h || 56;
    LMK.put(matAndesite,   ext([scaleR(ring, 1.015)], 0, 4.2), fid);
    LMK.put(matRoxySand,   ext([scaleR(ring, 0.992)], 4.2, H), fid);
    for (let y = 7.4; y < H - 1.5; y += 3.35) {
      LMK.put(w1SkyGlass,    ext([scaleR(ring, 1.000)], y, y + 1.75), fid);
      LMK.put(matWhiteClean, ext([scaleR(ring, 1.028)], y - 0.35, y + 0.22), fid);
    }
    LMK.put(matTerra,      ext([scaleR(ring, 1.036)], H - 0.5, H + 1.4), fid);
    LMK.put(matRoxySand,   ext([scaleR(ring, 0.65)],  H + 1.4, H + 4.4), fid);
    const matGloriaSign = makeLabelSign('apGloriaSign', 'APARTEMEN GLORIA', null, '#7c2d12', '#fef3c7', '#f59e0b', 768, 160);
    const esG = edges(ring, 14);
    const northG = esG.find(e => e.n[1] < -0.55) || longestEdges(ring, 14)[0];
    if (northG) placeSignOnEdge(northG, cx, cz, H - 1.2, 17.5, 2.9, matGloriaSign, 1.65);

    /* Ground-Floor Domino's Pizza Storefront & Delivery Bay menghadap Utara ke Jl. Kyai Tapa (VERIFIED Overpass n6210486386!) */
    const fDom = frame(cx - 2.0, cz - 21.8, -0.068);
    const matDomSign = makeLabelSign('gloriaDominosSign', "Domino's Pizza", 'DELIVERY · CARRYOUT · KYAI TAPA', '#006491', '#ffffff', '#e31837', 768, 192);
    LMK.put(matRoxyCobalt, box(fDom, -6.0, -0.4, 0.10, 12.6, 4.4, 2.2), fid);
    LMK.put(w1SkyGlass,    box(fDom, -6.0, -1.55, 0.35, 10.6, 2.75, 0.18), fid);
    LMK.put(spbuRed,       box(fDom, -6.0, -1.9, 3.25, 12.8, 0.24, 1.85), fid);
    putArchSign(matDomSign, 9.6, 1.65, fDom, -6.0, -1.68, 3.95, Math.PI);
    /* Lobby porte-cochere & pos satpam Apartemen Gloria di sisi timur */
    LMK.put(matAndesite,   box(fDom,  10.5, -2.5, 4.2, 11.5, 0.55, 5.2), fid);
    for (const sx of [6.0, 15.0]) LMK.put(matWhiteClean, cyl(...fDom.P(sx, -4.6), 0.10, 4.15, 0.34, 0.34, 8), fid);
    LMK.put(matWhiteClean, box(fDom,  18.2, -5.2, 0.10, 1.7, 2.3, 1.5), -1);
    LMK.put(matDarkCharc,  box(fDom,  18.2, -5.2, 1.25, 1.76, 0.82, 1.56), -1);
  });

  /* C. Balai Besar PPEI · Kementerian Perdagangan RI (w156926466 38 m + w156926462 15 m auditorium) */
  addDet('w156926466', ({ r, fid, ring, scaleR, cx, cz }) => {
    const H = r.h || 38;
    LMK.put(matAndesite,   ext([scaleR(ring, 1.015)], 0, 3.8), fid);
    LMK.put(matUntarBlueG, ext([scaleR(ring, 0.996)], 3.8, H - 1.4), fid);
    for (let y = 7.4; y < H - 1.4; y += 3.6) LMK.put(matUntarTrav, ext([scaleR(ring, 1.018)], y, y + 0.58), fid);
    for (const e of edges(ring, 12)) {
      const nF = Math.max(3, Math.floor(e.l / 5.5));
      for (let k = 0; k <= nF; k++) LMK.put(matWhiteClean, box(e.fr, (k / nF) * e.l, -0.45, 3.8, 0.62, H - 4.2, 0.85), fid);
    }
    LMK.put(matRoxyCobalt, hollowParapet(ring, H - 1.4, H + 1.2, 0.25, 1.4), fid);
    LMK.put(goldM,         hollowParapet(ring, H + 1.15, H + 1.65, 0.28, 0.85), fid);
    LMK.put(matDarkCharc,  ext([safeInset(ring, 1.15)], H - 1.4, H - 0.35), fid);
    const matPpeiSign = makeLabelSign('ppeiKemendagSign', 'PPEI · KEMENDAG RI', 'BALAI BESAR PELATIHAN EKSPOR', '#13315c', '#ffffff', '#eab308');
    const es = longestEdges(ring, 14);
    if (es[0]) placeSignOnEdge(es[0], cx, cz, H - 0.5, 20.0, 3.8, matPpeiSign, 1.35);
  });
  addDet('w156926462', ({ r, fid, ring, scaleR }) => {
    const H = r.h || 15;
    LMK.put(matUntarTrav,  ext([scaleR(ring, 0.994)], 0, H), fid);
    for (const y of [4.2, 8.8]) LMK.put(w1SkyGlass, ext([scaleR(ring, 1.004)], y, y + 2.4), fid);
    LMK.put(matRoxyCobalt, hollowParapet(ring, H - 0.4, H + 0.85, 0.22, 1.2), fid);
    LMK.put(matTerra,      polyLimasan(scaleR(ring, 1.03), H + 0.75, 4.2, 0.35, 6.0, 4), fid);
  });

  /* D. Kantor Dukcapil Provinsi DKI Jakarta (w518483317, 24 m) */
  addDet('w518483317', ({ r, fid, ring, scaleR, cx, cz }) => {
    const H = r.h || 24;
    LMK.put(matAndesite,   ext([scaleR(ring, 1.014)], 0, 2.2), fid);
    LMK.put(matWhiteClean, ext([scaleR(ring, 0.995)], 2.2, H), fid);
    for (let y = 5.4; y < H - 1.2; y += 3.6) {
      LMK.put(w1SkyGlass,    ext([scaleR(ring, 1.004)], y, y + 1.8), fid);
      LMK.put(matRoxySqLouver,ext([scaleR(ring, 1.026)], y + 1.8, y + 2.25), fid);
    }
    LMK.put(matRoxyCobalt, hollowParapet(ring, H - 0.5, H + 1.15, 0.22, 1.35), fid);
    LMK.put(matDarkCharc,  ext([safeInset(ring, 1.1)], H - 0.6, H + 0.15), fid);
    const matDukSign = makeLabelSign('dukcapilDkiSign', 'DUKCAPIL DKI JAKARTA', 'DINAS KEPENDUDUKAN & PENCATATAN SIPIL', '#1e3a8a', '#ffffff', '#f97316');
    const es = longestEdges(ring, 14);
    if (es[0]) {
      LMK.put(matWhiteClean, box(es[0].fr, es[0].l * 0.5, -3.2, 4.4, 16.0, 0.8, 5.2), fid);
      placeSignOnEdge(es[0], cx, cz, H - 0.2, 20.0, 3.6, matDukSign, 1.35);
    }
  });

  /* E. Masjid Al-Muhtadin Tomang (w162934217, 15 m) — kubah hijau zamrud beriga + bulan sabit emas + menara azan! */
  addDet('w162934217', ({ r, fid, ring, scaleR, cx, cz }) => {
    const H = r.h || 12.5;
    LMK.put(matAndesite,   ext([scaleR(ring, 1.012)], 0, 1.2), fid);
    LMK.put(matWhiteClean, ext([scaleR(ring, 0.992)], 1.2, H), fid);
    for (const y of [2.6, 7.2]) LMK.put(w1SkyGlass, ext([scaleR(ring, 1.002)], y, y + 2.6), fid);
    LMK.put(matSwEmerald,  hollowParapet(ring, H - 0.6, H + 0.72, 0.20, 1.15), fid);
    LMK.put(goldM,         hollowParapet(ring, H + 0.70, H + 1.02, 0.22, 0.65), fid);
    LMK.put(matWhiteClean, ext([safeInset(ring, 0.95)], H - 0.4, H + 0.12), fid);
    /* Kubah hijau zamrud bertingkat & kubah kecil sudut + ujung bulan sabit emas */
    LMK.put(matWhiteClean, cyl(cx, cz, H + 0.6, 2.2, 11.2, 11.2, 16), fid);
    LMK.put(matSwEmerald,  cyl(cx, cz, H + 2.8, 3.2, 10.6, 8.2, 16), fid);
    LMK.put(matSwEmerald,  cyl(cx, cz, H + 6.0, 2.6, 8.2, 3.8, 16), fid);
    LMK.put(matSwEmerald,  cyl(cx, cz, H + 8.6, 1.5, 3.8, 0.6, 14), fid);
    LMK.put(goldM,         cyl(cx, cz, H + 10.0, 2.6, 0.22, 0.08, 8), fid);
    /* Menara Azan Putih-Hijau Ramping di Sudut Utara-Timur */
    const mx = cx + 16.5, mz = cz - 15.5;
    LMK.put(matWhiteClean, cyl(mx, mz, 0, 24.0, 1.9, 1.45, 8), fid);
    LMK.put(matSwEmerald,  cyl(mx, mz, 21.5, 1.0, 2.35, 2.35, 8), fid);
    LMK.put(matSwEmerald,  cyl(mx, mz, 24.0, 3.2, 1.45, 0.25, 8), fid);
    LMK.put(goldM,         cyl(mx, mz, 27.2, 2.0, 0.14, 0.06, 6), fid);
  });

  /* F. Stasiun Pompa Cideng Banjir Kanal Barat (w492512050, 11 m) — rumah pompa SDA biru-putih + bak intake pintu air! */
  addDet('w492512050', ({ r, fid, ring, scaleR, cx, cz }) => {
    const H = r.h || 11.0;
    LMK.put(matAndesite,   ext([scaleR(ring, 1.015)], 0, 1.6), fid);
    LMK.put(matWhiteClean, ext([scaleR(ring, 0.994)], 1.6, H), fid);
    LMK.put(matSdaBlue,    ext([scaleR(ring, 1.012)], 1.6, 3.2), fid);
    LMK.put(matSdaBlue,    ext([scaleR(ring, 1.028)], H - 1.2, H + 0.8), fid);
    /* Atap monitor ventilasi industri + cerobong genset + rel gantry crane kuning */
    LMK.put(matCoolGrey,   ext([scaleR(ring, 0.78)], H + 0.8, H + 2.6), fid);
    LMK.put(matSdaBlue,    ext([scaleR(ring, 0.54)], H + 2.6, H + 4.1), fid);
    LMK.put(matDarkCharc,  cyl(cx + 8.0, cz + 12.0, H + 0.8, 5.2, 0.65, 0.55, 8), fid);
    LMK.put(matDarkCharc,  cyl(cx + 4.0, cz + 15.0, H + 0.8, 5.2, 0.65, 0.55, 8), fid);
    /* Bak Intake & 4 Pintu Air Baja Biru + Gantry Kuning di tepi Banjir Kanal Barat */
    const es = longestEdges(ring, 14);
    if (es[0]) {
      const e0 = es[0];
      LMK.put(matAndesite, box(e0.fr, e0.l * 0.5, -5.2, 0.0, e0.l * 0.72, 1.4, 8.2), fid);
      LMK.put(w1Pool,      box(e0.fr, e0.l * 0.5, -5.2, 1.15, e0.l * 0.66, 0.45, 6.8), fid);
      LMK.put(spbuYel,     box(e0.fr, e0.l * 0.5, -5.2, 5.4, e0.l * 0.68, 0.65, 0.85), fid);
      for (const frac of [0.22, 0.40, 0.60, 0.78]) {
        LMK.put(matSdaBlue, box(e0.fr, e0.l * frac, -1.6, 1.4, 2.6, 3.8, 0.9), fid);
        LMK.put(spbuYel,    box(e0.fr, e0.l * frac, -5.2, 1.4, 0.55, 4.2, 0.55), fid);
      }
      const matSdaSign = makeLabelSign('pompaCidengSign', 'STASIUN POMPA CIDENG', 'DINAS SUMBER DAYA AIR · DKI JAKARTA', '#0c4a6e', '#ffffff', '#facc15');
      placeSignOnEdge(e0, cx, cz, H - 0.3, 22.0, 3.2, matSdaSign, 1.3);
    }
  });

  /* G. SMA Negeri 25 Jakarta (w492106148, 14 m) — sekolah negeri 3-4 lantai krem-putih + atap genteng terakota! */
  addDet('w492106148', ({ r, fid, ring, scaleR, cx, cz }) => {
    const H = r.h || 14;
    LMK.put(matAndesite,   ext([scaleR(ring, 1.008)], 0, 0.9), fid);
    LMK.put(matRoxySand,   ext([scaleR(ring, 0.992)], 0.9, H), fid);
    for (let y = 3.2; y < H - 1.2; y += 3.5) {
      LMK.put(w1SkyGlass,    ext([scaleR(ring, 1.002)], y, y + 1.65), fid);
      LMK.put(matWhiteClean, ext([scaleR(ring, 1.022)], y - 0.35, y + 0.18), fid);
    }
    LMK.put(matTerra,      ext([scaleR(ring, 1.045)], H, H + 1.2), fid);
    LMK.put(matTerra,      ext([scaleR(ring, 0.82)],  H + 1.2, H + 3.0), fid);
    LMK.put(matTerra,      ext([scaleR(ring, 0.52)],  H + 3.0, H + 4.4), fid);
    const matSma25Sign = makeLabelSign('sman25Sign', 'SMA NEGERI 25 JAKARTA', 'JL. A.M. SANGAJI · PETOJO UTARA', '#1e3a8a', '#ffffff', '#f59e0b');
    const es = longestEdges(ring, 14);
    if (es[0]) placeSignOnEdge(es[0], cx, cz, H - 0.6, 18.0, 2.8, matSma25Sign, 1.25);
  });

  /* H. Gereja HKBP Petojo / Grogol (w518483332, 12 m) — atap pelana terakota + menara lonceng salib emas! */
  addDet('w518483332', ({ r, fid, ring, scaleR, cx, cz }) => {
    const H = r.h || 12;
    LMK.put(matAndesite,   ext([scaleR(ring, 1.01)], 0, 1.0), fid);
    LMK.put(matWhiteClean, ext([scaleR(ring, 0.992)], 1.0, H), fid);
    LMK.put(w1SkyGlass,    ext([scaleR(ring, 1.002)], 3.2, H - 2.0), fid);
    LMK.put(matTerra,      ext([scaleR(ring, 1.045)], H, H + 1.4), fid);
    LMK.put(matTerra,      ext([scaleR(ring, 0.72)],  H + 1.4, H + 3.8), fid);
    LMK.put(matTerra,      ext([scaleR(ring, 0.36)],  H + 3.8, H + 5.8), fid);
    /* Menara salib putih di sisi depan utara */
    const tx = cx, tz = cz - 14.0;
    LMK.put(matWhiteClean, cyl(tx, tz, 0, 18.5, 2.2, 1.8, 4), fid);
    LMK.put(matTerra,      cyl(tx, tz, 18.5, 3.2, 2.1, 0.3, 4), fid);
    const fX = frame(tx, tz, 0);
    LMK.put(goldM, box(fX, 0, 0, 21.6, 0.38, 3.2, 0.38), fid);
    LMK.put(goldM, box(fX, 0, 0, 23.4, 1.85, 0.38, 0.38), fid);
  });

  /* ============================================================================
     9. SITE-SPECIFIC COMPLEX: TERMINAL BUS GROGOL (KT-2, VERIFIED grogol_wm_1.jpg)
        & BOULEVARD STREETSCAPE JL. KYAI TAPA (kt_wm_1.jpg & kt_wm_2.jpg)
     ============================================================================ */
  {
    /* A) TERMINAL BUS GROGOL (X = -3945..-3860, Z = -1935..-1905, 7m utara aspal Jl. Kyai Tapa!) */
    const fTerm = frame(-3903.0, -1920.0, -0.068);
    // Pelataran beton lapuk terminal + kanstin abu-abu
    LMK.put(matPlazaStone, box(fTerm, 0, 0, 0.04, 78.0, 0.12, 26.0), -1);
    LMK.put(matAndesite,   box(fTerm, 0, -12.6, 0.16, 78.0, 0.24, 0.55), -1);
    LMK.put(matAndesite,   box(fTerm, 0,  12.6, 0.16, 78.0, 0.24, 0.55), -1);

    const matTermSign = makeLabelSign('termGrogolSign', 'TERMINAL BUS GROGOL', 'AKAP JAWA TENGAH & TIMUR · TRANSJAKARTA · DAMRI', '#0e5a36', '#ffffff', '#f59e0b', 1024, 200);
    // Dua jalur peron bus AKAP + loket spandek merah + pagar pipa hijau (grogol_wm_1.jpg!)
    for (const [pu, pv, isMain] of [[-12.0, -5.5, true], [18.0, -5.5, false], [-4.0, 6.2, false]]) {
      LMK.put(matAndesite,     box(fTerm, pu, pv, 0.16, 26.0, 0.24, 4.2), -1);
      LMK.put(matRoxySqLouver, box(fTerm, pu, pv, 3.65, 27.2, 0.20, 5.2), -1);
      for (const cx0 of [-11.5, -4.0, 4.0, 11.5]) {
        LMK.put(matSwEmerald, cyl(...fTerm.P(pu + cx0, pv - 1.6), 0.40, 3.30, 0.10, 0.10, 6), -1);
        LMK.put(matSwEmerald, cyl(...fTerm.P(pu + cx0, pv + 1.6), 0.40, 3.20, 0.10, 0.10, 6), -1);
      }
      // Kios loket tiket AKAP berdinding spandek merah khas foto Terminal Grogol!
      LMK.put(matRoxyRed,   box(fTerm, pu - 8.2, pv - 0.3, 0.40, 6.4, 2.75, 2.4), -1);
      LMK.put(w1SkyGlass,   box(fTerm, pu - 8.2, pv + 0.94, 1.35, 4.2, 1.05, 0.12), -1);
      // Pagar pengaman pipa hijau & bangku penumpang
      LMK.put(matSwEmerald, box(fTerm, pu + 3.5, pv - 1.8, 0.95, 14.0, 0.10, 0.08), -1);
      putBench(...fTerm.P(pu + 2.5, pv + 0.3), -0.068, 0.40, -1);
      putBench(...fTerm.P(pu + 8.5, pv + 0.3), -0.068, 0.40, -1);
      if (isMain) {
        putArchSign(matTermSign, 16.5, 2.4, fTerm, pu, pv + 2.65, 4.25, 0);
        putArchSign(matTermSign, 16.5, 2.4, fTerm, pu, pv - 2.65, 4.25, Math.PI);
      }
    }
    // Pos Dishub Terminal Grogol sisi barat
    LMK.put(matWhiteClean, box(fTerm, -35.5, 5.2, 0.16, 4.2, 3.1, 3.6), -1);
    LMK.put(matRoxyCobalt, box(fTerm, -35.5, 5.2, 3.26, 4.8, 0.55, 4.2), -1);
    LMK.put(w1SkyGlass,    box(fTerm, -35.5, 7.02, 1.1, 3.0, 1.4, 0.14), -1);

    // 2 Unit Bus DAMRI / AKAP parkir di peron Terminal Grogol (livery putih-biru-kuning grogol_wm_1.jpg!)
    for (const [bu, bv] of [[-14.0, 0.4], [14.0, 0.4]]) {
      LMK.put(matWhiteClean, box(fTerm, bu, bv, 0.55, 10.6, 2.55, 2.45), -1);
      LMK.put(matDarkCharc,  box(fTerm, bu, bv, 1.65, 9.6, 1.05, 2.50), -1);
      LMK.put(matRoxyCobalt, box(fTerm, bu - 3.6, bv, 0.65, 2.2, 2.35, 2.49), -1);
      LMK.put(spbuYel,       box(fTerm, bu - 1.8, bv, 0.65, 1.4, 2.35, 2.49), -1);
      LMK.put(matWhiteClean, box(fTerm, bu, bv, 3.10, 4.8, 0.32, 1.55), -1); // unit AC atap bus
      for (const wx of [-3.2, 3.1]) for (const wz of [-1.18, 1.18]) {
        LMK.put(matDarkCharc, cyl(...fTerm.P(bu + wx, bv + wz), 0.16, 0.58, 0.46, 0.46, 8), -1);
      }
    }
    ctx.CUSTOM_NO_TREE_RECTS.push([-3942, -3864, -1933, -1907]);
    pushOccRect(-3903, -1920, 38.0, 12.5);

    /* B) BOULEVARD STREETSCAPE JL. KYAI TAPA (kt_wm_1.jpg & kt_wm_2.jpg):
          - Pagar trotoar baja putih (KT-1..KT-3 sisi luar trotoar)
          - Tiang utilitas beton PLN/Telkom + kotak trafo + kabel udara melengkung (KT-4..KT-5 sisi Utara)
          - Rambu hijau KHUSUS BUSWAY di tepi koridor TransJakarta Koridor 3/8/9! */
    const ktRoadZLocal = x => -1852 - (Math.max(0, Math.min(1, (x + 4395) / 1367)) * 94);

    // 1) Pagar trotoar putih (white steel footpath railings, kt_wm_1.jpg) sepanjang KT-1..KT-3
    const railSegs = [
      [-4280, -4220, 1], [-4145, -4035, 1], [-3965, -3865, 1], [-3735, -3610, 1],
      [-4275, -4035, -1], [-3740, -3540, -1],
    ];
    for (const [x0, x1, side] of railSegs) {
      const xm = (x0 + x1) * 0.5, len = x1 - x0;
      const zm = ktRoadZLocal(xm) + side * 19.2;
      const fR = frame(xm, zm, -0.068);
      LMK.put(matWhiteClean, box(fR, 0, 0, 0.88, len, 0.06, 0.06), -1);
      LMK.put(matWhiteClean, box(fR, 0, 0, 0.46, len, 0.05, 0.05), -1);
      for (let u = -len * 0.5; u <= len * 0.5; u += 4.5) {
        LMK.put(matWhiteClean, cyl(...fR.P(u, 0), 0.14, 0.82, 0.04, 0.04, 5), -1);
      }
    }

    // 2) Tiang kabel PLN/Telkom & kabel udara (KT-4..KT-5 sisi Utara, kt_wm_2.jpg!)
    const poleXs = [-3460, -3424, -3388, -3348, -3312, -3272, -3236, -3196, -3156, -3116, -3076];
    let prevPole = null;
    for (const px of poleXs) {
      const pz = ktRoadZLocal(px) - 20.4;
      if (pz < -1982.5) continue;
      const fP = frame(px, pz, -0.068);
      LMK.put(matCoolGrey,  cyl(px, pz, 0.10, 9.2, 0.12, 0.18, 6), -1);
      LMK.put(matDarkCharc, box(fP, 0, 0, 8.75, 0.14, 0.10, 1.55), -1);
      LMK.put(matDarkCharc, box(fP, 0, 0, 7.85, 0.12, 0.09, 1.25), -1);
      LMK.put(matRoxySand,  box(fP, 0, 0.24, 3.1, 0.44, 0.62, 0.32), -1); // kotak sambungan PLN krem
      if (prevPole) {
        const dx = px - prevPole[0], dz = pz - prevPole[1], dL = Math.hypot(dx, dz);
        const mx = (px + prevPole[0]) * 0.5, mz = (pz + prevPole[1]) * 0.5;
        const fW = frame(mx, mz, Math.atan2(dz, dx));
        // Bundel kabel udara hitam (kt_wm_2.jpg!)
        LMK.put(matDarkCharc, box(fW, 0, 0, 8.35, dL, 0.06, 0.06), -1);
        LMK.put(matDarkCharc, box(fW, 0, 0.35, 7.55, dL, 0.07, 0.07), -1);
      }
      prevPole = [px, pz];
    }

    // 3) Rambu Hijau KHUSUS BUSWAY (kt_wm_2.jpg) di 3 titik masuk lajur BRT Jl. Kyai Tapa
    const matBuswaySign = makeLabelSign('khususBuswaySign', 'KHUSUS', 'BUSWAY · KORIDOR 3/8/9', '#0b6e4f', '#ffffff', '#ffffff', 512, 224);
    for (const bx of [-4040, -3560, -3195]) {
      const bz = ktRoadZLocal(bx) - 18.6;
      const fS = frame(bx, bz, -0.068);
      LMK.put(matRoxySqLouver, cyl(bx, bz, 0.10, 5.4, 0.09, 0.11, 6), -1);
      LMK.put(matRoxySqLouver, box(fS, 0, 1.4, 5.2, 0.10, 0.10, 2.9), -1);
      LMK.put(matSwEmerald,    box(fS, 0, 2.3, 4.4, 0.12, 1.25, 2.2), -1);
      putArchSign(matBuswaySign, 2.1, 1.15, fS, 0.09, 2.3, 5.02, Math.PI * 0.5);
      putArchSign(matBuswaySign, 2.1, 1.15, fS, -0.09, 2.3, 5.02, -Math.PI * 0.5);
    }

    /* C) 360-DEGREE COMPLIMENTARY BUILDING GROUNDS, GARDENS, PARKING & PUBLIC PROPS ALONG JL. KYAI TAPA!
          Mengisi seluruh halaman/teras/samping gedung yang tadinya beton polos (Trisakti A, Aston Kartika,
          Apartemen Gloria, BNI 46, HKBP Petojo, FK Trisakti, RS Sumber Waras, Terminal Grogol, Roxy Square)
          dengan taman tropis, semak besar berlapis, bangku, kanopi parkir, mobil/motor parkir, lampu taman,
          tiang bendera, & pagar batas kawasan! */
    if (!window.__EXTRA_SHRUBS) window.__EXTRA_SHRUBS = [];
    ctx.state.EXTRA_TREES = ctx.state.EXTRA_TREES || [];
    const putKtBush = (x, z, sc = 1.6, hSc = 1.05, col = [0.17, 0.49, 0.19], y = 0.22) => {
      window.__EXTRA_SHRUBS.push([x, y, z, (x * 0.31 + z * 0.17) % 6.28, sc, hSc, sc * 0.94, col[0], col[1], col[2]]);
    };
    const putKtProtTree = (x, z, sp = 0, sc = 1.02) => {
      ctx.state.EXTRA_TREES.push([x, z, sp, sc, 0.85, 2]);
    };
    const putKtLampBollard = (x, z, y0 = 0.16) => {
      LMK.put(matDarkCharc, cyl(x, z, y0, 0.88, 0.09, 0.08, 6), -1);
      LMK.put(lbGlow,       cyl(x, z, y0 + 0.84, 0.16, 0.10, 0.10, 6), -1);
    };
    const putKtCar = (x, z, yaw, matBody, y0 = 0.16) => {
      const fc = frame(x, z, yaw);
      LMK.put(matBody,      box(fc, 0, 0, y0 + 0.26, 4.35, 0.72, 1.78), -1);
      LMK.put(matDarkCharc, box(fc, -0.18, 0, y0 + 0.96, 2.35, 0.56, 1.56), -1);
      for (const wx of [-1.35, 1.35]) for (const wz of [-0.88, 0.88]) {
        LMK.put(matDarkCharc, cyl(...fc.P(wx, wz), y0 + 0.02, 0.28, 0.30, 0.30, 6), -1);
      }
    };
    const putKtPlanter = (x, z, w, d, yaw = -0.068, wantPalm = false) => {
      const fp = frame(x, z, yaw);
      LMK.put(matAndesite, box(fp, 0, 0, 0.12, w, 0.48, d), -1);
      LMK.put(w1Green,     box(fp, 0, 0, 0.56, w - 0.36, 0.14, d - 0.36), -1);
      const nB = Math.max(2, Math.round(w / 2.2));
      for (let i = 0; i < nB; i++) {
        const u = -w * 0.38 + (nB === 1 ? 0 : (w * 0.76) * (i / (nB - 1)));
        const [bx, bz] = fp.P(u, 0);
        putKtBush(bx, bz, 1.45, 0.92, i % 3 === 0 ? [0.22, 0.54, 0.20] : [0.16, 0.46, 0.18], 0.58);
      }
      if (wantPalm) putPalm(x, z, 0.55, 7.6, 2.35);
    };
    const carMats = [matWhiteClean, matCoolGrey, matDarkCharc, matRoxyCobalt, matMaroon];

    /* 1) ASTON KARTIKA GROGOL (KT-2, -3906, -1815) & HALAMAN BARAT/DEPAN YANG TADINYA KOSONG:
          Taman bundar air mancur, pulau tanaman palem, semak tebal keliling, parkir tamu, bangku & lampu! */
    {
      // Pulau taman bundar + kolam air mancur di sisi depan-utara Aston (-3906, -1845)
      LMK.put(matAndesite, cyl(-3906, -1845, 0.10, 0.42, 7.6, 7.8, 18), -1);
      LMK.put(w1Pool,      cyl(-3906, -1845, 0.44, 0.18, 5.8, 5.8, 18), -1);
      LMK.put(matWhiteClean, cyl(-3906, -1845, 0.58, 1.35, 0.85, 0.35, 10), -1);
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        putKtBush(-3906 + Math.cos(a) * 6.8, -1845 + Math.sin(a) * 6.8, 1.55, 0.98, k % 2 ? [0.18, 0.52, 0.20] : [0.68, 0.22, 0.34], 0.42);
      }
      // Taman lanskap + parkir tamu di pelataran barat luas antara Trisakti & Aston (-3965..-3934, -1835..-1785)
      putKtPlanter(-3948, -1842, 20.0, 3.6, -0.068, true);
      putKtPlanter(-3948, -1798, 18.0, 3.6, -0.068, true);
      for (let k = 0; k < 5; k++) {
        const px = -3962 + k * 5.8;
        putKtCar(px, -1822, Math.PI * 0.5, carMats[k % carMats.length]);
        LMK.put(matWhiteClean, box(frame(px + 2.8, -1822, 0), 0, 0, 0.15, 0.12, 0.03, 5.2), -1);
        putKtLampBollard(px, -1836);
      }
      // Deretan semak besar + pohon pelindung + bangku membingkai kaki timur/selatan Aston
      for (let x = -3932; x <= -3878; x += 6.5) {
        putKtBush(x, -1800, 1.85, 1.25, [0.16, 0.47, 0.18]);
        putKtBush(x, -1830, 1.55, 0.98, [0.20, 0.54, 0.22]);
      }
      for (const [tx, tz, sp] of [[-3962, -1844, 0], [-3936, -1842, 6], [-3962, -1800, 1], [-3934, -1796, 3], [-3878, -1844, 3]]) {
        putKtProtTree(tx, tz, sp, 1.05);
      }
      putBench(-3918, -1842, 0, 0.18);
      putBench(-3894, -1842, 0, 0.18);
    }

    /* 2) KAMPUS A UNIVERSITAS TRISAKTI (KT-1, -4240..-3980, -1842..-1800):
          Pagar kompleks andesit+besi hitam, taman bulevar kampus, parkir mobil/motor, pergola & bangku mahasiswa! */
    {
      for (const [x0, x1] of [[-4245, -4175], [-4135, -4035]]) {
        const xm = (x0 + x1) * 0.5, len = x1 - x0;
        const zm = ktRoadZLocal(xm) + 24.5;
        const fFn = frame(xm, zm, -0.068);
        LMK.put(matAndesite,  box(fFn, 0, 0, 0.12, len, 0.72, 0.36), -1);
        LMK.put(matDarkCharc, box(fFn, 0, 0, 1.65, len, 0.08, 0.08), -1);
        for (let u = -len * 0.48; u <= len * 0.48; u += 4.2) {
          const [px, pz] = fFn.P(u, 0);
          LMK.put(matAndesite, box(fFn, u, 0, 0.12, 0.42, 1.78, 0.42), -1);
          putKtBush(px, pz + 2.2, 1.95, 1.35, [0.16, 0.48, 0.19]);
        }
      }
      // Taman mahasiswa & bangku di halaman depan Gedung S / T / C Trisakti
      for (const [gx, gz] of [[-4120, -1820], [-4072, -1822], [-4015, -1815]]) {
        putKtPlanter(gx, gz, 11.5, 3.2, -0.068, true);
        putBench(gx - 3.0, gz + 3.0, 0, 0.18);
        putBench(gx + 3.0, gz + 3.0, 0, 0.18);
        putKtLampBollard(gx - 5.5, gz - 2.0);
        putKtLampBollard(gx + 5.5, gz - 2.0);
      }
      for (const [tx, tz, sp] of [[-4145, -1824, 0], [-4095, -1826, 6], [-4038, -1828, 1], [-3996, -1822, 6]]) {
        putKtProtTree(tx, tz, sp, 1.08);
      }
    }

    /* 3) APARTEMEN GLORIA, BNI 46, PLAZA TOYOTA & HKBP PETOJO (KT-3, -3595..-3448):
          Planter perimeter keliling, semak lebat, parkir mobil tamu/nasabah, taman gereja & lampu taman! */
    {
      // Gloria front/side garden planters & guest parking bays
      putKtPlanter(-3582, -1868, 9.5, 2.4, -0.068, true);
      putKtPlanter(-3550, -1868, 9.5, 2.4, -0.068, true);
      for (let k = 0; k < 4; k++) putKtCar(-3579 + k * 4.8, -1874, 0, carMats[(k + 1) % carMats.length]);
      for (let z = -1860; z <= -1826; z += 7.5) {
        putKtBush(-3592, z, 1.55, 1.02, [0.18, 0.50, 0.20]);
        putKtBush(-3544, z, 1.55, 1.02, [0.16, 0.47, 0.18]);
      }
      // BNI 46 side/front landscaped hedges + customer parked cars + twin flagpoles
      putKtPlanter(-3524, -1878, 8.5, 2.2, -0.068, false);
      for (let k = 0; k < 4; k++) putKtCar(-3522 + k * 4.5, -1873, Math.PI * 0.5, carMats[(k + 2) % carMats.length]);
      for (const fx of [-3506, -3503]) {
        LMK.put(spireM, cyl(fx, -1876, 0.14, 8.2, 0.06, 0.04, 6), -1);
        LMK.put(fx === -3506 ? matBniOrange : spbuRed, box(frame(fx + 0.7, -1876, 0.2), 0, 0, 7.6, 1.35, 0.45, 0.05), -1);
      }
      // Plaza Toyota customer display/service cars in forecourt (-3485, -1868)
      putKtCar(-3488.5, -1867, Math.PI * 0.5, matWhiteClean);
      putKtCar(-3484.5, -1867, Math.PI * 0.5, matCoolGrey);
      putKtCar(-3481.0, -1867, Math.PI * 0.5, spbuRed);
      putKtLampBollard(-3490, -1872);
      putKtLampBollard(-3480, -1872);
      // HKBP Petojo landscaped church front yard, benches & lush bush hedge
      putKtPlanter(-3464, -1872, 16.0, 2.8, -0.068, true);
      putBench(-3470, -1868, 0, 0.18);
      putBench(-3456, -1868, 0, 0.18);
      putKtProtTree(-3474, -1874, 6, 0.96);
      putKtProtTree(-3452, -1874, 4, 0.96);
      // FK Trisakti Kampus B front sidewalk garden strip (-3426..-3356, -1874)
      putKtPlanter(-3392, -1874, 24.0, 2.8, -0.068, true);
      for (const [tx, tz, sp] of [[-3422, -1876, 6], [-3398, -1876, 3], [-3374, -1876, 11]]) putKtProtTree(tx, tz, sp, 1.04);
      putBench(-3404, -1870, 0, 0.18);
      putBench(-3382, -1870, 0, 0.18);
    }

    /* 4) RS SUMBER WARAS & FK TRISAKTI KAMPUS B (KT-4, -3340..-3220, -1905..-1852):
          Mengubah pelataran parkir krem super-kosong depan RS Sumber Waras menjadi taman rumah sakit rindang,
          pulau planter palem & semak besar, parkir mobil pengunjung + ambulans, kanopi tunggu & pagar! */
    {
      // Pulau taman hijau utama depan RS Sumber Waras (-3276, -1880)
      putKtPlanter(-3276, -1886, 28.0, 4.2, -0.068, true);
      putKtPlanter(-3242, -1890, 18.0, 3.6, -0.068, true);
      for (const [tx, tz, sp] of [
        [-3292, -1884, 0], [-3278, -1886, 3], [-3262, -1888, 6], [-3244, -1890, 3], [-3228, -1892, 4],
        [-3346, -1880, 3], [-3362, -1880, 6],
      ]) putKtProtTree(tx, tz, sp, 1.04);
      // Barisan mobil pengunjung + 1 unit ambulans putih-merah RS Sumber Waras di pelataran depan!
      for (let k = 0; k < 8; k++) {
        const px = -3290 + k * 5.2;
        const pz = -1872 - k * 0.35;
        putKtCar(px, pz, Math.PI * 0.5, k === 0 ? matWhiteClean : carMats[k % carMats.length]);
        LMK.put(matWhiteClean, box(frame(px + 2.5, pz, 0), 0, 0, 0.14, 0.10, 0.03, 5.0), -1);
      }
      // Kanopi selasar tunggu pasien & bangku teduh
      const fSwWait = frame(-3268, -1864, -0.068);
      LMK.put(matWhiteClean, box(fSwWait, 0, 0, 3.25, 18.0, 0.24, 3.8), -1);
      LMK.put(matSwEmerald,  box(fSwWait, 0, -1.85, 3.35, 18.2, 0.22, 0.18), -1);
      for (const du of [-7.8, 0, 7.8]) LMK.put(matSwYellow, cyl(...fSwWait.P(du, 0), 0.14, 3.15, 0.16, 0.16, 6), -1);
      putBench(-3273, -1864, 0, 0.18);
      putBench(-3263, -1864, 0, 0.18);
      // Pos jaga gerbang masuk RS Sumber Waras + lampu bollard
      LMK.put(matWhiteClean, box(frame(-3298, -1888, -0.068), 0, 0, 0.14, 2.2, 2.5, 2.0), -1);
      LMK.put(matSwEmerald,  box(frame(-3298, -1888, -0.068), 0, 0, 2.64, 2.7, 0.26, 2.5), -1);
      for (let bx = -3294; bx <= -3232; bx += 12) putKtLampBollard(bx, -1892);
      // Taman Penyembuhan Tengah RS Sumber Waras (mengisi pelataran krem kosong di tengah paviliun -3256..-3204, -1812..-1762!)
      const fSwG = frame(-3230, -1788, 0);
      LMK.put(matAndesite, cyl(-3230, -1788, 0.14, 0.28, 16.5, 16.2, 24), -1);
      LMK.put(w1Green,   cyl(-3230, -1788, 0.38, 0.12, 15.6, 15.6, 24), -1);
      LMK.put(stoneLM,     box(fSwG, 0, 0, 0.44, 34.0, 0.10, 2.8), -1);
      LMK.put(stoneLM,     box(fSwG, 0, 0, 0.44, 2.8, 0.10, 34.0), -1);
      // Gazebo teduh pasien di pusat taman
      LMK.put(matAndesite, cyl(-3230, -1788, 0.46, 0.24, 4.2, 4.0, 8), -1);
      LMK.put(matSwEmerald, cyl(-3230, -1788, 3.45, 1.35, 4.8, 0.4, 8), -1);
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        LMK.put(matWhiteClean, cyl(-3230 + Math.cos(a) * 3.4, -1788 + Math.sin(a) * 3.4, 0.68, 2.8, 0.14, 0.12, 6), -1);
        putKtProtTree(-3230 + Math.cos(a + 0.3) * 11.5, -1788 + Math.sin(a + 0.3) * 11.5, k % 2 === 0 ? 6 : 3, 1.06);
        putKtBush(-3230 + Math.cos(a) * 13.5, -1788 + Math.sin(a) * 13.5, 2.2, 1.45, [0.16, 0.49, 0.19]);
        putKtBush(-3230 + Math.cos(a + 0.5) * 9.0, -1788 + Math.sin(a + 0.5) * 9.0, 1.9, 1.25, [0.22, 0.54, 0.20]);
      }
      putBench(-3230, -1781, 0, 0.50);
      putBench(-3230, -1795, Math.PI, 0.50);
      for (const [bx, bz] of [[-3246, -1788], [-3214, -1788], [-3230, -1772], [-3230, -1804]]) putKtLampBollard(bx, bz, 0.42);
    }

    /* 5) SEMAK PENEDUH BESAR KELILING TERMINAL GROGOL, BUS APRON, ASTON SOUTH COURTYARD & ROXY SQUARE (KT-2 & KT-5) */
    {
      // Aston Kartika / Trisakti South Landscaped Garden Courtyard (-3954..-3898, -1794..-1748 — hilangkan pelataran krem kosong!)
      const fAstS = frame(-3926, -1771, 0);
      LMK.put(matAndesite, box(fAstS, 0, 0, 0.14, 34.0, 0.30, 26.0), -1);
      LMK.put(w1Green,   box(fAstS, 0, 0, 0.40, 32.4, 0.12, 24.4), -1);
      LMK.put(stoneLM,     box(fAstS, 0, 0, 0.46, 34.4, 0.08, 3.0), -1);
      LMK.put(stoneLM,     box(fAstS, 0, 0, 0.46, 3.0, 0.08, 26.4), -1);
      // Pergola taman teduh + bangku + lampu bollard
      LMK.put(matDarkCharc, box(fAstS, 0, 0, 3.35, 9.2, 0.22, 6.2), -1);
      for (const [du, dv] of [[-4.2, -2.7], [4.2, -2.7], [-4.2, 2.7], [4.2, 2.7]]) {
        LMK.put(matDarkCharc, cyl(...fAstS.P(du, dv), 0.50, 2.85, 0.14, 0.12, 6), -1);
      }
      putBench(-3926, -1768.5, 0, 0.52);
      putBench(-3926, -1773.5, Math.PI, 0.52);
      for (const [tx, tz, sp] of [
        [-3940, -1780, 3], [-3912, -1780, 6], [-3940, -1762, 6], [-3912, -1762, 3],
        [-3926, -1784, 11], [-3926, -1758, 11], [-3950, -1772, 3], [-3902, -1772, 6],
      ]) putKtProtTree(tx, tz, sp, 1.08);
      for (let bx = -3942; bx <= -3910; bx += 5.2) {
        putKtBush(bx, -1783, 2.1, 1.35, [0.16, 0.49, 0.19], 0.46);
        putKtBush(bx, -1759, 2.1, 1.35, [0.19, 0.53, 0.21], 0.46);
      }
      for (let k = 0; k < 5; k++) putKtCar(-3948, -1785 + k * 6.5, 0, carMats[k % carMats.length]);
      for (const [lx, lz] of [[-3942, -1771], [-3910, -1771], [-3926, -1783], [-3926, -1759]]) putKtLampBollard(lx, lz, 0.46);

      // Terminal Grogol Bus Boarding Apron & 4 Parked TransJakarta/City Buses (-4024..-3962, -1930..-1898!)
      const fTgCan = frame(-3992, -1918, -0.068);
      LMK.put(matAndesite,  box(fTgCan, 0, 0, 0.14, 42.0, 0.24, 5.2), -1);
      LMK.put(matWhiteClean, box(fTgCan, 0, 0, 4.45, 42.6, 0.34, 7.6), -1);
      LMK.put(spbuBlu,      box(fTgCan, 0, 3.65, 4.55, 42.8, 0.38, 0.26), -1);
      for (let du = -18; du <= 18; du += 9) LMK.put(matDarkCharc, cyl(...fTgCan.P(du, 0), 0.36, 4.10, 0.20, 0.18, 6), -1);
      for (let bu = -14; bu <= 14; bu += 9.5) {
        const [bx, bz] = fTgCan.P(bu, 6.2);
        const fBus = frame(bx, bz, -0.068 + 0.32);
        LMK.put(spbuBlu,      box(fBus, 0, 0, 0.42, 10.6, 1.35, 2.48), -1);
        LMK.put(matWhiteClean, box(fBus, 0, 0, 1.75, 10.5, 1.35, 2.44), -1);
        LMK.put(matDarkCharc, box(fBus, 0, 0, 1.80, 9.6, 0.92, 2.50), -1);
        LMK.put(matDarkCharc, box(fBus, 0, 0, 0.14, 9.8, 0.35, 2.32), -1);
      }
      for (let x = -4026; x <= -3962; x += 6.0) {
        putKtBush(x, -1932, 2.4, 1.65, [0.16, 0.48, 0.18]);
        if (Math.round(x) % 12 === 0) putKtProtTree(x, -1934, Math.round(x) % 24 === 0 ? 6 : 1, 1.12);
      }
      putBench(-4004, -1918, 0, 0.36);
      putBench(-3980, -1918, 0, 0.36);

      for (let x = -3944; x <= -3864; x += 6.5) {
        putKtBush(x, -1936, 2.25, 1.55, [0.16, 0.47, 0.18]);
      }
      for (let z = -1934; z <= -1908; z += 5.5) {
        putKtBush(-3946, z, 2.10, 1.42, [0.17, 0.50, 0.19]);
        putKtBush(-3860, z, 2.10, 1.42, [0.17, 0.50, 0.19]);
      }
      for (const [tx, tz, sp] of [[-3948, -1924, 1], [-3948, -1910, 0], [-3858, -1924, 1], [-3858, -1910, 6], [-3920, -1938, 0], [-3886, -1938, 1]]) {
        putKtProtTree(tx, tz, sp, 1.12);
      }
      // Semak & lampu bollard pengapit sisi timur & barat Roxy Square
      for (let z = -1908; z <= -1856; z += 7.5) {
        putKtBush(-3192, z, 2.15, 1.45, [0.18, 0.50, 0.20]);
        putKtBush(-3045, z, 2.15, 1.45, [0.18, 0.50, 0.20]);
      }
    }
  }

  void pushOccRect; void tileM; void matBpGrn; void matMaroon; void w1Bronze;
}
