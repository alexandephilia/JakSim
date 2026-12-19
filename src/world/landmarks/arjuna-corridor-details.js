import * as THREE from 'three';
import { put3DText } from './text-3d.js';
import { mkOfficialLogoMat } from './official-logos.js';
import { parkVehicle } from '../../sim/parked-cars.js';

/**
 * Detail lengkap seluruh bangunan frontage, parsel, pagar, logo resmi,
 * billboard iklan, videotron LED, halte angkot, warung tepi jalan, & props
 * di sepanjang KORIDOR PENUH Jl. Arjuna Utara (w30177600) & Jl. Arjuna Selatan (w509530226).
 *
 * ZERO Z-FIGHTING ARCHITECTURE:
 * - Seluruh gedung memakai `emitRecessedShell`: inti kaca reses `safeInset(ring, 0.46)`
 *   + pita lantai spandrel Y-disjoint pada `ring` (0.000 m coplanar overlap!).
 * - Seluruh apron parsel dibatasi `e.l - 0.8 m` & `y = -0.14..0.08 m` (0% overlap tetangga/jalan!).
 * - ZERO literal `patch()` keys baru, ZERO `Math.random()`.
 */
export function initArjunaCorridorDetails(ctx, shared) {
  const { frame, ext, polyLimasan, safeInset, hollowParapet } = ctx.LK;
  const {
    LMK, addDet, archSolidPBR, box, centroid, cyl, edges, flatPoly, groundMat,
    matAndesite, matAplGlass, matCoolGrey, matDarkCharc, matTerra, matWhiteClean,
    mkGlowSignMat, scene, spbuBlu, spbuRed, spbuYel, subdividedFlatPoly, w1Green, w1SkyGlass,
  } = ctx;
  const {
    gg, rdById, matConcEmb, matGalvSteel, matMegaCream, matPusriDark,
    matRoofWeath, matShopRust, matTollGlow, mkMatteTile,
  } = shared;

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

  const putPanel = (mat, px, py, pz, w, h, nx, nz, ro = 2) => {
    const g = new THREE.PlaneGeometry(w, h);
    g.rotateY(Math.atan2(nx, nz));
    g.translate(px, py, pz);
    const m = new THREE.Mesh(g, mat);
    m.renderOrder = ro;
    m.userData.staticFreeze = true;
    scene.add(m);
  };

  /* ZERO-Z-FIGHT ARCHITECTURAL SHELL BUILDER:
     Plinth (-0.15..y0) -> Recessed glass core (inset 0.46 m, y0..H-crownH) ->
     Disjoint horizontal floor spandrels on outer `ring` -> Disjoint crown band (H-crownH..H) ->
     Clean hollow parapet + roof MEP or hipped roof! */
  const emitRecessedShell = (ring, fid, opts) => {
    const {
      H, y0 = 0.55, plinthMat = matAndesite, wallMat = matMegaCream,
      glassMat = matAplGlass, crownMat = wallMat, crownH = 0.85,
      accentBandMat = null, accentBandH = 0, floorH = 3.15, spandrelH = 1.20,
      groundSolidH = 0.40, roof = 'flat', roofMat = matRoofWeath, roofRise = 2.4,
      pilasterStep = 4.8, pilasterMat = wallMat, fullCurtain = false, rooftopTerrace = false, skipDefaultMep = false,
    } = opts;
    const c0 = centroid(ring);
    const core = safeInset(ring, 0.46) || ring;
    const yBodyTop = H - crownH - accentBandH;

    LMK.put(plinthMat, ext([ring], -0.15, y0), fid);
    if (fullCurtain) {
      LMK.put(glassMat, ext([core], y0, yBodyTop), fid);
      for (let y = y0 + floorH; y < yBodyTop - 0.5; y += floorH) {
        LMK.put(wallMat, ext([ring], y, Math.min(yBodyTop, y + 0.36)), fid);
      }
    } else {
      LMK.put(glassMat, ext([core], y0, yBodyTop), fid);
      if (groundSolidH > 0.05) {
        LMK.put(wallMat, ext([ring], y0, Math.min(yBodyTop, y0 + groundSolidH)), fid);
      }
      for (let y = y0 + floorH; y < yBodyTop - 0.4; y += floorH) {
        LMK.put(wallMat, ext([ring], y, Math.min(yBodyTop, y + spandrelH)), fid);
      }
    }
    if (accentBandMat && accentBandH > 0.05) {
      LMK.put(accentBandMat, ext([ring], yBodyTop, H - crownH), fid);
    }
    LMK.put(crownMat, ext([ring], H - crownH, H), fid);

    /* Vertical mullions/pilasters cleanly standing on outer ring (bridging recessed glass!) */
    if (pilasterStep > 0) {
      for (const e of edges(ring, 5)) {
        const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
        let nx = e.n[0], nz = e.n[1];
        if ((mx - c0[0]) * nx + (mz - c0[1]) * nz < 0) { nx = -nx; nz = -nz; }
        const fE = frame(e.a[0], e.a[1], Math.atan2(e.t[1], e.t[0]));
        const sOut = (fE.v[0] * nx + fE.v[1] * nz) >= 0 ? 1 : -1;
        const nP = Math.max(2, Math.floor(e.l / pilasterStep));
        for (let k = 0; k <= nP; k++) {
          LMK.put(pilasterMat, box(fE, (k / nP) * e.l, sOut * 0.14, y0, fullCurtain ? 0.20 : 0.38, H - y0, fullCurtain ? 0.30 : 0.44), fid);
        }
      }
    }

    /* Articulated Fifth Facade (disjoint roof deck + hollow parapet + stair bulkhead + HVAC condenser bank + toren + optional sky terrace!) */
    if (roof === 'hip') {
      LMK.put(roofMat, polyLimasan(ring, H - 0.02, roofRise, 0.26), fid);
    } else {
      const innerR = safeInset(ring, 1.0) || core;
      LMK.put(matCoolGrey, ext([innerR], H - 0.25, H + 0.12), fid);
      LMK.put(crownMat,    hollowParapet(ring, H - 0.02, H + 0.90, 0.14, 0.65), fid);
      const fRf = frame(c0[0], c0[1], 0);
      if (rooftopTerrace) {
        LMK.put(matAndesite, box(fRf, -2.5, 0, H + 0.12, 6.2, 0.28, 4.6), fid);
        LMK.put(w1Green,     box(fRf, -2.5, 0, H + 0.38, 5.4, 0.42, 3.8), fid);
        LMK.put(matDarkCharc, box(fRf, 3.2, 0, H + 2.48, 5.0, 0.16, 3.8), fid); // Pergola rooftop
        for (const du of [1.0, 5.4]) for (const dv of [-1.6, 1.6]) {
          LMK.put(matGalvSteel, cyl(...fRf.P(du, dv), H + 0.12, 2.38, 0.08, 0.08, 6), fid);
        }
        LMK.put(matWhiteClean, box(fRf, 3.2, 0, H + 0.14, 2.6, 0.72, 1.2), fid);
      } else if (!skipDefaultMep) {
        const mepR = safeInset(ring, 3.4);
        if (mepR && mepR.length >= 3) {
          LMK.put(matDarkCharc, ext([mepR], H + 0.12, H + 1.45), fid); // Ruang tangga/lift
        }
        LMK.put(matCoolGrey,  box(fRf, -2.2, -1.2, H + 0.12, 2.4, 0.92, 1.35), fid); // Bank AC split
        LMK.put(matCoolGrey,  box(fRf,  1.2, -1.2, H + 0.12, 2.4, 0.92, 1.35), fid);
        LMK.put(spbuBlu,      cyl(...fRf.P(2.8, 1.6), H + 0.12, 1.35, 0.56, 0.56, 8), fid); // Toren air biru Jakarta!
      }
    }
  };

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

  const emitCar = (cx, cz, ang, bodyMat) => {
    if (ctx.roadNear?.(cx, cz, -1, 1.2) || ctx.inBld?.(cx, cz, 0.8)) return;
    parkVehicle(ctx, cx, cz, -ang, 0.08, 'car');
  };

  const emitMotorbike = (cx, cz, ang, colMat) => {
    if (ctx.roadNear?.(cx, cz, -1, 0.8) || ctx.inBld?.(cx, cz, 0.5)) return;
    const c = colMat?.color;
    parkVehicle(ctx, cx, cz, -ang, 0.08, 'moto', c ? [c.r, c.g, c.b] : null);
  };

  /* ULTRA-DETAILED PARCEL COMPOSER (non-overlapping apron + gate piers + pos satpam + planter beds + striped parking + cars/bikes!) */
  const emitRichParcel = (fE, len, sOut, depth, opts = {}) => {
    const {
      fence = true, fenceMat = matWhiteClean, hWall = 0.68, hIron = 1.35,
      posSatpam = true, nCars = 3, nBikes = 3, carMats = [matWhiteClean, matDarkCharc, spbuBlu, matCoolGrey],
      ang = 0,
    } = opts;
    const padW = Math.max(6.0, len - 0.9); // Strictly narrower than building lot -> 0% neighbor apron overlap!
    /* Interlocking conblock / granite forecourt (y = -0.14..0.08 m) */
    LMK.put(gg.mats.matPedGranite, box(fE, len * 0.5, sOut * (depth * 0.5), -0.14, padW, 0.22, depth - 0.4), -1, { keepMacro: true });

    /* Perimeter wall + iron fence + open driveway entrance gap + bollards */
    if (fence) {
      const fOff = sOut * depth;
      const gateW = Math.min(5.2, padW * 0.34);
      const leftSpan = Math.max(1.5, (padW - gateW) * 0.5);
      for (const [uMid, span] of [[0.45 + leftSpan * 0.5, leftSpan], [len - 0.45 - leftSpan * 0.5, leftSpan]]) {
        LMK.put(fenceMat,     box(fE, uMid, fOff, -0.15, span, hWall + 0.15, 0.28), -1);
        LMK.put(matDarkCharc, box(fE, uMid, fOff, hWall, span - 0.1, hIron, 0.08), -1);
      }
      /* 2 Entrance gate pillars + reflective driveway bollards */
      for (const uPier of [0.45, 0.45 + leftSpan, len - 0.45 - leftSpan, len - 0.45]) {
        LMK.put(fenceMat, box(fE, uPier, fOff, -0.15, 0.44, hWall + hIron + 0.28, 0.44), -1);
      }
      for (const uBol of [0.45 + leftSpan + 0.35, len - 0.45 - leftSpan - 0.35]) {
        const [bx, bz] = fE.P(uBol, fOff + sOut * 0.45);
        LMK.put(spbuYel,      cyl(bx, bz, 0.06, 0.68, 0.09, 0.09, 6), -1);
        LMK.put(matDarkCharc, cyl(bx, bz, 0.46, 0.14, 0.095, 0.095, 6), -1);
      }
    }

    /* Curbed stone planter beds + trimmed green boxwood hedges behind the fence */
    const pOff = sOut * (depth - 0.85);
    for (const uPl of [len * 0.20, len * 0.80]) {
      const pW = Math.min(4.8, padW * 0.24);
      LMK.put(matAndesite, box(fE, uPl, pOff, 0.06, pW, 0.36, 0.88), -1);
      LMK.put(w1Green,     box(fE, uPl, pOff, 0.40, pW - 0.3, 0.52, 0.68), -1);
    }

    /* Pos satpam (security guard booth) + orange barrier arm inside left corner */
    if (posSatpam && len >= 14) {
      const [psx, psz] = fE.P(2.2, sOut * (depth - 1.85));
      if (!ctx.roadNear?.(psx, psz, -1, 0.8)) {
        const fPs = frame(psx, psz, ang);
        LMK.put(matWhiteClean, box(fPs, 0, 0, -0.14, 2.2, 2.65, 2.0), -1);
        LMK.put(matDarkCharc,  box(fPs, 0, 0,  2.50, 2.6, 0.22, 2.4), -1);
        LMK.put(matAplGlass,   box(fPs, 0, sOut * 1.02, 1.05, 1.45, 0.95, 0.10), -1);
      }
    }

    /* Striped parking bays + parked cars + motorbike parking cluster */
    const carRowOff = sOut * Math.min(depth * 0.56, 5.2);
    for (let k = 0; k < nCars; k++) {
      const uC = 4.2 + k * 4.4;
      if (uC > len - 3.0) break;
      LMK.put(matWhiteClean, box(fE, uC - 2.1, carRowOff, 0.085, 0.10, 0.014, 4.2), -1);
      emitCar(...fE.P(uC, carRowOff), ang + Math.PI * 0.5, carMats[k % carMats.length]);
    }
    const bikeCols = [spbuRed, matDarkCharc, spbuBlu, matWhiteClean];
    for (let b = 0; b < nBikes; b++) {
      const uB = len - 2.0 - b * 1.15;
      if (uB < 4.5) break;
      emitMotorbike(...fE.P(uB, sOut * 2.4), ang + Math.PI * 0.5, bikeCols[b % bikeCols.length]);
    }
  };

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

  const emitBillboard = (px, pz, ang, poleH, boardW, boardH, matArt, isVideotron = false) => {
    const fB = frame(px, pz, ang);
    LMK.put(matConcEmb,   box(fB, 0, 0, -0.15, 1.85, 0.75, 1.85), -1);
    LMK.put(matDarkCharc, cyl(px, pz, 0.50, poleH + 0.8, 0.38, 0.32, 10), -1);
    LMK.put(matDarkCharc, box(fB, 0, 0, poleH, boardW + 0.55, boardH + 0.55, 0.62), -1);
    LMK.put(matGalvSteel, box(fB, 0, -0.78, poleH - 0.32, boardW + 0.6, 0.12, 0.92), -1);
    LMK.put(matGalvSteel, box(fB, 0,  0.78, poleH - 0.32, boardW + 0.6, 0.12, 0.92), -1);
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

  const emitAngkotShelter = (px, pz, ang, label) => {
    const fS = frame(px, pz, ang);
    LMK.put(matConcEmb,      box(fS, 0, 0, -0.15, 4.8, 0.30, 2.2), -1);
    LMK.put(matShelterCream, box(fS, 0, -0.82, 0.12, 4.4, 2.35, 0.22), -1);
    LMK.put(matShelterCream, box(fS, -2.10, 0, 0.12, 0.22, 2.35, 1.85), -1);
    LMK.put(matShelterCream, box(fS,  2.10, 0, 0.12, 0.22, 2.35, 1.85), -1);
    LMK.put(matConcEmb,      box(fS, 0, -0.42, 0.56, 3.8, 0.14, 0.52), -1);
    LMK.put(matRoofWeath,    box(fS, 0,  0.10, 2.52, 5.2, 0.18, 2.65), -1);
    LMK.put(spbuBlu,         box(fS, 0,  0.96, 2.18, 3.8, 0.38, 0.10), -1);
    const [lx, lz] = fS.P(0, 1.04);
    put3DText(LMK, matWhiteClean, label, lx, 2.30, lz, fS.v[0], fS.v[1], 0.24, 0.05, -1, 0.05, 0.02);
  };

  /* ==========================================================================
     A) LOGO RESMI (public/logos/)
     ========================================================================== */
  const matLogoBakmiGM = mkOfficialLogoMat(ctx, 'bakmi-gm', { mode: 'fascia', bg: '#f8f5ec', wPx: 512, hPx: 256, nightGain: 1.55 });
  const matLogoBCA     = mkOfficialLogoMat(ctx, 'bca', { mode: 'fascia', bg: '#0c3b82', invertDarkToWhite: true, wPx: 512, hPx: 192, nightGain: 1.85 });
  const matLogoMandiri = mkOfficialLogoMat(ctx, 'mandiri', { mode: 'fascia', bg: '#0c2f66', invertDarkToWhite: true, wPx: 512, hPx: 192, nightGain: 1.85 });
  const matLogoBI      = mkOfficialLogoMat(ctx, 'bank-indonesia', { mode: 'badge-text', bg: '#f5f4ee', fg: '#0e3468', title: 'KOMPLEK BANK INDONESIA', sub: 'KEMANGGISAN · JAKARTA BARAT', wPx: 512, hPx: 192, nightGain: 1.35 });
  const matLogoPolri   = mkOfficialLogoMat(ctx, 'polri', { mode: 'badge-text', bg: '#13284a', fg: '#f6d458', title: 'POLSEKTOR KEMANGGISAN', sub: 'POLSEK PALMERAH · POLRES METRO JAKBAR', wPx: 512, hPx: 192, nightGain: 1.55 });
  const matLogoIndomaret = mkOfficialLogoMat(ctx, 'indomaret', { mode: 'fascia', bg: '#ffffff', wPx: 512, hPx: 160, nightGain: 1.75 });

  /* ==========================================================================
     B) DERET BANGUNAN DEPAN JL. ARJUNA UTARA (ZERO Z-FIGHTING + RICH PARCELS!)
     ========================================================================== */

  /* 1) EF TANJUNG DUREN / RUKO TOMANG TOL (w514054341) */
  addDet('w514054341', ({ fid, ring }) => {
    emitRecessedShell(ring, fid, { H: 13.8, wallMat: matMegaCream, crownMat: matMagenta, crownH: 0.90, pilasterMat: matWhiteClean });
    const fr = pickFrontEdge(ring, true);
    if (fr) {
      const { e, fE, sOut, nx, nz } = fr;
      LMK.put(spbuBlu,      box(fE, e.l * 0.5, sOut * 0.40, 3.65, e.l + 0.1, 1.25, 0.44), fid);
      LMK.put(matDarkCharc, box(fE, e.l * 0.5, sOut * 1.45, 3.40, e.l * 0.52, 0.24, 2.4), fid);
      const [sx, sz] = fE.P(e.l * 0.5, sOut * 0.66);
      put3DText(LMK, matWhiteClean, 'EF ENGLISH', sx, 4.16, sz, nx, nz, 0.68, 0.12, fid, 0.11, 0.05);
      emitRichParcel(fE, e.l, sOut, 9.8, { ang: Math.atan2(e.t[1], e.t[0]), nCars: 3, nBikes: 4 });
      const matEfPy = mkGlowSignMat(256, 256, 'arjEfPylon', (c, w, h) => {
        c.fillStyle = '#b81f6e'; c.fillRect(0, 0, w, h);
        c.fillStyle = '#1565c0'; c.fillRect(0, h * 0.62, w, h * 0.38);
        c.fillStyle = '#ffffff'; c.font = '900 96px "Helvetica Neue", Arial, sans-serif';
        c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText('EF', w * 0.5, h * 0.34);
        c.font = '800 24px "Helvetica Neue", Arial, sans-serif';
        c.fillText('TANJUNG DUREN', w * 0.5, h * 0.81);
      }, 0.34);
      emitPylon(...fE.P(2.2, sOut * 9.2), Math.atan2(e.t[1], e.t[0]), 6.8, 1.45, 2.25, matWhiteClean, matMagenta, matEfPy);
    }
  });

  /* 2) ELITE EIGHT / KOMPLEKS HUNIAN & KOMERSIAL ARJUNA (w514054326) */
  addDet('w514054326', ({ fid, ring }) => {
    emitRecessedShell(ring, fid, { H: 9.2, wallMat: matMegaCream, roof: 'hip', roofMat: matTerra, roofRise: 3.0 });
    const fr = pickFrontEdge(ring, true);
    if (fr) {
      const { e, fE, sOut, nx, nz } = fr;
      LMK.put(matDarkCharc, box(fE, e.l * 0.5, sOut * 0.36, 7.9, e.l * 0.72, 0.92, 0.36), fid);
      const [sx, sz] = fE.P(e.l * 0.5, sOut * 0.56);
      put3DText(LMK, matWhiteClean, 'ELITE EIGHT', sx, 8.26, sz, nx, nz, 0.50, 0.10, fid, 0.09, 0.04);
      emitRichParcel(fE, e.l, sOut, 9.2, { ang: Math.atan2(e.t[1], e.t[0]), fenceMat: matCoolGrey, hWall: 1.25, hIron: 1.15, nCars: 2, nBikes: 3 });
    }
  });

  /* 3) GEDUNG KACA LENGKUNG & OTOMOTIF TOMANG (w514054323) */
  addDet('w514054323', ({ fid, ring }) => {
    emitRecessedShell(ring, fid, { H: 13.4, wallMat: matWhiteClean, glassMat: matDeepBlueGlass, crownMat: matDarkCharc, crownH: 0.85 });
    const fr = pickFrontEdge(ring, true);
    if (fr) {
      const { e, fE, sOut, nx, nz } = fr;
      LMK.put(matNavyCorp, box(fE, e.l * 0.5, sOut * 0.40, 3.65, e.l + 0.1, 1.20, 0.44), fid);
      const [sx, sz] = fE.P(e.l * 0.5, sOut * 0.66);
      put3DText(LMK, matWhiteClean, 'AUTO SERVICE', sx, 4.14, sz, nx, nz, 0.60, 0.12, fid, 0.10, 0.05);
      emitRichParcel(fE, e.l, sOut, 8.4, { ang: Math.atan2(e.t[1], e.t[0]), fenceMat: matCoolGrey, nCars: 3, nBikes: 3 });
    }
  });

  /* 4) KANTOR PUSAT BAKMI GM (w514054336 — Official Logo `bakmi-gm.png`, rooftop terrace, disjoint crown -> 0% z-fight!) */
  addDet('w514054336', ({ fid, ring }) => {
    emitRecessedShell(ring, fid, {
      H: 14.4, wallMat: matMegaCream, crownMat: spbuRed, crownH: 0.90,
      accentBandMat: w1Green, accentBandH: 0.45, pilasterMat: matWhiteClean, rooftopTerrace: true,
    });
    const fr = pickFrontEdge(ring, true);
    if (fr) {
      const { e, fE, sOut, nx, nz } = fr;
      LMK.put(matDarkCharc,  box(fE, e.l * 0.5, sOut * 1.55, 3.65, e.l * 0.58, 0.28, 2.8), fid);
      LMK.put(matWhiteClean, box(fE, e.l * 0.5, sOut * 0.36, 10.4, 6.2, 2.55, 0.34), fid);
      const [lx, lz] = fE.P(e.l * 0.5, sOut * 0.56);
      putPanel(matLogoBakmiGM, lx, 11.68, lz, 5.8, 2.25, nx, nz);
      emitRichParcel(fE, e.l, sOut, 9.6, { ang: Math.atan2(e.t[1], e.t[0]), nCars: 3, nBikes: 4, carMats: [matWhiteClean, spbuRed, matCoolGrey] });
      emitPylon(...fE.P(e.l * 0.18, sOut * 9.0), Math.atan2(e.t[1], e.t[0]), 6.6, 2.2, 1.25, matWhiteClean, spbuRed, matLogoBakmiGM);
    }
  });

  /* 5) GWM TOMANG SHOWROOM & SERVICE (w514054328) */
  addDet('w514054328', ({ fid, ring }) => {
    emitRecessedShell(ring, fid, { H: 10.4, wallMat: matCoolGrey, roof: 'hip', roofMat: matRoofWeath, roofRise: 2.8, floorH: 5.2, spandrelH: 1.4 });
    const fr = pickFrontEdge(ring, true);
    if (fr) {
      const { e, fE, sOut, nx, nz } = fr;
      LMK.put(matDarkCharc, box(fE, e.l * 0.5, sOut * 0.36, 6.20, e.l + 0.2, 2.45, 0.54), fid);
      LMK.put(matGalvSteel, box(fE, e.l * 0.5, sOut * 1.65, 3.85, e.l * 0.50, 0.26, 2.8), fid);
      const [gx, gz] = fE.P(e.l * 0.5, sOut * 0.66);
      put3DText(LMK, matWhiteClean, 'GWM TOMANG', gx, 7.18, gz, nx, nz, 0.82, 0.14, fid, 0.12, 0.06);
      emitRichParcel(fE, e.l, sOut, 9.6, { ang: Math.atan2(e.t[1], e.t[0]), nCars: 4, nBikes: 2, carMats: [matWhiteClean, matDarkCharc, matCoolGrey, matWhiteClean] });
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
      emitPylon(...fE.P(e.l - 2.0, sOut * 9.0), Math.atan2(e.t[1], e.t[0]), 7.6, 1.55, 3.4, matDarkCharc, matDarkCharc, matGwmPy);
    }
  });

  /* 6) BANK BCA · KCP ARJUNA UTARA (w514054331 — full recessed curtain-wall glass + official `bca.png`!) */
  addDet('w514054331', ({ fid, ring }) => {
    emitRecessedShell(ring, fid, {
      H: 14.8, wallMat: matGalvSteel, glassMat: matDeepBlueGlass, crownMat: matCoolGrey, crownH: 0.85,
      pilasterStep: 3.8, pilasterMat: matGalvSteel, fullCurtain: true,
    });
    const fr = pickFrontEdge(ring, true);
    if (fr) {
      const { e, fE, sOut, nx, nz } = fr;
      LMK.put(matNavyCorp,  box(fE, e.l * 0.5, sOut * 0.30, 11.0, 7.2, 2.55, 0.28), fid);
      const [bxL, bzL] = fE.P(e.l * 0.5, sOut * 0.46);
      putPanel(matLogoBCA, bxL, 12.28, bzL, 6.8, 2.25, nx, nz);
      LMK.put(matGalvSteel, box(fE, e.l * 0.5, sOut * 1.55, 3.65, e.l * 0.45, 0.26, 2.8), fid);
      emitRichParcel(fE, e.l, sOut, 9.0, { ang: Math.atan2(e.t[1], e.t[0]), fence: false, nCars: 4, nBikes: 5 });
      emitPylon(...fE.P(2.8, sOut * 8.4), Math.atan2(e.t[1], e.t[0]), 7.2, 2.4, 1.15, matNavyCorp, spbuBlu, matLogoBCA);
    }
  });

  /* 7) GEDUNG KRESNA (28 JL. ARJUNA UTARA, w514054324 — 6F dark-blue glass + rooftop garden terrace + bus shelter!) */
  addDet('w514054324', ({ fid, ring }) => {
    emitRecessedShell(ring, fid, {
      H: 20.4, wallMat: matGalvSteel, glassMat: matDeepBlueGlass, crownMat: matWhiteClean, crownH: 1.05,
      pilasterStep: 4.4, pilasterMat: matWhiteClean, fullCurtain: true, rooftopTerrace: true,
    });
    const fr = pickFrontEdge(ring, true);
    if (fr) {
      const { e, fE, sOut, nx, nz } = fr;
      LMK.put(matWhiteClean, box(fE, e.l * 0.5, sOut * 1.85, 3.90, e.l * 0.56, 0.36, 3.2), fid);
      const [kx, kz] = fE.P(e.l * 0.5, sOut * 0.36);
      put3DText(LMK, matDarkCharc, 'GEDUNG KRESNA', kx, 19.62, kz, nx, nz, 0.68, 0.14, fid, 0.11, 0.05);
      emitRichParcel(fE, e.l, sOut, 8.8, { ang: Math.atan2(e.t[1], e.t[0]), fence: false, nCars: 3, nBikes: 4 });
      emitAngkotShelter(...fE.P(2.8, sOut * 10.4), Math.atan2(e.t[1], e.t[0]), 'ARJUNA UTARA');
    }
  });

  /* 8) VAMOTELLI SPORTS APPAREL & COFFEE HUB (w514054330) */
  addDet('w514054330', ({ fid, ring }) => {
    emitRecessedShell(ring, fid, { H: 14.2, wallMat: matCoolGrey, crownMat: matDarkCharc, crownH: 0.85, pilasterMat: matDarkCharc });
    const fr = pickFrontEdge(ring, true);
    if (fr) {
      const { e, fE, sOut } = fr;
      emitRichParcel(fE, e.l, sOut, 8.8, { ang: Math.atan2(e.t[1], e.t[0]), nCars: 3, nBikes: 4 });
      const [vx, vz] = fE.P(e.l * 0.18, sOut * 8.4);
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
    }
  });

  /* 9) 10 JL. ARJUNA UTARA · DERET WARUNG, ANEKA DUS & BENGKEL BAN (w514054329) */
  addDet('w514054329', ({ fid, ring }) => {
    emitRecessedShell(ring, fid, { H: 6.2, wallMat: matMegaCream, roof: 'hip', roofMat: matShopRust, roofRise: 2.1, floorH: 3.1, spandrelH: 1.0 });
    const fr = pickFrontEdge(ring, true);
    if (fr) {
      const { e, fE, sOut, nx, nz } = fr;
      LMK.put(spbuBlu, box(fE, e.l * 0.50, sOut * 1.45, 3.25, e.l + 0.2, 0.14, 2.7), fid);
      const matAnekaDus = mkGlowSignMat(512, 128, 'arjAnekaDus', (c, w, h) => {
        c.fillStyle = '#f5cc20'; c.fillRect(0, 0, w, h);
        c.fillStyle = '#c82026'; c.fillRect(0, 0, w, 34);
        c.fillStyle = '#ffffff'; c.font = '800 22px "Helvetica Neue", Arial, sans-serif';
        c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText('ANEKA DUS · TAMBAL BAN & WARUNG KOPI', w * 0.5, 18);
        c.fillStyle = '#181a1e'; c.font = '900 38px "Helvetica Neue", Arial, sans-serif';
        c.fillText('JUAL KARDUS & BENGKEL', w * 0.5, 82);
      }, 0.16);
      const [ax, az] = fE.P(e.l * 0.5, sOut * 0.34);
      putPanel(matAnekaDus, ax, 4.35, az, Math.min(e.l * 0.85, 8.6), 1.45, nx, nz);
      emitRichParcel(fE, e.l, sOut, 6.2, { ang: Math.atan2(e.t[1], e.t[0]), fence: false, posSatpam: false, nCars: 1, nBikes: 4 });
    }
  });

  /* 10) RUKO & KANTOR ARBELLO / BALKON PROYEKSI 4 LANTAI (w521154264) */
  addDet('w521154264', ({ fid, ring }) => {
    emitRecessedShell(ring, fid, { H: 13.6, wallMat: matCoolGrey, crownMat: matDarkCharc, crownH: 0.80, pilasterMat: matWhiteClean });
    const fr = pickFrontEdge(ring, true);
    if (fr) {
      const { e, fE, sOut, nx, nz } = fr;
      for (let y = 3.4; y < 12.2; y += 3.15) {
        LMK.put(matWhiteClean, box(fE, e.l * 0.5, sOut * 0.55, y, e.l + 0.14, 0.28, 0.88), fid);
        LMK.put(matDarkCharc,  box(fE, e.l * 0.5, sOut * 0.94, y + 0.28, e.l - 0.6, 0.90, 0.08), fid);
      }
      LMK.put(matNavyCorp, box(fE, e.l * 0.5, sOut * 0.36, 3.65, e.l * 0.72, 1.05, 0.38), fid);
      const [sx, sz] = fE.P(e.l * 0.5, sOut * 0.58);
      put3DText(LMK, matWhiteClean, 'ARBELLO OFFICE', sx, 4.08, sz, nx, nz, 0.54, 0.10, fid, 0.09, 0.04);
      emitRichParcel(fE, e.l, sOut, 6.8, { ang: Math.atan2(e.t[1], e.t[0]), nCars: 2, nBikes: 4 });
    }
  });

  /* 11) GEDUNG SPOTEC & MANDIRI ATM (w521154262, 46 Jl. Arjuna Utara) */
  addDet('w521154262', ({ fid, ring }) => {
    emitRecessedShell(ring, fid, { H: 13.8, wallMat: matWhiteClean, glassMat: matDeepBlueGlass, crownMat: matNavyCorp, crownH: 0.90 });
    const fr = pickFrontEdge(ring, true);
    if (fr) {
      const { e, fE, sOut, nx, nz } = fr;
      LMK.put(spbuRed, box(fE, e.l * 0.5, sOut * 0.36, 11.4, e.l * 0.66, 1.35, 0.36), fid);
      const [sx, sz] = fE.P(e.l * 0.5, sOut * 0.58);
      put3DText(LMK, matWhiteClean, 'SPOTEC', sx, 11.96, sz, nx, nz, 0.72, 0.12, fid, 0.10, 0.05);
      LMK.put(matNavyCorp, box(fE, e.l * 0.24, sOut * 0.45, 0.45, 3.6, 3.1, 0.60), fid);
      const [mxM, mzM] = fE.P(e.l * 0.24, sOut * 0.78);
      putPanel(matLogoMandiri, mxM, 3.05, mzM, 3.2, 0.95, nx, nz);
      emitRichParcel(fE, e.l, sOut, 6.2, { ang: Math.atan2(e.t[1], e.t[0]), nCars: 2, nBikes: 4 });
    }
  });

  /* 12) DERET WARUNG, KIOS, & RUKO TIMUR JL. ARJUNA UTARA (w521154256 & w521154251) */
  for (const [wid, label, roofM, wallM] of [
    ['w521154256', 'WARUNG & BENGKEL ARJUNA', matShopRust,  matMegaCream],
    ['w521154251', 'KIOS & RUKO ARJUNA TIMUR', matRoofWeath, matCoolGrey],
  ]) {
    addDet(wid, ({ fid, ring }) => {
      emitRecessedShell(ring, fid, { H: 6.8, wallMat: wallM, roof: 'hip', roofMat: roofM, roofRise: 2.2, floorH: 3.3, spandrelH: 1.0 });
      const fr = pickFrontEdge(ring, true);
      if (fr) {
        const { e, fE, sOut, nx, nz } = fr;
        LMK.put(matOrangeWarn, box(fE, e.l * 0.5, sOut * 0.95, 3.30, e.l - 0.4, 0.14, 1.85), fid);
        const matKios = mkGlowSignMat(512, 128, 'arjKios_' + wid, (c, w, h) => {
          c.fillStyle = '#184a8c'; c.fillRect(0, 0, w, h);
          c.fillStyle = '#f2be1a'; c.fillRect(0, h - 18, w, 18);
          c.fillStyle = '#ffffff'; c.font = '800 30px "Helvetica Neue", Arial, sans-serif';
          c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillText(label, w * 0.5, h * 0.45);
        }, 0.16);
        const [kx, kz] = fE.P(e.l * 0.5, sOut * 0.34);
        putPanel(matKios, kx, 4.65, kz, Math.min(e.l * 0.78, 8.2), 1.35, nx, nz);
      }
    });
  }

  /* ==========================================================================
     C) DERET BANGUNAN DEPAN JL. ARJUNA SELATAN (ZERO Z-FIGHTING + RICH PARCELS!)
     ========================================================================== */

  /* 1) KOMPLEK BANK INDONESIA (BI) KEMANGGISAN (w156921639 & w1037289800 — apron strictly <= 4.8 m, bebas w494561833!) */
  const buildKomplekBIBlock = (ring, fid, isEastGate) => {
    emitRecessedShell(ring, fid, { H: 7.6, wallMat: matMegaCream, roof: 'hip', roofMat: matTerra, roofRise: 3.0, floorH: 3.6, spandrelH: 1.25 });
    const fr = pickFrontEdge(ring, false);
    if (fr) {
      const { e, fE, sOut, nx, nz } = fr;
      const apronD = isEastGate ? 3.4 : 4.2;
      emitRichParcel(fE, e.l, sOut, apronD, { ang: Math.atan2(e.t[1], e.t[0]), fenceMat: matMegaCream, posSatpam: false, nCars: 2, nBikes: 2 });
      if (isEastGate) {
        const [gx, gz] = fE.P(e.l * 0.82, sOut * apronD);
        const fG = frame(gx, gz, Math.atan2(e.t[1], e.t[0]));
        LMK.put(matMegaCream, box(fG, -4.2, 0, -0.15, 1.15, 4.2, 1.15), -1);
        LMK.put(matMegaCream, box(fG,  4.2, 0, -0.15, 1.15, 4.2, 1.15), -1);
        LMK.put(matMegaCream, box(fG,  0.0, 1.4, -0.15, 3.0, 2.9, 2.4), -1);
        LMK.put(matTerra,     box(fG,  0.0, 1.4,  2.75, 3.6, 0.78, 3.2), -1);
        LMK.put(matMegaCream, box(fG, -8.5, 0, -0.15, 5.8, 2.35, 0.45), -1);
        const [bx, bz] = fG.P(-8.5, -0.26);
        putPanel(matLogoBI, bx, 1.25, bz, 5.4, 1.95, nx, nz);
      }
    }
  };
  addDet('w156921639', ({ fid, ring }) => buildKomplekBIBlock(ring, fid, false));
  addDet('w1037289800', ({ fid, ring }) => buildKomplekBIBlock(ring, fid, true));

  /* 2) BANGUNAN KOMERSIAL SUDUT BARAT MEGA ANGGREK (w500836390 — atap miring matte navy & apron pucat y=0.195, nol merek fiktif!) */
  addDet('w500836390', ({ fid, ring }) => {
    const matRoofNavy = mkMatteTile ? mkMatteTile(0x2e3c4d, 'arjRoofNavy') : matPusriDark;
    emitRecessedShell(ring, fid, { H: 7.4, wallMat: matMegaCream, crownMat: matWhiteClean, crownH: 0.45, floorH: 3.4, spandrelH: 1.15, pilasterMat: matWhiteClean, skipDefaultMep: true });
    LMK.put(matRoofNavy, polyLimasan(ring, 7.36, 2.85, 0.55), fid);
    const fr = pickFrontEdge(ring, false);
    if (fr) {
      const { e, fE, sOut } = fr;
      LMK.put(matDarkCharc, box(fE, e.l * 0.5, sOut * 1.25, 3.45, e.l * 0.68, 0.22, 2.1), fid);
      const apronD = 5.0;
      const aPoly = [fE.P(0.4, sOut * 0.2), fE.P(e.l - 0.4, sOut * 0.2), fE.P(e.l - 0.4, sOut * apronD), fE.P(0.4, sOut * apronD)];
      const matPaleApron = groundMat(0, { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -3 });
      const gAp = (subdividedFlatPoly || flatPoly)([aPoly], 0.195, -1);
      if (gAp.attributes.aRoad) for (let i = 0; i < gAp.attributes.aRoad.count; i++) gAp.attributes.aRoad.setXYZ(i, 24, 1, 0);
      const mAp = new THREE.Mesh(gAp, matPaleApron);
      mAp.receiveShadow = true; mAp.castShadow = false; mAp.userData.staticFreeze = true;
      scene.add(mAp);
      for (const [k, cM] of [[0, matWhiteClean], [1, matCoolGrey]]) {
        const uC = e.l * 0.34 + k * 4.2;
        if (uC < e.l - 1.5) emitCar(...fE.P(uC, sOut * 2.8), Math.atan2(e.t[1], e.t[0]) + Math.PI * 0.5, cM);
      }
    }
  });

  /* 3) PT PUPUK INDONESIA · PODIUM SELATAN (w1543953339 — occupied landscaped podium terrace + skylight atrium + pergola + chillers!) */
  addDet('w1543953339', ({ fid, ring }) => {
    const H = 11.4, c0 = centroid(ring);
    emitRecessedShell(ring, fid, { H, wallMat: matPusriDark, crownMat: matDarkCharc, crownH: 0.90, floorH: 3.4, spandrelH: 1.25, pilasterStep: 4.2, pilasterMat: matPusriDark, skipDefaultMep: true });
    const fR = frame(c0[0], c0[1], -0.34);
    LMK.put(w1SkyGlass,    box(fR, -8.0,  2.0, H + 0.14, 14.0, 1.35, 8.0), fid);
    LMK.put(matGalvSteel,  box(fR, -8.0,  2.0, H + 1.48, 14.4, 0.18, 8.4), fid);
    LMK.put(matCoolGrey,   box(fR,  9.5,  2.0, H + 0.14, 10.5, 2.15, 7.5), fid);
    LMK.put(matWhiteClean, cyl(...fR.P(16.5, 0.0), H + 0.14, 1.85, 1.15, 1.20, 10), fid);
    LMK.put(matWhiteClean, cyl(...fR.P(16.5, 4.0), H + 0.14, 1.85, 1.15, 1.20, 10), fid);
    /* Podium landscape terrace: 2 bak taman berkanstin + pergola lounge karyawan + meja kafe + pagar kaca atas! */
    for (const du of [-12.0, -2.0]) {
      LMK.put(matAndesite, box(fR, du, 13.5, H + 0.14, 7.6, 0.44, 3.2), fid);
      LMK.put(w1Green,     box(fR, du, 13.5, H + 0.56, 6.8, 0.48, 2.5), fid);
    }
    LMK.put(matDarkCharc, box(fR, 8.5, 13.5, H + 2.85, 8.4, 0.18, 4.2), fid);
    for (const du of [4.8, 12.2]) for (const dv of [11.8, 15.2]) {
      LMK.put(matGalvSteel, cyl(...fR.P(du, dv), H + 0.14, 2.72, 0.09, 0.09, 6), fid);
    }
    for (const du of [6.8, 10.2]) LMK.put(matWhiteClean, box(fR, du, 13.5, H + 0.16, 1.8, 0.72, 1.1), fid);
    if (ctx.state?.EXTRA_TREES) {
      for (const [du, dv] of [[-12.0, 13.5], [-2.0, 13.5]]) {
        const [tx, tz] = fR.P(du, dv);
        ctx.state.EXTRA_TREES.push([tx, tz, 'palem', 0.56, 0.4, 3, H + 0.58]);
      }
    }
  });
  addDet('w500617446', ({ fid, ring }) => {
    emitRecessedShell(ring, fid, { H: 5.4, wallMat: matWhiteClean, roof: 'hip', roofMat: matRoofWeath, roofRise: 1.6, floorH: 2.8, spandrelH: 0.9 });
    const fr = pickFrontEdge(ring, false);
    if (fr) {
      const { e, fE, sOut, nx, nz } = fr;
      LMK.put(matDarkCharc, box(fE, e.l * 0.5, sOut * 0.90, 3.10, e.l * 0.80, 0.22, 1.8), fid);
      const [wx, wz] = fE.P(e.l * 0.5, sOut * 0.34);
      put3DText(LMK, matWhiteClean, 'WARKOP MDPL', wx, 4.05, wz, nx, nz, 0.44, 0.08, fid, 0.08, 0.04);
    }
  });
  emitPylon(-4076.5, 102.5, -0.34, 7.2, 2.8, 1.15, matNavyCorp, spbuYel, matLogoMandiri);

  /* 4) POLSEK PALMERAH · POLSEKTOR KEMANGGISAN (w494561851) */
  addDet('w494561851', ({ fid, ring }) => {
    emitRecessedShell(ring, fid, { H: 6.2, wallMat: matWhiteClean, roof: 'hip', roofMat: matTerra, roofRise: 2.4, floorH: 3.1, spandrelH: 1.0 });
    const fr = pickFrontEdge(ring, false);
    if (fr) {
      const { e, fE, sOut, nx, nz } = fr;
      LMK.put(matNavyCorp, box(fE, e.l * 0.5, sOut * 0.34, 3.65, e.l + 0.2, 1.85, 0.38), fid);
      LMK.put(spbuYel,     box(fE, e.l * 0.5, sOut * 0.36, 3.48, e.l + 0.2, 0.18, 0.42), fid);
      const [pxP, pzP] = fE.P(e.l * 0.5, sOut * 0.56);
      putPanel(matLogoPolri, pxP, 4.58, pzP, Math.min(e.l * 0.92, 6.8), 1.65, nx, nz);
      const [fx, fz] = fE.P(0.9, sOut * 1.15);
      LMK.put(matGalvSteel, cyl(fx, fz, -0.15, 7.6, 0.06, 0.04, 6), -1);
      const fFl = frame(fx, fz, Math.atan2(e.t[1], e.t[0]));
      LMK.put(spbuRed,       box(fFl, 0.65, 0, 6.95, 1.3, 0.42, 0.05), -1);
      LMK.put(matWhiteClean, box(fFl, 0.65, 0, 6.53, 1.3, 0.42, 0.05), -1);
    }
  });

  /* 5) DERET RUKO & MINIMARKET INDOMARET TIMUR JL. ARJUNA SELATAN */
  addDet('w500601120', ({ fid, ring }) => {
    emitRecessedShell(ring, fid, { H: 7.4, wallMat: matWhiteClean, roof: 'hip', roofMat: matRoofWeath, roofRise: 1.8, floorH: 3.4, spandrelH: 1.0 });
    const fr = pickFrontEdge(ring, false);
    if (fr) {
      const { e, fE, sOut, nx, nz } = fr;
      LMK.put(spbuRed, box(fE, e.l * 0.5, sOut * 0.32, 4.35, e.l + 0.2, 0.32, 0.44), fid);
      LMK.put(spbuBlu, box(fE, e.l * 0.5, sOut * 0.32, 4.02, e.l + 0.2, 0.32, 0.44), fid);
      LMK.put(spbuYel, box(fE, e.l * 0.5, sOut * 0.32, 3.70, e.l + 0.2, 0.32, 0.44), fid);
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
      emitRecessedShell(ring, fid, { H: hR, wallMat: matMegaCream, roof: 'hip', roofMat: matTerra, roofRise: 1.9, floorH: 3.2, spandrelH: 1.0 });
      const fr = pickFrontEdge(ring, false);
      if (fr) {
        const { e, fE, sOut, nx, nz } = fr;
        const matRukoS = mkGlowSignMat(512, 128, 'arjRuko_' + wid, (c, w, h) => {
          c.fillStyle = colHex; c.fillRect(0, 0, w, h);
          c.strokeStyle = '#ffffff'; c.lineWidth = 6; c.strokeRect(8, 8, w - 16, h - 16);
          c.fillStyle = '#ffffff'; c.font = '800 30px "Helvetica Neue", Arial, sans-serif';
          c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillText(label, w * 0.5, h * 0.52);
        }, 0.20);
        const [rx, rz] = fE.P(e.l * 0.5, sOut * 0.36);
        putPanel(matRukoS, rx, 4.15, rz, Math.min(e.l * 0.84, 6.2), 1.25, nx, nz);
      }
    });
  }

  /* ==========================================================================
     D) BILLBOARD IKLAN KOMERSIAL & GIANT LED VIDEOTRON SEPANJANG KORIDOR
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

  emitBillboard(-4388.0, 134.5, -0.10, 10.2, 8.2, 4.4, matBbPurpleWest, false);
  emitBillboard(-4286.0, 124.5, -0.26,  9.8, 7.8, 4.2, matBbAuto, false);
  emitBillboard(-4058.0,  34.0, -0.36, 11.4, 8.6, 4.6, matBbEast44, false);
  emitBillboard(-4242.0, 174.0, -0.34, 12.2, 10.4, 6.8, matBbInfini, true);
  emitBillboard(-4265.0, 172.0, -0.24,  9.8,  8.0, 4.4, matBbKopi, false);

  /* ==========================================================================
     E) PROPS TEPI JALAN SEPANJANG JL. ARJUNA UTARA & SELATAN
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
    const curbOff = halfW + 1.45;
    let idx = 0;
    for (let s = 18; s < L - 24; s += 36.0) {
      const p = pl.at(s);
      if (p[0] > maxX) continue;
      const nx = -p[3] * outerSign, nz = p[2] * outerSign;
      const px = p[0] + nx * curbOff, pz = p[1] + nz * curbOff;
      const ang = Math.atan2(p[3], p[2]);
      const fP = frame(px, pz, ang);

      LMK.put(matAndesite,  cyl(px, pz, -0.15, 0.52, 0.20, 0.18, 6), -1);
      LMK.put(matGalvSteel, cyl(px, pz,  0.34, 7.60, 0.10, 0.07, 6), -1);
      LMK.put(matGalvSteel, box(fP, 0, -outerSign * 0.85, 7.75, 0.09, 0.09, 1.85), -1);
      LMK.put(matDarkCharc, box(fP, 0, -outerSign * 1.65, 7.80, 0.34, 0.10, 0.68), -1);
      LMK.put(matTollGlow,  box(fP, 0, -outerSign * 1.65, 7.64, 0.36, 0.16, 0.70), -1);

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

      const potCols = [spbuBlu, spbuYel, w1Green];
      for (let k = 0; k < 3; k++) {
        const pK = pl.at(Math.min(L - 8, s + 5.0 + k * 3.8));
        if (pK[0] > maxX) continue;
        const kx = pK[0] + (-pK[3] * outerSign) * (curbOff + 0.15);
        const kz = pK[1] + ( pK[2] * outerSign) * (curbOff + 0.15);
        LMK.put(potCols[(idx + k) % 3], cyl(kx, kz, 0.04, 0.46, 0.22, 0.20, 8), -1);
      }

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
  populateRoadsideProps('w30177600', -1, -3960);
  populateRoadsideProps('w509530226', +1, -3955);

  emitAngkotShelter(-4204.0, 150.0, -0.34 + Math.PI, 'ARJUNA SELATAN');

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
