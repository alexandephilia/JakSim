import * as THREE from 'three';
import { registerParcelExclusion } from '../arch/parcel-ledger.js';
import { putProfiledHipRoof } from './tectonic-grammar.js';
import { put3DText } from './text-3d.js';

/**
 * Curated real-world architecture metadata for Kompleks Kolese Kanisius Jakarta
 * (Jl. Menteng Raya No. 64, Kebon Sirih, Menteng, Jakarta Pusat).
 *
 * Verified via OSM canonical footprints, Google Maps Satellite (2026), Street View (May 2025),
 * and Wikimedia Commons photography (Dec 2024 & Jan 2025) (`docs/research/kolese-kanisius-menteng.md`).
 * All 7 campus footprints carry `own: true` so ZERO buggy procedural Dorito-tent hip roofs
 * survive over the historic 1927 U-shaped courtyard.
 */
export const KOLESE_KANISIUS_CURATION = {
  w485291148: {
    n: 'Kolese Kanisius · Sayap Barat, Utara & Selatan (1927)',
    h: 13.8, st: 3, t: 'school', own: true,
    note: 'Bangunan cagar budaya Fermont-Cuypers (1927) berdenah huruf U mengelilingi halaman barat & Aula: dinding krem kolonial berdasar batu gelap, selasar berkolom menghadap halaman dalam, & atap limasan genteng terakota terpisah pada sayap Barat (Jl. Menteng Kecil), Utara, dan Selatan (tanpa atap segitiga penutup courtyard).',
  },
  w155108683: {
    n: 'Kolese Kanisius · Gedung Aula & Sport Hall',
    h: 15.0, st: 3, t: 'school', own: true,
    note: 'Gedung Aula / Sport Hall tengah halaman barat Kolese Kanisius: volume persegi panjang berdinding krem dengan bukaan tinggi, selasar keliling, & atap limasan besar genteng terakota (Satelit 2026).',
  },
  w485291147: {
    n: 'Kolese Kanisius · Gedung Santo Ignatius Loyola',
    h: 29.6, st: 3, t: 'school', own: true,
    note: 'Gedung baru 7 lantai (renovasi modern ~2021) pemisah lapangan barat & timur: dasar 2 lantai berpilar batu alam gelap & lisplang putih kantilever, lantai 3-6 berkisi brise-soleil cokelat gelap dengan layar videotron LED hitam menghadap lapangan bola, mahkota lantai 7 hijau-limau pucat berjendela bundar (oculus), & atap datar berpenghijauan + penthouse mekanikal.',
  },
  w485291143: {
    n: 'Kapel Santo Petrus Kanisius (1927)',
    h: 12.1, st: 3, t: 'church', own: true,
    note: 'Kapel kolonial-gotik dinding putih di sisi utara lapangan timur: atap pelana curam genteng terakota cerah bertingkat dengan jendela clerestory berderet, fasad timur berlubang ventilasi vertikal tiga susun, jendela mawar bundar berbingkai bata merah, salib besi puncak, & teras lorong beratap rendah menghadap lintasan lari biru (Wikimedia Jan 2025 & Des 2024).',
  },
  w485291145: {
    n: 'Kolese Kanisius · Gedung Utama Timur (Jl. Menteng Raya)',
    h: 18.8, st: 3, t: 'school', own: true,
    note: 'Sayap utama 4 lantai menghadap Jl. Menteng Raya No. 64: fasad beton putih-krem bersirip vertikal (brise-soleil), huruf timbul 3D KOLESE KANISIUS, menara sudut selatan beraksen 1927, kanopi porte-cochère baja-kaca gelap bertumpu 4 kolom bulat & 2 pilar batu krem, fasad dalam berkisi balkon biru-oranye, & atap limasan genteng terakota (Wikimedia Des 2024).',
  },
  w485291144: {
    n: 'Kolese Kanisius · Sayap Selatan (Timur)',
    h: 11.6, st: 3, t: 'school', own: true,
    note: 'Sayap kelas selatan sisi timur yang menyudut mengikuti batas kavling selatan menuju Jl. Menteng Raya: fasad krem 2-3 lantai dengan selasar teduh & atap limasan genteng terakota.',
  },
  w485291150: {
    n: 'Kolese Kanisius · Gedung Penghubung Utara',
    h: 13.0, st: 3, t: 'school', own: true,
    note: 'Gedung penghubung 3 lantai antara sayap utara 1927 dan Kapel Santo Petrus Kanisius: fasad krem kolonial & atap limasan genteng terakota.',
  },
};

const PLINTH_EMBED_Y = -0.15;

/* Shared orthogonal campus basis derived from OSM w485291148 north & west wing walls */
const _CU_LEN = Math.hypot(85.0, -10.0);
export const KANISIUS_ORIGIN = Object.freeze([692.5, 209.5]);
export const KANISIUS_YAW = Math.atan2(-10.0 / _CU_LEN, 85.0 / _CU_LEN);

/* East Wing street facade edge derived from OSM w485291145: [849.5, 176.5] -> [891.5, 245.0] */
const _EU_LEN = Math.hypot(891.5 - 849.5, 245.0 - 176.5);
export const KANISIUS_EAST_ORIGIN = Object.freeze([849.5, 176.5]);
export const KANISIUS_EAST_YAW = Math.atan2((245.0 - 176.5) / _EU_LEN, (891.5 - 849.5) / _EU_LEN);
export const KANISIUS_EAST_LEN = _EU_LEN;

/**
 * Pure geometry helper: push a grounded box along `fr` embedded down to `y0` (default -0.15 m for base walls).
 */
