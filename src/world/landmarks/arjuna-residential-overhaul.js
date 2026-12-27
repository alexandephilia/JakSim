import * as THREE from 'three';
import { tubeBetween } from '../arch/tectonic-kernel.js';
import { parkVehicle } from '../../sim/parked-cars.js';
import { isCleanSlateRoadside } from './street-lots.js';

/**
 * Overhaul menyeluruh kawasan PERUMAHAN sekitar Jl. Arjuna Utara & Jl. Arjuna Selatan
 * (VERIFIED Google Maps Satellite & Street View Apr 2025 / Okt 2022):
 *
 * 1) SABUK UTARA ARJUNA — TANJUNG DUREN SELATAN (Jl. Way Besay, Jl. Way Seputih I–V,
 *    Jl. Taman Way Seputih, Jl. Tanjung Duren Timur, Jl. Tj. Duren Raya Lama, Gg. Bacang/Sanip/Soleh):
 *    - Taman Way Seputih pocket park (kanstin, bangku taman, lampu globe, pohon peneduh & semak bunga)
 *    - Gapura RT/RW Tanjung Duren Selatan + Pos Satpam & Portal Jl. Way Besay
 *    - Tiang baja cokelat-gelap PLN + kabel udara melendut + PJU cobra-head LED
 *    - Plang nama jalan hijau-putih DKI, polisi tidur, cermin cembung, pot palem/tanaman,
 *      tong sampah, gerobak bakso/kopi, motor & mobil parkir rapi (100% bebas badan jalan & gedung!)
 *
 * 2) SABUK SELATAN ARJUNA — KOMPLEK BANK INDONESIA KEMANGGISAN (Jl. Arjuna I A, II A, II C, I C,
 *    Jl. Kemanggisan, Jl. Kemanggisan Ilir IX, Jl. Kemanggisan Jaya I):
 *    - Karakter khas Street View 20 Jl. Arjuna I A: deretan rapat pot tanaman hias & semak rimbun
 *      di kedua tepi jalan + TONG SAMPAH PLASTIK MERAH seragam bertutup!
 *    - Tiang beton abu PLN + kabel udara + lampu PJU lengan tunggal
 *    - Pos Satpam & portal Komplek BI di simpang Jl. Arjuna I A / II A, plang nama jalan DKI,
 *      polisi tidur, cermin cembung, mobil/motor parkir rapi, & pohon peneduh kompleks!
 *
 * ZERO new literal `patch()` keys, ZERO `Math.random()`.
 */
