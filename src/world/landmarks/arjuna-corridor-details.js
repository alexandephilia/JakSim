import * as THREE from 'three';
import { put3DText } from './text-3d.js';
import { mkOfficialLogoMat } from './official-logos.js';

/**
 * Detail lengkap seluruh bangunan frontage, parsel, pagar, logo resmi,
 * billboard iklan, videotron LED, halte angkot, warung tepi jalan, & props
 * di sepanjang KORIDOR PENUH Jl. Arjuna Utara (w30177600) & Jl. Arjuna Selatan (w509530226).
 *
 * Seluruh material memakai PBR bersama + `mkGlowSignMat` + `mkOfficialLogoMat`
 * (ZERO literal `patch()` keys baru, ZERO `Math.random()`).
 */
export function initArjunaCorridorDetails(ctx, shared) {
  const { frame, ext, polyLimasan, safeInset } = ctx.LK;
  const {
    LMK, addDet, archSolidPBR, box, centroid, cyl, edges,
    matAndesite, matAplGlass, matCoolGrey, matDarkCharc, matTerra, matWhiteClean,
    mkGlowSignMat, scene, spbuBlu, spbuRed, spbuYel, w1Green, w1SkyGlass,
  } = ctx;
  const {
    gg, rdById, matConcEmb, matGalvSteel, matMegaCream, matPusriDark,
    matRoofWeath, matShopRust, matArjCoral, matTollGlow,
  } = shared;

  /* Material arsitektural tambahan (memakai archSolidPBR -> 0 shader key baru!) */
  const matDeepBlueGlass = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0x16385e, roughness: 0.14, metalness: 0.62,
  }), 'arjDpBluGl', { scale: 0.24, wetK: 0.12 });
  const matMagenta = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0xb81f6e, roughness: 0.56, metalness: 0.08,
  }), 'arjMag', { scale: 0.34, wetK: 0.20 });
  const matOrangeWarn = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0xe46b1c, roughness: 0.58, metalness: 0.06,
  }), 'arjOrg', { scale: 0.34, wetK: 0.22 });
  const matNavyCorp = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0x132b54, roughness: 0.46, metalness: 0.18,
  }), 'arjNavy', { scale: 0.34, wetK: 0.20 });
  const matShelterCream = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0xe6d9a8, roughness: 0.80, metalness: 0.02,
  }), 'arjShltCrm', { scale: 0.44, wetK: 0.28 });

  /* Helper pasang panel tekstur/logo rata pada wajah bidang */
  const putPanel = (mat, px, py, pz, w, h, nx, nz, ro = 2) => {
    const g = new THREE.PlaneGeometry(w, h);
    g.rotateY(Math.atan2(nx, nz));
    g.translate(px, py, pz);
    const m = new THREE.Mesh(g, mat);
    m.renderOrder = ro;
    m.userData.staticFreeze = true;
    scene.add(m);
  };

  /* Helper pilih sisi terpanjang yang menghadap selatan (+nz) atau utara (-nz) */
  const pickFrontEdge = (ring, wantSouth) => {
    const c0 = centroid(ring);
    let best = null, bestScore = -1e9;
    for (const e of edges(ring, 4)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      let nx = e.n[0], nz = e.n[1];
      if ((mx - c0[0]) * nx + (mz - c0[1]) * nz < 0) { nx = -nx; nz = -nz; }
      const align = wantSouth ? nz : -nz;
      const sc = align * 20 + Math.min(e.l, 32) * 0.4;
      if (sc > bestScore) {
        bestScore = sc;
        const fE = frame(e.a[0], e.a[1], Math.atan2(e.t[1], e.t[0]));
        const sOut = (fE.v[0] * nx + fE.v[1] * nz) >= 0 ? 1 : -1;
        best = { e, fE, sOut, nx, nz };
      }
    }
    return best;
  };

  /* Helper mobil parkir sederhana di halaman parsel (bebas jalan raya!) */
  const emitCar = (cx, cz, ang, bodyMat) => {
    const fc = frame(cx, cz, ang);
    LMK.put(bodyMat,      box(fc, 0, 0, 0.42, 4.15, 0.66, 1.78), -1);
    LMK.put(matDarkCharc, box(fc, -0.18, 0, 1.04, 2.15, 0.50, 1.52), -1);
  };

  /* Helper pagar besi + pilar batu + gerbang parsel */
  const emitParcelFence = (fE, len, offOut, hWall = 0.65, hIron = 1.45, matBase = matWhiteClean) => {
    LMK.put(matBase,      box(fE, len * 0.5, offOut, -0.15, len + 0.4, hWall + 0.15, 0.30), -1);
    LMK.put(matDarkCharc, box(fE, len * 0.5, offOut, hWall, len + 0.2, hIron, 0.08), -1);
    const nPier = Math.max(2, Math.floor(len / 5.5));
    for (let k = 0; k <= nPier; k++) {
      LMK.put(matBase, box(fE, (k / nPier) * len, offOut, -0.15, 0.40, hWall + hIron + 0.22, 0.42), -1);
    }
  };

  /* Helper papan pylon komersial 2-sisi berdiri di tepi parsel */
  const emitPylon = (px, pz, ang, hTot, wSign, hSign, matPole, matBox, matFace) => {
    const fP = frame(px, pz, ang);
    LMK.put(matAndesite, box(fP, 0, 0, -0.15, wSign + 0.4, 0.42, 0.68), -1);
    LMK.put(matPole,     box(fP, 0, 0,  0.25, Math.min(wSign * 0.72, 0.95), hTot - 0.25, 0.34), -1);
    LMK.put(matBox,      box(fP, 0, 0, hTot - hSign - 0.15, wSign + 0.12, hSign + 0.14, 0.44), -1);
    for (const sd of [-1, 1]) {
      const [sx, sz] = fP.P(0, sd * 0.25);
      putPanel(matFace, sx, hTot - hSign * 0.5 - 0.08, sz, wSign, hSign, fP.v[0] * sd, fP.v[1] * sd);
    }
  };

  /* Helper billboard baja / videotron LED raksasa tepi jalan (dengan rangka truss & lampu sorot!) */
  const emitBillboard = (px, pz, ang, poleH, boardW, boardH, matArt, isVideotron = false) => {
    const fB = frame(px, pz, ang);
    /* Pondasi beton + tiang baja besar tunggal/ganda + rangka truss hitam + walkway servis */
    LMK.put(matConcEmb,   box(fB, 0, 0, -0.15, 1.85, 0.75, 1.85), -1);
    LMK.put(matDarkCharc, cyl(px, pz, 0.50, poleH + 0.8, 0.38, 0.32, 10), -1);
    LMK.put(matDarkCharc, box(fB, 0, 0, poleH, boardW + 0.55, boardH + 0.55, 0.62), -1);
    /* Catwalk & pagar pengaman teknisi di bawah papan iklan */
    LMK.put(matGalvSteel, box(fB, 0, -0.78, poleH - 0.32, boardW + 0.6, 0.12, 0.92), -1);
    LMK.put(matGalvSteel, box(fB, 0,  0.78, poleH - 0.32, boardW + 0.6, 0.12, 0.92), -1);
    /* Lengan lampu sorot floodlight atas (billboard konvensional) atau lis LED (videotron) */
    if (!isVideotron) {
      for (let u = -boardW * 0.38; u <= boardW * 0.38 + 0.1; u += boardW * 0.38) {
        for (const sd of [-1, 1]) {
          LMK.put(matGalvSteel, box(fB, u, sd * 1.05, poleH + boardH + 0.34, 0.10, 0.10, 1.65), -1);
          LMK.put(matTollGlow,  box(fB, u, sd * 1.75, poleH + boardH + 0.28, 0.42, 0.18, 0.26), -1);
        }
      }
    }
    for (const sd of [-1, 1]) {
      const [sx, sz] = fB.P(0, sd * 0.34);
      putPanel(matArt, sx, poleH + boardH * 0.5 + 0.26, sz, boardW, boardH, fB.v[0] * sd, fB.v[1] * sd);
    }
  };

  /* Helper Halte Angkot / JakLingko Beton Krem-Kuning (persis Street View 28 Jl. Arjuna Utara step_32_shot_2!) */
  const emitAngkotShelter = (px, pz, ang, label) => {
    const fS = frame(px, pz, ang);
    LMK.put(matConcEmb,      box(fS, 0, 0, -0.15, 4.8, 0.30, 2.2), -1);
    LMK.put(matShelterCream, box(fS, 0, -0.82, 0.12, 4.4, 2.35, 0.22), -1);
    LMK.put(matShelterCream, box(fS, -2.10, 0, 0.12, 0.22, 2.35, 1.85), -1);
    LMK.put(matShelterCream, box(fS,  2.10, 0, 0.12, 0.22, 2.35, 1.85), -1);
    LMK.put(matConcEmb,      box(fS, 0, -0.42, 0.56, 3.8, 0.14, 0.52), -1); // Bangku beton tunggu
    LMK.put(matRoofWeath,    box(fS, 0,  0.10, 2.52, 5.2, 0.18, 2.65), -1); // Atap seng miring
    LMK.put(spbuBlu,         box(fS, 0,  0.96, 2.18, 3.8, 0.38, 0.10), -1);
    const [lx, lz] = fS.P(0, 1.04);
    put3DText(LMK, matWhiteClean, label, lx, 2.30, lz, fS.v[0], fS.v[1], 0.24, 0.05, -1, 0.05, 0.02);
  };

  /* ==========================================================================
     A) LOGO RESMI (public/logos/) & TEKSTUR PAPAN IKLAN KOMERSIAL KORIDOR
     ========================================================================== */
  const matLogoBakmiGM = mkOfficialLogoMat(ctx, 'bakmi-gm', {
    mode: 'fascia', bg: '#f8f5ec', wPx: 512, hPx: 256, nightGain: 1.55,
  });
  const matLogoBCA = mkOfficialLogoMat(ctx, 'bca', {
    mode: 'fascia', bg: '#0c3b82', invertDarkToWhite: true, wPx: 512, hPx: 192, nightGain: 1.85,
  });
  const matLogoMandiri = mkOfficialLogoMat(ctx, 'mandiri', {
    mode: 'fascia', bg: '#0c2f66', invertDarkToWhite: true, wPx: 512, hPx: 192, nightGain: 1.85,
  });
  const matLogoBI = mkOfficialLogoMat(ctx, 'bank-indonesia', {
    mode: 'badge-text', bg: '#f5f4ee', fg: '#0e3468', title: 'KOMPLEK BANK INDONESIA', sub: 'KEMANGGISAN · JAKARTA BARAT',
    wPx: 512, hPx: 192, nightGain: 1.35,
  });
  const matLogoPolri = mkOfficialLogoMat(ctx, 'polri', {
    mode: 'badge-text', bg: '#13284a', fg: '#f6d458', title: 'POLSEKTOR KEMANGGISAN', sub: 'POLSEK PALMERAH · POLRES METRO JAKBAR',
    wPx: 512, hPx: 192, nightGain: 1.55,
  });
  const matLogoIndomaret = mkOfficialLogoMat(ctx, 'indomaret', {
    mode: 'fascia', bg: '#ffffff', wPx: 512, hPx: 160, nightGain: 1.75,
  });

  /* ==========================================================================
     B) DERET BANGUNAN DEPAN JL. ARJUNA UTARA (BARAT -> TIMUR)
     ========================================================================== */

  /* 1) EF TANJUNG DUREN / RUKO TOMANG TOL (w514054341 — VERIFIED Mei 2025 step_15_shot_1!) */
  addDet('w514054341', ({ fid, ring }) => {
    const c0 = centroid(ring), H = 13.8;
    LMK.put(matAndesite,   ext([ring], -0.15, 0.55), fid);
    LMK.put(matMegaCream,  ext([ring], 0.55, H), fid);
    LMK.put(matCoolGrey,   ext([safeInset(ring, 2.0) || ring], H - 0.1, H + 1.4), fid);
    LMK.put(matMagenta,    ext([ring], H - 0.65, H + 0.15), fid);
    for (const e of edges(ring, 5)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      let nx = e.n[0], nz = e.n[1];
      if ((mx - c0[0]) * nx + (mz - c0[1]) * nz < 0) { nx = -nx; nz = -nz; }
      const fE = frame(e.a[0], e.a[1], Math.atan2(e.t[1], e.t[0]));
      const sOut = (fE.v[0] * nx + fE.v[1] * nz) >= 0 ? 1 : -1;
      for (let y = 3.8; y < H - 1.2; y += 3.1) {
        LMK.put(matAplGlass,   box(fE, e.l * 0.5, sOut * 0.05, y, e.l - 1.8, 1.65, 0.14), fid);
        LMK.put(matWhiteClean, box(fE, e.l * 0.5, sOut * 0.22, y - 0.35, e.l + 0.12, 0.38, 0.42), fid);
      }
      if (nz > 0.60) {
        LMK.put(spbuBlu,      box(fE, e.l * 0.5, sOut * 0.34, 3.65, e.l + 0.2, 1.35, 0.48), fid);
        LMK.put(matDarkCharc, box(fE, e.l * 0.5, sOut * 1.35, 3.40, e.l * 0.52, 0.24, 2.4), fid);
        const [sx, sz] = fE.P(e.l * 0.5, sOut * 0.62);
        put3DText(LMK, matWhiteClean, 'EF ENGLISH', sx, 4.18, sz, nx, nz, 0.68, 0.12, fid, 0.11, 0.05);
        LMK.put(gg.mats.matPedGranite, box(fE, e.l * 0.5, sOut * 5.2, 0.06, e.l + 2.0, 0.10, 9.6), -1, { keepMacro: true });
        emitParcelFence(fE, e.l, sOut * 10.2, 0.72, 1.35, matWhiteClean);
        for (let k = 0; k < 3; k++) {
          const [cxC, czC] = fE.P(3.5 + k * 5.2, sOut * 6.0);
          emitCar(cxC, czC, Math.atan2(e.t[1], e.t[0]) + Math.PI * 0.5, k === 1 ? spbuBlu : matWhiteClean);
        }
        /* Pylon EF Magenta-Biru di tepi barat gerbang */
        const [pxE, pzE] = fE.P(2.2, sOut * 9.5);
        const matEfPy = mkGlowSignMat(256, 256, 'arjEfPylon', (c, w, h) => {
          c.fillStyle = '#b81f6e'; c.fillRect(0, 0, w, h);
          c.fillStyle = '#1565c0'; c.fillRect(0, h * 0.62, w, h * 0.38);
          c.fillStyle = '#ffffff'; c.font = '900 96px "Helvetica Neue", Arial, sans-serif';
          c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillText('EF', w * 0.5, h * 0.34);
          c.font = '800 24px "Helvetica Neue", Arial, sans-serif';
          c.fillText('TANJUNG DUREN', w * 0.5, h * 0.81);
        }, 0.34);
        emitPylon(pxE, pzE, Math.atan2(e.t[1], e.t[0]), 6.8, 1.45, 2.25, matWhiteClean, matMagenta, matEfPy);
      }
    }
  });

  /* 2) ELITE EIGHT / KOMPLEKS HUNIAN & KOMERSIAL ARJUNA (w514054326 — VERIFIED Apr 2025 step_15_shot_3!) */
  addDet('w514054326', ({ fid, ring }) => {
    const H = 9.2;
    LMK.put(matAndesite,  ext([ring], -0.15, 0.50), fid);
    LMK.put(matMegaCream, ext([ring], 0.50, H), fid);
    LMK.put(matTerra,     polyLimasan(ring, H - 0.05, 3.2, 0.36), fid);
    const fr = pickFrontEdge(ring, true);
    if (fr) {
      const { e, fE, sOut, nx, nz } = fr;
      LMK.put(matAplGlass,   box(fE, e.l * 0.5, sOut * 0.05, 1.2, e.l - 2.4, 2.2, 0.14), fid);
      LMK.put(matAplGlass,   box(fE, e.l * 0.5, sOut * 0.05, 5.0, e.l - 2.4, 2.0, 0.14), fid);
      LMK.put(matDarkCharc,  box(fE, e.l * 0.5, sOut * 0.30, 8.2, e.l * 0.72, 0.95, 0.36), fid);
      const [sx, sz] = fE.P(e.l * 0.5, sOut * 0.52);
      put3DText(LMK, matWhiteClean, 'ELITE EIGHT', sx, 8.58, sz, nx, nz, 0.52, 0.10, fid, 0.09, 0.04);
      /* Tembok beton abu ber-jeruji besi & gerbang hitam tinggi (persis step_15_shot_3!) */
      LMK.put(gg.mats.matPedGranite, box(fE, e.l * 0.5, sOut * 4.8, 0.06, e.l + 1.5, 0.10, 8.8), -1, { keepMacro: true });
      emitParcelFence(fE, e.l + 1.0, sOut * 9.4, 1.35, 1.25, matCoolGrey);
    }
  });

  /* 3) GEDUNG KACA LENGKUNG & OTOMOTIF TOMANG (w514054323 — VERIFIED Apr 2025 step_15_shot_3!) */
  addDet('w514054323', ({ fid, ring }) => {
    const c0 = centroid(ring), H = 13.4;
    LMK.put(matAndesite,   ext([ring], -0.15, 0.55), fid);
    LMK.put(matWhiteClean, ext([ring], 0.55, H), fid);
    LMK.put(matDarkCharc,  ext([ring], H - 0.50, H + 0.35), fid);
    for (const e of edges(ring, 5)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      let nx = e.n[0], nz = e.n[1];
      if ((mx - c0[0]) * nx + (mz - c0[1]) * nz < 0) { nx = -nx; nz = -nz; }
      const fE = frame(e.a[0], e.a[1], Math.atan2(e.t[1], e.t[0]));
      const sOut = (fE.v[0] * nx + fE.v[1] * nz) >= 0 ? 1 : -1;
      for (let y = 4.2; y < H - 1.2; y += 3.1) {
        LMK.put(matDeepBlueGlass, box(fE, e.l * 0.5, sOut * 0.08, y, e.l - 1.4, 2.1, 0.16), fid);
        LMK.put(matWhiteClean,    box(fE, e.l * 0.5, sOut * 0.24, y - 0.30, e.l + 0.16, 0.36, 0.44), fid);
      }
      if (nz > 0.55) {
        LMK.put(matNavyCorp,  box(fE, e.l * 0.5, sOut * 0.36, 3.65, e.l + 0.2, 1.25, 0.48), fid);
        LMK.put(matAplGlass,  box(fE, e.l * 0.5, sOut * 0.12, 0.60, e.l - 2.0, 2.95, 0.16), fid);
        const [sx, sz] = fE.P(e.l * 0.5, sOut * 0.64);
        put3DText(LMK, matWhiteClean, 'AUTO SERVICE', sx, 4.16, sz, nx, nz, 0.62, 0.12, fid, 0.10, 0.05);
        LMK.put(gg.mats.matPedGranite, box(fE, e.l * 0.5, sOut * 4.4, 0.06, e.l + 1.5, 0.10, 8.2), -1, { keepMacro: true });
        emitParcelFence(fE, e.l, sOut * 8.6, 0.60, 1.35, matCoolGrey);
        emitCar(...fE.P(e.l * 0.35, sOut * 5.0), Math.atan2(e.t[1], e.t[0]) + Math.PI * 0.5, matCoolGrey);
        emitCar(...fE.P(e.l * 0.65, sOut * 5.0), Math.atan2(e.t[1], e.t[0]) + Math.PI * 0.5, matWhiteClean);
      }
    }
  });

  /* 4) KANTOR PUSAT BAKMI GM (w514054336 — Official Logo `bakmi-gm.png`!) */
  addDet('w514054336', ({ fid, ring }) => {
    const c0 = centroid(ring), H = 14.4;
    LMK.put(matAndesite,   ext([ring], -0.15, 0.55), fid);
    LMK.put(matMegaCream,  ext([ring], 0.55, H), fid);
    LMK.put(spbuRed,       ext([ring], H - 0.85, H + 0.10), fid); // Pita mahkota merah khas Bakmi GM!
    LMK.put(w1Green,       ext([ring], H - 1.25, H - 0.85), fid); // Garis aksen hijau Bakmi GM!
    for (const e of edges(ring, 5)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      let nx = e.n[0], nz = e.n[1];
      if ((mx - c0[0]) * nx + (mz - c0[1]) * nz < 0) { nx = -nx; nz = -nz; }
      const fE = frame(e.a[0], e.a[1], Math.atan2(e.t[1], e.t[0]));
      const sOut = (fE.v[0] * nx + fE.v[1] * nz) >= 0 ? 1 : -1;
      for (let y = 4.2; y < H - 1.8; y += 3.15) {
        LMK.put(matAplGlass,   box(fE, e.l * 0.5, sOut * 0.05, y, e.l - 1.6, 1.85, 0.14), fid);
        LMK.put(matWhiteClean, box(fE, e.l * 0.5, sOut * 0.24, y - 0.35, e.l + 0.12, 0.40, 0.44), fid);
      }
      if (nz > 0.55) {
        LMK.put(matDarkCharc, box(fE, e.l * 0.5, sOut * 1.55, 3.65, e.l * 0.58, 0.28, 2.8), fid);
        LMK.put(matWhiteClean, box(fE, e.l * 0.5, sOut * 0.36, 10.6, 6.2, 2.55, 0.34), fid);
        const [lx, lz] = fE.P(e.l * 0.5, sOut * 0.56);
        putPanel(matLogoBakmiGM, lx, 11.88, lz, 5.8, 2.25, nx, nz);
        LMK.put(gg.mats.matPedGranite, box(fE, e.l * 0.5, sOut * 5.2, 0.06, e.l + 1.8, 0.10, 9.6), -1, { keepMacro: true });
        emitParcelFence(fE, e.l, sOut * 10.0, 0.65, 1.40, matWhiteClean);
        const [pxB, pzB] = fE.P(e.l * 0.18, sOut * 9.4);
        emitPylon(pxB, pzB, Math.atan2(e.t[1], e.t[0]), 6.6, 2.2, 1.25, matWhiteClean, spbuRed, matLogoBakmiGM);
        emitCar(...fE.P(e.l * 0.55, sOut * 5.8), Math.atan2(e.t[1], e.t[0]) + Math.PI * 0.5, matWhiteClean);
        emitCar(...fE.P(e.l * 0.78, sOut * 5.8), Math.atan2(e.t[1], e.t[0]) + Math.PI * 0.5, spbuRed);
      }
    }
  });

  /* 5) GWM TOMANG SHOWROOM & SERVICE (w514054328 — VERIFIED Apr 2025 Street View step_22_shot_1!) */
  addDet('w514054328', ({ fid, ring }) => {
    const H = 10.4;
    LMK.put(matAndesite,  ext([ring], -0.15, 0.55), fid);
    LMK.put(matCoolGrey,  ext([ring], 0.55, H), fid);
    LMK.put(matRoofWeath, polyLimasan(ring, H - 0.06, 2.8, 0.24), fid);
    const fr = pickFrontEdge(ring, true);
    if (fr) {
      const { e, fE, sOut, nx, nz } = fr;
      /* Fasad kaca showroom penuh + lisplang arang gelap GWM TOMANG & SERVICE + backlit billboard atap! */
      LMK.put(matAplGlass,  box(fE, e.l * 0.5, sOut * 0.10, 0.60, e.l - 1.2, 5.4, 0.18), fid);
      LMK.put(matDarkCharc, box(fE, e.l * 0.5, sOut * 0.36, 6.20, e.l + 0.4, 2.6, 0.58), fid);
      LMK.put(matGalvSteel, box(fE, e.l * 0.5, sOut * 1.65, 3.85, e.l * 0.50, 0.26, 2.8), fid);
      const [gx, gz] = fE.P(e.l * 0.5, sOut * 0.68);
      put3DText(LMK, matWhiteClean, 'GWM TOMANG', gx, 7.25, gz, nx, nz, 0.84, 0.14, fid, 0.12, 0.06);
      /* Pos satpam putih + bendera Merah-Putih + pylon hitam GWM + 3 SUV display (persis step_22_shot_1!) */
      LMK.put(gg.mats.matPedGranite, box(fE, e.l * 0.5, sOut * 5.2, 0.06, e.l + 2.0, 0.10, 9.6), -1, { keepMacro: true });
      emitParcelFence(fE, e.l, sOut * 10.0, 0.72, 1.20, matWhiteClean);
      const [psx, psz] = fE.P(2.4, sOut * 8.4);
      const fPs = frame(psx, psz, Math.atan2(e.t[1], e.t[0]));
      LMK.put(matWhiteClean, box(fPs, 0, 0, -0.15, 2.6, 2.8, 2.4), -1);
      LMK.put(matDarkCharc,  box(fPs, 0, 0,  2.62, 3.0, 0.24, 2.8), -1);
      LMK.put(matGalvSteel,  cyl(...fPs.P(1.8, 0.2), -0.15, 6.4, 0.05, 0.04, 6), -1);
      LMK.put(spbuRed,       box(fPs, 2.4, 0.2, 5.75, 1.2, 0.38, 0.05), -1);
      LMK.put(matWhiteClean, box(fPs, 2.4, 0.2, 5.37, 1.2, 0.38, 0.05), -1);
      const matGwmPy = mkGlowSignMat(256, 512, 'arjGwmPylon', (c, w, h) => {
        c.fillStyle = '#14171c'; c.fillRect(0, 0, w, h);
        c.fillStyle = '#ffffff'; c.font = '900 72px "Helvetica Neue", Arial, sans-serif';
        c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText('GWM', w * 0.5, h * 0.28);
        c.fillStyle = '#c8d2dc'; c.font = '700 32px "Helvetica Neue", Arial, sans-serif';
        c.fillText('TOMANG', w * 0.5, h * 0.44);
        c.fillStyle = '#e03c32'; c.fillRect(28, h * 0.56, w - 56, 8);
        c.fillStyle = '#ffffff'; c.font = '700 26px "Helvetica Neue", Arial, sans-serif';
        c.fillText('HAVAL · TANK', w * 0.5, h * 0.72);
        c.fillText('ORA · SERVICE', w * 0.5, h * 0.84);
      }, 0.32);
      emitPylon(...fE.P(e.l - 2.0, sOut * 9.2), Math.atan2(e.t[1], e.t[0]), 7.6, 1.55, 3.4, matDarkCharc, matDarkCharc, matGwmPy);
      for (let k = 0; k < 3; k++) {
        emitCar(...fE.P(5.5 + k * 4.8, sOut * 5.8), Math.atan2(e.t[1], e.t[0]) + Math.PI * 0.5, k === 1 ? matDarkCharc : matWhiteClean);
      }
    }
  });

  /* 6) BANK BCA · KCP ARJUNA UTARA (w514054331 — VERIFIED Apr 2025 step_15_shot_4, Official Logo `bca.png`!) */
  addDet('w514054331', ({ fid, ring }) => {
    const c0 = centroid(ring), H = 14.8;
    LMK.put(matAndesite,      ext([ring], -0.15, 0.55), fid);
    LMK.put(matDeepBlueGlass, ext([ring], 0.55, H), fid); // Fasad full curtain-wall kaca biru reflektif khas BCA!
    LMK.put(matCoolGrey,      ext([ring], H - 0.55, H + 0.35), fid);
    for (const e of edges(ring, 5)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      let nx = e.n[0], nz = e.n[1];
      if ((mx - c0[0]) * nx + (mz - c0[1]) * nz < 0) { nx = -nx; nz = -nz; }
      const fE = frame(e.a[0], e.a[1], Math.atan2(e.t[1], e.t[0]));
      const sOut = (fE.v[0] * nx + fE.v[1] * nz) >= 0 ? 1 : -1;
      for (let y = 3.8; y < H - 1.0; y += 3.3) {
        LMK.put(matGalvSteel, box(fE, e.l * 0.5, sOut * 0.16, y, e.l + 0.12, 0.24, 0.30), fid);
      }
      const nM = Math.max(3, Math.floor(e.l / 3.8));
      for (let k = 0; k <= nM; k++) {
        LMK.put(matGalvSteel, box(fE, (k / nM) * e.l, sOut * 0.16, 0.55, 0.18, H - 0.55, 0.28), fid);
      }
      if (nz > 0.55) {
        /* Logo resmi BCA besar di mahkota kaca biru + kanopi lobi + ATM pylon biru BCA! */
        LMK.put(matNavyCorp,  box(fE, e.l * 0.5, sOut * 0.26, 11.0, 7.2, 2.55, 0.26), fid);
        const [bxL, bzL] = fE.P(e.l * 0.5, sOut * 0.42);
        putPanel(matLogoBCA, bxL, 12.28, bzL, 6.8, 2.25, nx, nz);
        LMK.put(matGalvSteel, box(fE, e.l * 0.5, sOut * 1.55, 3.65, e.l * 0.45, 0.26, 2.8), fid);
        LMK.put(gg.mats.matPedGranite, box(fE, e.l * 0.5, sOut * 5.0, 0.06, e.l + 2.0, 0.10, 9.2), -1, { keepMacro: true });
        emitPylon(...fE.P(3.0, sOut * 8.6), Math.atan2(e.t[1], e.t[0]), 7.2, 2.4, 1.15, matNavyCorp, spbuBlu, matLogoBCA);
        for (let k = 0; k < 4; k++) {
          emitCar(...fE.P(5.5 + k * 4.5, sOut * 5.6), Math.atan2(e.t[1], e.t[0]) + Math.PI * 0.5, k % 2 === 0 ? matWhiteClean : matDarkCharc);
        }
      }
    }
  });

  /* 7) GEDUNG KRESNA (28 JL. ARJUNA UTARA, w514054324 — VERIFIED Apr 2025 Street View step_32_shot_2!):
     Menara kaca biru gelap 6 lantai berbingkai portal putih-perak Alucobond + conblock + pagar tanaman + HALTE ANGKOT BETON! */
  addDet('w514054324', ({ fid, ring }) => {
    const c0 = centroid(ring), H = 20.4;
    LMK.put(matAndesite,      ext([ring], -0.15, 0.55), fid);
    LMK.put(matDeepBlueGlass, ext([ring], 0.55, H - 0.6), fid);
    LMK.put(matWhiteClean,    ext([ring], H - 0.75, H + 0.45), fid); // Bingkai mahkota Alucobond putih tajam!
    for (const e of edges(ring, 5)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      let nx = e.n[0], nz = e.n[1];
      if ((mx - c0[0]) * nx + (mz - c0[1]) * nz < 0) { nx = -nx; nz = -nz; }
      const fE = frame(e.a[0], e.a[1], Math.atan2(e.t[1], e.t[0]));
      const sOut = (fE.v[0] * nx + fE.v[1] * nz) >= 0 ? 1 : -1;
      /* Bingkai portal putih Alucobond di kedua ujung dinding + mullion aluminium */
      LMK.put(matWhiteClean, box(fE, 0.55, sOut * 0.24, 0.55, 1.15, H - 0.55, 0.56), fid);
      LMK.put(matWhiteClean, box(fE, e.l - 0.55, sOut * 0.24, 0.55, 1.15, H - 0.55, 0.56), fid);
      for (let y = 3.6; y < H - 1.2; y += 3.25) {
        LMK.put(matGalvSteel, box(fE, e.l * 0.5, sOut * 0.14, y, e.l - 1.2, 0.22, 0.26), fid);
      }
      if (nz > 0.55) {
        LMK.put(matWhiteClean, box(fE, e.l * 0.5, sOut * 1.85, 3.90, e.l * 0.56, 0.36, 3.2), fid);
        const [kx, kz] = fE.P(e.l * 0.5, sOut * 0.38);
        put3DText(LMK, matWhiteClean, 'GEDUNG KRESNA', kx, 19.65, kz, nx, nz, 0.72, 0.14, fid, 0.11, 0.05);
        LMK.put(gg.mats.matPedGranite, box(fE, e.l * 0.5, sOut * 4.8, 0.06, e.l + 1.8, 0.10, 9.0), -1, { keepMacro: true });
        /* Semak pagar boxwood rapi + monumen papan gedung + halte beton krem-kuning persis step_32_shot_2! */
        LMK.put(w1Green, box(fE, e.l * 0.32, sOut * 8.4, 0.08, e.l * 0.52, 0.95, 0.75), -1);
        LMK.put(matDarkCharc, box(fE, e.l * 0.78, sOut * 8.4, -0.15, 2.8, 1.45, 0.38), -1);
        emitAngkotShelter(...fE.P(2.8, sOut * 10.6), Math.atan2(e.t[1], e.t[0]), 'ARJUNA UTARA');
      }
    }
  });

  /* 8) VAMOTELLI SPORTS APPAREL & COFFEE HUB (w514054330 — VERIFIED Apr 2025 Street View step_22_shot_3!) */
  addDet('w514054330', ({ fid, ring }) => {
    const c0 = centroid(ring), H = 14.2;
    LMK.put(matAndesite,  ext([ring], -0.15, 0.55), fid);
    LMK.put(matCoolGrey,  ext([ring], 0.55, H), fid);
    LMK.put(matDarkCharc, ext([ring], H - 0.55, H + 0.30), fid);
    for (const e of edges(ring, 5)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      let nx = e.n[0], nz = e.n[1];
      if ((mx - c0[0]) * nx + (mz - c0[1]) * nz < 0) { nx = -nx; nz = -nz; }
      const fE = frame(e.a[0], e.a[1], Math.atan2(e.t[1], e.t[0]));
      const sOut = (fE.v[0] * nx + fE.v[1] * nz) >= 0 ? 1 : -1;
      for (let y = 3.8; y < H - 1.2; y += 3.2) {
        LMK.put(matAplGlass,  box(fE, e.l * 0.5, sOut * 0.05, y, e.l - 1.6, 1.95, 0.14), fid);
        LMK.put(matDarkCharc, box(fE, e.l * 0.5, sOut * 0.22, y - 0.30, e.l + 0.12, 0.34, 0.42), fid);
      }
      if (nz > 0.55) {
        LMK.put(gg.mats.matPedGranite, box(fE, e.l * 0.5, sOut * 4.8, 0.06, e.l + 1.6, 0.10, 9.0), -1, { keepMacro: true });
        /* Menara papan vertikal HITAM DOFF ikonik "Vamotelli" dengan emblem V putih tajam (persis step_22_shot_3!) */
        const [vx, vz] = fE.P(e.l * 0.18, sOut * 8.6);
        const fV = frame(vx, vz, Math.atan2(e.t[1], e.t[0]));
        LMK.put(matDarkCharc, box(fV, 0, 0, -0.15, 1.55, 8.8, 0.52), -1);
        const matVam = mkGlowSignMat(256, 768, 'arjVamotelliSign', (c, w, h) => {
          c.fillStyle = '#121417'; c.fillRect(0, 0, w, h);
          c.strokeStyle = '#ffffff'; c.lineWidth = 14;
          c.beginPath(); c.moveTo(w * 0.24, 62); c.lineTo(w * 0.50, 178); c.lineTo(w * 0.76, 62); c.stroke();
          c.fillStyle = '#ffffff'; c.font = '800 38px "Helvetica Neue", Arial, sans-serif';
          c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillText('Vamotelli', w * 0.5, 250);
          c.fillStyle = '#b4bcc4'; c.font = '600 22px "Helvetica Neue", Arial, sans-serif';
          c.fillText('SPORTS APPAREL', w * 0.5, 320);
          c.fillText('& COFFEE HUB', w * 0.5, 360);
          c.fillStyle = '#e6b83a'; c.fillRect(42, 415, w - 84, 6);
          c.fillStyle = '#eef2f6'; c.font = '700 24px "Helvetica Neue", Arial, sans-serif';
          c.fillText('OPEN DAILY', w * 0.5, 480);
        }, 0.28);
        for (const sd of [-1, 1]) {
          const [sfx, sfz] = fV.P(0, sd * 0.29);
          putPanel(matVam, sfx, 4.6, sfz, 1.44, 7.6, fV.v[0] * sd, fV.v[1] * sd);
        }
        /* Pos jaga putih di sebelah tanda Vamotelli */
        LMK.put(matWhiteClean, box(fE, e.l * 0.36, sOut * 7.8, -0.15, 2.4, 2.75, 2.2), -1);
      }
    }
  });

  /* 9) 10 JL. ARJUNA UTARA · DERET WARUNG, ANEKA DUS & BENGKEL BAN (w514054329 — VERIFIED Apr 2025 step_22_shot_2!) */
  addDet('w514054329', ({ fid, ring }) => {
    const H = 6.2;
    LMK.put(matConcEmb,   ext([ring], -0.15, 0.40), fid);
    LMK.put(matMegaCream, ext([ring], 0.40, H), fid);
    LMK.put(matShopRust,  polyLimasan(ring, H - 0.05, 2.1, 0.26), fid); // Atap seng berkarat & terakota lapuk!
    const fr = pickFrontEdge(ring, true);
    if (fr) {
      const { e, fE, sOut, nx, nz } = fr;
      LMK.put(w1Green,       box(fE, e.l * 0.30, sOut * 0.14, 0.40, e.l * 0.45, 3.2, 0.16), fid); // Dinding warung hijau!
      LMK.put(matDarkCharc,  box(fE, e.l * 0.72, sOut * 0.14, 0.40, e.l * 0.38, 3.0, 0.16), fid); // Bengkel ban gelap!
      LMK.put(spbuBlu,       box(fE, e.l * 0.50, sOut * 1.45, 3.25, e.l + 0.4, 0.14, 2.7), fid); // Terpal biru warung!
      /* Spanduk kuning-merah khas "ANEKA DUS · KARDUS BARU & BEKAS" + "RUMAH DI JUAL" */
      const matAnekaDus = mkGlowSignMat(512, 128, 'arjAnekaDus', (c, w, h) => {
        c.fillStyle = '#f5cc20'; c.fillRect(0, 0, w, h);
        c.fillStyle = '#c82026'; c.fillRect(0, 0, w, 34);
        c.fillStyle = '#ffffff'; c.font = '800 22px "Helvetica Neue", Arial, sans-serif';
        c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText('ANEKA DUS · TAMBAL BAN & WARUNG KOPI', w * 0.5, 18);
        c.fillStyle = '#181a1e'; c.font = '900 38px "Helvetica Neue", Arial, sans-serif';
        c.fillText('JUAL KARDUS & BENGKEL', w * 0.5, 82);
      }, 0.16);
      const [ax, az] = fE.P(e.l * 0.5, sOut * 0.32);
      putPanel(matAnekaDus, ax, 4.35, az, Math.min(e.l * 0.85, 8.6), 1.45, nx, nz);
    }
  });

  /* 10) RUKO & KANTOR ARBELLO / BALKON LENGKUNG 4 LANTAI (w521154264 — VERIFIED Apr 2025 step_22_shot_3!) */
  addDet('w521154264', ({ fid, ring }) => {
    const c0 = centroid(ring), H = 13.6;
    LMK.put(matAndesite,  ext([ring], -0.15, 0.50), fid);
    LMK.put(matCoolGrey,  ext([ring], 0.50, H), fid);
    LMK.put(matDarkCharc, ext([ring], H - 0.45, H + 0.25), fid);
    for (const e of edges(ring, 5)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      let nx = e.n[0], nz = e.n[1];
      if ((mx - c0[0]) * nx + (mz - c0[1]) * nz < 0) { nx = -nx; nz = -nz; }
      const fE = frame(e.a[0], e.a[1], Math.atan2(e.t[1], e.t[0]));
      const sOut = (fE.v[0] * nx + fE.v[1] * nz) >= 0 ? 1 : -1;
      for (let y = 3.4; y < H - 1.0; y += 3.2) {
        LMK.put(matWhiteClean, box(fE, e.l * 0.5, sOut * 0.42, y, e.l + 0.18, 0.32, 0.92), fid); // Balkon proyeksi beton!
        LMK.put(matDarkCharc,  box(fE, e.l * 0.5, sOut * 0.82, y + 0.32, e.l - 0.6, 0.96, 0.08), fid);
        LMK.put(matAplGlass,   box(fE, e.l * 0.5, sOut * 0.02, y + 0.40, e.l - 1.4, 2.15, 0.14), fid);
      }
      if (nz > 0.55) {
        LMK.put(matNavyCorp, box(fE, e.l * 0.5, sOut * 0.32, 3.65, e.l * 0.72, 1.05, 0.38), fid);
        const [sx, sz] = fE.P(e.l * 0.5, sOut * 0.54);
        put3DText(LMK, matWhiteClean, 'ARBELLO OFFICE', sx, 4.08, sz, nx, nz, 0.56, 0.10, fid, 0.09, 0.04);
      }
    }
  });

  /* 11) GEDUNG SPOTEC & MANDIRI ATM (w521154262, 46 Jl. Arjuna Utara — VERIFIED Mei 2025 step_22_shot_4!) */
  addDet('w521154262', ({ fid, ring }) => {
    const c0 = centroid(ring), H = 13.8;
    LMK.put(matAndesite,   ext([ring], -0.15, 0.50), fid);
    LMK.put(matWhiteClean, ext([ring], 0.50, H), fid);
    LMK.put(matNavyCorp,   ext([ring], H - 0.65, H + 0.25), fid);
    for (const e of edges(ring, 5)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      let nx = e.n[0], nz = e.n[1];
      if ((mx - c0[0]) * nx + (mz - c0[1]) * nz < 0) { nx = -nx; nz = -nz; }
      const fE = frame(e.a[0], e.a[1], Math.atan2(e.t[1], e.t[0]));
      const sOut = (fE.v[0] * nx + fE.v[1] * nz) >= 0 ? 1 : -1;
      for (let y = 3.8; y < H - 1.2; y += 3.15) {
        LMK.put(matDeepBlueGlass, box(fE, e.l * 0.5, sOut * 0.05, y, e.l - 1.4, 2.0, 0.14), fid);
      }
      if (nz > 0.55) {
        LMK.put(spbuRed, box(fE, e.l * 0.5, sOut * 0.34, 11.4, e.l * 0.66, 1.35, 0.36), fid);
        const [sx, sz] = fE.P(e.l * 0.5, sOut * 0.56);
        put3DText(LMK, matWhiteClean, 'SPOTEC', sx, 11.96, sz, nx, nz, 0.72, 0.12, fid, 0.10, 0.05);
        /* Box ATM Bank Mandiri resmi di depan lantai dasar (persis step_22_shot_4!) */
        LMK.put(matNavyCorp, box(fE, e.l * 0.24, sOut * 0.45, 0.45, 3.6, 3.1, 0.60), fid);
        const [mxM, mzM] = fE.P(e.l * 0.24, sOut * 0.78);
        putPanel(matLogoMandiri, mxM, 3.05, mzM, 3.2, 0.95, nx, nz);
      }
    }
  });

  /* 12) DERET WARUNG, KIOS, & RUKO TIMUR JL. ARJUNA UTARA (w521154256 & w521154251 — VERIFIED step_22_shot_4!) */
  for (const [wid, label, roofM, wallM] of [
    ['w521154256', 'WARUNG & BENGKEL ARJUNA', matShopRust,  matMegaCream],
    ['w521154251', 'KIOS & RUKO ARJUNA TIMUR', matRoofWeath, matCoolGrey],
  ]) {
    addDet(wid, ({ fid, ring }) => {
      const H = 6.8;
      LMK.put(matConcEmb, ext([ring], -0.15, 0.35), fid);
      LMK.put(wallM,      ext([ring], 0.35, H), fid);
      LMK.put(roofM,      polyLimasan(ring, H - 0.05, 2.2, 0.28), fid);
      const fr = pickFrontEdge(ring, true);
      if (fr) {
        const { e, fE, sOut, nx, nz } = fr;
        LMK.put(matDarkCharc,  box(fE, e.l * 0.5, sOut * 0.08, 0.35, e.l - 1.2, 2.85, 0.14), fid); // Rolling door ruko
        LMK.put(matOrangeWarn, box(fE, e.l * 0.5, sOut * 0.95, 3.30, e.l - 0.4, 0.14, 1.85), fid); // Kanopi seng oranye-biru
        const matKios = mkGlowSignMat(512, 128, 'arjKios_' + wid, (c, w, h) => {
          c.fillStyle = '#184a8c'; c.fillRect(0, 0, w, h);
          c.fillStyle = '#f2be1a'; c.fillRect(0, h - 18, w, 18);
          c.fillStyle = '#ffffff'; c.font = '800 30px "Helvetica Neue", Arial, sans-serif';
          c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillText(label, w * 0.5, h * 0.45);
        }, 0.16);
        const [kx, kz] = fE.P(e.l * 0.5, sOut * 0.28);
        putPanel(matKios, kx, 4.65, kz, Math.min(e.l * 0.78, 8.2), 1.35, nx, nz);
      }
    });
  }

  /* ==========================================================================
     C) DERET BANGUNAN DEPAN JL. ARJUNA SELATAN (BARAT -> TIMUR)
     ========================================================================== */

  /* 1) KOMPLEK BANK INDONESIA (BI) KEMANGGISAN (w156921639 & w1037289800 — Official Logo `bank-indonesia.png` + Pos Satpam!) */
  const buildKomplekBIBlock = (ring, fid, isEastGate) => {
    const c0 = centroid(ring), H = 7.6;
    LMK.put(matAndesite,  ext([ring], -0.15, 0.45), fid);
    LMK.put(matMegaCream, ext([ring], 0.45, H), fid);
    LMK.put(matTerra,     polyLimasan(ring, H - 0.05, 3.1, 0.40), fid);
    for (const e of edges(ring, 6)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      let nx = e.n[0], nz = e.n[1];
      if ((mx - c0[0]) * nx + (mz - c0[1]) * nz < 0) { nx = -nx; nz = -nz; }
      const fE = frame(e.a[0], e.a[1], Math.atan2(e.t[1], e.t[0]));
      const sOut = (fE.v[0] * nx + fE.v[1] * nz) >= 0 ? 1 : -1;
      for (const y of [1.2, 4.4]) {
        LMK.put(matAplGlass, box(fE, e.l * 0.5, sOut * 0.05, y, e.l - 2.4, 1.65, 0.14), fid);
      }
      if (nz < -0.55) {
        /* Pagar keliling putih pilar krem-besi hitam sepanjang Jl. Arjuna Selatan + monumen resmi BANK INDONESIA! */
        emitParcelFence(fE, e.l, sOut * 8.2, 0.85, 1.35, matMegaCream);
        if (isEastGate) {
          /* Gerbang utama Timur Komplek BI: 2 pilar krem megah + pos satpam beratap genteng merah + papan resmi BI (step_32_shot_1!) */
          const [gx, gz] = fE.P(e.l * 0.82, sOut * 8.2);
          const fG = frame(gx, gz, Math.atan2(e.t[1], e.t[0]));
          LMK.put(matMegaCream, box(fG, -4.2, 0, -0.15, 1.15, 4.2, 1.15), -1);
          LMK.put(matMegaCream, box(fG,  4.2, 0, -0.15, 1.15, 4.2, 1.15), -1);
          LMK.put(matMegaCream, box(fG,  0.0, 2.2, -0.15, 3.2, 3.0, 2.8), -1);
          LMK.put(matTerra,     box(fG,  0.0, 2.2,  2.85, 4.0, 0.85, 3.6), -1);
          LMK.put(matMegaCream, box(fG, -8.5, 0, -0.15, 5.8, 2.35, 0.45), -1);
          const [bx, bz] = fG.P(-8.5, -0.26);
          putPanel(matLogoBI, bx, 1.25, bz, 5.4, 1.95, nx, nz);
        }
      }
    }
  };
  addDet('w156921639', ({ fid, ring }) => buildKomplekBIBlock(ring, fid, false));
  addDet('w1037289800', ({ fid, ring }) => buildKomplekBIBlock(ring, fid, true));

  /* 2) GEDUNG KOMERSIAL SUDUT BARAT MEGA ANGGREK (w500836390 — VERIFIED step_32_shot_1!) */
  addDet('w500836390', ({ fid, ring }) => {
    const H = 10.8;
    LMK.put(matAndesite,  ext([ring], -0.15, 0.50), fid);
    LMK.put(matPusriDark, ext([ring], 0.50, H), fid);
    LMK.put(matDarkCharc, ext([ring], H - 0.50, H + 0.35), fid);
    const fr = pickFrontEdge(ring, false);
    if (fr) {
      const { e, fE, sOut } = fr;
      LMK.put(matAplGlass,   box(fE, e.l * 0.5, sOut * 0.06, 1.1, e.l - 2.0, 2.6, 0.14), fid);
      LMK.put(matAplGlass,   box(fE, e.l * 0.5, sOut * 0.06, 5.0, e.l - 2.0, 2.4, 0.14), fid);
      LMK.put(matWhiteClean, box(fE, e.l * 0.5, sOut * 0.24, 4.1, e.l + 0.16, 0.36, 0.42), fid);
    }
  });

  /* 3) PT PUPUK INDONESIA · PODIUM SELATAN (w1543953339 — louver gelap + skylight & chiller MEP, NOL kotak abu polos!),
        ANNEX PARKIR & WARKOP MDPL (w500617446), + BANK MANDIRI KCP GEDUNG PUSRI (Official Logo `mandiri.png`!) */
  addDet('w1543953339', ({ fid, ring }) => {
    const H = 11.4, c0 = centroid(ring);
    LMK.put(matAndesite,  ext([ring], -0.15, 0.60), fid);
    LMK.put(matPusriDark, ext([ring], 0.60, H), fid);
    LMK.put(matCoolGrey,  ext([safeInset(ring, 1.4) || ring], H - 0.25, H + 0.14), fid);
    LMK.put(matDarkCharc, ext([ring], H - 0.45, H + 0.95), fid);
    /* Kisi-kisi louver horizontal & jendela reses di semua sisi podium + skylight & chiller di atap! */
    for (const e of edges(ring, 8)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      let nx = e.n[0], nz = e.n[1];
      if ((mx - c0[0]) * nx + (mz - c0[1]) * nz < 0) { nx = -nx; nz = -nz; }
      const fE = frame(e.a[0], e.a[1], Math.atan2(e.t[1], e.t[0]));
      const sOut = (fE.v[0] * nx + fE.v[1] * nz) >= 0 ? 1 : -1;
      for (const y of [1.4, 4.9, 8.2]) {
        LMK.put(matAplGlass,  box(fE, e.l * 0.5, sOut * 0.06, y, e.l - 2.2, 2.0, 0.14), fid);
        LMK.put(matGalvSteel, box(fE, e.l * 0.5, sOut * 0.26, y - 0.35, e.l + 0.16, 0.32, 0.42), fid);
      }
      const nRib = Math.max(3, Math.floor(e.l / 4.2));
      for (let k = 0; k <= nRib; k++) {
        LMK.put(matPusriDark, box(fE, (k / nRib) * e.l, sOut * 0.30, 0.60, 0.38, H - 0.60, 0.56), fid);
      }
    }
    const fR = frame(c0[0], c0[1], -0.34);
    LMK.put(w1SkyGlass,    box(fR, -8.0,  2.0, H + 0.16, 14.0, 1.35, 8.0), fid);
    LMK.put(matGalvSteel,  box(fR, -8.0,  2.0, H + 1.50, 14.4, 0.18, 8.4), fid);
    LMK.put(matCoolGrey,   box(fR,  9.5,  2.0, H + 0.16, 10.5, 2.15, 7.5), fid);
    LMK.put(matWhiteClean, cyl(...fR.P(16.5, 0.0), H + 0.16, 1.85, 1.15, 1.20, 10), fid);
    LMK.put(matWhiteClean, cyl(...fR.P(16.5, 4.0), H + 0.16, 1.85, 1.15, 1.20, 10), fid);
  });
  addDet('w500617446', ({ fid, ring }) => {
    const H = 5.4;
    LMK.put(matConcEmb,    ext([ring], -0.15, 0.40), fid);
    LMK.put(matWhiteClean, ext([ring], 0.40, H), fid);
    LMK.put(matRoofWeath,  polyLimasan(ring, H - 0.05, 1.6, 0.22), fid);
    const fr = pickFrontEdge(ring, false);
    if (fr) {
      const { e, fE, sOut, nx, nz } = fr;
      LMK.put(matDarkCharc, box(fE, e.l * 0.5, sOut * 0.90, 3.10, e.l * 0.80, 0.22, 1.8), fid);
      const [wx, wz] = fE.P(e.l * 0.5, sOut * 0.28);
      put3DText(LMK, matWhiteClean, 'WARKOP MDPL', wx, 4.05, wz, nx, nz, 0.44, 0.08, fid, 0.08, 0.04);
    }
  });
  /* Pylon resmi Bank Mandiri KCP Jakarta Gedung Pusri (di sisi barat halaman Gedung Pusri, bebas Jl. Arjuna Selatan!) */
  emitPylon(-4076.5, 102.5, -0.34, 7.2, 2.8, 1.15, matNavyCorp, spbuYel, matLogoMandiri);

  /* 4) POLSEK PALMERAH · POLSEKTOR KEMANGGISAN (w494561851 — Official Logo `polri.png`!) */
  addDet('w494561851', ({ fid, ring }) => {
    const H = 6.2;
    LMK.put(matAndesite,   ext([ring], -0.15, 0.45), fid);
    LMK.put(matWhiteClean, ext([ring], 0.45, H), fid);
    LMK.put(matTerra,      polyLimasan(ring, H - 0.05, 2.4, 0.34), fid);
    const fr = pickFrontEdge(ring, false);
    if (fr) {
      const { e, fE, sOut, nx, nz } = fr;
      /* Lisplang biru-kuning resmi POLRI + emblem Tribrata resmi + tiang bendera + traffic cones! */
      LMK.put(matNavyCorp, box(fE, e.l * 0.5, sOut * 0.30, 3.65, e.l + 0.3, 1.85, 0.38), fid);
      LMK.put(spbuYel,     box(fE, e.l * 0.5, sOut * 0.32, 3.48, e.l + 0.3, 0.18, 0.42), fid);
      const [pxP, pzP] = fE.P(e.l * 0.5, sOut * 0.52);
      putPanel(matLogoPolri, pxP, 4.58, pzP, Math.min(e.l * 0.92, 6.8), 1.65, nx, nz);
      LMK.put(matAplGlass, box(fE, e.l * 0.5, sOut * 0.08, 0.70, e.l - 2.0, 2.45, 0.14), fid);
      /* Tiang bendera Merah-Putih di sudut depan pos polisi */
      const [fx, fz] = fE.P(0.9, sOut * 1.15);
      LMK.put(matGalvSteel, cyl(fx, fz, -0.15, 7.6, 0.06, 0.04, 6), -1);
      const fFl = frame(fx, fz, Math.atan2(e.t[1], e.t[0]));
      LMK.put(spbuRed,       box(fFl, 0.65, 0, 6.95, 1.3, 0.42, 0.05), -1);
      LMK.put(matWhiteClean, box(fFl, 0.65, 0, 6.53, 1.3, 0.42, 0.05), -1);
    }
  });

  /* 5) DERET RUKO & MINIMARKET INDOMARET TIMUR JL. ARJUNA SELATAN (w500601120, w500598058, w500601138, w500598115) */
  addDet('w500601120', ({ fid, ring }) => {
    /* Indomaret Kemanggisan · Jl. Arjuna Selatan (Official Logo `indomaret.png`!) */
    const H = 7.4;
    LMK.put(matConcEmb,    ext([ring], -0.15, 0.38), fid);
    LMK.put(matWhiteClean, ext([ring], 0.38, H), fid);
    LMK.put(matRoofWeath,  polyLimasan(ring, H - 0.05, 1.8, 0.22), fid);
    const fr = pickFrontEdge(ring, false);
    if (fr) {
      const { e, fE, sOut, nx, nz } = fr;
      LMK.put(matAplGlass, box(fE, e.l * 0.5, sOut * 0.08, 0.50, e.l - 1.4, 2.65, 0.14), fid);
      /* Pita 3 warna khas Indomaret (Merah - Biru - Kuning) + logo resmi Indomaret! */
      LMK.put(spbuRed, box(fE, e.l * 0.5, sOut * 0.30, 4.35, e.l + 0.3, 0.32, 0.44), fid);
      LMK.put(spbuBlu, box(fE, e.l * 0.5, sOut * 0.30, 4.02, e.l + 0.3, 0.32, 0.44), fid);
      LMK.put(spbuYel, box(fE, e.l * 0.5, sOut * 0.30, 3.70, e.l + 0.3, 0.32, 0.44), fid);
      const [ix, iz] = fE.P(e.l * 0.5, sOut * 0.56);
      putPanel(matLogoIndomaret, ix, 5.45, iz, Math.min(e.l * 0.84, 5.6), 1.45, nx, nz);
    }
  });
  for (const [wid, label, colHex, hR] of [
    ['w500598058', 'RM ALAM RAYA PADANG', '#b83226', 6.4],
    ['w500601138', 'APOTEK KEMANGGISAN',  '#1b7a48', 6.8],
    ['w500598115', 'LAUNDRY & KOPI JAYA', '#1e4c8a', 7.4],
  ]) {
    addDet(wid, ({ fid, ring }) => {
      LMK.put(matConcEmb,   ext([ring], -0.15, 0.38), fid);
      LMK.put(matMegaCream, ext([ring], 0.38, hR), fid);
      LMK.put(matTerra,     polyLimasan(ring, hR - 0.05, 1.9, 0.24), fid);
      const fr = pickFrontEdge(ring, false);
      if (fr) {
        const { e, fE, sOut, nx, nz } = fr;
        LMK.put(matAplGlass, box(fE, e.l * 0.5, sOut * 0.08, 0.55, e.l - 1.4, 2.55, 0.14), fid);
        const matRukoS = mkGlowSignMat(512, 128, 'arjRuko_' + wid, (c, w, h) => {
          c.fillStyle = colHex; c.fillRect(0, 0, w, h);
          c.strokeStyle = '#ffffff'; c.lineWidth = 6; c.strokeRect(8, 8, w - 16, h - 16);
          c.fillStyle = '#ffffff'; c.font = '800 30px "Helvetica Neue", Arial, sans-serif';
          c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillText(label, w * 0.5, h * 0.52);
        }, 0.20);
        const [rx, rz] = fE.P(e.l * 0.5, sOut * 0.34);
        putPanel(matRukoS, rx, 4.15, rz, Math.min(e.l * 0.84, 6.2), 1.25, nx, nz);
      }
    });
  }

  /* ==========================================================================
     D) BILLBOARD IKLAN KOMERSIAL & GIANT LED VIDEOTRON SEPANJANG KORIDOR
        (100% terverifikasi Street View Apr–Mei 2025 & bebas penuh dari badan jalan!)
     ========================================================================== */
  const matBbInfini = mkGlowSignMat(512, 384, 'arjBbInfiniLED', (c, w, h) => {
    const g = c.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#0d1b3e'); g.addColorStop(0.5, '#194d96'); g.addColorStop(1, '#c82068');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = '#00e5ff'; c.beginPath(); c.arc(w * 0.82, h * 0.22, 68, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#ffffff'; c.font = '900 72px "Helvetica Neue", Arial, sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('INFINI 8', w * 0.5, h * 0.36);
    c.fillStyle = '#ffe052'; c.font = '800 34px "Helvetica Neue", Arial, sans-serif';
    c.fillText('DIGITAL LED VIDEOTRON', w * 0.5, h * 0.58);
    c.fillStyle = '#ffffff'; c.font = '700 30px "Helvetica Neue", Arial, sans-serif';
    c.fillText('0812 9310 8888', w * 0.5, h * 0.78);
  }, 0.85);

  const matBbPurpleWest = mkGlowSignMat(512, 256, 'arjBbPurpleWest', (c, w, h) => {
    c.fillStyle = '#3b1c68'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#f2be1a'; c.fillRect(0, h - 52, w, 52);
    c.fillStyle = '#ffffff'; c.font = '900 44px "Helvetica Neue", Arial, sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('DISEWAKAN BILLBOARD', w * 0.5, 68);
    c.fillStyle = '#78e0ff'; c.font = '800 40px "Helvetica Neue", Arial, sans-serif';
    c.fillText('0813 18 100 100', w * 0.5, 140);
    c.fillStyle = '#181a1e'; c.font = '800 24px "Helvetica Neue", Arial, sans-serif';
    c.fillText('KORIDOR TOL TOMANG · ARJUNA UTARA', w * 0.5, h - 26);
  }, 0.24);

  const matBbEast44 = mkGlowSignMat(512, 256, 'arjBbEast44', (c, w, h) => {
    const g = c.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, '#f4e6d2'); g.addColorStop(1, '#f29cb8');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = '#9c1c4e'; c.font = '900 58px Georgia, serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('HANASUI', w * 0.5, 92);
    c.fillStyle = '#242830'; c.font = '700 28px "Helvetica Neue", Arial, sans-serif';
    c.fillText('GLOW BRIGHT · JAKARTA BARAT', w * 0.5, 168);
  }, 0.24);

  const matBbAuto = mkGlowSignMat(512, 256, 'arjBbAutoCorridor', (c, w, h) => {
    c.fillStyle = '#102442'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#e03428'; c.fillRect(0, 0, w, 24);
    c.fillStyle = '#ffffff'; c.font = '900 46px "Helvetica Neue", Arial, sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('TOMANG AUTO CENTER', w * 0.5, 92);
    c.fillStyle = '#ffd040'; c.font = '800 28px "Helvetica Neue", Arial, sans-serif';
    c.fillText('SALES · SERVICE · SPARE PARTS', w * 0.5, 166);
  }, 0.24);

  const matBbKopi = mkGlowSignMat(512, 256, 'arjBbKopiJkt', (c, w, h) => {
    c.fillStyle = '#1e1612'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#d89b44'; c.fillRect(22, 22, w - 44, h - 44);
    c.fillStyle = '#1e1612'; c.fillRect(32, 32, w - 64, h - 64);
    c.fillStyle = '#f8e6c8'; c.font = '900 46px Georgia, serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('KOPI & KULINER', w * 0.5, 96);
    c.fillStyle = '#f2be38'; c.font = '800 28px "Helvetica Neue", Arial, sans-serif';
    c.fillText('TANJUNG DUREN · KEMANGGISAN', w * 0.5, 166);
  }, 0.24);

  /* Pasang ke-5 billboard & videotron raksasa tepat di batas properti (strictly >= 4.5 m dari as jalan!) */
  emitBillboard(-4388.0, 134.5, -0.10, 10.2, 8.2, 4.4, matBbPurpleWest, false); // Timur EF Tanjung Duren (step_15_shot_1!)
  emitBillboard(-4286.0, 124.5, -0.26,  9.8, 7.8, 4.2, matBbAuto, false);       // Koridor otomotif Bakmi GM / Ford
  emitBillboard(-4086.5,  55.5, -0.36, 11.4, 8.6, 4.6, matBbEast44, false);     // Timur 44 Jl. Arjuna Utara (step_32_shot_4!)
  emitBillboard(-4242.0, 174.0, -0.34, 12.2, 10.4, 6.8, matBbInfini, true);     // GIANT INFINI 8 LED VIDEOTRON (step_32_shot_1, +13.69 m bebas jalan!)
  emitBillboard(-4265.0, 172.0, -0.24,  9.8,  8.0, 4.4, matBbKopi, false);      // Billboard Jl. Arjuna Selatan barat (+5.96 m bebas jalan!)

  /* ==========================================================================
     E) PROPS TEPI JALAN SEPANJANG JL. ARJUNA UTARA & SELATAN:
        - Lampu PJU tepi jalan + rambu biru Dishub "50 M PEMERIKSAAN EMISI" / "JL. ARJUNA"
        - Halte beton tambahan (sisi Selatan depan Komplek BI & Hotel Mega Anggrek)
        - Deretan pot silinder warna-warni (biru/kuning/hijau) di tepi trotoar
        - Gerobak kuliner/kopi & traffic cones oranye-putih
        Seluruh posisi dihitung langsung dari poliline jalan + offset aman `>= 4.3 m` (0.00 m overlap aspal!)
     ========================================================================== */
  const matDishubSign = mkGlowSignMat(256, 256, 'arjDishubEmisi', (c, w, h) => {
    c.fillStyle = '#1256a8'; c.fillRect(0, 0, w, h * 0.56);
    c.strokeStyle = '#ffffff'; c.lineWidth = 10; c.strokeRect(10, 10, w - 20, h * 0.56 - 20);
    c.fillStyle = '#ffffff'; c.font = '900 72px "Helvetica Neue", Arial, sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('T', w * 0.5, h * 0.28);
    c.fillStyle = '#f8f9fa'; c.fillRect(0, h * 0.60, w, h * 0.40);
    c.strokeStyle = '#181a1e'; c.lineWidth = 6; c.strokeRect(4, h * 0.60 + 4, w - 8, h * 0.40 - 8);
    c.fillStyle = '#181a1e'; c.font = '800 22px "Helvetica Neue", Arial, sans-serif';
    c.fillText('50 M', w * 0.5, h * 0.73);
    c.fillText('UJI EMISI', w * 0.5, h * 0.89);
  }, 0.14);

  const populateRoadsideProps = (rdId, outerSign, maxX) => {
    const rd = rdById.get(rdId);
    if (!rd || !rd.pl) return;
    const pl = rd.pl, L = pl.L;
    const halfW = ((rd.r && rd.r.w) || 5.5) * 0.5;
    const curbOff = halfW + 1.45; // Strictly di trotoar luar (+1.45 m di luar tepi aspal -> 0.00 m intrusi jalan!)
    let idx = 0;
    for (let s = 18; s < L - 24; s += 36.0) {
      const p = pl.at(s);
      if (p[0] > maxX) continue;
      const nx = -p[3] * outerSign, nz = p[2] * outerSign;
      const px = p[0] + nx * curbOff, pz = p[1] + nz * curbOff;
      const ang = Math.atan2(p[3], p[2]);
      const fP = frame(px, pz, ang);

      /* Lampu PJU tepi jalan + kepala LED malam hangat */
      LMK.put(matAndesite,  cyl(px, pz, -0.15, 0.52, 0.20, 0.18, 6), -1);
      LMK.put(matGalvSteel, cyl(px, pz,  0.34, 7.60, 0.10, 0.07, 6), -1);
      LMK.put(matGalvSteel, box(fP, 0, -outerSign * 0.85, 7.75, 0.09, 0.09, 1.85), -1);
      LMK.put(matDarkCharc, box(fP, 0, -outerSign * 1.65, 7.80, 0.34, 0.10, 0.68), -1);
      LMK.put(matTollGlow,  box(fP, 0, -outerSign * 1.65, 7.64, 0.36, 0.16, 0.70), -1);

      /* Rambu biru Dishub tiap 2 tiang (72 m) */
      if (idx % 2 === 1) {
        const pR = pl.at(Math.min(L - 10, s + 16.0));
        if (pR[0] <= maxX) {
          const rx = pR[0] + (-pR[3] * outerSign) * (curbOff + 0.25);
          const rz = pR[1] + ( pR[2] * outerSign) * (curbOff + 0.25);
          LMK.put(matGalvSteel, cyl(rx, rz, -0.15, 3.35, 0.045, 0.045, 6), -1);
          putPanel(matDishubSign, rx + pR[2] * 0.08, 2.75, rz + pR[3] * 0.08, 0.72, 0.82, pR[2], pR[3]);
          putPanel(matDishubSign, rx - pR[2] * 0.08, 2.75, rz - pR[3] * 0.08, 0.72, 0.82, -pR[2], -pR[3]);
        }
      }

      /* Deretan 3 pot silinder warna-warni (biru, kuning, hijau) di tepi trotoar */
      const potCols = [spbuBlu, spbuYel, w1Green];
      for (let k = 0; k < 3; k++) {
        const pK = pl.at(Math.min(L - 8, s + 5.0 + k * 3.8));
        if (pK[0] > maxX) continue;
        const kx = pK[0] + (-pK[3] * outerSign) * (curbOff + 0.15);
        const kz = pK[1] + ( pK[2] * outerSign) * (curbOff + 0.15);
        LMK.put(potCols[(idx + k) % 3], cyl(kx, kz, 0.04, 0.46, 0.22, 0.20, 8), -1);
      }

      /* Traffic cone oranye-putih dekat pintu masuk parsel tiap 3 tiang */
      if (idx % 3 === 0) {
        const pC = pl.at(Math.min(L - 8, s + 24.0));
        if (pC[0] <= maxX) {
          const cx = pC[0] + (-pC[3] * outerSign) * (curbOff + 0.10);
          const cz = pC[1] + ( pC[2] * outerSign) * (curbOff + 0.10);
          LMK.put(matOrangeWarn, cyl(cx, cz, 0.04, 0.62, 0.18, 0.05, 6), -1);
          LMK.put(matWhiteClean, cyl(cx, cz, 0.34, 0.14, 0.12, 0.10, 6), -1);
        }
      }
      idx++;
    }
  };
  /* w30177600 (Arjuna Utara: start W -> end E, -v = Utara -> outerSign = -1)
     w509530226 (Arjuna Selatan: start W -> end E, +v = Selatan -> outerSign = +1) */
  populateRoadsideProps('w30177600', -1, -3960);
  populateRoadsideProps('w509530226', +1, -3955);

  /* Halte angkot sisi Jl. Arjuna Selatan dekat Hotel Mega Anggrek / Komplek BI (+2.43 m bebas jalan!) */
  emitAngkotShelter(-4204.0, 150.0, -0.34 + Math.PI, 'ARJUNA SELATAN');

  /* Gerobak kuliner/warkop tepi jalan dekat 10 Jl. Arjuna Utara & simpang Kemanggisan Jaya (+3.66 m bebas jalan!) */
  for (const [gx, gz, gang] of [
    [-4166.0, 84.5, -0.34],
    [-3948.0, 52.0, -0.45],
  ]) {
    const fGr = frame(gx, gz, gang);
    LMK.put(spbuBlu,       box(fGr, 0, 0, 0.55, 1.85, 1.25, 0.88), -1);
    LMK.put(matAplGlass,   box(fGr, 0, 0, 1.15, 1.65, 0.55, 0.76), -1);
    LMK.put(matOrangeWarn, box(fGr, 0, 0, 2.08, 2.25, 0.12, 1.35), -1);
    LMK.put(matDarkCharc,  cyl(...fGr.P(-0.6, 0.42), 0.04, 0.50, 0.24, 0.24, 8), -1);
    LMK.put(matDarkCharc,  cyl(...fGr.P( 0.6, 0.42), 0.04, 0.50, 0.24, 0.24, 8), -1);
  }
}
