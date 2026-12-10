import * as THREE from 'three';
import { mk3DChannelMat, put3DText } from './text-3d.js';
import { createGroundGrammar } from './ground-grammar.js';
import {
  putMiteredBasePlinth,
  putMiteredParapetCrown,
  putRecessedFacadeRing,
  putTectonicCanopy,
  putProfiledHipRoof,
  buildLouveredMepYard,
  buildSpaceframeSkylight,
  buildResortPoolDeckFurniture,
} from './tectonic-grammar.js';

/**
 * Photo-Verified Full 7-Grammar Architectural & Urban Environment Reconstruction:
 * JL. TOMANG RAYA MID CORRIDOR (Zones B & C: Jl. Mandala Raya / Halte Tomang Raya ->
 * Central Restaurant & GBI Sentral -> The Victoria SPKLU Dayagreen Parking Hub ->
 * Gedung Mandala / The Victoria -> Griya Sinta -> Cermati.com -> Wisma Lampung ->
 * Malaysia Airlines / Salvus -> Medika Prime -> Danamon -> Business Hotel ->
 * Radeva / TIKI -> Wisma Lumbini -> CIMB Niaga -> Gedung Darmawan -> Batik Semar ->
 * CTP Line / Bridge Seam).
 *
 * Bridges seamlessly between `tomang-raya-corridor.js` (SW) and `tomang-bridge-corridor.js` (NE).
 * Strictly reuses shared PBR shaders (`archSolidPBR`, `archGlassPBR`, `gg.*`, and the 4
 * shared `tr3D*` channel-letter shader keys) -> ZERO new `patch()` shader keys!
 * Strictly deterministic (ZERO `Math.random()`).
 */
