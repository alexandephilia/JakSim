import * as THREE from 'three';
import { put3DText, measure3DText } from './text-3d.js';

/**
 * Overhaul blok belakang Hotel Mega Anggrek & Convention
 * (Jl. Arjuna I A RT 2/RW 8, Jl. Arjuna I C, Jl. Kemanggisan Jaya I, Jl. Kemanggisan Ilir XI):
 *  - 9 hunian/vila berpagar beratap genteng matte (`mkMatteTile`, klon `ctx.tileM` -> 0 shader key baru!)
 *  - 1 pos jaga kecil 1 lantai (`ov_986a4bca85`, menggantikan tower kaca biru 4 lantai generik)
 *  - Kolam renang halaman belakang berdek kayu (terverifikasi Esri World Imagery z19)
 *  - Masjid Al-Amin Kemanggisan (`w494561816`, atap limasan terakota matte + serambi selatan terang + menara sudut)
 *  - Taman saku lingkungan (`w500853764`, rumput y = 0.185, jalur setapak, bangku, lampu globe, pohon teduh)
 *
 * Seluruh elevasi parsel mematuhi tangga elevasi ketat JakSim:
 *   landuse <= 0.15 < taman/lawn 0.185 < halaman/aspal parsel 0.192..0.196 < trotoar 0.222 < jalan 0.302..0.360.
 * ZERO new literal `patch()` keys, ZERO `Math.random()`, ZERO invented tenant/brand names.
 */
