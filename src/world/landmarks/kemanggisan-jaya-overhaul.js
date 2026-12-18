import * as THREE from 'three';
import { tubeBetween } from '../arch/tectonic-kernel.js';
import { put3DText } from './text-3d.js';

/**
 * Overhaul menyeluruh kawasan GANG & JALANAN KEMANGGISAN JAYA – JL. ARJUNA I A – JL. TAMAN ANGGREK
 * (selatan PT Pupuk Indonesia & Hotel Mega Anggrek, x = -4140..-3840, z = 50..345):
 * 1) Taman Segitiga Kemanggisan Jaya (pocket park berumput terbingkai batu & kanstin + cemara + bollard kuning-hitam!)
 * 2) 21 bangunan utama & parsel real-world (M2 Entertainment, Kemanggisan Jaya No. 6, Werhouse Jaga Citra Inti,
 *    Kabayan Kost 53 Jl. Arjuna I biru cerah, Laundry Ucup Bader, Kost 27 WSBR, Rumdi PM, PT Gonusa Prima,
 *    deret warung 69 Jl. Kemanggisan Jaya, & penyempurnaan area hijau utara parkir PT Pupuk Indonesia!)
 * 3) Ekosistem streetscape & props gang Jakarta lengkap: Gapura RT/RW, Portal palang hitam-putih + pos satpam,
 *    plang nama jalan hijau-putih DKI, tiang listrik PLN + kabel udara melendut + PJU gang hangat, polisi tidur,
 *    cermin cembung tikungan, gerobak merah bertenda, gerobak bakso biru/kayu, motor parkir, mobil bersarung perak,
 *    pot tanaman biru/terakota, tong sampah, kotak PLN, & traffic cones!
 *
 * ZERO new literal `patch()` keys, ZERO `Math.random()`.
 */