function _emitWingShell(LMK, box, fr, u0, u1, v0, v1, yBase, yTop, mats, fid, opts = {}) {
  const {
    plinthH = 1.05,
    floors = 3,
    colonnadeFace = null, // 'u+' | 'u-' | 'v+' | 'v-'
    recess = 0.50,
    wallMat = mats.cream,
    trimMat = mats.warmWhite,
    plinthMat = mats.stoneBase,
    glassMat = mats.glassDark,
    roofMat = mats.terraRoof,
    ridgeMat = mats.ridge,
    ridgeH = 3.2,
    eaveOut = 0.72,
    balconyPanels = null, // optional [blueMat, orangeMat]
  } = opts;

  const cu = (u0 + u1) * 0.5;
  const cv = (v0 + v1) * 0.5;
  const du = u1 - u0;
  const dv = v1 - v0;
  const wallH = yTop - yBase;

  // Recessed glazed core (`>= 0.50 m` inset behind structural piers & spandrels)
  const gdu = Math.max(1.2, du - recess * 2);
  const gdv = Math.max(1.2, dv - recess * 2);
  LMK.put(glassMat, box(fr, cu, cv, yBase + plinthH, gdu, Math.max(0.8, wallH - plinthH - 0.35), gdv), fid);

  // Dark natural-stone damp-proof plinth embedded to PLINTH_EMBED_Y
  LMK.put(plinthMat, box(fr, cu, cv, yBase, du, plinthH - yBase, dv), fid);

  // Solid interior core behind glass on corners & vertical end walls
  const flH = (yTop - Math.max(0, yBase)) / Math.max(1, floors);
  for (let f = 0; f <= floors; f++) {
    const fy = Math.max(0, yBase) + f * flH;
    const bandH = f === 0 ? 0.55 : f === floors ? 0.62 : 0.78;
    const by0 = Math.max(yBase, f === floors ? yTop - bandH : fy - bandH * 0.35);
    LMK.put(f === floors ? trimMat : wallMat, box(fr, cu, cv, by0, du + 0.08, bandH, dv + 0.08), fid);
  }

  // Structural corner & bay piers wrapping the recessed glazing
  const pierH = yTop - yBase;
  const putPiersAlongU = (vPos, step = 6.2) => {
    const count = Math.max(2, Math.round(du / step));
    for (let i = 0; i <= count; i++) {
      const pu = u0 + 0.45 + (i / count) * (du - 0.90);
      const pw = (i === 0 || i === count) ? 1.15 : 0.62;
      LMK.put(wallMat, box(fr, pu, vPos, yBase, pw, pierH, 0.72), fid);
    }
  };
  const putPiersAlongV = (uPos, step = 6.2) => {
    const count = Math.max(2, Math.round(dv / step));
    for (let i = 0; i <= count; i++) {
      const pv = v0 + 0.45 + (i / count) * (dv - 0.90);
      const pd = (i === 0 || i === count) ? 1.15 : 0.62;
      LMK.put(wallMat, box(fr, uPos, pv, yBase, 0.72, pierH, pd), fid);
    }
  };

  putPiersAlongU(v0 + 0.34, 5.8);
  putPiersAlongU(v1 - 0.34, 5.8);
  putPiersAlongV(u0 + 0.34, 5.8);
  putPiersAlongV(u1 - 0.34, 5.8);

  // Courtyard open colonnade (`selasar`) gallery + optional alternating blue/orange railings
  if (colonnadeFace) {
    const isU = colonnadeFace === 'u+' || colonnadeFace === 'u-';
    const sign = (colonnadeFace === 'u+' || colonnadeFace === 'v+') ? 1 : -1;
    const span = isU ? dv : du;
    const spanStart = isU ? v0 + 0.8 : u0 + 0.8;
    const cEdge = isU ? (sign > 0 ? u1 + 0.95 : u0 - 0.95) : (sign > 0 ? v1 + 0.95 : v0 - 0.95);
    const slabC = isU ? (sign > 0 ? u1 + 0.55 : u0 - 0.55) : (sign > 0 ? v1 + 0.55 : v0 - 0.55);

    for (let f = 1; f < floors; f++) {
      const fy = f * flH;
      if (isU) {
        LMK.put(trimMat, box(fr, slabC, cv, fy - 0.14, 1.35, 0.24, span - 0.4), fid);
        LMK.put(trimMat, box(fr, cEdge, cv, fy + 0.08, 0.18, 0.92, span - 0.8), fid);
      } else {
        LMK.put(trimMat, box(fr, cu, slabC, fy - 0.14, span - 0.4, 0.24, 1.35), fid);
        LMK.put(trimMat, box(fr, cu, cEdge, fy + 0.08, span - 0.8, 0.92, 0.18), fid);
      }
      if (balconyPanels) {
        const nP = Math.max(4, Math.floor((span - 2.0) / 4.2));
        const pStep = (span - 2.0) / nP;
        for (let k = 0; k < nP; k++) {
          const pos = spanStart + 0.2 + (k + 0.5) * pStep;
          const pMat = balconyPanels[k % balconyPanels.length];
          if (isU) LMK.put(pMat, box(fr, cEdge + sign * 0.06, pos, fy + 0.12, 0.10, 0.82, pStep - 0.45), fid);
          else LMK.put(pMat, box(fr, pos, cEdge + sign * 0.06, fy + 0.12, pStep - 0.45, 0.82, 0.10), fid);
        }
      }
    }
    const nCol = Math.max(3, Math.round((span - 2.0) / 5.4));
    for (let i = 0; i <= nCol; i++) {
      const pos = spanStart + (i / nCol) * (span - 1.6);
      if (isU) LMK.put(trimMat, box(fr, cEdge, pos, PLINTH_EMBED_Y, 0.34, yTop - PLINTH_EMBED_Y - 0.2, 0.34), fid);
      else LMK.put(trimMat, box(fr, pos, cEdge, PLINTH_EMBED_Y, 0.34, yTop - PLINTH_EMBED_Y - 0.2, 0.34), fid);
    }
  }

  // Watertight hipped terracotta roof with closed soffit
  if (ridgeH > 0.2) {
    putProfiledHipRoof(LMK, { box }, { roof: roofMat, soffit: trimMat, ridge: ridgeMat }, fr,
      u0, u1, v0, v1, yTop, ridgeH, fid, { eaveOut });
  }
}

/**
 * Emit a rectangular gable/pitched roof volume aligned to `fr` with closed soffit slab and gable walls.
 */
