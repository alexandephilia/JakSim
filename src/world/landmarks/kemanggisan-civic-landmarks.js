import * as THREE from 'three';
import { parkVehicle } from '../../sim/parked-cars.js';

/**
 * Tier-A Bespoke Civic Landmarks for Kemanggisan Ilir & Komplek BI Kemanggisan
 * (verified against OSM world.json.gz + Google Maps Satellite z19/z20):
 *  - w162929136: Masjid Jami Al-Hidayah Kemanggisan (30x33m, Tajug + emerald dome + minaret + courtyard)
 *  - w156921632: Aula Komplek Bank Indonesia (BI) (21x30m, colonnaded civic hall + portico + terracotta Limasan)
 *  - w494561858: TK Yasporbi III Komplek BI (22x11m, cream+sage school wing + Merah Putih flagpole + courtyard)
 *  - w494561829: Gereja Bethel Indonesia (GBI) Kemanggisan (22x11m, steep slate gable sanctuary + bronze cross tower)
 *  - w494561839: Sekretariat RW 08 Kemanggisan (11x6m, neo-Betawi community hall + veranda)
 *
 * Zero new literal `patch()` keys, zero unseeded PRNG calls, grounded -0.15 m plinths,
 * recessed glazing >= 0.44 m, real JakSim `parkVehicle()` bays.
 */