export function initTomangMidCorridor(ctx) {
  const {
    LMK, REC, ROADS, TEC, archGlassPBR, archSolidPBR, box, cyl, edges, ext,
    getB, lbGlow, matAndesite, matSolar, matTerra, matWhiteClean,
    patch, rep, stoneLM, w1Bronze, w1Champ, w1Green, w1PO, w1SkyGlass, woodLM,
  } = ctx;
  const { frame, safeInset } = ctx.LK;
  const { dominantWallAngle, safeRoofBox, perimeterHipRoof, offsetRing } = TEC;
  const gg = createGroundGrammar(ctx);
  const addDet = (id, fn) => { const b = getB(id); if (b) fn(b); };

  /* Corridor axis SW (-3450, -510) -> NE (-2288, -1230), unit tangent (+0.850, -0.527) */
  const AXIS_X = -3450, AXIS_Z = -510;
  const TANG_X = 0.850, TANG_Z = -0.527;
  const NORM_X = 0.527, NORM_Z = 0.850; // points SE across Jl. Tomang Raya
  const N_FACE_DX = 0.527, N_FACE_DZ = 0.850; // NW buildings face SE toward road
  const S_FACE_DX = -0.527, S_FACE_DZ = -0.850; // SE buildings face NW toward road
  const CORR_ANG = Math.atan2(TANG_Z, TANG_X); // ~ -0.555 rad

  /* Register custom sterile rects across Zones B & C so random street furniture & rogue videotrons never intrude */
  ctx.CUSTOM_STERILE_RECTS = ctx.CUSTOM_STERILE_RECTS || [];
  ctx.CUSTOM_STERILE_RECTS.push(
    [-3082, -2962, -836, -718], // Central/GBI Sentral + The Victoria SPKLU Parking Hub + Gedung Mandala
    [-2972, -2872, -888, -792], // Griya Sinta + Indomaret Fresh + Tomang 43
    [-2978, -2896, -798, -712], // HokBen + Cermati.com + Wisma Lampung + FTL Gym
    [-2884, -2736, -996, -868], // Malaysia Airlines + Medika Prime + Danamon + Business Hotel + Radeva + Wisma Lumbini
    [-2862, -2676, -942, -804], // Bebek Kaleyo + Mie Gacoan + Rabana + CIMB Niaga + Darmawan + Batik Semar
  );

  /* =========================================================================
     0) SHARED SPATIAL CLEARANCE, EDGE PICKING & DETERMINISTIC HELPERS
     ========================================================================= */
  const zRoads = (ROADS || []).filter(rd => {
    const pts = rd.pl?.p;
    return pts && pts.some(p => p[0] > -3140 && p[0] < -2620 && p[1] > -1060 && p[1] < -660);
  });
  const zBldgs = (REC?.b || []).filter(b => b._bb && b._bb[2] > -3130 && b._bb[0] < -2640 && b._bb[3] > -1040 && b._bb[1] < -680);

  const distToAnyRoad = (x, z, includeService = false) => {
    let md = 1e9;
    for (let i = 0; i < zRoads.length; i++) {
      const rd = zRoads[i];
      const cls = rd.r?.c || '';
      if (!includeService && /^(service|footway|path|steps|cycleway)$/.test(cls)) continue;
      const pts = rd.pl.p, hw = (rd.r.w || 6) * 0.5;
      for (let k = 0; k < pts.length - 1; k++) {
        const ax = pts[k][0], az = pts[k][1], dx = pts[k + 1][0] - ax, dz = pts[k + 1][1] - az;
        const l2 = dx * dx + dz * dz || 1;
        const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
        const d = Math.hypot(ax + dx * u - x, az + dz * u - z) - hw;
        if (d < md) md = d;
      }
    }
    return md;
  };

  const isInsideAnyBuilding = (x, z, pad = 2.0) => {
    for (let i = 0; i < zBldgs.length; i++) {
      const bb = zBldgs[i]._bb;
      if (x >= bb[0] - pad && x <= bb[2] + pad && z >= bb[1] - pad && z <= bb[3] + pad) return true;
    }
    return false;
  };

  const outNormal = (e, cx, cz) => {
    const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
    let nx = e.n[0], nz = e.n[1];
    if ((mx - cx) * nx + (mz - cz) * nz < 0) { nx = -nx; nz = -nz; }
    return [nx, nz];
  };

  const pickBestEdge = (ring, cx, cz, targetDx, targetDz, minLen = 4.5) => {
    const es = edges(ring, minLen);
    if (!es.length) return null;
    const tl = Math.hypot(targetDx, targetDz) || 1;
    const tx = targetDx / tl, tz = targetDz / tl;
    let best = es[0], bestScore = -1e9;
    for (const e of es) {
      const [nx, nz] = outNormal(e, cx, cz);
      const score = (nx * tx + nz * tz) * 100 + e.l * 0.28;
      if (score > bestScore) { bestScore = score; best = e; }
    }
    const [nx, nz] = outNormal(best, cx, cz);
    const ang = Math.atan2(best.t[1], best.t[0]);
    const fE = frame(best.a[0], best.a[1], ang);
    const sOut = (fE.v[0] * nx + fE.v[1] * nz) >= 0 ? 1 : -1;
    const mx = (best.a[0] + best.b[0]) * 0.5, mz = (best.a[1] + best.b[1]) * 0.5;
    const fMidOut = frame(mx, mz, sOut > 0 ? ang : ang + Math.PI);
    return { e: best, nx, nz, fE, fMidOut, sOut, mx, mz, l: best.l };
  };

  const safeForecourtDepth = (front, maxWant = 12.5, roadPad = 1.9) => {
    if (!front) return 0;
    let dMax = 0;
    for (let d = 1.5; d <= maxWant; d += 0.9) {
      const [px, pz] = front.fMidOut.P(0, d);
      const [pL, zL] = front.fMidOut.P(-front.l * 0.34, d);
      const [pR, zR] = front.fMidOut.P(front.l * 0.34, d);
      if (distToAnyRoad(px, pz) < roadPad || distToAnyRoad(pL, zL) < roadPad || distToAnyRoad(pR, zR) < roadPad) break;
      dMax = d;
    }
    return dMax;
  };

  const heroSightlines = [];
  const registerSightline = (x, z, r = 9.0) => heroSightlines.push([x, z, r]);

  /* =========================================================================
     1) SHARED PBR MATERIALS (0 NEW `patch()` SHADER KEYS!)
     ========================================================================= */
  const matSkyGlass    = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x306a94, roughness: 0.08, metalness: 0.16, ...w1PO }), 'tmSkyGls', { floorH: 3.4, bayW: 2.2, envBoost: 1.75, nightLit: 1.05 });
  const matDeepBlueGls = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x1b4772, roughness: 0.07, metalness: 0.22, ...w1PO }), 'tmDpBluG', { floorH: 3.5, bayW: 2.0, envBoost: 1.85, nightLit: 1.08 });
  const matTealGlass   = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x226878, roughness: 0.08, metalness: 0.18, ...w1PO }), 'tmTealGl', { floorH: 3.4, bayW: 1.8, envBoost: 1.78, nightLit: 1.02 });
  const matDarkSmkGls  = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x1a2632, roughness: 0.08, metalness: 0.18, ...w1PO }), 'tmSmkGls', { floorH: 3.4, bayW: 2.2, envBoost: 1.55, nightLit: 1.15 });
  const matWarmLobby   = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x3b4852, roughness: 0.10, metalness: 0.12, ...w1PO }), 'tmWrmLob', { floorH: 4.0, bayW: 2.6, envBoost: 1.40, nightLit: 1.48 });

  const matSilverAcp   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xcfd5dc, roughness: 0.34, metalness: 0.36 }), 'tmSlvAcp', { scale: 0.30, wetK: 0.16 });
  const matCoolGreyAcp = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x9aa2ac, roughness: 0.38, metalness: 0.30 }), 'tmClGry',  { scale: 0.32, wetK: 0.18 });
  const matCharcAcp    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x383d45, roughness: 0.42, metalness: 0.28 }), 'tmChrAcp', { scale: 0.34, wetK: 0.18 });
  const matBlackGran   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1d2025, roughness: 0.24, metalness: 0.26 }), 'tmBlkGrn', { scale: 0.28, wetK: 0.16 });
  const matDarkMull    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x242830, roughness: 0.50, metalness: 0.26 }), 'tmDrkMul', { scale: 0.36, wetK: 0.20 });
  const matWarmStone   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xd6cfc2, roughness: 0.56, metalness: 0.04 }), 'tmWrmStn', { scale: 0.34, wetK: 0.22 });
  const matBeigePre    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xded5c4, roughness: 0.54, metalness: 0.04 }), 'tmBgePre', { scale: 0.34, wetK: 0.22 });
  const matCreamPlast  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xebe4d4, roughness: 0.50, metalness: 0.03 }), 'tmCrmPls', { scale: 0.32, wetK: 0.20 });
  const matRoughStone  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xd0cec8, roughness: 0.82, metalness: 0.02 }), 'tmRghStn', { scale: 0.48, wetK: 0.28 });
  const matCimbRed     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xbf1820, roughness: 0.32, metalness: 0.18 }), 'tmCimbRd', { scale: 0.32, wetK: 0.18 });
  const matLampungRed  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x9c2828, roughness: 0.48, metalness: 0.08 }), 'tmLmpRed', { scale: 0.36, wetK: 0.22 });
  const matCermatiBlu  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1668b8, roughness: 0.34, metalness: 0.18 }), 'tmCrmBlu', { scale: 0.34, wetK: 0.16 });
  const matRadevaOrg   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe66418, roughness: 0.36, metalness: 0.16 }), 'tmRdvOrg', { scale: 0.34, wetK: 0.18 });
  const matDanamonAmb  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe08616, roughness: 0.36, metalness: 0.16 }), 'tmDnmAmb', { scale: 0.34, wetK: 0.16 });
  const matBetawiYel   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xeab41a, roughness: 0.44, metalness: 0.10 }), 'tmBtwYel', { scale: 0.38, wetK: 0.18 });
  const matSpkluGrn    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1a9454, roughness: 0.36, metalness: 0.16 }), 'tmEvGrn',  { scale: 0.36, wetK: 0.16 });
  const matTankJade    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x458b6e, roughness: 0.48, metalness: 0.24 }), 'tmTnkJd',  { scale: 0.36, wetK: 0.18 });
  const matDarkSlateRf = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x3b3f46, roughness: 0.68, metalness: 0.10 }), 'tmSltRf',  { scale: 0.42, wetK: 0.24 });
  const matDarkBrownRf = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x4f3a2e, roughness: 0.68, metalness: 0.06 }), 'tmBrnRf',  { scale: 0.42, wetK: 0.22 });
  const matBikeGreen   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x2c8653, roughness: 0.72, metalness: 0.04 }), 'tmBikeG',  { scale: 0.44, wetK: 0.24 });
  const matHedgeGreen  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x2b6026, roughness: 0.84, metalness: 0.02 }), 'tmHdgGr',  { scale: 0.60, wetK: 0.22 });
  const matFlowerPink  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xc83a68, roughness: 0.82, metalness: 0.02 }), 'tmFlwPk',  { scale: 0.64, wetK: 0.20 });
  const matGalvSteel   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xb6bec8, roughness: 0.26, metalness: 0.72 }), 'tmGlvSt',  { scale: 0.26, wetK: 0.12 });
  const matCarWht      = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xf0f2f6, roughness: 0.26, metalness: 0.30 }), 'tmCarWh',  { scale: 0.30, wetK: 0.16 });
  const matCarSilv     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xbec5ce, roughness: 0.26, metalness: 0.50 }), 'tmCarSl',  { scale: 0.30, wetK: 0.16 });
  const matCarBlk      = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x20242a, roughness: 0.24, metalness: 0.44 }), 'tmCarBk',  { scale: 0.30, wetK: 0.16 });
  const matBrickWalk   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x9b6e60, roughness: 0.78, metalness: 0.03 }), 'tmBrkWk',  { scale: 0.44, wetK: 0.28 });

  /* Reuse exact 4 shared 3D channel-letter shader keys from `tomang-raya-corridor.js` (0 new shader keys!) */
  const mat3DWht = mk3DChannelMat(patch, rep, 'tr3DWht', 0xf6f8fc, 'vec3(1.10, 1.12, 1.16)', { roughness: 0.20, metalness: 0.18, dayGlow: 0.12, nightGlow: 0.98 });
  const mat3DNvy = mk3DChannelMat(patch, rep, 'tr3DNvy', 0x165ab8, 'vec3(0.42, 0.76, 1.24)', { roughness: 0.22, metalness: 0.22, dayGlow: 0.10, nightGlow: 0.94 });
  const mat3DRed = mk3DChannelMat(patch, rep, 'tr3DRed', 0xdc2428, 'vec3(1.22, 0.26, 0.24)', { roughness: 0.22, metalness: 0.20, dayGlow: 0.10, nightGlow: 0.98 });
  const mat3DGld = mk3DChannelMat(patch, rep, 'tr3DGld', 0xf4bd18, 'vec3(1.20, 0.94, 0.22)', { roughness: 0.22, metalness: 0.28, dayGlow: 0.14, nightGlow: 0.98 });

  /* =========================================================================
     2) GROUNDED PROPS, VEHICLES, ROAD-SAFE CLIPPERS & ARCHITECTURE HELPERS
     ========================================================================= */
  const isBoxRoadSafe = (fr, halfU, halfV, roadPad = 1.25, bldgPad = 1.15) => {
    for (const [su, sv] of [[0, 0], [-halfU, -halfV], [halfU, -halfV], [halfU, halfV], [-halfU, halfV]]) {
      const [px, pz] = fr.P(su, sv);
      if (distToAnyRoad(px, pz, true) < roadPad) return false;
      if (bldgPad > 0 && isInsideAnyBuilding(px, pz, bldgPad)) return false;
    }
    return true;
  };

  /* Clip/recess any road-encroaching building vertices cleanly back along block-inward normal (`minClear >= 2.35 m` off carriageway!) */
  const clipRingClearOfRoads = (ring, cx, cz, inDx, inDz, minClear = 2.35) => {
    let worst = 1e9;
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length];
      for (const t of [0, 0.5]) {
        const d = distToAnyRoad(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, false);
        if (d < worst) worst = d;
      }
    }
    if (worst >= minClear) return { ring, cx, cz };
    const clean = ring.map(([x, z]) => {
      let px = x, pz = z;
      for (let step = 0; step < 32; step++) {
        if (distToAnyRoad(px, pz, false) >= minClear) break;
        px += inDx * 0.25;
        pz += inDz * 0.25;
      }
      return [px, pz];
    });
    const ncx = clean.reduce((s, p) => s + p[0], 0) / clean.length;
    const ncz = clean.reduce((s, p) => s + p[1], 0) / clean.length;
    return { ring: clean, cx: ncx, cz: ncz };
  };

  const putCar = (wx, wz, yaw, bodyM = matCarSilv, skipBldgCheck = false) => {
    const fc = frame(wx, wz, yaw);
    if (!isBoxRoadSafe(fc, 2.25, 1.0, 1.25, skipBldgCheck ? 0 : 1.05)) return;
    LMK.put(bodyM,       box(fc, 0, 0, 0.24, 4.25, 0.64, 1.80), -1);
    LMK.put(matDarkMull, box(fc, -0.15, 0, 0.88, 2.30, 0.52, 1.52), -1);
    LMK.put(bodyM,       box(fc, -0.15, 0, 1.40, 2.05, 0.08, 1.44), -1);
    for (const du of [-1.25, 1.25]) for (const dv of [-0.82, 0.82]) {
      LMK.put(matAndesite, box(fc, du, dv, 0.0, 0.52, 0.42, 0.20), -1);
    }
  };

  const putMoto = (wx, wz, yaw, colM = matCarBlk, skipBldgCheck = false) => {
    const fm = frame(wx, wz, yaw);
    if (!isBoxRoadSafe(fm, 0.85, 0.45, 1.15, skipBldgCheck ? 0 : 0.90)) return;
    LMK.put(matAndesite, box(fm, -0.55, 0, 0.14, 0.42, 0.42, 0.14), -1);
    LMK.put(matAndesite, box(fm,  0.55, 0, 0.14, 0.42, 0.42, 0.14), -1);
    LMK.put(colM,        box(fm,  0.04, 0, 0.40, 1.15, 0.34, 0.34), -1);
    LMK.put(matDarkMull, box(fm, -0.20, 0, 0.72, 0.62, 0.14, 0.28), -1);
  };

  /* Contextual Jakarta streetscape furniture props (strictly road-cleared & embedded -0.12 m into sidewalks!) */
  const putStreetProp = (wx, wz, yaw, kind) => {
    if (distToAnyRoad(wx, wz, true) < 1.35 || isInsideAnyBuilding(wx, wz, 1.25)) return;
    const fp = frame(wx, wz, yaw);
    if (kind === 'trash_bin') {
      /* Authentic Jakarta twin-compartment sorting trash bin (tong sampah pilah: yellow + blue + steel frame) */
      LMK.put(matAndesite,   box(fp, 0, 0, -0.10, 1.25, 0.20, 0.56), -1);
      LMK.put(matGalvSteel,  box(fp, -0.52, 0, 0.08, 0.06, 0.92, 0.06), -1);
      LMK.put(matGalvSteel,  box(fp,  0.52, 0, 0.08, 0.06, 0.92, 0.06), -1);
      LMK.put(matBetawiYel,  box(fp, -0.24, 0, 0.18, 0.40, 0.68, 0.38), -1);
      LMK.put(matCermatiBlu, box(fp,  0.24, 0, 0.18, 0.40, 0.68, 0.38), -1);
      LMK.put(matDarkMull,   box(fp,  0.0,  0, 0.92, 1.14, 0.06, 0.46), -1);
    } else if (kind === 'hydrant') {
      /* Red DKI Jakarta cast-iron sidewalk fire hydrant */
      LMK.put(matAndesite, cyl(wx, wz, -0.10, 0.18, 0.24, 0.22, 8), -1);
      LMK.put(matCimbRed,  cyl(wx, wz,  0.08, 0.72, 0.14, 0.12, 8), -1);
      LMK.put(matCimbRed,  box(fp, 0, 0, 0.56, 0.42, 0.12, 0.14), -1);
      LMK.put(matGalvSteel,cyl(wx, wz,  0.80, 0.10, 0.11, 0.06, 8), -1);
    } else if (kind === 'pln_box') {
      /* Grey steel PLN/Telkom sidewalk distribution cabinet on concrete plinth */
      LMK.put(matAndesite,    box(fp, 0, 0, -0.12, 1.22, 0.32, 0.76), -1);
      LMK.put(matCoolGreyAcp, box(fp, 0, 0,  0.20, 1.06, 1.38, 0.62), -1);
      LMK.put(matDarkMull,    box(fp, 0, 0.32, 0.35, 0.88, 1.10, 0.04), -1);
      LMK.put(matBetawiYel,   box(fp, 0, 0.34, 1.20, 0.26, 0.18, 0.04), -1);
    } else if (kind === 'bench') {
      /* Jakarta pedestrian timber-and-steel sidewalk resting bench */
      for (const du of [-0.72, 0.72]) LMK.put(matDarkMull, box(fp, du, 0, -0.08, 0.10, 0.52, 0.48), -1);
      LMK.put(woodLM, box(fp, 0, 0, 0.44, 1.75, 0.08, 0.50), -1);
      LMK.put(woodLM, box(fp, 0, -0.22, 0.52, 1.75, 0.38, 0.07), -1);
    } else if (kind === 'street_sign') {
      /* Green-white Jakarta arterial street-name pole ("JL. TOMANG RAYA") */
      LMK.put(matAndesite,   cyl(wx, wz, -0.12, 0.28, 0.18, 0.16, 6), -1);
      LMK.put(matGalvSteel,  cyl(wx, wz,  0.16, 3.15, 0.055, 0.045, 6), -1);
      LMK.put(matSpkluGrn,   box(fp, 0.32, 0, 2.85, 0.92, 0.26, 0.06), -1);
      LMK.put(matWhiteClean, box(fp, 0.32, 0.04, 2.94, 0.76, 0.07, 0.03), -1);
    }
  };

  const putFlagpole = (wx, wz, h = 11.0, fid = -1) => {
    if (distToAnyRoad(wx, wz) < 1.5) return;
    LMK.put(matAndesite,  cyl(wx, wz, -0.15, 0.55, 0.46, 0.56, 8), fid);
    LMK.put(matGalvSteel, cyl(wx, wz,  0.40, h, 0.06, 0.09, 8), fid);
    const ff = frame(wx, wz, CORR_ANG);
    LMK.put(matCimbRed,    box(ff, 0.82, 0, h - 0.38, 1.55, 0.48, 0.04), fid);
    LMK.put(matWhiteClean, box(ff, 0.82, 0, h - 0.86, 1.55, 0.48, 0.04), fid);
  };

  const putGuardBooth = (wx, wz, yaw, roofMat = matCermatiBlu, fid = -1) => {
    if (distToAnyRoad(wx, wz) < 1.5) return;
    const fg = frame(wx, wz, yaw);
    LMK.put(matAndesite,   box(fg, 0, 0, -0.15, 2.55, 0.35, 2.35), fid);
    LMK.put(matWhiteClean, box(fg, 0, 0,  0.20, 2.15, 1.05, 1.95), fid);
    LMK.put(matDarkSmkGls, box(fg, 0, 0,  1.25, 2.02, 1.12, 1.82), fid);
    LMK.put(roofMat,       box(fg, 0, 0,  2.37, 2.65, 0.32, 2.45), fid);
  };

  const mountFascia3D = (front, textMat, text, yMid, charH, depth, fid, opts = {}) => {
    if (!front) return;
    const safeH = Math.min(charH, Math.max(0.50, (front.l * 0.72) / (Math.max(3, text.length) * 0.72)));
    const [sx, sz] = front.fMidOut.P(opts.uOff || 0, opts.vOff ?? 0.24);
    if (opts.plaque && opts.carrierMat) {
      const pW = Math.min(front.l * 0.84, text.length * safeH * 0.74 + 1.8);
      LMK.put(opts.carrierMat, box(front.fMidOut, opts.uOff || 0, (opts.vOff ?? 0.24) - 0.10, yMid - safeH * 0.65, pW, safeH * 1.48, 0.24), fid);
    }
    put3DText(LMK, textMat, text, sx, yMid, sz, front.nx, front.nz, safeH, depth, fid, safeH * 0.14, safeH * 0.14);
  };

  /* Clean local wrappers matching exact `tectonic-grammar.js` signatures */
  const LK = ctx.LK;
  const emitPlinth = (ring, hPlinth, plinthMat, fid) =>
    putMiteredBasePlinth(LMK, LK, { plinth: plinthMat, trim: matSilverAcp }, ring, 0, hPlinth, fid, { sink: 0.18, outBot: 0.22, outTop: 0.10 });
  const emitParapet = (ring, yRoof, hPar, parMat, fid) =>
    putMiteredParapetCrown(LMK, LK, { parapet: parMat, coping: matSilverAcp, roof: matDarkMull }, ring, yRoof, hPar, fid, { wallThick: 0.55, corniceOut: 0.20 });
  const emitRecessedWall = (ring, cx, cz, y0, y1, spec, fid) =>
    putRecessedFacadeRing(LMK, LK, {
      wall: spec.matWall, glass: spec.matGlass, slab: spec.matSpandrel || spec.matWall,
      trim: spec.matTrim || matSilverAcp, dark: matDarkMull,
    }, ring, cx, cz, y0, y1, fid, {
      floorH: spec.floorH || 3.4, bayW: spec.bayW || 3.4, recess: spec.recess || 0.52,
      spandrelH: spec.spandrelH ?? 1.02, pierW: spec.pierW || 0.42, minEdge: 4.0,
      openingMode: spec.openingMode || 'framed',
    });
  /* Road-safe tectonic canopy: automatically reduces depth or switches to cantilevered awning so ZERO canopy ever enters a road/Busway! */
  const emitCanopy = (fr, spec, fid, frontObj = null) => {
    const wantD = spec.depth || 3.0;
    const wantW = spec.width || 9.0;
    let safeD = wantD;
    let mode = spec.support || 'columns';
    if (frontObj) {
      const avail = safeForecourtDepth(frontObj, wantD + 0.9, 1.35);
      safeD = Math.min(wantD, Math.max(0, avail - 0.45));
    } else {
      let maxClear = 0;
      for (let d = 0.6; d <= wantD; d += 0.4) {
        const [p0, z0] = fr.P(0, d);
        const [pL, zL] = fr.P(-wantW * 0.42, d);
        const [pR, zR] = fr.P( wantW * 0.42, d);
        if (distToAnyRoad(p0, z0, false) < 1.25 || distToAnyRoad(pL, zL, false) < 1.25 || distToAnyRoad(pR, zR, false) < 1.25) break;
        maxClear = d;
      }
      safeD = maxClear;
    }
    if (safeD < 0.85) {
      /* Tight frontage directly at sidewalk edge: sleek flush architectural brow (ZERO road overhang!) */
      LMK.put(spec.matFascia, box(fr, 0, 0.32, spec.ySoffit || 3.5, wantW, spec.fasciaH || 0.42, 0.62), fid);
      return;
    }
    if (safeD < 1.75) mode = 'cantilever';
    putTectonicCanopy(LMK, LK, {
      fascia: spec.matFascia, soffit: matWhiteClean, steel: spec.matCol || matGalvSteel, dark: matDarkMull,
    }, fr, 0, 0, spec.ySoffit || 3.6, wantW, safeD, fid, {
      fasciaH: spec.fasciaH || 0.50, support: mode,
    });
  };

  /* Watertight closed hip roof helper: true 4-slope `putProfiledHipRoof` on rectangular rings (ZERO open black square roof holes!) */
  const emitClosedHipRoof = (ring, H, tileMat, wallMat, ridgeMat, fid, opts = {}) => {
    const cx = ring.reduce((s, p) => s + p[0], 0) / ring.length;
    const cz = ring.reduce((s, p) => s + p[1], 0) / ring.length;
    const ang = dominantWallAngle(ring);
    const fR = frame(cx, cz, ang);
    const uvs = ring.map(([x, z]) => [(x - cx) * fR.u[0] + (z - cz) * fR.u[1], (x - cx) * fR.v[0] + (z - cz) * fR.v[1]]);
    const uMin = Math.min(...uvs.map(p => p[0])), uMax = Math.max(...uvs.map(p => p[0]));
    const vMin = Math.min(...uvs.map(p => p[1])), vMax = Math.max(...uvs.map(p => p[1]));
    const boxArea = Math.max(1, (uMax - uMin) * (vMax - vMin));
    let polyArea = 0;
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length];
      polyArea += a[0] * b[1] - b[0] * a[1];
    }
    polyArea = Math.abs(polyArea) * 0.5;
    if (!opts.tiered && polyArea / boxArea >= 0.85) {
      putProfiledHipRoof(LMK, LK, {
        roof: tileMat, soffit: wallMat, ridge: ridgeMat,
      }, fR, uMin, uMax, vMin, vMax, H, opts.rise ?? 2.8, fid, { eaveOut: opts.eaveOut ?? 0.68 });
    } else {
      const minSpan = Math.min(uMax - uMin, vMax - vMin);
      perimeterHipRoof(ring, H - 0.1, fid, {
        matRoofTile: tileMat, matFascia: wallMat, matDeck: tileMat, matRidge: ridgeMat,
        eaveOut: opts.eaveOut ?? 0.72, ridgeInset: Math.min(opts.ridgeInset ?? 2.6, Math.max(1.2, minSpan * 0.34)),
        rise: opts.rise ?? 2.8, tiered: !!opts.tiered,
      });
    }
  };

  /**
   * 5-Typology Fifth-Facade Roof Composer (auto-oriented along long roof axis L >= D so narrow deep towers
   * like Business Hotel ALWAYS get full rooftop pergolas, loungers, solar arrays, or skylights!):
   */
  const composeFifthFacadeRoof = (ring, H, fid, opts = {}) => {
    const rb = safeRoofBox(ring, { margin: 1.75 });
    if (!rb || Math.max(rb.pw, rb.pd) < 4.2 || Math.min(rb.pw, rb.pd) < 3.0) return;
    /* Orient local roof frame so +u ALWAYS runs along the longest span L >= D! */
    const swapAxes = rb.pd > rb.pw;
    const L = swapAxes ? rb.pd : rb.pw;
    const D = swapAxes ? rb.pw : rb.pd;
    const rAng = swapAxes ? rb.ang + Math.PI * 0.5 : rb.ang;
    const fR = frame(rb.cx, rb.cz, rAng);
    const kind = opts.kind || 'civic_mech';
    const side = opts.offsetSign || -1;
    const yDeck = H - 0.04;

    if (kind === 'terrace_pergola') {
      const mepW = Math.min(7.0, L * 0.34), mepD = Math.min(5.6, D * 0.62);
      buildLouveredMepYard(LMK, LK, fR, {
        u: side * (L * 0.28), v: -D * 0.10, yRoof: yDeck,
        w: mepW, d: mepD, h: opts.mepH || 2.4, nFans: 2, withDucts: false,
      }, {
        pad: matAndesite, screen: opts.matScreen || matCoolGreyAcp, dark: matDarkMull, pipe: matGalvSteel,
      }, fid);
      const terU = -side * (L * 0.18);
      const terW = Math.min(9.5, L * 0.48), terD = Math.min(7.2, D * 0.72);
      if (terW >= 3.8 && terD >= 3.2) {
        buildResortPoolDeckFurniture(LMK, LK, fR, {
          kind: 'pergola', u: terU, v: 0, yDeck: yDeck + 0.08,
          w: Math.min(6.4, terW * 0.78), d: Math.min(4.6, terD * 0.72), h: 2.85,
        }, { wood: woodLM, stone: matWarmStone, dark: matDarkMull }, fid);
        for (const pv of [-terD * 0.44, terD * 0.44]) {
          LMK.put(matWarmStone,  box(fR, terU, pv, yDeck, terW * 0.88, 0.58, 0.95), fid);
          LMK.put(matHedgeGreen, box(fR, terU, pv, yDeck + 0.54, terW * 0.82, 0.46, 0.76), fid);
        }
        const [px1, pz1] = fR.P(terU - terW * 0.30, terD * 0.42);
        const [px2, pz2] = fR.P(terU + terW * 0.30, -terD * 0.42);
        gg.emitRooftopPalm(px1, pz1, yDeck + 0.60, 0.82, fid);
        gg.emitRooftopPalm(px2, pz2, yDeck + 0.60, 0.76, fid);
      }
      if (opts.loungers && D >= 6.8) {
        buildResortPoolDeckFurniture(LMK, LK, fR, {
          kind: 'loungerPair', u: side * (L * 0.22), v: D * 0.26, yDeck: yDeck + 0.06,
        }, { wood: woodLM, cushion: matWhiteClean, stone: matWarmStone, canopy: matCreamPlast }, fid);
      }
      return;
    }

    if (kind === 'solar_farm') {
      const coreW = Math.min(5.2, L * 0.28), coreD = Math.min(4.4, D * 0.46);
      LMK.put(opts.matScreen || matSilverAcp, box(fR, side * (L * 0.30), -D * 0.14, yDeck, coreW, opts.mepH || 2.3, coreD), fid);
      LMK.put(matDarkMull, box(fR, side * (L * 0.30), -D * 0.14, yDeck + (opts.mepH || 2.3) - 0.55, coreW + 0.12, 0.42, coreD - 0.6), fid);
      LMK.put(matWarmStone, box(fR, 0, D * 0.34, yDeck, L * 0.82, 0.12, 1.05), fid);
      const pvSpan = Math.min(L * 0.54, 11.5);
      const pvU = -side * (L * 0.12);
      const nRows = D >= 6.8 ? 3 : 2;
      for (let r = 0; r < nRows; r++) {
        const rv = -D * 0.26 + (r / Math.max(1, nRows - 1)) * (D * 0.44);
        LMK.put(matGalvSteel, box(fR, pvU, rv, yDeck + 0.04, pvSpan, 0.32, 1.45), fid);
        LMK.put(matSolar,     box(fR, pvU, rv, yDeck + 0.36, pvSpan - 0.16, 0.10, 1.38), fid);
      }
      return;
    }

    if (kind === 'atrium_skylight') {
      const skLen = Math.min(9.2, L * 0.46), skSpan = Math.min(5.4, D * 0.52);
      const [sx, sz] = fR.P(-side * (L * 0.16), 0);
      buildSpaceframeSkylight(LMK, LK, {
        kind: 'pitched', cx: sx, cz: sz, yRoof: yDeck, ang: rAng,
        len: skLen, span: skSpan, rise: 1.55, curbH: 0.52, nRibs: 4,
      }, { curb: matWarmStone, frame: matCharcAcp, glass: matSkyGlass }, fid);
      buildLouveredMepYard(LMK, LK, fR, {
        u: side * (L * 0.28), v: 0, yRoof: yDeck,
        w: Math.min(5.6, L * 0.30), d: Math.min(4.6, D * 0.50), h: opts.mepH || 1.9, nFans: 2, withDucts: false,
      }, {
        pad: matAndesite, screen: matSilverAcp, dark: matDarkMull, pipe: matGalvSteel,
      }, fid);
      return;
    }

    if (kind === 'garden_court') {
      LMK.put(matWarmStone, box(fR, -side * (L * 0.18), 0, yDeck, L * 0.42, 0.52, D * 0.62), fid);
      LMK.put(matHedgeGreen, box(fR, -side * (L * 0.18), 0, yDeck + 0.48, L * 0.37, 0.46, D * 0.54), fid);
      LMK.put(matFlowerPink, box(fR, -side * (L * 0.18), D * 0.12, yDeck + 0.86, L * 0.22, 0.24, D * 0.18), fid);
      LMK.put(matSilverAcp,  box(fR, side * (L * 0.25), -D * 0.16, yDeck, Math.min(4.8, L * 0.32), opts.mepH || 2.1, Math.min(4.0, D * 0.44)), fid);
      for (const du of [-0.95, 0.95]) {
        const [tx, tz] = fR.P(side * (L * 0.24) + du, D * 0.24);
        LMK.put(matGalvSteel, cyl(tx, tz, yDeck, 1.55, 0.68, 0.68, 10), fid);
      }
      return;
    }

    buildLouveredMepYard(LMK, LK, fR, {
      u: side * (L * 0.14), v: -D * 0.08, yRoof: yDeck,
      w: Math.min(7.8, L * 0.50), d: Math.min(5.8, D * 0.54),
      h: opts.mepH || 2.1, nFans: L >= 9.0 ? 3 : 2, withDucts: D >= 5.5,
    }, {
      pad: matAndesite, screen: opts.matScreen || matCoolGreyAcp, dark: matDarkMull, pipe: matGalvSteel,
    }, fid);
    LMK.put(matWarmStone, box(fR, -side * (L * 0.28), 0, yDeck, Math.min(3.8, L * 0.24), 1.95, Math.min(3.6, D * 0.38)), fid);
  };

  /* Road-clipped & deeply-embedded (-0.18 m) BRC commercial forecourt apron (ZERO Z-fighting, ZERO road/alley bleed!) */
  const emitBrcForecourt = (front, fcD, fid, opts = {}) => {
    if (!front || fcD < 2.8) return;
    const halfWant = (front.l + (opts.extraW || 0.4)) * 0.5;
    /* Clip left/right edges strictly against ALL roads including side alleys & service lanes! */
    let uL = -halfWant, uR = halfWant;
    while (uL < -1.0) {
      const [px, pz] = front.fMidOut.P(uL, fcD * 0.55);
      const [px2, pz2] = front.fMidOut.P(uL, fcD - 0.35);
      if (distToAnyRoad(px, pz, true) >= 0.85 && distToAnyRoad(px2, pz2, true) >= 0.85) break;
      uL += 0.6;
    }
    while (uR > 1.0) {
      const [px, pz] = front.fMidOut.P(uR, fcD * 0.55);
      const [px2, pz2] = front.fMidOut.P(uR, fcD - 0.35);
      if (distToAnyRoad(px, pz, true) >= 0.85 && distToAnyRoad(px2, pz2, true) >= 0.85) break;
      uR -= 0.6;
    }
    const len = uR - uL;
    if (len < 3.6) return;
    const uMid = (uL + uR) * 0.5;
    const tileMat = opts.asphalt ? gg.matDriveAsphalt : gg.matPavingBlock;
    const topH = opts.asphalt ? 0.235 : 0.275; // asphalt top +0.055, paving top +0.095 -> strict Z-hierarchy!
    LMK.put(tileMat, box(front.fMidOut, uMid, fcD * 0.5, -0.18, len, topH, fcD), fid);
    LMK.put(gg.matGraniteCurb, box(front.fMidOut, uMid, fcD - 0.14, -0.16, len, 0.36, 0.24), fid);
    if (opts.fence !== false && len >= 6.5) {
      const fMat = opts.fenceMat || matGalvSteel;
      const gapU = opts.gapU ?? (uMid + len * 0.22);
      for (let u = uL + 0.4; u <= uR - 0.4; u += 2.2) {
        if (Math.abs(u - gapU) < 2.6) continue;
        LMK.put(fMat, box(front.fMidOut, u, fcD - 0.35, -0.05, 0.07, 1.30, 0.07), fid);
      }
      const rSpan = Math.max(2.0, (gapU - 2.6) - (uL + 0.4));
      const rMid = (uL + 0.4) + rSpan * 0.5;
      LMK.put(fMat, box(front.fMidOut, rMid, fcD - 0.35, 1.18, rSpan, 0.06, 0.06), fid);
      LMK.put(fMat, box(front.fMidOut, rMid, fcD - 0.35, 0.60, rSpan, 0.05, 0.05), fid);
    }
    if (opts.cars && fcD >= 5.2 && len >= 5.5) {
      const nCars = Math.min(opts.cars, Math.max(1, Math.floor((len - 2.8) / 3.2)));
      for (let ci = 0; ci < nCars; ci++) {
        const cu = uL + 2.2 + ci * 3.1;
        if (cu > uR - 2.0) break;
        const [px, pz] = front.fMidOut.P(cu, Math.min(fcD - 2.3, 4.2));
        putCar(px, pz, front.fMidOut.a + Math.PI * 0.5, ci % 3 === 0 ? matCarWht : (ci % 2 === 0 ? matCarBlk : matCarSilv));
      }
    }
    /* Optional neat commuter/ojol motorbike parking row on flank of wider forecourts! */
    if (opts.motos && fcD >= 4.2 && len >= 9.0) {
      const nM = Math.min(opts.motos, 4);
      for (let mi = 0; mi < nM; mi++) {
        const mu = uR - 1.3 - mi * 1.15;
        const [mx, mz] = front.fMidOut.P(mu, Math.min(fcD - 1.4, 2.8));
        putMoto(mx, mz, front.fMidOut.a + Math.PI * 0.5, mi % 2 === 0 ? matCarBlk : matCimbRed);
      }
    }
  };

  /* =========================================================================
     3) ZONE B — SOLVING THE HUGE SW-OF-GEDUNG-MANDALA VOID (1:1 APR 2025 GSV!)
        (a) Central Restaurant / GBI Sentral Tomang (SW corner Jl. Mandala Raya)
        (b) The Victoria / Gedung Mandala Surface Parking Hub & SPKLU Dayagreen
     ========================================================================= */
  {
    /* 3A) CENTRAL RESTAURANT & GBI SENTRAL TOMANG (`zoneB_sat.png`, `zoneB_parking_gsv.png` left!)
           Anchored cleanly at (-3051.5, -756.5) inside Jl. Mandala Raya NE corner, clear of w1049832265 & Jl. Tomang Raya! */
    const fGbi = frame(-3051.5, -756.5, CORR_ANG);
    /* Paved conblock & asphalt arrival court (deeply embedded -0.18 m, strict non-coplanar Z-tiers!) */
    LMK.put(gg.matPavingBlock, box(fGbi, 0, 2.5, -0.18, 26.5, 0.275, 25.0), -1);
    LMK.put(gg.matDriveAsphalt,box(fGbi, 0, 12.2, -0.18, 27.0, 0.235, 6.5), -1);
    LMK.put(gg.matLawnTurf,    box(fGbi, -9.8, 12.6, -0.14, 6.2, 0.30, 4.2), -1);
    LMK.put(matHedgeGreen,     box(fGbi, -9.8, 12.6, 0.16, 5.2, 0.85, 2.8), -1);
    /* Signature white arched parapet fence facing Jl. Tomang Raya (`zoneB_parking_gsv.png` left!) */
    for (let u = -12.0; u <= 11.5; u += 2.6) {
      if (u > 1.5 && u < 7.5) continue; // front driveway opening
      LMK.put(matCreamPlast, box(fGbi, u, 14.8, -0.10, 0.34, 1.45, 0.30), -1);
      if (u + 2.6 <= 11.5 && !(u + 1.3 > 1.5 && u + 1.3 < 7.5)) {
        LMK.put(matCreamPlast, box(fGbi, u + 1.3, 14.8, 1.05, 2.35, 0.32, 0.22), -1);
        LMK.put(matDarkMull,   box(fGbi, u + 1.3, 14.8, 0.15, 2.15, 0.85, 0.12), -1);
      }
    }
    /* 2F Cream/Dark-Trim Hip-Roofed Hall (Central Restaurant + GBI Sentral Tomang) with true mitered hip roof! */
    const gbiW = 20.5, gbiD = 15.8, gbiH = 8.4;
    LMK.put(matAndesite,    box(fGbi, -0.5, -1.5, -0.15, gbiW + 0.6, 0.55, gbiD + 0.6), -1);
    LMK.put(matDarkSmkGls,  box(fGbi, -0.5, -1.5,  0.40, gbiW - 0.90, gbiH - 0.60, gbiD - 0.90), -1);
    for (const fy of [0.40, 3.85, 7.35]) {
      LMK.put(matCreamPlast, box(fGbi, -0.5, -1.5, fy, gbiW, fy > 7.0 ? 1.05 : 1.15, gbiD), -1);
    }
    for (let ku = -3; ku <= 3; ku++) {
      const pu = -0.5 + ku * (gbiW / 6.4);
      LMK.put(matCreamPlast, box(fGbi, pu, -1.5 + gbiD * 0.5 - 0.22, 0.40, 0.56, gbiH - 0.40, 0.60), -1);
      LMK.put(matCreamPlast, box(fGbi, pu, -1.5 - gbiD * 0.5 + 0.22, 0.40, 0.56, gbiH - 0.40, 0.60), -1);
    }
    putProfiledHipRoof(LMK, LK, {
      roof: matDarkBrownRf, soffit: matCreamPlast, ridge: matTerra,
    }, fGbi, -0.5 - gbiW * 0.5, -0.5 + gbiW * 0.5, -1.5 - gbiD * 0.5, -1.5 + gbiD * 0.5, gbiH, 3.8, -1, { eaveOut: 0.95 });
    /* Projecting front porte-cochere canopy with twin stone piers */
    LMK.put(matCreamPlast,  box(fGbi, 1.2, 8.6, 3.65, 9.8, 0.68, 4.4), -1);
    LMK.put(matDarkBrownRf, box(fGbi, 1.2, 8.6, 4.33, 10.4, 0.28, 4.8), -1);
    for (const su of [-3.2, 5.6]) {
      LMK.put(matCreamPlast, box(fGbi, su, 10.2, -0.15, 0.55, 3.85, 0.55), -1);
    }
    registerSightline(-3051.5, -756.5, 16.0);

    /* 3B) THE VICTORIA / GEDUNG MANDALA SURFACE PARKING HUB & SPKLU DAYAGREEN (`zoneB_sat.png`, `zoneB_parking_gsv.png`!)
           Extends seamlessly to Central/GBI Sentral on SW so ZERO bare green strip remains between the two compounds! */
    const fPark = frame(-3010.5, -777.0, CORR_ANG);
    const pkW = 45.0, pkD = 30.5;
    LMK.put(gg.matDriveAsphalt, box(fPark, -5.0, 0, -0.18, pkW + 11.5, 0.235, pkD), -1);
    /* Warm brick-paver front sidewalk + black-white kanstin curb along Jl. Tomang Raya frontage (embedded -0.18 m!) */
    LMK.put(matBrickWalk,       box(fPark, -5.0, pkD * 0.5 + 1.4, -0.18, pkW + 13.0, 0.275, 2.8), -1);
    LMK.put(gg.matGraniteCurb,  box(fPark, -5.0, pkD * 0.5 + 2.8, -0.16, pkW + 13.0, 0.36, 0.24), -1);
    /* Iconic whitewashed rough-stone perimeter wall + dark andesite pilasters + trimmed green box hedge (`zoneB_parking_gsv.png`!) */
    const wallV = pkD * 0.5 - 0.15;
    LMK.put(matRoughStone, box(fPark, -9.8, wallV, -0.16, 45.6, 1.41, 0.34), -1);
    LMK.put(matHedgeGreen, box(fPark, -9.8, wallV - 0.45, 0.95, 45.0, 0.78, 0.85), -1);
    for (let u = -31.7; u <= 12.5; u += 3.4) {
      LMK.put(matAndesite, box(fPark, u, wallV + 0.04, -0.16, 0.26, 1.48, 0.40), -1);
    }
    /* SW planted dividing island & additional Royal Palm stitching Central/GBI Sentral to Victoria Parking Hub */
    LMK.put(gg.matGraniteCurb, box(fPark, -27.2, 2.0, -0.14, 4.4, 0.40, 16.5), -1);
    LMK.put(gg.matLawnTurf,    box(fPark, -27.2, 2.0, 0.14, 3.8, 0.16, 15.8), -1);
    LMK.put(matHedgeGreen,     box(fPark, -27.2, 2.0, 0.30, 2.2, 0.72, 14.5), -1);
    /* NE Entry driveway + blue-white security gatehouse + yellow-black boom gate (`zoneB_mandala_gsv.png`!) */
    putGuardBooth(...fPark.P(14.8, wallV - 2.6), CORR_ANG, matCermatiBlu, -1);
    LMK.put(matBetawiYel, box(fPark, 18.6, wallV - 1.8, 1.05, 4.4, 0.10, 0.08), -1);
    LMK.put(matAndesite,  box(fPark, 16.3, wallV - 1.8, 0.0, 0.38, 1.15, 0.38), -1);

    /* Central landscaped shade-tree planter islands inside the parking lot (`zoneB_sat.png`!) */
    for (const [iu, iv] of [[-11.5, 1.5], [3.5, 1.5]]) {
      LMK.put(gg.matGraniteCurb, box(fPark, iu, iv, -0.14, 6.2, 0.42, 3.6), -1);
      LMK.put(gg.matLawnTurf,    box(fPark, iu, iv,  0.16, 5.6, 0.14, 3.0), -1);
      LMK.put(matHedgeGreen,     box(fPark, iu, iv,  0.30, 4.6, 0.55, 2.0), -1);
    }

    /* SPKLU Dayagreen - The Victoria EV Charging Hub island (green-accented concrete pad + 2 dual EV fast chargers!) */
    LMK.put(matWhiteClean, box(fPark, -12.5, 9.8, -0.14, 8.6, 0.36, 2.2), -1);
    LMK.put(matSpkluGrn,   box(fPark, -12.5, 9.8,  0.22, 8.6, 0.05, 2.2), -1);
    for (const eu of [-14.8, -10.2]) {
      LMK.put(matWhiteClean, box(fPark, eu, 9.8, 0.26, 0.72, 1.85, 0.52), -1);
      LMK.put(matSpkluGrn,   box(fPark, eu, 9.8, 1.65, 0.76, 0.42, 0.56), -1);
      LMK.put(lbGlow,        box(fPark, eu, 10.08, 1.28, 0.48, 0.32, 0.06), -1);
    }

    /* Painted double-loaded surface parking bays + parked cars */
    for (let ci = 0; ci < 10; ci++) {
      const cu = -18.5 + ci * 3.1;
      if (Math.abs(cu + 11.5) < 3.6 || Math.abs(cu - 3.5) < 3.6) continue;
      LMK.put(matWhiteClean, box(fPark, cu - 1.4, -3.5, 0.065, 0.10, 0.014, 4.8), -1);
      if (ci % 4 !== 2) {
        const [cxP, czP] = fPark.P(cu, -3.5);
        putCar(cxP, czP, CORR_ANG + Math.PI * 0.5, ci % 3 === 0 ? matCarWht : (ci % 2 === 0 ? matCarSilv : matCarBlk));
      }
      if (cu < 9.5) {
        LMK.put(matWhiteClean, box(fPark, cu - 1.4, 7.2, 0.065, 0.10, 0.014, 4.8), -1);
        if (ci % 3 !== 1) {
          const [cxP2, czP2] = fPark.P(cu, 7.2);
          putCar(cxP2, czP2, CORR_ANG - Math.PI * 0.5, ci % 2 === 0 ? matCarBlk : matCarWht);
        }
      }
    }

    /* Rear NW blue-roofed motorcycle shelter + horizontal jade-green cylindrical utility tank (`zoneB_parking_gsv.png`!) */
    LMK.put(matCermatiBlu, box(fPark, -9.5, -12.6, 2.65, 16.5, 0.18, 4.2), -1);
    for (const su of [-17.0, -12.0, -7.0, -2.0]) {
      const [px, pz] = fPark.P(su, -12.6);
      LMK.put(matGalvSteel, cyl(px, pz, 0.0, 2.68, 0.09, 0.09, 6), -1);
    }
    for (let mi = 0; mi < 9; mi++) {
      const [mx, mz] = fPark.P(-16.2 + mi * 1.65, -12.6);
      putMoto(mx, mz, CORR_ANG + Math.PI * 0.5, mi % 2 === 0 ? matCarBlk : matCimbRed);
    }
    /* Horizontal jade-green utility tank on concrete saddle cradles (`zoneB_parking_gsv.png` right!) */
    const [tx, tz] = fPark.P(8.8, -11.5);
    const gTank = new THREE.CylinderGeometry(1.15, 1.15, 5.8, 12).rotateZ(Math.PI * 0.5).rotateY(CORR_ANG);
    gTank.translate(tx, 1.95, tz);
    LMK.put(matTankJade, (gTank.index ? gTank.toNonIndexed() : gTank), -1);
    for (const du of [-1.8, 1.8]) LMK.put(matAndesite, box(fPark, 8.8 + du, -11.5, 0.0, 0.45, 1.15, 2.2), -1);

    /* Iconic Royal Palms rising behind the white stone wall + Ketapang Kencana shade trees on islands */
    ctx.state.EXTRA_TREES = ctx.state.EXTRA_TREES || [];
    for (const [tu, tv, sp, sc] of [
      [-26.5, wallV - 1.2, 3, 0.90],
      [-16.5, wallV - 1.2, 3, 0.92],
      [ -8.2, wallV - 1.2, 3, 0.96],
      [  0.8, wallV - 1.2, 3, 0.90],
      [  9.6, wallV - 1.2, 3, 0.88],
      [-27.2, -3.5,       11, 0.70],
      [-11.5,  1.5,       11, 0.74],
      [  3.5,  1.5,       11, 0.72],
    ]) {
      const [px, pz] = fPark.P(tu, tv);
      if (distToAnyRoad(px, pz) > 2.0 && !isInsideAnyBuilding(px, pz, 2.6)) {
        ctx.state.EXTRA_TREES.push([px, pz, sp, sc, 0.70, 2]);
      }
    }
    registerSightline(-3010.5, -777.0, 14.0);
  }

  /* =========================================================================
     4) ZONE B — HERO ARCHITECTURE (GEDUNG MANDALA / THE VICTORIA, GRIYA SINTA,
        CERMATI.COM, WISMA LAMPUNG, HOKBEN CORNER, & SE CULINARY/OFFICE ROW)
     ========================================================================= */

  /* 4A) HERO: w121716578 — GEDUNG MANDALA / THE VICTORIA (Jl. Tomang Raya No. 33-37, 1:1 `zoneB_mandala_gsv.png`!) */
  addDet('w121716578', ({ fid, ring, cx, cz }) => {
    const H = 36.0;
    const front = pickBestEdge(ring, cx, cz, N_FACE_DX, N_FACE_DZ, 6.0);
    /* 1) Grounded dark granite plinth + deeply recessed 2F smoked-glass podium (`y = 0.65..7.6 m`) */
    emitPlinth(ring, 0.68, matBlackGran, fid);
    LMK.put(matWarmLobby, ext([safeInset(ring, 1.05)], 0.68, 7.6), fid);
    for (const e of edges(ring, 5.0)) {
      const nC = Math.max(3, Math.round(e.l / 4.2));
      for (let k = 0; k <= nC; k++) {
        LMK.put(matBlackGran, box(e.fr, (k / nC) * e.l, -0.15, 0.68, 0.56, 6.95, 0.64), fid);
      }
    }
    /* 2) Dual-material tower volume: warm stone horizontal spandrels + deeply recessed blue ribbon glass on ALL 4 elevations! */
    emitRecessedWall(ring, cx, cz, 7.6, H - 0.8, {
      matWall: matWarmStone, matGlass: matDeepBlueGls, matSpandrel: matWarmStone, matTrim: matSilverAcp,
      floorH: 3.35, recess: 0.56, bayW: 3.8, pierW: 0.52, spandrelH: 1.05, openingMode: 'ribbon',
    }, fid);
    /* Bold projecting deep-blue reflective curtain-wall front bay (exact `zoneB_mandala_gsv.png`!) */
    if (front) {
      const bayW = front.l * 0.66;
      LMK.put(matDeepBlueGls, box(front.fMidOut, 0, 0.28, 7.6, bayW, H - 8.2, 0.95), fid);
      for (let k = -3; k <= 3; k++) {
        LMK.put(matSilverAcp, box(front.fMidOut, k * (bayW / 6.2), 0.72, 7.6, 0.18, H - 8.2, 0.20), fid);
      }
      for (let y = 10.95; y <= H - 2.0; y += 3.35) {
        LMK.put(matCharcAcp, box(front.fMidOut, 0, 0.70, y, bayW + 0.16, 0.24, 0.18), fid);
      }
      /* Iconic curved fan-shaped white porte-cochere canopy (`zoneB_sat.png`!) */
      for (let seg = -2; seg <= 2; seg++) {
        const angS = seg * 0.22;
        const fSeg = frame(...front.fMidOut.P(seg * 2.1, 2.8), front.fMidOut.a + angS);
        LMK.put(matWhiteClean, box(fSeg, 0, 1.4, 4.45, 2.85, 0.42, 4.4), fid);
      }
      for (const su of [-4.2, 0, 4.2]) {
        const [cpx, cpz] = front.fMidOut.P(su, 5.4);
        LMK.put(matSilverAcp, cyl(cpx, cpz, 0.0, 4.48, 0.18, 0.22, 10), fid);
      }
      mountFascia3D(front, mat3DGld, 'THE VICTORIA', H - 1.15, 0.95, 0.26, fid, { carrierMat: matBlackGran, plaque: true, vOff: 0.85 });

      /* Sloped emerald front lawn behind stone retaining wall + flagpole + granite arrival court */
      const fcD = safeForecourtDepth(front, 13.0, 2.0);
      if (fcD >= 5.0) {
        gg.composeCommercialForecourt(front.fMidOut, {
          len: front.l + 4.0, depth: fcD, pedDepth: 3.4, parkingBays: false, bollards: true, planters: false, fid,
        });
        const lO = Math.min(fcD - 2.0, 8.2);
        LMK.put(matRoughStone,  box(front.fMidOut, -front.l * 0.24, lO, 0.0, front.l * 0.40, 0.55, 3.4), fid);
        LMK.put(gg.matLawnTurf, box(front.fMidOut, -front.l * 0.24, lO, 0.52, front.l * 0.37, 0.24, 3.0), fid);
        LMK.put(matHedgeGreen,  box(front.fMidOut,  front.l * 0.28, lO, 0.08, front.l * 0.34, 0.78, 1.3), fid);
        putFlagpole(...front.fMidOut.P(-front.l * 0.22, lO - 0.6), 11.5, fid);
      }
    }
    /* 3) Fifth-facade closed parapet + rooftop garden terrace + slatted timber pergola + offset MEP yard */
    emitParapet(ring, H, 0.95, matWarmStone, fid);
    composeFifthFacadeRoof(ring, H, fid, { kind: 'terrace_pergola', mepH: 2.8, offsetSign: -1 });
    registerSightline(cx, cz, 12.0);
  });

  /* 4B) w1572369586 — GRIYA SINTA BUILDING (6F warm beige precast concrete & recessed bronze glazing, `zoneB_sat.png`!) */
  addDet('w1572369586', ({ fid, ring, cx, cz }) => {
    const H = 23.0;
    const front = pickBestEdge(ring, cx, cz, N_FACE_DX, N_FACE_DZ, 5.5);
    emitPlinth(ring, 0.55, matAndesite, fid);
    emitRecessedWall(ring, cx, cz, 0.55, H - 0.7, {
      matWall: matBeigePre, matGlass: matDarkSmkGls, matSpandrel: matWarmStone,
      floorH: 3.4, recess: 0.55, bayW: 3.6, pierW: 0.44,
    }, fid);
    emitParapet(ring, H, 0.85, matBeigePre, fid);
    composeFifthFacadeRoof(ring, H, fid, { kind: 'solar_farm', mepH: 2.3, offsetSign: -1 });
    if (front) {
      emitCanopy(front.fMidOut, { width: Math.min(11.0, front.l * 0.48), depth: 3.4, ySoffit: 3.9, fasciaH: 0.52, matFascia: matCharcAcp, matCol: matGalvSteel }, fid, front);
      mountFascia3D(front, mat3DWht, 'GRIYA SINTA', H - 1.1, 0.84, 0.22, fid, { carrierMat: matCharcAcp, plaque: true });
      const fcD = safeForecourtDepth(front, 11.0, 2.0);
      emitBrcForecourt(front, fcD, fid, { cars: 3, motos: 4, fence: false });
    }
  });

  /* 4C) HERO: w498169279 — CERMATI.COM / INDODANA FINANCE (No. 38, 1:1 `zoneB_cermati_wisma_gsv.png`!) */
  addDet('w498169279', ({ fid, ring, cx, cz }) => {
    const H = 16.0;
    const front = pickBestEdge(ring, cx, cz, S_FACE_DX, S_FACE_DZ, 6.0);
    emitPlinth(ring, 0.55, matAndesite, fid);
    /* Deeply recessed dark ribbon glazing + alternating light-silver horizontal ACP spandrel bands on ALL 4 sides */
    emitRecessedWall(ring, cx, cz, 0.55, H - 0.6, {
      matWall: matSilverAcp, matGlass: matDarkSmkGls, matSpandrel: matSilverAcp, matTrim: matCoolGreyAcp,
      floorH: 3.45, recess: 0.58, bayW: 3.6, pierW: 0.42, spandrelH: 1.08, openingMode: 'ribbon',
    }, fid);
    emitParapet(ring, H, 0.78, matSilverAcp, fid);
    composeFifthFacadeRoof(ring, H, fid, { kind: 'solar_farm', mepH: 2.0, offsetSign: 1 });
    if (front) {
      /* Signature stepped asymmetric raised parapet wall on front + bold 3D cyan-blue "CERMATI" letters! */
      LMK.put(matSilverAcp, box(front.fMidOut, -front.l * 0.12, 0.12, H + 0.4, front.l * 0.62, 1.95, 0.36), fid);
      LMK.put(matCoolGreyAcp, box(front.fMidOut, front.l * 0.24, 0.12, H + 0.4, front.l * 0.32, 0.95, 0.36), fid);
      mountFascia3D(front, mat3DNvy, 'CERMATI', H + 1.15, 0.92, 0.24, fid, { uOff: -front.l * 0.12, vOff: 0.36 });
      /* Flat cantilevered white entry canopy + vertical green-white Indodana blade sign */
      emitCanopy(front.fMidOut, { width: Math.min(11.5, front.l * 0.48), depth: 3.2, ySoffit: 3.6, fasciaH: 0.48, matFascia: matWhiteClean, matCol: matDarkMull }, fid, front);
      LMK.put(matSpkluGrn, box(front.fMidOut, -front.l * 0.28, 2.2, 5.2, 2.8, 0.72, 0.14), fid);
      const fcD = safeForecourtDepth(front, 10.5, 1.9);
      emitBrcForecourt(front, fcD, fid, { cars: 3, motos: 4, fenceMat: matCreamPlast });
    }
  });

  /* 4D) HERO: w156915071 — WISMA LAMPUNG (No. 40, 6F cream-beige + terracotta fins + arched crown + comms mast!) */
  addDet('w156915071', ({ fid, ring, cx, cz }) => {
    const H = 24.5;
    const front = pickBestEdge(ring, cx, cz, S_FACE_DX, S_FACE_DZ, 5.5);
    emitPlinth(ring, 0.60, matAndesite, fid);
    emitRecessedWall(ring, cx, cz, 0.60, H - 0.8, {
      matWall: matCreamPlast, matGlass: matSkyGlass, matSpandrel: matBeigePre,
      floorH: 3.55, recess: 0.55, bayW: 3.4, pierW: 0.42,
    }, fid);
    /* Vertical terracotta-red architectural accent pilasters on front & side corners (`zoneB_cermati_wisma_gsv.png`!) */
    if (front) {
      for (const su of [-front.l * 0.44, -front.l * 0.16, front.l * 0.16, front.l * 0.44]) {
        LMK.put(matLampungRed, box(front.fMidOut, su, 0.18, 0.60, 0.52, H - 0.60, 0.44), fid);
      }
      /* Signature curved/stepped arched crown pediment */
      LMK.put(matLampungRed, box(front.fMidOut, 0, 0.16, H + 0.45, front.l * 0.72, 1.25, 0.36), fid);
      LMK.put(matCreamPlast, box(front.fMidOut, 0, 0.16, H + 1.70, front.l * 0.46, 1.10, 0.36), fid);
      LMK.put(matLampungRed, box(front.fMidOut, 0, 0.16, H + 2.80, front.l * 0.24, 0.55, 0.38), fid);
      mountFascia3D(front, mat3DWht, 'WISMA LAMPUNG', H - 1.15, 0.78, 0.20, fid, { carrierMat: matLampungRed, plaque: true });
      emitCanopy(front.fMidOut, { width: Math.min(10.5, front.l * 0.52), depth: 3.6, ySoffit: 3.85, fasciaH: 0.54, matFascia: matLampungRed, matCol: matCreamPlast }, fid, front);
      const fcD = safeForecourtDepth(front, 11.5, 2.0);
      if (fcD >= 4.5) {
        gg.composeCommercialForecourt(front.fMidOut, { len: front.l + 1.5, depth: fcD, pedDepth: 3.0, parkingBays: true, bollards: true, planters: true, fid });
        putFlagpole(...front.fMidOut.P(front.l * 0.30, Math.min(fcD - 1.6, 5.5)), 10.5, fid);
        for (const cu of [-front.l * 0.28, -front.l * 0.08, front.l * 0.14]) {
          putCar(...front.fMidOut.P(cu, Math.min(fcD - 2.3, 6.2)), front.fMidOut.a + Math.PI * 0.5, cu < 0 ? matCarBlk : matCarWht);
        }
      }
    }
    emitParapet(ring, H, 0.78, matCreamPlast, fid);
    composeFifthFacadeRoof(ring, H, fid, { kind: 'civic_mech', mepH: 2.3, offsetSign: -1 });
    /* Rooftop galvanized telecom lattice mast (`zoneB_cermati_wisma_gsv.png` top-left!) */
    LMK.put(matGalvSteel, cyl(cx, cz, H + 0.2, 11.5, 0.10, 0.34, 6), fid);
  });

  /* 4E) HOKBEN CORNER & SE MID-CORRIDOR COMMERCIAL/CULINARY BLOCKS
         All road-encroaching corners (`w498169320`, `w498169285`) are clipped cleanly back >= 2.35 m clear of Jl. Tomang Raya,
         all hip roofs are 100% closed (ZERO black roof holes!), and cramped rear procedural sheds (`w498169350..353`)
         are replaced by a clean paved rear service & parking courtyard with framed green planters! */
  const buildSeCommercialBlock = (cfg) => ({ fid, ring: rawRing, cx: rawCx, cz: rawCz }) => {
    const { ring, cx, cz } = clipRingClearOfRoads(rawRing, rawCx, rawCz, NORM_X, NORM_Z, 2.35);
    const H = cfg.H;
    const front = pickBestEdge(ring, cx, cz, S_FACE_DX, S_FACE_DZ, 4.0);
    emitPlinth(ring, 0.48, matAndesite, fid);
    emitRecessedWall(ring, cx, cz, 0.48, H - 0.5, {
      matWall: cfg.wall, matGlass: cfg.glass, matSpandrel: cfg.wall,
      floorH: 3.3, recess: 0.48, bayW: 3.2, pierW: 0.38,
    }, fid);
    if (cfg.hip) {
      emitClosedHipRoof(ring, H - 0.1, cfg.hip, cfg.wall, matDarkSlateRf, fid, { eaveOut: 0.62, rise: 2.65 });
    } else {
      emitParapet(ring, H, 0.78, cfg.acc, fid);
      composeFifthFacadeRoof(ring, H, fid, { kind: cfg.roofKind || 'civic_mech', mepH: 1.9 });
    }
    if (front) {
      emitCanopy(front.fMidOut, { width: Math.min(9.5, front.l * 0.58), depth: 2.4, ySoffit: 3.35, fasciaH: 0.44, matFascia: cfg.acc, matCol: matDarkMull }, fid, front);
      if (cfg.label) mountFascia3D(front, cfg.lMat, cfg.label, Math.min(H - 0.9, 6.2), 0.72, 0.18, fid, { carrierMat: cfg.acc, plaque: true });
      const fcD = safeForecourtDepth(front, 9.5, 1.9);
      emitBrcForecourt(front, fcD, fid, {
        cars: cfg.noFrontCars ? 0 : 2,
        motos: cfg.noFrontCars ? 0 : 3,
        asphalt: !!cfg.asphalt,
        fence: !!cfg.fence,
      });
    }
  };
  addDet('w498169320', buildSeCommercialBlock({ H: 9.8,  wall: matCreamPlast, acc: matBetawiYel,   glass: matWarmLobby,  hip: matDarkBrownRf, label: 'HOKBEN', lMat: mat3DRed, noFrontCars: true }));
  addDet('w498169340', buildSeCommercialBlock({ H: 12.6, wall: matWarmStone,  acc: matCharcAcp,    glass: matDarkSmkGls, hip: matTerra, noFrontCars: true }));
  addDet('w498169285', buildSeCommercialBlock({ H: 9.2,  wall: matBeigePre,   acc: matDarkBrownRf, glass: matWarmLobby,  hip: matTerra, noFrontCars: true }));
  addDet('w498169303', buildSeCommercialBlock({ H: 10.2, wall: matCreamPlast, acc: matCermatiBlu,  glass: matSkyGlass,   hip: matDarkBrownRf, noFrontCars: true }));
  addDet('w498213817', buildSeCommercialBlock({ H: 12.2, wall: matCharcAcp,   acc: matSpkluGrn,    glass: matDarkSmkGls, label: 'FTL GYM', lMat: mat3DWht, roofKind: 'solar_farm' }));
  addDet('w498213896', buildSeCommercialBlock({ H: 8.6,  wall: matCreamPlast, acc: matTerra,       glass: matWarmLobby,  hip: matDarkBrownRf }));
  addDet('w498171287', buildSeCommercialBlock({ H: 9.4,  wall: matWhiteClean, acc: matCermatiBlu,  glass: matWarmLobby,  hip: matDarkSlateRf, label: 'MIE GACOAN', lMat: mat3DWht, asphalt: true }));
  addDet('w498172537', buildSeCommercialBlock({ H: 14.2, wall: matWarmStone,  acc: matCharcAcp,    glass: matSkyGlass,   roofKind: 'atrium_skylight', fence: true }));

  /* Replace the 5 cluttered random rear sheds behind Halte Tomang Raya SE corner with a neat curbed parking & garden courtyard! */
  const buildCleanRearCourtyard = (withPark = false) => ({ fid, ring, cx, cz }) => {
    LMK.put(gg.matPavingBlock, ext([offsetRing(ring, 0.8)], -0.18, 0.085), fid);
    const fC = frame(cx, cz, CORR_ANG);
    LMK.put(gg.matGraniteCurb, box(fC, 0, -2.6, -0.14, 5.4, 0.34, 1.4), fid);
    LMK.put(gg.matLawnTurf,    box(fC, 0, -2.6,  0.16, 4.8, 0.12, 1.0), fid);
    LMK.put(matHedgeGreen,     box(fC, 0, -2.6,  0.28, 4.2, 0.56, 0.72), fid);
    if (withPark) {
      putCar(...fC.P(-1.4, 1.2), CORR_ANG, matCarSilv, true);
      putMoto(...fC.P(2.0, 0.8), CORR_ANG + Math.PI * 0.5, matCarBlk, true);
      putMoto(...fC.P(2.0, 1.9), CORR_ANG + Math.PI * 0.5, matCimbRed, true);
    }
  };
  addDet('w498169350', buildCleanRearCourtyard(true));
  addDet('w498169348', buildCleanRearCourtyard(false));
  addDet('w498169349', buildCleanRearCourtyard(true));
  addDet('w498169351', buildCleanRearCourtyard(true));
  addDet('w498169353', buildCleanRearCourtyard(false));

  /* =========================================================================
     5) ZONE C — NW COMMERCIAL & OFFICE SEQUENCE (`w156926490` -> `w521437829`)
        AND SE LANDMARK SEQUENCE (`CIMB NIAGA`, `GEDUNG DARMAWAN`, `BATIK SEMAR`)
     ========================================================================= */

  /* 5A) NW SW-of-BP Commercial Blocks: Indomaret Fresh No. 41 (`w156926490`) & Tomang 43 Office (`w521437861`) */
  const buildNwMidOffice = (H, wallM, accM, glsM, rKind) => ({ fid, ring, cx, cz }) => {
    const front = pickBestEdge(ring, cx, cz, N_FACE_DX, N_FACE_DZ, 5.0);
    emitPlinth(ring, 0.52, matAndesite, fid);
    emitRecessedWall(ring, cx, cz, 0.52, H - 0.6, {
      matWall: wallM, matGlass: glsM, matSpandrel: wallM,
      floorH: 3.4, recess: 0.52, bayW: 3.5, pierW: 0.40,
    }, fid);
    emitParapet(ring, H, 0.82, accM, fid);
    composeFifthFacadeRoof(ring, H, fid, { kind: rKind, mepH: 2.1, offsetSign: 1 });
    if (front) {
      emitCanopy(front.fMidOut, { width: Math.min(10.5, front.l * 0.56), depth: 2.9, ySoffit: 3.5, fasciaH: 0.48, matFascia: accM, matCol: matGalvSteel }, fid, front);
      const fcD = safeForecourtDepth(front, 10.5, 1.9);
      emitBrcForecourt(front, fcD, fid, { cars: 3, motos: 4, fence: false });
    }
  };
  addDet('w156926490', buildNwMidOffice(11.2, matWhiteClean,  matCermatiBlu, matWarmLobby, 'civic_mech'));
  addDet('w521437861', buildNwMidOffice(19.5, matCoolGreyAcp, matCharcAcp,   matSkyGlass,  'solar_farm'));

  /* 5B) HERO: w521437854 — MALAYSIA AIRLINES / PT SALVUS / PRIMA WIJAYA TOUR (1:1 `zoneC_malaysia_air_gsv.png`!) */
  addDet('w521437854', ({ fid, ring, cx, cz }) => {
    const H = 15.5;
    const front = pickBestEdge(ring, cx, cz, N_FACE_DX, N_FACE_DZ, 5.5);
    emitPlinth(ring, 0.55, matBlackGran, fid);
    /* Deeply recessed lobby + full-perimeter gridded teal-blue curtain wall on ALL 4 elevations! */
    emitRecessedWall(ring, cx, cz, 0.55, 3.8, {
      matWall: matCharcAcp, matGlass: matWarmLobby, matSpandrel: matCharcAcp,
      floorH: 3.25, recess: 0.64, bayW: 3.8, pierW: 0.50, spandrelH: 0.55, openingMode: 'framed',
    }, fid);
    emitRecessedWall(ring, cx, cz, 3.8, H - 0.4, {
      matWall: matCharcAcp, matGlass: matTealGlass, matSpandrel: matCharcAcp, matTrim: matCermatiBlu,
      floorH: 3.0, recess: 0.50, bayW: 2.8, pierW: 0.34, spandrelH: 0.62, openingMode: 'ribbon',
    }, fid);
    emitParapet(ring, H, 0.72, matCharcAcp, fid);
    composeFifthFacadeRoof(ring, H, fid, { kind: 'atrium_skylight', mepH: 1.9, offsetSign: -1 });
    if (front) {
      /* Sleek continuous blue-green gridded glass curtain wall framed by dark slate stepped side piers */
      const cwW = front.l * 0.80;
      LMK.put(matTealGlass, box(front.fMidOut, 0, 0.14, 3.8, cwW, H - 4.1, 0.55), fid);
      for (let k = -4; k <= 4; k++) {
        LMK.put(matCermatiBlu, box(front.fMidOut, k * (cwW / 8.2), 0.44, 3.8, 0.12, H - 4.1, 0.14), fid);
      }
      for (const fy of [6.8, 9.8, 12.8]) {
        LMK.put(matDarkMull, box(front.fMidOut, 0, 0.44, fy, cwW + 0.1, 0.16, 0.14), fid);
      }
      /* Bold charcoal-slate flanking side blade piers (`zoneC_malaysia_air_gsv.png` left/right!) */
      for (const su of [-front.l * 0.46, front.l * 0.46]) {
        LMK.put(matCharcAcp, box(front.fMidOut, su, 0.22, 0.55, front.l * 0.12, H + 0.15, 0.72), fid);
      }
      /* Rooftop galvanized steel vertical sign truss + 3D "MALAYSIA" crown lettering */
      for (let u = -cwW * 0.45; u <= cwW * 0.45; u += 1.9) {
        LMK.put(matGalvSteel, box(front.fMidOut, u, 0.25, H + 0.35, 0.10, 2.2, 0.12), fid);
      }
      LMK.put(matGalvSteel, box(front.fMidOut, 0, 0.25, H + 2.45, cwW * 0.92, 0.12, 0.14), fid);
      mountFascia3D(front, mat3DNvy, 'MALAYSIA', H - 1.15, 0.86, 0.22, fid, { vOff: 0.52 });
      /* Concrete cantilevered ground brow + BRC-fenced paved forecourt */
      LMK.put(matCoolGreyAcp, box(front.fMidOut, 0, 1.35, 3.45, front.l * 0.92, 0.42, 2.5), fid);
      const fcD = safeForecourtDepth(front, 11.0, 1.9);
      emitBrcForecourt(front, fcD, fid, { cars: 4, motos: 4, fence: true });
    }
  });

  /* 5C) KLINIK MEDIKA PRIME (`w521437849`), MID-BLOCK CREAM OFFICE (`w521437843`), & BANK DANAMON (`w521437842`) — 1:1 `zoneC_danamon_hotel_gsv.png`! */
  addDet('w521437849', ({ fid, ring, cx, cz }) => {
    const H = 13.8;
    const front = pickBestEdge(ring, cx, cz, N_FACE_DX, N_FACE_DZ, 4.5);
    emitPlinth(ring, 0.45, matAndesite, fid);
    emitRecessedWall(ring, cx, cz, 0.45, H - 0.5, {
      matWall: matWarmStone, matGlass: matDarkSmkGls, matSpandrel: matBeigePre,
      floorH: 3.25, recess: 0.48, bayW: 2.8, pierW: 0.42,
    }, fid);
    emitParapet(ring, H, 0.75, matWarmStone, fid);
    composeFifthFacadeRoof(ring, H, fid, { kind: 'garden_court', mepH: 1.8, offsetSign: 1 });
    if (front) {
      LMK.put(matCermatiBlu, box(front.fMidOut, 0, 0.22, 6.4, front.l * 0.86, 0.92, 0.22), fid);
      LMK.put(matCermatiBlu, box(front.fMidOut, 0, 0.42, 3.25, front.l * 0.90, 0.65, 0.72), fid);
      mountFascia3D(front, mat3DWht, 'MEDIKA PRIME', 6.85, 0.46, 0.14, fid, { vOff: 0.36 });
      const fcD = safeForecourtDepth(front, 10.5, 1.9);
      emitBrcForecourt(front, fcD, fid, { cars: 2, fence: true });
    }
  });

  addDet('w521437843', ({ fid, ring, cx, cz }) => {
    const H = 14.5;
    const front = pickBestEdge(ring, cx, cz, N_FACE_DX, N_FACE_DZ, 4.5);
    emitPlinth(ring, 0.48, matAndesite, fid);
    emitRecessedWall(ring, cx, cz, 0.48, H - 0.5, {
      matWall: matCreamPlast, matGlass: matDarkSmkGls, matSpandrel: matCreamPlast,
      floorH: 3.35, recess: 0.55, bayW: 3.0, pierW: 0.38,
    }, fid);
    emitParapet(ring, H, 0.88, matCreamPlast, fid);
    composeFifthFacadeRoof(ring, H, fid, { kind: 'civic_mech', mepH: 1.8, offsetSign: -1 });
    if (front) {
      const fcD = safeForecourtDepth(front, 10.5, 1.9);
      emitBrcForecourt(front, fcD, fid, { cars: 2, fence: true });
    }
  });

  addDet('w521437842', ({ fid, ring, cx, cz }) => {
    const H = 15.2;
    const front = pickBestEdge(ring, cx, cz, N_FACE_DX, N_FACE_DZ, 4.5);
    emitPlinth(ring, 0.50, matBlackGran, fid);
    /* Crisp bright-white ACP bank facade with recessed glazing on ALL 4 elevations (no solid blind outer wall!) */
    emitRecessedWall(ring, cx, cz, 0.50, H - 0.5, {
      matWall: matWhiteClean, matGlass: matDarkSmkGls, matSpandrel: matWhiteClean, matTrim: matSilverAcp,
      floorH: 3.55, recess: 0.54, bayW: 3.4, pierW: 0.48, spandrelH: 1.15, openingMode: 'framed',
    }, fid);
    emitParapet(ring, H, 0.80, matWhiteClean, fid);
    composeFifthFacadeRoof(ring, H, fid, { kind: 'garden_court', mepH: 1.9, offsetSign: -1 });
    if (front) {
      /* Danamon signature white brand fascia band (strictly around mid-level signage zone!) + amber stripe + 3D "DANAMON" */
      LMK.put(matWhiteClean,  box(front.fMidOut, 0, 0.22, 7.6, front.l * 0.94, 2.75, 0.32), fid);
      LMK.put(matDanamonAmb,  box(front.fMidOut, 0, 0.40, 9.8, front.l * 0.72, 0.52, 0.16), fid);
      mountFascia3D(front, mat3DRed, 'DANAMON', 8.5, 0.76, 0.22, fid, { vOff: 0.44 });
      emitCanopy(front.fMidOut, { width: Math.min(9.0, front.l * 0.56), depth: 2.8, ySoffit: 3.65, fasciaH: 0.45, matFascia: matCharcAcp, matCol: matGalvSteel }, fid, front);
      const fcD = safeForecourtDepth(front, 10.5, 1.9);
      emitBrcForecourt(front, fcD, fid, { cars: 2, motos: 3, fence: true });
    }
  });

  /* 5D) HERO: w521437836 — BUSINESS HOTEL TOMANG (8F post-renovation clean hospitality tower, 27.5 m!) */
  addDet('w521437836', ({ fid, ring, cx, cz }) => {
    const H = 27.5;
    const front = pickBestEdge(ring, cx, cz, N_FACE_DX, N_FACE_DZ, 5.5);
    emitPlinth(ring, 0.60, matBlackGran, fid);
    emitRecessedWall(ring, cx, cz, 0.60, H - 0.9, {
      matWall: matWhiteClean, matGlass: matSkyGlass, matSpandrel: matSilverAcp,
      floorH: 3.25, recess: 0.56, bayW: 3.2, pierW: 0.42,
    }, fid);
    emitParapet(ring, H, 0.92, matCharcAcp, fid);
    composeFifthFacadeRoof(ring, H, fid, { kind: 'terrace_pergola', mepH: 2.5, offsetSign: 1, loungers: true });
    if (front) {
      /* Prominent cantilevered double-height white arrival canopy + 3D "BUSINESS HOTEL" + flagpoles (`zoneC_danamon_hotel_gsv.png`!) */
      emitCanopy(front.fMidOut, { width: Math.min(13.5, front.l * 0.64), depth: 4.2, ySoffit: 4.35, fasciaH: 0.68, matFascia: matWhiteClean, matCol: matSilverAcp }, fid, front);
      mountFascia3D(front, mat3DRed, 'BUSINESS HOTEL', 5.25, 0.64, 0.18, fid, { vOff: 4.25 });
      const fcD = safeForecourtDepth(front, 11.5, 2.0);
      if (fcD >= 4.5) {
        gg.composeCommercialForecourt(front.fMidOut, { len: front.l + 1.5, depth: fcD, pedDepth: 3.2, parkingBays: true, bollards: true, planters: true, fid });
        putFlagpole(...front.fMidOut.P(-front.l * 0.34, Math.min(fcD - 1.5, 6.2)), 10.5, fid);
        for (const cu of [-front.l * 0.24, front.l * 0.20]) {
          putCar(...front.fMidOut.P(cu, Math.min(fcD - 2.3, 6.4)), front.fMidOut.a + Math.PI * 0.5, cu < 0 ? matCarWht : matCarBlk);
        }
      }
    }
  });

  /* 5E) HERO: w521437835 — RADEVA LAW OFFICE / GERAI TIKI (5F dramatic charcoal & bold vivid-orange stripe curtain wall, 1:1 `zoneC_danamon_hotel_gsv.png`!) */
  addDet('w521437835', ({ fid, ring, cx, cz }) => {
    const H = 17.8;
    const front = pickBestEdge(ring, cx, cz, N_FACE_DX, N_FACE_DZ, 5.5);
    emitPlinth(ring, 0.55, matBlackGran, fid);
    /* Full-perimeter charcoal ACP & reflective sky-glass curtain wall on ALL 4 elevations! */
    emitRecessedWall(ring, cx, cz, 0.55, H - 0.5, {
      matWall: matCharcAcp, matGlass: matSkyGlass, matSpandrel: matCharcAcp, matTrim: matSilverAcp,
      floorH: 3.35, recess: 0.52, bayW: 3.2, pierW: 0.38, spandrelH: 0.78, openingMode: 'ribbon',
    }, fid);
    emitParapet(ring, H, 0.80, matCharcAcp, fid);
    /* Echo signature vivid-orange architectural stripe around the upper parapet trim so rear & side views cohere */
    LMK.put(matRadevaOrg, LK.hollowParapet(ring, H - 0.95, H - 0.42, 0.18, 0.52), fid);
    composeFifthFacadeRoof(ring, H, fid, { kind: 'garden_court', mepH: 2.0, offsetSign: 1 });
    if (front) {
      /* Bold gridded reflective curtain wall + signature vivid-orange vertical blade fin & top crown fascia */
      const glW = front.l * 0.78;
      LMK.put(matSkyGlass, box(front.fMidOut, front.l * 0.06, 0.14, 3.4, glW, H - 4.4, 0.56), fid);
      for (let fy = 3.4; fy <= H - 1.5; fy += 3.25) {
        LMK.put(matSilverAcp, box(front.fMidOut, front.l * 0.06, 0.44, fy, glW + 0.1, 0.32, 0.16), fid);
      }
      /* Signature vertical orange blade column + bold orange top projecting fascia (`zoneC_danamon_hotel_gsv.png` left!) */
      LMK.put(matRadevaOrg, box(front.fMidOut, -front.l * 0.34, 0.36, 0.55, 0.85, H - 0.55, 0.82), fid);
      LMK.put(matRadevaOrg, box(front.fMidOut, 0, 0.42, H - 1.15, front.l * 0.96, 0.95, 0.86), fid);
      LMK.put(matCharcAcp,  box(front.fMidOut, 0, 0.44, H - 0.20, front.l * 0.98, 0.72, 0.88), fid);
      const fcD = safeForecourtDepth(front, 11.0, 1.9);
      emitBrcForecourt(front, fcD, fid, { cars: 4, motos: 4, fence: true });
    }
  });

  /* 5F) w521437829 — WISMA LUMBINI (4F chamfered cream-stone office crowned by dark pyramidal hip roof, `step_108.png`!) */
  addDet('w521437829', ({ fid, ring, cx, cz }) => {
    const H = 15.2;
    const front = pickBestEdge(ring, cx, cz, N_FACE_DX, N_FACE_DZ, 5.0);
    emitPlinth(ring, 0.55, matAndesite, fid);
    emitRecessedWall(ring, cx, cz, 0.55, H - 0.3, {
      matWall: matBeigePre, matGlass: matDarkSmkGls, matSpandrel: matWarmStone,
      floorH: 3.45, recess: 0.52, bayW: 3.4, pierW: 0.42,
    }, fid);
    emitClosedHipRoof(ring, H - 0.1, matDarkSlateRf, matBeigePre, matCharcAcp, fid, { eaveOut: 0.72, rise: 3.8 });
    if (front) {
      emitCanopy(front.fMidOut, { width: Math.min(10.0, front.l * 0.52), depth: 3.4, ySoffit: 3.8, fasciaH: 0.52, matFascia: matCharcAcp, matCol: matBeigePre }, fid, front);
      mountFascia3D(front, mat3DGld, 'WISMA LUMBINI', H - 1.15, 0.72, 0.18, fid, { carrierMat: matCharcAcp, plaque: true });
      const fcD = safeForecourtDepth(front, 11.0, 2.0);
      emitBrcForecourt(front, fcD, fid, { cars: 3, motos: 4, fence: false });
    }
  });

  /* 5G) HERO: w497108859 — CIMB NIAGA TOMANG RAYA (8F curved light-grey ACP & blue glass tower + crimson canopy + Betawi bus shelter, 1:1 `zoneC_cimb_darmawan_gsv.png`!) */
  addDet('w497108859', ({ fid, ring, cx, cz }) => {
    const H = 28.0;
    const front = pickBestEdge(ring, cx, cz, S_FACE_DX, S_FACE_DZ, 6.0);
    emitPlinth(ring, 0.62, matBlackGran, fid);
    LMK.put(matDarkSmkGls, ext([safeInset(ring, 0.90)], 0.62, 4.6), fid);
    emitRecessedWall(ring, cx, cz, 4.6, H - 0.8, {
      matWall: matSilverAcp, matGlass: matDeepBlueGls, matSpandrel: matSilverAcp,
      floorH: 3.25, recess: 0.56, bayW: 3.6, pierW: 0.56,
    }, fid);
    emitParapet(ring, H, 0.92, matSilverAcp, fid);
    composeFifthFacadeRoof(ring, H, fid, { kind: 'terrace_pergola', mepH: 2.5, offsetSign: -1 });
    if (front) {
      /* Gently projecting faceted curved central glass & silver ACP bow (`zoneC_cimb_darmawan_gsv.png` right!) */
      const bowW = front.l * 0.42;
      LMK.put(matSilverAcp,   box(front.fMidOut, 0, 0.45, 4.6, bowW + 0.8, H - 4.4, 1.15), fid);
      for (let fy = 5.4; fy <= H - 2.2; fy += 3.25) {
        LMK.put(matDeepBlueGls, box(front.fMidOut, 0, 0.98, fy, bowW - 0.5, 1.95, 0.26), fid);
      }
      /* Bold crimson-red cantilevered CIMB NIAGA entrance canopy + 3D white letters */
      emitCanopy(front.fMidOut, { width: Math.min(12.0, front.l * 0.54), depth: 3.8, ySoffit: 4.15, fasciaH: 0.88, matFascia: matCimbRed, matCol: matBlackGran }, fid, front);
      mountFascia3D(front, mat3DWht, 'CIMB NIAGA', 4.60, 0.56, 0.16, fid, { vOff: 3.92 });
      const fcD = safeForecourtDepth(front, 11.5, 2.0);
      if (fcD >= 4.5) {
        gg.composeCommercialForecourt(front.fMidOut, { len: front.l + 1.5, depth: fcD, pedDepth: 3.2, parkingBays: true, bollards: true, planters: true, fid });
        for (const cu of [-front.l * 0.30, -front.l * 0.12]) {
          putCar(...front.fMidOut.P(cu, Math.min(fcD - 2.3, 6.2)), front.fMidOut.a + Math.PI * 0.5, cu < -4 ? matCarSilv : matCarWht);
        }
        /* Traditional yellow-and-black Betawi-trimmed bus shelter on the front sidewalk (`zoneC_cimb_darmawan_gsv.png`!) */
        const shO = Math.min(fcD - 0.5, 8.8);
        LMK.put(matBetawiYel, box(front.fMidOut, front.l * 0.34, shO, 2.55, 4.8, 0.32, 1.85), fid);
        LMK.put(matCharcAcp,  box(front.fMidOut, front.l * 0.34, shO, 2.87, 5.1, 0.24, 2.15), fid);
        for (const su of [-2.0, 2.0]) {
          LMK.put(matBetawiYel, box(front.fMidOut, front.l * 0.34 + su, shO - 0.65, 0.0, 0.18, 2.58, 0.18), fid);
        }
        LMK.put(matBetawiYel, box(front.fMidOut, front.l * 0.34, shO - 0.55, 0.45, 3.8, 0.10, 0.45), fid);
      }
    }
    registerSightline(cx, cz, 11.0);
  });

  /* 5H) HERO: w121716541 — GEDUNG DARMAWAN / PT ARIANTO DARMAWAN (3F tan-beige gridded concrete & bronze glass, 1:1 `zoneC_cimb_darmawan_gsv.png`!) */
  addDet('w121716541', ({ fid, ring, cx, cz }) => {
    const H = 12.6;
    const front = pickBestEdge(ring, cx, cz, S_FACE_DX, S_FACE_DZ, 5.5);
    emitPlinth(ring, 0.50, matAndesite, fid);
    emitRecessedWall(ring, cx, cz, 0.50, H - 0.6, {
      matWall: matBeigePre, matGlass: matDarkSmkGls, matSpandrel: matWarmStone,
      floorH: 3.65, recess: 0.56, bayW: 3.1, pierW: 0.40,
    }, fid);
    /* Crisp projecting concrete cornice slab + closed parapet + spaceframe atrium skylight */
    LMK.put(matBeigePre, LK.hollowParapet(ring, H - 0.6, H - 0.1, 0.45, 0.90), fid);
    emitParapet(ring, H, 0.82, matBeigePre, fid);
    composeFifthFacadeRoof(ring, H, fid, { kind: 'atrium_skylight', mepH: 1.9, offsetSign: 1 });
    if (front) {
      mountFascia3D(front, mat3DNvy, 'DARMAWAN', H - 0.95, 0.66, 0.16, fid, { vOff: 0.26 });
      const fcD = safeForecourtDepth(front, 11.0, 2.0);
      emitBrcForecourt(front, fcD, fid, { cars: 3, motos: 4, fenceMat: matCharcAcp });
    }
  });

  /* 5I) HERO: w121716556 — GEDUNG BATIK SEMAR / KEMBANG TANDJOENG / VILO GELATO (No. 54, 1:1 `zoneC_cimb_darmawan_gsv.png`!) */
  addDet('w121716556', ({ fid, ring, cx, cz }) => {
    const H = 10.6;
    const front = pickBestEdge(ring, cx, cz, S_FACE_DX, S_FACE_DZ, 5.0);
    emitPlinth(ring, 0.52, matAndesite, fid);
    emitRecessedWall(ring, cx, cz, 0.52, H - 0.2, {
      matWall: matCreamPlast, matGlass: matWarmLobby, matSpandrel: matBeigePre,
      floorH: 3.4, recess: 0.52, bayW: 3.4, pierW: 0.44,
    }, fid);
    /* Traditional overhanging two-tier terracotta Javanese hip roof (closed tile deck, ZERO dark center hole!) */
    emitClosedHipRoof(ring, H - 0.15, matTerra, matCreamPlast, matDarkBrownRf, fid, {
      eaveOut: 0.95, ridgeInset: 2.4, rise: 3.4, tiered: true,
    });
    if (front) {
      emitCanopy(front.fMidOut, { width: Math.min(10.5, front.l * 0.54), depth: 3.2, ySoffit: 3.6, fasciaH: 0.48, matFascia: matDarkBrownRf, matCol: matCreamPlast }, fid, front);
      const fcD = safeForecourtDepth(front, 11.0, 2.0);
      if (fcD >= 4.2) {
        LMK.put(gg.matPavingBlock, box(front.fMidOut, 0, fcD * 0.5, -0.18, front.l + 1.5, 0.275, fcD), fid);
        LMK.put(gg.matLawnTurf,    box(front.fMidOut, -front.l * 0.28, fcD - 2.0, -0.14, front.l * 0.36, 0.30, 3.0), fid);
        /* Iconic black wrought-iron heritage fence topped with white spherical lamp finials (`zoneC_cimb_darmawan_gsv.png`!) */
        for (let u = -front.l * 0.48; u <= front.l * 0.48; u += 3.2) {
          if (Math.abs(u - front.l * 0.18) < 2.8) continue;
          LMK.put(matBlackGran, box(front.fMidOut, u, fcD - 0.35, -0.14, 0.34, 2.19, 0.34), fid);
          const [lx, lz] = front.fMidOut.P(u, fcD - 0.35);
          LMK.put(lbGlow, new THREE.SphereGeometry(0.24, 8, 6).translate(lx, 2.28, lz).toNonIndexed(), fid);
        }
        LMK.put(matBlackGran, box(front.fMidOut, -front.l * 0.16, fcD - 0.35, 0.20, front.l * 0.62, 1.75, 0.12), fid);
        putCar(...front.fMidOut.P(front.l * 0.22, Math.min(fcD - 2.4, 4.4)), front.fMidOut.a + Math.PI * 0.5, matCarBlk);
      }
    }
  });

  /* 5J) Remaining SE Commercial Row bridging Darmawan -> Batik Semar -> Trinity/EZ Padel (road-clipped!) */
  const buildSeEndRow = (H, wallM, accM, rKind, rSign) => ({ fid, ring: rawRing, cx: rawCx, cz: rawCz }) => {
    const { ring, cx, cz } = clipRingClearOfRoads(rawRing, rawCx, rawCz, NORM_X, NORM_Z, 2.35);
    const front = pickBestEdge(ring, cx, cz, S_FACE_DX, S_FACE_DZ, 4.0);
    emitPlinth(ring, 0.45, matAndesite, fid);
    emitRecessedWall(ring, cx, cz, 0.45, H - 0.5, {
      matWall: wallM, matGlass: matDarkSmkGls, matSpandrel: wallM,
      floorH: 3.35, recess: 0.48, bayW: 3.2, pierW: 0.38,
    }, fid);
    emitParapet(ring, H, 0.72, accM, fid);
    composeFifthFacadeRoof(ring, H, fid, { kind: rKind, mepH: 1.8, offsetSign: rSign });
    if (front) {
      emitCanopy(front.fMidOut, { width: Math.min(8.5, front.l * 0.56), depth: 2.5, ySoffit: 3.35, fasciaH: 0.42, matFascia: accM, matCol: matDarkMull }, fid, front);
      const fcD = safeForecourtDepth(front, 9.0, 1.9);
      emitBrcForecourt(front, fcD, fid, { cars: 2, motos: 3, fence: false });
    }
  };
  addDet('w498171299', buildSeEndRow(13.5, matWarmStone,  matCharcAcp,    'solar_farm',   -1));
  addDet('w498171300', buildSeEndRow(10.5, matCreamPlast, matCermatiBlu,  'garden_court',  1));
  addDet('w498172406', buildSeEndRow(10.8, matBeigePre,   matDarkBrownRf, 'civic_mech',   -1));
  addDet('w498172407', buildSeEndRow(11.4, matWhiteClean, matCharcAcp,    'solar_farm',    1));

  /* =========================================================================
     6) CONTINUOUS JL. TOMANG RAYA MID-CORRIDOR STREETSCAPE (`s = 540 .. 905 m`)
        Sidewalks, Kanstin Curbs, Drain Grates, Green Bike Lane, Central Median
        Planters + White Median Fence + Double-Urn Flower Pots + Streetlamps +
        Biodiverse Compact Urban Tropical Street Canopy Trees!
     ========================================================================= */
  {
    const northVergePts = [];
    const southVergePts = [];
    const medianPts = [];

    for (let s = 544; s <= 904; s += 16) {
      let minP = 1e9, maxP = -1e9;
      for (const rd of zRoads) {
        const rn = rd.r?.n || '';
        if (!/Tomang Raya|Busway/.test(rn)) continue;
        const pts = rd.pl.p, hw = (rd.r.w || 6) * 0.5;
        for (let k = 0; k < pts.length - 1; k++) {
          const p0 = pts[k], p1 = pts[k + 1];
          const s0 = (p0[0] - AXIS_X) * TANG_X + (p0[1] - AXIS_Z) * TANG_Z;
          const s1 = (p1[0] - AXIS_X) * TANG_X + (p1[1] - AXIS_Z) * TANG_Z;
          if ((s0 <= s && s1 >= s) || (s1 <= s && s0 >= s)) {
            const t = Math.abs(s1 - s0) < 1e-3 ? 0.5 : (s - s0) / (s1 - s0);
            const px = p0[0] + (p1[0] - p0[0]) * t, pz = p0[1] + (p1[1] - p0[1]) * t;
            const p = (px - AXIS_X) * NORM_X + (pz - AXIS_Z) * NORM_Z;
            if (p - hw < minP) minP = p - hw;
            if (p + hw > maxP) maxP = p + hw;
          }
        }
      }
      if (minP < 1e8 && maxP > -1e8) {
        const pN = minP - 3.4;
        const pS = maxP + 3.4;
        const pMid = (minP + maxP) * 0.5;
        northVergePts.push([AXIS_X + TANG_X * s + NORM_X * pN, AXIS_Z + TANG_Z * s + NORM_Z * pN]);
        southVergePts.push([AXIS_X + TANG_X * s + NORM_X * pS, AXIS_Z + TANG_Z * s + NORM_Z * pS]);
        if (maxP - minP >= 21.0) {
          medianPts.push([AXIS_X + TANG_X * s + NORM_X * pMid, AXIS_Z + TANG_Z * s + NORM_Z * pMid]);
        }
      }
    }

    const isBlocked = (x, z, isTree = false) => {
      if (distToAnyRoad(x, z) < (isTree ? 2.05 : 1.75) || isInsideAnyBuilding(x, z, isTree ? 3.5 : 2.0)) return true;
      if (isTree) {
        for (let h = 0; h < heroSightlines.length; h++) {
          const [hx, hz, hr] = heroSightlines[h];
          if ((x - hx) * (x - hx) + (z - hz) * (z - hz) < hr * hr) return true;
        }
      }
      return false;
    };

    gg.composeRoadsideVerge(northVergePts, {
      segStep: 6.8, sidewalkW: 2.7, plantW: 2.2, y0: 0.03, flip: true,
      curbStyle: 'bw', trees: false, flowers: true,
      isBlocked: (x, z) => isBlocked(x, z, false),
    });
    gg.composeRoadsideVerge(southVergePts, {
      segStep: 6.8, sidewalkW: 2.7, plantW: 2.2, y0: 0.03, flip: false,
      curbStyle: 'bw', trees: false, flowers: true,
      isBlocked: (x, z) => isBlocked(x, z, false),
    });

    /* DKI Jakarta Green Bike-Lane Edge Strip + Single-Arm Boulevard Streetlamps + Contextual Street Props (`s = 544..904 m`) */
    const propCycle = ['trash_bin', 'bench', 'hydrant', 'pln_box', 'street_sign'];
    for (const [pts, sideSign] of [[northVergePts, 1], [southVergePts, -1]]) {
      for (let i = 0; i < pts.length - 1; i++) {
        const [x0, z0] = pts[i], [x1, z1] = pts[i + 1];
        const mx = (x0 + x1) * 0.5, mz = (z0 + z1) * 0.5;
        const len = Math.hypot(x1 - x0, z1 - z0);
        if (len < 2.0) continue;
        const ang = Math.atan2(z1 - z0, x1 - x0);
        const fSeg = frame(mx, mz, ang);
        /* Green painted bike lane strictly at outer sidewalk shoulder (NEVER crossing side streets, ZERO Z-fighting!) */
        const [bx, bz] = fSeg.P(0, sideSign * 2.15);
        if (distToAnyRoad(bx, bz, false) > 0.45) {
          LMK.put(matBikeGreen, box(fSeg, 0, sideSign * 2.15, 0.135, len * 0.92, 0.015, 1.05), -1);
        }
        /* Boulevard streetlight every ~32 m */
        if (i % 2 === 0 && !isBlocked(mx, mz, false)) {
          const [lx, lz] = fSeg.P(0, -sideSign * 0.45);
          LMK.put(matWhiteClean, cyl(lx, lz, -0.12, 8.82, 0.08, 0.13, 8), -1);
          LMK.put(matWhiteClean, box(fSeg, 0, sideSign * 0.55, 8.65, 0.10, 0.10, 2.2), -1);
          LMK.put(lbGlow,        box(fSeg, 0, sideSign * 1.45, 8.58, 0.44, 0.12, 0.72), -1);
        }
        /* Contextual Jakarta urban streetscape props (bins, hydrants, benches, PLN boxes, street-name signs) */
        if (i % 2 === 1) {
          const [pxP, pzP] = fSeg.P(0, -sideSign * 0.95);
          putStreetProp(pxP, pzP, ang + (sideSign > 0 ? 0 : Math.PI), propCycle[(i + (sideSign > 0 ? 0 : 2)) % propCycle.length]);
        }
      }
    }

    /* Central Median Architecture (`zoneC_cimb_darmawan_gsv.png`): raised brick-and-kanstin islands, sculpted double-urn planters,
       twin-arm white median streetlights, & shade trees strictly outside carriageway lanes! */
    ctx.state.EXTRA_TREES = ctx.state.EXTRA_TREES || [];
    for (let i = 0; i < medianPts.length; i++) {
      const [mx, mz] = medianPts[i];
      if (distToAnyRoad(mx, mz) < 0.75) continue;
      const fM = frame(mx, mz, CORR_ANG);
      /* Sculpted double-urn concrete planter with pink Bougainvillea (`zoneC_cimb_darmawan_gsv.png` foreground!) */
      if (i % 2 === 0) {
        LMK.put(matAndesite,   cyl(mx, mz, 0.0, 0.32, 0.44, 0.52, 8), -1);
        LMK.put(matCoolGreyAcp,cyl(mx, mz, 0.32, 0.76, 0.62, 0.46, 10), -1);
        LMK.put(matHedgeGreen, box(fM, 0, 0, 1.05, 1.08, 0.45, 0.92), -1);
        LMK.put(matFlowerPink, box(fM, 0.18, 0.10, 1.38, 0.65, 0.28, 0.56), -1);
      } else {
        /* Twin-arm white Jakarta median streetlight (`zoneC_cimb_darmawan_gsv.png`!) */
        LMK.put(matWhiteClean, cyl(mx, mz, -0.10, 9.6, 0.09, 0.15, 8), -1);
        LMK.put(matWhiteClean, box(fM, 0, 0, 9.45, 0.12, 0.12, 3.8), -1);
        for (const sv of [-1.75, 1.75]) LMK.put(lbGlow, box(fM, 0, sv, 9.38, 0.44, 0.12, 0.68), -1);
      }
      if (i % 3 === 1 && distToAnyRoad(mx, mz) >= 1.25) {
        ctx.state.EXTRA_TREES.push([mx, mz, 11, 0.72, 0.68, 2]);
      }
    }

    /* Biodiverse compact urban corridor canopy trees along BOTH sidewalks (`s = 544..904 m`) */
    const vergeSp = [11, 2, 4, 3, 11, 13, 2, 15];
    const vergeSc = [0.68, 0.78, 0.66, 0.82, 0.66, 0.68, 0.76, 0.84];
    let vti = 0;
    for (const [pts, sideSign] of [[northVergePts, -1], [southVergePts, 1]]) {
      for (let i = 0; i < pts.length; i++) {
        const [vx, vz] = pts[i];
        const tx = vx + NORM_X * sideSign * 0.85, tz = vz + NORM_Z * sideSign * 0.85;
        if (!isBlocked(tx, tz, true)) {
          const idx = (vti++) % vergeSp.length;
          ctx.state.EXTRA_TREES.push([tx, tz, vergeSp[idx], vergeSc[idx], 0.65, 2]);
        }
      }
    }
  }
}
