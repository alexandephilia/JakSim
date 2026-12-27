import * as THREE from 'three';
import { tubeBetween } from '../arch/tectonic-kernel.js';
import { put3DText } from './text-3d.js';
import { parkVehicle } from '../../sim/parked-cars.js';
import { isCleanSlateRoadside } from './street-lots.js';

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

  const emitMotorbike = (mx, mz, ang, colMat) => {
    const c = colMat?.color;
    parkVehicle(ctx, mx, mz, -ang, 0.08, 'moto', c ? [c.r, c.g, c.b] : null);
  };

  const emitGangCar = (cx, cz, ang, bodyMat, covered = false) => {
    parkVehicle(ctx, cx, cz, -ang, 0.08, 'car');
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

  /* Helper ZERO-Z-FIGHT recessed shell untuk seluruh bangunan Kemanggisan Jaya (inti kaca inset 0.44 m + spandrel disjoint!) */
  const emitKmjShell = (ring, fid, H, wallM, roofM, opts = {}) => {
    const {
      plinthM = matAndesite, y0 = 0.42, floorH = 3.2, spandrelH = 1.15,
      crownM = wallM, crownH = 0.65, flat = false, pilasterM = matCoolGrey,
    } = opts;
    const c0 = centroid(ring);
    const core = safeInset(ring, 0.44) || ring;
    const yBodyTop = H - crownH;
    LMK.put(plinthM, ext([ring], -0.15, y0), fid);
    LMK.put(matAplGlass, ext([core], y0, yBodyTop), fid);
    LMK.put(wallM, ext([ring], y0, Math.min(yBodyTop, y0 + 0.35)), fid);
    for (let y = y0 + floorH; y < yBodyTop - 0.3; y += floorH) {
      LMK.put(wallM, ext([ring], y, Math.min(yBodyTop, y + spandrelH)), fid);
    }
    LMK.put(crownM, ext([ring], yBodyTop, H), fid);
    for (const e of edges(ring, 5.5)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      let nx = e.n[0], nz = e.n[1];
      if ((mx - c0[0]) * nx + (mz - c0[1]) * nz < 0) { nx = -nx; nz = -nz; }
      const fE = frame(e.a[0], e.a[1], Math.atan2(e.t[1], e.t[0]));
      const sOut = (fE.v[0] * nx + fE.v[1] * nz) >= 0 ? 1 : -1;
      const nP = Math.max(2, Math.floor(e.l / 5.0));
      for (let k = 0; k <= nP; k++) {
        LMK.put(pilasterM, box(fE, (k / nP) * e.l, sOut * 0.14, y0, 0.34, H - y0, 0.38), fid);
      }
    }
    if (flat) {
      LMK.put(matCoolGrey, ext([safeInset(ring, 1.0) || core], H - 0.25, H + 0.14), fid);
      LMK.put(crownM,      hollowParapet(ring, H - 0.02, H + 0.95, 0.14, 0.68), fid);
      const fRf = frame(c0[0], c0[1], 0);
      LMK.put(matDarkCharc, box(fRf, -1.6, 0, H + 0.14, 2.2, 0.90, 1.3), fid);
      LMK.put(spbuBlu,      cyl(...fRf.P(1.8, 1.1), H + 0.14, 1.25, 0.52, 0.52, 8), fid);
    } else {
      LMK.put(roofM, polyLimasan(ring, H - 0.02, 2.3, 0.26), fid);
    }
  };

  /* 2A) M2 ENTERTAINMENT (w500604169, 71 Jl. Kemanggisan Jaya — ZERO z-fighting!) */
  addDet('w500604169', ({ fid, ring }) => {
    emitKmjShell(ring, fid, 8.4, matDarkCharc, matDarkCharc, { flat: true, pilasterM: matDarkCharc });
    const fr = pickEdgeDir(ring, -1, 0);
    if (fr) {
      const { e, fE, sOut, nx, nz } = fr;
      LMK.put(matWhiteClean, box(fE, e.l * 0.5, sOut * 0.72, 3.85, e.l + 0.2, 0.28, 1.45), fid);
      LMK.put(matDarkCharc,  box(fE, e.l * 0.5, sOut * 1.38, 4.12, e.l,       0.92, 0.08), fid);
      const matM2 = mkGlowSignMat(512, 128, 'kmjM2Ent', (c, w, h) => {
        c.fillStyle = '#14171d'; c.fillRect(0, 0, w, h);
        c.strokeStyle = '#f2be1a'; c.lineWidth = 6; c.strokeRect(8, 8, w - 16, h - 16);
        c.fillStyle = '#f2be1a'; c.font = '900 44px "Helvetica Neue", Arial, sans-serif';
        c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText('M2 ENTERTAINMENT', w * 0.5, h * 0.52);
      }, 0.36);
      const [sx, sz] = fE.P(e.l * 0.5, sOut * 0.34);
      putPanel(matM2, sx, 7.25, sz, Math.min(e.l * 0.78, 7.2), 1.35, nx, nz);
    }
  });

  /* 2B) DERET WARUNG & RUKO 69 JL. KEMANGGISAN JAYA + SISI TIMUR PARKIR PT PUPUK INDONESIA */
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
      emitKmjShell(ring, fid, H, wallM, roofM, { plinthM: matConcEmb, y0: 0.38, floorH: 3.1, spandrelH: 1.05, pilasterM: wallM });
      const fr = pickEdgeDir(ring, dirX, dirZ);
      if (fr) {
        const { e, fE, sOut, nx, nz } = fr;
        LMK.put(awningM, box(fE, e.l * 0.5, sOut * 0.85, 3.15, e.l - 0.4, 0.14, 1.75), fid);
        const matSg = mkGlowSignMat(512, 128, 'kmjShop_' + wid, (c, w, h) => {
          c.fillStyle = bgHex; c.fillRect(0, 0, w, h);
          c.fillStyle = '#f8e6a0'; c.fillRect(0, h - 16, w, 16);
          c.fillStyle = '#ffffff'; c.font = '800 32px "Helvetica Neue", Arial, sans-serif';
          c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillText(label, w * 0.5, h * 0.46);
        }, 0.22);
        const [sx, sz] = fE.P(e.l * 0.5, sOut * 0.36);
        putPanel(matSg, sx, 4.15, sz, Math.min(e.l * 0.80, 6.2), 1.15, nx, nz);
      }
    });
  }

  /* 2C) JL. KEMANGGISAN JAYA NO. 6 (w500625386) */
  addDet('w500625386', ({ fid, ring }) => {
    emitKmjShell(ring, fid, 10.2, matMegaCream, matTerra, { pilasterM: matWhiteClean });
    const fr = pickEdgeDir(ring, 0, -1);
    if (fr) {
      const { e, fE, sOut, nx, nz } = fr;
      LMK.put(matWhiteClean,  box(fE, e.l * 0.5, sOut * 2.8, -0.15, e.l + 0.4, 2.25, 0.32), -1);
      LMK.put(matBougainPink, box(fE, e.l * 0.22, sOut * 3.05, 1.15, e.l * 0.32, 1.35, 0.42), -1);
      LMK.put(matMegaCream,   box(fE, e.l * 0.84, sOut * 2.4, -0.15, 2.8, 3.0, 2.6), -1);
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

  /* 2D) WERHOUSE JAGA CITRA INTI + GANTANGAN ARJUNA + LAUNDRY UCUP BADER + KOST 27 WSBR — ZERO Z-FIGHTING! */
  for (const [wid, H, wallM, roofM, label, signBg] of [
    ['w500625353', 10.4, matMegaCream,  matShopRust,  'JAGA CITRA INTI',  '#283848'],
    ['w500628178', 10.8, matWhiteClean, matDarkCharc, 'WERHOUSE CITRA',   '#1c2c44'],
    ['w500628160',  8.2, matMegaCream,  matRoofWeath, 'GANTANGAN ARJUNA', '#1c6a40'],
    ['w500628167',  7.6, matWhiteClean, matTerra,     'LAUNDRY UCUP',     '#1462b0'],
    ['w500628156',  9.8, matMegaCream,  matTerra,     'KOST 27 WSBR',     '#b83824'],
  ]) {
    addDet(wid, ({ fid, ring }) => {
      emitKmjShell(ring, fid, H, wallM, roofM, { pilasterM: matCoolGrey });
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
        const [sx, sz] = fE.P(e.l * 0.5, sOut * 0.34);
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
    emitGangCar(-3944.0, 210.0, 1.32, matWhiteClean, false);
    emitGangCar(-3942.0, 216.0, 1.32, matCoolGrey, true);
    if (ctx.state?.EXTRA_TREES) {
      ctx.state.EXTRA_TREES.push([-3949.5, 195.0, 'ketapang_tier', 0.86, 0.9, 4, 0.10]);
      ctx.state.EXTRA_TREES.push([-3945.5, 202.5, 'tabebuya',      0.82, 0.9, 4, 0.10]);
    }
  }

  /* 2E) 53 JL. ARJUNA I — KABAYAN KOST BIRU CERAH (w500617440) & KOST BATU ALAM (w500617439) — ZERO Z-FIGHTING! */
  addDet('w500617440', ({ fid, ring }) => {
    emitKmjShell(ring, fid, 7.8, matRoyalBlue, matTerra, { plinthM: matConcEmb, crownM: matCoolGrey, crownH: 0.55, pilasterM: matRoyalBlue });
    const fr = pickEdgeDir(ring, -1, 0);
    if (fr) {
      const { e, fE, sOut, nx, nz } = fr;
      LMK.put(matCoolGrey,  box(fE, e.l * 0.5, sOut * 0.55, 3.65, e.l + 0.15, 0.28, 1.15), fid);
      LMK.put(matDarkCharc, box(fE, e.l * 0.5, sOut * 1.08, 3.92, e.l - 0.6, 0.90, 0.08), fid);
      const [kx, kz] = fE.P(e.l * 0.5, sOut * 0.34);
      put3DText(LMK, matWhiteClean, 'KABAYAN KOST', kx, 6.85, kz, nx, nz, 0.42, 0.08, fid, 0.08, 0.04);
    }
  });
  addDet('w500617439', ({ fid, ring }) => {
    emitKmjShell(ring, fid, 7.6, matStoneClad, matDarkCharc, { pilasterM: matStoneClad });
    const fr = pickEdgeDir(ring, -1, 0);
    if (fr) {
      const { e, fE, sOut } = fr;
      LMK.put(matDarkCharc, box(fE, e.l * 0.5, sOut * 0.52, 0.40, e.l - 1.2, 2.1, 0.12), fid);
    }
  });

  /* 2F) RUMDI PM (w500604068, w500604111, w500604160) & PT GONUSA PRIMA DISTRIBUSI (w500603964, w500603928) */
  for (const wid of ['w500604068', 'w500604111', 'w500604160']) {
    addDet(wid, ({ fid, ring }) => {
      emitKmjShell(ring, fid, 8.4, matMegaCream, matTerra, { pilasterM: matWhiteClean });
    });
  }
  for (const [wid, H, label] of [['w500603964', 10.6, 'PT GONUSA PRIMA'], ['w500603928', 11.4, 'GONUSA DISTRIBUSI']]) {
    addDet(wid, ({ fid, ring }) => {
      emitKmjShell(ring, fid, H, matPusriDark, matDarkCharc, { flat: true, crownM: matDarkCharc, pilasterM: matPusriDark });
      LMK.put(w1SkyGlass, ext([safeInset(ring, 5.5) || ring], H + 0.14, H + 1.25), fid);
      const fr = pickEdgeDir(ring, 1, 0);
      if (fr) {
        const { e, fE, sOut, nx, nz } = fr;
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
  const cleanRoadside = isCleanSlateRoadside(ctx);
  if (!cleanRoadside) {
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
      if (!cleanRoadside) {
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

  /* ============================================================================
     4) OVERHAUL TOTAL BLOK SEGITIGA TAMAN KELURAHAN KEMANGGISAN & KOMPLEKS VILLA
        JL. TAMAN ANGGREK – TOL MERAK – KALI GROGOL (-6.18379, 106.79228)
        VERIFIED Google Maps Satellite (step_325/328) & Street View Mei 2025 (step_343)!
        - Hapus "rumah nyasar" & 3 gedung kotak putih 4 lantai palsu -> ganti 7 villa/paviliun
          asli 1–2 lantai beratap limasan arang gelap & terakota dalam satu parsel bertembok rapi!
        - Taman Kelurahan Kemanggisan (tangga hijau, bollard kuning-putih, bangku kuning,
          huruf 3D KELURAHAN KEMANGGISAN, billboard kuning Dynamic Media, & plang Sentra Anggrek!)
     ============================================================================ */
  {
    /* 4A) 7 Bangunan Asli Kompleks Villa (100% reses kaca 0.42 m -> NOL z-fighting!) */
    const emitCompoundVilla = (ring, fid, H, wallM, roofM, rise, withPortico = false) => {
      emitKmjShell(ring, fid, H, wallM, roofM, {
        plinthM: matAndesite, y0: 0.44, floorH: 3.1, spandrelH: 1.0,
        crownM: matWhiteClean, crownH: 0.52, pilasterM: matWhiteClean,
      });
      if (withPortico) {
        const fr = pickEdgeDir(ring, 0.72, 0.68); // Menghadap tenggara ke halaman paving & Kali Grogol!
        if (fr) {
          const { e, fE, sOut } = fr;
          LMK.put(matWhiteClean, box(fE, e.l * 0.5, sOut * 2.1, 3.35, Math.min(e.l * 0.52, 8.4), 0.34, 4.2), fid);
          for (const uP of [e.l * 0.5 - 3.2, e.l * 0.5 + 3.2]) {
            LMK.put(matWhiteClean, cyl(...fE.P(uP, sOut * 3.8), -0.14, 3.50, 0.22, 0.20, 8), fid);
          }
        }
      }
    };
    addDet('w500600873', ({ fid, ring }) => emitCompoundVilla(ring, fid, 3.8, matWhiteClean, matTerra,     1.9, false));
    addDet('w500598132', ({ fid, ring }) => emitCompoundVilla(ring, fid, 4.2, matWhiteClean, matTerra,     2.2, false));
    addDet('w500598149', ({ fid, ring }) => emitCompoundVilla(ring, fid, 5.4, matMegaCream,  matDarkCharc, 3.6, true));
    addDet('w500598186', ({ fid, ring }) => emitCompoundVilla(ring, fid, 5.2, matMegaCream,  matDarkCharc, 3.2, true));
    addDet('w500598225', ({ fid, ring }) => emitCompoundVilla(ring, fid, 6.2, matMegaCream,  matDarkCharc, 4.6, true));
    addDet('w500598167', ({ fid, ring }) => emitCompoundVilla(ring, fid, 4.2, matWhiteClean, matDarkCharc, 1.9, false));
    addDet('w500598077', ({ fid, ring }) => emitCompoundVilla(ring, fid, 4.0, matWhiteClean, matTerra,     1.9, false));

    /* 4B) Parsel Kompleks Menyeluruh: hamparan taman rumput terawat + jalur driveway/courtyard conblock rapi */
    const matCmpTurf = groundMat(1, { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -1 });
    const gCmpLawn = (subdividedFlatPoly || flatPoly)([[
      [-3909.5, 16.0], [-3846.0, -34.0], [-3809.5, -2.5], [-3873.5, 69.5], [-3897.5, 76.0], [-3907.5, 29.0],
    ]], 0.065, -1);
    const aCL = gCmpLawn.attributes.aRoad;
    if (aCL) for (let i = 0; i < aCL.count; i++) aCL.setXYZ(i, 24, 1, 0);
    const mCL = new THREE.Mesh(gCmpLawn, matCmpTurf);
    mCL.receiveShadow = true; mCL.castShadow = false; mCL.userData.staticFreeze = true;
    scene.add(mCL);

    /* Halaman & driveway paving conblock terang membungkus sisi tenggara ke-3 villa utama + bundaran forecourt Balai Timur (persis step_325_shot_2!) */
    const matCmpDrive = groundMat(3, { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -2 });
    const gCmpDrive = (subdividedFlatPoly || flatPoly)([[
      [-3888.0, 62.0], [-3872.0, 64.0], [-3850.0, 42.0], [-3826.0, 14.0], [-3816.0, -2.0],
      [-3828.0, -14.0], [-3848.0, 10.0], [-3868.0, 34.0], [-3890.0, 56.0],
    ]], 0.115, -1);
    const aCD = gCmpDrive.attributes.aRoad;
    if (aCD) for (let i = 0; i < aCD.count; i++) aCD.setXYZ(i, 24, 1, 0);
    const mCD = new THREE.Mesh(gCmpDrive, matCmpDrive);
    mCD.receiveShadow = true; mCD.castShadow = false; mCD.userData.staticFreeze = true;
    scene.add(mCD);
    /* Bundaran forecourt di depan Pendopo Timur w500598225 + jalur setapak batu ke gazebo & paviliun barat */
    LMK.put(matAndesite, cyl(-3824.5, 4.0, 0.11, 0.32, 3.2, 3.4, 14), -1);
    LMK.put(w1Green,     cyl(-3824.5, 4.0, 0.42, 0.36, 2.5, 2.5, 14), -1);
    LMK.put(gg.mats.matPedGranite, box(frame(-3871.0, 10.0, 0.95), 0, 0, 0.08, 22.0, 0.06, 2.0), -1);
    LMK.put(gg.mats.matPedGranite, box(frame(-3891.0, 22.0, -0.22), 0, 0, 0.08, 18.0, 0.06, 2.2), -1);

    /* 4C) Tembok Keliling Putih + Gerbang Besi Putih (Jl. Taman Anggrek) + Gerbang Geser Abu Selatan (Komp. Golkar) */
    const emitCmpWall = (pts, hWall = 2.55, wallMat = matWhiteClean) => {
      for (let i = 0; i < pts.length - 1; i++) {
        const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
        const len = Math.hypot(bx - ax, bz - az), ang = Math.atan2(bz - az, bx - ax);
        const fW = frame((ax + bx) * 0.5, (az + bz) * 0.5, ang);
        LMK.put(matAndesite, box(fW, 0, 0, -0.15, len + 0.14, 0.55, 0.36), -1);
        LMK.put(wallMat,     box(fW, 0, 0,  0.38, len + 0.10, hWall - 0.38, 0.28), -1);
        LMK.put(matCoolGrey, box(fW, 0, 0,  hWall, len + 0.14, 0.14, 0.34), -1);
        const nP = Math.max(2, Math.floor(len / 6.0));
        for (let k = 0; k <= nP; k++) {
          LMK.put(wallMat, box(fW, -len * 0.5 + (k / nP) * len, 0, -0.15, 0.44, hWall + 0.32, 0.44), -1);
        }
      }
    };
    /* Tembok sisi barat sepanjang Jl. Taman Anggrek (sisakan bukaan gerbang putih di z=24..29!) */
    emitCmpWall([[-3908.2, 16.5], [-3907.5, 24.0]], 2.55, matWhiteClean);
    emitCmpWall([[-3906.2, 29.8], [-3898.0, 74.0]], 2.55, matWhiteClean);
    /* Gerbang besi putih horizontal + tanda merah "Dilarang Masuk" + tembok mural/coretan jalanan & bangku kayu sudut (persis step_343_shot_1!) */
    {
      const fGt = frame(-3906.8, 26.9, 1.38);
      LMK.put(matWhiteClean, box(fGt, 0, 0, 0.10, 5.2, 2.25, 0.14), -1);
      LMK.put(spbuRed,       cyl(...fGt.P(0, -0.12), 1.45, 0.08, 0.32, 0.32, 10), -1);
      LMK.put(gg.mats.matPedGranite, box(fGt, 0, -1.6, 0.04, 6.2, 0.10, 3.2), -1, { keepMacro: true });
      /* Panel coretan/mural tembok khas sudut Jakarta utara gerbang + meja-bangku kayu informal */
      const matCornerGraf = mkGlowSignMat(512, 192, 'kmjCornerGrafWall', (c, w, h) => {
        c.fillStyle = '#cfcbc2'; c.fillRect(0, 0, w, h);
        c.fillStyle = '#2d3138'; c.fillRect(0, 0, w, 46);
        c.fillStyle = '#383d46'; c.beginPath(); c.arc(165, 118, 34, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#1b1e24'; c.lineWidth = 8;
        c.beginPath(); c.moveTo(42, 130); c.bezierCurveTo(95, 70, 125, 165, 220, 105); c.stroke();
        c.fillStyle = '#8b2c32'; c.font = 'italic 900 44px "Helvetica Neue", Arial, sans-serif';
        c.fillText('ZALF · KMG', 260, 128);
        c.fillStyle = '#265c96'; c.font = '800 28px "Helvetica Neue", Arial, sans-serif';
        c.fillText('RT02/08', 56, 166);
      }, 0.08);
      const fGrW = frame(-3907.9, 20.2, 1.42);
      const [gwx, gwz] = fGrW.P(0, -0.18);
      putPanel(matCornerGraf, gwx, 1.35, gwz, 6.2, 2.1, -fGrW.v[0], -fGrW.v[1]);
      LMK.put(matOrangeWarm, box(fGrW, -1.0, -0.95, 0.12, 1.45, 0.56, 0.52), -1); // Meja kayu nongkrong sudut
      LMK.put(matOrangeWarm, box(fGrW,  0.9, -0.95, 0.12, 1.25, 0.42, 0.36), -1); // Bangku kayu
    }
    /* Tembok beton abu sisi selatan & tenggara (Komp. Golkar) + gerbang geser abu + tiang bendera Merah-Putih! */
    emitCmpWall([[-3898.0, 74.0], [-3883.0, 70.5]], 2.45, matConcEmb);
    emitCmpWall([[-3874.5, 67.5], [-3812.0,  2.5]], 2.45, matConcEmb);
    {
      const fGtS = frame(-3878.8, 69.0, -0.32);
      LMK.put(matCoolGrey, box(fGtS, 0, 0, 0.10, 7.6, 2.35, 0.16), -1);
      LMK.put(matGalvSteel, cyl(-3873.0, 62.0, -0.12, 9.2, 0.07, 0.045, 6), -1);
      const fFl = frame(-3873.0, 62.0, -0.32);
      LMK.put(spbuRed,       box(fFl, 0.75, 0, 8.45, 1.5, 0.46, 0.05), -1);
      LMK.put(matWhiteClean, box(fFl, 0.75, 0, 7.99, 1.5, 0.46, 0.05), -1);
    }

    /* 4D) Pendopo / Gazebo Taman Terakota + Kursi Taman + 5 Mobil Parkir + 4 Motor + 6 Lampu Taman + UPK Palmerah & Odong-Odong Betawi! */
    {
      const [gx, gz] = [-3862.5, -5.5];
      const fGz = frame(gx, gz, -0.68);
      LMK.put(matAndesite, box(fGz, 0, 0, 0.06, 4.0, 0.28, 4.0), -1);
      for (const du of [-1.5, 1.5]) for (const dv of [-1.5, 1.5]) {
        LMK.put(matMegaCream, cyl(...fGz.P(du, dv), 0.30, 2.45, 0.12, 0.10, 8), -1);
      }
      LMK.put(matTerra, polyLimasan([fGz.P(-2.1, -2.1), fGz.P(2.1, -2.1), fGz.P(2.1, 2.1), fGz.P(-2.1, 2.1)], 2.72, 1.45, 0.18), -1);
      LMK.put(matWhiteClean, box(fGz, 0, 0, 0.36, 1.4, 0.68, 1.4), -1); // Meja santai dalam gazebo
    }
    for (const [cx, cz, ang, col] of [
      [-3876.0, 59.5, -0.78, matWhiteClean],
      [-3868.5, 53.0, -0.78, spbuBlu],
      [-3854.0, 41.0, -0.78, matWhiteClean],
      [-3846.5, 33.5, -0.78, matDarkCharc],
      [-3833.5, 18.0, -0.78, matCoolGrey],
    ]) {
      if (!ctx.roadNear?.(cx, cz, -1, 1.2) && !ctx.inBld?.(cx, cz, 0.8)) emitGangCar(cx, cz, ang, col, false);
    }
    for (const [mx, mz, col] of [
      [-3882.0, 62.0, spbuRed], [-3880.5, 61.0, matDarkCharc],
      [-3858.0, 44.5, spbuBlu], [-3856.8, 43.2, matOrangeWarm],
    ]) {
      if (!ctx.roadNear?.(mx, mz, -1, 0.8) && !ctx.inBld?.(mx, mz, 0.5)) emitMotorbike(mx, mz, 0.8, col);
    }
    for (const [lx, lz] of [[-3884, 58], [-3868, 56], [-3852, 34], [-3834, 14], [-3822, 0], [-3872, 12]]) {
      LMK.put(matDarkCharc, cyl(lx, lz, 0.08, 3.2, 0.06, 0.045, 6), -1);
      LMK.put(matTollGlow,  new THREE.SphereGeometry(0.19, 8, 6).translate(lx, 3.32, lz), -1);
    }
    /* Gerobak hias odong-odong Betawi & motor parkir di tepi jalan Komp. Golkar + pos jaga Saringan Sampah UPK Palmerah (step_353_shot_2!) */
    for (let od = 0; od < 3; od++) {
      const [ox, oz] = [-3873.0 + od * 3.4, 71.8 - od * 1.1];
      if (!ctx.roadNear?.(ox, oz, -1, 0.55) && !ctx.inBld?.(ox, oz, 0.5)) {
        const fOd = frame(ox, oz, -0.32);
        LMK.put(od % 2 === 0 ? spbuRed : spbuYel, box(fOd, 0, 0, 0.42, 2.2, 0.85, 1.15), -1);
        LMK.put(matBougainPink, box(fOd, 0, 0, 1.95, 2.4, 0.14, 1.35), -1); // Kanopi warna-warni odong-odong
        for (const du of [-0.95, 0.95]) LMK.put(matGalvSteel, cyl(...fOd.P(du, 0), 1.25, 0.72, 0.03, 0.03, 6), -1);
      }
    }
    /* Kios Bengkel Motor & Warung Kopi 17 Jl. Arjuna Selatan di seberang barat Jl. Taman Anggrek (step_340_shot_1!) */
    if (!ctx.roadNear?.(-3916.5, 36.5, -1, 0.8) && !ctx.inBld?.(-3916.5, 36.5, 0.8)) {
      const fBg = frame(-3916.5, 36.5, 1.38);
      LMK.put(matShopRust,   box(fBg, 0, 0, 2.45, 5.2, 0.16, 2.8), -1); // Atap seng miring bengkel
      LMK.put(matGalvSteel,  cyl(...fBg.P(-2.2, 1.1), -0.10, 2.55, 0.05, 0.05, 6), -1);
      LMK.put(matGalvSteel,  cyl(...fBg.P( 2.2, 1.1), -0.10, 2.55, 0.05, 0.05, 6), -1);
      LMK.put(spbuBlu,       box(fBg, -1.2, 0, 0.08, 1.6, 0.85, 0.85), -1); // Etalase warung kopi
      emitMotorbike(...fBg.P(1.4, 0.6), 0.3, spbuRed);
      emitMotorbike(...fBg.P(0.2, 1.1), 0.5, matDarkCharc);
    }

    /* 4E) TAMAN KELURAHAN KEMANGGISAN (Ujung NW sudut Underpass, persis Street View Mei 2025 step_343!)
           Tangga beton hijau, 2 bollard kuning-putih, bangku kuning, huruf 3D KELURAHAN KEMANGGISAN,
           billboard kuning Dynamic Media, & plang hitam SENTRA ANGGREK di seberang Jl. Taman Anggrek! */
    {
      const fTk = frame(-3906.8, 12.2, -0.68);
      /* Tangga taman dicat hijau + 2 bollard kerucut kuning-putih + bangku kayu kuning + platform planter */
      for (let st = 0; st < 4; st++) {
        LMK.put(matFenceGreen, box(fTk, 0, -st * 0.55, 0.08 + st * 0.24, 1.65, 0.24, 0.62), -1);
      }
      for (const du of [-1.15, 1.15]) {
        const [bx, bz] = fTk.P(du, 0.45);
        LMK.put(spbuYel,       cyl(bx, bz, 0.08, 0.55, 0.14, 0.09, 8), -1);
        LMK.put(matWhiteClean, cyl(bx, bz, 0.63, 0.20, 0.09, 0.06, 8), -1);
      }
      LMK.put(spbuYel,      box(fTk, 2.4, 0.2, 0.08, 1.85, 0.46, 0.58), -1); // Bangku kayu kuning
      LMK.put(matWhiteClean, box(fTk, -2.5, -0.4, 0.08, 0.95, 1.25, 0.55), -1); // Kotak panel utilitas putih
      put3DText(LMK, spbuYel, 'KELURAHAN KEMANGGISAN', ...fTk.P(0, -1.8), 1.65, fTk.v[0], fTk.v[1], 0.46, 0.10, -1, 0.08, 0.04);

      /* Billboard Kedua di belakangnya: Wuling Air EV gelap di tanggul tol (-3889.0, -4.5, persis step_343_shot_2!) */
      if (!ctx.roadNear?.(-3889.0, -4.5, -1, 1.2)) {
        const fBbW = frame(-3889.0, -4.5, -0.58);
        LMK.put(matDarkCharc, cyl(-3889.0, -4.5, -0.15, 11.4, 0.34, 0.28, 8), -1);
        LMK.put(matDarkCharc, box(fBbW, 0, 0, 10.6, 8.2, 4.4, 0.44), -1);
        const matBbWul = mkGlowSignMat(512, 256, 'kmjBbWulingEV', (c, w, h) => {
          c.fillStyle = '#141922'; c.fillRect(0, 0, w, h);
          c.fillStyle = '#e0342c'; c.fillRect(0, 0, w, 26);
          c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
          c.font = '900 44px "Helvetica Neue", Arial, sans-serif';
          c.fillText('AIR EV · YOUR EVERYDAY', w * 0.5, 96);
          c.fillStyle = '#70d6ff'; c.font = '800 32px "Helvetica Neue", Arial, sans-serif';
          c.fillText('MULAI RP 184 JUTAAN', w * 0.5, 174);
        }, 0.26);
        for (const sd of [-1, 1]) {
          const [px, pz] = fBbW.P(0, sd * 0.26);
          putPanel(matBbWul, px, 12.8, pz, 7.8, 4.0, fBbW.v[0] * sd, fBbW.v[1] * sd);
        }
      }

      /* Billboard Kuning Dynamic Media menjulang di belakang taman sudut (-3902.5, 6.5 -> bebas jalan & bangunan!) */
      if (!ctx.roadNear?.(-3902.5, 6.5, -1, 1.2)) {
        const fBbY = frame(-3902.5, 6.5, -0.58);
        LMK.put(matDarkCharc, cyl(-3902.5, 6.5, -0.15, 10.6, 0.34, 0.28, 8), -1);
        LMK.put(matDarkCharc, box(fBbY, 0, 0, 9.4, 5.2, 7.2, 0.44), -1);
        const matBbDyn = mkGlowSignMat(256, 384, 'kmjBbDynYel', (c, w, h) => {
          c.fillStyle = '#e5da2a'; c.fillRect(0, 0, w, h);
          c.fillStyle = '#1b3868'; c.fillRect(28, 36, 118, 168);
          c.fillStyle = '#f8f9fa'; c.fillRect(162, 36, 68, 68);
          c.fillStyle = '#1c3a8a'; c.font = '800 22px "Helvetica Neue", Arial, sans-serif';
          c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillText('STATIC BILLBOARD', w * 0.5, 250);
          c.fillStyle = '#c81c28'; c.font = '800 20px "Helvetica Neue", Arial, sans-serif';
          c.fillText('SPACE AVAILABLE', w * 0.5, 295);
          c.fillStyle = '#14181e'; c.font = '900 24px "Helvetica Neue", Arial, sans-serif';
          c.fillText('0812 8564 3382', w * 0.5, 342);
        }, 0.24);
        for (const sd of [-1, 1]) {
          const [px, pz] = fBbY.P(0, sd * 0.26);
          putPanel(matBbDyn, px, 13.0, pz, 4.8, 6.8, fBbY.v[0] * sd, fBbY.v[1] * sd);
        }
      }

      /* Plang Oktagonal Hitam "SENTRA ANGGREK & TANAMAN HIAS JAKBAR" di seberang Jl. Taman Anggrek (step_343_shot_1!) */
      if (!ctx.roadNear?.(-3915.2, 29.5, -1, 0.6)) {
        const fSa = frame(-3915.2, 29.5, 1.38);
        LMK.put(matDarkCharc, cyl(-3915.2, 29.5, -0.15, 5.2, 0.08, 0.07, 6), -1);
        LMK.put(matDarkCharc, box(fSa, 0, 0, 3.85, 2.25, 1.35, 0.14), -1);
        const matSentra = mkGlowSignMat(512, 256, 'kmjSentraAnggrek', (c, w, h) => {
          c.fillStyle = '#1a1c20'; c.fillRect(0, 0, w, h);
          c.strokeStyle = '#e8ecf0'; c.lineWidth = 10; c.strokeRect(10, 10, w - 20, h - 20);
          c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
          c.font = '900 42px "Helvetica Neue", Arial, sans-serif';
          c.fillText('SENTRA ANGGREK', w * 0.5, h * 0.30);
          c.font = '800 32px "Helvetica Neue", Arial, sans-serif';
          c.fillText('DAN TANAMAN HIAS', w * 0.5, h * 0.58);
          c.font = '700 28px "Helvetica Neue", Arial, sans-serif';
          c.fillText('JAKARTA BARAT', w * 0.5, h * 0.82);
        }, 0.18);
        for (const sd of [-1, 1]) {
          const [px, pz] = fSa.P(0, sd * 0.10);
          putPanel(matSentra, px, 4.52, pz, 2.05, 1.18, fSa.v[0] * sd, fSa.v[1] * sd);
        }
      }
    }

    /* 4F) Layar Pohon Glodokan Tiang Sepanjang Tanggul Tol NW + Pohon Rindang Kompleks & Kali Grogol! */
    window.__EXTRA_SHRUBS = window.__EXTRA_SHRUBS || [];
    for (const [sx, sz, col] of [
      [-3906.0, 14.5, [0.44, 0.14, 0.42]], [-3904.5, 12.0, [0.18, 0.52, 0.18]], // Rhoeo ungu & semak Taman Kelurahan
      [-3878.0, 62.0, [0.84, 0.24, 0.40]], [-3842.0, 26.0, [0.18, 0.52, 0.18]],
    ]) {
      window.__EXTRA_SHRUBS.push([sx, 0.16, sz, 0.2, 2.0, 0.72, 1.4, col[0], col[1], col[2], 'shrubBloom']);
    }
    if (ctx.state?.EXTRA_TREES) {
      for (const [tx, tz, sp, sc] of [
        // Barisan glodokan tiang rapat menyaring dinding Tol Jakarta-Merak (persis step_348_shot_2!)
        [-3898.0,  11.0, 'ketapang_tier', 1.02], [-3891.0,   6.0, 'glodokan', 0.96],
        [-3884.0,   0.5, 'glodokan',      0.98], [-3877.0,  -5.5, 'glodokan', 0.96],
        [-3870.0, -11.5, 'glodokan',      0.98], [-3863.0, -17.5, 'glodokan', 0.96],
        [-3855.0, -24.0, 'glodokan',      0.98], [-3847.0, -30.5, 'glodokan', 0.96],
        // Pohon rindang di halaman villa & tepi tenggara Kali Grogol
        [-3888.0,  38.0, 'ketapang_tier', 0.94], [-3892.0,  64.0, 'tabebuya', 0.90],
        [-3866.0,  60.0, 'ketapang_tier', 0.96], [-3842.0,  34.0, 'palem',    0.90],
        [-3826.0,  16.0, 'ketapang_tier', 0.94], [-3818.0,  -4.0, 'palem',    0.88],
      ]) {
        ctx.state.EXTRA_TREES.push([tx, tz, sp, sc, 0.85, 3, 0.08]);
      }
    }
  }
}