export function initKemanggisanJayaOverhaul(ctx, shared) {
  const { frame, ext, polyLimasan, safeInset, hollowParapet } = ctx.LK;
  const {
    LMK, addDet, archSolidPBR, box, centroid, cyl, edges, flatPoly, groundMat,
    matAndesite, matAplGlass, matCoolGrey, matDarkCharc, matTerra, matWhiteClean,
    mkGlowSignMat, scene, spbuBlu, spbuRed, spbuYel, subdividedFlatPoly, w1Green, w1SkyGlass,
  } = ctx;
  const {
    gg, rdById, matConcEmb, matGalvSteel, matMegaCream, matPusriDark,
    matRoofWeath, matShopRust, matTollGlow,
  } = shared;

  /* Material lokal (archSolidPBR bersama -> 0 shader key baru!) */
  const matRoyalBlue = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0x1d5fc4, roughness: 0.56, metalness: 0.06,
  }), 'kmjRoyBlu', { scale: 0.38, wetK: 0.22 });
  const matFenceGreen = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0x1f643e, roughness: 0.62, metalness: 0.14,
  }), 'kmjFncGrn', { scale: 0.36, wetK: 0.20 });
  const matOrangeWarm = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0xe66d20, roughness: 0.56, metalness: 0.06,
  }), 'kmjOrgWrm', { scale: 0.36, wetK: 0.22 });
  const matStoneClad = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0x6e6a62, roughness: 0.84, metalness: 0.04,
  }), 'kmjStnCld', { scale: 0.44, wetK: 0.28 });
  const matBougainPink = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0xd4487e, roughness: 0.78, metalness: 0.02,
  }), 'kmjBougPk', { scale: 0.48, wetK: 0.24 });

  const putPanel = (mat, px, py, pz, w, h, nx, nz, ro = 2) => {
    const g = new THREE.PlaneGeometry(w, h);
    g.rotateY(Math.atan2(nx, nz));
    g.translate(px, py, pz);
    const m = new THREE.Mesh(g, mat);
    m.renderOrder = ro;
    m.userData.staticFreeze = true;
    scene.add(m);
  };

  const pickEdgeDir = (ring, dirX, dirZ) => {
    const c0 = centroid(ring);
    let best = null, bestSc = -1e9;
    for (const e of edges(ring, 3.5)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      let nx = e.n[0], nz = e.n[1];
      if ((mx - c0[0]) * nx + (mz - c0[1]) * nz < 0) { nx = -nx; nz = -nz; }
      const sc = (nx * dirX + nz * dirZ) * 18 + Math.min(e.l, 26) * 0.3;
      if (sc > bestSc) {
        bestSc = sc;
        const fE = frame(e.a[0], e.a[1], Math.atan2(e.t[1], e.t[0]));
        const sOut = (fE.v[0] * nx + fE.v[1] * nz) >= 0 ? 1 : -1;
        best = { e, fE, sOut, nx, nz, mx, mz };
      }
    }
    return best;
  };

  /* Helper skuter/motor parkir khas gang Jakarta */
  const emitMotorbike = (mx, mz, ang, colMat) => {
    const fm = frame(mx, mz, ang);
    LMK.put(matDarkCharc, box(fm, -0.58, 0, 0.24, 0.52, 0.48, 0.14), -1); // Ban belakang
    LMK.put(matDarkCharc, box(fm,  0.58, 0, 0.24, 0.52, 0.48, 0.14), -1); // Ban depan
    LMK.put(colMat,       box(fm, -0.08, 0, 0.44, 1.32, 0.42, 0.44), -1); // Bodi skuter
    LMK.put(matDarkCharc, box(fm, -0.22, 0, 0.84, 0.72, 0.14, 0.36), -1); // Jok hitam
    LMK.put(colMat,       box(fm,  0.48, 0, 0.78, 0.26, 0.48, 0.38), -1); // Batok stang
    LMK.put(matGalvSteel, box(fm,  0.48, 0, 1.12, 0.10, 0.08, 0.68), -1); // Setang
  };

  /* Helper mobil parkir / mobil bersarung perak khas pinggir gang Jakarta */
  const emitGangCar = (cx, cz, ang, bodyMat, covered = false) => {
    const fc = frame(cx, cz, ang);
    LMK.put(covered ? matCoolGrey : bodyMat, box(fc, 0, 0, 0.40, 4.05, 0.66, 1.72), -1);
    LMK.put(covered ? matCoolGrey : matDarkCharc, box(fc, -0.15, 0, 1.02, 2.05, 0.48, 1.48), -1);
  };

  /* Helper plang nama jalan hijau-putih resmi DKI Jakarta */
  const emitStreetNameSign = (px, pz, ang, roadLabel, subLabel = 'KEL. KEMANGGISAN') => {
    if (ctx.roadNear?.(px, pz, -1, 0.45) || ctx.inBld?.(px, pz, 0.45)) return;
    LMK.put(matGalvSteel, cyl(px, pz, -0.12, 3.05, 0.045, 0.045, 6), -1);
    const fS = frame(px, pz, ang);
    LMK.put(matFenceGreen, box(fS, 0.55, 0, 2.52, 1.35, 0.48, 0.08), -1);
    const matPlang = mkGlowSignMat(512, 160, 'kmjPlang_' + roadLabel.replace(/[^A-Za-z0-9]/g, ''), (c, w, h) => {
      c.fillStyle = '#0f6a3e'; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#ffffff'; c.lineWidth = 8; c.strokeRect(8, 8, w - 16, h - 16);
      c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = '800 38px "Helvetica Neue", Arial, sans-serif';
      c.fillText(roadLabel, w * 0.5, h * 0.42);
      c.fillStyle = '#e6f5ea'; c.font = '700 22px "Helvetica Neue", Arial, sans-serif';
      c.fillText(subLabel, w * 0.5, h * 0.78);
    }, 0.14);
    for (const sd of [-1, 1]) {
      const [sx, sz] = fS.P(0.55, sd * 0.06);
      putPanel(matPlang, sx, 2.76, sz, 1.28, 0.42, fS.v[0] * sd, fS.v[1] * sd);
    }
  };

  /* ============================================================================
     1) TAMAN SEGITIGA KEMANGGISAN JAYA (VERIFIED Street View Apr 2025 step_235 & step_239!)
        Mengubah pulau segitiga abu-abu kosong di tengah jalan (selatan PT Pupuk Indonesia)
        menjadi taman RTH hijau berkanstin + teh-tehan + cemara + pohon teduh + bollard kuning-hitam!
     ============================================================================ */
  {
    const triPoly = [
      [-4074.0, 190.0],
      [-4058.5, 190.4],
      [-4029.5, 188.4],
      [-4012.8, 184.8],
      [-4017.6, 168.8],
    ];
    const matParkTurf = groundMat(1, { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -2 });
    const gTri = (subdividedFlatPoly || flatPoly)([triPoly], 0.12, -1);
    const aT = gTri.attributes.aRoad;
    if (aT) for (let i = 0; i < aT.count; i++) aT.setXYZ(i, 24, 1, 0);
    const mTri = new THREE.Mesh(gTri, matParkTurf);
    mTri.receiveShadow = true; mTri.castShadow = false; mTri.userData.staticFreeze = true;
    scene.add(mTri);

    /* Kanstin batu hitam-putih keliling pulau segitiga + bollard kuning-hitam di sisi selatan (persis step_239_shot_1!) */
    for (let i = 0; i < triPoly.length; i++) {
      const [ax, az] = triPoly[i], [bx, bz] = triPoly[(i + 1) % triPoly.length];
      const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz), ang = Math.atan2(dz, dx);
      const nSeg = Math.max(2, Math.floor(len / 1.5));
      for (let k = 0; k < nSeg; k++) {
        const t = (k + 0.5) / nSeg;
        const fK = frame(ax + dx * t, az + dz * t, ang);
        LMK.put((k & 1) === 0 ? matWhiteClean : matDarkCharc, box(fK, 0, 0, 0.04, len / nSeg + 0.02, 0.18, 0.24), -1);
      }
      /* Bollard silinder kuning-hitam di tepi selatan (segmen i = 0, 1, 2) */
      if (i <= 2) {
        const nBol = Math.max(2, Math.floor(len / 4.2));
        for (let k = 0; k < nBol; k++) {
          const t = (k + 0.5) / nBol;
          const bxP = ax + dx * t, bzP = az + dz * t;
          LMK.put(spbuYel,      cyl(bxP, bzP, 0.16, 0.58, 0.12, 0.11, 8), -1);
          LMK.put(matDarkCharc, cyl(bxP, bzP, 0.50, 0.14, 0.125, 0.125, 8), -1);
        }
      }
    }
    /* Bangku taman beton, jalan setapak batu, lampu taman globe, cemara di ujung timur, & pohon teduh! */
    LMK.put(gg.mats.matPedGranite, box(frame(-4034, 182, -0.20), 0, 0, 0.14, 20.0, 0.08, 2.2), -1);
    LMK.put(matWhiteClean, box(frame(-4034, 180.5, -0.20), 0, 0, 0.22, 2.2, 0.44, 0.62), -1);
    LMK.put(matWhiteClean, box(frame(-4044, 184.0, -0.15), 0, 0, 0.22, 2.2, 0.44, 0.62), -1);
    for (const [lx, lz] of [[-4024, 179], [-4040, 183], [-4056, 187]]) {
      LMK.put(matGalvSteel, cyl(lx, lz, 0.14, 2.9, 0.055, 0.045, 6), -1);
      LMK.put(matTollGlow,  new THREE.SphereGeometry(0.22, 8, 6).translate(lx, 3.12, lz), -1);
    }
    window.__EXTRA_SHRUBS = window.__EXTRA_SHRUBS || [];
    for (const [sx, sz, col] of [
      [-4020, 180, [0.18, 0.50, 0.16]], [-4028, 177, [0.78, 0.26, 0.34]], [-4036, 185, [0.18, 0.50, 0.16]],
      [-4046, 186, [0.84, 0.42, 0.20]], [-4055, 188, [0.18, 0.50, 0.16]], [-4064, 189, [0.76, 0.24, 0.38]],
    ]) {
      window.__EXTRA_SHRUBS.push([sx, 0.18, sz, 0.2, 1.8, 0.72, 1.4, col[0], col[1], col[2], 'shrubBloom']);
    }
    if (ctx.state) {
      ctx.state.EXTRA_TREES = ctx.state.EXTRA_TREES || [];
      for (const [tx, tz, sp, sc] of [
        [-4019, 177.5, 'glodokan',      0.94], // Cemara/glodokan tinggi di ujung timur pulau (persis step_235_shot_1!)
        [-4032, 180.5, 'ketapang_tier', 0.96],
        [-4048, 185.5, 'tabebuya',      0.90],
        [-4062, 188.5, 'ketapang_tier', 0.84],
        /* Pohon penyangga hijau rapi di sisi utara lapangan parkir PT Pupuk Indonesia (mengisi lahan hijau kosong!) */
        [-4016, 76, 'ketapang_tier', 0.92], [-4000, 72, 'tabebuya', 0.88], [-3982, 68, 'palem', 0.94],
        [-3968, 64, 'ketapang_tier', 0.90],
      ]) {
        ctx.state.EXTRA_TREES.push([tx, tz, sp, sc, 0.95, 4, 0.10]);
      }
    }
    /* Pagar keamanan hijau PT Pupuk Indonesia di tepi utara parkir & timur podium w1543953339 (persis step_229_shot_3!) */
    const pupukFencePts = [
      [-4026, 86], [-3982, 72], [-3962, 68],
    ];
    for (let i = 0; i < pupukFencePts.length - 1; i++) {
      const [ax, az] = pupukFencePts[i], [bx, bz] = pupukFencePts[i + 1];
      const len = Math.hypot(bx - ax, bz - az), ang = Math.atan2(bz - az, bx - ax);
      const fF = frame((ax + bx) * 0.5, (az + bz) * 0.5, ang);
      LMK.put(matConcEmb,    box(fF, 0, 0, -0.12, len, 0.55, 0.26), -1);
      LMK.put(matFenceGreen, box(fF, 0, 0,  0.42, len, 1.95, 0.08), -1);
    }
  }

  /* ============================================================================
     2) 21 BANGUNAN & PARSEL UTAMA KAWASAN KEMANGGISAN JAYA – ARJUNA I – TAMAN ANGGREK
     ============================================================================ */

  /* 2A) M2 ENTERTAINMENT (w500604169, 71 Jl. Kemanggisan Jaya — VERIFIED Apr 2025 step_229_shot_1!) */
  addDet('w500604169', ({ fid, ring }) => {
    const H = 8.4;
    LMK.put(matAndesite,  ext([ring], -0.15, 0.45), fid);
    LMK.put(matDarkCharc, ext([ring], 0.45, H), fid); // Dinding cat arang gelap khas M2 Entertainment!
    LMK.put(matCoolGrey,  ext([safeInset(ring, 0.9) || ring], H - 0.2, H + 0.14), fid);
    LMK.put(matDarkCharc, hollowParapet(ring, H - 0.25, H + 0.95, 0.14, 0.65), fid);
    const fr = pickEdgeDir(ring, -1, 0);
    if (fr) {
      const { e, fE, sOut, nx, nz } = fr;
      LMK.put(matAplGlass,   box(fE, e.l * 0.5, sOut * 0.06, 0.90, e.l - 2.0, 2.55, 0.14), fid);
      LMK.put(matAplGlass,   box(fE, e.l * 0.5, sOut * 0.06, 4.45, e.l - 2.0, 2.15, 0.14), fid);
      LMK.put(matWhiteClean, box(fE, e.l * 0.5, sOut * 0.72, 3.85, e.l + 0.2, 0.28, 1.45), fid); // Balkon + teras depan
      LMK.put(matDarkCharc,  box(fE, e.l * 0.5, sOut * 1.38, 4.12, e.l,       0.92, 0.08), fid); // Pagar balkon besi hitam
      const matM2 = mkGlowSignMat(512, 128, 'kmjM2Ent', (c, w, h) => {
        c.fillStyle = '#14171d'; c.fillRect(0, 0, w, h);
        c.strokeStyle = '#f2be1a'; c.lineWidth = 6; c.strokeRect(8, 8, w - 16, h - 16);
        c.fillStyle = '#f2be1a'; c.font = '900 44px "Helvetica Neue", Arial, sans-serif';
        c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText('M2 ENTERTAINMENT', w * 0.5, h * 0.52);
      }, 0.36);
      const [sx, sz] = fE.P(e.l * 0.5, sOut * 0.26);
      putPanel(matM2, sx, 7.25, sz, Math.min(e.l * 0.78, 7.2), 1.35, nx, nz);
    }
  });

  /* 2B) DERET WARUNG & RUKO 69 JL. KEMANGGISAN JAYA + SISI TIMUR PARKIR PT PUPUK INDONESIA
         (w500617443, w500617442, w500604368, w500604310, w500604249, w500604218, w500604191) */
  for (const [wid, H, wallM, roofM, awningM, label, bgHex, dirX, dirZ] of [
    ['w500617443', 6.2, matMegaCream, matShopRust,  spbuBlu,       'WARKOP & KOPI 69',  '#144a8a',  1,  0],
    ['w500617442', 6.4, matCoolGrey,  matShopRust,  matOrangeWarm, 'BENGKEL & PARKIR',  '#b83a22',  0,  1],
    ['w500604368', 9.2, matWhiteClean, matTerra,    spbuRed,       'WARTEG BAHARI',     '#c82824', -1,  0],
    ['w500604310', 7.2, matMegaCream, matRoofWeath, spbuBlu,       'FOTOCOPY & ATK',    '#1254a4', -1,  0],
    ['w500604249', 7.0, matCoolGrey,  matShopRust,  matFenceGreen, 'WARUNG NASI & ES',  '#1b6e42', -1,  0],
    ['w500604218', 7.4, matMegaCream, matTerra,     matOrangeWarm, 'CUCI MOTOR & BAN',  '#d46418', -1,  0],
    ['w500604191', 9.4, matWhiteClean, matDarkCharc, spbuBlu,      'KOST & KIOS 69B',   '#1a3a68', -1,  0],
  ]) {
    addDet(wid, ({ fid, ring }) => {
      LMK.put(matConcEmb, ext([ring], -0.15, 0.38), fid);
      LMK.put(wallM,      ext([ring], 0.38, H), fid);
      LMK.put(roofM,      polyLimasan(ring, H - 0.05, 2.0, 0.24), fid);
      const fr = pickEdgeDir(ring, dirX, dirZ);
      if (fr) {
        const { e, fE, sOut, nx, nz } = fr;
        LMK.put(matDarkCharc, box(fE, e.l * 0.5, sOut * 0.06, 0.38, e.l - 1.4, 2.65, 0.14), fid); // Rolling door / etalase
        LMK.put(awningM,      box(fE, e.l * 0.5, sOut * 0.85, 3.15, e.l - 0.4, 0.14, 1.75), fid); // Kanopi seng/terpal warung
        if (H >= 8.5) LMK.put(matAplGlass, box(fE, e.l * 0.5, sOut * 0.05, 4.6, e.l - 1.8, 1.85, 0.14), fid);
        const matSg = mkGlowSignMat(512, 128, 'kmjShop_' + wid, (c, w, h) => {
          c.fillStyle = bgHex; c.fillRect(0, 0, w, h);
          c.fillStyle = '#f8e6a0'; c.fillRect(0, h - 16, w, 16);
          c.fillStyle = '#ffffff'; c.font = '800 32px "Helvetica Neue", Arial, sans-serif';
          c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillText(label, w * 0.5, h * 0.46);
        }, 0.22);
        const [sx, sz] = fE.P(e.l * 0.5, sOut * 0.28);
        putPanel(matSg, sx, 4.15, sz, Math.min(e.l * 0.80, 6.2), 1.15, nx, nz);
      }
    });
  }

  /* 2C) JL. KEMANGGISAN JAYA NO. 6 (w500625386 — VERIFIED Apr 2025 step_235_shot_2!):
         Rumah/kantor 3F krem-terakota + gerbang besi tempa PUTIH + pos satpam krem sudut + tembok bougainvillea/air mata pengantin! */
  addDet('w500625386', ({ fid, ring }) => {
    const H = 10.2;
    LMK.put(matAndesite,  ext([ring], -0.15, 0.50), fid);
    LMK.put(matMegaCream, ext([ring], 0.50, H), fid);
    LMK.put(matTerra,     polyLimasan(ring, H - 0.06, 3.2, 0.36), fid);
    const fr = pickEdgeDir(ring, 0, -1);
    if (fr) {
      const { e, fE, sOut, nx, nz } = fr;
      for (const y of [1.2, 4.6, 7.6]) LMK.put(matAplGlass, box(fE, e.l * 0.5, sOut * 0.05, y, e.l - 2.6, 1.75, 0.14), fid);
      /* Tembok putih keliling + gerbang besi tempa putih + pos satpam krem sudut + tanaman rambat pink! */
      LMK.put(matWhiteClean,  box(fE, e.l * 0.5, sOut * 2.8, -0.15, e.l + 0.6, 2.25, 0.32), -1);
      LMK.put(matBougainPink, box(fE, e.l * 0.22, sOut * 3.05, 1.15, e.l * 0.32, 1.35, 0.42), -1); // Air mata pengantin pink!
      LMK.put(matMegaCream,   box(fE, e.l * 0.84, sOut * 2.4, -0.15, 2.8, 3.0, 2.6), -1); // Pos satpam sudut!
      LMK.put(matAplGlass,    box(fE, e.l * 0.84, sOut * 3.72, 1.15, 2.2, 1.15, 0.12), -1);
      const matNo6 = mkGlowSignMat(384, 128, 'kmjNo6Sign', (c, w, h) => {
        c.fillStyle = '#181a1e'; c.fillRect(0, 0, w, h);
        c.fillStyle = '#e86e1c'; c.fillRect(0, 0, w, 24);
        c.fillStyle = '#ffffff'; c.font = '800 32px "Helvetica Neue", Arial, sans-serif';
        c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText('KEMANGGISAN JAYA 6', w * 0.5, h * 0.62);
      }, 0.18);
      const [sx, sz] = fE.P(e.l * 0.62, sOut * 3.02);
      putPanel(matNo6, sx, 1.65, sz, 2.4, 0.82, nx, nz);
    }
  });

  /* 2D) WERHOUSE JAGA CITRA INTI (w500625353 & w500628178) + GANTANGAN ARJUNA (w500628160)
         + LAUNDRY UCUP BADER & KOST 27 WSBR (w500628167 & w500628156) — FULL 4-FACADE ARTICULATION (NOL dinding polos!) */
  for (const [wid, H, wallM, roofM, label, signBg] of [
    ['w500625353', 10.4, matMegaCream,  matShopRust,  'JAGA CITRA INTI',  '#283848'],
    ['w500628178', 10.8, matWhiteClean, matDarkCharc, 'WERHOUSE CITRA',   '#1c2c44'],
    ['w500628160',  8.2, matMegaCream,  matRoofWeath, 'GANTANGAN ARJUNA', '#1c6a40'],
    ['w500628167',  7.6, matWhiteClean, matTerra,     'LAUNDRY UCUP',     '#1462b0'],
    ['w500628156',  9.8, matMegaCream,  matTerra,     'KOST 27 WSBR',     '#b83824'],
  ]) {
    addDet(wid, ({ fid, ring }) => {
      const c0 = centroid(ring);
      LMK.put(matAndesite, ext([ring], -0.15, 0.45), fid);
      LMK.put(wallM,       ext([ring], 0.45, H), fid);
      LMK.put(roofM,       polyLimasan(ring, H - 0.05, 2.6, 0.28), fid);
      /* Artikulasi jendela, pita lantai, & pilaster di KE-4 sisi gedung (whole-assembly!) */
      for (const e of edges(ring, 5.5)) {
        const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
        let nx = e.n[0], nz = e.n[1];
        if ((mx - c0[0]) * nx + (mz - c0[1]) * nz < 0) { nx = -nx; nz = -nz; }
        const fE = frame(e.a[0], e.a[1], Math.atan2(e.t[1], e.t[0]));
        const sOut = (fE.v[0] * nx + fE.v[1] * nz) >= 0 ? 1 : -1;
        for (let y = 1.2; y < H - 1.2; y += 3.15) {
          LMK.put(matAplGlass,   box(fE, e.l * 0.5, sOut * 0.05, y, e.l - 2.2, 1.65, 0.14), fid);
          LMK.put(matWhiteClean, box(fE, e.l * 0.5, sOut * 0.18, y - 0.30, e.l + 0.12, 0.28, 0.34), fid);
        }
        const nP = Math.max(2, Math.floor(e.l / 5.2));
        for (let k = 0; k <= nP; k++) {
          LMK.put(matCoolGrey, box(fE, (k / nP) * e.l, sOut * 0.16, 0.45, 0.36, H - 0.5, 0.36), fid);
        }
      }
      const fr = pickEdgeDir(ring, 1, -0.4);
      if (fr) {
        const { e, fE, sOut, nx, nz } = fr;
        LMK.put(matGalvSteel, box(fE, e.l * 0.5, sOut * 0.95, 3.35, e.l * 0.65, 0.18, 1.85), fid);
        const matL = mkGlowSignMat(512, 128, 'kmjMid_' + wid, (c, w, h) => {
          c.fillStyle = signBg; c.fillRect(0, 0, w, h);
          c.fillStyle = '#ffffff'; c.font = '800 36px "Helvetica Neue", Arial, sans-serif';
          c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillText(label, w * 0.5, h * 0.52);
        }, 0.22);
        const [sx, sz] = fE.P(e.l * 0.5, sOut * 0.28);
        putPanel(matL, sx, 4.45, sz, Math.min(e.l * 0.72, 6.4), 1.15, nx, nz);
      }
    });
  }
  /* Isi pelataran terbuka antara Gantangan Arjuna / Kost 27 WSBR & Jl. Kemanggisan Jaya (-3955..-3940, z=185..228):
     tenda warung pecel lele/warkop, deretan motor & mobil parkir rapi, bak planter berkanstin, & pohon peneduh! */
  {
    const fYd = frame(-3947.5, 198.0, 1.32);
    LMK.put(matAndesite,   box(fYd, 0, 0, 0.04, 14.0, 0.26, 2.4), -1);
    LMK.put(w1Green,       box(fYd, 0, 0, 0.28, 13.0, 0.42, 1.8), -1);
    LMK.put(spbuBlu,       box(frame(-3953.5, 184.0, 1.32), 0, 0, 2.25, 5.4, 0.14, 3.4), -1); // Tenda biru warung kuliner!
    LMK.put(matGalvSteel,  cyl(-3955.8, 182.8, 0.04, 2.25, 0.04, 0.04, 6), -1);
    LMK.put(matGalvSteel,  cyl(-3951.2, 185.2, 0.04, 2.25, 0.04, 0.04, 6), -1);
    LMK.put(matOrangeWarm, box(frame(-3953.5, 184.0, 1.32), 0, 0, 0.72, 3.6, 0.10, 1.1), -1); // Meja warung
    for (let k = 0; k < 5; k++) {
      emitMotorbike(-3946.0 + k * 0.45, 206.0 + k * 2.4, 0.15, [spbuRed, matDarkCharc, spbuBlu, matWhiteClean, matOrangeWarm][k]);
    }
    emitGangCar(-3952.5, 212.5, 1.32, matWhiteClean, false);
    emitGangCar(-3949.0, 222.0, 1.32, matCoolGrey, true);
    if (ctx.state?.EXTRA_TREES) {
      ctx.state.EXTRA_TREES.push([-3949.5, 195.0, 'ketapang_tier', 0.86, 0.9, 4, 0.10]);
      ctx.state.EXTRA_TREES.push([-3945.5, 202.5, 'tabebuya',      0.82, 0.9, 4, 0.10]);
    }
  }

  /* 2E) 53 JL. ARJUNA I — KABAYAN KOST BIRU CERAH (w500617440) & KOST BATU ALAM (w500617439)
         (1:1 Street View step_243_shot_2.png!) */
  addDet('w500617440', ({ fid, ring }) => {
    const H = 7.8;
    LMK.put(matConcEmb,   ext([ring], -0.15, 0.40), fid);
    LMK.put(matRoyalBlue, ext([ring], 0.40, H), fid); // Cat biru royal cerah khas 53 Jl. Arjuna I!
    LMK.put(matCoolGrey,  ext([ring], H - 0.45, H + 0.25), fid);
    LMK.put(matTerra,     polyLimasan(ring, H + 0.15, 2.2, 0.26), fid);
    const fr = pickEdgeDir(ring, -1, 0);
    if (fr) {
      const { e, fE, sOut, nx, nz } = fr;
      LMK.put(matDarkCharc, box(fE, e.l * 0.5, sOut * 0.08, 0.40, e.l - 1.8, 2.6, 0.14), fid); // Carport + pagar geser hitam
      LMK.put(matCoolGrey,  box(fE, e.l * 0.5, sOut * 0.55, 3.65, e.l + 0.15, 0.28, 1.15), fid); // Balkon lantai 2
      LMK.put(matDarkCharc, box(fE, e.l * 0.5, sOut * 1.08, 3.92, e.l - 0.6, 0.90, 0.08), fid);
      LMK.put(matAplGlass,  box(fE, e.l * 0.5, sOut * 0.05, 4.15, e.l - 2.0, 1.95, 0.14), fid);
      const [kx, kz] = fE.P(e.l * 0.5, sOut * 0.30);
      put3DText(LMK, matWhiteClean, 'KABAYAN KOST', kx, 6.85, kz, nx, nz, 0.42, 0.08, fid, 0.08, 0.04);
    }
  });
  addDet('w500617439', ({ fid, ring }) => {
    const H = 7.6;
    LMK.put(matAndesite,  ext([ring], -0.15, 0.40), fid);
    LMK.put(matStoneClad, ext([ring], 0.40, H), fid); // Fasad batu alam abu-hangat (persis step_243_shot_2 kanan!)
    LMK.put(matDarkCharc, polyLimasan(ring, H - 0.05, 2.1, 0.24), fid);
    const fr = pickEdgeDir(ring, -1, 0);
    if (fr) {
      const { e, fE, sOut } = fr;
      LMK.put(matAplGlass,  box(fE, e.l * 0.5, sOut * 0.05, 4.2, e.l - 2.0, 1.9, 0.14), fid);
      LMK.put(matDarkCharc, box(fE, e.l * 0.5, sOut * 0.50, 0.40, e.l - 1.2, 2.1, 0.12), fid);
    }
  });

  /* 2F) RUMDI PM (w500604068, w500604111, w500604160) & PT GONUSA PRIMA DISTRIBUSI (w500603964, w500603928)
         sepanjang Jl. Taman Anggrek */
  for (const wid of ['w500604068', 'w500604111', 'w500604160']) {
    addDet(wid, ({ fid, ring }) => {
      const H = 8.4;
      LMK.put(matAndesite,  ext([ring], -0.15, 0.45), fid);
      LMK.put(matMegaCream, ext([ring], 0.45, H), fid);
      LMK.put(matTerra,     polyLimasan(ring, H - 0.05, 2.8, 0.34), fid);
      const fr = pickEdgeDir(ring, 1, 0);
      if (fr) {
        const { e, fE, sOut } = fr;
        LMK.put(matAplGlass, box(fE, e.l * 0.5, sOut * 0.05, 1.2, e.l - 2.4, 1.9, 0.14), fid);
        LMK.put(matAplGlass, box(fE, e.l * 0.5, sOut * 0.05, 4.8, e.l - 2.4, 1.9, 0.14), fid);
      }
    });
  }
  for (const [wid, H, label] of [['w500603964', 10.6, 'PT GONUSA PRIMA'], ['w500603928', 11.4, 'GONUSA DISTRIBUSI']]) {
    addDet(wid, ({ fid, ring }) => {
      LMK.put(matAndesite,  ext([ring], -0.15, 0.50), fid);
      LMK.put(matPusriDark, ext([ring], 0.50, H), fid);
      LMK.put(matCoolGrey,  ext([safeInset(ring, 1.1) || ring], H - 0.25, H + 0.14), fid);
      LMK.put(matDarkCharc, hollowParapet(ring, H - 0.30, H + 1.05, 0.16, 0.72), fid);
      LMK.put(w1SkyGlass,   ext([safeInset(ring, 5.5) || ring], H + 0.14, H + 1.25), fid); // Monitor skylight gudang distribusi!
      const fr = pickEdgeDir(ring, 1, 0);
      if (fr) {
        const { e, fE, sOut, nx, nz } = fr;
        LMK.put(matAplGlass,  box(fE, e.l * 0.5, sOut * 0.06, 4.8, e.l - 2.4, 2.4, 0.14), fid);
        LMK.put(matGalvSteel, box(fE, e.l * 0.5, sOut * 1.35, 3.9, e.l * 0.65, 0.24, 2.6), fid);
        const [gx, gz] = fE.P(e.l * 0.5, sOut * 0.34);
        put3DText(LMK, matWhiteClean, label, gx, H - 0.9, gz, nx, nz, 0.58, 0.10, fid, 0.09, 0.04);
      }
    });
  }

  /* ============================================================================
     3) EKOSISTEM STREETSCAPE & PROPS GANG JAKARTA SEPANJANG SEMUA JALAN DI BLOK:
        - Gapura Gang RT 002 / RW 008 KEMANGGISAN JAYA (berkolom hijau-kuning, clearance 4.3 m)
        - Portal palang hitam-putih + pos satpam beratap genteng di simpang 69–71 Jl. Kemanggisan Jaya
        - Plang Nama Jalan hijau-putih DKI di 5 simpang utama
        - Tiang Listrik PLN beton + kabel udara melendut (`tubeBetween`) + lampu PJU gang
        - Polisi tidur kuning-hitam, cermin cembung tikungan, gerobak merah bertenda, gerobak bakso biru,
          motor parkir berderet, mobil bersarung perak, pot tanaman biru/terakota, tong sampah, & traffic cones!
     ============================================================================ */

  /* 3A) GAPURA GANG "RT 002 / RW 008 · KEMANGGISAN JAYA" di gerbang masuk w800694325 (-3951, 158) */
  {
    const rdKJ = rdById.get('w800694325');
    if (rdKJ && rdKJ.pl) {
      const pG = rdKJ.pl.at(12.0);
      const gAng = Math.atan2(pG[3], pG[2]);
      const fGap = frame(pG[0], pG[1], gAng);
      /* 2 pilar kokoh kanan-kiri jalan (jarak +-2.85 m -> 100% bebas badan jalan 3.8 m!) + balok lengkung tinggi 4.35 m */
      for (const sd of [-1, 1]) {
        LMK.put(matWhiteClean, box(fGap, 0, sd * 2.85, -0.15, 0.68, 4.65, 0.68), -1);
        LMK.put(matFenceGreen, box(fGap, 0, sd * 2.85,  0.40, 0.74, 0.55, 0.74), -1);
        LMK.put(spbuYel,       box(fGap, 0, sd * 2.85,  3.85, 0.76, 0.35, 0.76), -1);
      }
      LMK.put(matFenceGreen, box(fGap, 0, 0, 4.35, 0.56, 1.05, 6.50), -1);
      LMK.put(spbuYel,       box(fGap, 0, 0, 5.38, 0.64, 0.22, 6.70), -1);
      const matGapSign = mkGlowSignMat(512, 128, 'kmjGapuraSign', (c, w, h) => {
        c.fillStyle = '#12643a'; c.fillRect(0, 0, w, h);
        c.strokeStyle = '#f2be1a'; c.lineWidth = 8; c.strokeRect(6, 6, w - 12, h - 12);
        c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.font = '900 34px "Helvetica Neue", Arial, sans-serif';
        c.fillText('SELAMAT DATANG', w * 0.5, 42);
        c.fillStyle = '#ffe052'; c.font = '800 28px "Helvetica Neue", Arial, sans-serif';
        c.fillText('RT 002 / RW 008 · KEMANGGISAN JAYA', w * 0.5, 90);
      }, 0.24);
      for (const sd of [-1, 1]) {
        const [gx, gz] = fGap.P(sd * 0.32, 0);
        putPanel(matGapSign, gx, 4.88, gz, 5.4, 0.92, fGap.u[0] * sd, fGap.u[1] * sd);
      }
    }
  }

  /* 3B) PORTAL PALANG HITAM-PUTIH + POS SATPAM SIMPANG 69–71 JL. KEMANGGISAN JAYA (VERIFIED step_229_shot_1!) */
  {
    const px = -3960.5, pz = 140.0;
    if (!ctx.roadNear?.(px, pz, -1, 0.4)) {
      const fPs = frame(px, pz, 1.42);
      LMK.put(matMegaCream, box(fPs, 0, 0, -0.12, 2.3, 2.55, 2.2), -1);
      LMK.put(matTerra,     box(fPs, 0, 0,  2.42, 2.9, 0.55, 2.8), -1);
      LMK.put(matAplGlass,  box(fPs, 0, 1.12, 1.10, 1.5, 0.95, 0.12), -1);
      /* Tiang engsel portal + palang terbuka miring hitam-putih di tepi jalan */
      LMK.put(matDarkCharc, box(fPs, 0.6, 1.55, -0.10, 0.22, 1.35, 0.22), -1);
      LMK.put(matWhiteClean, box(frame(px + 0.6, pz + 1.5, 0.3), 0, 0, 1.15, 0.10, 2.4, 0.10), -1);
    }
  }

  /* 3C) PLANG NAMA JALAN HIJAU-PUTIH DKI JAKARTA DI 5 SIMPANG UTAMA */
  emitStreetNameSign(-3952.5,  55.5, -0.35, 'JL. KEMANGGISAN JAYA');
  emitStreetNameSign(-3962.5, 149.5,  1.25, 'JL. ARJUNA I A');
  emitStreetNameSign(-3948.5, 150.5,  1.25, 'JL. ARJUNA I');
  emitStreetNameSign(-3896.0, 125.0,  1.35, 'JL. TAMAN ANGGREK');
  emitStreetNameSign(-4006.5, 210.0,  0.10, 'JL. KEMANGGISAN JAYA');

  /* 3D) GEROBAK PKL KHAS JAKARTA (gerobak sepeda merah bertenda, gerobak biru warung, & gerobak bakso kayu!) */
  {
    /* Gerobak minuman/es krim merah bertenda merah (persis step_229_shot_2.png di simpang 69 Jl. Kemanggisan Jaya!) */
    const [rx, rz] = [-3965.5, 126.5];
    if (!ctx.roadNear?.(rx, rz, -1, 0.45)) {
      const fR = frame(rx, rz, 1.45);
      LMK.put(spbuRed,      box(fR, 0, 0, 0.48, 1.65, 0.95, 0.85), -1);
      LMK.put(matWhiteClean, box(fR, 0, 0, 1.02, 1.48, 0.36, 0.74), -1);
      LMK.put(spbuRed,      box(fR, 0, 0, 2.02, 2.05, 0.16, 1.35), -1);
      for (const du of [-0.72, 0.72]) LMK.put(matGalvSteel, cyl(...fR.P(du, 0), 1.35, 0.68, 0.03, 0.03, 6), -1);
    }
    /* Gerobak warung biru & bakso di sisi Jl. Kemanggisan Jaya & Jl. Arjuna I A */
    for (const [gx, gz, gang, bMat, topMat] of [
      [-3951.2, 118.0, 1.50, spbuBlu,       matOrangeWarm],
      [-4019.0, 198.5, 0.12, matOrangeWarm, spbuBlu],
      [-3929.5, 195.0, 1.20, spbuBlu,       spbuYel],
    ]) {
      if (ctx.roadNear?.(gx, gz, -1, 0.45) || ctx.inBld?.(gx, gz, 0.55)) continue;
      const fG = frame(gx, gz, gang);
      LMK.put(bMat,        box(fG, 0, 0, 0.48, 1.75, 1.15, 0.86), -1);
      LMK.put(matAplGlass, box(fG, 0, 0, 1.10, 1.55, 0.52, 0.76), -1);
      LMK.put(topMat,      box(fG, 0, 0, 2.04, 2.15, 0.12, 1.32), -1);
    }
  }

  /* 3E) WALK ALL NEIGHBORHOOD STREETS & GANGS -> TIANG LISTRIK + KABEL UDARA + PJU GANG + POLISI TIDUR
         + POT TANAMAN BIRU/TERAKOTA + TONG SAMPAH + MOTOR PARKIR + MOBIL BERSARUNG PERAK! */
  const gangRoads = [
    ['w756604428', +1, 24.0, true],   // Jl. Kemanggisan Jaya utara
    ['w800694325', +1, 26.0, true],   // Jl. Kemanggisan Jaya / Jl. Arjuna I tengah-selatan
    ['w732777659', -1, 28.0, true],   // Jl. Arjuna I A (utara taman segitiga -> barat)
    ['w687478514', +1, 24.0, false],  // Sisi selatan taman segitiga (Jl. Kemanggisan Jaya No. 6)
    ['w542361884', -1, 30.0, true],   // Jl. Taman Anggrek (sepanjang bantaran kali)
    ['w30176810',  +1, 28.0, false],  // Jl. Kemanggisan Ilir XI
  ];
  const V3 = ([x, y, z]) => new THREE.Vector3(x, y, z);
  const bikeMats = [spbuRed, matDarkCharc, matWhiteClean, spbuBlu, matOrangeWarm];
  let gIdx = 0;

  for (const [rId, sideSign, poleStep, withWires] of gangRoads) {
    const rd = rdById.get(rId);
    if (!rd || !rd.pl) continue;
    const pl = rd.pl, L = pl.L;
    const halfW = ((rd.r && rd.r.w) || 3.8) * 0.5;
    const curbOff = halfW + 0.95; // Strictly di luar bahu jalan!
    const poleTops = [];

    for (let s = 10.0; s < L - 6.0; s += poleStep) {
      const p = pl.at(s);
      if (p[0] < -4155 || p[0] > -3835 || p[1] < 45 || p[1] > 350) continue;
      const nx = -p[3] * sideSign, nz = p[2] * sideSign;
      const px = p[0] + nx * curbOff, pz = p[1] + nz * curbOff;
      const ang = Math.atan2(p[3], p[2]);

      /* Tiang listrik beton PLN + crossarm isolator + lampu PJU gang malam hangat! */
      if (!ctx.roadNear?.(px, pz, -1, 0.35) && !ctx.inBld?.(px, pz, 0.45)) {
        const fP = frame(px, pz, ang);
        LMK.put(matConcEmb,   cyl(px, pz, -0.15, 7.2, 0.11, 0.08, 6), -1);
        LMK.put(matGalvSteel, box(fP, 0, 0, 6.45, 0.10, 0.10, 1.25), -1); // Crossarm isolator PLN
        LMK.put(matGalvSteel, box(fP, 0, -sideSign * 0.65, 6.85, 0.08, 0.08, 1.35), -1); // Lengan PJU
        LMK.put(matDarkCharc, box(fP, 0, -sideSign * 1.22, 6.88, 0.28, 0.09, 0.54), -1);
        LMK.put(matTollGlow,  box(fP, 0, -sideSign * 1.22, 6.76, 0.30, 0.14, 0.56), -1);
        poleTops.push([px, 6.35, pz]);
      }

      /* Polisi tidur kuning-hitam datar (h = 0.055 m) tiap 2 tiang di jalan permukiman */
      if (gIdx % 2 === 0 && halfW <= 2.1) {
        const fB = frame(p[0], p[1], ang);
        for (let k = -2; k <= 2; k++) {
          LMK.put((k & 1) === 0 ? spbuYel : matDarkCharc, box(fB, 0, k * 0.68, 0.05, 0.42, 0.055, 0.66), -1);
        }
      }

      /* Deretan 2 pot tanaman biru/terakota + tong sampah hijau-kuning + kotak PLN tiap tiang */
      const pPot = pl.at(Math.min(L - 4, s + 4.5));
      const kx = pPot[0] + (-pPot[3] * sideSign) * (curbOff + 0.12);
      const kz = pPot[1] + ( pPot[2] * sideSign) * (curbOff + 0.12);
      if (!ctx.roadNear?.(kx, kz, -1, 0.30) && !ctx.inBld?.(kx, kz, 0.40)) {
        LMK.put((gIdx & 1) === 0 ? spbuBlu : matTerra, cyl(kx, kz, 0.04, 0.42, 0.20, 0.17, 8), -1);
        LMK.put(w1Green, new THREE.SphereGeometry(0.28, 6, 5).translate(kx, 0.56, kz), -1);
      }
      if (gIdx % 3 === 1) {
        const pBin = pl.at(Math.min(L - 4, s + 8.5));
        const bx = pBin[0] + (-pBin[3] * sideSign) * (curbOff + 0.14);
        const bz = pBin[1] + ( pBin[2] * sideSign) * (curbOff + 0.14);
        if (!ctx.roadNear?.(bx, bz, -1, 0.30) && !ctx.inBld?.(bx, bz, 0.40)) {
          LMK.put(matFenceGreen, cyl(bx, bz, 0.04, 0.72, 0.22, 0.24, 8), -1); // Tong sampah ban/plastik khas gang!
        }
      }

      /* Deretan 2–3 motor parkir & sesekali mobil bersarung perak di tepi setback properti (+1.45 m ekstra bebas garis jalan!) */
      const pVeh = pl.at(Math.min(L - 5, s + 13.5));
      const vx = pVeh[0] + (-pVeh[3] * sideSign) * (curbOff + 1.45);
      const vz = pVeh[1] + ( pVeh[2] * sideSign) * (curbOff + 1.45);
      if (!ctx.roadNear?.(vx, vz, -1, 1.05) && !ctx.inBld?.(vx, vz, 0.85)) {
        if (gIdx % 3 === 0) {
          emitGangCar(vx, vz, Math.atan2(pVeh[3], pVeh[2]), (gIdx % 6 === 0) ? spbuRed : matWhiteClean, (gIdx % 6 === 3));
        } else {
          emitMotorbike(vx, vz, Math.atan2(pVeh[3], pVeh[2]) + Math.PI * 0.5, bikeMats[gIdx % bikeMats.length]);
          emitMotorbike(vx + pVeh[2] * 1.15, vz + pVeh[3] * 1.15, Math.atan2(pVeh[3], pVeh[2]) + Math.PI * 0.5, bikeMats[(gIdx + 2) % bikeMats.length]);
        }
      }
      gIdx++;
    }

    /* Kabel listrik & fiber optik udara melendut antar tiang (autentik Jakarta gang skyline!) */
    if (withWires && poleTops.length >= 2) {
      for (let i = 0; i < poleTops.length - 1; i++) {
        const A = V3(poleTops[i]), B = V3(poleTops[i + 1]);
        if (A.distanceTo(B) > 42) continue;
        const M = new THREE.Vector3().addVectors(A, B).multiplyScalar(0.5);
        M.y -= 0.75; // Lendutan kabel natural!
        LMK.put(matDarkCharc, tubeBetween(A, M, 0.032, 4), -1);
        LMK.put(matDarkCharc, tubeBetween(M, B, 0.032, 4), -1);
        const A2 = A.clone().setY(A.y - 0.35), B2 = B.clone().setY(B.y - 0.35), M2 = M.clone().setY(M.y - 0.40);
        LMK.put(matDarkCharc, tubeBetween(A2, M2, 0.028, 4), -1);
        LMK.put(matDarkCharc, tubeBetween(M2, B2, 0.028, 4), -1);
      }
    }
  }

  /* 3F) CERMIN CEMBUNG TIKUNGAN (Convex Traffic Mirrors) di 3 tikungan gang sempit */
  for (const [mx, mz, mang] of [
    [-3951.0, 142.0, -0.8],
    [-4012.0, 163.5,  2.2],
    [-4080.0, 195.0,  0.4],
  ]) {
    if (ctx.roadNear?.(mx, mz, -1, 0.35) || ctx.inBld?.(mx, mz, 0.4)) continue;
    LMK.put(matGalvSteel,  cyl(mx, mz, -0.10, 2.85, 0.04, 0.04, 6), -1);
    const fM = frame(mx, mz, mang);
    LMK.put(matOrangeWarm, box(fM, 0, 0, 2.55, 0.68, 0.68, 0.10), -1);
    LMK.put(matGalvSteel,  box(fM, 0, 0.06, 2.55, 0.56, 0.56, 0.06), -1);
  }
}