export function initArjunaMegaRearOverhaul(ctx, shared) {
  const { frame, ext, hip, polyLimasan, safeInset, hollowParapet } = ctx.LK;
  const {
    LMK, addDet, archSolidPBR, box, centroid, cyl, edges, flatPoly, groundMat,
    matAndesite, matAplGlass, matCoolGrey, matDarkCharc, matWhiteClean,
    scene, subdividedFlatPoly, w1Pool, w1SkyGlass, woodLM,
  } = ctx;
  const {
    matGalvSteel, matMegaStone, matTollGlow, mkMatteTile,
  } = shared;

  const matRoofMaroon = mkMatteTile(0x753528, 'tmRearRoofMar');
  const matRoofTerra  = mkMatteTile(0xa34a36, 'tmRearRoofTer');
  const matRoofSlate  = mkMatteTile(0x3f464d, 'tmRearRoofSlt');
  const matRoofCharc  = mkMatteTile(0x353b42, 'tmRearRoofChr');
  const matWallWarm   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe4dac6, roughness: 0.90, metalness: 0.0 }), 'tmRearWrm', { scale: 0.42, wetK: 0.24 });
  const matWallSand   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xd9cfbc, roughness: 0.90, metalness: 0.0 }), 'tmRearSnd', { scale: 0.44, wetK: 0.24 });
  const matWallSoft   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xebe6db, roughness: 0.90, metalness: 0.0 }), 'tmRearSft', { scale: 0.42, wetK: 0.24 });
  const matFlatRoof   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x4c5156, roughness: 0.92, metalness: 0.0 }), 'tmRearFlatRoof', { scale: 0.48, wetK: 0.28 });
  const matMosqueGrn  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1e5c3a, roughness: 0.68, metalness: 0.08 }), 'tmMsqGrn', { scale: 0.36, wetK: 0.20 });

  const matLotAsph = groundMat(2, { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -3 });
  const matLotLawn = groundMat(1, { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -3 });
  const matLotWalk = groundMat(0, { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -4 });

  const putGroundPoly = (ring, y, mat) => {
    const g = (subdividedFlatPoly || flatPoly)([ring], y, -1);
    if (g.attributes.aRoad) {
      for (let i = 0; i < g.attributes.aRoad.count; i++) g.attributes.aRoad.setXYZ(i, 24, 1, 0);
    }
    const m = new THREE.Mesh(g, mat);
    m.receiveShadow = true;
    m.castShadow = false;
    m.userData.staticFreeze = true;
    scene.add(m);
  };

  /* Expand a footprint outward by a fixed scalar from its centroid (safe for near-convex estate footprints). */
  const expandRing = (ring, c, padM) => ring.map(([x, z]) => {
    const dx = x - c[0], dz = z - c[1], d = Math.hypot(dx, dz) || 1;
    return [x + (dx / d) * padM, z + (dz / d) * padM];
  });

  /* Punched dark windows along all outer walls of a low-rise residential estate (no coplanar overlap). */
  const dressEstateWalls = (ring, c, H, nFloors, fid) => {
    const flH = (H - 0.55) / nFloors;
    for (const e of edges(ring, 3.6)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      let nx = e.n[0], nz = e.n[1];
      if ((mx - c[0]) * nx + (mz - c[1]) * nz < 0) { nx = -nx; nz = -nz; }
      const fE = frame(e.a[0], e.a[1], Math.atan2(e.t[1], e.t[0]));
      const sOut = (fE.v[0] * nx + fE.v[1] * nz) >= 0 ? 1 : -1;
      const nCols = Math.max(1, Math.floor((e.l - 1.6) / 3.4));
      for (let k = 0; k < nCols; k++) {
        const u = 1.0 + ((k + 0.5) / nCols) * (e.l - 2.0);
        for (let fl = 0; fl < nFloors; fl++) {
          const yF = 0.55 + fl * flH;
          LMK.put(matDarkCharc, box(fE, u, sOut * 0.04, yF + 0.72, 1.38, 1.28, 0.10), fid);
          LMK.put(matAplGlass,  box(fE, u, sOut * 0.09, yF + 0.78, 1.22, 1.14, 0.04), fid);
          LMK.put(matWhiteClean, box(fE, u, sOut * 0.12, yF + 0.62, 1.54, 0.10, 0.20), fid);
        }
      }
    }
  };

  /* Low-rise residential perimeter wall with open gate gap on the longest edge facing the nearest street direction. */
  const emitPerimeterWall = (lotRing, c, gateDirX, gateDirZ, wallMat) => {
    const es = edges(lotRing, 2.5);
    let gateIdx = 0, bestDot = -1e9;
    es.forEach((e, idx) => {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      let nx = e.n[0], nz = e.n[1];
      if ((mx - c[0]) * nx + (mz - c[1]) * nz < 0) { nx = -nx; nz = -nz; }
      const sc = nx * gateDirX + nz * gateDirZ;
      if (sc > bestDot) { bestDot = sc; gateIdx = idx; }
    });
    es.forEach((e, idx) => {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      if (ctx.roadNear?.(mx, mz, -1, 0.4) || ctx.inBld?.(mx, mz, 0.25)) return;
      const fE = frame(e.a[0], e.a[1], Math.atan2(e.t[1], e.t[0]));
      if (idx === gateIdx && e.l > 7.5) {
        const gW = 4.2, side = (e.l - gW) * 0.5;
        for (const [uM, sp] of [[side * 0.5, side], [e.l - side * 0.5, side]]) {
          LMK.put(wallMat,      box(fE, uM, 0, -0.10, sp, 1.15, 0.24), -1);
          LMK.put(matDarkCharc, box(fE, uM, 0,  1.05, sp - 0.1, 0.85, 0.06), -1);
        }
        LMK.put(wallMat, box(fE, side, 0, -0.10, 0.40, 2.15, 0.40), -1);
        LMK.put(wallMat, box(fE, e.l - side, 0, -0.10, 0.40, 2.15, 0.40), -1);
        LMK.put(matDarkCharc, box(fE, e.l * 0.5, 0, 0.22, gW - 0.12, 1.55, 0.08), -1);
      } else {
        LMK.put(wallMat,      box(fE, e.l * 0.5, 0, -0.10, e.l, 1.85, 0.22), -1);
        LMK.put(matAndesite,  box(fE, e.l * 0.5, 0,  1.74, e.l + 0.06, 0.12, 0.30), -1);
      }
    });
  };

  /* Generic walled gated estate builder (pitched matte clay-tile OR modern flat roof with capped hollow parapet). */
  const buildEstate = (ring, fid, opts) => {
    const {
      H = 6.6, nFloors = 2, wallMat = matWallWarm, roofMat = matRoofSlate,
      flatRoof = false, roofRise = 3.1, apronPad = 2.6, gateDir = [-0.34, -0.94],
      withWall = true,
    } = opts;
    const c = centroid(ring);
    if (apronPad > 0) {
      const lot = expandRing(ring, c, apronPad);
      const safeLot = lot.map(([x, z]) => (ctx.roadNear?.(x, z, -1, 0.2) ? [(x + c[0]) * 0.5, (z + c[1]) * 0.5] : [x, z]));
      putGroundPoly(safeLot, 0.192, matLotAsph);
      if (withWall) emitPerimeterWall(safeLot, c, gateDir[0], gateDir[1], matWhiteClean);
    }
    LMK.put(matMegaStone, ext([ring], -0.15, 0.50), fid);
    LMK.put(wallMat,      ext([ring],  0.50, H - 0.35), fid);
    LMK.put(matWhiteClean, ext([ring], H - 0.35, H), fid);
    dressEstateWalls(ring, c, H, nFloors, fid);
    if (flatRoof) {
      const inner = safeInset(ring, 0.35) || ring;
      LMK.put(matFlatRoof,   ext([inner], H - 0.10, H + 0.12), fid);
      LMK.put(matWhiteClean, hollowParapet(ring, H - 0.05, H + 0.88, 0.14, 0.38), fid);
      LMK.put(matCoolGrey,   box(frame(c[0], c[1], -0.35), 2.4, -1.6, H + 0.12, 2.2, 0.95, 1.5), fid);
      LMK.put(matWhiteClean, cyl(c[0] - 2.2, c[1] + 1.8, H + 0.12, 1.25, 0.58, 0.58, 8), fid);
    } else {
      LMK.put(roofMat, polyLimasan(ring, H - 0.04, roofRise, 0.55), fid);
    }
  };

  /* 1) Tiny 1-story security post / kiosk (kills old 4-story skinny blue-glass tower at SW corner of Mega Anggrek) */
  addDet('ov_986a4bca85', ({ fid, ring }) => {
    buildEstate(ring, fid, { H: 2.9, nFloors: 1, wallMat: matWallSoft, roofMat: matRoofSlate, roofRise: 1.05, apronPad: 0, withWall: false });
  });

  /* 2) Immediate rear gated estates behind Hotel Mega Anggrek (apronPad <= 0.70 m -> strictly disjoint across 1.5 m min lot gap!) */
  addDet('w500836388', ({ fid, ring }) => buildEstate(ring, fid, { H: 5.4, nFloors: 2, wallMat: matWallWarm, roofMat: matRoofTerra,  roofRise: 2.5, apronPad: 0.70, gateDir: [0.94, -0.34] }));
  addDet('w500625787', ({ fid, ring }) => buildEstate(ring, fid, { H: 6.4, nFloors: 2, wallMat: matWallSand, roofMat: matRoofSlate,  roofRise: 3.2, apronPad: 0.70, gateDir: [-0.34, -0.94] }));
  addDet('w500625793', ({ fid, ring }) => buildEstate(ring, fid, { H: 7.2, nFloors: 2, wallMat: matWallWarm, roofMat: matRoofMaroon, roofRise: 3.6, apronPad: 0.70, gateDir: [-0.34, -0.94] }));
  addDet('w500625415', ({ fid, ring }) => buildEstate(ring, fid, { H: 6.8, nFloors: 2, wallMat: matWallSoft, roofMat: matRoofSlate,  roofRise: 3.2, apronPad: 0.70, gateDir: [-0.34, -0.94] }));
  addDet('w500625404', ({ fid, ring }) => buildEstate(ring, fid, { H: 6.6, nFloors: 2, wallMat: matWallSand, roofMat: matRoofCharc,  roofRise: 3.0, apronPad: 0.70, gateDir: [-0.34, -0.94] }));
  addDet('w500625789', ({ fid, ring }) => buildEstate(ring, fid, { H: 6.0, nFloors: 2, wallMat: matWallWarm, roofMat: matRoofTerra,  roofRise: 2.9, apronPad: 0.70, gateDir: [-0.94, 0.34] }));
  addDet('w500625792', ({ fid, ring }) => buildEstate(ring, fid, { H: 7.0, nFloors: 2, wallMat: matWallSoft, flatRoof: true, apronPad: 0.70, gateDir: [0.34, 0.94] }));
  addDet('w500625786', ({ fid, ring }) => buildEstate(ring, fid, { H: 6.8, nFloors: 2, wallMat: matWallWarm, flatRoof: true, apronPad: 0.70, gateDir: [0.34, 0.94] }));
  addDet('w500625784', ({ fid, ring }) => buildEstate(ring, fid, { H: 6.4, nFloors: 2, wallMat: matWallSand, roofMat: matRoofCharc,  roofRise: 2.9, apronPad: 0.70, gateDir: [0.34, 0.94] }));

  /* Disjoint paved courtyard between w500625787 (v1=64.7) & w500625789 (v0=75.5) */
  {
    const fBlk = frame(-4150, 175, -0.352);
    const courtRing = [fBlk.P(-48.5, 66.2), fBlk.P(-24.0, 66.2), fBlk.P(-24.0, 74.0), fBlk.P(-48.5, 74.0)];
    putGroundPoly(courtRing, 0.192, matLotAsph);
  }

  /* 3) Verified private backyard swimming pool between w500625404 (z1=216) & w500625784 (z0=239.5) */
  {
    const px = -4080.5, pz = 228.5;
    if (!ctx.roadNear?.(px, pz, -1, 1.5) && !ctx.inBld?.(px, pz, 2.0)) {
      const fPl = frame(px, pz, -0.18);
      const yY = 0.190;
      const yardRing = [fPl.P(-7.6, -5.8), fPl.P(7.6, -5.8), fPl.P(7.6, 5.8), fPl.P(-7.6, 5.8)];
      putGroundPoly(yardRing, yY, matLotLawn);
      LMK.put(woodLM || matWallSand, box(fPl, 0, 0, yY + 0.01, 12.8, 0.10, 7.4), -1);
      /* 4-sided raised white stone coping framing recessed turquoise water (zero water-vs-coping z-fighting) */
      LMK.put(w1Pool || w1SkyGlass,  box(fPl, 0, 0, yY + 0.10, 10.2, 0.11, 4.9), -1);
      LMK.put(matWhiteClean, box(fPl,  0, -2.72, yY + 0.10, 11.3, 0.16, 0.56), -1);
      LMK.put(matWhiteClean, box(fPl,  0,  2.72, yY + 0.10, 11.3, 0.16, 0.56), -1);
      LMK.put(matWhiteClean, box(fPl, -5.38, 0, yY + 0.10, 0.56, 0.16, 4.90), -1);
      LMK.put(matWhiteClean, box(fPl,  5.38, 0, yY + 0.10, 0.56, 0.16, 4.90), -1);
      for (const du of [-5.8, 5.8]) {
        const [ux, uz] = fPl.P(du, -2.2);
        LMK.put(matGalvSteel,  cyl(ux, uz, yY + 0.10, 2.2, 0.04, 0.04, 6), -1);
        LMK.put(matWhiteClean, new THREE.ConeGeometry(1.25, 0.38, 8).translate(ux, yY + 2.38, uz), -1);
      }
    }
  }

  /* 4) Masjid Al-Amin Kemanggisan (w494561816, verified Esri z19 south tile: terracotta limasan + pale south canopy) */
  addDet('w494561816', ({ fid, ring }) => {
    const c = centroid(ring);
    const H = 7.4;
    const yard = expandRing(ring, c, 3.2).map(([x, z]) => (ctx.roadNear?.(x, z, -1, 0.3) ? [(x + c[0]) * 0.5, (z + c[1]) * 0.5] : [x, z]));
    putGroundPoly(yard, 0.194, matLotAsph);
    emitPerimeterWall(yard, c, -0.1, 0.99, matWhiteClean);
    LMK.put(matMegaStone,  ext([ring], -0.15, 0.65), fid);
    LMK.put(matWallSoft,   ext([ring],  0.65, H - 0.55), fid);
    LMK.put(matMosqueGrn,  ext([ring],  H - 0.55, H - 0.18), fid);
    LMK.put(matWhiteClean, ext([ring],  H - 0.18, H), fid);
    dressEstateWalls(ring, c, H - 0.5, 1, fid);
    /* Two-tier Javanese matte terracotta limasan roof */
    LMK.put(matRoofTerra, polyLimasan(ring, H - 0.04, 3.8, 0.75), fid);
    const fMsq = frame(c[0], c[1], 0.14);
    LMK.put(matWallSoft,   box(fMsq, -1.0, -1.5, H + 2.9, 6.4, 1.35, 6.4), fid);
    LMK.put(matRoofTerra,  hip(fMsq, -4.6, 2.6, -5.1, 2.1, H + 4.25, H + 6.9), fid);
    LMK.put(matGalvSteel,  cyl(...fMsq.P(-1.0, -1.5), H + 6.85, 1.45, 0.08, 0.03, 8), fid);
    /* Bright pale south veranda canopy (distinct bright white south roof edge on Esri z19 south tile) */
    LMK.put(matWhiteClean, box(fMsq, 0.5, 7.6, 3.85, 16.5, 0.42, 4.8), fid);
    for (const du of [-6.8, -2.2, 2.4, 7.0]) {
      LMK.put(matWallSoft, cyl(...fMsq.P(du, 9.6), -0.10, 3.95, 0.22, 0.20, 8), fid);
    }
    /* Compact NE corner minaret */
    const [mx, mz] = fMsq.P(8.6, -7.8);
    LMK.put(matWallSoft,  box(frame(mx, mz, 0.14), 0, 0, -0.15, 2.8, 12.2, 2.8), fid);
    LMK.put(matMosqueGrn, box(frame(mx, mz, 0.14), 0, 0, 11.9, 3.2, 0.55, 3.2), fid);
    LMK.put(matMosqueGrn, new THREE.ConeGeometry(1.45, 2.4, 8).translate(mx, 13.6, mz), fid);
    LMK.put(matGalvSteel, cyl(mx, mz, 14.7, 1.3, 0.06, 0.02, 8), fid);
    /* Verified OSM nameplate "MASJID AL-AMIN" on south veranda fascia */
    const lbl = 'MASJID AL-AMIN';
    const ch = Math.min(0.46, 11.0 / (measure3DText(lbl, 1.0, 0.10) || 12));
    const [sx, sz] = fMsq.P(0.5, 10.04);
    put3DText(LMK, matMosqueGrn, lbl, sx, 3.86, sz, fMsq.v[0], fMsq.v[1], ch, 0.08, fid, 0.10, 0.03);
  });

  /* 5) Neighborhood pocket park w500853764 west of Masjid Al-Amin (verified OSM + Esri z19 south tile) */
  {
    const pkPoly = [[-4197.5, 348.0], [-4179.5, 347.5], [-4179.0, 376.5], [-4197.5, 377.0]];
    const yPk = 0.185;
    putGroundPoly(pkPoly, yPk, matLotLawn);
    const walkPoly = [[-4190.2, 350.0], [-4186.8, 350.0], [-4186.6, 374.5], [-4190.0, 374.5]];
    putGroundPoly(walkPoly, 0.196, matLotWalk);
    for (const e of edges(pkPoly, 5.0)) {
      const fE = frame(e.a[0], e.a[1], Math.atan2(e.t[1], e.t[0]));
      LMK.put(matAndesite, box(fE, e.l * 0.5, 0, yPk - 0.06, e.l, 0.22, 0.26), -1);
    }
    for (const [bx, bz, ba] of [[-4191.6, 358.0, 1.57], [-4185.2, 366.0, 1.57], [-4191.6, 370.5, 1.57]]) {
      LMK.put(woodLM || matWhiteClean, box(frame(bx, bz, ba), 0, 0, yPk + 0.02, 1.9, 0.44, 0.56), -1);
    }
    for (const [lx, lz] of [[-4191.5, 352.5], [-4185.2, 361.5], [-4185.2, 372.0]]) {
      LMK.put(matDarkCharc, cyl(lx, lz, yPk, 3.1, 0.055, 0.045, 6), -1);
      LMK.put(matTollGlow,  new THREE.SphereGeometry(0.18, 8, 6).translate(lx, yPk + 3.22, lz), -1);
    }
    if (ctx.state?.EXTRA_TREES) {
      for (const [tx, tz, sp, sc] of [
        [-4194.2, 353.0, 'ketapang_tier', 0.88], [-4183.0, 353.5, 'tabebuya', 0.84],
        [-4194.0, 363.5, 'tabebuya',      0.86], [-4182.8, 368.5, 'ketapang_tier', 0.86],
        [-4194.0, 373.2, 'palem',         0.82],
      ]) {
        if (!ctx.roadNear?.(tx, tz, -1, 0.6) && !ctx.inBld?.(tx, tz, 1.5)) {
          ctx.state.EXTRA_TREES.push([tx, tz, sp, sc, 0.8, 3, yPk + 0.02]);
        }
      }
    }
  }

  /* 6) Shade trees across the rear estate yards (compact/medium species, strictly clearance-guarded) */
  if (ctx.state?.EXTRA_TREES) {
    const yardTrees = [
      [-4186, 232, 'ketapang_tier', 0.82], [-4175, 258, 'tabebuya', 0.80],
      [-4148, 212, 'glodokan',      0.84], [-4124, 210, 'ketapang_tier', 0.82],
      [-4096, 208, 'tabebuya',      0.82], [-4090, 224, 'palem', 0.78],
      [-4070, 228, 'palem',         0.78], [-4148, 282, 'ketapang_tier', 0.80],
      [-4122, 272, 'tabebuya',      0.78], [-4092, 260, 'glodokan', 0.80],
      [-4218, 214, 'ketapang_tier', 0.80], [-4230, 236, 'tabebuya', 0.78],
    ];
    for (const [tx, tz, sp, sc] of yardTrees) {
      if (!ctx.roadNear?.(tx, tz, -1, 0.9) && !ctx.inBld?.(tx, tz, 2.0)) {
        ctx.state.EXTRA_TREES.push([tx, tz, sp, sc, 0.75, 3, 0.12]);
      }
    }
  }
}