function _emitGableRoof(LMK, box, roofMat, gableMat, ridgeMat, fr, u0, u1, v0, v1, yEave, yPeak, fid, eaveOut = 0.55) {
  const eu0 = u0 - eaveOut, eu1 = u1 + eaveOut;
  const ev0 = v0 - eaveOut, ev1 = v1 + eaveOut;
  const vMid = (ev0 + ev1) * 0.5;
  const du = eu1 - eu0, dv = ev1 - ev0;

  // Closed soffit slab
  LMK.put(gableMat, box(fr, (eu0 + eu1) * 0.5, vMid, yEave - 0.16, du, 0.18, dv), fid);

  const toW = (u, v, y) => { const [wx, wz] = fr.P(u, v); return [wx, y, wz]; };
  const a0 = toW(eu0, ev0, yEave), a1 = toW(eu1, ev0, yEave);
  const b0 = toW(eu0, ev1, yEave), b1 = toW(eu1, ev1, yEave);
  const r0 = toW(eu0, vMid, yPeak), r1 = toW(eu1, vMid, yPeak);

  const pushQuad = (arr, p0, p1, p2, p3) => {
    arr.push(...p0, ...p1, ...p2, ...p0, ...p2, ...p3);
  };
  const rPos = [];
  // Ensure upward normals on both roof slopes
  pushQuad(rPos, a0, r0, r1, a1);
  pushQuad(rPos, r0, b0, b1, r1);
  const rGeo = new THREE.BufferGeometry();
  rGeo.setAttribute('position', new THREE.Float32BufferAttribute(rPos, 3));
  rGeo.computeVertexNormals();
  // Flip any downward slope triangle defensively
  const nr = rGeo.attributes.normal;
  for (let i = 0; i < nr.count; i += 3) {
    if (nr.getY(i) < 0) {
      const p = rGeo.attributes.position;
      const x1 = p.getX(i + 1), y1 = p.getY(i + 1), z1 = p.getZ(i + 1);
      const x2 = p.getX(i + 2), y2 = p.getY(i + 2), z2 = p.getZ(i + 2);
      p.setXYZ(i + 1, x2, y2, z2);
      p.setXYZ(i + 2, x1, y1, z1);
    }
  }
  rGeo.computeVertexNormals();
  LMK.put(roofMat, rGeo, fid);

  // Solid triangular gable end walls at u0 & u1 (inset slightly from eaves)
  const g0a = toW(u0, v0, yEave - 0.05), g0b = toW(u0, v1, yEave - 0.05), g0p = toW(u0, vMid, yPeak - 0.06);
  const g1a = toW(u1, v0, yEave - 0.05), g1b = toW(u1, v1, yEave - 0.05), g1p = toW(u1, vMid, yPeak - 0.06);
  const gPos = [];
  gPos.push(...g0a, ...g0p, ...g0b, ...g1a, ...g1b, ...g1p);
  const gGeo = new THREE.BufferGeometry();
  gGeo.setAttribute('position', new THREE.Float32BufferAttribute(gPos, 3));
  gGeo.computeVertexNormals();
  // Double-side equivalent thin wall via reverse winding duplicate (guarantees outward solid in clay/normals debug)
  const gAll = [...g0a, ...g0p, ...g0b, ...g0a, ...g0b, ...g0p, ...g1a, ...g1b, ...g1p, ...g1a, ...g1p, ...g1b];
  const gSolid = new THREE.BufferGeometry();
  gSolid.setAttribute('position', new THREE.Float32BufferAttribute(gAll, 3));
  gSolid.computeVertexNormals();
  LMK.put(gableMat, gSolid, fid);

  // Terracotta ridge cap beam
  LMK.put(ridgeMat, box(fr, (eu0 + eu1) * 0.5, vMid, yPeak - 0.06, du, 0.22, 0.28), fid);
}

/**
 * 6-scale reconstruction of Kompleks Kolese Kanisius Jakarta (Jl. Menteng Raya No. 64).
 */
