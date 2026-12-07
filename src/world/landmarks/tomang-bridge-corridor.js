import * as THREE from 'three';
import { mk3DChannelMat, put3DText } from './text-3d.js';
import { mkOfficialLogoMat, mountLogoFlushOnRing } from './official-logos.js';
import { createGroundGrammar } from './ground-grammar.js';
import {
  putMiteredBasePlinth,
  putMiteredParapetCrown,
  putRecessedFacadeRing,
  putTectonicColumn,
  putTectonicCanopy,
  putProfiledHipRoof,
  buildLouveredMepYard,
} from './tectonic-grammar.js';

/**
 * Photo-Verified Bespoke Architectural & Urban Landscape Reconstruction:
 * JL. TOMANG RAYA BRIDGE CORRIDOR (No. 57 CTP Line -> SPBU 31.114.05 -> Panorama JTB ->
 * Otopia -> J Trust Bank -> No. 71 Blue Box Yard -> Kolong Jembatan -> Banjir Kanal Barat)
 * + South Side (Trinity School -> EZ Padel -> BCA -> Ruko 66-68 -> KDK/Cosa -> SPX Express)
 * + Taman Rawa Kepa Neat Roadside Border Hedges, Green Metal Park Railings & Kanstin Curbs.
 *
 * Epistemic Classification Summary:
 * - VERIFIED (Apr 2025 / Jul 2024 Google Street View + Google Maps Satellite + OSM):
 *   * CTP Line Building (w521437828, No. 57): 4F 5-bay reflective blue-teal curtain wall,
 *     silver ACP piers, central stepped parapet crown with "CTP Line", dark-bronze inset hip roof,
 *     cantilevered flat entrance canopy, blue picket fence & blue corrugated SPBU side fence.
 *   * SPBU Pertamina COCO 31.114.05 (No. 59-61): Main red canopy oriented SE facing Jl. Tomang Raya,
 *     secondary east motorcycle red canopy, 2F rear white-red office, west corner fenced grass planter
 *     with blue-red conblock apron & tall Pertamina 31.114.05 totem, east Nitrogen kiosk & parking bay.
 *   * Panorama Building / Panorama JTB Head Office (w506372662, No. 63): 5F brutalist-modernist
 *     weathered light-grey precast concrete panels, 2F deeply recessed dark smoked-glass podium
 *     behind 4 vertical concrete blade piers & cantilevered brow slab, 3F recessed horizontal strip
 *     windows, curved dark barrel-vault entrance canopy over east stairs, open concrete rooftop
 *     portal frame, angled concrete monolith with 3D orange "PANORAMA" + red bird swoosh, ivy hedge wall.
 *   * OTOPIA Car Wash & Detailing + ATM Bank BRI (w506372656, No. 69): 1F dark-glazed lounge topped by
 *     tall royal-blue ribbed corrugated fascia, curved barrel-vault wash-bay canopy on west flank,
 *     black iron front fence & illuminated Bank BRI ATM hanging blade sign.
 *   * J Trust Bank KCP Jakarta Tomang (w506372644): 6F tower with dark-brown granite ground podium,
 *     raised entry steps, curved semicircular silver-white canopy, bright-blue "J TRUST BANK" sign,
 *     alternating cream-white spandrel bands & aqua-teal curtain wall, crowned by a pointed
 *     aqua-teal pyramidal hipped spire + white security gatehouse (w506372641).
 *   * Blue Box Parcel (No. 71, w974981748 + w974981747): Enclosed paved commercial yard (not bare grass!)
 *     with multi-colored herringbone sidewalk, maroon-red brick base wall + cream piers + welded wire
 *     mesh fence, rear 1F cream-maroon guard/office pavilion, service shed with bright-blue tarpaulin,
 *     parked vans/motorbikes, bollards, & mature NE corner Trembesi tree.
 *   * Kolong Jembatan Jl. Tomang Raya:
 *     - Polsubsektor Jati Pulo / Park Office (w156915162, 74 Jl. Tomang Raya): 1F warm terracotta-orange
 *       plastered building >= 6.8 m clear horizontally from bridge deck, green-trimmed hip roof,
 *       green metal park fence & pale-blue cylindrical plant pots.
 *     - Rumah Pompa Flyover Tomang (w518301889, Dinas SDA DKI): Directly under bridge deck where
 *       min ySoffit = 4.55..4.85 m -> hard-capped at yMax = 3.65 m (>= 0.90 m air gap, ZERO overlap!).
 *     - North Kolong Paved Parking Court under shade trees with blue "P" sign & guard booth.
 *   * Taman Rawa Kepa (w28931539): Neat continuous border hedges tucked behind dark-green vertical-picket
 *     metal park railings & black-and-white kanstin curbs hugging the park islands (zero scattered dots).
 *   * EZ Padel Tomang (No. 62): Curved barrel-vaulted light-silver steel sports arena roof over 2 blue
 *     padel courts with nets, glass back walls, wire mesh sides & clubhouse.
 *   * BCA KCP Tomang Raya (w497108756): Corporate blue-white facade + official BCA logo + tilted rooftop
 *     Solar PV arrays (verified on Google Maps Satellite).
 * - INFERRED (Satellite footprints + West Jakarta commercial/industrial typologies):
 *   * East Panorama Ruko Annex (w506372627), Ruko 66-68 (w498173885), Cosa/KDK (w121716547),
 *     Trinity International School (w497108813), SPX Express Tanah Abang 7 Hub (w498182054).
 */
