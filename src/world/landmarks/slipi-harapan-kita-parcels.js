import {buildSlipiCcb} from './slipi-tomang-frontage.js';
import { buildWismaGarage, RBI_GROVE, RBI_LAWNS } from './wisma-slipi-block.js';
import * as THREE from 'three';
import { parkVehicle } from '../../sim/parked-cars.js';

/**
 * Ultra-detailing kawasan Kompleks Slipi -> Harapan Kita (Jl. Letjen S. Parman & Kota Bambu Selatan):
 * 1) Membersihkan gedung ngaco / tabrakan (Menara Peninsula tower w506322564 terpisah bersih dari podium w1050185304!)
 * 2) Membangun seluruh gedung kampus RSAB/RSJPD Harapan Kita, Menara Korporat Slipi (CCB, Bukopin, Jiwasraya,
 *    Wisma Asia II, gedung parkir bertingkat), & 3 kampus sekolah besar (SMAN 15, SDN Slipi 07, SMKN 17) + Futsal Pelangi
 * 3) Menutup seluruh ruang kosong rumput liar dengan parsel terstruktur: pelataran granit, sirkulasi kampus aspal,
 *    kanopi pejalan kaki, lapangan upacara + lapangan basket sekolah, taman penyembuhan berkanstin, pos satpam, & parkir!
 *
 * ZERO new literal `patch()` keys, ZERO `Math.random()`.
 */