export function initKoleseKanisius(ctx) {
  const { frame, hollowParapet } = ctx.LK;
  const {
    FT, LMK,
    archGlassPBR, archSolidPBR, box, cyl,
    matDarkCharc, matWhiteClean, stoneLM, w1PO,
  } = ctx;

  const findFid = id => (Array.isArray(FT) ? FT.findIndex(f => f?.rec?.id === id) : -1);
  const fidU = findFid('w485291148');
  const fidAula = findFid('w155108683');
  const fidIgn = findFid('w485291147');
  const fidKapel = findFid('w485291143');
  const fidEast = findFid('w485291145');
  const fidSouth = findFid('w485291144');
  const fidNorth = findFid('w485291150');

  /* ---- Photo-Verified PBR Materials (ZERO new literal patch() shader keys!) ---- */
  const matCream = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xf0ebe0, roughness: 0.62, metalness: 0.02 }), 'kkCream', { scale: 0.34, wetK: 0.22 });
  const matWarmWhite = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xf6f4ee, roughness: 0.50, metalness: 0.04 }), 'kkWhite', { scale: 0.32, wetK: 0.18 });
  const matStoneBase = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x4b4640, roughness: 0.86, metalness: 0.02 }), 'kkStoneDk', { scale: 0.52, wetK: 0.30 });
  const matBeigeStone = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xd4c7b2, roughness: 0.68, metalness: 0.03 }), 'kkStoneBg', { scale: 0.44, wetK: 0.24 });
  const matTerraRoof = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x9e462d, roughness: 0.78, metalness: 0.02 }), 'kkRoof', { scale: 0.55, wetK: 0.32 });
  const matTerraBright = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xc2522f, roughness: 0.72, metalness: 0.02 }), 'kkRoofBr', { scale: 0.52, wetK: 0.28 });
  const matRidge = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x732e1c, roughness: 0.80, metalness: 0.02 }), 'kkRidge', { scale: 0.50, wetK: 0.30 });
  const matDarkSteel = matDarkCharc || archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x252a30, roughness: 0.40, metalness: 0.52 }), 'kkDkStl', { scale: 0.42, wetK: 0.18 });
  const matBrownLouver = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x3b3029, roughness: 0.48, metalness: 0.35 }), 'kkBrnLvr', { scale: 0.44, wetK: 0.20 });
  const matIgnatiusLime = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xbcc782, roughness: 0.56, metalness: 0.04 }), 'kkIgnLim', { scale: 0.36, wetK: 0.18 });
  const matScreenBlack = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x11151b, roughness: 0.18, metalness: 0.45 }), 'kkLedBlk', { scale: 0.30, wetK: 0.10 });
  const matBlueTrack = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x20529e, roughness: 0.74, metalness: 0.02 }), 'kkTrkBlu', { scale: 0.42, wetK: 0.28 });
  const matTrackLine = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe36b28, roughness: 0.65, metalness: 0.02 }), 'kkTrkOrg', { scale: 0.40, wetK: 0.20 });
  const matTurfA = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x2a6630, roughness: 0.90, metalness: 0.00 }), 'kkTrfA', { scale: 0.50, wetK: 0.36 });
  const matTurfB = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x377a38, roughness: 0.90, metalness: 0.00 }), 'kkTrfB', { scale: 0.50, wetK: 0.36 });
  const matCourtBlue = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x365b8c, roughness: 0.76, metalness: 0.02 }), 'kkCrtBlu', { scale: 0.44, wetK: 0.28 });
  const matCourtPaint = matWhiteClean || archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xf0f1ec, roughness: 0.58, metalness: 0.02 }), 'kkLineW', { scale: 0.36, wetK: 0.16 });
  const matPaving = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x7a685f, roughness: 0.84, metalness: 0.02 }), 'kkPav', { scale: 0.60, wetK: 0.34 });
  const matCurbYel = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xdca81d, roughness: 0.62, metalness: 0.04 }), 'kkCrbY', { scale: 0.42, wetK: 0.20 });
  const matCurbBlk = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x222428, roughness: 0.72, metalness: 0.04 }), 'kkCrbB', { scale: 0.42, wetK: 0.24 });
  const matBluePanel = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1e58a4, roughness: 0.46, metalness: 0.08 }), 'kkBalBlu', { scale: 0.38, wetK: 0.18 });
  const matOrangePanel = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xd46728, roughness: 0.46, metalness: 0.08 }), 'kkBalOrg', { scale: 0.38, wetK: 0.18 });
  const matBrickTrim = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x8f412c, roughness: 0.78, metalness: 0.02 }), 'kkBrk', { scale: 0.50, wetK: 0.28 });
  const matRoofGreen = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x3b6334, roughness: 0.88, metalness: 0.00 }), 'kkRfGrn', { scale: 0.48, wetK: 0.32 });
  const matFenceIron = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1d2227, roughness: 0.40, metalness: 0.62 }), 'kkIron', { scale: 0.40, wetK: 0.18 });
  const matGlassDark = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x1e2c36, roughness: 0.06, metalness: 0.22, ...(w1PO || {}) }), 'kkGlDk', { floorH: 3.4, bayW: 2.0, envBoost: 1.55, nightLit: 0.95, warmTint: true });
  const matLetterDark = matDarkSteel;

  const wingMats = {
    cream: matCream,
    warmWhite: matWarmWhite,
    stoneBase: matStoneBase,
    glassDark: matGlassDark,
    terraRoof: matTerraRoof,
    ridge: matRidge,
  };

  const frC = frame(KANISIUS_ORIGIN[0], KANISIUS_ORIGIN[1], KANISIUS_YAW);
  const frE = frame(KANISIUS_EAST_ORIGIN[0], KANISIUS_EAST_ORIGIN[1], KANISIUS_EAST_YAW);

  /* =====================================================================
     1) BUILDING w485291148 — Historic 1927 U-Shaped West, North & South Wings
        Decomposed into 3 rectangular wings (eliminates triangular tent roof!)
     ===================================================================== */
  // West Wing along Jl. Menteng Kecil (u=[0.1, 16.4], v=[0.1, 76.1])
  _emitWingShell(LMK, box, frC, 0.1, 16.4, 0.1, 76.1, PLINTH_EMBED_Y, 10.2, wingMats, fidU, {
    floors: 3, colonnadeFace: 'u+', ridgeH: 3.6, eaveOut: 0.72,
  });
  // North Wing (u=[16.0, 85.4], v=[0.1, 10.5])
  _emitWingShell(LMK, box, frC, 16.0, 85.4, 0.1, 10.5, PLINTH_EMBED_Y, 10.2, wingMats, fidU, {
    floors: 3, colonnadeFace: 'v+', ridgeH: 3.0, eaveOut: 0.65,
  });
  // South Wing (west half, u=[16.0, 83.2], v=[65.1, 76.1])
  _emitWingShell(LMK, box, frC, 16.0, 83.2, 65.1, 76.1, PLINTH_EMBED_Y, 10.0, wingMats, fidU, {
    floors: 3, colonnadeFace: 'v-', ridgeH: 3.0, eaveOut: 0.65,
  });

  /* =====================================================================
     2) BUILDING w155108683 — Central West-Courtyard Aula / Sport Hall
     ===================================================================== */
  _emitWingShell(LMK, box, frC, 18.8, 49.0, 15.3, 58.6, PLINTH_EMBED_Y, 9.4, wingMats, fidAula, {
    floors: 2, plinthH: 0.95, ridgeH: 5.6, eaveOut: 0.85,
  });
  // Lower perimeter covered awning / veranda trim around Aula
  LMK.put(matTerraRoof, box(frC, 33.9, 36.95, 3.35, 31.8, 0.28, 44.8), fidAula);

  /* =====================================================================
     3) BUILDING w485291147 — Gedung Santo Ignatius Loyola (7-Story Modern Tower)
        Faithful to Dec 2024 photo: dark stacked-stone base piers, cantilevered
        white cornice, dark-brown louver cage floors 3-6, black LED videotron,
        pale lime-green 7th-floor crown w/ circular oculus windows & roof garden
     ===================================================================== */
  const ignU0 = 75.9, ignU1 = 92.0, ignV0 = 13.9, ignV1 = 56.8;
  const ignCU = (ignU0 + ignU1) * 0.5, ignCV = (ignV0 + ignV1) * 0.5;
  const ignDU = ignU1 - ignU0, ignDV = ignV1 - ignV0;

  // Double-height base (y = -0.15..7.4 m): recessed glazing + white infill + dark stacked-stone piers
  LMK.put(matGlassDark, box(frC, ignCU, ignCV, 0.0, ignDU - 1.5, 7.2, ignDV - 1.4), fidIgn);
  LMK.put(matWarmWhite, box(frC, ignCU, ignCV, PLINTH_EMBED_Y, ignDU, 0.75, ignDV), fidIgn);
  LMK.put(matWarmWhite, box(frC, ignCU, ignCV, 3.2, ignDU - 0.12, 0.68, ignDV - 0.12), fidIgn);
  LMK.put(matWarmWhite, box(frC, ignCU, ignCV, 6.2, ignDU - 0.12, 0.95, ignDV - 0.12), fidIgn);
  // Solid white end shear walls at North & South base
  for (const vEnd of [ignV0 + 1.8, ignV1 - 1.8]) {
    LMK.put(matWarmWhite, box(frC, ignCU, vEnd, PLINTH_EMBED_Y, ignDU, 7.55, 3.6), fidIgn);
  }
  // 10 dark stacked-stone piers along both East (soccer field) & West (basketball court) facades
  for (let i = 0; i <= 8; i++) {
    const pv = ignV0 + 4.4 + (i / 8) * (ignDV - 8.8);
    LMK.put(matStoneBase, box(frC, ignU0 + 0.48, pv, PLINTH_EMBED_Y, 1.05, 7.55, 1.25), fidIgn);
    LMK.put(matStoneBase, box(frC, ignU1 - 0.48, pv, PLINTH_EMBED_Y, 1.05, 7.55, 1.25), fidIgn);
  }
  // Bold cantilevered white concrete cornice belt between podium and louver cage (y = 7.25..7.90 m)
  LMK.put(matWarmWhite, box(frC, ignCU, ignCV, 7.25, ignDU + 1.85, 0.65, ignDV + 1.4), fidIgn);

  // Floors 3–6 (y = 7.9..20.5 m): recessed dark curtain wall + dark brown/charcoal brise-soleil louver cage
  LMK.put(matGlassDark, box(frC, ignCU, ignCV, 7.9, ignDU - 1.6, 12.6, ignDV - 1.6), fidIgn);
  for (let fy = 7.9; fy <= 20.5; fy += 0.95) {
    // Horizontal louver blades wrapping perimeter
    LMK.put(matBrownLouver, box(frC, ignU0 - 0.12, ignCV, fy, 0.42, 0.14, ignDV - 0.4), fidIgn);
    LMK.put(matBrownLouver, box(frC, ignU1 + 0.12, ignCV, fy, 0.42, 0.14, ignDV - 0.4), fidIgn);
    LMK.put(matBrownLouver, box(frC, ignCU, ignV0 - 0.12, fy, ignDU - 0.4, 0.14, 0.42), fidIgn);
    LMK.put(matBrownLouver, box(frC, ignCU, ignV1 + 0.12, fy, ignDU - 0.4, 0.14, 0.42), fidIgn);
  }
  for (let i = 0; i <= 14; i++) {
    const pv = ignV0 + 0.8 + (i / 14) * (ignDV - 1.6);
    LMK.put(matBrownLouver, box(frC, ignU0 - 0.08, pv, 7.9, 0.46, 12.6, 0.18), fidIgn);
    LMK.put(matBrownLouver, box(frC, ignU1 + 0.08, pv, 7.9, 0.46, 12.6, 0.18), fidIgn);
  }
  // Signature black rectangular LED videotron mounted on SE corner facing the soccer field
  LMK.put(matScreenBlack, box(frC, ignU1 + 0.56, ignV1 - 6.8, 8.6, 0.34, 4.1, 7.6), fidIgn);
  LMK.put(matDarkSteel, box(frC, ignU1 + 0.36, ignV1 - 6.8, 8.45, 0.32, 4.4, 7.9), fidIgn);

  // 7th-floor crown (y = 20.5..25.8 m): recessed pale lime-green / chartreuse attic + circular oculus windows
  LMK.put(matWarmWhite, box(frC, ignCU, ignCV, 20.4, ignDU + 0.65, 0.36, ignDV + 0.5), fidIgn);
  LMK.put(matIgnatiusLime, box(frC, ignCU, ignCV, 20.76, ignDU - 1.0, 5.04, ignDV - 1.2), fidIgn);
  // Central recessed vertical window slots along East & West lime-green crown
  LMK.put(matGlassDark, box(frC, ignCU, ignCV, 21.6, ignDU - 0.72, 2.75, ignDV - 14.2), fidIgn);
  for (let i = 0; i <= 11; i++) {
    const pv = ignV0 + 7.4 + (i / 11) * (ignDV - 14.8);
    LMK.put(matIgnatiusLime, box(frC, ignU1 - 0.46, pv, 21.5, 0.48, 3.0, 0.72), fidIgn);
    LMK.put(matIgnatiusLime, box(frC, ignU0 + 0.46, pv, 21.5, 0.48, 3.0, 0.72), fidIgn);
  }
  // Signature circular oculus windows near North & South ends of the 7th-floor crown (East & West sides)
  for (const ov of [ignV0 + 3.8, ignV1 - 3.8]) {
    for (const [ox, dir] of [[ignU1 - 0.42, 1], [ignU0 + 0.42, -1]]) {
      const [wx, wz] = frC.P(ox, ov);
      const ringGeo = cyl(0, 0, -0.22, 0.44, 1.55, 1.55, 20).rotateZ(Math.PI * 0.5).rotateY(frC.ry).translate(wx, 23.35, wz);
      const glGeo = cyl(0, 0, -0.14, 0.34, 1.18, 1.18, 18).rotateZ(Math.PI * 0.5).rotateY(frC.ry).translate(wx + dir * frC.u[0] * 0.08, 23.35, wz + dir * frC.u[1] * 0.08);
      LMK.put(matWarmWhite, ringGeo, fidIgn);
      LMK.put(matGlassDark, glGeo, fidIgn);
    }
  }
  // Flat rooftop capped parapet + green roof garden strips + centered white stair/MEP penthouse
  const ignTopRing = [
    frC.P(ignU0 + 0.5, ignV0 + 0.6),
    frC.P(ignU1 - 0.5, ignV0 + 0.6),
    frC.P(ignU1 - 0.5, ignV1 - 0.6),
    frC.P(ignU0 + 0.5, ignV1 - 0.6),
  ];
  LMK.put(matWarmWhite, hollowParapet(ignTopRing, 25.8, 0.85, 0.42), fidIgn);
  LMK.put(matRoofGreen, box(frC, ignCU, ignCV, 25.72, ignDU - 2.6, 0.24, ignDV - 2.8), fidIgn);
  LMK.put(matWarmWhite, box(frC, ignCU - 0.6, ignCV, 25.8, 9.2, 3.8, 20.5), fidIgn);
  LMK.put(matTerraBright, box(frC, ignCU - 0.6, ignCV, 29.48, 9.6, 0.22, 20.9), fidIgn);

  /* =====================================================================
     4) BUILDING w485291143 — Kapel Santo Petrus Kanisius (1927 Gothic-Colonial)
        Bright terracotta two-tier roof, whitewashed clerestory, steep east gable
        with 3 vent slits, brick-rimmed rose window & metal Latin cross!
     ===================================================================== */
  const kpU0 = 113.8, kpU1 = 141.6, kpV0 = -7.6, kpV1 = 7.0;
  const kpCU = (kpU0 + kpU1) * 0.5, kpCV = (kpV0 + kpV1) * 0.5;
  // Ground dark colonnade core + white masonry piers facing the blue running track
  LMK.put(matStoneBase, box(frC, kpCU, kpCV, PLINTH_EMBED_Y, 25.8, 3.65, 13.4), fidKapel);
  for (let i = 0; i <= 7; i++) {
    const pu = kpU0 + 1.0 + (i / 7) * 23.8;
    LMK.put(matWarmWhite, box(frC, pu, kpV1 - 0.35, PLINTH_EMBED_Y, 0.52, 3.7, 0.68), fidKapel);
    LMK.put(matWarmWhite, box(frC, pu, kpV0 + 0.35, PLINTH_EMBED_Y, 0.52, 3.7, 0.68), fidKapel);
  }
  // White barred casement windows along south courtyard wall
  for (let i = 0; i < 6; i++) {
    const pu = kpU0 + 2.7 + i * 4.0;
    LMK.put(matWarmWhite, box(frC, pu, kpV1 - 0.58, 1.15, 1.45, 1.65, 0.16), fidKapel);
    LMK.put(matGlassDark, box(frC, pu, kpV1 - 0.64, 1.25, 1.18, 1.40, 0.10), fidKapel);
  }
  // Sweeping lower bright-terracotta aisle/veranda roof
  putProfiledHipRoof(LMK, { box }, { roof: matTerraBright, soffit: matWarmWhite, ridge: matRidge }, frC,
    kpU0 - 0.3, kpU1 - 2.6, kpV0 - 0.2, kpV1 + 0.2, 3.55, 2.35, fidKapel, { eaveOut: 0.65 });
  // Upper whitewashed clerestory nave with grouped vertical windows
  LMK.put(matWarmWhite, box(frC, kpCU - 1.2, kpCV, 5.2, 23.4, 2.15, 7.6), fidKapel);
  for (let i = 0; i < 9; i++) {
    const pu = kpU0 + 2.4 + i * 2.45;
    LMK.put(matGlassDark, box(frC, pu, kpV1 - 3.05, 5.85, 0.72, 0.96, 0.18), fidKapel);
    LMK.put(matGlassDark, box(frC, pu, kpV0 + 3.05, 5.85, 0.72, 0.96, 0.18), fidKapel);
  }
  // Steep upper gabled nave roof + iconic whitewashed East Gothic gable wall
  _emitGableRoof(LMK, box, matTerraBright, matWarmWhite, matRidge, frC,
    kpU0 + 0.9, kpU1 - 2.5, kpCV - 3.9, kpCV + 3.9, 7.25, 10.6, fidKapel, 0.55);
  // East/NE gable decorative brick-rimmed circular rose window + 3 vertical vent slits + metal cross
  const gableU = kpU1 - 2.42;
  const [rx, rz] = frC.P(gableU, kpCV);
  LMK.put(matBrickTrim, cyl(0, 0, -0.18, 0.36, 1.18, 1.18, 18).rotateZ(Math.PI * 0.5).rotateY(frC.ry).translate(rx, 6.95, rz), fidKapel);
  LMK.put(matGlassDark, cyl(0, 0, -0.12, 0.34, 0.88, 0.88, 16).rotateZ(Math.PI * 0.5).rotateY(frC.ry).translate(rx + frC.u[0] * 0.08, 6.95, rz + frC.u[1] * 0.08), fidKapel);
  for (const sv of [-0.45, 0, 0.45]) {
    LMK.put(matDarkSteel, box(frC, gableU + 0.08, kpCV + sv, 8.65, 0.18, 0.78, 0.16), fidKapel);
  }
  LMK.put(matDarkSteel, box(frC, gableU, kpCV, 10.5, 0.12, 1.85, 0.12), fidKapel);
  LMK.put(matDarkSteel, box(frC, gableU, kpCV, 11.72, 0.12, 0.12, 0.92), fidKapel);
  // East lower hipped vestibule & concrete entrance porch
  LMK.put(matWarmWhite, box(frC, kpU1 - 0.8, kpCV - 0.4, PLINTH_EMBED_Y, 4.4, 3.65, 8.2), fidKapel);
  putProfiledHipRoof(LMK, { box }, { roof: matTerraBright, soffit: matWarmWhite, ridge: matRidge }, frC,
    kpU1 - 3.0, kpU1 + 1.4, kpCV - 4.5, kpCV + 3.7, 3.50, 1.75, fidKapel, { eaveOut: 0.45 });

  /* =====================================================================
     5) BUILDING w485291145 — East Wing / Main Building (Jl. Menteng Raya No. 64)
        Aligned strictly to street edge frE (`v = 0` street face, `v > 0` inward!)
     ===================================================================== */
  const ewU0 = 0.0, ewU1 = KANISIUS_EAST_LEN, ewV0 = 0.0, ewV1 = 15.8;
  _emitWingShell(LMK, box, frE, ewU0, ewU1, ewV0, ewV1, PLINTH_EMBED_Y, 14.0, wingMats, fidEast, {
    floors: 4, colonnadeFace: 'v+', ridgeH: 4.0, eaveOut: 0.75,
    balconyPanels: [matBluePanel, matOrangePanel],
  });
  // Prominent vertical concrete brise-soleil fins across floors 2–4 on Jl. Menteng Raya front facade (v=0)
  for (let i = 0; i <= 21; i++) {
    const fu = ewU0 + 8.0 + (i / 21) * (ewU1 - 19.0);
    LMK.put(matWarmWhite, box(frE, fu, -0.34, 4.2, 0.24, 9.2, 0.78), fidEast);
  }
  // Bold top parapet frieze backing & 3D channel lettering "KOLESE KANISIUS" facing Jl. Menteng Raya (-frE.v!)
  LMK.put(matWarmWhite, box(frE, ewU0 + (ewU1 - ewU0) * 0.47, -0.32, 12.15, 34.0, 2.05, 0.52), fidEast);
  const [tx, tz] = frE.P(ewU0 + (ewU1 - ewU0) * 0.47, -0.58);
  put3DText(LMK, matLetterDark, 'KOLESE KANISIUS', tx, 12.65, tz, -frE.v[0], -frE.v[1], 1.15, 0.22, fidEast, 0.14, 0.08);
  // South corner tower ("1927" / crest tower visible on Dec 2024 front photo)
  LMK.put(matWarmWhite, box(frE, ewU1 - 4.8, 3.6, PLINTH_EMBED_Y, 9.6, 18.8, 7.6), fidEast);
  LMK.put(matBeigeStone, box(frE, ewU1 - 4.8, -0.24, 14.6, 6.2, 3.0, 0.28), fidEast);
  LMK.put(matBluePanel, box(frE, ewU1 - 4.8, -0.36, 15.2, 2.6, 2.0, 0.16), fidEast);
  // Rounded white north stairwell rotunda on courtyard side
  const [rotX, rotZ] = frE.P(ewU0 + 4.2, ewV1 + 1.4);
  LMK.put(matWarmWhite, cyl(rotX, rotZ, PLINTH_EMBED_Y, 13.8 - PLINTH_EMBED_Y, 3.2, 3.2, 18), fidEast);
  // Ground Porte-Cochère: dark charcoal cantilevered canopy + 4 round white columns + 2 beige stone end piers
  const pcU = 34.0, pcW = 19.6, pcOut = 7.4;
  LMK.put(matDarkSteel, box(frE, pcU, -pcOut * 0.5 - 0.15, 4.18, pcW, 0.68, pcOut + 0.3), fidEast);
  LMK.put(matGlassDark, box(frE, pcU, -pcOut * 0.5 - 0.15, 4.82, pcW - 1.2, 0.14, pcOut - 0.9), fidEast);
  for (const cuOff of [-4.5, -1.5, 1.5, 4.5]) {
    const [cx, cz] = frE.P(pcU + cuOff, -pcOut + 1.35);
    LMK.put(matWarmWhite, cyl(cx, cz, PLINTH_EMBED_Y, 4.25 - PLINTH_EMBED_Y, 0.30, 0.30, 14), fidEast);
  }
  for (const epOff of [-pcW * 0.43, pcW * 0.43]) {
    LMK.put(matBeigeStone, box(frE, pcU + epOff, -pcOut + 1.35, PLINTH_EMBED_Y, 1.75, 4.35 - PLINTH_EMBED_Y, 1.35), fidEast);
    LMK.put(matDarkSteel, box(frE, pcU + epOff, -pcOut + 0.62, 0.9, 1.05, 2.75, 0.14), fidEast);
  }

  /* =====================================================================
     6) BUILDING w485291144 — South Wing (East leg + angled SE connector)
     ===================================================================== */
  _emitWingShell(LMK, box, frC, 88.8, 154.0, 64.4, 75.8, PLINTH_EMBED_Y, 8.6, wingMats, fidSouth, {
    floors: 2, colonnadeFace: 'v-', ridgeH: 2.9, eaveOut: 0.65,
  });
  const _seAng = Math.atan2(59.0 - 69.5, 181.5 - 153.5);
  const [seX, seZ] = frC.P(153.5, 69.5);
  const frSE = frame(seX, seZ, KANISIUS_YAW + _seAng);
  _emitWingShell(LMK, box, frSE, 0.0, 30.2, -5.2, 5.2, PLINTH_EMBED_Y, 8.4, wingMats, fidSouth, {
    floors: 2, ridgeH: 2.8, eaveOut: 0.60,
  });

  /* =====================================================================
     7) BUILDING w485291150 — North Link Building (connecting North Wing to Kapel)
     ===================================================================== */
  _emitWingShell(LMK, box, frC, 89.2, 110.3, -5.6, 8.5, PLINTH_EMBED_Y, 10.2, wingMats, fidNorth, {
    floors: 3, ridgeH: 2.8, eaveOut: 0.62,
  });

  /* =====================================================================
     8) COURTYARDS, SPORTS FACILITIES, FORECOURT & PERIMETER FENCE (6-Scale!)
     ===================================================================== */
  // East Courtyard: Bright blue rubberized running track + orange lane dividers
  const trU0 = 94.0, trU1 = 149.2, trV0 = 13.5, trV1 = 59.5;
  LMK.put(matBlueTrack, box(frC, (trU0 + trU1) * 0.5, (trV0 + trV1) * 0.5, 0.01, trU1 - trU0, 0.06, trV1 - trV0), fidIgn);
  for (const off of [1.2, 2.5, 3.8]) {
    LMK.put(matTrackLine, box(frC, (trU0 + trU1) * 0.5, trV0 + off, 0.075, trU1 - trU0 - off * 2, 0.02, 0.14), fidIgn);
    LMK.put(matTrackLine, box(frC, (trU0 + trU1) * 0.5, trV1 - off, 0.075, trU1 - trU0 - off * 2, 0.02, 0.14), fidIgn);
  }
  // Striped two-tone green synthetic turf soccer field inside the blue running track
  const sfU0 = 98.2, sfU1 = 145.0, sfV0 = 18.5, sfV1 = 54.5;
  const nStripes = 10, stW = (sfU1 - sfU0) / nStripes;
  for (let i = 0; i < nStripes; i++) {
    LMK.put(i % 2 === 0 ? matTurfA : matTurfB, box(frC, sfU0 + (i + 0.5) * stW, (sfV0 + sfV1) * 0.5, 0.05, stW + 0.04, 0.06, sfV1 - sfV0), fidIgn);
  }
  // Soccer field crisp white lines & 2 goal frames
  const sfCU = (sfU0 + sfU1) * 0.5, sfCV = (sfV0 + sfV1) * 0.5, sfW = sfU1 - sfU0, sfD = sfV1 - sfV0;
  LMK.put(matCourtPaint, box(frC, sfCU, sfV0 + 0.25, 0.115, sfW - 0.5, 0.02, 0.18), fidIgn);
  LMK.put(matCourtPaint, box(frC, sfCU, sfV1 - 0.25, 0.115, sfW - 0.5, 0.02, 0.18), fidIgn);
  LMK.put(matCourtPaint, box(frC, sfU0 + 0.25, sfCV, 0.115, 0.18, 0.02, sfD - 0.5), fidIgn);
  LMK.put(matCourtPaint, box(frC, sfU1 - 0.25, sfCV, 0.115, 0.18, 0.02, sfD - 0.5), fidIgn);
  LMK.put(matCourtPaint, box(frC, sfCU, sfCV, 0.115, 0.18, 0.02, sfD - 0.5), fidIgn);
  for (const gx of [sfU0 + 0.6, sfU1 - 0.6]) {
    const dir = gx < sfCU ? 1 : -1;
    LMK.put(matCourtPaint, box(frC, gx + dir * 2.8, sfCV, 0.115, 5.6, 0.02, 13.0), fidIgn);
    LMK.put(matTurfA, box(frC, gx + dir * 2.7, sfCV, 0.125, 5.2, 0.02, 12.6), fidIgn);
    // Goal posts & crossbar
    for (const gv of [-2.4, 2.4]) LMK.put(matCourtPaint, box(frC, gx, sfCV + gv, 0.08, 0.12, 2.1, 0.12), fidIgn);
    LMK.put(matCourtPaint, box(frC, gx, sfCV, 2.12, 0.12, 0.12, 4.92), fidIgn);
  }

  // West Courtyard: Blue outdoor basketball court between Aula & Gedung Ignatius
  const bcU0 = 51.6, bcU1 = 73.2, bcV0 = 16.5, bcV1 = 56.5;
  LMK.put(matCourtBlue, box(frC, (bcU0 + bcU1) * 0.5, (bcV0 + bcV1) * 0.5, 0.03, bcU1 - bcU0, 0.06, bcV1 - bcV0), fidAula);
  LMK.put(matCourtPaint, box(frC, (bcU0 + bcU1) * 0.5, (bcV0 + bcV1) * 0.5, 0.095, bcU1 - bcU0 - 1.2, 0.02, 0.16), fidAula);
  for (const [hu, dir] of [[bcU0 + 1.0, 1], [bcU1 - 1.0, -1]]) {
    for (const hv of [bcV0 + 10.0, bcV1 - 10.0]) {
      LMK.put(matDarkSteel, box(frC, hu, hv, 0.05, 0.22, 3.05, 0.22), fidAula);
      LMK.put(matCourtPaint, box(frC, hu + dir * 0.65, hv, 2.85, 0.12, 1.05, 1.75), fidAula);
    }
  }

  // Jl. Menteng Raya herringbone paving-block forecourt, black-yellow curbs & perimeter wrought-iron fence
  LMK.put(matPaving, box(frE, ewU0 + ewU1 * 0.5, -9.2, -0.02, ewU1 + 4.0, 0.09, 18.4), fidEast);
  for (let i = 0; i < 16; i++) {
    const cuOff = 4.0 + i * 4.6;
    if (cuOff >= 24.5 && cuOff <= 43.5) continue;
    LMK.put(i % 2 === 0 ? matCurbYel : matCurbBlk, box(frE, cuOff, -14.8, 0.04, 4.4, 0.16, 0.32), fidEast);
  }
  // Perimeter fence at n = -18.5 (clears Jl. Menteng Raya carriageway at n = -24..-28!)
  const fenceV = -18.5;
  for (let fu = -1.0; fu <= ewU1 + 1.0; fu += 4.6) {
    const inGate = fu >= 25.0 && fu <= 43.0;
    if (inGate) continue;
    // White masonry pillar with cap
    LMK.put(matWarmWhite, box(frE, fu, fenceV, PLINTH_EMBED_Y, 0.52, 2.45 - PLINTH_EMBED_Y, 0.52), fidEast);
    LMK.put(matWarmWhite, box(frE, fu, fenceV, 2.42, 0.66, 0.14, 0.66), fidEast);
    if (fu + 4.6 <= ewU1 + 1.0 && !(fu + 4.6 >= 25.0 && fu + 4.6 <= 43.0)) {
      const midU = fu + 2.3;
      // Low white plinth wall
      LMK.put(matWarmWhite, box(frE, midU, fenceV, PLINTH_EMBED_Y, 4.18, 0.62 - PLINTH_EMBED_Y, 0.30), fidEast);
      // Black ornamental wrought-iron fence rails + vertical pickets
      LMK.put(matFenceIron, box(frE, midU, fenceV, 0.72, 4.12, 0.08, 0.08), fidEast);
      LMK.put(matFenceIron, box(frE, midU, fenceV, 2.12, 4.12, 0.08, 0.08), fidEast);
      for (let p = -1.6; p <= 1.61; p += 0.40) {
        LMK.put(matFenceIron, box(frE, midU + p, fenceV, 0.62, 0.05, 1.56, 0.05), fidEast);
      }
    }
  }

  /* ---- Register sterile exclusions so zero generic poles/props spawn on sports fields or driveway ---- */
  const [ecX, ecZ] = frC.P(121.6, 36.5);
  registerParcelExclusion(ctx, ecX, ecZ, 56, 48, KANISIUS_YAW, 'kolese_kanisius_soccer_field');
  const [wcX, wcZ] = frC.P(62.4, 36.5);
  registerParcelExclusion(ctx, wcX, wcZ, 24, 42, KANISIUS_YAW, 'kolese_kanisius_basketball_court');
  const [fcX, fcZ] = frE.P(ewU1 * 0.5, -9.2);
  registerParcelExclusion(ctx, fcX, fcZ, ewU1 + 2.0, 18.0, KANISIUS_EAST_YAW, 'kolese_kanisius_forecourt');

  /* ---- Curated shade trees (strictly clear of walls & sports turf per tree-clearance.js) ---- */
  if (Array.isArray(ctx.state?.EXTRA_TREES)) {
    const trees = [
      // Menteng Raya inside-fence shade row (clear of porte-cochere & fence)
      { fr: frE, u: 8.5, v: -15.8, sp: 'ketapang_tier', sc: 0.92 },
      { fr: frE, u: 17.5, v: -15.8, sp: 'tabebuya', sc: 0.88 },
      { fr: frE, u: 51.0, v: -15.8, sp: 'ketapang_tier', sc: 0.94 },
      { fr: frE, u: 61.0, v: -15.8, sp: 'palem', sc: 1.05 },
      { fr: frE, u: 71.0, v: -15.8, sp: 'tabebuya', sc: 0.90 },
      // West courtyard corner shade pockets (clear of basketball courts & Aula)
      { fr: frC, u: 54.0, v: 61.8, sp: 'glodokan', sc: 0.88 },
      { fr: frC, u: 69.0, v: 61.8, sp: 'glodokan', sc: 0.85 },
      // Kapel courtyard green strip palms
      { fr: frC, u: 118.0, v: 10.6, sp: 'palem', sc: 0.92 },
      { fr: frC, u: 130.0, v: 10.6, sp: 'palem', sc: 0.92 },
      { fr: frC, u: 141.0, v: 10.6, sp: 'palem', sc: 0.90 },
    ];
    for (const t of trees) {
      const [wx, wz] = t.fr.P(t.u, t.v);
      ctx.state.EXTRA_TREES.push([wx, wz, t.sp, t.sc, 1.0, 2]);
    }
  }
}