export function initTomangBridgeCorridor(ctx) {
  const {
    LMK, PL, REC, ROADS, TEC, archGlassPBR, archSolidPBR, box, centroid, cyl, edges, ext,
    getB, lbGlow, matAndesite, matSolar, matTerra, matWhiteClean, mkCanvasPBR,
    patch, pts2, putArchSign, rep, scene, spbuBlu, spbuRed, spbuYel, stoneLM, toXZ,
    w1Bronze, w1Champ, w1Green, w1PO, w1SkyGlass, woodLM,
  } = ctx;
  const { frame, safeInset, offR, recessedBayGrid, tris } = ctx.LK;
  const { dominantWallAngle, safeRoofBox, roofAssembly, perimeterHipRoof, offsetRing, polyEdges } = TEC;
  const gg = createGroundGrammar(ctx);
  const addDet = (id, fn) => { const b = getB(id); if (b) fn(b); };

  /* Jl. Tomang Raya East-End Frontage Orientation (SW -> NE, tangent +0.854, -0.520) */
  const N_FACE_DX =  0.520, N_FACE_DZ =  0.854; // North buildings face SE toward frontage road
  const S_FACE_DX = -0.520, S_FACE_DZ = -0.854; // South buildings face NW toward frontage road
  const CORR_ANG  = Math.atan2(-0.520, 0.854);  // -0.5469 rad

  /* Register bespoke paved parcels to prevent auto-grass/parcel z-fighting */
  ctx.CUSTOM_STERILE_RECTS = ctx.CUSTOM_STERILE_RECTS || [];
  ctx.CUSTOM_STERILE_RECTS.push(
    [-2736, -2694, -1044, -1002], // CTP Line No. 57
    [-2704, -2656, -1066, -1012], // SPBU Pertamina 31.114.05 + east parking apron
    [-2664, -2596, -1106, -1048], // Panorama JTB Head Office No. 63
    [-2584, -2526, -1150, -1098], // J Trust Bank + Blue Box commercial yard No. 71
    [-2534, -2498, -1096, -1062], // North kolong paved parking court
    [-2628, -2590,  -984,  -948], // EZ Padel Tomang
    [-2560, -2516,  -994,  -948], // KDK / Cosa Building No. 70
  );

  /* =========================================================================
     0) SHARED DETERMINISTIC & SPATIAL CLEARANCE HELPERS (ZERO Math.random())
     ========================================================================= */
  const hDet = (a, b) => {
    const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };

  const outNormal = (e, cx, cz) => {
    const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
    let nx = e.n[0], nz = e.n[1];
    if ((mx - cx) * nx + (mz - cz) * nz < 0) { nx = -nx; nz = -nz; }
    return [nx, nz];
  };

  const pickBestEdge = (ring, cx, cz, targetDx, targetDz, minLen = 4.0) => {
    const es = edges(ring, minLen);
    if (!es.length) return null;
    const tl = Math.hypot(targetDx, targetDz) || 1;
    const tx = targetDx / tl, tz = targetDz / tl;
    let best = es[0], bestScore = -1e9;
    for (const e of es) {
      const [nx, nz] = outNormal(e, cx, cz);
      const score = (nx * tx + nz * tz) * 100 + e.l * 0.25;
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

  const zRoads = (ROADS || []).filter(rd => {
    const pts = rd.pl?.p;
    return pts && pts.some(p => p[0] > -2820 && p[0] < -2220 && p[1] > -1350 && p[1] < -840);
  });
  const distToAnyRoad = (x, z, ignoreElevated = false) => {
    let md = 1e9;
    for (const rd of zRoads) {
      if (ignoreElevated && (rd.r.bk === 'arch' || rd.r.bk === 'fly' || (rd.r.y || 0) >= 2.0)) continue;
      const pts = rd.pl.p, hw = (rd.r.w || 6) * 0.5;
      for (let i = 0; i < pts.length - 1; i++) {
        const ax = pts[i][0], az = pts[i][1], bx = pts[i + 1][0], bz = pts[i + 1][1];
        const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
        const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
        const d = Math.hypot(ax + dx * u - x, az + dz * u - z) - hw;
        if (d < md) md = d;
      }
    }
    return md;
  };

  const safeForecourtDepth = (pick, maxD = 12.0, margin = 2.0) => {
    if (!pick) return 0;
    for (let d = 1.6; d <= maxD; d += 0.8) {
      for (const du of [-pick.l * 0.30, 0, pick.l * 0.30]) {
        const [px, pz] = pick.fMidOut.P(du, d);
        if (distToAnyRoad(px, pz, true) < margin) return Math.max(0, d - 0.8);
      }
    }
    return maxD;
  };

  /* =========================================================================
     1) REGIONAL PBR MATERIALS (ZERO NEW LITERAL patch() KEYS!)
     ========================================================================= */
  const matPrecastGrey = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xc8c7c0, roughness: 0.72, metalness: 0.04 }), 'tbPrecast', { scale: 0.30, wetK: 0.28 });
  const matWeathConc   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xb2b1a9, roughness: 0.78, metalness: 0.03 }), 'tbWthConc', { scale: 0.36, wetK: 0.30 });
  const matSilverAcp   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xd6dce3, roughness: 0.28, metalness: 0.44 }), 'tbSilvAcp', { scale: 0.32, wetK: 0.16 });
  const matDarkSteel   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x242830, roughness: 0.42, metalness: 0.42 }), 'tbDrkStl',  { scale: 0.34, wetK: 0.18 });
  const matGalvSteel   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xb6bec8, roughness: 0.26, metalness: 0.70 }), 'tbGalvStl', { scale: 0.26, wetK: 0.12 });
  const matBlackGran   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1e2024, roughness: 0.24, metalness: 0.24 }), 'tbBlkGran', { scale: 0.28, wetK: 0.16 });
  const matBrownGran   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x45352d, roughness: 0.28, metalness: 0.22 }), 'tbBrnGran', { scale: 0.28, wetK: 0.18 });
  const matCreamWall   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe9e2d2, roughness: 0.52, metalness: 0.03 }), 'tbCreamWl', { scale: 0.34, wetK: 0.22 });
  const matWarmStone   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xd8cfc0, roughness: 0.58, metalness: 0.04 }), 'tbWrmStn',  { scale: 0.34, wetK: 0.22 });
  const matMaroonWall  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x6e2426, roughness: 0.72, metalness: 0.04 }), 'tbMaroonW', { scale: 0.38, wetK: 0.24 });
  const matTerrOrgWall = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xd66c32, roughness: 0.68, metalness: 0.04 }), 'tbTerrOrg', { scale: 0.38, wetK: 0.24 });
  const matSdaBlue     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1a5b94, roughness: 0.42, metalness: 0.16 }), 'tbSdaBlu',  { scale: 0.36, wetK: 0.20 });
  const matBcaBlue     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x0c4da2, roughness: 0.34, metalness: 0.18 }), 'tbBcaBlu',  { scale: 0.34, wetK: 0.16 });
  const matJTrustBlue  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x2679d6, roughness: 0.30, metalness: 0.18 }), 'tbJtrBlu',  { scale: 0.34, wetK: 0.16 });
  const matOtopiaBlue  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x173e9e, roughness: 0.38, metalness: 0.30 }), 'tbOtopBlu', { scale: 0.32, wetK: 0.18 });
  const matCtpFenceBlu = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x3b76a8, roughness: 0.48, metalness: 0.24 }), 'tbCtpFnc',  { scale: 0.36, wetK: 0.18 });
  const matTarpBlue    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1f5dc2, roughness: 0.64, metalness: 0.05 }), 'tbTarpBlu', { scale: 0.45, wetK: 0.20 });
  const matPanoOrg     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe25822, roughness: 0.30, metalness: 0.14 }), 'tbPanoOrg', { scale: 0.34, wetK: 0.16 });
  const matSpxOrg      = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xee4d2d, roughness: 0.34, metalness: 0.14 }), 'tbSpxOrg',  { scale: 0.34, wetK: 0.16 });
  const matKdkRed      = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xc82026, roughness: 0.32, metalness: 0.16 }), 'tbKdkRed',  { scale: 0.34, wetK: 0.16 });
  const matPertLime    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x8bc324, roughness: 0.36, metalness: 0.12 }), 'tbPrtLim',  { scale: 0.36, wetK: 0.16 });
  const matDarkBronzeR = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x4b3b30, roughness: 0.56, metalness: 0.22 }), 'tbBrzRf',   { scale: 0.40, wetK: 0.20 });
  const matTealRoof    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x267f86, roughness: 0.28, metalness: 0.28 }), 'tbTealRf',  { scale: 0.32, wetK: 0.16 });
  const matParkFenceG  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1f6435, roughness: 0.46, metalness: 0.32 }), 'tbPkFncG',  { scale: 0.38, wetK: 0.18 });
  const matHedgeDeep   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x245622, roughness: 0.84, metalness: 0.02 }), 'tbHdgDp',   { scale: 0.62, wetK: 0.22 });
  const matHedgeMid    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x326e2a, roughness: 0.82, metalness: 0.02 }), 'tbHdgMd',   { scale: 0.62, wetK: 0.22 });
  const matHedgeBright = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x4b8732, roughness: 0.80, metalness: 0.02 }), 'tbHdgBr',   { scale: 0.62, wetK: 0.22 });
  const matIvyDark     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1d471d, roughness: 0.86, metalness: 0.02 }), 'tbIvyDk',   { scale: 0.64, wetK: 0.22 });
  const matFlowerCoral = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xd93a58, roughness: 0.78, metalness: 0.02 }), 'tbFlwCor',  { scale: 0.68, wetK: 0.18 });
  const matPotPaleBlu  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x89b8cc, roughness: 0.62, metalness: 0.06 }), 'tbPotBlu',  { scale: 0.42, wetK: 0.22 });
  const matYardConc    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x9b988f, roughness: 0.86, metalness: 0.02 }), 'tbYrdCnc',  { scale: 0.36, wetK: 0.32, floodK: 0.55 });
  const matYardAsph    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x3b3f46, roughness: 0.86, metalness: 0.02 }), 'tbYrdAsp',  { scale: 0.34, wetK: 0.36, floodK: 0.55 });
  const matPadelBlue   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1e6eb8, roughness: 0.64, metalness: 0.04 }), 'tbPdlBlu',  { scale: 0.40, wetK: 0.24 });
  const matPadelOuter  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x267e55, roughness: 0.68, metalness: 0.04 }), 'tbPdlOut',  { scale: 0.40, wetK: 0.24 });
  const matSidePink    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xb9767a, roughness: 0.84, metalness: 0.02 }), 'tbSwPnk',   { scale: 0.42, wetK: 0.26 });
  const matSideYel     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xc2b073, roughness: 0.84, metalness: 0.02 }), 'tbSwYel',   { scale: 0.42, wetK: 0.26 });
  const matSideBlu     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x7a9cb8, roughness: 0.84, metalness: 0.02 }), 'tbSwBlu',   { scale: 0.42, wetK: 0.26 });
  const matSideGrn     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x7ca686, roughness: 0.84, metalness: 0.02 }), 'tbSwGrn',   { scale: 0.42, wetK: 0.26 });
  const matCarWht      = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xeeeff2, roughness: 0.26, metalness: 0.28 }), 'tbCarWht',  { scale: 0.30, wetK: 0.16 });
  const matCarSilv     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xbac2cc, roughness: 0.26, metalness: 0.48 }), 'tbCarSlv',  { scale: 0.30, wetK: 0.16 });
  const matCarBlk      = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1e2228, roughness: 0.24, metalness: 0.44 }), 'tbCarBlk',  { scale: 0.30, wetK: 0.16 });

  const matTealGlass   = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x247d89, roughness: 0.05, metalness: 0.24, ...w1PO }), 'tbTealGls', { floorH: 3.4, bayW: 2.0, envBoost: 2.02, nightLit: 1.24 });
  const matCtpGlass    = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x1c5174, roughness: 0.05, metalness: 0.24, ...w1PO }), 'tbCtpGls',  { floorH: 3.6, bayW: 1.8, envBoost: 2.08, nightLit: 1.26 });
  const matSmokeGlass  = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x181c22, roughness: 0.06, metalness: 0.22, ...w1PO }), 'tbSmkGls',  { floorH: 3.5, bayW: 2.0, envBoost: 1.72, nightLit: 1.18 });
  const matBcaGlass    = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x164470, roughness: 0.05, metalness: 0.22, ...w1PO }), 'tbBcaGls',  { floorH: 3.5, bayW: 2.0, envBoost: 1.95, nightLit: 1.28 });

  /* Reuse shared 3D channel shader keys from tomang-raya-corridor.js (zero extra shader keys!) */
  const mat3DWht = mk3DChannelMat(patch, rep, 'tr3DWht', 0xf6f8fc, 'vec3(1.10, 1.12, 1.16)', { roughness: 0.20, metalness: 0.18, dayGlow: 0.12, nightGlow: 0.98 });
  const mat3DNvy = mk3DChannelMat(patch, rep, 'tr3DNvy', 0x143378, 'vec3(0.52, 0.76, 1.20)', { roughness: 0.22, metalness: 0.24, dayGlow: 0.08, nightGlow: 0.90 });
  const mat3DRed = mk3DChannelMat(patch, rep, 'tr3DRed', 0xdc2428, 'vec3(1.22, 0.26, 0.24)', { roughness: 0.22, metalness: 0.20, dayGlow: 0.10, nightGlow: 0.98 });
  const mat3DGld = mk3DChannelMat(patch, rep, 'tr3DGld', 0xf4bd18, 'vec3(1.20, 0.94, 0.22)', { roughness: 0.22, metalness: 0.28, dayGlow: 0.14, nightGlow: 0.98 });

  /* Official Brand Logo Materials */
  const logoBca = mkOfficialLogoMat(ctx, 'bca', {
    mode: 'fascia', bg: '#0c4da2', accent: '#ffffff', invertDarkToWhite: true, invertNavyToWhite: true,
    padX: 0.14, padY: 0.16, wPx: 768, hPx: 256, nightGain: 1.26,
  });

  /* Crisp Canvas Architectural Signboards (aspect 2.0..4.0 locked) */
  const mkSignMat = (wPx, hPx, key, drawFn, emit = 0.42) => mkCanvasPBR(wPx, hPx, key, drawFn, {
    double: false, roughness: 0.30, metalness: 0.08,
    emissive: 0xffffff, emissiveIntensity: emit,
    polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -5,
  });

  const signJTrust = mkSignMat(1024, 256, 'tbSignJTrust', (c, w, h) => {
    c.fillStyle = '#2478d6'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffffff';
    c.beginPath(); c.arc(110, h * 0.46, 46, 0, Math.PI * 2); c.strokeStyle = '#ffffff'; c.lineWidth = 10; c.stroke();
    c.fillRect(102, h * 0.24, 16, 54);
    c.font = 'bold 78px sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle';
    c.fillText('J TRUST BANK', 185, h * 0.42);
    c.font = 'bold 34px sans-serif'; c.fillStyle = '#dbeafe';
    c.fillText('KCP JAKARTA - TOMANG', 190, h * 0.78);
  });

  const signOtopia = mkSignMat(1024, 256, 'tbSignOtopia', (c, w, h) => {
    c.fillStyle = '#153a98'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#f5c218'; c.fillRect(0, h - 18, w, 18);
    c.fillStyle = '#ffffff'; c.font = 'bold 88px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('OTOPIA CAR WASH', w * 0.5, h * 0.42);
    c.fillStyle = '#fde047'; c.font = 'bold 36px sans-serif';
    c.fillText('DETAILING · COATING · ATM BRI', w * 0.5, h * 0.77);
  });

  const signPompa = mkSignMat(1024, 256, 'tbSignPompa', (c, w, h) => {
    c.fillStyle = '#134e86'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#facc15'; c.fillRect(0, 0, w, 16); c.fillRect(0, h - 16, w, 16);
    c.fillStyle = '#ffffff'; c.font = 'bold 64px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('RUMAH POMPA FLYOVER TOMANG', w * 0.5, h * 0.42);
    c.fillStyle = '#bae6fd'; c.font = 'bold 34px sans-serif';
    c.fillText('DINAS SUMBER DAYA AIR · PROVINSI DKI JAKARTA', w * 0.5, h * 0.76);
  }, 0.25);

  const signPolsub = mkSignMat(1024, 256, 'tbSignPolsub', (c, w, h) => {
    c.fillStyle = '#1d2d44'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#eab308'; c.fillRect(0, h - 18, w, 18);
    c.fillStyle = '#ffffff'; c.font = 'bold 62px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('POLSUBSEKTOR JATI PULO', w * 0.5, h * 0.42);
    c.fillStyle = '#fde047'; c.font = 'bold 34px sans-serif';
    c.fillText('POLSEK PALMERAH · POLRES METRO JAKARTA BARAT', w * 0.5, h * 0.76);
  }, 0.28);

  const signParkingP = mkSignMat(256, 256, 'tbSignParkP', (c, w, h) => {
    c.fillStyle = '#1458b8'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#ffffff'; c.lineWidth = 14; c.strokeRect(14, 14, w - 28, h - 28);
    c.fillStyle = '#ffffff'; c.font = 'bold 164px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('P', w * 0.5, h * 0.54);
  }, 0.30);

  /* Helper: Parked Car & Motorcycle & Delivery Van (merged into LMK, 0 extra draw calls) */
  const putParkedCar = (wx, wz, yaw, bodyMat, yBase = 0.14) => {
    const fc = frame(wx, wz, yaw);
    LMK.put(bodyMat,     box(fc, 0, 0, yBase + 0.26, 4.25, 0.62, 1.78), -1);
    LMK.put(matCarBlk,   box(fc, -0.18, 0, yBase + 0.88, 2.25, 0.54, 1.54), -1);
    LMK.put(bodyMat,     box(fc, -0.18, 0, yBase + 1.40, 2.00, 0.08, 1.46), -1);
    for (const du of [-1.32, 1.32]) for (const dv of [-0.82, 0.82]) {
      LMK.put(matAndesite, box(fc, du, dv, yBase + 0.02, 0.56, 0.42, 0.22), -1);
    }
    LMK.put(lbGlow,  box(fc,  2.14, 0, yBase + 0.48, 0.06, 0.16, 1.30), -1);
    LMK.put(spbuRed, box(fc, -2.14, 0, yBase + 0.48, 0.06, 0.16, 1.30), -1);
  };

  const putParkedMoto = (wx, wz, yaw, bodyMat, yBase = 0.14) => {
    const fm = frame(wx, wz, yaw);
    LMK.put(bodyMat,     box(fm, 0, 0, yBase + 0.36, 1.75, 0.46, 0.54), -1);
    LMK.put(matCarBlk,   box(fm, -0.22, 0, yBase + 0.82, 0.72, 0.16, 0.42), -1);
    LMK.put(matAndesite, box(fm, 0.58, 0, yBase + 0.02, 0.44, 0.44, 0.16), -1);
    LMK.put(matAndesite, box(fm, -0.58, 0, yBase + 0.02, 0.44, 0.44, 0.16), -1);
  };

  const putDeliveryVan = (wx, wz, yaw, accentMat, yBase = 0.14) => {
    const fv = frame(wx, wz, yaw);
    LMK.put(matCarWht,   box(fv, -0.65, 0, yBase + 0.52, 3.25, 1.78, 1.88), -1);
    LMK.put(accentMat,   box(fv, -0.65, 0, yBase + 1.05, 3.28, 0.52, 1.92), -1);
    LMK.put(matCarWht,   box(fv,  1.45, 0, yBase + 0.44, 1.15, 1.48, 1.78), -1);
    LMK.put(matCarBlk,   box(fv,  1.65, 0, yBase + 1.12, 0.82, 0.58, 1.66), -1);
    for (const du of [-1.45, 1.25]) for (const dv of [-0.88, 0.88]) {
      LMK.put(matAndesite, box(fv, du, dv, yBase + 0.02, 0.64, 0.54, 0.26), -1);
    }
  };

  const putIndonesianFlag = (wx, wz, yBase = 0.14, hPole = 6.2) => {
    LMK.put(matAndesite, cyl(wx, wz, yBase - 0.12, 0.42, 0.24, 0.18, 8), -1);
    LMK.put(matGalvSteel, cyl(wx, wz, yBase + 0.30, hPole, 0.055, 0.035, 6), -1);
    const ff = frame(wx, wz, CORR_ANG + 0.3);
    LMK.put(spbuRed,       box(ff, 0.72, 0, yBase + hPole - 0.42, 1.40, 0.42, 0.05), -1);
    LMK.put(matWhiteClean, box(ff, 0.72, 0, yBase + hPole - 0.84, 1.40, 0.42, 0.05), -1);
  };

  /* Helper: Curved Barrel-Vault Arch Canopy (zero flat primitive slab!) */
  const putBarrelVaultCanopy = (fr, uC, vC, ySpring, spanW, lengthD, archRise, roofMat, steelMat, fid, opts = {}) => {
    const segs = opts.segs || 8;
    const thick = opts.thick || 0.16;
    const alongU = opts.alongU !== false; // true = arch curves across U, extruded along V
    for (let i = 0; i < segs; i++) {
      const a0 = -Math.PI * 0.46 + (i / segs) * Math.PI * 0.92;
      const a1 = -Math.PI * 0.46 + ((i + 1) / segs) * Math.PI * 0.92;
      const am = (a0 + a1) * 0.5;
      const halfS = (alongU ? spanW : lengthD) * 0.5;
      const x0 = Math.sin(a0) * halfS, y0 = Math.cos(a0) * archRise;
      const x1 = Math.sin(a1) * halfS, y1 = Math.cos(a1) * archRise;
      const segW = Math.hypot(x1 - x0, y1 - y0) + 0.08;
      const slope = Math.atan2(y1 - y0, x1 - x0);
      const xm = (x0 + x1) * 0.5, ym = (y0 + y1) * 0.5;
      if (alongU) {
        const g = new THREE.BoxGeometry(segW, thick, lengthD);
        g.rotateZ(slope);
        g.rotateY(fr.ry);
        const [wx, wz] = fr.P(uC + xm, vC);
        g.translate(wx, ySpring + ym, wz);
        LMK.put(roofMat, g, fid);
      } else {
        const g = new THREE.BoxGeometry(spanW, thick, segW);
        g.rotateX(-slope);
        g.rotateY(fr.ry);
        const [wx, wz] = fr.P(uC, vC + xm);
        g.translate(wx, ySpring + ym, wz);
        LMK.put(roofMat, g, fid);
      }
      if (opts.withRibs && (i === 0 || i === segs - 1 || i % 2 === 0)) {
        const [rx, rz] = alongU ? fr.P(uC + xm, vC) : fr.P(uC, vC + xm);
        const gr = new THREE.BoxGeometry(alongU ? segW * 0.95 : spanW * 0.96, 0.22, alongU ? 0.16 : segW * 0.95);
        if (alongU) gr.rotateZ(slope); else gr.rotateX(-slope);
        gr.rotateY(fr.ry);
        gr.translate(rx, ySpring + ym - 0.14, rz);
        LMK.put(steelMat, gr, fid);
      }
    }
    /* Side gutter eaves beams */
    const hs = (alongU ? spanW : lengthD) * 0.5;
    for (const sd of [-1, 1]) {
      if (alongU) LMK.put(steelMat, box(fr, uC + sd * hs, vC, ySpring - 0.22, 0.24, 0.34, lengthD + 0.16), fid);
      else        LMK.put(steelMat, box(fr, uC, vC + sd * hs, ySpring - 0.22, spanW + 0.16, 0.34, 0.24), fid);
    }
  };

  /* Helper: Curved Semicircular Entrance Canopy (J Trust Bank Tomang!) */
  const putSemicircleCanopy = (fr, uC, vHost, yMount, radius, fasciaMat, soffitMat, steelMat, fid) => {
    const segs = 12;
    const sh = new THREE.Shape();
    sh.moveTo(-radius, 0);
    for (let i = 0; i <= segs; i++) {
      const a = Math.PI - (i / segs) * Math.PI;
      sh.lineTo(Math.cos(a) * radius, Math.sin(a) * radius);
    }
    sh.closePath();
    const gTop = new THREE.ExtrudeGeometry(sh, { depth: 0.42, bevelEnabled: false, curveSegments: 1 });
    gTop.rotateX(Math.PI * 0.5);
    gTop.rotateY(fr.ry);
    const [wx, wz] = fr.P(uC, vHost);
    gTop.translate(wx, yMount + 0.42, wz);
    LMK.put(fasciaMat, gTop, fid);
    const gSof = new THREE.ExtrudeGeometry(sh, { depth: 0.10, bevelEnabled: false, curveSegments: 1 });
    gSof.scale(0.86, 0.86, 1.0);
    gSof.rotateX(Math.PI * 0.5);
    gSof.rotateY(fr.ry);
    gSof.translate(wx, yMount + 0.06, wz);
    LMK.put(soffitMat, gSof, fid);
    /* Twin grounded columns supporting outer arc */
    for (const ang of [Math.PI * 0.25, Math.PI * 0.75]) {
      const [cx, cz] = fr.P(uC + Math.cos(ang) * (radius * 0.84), vHost + Math.sin(ang) * (radius * 0.84));
      putTectonicColumn(LMK, ctx.LK, { plinth: steelMat, shaft: fasciaMat, capital: steelMat }, cx, cz, 0, yMount + 0.05, 0.22, fid);
    }
  };

  /* Helper: FrontSide architectural signboard backed by slim dark metal carrier */
  const putMountedSign = (mat, w, h, fr, uC, vOut, yCtr, fid, depth = 0.20, rotExtra = 0) => {
    LMK.put(matDarkSteel, box(fr, uC, vOut - depth * 0.5, yCtr - h * 0.5, w + 0.18, h + 0.16, depth), fid);
    putArchSign(mat, w, h, fr, uC, vOut + 0.04, yCtr, rotExtra);
  };

  /* =========================================================================
     2) NORTH FRONTAGE LANDMARKS (WEST -> EAST)
     ========================================================================= */

  /* 2A) HERO: w521437828 — CTP LINE BUILDING (Jl. Tomang Raya No. 57)
         VERIFIED 1:1 via Alex Image 5 + Street View Apr 2025 (`step_71`, `step_82`, `step_86`)! */
  addDet('w521437828', ({ fid, ring, cx, cz }) => {
    const H = 16.2;
    /* 1) Grounded dark-granite & silver base plinth (-0.15 .. 3.9 m) */
    putMiteredBasePlinth(LMK, ctx.LK, { plinth: matBlackGran, coping: matSilverAcp }, ring, 0, 1.05, fid, { outBot: 0.24, outTop: 0.12 });
    const l1Core = safeInset(ring, 0.65);
    LMK.put(matBlackGran,  ext([l1Core], 0.95, 3.95), fid);
    LMK.put(matSmokeGlass, ext([safeInset(ring, 0.82)], 0.95, 3.65), fid);

    /* 2) Deeply recessed reflective blue-teal curtain wall (L2-L4, recess = 0.56 m!) + crisp silver ACP grid */
    putRecessedFacadeRing(LMK, ctx.LK, {
      wall: matSilverAcp, glass: matCtpGlass, slab: matSilverAcp, trim: matDarkSteel, winFrame: matDarkSteel,
    }, ring, cx, cz, 3.95, H - 0.65, fid, {
      floorH: 3.85, bayW: 4.4, recess: 0.56, spandrelH: 0.92, pierW: 0.72, cornerPierW: 1.15,
      openingMode: 'framed', eyebrowEvery: 1, eyebrowOut: 0.14, minEdge: 5.0,
    });

    /* 3) Hollow mitered silver parapet crown + INSET 4-sided dark-bronze metal hip roof (`step_82.png`!) */
    putMiteredParapetCrown(LMK, ctx.LK, {
      parapet: matSilverAcp, coping: matWhiteClean, roof: matDarkSteel,
    }, ring, H - 0.65, 1.35, fid, { wallThick: 0.64, corniceOut: 0.24 });
    perimeterHipRoof(safeInset(ring, 1.35), H - 0.45, fid, {
      matRoofTile: matDarkBronzeR, matFascia: matDarkSteel, matDeck: matDarkSteel, matRidge: matSilverAcp,
      eaveOut: 0.25, ridgeInset: 5.2, rise: 3.0, tiered: false,
    });

    /* 4) Front facade: stepped central crown housing "CTP LINE", cantilevered dark-silver canopy, blue front & side fences! */
    const front = pickBestEdge(ring, cx, cz, N_FACE_DX, N_FACE_DZ, 10.0);
    if (front) {
      const fM = front.fMidOut;
      /* Iconic stepped central parapet crown (`step_71.png`!) */
      LMK.put(matSilverAcp,  box(fM, 0, -0.25, H + 0.60, 8.6, 1.95, 1.15), fid);
      LMK.put(matWhiteClean, box(fM, 0, -0.25, H + 2.55, 6.2, 0.52, 1.25), fid);
      const [sx, sz] = fM.P(0, 0.38);
      put3DText(LMK, mat3DNvy, 'CTP LINE', sx, H + 1.05, sz, front.nx, front.nz, 0.82, 0.20, fid, 0.10, 0.08);
      /* Cantilevered flat entrance canopy over recessed lobby doors + "57" */
      putTectonicCanopy(LMK, ctx.LK, {
        fascia: matDarkSteel, soffit: matSilverAcp, steel: matDarkSteel,
      }, fM, 0, 0.10, 3.55, 8.2, 3.2, fid, { fasciaH: 0.56, support: 'rods', dir: 1 });
      const [n57x, n57z] = fM.P(-3.6, 0.12);
      put3DText(LMK, mat3DWht, '57', n57x, 2.55, n57z, front.nx, front.nz, 0.46, 0.10, fid, 0.06, 0.05);

      /* Paved front court + light-blue steel picket fence on raised planter curb (`Alex Image 5`!) */
      const fcD = safeForecourtDepth(front, 9.5, 1.8);
      if (fcD >= 3.5) {
        gg.composeCommercialForecourt(fM, {
          len: front.l + 2.0, depth: fcD, pedDepth: 2.2, parkingBays: true, bollards: false, planters: false, fid,
        });
        const vFence = fcD - 0.55;
        /* Concrete planter curb + light-blue spear-top picket fence (with driveway gap on left/west) */
        LMK.put(matCreamWall, box(fM, 2.2, vFence, -0.10, front.l * 0.78, 0.68, 0.52), fid);
        LMK.put(matHedgeMid,  box(fM, 2.2, vFence - 0.16, 0.52, front.l * 0.74, 0.48, 0.44), fid);
        for (let u = -front.l * 0.16; u <= front.l * 0.56; u += 1.15) {
          LMK.put(matCtpFenceBlu, box(fM, u, vFence, 0.58, 0.08, 1.65, 0.08), fid);
        }
        LMK.put(matCtpFenceBlu, box(fM, 2.2, vFence, 2.15, front.l * 0.78, 0.10, 0.10), fid);
        LMK.put(matCtpFenceBlu, box(fM, 2.2, vFence, 1.15, front.l * 0.78, 0.08, 0.08), fid);
        /* East blue corrugated boundary fence & blue side awning bordering SPBU 31.114.05 (`Alex Image 5`!) */
        LMK.put(matCtpFenceBlu, box(fM, front.l * 0.52, 2.2, -0.10, 0.28, 2.75, Math.min(18.0, fcD + 9.0)), fid);
        LMK.put(matOtopiaBlue,  box(fM, front.l * 0.36, 1.4, 2.85, 4.8, 0.18, 2.6), fid);
        /* Parked corporate sedans in front court */
        for (const uC of [-6.5, -3.2, 3.8, 7.2]) {
          const [px, pz] = fM.P(uC, Math.min(fcD - 2.4, 4.4));
          putParkedCar(px, pz, fM.a + Math.PI * 0.5, uC < 0 ? matCarBlk : matCarSilv);
        }
      }
    }
  });

  /* 2B) BESPOKE ENHANCEMENTS FOR SPBU PERTAMINA COCO 31.114.05 (Jl. Tomang Raya No. 59-61)
         VERIFIED 1:1 via Street View Apr 2025 (`step_88_shot_1..3` & `step_51_shot_1`)!
         Complements the correctly oriented main SPBU station in `spbu-pertamina-sim.js` with:
         - West corner fenced grassy planter + blue/red painted conblock apron + Merah Putih flag
         - East secondary motorcycle/express Pertamina red canopy + red-white ISI NITROGEN kiosk
         - Spacious east concrete parking lot bordering Panorama JTB's ivy wall! */
  {
    const [sx, sz] = toXZ(106.80326, -6.17421);
    const fS = frame(sx, sz, CORR_ANG); // +u = NE toward Panorama, +v = SE toward Jl. Tomang Raya, -v = NW rear
    /* West-front fenced grass corner island + painted blue/red conblock sidewalk apron (`step_88_shot_1`!) */
    LMK.put(matSideBlu,  box(fS, -14.2, 14.8, 0.11, 5.2, 0.08, 3.2), -1);
    LMK.put(matSidePink, box(fS,  -9.0, 14.8, 0.11, 5.2, 0.08, 3.2), -1);
    LMK.put(matCreamWall, box(fS, -11.6, 12.2, -0.10, 9.6, 0.42, 4.4), -1);
    LMK.put(matHedgeMid,  box(fS, -11.6, 12.2,  0.30, 8.8, 0.24, 3.6), -1);
    for (let u = -16.2; u <= -7.0; u += 2.3) {
      LMK.put(matCreamWall, box(fS, u, 14.3, 0.14, 0.24, 1.35, 0.24), -1);
      LMK.put(matGalvSteel, box(fS, u + 1.15, 14.3, 0.85, 2.20, 0.06, 0.06), -1);
      LMK.put(matGalvSteel, box(fS, u + 1.15, 14.3, 1.32, 2.20, 0.06, 0.06), -1);
    }
    putIndonesianFlag(...fS.P(-10.5, 11.4), 0.14, 7.6);

    /* East-side secondary Motorcycle / Express Pertamina red canopy + ISI NITROGEN red-white kiosk (`step_88_shot_2`!) */
    const uMoto = 15.8, vMoto = -2.2;
    LMK.put(matYardConc,  box(fS, 17.5, 1.5, 0.10, 14.5, 0.10, 22.0), -1);
    LMK.put(spbuRed,      box(fS, uMoto, vMoto, 4.35, 7.8, 0.78, 5.2), -1);
    LMK.put(matWhiteClean,box(fS, uMoto, vMoto, 4.18, 7.2, 0.18, 4.6), -1);
    for (const du of [-2.8, 2.8]) {
      const [cx, cz] = fS.P(uMoto + du, vMoto);
      LMK.put(matWhiteClean, box(fS, uMoto + du, vMoto, 0.16, 0.56, 4.05, 0.56), -1);
      LMK.put(matPertLime,   box(fS, uMoto + du, vMoto, 0.16, 0.62, 0.78, 0.62), -1);
      void cx; void cz;
    }
    /* Moto dispenser island + red-white ISI NITROGEN kiosk at east exit edge */
    LMK.put(matWhiteClean, box(fS, uMoto, vMoto, 0.20, 1.1, 1.45, 0.65), -1);
    LMK.put(spbuRed,       box(fS, uMoto, vMoto, 1.65, 1.18, 0.36, 0.70), -1);
    LMK.put(spbuRed,       box(fS, 21.8, 6.2, 0.16, 2.8, 2.55, 2.2), -1);
    LMK.put(matWhiteClean, box(fS, 21.8, 6.2, 2.15, 2.95, 0.45, 2.35), -1);
    /* Red safety cones + parked cars/motorbikes on east apron */
    for (let k = 0; k < 5; k++) {
      const [kx, kz] = fS.P(11.8 + k * 1.4, 3.8 - k * 0.4);
      LMK.put(spbuRed, cyl(kx, kz, 0.16, 0.62, 0.18, 0.04, 6), -1);
    }
    putParkedCar(...fS.P(16.4, 7.2), fS.a + 0.15, matCarSilv, 0.16);
    putParkedMoto(...fS.P(14.5, -1.0), fS.a, matCarBlk, 0.16);
    putParkedMoto(...fS.P(16.8, -1.2), fS.a, spbuRed, 0.16);
    /* Glodokan & Palm trees along east SPBU boundary (`step_88_shot_2`!) */
    ctx.state.EXTRA_TREES = ctx.state.EXTRA_TREES || [];
    for (const [du, dv, sp, sc] of [[22.5, 9.6, 2, 0.86], [23.2, -5.5, 3, 0.84], [-17.5, -2.5, 2, 0.82]]) {
      const [tx, tz] = fS.P(du, dv);
      ctx.state.EXTRA_TREES.push([tx, tz, sp, sc, 0.60, 2]);
    }
  }

  /* 2C) HERO: w506372662 — PANORAMA BUILDING / PANORAMA JTB HEAD OFFICE (Jl. Tomang Raya No. 63)
         VERIFIED 1:1 via `step_39.png`, `step_88_shot_3.png`, `step_51_shot_1.png`!
         Brutalist-modernist weathered light-grey precast concrete 5F HQ + 2F deeply recessed
         smoked-glass atrium podium behind 4 vertical concrete blade piers + dark curved barrel-vault
         entrance canopy + iconic open concrete rooftop portal frame + 3D orange "PANORAMA" + ivy wall! */
  addDet('w506372662', ({ fid, ring, cx, cz }) => {
    const H = 20.6;
    /* 1) Grounded plinth (-0.15 .. 0.65 m) */
    putMiteredBasePlinth(LMK, ctx.LK, { plinth: matAndesite, coping: matWeathConc }, ring, 0, 0.65, fid, { outBot: 0.22, outTop: 0.10 });

    /* 2) 2-Story Deeply Recessed Dark Smoked-Glass Podium (y = 0.65 .. 7.85 m, recessed 1.15 m!) */
    const podGlass = safeInset(ring, 1.15);
    LMK.put(matSmokeGlass, ext([podGlass], 0.65, 7.85), fid);
    /* Thick cantilevered horizontal concrete brow slab capping the 2F podium (y = 7.65 .. 8.85 m) */
    LMK.put(matPrecastGrey, ext([offsetRing(ring, 0.18)], 7.65, 8.85), fid);

    /* 3) Upper 3 Office Floors (L3-L5, y = 8.85 .. H - 0.45 m):
          Deeply recessed (0.68 m) ribbon-window bands behind bold precast concrete spandrels! */
    const upGlass = safeInset(ring, 0.68);
    LMK.put(matSmokeGlass, ext([upGlass], 8.85, H - 0.55), fid);
    const upGlassRev = [...upGlass].reverse();
    for (const ySp of [8.85, 12.65, 16.45]) {
      LMK.put(matPrecastGrey, ext([ring, upGlassRev], ySp, ySp + 1.38), fid);
    }
    /* Top precast cornice crown + recessed dark slate roof membrane */
    putMiteredParapetCrown(LMK, ctx.LK, {
      parapet: matPrecastGrey, coping: matWeathConc, roof: matDarkSteel,
    }, ring, H - 0.55, 1.15, fid, { wallThick: 0.72, corniceOut: 0.22 });

    /* 4) Signature Precast Concrete End Shear Walls (west facing SPBU & east) + 4 Full-Height Front Blade Piers! */
    const front = pickBestEdge(ring, cx, cz, N_FACE_DX, N_FACE_DZ, 18.0);
    for (const e of polyEdges(ring, 6.0)) {
      const sn = e.outS;
      const isFront = front && Math.abs(e.nx - front.nx) < 0.25 && Math.abs(e.nz - front.nz) < 0.25;
      const isBack  = front && (e.nx * front.nx + e.nz * front.nz) < -0.7;
      if (isFront) {
        /* 4 Full-Height Sculpted Concrete Blade Piers framing the deeply recessed 2F podium (`step_39.png`!) */
        for (const frac of [0.02, 0.34, 0.66, 0.98]) {
          const isEnd = frac < 0.05 || frac > 0.95;
          LMK.put(matPrecastGrey, box(e.fr, e.l * frac, -sn * 0.42, 0.50, isEnd ? 2.6 : 1.35, H - 0.5, isEnd ? 1.55 : 1.35), fid);
        }
        /* Upper floor fine aluminum vertical window mullions (L3-L5) */
        const nM = Math.max(8, Math.round(e.l / 2.8));
        for (let k = 1; k < nM; k++) {
          LMK.put(matDarkSteel, box(e.fr, (k / nM) * e.l, -sn * 0.58, 8.85, 0.14, H - 9.4, 0.22), fid);
        }
      } else if (!isBack) {
        /* Solid weathered precast concrete side shear walls with narrow vertical stair-slit window (`step_88_shot_3.png`!) */
        LMK.put(matPrecastGrey, box(e.fr, e.l * 0.22, -sn * 0.22, 0.60, e.l * 0.44, H - 0.4, 0.85), fid);
        LMK.put(matPrecastGrey, box(e.fr, e.l * 0.78, -sn * 0.22, 0.60, e.l * 0.44, H - 0.4, 0.85), fid);
        LMK.put(matSmokeGlass,  box(e.fr, e.l * 0.50, -sn * 0.46, 1.40, e.l * 0.14, H - 2.6, 0.40), fid);
        /* Vertical precast panel joint reveals */
        for (const fJ of [0.14, 0.28, 0.72, 0.86]) {
          LMK.put(matWeathConc, box(e.fr, e.l * fJ, sn * 0.18, 0.80, 0.10, H - 0.9, 0.12), fid);
        }
      } else {
        /* Rear elevation concrete piers */
        const nB = Math.max(4, Math.round(e.l / 6.0));
        for (let k = 0; k <= nB; k++) {
          LMK.put(matPrecastGrey, box(e.fr, (k / nB) * e.l, -sn * 0.28, 0.60, 0.88, H - 0.6, 0.92), fid);
        }
      }
    }

    /* 5) Iconic Open Concrete Rooftop Portal Colonnade Frame (`step_88_shot_3.png` upper right!) + Louvered MEP Yard */
    const rb = safeRoofBox(ring, { margin: 2.2, maxW: 36.0, maxD: 16.0 });
    if (rb) {
      const fR = frame(rb.cx, rb.cz, dominantWallAngle(ring));
      buildLouveredMepYard(LMK, ctx.LK, fR, {
        u: -rb.pw * 0.16, v: -rb.pd * 0.08, yRoof: H - 0.50, w: Math.min(18, rb.pw * 0.44), d: Math.min(9.5, rb.pd * 0.52), h: 2.4, nFans: 3,
      }, { pad: matWeathConc, screen: matPrecastGrey, dark: matDarkSteel, pipe: matGalvSteel }, fid);
      /* Secondary rooftop stair-core bulkhead & mechanical condenser bank */
      LMK.put(matPrecastGrey, box(fR, rb.pw * 0.24, -rb.pd * 0.10, H - 0.50, Math.min(8.5, rb.pw * 0.22), 2.6, Math.min(6.2, rb.pd * 0.36)), fid);
      LMK.put(matWeathConc,   box(fR, rb.pw * 0.24, -rb.pd * 0.10, H + 2.10, Math.min(8.8, rb.pw * 0.23), 0.22, Math.min(6.5, rb.pd * 0.38)), fid);
    }

    if (front) {
      const fM = front.fMidOut;
      /* Open rooftop concrete portal frame rising cleanly on front-east roofline (`step_88_shot_3.png`!) */
      const portW = Math.min(14.5, front.l * 0.30);
      const uPort = front.l * 0.30;
      LMK.put(matPrecastGrey, box(fM, uPort - portW * 0.46, -0.35, H + 0.45, 1.15, 3.6, 1.10), fid);
      LMK.put(matPrecastGrey, box(fM, uPort + portW * 0.46, -0.35, H + 0.45, 1.15, 3.6, 1.10), fid);
      LMK.put(matPrecastGrey, box(fM, uPort, -0.35, H + 3.55, portW + 1.15, 0.72, 1.18), fid);

      /* Raised east entrance steps + Curved Dark Charcoal Barrel-Vault Canopy (`step_39.png`!) */
      const uEnt = front.l * 0.22;
      for (let st = 0; st < 5; st++) {
        LMK.put(matWeathConc, box(fM, uEnt, 2.8 - st * 0.38, -0.10 + st * 0.16, 7.6, 0.22, 2.2), fid);
      }
      putBarrelVaultCanopy(fM, uEnt, 2.6, 4.35, 9.6, 5.2, 1.05, matDarkSteel, matGalvSteel, fid, { alongU: true, withRibs: true });
      for (const du of [-4.2, 4.2]) {
        const [cxC, czC] = fM.P(uEnt + du, 4.8);
        LMK.put(matDarkSteel, cyl(cxC, czC, -0.10, 4.45, 0.20, 0.20, 10), fid);
      }
      putIndonesianFlag(...fM.P(uEnt - 5.2, 5.0), 0.14, 5.8);
      putIndonesianFlag(...fM.P(uEnt + 5.2, 5.0), 0.14, 5.8);

      /* Signature Angled Light-Grey Concrete Monolith + 3D Orange "PANORAMA" + Red Bird Swoosh (`step_39` & `step_88_shot_3`!) */
      const fcD = safeForecourtDepth(front, 11.5, 1.8);
      if (fcD >= 4.0) {
        gg.composeCommercialForecourt(fM, {
          len: front.l * 0.98, depth: fcD, pedDepth: 3.4, parkingBays: true, bollards: false, planters: false, fid,
        });
        const vWall = Math.min(fcD - 0.75, 9.2);
        /* Lush trailing green ivy perimeter wall along west-center frontage (`step_88_shot_3.png`!) */
        LMK.put(matWeathConc, box(fM, -front.l * 0.22, vWall, -0.10, front.l * 0.48, 2.15, 0.46), fid);
        LMK.put(matIvyDark,   box(fM, -front.l * 0.22, vWall + 0.16, 0.18, front.l * 0.46, 2.02, 0.34), fid);
        LMK.put(matHedgeDeep, box(fM, -front.l * 0.22, vWall + 0.04, 1.98, front.l * 0.47, 0.36, 0.62), fid);
        /* Trapezoidal concrete sign monolith bearing 3D orange "PANORAMA" + red swallow swoosh! */
        const uMon = -front.l * 0.02;
        LMK.put(matPrecastGrey, box(fM, uMon, vWall - 0.35, -0.10, 8.8, 3.25, 0.65), fid);
        LMK.put(matWeathConc,   box(fM, uMon, vWall - 0.35, 3.15, 9.0, 0.18, 0.75), fid);
        const [px, pz] = fM.P(uMon, vWall + 0.02);
        put3DText(LMK, matPanoOrg, 'PANORAMA', px, 2.12, pz, front.nx, front.nz, 0.78, 0.20, fid, 0.10, 0.08);
        /* Stylized red swallow/bird swoosh beside "PANORAMA" */
        LMK.put(mat3DRed, box(fM, uMon + 3.7, vWall + 0.08, 2.72, 1.15, 0.22, 0.22), fid);
        LMK.put(mat3DRed, box(fM, uMon + 4.1, vWall + 0.08, 2.96, 0.85, 0.20, 0.22), fid);
        /* Parked vehicles inside Panorama forecourt */
        for (const uC of [-12.0, -7.8, -3.5, 16.5]) {
          if (Math.abs(uC) < front.l * 0.46) {
            const [vx, vz] = fM.P(uC, Math.min(fcD - 3.6, 5.2));
            putParkedCar(vx, vz, fM.a + Math.PI * 0.5, uC < -6 ? matCarBlk : matCarWht);
          }
        }
      }
    }
  });

  /* 2D) w506372627 — EAST PANORAMA COMMERCIAL OFFICE / RUKO ANNEX (Jl. Tomang Raya No. 65)
         INFERRED from Satellite Image 9 + `step_88_shot_3`: 4F articulated limestone & bronze-glass ruko-office */
  addDet('w506372627', ({ fid, ring, cx, cz }) => {
    const H = 14.5;
    putMiteredBasePlinth(LMK, ctx.LK, { plinth: matAndesite, coping: matWarmStone }, ring, 0, 0.75, fid);
    putRecessedFacadeRing(LMK, ctx.LK, {
      wall: matWarmStone, glass: matSmokeGlass, slab: matCreamWall, trim: matDarkSteel, rail: matDarkSteel,
    }, ring, cx, cz, 0.75, H - 0.55, fid, {
      floorH: 3.4, bayW: 4.2, recess: 0.58, spandrelH: 0.95, pierW: 0.72, cornerPierW: 1.15,
      openingMode: 'loggia', minEdge: 4.5,
    });
    putMiteredParapetCrown(LMK, ctx.LK, {
      parapet: matWarmStone, coping: matWhiteClean, roof: matDarkSteel,
    }, ring, H - 0.55, 1.05, fid, { wallThick: 0.58, corniceOut: 0.20 });
    const rb = safeRoofBox(ring, { margin: 1.8 });
    if (rb) {
      const fR = frame(rb.cx, rb.cz, dominantWallAngle(ring));
      buildLouveredMepYard(LMK, ctx.LK, fR, {
        u: 0, v: 0, yRoof: H - 0.50, w: Math.min(8.0, rb.pw * 0.58), d: Math.min(5.5, rb.pd * 0.58), h: 1.8, nFans: 2,
      }, { pad: matWeathConc, screen: matWarmStone, dark: matDarkSteel, pipe: matGalvSteel }, fid);
    }
    const front = pickBestEdge(ring, cx, cz, N_FACE_DX, N_FACE_DZ, 6.0);
    if (front) {
      putTectonicCanopy(LMK, ctx.LK, {
        fascia: matDarkSteel, soffit: matCreamWall, steel: matDarkSteel,
      }, front.fMidOut, 0, 0.08, 3.65, Math.min(front.l * 0.86, 11.5), 2.3, fid, { fasciaH: 0.46, support: 'rods' });
      const fcD = safeForecourtDepth(front, 8.5, 1.8);
      if (fcD >= 3.5) {
        gg.composeCommercialForecourt(front.fMidOut, {
          len: front.l + 1.0, depth: fcD, pedDepth: 2.2, parkingBays: true, bollards: false, planters: false, fid,
        });
      }
    }
  });

  /* 2E) HERO: w506372656 — OTOPIA CAR WASH & DETAILING + ATM BANK BRI (Jl. Tomang Raya No. 69)
         VERIFIED 1:1 via `step_95_shot_2.png` & `step_100_shot_3.png`!
         1-story dark-glazed lounge topped by tall royal-blue vertical-ribbed corrugated steel fascia,
         curved barrel-vault steel wash-bay canopy on west flank, black iron gate & Bank BRI ATM sign! */
  addDet('w506372656', ({ fid, ring, cx, cz }) => {
    const H = 5.4;
    putMiteredBasePlinth(LMK, ctx.LK, { plinth: matAndesite, coping: matDarkSteel }, ring, 0, 0.35, fid, { outBot: 0.16, outTop: 0.08 });
    /* Lower dark-glazed customer lounge (0.35 .. 3.15 m, recessed 0.52 m behind dark steel mullions) */
    LMK.put(matSmokeGlass, ext([safeInset(ring, 0.52)], 0.35, 3.25), fid);
    LMK.put(matDarkSteel,  ext([ring, [...safeInset(ring, 0.52)].reverse()], 0.35, 0.62), fid);
    /* Signature tall Royal-Blue Vertical-Ribbed Corrugated Metal Upper Fascia (3.15 .. 5.40 m) */
    LMK.put(matOtopiaBlue, ext([offsetRing(ring, 0.12)], 3.15, H), fid);
    LMK.put(matDarkSteel,  ext([safeInset(ring, 0.30)], H - 0.18, H + 0.05), fid);
    for (const e of polyEdges(ring, 4.0)) {
      const sn = e.outS;
      const nRib = Math.max(6, Math.round(e.l / 0.85));
      for (let k = 0; k <= nRib; k++) {
        LMK.put(matOtopiaBlue, box(e.fr, (k / nRib) * e.l, sn * 0.16, 3.18, 0.12, H - 3.22, 0.14), fid);
      }
      const nMul = Math.max(3, Math.round(e.l / 2.2));
      for (let k = 0; k <= nMul; k++) {
        LMK.put(matDarkSteel, box(e.fr, (k / nMul) * e.l, -sn * 0.44, 0.35, 0.14, 2.85, 0.22), fid);
      }
    }
    const front = pickBestEdge(ring, cx, cz, N_FACE_DX, N_FACE_DZ, 5.0);
    if (front) {
      const fM = front.fMidOut;
      /* Wide curved barrel-vaulted wash-bay canopy on west flank (`step_95_shot_2.png` left!) */
      putBarrelVaultCanopy(fM, -front.l * 0.58, -4.5, 4.15, 5.8, 13.5, 1.15, matSilverAcp, matDarkSteel, fid, { alongU: true, withRibs: true });
      for (const dv of [-10.0, -4.5, 1.0]) {
        const [px, pz] = fM.P(-front.l * 0.58 - 2.75, dv);
        LMK.put(matDarkSteel, cyl(px, pz, -0.10, 4.20, 0.14, 0.14, 8), fid);
      }
      /* Slanted dark steel front rain awning + illuminated "OTOPIA CAR WASH" & hanging ATM BRI blade sign */
      LMK.put(matDarkSteel, box(fM, 0, 1.15, 3.25, front.l * 0.96, 0.14, 2.15), fid);
      putMountedSign(signOtopia, Math.min(7.8, front.l * 0.78), 1.65, fM, 0, 0.24, 4.25, fid, 0.16);
      /* Hanging ATM Bank BRI lightbox at upper-left corner (`step_95_shot_2.png`!) */
      LMK.put(matBcaBlue,    box(fM, -front.l * 0.44, 0.65, 4.45, 0.26, 0.95, 1.05), fid);
      LMK.put(matWhiteClean, box(fM, -front.l * 0.44, 0.65, 4.55, 0.30, 0.52, 0.88), fid);
      /* Paved wet wash apron + black wrought-iron front fence (`step_95_shot_2.png`!) */
      const fcD = safeForecourtDepth(front, 8.5, 1.6);
      if (fcD >= 2.8) {
        LMK.put(matYardConc, box(fM, -1.8, fcD * 0.5, 0.08, front.l + 6.5, 0.08, fcD), fid);
        const vF = fcD - 0.5;
        for (let u = -front.l * 0.35; u <= front.l * 0.46; u += 0.95) {
          LMK.put(matDarkSteel, box(fM, u, vF, 0.12, 0.06, 1.55, 0.06), fid);
        }
        LMK.put(matDarkSteel, box(fM, front.l * 0.06, vF, 1.64, front.l * 0.84, 0.08, 0.08), fid);
        LMK.put(matDarkSteel, box(fM, front.l * 0.06, vF, 0.38, front.l * 0.84, 0.08, 0.08), fid);
      }
    }
  });

  /* 2F) HERO: w506372644 — J TRUST BANK · KCP JAKARTA TOMANG (Jl. Tomang Raya No. 69-71)
         VERIFIED 1:1 via `step_106_shot_2.png`, `step_100_shot_3.png`, `step_88_shot_3.png`, `step_51_shot_1.png`!
         - Polished dark warm-brown granite ground podium + raised entry stairs + curved semicircular silver canopy
         - Bright sky-blue "J TRUST BANK" signboard over entrance
         - 5 upper stories of alternating cream-white spandrel bands & aqua-teal reflective glass curtain wall
         - Iconic stepped postmodern corner crown pavilion topped by a pointed AQUA-TEAL PYRAMIDAL HIPPED SPIRE! */
  addDet('w506372644', ({ fid, ring, cx, cz }) => {
    const H = 21.8;
    /* 1) Grounded dark-brown granite banking podium (y = -0.15 .. 4.75 m, recessed glazing 0.56 m!) */
    putMiteredBasePlinth(LMK, ctx.LK, { plinth: matBrownGran, coping: matCreamWall }, ring, 0, 0.85, fid, { outBot: 0.24, outTop: 0.12 });
    putRecessedFacadeRing(LMK, ctx.LK, {
      wall: matBrownGran, glass: matSmokeGlass, slab: matBrownGran, trim: matCreamWall, winFrame: matDarkSteel,
    }, ring, cx, cz, 0.85, 4.75, fid, {
      floorH: 3.9, bayW: 3.6, recess: 0.56, spandrelH: 0.55, pierW: 0.85, cornerPierW: 1.35,
      openingMode: 'framed', minEdge: 5.0,
    });
    LMK.put(matCreamWall, ext([offsetRing(ring, 0.16)], 4.65, 5.15), fid);

    /* 2) Upper 5 Stories (5.15 .. H - 0.6 m): alternating aqua-teal reflective glass & crisp cream-white bands! */
    putRecessedFacadeRing(LMK, ctx.LK, {
      wall: matCreamWall, glass: matTealGlass, slab: matCreamWall, trim: matSilverAcp, winFrame: matDarkSteel,
    }, ring, cx, cz, 5.15, H - 0.60, fid, {
      floorH: 3.25, bayW: 4.5, recess: 0.52, spandrelH: 0.96, pierW: 0.62, cornerPierW: 1.55,
      openingMode: 'ribbon', minEdge: 5.0,
    });
    putMiteredParapetCrown(LMK, ctx.LK, {
      parapet: matCreamWall, coping: matWhiteClean, roof: matDarkSteel,
    }, ring, H - 0.60, 1.25, fid, { wallThick: 0.66, corniceOut: 0.26 });

    /* 3) Iconic Postmodern Corner Crown Pavilion + Pointed Aqua-Teal Pyramidal Spire (`step_88_shot_3` & `step_51_shot_1`!) */
    const rb = safeRoofBox(ring, { margin: 1.8, maxW: 16.0, maxD: 16.0 });
    if (rb) {
      const fR = frame(rb.cx, rb.cz, dominantWallAngle(ring));
      const pW = Math.min(9.6, rb.pw * 0.72), pD = Math.min(9.6, rb.pd * 0.72);
      /* Attic pavilion drum with framed aqua-teal glass windows */
      LMK.put(matCreamWall, box(fR, 0, 0, H + 0.45, pW, 2.35, pD), fid);
      LMK.put(matTealGlass, box(fR, 0, 0, H + 0.85, pW + 0.14, 1.45, pD * 0.64), fid);
      LMK.put(matTealGlass, box(fR, 0, 0, H + 0.85, pW * 0.64, 1.45, pD + 0.14), fid);
      LMK.put(matCreamWall, box(fR, 0, 0, H + 2.80, pW + 0.65, 0.36, pD + 0.65), fid);
      /* Steep pointed aqua-teal pyramidal hipped roof + metallic finial spire */
      putProfiledHipRoof(LMK, ctx.LK, {
        roof: matTealRoof, soffit: matCreamWall, ridge: matSilverAcp,
      }, fR, -pW * 0.5, pW * 0.5, -pD * 0.5, pD * 0.5, H + 3.14, 4.15, fid, { eaveOut: 0.48 });
      const [fx, fz] = fR.P(0, 0);
      LMK.put(matGalvSteel, cyl(fx, fz, H + 7.05, 1.95, 0.11, 0.03, 6), fid);
    }

    /* 4) Front Entrance Sequence: raised steps, curved semicircular silver canopy & bright-blue "J TRUST BANK" sign (`step_106_shot_2`!) */
    const front = pickBestEdge(ring, cx, cz, N_FACE_DX, N_FACE_DZ, 8.0);
    if (front) {
      const fM = front.fMidOut;
      for (let st = 0; st < 4; st++) {
        LMK.put(matBrownGran, box(fM, -2.0, 2.2 - st * 0.35, -0.10 + st * 0.18, 6.2, 0.22, 2.0), fid);
      }
      putSemicircleCanopy(fM, -2.0, 0.08, 3.95, 3.65, matSilverAcp, matWhiteClean, matDarkSteel, fid);
      putMountedSign(signJTrust, 6.2, 1.48, fM, 3.6, 0.28, 3.92, fid, 0.22);

      const fcD = safeForecourtDepth(front, 8.5, 1.6);
      if (fcD >= 3.2) {
        gg.composeCommercialForecourt(fM, {
          len: front.l + 1.2, depth: fcD, pedDepth: 2.2, parkingBays: false, bollards: false, planters: false, fid,
        });
      }
    }
  });

  /* 2G) w506372641 + BLUE BOX PARCEL (Jl. Tomang Raya No. 71, w974981748 + w974981747)
         VERIFIED 1:1 via `step_106_shot_1.png`, `step_106_shot_2.png`, `step_102_shot_2.png` + Satellite Image 9!
         Transforms the bare green grass inside the figure-8 service loop into the real enclosed paved
         commercial yard with maroon-red brick & cream-pillar wire-mesh fence, multi-colored herringbone
         sidewalk, J Trust security guardhouse, rear cream-maroon pavilion, blue tarpaulin cargo bay,
         parked vehicles, bollards & mature Trembesi shade tree! */
  addDet('w506372641', ({ fid, ring, cx, cz }) => {
    const H = 3.45;
    putMiteredBasePlinth(LMK, ctx.LK, { plinth: matMaroonWall, coping: matCreamWall }, ring, 0, 0.55, fid, { outBot: 0.12, outTop: 0.06 });
    LMK.put(matCreamWall,  ext([ring], 0.55, H), fid);
    LMK.put(matSmokeGlass, ext([safeInset(ring, 0.46)], 1.15, 2.75), fid);
    LMK.put(matMaroonWall, ext([offsetRing(ring, 0.14)], H - 0.22, H + 0.26), fid);
    LMK.put(matCreamWall,  ext([offsetRing(ring, 0.18)], H + 0.26, H + 0.42), fid);
    void cx; void cz;
  });

  {
    /* Blue Box Yard centered on w974981748 (-2544.5, -1127.8) aligned strictly to Jl. Tomang Raya frontage (`CORR_ANG`)! */
    const fBB = frame(-2543.5, -1127.5, CORR_ANG); // +u = NE toward BKB, +v = SE toward Jl. Tomang Raya, -v = NW rear
    const yardL = 29.5, yardW = 24.5;

    /* 1) Full brushed concrete & asphalt paved yard covering bare grass inside w974981748 loop (y = 0.08..0.15 m) */
    LMK.put(matYardConc, box(fBB,  1.2, -1.2, 0.04, yardL, 0.11, yardW), -1);
    /* West cone-lined asphalt driveway strip alongside J Trust Bank (`step_106_shot_1.png` left!) */
    LMK.put(matYardAsph, box(fBB, -11.5, -1.2, 0.05, 5.4, 0.12, yardW - 0.8), -1);
    for (let dv = -9.5; dv <= 6.5; dv += 2.6) {
      LMK.put(matWhiteClean, box(fBB, -11.5, dv, 0.175, 4.2, 0.015, 0.14), -1);
    }
    for (let k = 0; k < 4; k++) {
      const [kx, kz] = fBB.P(-9.2, -5.5 + k * 1.1);
      LMK.put(spbuRed, cyl(kx, kz, 0.17, 0.62, 0.16, 0.04, 6), -1);
    }

    /* 2) Signature Multi-Colored Painted Herringbone Sidewalk + B/W Kanstin Curb (`step_106_shot_1.png` foreground!) */
    const swMats = [matSidePink, matSideYel, matSideBlu, matSideGrn];
    const vSw = 12.6;
    for (let i = 0; i < 10; i++) {
      const uSeg = -14.2 + i * 3.1;
      LMK.put(swMats[i % swMats.length], box(fBB, uSeg, vSw, 0.08, 3.05, 0.14, 2.55), -1);
      LMK.put(i % 2 === 0 ? matWhiteClean : matDarkSteel, box(fBB, uSeg, vSw + 1.32, 0.06, 3.05, 0.22, 0.22), -1);
    }

    /* 3) Signature Maroon-Red Brick Base Wall + Cream Plastered Pillars + Grey Welded-Wire Fence (`step_106_shot_1`!) */
    const vFrontWall = 11.1;
    /* Street-facing south fence (with small driveway gap at J Trust gate u = -13.5..-10.0) */
    LMK.put(matMaroonWall, box(fBB,  2.8, vFrontWall, -0.10, 25.4, 1.05, 0.34), -1);
    LMK.put(matCreamWall,  box(fBB,  2.8, vFrontWall,  0.95, 25.5, 0.14, 0.42), -1);
    LMK.put(matGalvSteel,  box(fBB,  2.8, vFrontWall,  2.10, 25.2, 0.06, 0.06), -1);
    LMK.put(matGalvSteel,  box(fBB,  2.8, vFrontWall,  1.58, 25.2, 0.05, 0.05), -1);
    for (let u = -9.8; u <= 15.6; u += 3.15) {
      LMK.put(matCreamWall, box(fBB, u, vFrontWall, -0.10, 0.46, 2.38, 0.46), -1);
      LMK.put(matCreamWall, box(fBB, u, vFrontWall,  2.28, 0.56, 0.12, 0.56), -1);
      /* Vertical wire-mesh pickets between pillars */
      if (u < 15.0) {
        for (let du = 0.52; du < 2.85; du += 0.52) {
          LMK.put(matDarkSteel, box(fBB, u + du, vFrontWall, 1.08, 0.035, 1.08, 0.035), -1);
        }
      }
    }
    /* East side perimeter wall facing Jl. Rawa Kepa Ujung cross-street */
    LMK.put(matMaroonWall, box(fBB, 15.7, -1.2, -0.10, 0.34, 1.05, yardW), -1);
    LMK.put(matCreamWall,  box(fBB, 15.7, -1.2,  0.95, 0.42, 0.14, yardW), -1);
    for (let dv = -13.0; dv <= 10.5; dv += 3.3) {
      LMK.put(matCreamWall, box(fBB, 15.7, dv, -0.10, 0.46, 2.38, 0.46), -1);
    }
    /* Tall white-with-maroon-cap rear boundary wall (`step_106_shot_1.png` background!) */
    LMK.put(matCreamWall,  box(fBB,  1.2, -13.3, -0.10, yardL, 3.15, 0.36), -1);
    LMK.put(matMaroonWall, box(fBB,  1.2, -13.3,  3.05, yardL + 0.15, 0.28, 0.44), -1);

    /* 4) Crisp White J Trust Gate Security Guardhouse (`pos satpam` at u = -12.6, v = 10.2, `step_106_shot_2.png`!) */
    LMK.put(matCreamWall,  box(fBB, -12.6, 10.2, -0.10, 2.8, 2.65, 2.3), -1);
    LMK.put(matSmokeGlass, box(fBB, -12.6, 11.2,  1.05, 1.9, 1.15, 0.22), -1);
    LMK.put(matWhiteClean, box(fBB, -12.6, 10.2,  2.55, 3.4, 0.26, 2.9), -1);

    /* 5) Inside Rear of Blue Box Yard: 1F Cream-Maroon Office/Guard Pavilion + Corrugated Shed + Bright Blue Tarpaulin (`step_106_shot_1`!) */
    LMK.put(matCreamWall,  box(fBB, -7.2, -10.8, 0.08, 6.2, 3.10, 4.2), -1);
    LMK.put(matMaroonWall, box(fBB, -7.2, -10.8, 3.05, 6.8, 0.42, 4.8), -1);
    LMK.put(matSmokeGlass, box(fBB, -7.2,  -8.7, 0.85, 3.6, 1.55, 0.16), -1);
    /* Corrugated steel service container/shed + draped bright-blue tarpaulin (`terpal biru`!) */
    LMK.put(matWeathConc,  box(fBB,  4.8, -10.6, 0.10, 5.2, 2.55, 3.8), -1);
    LMK.put(matTarpBlue,   box(fBB, -0.6, -10.4, 0.15, 6.4, 2.35, 3.6), -1);
    /* Sloped tarp front skirt */
    const gTarp = new THREE.BoxGeometry(6.4, 0.12, 2.8);
    gTarp.rotateX(0.68);
    gTarp.rotateY(fBB.ry);
    const [txT, tzT] = fBB.P(-0.6, -7.9);
    gTarp.translate(txT, 1.45, tzT);
    LMK.put(matTarpBlue, gTarp, -1);

    /* 6) Parked Vans, Sedans, Motorbikes & Yellow Safety Bollards inside Blue Box Yard (matches Satellite Image 9 + `step_106_shot_1`!) */
    putDeliveryVan(...fBB.P( 7.8, -4.6), fBB.a + Math.PI * 0.5, matSdaBlue, 0.15);
    putDeliveryVan(...fBB.P(11.4, -4.6), fBB.a + Math.PI * 0.5, matOtopiaBlue, 0.15);
    putParkedCar(...fBB.P(  1.2,  2.5), fBB.a, matCarSilv, 0.15);
    putParkedCar(...fBB.P(  6.8,  4.2), fBB.a + 0.08, matCarWht, 0.15);
    putParkedMoto(...fBB.P( 0.8,  8.8), fBB.a + 0.25, matCarBlk, 0.15);
    putParkedMoto(...fBB.P( 7.5,  8.8), fBB.a - 0.15, spbuRed, 0.15);
    for (let u = -6.0; u <= 12.0; u += 4.5) {
      const [bx, bz] = fBB.P(u, 6.2);
      LMK.put(spbuYel,     cyl(bx, bz, 0.15, 0.78, 0.08, 0.08, 6), -1);
      LMK.put(matDarkSteel,cyl(bx, bz, 0.65, 0.14, 0.085, 0.085, 6), -1);
    }
    /* Mature Trembesi shade tree at NE back corner of Blue Box yard (`step_106_shot_1` right!) */
    ctx.state.EXTRA_TREES = ctx.state.EXTRA_TREES || [];
    const [tBx, tBz] = fBB.P(12.2, -10.5);
    ctx.state.EXTRA_TREES.push([tBx, tBz, 11, 0.96, 0.70, 2]);

    /* Street corner informal vendor stalls (`warung tenda` blue/red tarps east across Jl. Rawa Kepa Ujung, `step_102_shot_2`!) */
    const fWar = frame(-2513.5, -1134.5, CORR_ANG);
    if (distToAnyRoad(-2513.5, -1134.5, true) > 1.8) {
      LMK.put(matTarpBlue, box(fWar,  0.0, 0, 2.35, 4.4, 0.14, 3.0), -1);
      LMK.put(spbuRed,     box(fWar, -4.6, 0, 2.28, 3.8, 0.14, 2.8), -1);
      for (const du of [-2.0, 2.0, -6.3, -2.9]) for (const dv of [-1.2, 1.2]) {
        const [px, pz] = fWar.P(du, dv);
        LMK.put(matGalvSteel, cyl(px, pz, 0.0, 2.35, 0.045, 0.045, 6), -1);
      }
      LMK.put(woodLM, box(fWar,  0.0, -0.4, 0.14, 3.2, 0.85, 0.95), -1);
      LMK.put(woodLM, box(fWar, -4.6, -0.4, 0.14, 2.8, 0.85, 0.90), -1);
    }
  }

  /* =========================================================================
     3) KOLONG JEMBATAN JL. TOMANG RAYA BUILDINGS & CLEAR-SPAN PIERS
        (100% VERIFIED ZERO OVERLAP WITH ELEVATED BRIDGE DECK & GIRDERS!)
     ========================================================================= */

  /* 3A) w156915162 — POLSUBSEKTOR JATI PULO / ORANGE PARK BUILDING (74 Jl. Tomang Raya)
         VERIFIED 1:1 via Alex's Street View Images 7 & 8!
         Horizontally >= 6.8 m clear of elevated bridge deck! */
  addDet('w156915162', ({ fid, ring, cx, cz }) => {
    const H = 3.35;
    putMiteredBasePlinth(LMK, ctx.LK, { plinth: matAndesite, coping: matWeathConc }, ring, 0, 0.42, fid, { outBot: 0.16, outTop: 0.08 });
    /* Warm terracotta-orange plastered civic building shell + deeply recessed dark windows (`Alex Images 7 & 8`!) */
    LMK.put(matTerrOrgWall, ext([ring], 0.42, H), fid);
    LMK.put(matSmokeGlass,  ext([safeInset(ring, 0.48)], 1.05, 2.55), fid);
    for (const e of polyEdges(ring, 3.5)) {
      const sn = e.outS;
      const nB = Math.max(2, Math.round(e.l / 3.2));
      for (let k = 0; k <= nB; k++) {
        LMK.put(matTerrOrgWall, box(e.fr, (k / nB) * e.l, -sn * 0.22, 0.42, 0.56, H - 0.42, 0.58), fid);
      }
      LMK.put(matTerrOrgWall, box(e.fr, e.l * 0.5, -sn * 0.22, 0.42, e.l, 0.68, 0.56), fid);
      LMK.put(matTerrOrgWall, box(e.fr, e.l * 0.5, -sn * 0.22, 2.55, e.l, 0.80, 0.56), fid);
    }
    /* Overhanging green-trimmed profiled hip roof (y = 3.35 .. 4.55 m) */
    const rb = safeRoofBox(ring, { margin: 0.35, maxW: 14.0, maxD: 14.0 });
    const fR = frame(rb ? rb.cx : cx, rb ? rb.cz : cz, dominantWallAngle(ring));
    const rL = rb ? rb.pw + 0.6 : 10.0, rW = rb ? rb.pd + 0.6 : 8.5;
    putProfiledHipRoof(LMK, ctx.LK, {
      roof: matDarkBronzeR, soffit: matCreamWall, ridge: matParkFenceG,
    }, fR, -rL * 0.5, rL * 0.5, -rW * 0.5, rW * 0.5, H, 1.25, fid, { eaveOut: 0.58 });

    /* Front porch canopy, Polsubsektor signboard, green metal park fence & pale-blue cylindrical plant pots (`Images 7 & 8`!) */
    const front = pickBestEdge(ring, cx, cz, 0.52, 0.85, 4.0);
    if (front) {
      const fM = front.fMidOut;
      LMK.put(matAndesite, box(fM, 0, 1.15, -0.10, front.l * 0.72, 0.36, 2.2), fid);
      putMountedSign(signPolsub, Math.min(4.8, front.l * 0.62), 0.92, fM, 0, 0.24, 2.85, fid, 0.14);
      for (const du of [-4.2, -1.4, 2.4, 5.0]) {
        const [px, pz] = fM.P(du, 2.9);
        if (distToAnyRoad(px, pz, true) > 1.2) {
          LMK.put(matPotPaleBlu, cyl(px, pz, 0.04, 0.62, 0.42, 0.48, 10), fid);
          LMK.put(matHedgeBright, cyl(px, pz, 0.62, 0.52, 0.46, 0.28, 8), fid);
        }
      }
    }
  });

  /* 3B) w518301889 — RUMAH POMPA FLYOVER TOMANG (Dinas SDA DKI Jakarta, -2461.3, -1104.0)
         HARD VERTICAL CLEARANCE INVARIANT:
         Directly underneath Jembatan Jl. Tomang Raya (`w28225267/w28225269/w1239781890/w493606858`)
         where verified min ySoffit = 4.55..4.85 m across all 4 corners!
         Entire structure strictly capped at yMax = 3.65 m (>= 0.90 m air gap under bridge soffit, ZERO overlap!). */
  addDet('w518301889', ({ fid, ring, cx, cz }) => {
    const H_WALL = 3.22; // Wall top = 3.22 m, roof peak cap = 3.62 m -> >= 0.93 m clean air gap below 4.55 m bridge soffit!
    putMiteredBasePlinth(LMK, ctx.LK, { plinth: matAndesite, coping: matWeathConc }, ring, 0, 0.36, fid, { outBot: 0.18, outTop: 0.10 });
    /* Concrete pump-house shell + SDA-blue corporate horizontal band + recessed steel intake louvers */
    LMK.put(matPrecastGrey, ext([ring], 0.36, H_WALL), fid);
    LMK.put(matSdaBlue,     ext([offsetRing(ring, 0.06)], 0.36, 1.05), fid);
    LMK.put(matSdaBlue,     ext([offsetRing(ring, 0.08)], H_WALL - 0.42, H_WALL + 0.04), fid);
    /* Low shallow standing-seam metal roof cap strictly capped at 3.62 m (ZERO bridge penetration!) */
    LMK.put(matDarkSteel,   ext([offsetRing(ring, 0.22)], H_WALL + 0.04, H_WALL + 0.18), fid);
    LMK.put(matSilverAcp,   ext([safeInset(ring, 0.45)], H_WALL + 0.18, 3.60), fid);

    for (const e of polyEdges(ring, 4.0)) {
      const sn = e.outS;
      const nB = Math.max(2, Math.round(e.l / 3.4));
      for (let k = 0; k < nB; k++) {
        const u = (k + 0.5) * (e.l / nB);
        /* Recessed dark steel louver ventilation grilles & service door */
        LMK.put(matDarkSteel, box(e.fr, u, sn * 0.05, 1.25, 1.85, 1.35, 0.18), fid);
        for (let ly = 1.42; ly <= 2.42; ly += 0.25) {
          LMK.put(matGalvSteel, box(e.fr, u, sn * 0.14, ly, 1.72, 0.06, 0.10), fid);
        }
      }
      /* Corner concrete pilasters */
      LMK.put(matWeathConc, box(e.fr, 0, sn * 0.06, 0.36, 0.52, H_WALL - 0.36, 0.52), fid);
    }

    /* East canal-facing twin flood-discharge steel pipes + west service doors & "RUMAH POMPA FLYOVER TOMANG" plaque */
    const eastFace = pickBestEdge(ring, cx, cz, 0.82, 0.57, 4.0);
    if (eastFace) {
      for (const du of [-2.0, 2.0]) {
        LMK.put(matSdaBlue,  box(eastFace.fMidOut, du, 1.2, 0.72, 0.72, 0.72, 2.6), fid);
        LMK.put(matDarkSteel,box(eastFace.fMidOut, du, 2.4, 0.66, 0.86, 0.86, 0.22), fid);
      }
    }
    const westFace = pickBestEdge(ring, cx, cz, -0.82, -0.57, 4.0);
    if (westFace) {
      LMK.put(matSdaBlue, box(westFace.fMidOut, 0, 0.10, 0.36, 2.6, 2.35, 0.16), fid);
      putMountedSign(signPompa, Math.min(5.2, westFace.l * 0.68), 0.96, westFace.fMidOut, 0, 0.24, 2.95, fid, 0.14);
      /* Yellow-black protective crash bollards flanking pump house */
      for (const du of [-3.6, -1.8, 1.8, 3.6]) {
        const [bx, bz] = westFace.fMidOut.P(du, 1.45);
        LMK.put(spbuYel,     cyl(bx, bz, 0.0, 0.85, 0.10, 0.10, 6), fid);
        LMK.put(matDarkSteel,cyl(bx, bz, 0.62, 0.16, 0.105, 0.105, 6), fid);
      }
    }
  });

  /* 3C) NORTH KOLONG PAVED PARKING COURT (`step_95_shot_3.png` right side!) + GROUNDED BRIDGE PIERS */
  {
    /* Compact paved surface parking pocket tucked right beside north frontage & underpass road (`-2508, -1086`),
       leaving surrounding Taman Rawa Kepa green lawn densely forested! */
    const fPk = frame(-2508.5, -1086.0, CORR_ANG);
    LMK.put(matYardAsph,  box(fPk, 0, 0, 0.04, 17.5, 0.10, 10.5), -1);
    LMK.put(matCreamWall, box(fPk, 0, -5.3, -0.08, 17.8, 0.24, 0.32), -1);
    const carCols = [matCarBlk, matCarSilv, matCarWht, matCarBlk, matCarSilv];
    for (let i = 0; i < 5; i++) {
      const u = -6.8 + i * 3.4;
      LMK.put(matWhiteClean, box(fPk, u + 1.7, -1.6, 0.145, 0.14, 0.015, 4.4), -1);
      putParkedCar(...fPk.P(u, -1.8), fPk.a + Math.PI * 0.5, carCols[i], 0.14);
    }
    /* Blue "P" parking pole + small guard booth (`y <= 2.35 m`) */
    const [ppx, ppz] = fPk.P(8.2, -4.4);
    LMK.put(matGalvSteel, cyl(ppx, ppz, 0.0, 3.1, 0.07, 0.06, 6), -1);
    putMountedSign(signParkingP, 0.78, 0.78, fPk, 8.2, -4.5, 3.15, -1, 0.08);
    LMK.put(matSdaBlue,    box(fPk, 7.2, -2.4, 0.06, 1.55, 2.20, 1.45), -1);
    LMK.put(matWhiteClean, box(fPk, 7.2, -2.4, 2.25, 1.95, 0.16, 1.85), -1);
    /* Lush overarching shade trees filling the north park pocket right in front of the Blue Box (clear of bridge & roads!) */
    ctx.state.EXTRA_TREES = ctx.state.EXTRA_TREES || [];
    for (const [tx, tz, sp, sc] of [
      [-2546, -1089, 1, 0.88], [-2536, -1083, 0, 0.90], [-2526, -1095, 11, 0.86],
      [-2534, -1098, 7, 0.88], [-2521, -1077, 4, 0.82], [-2542, -1077, 11, 0.86],
    ]) {
      if (distToAnyRoad(tx, tz, true) > 2.2 && !(window.__elevDeckAt && window.__elevDeckAt(tx, tz, 3.8))) {
        ctx.state.EXTRA_TREES.push([tx, tz, sp, sc, 0.65, 2]);
      }
    }

    /* Structural Concrete Bridge Piers supporting Jembatan Jl. Tomang Raya (`w28225267` & `w28225269`)
       ONLY placed at strictly verified clear spans:
       - West approach pier pair at t = 0.20 (west of underpass road)
       - West bank pier pair at t = 0.29 (between underpass road & Rumah Pompa, clear of both!)
       - East bank pier pair at t = 0.67 (dry east turap embankment of Banjir Kanal Barat!)
       - East approach pier pair at t = 0.80 (clear of Jl. Bakti/Petojo roads!) */
    const brIds = ['w28225267', 'w28225269'];
    for (const bid of brIds) {
      const rBr = REC.r.find(x => x.id === bid);
      if (!rBr || !rBr.p) continue;
      const pl = new PL(pts2(rBr.p));
      const isNorth = bid === 'w28225267';
      const tList = isNorth ? [0.19, 0.34, 0.72, 0.81] : [0.19, 0.28, 0.66, 0.81];
      for (const t of tList) {
        const s = t * pl.L;
        const [px, pz, tx, tz] = pl.at(s);
        const yDeck = 0.30 + 5.6 * Math.pow(Math.sin(Math.PI * t), 0.78);
        const ySoffit = yDeck - 0.62;
        if (ySoffit < 2.2) continue;
        /* Hard safety guards: never collide with Rumah Pompa, roads, or canal center */
        if (Math.hypot(px + 2461.3, pz + 1104.0) < 11.5) continue;
        if (distToAnyRoad(px, pz, true) < 1.8) continue;
        const fPier = frame(px, pz, Math.atan2(tz, tx));
        /* Tapered chamfered footing + octagonal concrete shaft + haunched concrete pier cap */
        LMK.put(matAndesite,    box(fPier, 0, 0, -0.25, 2.2, 0.75, 2.2), -1);
        LMK.put(matWeathConc,   cyl(px, pz, 0.45, ySoffit - 1.10, 0.78, 0.68, 8), -1);
        LMK.put(matPrecastGrey, box(fPier, 0, 0, ySoffit - 0.72, 1.95, 0.76, 6.2), -1);
      }
    }
  }

  /* =========================================================================
     4) SOUTH FRONTAGE LANDMARKS (REPLACING GENERIC PRIMITIVE BOXES!)
     ========================================================================= */

  /* 4A) EZ PADEL TOMANG (Jl. Tomang Raya No. 62, -2608.7, -966.4)
         VERIFIED Satellite curved light-silver barrel-vault roof + 2 padel courts + clubhouse! */
  {
    const [ex, ez] = toXZ(106.80395, -6.17488);
    const fE = frame(ex, ez, CORR_ANG);
    /* Grounded concrete court deck + green run-off surround + twin turquoise padel courts with crisp white lines */
    LMK.put(matAndesite,   box(fE, 0, 0, -0.15, 26.8, 0.36, 18.8), -1);
    LMK.put(matPadelOuter, box(fE, 0, 0,  0.21, 25.4, 0.06, 17.4), -1);
    for (const cu of [-6.0, 6.0]) {
      LMK.put(matPadelBlue,  box(fE, cu, 0, 0.27, 10.0, 0.04, 15.2), -1);
      /* White court perimeter, service lines & center line */
      LMK.put(matWhiteClean, box(fE, cu, -7.5, 0.315, 10.0, 0.016, 0.12), -1);
      LMK.put(matWhiteClean, box(fE, cu,  7.5, 0.315, 10.0, 0.016, 0.12), -1);
      LMK.put(matWhiteClean, box(fE, cu - 4.95, 0, 0.315, 0.12, 0.016, 15.0), -1);
      LMK.put(matWhiteClean, box(fE, cu + 4.95, 0, 0.315, 0.12, 0.016, 15.0), -1);
      LMK.put(matWhiteClean, box(fE, cu, -4.6, 0.315, 9.8, 0.016, 0.10), -1);
      LMK.put(matWhiteClean, box(fE, cu,  4.6, 0.315, 9.8, 0.016, 0.10), -1);
      LMK.put(matWhiteClean, box(fE, cu,  0.0, 0.315, 0.10, 0.016, 9.2), -1);
      /* Tensioned center net + dark steel net posts */
      LMK.put(matDarkSteel,  box(fE, cu - 5.1, 0, 0.28, 0.14, 0.96, 0.14), -1);
      LMK.put(matDarkSteel,  box(fE, cu + 5.1, 0, 0.28, 0.14, 0.96, 0.14), -1);
      LMK.put(matWhiteClean, box(fE, cu, 0, 1.12, 10.1, 0.10, 0.08), -1);
      LMK.put(matDarkSteel,  box(fE, cu, 0, 0.32, 10.0, 0.80, 0.04), -1);
      /* Panoramic tempered glass back walls (v = ±7.65 m) + black steel mesh corner frames */
      for (const sd of [-1, 1]) {
        LMK.put(w1SkyGlass,   box(fE, cu, sd * 7.68, 0.28, 9.8, 3.15, 0.12), -1);
        LMK.put(matDarkSteel, box(fE, cu, sd * 7.68, 3.40, 10.1, 0.12, 0.16), -1);
      }
      for (const su of [-5.05, 5.05]) {
        for (const sv of [-7.65, -3.8, 0, 3.8, 7.65]) {
          LMK.put(matDarkSteel, box(fE, cu + su, sv, 0.28, 0.10, 3.45, 0.10), -1);
        }
        LMK.put(matDarkSteel, box(fE, cu + su, 0, 3.45, 0.10, 0.12, 15.4), -1);
      }
    }
    /* Grounded dark-steel portal frame columns (5 bays x 2 sides) + Curved Barrel-Vault Light-Silver Arena Roof! */
    for (const su of [-12.6, -6.3, 0, 6.3, 12.6]) {
      for (const sv of [-8.8, 8.8]) {
        const [cxC, czC] = fE.P(su, sv);
        LMK.put(matAndesite,  box(fE, su, sv, -0.15, 0.72, 0.55, 0.72), -1);
        LMK.put(matDarkSteel, cyl(cxC, czC, 0.35, 6.05, 0.22, 0.20, 8), -1);
      }
      /* Overhead linear LED sports floodlight bars */
      LMK.put(lbGlow, box(fE, su, 0, 6.65, 0.32, 0.16, 13.5), -1);
    }
    putBarrelVaultCanopy(fE, 0, 0, 6.35, 26.4, 18.4, 2.35, matSilverAcp, matDarkSteel, -1, { alongU: false, withRibs: true, segs: 10 });
    /* Players Clubhouse & Lounge Pavilion on east flank + 3D "EZ PADEL" signage facing Jl. Tomang Raya (-v) */
    LMK.put(matDarkSteel,  box(fE, 14.8, -2.5, -0.15, 4.2, 3.85, 10.5), -1);
    LMK.put(woodLM,        box(fE, 14.8, -7.8,  0.30, 3.8, 2.85, 0.22), -1);
    LMK.put(matSmokeGlass, box(fE, 12.8, -2.5,  0.40, 0.18, 2.85, 7.6), -1);
    LMK.put(matDarkSteel,  box(fE, 0, -9.15, 5.55, 11.2, 1.35, 0.28), -1);
    const [ezx, ezz] = fE.P(0, -9.35);
    put3DText(LMK, mat3DWht, 'EZ PADEL', ezx, 5.88, ezz, S_FACE_DX, S_FACE_DZ, 0.76, 0.18, -1, 0.10, 0.08);
  }

  /* 4B) w497108756 — BCA KCP TOMANG RAYA (Jl. Tomang Raya, south side)
         VERIFIED Satellite Solar PV Arrays + Corporate BCA Blue-White Portico & Official BCA Logo! */
  addDet('w497108756', ({ fid, ring, cx, cz }) => {
    const H = 14.0;
    putMiteredBasePlinth(LMK, ctx.LK, { plinth: matBlackGran, coping: matSilverAcp }, ring, 0, 0.85, fid);
    /* Deeply recessed blue-tinted glass core + crisp white vertical pilasters & horizontal spandrels */
    putRecessedFacadeRing(LMK, ctx.LK, {
      wall: matWhiteClean, glass: matBcaGlass, slab: matWhiteClean, trim: matBcaBlue, winFrame: matDarkSteel,
    }, ring, cx, cz, 0.85, H - 1.25, fid, {
      floorH: 3.4, bayW: 4.0, recess: 0.56, spandrelH: 0.92, pierW: 0.70, cornerPierW: 1.20,
      openingMode: 'framed', minEdge: 5.0,
    });
    /* Signature BCA Royal-Blue Crown Band + crisp white coping + recessed dark roof */
    putMiteredParapetCrown(LMK, ctx.LK, {
      parapet: matBcaBlue, coping: matWhiteClean, roof: matDarkSteel,
    }, ring, H - 1.25, 1.75, fid, { wallThick: 0.62, corniceOut: 0.24 });

    /* Photo-Verified Rooftop Tilted Solar PV Arrays (3 rows x 3 banks aligned to building wall angle!) */
    const rb = safeRoofBox(ring, { margin: 1.8, maxW: 18.0, maxD: 18.0 });
    if (rb) {
      const fSol = frame(rb.cx, rb.cz, dominantWallAngle(ring));
      const spanU = Math.min(14.0, rb.pw * 0.92), spanV = Math.min(12.0, rb.pd * 0.92);
      for (let r = -1; r <= 1; r++) {
        for (let c = -1; c <= 1; c++) {
          const du = c * (spanU * 0.34), dv = r * (spanV * 0.34);
          /* Aluminum mounting rack legs + tilted blue-black PV module */
          LMK.put(matGalvSteel, box(fSol, du, dv, H - 1.15, spanU * 0.26, 0.42, spanV * 0.22), fid);
          const gPv = new THREE.BoxGeometry(spanU * 0.28, 0.08, spanV * 0.24);
          gPv.rotateX(0.22);
          gPv.rotateY(fSol.ry);
          const [px, pz] = fSol.P(du, dv);
          gPv.translate(px, H - 0.62, pz);
          LMK.put(matSolar, gPv, fid);
        }
      }
    }

    /* Street Frontage: BCA Blue-White Portico Canopy, Official BCA Logo & ATM Bay! */
    const front = pickBestEdge(ring, cx, cz, S_FACE_DX, S_FACE_DZ, 6.0);
    if (front) {
      putTectonicCanopy(LMK, ctx.LK, {
        fascia: matBcaBlue, soffit: matWhiteClean, steel: matSilverAcp,
      }, front.fMidOut, 0, 0.10, 3.85, Math.min(front.l * 0.62, 10.5), 3.4, fid, { fasciaH: 0.72, support: 'columns' });
      mountLogoFlushOnRing(ctx, ring, cx, cz, S_FACE_DX, S_FACE_DZ, H - 0.35, Math.min(7.5, front.l * 0.48), 1.45, logoBca, {
        mat: matBcaBlue, depth: 0.24, fid, label: 'BCA KCP Tomang Raya',
      });
    }
  });

  /* 4C) w497108813 — TRINITY INTERNATIONAL SCHOOL (SD & SMP, 5F, 19.0 m)
         Articulated modern white school building with deeply recessed shaded classroom corridors,
         horizontal concrete sun-breakers, corridor guardrails & glazed stair tower! */
  addDet('w497108813', ({ fid, ring, cx, cz }) => {
    const H = 19.0;
    putMiteredBasePlinth(LMK, ctx.LK, { plinth: matAndesite, coping: matWhiteClean }, ring, 0, 0.75, fid);
    putRecessedFacadeRing(LMK, ctx.LK, {
      wall: matWhiteClean, glass: w1SkyGlass, slab: matWhiteClean, trim: matBcaBlue, rail: matDarkSteel,
    }, ring, cx, cz, 0.75, H - 0.65, fid, {
      floorH: 3.55, bayW: 4.6, recess: 0.68, spandrelH: 0.95, pierW: 0.68, cornerPierW: 1.25,
      openingMode: 'loggia', eyebrowEvery: 1, eyebrowOut: 0.32, minEdge: 5.0,
    });
    putMiteredParapetCrown(LMK, ctx.LK, {
      parapet: matWhiteClean, coping: matBcaBlue, roof: matWeathConc,
    }, ring, H - 0.65, 1.35, fid, { wallThick: 0.64, corniceOut: 0.24 });
    const rb = safeRoofBox(ring, { margin: 2.0, maxW: 24.0, maxD: 14.0 });
    if (rb) {
      const fR = frame(rb.cx, rb.cz, dominantWallAngle(ring));
      buildLouveredMepYard(LMK, ctx.LK, fR, {
        u: 0, v: 0, yRoof: H - 0.60, w: Math.min(11.0, rb.pw * 0.52), d: Math.min(6.5, rb.pd * 0.52), h: 2.2, nFans: 2,
      }, { pad: matWeathConc, screen: matWhiteClean, dark: matDarkSteel, pipe: matGalvSteel }, fid);
    }
    const front = pickBestEdge(ring, cx, cz, S_FACE_DX, S_FACE_DZ, 7.0);
    if (front) {
      putTectonicCanopy(LMK, ctx.LK, {
        fascia: matWhiteClean, soffit: matBcaBlue, steel: matDarkSteel,
      }, front.fMidOut, 0, 0.08, 3.85, Math.min(front.l * 0.56, 12.0), 3.6, fid, { fasciaH: 0.64, support: 'columns' });
    }
  });

  /* 4D) w498173885 — ARTICULATED COMMERCIAL RUKO BLOCK (Jl. Tomang Raya No. 66-68, 4F, 14.0 m) */
  addDet('w498173885', ({ fid, ring, cx, cz }) => {
    const H = 14.0;
    putMiteredBasePlinth(LMK, ctx.LK, { plinth: matAndesite, coping: matWarmStone }, ring, 0, 0.65, fid);
    putRecessedFacadeRing(LMK, ctx.LK, {
      wall: matCreamWall, glass: matSmokeGlass, slab: matWarmStone, trim: matDarkBronzeR, rail: matDarkSteel,
    }, ring, cx, cz, 0.65, H - 0.55, fid, {
      floorH: 3.3, bayW: 4.5, recess: 0.62, spandrelH: 0.90, pierW: 0.72, cornerPierW: 1.10,
      openingMode: 'loggia', accentEvery: 2, minEdge: 5.0,
    });
    putMiteredParapetCrown(LMK, ctx.LK, {
      parapet: matWarmStone, coping: matDarkBronzeR, roof: matDarkSteel,
    }, ring, H - 0.55, 1.05, fid, { wallThick: 0.56, corniceOut: 0.18 });
    const front = pickBestEdge(ring, cx, cz, S_FACE_DX, S_FACE_DZ, 6.0);
    if (front) {
      putTectonicCanopy(LMK, ctx.LK, {
        fascia: matDarkBronzeR, soffit: matCreamWall, steel: matDarkSteel,
      }, front.fMidOut, 0, 0.08, 3.45, front.l * 0.90, 2.2, fid, { fasciaH: 0.42, support: 'rods' });
    }
  });

  /* 4E) HERO: w121716547 — KDK INDONESIA / PT TARAKUSUMA INDAH (COSA BUILDING, No. 70, 4F, 16.0 m)
         Articulated 4-story showroom & corporate HQ with recessed ground showroom, vertical concrete
         sun-fins, cantilevered entrance portico, rooftop MEP yard & skylights, and 3D "KDK" signage! */
  addDet('w121716547', ({ fid, ring, cx, cz }) => {
    const H = 16.0;
    putMiteredBasePlinth(LMK, ctx.LK, { plinth: matAndesite, coping: matSilverAcp }, ring, 0, 0.85, fid);
    /* Tall recessed ground-floor showroom glazing (0.85 .. 4.65 m, recess 0.72 m) */
    LMK.put(matSmokeGlass, ext([safeInset(ring, 0.72)], 0.85, 4.65), fid);
    LMK.put(matPrecastGrey, ext([offsetRing(ring, 0.18)], 4.45, 5.05), fid);
    /* Upper 3 corporate floors (5.05 .. H - 0.65 m) with rhythmic vertical concrete piers & deeply recessed glass */
    putRecessedFacadeRing(LMK, ctx.LK, {
      wall: matPrecastGrey, glass: matCtpGlass, slab: matWhiteClean, trim: matKdkRed, winFrame: matDarkSteel,
    }, ring, cx, cz, 5.05, H - 0.65, fid, {
      floorH: 3.45, bayW: 4.2, recess: 0.58, spandrelH: 0.95, pierW: 0.76, cornerPierW: 1.30,
      openingMode: 'framed', eyebrowEvery: 1, eyebrowOut: 0.22, minEdge: 5.5,
    });
    putMiteredParapetCrown(LMK, ctx.LK, {
      parapet: matWhiteClean, coping: matBcaBlue, roof: matDarkSteel,
    }, ring, H - 0.65, 1.30, fid, { wallThick: 0.64, corniceOut: 0.24 });

    /* Rooftop MEP yard & segmented skylight bays matching Google Satellite (`step_59.png`!) */
    const rb = safeRoofBox(ring, { margin: 1.9, maxW: 24.0, maxD: 20.0 });
    if (rb) {
      const fR = frame(rb.cx, rb.cz, dominantWallAngle(ring));
      buildLouveredMepYard(LMK, ctx.LK, fR, {
        u: -rb.pw * 0.22, v: 0, yRoof: H - 0.60, w: Math.min(9.5, rb.pw * 0.42), d: Math.min(8.5, rb.pd * 0.52), h: 2.1, nFans: 2,
      }, { pad: matWeathConc, screen: matPrecastGrey, dark: matDarkSteel, pipe: matGalvSteel }, fid);
      LMK.put(matSilverAcp, box(fR, rb.pw * 0.22, 0, H - 0.55, Math.min(9.0, rb.pw * 0.38), 0.75, Math.min(9.5, rb.pd * 0.54)), fid);
      LMK.put(w1SkyGlass,   box(fR, rb.pw * 0.22, 0, H + 0.18, Math.min(8.2, rb.pw * 0.34), 0.16, Math.min(8.6, rb.pd * 0.46)), fid);
    }

    const front = pickBestEdge(ring, cx, cz, S_FACE_DX, S_FACE_DZ, 10.0);
    if (front) {
      const fM = front.fMidOut;
      putTectonicCanopy(LMK, ctx.LK, {
        fascia: matWhiteClean, soffit: matSilverAcp, steel: matDarkSteel,
      }, fM, 0, 0.10, 4.15, Math.min(front.l * 0.55, 12.5), 3.8, fid, { fasciaH: 0.62, support: 'columns' });
      /* Corporate red "KDK" & navy "COSA" 3D channel lettering on crown */
      const [kx, kz] = fM.P(-front.l * 0.20, 0.30);
      put3DText(LMK, matKdkRed, 'KDK', kx, H - 0.18, kz, front.nx, front.nz, 1.05, 0.24, fid, 0.10, 0.08);
      const [cx2, cz2] = fM.P(front.l * 0.18, 0.30);
      put3DText(LMK, mat3DNvy, 'COSA', cx2, H - 0.18, cz2, front.nx, front.nz, 0.88, 0.20, fid, 0.10, 0.08);
      const fcD = safeForecourtDepth(front, 8.5, 1.8);
      if (fcD >= 3.8) {
        gg.composeCommercialForecourt(fM, {
          len: front.l * 0.96, depth: fcD, pedDepth: 2.5, parkingBays: true, bollards: false, planters: false, fid,
        });
      }
    }
  });

  /* 4F) w498182054 — SPX EXPRESS TANAH ABANG 7 HUB / LOGISTICS COMPLEX (2,425 m², 12.5 m)
         Large urban sorting hub with standing-seam roof monitors, orange-accented loading dock canopy,
         roller-shutter truck bays, recessed office corner & parked orange/white delivery vans! */
  addDet('w498182054', ({ fid, ring, cx, cz }) => {
    const H = 11.8;
    putMiteredBasePlinth(LMK, ctx.LK, { plinth: matAndesite, coping: matWeathConc }, ring, 0, 0.95, fid);
    /* Industrial insulated light-grey steel-panel facade with recessed dark clerestory + HOLLOW orange perimeter band (never caps roof!) */
    LMK.put(matSilverAcp,  ext([ring], 0.95, H - 1.65), fid);
    LMK.put(matSmokeGlass, ext([safeInset(ring, 0.50)], H - 3.65, H - 1.65), fid);
    const spxBandInner = safeInset(ring, 0.55);
    if (spxBandInner) {
      LMK.put(matSpxOrg, ext([offsetRing(ring, 0.12), [...spxBandInner].reverse()], H - 1.65, H - 0.65), fid);
    }
    putMiteredParapetCrown(LMK, ctx.LK, {
      parapet: matSilverAcp, coping: matDarkSteel, roof: matPrecastGrey,
    }, ring, H - 0.65, 1.15, fid, { wallThick: 0.66, corniceOut: 0.22 });

    /* Raised ventilated industrial roof monitor ridges (`safeRoofBox` wall-aligned!) */
    const rb = safeRoofBox(ring, { margin: 2.2, maxW: 38.0, maxD: 26.0 });
    if (rb) {
      const fR = frame(rb.cx, rb.cz, dominantWallAngle(ring));
      for (const dv of [-rb.pd * 0.22, rb.pd * 0.22]) {
        LMK.put(matSilverAcp, box(fR, 0, dv, H - 0.55, rb.pw * 0.78, 1.45, Math.min(5.2, rb.pd * 0.26)), fid);
        LMK.put(matDarkSteel, box(fR, 0, dv, H + 0.88, rb.pw * 0.80, 0.18, Math.min(5.6, rb.pd * 0.29)), fid);
      }
      buildLouveredMepYard(LMK, ctx.LK, fR, {
        u: rb.pw * 0.24, v: 0, yRoof: H - 0.55, w: Math.min(8.5, rb.pw * 0.24), d: Math.min(6.0, rb.pd * 0.26), h: 1.9, nFans: 2,
      }, { pad: matWeathConc, screen: matPrecastGrey, dark: matDarkSteel, pipe: matGalvSteel }, fid);
    }

    const front = pickBestEdge(ring, cx, cz, S_FACE_DX, S_FACE_DZ, 12.0);
    if (front) {
      const fM = front.fMidOut;
      /* Orange-trimmed loading dock canopy + roller-shutter bay doors */
      const dockW = Math.min(front.l * 0.72, 24.0);
      putTectonicCanopy(LMK, ctx.LK, {
        fascia: matSpxOrg, soffit: matSilverAcp, steel: matDarkSteel,
      }, fM, 0, 0.10, 4.45, dockW, 4.2, fid, { fasciaH: 0.76, support: 'rods' });
      const nBays = Math.max(3, Math.floor(dockW / 4.2));
      for (let k = 0; k < nBays; k++) {
        const u = -dockW * 0.5 + (k + 0.5) * (dockW / nBays);
        LMK.put(matDarkSteel, box(fM, u, 0.06, 0.95, 3.1, 3.15, 0.20), fid);
        LMK.put(matGalvSteel, box(fM, u, 0.12, 1.25, 2.8, 2.65, 0.10), fid);
      }
      const [spxX, spxZ] = fM.P(0, 0.30);
      put3DText(LMK, mat3DWht, 'SPX EXPRESS', spxX, H - 1.48, spxZ, front.nx, front.nz, 0.85, 0.20, fid, 0.10, 0.08);
      /* Parked SPX orange-and-white delivery vans */
      for (const uV of [-5.5, 0.0, 5.5]) {
        const [vx, vz] = fM.P(uV, 5.2);
        if (distToAnyRoad(vx, vz, true) > 1.8) putDeliveryVan(vx, vz, fM.a + Math.PI * 0.5, matSpxOrg, 0.14);
      }
    }
  });

  /* =========================================================================
     5) TAMAN RAWA KEPA (w28931539): NEAT CONTINUOUS ROADSIDE BORDER HEDGES +
        DARK-GREEN METAL PARK RAILINGS + BLACK-WHITE KANSTIN CURBS!
        (Matches Alex Image 6 `media_1796562539852_174dcda3.jpg` & `step_95_shot_3.png` —
         ZERO scattered tiny dark dots in the middle of the lawn!)
     ========================================================================= */
  {
    const rkAr = REC.a.find(a => a.id === 'w28931539');
    if (rkAr && rkAr.r && rkAr.r[0]) {
      const rg = pts2(rkAr.r[0]);
      /* Ensure consistent signed area so inward normal points strictly INTO the park lawn! */
      let area2 = 0;
      for (let i = 0; i < rg.length; i++) {
        const a = rg[i], b = rg[(i + 1) % rg.length];
        area2 += a[0] * b[1] - b[0] * a[1];
      }
      const inSign = area2 > 0 ? -1 : 1;

      const isEdgeBlocked = (x, z) => (
        distToAnyRoad(x, z, true) < 0.75 ||
        Math.hypot(x + 2608.7, z + 966.4) < 15.5 || // EZ Padel
        Math.hypot(x + 2685.1, z + 1039.3) < 16.5 || // SPBU
        Math.hypot(x + 2512.1, z + 1038.5) < 8.5 ||  // Polsubsektor
        Math.hypot(x + 2461.3, z + 1104.0) < 11.0 || // Rumah Pompa
        (x > -2530 && x < -2502 && z > -1090 && z < -1068) || // Kolong parking driveway opening
        (window.__elevDeckAt && window.__elevDeckAt(x, z, 2.2))
      );

      for (let i = 0; i < rg.length; i++) {
        const a = rg[i], b = rg[(i + 1) % rg.length];
        const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
        if (len < 3.0) continue;
        const tx = dx / len, tz = dz / len;
        /* Inward unit normal into park */
        const inx = inSign * tz, inz = inSign * (-tx);
        const ang = Math.atan2(tz, tx);
        const segStep = 2.6;
        const nSeg = Math.max(1, Math.floor(len / segStep));
        const realStep = len / nSeg;

        for (let k = 0; k < nSeg; k++) {
          const sMid = (k + 0.5) * realStep;
          const mx = a[0] + tx * sMid, mz = a[1] + tz * sMid;
          if (isEdgeBlocked(mx, mz)) continue;

          /* 1) Alternating Black-and-White Kanstin Curb along outer park edge (offset +0.25 m inward) */
          const kx = mx + inx * 0.25, kz = mz + inz * 0.25;
          const fK = frame(kx, kz, ang);
          LMK.put(k % 2 === 0 ? matWhiteClean : matDarkSteel, box(fK, 0, 0, -0.04, realStep * 0.99, 0.24, 0.24), -1);

          /* 2) Continuous Dark-Green Vertical-Picket Metal Park Fence (`pagar taman hijau DKI`, offset +0.85 m inward!) */
          const rx = mx + inx * 0.85, rz = mz + inz * 0.85;
          const fR = frame(rx, rz, ang);
          LMK.put(matParkFenceG, box(fR, 0, 0, 0.86, realStep + 0.04, 0.07, 0.06), -1);
          LMK.put(matParkFenceG, box(fR, 0, 0, 0.24, realStep + 0.04, 0.06, 0.06), -1);
          LMK.put(matParkFenceG, box(fR, -realStep * 0.48, 0, -0.05, 0.08, 0.98, 0.08), -1);
          for (const du of [-realStep * 0.24, 0, realStep * 0.24]) {
            LMK.put(matParkFenceG, box(fR, du, 0, 0.24, 0.04, 0.64, 0.04), -1);
          }

          /* 3) Neat, Continuous Layered Tropical Border Hedge tucked tightly INSIDE the green fence (offset +1.65 m inward!) */
          const hx = mx + inx * 1.65, hz = mz + inz * 1.65;
          if (isEdgeBlocked(hx, hz)) continue;
          const fH = frame(hx, hz, ang);
          const q = hDet(hx * 0.41, hz * 0.63);
          const hBase = 0.78 + q * 0.24;
          const hedgeM = q < 0.38 ? matHedgeMid : (q < 0.75 ? matHedgeDeep : matHedgeBright);
          /* Sculpted 2-tier continuous border hedge strip (dense lower bed + softer upper crown) */
          LMK.put(matHedgeDeep, box(fH, 0, 0, 0.04, realStep * 1.04, hBase * 0.65, 1.32), -1);
          LMK.put(hedgeM,       box(fH, (q - 0.5) * 0.25, 0, 0.04 + hBase * 0.52, realStep * 0.94, hBase * 0.52, 1.06), -1);
          /* Occasional neat Bougainvillea / Ixora coral-pink flowering accent cluster tucked into hedge */
          if (q > 0.84) {
            LMK.put(matFlowerCoral, box(fH, 0.2, 0.15, hBase * 0.76, 0.95, 0.34, 0.72), -1);
          }
        }
      }

      /* Also trace neat inner-ramp border hedges hugging the elevated Jl. Tomang Raya sides where dry grass meets frontage! */
      const innerGuides = [
        [[-2688, -988], [-2556, -1066]], // North park island south edge facing ramp
        [[-2662, -962], [-2536, -1034]], // South park island north edge facing ramp
      ];
      for (const [p0, p1] of innerGuides) {
        const dx = p1[0] - p0[0], dz = p1[1] - p0[1], len = Math.hypot(dx, dz);
        const tx = dx / len, tz = dz / len, ang = Math.atan2(tz, tx);
        const nS = Math.floor(len / 3.0), st = len / nS;
        for (let k = 0; k < nS; k++) {
          const s = (k + 0.5) * st;
          const hx = p0[0] + tx * s, hz = p0[1] + tz * s;
          if (isEdgeBlocked(hx, hz)) continue;
          const fH = frame(hx, hz, ang);
          const q = hDet(hx * 0.57, hz * 0.37);
          const hH = 0.82 + q * 0.26;
          LMK.put(q < 0.5 ? matHedgeDeep : matHedgeMid, box(fH, 0, 0, 0.04, st * 1.02, hH, 1.38), -1);
          LMK.put(matHedgeBright, box(fH, 0, 0, hH * 0.65, st * 0.86, hH * 0.42, 0.98), -1);
        }
      }
    }
  }

  /* =========================================================================
     6) BANJIR KANAL BARAT DRY-BANK SAFETY RAILINGS & NEAT RIVERSIDE HEDGES
        (Long Horizontal Orange Box in Alex's Image 2!)
     ========================================================================= */
  {
    const BKB_IDS = new Set(['w493606860', 'w493606859', 'w494047083']);
    for (const wr of REC.w) {
      if (!BKB_IDS.has(wr.id)) continue;
      const pl = new PL(pts2(wr.p));
      const hw = (wr.w || 18) * 0.5 + 0.85;
      for (const sd of [-1, 1]) {
        for (let s = 8; s < pl.L - 8; s += 4.6) {
          const [wx, wz, tx, tz] = pl.at(s);
          if (wz < -1750 || wz > -560) continue;
          const rx = wx + tz * sd * hw, rz = wz - tx * sd * hw;
          if (distToAnyRoad(rx, rz, true) < 2.2) continue;
          if (window.__elevDeckAt && window.__elevDeckAt(rx, rz, 3.2)) continue;
          const fR = frame(rx, rz, Math.atan2(tz, tx));
          LMK.put(matDarkSteel, box(fR, 0, 0, 1.12, 4.5, 0.07, 0.07), -1);
          LMK.put(matDarkSteel, box(fR, 0, 0, 0.78, 4.5, 0.05, 0.05), -1);
          LMK.put(matAndesite,  box(fR, -2.2, 0, 0.45, 0.16, 0.76, 0.16), -1);
          const hx = wx + tz * sd * (hw + 0.85), hz = wz - tx * sd * (hw + 0.85);
          if (distToAnyRoad(hx, hz, true) > 2.0 && !(window.__elevDeckAt && window.__elevDeckAt(hx, hz, 3.2))) {
            const fH = frame(hx, hz, Math.atan2(tz, tx));
            const q = hDet(hx * 0.31, hz * 0.47);
            LMK.put(q < 0.5 ? matHedgeDeep : matHedgeMid, box(fH, 0, 0, 0.08, 4.2, 0.72 + q * 0.22, 0.96), -1);
          }
        }
      }
    }
  }
}