export function initSlipiHarapanKitaParcels(ctx, shared) {
  const { frame, safeInset, hollowParapet, polyLimasan, dominantWallAngle } = ctx.LK;
  const {
    LMK, addDet, box, cyl, edges, ext, goldM, lbGlow,
    matAndesite, matAplGlass, matBpGrn, matCoolGrey, matCourtBlue, matCourtGreen,
    matDarkCharc, matLeafD, matLeafL, matPullmanTeal, matSohoBladeGlass, matTerra,
    matWhiteClean, spbuBlu, spbuRed, spbuYel, spireM, stoneLM, w1Champ, w1SkyGlass, woodLM,
  } = ctx;
  const {
    matTaCream, matTaOrange, matAluSilver, matHarkitTeal, matPeninPeach, matW77DarkG, matW77Turq,
    matPolriNavy, matDharmBrick, matDharmClay, matRsabWallGn, matHospAsph,
    matCarWhtS, matCarBlkS, matCarSlvS, matCarRedS,
    pickEdgeDir, longestEdges, mount3DSignOnEdge, mountOfficialOnEdge,
    pushSlipiTree, pushSlipiShrub, putSlipiCar, logoBcaSlipi, logoBri,
  } = shared;

  /* Helper atap MEP rapi (parapet rongga + coping cornice lip + chiller terskrining + cooling tower — NOL balok datar / Z-fighting!) */
  const emitRoofMEP = (ring, o, H, parMat, fid, opts = {}) => {
    const { scaleR, cx, cz, skipDeck = false, skipParapet = false } = opts;
    const safeR = safeInset(ring, 1.8) || (scaleR ? scaleR(ring, 0.90) : ring);
    if (!skipDeck) LMK.put(matCoolGrey, ext([safeR], H - 0.30, H + 0.12), fid);
    if (!skipParapet) {
      LMK.put(parMat,       hollowParapet(ring, H - 0.35, H + 1.25, 0.16, 0.95), fid);
      LMK.put(matAluSilver, hollowParapet(ring, H + 1.25, H + 1.44, 0.28, 1.14), fid);
    }
    const f0 = frame(cx, cz, dominantWallAngle(ring));
    const spanU = Math.max(8, (o.u1 - o.u0) * 0.44);
    const spanV = Math.max(6, (o.v1 - o.v0) * 0.36);
    const mw = Math.min(12.0, spanU * 0.72), md = Math.min(8.5, spanV * 0.68);
    if (mw >= 4.5 && md >= 4.0) {
      LMK.put(matCoolGrey,  box(f0, -mw * 0.22, 0, H + 0.12, mw, 2.35, md), fid);
      LMK.put(matAluSilver, box(f0, -mw * 0.22, 0, H + 2.47, mw + 0.35, 0.22, md + 0.35), fid);
      /* 2 unit cooling tower silinder + louvered chiller frame di sisi seberang */
      const [c1x, c1z] = f0.P(mw * 0.48, -md * 0.24);
      const [c2x, c2z] = f0.P(mw * 0.48,  md * 0.24);
      LMK.put(matWhiteClean, cyl(c1x, c1z, H + 0.12, 2.15, 1.25, 1.32, 10), fid);
      LMK.put(matDarkCharc,  cyl(c1x, c1z, H + 2.27, 0.22, 0.92, 0.92, 10), fid);
      LMK.put(matWhiteClean, cyl(c2x, c2z, H + 0.12, 2.15, 1.25, 1.32, 10), fid);
      LMK.put(matDarkCharc,  cyl(c2x, c2z, H + 2.27, 0.22, 0.92, 0.92, 10), fid);
    }
    if (opts.spire) LMK.put(spireM, cyl(cx, cz, H + 2.5, opts.spire, 0.20, 0.06, 6), fid);
  };

  /* Helper pelataran parsel aman (tidak memotong jalan raya, selalu grounded -0.14..0.08 m!) */
  const emitLotPad = (cx, cz, w, d, ang, mat = stoneLM) => {
    LMK.put(mat, box(frame(cx, cz, ang), 0, 0, -0.14, w, 0.22, d), -1);
  };

  /* Helper deretan mobil parkir rapi di dalam parsel */
  const emitParkStrip = (x0, z0, count, dx, dz, yaw, withLines = true) => {
    const cars = [matCarWhtS, matCarBlkS, matCarSlvS, matCarWhtS, matCarRedS, matCarBlkS];
    for (let i = 0; i < count; i++) {
      const px = x0 + dx * i, pz = z0 + dz * i;
      if (ctx.roadNear?.(px, pz, -1, 1.4) || ctx.inBld?.(px, pz, 1.3)) continue;
      if (withLines) {
        LMK.put(matWhiteClean, box(frame(px - dx * 0.5, pz - dz * 0.5, yaw), 0, 0, 0.095, 4.4, 0.018, 0.11), -1);
      }
      if ((i % 5) !== 3) putSlipiCar(px, pz, yaw, cars[i % cars.length], 0.10, false, -1);
    }
  };

  /* Helper lapangan upacara beton + lapangan basket/futsal bertanda + tiang bendera di courtyard sekolah */
  const emitSchoolCourt = (cx, cz, ang, courtW, courtL, withFlag = true) => {
    const fC = frame(cx, cz, ang);
    /* Pelataran beton lapangan upacara */
    LMK.put(stoneLM,       box(fC, 0, 0, -0.10, courtW + 6.0, 0.22, courtL + 6.0), -1);
    /* Bidang main basket/futsal biru-hijau + garis putih */
    LMK.put(matCourtGreen, box(fC, 0, 0,  0.12, courtW,       0.04, courtL), -1);
    LMK.put(matCourtBlue,  box(fC, 0, 0,  0.16, courtW * 0.84, 0.02, courtL * 0.84), -1);
    const pw = courtW * 0.82, pl = courtL * 0.82;
    for (const sx of [-pw * 0.5, pw * 0.5]) LMK.put(matWhiteClean, box(fC, sx, 0, 0.185, 0.12, 0.015, pl), -1);
    for (const sz of [-pl * 0.5, 0, pl * 0.5]) LMK.put(matWhiteClean, box(fC, 0, sz, 0.185, pw, 0.015, 0.12), -1);
    /* 2 ring basket putih-oranye di kedua ujung lapangan */
    for (const sd of [-1, 1]) {
      const [hx, hz] = fC.P(0, sd * (pl * 0.5 + 0.8));
      LMK.put(matAluSilver,  cyl(hx, hz, 0.12, 3.6, 0.08, 0.07, 6), -1);
      LMK.put(matWhiteClean, box(fC, 0, sd * (pl * 0.5 + 0.35), 3.05, 1.75, 1.05, 0.10), -1);
      LMK.put(matTaOrange,   box(fC, 0, sd * (pl * 0.5 - 0.05), 3.00, 0.52, 0.08, 0.48), -1);
    }
    if (withFlag) {
      const [fx, fz] = fC.P(courtW * 0.5 + 2.2, 0);
      LMK.put(matAndesite,   box(fC, courtW * 0.5 + 2.2, 0, 0.10, 1.8, 0.36, 1.8), -1);
      LMK.put(matAluSilver,  cyl(fx, fz, 0.36, 11.2, 0.08, 0.05, 8), -1);
      LMK.put(spbuRed,       box(fC, courtW * 0.5 + 3.2, 0, 10.65, 2.0, 0.62, 0.06), -1);
      LMK.put(matWhiteClean, box(fC, courtW * 0.5 + 3.2, 0, 10.03, 2.0, 0.62, 0.06), -1);
    }
  };

  /* ============================================================================
     1) HOTEL MENARA PENINSULA — MENARA UTAMA 24 LANTAI (w506322564, 84 m)
        Memisahkan menara dari podium w1050185304 -> NOL lagi menara generik 91 m menabrak Peninsula!
     ============================================================================ */
  addDet('w506322564', ({ fid, ring, o, scaleR, cx, cz }) => {
    const H = 84.0;
    /* Shaft 24 lantai krem-persik hangat mulai di atas podium w1050185304 (y = 12..70 m) */
    LMK.put(matAndesite,    ext([scaleR(ring, 1.004)], -0.15, 12.2), fid);
    LMK.put(matPeninPeach,  ext([safeInset(ring, 0.50) || scaleR(ring, 0.96)], 12.0, H - 14.0), fid);
    for (let y = 15.0; y < H - 14.5; y += 3.25) {
      LMK.put(matW77DarkG,  ext([scaleR(ring, 1.005)], y, y + 1.42), fid);
    }
    /* Tulang vertikal kaca biru-toska reflektif di pusat fasad barat & timur */
    const es = longestEdges(ring, 12);
    for (const e of es.slice(0, 2)) {
      LMK.put(matPullmanTeal, box(e.fr, e.l * 0.5, -0.58, 12.0, Math.min(10.5, e.l * 0.25), H - 25.0, 1.25), fid);
    }
    /* Mahkota kaca panorama 4 lantai melebar (y = 70..84 m) + parapet rongga & MEP rapi + huruf timbul emas MENARA PENINSULA! */
    LMK.put(matPeninPeach,  ext([scaleR(ring, 1.045)], H - 14.2, H - 12.4), fid);
    LMK.put(matPullmanTeal, ext([scaleR(ring, 1.060)], H - 12.4, H - 1.8), fid);
    LMK.put(matPeninPeach,  hollowParapet(scaleR(ring, 1.072), H - 1.8, H + 1.15, 0.18, 1.10), fid);
    LMK.put(matCoolGrey,    ext([safeInset(ring, 1.4) || scaleR(ring, 0.90)], H - 0.5, H + 0.14), fid);
    LMK.put(lbGlow,         hollowParapet(scaleR(ring, 1.078), H + 0.85, H + 1.18, 0.08, 0.24), fid);
    emitRoofMEP(ring, o, H + 0.14, matPeninPeach, fid, { scaleR, cx, cz, spire: 9.5, skipDeck: true, skipParapet: true });
    const eWPen = pickEdgeDir(ring, cx, cz, -1, 0, 12) || es[0];
    if (eWPen) mount3DSignOnEdge(eWPen, H - 1.0, 'MENARA PENINSULA', goldM, 1.55, 0.30, fid, 1.85);
  });

  /* ============================================================================
     2) SAYAP TIMUR & FASILITAS KAMPUS RSAB / RSJPD HARAPAN KITA
        (w496038031, w496038155, w496038114, w496038133, w1059637071, w496038082)
     ============================================================================ */
  for (const [wid, wH, isTeal, label] of [
    ['w496038031', 14.5, false, 'RAWAT INAP RSAB'],
    ['w496038155',  5.8, false, 'KOPERASI RSAB'],
    ['w496038114', 18.5, false, 'RUMAH DUKA HARAPAN KITA'],
    ['w496038133', 16.5, true,  'PUSDIKLAT HARAPAN KITA'],
    ['w1059637071', 16.0, true, 'SAYAP TIMUR RSJPD'],
  ]) {
    addDet(wid, ({ fid, ring, o, scaleR, cx, cz }) => {
      LMK.put(matAndesite, ext([scaleR(ring, 1.006)], -0.15, 1.0), fid);
      LMK.put(matW77DarkG, ext([safeInset(ring, 0.45) || scaleR(ring, 0.95)], 1.0, wH - 0.6), fid);
      const bandM = isTeal ? matWhiteClean : matTaCream;
      for (let y = 1.0; y < wH - 0.6; y += 3.4) LMK.put(bandM, ext([ring], y, y + 1.55), fid);
      for (const e of edges(ring, 8)) {
        const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
        const outS = ((mx - cx) * e.n[0] + (mz - cz) * e.n[1] >= 0) ? 1 : -1;
        for (let s = 2.4; s < e.l - 1.8; s += 4.8) {
          LMK.put(bandM, box(e.fr, s, -0.20 * outS, 1.0, 0.52, wH - 1.6, 0.42), fid);
        }
      }
      if (isTeal) {
        /* Hollow fascia collar strictly below roof deck (wH - 0.32) so it NEVER z-fights emitRoofMEP's matCoolGrey deck at wH + 0.12! */
        LMK.put(matHarkitTeal, hollowParapet(ring, wH - 1.15, wH - 0.32, 0.16, 0.88), fid);
        emitRoofMEP(ring, o, wH, matHarkitTeal, fid, { scaleR, cx, cz });
      } else {
        LMK.put(matTaCream,   ext([scaleR(ring, 1.015)], wH - 0.6, wH + 0.15), fid);
        LMK.put(matDharmClay, polyLimasan(scaleR(ring, 1.04), wH + 0.12, 3.6, 0.42, 3.2, 4), fid);
      }
      const eF = pickEdgeDir(ring, cx, cz, -1, 0, 8) || longestEdges(ring, 8)[0];
      if (eF && wH >= 12) mount3DSignOnEdge(eF, wH - 0.85, label, isTeal ? matWhiteClean : matRsabWallGn, 0.85, 0.16, fid, 0.36);
    });
  }
  /* BRI KCP Harapan Kita (w496038082) */
  addDet('w496038082', ({ fid, ring, scaleR, cx, cz }) => {
    const H = 7.4;
    LMK.put(matAndesite,   ext([scaleR(ring, 1.008)], -0.15, 0.6), fid);
    LMK.put(w1SkyGlass,    ext([safeInset(ring, 0.45) || scaleR(ring, 0.94)], 0.6, H - 1.5), fid);
    LMK.put(matWhiteClean, ext([ring], 0.6, 1.3), fid);
    LMK.put(spbuBlu,       ext([scaleR(ring, 1.016)], H - 1.6, H - 0.3), fid);
    LMK.put(matTaOrange,   ext([scaleR(ring, 1.018)], H - 0.3, H + 0.10), fid);
    LMK.put(matWhiteClean, hollowParapet(ring, H - 0.1, H + 0.75, 0.12, 0.65), fid);
    const eW = pickEdgeDir(ring, cx, cz, -1, 0, 6) || longestEdges(ring, 6)[0];
    if (eW) mountOfficialOnEdge(eW, H - 0.9, 5.2, 1.35, logoBri, spbuBlu, fid, 0.34, 0);
  });

  /* ============================================================================
     3) MENARA KORPORAT & GEDUNG PARKIR BERTINGKAT KORIDOR SLIPI
        (CCB w122159934, Jiwasraya w122160000, Bank Bukopin w122159946,
         Wisma Asia II w505438000, Wisma Asia Annex w505438013,
         Wisma Slipi Parking w698260775, Wisma 77/Peninsula Parking w507212601 & w1027699883)
     ============================================================================ */
  addDet('w122159934',site=>buildSlipiCcb(ctx,site,{
    base:matAndesite,glass:matW77DarkG,stone:matAluSilver,dark:matDarkCharc,white:matWhiteClean,ccbBlue:spbuBlu,
  }));

  /* Asuransi Jiwasraya / Kantor S. Parman Kav. 82 (w122160000, 22 m) */
  addDet('w122160000', ({ fid, ring, o, scaleR, cx, cz }) => {
    const H = 22.0;
    LMK.put(matAndesite,   ext([scaleR(ring, 1.008)], -0.15, 1.8), fid);
    LMK.put(matW77DarkG,   ext([safeInset(ring, 0.45) || scaleR(ring, 0.95)], 1.8, H - 1.0), fid);
    for (let y = 1.8; y < H - 1.0; y += 3.6) LMK.put(matTaCream, ext([ring], y, y + 1.55), fid);
    emitRoofMEP(ring, o, H, matTaCream, fid, { scaleR, cx, cz });
  });

  /* Bank Bukopin Slipi (w122159946, 28 m — korporat putih-kaca hijau-biru + drop-off kanopi berkolom + parapet rongga & MEP rapi!) */
  addDet('w122159946', ({ fid, ring, o, scaleR, cx, cz }) => {
    const H = 28.0;
    const fBk = frame(cx, cz, dominantWallAngle(ring));
    LMK.put(matAndesite,   ext([scaleR(ring, 1.008)], -0.15, 2.4), fid);
    LMK.put(matW77Turq,    ext([safeInset(ring, 0.48) || scaleR(ring, 0.95)], 2.4, H - 1.6), fid);
    for (let y = 2.4; y < H - 1.6; y += 3.8) LMK.put(matWhiteClean, ext([scaleR(ring, 1.012)], y, y + 1.15), fid);
    /* Vertical structural pilasters wrapping the recessed turquoise glass facade */
    for (const e of edges(ring, 8)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      const outS = ((mx - cx) * e.n[0] + (mz - cz) * e.n[1] >= 0) ? 1 : -1;
      for (let s = 1.6; s < e.l - 1.0; s += 5.2) {
        LMK.put(matWhiteClean, box(e.fr, s, -0.16 * outS, 2.4, 0.55, H - 4.0, 0.46), fid);
      }
    }
    /* Crisp hollow crown fascia & parapet (stop solid bands BELOW deck so ZERO green/yellow roof z-fight!) */
    const bRing = scaleR(ring, 1.018);
    LMK.put(matBpGrn,      ext([bRing], H - 2.2, H - 0.12), fid);
    LMK.put(matCoolGrey,   ext([safeInset(ring, 1.0) || scaleR(ring, 0.93)], H - 0.30, H + 0.16), fid);
    LMK.put(matBpGrn,      hollowParapet(bRing, H - 0.14, H + 0.88, 0.14, 0.88), fid);
    LMK.put(spbuYel,       hollowParapet(scaleR(ring, 1.021), H + 0.86, H + 1.14, 0.10, 0.42), fid);
    /* Screened louvered MEP penthouse (replaces blinding flat white box) */
    LMK.put(matCoolGrey,   box(fBk, -2.0, 0, H + 0.16, 8.8, 2.25, 6.2), fid);
    LMK.put(matDarkCharc,  box(fBk, -2.0, 0, H + 0.82, 9.0, 1.05, 5.2), fid);
    LMK.put(matAluSilver,  box(fBk, -2.0, 0, H + 2.40, 9.2, 0.22, 6.6), fid);
    for (const dvc of [-1.8, 1.8]) {
      const [tx, tz] = fBk.P(4.2, dvc);
      LMK.put(matCoolGrey,   cyl(tx, tz, H + 0.16, 1.75, 1.05, 1.12, 10), fid);
      LMK.put(matDarkCharc,  cyl(tx, tz, H + 1.90, 0.18, 0.78, 0.78, 10), fid);
    }
    const eW = pickEdgeDir(ring, cx, cz, -1, 0, 12) || longestEdges(ring, 12)[0];
    if (eW) {
      const fCan = frame(eW.mx + eW.ox * 3.4, eW.mz + eW.oz * 3.4, Math.atan2(eW.oz, eW.ox));
      LMK.put(matWhiteClean, box(fCan, 0, 0, 4.6, 6.2, 0.42, 13.5), fid);
      LMK.put(matBpGrn,      box(fCan, 3.05, 0, 4.65, 0.16, 0.30, 13.5), fid);
      /* Grounded porte-cochère support columns embedded to -0.15 m */
      for (const dv of [-5.6, 5.6]) {
        LMK.put(matAndesite, cyl(...fCan.P(2.4, dv), -0.15, 4.78, 0.28, 0.26, 10), fid);
      }
      mount3DSignOnEdge(eW, H - 1.25, 'KB BANK BUKOPIN', matWhiteClean, 1.20, 0.24, fid, 0.48);
    }
  });

  /* Wisma Asia II (w505438000, 62 m) & Wisma Asia Annex (w505438013, 18 m) */
  addDet('w505438000', ({ fid, ring, o, scaleR, cx, cz }) => {
    const H = 62.0;
    LMK.put(matAndesite,   ext([scaleR(ring, 1.008)], -0.15, 2.8), fid);
    LMK.put(matAplGlass,   ext([safeInset(ring, 0.45) || scaleR(ring, 0.96)], 2.8, H - 2.2), fid);
    for (let y = 6.8; y < H - 2.2; y += 4.0) LMK.put(matAluSilver, ext([scaleR(ring, 1.014)], y, y + 0.65), fid);
    LMK.put(spbuBlu,       hollowParapet(ring, H - 2.4, H - 0.32, 0.22, 0.90), fid);
    emitRoofMEP(ring, o, H, spbuBlu, fid, { scaleR, cx, cz, spire: 7.0 });
    const eW = pickEdgeDir(ring, cx, cz, -1, 0, 10) || longestEdges(ring, 10)[0];
    if (eW) mountOfficialOnEdge(eW, H - 1.1, 10.5, 2.6, logoBcaSlipi, spbuBlu, fid, 0.44, 0);
  });

  /* Gedung Parkir Bertingkat Terbuka: Wisma Slipi (w698260775), Wisma Asia Annex (w505438013),
     Menara Peninsula / Wisma 77 Parking Decks (w507212601 & w1027699883) —
     kolom struktural keliling, marka stall parkir + wheel stop kuning, inti tangga/lift & ramp atap (NOL mobil nangkring!) */
  addDet('w698260775',host=>buildWismaGarage(ctx,host,{
    sage:shared.slipiRoofSage,stone:matCoolGrey,pearl:matWhiteClean,silver:matAluSilver,
  }));
  for (const [pid, pH] of [
    ['w505438013', 15.0],
    ['w507212601', 16.5],
    ['w1027699883', 22.0],
  ]) {
    addDet(pid, ({ fid, ring, scaleR, cx, cz }) => {
      LMK.put(matAndesite, ext([scaleR(ring, 1.006)], -0.15, 1.2), fid);
      /* Inti parkir gelap reses + pita slab beton putih-abu horizontal terbuka tiap 3.0 m! */
      LMK.put(matDarkCharc, ext([safeInset(ring, 0.90) || scaleR(ring, 0.92)], 1.2, pH - 0.4), fid);
      for (let y = 1.2; y < pH; y += 3.0) {
        LMK.put(matWhiteClean, ext([ring], y, y + 1.15), fid);
      }
      /* Kolom struktural vertikal pengikat slab parkir keliling */
      for (const e of edges(ring, 6)) {
        const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
        const outS = ((mx - cx) * e.n[0] + (mz - cz) * e.n[1] >= 0) ? 1 : -1;
        for (let s = 0.8; s < e.l - 0.4; s += 5.8) {
          LMK.put(matWhiteClean, box(e.fr, s, -0.12 * outS, -0.15, 0.58, pH + 0.15, 0.54), fid);
        }
      }
      /* Dek parkir atap terbuka + parapet rongga + guardrail baja gelap + marka stall & inti tangga/lift */
      LMK.put(matHospAsph,   ext([safeInset(ring, 0.85) || scaleR(ring, 0.93)], pH - 0.35, pH + 0.12), fid);
      LMK.put(matWhiteClean, hollowParapet(ring, pH - 0.35, pH + 1.05, 0.16, 0.72), fid);
      LMK.put(matDarkCharc,  hollowParapet(scaleR(ring, 0.992), pH + 1.05, pH + 1.42, 0.08, 0.10), fid);
      const fR = frame(cx, cz, dominantWallAngle(ring));
      // Measure safe inner extents along dominant wall angle
      let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
      for (const [px, pz] of ring) {
        const du = (px - cx) * fR.u[0] + (pz - cz) * fR.u[1];
        const dv = (px - cx) * fR.v[0] + (pz - cz) * fR.v[1];
        if (du < u0) u0 = du; if (du > u1) u1 = du;
        if (dv < v0) v0 = dv; if (dv > v1) v1 = dv;
      }
      const inW = Math.max(8, (u1 - u0) - 4.0);
      const inD = Math.max(8, (v1 - v0) - 4.0);
      // Enclosed stairwell / lift lobby core + HVAC on roof deck
      const coreU = -inW * 0.30, coreV = -inD * 0.22;
      LMK.put(matCoolGrey,  box(fR, coreU, coreV, pH + 0.12, Math.min(7.5, inW * 0.26), 2.85, Math.min(5.6, inD * 0.28)), fid);
      LMK.put(matAluSilver, box(fR, coreU, coreV, pH + 2.95, Math.min(7.9, inW * 0.28), 0.22, Math.min(6.0, inD * 0.30)), fid);
      LMK.put(matDarkCharc, box(fR, coreU + 1.8, coreV + Math.min(2.8, inD * 0.14), pH + 0.22, 1.35, 2.05, 0.18), fid);
      // Sloped concrete ramp entry hood
      const rmpU = inW * 0.24, rmpV = -inD * 0.24;
      LMK.put(matCoolGrey,  box(fR, rmpU, rmpV, pH + 0.12, Math.min(8.2, inW * 0.28), 1.45, Math.min(4.2, inD * 0.20)), fid);
      LMK.put(matDarkCharc, box(fR, rmpU, rmpV, pH + 1.56, Math.min(8.5, inW * 0.30), 0.16, Math.min(4.5, inD * 0.22)), fid);
      // Crisp white parking stall stripes & yellow wheel stops along south bay row
      const bayV = inD * 0.26;
      const nBays = Math.max(3, Math.floor((inW - 2.0) / 2.8));
      const bayStart = -((nBays - 1) * 2.8) * 0.5;
      for (let i = 0; i <= nBays; i++) {
        LMK.put(matWhiteClean, box(fR, bayStart - 1.4 + i * 2.8, bayV, pH + 0.135, 0.12, 0.025, 4.6), fid);
        if (i < nBays) {
          LMK.put(spbuYel, box(fR, bayStart + i * 2.8, bayV + 1.85, pH + 0.135, 1.65, 0.10, 0.18), fid);
        }
      }
      // Dashed driving aisle centerline
      for (let au = -inW * 0.38; au <= inW * 0.38; au += 4.2) {
        LMK.put(matWhiteClean, box(fR, au, 0.0, pH + 0.135, 2.0, 0.02, 0.14), fid);
      }
    });
  }

  /* ============================================================================
     4) 3 KAMPUS SEKOLAH BESAR SLIPI + LAPANGAN FUTSAL PELANGI
        (SMAN 15 / SMKN 04 Muhammadiyah w156918990, SDN Slipi 07 w497090307,
         SMKN 17 Jakarta w497090754 & w497090243, Lapangan Futsal Pelangi w156917676)
        100% ber-lapangan upacara beton, lapangan basket, tiang bendera, & tembok sekolah!
     ============================================================================ */
  const buildSlipiSchool = (wid, H, roofMat, trimMat, title, courtInfo) => {
    addDet(wid, ({ fid, ring, scaleR, cx, cz }) => {
      LMK.put(matAndesite,  ext([scaleR(ring, 1.008)], -0.15, 0.55), fid);
      LMK.put(matW77DarkG,  ext([safeInset(ring, 0.48) || scaleR(ring, 0.94)], 0.55, H - 0.5), fid);
      for (let y = 0.55; y < H - 0.5; y += 3.35) LMK.put(matTaCream, ext([ring], y, y + 1.45), fid);
      for (const e of edges(ring, 7)) {
        const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
        const outS = ((mx - cx) * e.n[0] + (mz - cz) * e.n[1] >= 0) ? 1 : -1;
        for (let s = 2.0; s < e.l - 1.5; s += 4.2) {
          LMK.put(matWhiteClean, box(e.fr, s, -0.22 * outS, 0.55, 0.42, H - 0.9, 0.44), fid);
        }
      }
      LMK.put(trimMat, ext([scaleR(ring, 1.016)], H - 0.65, H + 0.14), fid);
      LMK.put(roofMat, polyLimasan(scaleR(ring, 1.04), H + 0.10, 3.2, 0.36, 3.0, 4), fid);
      const eF = pickEdgeDir(ring, cx, cz, 1, 0, 10) || longestEdges(ring, 10)[0];
      if (eF && title) mount3DSignOnEdge(eF, H - 0.35, title, matWhiteClean, 0.92, 0.18, fid, 0.40);
      if (courtInfo) emitSchoolCourt(...courtInfo);
    });
  };
  buildSlipiSchool('w156918990', 10.6, matDharmClay, matTaOrange,   'SMAN 15 JAKARTA',  [-3538, 344, 0.04, 18, 28, true]);
  buildSlipiSchool('w497090307',  7.4, matDharmClay, matRsabWallGn, 'SDN SLIPI 07',     null);
  buildSlipiSchool('w497090754', 10.4, matDarkCharc, matRsabWallGn, 'SMKN 17 JAKARTA',  [-3048, 858, 0.02, 18, 26, true]);
  buildSlipiSchool('w497090243', 10.2, matDarkCharc, matRsabWallGn, null,               null);

  /* Lapangan Futsal Pelangi (w156917676) */
  addDet('w156917676', ({ fid, ring, scaleR, cx, cz }) => {
    const H = 7.4;
    LMK.put(matAndesite,  ext([scaleR(ring, 1.008)], -0.15, 0.6), fid);
    LMK.put(matCoolGrey,  ext([ring], 0.6, 3.2), fid);
    LMK.put(matW77DarkG,  ext([safeInset(ring, 0.45) || scaleR(ring, 0.95)], 3.2, H - 0.5), fid);
    LMK.put(spbuBlu,      polyLimasan(scaleR(ring, 1.04), H - 0.1, 2.8, 0.26, 2.8, 4), fid);
    const eF = pickEdgeDir(ring, cx, cz, 1, 0, 10) || longestEdges(ring, 10)[0];
    if (eF) mount3DSignOnEdge(eF, 4.4, 'FUTSAL PELANGI', matWhiteClean, 0.95, 0.18, fid, 0.38);
  });

  /* ============================================================================
     5) MASTERPLAN PARSEL & LINGKUNGAN TERSTRUKTUR SEPANJANG SLIPI -> HARAPAN KITA
        Menghapus 100% hamparan rumput kosong di dalam kampus RSAB/RSJPD, Dharmais,
        Wisma 81, Bukopin, Wisma Asia, Menara Peninsula, Wisma 77/76, Slipi Jaya, & Wisma Slipi!
     ============================================================================ */

  /* 5A) KAMPUS TERPADU RSAB HARAPAN KITA & RSJPD HARAPAN KITA (x=-3255..-3015, z=55..225):
         - Sirkulasi aspal kampus melingkar + jalur ambulans
         - Plaza pejalan kaki berkanstin + taman penyembuhan terbingkai batu (BUKAN rumput mentah!)
         - Selasar beratap (covered walkways) penghubung RSAB Utama <-> Sayap Timur <-> RSJPD
         - Deret parkir pengunjung & ambulans + gazebo + lampu taman */
  {
    /* Jalur sirkulasi aspal utara-selatan & timur-barat di dalam halaman RSAB-RSJPD */
    emitLotPad(-3226, 134, 12.5, 112, 0.02, matHospAsph); // Koridor aspal depan sayap timur RSAB
    emitLotPad(-3148, 174, 156,  11.5, 0.02, matHospAsph); // Jalan akses tengah RSAB <-> RSJPD <-> Pusdiklat
    emitLotPad(-3072, 132, 12.0, 92,  0.02, matHospAsph); // Jalan akses timur menuju Rumah Duka & Administrasi
    /* Plaza conblock penyembuhan (healing courtyard) + petak taman rumput berbingkai batu andesit rapi */
    emitLotPad(-3158, 132, 86.0, 56.0, 0.02, stoneLM);
    for (const gx of [-3184, -3132]) {
      LMK.put(matAndesite, box(frame(gx, 132, 0.02), 0, 0, 0.08, 30.0, 0.34, 24.0), -1);
      LMK.put(matLeafD,    box(frame(gx, 132, 0.02), 0, 0, 0.24, 28.4, 0.14, 22.4), -1);
      pushSlipiTree(gx - 8, 126, 'ketapang_tier', 0.90);
      pushSlipiTree(gx + 8, 138, 'tabebuya',      0.86);
      pushSlipiShrub(gx, 122, 0, 3.2, 0.68, 1.4, 0.72, 0.28, 0.24);
      pushSlipiShrub(gx, 142, 0, 3.2, 0.68, 1.4, 0.22, 0.50, 0.20);
    }
    /* Selasar pejalan kaki beratap (covered hospital canopy walkways) warna teal-putih menghubungkan RSAB <-> RSJPD! */
    for (const [cxW, czW, lenW, angW] of [
      [-3218, 166, 46, Math.PI * 0.5], // RSAB Utama -> RSJPD Utama
      [-3175, 108, 42, 0.02],          // RSAB Utama -> Sayap Rawat Inap Timur
      [-3112, 180, 44, 0.02],          // RSJPD -> Paviliun Sukaman & Litbang
    ]) {
      const fW = frame(cxW, czW, angW);
      LMK.put(matWhiteClean, box(fW, 0, 0, 3.25, lenW, 0.24, 3.4), -1);
      LMK.put(matHarkitTeal, box(fW, 0, 0, 3.48, lenW + 0.2, 0.12, 3.55), -1);
      for (let u = -lenW * 0.45; u <= lenW * 0.45 + 0.1; u += 7.5) {
        for (const dv of [-1.45, 1.45]) LMK.put(matAluSilver, cyl(...fW.P(u, dv), -0.10, 3.35, 0.08, 0.08, 6), -1);
      }
    }
    /* Parkir rapi staf & pengunjung di sisi timur RSAB + halaman RSJPD + depan Rumah Duka */
    emitParkStrip(-3216, 178, 8,  4.4, 0, -Math.PI * 0.5, true);
    emitParkStrip(-3162, 168, 8,  4.4, 0,  Math.PI * 0.5, true);
    emitParkStrip(-3058, 118, 6,  0,  4.4, 0, true);
    /* Lampu taman globe di sepanjang healing courtyard */
    for (const lx of [-3202, -3184, -3158, -3132, -3114]) {
      for (const lz of [112, 152]) {
        LMK.put(matAluSilver, cyl(lx, lz, 0.08, 3.1, 0.06, 0.05, 6), -1);
        LMK.put(lbGlow,       new THREE.SphereGeometry(0.24, 8, 6).translate(lx, 3.28, lz), -1);
      }
    }
  }

  /* 5B) PELATARAN & PARKIR KAMPUS RS KANKER DHARMAIS (sisi Utara Tower C, Timur Heaven, & Selatan) */
  {
    emitLotPad(-3276, 266, 98, 28, 0.02, matHospAsph); // Akses masuk Utara Dharmais / Tower C
    emitLotPad(-3268, 444, 118, 24, 0.02, stoneLM);    // Taman batu & parkir Selatan Dharmais
    emitParkStrip(-3312, 266, 9, 4.6, 0, Math.PI * 0.5, true);
    emitParkStrip(-3306, 444, 10, 4.6, 0, Math.PI * 0.5, true);
    /* Pos satpam gerbang utama Tower C Dharmais */
    const fDg = frame(-3334.0, 268.0, 0);
    LMK.put(matWhiteClean, box(fDg, 0, 0, -0.12, 3.4, 3.0, 3.8), -1);
    LMK.put(matDharmBrick, box(fDg, 0, 0,  2.88, 4.2, 0.36, 4.6), -1);
  }

  /* 5C) SUPERBLOCK GRANITE PLAZA & PARKING KORIDOR SKYLINE SLIPI TIMUR:
         Wisma 81 TOTO -> Bank Bukopin -> Menara BCA Wisma Asia I/II -> Hotel Menara Peninsula
         -> Wisma 77 T1/T2 -> Wisma 76 -> Lahan Parkir & Taman Terstruktur Selatan Wisma 76! */
  {
    /* Forecourt granit & sirkulasi aspal menyambung rapi di muka tiap menara timur Jl. S. Parman */
    emitLotPad(-3302, 524, 78, 52, 0.02, stoneLM);     // Plaza granit Wisma 81 TOTO
    emitLotPad(-3298, 574, 72, 38, 0.02, stoneLM);     // Plaza Bank Bukopin
    emitLotPad(-3288, 618, 96, 48, 0.02, stoneLM);     // Plaza Menara BCA Wisma Asia I & II
    emitLotPad(-3254, 704, 108, 54, 0.02, stoneLM);    // Plaza Hotel Menara Peninsula & drive-in
    emitLotPad(-3252, 758, 128, 44, 0.02, matHospAsph);// Sirkulasi parkir Wisma 77 T1/T2 & Gedung Parkir
    emitLotPad(-3248, 808, 88, 52, 0.02, stoneLM);     // Plaza granit Wisma 76
    /* MENUTUP LAHAN RUMPUT KOSONG RAKSASA SELATAN WISMA 76 (x=-3324..-3208, z=832..888 — step_195.png!)
       dengan parkir komersial terstruktur, jalan akses berkanstin, pos parkir, & taman berbingkai batu! */
    emitLotPad(-3266, 860, 102, 48, 0.02, matHospAsph);
    LMK.put(matAndesite, box(frame(-3300, 860, 0.02), 0, 0, 0.08, 26, 0.36, 26), -1);
    LMK.put(matLeafD,    box(frame(-3300, 860, 0.02), 0, 0, 0.26, 24, 0.14, 24), -1);
    pushSlipiTree(-3306, 854, 'ketapang_tier', 0.94);
    pushSlipiTree(-3294, 866, 'tabebuya',      0.90);
    emitParkStrip(-3280, 846, 11, 4.4, 0,  Math.PI * 0.5, true);
    emitParkStrip(-3280, 874, 11, 4.4, 0, -Math.PI * 0.5, true);
    /* Pagar keliling beton-besi & pos parkir di tepi timur Jl. S. Parman (+4.0 m bebas w1027699887!) */
    for (let fz = 838; fz <= 882; fz += 5.5) {
      if (Math.abs(fz - 860) < 4.5) continue;
      if (ctx.roadNear?.(-3322.0, fz, -1, 1.2)) continue;
      LMK.put(matAndesite,  box(frame(-3322.0, fz, 0), 0, 0, -0.12, 0.42, 1.75, 0.42), -1);
      LMK.put(matDarkCharc, box(frame(-3322.0, fz + 2.75, 0), 0, 0, 0.45, 0.08, 1.15, 5.1), -1);
    }
    /* Mobil drop-off & parkir pengunjung di depan Wisma Asia, Peninsula, & Wisma 77 */
    emitParkStrip(-3332, 600, 7, 0, 4.8, 0, true);
    emitParkStrip(-3324, 688, 6, 0, 4.8, 0, true);
    emitParkStrip(-3322, 742, 6, 0, 4.8, 0, true);
  }

  /* 5D) SUPERBLOCK GRANITE PLAZA & PARKING SISI BARAT JL. LETJEN S. PARMAN:
         Bank BRI -> Kimia Farma -> Wisma Slipi + Gedung Parkir -> Plaza Slipi Jaya -> Pasar Slipi! */
  {
    emitLotPad(-3446, 608, 78, 86, 0.02, stoneLM);     // Plaza granit utama Plaza Slipi Jaya
    emitLotPad(-3486, 746, 68, 108, 0.02, matHospAsph);// Pelataran parkir & bongkar muat Pasar Slipi
    // Small surfaces WITHIN the loops, not one giant stone rectangle over
    // private access roads. Keep mapped entrances free at either end.
    const bankApron=frame(-3424.8,239.4,-.039);
    LMK.put(stoneLM,box(bankApron,0,0,-.15,8.4,.22,18.6),-1);
    for(let i=-2;i<=2;i++){
      LMK.put(matWhiteClean,box(bankApron,1.25,i*2.85,.071,4.65,.025,.11),-1);
    }
    for(const v of [-4.25,4.25]){const [x,z]=bankApron.P(1.25,v);putSlipiCar(x,z,Math.PI/2,matCarSlvS,.071,false,-1);}
    // Walk and clipped planting on the far side of the Wisma porte-cochère,
    // clear of both the 3m through-drive and its turns near z305 and z379.
    const foot=frame(-3421,344,-.04);
    LMK.put(stoneLM,box(foot,0,0,-.15,2.6,.25,47.2),-1);
    for(const v of [-19,-11,12,20]){const [x,z]=foot.P(2.75,v);pushSlipiShrub(x,z,0,.95,.73,2.3,.27,.44,.22);}
    // Tree-covered north garden. The former basketball slab crossed the
    // w556968491 turn, rendering like two pools. No second owner for the lane.
    for(const ring of RBI_LAWNS) LMK.put(shared.matCemLawn,ext([ring],-.15,.105),-1);
    for(const [tx,tz] of RBI_GROVE){
      if(!ctx.roadNear?.(tx,tz,-1,3.5)&&!ctx.inBld?.(tx,tz,4.5))
        pushSlipiTree(tx,tz,'ketapang_tier',.68);
    }
    // Plaza Slipi Jaya pylon (Super Indo red/blue blade) pulled safely west inside sidewalk curb!
    const pxS = -3418.2, pzS = 626.0;
    if (!ctx.roadNear?.(pxS, pzS, -1, 0.6)) {
      const fPs = frame(pxS, pzS, 0);
      LMK.put(matAndesite,  box(fPs, 0, 0, -0.12, 1.1, 0.45, 1.8), -1);
      LMK.put(matDarkCharc, box(fPs, 0, 0,  0.30, 0.36, 9.2, 0.36), -1);
      LMK.put(spbuRed,      box(fPs, 0, 0,  6.20, 0.72, 3.15, 2.25), -1);
      LMK.put(spbuBlu,      box(fPs, 0, 0,  4.25, 0.72, 1.85, 2.25), -1);
      LMK.put(matWhiteClean, box(fPs, 0, 0, 6.95, 0.78, 0.42, 1.85), -1);
    }
  }
}