export function initKemanggisanCivicLandmarks(ctx, shared) {
  const { frame, ext, polyLimasan, safeInset } = ctx.LK;
  const {
    LMK, addDet, archSolidPBR, box, centroid, cyl, edges, flatPoly, groundMat,
    matAndesite, matAplGlass, matCoolGrey, matDarkCharc, matTerra, matWhiteClean,
    scene, subdividedFlatPoly, woodLM,
  } = ctx;
  const { matGalvSteel, matMegaCream, mkMatteTile } = shared;

  const matRoofTerra  = mkMatteTile(0xa34a36, 'kmjCivTerra');
  const matRoofSlate  = mkMatteTile(0x3a4048, 'kmjCivSlate');
  const matEmerald    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1e6045, roughness: 0.56, metalness: 0.14 }), 'kmjCivEmr', { scale: 0.36, wetK: 0.22 });
  const matGoldTrim   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xc99a38, roughness: 0.36, metalness: 0.48 }), 'kmjCivGld', { scale: 0.36, wetK: 0.18 });
  const matSageTrim   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x38694f, roughness: 0.68, metalness: 0.04 }), 'kmjCivSge', { scale: 0.38, wetK: 0.22 });
  const matSandStone  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xddd2bf, roughness: 0.86, metalness: 0.02 }), 'kmjCivSnd', { scale: 0.42, wetK: 0.26 });
  const matBronze     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x4c3f34, roughness: 0.48, metalness: 0.32 }), 'kmjCivBrz', { scale: 0.36, wetK: 0.20 });
  const matFlagRed    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xb82222, roughness: 0.72, metalness: 0.02 }), 'kmjCivRed', { scale: 0.36, wetK: 0.20 });
  const matLotWalk    = groundMat(0, { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -4 });

  const putPad = (ring, y = 0.16) => {
    const g = (subdividedFlatPoly || flatPoly)([ring], y, -1);
    if (g.attributes.aRoad) {
      for (let i = 0; i < g.attributes.aRoad.count; i++) g.attributes.aRoad.setXYZ(i, 24, 1, 0);
    }
    const m = new THREE.Mesh(g, matLotWalk);
    m.receiveShadow = true;
    m.castShadow = false;
    m.userData.staticFreeze = true;
    scene.add(m);
  };

  const expandRing = (ring, c, padM) => ring.map(([x, z]) => {
    const dx = x - c[0], dz = z - c[1], d = Math.hypot(dx, dz) || 1;
    return [x + (dx / d) * padM, z + (dz / d) * padM];
  });

  const queueTree = (x, z, sp = 11, sc = 0.88) => {
    if (ctx.roadNear?.(x, z, -1, 1.4) || ctx.inBld?.(x, z, 1.4)) return;
    (ctx.state.EXTRA_TREES ||= []).push([x, z, sp, sc, 0.85, 2]);
  };

  const dressColonnade = (ring, c0, H, pilasterMat, spacing, fid, addBands = true) => {
    for (const e of edges(ring, 4.0)) {
      const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
      let nx = e.n[0], nz = e.n[1];
      if ((mx - c0[0]) * nx + (mz - c0[1]) * nz < 0) { nx = -nx; nz = -nz; }
      const fE = frame(e.a[0], e.a[1], Math.atan2(e.t[1], e.t[0]));
      const sOut = (fE.v[0] * nx + fE.v[1] * nz) >= 0 ? 1 : -1;
      const nP = Math.max(2, Math.floor(e.l / spacing));
      for (let k = 0; k <= nP; k++) {
        LMK.put(pilasterMat, box(fE, (k / nP) * e.l, sOut * 0.24, -0.15, 0.36, H + 0.12, 0.44), fid);
      }
      if (addBands) {
        LMK.put(pilasterMat, box(fE, e.l * 0.5, sOut * 0.22, H - 0.42, e.l + 0.18, 0.40, 0.48), fid);
      }
    }
  };

  /* 1) MASJID JAMI AL-HIDAYAH KEMANGGISAN (w162929136, 30x33m, verified Google Maps step_4) */
  addDet('w162929136', ({ fid, ring }) => {
    const c0 = centroid(ring);
    const H = 7.4;
    const core = safeInset(ring, 0.48) || ring;
    putPad(expandRing(ring, c0, 3.2), 0.16);
    LMK.put(matAndesite,   ext([ring], -0.15, 0.68), fid);
    LMK.put(matAplGlass,   ext([core],  1.35, H - 0.85), fid);
    LMK.put(matWhiteClean, ext([ring],  0.68, 1.45), fid);
    LMK.put(matWhiteClean, ext([ring],  4.10, 4.85), fid);
    LMK.put(matEmerald,    ext([ring],  H - 0.85, H), fid);
    dressColonnade(ring, c0, H, matWhiteClean, 4.4, fid, true);

    // 2-tier Tajug pyramid roof + ribbed emerald dome & golden mustaka finial
    // Note: ctx.cyl signature is cyl(x, z, y0, height, rBot, rTop, segs)
    LMK.put(matRoofTerra, polyLimasan(ring, H - 0.04, 2.8, 0.55), fid);
    const inner = safeInset(ring, 5.8);
    if (inner) {
      LMK.put(matWhiteClean, ext([inner], H + 1.8, H + 3.4), fid);
      LMK.put(matEmerald,    ext([inner], H + 3.05, H + 3.45), fid);
      LMK.put(matRoofTerra,  polyLimasan(inner, H + 3.4, 2.2, 0.42), fid);
    }
    const dBase = H + 5.15;
    LMK.put(matWhiteClean, cyl(c0[0], c0[1], dBase,        0.75, 3.35, 3.30, 12), fid);
    LMK.put(matEmerald,    cyl(c0[0], c0[1], dBase + 0.75, 1.35, 3.30, 2.75, 12), fid);
    LMK.put(matEmerald,    cyl(c0[0], c0[1], dBase + 2.10, 1.15, 2.75, 1.55, 12), fid);
    LMK.put(matEmerald,    cyl(c0[0], c0[1], dBase + 3.25, 0.65, 1.55, 0.28, 12), fid);
    LMK.put(matGoldTrim,   cyl(c0[0], c0[1], dBase + 3.90, 1.25, 0.16, 0.04, 8),  fid);

    // Corner Minaret Tower (Menara Masjid, NE corner) rising to 15.8 m
    const mx = c0[0] + 12.2, mz = c0[1] - 12.6;
    LMK.put(matAndesite,   cyl(mx, mz, -0.15, 2.75, 1.45, 1.35, 8), fid);
    LMK.put(matWhiteClean, cyl(mx, mz,  2.60, 8.60, 1.15, 0.96, 8), fid);
    LMK.put(matEmerald,    cyl(mx, mz, 11.20, 0.55, 1.48, 1.48, 8), fid);
    LMK.put(matWhiteClean, cyl(mx, mz, 11.75, 1.85, 0.88, 0.82, 8), fid);
    LMK.put(matEmerald,    cyl(mx, mz, 13.60, 0.85, 0.96, 0.62, 8), fid);
    LMK.put(matEmerald,    cyl(mx, mz, 14.45, 0.65, 0.62, 0.14, 8), fid);
    LMK.put(matGoldTrim,   cyl(mx, mz, 15.10, 0.85, 0.12, 0.03, 6), fid);

    queueTree(c0[0] - 16.5, c0[1] - 15.5, 11, 0.92);
    queueTree(c0[0] + 16.5, c0[1] + 15.5, 4, 0.88);
    parkVehicle(ctx, c0[0] - 8.5, c0[1] + 17.5, 0, 0.16, 'car');
    parkVehicle(ctx, c0[0] + 6.5, c0[1] + 17.5, 0, 0.16, 'car');
  });

  /* 2) AULA KOMPLEK BANK INDONESIA (BI) (w156921632, 21x30m, verified Google Maps step_16) */
  addDet('w156921632', ({ fid, ring }) => {
    const c0 = centroid(ring);
    const H = 7.8;
    const core = safeInset(ring, 0.46) || ring;
    putPad(expandRing(ring, c0, 2.8), 0.16);
    LMK.put(matAndesite,   ext([ring], -0.15, 0.62), fid);
    LMK.put(matAplGlass,   ext([core],  1.35, H - 0.65), fid);
    LMK.put(matMegaCream,  ext([ring],  0.62, 1.40), fid);
    LMK.put(matMegaCream,  ext([ring],  3.85, 4.75), fid);
    LMK.put(matWhiteClean, ext([ring],  H - 0.65, H), fid);
    dressColonnade(ring, c0, H, matWhiteClean, 4.2, fid, true);
    LMK.put(matRoofTerra,  polyLimasan(ring, H - 0.04, 3.2, 0.52), fid);

    // Front civic porte-cochere portico facing east toward Komplek BI road
    const fP = frame(c0[0] + 10.6, c0[1], 0);
    LMK.put(matWhiteClean, box(fP, 1.8, 0, 3.85, 3.6, 0.55, 8.4), fid);
    LMK.put(matRoofTerra,  box(fP, 1.8, 0, 4.40, 3.9, 0.35, 8.8), fid);
    for (const v of [-3.4, 3.4]) {
      LMK.put(matWhiteClean, box(fP, 3.2, v, -0.15, 0.42, 4.05, 0.42), fid);
    }
    queueTree(c0[0] - 12.5, c0[1] - 15.5, 0, 0.90);
    parkVehicle(ctx, c0[0] + 12.2, c0[1] - 6.0, Math.PI * 0.5, 0.16, 'car');
    parkVehicle(ctx, c0[0] + 12.2, c0[1] + 6.0, Math.PI * 0.5, 0.16, 'car');
  });

  /* 3) TK YASPORBI III KOMPLEK BI (w494561858, 22x11m, verified Google Maps step_16) */
  addDet('w494561858', ({ fid, ring }) => {
    const c0 = centroid(ring);
    const H = 6.6;
    const core = safeInset(ring, 0.45) || ring;
    putPad(expandRing(ring, c0, 2.2), 0.16);
    LMK.put(matAndesite,   ext([ring], -0.15, 0.45), fid);
    LMK.put(matAplGlass,   ext([core],  1.25, H - 0.55), fid);
    LMK.put(matSageTrim,   ext([ring],  0.45, 1.30), fid);
    LMK.put(matMegaCream,  ext([ring],  3.35, 4.10), fid);
    LMK.put(matWhiteClean, ext([ring],  H - 0.55, H), fid);
    dressColonnade(ring, c0, H, matWhiteClean, 3.6, fid, true);
    LMK.put(matRoofTerra,  polyLimasan(ring, H - 0.04, 2.5, 0.48), fid);

    // School courtyard Merah Putih flagpole south of building
    const fx = c0[0], fz = c0[1] + 7.2;
    LMK.put(matWhiteClean, cyl(fx, fz, 0.12, 0.40, 0.42, 0.36, 6), fid);
    LMK.put(matGalvSteel,  cyl(fx, fz, 0.52, 6.28, 0.05, 0.04, 6), fid);
    const fFlag = frame(fx, fz, 0);
    LMK.put(matFlagRed,    box(fFlag, 0.58, 0, 6.28, 1.12, 0.38, 0.04), fid);
    LMK.put(matWhiteClean, box(fFlag, 0.58, 0, 5.90, 1.12, 0.38, 0.04), fid);
    queueTree(c0[0] + 12.2, c0[1] + 5.8, 4, 0.84);
  });

  /* 4) GEREJA BETHEL INDONESIA (GBI) KEMANGGISAN (w494561829, 22x11m) */
  addDet('w494561829', ({ fid, ring }) => {
    const c0 = centroid(ring);
    const H = 6.8;
    const core = safeInset(ring, 0.46) || ring;
    putPad(expandRing(ring, c0, 2.0), 0.16);
    LMK.put(matAndesite,  ext([ring], -0.15, 0.55), fid);
    LMK.put(matAplGlass,  ext([core],  1.35, H - 0.65), fid);
    LMK.put(matSandStone, ext([ring],  0.55, 1.40), fid);
    LMK.put(matSandStone, ext([ring],  H - 0.65, H), fid);
    dressColonnade(ring, c0, H, matBronze, 3.8, fid, true);
    LMK.put(matRoofSlate, polyLimasan(ring, H - 0.04, 3.3, 0.46), fid);

    // Architectural bell & bronze cross tower on east corner
    const tx = c0[0] + 9.2, tz = c0[1] + 3.4;
    const fT = frame(tx, tz, 0);
    LMK.put(matSandStone, box(fT, 0, 0, -0.15, 2.2, 10.6, 2.2), fid);
    LMK.put(matBronze,    box(fT, 0, 0, 10.45, 0.24, 2.25, 0.24), fid);
    LMK.put(matBronze,    box(fT, 0, 0, 11.75, 1.25, 0.24, 0.24), fid);
    queueTree(c0[0] - 11.8, c0[1] + 5.2, 11, 0.86);
  });

  /* 5) SEKRETARIAT RW 08 KEMANGGISAN (w494561839, 11x6m) */
  addDet('w494561839', ({ fid, ring }) => {
    const c0 = centroid(ring);
    const H = 4.4;
    const core = safeInset(ring, 0.44) || ring;
    putPad(expandRing(ring, c0, 1.5), 0.16);
    LMK.put(matAndesite,  ext([ring], -0.15, 0.42), fid);
    LMK.put(matAplGlass,  ext([core],  1.15, H - 0.55), fid);
    LMK.put(matMegaCream, ext([ring],  0.42, 1.20), fid);
    LMK.put(matSageTrim,  ext([ring],  H - 0.55, H), fid);
    LMK.put(matRoofTerra, polyLimasan(ring, H - 0.04, 1.85, 0.42), fid);
    if (woodLM) {
      const fW = frame(c0[0], c0[1] + 2.8, 0);
      LMK.put(woodLM, box(fW, 0, 0, 0.42, 1.6, 2.2, 0.12), fid);
    }
  });
}