export function initArjunaResidentialOverhaul(ctx, shared) {
  const { frame } = ctx.LK;
  const {
    LMK, archSolidPBR, box, cyl, flatPoly, groundMat,
    matAndesite, matAplGlass, matCoolGrey, matDarkCharc, matTerra, matWhiteClean,
    mkGlowSignMat, scene, spbuBlu, spbuRed, spbuYel, subdividedFlatPoly, w1Green,
  } = ctx;
  const {
    gg, rdById, matConcEmb, matGalvSteel, matMegaCream, matTollGlow,
  } = shared;

  const matRustPole = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0x56382b, roughness: 0.78, metalness: 0.34,
  }), 'arjResRustP', { scale: 0.36, wetK: 0.24 });
  const matFenceGreen = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0x1f643e, roughness: 0.62, metalness: 0.14,
  }), 'arjResFncGr', { scale: 0.36, wetK: 0.20 });
  const matOrangeWarn = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0xe46b1c, roughness: 0.58, metalness: 0.06,
  }), 'arjResOrg', { scale: 0.34, wetK: 0.22 });

  const putPanel = (mat, px, py, pz, w, h, nx, nz, ro = 2) => {
    const g = new THREE.PlaneGeometry(w, h);
    g.rotateY(Math.atan2(nx, nz));
    g.translate(px, py, pz);
    const m = new THREE.Mesh(g, mat);
    m.renderOrder = ro;
    m.userData.staticFreeze = true;
    scene.add(m);
  };

  const emitCar = (cx, cz, ang, bodyMat) => {
    if (ctx.roadNear?.(cx, cz, -1, 1.1) || ctx.inBld?.(cx, cz, 0.85)) return;
    parkVehicle(ctx, cx, cz, -ang, 0.08, 'car');
  };

  const emitMotorbike = (mx, mz, ang, colMat) => {
    if (ctx.roadNear?.(mx, mz, -1, 0.65) || ctx.inBld?.(mx, mz, 0.55)) return;
    const c = colMat?.color;
    parkVehicle(ctx, mx, mz, -ang, 0.08, 'moto', c ? [c.r, c.g, c.b] : null);
  };

  const emitStreetSign = (px, pz, ang, roadLabel, subLabel) => {
    if (ctx.roadNear?.(px, pz, -1, 0.45) || ctx.inBld?.(px, pz, 0.45)) return;
    LMK.put(matGalvSteel, cyl(px, pz, -0.12, 3.05, 0.045, 0.045, 6), -1);
    const fS = frame(px, pz, ang);
    LMK.put(matFenceGreen, box(fS, 0.55, 0, 2.52, 1.38, 0.48, 0.08), -1);
    const matPl = mkGlowSignMat(512, 160, 'arjResPl_' + roadLabel.replace(/[^A-Za-z0-9]/g, ''), (c, w, h) => {
      c.fillStyle = '#0f6a3e'; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#ffffff'; c.lineWidth = 8; c.strokeRect(8, 8, w - 16, h - 16);
      c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = '800 34px "Helvetica Neue", Arial, sans-serif';
      c.fillText(roadLabel, w * 0.5, h * 0.42, w - 28);
      c.fillStyle = '#e6f5ea'; c.font = '700 20px "Helvetica Neue", Arial, sans-serif';
      c.fillText(subLabel, w * 0.5, h * 0.78, w - 28);
    }, 0.14);
    for (const sd of [-1, 1]) {
      const [sx, sz] = fS.P(0.55, sd * 0.06);
      putPanel(matPl, sx, 2.76, sz, 1.30, 0.42, fS.v[0] * sd, fS.v[1] * sd);
    }
  };

  const emitGapura = (rdId, distAlong, title, subTitle) => {
    const rd = rdById.get(rdId);
    if (!rd || !rd.pl || rd.pl.L < distAlong + 4) return;
    const pG = rd.pl.at(distAlong);
    const halfW = ((rd.r && rd.r.w) || 4.0) * 0.5 + 1.05;
    const fG = frame(pG[0], pG[1], Math.atan2(pG[3], pG[2]));
    for (const sd of [-1, 1]) {
      LMK.put(matWhiteClean, box(fG, 0, sd * halfW, -0.15, 0.66, 4.55, 0.66), -1);
      LMK.put(matFenceGreen, box(fG, 0, sd * halfW,  0.40, 0.72, 0.55, 0.72), -1);
      LMK.put(spbuYel,       box(fG, 0, sd * halfW,  3.80, 0.74, 0.34, 0.74), -1);
    }
    LMK.put(matFenceGreen, box(fG, 0, 0, 4.30, 0.54, 1.02, halfW * 2 + 0.8), -1);
    LMK.put(spbuYel,       box(fG, 0, 0, 5.30, 0.62, 0.20, halfW * 2 + 1.0), -1);
    const matGap = mkGlowSignMat(512, 128, 'arjResGap_' + rdId, (c, w, h) => {
      c.fillStyle = '#12643a'; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#f2be1a'; c.lineWidth = 8; c.strokeRect(6, 6, w - 12, h - 12);
      c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = '900 32px "Helvetica Neue", Arial, sans-serif';
      c.fillText(title, w * 0.5, 42, w - 24);
      c.fillStyle = '#ffe052'; c.font = '800 24px "Helvetica Neue", Arial, sans-serif';
      c.fillText(subTitle, w * 0.5, 90, w - 24);
    }, 0.24);
    for (const sd of [-1, 1]) {
      const [gx, gz] = fG.P(sd * 0.31, 0);
      putPanel(matGap, gx, 4.82, gz, Math.min(5.6, halfW * 2 - 0.3), 0.90, fG.u[0] * sd, fG.u[1] * sd);
    }
  };

  /* ==========================================================================
     1) TAMAN WAY SEPUTIH & GERBANG PERUMAHAN TANJUNG DUREN SELATAN (UTARA ARJUNA)
     ========================================================================== */
  {
    /* Gapura masuk Jl. Way Besay & Pos Satpam / Portal khas 41 Jl. Way Besay (VERIFIED step_376_shot_1!) */
    emitGapura('w30142699', 18.0, 'TANJUNG DUREN SELATAN', 'JL. WAY BESAY · RT 005 / RW 005');
    emitGapura('w30142697', 14.0, 'KOMPLEK WAY SEPUTIH',   'KEL. TANJUNG DUREN SELATAN');

    /* Taman saku Jl. Taman Way Seputih (-4358, -32) — rumput hijau berkanstin, jalan setapak, bangku, lampu globe, & pohon teduh! */
    const pkPoly = [[-4368, -44], [-4346, -42], [-4344, -24], [-4366, -26]];
    const matPkT = groundMat(1, { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -1 });
    const gPk = (subdividedFlatPoly || flatPoly)([pkPoly], 0.085, -1);
    const aPk = gPk.attributes.aRoad;
    if (aPk) for (let i = 0; i < aPk.count; i++) aPk.setXYZ(i, 24, 1, 0);
    const mPk = new THREE.Mesh(gPk, matPkT);
    mPk.receiveShadow = true; mPk.castShadow = false; mPk.userData.staticFreeze = true;
    scene.add(mPk);
    for (const [bx, bz, bang] of [[-4360, -34, 0.1], [-4352, -32, -0.2]]) {
      if (!ctx.roadNear?.(bx, bz, -1, 0.8) && !ctx.inBld?.(bx, bz, 0.8)) {
        LMK.put(matWhiteClean, box(frame(bx, bz, bang), 0, 0, 0.10, 2.0, 0.44, 0.58), -1);
      }
    }
    for (const [lx, lz] of [[-4364, -38], [-4349, -30]]) {
      if (!ctx.roadNear?.(lx, lz, -1, 0.6) && !ctx.inBld?.(lx, lz, 0.6)) {
        LMK.put(matDarkCharc, cyl(lx, lz, 0.08, 3.0, 0.055, 0.045, 6), -1);
        LMK.put(matTollGlow,  new THREE.SphereGeometry(0.18, 8, 6).translate(lx, 3.12, lz), -1);
      }
    }

    /* Pos Satpam & Portal Komplek BI di simpang Jl. Arjuna I A / Jl. Arjuna II A (-4389, 206) */
    for (const [px, pz, pang] of [[-4414.0, 62.0, 0.15], [-4394.0, 206.0, 0.05]]) {
      if (!ctx.roadNear?.(px, pz, -1, 0.65) && !ctx.inBld?.(px, pz, 0.65)) {
        const fPs = frame(px, pz, pang);
        LMK.put(matMegaCream, box(fPs, 0, 0, -0.12, 2.4, 2.65, 2.2), -1);
        LMK.put(matTerra,     box(fPs, 0, 0,  2.52, 2.9, 0.55, 2.7), -1);
        LMK.put(matAplGlass,  box(fPs, 0, 1.12, 1.10, 1.5, 0.95, 0.12), -1);
        LMK.put(spbuYel,      box(fPs, 0.6, 2.4, 1.02, 0.12, 0.12, 2.8), -1);
      }
    }
    emitGapura('w494561880', 14.0, 'KOMPLEK BANK INDONESIA', 'JL. ARJUNA II A · KEMANGGISAN');

    /* Plang nama jalan resmi DKI Jakarta di 8 simpang perumahan utama utara & selatan Arjuna */
    emitStreetSign(-4424,  74,  0.10, 'JL. WAY BESAY',        'KEL. TJ. DUREN SELATAN');
    emitStreetSign(-4362, -158, 0.00, 'JL. WAY SEPUTIH',      'KEL. TJ. DUREN SELATAN');
    emitStreetSign(-4358,  -30, 0.25, 'JL. TAMAN WAY SEPUTIH','KEL. TJ. DUREN SELATAN');
    emitStreetSign(-4212,  -12, 0.20, 'JL. TJ. DUREN TIMUR',  'KEL. TJ. DUREN SELATAN');
    emitStreetSign(-4412,  186, 0.00, 'JL. ARJUNA I A',       'KOMPLEK BI · KEMANGGISAN');
    emitStreetSign(-4386,  216, 1.57, 'JL. ARJUNA II A',      'KOMPLEK BI · KEMANGGISAN');
    emitStreetSign(-4332,  302, 0.00, 'JL. ARJUNA II C',      'KOMPLEK BI · KEMANGGISAN');
    emitStreetSign(-4384,  342, 0.05, 'JL. KEMANGGISAN ILIR IX', 'KEL. KEMANGGISAN');
    emitStreetSign(-4196,  218, -0.35, 'JL. ARJUNA I A',         'RT 002 / RW 008 · KEMANGGISAN');
    emitStreetSign(-4182,  256,  1.22, 'JL. ARJUNA I C',         'KEL. KEMANGGISAN');
    emitStreetSign(-4144,  282, -0.35, 'JL. KEMANGGISAN JAYA I', 'KEL. KEMANGGISAN');
    emitStreetSign(-4116,  330, -0.25, 'JL. KEMANGGISAN ILIR XI','KEL. KEMANGGISAN');
    emitStreetSign(-4122,  352,  1.30, 'JL. OLAHRAGA VIII',      'KEL. KEMANGGISAN');
    emitGapura('w732777659', 16.0, 'JL. ARJUNA I A', 'RT 002 / RW 008 · KEMANGGISAN');
  }

  /* ==========================================================================
     2) EKOSISTEM JALAN PERUMAHAN LENGKAP (UTARA & SELATAN JL. ARJUNA):
        - Utara (Tanjung Duren Selatan): tiang baja cokelat PLN + kabel udara + PJU LED +
          pot palem/tanaman + tong sampah + polisi tidur + gerobak warung + mobil/motor parkir!
        - Selatan (Komplek BI Kemanggisan): tiang beton abu + kabel udara + PJU +
          TONG SAMPAH PLASTIK MERAH seragam + deretan pot tanaman rimbun di kedua sisi jalan!
     ========================================================================== */
  const resStreets = [
    // [rdId, sideSign, poleStep, withWires, zoneStyle ('td' = Tanjung Duren | 'bi' = Komplek BI)]
    ['w30142699',  +1, 28.0, true,  'td'], // Jl. Way Besay
    ['w229295575', +1, 30.0, true,  'td'], // Jl. Tanjung Duren Timur
    ['w30142536',  -1, 28.0, true,  'td'], // Jl. Tanjung Duren Raya Lama
    ['w30142697',  +1, 28.0, true,  'td'], // Jl. Way Seputih
    ['w449451917', +1, 28.0, true,  'td'], // Jl. Way Seputih (timur)
    ['w30142698',  -1, 26.0, false, 'td'], // Jl. Way Seputih I
    ['w30142701',  +1, 26.0, false, 'td'], // Jl. Way Seputih II
    ['w30142703',  -1, 26.0, false, 'td'], // Jl. Way Seputih III
    ['w30142704',  +1, 26.0, false, 'td'], // Jl. Way Seputih V
    ['w30142702',  +1, 24.0, false, 'td'], // Jl. Taman Way Seputih
    ['w494561833', +1, 26.0, true,  'bi'], // Jl. Arjuna I A RT 1/RW 8 (Komplek BI!)
    ['w494561880', -1, 26.0, true,  'bi'], // Jl. Arjuna II A (Komplek BI!)
    ['w840760625', +1, 24.0, false, 'bi'], // Jl. Arjuna II C (Komplek BI!)
    ['w494561818', +1, 26.0, true,  'bi'], // Jl. Kemanggisan (Komplek BI!)
    ['w494561821', -1, 30.0, true,  'bi'], // Jl. Kemanggisan Ilir IX
    ['w834827077', +1, 26.0, false, 'bi'], // Jl. Arjuna I C
    ['w732777658', -1, 26.0, false, 'bi'], // Jl. Kemanggisan Jaya I
    ['w732777659', +1, 26.0, true,  'bi'], // Jl. Arjuna I A RT 2/RW 8 (belakang Hotel Mega Anggrek)
    ['w840760776', -1, 24.0, false, 'bi'], // Jl. Arjuna I C (utara)
    ['w1014000215',+1, 24.0, false, 'bi'], // Jl. Kemanggisan Jaya (tengah)
    ['w1211115943',-1, 22.0, false, 'bi'], // Jl. Kemanggisan Jaya (barat)
    ['w494561832', +1, 24.0, false, 'bi'], // Jl. Kemanggisan Jaya (gang barat)
    ['w30176810',  +1, 26.0, true,  'bi'], // Jl. Kemanggisan Ilir XI
    ['w756620159', -1, 24.0, false, 'bi'], // Jl. Kemanggisan Ilir XI (barat)
    ['w30176811',  +1, 24.0, false, 'bi'], // Jl. Olahraga VIII
    ['w756613979', -1, 22.0, false, 'bi'], // Jl. Olahraga VIII (utara)
  ];

  const V3 = ([x, y, z]) => new THREE.Vector3(x, y, z);
  const carPalette  = [matWhiteClean, matCoolGrey, matDarkCharc, spbuBlu, spbuRed];
  const bikePalette = [spbuRed, matDarkCharc, matWhiteClean, spbuBlu, matOrangeWarn];
  window.__EXTRA_SHRUBS = window.__EXTRA_SHRUBS || [];
  if (ctx.state) ctx.state.EXTRA_TREES = ctx.state.EXTRA_TREES || [];
  const cleanRoadside = isCleanSlateRoadside(ctx);
  let rIdx = 0;

  for (const [rId, sideSign, poleStep, withWires, style] of resStreets) {
    const rd = rdById.get(rId);
    if (!rd || !rd.pl) continue;
    const pl = rd.pl, L = pl.L;
    const halfW = ((rd.r && rd.r.w) || 4.0) * 0.5;
    const curbOff = halfW + 1.05;
    const poleTops = [];
    const isBI = style === 'bi';

    for (let s = 12.0; s < L - 8.0; s += poleStep) {
      const p = pl.at(s);
      if (p[0] < -4442 || p[0] > -4000 || p[1] < -178 || p[1] > 395) continue;
      const nx = -p[3] * sideSign, nz = p[2] * sideSign;
      const px = p[0] + nx * curbOff, pz = p[1] + nz * curbOff;
      const ang = Math.atan2(p[3], p[2]);

      /* Tiang listrik PLN (baja cokelat di Way Besay; beton abu di Komplek BI) + lampu PJU cobra-head! */
      if (!ctx.roadNear?.(px, pz, -1, 0.35) && !ctx.inBld?.(px, pz, 0.45)) {
        const fP = frame(px, pz, ang);
        LMK.put(isBI ? matConcEmb : matRustPole, cyl(px, pz, -0.15, 7.2, 0.10, 0.075, 6), -1);
        LMK.put(matGalvSteel, box(fP, 0, 0, 6.42, 0.10, 0.10, 1.20), -1);
        LMK.put(matGalvSteel, box(fP, 0, -sideSign * 0.68, 6.82, 0.08, 0.08, 1.40), -1);
        LMK.put(matDarkCharc, box(fP, 0, -sideSign * 1.28, 6.86, 0.28, 0.09, 0.56), -1);
        LMK.put(matTollGlow,  box(fP, 0, -sideSign * 1.28, 6.74, 0.30, 0.14, 0.58), -1);
        poleTops.push([px, 6.32, pz]);
      }

      /* Polisi tidur kuning-hitam datar tiap 2 tiang di jalan lingkungan */
      if (rIdx % 2 === 0 && halfW <= 2.4) {
        const fB = frame(p[0], p[1], ang);
        for (let k = -2; k <= 2; k++) {
          LMK.put((k & 1) === 0 ? spbuYel : matDarkCharc, box(fB, 0, k * 0.68, 0.05, 0.42, 0.055, 0.66), -1);
        }
      }

      /* Tong sampah tepi jalan (MERAH seragam khas Komplek BI step_366_shot_1; hijau/biru di Tanjung Duren!) */
      if (!cleanRoadside) {
        for (const binSd of (isBI ? [-1, 1] : [sideSign])) {
          const pBin = pl.at(Math.min(L - 4, s + (binSd > 0 ? 6.0 : 12.0)));
          const bx = pBin[0] + (-pBin[3] * binSd) * (curbOff + 0.18);
          const bz = pBin[1] + ( pBin[2] * binSd) * (curbOff + 0.18);
          if (!ctx.roadNear?.(bx, bz, -1, 0.32) && !ctx.inBld?.(bx, bz, 0.42)) {
            LMK.put(isBI ? spbuRed : matFenceGreen, cyl(bx, bz, 0.04, 0.74, 0.23, 0.25, 8), -1);
            LMK.put(isBI ? spbuRed : matDarkCharc,  cyl(bx, bz, 0.76, 0.08, 0.27, 0.27, 8), -1); // Tutup tong sampah!
          }
        }

        /* Deretan pot tanaman & semak hias tepi jalan (rapat di kedua sisi Komplek BI persis step_366_shot_1!) */
        for (const potSd of (isBI ? [-1, 1] : [-sideSign])) {
          const pPot = pl.at(Math.min(L - 4, s + 3.5));
          const kx = pPot[0] + (-pPot[3] * potSd) * (curbOff + 0.16);
          const kz = pPot[1] + ( pPot[2] * potSd) * (curbOff + 0.16);
          if (!ctx.roadNear?.(kx, kz, -1, 0.32) && !ctx.inBld?.(kx, kz, 0.42)) {
            LMK.put(isBI ? matDarkCharc : matTerra, cyl(kx, kz, 0.04, 0.42, 0.22, 0.19, 8), -1);
            LMK.put(w1Green, new THREE.SphereGeometry(0.32, 6, 5).translate(kx, 0.58, kz), -1);
            if (isBI && (rIdx % 2 === 0)) {
              window.__EXTRA_SHRUBS.push([kx, 0.14, kz, 0.15, 1.35, 0.78, 1.15, 0.18, 0.50, 0.16, 'shrubBloom']);
            }
          }
        }
      }

      /* Pohon peneduh perumahan (ketapang_tier / tabebuya / palem -> strictly diuji tree-clearance.js!) */
      if (ctx.state?.EXTRA_TREES && rIdx % 2 === 1) {
        const pTr = pl.at(Math.min(L - 5, s + 9.0));
        const tx = pTr[0] + (-pTr[3] * -sideSign) * (curbOff + 0.65);
        const tz = pTr[1] + ( pTr[2] * -sideSign) * (curbOff + 0.65);
        if (!ctx.roadNear?.(tx, tz, -1, 0.65) && !ctx.inBld?.(tx, tz, 1.55)) {
          const sp = isBI ? (rIdx % 4 === 1 ? 'ketapang_tier' : 'tabebuya') : (rIdx % 4 === 1 ? 'palem' : 'ketapang_tier');
          ctx.state.EXTRA_TREES.push([tx, tz, sp, isBI ? 0.86 : 0.80, 0.85, 3, 0.08]);
        }
      }

      /* Mobil & motor parkir rapi di bahu setback properti (+1.45 m bebas garis jalan & gedung!) */
      if (!cleanRoadside) {
        const pVeh = pl.at(Math.min(L - 5, s + 15.0));
        const vx = pVeh[0] + (-pVeh[3] * sideSign) * (curbOff + 1.40);
        const vz = pVeh[1] + ( pVeh[2] * sideSign) * (curbOff + 1.40);
        if (rIdx % 3 === 0) {
          emitCar(vx, vz, Math.atan2(pVeh[3], pVeh[2]), carPalette[rIdx % carPalette.length]);
        } else if (rIdx % 3 === 1) {
          emitMotorbike(vx, vz, Math.atan2(pVeh[3], pVeh[2]) + Math.PI * 0.5, bikePalette[rIdx % bikePalette.length]);
          emitMotorbike(vx + pVeh[2] * 1.15, vz + pVeh[3] * 1.15, Math.atan2(pVeh[3], pVeh[2]) + Math.PI * 0.5, bikePalette[(rIdx + 2) % bikePalette.length]);
        }
      }
      rIdx++;
    }

    /* Kabel listrik & fiber optik udara melendut antar tiang (autentik step_382_shot_1 & step_366_shot_1!) */
    if (withWires && poleTops.length >= 2) {
      for (let i = 0; i < poleTops.length - 1; i++) {
        const A = V3(poleTops[i]), B = V3(poleTops[i + 1]);
        if (A.distanceTo(B) > 42) continue;
        const M = new THREE.Vector3().addVectors(A, B).multiplyScalar(0.5);
        M.y -= 0.72;
        LMK.put(matDarkCharc, tubeBetween(A, M, 0.032, 4), -1);
        LMK.put(matDarkCharc, tubeBetween(M, B, 0.032, 4), -1);
        const A2 = A.clone().setY(A.y - 0.34), B2 = B.clone().setY(B.y - 0.34), M2 = M.clone().setY(M.y - 0.38);
        LMK.put(matDarkCharc, tubeBetween(A2, M2, 0.028, 4), -1);
        LMK.put(matDarkCharc, tubeBetween(M2, B2, 0.028, 4), -1);
      }
    }
  }

  /* 3) Gerobak bakso/kopi & cermin cembung di simpang perumahan utara & selatan Arjuna */
  for (const [gx, gz, gang, bM, tM] of [
    [-4418.0, 42.0, 0.15, spbuBlu, matOrangeWarn],
    [-4346.0, -36.0, 0.10, spbuRed, matWhiteClean],
    [-4382.0, 336.0, 0.05, matOrangeWarn, spbuBlu],
  ]) {
    if (ctx.roadNear?.(gx, gz, -1, 0.55) || ctx.inBld?.(gx, gz, 0.6)) continue;
    const fGr = frame(gx, gz, gang);
    LMK.put(bM,          box(fGr, 0, 0, 0.48, 1.72, 1.12, 0.84), -1);
    LMK.put(matAplGlass, box(fGr, 0, 0, 1.08, 1.52, 0.50, 0.74), -1);
    LMK.put(tM,          box(fGr, 0, 0, 2.02, 2.12, 0.12, 1.30), -1);
  }
  for (const [mx, mz, mang] of [[-4410, 82, 0.4], [-4354, -44, -0.6], [-4386, 200, 0.8], [-4330, 300, -0.4]]) {
    if (ctx.roadNear?.(mx, mz, -1, 0.35) || ctx.inBld?.(mx, mz, 0.4)) continue;
    LMK.put(matGalvSteel,  cyl(mx, mz, -0.10, 2.85, 0.04, 0.04, 6), -1);
    const fM = frame(mx, mz, mang);
    LMK.put(matOrangeWarn, box(fM, 0, 0, 2.55, 0.68, 0.68, 0.10), -1);
    LMK.put(matGalvSteel,  box(fM, 0, 0.06, 2.55, 0.56, 0.56, 0.06), -1);
  }
}
